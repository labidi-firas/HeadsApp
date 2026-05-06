import { useState, useEffect, useMemo } from 'react';
import { AppLayout } from '@/components/layout/AppLayout';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from '@/components/ui/dialog';
import { Calendar, MapPin, CheckCircle, Clock, XCircle, Building2, Loader2, BadgeDollarSign, Pencil, ChevronLeft, ChevronRight, Filter } from 'lucide-react';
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
          <Badge className="bg-emerald-500/10 text-emerald-700 border-emerald-200 flex items-center gap-1.5 px-3 py-1">
            <CheckCircle className="w-3.5 h-3.5" />
            Confirmed
          </Badge>
        );
      case 'pending':
        return (
          <Badge className="bg-amber-500/10 text-amber-700 border-amber-200 flex items-center gap-1.5 px-3 py-1">
            <Clock className="w-3.5 h-3.5" />
            Pending
          </Badge>
        );
      case 'rejected':
      case 'cancelled':
        return (
          <Badge className="bg-rose-500/10 text-rose-700 border-rose-200 flex items-center gap-1.5 px-3 py-1">
            <XCircle className="w-3.5 h-3.5" />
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
          <Badge className="bg-blue-500/10 text-blue-700 border-blue-200 flex items-center gap-1.5 px-3 py-1">
            <BadgeDollarSign className="w-3.5 h-3.5" />
            Sponsored
          </Badge>
        );
      case 'pending':
        return (
          <Badge className="bg-slate-100 text-slate-600 border-slate-200 flex items-center gap-1.5 px-3 py-1">
            <Clock className="w-3.5 h-3.5" />
            Sponsorship Pending
          </Badge>
        );
      case 'rejected':
        return (
          <Badge className="bg-slate-50 text-slate-500 border-slate-200 flex items-center gap-1.5 px-3 py-1">
            <XCircle className="w-3.5 h-3.5" />
            Not Sponsored
          </Badge>
        );
      case 'none':
      default:
        return null;
    }
  };

  const formatDate = (dateDebut: string, dateFin: string) => {
    const startDate = new Date(dateDebut);
    const endDate = new Date(dateFin);
    
    const options: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'short', year: 'numeric' };
    
    if (startDate.toDateString() === endDate.toDateString()) {
      return startDate.toLocaleDateString('en-US', options);
    }
    
    return `${startDate.toLocaleDateString('en-US', { day: 'numeric', month: 'short' })} - ${endDate.toLocaleDateString('en-US', options)}`;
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
    if (status === 'confirmed') return 'bg-emerald-500 text-white';
    if (status === 'pending') return 'bg-amber-500 text-white';
    if (status === 'rejected') return 'bg-rose-500 text-white';
    return 'bg-slate-400 text-white';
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
      layoutVariant="participant-dashboard"
    >
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800&display=swap');
        
        .registrations-container {
          font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
          background: linear-gradient(135deg, #f8fafc 0%, #f1f5f9 100%);
          min-height: 100vh;
        }
        
        .stats-card {
          background: linear-gradient(135deg, #ffffff 0%, #f8fafc 100%);
          border: 1px solid #e2e8f0;
          border-radius: 20px;
          box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.05), 0 2px 4px -1px rgba(0, 0, 0, 0.03);
          transition: all 0.3s ease;
        }
        
        .stats-card:hover {
          box-shadow: 0 10px 15px -3px rgba(0, 0, 0, 0.08), 0 4px 6px -2px rgba(0, 0, 0, 0.04);
          transform: translateY(-2px);
        }
        
        .stat-item {
          background: linear-gradient(135deg, #f8fafc 0%, #ffffff 100%);
          border: 1px solid #e2e8f0;
          border-radius: 16px;
          padding: 1.25rem;
          transition: all 0.2s ease;
        }
        
        .stat-item:hover {
          border-color: #cbd5e1;
          transform: scale(1.02);
        }
        
        .registration-card {
          background: #ffffff;
          border: 1px solid #e2e8f0;
          border-radius: 16px;
          overflow: hidden;
          transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
          box-shadow: 0 1px 3px rgba(0, 0, 0, 0.05);
        }
        
        .registration-card:hover {
          box-shadow: 0 10px 25px -5px rgba(0, 0, 0, 0.1), 0 8px 10px -6px rgba(0, 0, 0, 0.04);
          transform: translateY(-4px);
          border-color: #cbd5e1;
        }
        
        .filter-button {
          transition: all 0.2s ease;
          font-weight: 500;
        }
        
        .filter-button:hover {
          transform: translateX(2px);
        }
        
        .calendar-day {
          transition: all 0.2s ease;
          position: relative;
        }
        
        .calendar-day:hover {
          background: #f1f5f9 !important;
        }
        
        .calendar-day.selected {
          background: #dbeafe !important;
          border: 2px solid #3b82f6;
        }
        
        .calendar-day.today {
          background: #fef3c7 !important;
        }
        
        .event-dot {
          width: 6px;
          height: 6px;
          border-radius: 50%;
          position: absolute;
          bottom: 4px;
          left: 50%;
          transform: translateX(-50%);
        }
        
        .status-indicator {
          width: 8px;
          height: 8px;
          border-radius: 50%;
          display: inline-block;
        }
        
        .pagination-button {
          transition: all 0.2s ease;
        }
        
        .pagination-button:hover:not(:disabled) {
          transform: scale(1.05);
        }
      `}</style>
      
      <div className="registrations-container p-6 space-y-6">
        {isLoading ? (
          <div className="flex items-center justify-center py-24">
            <div className="text-center space-y-4">
              <Loader2 className="w-12 h-12 animate-spin text-blue-600 mx-auto" />
              <p className="text-slate-600 font-medium">Loading your registrations...</p>
            </div>
          </div>
        ) : registrations.length > 0 ? (
          <>
            {/* Statistics Overview */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              <Card className="stats-card border-l-4 border-l-blue-500">
                <CardHeader className="pb-3">
                  <div className="flex items-center justify-between">
                    <CardDescription className="text-xs font-semibold uppercase tracking-wider text-slate-600">
                      Total Registrations
                    </CardDescription>
                    <Calendar className="w-5 h-5 text-blue-500" />
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="text-3xl font-bold text-slate-900">{stats.total}</div>
                  <p className="text-sm text-slate-500 mt-1">Active events</p>
                </CardContent>
              </Card>

              <Card className="stats-card border-l-4 border-l-emerald-500">
                <CardHeader className="pb-3">
                  <div className="flex items-center justify-between">
                    <CardDescription className="text-xs font-semibold uppercase tracking-wider text-slate-600">
                      Confirmed
                    </CardDescription>
                    <CheckCircle className="w-5 h-5 text-emerald-500" />
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="text-3xl font-bold text-emerald-700">{stats.confirmed}</div>
                  <p className="text-sm text-slate-500 mt-1">Ready to attend</p>
                </CardContent>
              </Card>

              <Card className="stats-card border-l-4 border-l-amber-500">
                <CardHeader className="pb-3">
                  <div className="flex items-center justify-between">
                    <CardDescription className="text-xs font-semibold uppercase tracking-wider text-slate-600">
                      Pending
                    </CardDescription>
                    <Clock className="w-5 h-5 text-amber-500" />
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="text-3xl font-bold text-amber-700">{stats.pending}</div>
                  <p className="text-sm text-slate-500 mt-1">Awaiting approval</p>
                </CardContent>
              </Card>

              <Card className="stats-card border-l-4 border-l-rose-500">
                <CardHeader className="pb-3">
                  <div className="flex items-center justify-between">
                    <CardDescription className="text-xs font-semibold uppercase tracking-wider text-slate-600">
                      Rejected
                    </CardDescription>
                    <XCircle className="w-5 h-5 text-rose-500" />
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="text-3xl font-bold text-rose-700">{stats.rejected}</div>
                  <p className="text-sm text-slate-500 mt-1">Not approved</p>
                </CardContent>
              </Card>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* Sidebar */}
              <aside className="lg:col-span-3 space-y-6">
                {/* Status Filter */}
                <Card className="stats-card">
                  <CardHeader className="pb-4">
                    <div className="flex items-center gap-2">
                      <Filter className="w-4 h-4 text-slate-600" />
                      <CardTitle className="text-base font-semibold">Filter by Status</CardTitle>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-2">
                    <Button
                      className={`w-full justify-between filter-button ${statusFilter === 'all' ? 'bg-blue-600 text-white hover:bg-blue-700' : 'bg-white text-slate-700 hover:bg-slate-50 border'}`}
                      onClick={() => setStatusFilter('all')}
                    >
                      <span className="flex items-center gap-2">
                        <span className="status-indicator bg-slate-400"></span>
                        All
                      </span>
                      <Badge variant="secondary" className="bg-slate-100 text-slate-700">{stats.total}</Badge>
                    </Button>
                    <Button
                      className={`w-full justify-between filter-button ${statusFilter === 'confirmed' ? 'bg-emerald-600 text-white hover:bg-emerald-700' : 'bg-white text-slate-700 hover:bg-slate-50 border'}`}
                      onClick={() => setStatusFilter('confirmed')}
                    >
                      <span className="flex items-center gap-2">
                        <span className="status-indicator bg-emerald-500"></span>
                        Confirmed
                      </span>
                      <Badge variant="secondary" className="bg-emerald-100 text-emerald-700">{stats.confirmed}</Badge>
                    </Button>
                    <Button
                      className={`w-full justify-between filter-button ${statusFilter === 'pending' ? 'bg-amber-600 text-white hover:bg-amber-700' : 'bg-white text-slate-700 hover:bg-slate-50 border'}`}
                      onClick={() => setStatusFilter('pending')}
                    >
                      <span className="flex items-center gap-2">
                        <span className="status-indicator bg-amber-500"></span>
                        Pending
                      </span>
                      <Badge variant="secondary" className="bg-amber-100 text-amber-700">{stats.pending}</Badge>
                    </Button>
                    <Button
                      className={`w-full justify-between filter-button ${statusFilter === 'rejected' ? 'bg-rose-600 text-white hover:bg-rose-700' : 'bg-white text-slate-700 hover:bg-slate-50 border'}`}
                      onClick={() => setStatusFilter('rejected')}
                    >
                      <span className="flex items-center gap-2">
                        <span className="status-indicator bg-rose-500"></span>
                        Rejected
                      </span>
                      <Badge variant="secondary" className="bg-rose-100 text-rose-700">{stats.rejected}</Badge>
                    </Button>
                  </CardContent>
                </Card>

                {/* Calendar */}
                <Card className="stats-card">
                  <CardHeader className="pb-3">
                    <CardTitle className="text-base font-semibold">Event Calendar</CardTitle>
                    <CardDescription className="text-xs">Your upcoming events</CardDescription>
                    
                    <div className="flex items-center gap-2 pt-3">
                      <Button
                        variant="outline"
                        size="sm"
                        className="h-8 w-8 p-0"
                        onClick={() => navigateCalendar('prev')}
                      >
                        <ChevronLeft className="w-4 h-4" />
                      </Button>
                      <div className="flex-1 text-center text-sm font-semibold text-slate-700">
                        {(selectedDate || new Date()).toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
                      </div>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-8 px-2 text-xs"
                        onClick={() => setSelectedDate(new Date())}
                      >
                        Today
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        className="h-8 w-8 p-0"
                        onClick={() => navigateCalendar('next')}
                      >
                        <ChevronRight className="w-4 h-4" />
                      </Button>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="rounded-lg border overflow-hidden bg-white">
                      <div className="grid grid-cols-7 bg-slate-50 border-b">
                        {dayLabels.map((label) => (
                          <div key={label} className="py-2 text-center text-[10px] font-semibold text-slate-600 uppercase">
                            {label.slice(0, 3)}
                          </div>
                        ))}
                      </div>
                      <div className="grid grid-cols-7">
                        {monthDays.map((day) => {
                          const events = getEventsForDate(day);
                          const isCurrentMonth = day.getMonth() === (selectedDate || new Date()).getMonth();
                          const isSelected = selectedDate ? hasSameDay(day, selectedDate) : false;
                          const isToday = hasSameDay(day, new Date());
                          
                          return (
                            <button
                              key={day.toISOString()}
                              type="button"
                              onClick={() => setSelectedDate(day)}
                              className={`calendar-day aspect-square p-1 text-xs font-medium border-r border-b hover:bg-slate-50 relative
                                ${isToday ? 'today' : ''}
                                ${isSelected ? 'selected' : ''}
                                ${!isCurrentMonth ? 'text-slate-300' : 'text-slate-700'}
                              `}
                            >
                              <span className={`inline-flex items-center justify-center w-6 h-6 rounded-full
                                ${isToday ? 'bg-amber-500 text-white font-semibold' : ''}
                                ${isSelected && !isToday ? 'bg-blue-500 text-white font-semibold' : ''}
                              `}>
                                {day.getDate()}
                              </span>
                              {events.length > 0 && (
                                <div className="absolute bottom-1 left-1/2 -translate-x-1/2 flex gap-0.5">
                                  {events.slice(0, 3).map((event) => (
                                    <div
                                      key={event.id}
                                      className={`w-1 h-1 rounded-full ${
                                        event.status === 'confirmed' ? 'bg-emerald-500' :
                                        event.status === 'pending' ? 'bg-amber-500' :
                                        event.status === 'rejected' ? 'bg-rose-500' : 'bg-slate-400'
                                      }`}
                                    />
                                  ))}
                                </div>
                              )}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                    
                    <div className="mt-4 space-y-2">
                      <p className="text-xs font-semibold text-slate-700">Legend</p>
                      <div className="flex flex-wrap gap-3 text-xs">
                        <div className="flex items-center gap-1.5">
                          <div className="w-2 h-2 rounded-full bg-emerald-500"></div>
                          <span className="text-slate-600">Confirmed</span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <div className="w-2 h-2 rounded-full bg-amber-500"></div>
                          <span className="text-slate-600">Pending</span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <div className="w-2 h-2 rounded-full bg-rose-500"></div>
                          <span className="text-slate-600">Rejected</span>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </aside>

              {/* Main Content */}
              <main className="lg:col-span-9 space-y-6">
                <Card className="stats-card">
                  <CardHeader>
                    <div className="flex items-center justify-between flex-wrap gap-4">
                      <div>
                        <CardTitle className="text-2xl font-bold text-slate-900">My Registrations</CardTitle>
                        <CardDescription className="mt-1">
                          Manage and track all your event registrations
                        </CardDescription>
                      </div>
                      <div className="flex items-center gap-3">
                        <Badge variant="outline" className="px-3 py-1.5 text-sm font-medium">
                          {filteredRegistrations.length} {statusFilter !== 'all' ? statusFilter : 'total'}
                        </Badge>
                        {totalPages > 1 && (
                          <Badge variant="outline" className="px-3 py-1.5 text-sm font-medium">
                            Page {currentPage} of {totalPages}
                          </Badge>
                        )}
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    {currentRegistrations.map((registration) => {
                      const status = getEffectiveRegistrationStatus(registration);
                      return (
                        <div
                          key={registration.id}
                          className="registration-card cursor-pointer"
                          onClick={() => openEditDialog(registration)}
                        >
                          <div className={`h-1.5 ${
                            status === 'confirmed' ? 'bg-gradient-to-r from-emerald-500 to-emerald-400' :
                            status === 'pending' ? 'bg-gradient-to-r from-amber-500 to-amber-400' :
                            status === 'rejected' ? 'bg-gradient-to-r from-rose-500 to-rose-400' :
                            'bg-gradient-to-r from-slate-400 to-slate-300'
                          }`} />
                          
                          <div className="p-6">
                            <div className="flex items-start justify-between gap-4 mb-4">
                              <div className="flex-1 min-w-0">
                                <h3 className="text-xl font-bold text-slate-900 mb-2">
                                  {registration.event?.nom || 'Event'}
                                </h3>
                                <div className="flex flex-wrap gap-2 mb-3">
                                  {getStatusBadge(status)}
                                  {registration.sponsorshipStatus && registration.sponsorshipStatus !== 'none' && getSponsorshipBadge(registration.sponsorshipStatus)}
                                </div>
                                <div className="space-y-2 text-sm text-slate-600">
                                  {registration.event && (
                                    <>
                                      <div className="flex items-center gap-2">
                                        <Calendar className="w-4 h-4 text-slate-400" />
                                        <span>{formatDate(registration.event.dateDebut, registration.event.dateFin)}</span>
                                      </div>
                                      {registration.event.location && (
                                        <div className="flex items-center gap-2">
                                          <MapPin className="w-4 h-4 text-slate-400" />
                                          <span>
                                            {typeof registration.event.location === 'string'
                                              ? registration.event.location
                                              : registration.event.location.address || 'Location not specified'}
                                          </span>
                                        </div>
                                      )}
                                    </>
                                  )}
                                </div>
                              </div>
                              
                              <Button
                                variant="outline"
                                size="sm"
                                className="shrink-0"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  openEditDialog(registration);
                                }}
                              >
                                <Pencil className="w-4 h-4 mr-2" />
                                Edit
                              </Button>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 p-4 bg-slate-50 rounded-lg">
                              <div>
                                <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">
                                  Function
                                </p>
                                <p className="text-sm font-medium text-slate-900">
                                  {registration.fonction || '-'}
                                </p>
                              </div>
                              <div>
                                <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">
                                  Specialty
                                </p>
                                <p className="text-sm font-medium text-slate-900">
                                  {registration.specialty || '-'}
                                </p>
                              </div>
                              <div>
                                <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">
                                  Institution
                                </p>
                                <p className="text-sm font-medium text-slate-900">
                                  {registration.institution || '-'}
                                </p>
                              </div>
                            </div>

                            {registration.sponsorshipStatus === 'approved' && registration.sponsorshipAmount != null && (
                              <div className="mt-4 p-4 bg-emerald-50 border border-emerald-200 rounded-lg">
                                <div className="flex items-center gap-2">
                                  <BadgeDollarSign className="w-5 h-5 text-emerald-600" />
                                  <div>
                                    <p className="text-xs font-semibold text-emerald-700 uppercase tracking-wider">
                                      Sponsorship Amount
                                    </p>
                                    <p className="text-lg font-bold text-emerald-800">
                                      {registration.sponsorshipAmount.toLocaleString('fr-DZ')} DA
                                    </p>
                                  </div>
                                </div>
                              </div>
                            )}

                            <div className="mt-4 pt-4 border-t flex items-center justify-between text-xs text-slate-500">
                              <span>
                                Registered {registration.createdAt ? new Date(registration.createdAt).toLocaleDateString('en-US', {
                                  day: 'numeric',
                                  month: 'long',
                                  year: 'numeric'
                                }) : '-'}
                              </span>
                              <span className="text-blue-600 font-medium">Click to edit details →</span>
                            </div>
                          </div>
                        </div>
                      );
                    })}

                    {/* Pagination */}
                    {totalPages > 1 && (
                      <div className="flex items-center justify-between pt-6 border-t">
                        <Button
                          variant="outline"
                          onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                          disabled={currentPage === 1}
                          className="pagination-button"
                        >
                          <ChevronLeft className="w-4 h-4 mr-2" />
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
                                  size="sm"
                                  variant={currentPage === page ? 'default' : 'outline'}
                                  onClick={() => setCurrentPage(page)}
                                  className="w-10 h-10 p-0 pagination-button"
                                >
                                  {page}
                                </Button>
                              );
                            }
                            if (page === currentPage - 2 || page === currentPage + 2) {
                              return <span key={page} className="text-slate-400 px-1">...</span>;
                            }
                            return null;
                          })}
                        </div>

                        <Button
                          variant="outline"
                          onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
                          disabled={currentPage === totalPages}
                          className="pagination-button"
                        >
                          Next
                          <ChevronRight className="w-4 h-4 ml-2" />
                        </Button>
                      </div>
                    )}
                  </CardContent>
                </Card>
              </main>
            </div>
          </>
        ) : (
          <Card className="stats-card border-dashed border-2">
            <CardContent className="flex flex-col items-center justify-center py-24 text-center">
              <div className="mb-6 rounded-full bg-slate-100 p-6">
                <Calendar className="w-12 h-12 text-slate-400" />
              </div>
              <h2 className="text-2xl font-bold text-slate-900 mb-2">No registrations yet</h2>
              <p className="max-w-md text-slate-600 mb-6">
                You haven't registered for any events yet. Explore upcoming events and start your journey.
              </p>
              <Button 
                className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-2"
                onClick={() => window.location.href = '/participant/events'}
              >
                Browse Events
              </Button>
            </CardContent>
          </Card>
        )}
      </div>

      {/* Edit Registration Dialog */}
      <Dialog open={!!editingRegistration} onOpenChange={(open) => { if (!open) setEditingRegistration(null); }}>
        <DialogContent className="sm:max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-xl font-bold">Edit Registration Details</DialogTitle>
            <DialogDescription>
              Update your information for <strong className="text-slate-900">{editingRegistration?.event?.nom}</strong>
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-5 py-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="edit-phone" className="text-sm font-semibold text-slate-700">
                  Phone Number
                </Label>
                <Input
                  id="edit-phone"
                  value={editForm.phone}
                  onChange={(e) => setEditForm(prev => ({ ...prev, phone: e.target.value }))}
                  placeholder="Your phone number"
                  className="border-slate-300"
                />
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="edit-specialty" className="text-sm font-semibold text-slate-700">
                  Specialty
                </Label>
                <Input
                  id="edit-specialty"
                  value={editForm.specialty}
                  onChange={(e) => setEditForm(prev => ({ ...prev, specialty: e.target.value }))}
                  placeholder="Your specialty"
                  className="border-slate-300"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="edit-fonction" className="text-sm font-semibold text-slate-700">
                  Function / Position
                </Label>
                <Input
                  id="edit-fonction"
                  value={editForm.fonction}
                  onChange={(e) => setEditForm(prev => ({ ...prev, fonction: e.target.value }))}
                  placeholder="Your function"
                  className="border-slate-300"
                />
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="edit-institution" className="text-sm font-semibold text-slate-700">
                  Institution
                </Label>
                <Input
                  id="edit-institution"
                  value={editForm.institution}
                  onChange={(e) => setEditForm(prev => ({ ...prev, institution: e.target.value }))}
                  placeholder="Your institution"
                  className="border-slate-300"
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="edit-motivation" className="text-sm font-semibold text-slate-700">
                Motivation
              </Label>
              <Textarea
                id="edit-motivation"
                value={editForm.motivation}
                onChange={(e) => setEditForm(prev => ({ ...prev, motivation: e.target.value }))}
                placeholder="Your motivation for attending"
                rows={4}
                className="border-slate-300"
              />
            </div>

            {editingRegistration && parseProgrammeSessions(editingRegistration.event?.programme).length > 0 && (
              <div className="space-y-3">
                <Label className="text-sm font-semibold text-slate-700">
                  Programme Selection
                </Label>
                <div className="max-h-64 overflow-y-auto space-y-2 rounded-lg border border-slate-300 p-4 bg-slate-50">
                  {parseProgrammeSessions(editingRegistration.event?.programme).map((session) => {
                    const checked = editForm.selectedProgramme.includes(session.raw);
                    return (
                      <label
                        key={session.raw}
                        className={`flex items-start gap-3 p-3 rounded-lg border-2 cursor-pointer transition-all ${
                          checked
                            ? 'border-blue-500 bg-blue-50'
                            : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleSelectedProgramme(session.raw)}
                          className="mt-1 w-4 h-4"
                        />
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-semibold text-slate-900 mb-1">
                            {session.title}
                          </p>
                          <div className="flex flex-wrap gap-2 text-xs text-slate-600">
                            {session.day && <span className="px-2 py-0.5 bg-slate-100 rounded">{session.day}</span>}
                            {session.timeRange && <span className="px-2 py-0.5 bg-slate-100 rounded">{session.timeRange}</span>}
                            {session.speaker && <span className="px-2 py-0.5 bg-blue-100 text-blue-700 rounded">👤 {session.speaker}</span>}
                            {session.room && <span className="px-2 py-0.5 bg-purple-100 text-purple-700 rounded">📍 {session.room}</span>}
                          </div>
                        </div>
                      </label>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
          
          <DialogFooter className="gap-2">
            <Button
              variant="outline"
              onClick={() => setEditingRegistration(null)}
              disabled={isSaving}
              className="px-6"
            >
              Cancel
            </Button>
            <Button
              onClick={handleSave}
              disabled={isSaving}
              className="bg-blue-600 hover:bg-blue-700 text-white px-6"
            >
              {isSaving && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
              {isSaving ? 'Saving...' : 'Save Changes'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </AppLayout>
  );
}