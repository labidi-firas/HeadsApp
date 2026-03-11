import { Bell, Search, HelpCircle, Check, X, Loader2, Calendar, User } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { useEffect, useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useNavigate } from 'react-router-dom';
import {
  getPendingSponsorships,
  approveSponorship,
  rejectSponorship,
  type SponsorshipRequest,
} from '@/lib/api/sponsorships';

interface TopBarProps {
  title: string;
  subtitle?: string;
}

export function TopBar({ title, subtitle }: TopBarProps) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [requests, setRequests] = useState<SponsorshipRequest[]>([]);
  const [loading, setLoading] = useState(false);
  const [actionLoading, setActionLoading] = useState<string | null>(null);

  const loadPending = async () => {
    if (!user?.laboratoireId) return;
    setLoading(true);
    try {
      const data = await getPendingSponsorships(user.laboratoireId);
      setRequests(data || []);
    } catch {
      setRequests([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadPending();
  }, [user?.laboratoireId]);

  const handleApprove = async (id: string) => {
    setActionLoading(id + '_approve');
    try {
      await approveSponorship(id);
      setRequests(prev => prev.filter(r => r.id !== id));
    } finally {
      setActionLoading(null);
    }
  };

  const handleReject = async (id: string) => {
    setActionLoading(id + '_reject');
    try {
      await rejectSponorship(id);
      setRequests(prev => prev.filter(r => r.id !== id));
    } finally {
      setActionLoading(null);
    }
  };

  const pendingCount = requests.length;

  return (
    <header className="h-16 border-b bg-card px-6 flex items-center justify-between">
      <div>
        <h1 className="text-xl font-semibold text-foreground">{title}</h1>
        {subtitle && (
          <p className="text-sm text-muted-foreground">{subtitle}</p>
        )}
      </div>

      <div className="flex items-center gap-4">
        <div className="relative w-64">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input placeholder="Search..." className="pl-9 bg-background" />
        </div>

        <Popover open={open} onOpenChange={setOpen}>
          <PopoverTrigger asChild>
            <Button variant="ghost" size="icon" className="relative">
              <Bell className="w-5 h-5" />
              {pendingCount > 0 && (
                <span className="absolute -top-1 -right-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-destructive px-1 text-[10px] font-bold text-white">
                  {pendingCount > 99 ? '99+' : pendingCount}
                </span>
              )}
            </Button>
          </PopoverTrigger>
          <PopoverContent align="end" className="w-[420px] p-0 shadow-xl">
            {/* Header */}
            <div className="flex items-center justify-between px-4 py-3 border-b">
              <div className="flex items-center gap-2">
                <Bell className="w-4 h-4 text-primary" />
                <span className="font-semibold text-sm">Pending Requests</span>
              </div>
              {pendingCount > 0 && (
                <Badge variant="destructive" className="text-xs">
                  {pendingCount}
                </Badge>
              )}
            </div>

            {/* Body */}
            <div className="max-h-[420px] overflow-y-auto divide-y">
              {loading ? (
                <div className="flex items-center justify-center py-10">
                  <Loader2 className="w-5 h-5 animate-spin text-muted-foreground" />
                </div>
              ) : requests.length === 0 ? (
                <div className="py-10 text-center text-sm text-muted-foreground">
                  No pending requests
                </div>
              ) : (
                requests.map(req => (
                  <div key={req.id} className="px-4 py-3 hover:bg-muted/40 transition-colors">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        {/* Name */}
                        <div className="flex items-center gap-1.5 mb-0.5">
                          <User className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
                          <span className="font-medium text-sm truncate">
                            {req.prenom} {req.nom}
                          </span>
                        </div>
                        {/* Email */}
                        <p className="text-xs text-muted-foreground truncate pl-5 mb-1">
                          {req.email}
                        </p>
                        {/* Event */}
                        {req.event?.nom && (
                          <div className="flex items-center gap-1.5 mb-1">
                            <Calendar className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
                            <span className="text-xs text-foreground/80 truncate">
                              {req.event.nom}
                            </span>
                          </div>
                        )}
                        {/* Fonction + date */}
                        <div className="flex items-center gap-2 pl-5">
                          <span className="text-xs text-muted-foreground capitalize">{req.fonction}</span>
                          <span className="text-xs text-muted-foreground">·</span>
                          <span className="text-xs text-muted-foreground">
                            {new Date(req.createdAt).toLocaleDateString('fr-FR', {
                              day: 'numeric', month: 'short', year: 'numeric',
                            })}
                          </span>
                        </div>
                      </div>
                      {/* Actions */}
                      <div className="flex flex-col gap-1 shrink-0">
                        <Button
                          size="sm"
                          variant="outline"
                          className="h-7 px-2 text-xs text-green-600 border-green-200 hover:bg-green-50 hover:border-green-400"
                          disabled={!!actionLoading}
                          onClick={() => handleApprove(req.id)}
                        >
                          {actionLoading === req.id + '_approve' ? (
                            <Loader2 className="w-3 h-3 animate-spin" />
                          ) : (
                            <><Check className="w-3 h-3 mr-1" />Approve</>
                          )}
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          className="h-7 px-2 text-xs text-red-600 border-red-200 hover:bg-red-50 hover:border-red-400"
                          disabled={!!actionLoading}
                          onClick={() => handleReject(req.id)}
                        >
                          {actionLoading === req.id + '_reject' ? (
                            <Loader2 className="w-3 h-3 animate-spin" />
                          ) : (
                            <><X className="w-3 h-3 mr-1" />Reject</>
                          )}
                        </Button>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
            {/* Footer */}
            <div className="border-t px-4 py-2.5">
              <Button
                variant="ghost"
                className="w-full h-8 text-xs text-primary hover:text-primary"
                onClick={() => { setOpen(false); navigate('/sponsorship-requests'); }}
              >
                View All Requests
              </Button>
            </div>
          </PopoverContent>
        </Popover>

        <Button variant="ghost" size="icon">
          <HelpCircle className="w-5 h-5" />
        </Button>
      </div>
    </header>
  );
}
