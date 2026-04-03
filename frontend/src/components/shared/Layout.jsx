// src/components/shared/Layout.jsx
import { Outlet, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { MessageCircle, Brain, Phone, LogOut, Leaf } from 'lucide-react';

const NAV = [
  { to: '/chat',      icon: MessageCircle, label: 'Chat Support' },
  { to: '/predict',   icon: Brain,         label: 'Check Symptoms' },
  { to: '/helplines', icon: Phone,         label: 'Helplines' },
];

export default function Layout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => { logout(); navigate('/'); };

  return (
    <div style={{ display:'flex', height:'100vh', overflow:'hidden' }}>
      {/* Sidebar */}
      <aside style={{
        width: 220,
        background: 'var(--card)',
        borderRight: '1px solid var(--border)',
        display: 'flex',
        flexDirection: 'column',
        padding: '24px 0',
        flexShrink: 0,
      }}>
        {/* Logo */}
        <div style={{ padding: '0 20px 28px', display:'flex', alignItems:'center', gap:10 }}>
          <div style={{
            width:36, height:36, borderRadius:10,
            background:'var(--sage)', display:'flex', alignItems:'center', justifyContent:'center'
          }}>
            <Leaf size={18} color="#fff" />
          </div>
          <span style={{ fontFamily:'DM Serif Display, serif', fontSize:20, color:'var(--ink)' }}>MindEase</span>
        </div>

        {/* Nav links */}
        <nav style={{ flex:1, padding:'0 12px', display:'flex', flexDirection:'column', gap:4 }}>
          {NAV.map(({ to, icon: Icon, label }) => (
            <NavLink key={to} to={to} style={({ isActive }) => ({
              display:'flex', alignItems:'center', gap:10,
              padding:'10px 12px', borderRadius:'var(--radius-sm)',
              textDecoration:'none', fontSize:14, fontWeight:500,
              color: isActive ? 'var(--sage-dk)' : 'var(--ink-mid)',
              background: isActive ? 'var(--sage-lt)' : 'transparent',
              transition:'all 0.15s',
            })}>
              <Icon size={17} />
              {label}
            </NavLink>
          ))}
        </nav>

        {/* User + logout */}
        <div style={{ padding:'0 12px', borderTop:'1px solid var(--border)', paddingTop:16, marginTop:8 }}>
          <div style={{ padding:'8px 12px', fontSize:13, color:'var(--ink-mid)' }}>
            <div style={{ fontWeight:500, color:'var(--ink)', marginBottom:2 }}>{user?.name}</div>
            <div style={{ fontSize:12 }}>{user?.email}</div>
          </div>
          <button className="btn btn-ghost" onClick={handleLogout}
            style={{ width:'100%', justifyContent:'flex-start', marginTop:4, padding:'9px 12px', borderRadius:'var(--radius-sm)' }}>
            <LogOut size={15} /> Sign out
          </button>
        </div>
      </aside>

      {/* Main content */}
      <main style={{ flex:1, overflow:'auto' }}>
        <Outlet />
      </main>
    </div>
  );
}
