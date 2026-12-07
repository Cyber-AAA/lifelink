# Admin API Request (Proposal)

**Status:** IMPLEMENTED in backend (backend/src/routes/admin.routes.ts, merged with PR #29). This file keeps the original proposal for reference. The admin pages Verification, Users and Fraud Flags still use mock data (Demo data banner); connecting them to these endpoints is not done yet (it needs PostgreSQL, an admin user and an admin login).

The admin dashboard shows three pages with mock data labelled "Demo data":

- Hospital Verification — `admin/src/pages/VerificationPage.tsx`
- Users (ban/unban) — `admin/src/pages/UsersPage.tsx`
- Fraud Flags — `admin/src/pages/FraudPage.tsx`

None of these pages call real backend endpoints because `docs/API.md` had no `/api/admin/*` endpoints. This document proposed the database changes and admin endpoints the backend owner should build so the admin dashboard can stop using mock data. The endpoints have since been implemented in `backend/src/routes/admin.routes.ts`.

---

## Current state (verified in code)

- `docs/API.md` documents `/api/admin/*` endpoints (docs/API.md:701-832).
- The users table has `is_banned` column (backend/src/db/schema.sql:34).
- `hospitals` table has `verification_status`, `verified_at` columns (backend/src/db/schema.sql:56-57).
- `fraud_flags` table exists with columns: `id, rule, severity, subject, detail, flagged_at, dismissed` (backend/src/db/schema.sql:172-180).

---

## Proposed database changes

Each row below was a **proposal**, now implemented.

| Table | Change | Type / Notes | Status |
|---|---|---|---|
| `users` | `is_banned` | `BOOLEAN DEFAULT false` | implemented |
| `hospitals` | `verification_status` | `'pending' \| 'approved' \| 'rejected'` | implemented |
| `hospitals` | `verified_at` | `TIMESTAMPTZ` | implemented |
| `fraud_flags` | new table | `id, rule, severity ('low' \| 'medium' \| 'high'), subject, detail, flagged_at, dismissed boolean` | implemented |

hospitals.is_verified default is `false` (backend/src/db/schema.sql:55). `verification_status` defaults to `'pending'` (backend/src/db/schema.sql:56). The `PUT /api/admin/hospitals/:id/verify` handler updates `is_verified` — set to `true` when `status = 'approved'`, `false` when `status = 'rejected'` — and sets `verified_at` to `NOW()` on approve, `NULL` on reject (backend/src/routes/admin.routes.ts:286-299).

---

## Proposed endpoints

All responses use the standard envelope `{ success, message, data }` from `docs/API.md`. All routes require the **admin** role, taken from a verified token only (never from the request body).

### `GET /api/admin/users`
List users for the Users page.

* **Auth:** admin role only
* **Request Body:** none
* **Response (200 OK):**
  ```json
  {
    "success": true,
    "message": "Users retrieved",
    "data": [
      {
        "id": "usr_001",
        "name": "Sarah Jenkins",
        "email": "sarah.jenkins@gmail.com",
        "role": "donor",
        "bloodGroup": "O-",
        "isBanned": false
      }
    ]
  }
  ```

### `PUT /api/admin/users/:id/ban`
Ban or unban a user.

* **Auth:** admin role only
* **Request Body:**
  ```json
  { "isBanned": true }
  ```
* **Response (200 OK):**
  ```json
  {
    "success": true,
    "message": "User banned",
    "data": {
      "id": "usr_001",
      "isBanned": true
    }
  }
  ```

### `GET /api/admin/hospitals/pending`
List hospitals awaiting verification for the Hospital Verification page.

* **Auth:** admin role only
* **Request Body:** none
* **Response (200 OK):**
  ```json
  {
    "success": true,
    "message": "Pending hospitals retrieved",
    "data": [
      {
        "id": "hosp_001",
        "name": "City General Hospital",
        "licenseNumber": "HOSP-2024-001",
        "address": "100 Healthcare Blvd, Metro City",
        "contactPhone": "+1-555-0199",
        "verificationStatus": "pending",
        "verifiedAt": null
      }
    ]
  }
  ```

### `PUT /api/admin/hospitals/:id/verify`
Approve or reject a hospital's verification.

* **Auth:** admin role only
* **Request Body:**
  ```json
  { "status": "approved" }
  ```
  or `{ "status": "rejected" }`
* **Response (200 OK):**
  ```json
  {
    "success": true,
    "message": "Hospital verification status updated",
    "data": {
      "id": "hosp_001",
      "verificationStatus": "approved",
      "verifiedAt": "2026-12-04T13:00:00.000Z"
    }
  }
  ```

### `GET /api/admin/fraud-flags`
List fraud flags for the Fraud Flags page.

* **Auth:** admin role only
* **Request Body:** none
* **Response (200 OK):**
  ```json
  {
    "success": true,
    "message": "Fraud flags retrieved",
    "data": [
      {
        "id": "ff_001",
        "rule": "multiple_accounts_same_phone",
        "severity": "high",
        "subject": "usr_002",
        "detail": "Two accounts registered with the same phone number",
        "flaggedAt": "2026-12-03T09:00:00.000Z",
        "dismissed": false
      }
    ]
  }
  ```

### `PUT /api/admin/fraud-flags/:id/dismiss`
Dismiss a fraud flag.

* **Auth:** admin role only
* **Request Body:** none
* **Response (200 OK):**
  ```json
  {
    "success": true,
    "message": "Fraud flag dismissed",
    "data": {
      "id": "ff_001",
      "dismissed": true
    }
  }
  ```


---

## Differences from the proposal

The implemented endpoints in `backend/src/routes/admin.routes.ts` differ from this proposal in the following ways:

1. **Extra response fields in `GET /api/admin/users`** — The real endpoint returns additional columns from the database: `phone`, `isVerified`, `createdAt`. The proposal only listed `id, name, email, role, bloodGroup, isBanned`.

2. **Extra response fields in `GET /api/admin/hospitals/pending`** — The real endpoint returns `submittedAt` (aliased from `created_at`) and `createdAt` in addition to the proposal's fields. The `verifiedAt` field is also always present (can be `null`).

3. `GET /api/admin/fraud-flags` - response shape matches the proposal; the only addition is the `?includeDismissed=true` query (see item 5).

4. **Query parameter `?status=` on `GET /api/admin/hospitals/pending`** — The implemented endpoint accepts an optional `status` query parameter (`pending` | `approved` | `rejected` | `all`, default `pending`), allowing filtering beyond just pending hospitals.

5. **Query parameter `?includeDismissed=` on `GET /api/admin/fraud-flags`** — The implemented endpoint accepts `includeDismissed=true` to include dismissed flags; default is `false` (only active flags).

6. **Admin self-ban prevention** — `PUT /api/admin/users/:id/ban` returns `400 Bad Request` if an admin attempts to ban their own account (`userId === req.user!.id && isBanned`).

7. **UUID validation** — All `:id` path parameters are validated as UUID format (`isUuid` helper); invalid formats return `400 Bad Request`.

8. **Memory-mode fallback** — When `DATABASE_URL` is not configured (no PostgreSQL), the endpoints serve mock data from in-memory arrays (`memoryUsers`, `memoryHospitals`, `memoryFraudFlags`). The memory-mode fallback has no admin user by default, so in memory mode there is no admin user and no supported way to obtain an admin token.

9. **Role enforcement** — The `requireRole('admin')` middleware checks `req.user.role`, which `requireAuth` resolves from the database when PostgreSQL is available (overwriting the token's role with the DB value) and from token claims when it is not, never from the request body.

10. **`verified_at` behavior** — On `PUT /api/admin/hospitals/:id/verify`, `verified_at` is set to `NOW()` only when `status = 'approved'`; when `status = 'rejected'`, `verified_at` is set to `NULL`.

---

## Security status (supabase-sync)

Status note verified by reading `backend/src/routes/auth.routes.ts` only (not runtime tested):

- `POST /api/auth/supabase-sync` requires a Supabase access token in the `Authorization` header and verifies it server-side via Supabase Auth (`/auth/v1/user`); `id` and `email` come only from that verified response.
- Client-supplied `role` is ignored — new users are created with role `'donor'`; existing users keep their database role (the upsert does not overwrite `role`).
- A failed database upsert returns `500 Internal Server Error` and no token is issued.
- The endpoint does not itself check whether the email is confirmed; it only records `isVerified` from Supabase's `email_confirmed_at`, `phone_confirmed_at`, or `confirmed_at`.

Verified by reading code only, not runtime tested.

All `/api/admin/*` routes must take the role from a verified token, never from the request body.

---



## Admin UI mapping

| Admin page | Admin endpoints (implemented in backend) | Page file in `admin/src/pages` | Mock data source in `admin/src/mock` |
|---|---|---|---|
| Hospital Verification | `GET /api/admin/hospitals/pending`, `PUT /api/admin/hospitals/:id/verify` | `VerificationPage.tsx` | `data.ts` |
| Users (ban/unban) | `GET /api/admin/users`, `PUT /api/admin/users/:id/ban` | `UsersPage.tsx` | `data.ts` |
| Fraud Flags | `GET /api/admin/fraud-flags`, `PUT /api/admin/fraud-flags/:id/dismiss` | `FraudPage.tsx` | `data.ts` |

The admin pages currently still use mock data (Demo data banner); connecting them to these endpoints is not done yet.

Type definitions live in `admin/src/mock/types.ts`.

---

## Running the admin endpoints

Verified from `backend/src/routes/admin.routes.ts` and `backend/src/middleware/auth.ts`:

1. **PostgreSQL connection required** — The endpoints query the database via `pool` (imported from `../db/pool.js`). When `DATABASE_URL` is not set, `pool` is undefined and the code falls back to in-memory mock arrays (`memoryUsers`, `memoryHospitals`, `memoryFraudFlags`).

2. **Admin user must exist in database** — `requireAuth` (backend/src/middleware/auth.ts:53-65) resolves `req.user.role` from the database when a PostgreSQL pool exists; `requireRole('admin')` (backend/src/middleware/auth.ts:100) then checks `req.user.role`. In memory mode there is no admin user and no supported way to obtain an admin token.

3. **Token acquisition** — An admin token is obtained via `POST /api/auth/supabase-sync` after the admin user exists in the database. The token's `role` claim comes from the database `role` column at login/sync time. The `POST /api/auth/supabase-sync` handler preserves existing roles on conflict (it does not overwrite `role`), so an existing admin keeps the `admin` role.
