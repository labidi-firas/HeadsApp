import { useLocation, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Calendar,
  FileText,
  Upload,
  Users,
  Settings,
  Shield,
  Brain,
  AlertTriangle,
  LogOut,
  Building2,
  ListChecks,
  UserCheck,
  User,
  UserPlus,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';

interface NavItem {
  icon: React.ElementType;
  label: string;
  path: string;
  roles: string[];
}

const navItems: NavItem[] = [
  // Laboratory items
  { icon: LayoutDashboard, label: 'Dashboard', path: '/dashboard', roles: ['LABORATORY'] },
  { icon: Calendar, label: 'Events', path: '/laboratory/events', roles: ['LABORATORY'] },
  { icon: UserPlus, label: 'Sponsorship Requests', path: '/sponsorship-requests', roles: ['LABORATORY'] },
  { icon: FileText, label: 'Sponsorships', path: '/sponsorships', roles: ['LABORATORY'] },
  { icon: Upload, label: 'Import', path: '/import', roles: ['LABORATORY'] },
  { icon: User, label: 'Profile', path: '/laboratory/profile', roles: ['LABORATORY'] },
  
  // Participant items
  { icon: Calendar, label: 'Events', path: '/participant/events', roles: ['PARTICIPANT'] },
  { icon: ListChecks, label: 'My Registrations', path: '/participant/registrations', roles: ['PARTICIPANT'] },
  { icon: User, label: 'Profile', path: '/participant/profile', roles: ['PARTICIPANT'] },
  
  // Admin items
  { icon: LayoutDashboard, label: 'Dashboard', path: '/admin/dashboard', roles: ['ADMIN'] },
  { icon: Calendar, label: 'Events', path: '/admin/events', roles: ['ADMIN'] },
  { icon: UserCheck, label: 'Official Participants', path: '/admin/participants', roles: ['ADMIN'] },
  { icon: AlertTriangle, label: 'Conflicts', path: '/admin/conflicts', roles: ['ADMIN'] },
  { icon: Users, label: 'Users', path: '/admin/users', roles: ['ADMIN'] },
  { icon: Brain, label: 'AI Configuration', path: '/admin/ai-config', roles: ['ADMIN'] },
];

export function AppSidebar() {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, logout } = useAuth();

  const filteredItems = navItems.filter(item => 
    user && item.roles.includes(user.role)
  );

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  return (
    <aside className="w-64 min-h-screen bg-sidebar text-sidebar-foreground flex flex-col">
      {/* Logo */}
      <div className="p-6">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-primary flex items-center justify-center">
            <Shield className="w-6 h-6 text-primary-foreground" />
          </div>
          <div>
            <h1 className="font-semibold text-sm">VerifLab</h1>
            <p className="text-xs text-sidebar-foreground/70">Verification System</p>
          </div>
        </div>
      </div>

      <Separator className="bg-sidebar-border" />

      {/* User info */}
      {user && (
        <div className="px-4 py-4">
          <button
            onClick={() => {
              // Navigate to profile based on role
              if (user.role === 'PARTICIPANT') {
                navigate('/participant/profile');
              } else if (user.role === 'LABORATORY') {
                navigate('/laboratory/profile');
              } else if (user.role === 'ADMIN') {
                navigate('/admin/profile');
              }
            }}
            className="w-full flex items-center gap-3 px-2 py-2 rounded-lg hover:bg-sidebar-accent transition-colors cursor-pointer"
          >
            <div className="w-9 h-9 rounded-full bg-sidebar-accent flex items-center justify-center overflow-hidden shrink-0">
              {user.image ? (
                <img src={user.image} alt="Profile" className="w-full h-full object-cover" />
              ) : (
                <span className="text-sm font-medium">
                  {user.prenom?.[0]}{user.nom?.[0]}
                </span>
              )}
            </div>
            <div className="flex-1 min-w-0 text-left">
              <p className="text-sm font-medium truncate">{user.prenom} {user.nom}</p>
              <p className="text-xs text-sidebar-foreground/70 truncate">
                {user.role === 'LABORATORY' && 'Laboratory'}
                {user.role === 'PARTICIPANT' && 'Participant'}
                {user.role === 'ADMIN' && 'Administrator'}
              </p>
            </div>
          </button>
        </div>
      )}

      <Separator className="bg-sidebar-border" />

      {/* Navigation */}
      <nav className="flex-1 px-3 py-4">
        <ul className="space-y-1">
          {filteredItems.map((item) => {
            const isActive = location.pathname === item.path;
            return (
              <li key={item.path}>
                <button
                  onClick={() => navigate(item.path)}
                  className={cn(
                    'w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-colors',
                    isActive
                      ? 'bg-sidebar-primary text-sidebar-primary-foreground'
                      : 'text-sidebar-foreground/80 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground'
                  )}
                >
                  <item.icon className="w-5 h-5" />
                  {item.label}
                </button>
              </li>
            );
          })}
        </ul>
      </nav>

      {/* Logout */}
      <div className="p-4">
        <Button
          variant="ghost"
          className="w-full justify-start gap-3 text-sidebar-foreground/70 hover:text-sidebar-foreground hover:bg-sidebar-accent"
          onClick={handleLogout}
        >
          <LogOut className="w-5 h-5" />
          Logout
        </Button>
      </div>
    </aside>
  );
}
