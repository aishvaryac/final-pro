# SPARK Desk — Smart Campus Grievance, 16-Day Assessment & WAPT Hardened MERN Platform

**SPARK Desk** is a full-stack Smart Campus Grievance & Resolution Management System upgraded for **SECE Evaluation Metrics** and **Web Application Penetration Testing (WAPT)** standards, while preserving offline PWA functionality (`vite-plugin-pwa` + `localStorage` outbox sync) and separated `frontend/` + `backend/` + `shared/` architecture.

---

## Core Modules & Capabilities

1. **Module 1 — Daily Assessments & Quizzes (16 Days)**
   - 16 daily assessment modules (`Day 01`–`Day 16`) with Security, WAPT, OWASP Top 10, Coding, and Campus Governance MCQs.
   - Server-side timer, automatic evaluation, answer explanations, score calculation, cumulative progress percentage, and strict per-user result isolation (`403` on cross-user access).
   - Admin Question Manager (`Add`, `Delete`, view all 16 days and participant attempts).

2. **Module 2 — Full-Stack MERN Working Flow**
   - **Frontend**: React 19, React Router v7, **Axios** (`withCredentials: true`), **Socket.io Client**, Tailwind CSS v4, offline outbox queue & service worker caching.
   - **Backend**: Node.js, Express.js, Mongoose (MongoDB Atlas via `MONGODB_URI` or `MONGO_URL`; local JSON fallback in development only), **Socket.io** real-time room notifications & live grievance updates.

3. **Module 3 — Authentication & 4-Role RBAC**
   - `bcryptjs` password hashing (**12 salt rounds**, verified >= 10 rounds).
   - HS256 **JWT** stored strictly in **HttpOnly cookies** (`sparkdesk_token`, dynamic `Secure; SameSite=None; Partitioned` on HTTPS and `SameSite=Lax` on local HTTP) — never in `localStorage`.
   - 4 enforced roles:
     - `admin` — Full system configuration, role promotion/suspension, 16-day assessment CRUD, analytics & grievance resolution.
     - `manager` (Manager / HOD) — Campus-wide grievance management, analytics, read-only user & assessment overview (blocked from modifying Admin settings/roles).
     - `faculty` (Employee / Faculty) — Grievance submission & tracking, 16-day assessments, AI/Vector Assistant.
     - `student` (Student / User) — Grievance submission/withdrawal, tracking, 16-day assessments, AI/Vector Assistant.

4. **Module 4 — OWASP Top 10 Security Hardening**
   - **Helmet.js** + Content Security Policy (CSP) & disabled `X-Powered-By`.
   - **NoSQL Injection Prevention** blocking `$`-prefixed operators, `.`-containing keys, and prototype pollution keys (`__proto__`, `constructor`, `prototype`).
   - **Zod Validation** on request bodies, query parameters, and route parameters.
   - **Multer File Upload Security**: 2.5 MB limit, MIME + extension allowlist (`.png`, `.jpg`, `.jpeg`, `.webp`), magic-byte header verification, UUID filenames, executable rejection, and `path.resolve` + `path.sep` traversal confinement.
   - **Rate Limiting**: Global API limiter, strict Auth limiter, and dedicated AI endpoint limiter (`429`).
   - **CSRF Origin Guard** + centralized error handler suppressing internal stack traces.

5. **Module 5 — Server-Side AI & Pinecone Vector Safety**
   - `@google/genai` running strictly on the backend (`process.env.GEMINI_API_KEY`).
   - `@pinecone-database/pinecone` with server-enforced metadata filtering (`ownerId` / `visibility`) + post-retrieval ownership verification (`validateRetrievedPermissions`). Fails closed (`503`) if Pinecone env vars are unset.

6. **Module 6 — Testing & DevOps**
   - **Jest + Supertest** test suite (`/tests/*.test.ts`) verifying bcrypt rounds, HttpOnly cookies, expired/tampered JWT rejection, 4-role RBAC, NoSQL injection blocking, file upload security, 16-day assessments, rate limiting, and Pinecone tenant isolation.
   - **GitHub Actions CI/CD** (`.github/workflows/ci.yml`), `vercel.json`, and `render.yaml`.

---

## Project Structure

```text
├── frontend/
│   └── src/
│       ├── components/   # Layouts, Modals, AuthPortal, ProtectedRoute, OfflineIndicator
│       ├── context/      # Cookie-hydrated AuthContext
│       ├── hooks/        # Online/offline status hook
│       ├── lib/          # Axios API client, Socket.io client, offlineStore
│       └── pages/        # Public, Student/Faculty & Admin/Manager pages
├── backend/
│   ├── middleware/       # auth.ts (JWT cookies/RBAC), security.ts (Helmet/NoSQL/Zod/Errors), upload.ts
│   ├── models/           # Mongoose schemas (User, Complaint, Notification, Settings, Assessments)
│   ├── routes/           # authRoutes, complaintRoutes, assessmentRoutes, aiRoutes, adminRoutes
│   ├── services/         # aiService (Gemini), pineconeService (Vector isolation), realtime (Socket.io)
│   ├── store/            # assessmentsSeed.ts (16 days) & repository.ts (Atlas + local JSON)
│   ├── validation/       # Zod validation schemas
│   ├── app.ts            # Express app & security pipeline factory
│   └── server.ts         # Standalone API + Socket.io entrypoint
├── shared/               # Shared TypeScript interfaces & role labels
├── tests/                # Jest + Supertest WAPT & integration tests
├── docs/                 # WAPT checklist & Viva Architecture documentation
├── .github/workflows/    # CI/CD pipeline (lint, Jest, build, audit)
├── vercel.json           # Frontend Vercel deployment config
├── render.yaml           # Backend Render blueprint
└── server.ts             # Unified dev/production server (Port 3000)
```

---

## Running Locally

### Option A — Unified Dev Server (Port 3000)
```bash
npm install
cp .env.example .env
npm run dev
```

### Option B — Separated Frontend + Backend Terminals
Terminal 1 (Backend on Port 5000):
```bash
npm run dev:backend
```
Terminal 2 (Frontend on Port 3000 with `/api` + `/socket.io` proxy):
```bash
npm run dev:frontend
```

### Verification Commands
```bash
npm run lint    # TypeScript check
npm test        # Jest + Supertest WAPT & functional suite
npm run build   # Production Vite + Workbox PWA build
```

---

## Cloud Deployment Guide (Vercel + Render + MongoDB Atlas)

1. **MongoDB Atlas**: Create a cluster and database user, allow Render to connect (prefer allowlisting Render's outbound IPs when available; `0.0.0.0/0` permits access attempts from any IP and should be used only when necessary), and copy the SRV URI. Keep the URI private.
2. **Backend on Render (`render.yaml`)**:
   - Connect repository -> Render detects `render.yaml` (`startCommand: npm run dev:backend`, health check `/api/health`).
   - Configure `MONGODB_URI` with the Atlas URI (the backend also accepts `MONGO_URL`), `JWT_SECRET` (auto-generated), and `FRONTEND_ORIGIN` (the exact Vercel site origin, e.g. `https://your-site.vercel.app`). Add optional AI service keys only if those features are used.
   - Render sets `PORT` automatically. The backend listens on that port and `/api/health` should report `"database":"mongodb"` after deployment.
3. **Frontend on Vercel (`vercel.json`)**:
   - In Project Settings → Environment Variables, set `VITE_API_BASE_URL` to the Render backend's public base URL (for example `https://spark-desk-api.onrender.com`, without `/api`). Set it for the deployment environment(s) you use.
   - Redeploy after setting the variable; it is embedded at build time. The Vercel project hosts the frontend, while the API and MongoDB connection run through Render.
