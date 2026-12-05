import * as React from 'react'
import {
  mapBackendReportToFraudReport,
  runFraudAnalysis,
  type BackendReportResponse,
} from '@/lib/analyzer'
import type { DeliveryContextAnswers, FraudReport, ScanType } from '@/types/fraud'

const HISTORY_STORAGE_KEY = 'upi_rakshak_history_v1'
const THEME_STORAGE_KEY = 'upi_rakshak_theme_v1'

const API_BASE =
  (import.meta.env.VITE_API_BASE_URL as string | undefined)?.trim() || 'http://localhost:8787'

interface RakshakContextValue {
  theme: 'dark' | 'light'
  toggleTheme: () => void
  history: FraudReport[]
  activeReport: FraudReport | null
  setActiveReport: (report: FraudReport | null) => void
  getReportById: (id: string) => FraudReport | undefined
  fetchReportById: (id: string) => Promise<FraudReport | null>
  isAnalyzing: boolean
  analysisError: string | null
  clearError: () => void
  isLoadingHistory: boolean
  historyError: string | null
  dataSource: 'backend' | 'local_fallback'
  refreshHistory: () => Promise<void>
  executeScan: (params: {
    scanType: ScanType
    input: string
    qrParamsOverride?: Record<string, string>
    contextualAnswers?: DeliveryContextAnswers
  }) => Promise<FraudReport>
  clearHistory: () => Promise<void>
  deleteHistoryItem: (id: string) => Promise<void>
}

const RakshakContext = React.createContext<RakshakContextValue | null>(null)

export function RakshakProvider({ children }: { children: React.ReactNode }) {
  const [theme, setTheme] = React.useState<'dark' | 'light'>(() => {
    try {
      const saved = localStorage.getItem(THEME_STORAGE_KEY)
      return saved === 'light' ? 'light' : 'dark'
    } catch {
      return 'dark'
    }
  })

  const [history, setHistory] = React.useState<FraudReport[]>(() => {
    try {
      const raw = localStorage.getItem(HISTORY_STORAGE_KEY)
      return raw ? (JSON.parse(raw) as FraudReport[]) : []
    } catch {
      return []
    }
  })

  const [activeReport, setActiveReport] = React.useState<FraudReport | null>(() => {
    return history[0] ?? null
  })
  const [isAnalyzing, setIsAnalyzing] = React.useState(false)
  const [analysisError, setAnalysisError] = React.useState<string | null>(null)
  const [isLoadingHistory, setIsLoadingHistory] = React.useState(false)
  const [historyError, setHistoryError] = React.useState<string | null>(null)
  const [dataSource, setDataSource] = React.useState<'backend' | 'local_fallback'>('local_fallback')

  const refreshHistory = React.useCallback(async () => {
    setIsLoadingHistory(true)
    setHistoryError(null)
    try {
      const controller = new AbortController()
      const timer = setTimeout(() => controller.abort(), 4000)
      const res = await fetch(`${API_BASE}/api/reports`, { signal: controller.signal })
      clearTimeout(timer)
      if (!res.ok) {
        throw new Error(`Backend returned HTTP ${res.status}`)
      }
      const payload = (await res.json()) as { reports: BackendReportResponse[] }
      const mapped = payload.reports.map((r) => mapBackendReportToFraudReport(r))
      setHistory(mapped)
      setDataSource('backend')
      setActiveReport((prev) => prev ?? mapped[0] ?? null)
    } catch {
      setDataSource('local_fallback')
      // Keep localStorage history intact without throwing an intrusive error unless explicitly needed
    } finally {
      setIsLoadingHistory(false)
    }
  }, [])

  React.useEffect(() => {
    void refreshHistory()
  }, [refreshHistory])

  React.useEffect(() => {
    const root = document.documentElement
    if (theme === 'dark') {
      root.classList.add('dark')
    } else {
      root.classList.remove('dark')
    }
    try {
      localStorage.setItem(THEME_STORAGE_KEY, theme)
    } catch {
      // ignore storage quota errors
    }
  }, [theme])

  React.useEffect(() => {
    try {
      localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(history.slice(0, 50)))
    } catch {
      // ignore storage quota errors
    }
  }, [history])

  const toggleTheme = React.useCallback(() => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))
  }, [])

  const clearError = React.useCallback(() => setAnalysisError(null), [])

  const executeScan = React.useCallback(
    async (params: {
      scanType: ScanType
      input: string
      qrParamsOverride?: Record<string, string>
      contextualAnswers?: DeliveryContextAnswers
    }) => {
      setIsAnalyzing(true)
      setAnalysisError(null)
      try {
        const report = await runFraudAnalysis(params)
        setActiveReport(report)
        setHistory((prev) => [report, ...prev.filter((p) => p.id !== report.id)].slice(0, 50))
        return report
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Unable to complete analysis.'
        setAnalysisError(msg)
        throw err
      } finally {
        setIsAnalyzing(false)
      }
    },
    [],
  )

  const getReportById = React.useCallback(
    (id: string) => history.find((item) => item.id === id),
    [history],
  )

  const fetchReportById = React.useCallback(
    async (id: string): Promise<FraudReport | null> => {
      const local = history.find((item) => item.id === id)
      if (local) return local
      try {
        const res = await fetch(`${API_BASE}/api/reports/${encodeURIComponent(id)}`)
        if (!res.ok) return null
        const data = (await res.json()) as BackendReportResponse
        return mapBackendReportToFraudReport(data)
      } catch {
        return null
      }
    },
    [history],
  )

  const clearHistory = React.useCallback(async () => {
    try {
      await fetch(`${API_BASE}/api/reports`, { method: 'DELETE' })
    } catch {
      // backend offline
    }
    setHistory([])
    setActiveReport(null)
  }, [])

  const deleteHistoryItem = React.useCallback(async (id: string) => {
    try {
      await fetch(`${API_BASE}/api/reports/${encodeURIComponent(id)}`, {
        method: 'DELETE',
      })
    } catch {
      // backend offline
    }
    setHistory((prev) => prev.filter((item) => item.id !== id))
    setActiveReport((prev) => (prev?.id === id ? null : prev))
  }, [])

  return (
    <RakshakContext.Provider
      value={{
        theme,
        toggleTheme,
        history,
        activeReport,
        setActiveReport,
        getReportById,
        fetchReportById,
        isAnalyzing,
        analysisError,
        clearError,
        isLoadingHistory,
        historyError,
        dataSource,
        refreshHistory,
        executeScan,
        clearHistory,
        deleteHistoryItem,
      }}
    >
      {children}
    </RakshakContext.Provider>
  )
}

export function useRakshak() {
  const ctx = React.useContext(RakshakContext)
  if (!ctx) {
    throw new Error('useRakshak must be used inside RakshakProvider')
  }
  return ctx
}
