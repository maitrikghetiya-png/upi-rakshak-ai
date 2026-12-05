import * as React from 'react'
import { QrCode, ShieldAlert, Sparkles, Trash2, Upload } from 'lucide-react'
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
import { decodeQrFromImageFile } from '@/lib/analyzer'
import { DEMO_SCENARIOS } from '@/lib/scenarios'
import type { FraudReport } from '@/types/fraud'

const UPI_FIELD_LABELS: Record<string, string> = {
  pa: 'Payee UPI Address (pa)',
  pn: 'Payee Name (pn)',
  am: 'Requested Amount (am)',
  cu: 'Currency (cu)',
  tn: 'Transaction Note (tn)',
  tr: 'Transaction Ref (tr)',
  mc: 'Merchant Code (mc)',
  mode: 'UPI Mode (mode)',
}

export function QrScannerPage() {
  const { executeScan, isAnalyzing, analysisError, clearError } = useRakshak()
  const [qrUri, setQrUri] = React.useState('')
  const [uploadError, setUploadError] = React.useState<string | null>(null)
  const [fileName, setFileName] = React.useState<string | null>(null)
  const [result, setResult] = React.useState<FraudReport | null>(null)
  const fileInputRef = React.useRef<HTMLInputElement | null>(null)

  const qrDemos = DEMO_SCENARIOS.filter((s) => s.scanType === 'qr')

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    setUploadError(null)
    clearError()
    setFileName(file.name)
    try {
      const decoded = await decodeQrFromImageFile(file)
      setQrUri(decoded)
      const report = await executeScan({ scanType: 'qr', input: decoded })
      setResult(report)
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Unable to decode QR image.')
      setFileName(null)
    } finally {
      if (fileInputRef.current) {
        fileInputRef.current.value = ''
      }
    }
  }

  const handleAnalyze = async (e: React.FormEvent) => {
    e.preventDefault()
    setUploadError(null)
    const report = await executeScan({ scanType: 'qr', input: qrUri })
    setResult(report)
  }

  const handleClear = () => {
    setQrUri('')
    setFileName(null)
    setUploadError(null)
    setResult(null)
    clearError()
    if (fileInputRef.current) {
      fileInputRef.current.value = ''
    }
  }

  const encodedFields = result?.extractedEntities.qrParams
    ? Object.entries(result.extractedEntities.qrParams).filter(([, value]) => value.trim() !== '')
    : []

  return (
    <AppShell>
      <div className="space-y-6 max-w-4xl">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-950 dark:text-white">
            QR Code Scanner
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            Upload a UPI QR image (PNG, JPG, JPEG up to 5 MB) to inspect encoded payment fields
            safely—UPI Rakshak AI never initiates payments.
          </p>
        </div>

        <ScannerCard
          icon={<QrCode className="h-5 w-5" />}
          title="Decode &amp; Inspect UPI QR"
          description="Displays payee and transaction fields only when actually encoded in the QR."
        >
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 flex items-center gap-1">
              <Sparkles className="h-3.5 w-3.5 text-emerald-500" /> Load demo:
            </span>
            {qrDemos.map((demo) => (
              <Button
                key={demo.id}
                type="button"
                size="sm"
                variant="outline"
                onClick={() => {
                  setUploadError(null)
                  clearError()
                  setFileName(null)
                  setQrUri(demo.payload)
                }}
              >
                {demo.title}
              </Button>
            ))}
          </div>

          <label className="flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-slate-300 dark:border-slate-700 p-6 text-center hover:border-emerald-500/60 hover:bg-emerald-500/5 transition-colors cursor-pointer">
            <Upload className="h-7 w-7 text-emerald-500 mb-2" />
            <span className="text-sm font-semibold text-slate-900 dark:text-white">
              {fileName ? `Decoded from: ${fileName}` : 'Upload QR Screenshot (PNG, JPG, JPEG · max 5 MB)'}
            </span>
            <span className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Decoded 100% locally via jsQR—canvas memory is wiped immediately after reading
            </span>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/png,image/jpeg,image/jpg"
              onChange={handleFileUpload}
              className="sr-only"
            />
          </label>

          <form onSubmit={handleAnalyze} className="space-y-3">
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300">
              Decoded QR Payload or UPI URI (Inspection Only)
            </label>
            <div className="flex flex-col sm:flex-row gap-2">
              <Input
                aria-label="QR payload or UPI URI"
                value={qrUri}
                onChange={(e) => {
                  setUploadError(null)
                  clearError()
                  setQrUri(e.target.value)
                }}
                placeholder="upi://pay?pa=merchant@bank&pn=Name&am=500&cu=INR"
                className="font-mono text-xs"
              />
              <Button type="button" variant="ghost" onClick={handleClear} className="shrink-0 gap-1">
                <Trash2 className="h-3.5 w-3.5" /> Clear
              </Button>
              <Button type="submit" disabled={isAnalyzing || !qrUri.trim()} className="shrink-0">
                {isAnalyzing ? 'Inspecting…' : 'Inspect QR'}
              </Button>
            </div>
          </form>
        </ScannerCard>

        {(uploadError || analysisError) && (
          <ErrorAlertState
            message={uploadError ?? analysisError ?? ''}
            onDismiss={() => {
              setUploadError(null)
              clearError()
            }}
          />
        )}
        {isAnalyzing && <LoadingScannerState label="Inspecting QR payment parameters…" />}

        {result && !isAnalyzing && (
          <>
            {encodedFields.length > 0 && (
              <Card className="p-5 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="font-display text-sm font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Encoded QR Fields (Read-Only — No Payment Initiated)
                  </h2>
                  <span className="inline-flex items-center gap-1 text-xs text-amber-600 dark:text-amber-400 font-medium">
                    <ShieldAlert className="h-3.5 w-3.5" /> Static inspection only
                  </span>
                </div>
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {encodedFields.map(([k, v]) => (
                    <div
                      key={k}
                      className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60 p-3"
                    >
                      <p className="text-[11px] font-mono text-slate-500">
                        {UPI_FIELD_LABELS[k] ?? k}
                      </p>
                      <p className="text-xs font-semibold break-all mt-1">{v}</p>
                    </div>
                  ))}
                </div>
              </Card>
            )}

            <FraudAnalysisResultPanel report={result} />
          </>
        )}
      </div>
    </AppShell>
  )
}
