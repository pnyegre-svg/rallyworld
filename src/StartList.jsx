import { useEffect, useState } from 'react';
import { db } from './firebase';
import { collection, onSnapshot, doc, setDoc } from 'firebase/firestore';

export default function StartList(){
  const [stageId,setStageId]=useState('SS1');
  const [competitors,setCompetitors]=useState([]);
  const [rows,setRows]=useState([{ competitorId:'', startPosition:1 }]);

  useEffect(()=> onSnapshot(collection(db,'competitors'),(s)=>{
    setCompetitors(s.docs.map(d=>({id:d.id, ...d.data()})));
  }),[]);

  const addRow = ()=> setRows(r=> [...r, { competitorId:'', startPosition:r.length+1 }]);
  const update = (i, field, val)=> setRows(r=> r.map((row,idx)=> idx===i? {...row, [field]: val}: row));

  const save = async ()=>{
    const clean = rows.filter(r=>r.competitorId);
    await setDoc(doc(db,'startlists',stageId),{
      stageId,
      rows: clean,
      updatedAt: Date.now()
    });
    alert('Start list saved');
  };

  return (
    <div className="card">
      <h3>Start List</h3>
      <input value={stageId} onChange={e=>setStageId(e.target.value)} />
      {rows.map((r,i)=>(
        <div key={i} style={{display:'flex', gap:8, margin:'6px 0'}}>
          <select value={r.competitorId} onChange={e=>update(i,'competitorId',e.target.value)}>
            <option value="">Select competitor</option>
            {competitors.map(c=> <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
          <input
            type="number" min="1"
            value={r.startPosition}
            onChange={e=>update(i,'startPosition', Number(e.target.value))}
          />
        </div>
      ))}
      <button onClick={addRow}>+ Add Row</button>
      <button className="cta" onClick={save}>Save Start List</button>
    </div>
  );
}
