// src/CompetitorProfile.jsx
import { useParams, Link } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { db } from './firebase';
import { doc, getDoc } from 'firebase/firestore';

export default function CompetitorProfile(){
  const { id } = useParams();
  const [comp, setComp] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(()=>{
    async function load(){
      try{
        const ref = doc(db,'competitors', id);
        const snap = await getDoc(ref);
        setComp(snap.exists() ? snap.data() : null);
      } finally {
        setLoading(false);
      }
    }
    load();
  },[id]);

  if (loading) return <div className="card"><p>Loading profile…</p></div>;
  if (!comp) return <div className="card"><p>Competitor not found</p><p><Link to="/">← Back</Link></p></div>;

  return (
    <div className="card">
      <h2>{comp.name || id}</h2>
      <p><b>Team:</b> {comp.team || '—'}</p>
      <p><b>Car:</b> {comp.car || '—'}</p>
      <p><b>Country:</b> {comp.country || '—'}</p>
      <p><b>Bio:</b> {comp.bio || '—'}</p>
      <p><Link to="/">← Back</Link></p>
    </div>
  );
}
