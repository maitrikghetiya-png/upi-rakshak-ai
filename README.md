# 🛡️ UPI Rakshak AI
### Detect the manipulation. Understand the danger. Stop before you pay.

<p align="center">
  <strong>An AI-powered UPI fraud awareness and detection platform.</strong>
</p>

<p align="center">
  <a href="https://upi-rakshak-ai.netlify.app/">
    <img src="https://img.shields.io/badge/🌐_Live_Demo-Visit_App-00C853?style=for-the-badge" alt="Live Demo">
  </a>
  <a href="https://github.com/maitrikghetiya-png/upi-rakshak-ai">
    <img src="https://img.shields.io/badge/GitHub-Repository-181717?style=for-the-badge&logo=github" alt="GitHub">
  </a>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/AI-Google%20Gemini-4285F4?style=flat-square&logo=google" alt="Google Gemini">
  <img src="https://img.shields.io/badge/Frontend-React-61DAFB?style=flat-square&logo=react" alt="React">
  <img src="https://img.shields.io/badge/Language-TypeScript-3178C6?style=flat-square&logo=typescript" alt="TypeScript">
  <img src="https://img.shields.io/badge/Deployment-Netlify-00C7B7?style=flat-square&logo=netlify" alt="Netlify">
  <img src="https://img.shields.io/badge/Status-Active_Development-success?style=flat-square" alt="Status">
</p>

---

## 🚀 Overview

Digital payments have made transactions faster and easier, but they have also created opportunities for increasingly sophisticated social-engineering scams.

**UPI Rakshak AI** is an AI-powered fraud awareness platform designed to help users identify suspicious payment requests, understand potential scam patterns, and make more informed digital payment decisions.

The platform combines Google Gemini AI, contextual fraud detection rules, QR code analysis, and OCR technology to analyze potentially suspicious content.

Our goal is simple:

> Help users pause, understand the risk, and make safer digital payment decisions.

## ✨ Key Features

### 🤖 1. AI-Powered Fraud Detection
- Analyze suspicious SMS messages and text.
- Identify potential social-engineering patterns.
- Detect urgency, impersonation, and unusual payment requests.
- Generate understandable explanations of detected risks.
- Combine AI analysis with contextual detection rules.

### 📱 2. QR Code Analysis
- Upload QR code images for inspection.
- Decode QR content using jsQR.
- Analyze payment-related information for suspicious indicators.
- Help users understand potential payment risks.

### 🖼️ 3. Screenshot OCR Analysis
- Upload screenshots containing suspicious messages.
- Extract text using Tesseract.js.
- Analyze extracted content for potential scam patterns.

### 📊 4. Intelligent Risk Scoring
- Risk score out of 100.
- Risk classification and explanations.
- Context-aware fraud indicators.
- Clear distinction between AI-assisted and rules-only analysis.

### 🎮 5. Scam Awareness Simulator
- Interactive scam scenarios.
- Learn to recognize common fraud techniques.
- Understand how social engineering works.
- Improve awareness through practical examples.

### 🚨 6. Emergency Protection Center
Provides guidance when users encounter suspected payment fraud.

Includes guidance on:
- Contacting the bank through official channels.
- Calling India's cyber financial fraud helpline at **1930** if money has been lost.
- Reporting cybercrime through https://cybercrime.gov.in/.
- Preserving transaction details and evidence.
- Never sharing UPI PINs or OTPs.

### 📈 7. Dashboard & Reports
- View previous analyses.
- Track risk assessments.
- Review saved reports.
- Monitor detected suspicious patterns.

---

## 🧠 How It Works

```mermaid
flowchart TD
    A[User Input] --> B{Input Type}
    B --> C[Text Message]
    B --> D[QR Code Image]
    B --> E[Screenshot]

    C --> F[Text Analysis]
    D --> G[jsQR Decoder]
    E --> H[Tesseract OCR]

    G --> F
    H --> F

    F --> I[Contextual Fraud Rules]
    I --> J[Google Gemini AI]
    J --> K[Risk Scoring]
    K --> L[Risk Classification]
    L --> M[Explanation & Safety Guidance]
    M --> N[Dashboard & Reports]
```

## ⚙️ Technology Stack

| Technology | Purpose |
|---|---|
| React | Frontend user interface |
| TypeScript | Type-safe development |
| Vite | Frontend build tooling |
| Node.js | Backend runtime |
| Express.js | API and backend framework |
| Google Gemini API | AI-powered content analysis |
| Tesseract.js | Screenshot text extraction |
| jsQR | QR code decoding |
| SQLite | Database storage |
| Netlify | Deployment platform |

## 🏗️ Project Architecture

```text
upi-rakshak-ai/
│
├── src/
│   ├── components/       # Reusable UI components
│   ├── pages/            # Application pages
│   ├── lib/              # Frontend analysis utilities
│   ├── services/         # Frontend service logic
│   └── ...
│
├── server/
│   ├── src/              # Backend source code
│   ├── ...               # API, fraud rules and services
│   └── .env.example      # Environment template
│
├── netlify/
│   └── functions/        # Netlify serverless functions
│
├── public/               # Static assets
├── netlify.toml          # Netlify configuration
├── package.json
├── tsconfig.json
└── README.md
```

*Directory descriptions are indicative; see the repository for the actual implementation.*

## 💻 Getting Started

### Prerequisites

Make sure you have installed:

- Node.js (compatible with your project's dependencies)
- npm
- Git
- Google Gemini API key

### 1. Clone the repository

```bash
git clone https://github.com/maitrikghetiya-png/upi-rakshak-ai.git
```

### 2. Navigate to the project

```bash
cd upi-rakshak-ai
```

### 3. Install frontend dependencies

```bash
npm install
```

### 4. Configure environment variables

Check the existing environment templates in the project.

Configure your Gemini API key in the backend environment file.

Example:

```env
GEMINI_API_KEY=your_gemini_api_key
GEMINI_MODEL=gemini-3.5-flash-lite
GEMINI_FALLBACK_MODEL=gemini-3.8-flash
```

**Security:** Never commit `.env` files or expose API keys in frontend code.

### 5. Install backend dependencies

```bash
cd server
npm install
```

### 6. Run locally

Follow the project's configured development scripts.

For a traditional local Express development setup, start the backend:

```bash
cd server
npm start
```

In a separate terminal, start the frontend:

```bash
cd upi-rakshak-ai
npm run dev
```

Open the local Vite URL shown in your terminal, typically:

```text
http://localhost:5173
```

*If using the Netlify Functions configuration locally, use the project's Netlify development workflow instead of starting a separate production server.*

---

## 🌐 Live Deployment

**Try UPI Rakshak AI:**

https://upi-rakshak-ai.netlify.app/

The project is configured for a combined Netlify deployment using the frontend build and serverless functions.

For production deployment:

1. Connect the GitHub repository to Netlify.
2. Configure the required build settings.
3. Add backend environment variables in Netlify.
4. Deploy the application.
5. Verify API functionality and database persistence.

Never expose Gemini API credentials through public frontend environment variables.

## 🔐 Security & Responsible Use

UPI Rakshak AI is designed as a fraud awareness and risk assessment tool.

Important principles:

- AI predictions are not definitive proof of fraud.
- A low-risk result does
