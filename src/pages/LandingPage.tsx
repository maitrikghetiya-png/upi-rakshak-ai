import * as React from 'react'
import { motion } from 'framer-motion'
import {
  ArrowRight,
  CheckCircle2,
  Gamepad2,
  Link2,
  Lock,
  MessageSquareWarning,
  MessagesSquare,
  PhoneCall,
  QrCode,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
} from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import { Navigation } from '@/components/rakshak/Navigation'
import { ErrorAlertState } from '@/components/rakshak/ScannerFeedback'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { useRakshak } from '@/context/RakshakContext'
import { DEMO_SCENARIOS } from '@/lib/scenarios'

const SCANNER_MODULES = [
  {
    to: '/scan/message',
    icon: MessageSquareWarning,
    title: 'Message Scanner',
    description: 'Detect Digital Arrest, KYC threats, UPI PIN traps, and fake refund SMS/WhatsApp.',
    accent: 'text-emerald-500 bg-emerald-500/10 border-emerald-500/25',
  },
  {
    to: '/scan/qr',
    icon: QrCode,
    title: 'QR Code Inspector',
    description: 'Decode UPI QR screenshots locally and expose pre-filled amounts or refund baits.',
    accent: 'text-amber-500 bg-amber-500/10 border-amber-500/25',
  },
  {
    to: '/scan/url',
    icon: Link2,
    title: 'URL & Link Shield',
    description: 'Spot lookalike bank domains, raw IPs, punycode spoofing, and link shorteners.',
    accent: 'text-sky-500 bg-sky-500/10 border-sky-500/25',
  },
  {
    to: '/scan/conversation',
    icon: MessagesSquare,
    title: 'Conversation Analyzer',
    description: 'Paste multi-turn chats or call transcripts to catch secrecy & AnyDesk escalation.',
    accent: 'text-purple-500 bg-purple-500/10 border-purple-500/25',
  },
]

export function LandingPage() {
  const navigate = useNavigate()
  const { executeScan, isAnalyzing, analysisError, clearError } = useRakshak()
  const [quickInput, setQuickInput] = React.useState('')

  const handleQuickAnalyze = async (e: React.FormEvent) => {
    e.preventDefault()
    const trimmed = quickInput.trim()
    if (!trimmed) return
    const isUrl = /^https?:\/\//i.test(trimmed)
    const isQr = /^upi:\/\/pay/i.test(trimmed)
    const scanType = isQr ? 'qr' : isUrl ? 'url' : 'message'
    const report = await executeScan({ scanType, input: trimmed })
    navigate(`/report/${report.id}`)
  }

  const runDemoQuick = async (scenarioId: string) => {
    const scenario = DEMO_SCENARIOS.find((s) => s.id === scenarioId)
    if (!scenario) return
    const report = await executeScan({ scanType: scenario.scanType, input: scenario.payload })
    navigate(`/report/${report.id}`)
  }

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-[#060b16] text-slate-900 dark:text-slate-100">
      <Navigation showSidebarToggle={false} />

      <main className="flex-1">
        {/* Hero */}
        <section className="relative overflow-hidden border-b border-slate-200/80 dark:border-slate-800/80 bg-cyber-grid">
          <div className="pointer-events-none absolute inset-x-0 -top-40 h-96 bg-radial from-emerald-500/20 via-emerald-500/5 to-transparent blur-3xl" />
          <div className="mx-auto max-w-7xl px-4 sm:px-6 py-16 sm:py-24 relative">
            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35 }}
              className="mx-auto max-w-3xl text-center space-y-6"
            >
              <Badge className="px-3.5 py-1 text-xs">
                <Sparkles className="h-3.5 w-3.5" />
                Pre-Payment Fraud Shield for India
              </Badge>

              <h1 className="font-display text-4xl sm:text-6xl font-extrabold tracking-tight text-slate-950 dark:text-white leading-[1.08]">
                Check before you pay.
              </h1>

              <p className="text-base sm:text-lg text-slate-600 dark:text-slate-300 max-w-2xl mx-auto leading-relaxed">
                Scammers rush you with fake police calls, KYC deadlines, and refund QR codes.
                Pause for 10 seconds—inspect any suspicious message, QR code, or link before
                entering your UPI PIN.
              </p>

              {/* Interactive Quick Check Bar */}
              <form
                onSubmit={handleQuickAnalyze}
                className="mx-auto max-w-2xl rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0b1324] p-2 shadow-xl shadow-slate-950/5 dark:shadow-black/40"
              >
                <div className="flex flex-col sm:flex-row gap-2">
                  <Input
                    aria-label="Paste suspicious SMS, WhatsApp message, URL, or UPI QR link"
                    value={quickInput}
                    onChange={(e) => {
                      if (analysisError) clearError()
                      setQuickInput(e.target.value)
                    }}
                    placeholder="Paste suspicious SMS, WhatsApp text, URL, or upi://pay link…"
                    className="border-0 bg-transparent focus-visible:ring-0 h-12 text-sm sm:text-base"
                  />
                  <Button
                    type="submit"
                    size="lg"
                    disabled={isAnalyzing || !quickInput.trim()}
                    className="shrink-0 h-12 px-6"
                  >
                    {isAnalyzing ? 'Checking…' : 'Check Now'}
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                </div>
              </form>

              {analysisError && (
                <div className="mx-auto max-w-2xl text-left">
                  <ErrorAlertState message={analysisError} onDismiss={clearError} />
                </div>
              )}

              {/* Instant Demo Pills */}
              <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  Try a real scam example:
                </span>
                <button
                  type="button"
                  onClick={() => runDemoQuick('digital-arrest')}
                  className="rounded-full border border-red-500/30 bg-red-500/10 px-3 py-1 text-xs font-semibold text-red-700 dark:text-red-300 hover:bg-red-500/20 cursor-pointer transition-colors"
                >
                  Digital Arrest Threat
                </button>
                <button
                  type="button"
                  onClick={() => runDemoQuick('upi-pin-refund')}
                  className="rounded-full border border-amber-500/30 bg-amber-500/10 px-3 py-1 text-xs font-semibold text-amber-700 dark:text-amber-300 hover:bg-amber-500/20 cursor-pointer transition-colors"
                >
                  UPI PIN Refund Bait
                </button>
                <button
                  type="button"
                  onClick={() => runDemoQuick('kyc-phishing-url')}
                  className="rounded-full border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer transition-colors"
                >
                  Fake Bank KYC Link
                </button>
              </div>

              <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                <Link to="/dashboard">
                  <Button size="lg" variant="outline">
                    Open Security Dashboard
                  </Button>
                </Link>
                <Link to="/simulator">
                  <Button size="lg" variant="secondary" className="gap-2">
                    <Gamepad2 className="h-4 w-4 text-emerald-500" />
                    Practice in Scam Simulator
                  </Button>
                </Link>
              </div>
            </motion.div>
          </div>
        </section>

        {/* 4 Core Scanners */}
        <section className="mx-auto max-w-7xl px-4 sm:px-6 py-16">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
            <div>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-950 dark:text-white">
                Four Specialized Fraud Scanners
              </h2>
              <p className="text-sm sm:text-base text-slate-600 dark:text-slate-400 mt-1">
                Inspect every channel scammers use to hook victims before money moves.
              </p>
            </div>
            <Link to="/scan/message">
              <Button variant="link" className="px-0">
                Launch Scanner Suite <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
          </div>

          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {SCANNER_MODULES.map((mod) => {
              const Icon = mod.icon
              return (
                <Link key={mod.to} to={mod.to} className="group">
                  <Card className="h-full p-6 transition-all duration-200 hover:border-emerald-500/50 hover:-translate-y-0.5 hover:shadow-lg">
                    <div
                      className={`inline-flex h-11 w-11 items-center justify-center rounded-xl border ${mod.accent}`}
                    >
                      <Icon className="h-5 w-5" />
                    </div>
                    <h3 className="mt-4 font-display text-lg font-bold text-slate-950 dark:text-white group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors">
                      {mod.title}
                    </h3>
                    <p className="mt-2 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                      {mod.description}
                    </p>
                    <div className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                      Open tool <ArrowRight className="h-3.5 w-3.5" />
                    </div>
                  </Card>
                </Link>
              )
            })}
          </div>
        </section>

        {/* Why & Honesty Guarantees */}
        <section className="border-t border-slate-200/80 dark:border-slate-800/80 bg-white dark:bg-[#080f1e]">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 py-16 grid gap-8 lg:grid-cols-3">
            <div className="space-y-2">
              <ShieldAlert className="h-6 w-6 text-red-500" />
              <h3 className="font-display text-lg font-bold">Built for High-Panic Moments</h3>
              <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                Designed for elderly parents, students, and everyday UPI users—clear traffic-light
                verdicts and copyable refusal scripts instead of confusing security jargon.
              </p>
            </div>
            <div className="space-y-2">
              <CheckCircle2 className="h-6 w-6 text-emerald-500" />
              <h3 className="font-display text-lg font-bold">Honest Verification Boundaries</h3>
              <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                Every report transparently distinguishes between local deterministic rule matches and
                external bank/NPCI checks that were not performed—zero fake verification badges.
              </p>
            </div>
            <div className="space-y-2">
              <Lock className="h-6 w-6 text-amber-500" />
              <h3 className="font-display text-lg font-bold">Privacy-First Local Execution</h3>
              <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                QR image decoding and fraud rule checks run directly in your browser. Your scan
                history stays in localStorage and can be wiped with one click.
              </p>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#060b16] py-8">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500 dark:text-slate-400">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-emerald-500" />
            <span>UPI Rakshak AI — PromptWars Fraud Shield</span>
          </div>
          <div className="flex flex-wrap items-center gap-4">
            <Link to="/dashboard" className="hover:text-slate-900 dark:hover:text-white">
              Dashboard
            </Link>
            <Link to="/simulator" className="hover:text-slate-900 dark:hover:text-white">
              Scam Simulator
            </Link>
            <Link to="/emergency" className="hover:text-red-500 flex items-center gap-1">
              <PhoneCall className="h-3.5 w-3.5" /> Emergency 1930
            </Link>
            <Link to="/privacy" className="hover:text-slate-900 dark:hover:text-white">
              Privacy & About
            </Link>
          </div>
        </div>
      </footer>
    </div>
  )
}
