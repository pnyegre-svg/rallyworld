import { useEffect, useState } from 'react';
import { Routes, Route, Link } from 'react-router-dom';
import { auth, provider, db } from './firebase';
import { signInWithPopup, onAuthStateChanged, signOut } from 'firebase/auth';
import { doc, getDoc, setDoc } from 'firebase/firestore';

import Organizer from './Organizer';
import Timekeeper from './Timekeeper';
import Fan from './Fan';
import PostComposer from './PostComposer';
import Feed from './Feed';
import CompetitorProfile from './CompetitorProfile';

export default function App(){
  const [user,setUser] = useState(null);
  const [role,setRole] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(()=>{
    const unsub = onAuthStateChanged(auth, async(u)=>{
      setUser(u);
      if (u) {
        const ref = doc(db,'users',u.uid);
        const snap = await getDoc(ref);
        if(!snap.exists()){
          await setDoc(ref,{ role:'fan', name: u.displayName || 'Anon', createdAt: Date.now() });
          setRole('fan');
        } else {
          setRole(snap.data().role || 'fan');
        }
      } else {
        setRole(null);
      }
      setLoading(false);
    });
    return ()=>unsub();
  },[]);

  const LogoutBtn = user ? (
    <button
      onClick={()=>signOut(auth)}
      style={{ marginLeft: 12, background: '#FF8C00', color: 'white', padding: '6px 12px', borderRadius: 6 }}
    >
      Logout
    </button>
  ) : null;

  if(!user){
    return (
      <div style={{padding:20, maxWidth: 900, margin:'0 auto'}}>
        <h1>RallyWorld</h1>
        <p>Sign in to continue:</p>
        <button className="cta" onClick={()=>signInWithPopup(auth,provider)}>Sign in with Google</button>
      </div>
    );
  }

  return (
    <div style={{padding:20, maxWidth: 1000, margin:'0 auto'}}>
      <div style={{display:'flex', alignItems:'center', justifyContent:'space-between'}}>
        <Link to="/"><h1>RallyWorld</h1></Link>
        <div>
          <span style={{marginRight: 8, fontSize: 14, opacity: .8}}>
            {user.email} — role: <b>{role || '...'}</b>
          </span>
          {LogoutBtn}
        </div>
      </div>

      <Routes>
        <Route path="/" element={
          <div>
            {loading && <p>Loading…</p>}
            {role === 'organizer' && <Organizer />}
            {role === 'timekeeper' && <Timekeeper />}
            <PostComposer disabled={!(role === 'organizer' || role === 'competitor')} />
            <Feed />
            {(!role || (role !== 'organizer' && role !== 'timekeeper' && role !== 'competitor')) && <Fan />}
          </div>
        } />
        <Route path="/competitor/:id" element={<CompetitorProfile />} />
      </Routes>
    </div>
  );
}
