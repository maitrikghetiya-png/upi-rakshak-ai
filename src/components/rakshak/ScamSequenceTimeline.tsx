import { AlertOctagon, CheckCircle2, HelpCircle, ShieldCheck } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { cn } from '@/lib/utils'
import type { ScamPatternIntelligence } from '@/types/fraud'

export function ScamSequenceTimeline({
  intelligence,
}: {
  intelligence: ScamPatternIntelligence
}) {
  const headerBadgeVariant =
    intelligence.detected_stage_count >= 2
      ? ('danger' as const)
      : intelligence.detected_stage_count === 1
        ? ('warning' as const)
        : ('default' as const)

  return (
    <Card className="overflow-hidden">
      <CardHeader className="border-b border-slate-200/80 dark:border-slate-800/80 bg-slate-50/70 dark:bg-slate-900/40">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <CardTitle>Scam Pattern Intelligence — Behavioral Sequence</CardTitle>
            <CardDescription className="mt-1">{intelligence.sequence_summary}</CardDescription>
          </div>
          <Badge variant={headerBadgeVariant} className="shrink-0 px-3 py-1">
            {intelligence.detected_stage_count} / {intelligence.total_stages} Stages —{' '}
            {intelligence.sequence_classification}
          </Badge>
        </div>
      </CardHeader>

      <CardContent className="pt-6 space-y-5">
        {intelligence.stages.map((stage, idx) => {
          const detected = stage.status === 'detected'
          const severityBadge =
            stage.severity === 'high'
              ? ('danger' as const)
              : stage.severity === 'medium'
                ? ('warning' as const)
                : stage.severity === 'low'
                  ? ('default' as const)
                  : ('secondary' as const)

          return (
            <div key={stage.pattern_name} className="relative flex gap-4">
              {idx < intelligence.stages.length - 1 && (
                <div
                  className={cn(
                    'absolute left-[15px] top-8 bottom-[-20px] w-0.5',
                    detected
                      ? 'bg-red-500/40'
                      : 'border-l border-dashed border-slate-300 dark:border-slate-700',
                  )}
                />
              )}

              <div
                className={cn(
                  'mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border text-xs font-bold',
                  detected
                    ? stage.severity === 'high'
                      ? 'border-red-500/50 bg-red-500/15 text-red-600 dark:text-red-400'
                      : 'border-amber-500/50 bg-amber-500/15 text-amber-600 dark:text-amber-400'
                    : 'border-slate-300 dark:border-slate-700 bg-slate-100 dark:bg-slate-900 text-slate-400',
                )}
              >
                {detected ? (
                  <AlertOctagon className="h-4 w-4" />
                ) : (
                  <HelpCircle className="h-4 w-4" />
                )}
              </div>

              <div
                className={cn(
                  'flex-1 rounded-xl border p-4 transition-colors',
                  detected
                    ? 'border-red-500/25 bg-red-500/[0.04]'
                    : 'border-dashed border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/30 opacity-75',
                )}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-[11px] font-semibold text-slate-500">
                      STAGE {stage.sequence_position}
                    </span>
                    <h4 className="font-display text-sm font-bold text-slate-950 dark:text-white">
                      {stage.pattern_name}
                    </h4>
                  </div>
                  <Badge variant={severityBadge}>
                    {detected ? `${stage.severity.toUpperCase()} SEVERITY` : 'MISSING EVIDENCE'}
                  </Badge>
                </div>

                {detected ? (
                  <div className="mt-2.5 space-y-2 text-xs sm:text-sm">
                    <div className="rounded-lg bg-white/80 dark:bg-slate-950/70 border border-slate-200 dark:border-slate-800 px-3 py-2 font-mono text-xs text-slate-800 dark:text-slate-200">
                      Evidence: &ldquo;{stage.supporting_evidence}&rdquo;
                    </div>
                    <p className="text-slate-600 dark:text-slate-300">
                      <strong className="text-slate-900 dark:text-slate-100">
                        Why it is suspicious:
                      </strong>{' '}
                      {stage.why_suspicious}
                    </p>
                    <p className="flex items-start gap-1.5 text-emerald-700 dark:text-emerald-300 font-medium">
                      <ShieldCheck className="h-4 w-4 shrink-0 mt-0.5" />
                      <span>Safe Action: {stage.safe_recommended_action}</span>
                    </p>
                  </div>
                ) : (
                  <p className="mt-1.5 flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                    <CheckCircle2 className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                    {stage.supporting_evidence}
                  </p>
                )}
              </div>
            </div>
          )
        })}
      </CardContent>
    </Card>
  )
}
