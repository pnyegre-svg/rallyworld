const admin = require("firebase-admin");
const { onDocumentWritten } = require("firebase-functions/v2/firestore");
const { onCall } = require("firebase-functions/v2/https");
const { logger } = require("firebase-functions");

admin.initializeApp();
const db = admin.firestore();

/** ──────────────────────────────────────────────────────────────────────────
 * Gen‑2 Firestore trigger: recompute leaderboard on timing changes
 * - region: europe-west1 (match Firestore)
 * - small resources, no idle cost, capped autoscaling
 * - filters out invalid (NaN/undefined) times
 * ────────────────────────────────────────────────────────────────────────── */
exports.recomputeLeaderboard = onDocumentWritten(
  {
    region: "europe-west1",
    document: "timings/{timingId}",
    memory: "256MiB",
    cpu: 1,
    minInstances: 0,
    maxInstances: 3,
    concurrency: 20
  },
  async (event) => {
    try {
      const after = event.data?.after?.data();
      const before = event.data?.before?.data();
      const stageId = (after && after.stageId) || (before && before.stageId);
      if (!stageId) return;

      const snap = await db.collection("timings").where("stageId", "==", stageId).get();
      const all = snap.docs
        .map((d) => d.data())
        .filter((t) => t && t.status === "ok" && Number.isFinite(t.netTimeMs));

      all.sort((a, b) => (a.netTimeMs || Infinity) - (b.netTimeMs || Infinity));
      const leader = all[0]?.netTimeMs ?? null;

      const rows = all.map((t, i) => ({
        competitorUid: t.competitorUid,
        netTimeMs: t.netTimeMs,
        pos: i + 1,
        gapMs: leader == null ? null : t.netTimeMs - leader
      }));

      await db.collection("leaderboards").doc(stageId).set(
        { stageId, rows, updatedAt: admin.firestore.FieldValue.serverTimestamp() },
        { merge: true }
      );
    } catch (e) {
      logger.error("recomputeLeaderboard failed", e);
    }
  }
);

/** ──────────────────────────────────────────────────────────────────────────
 * Organizer-only: set user roles (callable)
 * ────────────────────────────────────────────────────────────────────────── */
exports.setUserRole = onCall(
  {
    region: "europe-west1",
    memory: "256MiB",
    minInstances: 0,
    maxInstances: 1,
    concurrency: 10
  },
  async (request) => {
    const uidCaller = request.auth?.uid;
    if (!uidCaller) throw new Error("unauthenticated");

    const callerDoc = await db.collection("users").doc(uidCaller).get();
    const callerRole = callerDoc.exists ? callerDoc.data().role : null;
    if (callerRole !== "organizer") throw new Error("permission-denied");

    const { uid, role } = request.data || {};
    const valid = ["fan", "competitor", "timekeeper", "organizer"];
    if (!uid || !valid.includes(role)) throw new Error("invalid-argument");

    await admin.auth().setCustomUserClaims(uid, { role });
    await db.collection("users").doc(uid).set({ role }, { merge: true });
    return { ok: true };
  }
);

/** ──────────────────────────────────────────────────────────────────────────
 * Finish Stage -> Gemini one‑liner -> post to /posts as `system` (callable)
 * - Reads GEMINI_API_KEY from Secret Manager env (process.env)
 * ────────────────────────────────────────────────────────────────────────── */
exports.finishStage = onCall(
  {
    region: "europe-west1",
    memory: "256MiB",
    minInstances: 0,
    maxInstances: 1,
    concurrency: 5,
    secrets: ["GEMINI_API_KEY"]
  },
  async (request) => {
    const uidCaller = request.auth?.uid;
    if (!uidCaller) throw new Error("unauthenticated");

    const callerDoc = await db.collection("users").doc(uidCaller).get();
    const callerRole = callerDoc.exists ? callerDoc.data().role : null;
    if (callerRole !== "organizer") throw new Error("permission-denied");

    const { stageId } = request.data || {};
    if (!stageId) throw new Error("invalid-argument");

    // Read leaderboard
    const lbDoc = await db.collection("leaderboards").doc(stageId).get();
    const lb = lbDoc.exists ? lbDoc.data() : null;
    if (!lb || !Array.isArray(lb.rows) || lb.rows.length === 0) {
      throw new Error("no-leaderboard");
    }
    const top = lb.rows[0];
    const second = lb.rows[1];
    const gap = second && Number.isFinite(second.gapMs) ? (second.gapMs / 1000).toFixed(1) : null;

    const prompt = [
      `Write a single-sentence, energetic recap for a rally stage finish.`,
      `Stage: ${stageId}. Winner: ${top.competitorUid}, time ${top.netTimeMs} ms.`,
      second ? `Runner-up: ${second.competitorUid}, gap ${gap}s.` : `Runner-up: n/a.`,
      `Audience: motorsport fans. No hashtags. Max 20 words.`
    ].join(" ");

    // Read API key from secret env
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) throw new Error("missing-secret: GEMINI_API_KEY");

    const { GoogleGenerativeAI } = require("@google/generative-ai");
    const genAI = new GoogleGenerativeAI(apiKey);
    const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });
    const result = await model.generateContent(prompt);
    const text = result.response.text().trim();

    await db.collection("posts").add({
      authorUid: "system",
      text: text || `Stage ${stageId} finished. ${top.competitorUid} leads.`,
      eventId: null,
      createdAt: admin.firestore.FieldValue.serverTimestamp()
    });

    return { ok: true, text };
  }
);
