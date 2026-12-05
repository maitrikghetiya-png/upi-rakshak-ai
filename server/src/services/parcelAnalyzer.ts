import type { RuleSignal } from '../types.js'

export interface DeliveryContextAnswers {
  placedOrder?: 'yes' | 'no' | 'unsure'
  orderPaymentType?: 'cod' | 'prepaid' | 'unsure'
  paymentChannel?: 'official_app' | 'external_qr' | 'unsure'
  merchantScreen?: 'verified_merchant' | 'personal_or_unknown' | 'not_checked'
}

export interface ParcelAnalysisResult {
  isDeliveryContext: boolean
  isDeliveryPaymentContext: boolean
  signals: RuleSignal[]
}

const DELIVERY_BRAND_REGEX =
  /\b(meesho|amazon|flipkart|myntra|ajio|snapdeal|delhivery|blue\s*dart|dtdc|ecom\s*express|shadowfax|xpressbees|ekart|india\s*post|fedex|dhl)\b/i

const DELIVERY_EVENT_REGEX =
  /\b(out\s*for\s*delivery|arriving\s*today|delivery\s*attempt|delivery\s*agent|delivery\s*partner|delivery\s*boy|rider\s*app|awb|tracking\s*(id|no|number)|consignment|parcel|shipment)\b/i

const EXTERNAL_QR_OR_UPI_PAYMENT_REGEX =
  /\b(pay\s*(rs\.?|inr|₹)?\s*[\d,.]+\s*(via|through|by|using)?\s*upi|scan(ning)?\s*(the\s*)?qr(\s*code)?|qr\s*code\s*on\s*(the\s*)?rider|pay\s*by\s*qr|send\s*(rs\.?|inr|₹)?\s*[\d,.]+\s*(on|via)\s*upi)\b/i

const GENERIC_PAYMENT_REQUEST_REGEX =
  /\b(pay\s*(rs\.?|inr|₹)?\s*[\d,.]+|collect\s*request|transfer\s*(rs\.?|inr|₹)?\s*[\d,.]+|cod\s*amount)\b/i

const PERSONAL_UPI_HINT_REGEX =
  /\b[a-z0-9._-]+@(okaxis|okicici|oksbi|okhdfcbank|ybl|ibl|paytm|axl)\b/i

const ALREADY_PAID_CONFLICT_REGEX =
  /\b(already\s*paid|prepaid\s*order|pay\s*again|extra\s*charge|double\s*payment)\b/i

const UNEXPECTED_ORDER_REGEX =
  /\b(didn'?t\s*order|never\s*ordered|unknown\s*parcel|unexpected\s*parcel)\b/i

const AGENT_PHONE_REGEX =
  /\b(contact\s*(the\s*)?(delivery\s*)?(agent|rider|executive)\s*(at|on)|call\s*(the\s*)?(rider|delivery)\s*(at|on))\b/i

const PRESSURE_TO_PAY_REGEX =
  /\b(pay\s*immediately|pay\s*now\s*to\s*receive|parcel\s*will\s*be\s*(returned|cancelled)|last\s*attempt|today\s*only)\b/i

export function analyzeParcelDeliveryContext(
  input: string,
  answers?: DeliveryContextAnswers,
): ParcelAnalysisResult {
  const signals: RuleSignal[] = []

  const brandMatch = input.match(DELIVERY_BRAND_REGEX)
  const eventMatch = input.match(DELIVERY_EVENT_REGEX)
  const qrUpiMatch = input.match(EXTERNAL_QR_OR_UPI_PAYMENT_REGEX)
  const genericPayMatch = input.match(GENERIC_PAYMENT_REQUEST_REGEX)
  const personalUpiMatch = input.match(PERSONAL_UPI_HINT_REGEX)
  const alreadyPaidMatch = input.match(ALREADY_PAID_CONFLICT_REGEX)
  const unexpectedMatch = input.match(UNEXPECTED_ORDER_REGEX)
  const agentPhoneMatch = input.match(AGENT_PHONE_REGEX)
  const pressureMatch = input.match(PRESSURE_TO_PAY_REGEX)

  const isDeliveryContext = Boolean(brandMatch || eventMatch)
  const hasPaymentRequest = Boolean(qrUpiMatch || genericPayMatch)
  const isDeliveryPaymentContext = isDeliveryContext && hasPaymentRequest

  // Only trigger PARCEL_DELIVERY_UPI_PAYMENT_RISK when delivery context + external QR/UPI payment instruction combine
  if (isDeliveryContext && qrUpiMatch) {
    const evidenceParts = [
      brandMatch?.[0],
      eventMatch?.[0],
      qrUpiMatch[0],
      agentPhoneMatch?.[0],
    ].filter(Boolean)

    signals.push({
      signalKey: 'PARCEL_DELIVERY_UPI_PAYMENT_RISK',
      title: 'Parcel Delivery / Rider QR UPI Payment Request',
      category: 'Parcel / COD Delivery Scam Pattern',
      severity: 'medium',
      weight: 42,
      tactic: 'External QR Payment Hook',
      evidence: evidenceParts.join(' | '),
      explanation:
        'Delivery messages asking you to pay via an external rider QR code or UPI outside the official shopping app are a common COD scam pattern—especially if you did not place the order or already paid.',
    })
  } else if (isDeliveryContext && genericPayMatch && (agentPhoneMatch || pressureMatch || personalUpiMatch)) {
    signals.push({
      signalKey: 'PARCEL_DELIVERY_UPI_PAYMENT_RISK',
      title: 'Delivery Payment Request Requiring Verification',
      category: 'Parcel / COD Delivery Scam Pattern',
      severity: 'medium',
      weight: 34,
      tactic: 'Unverified Delivery Payment',
      evidence: [brandMatch?.[0], eventMatch?.[0], genericPayMatch[0]].filter(Boolean).join(' | '),
      explanation:
        'A delivery notification is requesting payment alongside an unverified agent contact or urgency. Verify inside the official shopping app before paying.',
    })
  }

  if (isDeliveryContext && agentPhoneMatch) {
    signals.push({
      signalKey: 'parcel_agent_phone_contact',
      title: 'Unverified Delivery Agent Contact Prompt',
      category: 'Parcel / COD Delivery Scam Pattern',
      severity: 'low',
      weight: 10,
      evidence: agentPhoneMatch[0],
      explanation:
        'Scammers include a direct phone number for a "delivery agent" to bypass official shopping app support.',
    })
  }

  if (isDeliveryContext && personalUpiMatch) {
    signals.push({
      signalKey: 'parcel_personal_upi_handle',
      title: `Personal-Style UPI Handle in Delivery Message (${personalUpiMatch[0]})`,
      category: 'Unverified Merchant Handle',
      severity: 'medium',
      weight: 22,
      evidence: personalUpiMatch[0],
      explanation:
        'Authorized e-commerce COD payments normally display a verified merchant name rather than a personal handle.',
    })
  }

  if (isDeliveryContext && alreadyPaidMatch) {
    signals.push({
      signalKey: 'parcel_already_paid_conflict',
      title: 'Payment Requested for an Already-Paid / Prepaid Order',
      category: 'Parcel / COD Delivery Scam Pattern',
      severity: 'high',
      weight: 40,
      tactic: 'Double-Charge Fraud',
      evidence: alreadyPaidMatch[0],
      explanation:
        'If an order was already prepaid, a rider or message demanding another UPI payment is fraudulent.',
    })
  }

  if (isDeliveryContext && unexpectedMatch) {
    signals.push({
      signalKey: 'parcel_unexpected_order',
      title: 'Unexpected / Unordered Parcel Payment Demand',
      category: 'Parcel / COD Delivery Scam Pattern',
      severity: 'high',
      weight: 38,
      evidence: unexpectedMatch[0],
      explanation:
        'Never pay for a parcel you never ordered—fraudsters ship empty/junk boxes or fake AWB alerts to collect COD.',
    })
  }

  if (isDeliveryContext && pressureMatch) {
    signals.push({
      signalKey: 'parcel_immediate_payment_pressure',
      title: 'Pressure to Pay Immediately to Receive Parcel',
      category: 'Urgency Coercion',
      severity: 'medium',
      weight: 18,
      tactic: 'Artificial Urgency',
      evidence: pressureMatch[0],
      explanation:
        'Rushing you to pay before checking your official order history is a common delivery scam tactic.',
    })
  }

  // Contextual user answer adjustments (when provided)
  if (answers && isDeliveryPaymentContext) {
    if (answers.placedOrder === 'no') {
      signals.push({
        signalKey: 'context_order_not_placed',
        title: 'User Confirmed: Order Was Never Placed',
        category: 'Contextual Verification',
        severity: 'high',
        weight: 45,
        evidence: 'User answered: Did not place this order',
        explanation:
          'You confirmed you never placed this order. Paying for an unordered COD parcel is a high-risk scam.',
      })
    }
    if (answers.orderPaymentType === 'prepaid') {
      signals.push({
        signalKey: 'context_order_already_prepaid',
        title: 'User Confirmed: Order Is Already Prepaid',
        category: 'Contextual Verification',
        severity: 'high',
        weight: 45,
        evidence: 'User answered: Order is already prepaid',
        explanation:
          'You confirmed this order is already prepaid. Any request to pay again via UPI/QR is fraudulent.',
      })
    }
    if (answers.paymentChannel === 'external_qr') {
      signals.push({
        signalKey: 'context_external_qr_channel',
        title: 'User Confirmed: External QR Requested Outside Official App',
        category: 'Contextual Verification',
        severity: 'medium',
        weight: 20,
        evidence: 'User answered: External QR code outside official app',
        explanation:
          'Paying via an external QR instead of inside the official shopping app increases impersonation risk.',
      })
    }
    if (answers.merchantScreen === 'personal_or_unknown') {
      signals.push({
        signalKey: 'context_personal_merchant_screen',
        title: 'User Confirmed: UPI Screen Shows Personal / Unknown Payee',
        category: 'Contextual Verification',
        severity: 'high',
        weight: 35,
        evidence: 'User answered: UPI screen does not show expected authorised merchant',
        explanation:
          'If your UPI app shows a personal name instead of the authorised merchant/courier, do NOT pay.',
      })
    }
  }

  return {
    isDeliveryContext,
    isDeliveryPaymentContext,
    signals,
  }
}
