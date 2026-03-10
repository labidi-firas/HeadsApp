import { useEffect, useState } from 'react';
import { AppLayout } from '@/components/layout/AppLayout';
import { useAuth } from '@/contexts/AuthContext';
import {
  getAllSponsorships,
  getSponsorshipStats,
  approveSponorship,
  rejectSponorship,
  type SponsorshipRequest,
  type SponsorshipStats,
} from '@/lib/api/sponsorships';
import { Button } from '@/components/ui/button';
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
} from 'lucide-react';
import { toast } from 'sonner';
import { format } from 'date-fns';
import { fr } from 'date-fns/locale';

export default function SponsorshipRequests() {
  const { user } = useAuth();
  const [allRequests, setAllRequests] = useState<SponsorshipRequest[]>([]);
  const [filteredRequests, setFilteredRequests] = useState<SponsorshipRequest[]>([]);
  const [stats, setStats] = useState<SponsorshipStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedRequest, setSelectedRequest] = useState<SponsorshipRequest | null>(null);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [dialogMode, setDialogMode] = useState<'approve' | 'reject'>('approve');
  const [note, setNote] = useState('');
  const [processing, setProcessing] = useState(false);
  const [activeTab, setActiveTab] = useState<'all' | 'pending' | 'approved' | 'rejected'>('all');

  useEffect(() => {
    if (user?.laboratoireId) {
      loadData();
    }
  }, [user]);

  useEffect(() => {
    // Filter requests based on active tab
    switch (activeTab) {
      case 'pending':
        setFilteredRequests(allRequests.filter(r => r.sponsorshipStatus === 'pending'));
        break;
      case 'approved':
        setFilteredRequests(allRequests.filter(r => r.sponsorshipStatus === 'approved'));
        break;
      case 'rejected':
        setFilteredRequests(allRequests.filter(r => r.sponsorshipStatus === 'rejected'));
        break;
      default:
        setFilteredRequests(allRequests);
    }
  }, [activeTab, allRequests]);

  const loadData = async () => {
    try {
      setLoading(true);
      const [requestsData, statsData] = await Promise.all([
        getAllSponsorships(user!.laboratoireId!),
        getSponsorshipStats(user!.laboratoireId!),
      ]);
      setAllRequests(requestsData);
      setStats(statsData);
    } catch (error) {
      console.error('Error loading sponsorship data:', error);
      toast.error('Error loading requests');
    } finally {
      setLoading(false);
    }
  };

  const openApproveDialog = (request: SponsorshipRequest) => {
    setSelectedRequest(request);
    setDialogMode('approve');
    setNote('');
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
        await approveSponorship(selectedRequest.id, note);
        toast.success('Request approved successfully!');
      } else {
        await rejectSponorship(selectedRequest.id, note);
        toast.error('Request rejected');
      }
      setIsDialogOpen(false);
      setSelectedRequest(null);
      setNote('');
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
      <AppLayout title="Sponsorship Requests" subtitle="Manage sponsorship requests">
        <div className="flex items-center justify-center h-64">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
        </div>
      </AppLayout>
    );
  }

  return (
    <AppLayout title="Sponsorship Requests" subtitle="Manage sponsorship requests">
      <div className="space-y-6 animate-fade-in-up">
        {/* Statistics Cards */}
        <div className="grid gap-4 md:grid-cols-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Pending</CardTitle>
              <Clock className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats?.pending || 0}</div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Approved</CardTitle>
              <ThumbsUp className="h-4 w-4 text-green-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats?.approved || 0}</div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Rejected</CardTitle>
              <ThumbsDown className="h-4 w-4 text-red-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats?.rejected || 0}</div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total</CardTitle>
              <Users className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats?.total || 0}</div>
            </CardContent>
          </Card>
        </div>

        {/* Requests Table */}
        <Card>
          <CardHeader>
            <CardTitle>Sponsorship Requests</CardTitle>
            <CardDescription>
              {allRequests.length} total request{allRequests.length !== 1 ? 's' : ''}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as any)} className="w-full">
              <TabsList className="grid w-full grid-cols-4 mb-4">
                <TabsTrigger value="all" className="flex items-center gap-2">
                  <Filter className="w-4 h-4" />
                  All ({allRequests.length})
                </TabsTrigger>
                <TabsTrigger value="pending" className="flex items-center gap-2">
                  <Clock className="w-4 h-4" />
                  Pending ({stats?.pending || 0})
                </TabsTrigger>
                <TabsTrigger value="approved" className="flex items-center gap-2">
                  <ThumbsUp className="w-4 h-4" />
                  Approved ({stats?.approved || 0})
                </TabsTrigger>
                <TabsTrigger value="rejected" className="flex items-center gap-2">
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
                  <div className="border rounded-lg overflow-hidden">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Participant</TableHead>
                          <TableHead>Email</TableHead>
                          <TableHead>Event</TableHead>
                          <TableHead>Function</TableHead>
                          <TableHead>Status</TableHead>
                          <TableHead>Date</TableHead>
                          <TableHead className="text-right">Actions</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {filteredRequests.map((request) => (
                          <TableRow key={request.id}>
                            <TableCell className="font-medium">
                              {request.prenom} {request.nom}
                            </TableCell>
                            <TableCell className="text-sm">{request.email}</TableCell>
                            <TableCell className="text-sm">
                              {request.event?.nom || 'N/A'}
                            </TableCell>
                            <TableCell>
                              <Badge variant="outline">{request.fonction}</Badge>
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
                            <TableCell className="text-sm">
                              {format(new Date(request.createdAt), 'dd MMM yyyy', { locale: fr })}
                            </TableCell>
                            <TableCell className="text-right">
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
                                <div className="text-xs text-muted-foreground">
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
                  </div>
                )}
              </TabsContent>
            </Tabs>
          </CardContent>
        </Card>

        {/* Confirmation Dialog */}
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>
                {dialogMode === 'approve' ? 'Approve Request' : 'Reject Request'}
              </DialogTitle>
              <DialogDescription>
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
