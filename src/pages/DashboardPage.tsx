import * as React from 'react'
import {
  Activity,
  ArrowRight,
  Link2,
  Loader2,
  MessageSquareWarning,
  MessagesSquare,
  PhoneCall,
  QrCode,
  RefreshCw,
  Search,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { AppShell } from '@/components/rakshak/AppShell'
import { RiskScoreGauge } from '@/components/rakshak/RiskScoreGauge'
import { ErrorAlertState, HistoryTable } from '@/components/rakshak/ScannerFeedback'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { useRakshak } from '@/context/RakshakContext'
import type { RiskLevel, ScanType } from '@/types/fraud'

export function DashboardPage() {
  const {
    history,
    activeReport,
    isLoadingHistory,
    historyError,
    dataSource,
    refreshHistory,
    deleteHistoryItem,
    clearHistory,
  } = useRakshak()

  const [searchQuery, setSearchQuery] = React.useState('')
  const [typeFilter, setTypeFilter] = React.useState<'all' | ScanType>('all')
  const [riskFilter, setRiskFilter] = React.useState<'all' | RiskLevel>('all')
  const [dateFilter, setDateFilter] = React.useState<'all' | 'today' | '7d' | '30d'>('all')

  const filteredHistory = React.useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    const now = Date.now()
    const startOfToday = new Date()
    startOfToday.setHours(0, 0, 0, 0)

    return history.filter((item) => {
      if (typeFilter !== 'all' && item.scanType !== typeFilter) return false
      if (riskFilter !== 'all') {
        if (riskFilter === 'MEDIUM_RISK') {
          if (item.riskLevel !== 'MEDIUM_RISK' && item.riskLevel !== 'CAUTION') return false
        } else if (item.riskLevel !== riskFilter) {
          return false
        }
      }

      if (dateFilter !== 'all') {
        const ts = new Date(item.createdAt).getTime()
        if (dateFilter === 'today' && ts < startOfToday.getTime()) return false
        if (dateFilter === '7d' && now - ts > 7 * 86400_000) return false
        if (dateFilter === '30d' && now - ts > 30 * 86400_000) return false
      }

      if (q) {
        const haystack = `${item.inputPreview} ${item.scamCategory} ${item.plainEnglishSummary}`.toLowerCase()
        if (!haystack.includes(q)) return false
      }

      return true
    })
  }, [history, searchQuery, typeFilter, riskFilter, dateFilter])

  const totalScans = filteredHistory.length
  const highRiskCount = filteredHistory.filter((h) => h.riskLevel === 'HIGH_RISK').length
  const cautionCount = filteredHistory.filter(
    (h) => h.riskLevel === 'MEDIUM_RISK' || h.riskLevel === 'CAUTION',
  ).length
  const lowRiskCount = filteredHistory.filter((h) => h.riskLevel === 'LOW_RISK').length
  const avgScore =
    totalScans > 0
      ? Math.round(filteredHistory.reduce((sum, item) => sum + item.riskScore, 0) / totalScans)
      : 0

  const chartData = [
    { name: 'Low Risk', count: lowRiskCount, color: '#10b981' },
    { name: 'Caution', count: cautionCount, color: '#f59e0b' },
    { name: 'High Risk', count: highRiskCount, color: '#ef4444' },
  ]

  return (
    <AppShell>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-950 dark:text-white">
                Security Dashboard
              </h1>
              <Badge variant={dataSource === 'backend' ? 'default' : 'secondary'}>
                {dataSource === 'backend' ? 'Live Backend Sync' : 'Local Browser Store'}
              </Badge>
            </div>
            <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
              Real metrics computed strictly from your saved fraud analysis reports.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => void refreshHistory()}
              disabled={isLoadingHistory}
              className="gap-1.5"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${isLoadingHistory ? 'animate-spin' : ''}`} />
              Refresh
            </Button>
            <Link to="/scan/message">
              <Button className="gap-2">
                New Fraud Check <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
            <Link to="/emergency">
              <Button variant="destructive" className="gap-2">
                <PhoneCall className="h-4 w-4" />
                1930 Help
              </Button>
            </Link>
          </div>
        </div>

        {historyError && <ErrorAlertState message={historyError} />}

        {/* Summary Cards */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Card className="p-5">
            <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              <span>Matching Scans</span>
              <Activity className="h-4 w-4 text-emerald-500" />
            </div>
            <p className="mt-2 font-display text-3xl font-extrabold">{totalScans}</p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Out of {history.length} total saved report(s)
            </p>
          </Card>

          <Card className="p-5">
            <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              <span>High-Risk Flagged</span>
              <ShieldAlert className="h-4 w-4 text-red-500" />
            </div>
            <p className="mt-2 font-display text-3xl font-extrabold text-red-600 dark:text-red-400">
              {highRiskCount}
            </p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Critical scam patterns detected
            </p>
          </Card>

          <Card className="p-5">
            <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              <span>Caution Alerts</span>
              <ShieldCheck className="h-4 w-4 text-amber-500" />
            </div>
            <p className="mt-2 font-display text-3xl font-extrabold text-amber-600 dark:text-amber-400">
              {cautionCount}
            </p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Needs independent verification
            </p>
          </Card>

          <Card className="p-5">
            <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              <span>Avg Risk Score</span>
              <ShieldCheck className="h-4 w-4 text-emerald-500" />
            </div>
            <p className="mt-2 font-display text-3xl font-extrabold">{avgScore}</p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Heuristic risk index (0–100)
            </p>
          </Card>
        </div>

        {/* Risk Distribution Chart + Latest Report */}
        <div className="grid gap-6 lg:grid-cols-3">
          <Card className="lg:col-span-2">
            <CardHeader>
              <CardTitle>Risk Distribution</CardTitle>
              <CardDescription>
                Breakdown of your saved reports by risk level (no simulated counts)
              </CardDescription>
            </CardHeader>
            <CardContent>
              {isLoadingHistory ? (
                <div className="h-56 flex items-center justify-center gap-2 text-sm text-slate-500">
                  <Loader2 className="h-5 w-5 animate-spin text-emerald-500" />
                  Loading saved reports…
                </div>
              ) : totalScans === 0 ? (
                <div className="h-56 flex flex-col items-center justify-center text-center text-sm text-slate-500 dark:text-slate-400">
                  <p>No matching reports to chart yet.</p>
                  <Link to="/scan/message" className="mt-3">
                    <Button size="sm" variant="outline">
                      Run a Scan
                    </Button>
                  </Link>
                </div>
              ) : (
                <div className="h-56 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={chartData} margin={{ top: 10, right: 12, left: -16, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.2)" />
                      <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                      <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                      <Tooltip
                        contentStyle={{
                          borderRadius: '12px',
                          border: '1px solid rgba(148,163,184,0.3)',
                          backgroundColor: '#0b1324',
                          color: '#f8fafc',
                        }}
                      />
                      <Bar dataKey="count" radius={[8, 8, 0, 0]}>
                        {chartData.map((entry) => (
                          <Cell key={entry.name} fill={entry.color} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </CardContent>
          </Card>

          <Card className="flex flex-col justify-between">
            <CardHeader>
              <CardTitle>Latest Report</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {activeReport ? (
                <>
                  <RiskScoreGauge
                    score={activeReport.riskScore}
                    riskLevel={activeReport.riskLevel}
                    scamCategory={activeReport.scamCategory}
                    compact
                  />
                  <p className="text-xs text-slate-600 dark:text-slate-400 line-clamp-3">
                    {activeReport.plainEnglishSummary}
                  </p>
                  <Link to={`/report/${activeReport.id}`} className="block">
                    <Button variant="outline" size="sm" className="w-full gap-1.5">
                      Open Full Report <ArrowRight className="h-3.5 w-3.5" />
                    </Button>
                  </Link>
                </>
              ) : (
                <div className="text-sm text-slate-500 dark:text-slate-400 space-y-3">
                  <p>No active report yet. Run any scanner or try the Scam Simulator.</p>
                  <div className="grid grid-cols-2 gap-2">
                    <Link to="/scan/message">
                      <Button variant="outline" size="sm" className="w-full gap-1">
                        <MessageSquareWarning className="h-3.5 w-3.5" /> Message
                      </Button>
                    </Link>
                    <Link to="/scan/qr">
                      <Button variant="outline" size="sm" className="w-full gap-1">
                        <QrCode className="h-3.5 w-3.5" /> QR
                      </Button>
                    </Link>
                    <Link to="/scan/url">
                      <Button variant="outline" size="sm" className="w-full gap-1">
                        <Link2 className="h-3.5 w-3.5" /> URL
                      </Button>
                    </Link>
                    <Link to="/scan/conversation">
                      <Button variant="outline" size="sm" className="w-full gap-1">
                        <MessagesSquare className="h-3.5 w-3.5" /> Chat
                      </Button>
                    </Link>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Search & Filters */}
        <Card className="p-4">
          <div className="grid gap-3 md:grid-cols-4">
            <div className="relative">
              <Search className="h-4 w-4 text-slate-400 absolute left-3 top-3.5" />
              <Input
                aria-label="Search saved reports"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search keyword or category…"
                className="pl-9"
              />
            </div>

            <select
              aria-label="Filter by report type"
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value as 'all' | ScanType)}
              className="h-11 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950/70 px-3 text-sm"
            >
              <option value="all">All Types</option>
              <option value="message">Message / OCR</option>
              <option value="qr">QR Code</option>
              <option value="url">URL</option>
              <option value="conversation">Conversation</option>
            </select>

            <select
              aria-label="Filter by risk level"
              value={riskFilter}
              onChange={(e) => setRiskFilter(e.target.value as 'all' | RiskLevel)}
              className="h-11 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950/70 px-3 text-sm"
            >
              <option value="all">All Risk Levels</option>
              <option value="HIGH_RISK">High Risk</option>
              <option value="MEDIUM_RISK">Medium Risk</option>
              <option value="LOW_RISK">Low Risk</option>
              <option value="INSUFFICIENT_INFORMATION">Insufficient Info</option>
            </select>

            <select
              aria-label="Filter by date range"
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value as 'all' | 'today' | '7d' | '30d')}
              className="h-11 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950/70 px-3 text-sm"
            >
              <option value="all">All Time</option>
              <option value="today">Today</option>
              <option value="7d">Last 7 Days</option>
              <option value="30d">Last 30 Days</option>
            </select>
          </div>
        </Card>

        {/* Recent Analysis Table */}
        <HistoryTable
          items={filteredHistory}
          onDelete={(id) => void deleteHistoryItem(id)}
          onClearAll={history.length > 0 ? () => void clearHistory() : undefined}
        />
      </div>
    </AppShell>
  )
}
