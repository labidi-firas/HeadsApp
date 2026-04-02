'use client';

import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AppLayout } from '@/components/layout/AppLayout';
import { KPICard } from '@/components/dashboard/KPICard';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { 
  Server, 
  Users, 
  Activity, 
  Shield,
  CheckCircle,
  AlertCircle,
  Clock,
  CalendarDays,
  TrendingUp,
  AlertTriangle,
  Loader2,
} from 'lucide-react';
import { Progress } from '@/components/ui/progress';
import { useAuth } from '@/contexts/AuthContext';
import axiosInstance from '@/lib/axios';

interface UserStats {
  totalUsers: number;
  activeUsers: number;
  inactiveUsers: number;
  laboratoryUsers: number;
  participantUsers: number;
  adminUsers: number;
  recentUsers: number;
}

interface EventStats {
  total: number;
  draft: number;
  published: number;
  cancelled: number;
  completed: number;
  totalRegistrations: number;
}

interface User {
  id: string;
  nom: string;
  prenom: string;
  email: string;
  role: string;
  createdAt: string;
}

interface Laboratory {
  id: string;
  nomLaboratoire: string;
  contactEmail?: string;
}

interface LaboratoryUserStat {
  email: string;
  nom: string;
  prenom: string;
  eventCount: number;
  sponsorshipCount: number;
  pendingCount: number;
  approvedCount: number;
}

interface LaboratoryUserStatsData {
  stats: {
    totalUsers: number;
    totalEvents: number;
    totalSponsorships: number;
    averageEventsPerUser: number | string;
  };
  users: LaboratoryUserStat[];
}

export default function AdminDashboard() {
  const navigate = useNavigate();
  const { isAuthenticated, isLoading: authLoading } = useAuth();
  const [userStats, setUserStats] = useState<UserStats | null>(null);
  const [eventStats, setEventStats] = useState<EventStats | null>(null);
  const [recentUsers, setRecentUsers] = useState<User[]>([]);
  const [laboratories, setLaboratories] = useState<Laboratory[]>([]);
  const [selectedLaboratoryId, setSelectedLaboratoryId] = useState<string>('');
  const [laboratoryUserStats, setLaboratoryUserStats] = useState<LaboratoryUserStatsData | null>(null);
  const [loadingLaboratoryUserStats, setLoadingLaboratoryUserStats] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Redirect to login if not authenticated
  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      navigate('/login?returnUrl=/admin/dashboard', { replace: true });
    }
  }, [isAuthenticated, authLoading, navigate]);

  useEffect(() => {
    if (isAuthenticated) {
      fetchDashboardData();
    }
  }, [isAuthenticated]);

  useEffect(() => {
    if (isAuthenticated && selectedLaboratoryId) {
      fetchLaboratoryUserStats(selectedLaboratoryId);
    } else {
      setLaboratoryUserStats(null);
    }
  }, [isAuthenticated, selectedLaboratoryId]);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      setError(null);

      const [usersRes, eventsRes, recentUsersRes, labsRes] = await Promise.all([
        axiosInstance.get('/users/stats'),
        axiosInstance.get('/events/stats'),
        axiosInstance.get('/users?limit=5&offset=0&sortBy=createdAt&sortOrder=desc'),
        axiosInstance.get('/laboratories?limit=200&skip=0'),
      ]);

      setUserStats(usersRes.data?.data);
      setEventStats(eventsRes.data?.data);
      
      // Safe access to nested data
      const users = recentUsersRes.data?.data?.users || [];
      setRecentUsers(Array.isArray(users) ? users.slice(0, 5) : []);

      const fetchedLabs = labsRes.data?.data?.laboratories || [];
      const normalizedLabs = Array.isArray(fetchedLabs) ? fetchedLabs : [];
      setLaboratories(normalizedLabs);

      if (normalizedLabs.length > 0) {
        const currentLabStillExists = normalizedLabs.some((lab: Laboratory) => lab.id === selectedLaboratoryId);
        if (!selectedLaboratoryId || !currentLabStillExists) {
          setSelectedLaboratoryId(normalizedLabs[0].id);
        }
      } else {
        setSelectedLaboratoryId('');
      }
    } catch (err: any) {
      console.error('Error fetching dashboard data:', err);
      
      // Check if it's an auth error
      if (err.response?.status === 401) {
        setError('Authentication expired. Please login again.');
        navigate('/login?returnUrl=/admin/dashboard', { replace: true });
      } else {
        setError(err.response?.data?.message || err.message || 'Failed to load dashboard data');
      }
    } finally {
      setLoading(false);
    }
  };

  const fetchLaboratoryUserStats = async (laboratoryId: string) => {
    try {
      setLoadingLaboratoryUserStats(true);
      const response = await axiosInstance.get(`/laboratories/${laboratoryId}/user-statistics`);
      if (response.data?.success) {
        setLaboratoryUserStats(response.data.data);
      } else {
        setLaboratoryUserStats(null);
      }
    } catch (err) {
      console.error('Error fetching laboratory user statistics:', err);
      setLaboratoryUserStats(null);
    } finally {
      setLoadingLaboratoryUserStats(false);
    }
  };

  const selectedLaboratory = laboratories.find((lab) => lab.id === selectedLaboratoryId);

  const getRoleLabel = (role: string) => {
    const labels: Record<string, string> = {
      LABORATORY: 'Laboratory',
      PARTICIPANT: 'Participant',
      ADMIN: 'Administrator',
    };
    return labels[role] || role;
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffTime = Math.abs(now.getTime() - date.getTime());
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    
    if (diffDays === 0) return 'Today';
    if (diffDays === 1) return 'Yesterday';
    if (diffDays < 7) return `${diffDays} days ago`;
    if (diffDays < 30) return `${Math.floor(diffDays / 7)} weeks ago`;
    return `${Math.floor(diffDays / 30)} months ago`;
  };

  return (
    <AppLayout 
      title="System Administration"
      subtitle="Monitor and manage the entire platform"
    >
      <div className="space-y-6 animate-fade-in-up">
        {/* Error State */}
        {error && (
          <div className="p-4 rounded-lg bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900 flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-medium text-red-900 dark:text-red-300">{error}</p>
              <Button 
                variant="outline" 
                size="sm" 
                className="mt-2"
                onClick={() => fetchDashboardData()}
              >
                Retry
              </Button>
            </div>
          </div>
        )}

        {/* System KPIs */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {loading ? (
            <>
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="p-6 rounded-lg border bg-card">
                  <Skeleton className="h-4 w-24 mb-2" />
                  <Skeleton className="h-8 w-16" />
                </div>
              ))}
            </>
          ) : (
            <>
              <KPICard
                title="Total Users"
                value={userStats?.totalUsers || 0}
                icon={<Users className="w-6 h-6" />}
                variant="default"
                subtitle="All registered"
              />
              <KPICard
                title="Active Users"
                value={userStats?.activeUsers || 0}
                icon={<Activity className="w-6 h-6" />}
                variant="default"
                trend={{ value: Math.max(0, ((userStats?.activeUsers || 0) / (userStats?.totalUsers || 1)) * 100), isPositive: true }}
              />
              <KPICard
                title="Total Events"
                value={eventStats?.total || 0}
                icon={<CalendarDays className="w-6 h-6" />}
                variant="default"
                subtitle={`${eventStats?.published || 0} published`}
              />
              <KPICard
                title="Registrations"
                value={eventStats?.totalRegistrations || 0}
                icon={<TrendingUp className="w-6 h-6" />}
                variant="success"
              />
            </>
          )}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* User Statistics */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Users className="w-5 h-5" />
                User Breakdown
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {loading ? (
                <div className="space-y-4">
                  {[1, 2, 3].map((i) => (
                    <Skeleton key={i} className="h-8 w-full" />
                  ))}
                </div>
              ) : userStats ? (
                <>
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-muted-foreground">Participants</span>
                      <div className="flex items-center gap-2">
                        <CheckCircle className="w-4 h-4 text-emerald-500" />
                        <span className="font-medium">{userStats.participantUsers}</span>
                      </div>
                    </div>
                    <Progress 
                      value={(userStats.participantUsers / (userStats.totalUsers || 1)) * 100} 
                      className="h-2" 
                    />
                  </div>
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-muted-foreground">Laboratories</span>
                      <div className="flex items-center gap-2">
                        <CheckCircle className="w-4 h-4 text-blue-500" />
                        <span className="font-medium">{userStats.laboratoryUsers}</span>
                      </div>
                    </div>
                    <Progress 
                      value={(userStats.laboratoryUsers / (userStats.totalUsers || 1)) * 100} 
                      className="h-2" 
                    />
                  </div>
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-muted-foreground">Administrators</span>
                      <div className="flex items-center gap-2">
                        <Shield className="w-4 h-4 text-purple-500" />
                        <span className="font-medium">{userStats.adminUsers}</span>
                      </div>
                    </div>
                    <Progress 
                      value={(userStats.adminUsers / (userStats.totalUsers || 1)) * 100} 
                      className="h-2" 
                    />
                  </div>
                  <div className="pt-2 border-t space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-muted-foreground">Active Accounts</span>
                      <span className="font-medium">{userStats.activeUsers}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-muted-foreground">Inactive Accounts</span>
                      <span className="font-medium">{userStats.inactiveUsers}</span>
                    </div>
                  </div>
                </>
              ) : null}
            </CardContent>
          </Card>

          {/* Event Statistics */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <CalendarDays className="w-5 h-5" />
                Event Status
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {loading ? (
                <div className="space-y-4">
                  {[1, 2, 3, 4].map((i) => (
                    <Skeleton key={i} className="h-8 w-full" />
                  ))}
                </div>
              ) : eventStats ? (
                <>
                  <div className="flex items-center justify-between p-3 rounded-lg bg-emerald-50 dark:bg-emerald-950/30">
                    <span className="text-sm text-emerald-900 dark:text-emerald-300">Published</span>
                    <Badge variant="default" className="bg-emerald-600">{eventStats.published}</Badge>
                  </div>
                  <div className="flex items-center justify-between p-3 rounded-lg bg-blue-50 dark:bg-blue-950/30">
                    <span className="text-sm text-blue-900 dark:text-blue-300">Drafts</span>
                    <Badge variant="outline" className="border-blue-600 text-blue-600">{eventStats.draft}</Badge>
                  </div>
                  <div className="flex items-center justify-between p-3 rounded-lg bg-gray-50 dark:bg-gray-900">
                    <span className="text-sm text-gray-600 dark:text-gray-400">Completed</span>
                    <Badge variant="secondary">{eventStats.completed}</Badge>
                  </div>
                  <div className="flex items-center justify-between p-3 rounded-lg bg-red-50 dark:bg-red-950/30">
                    <span className="text-sm text-red-900 dark:text-red-300">Cancelled</span>
                    <Badge variant="destructive">{eventStats.cancelled}</Badge>
                  </div>
                  <div className="pt-2 border-t">
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-medium">Total Registrations</span>
                      <span className="text-lg font-bold text-primary">{eventStats.totalRegistrations}</span>
                    </div>
                  </div>
                </>
              ) : null}
            </CardContent>
          </Card>
        </div>

        {/* Recent Users */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Users className="w-5 h-5" />
              Recent Registrations
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {loading ? (
              <div className="space-y-3">
                {[1, 2, 3, 4, 5].map((i) => (
                  <Skeleton key={i} className="h-12 w-full rounded-lg" />
                ))}
              </div>
            ) : recentUsers && recentUsers.length > 0 ? (
              recentUsers.map((user) => (
                <div 
                  key={user.id}
                  className="flex items-center justify-between p-3 rounded-lg bg-muted/50 hover:bg-muted transition-colors"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
                      <span className="text-sm font-medium text-primary">
                        {(user.prenom[0] + user.nom[0]).toUpperCase()}
                      </span>
                    </div>
                    <div>
                      <p className="text-sm font-medium">{user.prenom} {user.nom}</p>
                      <p className="text-xs text-muted-foreground">{user.email}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <Badge variant="outline" className="text-xs">
                      {getRoleLabel(user.role)}
                    </Badge>
                    <div className="flex items-center gap-1 text-xs text-muted-foreground">
                      <Clock className="w-3 h-3" />
                      {formatDate(user.createdAt)}
                    </div>
                  </div>
                </div>
              ))
            ) : (
              <div className="text-center py-8 text-muted-foreground">
                <p className="text-sm">No users found</p>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Laboratory Registered Users Statistics */}
        <Card>
          <CardHeader className="space-y-4">
            <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
              <div>
                <CardTitle className="flex items-center gap-2">
                  <Users className="w-5 h-5" />
                  Registered Users Statistics
                </CardTitle>
                <p className="text-sm text-muted-foreground mt-1">
                  Users registered with your laboratory and their event participation
                </p>
              </div>
              <div className="w-full md:w-[320px]">
                <Select value={selectedLaboratoryId} onValueChange={setSelectedLaboratoryId}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select laboratory" />
                  </SelectTrigger>
                  <SelectContent>
                    {laboratories.map((lab) => (
                      <SelectItem key={lab.id} value={lab.id}>
                        {lab.nomLaboratoire}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            {loadingLaboratoryUserStats ? (
              <div className="flex items-center justify-center py-8">
                <Loader2 className="w-6 h-6 animate-spin text-primary" />
              </div>
            ) : !selectedLaboratoryId ? (
              <div className="text-center py-8 text-muted-foreground">
                <p className="text-sm">No laboratories found</p>
              </div>
            ) : laboratoryUserStats ? (
              <div className="space-y-6">
                {selectedLaboratory && (
                  <div className="rounded-lg border bg-muted/30 p-3 text-sm">
                    <span className="font-medium">{selectedLaboratory.nomLaboratoire}</span>
                    {selectedLaboratory.contactEmail && (
                      <span className="text-muted-foreground"> - {selectedLaboratory.contactEmail}</span>
                    )}
                  </div>
                )}

                <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                  <div className="text-center p-4 bg-emerald-50 dark:bg-emerald-950/20 rounded-lg">
                    <Users className="w-8 h-8 mx-auto mb-2 text-emerald-600" />
                    <div className="text-2xl font-bold text-emerald-600">
                      {laboratoryUserStats.stats.totalUsers}
                    </div>
                    <div className="text-sm text-muted-foreground">Total Users</div>
                  </div>
                  <div className="text-center p-4 bg-blue-50 dark:bg-blue-950/20 rounded-lg">
                    <CalendarDays className="w-8 h-8 mx-auto mb-2 text-blue-600" />
                    <div className="text-2xl font-bold text-blue-600">
                      {laboratoryUserStats.stats.totalEvents}
                    </div>
                    <div className="text-sm text-muted-foreground">Total Events</div>
                  </div>
                  <div className="text-center p-4 bg-indigo-50 dark:bg-indigo-950/20 rounded-lg">
                    <CheckCircle className="w-8 h-8 mx-auto mb-2 text-indigo-600" />
                    <div className="text-2xl font-bold text-indigo-600">
                      {laboratoryUserStats.stats.totalSponsorships}
                    </div>
                    <div className="text-sm text-muted-foreground">Sponsorships</div>
                  </div>
                  <div className="text-center p-4 bg-amber-50 dark:bg-amber-950/20 rounded-lg">
                    <TrendingUp className="w-8 h-8 mx-auto mb-2 text-amber-600" />
                    <div className="text-2xl font-bold text-amber-600">
                      {laboratoryUserStats.stats.averageEventsPerUser}
                    </div>
                    <div className="text-sm text-muted-foreground">Avg Events/User</div>
                  </div>
                </div>

                <div>
                  <h3 className="text-sm font-semibold mb-3">Top Users by Event Participation</h3>
                  {laboratoryUserStats.users && laboratoryUserStats.users.length > 0 ? (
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
                          {laboratoryUserStats.users.slice(0, 10).map((user, index) => (
                            <tr key={`${user.email}-${index}`} className="hover:bg-muted/50 transition-colors">
                              <td className="p-3 text-sm">{user.nom} {user.prenom}</td>
                              <td className="p-3 text-sm text-muted-foreground">{user.email}</td>
                              <td className="p-3 text-center">
                                <span className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-blue-100 text-blue-700 font-semibold text-sm">
                                  {user.eventCount}
                                </span>
                              </td>
                              <td className="p-3 text-center text-sm">{user.sponsorshipCount || 0}</td>
                              <td className="p-3 text-center">
                                <div className="flex items-center justify-center gap-1 text-xs">
                                  {user.approvedCount > 0 && (
                                    <span className="px-2 py-1 bg-green-100 text-green-700 rounded">
                                      {user.approvedCount} approved
                                    </span>
                                  )}
                                  {user.pendingCount > 0 && (
                                    <span className="px-2 py-1 bg-orange-100 text-orange-700 rounded">
                                      {user.pendingCount} pending
                                    </span>
                                  )}
                                </div>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  ) : (
                    <div className="text-center py-8 text-muted-foreground border rounded-lg">
                      <p className="text-sm">No registered users found for this laboratory</p>
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <div className="text-center py-8 text-muted-foreground">
                <p className="text-sm">Unable to load laboratory user statistics</p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </AppLayout>
  );
}
