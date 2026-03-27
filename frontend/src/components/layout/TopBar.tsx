import { Bell, Search, HelpCircle, Check, X, Loader2, Calendar, User } from 'lucide-react';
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
}

export function TopBar({ title, subtitle }: TopBarProps) {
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
                  const next = { ...dismissedMap, [reminderId]: true };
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
          <Input
            placeholder="Search events..."
            className="pl-9 bg-background"
            value={searchValue}
            onChange={e => handleSearch(e.target.value)}
          />
        </div>

        <Popover open={open} onOpenChange={setOpen}>
          <PopoverTrigger asChild>
            <Button variant="ghost" size="icon" className="relative">
              <Bell className="w-5 h-5" />
              {unreadCount > 0 && (
                <span className={`absolute -top-1 -right-1 flex h-5 min-w-5 items-center justify-center rounded-full px-1 text-[10px] font-bold ${bellBadgeClass}`}>
                  {unreadCount > 99 ? '99+' : unreadCount}
                </span>
              )}
            </Button>
          </PopoverTrigger>
          <PopoverContent align="end" className="w-[420px] p-0 shadow-xl">
            {/* Header */}
            <div className="flex items-start justify-between gap-3 px-4 py-3 border-b">
              <div className="flex items-start gap-2 min-w-0">
                <Bell className="w-4 h-4 text-primary" />
                <div className="min-w-0">
                  <span className="font-semibold text-sm block truncate">
                    {user?.role === 'PARTICIPANT' ? 'My Notifications' : 'Pending Requests'}
                  </span>
                  <span className="text-[11px] text-muted-foreground">{notificationCount} total</span>
                </div>
              </div>
              {notificationCount > 0 && (
                <div className="flex items-center gap-1.5 shrink-0">
                  {unreadCount > 0 && (
                    <Badge
                      variant={isLaboratoryRole ? 'destructive' : 'default'}
                      className="h-7 rounded-md px-2 text-xs"
                    >
                      {unreadCount} new
                    </Badge>
                  )}
                  {unreadCount > 0 && (
                    <Button
                      size="sm"
                      variant="ghost"
                      className="h-7 min-w-[96px] px-2 text-xs"
                      onClick={markAllAsRead}
                    >
                      Mark all as read
                    </Button>
                  )}
                  <Button
                    size="sm"
                    variant="ghost"
                    className={`h-7 min-w-[78px] px-2 text-xs ${isLaboratoryRole ? 'text-destructive hover:text-destructive' : 'text-muted-foreground hover:text-foreground'}`}
                    onClick={deleteAllNotifications}
                  >
                    Delete all
                  </Button>
                </div>
              )}
            </div>

            {/* Body */}
            <div className="max-h-[420px] overflow-y-auto divide-y">
              {loading ? (
                <div className="flex items-center justify-center py-10">
                  <Loader2 className="w-5 h-5 animate-spin text-muted-foreground" />
                </div>
              ) : user?.role === 'PARTICIPANT' ? (
                visibleParticipantNotifications.length === 0 ? (
                  <div className="py-10 text-center text-sm text-muted-foreground">
                    No notifications yet
                  </div>
                ) : (
                  visibleParticipantNotifications.map(notification => {
                    const status = (notification.sponsorshipStatus || '').toLowerCase();
                    const isApproved = status === 'approved';
                    const notificationId = getParticipantNotificationId(notification);
                    const isUnread = !readNotifications[notificationId];
                    return (
                      <div key={notification.id} className={`px-4 py-3 hover:bg-muted/40 transition-colors ${isUnread ? 'bg-primary/5' : ''}`}>
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5 mb-0.5">
                              {isUnread && <span className="inline-block w-2 h-2 rounded-full bg-primary" />}
                              {isApproved ? (
                                <Check className="w-3.5 h-3.5 text-green-600 shrink-0" />
                              ) : (
                                <X className="w-3.5 h-3.5 text-red-600 shrink-0" />
                              )}
                              <span className="font-medium text-sm truncate">
                                {isApproved ? 'Sponsorship accepted' : 'Sponsorship rejected'}
                              </span>
                            </div>
                            {notification.event?.nom && (
                              <div className="flex items-center gap-1.5 mb-1 pl-5">
                                <Calendar className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
                                <span className="text-xs text-foreground/80 truncate">
                                  {notification.event.nom}
                                </span>
                              </div>
                            )}
                            <p className="text-xs text-muted-foreground pl-5">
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
                <div className="py-10 text-center text-sm text-muted-foreground">
                  No pending requests
                </div>
              ) : (
                visibleRequests.map(req => {
                  const notificationId = getLabNotificationId(req);
                  const isUnread = !readNotifications[notificationId];
                  return (
                    <div key={req.id} className={`px-4 py-3 hover:bg-muted/40 transition-colors ${isUnread ? 'bg-primary/5' : ''}`}>
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          {/* Name */}
                          <div className="flex items-center gap-1.5 mb-0.5">
                            {isUnread && <span className="inline-block w-2 h-2 rounded-full bg-primary" />}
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
                  );
                })
              )}
            </div>
            {/* Footer */}
            <div className="border-t px-4 py-2.5">
              <Button
                variant="ghost"
                className="w-full h-8 text-xs text-primary hover:text-primary"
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

        <Button variant="ghost" size="icon">
          <HelpCircle className="w-5 h-5" />
        </Button>
      </div>
    </header>
  );
}
