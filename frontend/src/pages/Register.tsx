import { useState } from 'react';
import { useNavigate, Link, useLocation } from 'react-router-dom';
import { Shield, Loader2, Eye, EyeOff, Check, AlertCircle, XCircle, Users, FlaskConical, Activity } from 'lucide-react';
import axios from 'axios';

interface FieldErrors {
  nom?: string;
  prenom?: string;
  email?: string;
  fonction?: string;
  specialite?: string;
  password?: string;
  confirmPassword?: string;
}

export default function Register() {
  const navigate = useNavigate();
  const location = useLocation();
  const eventId = location.state?.eventId;
  const returnUrl = location.state?.returnUrl;

  console.log('📄 Register page loaded - eventId:', eventId, 'returnUrl:', returnUrl);

  const [formData, setFormData] = useState({
    nom: '',
    prenom: '',
    email: '',
    password: '',
    confirmPassword: '',
    fonction: '',
    specialite: '',
    role: 'PARTICIPANT'
  });
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [touched, setTouched] = useState<Record<string, boolean>>({});

  const stats = [
    { icon: <Users style={{ width: 16, height: 16 }} />, value: '2,400+', label: 'Registered doctors' },
    { icon: <FlaskConical style={{ width: 16, height: 16 }} />, value: '180+', label: 'Partner laboratories' },
    { icon: <Activity style={{ width: 16, height: 16 }} />, value: '99.9%', label: 'Guaranteed uptime' },
  ];

  const features = [
    'Create your secure medical profile',
    'Join event sponsorship workflows',
    'Access real-time notifications',
    'Protected with enterprise-grade security',
  ];

  const validateField = (name: string, value: string): string | undefined => {
    switch (name) {
      case 'nom':
        if (!value.trim()) return 'Last name is required';
        if (value.trim().length < 2) return 'Last name must contain at least 2 characters';
        if (value.trim().length > 50) return 'Last name cannot exceed 50 characters';
        if (!/^[a-zA-ZÀ-ÿ\s-']+$/.test(value)) return 'Last name can only contain letters, spaces, hyphens or apostrophes';
        if (/^\s|\s$/.test(value)) return 'Last name cannot start or end with spaces';
        break;

      case 'prenom':
        if (!value.trim()) return 'First name is required';
        if (value.trim().length < 2) return 'First name must contain at least 2 characters';
        if (value.trim().length > 50) return 'First name cannot exceed 50 characters';
        if (!/^[a-zA-ZÀ-ÿ\s-']+$/.test(value)) return 'First name can only contain letters, spaces, hyphens or apostrophes';
        if (/^\s|\s$/.test(value)) return 'First name cannot start or end with spaces';
        break;

      case 'email':
        if (!value.trim()) return 'Email is required';
        if (value.length > 100) return 'Email cannot exceed 100 characters';
        const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
        if (!emailRegex.test(value)) return 'Invalid email format (ex: name@domain.com)';
        if (/\s/.test(value)) return 'Email cannot contain spaces';
        break;

      case 'fonction':
        if (!value.trim()) return 'Function/Position is required';
        if (value.trim().length < 2) return 'Function must contain at least 2 characters';
        if (value.trim().length > 100) return 'Function cannot exceed 100 characters';
        if (!/^[a-zA-ZÀ-ÿ\s\-,.'/()]+$/.test(value)) return 'Function contains invalid characters';
        break;

      case 'specialite':
        if (!value.trim()) return 'Specialty is required';
        if (value.trim().length < 2) return 'Specialty must contain at least 2 characters';
        if (value.trim().length > 100) return 'Specialty cannot exceed 100 characters';
        if (!/^[a-zA-ZÀ-ÿ\s\-,.'/()]+$/.test(value)) return 'Specialty contains invalid characters';
        break;

      case 'password':
        if (!value) return 'Password is required';
        if (value.length < 8) return 'Minimum 8 characters required';
        if (value.length > 50) return 'Password cannot exceed 50 characters';
        if (!/[a-z]/.test(value)) return 'Must contain at least one lowercase letter';
        if (!/[A-Z]/.test(value)) return 'Must contain at least one uppercase letter';
        if (!/\d/.test(value)) return 'Must contain at least one digit';
        if (!/[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(value)) return 'Must contain at least one special character (!@#$%...)';
        if (/\s/.test(value)) return 'Password cannot contain spaces';
        break;

      case 'confirmPassword':
        if (!value) return 'Please confirm your password';
        if (value !== formData.password) return 'Passwords do not match';
        break;
    }
    return undefined;
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData({
      ...formData,
      [name]: value
    });

    // Clear global error
    setError('');

    // Validate field if it has been touched
    if (touched[name]) {
      const fieldError = validateField(name, value);
      setFieldErrors(prev => ({
        ...prev,
        [name]: fieldError
      }));
    }
  };

  const handleBlur = (e: React.FocusEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setTouched(prev => ({ ...prev, [name]: true }));

    const fieldError = validateField(name, value);
    setFieldErrors(prev => ({
      ...prev,
      [name]: fieldError
    }));
  };

  const validateForm = (): boolean => {
    const errors: FieldErrors = {};
    let isValid = true;

    // Validate all fields
    Object.keys(formData).forEach((key) => {
      if (key !== 'role') {
        const error = validateField(key, formData[key as keyof typeof formData] as string);
        if (error) {
          errors[key as keyof FieldErrors] = error;
          isValid = false;
        }
      }
    });

    setFieldErrors(errors);

    // Mark all fields as touched
    const allTouched: Record<string, boolean> = {};
    Object.keys(formData).forEach(key => {
      allTouched[key] = true;
    });
    setTouched(allTouched);

    return isValid;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!validateForm()) {
      return;
    }

    setIsLoading(true);

    try {
      const { confirmPassword, ...dataToSend } = formData;
      const response = await axios.post('http://localhost:5001/api/auth/register', dataToSend);;

      if (response.data.success) {
        // Redirect immediately to email verification page with email as state
        navigate('/verify-email', {
          state: {
            email: formData.email,
            eventId,
            returnUrl
          }
        });
      }
    } catch (err: any) {
      console.error('Registration error:', err);
      setError(err.response?.data?.message || 'Error during registration');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div style={{ height: '100dvh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '16px', background: 'linear-gradient(150deg, #020617 0%, #0f172a 30%, #1e3a8a 65%, #0c4a6e 100%)', position: 'relative', overflow: 'hidden' }}>
      <style>{`
        @keyframes floatOrb { 0%, 100% { transform: translateY(0) scale(1); } 50% { transform: translateY(-28px) scale(1.06); } }
        @keyframes floatOrb2 { 0%, 100% { transform: translateY(0) translateX(0); } 33% { transform: translateY(-18px) translateX(12px); } 66% { transform: translateY(10px) translateX(-8px); } }
        @keyframes ping { 0% { transform: scale(1); opacity: 0.7; } 75%, 100% { transform: scale(2.2); opacity: 0; } }
        @keyframes slideUp { from { opacity: 0; transform: translateY(24px); } to { opacity: 1; transform: translateY(0); } }
        @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }
        @keyframes spinSlow { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
        @keyframes spinSlowR { from { transform: rotate(0deg); } to { transform: rotate(-360deg); } }
        @keyframes pulse { 0%, 100% { opacity: 0.4; } 50% { opacity: 0.8; } }
        .register-card { animation: slideUp 0.6s ease forwards; }
        .register-shell {
          width: min(1060px, 100%);
          height: min(680px, calc(100dvh - 32px));
          border-radius: 28px;
          overflow: hidden;
          border: 1px solid rgba(148,163,184,0.28);
          box-shadow: 0 28px 80px rgba(2,6,23,0.55);
          position: relative;
          z-index: 10;
          background: rgba(2,6,23,0.36);
          backdrop-filter: blur(6px);
          display: flex;
        }
        .register-input {
          width: 100%; height: 40px; padding: 0 40px 0 12px; border-radius: 10px; border: 1.5px solid rgba(148, 163, 184, 0.32);
          font-size: 14px; color: #e2e8f0; background: linear-gradient(180deg, rgba(255,255,255,0.10), rgba(255,255,255,0.06)); outline: none; box-sizing: border-box;
          transition: border-color 0.2s, box-shadow 0.2s, background 0.2s;
        }
        .register-input:focus { border-color: #60a5fa; background: rgba(255,255,255,0.12); box-shadow: 0 0 0 3px rgba(96,165,250,0.16); }
        .register-input::placeholder { color: #94a3b8; }
        .register-input.error { border-color: #ef4444 !important; }
        .submit-btn {
          width: 100%; height: 42px; border-radius: 12px; background: linear-gradient(135deg, #8b5cf6, #ec4899);
          color: #fff; border: none; font-weight: 700; font-size: 14px; cursor: pointer; display: flex; align-items: center; justify-content: center; gap: 8px;
          transition: opacity 0.2s, transform 0.15s, box-shadow 0.2s; box-shadow: 0 8px 30px rgba(139,92,246,.45);
        }
        .submit-btn:hover:not(:disabled) { opacity: 0.92; transform: translateY(-1px); box-shadow: 0 14px 40px rgba(139,92,246,.55); }
        .submit-btn:disabled { opacity: 0.6; cursor: not-allowed; }
        .google-btn {
          width: 100%; height: 40px; border-radius: 12px; background: rgba(255,255,255,0.08); border: 1.5px solid rgba(148,163,184,0.32); color: #e2e8f0;
          font-weight: 600; font-size: 13px; cursor: pointer; display: flex; align-items: center; justify-content: center; gap: 10px;
          transition: border-color 0.2s, box-shadow 0.2s;
        }
        .google-btn:hover { border-color: rgba(96,165,250,0.42); box-shadow: 0 6px 16px rgba(30,41,59,0.45); }
        .feature-item { display: flex; align-items: center; gap: 10px; animation: fadeIn 0.5s ease forwards; }
        .stat-card { flex: 1; background: rgba(255,255,255,0.06); border: 1px solid rgba(255,255,255,0.10); border-radius: 12px; padding: 12px 10px; text-align: center; }
        @media (max-height: 760px) {
          .register-side { display: none !important; }
          .register-shell { max-width: 760px !important; height: calc(100dvh - 20px) !important; }
          .register-form-wrap { padding: 16px 18px !important; }
        }
      `}</style>

      <div style={{ position: 'fixed', inset: 0, overflow: 'hidden', pointerEvents: 'none' }}>
        <div style={{ position: 'absolute', top: '-10%', left: '-10%', width: 500, height: 500, borderRadius: '50%', background: 'radial-gradient(circle, rgba(37,99,235,0.20) 0%, transparent 70%)', animation: 'floatOrb 9s ease-in-out infinite' }} />
        <div style={{ position: 'absolute', bottom: '-15%', right: '-10%', width: 600, height: 600, borderRadius: '50%', background: 'radial-gradient(circle, rgba(99,102,241,0.24) 0%, transparent 70%)', animation: 'floatOrb 11s ease-in-out infinite reverse' }} />
        <div style={{ position: 'absolute', top: '40%', right: '3%', width: 300, height: 300, borderRadius: '50%', background: 'radial-gradient(circle, rgba(52,211,153,0.12) 0%, transparent 70%)', animation: 'floatOrb2 13s ease-in-out infinite' }} />
        <div style={{ position: 'absolute', inset: 0, backgroundImage: 'linear-gradient(rgba(255,255,255,0.025) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.025) 1px, transparent 1px)', backgroundSize: '60px 60px' }} />
      </div>

      <div className="register-card register-shell">
        <div style={{ flex: '0 0 45%', display: 'none', background: 'linear-gradient(160deg, #0c1445 0%, #1e1b4b 50%, #0f172a 100%)', padding: '34px 28px', flexDirection: 'column', justifyContent: 'space-between', position: 'relative', overflow: 'hidden', borderRight: '1px solid rgba(255,255,255,0.08)' }} className="lg-panel register-side">
          <style>{`@media (min-width: 900px) { .lg-panel { display: flex !important; } }`}</style>
          <div style={{ position: 'absolute', top: -60, right: -60, width: 280, height: 280, borderRadius: '50%', border: '1px solid rgba(99,102,241,0.15)', animation: 'spinSlow 20s linear infinite' }} />
          <div style={{ position: 'absolute', top: -30, right: -30, width: 200, height: 200, borderRadius: '50%', border: '1px solid rgba(99,102,241,0.10)', animation: 'spinSlowR 15s linear infinite' }} />
          <div style={{ position: 'absolute', bottom: -80, left: -60, width: 320, height: 320, borderRadius: '50%', border: '1px solid rgba(124,58,237,0.12)', animation: 'spinSlow 25s linear infinite' }} />

          <div style={{ display: 'flex', alignItems: 'center', gap: 12, position: 'relative', zIndex: 1 }}>
            <div style={{ width: 44, height: 44, borderRadius: 12, background: 'linear-gradient(135deg, #2563eb, #4f46e5)', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 4px 20px rgba(79,70,229,0.45)' }}>
              <Shield style={{ width: 22, height: 22, color: 'white' }} />
            </div>
            <div>
              <span style={{ color: 'white', fontSize: '20px', fontWeight: 800 }}>HeadsApp</span>
              <div style={{ display: 'flex', alignItems: 'center', gap: 4, marginTop: 2 }}>
                <div style={{ width: 6, height: 6, borderRadius: '50%', background: '#34d399', animation: 'pulse 2s ease-in-out infinite' }} />
                <span style={{ color: '#34d399', fontSize: '10px', fontWeight: 600, letterSpacing: '0.06em', textTransform: 'uppercase' }}>All systems operational</span>
              </div>
            </div>
          </div>

          <div style={{ position: 'relative', zIndex: 1 }}>
            <p style={{ color: '#93c5fd', fontSize: '10px', fontWeight: 700, letterSpacing: '0.12em', textTransform: 'uppercase', marginBottom: 10 }}>Professional medical platform</p>
            <h1 style={{ color: 'white', fontSize: '28px', fontWeight: 800, lineHeight: 1.2, marginBottom: 14 }}>
              Create your<br />
              <span style={{ background: 'linear-gradient(135deg, #60a5fa, #4f46e5)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>secure account</span><br />
              in a few steps
            </h1>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginBottom: 20 }}>
              {features.map((f, i) => (
                <div key={i} className="feature-item" style={{ animationDelay: `${i * 0.1}s` }}>
                  <div style={{ width: 20, height: 20, borderRadius: '50%', background: 'linear-gradient(135deg, #34d399, #10b981)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                    <Check style={{ width: 11, height: 11, color: 'white' }} strokeWidth={3} />
                  </div>
                  <span style={{ color: 'rgba(255,255,255,0.7)', fontSize: '13px' }}>{f}</span>
                </div>
              ))}
            </div>
            <div style={{ display: 'flex', gap: 10 }}>
              {stats.map((s, i) => (
                <div key={i} className="stat-card">
                  <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 4, color: '#93c5fd' }}>{s.icon}</div>
                  <div style={{ color: 'white', fontWeight: 800, fontSize: '16px' }}>{s.value}</div>
                  <div style={{ color: 'rgba(255,255,255,0.4)', fontSize: '10px', marginTop: 2 }}>{s.label}</div>
                </div>
              ))}
            </div>
          </div>

          <p style={{ color: 'rgba(255,255,255,0.25)', fontSize: '11px', position: 'relative', zIndex: 1 }}>© 2025 HeadsApp - All rights reserved</p>
        </div>

        <div className="register-form-wrap" style={{ flex: 1, background: 'linear-gradient(150deg, rgba(15,23,42,0.92), rgba(30,41,59,0.85))', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '24px 20px' }}>
          <div style={{ width: '100%', maxWidth: 440 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12 }} className="mobile-logo">
              <style>{`@media (min-width: 900px) { .mobile-logo { display: none !important; } }`}</style>
              <div style={{ width: 36, height: 36, borderRadius: 10, background: 'linear-gradient(135deg, #2563eb, #4f46e5)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <Shield style={{ width: 18, height: 18, color: 'white' }} />
              </div>
              <span style={{ fontWeight: 800, fontSize: '18px', color: '#f8fafc' }}>HeadsApp</span>
            </div>

            <div style={{ marginBottom: 12 }}>
              <h2 style={{ fontSize: '24px', fontWeight: 800, color: '#f8fafc', margin: '0 0 4px' }}>Create account</h2>
              <p style={{ color: '#94a3b8', fontSize: '12px', margin: 0 }}>Fill in your information to get started</p>
              {eventId && (
                <div style={{ marginTop: 8, padding: '8px 10px', borderRadius: 10, border: '1px solid rgba(96,165,250,0.35)', background: 'rgba(59,130,246,0.12)', color: '#93c5fd', fontSize: 11 }}>
                  After sign-up, you will be redirected to complete your event registration.
                </div>
              )}
            </div>

            <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {error && (
                <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10, background: '#fef2f2', border: '1px solid #fecaca', borderRadius: 10, padding: '8px 10px' }}>
                  <AlertCircle style={{ width: 15, height: 15, color: '#ef4444', flexShrink: 0, marginTop: 1 }} />
                  <span style={{ color: '#b91c1c', fontSize: '13px' }}>{error}</span>
                </div>
              )}

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                <div>
                  <label htmlFor="nom" style={{ fontSize: 12, fontWeight: 600, color: '#cbd5e1', display: 'block', marginBottom: 5 }}>Last Name</label>
                  <input id="nom" name="nom" value={formData.nom} onChange={handleChange} onBlur={handleBlur} disabled={isLoading} className={`register-input${fieldErrors.nom && touched.nom ? ' error' : ''}`} />
                  {fieldErrors.nom && touched.nom && <span style={{ color: '#ef4444', fontSize: 11 }}>{fieldErrors.nom}</span>}
                </div>
                <div>
                  <label htmlFor="prenom" style={{ fontSize: 12, fontWeight: 600, color: '#cbd5e1', display: 'block', marginBottom: 5 }}>First Name</label>
                  <input id="prenom" name="prenom" value={formData.prenom} onChange={handleChange} onBlur={handleBlur} disabled={isLoading} className={`register-input${fieldErrors.prenom && touched.prenom ? ' error' : ''}`} />
                  {fieldErrors.prenom && touched.prenom && <span style={{ color: '#ef4444', fontSize: 11 }}>{fieldErrors.prenom}</span>}
                </div>
              </div>

              <div>
                <label htmlFor="email" style={{ fontSize: 12, fontWeight: 600, color: '#cbd5e1', display: 'block', marginBottom: 5 }}>Email address</label>
                <input id="email" name="email" type="email" placeholder="name@company.com" value={formData.email} onChange={handleChange} onBlur={handleBlur} disabled={isLoading} className={`register-input${fieldErrors.email && touched.email ? ' error' : ''}`} />
                {fieldErrors.email && touched.email && <span style={{ color: '#ef4444', fontSize: 11 }}>{fieldErrors.email}</span>}
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                <div>
                  <label htmlFor="fonction" style={{ fontSize: 12, fontWeight: 600, color: '#cbd5e1', display: 'block', marginBottom: 5 }}>Function / Position</label>
                  <input id="fonction" name="fonction" placeholder="e.g. Doctor, Nurse" value={formData.fonction} onChange={handleChange} onBlur={handleBlur} disabled={isLoading} className={`register-input${fieldErrors.fonction && touched.fonction ? ' error' : ''}`} />
                  {fieldErrors.fonction && touched.fonction && <span style={{ color: '#ef4444', fontSize: 11 }}>{fieldErrors.fonction}</span>}
                </div>
                <div>
                  <label htmlFor="specialite" style={{ fontSize: 12, fontWeight: 600, color: '#cbd5e1', display: 'block', marginBottom: 5 }}>Specialty</label>
                  <input id="specialite" name="specialite" placeholder="e.g. Cardiology" value={formData.specialite} onChange={handleChange} onBlur={handleBlur} disabled={isLoading} className={`register-input${fieldErrors.specialite && touched.specialite ? ' error' : ''}`} />
                  {fieldErrors.specialite && touched.specialite && <span style={{ color: '#ef4444', fontSize: 11 }}>{fieldErrors.specialite}</span>}
                </div>
              </div>

              <div>
                <label htmlFor="password" style={{ fontSize: 12, fontWeight: 600, color: '#cbd5e1', display: 'block', marginBottom: 5 }}>Password</label>
                <div style={{ position: 'relative' }}>
                  <input id="password" name="password" type={showPassword ? 'text' : 'password'} placeholder="Min. 8 chars + complexity" value={formData.password} onChange={handleChange} onBlur={handleBlur} disabled={isLoading} className={`register-input${fieldErrors.password && touched.password ? ' error' : ''}`} style={{ paddingRight: 70 }} />
                  <button type="button" onClick={() => setShowPassword(!showPassword)} tabIndex={-1} style={{ position: 'absolute', right: 12, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', color: '#94a3b8', display: 'flex', alignItems: 'center' }}>
                    {showPassword ? <EyeOff style={{ width: 16, height: 16 }} /> : <Eye style={{ width: 16, height: 16 }} />}
                  </button>
                </div>
                {fieldErrors.password && touched.password ? (
                  <span style={{ color: '#ef4444', fontSize: 11 }}>{fieldErrors.password}</span>
                ) : (
                  <span style={{ color: '#94a3b8', fontSize: 10 }}>Use at least 8 characters with upper/lowercase, a digit, and a special character.</span>
                )}
              </div>

              <div>
                <label htmlFor="confirmPassword" style={{ fontSize: 12, fontWeight: 600, color: '#cbd5e1', display: 'block', marginBottom: 5 }}>Confirm Password</label>
                <div style={{ position: 'relative' }}>
                  <input id="confirmPassword" name="confirmPassword" type={showConfirmPassword ? 'text' : 'password'} value={formData.confirmPassword} onChange={handleChange} onBlur={handleBlur} disabled={isLoading} className={`register-input${fieldErrors.confirmPassword && touched.confirmPassword ? ' error' : ''}`} style={{ paddingRight: 70 }} />
                  <button type="button" onClick={() => setShowConfirmPassword(!showConfirmPassword)} tabIndex={-1} style={{ position: 'absolute', right: 12, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', color: '#94a3b8', display: 'flex', alignItems: 'center' }}>
                    {showConfirmPassword ? <EyeOff style={{ width: 16, height: 16 }} /> : <Eye style={{ width: 16, height: 16 }} />}
                  </button>
                </div>
                {fieldErrors.confirmPassword && touched.confirmPassword && <span style={{ color: '#ef4444', fontSize: 11 }}>{fieldErrors.confirmPassword}</span>}
              </div>

              <button type="submit" disabled={isLoading} className="submit-btn">
                {isLoading ? (
                  <><Loader2 style={{ width: 18, height: 18, animation: 'spin 1s linear infinite' }} />Creating account...</>
                ) : (
                  <>Create account<svg width="16" height="16" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M9 5l7 7-7 7" /></svg></>
                )}
              </button>

              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <div style={{ flex: 1, height: 1, background: 'rgba(148,163,184,0.26)' }} />
                <span style={{ color: '#94a3b8', fontSize: '11px', whiteSpace: 'nowrap' }}>Or continue with</span>
                <div style={{ flex: 1, height: 1, background: 'rgba(148,163,184,0.26)' }} />
              </div>

              <button
                type="button"
                className="google-btn"
                onClick={() => {
                  if (returnUrl) {
                    sessionStorage.setItem('returnUrl', returnUrl);
                  }
                  window.location.href = `${import.meta.env.VITE_API_URL || 'http://localhost:5001/api'}/oauth/google`;
                }}
              >
                <svg width="18" height="18" viewBox="0 0 24 24">
                  <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                  <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                  <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
                  <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
                </svg>
                Sign up with Google
              </button>

              <p style={{ textAlign: 'center', color: '#94a3b8', fontSize: '12px', margin: 0 }}>
                Already have an account?{' '}
                <Link to="/login" style={{ color: '#93c5fd', fontWeight: 700, textDecoration: 'none' }}>
                  Sign in
                </Link>
              </p>
            </form>
          </div>
        </div>
      </div>

      <style>{`@keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }`}</style>
    </div>
  );
}