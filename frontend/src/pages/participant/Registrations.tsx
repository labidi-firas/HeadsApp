import { useState, useEffect, useMemo } from 'react';
import { AppLayout } from '@/components/layout/AppLayout';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from '@/components/ui/dialog';
import { Calendar, MapPin, CheckCircle, Clock, XCircle, Building2, Loader2, BadgeDollarSign, Pencil } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { getMyRegistrations, updateRegistration, EventRegistration } from '@/lib/api/events';
import { toast } from 'sonner';

type CalendarView = 'month' | 'week' | 'day';

interface ProgrammeSession {
  raw: string;
  day: string;
  timeRange: string;
  title: string;
  speaker: string;
  room: string;
  notes: string;
}

function parseProgrammeSessions(programmeText?: string): ProgrammeSession[] {
  if (!programmeText || !programmeText.trim()) return [];

  return programmeText
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
    .map((raw) => {
      const session: ProgrammeSession = {
        raw,
        day: '',
        timeRange: '',
        title: raw,
        speaker: '',
        room: '',
        notes: '',
      };

      const [leftPart, ...rightParts] = raw.split(' - ');
      if (rightParts.length === 0) return session;

      const rightJoined = rightParts.join(' - ');
      const timeMatch = leftPart.match(/\b\d{1,2}:\d{2}\s*-\s*\d{1,2}:\d{2}\b/);

      if (timeMatch) {
        session.timeRange = timeMatch[0];
        session.day = leftPart.replace(timeMatch[0], '').trim();
      } else {
        session.day = leftPart.trim();
      }

      const rightSegments = rightJoined.split('|').map((s) => s.trim()).filter(Boolean);
      if (rightSegments.length > 0) {
        session.title = rightSegments[0];
      }

      rightSegments.slice(1).forEach((segment) => {
        if (segment.toLowerCase().startsWith('speaker:')) {
          session.speaker = segment.replace(/^speaker:\s*/i, '').trim();
        } else if (segment.toLowerCase().startsWith('room:')) {
          session.room = segment.replace(/^room:\s*/i, '').trim();
        } else if (segment.toLowerCase().startsWith('notes:')) {
          session.notes = segment.replace(/^notes:\s*/i, '').trim();
        }
      });

      return session;
    });
}

export default function ParticipantRegistrations() {
  const { user } = useAuth();
  const [registrations, setRegistrations] = useState<EventRegistration[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState<'all' | 'confirmed' | 'pending' | 'rejected'>('all');
  const [itemsPerPage] = useState(6);
  const [selectedDate, setSelectedDate] = useState<Date | undefined>(new Date());
  const [calendarView, setCalendarView] = useState<CalendarView>('month');
  const [editingRegistration, setEditingRegistration] = useState<EventRegistration | null>(null);
  const [editForm, setEditForm] = useState({ phone: '', institution: '', motivation: '', specialty: '', fonction: '', selectedProgramme: [] as string[] });
  const [isSaving, setIsSaving] = useState(false);

  // Fetch registrations on component mount
  useEffect(() => {
    const fetchRegistrations = async () => {
      if (!user?.id) return;

      try {
        setIsLoading(true);
        const data = await getMyRegistrations(user.id, user.email);
        setRegistrations(data);
      } catch (error: any) {
        console.error('Error fetching registrations:', error);
        toast.error('Error loading registrations');
      } finally {
        setIsLoading(false);
      }
    };

    fetchRegistrations();
  }, [user]);

  const normalizeRegistrationStatus = (status?: string): 'confirmed' | 'pending' | 'rejected' | 'other' => {
    const normalized = (status || '').toLowerCase();
    if (normalized === 'approved' || normalized === 'confirmed') return 'confirmed';
    if (normalized === 'pending') return 'pending';
    if (normalized === 'rejected' || normalized === 'cancelled') return 'rejected';
    return 'other';
  };

  const getEffectiveRegistrationStatus = (registration: EventRegistration): 'confirmed' | 'pending' | 'rejected' | 'other' => {
    const sponsorshipStatus = normalizeRegistrationStatus(registration.sponsorshipStatus);
    if (sponsorshipStatus !== 'other') {
      return sponsorshipStatus;
    }
    return normalizeRegistrationStatus(registration.status);
  };

  const stats = useMemo(() => {
    const confirmed = registrations.filter((r) => getEffectiveRegistrationStatus(r) === 'confirmed').length;
    const pending = registrations.filter((r) => getEffectiveRegistrationStatus(r) === 'pending').length;
    const rejected = registrations.filter((r) => getEffectiveRegistrationStatus(r) === 'rejected').length;

    return {
      total: registrations.length,
      confirmed,
      pending,
      rejected,
    };
  }, [registrations]);

  const filteredRegistrations = useMemo(() => {
    if (statusFilter === 'all') return registrations;
    return registrations.filter((registration) => getEffectiveRegistrationStatus(registration) === statusFilter);
  }, [registrations, statusFilter]);

  useEffect(() => {
    setCurrentPage(1);
  }, [statusFilter]);

  // Pagination calculations
  const totalPages = Math.ceil(filteredRegistrations.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const endIndex = startIndex + itemsPerPage;
  const currentRegistrations = filteredRegistrations.slice(startIndex, endIndex);

  const getStatusBadge = (status: string) => {
    switch (status.toLowerCase()) {
      case 'approved':
      case 'confirmed':
        return (
          <Badge className="bg-success text-success-foreground flex items-center gap-1">
            <CheckCircle className="w-3 h-3" />
            Confirmed
          </Badge>
        );
      case 'pending':
        return (
          <Badge variant="secondary" className="flex items-center gap-1">
            <Clock className="w-3 h-3" />
            Pending
          </Badge>
        );
      case 'rejected':
      case 'cancelled':
        return (
          <Badge variant="destructive" className="flex items-center gap-1">
            <XCircle className="w-3 h-3" />
            Rejected
          </Badge>
        );
      default:
        return null;
    }
  };

  const getSponsorshipBadge = (status: string) => {
    switch (status.toLowerCase()) {
      case 'approved':
        return (
          <Badge className="bg-blue-500 text-white flex items-center gap-1">
            <CheckCircle className="w-3 h-3" />
            Sponsorship approved
          </Badge>
        );
      case 'pending':
        return (
          <Badge variant="outline" className="flex items-center gap-1">
            <Clock className="w-3 h-3" />
            Sponsorship pending
          </Badge>
        );
      case 'rejected':
        return (
          <Badge variant="outline" className="text-muted-foreground flex items-center gap-1">
            <XCircle className="w-3 h-3" />
            Sponsorship rejected
          </Badge>
        );
      case 'none':
      default:
        return (
          <Badge variant="outline" className="text-muted-foreground">
            No sponsorship
          </Badge>
        );
    }
  };

  const formatDate = (dateDebut: string, dateFin: string) => {
    const startDate = new Date(dateDebut);
    const endDate = new Date(dateFin);
    
    const options: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'long', year: 'numeric' };
    
    if (startDate.toDateString() === endDate.toDateString()) {
      return startDate.toLocaleDateString('en-US', options);
    }
    
    return `${startDate.toLocaleDateString('en-US', { day: 'numeric', month: 'long' })} - ${endDate.toLocaleDateString('en-US', options)}`;
  };

  const hasSameDay = (left: Date, right: Date) => (
    left.getFullYear() === right.getFullYear()
    && left.getMonth() === right.getMonth()
    && left.getDate() === right.getDate()
  );

  const startOfDay = (date: Date) => new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const endOfDay = (date: Date) => new Date(date.getFullYear(), date.getMonth(), date.getDate(), 23, 59, 59, 999);
  const startOfMonth = (date: Date) => new Date(date.getFullYear(), date.getMonth(), 1);
  const endOfMonth = (date: Date) => new Date(date.getFullYear(), date.getMonth() + 1, 0);
  const addDays = (date: Date, days: number) => {
    const next = new Date(date);
    next.setDate(next.getDate() + days);
    return next;
  };
  const startOfWeek = (date: Date) => {
    const next = new Date(date);
    next.setDate(date.getDate() - date.getDay());
    return startOfDay(next);
  };

  const dayLabels = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

  const calendarEvents = useMemo(() => {
    return registrations
      .filter((registration) => registration.event?.dateDebut)
      .map((registration) => ({
        id: registration.id,
        title: registration.event?.nom || 'Event',
        role: registration.fonction,
        status: getEffectiveRegistrationStatus(registration),
        start: new Date(registration.event!.dateDebut),
        end: registration.event?.dateFin ? new Date(registration.event.dateFin) : new Date(registration.event!.dateDebut),
      }));
  }, [registrations]);

  const registrationDates = useMemo(() => (
    calendarEvents.map((event) => event.start)
  ), [calendarEvents]);

  const monthDays = useMemo(() => {
    const baseDate = selectedDate || new Date();
    const monthStart = startOfMonth(baseDate);
    const monthEnd = endOfMonth(baseDate);
    const gridStart = addDays(monthStart, -monthStart.getDay());
    const gridEnd = addDays(monthEnd, 6 - monthEnd.getDay());

    const days: Date[] = [];
    let cursor = new Date(gridStart);
    while (cursor <= gridEnd) {
      days.push(new Date(cursor));
      cursor = addDays(cursor, 1);
    }
    return days;
  }, [selectedDate]);

  const weekDays = useMemo(() => {
    const baseDate = selectedDate || new Date();
    const weekStart = startOfWeek(baseDate);
    return Array.from({ length: 7 }, (_, index) => addDays(weekStart, index));
  }, [selectedDate]);

  const getEventsForDate = (date: Date) => (
    calendarEvents.filter((event) => hasSameDay(event.start, date))
  );

  const getEventClass = (status: 'confirmed' | 'pending' | 'rejected' | 'other') => {
    if (status === 'confirmed') return 'bg-primary text-primary-foreground';
    if (status === 'pending') return 'bg-secondary text-secondary-foreground';
    if (status === 'rejected') return 'bg-destructive text-destructive-foreground';
    return 'bg-accent text-accent-foreground';
  };

  const selectedDateRegistrations = useMemo(() => {
    if (!selectedDate) return [];
    return calendarEvents.filter((event) => hasSameDay(event.start, selectedDate));
  }, [calendarEvents, selectedDate]);

  const selectedDateLabel = selectedDate
    ? selectedDate.toLocaleDateString('en-US', { day: 'numeric', month: 'long', year: 'numeric' })
    : '';

  const openEditDialog = (registration: EventRegistration) => {
    setEditingRegistration(registration);
    setEditForm({
      phone: registration.phone || '',
      institution: registration.institution || '',
      motivation: registration.motivation || '',
      specialty: registration.specialty || '',
      fonction: registration.fonction || '',
      selectedProgramme: registration.selectedProgramme || [],
    });
  };

  const handleSave = async () => {
    if (!editingRegistration) return;
    setIsSaving(true);
    try {
      const updated = await updateRegistration(editingRegistration.id, editForm);
      setRegistrations(prev => prev.map(r => r.id === updated.id ? { ...r, ...updated } : r));
      setEditingRegistration(null);
      toast.success('Registration updated successfully');
    } catch (error: any) {
      toast.error(error?.response?.data?.message || 'Failed to update registration');
    } finally {
      setIsSaving(false);
    }
  };

  const navigateCalendar = (direction: 'prev' | 'next') => {
    const base = selectedDate || new Date();
    if (calendarView === 'month') {
      setSelectedDate(new Date(base.getFullYear(), base.getMonth() + (direction === 'next' ? 1 : -1), 1));
      return;
    }
    if (calendarView === 'week') {
      setSelectedDate(addDays(base, direction === 'next' ? 7 : -7));
      return;
    }
    setSelectedDate(addDays(base, direction === 'next' ? 1 : -1));
  };

  const toggleSelectedProgramme = (sessionRaw: string) => {
    setEditForm((prev) => {
      const exists = prev.selectedProgramme.includes(sessionRaw);
      return {
        ...prev,
        selectedProgramme: exists
          ? prev.selectedProgramme.filter((item) => item !== sessionRaw)
          : [...prev.selectedProgramme, sessionRaw],
      };
    });
  };

  return (
    <AppLayout
      title="My Registrations"
      subtitle="Track your registrations, sponsorship status, and event schedule"
    >
      <div className="space-y-6 animate-fade-in-up">
        {isLoading ? (
          <div className="flex items-center justify-center py-16">
            <Loader2 className="w-8 h-8 animate-spin text-primary" />
          </div>
        ) : registrations.length > 0 ? (
          <div className="grid gap-6 xl:grid-cols-[340px_minmax(0,1fr)]">
            {/* Left rail */}
            <aside className="space-y-6 xl:sticky xl:top-6 xl:self-start">
              <Card className="overflow-hidden border-0 shadow-lg bg-gradient-to-br from-slate-900 via-slate-800 to-slate-700 text-white">
                <CardHeader className="pb-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <CardDescription className="text-white/60">Overview</CardDescription>
                      <CardTitle className="text-3xl text-white">{stats.total}</CardTitle>
                    </div>
                    <div className="rounded-2xl bg-white/10 p-3 backdrop-blur-sm">
                      <Calendar className="w-6 h-6 text-white" />
                    </div>
                  </div>
                  <p className="text-sm text-white/70 mt-2">
                    Your registrations at a glance.
                  </p>
                </CardHeader>
                <CardContent className="space-y-3 pt-0">
                  <div className="grid grid-cols-2 gap-3">
                    <div className="rounded-2xl bg-white/10 p-3 border border-white/10">
                      <p className="text-xs uppercase tracking-widest text-white/55">Confirmed</p>
                      <p className="mt-2 text-2xl font-bold text-emerald-300">{stats.confirmed}</p>
                    </div>
                    <div className="rounded-2xl bg-white/10 p-3 border border-white/10">
                      <p className="text-xs uppercase tracking-widest text-white/55">Pending</p>
                      <p className="mt-2 text-2xl font-bold text-amber-300">{stats.pending}</p>
                    </div>
                    <div className="rounded-2xl bg-white/10 p-3 border border-white/10">
                      <p className="text-xs uppercase tracking-widest text-white/55">Rejected</p>
                      <p className="mt-2 text-2xl font-bold text-rose-300">{stats.rejected}</p>
                    </div>
                    <div className="rounded-2xl bg-white/10 p-3 border border-white/10">
                      <p className="text-xs uppercase tracking-widest text-white/55">Status</p>
                      <p className="mt-2 text-sm font-semibold text-white">Updated live</p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card className="shadow-md border-border/70">
                <CardHeader className="pb-3">
                  <CardTitle className="text-base">Status filter</CardTitle>
                  <CardDescription className="text-xs">Switch between your registration states</CardDescription>
                </CardHeader>
                <CardContent className="space-y-2">
                  <Button
                    className="w-full justify-between"
                    variant={statusFilter === 'all' ? 'default' : 'outline'}
                    onClick={() => setStatusFilter('all')}
                  >
                    <span>All</span>
                    <span>{stats.total}</span>
                  </Button>
                  <Button
                    className="w-full justify-between"
                    variant={statusFilter === 'confirmed' ? 'default' : 'outline'}
                    onClick={() => setStatusFilter('confirmed')}
                  >
                    <span>Confirmed</span>
                    <span>{stats.confirmed}</span>
                  </Button>
                  <Button
                    className="w-full justify-between"
                    variant={statusFilter === 'pending' ? 'default' : 'outline'}
                    onClick={() => setStatusFilter('pending')}
                  >
                    <span>Pending</span>
                    <span>{stats.pending}</span>
                  </Button>
                  <Button
                    className="w-full justify-between"
                    variant={statusFilter === 'rejected' ? 'default' : 'outline'}
                    onClick={() => setStatusFilter('rejected')}
                  >
                    <span>Rejected</span>
                    <span>{stats.rejected}</span>
                  </Button>
                </CardContent>
              </Card>

              <Card className="shadow-md border-border/70">
                <CardHeader className="pb-3">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <CardTitle className="text-base">Calendar</CardTitle>
                      <CardDescription className="text-xs">Your event timeline</CardDescription>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Button size="sm" variant={calendarView === 'month' ? 'default' : 'outline'} className="h-7 text-xs px-2.5" onClick={() => setCalendarView('month')}>M</Button>
                      <Button size="sm" variant={calendarView === 'week' ? 'default' : 'outline'} className="h-7 text-xs px-2.5" onClick={() => setCalendarView('week')}>W</Button>
                      <Button size="sm" variant={calendarView === 'day' ? 'default' : 'outline'} className="h-7 text-xs px-2.5" onClick={() => setCalendarView('day')}>D</Button>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 mt-2">
                    <Button variant="outline" size="sm" className="h-7 text-xs px-2" onClick={() => navigateCalendar('prev')}>‹</Button>
                    <span className="text-sm font-medium flex-1 text-center">
                      {(selectedDate || new Date()).toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
                    </span>
                    <Button variant="ghost" size="sm" className="h-7 text-xs px-2" onClick={() => setSelectedDate(new Date())}>Today</Button>
                    <Button variant="outline" size="sm" className="h-7 text-xs px-2" onClick={() => navigateCalendar('next')}>›</Button>
                  </div>
                </CardHeader>
                <CardContent className="pt-0">
                  {calendarView === 'month' && (
                    <div className="rounded-xl border overflow-hidden">
                      <div className="grid grid-cols-7 bg-muted/50 border-b">
                        {dayLabels.map((label) => (
                          <div key={label} className="py-1.5 text-[11px] font-semibold text-center text-muted-foreground">{label}</div>
                        ))}
                      </div>
                      <div className="grid grid-cols-7 divide-x divide-y">
                        {monthDays.map((day) => {
                          const events = getEventsForDate(day);
                          const isCurrentMonth = day.getMonth() === (selectedDate || new Date()).getMonth();
                          const isSelected = selectedDate ? hasSameDay(day, selectedDate) : false;
                          const isToday = hasSameDay(day, new Date());
                          return (
                            <button
                              key={day.toISOString()}
                              type="button"
                              onClick={() => { setSelectedDate(day); if (events.length > 0) setCalendarView('day'); }}
                              className={`min-h-[62px] p-1.5 text-left transition-colors ${
                                isToday ? 'bg-amber-50 ring-1 ring-inset ring-amber-300' :
                                isSelected ? 'bg-primary/5' :
                                !isCurrentMonth ? 'bg-muted/25' : 'hover:bg-muted/40'
                              }`}
                            >
                              <div className={`text-[11px] font-semibold mb-0.5 w-5 h-5 flex items-center justify-center rounded-full ${
                                isToday ? 'bg-amber-400 text-white' :
                                isSelected ? 'bg-primary text-primary-foreground' :
                                !isCurrentMonth ? 'text-muted-foreground/40' : 'text-foreground'
                              }`}>{day.getDate()}</div>
                              <div className="space-y-0.5">
                                {events.slice(0, 2).map((event) => (
                                  <div key={event.id} className={`text-[9px] px-1 py-px rounded font-medium truncate ${getEventClass(event.status)}`}>
                                    {event.title}
                                  </div>
                                ))}
                                {events.length > 2 && <div className="text-[9px] text-primary font-semibold">+{events.length - 2}</div>}
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {calendarView === 'week' && (
                    <div className="rounded-xl border overflow-hidden">
                      <div className="grid grid-cols-7 divide-x border-b bg-muted/50">
                        {weekDays.map((day) => (
                          <button
                            key={`week-head-${day.toISOString()}`}
                            type="button"
                            onClick={() => { setSelectedDate(day); if (getEventsForDate(day).length > 0) setCalendarView('day'); }}
                            className={`py-2 text-center transition-colors hover:bg-muted ${selectedDate && hasSameDay(day, selectedDate) ? 'bg-primary/10' : ''}`}
                          >
                            <div className="text-[10px] text-muted-foreground font-medium">{dayLabels[day.getDay()]}</div>
                            <div className={`text-sm font-bold mx-auto w-6 h-6 flex items-center justify-center rounded-full ${hasSameDay(day, new Date()) ? 'bg-amber-400 text-white' : 'text-foreground'}`}>{day.getDate()}</div>
                          </button>
                        ))}
                      </div>
                      <div className="grid grid-cols-7 divide-x">
                        {weekDays.map((day) => {
                          const events = getEventsForDate(day);
                          return (
                            <div key={`week-body-${day.toISOString()}`} className="min-h-[92px] p-1.5 space-y-0.5 bg-background">
                              {events.length === 0
                                ? <div className="text-[10px] text-muted-foreground/50 pt-1">—</div>
                                : events.map((event) => (
                                  <div key={event.id} className={`text-[10px] px-1.5 py-1 rounded font-medium ${getEventClass(event.status)}`}>
                                    <div className="font-semibold truncate">{event.title}</div>
                                    <div className="opacity-80 truncate">{event.role}</div>
                                  </div>
                                ))
                              }
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {calendarView === 'day' && (
                    <div className="rounded-xl border p-4 space-y-3 bg-muted/20">
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-semibold text-foreground">{selectedDateLabel}</span>
                        <Badge variant="outline" className="text-xs">
                          {selectedDateRegistrations.length} event{selectedDateRegistrations.length !== 1 ? 's' : ''}
                        </Badge>
                      </div>
                      {selectedDateRegistrations.length === 0 ? (
                        <p className="text-sm text-muted-foreground py-4 text-center">No registrations on this date.</p>
                      ) : (
                        <div className="space-y-2">
                          {selectedDateRegistrations.map((event, idx) => {
                            const colors = ['border-blue-200 bg-blue-50', 'border-purple-200 bg-purple-50', 'border-emerald-200 bg-emerald-50', 'border-orange-200 bg-orange-50'];
                            return (
                              <div key={`day-${event.id}`} className={`p-3 rounded-lg border ${colors[idx % colors.length]}`}>
                                <div className="flex items-center justify-between gap-2">
                                  <span className="font-semibold text-sm text-slate-800">{event.title}</span>
                                  <Badge variant={event.status === 'confirmed' ? 'default' : event.status === 'pending' ? 'secondary' : 'destructive'} className="text-xs">
                                    {event.status.charAt(0).toUpperCase() + event.status.slice(1)}
                                  </Badge>
                                </div>
                                <div className="flex items-center gap-1 mt-1 text-xs text-slate-600">
                                  <Building2 className="w-3 h-3" />
                                  <span>{event.role}</span>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  )}

                  <div className="flex items-center gap-4 mt-3 text-xs text-muted-foreground flex-wrap">
                    <div className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-primary" />Confirmed</div>
                    <div className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-secondary" />Pending</div>
                    <div className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-destructive" />Rejected</div>
                    <span className="ml-auto">{registrationDates.length} date{registrationDates.length !== 1 ? 's' : ''} highlighted</span>
                  </div>
                </CardContent>
              </Card>
            </aside>

            {/* Right content */}
            <section className="space-y-6 min-w-0">
              <Card className="shadow-md border-border/70">
                <CardHeader className="pb-4">
                  <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                    <div>
                      <CardTitle className="text-xl">Registration history</CardTitle>
                      <CardDescription className="mt-1">
                        Browse, review, and edit each registration card.
                      </CardDescription>
                    </div>
                    <div className="flex items-center gap-2 text-xs text-muted-foreground">
                      <span className="rounded-full bg-muted px-3 py-1">{filteredRegistrations.length} results</span>
                      <span className="rounded-full bg-muted px-3 py-1">Page {currentPage} of {totalPages}</span>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="pt-0">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {currentRegistrations.map((registration) => {
                      const status = getEffectiveRegistrationStatus(registration);
                      return (
                        <Card
                          key={registration.id}
                          className="group overflow-hidden border-border/60 bg-card shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg cursor-pointer"
                          onClick={() => openEditDialog(registration)}
                        >
                          <div className={`h-1 ${status === 'confirmed' ? 'bg-emerald-500' : status === 'pending' ? 'bg-amber-500' : status === 'rejected' ? 'bg-rose-500' : 'bg-slate-400'}`} />
                          <CardHeader className="pb-3">
                            <div className="flex items-start justify-between gap-4">
                              <div className="min-w-0">
                                <CardTitle className="text-[1.05rem] leading-snug truncate font-semibold">{registration.event?.nom || 'Event'}</CardTitle>
                                <CardDescription className="mt-2 flex flex-col gap-1.5 text-sm">
                                  {registration.event && (
                                    <>
                                      <span className="flex items-center gap-2 text-muted-foreground">
                                        <Calendar className="w-3.5 h-3.5" />
                                        {formatDate(registration.event.dateDebut, registration.event.dateFin)}
                                      </span>
                                      {registration.event.location && (
                                        <span className="flex items-center gap-2 text-muted-foreground">
                                          <MapPin className="w-3.5 h-3.5" />
                                          {typeof registration.event.location === 'string'
                                            ? registration.event.location
                                            : registration.event.location.address || 'Location not specified'}
                                        </span>
                                      )}
                                    </>
                                  )}
                                </CardDescription>
                              </div>
                              <div className="flex flex-col items-end gap-2 shrink-0 pt-0.5">
                                <button
                                  type="button"
                                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md border bg-background hover:bg-muted transition-colors text-xs font-medium"
                                  onClick={(e) => { e.stopPropagation(); openEditDialog(registration); }}
                                  title="Edit registration"
                                >
                                  <Pencil className="w-3.5 h-3.5 text-muted-foreground" />
                                  Edit
                                </button>
                              </div>
                            </div>
                            <div className="mt-3 flex flex-wrap items-center gap-2">
                              {getStatusBadge(status)}
                              {getSponsorshipBadge(registration.sponsorshipStatus)}
                            </div>
                          </CardHeader>
                          <CardContent className="space-y-3.5 pt-0">
                            <div className="grid gap-2.5 rounded-xl border bg-muted/25 p-3.5 sm:grid-cols-2">
                              <div>
                                <p className="text-[11px] text-muted-foreground">Function</p>
                                <p className="font-medium text-sm truncate">{registration.fonction}</p>
                              </div>
                              <div>
                                <p className="text-[11px] text-muted-foreground">Specialty</p>
                                <p className="font-medium text-sm truncate">{registration.specialty}</p>
                              </div>
                              {registration.institution && (
                                <div className="sm:col-span-2">
                                  <p className="text-[11px] text-muted-foreground">Institution</p>
                                  <p className="font-medium text-sm truncate">{registration.institution}</p>
                                </div>
                              )}
                            </div>

                            {registration.sponsorshipStatus === 'approved' && registration.sponsorshipAmount != null && (
                              <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2">
                                <p className="text-[11px] text-emerald-700">Covered amount</p>
                                <p className="text-sm font-bold text-emerald-800 flex items-center gap-1">
                                  <BadgeDollarSign className="w-3.5 h-3.5" />
                                    {registration.sponsorshipAmount.toLocaleString('fr-DZ')} DA
                                </p>
                              </div>
                            )}

                            <div className="flex items-center justify-between gap-3 pt-2 border-t text-xs text-muted-foreground">
                              <span>Registered on {registration.createdAt ? new Date(registration.createdAt).toLocaleDateString('en-US', {
                                day: 'numeric',
                                month: 'long',
                                year: 'numeric'
                              }) : '-'}</span>
                              <span className="hidden sm:inline text-[11px]">Click card to view programme and edit</span>
                            </div>
                          </CardContent>
                        </Card>
                      );
                    })}
                  </div>

                  {totalPages > 1 && (
                    <div className="mt-6 flex flex-col items-center gap-3 sm:flex-row sm:justify-between">
                      <div className="flex items-center gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                          disabled={currentPage === 1}
                        >
                          Previous
                        </Button>
                        <div className="flex items-center gap-1">
                          {Array.from({ length: totalPages }, (_, i) => i + 1).map(page => {
                            if (page === 1 || page === totalPages || (page >= currentPage - 1 && page <= currentPage + 1)) {
                              return (
                                <Button key={page} size="sm" variant={currentPage === page ? 'default' : 'outline'} onClick={() => setCurrentPage(page)} className="w-8 h-8 p-0">
                                  {page}
                                </Button>
                              );
                            }
                            if (page === currentPage - 2 || page === currentPage + 2) {
                              return <span key={page} className="text-muted-foreground px-1">…</span>;
                            }
                            return null;
                          })}
                        </div>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
                          disabled={currentPage === totalPages}
                        >
                          Next
                        </Button>
                      </div>
                      <span className="text-xs text-muted-foreground">
                        {currentPage}/{totalPages} — {filteredRegistrations.length} registrations
                      </span>
                    </div>
                  )}
                </CardContent>
              </Card>
            </section>
          </div>
        ) : (
          <Card className="border-dashed shadow-sm">
            <CardContent className="flex flex-col items-center justify-center py-16 text-center">
              <div className="mb-4 rounded-full bg-muted p-4">
                <Calendar className="w-7 h-7 text-muted-foreground" />
              </div>
              <h2 className="text-xl font-semibold">No registrations yet</h2>
              <p className="mt-2 max-w-md text-sm text-muted-foreground">
                You do not have any event registrations at the moment. Explore upcoming events and start registering.
              </p>
              <Button className="mt-6" onClick={() => window.location.href = '/participant/events'}>
                View Events
              </Button>
            </CardContent>
          </Card>
        )}
      </div>

      {/* Edit Registration Dialog */}
      <Dialog open={!!editingRegistration} onOpenChange={(open) => { if (!open) setEditingRegistration(null); }}>
        <DialogContent className="sm:max-w-2xl max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Edit Registration</DialogTitle>
            <DialogDescription>
              Update your registration details for <strong>{editingRegistration?.event?.nom}</strong>
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-1.5">
              <Label htmlFor="edit-phone">Phone</Label>
              <Input
                id="edit-phone"
                value={editForm.phone}
                onChange={(e) => setEditForm(prev => ({ ...prev, phone: e.target.value }))}
                placeholder="Your phone number"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="edit-specialty">Specialty</Label>
              <Input
                id="edit-specialty"
                value={editForm.specialty}
                onChange={(e) => setEditForm(prev => ({ ...prev, specialty: e.target.value }))}
                placeholder="Your specialty"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="edit-fonction">Function / Position</Label>
              <Input
                id="edit-fonction"
                value={editForm.fonction}
                onChange={(e) => setEditForm(prev => ({ ...prev, fonction: e.target.value }))}
                placeholder="Your function"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="edit-institution">Institution</Label>
              <Input
                id="edit-institution"
                value={editForm.institution}
                onChange={(e) => setEditForm(prev => ({ ...prev, institution: e.target.value }))}
                placeholder="Your institution"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="edit-motivation">Motivation</Label>
              <Textarea
                id="edit-motivation"
                value={editForm.motivation}
                onChange={(e) => setEditForm(prev => ({ ...prev, motivation: e.target.value }))}
                placeholder="Your motivation for attending"
                rows={3}
              />
            </div>

            {editingRegistration && parseProgrammeSessions(editingRegistration.event?.programme).length > 0 && (
              <div className="space-y-2">
                <Label>Programme Selection</Label>
                <div className="max-h-56 overflow-y-auto space-y-2 rounded-lg border p-3 bg-muted/30">
                  {parseProgrammeSessions(editingRegistration.event?.programme).map((session) => {
                    const checked = editForm.selectedProgramme.includes(session.raw);
                    return (
                      <label key={session.raw} className={`block cursor-pointer rounded-md border p-2.5 transition-colors ${checked ? 'border-primary/40 bg-primary/5' : 'border-border bg-background hover:bg-muted/40'}`}>
                        <div className="flex items-start gap-2.5">
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => toggleSelectedProgramme(session.raw)}
                            className="mt-1"
                          />
                          <div className="min-w-0">
                            <p className="text-sm font-medium leading-snug">{session.title}</p>
                            <div className="text-xs text-muted-foreground mt-1 flex flex-wrap gap-2">
                              {session.day && <span>{session.day}</span>}
                              {session.timeRange && <span>{session.timeRange}</span>}
                              {session.speaker && <span>Speaker: {session.speaker}</span>}
                              {session.room && <span>Room: {session.room}</span>}
                            </div>
                          </div>
                        </div>
                      </label>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditingRegistration(null)} disabled={isSaving}>
              Cancel
            </Button>
            <Button onClick={handleSave} disabled={isSaving}>
              {isSaving && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
              Save
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </AppLayout>
  );
}
