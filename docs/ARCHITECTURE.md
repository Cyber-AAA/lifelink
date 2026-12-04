# LifeLink — Architecture (CMPE-311)

Short architecture overview for the LifeLink blood donation project. This document
describes only what is present in the repository. Anything not verifiable from the
code is marked **Not verified**. Feature maturity is labelled **Implemented**,
**Partial**, or **Planned**.

---

## 1. Overview

LifeLink is a blood donation platform with two client surfaces (mobile app, admin
dashboard) and one backend API. The backend is a Node/Express service that talks to a
PostgreSQL + PostGIS database for spatial donor matching, and falls back to in-memory
mock data when no `DATABASE_URL` is configured. Real-time features use Socket.io. The
ml-service is a proposal only (no code).

```mermaid
flowchart LR
    Mobile["Mobile (Expo)"]
    Admin["Admin (React + Vite)"]
    Backend["Backend (Node + Express)"]
    DB[("PostgreSQL + PostGIS")]
    Mem["In-memory mock fallback"]
    SIO["Socket.io real-time"]

    Mobile -->|"HTTP /api"| Backend
    Admin -->|"HTTP /api"| Backend
    Backend -->|"DATABASE_URL set"| DB
    Backend -->|"DATABASE_URL empty"| Mem
    Backend --- SIO
    Mobile --- SIO
```

---

## 2. Components

| Component | Tech | Folder | Status |
|-----------|------|--------|--------|
| Mobile app | Expo ~52, React Native, expo-router, axios, socket.io-client | `mobile/` | Partial |
| Admin dashboard | React 19, Vite, TypeScript, Tailwind v4, axios, react-query, recharts | `admin/` | Partial |
| Backend API | Node, Express, TypeScript, Socket.io, pg, zod, JWT, helmet, rate limit | `backend/` | Partial |
| Shared types | TypeScript types file | `shared/types.ts` | Planned (not imported by any package) |
| ML service | — | `ml-service/` | Planned (README proposal only, no code) |

Note: `shared/types.ts` exists but is **not imported** by any package; each package
defines its own types.

---

## 3. Backend structure

```
backend/src/
  server.ts            HTTP server + Socket.io
  app.ts               helmet, CORS (ALLOWED_ORIGIN), body parse, rate limit, mounts /api
  config/env.ts        environment config
  routes/              route modules (see table)
  middleware/          auth.ts (requireAuth JWT verify), errorHandler.ts
  db/                  pool.ts, schema.sql, seeds.sql
  services/            matchingEngine, dbMatchingEngine, notificationService,
                       smsService, socketService, chatPermissionService
```

Route mounts (from `backend/src/routes/index.ts`, all under `/api`):

| Mount | Module |
|-------|--------|
| `/api/auth` | authRouter |
| `/api/requests` | requestsRouter |
| `/api/hospitals` | hospitalsRouter |
| `/api/camps` | campsRouter |
| `/api/donors` | donorsRouter |
| `/api/chat` | chatRouter |
| `/api/health` | inline health check |

There are **no** `/api/admin/*` routes in the code (an admin API is only *proposed* in
`docs/ADMIN_API_REQUEST.md`).

Global middleware (`app.ts`): `helmet`, CORS via `ALLOWED_ORIGIN` (defaults to `*`),
JSON body parse capped at 10kb, and a global rate limit of **200 requests / 15 min** per IP.

---

## 4. Authentication

Phone OTP is handled directly by the backend. docs/API.md describes email/Google sign-in via Supabase Auth followed by POST /api/auth/supabase-sync. In the repository, no Supabase client was found in mobile/ and mobile email login/register is mock, so this flow is not verified end to end. Email `register`/`login` endpoints return **410 Gone**.

```mermaid
sequenceDiagram
    participant M as Mobile
    participant B as Backend
    M->>B: POST /api/auth/otp/send {phone}
    B-->>M: OTP (debugOtpCode when SMS simulator used)
    M->>B: POST /api/auth/otp/verify {phone, code}
    Note over B: 5 wrong attempts -> lock
    B-->>M: JWT (30d expiry)
```

- OTP codes are stored **in memory** (`otpStore`), expire after 10 minutes (enforced on verify), and are single-use (deleted after successful verify). Brute-force lock after 5 wrong attempts.
- JWT is signed with a hardcoded `30d` expiry.
- **`POST /api/auth/supabase-sync` security note (GitHub Issue #1, still open):** the
  endpoint does **not** verify the Supabase token and trusts the client-supplied `role`.
  Treat this as a known security flaw.
- **Admin dashboard has no authentication** — no login and no `Authorization` header.

---

## 5. Emergency request flow

Flow: create request → PostGIS match → multi-factor rank → notify → donor responds (QR)
→ QR confirm.

```mermaid
sequenceDiagram
    participant U as Requester
    participant B as Backend
    participant DB as PostgreSQL/PostGIS
    participant D as Donor
    participant C as Caller (no auth, no role check)

    U->>B: POST /api/requests
    B->>DB: INSERT blood_requests (PostGIS point)
    B->>DB: dbMatchingEngine.findAndRankDonors (ST_DWithin)
    DB-->>B: candidates
    B->>B: matchingEngine.rankDonors (W1..W5)
    B-->>D: socket notification:push + SMS (critical/urgent)
    D->>B: POST /api/requests/:id/respond
    B-->>D: HTTP response with qrConfirmationCode
    B-->>U: donor:accepted (QR code via socket to all in room)
    C->>B: POST /api/requests/:id/confirm {qrCode}
    B-->>U: donation:confirmed / badge:earned
```

Matching score weights (from `matchingEngine.ts`, stated exactly as coded):

| Weight | Factor | Value |
|--------|--------|-------|
| W1 | Compatibility | 0.30 |
| W2 | Proximity | 0.25 |
| W3 | Availability | 0.25 |
| W4 | Reliability | 0.15 |
| W5 | Recency penalty | 0.05 (subtracted) |

Notes:
- **Push (FCM) is not implemented** — `notificationService` only logs to console and emits
  a Socket.io `notification:push` event. SMS uses Twilio when configured, otherwise a
  simulator (`smsService.ts`).
- Confirm step verifies the QR code, sets request status `fulfilled`, increments
  `total_donations`, inserts `donation_history`, and broadcasts `donation:confirmed` +
  `badge:earned`.
- **Known gap:** `POST /api/requests/:id/confirm` has **no `requireAuth` middleware and no role check** — any caller with a valid QR code can confirm.

---

## 6. Real-time (Socket.io)

Rooms: `user:<userId>` (via `register-user`) and `request:<requestId>` (via
`join-request-room` / `leave-request-room`).

Client emits: `register-user`, `join-request-room`, `leave-request-room`,
`update-donor-status`, `chat:send`, `chat:typing`.

Server emits:

| Event | Purpose |
|-------|---------|
| `notification:push` | Direct push-style alert to a user |
| `emergency:dispatched` | Request room: dispatch summary |
| `emergency:alert` | Direct alert to each matched donor |
| `emergency:new` | Global broadcast of a new emergency |
| `donor-status-changed` | Request room: donor status update |
| `chat:message` | Request room: new chat message |
| `chat:typing` | Request room: typing indicator |
| `chat:error` | Direct: rejected message |
| `chat:permission-changed` | Request room: chat permission changed |
| `donor:accepted` | Request room: donor accepted (QR code broadcast to all in room) |
| `donation:confirmed` | Request room: donation confirmed |
| `badge:earned` | Direct: donor badge celebration |

---

## 7. Data model

Tables defined in `backend/src/db/schema.sql` (PostgreSQL + PostGIS):

| Table | Purpose |
|-------|---------|
| `users` | Donors, requesters, hospital_admins, admins (with PostGIS location) |
| `hospitals` | Hospitals / blood banks (has `is_verified BOOLEAN DEFAULT true`) |
| `blood_stock` | Blood unit inventory per hospital |
| `blood_requests` | Emergency / P2P blood requests (with PostGIS point) |
| `request_responses` | Donor acceptance + QR confirmation codes |
| `messages` | In-app chat messages per request |
| `donation_history` | Completed donation log |
| `donation_camps` | Community donation drives / camps |

`users.role` allows `'donor' | 'requester' | 'hospital_admin' | 'admin'`. Hospitals table has `is_verified BOOLEAN DEFAULT true` (no `verified_at` column).

If `DATABASE_URL` is empty, `pool` is `null` (`db/pool.ts`) and the backend serves
in-memory mock data. Seed data lives in `seeds.sql`.

---

## 8. Admin dashboard

- Talks to the backend through an axios instance with baseURL `VITE_API_URL`
  (`admin/src/services/api.ts`). **No auth header is attached.**
- **Real data pages:** Dashboard, Requests, Hospitals, Stock, Camps, Donors, Reports.
- **Mock pages** (show a "Demo data" banner, from `admin/src/mock/data.ts`):
  Verification, Users, Fraud Flags.
- Because no `/api/admin/*` routes exist, admin-only operations are not backed by the
  current backend (see `docs/ADMIN_API_REQUEST.md` for the proposal).

---

## 9. Known gaps and limitations

- `POST /api/auth/supabase-sync` does not verify the Supabase token and trusts
  client-supplied role (Issue #1, open).
- Admin dashboard has no login/auth.
- `POST /api/requests/:id/confirm` has no requireAuth and no role check; anyone with a valid QR code can confirm.
- `hospitals.is_verified` defaults to true and, per STEP 1 (b), no code toggles it to false; the admin Verification page is mock, so hospital verification is not really implemented.
- Hardcoded demo coordinates and default `requesterId` = `usr_current` /
  default donor id in `requests.routes.ts`.
- `ALLOWED_ORIGIN` is read in `app.ts` but missing from the env template.
- `FIREBASE_*`, `GOOGLE_MAPS_API_KEY`, `REDIS_URL` are unused in code.
- Push notifications (FCM) are not implemented (console + socket only).
- Mobile email login/register is mock; Supabase client not found in mobile; QR scan
  screen uses a hardcoded request id (Partial).
- Hospital `verifiedAt` is hardcoded sample data (not a schema column).
- `shared/types.ts` is not imported anywhere.
- Nothing here should be read as a verified end-to-end working system.

---

## 10. Related docs

- [API contract](API.md)
- [SRS](SRS.md)
- [Setup](SETUP.md)
- [Admin API request (proposal)](ADMIN_API_REQUEST.md)