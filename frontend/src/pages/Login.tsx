import { useState } from 'react';
import { useNavigate, Link, useLocation } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { Loader2, Eye, EyeOff, AlertCircle, XCircle, FlaskConical, Shield, Users, Activity, Stethoscope, HeartPulse } from 'lucide-react';

interface FieldErrors {
  email?: string;
  password?: string;
}

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const [activeTestimonial, setActiveTestimonial] = useState(0);
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const validateField = (name: string, value: string): string | undefined => {
    if (name === 'email') {
      if (!value.trim()) return 'Email is required';
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) return 'Invalid email format';
    }
    if (name === 'password') {
      if (!value) return 'Password is required';
      if (value.length < 6) return 'Password must be at least 6 characters';
    }
    return undefined;
  };

  const handleEmailChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const v = e.target.value; setEmail(v); setError('');
    if (touched.email) setFieldErrors(p => ({ ...p, email: validateField('email', v) }));
  };

  const handlePasswordChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const v = e.target.value; setPassword(v); setError('');
    if (touched.password) setFieldErrors(p => ({ ...p, password: validateField('password', v) }));
  };

  const handleBlur = (name: string, value: string) => {
    setTouched(p => ({ ...p, [name]: true }));
    setFieldErrors(p => ({ ...p, [name]: validateField(name, value) }));
  };

  const validateForm = () => {
    const e = validateField('email', email);
    const p = validateField('password', password);
    setFieldErrors({ email: e, password: p });
    setTouched({ email: true, password: true });
    return !e && !p;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!validateForm()) return;
    setIsLoading(true);
    try {
      await login(email, password);
      const params = new URLSearchParams(location.search);
      const returnUrl = params.get('returnUrl') || location.state?.returnUrl || sessionStorage.getItem('returnUrl');
      if (returnUrl) { sessionStorage.removeItem('returnUrl'); navigate(returnUrl, { replace: true }); return; }
      const stored = localStorage.getItem('user');
      if (stored) {
        const u = JSON.parse(stored);
        if (u.role === 'PARTICIPANT') navigate('/participant/events');
        else if (u.role === 'LABORATORY') navigate('/dashboard');
        else if (u.role === 'ADMIN') navigate('/admin/dashboard');
        else navigate('/dashboard');
      } else navigate('/dashboard');
    } catch (err: any) {
      const msg = err.response?.data?.message || err.message || 'Failed to sign in';
      if (msg.includes('EMAIL_NOT_VERIFIED') || msg.includes('Email not verified')) setError('Please verify your email before logging in.');
      else if (msg.includes('ACCOUNT_LOCKED')) setError('Account temporarily locked due to multiple failed attempts.');
      else if (msg.includes('INVALID_PASSWORD') && msg.includes('ATTEMPTS_LEFT')) {
        const m = msg.match(/(\d+)_ATTEMPTS_LEFT/);
        setError(`Invalid password. ${m ? m[1] : '0'} attempt(s) remaining.`);
      } else if (msg === 'INVALID_PASSWORD') setError('Invalid password. Please try again.');
      else setError(msg);
    } finally { setIsLoading(false); }
  };

  const testimonials = [
    { quote: 'HeadsApp transformed how we manage medical congress sponsorships. The AI matching is incredibly accurate and saves us hours every week.', name: 'Dr. Sarah Benali', role: 'Cardiologist, Algiers University Hospital' },
    { quote: 'Processing 200+ declarations used to take days. Now it takes minutes with the AI assistant. A game changer for our laboratory.', name: 'Dr. Karim Meziane', role: 'Lab Director, Bio Pharma Group' },
  ];

  return (
    <div
      style={{
        height: '100dvh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: 'linear-gradient(150deg, #020617 0%, #0f172a 30%, #1e3a8a 65%, #0c4a6e 100%)',
        overflow: 'hidden',
        position: 'relative',
        padding: '16px',
      }}
    >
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
        .lp-left { animation: slideIn 0.55s ease forwards; }
        .lp-right { animation: fadeUp 0.65s ease 0.1s both; }
        .pill-input {
          width:100%; height:52px; padding:0 48px 0 20px; border-radius:100px;
          border:1.5px solid rgba(255,255,255,0.1); background:rgba(15,23,42,0.7);
          color:white; font-size:14px; outline:none; box-sizing:border-box;
          transition:border-color .2s, box-shadow .2s;
        }
        .pill-input:focus { border-color:rgba(139,92,246,.8); box-shadow:0 0 0 3px rgba(139,92,246,.15); }
        .pill-input::placeholder { color:rgba(255,255,255,.3); }
        .pill-input.err { border-color:rgba(239,68,68,.7) !important; }
        .pill-input:disabled { opacity:.5; cursor:not-allowed; }
        .signin-btn {
          width:100%; height:52px; border-radius:100px;
          background:linear-gradient(135deg,#8b5cf6,#ec4899);
          color:white; border:none; font-weight:700; font-size:15px;
          cursor:pointer; display:flex; align-items:center; justify-content:center; gap:8px;
          box-shadow:0 8px 30px rgba(139,92,246,.45);
          transition:opacity .2s, transform .15s, box-shadow .2s; position:relative; overflow:hidden;
        }
        .signin-btn:hover:not(:disabled) { transform:translateY(-2px); box-shadow:0 14px 40px rgba(139,92,246,.55); opacity:.93; }
        .signin-btn:disabled { opacity:.55; cursor:not-allowed; }
        .google-btn {
          width:100%; height:50px; border-radius:100px;
          background:rgba(255,255,255,.07); border:1.5px solid rgba(255,255,255,.12);
          color:rgba(255,255,255,.85); font-weight:600; font-size:14px;
          cursor:pointer; display:flex; align-items:center; justify-content:center; gap:10px;
          transition:background .2s, border-color .2s;
        }
        .google-btn:hover { background:rgba(255,255,255,.12); border-color:rgba(255,255,255,.22); }
        .field-label { font-size:12px; font-weight:600; color:rgba(255,255,255,.45); letter-spacing:.04em; margin-bottom:8px; display:block; padding-left:6px; }
        .eye-btn { position:absolute; right:16px; top:50%; transform:translateY(-50%); background:none; border:none; cursor:pointer; color:rgba(255,255,255,.4); display:flex; padding:0; }
        .eye-btn:hover { color:rgba(255,255,255,.7); }
        .testi-dot { border:none; border-radius:50%; cursor:pointer; transition:all .25s ease; }
        .glass-card { background:rgba(255,255,255,.04); backdrop-filter:blur(20px); -webkit-backdrop-filter:blur(20px); border:1px solid rgba(255,255,255,.08); border-radius:20px; }
        .nav-btn { border:none; cursor:pointer; display:flex; align-items:center; justify-content:center; transition:all .2s; }
        .login-shell {
          width: min(1060px, 100%);
          height: min(680px, calc(100dvh - 32px));
          border-radius: 28px;
          overflow: hidden;
          border: 1px solid rgba(148,163,184,0.28);
          box-shadow: 0 28px 80px rgba(2,6,23,0.55);
          display: flex;
          position: relative;
          z-index: 1;
          background: rgba(2,6,23,0.36);
          backdrop-filter: blur(6px);
        }
        @media (max-width: 860px) {
          .lp-right { display:none !important; }
          .lp-left { flex:0 0 100% !important; padding:28px 30px !important; }
          .login-shell { height: min(640px, calc(100dvh - 24px)); }
        }
        @media (max-height: 780px) {
          .login-shell { height: calc(100dvh - 20px); }
          .lp-left { padding:24px 30px !important; }
          .lp-right { padding:32px 36px !important; }
        }
      `}</style>

      {/* Global background decorations */}
      <div style={{ position:'absolute', top:'-20%', left:'-12%', width:560, height:560, borderRadius:'50%', background:'radial-gradient(circle, rgba(14,165,233,0.18) 0%, transparent 70%)', pointerEvents:'none' }} />
      <div style={{ position:'absolute', bottom:'-24%', right:'-10%', width:620, height:620, borderRadius:'50%', background:'radial-gradient(circle, rgba(30,64,175,0.24) 0%, transparent 70%)', pointerEvents:'none' }} />
      <div style={{ position:'absolute', top:'14%', right:'22%', width:220, height:220, borderRadius:'50%', border:'1px solid rgba(125,211,252,0.2)', pointerEvents:'none' }} />
      <div style={{ position:'absolute', bottom:'10%', left:'18%', width:180, height:180, borderRadius:'50%', border:'1px solid rgba(129,140,248,0.2)', pointerEvents:'none' }} />

      <div className="login-shell">

      {/* ── LEFT PANEL: Form ── */}
      <div className="lp-left" style={{ flex:'0 0 50%', background:'linear-gradient(145deg,#1e0a3c 0%,#2d1b69 35%,#1a1040 65%,#0f172a 100%)', display:'flex', flexDirection:'column', padding:'32px 44px', position:'relative', overflow:'hidden', minHeight:'auto' }}>

        {/* Background FX */}
        <div style={{ position:'absolute',top:'-15%',left:'-15%',width:420,height:420,borderRadius:'50%',background:'radial-gradient(circle,rgba(139,92,246,.25) 0%,transparent 70%)',animation:'floatY 9s ease-in-out infinite',pointerEvents:'none' }} />
        <div style={{ position:'absolute',bottom:'-10%',right:'-10%',width:380,height:380,borderRadius:'50%',background:'radial-gradient(circle,rgba(236,72,153,.18) 0%,transparent 70%)',animation:'floatY 11s ease-in-out infinite reverse',pointerEvents:'none' }} />
        <div style={{ position:'absolute',top:'40%',right:'-5%',width:240,height:240,borderRadius:'50%',background:'radial-gradient(circle,rgba(59,130,246,.15) 0%,transparent 70%)',animation:'floatX 13s ease-in-out infinite',pointerEvents:'none' }} />
        {[{t:'18%',l:'12%',c:'rgba(167,139,250,.8)',d:'0s',dur:'3s'},{t:'55%',l:'8%',c:'rgba(236,72,153,.7)',d:'1s',dur:'2.8s'},{t:'30%',r:'12%',c:'rgba(96,165,250,.8)',d:'.5s',dur:'3.5s'},{t:'72%',r:'20%',c:'rgba(167,139,250,.6)',d:'1.5s',dur:'4s'}].map((p,i)=>(
          <div key={i} style={{ position:'absolute',top:p.t,left:(p as any).l,right:(p as any).r,width:7,height:7,borderRadius:'50%',background:p.c,animation:`pingDot ${p.dur} cubic-bezier(0,0,0.2,1) infinite ${p.d}`,pointerEvents:'none' }} />
        ))}
        <div style={{ position:'absolute',bottom:'-5%',left:'-8%',width:280,height:280,borderRadius:'50%',border:'1px solid rgba(139,92,246,.12)',animation:'spinSlow 22s linear infinite',pointerEvents:'none' }} />
        <div style={{ position:'absolute',top:'5%',right:'5%',width:160,height:160,borderRadius:'50%',border:'1px solid rgba(236,72,153,.10)',animation:'spinSlowR 16s linear infinite',pointerEvents:'none' }} />

        {/* Logo */}
        <div style={{ display:'flex',alignItems:'center',gap:12,marginBottom:30,position:'relative',zIndex:1 }}>
          <div style={{ width:42,height:42,borderRadius:12,background:'linear-gradient(135deg,#8b5cf6,#ec4899)',display:'flex',alignItems:'center',justifyContent:'center',boxShadow:'0 4px 20px rgba(139,92,246,.5)' }}>
            <Shield style={{ width:20,height:20,color:'white' }} />
          </div>
          <span style={{ color:'white',fontSize:'20px',fontWeight:800,letterSpacing:'-0.4px' }}>HeadsApp</span>
        </div>

        {/* Heading */}
        <div style={{ marginBottom:20,position:'relative',zIndex:1 }}>
          <h1 style={{ color:'white',fontSize:'26px',fontWeight:800,letterSpacing:'-0.5px',margin:'0 0 6px' }}>Welcome back</h1>
          <p style={{ color:'rgba(255,255,255,.45)',fontSize:'14px',margin:0 }}>Please enter your account details</p>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} style={{ display:'flex',flexDirection:'column',gap:13,position:'relative',zIndex:1,flex:1 }}>
          {error && (
            <div style={{ display:'flex',alignItems:'flex-start',gap:10,background:'rgba(239,68,68,.1)',border:'1px solid rgba(239,68,68,.3)',borderRadius:14,padding:'12px 16px' }}>
              <AlertCircle style={{ width:15,height:15,color:'#f87171',flexShrink:0,marginTop:1 }} />
              <span style={{ color:'#fca5a5',fontSize:'13px' }}>{error}</span>
            </div>
          )}

          {/* Email */}
          <div>
            <span className="field-label">Email</span>
            <div style={{ position:'relative' }}>
              <input type="email" placeholder="johndoe@gmail.com" value={email} onChange={handleEmailChange} onBlur={()=>handleBlur('email',email)} disabled={isLoading} className={`pill-input${fieldErrors.email&&touched.email?' err':''}`} />
              {fieldErrors.email&&touched.email&&<XCircle style={{ position:'absolute',right:16,top:'50%',transform:'translateY(-50%)',width:16,height:16,color:'#f87171' }} />}
            </div>
            {fieldErrors.email&&touched.email&&<p style={{ color:'#f87171',fontSize:'11px',margin:'5px 0 0 6px' }}>{fieldErrors.email}</p>}
          </div>

          {/* Password */}
          <div>
            <span className="field-label">Password</span>
            <div style={{ position:'relative' }}>
              <input type={showPassword?'text':'password'} placeholder="••••••••" value={password} onChange={handlePasswordChange} onBlur={()=>handleBlur('password',password)} disabled={isLoading} className={`pill-input${fieldErrors.password&&touched.password?' err':''}`} style={{ paddingRight:52 }} />
              <button type="button" className="eye-btn" onClick={()=>setShowPassword(!showPassword)} tabIndex={-1}>
                {showPassword?<EyeOff style={{ width:17,height:17 }}/>:<Eye style={{ width:17,height:17 }}/>}
              </button>
            </div>
            {fieldErrors.password&&touched.password&&<p style={{ color:'#f87171',fontSize:'11px',margin:'5px 0 0 6px' }}>{fieldErrors.password}</p>}
          </div>

          {/* Remember + Forgot */}
          <div style={{ display:'flex',alignItems:'center',justifyContent:'space-between' }}>
            <label style={{ display:'flex',alignItems:'center',gap:8,cursor:'pointer' }}>
              <input type="checkbox" checked={rememberMe} onChange={e=>setRememberMe(e.target.checked)} style={{ width:16,height:16,accentColor:'#8b5cf6' }} />
              <span style={{ fontSize:'13px',color:'rgba(255,255,255,.5)' }}>Keep me logged in</span>
            </label>
            <Link to="/forgot-password" style={{ fontSize:'13px',color:'rgba(255,255,255,.5)',textDecoration:'underline',textUnderlineOffset:3 }}>Forgot Password</Link>
          </div>

          {/* Submit */}
          <button type="submit" disabled={isLoading} className="signin-btn">
            {isLoading
              ? <><Loader2 style={{ width:18,height:18,animation:'spin 1s linear infinite' }}/>Signing in…</>
              : <>Sign in <svg width="16" height="16" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M9 5l7 7-7 7"/></svg></>
            }
          </button>

          {/* Divider */}
          <div style={{ display:'flex',alignItems:'center',gap:12 }}>
            <div style={{ flex:1,height:1,background:'rgba(255,255,255,.1)' }} />
            <span style={{ color:'rgba(255,255,255,.3)',fontSize:'12px' }}>Or continue with</span>
            <div style={{ flex:1,height:1,background:'rgba(255,255,255,.1)' }} />
          </div>

          {/* Google */}
          <button type="button" className="google-btn" onClick={()=>{
            const params=new URLSearchParams(location.search);
            const ru=params.get('returnUrl')||location.state?.returnUrl||sessionStorage.getItem('returnUrl');
            if(ru)sessionStorage.setItem('returnUrl',ru);
            window.location.href=`${import.meta.env.VITE_API_URL || 'http://localhost:5001/api'}/oauth/google`;
          }}>
            <svg width="18" height="18" viewBox="0 0 24 24">
              <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
              <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
              <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
              <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
            </svg>
            Sign in with Google
          </button>

          <p style={{ textAlign:'center',color:'rgba(255,255,255,.4)',fontSize:'13px',margin:0 }}>
            Don't have an account?{' '}
            <Link to="/register" style={{ color:'#c084fc',fontWeight:700,textDecoration:'none' }}>Create one</Link>
          </p>
        </form>

        <p style={{ color:'rgba(255,255,255,.2)',fontSize:'11px',marginTop:32,position:'relative',zIndex:1 }}>© 2025 HeadsApp — All rights reserved</p>
      </div>

      {/* ── RIGHT PANEL: Info ── */}
      <div className="lp-right" style={{ flex:1,background:'linear-gradient(160deg,#0c1445 0%,#1e1b4b 50%,#0f172a 100%)',display:'flex',flexDirection:'column',justifyContent:'space-between',padding:'36px 42px',position:'relative',overflow:'hidden' }}>

        <div style={{ position:'absolute',top:'-10%',right:'-10%',width:380,height:380,borderRadius:'50%',background:'radial-gradient(circle,rgba(79,70,229,.2) 0%,transparent 70%)',animation:'pulse 5s ease-in-out infinite',pointerEvents:'none' }} />
        <div style={{ position:'absolute',bottom:'-15%',left:'-5%',width:340,height:340,borderRadius:'50%',background:'radial-gradient(circle,rgba(124,58,237,.15) 0%,transparent 70%)',animation:'pulse 7s ease-in-out infinite 2s',pointerEvents:'none' }} />
        <div style={{ position:'absolute',top:'10%',right:'8%',width:200,height:200,borderRadius:'50%',border:'1px solid rgba(99,102,241,.15)',animation:'spinSlow 20s linear infinite',pointerEvents:'none' }} />
        <div style={{ position:'absolute',bottom:'15%',left:'5%',width:260,height:260,borderRadius:'50%',border:'1px solid rgba(139,92,246,.10)',animation:'spinSlowR 25s linear infinite',pointerEvents:'none' }} />

        {/* Headline + stats */}
        <div style={{ position:'relative',zIndex:1 }}>
          <div style={{ display:'flex',alignItems:'center',gap:8,marginBottom:20 }}>
            <HeartPulse style={{ width:16,height:16,color:'#818cf8' }} />
            <span style={{ color:'#818cf8',fontSize:'11px',fontWeight:700,letterSpacing:'.12em',textTransform:'uppercase' }}>Medical Platform</span>
          </div>
          <h2 style={{ color:'white',fontSize:'32px',fontWeight:800,lineHeight:1.15,letterSpacing:'-0.5px',margin:'0 0 24px' }}>
            What our<br/>
            <span style={{ background:'linear-gradient(135deg,#a78bfa,#f472b6)',WebkitBackgroundClip:'text',WebkitTextFillColor:'transparent' }}>Healthcare Professionals</span><br/>
            Are Saying.
          </h2>
          <div style={{ display:'flex',flexWrap:'wrap',gap:10,marginBottom:32 }}>
            {[
              { icon:<Users style={{ width:13,height:13,color:'#60a5fa' }}/>,v:'2,400+',l:'Registered doctors' },
              { icon:<FlaskConical style={{ width:13,height:13,color:'#34d399' }}/>,v:'180+',l:'Partner labs' },
              { icon:<Activity style={{ width:13,height:13,color:'#f472b6' }}/>,v:'99.9%',l:'Uptime' },
            ].map((s,i)=>(
              <div key={i} style={{ display:'flex',alignItems:'center',gap:7,background:'rgba(255,255,255,.06)',border:'1px solid rgba(255,255,255,.09)',borderRadius:100,padding:'7px 13px' }}>
                {s.icon}
                <span style={{ color:'white',fontWeight:700,fontSize:'13px' }}>{s.v}</span>
                <span style={{ color:'rgba(255,255,255,.4)',fontSize:'12px' }}>{s.l}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Testimonial */}
        <div style={{ position:'relative',zIndex:1,flex:1,display:'flex',flexDirection:'column',justifyContent:'center' }}>
          <div className="glass-card" style={{ padding:'28px 28px 24px',position:'relative',overflow:'hidden' }}>
            <div style={{ position:'absolute',top:0,left:0,right:0,height:2,background:'linear-gradient(90deg,#8b5cf6,#ec4899,transparent)' }} />
            <div style={{ fontSize:44,lineHeight:1,color:'rgba(139,92,246,.45)',fontFamily:'Georgia,serif',marginBottom:6 }}>"</div>
            <p style={{ color:'rgba(255,255,255,.8)',fontSize:'15px',lineHeight:1.65,margin:'0 0 22px',fontStyle:'italic' }}>
              {testimonials[activeTestimonial].quote}
            </p>
            <div style={{ display:'flex',alignItems:'center',gap:12 }}>
              <div style={{ width:40,height:40,borderRadius:'50%',background:'linear-gradient(135deg,#8b5cf6,#ec4899)',display:'flex',alignItems:'center',justifyContent:'center',flexShrink:0 }}>
                <Stethoscope style={{ width:18,height:18,color:'white' }} />
              </div>
              <div>
                <p style={{ color:'white',fontWeight:700,fontSize:'14px',margin:0 }}>{testimonials[activeTestimonial].name}</p>
                <p style={{ color:'rgba(255,255,255,.45)',fontSize:'12px',margin:0 }}>{testimonials[activeTestimonial].role}</p>
              </div>
            </div>
          </div>

          <div style={{ display:'flex',justifyContent:'space-between',alignItems:'center',marginTop:16 }}>
            <div style={{ display:'flex',gap:6 }}>
              {testimonials.map((_,i)=>(
                <button key={i} className="testi-dot" onClick={()=>setActiveTestimonial(i)}
                  style={{ height:10,width:i===activeTestimonial?26:10,background:i===activeTestimonial?'linear-gradient(135deg,#8b5cf6,#ec4899)':'rgba(255,255,255,.2)' }} />
              ))}
            </div>
            <div style={{ display:'flex',gap:8 }}>
              <button className="nav-btn" onClick={()=>setActiveTestimonial(p=>(p-1+testimonials.length)%testimonials.length)}
                style={{ width:36,height:36,borderRadius:'50%',background:'rgba(255,255,255,.07)',border:'1px solid rgba(255,255,255,.12)',color:'white' }}>
                <svg width="13" height="13" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M15 19l-7-7 7-7"/></svg>
              </button>
              <button className="nav-btn" onClick={()=>setActiveTestimonial(p=>(p+1)%testimonials.length)}
                style={{ width:36,height:36,borderRadius:'50%',background:'linear-gradient(135deg,#4f46e5,#7c3aed)',border:'none',color:'white',boxShadow:'0 4px 14px rgba(79,70,229,.4)' }}>
                <svg width="13" height="13" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M9 5l7 7-7 7"/></svg>
              </button>
            </div>
          </div>
        </div>

        {/* Feature pills */}
        <div style={{ position:'relative',zIndex:1,marginTop:28 }}>
          <div style={{ display:'flex',flexWrap:'wrap',gap:8 }}>
            {['AI-Powered Matching','Secure Records','Real-time Notifications','Congress Management'].map((f,i)=>(
              <span key={i} style={{ background:'rgba(255,255,255,.05)',border:'1px solid rgba(255,255,255,.09)',borderRadius:100,padding:'5px 13px',color:'rgba(255,255,255,.55)',fontSize:'12px',fontWeight:500 }}>{f}</span>
            ))}
          </div>
        </div>
      </div>
      </div>
    </div>
  );
}
