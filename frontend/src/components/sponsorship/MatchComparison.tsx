import { Participant, MatchDetails } from '@/types';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ScoreBadge } from './ScoreBadge';
import { Progress } from '@/components/ui/progress';
import { Brain, User, Calendar, CreditCard, CheckCircle, AlertCircle } from 'lucide-react';
import { cn } from '@/lib/utils';

interface MatchComparisonProps {
  declared: Participant;
  matched?: Participant;
  matchDetails?: MatchDetails;
}

export function MatchComparison({ declared, matched, matchDetails }: MatchComparisonProps) {
  const normalizeForCompare = (v?: string | null) =>
    (v || '')
      .toString()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/\s+/g, ' ')
      .trim()
      .toLowerCase();

  const sameValue = (a?: string | null, b?: string | null) =>
    normalizeForCompare(a) !== '' && normalizeForCompare(a) === normalizeForCompare(b);

  const fields = [
    {
      label: 'Full Name',
      declaredValue: `${declared.prenom} ${declared.nom}`,
      matchedValue: matched ? `${matched.prenom} ${matched.nom}` : null,
      score: matchDetails?.nameScore || 0,
      icon: User,
      useScore: true,
    },
    {
      label: 'Date of Birth',
      declaredValue: declared.dateOfBirth,
      matchedValue: matched?.dateOfBirth,
      score: matchDetails?.dateOfBirthScore || 0,
      icon: Calendar,
      useScore: false,
    },
    {
      label: 'Identity Card',
      declaredValue: declared.identityCard,
      matchedValue: matched?.identityCard,
      score: matchDetails?.identityCardScore || 0,
      icon: CreditCard,
      useScore: false,
    },
  ];

  const isMatch = (score: number) => score >= 85;

  const fieldReason = (label: string, score: number, declared?: string | null, matched?: string | null): string => {
    if (!matched) return `${label} not available in official list`;
    if (!declared) return `${label} not provided in declaration`;
    if (score >= 85) return `${label} matches confidently (${score}%)`;
    if (score >= 60) return `${label} partially matches — verify manually (${score}%)`;
    if (score > 0) return `${label} is different — possible error (${score}%)`;
    return `${label} does not match`;
  };

  const fieldMatched = (field: typeof fields[number]) => {
    if (!matched) return false;
    if (field.useScore) return isMatch(field.score);
    return sameValue(field.declaredValue, field.matchedValue);
  };

  const specialtyMatched = matched ? sameValue(declared.specialty, matched.specialty) : false;

  return (
    <div className="space-y-6">
      {/* AI Score Summary */}
      <div className="ai-explanation">
        <div className="flex items-center gap-3 mb-4">
          <div className="p-2 rounded-lg bg-primary/10">
            <Brain className="w-5 h-5 text-primary" />
          </div>
          <div>
            <h3 className="font-semibold">AI Analysis</h3>
            <p className="text-sm text-muted-foreground">
              {matchDetails?.explanation || 'Comparison of declared data against the official participant list'}
            </p>
          </div>
          {matchDetails && (
            <div className="ml-auto">
              <ScoreBadge score={matchDetails.overallScore} size="lg" />
            </div>
          )}
        </div>
      </div>

      {/* Comparison Grid */}
      <div className="grid grid-cols-2 gap-6">
        {/* Declared Data */}
        <Card style={{ background: 'white', border: '1px solid rgba(239,68,68,0.28)', borderRadius: '12px' }}>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium flex items-center gap-2" style={{ color: '#b91c1c' }}>
              <div className="w-2 h-2 rounded-full" style={{ background: '#ef4444' }} />
              Declared Data (Laboratory)
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {fields.map((field) => {
              const ok = fieldMatched(field);
              return (
              <div key={field.label} className="space-y-1">
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <field.icon className="w-4 h-4" />
                  {field.label}
                  <span className={cn('text-[10px] font-bold px-2 py-0.5 rounded-full border', ok ? 'text-emerald-700 bg-emerald-50 border-emerald-200' : 'text-red-700 bg-red-50 border-red-200')}>
                    {ok ? 'Match' : 'Different'}
                  </span>
                </div>
                <p className={cn('font-medium pl-6 border rounded px-2 py-1 inline-block', ok ? 'text-emerald-800 bg-emerald-50 border-emerald-200' : 'text-red-800 bg-red-50 border-red-200')}>
                  {field.declaredValue}
                </p>
              </div>
            )})}
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                Medical Specialty
                <span className={cn('text-[10px] font-bold px-2 py-0.5 rounded-full border', specialtyMatched ? 'text-emerald-700 bg-emerald-50 border-emerald-200' : 'text-red-700 bg-red-50 border-red-200')}>
                  {specialtyMatched ? 'Match' : 'Different'}
                </span>
              </div>
              <p className={cn('font-medium pl-6 border rounded px-2 py-1 inline-block', specialtyMatched ? 'text-emerald-800 bg-emerald-50 border-emerald-200' : 'text-red-800 bg-red-50 border-red-200')}>
                {declared.specialty}
              </p>
            </div>
          </CardContent>
        </Card>

        {/* Matched Data */}
        <Card style={{ background: 'white', border: '1px solid rgba(16,185,129,0.28)', borderRadius: '12px' }}>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium flex items-center gap-2" style={{ color: '#047857' }}>
              <div className="w-2 h-2 rounded-full" style={{ background: '#10b981' }} />
              Sponsorship Request (Participant)
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {matched ? (
              <>
                {fields.map((field) => (
                  <div key={field.label} className="space-y-1">
                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                      <field.icon className="w-4 h-4" />
                      {field.label}
                    </div>
                    <p className={cn('font-medium pl-6 border rounded px-2 py-1 inline-block', fieldMatched(field) ? 'text-emerald-800 bg-emerald-50 border-emerald-200' : 'text-red-800 bg-red-50 border-red-200')}>
                      {field.matchedValue}
                    </p>
                  </div>
                ))}
                <div className="space-y-1">
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    Medical Specialty
                  </div>
                  <p className={cn('font-medium pl-6 border rounded px-2 py-1 inline-block', specialtyMatched ? 'text-emerald-800 bg-emerald-50 border-emerald-200' : 'text-red-800 bg-red-50 border-red-200')}>
                    {matched.specialty}
                  </p>
                </div>
              </>
            ) : (
              <div className="flex flex-col items-center justify-center py-8 text-muted-foreground">
                <AlertCircle className="w-8 h-8 mb-2" />
                <p className="text-sm">No match found</p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Score Breakdown */}
      {matchDetails && (
        <Card style={{ background: 'white', border: '1px solid rgba(8,145,178,0.15)', borderRadius: '12px' }}>
          <CardHeader>
            <CardTitle className="text-sm font-medium" style={{ color: '#0e7490' }}>Match Score Breakdown</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {fields.map((field) => (
              <div key={field.label} className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-muted-foreground flex items-center gap-2">
                    <field.icon className="w-4 h-4" />
                    {field.label}
                  </span>
                  <div className="flex items-center gap-2">
                    {isMatch(field.score) ? (
                      <CheckCircle className="w-4 h-4 text-success" />
                    ) : (
                      <AlertCircle className="w-4 h-4 text-warning" />
                    )}
                    <span className={cn(
                      'font-semibold',
                      field.score >= 85 ? 'text-success' : field.score >= 60 ? 'text-warning' : 'text-destructive'
                    )}>
                      {field.score}%
                    </span>
                  </div>
                </div>
                <Progress value={field.score} className="h-2" />
                <p className="text-xs text-muted-foreground pl-6">
                  {fieldReason(field.label, field.score, field.declaredValue, field.matchedValue)}
                </p>
              </div>
            ))}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
