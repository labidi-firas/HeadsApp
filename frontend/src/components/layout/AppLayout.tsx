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
  /** Override the auto-selected icon */
  icon?: ReactNode;
  /** Extra content rendered on the right side of the hero */
  heroRight?: ReactNode;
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

export function AppLayout({ children, title, subtitle, icon, heroRight }: AppLayoutProps) {
  const { user } = useAuth();
  const pageIcon = icon ?? PAGE_ICONS[title] ?? <LayoutDashboard className="w-5 h-5" />;

  return (
    <div className="min-h-screen flex w-full bg-background">
      <AppSidebar />
      <div className="flex-1 flex flex-col min-w-0">
        <TopBar title={title} subtitle={subtitle} />
        <main className="flex-1 overflow-auto bg-muted/30">
          {/* Hero Banner — shown on every page */}
          <div className="relative overflow-hidden bg-gradient-to-br from-primary via-primary/90 to-indigo-600 text-white shadow-md">
            {/* Decorative blobs */}
            <div className="absolute -top-10 -right-10 w-52 h-52 rounded-full bg-white/10 blur-2xl pointer-events-none" />
            <div className="absolute -bottom-12 -left-8 w-60 h-60 rounded-full bg-white/5 blur-3xl pointer-events-none" />
            <div className="absolute top-3 right-28 w-16 h-16 rounded-full bg-white/10 pointer-events-none" />

            <div className="relative px-8 py-6 flex items-center justify-between gap-6">
              <div className="flex items-center gap-4">
                {/* Icon bubble */}
                <div className="flex-shrink-0 flex items-center justify-center w-12 h-12 rounded-2xl bg-white/20 backdrop-blur-sm shadow-inner">
                  {pageIcon}
                </div>
                <div>
                  <p className="text-xs font-semibold text-white/60 uppercase tracking-widest mb-0.5">
                    Welcome back, <span className="text-white/90">{user?.prenom ?? 'User'}</span>
                  </p>
                  <h1 className="text-xl font-bold text-white leading-tight">{title}</h1>
                  {subtitle && (
                    <p className="text-sm text-white/65 mt-0.5 leading-snug">{subtitle}</p>
                  )}
                </div>
              </div>

              {/* Optional right side slot */}
              {heroRight && (
                <div className="hidden sm:flex flex-col items-end gap-2 shrink-0">
                  {heroRight}
                </div>
              )}
            </div>
          </div>

          {/* Page content */}
          <div className="p-6">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}

