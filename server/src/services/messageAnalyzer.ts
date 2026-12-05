import type { ExtractedEntities, RuleSignal } from '../types.js'

const UPI_REGEX = /\b[a-zA-Z0-9._-]{2,}@[a-zA-Z0-9]{2,}\b/g
const URL_REGEX = /https?:\/\/[^\s<>"{}|\\^`[\]]+/gi
const PHONE_REGEX = /(?:\+91[\s-]?)?[6-9]\d{9}\b/g

interface MessageRule {
  signalKey: string
  title: string
  category: string
  severity: 'high' | 'medium' | 'low'
  weight: number
  tactic: string
  pattern: RegExp
  explanation: string
}

const MESSAGE_RULES: MessageRule[] = [
  {
    signalKey: 'pin_otp_request',
    title: 'Requests for UPI PIN, OTP, CVV, or Password',
    category: 'Credential Harvesting',
    severity: 'high',
    weight: 45,
    tactic: 'Credential Theft',
    pattern:
      /\b(enter|share|send|tell|provide|type|forward)\b.{0,35}\b(upi\s*pin|mpin|otp|cvv|pin|passcode|password)\b/i,
    explanation:
      'Legitimate banks, UPI apps, and authorities never ask you to share an OTP, CVV, or UPI PIN.',
  },
  {
    signalKey: 'upi_pin_to_receive',
    title: 'UPI PIN requested to receive money or refund',
    category: 'UPI Payment Trap',
    severity: 'high',
    weight: 48,
    tactic: 'Technical Deception',
    pattern:
      /(enter|type|put|verify).{0,30}(upi\s*pin|pin).{0,35}(receive|credit|claim|refund|cashback|prize)/i,
    explanation:
      'You NEVER enter a UPI PIN to receive funds. A UPI PIN only authorizes money leaving your account.',
  },
  {
    signalKey: 'authority_impersonation',
    title: 'Fake Law-Enforcement / Government Impersonation',
    category: 'Digital Arrest / Authority Impersonation',
    severity: 'high',
    weight: 45,
    tactic: 'Fear & Authority Impersonation',
    pattern:
      /\b(digital\s*arrest|arrest\s*warrant|cbi|ncb|enforcement\s*directorate|cyber\s*crime\s*cell|mumbai\s*police|delhi\s*police|trai|customs\s*seized|narcotics|money\s*laundering)\b/i,
    explanation:
      'Indian police and central agencies never conduct "digital arrests" over video calls or demand money to clear a case.',
  },
  {
    signalKey: 'bank_impersonation',
    title: 'Unverified Bank / Support Desk Claim',
    category: 'Bank Impersonation',
    severity: 'medium',
    weight: 22,
    tactic: 'Brand Impersonation',
    pattern:
      /\b(sbi|hdfc|icici|axis|kotak|rbi|npci|paytm|phonepe|gpay)\s*(kyc|support|helpdesk|officer|executive|department|verification)\b/i,
    explanation:
      'Scammers frequently pose as bank or UPI support staff. Always verify via the official app or card-back helpline.',
  },
  {
    signalKey: 'account_suspension_threat',
    title: 'Threats of Account Suspension or KYC Freeze',
    category: 'KYC & Account Freeze Threat',
    severity: 'high',
    weight: 34,
    tactic: 'Artificial Urgency',
    pattern:
      /\b(kyc\s*(expired|pending|update|suspended)|account\s*(will\s*be\s*)?(blocked|frozen|suspended|closed)|pan\s*(card\s*)?(blocked|suspended)|sim\s*(will\s*be\s*)?blocked)\b/i,
    explanation:
      'Threatening sudden account or SIM suspension is a classic panic hook used to force hasty clicks or transfers.',
  },
  {
    signalKey: 'urgent_payment_pressure',
    title: 'Urgent Payment or Deadline Pressure',
    category: 'Urgency Coercion',
    severity: 'medium',
    weight: 22,
    tactic: 'Artificial Urgency',
    pattern:
      /\b(within\s*\d+\s*(minutes?|mins?|hours?|hrs?)|immediately|urgent\s*action|last\s*warning|final\s*notice|transfer\s*(now|immediately|fast))\b/i,
    explanation:
      'Artificial countdowns are engineered to stop you from pausing or consulting a trusted person.',
  },
  {
    signalKey: 'unverified_refund_bait',
    title: 'Unverified Refund, Cashback, or Lottery Instruction',
    category: 'Refund / Reward Bait',
    severity: 'high',
    weight: 32,
    tactic: 'Greed & Bait',
    pattern:
      /\b(refund\s*(approved|pending|claim)|cashback\s*(claim|won)|lottery|prize\s*won|security\s*deposit\s*to\s*withdraw)\b/i,
    explanation:
      'Unsolicited refund or prize claims are commonly used to trick users into approving outgoing UPI collect requests.',
  },
  {
    signalKey: 'secrecy_isolation_pressure',
    title: 'Requests for Secrecy or Staying on Call',
    category: 'Isolation & Secrecy',
    severity: 'high',
    weight: 32,
    tactic: 'Isolation & Secrecy',
    pattern:
      /\b(do\s*not\s*tell\s*anyone|don't\s*tell|don't\s*disconnect|stay\s*on\s*(the\s*)?(call|video|line)|keep\s*(this\s*)?(secret|confidential)|tell\s*nobody)\b/i,
    explanation:
      'Demanding secrecy and preventing you from hanging up isolates you from family members who would spot the scam.',
  },
  {
    signalKey: 'remote_access_app',
    title: 'Instruction to Install Remote-Access / Screen-Share App',
    category: 'Device Takeover',
    severity: 'high',
    weight: 46,
    tactic: 'Device Control',
    pattern:
      /\b(anydesk|teamviewer|quicksupport|rustdesk|airdroid|screen\s*shar(e|ing)|download\s*apk)\b/i,
    explanation:
      'Remote-access apps let fraudsters view your screen, intercept OTPs, and control your banking apps.',
  },
]

export function extractEntitiesFromText(text: string): ExtractedEntities {
  const upiIds = Array.from(new Set(text.match(UPI_REGEX) ?? [])).filter(
    (item) => !/\.(com|in|org|net|gov|edu)$/i.test(item),
  )
  const urls = Array.from(new Set(text.match(URL_REGEX) ?? []))
  const phones = Array.from(new Set(text.match(PHONE_REGEX) ?? []))
  return { upiIds, urls, phones }
}

export function analyzeMessageRules(text: string, isConversation = false): RuleSignal[] {
  const signals: RuleSignal[] = []

  for (const rule of MESSAGE_RULES) {
    const match = text.match(rule.pattern)
    if (match) {
      signals.push({
        signalKey: rule.signalKey,
        title: rule.title,
        category: rule.category,
        severity: rule.severity,
        weight: rule.weight,
        tactic: rule.tactic,
        evidence: match[0],
        explanation: rule.explanation,
      })
    }
  }

  if (isConversation) {
    const turns = text.split(/\n+/).filter((line) => line.trim().length > 0)
    if (turns.length >= 3 && signals.length >= 2) {
      signals.push({
        signalKey: 'conversation_escalation',
        title: 'Multi-Turn Social Engineering Escalation',
        category: 'Conversation Flow',
        severity: 'medium',
        weight: 14,
        tactic: 'Multi-Step Grooming',
        evidence: `${turns.length} conversation turns with ${signals.length} combined risk triggers`,
        explanation:
          'The conversation escalates across multiple turns from authority/trust claims into urgency, secrecy, or device/payment demands.',
      })
    }
  }

  return signals
}
