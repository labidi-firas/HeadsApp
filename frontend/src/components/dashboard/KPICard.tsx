import { ReactNode } from 'react';
import { cn } from '@/lib/utils';
import { TrendingUp, TrendingDown } from 'lucide-react';

interface KPICardProps {
  title: string;
  value: number | string;
  icon: ReactNode;
  trend?: {
    value: number;
    isPositive: boolean;
  };
  variant?: 'default' | 'success' | 'warning' | 'destructive';
  subtitle?: string;
  uiVariant?: 'default' | 'medical-light';
}

export function KPICard({ title, value, icon, trend, variant = 'default', subtitle, uiVariant = 'default' }: KPICardProps) {
  const isMedicalLight = uiVariant === 'medical-light';

  const variantStyles = {
    default: 'border-l-primary',
    success: 'border-l-success',
    warning: 'border-l-warning',
    destructive: 'border-l-destructive',
  };

  const medicalVariantStyles = {
    default: 'border-l-[#6f87a0]',
    success: 'border-l-[#5f8b79]',
    warning: 'border-l-[#a38b62]',
    destructive: 'border-l-[#9a6f79]',
  };

  const medicalIconStyles = {
    default: 'bg-[#d8e2ec] text-[#4f6b86]',
    success: 'bg-[#dce9e3] text-[#4f7a68]',
    warning: 'bg-[#ebe5da] text-[#856f4f]',
    destructive: 'bg-[#e8dde1] text-[#85606a]',
  };

  return (
    <div className={cn(
      isMedicalLight
        ? 'rounded-2xl border border-[#b9c6d4] bg-gradient-to-br from-[#e4eaf1] via-[#edf2f7] to-[#e1e9f1] p-6 shadow-[0_12px_30px_rgba(79,107,134,0.14)] transition-all hover:-translate-y-0.5 hover:shadow-[0_16px_36px_rgba(79,107,134,0.2)] border-l-4'
        : 'kpi-card border-l-4',
      isMedicalLight ? medicalVariantStyles[variant] : variantStyles[variant]
    )}>
      <div className="flex items-start justify-between">
        <div className="flex-1">
          <p className={cn('text-sm font-medium', isMedicalLight ? 'text-slate-600' : 'text-muted-foreground')}>{title}</p>
          <p className={cn('mt-2 text-3xl font-bold', isMedicalLight ? 'text-slate-900' : 'text-foreground')}>{value}</p>
          {subtitle && (
            <p className={cn('mt-1 text-xs', isMedicalLight ? 'text-slate-500' : 'text-muted-foreground')}>{subtitle}</p>
          )}
          {trend && (
            <div className="mt-2 flex items-center gap-1">
              {trend.isPositive ? (
                <TrendingUp className={cn('w-4 h-4', isMedicalLight ? 'text-emerald-600' : 'text-success')} />
              ) : (
                <TrendingDown className={cn('w-4 h-4', isMedicalLight ? 'text-rose-600' : 'text-destructive')} />
              )}
              <span className={cn(
                'text-sm font-medium',
                trend.isPositive
                  ? (isMedicalLight ? 'text-emerald-700' : 'text-success')
                  : (isMedicalLight ? 'text-rose-700' : 'text-destructive')
              )}>
                {trend.isPositive ? '+' : ''}{trend.value}%
              </span>
              <span className={cn('text-xs', isMedicalLight ? 'text-slate-500' : 'text-muted-foreground')}>vs mois dernier</span>
            </div>
          )}
        </div>
        <div className={cn(
          'p-3 rounded-lg',
          isMedicalLight ? medicalIconStyles[variant] : 'bg-primary/10 text-primary'
        )}>
          {icon}
        </div>
      </div>
    </div>
  );
}
