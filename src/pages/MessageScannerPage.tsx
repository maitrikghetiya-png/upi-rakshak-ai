import * as React from 'react'
import { ImagePlus, MessageSquareWarning, Sparkles, Trash2 } from 'lucide-react'
import { AppShell } from '@/components/rakshak/AppShell'
import { FraudAnalysisResultPanel } from '@/components/rakshak/FraudAnalysisResultPanel'
import {
  ErrorAlertState,
  LoadingScannerState,
  ScannerCard,
} from '@/components/rakshak/ScannerFeedback'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/input'
import { Progress } from '@/components/ui/progress'
import { useRakshak } from '@/context/RakshakContext'
import { extractTextFromScreenshot } from '@/lib/ocr'
import { DEMO_SCENARIOS } from '@/lib/scenarios'
import type { FraudReport } from '@/types/fraud'

function maskSensitiveNumbers(text: string): string {
  return text
    .replace(/\b\d{4}[\s-]?\d{4}[\s-]?\d{4}[\s-]?\d{4}\b/g, 'XXXX-XXXX-XXXX-XXXX')
    .replace(/\b\d{4}[\s-]?\d{4}[\s-]?\d{4}\b/g, 'XXXX-XXXX-XXXX')
}

export function MessageScannerPage() {
  const { executeScan, isAnalyzing, analysisError, clearError } = useRakshak()
  const [text, setText] = React.useState('')
  const [maskPii, setMaskPii] = React.useState(true)
  const [ocrProgress, setOcrProgress] = React.useState<number | null>(null)
  const [ocrFileName, setOcrFileName] = React.useState<string | null>(null)
  const [ocrError, setOcrError] = React.useState<string | null>(null)
  const [ocrConfirmedBanner, setOcrConfirmedBanner] = React.useState(false)
  const [result, setResult] = React.useState<FraudReport | null>(null)
  const fileInputRef = React.useRef<HTMLInputElement | null>(null)

  const messageDemos = DEMO_SCENARIOS.filter((s) => s.scanType === 'message')

  const handleScreenshotUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    setOcrError(null)
    clearError()
    setOcrConfirmedBanner(false)
    setOcrFileName(file.name)
    setOcrProgress(0)

    try {
      const extracted = await extractTextFromScreenshot(file, (pct) => setOcrProgress(pct))
      setText(extracted)
      setOcrConfirmedBanner(true)
    } catch (err) {
      setOcrError(err instanceof Error ? err.message : 'Unable to extract text from screenshot.')
      setOcrFileName(null)
    } finally {
      setOcrProgress(null)
      if (fileInputRef.current) {
        fileInputRef.current.value = ''
      }
    }
  }

  const handleAnalyze = async (e: React.FormEvent) => {
    e.preventDefault()
    setOcrError(null)
    const payload = maskPii ? maskSensitiveNumbers(text) : text
    const report = await executeScan({ scanType: 'message', input: payload })
    setResult(report)
  }

  const handleClearAll = () => {
    setText('')
    setResult(null)
    setOcrFileName(null)
    setOcrError(null)
    setOcrConfirmedBanner(false)
    clearError()
    if (fileInputRef.current) {
      fileInputRef.current.value = ''
    }
  }

  return (
    <AppShell>
      <div className="space-y-6 max-w-4xl">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-950 dark:text-white">
            Message &amp; Screenshot OCR Scanner
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            Paste any suspicious SMS/WhatsApp text or upload a screenshot (PNG, JPG, JPEG up to
            5 MB) to extract and inspect text before paying.
          </p>
        </div>

        <ScannerCard
          icon={<MessageSquareWarning className="h-5 w-5" />}
          title="Inspect Message or Screenshot"
          description="OCR runs locally in your browser via Tesseract.js. Confirm extracted text before running analysis."
        >
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 flex items-center gap-1">
              <Sparkles className="h-3.5 w-3.5 text-emerald-500" /> Load demo:
            </span>
            {messageDemos.map((demo) => (
              <Button
                key={demo.id}
                type="button"
                size="sm"
                variant="outline"
                onClick={() => {
                  clearError()
                  setOcrError(null)
                  setOcrConfirmedBanner(false)
                  setText(demo.payload)
                }}
              >
                {demo.title}
              </Button>
            ))}
          </div>

          <label className="flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-slate-300 dark:border-slate-700 p-5 text-center hover:border-emerald-500/60 hover:bg-emerald-500/5 transition-colors cursor-pointer">
            <ImagePlus className="h-6 w-6 text-emerald-500 mb-1.5" />
            <span className="text-sm font-semibold text-slate-900 dark:text-white">
              {ocrFileName
                ? `Extracted from: ${ocrFileName}`
                : 'Upload Screenshot for OCR (PNG, JPG, JPEG · max 5 MB)'}
            </span>
            <span className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Text is extracted locally—image is immediately released from memory
            </span>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/png,image/jpeg,image/jpg"
              onChange={handleScreenshotUpload}
              className="sr-only"
            />
          </label>

          {ocrProgress !== null && (
            <div className="space-y-1.5">
              <div className="flex justify-between text-xs text-slate-500">
                <span>Running local Tesseract OCR…</span>
                <span className="font-mono">{ocrProgress}%</span>
              </div>
              <Progress value={ocrProgress} indicatorClassName="bg-emerald-500" />
            </div>
          )}

          {ocrConfirmedBanner && (
            <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-2.5 text-xs text-emerald-800 dark:text-emerald-300">
              OCR text extracted below. Please review or edit any misread words, then click{' '}
              <strong>Analyze Message</strong>.
            </div>
          )}

          <form onSubmit={handleAnalyze} className="space-y-4">
            <Textarea
              aria-label="Suspicious message or OCR extracted text"
              value={text}
              onChange={(e) => {
                if (analysisError) clearError()
                setText(e.target.value)
              }}
              placeholder="Paste suspicious text here, or upload a screenshot above to auto-fill…"
              className="min-h-[150px]"
            />

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <label className="inline-flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={maskPii}
                  onChange={(e) => setMaskPii(e.target.checked)}
                  className="h-4 w-4 rounded accent-emerald-500"
                />
                Mask 12-digit Aadhaar &amp; 16-digit card numbers before scanning
              </label>

              <div className="flex items-center gap-2">
                <Button type="button" variant="ghost" onClick={handleClearAll} className="gap-1.5">
                  <Trash2 className="h-3.5 w-3.5" /> Clear
                </Button>
                <Button type="submit" disabled={isAnalyzing || ocrProgress !== null || !text.trim()}>
                  {isAnalyzing ? 'Analyzing…' : 'Analyze Message'}
                </Button>
              </div>
            </div>
          </form>
        </ScannerCard>

        {(ocrError || analysisError) && (
          <ErrorAlertState
            message={ocrError ?? analysisError ?? ''}
            onDismiss={() => {
              setOcrError(null)
              clearError()
            }}
          />
        )}
        {isAnalyzing && <LoadingScannerState label="Scanning message for scam hooks…" />}

        {result && !isAnalyzing && (
          <FraudAnalysisResultPanel
            report={result}
            onReportUpdated={(updated) => setResult(updated)}
          />
        )}
      </div>
    </AppShell>
  )
}
