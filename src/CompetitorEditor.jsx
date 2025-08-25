// src/CompetitorEditor.jsx
import { useEffect, useMemo, useState } from 'react';
import { db } from './firebase';
import {
  collection, onSnapshot, query, orderBy, doc, setDoc, deleteDoc
} from 'firebase/firestore';

export default function CompetitorEditor(){
  const [list, setList] = useState([]);
  const [filter, setFilter] = useState('');
  const [editingId, setEditingId] = useState('');
  const [form, setForm] = useState({ name:'', team:'', car:'', country:'', bio:'' });

  useEffect(()=>{
    const q = query(collection(db, 'competitors'), orderBy('createdAt', 'desc'));
    return onSnapshot(q, snap => {
      setList(snap.docs.map(d => ({ id: d.id, ...d.data() })));
    });
  },[]);

  const filtered = useMemo(()=>{
    const f = filter.trim().toLowerCase();
    if (!f) return list;
    return list.filter(c =>
      c.id.toLowerCase().includes(f) ||
      (c.name||'').toLowerCase().includes(f) ||
      (c.team||'').toLowerCase().includes(f)
    );
  },[list, filter]);

  const startEdit = (id, data={})=>{
    setEditingId(id);
    setForm({
      name: data.name || '',
      team: data.team || '',
      car: data.car || '',
      country: data.country || '',
      bio: data.bio || ''
    });
  };

  const save = async ()=>{
    if (!editingId) return;
    const payload = { ...form, createdAt: Date.now() };
    await setDoc(doc(db,'competitors',editingId), payload, { merge: true });
    setEditingId('');
    setForm({ name:'', team:'', car:'', country:'', bio:'' });
  };

  const remove = async (id)=>{
    if (!confirm('Delete competitor '+id+'?')) return;
    await deleteDoc(doc(db,'competitors',id));
    if (editingId === id) {
      setEditingId('');
      setForm({ name:'', team:'', car:'', country:'', bio:'' });
    }
  };

  return (
    <div className="card" style={{marginTop:16}}>
      <h3>Competitor Editor</h3>

      <div style={{display:'flex', gap:8, flexWrap:'wrap', marginBottom:8}}>
        <input placeholder="Filter by name/team/id…" value={filter} onChange={e=>setFilter(e.target.value)} />
        <input placeholder="New ID (e.g., driver-4)"
               value={editingId}
               onChange={e=>setEditingId(e.target.value)}
               style={{minWidth:160}} />
        <button onClick={save} className="cta" disabled={!editingId || !form.name.trim()}>Save</button>
      </div>

      <div style={{display:'grid', gap:8, gridTemplateColumns:'repeat(auto-fit,minmax(240px,1fr))'}}>
        <div className="card">
          <h4>Details</h4>
          <input placeholder="Name" value={form.name} onChange={e=>setForm({...form,name:e.target.value})} />
          <input placeholder="Team" value={form.team} onChange={e=>setForm({...form,team:e.target.value})} />
          <input placeholder="Car" value={form.car} onChange={e=>setForm({...form,car:e.target.value})} />
          <input placeholder="Country (ISO e.g., RO)" value={form.country} onChange={e=>setForm({...form,country:e.target.value})} />
          <textarea rows={4} placeholder="Bio" value={form.bio} onChange={e=>setForm({...form,bio:e.target.value})} />
          <button onClick={save} className="cta" disabled={!editingId || !form.name.trim()}>Save</button>
        </div>

        <div>
          <h4>Competitors</h4>
          <ul>
            {filtered.map(c=>(
              <li key={c.id} style={{display:'flex', justifyContent:'space-between', gap:8, alignItems:'center', padding:'6px 0', borderBottom:'1px solid #eee'}}>
                <span title={c.id}><b>{c.name || c.id}</b> — {c.team || '—'}</span>
                <span>
                  <button onClick={()=>startEdit(c.id, c)} style={{marginRight:6}}>Edit</button>
                  <button onClick={()=>remove(c.id)}>Delete</button>
                </span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
