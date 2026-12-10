# SPARK Desk — Architecture, WAPT Viva Guide & Presentation Script

---

## Part 1: 15-Section Technical & Security Architecture

### 1. System Overview & Problem Statement
SPARK Desk streamlines campus grievance resolution while serving as a practical cybersecurity and full-stack assessment training portal. Students and faculty raise trackable complaints with photo evidence, receive real-time WebSocket updates, complete 16 daily security & coding assessments, and use server-side Gemini AI triage and Pinecone semantic search.

### 2. Tech Stack & Runtime Separation
- **Frontend SPA (`/frontend/src`)**: React 19, TypeScript, Vite 8, Tailwind CSS v4, Axios (`withCredentials: true`), Socket.io Client, Workbox PWA (`vite-plugin-pwa`).
- **Backend API (`/backend`)**: Node.js 22, Express 4, Mongoose 9 (MongoDB Atlas in production, local JSON fallback in development), Socket.io 4, Helmet 9, Zod 4, Multer 2, bcryptjs 3, jsonwebtoken 9.
- **Shared Contract (`/shared/types.ts`)**: Shared TypeScript domain interfaces ensuring frontend and backend API parity.

### 3. Database Architecture & Dual Engine Persistence
- `backend/models/schemas.ts` defines Mongoose collections: `User`, `Complaint`, `Notification`, `CampusSetting`, `AssessmentDay`, `AssessmentAttempt`.
- `backend/store/repository.ts` connects to MongoDB Atlas using `MONGODB_URI` (or `MONGO_URL`). It falls back to `data/sparkdesk-store.json` only in development; production startup fails when MongoDB is not configured or cannot be reached.

### 4. Authentication Lifecycle (HttpOnly Cookie Architecture)
1. Client submits credentials via Axios (`withCredentials: true`, `X-Requested-With: XMLHttpRequest`).
2. Server hashes/verifies passwords using `bcryptjs` (`12` salt rounds).
3. Server signs an HS256 JWT (`exp = 24h`) and sets cookie `sparkdesk_token` with `HttpOnly`, `Path=/`, `SameSite=Lax` (local HTTP) or `Secure; SameSite=None; Partitioned` (HTTPS).
4. Client never reads or persists any JWT in `localStorage`. Page refresh hydrates session via `GET /api/auth/me`.
5. `POST /api/auth/logout` clears `sparkdesk_token` (`Max-Age=0`).

### 5. Role-Based Access Control (4 Roles)
| Role | Grievance Access | Assessment Access | Admin Controls |
|---|---|---|---|
| **Student / User** (`student`) | Own complaints + withdraw `Submitted` | Take 16 quizzes + own history | Blocked (`403`) |
| **Employee / Faculty** (`faculty`) | Own complaints + withdraw `Submitted` | Take 16 quizzes + own history | Blocked (`403`) |
| **Manager / HOD** (`manager`) | View & manage all campus complaints | Read-only overview & scores | Blocked from settings & role edits (`403`) |
| **Admin** (`admin`) | Full control | Full 16-day MCQ CRUD & overview | Full settings, role promotion, suspend/activate |

### 6. 16-Day Assessment Module Design
- `backend/store/assessmentsSeed.ts` initializes 16 distinct days (`Day 01`–`Day 16`, 3 MCQs each covering OWASP Top 10, JWT/Auth, NoSQLi, Multer upload defense, React/Express, Socket.io, CI/CD, and Campus Governance).
- `GET /api/assessments/days/:dayNumber` strips `correctOptionIndex` and `explanation` so client inspection cannot leak answer keys.
- `POST /api/assessments/days/:dayNumber/submit` grades answers strictly on the server, calculates score and percentage, stores the attempt, emits `assessment:submitted` over Socket.io, and returns detailed explanations.

### 7. Real-Time Socket.io Event Flow
- `backend/services/realtime.ts` authenticates every Socket.io handshake using the `sparkdesk_token` HttpOnly cookie before joining private rooms (`user:<subId>`, `role:<role>`).
- Mutations (`POST /api/complaints`, `PATCH /api/complaints/:id`, `POST /api/assessments/days/:day/submit`) push targeted updates to owners and staff rooms without broadcasting private data globally.

### 8. OWASP Top 10 Defense-in-Depth
- **Injection (A03)**: `sanitizeNoSqlInjection` rejects `$`-prefixed operators, dotted keys, and prototype pollution keys (`__proto__`, `constructor`, `prototype`).
- **Broken Access Control (A01)**: Every route checks `requireAuth` + role middleware + resource ownership (`studentId === authUser.sub` or `userId === authUser.sub`).
- **Cryptographic Failures (A02)**: Bcrypt 12 rounds + HS256 JWT + `crypto.timingSafeEqual` for admin passcodes.
- **Insecure Design / File Uploads (A04)**: Magic-byte header detection + UUID storage + `path.sep` traversal guard.
- **Security Misconfiguration (A05)**: Helmet CSP, disabled `X-Powered-By`, sanitized 500 responses.

### 9. Secure File Upload Pipeline
1. Multer buffers upload in memory (`<= 2.5 MB`, max 1 file).
2. `fileFilter` blocks `..` and dangerous extensions (`.exe`, `.sh`, `.js`, `.php`, `.svg`, `.html`).
3. `detectMagicMime` checks raw binary magic bytes (`89 50 4E 47` PNG, `FF D8 FF` JPEG, `RIFF....WEBP`).
4. File is written under UUID filename (`<uuid>.png`) resolved strictly inside `uploads/` (`resolved.startsWith(UPLOADS_DIR + path.sep)`).

### 10. AI Integration & Prompt Governance
- Uses `@google/genai` server-side only (`gemini-4-hydrogen` / `gemini-embedding-2`) behind `requireAuth`, `aiRateLimiter`, and Zod prompt length bounds (`3–1500` chars).
- API keys never exist in Vite `VITE_*` variables or client bundles.

### 11. Vector Database Tenant Isolation (Pinecone)
- Vectors indexed with `ownerId`, `tenantDepartment`, and `visibility` metadata.
- `searchVectorsWithTenantIsolation` injects `$or: [{ ownerId }, { visibility: 'campus' }]` for non-staff roles, followed by post-retrieval `validateRetrievedPermissions` filtering.
- Fails closed with `503` and lists required env vars if `PINECONE_API_KEY` or `PINECONE_INDEX` is missing.

### 12. Offline PWA Synchronization
- Workbox caches static shell, campus artwork, and `/api/` `NetworkFirst` responses.
- `offlineStore.ts` queues offline mutations (`create_complaint`, `update_complaint`, `update_profile`, `update_settings`) and syncs automatically upon reconnect via Axios + HttpOnly cookies.

### 13. Automated Testing Strategy (Jest + Supertest)
- 5 dedicated suites under `tests/`: `auth.test.ts`, `rbac.test.ts`, `owasp.test.ts`, `assessments.test.ts`, `ai.test.ts` running against an isolated temporary datastore.

### 14. CI/CD Pipeline Architecture
- `.github/workflows/ci.yml` executes on every push/PR: dependency install -> `npm run lint` (`tsc --noEmit`) -> `npm test` -> `npm run build` -> `npm audit --audit-level=high`.

### 15. Production Deployment Topology
- **Frontend**: Static Vite PWA hosted on Vercel (`vercel.json` SPA rewrites).
- **Backend**: Node/Express/Socket.io Web Service hosted on Render (`render.yaml`).
- **Persistence**: MongoDB Atlas (`MONGODB_URI`) + Pinecone Index (`PINECONE_INDEX`).

---

## Part 2: 10-Minute Presentation Script

1. **[0:00–1:30] Problem & Architecture**: Introduce SPARK Desk, show the landing page (`HomePage`) and separated `frontend/`, `backend/`, `shared/` architecture with MongoDB Atlas + local JSON fallback + offline PWA.
2. **[1:30–3:00] Authentication & 4-Role RBAC**: Show `/login` tabs (`Student`, `Faculty`, `Manager / HOD`, `Admin`). Explain `bcryptjs` (12 rounds) and open Browser DevTools -> **Application -> Cookies vs LocalStorage** to prove the JWT is strictly inside an `HttpOnly` cookie and `localStorage` contains zero tokens.
3. **[3:00–5:00] Live Grievance Workflow & Socket.io**: Submit a grievance with a PNG upload on Student portal (using magic-byte upload verification), then open Admin/Manager Dashboard side-by-side and show instant Socket.io real-time update + status transition notification.
4. **[5:00–7:00] 16-Day Assessment Module**: Open `/student/assessments`. Show cumulative score, completed/pending count, progress %, launch Day 01 timed quiz, submit, and inspect server-graded answer explanations. Switch to Admin `/admin/assessments` to demonstrate MCQ question CRUD.
5. **[7:00–8:30] OWASP Top 10 & AI Safety Demo**: Run live `curl` demonstrations showing `$ne` NoSQL operator block (`400`), `.exe` upload block (`400`), cross-user assessment query block (`403`), and AI status / rate limiting (`429`/`503`).
6. **[8:30–10:00] Automated Tests, CI/CD & Wrap-up**: Show `npm test` (Jest + Supertest passing), `.github/workflows/ci.yml`, and take panel questions.

---

## Part 3: Live Security Demo Playbook (`curl` / Terminal)

```bash
# 1. Verify Helmet CSP & disabled X-Powered-By
curl -i http://localhost:3000/api/health

# 2. Verify NoSQL Injection Prevention ($ne operator -> 400 Bad Request)
curl -i -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":{"$ne":""},"password":"test","role":"student"}'

# 3. Verify Privilege Escalation Prevention (role: admin -> 403/400)
curl -i -X POST http://localhost:3000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"name":"Bad Actor","email":"bad@campus.edu","department":"CSE Department","password":"Password#123","role":"admin"}'

# 4. Verify Invalid JWT Rejection (401)
curl -i http://localhost:3000/api/auth/me \
  -H "Cookie: sparkdesk_token=fake.invalid.jwt"
```

---

## Part 4: 30 WAPT & Full-Stack Viva Q&As

1. **Why use HttpOnly cookies instead of `localStorage` for JWTs?** Because `localStorage` is readable via JavaScript (`document` / XSS payloads), whereas `HttpOnly` cookies cannot be read by scripts.
2. **How do you prevent CSRF if auth uses cookies?** By combining `SameSite` cookie attributes, Origin/`Host`/`FRONTEND_ORIGIN` verification in `csrfOriginGuard`, and `X-Requested-With` custom headers.
3. **Why 12 rounds of `bcryptjs`?** Bcrypt applies deliberate key stretching (cost `2^12` iterations) with per-password random salts, slowing offline GPU brute-force attacks while meeting `>=10` salt round policy.
4. **How is privilege escalation prevented during signup?** `authRoutes.ts` validates roles with Zod and explicitly returns `403` if a client attempts to register as `admin` or `manager`; only an authenticated Admin can promote roles via `PATCH /api/users/:id/role`.
5. **What is the difference between `401 Unauthorized` and `403 Forbidden`?** `401` means unauthenticated or invalid/expired credentials; `403` means authenticated identity lacks permission for that role or resource.
6. **How is NoSQL Injection prevented?** `sanitizeNoSqlInjection` recursively rejects `$` operators and dotted keys in `body`, `query`, and `params` before route handlers run, alongside strict Zod type validation.
7. **Why validate files with magic bytes instead of just file extension or `Content-Type`?** Attackers can rename `shell.php` or `payload.exe` to `.png` and spoof `image/png`. Checking magic bytes (`89 50 4E 47` etc.) verifies the actual binary file signature.
8. **How is path traversal prevented on file uploads and downloads?** Uploads are saved under generated `UUID + safeExt`, and both writes and `GET /api/complaints/uploads/:filename` verify `resolved.startsWith(UPLOADS_DIR + path.sep)` plus strict UUID regex validation.
9. **How do you prevent answer cheating in the 16-day quiz API?** `GET /api/assessments/days/:dayNumber` strips `correctOptionIndex` and `explanation`. Grading occurs exclusively server-side inside `submitAssessmentAttempt`.
10. **How do you prevent a student from reading another student's quiz scores (IDOR)?** `GET /api/assessments/dashboard` checks `req.query.userId`; if a non-staff user requests a `userId !== req.authUser.sub`, the server returns `403`.
11. **What does Helmet's CSP header protect against?** Content Security Policy restricts allowed script, style, font, image, and connection origins (`object-src 'none'`), mitigating XSS payload execution and clickjacking (`frame-ancestors`).
12. **Why hide Express stack traces in production?** Stack traces reveal file paths, library versions, and database schema details useful for targeted exploits. Our centralized `errorHandler` maps known errors safely and returns a generic `500` message otherwise.
13. **How are `admin` and `manager` permissions separated?** Both share `requireStaff` for viewing grievances and analytics, while destructive or governance routes (`PATCH /api/settings`, `PATCH /api/users/:id/role`, `PATCH /api/users/:id/status`, assessment question CRUD) enforce `requireAdmin`.
14. **How does Socket.io authenticate real-time connections securely?** `realtime.ts` parses `sparkdesk_token` from the WebSocket upgrade `Cookie` header and verifies the JWT before permitting room joins.
15. **How does Pinecone ensure multi-tenant / per-user isolation?** `searchVectorsWithTenantIsolation` injects metadata filters (`ownerId === userId || visibility === 'campus'`) into Pinecone queries AND runs post-retrieval `validateRetrievedPermissions`.
16. **What happens when Pinecone environment variables are not set?** The backend fails closed with HTTP `503` and clearly lists the missing env vars (`PINECONE_API_KEY`, `PINECONE_INDEX`, `GEMINI_API_KEY`) instead of returning mock search data.
17. **Where is the Gemini API key stored?** Strictly in server-side `process.env.GEMINI_API_KEY`, invoked only by `backend/services/aiService.ts` behind `requireAuth`, `aiRateLimiter`, and Zod validation.
18. **Why add a separate `aiRateLimiter` in addition to `globalApiLimiter`?** LLM and vector embedding calls consume expensive API quota; `aiRateLimiter` limits requests per minute per IP (`429`) to prevent wallet/quota exhaustion DoS attacks.
19. **Why use Zod instead of manual `if (!req.body.x)` checks?** Zod enforces declarative runtime types, string lengths, enums, array bounds, and number ranges uniformly across `body`, `query`, and `params`.
20. **How does Axios handle credentials with HttpOnly cookies?** `apiClient` sets `withCredentials: true`, instructing browsers to include cookies on both same-origin and CORS-configured cross-origin API calls.
21. **How does CORS stay secure when frontend and backend are hosted separately (Vercel + Render)?** `backend/app.ts` allows only the exact `process.env.FRONTEND_ORIGIN` (never `*`) alongside `Access-Control-Allow-Credentials: true`.
22. **How does offline mode work securely?** Read data caches in Workbox/localStorage, mutations queue in an offline outbox, and sync automatically on reconnect using the user's active HttpOnly session cookie (or wait for sign-in).
23. **How are prototype pollution attacks mitigated?** `sanitizeNoSqlInjection` drops `__proto__`, `constructor`, and `prototype` object keys recursively on all parsed JSON payloads.
24. **Why limit Express JSON body size (`6mb`) and Multer upload size (`2.5MB`)?** Prevents memory exhaustion / Denial-of-Service attacks from oversized payloads.
25. **What does `crypto.timingSafeEqual` prevent?** Timing side-channel attacks when comparing secret passcodes byte-by-byte.
26. **How does CI/CD enforce security before deployment?** `.github/workflows/ci.yml` fails the pipeline if TypeScript fails, Jest WAPT tests fail, Vite build fails, or `npm audit --audit-level=high` reports high/critical vulnerabilities.
27. **What happens if `MONGODB_URI` is temporarily unset in local development?** `repository.ts` logs the status cleanly and boots on `data/sparkdesk-store.json` with all 16 assessment days seeded so testing works offline too.
28. **How do you prevent XSS in React?** React auto-escapes JSX interpolation; we avoid `dangerouslySetInnerHTML` and validate uploaded/displayed URLs and MIME types.
29. **What triggers automatic quiz submission in Module 1?** `DailyAssessmentsPage` tracks the countdown timer per session (`durationSeconds`); at `0`, it sets `timedOut: true` and posts answers automatically to `/api/assessments/days/:dayNumber/submit`.
30. **What improvements would scale SPARK Desk further for enterprise campuses?** Adding refresh token rotation backed by Redis session revocation, virus/ClamAV scanning on file uploads, and S3 pre-signed private object storage for attachments.
