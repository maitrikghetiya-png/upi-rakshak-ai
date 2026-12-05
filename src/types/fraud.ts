export type ScanType = 'message' | 'qr' | 'url' | 'conversation'

export type RiskLevel =
  | 'LOW_RISK'
  | 'MEDIUM_RISK'
  | 'CAUTION'
  | 'HIGH_RISK'
  | 'INSUFFICIENT_INFORMATION'

export type IndicatorSeverity = 'high' | 'medium' | 'low'

export interface DeliveryContextAnswers {
  placedOrder?: 'yes' | 'no' | 'unsure'
  orderPaymentType?: 'cod' | 'prepaid' | 'unsure'
  paymentChannel?: 'official_app' | 'external_qr' | 'unsure'
  merchantScreen?: 'verified_merchant' | 'personal_or_unknown' | 'not_checked'
}

export interface FraudIndicator {
  id: string
  title: string
  detail: string
  severity: IndicatorSeverity
  source: 'deterministic_rule' | 'pattern_heuristic'
  category: string
}

export interface TimelineStep {
  step: string
  status: 'completed' | 'warning' | 'not_run'
  detail: string
  durationMs: number
}

export interface RecommendationItem {
  title: string
  description: string
  priority: 'urgent' | 'important' | 'info'
}

export interface ExtractedEntities {
  upiIds: string[]
  urls: string[]
  phones: string[]
  qrParams?: Record<string, string>
}

export interface PatternStageResult {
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
  severity: IndicatorSeverity | 'none'
  safe_recommended_action: string
  appearance_index: number | null
}

export interface ScamPatternIntelligence {
  detected_stage_count: number
  total_stages: 7
  sequence_classification:
    | 'Multi-Stage Scam Sequence'
    | 'Partial Behavioral Signal (Do Not Over-Infer)'
    | 'No Behavioral Scam Sequence Detected'
  sequence_summary: string
  stages: PatternStageResult[]
}

export interface FraudReport {
  id: string
  createdAt: string
  scanType: ScanType
  inputPreview: string
  rawInput: string
  riskScore: number
  riskLevel: RiskLevel
  scamCategory: string
  verdictText?: string
  analysisMode:
    | 'gemini_and_rules'
    | 'server_rules_only'
    | 'client_rules_only'
    | 'rule_only_fallback'
    | 'client_heuristics_only'
  aiUnavailableReason?: string
  isDeliveryPaymentContext?: boolean
  requiresContextualVerification?: boolean
  contextualAnswers?: DeliveryContextAnswers
  plainEnglishSummary: string
  manipulationTactics: string[]
  indicators: FraudIndicator[]
  timeline: TimelineStep[]
  recommendations: RecommendationItem[]
  safeReplyScript: string
  extractedEntities: ExtractedEntities
  verificationLimitations: string[]
  patternIntelligence?: ScamPatternIntelligence
}

export interface ConversationTurn {
  speaker: 'caller_or_sender' | 'victim' | 'unknown'
  text: string
  riskFlag?: string
}
