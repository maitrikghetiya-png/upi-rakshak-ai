import * as React from 'react'
import { CheckCircle2, Lock, ShieldCheck, Trash2 } from 'lucide-react'
import { AppShell } from '@/components/rakshak/AppShell'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { useRakshak } from '@/context/RakshakContext'

export function PrivacyAboutPage() {
  const { history, clearHistory } = useRakshak()
  const [wiped, setWiped] = React.useState(false)

  const handleWipe = () => {
    clearHistory()
    setWiped(true)
    setTimeout(() => setWiped(false), 2500)
  }

  return (
    <AppShell>
      <div className="space-y-6 max-w-4xl">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold">Privacy & About</h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            Transparent architecture, data handling, and honest verification boundaries.
          </p>
        </div>

        <div className="grid gap-5 sm:grid-cols-2">
          <Card className="p-6 space-y-3">
            <div className="flex items-center gap-2 font-display font-bold text-base">
              <Lock className="h-5 w-5 text-emerald-500" />
              Local-First Privacy
            </div>
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              QR image decoding (<code className="font-mono text-xs">jsQR</code>), PII masking,
              and deterministic scam rule checks run directly inside your browser. Scan history is
              stored only in your device&apos;s <code className="font-mono text-xs">localStorage</code>.
            </p>
          </Card>

          <Card className="p-6 space-y-3">
            <div className="flex items-center gap-2 font-display font-bold text-base">
              <ShieldCheck className="h-5 w-5 text-amber-500" />
              No Fake External Verification
            </div>
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              UPI Rakshak AI never claims to have verified a bank account, NPCI handle, or police
              badge against live external databases when no external API is connected.
            </p>
          </Card>
        </div>

        <Card className="p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="font-display font-bold text-base">Manage Local Browser Data</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Currently storing {history.length} scan record(s) in localStorage.
            </p>
          </div>
          <Button variant="destructive" onClick={handleWipe} className="gap-2">
            {wiped ? <CheckCircle2 className="h-4 w-4" /> : <Trash2 className="h-4 w-4" />}
            {wiped ? 'Local History Cleared' : 'Delete All Local History'}
          </Button>
        </Card>
      </div>
    </AppShell>
  )
}
