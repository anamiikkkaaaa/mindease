// src/pages/LandingPage.jsx
import { useNavigate } from 'react-router-dom';
import { MessageCircle, Brain, Phone, ArrowRight, Leaf } from 'lucide-react';

const FEATURES = [
  { icon: MessageCircle, color: 'var(--sage)',    bg: 'var(--sage-lt)',  title: 'Empathetic Chat', desc: 'Talk to a supportive AI trained on real mental health conversations, available 24/7.' },
  { icon: Brain,         color: 'var(--lavender)',bg: 'var(--lav-lt)',   title: 'Symptom Check',  desc: 'Describe how you feel or answer a few questions to get insight into possible conditions.' },
  { icon: Phone,         color: 'var(--coral)',   bg: '#fdf0ec',         title: 'Find Help',      desc: 'Instantly access verified crisis helplines and mental health resources for your country.' },
];

export default function LandingPage() {
  const nav = useNavigate();
  return (
    <div style={{ minHeight:'100vh', background:'var(--surface)' }}>
      {/* Nav bar */}
      <header style={{
        display:'flex', alignItems:'center', justifyContent:'space-between',
        padding:'18px 48px', background:'var(--card)',
        borderBottom:'1px solid var(--border)', position:'sticky', top:0, zIndex:10
      }}>
        <div style={{ display:'flex', alignItems:'center', gap:10 }}>
          <div style={{ width:32, height:32, borderRadius:8, background:'var(--sage)', display:'flex', alignItems:'center', justifyContent:'center' }}>
            <Leaf size={15} color="#fff" />
          </div>
          <span style={{ fontFamily:'DM Serif Display,serif', fontSize:20 }}>MindEase</span>
        </div>
        <div style={{ display:'flex', gap:12 }}>
          <button className="btn btn-ghost" onClick={() => nav('/login')}>Sign in</button>
          <button className="btn btn-primary" onClick={() => nav('/signup')}>Get started <ArrowRight size={15}/></button>
        </div>
      </header>

      {/* Hero */}
      <section style={{ textAlign:'center', padding:'96px 24px 64px', maxWidth:700, margin:'0 auto' }}>
        <div className="badge badge-sage" style={{ marginBottom:20 }}>Mental health support, always available</div>
        <h1 style={{ fontSize:'clamp(36px,6vw,58px)', color:'var(--ink)', marginBottom:20, lineHeight:1.1 }}>
          You don't have to<br /><em>face this alone</em>
        </h1>
        <p style={{ fontSize:18, color:'var(--ink-mid)', maxWidth:520, margin:'0 auto 36px', lineHeight:1.7 }}>
          MindEase combines AI conversation, symptom awareness, and real crisis resources to support your mental wellbeing every day.
        </p>
        <div style={{ display:'flex', gap:12, justifyContent:'center', flexWrap:'wrap' }}>
          <button className="btn btn-primary" style={{ fontSize:16, padding:'13px 28px' }} onClick={() => nav('/signup')}>
            Start for free <ArrowRight size={16} />
          </button>
          <button className="btn btn-ghost" style={{ fontSize:16, padding:'13px 28px' }} onClick={() => nav('/helplines')}>
            Find helplines
          </button>
        </div>
      </section>

      {/* Features */}
      <section style={{ display:'flex', gap:24, justifyContent:'center', flexWrap:'wrap', padding:'0 32px 96px', maxWidth:1100, margin:'0 auto' }}>
        {FEATURES.map(({ icon: Icon, color, bg, title, desc }) => (
          <div key={title} className="card" style={{ flex:'1 1 280px', maxWidth:340, padding:28 }}>
            <div style={{ width:44, height:44, borderRadius:12, background:bg, display:'flex', alignItems:'center', justifyContent:'center', marginBottom:16 }}>
              <Icon size={20} color={color} />
            </div>
            <h3 style={{ fontFamily:'DM Serif Display,serif', fontSize:20, marginBottom:8 }}>{title}</h3>
            <p style={{ color:'var(--ink-mid)', fontSize:14, lineHeight:1.7 }}>{desc}</p>
          </div>
        ))}
      </section>

      {/* Disclaimer */}
      <footer style={{ textAlign:'center', padding:'20px 24px 32px', fontSize:12, color:'var(--ink-lt)', borderTop:'1px solid var(--border)' }}>
        MindEase is a supportive tool and does not replace professional medical advice, diagnosis, or treatment.
        If you are in crisis, please contact a helpline immediately.
      </footer>
    </div>
  );
}
