import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Shield, Loader2, CheckCircle2, Mail, AlertCircle, XCircle } from 'lucide-react';

const API_URL = `${import.meta.env.VITE_API_URL || 'http://localhost:5001/api'}/auth`;

export default function ForgotPassword() {
  const [email, setEmail] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const [emailError, setEmailError] = useState<string>();
  const [touched, setTouched] = useState(false);
  const navigate = useNavigate();

  const validateEmail = (value: string): string | undefined => {
    if (!value.trim()) return 'Email is required';
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(value)) return 'Invalid email format';
    return undefined;
  };

  const handleEmailChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setEmail(value);
    setError('');
    if (touched) setEmailError(validateEmail(value));
  };

  const handleBlur = () => {
    setTouched(true);
    setEmailError(validateEmail(email));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess(false);
    setTouched(true);

    const validationError = validateEmail(email);
    if (validationError) {
      setEmailError(validationError);
      return;
    }

    setIsLoading(true);
    try {
      const response = await fetch(`${API_URL}/forgot-password`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });
      const data = await response.json();
      if (data.success) {
        setSuccess(true);
      } else {
        setError(data.message || 'An error occurred');
      }
    } catch (err) {
      setError('Unable to connect to server');
    }
    setIsLoading(false);
  };

  if (success) {
    return (
      <div style={{ height:'100dvh', display:'flex', alignItems:'center', justifyContent:'center', background:'linear-gradient(150deg, #020617 0%, #0f172a 30%, #1e3a8a 65%, #0c4a6e 100%)', overflow:'hidden', position:'relative', padding:'16px' }}>
        <style>{`
          @keyframes slideUp { from{opacity:0;transform:translateY(20px);}to{opacity:1;transform:translateY(0);} }
          @keyframes pulse { 0%,100%{opacity:.3;}50%{opacity:.7;} }
          .success-card { animation:slideUp .5s ease forwards; }
        `}</style>

        <div style={{ position:'absolute', top:'-20%', left:'-12%', width:560, height:560, borderRadius:'50%', background:'radial-gradient(circle, rgba(14,165,233,0.18) 0%, transparent 70%)', pointerEvents:'none' }} />
        <div style={{ position:'absolute', bottom:'-24%', right:'-10%', width:620, height:620, borderRadius:'50%', background:'radial-gradient(circle, rgba(30,64,175,0.24) 0%, transparent 70%)', pointerEvents:'none' }} />

        <div className="success-card" style={{ width:'min(400px, 100%)', background:'rgba(2,6,23,0.36)', backdropFilter:'blur(6px)', border:'1px solid rgba(148,163,184,0.28)', borderRadius:28, padding:40, position:'relative', zIndex:1 }}>
          <div style={{ textAlign:'center' }}>
            <div style={{ display:'flex', justifyContent:'center', marginBottom:24 }}>
              <div style={{ width:80, height:80, borderRadius:'50%', background:'linear-gradient(135deg,#34d399,#10b981)', display:'flex', alignItems:'center', justifyContent:'center' }}>
                <CheckCircle2 style={{ width:48, height:48, color:'white' }} />
              </div>
            </div>
            <h2 style={{ fontSize:28, fontWeight:800, color:'white', marginBottom:16 }}>Email Sent!</h2>
            <p style={{ color:'rgba(255,255,255,.7)', marginBottom:12 }}>
              We've sent password reset instructions to <strong>{email}</strong>
            </p>
            <p style={{ color:'rgba(255,255,255,.45)', fontSize:13, marginBottom:32 }}>
              Please check your inbox and follow the link to reset your password.
            </p>
            <button onClick={()=>navigate('/login')} style={{ width:'100%', height:52, borderRadius:100, background:'linear-gradient(135deg,#8b5cf6,#ec4899)', color:'white', border:'none', fontWeight:700, cursor:'pointer', display:'flex', alignItems:'center', justifyContent:'center', gap:8, boxShadow:'0 8px 30px rgba(139,92,246,.45)', transition:'opacity .2s, transform .15s' }}>
              ← Back to Login
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div style={{ height:'100dvh', display:'flex', alignItems:'center', justifyContent:'center', background:'linear-gradient(150deg, #020617 0%, #0f172a 30%, #1e3a8a 65%, #0c4a6e 100%)', overflow:'hidden', position:'relative', padding:'16px' }}>
      <style>{`
        @keyframes floatY { 0%,100%{transform:translateY(0) scale(1);}50%{transform:translateY(-30px) scale(1.06);} }
        @keyframes floatX { 0%,100%{transform:translate(0,0);}33%{transform:translate(12px,-16px);}66%{transform:translate(-8px,10px);} }
        @keyframes pingDot { 0%{transform:scale(1);opacity:.8;}75%,100%{transform:scale(2.4);opacity:0;} }
        @keyframes slideIn { from{opacity:0;transform:translateX(-20px);}to{opacity:1;transform:translateX(0);} }
        @keyframes fadeUp { from{opacity:0;transform:translateY(12px);}to{opacity:1;transform:translateY(0);} }
        @keyframes spinSlow { from{transform:rotate(0deg);}to{transform:rotate(360deg);} }
        @keyframes spinSlowR { from{transform:rotate(0deg);}to{transform:rotate(-360deg);} }
        @keyframes pulse { 0%,100%{opacity:.3;}50%{opacity:.7;} }
        @keyframes spin { from{transform:rotate(0deg);}to{transform:rotate(360deg);} }
        .forgot-left { animation:slideIn .55s ease forwards; }
        .forgot-right { animation:fadeUp .65s ease .1s both; }
        .pill-input { width:100%; height:52px; padding:0 48px 0 20px; border-radius:100px; border:1.5px solid rgba(255,255,255,.1); background:rgba(15,23,42,.7); color:white; font-size:14px; outline:none; box-sizing:border-box; transition:border-color .2s, box-shadow .2s; }
        .pill-input:focus { border-color:rgba(139,92,246,.8); box-shadow:0 0 0 3px rgba(139,92,246,.15); }
        .pill-input::placeholder { color:rgba(255,255,255,.3); }
        .pill-input.err { border-color:rgba(239,68,68,.7) !important; }
        .pill-input:disabled { opacity:.5; cursor:not-allowed; }
        .reset-btn { width:100%; height:52px; border-radius:100px; background:linear-gradient(135deg,#8b5cf6,#ec4899); color:white; border:none; font-weight:700; font-size:15px; cursor:pointer; display:flex; align-items:center; justify-content:center; gap:8px; box-shadow:0 8px 30px rgba(139,92,246,.45); transition:opacity .2s, transform .15s, box-shadow .2s; position:relative; overflow:hidden; }
        .reset-btn:hover:not(:disabled) { transform:translateY(-2px); box-shadow:0 14px 40px rgba(139,92,246,.55); opacity:.93; }
        .reset-btn:disabled { opacity:.55; cursor:not-allowed; }
        .back-btn { color:rgba(255,255,255,.5); background:none; border:none; cursor:pointer; font-size:13px; textDecoration:'underline'; textUnderlineOffset:3; transition:color .2s; }
        .back-btn:hover { color:rgba(255,255,255,.8); }
        .field-label { font-size:12px; font-weight:600; color:rgba(255,255,255,.45); letter-spacing:.04em; margin-bottom:8px; display:block; padding-left:6px; }
        .forgot-shell { width:min(1060px, 100%); height:min(400px, calc(100dvh - 32px)); border-radius:28px; overflow:hidden; border:1px solid rgba(148,163,184,.28); box-shadow:0 28px 80px rgba(2,6,23,.55); display:flex; position:relative; z-index:1; background:rgba(2,6,23,.36); backdrop-filter:blur(6px); }
        @media (max-width: 860px) {
          .forgot-right { display:none !important; }
          .forgot-left { flex:0 0 100% !important; padding:28px 30px !important; }
          .forgot-shell { height:min(400px, calc(100dvh - 24px)); }
        }
      `}</style>

      <div style={{ position:'absolute', top:'-20%', left:'-12%', width:560, height:560, borderRadius:'50%', background:'radial-gradient(circle, rgba(14,165,233,.18) 0%, transparent 70%)', pointerEvents:'none' }} />
      <div style={{ position:'absolute', bottom:'-24%', right:'-10%', width:620, height:620, borderRadius:'50%', background:'radial-gradient(circle, rgba(30,64,175,.24) 0%, transparent 70%)', pointerEvents:'none' }} />
      <div style={{ position:'absolute', top:'14%', right:'22%', width:220, height:220, borderRadius:'50%', border:'1px solid rgba(125,211,252,.2)', pointerEvents:'none' }} />
      <div style={{ position:'absolute', bottom:'10%', left:'18%', width:180, height:180, borderRadius:'50%', border:'1px solid rgba(129,140,248,.2)', pointerEvents:'none' }} />

      <div className="forgot-shell">
        <div className="forgot-left" style={{ flex:'0 0 50%', background:'linear-gradient(145deg,#1e0a3c 0%,#2d1b69 35%,#1a1040 65%,#0f172a 100%)', display:'flex', flexDirection:'column', padding:'32px 44px', position:'relative', overflow:'hidden' }}>

          <div style={{ position:'absolute',top:'-15%',left:'-15%',width:420,height:420,borderRadius:'50%',background:'radial-gradient(circle,rgba(139,92,246,.25) 0%,transparent 70%)',animation:'floatY 9s ease-in-out infinite',pointerEvents:'none' }} />
          <div style={{ position:'absolute',bottom:'-10%',right:'-10%',width:380,height:380,borderRadius:'50%',background:'radial-gradient(circle,rgba(236,72,153,.18) 0%,transparent 70%)',animation:'floatY 11s ease-in-out infinite reverse',pointerEvents:'none' }} />
          <div style={{ position:'absolute',top:'40%',right:'-5%',width:240,height:240,borderRadius:'50%',background:'radial-gradient(circle,rgba(59,130,246,.15) 0%,transparent 70%)',animation:'floatX 13s ease-in-out infinite',pointerEvents:'none' }} />
          {[{t:'18%',l:'12%',c:'rgba(167,139,250,.8)',d:'0s',dur:'3s'},{t:'55%',l:'8%',c:'rgba(236,72,153,.7)',d:'1s',dur:'2.8s'},{t:'30%',r:'12%',c:'rgba(96,165,250,.8)',d:'.5s',dur:'3.5s'},{t:'72%',r:'20%',c:'rgba(167,139,250,.6)',d:'1.5s',dur:'4s'}].map((p,i)=>(
            <div key={i} style={{ position:'absolute',top:p.t,left:(p as any).l,right:(p as any).r,width:7,height:7,borderRadius:'50%',background:p.c,animation:`pingDot ${p.dur} cubic-bezier(0,0,0.2,1) infinite ${p.d}`,pointerEvents:'none' }} />
          ))}
          <div style={{ position:'absolute',bottom:'-5%',left:'-8%',width:280,height:280,borderRadius:'50%',border:'1px solid rgba(139,92,246,.12)',animation:'spinSlow 22s linear infinite',pointerEvents:'none' }} />
          <div style={{ position:'absolute',top:'5%',right:'5%',width:160,height:160,borderRadius:'50%',border:'1px solid rgba(236,72,153,.10)',animation:'spinSlowR 16s linear infinite',pointerEvents:'none' }} />

          <div style={{ display:'flex',alignItems:'center',gap:12,marginBottom:30,position:'relative',zIndex:1 }}>
            <div style={{ width:42,height:42,borderRadius:12,background:'linear-gradient(135deg,#8b5cf6,#ec4899)',display:'flex',alignItems:'center',justifyContent:'center',boxShadow:'0 4px 20px rgba(139,92,246,.5)' }}>
              <Shield style={{ width:20,height:20,color:'white' }} />
            </div>
            <span style={{ color:'white',fontSize:'20px',fontWeight:800,letterSpacing:'-0.4px' }}>HeadsApp</span>
          </div>

          <div style={{ marginBottom:20,position:'relative',zIndex:1 }}>
            <h1 style={{ color:'white',fontSize:'26px',fontWeight:800,letterSpacing:'-0.5px',margin:'0 0 6px' }}>Reset Password</h1>
            <p style={{ color:'rgba(255,255,255,.45)',fontSize:'14px',margin:0 }}>Enter your email to receive reset instructions</p>
          </div>

          <form onSubmit={handleSubmit} style={{ display:'flex',flexDirection:'column',gap:13,position:'relative',zIndex:1,flex:1 }}>
            {error && (
              <div style={{ display:'flex',alignItems:'flex-start',gap:10,background:'rgba(239,68,68,.1)',border:'1px solid rgba(239,68,68,.3)',borderRadius:14,padding:'12px 16px' }}>
                <AlertCircle style={{ width:15,height:15,color:'#f87171',flexShrink:0,marginTop:1 }} />
                <span style={{ color:'#fca5a5',fontSize:'13px' }}>{error}</span>
              </div>
            )}

            <div>
              <span className="field-label">Email</span>
              <div style={{ position:'relative' }}>
                <input type="email" placeholder="johndoe@gmail.com" value={email} onChange={handleEmailChange} onBlur={handleBlur} disabled={isLoading} className={`pill-input${emailError&&touched?' err':''}`} />
                {emailError&&touched&&<XCircle style={{ position:'absolute',right:16,top:'50%',transform:'translateY(-50%)',width:16,height:16,color:'#f87171' }} />}
              </div>
              {emailError&&touched&&<p style={{ color:'#f87171',fontSize:'11px',margin:'5px 0 0 6px' }}>{emailError}</p>}
            </div>

            <button type="submit" disabled={isLoading} className="reset-btn">
              {isLoading
                ? <><Loader2 style={{ width:18,height:18,animation:'spin 1s linear infinite' }}/>Sending…</>
                : <>Send Reset Link <svg width="16" height="16" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M9 5l7 7-7 7"/></svg></>
              }
            </button>

            <button type="button" onClick={()=>navigate('/login')} className="back-btn">← Back to Login</button>

            <p style={{ textAlign:'center',color:'rgba(255,255,255,.4)',fontSize:'13px',margin:'8px 0 0' }}>
              Don't have an account?{' '}
              <Link to="/register" style={{ color:'#c084fc',fontWeight:700,textDecoration:'none' }}>Create one</Link>
            </p>
          </form>

          <p style={{ color:'rgba(255,255,255,.2)',fontSize:'11px',marginTop:32,position:'relative',zIndex:1 }}>© 2025 HeadsApp — All rights reserved</p>
        </div>

        <div className="forgot-right" style={{ flex:1,background:'linear-gradient(160deg,#0c1445 0%,#1e1b4b 50%,#0f172a 100%)',display:'flex',flexDirection:'column',justifyContent:'center',padding:'36px 42px',position:'relative',overflow:'hidden' }}>
          <div style={{ position:'absolute',top:'-10%',right:'-10%',width:380,height:380,borderRadius:'50%',background:'radial-gradient(circle,rgba(79,70,229,.2) 0%,transparent 70%)',animation:'pulse 5s ease-in-out infinite',pointerEvents:'none' }} />
          <div style={{ position:'absolute',bottom:'-15%',left:'-5%',width:340,height:340,borderRadius:'50%',background:'radial-gradient(circle,rgba(124,58,237,.15) 0%,transparent 70%)',animation:'pulse 7s ease-in-out infinite 2s',pointerEvents:'none' }} />
          <div style={{ position:'absolute',top:'10%',right:'8%',width:200,height:200,borderRadius:'50%',border:'1px solid rgba(99,102,241,.15)',animation:'spinSlow 20s linear infinite',pointerEvents:'none' }} />
          <div style={{ position:'absolute',bottom:'15%',left:'5%',width:260,height:260,borderRadius:'50%',border:'1px solid rgba(139,92,246,.10)',animation:'spinSlowR 25s linear infinite',pointerEvents:'none' }} />

          <div style={{ position:'relative',zIndex:1 }}>
            <div style={{ display:'flex',alignItems:'center',gap:8,marginBottom:24 }}>
              <Mail style={{ width:18,height:18,color:'#818cf8' }} />
              <span style={{ color:'#818cf8',fontSize:'11px',fontWeight:700,letterSpacing:'.12em',textTransform:'uppercase' }}>Password Recovery</span>
            </div>
            <h2 style={{ color:'white',fontSize:'32px',fontWeight:800,lineHeight:1.15,letterSpacing:'-0.5px',margin:'0 0 24px' }}>
              Secure Your<br/>
              <span style={{ background:'linear-gradient(135deg,#a78bfa,#f472b6)',WebkitBackgroundClip:'text',WebkitTextFillColor:'transparent' }}>Account Access</span>
            </h2>
            <div style={{ display:'flex',flexDirection:'column',gap:12 }}>
              {[
                { title: 'Fast Recovery', desc: 'Get password reset link in seconds' },
                { title: 'Secure Process', desc: 'Industry-standard encryption protocols' },
                { title: '24/7 Support', desc: 'Our team is always ready to help' },
              ].map((item,i)=>(
                <div key={i} style={{ display:'flex',gap:12 }}>
                  <div style={{ width:24,height:24,borderRadius:'50%',background:'linear-gradient(135deg,#8b5cf6,#ec4899)',display:'flex',alignItems:'center',justifyContent:'center',flexShrink:0 }}>
                    <svg width="12" height="12" viewBox="0 0 12 12" fill="none"><path d="M10 3L4.5 8.5L2 6" stroke="white" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/></svg>
                  </div>
                  <div>
                    <p style={{ color:'white',fontWeight:700,fontSize:'13px',margin:'0 0 2px' }}>{item.title}</p>
                    <p style={{ color:'rgba(255,255,255,.4)',fontSize:'12px',margin:0 }}>{item.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}