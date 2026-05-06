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
  Calendar,
  ArrowRight,
  TrendingUp,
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
      subtitle="Clinical operations view for declarations, sponsorship requests, and participant activity"
      layoutVariant="laboratory-dashboard"
      heroRight={sponsorshipStats && (
        <>
          <div className="flex items-center gap-2 rounded-xl border border-[#b9c6d4] bg-[#edf2f7]/90 px-4 py-2 text-slate-800 shadow-[0_8px_20px_rgba(79,107,134,0.14)] backdrop-blur-sm">
            <Clock className="w-4 h-4 text-[#5f7b96]" />
            <span className="text-sm font-semibold">{sponsorshipStats.pending ?? '—'} Pending</span>
          </div>
          <div className="flex items-center gap-2 rounded-xl border border-emerald-300/40 bg-white/85 px-4 py-2 text-slate-800 shadow-[0_8px_20px_rgba(16,185,129,0.12)] backdrop-blur-sm">
            <CheckCircle className="w-4 h-4 text-emerald-600" />
            <span className="text-sm font-semibold">{sponsorshipStats.approved ?? '—'} Approved</span>
          </div>
        </>
      )}
    >
      <div className="space-y-6 animate-fade-in-up text-slate-900">
        {/* Sponsorship Requests Section */}
        <div className="space-y-4 rounded-2xl border border-[#b9c6d4] bg-gradient-to-br from-[#dfe7ef] via-[#e7eef5] to-[#d8e2ec] p-5 shadow-[0_20px_45px_rgba(79,107,134,0.16)]">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-semibold flex items-center gap-2 text-slate-900">
                <UserPlus className="w-5 h-5 text-[#5f7b96]" />
                Clinical Sponsorship Requests
              </h2>
              <p className="mt-0.5 text-sm text-slate-600">
                Physicians and participants requesting sponsorship for congress events
              </p>
            </div>
            <Button
              variant="outline"
              className="gap-2 border-[#b9c6d4] bg-[#f2f6fa] text-slate-800 hover:border-[#9fb2c6] hover:bg-[#e7eef5] hover:text-[#4f6b86]"
              onClick={() => navigate('/sponsorship-requests')}
            >
              View All Requests
              <ArrowRight className="w-4 h-4" />
            </Button>
          </div>

          {loadingSponsorship ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="w-6 h-6 animate-spin text-primary" />
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
              {/* Pending */}
              <div
                className="group relative cursor-pointer overflow-hidden rounded-2xl border border-[#b9c6d4] bg-gradient-to-br from-[#e3eaf2] to-[#f5f8fb] transition-all hover:-translate-y-1 hover:border-[#9fb2c6] hover:shadow-[0_16px_35px_rgba(79,107,134,0.2)]"
                onClick={() => navigate('/sponsorship-requests')}
              >
                <div className="absolute -right-4 -top-4 h-24 w-24 rounded-full bg-[#d6e0ea]/90" />
                <div className="absolute -right-1 bottom-2 h-14 w-14 rounded-full bg-[#e3ebf3]/90" />
                <div className="relative p-5">
                  <div className="flex items-center justify-between mb-6">
                    <span className="text-xs font-bold uppercase tracking-widest text-[#4f6b86]">Pending</span>
                    {(sponsorshipStats?.pending ?? 0) > 0 && (
                      <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-[#d4dee8] px-1.5 text-[10px] font-bold text-[#4f6b86] animate-pulse">
                        new
                      </span>
                    )}
                  </div>
                  <div className="flex items-end justify-between">
                    <div>
                      <div className="mb-1 text-5xl font-black leading-none text-slate-900">
                        {sponsorshipStats?.pending ?? 0}
                      </div>
                      <div className="text-sm font-medium text-slate-600">
                        {sponsorshipStats?.total
                          ? `${Math.round(((sponsorshipStats.pending ?? 0) / sponsorshipStats.total) * 100)}% of total`
                          : 'No requests yet'}
                      </div>
                    </div>
                    <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#d6e1ec]">
                      <Clock className="w-6 h-6 text-[#4f6b86]" />
                    </div>
                  </div>
                  <div className="mt-4 h-1 overflow-hidden rounded-full bg-[#d3dde8]">
                    <div
                      className="h-full rounded-full bg-[#6f87a0] transition-all duration-700"
                      style={{ width: `${sponsorshipStats?.total ? Math.round(((sponsorshipStats.pending ?? 0) / sponsorshipStats.total) * 100) : 0}%` }}
                    />
                  </div>
                </div>
              </div>

              {/* Approved */}
              <div
                className="group relative cursor-pointer overflow-hidden rounded-2xl border border-emerald-300 bg-gradient-to-br from-emerald-100/70 to-white transition-all hover:-translate-y-1 hover:border-emerald-400 hover:shadow-[0_16px_35px_rgba(5,150,105,0.16)]"
                onClick={() => navigate('/sponsorship-requests')}
              >
                <div className="absolute -right-4 -top-4 h-24 w-24 rounded-full bg-emerald-100/80" />
                <div className="absolute -right-1 bottom-2 h-14 w-14 rounded-full bg-emerald-50/90" />
                <div className="relative p-5">
                  <div className="flex items-center justify-between mb-6">
                    <span className="text-xs font-bold uppercase tracking-widest text-emerald-700">Approved</span>
                    <TrendingUp className="w-4 h-4 text-emerald-700/70" />
                  </div>
                  <div className="flex items-end justify-between">
                    <div>
                      <div className="mb-1 text-5xl font-black leading-none text-slate-900">
                        {sponsorshipStats?.approved ?? 0}
                      </div>
                      <div className="text-sm font-medium text-slate-600">
                        {sponsorshipStats?.total
                          ? `${Math.round(((sponsorshipStats.approved ?? 0) / sponsorshipStats.total) * 100)}% approval rate`
                          : 'No requests yet'}
                      </div>
                    </div>
                    <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-100">
                      <CheckCircle className="w-6 h-6 text-emerald-700" />
                    </div>
                  </div>
                  <div className="mt-4 h-1 overflow-hidden rounded-full bg-emerald-100">
                    <div
                      className="h-full rounded-full bg-emerald-500 transition-all duration-700"
                      style={{ width: `${sponsorshipStats?.total ? Math.round(((sponsorshipStats.approved ?? 0) / sponsorshipStats.total) * 100) : 0}%` }}
                    />
                  </div>
                </div>
              </div>

              {/* Rejected */}
              <div
                className="group relative cursor-pointer overflow-hidden rounded-2xl border border-rose-300 bg-gradient-to-br from-rose-100/70 to-white transition-all hover:-translate-y-1 hover:border-rose-400 hover:shadow-[0_16px_35px_rgba(225,29,72,0.14)]"
                onClick={() => navigate('/sponsorship-requests')}
              >
                <div className="absolute -right-4 -top-4 h-24 w-24 rounded-full bg-rose-100/80" />
                <div className="absolute -right-1 bottom-2 h-14 w-14 rounded-full bg-rose-50/90" />
                <div className="relative p-5">
                  <div className="flex items-center justify-between mb-6">
                    <span className="text-xs font-bold uppercase tracking-widest text-rose-700">Rejected</span>
                  </div>
                  <div className="flex items-end justify-between">
                    <div>
                      <div className="mb-1 text-5xl font-black leading-none text-slate-900">
                        {sponsorshipStats?.rejected ?? 0}
                      </div>
                      <div className="text-sm font-medium text-slate-600">
                        {sponsorshipStats?.total
                          ? `${Math.round(((sponsorshipStats.rejected ?? 0) / sponsorshipStats.total) * 100)}% of total`
                          : 'No requests yet'}
                      </div>
                    </div>
                    <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-rose-100">
                      <XCircle className="w-6 h-6 text-rose-700" />
                    </div>
                  </div>
                  <div className="mt-4 h-1 overflow-hidden rounded-full bg-rose-100">
                    <div
                      className="h-full rounded-full bg-rose-500 transition-all duration-700"
                      style={{ width: `${sponsorshipStats?.total ? Math.round(((sponsorshipStats.rejected ?? 0) / sponsorshipStats.total) * 100) : 0}%` }}
                    />
                  </div>
                </div>
              </div>

              {/* Total */}
              <div
                className="group relative cursor-pointer overflow-hidden rounded-2xl border border-indigo-300 bg-gradient-to-br from-indigo-100/65 to-white transition-all hover:-translate-y-1 hover:border-indigo-400 hover:shadow-[0_16px_35px_rgba(79,70,229,0.16)]"
                onClick={() => navigate('/sponsorship-requests')}
              >
                <div className="absolute -right-4 -top-4 h-24 w-24 rounded-full bg-indigo-100/80" />
                <div className="absolute -right-1 bottom-2 h-14 w-14 rounded-full bg-indigo-50/90" />
                <div className="relative p-5">
                  <div className="flex items-center justify-between mb-6">
                    <span className="text-xs font-bold uppercase tracking-widest text-indigo-700">Total</span>
                  </div>
                  <div className="flex items-end justify-between">
                    <div>
                      <div className="mb-1 text-5xl font-black leading-none text-slate-900">
                        {sponsorshipStats?.total ?? 0}
                      </div>
                      <div className="text-sm font-medium text-slate-600">All time requests</div>
                    </div>
                    <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-100">
                      <Users className="w-6 h-6 text-indigo-700" />
                    </div>
                  </div>
                  <div className="mt-4 h-1 overflow-hidden rounded-full bg-indigo-100">
                    <div className="h-full w-full rounded-full bg-indigo-500" />
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* User Statistics Section */}
        <Card className="border-[#b9c6d4] bg-gradient-to-br from-[#dfe7ef] via-[#e7eef5] to-[#d8e2ec] text-slate-900 shadow-[0_20px_45px_rgba(79,107,134,0.16)]">
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="flex items-center gap-2 text-slate-900">
                  <Users className="w-5 h-5 text-[#5f7b96]" />
                  Registered Users Analytics
                </CardTitle>
                <CardDescription className="text-slate-600">
                  Laboratory-registered users and their event participation metrics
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
                  <div className="rounded-xl border border-sky-300 bg-gradient-to-br from-sky-100/85 to-white p-4 text-center shadow-[0_10px_24px_rgba(14,116,144,0.1)]">
                    <Users className="mx-auto mb-2 h-8 w-8 text-sky-600" />
                    <div className="text-2xl font-bold text-slate-900">
                      {userStats.stats.totalUsers}
                    </div>
                    <div className="text-sm text-slate-600">Total Users</div>
                  </div>
                  <div className="rounded-xl border border-blue-300 bg-gradient-to-br from-blue-100/75 to-white p-4 text-center shadow-[0_10px_24px_rgba(14,116,144,0.1)]">
                    <Calendar className="mx-auto mb-2 h-8 w-8 text-sky-600" />
                    <div className="text-2xl font-bold text-slate-900">
                      {userStats.stats.totalEvents}
                    </div>
                    <div className="text-sm text-slate-600">Total Events</div>
                  </div>
                  <div className="rounded-xl border border-emerald-300 bg-gradient-to-br from-emerald-100/75 to-white p-4 text-center shadow-[0_10px_24px_rgba(14,116,144,0.1)]">
                    <CheckCircle className="mx-auto mb-2 h-8 w-8 text-sky-600" />
                    <div className="text-2xl font-bold text-slate-900">
                      {userStats.stats.totalSponsorships}
                    </div>
                    <div className="text-sm text-slate-600">Sponsorships</div>
                  </div>
                  <div className="rounded-xl border border-cyan-300 bg-gradient-to-br from-cyan-100/75 to-white p-4 text-center shadow-[0_10px_24px_rgba(14,116,144,0.1)]">
                    <UserPlus className="mx-auto mb-2 h-8 w-8 text-sky-600" />
                    <div className="text-2xl font-bold text-slate-900">
                      {userStats.stats.averageEventsPerUser}
                    </div>
                    <div className="text-sm text-slate-600">Avg Events/User</div>
                  </div>
                </div>

                {/* Top Users Table */}
                {userStats.users && userStats.users.length > 0 && (
                  <div className="mt-6">
                    <h3 className="mb-3 text-sm font-semibold text-slate-900">Top Users by Event Participation</h3>
                    <div className="overflow-hidden rounded-xl border border-sky-200 bg-white">
                      <table className="w-full">
                        <thead className="bg-sky-50">
                          <tr>
                            <th className="p-3 text-left text-sm font-medium text-slate-700">Name</th>
                            <th className="p-3 text-left text-sm font-medium text-slate-700">Email</th>
                            <th className="p-3 text-center text-sm font-medium text-slate-700">Events</th>
                            <th className="p-3 text-center text-sm font-medium text-slate-700">Sponsorships</th>
                            <th className="p-3 text-center text-sm font-medium text-slate-700">Status</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-sky-100">
                          {userStats.users.slice(0, 10).map((user: any, index: number) => (
                            <tr 
                              key={index} 
                              className="cursor-pointer transition-colors hover:bg-sky-50"
                              onClick={() => handleUserClick(user)}
                            >
                              <td className="p-3 text-sm text-slate-900">
                                {user.nom} {user.prenom}
                              </td>
                              <td className="p-3 text-sm text-slate-600">
                                {user.email}
                              </td>
                              <td className="p-3 text-center">
                                <span className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-sky-300/40 bg-sky-100 text-sm font-semibold text-sky-700">
                                  {user.eventCount}
                                </span>
                              </td>
                              <td className="p-3 text-center text-sm text-slate-700">
                                {user.sponsorshipCount || 0}
                              </td>
                              <td className="p-3 text-center">
                                <div className="flex items-center justify-center gap-1 text-xs">
                                  {user.pendingCount > 0 && (
                                    <span className="rounded border border-amber-300/40 bg-amber-100 px-2 py-1 text-amber-800">
                                      {user.pendingCount} pending
                                    </span>
                                  )}
                                  {user.approvedCount > 0 && (
                                    <span className="rounded border border-emerald-300/45 bg-emerald-100 px-2 py-1 text-emerald-800">
                                      {user.approvedCount} approved
                                    </span>
                                  )}
                                  {!user.pendingCount && !user.approvedCount && (
                                    <span className="text-slate-400">-</span>
                                  )}
                                </div>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                    {userStats.users.length > 10 && (
                      <p className="mt-3 text-center text-sm text-slate-600">
                        Showing top 10 of {userStats.users.length} users
                      </p>
                    )}
                  </div>
                )}
              </div>
            ) : (
              <div className="py-8 text-center text-slate-600">
                No user data available
              </div>
            )}
          </CardContent>
        </Card>

        {/* Manual Declarations Section */}
        <div className="space-y-4 rounded-2xl border border-[#b9c6d4] bg-gradient-to-br from-[#dfe7ef] via-[#e7eef5] to-[#d8e2ec] p-5 shadow-[0_20px_45px_rgba(79,107,134,0.16)]">
          <h2 className="text-lg font-semibold text-slate-900">Manual Declarations Control Panel</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <KPICard
              title="Total Declared"
              value={stats.totalDeclared}
              icon={<Users className="w-6 h-6" />}
              variant="default"
              uiVariant="medical-light"
            />
            <KPICard
              title="Validated"
              value={stats.validated}
              icon={<CheckCircle className="w-6 h-6" />}
              variant="success"
              trend={{ value: 12, isPositive: true }}
              uiVariant="medical-light"
            />
            <KPICard
              title="Pending"
              value={stats.pending}
              icon={<Clock className="w-6 h-6" />}
              variant="warning"
              uiVariant="medical-light"
            />
            <KPICard
              title="Rejected"
              value={stats.rejected}
              icon={<XCircle className="w-6 h-6" />}
              variant="destructive"
              trend={{ value: 3, isPositive: false }}
              uiVariant="medical-light"
            />
          </div>
        </div>

        {/* AI Stats and Activity */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="rounded-2xl border border-[#b9c6d4] bg-gradient-to-br from-[#dfe7ef] via-[#e7eef5] to-[#d8e2ec] p-1 shadow-[0_20px_45px_rgba(79,107,134,0.16)]">
            <AIScoreCard
              averageScore={stats.averageScore}
              validationRate={stats.validationRate}
              totalAnalyzed={stats.totalDeclared}
              uiVariant="medical-light"
            />
          </div>
          <div className="rounded-2xl border border-[#b9c6d4] bg-gradient-to-br from-[#dfe7ef] via-[#e7eef5] to-[#d8e2ec] p-1 shadow-[0_20px_45px_rgba(79,107,134,0.16)]">
            <RecentActivity activities={mockActivities} uiVariant="medical-light" />
          </div>
        </div>
      </div>

      {/* User Detail Modal */}
      <Dialog open={showUserModal} onOpenChange={closeUserModal}>
        <DialogContent className="max-h-[80vh] max-w-2xl overflow-y-auto border-sky-200 bg-white text-slate-900">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-xl">
              <Users className="h-5 w-5 text-sky-600" />
              {selectedUser?.nom} {selectedUser?.prenom}
            </DialogTitle>
            <DialogDescription className="text-slate-600">{selectedUser?.email}</DialogDescription>
          </DialogHeader>

          {loadingUserDetails ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="w-8 h-8 animate-spin text-primary" />
            </div>
          ) : userDetails ? (
            <div className="space-y-6 mt-2">
              
              {/* Stats Row */}
              <div className="grid grid-cols-3 gap-3">
                <div className="rounded-lg border border-sky-200 bg-sky-50/60 p-3 text-center">
                  <div className="text-2xl font-bold text-sky-700">{userDetails.eventCount}</div>
                  <div className="mt-1 text-xs text-slate-600">Events</div>
                </div>
                <div className="rounded-lg border border-sky-200 bg-sky-50/60 p-3 text-center">
                  <div className="text-2xl font-bold text-sky-700">{userDetails.sponsorshipCount || 0}</div>
                  <div className="mt-1 text-xs text-slate-600">Sponsorships</div>
                </div>
                <div className="rounded-lg border border-sky-200 bg-sky-50/60 p-3 text-center">
                  <div className="text-2xl font-bold text-sky-700">{userDetails.requestCount || 0}</div>
                  <div className="mt-1 text-xs text-slate-600">Requests</div>
                </div>
              </div>

              {/* Events Participated */}
              {userDetails.events && userDetails.events.length > 0 && (
                <div>
                  <h3 className="font-semibold text-sm mb-3 flex items-center gap-2">
                    <Calendar className="h-4 w-4 text-sky-600" />
                    Events Participated ({userDetails.events.length})
                  </h3>
                  <div className="space-y-2">
                    {userDetails.events.map((event: any, index: number) => (
                      <div key={index} className="flex items-center justify-between rounded-lg border border-sky-200 bg-slate-50/80 p-3">
                        <div>
                          <div className="font-medium text-sm">{event.nom}</div>
                          <div className="mt-0.5 text-xs text-slate-600">
                            {event.dateDebut ? new Date(event.dateDebut).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' }) : '—'}
                            {event.location?.ville ? ` • ${event.location.ville}` : ''}
                          </div>
                        </div>
                        <Badge variant={event.status === 'PUBLISHED' ? 'default' : 'secondary'} className="border border-sky-300/45 bg-sky-100 text-xs text-sky-700">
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
                    <CheckCircle className="h-4 w-4 text-emerald-600" />
                    Sponsorships from This Lab ({userDetails.sponsorships.length})
                  </h3>
                  <div className="space-y-2">
                    {userDetails.sponsorships.map((s: any, index: number) => (
                      <div key={index} className="flex items-center justify-between rounded-lg border border-sky-200 bg-slate-50/80 p-3">
                        <div>
                          <div className="text-sm font-medium">{s.specialite || 'No specialty'}</div>
                          <div className="mt-0.5 text-xs text-slate-600">
                            {s.institution || '—'}{s.ville ? ` • ${s.ville}` : ''}
                          </div>
                          <div className="text-xs text-slate-600">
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
                    <UserPlus className="h-4 w-4 text-sky-600" />
                    Registration Requests ({userDetails.requests.length})
                  </h3>
                  <div className="space-y-2">
                    {userDetails.requests.map((r: any, index: number) => (
                      <div key={index} className="flex items-center justify-between rounded-lg border border-sky-200 bg-slate-50/80 p-3">
                        <div>
                          <div className="text-sm font-medium">{r.event?.nom || 'Unknown Event'}</div>
                          <div className="mt-0.5 text-xs text-slate-600">
                            {r.specialty || '—'}{r.institution ? ` • ${r.institution}` : ''}
                          </div>
                          <div className="text-xs text-slate-600">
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
                <div className="py-6 text-center text-slate-600">No detailed records found</div>
              )}
            </div>
          ) : null}
        </DialogContent>
      </Dialog>
    </AppLayout>
  );
}

export default LaboratoryDashboard;
