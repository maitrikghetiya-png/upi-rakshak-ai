import type { ScanType } from '@/types/fraud'

export interface DemoScenario {
  id: string
  title: string
  badge: string
  scanType: ScanType
  description: string
  payload: string
}

export const DEMO_SCENARIOS: DemoScenario[] = [
  {
    id: 'digital-arrest',
    title: 'Digital Arrest Video Call Threat',
    badge: 'Critical',
    scanType: 'message',
    description: 'Fake CBI / Customs parcel threat demanding secrecy and immediate transfer.',
    payload:
      'URGENT: This is Inspector Sharma from Mumbai Cyber Crime Cell & CBI. A FedEx parcel in your Aadhaar name was seized with illegal drugs. You are under Digital Arrest. Stay on video call, do not tell anyone, and transfer ₹45,000 verification deposit within 30 minutes to clear your warrant.',
  },
  {
    id: 'upi-pin-refund',
    title: 'UPI PIN Cashback / Refund Bait',
    badge: 'Critical',
    scanType: 'message',
    description: 'Asks victim to enter UPI PIN to "receive" a ₹4,999 refund.',
    payload:
      'Congratulations! Your Flipkart refund of Rs 4,999 is approved. Open your UPI app, accept the collect request from refund-desk@okaxis and enter your UPI PIN to receive the amount immediately.',
  },
  {
    id: 'kyc-phishing-url',
    title: 'Fake Bank KYC Expiry Link',
    badge: 'Phishing',
    scanType: 'url',
    description: 'Lookalike bank KYC domain using an untrusted top-level domain.',
    payload: 'http://sbi-kyc-verify-update.xyz/login?session=88392',
  },
  {
    id: 'qr-refund-trap',
    title: 'Refund Bait UPI QR Payload',
    badge: 'QR Trap',
    scanType: 'qr',
    description: 'Pre-filled UPI QR URI disguised as a cashback claim.',
    payload: 'upi://pay?pa=helpdesk-refund@ybl&pn=Instant%20Refund&am=5000&cu=INR&tn=Claim%20Cashback%20Now',
  },
  {
    id: 'conversation-anydesk',
    title: 'Multi-Turn Bank Support + AnyDesk Chat',
    badge: 'Escalation',
    scanType: 'conversation',
    description: 'WhatsApp chat escalating from polite greeting to screen-sharing.',
    payload: `Caller: Hello sir, I am calling from HDFC Bank KYC Department. Your account will be blocked today.
Victim: Why? I already submitted my PAN last year.
Caller: Server did not update. Please download AnyDesk from Play Store urgently within 10 minutes and share the 9-digit code. Do not tell anyone or disconnect.`,
  },
  {
    id: 'safe-coffee-qr',
    title: 'Legitimate Local Merchant QR',
    badge: 'Low Risk',
    scanType: 'qr',
    description: 'Standard merchant UPI QR without deceptive notes or impersonation.',
    payload: 'upi://pay?pa=sharmacoffee@okicici&pn=Sharma%20Coffee%20House&cu=INR',
  },
]
