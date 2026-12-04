# LifeLink — Local Setup (Windows / PowerShell)

## 1. Overview

- Backend: Node + Express + TypeScript, port `5001` (env `PORT`). Base URL `http://localhost:5001/api`, health at `/api/health`.
- Admin: React 19 + Vite, default dev port `5173`.
- Mobile: Expo ~52 (React Native 0.76), run via Expo Go on a phone.
- Backend can run in "Mock Memory Fallback" mode with no database, or with PostgreSQL + PostGIS when `DATABASE_URL` is set.

## 2. Prerequisites

- Node 20 (CI uses Node 20; no `engines`/`.nvmrc` in repo; README badge says Node 18+).
- Git.
- Expo Go on a physical phone (for mobile).
- Optional: PostgreSQL with PostGIS extension (for DB mode).

## 3. Quick start (Mock mode, no DB)

Run each service in its own terminal.

Backend:

```powershell
cd backend
npm install
npm run dev
```

Admin:

```powershell
cd admin
npm install
npm run dev
```

Mobile:

```powershell
cd mobile
npm install
npm start
```

Environment files: the backend loads `../.env` relative to its cwd (root `.env`) as primary, then falls back to a local `.env`. Copy root `.env.example` to root `.env` (primary location per code); `backend/.env` also works as a fallback, but the root `.env` is the recommended location.

Admin env: copy `admin/.env.example` to `admin/.env` and set `VITE_API_URL=http://localhost:5001/api`.

Mobile env: no `mobile/.env.example`, `app.json`/`app.config.*`, or mobile README documents `EXPO_PUBLIC_API_URL`/`EXPO_PUBLIC_SOCKET_URL` (NOT FOUND in repo). They are read from `process.env` in `mobile/services/api.ts` and `mobile/services/socket.ts` with defaults. General Expo behavior (not repo-verified): Expo reads `EXPO_PUBLIC_*` from the process env or a `mobile/.env` file.

## 4. Optional: PostgreSQL + PostGIS mode

Set `DATABASE_URL` in root `.env`, then:

```powershell
cd backend
npm run db:migrate
```

```powershell
cd backend
npm run db:seed
```

`db:migrate`/`db:seed` exit if `DATABASE_URL` is empty. Requires PostGIS (`CREATE EXTENSION postgis` in `schema.sql`).

## 5. Environment variables

| Variable | Used by | Required/Optional | Default | Status |
|---|---|---|---|---|
| DATABASE_URL | backend | optional | (empty) | used (empty => mock mode) |
| FIREBASE_PROJECT_ID | template only | - | - | in template, not used in code |
| FIREBASE_PRIVATE_KEY | template only | - | - | in template, not used in code |
| FIREBASE_CLIENT_EMAIL | template only | - | - | in template, not used in code |
| TWILIO_ACCOUNT_SID | backend | optional | (empty) | used; simulator if missing or contains "xxxx" |
| TWILIO_AUTH_TOKEN | backend | optional | (empty) | used; simulator if missing or contains "xxxx" |
| TWILIO_PHONE_NUMBER | backend | optional | (empty) | used; simulator if missing |
| GOOGLE_MAPS_API_KEY | template only | - | - | in template, not used in code |
| JWT_SECRET | backend | required for prod | dev default | used (dev default present) |
| JWT_EXPIRY | backend config | optional | 15m | defined in config (config.jwtExpiry); NOT used in token signing — OTP-issued JWT uses hardcoded 30d, supabase-sync JWT uses hardcoded 30d |
| REDIS_URL | template only | - | - | in template, not used in code |
| NODE_ENV | backend | optional | development | used |
| PORT | backend | optional | 5001 | used |
| ML_SERVICE_URL | backend config | optional | http://localhost:8000 | in config, not used elsewhere |
| CORS_ORIGIN | backend config | optional | * | in config, not used elsewhere (app uses ALLOWED_ORIGIN) |
| ALLOWED_ORIGIN | backend (app.ts) | optional | * | used; missing from templates |
| VITE_API_URL | admin | required | - | used |
| EXPO_PUBLIC_API_URL | mobile | optional | http://localhost:5001/api | used via default; missing from templates |
| EXPO_PUBLIC_SOCKET_URL | mobile | optional | http://localhost:5001 | used via default; missing from templates |

## 6. Verify it works

- Backend health: `GET http://localhost:5001/api/health` returns status ok and engine info.
- Admin build:

```powershell
cd admin
npm run build
```

- Backend lint (optional):

```powershell
cd backend
npm run lint
```

- Backend optional test scripts: `npm run test:demo`, `npm run test:p2p`, `npm run test:auth`.

## 7. Known limitations

- Admin has no login; Verification, Users, Fraud Flags pages use mock data only. Admin login is Planned; GitHub Issue #7 (supabase-sync security flaw) is still open. Do not treat admin as production-ready.
- Mobile physical devices cannot reach `localhost`; point `EXPO_PUBLIC_API_URL`/`EXPO_PUBLIC_SOCKET_URL` at the PC LAN IP (general practice, not verified in repo).
- Push (FCM) is not implemented; only socket `notification:push` + SMS (simulator or Twilio).
- `ml-service` has no code (README proposal only). `shared/types.ts` is not imported by any package.
- `schema.sql` already includes P2P columns, `chat_permission`, `messages` table, and `UNIQUE(request_id, donor_id)`.
- JWT expiry: config.jwtExpiry is defined but unused; both OTP-issued and supabase-sync tokens use hardcoded 30d (see table).
- `expo-secure-store` is not listed in `mobile/package.json`; on native, `mobile/services/storage.ts` uses expo-secure-store when available, otherwise falls back to an in-memory store, so the token is lost after app restart. On web it uses `window.localStorage`. (inference: native token does not persist without expo-secure-store)
- In simulator mode the OTP is returned as `debugOtpCode` in the OTP response.
- CORS `*` is for development only.

## 8. CI

`.github/workflows/ci.yml` runs only for admin: `npm ci`, `npm run build`, Node 20.
