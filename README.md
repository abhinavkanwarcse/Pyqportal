# AcademiaPYQ

Full-stack Academic Resource & Previous Year Question (PYQ) Repository built for engineering students (**CSE**, **DSAI**, and **ECE**) across **Semesters 1–8**. Combines a MongoDB-backed resource archive, Gemini AI study concierge and 5-minute MCQ quizzes, a gamified student leaderboard, role-gated admin moderation, and a custom dual-mode UI.

---

## Implemented Features

### 1. Landing Page & Room Studio (`LandingPage.tsx`, `WallpaperGalleryModal.tsx`)
- **Day & Exam (Night) Modes**: Circular View Transitions API reveal toggle persisted in `localStorage` (`academia_theme_mode`).
- **Interactive Study Boy & Desk SVG**: Student character in 3/4 profile facing the glowing laptop screen with cursor-tracking head tilt, blinking eyes, typing arm loop, warm desk lamp cone, and steaming mug.
- **Room & Study Boy Studio (`WallpaperGalleryModal.tsx`)**:
  - **Independent Customization**: Separate **Boy Scene** and **Page Wallpaper** tabs with presets (*Cozy Twilight Room*, *Emerald Bamboo*, *Midnight Cyber Sky*, *Morning Aurora*).
  - **Custom Photo Upload & Filters**: Upload local images compressed via `FileReader` + `<canvas>` (`1280px` max JPEG) and adjust **Background Blur** (`0–10px`) and **Brightness/Dimmer** (`40–110%`) live.
  - **Study Boy & Style Presets**: Customize hoodie color, headphone neon accent, desk drink (*Hot Tea*, *Espresso*, *Matcha*), and 1-click landing page style presets (*Clean Minimal*, *Cyber Neon*, *Warm Lofi*).
- **Exam Journey & FAQ**: Interactive branch/AI-quiz/leaderboard preview cards, subject ticker, and exam-night FAQ accordion.

### 2. Authentication & Post-Login Gate (`AuthPage.tsx`, `LoginGateTransition.tsx`)
- **Student Pass Auth (`/api/auth`)**: `@iiitnr.edu.in` email/password registration, login, Google auth flow, and password reset backed by `bcryptjs` + JWT (`jsonwebtoken`).
- **Live Digital Campus ID Pass**: Desktop split-glass preview card updating live with selected branch (`CSE`, `DSAI`, `ECE`) and semester (`1–8`).
- **Forged-Iron Vault Gate (`LoginGateTransition.tsx`)**: `0.85s` GPU-only brushed-iron parting door transition on portal entry (respects `prefers-reduced-motion` and can be replayed from the sidebar).

### 3. Portal Shell, Dual-Horizon Ocean Theme & Aviation HUD (`App.tsx`, `ThemeOceanBackground.tsx`, `Navbar.tsx`, `SidebarDrawer.tsx`)
- **Dual-Horizon Ocean Tide Background**:
  - **Day Mode**: Soft sunlit sky, clouds, sun, drifting waves, and swimming fish.
  - **Night Mode**: Deep `#04070F → #172554` ocean backdrop with twinkling stars, periodic comet, and an aeroplane with blinking port/starboard wing navigation lights.
- **Aviation HUD Night Lighting**: Port rose (`from-transparent via-rose-500/40`) and starboard emerald (`from-transparent via-emerald-400/40`) 1px edge glows, pulsing anti-collision beacon dots on sidebar admin/logout actions, and white-to-cyan `.cyber-beam` highlights on AI features.
- **Responsive Navigation**: Desktop pill tabs, slide-out sidebar drawer with live MongoDB status and quick branch/category filters, and a fixed 5-tab mobile bottom bar (`Browse`, `Overview`, `AI Study`, `Ranks`, `Upload`).
- **Code-Splitting**: Portal views (`Dashboard`, `UploadForm`, `AiStudyHelper`, `LeaderboardView`, `BackendDocs`, `AdminDashboard`) are lazy-loaded with `React.lazy` and `<Suspense>`.

### 4. Resource Archive, Bookmarks & Upvotes (`ResourceBrowser.tsx`, `ResourceCard.tsx`, `UploadForm.tsx`, `UploadModal.tsx`)
- **Multi-Facet Filtering**: Filter by branch (`CSE`, `DSAI`, `ECE`), category (`PYQ`, `Lecture Notes`, `Lab Manual`), semester (`1–8`), search query, and sort (`latest`, `upvotes`, `oldest`).
- **Persistent Saved Bookmarks**: Per-user `localStorage` bookmarking (`academia_bookmarks_<voterKey>`) with a live `Saved (N)` filter pill.
- **1-Per-User Atomic Upvotes**: MongoDB atomic upvote tracking preventing duplicate votes per user.
- **Direct Upload & Viewing**: Upload physical files via `multer` (up to `50 MB` stored in `/uploads`) or external links, with browser view (`/api/resources/:id/view`) and download (`/api/resources/:id/download`) endpoints.

### 5. Gemini AI Study Concierge & 5-Min AI Quizzes (`AiStudyHelper.tsx`, `QuizModal.tsx`, `server/routes/aiRoutes.ts`)
- **Smart AI Academic Concierge**: Powered by `@google/genai` (`GEMINI_API_KEY`) with automatic offline fallback, markdown rendering (`react-markdown`), follow-up prompts, and live matching PYQs/notes pulled from MongoDB.
- **5-Min AI Quiz Modal**: Generates 5-question MCQs from resource PDFs (`pdf-parse`) or metadata via `POST /api/resources/:id/quiz`, awarding `+10` leaderboard points for scores of `4/5` or higher.

### 6. Leaderboard & Admin Moderation (`LeaderboardView.tsx`, `AdminDashboard.tsx`, `RoleSelectionModal.tsx`)
- **Campus Academic Champions**: Top 3 Gold/Silver/Bronze podium + top 15 rankings filtered by branch (`All`, `CSE`, `DSAI`, `ECE`). Points are earned from uploads (`+50 pts`), peer upvotes (`+2 pts`), and 80%+ AI quizzes (`+10 pts`).
- **Admin Dashboard**: Secret-key protected (`x-admin-key` / `ADMIN_SECRET_KEY`) portal stats, resource moderation/deletion, and default demonstration seed restoration.
- **API & System Docs (`BackendDocs.tsx`)**: Built-in endpoint inspector powered by `/api/status` and `/api/health`.

---

## Tech Stack

| Layer | Technologies |
| --- | --- |
| **Frontend** | React 19, TypeScript 5.8, Vite 6, Tailwind CSS v4 (`@tailwindcss/vite`), Framer Motion (`framer-motion` / `motion`), Lucide React, `react-markdown`, Three.js / `@react-three/fiber` / `@react-three/drei` |
| **Backend** | Node.js, Express 4, TypeScript (`tsx` in dev, `esbuild` bundle in production) |
| **Database** | MongoDB with Mongoose 9 |
| **AI & Docs** | Google Gemini SDK (`@google/genai`), `pdf-parse`, `zod` |
| **Auth & Files** | `bcryptjs`, `jsonwebtoken`, `multer` |

---

## Folder Structure

```text
Pyqportal/
├── public/
│   └── images/                  # Static backgrounds & avatar assets
├── server/
│   ├── config/db.ts             # MongoDB Atlas / Mongoose connection
│   ├── controllers/             # admin, auth, leaderboard, resource, user logic
│   ├── middleware/adminAuth.ts  # Admin secret key verification middleware
│   ├── models/                  # Mongoose schemas (Resource.ts, User.ts)
│   ├── routes/                  # Express API routers
│   └── utils/                   # Seed document generator & gamification helpers
├── src/
│   ├── components/              # UI views, modals, Ocean/Room backdrops, Vault Gate
│   ├── services/api.ts          # Frontend API client & localStorage bookmark/vote helpers
│   ├── App.tsx                  # Entry router (Landing -> Auth -> Portal) & lazy views
│   ├── index.css                # Tailwind v4 setup, Cyber-Beam & ocean/HUD keyframes
│   ├── main.tsx                 # React root mount
│   └── types.ts                 # Shared TypeScript interfaces
├── uploads/                     # Uploaded files & generated HTML study documents
├── server.ts                    # Express server + Vite dev middleware / dist static serving
├── package.json                 # Scripts & dependencies
├── tsconfig.json
└── vite.config.ts
```

---

## API Endpoints

| Group | Endpoints |
| --- | --- |
| **Health & Status** | `GET /api/health`, `GET /api/status` |
| **Auth** | `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/google`, `POST /api/auth/reset-password` |
| **Resources** | `GET /api/resources`, `POST /api/resources`, `GET /api/resources/:id/view`, `GET /api/resources/:id/download`, `PATCH\|POST /api/resources/:id/upvote`, `POST /api/resources/:id/quiz` |
| **AI Concierge** | `POST /api/ai/ask` |
| **Leaderboard** | `GET /api/leaderboard`, `POST /api/leaderboard/quiz-score` |
| **Users** | `GET /api/users`, `POST /api/users` |
| **Admin** *(requires `x-admin-key`)* | `GET\|POST /api/admin/verify`, `GET /api/admin/stats`, `GET /api/admin/resources`, `DELETE /api/admin/resources/:id`, `POST /api/admin/reset-seeds` |

---

## Local Setup & Scripts

### Prerequisites
- **Node.js** (v20+ recommended)
- **MongoDB** connection URI (`MONGODB_URI`)

### Environment Variables
Create a `.env` file in the project root:

```env
MONGODB_URI=your_mongodb_connection_string
GEMINI_API_KEY=your_gemini_api_key
JWT_SECRET=your_jwt_secret
ADMIN_SECRET_KEY=academia-admin-secret-2026
PORT=3000
```

> **Note:** `MONGODB_URI` is required on startup (`server/config/db.ts`). If `GEMINI_API_KEY` is omitted, the AI concierge falls back to its built-in offline academic response.

### Install & Run

```bash
# 1. Install dependencies
npm install

# 2. Start full-stack dev server (Express + Vite HMR on port 3000)
npm run dev

# 3. Type-check
npm run lint

# 4. Build frontend & server bundle (dist/ and dist/server.cjs)
npm run build

# 5. Run production server
npm start
```
