# MediMate AI

A full-stack healthcare adherence, symptom preparation, live video doctor consultation, and disease awareness web app built with React 19, TypeScript, Tailwind CSS v4, Express, WebSockets (WebRTC signaling), Firebase Firestore/Auth, and the `@google/genai` SDK.

## Key Capabilities

- **Dual Patient & Clinician Portals**: Instant 1-tap Demo Mode for both patients and doctors, plus optional Google Sign-In backed by Firebase Firestore.
- **Light & Dark Theme + Bilingual UI (English & हिन्दी)**: Crisp ocean-teal Light Mode and deep midnight Dark Mode, paired with instant English/Hindi switching across navigation, consultations, awareness sheets, and AI guidance.
- **Live Video Connect with Personal Doctor**: Peer-to-peer WebRTC audio/video consultation room (`/ws/video` signaling) with live in-call chat and Jitsi backup room support.
- **Disease Awareness & Prevention Guide**: AI-generated public health briefs with early signs, prevention steps, myths vs. facts, read-aloud audio, and printable summaries.
- **Interactive Patient Track Graph**: Animated 7-day dose adherence bars, trend curve, time-of-day slot completion, and visit risk overview shared across patient and clinician views.
- **Symptom Checker & AI Doctor Prep**: Analyzes everyday symptom descriptions using server-side Gemini calls to generate a risk tier, specialist referrals, missing details, warning signs, and a printable visit brief.
- **Nearby Hospitals & Visit Tracking**: Google Maps-grounded clinic lookup (with automatic Gemini directory fallback) and medical appointment tracking with one-click doctor approvals and timing shifts.
- **Medicine Tracker & AI Health Guide**: Time-of-day medication schedule (`Morning`, `Afternoon`, `Evening`, `Bedtime`), adherence logging, date-wise health history, and a non-diagnostic AI chat guide.

## Repository Structure

```text
├── api/                                # Thin Vercel Serverless Function entrypoints
│   ├── _handlers.ts                    # Barrel re-exporting handlers from server/
│   ├── health.ts                       # GET /api/health
│   ├── chat.ts                         # POST /api/chat
│   ├── awareness/generate.ts           # POST /api/awareness/generate
│   ├── hospitals/nearby.ts             # POST /api/hospitals/nearby
│   ├── symptoms/analyze.ts             # POST /api/symptoms/analyze
│   └── video/room.ts                   # GET /api/video/room
├── server/                             # Modular Express & Serverless backend
│   ├── handlers/
│   │   ├── awareness.ts                # Disease awareness brief handler
│   │   ├── chat.ts                     # AI Health Companion chat handler
│   │   ├── hospitals.ts                # Nearby hospitals & Maps grounding handler
│   │   ├── symptoms.ts                 # Symptom triage & doctor prep handler
│   │   └── system.ts                   # Health & video room info handlers
│   ├── http/
│   │   └── expressAdapter.ts           # Express /api middleware + Vercel adapter
│   ├── lib/
│   │   ├── gemini.ts                   # Gemini client, retries, timeouts & error formatting
│   │   └── security.ts                 # Rate limiter, security headers & URL sanitization
│   └── videoSignaling.ts               # WebSocket signaling server for /ws/video
├── docs/
│   └── security_spec.md                # Firestore security model & access specification
├── src/
│   ├── components/
│   │   ├── auth/
│   │   │   ├── index.ts
│   │   │   └── LoginPortal.tsx         # Dual patient & clinician login portal
│   │   ├── doctor/
│   │   │   ├── index.ts
│   │   │   ├── types.ts                # Shared clinician bundle & badge helpers
│   │   │   ├── DoctorAdminPanel.tsx    # Clinician workspace orchestrator
│   │   │   ├── PatientDirectorySidebar.tsx
│   │   │   ├── AppointmentApprovalSection.tsx
│   │   │   ├── CareSuggestionsSection.tsx
│   │   │   └── PatientHistorySection.tsx
│   │   ├── layout/
│   │   │   ├── index.ts
│   │   │   ├── Sidebar.tsx             # Desktop navigation sidebar
│   │   │   ├── MobileDrawer.tsx        # Responsive mobile navigation drawer
│   │   │   └── TopBar.tsx              # Header breadcrumb, theme switch & CTA
│   │   ├── patient/
│   │   │   ├── index.ts                # Barrel exports for patient workspace views
│   │   │   ├── DashboardView.tsx       # Patient overview, KPIs & today's dose schedule
│   │   │   ├── SymptomCheckerView.tsx  # Guided symptom & severity entry form
│   │   │   ├── DoctorPrepView.tsx      # Printable visit brief & question checklist
│   │   │   ├── HospitalsAppointmentsView.tsx # Nearby care search & appointment tracker
│   │   │   ├── DoctorVideoConnectView.tsx    # Patient personal doctor video consult view
│   │   │   ├── DiseaseAwarenessView.tsx      # Disease awareness generator & TTS reader
│   │   │   ├── AiChatbotView.tsx       # Context-aware non-diagnostic AI chat guide
│   │   │   ├── MedicineTrackerView.tsx # Prescription schedule & dose history log
│   │   │   ├── HealthHistoryView.tsx   # Chronological timeline of reports & logs
│   │   │   └── ProfileModal.tsx        # Editable personal details modal
│   │   └── shared/
│   │       ├── index.ts
│   │       ├── ErrorBoundary.tsx       # App-wide error boundary
│   │       ├── LanguageToggle.tsx      # English / हिन्दी switcher
│   │       ├── ThemeToggle.tsx         # Light / Dark mode switcher
│   │       ├── PatientTrackChart.tsx   # Interactive 7-day adherence & risk graph
│   │       └── VideoConsultRoom.tsx    # WebRTC video + real-time consult chat room
│   ├── config/
│   │   └── navigation.ts               # Patient navigation items & storage keys
│   ├── data/
│   │   └── demoData.ts                 # Built-in demonstration patient & clinician dataset
│   ├── hooks/
│   │   ├── index.ts
│   │   ├── useMediMateSession.ts       # Auth, demo/live persistence & care CRUD state
│   │   └── usePreferences.ts           # Bilingual language & light/dark theme hook
│   ├── i18n/
│   │   └── index.ts                    # Bilingual English & Hindi UI copy dictionary
│   ├── services/
│   │   ├── index.ts
│   │   ├── apiClient.ts                # Resilient JSON API client with retry handling
│   │   ├── firebase.ts                 # Firebase SDK initialization & error formatting
│   │   └── firestoreService.ts         # Typed Firestore CRUD & admin operations
│   ├── utils/
│   │   ├── index.ts
│   │   └── validation.ts               # Input validation rules & schedule constants
│   ├── App.tsx                         # Clean root shell delegating to hooks & layout
│   ├── index.css                       # Light/Dark ocean-teal & cyan theme + print rules
│   ├── main.tsx                        # React entry point
│   └── types.ts                        # Shared TypeScript domain interfaces
├── server.ts                           # Express backend + Vite dev middleware (local / Cloud Run)
├── vercel.json                         # Vercel SPA rewrites & 60s serverless config
├── firestore.rules                     # Hardened Firestore security rules
├── firebase-blueprint.json             # Firestore schema definitions
├── firebase-applet-config.json         # Firebase project configuration
├── eslint.config.js                    # Security rules ESLint configuration
├── package.json                        # Scripts and dependencies
└── vite.config.ts                      # Vite + Tailwind v4 configuration
```

## Deploying to Vercel

1. Push this repository to GitHub and import it in **Vercel** (Framework Preset: **Vite**).
2. In Vercel **Project Settings → Environment Variables**, add:
   - `GEMINI_API_KEY` = your Google Gemini API key
3. Deploy! Vercel automatically builds `dist/` and deploys `/api/health`, `/api/symptoms/analyze`, `/api/hospitals/nearby`, `/api/chat`, `/api/awareness/generate`, and `/api/video/room` from `api/` via `vercel.json`.
4. If using **Google Sign-In** on your Vercel URL, add your `*.vercel.app` domain under **Firebase Console → Authentication → Settings → Authorized domains**.

## Getting Started (Running Locally / From ZIP)

> **Note:** Do **not** double-click `index.html` directly from the extracted folder (`file://...`). Browsers cannot execute `.tsx` source modules or reach the `/api/*` Gemini endpoints without the Node.js + Vite server running.

1. **Install Node.js (v18+)** and extract the ZIP folder.
2. **Open a terminal inside the project folder** and install dependencies:
   ```bash
   npm install
   ```
3. **Configure environment variables** by creating a `.env` file (see `.env.example`):
   ```env
   GEMINI_API_KEY="your_gemini_api_key_here"
   APP_URL="http://localhost:3000"
   ```
4. **Start the full-stack app** (Express + Vite on port `3000`):
   ```bash
   npm run dev
   ```
5. Open **`http://localhost:3000`** in your browser.
6. **Type-check & production build**:
   ```bash
   npm run lint
   npm run build
   npm start
   ```
7. **Lint Firestore rules**:
   ```bash
   npx eslint firestore.rules
   ```
