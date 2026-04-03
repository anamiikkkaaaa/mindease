// src/pages/ChatPage.jsx
import { useState, useEffect, useRef, useCallback } from 'react';
import { useAuth } from '../context/AuthContext';
import { Send, Plus, MessageCircle, Clock } from 'lucide-react';

const QUICK_PROMPTS = [
  "I've been feeling really anxious lately",
  "I can't sleep and my mind won't stop",
  "I feel overwhelmed and don't know where to start",
  "Can you teach me a breathing exercise?",
];

function TypingIndicator() {
  return (
    <div style={{ display:'flex', gap:4, padding:'12px 16px', alignItems:'center' }}>
      <span className="dot"/>
      <span className="dot"/>
      <span className="dot"/>
    </div>
  );
}

function Message({ msg }) {
  const isUser = msg.role === 'user';
  return (
    <div className="fade-up" style={{
      display:'flex', justifyContent: isUser ? 'flex-end' : 'flex-start',
      marginBottom:12,
    }}>
      {!isUser && (
        <div style={{
          width:32, height:32, borderRadius:'50%', background:'var(--sage-lt)',
          display:'flex', alignItems:'center', justifyContent:'center',
          fontSize:15, flexShrink:0, marginRight:8, alignSelf:'flex-end'
        }}>🌿</div>
      )}
      <div style={{
        maxWidth:'72%',
        padding:'12px 16px',
        borderRadius: isUser ? '18px 18px 4px 18px' : '18px 18px 18px 4px',
        background: isUser ? 'var(--sage)' : 'var(--card)',
        color: isUser ? '#fff' : 'var(--ink)',
        border: isUser ? 'none' : '1px solid var(--border)',
        fontSize:14, lineHeight:1.65,
        boxShadow: '0 1px 4px rgba(30,42,38,0.06)',
      }}>
        {msg.text}
        <div style={{ fontSize:11, opacity:0.55, marginTop:4, textAlign: isUser ? 'right' : 'left' }}>
          {new Date(msg.timestamp || Date.now()).toLocaleTimeString([], { hour:'2-digit', minute:'2-digit' })}
        </div>
      </div>
    </div>
  );
}

export default function ChatPage() {
  const { API, user } = useAuth();
  const [sessions, setSessions]   = useState([]);
  const [sessionId, setSessionId] = useState(null);
  const [messages, setMessages]   = useState([]);
  const [input, setInput]         = useState('');
  const [loading, setLoading]     = useState(false);
  const [typing, setTyping]       = useState(false);
  const bottomRef = useRef(null);
  const inputRef  = useRef(null);

  // Load past sessions on mount
  useEffect(() => {
    API.get('/chat/history').then(({ data }) => setSessions(data.sessions || [])).catch(() => {});
  }, [API]);

  // Auto-scroll
  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior:'smooth' }); }, [messages, typing]);

  const loadSession = useCallback(async (sid) => {
    try {
      const { data } = await API.get(`/chat/history/${sid}`);
      setMessages(data.session.messages || []);
      setSessionId(sid);
    } catch {}
  }, [API]);

  const startNew = () => { setSessionId(null); setMessages([]); };

  const send = useCallback(async (text) => {
    const msg = text || input.trim();
    if (!msg || loading) return;
    setInput('');

    const userMsg = { role:'user', text:msg, timestamp: new Date() };
    setMessages(m => [...m, userMsg]);
    setTyping(true);
    setLoading(true);

    try {
      const { data } = await API.post('/chat/message', {
        message: msg,
        sessionId,
        history: messages.slice(-12),
      });

      setTyping(false);
      const botMsg = { role:'bot', text:data.reply, timestamp: new Date() };
      setMessages(m => [...m, botMsg]);

      if (!sessionId) {
        setSessionId(data.sessionId);
        // Refresh sessions list
        API.get('/chat/history').then(({ data }) => setSessions(data.sessions || []));
      }
    } catch {
      setTyping(false);
      setMessages(m => [...m, { role:'bot', text:"I'm sorry, I couldn't connect right now. Please try again.", timestamp: new Date() }]);
    } finally { setLoading(false); }
  }, [API, input, messages, sessionId, loading]);

  const handleKey = e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(); } };

  return (
    <div style={{ display:'flex', height:'100vh', overflow:'hidden' }}>
      {/* Sessions sidebar */}
      <div style={{
        width:220, borderRight:'1px solid var(--border)', display:'flex', flexDirection:'column',
        background:'var(--card)', overflow:'hidden'
      }}>
        <div style={{ padding:'20px 14px 12px', borderBottom:'1px solid var(--border)' }}>
          <button className="btn btn-primary" onClick={startNew} style={{ width:'100%', justifyContent:'center', fontSize:13, padding:'9px' }}>
            <Plus size={15}/> New chat
          </button>
        </div>
        <div style={{ flex:1, overflow:'auto', padding:'8px 8px' }}>
          {sessions.length === 0 && (
            <p style={{ fontSize:12, color:'var(--ink-lt)', textAlign:'center', padding:'20px 8px' }}>
              No previous chats yet
            </p>
          )}
          {sessions.map(s => (
            <button key={s.sessionId} onClick={() => loadSession(s.sessionId)}
              style={{
                width:'100%', textAlign:'left', padding:'9px 10px', borderRadius:8, border:'none',
                background: s.sessionId === sessionId ? 'var(--sage-lt)' : 'transparent',
                cursor:'pointer', marginBottom:2, display:'flex', gap:8, alignItems:'flex-start',
              }}>
              <MessageCircle size={13} style={{ color:'var(--sage)', flexShrink:0, marginTop:2 }}/>
              <div>
                <div style={{ fontSize:12, fontWeight:500, color:'var(--ink)', overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap', maxWidth:140 }}>
                  {s.messages?.[0]?.text?.slice(0,40) || 'Chat session'}
                </div>
                <div style={{ fontSize:11, color:'var(--ink-lt)', display:'flex', gap:3, alignItems:'center', marginTop:1 }}>
                  <Clock size={10}/> {new Date(s.createdAt).toLocaleDateString()}
                </div>
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Chat area */}
      <div style={{ flex:1, display:'flex', flexDirection:'column', overflow:'hidden' }}>
        {/* Header */}
        <div style={{ padding:'16px 24px', borderBottom:'1px solid var(--border)', background:'var(--card)' }}>
          <h2 style={{ fontSize:16, fontWeight:500 }}>Chat support</h2>
          <p style={{ fontSize:12, color:'var(--ink-lt)', marginTop:2 }}>
            MindEase is here to listen. Not a substitute for professional help.
          </p>
        </div>

        {/* Messages */}
        <div style={{ flex:1, overflow:'auto', padding:'20px 24px' }}>
          {messages.length === 0 && (
            <div style={{ textAlign:'center', paddingTop:40 }}>
              <div style={{ fontSize:40, marginBottom:12 }}>🌿</div>
              <h3 style={{ fontSize:22, marginBottom:8 }}>Hello, {user?.name?.split(' ')[0]}</h3>
              <p style={{ color:'var(--ink-mid)', fontSize:14, marginBottom:28 }}>
                I'm here to listen. How are you feeling today?
              </p>
              <div style={{ display:'flex', flexWrap:'wrap', gap:8, justifyContent:'center' }}>
                {QUICK_PROMPTS.map(p => (
                  <button key={p} onClick={() => send(p)} className="btn btn-ghost"
                    style={{ fontSize:13, padding:'8px 16px' }}>{p}</button>
                ))}
              </div>
            </div>
          )}
          {messages.map((msg, i) => <Message key={i} msg={msg} />)}
          {typing && (
            <div style={{ display:'flex', alignItems:'flex-end', marginBottom:12 }}>
              <div style={{ width:32, height:32, borderRadius:'50%', background:'var(--sage-lt)', display:'flex', alignItems:'center', justifyContent:'center', marginRight:8 }}>🌿</div>
              <div className="card" style={{ padding:'4px 4px' }}><TypingIndicator /></div>
            </div>
          )}
          <div ref={bottomRef}/>
        </div>

        {/* Input bar */}
        <div style={{ padding:'16px 24px', borderTop:'1px solid var(--border)', background:'var(--card)' }}>
          <div style={{ display:'flex', gap:10, alignItems:'flex-end', background:'var(--surface)', border:'1.5px solid var(--border)', borderRadius:14, padding:'8px 8px 8px 16px', transition:'border-color 0.15s' }}
            onFocus={() => {}} >
            <textarea
              ref={inputRef}
              value={input}
              onChange={e => setInput(e.target.value)}
              onKeyDown={handleKey}
              placeholder="Share what's on your mind…"
              rows={1}
              style={{
                flex:1, border:'none', background:'transparent', outline:'none',
                fontFamily:'DM Sans, sans-serif', fontSize:14, resize:'none',
                color:'var(--ink)', lineHeight:1.5, maxHeight:120, overflowY:'auto'
              }}
            />
            <button className="btn btn-primary" onClick={() => send()} disabled={loading || !input.trim()}
              style={{ padding:'9px 12px', borderRadius:10, flexShrink:0 }}>
              <Send size={16}/>
            </button>
          </div>
          <p style={{ fontSize:11, color:'var(--ink-lt)', textAlign:'center', marginTop:8 }}>
            If you are in crisis, please contact a helpline immediately.
          </p>
        </div>
      </div>
    </div>
  );
}
