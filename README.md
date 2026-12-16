# AcademiaPYQ

**An Academic Resource Hub, Gamified PYQ Repository & AI Study Companion for IIIT Naya Raipur**

AcademiaPYQ is a full-stack web and PWA platform built for engineering students (**CSE**, **DSAI**, and **ECE**, **Semesters 1–8**). It solves the scattered-notes problem before exams by combining a verified Previous Year Question (PYQ) archive, Gemini AI study assistance, gamified brain challenges, peer mentorship, and real-time study groups in one responsive portal.

> **Created by:** Anurag Dewangan ,Sudeeshna ,Abhinav Kanwar ,Dimple Stylee ,Pavani Yadav  
> **Live Demo:** `https://academiapyq.vercel.app` *(update with your deployment link)*

---

## Table of Contents

- [Why AcademiaPYQ?](#why-academiapyq)
- [Key Features at a Glance](#key-features-at-a-glance)
- [How the Application Works](#how-the-application-works)
- [Security, Anti-Cheat & Engineering Highlights](#security-anti-cheat--engineering-highlights)
- [Tech Stack](#tech-stack)
- [Project Structure](#project-structure)
- [API Overview](#api-overview)
- [Local Setup & Running the Project](#local-setup--running-the-project)
- [Creators & Team](#creators--team)

---

## Why AcademiaPYQ?

Before mid-sem and end-sem exams, students typically hunt across WhatsApp groups and shared drives for old question papers, solutions, and lab manuals. **AcademiaPYQ** centralizes all academic materials by branch and semester while encouraging active learning:

- **Students** automatically see resources for their own semester, can bookmark/save papers offline, ask doubts, and unlock bonus study packs by solving AI-generated brain challenges.
- **Contributors** earn leaderboard points and badges for uploading verified PYQs, answering peer doubts, and completing daily quizzes.
- **Administrators** have a secret-key-protected dashboard to moderate uploads, approve UPI Pro requests, and manage portal health.

---

## Key Features at a Glance

| Module | What It Does |
| :--- | :--- |
| **PYQ & Notes Vault** | Browse, search, and filter PYQs, Lecture Notes, Lab Manuals, and Syllabi by **Branch**, **Semester (1–8)**, **Subject Code**, and **Access Tier** (`Free`, `Game Unlocks`, `Pro Vault`). |
| **Full-Screen Brain Arena (`100dvh`)** | Unlock `PLAY TO UNLOCK` milestone papers by clearing the **3-in-1 Scenario & IQ Gauntlet** (Detective Alibi Clue Cards + Hard Number Series + Paheli/Logic Paradox) within `60s` (`2/3` to unlock, `3/3` for **Perfect Sweep**). |
| **Branch Challenge Quiz** | `10`-question Gemini AI engineering quiz (`4` Easy, `4` Medium, `2` Hard) tailored to **CSE**, **DSAI**, or **ECE** with syntax-highlighted code snippets and a `2`-run/day IST point cap. |
| **AI Study Concierge & PDF Quizzer** | Ask subject questions or upload/select a PYQ PDF to generate explanations and 5-minute MCQ practice quizzes using Google Gemini. |
| **Exam Planner, Daily Quiz & Streaks** | Track Unit 1–5 syllabus completion, play the Daily Mixed Quiz (midnight IST reset), and maintain daily study streaks. |
| **Pro Vault, Direct UPI & Scanner** | Unlock Pro reference books via zero-fee **Full-Screen Direct UPI QR + 12-Digit UTR** checkout (`PaymentCheckoutSheet`), share PYQs via QR codes, and scan handwritten notes. |
| **Study Circles & Mentorship Q&A** | Real-time Socket.io 1-on-1 DMs and study group chats (with PYQ, AI Quiz, and local file attachments up to `25 MB`), plus senior mentor bookings & Q&A threads. |
| **Year/Branch Leaderboard & Admin Panel** | **Year-wise (`1st Year`–`4th Year`)** and **Branch-wise** campus rankings with masked student emails, plus an `ADMIN_SECRET_KEY` dashboard to toggle any resource (`Free` / `Game Lock` / `Pro Lock`), approve UTR payments, and moderate uploads. |
| **Day & Night (Exam) Themes** | Dual-mode UI with frosted-glass cards, responsive mobile bottom navigation, and full `320px`-to-desktop support. |

---

## How the Application Works

1. **Landing & Customization** — Students arrive at an interactive study-room landing page with Day/Exam theme switching and room customization.
2. **Campus Authentication** — Sign in with an `@iiitnr.edu.in` account (Google OAuth or email/password) or use a signed **Student Pass** guest session.
3. **Explore & Study** — The main vault auto-filters to the student's current semester. Papers can be viewed in-browser, downloaded, bookmarked, or cached offline.
4. **Play to Unlock & Compete** — Locked milestone papers open the Full-Screen Brain Arena (`100dvh`). Winning awards leaderboard points (`+15` / `+30` PTS), unlocks the PDF immediately, and updates rankings in real time.

---

## Security, Anti-Cheat & Engineering Highlights

- **Single-Use Server Grading (`QuizRun`):** All AI quiz answers and explanations remain strictly on the server inside a TTL-indexed MongoDB `QuizRun` document (`15`-minute expiry). `POST /api/ai/grade-run` locks `used: true` atomically and caches `gradedResult` so network retries are idempotent and cannot farm points.
- **Pure-Math Verification:** Gemini-generated number series are verified server-side using pure TypeScript evaluators (`polynomial`, `alternating`, `prime_jump`) without `eval()` or `new Function()`.
- **Shared AI Question Pool (`CachedQuestionBatch`):** Verified Gemini batches are cached in MongoDB (24h TTL) so high-concurrency exam-night traffic stays fast even if external AI rate limits trigger.
- **Rate Limiting & Privacy:** `app.set('trust proxy', 1)` with split `express-rate-limit` rules (`8 req/min` on AI generation, `20 req/min` on grading/auth), JWT verification, and masked student emails (`abhinav***@iiitnr.edu.in`) on public leaderboards.
- **Mobile & PWA Resilience:** `100dvh` full-screen arenas, `env(safe-area-inset-*)` padding, `popstate` back-button exit confirmation, and `window.visualViewport` keyboard offset handling for iOS Safari & Android.

---

## Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | React 19, TypeScript 5.8, Vite 6, Tailwind CSS v4, Framer Motion, Lucide React, `react-markdown`, `socket.io-client` |
| **Backend** | Node.js, Express 4, Socket.io, `express-rate-limit`, `bcryptjs`, `jsonwebtoken`, `multer` |
| **Database & AI** | MongoDB + Mongoose 9, Google Gemini SDK (`@google/genai`), `pdf-parse`, `zod` |

---

## Project Structure

```text
Pyqportal/
├── index.html                           # Mobile viewport & PWA metadata
├── server.ts                            # Express server, Socket.io, trust proxy & Vite/dist serving
│
├── server/
│   ├── config/db.ts                     # MongoDB Atlas / Mongoose connection
│   ├── controllers/                     # Auth, admin, leaderboard, resource & user controllers
│   ├── data/                            # 30+ branch question banks, gauntlet bank & curriculum
│   ├── middleware/                      # JWT/guest auth, split rate limiters & admin key guard
│   ├── models/                          # User, Resource, QuizRun (TTL), CachedQuestionBatch, SocialGraph
│   ├── routes/                          # Modular Express routers (/api/ai, /api/auth, /api/resources, etc.)
│   └── utils/                           # Gemini client, pure-math verifier, document generator
│
└── src/
    ├── hooks/useVisualViewportOffset.ts # Virtual keyboard offset hook for mobile chat & arenas
    ├── data/offlinePracticeBank.ts      # Offline Practice Mode fallback bank (0 PTS)
    ├── services/api.ts                  # Typed API client, health wake-up ping & guest token helper
    ├── components/
    │   ├── arena/                       # FullScreenArenaShell, ScenarioGauntletGame, BranchChallengeGame
    │   └── ...                          # Dashboard, ResourceBrowser, AiStudyHelper, SocialCircleView, AdminDashboard
    ├── App.tsx                          # Main portal shell, lazy-loaded views & navigation
    └── index.css                        # Tailwind v4 theme tokens & safe-area utilities
```

---

## API Overview

| Group | Key Endpoints |
| :--- | :--- |
| **Health** | `GET /api/health`, `GET /api/status` |
| **Auth** | `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/google`, `POST /api/auth/guest-pass` |
| **Resources** | `GET /api/resources`, `POST /api/resources`, `GET /api/resources/:id/view`, `PATCH /api/resources/:id/upvote` |
| **AI & Arenas** | `POST /api/ai/ask`, `POST /api/ai/scenario-gauntlet`, `POST /api/ai/branch-quiz`, `POST /api/ai/grade-run`, `/api/arena/*` |
| **Social & Study** | `/api/social/*`, `/api/circles/*`, `/api/doubts/*`, `/api/mentors/*`, `/api/planner/*`, `/api/quizzes/*`, `/api/daily-quiz/*`, `/api/streak/*` |
| **Payments & Admin** | `/api/payments/*` (`upi-config`, `submit-request`, `my-requests`), `/api/leaderboard`, `/api/admin/*` (`payments`, `resources/:id/access-tier`, `stats`) |

---

## Local Setup & Running the Project

### 1. Prerequisites
- **Node.js** `v20+`
- **MongoDB** connection URI (`MONGODB_URI`)
- **Google Gemini API Key** (`GEMINI_API_KEY`) *(optional — falls back cleanly to local curated banks if omitted)*

### 2. Environment Variables

Copy `.env.example` to `.env`:

| Variable | Purpose |
| :--- | :--- |
| `PORT` | Server port (defaults to `3000`) |
| `MONGODB_URI` | MongoDB Atlas or local connection string |
| `JWT_SECRET` | Secret key for `@iiitnr.edu.in` & Student Pass guest JWTs |
| `GEMINI_API_KEY` | Server-side Google Gemini API key |
| `GEMINI_MODEL` | Optional model override (defaults to `gemini-3.5-flash-lite`) |
| `VITE_GOOGLE_CLIENT_ID` | Google OAuth Client ID for `@iiitnr.edu.in` login |
| `CLIENT_URL` / `CORS_ORIGIN` | Frontend origin URL(s) for CORS |
| `ADMIN_SECRET_KEY` | Secret key for Admin Dashboard access (`x-admin-key`) |
| `ADMIN_UPI_ID` / `MERCHANT_NAME` | Direct Campus UPI VPA & display name for QR/UTR payments |

### 3. Install & Run

```bash
# Install dependencies
npm install

# (Optional) Seed sample users, resources, planner & study groups
npm run seed

# Start full-stack development server (Express + Socket.io + Vite HMR)
npm run dev

# Type-check TypeScript
npx tsc --noEmit

# Build for production (outputs dist/ client + dist/server.cjs)
npm run build

# Run production server
npm start
```

### 4. Optional: Packaging as an Android APK (Capacitor)

```bash
npm run build
npm install @capacitor/core @capacitor/cli @capacitor/android @capacitor/local-notifications
npx cap init AcademiaPYQ com.iiitnr.academiapyq --web-dir=dist
npx cap add android
npx cap sync android
npx cap open android
```

To ensure **Android Taskbar / Status-Bar Notifications** work on Android 13+, verify `android/app/src/main/AndroidManifest.xml` includes:
```xml
<uses-permission android:name="android.permission.POST_NOTIFICATIONS" />
```

---

## Creators & Team

- **Lead Creator:** Anurag Dewangan & - Abhinav Kanwar
- **Team Members:**
  - Sudeeshna
  - Dimple Stylee
  - Pavani Yadav
