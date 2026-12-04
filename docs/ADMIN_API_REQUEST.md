# Admin API Request (Proposal)

**Status:** PROPOSED — not implemented.

The admin dashboard shows three pages with mock data labelled "Demo data":

- Hospital Verification — `admin/src/pages/VerificationPage.tsx`
- Users (ban/unban) — `admin/src/pages/UsersPage.tsx`
- Fraud Flags — `admin/src/pages/FraudPage.tsx`

None of these pages call real backend endpoints because `docs/API.md` has no `/api/admin/*` endpoints. This document proposes the database changes and admin endpoints the backend owner should build so the admin dashboard can stop using mock data.

---

## What exists today (facts)

- `docs/API.md` has no `/api/admin/*` endpoints.
- The users table has no `is_banned` (or `status`) column.
- `hospitals.is_verified` defaults to `true`; there are no `verified_at` or `verification_doc_url` columns.
- There is no table for fraud flags.

---

## Proposed database changes

Each row below is a **proposal**, not an existing column or table.

| Table | Change | Type / Notes | Status |
|---|---|---|---|
| `users` | `is_banned` | `BOOLEAN DEFAULT false` | proposal |
| `hospitals` | `verification_status` | `'pending' \| 'approved' \| 'rejected'` | proposal |
| `hospitals` | `verified_at` | `TIMESTAMPTZ` | proposal |
| `fraud_flags` | new table | `id, rule, severity ('low' \| 'medium' \| 'high'), subject, detail, flagged_at, dismissed boolean` | proposal |

**Open question for backend owner:** hospitals.is_verified already exists (default true). Should verification_status replace it, or should both be kept in sync? New hospitals should not be verified by default.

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

## Security prerequisite

Admin endpoints should not be built until `POST /api/auth/supabase-sync` is fixed (GitHub Issue #1): it does not verify the Supabase token, trusts a client-supplied role, and issues a JWT even if the database upsert fails.

All `/api/admin/*` routes must take the role from a verified token, never from the request body.

---

## Docs mismatch to fix

The mock-memory backend's `GET /api/donors` returns extra fields `area` and `isAvailableP2P` that are not in `docs/API.md`. The backend owner should either document or remove them.

The GET /api/hospitals response example in docs/API.md includes "verifiedAt", but schema.sql has no verified_at column. The backend owner should confirm where this value comes from.

---

## Admin UI mapping

| Admin page | Proposed endpoints | Page file in `admin/src/pages` | Mock data source in `admin/src/mock` |
|---|---|---|---|
| Hospital Verification | `GET /api/admin/hospitals/pending`, `PUT /api/admin/hospitals/:id/verify` | `VerificationPage.tsx` | `data.ts` |
| Users (ban/unban) | `GET /api/admin/users`, `PUT /api/admin/users/:id/ban` | `UsersPage.tsx` | `data.ts` |
| Fraud Flags | `GET /api/admin/fraud-flags`, `PUT /api/admin/fraud-flags/:id/dismiss` | `FraudPage.tsx` | `data.ts` |

Type definitions live in `admin/src/mock/types.ts`.
