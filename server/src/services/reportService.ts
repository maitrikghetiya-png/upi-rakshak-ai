import crypto from 'node:crypto'
import type {
  ExtractedEntities,
  FraudReportResponse,
  GeminiOutput,
  RiskLevel,
  RuleSignal,
  ScanType,
} from '../types.js'

function defaultActionsForLevel(riskLevel: RiskLevel, isDeliveryPaymentContext: boolean): string[] {
  if (riskLevel === 'HIGH_RISK') {
    return [
      'STOP immediately — do not transfer money, scan any QR code, or enter your UPI PIN.',
      'Do not share OTPs, CVV, or install screen-sharing apps (AnyDesk, TeamViewer, QuickSupport).',
      'Verify independently inside the official shopping/bank app or by calling a known official number.',
      'If money or credentials were shared, dial 1930 (National Cybercrime Helpline) or report at cybercrime.gov.in.',
    ]
  }
  if (riskLevel === 'MEDIUM_RISK' || riskLevel === 'INSUFFICIENT_INFORMATION') {
    if (isDeliveryPaymentContext) {
      return [
        'Open your official shopping app (e.g., Meesho/Amazon/Flipkart) directly to verify if this AWB/order exists and whether it is unpaid Cash on Delivery.',
        'Do NOT pay by scanning a random rider QR code if the order is already prepaid or you did not place it.',
        'Check that the UPI payment screen shows the expected authorised merchant name before entering your PIN.',
      ]
    }
    return [
      'Pause and verify the sender through an official app or saved phone number before acting.',
      'Do not tap unverified links or approve unexpected UPI collect requests.',
    ]
  }
  return [
    'No significant scam indicators were detected, though this is not proof of safety—confirm the payee name and amount before entering your UPI PIN.',
  ]
}

export function buildFraudReport(params: {
  scanType: ScanType
  inputPreview?: string
  riskScore: number
  riskLevel: RiskLevel
  ruleSignals: RuleSignal[]
  corroboratedKeys: Set<string>
  novelAiFindings: GeminiOutput['ai_findings']
  aiData: GeminiOutput | null
  fallbackReason: string | null
  entities: ExtractedEntities
  patternIntelligence: FraudReportResponse['pattern_intelligence']
  isDeliveryPaymentContext: boolean
  requiresContextualVerification: boolean
  scoreBreakdown: FraudReportResponse['score_breakdown']
}): FraudReportResponse {
  const {
    scanType,
    inputPreview,
    riskScore,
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
    scoreBreakdown,
  } = params

  const indicators: FraudReportResponse['indicators'] = [
    ...ruleSignals.map((r) => ({
      signal_key: r.signalKey,
      title: r.title,
      category: r.category,
      severity: r.severity,
      source: (corroboratedKeys.has(r.signalKey) ? 'corroborated' : 'rule_engine') as
        | 'corroborated'
        | 'rule_engine',
      detail: r.explanation,
    })),
    ...novelAiFindings.map((f) => ({
      signal_key: f.signal_key,
      title: f.title,
      category: 'AI Context Analysis',
      severity: f.severity,
      source: 'gemini_ai' as const,
      detail: f.explanation,
    })),
  ]

  const evidence: FraudReportResponse['evidence'] = [
    ...ruleSignals.map((r) => ({
      source: 'rule_engine' as const,
      snippet: r.evidence,
      finding: r.title,
    })),
    ...novelAiFindings.map((f) => ({
      source: 'gemini_ai' as const,
      snippet: f.evidence,
      finding: f.title,
    })),
  ]

  const scamType =
    aiData?.scam_type ||
    ruleSignals[0]?.category ||
    (riskLevel === 'LOW_RISK'
      ? 'No Significant Indicators Detected'
      : 'Concerning Pattern Requiring Verification')

  const verdict =
    riskLevel === 'HIGH_RISK'
      ? 'HIGH RISK — Strong evidence of a suspicious payment or impersonation pattern.'
      : riskLevel === 'MEDIUM_RISK'
        ? 'MEDIUM RISK — Concerning pattern requiring independent verification.'
        : riskLevel === 'INSUFFICIENT_INFORMATION'
          ? 'INSUFFICIENT INFORMATION — Important context is missing.'
          : 'LOW RISK — No significant indicators detected; not proof of safety.'

  const explanation =
    aiData?.context_summary ??
    (riskLevel === 'HIGH_RISK'
      ? `Detected ${ruleSignals.length} high-risk indicator(s) (${scamType}). Do not proceed with payment or credential sharing.`
      : riskLevel === 'MEDIUM_RISK'
        ? `Detected a concerning pattern (${scamType}) requiring independent verification before paying.`
        : riskLevel === 'INSUFFICIENT_INFORMATION'
          ? 'Important context is missing—answer the verification questions below before deciding.'
          : 'No significant threat indicators matched, though local rules cannot prove a message is safe.')

  const limitations: string[] = [
    'This system does NOT verify phone numbers, UPI IDs, AWB tracking numbers, or bank accounts against live NPCI, courier, or bank databases.',
    'The risk score (0–100) is a heuristic risk indicator, not a calibrated probability of fraud.',
  ]

  if (!aiData) {
    limitations.unshift(
      `Server Rules Only (AI Unavailable): Gemini AI analysis did not run (${fallbackReason ?? 'unavailable'}).`,
    )
  }

  return {
    id: crypto.randomUUID(),
    created_at: new Date().toISOString(),
    scan_type: scanType,
    input_preview: inputPreview,
    analysis_mode: aiData ? 'gemini_and_rules' : 'server_rules_only',
    ai_unavailable_reason: aiData ? undefined : (fallbackReason ?? 'AI unavailable'),
    requires_contextual_verification: requiresContextualVerification,
    is_delivery_payment_context: isDeliveryPaymentContext,
    risk_score: riskScore,
    risk_level: riskLevel,
    scam_type: scamType,
    verdict,
    indicators,
    evidence,
    explanation,
    recommended_actions:
      aiData?.recommended_actions && aiData.recommended_actions.length > 0
        ? aiData.recommended_actions
        : defaultActionsForLevel(riskLevel, isDeliveryPaymentContext),
    safe_reply_script:
      aiData?.safe_reply_script ||
      'I will verify this order and payment amount directly inside the official shopping app before paying.',
    confidence: aiData
      ? aiData.confidence
      : ruleSignals.some((r) => r.severity === 'high')
        ? 'high'
        : 'medium',
    limitations,
    extracted_entities: entities,
    score_breakdown: scoreBreakdown,
    pattern_intelligence: patternIntelligence,
  }
}
