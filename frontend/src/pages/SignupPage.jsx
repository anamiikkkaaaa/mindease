// src/pages/SignupPage.jsx
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Eye, EyeOff } from 'lucide-react';

// ── Shared Auth layout (used by both Login and Signup) ───────────────────────
export const labelStyle = { display:'block', fontSize:13, fontWeight:500, color:'var(--ink-mid)', marginBottom:5 };

export function AuthLayout({ title, subtitle, children }) {
  return (
    <div style={{
      minHeight:'100vh', display:'flex', alignItems:'center', justifyContent:'center',
      background:'var(--surface)', padding:24
    }}>
      <div style={{ width:'100%', maxWidth:420 }}>
        {/* Logo */}
        <div style={{ textAlign:'center', marginBottom:32 }}>
          <div style={{ width:48, height:48, borderRadius:14, background:'var(--sage)', display:'inline-flex', alignItems:'center', justifyContent:'center', marginBottom:12 }}>
            <span style={{ fontSize:22 }}>🌿</span>
          </div>
          <h1 style={{ fontSize:26, color:'var(--ink)', marginBottom:6 }}>{title}</h1>
          <p style={{ color:'var(--ink-mid)', fontSize:14 }}>{subtitle}</p>
        </div>
        <div className="card" style={{ padding:32 }}>{children}</div>
        <p style={{ textAlign:'center', marginTop:20, fontSize:12, color:'var(--ink-lt)' }}>
          MindEase does not replace professional mental health care.
        </p>
      </div>
    </div>
  );
}

export default function SignupPage() {
  const { signup } = useAuth();
  const nav = useNavigate();
  const [form, setForm]       = useState({ name:'', email:'', password:'', confirm:'' });
  const [error, setError]     = useState('');
  const [loading, setLoading] = useState(false);
  const [showPw, setShowPw]   = useState(false);

  const handleChange = e => setForm(f => ({ ...f, [e.target.name]: e.target.value }));

  const handleSubmit = async e => {
    e.preventDefault();
    setError('');
    if (form.password !== form.confirm) { setError('Passwords do not match.'); return; }
    if (form.password.length < 6)       { setError('Password must be at least 6 characters.'); return; }
    setLoading(true);
    try {
      await signup(form.name, form.email, form.password);
      nav('/chat');
    } catch (err) {
      setError(err.response?.data?.message || 'Signup failed. Please try again.');
    } finally { setLoading(false); }
  };

  return <AuthLayout title="Create account" subtitle="Start your mental wellness journey">
    <form onSubmit={handleSubmit} style={{ display:'flex', flexDirection:'column', gap:13 }}>
      {error && <div style={{ background:'#fdf0ec', border:'1px solid #f0c4b4', borderRadius:10, padding:'10px 14px', fontSize:13, color:'var(--coral)' }}>{error}</div>}

      <div>
        <label style={labelStyle}>Your name</label>
        <input className="input" name="name" placeholder="Alex" value={form.name} onChange={handleChange} required />
      </div>
      <div>
        <label style={labelStyle}>Email</label>
        <input className="input" type="email" name="email" placeholder="you@example.com" value={form.email} onChange={handleChange} required />
      </div>
      <div>
        <label style={labelStyle}>Password</label>
        <div style={{ position:'relative' }}>
          <input className="input" type={showPw ? 'text' : 'password'} name="password"
            placeholder="Min. 6 characters" value={form.password} onChange={handleChange}
            required style={{ paddingRight:42 }} />
          <button type="button" onClick={() => setShowPw(s=>!s)}
            style={{ position:'absolute', right:12, top:'50%', transform:'translateY(-50%)', background:'none', border:'none', cursor:'pointer', color:'var(--ink-lt)' }}>
            {showPw ? <EyeOff size={16}/> : <Eye size={16}/>}
          </button>
        </div>
      </div>
      <div>
        <label style={labelStyle}>Confirm password</label>
        <input className="input" type={showPw ? 'text' : 'password'} name="confirm"
          placeholder="Repeat password" value={form.confirm} onChange={handleChange} required />
      </div>

      <button className="btn btn-primary" type="submit" disabled={loading}
        style={{ width:'100%', justifyContent:'center', padding:'12px', marginTop:6 }}>
        {loading ? <><span className="spinner" style={{width:16,height:16}}/>Creating account…</> : 'Create account'}
      </button>
    </form>
    <p style={{ textAlign:'center', marginTop:18, fontSize:14, color:'var(--ink-mid)' }}>
      Already have an account? <Link to="/login" style={{ color:'var(--sage-dk)', fontWeight:500, textDecoration:'none' }}>Sign in</Link>
    </p>
  </AuthLayout>;
}
