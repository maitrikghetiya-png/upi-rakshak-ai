import * as React from 'react'
import { MessagesSquare, Sparkles } from 'lucide-react'
import { AppShell } from '@/components/rakshak/AppShell'
import { FraudAnalysisResultPanel } from '@/components/rakshak/FraudAnalysisResultPanel'
import {
  ErrorAlertState,
  LoadingScannerState,
  ScannerCard,
} from '@/components/rakshak/ScannerFeedback'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/input'
import { useRakshak } from '@/context/RakshakContext'
import { DEMO_SCENARIOS } from '@/lib/scenarios'
import type { FraudReport } from '@/types/fraud'

export function ConversationAnalyzerPage() {
  const { executeScan, isAnalyzing, analysisError, clearError } = useRakshak()
  const [transcript, setTranscript] = React.useState('')
  const [result, setResult] = React.useState<FraudReport | null>(null)

  const convDemos = DEMO_SCENARIOS.filter((s) => s.scanType === 'conversation')

  const handleAnalyze = async (e: React.FormEvent) => {
    e.preventDefault()
    const report = await executeScan({ scanType: 'conversation', input: transcript })
    setResult(report)
  }

  return (
    <AppShell>
      <div className="space-y-6 max-w-4xl">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-950 dark:text-white">
            Conversation Analyzer
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            Paste a multi-message WhatsApp chat or call transcript to detect grooming, secrecy
            pressure, and escalation toward OTP or screen-sharing.
          </p>
        </div>

        <ScannerCard
          icon={<MessagesSquare className="h-5 w-5" />}
          title="Multi-Turn Chat & Call Transcript"
          description="Identifies how scammers move from polite trust-building to urgency and payment."
        >
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 flex items-center gap-1">
              <Sparkles className="h-3.5 w-3.5 text-emerald-500" /> Load demo:
            </span>
            {convDemos.map((demo) => (
              <Button
                key={demo.id}
                type="button"
                size="sm"
                variant="outline"
                onClick={() => {
                  clearError()
                  setTranscript(demo.payload)
                }}
              >
                {demo.title}
              </Button>
            ))}
          </div>

          <form onSubmit={handleAnalyze} className="space-y-4">
            <Textarea
              aria-label="Conversation transcript"
              value={transcript}
              onChange={(e) => {
                if (analysisError) clearError()
                setTranscript(e.target.value)
              }}
              placeholder={`Caller: Hello, calling from bank KYC desk...\nVictim: What happened?\nCaller: Install AnyDesk within 10 minutes...`}
              className="min-h-[170px]"
            />
            <div className="flex justify-end gap-2">
              <Button
                type="button"
                variant="ghost"
                onClick={() => {
                  setTranscript('')
                  setResult(null)
                  clearError()
                }}
              >
                Clear
              </Button>
              <Button type="submit" disabled={isAnalyzing || !transcript.trim()}>
                {isAnalyzing ? 'Analyzing…' : 'Analyze Conversation'}
              </Button>
            </div>
          </form>
        </ScannerCard>

        {analysisError && <ErrorAlertState message={analysisError} onDismiss={clearError} />}
        {isAnalyzing && <LoadingScannerState label="Evaluating conversation escalation…" />}

        {result && !isAnalyzing && <FraudAnalysisResultPanel report={result} />}
      </div>
    </AppShell>
  )
}
