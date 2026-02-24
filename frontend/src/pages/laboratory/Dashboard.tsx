import { AppLayout } from '@/components/layout/AppLayout';
import { KPICard } from '@/components/dashboard/KPICard';
import { AIScoreCard } from '@/components/dashboard/AIScoreCard';
import { RecentActivity } from '@/components/dashboard/RecentActivity';
import { mockDashboardStats, mockActivities } from '@/data/mockData';
import { 
  Users, 
  CheckCircle, 
  Clock, 
  XCircle
} from 'lucide-react';

function LaboratoryDashboard() {
  const stats = mockDashboardStats;

  return (
    <AppLayout 
      title="Dashboard" 
      subtitle="Overview of your sponsorship declarations"
    >
      <div className="space-y-6 animate-fade-in-up">
        {/* KPI Cards */}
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
