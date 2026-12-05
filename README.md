# UPI Rakshak AI — Check Before You Pay

**UPI Rakshak AI** is a pre-payment fraud shield built for Indian UPI users, elderly parents, students, and job seekers. It helps people spot social-engineering hooks—such as Digital Arrest threats, fake KYC deadlines, UPI PIN refund traps, lookalike links, and remote-access app demands—before any money or credentials are lost.

## Architecture
- **Frontend:** React + TypeScript + Vite + Tailwind CSS + Framer Motion + Recharts + `jsQR` (local QR decoding) + `tesseract.js` (local screenshot OCR).
- **Backend:** Node.js + Express + TypeScript + Zod + `@google/genai` (`gemini-3.5-flash-lite` with deterministic rule-only fallback).

## Local Setup

### 1. Backend
```bash
cd server
cp .env.example .env
# Set GEMINI_API_KEY and CORS_ORIGIN in server/.env
npm install
npm run build
npm start
```

### 2. Frontend
```bash
cp .env.example .env
# Set VITE_API_BASE_URL=http://localhost:8787 (or your deployed backend URL)
npm install
npm run dev
```

## Production Deployment
- **Frontend (Vercel):** Deploy the repository root (`npm run build`, output `dist/`). `vercel.json` handles SPA routing. Set `VITE_API_BASE_URL` to your deployed backend URL.
- **Backend (Render / Railway / Fly.io):** Deploy `server/` (`npm run build && npm start`). Set `GEMINI_API_KEY`, `GEMINI_MODEL=gemini-3.5-flash-lite`, `CORS_ORIGIN=<your-frontend-origin>`, and optionally `GOOGLE_SAFE_BROWSING_API_KEY`.
