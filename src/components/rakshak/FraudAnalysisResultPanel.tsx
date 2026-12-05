import * as React from 'react'
import { AlertTriangle, ArrowRight, Info, ShieldCheck } from 'lucide-react'
import { Link } from 'react-router-dom'
import { IndicatorCard, RecommendationCards } from '@/components/rakshak/AnalysisCards'
import { RiskScoreGauge } from '@/components/rakshak/RiskScoreGauge'
import { ScamSequenceTimeline } from '@/components/rakshak/ScamSequenceTimeline'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { useRakshak } from '@/context/RakshakContext'
import { DELIVERY_CONTEXT_QUESTIONS } from '@/lib/parcelAnalyzer'
import { cn } from '@/lib/utils'
import type { DeliveryContextAnswers, FraudReport } from '@/types/fraud'

function getAnalysisModeDisplay(mode: FraudReport['analysisMode']): {
  label: string
  variant: 'default' | 'warning' | 'danger'
  isIncomplete: boolean
} {
  if (mode === 'gemini_and_rules') {
    return { label: 'Gemini AI + Rules', variant: 'default', isIncomplete: false }
  }
  if (mode === 'server_rules_only' || mode === 'rule_only_fallback') {
    return { label: 'Server Rules Only (AI Unavailable)', variant: 'warning', isIncomplete: true }
  }
  return {
    label: 'Client Rules Only (Backend Offline)',
    variant: 'danger',
    isIncomplete: true,
  }
}

export function FraudAnalysisResultPanel({
  report,
  onReportUpdated,
}: {
  report: FraudReport
  onReportUpdated?: (updated: FraudReport) => void
}) {
  const { executeScan, isAnalyzing } = useRakshak()
  const [answers, setAnswers] = React.useState<DeliveryContextAnswers>(
    report.contextualAnswers ?? {},
  )

  React.useEffect(() => {
    setAnswers(report.contextualAnswers ?? {})
  }, [report.id, report.contextualAnswers])

  const modeInfo = getAnalysisModeDisplay(report.analysisMode)

  const handleRecalculate = async () => {
    const updated = await executeScan({
      scanType: report.scanType,
      input: report.rawInput,
      contextualAnswers: answers,
    })
    onReportUpdated?.(updated)
  }

  return (
    <div className="space-y-6">
      {modeInfo.isIncomplete && (
        <div
          role="status"
          className="rounded-2xl border border-amber-500/40 bg-amber-500/10 p-4 flex items-start gap-3 text-xs sm:text-sm text-amber-900 dark:text-amber-100"
        >
          <AlertTriangle className="h-5 w-5 text-amber-500 shrink-0 mt-0.5" />
          <div>
            <p className="font-bold">
              Incomplete Assessment — {modeInfo.label}
            </p>
            <p className="mt-0.5 opacity-90">
              {report.aiUnavailableReason
                ? `Gemini AI did not run (${report.aiUnavailableReason}). `
                : 'Backend & Gemini AI did not run. '}
              A low deterministic score is <strong>not</strong> proof that this message is safe.
            </p>
          </div>
        </div>
      )}

      <Card className="p-6 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-5">
          <RiskScoreGauge
            score={report.riskScore}
            riskLevel={report.riskLevel}
            scamCategory={report.scamCategory}
          />
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant={modeInfo.variant} className="font-mono text-[11px]">
              {modeInfo.label}
            </Badge>
            <Link to={`/report/${report.id}`}>
              <Button variant="outline" size="sm" className="gap-1.5">
                Full Report <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
          </div>
        </div>

        <p className="text-sm text-slate-700 dark:text-slate-200 leading-relaxed">
          {report.plainEnglishSummary}
        </p>

        {/* Contextual Delivery Verification Questions */}
        {report.isDeliveryPaymentContext && (
          <div className="rounded-2xl border border-amber-500/35 bg-amber-500/5 p-5 space-y-4">
            <div>
              <h3 className="font-display text-sm font-bold text-slate-950 dark:text-white">
                Delivery &amp; COD Context Check — Help Adjust Risk Accurately
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
                A delivery QR request may be a legitimate COD order or a scam depending on your
                order history. Answer these 4 questions to refine the risk assessment:
              </p>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              {DELIVERY_CONTEXT_QUESTIONS.map((q) => (
                <div key={q.key} className="space-y-1.5">
                  <p className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                    {q.question}
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {q.options.map((opt) => {
                      const active = answers[q.key] === opt.value
                      return (
                        <button
                          key={opt.value}
                          type="button"
                          onClick={() =>
                            setAnswers((prev) => ({ ...prev, [q.key]: opt.value }))
                          }
                          className={cn(
                            'rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors cursor-pointer',
                            active
                              ? 'border-emerald-500 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                              : 'border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800',
                          )}
                        >
                          {opt.label}
                        </button>
                      )
                    })}
                  </div>
                </div>
              ))}
            </div>

            <Button
              size="sm"
              onClick={() => void handleRecalculate()}
              disabled={isAnalyzing}
            >
              {isAnalyzing ? 'Recalculating…' : 'Recalculate Risk with My Answers'}
            </Button>
          </div>
        )}

        {report.indicators.length > 0 ? (
          <div className="space-y-3">
            <h3 className="font-display text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Detected Indicators ({report.indicators.length})
            </h3>
            {report.indicators.map((ind) => (
              <IndicatorCard key={ind.id} indicator={ind} />
            ))}
          </div>
        ) : (
          <div className="flex items-center gap-2 text-sm text-emerald-600 dark:text-emerald-400">
            <ShieldCheck className="h-5 w-5" />
            No significant threat indicators matched locally (not proof of safety).
          </div>
        )}

        <RecommendationCards
          recommendations={report.recommendations}
          safeReplyScript={report.safeReplyScript}
        />

        {report.verificationLimitations.length > 0 && (
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50 p-3.5 flex items-start gap-2.5 text-xs text-slate-600 dark:text-slate-400">
            <Info className="h-4 w-4 shrink-0 mt-0.5 text-slate-500" />
            <div className="space-y-1">
              {report.verificationLimitations.map((lim) => (
                <p key={lim}>{lim}</p>
              ))}
            </div>
          </div>
        )}
      </Card>

      {report.patternIntelligence && (
        <ScamSequenceTimeline intelligence={report.patternIntelligence} />
      )}
    </div>
  )
}
