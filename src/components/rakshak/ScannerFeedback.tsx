import { AlertCircle, ArrowRight, Loader2, ShieldCheck, Trash2 } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import type { FraudReport } from '@/types/fraud'

export function ScannerCard({
  icon,
  title,
  description,
  children,
}: {
  icon: React.ReactNode
  title: string
  description: string
  children: React.ReactNode
}) {
  return (
    <Card className="overflow-hidden">
      <CardHeader className="border-b border-slate-200/80 dark:border-slate-800/80 bg-slate-50/70 dark:bg-slate-900/40">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/25">
            {icon}
          </div>
          <div>
            <CardTitle>{title}</CardTitle>
            <CardDescription>{description}</CardDescription>
          </div>
        </div>
      </CardHeader>
      <CardContent className="pt-6 space-y-5">{children}</CardContent>
    </Card>
  )
}

export function LoadingScannerState({ label = 'Analyzing fraud signals…' }: { label?: string }) {
  return (
    <Card className="p-8 flex flex-col items-center justify-center text-center gap-3 border-emerald-500/30 bg-emerald-500/5">
      <Loader2 className="h-8 w-8 animate-spin text-emerald-500" />
      <div>
        <p className="font-display font-semibold text-slate-950 dark:text-white">{label}</p>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
          Running entity extraction and deterministic Indian scam rules locally
        </p>
      </div>
    </Card>
  )
}

export function ErrorAlertState({
  message,
  onDismiss,
}: {
  message: string
  onDismiss?: () => void
}) {
  return (
    <div
      role="alert"
      className="flex items-start justify-between gap-3 rounded-2xl border border-red-500/40 bg-red-500/10 p-4 text-sm text-red-700 dark:text-red-300"
    >
      <div className="flex items-start gap-2.5">
        <AlertCircle className="h-5 w-5 shrink-0 mt-0.5 text-red-500" />
        <div>
          <p className="font-semibold">Scan could not be completed</p>
          <p className="text-xs mt-0.5 opacity-90">{message}</p>
        </div>
      </div>
      {onDismiss && (
        <Button size="sm" variant="ghost" onClick={onDismiss}>
          Dismiss
        </Button>
      )}
    </div>
  )
}

export function HistoryTable({
  items,
  onDelete,
  onClearAll,
}: {
  items: FraudReport[]
  onDelete: (id: string) => void
  onClearAll?: () => void
}) {
  if (items.length === 0) {
    return (
      <Card className="p-8 text-center">
        <ShieldCheck className="h-10 w-10 text-emerald-500 mx-auto mb-3" />
        <p className="font-display font-semibold text-slate-900 dark:text-white">
          No scans recorded yet
        </p>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1 mb-4">
          Run a message, QR, URL, or conversation check to see your local history here.
        </p>
        <Link to="/scan/message">
          <Button size="sm">Run First Check</Button>
        </Link>
      </Card>
    )
  }

  return (
    <Card className="overflow-hidden">
      <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-800">
        <div>
          <h3 className="font-display font-bold text-base">Recent Local Scans</h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Stored only in your browser&apos;s localStorage
          </p>
        </div>
        {onClearAll && (
          <Button size="sm" variant="outline" onClick={onClearAll}>
            Clear History
          </Button>
        )}
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50 dark:bg-slate-900/70 text-xs uppercase text-slate-500 dark:text-slate-400">
            <tr>
              <th className="px-6 py-3 font-semibold">Type</th>
              <th className="px-6 py-3 font-semibold">Preview</th>
              <th className="px-6 py-3 font-semibold">Verdict</th>
              <th className="px-6 py-3 font-semibold">Score</th>
              <th className="px-6 py-3 font-semibold text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
            {items.map((item) => {
              const badgeVariant =
                item.riskLevel === 'HIGH_RISK'
                  ? ('danger' as const)
                  : item.riskLevel === 'MEDIUM_RISK' || item.riskLevel === 'CAUTION'
                    ? ('warning' as const)
                    : item.riskLevel === 'INSUFFICIENT_INFORMATION'
                      ? ('secondary' as const)
                      : ('default' as const)
              return (
                <tr key={item.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-900/40">
                  <td className="px-6 py-3.5 font-mono text-xs uppercase text-slate-600 dark:text-slate-300">
                    {item.scanType}
                  </td>
                  <td className="px-6 py-3.5 max-w-xs truncate text-slate-800 dark:text-slate-200">
                    {item.inputPreview}
                  </td>
                  <td className="px-6 py-3.5">
                    <Badge variant={badgeVariant}>
                      {item.riskLevel.replace('_', ' ')}
                    </Badge>
                  </td>
                  <td className="px-6 py-3.5 font-mono font-semibold">{item.riskScore}/100</td>
                  <td className="px-6 py-3.5 text-right">
                    <div className="inline-flex items-center gap-2">
                      <Link to={`/report/${item.id}`}>
                        <Button size="sm" variant="outline" className="h-8 gap-1">
                          View <ArrowRight className="h-3.5 w-3.5" />
                        </Button>
                      </Link>
                      <button
                        type="button"
                        aria-label="Delete scan from local history"
                        onClick={() => onDelete(item.id)}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:text-red-500 hover:bg-red-500/10 cursor-pointer"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </Card>
  )
}
