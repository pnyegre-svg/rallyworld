import { useEffect, useState } from 'react';
import { db } from './firebase';
import { collection, addDoc, onSnapshot, query, orderBy } from 'firebase/firestore';

export default function Competitors(){
  const [name,setName]=useState('');
  const [list,setList]=useState([]);

  useEffect(()=> {
    const q = query(collection(db,'competitors'), orderBy('createdAt','desc'));
    return onSnapshot(q,(s)=> setList(s.docs.map(d=>({id:d.id, ...d.data()}))));
  },[]);

  const add = async ()=>{
    if(!name.trim()) return alert('Name required');
    await addDoc(collection(db,'competitors'),{ name, createdAt:Date.now() });
    setName('');
  };

  return (
    <div className="card">
      <h3>Competitors</h3>
      <input placeholder="Driver name" value={name} onChange={e=>setName(e.target.value)} />
      <button className="cta" onClick={add}>Add</button>
      <ul>{list.map(c=> <li key={c.id}>{c.name}</li>)}</ul>
    </div>
  );
}
