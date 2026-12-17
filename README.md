# AcademiaPYQ

**Academic Resource Hub, Gamified PYQ Repository, AI Study Companion & Campus Android App for IIIT Naya Raipur**

AcademiaPYQ is a full-stack web, PWA, and native **Android APK** platform built for engineering students (**CSE**, **DSAI**, and **ECE**, **Semesters 1–8**). It solves the scattered-notes problem before mid-sem and end-sem exams by unifying a verified Previous Year Question (PYQ) archive, Google Gemini AI study tools, gamified brain challenges, real-time study circles, peer mentorship, and campus leaderboards in one responsive portal.

> **Created by:** Anurag Dewangan, Sudeeshna, Abhinav Kanwar, Pavani Yadav, Dimple Stylee  
> **Live Web App (Render):** https://academiapyq.onrender.com  
> **Android App (APK):** [Download AcademiaPYQ.apk (GitHub Releases)](https://github.com/abhinavkanwarcse/Pyqportal/releases/latest/download/AcademiaPYQ.apk)  
> **Contact:** `anuragdewangan06@gmail.com` • `abhinavkamal889@gmail.com`

---

## Table of Contents

- [1. Problem Statement & Solution](#1-problem-statement--solution)
- [2. System Architecture](#2-system-architecture)
- [3. Key Features by Module](#3-key-features-by-module)
- [4. Security, Anti-Cheat & Engineering Highlights](#4-security-anti-cheat--engineering-highlights)
- [5. Tech Stack](#5-tech-stack)
- [6. Project Structure](#6-project-structure)
- [7. API Overview](#7-api-overview)
- [8. Team Onboarding & Local Setup](#8-team-onboarding--local-setup)
- [9. Android APK Build Guide (Capacitor)](#9-android-apk-build-guide-capacitor)
- [10. Presentation Demo Walkthrough](#10-presentation-demo-walkthrough)
- [11. Creators & Team](#11-creators--team)

---

## 1. Problem Statement & Solution

Before exams, students typically search across scattered WhatsApp groups, Google Drives, and senior folders for old question papers, solutions, and lab manuals—often without knowing which syllabus or semester a file belongs to.

**AcademiaPYQ** solves this with three role-focused workflows:

- **Students:** Automatically see PYQs, notes, and lab manuals for their branch & semester, save papers offline, ask subject doubts, practice with AI-generated MCQs, and unlock bonus study packs by winning brain games.
- **Contributors:** Upload verified PDFs or links (automatically credited to their logged-in student profile via JWT) and earn leaderboard points (`+50` per upload, `+2` per upvote, `+10` for 80%+ AI Quiz scores).
- **Administrators:** Use an `ADMIN_SECRET_KEY`-protected dashboard to moderate uploads, toggle any resource tier (`Free`, `Game Unlock`, `Pro Vault`), approve Direct UPI Pro Pass requests, and monitor database health.

---

## 2. System Architecture

```mermaid
flowchart LR
    Web["Web / PWA Client<br/>(React 19 + Vite 6)"] -->|"REST API + Socket.IO"| Server["Express + Socket.IO Server<br/>(Render / Node.js)"]
    APK["Android APK<br/>(Capacitor 9 WebView + Native Plugins)"] -->|"HTTPS + WebSocket"| Server
    Web <-->|"WebRTC P2P Voice"| APK
    Server -->|"Mongoose ODM"| DB[("MongoDB Atlas<br/>Users, PYQs, Chats, QuizRuns")]
    Server -->|"Structured Prompts"| AI["Google Gemini AI<br/>(@google/genai)"]
    APK -->|"Native Bridge"| Native["Android Taskbar Notifications,<br/>Mic, Share Sheet, Custom Tabs"]
```

---

## 3. Key Features by Module

| Module | What It Does |
| :--- | :--- |
| **PYQ & Notes Vault** | Browse, search, and filter PYQs, Lecture Notes, Lab Manuals, and Syllabi by **Branch** (`CSE`, `DSAI`, `ECE`, `General`), **Semester (`1–8`)**, **Subject Code**, and **Access Tier** (`Free`, `Game Unlocks`, `Pro Vault`). |
| **Auto-Attributed Uploads** | Upload PDFs (`multer`) or links with camera note scanning; contributor identity is automatically resolved from the student's verified JWT session (`uploaderName` + `uploadedBy`). |
| **Full-Screen Brain Arena (`100dvh`)** | Unlock `PLAY TO UNLOCK` milestone papers by clearing the **3-in-1 Scenario & IQ Gauntlet** (Detective Alibi Clue Cards + Number Series + Logic Paradox) within `60s` (`2/3` to unlock, `3/3` for **Perfect Sweep**). |
| **Branch Challenge & Daily Quiz** | `10`-question Gemini AI engineering quiz (`4` Easy, `4` Medium, `2` Hard) with code syntax highlighting, plus a Daily Mixed Quiz resetting at midnight IST. |
| **AI Study Concierge & PDF Quizzer** | Ask subject doubts or generate 5-minute MCQ practice quizzes directly from uploaded PYQ PDFs using Google Gemini (`pdf-parse` + `@google/genai`). |
| **Exam Planner & Streaks** | Track Unit `1–5` syllabus completion per branch/semester and maintain daily study streaks. |
| **Pro Vault & Direct UPI Checkout** | Zero-fee **Full-Screen Direct UPI QR + 12-Digit UTR** payment flow (`PaymentCheckoutSheet`) with installed UPI app intent launcher and Admin approval workflow. |
| **Study Circles, Voice Calls & Mentorship** | Real-time Socket.IO 1-on-1 DMs, **Peer-to-Peer WebRTC Voice Calling** (mute, live timer, taskbar ring alerts & automatic call logs), study group chats (with PYQ cards, AI Quiz cards, and local file attachments up to `25 MB`), plus senior mentor bookings & doubt threads. |
| **Year & Branch Leaderboard** | Separate **Year-wise (`1st Year`–`4th Year`)** and **Branch-wise** campus rankings with masked student emails for privacy. |
| **Android APK & Mobile Settings** | Native Android launcher icon & splash screen, **WhatsApp-style Native PDF Opener & Downloader** (`DownloadManager` + `Intent.ACTION_VIEW`), **Android Taskbar Notifications** (`@capacitor/local-notifications`), **Native Share Sheet** (`Intent.ACTION_SEND` sharing both Web & APK links), hardware back-button guard (`@capacitor/app`), `Capacitor.isNativePlatform()` web/APK detection, and an **In-App Update Checker** (`ApkUpdateChecker`). |
| **Day & Night (Exam) Themes** | Defaults to **Day Mode**, with optional **Night (Exam) Mode** toggle, frosted-glass cards, responsive mobile bottom navigation (`320px` to desktop), and font-size scaling in Settings. |

---

## 4. Security, Anti-Cheat & Engineering Highlights

- **6-Digit Email OTP & Strict Login:** New `@iiitnr.edu.in` students must verify a hashed **6-digit OTP** (`EmailOtp`, 10-minute TTL, max 5 attempts) sent to their real college inbox via **Brevo / Resend HTTPS API** on Render (with `nodemailer` SMTP fallback for local development) before registering. Existing users sign in with `bcryptjs`-hashed passwords and **JWT Bearer tokens** (`loginStudent` rejects unregistered emails with `404`).
- **Role-Based Access Control (RBAC):** Admin moderation, resource tier locking (`Free` / `Game Unlock` / `Pro`), and UPI payment approvals are guarded by `requireAdmin` (`ADMIN_SECRET_KEY` via `x-admin-key` or Admin JWT).
- **Single-Use Server Grading (`QuizRun`):** AI quiz answers and explanations stay strictly on the server inside a TTL-indexed MongoDB `QuizRun` document (`15`-minute expiry). `POST /api/ai/grade-run` atomically marks `used: true` so points cannot be farmed.
- **Pure-Math Verification:** Gemini-generated number series are verified server-side using deterministic TypeScript evaluators (`polynomial`, `alternating`, `prime_jump`) without `eval()` or `new Function()`.
- **Shared AI Question Pool (`CachedQuestionBatch`):** Verified Gemini question batches are cached in MongoDB (`24h` TTL) so high-concurrency exam-night traffic stays fast even under external API rate limits.
- **Rate Limiting, Validation & Privacy:** `app.set('trust proxy', 1)` with split `express-rate-limit` rules (`8 req/min` on AI generation, `20 req/min` on auth/grading), `zod` + `multer` validation, unique sparse index on `utrNumber` for payment fraud prevention, and masked student emails (`abhinav***@iiitnr.edu.in`) on public leaderboards.

---

## 5. Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | React 19, TypeScript 5.8, Vite 6, Tailwind CSS v4, Framer Motion, Lucide React, `react-markdown`, KaTeX, `socket.io-client` |
| **Mobile (Android)** | Capacitor 9 (`@capacitor/core`, `@capacitor/android`, `@capacitor/app`, `@capacitor/local-notifications`, `@capacitor/share`, `@capacitor/browser`), WebRTC Audio + `RECORD_AUDIO` |
| **Backend** | Node.js, Express 4, Socket.IO, `express-rate-limit`, `bcryptjs`, `jsonwebtoken`, `multer` |
| **Database & AI** | MongoDB Atlas + Mongoose 9, Google Gemini SDK (`@google/genai`), `pdf-parse`, `zod` |
| **Hosting & Releases** | Render (Web Service + Backend API) & GitHub Releases (Android APK distribution) |

---

## 6. Project Structure

```text
Pyqportal/
├── index.html                             # Mobile viewport, safe-area & PWA metadata
├── capacitor.config.ts                    # Capacitor Android app config (com.academiapyq.app)
├── server.ts                              # Express server, Socket.IO, trust proxy & Vite/dist serving
│
├── android/                               # Native Android Gradle project (icons, manifest, plugins)
│
├── server/
│   ├── config/db.ts                       # MongoDB Atlas / Mongoose connection
│   ├── controllers/                       # Auth, admin, leaderboard, resource & user controllers
│   ├── data/                              # Branch question banks, gauntlet bank & curriculum
│   ├── middleware/                        # JWT/guest auth, rate limiters & admin key guard
│   ├── models/                            # User, Resource, QuizRun, PaymentRequest, SocialGraph
│   ├── routes/                            # Modular Express routers (/api/ai, /api/auth, /api/social, etc.)
│   └── utils/                             # Gemini client, pure-math verifier, gamification & docs
│
└── src/
    ├── hooks/useVisualViewportOffset.ts   # Virtual keyboard offset hook for mobile chat & arenas
    ├── data/offlinePracticeBank.ts        # Offline Practice Mode fallback bank (0 PTS)
    ├── services/
    │   ├── api.ts                         # Typed API client, XHR upload progress & Bearer auth
    │   ├── mobileNotifications.ts         # Android taskbar & PWA notification bridge
    │   ├── nativeBridge.ts                # Capacitor Share Sheet, Browser & Android native PDF open/download
    │   └── offlineVault.ts                # Offline PDF storage helper
    ├── components/
    │   ├── arena/                         # FullScreenArenaShell, ScenarioGauntletGame, BranchChallengeGame
    │   ├── ApkUpdateChecker.tsx           # Optional GitHub Releases update modal inside APK
    │   ├── PaymentCheckoutSheet.tsx       # Full-screen Direct UPI QR + 12-digit UTR checkout
    │   ├── VoiceCallModal.tsx             # Full-screen 100dvh WebRTC 1-on-1 voice call HUD
    │   ├── SettingsView.tsx               # Notifications, font scale, share & APK download
    │   └── ...                            # Dashboard, ResourceBrowser, AiStudyHelper, SocialCircleView, AdminDashboard
    ├── App.tsx                            # Main portal shell, lazy-loaded views, footer & navigation
    └── index.css                          # Tailwind v4 theme tokens & safe-area utilities
```

---

## 7. API Overview

| Group | Key Endpoints |
| :--- | :--- |
| **Health** | `GET /api/health`, `GET /api/status` |
| **Auth** | `POST /api/auth/send-otp`, `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/reset-password`, `POST /api/auth/guest-pass` |
| **Resources** | `GET /api/resources`, `POST /api/resources`, `GET /api/resources/:id/view`, `GET /api/resources/:id/download`, `PATCH /api/resources/:id/upvote` |
| **AI & Arenas** | `POST /api/ai/ask`, `POST /api/ai/scenario-gauntlet`, `POST /api/ai/branch-quiz`, `POST /api/ai/grade-run`, `/api/arena/*` |
| **Social & Study** | `/api/social/*` (`peers/search`, `friends`, `friends/request`, `messages`), `/api/circles/*`, `/api/doubts/*`, `/api/mentors/*`, `/api/planner/*`, `/api/daily-quiz/*`, `/api/streak/*` |
| **Payments & Admin** | `/api/payments/*` (`upi-config`, `submit-request`, `my-requests`), `/api/leaderboard`, `/api/admin/*` (`payments`, `resources/:id/access-tier`, `stats`) |

---

## 8. Team Onboarding & Local Setup

### 1. Prerequisites
- **Node.js** `v20+`
- **MongoDB Atlas** URI (`MONGODB_URI`)
- **Google Gemini API Key** (`GEMINI_API_KEY`) *(optional — falls back cleanly to local question banks if omitted)*

### 2. Clone & Configure `.env`

```bash
git clone https://github.com/abhinavkanwarcse/Pyqportal.git
cd Pyqportal
npm install
```

Copy `.env.example` to `.env` and fill in your values:

| Variable | Purpose |
| :--- | :--- |
| `PORT` | Server port (defaults to `3000`) |
| `MONGODB_URI` | MongoDB Atlas connection string |
| `JWT_SECRET` | Secret key for signing student & guest JWTs |
| `GEMINI_API_KEY` | Server-side Google Gemini API key |
| `GEMINI_MODEL` | Optional model override (defaults to `gemini-3.5-flash-lite`) |
| `VITE_GOOGLE_CLIENT_ID` | Google OAuth Client ID for `@iiitnr.edu.in` web login |
| `CLIENT_URL` / `CORS_ORIGIN` | Allowed frontend origin(s) |
| `ADMIN_SECRET_KEY` | Secret key for Admin Dashboard access (`x-admin-key`) |
| `ADMIN_UPI_ID` / `MERCHANT_NAME` | Direct Campus UPI VPA & display name for QR/UTR payments |
| `BREVO_API_KEY` / `RESEND_API_KEY` | HTTPS email API key for sending 6-digit OTPs on Render (recommended on cloud hosts where SMTP ports are blocked) |
| `SMTP_USER` / `SMTP_PASS` | Sender Gmail address (used by Brevo/SMTP) & 16-char App Password for local SMTP OTP delivery |

### 3. Run Locally

```bash
# Start full-stack development server (Express + Socket.IO + Vite HMR)
npm run dev

# Type-check TypeScript
npm run lint

# Build production bundle (dist/ + dist/server.cjs)
npm run build

# Start production server
npm start
```

Open **`http://localhost:3000`** in your browser.

---

## 9. Android APK Build Guide (Capacitor)

The `android/` project is already configured with `@capacitor/android`, `@capacitor/app`, `@capacitor/local-notifications`, `@capacitor/share`, and `@capacitor/browser`, plus a custom `AcademiaNative` bridge in `MainActivity.java` for native PDF viewing and Android `Intent.ACTION_SEND` sharing. `src/services/api.ts` automatically routes Capacitor APK API & Socket.IO requests to `https://academiapyq.onrender.com` via `Capacitor.isNativePlatform()`.

To rebuild `AcademiaPYQ.apk`:

```powershell
# 1. Build web assets & server bundle
npm run build

# 2. Sync web bundle & Capacitor plugins into android/
npx cap sync android

# 3. Build debug APK (requires Android Studio JDK + Android SDK)
cd android
.\gradlew.bat assembleDebug
```

The generated APK is saved at:
`android/app/build/outputs/apk/debug/AcademiaPYQ.apk` (and `app-debug.apk`)

---

## 10. Presentation Demo Walkthrough

Use this flow when presenting AcademiaPYQ to faculty or evaluators:

1. **Landing Page & Theme Toggle:** Show the interactive study-room hero, **Day Mode** default vs. **Night (Exam) Mode**, and the **Download Android APK** button right below **Try 5-Min AI Quiz**.
2. **Campus Authentication (Email OTP):** Create an `@iiitnr.edu.in` account with **6-digit Email OTP** verification, then sign in with password + JWT (unregistered emails are blocked from direct login).
3. **PYQ Vault & Auto-Attributed Upload:** Filter by Branch/Semester, open a PDF, and upload a new note—showing that the uploader's profile name is attached automatically.
4. **AI Study Tools & Brain Arena:** Generate a 5-Min AI Quiz from a PDF, then launch the full-screen `100dvh` **3-in-1 Brain Gauntlet** to unlock a locked paper and earn leaderboard points.
5. **Real-Time Study Circles, Voice Call & Leaderboard:** Send a friend request / message in Study Circles (Socket.IO), place a **1-on-1 WebRTC Voice Call** with live timer & chat call log, and show the **Year-wise & Branch-wise Leaderboard**.
6. **Direct UPI Checkout & Admin Panel:** Submit a 12-digit UTR in the Pro Pass checkout sheet, switch to Admin Mode with `ADMIN_SECRET_KEY`, approve the payment, and toggle resource access tiers.
7. **Native Android APK:** Show the installed app with custom icon, native PDF Open & Download, taskbar notifications, and native Share Sheet.

---

## 11. Creators & Team

- **Anurag Dewangan** — `anuragdewangan06@gmail.com`
- **Sudeeshna**
- **Abhinav Kanwar** — `abhinavkamal889@gmail.com`
- **Pavani Yadav**
- **Dimple Stylee**
