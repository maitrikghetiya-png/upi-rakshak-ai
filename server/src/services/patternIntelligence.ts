import type { Severity } from '../types.js'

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
  severity: Severity | 'none'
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

interface StageDefinition {
  sequence_position: number
  pattern_name: PatternStageResult['pattern_name']
  severity: Severity
  why_suspicious: string
  safe_recommended_action: string
  /** Require contextual phrasing rather than single bare words where possible */
  patterns: RegExp[]
}

const STAGE_DEFINITIONS: StageDefinition[] = [
  {
    sequence_position: 1,
    pattern_name: 'Identity impersonation',
    severity: 'high',
    why_suspicious:
      'Claiming to represent police, CBI, customs, or a bank support desk creates unearned authority before you can verify.',
    safe_recommended_action:
      'Hang up or ignore the message and call the organization back using the official number on its website or your debit card.',
    patterns: [
      /\b(this\s+is|calling\s+from|speaking\s+from|officer\s+from|inspector|department\s+of)\b.{0,45}\b(cbi|ncb|police|cyber\s*crime|enforcement\s*directorate|trai|customs|rbi|sbi|hdfc|icici|axis|bank|kyc)\b/i,
      /\b(mumbai\s*police|delhi\s*police|cyber\s*crime\s*cell|hdfc\s*bank\s*kyc|sbi\s*kyc\s*department|income\s*tax\s*officer)\b/i,
    ],
  },
  {
    sequence_position: 2,
    pattern_name: 'Trust building',
    severity: 'low',
    why_suspicious:
      'Scammers often start politely with official-sounding case IDs, partial personal details, or small initial payouts to lower your guard.',
    safe_recommended_action:
      'Politeness, badge numbers, or knowing your name/city does not prove someone is legitimate—verify independently.',
    patterns: [
      /\b(case\s*(id|no|number)|reference\s*(id|no)|badge\s*(id|no)|employee\s*id|fir\s*number|complaint\s*id)\b/i,
      /\b(we\s+are\s+here\s+to\s+help|for\s+your\s+security|protect\s+your\s+account|welcome\s+bonus|first\s+task\s+paid)\b/i,
    ],
  },
  {
    sequence_position: 3,
    pattern_name: 'Fear creation',
    severity: 'high',
    why_suspicious:
      'Threatening arrest, illegal parcel seizure, or immediate account/SIM blockage triggers panic so rational checking shuts down.',
    safe_recommended_action:
      'Pause and breathe. No Indian agency conducts arrests or settles criminal cases over WhatsApp, Skype, or phone calls.',
    patterns: [
      /\b(digital\s*arrest|arrest\s*warrant|non[\s-]bailable|money\s*laundering|narcotics|drugs\s*parcel|seized\s+in\s+your\s+name)\b/i,
      /\b(account\s*(will\s*be\s*)?(blocked|frozen|suspended|closed)|sim\s*(will\s*be\s*)?blocked|legal\s*action\s*against\s*you)\b/i,
    ],
  },
  {
    sequence_position: 4,
    pattern_name: 'Artificial urgency',
    severity: 'medium',
    why_suspicious:
      'Forcing a decision within minutes or "today only" prevents you from consulting family or visiting a bank branch.',
    safe_recommended_action:
      'Refuse any deadline under pressure. Legitimate banks and courts never require instant payment within minutes.',
    patterns: [
      /\b(within\s*\d+\s*(minutes?|mins?|hours?|hrs?)|last\s*warning|final\s*notice|immediate\s*action\s*required)\b/i,
      /\b(act\s*now|transfer\s*(now|immediately|fast)|urgently\s+within)\b/i,
    ],
  },
  {
    sequence_position: 5,
    pattern_name: 'Isolation or secrecy',
    severity: 'high',
    why_suspicious:
      'Telling you to stay on video call and hide the conversation from family stops anyone nearby from warning you.',
    safe_recommended_action:
      'Disconnect immediately and tell a trusted family member or friend what just happened.',
    patterns: [
      /\b(do\s*not\s*tell\s*anyone|don't\s*tell|keep\s*(this\s*)?(secret|confidential)|tell\s*nobody)\b/i,
      /\b(do\s*not\s*disconnect|don't\s*disconnect|stay\s*on\s*(the\s*)?(call|video|line)|do\s*not\s*hang\s*up)\b/i,
    ],
  },
  {
    sequence_position: 6,
    pattern_name: 'Financial request',
    severity: 'high',
    why_suspicious:
      'Demanding a "verification deposit", "clearance fee", or scanning a QR/collect request to "receive" money is how funds are stolen.',
    safe_recommended_action:
      'Never transfer money for verification, bail, or to unlock a refund. Scanning a QR code always sends money OUT.',
    patterns: [
      /\b(transfer|send|pay|deposit)\b.{0,35}\b(₹|rs\.?|inr|\d{3,}|verification\s*deposit|security\s*deposit|clearance\s*fee|bail)\b/i,
      /\b(accept\s*(the\s*)?collect\s*request|scan\s*(this\s*)?qr\s*(to\s*)?(receive|claim)|upi:\/\/pay\?[^\s]*am=)/i,
    ],
  },
  {
    sequence_position: 7,
    pattern_name: 'Credential request',
    severity: 'high',
    why_suspicious:
      'Asking for your UPI PIN, OTP, CVV, or remote screen-sharing (AnyDesk/TeamViewer) gives attackers direct control over your bank account.',
    safe_recommended_action:
      'Never share OTPs, CVVs, or UPI PINs, and uninstall any remote-access app immediately.',
    patterns: [
      /\b(enter|share|send|tell|provide|type|forward)\b.{0,35}\b(upi\s*pin|mpin|otp|cvv|pin|passcode|password)\b/i,
      /\b(anydesk|teamviewer|quicksupport|rustdesk|airdroid|screen\s*shar(e|ing))\b.{0,40}\b(code|download|install|open|share)\b|\b(download|install)\b.{0,25}\b(anydesk|teamviewer|quicksupport|rustdesk)\b/i,
    ],
  },
]

export function analyzeScamPatternSequence(input: string): ScamPatternIntelligence {
  const stages: PatternStageResult[] = STAGE_DEFINITIONS.map((def) => {
    let bestMatch: RegExpMatchArray | null = null
    for (const pattern of def.patterns) {
      const m = input.match(pattern)
      if (m) {
        bestMatch = m
        break
      }
    }

    if (bestMatch && bestMatch.index !== undefined) {
      return {
        sequence_position: def.sequence_position,
        pattern_name: def.pattern_name,
        status: 'detected',
        supporting_evidence: bestMatch[0].trim(),
        why_suspicious: def.why_suspicious,
        severity: def.severity,
        safe_recommended_action: def.safe_recommended_action,
        appearance_index: bestMatch.index,
      }
    }

    return {
      sequence_position: def.sequence_position,
      pattern_name: def.pattern_name,
      status: 'missing_evidence',
      supporting_evidence: 'No supporting evidence found in the submitted content.',
      why_suspicious: def.why_suspicious,
      severity: 'none',
      safe_recommended_action: def.safe_recommended_action,
      appearance_index: null,
    }
  })

  const detectedCount = stages.filter((s) => s.status === 'detected').length

  const sequence_classification: ScamPatternIntelligence['sequence_classification'] =
    detectedCount >= 2
      ? 'Multi-Stage Scam Sequence'
      : detectedCount === 1
        ? 'Partial Behavioral Signal (Do Not Over-Infer)'
        : 'No Behavioral Scam Sequence Detected'

  const sequence_summary =
    detectedCount >= 2
      ? `${detectedCount} of 7 behavioral scam stages were detected with explicit evidence. Remaining stages are marked as missing evidence.`
      : detectedCount === 1
        ? 'Only 1 behavioral stage has supporting evidence. An entire scam sequence is NOT inferred from a single signal; 6 stages have missing evidence.'
        : 'None of the 7 behavioral scam sequence stages had supporting evidence in this text.'

  return {
    detected_stage_count: detectedCount,
    total_stages: 7,
    sequence_classification,
    sequence_summary,
    stages,
  }
}
