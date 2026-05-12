import { useState, useEffect, useMemo } from 'react';
import { AppLayout } from '@/components/layout/AppLayout';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Calendar, MapPin, CheckCircle, Clock, XCircle, Loader2, BadgeDollarSign, Pencil, ChevronLeft, ChevronRight, Filter } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { getMyRegistrations, updateRegistration, EventRegistration } from '@/lib/api/events';
import { toast } from 'sonner';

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
      const session: ProgrammeSession = { raw, day: '', timeRange: '', title: raw, speaker: '', room: '', notes: '' };
      const [leftPart, ...rightParts] = raw.split(' - ');
      if (rightParts.length === 0) return session;
      const rightJoined = rightParts.join(' - ');
      const timeMatch = leftPart.match(/\b\d{1,2}:\d{2}\s*-\s*\d{1,2}:\d{2}\b/);
      if (timeMatch) { session.timeRange = timeMatch[0]; session.day = leftPart.replace(timeMatch[0], '').trim(); }
      else { session.day = leftPart.trim(); }
      const rightSegments = rightJoined.split('|').map((s) => s.trim()).filter(Boolean);
      if (rightSegments.length > 0) session.title = rightSegments[0];
      rightSegments.slice(1).forEach((segment) => {
        if (segment.toLowerCase().startsWith('speaker:')) session.speaker = segment.replace(/^speaker:\s*/i, '').trim();
        else if (segment.toLowerCase().startsWith('room:')) session.room = segment.replace(/^room:\s*/i, '').trim();
        else if (segment.toLowerCase().startsWith('notes:')) session.notes = segment.replace(/^notes:\s*/i, '').trim();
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
  const [editingRegistration, setEditingRegistration] = useState<EventRegistration | null>(null);
  const [editForm, setEditForm] = useState({ phone: '', institution: '', motivation: '', specialty: '', fonction: '', selectedProgramme: [] as string[] });
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    const fetchRegistrations = async () => {
      if (!user?.id) return;
      try {
        setIsLoading(true);
        const data = await getMyRegistrations(user.id, user.email);
        setRegistrations(data);
      } catch (error: any) {
        toast.error('Error loading registrations');
      } finally {
        setIsLoading(false);
      }
    };
    fetchRegistrations();
  }, [user]);

  const normalizeRegistrationStatus = (status?: string): 'confirmed' | 'pending' | 'rejected' | 'other' => {
    const n = (status || '').toLowerCase();
    if (n === 'approved' || n === 'confirmed') return 'confirmed';
    if (n === 'pending') return 'pending';
    if (n === 'rejected' || n === 'cancelled') return 'rejected';
    return 'other';
  };

  const getEffectiveRegistrationStatus = (registration: EventRegistration): 'confirmed' | 'pending' | 'rejected' | 'other' => {
    const s = normalizeRegistrationStatus(registration.sponsorshipStatus);
    return s !== 'other' ? s : normalizeRegistrationStatus(registration.status);
  };

  const stats = useMemo(() => ({
    total: registrations.length,
    confirmed: registrations.filter(r => getEffectiveRegistrationStatus(r) === 'confirmed').length,
    pending: registrations.filter(r => getEffectiveRegistrationStatus(r) === 'pending').length,
    rejected: registrations.filter(r => getEffectiveRegistrationStatus(r) === 'rejected').length,
  }), [registrations]);

  const filteredRegistrations = useMemo(() => {
    if (statusFilter === 'all') return registrations;
    return registrations.filter(r => getEffectiveRegistrationStatus(r) === statusFilter);
  }, [registrations, statusFilter]);

  useEffect(() => { setCurrentPage(1); }, [statusFilter]);

  const totalPages = Math.ceil(filteredRegistrations.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const currentRegistrations = filteredRegistrations.slice(startIndex, startIndex + itemsPerPage);

  const formatDate = (dateDebut: string, dateFin: string) => {
    const s = new Date(dateDebut), e = new Date(dateFin);
    const opts: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'short', year: 'numeric' };
    if (s.toDateString() === e.toDateString()) return s.toLocaleDateString('en-US', opts);
    return `${s.toLocaleDateString('en-US', { day: 'numeric', month: 'short' })} – ${e.toLocaleDateString('en-US', opts)}`;
  };

  const hasSameDay = (l: Date, r: Date) => l.getFullYear() === r.getFullYear() && l.getMonth() === r.getMonth() && l.getDate() === r.getDate();
  const addDays = (date: Date, days: number) => { const n = new Date(date); n.setDate(n.getDate() + days); return n; };
  const startOfMonth = (date: Date) => new Date(date.getFullYear(), date.getMonth(), 1);
  const endOfMonth = (date: Date) => new Date(date.getFullYear(), date.getMonth() + 1, 0);
  const dayLabels = ['Su','Mo','Tu','We','Th','Fr','Sa'];

  const calendarEvents = useMemo(() => registrations
    .filter(r => r.event?.dateDebut)
    .map(r => ({
      id: r.id,
      status: getEffectiveRegistrationStatus(r),
      start: new Date(r.event!.dateDebut),
      end: r.event?.dateFin ? new Date(r.event.dateFin) : new Date(r.event!.dateDebut),
    })), [registrations]);

  const monthDays = useMemo(() => {
    const base = selectedDate || new Date();
    const ms = startOfMonth(base), me = endOfMonth(base);
    const gs = addDays(ms, -ms.getDay()), ge = addDays(me, 6 - me.getDay());
    const days: Date[] = [];
    let c = new Date(gs);
    while (c <= ge) { days.push(new Date(c)); c = addDays(c, 1); }
    return days;
  }, [selectedDate]);

  const getEventsForDate = (date: Date) => calendarEvents.filter(e => hasSameDay(e.start, date));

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
    setSelectedDate(new Date(base.getFullYear(), base.getMonth() + (direction === 'next' ? 1 : -1), 1));
  };

  const toggleSelectedProgramme = (sessionRaw: string) => {
    setEditForm(prev => ({
      ...prev,
      selectedProgramme: prev.selectedProgramme.includes(sessionRaw)
        ? prev.selectedProgramme.filter(item => item !== sessionRaw)
        : [...prev.selectedProgramme, sessionRaw],
    }));
  };

  const STATUS_CONFIG = {
    confirmed: { color: '#15803d', bg: '#dcfce7', border: '#86efac', icon: <CheckCircle style={{ width:12,height:12 }}/>, label: 'Confirmed' },
    pending:   { color: '#92400e', bg: '#fef3c7', border: '#fde68a', icon: <Clock style={{ width:12,height:12 }}/>, label: 'Pending' },
    rejected:  { color: '#be123c', bg: '#fee2e2', border: '#fca5a5', icon: <XCircle style={{ width:12,height:12 }}/>, label: 'Rejected' },
    other:     { color: '#475569', bg: '#f1f5f9', border: '#e2e8f0', icon: null, label: 'Other' },
  };

  return (
    <AppLayout title="My Registrations" subtitle="Track your registrations, sponsorship status, and event schedule" layoutVariant="participant-dashboard">
      <style>{`
        .reg-card { transition: transform 0.2s ease, box-shadow 0.2s ease, border-color 0.2s ease; }
        .reg-card:hover { transform: translateY(-3px); box-shadow: 0 10px 28px rgba(124,58,237,0.14) !important; border-color: rgba(124,58,237,0.22) !important; }
        .reg-filter-btn { transition: all 0.18s ease; }
        .reg-filter-btn:hover { background: rgba(124,58,237,0.05) !important; }
        .reg-edit-btn { transition: all 0.18s ease; }
        .reg-edit-btn:hover { background: rgba(124,58,237,0.08) !important; border-color: #7c3aed !important; }
        .reg-cal-day { transition: background 0.15s; }
        .reg-cal-day:hover { background: rgba(124,58,237,0.06) !important; }
        .reg-pro input, .reg-pro textarea { background: white !important; border-color: rgba(124,58,237,0.25) !important; color: #0f172a !important; }
        .reg-pro input::placeholder, .reg-pro textarea::placeholder { color: #94a3b8 !important; }
        @keyframes regFadeUp { from{opacity:0;transform:translateY(12px);}to{opacity:1;transform:translateY(0);} }
        @keyframes regSpin { from{transform:rotate(0deg);}to{transform:rotate(360deg);} }
      `}</style>

      <div className="reg-pro" style={{ display: 'flex', flexDirection: 'column', gap: 0 }}>

        {isLoading ? (
          <div style={{ display:'flex',flexDirection:'column',alignItems:'center',justifyContent:'center',padding:'80px 0',gap:14 }}>
            <Loader2 style={{ width:36,height:36,color:'#7c3aed',animation:'regSpin 1s linear infinite' }} />
            <p style={{ color:'#64748b',fontWeight:500,fontSize:14,margin:0 }}>Loading your registrations…</p>
          </div>

        ) : registrations.length > 0 ? (
          <>
            {/* ── HERO BANNER ── */}
            <div style={{ background:'linear-gradient(135deg,#1e0a4a 0%,#4c1d95 38%,#7c3aed 78%,#6d28d9 100%)', borderRadius:20, padding:'28px 32px', marginBottom:24, position:'relative', overflow:'hidden', boxShadow:'0 8px 32px rgba(124,58,237,0.28)' }}>
              <div style={{ position:'absolute',top:'-30%',right:'-5%',width:300,height:300,borderRadius:'50%',background:'radial-gradient(circle,rgba(196,181,253,.18) 0%,transparent 70%)',pointerEvents:'none' }} />
              <div style={{ position:'relative',zIndex:1,display:'flex',flexWrap:'wrap',alignItems:'center',justifyContent:'space-between',gap:20 }}>
                <div>
                  <p style={{ color:'#c4b5fd',fontSize:10,fontWeight:700,letterSpacing:'.12em',textTransform:'uppercase',margin:'0 0 6px' }}>Dashboard</p>
                  <h2 style={{ color:'white',fontSize:26,fontWeight:900,margin:'0 0 4px',letterSpacing:'-0.3px' }}>My Registrations</h2>
                  <p style={{ color:'rgba(226,232,240,0.72)',fontSize:13,margin:0 }}>Track your event registrations and sponsorship status</p>
                </div>
                <div style={{ display:'grid',gridTemplateColumns:'repeat(4,1fr)',gap:10 }}>
                  {[
                    { val:stats.total, label:'Total', color:'#c4b5fd', icon:<Calendar style={{ width:14,height:14 }}/> },
                    { val:stats.confirmed, label:'Confirmed', color:'#6ee7b7', icon:<CheckCircle style={{ width:14,height:14 }}/> },
                    { val:stats.pending, label:'Pending', color:'#fde68a', icon:<Clock style={{ width:14,height:14 }}/> },
                    { val:stats.rejected, label:'Rejected', color:'#fca5a5', icon:<XCircle style={{ width:14,height:14 }}/> },
                  ].map((s,i)=>(
                    <div key={i} style={{ background:'rgba(255,255,255,0.12)',border:'1px solid rgba(255,255,255,0.2)',borderRadius:12,padding:'12px 14px',minWidth:80,textAlign:'center' }}>
                      <div style={{ display:'flex',alignItems:'center',justifyContent:'center',gap:5,marginBottom:2 }}>
                        <span style={{ color:s.color,opacity:0.8,display:'flex' }}>{s.icon}</span>
                        <p style={{ color:s.color,fontWeight:800,fontSize:26,margin:0,lineHeight:1 }}>{s.val}</p>
                      </div>
                      <p style={{ color:'rgba(226,232,240,0.65)',fontSize:10,fontWeight:600,margin:0,textTransform:'uppercase',letterSpacing:'.05em' }}>{s.label}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* ── MAIN LAYOUT ── */}
            <div style={{ display:'grid',gridTemplateColumns:'252px 1fr',gap:20,alignItems:'start' }}>

              {/* ── LEFT SIDEBAR ── */}
              <div style={{ display:'flex',flexDirection:'column',gap:16,position:'sticky',top:24,maxHeight:'calc(100vh - 112px)',overflowY:'auto' }}>

                {/* Filter card */}
                <div style={{ background:'white',border:'1px solid rgba(124,58,237,0.1)',borderRadius:16,padding:'18px',boxShadow:'0 2px 10px rgba(124,58,237,0.06)' }}>
                  <div style={{ display:'flex',alignItems:'center',gap:7,marginBottom:14 }}>
                    <div style={{ width:28,height:28,borderRadius:8,background:'rgba(124,58,237,0.1)',display:'flex',alignItems:'center',justifyContent:'center' }}>
                      <Filter style={{ width:14,height:14,color:'#7c3aed' }} />
                    </div>
                    <h3 style={{ color:'#0f172a',fontWeight:700,fontSize:13,margin:0 }}>Filter by Status</h3>
                  </div>
                  <div style={{ display:'flex',flexDirection:'column',gap:7 }}>
                    {([
                      { key:'all', label:'All Registrations', count:stats.total, dot:'#7c3aed', activeBg:'rgba(124,58,237,0.08)', activeBorder:'#7c3aed', activeColor:'#6d28d9' },
                      { key:'confirmed', label:'Confirmed', count:stats.confirmed, dot:'#10b981', activeBg:'rgba(16,185,129,0.08)', activeBorder:'#10b981', activeColor:'#065f46' },
                      { key:'pending', label:'Pending', count:stats.pending, dot:'#f59e0b', activeBg:'rgba(245,158,11,0.08)', activeBorder:'#f59e0b', activeColor:'#92400e' },
                      { key:'rejected', label:'Rejected', count:stats.rejected, dot:'#ef4444', activeBg:'rgba(239,68,68,0.08)', activeBorder:'#ef4444', activeColor:'#be123c' },
                    ] as const).map(f => {
                      const active = statusFilter === f.key;
                      return (
                        <button
                          key={f.key}
                          onClick={() => setStatusFilter(f.key)}
                          className="reg-filter-btn"
                          style={{ width:'100%',display:'flex',alignItems:'center',justifyContent:'space-between',padding:'9px 11px',borderRadius:10,border:`1.5px solid ${active ? f.activeBorder : '#f1f5f9'}`,background:active ? f.activeBg : 'transparent',cursor:'pointer',fontWeight:600,fontSize:12,color:active ? f.activeColor : '#64748b' }}
                        >
                          <span style={{ display:'flex',alignItems:'center',gap:7 }}>
                            <span style={{ width:7,height:7,borderRadius:'50%',background:f.dot,flexShrink:0 }} />
                            {f.label}
                          </span>
                          <span style={{ background:active ? f.dot : '#f1f5f9',color:active ? 'white' : '#94a3b8',borderRadius:100,padding:'2px 7px',fontSize:10,fontWeight:700,minWidth:20,textAlign:'center' }}>
                            {f.count}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Calendar card */}
                <div style={{ background:'white',border:'1px solid rgba(124,58,237,0.1)',borderRadius:16,padding:'18px',boxShadow:'0 2px 10px rgba(124,58,237,0.06)' }}>
                  <div style={{ display:'flex',alignItems:'center',justifyContent:'space-between',marginBottom:12 }}>
                    <h3 style={{ color:'#0f172a',fontWeight:700,fontSize:13,margin:0 }}>Event Calendar</h3>
                    <button onClick={() => setSelectedDate(new Date())} style={{ background:'rgba(124,58,237,0.08)',border:'none',borderRadius:6,padding:'3px 8px',fontSize:10,fontWeight:700,color:'#7c3aed',cursor:'pointer' }}>Today</button>
                  </div>

                  <div style={{ display:'flex',alignItems:'center',justifyContent:'space-between',marginBottom:10 }}>
                    <button onClick={() => navigateCalendar('prev')} style={{ width:26,height:26,borderRadius:7,border:'1px solid #e2e8f0',background:'transparent',cursor:'pointer',display:'flex',alignItems:'center',justifyContent:'center' }}>
                      <ChevronLeft style={{ width:13,height:13,color:'#64748b' }} />
                    </button>
                    <span style={{ color:'#0f172a',fontWeight:700,fontSize:12 }}>
                      {(selectedDate || new Date()).toLocaleDateString('en-US', { month: 'short', year: 'numeric' })}
                    </span>
                    <button onClick={() => navigateCalendar('next')} style={{ width:26,height:26,borderRadius:7,border:'1px solid #e2e8f0',background:'transparent',cursor:'pointer',display:'flex',alignItems:'center',justifyContent:'center' }}>
                      <ChevronRight style={{ width:13,height:13,color:'#64748b' }} />
                    </button>
                  </div>

                  <div style={{ borderRadius:10,overflow:'hidden',border:'1px solid #f1f5f9' }}>
                    <div style={{ display:'grid',gridTemplateColumns:'repeat(7,1fr)',background:'#fafafa',borderBottom:'1px solid #f1f5f9' }}>
                      {dayLabels.map((d,i) => (
                        <div key={i} style={{ padding:'5px 0',textAlign:'center',fontSize:9,fontWeight:700,color:'#94a3b8',textTransform:'uppercase' }}>{d}</div>
                      ))}
                    </div>
                    <div style={{ display:'grid',gridTemplateColumns:'repeat(7,1fr)' }}>
                      {monthDays.map(day => {
                        const evs = getEventsForDate(day);
                        const isCurrentMonth = day.getMonth() === (selectedDate || new Date()).getMonth();
                        const isSelected = selectedDate ? hasSameDay(day, selectedDate) : false;
                        const isToday = hasSameDay(day, new Date());
                        return (
                          <button
                            key={day.toISOString()}
                            onClick={() => setSelectedDate(day)}
                            className="reg-cal-day"
                            style={{ aspectRatio:'1',border:`1px solid ${isSelected ? 'rgba(124,58,237,0.35)' : '#f8fafc'}`,background:isSelected ? 'rgba(124,58,237,0.07)' : isToday ? '#fef9c3' : 'white',cursor:'pointer',position:'relative',display:'flex',flexDirection:'column',alignItems:'center',justifyContent:'center',padding:2 }}
                          >
                            <span style={{ fontSize:10,fontWeight:isSelected||isToday?700:400,color:!isCurrentMonth?'#e2e8f0':isSelected?'#7c3aed':isToday?'#b45309':'#475569',width:20,height:20,display:'flex',alignItems:'center',justifyContent:'center',borderRadius:'50%',background:isToday?'#fde68a':'transparent' }}>
                              {day.getDate()}
                            </span>
                            {evs.length > 0 && (
                              <div style={{ position:'absolute',bottom:2,left:'50%',transform:'translateX(-50%)',display:'flex',gap:2 }}>
                                {evs.slice(0,3).map(ev => (
                                  <div key={ev.id} style={{ width:3,height:3,borderRadius:'50%',background:ev.status==='confirmed'?'#10b981':ev.status==='pending'?'#f59e0b':'#ef4444' }} />
                                ))}
                              </div>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div style={{ marginTop:10,display:'flex',flexWrap:'wrap',gap:'6px 12px' }}>
                    {[{c:'#10b981',l:'Confirmed'},{c:'#f59e0b',l:'Pending'},{c:'#ef4444',l:'Rejected'}].map(lg=>(
                      <div key={lg.l} style={{ display:'flex',alignItems:'center',gap:4 }}>
                        <div style={{ width:6,height:6,borderRadius:'50%',background:lg.c }} />
                        <span style={{ fontSize:10,color:'#94a3b8',fontWeight:500 }}>{lg.l}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* ── RIGHT MAIN ── */}
              <div style={{ display:'flex',flexDirection:'column',gap:14 }}>

                {/* Section header */}
                <div style={{ display:'flex',alignItems:'center',justifyContent:'space-between',flexWrap:'wrap',gap:10 }}>
                  <div>
                    <h3 style={{ color:'#0f172a',fontWeight:700,fontSize:17,margin:0 }}>
                      {statusFilter === 'all' ? 'All Registrations' : `${statusFilter.charAt(0).toUpperCase()}${statusFilter.slice(1)} Registrations`}
                    </h3>
                    <p style={{ color:'#94a3b8',fontSize:12,margin:'2px 0 0' }}>{filteredRegistrations.length} registration{filteredRegistrations.length !== 1 ? 's' : ''}</p>
                  </div>
                  {totalPages > 1 && (
                    <span style={{ background:'rgba(124,58,237,0.07)',color:'#7c3aed',border:'1px solid rgba(124,58,237,0.18)',borderRadius:100,padding:'4px 12px',fontSize:12,fontWeight:600 }}>
                      Page {currentPage} / {totalPages}
                    </span>
                  )}
                </div>

                {/* Empty filtered state */}
                {filteredRegistrations.length === 0 && (
                  <div style={{ display:'flex',flexDirection:'column',alignItems:'center',justifyContent:'center',padding:'52px 0',textAlign:'center',background:'white',border:'1px solid rgba(124,58,237,0.09)',borderRadius:16,boxShadow:'0 2px 10px rgba(124,58,237,0.05)',animation:'regFadeUp .3s ease' }}>
                    <div style={{ width:56,height:56,borderRadius:16,background:'linear-gradient(135deg,#f5f3ff,#ede9fe)',display:'flex',alignItems:'center',justifyContent:'center',marginBottom:16 }}>
                      <Filter style={{ width:24,height:24,color:'#a78bfa' }} />
                    </div>
                    <h3 style={{ color:'#0f172a',fontWeight:700,fontSize:16,margin:'0 0 6px' }}>No results</h3>
                    <p style={{ color:'#94a3b8',fontSize:13,margin:'0 0 18px' }}>No registrations match the selected filter.</p>
                    <button
                      onClick={() => setStatusFilter('all')}
                      style={{ background:'linear-gradient(135deg,#7c3aed,#a855f7)',color:'white',border:'none',borderRadius:10,padding:'8px 20px',cursor:'pointer',fontWeight:600,fontSize:13 }}
                    >Clear filter</button>
                  </div>
                )}

                {/* Registration cards */}
                {currentRegistrations.map((registration, idx) => {
                  const status = getEffectiveRegistrationStatus(registration);
                  const sc = STATUS_CONFIG[status];
                  const barColor = status === 'confirmed' ? '#10b981' : status === 'pending' ? '#f59e0b' : status === 'rejected' ? '#ef4444' : '#94a3b8';
                  return (
                    <div
                      key={registration.id}
                      className="reg-card"
                      onClick={() => openEditDialog(registration)}
                      style={{ background:'white',border:'1px solid rgba(124,58,237,0.09)',borderRadius:16,overflow:'hidden',cursor:'pointer',boxShadow:'0 2px 10px rgba(124,58,237,0.05)',animation:`regFadeUp .35s ease ${idx * 0.05}s both` }}
                    >
                      <div style={{ height:3,background:`linear-gradient(90deg,${barColor},${barColor}88)` }} />
                      <div style={{ padding:'20px 22px' }}>

                        {/* Top row: title + edit */}
                        <div style={{ display:'flex',alignItems:'flex-start',justifyContent:'space-between',gap:14,marginBottom:12 }}>
                          <div style={{ flex:1,minWidth:0 }}>
                            <h3 style={{ color:'#0f172a',fontWeight:800,fontSize:17,margin:'0 0 8px',lineHeight:1.3 }}>
                              {registration.event?.nom || 'Event'}
                            </h3>
                            <div style={{ display:'flex',flexWrap:'wrap',gap:7,marginBottom:10 }}>
                              <span style={{ display:'inline-flex',alignItems:'center',gap:5,background:sc.bg,color:sc.color,border:`1px solid ${sc.border}`,borderRadius:100,padding:'4px 10px',fontSize:12,fontWeight:700 }}>
                                {sc.icon} {sc.label}
                              </span>
                              {registration.sponsorshipStatus && registration.sponsorshipStatus !== 'none' && (
                                <span style={{ display:'inline-flex',alignItems:'center',gap:5,background:registration.sponsorshipStatus==='approved'?'#dbeafe':'#f8fafc',color:registration.sponsorshipStatus==='approved'?'#1d4ed8':'#64748b',border:`1px solid ${registration.sponsorshipStatus==='approved'?'#bfdbfe':'#e2e8f0'}`,borderRadius:100,padding:'4px 10px',fontSize:12,fontWeight:700 }}>
                                  <BadgeDollarSign style={{ width:12,height:12 }} />
                                  {registration.sponsorshipStatus==='approved'?'Sponsored':registration.sponsorshipStatus==='pending'?'Sponsorship Pending':'Not Sponsored'}
                                </span>
                              )}
                            </div>
                            {registration.event && (
                              <div style={{ display:'flex',flexWrap:'wrap',gap:'5px 16px' }}>
                                <span style={{ display:'flex',alignItems:'center',gap:5,fontSize:12,color:'#64748b' }}>
                                  <Calendar style={{ width:12,height:12,color:'#7c3aed' }} />
                                  {formatDate(registration.event.dateDebut, registration.event.dateFin)}
                                </span>
                                {registration.event.location && (
                                  <span style={{ display:'flex',alignItems:'center',gap:5,fontSize:12,color:'#64748b' }}>
                                    <MapPin style={{ width:12,height:12,color:'#7c3aed' }} />
                                    {typeof registration.event.location === 'string' ? registration.event.location : (registration.event.location as any).address || 'Location TBD'}
                                  </span>
                                )}
                              </div>
                            )}
                          </div>
                          <button
                            className="reg-edit-btn"
                            onClick={e => { e.stopPropagation(); openEditDialog(registration); }}
                            style={{ display:'flex',alignItems:'center',gap:5,background:'transparent',border:'1.5px solid rgba(124,58,237,0.22)',borderRadius:10,padding:'7px 13px',cursor:'pointer',color:'#7c3aed',fontWeight:600,fontSize:12,flexShrink:0 }}
                          >
                            <Pencil style={{ width:12,height:12 }} /> Edit
                          </button>
                        </div>

                        {/* Details grid */}
                        <div style={{ display:'grid',gridTemplateColumns:'repeat(3,1fr)',gap:10,background:'#fafafa',borderRadius:11,padding:'11px 14px',border:'1px solid #f1f5f9' }}>
                          {[
                            { label:'Function', value:registration.fonction },
                            { label:'Specialty', value:registration.specialty },
                            { label:'Institution', value:registration.institution },
                          ].map((d,i) => (
                            <div key={i}>
                              <p style={{ fontSize:9,fontWeight:700,color:'#94a3b8',textTransform:'uppercase',letterSpacing:'.07em',margin:'0 0 3px' }}>{d.label}</p>
                              <p style={{ fontSize:12,fontWeight:600,color:d.value?'#0f172a':'#cbd5e1',margin:0 }}>{d.value || '—'}</p>
                            </div>
                          ))}
                        </div>

                        {/* Sponsorship amount */}
                        {registration.sponsorshipStatus === 'approved' && registration.sponsorshipAmount != null && (
                          <div style={{ marginTop:10,background:'#f0fdf4',border:'1px solid #bbf7d0',borderRadius:10,padding:'11px 14px',display:'flex',alignItems:'center',gap:9 }}>
                            <BadgeDollarSign style={{ width:17,height:17,color:'#16a34a' }} />
                            <div>
                              <p style={{ fontSize:9,fontWeight:700,color:'#15803d',textTransform:'uppercase',letterSpacing:'.07em',margin:0 }}>Sponsorship Amount</p>
                              <p style={{ fontSize:15,fontWeight:800,color:'#14532d',margin:0 }}>{registration.sponsorshipAmount.toLocaleString('fr-DZ')} DA</p>
                            </div>
                          </div>
                        )}

                        {/* Footer */}
                        <div style={{ marginTop:12,paddingTop:10,borderTop:'1px solid #f1f5f9',display:'flex',alignItems:'center',justifyContent:'space-between' }}>
                          <span style={{ fontSize:11,color:'#94a3b8' }}>
                            Registered {registration.createdAt ? new Date(registration.createdAt).toLocaleDateString('en-US', { day:'numeric',month:'long',year:'numeric' }) : '—'}
                          </span>
                          <span style={{ display:'flex',alignItems:'center',gap:4,fontSize:11,color:'#a78bfa',fontWeight:500 }}>
                            <Pencil style={{ width:10,height:10 }}/> Edit details
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                })}

                {/* Pagination */}
                {totalPages > 1 && (
                  <div style={{ display:'flex',alignItems:'center',justifyContent:'space-between',paddingTop:6 }}>
                    <button
                      onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                      disabled={currentPage === 1}
                      style={{ display:'flex',alignItems:'center',gap:6,background:'white',border:'1.5px solid #e2e8f0',borderRadius:10,padding:'8px 16px',cursor:currentPage===1?'not-allowed':'pointer',opacity: currentPage === 1 ? 0.4 : 1,fontWeight:600,fontSize:13,color:'#475569' }}
                    >
                      <ChevronLeft style={{ width:14,height:14 }} /> Previous
                    </button>
                    <div style={{ display:'flex',gap:5 }}>
                      {Array.from({ length: totalPages }, (_, i) => i + 1).map(page => {
                        if (page === 1 || page === totalPages || (page >= currentPage - 1 && page <= currentPage + 1)) {
                          return (
                            <button
                              key={page}
                              onClick={() => setCurrentPage(page)}
                              style={{ width:34,height:34,borderRadius:9,border:currentPage===page?'none':'1.5px solid #e2e8f0',background:currentPage===page?'linear-gradient(135deg,#7c3aed,#a855f7)':'white',color:currentPage===page?'white':'#475569',fontWeight:700,fontSize:13,cursor:'pointer',boxShadow:currentPage===page?'0 4px 12px rgba(124,58,237,.3)':'none' }}
                            >{page}</button>
                          );
                        }
                        if (page === currentPage - 2 || page === currentPage + 2)
                          return <span key={page} style={{ color:'#94a3b8',fontSize:13,display:'flex',alignItems:'center' }}>…</span>;
                        return null;
                      })}
                    </div>
                    <button
                      onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                      disabled={currentPage === totalPages}
                      style={{ display:'flex',alignItems:'center',gap:6,background:'white',border:'1.5px solid #e2e8f0',borderRadius:10,padding:'8px 16px',cursor:currentPage===totalPages?'not-allowed':'pointer',opacity: currentPage === totalPages ? 0.4 : 1,fontWeight:600,fontSize:13,color:'#475569' }}
                    >
                      Next <ChevronRight style={{ width:14,height:14 }} />
                    </button>
                  </div>
                )}
              </div>
            </div>
          </>

        ) : (
          /* ── EMPTY STATE ── */
          <div style={{ display:'flex',flexDirection:'column',alignItems:'center',justifyContent:'center',padding:'80px 0',textAlign:'center',animation:'regFadeUp .4s ease' }}>
            <div style={{ width:80,height:80,borderRadius:24,background:'linear-gradient(135deg,#f5f3ff,#ede9fe)',display:'flex',alignItems:'center',justifyContent:'center',marginBottom:22,boxShadow:'0 8px 24px rgba(124,58,237,0.14)' }}>
              <Calendar style={{ width:34,height:34,color:'#7c3aed' }} />
            </div>
            <h2 style={{ color:'#0f172a',fontWeight:800,fontSize:22,margin:'0 0 8px' }}>No registrations yet</h2>
            <p style={{ color:'#64748b',fontSize:14,margin:'0 0 24px',maxWidth:380,lineHeight:1.6 }}>
              You haven't registered for any events yet. Explore upcoming medical conferences and start your journey.
            </p>
            <button
              onClick={() => window.location.href = '/participant/events'}
              style={{ background:'linear-gradient(135deg,#7c3aed,#a855f7)',color:'white',border:'none',borderRadius:12,padding:'12px 28px',cursor:'pointer',fontWeight:700,fontSize:14,boxShadow:'0 6px 20px rgba(124,58,237,0.28)' }}
            >
              Browse Events
            </button>
          </div>
        )}
      </div>

      {/* ── EDIT DIALOG ── */}
      <Dialog open={!!editingRegistration} onOpenChange={(open) => { if (!open) setEditingRegistration(null); }}>
        <DialogContent
          className="sm:max-w-2xl"
          style={{ background:'#ffffff', border:'none', borderRadius:24, color:'#0f172a', padding:0, overflow:'hidden', maxHeight:'90vh', display:'flex', flexDirection:'column' }}
        >
          {/* ── Gradient header ── */}
          <div style={{ background:'linear-gradient(135deg,#1e0a4a 0%,#4c1d95 45%,#7c3aed 100%)', padding:'28px 28px 24px', position:'relative', overflow:'hidden', flexShrink:0 }}>
            <div style={{ position:'absolute', top:'-40%', right:'-8%', width:220, height:220, borderRadius:'50%', background:'radial-gradient(circle,rgba(196,181,253,.2) 0%,transparent 70%)', pointerEvents:'none' }} />
            <div style={{ position:'absolute', bottom:'-30%', left:'5%', width:160, height:160, borderRadius:'50%', background:'radial-gradient(circle,rgba(139,92,246,.15) 0%,transparent 70%)', pointerEvents:'none' }} />
            <div style={{ position:'relative', zIndex:1 }}>
              <div style={{ display:'inline-flex', alignItems:'center', gap:6, background:'rgba(196,181,253,0.18)', border:'1px solid rgba(196,181,253,0.3)', borderRadius:999, padding:'3px 11px', marginBottom:12 }}>
                <Pencil style={{ width:10, height:10, color:'#c4b5fd' }} />
                <span style={{ fontSize:10, fontWeight:700, color:'#c4b5fd', letterSpacing:'.1em', textTransform:'uppercase' }}>Edit Registration</span>
              </div>
              <DialogTitle style={{ color:'#ffffff', fontSize:20, fontWeight:800, margin:'0 0 4px', letterSpacing:'-0.3px' }}>
                {editingRegistration?.event?.nom || 'Event'}
              </DialogTitle>
              <DialogDescription style={{ color:'rgba(196,181,253,0.85)', fontSize:13, margin:0 }}>
                Update your personal details for this registration
              </DialogDescription>
            </div>
          </div>

          {/* ── Form body ── */}
          <div style={{ padding:'24px 28px', overflowY:'auto', flex:1 }}>
            <style>{`
              .edit-field { display:flex; flex-direction:column; gap:6px; }
              .edit-label { font-size:11px; font-weight:700; color:#7c3aed; letter-spacing:.08em; text-transform:uppercase; }
              .edit-input {
                width:100%; padding:11px 14px; border-radius:11px;
                border:1.5px solid #e8e3f8; background:#faf9ff;
                color:#0f172a; font-size:14px; font-weight:500;
                outline:none; transition:border-color .18s, box-shadow .18s;
                font-family:inherit;
              }
              .edit-input:focus { border-color:#7c3aed; box-shadow:0 0 0 3px rgba(124,58,237,0.1); background:#fff; }
              .edit-input::placeholder { color:#b4abe8; font-weight:400; }
              .edit-textarea { resize:vertical; min-height:100px; }
              .edit-grid-2 { display:grid; grid-template-columns:1fr 1fr; gap:14px; }
              @media(max-width:560px){ .edit-grid-2 { grid-template-columns:1fr; } }
            `}</style>

            <div style={{ display:'flex', flexDirection:'column', gap:16 }}>

              <div className="edit-grid-2">
                <div className="edit-field">
                  <label className="edit-label">Phone Number</label>
                  <input className="edit-input" value={editForm.phone} onChange={e => setEditForm(p => ({ ...p, phone: e.target.value }))} placeholder="+216 XX XXX XXX" />
                </div>
                <div className="edit-field">
                  <label className="edit-label">Specialty</label>
                  <input className="edit-input" value={editForm.specialty} onChange={e => setEditForm(p => ({ ...p, specialty: e.target.value }))} placeholder="e.g. Cardiology" />
                </div>
              </div>

              <div className="edit-grid-2">
                <div className="edit-field">
                  <label className="edit-label">Function / Position</label>
                  <input className="edit-input" value={editForm.fonction} onChange={e => setEditForm(p => ({ ...p, fonction: e.target.value }))} placeholder="e.g. Doctor, Resident" />
                </div>
                <div className="edit-field">
                  <label className="edit-label">Institution</label>
                  <input className="edit-input" value={editForm.institution} onChange={e => setEditForm(p => ({ ...p, institution: e.target.value }))} placeholder="e.g. CHU Tunis" />
                </div>
              </div>

              <div className="edit-field">
                <label className="edit-label">Motivation</label>
                <textarea className="edit-input edit-textarea" value={editForm.motivation} onChange={e => setEditForm(p => ({ ...p, motivation: e.target.value }))} placeholder="Why do you want to attend this event?" rows={4} />
              </div>

              {editingRegistration && parseProgrammeSessions(editingRegistration.event?.programme).length > 0 && (
                <div className="edit-field">
                  <label className="edit-label">Programme Selection</label>
                  <div style={{ display:'flex', flexDirection:'column', gap:8, maxHeight:240, overflowY:'auto', borderRadius:12, border:'1.5px solid #e8e3f8', padding:12, background:'#faf9ff' }}>
                    {parseProgrammeSessions(editingRegistration.event?.programme).map(session => {
                      const checked = editForm.selectedProgramme.includes(session.raw);
                      return (
                        <label
                          key={session.raw}
                          style={{ display:'flex', alignItems:'flex-start', gap:11, padding:'11px 14px', borderRadius:11, border:`2px solid ${checked ? '#7c3aed' : '#e8e3f8'}`, background:checked ? 'rgba(124,58,237,0.05)' : '#ffffff', cursor:'pointer', transition:'all .15s' }}
                        >
                          <input type="checkbox" checked={checked} onChange={() => toggleSelectedProgramme(session.raw)} style={{ marginTop:2, width:15, height:15, accentColor:'#7c3aed', flexShrink:0 }} />
                          <div style={{ flex:1, minWidth:0 }}>
                            <p style={{ fontSize:13, fontWeight:600, color:'#0f172a', margin:'0 0 6px' }}>{session.title}</p>
                            <div style={{ display:'flex', flexWrap:'wrap', gap:5 }}>
                              {session.day && <span style={{ fontSize:11, padding:'2px 8px', background:'#f1f5f9', color:'#64748b', borderRadius:6, fontWeight:500 }}>{session.day}</span>}
                              {session.timeRange && <span style={{ fontSize:11, padding:'2px 8px', background:'#f1f5f9', color:'#64748b', borderRadius:6, fontWeight:500 }}>{session.timeRange}</span>}
                              {session.speaker && <span style={{ fontSize:11, padding:'2px 8px', background:'rgba(124,58,237,0.08)', color:'#6d28d9', borderRadius:6, fontWeight:600 }}>Speaker: {session.speaker}</span>}
                              {session.room && <span style={{ fontSize:11, padding:'2px 8px', background:'rgba(168,85,247,0.08)', color:'#7c3aed', borderRadius:6, fontWeight:600 }}>{session.room}</span>}
                            </div>
                          </div>
                        </label>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* ── Footer ── */}
          <div style={{ padding:'16px 28px 24px', borderTop:'1.5px solid #f1f0fb', display:'flex', alignItems:'center', justifyContent:'flex-end', gap:10, flexShrink:0, background:'#fdfcff' }}>
            <button
              onClick={() => setEditingRegistration(null)}
              disabled={isSaving}
              style={{ padding:'10px 20px', borderRadius:11, border:'1.5px solid #e2e8f0', background:'white', color:'#64748b', fontWeight:600, fontSize:13, cursor:'pointer', transition:'all .15s' }}
            >
              Cancel
            </button>
            <button
              onClick={handleSave}
              disabled={isSaving}
              style={{ display:'inline-flex', alignItems:'center', gap:8, padding:'10px 24px', borderRadius:11, border:'none', background:'linear-gradient(135deg,#6d28d9,#7c3aed,#a855f7)', color:'white', fontWeight:700, fontSize:13, cursor:isSaving?'not-allowed':'pointer', opacity:isSaving?0.75:1, boxShadow:'0 4px 14px rgba(124,58,237,0.35)', transition:'all .18s' }}
            >
              {isSaving ? <><Loader2 style={{ width:14, height:14, animation:'regSpin 1s linear infinite' }} /> Saving…</> : 'Save Changes'}
            </button>
          </div>
        </DialogContent>
      </Dialog>
    </AppLayout>
  );
}
