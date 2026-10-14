# 🩸 LifeLink — Blood Donation App Project Plan

> **Timeline:** 12 Weeks (3 Months)  
> **Budget:** \$0 – \$30  
> **Team:** Solo developer  
> **Target:** Fully functional demo with advanced features  

---

## 1. Tech Stack (Final Recommendation)

| Layer | Technology | Why |
|---|---|---|
| **Mobile App** | React Native (Expo) | Single codebase for iOS + Android, huge ecosystem, free |
| **Backend API** | Node.js + Express | Fast, non-blocking, great for real-time features |
| **Database** | PostgreSQL + PostGIS | Spatial queries for donor matching, free on Supabase |
| **Auth** | Firebase Auth | Free tier covers 10K users, supports phone + email + OAuth |
| **Real-time** | Socket.io | Live request status tracking, chat |
| **Push Notifications** | Firebase Cloud Messaging (FCM) | Free, reliable, cross-platform |
| **SMS Fallback** | Twilio (free trial) | \$15 credit on signup, enough for demo |
| **File Storage** | Firebase Storage / Cloudinary (free) | Profile photos, QR codes, verification docs |
| **ML / Forecasting** | Python (scikit-learn) microservice | Demand prediction, fraud detection |
| **Admin Dashboard** | React + Vite + Tailwind | Fast, modern, free |
| **Hosting** | Railway / Render (free tier) | Backend + ML service |
| **Maps** | Google Maps API (free tier) | 28K map loads/month free, geocoding |
| **QR Codes** | `react-native-qrcode-svg` + `react-native-camera` | Generate & scan confirmation codes |

### Cost Breakdown

| Item | Cost |
|---|---|
| Domain name (optional) | \$0 – \$12 |
| Twilio SMS (trial) | \$0 |
| Google Maps API | \$0 (free tier) |
| Supabase (PostgreSQL) | \$0 (free tier: 500 MB) |
| Firebase (Auth + FCM + Storage) | \$0 (free tier) |
| Railway / Render hosting | \$0 (free tier) |
| Apple Developer (if deploying to App Store) | \$0 for demo (use Expo Go) |
| **Total** | **\$0 – \$12** |

---

## 2. System Architecture

```mermaid
flowchart TD
    subgraph Client["📱 Mobile App (React Native / Expo)"]
        A["Donor App"] 
        B["Requester App"]
        C["Hospital App"]
    end

    subgraph Backend["⚙️ Backend (Node.js + Express)"]
        D["REST API"]
        E["Socket.io Server"]
        F["Auth Middleware"]
        G["Notification Service"]
        H["Matching Engine"]
    end

    subgraph Data["🗄️ Data Layer"]
        I["PostgreSQL + PostGIS"]
        J["Redis (caching)"]
        K["Firebase Auth"]
    end

    subgraph ML["🤖 ML Service (Python)"]
        L["Demand Forecasting"]
        M["Fraud Detection"]
    end

    subgraph External["🌐 External Services"]
        N["FCM (Push)"]
        O["Twilio (SMS)"]
        P["Google Maps API"]
    end

    subgraph Admin["🖥️ Admin Dashboard (React)"]
        Q["Admin Panel"]
    end

    A & B & C --> D
    A & B & C --> E
    D --> F --> K
    D --> H
    H --> I
    D --> G --> N & O
    D --> I & J
    D --> L & M
    Q --> D
    D --> P
```

---

## 3. Database Schema (Core Tables)

```mermaid
erDiagram
    USERS ||--o{ DONATION_HISTORY : has
    USERS ||--o{ BLOOD_REQUESTS : creates
    USERS ||--o{ NOTIFICATIONS : receives
    USERS ||--o{ BADGES : earns
    HOSPITALS ||--o{ BLOOD_REQUESTS : issues
    HOSPITALS ||--o{ BLOOD_STOCK : maintains
    BLOOD_REQUESTS ||--o{ REQUEST_RESPONSES : receives
    DONATION_CAMPS ||--o{ CAMP_REGISTRATIONS : has

    USERS {
        uuid id PK
        string email
        string phone
        string name
        enum role "donor | requester | hospital_admin | admin"
        enum blood_group "A+ | A- | B+ | B- | AB+ | AB- | O+ | O-"
        date last_donation_date
        boolean is_eligible
        json health_questionnaire
        geography location "PostGIS POINT"
        float location_fuzz_radius "privacy: 500m-2km"
        boolean is_verified
        int total_donations
        int response_score "0-100 reliability"
        timestamp created_at
    }

    HOSPITALS {
        uuid id PK
        string name
        string license_number
        string address
        geography location "PostGIS POINT"
        boolean is_verified
        string verification_doc_url
        string contact_phone
        timestamp verified_at
    }

    BLOOD_REQUESTS {
        uuid id PK
        uuid requester_id FK
        uuid hospital_id FK
        enum blood_group
        int units_needed
        enum urgency "critical | urgent | normal"
        enum status "open | matching | partially_fulfilled | fulfilled | expired | cancelled"
        geography location
        string patient_name
        text notes
        timestamp expires_at
        timestamp created_at
    }

    REQUEST_RESPONSES {
        uuid id PK
        uuid request_id FK
        uuid donor_id FK
        enum status "notified | accepted | declined | donated | no_response"
        string qr_confirmation_code
        boolean donation_confirmed
        timestamp responded_at
        timestamp confirmed_at
    }

    DONATION_HISTORY {
        uuid id PK
        uuid donor_id FK
        uuid request_id FK
        uuid hospital_id FK
        date donation_date
        int units
        string certificate_url
        string qr_code
    }

    BLOOD_STOCK {
        uuid id PK
        uuid hospital_id FK
        enum blood_group
        int units_available
        timestamp last_updated
    }

    DONATION_CAMPS {
        uuid id PK
        string title
        string organizer
        geography location
        string address
        timestamp start_time
        timestamp end_time
        int max_registrations
        int current_registrations
    }

    CAMP_REGISTRATIONS {
        uuid id PK
        uuid camp_id FK
        uuid user_id FK
        enum status "registered | attended | cancelled"
    }

    NOTIFICATIONS {
        uuid id PK
        uuid user_id FK
        string title
        text body
        enum channel "push | sms | in_app"
        boolean is_read
        json data
        timestamp sent_at
    }

    BADGES {
        uuid id PK
        uuid user_id FK
        string badge_type "first_donation | streak_5 | lifesaver_10 | hero_25"
        timestamp earned_at
    }
```

---

## 4. Smart Matching Engine — Algorithm

This is the **core differentiator**. Here's the ranking algorithm:

```
MATCH_SCORE = (w1 × CompatibilityScore)
            + (w2 × ProximityScore)
            + (w3 × AvailabilityScore)
            + (w4 × ReliabilityScore)
            - (w5 × RecencyPenalty)
```

| Factor | Weight | Calculation |
|---|---|---|
| **Compatibility** | 0.30 | Exact blood match = 1.0, compatible (O- universal) = 0.7 |
| **Proximity** | 0.25 | `1 - (distance_km / max_radius_km)`, capped at 50 km |
| **Availability** | 0.25 | Days since last donation / 90. Must be > 1.0 to be eligible |
| **Reliability** | 0.15 | `(accepted_count / notified_count)` — historical response rate |
| **Recency Penalty** | 0.05 | Penalize if donated recently (even if eligible), prefer rested donors |

### Blood Compatibility Matrix

| Recipient → | A+ | A- | B+ | B- | AB+ | AB- | O+ | O- |
|---|---|---|---|---|---|---|---|---|
| **A+ donor** | ✅ | | | | ✅ | | | |
| **A- donor** | ✅ | ✅ | | | ✅ | ✅ | | |
| **B+ donor** | | | ✅ | | ✅ | | | |
| **B- donor** | | | ✅ | ✅ | ✅ | ✅ | | |
| **AB+ donor** | | | | | ✅ | | | |
| **AB- donor** | | | | | ✅ | ✅ | | |
| **O+ donor** | ✅ | | ✅ | | ✅ | | ✅ | |
| **O- donor** | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |

### PostGIS Query for Nearby Donors

```sql
SELECT u.id, u.name, u.blood_group, u.response_score,
       ST_Distance(u.location::geography, ST_SetSRID(ST_MakePoint($lon, $lat), 4326)::geography) / 1000 AS distance_km
FROM users u
WHERE u.role = 'donor'
  AND u.is_eligible = true
  AND u.blood_group = ANY($compatible_groups)
  AND u.last_donation_date < NOW() - INTERVAL '90 days'
  AND ST_DWithin(u.location::geography, ST_SetSRID(ST_MakePoint($lon, $lat), 4326)::geography, $radius_meters)
ORDER BY distance_km ASC
LIMIT 50;
```

---

## 5. Feature Breakdown by Sprint

### 🟢 Phase 1 — Foundation (Weeks 1–3)

> Goal: Users can register, login, and see their profile. Database is live.

| Week | Tasks | Deliverable |
|---|---|---|
| **W1** | Project scaffolding: Expo init, Express boilerplate, PostgreSQL schema on Supabase, Firebase project setup | Repo structure, DB running, CI pipeline |
| **W1** | Auth: Firebase email/phone sign-up, JWT middleware, role-based guards | Login / Register screens working |
| **W2** | Donor profile: blood group picker, health questionnaire form, eligibility engine | Profile screen with eligibility status |
| **W2** | Hospital registration: license upload, admin verification queue | Hospital onboarding flow |
| **W3** | Blood bank directory: list hospitals, show stock levels (seed data) | Directory screen with search + filter |
| **W3** | Admin dashboard scaffold: React + Vite, user table, hospital verification page | Basic admin panel live |

**Milestone:** A donor can register, fill their profile, pass eligibility, and browse hospitals.

---

### 🟡 Phase 2 — Core Request Flow (Weeks 4–6)

> Goal: Emergency requests go out, donors get notified, and can accept/decline.

| Week | Tasks | Deliverable |
|---|---|---|
| **W4** | Blood request creation: form with blood group, units, urgency, hospital selector | Request creation screen |
| **W4** | Matching engine v1: PostGIS proximity query + blood compatibility filter | Matched donor list returned by API |
| **W5** | Push notifications via FCM + SMS fallback via Twilio | Donor phones buzz on new request |
| **W5** | Accept/decline flow: donor response → update request status → notify requester | Full request lifecycle |
| **W6** | Live request status tracking: Socket.io room per request, real-time status updates | Live status screen with progress bar |
| **W6** | Donation history: log completed donations, show 90-day cooldown timer | History screen + countdown timer |

**Milestone:** The "demo moment" works — create a request, phones buzz, donor accepts, status updates live.

---

### 🟠 Phase 3 — Advanced Matching & Verification (Weeks 7–9)

> Goal: Matching gets smarter, QR verification works, gamification motivates donors.

| Week | Tasks | Deliverable |
|---|---|---|
| **W7** | Smart matching engine v2: add reliability score, recency penalty, weighted ranking | Ranked donor list with scores |
| **W7** | Location privacy: fuzz donor location until they accept a request | Privacy layer active |
| **W8** | QR code donation confirmation: generate on accept, hospital scans to confirm | QR scan flow end-to-end |
| **W8** | Gamification: badges (first donation, 5-streak, lifesaver), leaderboard API | Badges screen + leaderboard |
| **W9** | Donation camps: CRUD, map view, registration flow | Camps screen with map pins |
| **W9** | Chat/call between donor and requester: Socket.io chat + Twilio number masking | In-app chat working |

**Milestone:** Smart matching ranks donors intelligently, QR confirms donations, badges awarded.

---

### 🔴 Phase 4 — ML, Analytics & Polish (Weeks 10–12)

> Goal: ML predictions, fraud detection, analytics dashboard, and production polish.

| Week | Tasks | Deliverable |
|---|---|---|
| **W10** | Demand forecasting: Python microservice, train on historical data (synthetic), predict shortages | Forecast API + dashboard widget |
| **W10** | Fraud detection: rule-based + anomaly detection (too many requests, suspicious patterns) | Flagged requests in admin panel |
| **W11** | Analytics dashboard: response times, fulfilment rate, shortage heatmap (Recharts) | Full analytics page in admin |
| **W11** | Multi-language: i18n setup (English + Urdu/Hindi), RTL support | Language switcher working |
| **W12** | Offline mode: local SQLite cache, queue requests, sync when online | App works without internet |
| **W12** | Final polish: error handling, loading states, empty states, onboarding tutorial | Production-ready feel |

**Milestone:** Full app with ML predictions, fraud flags, analytics, multi-language, and offline mode.

---

## 6. API Endpoints (Key Routes)

### Auth
```
POST   /api/auth/register          # Register with role
POST   /api/auth/login              # Login (Firebase token exchange)
POST   /api/auth/verify-phone       # Phone OTP verification
```

### Users / Donors
```
GET    /api/users/me                # Get current user profile
PUT    /api/users/me                # Update profile
PUT    /api/users/me/location       # Update location (background)
PUT    /api/users/me/questionnaire  # Submit health questionnaire
GET    /api/users/me/eligibility    # Check donation eligibility
GET    /api/users/me/donations      # Donation history
GET    /api/users/me/badges         # Earned badges
GET    /api/users/me/cooldown       # Days until next eligible donation
```

### Blood Requests
```
POST   /api/requests                # Create emergency request
GET    /api/requests                # List requests (with filters)
GET    /api/requests/:id            # Get request details + status
PUT    /api/requests/:id/cancel     # Cancel a request
POST   /api/requests/:id/respond    # Donor accepts/declines
GET    /api/requests/:id/matches    # Get matched donors (internal)
POST   /api/requests/:id/confirm    # QR code scan confirmation
```

### Hospitals & Blood Banks
```
GET    /api/hospitals               # List hospitals (with location filter)
GET    /api/hospitals/:id           # Hospital details
GET    /api/hospitals/:id/stock     # Live blood stock levels
PUT    /api/hospitals/:id/stock     # Update stock (hospital admin)
POST   /api/hospitals/register      # Hospital registration
```

### Donation Camps
```
GET    /api/camps                   # List upcoming camps
POST   /api/camps                   # Create camp (admin/hospital)
POST   /api/camps/:id/register      # Register for a camp
```

### Notifications
```
GET    /api/notifications           # Get user notifications
PUT    /api/notifications/:id/read  # Mark as read
```

### Chat
```
# Real-time via Socket.io
socket.emit('join-chat', { requestId })
socket.emit('send-message', { requestId, text })
socket.on('new-message', callback)
```

### Admin
```
GET    /api/admin/users             # List all users
PUT    /api/admin/users/:id/ban     # Ban/suspend user
GET    /api/admin/hospitals/pending  # Pending hospital verifications
PUT    /api/admin/hospitals/:id/verify  # Approve/reject hospital
GET    /api/admin/analytics         # Dashboard data
GET    /api/admin/reports           # Reported users/requests
GET    /api/admin/fraud-flags       # ML-flagged suspicious activity
```

### ML Service (Internal)
```
GET    /ml/forecast/:region         # Demand forecast for region
POST   /ml/fraud-check              # Score a request for fraud probability
```

---

## 7. Folder Structure

```
lifelink/
├── mobile/                          # React Native (Expo)
│   ├── app/                         # Expo Router file-based routing
│   │   ├── (auth)/                  # Login, Register, OTP
│   │   ├── (donor)/                 # Donor tabs
│   │   │   ├── home.tsx             # Dashboard + active requests
│   │   │   ├── requests.tsx         # Browse/create requests
│   │   │   ├── history.tsx          # Donation history
│   │   │   ├── profile.tsx          # Profile + eligibility
│   │   │   └── camps.tsx            # Donation camps
│   │   ├── (requester)/             # Requester tabs
│   │   ├── request/[id].tsx         # Request detail + live status
│   │   ├── chat/[requestId].tsx     # In-app chat
│   │   └── qr-scan.tsx             # QR confirmation scanner
│   ├── components/
│   │   ├── ui/                      # Buttons, cards, inputs
│   │   ├── maps/                    # Map components
│   │   ├── notifications/           # Notification handlers
│   │   └── badges/                  # Gamification components
│   ├── services/
│   │   ├── api.ts                   # Axios instance + interceptors
│   │   ├── socket.ts               # Socket.io client
│   │   ├── notifications.ts        # FCM registration
│   │   └── location.ts             # Background location tracking
│   ├── stores/                      # Zustand state management
│   ├── utils/
│   │   ├── bloodCompatibility.ts   # Compatibility matrix
│   │   ├── eligibility.ts          # Health questionnaire logic
│   │   └── offline.ts              # SQLite cache + sync queue
│   └── i18n/                        # Translations (en, ur, hi)
│
├── backend/                         # Node.js + Express
│   ├── src/
│   │   ├── config/                  # DB, Firebase, env config
│   │   ├── middleware/              # Auth, rate-limit, validation
│   │   ├── routes/                  # Express route files
│   │   ├── controllers/            # Request handlers
│   │   ├── services/
│   │   │   ├── matchingEngine.ts   # Smart donor matching
│   │   │   ├── notificationService.ts  # FCM + Twilio
│   │   │   ├── qrService.ts       # QR code generation
│   │   │   └── chatService.ts     # Socket.io chat
│   │   ├── models/                 # Sequelize/Knex models
│   │   ├── jobs/                   # Cron: cooldown reminders, expiry
│   │   └── socket/                 # Socket.io event handlers
│   ├── migrations/                 # Database migrations
│   └── seeds/                      # Seed data (hospitals, camps)
│
├── ml-service/                      # Python microservice
│   ├── forecasting/                # Demand prediction model
│   ├── fraud/                      # Fraud detection model
│   ├── api.py                      # Flask/FastAPI endpoints
│   └── requirements.txt
│
├── admin/                           # React Admin Dashboard
│   ├── src/
│   │   ├── pages/
│   │   │   ├── Dashboard.tsx       # Overview + analytics
│   │   │   ├── Users.tsx           # User management
│   │   │   ├── Hospitals.tsx       # Hospital verification
│   │   │   ├── Requests.tsx        # Request monitoring
│   │   │   ├── Analytics.tsx       # Charts + heatmap
│   │   │   └── Reports.tsx         # Fraud flags + reports
│   │   ├── components/
│   │   └── services/
│   └── package.json
│
└── docs/                            # Documentation
    ├── API.md
    ├── SETUP.md
    └── ARCHITECTURE.md
```

---

## 8. Key Technical Challenges & Solutions

### Challenge 1: Real-time Matching at Scale
**Problem:** When a critical request comes in, you need to query, rank, and notify 50+ donors in under 5 seconds.  
**Solution:**  
- PostGIS spatial index (`GIST`) on user locations → sub-millisecond proximity queries
- Pre-compute eligibility flags via cron job (every hour)
- Redis cache for active donor locations (updated via background location)
- Async notification fan-out: push to all matched donors simultaneously

### Challenge 2: Location Privacy Before Acceptance
**Problem:** You need donor location for matching but can't expose exact coordinates.  
**Solution:**  
- Store exact location server-side for matching queries
- Return only fuzzed location (random offset within 500m–2km radius) to requesters
- On acceptance, share actual hospital address (not donor home)
- Donor controls visibility in settings

### Challenge 3: Offline Mode
**Problem:** Many users are in areas with unreliable connectivity.  
**Solution:**  
- SQLite local DB (via `expo-sqlite`) caches profile, history, nearby hospitals
- Request queue: if offline, queue actions and sync when reconnected
- Optimistic UI updates with conflict resolution on sync
- Background sync via `expo-background-fetch`

### Challenge 4: Fraud Detection Without Training Data
**Problem:** No real fraud data to train on initially.  
**Solution:**  
- Start with rule-based detection:
  - Same phone creating > 3 requests/day → flag
  - Request from unverified hospital → flag
  - Donor accepting but never showing up (> 3 times) → flag
  - Requests for paid donations (keyword scan) → block
- Collect flagged data → train ML model in Phase 4
- Admin review queue for edge cases

### Challenge 5: Demand Forecasting Without Historical Data
**Problem:** Need to predict blood shortages but app is new.  
**Solution:**  
- Generate synthetic training data based on:
  - Public health statistics (blood type distribution by region)
  - Holiday/event calendars (accidents spike)
  - Weather data (extreme weather → more accidents)
  - Historical donation patterns from public datasets
- Start with simple time-series model (Prophet), upgrade to LSTM later
- Show "confidence level" on predictions, lower for new areas

---

## 9. Security & Compliance Checklist

- [x] **Encrypted health data**: AES-256 for health questionnaire at rest
- [x] **HTTPS everywhere**: TLS 1.3 for all API communication
- [x] **JWT with short expiry**: 15-min access tokens + refresh tokens
- [x] **Rate limiting**: 100 req/min per user, 10 req/min for auth endpoints
- [x] **Input validation**: Joi/Zod schemas on all endpoints
- [x] **SQL injection prevention**: Parameterized queries only
- [x] **Phone number masking**: Twilio Proxy for donor-requester calls
- [x] **Location fuzzing**: Never expose exact donor coordinates to requesters
- [x] **Audit logs**: Log all admin actions, verification changes, data access
- [x] **GDPR-ready**: Data export, account deletion, consent tracking
- [x] **Helmet.js**: Security headers on Express

---

## 10. Demo Script (The "Wow" Moment)

```
1. [Laptop — Admin Dashboard]
   Show the analytics dashboard: 150 registered donors, 12 hospitals, 
   stock levels across the city.

2. [Phone 1 — Requester]
   "A patient at City Hospital urgently needs 2 units of B+ blood."
   → Create emergency request with urgency = CRITICAL

3. [Screen — Matching Engine]
   Show the matching engine ranking 8 nearby B+ and O- donors.
   Display scores: distance, reliability, availability.

4. [Phone 2 — Donor]  ⚡ WITHIN 5 SECONDS
   Push notification buzzes: "🚨 URGENT: 2 units B+ needed at City Hospital (3.2 km away)"
   → Donor taps "Accept"

5. [Phone 1 — Requester]
   Live status updates: "1 donor accepted! QR code generated."
   Show the real-time progress bar moving.

6. [Phone 2 — Donor]
   Show QR code on donor's screen.

7. [Phone 1 or Laptop — Hospital]
   Scan QR code → "✅ Donation confirmed! Thank you!"
   → Badge unlocked: "🏅 First Donation"

8. [Laptop — Dashboard]
   Stock levels update. Donor gets +1 to streak.
   Show shortage heatmap adjusting in real-time.
```

---

## 11. Weekly Milestone Tracker

| Week | Milestone | Demo-able? |
|---|---|---|
| 1 | Auth + DB + project structure | ❌ |
| 2 | Donor profile + eligibility | ✅ Registration flow |
| 3 | Hospital directory + admin scaffold | ✅ Browse hospitals |
| 4 | Request creation + matching v1 | ✅ Create request → see matches |
| 5 | Push notifications + accept/decline | ✅ **Phones buzz!** |
| 6 | Live status + donation history | ✅ Full request lifecycle |
| 7 | Smart matching v2 + privacy | ✅ Ranked donor list |
| 8 | QR confirmation + gamification | ✅ **Full demo moment** |
| 9 | Camps + chat | ✅ Social features |
| 10 | ML forecasting + fraud detection | ✅ Predictions dashboard |
| 11 | Analytics + multi-language | ✅ Admin analytics |
| 12 | Offline mode + final polish | ✅ **Production-ready demo** |

---

## 12. Risk Mitigation

| Risk | Impact | Mitigation |
|---|---|---|
| Free tier limits exceeded | Backend goes down | Monitor usage, add spending alerts, have Render as backup |
| Twilio trial expires | No SMS fallback | Limit SMS to critical requests only, push is primary |
| Expo limitations (native modules) | Can't access camera/BT | Use `expo-dev-client` for custom native modules |
| Solo developer burnout | Missed deadlines | Strict scope per sprint, cut offline mode first if behind |
| No real users for testing | Can't demo matching | Seed 50+ fake donor profiles with randomized locations |
| PostGIS complexity | Slow queries | Start with simple distance calculations, optimize later |

---

## 13. Getting Started — Day 1 Checklist

```bash
# 1. Initialize the monorepo
mkdir lifelink && cd lifelink
git init

# 2. Mobile app
npx create-expo-app mobile --template tabs
cd mobile && npx expo install expo-router expo-location expo-notifications expo-camera expo-sqlite
cd ..

# 3. Backend
mkdir backend && cd backend
npm init -y
npm install express pg knex dotenv cors helmet jsonwebtoken socket.io firebase-admin twilio qrcode
npm install -D typescript @types/express @types/node nodemon ts-node
cd ..

# 4. Admin dashboard
npm create vite@latest admin -- --template react-ts
cd admin && npm install @tanstack/react-query axios recharts react-router-dom tailwindcss
cd ..

# 5. ML service
mkdir ml-service && cd ml-service
python -m venv venv
pip install fastapi uvicorn scikit-learn pandas prophet
cd ..

# 6. Create Supabase project (free PostgreSQL + PostGIS)
# → https://supabase.com → New Project → Enable PostGIS extension

# 7. Create Firebase project (free Auth + FCM)
# → https://console.firebase.google.com → New Project → Enable Auth + Cloud Messaging

# 8. Environment variables
cp .env.example .env
# Fill in: DATABASE_URL, FIREBASE_CONFIG, TWILIO_SID, TWILIO_AUTH_TOKEN, GOOGLE_MAPS_KEY
```

---

> [!TIP]
> **Priority if you fall behind:** The "demo moment" (Weeks 4–6) is your most important milestone. If you're behind schedule, cut gamification, ML forecasting, or offline mode — but **never** cut the core request → notify → accept → confirm flow. That's your entire pitch.

> [!IMPORTANT]
> **Start coding Week 1, Day 1.** Don't spend more than 1 day on planning/setup. The plan above is your roadmap — refer back to it weekly, but get code running immediately.
