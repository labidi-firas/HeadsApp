import { useLocation, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard, Calendar, FileText, Users, Shield, Brain,
  AlertTriangle, LogOut, ListChecks, UserCheck, User,
  UserPlus, FlaskConical, UsersRound, Sparkles, Upload,
  QrCode, Award, ClipboardList,
} from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useEffect, useState } from 'react';
import { getPendingSponsorships } from '@/lib/api/sponsorships';

interface NavItem {
  icon: React.ElementType;
  label: string;
  path: string;
  roles: string[];
  badgeKey?: string;
}

const navItems: NavItem[] = [
  { icon: LayoutDashboard, label: 'Dashboard',             path: '/dashboard',                roles: ['LABORATORY'] },
  { icon: Calendar,        label: 'Events',                path: '/laboratory/events',         roles: ['LABORATORY'] },
  { icon: UserPlus,        label: 'Sponsorship Requests',  path: '/sponsorship-requests',      roles: ['LABORATORY'], badgeKey: 'sponsorshipRequests' },
  { icon: FileText,        label: 'Sponsorships',          path: '/sponsorships',              roles: ['LABORATORY'] },
  { icon: Upload,          label: 'Import',                path: '/import',                    roles: ['LABORATORY'] },
  { icon: UsersRound,      label: 'My Team',               path: '/laboratory/team',           roles: ['LABORATORY'] },
  { icon: User,            label: 'Profile',               path: '/laboratory/profile',        roles: ['LABORATORY'] },
  { icon: Calendar,        label: 'Events',                path: '/participant/events',        roles: ['PARTICIPANT'] },
  { icon: ListChecks,      label: 'My Registrations',      path: '/participant/registrations', roles: ['PARTICIPANT'] },
  { icon: Award,           label: 'My Certificates',       path: '/participant/certificates',  roles: ['PARTICIPANT'] },
  { icon: User,            label: 'Profile',               path: '/participant/profile',       roles: ['PARTICIPANT'] },
  { icon: LayoutDashboard, label: 'Dashboard',             path: '/admin/dashboard',           roles: ['ADMIN'] },
  { icon: Calendar,        label: 'Events',                path: '/admin/events',              roles: ['ADMIN'] },
  { icon: UserCheck,       label: 'Participants',          path: '/admin/participants',        roles: ['ADMIN'] },
  { icon: AlertTriangle,   label: 'AI Conflicts',          path: '/admin/conflicts',           roles: ['ADMIN'], badgeKey: 'conflicts' },
  { icon: Users,           label: 'Users',                 path: '/admin/users',               roles: ['ADMIN'] },
  { icon: Brain,           label: 'AI Configuration',      path: '/admin/ai-config',           roles: ['ADMIN'] },
  { icon: QrCode,          label: 'QR Check-In',           path: '/admin/check-in',            roles: ['ADMIN'] },
  { icon: ClipboardList,   label: 'Official Attendees',    path: '/admin/official-attendees',  roles: ['ADMIN'] },
  { icon: Award,           label: 'Certificates',          path: '/admin/certificates',        roles: ['ADMIN'] },
];

const ROLE_CONFIG: Record<string, {
  label: string;
  accent: string;
  accentDim: string;
  accentBorder: string;
  avatarGrad: string;
  aiGrad: string;
  LogoIcon: React.ElementType;
}> = {
  LABORATORY: {
    label: 'LABORATORY',
    accent: '#14b8a6',
    accentDim: 'rgba(20,184,166,0.12)',
    accentBorder: 'rgba(20,184,166,0.3)',
    avatarGrad: 'linear-gradient(135deg, #0d9488, #0891b2)',
    aiGrad: 'linear-gradient(135deg, #0d9488 0%, #0891b2 100%)',
    LogoIcon: FlaskConical,
  },
  ADMIN: {
    label: 'ADMINISTRATOR',
    accent: '#6366f1',
    accentDim: 'rgba(99,102,241,0.12)',
    accentBorder: 'rgba(99,102,241,0.3)',
    avatarGrad: 'linear-gradient(135deg, #4f46e5, #3b82f6)',
    aiGrad: 'linear-gradient(135deg, #4f46e5 0%, #3b82f6 100%)',
    LogoIcon: Shield,
  },
  PARTICIPANT: {
    label: 'PARTICIPANT',
    accent: '#a855f7',
    accentDim: 'rgba(168,85,247,0.12)',
    accentBorder: 'rgba(168,85,247,0.3)',
    avatarGrad: 'linear-gradient(135deg, #7c3aed, #a855f7)',
    aiGrad: 'linear-gradient(135deg, #7c3aed 0%, #a855f7 100%)',
    LogoIcon: User,
  },
};

interface AppSidebarProps {
  variant?: 'default' | 'laboratory-dashboard' | 'participant-dashboard';
}

export function AppSidebar({ variant: _variant }: AppSidebarProps) {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const [badges, setBadges] = useState<Record<string, number>>({});

  const role = user?.role ?? 'LABORATORY';
  const cfg = ROLE_CONFIG[role] ?? ROLE_CONFIG.LABORATORY;
  const { accent, accentDim, accentBorder, avatarGrad, aiGrad, LogoIcon } = cfg;

  /* Fetch badge counts */
  useEffect(() => {
    if (!user) return;
    if (user.role === 'LABORATORY' && user.laboratoireId) {
      getPendingSponsorships(user.laboratoireId)
        .then(data => setBadges(prev => ({ ...prev, sponsorshipRequests: data?.length ?? 0 })))
        .catch(() => {});
    }
  }, [user?.laboratoireId, user?.role]);

  const filteredItems = navItems.filter(item => {
    if (!user || !item.roles.includes(user.role)) return false;
    if (item.label === 'My Team' && (user as any).labRole === 'SUPERVISEUR') return false;
    return true;
  });

  const handleLogout = () => { logout(); navigate('/'); };
  const goToProfile = () => {
    if (user?.role === 'PARTICIPANT') navigate('/participant/profile');
    else if (user?.role === 'LABORATORY') navigate('/laboratory/profile');
  };

  const initials = `${user?.prenom?.[0] ?? ''}${user?.nom?.[0] ?? ''}`.toUpperCase();
  const displayName = user?.laboratoire?.nomLaboratoire || `${user?.prenom ?? ''} ${user?.nom ?? ''}`.trim();
  const displayEmail = user?.email ?? '';

  return (
    <aside style={{
      width: 264, minHeight: '100vh', flexShrink: 0,
      background: '#111827',
      borderRight: '1px solid rgba(255,255,255,0.06)',
      display: 'flex', flexDirection: 'column',
      position: 'relative', overflow: 'hidden',
    }}>
      {/* Subtle accent glow */}
      <div style={{ position: 'absolute', top: -60, left: -40, width: 200, height: 200, background: `radial-gradient(circle, ${accent}18, transparent 70%)`, pointerEvents: 'none' }} />
      <div style={{ position: 'absolute', bottom: 100, right: -40, width: 180, height: 180, background: `radial-gradient(circle, ${accent}10, transparent 70%)`, pointerEvents: 'none' }} />

      {/* ── Logo ── */}
      <div style={{ padding: '20px 16px 16px', position: 'relative', zIndex: 1 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <div style={{
            width: 40, height: 40, borderRadius: 12, flexShrink: 0,
            background: aiGrad,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            boxShadow: `0 4px 14px ${accent}44`,
          }}>
            <LogoIcon style={{ width: 19, height: 19, color: 'white' }} />
          </div>
          <div>
            <div style={{ fontSize: 16, fontWeight: 800, color: 'white', letterSpacing: '-0.02em', lineHeight: 1 }}>HeadsApp</div>
            <div style={{ fontSize: 9, fontWeight: 700, color: accent, letterSpacing: '0.15em', textTransform: 'uppercase', marginTop: 2 }}>
              {cfg.label}
            </div>
          </div>
        </div>
      </div>

      {/* ── User card ── */}
      {user && (
        <div style={{ padding: '0 12px 14px', position: 'relative', zIndex: 1 }}>
          <button
            onClick={goToProfile}
            style={{
              width: '100%', display: 'flex', alignItems: 'center', gap: 10,
              padding: '10px 12px', borderRadius: 12,
              background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.08)',
              cursor: 'pointer', textAlign: 'left', transition: 'background 0.15s',
            }}
            onMouseEnter={e => (e.currentTarget.style.background = 'rgba(255,255,255,0.09)')}
            onMouseLeave={e => (e.currentTarget.style.background = 'rgba(255,255,255,0.05)')}
          >
            {/* Avatar */}
            <div style={{
              width: 36, height: 36, borderRadius: '50%', flexShrink: 0,
              background: avatarGrad,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: 13, fontWeight: 800, color: 'white',
              boxShadow: `0 2px 10px ${accent}40`,
            }}>
              {user.image
                ? <img src={user.image} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: '50%' }} />
                : initials
              }
            </div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontSize: 13, fontWeight: 700, color: 'white', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {displayName}
              </div>
              <div style={{ fontSize: 11, color: '#6b7280', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {displayEmail}
              </div>
            </div>
            {/* Online dot */}
            <div style={{ width: 8, height: 8, borderRadius: '50%', background: '#10b981', boxShadow: '0 0 8px rgba(16,185,129,0.7)', flexShrink: 0 }} />
          </button>
        </div>
      )}

      {/* Separator */}
      <div style={{ height: 1, margin: '0 16px 12px', background: 'rgba(255,255,255,0.06)' }} />

      {/* MENU label */}
      <div style={{ fontSize: 10, fontWeight: 700, color: '#374151', letterSpacing: '0.12em', textTransform: 'uppercase', padding: '0 20px 8px', position: 'relative', zIndex: 1 }}>
        Menu
      </div>

      {/* ── Nav items ── */}
      <nav style={{ flex: 1, padding: '0 10px', overflowY: 'auto', position: 'relative', zIndex: 1 }}>
        <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: 2 }}>
          {filteredItems.map(item => {
            const isActive = location.pathname === item.path;
            const badgeNum = item.badgeKey ? (badges[item.badgeKey] ?? 0) : 0;
            return (
              <li key={item.path}>
                <button
                  onClick={() => navigate(item.path)}
                  style={{
                    width: '100%', display: 'flex', alignItems: 'center', gap: 10,
                    padding: '9px 10px', borderRadius: 10,
                    background: isActive ? accentDim : 'transparent',
                    border: isActive ? `1px solid ${accentBorder}` : '1px solid transparent',
                    cursor: 'pointer', textAlign: 'left', transition: 'all 0.15s ease',
                    color: isActive ? 'white' : '#9ca3af',
                    fontWeight: isActive ? 700 : 500, fontSize: 13.5,
                    position: 'relative',
                  }}
                  onMouseEnter={e => {
                    if (!isActive) {
                      (e.currentTarget as HTMLElement).style.background = 'rgba(255,255,255,0.05)';
                      (e.currentTarget as HTMLElement).style.color = '#e5e7eb';
                    }
                  }}
                  onMouseLeave={e => {
                    if (!isActive) {
                      (e.currentTarget as HTMLElement).style.background = 'transparent';
                      (e.currentTarget as HTMLElement).style.color = '#9ca3af';
                    }
                  }}
                >
                  {/* Left accent bar */}
                  {isActive && (
                    <div style={{
                      position: 'absolute', left: 0, top: '50%', transform: 'translateY(-50%)',
                      width: 3, height: 18, borderRadius: 99, background: accent,
                    }} />
                  )}

                  {/* Icon */}
                  <div style={{
                    width: 30, height: 30, borderRadius: 8, flexShrink: 0,
                    background: isActive ? accent : 'rgba(255,255,255,0.07)',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    transition: 'background 0.15s',
                  }}>
                    <item.icon style={{ width: 14, height: 14, color: isActive ? 'white' : '#6b7280' }} />
                  </div>

                  <span style={{ flex: 1 }}>{item.label}</span>

                  {/* Badge */}
                  {badgeNum > 0 && (
                    <span style={{
                      minWidth: 20, height: 20, borderRadius: 99, padding: '0 6px',
                      background: accent, color: 'white',
                      fontSize: 10, fontWeight: 700,
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      flexShrink: 0,
                    }}>
                      {badgeNum}
                    </span>
                  )}

                  {/* Active dot */}
                  {isActive && !badgeNum && (
                    <div style={{ width: 6, height: 6, borderRadius: '50%', background: accent, boxShadow: `0 0 8px ${accent}`, flexShrink: 0 }} />
                  )}
                </button>
              </li>
            );
          })}
        </ul>
      </nav>

      {/* Separator */}
      <div style={{ height: 1, margin: '10px 16px', background: 'rgba(255,255,255,0.06)' }} />

      {/* ── AI Insights card ── */}
      <div style={{ padding: '0 12px 12px', position: 'relative', zIndex: 1 }}>
        <div style={{
          borderRadius: 14, padding: '14px 16px',
          background: aiGrad,
          position: 'relative', overflow: 'hidden',
          boxShadow: `0 4px 20px ${accent}33`,
        }}>
          <div style={{ position: 'absolute', top: -20, right: -20, width: 80, height: 80, background: 'rgba(255,255,255,0.1)', borderRadius: '50%' }} />
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
            <Sparkles style={{ width: 15, height: 15, color: 'rgba(255,255,255,0.9)' }} />
            <span style={{ fontSize: 13, fontWeight: 700, color: 'white' }}>AI Insights</span>
          </div>
          <p style={{ fontSize: 11, color: 'rgba(255,255,255,0.75)', lineHeight: 1.5, margin: 0 }}>
            97% match accuracy this month
          </p>
        </div>
      </div>

      {/* ── Logout ── */}
      <div style={{ padding: '0 10px 16px', position: 'relative', zIndex: 1 }}>
        <button
          onClick={handleLogout}
          style={{
            width: '100%', display: 'flex', alignItems: 'center', gap: 10,
            padding: '9px 10px', borderRadius: 10,
            background: 'transparent', border: '1px solid transparent',
            cursor: 'pointer', textAlign: 'left', transition: 'all 0.15s ease',
            color: '#6b7280', fontSize: 13.5, fontWeight: 500,
          }}
          onMouseEnter={e => {
            (e.currentTarget as HTMLElement).style.background = 'rgba(239,68,68,0.1)';
            (e.currentTarget as HTMLElement).style.color = '#f87171';
            (e.currentTarget as HTMLElement).style.borderColor = 'rgba(239,68,68,0.2)';
          }}
          onMouseLeave={e => {
            (e.currentTarget as HTMLElement).style.background = 'transparent';
            (e.currentTarget as HTMLElement).style.color = '#6b7280';
            (e.currentTarget as HTMLElement).style.borderColor = 'transparent';
          }}
        >
          <div style={{ width: 30, height: 30, borderRadius: 8, background: 'rgba(239,68,68,0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
            <LogOut style={{ width: 14, height: 14, color: '#f87171' }} />
          </div>
          Logout
        </button>
      </div>
    </aside>
  );
}
