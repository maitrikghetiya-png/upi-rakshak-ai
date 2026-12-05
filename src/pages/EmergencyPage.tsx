import * as React from 'react'
import {
  AlertTriangle,
  Check,
  Copy,
  ExternalLink,
  Info,
  Lock,
  PhoneCall,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { AppShell } from '@/components/rakshak/AppShell'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'

export function EmergencyPage() {
  const [journey, setJourney] = React.useState('before_paying')
  const [amount, setAmount] = React.useState('')
  const [utrRef, setUtrRef] = React.useState('')
  const [upiHandle, setUpiHandle] = React.useState('')
  const [copiedNote, setCopiedNote] = React.useState(false)
  const [copiedRefusal, setCopiedRefusal] = React.useState(false)

  const safeRefusal =
    'I do not verify accounts, share OTPs/UPI PINs, or transfer money over calls, links, or QR codes. I am disconnecting now and contacting my bank directly.'

  const incidentNote = `PERSONAL CYBERCRIME REPORTING NOTE (For calling 1930 / Bank)
UTR / Transaction Reference: ${utrRef || '[Insert 12-digit UTR / Ref ID]'}
Suspected UPI ID / Phone / URL: ${upiHandle || '[Insert UPI ID / Phone / URL]'}
Amount Involved (INR): ${amount || '[Insert Amount]'}
Note: Prepared locally to assist when speaking with bank fraud desk or 1930.`

  const copyText = async (value: string, which: 'note' | 'refusal') => {
    try {
      await navigator.clipboard.writeText(value)
      if (which === 'note') {
        setCopiedNote(true)
        setTimeout(() => setCopiedNote(false), 2000)
      } else {
        setCopiedRefusal(true)
        setTimeout(() => setCopiedRefusal(false), 2000)
      }
    } catch {
      // clipboard blocked
    }
  }

  return (
    <AppShell>
      <div className="space-y-6 max-w-4xl">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <Badge variant="danger" className="mb-2">
              <ShieldAlert className="h-3.5 w-3.5" /> India Emergency Protection Center
            </Badge>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-950 dark:text-white">
              Emergency Protection Center
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
              Choose the situation that matches what is happening right now.
            </p>
          </div>
          <a href="tel:1930" className="shrink-0">
            <Button variant="destructive" size="lg" className="gap-2 w-full sm:w-auto">
              <PhoneCall className="h-4 w-4" /> Call 1930 Helpline
            </Button>
          </a>
        </div>

        {/* Honest Boundary Notice */}
        <div className="rounded-2xl border border-amber-500/40 bg-amber-500/10 p-4 flex items-start gap-3">
          <Info className="h-5 w-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
          <div className="text-xs sm:text-sm text-amber-900 dark:text-amber-100 leading-relaxed">
            <strong>Guidance Only — Not Automated Reporting:</strong> UPI Rakshak AI cannot reverse
            payments, freeze bank accounts, or file complaints on your behalf. Always contact your
            bank, dial <strong>1930</strong>, or submit directly on{' '}
            <strong>cybercrime.gov.in</strong>.
          </div>
        </div>

        {/* Two Journeys */}
        <Tabs value={journey} onValueChange={setJourney}>
          <TabsList className="w-full grid grid-cols-1 sm:grid-cols-2 h-auto">
            <TabsTrigger value="before_paying" className="justify-center py-3">
              1. I suspect a scam before paying
            </TabsTrigger>
            <TabsTrigger value="after_loss" className="justify-center py-3">
              2. I already lost money or shared info
            </TabsTrigger>
          </TabsList>

          {/* JOURNEY 1 */}
          <TabsContent value="before_paying" className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-3">
              <Card className="p-5 space-y-2 border-emerald-500/30">
                <span className="text-xs font-mono font-bold text-emerald-600 dark:text-emerald-400">
                  STEP 1 · PAUSE
                </span>
                <h2 className="font-display font-bold text-base">Hang Up &amp; Take 60 Seconds</h2>
                <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                  Scammers force urgency and secrecy so you cannot think. Disconnect the call or
                  stop replying immediately.
                </p>
              </Card>

              <Card className="p-5 space-y-2 border-emerald-500/30">
                <span className="text-xs font-mono font-bold text-emerald-600 dark:text-emerald-400">
                  STEP 2 · VERIFY
                </span>
                <h2 className="font-display font-bold text-base">Verify Independently</h2>
                <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                  Call your bank using the number printed on the back of your card, or call your
                  relative on their saved number—never a number given by the caller.
                </p>
              </Card>

              <Card className="p-5 space-y-2 border-emerald-500/30">
                <span className="text-xs font-mono font-bold text-emerald-600 dark:text-emerald-400">
                  STEP 3 · PROTECT
                </span>
                <h2 className="font-display font-bold text-base">Guard PIN, OTP &amp; Apps</h2>
                <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                  Never enter a UPI PIN to &ldquo;receive&rdquo; money, never share OTP/CVV, and
                  never install AnyDesk, TeamViewer, or QuickSupport.
                </p>
              </Card>
            </div>

            <Card className="p-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-display font-bold text-sm flex items-center gap-2">
                  <ShieldCheck className="h-4 w-4 text-emerald-500" />
                  Copyable Safe Refusal Script
                </h3>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => copyText(safeRefusal, 'refusal')}
                  className="gap-1.5"
                >
                  {copiedRefusal ? (
                    <Check className="h-3.5 w-3.5 text-emerald-500" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" />
                  )}
                  {copiedRefusal ? 'Copied' : 'Copy Script'}
                </Button>
              </div>
              <p className="text-xs sm:text-sm font-mono bg-slate-50 dark:bg-slate-950/70 border border-slate-200 dark:border-slate-800 rounded-xl p-3">
                &ldquo;{safeRefusal}&rdquo;
              </p>
              <div className="flex flex-wrap gap-2 pt-1">
                <Link to="/scan/message">
                  <Button size="sm">Scan Suspicious Message</Button>
                </Link>
                <Link to="/scan/qr">
                  <Button size="sm" variant="outline">
                    Inspect QR Code
                  </Button>
                </Link>
                <Link to="/scan/url">
                  <Button size="sm" variant="outline">
                    Check Web Link
                  </Button>
                </Link>
              </div>
            </Card>
          </TabsContent>

          {/* JOURNEY 2 */}
          <TabsContent value="after_loss" className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <Card className="p-5 space-y-2 border-red-500/30">
                <span className="text-xs font-mono font-bold text-red-500">
                  STEP 1 · CONTACT YOUR BANK
                </span>
                <h2 className="font-display font-bold text-base">
                  Alert Your Bank Fraud Desk Immediately
                </h2>
                <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                  Call your bank&apos;s official 24x7 customer care / fraud helpline (printed on your
                  debit card or inside your official banking app) to block UPI, netbanking, or
                  cards.
                </p>
              </Card>

              <Card className="p-5 space-y-2 border-red-500/30">
                <span className="text-xs font-mono font-bold text-red-500">
                  STEP 2 · OFFICIAL CYBERCRIME REPORTING
                </span>
                <h2 className="font-display font-bold text-base">
                  Dial 1930 &amp; Report on cybercrime.gov.in
                </h2>
                <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                  Call India&apos;s National Cybercrime Helpline <strong>1930</strong> immediately,
                  and file a formal complaint on the official Government of India portal.
                </p>
                <div className="flex flex-wrap gap-2 pt-1">
                  <a href="tel:1930">
                    <Button size="sm" variant="destructive" className="gap-1.5">
                      <PhoneCall className="h-3.5 w-3.5" /> Dial 1930
                    </Button>
                  </a>
                  <a
                    href="https://cybercrime.gov.in"
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 rounded-xl border border-slate-300 dark:border-slate-700 px-3 py-1.5 text-xs font-semibold hover:bg-slate-100 dark:hover:bg-slate-800"
                  >
                    cybercrime.gov.in <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                </div>
              </Card>

              <Card className="p-5 space-y-2">
                <span className="text-xs font-mono font-bold text-amber-500">
                  STEP 3 · PRESERVE EVIDENCE
                </span>
                <h2 className="font-display font-bold text-base flex items-center gap-2">
                  <AlertTriangle className="h-4 w-4 text-amber-500" />
                  Save All Proof (Do Not Delete Chats)
                </h2>
                <ul className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 space-y-1 list-disc list-inside">
                  <li>12-digit UTR / UPI Transaction Reference number</li>
                  <li>Bank debit SMS &amp; statement screenshot</li>
                  <li>WhatsApp/SMS chat screenshots, caller numbers &amp; URLs</li>
                </ul>
              </Card>

              <Card className="p-5 space-y-2">
                <span className="text-xs font-mono font-bold text-emerald-500">
                  STEP 4 · SECURE ACCOUNTS
                </span>
                <h2 className="font-display font-bold text-base flex items-center gap-2">
                  <Lock className="h-4 w-4 text-emerald-500" />
                  Lock Down Device &amp; Credentials
                </h2>
                <ul className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 space-y-1 list-disc list-inside">
                  <li>Uninstall AnyDesk, TeamViewer, or unknown APK apps</li>
                  <li>Change banking, UPI PIN, and email passwords from a clean device</li>
                  <li>Alert family members if your contacts were accessed</li>
                </ul>
              </Card>
            </div>

            <Card className="p-6 space-y-4">
              <div>
                <h3 className="font-display text-base font-bold">
                  Prepare Your Personal Reporting Note (Local Only)
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Organize key details before you call 1930 or submit on cybercrime.gov.in. Nothing
                  here is transmitted automatically.
                </p>
              </div>
              <div className="grid gap-3 sm:grid-cols-3">
                <Input
                  placeholder="12-digit UTR / Ref ID"
                  value={utrRef}
                  onChange={(e) => setUtrRef(e.target.value)}
                />
                <Input
                  placeholder="Scammer UPI ID / Phone / URL"
                  value={upiHandle}
                  onChange={(e) => setUpiHandle(e.target.value)}
                />
                <Input
                  placeholder="Amount lost (INR)"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                />
              </div>
              <pre className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 p-4 font-mono text-xs whitespace-pre-wrap">
                {incidentNote}
              </pre>
              <Button
                onClick={() => copyText(incidentNote, 'note')}
                variant="outline"
                className="gap-1.5"
              >
                {copiedNote ? (
                  <Check className="h-4 w-4 text-emerald-500" />
                ) : (
                  <Copy className="h-4 w-4" />
                )}
                {copiedNote ? 'Copied Note' : 'Copy Reporting Note'}
              </Button>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </AppShell>
  )
}
