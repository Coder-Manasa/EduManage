# EduManage

**A centralized education management platform for managing students, faculty, courses, attendance, examinations, fees, and academic records with role-based access.**

![React](https://img.shields.io/badge/React-19-0F172A?style=flat-square&logo=react)
![TypeScript](https://img.shields.io/badge/TypeScript-7-1D4ED8?style=flat-square&logo=typescript&logoColor=white)
![Node.js](https://img.shields.io/badge/Node.js-Express-15803D?style=flat-square&logo=nodedotjs&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-Prisma_6-336791?style=flat-square&logo=postgresql&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-v4-0EA5E9?style=flat-square&logo=tailwindcss&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-8-646CFF?style=flat-square&logo=vite&logoColor=white)

---

## Project Overview

Educational institutions often rely on paper registers and disconnected spreadsheets to track enrollments, daily attendance, examination grades, and fee payments. **EduManage** digitizes the complete academic and administrative workflow into one role-based web application.

Every user signs in with Google and lands in a dedicated portal tailored to their permissions:

- **Administrators** oversee students, faculty, courses, attendance, exam publishing, tuition billing, and account role management.
- **Teachers** manage courses, inspect enrolled cohorts, log daily classroom attendance, and draft examination results before publication.
- **Students** view their linked enrollment record, personal attendance logs, published exam transcripts, course catalog, and fee invoices.

---

## Screenshots

### Sign-In Portal
Split-screen architectural landing experience with Google Sign-In and an overview of the three role-based portals.

![EduManage Sign-In Portal](docs/screenshots/signin.svg)

### Administrator Overview
Midnight-navy navigation sidebar, editorial hero banner, KPI summary cards with inline progress bars, attendance breakdown chart, and recent examinations feed.

![EduManage Administrator Overview](docs/screenshots/overview.svg)

### Student Registry
Searchable directory with segmented enrollment status filters, circular initials avatars, inline GPA progress meters, formula-safe CSV export, and full CRUD modals.

![EduManage Student Registry](docs/screenshots/students.svg)

### Fees & Ledger
Collection overview with stacked paid/pending/overdue ratio bar, invoice filtering, quick **Mark paid** actions, and student-scoped balance visibility.

![EduManage Fees and Ledger](docs/screenshots/fees.svg)

### In-App Visual Assets
The application ships with bespoke architectural campus photography bundled under `src/assets/images/`:

| Sign-In Atrium | Overview Seminar Hall | Campus Directory Courtyard |
| :---: | :---: | :---: |
| <img src="src/assets/images/campus_architecture_hero_1798464021500.jpg" alt="Library atrium" width="240" /> | <img src="src/assets/images/academic_hall_banner_1798464021658.jpg" alt="Seminar hall" width="280" /> | <img src="src/assets/images/institution_emblem_photo_1798464019563.jpg" alt="Campus courtyard" width="240" /> |

> **Tip:** The UI preview diagrams in `docs/screenshots/` are vector illustrations matching the app layout and sample records. You can replace them with live browser captures after deploying your instance.

---

## Core Modules & Capabilities

| Module | Admin | Teacher | Student | Key Features |
| :--- | :---: | :---: | :---: | :--- |
| **Overview** | Full | Cohort | Personal | Editorial hero banner, 4 KPI cards with progress bars, Recharts attendance distribution, recent exams feed, quick-jump campus panel |
| **Students** | CRUD | Read | Own only | Enrollment IDs, cohort & section, guardian info, GPA meters, Auth UID linking, search, status filters, CSV export |
| **Faculty** | CRUD | Own only | — | Employee codes, department, specialization, assigned class load, status tracking |
| **Courses** | CRUD | Create/Edit | Read | Department top-accented cards, credits, instructor name, room, and weekly schedule |
| **Attendance** | CRUD | Create/Edit | Own only | Date & status filtering, real-time attendance rate calculation, present/late/absent counters |
| **Examinations** | CRUD | Draft only | Published only | Automatic letter grade calculation (`A+`–`F`), draft vs. published workflow, teacher terminal-lock once published |
| **Fees & Ledger** | CRUD | — | Own only | Tuition/lab/library/transport/exam/hostel categories, stacked collection ratio bar, one-click **Mark paid** |
| **Roles & Access** | Manage | — | — | Promote signed-in accounts between `student`, `teacher`, and `admin`, copy account UID for directory linking |

---

## Technology Stack

- **Frontend:** React 19, TypeScript, Vite 8, Tailwind CSS v4
- **Backend API:** Node.js, Express, Zod validation, Firebase Admin SDK (token verification)
- **Database & ORM:** PostgreSQL with Prisma ORM v6 (`prisma/schema.prisma`) — with automatic Cloud Firestore fallback when `DATABASE_URL` is not yet configured
- **Data Visualization & Icons:** Recharts, Lucide React
- **Authentication:** Firebase Authentication (Google Sign-In via `signInWithPopup`)
- **Security Tooling:** ESLint + `@firebase/eslint-plugin-security-rules`
- **Typography:** Plus Jakarta Sans (display), DM Sans (body), IBM Plex Mono (tabular metrics & codes)

> **Stack Note:** This workspace runs **React + Vite** with a **Node.js/Express** backend on port `3000` (rather than Next.js) while implementing the full **Node.js • PostgreSQL • Prisma** data layer.

---

## Security & Access Control

EduManage enforces defense-in-depth directly in `firestore.rules` and mirrors all constraints in `src/lib/validation.ts`:

- **Default Deny:** All unmatched Firestore paths are blocked by default.
- **Verified Identity & RBAC:** Every write requires `request.auth.token.email_verified == true`. Administrator authority is checked via the bootstrapped admin email or trusted `/admins/{uid}` marker documents — never client-supplied role claims.
- **PII & Query Scoping:** Students can only query and read their own linked student profile, attendance records, published exams, and fee invoices (`userUid` / `studentUid == request.auth.uid`). Draft exams remain hidden from students.
- **Schema & Boundary Validation:** Every document create/update validates allowed keys (`hasAll` / `hasOnly` / `affectedKeys().hasOnly`), string length limits, numeric bounds, date patterns, document ID characters, parent student existence (`exists()`), and server timestamps (`request.time`).
- **Terminal State Locking:** Once an exam result is marked `published`, teachers can no longer edit it; only administrators may amend published results.
- **Safe Exports:** CSV downloads neutralize leading formula characters (`=`, `+`, `-`, `@`) to protect spreadsheet users.

Always review and tailor `firestore.rules` to your institution's policies before opening the platform broadly.

---

## Project Structure

```text
├── docs/
│   └── screenshots/          # Vector UI previews embedded in this README
├── prisma/
│   └── schema.prisma         # PostgreSQL schema & enums for Prisma 6
├── server/
│   ├── lib/
│   │   ├── firebase-admin.ts # Server-side ID token verification
│   │   └── prisma.ts         # Lazy Prisma client & DATABASE_URL detection
│   ├── middleware/
│   │   └── auth.ts           # requirePostgres, requireAuth, requireRole
│   └── routes/
│       └── api.ts            # Zod-validated REST endpoints for all modules
├── server.ts                 # Express entry point (API + Vite/static SPA)
├── src/
│   ├── assets/images/        # Bundled campus architectural photography
│   ├── components/
│   │   ├── AccessView.tsx    # Admin user role management & UID copy
│   │   ├── AttendanceView.tsx# Daily attendance logs & rates
│   │   ├── AuthLanding.tsx   # Split-screen Google sign-in landing
│   │   ├── BrandAndAvatar.tsx# EduManage SVG mark & initials avatars
│   │   ├── CoursesView.tsx   # Academic catalog grid
│   │   ├── ErrorBoundary.tsx # Structured error boundary
│   │   ├── ExamsView.tsx     # Grading & draft/publish workflow
│   │   ├── FeesView.tsx      # Tuition ledger & collection ratio bar
│   │   ├── Modal.tsx         # Accessible flat modal dialog
│   │   ├── OverviewView.tsx  # Role-aware dashboard & Recharts analytics
│   │   ├── Sidebar.tsx       # Midnight-navy grouped navigation
│   │   ├── StatusText.tsx    # Unboxed semantic status typography
│   │   ├── StudentsView.tsx  # Student registry CRUD & CSV export
│   │   ├── TeachersView.tsx  # Faculty directory CRUD
│   │   └── TopBar.tsx        # Frosted breadcrumb header & primary action
│   ├── context/
│   │   └── AuthContext.tsx   # Firebase Auth listener & role profile sync
│   ├── lib/
│   │   ├── apiClient.ts      # Health check & Bearer-authenticated fetch helper
│   │   ├── dataService.ts    # Dual-mode CRUD (PostgreSQL API / Firestore fallback)
│   │   ├── firebase.ts       # Firebase init, connection probe & error logger
│   │   └── validation.ts     # Shared regexes, limits, grade & CSV helpers
│   ├── types/
│   │   └── edumanage.ts      # Domain TypeScript interfaces
│   ├── App.tsx               # Workspace shell & role-based routing
│   ├── index.css             # Tailwind v4 theme tokens & motion rules
│   └── main.tsx              # Application entry point
├── .env.example              # Environment variable template (including DATABASE_URL)
├── eslint.config.js          # ESLint flat config for security rules
├── firebase-blueprint.json   # Data model & collection path blueprint
├── firebase-applet-config.json
├── firestore.rules           # Deployed Firestore security rules
├── security_spec.md          # Security invariants & adversarial test plan
├── index.html                # HTML shell & Google Fonts
├── package.json
└── vite.config.ts
```

---

## Getting Started

### Prerequisites
- Node.js 20+ (or Bun)
- A Firebase project with **Google Sign-In** and **Cloud Firestore** enabled

### Connecting PostgreSQL (with Prisma)

1. **Create a PostgreSQL database** using Neon, Supabase, Railway, or a local Postgres instance and copy its connection URI (`postgresql://USER:PASSWORD@HOST:5432/DBNAME?sslmode=require`).
2. **Set `DATABASE_URL`** in your environment secrets (or in a local `.env` file modeled after `.env.example`).
3. **Push the Prisma schema** once to create all tables and indexes:
   ```bash
   npx prisma generate
   npm run db:push
   ```
4. **Restart the server:** EduManage detects `DATABASE_URL` via `/api/health` and automatically routes all reads, writes, role updates, and seeding through Express + Prisma + PostgreSQL.

### Local Setup

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Configure environment & auth:**
   Copy `.env.example` to `.env`, add your `DATABASE_URL` (optional if testing with the Firestore fallback), and ensure `firebase-applet-config.json` contains your Firebase web configuration for Google Sign-In.

3. **Generate Prisma client & push schema (when using PostgreSQL):**
   ```bash
   npm run prisma:generate
   npm run db:push
   ```

4. **Review and lint security rules:**
   ```bash
   npx eslint firestore.rules
   ```

5. **Start the development server:**
   ```bash
   npm run dev
   ```
   Open `http://localhost:3000` in your browser.

6. **Type-check and build for production:**
   ```bash
   npm run lint
   npm run build
   ```

### First-Run Walkthrough

1. Click **Continue with Google** using the bootstrapped administrator account configured in `firestore.rules` and `src/lib/validation.ts` (`BOOTSTRAPPED_ADMIN_EMAIL`).
2. On the **Overview** dashboard, click **Load Sample Records** once to populate starter students, faculty, courses, attendance, an exam result, and a fee invoice (guarded by `/meta/seed_v1` so it only runs once).
3. When additional users sign in, they default to the **Student** role. Promote them under **Roles & Access**, and copy their Account UID into their **Students** or **Faculty** record to unlock their scoped personal data.

---

## License

Apache-2.0
