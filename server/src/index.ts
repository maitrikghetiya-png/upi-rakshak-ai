import 'dotenv/config'
import cors from 'cors'
import express from 'express'
import rateLimit from 'express-rate-limit'
import helmet from 'helmet'
import { runFraudEngine } from './services/fraudEngine.js'
import {
  clearAllReports,
  deleteReportById,
  getReportById,
  listReports,
  saveReport,
} from './services/reportStore.js'
import { AnalyzeRequestSchema, type ScanType } from './types.js'

const app = express()
const port = Number(process.env.PORT || 8787)
const corsOrigin = process.env.CORS_ORIGIN || 'http://localhost:5173'

app.use(helmet())
app.use(
  cors({
    origin: corsOrigin.split(',').map((o) => o.trim()),
    methods: ['GET', 'POST', 'DELETE'],
  }),
)
app.use(express.json({ limit: '100kb' }))

const analyzeLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    error: 'Too many analysis requests. Please wait a minute and try again.',
  },
})

app.get('/api/health', (_req, res) => {
  res.json({
    status: 'ok',
    service: 'upi-rakshak-ai-server',
    geminiConfigured: Boolean(process.env.GEMINI_API_KEY?.trim()),
    geminiModel: process.env.GEMINI_MODEL?.trim() || 'gemini-3.5-flash-lite',
    safeBrowsingConfigured: Boolean(process.env.GOOGLE_SAFE_BROWSING_API_KEY?.trim()),
    timestamp: new Date().toISOString(),
  })
})

async function handleAnalyze(
  scanTypeOverride: ScanType | null,
  req: express.Request,
  res: express.Response,
) {
  const parsed = AnalyzeRequestSchema.safeParse(
    scanTypeOverride ? { ...req.body, scanType: scanTypeOverride } : req.body,
  )

  if (!parsed.success) {
    res.status(400).json({
      error: 'Invalid request payload',
      details: parsed.error.issues.map((i) => ({
        path: i.path.join('.'),
        message: i.message,
      })),
    })
    return
  }

  try {
    const report = await runFraudEngine({
      scanType: parsed.data.scanType,
      input: parsed.data.input,
      contextualAnswers: parsed.data.contextualAnswers,
    })
    saveReport(report)
    res.json(report)
  } catch (err) {
    console.error('Fraud engine failure:', err)
    res.status(500).json({
      error: 'Internal fraud engine error. Please try again.',
    })
  }
}

app.post('/api/analyze', analyzeLimiter, (req, res) => handleAnalyze(null, req, res))
app.post('/api/analyze/message', analyzeLimiter, (req, res) => handleAnalyze('message', req, res))
app.post('/api/analyze/url', analyzeLimiter, (req, res) => handleAnalyze('url', req, res))
app.post('/api/analyze/qr', analyzeLimiter, (req, res) => handleAnalyze('qr', req, res))
app.post('/api/analyze/conversation', analyzeLimiter, (req, res) =>
  handleAnalyze('conversation', req, res),
)

app.get('/api/reports', (_req, res) => {
  const reports = listReports()
  const total = reports.length
  const highRisk = reports.filter((r) => r.risk_level === 'HIGH_RISK').length
  const caution = reports.filter((r) => r.risk_level === 'MEDIUM_RISK').length
  const lowRisk = reports.filter((r) => r.risk_level === 'LOW_RISK').length
  const averageScore =
    total > 0 ? Math.round(reports.reduce((sum, r) => sum + r.risk_score, 0) / total) : 0

  res.json({
    reports,
    summary: {
      total,
      highRisk,
      caution,
      lowRisk,
      averageScore,
    },
  })
})

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

app.get('/api/reports/:id', (req, res) => {
  if (!UUID_REGEX.test(req.params.id)) {
    res.status(400).json({ error: 'Invalid report ID format.' })
    return
  }
  const report = getReportById(req.params.id)
  if (!report) {
    res.status(404).json({ error: 'Report not found.' })
    return
  }
  res.json(report)
})

app.delete('/api/reports/:id', (req, res) => {
  if (!UUID_REGEX.test(req.params.id)) {
    res.status(400).json({ error: 'Invalid report ID format.' })
    return
  }
  const deleted = deleteReportById(req.params.id)
  if (!deleted) {
    res.status(404).json({ error: 'Report not found.' })
    return
  }
  res.json({ deleted: true, id: req.params.id })
})

app.delete('/api/reports', (_req, res) => {
  clearAllReports()
  res.json({ cleared: true })
})

app.listen(port, () => {
  console.log(
    `UPI Rakshak AI server listening on http://localhost:${port} (Gemini configured: ${Boolean(
      process.env.GEMINI_API_KEY?.trim(),
    )})`,
  )
})
