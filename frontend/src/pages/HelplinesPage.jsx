// src/pages/HelplinesPage.jsx
import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { Phone, Search, Globe, AlertTriangle, ExternalLink } from 'lucide-react';

export default function HelplinesPage() {
  const { API } = useAuth();
  const [grouped,  setGrouped]  = useState({});
  const [search,   setSearch]   = useState('');
  const [crisis,   setCrisis]   = useState(false);
  const [loading,  setLoading]  = useState(true);
  const [error,    setError]    = useState('');

  useEffect(() => {
    const params = new URLSearchParams();
    if (search)  params.set('country', search);
    if (crisis)  params.set('crisis', 'true');
    setLoading(true);
    API.get(`/helplines?${params}`)
      .then(({ data }) => setGrouped(data.grouped || {}))
      .catch(() => setError('Could not load helplines. Please try again.'))
      .finally(() => setLoading(false));
  }, [API, search, crisis]);

  const countries = Object.keys(grouped).sort();

  return (
    <div style={{ maxWidth:860, margin:'0 auto', padding:'32px 24px' }}>
      {/* Header */}
      <div style={{ marginBottom:28 }}>
        <div style={{ display:'flex', alignItems:'center', gap:10, marginBottom:8 }}>
          <div style={{ width:38, height:38, borderRadius:10, background:'#fdf0ec', display:'flex', alignItems:'center', justifyContent:'center' }}>
            <Phone size={18} color="var(--coral)"/>
          </div>
          <h1 style={{ fontSize:26 }}>Helplines directory</h1>
        </div>
        <p style={{ color:'var(--ink-mid)', fontSize:14 }}>
          Verified crisis and mental health helplines from around the world.
        </p>
      </div>

      {/* Crisis banner */}
      <div style={{ background:'#fff4e5', border:'1px solid #f0c04a', borderRadius:12, padding:'14px 18px', marginBottom:24, display:'flex', gap:12, alignItems:'flex-start' }}>
        <AlertTriangle size={18} color="#b36b00" style={{flexShrink:0, marginTop:2}}/>
        <div style={{ fontSize:13, color:'#7a4a00', lineHeight:1.6 }}>
          <strong>If you are in immediate danger</strong> — please call your local emergency services (112, 911, 999, etc.) or go to your nearest emergency room immediately.
        </div>
      </div>

      {/* Filters */}
      <div style={{ display:'flex', gap:12, marginBottom:24, flexWrap:'wrap', alignItems:'center' }}>
        <div style={{ position:'relative', flex:'1 1 240px' }}>
          <Search size={15} style={{ position:'absolute', left:12, top:'50%', transform:'translateY(-50%)', color:'var(--ink-lt)' }}/>
          <input className="input" placeholder="Search by country…" value={search}
            onChange={e => setSearch(e.target.value)}
            style={{ paddingLeft:36 }}/>
        </div>
        <label style={{ display:'flex', alignItems:'center', gap:8, fontSize:13, fontWeight:500, cursor:'pointer', color:'var(--ink-mid)', userSelect:'none' }}>
          <input type="checkbox" checked={crisis} onChange={e => setCrisis(e.target.checked)}
            style={{ accentColor:'var(--coral)', width:15, height:15 }}/>
          Crisis lines only
        </label>
      </div>

      {/* Loading */}
      {loading && (
        <div style={{ textAlign:'center', padding:60 }}>
          <div className="spinner" style={{ width:28, height:28, margin:'0 auto 12px' }}/>
          <p style={{ fontSize:13, color:'var(--ink-lt)' }}>Loading helplines…</p>
        </div>
      )}

      {/* Error */}
      {error && !loading && (
        <div style={{ padding:'16px 20px', background:'#fdf0ec', borderRadius:12, fontSize:13, color:'var(--coral)', border:'1px solid #f0c4b4' }}>
          {error}
        </div>
      )}

      {/* Results */}
      {!loading && !error && countries.length === 0 && (
        <div style={{ textAlign:'center', padding:60, color:'var(--ink-lt)' }}>
          <Globe size={32} style={{ marginBottom:12, opacity:0.4 }}/>
          <p>No helplines found for "{search}"</p>
        </div>
      )}

      {!loading && countries.map(country => (
        <div key={country} style={{ marginBottom:24 }}>
          <div style={{ display:'flex', alignItems:'center', gap:8, marginBottom:12 }}>
            <Globe size={14} color="var(--sage)"/>
            <h2 style={{ fontSize:17, fontFamily:'DM Serif Display,serif' }}>{country}</h2>
            <span className="badge badge-sage" style={{ fontSize:11 }}>
              {grouped[country].length} {grouped[country].length === 1 ? 'service' : 'services'}
            </span>
          </div>
          <div style={{ display:'flex', flexDirection:'column', gap:10 }}>
            {grouped[country].map((h, i) => (
              <div key={i} className="card" style={{ padding:'16px 20px', display:'flex', alignItems:'center', justifyContent:'space-between', gap:16, flexWrap:'wrap' }}>
                <div style={{ flex:1, minWidth:200 }}>
                  <div style={{ display:'flex', alignItems:'center', gap:8, marginBottom:4 }}>
                    <span style={{ fontSize:14, fontWeight:500 }}>{h.organization}</span>
                    {h.crisis && <span className="badge badge-coral" style={{ fontSize:11 }}>Crisis</span>}
                  </div>
                  <div style={{ display:'flex', alignItems:'center', gap:6 }}>
                    <Phone size={13} color="var(--sage)"/>
                    <span style={{ fontSize:13, fontWeight:600, color:'var(--sage-dk)', fontVariantNumeric:'tabular-nums' }}>{h.phone}</span>
                  </div>
                </div>
                {h.url && (
                  <a href={h.url} target="_blank" rel="noreferrer"
                    style={{ display:'flex', alignItems:'center', gap:6, fontSize:12, color:'var(--sage)', textDecoration:'none', fontWeight:500, flexShrink:0 }}>
                    Visit site <ExternalLink size={12}/>
                  </a>
                )}
              </div>
            ))}
          </div>
        </div>
      ))}

      <p style={{ textAlign:'center', fontSize:12, color:'var(--ink-lt)', marginTop:20, paddingTop:20, borderTop:'1px solid var(--border)' }}>
        Helpline data is scraped from public directories and verified periodically. Always confirm numbers are current before calling.
      </p>
    </div>
  );
}
