import { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Calendar, MapPin, Users, Search, ArrowRight, Shield,
  Activity, CheckCircle2, Globe, Clock, ChevronLeft, ChevronRight,
  Stethoscope, Brain, Zap, Award, Lock, ChevronDown,
} from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { getAllEvents, type Event } from '@/lib/api/events';

const ITEMS_PER_PAGE = 6;

function formatDate(d: string) {
  return new Date(d).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
}
function formatLocation(loc: any): string {
  if (typeof loc === 'string') return loc;
  if (loc && typeof loc === 'object') return loc.address || loc.city || loc.name || 'Location TBD';
  return 'Location TBD';
}

// ─── Animated floating particles ────────────────────────────────────────────
function Particles() {
  return (
    <div className="absolute inset-0 overflow-hidden pointer-events-none">
      {[
        { w: 500, h: 500, top: -100, left: -100, color: 'rgba(59,130,246,0.15)', blur: 120, delay: 0 },
        { w: 600, h: 600, top: '30%', right: -150, color: 'rgba(99,102,241,0.12)', blur: 100, delay: 1 },
        { w: 400, h: 400, bottom: -50, left: '30%', color: 'rgba(139,92,246,0.10)', blur: 90, delay: 2 },
      ].map((o, i) => (
        <div key={i} style={{
          position: 'absolute',
          width: o.w, height: o.h,
          top: o.top as any, left: (o as any).left as any, right: (o as any).right as any, bottom: (o as any).bottom as any,
          background: `radial-gradient(circle, ${o.color}, transparent 70%)`,
          filter: `blur(${o.blur}px)`,
          animation: `pulse 4s ease-in-out infinite`,
          animationDelay: `${o.delay}s`,
          borderRadius: '50%',
        }} />
      ))}
      {/* Grid */}
      <div style={{
        position: 'absolute', inset: 0,
        backgroundImage: 'linear-gradient(rgba(255,255,255,0.03) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,0.03) 1px,transparent 1px)',
        backgroundSize: '64px 64px',
      }} />
      {/* Ping dots */}
      {[
        { top: '18%', left: '12%', color: '#60a5fa', dur: '3s', delay: '0s' },
        { top: '40%', right: '15%', color: '#818cf8', dur: '2.5s', delay: '0.7s' },
        { bottom: '25%', left: '22%', color: '#34d399', dur: '4s', delay: '1.4s' },
        { top: '65%', right: '25%', color: '#c084fc', dur: '3.5s', delay: '0.3s' },
        { top: '80%', left: '55%', color: '#38bdf8', dur: '2.8s', delay: '1.1s' },
        { top: '28%', left: '45%', color: '#fb7185', dur: '3.2s', delay: '0.9s' },
      ].map((d, i) => (
        <span key={i} style={{
          position: 'absolute', top: d.top as any, left: (d as any).left as any,
          right: (d as any).right as any, bottom: (d as any).bottom as any,
          width: 6, height: 6, borderRadius: '50%', backgroundColor: d.color,
          animation: `ping ${d.dur} ease-in-out infinite`,
          animationDelay: d.delay, opacity: 0.7,
        }} />
      ))}
    </div>
  );
}

// ─── Header ──────────────────────────────────────────────────────────────────
function Header() {
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const fn = () => setScrolled(window.scrollY > 40);
    window.addEventListener('scroll', fn);
    return () => window.removeEventListener('scroll', fn);
  }, []);

  return (
    <header style={{
      position: 'fixed', top: 0, left: 0, right: 0, zIndex: 50,
      transition: 'all 0.3s ease',
      background: scrolled ? 'rgba(255,255,255,0.97)' : 'transparent',
      backdropFilter: scrolled ? 'blur(20px)' : 'none',
      borderBottom: scrolled ? '1px solid rgba(226,232,240,0.8)' : 'none',
      boxShadow: scrolled ? '0 1px 12px rgba(0,0,0,0.06)' : 'none',
    }}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8" style={{ height: 64, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        {/* Logo */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <div style={{
            width: 40, height: 40, borderRadius: 12,
            background: 'linear-gradient(135deg, #2563eb, #4f46e5)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            boxShadow: '0 4px 14px rgba(37,99,235,0.35)',
          }}>
            <Stethoscope style={{ width: 18, height: 18, color: 'white' }} />
          </div>
          <div>
            <div style={{ fontSize: 15, fontWeight: 800, color: scrolled ? '#0f172a' : 'white', letterSpacing: '-0.02em' }}>HeadsApp</div>
            <div style={{ fontSize: 9, fontWeight: 600, color: scrolled ? '#94a3b8' : 'rgba(147,197,253,0.8)', letterSpacing: '0.15em', textTransform: 'uppercase' }}>Medical Platform</div>
          </div>
        </div>

        {/* Nav */}
        <nav style={{ display: 'flex', gap: 28 }} className="hidden md:flex">
          {[{ label: 'Events', href: '#events' }, { label: 'Features', href: '#features' }, { label: 'About', href: '#about' }].map(({ label, href }) => (
            <a key={label} href={href} style={{
              fontSize: 13, fontWeight: 500,
              color: scrolled ? '#475569' : 'rgba(255,255,255,0.8)',
              textDecoration: 'none', transition: 'color 0.2s',
            }}
            onMouseEnter={e => (e.currentTarget.style.color = scrolled ? '#0f172a' : 'white')}
            onMouseLeave={e => (e.currentTarget.style.color = scrolled ? '#475569' : 'rgba(255,255,255,0.8)')}>
              {label}
            </a>
          ))}
        </nav>

        {/* Actions */}
        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          {isAuthenticated ? (
            <button onClick={() => navigate('/dashboard')} style={{
              height: 38, padding: '0 18px', borderRadius: 10, border: 'none', cursor: 'pointer',
              background: 'linear-gradient(135deg, #2563eb, #4f46e5)',
              color: 'white', fontSize: 12, fontWeight: 700,
              boxShadow: '0 4px 14px rgba(37,99,235,0.3)',
              display: 'flex', alignItems: 'center', gap: 6,
            }}>
              Dashboard <ArrowRight style={{ width: 14, height: 14 }} />
            </button>
          ) : (
            <>
              <button onClick={() => navigate('/login')} style={{
                height: 38, padding: '0 16px', borderRadius: 10,
                border: scrolled ? '1px solid #e2e8f0' : '1px solid rgba(255,255,255,0.2)',
                background: scrolled ? 'white' : 'rgba(255,255,255,0.08)',
                color: scrolled ? '#334155' : 'white', fontSize: 12, fontWeight: 600, cursor: 'pointer',
              }}>
                Sign In
              </button>
              <button onClick={() => navigate('/register')} style={{
                height: 38, padding: '0 18px', borderRadius: 10, border: 'none', cursor: 'pointer',
                background: 'linear-gradient(135deg, #2563eb, #4f46e5)',
                color: 'white', fontSize: 12, fontWeight: 700,
                boxShadow: '0 4px 14px rgba(37,99,235,0.3)',
              }}>
                Get Started
              </button>
            </>
          )}
        </div>
      </div>
    </header>
  );
}

// ─── Medical Animated Visual (right panel of hero) ───────────────────────────
function MedicalHeroVisual() {
  return (
    <div style={{ position: 'relative', width: '100%', maxWidth: 480, height: 480, flexShrink: 0 }}>
      {/* Outer rotating ring */}
      <div style={{
        position: 'absolute', inset: 0, borderRadius: '50%',
        border: '1px solid rgba(37,99,235,0.2)',
        animation: 'heroSpin 22s linear infinite',
      }}>
        {[
          { angle: 0,   icon: '🧬', label: 'DNA', color: '#60a5fa' },
          { angle: 72,  icon: '🫀', label: 'Cardio', color: '#f472b6' },
          { angle: 144, icon: '🧪', label: 'Lab', color: '#34d399' },
          { angle: 216, icon: '🩺', label: 'Clinical', color: '#a78bfa' },
          { angle: 288, icon: '🧠', label: 'Neuro', color: '#fbbf24' },
        ].map(({ angle, icon, label, color }) => {
          const rad = (angle * Math.PI) / 180;
          const r = 220;
          const x = 50 + (r / 2 / 2.4) * Math.cos(rad);
          const y = 50 + (r / 2 / 2.4) * Math.sin(rad);
          return (
            <div key={label} style={{
              position: 'absolute',
              left: `${x}%`, top: `${y}%`,
              transform: 'translate(-50%, -50%)',
              animation: `heroSpinR 22s linear infinite`,
            }}>
              <div style={{
                width: 52, height: 52, borderRadius: 16,
                background: `linear-gradient(135deg, ${color}22, ${color}11)`,
                border: `1px solid ${color}44`,
                backdropFilter: 'blur(8px)',
                display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
                gap: 2,
                boxShadow: `0 8px 24px ${color}22`,
              }}>
                <span style={{ fontSize: 20 }}>{icon}</span>
              </div>
            </div>
          );
        })}
      </div>

      {/* Middle ring */}
      <div style={{
        position: 'absolute', inset: '14%', borderRadius: '50%',
        border: '1px dashed rgba(8,145,178,0.25)',
        animation: 'heroSpinR 15s linear infinite',
      }} />

      {/* Inner ring */}
      <div style={{
        position: 'absolute', inset: '28%', borderRadius: '50%',
        border: '1px solid rgba(20,184,166,0.2)',
        animation: 'heroSpin 10s linear infinite',
      }}>
        {[
          { angle: 0,   bg: '#0891b2', icon: '⚕' },
          { angle: 120, bg: '#7c3aed', icon: '✚' },
          { angle: 240, bg: '#059669', icon: '◎' },
        ].map(({ angle, bg, icon }) => {
          const rad = (angle * Math.PI) / 180;
          const r = 0.36;
          const x = 50 + r * 100 * Math.cos(rad);
          const y = 50 + r * 100 * Math.sin(rad);
          return (
            <div key={angle} style={{
              position: 'absolute', left: `${x}%`, top: `${y}%`,
              transform: 'translate(-50%,-50%)',
              animation: `heroSpinR 10s linear infinite`,
            }}>
              <div style={{
                width: 32, height: 32, borderRadius: '50%',
                background: `${bg}cc`, border: `1px solid ${bg}`,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontSize: 13, color: 'white',
                boxShadow: `0 4px 16px ${bg}66`,
              }}>{icon}</div>
            </div>
          );
        })}
      </div>

      {/* Core */}
      <div style={{
        position: 'absolute', inset: '38%', borderRadius: '50%',
        background: 'linear-gradient(135deg, #0891b2, #14b8a6, #2563eb)',
        boxShadow: '0 0 0 8px rgba(8,145,178,0.12), 0 0 0 20px rgba(8,145,178,0.06), 0 0 80px rgba(8,145,178,0.4)',
        animation: 'corePulse 3s ease-in-out infinite',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
      }}>
        <Stethoscope style={{ width: 32, height: 32, color: 'white' }} />
      </div>

      {/* ECG waveform card */}
      <div style={{
        position: 'absolute', bottom: 20, left: -10,
        background: 'rgba(2,6,23,0.85)', backdropFilter: 'blur(16px)',
        border: '1px solid rgba(8,145,178,0.3)', borderRadius: 14,
        padding: '10px 14px', width: 180,
        boxShadow: '0 12px 32px rgba(0,0,0,0.4)',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 8 }}>
          <Activity style={{ width: 12, height: 12, color: '#34d399' }} />
          <span style={{ fontSize: 10, color: '#34d399', fontWeight: 700, letterSpacing: '0.1em', textTransform: 'uppercase' }}>Live ECG</span>
          <span style={{ marginLeft: 'auto', width: 6, height: 6, borderRadius: '50%', background: '#34d399', animation: 'pulse 1.5s infinite' }} />
        </div>
        <svg viewBox="0 0 160 40" style={{ width: '100%', height: 40 }}>
          <path d="M0,20 L20,20 L28,5 L36,35 L44,20 L60,20 L68,5 L76,35 L84,20 L100,20 L108,5 L116,35 L124,20 L160,20"
            fill="none" stroke="#34d399" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"
            style={{ animation: 'ecgDash 2s linear infinite', strokeDasharray: 300, strokeDashoffset: 300 }} />
        </svg>
      </div>

      {/* AI Match confidence card */}
      <div style={{
        position: 'absolute', top: 30, right: -20,
        background: 'rgba(2,6,23,0.85)', backdropFilter: 'blur(16px)',
        border: '1px solid rgba(37,99,235,0.3)', borderRadius: 14,
        padding: '12px 16px', width: 170,
        boxShadow: '0 12px 32px rgba(0,0,0,0.4)',
      }}>
        <div style={{ fontSize: 10, fontWeight: 700, color: '#818cf8', letterSpacing: '0.1em', textTransform: 'uppercase', marginBottom: 10 }}>AI Confidence</div>
        {[
          { label: 'Name match', val: 97, color: '#34d399' },
          { label: 'Identity', val: 94, color: '#60a5fa' },
          { label: 'Specialty', val: 89, color: '#a78bfa' },
        ].map(({ label, val, color }) => (
          <div key={label} style={{ marginBottom: 8 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 3 }}>
              <span style={{ fontSize: 10, color: 'rgba(148,163,184,0.8)' }}>{label}</span>
              <span style={{ fontSize: 10, fontWeight: 700, color }}>{val}%</span>
            </div>
            <div style={{ height: 3, background: 'rgba(255,255,255,0.08)', borderRadius: 99 }}>
              <div style={{ height: '100%', width: `${val}%`, background: color, borderRadius: 99, boxShadow: `0 0 6px ${color}88` }} />
            </div>
          </div>
        ))}
      </div>

      {/* Floating lab stat */}
      <div style={{
        position: 'absolute', top: '42%', left: -30,
        background: 'rgba(2,6,23,0.85)', backdropFilter: 'blur(16px)',
        border: '1px solid rgba(20,184,166,0.3)', borderRadius: 12,
        padding: '8px 14px',
        boxShadow: '0 8px 24px rgba(0,0,0,0.4)',
      }}>
        <div style={{ fontSize: 18, fontWeight: 900, color: 'white', lineHeight: 1 }}>98%</div>
        <div style={{ fontSize: 9, color: '#14b8a6', fontWeight: 600, letterSpacing: '0.08em', textTransform: 'uppercase' }}>Accuracy</div>
      </div>
    </div>
  );
}

// ─── Hero ─────────────────────────────────────────────────────────────────────
function HeroSection({ searchQuery, onSearchChange }: { searchQuery: string; onSearchChange: (v: string) => void }) {
  return (
    <section style={{
      minHeight: '100vh', position: 'relative', display: 'flex', flexDirection: 'column',
      justifyContent: 'center', overflow: 'hidden',
      background: 'linear-gradient(135deg, #020617 0%, #0c1445 35%, #1e1b4b 65%, #0f172a 100%)',
    }}>
      <Particles />

      <div style={{ position: 'relative', maxWidth: 1240, margin: '0 auto', padding: '100px 32px 80px', width: '100%' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 48, flexWrap: 'wrap' }}>

          {/* ── Left: Text ── */}
          <div style={{ flex: '1 1 420px', minWidth: 0 }}>
            {/* Badge */}
            <div style={{
              display: 'inline-flex', alignItems: 'center', gap: 8,
              background: 'rgba(8,145,178,0.12)', border: '1px solid rgba(8,145,178,0.3)',
              borderRadius: 999, padding: '6px 16px', marginBottom: 28,
            }}>
              <span style={{ width: 7, height: 7, borderRadius: '50%', background: '#22d3ee', animation: 'pulse 2s infinite' }} />
              <span style={{ fontSize: 11, fontWeight: 700, color: '#67e8f9', letterSpacing: '0.15em', textTransform: 'uppercase' }}>
                AI-Powered Medical Platform
              </span>
            </div>

            {/* Headline */}
            <h1 style={{ fontSize: 'clamp(38px, 5vw, 68px)', fontWeight: 900, lineHeight: 1.08, letterSpacing: '-0.03em', color: 'white', marginBottom: 20 }}>
              The Future of
              <br />
              <span style={{ background: 'linear-gradient(90deg, #22d3ee, #818cf8, #34d399)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', backgroundClip: 'text' }}>
                Medical Congress
              </span>
              <br />
              Management
            </h1>

            <p style={{ fontSize: 16, color: 'rgba(148,163,184,0.85)', maxWidth: 460, marginBottom: 36, lineHeight: 1.72 }}>
              Register, verify, and manage medical event participation — powered by AI identity matching with <strong style={{ color: '#34d399' }}>97% accuracy</strong> across Algeria and beyond.
            </p>

            {/* Search bar */}
            <div style={{ maxWidth: 520, marginBottom: 12, position: 'relative' }}>
              <div style={{
                display: 'flex', alignItems: 'center',
                background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.12)',
                borderRadius: 16, overflow: 'hidden', backdropFilter: 'blur(20px)',
                boxShadow: '0 20px 60px rgba(0,0,0,0.3)',
              }}>
                <Search style={{ position: 'absolute', left: 18, width: 18, height: 18, color: '#64748b', flexShrink: 0 }} />
                <input
                  placeholder="Search events by name or location…"
                  value={searchQuery}
                  onChange={e => onSearchChange(e.target.value)}
                  style={{
                    flex: 1, height: 54, paddingLeft: 48, paddingRight: 130,
                    background: 'transparent', border: 'none', outline: 'none',
                    color: 'white', fontSize: 14,
                  }}
                />
                <button
                  onClick={() => document.getElementById('events')?.scrollIntoView({ behavior: 'smooth' })}
                  style={{
                    position: 'absolute', right: 7, height: 40, padding: '0 18px',
                    background: 'linear-gradient(135deg, #0891b2, #14b8a6)', borderRadius: 10,
                    border: 'none', color: 'white', fontSize: 13, fontWeight: 700, cursor: 'pointer',
                    boxShadow: '0 4px 14px rgba(8,145,178,0.5)',
                    whiteSpace: 'nowrap',
                  }}>
                  Explore
                </button>
              </div>
            </div>
            <p style={{ fontSize: 11, color: '#334155', marginBottom: 44 }}>120+ medical events · Updated daily</p>

            {/* Stats */}
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
              {[
                { icon: Globe, value: '120+', label: 'Events', color: '#22d3ee' },
                { icon: Users, value: '15k+', label: 'Participants', color: '#818cf8' },
                { icon: CheckCircle2, value: '98%', label: 'Validated', color: '#34d399' },
                { icon: Clock, value: '<2min', label: 'Processing', color: '#fbbf24' },
              ].map(({ icon: Icon, value, label, color }) => (
                <div key={label} style={{
                  padding: '14px 18px', borderRadius: 14,
                  background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.08)',
                  backdropFilter: 'blur(10px)', textAlign: 'center', flex: '1 1 80px',
                }}>
                  <Icon style={{ width: 16, height: 16, color, margin: '0 auto 8px' }} />
                  <div style={{ fontSize: 20, fontWeight: 800, color: 'white', lineHeight: 1 }}>{value}</div>
                  <div style={{ fontSize: 10, color: '#475569', marginTop: 4, fontWeight: 600, letterSpacing: '0.05em' }}>{label}</div>
                </div>
              ))}
            </div>
          </div>

          {/* ── Right: Medical Visual ── */}
          <div className="hero-visual-wrap" style={{ flex: '0 0 auto', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <MedicalHeroVisual />
          </div>
        </div>
      </div>

      {/* Scroll down */}
      <a href="#features" style={{
        position: 'absolute', bottom: 28, left: '50%', transform: 'translateX(-50%)',
        display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4,
        color: '#334155', textDecoration: 'none',
      }}>
        <span style={{ fontSize: 10, fontWeight: 600, letterSpacing: '0.1em', textTransform: 'uppercase' }}>Discover more</span>
        <ChevronDown style={{ width: 16, height: 16, animation: 'bounce 2s infinite' }} />
      </a>
    </section>
  );
}

// ─── Features ────────────────────────────────────────────────────────────────
function FeaturesSection() {
  const features = [
    { icon: Brain, gradient: 'linear-gradient(135deg,#7c3aed,#a855f7)', glow: 'rgba(139,92,246,0.2)', title: 'AI-Powered Matching', desc: 'LogisticRegression classifier trained on real decisions. Neural embeddings for name similarity — 97% accuracy.' },
    { icon: Shield, gradient: 'linear-gradient(135deg,#2563eb,#4f46e5)', glow: 'rgba(37,99,235,0.2)', title: 'Identity Verification', desc: 'Multi-field comparison: name, date of birth, national ID, and email — all scored independently.' },
    { icon: Zap, gradient: 'linear-gradient(135deg,#f59e0b,#ef4444)', glow: 'rgba(245,158,11,0.2)', title: 'Instant Processing', desc: 'Bulk analyze hundreds of declarations in seconds. AI runs silently then notifies you.' },
    { icon: Activity, gradient: 'linear-gradient(135deg,#10b981,#059669)', glow: 'rgba(16,185,129,0.2)', title: 'Real-Time Notifications', desc: 'Bell notifications when AI finds a match. You review and decide — no automatic approvals.' },
    { icon: Award, gradient: 'linear-gradient(135deg,#ec4899,#f43f5e)', glow: 'rgba(236,72,153,0.2)', title: 'Full Audit Trail', desc: 'Every comparison stored with detailed score breakdowns per field for compliance.' },
    { icon: Lock, gradient: 'linear-gradient(135deg,#0ea5e9,#38bdf8)', glow: 'rgba(14,165,233,0.2)', title: 'Role-Based Access', desc: 'Admins, labs, and participants each have tailored dashboards with appropriate controls.' },
  ];

  return (
    <section id="features" style={{ padding: '96px 0', position: 'relative', overflow: 'hidden', background: 'linear-gradient(135deg, #020617 0%, #0c1445 40%, #1e1b4b 70%, #0f172a 100%)' }}>
      <div style={{ maxWidth: 1200, margin: '0 auto', padding: '0 24px' }}>
        <div style={{ textAlign: 'center', marginBottom: 64 }}>
          <div style={{
            display: 'inline-flex', alignItems: 'center', gap: 8,
            background: 'rgba(59,130,246,0.12)', border: '1px solid rgba(59,130,246,0.25)',
            borderRadius: 999, padding: '6px 16px', marginBottom: 20,
          }}>
            <Zap style={{ width: 14, height: 14, color: '#60a5fa' }} />
            <span style={{ fontSize: 11, fontWeight: 700, color: '#93c5fd', letterSpacing: '0.15em', textTransform: 'uppercase' }}>Platform Features</span>
          </div>
          <h2 style={{ fontSize: 'clamp(28px,4vw,44px)', fontWeight: 900, color: 'white', letterSpacing: '-0.02em', marginBottom: 16 }}>
            Everything to run medical events
            <br />
            <span style={{ background: 'linear-gradient(90deg,#60a5fa,#818cf8,#34d399)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
              flawlessly
            </span>
          </h2>
          <p style={{ fontSize: 15, color: 'rgba(148,163,184,0.9)', maxWidth: 480, margin: '0 auto', lineHeight: 1.7 }}>
            From participant registration to AI-powered verification — one platform handles it all.
          </p>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(320px,1fr))', gap: 20 }}>
          {features.map(({ icon: Icon, gradient, glow, title, desc }) => (
            <div key={title} style={{
              background: 'rgba(255,255,255,0.04)',
              backdropFilter: 'blur(20px)',
              borderRadius: 20, padding: 28,
              border: '1px solid rgba(255,255,255,0.08)',
              cursor: 'default',
              transition: 'all 0.3s ease',
            }}
            onMouseEnter={e => {
              (e.currentTarget as HTMLDivElement).style.background = 'rgba(255,255,255,0.07)';
              (e.currentTarget as HTMLDivElement).style.boxShadow = `0 16px 48px ${glow}`;
              (e.currentTarget as HTMLDivElement).style.transform = 'translateY(-4px)';
              (e.currentTarget as HTMLDivElement).style.borderColor = 'rgba(255,255,255,0.15)';
            }}
            onMouseLeave={e => {
              (e.currentTarget as HTMLDivElement).style.background = 'rgba(255,255,255,0.04)';
              (e.currentTarget as HTMLDivElement).style.boxShadow = 'none';
              (e.currentTarget as HTMLDivElement).style.transform = 'none';
              (e.currentTarget as HTMLDivElement).style.borderColor = 'rgba(255,255,255,0.08)';
            }}>
              <div style={{
                width: 52, height: 52, borderRadius: 14, background: gradient,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                marginBottom: 20, boxShadow: `0 6px 20px ${glow}`,
              }}>
                <Icon style={{ width: 22, height: 22, color: 'white' }} />
              </div>
              <h3 style={{ fontSize: 15, fontWeight: 800, color: 'white', marginBottom: 10 }}>{title}</h3>
              <p style={{ fontSize: 13, color: 'rgba(148,163,184,0.8)', lineHeight: 1.65 }}>{desc}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

// ─── Card accent colors cycling per index ────────────────────────────────────
const CARD_ACCENTS = [
  { from: '#2563eb', to: '#4f46e5', glow: 'rgba(37,99,235,0.5)',  light: 'rgba(37,99,235,0.08)'  },
  { from: '#7c3aed', to: '#a855f7', glow: 'rgba(139,92,246,0.5)', light: 'rgba(139,92,246,0.08)' },
  { from: '#0ea5e9', to: '#06b6d4', glow: 'rgba(14,165,233,0.5)', light: 'rgba(14,165,233,0.08)' },
  { from: '#10b981', to: '#059669', glow: 'rgba(16,185,129,0.5)', light: 'rgba(16,185,129,0.08)' },
  { from: '#f59e0b', to: '#ef4444', glow: 'rgba(245,158,11,0.5)', light: 'rgba(245,158,11,0.08)' },
  { from: '#ec4899', to: '#f43f5e', glow: 'rgba(236,72,153,0.5)', light: 'rgba(236,72,153,0.08)' },
];

// ─── Status Badge ─────────────────────────────────────────────────────────────
function StatusBadge({ status }: { status: string }) {
  const cfg: Record<string, { label: string; bg: string; color: string; border: string; dot?: string }> = {
    PUBLISHED:  { label: 'Open',      bg: 'rgba(16,185,129,0.15)', color: '#34d399', border: 'rgba(16,185,129,0.3)', dot: '#34d399' },
    DRAFT:      { label: 'Upcoming',  bg: 'rgba(59,130,246,0.15)', color: '#60a5fa', border: 'rgba(59,130,246,0.3)' },
    COMPLETED:  { label: 'Completed', bg: 'rgba(100,116,139,0.15)',color: '#94a3b8', border: 'rgba(100,116,139,0.3)' },
    CANCELLED:  { label: 'Cancelled', bg: 'rgba(239,68,68,0.15)',  color: '#f87171', border: 'rgba(239,68,68,0.3)' },
  };
  const c = cfg[status];
  if (!c) return null;
  return (
    <span style={{
      display: 'inline-flex', alignItems: 'center', gap: 5,
      background: c.bg, color: c.color, border: `1px solid ${c.border}`,
      borderRadius: 999, padding: '4px 12px', fontSize: 10, fontWeight: 800,
      letterSpacing: '0.1em', textTransform: 'uppercase', backdropFilter: 'blur(8px)',
    }}>
      {c.dot && <span style={{ width: 6, height: 6, borderRadius: '50%', background: c.dot, animation: 'pulse 2s infinite' }} />}
      {c.label}
    </span>
  );
}

// ─── Event Card ───────────────────────────────────────────────────────────────
function EventCard({ event, onRegister, index }: { event: Event; onRegister: (id: string) => void; index: number }) {
  const accent = CARD_ACCENTS[index % CARD_ACCENTS.length];

  return (
    <div style={{
      position: 'relative', borderRadius: 24, overflow: 'hidden',
      background: 'rgba(255,255,255,0.03)',
      border: '1px solid rgba(255,255,255,0.08)',
      backdropFilter: 'blur(20px)',
      display: 'flex', flexDirection: 'column',
      transition: 'all 0.4s cubic-bezier(0.23,1,0.32,1)',
      cursor: 'default',
    }}
    onMouseEnter={e => {
      const el = e.currentTarget as HTMLDivElement;
      el.style.transform = 'translateY(-8px) scale(1.01)';
      el.style.boxShadow = `0 32px 64px ${accent.glow}, 0 0 0 1px rgba(255,255,255,0.12)`;
      el.style.border = `1px solid rgba(255,255,255,0.15)`;
      el.style.background = 'rgba(255,255,255,0.06)';
    }}
    onMouseLeave={e => {
      const el = e.currentTarget as HTMLDivElement;
      el.style.transform = 'none';
      el.style.boxShadow = 'none';
      el.style.border = '1px solid rgba(255,255,255,0.08)';
      el.style.background = 'rgba(255,255,255,0.03)';
    }}>

      {/* Top gradient accent line */}
      <div style={{ height: 3, background: `linear-gradient(90deg, ${accent.from}, ${accent.to})`, flexShrink: 0 }} />

      {/* Image */}
      <div style={{ position: 'relative', height: 200, overflow: 'hidden', flexShrink: 0, background: `linear-gradient(135deg, ${accent.light}, rgba(255,255,255,0.02))` }}>
        {event.image ? (
          <img src={event.image} alt={event.nom}
            style={{ width: '100%', height: '100%', objectFit: 'cover', transition: 'transform 0.6s ease' }}
            onMouseEnter={e => (e.currentTarget.style.transform = 'scale(1.08)')}
            onMouseLeave={e => (e.currentTarget.style.transform = 'none')} />
        ) : (
          <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 10 }}>
            <div style={{ width: 56, height: 56, borderRadius: 16, background: `linear-gradient(135deg, ${accent.from}33, ${accent.to}33)`, border: `1px solid ${accent.from}44`, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Calendar style={{ width: 24, height: 24, color: accent.from }} />
            </div>
            <span style={{ fontSize: 11, color: 'rgba(148,163,184,0.6)', fontWeight: 600, letterSpacing: '0.05em' }}>Medical Event</span>
          </div>
        )}
        {/* Gradient overlay */}
        <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(to top, rgba(2,6,23,0.7) 0%, transparent 60%)' }} />
        {/* Status badge */}
        <div style={{ position: 'absolute', top: 14, right: 14 }}>
          <StatusBadge status={event.status} />
        </div>
        {/* Number badge */}
        <div style={{
          position: 'absolute', bottom: 14, left: 14,
          display: 'flex', alignItems: 'center', gap: 6,
          background: 'rgba(0,0,0,0.5)', backdropFilter: 'blur(8px)',
          border: '1px solid rgba(255,255,255,0.1)',
          borderRadius: 999, padding: '4px 10px',
        }}>
          <Users style={{ width: 11, height: 11, color: accent.from }} />
          <span style={{ fontSize: 11, color: 'rgba(255,255,255,0.8)', fontWeight: 600 }}>
            {event.participantCount || 0} registered
          </span>
        </div>
      </div>

      {/* Content */}
      <div style={{ padding: '22px 24px 24px', flex: 1, display: 'flex', flexDirection: 'column' }}>
        <h3 style={{
          fontSize: 15, fontWeight: 800, color: 'white', lineHeight: 1.4, marginBottom: 16,
          display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden',
        }}>
          {event.nom}
        </h3>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 20, flex: 1 }}>
          {[
            { icon: Calendar, text: `${formatDate(event.dateDebut)} — ${formatDate(event.dateFin)}` },
            { icon: MapPin, text: formatLocation(event.location) },
          ].map(({ icon: Icon, text }) => (
            <div key={text} style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <div style={{
                width: 28, height: 28, borderRadius: 8, flexShrink: 0,
                background: `linear-gradient(135deg, ${accent.from}22, ${accent.to}22)`,
                border: `1px solid ${accent.from}33`,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
              }}>
                <Icon style={{ width: 13, height: 13, color: accent.from }} />
              </div>
              <span style={{ fontSize: 12.5, color: 'rgba(148,163,184,0.85)', overflow: 'hidden', whiteSpace: 'nowrap', textOverflow: 'ellipsis' }}>{text}</span>
            </div>
          ))}
        </div>

        {(() => {
          const isEventPassed = event.dateFin ? new Date(event.dateFin).getTime() < Date.now() : false;
          const canRegister = event.status === 'PUBLISHED' && !isEventPassed;

          if (canRegister) {
            return (
              <button onClick={() => onRegister(event.id)} style={{
                width: '100%', height: 44, borderRadius: 12, border: 'none', cursor: 'pointer',
                background: `linear-gradient(135deg, ${accent.from}, ${accent.to})`,
                color: 'white', fontSize: 13, fontWeight: 700,
                display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
                boxShadow: `0 6px 20px ${accent.glow}55`,
                transition: 'all 0.25s ease', letterSpacing: '0.01em',
              }}
              onMouseEnter={e => {
                e.currentTarget.style.boxShadow = `0 10px 30px ${accent.glow}88`;
                e.currentTarget.style.transform = 'scale(1.02)';
              }}
              onMouseLeave={e => {
                e.currentTarget.style.boxShadow = `0 6px 20px ${accent.glow}55`;
                e.currentTarget.style.transform = 'none';
              }}>
                Register Now <ArrowRight style={{ width: 15, height: 15 }} />
              </button>
            );
          }

          return (
            <button disabled style={{
              width: '100%', height: 44, borderRadius: 12,
              background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.08)',
              color: 'rgba(148,163,184,0.5)', fontSize: 13, fontWeight: 600, cursor: 'not-allowed',
            }}>
              {event.status === 'COMPLETED' ? 'Event Completed' : isEventPassed ? 'Event Ended' : 'Not Available'}
            </button>
          );
        })()}
      </div>
    </div>
  );
}

// ─── Pagination ───────────────────────────────────────────────────────────────
function PaginationControls({ currentPage, totalPages, totalItems, onPageChange }: {
  currentPage: number; totalPages: number; totalItems: number; onPageChange: (p: number) => void;
}) {
  if (totalPages <= 1) return null;
  const pages = Array.from({ length: totalPages }, (_, i) => i + 1)
    .filter(p => p === 1 || p === totalPages || Math.abs(p - currentPage) <= 1);
  return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: 48, paddingTop: 32, borderTop: '1px solid rgba(255,255,255,0.06)' }}>
      <p style={{ fontSize: 12, color: '#475569' }}>Page {currentPage} of {totalPages} &mdash; {totalItems} events</p>
      <div style={{ display: 'flex', gap: 4, alignItems: 'center' }}>
        <button onClick={() => onPageChange(currentPage - 1)} disabled={currentPage === 1} style={{
          width: 36, height: 36, borderRadius: 10, border: '1px solid rgba(255,255,255,0.08)',
          background: currentPage === 1 ? 'rgba(255,255,255,0.02)' : 'rgba(255,255,255,0.05)',
          cursor: currentPage === 1 ? 'not-allowed' : 'pointer',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          color: currentPage === 1 ? '#334155' : '#94a3b8',
        }}><ChevronLeft style={{ width: 16, height: 16 }} /></button>
        {pages.map((page, i) => {
          const prev = pages[i - 1];
          return (
            <span key={page} style={{ display: 'flex', alignItems: 'center' }}>
              {prev && page - prev > 1 && <span style={{ width: 32, textAlign: 'center', fontSize: 12, color: '#334155' }}>…</span>}
              <button onClick={() => onPageChange(page)} style={{
                width: 36, height: 36, borderRadius: 10,
                border: page === currentPage ? 'none' : '1px solid rgba(255,255,255,0.08)',
                background: page === currentPage ? 'linear-gradient(135deg,#2563eb,#4f46e5)' : 'rgba(255,255,255,0.04)',
                color: page === currentPage ? 'white' : '#64748b', fontSize: 13, fontWeight: 700, cursor: 'pointer',
                boxShadow: page === currentPage ? '0 4px 12px rgba(37,99,235,0.4)' : 'none',
              }}>{page}</button>
            </span>
          );
        })}
        <button onClick={() => onPageChange(currentPage + 1)} disabled={currentPage === totalPages} style={{
          width: 36, height: 36, borderRadius: 10, border: '1px solid rgba(255,255,255,0.08)',
          background: currentPage === totalPages ? 'rgba(255,255,255,0.02)' : 'rgba(255,255,255,0.05)',
          cursor: currentPage === totalPages ? 'not-allowed' : 'pointer',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          color: currentPage === totalPages ? '#334155' : '#94a3b8',
        }}><ChevronRight style={{ width: 16, height: 16 }} /></button>
      </div>
    </div>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────
export default function LandingPage() {
  const [searchQuery, setSearchQuery] = useState('');
  const [events, setEvents] = useState<Event[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const navigate = useNavigate();

  useEffect(() => { fetchEvents(); }, []);

  const fetchEvents = async () => {
    try {
      setIsLoading(true); setError(null);
      const result = await getAllEvents({ limit: 1000, status: 'PUBLISHED' });
      setEvents(result.events || []);
    } catch { setError('Failed to load events. Please try again.'); setEvents([]); }
    finally { setIsLoading(false); }
  };

  const filteredEvents = useMemo(() =>
    events.filter(e =>
      e.nom?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      formatLocation(e.location).toLowerCase().includes(searchQuery.toLowerCase())
    ), [events, searchQuery]);

  const totalPages = Math.ceil(filteredEvents.length / ITEMS_PER_PAGE);
  const currentEvents = filteredEvents.slice((currentPage - 1) * ITEMS_PER_PAGE, currentPage * ITEMS_PER_PAGE);
  useEffect(() => setCurrentPage(1), [searchQuery]);

  return (
    <div style={{ minHeight: '100vh', background: 'white' }}>
      {/* Keyframe styles */}
      <style>{`
        @keyframes ping {
          0%, 100% { transform: scale(1); opacity: 0.7; }
          50% { transform: scale(2.5); opacity: 0; }
        }
        @keyframes pulse {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.45; }
        }
        @keyframes bounce {
          0%, 100% { transform: translateY(0); }
          50% { transform: translateY(6px); }
        }
        @keyframes heroSpin {
          from { transform: rotate(0deg); }
          to   { transform: rotate(360deg); }
        }
        @keyframes heroSpinR {
          from { transform: translate(-50%,-50%) rotate(0deg); }
          to   { transform: translate(-50%,-50%) rotate(-360deg); }
        }
        @keyframes corePulse {
          0%,100% { box-shadow: 0 0 0 8px rgba(8,145,178,0.12), 0 0 0 20px rgba(8,145,178,0.06), 0 0 80px rgba(8,145,178,0.4); }
          50%     { box-shadow: 0 0 0 14px rgba(8,145,178,0.18), 0 0 0 32px rgba(8,145,178,0.08), 0 0 120px rgba(8,145,178,0.55); }
        }
        @keyframes ecgDash {
          0%   { stroke-dashoffset: 300; }
          100% { stroke-dashoffset: -300; }
        }
        .hero-visual-wrap { display:flex; }
        @media (max-width: 900px) {
          .hero-visual-wrap { display: none !important; }
        }
        ::placeholder { color: #475569 !important; }
      `}</style>

      <Header />
      <HeroSection searchQuery={searchQuery} onSearchChange={setSearchQuery} />
      <FeaturesSection />

      {/* Events Section */}
      <section id="events" style={{ padding: '96px 0', position: 'relative', overflow: 'hidden', background: 'linear-gradient(180deg, #0f172a 0%, #020617 100%)' }}>
        <div style={{ maxWidth: 1200, margin: '0 auto', padding: '0 24px' }}>
          <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', marginBottom: 48, flexWrap: 'wrap', gap: 20 }}>
            <div>
              <div style={{
                display: 'inline-flex', alignItems: 'center', gap: 8,
                background: 'rgba(59,130,246,0.12)', border: '1px solid rgba(59,130,246,0.25)',
                borderRadius: 999, padding: '5px 14px', marginBottom: 16,
              }}>
                <Calendar style={{ width: 13, height: 13, color: '#60a5fa' }} />
                <span style={{ fontSize: 10, fontWeight: 700, color: '#93c5fd', letterSpacing: '0.15em', textTransform: 'uppercase' }}>Upcoming Events</span>
              </div>
              <h2 style={{ fontSize: 32, fontWeight: 900, color: 'white', letterSpacing: '-0.02em' }}>Open for Registration</h2>
              <p style={{ fontSize: 14, color: 'rgba(148,163,184,0.7)', marginTop: 8 }}>
                {isLoading ? 'Loading events...' : `${filteredEvents.length} event${filteredEvents.length !== 1 ? 's' : ''} available`}
              </p>
            </div>
            <div style={{ position: 'relative', width: 260 }}>
              <Search style={{ position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)', width: 16, height: 16, color: '#475569' }} />
              <input
                placeholder="Filter events..."
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                style={{
                  width: '100%', height: 42, paddingLeft: 40, paddingRight: 14,
                  border: '1px solid rgba(255,255,255,0.1)', borderRadius: 12, outline: 'none',
                  fontSize: 13, color: 'white', background: 'rgba(255,255,255,0.05)',
                  boxSizing: 'border-box', backdropFilter: 'blur(10px)',
                }}
              />
            </div>
          </div>

          {/* Loading */}
          {isLoading && (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(320px,1fr))', gap: 20 }}>
              {Array.from({ length: 6 }).map((_, i) => (
                <div key={i} style={{ background: 'white', borderRadius: 20, overflow: 'hidden', border: '1px solid #e2e8f0' }}>
                  <Skeleton className="h-48 w-full rounded-none" />
                  <div style={{ padding: 24, display: 'flex', flexDirection: 'column', gap: 12 }}>
                    <Skeleton className="h-4 w-3/4" />
                    <Skeleton className="h-8 w-full" />
                    <Skeleton className="h-8 w-full" />
                    <Skeleton className="h-10 w-full mt-2" />
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Error */}
          {error && !isLoading && (
            <div style={{ textAlign: 'center', padding: '80px 24px', border: '1px dashed rgba(239,68,68,0.3)', borderRadius: 20, background: 'rgba(239,68,68,0.05)' }}>
              <p style={{ fontSize: 14, fontWeight: 600, color: '#f87171', marginBottom: 12 }}>{error}</p>
              <button onClick={fetchEvents} style={{ padding: '8px 20px', borderRadius: 10, border: '1px solid rgba(239,68,68,0.3)', background: 'rgba(239,68,68,0.1)', color: '#f87171', fontSize: 13, fontWeight: 600, cursor: 'pointer' }}>
                Try Again
              </button>
            </div>
          )}

          {/* Grid */}
          {!isLoading && !error && currentEvents.length > 0 && (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(320px,1fr))', gap: 20 }}>
              {currentEvents.map((event, i) => (
                <EventCard key={event.id} event={event} index={(currentPage - 1) * ITEMS_PER_PAGE + i} onRegister={id => navigate(`/event/register/${id}`)} />
              ))}
            </div>
          )}

          {/* Empty */}
          {!isLoading && !error && currentEvents.length === 0 && (
            <div style={{ textAlign: 'center', padding: '80px 24px', border: '1px dashed rgba(255,255,255,0.1)', borderRadius: 20, background: 'rgba(255,255,255,0.02)' }}>
              <div style={{ width: 56, height: 56, borderRadius: 16, background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.08)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 16px' }}>
                <Search style={{ width: 24, height: 24, color: '#475569' }} />
              </div>
              <p style={{ fontSize: 15, fontWeight: 800, color: 'white', marginBottom: 6 }}>No events found</p>
              <p style={{ fontSize: 13, color: '#475569' }}>Try a different search term</p>
            </div>
          )}

          {!isLoading && !error && (
            <PaginationControls currentPage={currentPage} totalPages={totalPages} totalItems={filteredEvents.length} onPageChange={setCurrentPage} />
          )}
        </div>
      </section>

      {/* CTA */}
      <section style={{ padding: '80px 24px', background: 'linear-gradient(135deg,#020617 0%,#0c1445 40%,#1e1b4b 70%,#0f172a 100%)', position: 'relative', overflow: 'hidden' }}>
        <div style={{ position: 'absolute', top: -100, left: '25%', width: 400, height: 400, background: 'rgba(59,130,246,0.08)', borderRadius: '50%', filter: 'blur(80px)' }} />
        <div style={{ position: 'absolute', bottom: -80, right: '20%', width: 350, height: 350, background: 'rgba(99,102,241,0.08)', borderRadius: '50%', filter: 'blur(80px)' }} />
        <div style={{ position: 'relative', maxWidth: 640, margin: '0 auto', textAlign: 'center' }}>
          <div style={{ width: 64, height: 64, borderRadius: 20, background: 'rgba(59,130,246,0.15)', border: '1px solid rgba(59,130,246,0.25)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 24px' }}>
            <Stethoscope style={{ width: 28, height: 28, color: '#60a5fa' }} />
          </div>
          <h2 style={{ fontSize: 'clamp(24px,4vw,40px)', fontWeight: 900, color: 'white', letterSpacing: '-0.02em', marginBottom: 16 }}>
            Ready to join your next congress?
          </h2>
          <p style={{ fontSize: 15, color: '#64748b', maxWidth: 420, margin: '0 auto 32px', lineHeight: 1.7 }}>
            Create your account, register for events, and let AI handle the verification.
          </p>
          <div style={{ display: 'flex', gap: 12, justifyContent: 'center', flexWrap: 'wrap' }}>
            <button onClick={() => navigate('/register')} style={{
              height: 46, padding: '0 28px', borderRadius: 12, border: 'none', cursor: 'pointer',
              background: 'linear-gradient(135deg,#2563eb,#4f46e5)', color: 'white',
              fontSize: 14, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 8,
              boxShadow: '0 6px 24px rgba(37,99,235,0.4)',
            }}>
              Create Free Account <ArrowRight style={{ width: 16, height: 16 }} />
            </button>
            <button onClick={() => navigate('/login')} style={{
              height: 46, padding: '0 28px', borderRadius: 12, cursor: 'pointer',
              background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.12)',
              color: '#94a3b8', fontSize: 14, fontWeight: 600,
            }}>
              Sign In to Dashboard
            </button>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer style={{ background: '#020617', padding: '36px 24px' }}>
        <div style={{ maxWidth: 1200, margin: '0 auto', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 20 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <div style={{ width: 36, height: 36, borderRadius: 10, background: 'linear-gradient(135deg,#2563eb,#4f46e5)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Stethoscope style={{ width: 16, height: 16, color: 'white' }} />
            </div>
            <div>
              <span style={{ fontSize: 14, fontWeight: 800, color: 'white' }}>HeadsApp</span>
              <span style={{ fontSize: 11, color: '#334155', marginLeft: 8 }}>Medical Events Platform</span>
            </div>
          </div>
          <div style={{ display: 'flex', gap: 24 }}>
            {['Events', 'Features', 'Sign In'].map(item => (
              <a key={item} href="#" style={{ fontSize: 12, color: '#334155', textDecoration: 'none', fontWeight: 500, transition: 'color 0.2s' }}
                onMouseEnter={e => (e.currentTarget.style.color = '#94a3b8')}
                onMouseLeave={e => (e.currentTarget.style.color = '#334155')}>
                {item}
              </a>
            ))}
          </div>
          <p style={{ fontSize: 11, color: '#1e293b' }}>© 2025 HeadsApp. All rights reserved.</p>
        </div>
      </footer>
    </div>
  );
}
