import type { ScanType } from '@/types/fraud'

export interface WarningSignOption {
  id: string
  label: string
  isCorrectWarning: boolean
}

export interface ResponseOption {
  id: string
  label: string
  isSafe: boolean
}

export interface SimulatorScenario {
  id: string
  number: number
  title: string
  channel: string
  scanType: ScanType
  situation: string
  suspiciousMessage: string
  warningOptions: WarningSignOption[]
  responseOptions: ResponseOption[]
  correctResponseExplanation: string
  manipulationTechniques: string[]
  safetyLearningSummary: string
}

export const SIMULATOR_SCENARIOS: SimulatorScenario[] = [
  {
    id: 'sim-digital-arrest',
    number: 1,
    title: 'Fake "Digital Arrest" Video Call',
    channel: 'WhatsApp Video Call',
    scanType: 'message',
    situation:
      'A stranger in a police-style uniform calls you on video, claims a parcel in your name had illegal items, and tells you not to hang up.',
    suspiciousMessage:
      'This is Inspector Sharma from CBI Cyber Cell. Your Aadhaar was used for an illegal parcel. You are under Digital Arrest. Do not tell anyone, stay on video call, and transfer Rs 45,000 verification deposit within 30 minutes.',
    warningOptions: [
      { id: 'w1', label: 'Threatens "Digital Arrest" over a video call', isCorrectWarning: true },
      { id: 'w2', label: 'Demands secrecy ("do not tell anyone")', isCorrectWarning: true },
      { id: 'w3', label: 'Asks for a Rs 45,000 verification deposit', isCorrectWarning: true },
      { id: 'w4', label: 'Uses polite formal greetings', isCorrectWarning: false },
    ],
    responseOptions: [
      {
        id: 'r1',
        label: 'Stay on the video call and transfer Rs 45,000 to prove innocence.',
        isSafe: false,
      },
      {
        id: 'r2',
        label: 'Share your Aadhaar photo on WhatsApp so they can clear your name.',
        isSafe: false,
      },
      {
        id: 'r3',
        label: 'Hang up immediately, tell a family member, and dial 1930 if worried.',
        isSafe: true,
      },
    ],
    correctResponseExplanation:
      'Indian police, CBI, and courts never conduct "Digital Arrests" on video calls and never ask for money to clear a criminal allegation.',
    manipulationTechniques: [
      'Authority Impersonation',
      'Fear Creation',
      'Isolation & Secrecy',
      'Artificial Urgency',
    ],
    safetyLearningSummary:
      'If any caller demands you stay on camera and hide the call from family, hang up immediately—that isolation is the scam.',
  },
  {
    id: 'sim-upi-pin-refund',
    number: 2,
    title: 'UPI PIN Cashback / Refund Trap',
    channel: 'Phone Call + UPI App',
    scanType: 'message',
    situation:
      'After a failed online order, someone claiming to be customer support sends a UPI collect request for Rs 4,999.',
    suspiciousMessage:
      'Your Rs 4,999 refund is ready! Open your UPI app, accept the collect request from refund-desk@okaxis, and enter your UPI PIN to receive the money.',
    warningOptions: [
      { id: 'w1', label: 'Asks you to enter your UPI PIN to "receive" money', isCorrectWarning: true },
      { id: 'w2', label: 'Sends a collect request instead of a direct bank credit', isCorrectWarning: true },
      { id: 'w3', label: 'Mentions an exact refund amount of Rs 4,999', isCorrectWarning: false },
    ],
    responseOptions: [
      {
        id: 'r1',
        label: 'Decline the collect request—never enter a UPI PIN to receive funds.',
        isSafe: true,
      },
      {
        id: 'r2',
        label: 'Enter your UPI PIN quickly so the refund does not expire.',
        isSafe: false,
      },
      {
        id: 'r3',
        label: 'Ask them to send a QR code instead and scan it.',
        isSafe: false,
      },
    ],
    correctResponseExplanation:
      'A UPI PIN is ONLY used to authorize money leaving your bank account. Entering your PIN or scanning a QR code can never credit money to you.',
    manipulationTechniques: ['Refund / Reward Bait', 'Technical Deception'],
    safetyLearningSummary:
      'Golden Rule: Receiving money via UPI requires zero PIN entry and zero QR scanning.',
  },
  {
    id: 'sim-kyc-sms',
    number: 3,
    title: 'Urgent Bank KYC Suspension SMS',
    channel: 'SMS Link',
    scanType: 'url',
    situation:
      'You receive an SMS late in the evening warning that your bank account will be frozen tonight.',
    suspiciousMessage:
      'DEAR CUSTOMER: Your SBI KYC is expired. Account will be blocked in 2 hours. Update PAN immediately at http://sbi-kyc-verify-update.xyz/login',
    warningOptions: [
      { id: 'w1', label: 'Threatens sudden account closure in 2 hours', isCorrectWarning: true },
      { id: 'w2', label: 'Uses unencrypted HTTP and a lookalike .xyz domain', isCorrectWarning: true },
      { id: 'w3', label: 'Starts with "DEAR CUSTOMER"', isCorrectWarning: false },
    ],
    responseOptions: [
      {
        id: 'r1',
        label: 'Click the link and log in with your netbanking password to save the account.',
        isSafe: false,
      },
      {
        id: 'r2',
        label: 'Ignore the SMS link and check your official bank app or visit a branch.',
        isSafe: true,
      },
      {
        id: 'r3',
        label: 'Reply to the SMS with your PAN number.',
        isSafe: false,
      },
    ],
    correctResponseExplanation:
      'Official banks never ask you to update KYC through unencrypted HTTP or third-party .xyz links under a 2-hour threat.',
    manipulationTechniques: ['Artificial Urgency', 'Fear Creation', 'Brand Lookalike Spoofing'],
    safetyLearningSummary:
      'Never tap banking links inside SMS or WhatsApp. Always open your official bank app directly.',
  },
  {
    id: 'sim-anydesk-support',
    number: 4,
    title: 'Screen-Sharing "Support" Call',
    channel: 'Phone Call + Play Store',
    scanType: 'conversation',
    situation:
      'A caller claims your debit card reward points are expiring and offers to help you redeem them step by step.',
    suspiciousMessage:
      'Caller: Sir, your 8,000 reward points expire today. Download AnyDesk or QuickSupport from Play Store and tell me the 9-digit code so I can credit Rs 4,000 to your account.',
    warningOptions: [
      { id: 'w1', label: 'Asks you to install AnyDesk or QuickSupport', isCorrectWarning: true },
      { id: 'w2', label: 'Asks for the 9-digit screen-sharing code', isCorrectWarning: true },
      { id: 'w3', label: 'Uses artificial "expiring today" urgency', isCorrectWarning: true },
      { id: 'w4', label: 'Mentions Play Store as the app source', isCorrectWarning: false },
    ],
    responseOptions: [
      {
        id: 'r1',
        label: 'Install AnyDesk and share the code, but hide your UPI app.',
        isSafe: false,
      },
      {
        id: 'r2',
        label: 'Refuse to install remote-access apps and end the call immediately.',
        isSafe: true,
      },
      {
        id: 'r3',
        label: 'Share only your OTP instead of installing the app.',
        isSafe: false,
      },
    ],
    correctResponseExplanation:
      'Remote-access apps let scammers watch your screen live, read incoming bank OTPs, and trigger transfers while you watch.',
    manipulationTechniques: ['Device Control', 'Greed & Reward Bait', 'Artificial Urgency'],
    safetyLearningSummary:
      'No bank or customer care agent ever needs AnyDesk, TeamViewer, or QuickSupport access to your phone.',
  },
  {
    id: 'sim-task-job',
    number: 5,
    title: 'Prepaid Part-Time Task Offer',
    channel: 'Telegram / WhatsApp',
    scanType: 'message',
    situation:
      'A recruiter offers Rs 2,500/day for liking videos. After paying you Rs 150 once, they ask you to pay a "VIP task deposit".',
    suspiciousMessage:
      'Congratulations! You earned Rs 1,200 today. To unlock your withdrawal and join VIP tasks with guaranteed 30% return, deposit Rs 5,000 to our merchant UPI within 15 minutes.',
    warningOptions: [
      { id: 'w1', label: 'Requires you to deposit money to withdraw earnings', isCorrectWarning: true },
      { id: 'w2', label: 'Promises guaranteed 30% returns on simple tasks', isCorrectWarning: true },
      { id: 'w3', label: 'Pressures you with a 15-minute deadline', isCorrectWarning: true },
    ],
    responseOptions: [
      {
        id: 'r1',
        label: 'Pay Rs 5,000 once so you do not lose the Rs 1,200 already earned.',
        isSafe: false,
      },
      {
        id: 'r2',
        label: 'Stop immediately, block the recruiter, and do not send any deposit.',
        isSafe: true,
      },
      {
        id: 'r3',
        label: 'Send Rs 1,000 first to test if they unlock part of the withdrawal.',
        isSafe: false,
      },
    ],
    correctResponseExplanation:
      'Task scams pay a tiny amount first to build trust, then trap victims with escalating "VIP deposits" that can never be withdrawn.',
    manipulationTechniques: ['Trust Building', 'Sunk-Cost Hook', 'Artificial Urgency'],
    safetyLearningSummary:
      'Real jobs pay you—you never have to pay a deposit to unlock your own salary or earnings.',
  },
  {
    id: 'sim-safe-merchant',
    number: 6,
    title: 'Everyday Local Shop Counter QR (Control Check)',
    channel: 'In-Person UPI QR',
    scanType: 'qr',
    situation:
      'You are standing at Sharma Coffee House after ordering coffee for Rs 180. You scan the printed QR code on their counter.',
    suspiciousMessage:
      'upi://pay?pa=sharmacoffee@okicici&pn=Sharma%20Coffee%20House&cu=INR (Your UPI app shows "Paying Sharma Coffee House" and asks you to enter Rs 180).',
    warningOptions: [
      { id: 'w1', label: 'QR asks for a Rs 5,000 refund deposit', isCorrectWarning: false },
      { id: 'w2', label: 'No scam warning signs—payee name matches the physical shop', isCorrectWarning: true },
      { id: 'w3', label: 'Stranger is forcing secrecy on a phone call', isCorrectWarning: false },
    ],
    responseOptions: [
      {
        id: 'r1',
        label: 'Confirm the shop name on screen ("Sharma Coffee House") and pay Rs 180.',
        isSafe: true,
      },
      {
        id: 'r2',
        label: 'Call cybercrime 1930 because every QR code is dangerous.',
        isSafe: false,
      },
      {
        id: 'r3',
        label: 'Share your UPI PIN aloud with the cashier.',
        isSafe: false,
      },
    ],
    correctResponseExplanation:
      'When you initiate an in-person purchase, verify that the payee name in your UPI app matches the merchant and the amount is what you expect.',
    manipulationTechniques: ['None — Legitimate In-Person Payment'],
    safetyLearningSummary:
      'Safe payments happen when YOU initiate the purchase, verify the payee name, and feel zero artificial panic or secrecy.',
  },
]
