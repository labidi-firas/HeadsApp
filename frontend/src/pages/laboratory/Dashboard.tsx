import { useEffect, useState } from 'react';
import { AppLayout } from '@/components/layout/AppLayout';
import { KPICard } from '@/components/dashboard/KPICard';
import { AIScoreCard } from '@/components/dashboard/AIScoreCard';
import { RecentActivity } from '@/components/dashboard/RecentActivity';
import { mockDashboardStats, mockActivities } from '@/data/mockData';
import { useAuth } from '@/contexts/AuthContext';
import { getSponsorshipStats, type SponsorshipStats } from '@/lib/api/sponsorships';
import { 
  Users, 
  CheckCircle, 
  Clock, 
  XCircle,
  UserPlus,
  Loader2
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useNavigate } from 'react-router-dom';

function LaboratoryDashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const stats = mockDashboardStats;
  const [sponsorshipStats, setSponsorshipStats] = useState<SponsorshipStats | null>(null);
  const [loadingSponsorship, setLoadingSponsorship] = useState(true);

  useEffect(() => {
    if (user?.laboratoireId) {
      loadSponsorshipStats();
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
    </AppLayout>
  );
}

export default LaboratoryDashboard;
