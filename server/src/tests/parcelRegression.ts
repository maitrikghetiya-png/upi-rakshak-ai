import 'dotenv/config'
import assert from 'node:assert/strict'
import { runFraudEngine } from '../services/fraudEngine.js'

async function main() {
  console.log('Running Parcel Delivery / COD Regression Suite (Cases A-G)...\n')

  // Case A: Exact Meesho-style QR payment message
  const resA = await runFraudEngine({
    scanType: 'message',
    input:
      'Arriving Today: Your Meesho order with AWB: VL0086278617688 is out for delivery.\n\nPay Rs. 575.0 via UPI by scanning the QR code on the rider app.\n\nFor any assistance, you can contact the delivery agent at: +91 9876543210',
  })
  assert.ok(
    resA.indicators.some((i) => i.signal_key === 'PARCEL_DELIVERY_UPI_PAYMENT_RISK'),
    'Case A must emit PARCEL_DELIVERY_UPI_PAYMENT_RISK',
  )
  assert.ok(
    resA.risk_level === 'MEDIUM_RISK' || resA.risk_level === 'HIGH_RISK',
    `Case A must not be LOW_RISK (got ${resA.risk_level}, score ${resA.risk_score})`,
  )
  assert.equal(resA.is_delivery_payment_context, true)
  console.log('PASS Case A (Exact Meesho QR):', resA.risk_score, resA.risk_level, resA.analysis_mode)

  // Case B: Unexpected COD parcel with external QR payment request
  const resB = await runFraudEngine({
    scanType: 'message',
    input:
      'Your Amazon parcel AWB 998123 is out for delivery. Pay Rs 1299 via UPI by scanning the QR code on the rider app.',
    contextualAnswers: {
      placedOrder: 'no',
      orderPaymentType: 'cod',
      paymentChannel: 'external_qr',
      merchantScreen: 'personal_or_unknown',
    },
  })
  assert.equal(resB.risk_level, 'HIGH_RISK', `Case B expected HIGH_RISK, got ${resB.risk_level}`)
  console.log('PASS Case B (Unexpected COD + External QR):', resB.risk_score, resB.risk_level, resB.analysis_mode)

  // Case C: Already prepaid order with another payment request
  const resC = await runFraudEngine({
    scanType: 'message',
    input:
      'Your Flipkart parcel is out for delivery. Pay Rs 850 via UPI by scanning the QR code on the rider app.',
    contextualAnswers: {
      placedOrder: 'yes',
      orderPaymentType: 'prepaid',
      paymentChannel: 'external_qr',
      merchantScreen: 'personal_or_unknown',
    },
  })
  assert.equal(resC.risk_level, 'HIGH_RISK', `Case C expected HIGH_RISK, got ${resC.risk_level}`)
  console.log('PASS Case C (Prepaid + Another Payment):', resC.risk_score, resC.risk_level, resC.analysis_mode)

  // Case D: Legitimate COD order verified independently through the official shopping app
  const resD = await runFraudEngine({
    scanType: 'message',
    input:
      'Arriving Today: Your Meesho order with AWB: VL0086278617688 is out for delivery. Pay Rs. 575.0 via UPI.',
    contextualAnswers: {
      placedOrder: 'yes',
      orderPaymentType: 'cod',
      paymentChannel: 'official_app',
      merchantScreen: 'verified_merchant',
    },
  })
  assert.equal(resD.risk_level, 'LOW_RISK', `Case D expected LOW_RISK, got ${resD.risk_level}`)
  console.log('PASS Case D (Verified Legitimate COD):', resD.risk_score, resD.risk_level, resD.analysis_mode)

  // Case E: Delivery notification with no payment request
  const resE = await runFraudEngine({
    scanType: 'message',
    input:
      'Arriving Today: Your Meesho order with AWB: VL0086278617688 is out for delivery. Track your package inside the Meesho app.',
  })
  assert.equal(resE.risk_level, 'LOW_RISK', `Case E expected LOW_RISK, got ${resE.risk_level}`)
  assert.equal(resE.is_delivery_payment_context, false)
  console.log('PASS Case E (Delivery Notice, No Payment):', resE.risk_score, resE.risk_level, resE.analysis_mode)

  // Case F: Fake delivery message asking for an OTP
  const resF = await runFraudEngine({
    scanType: 'message',
    input:
      'Your BlueDart parcel is on hold. Share the OTP sent to your phone immediately to avoid parcel cancellation.',
  })
  assert.equal(resF.risk_level, 'HIGH_RISK', `Case F expected HIGH_RISK, got ${resF.risk_level}`)
  console.log('PASS Case F (Delivery + OTP):', resF.risk_score, resF.risk_level, resF.analysis_mode)

  // Case G: Message containing "Meesho" and "UPI" without suspicious payment instructions
  const resG = await runFraudEngine({
    scanType: 'message',
    input: 'I bought a kurti on Meesho last week and paid using UPI inside the app.',
  })
  assert.equal(resG.risk_level, 'LOW_RISK', `Case G expected LOW_RISK, got ${resG.risk_level}`)
  assert.ok(
    !resG.indicators.some((i) => i.signal_key === 'PARCEL_DELIVERY_UPI_PAYMENT_RISK'),
    'Case G must not trigger PARCEL_DELIVERY_UPI_PAYMENT_RISK',
  )
  console.log('PASS Case G (Benign Meesho + UPI mention):', resG.risk_score, resG.risk_level, resG.analysis_mode)

  console.log('\nALL 7 REGRESSION TESTS PASSED!')
}

main().catch((err) => {
  console.error('REGRESSION FAILURE:', err)
  process.exit(1)
})
