import { useState, useEffect } from 'react';
import { AppLayout } from '@/components/layout/AppLayout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Users, UserPlus, Trash2, Award, CheckCircle, Clock, Loader2, Search } from 'lucide-react';
import { getOfficialAttendeesByEvent, manualAddAttendee, removeAttendee, OfficialAttendee } from '@/lib/api/certificates';
import { toast } from 'sonner';
import axiosInstance from '@/lib/axios';
import { useNavigate } from 'react-router-dom';

const api = axiosInstance;

interface Event { id: string; nom: string; }

export default function AdminOfficialAttendees() {
  const navigate = useNavigate();
  const [events, setEvents]     = useState<Event[]>([]);
  const [eventId, setEventId]   = useState('');
  const [attendees, setAttendees] = useState<OfficialAttendee[]>([]);
  const [loading, setLoading]   = useState(false);
  const [search, setSearch]     = useState('');
  const [addOpen, setAddOpen]   = useState(false);
  const [addForm, setAddForm]   = useState({ fullName: '', email: '', specialty: '', laboratoryName: '' });
  const [saving, setSaving]     = useState(false);

  useEffect(() => {
    api.get('/events').then((r: any) => {
      const d = r.data;
      const list = Array.isArray(d?.data?.events) ? d.data.events
                 : Array.isArray(d?.events) ? d.events
                 : Array.isArray(d) ? d : [];
      setEvents(list);
    }).catch(() => {});
  }, []);

  useEffect(() => {
    if (!eventId) return;
    setLoading(true);
    getOfficialAttendeesByEvent(eventId)
      .then(setAttendees)
      .catch(() => toast.error('Failed to load attendees'))
      .finally(() => setLoading(false));
  }, [eventId]);

  const filtered = attendees.filter(a =>
    !search || a.fullName.toLowerCase().includes(search.toLowerCase()) || a.email.toLowerCase().includes(search.toLowerCase())
  );

  const handleAdd = async () => {
    if (!addForm.fullName || !addForm.email) { toast.error('Name and email required'); return; }
    setSaving(true);
    try {
      const att = await manualAddAttendee(eventId, addForm);
      setAttendees(prev => [att, ...prev.filter(a => a.id !== att.id)]);
      setAddOpen(false);
      setAddForm({ fullName: '', email: '', specialty: '', laboratoryName: '' });
      toast.success('Attendee added to official list');
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to add attendee');
    } finally { setSaving(false); }
  };

  const handleRemove = async (id: string, name: string) => {
    if (!confirm(`Remove ${name} from the official attendees list?`)) return;
    try {
      await removeAttendee(id);
      setAttendees(prev => prev.filter(a => a.id !== id));
      toast.success('Attendee removed');
    } catch { toast.error('Failed to remove attendee'); }
  };

  const certEligible = attendees.filter(a => !a.certificateGenerated).length;
  const certDone     = attendees.filter(a => a.certificateGenerated).length;

  return (
    <AppLayout title="Official Attendees" subtitle="Manage checked-in participants eligible for certificates" layoutVariant="default">
      <div style={{ maxWidth: 1100, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 20 }}>

        {/* Hero */}
        <div style={{ background: 'linear-gradient(135deg,#1e1b4b 0%,#312e81 50%,#4f46e5 100%)', borderRadius: 20, padding: '28px 32px', position: 'relative', overflow: 'hidden', boxShadow: '0 8px 32px rgba(99,102,241,.28)' }}>
          <div style={{ position: 'absolute', top: '-30%', right: '-5%', width: 260, height: 260, borderRadius: '50%', background: 'radial-gradient(circle,rgba(165,180,252,.18) 0%,transparent 70%)', pointerEvents: 'none' }} />
          <div style={{ position: 'relative', zIndex: 1, display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 16 }}>
            <div>
              <p style={{ color: '#a5b4fc', fontSize: 10, fontWeight: 700, letterSpacing: '.12em', textTransform: 'uppercase', margin: '0 0 6px' }}>Admin</p>
              <h2 style={{ color: 'white', fontSize: 26, fontWeight: 900, margin: '0 0 4px' }}>Official Attendees</h2>
              <p style={{ color: 'rgba(226,232,240,.72)', fontSize: 13, margin: 0 }}>Only official attendees can receive certificates</p>
            </div>
            {attendees.length > 0 && (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 10 }}>
                {[
                  { val: attendees.length, label: 'Total',       color: '#a5b4fc' },
                  { val: certEligible,     label: 'Eligible',    color: '#6ee7b7' },
                  { val: certDone,         label: 'Certified',   color: '#fde68a' },
                ].map((s, i) => (
                  <div key={i} style={{ background: 'rgba(255,255,255,.12)', border: '1px solid rgba(255,255,255,.2)', borderRadius: 12, padding: '10px 14px', textAlign: 'center' }}>
                    <p style={{ color: s.color, fontWeight: 800, fontSize: 22, margin: 0, lineHeight: 1 }}>{s.val}</p>
                    <p style={{ color: 'rgba(226,232,240,.65)', fontSize: 10, fontWeight: 600, margin: '4px 0 0', textTransform: 'uppercase' }}>{s.label}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Toolbar */}
        <div style={{ background: 'white', border: '1px solid #e2e8f0', borderRadius: 16, padding: '16px 20px', display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
          <div style={{ flex: 1, minWidth: 200 }}>
            <Select value={eventId} onValueChange={setEventId}>
              <SelectTrigger style={{ borderRadius: 10 }}>
                <SelectValue placeholder="Select event…" />
              </SelectTrigger>
              <SelectContent>
                {events.map(e => <SelectItem key={e.id} value={e.id}>{e.nom}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div style={{ position: 'relative', flex: 1, minWidth: 200 }}>
            <Search style={{ width: 14, height: 14, color: '#94a3b8', position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none' }} />
            <Input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search attendees…" style={{ paddingLeft: 36, borderRadius: 10 }} />
          </div>
          {eventId && (
            <>
              <Button onClick={() => setAddOpen(true)} style={{ background: 'linear-gradient(135deg,#4f46e5,#7c3aed)', color: 'white', border: 'none', borderRadius: 10 }}>
                <UserPlus style={{ width: 14, height: 14, marginRight: 6 }} /> Add Manually
              </Button>
              <Button onClick={() => navigate(`/admin/certificates?event=${eventId}`)} variant="outline" style={{ borderRadius: 10 }}>
                <Award style={{ width: 14, height: 14, marginRight: 6 }} /> Generate Certificates
              </Button>
            </>
          )}
        </div>

        {/* Table */}
        {loading ? (
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 60 }}>
            <Loader2 style={{ width: 32, height: 32, color: '#6366f1', animation: 'spin 1s linear infinite' }} />
          </div>
        ) : !eventId ? (
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', padding: 60, background: 'white', borderRadius: 16, border: '1px solid #e2e8f0' }}>
            <Users style={{ width: 40, height: 40, color: '#cbd5e1', marginBottom: 12 }} />
            <p style={{ color: '#94a3b8', fontSize: 14 }}>Select an event to view official attendees</p>
          </div>
        ) : filtered.length === 0 ? (
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', padding: 60, background: 'white', borderRadius: 16, border: '1px solid #e2e8f0' }}>
            <Users style={{ width: 40, height: 40, color: '#cbd5e1', marginBottom: 12 }} />
            <p style={{ color: '#0f172a', fontWeight: 600, fontSize: 16, margin: '0 0 6px' }}>
              {search ? 'No results found' : 'No official attendees yet'}
            </p>
            <p style={{ color: '#94a3b8', fontSize: 13, margin: 0 }}>
              {search ? 'Try a different search term' : 'Attendees appear here after QR check-in'}
            </p>
          </div>
        ) : (
          <div style={{ background: 'white', border: '1px solid #e2e8f0', borderRadius: 16, overflow: 'hidden', boxShadow: '0 2px 10px rgba(99,102,241,.04)' }}>
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid #f1f5f9', background: '#fafafa' }}>
                    {['Full Name', 'Specialty', 'Laboratory', 'Badge ID', 'Check-In Time', 'Status', 'Certificate', ''].map(h => (
                      <th key={h} style={{ padding: '11px 16px', textAlign: 'left', fontSize: 10, fontWeight: 700, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '.07em', whiteSpace: 'nowrap' }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {filtered.map(att => (
                    <tr key={att.id} style={{ borderBottom: '1px solid #f8fafc' }}
                      onMouseEnter={e => (e.currentTarget as HTMLElement).style.background = '#fafafe'}
                      onMouseLeave={e => (e.currentTarget as HTMLElement).style.background = 'transparent'}
                    >
                      <td style={{ padding: '13px 16px' }}>
                        <p style={{ fontSize: 13, fontWeight: 700, color: '#0f172a', margin: 0 }}>{att.fullName}</p>
                        <p style={{ fontSize: 11, color: '#94a3b8', margin: 0 }}>{att.email}</p>
                      </td>
                      <td style={{ padding: '13px 16px', fontSize: 12, color: '#475569' }}>{att.specialty || '—'}</td>
                      <td style={{ padding: '13px 16px', fontSize: 12, color: '#475569' }}>{att.laboratoryName || '—'}</td>
                      <td style={{ padding: '13px 16px' }}>
                        {att.badgeId ? (
                          <span style={{ background: '#f1f5f9', color: '#475569', borderRadius: 6, padding: '3px 8px', fontSize: 11, fontWeight: 600, fontFamily: 'monospace' }}>{att.badgeId}</span>
                        ) : <span style={{ color: '#cbd5e1' }}>—</span>}
                      </td>
                      <td style={{ padding: '13px 16px', fontSize: 12, color: '#475569' }}>
                        {att.checkedInAt
                          ? new Date(att.checkedInAt).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })
                          : <span style={{ color: '#cbd5e1' }}>—</span>}
                      </td>
                      <td style={{ padding: '13px 16px' }}>
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, background: att.attendanceStatus === 'PRESENT' ? '#dcfce7' : '#f1f5f9', color: att.attendanceStatus === 'PRESENT' ? '#15803d' : '#64748b', borderRadius: 100, padding: '3px 10px', fontSize: 11, fontWeight: 700 }}>
                          {att.attendanceStatus === 'PRESENT' ? <CheckCircle style={{ width: 10, height: 10 }} /> : <Clock style={{ width: 10, height: 10 }} />}
                          {att.attendanceStatus}
                        </span>
                      </td>
                      <td style={{ padding: '13px 16px' }}>
                        {att.certificateGenerated
                          ? <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, background: '#ede9fe', color: '#7c3aed', borderRadius: 100, padding: '3px 10px', fontSize: 11, fontWeight: 700 }}><Award style={{ width: 10, height: 10 }} />Issued</span>
                          : <span style={{ color: '#94a3b8', fontSize: 11 }}>Pending</span>
                        }
                      </td>
                      <td style={{ padding: '13px 16px' }}>
                        <button onClick={() => handleRemove(att.id, att.fullName)} style={{ padding: 6, borderRadius: 8, border: '1px solid #fee2e2', background: 'transparent', cursor: 'pointer', color: '#ef4444', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                          <Trash2 style={{ width: 14, height: 14 }} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {/* Add Dialog */}
      <Dialog open={addOpen} onOpenChange={setAddOpen}>
        <DialogContent style={{ background: 'white', borderRadius: 20, border: '1px solid rgba(99,102,241,.2)' }}>
          <DialogHeader>
            <DialogTitle style={{ fontSize: 18, fontWeight: 800, color: '#0f172a' }}>Add Official Attendee</DialogTitle>
            <DialogDescription style={{ color: '#64748b' }}>Manually add a participant to the official attendees list</DialogDescription>
          </DialogHeader>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14, padding: '8px 0' }}>
            <div><Label style={{ color: '#475569', fontWeight: 600, fontSize: 12 }}>Full Name *</Label>
              <Input value={addForm.fullName} onChange={e => setAddForm(p => ({ ...p, fullName: e.target.value }))} placeholder="First Last" style={{ marginTop: 4, borderRadius: 10 }} /></div>
            <div><Label style={{ color: '#475569', fontWeight: 600, fontSize: 12 }}>Email *</Label>
              <Input value={addForm.email} onChange={e => setAddForm(p => ({ ...p, email: e.target.value }))} placeholder="email@example.com" style={{ marginTop: 4, borderRadius: 10 }} /></div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
              <div><Label style={{ color: '#475569', fontWeight: 600, fontSize: 12 }}>Specialty</Label>
                <Input value={addForm.specialty} onChange={e => setAddForm(p => ({ ...p, specialty: e.target.value }))} placeholder="e.g. Cardiology" style={{ marginTop: 4, borderRadius: 10 }} /></div>
              <div><Label style={{ color: '#475569', fontWeight: 600, fontSize: 12 }}>Laboratory</Label>
                <Input value={addForm.laboratoryName} onChange={e => setAddForm(p => ({ ...p, laboratoryName: e.target.value }))} placeholder="Lab name" style={{ marginTop: 4, borderRadius: 10 }} /></div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setAddOpen(false)} disabled={saving}>Cancel</Button>
            <Button onClick={handleAdd} disabled={saving} style={{ background: 'linear-gradient(135deg,#4f46e5,#7c3aed)', color: 'white', border: 'none', borderRadius: 10 }}>
              {saving && <Loader2 className="w-4 h-4 mr-2 animate-spin" />} Add Attendee
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </AppLayout>
  );
}
