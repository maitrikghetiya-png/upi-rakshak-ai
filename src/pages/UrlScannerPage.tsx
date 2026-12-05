import * as React from 'react'
import { Link2, ShieldAlert, Sparkles } from 'lucide-react'
import { AppShell } from '@/components/rakshak/AppShell'
import { FraudAnalysisResultPanel } from '@/components/rakshak/FraudAnalysisResultPanel'
import {
  ErrorAlertState,
  LoadingScannerState,
  ScannerCard,
} from '@/components/rakshak/ScannerFeedback'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { useRakshak } from '@/context/RakshakContext'
import { DEMO_SCENARIOS } from '@/lib/scenarios'
import type { FraudReport } from '@/types/fraud'

function parseUrlSafely(raw: string): URL | null {
  try {
    const normalized = /^https?:\/\//i.test(raw.trim()) ? raw.trim() : `https://${raw.trim()}`
    const parsed = new URL(normalized)
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return null
    if (!parsed.hostname.includes('.') && !/^\d{1,3}(\.\d{1,3}){3}$/.test(parsed.hostname)) {
      return null
    }
    return parsed
  } catch {
    return null
  }
}

export function UrlScannerPage() {
  const { executeScan, isAnalyzing, analysisError, clearError } = useRakshak()
  const [url, setUrl] = React.useState('')
  const [formatError, setFormatError] = React.useState<string | null>(null)
  const [result, setResult] = React.useState<FraudReport | null>(null)

  const urlDemos = DEMO_SCENARIOS.filter((s) => s.scanType === 'url')
  const parsedPreview = url.trim() ? parseUrlSafely(url) : null

  const handleAnalyze = async (e: React.FormEvent) => {
    e.preventDefault()
    setFormatError(null)
    const parsed = parseUrlSafely(url)
    if (!parsed) {
      setFormatError('Please enter a valid http:// or https:// web URL (e.g., https://example.com).')
      return
    }
    const report = await executeScan({ scanType: 'url', input: parsed.href })
    setResult(report)
  }

  return (
    <AppShell>
      <div className="space-y-6 max-w-4xl">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-950 dark:text-white">
            URL &amp; Link Scanner
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            Inspect suspicious KYC, courier, or reward links safely—UPI Rakshak AI never opens
            submitted URLs in your browser.
          </p>
        </div>

        <ScannerCard
          icon={<Link2 className="h-5 w-5" />}
          title="Analyze Web Link Structure"
          description="Validates URL format, inspects hostname, and flags lookalike domains, shorteners, and raw IPs."
        >
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 flex items-center gap-1">
              <Sparkles className="h-3.5 w-3.5 text-emerald-500" /> Load demo:
            </span>
            {urlDemos.map((demo) => (
              <Button
                key={demo.id}
                type="button"
                size="sm"
                variant="outline"
                onClick={() => {
                  clearError()
                  setFormatError(null)
                  setUrl(demo.payload)
                }}
              >
                {demo.title}
              </Button>
            ))}
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => {
                clearError()
                setFormatError(null)
                setUrl('https://bit.ly/3xFakeKycReward')
              }}
            >
              Shortened Link Example
            </Button>
          </div>

          <form onSubmit={handleAnalyze} className="flex flex-col sm:flex-row gap-2">
            <Input
              aria-label="Suspicious URL"
              value={url}
              onChange={(e) => {
                if (analysisError) clearError()
                if (formatError) setFormatError(null)
                setUrl(e.target.value)
              }}
              placeholder="https://example-bank-kyc.xyz/login"
              className="font-mono text-xs sm:text-sm"
            />
            <Button type="submit" disabled={isAnalyzing || !url.trim()} className="shrink-0">
              {isAnalyzing ? 'Checking…' : 'Check Link'}
            </Button>
          </form>

          {parsedPreview && (
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50 p-3 flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex flex-wrap items-center gap-3 font-mono">
                <span>
                  <strong className="text-slate-500">Protocol:</strong>{' '}
                  {parsedPreview.protocol.replace(':', '').toUpperCase()}
                </span>
                <span>
                  <strong className="text-slate-500">Host:</strong> {parsedPreview.hostname}
                </span>
              </div>
              <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400 font-medium">
                <ShieldAlert className="h-3.5 w-3.5" /> Link will not be opened
              </span>
            </div>
          )}
        </ScannerCard>

        {(formatError || analysisError) && (
          <ErrorAlertState
            message={formatError ?? analysisError ?? ''}
            onDismiss={() => {
              setFormatError(null)
              clearError()
            }}
          />
        )}
        {isAnalyzing && <LoadingScannerState label="Inspecting URL & domain structure…" />}

        {result && !isAnalyzing && (
          <>
            {!result.indicators.length && (
              <Card className="p-4 text-xs text-slate-600 dark:text-slate-300">
                No suspicious hostname or lookalike patterns matched locally.
              </Card>
            )}
            <FraudAnalysisResultPanel report={result} />
          </>
        )}
      </div>
    </AppShell>
  )
}
