import { ReactNode } from 'react';
import { AppSidebar } from './AppSidebar';
import { TopBar } from './TopBar';
import { useAuth } from '@/contexts/AuthContext';
import {
  LayoutDashboard,
  Calendar,
  UserPlus,
  Users,
  Upload,
  User,
  FileText,
} from 'lucide-react';

interface AppLayoutProps {
  children: ReactNode;
  title: string;
  subtitle?: string;
  icon?: ReactNode;
  heroRight?: ReactNode;
  layoutVariant?: 'default' | 'laboratory-dashboard' | 'participant-dashboard';
}

const PAGE_ICONS: Record<string, ReactNode> = {
  'Dashboard':             <LayoutDashboard className="w-5 h-5" />,
  'Events':                <Calendar className="w-5 h-5" />,
  'Sponsorship Requests':  <UserPlus className="w-5 h-5" />,
  'Sponsorships':          <Users className="w-5 h-5" />,
  'Import':                <Upload className="w-5 h-5" />,
  'Profile':               <User className="w-5 h-5" />,
  'Declare':               <FileText className="w-5 h-5" />,
};

export function AppLayout({ children, title, subtitle, icon, heroRight, layoutVariant = 'default' }: AppLayoutProps) {
  const { user } = useAuth();
  const pageIcon = icon ?? PAGE_ICONS[title] ?? <LayoutDashboard className="w-5 h-5" />;
  const isLab = layoutVariant === 'laboratory-dashboard' || layoutVariant === 'participant-dashboard';

  /* ── Laboratory dashboard: white hero banner ── */
  if (isLab) {
    return (
      <div className='min-h-screen flex w-full lab-light' style={{ background: '#f8fbff' }}>
        <AppSidebar variant={layoutVariant} />
        <div className="flex-1 flex flex-col min-w-0">
          <TopBar title={title} subtitle={subtitle} variant={layoutVariant} />
          <main className="flex-1 overflow-auto" style={{ background: 'transparent' }}>

            {/* Hero banner — white */}
            <div className="relative overflow-hidden" style={{
              background: '#ffffff',
              borderBottom: '1px solid #e2e8f0',
              boxShadow: '0 1px 4px rgba(15,23,42,0.04)',
            }}>
              {/* Decorative blobs */}
              <div style={{ position: 'absolute', top: '-30px', right: '-30px', width: '220px', height: '220px', background: 'radial-gradient(circle, rgba(14,165,233,0.08) 0%, transparent 65%)', pointerEvents: 'none' }} />
              <div style={{ position: 'absolute', bottom: '-40px', left: '-20px', width: '200px', height: '200px', background: 'radial-gradient(circle, rgba(59,130,246,0.06) 0%, transparent 65%)', pointerEvents: 'none' }} />
              <div style={{ position: 'absolute', top: '8px', right: '140px', width: '70px', height: '70px', background: 'radial-gradient(circle, rgba(191,219,254,0.32) 0%, transparent 70%)', pointerEvents: 'none' }} />
              {/* Bottom shimmer line */}
              <div style={{ position: 'absolute', bottom: 0, left: 0, right: 0, height: '2px', background: 'linear-gradient(90deg, rgba(14,165,233,0.06), rgba(14,165,233,0.22), rgba(14,165,233,0.06))' }} />

              <div className="relative px-8 py-6 flex items-center justify-between gap-6">
                <div className="flex items-center gap-4">
                  <div style={{
                    flexShrink: 0, width: '52px', height: '52px', borderRadius: '16px',
                    background: 'linear-gradient(135deg, #eff6ff 0%, #dbeafe 100%)',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    border: '1px solid rgba(147,197,253,0.35)',
                    boxShadow: '0 2px 10px rgba(59,130,246,0.08)',
                    color: '#0284c7',
                  }}>
                    {pageIcon}
                  </div>
                  <div>
                    <p style={{ fontSize: '11px', fontWeight: 600, color: '#64748b', textTransform: 'uppercase', letterSpacing: '2px', marginBottom: '2px' }}>
                      Welcome back, <span style={{ color: '#0f172a' }}>{user?.prenom ?? 'User'}</span>
                    </p>
                    <h1 style={{ fontSize: '22px', fontWeight: 700, color: '#0f172a', lineHeight: 1.2, margin: 0 }}>{title}</h1>
                    {subtitle && <p style={{ fontSize: '13px', color: '#475569', marginTop: '3px', lineHeight: 1.4 }}>{subtitle}</p>}
                  </div>
                </div>
                {heroRight && <div className="hidden sm:flex flex-col items-end gap-2 shrink-0">{heroRight}</div>}
              </div>
            </div>

            {/* Page content — white background */}
            <div className="p-6" style={{ background: '#ffffff', minHeight: 'calc(100vh - 180px)' }}>{children}</div>
          </main>
        </div>
      </div>
    );
  }

  /* ── Default dark variant ── */
  return (
    <div className='min-h-screen flex w-full text-slate-900' style={{ background: '#ffffff' }}>
      <AppSidebar variant={layoutVariant} />
      <div className="flex-1 flex flex-col min-w-0">
        <TopBar title={title} subtitle={subtitle} variant={layoutVariant} />
        <main className="flex-1 overflow-auto" style={{ background: 'transparent' }}>
          <div className="relative overflow-hidden" style={{
            background: '#ffffff',
            borderBottom: '1px solid #e2e8f0',
            boxShadow: '0 1px 4px rgba(15,23,42,0.04)',
          }}>
            <div style={{ position: 'absolute', top: '-20px', right: '-20px', width: '200px', height: '200px', background: 'radial-gradient(circle, rgba(14,165,233,0.06) 0%, transparent 70%)', pointerEvents: 'none' }} />
            <div style={{ position: 'absolute', bottom: '-30px', left: '-10px', width: '180px', height: '180px', background: 'radial-gradient(circle, rgba(59,130,246,0.05) 0%, transparent 70%)', pointerEvents: 'none' }} />

            <div className="relative px-8 py-5 flex items-center justify-between gap-6">
              <div className="flex items-center gap-4">
                <div style={{ flexShrink: 0, width: '48px', height: '48px', borderRadius: '16px', background: 'linear-gradient(135deg, #eff6ff 0%, #dbeafe 100%)', display: 'flex', alignItems: 'center', justifyContent: 'center', border: '1px solid rgba(147,197,253,0.35)', boxShadow: '0 2px 10px rgba(59,130,246,0.08)', color: '#0284c7' }}>
                  {pageIcon}
                </div>
                <div>
                  <p style={{ fontSize: '11px', fontWeight: 600, color: '#64748b', textTransform: 'uppercase', letterSpacing: '2px', marginBottom: '2px' }}>
                    Welcome back, <span style={{ color: '#0f172a' }}>{user?.prenom ?? 'User'}</span>
                  </p>
                  <h1 style={{ fontSize: '20px', fontWeight: 700, color: '#0f172a', lineHeight: 1.2, margin: 0 }}>{title}</h1>
                  {subtitle && <p style={{ fontSize: '13px', color: '#475569', marginTop: '2px', lineHeight: 1.4 }}>{subtitle}</p>}
                </div>
              </div>
              {heroRight && <div className="hidden sm:flex flex-col items-end gap-2 shrink-0">{heroRight}</div>}
            </div>
          </div>
          <div className="p-6">{children}</div>
        </main>
      </div>
    </div>
  );
}
