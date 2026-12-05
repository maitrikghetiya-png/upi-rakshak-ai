import * as React from 'react'
import {
  ArrowRight,
  Award,
  CheckCircle2,
  Gamepad2,
  RotateCcw,
  ShieldCheck,
  XCircle,
} from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { AppShell } from '@/components/rakshak/AppShell'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Progress } from '@/components/ui/progress'
import { useRakshak } from '@/context/RakshakContext'
import { SIMULATOR_SCENARIOS } from '@/lib/simulatorScenarios'
import { cn } from '@/lib/utils'

export function ScamSimulatorPage() {
  const navigate = useNavigate()
  const { executeScan } = useRakshak()

  const [index, setIndex] = React.useState(0)
  const [selectedWarnings, setSelectedWarnings] = React.useState<string[]>([])
  const [selectedResponse, setSelectedResponse] = React.useState<string | null>(null)
  const [submitted, setSubmitted] = React.useState(false)
  const [completedScores, setCompletedScores] = React.useState<Record<string, number>>({})
  const [finished, setFinished] = React.useState(false)

  const scenario = SIMULATOR_SCENARIOS[index]
  const totalMaxPoints = SIMULATOR_SCENARIOS.length * 2
  const earnedPoints = Object.values(completedScores).reduce((sum, pts) => sum + pts, 0)
  const progressPct = Math.round(
    ((finished ? SIMULATOR_SCENARIOS.length : index + (submitted ? 1 : 0)) /
      SIMULATOR_SCENARIOS.length) *
      100,
  )

  const toggleWarning = (id: string) => {
    if (submitted) return
    setSelectedWarnings((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    )
  }

  const handleCheckAnswer = () => {
    if (!selectedResponse || selectedWarnings.length === 0 || submitted) return

    const correctWarningIds = scenario.warningOptions
      .filter((w) => w.isCorrectWarning)
      .map((w) => w.id)

    const warningsExact =
      correctWarningIds.length === selectedWarnings.length &&
      correctWarningIds.every((id) => selectedWarnings.includes(id))

    const chosenResp = scenario.responseOptions.find((r) => r.id === selectedResponse)
    const responseCorrect = Boolean(chosenResp?.isSafe)

    const scenarioPoints = (warningsExact ? 1 : 0) + (responseCorrect ? 1 : 0)
    setCompletedScores((prev) => ({ ...prev, [scenario.id]: scenarioPoints }))
    setSubmitted(true)
  }

  const handleNext = () => {
    if (index + 1 >= SIMULATOR_SCENARIOS.length) {
      setFinished(true)
      return
    }
    setIndex((i) => i + 1)
    setSelectedWarnings([])
    setSelectedResponse(null)
    setSubmitted(false)
  }

  const handleReset = () => {
    setIndex(0)
    setSelectedWarnings([])
    setSelectedResponse(null)
    setSubmitted(false)
    setCompletedScores({})
    setFinished(false)
  }

  const handleRunLiveScan = async () => {
    const report = await executeScan({
      scanType: scenario.scanType,
      input: scenario.suspiciousMessage,
    })
    navigate(`/report/${report.id}`)
  }

  const chosenRespObj = scenario.responseOptions.find((r) => r.id === selectedResponse)
  const isResponseSafe = Boolean(chosenRespObj?.isSafe)

  return (
    <AppShell>
      <div className="space-y-6 max-w-3xl">
        {/* Header & Score */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-950 dark:text-white">
              Scam Awareness Simulator
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
              Educational practice across 6 real-world inspired scenarios—spot warning signs and
              choose safe responses.
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <Badge className="px-3 py-1">
              <Gamepad2 className="h-3.5 w-3.5" /> Score: {earnedPoints} / {totalMaxPoints}
            </Badge>
            <Button size="sm" variant="outline" onClick={handleReset} aria-label="Restart simulator">
              <RotateCcw className="h-3.5 w-3.5" />
            </Button>
          </div>
        </div>

        {/* Progress Bar */}
        <div className="space-y-1.5">
          <div className="flex justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
            <span>
              {finished
                ? 'All 6 Scenarios Completed'
                : `Scenario ${scenario.number} of ${SIMULATOR_SCENARIOS.length}`}
            </span>
            <span className="font-mono">{progressPct}%</span>
          </div>
          <Progress value={progressPct} indicatorClassName="bg-emerald-500" />
        </div>

        {finished ? (
          <Card className="p-8 text-center space-y-5">
            <Award className="h-12 w-12 text-emerald-500 mx-auto" />
            <div>
              <h2 className="font-display text-2xl font-bold">Simulation Complete!</h2>
              <p className="text-sm text-slate-600 dark:text-slate-300 mt-2">
                You scored{' '}
                <strong className="text-emerald-600 dark:text-emerald-400">
                  {earnedPoints} out of {totalMaxPoints}
                </strong>{' '}
                educational points ({Math.round((earnedPoints / totalMaxPoints) * 100)}%).
              </p>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto leading-relaxed">
              Remember: Real scammers rely on panic, secrecy, and fake deadlines. Pausing for 10
              seconds to verify independently stops almost every scam hook.
            </p>
            <div className="flex flex-wrap justify-center gap-3">
              <Button onClick={handleReset} className="gap-2">
                <RotateCcw className="h-4 w-4" /> Practice Again
              </Button>
              <Button variant="outline" onClick={() => navigate('/scan/message')}>
                Open Live Scanner
              </Button>
            </div>
          </Card>
        ) : (
          <Card className="p-6 space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <Badge variant="secondary">
                Scenario {scenario.number} · {scenario.channel}
              </Badge>
              <span className="text-xs font-mono uppercase text-slate-500">
                {scenario.scanType}
              </span>
            </div>

            <div>
              <h2 className="font-display text-xl font-bold text-slate-950 dark:text-white">
                {scenario.title}
              </h2>
              <p className="text-sm text-slate-600 dark:text-slate-300 mt-1.5 leading-relaxed">
                {scenario.situation}
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/70 p-4 font-mono text-xs sm:text-sm text-slate-800 dark:text-slate-200 whitespace-pre-wrap leading-relaxed">
              {scenario.suspiciousMessage}
            </div>

            {/* Step 1: Identify Warning Signs */}
            <div className="space-y-2.5">
              <h3 className="font-display text-sm font-bold text-slate-900 dark:text-white">
                1. Identify the warning signs (select all that apply):
              </h3>
              <div className="grid gap-2">
                {scenario.warningOptions.map((opt) => {
                  const checked = selectedWarnings.includes(opt.id)
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      disabled={submitted}
                      onClick={() => toggleWarning(opt.id)}
                      className={cn(
                        'flex items-center justify-between gap-3 rounded-xl border p-3.5 text-left text-xs sm:text-sm transition-all cursor-pointer',
                        checked
                          ? 'border-emerald-500 bg-emerald-500/10 text-slate-950 dark:text-white'
                          : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-900/50',
                        submitted && opt.isCorrectWarning && 'border-emerald-500/70 bg-emerald-500/10',
                        submitted && checked && !opt.isCorrectWarning && 'border-red-500/70 bg-red-500/10',
                      )}
                    >
                      <span>{opt.label}</span>
                      <span className="font-mono text-xs shrink-0">
                        {submitted
                          ? opt.isCorrectWarning
                            ? '✓ Key Sign'
                            : checked
                              ? '✕ Not a red flag'
                              : ''
                          : checked
                            ? 'Selected'
                            : 'Select'}
                      </span>
                    </button>
                  )
                })}
              </div>
            </div>

            {/* Step 2: Choose Safe Response */}
            <div className="space-y-2.5">
              <h3 className="font-display text-sm font-bold text-slate-900 dark:text-white">
                2. Choose the safest response:
              </h3>
              <div className="grid gap-2">
                {scenario.responseOptions.map((opt) => {
                  const chosen = selectedResponse === opt.id
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      disabled={submitted}
                      onClick={() => setSelectedResponse(opt.id)}
                      className={cn(
                        'flex items-center justify-between gap-3 rounded-xl border p-3.5 text-left text-xs sm:text-sm transition-all cursor-pointer',
                        chosen
                          ? 'border-emerald-500 bg-emerald-500/10 font-medium'
                          : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-900/50',
                        submitted && opt.isSafe && 'border-emerald-500 bg-emerald-500/15',
                        submitted && chosen && !opt.isSafe && 'border-red-500 bg-red-500/15',
                      )}
                    >
                      <span>{opt.label}</span>
                      {submitted && opt.isSafe && (
                        <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0" />
                      )}
                      {submitted && chosen && !opt.isSafe && (
                        <XCircle className="h-4 w-4 text-red-500 shrink-0" />
                      )}
                    </button>
                  )
                })}
              </div>
            </div>

            {!submitted ? (
              <Button
                size="lg"
                className="w-full"
                disabled={selectedWarnings.length === 0 || !selectedResponse}
                onClick={handleCheckAnswer}
              >
                Check Answer &amp; See Explanation
              </Button>
            ) : (
              <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60 p-5 space-y-4">
                <div className="flex items-center gap-2 font-display font-bold text-base">
                  {isResponseSafe ? (
                    <>
                      <CheckCircle2 className="h-5 w-5 text-emerald-500" />
                      Safe Response Chosen!
                    </>
                  ) : (
                    <>
                      <XCircle className="h-5 w-5 text-red-500" />
                      Risky Response — Review Why
                    </>
                  )}
                </div>

                <p className="text-sm text-slate-700 dark:text-slate-200 leading-relaxed">
                  <strong>Correct Response Explained:</strong> {scenario.correctResponseExplanation}
                </p>

                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-semibold text-slate-500">
                    Manipulation Techniques:
                  </span>
                  {scenario.manipulationTechniques.map((tech) => (
                    <Badge key={tech} variant="warning">
                      {tech}
                    </Badge>
                  ))}
                </div>

                <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3.5 flex items-start gap-2 text-xs sm:text-sm text-emerald-800 dark:text-emerald-200">
                  <ShieldCheck className="h-4 w-4 shrink-0 mt-0.5 text-emerald-500" />
                  <span>
                    <strong>Safety Takeaway:</strong> {scenario.safetyLearningSummary}
                  </span>
                </div>

                <div className="flex flex-wrap gap-2 pt-1">
                  <Button onClick={handleNext} className="gap-1.5">
                    {index + 1 >= SIMULATOR_SCENARIOS.length
                      ? 'Finish & View Score'
                      : 'Next Scenario'}
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                  <Button variant="outline" onClick={handleRunLiveScan}>
                    Inspect in Live Fraud Report
                  </Button>
                </div>
              </div>
            )}
          </Card>
        )}
      </div>
    </AppShell>
  )
}
