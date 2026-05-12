import { ReactNode } from 'react';
import { AppSidebar } from './AppSidebar';
import { TopBar } from './TopBar';

interface AppLayoutProps {
  children: ReactNode;
  title: string;
  subtitle?: string;
  icon?: ReactNode;
  heroRight?: ReactNode;
  layoutVariant?: 'default' | 'laboratory-dashboard' | 'participant-dashboard';
}

export function AppLayout({ children, title, subtitle, layoutVariant = 'default' }: AppLayoutProps) {
  return (
    <div style={{ minHeight: '100vh', display: 'flex', width: '100%', background: '#f8fafc' }}>
      <AppSidebar variant={layoutVariant} />
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minWidth: 0 }}>
        <TopBar title={title} subtitle={subtitle} variant={layoutVariant} />
        <main style={{ flex: 1, overflow: 'auto', background: '#f8fafc' }}>
          <div style={{ padding: 24, minHeight: 'calc(100vh - 64px)' }}>
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}
