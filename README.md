# 🌱 EcoLoop AI

> **An Intelligent Circular Resource Recovery and Explainable Matching Platform for Smart Campuses**

[![Live Demo](https://img.shields.io/badge/Live%20Demo-Firebase%20Hosting-blue?style=for-the-badge&logo=firebase)](https://ecoloopai-d7348.web.app)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.5-blue?style=for-the-badge&logo=typescript)](https://www.typescriptlang.org/)
[![React](https://img.shields.io/badge/React-18.3-61DAFB?style=for-the-badge&logo=react)](https://react.dev/)
[![Vite](https://img.shields.io/badge/Vite-5.4-646CFF?style=for-the-badge&logo=vite)](https://vitejs.dev/)
[![Firebase](https://img.shields.io/badge/Firebase-v12-FFCA28?style=for-the-badge&logo=firebase)](https://firebase.google.com/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind%20CSS-3.4-38B2AC?style=for-the-badge&logo=tailwind-css)](https://tailwindcss.com/)
[![Tests](https://img.shields.io/badge/Unit%20Tests-55%20Passed-success?style=for-the-badge&logo=vitest)](https://vitest.dev/)

---

## 📖 Overview

**EcoLoop AI** is a circular economy and resource redistribution platform designed for university campuses and communities. It connects students and campus members who have surplus items, materials, or equipment with peers who need them.

By combining **multimodal AI resource classification**, **explainable matchmaking algorithms**, **two-tiered geospatial privacy**, and **circular exchange modes**, EcoLoop AI diverts reusable items from landfills, promotes sustainable consumption, and tracks verified campus carbon emission reductions.

### 🌐 Live Deployment
- **Web App**: [https://ecoloopai-d7348.web.app](https://ecoloopai-d7348.web.app)
- **Alternate Domain**: [https://ecoloopai-d7348.firebaseapp.com](https://ecoloopai-d7348.firebaseapp.com)

---

## ✨ Key Features

### 1. 🔄 Multi-Mode Circular Exchange Engine
EcoLoop AI supports 4 distinct peer-to-peer exchange models:
- **🎁 Free Giveaway**: Peer-to-peer donation of surplus items and materials at ₹0 to promote circular reuse.
- **🔄 For Borrow (Temporary Loans)**: Short-term student lending with configurable duration (1 to 90 days) and return tracking.
- **💰 Reclaimed / Surplus Sale**: Second-hand sale at fair student pricing in Indian Rupees (₹).
- **🔁 Item Barter / Swap**: Direct item exchange allowing providers to specify the exact item or material wanted in return.

### 2. 🎨 50/50 Split Studio & Real-Time Preview
- **Interactive Form Half**: Complete specifications (Title, Category, Condition, Quantity, Pricing/Borrow duration, Dates, Description, and Map Pin).
- **Photo Studio Half (Sticky)**: Dedicated image upload zone with drag-and-drop, camera support, and automated client-side compression (`compressImageFile` optimizing to 1200px max).
- **Live Seeker Preview Card**: Real-time simulated card dynamically updating with every keystroke and selection to show exactly how seekers see the item in the Discover feed.
- **Full Image Zoom Lightbox**: Modal zoom dialog with keyboard shortcuts (`Esc`) for close inspection.

### 3. 🤖 Multimodal AI Resource Analysis & Verification
- **Automated AI Classification**: Analyzes resource photographs and text descriptions to determine:
  - Material & Category
  - Item Condition
  - Recommended Circular Action (*Reuse, Recycle, Compost, Donate, Specialized Disposal*)
  - Confidence Percentage with dynamic thresholds (*High, Medium, Low*)
- **Human-in-the-Loop Verification**:
  - Verifier decisions: **Confirm / Verify**, **Correct** (with custom correction panel and audit trail), or **Reject**.
  - **Final Review Modal**: Confirmation dialog for verifying all attributes before listing.
  - Active feedback loop (`saveAiFeedback`) to continuously refine machine learning classifications.

### 4. 🗺️ Dual-Tier Geospatial Privacy & Campus Mapping
- **Interactive Leaflet Maps**: Leaflet map integration for selecting and visualizing pickup coordinates.
- **Privacy Protection**:
  - **Public View**: Shows an approximate location radius to protect student hostel and room privacy.
  - **Authorized View**: Exact confirmed room and block details unlock securely only after a request is accepted by the provider.
- **One-Click Navigation**: Direct integration with Google Maps for turn-by-turn directions.

### 5. 🔍 Seeker Discovery & Request Hub
- **Discover Feed**: Real-time search by keyword, material, condition, distance radius, and exchange mode.
- **Quick-Filter Pills & Dropdowns**: Quick selection across `[All Items]`, `[🎁 Free Giveaways]`, `[🔄 For Borrow]`, `[💰 For Sale]`, and `[🔁 Exchanges]`.
- **Organized Seeker View**: Balanced 50/50 layout with photo gallery, specs grid, pickup map, and secure **Express Interest** message submission.

### 6. 📊 Provider Inventory & Dashboard Management
- **Metrics Summary**: Live dashboard tracking total listings, active listings, items awaiting verification, and completed exchanges.
- **My Listings**: 3-column responsive listing card grid with image fallbacks, key specs, status badges, and quick View / Edit actions.
- **Filter Dropdown**: Compact dropdown for filtering listings across all 4 exchange modes on dashboards.

### 7. 🧩 Smart Matchmaking & Pickup Route Optimization
- **Explainable Matching Algorithm**: Recommends resource-to-seeker pairings based on category compatibility, geographic proximity, urgency, and exchange preferences.
- **Route Optimizer**: Consolidates multiple campus pickup stops into an optimized itinerary, computing travel distance, route efficiency, and estimated kilograms of carbon emissions saved.

### 8. 🏆 Campus Eco-Gamification & Impact Tracking
- **Eco-Points & Streaks**: Earn points and badges for listings, successful giveaways, verified recycling, and completed loans.
- **Activity Calendar**: Monthly tracking of campus sustainability milestones and scheduled collection dates.

---

## 🛠️ Tech Stack

| Layer | Technologies |
|---|---|
| **Frontend Framework** | React 18 (TypeScript), Vite |
| **Routing** | React Router v7 |
| **Styling & UI** | Tailwind CSS, Lucide React Icons |
| **Backend & Database** | Google Cloud Firestore (Firebase v12), Firebase Auth |
| **Hosting & Cloud Functions** | Firebase Hosting, Cloud Functions for Firebase |
| **Geospatial & Maps** | Leaflet, React Leaflet, OpenStreetMap |
| **Testing & Quality** | Vitest, TypeScript compiler (`tsc`), ESLint |

---

## 📁 Project Structure

```text
ECOLOOP-AI_AGILE_PROJECT/
├── dist/                             # Compiled production build
├── functions/                        # Cloud Functions for Firebase (Node 20 / TS)
│   ├── src/                          # Gamification rules, route optimizer
│   └── tests/                        # Backend business logic tests
├── public/                           # Static assets
├── scripts/                          # Migration and diagram generator scripts
├── src/
│   ├── components/                   # Reusable UI & layout components
│   │   ├── layout/                   # Navbar, Footer, Dashboard layouts
│   │   ├── ui/                       # Button, Card, Input, Select, Alert, Logo
│   │   ├── vit/                      # VIT campus specialized modals & dashboards
│   │   ├── LazyLocationMap.tsx       # Lazy-loaded map component
│   │   ├── LocationMap.tsx           # Leaflet interactive map
│   │   └── PickupRouteMap.tsx        # Multi-stop route visualizer
│   ├── context/                      # AuthContext & state providers
│   ├── lib/                          # Core business logic & services
│   │   ├── aiAnalysis.ts             # Multimodal AI classification rules
│   │   ├── firebase.ts               # Firebase SDK configuration
│   │   ├── gamificationService.ts    # Points, streaks, and badges
│   │   ├── location.ts               # Geospatial privacy & coordinates
│   │   ├── matching.ts               # Explainable matchmaking algorithm
│   │   ├── requestService.ts         # Seeker-provider request workflow
│   │   ├── resourceService.ts        # Resource CRUD & exchange type mapping
│   │   ├── routeOptimizer.ts         # TSP-based route optimization
│   │   └── types.ts                  # Centralized TypeScript types
│   ├── pages/                        # Application views
│   │   ├── dashboards/               # Provider, Receiver, and Admin Dashboards
│   │   ├── DiscoverResourcesPage.tsx # Seeker feed with filter pills
│   │   ├── ListResourcePage.tsx      # 50/50 Split Studio with Live Preview
│   │   ├── MyListingsPage.tsx        # Provider inventory management
│   │   ├── ResourceDetailsPage.tsx   # Provider detailed listing hub
│   │   └── ResourceViewPage.tsx      # Seeker detailed view & request form
│   ├── App.tsx                       # Main application router
│   ├── index.css                     # Tailwind styling & animations
│   └── main.tsx                      # Application entry point
├── ECOLOOP_USE_CASE_DIAGRAM.drawio   # UML 2.5 Use Case diagrams
├── ECOLOOP_AI_ALL_DIAGRAMS.drawio    # Complete system architecture diagrams
├── firebase.json                     # Firebase Hosting, Firestore & Functions config
├── firestore.indexes.json            # Firestore composite index definitions
├── firestore.rules                   # Production Firestore security rules
└── package.json                      # Project dependencies & scripts
```

---

## 🚀 Getting Started

### Prerequisites
- **Node.js**: v20 or higher
- **npm**: v9 or higher
- **Git**

### Installation

1. **Clone the repository:**
   ```bash
   git clone https://github.com/srishtising14012-arch/AGILE_PROJECT_ECOLOOP_AI.git
   cd AGILE_PROJECT_ECOLOOP_AI
   ```

2. **Install dependencies:**
   ```bash
   npm install
   ```

3. **Configure Environment Variables:**
   Create a `.env` file in the root directory:
   ```env
   VITE_FIREBASE_API_KEY=your_api_key
   VITE_FIREBASE_AUTH_DOMAIN=your_project.firebaseapp.com
   VITE_FIREBASE_PROJECT_ID=your_project_id
   VITE_FIREBASE_STORAGE_BUCKET=your_project.appspot.com
   VITE_FIREBASE_MESSAGING_SENDER_ID=your_sender_id
   VITE_FIREBASE_APP_ID=your_app_id
   ```

4. **Run Development Server:**
   ```bash
   npm run dev
   ```
   Open [http://localhost:5173](http://localhost:5173) in your browser.

---

## 🧪 Testing & Quality Assurance

### Run Unit Tests
```bash
npm test
```
*Executes all 55 Vitest unit test suites covering route optimization, matchmaking, gamification rules, role access, and location privacy.*

### Typecheck Project
```bash
npm run typecheck
```
*Validates 100% strict TypeScript types across all source files.*

### Build Production Bundle
```bash
npm run build
```
*Compiles the optimized production assets into `dist/`.*

### Deploy to Firebase
```bash
npx -y firebase-tools@latest deploy --only hosting,firestore
```

---

## 🏛️ System Architecture & UML Diagrams

The complete architectural models and UML 2.5 Use Case diagrams are provided in:
- [`ECOLOOP_USE_CASE_DIAGRAM.drawio`](./ECOLOOP_USE_CASE_DIAGRAM.drawio)
- [`ECOLOOP_AI_ALL_DIAGRAMS.drawio`](./ECOLOOP_AI_ALL_DIAGRAMS.drawio)

### Functional Zones Modeled:
1. **Zone 1: Identity, Role & Access Management** (Authentication, Dual-Role switching, Profile management).
2. **Zone 2: Resource Lifecycle & AI Analysis** (Split studio listing, AI classification, Human-in-the-loop verification).
3. **Zone 3: Discovery, Requests & Geospatial Pickup** (Filtered discovery, Request coordination, Dual-tier location privacy).
4. **Zone 4: Eco-Gamification, Trips & Analytics** (Route optimizer, Points, Streaks, Leaderboard, Impact metrics).

---

## 📄 License

This project is developed as an academic and open-source circular economy initiative for campus sustainability.

---

<div align="center">
  <b>EcoLoop AI — Empowering Campuses Toward Zero Waste 🌱</b>
</div>
