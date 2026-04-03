// src/pages/LoginPage.jsx
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Eye, EyeOff } from 'lucide-react';
import { AuthLayout, labelStyle } from './SignupPage';

export default function LoginPage() {
  const { login } = useAuth();
  const nav = useNavigate();
  const [form, setForm]       = useState({ email:'', password:'' });
  const [error, setError]     = useState('');
  const [loading, setLoading] = useState(false);
  const [showPw, setShowPw]   = useState(false);

  const handleChange = e => setForm(f => ({ ...f, [e.target.name]: e.target.value }));

  const handleSubmit = async e => {
    e.preventDefault();
    setError(''); setLoading(true);
    try {
      await login(form.email, form.password);
      nav('/chat');
    } catch (err) {
      setError(err.response?.data?.message || 'Login failed. Please try again.');
    } finally { setLoading(false); }
  };

  return (
    <AuthLayout title="Welcome back" subtitle="Sign in to continue your journey">
      <form onSubmit={handleSubmit} style={{ display:'flex', flexDirection:'column', gap:14 }}>
        {error && (
          <div style={{ background:'#fdf0ec', border:'1px solid #f0c4b4', borderRadius:10, padding:'10px 14px', fontSize:13, color:'#d4826a' }}>
            {error}
          </div>
        )}

        <div>
          <label style={labelStyle}>Email</label>
          <input className="input" type="email" name="email" placeholder="you@example.com"
            value={form.email} onChange={handleChange} required />
        </div>

        <div>
          <label style={labelStyle}>Password</label>
          <div style={{ position:'relative' }}>
            <input className="input" type={showPw ? 'text' : 'password'} name="password"
              placeholder="••••••••" value={form.password} onChange={handleChange}
              required style={{ paddingRight:42 }} />
            <button type="button" onClick={() => setShowPw(s => !s)}
              style={{ position:'absolute', right:12, top:'50%', transform:'translateY(-50%)', background:'none', border:'none', cursor:'pointer', color:'#8fa89f' }}>
              {showPw ? <EyeOff size={16}/> : <Eye size={16}/>}
            </button>
          </div>
        </div>

        <button className="btn btn-primary" type="submit" disabled={loading}
          style={{ width:'100%', justifyContent:'center', padding:'12px', marginTop:4 }}>
          {loading
            ? <><span className="spinner" style={{width:16,height:16}}/>Signing in…</>
            : 'Sign in'}
        </button>
      </form>

      <p style={{ textAlign:'center', marginTop:18, fontSize:14, color:'#4a5e57' }}>
        No account?{' '}
        <Link to="/signup" style={{ color:'#3d6157', fontWeight:500, textDecoration:'none' }}>
          Create one
        </Link>
      </p>
    </AuthLayout>
  );
}
