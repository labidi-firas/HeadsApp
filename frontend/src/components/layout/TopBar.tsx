import { Bell, Search, Check, X, Loader2, Calendar, User } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useNavigate, useSearchParams, useLocation } from 'react-router-dom';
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
  const bellBadgeClass = isLaboratoryRole ? 'bg-red-500 text-white' : 'bg-violet-500 text-white';

  /* Role-specific CTA button */
  const ctaConfig = (() => {
    if (user?.role === 'LABORATORY') return { label: '+ Declare Participant', path: '/declare', color: '#0d9488' };
    if (user?.role === 'ADMIN') return { label: '+ New Event', path: '/admin/events', color: '#4f46e5' };
    return null;
  })();

  return (
    <header
      className='h-16 px-6 flex items-center justify-between sticky top-0 z-20'
      style={{
        background: 'white',
        borderBottom: '1px solid #f1f5f9',
        boxShadow: '0 1px 8px rgba(0,0,0,0.06)',
      }}
    >
      {/* Left: title + subtitle */}
      <div className="flex flex-col justify-center min-w-0">
        <h1 className='text-[17px] font-bold truncate' style={{ color: '#0f172a', lineHeight: 1.2 }}>{title}</h1>
        {subtitle && <p className='text-xs truncate' style={{ color: '#6b7280', marginTop: 1 }}>{subtitle}</p>}
      </div>

      <div className="flex items-center gap-3">
        {/* Search */}
        <div style={{ position: 'relative' }}>
          <Search style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', width: 15, height: 15, color: '#9ca3af' }} />
          <Input
            placeholder="Search..."
            className='focus-visible:ring-1 focus-visible:ring-slate-300'
            style={{
              width: 220, height: 38, paddingLeft: 36, paddingRight: 60,
              background: '#f9fafb', border: '1px solid #e5e7eb',
              color: '#0f172a', fontSize: 13, borderRadius: 10,
            }}
            value={searchValue}
            onChange={e => handleSearch(e.target.value)}
          />
          <span style={{
            position: 'absolute', right: 10, top: '50%', transform: 'translateY(-50%)',
            fontSize: 10, fontWeight: 700, color: '#9ca3af',
            background: '#f1f5f9', border: '1px solid #e5e7eb',
            borderRadius: 5, padding: '2px 6px', letterSpacing: '0.03em',
            pointerEvents: 'none',
          }}>⌘K</span>
        </div>

        {/* Bell */}
        <Popover open={open} onOpenChange={setOpen}>
          <PopoverTrigger asChild>
            <button
              style={{
                position: 'relative', width: 38, height: 38, borderRadius: 10,
                border: '1px solid #e5e7eb', background: '#f9fafb',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                cursor: 'pointer', color: '#374151',
              }}
            >
              <Bell style={{ width: 17, height: 17 }} />
              {unreadCount > 0 && (
                <span className={`absolute -top-1 -right-1 flex h-5 min-w-5 items-center justify-center rounded-full px-1 text-[10px] font-bold ${bellBadgeClass}`}>
                  {unreadCount > 99 ? '99+' : unreadCount}
                </span>
              )}
            </button>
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

        {/* CTA button */}
        {ctaConfig && (
          <button
            onClick={() => navigate(ctaConfig.path)}
            style={{
              height: 38, padding: '0 18px', borderRadius: 10, border: 'none', cursor: 'pointer',
              background: ctaConfig.color, color: 'white',
              fontSize: 13, fontWeight: 700,
              display: 'flex', alignItems: 'center', gap: 6,
              boxShadow: `0 4px 14px ${ctaConfig.color}55`,
              whiteSpace: 'nowrap', flexShrink: 0,
            }}
          >
            {ctaConfig.label}
          </button>
        )}
      </div>
    </header>
  );
}
