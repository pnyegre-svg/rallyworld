import { useState } from 'react';
import { db, auth } from './firebase';
import { addDoc, collection, serverTimestamp } from 'firebase/firestore';

export default function PostComposer({ disabled=false }) {
  const [text, setText] = useState('');
  const user = auth.currentUser;

  const post = async () => {
    if (!user) return alert('Sign in first');
    const trimmed = text.trim();
    if (!trimmed) return;
    try {
      await addDoc(collection(db, 'posts'), {
        authorUid: user.uid,
        text: trimmed,
        eventId: null, // optional: link to an event later
        createdAt: serverTimestamp()
      });
      setText('');
    } catch (e) {
      alert('Failed to post: ' + e.message);
    }
  };

  return (
    <div className="card" style={{marginTop:12}}>
      <h3>Post an update</h3>
      <textarea
        placeholder="Share a quick update…"
        value={text}
        onChange={e=>setText(e.target.value)}
        rows={3}
        style={{width:'100%', padding:10, borderRadius:8, border:'1px solid #ddd'}}
        disabled={disabled}
      />
      <div style={{marginTop:8, display:'flex', gap:8}}>
        <button className="cta" onClick={post} disabled={disabled || !text.trim()}>Publish</button>
      </div>
      {disabled && <p style={{marginTop:8, fontSize:12, opacity:.7}}>Posting allowed for organizers & competitors.</p>}
    </div>
  );
}
