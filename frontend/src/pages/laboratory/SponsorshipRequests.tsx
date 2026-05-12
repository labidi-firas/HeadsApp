import { useEffect, useState } from 'react';
import { AppLayout } from '@/components/layout/AppLayout';
import { useAuth } from '@/contexts/AuthContext';
import { useSearchParams } from 'react-router-dom';
import {
  getAllSponsorships,
  getSponsorshipStats,
  approveSponorship,
  rejectSponorship,
  type SponsorshipRequest,
  type SponsorshipStats,
} from '@/lib/api/sponsorships';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  CheckCircle,
  XCircle,
  Clock,
  Users,
  ThumbsUp,
  ThumbsDown,
  Loader2,
  Filter,
  Search,
  BadgeDollarSign,
} from 'lucide-react';
import { toast } from 'sonner';
import { format } from 'date-fns';
import { fr } from 'date-fns/locale';

export default function SponsorshipRequests() {
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const [tableSearch, setTableSearch] = useState(searchParams.get('q') ?? '');
  const [allRequests, setAllRequests] = useState<SponsorshipRequest[]>([]);
  const [filteredRequests, setFilteredRequests] = useState<SponsorshipRequest[]>([]);
  const [stats, setStats] = useState<SponsorshipStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedRequest, setSelectedRequest] = useState<SponsorshipRequest | null>(null);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [dialogMode, setDialogMode] = useState<'approve' | 'reject'>('approve');
  const [note, setNote] = useState('');
  const [amountMode, setAmountMode] = useState<'full' | 'custom'>('full');
  const [customAmount, setCustomAmount] = useState('');
  const [processing, setProcessing] = useState(false);
  const [activeTab, setActiveTab] = useState<'all' | 'pending' | 'approved' | 'rejected'>('all');
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 8;

  const sortRequestsByNewest = (items: SponsorshipRequest[]) => (
    [...items].sort((left, right) => new Date(right.createdAt).getTime() - new Date(left.createdAt).getTime())
  );

  const normalizeText = (value: string) => value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();

  const getStatusSearchText = (status: SponsorshipRequest['sponsorshipStatus']) => {
    if (status === 'approved') return 'approved accepted accepte approuve approuvé';
    if (status === 'rejected') return 'rejected refused refuse rejete rejeté';
    if (status === 'pending') return 'pending en attente';
    return status;
  };

  useEffect(() => {
    const externalQuery = searchParams.get('q') ?? '';
    if (externalQuery !== tableSearch) {
      setTableSearch(externalQuery);
    }
  }, [searchParams]);

  useEffect(() => {
    if (user?.laboratoireId) {
      loadData();
    }
  }, [user]);

  useEffect(() => {
    const handleSponsorshipsUpdated = () => {
      if (!user?.laboratoireId) return;
      loadData();
    };

    window.addEventListener('headsapp:sponsorships:updated', handleSponsorshipsUpdated);
    return () => {
      window.removeEventListener('headsapp:sponsorships:updated', handleSponsorshipsUpdated);
    };
  }, [user?.laboratoireId]);

  useEffect(() => {
    // Filter requests based on active tab + smart table search
    let base = allRequests;
    switch (activeTab) {
      case 'pending':  base = allRequests.filter(r => r.sponsorshipStatus === 'pending'); break;
      case 'approved': base = allRequests.filter(r => r.sponsorshipStatus === 'approved'); break;
      case 'rejected': base = allRequests.filter(r => r.sponsorshipStatus === 'rejected'); break;
    }

    const queryTokens = normalizeText(tableSearch).split(/\s+/).filter(Boolean);
    if (queryTokens.length > 0) {
      base = base.filter((request) => {
        const createdDate = new Date(request.createdAt);
        const decisionDate = request.sponsorshipDate ? new Date(request.sponsorshipDate) : null;

        const searchableText = normalizeText([
          request.id,
          request.prenom,
          request.nom,
          `${request.prenom} ${request.nom}`,
          request.email,
          request.phone,
          request.specialty,
          request.fonction,
          request.institution,
          request.motivation,
          request.event?.nom,
          getStatusSearchText(request.sponsorshipStatus),
          request.sponsorshipNote,
          format(createdDate, 'dd MMM yyyy', { locale: fr }),
          format(createdDate, 'dd/MM/yyyy'),
          format(createdDate, 'yyyy-MM-dd'),
          decisionDate ? format(decisionDate, 'dd MMM yyyy HH:mm', { locale: fr }) : '',
          decisionDate ? format(decisionDate, 'dd/MM/yyyy HH:mm') : '',
          decisionDate ? format(decisionDate, 'yyyy-MM-dd HH:mm') : '',
        ].filter(Boolean).join(' '));

        return queryTokens.every((token) => searchableText.includes(token));
      });
    }

    setFilteredRequests(base);
  }, [activeTab, allRequests, tableSearch]);

  useEffect(() => {
    setCurrentPage(1);
  }, [activeTab, tableSearch, allRequests]);

  const loadData = async () => {
    try {
      setLoading(true);
      const [requestsData, statsData] = await Promise.all([
        getAllSponsorships(user!.laboratoireId!),
        getSponsorshipStats(user!.laboratoireId!),
      ]);
      setAllRequests(sortRequestsByNewest(requestsData));
      setStats(statsData);
    } catch (error) {
      console.error('Error loading sponsorship data:', error);
      toast.error('Error loading requests');
    } finally {
      setLoading(false);
    }
  };

  const totalPages = Math.max(1, Math.ceil(filteredRequests.length / itemsPerPage));

  useEffect(() => {
    if (currentPage > totalPages) {
      setCurrentPage(totalPages);
    }
  }, [currentPage, totalPages]);

  const startIndex = (currentPage - 1) * itemsPerPage;
  const paginatedRequests = filteredRequests.slice(startIndex, startIndex + itemsPerPage);

  const openApproveDialog = (request: SponsorshipRequest) => {
    setSelectedRequest(request);
    setDialogMode('approve');
    setNote('');
    // Pre-fill with participant's requested amount if provided
    if (request.requestedAmount != null) {
      setAmountMode('custom');
      setCustomAmount(String(request.requestedAmount));
    } else {
      setAmountMode('full');
      setCustomAmount('');
    }
    setIsDialogOpen(true);
  };

  const openRejectDialog = (request: SponsorshipRequest) => {
    setSelectedRequest(request);
    setDialogMode('reject');
    setNote('');
    setIsDialogOpen(true);
  };

  const handleConfirm = async () => {
    if (!selectedRequest) return;

    try {
      setProcessing(true);
      if (dialogMode === 'approve') {
        const eventPrix = selectedRequest.event?.prix;
        const finalAmount = amountMode === 'full'
          ? eventPrix
          : customAmount ? parseFloat(customAmount) : undefined;
        await approveSponorship(selectedRequest.id, note, finalAmount);
        toast.success('Request approved successfully!');
      } else {
        await rejectSponorship(selectedRequest.id, note);
        toast.error('Request rejected');
      }
      setIsDialogOpen(false);
      setSelectedRequest(null);
      setNote('');
      window.dispatchEvent(new CustomEvent('headsapp:sponsorships:updated'));
      loadData(); // Reload data
    } catch (error) {
      console.error('Error processing sponsorship:', error);
      toast.error('Error processing request');
    } finally {
      setProcessing(false);
    }
  };

  if (loading) {
    return (
      <AppLayout title="Sponsorship Requests" subtitle="Manage sponsorship requests" layoutVariant="laboratory-dashboard">
        <div className="flex items-center justify-center h-64">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
        </div>
      </AppLayout>
    );
  }

  return (
    <AppLayout title="Sponsorship Requests" subtitle="Manage sponsorship requests" layoutVariant="laboratory-dashboard">
      <div className="space-y-6 animate-fade-in-up">
        {/* Statistics Cards */}
        <div className="grid gap-4 md:grid-cols-4">
          <div
            className="relative overflow-hidden rounded-2xl transition-all hover:-translate-y-1 hover:shadow-xl"
            style={{ background: 'linear-gradient(135deg, #f97316 0%, #fb923c 60%, #fdba74 100%)' }}
          >
            <div className="absolute -right-4 -top-4 w-24 h-24 rounded-full bg-white/10" />
            <div className="absolute -right-1 bottom-2 w-14 h-14 rounded-full bg-white/10" />
            <div className="relative p-5">
              <div className="flex items-center justify-between mb-6">
                <span className="text-xs font-bold uppercase tracking-widest text-white/70">Pending</span>
                {(stats?.pending ?? 0) > 0 && (
                  <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-white/30 px-1.5 text-[10px] font-bold text-white animate-pulse">
                    new
                  </span>
                )}
              </div>
              <div className="flex items-end justify-between">
                <div>
                  <div className="text-5xl font-black text-white leading-none mb-1">{stats?.pending ?? 0}</div>
                  <div className="text-sm text-white/75 font-medium">
                    {stats?.total
                      ? `${Math.round(((stats.pending ?? 0) / stats.total) * 100)}% of total`
                      : 'No requests yet'}
                  </div>
                </div>
                <div className="flex items-center justify-center w-12 h-12 rounded-2xl bg-white/20">
                  <Clock className="w-6 h-6 text-white" />
                </div>
              </div>
              <div className="mt-4 h-1 rounded-full bg-white/20 overflow-hidden">
                <div
                  className="h-full rounded-full bg-white/70 transition-all duration-700"
                  style={{ width: `${stats?.total ? Math.round(((stats.pending ?? 0) / stats.total) * 100) : 0}%` }}
                />
              </div>
            </div>
          </div>

          <div
            className="relative overflow-hidden rounded-2xl transition-all hover:-translate-y-1 hover:shadow-xl"
            style={{ background: 'linear-gradient(135deg, #16a34a 0%, #22c55e 60%, #4ade80 100%)' }}
          >
            <div className="absolute -right-4 -top-4 w-24 h-24 rounded-full bg-white/10" />
            <div className="absolute -right-1 bottom-2 w-14 h-14 rounded-full bg-white/10" />
            <div className="relative p-5">
              <div className="flex items-center justify-between mb-6">
                <span className="text-xs font-bold uppercase tracking-widest text-white/70">Approved</span>
                <ThumbsUp className="w-4 h-4 text-white/60" />
              </div>
              <div className="flex items-end justify-between">
                <div>
                  <div className="text-5xl font-black text-white leading-none mb-1">{stats?.approved ?? 0}</div>
                  <div className="text-sm text-white/75 font-medium">
                    {stats?.total
                      ? `${Math.round(((stats.approved ?? 0) / stats.total) * 100)}% approval rate`
                      : 'No requests yet'}
                  </div>
                </div>
                <div className="flex items-center justify-center w-12 h-12 rounded-2xl bg-white/20">
                  <CheckCircle className="w-6 h-6 text-white" />
                </div>
              </div>
              <div className="mt-4 h-1 rounded-full bg-white/20 overflow-hidden">
                <div
                  className="h-full rounded-full bg-white/70 transition-all duration-700"
                  style={{ width: `${stats?.total ? Math.round(((stats.approved ?? 0) / stats.total) * 100) : 0}%` }}
                />
              </div>
            </div>
          </div>

          <div
            className="relative overflow-hidden rounded-2xl transition-all hover:-translate-y-1 hover:shadow-xl"
            style={{ background: 'linear-gradient(135deg, #dc2626 0%, #ef4444 60%, #f87171 100%)' }}
          >
            <div className="absolute -right-4 -top-4 w-24 h-24 rounded-full bg-white/10" />
            <div className="absolute -right-1 bottom-2 w-14 h-14 rounded-full bg-white/10" />
            <div className="relative p-5">
              <div className="flex items-center justify-between mb-6">
                <span className="text-xs font-bold uppercase tracking-widest text-white/70">Rejected</span>
              </div>
              <div className="flex items-end justify-between">
                <div>
                  <div className="text-5xl font-black text-white leading-none mb-1">{stats?.rejected ?? 0}</div>
                  <div className="text-sm text-white/75 font-medium">
                    {stats?.total
                      ? `${Math.round(((stats.rejected ?? 0) / stats.total) * 100)}% of total`
                      : 'No requests yet'}
                  </div>
                </div>
                <div className="flex items-center justify-center w-12 h-12 rounded-2xl bg-white/20">
                  <XCircle className="w-6 h-6 text-white" />
                </div>
              </div>
              <div className="mt-4 h-1 rounded-full bg-white/20 overflow-hidden">
                <div
                  className="h-full rounded-full bg-white/70 transition-all duration-700"
                  style={{ width: `${stats?.total ? Math.round(((stats.rejected ?? 0) / stats.total) * 100) : 0}%` }}
                />
              </div>
            </div>
          </div>

          <div
            className="relative overflow-hidden rounded-2xl transition-all hover:-translate-y-1 hover:shadow-xl"
            style={{ background: 'linear-gradient(135deg, #2563eb 0%, #3b82f6 60%, #60a5fa 100%)' }}
          >
            <div className="absolute -right-4 -top-4 w-24 h-24 rounded-full bg-white/10" />
            <div className="absolute -right-1 bottom-2 w-14 h-14 rounded-full bg-white/10" />
            <div className="relative p-5">
              <div className="flex items-center justify-between mb-6">
                <span className="text-xs font-bold uppercase tracking-widest text-white/70">Total</span>
              </div>
              <div className="flex items-end justify-between">
                <div>
                  <div className="text-5xl font-black text-white leading-none mb-1">{stats?.total ?? 0}</div>
                  <div className="text-sm text-white/75 font-medium">All time requests</div>
                </div>
                <div className="flex items-center justify-center w-12 h-12 rounded-2xl bg-white/20">
                  <Users className="w-6 h-6 text-white" />
                </div>
              </div>
              <div className="mt-4 h-1 rounded-full bg-white/20 overflow-hidden">
                <div className="h-full rounded-full bg-white/70 w-full" />
              </div>
            </div>
          </div>
        </div>

        {/* Requests Table */}
        <Card style={{ background: 'white', border: '1px solid rgba(8,145,178,0.15)', borderRadius: '16px', boxShadow: '0 2px 16px rgba(8,145,178,0.1)' }}>
          <CardHeader style={{ borderBottom: '1px solid rgba(8,145,178,0.1)' }}>
            <CardTitle style={{ color: '#0e7490' }}>Sponsorship Requests</CardTitle>
            <CardDescription style={{ color: '#475569' }}>
              {tableSearch.trim()
                ? <span className="flex items-center gap-1.5"><Search className="w-3.5 h-3.5" /> Results for <strong>"{tableSearch}"</strong> — {filteredRequests.length} request{filteredRequests.length !== 1 ? 's' : ''}</span>
                : <>{allRequests.length} total request{allRequests.length !== 1 ? 's' : ''}</>
              }
            </CardDescription>
            <div className="relative mt-3 max-w-md">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <Input
                value={tableSearch}
                onChange={(e) => {
                  const nextValue = e.target.value;
                  setTableSearch(nextValue);
                  setSearchParams((prev) => {
                    const next = new URLSearchParams(prev);
                    if (nextValue.trim()) {
                      next.set('q', nextValue.trim());
                    } else {
                      next.delete('q');
                    }
                    return next;
                  });
                }}
                placeholder="Search"
                className="h-11 pl-9 rounded-xl border-slate-200 bg-white text-slate-900 placeholder:text-slate-400 shadow-sm focus-visible:border-cyan-500 focus-visible:ring-cyan-500/20"
              />
            </div>
          </CardHeader>
          <CardContent>
            <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as any)} className="w-full">
              <TabsList className="grid w-full grid-cols-4 mb-4 bg-cyan-50/80 border border-cyan-200 rounded-xl p-1.5 shadow-sm">
                <TabsTrigger
                  value="all"
                  className="flex items-center gap-2 rounded-lg font-medium text-cyan-700 transition-colors data-[state=active]:bg-cyan-600 data-[state=active]:text-white data-[state=active]:shadow-sm"
                >
                  <Filter className="w-4 h-4" />
                  All ({allRequests.length})
                </TabsTrigger>
                <TabsTrigger
                  value="pending"
                  className="flex items-center gap-2 rounded-lg font-medium text-cyan-700 transition-colors data-[state=active]:bg-cyan-600 data-[state=active]:text-white data-[state=active]:shadow-sm"
                >
                  <Clock className="w-4 h-4" />
                  Pending ({stats?.pending || 0})
                </TabsTrigger>
                <TabsTrigger
                  value="approved"
                  className="flex items-center gap-2 rounded-lg font-medium text-cyan-700 transition-colors data-[state=active]:bg-cyan-600 data-[state=active]:text-white data-[state=active]:shadow-sm"
                >
                  <ThumbsUp className="w-4 h-4" />
                  Approved ({stats?.approved || 0})
                </TabsTrigger>
                <TabsTrigger
                  value="rejected"
                  className="flex items-center gap-2 rounded-lg font-medium text-cyan-700 transition-colors data-[state=active]:bg-cyan-600 data-[state=active]:text-white data-[state=active]:shadow-sm"
                >
                  <ThumbsDown className="w-4 h-4" />
                  Rejected ({stats?.rejected || 0})
                </TabsTrigger>
              </TabsList>

              <TabsContent value={activeTab} className="m-0">
                {filteredRequests.length === 0 ? (
                  <div className="text-center py-12 text-muted-foreground">
                    <Users className="w-12 h-12 mx-auto mb-4 opacity-50" />
                    <p>No {activeTab !== 'all' ? activeTab : ''} requests</p>
                  </div>
                ) : (
                  <div className="overflow-hidden rounded-2xl border border-slate-200 bg-slate-50/80 shadow-sm">
                    <Table className="bg-transparent">
                      <TableHeader className="bg-slate-100/90">
                        <TableRow className="border-slate-200 hover:bg-transparent" style={{ borderBottom: '1px solid rgba(148,163,184,0.18)' }}>
                          <TableHead className="font-semibold text-slate-700">Participant</TableHead>
                          <TableHead className="font-semibold text-slate-700">Email</TableHead>
                          <TableHead className="font-semibold text-slate-700">Event</TableHead>
                          <TableHead className="font-semibold text-slate-700">Function</TableHead>
                          <TableHead className="font-semibold text-slate-700">Status</TableHead>
                          <TableHead className="font-semibold text-slate-700">Date</TableHead>
                          <TableHead className="text-right font-semibold text-slate-700">Actions</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {paginatedRequests.map((request) => (
                          <TableRow key={request.id} className="bg-white/90 hover:bg-cyan-50/60" style={{ color: '#0f172a', borderBottom: '1px solid rgba(148,163,184,0.14)' }}>
                            <TableCell className="font-medium text-slate-900">
                              {request.prenom} {request.nom}
                            </TableCell>
                            <TableCell className="text-slate-600 text-[13px]">{request.email}</TableCell>
                            <TableCell className="text-slate-600 text-[13px]">
                              {request.event?.nom || 'N/A'}
                            </TableCell>
                            <TableCell>
                              <Badge variant="outline" className="border-cyan-200 bg-cyan-50 text-cyan-900 shadow-sm">
                                {request.fonction}
                              </Badge>
                            </TableCell>
                            <TableCell>
                              {request.sponsorshipStatus === 'pending' && (
                                <Badge variant="secondary" className="bg-orange-100 text-orange-700">
                                  <Clock className="w-3 h-3 mr-1" />
                                  Pending
                                </Badge>
                              )}
                              {request.sponsorshipStatus === 'approved' && (
                                <Badge variant="secondary" className="bg-green-100 text-green-700">
                                  <CheckCircle className="w-3 h-3 mr-1" />
                                  Approved
                                </Badge>
                              )}
                              {request.sponsorshipStatus === 'rejected' && (
                                <Badge variant="secondary" className="bg-red-100 text-red-700">
                                  <XCircle className="w-3 h-3 mr-1" />
                                  Rejected
                                </Badge>
                              )}
                            </TableCell>
                            <TableCell className="text-sm text-slate-700">
                              {format(new Date(request.createdAt), 'dd MMM yyyy', { locale: fr })}
                            </TableCell>
                            <TableCell className="text-right">
                              {request.requestedAmount != null && request.sponsorshipStatus === 'pending' && (
                                <div className="text-xs text-purple-700 font-medium mb-1.5 flex items-center justify-end gap-1">
                                  <BadgeDollarSign className="w-3 h-3" />
                                  Requested: {request.requestedAmount.toLocaleString('fr-DZ')} DA
                                </div>
                              )}
                              {request.sponsorshipStatus === 'pending' ? (
                                <div className="flex gap-2 justify-end">
                                  <Button
                                    size="sm"
                                    variant="outline"
                                    className="text-green-600 border-green-600 hover:bg-green-50"
                                    onClick={() => openApproveDialog(request)}
                                  >
                                    <CheckCircle className="w-4 h-4 mr-1" />
                                    Approve
                                  </Button>
                                  <Button
                                    size="sm"
                                    variant="outline"
                                    className="text-red-600 border-red-600 hover:bg-red-50"
                                    onClick={() => openRejectDialog(request)}
                                  >
                                    <XCircle className="w-4 h-4 mr-1" />
                                    Reject
                                  </Button>
                                </div>
                              ) : (
                                <div className="text-xs text-muted-foreground space-y-1">
                                  {request.sponsorshipStatus === 'approved' && request.sponsorshipAmount != null && (
                                    <div className="flex items-center gap-1 font-semibold text-green-700">
                                      <BadgeDollarSign className="w-3 h-3" />
                                      {request.sponsorshipAmount.toLocaleString('fr-DZ')} DA
                                      {request.event?.prix != null && (
                                        <span className="text-green-600 font-normal">
                                          ({Math.round((request.sponsorshipAmount / request.event.prix) * 100)}%)
                                        </span>
                                      )}
                                    </div>
                                  )}
                                  {request.sponsorshipNote && (
                                    <div className="max-w-xs truncate" title={request.sponsorshipNote}>
                                      Note: {request.sponsorshipNote}
                                    </div>
                                  )}
                                  {request.sponsorshipDate && (
                                    <div>
                                      {format(new Date(request.sponsorshipDate), 'dd MMM yyyy HH:mm', { locale: fr })}
                                    </div>
                                  )}
                                </div>
                              )}
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                    <div className="flex items-center justify-between px-4 py-3 bg-white/80" style={{ borderTop: '1px solid rgba(148,163,184,0.14)' }}>
                      <p className="text-sm text-slate-600">
                        Showing {filteredRequests.length === 0 ? 0 : startIndex + 1}-{Math.min(startIndex + itemsPerPage, filteredRequests.length)} of {filteredRequests.length}
                      </p>
                      <div className="flex items-center gap-2">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => setCurrentPage((prev) => Math.max(1, prev - 1))}
                          disabled={currentPage === 1}
                        >
                          Previous
                        </Button>
                        <div className="flex items-center gap-1">
                          {Array.from({ length: totalPages }, (_, index) => {
                            const page = index + 1;
                            const shouldShow =
                              totalPages <= 7 ||
                              page === 1 ||
                              page === totalPages ||
                              Math.abs(page - currentPage) <= 1;

                            if (!shouldShow) {
                              if (page === 2 || page === totalPages - 1) {
                                return (
                                  <span key={`ellipsis-${page}`} className="px-1 text-muted-foreground">
                                    ...
                                  </span>
                                );
                              }
                              return null;
                            }

                            return (
                              <Button
                                key={page}
                                size="sm"
                                variant={currentPage === page ? 'default' : 'outline'}
                                className="h-8 w-8 p-0"
                                onClick={() => setCurrentPage(page)}
                              >
                                {page}
                              </Button>
                            );
                          })}
                        </div>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => setCurrentPage((prev) => Math.min(totalPages, prev + 1))}
                          disabled={currentPage === totalPages}
                        >
                          Next
                        </Button>
                      </div>
                    </div>
                  </div>
                )}
              </TabsContent>
            </Tabs>
          </CardContent>
        </Card>

        {/* Confirmation Dialog */}
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogContent style={{ background: 'white', border: '1px solid rgba(8,145,178,0.2)', borderRadius: '16px' }}>
            <DialogHeader>
              <DialogTitle style={{ color: '#0e7490' }}>
                {dialogMode === 'approve' ? 'Approve Request' : 'Reject Request'}
              </DialogTitle>
              <DialogDescription style={{ color: '#475569' }}>
                {selectedRequest && (
                  <>
                    Participant: <strong>{selectedRequest.prenom} {selectedRequest.nom}</strong>
                    <br />
                    Event: <strong>{selectedRequest.event?.nom}</strong>
                  </>
                )}
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-4">
              {/* Sponsorship amount — approve only */}
              {dialogMode === 'approve' && (
                <div className="space-y-3">
                  <Label className="flex items-center gap-2">
                    <BadgeDollarSign className="w-4 h-4 text-purple-500" />
                    Montant de la prise en charge
                    {selectedRequest?.event?.prix != null && (
                      <span className="ml-auto text-xs text-muted-foreground font-normal">
                        Prix de l'événement : <strong>{selectedRequest.event.prix.toLocaleString('fr-DZ')} DA</strong>
                      </span>
                    )}
                  </Label>

                  {/* Full price option */}
                  <div
                    onClick={() => setAmountMode('full')}
                    className={`flex items-center gap-3 p-3 rounded-lg border-2 cursor-pointer transition-all ${amountMode === 'full' ? 'border-green-500 bg-green-50' : 'border-gray-200 hover:border-green-300'}`}
                  >
                    <input type="radio" checked={amountMode === 'full'} onChange={() => setAmountMode('full')} className="w-4 h-4 text-green-600" />
                    <div>
                      <p className="text-sm font-semibold text-gray-900">Prise en charge totale (100%)</p>
                      {selectedRequest?.event?.prix != null && (
                        <p className="text-xs text-gray-500">{selectedRequest.event.prix.toLocaleString('fr-DZ')} DA</p>
                      )}
                    </div>
                  </div>

                  {/* Custom amount option */}
                  <div
                    onClick={() => setAmountMode('custom')}
                    className={`flex items-start gap-3 p-3 rounded-lg border-2 cursor-pointer transition-all ${amountMode === 'custom' ? 'border-purple-500 bg-purple-50' : 'border-gray-200 hover:border-purple-300'}`}
                  >
                    <input type="radio" checked={amountMode === 'custom'} onChange={() => setAmountMode('custom')} className="w-4 h-4 text-purple-600 mt-0.5" />
                    <div className="flex-1 space-y-2">
                      <p className="text-sm font-semibold text-gray-900">Montant personnalisé</p>
                      {amountMode === 'custom' && (
                        <div className="flex items-center gap-2">
                          <Input
                            type="number"
                            min="0"
                            step="0.01"
                            placeholder="Ex: 2500"
                            value={customAmount}
                            onChange={(e) => setCustomAmount(e.target.value)}
                            onClick={(e) => e.stopPropagation()}
                            className="h-8 max-w-[160px]"
                            autoFocus
                          />
                          <span className="text-sm text-gray-500">DA</span>
                          {selectedRequest?.event?.prix != null && customAmount && (
                            <span className="text-xs text-muted-foreground">
                              ({Math.round((parseFloat(customAmount) / selectedRequest.event.prix) * 100)}%)
                            </span>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}

              <div className="space-y-2">
                <Label htmlFor="note">Note (optional)</Label>
                <Textarea
                  id="note"
                  placeholder={
                    dialogMode === 'approve'
                      ? 'Add a note for the participant...'
                      : 'Explain the reason for rejection...'
                  }
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  rows={3}
                />
              </div>
            </div>

            <DialogFooter>
              <Button
                variant="outline"
                onClick={() => setIsDialogOpen(false)}
                disabled={processing}
              >
                Cancel
              </Button>
              <Button
                onClick={handleConfirm}
                disabled={processing}
                variant={dialogMode === 'approve' ? 'default' : 'destructive'}
              >
                {processing ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Processing...
                  </>
                ) : (
                  <>
                    {dialogMode === 'approve' ? (
                      <>
                        <CheckCircle className="w-4 h-4 mr-2" />
                        Approve
                      </>
                    ) : (
                      <>
                        <XCircle className="w-4 h-4 mr-2" />
                        Reject
                      </>
                    )}
                  </>
                )}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </AppLayout>
  );
}
