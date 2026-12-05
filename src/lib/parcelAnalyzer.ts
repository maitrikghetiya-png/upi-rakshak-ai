import type { FraudIndicator } from '@/types/fraud'

export interface DeliveryContextAnswers {
  placedOrder?: 'yes' | 'no' | 'unsure'
  orderPaymentType?: 'cod' | 'prepaid' | 'unsure'
  paymentChannel?: 'official_app' | 'external_qr' | 'unsure'
  merchantScreen?: 'verified_merchant' | 'personal_or_unknown' | 'not_checked'
}

export const DELIVERY_CONTEXT_QUESTIONS = [
  {
    key: 'placedOrder' as const,
    question: '1. Did you actually place this order?',
    options: [
      { value: 'yes', label: 'Yes, I placed it' },
      { value: 'no', label: 'No / Not sure I ordered' },
      { value: 'unsure', label: 'Need to check app' },
    ],
  },
  {
    key: 'orderPaymentType' as const,
    question: '2. Is the order Cash on Delivery or already prepaid?',
    options: [
      { value: 'cod', label: 'Cash on Delivery (COD)' },
      { value: 'prepaid', label: 'Already Prepaid' },
      { value: 'unsure', label: 'Not sure' },
    ],
  },
  {
    key: 'paymentChannel' as const,
    question:
      '3. Is payment requested inside the official shopping app or through an external QR code?',
    options: [
      { value: 'official_app', label: 'Inside official app' },
      { value: 'external_qr', label: 'External QR / UPI' },
      { value: 'unsure', label: 'Not sure' },
    ],
  },
  {
    key: 'merchantScreen' as const,
    question: '4. Does the UPI payment screen show the expected authorised merchant?',
    options: [
      { value: 'verified_merchant', label: 'Yes, authorised merchant' },
      { value: 'personal_or_unknown', label: 'No, personal / unknown name' },
      { value: 'not_checked', label: 'Have not checked' },
    ],
  },
]

const DELIVERY_BRAND_REGEX =
  /\b(meesho|amazon|flipkart|myntra|ajio|snapdeal|delhivery|blue\s*dart|dtdc|ecom\s*express|shadowfax|xpressbees|ekart|india\s*post|fedex|dhl)\b/i

const DELIVERY_EVENT_REGEX =
  /\b(out\s*for\s*delivery|arriving\s*today|delivery\s*attempt|delivery\s*agent|delivery\s*partner|delivery\s*boy|rider\s*app|awb|tracking\s*(id|no|number)|consignment|parcel|shipment)\b/i

const EXTERNAL_QR_OR_UPI_PAYMENT_REGEX =
  /\b(pay\s*(rs\.?|inr|₹)?\s*[\d,.]+\s*(via|through|by|using)?\s*upi|scan(ning)?\s*(the\s*)?qr(\s*code)?|qr\s*code\s*on\s*(the\s*)?rider|pay\s*by\s*qr|send\s*(rs\.?|inr|₹)?\s*[\d,.]+\s*(on|via)\s*upi)\b/i

const GENERIC_PAYMENT_REQUEST_REGEX =
  /\b(pay\s*(rs\.?|inr|₹)?\s*[\d,.]+|collect\s*request|transfer\s*(rs\.?|inr|₹)?\s*[\d,.]+|cod\s*amount)\b/i

const AGENT_PHONE_REGEX =
  /\b(contact\s*(the\s*)?(delivery\s*)?(agent|rider|executive)\s*(at|on)|call\s*(the\s*)?(rider|delivery)\s*(at|on))\b/i

export function analyzeParcelDeliveryLocal(
  input: string,
  answers?: DeliveryContextAnswers,
): {
  isDeliveryPaymentContext: boolean
  indicators: FraudIndicator[]
  scoreBoost: number
  tactics: string[]
} {
  const brandMatch = input.match(DELIVERY_BRAND_REGEX)
  const eventMatch = input.match(DELIVERY_EVENT_REGEX)
  const qrUpiMatch = input.match(EXTERNAL_QR_OR_UPI_PAYMENT_REGEX)
  const genericPayMatch = input.match(GENERIC_PAYMENT_REQUEST_REGEX)
  const agentPhoneMatch = input.match(AGENT_PHONE_REGEX)

  const isDeliveryContext = Boolean(brandMatch || eventMatch)
  const isDeliveryPaymentContext = isDeliveryContext && Boolean(qrUpiMatch || genericPayMatch)

  const indicators: FraudIndicator[] = []
  const tactics: string[] = []
  let scoreBoost = 0

  if (isDeliveryContext && qrUpiMatch) {
    scoreBoost += 42
    tactics.push('External QR Payment Hook')
    indicators.push({
      id: 'PARCEL_DELIVERY_UPI_PAYMENT_RISK',
      title: 'Parcel Delivery / Rider QR UPI Payment Request',
      detail:
        'Delivery messages asking you to pay via an external rider QR code or UPI outside the official shopping app are a common COD scam pattern—verify in your official shopping app before paying.',
      severity: 'medium',
      source: 'deterministic_rule',
      category: 'Parcel / COD Delivery Scam Pattern',
    })
  }

  if (isDeliveryContext && agentPhoneMatch) {
    scoreBoost += 10
    indicators.push({
      id: 'parcel_agent_phone_contact',
      title: 'Unverified Delivery Agent Contact Prompt',
      detail:
        'Includes a direct phone number for a delivery agent outside the official shopping app.',
      severity: 'low',
      source: 'deterministic_rule',
      category: 'Parcel / COD Delivery Scam Pattern',
    })
  }

  if (answers && isDeliveryPaymentContext) {
    if (answers.placedOrder === 'no') {
      scoreBoost += 45
      indicators.push({
        id: 'context_order_not_placed',
        title: 'User Confirmed: Order Was Never Placed',
        detail: 'Paying for an unordered COD parcel is a high-risk scam.',
        severity: 'high',
        source: 'deterministic_rule',
        category: 'Contextual Verification',
      })
    }
    if (answers.orderPaymentType === 'prepaid') {
      scoreBoost += 45
      indicators.push({
        id: 'context_order_already_prepaid',
        title: 'User Confirmed: Order Is Already Prepaid',
        detail: 'Requesting another UPI/QR payment on a prepaid order is fraudulent.',
        severity: 'high',
        source: 'deterministic_rule',
        category: 'Contextual Verification',
      })
    }
    if (answers.paymentChannel === 'external_qr') {
      scoreBoost += 20
      indicators.push({
        id: 'context_external_qr_channel',
        title: 'User Confirmed: External QR Outside Official App',
        detail: 'External QR payments bypass official marketplace protections.',
        severity: 'medium',
        source: 'deterministic_rule',
        category: 'Contextual Verification',
      })
    }
    if (answers.merchantScreen === 'personal_or_unknown') {
      scoreBoost += 35
      indicators.push({
        id: 'context_personal_merchant_screen',
        title: 'User Confirmed: Personal / Unknown UPI Payee',
        detail: 'UPI payment screen does not match the authorised merchant.',
        severity: 'high',
        source: 'deterministic_rule',
        category: 'Contextual Verification',
      })
    }
  }

  return { isDeliveryPaymentContext, indicators, scoreBoost, tactics }
}
