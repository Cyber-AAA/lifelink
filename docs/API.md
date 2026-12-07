# 🩸 LifeLink — Official API Contract (v1.0)

> **Base URL:** `http://localhost:5001/api` (Development)  
> **Production Base URL:** `https://your-service.onrender.com/api`  
> **Content-Type:** `application/json`  
> **Auth Header:** `Authorization: Bearer <LIFELINK_JWT>`
> Only `POST /api/auth/supabase-sync` takes a Supabase access token; every other authenticated endpoint uses the LifeLink JWT.

---

## 📋 Standard Enums & Types

### Blood Group
`'A+' | 'A-' | 'B+' | 'B-' | 'AB+' | 'AB-' | 'O+' | 'O-'`

### User Roles
`'donor' | 'requester' | 'hospital_admin' | 'admin'`

### Request Urgency
`'critical' | 'urgent' | 'normal'`

### Request Status
`'open' | 'matching' | 'partially_fulfilled' | 'fulfilled' | 'expired' | 'cancelled'`

### Response Status
`'notified' | 'accepted' | 'declined' | 'donated' | 'no_response'`

---

## 📦 Standard Response Envelope

All API responses strictly adhere to this envelope:

### Success Response
```json
{
  "success": true,
  "message": "Optional descriptive message",
  "data": { ... }
}
```

### Error Response (4xx, 5xx)
```json
{
  "success": false,
  "message": "Error description",
  "errors": [
    {
      "field": "bloodGroup",
      "message": "Invalid blood group format"
    }
  ]
}
```

---

## 🛠 Endpoints Reference

### 1. System & Health

#### `GET /health`
Returns server operational status and timestamp.
* **Auth:** Public
* **Response (200):**
  ```json
  {
    "status": "ok",
    "timestamp": "2026-10-15T06:00:00.000Z",
    "service": "lifelink-backend",
    "version": "1.0.0"
  }
  ```

---

### 2. Authentication (`/api/auth`)

> **How auth works in LifeLink:**
> Email/password, Google OAuth, and session management are fully delegated to **Supabase Auth** on the mobile client.
> The LifeLink backend only issues its own JWT after a Supabase sign-in via `POST /api/auth/supabase-sync`.
> Phone/OTP verification is handled by the LifeLink backend directly (via Twilio SMS).

#### Auth Flow — Email / Password (via Supabase)
```js
// SIGN UP (mobile — no backend call needed)
const { data, error } = await supabase.auth.signUp({ email, password });

// SIGN IN (mobile — no backend call needed)
const { data, error } = await supabase.auth.signInWithPassword({ email, password });

// PASSWORD RESET (mobile — no backend call needed)
await supabase.auth.resetPasswordForEmail(email);

// After any successful Supabase sign-in → sync to LifeLink:
POST /api/auth/supabase-sync   ← returns LifeLink JWT
```

#### Auth Flow — Google OAuth (via Supabase)
```js
// SIGN IN WITH GOOGLE (mobile — opens browser)
const { data, error } = await supabase.auth.signInWithOAuth({ provider: 'google' });

// After redirect back to app → sync to LifeLink:
POST /api/auth/supabase-sync   ← returns LifeLink JWT
```

#### `POST /api/auth/register` — ⛔ 410 Gone
Retired. Use `supabase.auth.signUp()` on the mobile client instead.

#### `POST /api/auth/login` — ⛔ 410 Gone
Retired. Use `supabase.auth.signInWithPassword()` or `signInWithOAuth()` on the mobile client instead.

#### `POST /api/auth/otp/send`
Dispatch a 6-digit phone verification OTP via SMS (Twilio or dev simulator).
* **Auth:** Public
* **Rate Limit:** 5 requests per phone number per hour
* **Request Body:**
  ```json
  { "phone": "+923001234567" }
  ```
  > Phone must be in **E.164 format** — country code prefix required (e.g. `+92` for Pakistan)
* **Response (200 OK):**
  ```json
  {
    "success": true,
    "data": {
      "phone": "+923001234567",
      "simulated": true,
      "debugOtpCode": "482910",
      "expiresInSeconds": 600
    }
  }
  ```
  > `debugOtpCode` only appears in dev mode (when Twilio creds are placeholder). Never present in production.
* **Error (429):** Too many OTP requests — wait before retrying.

#### `POST /api/auth/otp/verify`
Verify phone OTP code and issue a 30-day LifeLink session token.
* **Auth:** Public
* **Rate Limit:** 10 attempts per IP per 15 min. Locked after 5 wrong codes.
* **Request Body:**
  ```json
  { "phone": "+923001234567", "code": "482910" }
  ```
* **Response (200 OK):**
  ```json
  {
    "success": true,
    "data": {
      "phone": "+923001234567",
      "verified": true,
      "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
    }
  }
  ```
* **Error (400):** Invalid code — shows remaining attempts (e.g. `"4 attempts remaining"`)
* **Error (429):** Too many wrong attempts — request a new OTP

#### `POST /api/auth/supabase-sync`
Synchronize a Supabase-authenticated user (email, Google, or any provider) into LifeLink PostgreSQL and issue a LifeLink JWT.
* **Auth:** Required (`Authorization: Bearer <SUPABASE_ACCESS_TOKEN>`) — verified server-side via Supabase Auth (`/auth/v1/user`). `id` and `email` are extracted strictly from the verified Supabase identity; any client-supplied `id`, `email`, or `role` is ignored. New users are always created with role `'donor'`. Existing users keep their database role (the upsert does not overwrite `role`). Banned users receive `403 Forbidden` with no token. A failed database upsert returns `500 Internal Server Error` and no token.
* **Request Body:** (All fields optional; `id` and `email` from body are not used — they come from Supabase)
  ```json
  {
    "id": "optional-uuid-ignored",
    "email": "optional-email-ignored",
    "name": "Sarah Jenkins",
    "bloodGroup": "O-",
    "phone": "+923001234567"
  }
  ```
  * `id` (UUID, optional) — ignored; Supabase `id` used
  * `email` (string, optional) — ignored; Supabase `email` used
  * `name` (string, optional, 1–100 chars) — falls back to Supabase `user_metadata.full_name` or `name`, then `'LifeLink Member'`
  * `bloodGroup` (enum, optional) — one of `A+`, `A-`, `B+`, `B-`, `AB+`, `AB-`, `O+`, `O-`; defaults to `O+`
  * `phone` (string, optional, E.164 format) — e.g. `+923001234567`
* **Response (200 OK):**
  ```json
  {
    "success": true,
    "message": "Supabase OAuth user synced successfully",
    "data": {
      "user": {
        "id": "e0000000-0000-0000-0000-000000000099",
        "name": "Sarah Jenkins",
        "email": "sarah.jenkins@gmail.com",
        "phone": "+923001234567",
        "role": "donor",
        "bloodGroup": "O-",
        "isVerified": true,
        "isBanned": false,
        "createdAt": "2026-10-15T06:05:00.000Z"
      },
      "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
    }
  }
  ```
* **Error Responses:**
  * `401 Unauthorized` — Missing or invalid Supabase access token
  * `403 Forbidden` — User is banned
  * `500 Internal Server Error` — Database upsert failed or `DATABASE_URL`/`SUPABASE_URL` not configured in production

---

### 3. Blood Requests & Matching (`/api/requests`)

#### `GET /api/requests`
List all active and recent blood donation requests.
* **Auth:** Public / Authenticated
* **Query Parameters:**
  - `status` (optional): Filter by `open | matching | fulfilled`
  - `bloodGroup` (optional): Filter by blood group
* **Response (200 OK):**
  ```json
  {
    "success": true,
    "total": 2,
    "data": [
      {
        "id": "req_001",
        "requesterId": "usr_demo_123",
        "hospitalId": "hosp_central",
        "hospitalName": "City General Hospital",
        "bloodGroup": "B+",
        "unitsNeeded": 2,
        "urgency": "critical",
        "status": "open",
        "patientName": "Sarah Jenkins",
        "notes": "Emergency trauma surgery",
        "createdAt": "2026-10-14T18:25:02.580Z"
      }
    ]
  }
  ```

#### `GET /api/requests/:id`
Retrieve detailed status and timeline of a specific emergency request.
* **Auth:** Authenticated
* **Response (200 OK):**
  ```json
  {
    "success": true,
    "data": {
      "id": "req_001",
      "requesterId": "usr_demo_123",
      "hospitalId": "hosp_central",
      "hospitalName": "City General Hospital",
      "bloodGroup": "B+",
      "unitsNeeded": 2,
      "urgency": "critical",
      "status": "open",
      "patientName": "Sarah Jenkins",
      "notes": "Emergency trauma surgery",
      "createdAt": "2026-10-14T18:25:02.580Z"
    }
  }
  ```

#### `POST /api/requests`
Create an emergency or peer-to-peer blood request and trigger the Smart Matching Engine.
* **Auth:** Authenticated
* **Request Body:**
  ```json
  {
    "hospitalId": "hosp_central", // Optional: leave null/omit for independent P2P citizen requests
    "locationName": "Tokyo Central Station", // Optional: used for P2P requests without hospital
    "bloodGroup": "B+",
    "unitsNeeded": 2,
    "urgency": "critical",
    "patientName": "Sarah Jenkins",
    "notes": "Surgery unit 4",
    "chatPermission": "all", // Optional: 'all' (default) or 'accepted_only'
    "latitude": 35.6762, // Optional: for P2P requests without hospital
    "longitude": 139.6503
  }
  ```
* **Response (201 Created):**
  ```json
  {
    "success": true,
    "message": "Blood request dispatched to matching engine",
    "data": {
      "request": {
        "id": "req_17920023",
        "requesterId": "usr_current",
        "hospitalId": "hosp_central",
        "chatPermission": "all",
        "bloodGroup": "B+",
        "unitsNeeded": 2,
        "urgency": "critical",
        "patientName": "Sarah Jenkins",
        "status": "open",
        "createdAt": "2026-10-15T06:05:00.000Z"
      },
      "matchedDonorsCount": 2,
      "topMatches": [
        {
          "donor": {
            "id": "donor_01",
            "name": "Alex Rivera",
            "bloodGroup": "B+",
            "distanceKm": 2.8,
            "daysSinceLastDonation": 110,
            "acceptedCount": 9,
            "notifiedCount": 10,
            "isEligible": true
          },
          "score": 0.92,
          "breakdown": {
            "compatibilityScore": 1.0,
            "proximityScore": 0.944,
            "availabilityScore": 1.0,
            "reliabilityScore": 0.9,
            "recencyPenalty": 0.083
          }
        }
      ]
    }
  }
  ```

#### `PATCH /api/requests/:id/chat-permission`
Toggle whether messages on this request are open to anyone or strictly limited to donors who have accepted.
* **Auth:** Authenticated (Requester)
* **Request Body:**
  ```json
  {
    "chatPermission": "accepted_only" // 'all' | 'accepted_only'
  }
  ```
* **Response (200 OK):**
  ```json
  {
    "success": true,
    "message": "Blood request chat permission set to 'accepted_only'",
    "data": {
      "requestId": "req_17920023",
      "chatPermission": "accepted_only"
    }
  }
  ```

#### `POST /api/requests/:id/respond`
Donor accepts or declines an emergency dispatch notification.
* **Auth:** Authenticated (Donor role)
* **Request Body:**
  ```json
  {
    "donorId": "donor_01",
    "status": "accepted"
  }
  ```
* **Response (200 OK):**
  ```json
  {
    "success": true,
    "message": "Request accepted! QR code generated.",
    "data": {
      "requestId": "req_001",
      "donorId": "donor_01",
      "status": "accepted",
      "qrConfirmationCode": "LL-QR-req_001-1792002356",
      "confirmedAt": "2026-10-15T06:10:00.000Z"
    }
  }
  ```

#### `POST /api/requests/:id/confirm`
Hospital staff scans the donor's QR code to verify and complete the donation.
* **Auth:** Authenticated (Hospital / Admin role)
* **Request Body:**
  ```json
  {
    "qrCode": "LL-QR-req_001-1792002356",
    "hospitalId": "hosp_central"
  }
  ```
* **Response (200 OK):**
  ```json
  {
    "success": true,
    "message": "✅ Donation verified successfully! Blood request fulfilled and donor credited.",
    "data": {
      "requestId": "req_001",
      "donorId": "b0000000-0000-0000-0000-000000000001",
      "status": "fulfilled",
      "donationConfirmed": true,
      "confirmedAt": "2026-10-18T13:30:00.000Z"
    }
  }
  ```

---

### 4. Hospitals & Blood Banks (`/api/hospitals`)

#### `GET /api/hospitals`
List verified hospitals and registered blood banks with live aggregated inventory, sorted by proximity to the user.
* **Auth:** Public
* **Query Parameters (optional):**
  * `lon`, `lat` — User's GPS coordinates for PostGIS distance sorting.
  * `bloodGroup` — e.g. `B%2B`, `O-`. When provided, only hospitals with `> 0` units of that blood group are returned.
* **Response (200 OK):**
  ```json
  {
    "success": true,
    "total": 2,
    "data": [
      {
        "id": "a0000000-0000-0000-0000-000000000001",
        "name": "City General Hospital",
        "licenseNumber": "HOSP-2024-001",
        "address": "100 Healthcare Blvd, Downtown",
        "contactPhone": "+1-555-0199",
        "isVerified": true,
        "verificationStatus": "approved",
        "verifiedAt": "2026-01-15T00:00:00.000Z",
        "latitude": 31.5204,
        "longitude": 74.3587,
        "distanceKm": 1.2,
        "createdAt": "2026-01-15T00:00:00.000Z",
        "stock": {
          "A+": 14, "A-": 3, "B+": 9, "B-": 2,
          "AB+": 6, "AB-": 1, "O+": 18, "O-": 2
        }
      }
    ]
  }
  ```

#### `GET /api/hospitals/:id`
Fetch single hospital profile, contact info, coordinates, and live blood inventory.
* **Auth:** Public
* **Response (200 OK):**
  ```json
  {
    "success": true,
    "data": {
      "id": "a0000000-0000-0000-0000-000000000001",
      "name": "City General Hospital",
      "licenseNumber": "HOSP-2024-001",
      "address": "100 Healthcare Blvd, Downtown",
      "contactPhone": "+1-555-0199",
      "isVerified": true,
      "verificationStatus": "approved",
      "verifiedAt": "2026-01-15T00:00:00.000Z",
      "latitude": 31.5204,
      "longitude": 74.3587,
      "stock": { "A+": 14, "B+": 9, "O+": 18, "O-": 2 }
    }
  }
  ```

#### `GET /api/hospitals/:id/stock`
Fetch current blood unit inventory for a specific hospital.
* **Auth:** Public
* **Response (200 OK):**
  ```json
  {
    "success": true,
    "data": {
      "hospitalId": "a0000000-0000-0000-0000-000000000001",
      "hospitalName": "City General Hospital",
      "stock": {
        "A+": 14, "A-": 3, "B+": 9, "B-": 2,
        "AB+": 6, "AB-": 1, "O+": 18, "O-": 2
      },
      "lastUpdated": "2026-10-18T18:00:00.000Z"
    }
  }
  ```

#### `PUT /api/hospitals/:id/stock`
Update the unit inventory of a specific blood group for this hospital.
* **Auth:** Required (`Bearer <token>`) — Hospital Admin / Staff
* **Request Body:**
  ```json
  {
    "bloodGroup": "O-",
    "unitsAvailable": 5
  }
  ```
* **Response (200 OK):**
  ```json
  {
    "success": true,
    "message": "Blood stock updated: O- now has 5 units available.",
    "data": {
      "hospitalId": "a0000000-0000-0000-0000-000000000001",
      "bloodGroup": "O-",
      "unitsAvailable": 5,
      "lastUpdated": "2026-10-18T18:05:00.000Z"
    }
  }
  ```

#### `POST /api/hospitals`
Register/onboard a new hospital or blood bank into LifeLink (defaults to `verificationStatus: "pending"` until approved by an admin).
* **Auth:** Required (`Bearer <token>`) — `admin` or `hospital_admin`
* **Request Body:**
  ```json
  {
    "name": "Al-Razi Memorial Hospital",
    "licenseNumber": "HOSP-PK-2026-09",
    "address": "42 Gulberg Main Blvd, Lahore",
    "contactPhone": "+923001234567",
    "latitude": 31.5204,
    "longitude": 74.3587
  }
  ```
* **Response (201 Created):**
  ```json
  {
    "success": true,
    "message": "Hospital registered and pending admin verification",
    "data": {
      "id": "uuid",
      "name": "Al-Razi Memorial Hospital",
      "licenseNumber": "HOSP-PK-2026-09",
      "address": "42 Gulberg Main Blvd, Lahore",
      "contactPhone": "+923001234567",
      "latitude": 31.5204,
      "longitude": 74.3587,
      "isVerified": false,
      "verificationStatus": "pending",
      "verifiedAt": null
    }
  }
  ```


---

### 5. Donation Camps (`/api/camps`)

#### `GET /api/camps`
Retrieve upcoming community donation drives and camps.
* **Auth:** Public
* **Response (200 OK):**
  ```json
  {
    "success": true,
    "data": [
      {
        "id": "camp_001",
        "title": "City Center Community Blood Drive",
        "organizer": "Red Cross & LifeLink Alliance",
        "address": "Grand Plaza, Central Avenue",
        "startTime": "2026-11-01T09:00:00.000Z",
        "endTime": "2026-11-01T17:00:00.000Z",
        "maxRegistrations": 100,
        "currentRegistrations": 42
      }
    ]
  }
  ```

---

### 6. P2P Donors Directory (`/api/donors`)

#### `GET /api/donors`
Retrieve peer-to-peer available donors directory with privacy-preserving masked names (e.g., `"Alex R."`) and optional distance calculation.
* **Auth:** Public / Authenticated
* **Query Parameters:**
  - `bloodGroup` (optional): Filter by blood group (`A+`, `O-`, etc.)
  - `lat` (optional): User latitude (float)
  - `lng` (optional): User longitude (float)
  - `radiusKm` (optional, default: 50): Search radius in kilometers
* **Response (200 OK):**
  ```json
  {
    "success": true,
    "total": 3,
    "data": [
      {
        "id": "usr_donor_1",
        "name": "Alex R.",
        "bloodGroup": "O-",
        "isEligible": true,
        "totalDonations": 5,
        "responseScore": 96,
        "isAvailableP2P": true,
        "lastDonationDate": "2026-05-10",
        "distanceKm": 3.4,
        "area": "Downtown"
      }
    ]
  }
  ```
  > Note: `area` is returned when neighborhood metadata is available (including mock fallback mode).

#### `PUT /api/donors/availability`
Toggle whether the authenticated donor appears in the public P2P donor listing directory.
* **Auth:** Authenticated
* **Request Body:**
  ```json
  {
    "isAvailable": true
  }
  ```
* **Response (200 OK):**
  ```json
  {
    "success": true,
    "message": "P2P listing availability updated successfully",
    "data": {
      "isAvailable": true
    }
  }
  ```

#### `PUT /api/donors/chat-permission`
Configure donor communication preferences — allow text from everyone or only after a request has been accepted.
* **Auth:** Authenticated
* **Request Body:**
  ```json
  {
    "chatPermission": "accepted_only" // 'all' | 'accepted_only'
  }
  ```
* **Response (200 OK):**
  ```json
  {
    "success": true,
    "message": "Donor chat permission updated to 'accepted_only'",
    "data": {
      "chatPermission": "accepted_only"
    }
  }
  ```

---

### 7. In-App Direct Chat (`/api/chat`)

Lightweight, real-time messaging tied to a specific blood request ID between requester and donors. Supports privacy protection settings (`'all'` vs `'accepted_only'`).

#### `GET /api/chat/:requestId`
Retrieve message history for a given blood request.
* **Auth:** Authenticated
* **Response (200 OK):**
  ```json
  {
    "success": true,
    "data": [
      {
        "id": "msg_001",
        "requestId": "req_001",
        "senderId": "usr_donor_1",
        "senderName": "Alex Rivera",
        "senderRole": "donor",
        "message": "Hello, I am on my way to the station.",
        "createdAt": "2026-10-18T16:00:00.000Z"
      }
    ]
  }
  ```

#### `POST /api/chat/:requestId`
Send a new message in the blood request chat room. Broadcasts to WebSocket subscribers automatically.
* **Auth:** Authenticated
* **Request Body:**
  ```json
  {
    "senderId": "usr_donor_1", // Optional: defaults to authenticated user ID
    "senderName": "Alex Rivera", // Optional: defaults to user name
    "message": "Thank you so much! We are waiting at Entrance B."
  }
  ```
* **Response (201 Created):**
  ```json
  {
    "success": true,
    "message": "Message sent",
    "data": {
      "id": "msg_002",
      "requestId": "req_001",
      "senderId": "usr_requester_2",
      "senderName": "Sarah Jenkins",
      "senderRole": "requester",
      "message": "Thank you so much! We are waiting at Entrance B.",
      "createdAt": "2026-10-18T16:01:00.000Z"
    }
  }
  ```
* **Error Response (403 Forbidden - Chat Restricted):**
  Triggered when the request has `chatPermission: 'accepted_only'` and the sender has not yet accepted the donation request.
  ```json
  {
    "success": false,
    "message": "Chat restricted: You can only message after accepting this blood request.",
    "code": "CHAT_PERMISSION_DENIED"
  }
  ```

---

### 8. Admin Moderation (`/api/admin`)

All `/api/admin/*` endpoints strictly require a valid `Bearer <token>` whose database-verified user has `role: 'admin'`.

#### `GET /api/admin/users`
List users for admin moderation (Users page).
* **Auth:** Required (`Bearer <token>`) — `admin` role only
* **Response (200 OK):**
  ```json
  {
    "success": true,
    "message": "Users retrieved",
    "total": 1,
    "data": [
      {
        "id": "usr_demo_1",
        "name": "Sarah Jenkins",
        "email": "sarah.jenkins@example.com",
        "phone": "+1-555-0101",
        "role": "requester",
        "bloodGroup": "B+",
        "isBanned": false,
        "isVerified": true,
        "createdAt": "2026-10-01T12:00:00.000Z"
      }
    ]
  }
  ```

#### `PUT /api/admin/users/:id/ban`
Ban or unban a user account. Banned users are rejected with `403 Forbidden` on authenticated requests and login sync.
* **Auth:** Required (`Bearer <token>`) — `admin` role only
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
      "id": "usr_demo_1",
      "isBanned": true
    }
  }
  ```

#### `GET /api/admin/hospitals/pending`
List hospitals awaiting verification (supports optional `?status=pending|approved|rejected|all`, defaults to `pending`).
* **Auth:** Required (`Bearer <token>`) — `admin` role only
* **Response (200 OK):**
  ```json
  {
    "success": true,
    "message": "Pending hospitals retrieved",
    "total": 1,
    "data": [
      {
        "id": "hosp_pending_1",
        "name": "Riverside Community Hospital",
        "licenseNumber": "HOSP-2026-014",
        "address": "42 River Road, North District",
        "contactPhone": "+1-555-0142",
        "verificationStatus": "pending",
        "isVerified": false,
        "verifiedAt": null,
        "submittedAt": "2026-11-02T09:15:00.000Z",
        "createdAt": "2026-11-02T09:15:00.000Z"
      }
    ]
  }
  ```

#### `PUT /api/admin/hospitals/:id/verify`
Approve or reject a hospital's verification (keeps `verificationStatus`, `isVerified`, and `verifiedAt` in sync).
* **Auth:** Required (`Bearer <token>`) — `admin` role only
* **Request Body:**
  ```json
  { "status": "approved" }
  ```
* **Response (200 OK):**
  ```json
  {
    "success": true,
    "message": "Hospital verification status updated",
    "data": {
      "id": "hosp_pending_1",
      "verificationStatus": "approved",
      "isVerified": true,
      "verifiedAt": "2026-12-04T13:00:00.000Z"
    }
  }
  ```

#### `GET /api/admin/fraud-flags`
List active (undismissed) fraud flags (supports `?includeDismissed=true`).
* **Auth:** Required (`Bearer <token>`) — `admin` role only
* **Response (200 OK):**
  ```json
  {
    "success": true,
    "message": "Fraud flags retrieved",
    "total": 1,
    "data": [
      {
        "id": "ff_001",
        "rule": "multiple_accounts_same_phone",
        "severity": "high",
        "subject": "usr_demo_4",
        "detail": "Two accounts registered with the same phone number",
        "flaggedAt": "2026-12-03T09:00:00.000Z",
        "dismissed": false
      }
    ]
  }
  ```

#### `PUT /api/admin/fraud-flags/:id/dismiss`
Dismiss a fraud flag.
* **Auth:** Required (`Bearer <token>`) — `admin` role only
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

## ⚡ WebSocket Real-Time Events (Socket.io)

### Connection
`const socket = io('http://localhost:5001');`

### Client Emits:
1. **Join Request Room:**
   ```javascript
   socket.emit('join-request-room', { requestId: 'req_001' });
   ```
2. **Update Donor Status:**
   ```javascript
   socket.emit('update-donor-status', {
     requestId: 'req_001',
     donorId: 'donor_01',
     status: 'en_route' // 'accepted' | 'en_route' | 'arrived' | 'donated'
   });
   ```
3. **Send In-App Chat Message (Real-Time):**
   ```javascript
   socket.emit('chat:send', {
     requestId: 'req_001',
     senderId: 'usr_donor_1',
     senderName: 'Alex Rivera',
     senderRole: 'donor',
     message: 'I have arrived at the hospital entrance.'
   });
   ```
4. **Typing Indicator:**
   ```javascript
   socket.emit('chat:typing', {
     requestId: 'req_001',
     userName: 'Alex Rivera',
     isTyping: true
   });
   ```

### Server Broadcasts:
- **`donor-status-changed`**: Broadcast to all room subscribers when any donor updates status.
  ```json
  {
    "requestId": "req_001",
    "donorId": "donor_01",
    "status": "en_route"
  }
  ```
- **`chat:message`**: Broadcast to all room subscribers when a new message is sent.
  ```json
  {
    "id": "msg_003",
    "requestId": "req_001",
    "senderId": "usr_donor_1",
    "senderName": "Alex Rivera",
    "senderRole": "donor",
    "message": "I have arrived at the hospital entrance.",
    "createdAt": "2026-10-18T16:05:00.000Z"
  }
  ```
- **`chat:typing`**: Broadcast to room participants when another user is typing.
  ```json
  {
    "userName": "Alex Rivera",
    "isTyping": true
  }
  ```
- **`chat:permission-changed`**: Broadcast when requester changes chat access settings.
  ```json
  {
    "requestId": "req_001",
    "chatPermission": "accepted_only"
  }
  ```
- **`chat:error`**: Direct socket event sent back if a message is rejected due to restrictions.
  ```json
  {
    "requestId": "req_001",
    "message": "Chat restricted: You can only message after accepting this blood request.",
    "code": "CHAT_PERMISSION_DENIED"
  }
  ```

---

## 📝 Not yet documented

The following route files exist in `backend/src/routes/` but their endpoints are not yet described in this document:
* `certificates.routes.ts`
* `compatibility.routes.ts`
* `notifications.routes.ts`

