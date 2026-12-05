import jsQR from 'jsqr'
import { validateImageFile } from '@/lib/fileValidation'
import { analyzeParcelDeliveryLocal, type DeliveryContextAnswers } from '@/lib/parcelAnalyzer'
import { analyzeScamPatternSequenceLocal } from '@/lib/patternIntelligence'
import type {
  ExtractedEntities,
  FraudIndicator,
  FraudReport,
  RecommendationItem,
  RiskLevel,
  ScamPatternIntelligence,
  ScanType,
  TimelineStep,
} from '@/types/fraud'

const UPI_REGEX = /\b[a-zA-Z0-9._-]{2,}@[a-zA-Z0-9]{2,}\b/g
const URL_REGEX = /https?:\/\/[^\s<>"{}|\\^`[\]]+/gi
const PHONE_REGEX = /(?:\+91[\s-]?)?[6-9]\d{9}\b/g

const SHORTENER_HOSTS = new Set([
  'bit.ly',
  'tinyurl.com',
  't.co',
  'goo.gl',
  'ow.ly',
  'is.gd',
  'rb.gy',
  'cutt.ly',
  'shorturl.at',
])

const SUSPICIOUS_TLDS = new Set([
  '.xyz',
  '.top',
  '.tk',
  '.ml',
  '.ga',
  '.cf',
  '.gq',
  '.click',
  '.loan',
  '.work',
  '.buzz',
])

const BRAND_KEYWORDS = [
  'sbi',
  'hdfc',
  'icici',
  'axis',
  'kotak',
  'paytm',
  'phonepe',
  'gpay',
  'npci',
  'bhim',
  'kyc',
  'rbi',
  'trai',
  'epfo',
  'aadhaar',
  'indiapost',
  'fedex',
  'bluedart',
]

interface RuleDef {
  id: string
  title: string
  category: string
  severity: 'high' | 'medium' | 'low'
  weight: number
  tactic?: string
  pattern: RegExp
  detail: string
}

const MESSAGE_RULES: RuleDef[] = [
  {
    id: 'upi-pin-to-receive',
    title: 'UPI PIN requested to receive money',
    category: 'UPI Payment Trap',
    severity: 'high',
    weight: 48,
    tactic: 'Technical Deception',
    pattern:
      /(enter|type|share|put).{0,30}(upi\s*pin|mpin|pin).{0,30}(receive|credit|claim|refund|cashback|prize|win)/i,
    detail:
      'You NEVER need to enter your UPI PIN to receive money. A UPI PIN is only required to authorize money leaving your account.',
  },
  {
    id: 'remote-access-app',
    title: 'Remote screen-sharing app demanded',
    category: 'Device Takeover',
    severity: 'high',
    weight: 45,
    tactic: 'Device Control',
    pattern: /\b(anydesk|teamviewer|quicksupport|rustdesk|airdroid|screen\s*shar(e|ing))\b/i,
    detail:
      'Scammers use remote-access apps to watch your screen, read OTPs, and drain bank accounts.',
  },
  {
    id: 'digital-arrest-coercion',
    title: 'Digital Arrest / Law-enforcement impersonation',
    category: 'Digital Arrest',
    severity: 'high',
    weight: 48,
    tactic: 'Fear & Authority Impersonation',
    pattern:
      /\b(digital\s*arrest|arrest\s*warrant|cbi|ncb|enforcement\s*directorate|cyber\s*crime\s*cell|mumbai\s*police|delhi\s*police|trai|customs\s*seized|money\s*laundering|narcotics|drugs\s*parcel)\b/i,
    detail:
      'Indian law enforcement never conducts "digital arrests", demands video-call surveillance, or asks for money to clear a case.',
  },
  {
    id: 'secrecy-isolation',
    title: 'Secrecy and isolation pressure',
    category: 'Psychological Manipulation',
    severity: 'high',
    weight: 30,
    tactic: 'Isolation & Secrecy',
    pattern:
      /\b(do\s*not\s*tell\s*anyone|don't\s*disconnect|stay\s*on\s*(the\s*)?(call|video|line)|keep\s*(this\s*)?(secret|confidential)|tell\s*nobody)\b/i,
    detail:
      'Forcing you to stay on the call and hide it from family is a classic scammer tactic to stop someone from warning you.',
  },
  {
    id: 'kyc-account-freeze',
    title: 'Urgent KYC / Account block threat',
    category: 'KYC & Bank Impersonation',
    severity: 'high',
    weight: 34,
    tactic: 'Artificial Urgency',
    pattern:
      /\b(kyc\s*(expired|pending|update|suspended)|account\s*(will\s*be\s*)?(blocked|frozen|suspended|closed)|pan\s*card\s*(blocked|update)|sim\s*(will\s*be\s*)?blocked)\b/i,
    detail:
      'Banks do not send random links or WhatsApp messages threatening immediate account closure within hours.',
  },
  {
    id: 'otp-cvv-request',
    title: 'OTP, CVV, or PIN sharing request',
    category: 'Credential Harvesting',
    severity: 'high',
    weight: 45,
    tactic: 'Credential Theft',
    pattern: /\b(share|send|tell|provide|forward)\b.{0,25}\b(otp|cvv|pin|password|passcode)\b/i,
    detail:
      'No legitimate bank, courier, or government officer will ever ask for your OTP, CVV, or UPI PIN.',
  },
  {
    id: 'job-task-prepaid',
    title: 'Prepaid task / guaranteed return offer',
    category: 'Job & Investment Scam',
    severity: 'medium',
    weight: 28,
    tactic: 'Greed & Sunk-Cost Hook',
    pattern:
      /\b(like\s*youtube|telegram\s*task|part[\s-]time\s*job|daily\s*income|guaranteed\s*return|double\s*your\s*money|security\s*deposit\s*to\s*withdraw)\b/i,
    detail:
      'Task scams pay small amounts initially, then demand larger "deposits" or "VIP upgrades" before locking your funds.',
  },
  {
    id: 'urgency-deadline',
    title: 'Extreme time-pressure language',
    category: 'Psychological Manipulation',
    severity: 'medium',
    weight: 18,
    tactic: 'Artificial Urgency',
    pattern:
      /\b(within\s*\d+\s*(minutes?|hours?|hrs?)|immediately|urgent\s*action|last\s*warning|final\s*notice|today\s*only)\b/i,
    detail:
      'Scammers create fake countdowns so you act in panic instead of verifying independently.',
  },
  {
    id: 'relative-emergency',
    title: 'Urgent family / friend money plea',
    category: 'Impersonation / Voice Clone',
    severity: 'medium',
    weight: 24,
    tactic: 'Emotional Panic',
    pattern:
      /\b(hospital|accident|arrested|lost\s*my\s*phone|new\s*number|send\s*money\s*fast|don't\s*call\s*back)\b/i,
    detail:
      'AI voice cloning and hacked WhatsApp accounts often mimic relatives in sudden emergencies. Always call their known saved number.',
  },
]

// Clean typed extraction helper
function extractEntitiesClean(text: string): ExtractedEntities {
  const upiIds = Array.from(new Set(text.match(UPI_REGEX) ?? [])).filter(
    (item) => !/\.(com|in|org|net|gov|edu)$/i.test(item),
  )
  const urls = Array.from(new Set(text.match(URL_REGEX) ?? []))
  const phones = Array.from(new Set(text.match(PHONE_REGEX) ?? []))
  return { upiIds, urls, phones }
}

function analyzeSingleUrl(rawUrl: string): {
  indicators: FraudIndicator[]
  scoreBoost: number
  tactics: string[]
} {
  const indicators: FraudIndicator[] = []
  const tactics: string[] = []
  let scoreBoost = 0

  let parsed: URL
  try {
    const normalized = /^https?:\/\//i.test(rawUrl) ? rawUrl : `https://${rawUrl}`
    parsed = new URL(normalized)
  } catch {
    indicators.push({
      id: `url-malformed-${rawUrl}`,
      title: 'Malformed or obfuscated URL',
      detail: `Could not parse "${rawUrl}" as a standard web address.`,
      severity: 'medium',
      source: 'deterministic_rule',
      category: 'URL Structure',
    })
    return { indicators, scoreBoost: 25, tactics }
  }

  const host = parsed.hostname.toLowerCase()

  if (parsed.protocol === 'http:') {
    scoreBoost += 22
    indicators.push({
      id: `url-http-${host}`,
      title: 'Unencrypted HTTP link',
      detail: `The site "${host}" does not use HTTPS encryption. Never enter banking or personal details here.`,
      severity: 'medium',
      source: 'deterministic_rule',
      category: 'Transport Security',
    })
  }

  if (/^\d{1,3}(\.\d{1,3}){3}$/.test(host)) {
    scoreBoost += 40
    tactics.push('Technical Obfuscation')
    indicators.push({
      id: `url-ip-${host}`,
      title: 'Raw IP address instead of domain name',
      detail: `Legitimate banks and UPI apps never host payment or KYC pages on raw IP addresses (${host}).`,
      severity: 'high',
      source: 'deterministic_rule',
      category: 'Phishing Infrastructure',
    })
  }

  if (SHORTENER_HOSTS.has(host)) {
    scoreBoost += 28
    tactics.push('Destination Masking')
    indicators.push({
      id: `url-shortener-${host}`,
      title: 'Shortened URL hides true destination',
      detail: `Shortener "${host}" obscures where the link actually leads. Scammers use shorteners to bypass spam filters.`,
      severity: 'medium',
      source: 'deterministic_rule',
      category: 'Link Obfuscation',
    })
  }

  if (host.includes('xn--')) {
    scoreBoost += 38
    tactics.push('Lookalike Domain Spoofing')
    indicators.push({
      id: `url-punycode-${host}`,
      title: 'Punycode / Homograph lookalike domain',
      detail: `Domain "${host}" uses internationalized encoding (xn--), often used to mimic trusted brand spellings.`,
      severity: 'high',
      source: 'deterministic_rule',
      category: 'Domain Spoofing',
    })
  }

  for (const tld of SUSPICIOUS_TLDS) {
    if (host.endsWith(tld)) {
      scoreBoost += 26
      indicators.push({
        id: `url-tld-${host}`,
        title: `High-risk top-level domain (${tld})`,
        detail: `Domain "${host}" uses "${tld}", which is frequently abused in disposable phishing campaigns.`,
        severity: 'medium',
        source: 'deterministic_rule',
        category: 'Domain Reputation',
      })
      break
    }
  }

  const matchedBrand = BRAND_KEYWORDS.find((b) => host.includes(b))
  const isOfficialBankDomain =
    host.endsWith('.gov.in') ||
    host.endsWith('.nic.in') ||
    ['onlinesbi.sbi', 'hdfcbank.com', 'icicibank.com', 'axisbank.com', 'npci.org.in', 'paytm.com', 'phonepe.com'].some(
      (official) => host === official || host.endsWith(`.${official}`),
    )

  if (matchedBrand && !isOfficialBankDomain) {
    scoreBoost += 42
    tactics.push('Brand Impersonation')
    indicators.push({
      id: `url-lookalike-${host}`,
      title: `Possible "${matchedBrand.toUpperCase()}" brand lookalike domain`,
      detail: `"${host}" contains "${matchedBrand}" but is not on a recognized official bank/NPCI/government domain list.`,
      severity: 'high',
      source: 'pattern_heuristic',
      category: 'Brand Spoofing',
    })
  }

  if (host.split('.').length >= 4) {
    scoreBoost += 15
    indicators.push({
      id: `url-subdomains-${host}`,
      title: 'Excessive subdomain nesting',
      detail: `Domain "${host}" has ${host.split('.').length} segments, a common pattern to make phishing URLs look official.`,
      severity: 'low',
      source: 'deterministic_rule',
      category: 'URL Structure',
    })
  }

  return { indicators, scoreBoost, tactics }
}

function parseUpiQrUri(rawQr: string): {
  params: Record<string, string>
  indicators: FraudIndicator[]
  scoreBoost: number
  tactics: string[]
} {
  const indicators: FraudIndicator[] = []
  const tactics: string[] = []
  const params: Record<string, string> = {}
  let scoreBoost = 0

  const trimmed = rawQr.trim()
  if (!trimmed.toLowerCase().startsWith('upi://pay')) {
    if (/^https?:\/\//i.test(trimmed)) {
      const urlRes = analyzeSingleUrl(trimmed)
      indicators.push({
        id: 'qr-non-upi-url',
        title: 'QR code points to a web link, not a UPI payment',
        detail:
          'Scanning a QR code that opens a website instead of your UPI app can lead to phishing or malware.',
        severity: 'medium',
        source: 'deterministic_rule',
        category: 'QR Payload Type',
      })
      return {
        params: { rawUrl: trimmed },
        indicators: [...indicators, ...urlRes.indicators],
        scoreBoost: 24 + urlRes.scoreBoost,
        tactics: ['Redirect Trap', ...urlRes.tactics],
      }
    }
    indicators.push({
      id: 'qr-unrecognized',
      title: 'Non-standard QR payload',
      detail: 'This QR payload does not follow the standard NPCI `upi://pay` URI format.',
      severity: 'medium',
      source: 'deterministic_rule',
      category: 'QR Format',
    })
    return { params: { raw: trimmed }, indicators, scoreBoost: 22, tactics }
  }

  const queryIndex = trimmed.indexOf('?')
  const search = queryIndex >= 0 ? trimmed.slice(queryIndex + 1) : ''
  const sp = new URLSearchParams(search)
  sp.forEach((value, key) => {
    params[key] = value
  })

  if (!params.pa) {
    scoreBoost += 30
    indicators.push({
      id: 'qr-missing-pa',
      title: 'Missing Payee UPI Address (pa)',
      detail: 'Standard UPI QR codes must specify a payee VPA (`pa`).',
      severity: 'high',
      source: 'deterministic_rule',
      category: 'QR Integrity',
    })
  }

  if (params.am && Number(params.am) > 0) {
    scoreBoost += 16
    tactics.push('Pre-filled Amount Lock')
    indicators.push({
      id: 'qr-prefilled-amount',
      title: `Pre-filled payment amount: ₹${params.am}`,
      detail: `This QR automatically requests ₹${params.am}. Remember: scanning a QR code ALWAYS sends money OUT of your account—it can never credit money to you.`,
      severity: 'medium',
      source: 'deterministic_rule',
      category: 'UPI Collect / Pay Flow',
    })
  }

  if (params.tn && /(refund|cashback|prize|lottery|kyc|claim|verify)/i.test(params.tn)) {
    scoreBoost += 42
    tactics.push('Refund / Cashback QR Bait')
    indicators.push({
      id: 'qr-refund-bait',
      title: 'Deceptive transaction note ("refund/cashback/KYC")',
      detail: `The note "${params.tn}" claims a refund or verification, which is a classic trick to make you authorize an outgoing payment.`,
      severity: 'high',
      source: 'pattern_heuristic',
      category: 'Social Engineering',
    })
  }

  if (params.pa && /(official|support|helpdesk|kyc|refund|police|cbi|customs)/i.test(params.pa)) {
    scoreBoost += 35
    tactics.push('Impersonation Handle')
    indicators.push({
      id: 'qr-suspicious-vpa',
      title: `Suspicious payee handle (${params.pa})`,
      detail:
        'The UPI handle uses official-sounding words ("support", "kyc", "refund"). Individual scam handles often mimic support desks.',
      severity: 'high',
      source: 'pattern_heuristic',
      category: 'Handle Impersonation',
    })
  }

  return { params, indicators, scoreBoost, tactics }
}

export async function decodeQrFromImageFile(file: File): Promise<string> {
  validateImageFile(file)

  const imageBitmap = await createImageBitmap(file)
  const canvas = document.createElement('canvas')
  canvas.width = imageBitmap.width
  canvas.height = imageBitmap.height
  const ctx = canvas.getContext('2d')

  try {
    if (!ctx) {
      throw new Error('Browser canvas context is unavailable for QR decoding.')
    }
    ctx.drawImage(imageBitmap, 0, 0)
    const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height)
    const code = jsQR(imageData.data, imageData.width, imageData.height)
    if (!code || !code.data) {
      throw new Error(
        'No readable QR code was found in this image. Please upload a clearer QR screenshot or paste the UPI link directly.',
      )
    }
    return code.data
  } finally {
    if (ctx) {
      ctx.clearRect(0, 0, canvas.width, canvas.height)
    }
    canvas.width = 0
    canvas.height = 0
    imageBitmap.close()
  }
}

function buildRecommendations(
  riskLevel: RiskLevel,
  scanType: ScanType,
  indicators: FraudIndicator[],
): RecommendationItem[] {
  if (riskLevel === 'HIGH_RISK') {
    const items: RecommendationItem[] = [
      {
        title: 'STOP — Do not pay or enter your UPI PIN',
        description:
          'Close the payment app immediately. Entering a UPI PIN or scanning a QR code always sends money OUT.',
        priority: 'urgent',
      },
      {
        title: 'Do not share OTPs or install screen-sharing apps',
        description:
          'If asked to install AnyDesk, TeamViewer, or QuickSupport, uninstall it immediately and disconnect.',
        priority: 'urgent',
      },
      {
        title: 'Verify through an independent official number',
        description:
          'Call your bank using the number on the back of your debit card, or call your family member on their saved number.',
        priority: 'important',
      },
      {
        title: 'Report immediately if money or data was shared',
        description:
          'Dial 1930 (National Cybercrime Helpline) or report at cybercrime.gov.in within the golden hour.',
        priority: 'important',
      },
    ]
    if (indicators.some((i) => i.category === 'Digital Arrest')) {
      items.unshift({
        title: 'Hang up the video/voice call now',
        description:
          'There is no such thing as a "Digital Arrest" in India. Police never ask you to stay on camera or transfer bail money.',
        priority: 'urgent',
      })
    }
    return items
  }

  if (riskLevel === 'CAUTION') {
    return [
      {
        title: 'Pause before taking action',
        description:
          'Do not click links or approve any UPI collect request until you verify the sender separately.',
        priority: 'important',
      },
      {
        title: 'Check the exact domain and payee name',
        description:
          scanType === 'qr'
            ? 'Confirm the merchant name shown in your UPI app matches who you are actually paying.'
            : 'Open your bank or service app directly instead of tapping links inside messages.',
        priority: 'important',
      },
      {
        title: 'Ask a trusted family member',
        description: 'If the sender is rushing you, take 2 minutes to double-check with someone you trust.',
        priority: 'info',
      },
    ]
  }

  return [
    {
      title: 'No obvious scam patterns matched locally',
      description:
        'Our local rule engine did not detect known coercion or phishing indicators in this input.',
      priority: 'info',
    },
    {
      title: 'Still verify payee name & amount before entering UPI PIN',
      description:
        'Client-side rules cannot verify live bank accounts or caller identities. Always confirm who receives the money.',
      priority: 'info',
    },
  ]
}

export interface BackendReportResponse {
  id: string
  created_at: string
  scan_type: ScanType
  input_preview?: string
  analysis_mode: 'gemini_and_rules' | 'server_rules_only' | 'rule_only_fallback'
  ai_unavailable_reason?: string
  requires_contextual_verification?: boolean
  is_delivery_payment_context?: boolean
  risk_score: number
  risk_level: RiskLevel
  scam_type: string
  verdict: string
  indicators: Array<{
    signal_key: string
    title: string
    category: string
    severity: 'high' | 'medium' | 'low'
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
  pattern_intelligence?: ScamPatternIntelligence
}

export function mapBackendReportToFraudReport(
  data: BackendReportResponse,
  rawInputOverride?: string,
  qrParamsOverride?: Record<string, string>,
  contextualAnswers?: DeliveryContextAnswers,
): FraudReport {
  const preview =
    data.input_preview ||
    (rawInputOverride
      ? rawInputOverride.length > 96
        ? `${rawInputOverride.slice(0, 96)}…`
        : rawInputOverride
      : data.scam_type)

  const rawText = rawInputOverride || data.input_preview || data.explanation

  return {
    id: data.id,
    createdAt: data.created_at,
    scanType: data.scan_type,
    inputPreview: preview,
    rawInput: rawText,
    riskScore: data.risk_score,
    riskLevel: data.risk_level,
    scamCategory: data.scam_type,
    verdictText: data.verdict,
    analysisMode: data.analysis_mode,
    aiUnavailableReason: data.ai_unavailable_reason,
    isDeliveryPaymentContext: data.is_delivery_payment_context,
    requiresContextualVerification: data.requires_contextual_verification,
    contextualAnswers,
    plainEnglishSummary: data.explanation,
    manipulationTactics: Array.from(new Set(data.indicators.map((ind) => ind.category))),
    indicators: data.indicators.map((ind) => ({
      id: ind.signal_key,
      title: ind.title,
      detail: ind.detail,
      severity: ind.severity,
      source: ind.source === 'gemini_ai' ? 'pattern_heuristic' : 'deterministic_rule',
      category: ind.category,
    })),
    timeline: [
      {
        step: 'Backend Rule Engine & Entity Extraction',
        status: data.score_breakdown.rule_score >= 40 ? 'warning' : 'completed',
        detail: `Rule score ${data.score_breakdown.rule_score}/100 across ${data.score_breakdown.deduplicated_signals} deduplicated signal(s).`,
        durationMs: 120,
      },
      {
        step: 'Gemini AI Context & Manipulation Analysis',
        status: data.analysis_mode === 'gemini_and_rules' ? 'completed' : 'not_run',
        detail:
          data.analysis_mode === 'gemini_and_rules'
            ? `Gemini AI contributed +${data.score_breakdown.ai_contribution} points (confidence: ${data.confidence}).`
            : 'Gemini AI unavailable on server — returned clearly labelled rule-only fallback.',
        durationMs: data.analysis_mode === 'gemini_and_rules' ? 300 : 0,
      },
    ],
    recommendations: data.recommended_actions.map((action, idx) => ({
      title:
        idx === 0 && data.risk_level === 'HIGH_RISK' ? 'Immediate Action' : `Action ${idx + 1}`,
      description: action,
      priority:
        data.risk_level === 'HIGH_RISK' && idx === 0
          ? 'urgent'
          : data.risk_level !== 'LOW_RISK'
            ? 'important'
            : 'info',
    })),
    safeReplyScript: data.safe_reply_script,
    extractedEntities: {
      ...data.extracted_entities,
      qrParams: qrParamsOverride ?? data.extracted_entities.qrParams,
    },
    verificationLimitations: data.limitations,
    patternIntelligence:
      data.pattern_intelligence ?? analyzeScamPatternSequenceLocal(rawText),
  }
}

export async function runFraudAnalysis(params: {
  scanType: ScanType
  input: string
  qrParamsOverride?: Record<string, string>
  contextualAnswers?: DeliveryContextAnswers
}): Promise<FraudReport> {
  const start = performance.now()
  const rawInput = params.input.trim()
  if (!rawInput) {
    throw new Error('Please enter or upload content to analyze.')
  }

  const apiBase =
    (import.meta.env.VITE_API_BASE_URL as string | undefined)?.trim() || 'http://localhost:8787'

  try {
    const controller = new AbortController()
    // Must exceed backend Gemini timeout (10s) so live Gemini responses are not aborted early
    const timer = setTimeout(() => controller.abort(), 15000)
    const response = await fetch(`${apiBase}/api/analyze`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        scanType: params.scanType,
        input: rawInput,
        contextualAnswers: params.contextualAnswers,
      }),
      signal: controller.signal,
    })
    clearTimeout(timer)

    if (response.ok) {
      const data = (await response.json()) as BackendReportResponse
      return mapBackendReportToFraudReport(
        data,
        rawInput,
        params.qrParamsOverride,
        params.contextualAnswers,
      )
    }

    if (response.status >= 400 && response.status < 500) {
      const errBody = (await response.json().catch(() => ({}))) as { error?: string }
      throw new Error(errBody.error || `Request rejected by server (HTTP ${response.status}).`)
    }
  } catch (err) {
    if (err instanceof Error && err.message.startsWith('Request rejected by server')) {
      throw err
    }
    // Backend server offline, timed out, or returned 5xx: fall through transparently to local client rules
  }

  // Brief realistic processing delay so progress timeline renders smoothly
  await new Promise((resolve) => setTimeout(resolve, 420))

  const indicators: FraudIndicator[] = []
  const tactics = new Set<string>()
  let score = 0

  const entities = extractEntitiesClean(rawInput)

  let isDeliveryPaymentContext = false

  if (params.scanType === 'message' || params.scanType === 'conversation') {
    for (const rule of MESSAGE_RULES) {
      if (rule.pattern.test(rawInput)) {
        score += rule.weight
        if (rule.tactic) tactics.add(rule.tactic)
        indicators.push({
          id: rule.id,
          title: rule.title,
          detail: rule.detail,
          severity: rule.severity,
          source: 'deterministic_rule',
          category: rule.category,
        })
      }
    }

    const parcelRes = analyzeParcelDeliveryLocal(rawInput, params.contextualAnswers)
    isDeliveryPaymentContext = parcelRes.isDeliveryPaymentContext
    score += parcelRes.scoreBoost
    parcelRes.tactics.forEach((t) => tactics.add(t))
    indicators.push(...parcelRes.indicators)

    for (const url of entities.urls) {
      const urlRes = analyzeSingleUrl(url)
      score += urlRes.scoreBoost
      urlRes.tactics.forEach((t) => tactics.add(t))
      indicators.push(...urlRes.indicators)
    }

    if (params.scanType === 'conversation') {
      const lines = rawInput.split(/\n+/).filter((l) => l.trim().length > 0)
      if (lines.length >= 4 && indicators.length >= 2) {
        score += 12
        tactics.add('Multi-Step Grooming & Escalation')
        indicators.push({
          id: 'conv-escalation',
          title: 'Multi-turn escalation pattern detected',
          detail: `Across ${lines.length} conversation turns, pressure tactics combine with credential/payment hooks.`,
          severity: 'medium',
          source: 'pattern_heuristic',
          category: 'Conversation Flow',
        })
      }
    }
  } else if (params.scanType === 'url') {
    const urlRes = analyzeSingleUrl(rawInput)
    score += urlRes.scoreBoost
    urlRes.tactics.forEach((t) => tactics.add(t))
    indicators.push(...urlRes.indicators)
  } else if (params.scanType === 'qr') {
    const qrRes = parseUpiQrUri(rawInput)
    score += qrRes.scoreBoost
    qrRes.tactics.forEach((t) => tactics.add(t))
    indicators.push(...qrRes.indicators)
    entities.qrParams = params.qrParamsOverride ?? qrRes.params
  }

  const isLegitimateVerifiedCod =
    isDeliveryPaymentContext &&
    params.contextualAnswers?.placedOrder === 'yes' &&
    params.contextualAnswers?.orderPaymentType === 'cod' &&
    params.contextualAnswers?.paymentChannel === 'official_app' &&
    params.contextualAnswers?.merchantScreen === 'verified_merchant' &&
    !indicators.some((i) => i.severity === 'high')

  // Clamp 0..100; keep at least 8 when clean so UI gauge is legible
  const riskScore = isLegitimateVerifiedCod
    ? 18
    : Math.max(indicators.length === 0 ? 8 : 15, Math.min(98, score))

  const riskLevel: RiskLevel = isLegitimateVerifiedCod
    ? 'LOW_RISK'
    : riskScore >= 70
      ? 'HIGH_RISK'
      : riskScore >= 35
        ? 'MEDIUM_RISK'
        : 'LOW_RISK'

  const primaryCategory =
    indicators[0]?.category ??
    (riskLevel === 'LOW_RISK' ? 'No Known Threat Pattern Matched' : 'Suspicious Pattern')

  const summary =
    riskLevel === 'HIGH_RISK'
      ? `Critical scam indicators detected (${primaryCategory}). Do NOT send money, scan to "receive" funds, or share any OTP/PIN.`
      : riskLevel === 'MEDIUM_RISK'
        ? `Concerning pattern detected (${primaryCategory}). Verify independently in the official app before paying.`
        : 'No significant threat indicators were matched locally. Note: this is not proof of safety.'

  const elapsed = Math.max(120, Math.round(performance.now() - start))

  const timeline: TimelineStep[] = [
    {
      step: 'Input Normalization & Entity Extraction',
      status: 'completed',
      detail: `Extracted ${entities.upiIds.length} UPI ID(s), ${entities.urls.length} URL(s), and ${entities.phones.length} phone number(s).`,
      durationMs: Math.round(elapsed * 0.25),
    },
    {
      step: 'Deterministic Fraud Rule Engine',
      status: indicators.some((i) => i.severity === 'high') ? 'warning' : 'completed',
      detail: `Evaluated Indian scam patterns (Digital Arrest, UPI PIN traps, KYC, remote-access apps). Found ${indicators.length} indicator(s).`,
      durationMs: Math.round(elapsed * 0.55),
    },
    {
      step: 'External Bank / NPCI / AI Server Verification',
      status: 'not_run',
      detail:
        'Client-only mode active: no external NPCI, bank, telecom, or remote AI API check was performed.',
      durationMs: 0,
    },
  ]

  const safeReplyScript =
    riskLevel === 'HIGH_RISK'
      ? 'I do not verify or transfer money over calls, links, or QR codes. I am disconnecting and contacting my bank/police directly through official numbers.'
      : 'Thank you. I will verify this independently through the official app or helpline before taking any action.'

  return {
    id: crypto.randomUUID(),
    createdAt: new Date().toISOString(),
    scanType: params.scanType,
    inputPreview: rawInput.length > 96 ? `${rawInput.slice(0, 96)}…` : rawInput,
    rawInput,
    riskScore,
    riskLevel,
    scamCategory: primaryCategory,
    analysisMode: 'client_rules_only',
    isDeliveryPaymentContext,
    requiresContextualVerification:
      isDeliveryPaymentContext && !params.contextualAnswers?.placedOrder,
    contextualAnswers: params.contextualAnswers,
    plainEnglishSummary: summary,
    manipulationTactics: Array.from(tactics),
    indicators,
    timeline,
    recommendations: buildRecommendations(riskLevel, params.scanType, indicators),
    safeReplyScript,
    extractedEntities: entities,
    verificationLimitations: [
      'Incomplete Assessment (Client Rules Only): Backend & Gemini AI were unreachable. A low local-rule score is NOT proof that this message is safe.',
      'No live NPCI UPI handle registry, courier AWB, bank account ownership, or telecom caller-ID lookup was performed.',
    ],
    patternIntelligence: analyzeScamPatternSequenceLocal(rawInput),
  }
}
