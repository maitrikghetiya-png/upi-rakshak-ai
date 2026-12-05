import fs from 'node:fs'
import path from 'node:path'
import type { FraudReportResponse } from '../types.js'

const DATA_DIR = path.resolve(process.cwd(), 'data')
const STORE_FILE = path.join(DATA_DIR, 'reports.json')
const MAX_STORED_REPORTS = 200

function ensureStore(): FraudReportResponse[] {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true })
    }
    if (!fs.existsSync(STORE_FILE)) {
      fs.writeFileSync(STORE_FILE, '[]', 'utf8')
      return []
    }
    const raw = fs.readFileSync(STORE_FILE, 'utf8')
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? (parsed as FraudReportResponse[]) : []
  } catch {
    return []
  }
}

function persistStore(reports: FraudReportResponse[]): void {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true })
    }
    fs.writeFileSync(
      STORE_FILE,
      JSON.stringify(reports.slice(0, MAX_STORED_REPORTS), null, 2),
      'utf8',
    )
  } catch {
    // ignore disk write issues in read-only environments
  }
}

export function saveReport(report: FraudReportResponse): void {
  const reports = ensureStore()
  reports.unshift(report)
  persistStore(reports)
}

export function listReports(): FraudReportResponse[] {
  return ensureStore()
}

export function getReportById(id: string): FraudReportResponse | undefined {
  return ensureStore().find((r) => r.id === id)
}

export function deleteReportById(id: string): boolean {
  const reports = ensureStore()
  const filtered = reports.filter((r) => r.id !== id)
  if (filtered.length === reports.length) return false
  persistStore(filtered)
  return true
}

export function clearAllReports(): void {
  persistStore([])
}
