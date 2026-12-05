import { AlertOctagon, AlertTriangle, Check, Copy, Info } from 'lucide-react'
import * as React from 'react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { cn } from '@/lib/utils'
import type { FraudIndicator, RecommendationItem, TimelineStep } from '@/types/fraud'

export function IndicatorCard({ indicator }: { indicator: FraudIndicator }) {
  const styles =
    indicator.severity === 'high'
      ? {
          border: 'border-red-500/30 bg-red-500/5',
          icon: <AlertOctagon className="h-4 w-4 text-red-500 shrink-0 mt-0.5" />,
          badge: 'danger' as const,
          label: 'High Risk',
        }
      : indicator.severity === 'medium'
        ? {
            border: 'border-amber-500/30 bg-amber-500/5',
            icon: <AlertTriangle className="h-4 w-4 text-amber-500 shrink-0 mt-0.5" />,
            badge: 'warning' as const,
            label: 'Warning',
          }
        : {
            border: 'border-slate-300 dark:border-slate-700 bg-slate-100/60 dark:bg-slate-900/60',
            icon: <Info className="h-4 w-4 text-slate-500 shrink-0 mt-0.5" />,
            badge: 'secondary' as const,
            label: 'Notice',
          }

  return (
    <div className={cn('rounded-xl border p-4 transition-colors', styles.border)}>
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-2.5">
          {styles.icon}
          <div>
            <h4 className="text-sm font-semibold text-slate-950 dark:text-white">
              {indicator.title}
            </h4>
            <p className="mt-1 text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              {indicator.detail}
            </p>
          </div>
        </div>
        <Badge variant={styles.badge} className="shrink-0">
          {styles.label}
        </Badge>
      </div>
    </div>
  )
}

export function AnalysisTimeline({ steps }: { steps: TimelineStep[] }) {
  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-base">Verification Pipeline Timeline</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {steps.map((step, index) => {
          const dotClass =
            step.status === 'warning'
              ? 'bg-red-500 ring-red-500/20'
              : step.status === 'not_run'
                ? 'bg-slate-400 dark:bg-slate-600 ring-slate-400/20'
                : 'bg-emerald-500 ring-emerald-500/20'

          return (
            <div key={step.step} className="relative flex gap-3.5">
              {index < steps.length - 1 && (
                <div className="absolute left-2 top-5 bottom-[-16px] w-px bg-slate-200 dark:bg-slate-800" />
              )}
              <div className={cn('mt-1.5 h-4 w-4 rounded-full ring-4 shrink-0', dotClass)} />
              <div className="flex-1 min-w-0">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                    {step.step}
                  </p>
                  <span className="font-mono text-[11px] text-slate-500 dark:text-slate-400">
                    {step.status === 'not_run' ? 'Not Executed' : `${step.durationMs} ms`}
                  </span>
                </div>
                <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                  {step.detail}
                </p>
              </div>
            </div>
          )
        })}
      </CardContent>
    </Card>
  )
}

export function RecommendationCards({
  recommendations,
  safeReplyScript,
}: {
  recommendations: RecommendationItem[]
  safeReplyScript?: string
}) {
  const [copied, setCopied] = React.useState(false)

  const copyScript = async () => {
    if (!safeReplyScript) return
    try {
      await navigator.clipboard.writeText(safeReplyScript)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      // clipboard blocked
    }
  }

  return (
    <div className="space-y-3">
      {recommendations.map((rec) => {
        const badgeVariant =
          rec.priority === 'urgent'
            ? ('danger' as const)
            : rec.priority === 'important'
              ? ('warning' as const)
              : ('default' as const)

        return (
          <Card key={rec.title} className="p-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h4 className="text-sm font-bold text-slate-950 dark:text-white">{rec.title}</h4>
                <p className="mt-1 text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                  {rec.description}
                </p>
              </div>
              <Badge variant={badgeVariant} className="capitalize shrink-0">
                {rec.priority}
              </Badge>
            </div>
          </Card>
        )
      })}

      {safeReplyScript && (
        <Card className="p-4 border-emerald-500/30 bg-emerald-500/5">
          <div className="flex items-center justify-between gap-2 mb-2">
            <h4 className="text-sm font-bold text-emerald-800 dark:text-emerald-300">
              Safe Reply Script (Copy & Send)
            </h4>
            <Button size="sm" variant="outline" onClick={copyScript} className="h-8 gap-1.5">
              {copied ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5" />}
              {copied ? 'Copied' : 'Copy'}
            </Button>
          </div>
          <p className="text-xs sm:text-sm font-mono text-slate-700 dark:text-slate-200 bg-white/70 dark:bg-slate-950/60 rounded-xl p-3 border border-slate-200 dark:border-slate-800">
            "{safeReplyScript}"
          </p>
        </Card>
      )}
    </div>
  )
}
