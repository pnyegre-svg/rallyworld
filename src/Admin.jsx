import { useEffect, useState } from 'react';
import { db } from './firebase';
import { collection, getDocs, doc, updateDoc, query, orderBy, limit } from 'firebase/firestore';

export default function Admin(){
  const [users,setUsers]=useState([]);
  const [saving,setSaving]=useState(false);

  const load = async()=> {
    const q = query(collection(db,'users'), orderBy('createdAt','desc'), limit(50));
    const snap = await getDocs(q);
    setUsers(snap.docs.map(d=>({ id:d.id, ...d.data() })));
  };
  useEffect(()=>{ load(); },[]);

  const setRole = async (id, role)=>{
    setSaving(true);
    await updateDoc(doc(db,'users',id), { role });
    await load();
    setSaving(false);
  };

  return (
    <div className="card">
      <h3>Admin — User Roles</h3>
      {saving && <p>Saving…</p>}
      <table>
        <thead><tr><th>Email/ID</th><th>Current role</th><th>Set to…</th></tr></thead>
        <tbody>
          {users.map(u=>(
            <tr key={u.id}>
              <td>{u.name || u.id}</td>
              <td>{u.role}</td>
              <td>
                {['fan','competitor','timekeeper','organizer'].map(r=>
                  <button key={r} onClick={()=>setRole(u.id,r)} style={{marginRight:6}}>{r}</button>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
