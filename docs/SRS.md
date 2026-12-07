# Software Requirements Specification

Last synced with the code: 8 Dec 2026 (by reading code, not runtime tested).

## LifeLink — Blood Donation App
**Course:** CMPE-311 Software Engineering (UET Lahore)  
**Team:** 3 members — Admin Dashboard and Integrator, Backend and ML, Mobile  
**Document status:** Draft  

---

## 1. Introduction

### 1.1 Purpose
This document describes the software requirements for LifeLink, a mobile blood donation application that connects people in need of blood with eligible nearby donors and verified hospitals. It defines what the system must do, who will use it, and what is in and out of scope for this project.

### 1.2 Problem
In emergencies, patients and their families struggle to find eligible, nearby blood donors quickly. There is no reliable way to match blood groups, check donor availability, confirm donations, or track urgent blood requests in real time. LifeLink solves this by letting users create blood requests, matching them with ranked eligible donors, and guiding the donation to completion through QR confirmation at the hospital.

### 1.3 Team
Three students share the work:
- **Admin Dashboard and Integrator:** React + Vite admin dashboard, backend integration, API contract, mock data fallbacks.
- **Backend and ML:** Node.js/Express backend, PostgreSQL/PostGIS database, matching engine, OTP, Socket.io chat, ML service proposal.
- **Mobile:** React Native mobile app screens (onboarding, OTP, requests, tracker, donors, hospitals, profile, chat).

---

## 2. Scope

### 2.1 In scope
- User registration/login with roles (donor, requester, hospital admin, platform admin) via Supabase Auth and phone OTP.
- Donor profile, eligibility, and 90-day cooldown tracking.
- Hospital registration and verification.
- Emergency and peer-to-peer blood request creation with smart donor matching and ranking.
- Donor accept/decline with QR code generation.
- Push and SMS notifications to matched donors.
- Accept/decline responses and live request tracking via Socket.io.
- Hospital confirmation of donation by scanning the donor QR code.
- Donation history and cooldown enforcement.
- Admin dashboard with counts, requests, hospitals, stock, camps, donors, and reports charts.
- Blood stock and donation camps listings.
- P2P donors directory with masked names.
- Request chat with Socket.io.

### 2.2 Out of scope
- Real hospital system integration.
- Payments.
- Medical diagnosis.
- App store publishing.
- ML on real patient data.

### 2.3 Stretch goals
- Donor badges.
- Donation camps organization.
- In-app chat (basic chat is implemented; enhanced chat is a stretch).
- Demand forecasting.
- Fraud flags.
- Urdu language support.
- Offline mode.

---

## 3. Users

| User | Description |
|------|-------------|
| Donor | Registered user who can donate blood, responds to requests, receives QR code, tracks donation history. |
| Requester | Creates blood requests for themselves or a patient, tracks request status, chats with donors. |
| Hospital admin | Verified hospital staff who scan donor QR codes to confirm donations and manage blood stock. |
| Platform admin | Manages the dashboard, verifies hospitals, bans users, reviews fraud flags and reports. |

---

## 4. Functional requirements

| ID | Requirement | Status |
|----|-------------|--------|
| FR-01 | Health endpoint to check server status | Implemented |
| FR-02 | Phone OTP send and verify (registration/login) | Implemented |
| FR-03 | Blood request creation with smart matching and donor ranking | Implemented |
| FR-04 | Donor accept/decline with QR code generation | Implemented |
| FR-05 | Hospital QR confirmation to complete a donation | Implemented |
| FR-06 | Hospitals and blood stock listing | Implemented |
| FR-07 | Donation camps listing | Implemented |
| FR-08 | P2P donors directory with masked names | Implemented |
| FR-09 | Request chat with Socket.io real-time messaging | Implemented |
| FR-10 | PostgreSQL/PostGIS schema with memory fallback when no database | Implemented |
| FR-11 | Admin dashboard: counts, requests, hospitals, stock, camps, donors, reports charts | Implemented |
| FR-12 | Mobile app screens: onboarding, phone OTP, emergency feed, create request, tracker, donors, hospitals, profile, chat | Partial |
| FR-13 | Mobile QR scan screen (uses a hardcoded request id) | Partial |
| FR-14 | Admin pages: Hospital Verification, User Ban, Fraud Flags — backend endpoints implemented (/api/admin/users, /users/:id/ban, /hospitals/pending, /hospitals/:id/verify, /fraud-flags, /fraud-flags/:id/dismiss); admin UI still uses mock data (Demo data banner) | Partial |
| FR-15 | Email login/register on mobile via Supabase (signUp/signInWithPassword → POST /api/auth/supabase-sync); real client code confirmed, not mock (config alert if Supabase env missing) | Partial |
| FR-16 | POST /api/auth/supabase-sync: requires Supabase access token verified server-side, ignores client-supplied role/id/email, returns 500 without a token if the DB upsert fails (verified by reading code only, not runtime tested; the endpoint does not check email confirmation itself) | Partial |
| FR-17 | Admin login and role guard | Planned |
| FR-18 | Push and SMS notification to matched donors | Planned |
| FR-19 | Donor eligibility questionnaire and 90-day cooldown timer | Planned |
| FR-20 | Donation history screen | Planned |
| FR-21 | Location fuzzing 500 m to 2 km | Planned |
| FR-22 | Demand forecasting and fraud detection ML service | Planned |
| FR-23 | Urdu language support | Planned |
| FR-24 | Offline mode | Planned |
| FR-25 | Donor badges | Planned |

> Statuses reflect what has been built, not testing coverage. Backend items were tested only by running the dev server. No item beyond those marked Implemented is claimed as working.

---

## 5. Use cases

### UC-01 Create emergency request
**Actor:** Requester  
**Preconditions:** User is logged in; backend/dev server is running.  
**Main flow:**
1. Requester opens the emergency feed and taps "Create request".
2. Requester selects blood group, units, urgency, and enters patient details.
3. Request is submitted to the backend smart matching engine.
4. Backend ranks eligible nearby donors and returns matches.
5. Matched donors are notified of the request.  
**Acceptance criteria:**
- Request is created with a unique ID and status "open".
- Matched donor list is ranked by score and returned in the response.
- Request appears in the emergency feed/hospitals listing as applicable.

### UC-02 Donor responds and gets QR
**Actor:** Donor  
**Preconditions:** Donor is logged in; an open request matches the donor's blood group and location.  
**Main flow:**
1. Donor receives a notification for a matching request.
2. Donor views request details and taps Accept or Decline.
3. On accept, backend generates a QR confirmation code for the donor.
4. Donor saves/shows the QR code at the hospital.  
**Acceptance criteria:**
- Donor response status is stored as accepted or declined.
- A QR confirmation code is generated and displayed to the donor.
- Declining does not block the donor from responding to other requests.

### UC-03 Hospital confirms donation by QR
**Actor:** Hospital admin  
**Preconditions:** Donor has accepted the request and holds a QR code; hospital staff is logged in.  
**Main flow:**
1. Donor presents the QR code at the hospital.
2. Hospital staff scans/enters the QR confirmation code.
3. Backend verifies the code and marks the donation as confirmed.
4. Request status updates and donor is credited.  
**Acceptance criteria:**
- Valid QR code marks the donation confirmed and updates request status.
- Invalid or already-used QR code is rejected with an error.
- Donor receives credit for the completed donation.

### UC-04 Admin views stock and reports
**Actor:** Platform admin  
**Preconditions:** Admin is logged into the dashboard.  
**Main flow:**
1. Admin opens the dashboard home page.
2. Dashboard displays counts for requests, hospitals, stock, camps, and donors.
3. Admin opens the Reports section to view charts.
4. Admin filters stock by hospital or blood group.  
**Acceptance criteria:**
- Dashboard counts load from real backend data.
- Reports charts render with data from the backend.
- Stock table shows blood group unit counts per hospital.

### UC-05 Admin verifies a hospital (demo only)
**Actor:** Platform admin  
**Preconditions:** Admin is on the Hospital Verification admin page.  
**Main flow:**
1. Admin opens the Hospital Verification page (UI only, mock "Demo data").
2. Admin reviews the listed hospitals and toggles verification status.
3. Changes are shown in the UI only (mock data); the backend endpoint PUT /api/admin/hospitals/:id/verify exists, but this page is not connected to it yet.  
**Acceptance criteria:**
- Hospital Verification page renders with demo hospital data.
- Verification toggle interaction works in the UI.
- No backend call is made from the UI yet (the endpoint exists; see docs/ADMIN_API_REQUEST.md).

---

## 6. Non-functional requirements

| Category | Requirement | Status |
|----------|-------------|--------|
| Performance | Notify matched donors within 5 seconds of request creation | Planned (not measured) |
| Security | JWT authentication for protected routes | Implemented |
| Security | Input validation with zod | Implemented |
| Security | Rate limiting on OTP send/verify | Implemented |
| Security | supabase-sync endpoint: server-side-verified Supabase access token required, client-supplied role ignored, 500 on DB upsert failure (verified by reading code only, not runtime tested; the endpoint does not check email confirmation itself) | Partial |
| Privacy | Donor names masked in the public directory (e.g. "Alex R.") | Implemented |
| Privacy | Location fuzzing 500 m to 2 km | Planned |
| Usability | Admin dashboard uses responsive tables | Implemented |
| Usability | Loading, error, and empty states in admin UI | Implemented |
| Maintainability | CI builds the admin dashboard on every PR | Implemented |
| Maintainability | Branch protection not enforced on the free private repo plan | Noted (constraint) |
| Compatibility | Mobile app and admin dashboard run on standard modern devices/browsers | Planned |

---

## 7. Constraints and assumptions

- Free tier services are used wherever possible (Supabase Auth free tier, mock/Twilio dev OTP simulator, Render deployment).
- Mock backend mode runs when no `DATABASE_URL` is provided (memory fallback for PostgreSQL/PostGIS schema).
- Development backend runs at `http://localhost:5001/api`.
- Project deadline: 20 Dec 2026.
- Mobile email login/register uses the Supabase client (signUp/signInWithPassword in mobile/app/login.tsx); the mobile API service also calls POST /api/auth/supabase-sync (read from code, not runtime tested).
- Admin verification/ban/fraud pages: backend endpoints exist (see docs/ADMIN_API_REQUEST.md), but the admin UI still uses mock data.

---

## 8. Out of scope

- Real hospital system integration.
- Payments.
- Medical diagnosis.
- App store publishing.
- ML on real patient data.

---

## 9. Traceability note

The backend contract is defined in `docs/API.md` (endpoints, response envelopes, enums, WebSocket events). The proposal for missing admin endpoints (Hospital Verification, User Ban, Fraud Flags) is in `docs/ADMIN_API_REQUEST.md`. Requirements marked Partial or Planned in this SRS that depend on backend work should be traced to those documents before implementation.
