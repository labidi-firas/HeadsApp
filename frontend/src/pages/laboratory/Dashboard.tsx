import { useEffect, useState } from 'react';
import { AppLayout } from '@/components/layout/AppLayout';
import { KPICard } from '@/components/dashboard/KPICard';
import { AIScoreCard } from '@/components/dashboard/AIScoreCard';
import { RecentActivity } from '@/components/dashboard/RecentActivity';
import { mockDashboardStats, mockActivities } from '@/data/mockData';
import { useAuth } from '@/contexts/AuthContext';
import { getSponsorshipStats, type SponsorshipStats } from '@/lib/api/sponsorships';
import axiosInstance from '@/lib/axios';
import { 
  Users, 
  CheckCircle, 
  Clock, 
  XCircle,
  UserPlus,
  Loader2,
  Calendar
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { useNavigate } from 'react-router-dom';

function LaboratoryDashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const stats = mockDashboardStats;
  const [sponsorshipStats, setSponsorshipStats] = useState<SponsorshipStats | null>(null);
  const [loadingSponsorship, setLoadingSponsorship] = useState(true);
  const [userStats, setUserStats] = useState<any>(null);
  const [loadingUserStats, setLoadingUserStats] = useState(true);
  const [selectedUser, setSelectedUser] = useState<any>(null);
  const [userDetails, setUserDetails] = useState<any>(null);
  const [loadingUserDetails, setLoadingUserDetails] = useState(false);
  const [showUserModal, setShowUserModal] = useState(false);

  useEffect(() => {
    if (user?.laboratoireId) {
      loadSponsorshipStats();
      loadUserStats();
    }
  }, [user]);

  const loadSponsorshipStats = async () => {
    try {
      setLoadingSponsorship(true);
      const data = await getSponsorshipStats(user!.laboratoireId!);
      setSponsorshipStats(data);
    } catch (error) {
      console.error('Error loading sponsorship stats:', error);
    } finally {
      setLoadingSponsorship(false);
    }
  };

  const loadUserStats = async () => {
    try {
      setLoadingUserStats(true);
      const response = await axiosInstance.get(
        `/laboratories/${user!.laboratoireId}/user-statistics`
      );
      if (response.data.success) {
        setUserStats(response.data.data);
      }
    } catch (error) {
      console.error('Error loading user stats:', error);
    } finally {
      setLoadingUserStats(false);
    }
  };

  const handleUserClick = async (selectedUserData: any) => {
    setSelectedUser(selectedUserData);
    setShowUserModal(true);
    setLoadingUserDetails(true);
    
    const labId = user?.laboratoireId;

    try {
      // Fetch all sponsorships for this lab
      const sponsorshipsResponse = await axiosInstance.get(
        `/prises-en-charge/laboratory/${labId}`
      );
      
      // Fetch all registration requests for this lab
      const requestsResponse = await axiosInstance.get(
        `/sponsorships/laboratory/${labId}/all`
      ).catch(() => ({ data: { data: [] } }));

      // Filter by email
      const userSponsorships = (sponsorshipsResponse.data.data || sponsorshipsResponse.data || [])
        .filter((s: any) => s.email?.toLowerCase() === selectedUserData.email.toLowerCase());

      const userRequests = (requestsResponse.data.data || [])
        .filter((r: any) => r.email?.toLowerCase() === selectedUserData.email.toLowerCase());

      // Fetch event details for all event IDs
      const eventIds: string[] = [...new Set(selectedUserData.eventIds)] as string[];
      const eventsPromises = eventIds.map((id: string) =>
        axiosInstance.get(`/events/${id}`).catch(() => null)
      );
      
      const eventsResponses = await Promise.all(eventsPromises);
      const events = eventsResponses
        .filter((r: any) => r && r.data?.success)
        .map((r: any) => r.data.data);

      setUserDetails({
        ...selectedUserData,
        sponsorships: userSponsorships,
        requests: userRequests,
        events,
      });
    } catch (error) {
      console.error('Error loading user details:', error);
      setUserDetails({ ...selectedUserData, sponsorships: [], requests: [], events: [] });
    } finally {
      setLoadingUserDetails(false);
    }
  };

  const closeUserModal = () => {
    setShowUserModal(false);
    setSelectedUser(null);
    setUserDetails(null);
  };

  return (
    <AppLayout 
      title="Dashboard" 
      subtitle="Overview of your sponsorship declarations and requests"
    >
      <div className="space-y-6 animate-fade-in-up">
        {/* Sponsorship Requests Section */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="flex items-center gap-2">
                  <UserPlus className="w-5 h-5" />
                  Event Registration Requests
                </CardTitle>
                <CardDescription>
                  Participants requesting sponsorship for events
                </CardDescription>
              </div>
              <Button onClick={() => navigate('/sponsorship-requests')}>
                View All Requests
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            {loadingSponsorship ? (
              <div className="flex items-center justify-center py-8">
                <Loader2 className="w-6 h-6 animate-spin text-primary" />
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <div className="text-center p-4 bg-orange-50 dark:bg-orange-950/20 rounded-lg">
                  <Clock className="w-8 h-8 mx-auto mb-2 text-orange-600" />
                  <div className="text-2xl font-bold text-orange-600">
                    {sponsorshipStats?.pending || 0}
                  </div>
                  <div className="text-sm text-muted-foreground">Pending</div>
                </div>
                <div className="text-center p-4 bg-green-50 dark:bg-green-950/20 rounded-lg">
                  <CheckCircle className="w-8 h-8 mx-auto mb-2 text-green-600" />
                  <div className="text-2xl font-bold text-green-600">
                    {sponsorshipStats?.approved || 0}
                  </div>
                  <div className="text-sm text-muted-foreground">Approved</div>
                </div>
                <div className="text-center p-4 bg-red-50 dark:bg-red-950/20 rounded-lg">
                  <XCircle className="w-8 h-8 mx-auto mb-2 text-red-600" />
                  <div className="text-2xl font-bold text-red-600">
                    {sponsorshipStats?.rejected || 0}
                  </div>
                  <div className="text-sm text-muted-foreground">Rejected</div>
                </div>
                <div className="text-center p-4 bg-blue-50 dark:bg-blue-950/20 rounded-lg">
                  <Users className="w-8 h-8 mx-auto mb-2 text-blue-600" />
                  <div className="text-2xl font-bold text-blue-600">
                    {sponsorshipStats?.total || 0}
                  </div>
                  <div className="text-sm text-muted-foreground">Total</div>
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* User Statistics Section */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="flex items-center gap-2">
                  <Users className="w-5 h-5" />
                  Registered Users Statistics
                </CardTitle>
                <CardDescription>
                  Users registered with your laboratory and their event participation
                </CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            {loadingUserStats ? (
              <div className="flex items-center justify-center py-8">
                <Loader2 className="w-6 h-6 animate-spin text-primary" />
              </div>
            ) : userStats ? (
              <div className="space-y-6">
                {/* Summary Stats */}
                <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                  <div className="text-center p-4 bg-purple-50 dark:bg-purple-950/20 rounded-lg">
                    <Users className="w-8 h-8 mx-auto mb-2 text-purple-600" />
                    <div className="text-2xl font-bold text-purple-600">
                      {userStats.stats.totalUsers}
                    </div>
                    <div className="text-sm text-muted-foreground">Total Users</div>
                  </div>
                  <div className="text-center p-4 bg-blue-50 dark:bg-blue-950/20 rounded-lg">
                    <Calendar className="w-8 h-8 mx-auto mb-2 text-blue-600" />
                    <div className="text-2xl font-bold text-blue-600">
                      {userStats.stats.totalEvents}
                    </div>
                    <div className="text-sm text-muted-foreground">Total Events</div>
                  </div>
                  <div className="text-center p-4 bg-indigo-50 dark:bg-indigo-950/20 rounded-lg">
                    <CheckCircle className="w-8 h-8 mx-auto mb-2 text-indigo-600" />
                    <div className="text-2xl font-bold text-indigo-600">
                      {userStats.stats.totalSponsorships}
                    </div>
                    <div className="text-sm text-muted-foreground">Sponsorships</div>
                  </div>
                  <div className="text-center p-4 bg-teal-50 dark:bg-teal-950/20 rounded-lg">
                    <UserPlus className="w-8 h-8 mx-auto mb-2 text-teal-600" />
                    <div className="text-2xl font-bold text-teal-600">
                      {userStats.stats.averageEventsPerUser}
                    </div>
                    <div className="text-sm text-muted-foreground">Avg Events/User</div>
                  </div>
                </div>

                {/* Top Users Table */}
                {userStats.users && userStats.users.length > 0 && (
                  <div className="mt-6">
                    <h3 className="text-sm font-semibold mb-3">Top Users by Event Participation</h3>
                    <div className="border rounded-lg overflow-hidden">
                      <table className="w-full">
                        <thead className="bg-muted">
                          <tr>
                            <th className="text-left p-3 text-sm font-medium">Name</th>
                            <th className="text-left p-3 text-sm font-medium">Email</th>
                            <th className="text-center p-3 text-sm font-medium">Events</th>
                            <th className="text-center p-3 text-sm font-medium">Sponsorships</th>
                            <th className="text-center p-3 text-sm font-medium">Status</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y">
                          {userStats.users.slice(0, 10).map((user: any, index: number) => (
                            <tr 
                              key={index} 
                              className="hover:bg-muted/50 cursor-pointer transition-colors"
                              onClick={() => handleUserClick(user)}
                            >
                              <td className="p-3 text-sm">
                                {user.nom} {user.prenom}
                              </td>
                              <td className="p-3 text-sm text-muted-foreground">
                                {user.email}
                              </td>
                              <td className="p-3 text-center">
                                <span className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-blue-100 text-blue-700 font-semibold text-sm">
                                  {user.eventCount}
                                </span>
                              </td>
                              <td className="p-3 text-center text-sm">
                                {user.sponsorshipCount || 0}
                              </td>
                              <td className="p-3 text-center">
                                <div className="flex items-center justify-center gap-1 text-xs">
                                  {user.pendingCount > 0 && (
                                    <span className="px-2 py-1 bg-orange-100 text-orange-700 rounded">
                                      {user.pendingCount} pending
                                    </span>
                                  )}
                                  {user.approvedCount > 0 && (
                                    <span className="px-2 py-1 bg-green-100 text-green-700 rounded">
                                      {user.approvedCount} approved
                                    </span>
                                  )}
                                  {!user.pendingCount && !user.approvedCount && (
                                    <span className="text-muted-foreground">-</span>
                                  )}
                                </div>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                    {userStats.users.length > 10 && (
                      <p className="text-sm text-muted-foreground text-center mt-3">
                        Showing top 10 of {userStats.users.length} users
                      </p>
                    )}
                  </div>
                )}
              </div>
            ) : (
              <div className="text-center py-8 text-muted-foreground">
                No user data available
              </div>
            )}
          </CardContent>
        </Card>

        {/* Manual Declarations Section */}
        <div>
          <h2 className="text-lg font-semibold mb-4">Manual Declarations</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <KPICard
              title="Total Declared"
              value={stats.totalDeclared}
              icon={<Users className="w-6 h-6" />}
              variant="default"
            />
            <KPICard
              title="Validated"
              value={stats.validated}
              icon={<CheckCircle className="w-6 h-6" />}
              variant="success"
              trend={{ value: 12, isPositive: true }}
            />
            <KPICard
              title="Pending"
              value={stats.pending}
              icon={<Clock className="w-6 h-6" />}
              variant="warning"
            />
            <KPICard
              title="Rejected"
              value={stats.rejected}
              icon={<XCircle className="w-6 h-6" />}
              variant="destructive"
              trend={{ value: 3, isPositive: false }}
            />
          </div>
        </div>

        {/* AI Stats and Activity */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <AIScoreCard
            averageScore={stats.averageScore}
            validationRate={stats.validationRate}
            totalAnalyzed={stats.totalDeclared}
          />
          <RecentActivity activities={mockActivities} />
        </div>
      </div>

      {/* User Detail Modal */}
      <Dialog open={showUserModal} onOpenChange={closeUserModal}>
        <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-xl">
              <Users className="h-5 w-5 text-primary" />
              {selectedUser?.nom} {selectedUser?.prenom}
            </DialogTitle>
            <DialogDescription>{selectedUser?.email}</DialogDescription>
          </DialogHeader>

          {loadingUserDetails ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="w-8 h-8 animate-spin text-primary" />
            </div>
          ) : userDetails ? (
            <div className="space-y-6 mt-2">
              
              {/* Stats Row */}
              <div className="grid grid-cols-3 gap-3">
                <div className="text-center p-3 bg-blue-50 rounded-lg">
                  <div className="text-2xl font-bold text-blue-600">{userDetails.eventCount}</div>
                  <div className="text-xs text-muted-foreground mt-1">Events</div>
                </div>
                <div className="text-center p-3 bg-purple-50 rounded-lg">
                  <div className="text-2xl font-bold text-purple-600">{userDetails.sponsorshipCount || 0}</div>
                  <div className="text-xs text-muted-foreground mt-1">Sponsorships</div>
                </div>
                <div className="text-center p-3 bg-teal-50 rounded-lg">
                  <div className="text-2xl font-bold text-teal-600">{userDetails.requestCount || 0}</div>
                  <div className="text-xs text-muted-foreground mt-1">Requests</div>
                </div>
              </div>

              {/* Events Participated */}
              {userDetails.events && userDetails.events.length > 0 && (
                <div>
                  <h3 className="font-semibold text-sm mb-3 flex items-center gap-2">
                    <Calendar className="h-4 w-4" />
                    Events Participated ({userDetails.events.length})
                  </h3>
                  <div className="space-y-2">
                    {userDetails.events.map((event: any, index: number) => (
                      <div key={index} className="flex items-center justify-between p-3 border rounded-lg bg-muted/30">
                        <div>
                          <div className="font-medium text-sm">{event.nom}</div>
                          <div className="text-xs text-muted-foreground mt-0.5">
                            {event.dateDebut ? new Date(event.dateDebut).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' }) : '—'}
                            {event.location?.ville ? ` • ${event.location.ville}` : ''}
                          </div>
                        </div>
                        <Badge variant={event.status === 'PUBLISHED' ? 'default' : 'secondary'} className="text-xs">
                          {event.status || 'N/A'}
                        </Badge>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Sponsorships from this lab */}
              {userDetails.sponsorships && userDetails.sponsorships.length > 0 && (
                <div>
                  <h3 className="font-semibold text-sm mb-3 flex items-center gap-2">
                    <CheckCircle className="h-4 w-4 text-green-600" />
                    Sponsorships from This Lab ({userDetails.sponsorships.length})
                  </h3>
                  <div className="space-y-2">
                    {userDetails.sponsorships.map((s: any, index: number) => (
                      <div key={index} className="flex items-center justify-between p-3 border rounded-lg">
                        <div>
                          <div className="text-sm font-medium">{s.specialite || 'No specialty'}</div>
                          <div className="text-xs text-muted-foreground mt-0.5">
                            {s.institution || '—'}{s.ville ? ` • ${s.ville}` : ''}
                          </div>
                          <div className="text-xs text-muted-foreground">
                            Added: {s.dateCreation ? new Date(s.dateCreation).toLocaleDateString('fr-FR') : '—'}
                            {s.source ? ` • via ${s.source}` : ''}
                          </div>
                        </div>
                        <Badge
                          className="text-xs"
                          variant={
                            s.statut === 'accepte' || s.statut === 'valide' ? 'default' :
                            s.statut === 'refuse' ? 'destructive' : 'secondary'
                          }
                        >
                          {s.statut || 'pending'}
                        </Badge>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Registration Requests */}
              {userDetails.requests && userDetails.requests.length > 0 && (
                <div>
                  <h3 className="font-semibold text-sm mb-3 flex items-center gap-2">
                    <UserPlus className="h-4 w-4 text-blue-600" />
                    Registration Requests ({userDetails.requests.length})
                  </h3>
                  <div className="space-y-2">
                    {userDetails.requests.map((r: any, index: number) => (
                      <div key={index} className="flex items-center justify-between p-3 border rounded-lg">
                        <div>
                          <div className="text-sm font-medium">{r.event?.nom || 'Unknown Event'}</div>
                          <div className="text-xs text-muted-foreground mt-0.5">
                            {r.specialty || '—'}{r.institution ? ` • ${r.institution}` : ''}
                          </div>
                          <div className="text-xs text-muted-foreground">
                            {r.createdAt ? new Date(r.createdAt).toLocaleDateString('fr-FR') : '—'}
                          </div>
                        </div>
                        <Badge
                          className="text-xs"
                          variant={
                            r.sponsorshipStatus === 'approved' ? 'default' :
                            r.sponsorshipStatus === 'rejected' ? 'destructive' : 'secondary'
                          }
                        >
                          {r.sponsorshipStatus || 'none'}
                        </Badge>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {userDetails.events?.length === 0 && userDetails.sponsorships?.length === 0 && userDetails.requests?.length === 0 && (
                <div className="text-center text-muted-foreground py-6">No detailed records found</div>
              )}
            </div>
          ) : null}
        </DialogContent>
      </Dialog>
    </AppLayout>
  );
}

export default LaboratoryDashboard;
