import type { RuleSignal } from '../types.js'
import { analyzeUrlRules } from './urlAnalyzer.js'

export interface QrAnalysisResult {
  qrParams: Record<string, string>
  signals: RuleSignal[]
}

export function analyzeQrPayload(rawPayload: string): QrAnalysisResult {
  const trimmed = rawPayload.trim()
  const signals: RuleSignal[] = []
  const qrParams: Record<string, string> = {}

  if (!trimmed.toLowerCase().startsWith('upi://pay')) {
    if (/^https?:\/\//i.test(trimmed)) {
      signals.push({
        signalKey: 'qr_points_to_web_url',
        title: 'QR Code Points to a Website Instead of UPI Payment',
        category: 'QR Redirect Risk',
        severity: 'medium',
        weight: 24,
        tactic: 'Redirect Trap',
        evidence: trimmed.slice(0, 140),
        explanation:
          'This QR opens a web URL instead of a standard UPI payment intent. Inspect the URL carefully before opening.',
      })
      return {
        qrParams: { rawUrl: trimmed },
        signals: [...signals, ...analyzeUrlRules(trimmed)],
      }
    }

    return {
      qrParams: { raw: trimmed },
      signals: [
        {
          signalKey: 'qr_non_standard_payload',
          title: 'Non-Standard QR Payload',
          category: 'QR Format',
          severity: 'medium',
          weight: 22,
          evidence: trimmed.slice(0, 120),
          explanation: 'Payload does not follow standard NPCI `upi://pay` URI syntax.',
        },
      ],
    }
  }

  const qIndex = trimmed.indexOf('?')
  const sp = new URLSearchParams(qIndex >= 0 ? trimmed.slice(qIndex + 1) : '')
  sp.forEach((value, key) => {
    qrParams[key] = value
  })

  if (!qrParams.pa) {
    signals.push({
      signalKey: 'qr_missing_payee',
      title: 'Missing Payee UPI Address (pa)',
      category: 'QR Integrity',
      severity: 'high',
      weight: 30,
      evidence: trimmed,
      explanation: 'Valid UPI QR codes must include a payee VPA (`pa`).',
    })
  }

  if (qrParams.am && Number(qrParams.am) > 0) {
    signals.push({
      signalKey: 'qr_prefilled_amount',
      title: `Pre-Filled Outgoing Payment Amount: ₹${qrParams.am}`,
      category: 'UPI Payment Flow',
      severity: 'medium',
      weight: 18,
      tactic: 'Pre-filled Amount Lock',
      evidence: `am=${qrParams.am}`,
      explanation: `Scanning this QR prepares an outgoing payment of ₹${qrParams.am}. Scanning a QR code can NEVER credit money to your account.`,
    })
  }

  if (qrParams.tn && /(refund|cashback|prize|lottery|kyc|claim|verify)/i.test(qrParams.tn)) {
    signals.push({
      signalKey: 'unverified_refund_bait',
      title: 'Deceptive Refund / Cashback Note in UPI QR',
      category: 'Refund / Reward Bait',
      severity: 'high',
      weight: 44,
      tactic: 'Refund QR Bait',
      evidence: `tn="${qrParams.tn}"`,
      explanation: `Transaction note "${qrParams.tn}" claims a refund or verification—a classic trap to make you authorize an outgoing transfer.`,
    })
  }

  if (qrParams.pa && /(official|support|helpdesk|kyc|refund|police|cbi|customs)/i.test(qrParams.pa)) {
    signals.push({
      signalKey: 'qr_impersonation_handle',
      title: `Suspicious Impersonation UPI Handle (${qrParams.pa})`,
      category: 'Handle Impersonation',
      severity: 'high',
      weight: 36,
      tactic: 'Impersonation Handle',
      evidence: `pa=${qrParams.pa}`,
      explanation:
        'Scammers register handles containing words like "support", "refund", or "kyc" to appear official.',
    })
  }

  return { qrParams, signals }
}
