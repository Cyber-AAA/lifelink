# 🩸 LifeLink — Blood Donation App

> Connecting blood donors with those in need, in real-time.

## Overview

LifeLink is a full-stack blood donation platform that matches donors to emergency requests using a smart matching engine powered by location proximity, blood compatibility, and reliability scoring.

## Tech Stack

| Layer | Technology |
|---|---|
| Mobile App | React Native (Expo) |
| Backend API | Node.js + Express |
| Database | PostgreSQL + PostGIS (Supabase) |
| Auth | Firebase Auth |
| Real-time | Socket.io |
| Push Notifications | Firebase Cloud Messaging |
| SMS Fallback | Twilio |
| ML Service | Python + FastAPI |
| Admin Dashboard | React + Vite + Tailwind |
| Hosting | Railway / Render |

## Project Structure

```
lifelink/
├── mobile/          # React Native (Expo) — Donor & Requester app
├── backend/         # Node.js + Express — REST API & Socket.io
├── admin/           # React + Vite — Admin dashboard
├── ml-service/      # Python — Demand forecasting & fraud detection
├── shared/          # Shared TypeScript types & constants
└── docs/            # Documentation
```

## Team

| Role | Area | Folders |
|---|---|---|
| Person 1 | Mobile Developer | `mobile/` |
| Person 2 | Backend Developer | `backend/`, `ml-service/` |
| Person 3 | Admin + Integrator | `admin/`, `docs/` |

## Getting Started

1. Clone the repo: `git clone https://github.com/YOUR-TEAM/lifelink.git`
2. Copy `.env.example` to `.env` and fill in your credentials
3. Each team member initializes their folder (see docs)

## Key Features

- 🔍 Smart donor matching (proximity + compatibility + reliability)
- 🔔 Real-time push notifications & SMS fallback
- 📊 Live request status tracking via Socket.io
- 🔐 QR code donation confirmation
- 🏅 Gamification (badges, streaks, leaderboard)
- 🗺️ Donation camp discovery with maps
- 🤖 ML-powered demand forecasting & fraud detection
- 🌐 Multi-language support (English, Urdu, Hindi)
- 📴 Offline mode with sync

## License

MIT
