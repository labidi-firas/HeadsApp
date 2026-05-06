import { Brain, Info } from 'lucide-react';
import { Progress } from '@/components/ui/progress';
import { cn } from '@/lib/utils';
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip';

interface AIScoreCardProps {
  averageScore: number;
  validationRate: number;
  totalAnalyzed: number;
  uiVariant?: 'default' | 'medical-light';
}

export function AIScoreCard({ averageScore, validationRate, totalAnalyzed, uiVariant = 'default' }: AIScoreCardProps) {
  const isMedicalLight = uiVariant === 'medical-light';

  const getScoreColor = (score: number) => {
    if (score >= 85) return isMedicalLight ? 'text-emerald-700' : 'text-success';
    if (score >= 60) return isMedicalLight ? 'text-amber-700' : 'text-warning';
    return isMedicalLight ? 'text-rose-700' : 'text-destructive';
  };

  const getProgressColor = (score: number) => {
    if (score >= 85) return isMedicalLight ? 'bg-emerald-500' : 'bg-success';
    if (score >= 60) return isMedicalLight ? 'bg-amber-500' : 'bg-warning';
    return isMedicalLight ? 'bg-rose-500' : 'bg-destructive';
  };

  return (
    <div className={cn(
      isMedicalLight
        ? 'rounded-2xl border border-[#b9c6d4] bg-gradient-to-br from-[#e4eaf1] via-[#edf2f7] to-[#e1e9f1] p-6 shadow-[0_12px_30px_rgba(79,107,134,0.14)]'
        : 'kpi-card'
    )}>
      <div className="flex items-center gap-3 mb-4">
        <div className={cn('p-2 rounded-lg', isMedicalLight ? 'bg-[#d8e2ec]' : 'bg-primary/10')}>
          <Brain className={cn('w-5 h-5', isMedicalLight ? 'text-[#4f6b86]' : 'text-primary')} />
        </div>
        <h3 className={cn('font-semibold', isMedicalLight ? 'text-slate-900' : '')}>AI Statistics</h3>
        <Tooltip>
          <TooltipTrigger>
            <Info className={cn('w-4 h-4', isMedicalLight ? 'text-slate-500' : 'text-muted-foreground')} />
          </TooltipTrigger>
          <TooltipContent className="max-w-xs">
            <p>The AI compares declarations with the official participant list to calculate a similarity score.</p>
          </TooltipContent>
        </Tooltip>
      </div>

      <div className="space-y-4">
        <div>
          <div className="flex items-center justify-between mb-2">
            <span className={cn('text-sm', isMedicalLight ? 'text-slate-600' : 'text-muted-foreground')}>Average similarity score</span>
            <span className={`font-bold ${getScoreColor(averageScore)}`}>
              {averageScore}%
            </span>
          </div>
          <div className={cn('relative h-2 rounded-full overflow-hidden', isMedicalLight ? 'bg-slate-200' : 'bg-secondary')}>
            <div 
              className={`absolute h-full rounded-full transition-all ${getProgressColor(averageScore)}`}
              style={{ width: `${averageScore}%` }}
            />
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between mb-2">
            <span className={cn('text-sm', isMedicalLight ? 'text-slate-600' : 'text-muted-foreground')}>Automatic validation rate</span>
            <span className={`font-bold ${getScoreColor(validationRate)}`}>
              {validationRate}%
            </span>
          </div>
          <div className={cn('relative h-2 rounded-full overflow-hidden', isMedicalLight ? 'bg-slate-200' : 'bg-secondary')}>
            <div 
              className={`absolute h-full rounded-full transition-all ${getProgressColor(validationRate)}`}
              style={{ width: `${validationRate}%` }}
            />
          </div>
        </div>

        <div className={cn('pt-2 border-t', isMedicalLight ? 'border-[#c7d3df]' : '')}>
          <p className={cn('text-sm', isMedicalLight ? 'text-slate-600' : 'text-muted-foreground')}>
            <span className={cn('font-semibold', isMedicalLight ? 'text-slate-900' : 'text-foreground')}>{totalAnalyzed}</span> declarations analyzed
          </p>
        </div>
      </div>
    </div>
  );
}
