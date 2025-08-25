import { useEffect, useMemo, useState } from 'react';
import { db } from './firebase';
import { collection, onSnapshot, query, orderBy } from 'firebase/firestore';

export default function Feed(){
  const [posts, setPosts] = useState([]);

  useEffect(() => {
    const q = query(collection(db, 'posts'), orderBy('createdAt', 'desc'));
    return onSnapshot(q, (snap) => {
      const rows = snap.docs.map(d => ({ id: d.id, ...d.data() }));
      setPosts(rows);
    });
  }, []);

  const items = useMemo(() => posts.map(p => {
    const when = p.createdAt?.toDate ? p.createdAt.toDate() : null;
    return { ...p, when };
  }), [posts]);

  return (
    <div className="card" style={{marginTop:12}}>
      <h3>Fan Feed</h3>
      {items.length === 0 && <p>No posts yet.</p>}
      <ul style={{listStyle:'none', padding:0, margin:0}}>
        {items.map(p => (
          <li key={p.id} style={{borderBottom:'1px solid #eee', padding:'10px 0'}}>
            <div style={{fontSize:14, opacity:.7}}>
              {p.when ? p.when.toLocaleString() : '…'}
            </div>
            <div style={{marginTop:4, fontSize:16, lineHeight:1.4}}>
              {p.text}
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
