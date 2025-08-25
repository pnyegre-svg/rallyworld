// src/Timekeeper.jsx
import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { db } from './firebase';
import {
  collection, addDoc, onSnapshot, doc, getDoc
} from 'firebase/firestore';

export default function Timekeeper(){
  const [stageId, setStageId] = useState('SS1');
  const [competitors, setCompetitors] = useState([]);     // ['driver-1', 'driver-2', ...] from startlist
  const [competitorId, setCompetitorId] = useState('');
  const [netTimeMs, setNetTimeMs] = useState('');
  const [leaderboard, setLeaderboard] = useState([]);

  // Load startlist for chosen stage
  useEffect(() => {
    if (!stageId) return;
    const ref = doc(db,'startlists',stageId);
    getDoc(ref).then(snap => {
      if (snap.exists()) {
        const rows = snap.data().rows || [];
        setCompetitors(rows.map(r=>r.competitorId));
      } else {
        setCompetitors([]);
      }
    });
  }, [stageId]);

  // Live leaderboard for stage
  useEffect(() => {
    if (!stageId) return;
    const ref = doc(db,'leaderboards',stageId);
    return onSnapshot(ref,(snap)=>{
      if (snap.exists()) {
        setLeaderboard(snap.data().rows || []);
      } else {
        setLeaderboard([]);
      }
    });
  }, [stageId]);

  const submitTime = async ()=>{
    if (!stageId.trim() || !competitorId.trim()) return alert('Pick a stage & competitor');
    const ms = parseInt(netTimeMs,10);
    if (!Number.isFinite(ms) || ms <= 0) return alert('Enter a valid time in ms');
    await addDoc(collection(db,'timings'),{
      stageId,
      competitorUid: competitorId,
      netTimeMs: ms,
      status: 'ok',
      createdAt: Date.now()
    });
    setNetTimeMs('');
    setCompetitorId('');
  };

  return (
    <div className="card">
      <h3>Timing Console</h3>
      <div style={{display:'flex', gap:8, flexWrap:'wrap', alignItems:'center'}}>
        <label>Stage:</label>
        <input
          value={stageId}
          onChange={e=>setStageId(e.target.value)}
          style={{width:120}}
          placeholder="e.g., SS1"
        />
        <label>Competitor:</label>
        <select value={competitorId} onChange={e=>setCompetitorId(e.target.value)}>
          <option value="">Select from start list</option>
          {competitors.map(id=>(
            <option key={id} value={id}>{id}</option>
          ))}
        </select>
        <label>Net Time (ms):</label>
        <input
          value={netTimeMs}
          onChange={e=>setNetTimeMs(e.target.value)}
          placeholder="e.g., 312400"
          style={{width:140}}
        />
        <button onClick={submitTime} disabled={!competitorId || !netTimeMs}>
          Submit Time
        </button>
      </div>

      <h4 style={{marginTop:16}}>Live Leaderboard (Stage {stageId})</h4>
      {leaderboard.length === 0 && <p>No times yet.</p>}
      <ul>
        {leaderboard.map((r,i)=>(
          <li key={`${r.competitorUid}-${i}`}>
            {i+1}. <Link to={`/competitor/${r.competitorUid}`}>{r.competitorUid}</Link>
            {' '}— {r.netTimeMs} ms{Number.isFinite(r.gapMs) ? ` (gap ${r.gapMs} ms)` : ''}
          </li>
        ))}
      </ul>

      {competitors.length === 0 && (
        <p style={{marginTop:8}}>
          No start list found for <b>{stageId}</b>. As Organizer, use <i>Quick Seed (SS1)</i> or create a start list.
        </p>
      )}
    </div>
  );
}
