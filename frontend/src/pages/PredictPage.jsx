// src/pages/PredictPage.jsx
import { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { Brain, FileText, ClipboardList, AlertCircle, ChevronRight } from 'lucide-react';

const QUESTIONNAIRE = [
  { id:'q1', question:'How often have you felt persistently sad or hopeless in the past 2 weeks?', options:['Not at all','Several days','More than half the days','Nearly every day'] },
  { id:'q2', question:'How often have you felt excessive worry or anxiety that is hard to control?', options:['Rarely','Occasionally','Frequently','Almost constantly'] },
  { id:'q3', question:'Do you experience sudden episodes of intense fear with physical symptoms (racing heart, sweating)?', options:['Never','Once or twice','Weekly','Daily'] },
  { id:'q4', question:'Have you experienced a traumatic event and find yourself reliving it?', options:['No','Occasionally','Frequently','It dominates my thoughts'] },
  { id:'q5', question:'Do you have repetitive thoughts or behaviours that are difficult to control?', options:['No','Mildly','Moderately','Severely'] },
  { id:'q6', question:'How is your sleep?', options:['Normal','Slightly disrupted','Often disrupted','Severely disrupted'] },
  { id:'q7', question:'How is your ability to concentrate on daily tasks?', options:['Normal','Slightly reduced','Significantly reduced','Unable to concentrate'] },
  { id:'q8', question:'Have you had thoughts of harming yourself?', options:['Never','Rarely','Sometimes','Often'] },
];

const CONFIDENCE_COLOR = (c) => c >= 0.75 ? 'var(--sage-dk)' : c >= 0.5 ? '#8a6a00' : 'var(--coral)';
const CONFIDENCE_BG    = (c) => c >= 0.75 ? 'var(--sage-lt)' : c >= 0.5 ? 'var(--warm-lt)' : '#fdf0ec';

export default function PredictPage() {
  const { API } = useAuth();
  const [mode, setMode]       = useState('text'); // 'text' | 'questionnaire'
  const [text, setText]       = useState('');
  const [answers, setAnswers] = useState({});
  const [result, setResult]   = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError]     = useState('');

  const allAnswered = QUESTIONNAIRE.every(q => answers[q.id]);

  const handleText = async () => {
    if (text.trim().length < 20) { setError('Please write at least a sentence or two for a meaningful analysis.'); return; }
    setError(''); setLoading(true); setResult(null);
    try {
      const { data } = await API.post('/predict/text', { text });
      setResult(data);
    } catch (e) { setError(e.response?.data?.message || 'Analysis failed.'); }
    finally { setLoading(false); }
  };

  const handleQuestionnaire = async () => {
    setError(''); setLoading(true); setResult(null);
    try {
      const formatted = {};
      QUESTIONNAIRE.forEach(q => { formatted[q.question] = answers[q.id]; });
      const { data } = await API.post('/predict/questionnaire', { answers: formatted });
      setResult(data);
    } catch (e) { setError(e.response?.data?.message || 'Analysis failed.'); }
    finally { setLoading(false); }
  };

  return (
    <div style={{ maxWidth:740, margin:'0 auto', padding:'32px 24px' }}>
      {/* Header */}
      <div style={{ marginBottom:28 }}>
        <div style={{ display:'flex', alignItems:'center', gap:10, marginBottom:8 }}>
          <div style={{ width:38, height:38, borderRadius:10, background:'var(--lav-lt)', display:'flex', alignItems:'center', justifyContent:'center' }}>
            <Brain size={18} color="var(--lavender)"/>
          </div>
          <h1 style={{ fontSize:26 }}>Symptom check</h1>
        </div>
        <p style={{ color:'var(--ink-mid)', fontSize:14 }}>
          This tool uses a machine learning model trained on labelled mental health text. Results are for awareness only — not a clinical diagnosis.
        </p>
      </div>

      {/* Mode tabs */}
      <div style={{ display:'flex', gap:8, marginBottom:24, background:'var(--card)', border:'1px solid var(--border)', borderRadius:12, padding:4, width:'fit-content' }}>
        {[
          { key:'text',          label:'Describe in words', icon: FileText },
          { key:'questionnaire', label:'Answer questions',  icon: ClipboardList },
        ].map(({ key, label, icon:Icon }) => (
          <button key={key} onClick={() => { setMode(key); setResult(null); setError(''); }}
            style={{
              display:'flex', alignItems:'center', gap:7, padding:'9px 18px',
              borderRadius:9, border:'none', cursor:'pointer', fontSize:13, fontWeight:500,
              background: mode === key ? 'var(--sage)' : 'transparent',
              color:       mode === key ? '#fff' : 'var(--ink-mid)',
              transition:'all 0.15s',
            }}>
            <Icon size={14}/>{label}
          </button>
        ))}
      </div>

      {/* Text mode */}
      {mode === 'text' && (
        <div className="card fade-up" style={{ padding:24, marginBottom:20 }}>
          <label style={{ display:'block', fontSize:13, fontWeight:500, color:'var(--ink-mid)', marginBottom:8 }}>
            Describe how you've been feeling (the more detail, the better)
          </label>
          <textarea
            value={text} onChange={e => setText(e.target.value)}
            placeholder="e.g. I've been feeling extremely anxious for weeks, struggling to sleep, and keep having intrusive thoughts that I can't control..."
            style={{
              width:'100%', minHeight:140, padding:'12px 14px',
              border:'1.5px solid var(--border)', borderRadius:10,
              fontFamily:'DM Sans, sans-serif', fontSize:14, resize:'vertical',
              outline:'none', color:'var(--ink)', lineHeight:1.6
            }}
          />
          <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginTop:12 }}>
            <span style={{ fontSize:12, color:'var(--ink-lt)' }}>{text.length} characters</span>
            <button className="btn btn-primary" onClick={handleText} disabled={loading || text.trim().length < 20}
              style={{ padding:'10px 20px' }}>
              {loading ? <><span className="spinner" style={{width:14,height:14}}/>Analysing…</> : <>Analyse <ChevronRight size={15}/></>}
            </button>
          </div>
        </div>
      )}

      {/* Questionnaire mode */}
      {mode === 'questionnaire' && (
        <div className="fade-up">
          {QUESTIONNAIRE.map((q, i) => (
            <div key={q.id} className="card" style={{ padding:20, marginBottom:14 }}>
              <p style={{ fontSize:14, fontWeight:500, marginBottom:12 }}>
                <span style={{ color:'var(--sage)', fontWeight:600, marginRight:6 }}>Q{i+1}.</span>
                {q.question}
              </p>
              <div style={{ display:'flex', flexDirection:'column', gap:7 }}>
                {q.options.map(opt => (
                  <label key={opt} style={{ display:'flex', alignItems:'center', gap:10, cursor:'pointer', fontSize:13, color:'var(--ink-mid)' }}>
                    <input type="radio" name={q.id} value={opt}
                      checked={answers[q.id] === opt}
                      onChange={() => setAnswers(a => ({ ...a, [q.id]: opt }))}
                      style={{ accentColor:'var(--sage)', width:15, height:15 }}
                    />
                    {opt}
                  </label>
                ))}
              </div>
            </div>
          ))}
          <button className="btn btn-primary" onClick={handleQuestionnaire} disabled={loading || !allAnswered}
            style={{ padding:'12px 24px', width:'100%', justifyContent:'center', marginTop:4 }}>
            {loading ? <><span className="spinner" style={{width:14,height:14}}/>Analysing…</> : 'Get results'}
          </button>
          {!allAnswered && <p style={{ fontSize:12, color:'var(--ink-lt)', textAlign:'center', marginTop:8 }}>Please answer all questions to continue</p>}
        </div>
      )}

      {/* Error */}
      {error && (
        <div style={{ display:'flex', gap:10, background:'#fdf0ec', border:'1px solid #f0c4b4', borderRadius:10, padding:'12px 16px', fontSize:13, color:'var(--coral)', marginTop:12 }}>
          <AlertCircle size={16} style={{flexShrink:0, marginTop:1}}/> {error}
        </div>
      )}

      {/* Results */}
      {result && (
        <div className="card fade-up" style={{ padding:28, marginTop:20 }}>
          <h2 style={{ fontSize:20, marginBottom:4 }}>Analysis result</h2>
          <p style={{ fontSize:12, color:'var(--ink-lt)', marginBottom:20 }}>Powered by {result.source === 'claude_fallback' ? 'Claude AI' : 'local ML model'}</p>

          {/* Primary prediction */}
          <div style={{ background: CONFIDENCE_BG(result.confidence), borderRadius:12, padding:'18px 20px', marginBottom:16 }}>
            <div style={{ fontSize:12, fontWeight:500, color:'var(--ink-mid)', marginBottom:4 }}>Most likely condition</div>
            <div style={{ fontSize:26, fontWeight:400, fontFamily:'DM Serif Display,serif', color: CONFIDENCE_COLOR(result.confidence), marginBottom:6 }}>
              {result.disorder}
            </div>
            <div style={{ display:'flex', alignItems:'center', gap:8 }}>
              <div style={{ flex:1, height:6, background:'rgba(0,0,0,0.08)', borderRadius:99 }}>
                <div style={{ width:`${(result.confidence * 100).toFixed(0)}%`, height:'100%', background: CONFIDENCE_COLOR(result.confidence), borderRadius:99, transition:'width 0.5s ease' }}/>
              </div>
              <span style={{ fontSize:13, fontWeight:600, color: CONFIDENCE_COLOR(result.confidence) }}>
                {(result.confidence * 100).toFixed(0)}% confidence
              </span>
            </div>
          </div>

          {/* Explanation */}
          {result.explanation && (
            <p style={{ fontSize:14, color:'var(--ink-mid)', lineHeight:1.7, marginBottom:16, padding:'12px 16px', background:'var(--surface)', borderRadius:10 }}>
              {result.explanation}
            </p>
          )}

          {/* Top 3 */}
          {result.top3 && result.top3.length > 1 && (
            <div>
              <div style={{ fontSize:12, fontWeight:500, color:'var(--ink-mid)', marginBottom:10 }}>Other possibilities</div>
              <div style={{ display:'flex', flexDirection:'column', gap:8 }}>
                {result.top3.slice(1).map((r) => (
                  <div key={r.disorder} style={{ display:'flex', alignItems:'center', gap:10 }}>
                    <div style={{ flex:1, fontSize:13 }}>{r.disorder}</div>
                    <div style={{ width:120, height:5, background:'var(--surface)', borderRadius:99, border:'1px solid var(--border)' }}>
                      <div style={{ width:`${(r.confidence*100).toFixed(0)}%`, height:'100%', background:'var(--sage)', borderRadius:99 }}/>
                    </div>
                    <span style={{ fontSize:12, color:'var(--ink-lt)', minWidth:36, textAlign:'right' }}>{(r.confidence*100).toFixed(0)}%</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Disclaimer */}
          <div style={{ marginTop:20, padding:'12px 16px', background:'var(--warm-lt)', borderRadius:10, fontSize:12, color:'#8a5c1e', display:'flex', gap:8 }}>
            <AlertCircle size={14} style={{flexShrink:0, marginTop:1}}/>
            This is not a clinical diagnosis. Please consult a mental health professional for proper evaluation and treatment.
          </div>
        </div>
      )}
    </div>
  );
}
