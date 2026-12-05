import * as React from 'react'
import { Download, Info, Loader2, Printer, ShieldCheck, Trash2 } from 'lucide-react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import {
  AnalysisTimeline,
  IndicatorCard,
  RecommendationCards,
} from '@/components/rakshak/AnalysisCards'
import { AppShell } from '@/components/rakshak/AppShell'
import { RiskScoreGauge } from '@/components/rakshak/RiskScoreGauge'
import { ScamSequenceTimeline } from '@/components/rakshak/ScamSequenceTimeline'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { useRakshak } from '@/context/RakshakContext'
import type { FraudReport } from '@/types/fraud'

export function FraudReportPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const { activeReport, getReportById, fetchReportById, deleteHistoryItem } = useRakshak()
  const [fetchedReport, setFetchedReport] = React.useState<FraudReport | null>(null)
  const [loading, setLoading] = React.useState(false)

  const inMemory = id ? getReportById(id) : activeReport

  React.useEffect(() => {
    if (!id || inMemory) return
    let cancelled = false
    setLoading(true)
    void fetchReportById(id).then((res) => {
      if (!cancelled) {
        setFetchedReport(res)
        setLoading(false)
      }
    })
    return () => {
      cancelled = true
    }
  }, [id, inMemory, fetchReportById])

  const report = inMemory ?? fetchedReport

  if (loading) {
    return (
      <AppShell>
        <Card className="p-10 text-center max-w-xl mx-auto flex flex-col items-center gap-3">
          <Loader2 className="h-8 w-8 animate-spin text-emerald-500" />
          <p className="text-sm text-slate-600 dark:text-slate-400">Loading fraud report…</p>
        </Card>
      </AppShell>
    )
  }

  if (!report) {
    return (
      <AppShell>
        <Card className="p-10 text-center max-w-xl mx-auto">
          <ShieldCheck className="h-10 w-10 text-emerald-500 mx-auto mb-3" />
          <h1 className="font-display text-xl font-bold">Fraud Report Not Found</h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-2 mb-5">
            Run a Message, QR, URL, or Conversation scan to generate a new report.
          </p>
          <Link to="/scan/message">
            <Button>Open Message Scanner</Button>
          </Link>
        </Card>
      </AppShell>
    )
  }

  const handleDelete = async () => {
    await deleteHistoryItem(report.id)
    navigate('/dashboard')
  }

  const handleDownloadJson = () => {
    const blob = new Blob([JSON.stringify(report, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `upi-rakshak-report-${report.id.slice(0, 8)}.json`
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <AppShell>
      <div className="space-y-6 max-w-5xl">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <Badge variant="secondary" className="font-mono uppercase">
                {report.scanType} scan
              </Badge>
              <span className="text-xs text-slate-500 dark:text-slate-400">
                {new Date(report.createdAt).toLocaleString()}
              </span>
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold mt-1">
              Fraud Analysis Report
            </h1>
          </div>

          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={handleDownloadJson} className="gap-1.5">
              <Download className="h-4 w-4" /> Export JSON
            </Button>
            <Button variant="outline" size="sm" onClick={() => window.print()} className="gap-1.5">
              <Printer className="h-4 w-4" /> Print
            </Button>
            <Button variant="destructive" size="sm" onClick={handleDelete} className="gap-1.5">
              <Trash2 className="h-4 w-4" /> Delete
            </Button>
          </div>
        </div>

        {/* Verdict & Summary */}
        <Card className="p-6 space-y-5">
          <RiskScoreGauge
            score={report.riskScore}
            riskLevel={report.riskLevel}
            scamCategory={report.scamCategory}
          />
          <p className="text-sm sm:text-base text-slate-700 dark:text-slate-200 leading-relaxed">
            {report.plainEnglishSummary}
          </p>
          {report.manipulationTactics.length > 0 && (
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                Manipulation Tactics:
              </span>
              {report.manipulationTactics.map((tactic) => (
                <Badge key={tactic} variant="warning">
                  {tactic}
                </Badge>
              ))}
            </div>
          )}
        </Card>

        {/* Honest Verification Boundaries */}
        <div className="rounded-2xl border border-slate-300 dark:border-slate-700 bg-slate-100/80 dark:bg-slate-900/70 p-4 flex items-start gap-3">
          <Info className="h-5 w-5 text-slate-500 shrink-0 mt-0.5" />
          <div className="text-xs text-slate-700 dark:text-slate-300 space-y-1">
            <p className="font-semibold">Verification Scope & Limitations</p>
            {report.verificationLimitations.map((lim) => (
              <p key={lim}>• {lim}</p>
            ))}
          </div>
        </div>

        <div className="grid gap-6 lg:grid-cols-3">
          <div className="lg:col-span-2 space-y-4">
            <h2 className="font-display text-lg font-bold">
              Detected Indicators ({report.indicators.length})
            </h2>
            {report.indicators.length > 0 ? (
              report.indicators.map((ind) => <IndicatorCard key={ind.id} indicator={ind} />)
            ) : (
              <Card className="p-5 text-sm text-slate-600 dark:text-slate-400">
                No deterministic scam rules triggered on this input.
              </Card>
            )}

            <h2 className="font-display text-lg font-bold pt-2">Recommended Actions</h2>
            <RecommendationCards
              recommendations={report.recommendations}
              safeReplyScript={report.safeReplyScript}
            />

            {report.patternIntelligence && (
              <div className="pt-2">
                <ScamSequenceTimeline intelligence={report.patternIntelligence} />
              </div>
            )}
          </div>

          <div className="space-y-6">
            <AnalysisTimeline steps={report.timeline} />

            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-base">Extracted Entities</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3 text-xs">
                <div>
                  <p className="font-semibold text-slate-500 uppercase">UPI Handles</p>
                  <p className="font-mono mt-1">
                    {report.extractedEntities.upiIds.length > 0
                      ? report.extractedEntities.upiIds.join(', ')
                      : 'None detected'}
                  </p>
                </div>
                <div>
                  <p className="font-semibold text-slate-500 uppercase">URLs</p>
                  <p className="font-mono mt-1 break-all">
                    {report.extractedEntities.urls.length > 0
                      ? report.extractedEntities.urls.join(', ')
                      : 'None detected'}
                  </p>
                </div>
                <div>
                  <p className="font-semibold text-slate-500 uppercase">Phone Numbers</p>
                  <p className="font-mono mt-1">
                    {report.extractedEntities.phones.length > 0
                      ? report.extractedEntities.phones.join(', ')
                      : 'None detected'}
                  </p>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </AppShell>
  )
}
