import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { RakshakProvider } from '@/context/RakshakContext'
import { ConversationAnalyzerPage } from '@/pages/ConversationAnalyzerPage'
import { DashboardPage } from '@/pages/DashboardPage'
import { EmergencyPage } from '@/pages/EmergencyPage'
import { FraudReportPage } from '@/pages/FraudReportPage'
import { LandingPage } from '@/pages/LandingPage'
import { MessageScannerPage } from '@/pages/MessageScannerPage'
import { PrivacyAboutPage } from '@/pages/PrivacyAboutPage'
import { QrScannerPage } from '@/pages/QrScannerPage'
import { ScamSimulatorPage } from '@/pages/ScamSimulatorPage'
import { UrlScannerPage } from '@/pages/UrlScannerPage'

export function App() {
  return (
    <RakshakProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/dashboard" element={<DashboardPage />} />
          <Route path="/scan/message" element={<MessageScannerPage />} />
          <Route path="/scan/qr" element={<QrScannerPage />} />
          <Route path="/scan/url" element={<UrlScannerPage />} />
          <Route path="/scan/conversation" element={<ConversationAnalyzerPage />} />
          <Route path="/report" element={<FraudReportPage />} />
          <Route path="/report/:id" element={<FraudReportPage />} />
          <Route path="/simulator" element={<ScamSimulatorPage />} />
          <Route path="/emergency" element={<EmergencyPage />} />
          <Route path="/privacy" element={<PrivacyAboutPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </RakshakProvider>
  )
}

export default App
