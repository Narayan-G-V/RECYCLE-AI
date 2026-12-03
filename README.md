# RE:CYCLE AI — Smart Waste Intelligence & Recovery Platform

> **Don't Just Dispose. Discover, Reuse & Recycle.**  
> Built for **GREENOVATE '26** (Sustainability Product Development Hackathon, IISc Bengaluru).

RE:CYCLE AI is an AI-powered waste intelligence and resource recovery web application. Instead of treating discarded items as generic trash, users can upload or capture photos of waste items to receive structured material classification, contamination checks, Indian municipal segregation instructions, safe reuse/upcycling plans, and recovery impact tracking.

---

## Key Features

1. **AI Waste Scanner (Gemini Vision)**
   - Upload JPG, JPEG, PNG, or WEBP images (or capture directly via mobile camera).
   - Automatic client-side compression & thumbnail generation before calling the secure backend.
   - Structured JSON analysis validated with Zod: object name, 9 waste categories, material & subtype, condition, uncalibrated visual clarity indicator, recyclability, contamination status, hazard flags, uncertainty detection, Indian segregation stream, disposal steps, and reuse ideas.
   - Explicit **Demonstration Mode** with clearly labelled sample presets (never fakes live AI results when an API call fails).
2. **Smart Segregation Guide (Indian Context)**
   - Covers 6 streams: *Wet waste*, *Dry recyclable waste*, *Domestic hazardous waste*, *E-waste*, *Sanitary waste*, and *Special or mixed waste*.
   - Instant item lookup (e.g., PET bottle, oily pizza box, Tetra Pak, milk pouch, CFL bulb, lithium charger) with preparation tips and municipal variation notes.
3. **Reuse Intelligence Studio**
   - Prioritizes repair, upcycling, and safe reuse with materials required and step-by-step instructions.
   - Blocks unsafe DIY reuse for hazardous or heavily contaminated items.
   - On-demand **Generate More Ideas** powered by Gemini.
4. **Eco-Points & Gamification**
   - Integrity-first design: **scanning alone earns 0 points**. Points are awarded only when users record a completed action (*Segregated +10*, *Reused +15*, *Recycled +20* — configurable in Admin).
   - Duplicate claim prevention via deterministic `<scanId>_<actionType>` keys and Firestore security rules.
   - Achievement badges, sustainability milestones, and activity logs.
5. **My Waste History**
   - Thumbnail cards, search, category filters, date sorting, detail modal with recovery logger, and delete support.
6. **Environmental Impact Dashboard**
   - Recharts visualizations: Waste classification pie chart, weekly scan vs. recovery chart, category distribution, and recovery activity breakdown.
   - Date filters (*Last 7 days*, *Last 30 days*, *All time*) and transparent separation between sample data and user-reported recovery weights.
7. **Admin Dashboard (Demo)**
   - Aggregated platform material rankings, category distribution, scan-to-recovery conversion rate, recent activity feed, and live reward-point configuration.

---

## Technology Stack

- **Frontend:** React 19, TypeScript, Vite, Tailwind CSS v4, Lucide React, Recharts
- **AI:** Google Gemini Vision (`@google/genai`, defaulting to `gemini-3.5-flash-lite` with structured `responseSchema` + Zod runtime validation)
- **Backend:** Express (local development) & Vercel Serverless Functions (`/api/*.ts`) sharing `api/_lib/geminiService.ts`
- **Database & Rules:** Firebase Firestore + Anonymous Auth (with automatic `localStorage` fallback when Firebase credentials are unset)

---

## Installation & Local Setup

### 1. Prerequisites
- Node.js 20+ and npm 10+
- A Google Gemini API key (for live image analysis; optional if exploring Demo Mode)
- A Firebase project (optional; app automatically falls back to `localStorage` if unset)

### 2. Install Dependencies
```bash
npm install
```

### 3. Configure Environment Variables
Copy `.env.example` to `.env`:
```bash
cp .env.example .env
```
Edit `.env`:
```env
# Server-side only (NEVER prefix with VITE_)
GEMINI_API_KEY=your_actual_gemini_api_key
GEMINI_MODEL=gemini-3.5-flash-lite
PORT=3001

# Optional Firebase Client SDK (leave blank for localStorage fallback)
VITE_FIREBASE_API_KEY=
VITE_FIREBASE_AUTH_DOMAIN=
VITE_FIREBASE_PROJECT_ID=
VITE_FIREBASE_STORAGE_BUCKET=
VITE_FIREBASE_MESSAGING_SENDER_ID=
VITE_FIREBASE_APP_ID=
```

### 4. Run Locally
Starts both the Express API server (`http://localhost:3001`) and the Vite frontend (`http://localhost:5173`) with `/api` proxying:
```bash
npm run dev
```
Open `http://localhost:5173` in your browser.

---

## Gemini API Setup

1. Visit [Google AI Studio](https://aistudio.google.com/) and create an API key.
2. Add `GEMINI_API_KEY=...` to `.env` locally (or in Vercel Project Environment Variables).
3. Keep `GEMINI_API_KEY` strictly on the server — it is never bundled into `src/` frontend code.

---

## Firebase Setup (Optional)

If you want cloud persistence across devices:
1. Create a project in the [Firebase Console](https://console.firebase.google.com/).
2. Enable **Authentication → Anonymous** sign-in.
3. Enable **Cloud Firestore** and deploy the security rules from `firestore.rules`:
   ```bash
   firebase deploy --only firestore:rules
   ```
4. Register a Web App in Firebase Project Settings and copy the `VITE_FIREBASE_*` config values into `.env`.
5. Note: In Firestore, create composite indexes if prompted on first query (`scans`: `userId ASC, createdAt DESC`; `recoveryActions`: `userId ASC, createdAt DESC`).

If Firebase environment variables are omitted, RE:CYCLE AI seamlessly runs with a `localStorage` fallback seeded with clearly labelled demo sample items.

---

## Build & Deployment (Vercel)

1. Verify typechecking and production build locally:
   ```bash
   npm run typecheck
   npm run build
   ```
2. Push this repository to GitHub/GitLab/Bitbucket and import it into [Vercel](https://vercel.com/).
3. Vercel automatically detects `vercel.json`, builds `dist/`, and deploys `api/*.ts` as serverless functions (`/api/health`, `/api/analyze-waste`, `/api/more-reuse-ideas`).
4. Add `GEMINI_API_KEY` (and optional `VITE_FIREBASE_*` variables) in **Vercel → Project Settings → Environment Variables**, then redeploy.
