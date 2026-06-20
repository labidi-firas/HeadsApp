import { useState, useEffect } from 'react';
import { AppLayout } from '@/components/layout/AppLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from '@/components/ui/table';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { getAllEvents } from '@/lib/api/events';
import axiosInstance from '@/lib/axios';
import { FileSpreadsheet, CheckCircle, Search, Users, Loader2, AlertCircle } from 'lucide-react';

interface Registration {
  id: string;
  prenom: string;
  nom: string;
  email: string;
  phone?: string;
  dateNaissance?: string;
  carteIdentite?: string;
  specialty?: string;
  fonction?: string;
  institution?: string;
  statut?: string;
  sponsorshipStatus?: string;
  createdAt: string;
}

interface EventOption {
  id: string;
  nom: string;
}

export default function AdminParticipants() {
  const [events, setEvents] = useState<EventOption[]>([]);
  const [selectedEventId, setSelectedEventId] = useState<string>('');
  const [registrations, setRegistrations] = useState<Registration[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [loadingEvents, setLoadingEvents] = useState(true);
  const [loadingRegs, setLoadingRegs] = useState(false);
  const [error, setError] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  useEffect(() => {
    getAllEvents({ limit: 100 })
      .then(res => {
        const list = (res.events || []).map((e: any) => ({ id: e.id, nom: e.nom }));
        setEvents(list);
        if (list.length > 0) setSelectedEventId(list[0].id);
      })
      .catch(() => setError('Failed to load events'))
      .finally(() => setLoadingEvents(false));
  }, []);

  useEffect(() => {
    if (!selectedEventId) return;
    setLoadingRegs(true);
    setError('');
    setCurrentPage(1);
    axiosInstance.get(`/events/${selectedEventId}/registrations`)
      .then(res => setRegistrations(res.data?.data || []))
      .catch(() => setError('Failed to load participants'))
      .finally(() => setLoadingRegs(false));
  }, [selectedEventId]);

  const filtered = registrations.filter(r =>
    `${r.prenom} ${r.nom} ${r.email}`.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const totalPages = Math.ceil(filtered.length / itemsPerPage);
  const paginated = filtered.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);

  const approved = registrations.filter(r =>
    ['accepte', 'valide', 'approved', 'APPROVED'].includes(r.sponsorshipStatus || r.statut || '')
  ).length;

  const pending = registrations.filter(r =>
    ['en_attente', 'pending', 'PENDING'].includes(r.sponsorshipStatus || r.statut || '')
  ).length;

  const statusBadge = (r: Registration) => {
    const s = (r.sponsorshipStatus || r.statut || '').toLowerCase();
    if (['accepte', 'valide', 'approved'].includes(s))
      return <Badge className="bg-emerald-100 text-emerald-800 border-emerald-200">Approved</Badge>;
    if (['en_attente', 'pending'].includes(s))
      return <Badge className="bg-amber-100 text-amber-800 border-amber-200">Pending</Badge>;
    if (['refuse', 'rejected'].includes(s))
      return <Badge className="bg-red-100 text-red-800 border-red-200">Rejected</Badge>;
    return <Badge variant="outline" className="text-slate-600">—</Badge>;
  };

  return (
    <AppLayout title="Participants" subtitle="View and manage event registrations" layoutVariant="laboratory-dashboard">
      <div className="space-y-6 animate-fade-in-up">

        {/* Event selector */}
        <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between">
          <div className="flex items-center gap-3">
            {loadingEvents ? (
              <div className="flex items-center gap-2 text-slate-500 text-sm"><Loader2 className="w-4 h-4 animate-spin" />Loading events…</div>
            ) : (
              <Select value={selectedEventId} onValueChange={setSelectedEventId}>
                <SelectTrigger className="w-72 border-slate-300 bg-white text-slate-900">
                  <SelectValue placeholder="Select an event" />
                </SelectTrigger>
                <SelectContent>
                  {events.map(e => (
                    <SelectItem key={e.id} value={e.id}>{e.nom}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          </div>
        </div>

        {error && (
          <div className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            <AlertCircle className="w-4 h-4" /> {error}
          </div>
        )}

        {/* Stats */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <Card className="shadow-sm relative overflow-hidden" style={{ background: '#3b82f6' }}>
            <div className="absolute -top-8 -right-8 w-32 h-32 bg-blue-400 rounded-full opacity-30" />
            <CardContent className="pt-6 relative z-10">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-lg bg-white/20 flex items-center justify-center">
                  <Users className="w-6 h-6 text-white" />
                </div>
                <div>
                  <p className="text-2xl font-bold text-white">{registrations.length}</p>
                  <p className="text-sm text-blue-100">Total Registrations</p>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card className="shadow-sm relative overflow-hidden" style={{ background: '#10b981' }}>
            <div className="absolute -top-8 -right-8 w-32 h-32 bg-emerald-400 rounded-full opacity-30" />
            <CardContent className="pt-6 relative z-10">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-lg bg-white/20 flex items-center justify-center">
                  <CheckCircle className="w-6 h-6 text-white" />
                </div>
                <div>
                  <p className="text-2xl font-bold text-white">{approved}</p>
                  <p className="text-sm text-emerald-100">Approved</p>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card className="shadow-sm relative overflow-hidden" style={{ background: '#f59e0b' }}>
            <div className="absolute -top-8 -right-8 w-32 h-32 bg-amber-400 rounded-full opacity-30" />
            <CardContent className="pt-6 relative z-10">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-lg bg-white/20 flex items-center justify-center">
                  <FileSpreadsheet className="w-6 h-6 text-white" />
                </div>
                <div>
                  <p className="text-2xl font-bold text-white">{pending}</p>
                  <p className="text-sm text-amber-100">Pending</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Table */}
        <Card className="bg-white border-slate-200 shadow-sm">
          <CardHeader>
            <div className="flex items-center justify-between gap-4">
              <CardTitle className="text-slate-900">Participant List</CardTitle>
              <div className="relative w-64">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 w-4 h-4" />
                <Input
                  placeholder="Search by name or email…"
                  value={searchQuery}
                  onChange={e => { setSearchQuery(e.target.value); setCurrentPage(1); }}
                  className="pl-10 border-slate-300 bg-white text-slate-900 placeholder:text-slate-400"
                />
              </div>
            </div>
          </CardHeader>
          <CardContent className="p-0">
            {loadingRegs ? (
              <div className="flex items-center justify-center py-16 gap-3 text-slate-500">
                <Loader2 className="w-5 h-5 animate-spin" /> Loading participants…
              </div>
            ) : paginated.length === 0 ? (
              <div className="py-16 text-center text-slate-400 text-sm">
                {registrations.length === 0 ? 'No registrations for this event.' : 'No results match your search.'}
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow className="border-slate-200 bg-slate-50">
                    <TableHead className="text-slate-700">Name</TableHead>
                    <TableHead className="text-slate-700">Email</TableHead>
                    <TableHead className="text-slate-700">CIN</TableHead>
                    <TableHead className="text-slate-700">Date of Birth</TableHead>
                    <TableHead className="text-slate-700">Specialty</TableHead>
                    <TableHead className="text-slate-700">Institution</TableHead>
                    <TableHead className="text-slate-700">Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {paginated.map(r => (
                    <TableRow key={r.id} className="border-slate-100 hover:bg-slate-50">
                      <TableCell className="font-medium text-slate-900">{r.prenom} {r.nom}</TableCell>
                      <TableCell className="text-slate-600 text-sm">{r.email}</TableCell>
                      <TableCell>
                        {r.carteIdentite
                          ? <code className="text-xs bg-slate-100 border border-slate-200 text-slate-800 px-2 py-0.5 rounded">{r.carteIdentite}</code>
                          : <span className="text-slate-400 text-xs">—</span>}
                      </TableCell>
                      <TableCell className="text-slate-600 text-sm">
                        {r.dateNaissance ? new Date(r.dateNaissance).toLocaleDateString('fr-TN') : <span className="text-slate-400">—</span>}
                      </TableCell>
                      <TableCell>
                        {r.specialty
                          ? <Badge variant="outline" className="border-slate-300 text-slate-700 bg-slate-50">{r.specialty}</Badge>
                          : <span className="text-slate-400 text-xs">—</span>}
                      </TableCell>
                      <TableCell className="text-slate-600 text-sm">{r.institution || <span className="text-slate-400">—</span>}</TableCell>
                      <TableCell>{statusBadge(r)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}

            {totalPages > 1 && (
              <div className="flex items-center justify-center gap-2 py-4 border-t border-slate-100">
                <Button variant="outline" size="sm" onClick={() => setCurrentPage(p => Math.max(1, p - 1))} disabled={currentPage === 1}>Previous</Button>
                <span className="text-sm text-slate-600">Page {currentPage} / {totalPages} ({filtered.length} results)</span>
                <Button variant="outline" size="sm" onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))} disabled={currentPage === totalPages}>Next</Button>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </AppLayout>
  );
}
