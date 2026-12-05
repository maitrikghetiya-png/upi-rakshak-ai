import type { RuleSignal } from '../types.js'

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

const SUSPICIOUS_TLDS = ['.xyz', '.top', '.tk', '.ml', '.ga', '.cf', '.gq', '.click', '.loan', '.work', '.buzz']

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
]

const OFFICIAL_DOMAINS = [
  'onlinesbi.sbi',
  'hdfcbank.com',
  'icicibank.com',
  'axisbank.com',
  'kotak.com',
  'npci.org.in',
  'paytm.com',
  'phonepe.com',
  'rbi.org.in',
]

export function analyzeUrlRules(rawUrl: string): RuleSignal[] {
  const signals: RuleSignal[] = []
  let parsed: URL

  try {
    const normalized = /^https?:\/\//i.test(rawUrl.trim()) ? rawUrl.trim() : `https://${rawUrl.trim()}`
    parsed = new URL(normalized)
  } catch {
    return [
      {
        signalKey: 'malformed_url',
        title: 'Malformed or Obfuscated Web Link',
        category: 'Suspicious Payment Link',
        severity: 'medium',
        weight: 25,
        tactic: 'Technical Obfuscation',
        evidence: rawUrl.slice(0, 120),
        explanation: 'The provided link could not be parsed as a valid standard URL.',
      },
    ]
  }

  const host = parsed.hostname.toLowerCase()

  if (parsed.protocol === 'http:') {
    signals.push({
      signalKey: 'unencrypted_http_link',
      title: 'Unencrypted HTTP Link',
      category: 'Suspicious Payment Link',
      severity: 'medium',
      weight: 22,
      evidence: parsed.href,
      explanation: `Domain "${host}" uses unencrypted HTTP. Never enter banking or UPI credentials on HTTP pages.`,
    })
  }

  if (/^\d{1,3}(\.\d{1,3}){3}$/.test(host)) {
    signals.push({
      signalKey: 'raw_ip_url',
      title: 'Raw IP Address Used Instead of Domain Name',
      category: 'Phishing Infrastructure',
      severity: 'high',
      weight: 42,
      tactic: 'Technical Obfuscation',
      evidence: host,
      explanation: `Banks and NPCI services never host KYC or payment portals on raw IP addresses (${host}).`,
    })
  }

  if (SHORTENER_HOSTS.has(host)) {
    signals.push({
      signalKey: 'shortened_url',
      title: 'URL Shortener Hides True Destination',
      category: 'Suspicious Payment Link',
      severity: 'medium',
      weight: 28,
      tactic: 'Destination Masking',
      evidence: parsed.href,
      explanation: `Shortener "${host}" conceals the final webpage. Scammers use shorteners to evade SMS filters.`,
    })
  }

  if (host.includes('xn--')) {
    signals.push({
      signalKey: 'punycode_homograph',
      title: 'Punycode / Homograph Lookalike Domain',
      category: 'Domain Spoofing',
      severity: 'high',
      weight: 40,
      tactic: 'Lookalike Spoofing',
      evidence: host,
      explanation: `Domain "${host}" uses xn-- encoding, commonly abused to mimic legitimate brand spellings.`,
    })
  }

  const matchedTld = SUSPICIOUS_TLDS.find((tld) => host.endsWith(tld))
  if (matchedTld) {
    signals.push({
      signalKey: 'suspicious_tld',
      title: `High-Risk Top-Level Domain (${matchedTld})`,
      category: 'Suspicious Payment Link',
      severity: 'medium',
      weight: 26,
      evidence: host,
      explanation: `Disposable TLDs like "${matchedTld}" are frequently used in phishing campaigns.`,
    })
  }

  const matchedBrand = BRAND_KEYWORDS.find((kw) => host.includes(kw))
  const isOfficial =
    host.endsWith('.gov.in') ||
    host.endsWith('.nic.in') ||
    OFFICIAL_DOMAINS.some((official) => host === official || host.endsWith(`.${official}`))

  if (matchedBrand && !isOfficial) {
    signals.push({
      signalKey: 'brand_lookalike_domain',
      title: `Possible "${matchedBrand.toUpperCase()}" Brand Lookalike Domain`,
      category: 'Brand Impersonation',
      severity: 'high',
      weight: 42,
      tactic: 'Brand Spoofing',
      evidence: host,
      explanation: `"${host}" references "${matchedBrand}" but is not on the recognized official domain list.`,
    })
  }

  return signals
}

export async function checkUrlReputationIfConfigured(
  urls: string[],
): Promise<{ checked: boolean; signals: RuleSignal[] }> {
  const apiKey = process.env.GOOGLE_SAFE_BROWSING_API_KEY?.trim()
  if (!apiKey || urls.length === 0) {
    return { checked: false, signals: [] }
  }

  try {
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), 4000)
    const res = await fetch(
      `https://safebrowsing.googleapis.com/v4/threatMatches:find?key=${encodeURIComponent(apiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          client: { clientId: 'upi-rakshak-ai', clientVersion: '1.0.0' },
          threatInfo: {
            threatTypes: ['MALWARE', 'SOCIAL_ENGINEERING', 'UNWANTED_SOFTWARE'],
            platformTypes: ['ANY_PLATFORM'],
            threatEntryTypes: ['URL'],
            threatEntries: urls.slice(0, 5).map((url) => ({ url })),
          },
        }),
        signal: controller.signal,
      },
    )
    clearTimeout(timer)
    if (!res.ok) return { checked: false, signals: [] }

    const data = (await res.json()) as {
      matches?: Array<{ threatType?: string; threat?: { url?: string } }>
    }
    const matches = data.matches ?? []
    const signals: RuleSignal[] = matches.map((m, i) => ({
      signalKey: `safe_browsing_${i}`,
      title: `Google Safe Browsing Flag: ${m.threatType ?? 'THREAT'}`,
      category: 'External URL Reputation',
      severity: 'high',
      weight: 48,
      evidence: m.threat?.url ?? urls[0],
      explanation: `Google Safe Browsing flagged this URL as ${m.threatType ?? 'unsafe'}.`,
    }))
    return { checked: true, signals }
  } catch {
    return { checked: false, signals: [] }
  }
}
