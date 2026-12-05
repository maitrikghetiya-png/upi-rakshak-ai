import { z } from 'zod'

export type ScanType = 'message' | 'qr' | 'url' | 'conversation'
export type RiskLevel = 'LOW_RISK' | 'MEDIUM_RISK' | 'HIGH_RISK' | 'INSUFFICIENT_INFORMATION'
export type Severity = 'high' | 'medium' | 'low'

export const ContextualAnswersSchema = z
  .object({
    placedOrder: z.enum(['yes', 'no', 'unsure']).optional(),
    orderPaymentType: z.enum(['cod', 'prepaid', 'unsure']).optional(),
    paymentChannel: z.enum(['official_app', 'external_qr', 'unsure']).optional(),
    merchantScreen: z.enum(['verified_merchant', 'personal_or_unknown', 'not_checked']).optional(),
  })
  .optional()

export const AnalyzeRequestSchema = z.object({
  scanType: z.enum(['message', 'qr', 'url', 'conversation']),
  input: z
    .string()
    .trim()
    .min(1, 'Input content is required.')
    .max(8000, 'Input exceeds maximum allowed length of 8,000 characters.'),
  channel: z.enum(['sms', 'whatsapp', 'call', 'email', 'upi_app', 'other']).optional(),
  contextualAnswers: ContextualAnswersSchema,
})

export type AnalyzeRequest = z.infer<typeof AnalyzeRequestSchema>

export interface RuleSignal {
  /** Canonical key used to prevent duplicate signals from being counted repeatedly */
  signalKey: string
  title: string
  category: string
  severity: Severity
  weight: number
  evidence: string
  explanation: string
  tactic?: string
}

export interface ExtractedEntities {
  upiIds: string[]
  urls: string[]
  phones: string[]
  qrParams?: Record<string, string>
}

export const GeminiOutputSchema = z.object({
  context_summary: z.string().min(1),
  claimed_organisation: z.string(),
  claimed_delivery_event: z.string(),
  requested_financial_action: z.string(),
  payment_channel: z.string(),
  impersonation_indicators: z.array(z.string()),
  urgency_or_pressure: z.array(z.string()),
  missing_verification: z.array(z.string()),
  resembles_parcel_cod_scam: z.boolean(),
  identity_claims: z.array(z.string()),
  manipulation_techniques: z.array(z.string()),
  payment_instructions_detected: z.array(z.string()),
  suspicious_language_cues: z.array(z.string()),
  ai_findings: z.array(
    z.object({
      signal_key: z.string(),
      title: z.string(),
      severity: z.enum(['high', 'medium', 'low']),
      evidence: z.string(),
      explanation: z.string(),
    }),
  ),
  scam_type: z.string(),
  ai_risk_assessment: z.number().min(0).max(100),
  recommended_actions: z.array(z.string()).min(1),
  safe_reply_script: z.string(),
  confidence: z.enum(['high', 'medium', 'low']),
})

export type GeminiOutput = z.infer<typeof GeminiOutputSchema>

export interface FraudReportResponse {
  id: string
  created_at: string
  scan_type: ScanType
  input_preview?: string
  analysis_mode: 'gemini_and_rules' | 'server_rules_only'
  ai_unavailable_reason?: string
  requires_contextual_verification: boolean
  is_delivery_payment_context: boolean
  risk_score: number
  risk_level: RiskLevel
  scam_type: string
  verdict: string
  indicators: Array<{
    signal_key: string
    title: string
    category: string
    severity: Severity
    source: 'rule_engine' | 'gemini_ai' | 'corroborated'
    detail: string
  }>
  evidence: Array<{
    source: 'rule_engine' | 'gemini_ai'
    snippet: string
    finding: string
  }>
  explanation: string
  recommended_actions: string[]
  safe_reply_script: string
  confidence: 'high' | 'medium' | 'low'
  limitations: string[]
  extracted_entities: ExtractedEntities
  score_breakdown: {
    rule_score: number
    ai_contribution: number
    deduplicated_signals: number
    note: string
  }
  pattern_intelligence: {
    detected_stage_count: number
    total_stages: 7
    sequence_classification:
      | 'Multi-Stage Scam Sequence'
      | 'Partial Behavioral Signal (Do Not Over-Infer)'
      | 'No Behavioral Scam Sequence Detected'
    sequence_summary: string
    stages: Array<{
      sequence_position: number
      pattern_name:
        | 'Identity impersonation'
        | 'Trust building'
        | 'Fear creation'
        | 'Artificial urgency'
        | 'Isolation or secrecy'
        | 'Financial request'
        | 'Credential request'
      status: 'detected' | 'missing_evidence'
      supporting_evidence: string
      why_suspicious: string
      severity: Severity | 'none'
      safe_recommended_action: string
      appearance_index: number | null
    }>
  }
}
