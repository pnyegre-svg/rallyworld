// src/Fan.jsx
import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { db } from './firebase';
import { doc, onSnapshot, collection } from 'firebase/firestore';

export default function Fan(){
  const [stageId,setStageId]=useState('SS1');
  const [rows,setRows]=useState([]);
  const [names, setNames] = useState({}); // { id: name }

  // live leaderboard
  useEffect(()=> {
    const unsub = onSnapshot(doc(db,'leaderboards',stageId),(d)=>{
      setRows(d.exists()? d.data().rows : []);
    });
    return ()=>unsub();
  },[stageId]);

  // live competitor names map
  useEffect(()=> {
    const unsub = onSnapshot(collection(db,'competitors'), (snap)=>{
      const m = {};
      snap.docs.forEach(d => { m[d.id] = d.data().name || d.id; });
      setNames(m);
    });
    return ()=>unsub();
  },[]);

  const items = useMemo(()=> rows.map(r=>({
    ...r,
    displayName: names[r.competitorUid] || r.competitorUid
  })), [rows, names]);

  return (
    <div className="card">
      <h3>Live Leaderboard</h3>
      <input value={stageId} onChange={e=>setStageId(e.target.value)} style={{marginBottom:8}} />
      <ol>
        {items.map(r=>(
          <li key={r.competitorUid}>
            {r.pos}. <Link to={`/competitor/${r.competitorUid}`}>{r.displayName}</Link>
             — {r.netTimeMs} ms{Number.isFinite(r.gapMs) ? ` (gap ${r.gapMs} ms)` : ''}
          </li>
        ))}
      </ol>
    </div>
  );
}
