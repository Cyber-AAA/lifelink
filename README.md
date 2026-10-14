# 🩸 LifeLink

<div align="center">

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](https://opensource.org/licenses/MIT)
[![Node.js](https://img.shields.io/badge/Node.js-18%2B-green.svg)](https://nodejs.org/)
[![React Native](https://img.shields.io/badge/React%20Native-Expo-black.svg)](https://expo.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.0%2B-blue.svg)](https://www.typescriptlang.org/)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-PostGIS-336791.svg)](https://www.postgresql.org/)

**A real-time, location-intelligent blood donation network connecting donors, recipients, and hospitals when every second counts.**

[Features](#-key-features) • [Architecture](#-architecture) • [Getting Started](#-getting-started) • [Repository Structure](#-repository-structure) • [License](#-license)

</div>

---

## 📌 Overview

**LifeLink** bridges the critical gap in emergency healthcare by dispatching urgent blood requests to verified nearby donors in seconds. Using geospatial proximity matching, blood group compatibility logic, and real-time socket communication, LifeLink turns community members into lifesavers.

---

## ✨ Key Features

- **🎯 Smart Donor Matching**: Prioritizes donors using a multi-factor ranking algorithm based on blood compatibility, distance (PostGIS), donation cooldown eligibility (90 days), and response reliability.
- **⚡ Instant Multi-Channel Alerts**: Broadcasts emergency notifications simultaneously via Push Notifications (Firebase FCM) and SMS fallback.
- **📍 Real-Time Tracking**: Live progress indicators and Socket.io status updates from request creation to hospital donation.
- **🔒 Privacy-Preserving Geolocation**: Donor coordinates remain private using fuzzy location radius matching until a request is confirmed.
- **📱 Secure QR Verification**: One-time QR codes generated on donor acceptance and scanned by hospitals to verify and log authentic donations.
- **🏥 Hospital & Blood Bank Management**: Real-time blood stock monitoring, verified hospital badges, and automated shortage forecasting.
- **🏆 Donor Engagement & Badges**: Digital badges, streak tracking, and community milestones to encourage regular donations.

---

## 🏗 Architecture

```
                               ┌─────────────────────────────────┐
                               │     📱 Mobile App (Expo)        │
                               │   (Donors, Requesters, Staff)   │
                               └──────────────┬──────────────────┘
                                              │ REST / WebSocket
                                              ▼
                               ┌─────────────────────────────────┐
                               │   ⚙️ Core API (Node.js/Express)  │
                               │   - Auth & Role Guards          │
                               │   - Matching Engine             │
                               │   - Real-time Dispatcher        │
                               └───────┬──────────────┬──────────┘
                                       │              │
                    ┌──────────────────▼──┐        ┌──▼──────────────────┐
                    │ 🗄️ PostgreSQL/PostGIS│        │ 🌐 Cloud Services    │
                    │ - Geospatial Queries│        │ - Firebase Auth/FCM │
                    │ - Core Data & Logs  │        │ - Twilio SMS Relay  │
                    └─────────────────────┘        └─────────────────────┘
```

---

## 📁 Repository Structure

This repository is maintained as a clean modular monorepo:

```
lifelink/
├── mobile/          # Cross-platform mobile client (React Native / Expo Router)
├── backend/         # REST API & Socket.io real-time server (Node.js + TypeScript)
├── admin/           # Administrative portal & analytics dashboard (React + Vite)
├── ml-service/      # Demand forecasting & anomaly detection service (Python)
├── shared/          # Shared TypeScript type definitions and constants
└── docs/            # Architecture specifications and documentation
```

---

## 🚀 Getting Started

### Prerequisites

- [Node.js](https://nodejs.org/) (v18 or higher)
- [npm](https://www.npmjs.com/) or [pnpm](https://pnpm.io/)
- [Git](https://git-scm.com/)
- [Expo Go](https://expo.dev/go) app on your mobile device (for local mobile testing)

### Installation

1. **Clone the repository:**
   ```bash
   git clone https://github.com/Cyber-AAA/lifelink.git
   cd lifelink
   ```

2. **Configure environment variables:**
   ```bash
   cp .env.example .env
   ```
   *Fill in your database connection string and service credentials.*

3. **Install dependencies for the services you are running:**
   - **Backend:**
     ```bash
     cd backend
     npm install
     npm run dev
     ```
   - **Mobile App:**
     ```bash
     cd mobile
     npm install
     npx expo start
     ```
   - **Admin Dashboard:**
     ```bash
     cd admin
     npm install
     npm run dev
     ```

---

## 🤝 Contributing

Contributions are welcome! Please follow these steps:
1. Create a feature branch (`git checkout -b feature/amazing-feature`)
2. Commit your changes (`git commit -m 'Add amazing feature'`)
3. Push to the branch (`git push origin feature/amazing-feature`)
4. Open a Pull Request

---

## 📄 License

This project is licensed under the MIT License — see the [LICENSE](LICENSE) file for details.
