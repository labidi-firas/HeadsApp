import { Bell, Search, HelpCircle, Check, X, Loader2, Calendar, User, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useNavigate, useSearchParams, useLocation } from 'react-router-dom';
import { useTheme } from 'next-themes';
import {
  getPendingSponsorships,
  approveSponorship,
  rejectSponorship,
  type SponsorshipRequest,
} from '@/lib/api/sponsorships';
import { getMyRegistrations, type EventRegistration } from '@/lib/api/events';
import { toast } from 'sonner';

interface TopBarProps {
  title: string;
  subtitle?: string;
  variant?: 'default' | 'laboratory-dashboard' | 'participant-dashboard';
}

export function TopBar({ title, subtitle, variant = 'default' }: TopBarProps) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const { theme } = useTheme();
  const isDark = theme !== 'light';
  const [searchParams, setSearchParams] = useSearchParams();
  const [searchValue, setSearchValue] = useState(searchParams.get('q') ?? '');
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Sync input with URL when navigating between pages
  useEffect(() => {
    setSearchValue(searchParams.get('q') ?? '');
  }, [location.pathname]);
  const [open, setOpen] = useState(false);
  const [requests, setRequests] = useState<SponsorshipRequest[]>([]);
  const [participantRegistrations, setParticipantRegistrations] = useState<EventRegistration[]>([]);
  const [participantNotifications, setParticipantNotifications] = useState<EventRegistration[]>([]);
  const [loading, setLoading] = useState(false);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [readNotifications, setReadNotifications] = useState<Record<string, true>>({});
  const [dismissedNotifications, setDismissedNotifications] = useState<Record<string, true>>({});
  const shownReminderIdsRef = useRef<Record<string, true>>({});

  const sortRequestsByNewest = (items: SponsorshipRequest[]) => (
    [...items].sort((left, right) => new Date(right.createdAt).getTime() - new Date(left.createdAt).getTime())
  );

  const readStorageKey = useMemo(() => {
    if (!user?.id || !user?.role) return null;
    return `headsapp:notifications:read:${user.role}:${user.id}`;
  }, [user?.id, user?.role]);

  const dismissedStorageKey = useMemo(() => {
    if (!user?.id || !user?.role) return null;
    return `headsapp:notifications:dismissed:${user.role}:${user.id}`;
  }, [user?.id, user?.role]);

  const reminderDismissedStorageKey = useMemo(() => {
    if (!user?.id) return null;
    return `headsapp:reminders:dismissed:${user.id}`;
  }, [user?.id]);

  const reminderSnoozeStorageKey = useMemo(() => {
    if (!user?.id) return null;
    return `headsapp:reminders:snooze:${user.id}`;
  }, [user?.id]);

  const getLabNotificationId = (request: SponsorshipRequest) =>
    `lab:${request.id}:${request.createdAt || ''}`;

  const getParticipantNotificationId = (notification: EventRegistration) =>
    `participant:${notification.id}:${(notification.sponsorshipStatus || '').toLowerCase()}:${notification.sponsorshipDate || notification.updatedAt || notification.createdAt || ''}`;

  const persistReadNotifications = (next: Record<string, true>) => {
    setReadNotifications(next);
    if (!readStorageKey) return;
    localStorage.setItem(readStorageKey, JSON.stringify(next));
  };

  const persistDismissedNotifications = (next: Record<string, true>) => {
    setDismissedNotifications(next);
    if (!dismissedStorageKey) return;
    localStorage.setItem(dismissedStorageKey, JSON.stringify(next));
  };

  const markAllAsRead = () => {
    const ids = user?.role === 'PARTICIPANT'
      ? visibleParticipantNotifications.map(getParticipantNotificationId)
      : visibleRequests.map(getLabNotificationId);

    if (ids.length === 0) return;

    const next = { ...readNotifications };
    ids.forEach((id) => {
      next[id] = true;
    });
    persistReadNotifications(next);
  };

  const deleteAllNotifications = () => {
    const ids = user?.role === 'PARTICIPANT'
      ? participantNotifications.map(getParticipantNotificationId)
      : requests.map(getLabNotificationId);

    if (ids.length === 0) return;

    const next = { ...dismissedNotifications };
    ids.forEach((id) => {
      next[id] = true;
    });
    persistDismissedNotifications(next);
  };

  const handleSearch = (value: string) => {
    setSearchValue(value);
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      setSearchParams(prev => {
        const next = new URLSearchParams(prev);
        if (value.trim()) {
          next.set('q', value.trim());
        } else {
          next.delete('q');
        }
        return next;
      });
    }, 350);
  };

  const loadLabNotifications = async () => {
    if (!user?.laboratoireId) return;
    setLoading(true);
    try {
      const data = await getPendingSponsorships(user.laboratoireId);
      setRequests(sortRequestsByNewest(data || []));
    } catch {
      setRequests([]);
    } finally {
      setLoading(false);
    }
  };

  const loadParticipantNotifications = async () => {
    if (!user?.id) return;
    setLoading(true);
    try {
      const data = await getMyRegistrations(user.id, user.email);
      setParticipantRegistrations(data || []);
      const decisions = (data || [])
        .filter((registration) => ['approved', 'rejected'].includes((registration.sponsorshipStatus || '').toLowerCase()))
        .sort((a, b) => {
          const dateA = new Date(a.sponsorshipDate || a.updatedAt || a.createdAt).getTime();
          const dateB = new Date(b.sponsorshipDate || b.updatedAt || b.createdAt).getTime();
          return dateB - dateA;
        });
      setParticipantNotifications(decisions);
    } catch {
      setParticipantNotifications([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!readStorageKey) {
      setReadNotifications({});
      return;
    }
    try {
      const raw = localStorage.getItem(readStorageKey);
      if (!raw) {
        setReadNotifications({});
        return;
      }
      const parsed = JSON.parse(raw) as Record<string, true>;
      setReadNotifications(parsed || {});
    } catch {
      setReadNotifications({});
    }
  }, [readStorageKey]);

  useEffect(() => {
    if (!dismissedStorageKey) {
      setDismissedNotifications({});
      return;
    }
    try {
      const raw = localStorage.getItem(dismissedStorageKey);
      if (!raw) {
        setDismissedNotifications({});
        return;
      }
      const parsed = JSON.parse(raw) as Record<string, true>;
      setDismissedNotifications(parsed || {});
    } catch {
      setDismissedNotifications({});
    }
  }, [dismissedStorageKey]);

  useEffect(() => {
    if (!user?.role) return;
    if (user.role === 'LABORATORY') {
      loadLabNotifications();
      return;
    }
    if (user.role === 'PARTICIPANT') {
      loadParticipantNotifications();
      return;
    }
    setRequests([]);
    setParticipantRegistrations([]);
    setParticipantNotifications([]);
  }, [user?.id, user?.email, user?.laboratoireId, user?.role]);

  useEffect(() => {
    if (user?.role !== 'PARTICIPANT' || !participantRegistrations.length) return;

    const now = Date.now();
    const today = new Date();
    const tomorrow = new Date(today.getFullYear(), today.getMonth(), today.getDate() + 1);

    const tomorrowStart = new Date(tomorrow.getFullYear(), tomorrow.getMonth(), tomorrow.getDate()).getTime();
    const tomorrowEnd = new Date(tomorrow.getFullYear(), tomorrow.getMonth(), tomorrow.getDate(), 23, 59, 59, 999).getTime();

    const parseStorageMap = (key: string | null) => {
      if (!key) return {} as Record<string, number | true>;
      try {
        const raw = localStorage.getItem(key);
        if (!raw) return {} as Record<string, number | true>;
        return JSON.parse(raw) as Record<string, number | true>;
      } catch {
        return {} as Record<string, number | true>;
      }
    };

    const saveStorageMap = (key: string | null, value: Record<string, number | true>) => {
      if (!key) return;
      localStorage.setItem(key, JSON.stringify(value));
    };

    const normalizeStatus = (status?: string) => {
      const normalized = (status || '').toLowerCase();
      if (normalized === 'approved' || normalized === 'confirmed') return 'confirmed';
      if (normalized === 'pending') return 'pending';
      if (normalized === 'rejected' || normalized === 'cancelled') return 'rejected';
      return 'other';
    };

    const effectiveStatus = (registration: EventRegistration) => {
      const sponsorship = normalizeStatus(registration.sponsorshipStatus);
      if (sponsorship !== 'other') return sponsorship;
      return normalizeStatus(registration.status);
    };

    const dismissedMap = parseStorageMap(reminderDismissedStorageKey) as Record<string, true>;
    const snoozeMap = parseStorageMap(reminderSnoozeStorageKey) as Record<string, number>;

    const upcoming = participantRegistrations
      .filter((registration) => {
        const eventDate = registration.event?.dateDebut ? new Date(registration.event.dateDebut).getTime() : 0;
        if (!eventDate) return false;
        if (eventDate < tomorrowStart || eventDate > tomorrowEnd) return false;
        return effectiveStatus(registration) === 'confirmed';
      })
      .sort((left, right) => new Date(left.event!.dateDebut).getTime() - new Date(right.event!.dateDebut).getTime());

    const target = upcoming.find((registration) => {
      const reminderId = `event:${registration.eventId}:${registration.event?.dateDebut || ''}`;
      const snoozeUntil = Number(snoozeMap[reminderId] || 0);
      if (dismissedMap[reminderId]) return false;
      if (snoozeUntil > now) return false;
      if (shownReminderIdsRef.current[reminderId]) return false;
      return true;
    });

    if (!target) return;

    const reminderId = `event:${target.eventId}:${target.event?.dateDebut || ''}`;
    shownReminderIdsRef.current[reminderId] = true;

    toast.custom((toastHandle) => (
      <div className="w-[360px] rounded-xl border bg-background p-4 shadow-lg animate-in fade-in-50 zoom-in-95 duration-300">
        <div className="flex items-start gap-3">
          <div className="mt-0.5 rounded-full bg-primary/10 p-2 animate-pulse">
            <Calendar className="h-4 w-4 text-primary" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-semibold text-foreground">Reminder: Event Tomorrow</p>
            <p className="mt-1 text-sm text-muted-foreground">
              Don’t forget <span className="font-medium text-foreground">{target.event?.nom || 'your event'}</span> is tomorrow.
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              {target.event?.dateDebut ? new Date(target.event.dateDebut).toLocaleString('fr-FR', {
                weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit',
              }) : ''}
            </p>
            <div className="mt-3 flex items-center gap-2">
              <Button
                size="sm"
                onClick={() => {
                  toast.dismiss(toastHandle);
                  navigate('/participant/registrations');
                }}
              >
                View event
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={() => {
                  const next = { ...snoozeMap, [reminderId]: Date.now() + (3 * 60 * 60 * 1000) };
                  saveStorageMap(reminderSnoozeStorageKey, next);
                  toast.dismiss(toastHandle);
                }}
              >
                Snooze 3h
              </Button>
              <Button
                size="sm"
                variant="ghost"
                onClick={() => {
                  const next: Record<string, true> = { ...dismissedMap, [reminderId]: true };
                  saveStorageMap(reminderDismissedStorageKey, next);
                  toast.dismiss(toastHandle);
                }}
              >
                Done
              </Button>
            </div>
          </div>
        </div>
      </div>
    ), { duration: 12000, position: 'top-right' });
  }, [
    user?.role,
    participantRegistrations,
    reminderDismissedStorageKey,
    reminderSnoozeStorageKey,
    navigate,
  ]);

  useEffect(() => {
    if (!open || !user?.role) return;
    if (user.role === 'LABORATORY') {
      loadLabNotifications();
      return;
    }
    if (user.role === 'PARTICIPANT') {
      loadParticipantNotifications();
    }
  }, [open, user?.id, user?.email, user?.laboratoireId, user?.role]);

  useEffect(() => {
    const handleSponsorshipsUpdated = () => {
      if (!user?.role) return;
      if (user.role === 'LABORATORY') {
        loadLabNotifications();
        return;
      }
      if (user.role === 'PARTICIPANT') {
        loadParticipantNotifications();
      }
    };

    window.addEventListener('headsapp:sponsorships:updated', handleSponsorshipsUpdated);
    return () => {
      window.removeEventListener('headsapp:sponsorships:updated', handleSponsorshipsUpdated);
    };
  }, [user?.id, user?.email, user?.laboratoireId, user?.role]);

  const handleApprove = async (id: string) => {
    setActionLoading(id + '_approve');
    try {
      await approveSponorship(id);
      setRequests(prev => prev.filter(r => r.id !== id));
      window.dispatchEvent(new CustomEvent('headsapp:sponsorships:updated'));
    } finally {
      setActionLoading(null);
    }
  };

  const handleReject = async (id: string) => {
    setActionLoading(id + '_reject');
    try {
      await rejectSponorship(id);
      setRequests(prev => prev.filter(r => r.id !== id));
      window.dispatchEvent(new CustomEvent('headsapp:sponsorships:updated'));
    } finally {
      setActionLoading(null);
    }
  };

  const visibleParticipantNotifications = useMemo(
    () => participantNotifications.filter((notification) => !dismissedNotifications[getParticipantNotificationId(notification)]),
    [participantNotifications, dismissedNotifications],
  );

  const visibleRequests = useMemo(
    () => requests.filter((request) => !dismissedNotifications[getLabNotificationId(request)]),
    [requests, dismissedNotifications],
  );

  const unreadCount = useMemo(() => {
    const ids = user?.role === 'PARTICIPANT'
      ? visibleParticipantNotifications.map(getParticipantNotificationId)
      : visibleRequests.map(getLabNotificationId);
    return ids.filter((id) => !readNotifications[id]).length;
  }, [user?.role, visibleParticipantNotifications, visibleRequests, readNotifications]);

  const notificationCount = user?.role === 'PARTICIPANT'
    ? visibleParticipantNotifications.length
    : visibleRequests.length;

  const isLaboratoryRole = user?.role === 'LABORATORY';
  const bellBadgeClass = isLaboratoryRole ? 'bg-destructive text-white' : 'bg-primary text-primary-foreground';
  const isLabDashboard = variant === 'laboratory-dashboard' || variant === 'participant-dashboard';

  /* ── Lab dashboard: vivid teal header ── */
  const headerBackground = isLabDashboard
    ? 'linear-gradient(135deg, #0891b2 0%, #0e7490 60%, #047857 100%)'
    : 'rgba(255,255,255,0.97)';

  const headerBorder = isLabDashboard
    ? 'none'
    : '1px solid rgba(14,165,233,0.12)';

  const headerShadow = isLabDashboard
    ? '0 4px 28px rgba(8,145,178,0.5)'
    : '0 1px 20px rgba(14,165,233,0.07)';

  const badgeTileStyle = isLabDashboard
    ? { background: 'rgba(255,255,255,0.18)', color: 'white', border: '1px solid rgba(255,255,255,0.25)' }
    : { background: 'linear-gradient(135deg, #e0f2fe, #dbeafe)', color: '#0ea5e9', border: '1px solid rgba(14,165,233,0.18)' };

  const titleColor = isLabDashboard ? 'white' : '#0f172a';
  const subtitleColor = isLabDashboard ? 'rgba(167,243,208,0.85)' : '#64748b';
  const searchBackground = isLabDashboard ? 'rgba(255,255,255,0.15)' : 'rgba(241,245,249,0.8)';
  const searchBorderColor = isLabDashboard ? 'rgba(255,255,255,0.25)' : 'rgba(14,165,233,0.2)';
  const searchTextColor = isLabDashboard ? 'white' : '#0f172a';
  const iconColor = isLabDashboard ? 'rgba(255,255,255,0.75)' : '#64748b';
  const bellColor = isLabDashboard ? 'white' : '#475569';
  const helpColor = isLabDashboard ? 'rgba(255,255,255,0.7)' : '#64748b';

  return (
    <header
      className='h-16 px-6 flex items-center justify-between sticky top-0 z-20'
      style={{
        background: headerBackground,
        backdropFilter: 'blur(20px)',
        borderBottom: headerBorder,
        boxShadow: headerShadow,
        position: 'sticky',
      }}
    >
      {/* Bottom accent line for lab variant (white shimmer) */}
      {isLabDashboard && (
        <div style={{ position: 'absolute', bottom: 0, left: 0, right: 0, height: '2px', background: 'linear-gradient(90deg, rgba(255,255,255,0.15), rgba(167,243,208,0.5), rgba(255,255,255,0.15))', zIndex: 1 }} />
      )}
      <div className="flex items-center gap-3 min-w-0">
        <div
          className='h-9 w-9 shrink-0 rounded-xl flex items-center justify-center'
          style={badgeTileStyle}
        >
          <Sparkles className="h-4 w-4" />
        </div>
        <div className="min-w-0">
          <h1 className='text-lg font-semibold truncate' style={{ color: titleColor }}>{title}</h1>
          {subtitle && <p className='text-xs truncate' style={{ color: subtitleColor }}>{subtitle}</p>}
        </div>
      </div>

      <div className="flex items-center gap-4">
        <div className="relative w-64">
          <Search className='absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4' style={{ color: iconColor }} />
          <Input
            placeholder="Search events..."
            className='pl-9 focus-visible:ring-white/40'
            style={{ background: searchBackground, borderColor: searchBorderColor, color: searchTextColor, '--tw-placeholder-color': isLabDashboard ? 'rgba(255,255,255,0.55)' : undefined } as React.CSSProperties}
            value={searchValue}
            onChange={e => handleSearch(e.target.value)}
          />
        </div>

        <Popover open={open} onOpenChange={setOpen}>
          <PopoverTrigger asChild>
            <Button variant="ghost" size="icon" className='relative' style={{ color: bellColor }}>
              <Bell className="w-5 h-5" />
              {unreadCount > 0 && (
                <span className={`absolute -top-1 -right-1 flex h-5 min-w-5 items-center justify-center rounded-full px-1 text-[10px] font-bold ${bellBadgeClass}`}>
                  {unreadCount > 99 ? '99+' : unreadCount}
                </span>
              )}
            </Button>
          </PopoverTrigger>
          <PopoverContent
            align="end"
            className='w-[420px] p-0 shadow-2xl text-slate-900'
            style={{
              background: 'rgba(255,255,255,0.98)',
              border: '1px solid rgba(14,165,233,0.15)',
              boxShadow: '0 8px 40px rgba(14,165,233,0.12), 0 2px 8px rgba(0,0,0,0.08)',
            }}
          >
            {/* Header */}
            <div className='flex items-start justify-between gap-3 px-4 py-3' style={{ borderBottom: '1px solid rgba(14,165,233,0.1)' }}>
              <div className="flex items-start gap-2 min-w-0">
                <Bell className='w-4 h-4' style={{ color: '#0ea5e9' }} />
                <div className="min-w-0">
                  <span className='font-semibold text-sm block truncate' style={{ color: '#0f172a' }}>
                    {user?.role === 'PARTICIPANT' ? 'My Notifications' : 'Pending Requests'}
                  </span>
                  <span className='text-[11px] text-slate-400'>{notificationCount} total</span>
                </div>
              </div>
              {notificationCount > 0 && (
                <div className="flex items-center gap-1.5 shrink-0">
                  {unreadCount > 0 && (
                    <Badge variant={isLaboratoryRole ? 'destructive' : 'default'} className="h-7 rounded-md px-2 text-xs">
                      {unreadCount} new
                    </Badge>
                  )}
                  {unreadCount > 0 && (
                    <Button size="sm" variant="ghost" className='h-7 min-w-[96px] px-2 text-xs text-slate-500 hover:text-slate-900 hover:bg-slate-100' onClick={markAllAsRead}>
                      Mark all as read
                    </Button>
                  )}
                  <Button
                    size="sm" variant="ghost"
                    className={`h-7 min-w-[78px] px-2 text-xs ${isLaboratoryRole ? 'text-red-400 hover:text-red-600 hover:bg-red-50' : 'text-slate-500 hover:text-slate-900 hover:bg-slate-100'}`}
                    onClick={deleteAllNotifications}
                  >
                    Delete all
                  </Button>
                </div>
              )}
            </div>

            {/* Body */}
            <div className='max-h-[420px] overflow-y-auto'>
              {loading ? (
                <div className="flex items-center justify-center py-10">
                  <Loader2 className='w-5 h-5 animate-spin text-slate-400' />
                </div>
              ) : user?.role === 'PARTICIPANT' ? (
                visibleParticipantNotifications.length === 0 ? (
                  <div className='py-10 text-center text-sm text-slate-400'>No notifications yet</div>
                ) : (
                  visibleParticipantNotifications.map(notification => {
                    const status = (notification.sponsorshipStatus || '').toLowerCase();
                    const isApproved = status === 'approved';
                    const notificationId = getParticipantNotificationId(notification);
                    const isUnread = !readNotifications[notificationId];
                    return (
                      <div
                        key={notification.id}
                        className='px-4 py-3 transition-colors'
                        style={{
                          background: isUnread ? 'rgba(224,242,254,0.5)' : 'transparent',
                          borderBottom: '1px solid rgba(14,165,233,0.07)',
                        }}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5 mb-0.5">
                              {isUnread && <span className="inline-block w-2 h-2 rounded-full shrink-0" style={{ background: '#0ea5e9' }} />}
                              {isApproved
                                ? <Check className="w-3.5 h-3.5 text-green-500 shrink-0" />
                                : <X className="w-3.5 h-3.5 text-red-500 shrink-0" />
                              }
                              <span className='font-medium text-sm truncate' style={{ color: '#0f172a' }}>
                                {isApproved ? 'Sponsorship accepted' : 'Sponsorship rejected'}
                              </span>
                            </div>
                            {notification.event?.nom && (
                              <div className="flex items-center gap-1.5 mb-1 pl-5">
                                <Calendar className='w-3.5 h-3.5 text-slate-400 shrink-0' />
                                <span className='text-xs truncate' style={{ color: '#475569' }}>{notification.event.nom}</span>
                              </div>
                            )}
                            <p className='text-xs text-slate-400 pl-5'>
                              {new Date(notification.sponsorshipDate || notification.updatedAt || notification.createdAt).toLocaleDateString('fr-FR', {
                                day: 'numeric', month: 'short', year: 'numeric',
                              })}
                            </p>
                          </div>
                          <Badge variant={isApproved ? 'default' : 'destructive'} className="capitalize">
                            {isApproved ? 'Accepted' : 'Rejected'}
                          </Badge>
                        </div>
                      </div>
                    );
                  })
                )
              ) : visibleRequests.length === 0 ? (
                <div className='py-10 text-center text-sm text-slate-400'>No pending requests</div>
              ) : (
                visibleRequests.map(req => {
                  const notificationId = getLabNotificationId(req);
                  const isUnread = !readNotifications[notificationId];
                  return (
                    <button
                      key={req.id}
                      type="button"
                      className='w-full text-left px-4 py-3 transition-colors cursor-pointer hover:bg-slate-50'
                      style={{
                        background: isUnread ? 'rgba(224,242,254,0.5)' : 'transparent',
                        borderBottom: '1px solid rgba(14,165,233,0.07)',
                      }}
                      onClick={() => { setOpen(false); navigate('/sponsorship-requests'); }}
                    >
                      <div className="flex items-center gap-1.5 mb-0.5">
                        {isUnread && <span className="inline-block w-2 h-2 rounded-full shrink-0" style={{ background: '#0ea5e9' }} />}
                        <User className='w-3.5 h-3.5 text-slate-400 shrink-0' />
                        <span className='font-medium text-sm truncate' style={{ color: '#0f172a' }}>{req.prenom} {req.nom}</span>
                      </div>
                      <p className='text-xs text-slate-400 truncate pl-5 mb-1'>{req.email}</p>
                      {req.event?.nom && (
                        <div className="flex items-center gap-1.5 mb-1">
                          <Calendar className='w-3.5 h-3.5 text-slate-400 shrink-0' />
                          <span className='text-xs truncate' style={{ color: '#475569' }}>{req.event.nom}</span>
                        </div>
                      )}
                      {(req as any).requestedAmount != null && (
                        <div className="flex items-center gap-1.5 mb-1 pl-5">
                          <span className="text-xs font-semibold text-purple-600">
                            💰 Montant demandé : {Number((req as any).requestedAmount).toLocaleString('fr-DZ')} DA
                          </span>
                        </div>
                      )}
                      <div className="flex items-center gap-2 pl-5">
                        <span className='text-xs text-slate-400 capitalize'>{req.fonction}</span>
                        <span className='text-xs text-slate-400'>·</span>
                        <span className='text-xs text-slate-400'>
                          {new Date(req.createdAt).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' })}
                        </span>
                      </div>
                      <p className='text-[10px] pl-5 mt-1' style={{ color: 'rgba(14,165,233,0.8)' }}>Click to view details →</p>
                    </button>
                  );
                })
              )}
            </div>
            {/* Footer */}
            <div className='px-4 py-2.5' style={{ borderTop: '1px solid rgba(14,165,233,0.1)' }}>
              <Button
                variant="ghost"
                className='w-full h-8 text-xs hover:bg-sky-50'
                style={{ color: '#0ea5e9' }}
                onClick={() => {
                  setOpen(false);
                  navigate(user?.role === 'PARTICIPANT' ? '/participant/registrations' : '/sponsorship-requests');
                }}
              >
                {user?.role === 'PARTICIPANT' ? 'View My Registrations' : 'View All Requests'}
              </Button>
            </div>
          </PopoverContent>
        </Popover>

        <Button variant="ghost" size="icon" style={{ color: helpColor }}>
          <HelpCircle className="w-5 h-5" />
        </Button>
      </div>
    </header>
  );
}
