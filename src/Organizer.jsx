// src/Organizer.jsx
import { useState, useEffect } from 'react';
import { db } from './firebase';
import {
  collection, addDoc, onSnapshot, query, orderBy,
  doc, setDoc
} from 'firebase/firestore';
import { getFunctions, httpsCallable } from 'firebase/functions';
import CompetitorEditor from './CompetitorEditor';

export default function Organizer(){
  const [title,setTitle]=useState('');
  const [location,setLocation]=useState('');
  const [events,setEvents]=useState([]);
  const [finishStageId, setFinishStageId] = useState('SS1');
  const [finishing, setFinishing] = useState(false);
  const [seeding, setSeeding] = useState(false);
  const functions = getFunctions(undefined, 'europe-west1');

  useEffect(()=> {
    const q = query(collection(db,'events'), orderBy('createdAt','desc'));
    return onSnapshot(q,(s)=>{
      setEvents(s.docs.map(d=>({id:d.id, ...d.data()})));
    });
  },[]);

  const createEvent = async ()=>{
    if(!title.trim()) return alert('Add a title');
    await addDoc(collection(db,'events'),{
      title, location, status:'draft', createdAt: Date.now()
    });
    setTitle(''); setLocation('');
  };

  const quickSeedSS1 = async ()=>{
    try {
      setSeeding(true);
      const names = [
        ['driver-1','Alex Popescu'],
        ['driver-2','Mara Ionescu'],
        ['driver-3','Tudor Marin']
      ];
      for (const [id, name] of names) {
        await setDoc(doc(db, 'competitors', id), {
          name, team:'Team RallyWorld', car:'Skoda Fabia Rally2', country:'RO', bio:'Demo profile', createdAt: Date.now()
        }, { merge: true });
      }
      const rows = [
        { competitorId: 'driver-1', startPosition: 1 },
        { competitorId: 'driver-2', startPosition: 2 },
        { competitorId: 'driver-3', startPosition: 3 }
      ];
      await setDoc(doc(db,'startlists','SS1'), { stageId:'SS1', rows, updatedAt: Date.now() }, { merge: true });
      alert('Seeded SS1 with competitors and start list.');
    } catch (e) {
      alert('Seeding failed: ' + e.message);
    } finally {
      setSeeding(false);
    }
  };

  const finishStage = async ()=>{
    try {
      setFinishing(true);
      const call = httpsCallable(functions, 'finishStage');
      const res = await call({ stageId: finishStageId });
      alert('Highlight posted: ' + (res.data?.text || 'ok'));
    } catch (e) {
      alert('Failed to finish stage: ' + e.message);
    } finally {
      setFinishing(false);
    }
  };

  return (
    <div className="card">
      <h3>Create Event</h3>
      <div style={{display:'flex', gap:8, flexWrap:'wrap', marginBottom:8}}>
        <input placeholder="Title" value={title} onChange={e=>setTitle(e.target.value)} />
        <input placeholder="Location" value={location} onChange={e=>setLocation(e.target.value)} />
        <button className="cta" onClick={createEvent}>Save</button>
      </div>

      <h4>My Events</h4>
      <ul>
        {events.map(e=>(
          <li key={e.id}><b>{e.title}</b> — {e.location || 'No location'} — <i>{e.status}</i></li>
        ))}
      </ul>

      <div className="card" style={{marginTop:16}}>
        <h3>Quick Seed (SS1)</h3>
        <p style={{fontSize:12, opacity:.8}}>Creates 3 competitors + start list <code>startlists/SS1</code>.</p>
        <button onClick={quickSeedSS1} disabled={seeding}>{seeding?'Seeding…':'Seed SS1'}</button>
      </div>

      <CompetitorEditor />

      <div className="card" style={{marginTop:16}}>
        <h3>Finish Stage & Post Highlight</h3>
        <div style={{display:'flex', gap:8, flexWrap:'wrap', alignItems:'center'}}>
          <input placeholder="Stage ID (e.g., SS1)" value={finishStageId} onChange={e=>setFinishStageId(e.target.value)} />
          <button onClick={finishStage} disabled={finishing || !finishStageId.trim()}>
            {finishing ? 'Posting…' : 'Finish Stage'}
          </button>
        </div>
        <p style={{fontSize:12, opacity:.7, marginTop:8}}>
          Reads the leaderboard for the stage, asks Gemini for a 1‑line recap, and posts to the Fan Feed as <code>system</code>.
        </p>
      </div>
    </div>
  );
}
