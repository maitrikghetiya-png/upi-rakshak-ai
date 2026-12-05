import type {
  ExtractedEntities,
  FraudReportResponse,
  GeminiOutput,
  RiskLevel,
  RuleSignal,
  ScanType,
  Severity,
} from '../types.js'
import { analyzeWithGemini } from './geminiService.js'
import { analyzeMessageRules, extractEntitiesFromText } from './messageAnalyzer.js'
import { analyzeParcelDeliveryContext, type DeliveryContextAnswers } from './parcelAnalyzer.js'
import { analyzeScamPatternSequence } from './patternIntelligence.js'
import { analyzeQrPayload } from './qrAnalyzer.js'
import { buildFraudReport } from './reportService.js'
import { analyzeUrlRules, checkUrlReputationIfConfigured } from './urlAnalyzer.js'

const AI_SEVERITY_WEIGHT: Record<Severity, number> = {
  high: 24,
  medium: 14,
  low: 5,
}

function deduplicateRuleSignals(signals: RuleSignal[]): RuleSignal[] {
  const seen = new Map<string, RuleSignal>()
  for (const sig of signals) {
    const existing = seen.get(sig.signalKey)
    if (!existing || sig.weight > existing.weight) {
      seen.set(sig.signalKey, sig)
    }
  }
  return Array.from(seen.values())
}

export async function runFraudEngine(params: {
  scanType: ScanType
  input: string
  contextualAnswers?: DeliveryContextAnswers
}): Promise<FraudReportResponse> {
  const { scanType, input, contextualAnswers } = params
  const entities: ExtractedEntities = extractEntitiesFromText(input)
  const rawRuleSignals: RuleSignal[] = []
  let isDeliveryPaymentContext = false

  if (scanType === 'message' || scanType === 'conversation') {
    rawRuleSignals.push(...analyzeMessageRules(input, scanType === 'conversation'))
    const parcelRes = analyzeParcelDeliveryContext(input, contextualAnswers)
    isDeliveryPaymentContext = parcelRes.isDeliveryPaymentContext
    rawRuleSignals.push(...parcelRes.signals)
    for (const url of entities.urls) {
      rawRuleSignals.push(...analyzeUrlRules(url))
    }
  } else if (scanType === 'url') {
    rawRuleSignals.push(...analyzeUrlRules(input))
    const rep = await checkUrlReputationIfConfigured([input])
    rawRuleSignals.push(...rep.signals)
  } else if (scanType === 'qr') {
    const qrRes = analyzeQrPayload(input)
    entities.qrParams = qrRes.qrParams
    rawRuleSignals.push(...qrRes.signals)
  }

  const ruleSignals = deduplicateRuleSignals(rawRuleSignals)
  const ruleScore = Math.min(85, ruleSignals.reduce((sum, s) => sum + s.weight, 0))

  const geminiResult = await analyzeWithGemini({
    scanType,
    input,
    ruleSignals,
  })

  const aiData: GeminiOutput | null = geminiResult.available ? geminiResult.data : null
  const fallbackReason = geminiResult.available ? null : geminiResult.reason

  const ruleKeys = new Set(ruleSignals.map((r) => r.signalKey))
  const corroboratedKeys = new Set<string>()
  const novelAiFindings: GeminiOutput['ai_findings'] = []

  if (aiData) {
    for (const finding of aiData.ai_findings) {
      const normalizedKey = finding.signal_key.trim().toLowerCase()
      if (ruleKeys.has(normalizedKey.toLowerCase()) || ruleKeys.has(finding.signal_key)) {
        corroboratedKeys.add(finding.signal_key)
      } else {
        novelAiFindings.push(finding)
      }
    }
  }

  const novelAiWeight = novelAiFindings.reduce(
    (sum, f) => sum + AI_SEVERITY_WEIGHT[f.severity],
    0,
  )
  const aiBlend = aiData
    ? Math.min(35, Math.round(novelAiWeight * 0.65 + aiData.ai_risk_assessment * 0.22))
    : 0

  const isLegitimateVerifiedCod =
    isDeliveryPaymentContext &&
    contextualAnswers?.placedOrder === 'yes' &&
    contextualAnswers?.orderPaymentType === 'cod' &&
    contextualAnswers?.paymentChannel === 'official_app' &&
    contextualAnswers?.merchantScreen === 'verified_merchant' &&
    !ruleSignals.some((s) => s.severity === 'high')

  const hasCriticalRule = ruleSignals.some((s) => s.severity === 'high' && s.weight >= 38)
  const hasParcelQrRisk = ruleSignals.some((s) => s.signalKey === 'PARCEL_DELIVERY_UPI_PAYMENT_RISK')

  let finalScore: number
  if (isLegitimateVerifiedCod) {
    // Legitimate COD independently verified in official app
    finalScore = 18
  } else {
    const baseCombined = ruleScore + aiBlend
    const flooredScore = hasCriticalRule
      ? Math.max(78, baseCombined)
      : hasParcelQrRisk
        ? Math.max(48, baseCombined)
        : baseCombined
    finalScore = Math.max(
      ruleSignals.length === 0 && novelAiFindings.length === 0 ? 8 : 15,
      Math.min(98, flooredScore),
    )
  }

  let riskLevel: RiskLevel
  if (isLegitimateVerifiedCod) {
    riskLevel = 'LOW_RISK'
  } else if (finalScore >= 70) {
    riskLevel = 'HIGH_RISK'
  } else if (finalScore >= 35 || hasParcelQrRisk) {
    riskLevel = 'MEDIUM_RISK'
  } else if (
    isDeliveryPaymentContext &&
    !contextualAnswers?.placedOrder &&
    ruleSignals.length === 0
  ) {
    riskLevel = 'INSUFFICIENT_INFORMATION'
  } else {
    riskLevel = 'LOW_RISK'
  }

  const requiresContextualVerification =
    isDeliveryPaymentContext &&
    (!contextualAnswers?.placedOrder ||
      !contextualAnswers?.orderPaymentType ||
      !contextualAnswers?.paymentChannel ||
      !contextualAnswers?.merchantScreen)

  const patternIntelligence = analyzeScamPatternSequence(input)

  return buildFraudReport({
    scanType,
    inputPreview: input.length > 96 ? `${input.slice(0, 96)}…` : input,
    riskScore: finalScore,
    riskLevel,
    ruleSignals,
    corroboratedKeys,
    novelAiFindings,
    aiData,
    fallbackReason,
    entities,
    patternIntelligence,
    isDeliveryPaymentContext,
    requiresContextualVerification,
    scoreBreakdown: {
      rule_score: ruleScore,
      ai_contribution: aiBlend,
      deduplicated_signals: ruleSignals.length + novelAiFindings.length,
      note: 'Heuristic risk indicator (0-100) combining deduplicated deterministic rules and AI analysis. Not a calibrated probability of fraud.',
    },
  })
}
