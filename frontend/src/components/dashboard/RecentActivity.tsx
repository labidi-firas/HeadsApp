import { Activity } from '@/types';
import { CheckCircle, XCircle, FileUp, Plus } from 'lucide-react';
import { cn } from '@/lib/utils';
import { formatDistanceToNow } from 'date-fns';
import { enUS } from 'date-fns/locale';

interface RecentActivityProps {
  activities: Activity[];
  uiVariant?: 'default' | 'medical-light';
}

export function RecentActivity({ activities, uiVariant = 'default' }: RecentActivityProps) {
  const isMedicalLight = uiVariant === 'medical-light';

  const getActivityIcon = (type: Activity['type']) => {
    switch (type) {
      case 'validation':
        return <CheckCircle className="w-4 h-4 text-success" />;
      case 'rejection':
        return <XCircle className="w-4 h-4 text-destructive" />;
      case 'import':
        return <FileUp className="w-4 h-4 text-primary" />;
      case 'declaration':
        return <Plus className="w-4 h-4 text-primary" />;
    }
  };

  const getActivityBackground = (type: Activity['type']) => {
    switch (type) {
      case 'validation':
        return isMedicalLight ? 'bg-emerald-100' : 'bg-success/10';
      case 'rejection':
        return isMedicalLight ? 'bg-rose-100' : 'bg-destructive/10';
      default:
        return isMedicalLight ? 'bg-sky-100' : 'bg-primary/10';
    }
  };

  return (
    <div className={cn(
      isMedicalLight
        ? 'rounded-2xl border border-[#b9c6d4] bg-gradient-to-br from-[#e4eaf1] via-[#edf2f7] to-[#e1e9f1] p-6 shadow-[0_12px_30px_rgba(79,107,134,0.14)]'
        : 'kpi-card'
    )}>
      <h3 className={cn('font-semibold mb-4', isMedicalLight ? 'text-slate-900' : '')}>Recent Activity</h3>
      
      <div className="space-y-3">
        {activities.map((activity) => (
          <div 
            key={activity.id}
            className={cn(
              'flex items-start gap-3 p-3 rounded-lg transition-colors',
              isMedicalLight ? 'bg-[#f2f6fa] hover:bg-[#e7eef5] border border-[#c7d3df]' : 'bg-secondary/50 hover:bg-secondary'
            )}
          >
            <div className={cn(
              'p-2 rounded-full',
              getActivityBackground(activity.type)
            )}>
              {getActivityIcon(activity.type)}
            </div>
            <div className="flex-1 min-w-0">
              <p className={cn('text-sm font-medium', isMedicalLight ? 'text-slate-900' : 'text-foreground')}>
                {activity.description}
              </p>
              {activity.participantName && (
                <p className={cn('text-xs', isMedicalLight ? 'text-slate-600' : 'text-muted-foreground')}>
                  {activity.participantName}
                </p>
              )}
              <p className={cn('text-xs mt-1', isMedicalLight ? 'text-slate-500' : 'text-muted-foreground')}>
                {formatDistanceToNow(new Date(activity.timestamp), { 
                  addSuffix: true,
                  locale: enUS 
                })}
              </p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
