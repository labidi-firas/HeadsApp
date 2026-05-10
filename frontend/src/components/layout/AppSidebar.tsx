import { useLocation, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Calendar,
  FileText,
  Users,
  Shield,
  Brain,
  AlertTriangle,
  LogOut,
  ListChecks,
  UserCheck,
  User,
  UserPlus,
  FlaskConical,
  UsersRound,
} from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';

interface NavItem {
  icon: React.ElementType;
  label: string;
  path: string;
  roles: string[];
}

const navItems: NavItem[] = [
  { icon: LayoutDashboard, label: 'Dashboard',             path: '/dashboard',                roles: ['LABORATORY'] },
  { icon: Calendar,        label: 'Events',                path: '/laboratory/events',         roles: ['LABORATORY'] },
  { icon: UserPlus,        label: 'Sponsorship Requests',  path: '/sponsorship-requests',      roles: ['LABORATORY'] },
  { icon: FileText,        label: 'Sponsorships',          path: '/sponsorships',              roles: ['LABORATORY'] },
  { icon: UsersRound,      label: 'My Team',               path: '/laboratory/team',           roles: ['LABORATORY'] },
  { icon: User,            label: 'Profile',               path: '/laboratory/profile',        roles: ['LABORATORY'] },
  { icon: Calendar,        label: 'Events',                path: '/participant/events',        roles: ['PARTICIPANT'] },
  { icon: ListChecks,      label: 'My Registrations',      path: '/participant/registrations', roles: ['PARTICIPANT'] },
  { icon: User,            label: 'Profile',               path: '/participant/profile',       roles: ['PARTICIPANT'] },
  { icon: LayoutDashboard, label: 'Dashboard',             path: '/admin/dashboard',           roles: ['ADMIN'] },
  { icon: Calendar,        label: 'Events',                path: '/admin/events',              roles: ['ADMIN'] },
  { icon: UserCheck,       label: 'Official Participants', path: '/admin/participants',        roles: ['ADMIN'] },
  { icon: AlertTriangle,   label: 'Conflicts',             path: '/admin/conflicts',           roles: ['ADMIN'] },
  { icon: Users,           label: 'Users',                 path: '/admin/users',               roles: ['ADMIN'] },
  { icon: Brain,           label: 'AI Configuration',      path: '/admin/ai-config',           roles: ['ADMIN'] },
];

/* Dark sidebar icons (default variant) */
const DARK_ICON_MAP: Record<string, { bg: string; color: string }> = {
  'Dashboard':              { bg: 'rgba(96,165,250,0.18)',  color: '#93c5fd' },
  'Events':                 { bg: 'rgba(34,211,238,0.18)',  color: '#67e8f9' },
  'Sponsorship Requests':   { bg: 'rgba(167,139,250,0.18)', color: '#c4b5fd' },
  'Sponsorships':           { bg: 'rgba(52,211,153,0.18)',  color: '#6ee7b7' },
  'My Team':                { bg: 'rgba(52,211,153,0.18)',  color: '#6ee7b7' },
  'Profile':                { bg: 'rgba(251,191,36,0.18)',  color: '#fcd34d' },
  'My Registrations':       { bg: 'rgba(129,140,248,0.18)', color: '#a5b4fc' },
  'Official Participants':  { bg: 'rgba(52,211,153,0.18)',  color: '#6ee7b7' },
  'Conflicts':              { bg: 'rgba(248,113,113,0.18)', color: '#fca5a5' },
  'Users':                  { bg: 'rgba(96,165,250,0.18)',  color: '#93c5fd' },
  'AI Configuration':       { bg: 'rgba(192,132,252,0.18)', color: '#e879f9' },
};

/* Light sidebar icons (laboratory-dashboard variant) */
const LIGHT_ICON_MAP: Record<string, { bg: string; color: string; activeBg: string; activeColor: string; glow: string }> = {
  'Dashboard':              { bg: '#e0f2fe', color: '#0369a1', activeBg: '#bae6fd', activeColor: '#0c4a6e', glow: 'rgba(3,105,161,0.2)' },
  'Events':                 { bg: '#ccfbf1', color: '#0f766e', activeBg: '#99f6e4', activeColor: '#134e4a', glow: 'rgba(15,118,110,0.2)' },
  'Sponsorship Requests':   { bg: '#ede9fe', color: '#6d28d9', activeBg: '#ddd6fe', activeColor: '#4c1d95', glow: 'rgba(109,40,217,0.2)' },
  'Sponsorships':           { bg: '#d1fae5', color: '#047857', activeBg: '#a7f3d0', activeColor: '#064e3b', glow: 'rgba(4,120,87,0.2)'  },
  'My Team':                { bg: '#d1fae5', color: '#047857', activeBg: '#a7f3d0', activeColor: '#064e3b', glow: 'rgba(4,120,87,0.2)'  },
  'Profile':                { bg: '#fef3c7', color: '#b45309', activeBg: '#fde68a', activeColor: '#78350f', glow: 'rgba(180,83,9,0.2)'  },
  'My Registrations':       { bg: '#e0e7ff', color: '#4338ca', activeBg: '#c7d2fe', activeColor: '#312e81', glow: 'rgba(67,56,202,0.2)' },
  'Official Participants':  { bg: '#d1fae5', color: '#047857', activeBg: '#a7f3d0', activeColor: '#064e3b', glow: 'rgba(4,120,87,0.2)'  },
  'Conflicts':              { bg: '#fee2e2', color: '#b91c1c', activeBg: '#fecaca', activeColor: '#7f1d1d', glow: 'rgba(185,28,28,0.2)'  },
  'Users':                  { bg: '#dbeafe', color: '#1d4ed8', activeBg: '#bfdbfe', activeColor: '#1e3a8a', glow: 'rgba(29,78,216,0.2)'  },
  'AI Configuration':       { bg: '#fae8ff', color: '#9333ea', activeBg: '#f3e8ff', activeColor: '#6b21a8', glow: 'rgba(147,51,234,0.2)' },
};
const DEFAULT_DARK_ICON  = { bg: 'rgba(255,255,255,0.12)', color: 'rgba(255,255,255,0.7)' };
const DEFAULT_LIGHT_ICON = { bg: '#f1f5f9', color: '#475569', activeBg: '#e2e8f0', activeColor: '#1e293b', glow: 'rgba(71,85,105,0.15)' };

interface AppSidebarProps {
  variant?: 'default' | 'laboratory-dashboard' | 'participant-dashboard';
}

export function AppSidebar({ variant = 'default' }: AppSidebarProps) {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const isLab = variant === 'laboratory-dashboard' || variant === 'participant-dashboard';
  const roleLabel = variant === 'participant-dashboard' ? 'Participant' : 'Laboratory';

  const filteredItems = navItems.filter(item => {
    if (!user || !item.roles.includes(user.role)) return false;
    // "My Team" is only visible to delegués, not supervisors
    if (item.label === 'My Team' && (user as any).labRole === 'SUPERVISEUR') return false;
    return true;
  });
  const handleLogout = () => { logout(); navigate('/'); };
  const goToProfile = () => {
    if (user?.role === 'PARTICIPANT') navigate('/participant/profile');
    else if (user?.role === 'LABORATORY') navigate('/laboratory/profile');
    else if (user?.role === 'ADMIN') navigate('/admin/profile');
  };

  /* ─────────────────────────────────────────────────────── LAB VIVID VARIANT */
  if (isLab) {
    return (
      <aside style={{
        width: '272px', minHeight: '100vh', flexShrink: 0,
        background: 'linear-gradient(160deg, #0ea5e9 0%, #0284c7 38%, #0369a1 72%, #075985 100%)',
        borderRight: 'none',
        boxShadow: '6px 0 26px rgba(14,165,233,0.22)',
        display: 'flex', flexDirection: 'column',
        position: 'relative', overflow: 'hidden',
      }}>
        {/* Vivid blobs */}
        <div style={{ position: 'absolute', top: '-50px', right: '-40px', width: '220px', height: '220px', background: 'radial-gradient(circle, rgba(255,255,255,0.10) 0%, transparent 65%)', pointerEvents: 'none' }} />
        <div style={{ position: 'absolute', bottom: '60px', left: '-40px', width: '240px', height: '240px', background: 'radial-gradient(circle, rgba(255,255,255,0.06) 0%, transparent 65%)', pointerEvents: 'none' }} />
        <div style={{ position: 'absolute', top: '45%', right: '-20px', width: '150px', height: '150px', background: 'radial-gradient(circle, rgba(125,211,252,0.22) 0%, transparent 70%)', pointerEvents: 'none' }} />
        {/* Subtle grid pattern */}
        <div style={{ position: 'absolute', inset: 0, opacity: 0.04, backgroundImage: 'repeating-linear-gradient(0deg, white 0px, transparent 1px, transparent 32px, white 32px), repeating-linear-gradient(90deg, white 0px, transparent 1px, transparent 32px, white 32px)', pointerEvents: 'none' }} />

        {/* Logo */}
        <div style={{ padding: '20px 16px 14px 20px', position: 'relative', zIndex: 10 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', background: 'rgba(255,255,255,0.14)', border: '1px solid rgba(255,255,255,0.18)', borderRadius: '16px', padding: '10px 14px' }}>
            <div style={{ width: '40px', height: '40px', flexShrink: 0, borderRadius: '12px', background: 'white', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 4px 14px rgba(0,0,0,0.2)' }}>
              <FlaskConical style={{ width: '20px', height: '20px', color: '#0284c7' }} />
            </div>
            <div>
              <h1 style={{ fontWeight: 700, fontSize: '15px', color: 'white', letterSpacing: '-0.3px', margin: 0 }}>HeadsApp</h1>
              <p style={{ fontSize: '10px', color: 'rgba(191,219,254,0.95)', textTransform: 'uppercase', letterSpacing: '2px', margin: '1px 0 0' }}>{roleLabel}</p>
            </div>
          </div>
        </div>

        {/* Divider */}
        <div style={{ height: '1px', margin: '0 16px', background: 'rgba(255,255,255,0.15)' }} />

        {/* User card */}
        {user && (
          <div style={{ padding: '12px 12px 8px', position: 'relative', zIndex: 10 }}>
            <button
              onClick={goToProfile}
              style={{ width: '100%', display: 'flex', alignItems: 'center', gap: '10px', padding: '10px 12px', borderRadius: '14px', background: 'rgba(255,255,255,0.12)', border: '1px solid rgba(255,255,255,0.18)', cursor: 'pointer', transition: 'all 0.2s ease', textAlign: 'left' }}
              onMouseEnter={e => { (e.currentTarget as HTMLButtonElement).style.background = 'rgba(255,255,255,0.22)'; }}
              onMouseLeave={e => { (e.currentTarget as HTMLButtonElement).style.background = 'rgba(255,255,255,0.12)'; }}
            >
              <div style={{ width: '36px', height: '36px', borderRadius: '50%', background: 'white', padding: '2px', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, boxShadow: '0 2px 8px rgba(0,0,0,0.25)', overflow: 'hidden' }}>
                {user.image
                  ? <img src={user.image} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: '50%' }} />
                  : <div style={{ width: '100%', height: '100%', borderRadius: '50%', background: 'linear-gradient(135deg, #0ea5e9, #0284c7)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'white', fontWeight: 700, fontSize: '12px' }}>{user.prenom?.[0]}{user.nom?.[0]}</div>
                }
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <p style={{ fontWeight: 600, fontSize: '13px', color: 'white', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', margin: 0 }}>{user.prenom} {user.nom}</p>
                  <p style={{ fontSize: '11px', color: 'rgba(191,219,254,0.9)', margin: 0 }}>{roleLabel}</p>
              </div>
                <div style={{ width: '7px', height: '7px', borderRadius: '50%', background: '#93c5fd', boxShadow: '0 0 8px rgba(147,197,253,0.8)', flexShrink: 0 }} />
            </button>
          </div>
        )}

        {/* Divider */}
        <div style={{ height: '1px', margin: '4px 16px 10px', background: 'rgba(255,255,255,0.12)' }} />
        <p style={{ fontSize: '10px', fontWeight: 700, color: 'rgba(191,219,254,0.8)', textTransform: 'uppercase', letterSpacing: '1.5px', margin: '0 0 6px 22px', position: 'relative', zIndex: 10 }}>Navigation</p>

        {/* Nav items */}
        <nav style={{ flex: 1, padding: '0 10px 12px', position: 'relative', zIndex: 10, overflowY: 'auto' }}>
          <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: '3px' }}>
            {filteredItems.map((item) => {
              const isActive = location.pathname === item.path;
              return (
                <li key={item.path}>
                  <button
                    onClick={() => navigate(item.path)}
                    style={{
                      width: '100%', display: 'flex', alignItems: 'center', gap: '10px',
                      padding: '9px 10px', borderRadius: '12px',
                      border: isActive ? '1px solid rgba(255,255,255,0.3)' : '1px solid transparent',
                      cursor: 'pointer', transition: 'all 0.18s ease', textAlign: 'left',
                      background: isActive ? 'rgba(255,255,255,0.2)' : 'transparent',
                      boxShadow: isActive ? '0 2px 16px rgba(0,0,0,0.15)' : 'none',
                      color: 'white',
                      fontWeight: isActive ? 700 : 500, fontSize: '13.5px',
                    }}
                    onMouseEnter={e => { if (!isActive) { (e.currentTarget as HTMLButtonElement).style.background = 'rgba(255,255,255,0.12)'; } }}
                    onMouseLeave={e => { if (!isActive) { (e.currentTarget as HTMLButtonElement).style.background = 'transparent'; } }}
                  >
                    <div style={{
                      width: '32px', height: '32px', borderRadius: '10px',
                      background: isActive ? 'rgba(255,255,255,0.95)' : 'rgba(255,255,255,0.15)',
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      flexShrink: 0, transition: 'all 0.18s ease',
                    }}>
                      <item.icon style={{ width: '15px', height: '15px', color: isActive ? '#0891b2' : 'rgba(255,255,255,0.9)' }} />
                    </div>
                    <span style={{ flex: 1, opacity: isActive ? 1 : 0.88 }}>{item.label}</span>
                    {isActive && <div style={{ width: '6px', height: '6px', borderRadius: '50%', background: '#a7f3d0', boxShadow: '0 0 8px rgba(167,243,208,0.9)', flexShrink: 0 }} />}
                  </button>
                </li>
              );
            })}
          </ul>
        </nav>

        {/* Divider */}
        <div style={{ height: '1px', margin: '0 16px', background: 'rgba(255,255,255,0.12)' }} />

        {/* Logout */}
        <div style={{ padding: '10px 10px 16px', position: 'relative', zIndex: 10 }}>
          <button
            onClick={handleLogout}
            style={{ width: '100%', display: 'flex', alignItems: 'center', gap: '10px', padding: '9px 12px', borderRadius: '12px', background: 'rgba(255,255,255,0.1)', border: '1px solid rgba(255,255,255,0.15)', color: 'rgba(254,202,202,0.95)', fontWeight: 500, fontSize: '13.5px', cursor: 'pointer', transition: 'all 0.18s ease', textAlign: 'left' }}
            onMouseEnter={e => { (e.currentTarget as HTMLButtonElement).style.background = 'rgba(239,68,68,0.25)'; (e.currentTarget as HTMLButtonElement).style.borderColor = 'rgba(254,202,202,0.4)'; }}
            onMouseLeave={e => { (e.currentTarget as HTMLButtonElement).style.background = 'rgba(255,255,255,0.1)'; (e.currentTarget as HTMLButtonElement).style.borderColor = 'rgba(255,255,255,0.15)'; }}
          >
            <div style={{ width: '32px', height: '32px', borderRadius: '10px', background: 'rgba(239,68,68,0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
              <LogOut style={{ width: '15px', height: '15px', color: 'rgba(254,202,202,0.95)' }} />
            </div>
            Logout
          </button>
        </div>
      </aside>
    );
  }

  /* ─────────────────────────────────────────────────── DEFAULT DARK VARIANT */
  return (
    <aside style={{
      width: '272px', minHeight: '100vh', flexShrink: 0,
      background: 'linear-gradient(170deg, #0f172a 0%, #1d4ed8 42%, #0284c7 76%, #0369a1 100%)',
      borderRight: '1px solid rgba(255,255,255,0.08)',
      boxShadow: '4px 0 32px rgba(15,23,42,0.5)',
      display: 'flex', flexDirection: 'column',
      position: 'relative', overflow: 'hidden',
    }}>
      <div style={{ position: 'absolute', left: 0, top: 0, bottom: 0, width: '3px', background: 'linear-gradient(180deg, #38bdf8 0%, #22d3ee 50%, #10b981 100%)', zIndex: 20 }} />
      <div style={{ position: 'absolute', top: '-40px', right: '-30px', width: '200px', height: '200px', background: 'radial-gradient(circle, rgba(99,102,241,0.25) 0%, transparent 70%)', pointerEvents: 'none' }} />
      <div style={{ position: 'absolute', bottom: '80px', left: '-30px', width: '220px', height: '220px', background: 'radial-gradient(circle, rgba(14,165,233,0.2) 0%, transparent 70%)', pointerEvents: 'none' }} />
      <div style={{ position: 'absolute', top: '40%', right: '-20px', width: '140px', height: '140px', background: 'radial-gradient(circle, rgba(16,185,129,0.15) 0%, transparent 70%)', pointerEvents: 'none' }} />

      <div style={{ padding: '20px 16px 14px 20px', position: 'relative', zIndex: 10 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', background: 'rgba(255,255,255,0.1)', border: '1px solid rgba(255,255,255,0.15)', borderRadius: '16px', padding: '10px 14px', backdropFilter: 'blur(10px)', boxShadow: '0 2px 16px rgba(0,0,0,0.2)' }}>
          <div style={{ width: '40px', height: '40px', flexShrink: 0, borderRadius: '12px', background: 'linear-gradient(135deg, #38bdf8 0%, #818cf8 100%)', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 4px 14px rgba(56,189,248,0.5)' }}>
            <Shield style={{ width: '20px', height: '20px', color: 'white' }} />
          </div>
          <div>
            <h1 style={{ fontWeight: 700, fontSize: '15px', color: 'white', letterSpacing: '-0.3px', margin: 0 }}>HeadsApp</h1>
            <p style={{ fontSize: '10px', color: 'rgba(186,230,253,0.8)', textTransform: 'uppercase', letterSpacing: '2px', margin: '1px 0 0' }}>Medical Platform</p>
          </div>
        </div>
      </div>

      <div style={{ height: '1px', margin: '0 16px', background: 'rgba(255,255,255,0.12)' }} />

      {user && (
        <div style={{ padding: '12px 12px 8px', position: 'relative', zIndex: 10 }}>
          <button onClick={goToProfile} style={{ width: '100%', display: 'flex', alignItems: 'center', gap: '10px', padding: '10px 12px', borderRadius: '14px', background: 'rgba(255,255,255,0.1)', border: '1px solid rgba(255,255,255,0.12)', backdropFilter: 'blur(10px)', cursor: 'pointer', transition: 'all 0.2s ease', textAlign: 'left' }}
            onMouseEnter={e => { (e.currentTarget as HTMLButtonElement).style.background = 'rgba(255,255,255,0.18)'; }}
            onMouseLeave={e => { (e.currentTarget as HTMLButtonElement).style.background = 'rgba(255,255,255,0.1)'; }}
          >
            <div style={{ width: '36px', height: '36px', borderRadius: '50%', background: 'linear-gradient(135deg, #38bdf8, #818cf8)', padding: '2px', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, boxShadow: '0 2px 8px rgba(56,189,248,0.4)', overflow: 'hidden' }}>
              {user.image
                ? <img src={user.image} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: '50%' }} />
                : <div style={{ width: '100%', height: '100%', borderRadius: '50%', background: 'linear-gradient(135deg, #0c4a6e, #1e1b4b)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#7dd3fc', fontWeight: 700, fontSize: '12px' }}>{user.prenom?.[0]}{user.nom?.[0]}</div>
              }
            </div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <p style={{ fontWeight: 600, fontSize: '13px', color: 'white', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', margin: 0 }}>{user.prenom} {user.nom}</p>
              <p style={{ fontSize: '11px', color: 'rgba(186,230,253,0.7)', margin: 0 }}>{user.role === 'LABORATORY' ? 'Laboratory' : user.role === 'PARTICIPANT' ? 'Participant' : 'Administrator'}</p>
            </div>
            <div style={{ width: '7px', height: '7px', borderRadius: '50%', background: '#10b981', boxShadow: '0 0 7px rgba(16,185,129,0.7)', flexShrink: 0 }} />
          </button>
        </div>
      )}

      <div style={{ height: '1px', margin: '4px 16px 10px', background: 'rgba(255,255,255,0.1)' }} />
      <p style={{ fontSize: '10px', fontWeight: 700, color: 'rgba(186,230,253,0.5)', textTransform: 'uppercase', letterSpacing: '1.5px', margin: '0 0 6px 22px', position: 'relative', zIndex: 10 }}>Navigation</p>

      <nav style={{ flex: 1, padding: '0 10px 12px', position: 'relative', zIndex: 10, overflowY: 'auto' }}>
        <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: '3px' }}>
          {filteredItems.map((item) => {
            const isActive = location.pathname === item.path;
            const ic = DARK_ICON_MAP[item.label] || DEFAULT_DARK_ICON;
            return (
              <li key={item.path}>
                <button onClick={() => navigate(item.path)}
                  style={{ width: '100%', display: 'flex', alignItems: 'center', gap: '10px', padding: '9px 10px', borderRadius: '12px', border: isActive ? '1px solid rgba(255,255,255,0.2)' : '1px solid transparent', cursor: 'pointer', transition: 'all 0.18s ease', background: isActive ? 'rgba(255,255,255,0.18)' : 'transparent', backdropFilter: isActive ? 'blur(10px)' : 'none', boxShadow: isActive ? '0 2px 16px rgba(0,0,0,0.2)' : 'none', color: isActive ? 'white' : 'rgba(186,230,253,0.75)', fontWeight: isActive ? 600 : 500, fontSize: '13.5px', textAlign: 'left' }}
                  onMouseEnter={e => { if (!isActive) { (e.currentTarget as HTMLButtonElement).style.background = 'rgba(255,255,255,0.1)'; (e.currentTarget as HTMLButtonElement).style.color = 'white'; } }}
                  onMouseLeave={e => { if (!isActive) { (e.currentTarget as HTMLButtonElement).style.background = 'transparent'; (e.currentTarget as HTMLButtonElement).style.color = 'rgba(186,230,253,0.75)'; } }}
                >
                  <div style={{ width: '32px', height: '32px', borderRadius: '10px', background: ic.bg, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, transition: 'all 0.18s ease', border: '1px solid rgba(255,255,255,0.1)' }}>
                    <item.icon style={{ width: '15px', height: '15px', color: ic.color }} />
                  </div>
                  <span style={{ flex: 1 }}>{item.label}</span>
                  {isActive && <div style={{ width: '6px', height: '6px', borderRadius: '50%', background: '#38bdf8', boxShadow: '0 0 8px rgba(56,189,248,0.8)', flexShrink: 0 }} />}
                </button>
              </li>
            );
          })}
        </ul>
      </nav>

      <div style={{ height: '1px', margin: '0 16px', background: 'rgba(255,255,255,0.1)' }} />
      <div style={{ padding: '10px 10px 16px', position: 'relative', zIndex: 10 }}>
        <button onClick={handleLogout} style={{ width: '100%', display: 'flex', alignItems: 'center', gap: '10px', padding: '9px 12px', borderRadius: '12px', background: 'rgba(255,255,255,0.07)', border: '1px solid rgba(255,255,255,0.1)', color: 'rgba(252,165,165,0.9)', fontWeight: 500, fontSize: '13.5px', cursor: 'pointer', transition: 'all 0.18s ease', textAlign: 'left' }}
          onMouseEnter={e => { (e.currentTarget as HTMLButtonElement).style.background = 'rgba(239,68,68,0.2)'; (e.currentTarget as HTMLButtonElement).style.borderColor = 'rgba(239,68,68,0.3)'; }}
          onMouseLeave={e => { (e.currentTarget as HTMLButtonElement).style.background = 'rgba(255,255,255,0.07)'; (e.currentTarget as HTMLButtonElement).style.borderColor = 'rgba(255,255,255,0.1)'; }}
        >
          <div style={{ width: '32px', height: '32px', borderRadius: '10px', background: 'rgba(248,113,113,0.18)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, border: '1px solid rgba(255,255,255,0.08)' }}>
            <LogOut style={{ width: '15px', height: '15px', color: '#fca5a5' }} />
          </div>
          Logout
        </button>
      </div>
    </aside>
  );
}
