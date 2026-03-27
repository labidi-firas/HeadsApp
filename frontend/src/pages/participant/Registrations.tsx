import { useState, useEffect, useMemo } from 'react';
import { AppLayout } from '@/components/layout/AppLayout';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Calendar, MapPin, CheckCircle, Clock, XCircle, Building2, Loader2 } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { getMyRegistrations, EventRegistration } from '@/lib/api/events';
import { toast } from 'sonner';

type CalendarView = 'month' | 'week' | 'day';

export default function ParticipantRegistrations() {
  const { user } = useAuth();
  const [registrations, setRegistrations] = useState<EventRegistration[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState<'all' | 'confirmed' | 'pending' | 'rejected'>('all');
  const [itemsPerPage] = useState(6);
  const [selectedDate, setSelectedDate] = useState<Date | undefined>(new Date());
  const [calendarView, setCalendarView] = useState<CalendarView>('month');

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

  return (
    <AppLayout 
      title="My Registrations"
      subtitle="Track your event registrations"
    >
      <div className="space-y-6 animate-fade-in-up">
        {isLoading ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="w-8 h-8 animate-spin text-primary" />
          </div>
        ) : registrations.length > 0 ? (
          <>
          {/* Summary */}
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            <Card className="border-l-4 border-l-primary">
              <CardHeader className="pb-2">
                <CardDescription>Total</CardDescription>
                <CardTitle className="text-2xl">{stats.total}</CardTitle>
              </CardHeader>
            </Card>
            <Card className="border-l-4 border-l-emerald-500">
              <CardHeader className="pb-2">
                <CardDescription>Confirmed</CardDescription>
                <CardTitle className="text-2xl text-emerald-600">{stats.confirmed}</CardTitle>
              </CardHeader>
            </Card>
            <Card className="border-l-4 border-l-amber-500">
              <CardHeader className="pb-2">
                <CardDescription>Pending</CardDescription>
                <CardTitle className="text-2xl text-amber-600">{stats.pending}</CardTitle>
              </CardHeader>
            </Card>
            <Card className="border-l-4 border-l-rose-500">
              <CardHeader className="pb-2">
                <CardDescription>Rejected</CardDescription>
                <CardTitle className="text-2xl text-rose-600">{stats.rejected}</CardTitle>
              </CardHeader>
            </Card>
          </div>

          {/* Status Filters */}
          <Card>
            <CardContent className="pt-6 flex flex-wrap gap-2">
              <Button
                size="sm"
                variant={statusFilter === 'all' ? 'default' : 'outline'}
                onClick={() => setStatusFilter('all')}
              >
                All ({stats.total})
              </Button>
              <Button
                size="sm"
                variant={statusFilter === 'confirmed' ? 'default' : 'outline'}
                onClick={() => setStatusFilter('confirmed')}
              >
                Confirmed ({stats.confirmed})
              </Button>
              <Button
                size="sm"
                variant={statusFilter === 'pending' ? 'default' : 'outline'}
                onClick={() => setStatusFilter('pending')}
              >
                Pending ({stats.pending})
              </Button>
              <Button
                size="sm"
                variant={statusFilter === 'rejected' ? 'default' : 'outline'}
                onClick={() => setStatusFilter('rejected')}
              >
                Rejected ({stats.rejected})
              </Button>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-lg">My Registrations Calendar</CardTitle>
              <CardDescription>Track your registrations in Month, Week and Day view</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <Button variant="outline" size="sm" onClick={() => navigateCalendar('prev')}>Previous</Button>
                  <Button variant="outline" size="sm" onClick={() => navigateCalendar('next')}>Next</Button>
                  <Button variant="ghost" size="sm" onClick={() => setSelectedDate(new Date())}>Today</Button>
                </div>
                <div className="font-medium text-sm">
                  {(selectedDate || new Date()).toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
                </div>
                <div className="flex items-center gap-2">
                  <Button size="sm" variant={calendarView === 'month' ? 'default' : 'outline'} onClick={() => setCalendarView('month')}>Month</Button>
                  <Button size="sm" variant={calendarView === 'week' ? 'default' : 'outline'} onClick={() => setCalendarView('week')}>Week</Button>
                  <Button size="sm" variant={calendarView === 'day' ? 'default' : 'outline'} onClick={() => setCalendarView('day')}>Day</Button>
                </div>
              </div>

              {calendarView === 'month' && (
                <div className="border-2 border-primary/20 rounded-lg overflow-hidden shadow-sm bg-gradient-to-b from-primary/5 to-transparent">
                  <div className="grid grid-cols-7 bg-gradient-to-r from-primary/30 via-blue-400/20 to-purple-400/20 border-b-2 border-primary/10">
                    {dayLabels.map((label) => (
                      <div key={label} className="p-3 text-xs font-bold text-center text-primary">{label}</div>
                    ))}
                  </div>
                  <div className="grid grid-cols-7 gap-px bg-primary/10 p-px">
                    {monthDays.map((day) => {
                      const events = getEventsForDate(day);
                      const isCurrentMonth = day.getMonth() === (selectedDate || new Date()).getMonth();
                      const isSelected = selectedDate ? hasSameDay(day, selectedDate) : false;
                      const isToday = hasSameDay(day, new Date());
                      const hasEvents = events.length > 0;
                      return (
                        <button
                          key={day.toISOString()}
                          type="button"
                          onClick={() => {
                            setSelectedDate(day);
                            if (events.length > 0) {
                              setCalendarView('day');
                            }
                          }}
                          className={`min-h-[110px] p-2 text-left transition-all rounded-sm ${
                            isToday ? 'bg-gradient-to-br from-amber-50 to-orange-50 border-2 border-orange-300 shadow-md' :
                            isSelected ? 'bg-gradient-to-br from-blue-50 to-blue-100 border-2 border-blue-300' :
                            isCurrentMonth && hasEvents ? 'bg-slate-800 hover:bg-slate-900 border-2 border-slate-600 shadow-lg' :
                            isCurrentMonth ? 'bg-white hover:bg-blue-50 border border-slate-200' :
                            'bg-slate-50/50 border border-slate-200'
                          } ${!isCurrentMonth ? 'text-muted-foreground/40' : hasEvents && isCurrentMonth ? 'text-white' : ''}`}
                        >
                          <div className={`text-xs font-bold mb-1 ${isToday ? 'text-orange-700' : isSelected ? 'text-blue-700' : 'text-slate-700'}`}>{day.getDate()}</div>
                          <div className="space-y-0.5">
                            {events.slice(0, 2).map((event) => (
                              <div key={event.id} className={`text-[10px] px-1.5 py-0.5 rounded font-medium truncate shadow-sm ${getEventClass(event.status)}`}>
                                {event.title}
                              </div>
                            ))}
                            {events.length > 2 && (
                              <div className="text-[10px] text-primary font-semibold">+{events.length - 2}</div>
                            )}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {calendarView === 'week' && (
                <div className="border-2 border-primary/20 rounded-lg overflow-hidden shadow-sm">
                  <div className="grid grid-cols-7 gap-px bg-gradient-to-r from-green-400/20 via-emerald-400/20 to-teal-400/20 border-b-2 border-primary/10 p-px">
                    {weekDays.map((day) => (
                      <button
                        key={`week-head-${day.toISOString()}`}
                        type="button"
                        onClick={() => {
                          setSelectedDate(day);
                          if (getEventsForDate(day).length > 0) {
                            setCalendarView('day');
                          }
                        }}
                        className={`p-3 text-center rounded-t-sm transition-all ${selectedDate && hasSameDay(day, selectedDate) ? 'bg-gradient-to-b from-emerald-100 to-emerald-50 border-b-2 border-emerald-400 shadow-md' : 'bg-white hover:bg-emerald-50'}`}
                      >
                        <div className="text-[11px] text-muted-foreground font-semibold">{dayLabels[day.getDay()]}</div>
                        <div className="text-sm font-bold text-slate-700">{day.getDate()}</div>
                      </button>
                    ))}
                  </div>
                  <div className="grid grid-cols-7 gap-px bg-primary/10 p-px">
                    {weekDays.map((day) => {
                      const events = getEventsForDate(day);
                      const dayIndex = day.getDay();
                      const dayColor = ['bg-red-50', 'bg-blue-50', 'bg-green-50', 'bg-yellow-50', 'bg-purple-50', 'bg-pink-50', 'bg-indigo-50'][dayIndex];
                      return (
                        <div key={`week-body-${day.toISOString()}`} className={`min-h-[220px] p-2 rounded-sm space-y-1 ${dayColor} border border-slate-200`}>
                          {events.length === 0 ? (
                            <div className="text-[11px] text-muted-foreground/60">—</div>
                          ) : (
                            events.map((event) => (
                              <div key={event.id} className={`text-[11px] px-2 py-1.5 rounded font-medium shadow-sm ${getEventClass(event.status)}`}>
                                <div className="font-bold truncate">{event.title}</div>
                                <div className="opacity-90 truncate">{event.role}</div>
                              </div>
                            ))
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {calendarView === 'day' && (
                <div className="border-2 border-primary/20 rounded-lg overflow-hidden shadow-sm bg-gradient-to-b from-indigo-50/50 to-blue-50/30 p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="text-sm font-bold text-slate-800">
                      {selectedDateLabel}
                    </div>
                    <Badge variant="outline" className="bg-primary/10 text-primary border-primary/30">
                      {selectedDateRegistrations.length} event{selectedDateRegistrations.length !== 1 ? 's' : ''}
                    </Badge>
                  </div>
                  {selectedDateRegistrations.length === 0 ? (
                    <div className="text-sm text-muted-foreground p-4 border-2 border-dashed border-primary/20 rounded-lg bg-white">
                      No registrations on this date.
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {selectedDateRegistrations.map((event, idx) => {
                        const colors = ['from-blue-100 to-cyan-50 border-blue-200', 'from-purple-100 to-pink-50 border-purple-200', 'from-emerald-100 to-teal-50 border-emerald-200', 'from-orange-100 to-amber-50 border-orange-200', 'from-rose-100 to-red-50 border-rose-200'];
                        const colorClass = colors[idx % colors.length];
                        return (
                          <div key={`day-${event.id}`} className={`p-4 rounded-lg border-2 bg-gradient-to-r ${colorClass} shadow-sm hover:shadow-md transition-shadow`}>
                            <div className="flex items-start justify-between gap-2 mb-2">
                              <div className="font-bold text-slate-800 text-base">{event.title}</div>
                              <Badge variant={event.status === 'confirmed' ? 'default' : event.status === 'pending' ? 'secondary' : 'destructive'} className="text-xs">
                                {event.status.charAt(0).toUpperCase() + event.status.slice(1)}
                              </Badge>
                            </div>
                            <div className="space-y-1 text-sm text-slate-700">
                              <div className="flex items-center gap-2">
                                <Clock className="w-4 h-4 text-slate-600" />
                                <span className="font-medium">
                                  {event.start.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}
                                  {' - '}
                                  {event.end.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}
                                </span>
                              </div>
                              <div className="flex items-center gap-2">
                                <Building2 className="w-4 h-4 text-slate-600" />
                                <span>{event.role}</span>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              <div className="flex flex-wrap items-center gap-4 text-xs text-slate-700 p-3 bg-gradient-to-r from-primary/5 to-blue-100/30 rounded-lg border border-primary/20">
                <div className="flex items-center gap-2">
                  <span className="w-3 h-3 rounded-full bg-primary" />
                  <span className="font-medium">Confirmed</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="w-3 h-3 rounded-full bg-secondary" />
                  <span className="font-medium">Pending</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="w-3 h-3 rounded-full bg-destructive" />
                  <span className="font-medium">Rejected</span>
                </div>
                <span className="ml-auto text-primary font-bold">📅 Total Highlighted: {registrationDates.length} dates</span>
              </div>
            </CardContent>
          </Card>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {currentRegistrations.map((registration) => (
              <Card key={registration.id} className="hover:shadow-md transition-shadow">
                <CardHeader className="pb-4">
                  <div className="flex items-start justify-between gap-2">
                    <CardTitle className="text-lg">{registration.event?.nom || 'Event'}</CardTitle>
                    {getStatusBadge(getEffectiveRegistrationStatus(registration))}
                  </div>
                  <CardDescription className="flex flex-col gap-2 mt-3">
                    {registration.event && (
                      <>
                        <span className="flex items-center gap-2">
                          <Calendar className="w-4 h-4" />
                          {formatDate(registration.event.dateDebut, registration.event.dateFin)}
                        </span>
                        {registration.event.location && (
                          <span className="flex items-center gap-2">
                            <MapPin className="w-4 h-4" />
                            {typeof registration.event.location === 'string' 
                              ? registration.event.location 
                              : registration.event.location.address || 'Location not specified'}
                          </span>
                        )}
                      </>
                    )}
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-3">
                  {/* Registration Info */}
                  <div className="p-3 bg-muted/60 rounded-lg space-y-2 border">
                    <div className="flex items-start gap-2">
                      <Building2 className="w-4 h-4 mt-0.5 text-muted-foreground" />
                      <div className="flex-1">
                        <p className="text-sm text-muted-foreground">Role</p>
                        <p className="font-medium text-sm">{registration.fonction}</p>
                      </div>
                    </div>
                    {registration.institution && (
                      <div className="flex items-start gap-2 pt-2 border-t">
                        <Building2 className="w-4 h-4 mt-0.5 text-muted-foreground" />
                        <div className="flex-1">
                          <p className="text-sm text-muted-foreground">Institution</p>
                          <p className="font-medium text-sm">{registration.institution}</p>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Sponsorship Status */}
                  <div className="pt-2 flex items-center justify-between">
                    <span className="text-xs text-muted-foreground uppercase tracking-wide">Sponsorship</span>
                    {getSponsorshipBadge(registration.sponsorshipStatus)}
                  </div>

                  {/* Registration Date */}
                  <div className="text-xs text-muted-foreground pt-2 border-t">
                    Registered on {new Date(registration.createdAt).toLocaleDateString('en-US', {
                      day: 'numeric',
                      month: 'long',
                      year: 'numeric'
                    })}
                  </div>

                </CardContent>
              </Card>
            ))}
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="mt-6 flex items-center justify-center gap-2">
              <Button
                variant="outline"
                onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                disabled={currentPage === 1}
              >
                Previous
              </Button>
              
              <div className="flex items-center gap-2">
                {Array.from({ length: totalPages }, (_, i) => i + 1).map(page => {
                  if (
                    page === 1 ||
                    page === totalPages ||
                    (page >= currentPage - 1 && page <= currentPage + 1)
                  ) {
                    return (
                      <Button
                        key={page}
                        variant={currentPage === page ? "default" : "outline"}
                        onClick={() => setCurrentPage(page)}
                        className="w-10"
                      >
                        {page}
                      </Button>
                    );
                  } else if (
                    page === currentPage - 2 ||
                    page === currentPage + 2
                  ) {
                    return <span key={page} className="text-gray-400">...</span>;
                  }
                  return null;
                })}
              </div>

              <Button
                variant="outline"
                onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
                disabled={currentPage === totalPages}
              >
                Next
              </Button>
              
              <div className="ml-4 text-sm text-muted-foreground">
                Page {currentPage} of {totalPages} ({filteredRegistrations.length} registrations)
              </div>
            </div>
          )}
          </>
        ) : (
          <Card className="text-center py-12">
            <CardContent>
              <p className="text-muted-foreground mb-4">You don't have any registrations yet</p>
              <Button onClick={() => window.location.href = '/participant/events'}>
                View Events
              </Button>
            </CardContent>
          </Card>
        )}
      </div>
    </AppLayout>
  );
}
