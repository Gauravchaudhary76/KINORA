# KINORA — Move Better. Live Stronger

An all-in-one, local-first AI fitness, calisthenics, GPS running, and nutrition web platform built with React, TypeScript, Tailwind CSS, Three.js, MediaPipe, and optional Supabase cross-device cloud sync.

- **Live Web App:** https://kinora-fitness.vercel.app
- **Android APK Download:** [Download KINORA-mobile.apk (v1.0.0)](https://github.com/Gauravchaudhary76/KINORA/releases/latest/download/KINORA-mobile.apk) · [All Releases](https://github.com/Gauravchaudhary76/KINORA/releases)
- **Repository:** https://github.com/Gauravchaudhary76/KINORA

## Core Modules & Features

- **Asymmetric Bento Dashboard**: Personalized greeting, daily workout recommendation, animated progress rings, `3D Kinetic Core`, 7-day active minutes volume chart, daily fitness goals, combined workout + running + FuelScan overview, streak tracking, and recently completed feed.
- **Exercise Library (72 Home Exercises)**: Interactive Anterior/Posterior SVG anatomical muscle map across all 12 muscle groups (`Chest`, `Back`, `Shoulders`, `Biceps`, `Triceps`, `Forearms`, `Abs and Core`, `Quads`, `Hamstrings`, `Glutes`, `Calves`, `Full Body`), animated form demos, difficulty/equipment-free/search filters, execution instructions, common mistakes, benefits, and variations.
- **AI Form Coach**: On-device browser pose estimation via MediaPipe `PoseLandmarker` (`@mediapipe/tasks-vision`) with skeleton overlay, joint-angle calculation, automatic rep counting, and real-time posture cues for **Squats**, **Push-ups**, **Lunges**, and **Plank** (plus Pose Demo Simulation). Camera video stays strictly local in the browser.
- **Weekly Workout Planner**: Personalized 7-day split generator based on fitness level, goal, duration, and available days, with custom day editing, day-swap rescheduling, and completion tracking.
- **Calisthenics Training Academy**: 18 progressive skills across Beginner, Intermediate, and Advanced tiers with prerequisite unlocking.
- **KINORA Run**: Live GPS run tracking using the Browser Geolocation API and MapLibre GL JS, with noise filtering, pace & elevation graphs, kilometer splits, personal records, route discovery & custom route creation, goals, challenges, clubs, and route start/end privacy masking.
- **FuelScan (AI Food & Nutrition Tracker)**: Local food photo recognition (`@tensorflow-models/mobilenet`) with editable ingredients, portions, and cooking methods; packaged food barcode scanner (`@zxing/browser` + Open Food Facts); Breakfast/Lunch/Evening Snacks/Dinner diary; macro rings + `3D Macro Balance` visualization; micronutrient breakdown; meal history; and non-diagnostic nutrition suggestions.
- **Achievements & Customization**: Dynamic badge unlocking, 3D Achievement Crest (`TrophyScene3D`), personal records, Dark/Light themes, and four built-in studio backgrounds (`Deep Graphite`, `Cyber Grid`, `Carbon Gradient`, `Midnight Black`).
- **Sign Up, Sign In & Cross-Device Cloud Sync (PC ↔ Mobile)**:
  - Works offline-first via LocalStorage + IndexedDB even before creating an account.
  - Email/password **Sign Up** and **Sign In** backed by Supabase Auth & PostgreSQL with Row Level Security (`supabase/kinora_sync_schema.sql`).
  - Automatic cross-device merge (`src/utils/cloudMerge.ts`) preserves offline workouts, plans, runs, and meals without losing data, while keeping raw camera food/run photos private on-device.

## Tech Stack

- **Frontend:** React 19, TypeScript, Vite, Tailwind CSS v4, Framer Motion, Lucide React, Recharts
- **3D & Computer Vision:** Three.js, React Three Fiber, MediaPipe Tasks Vision (`PoseLandmarker`), TensorFlow.js (`@tensorflow-models/mobilenet`), `@zxing/browser`
- **Maps & Backend:** MapLibre GL JS, IndexedDB, LocalStorage, Supabase (`@supabase/supabase-js`)
- **Testing & Linting:** Vitest, React Testing Library, `oxlint`

## Environment Variables

Copy `.env.example` to `.env.local` for local development (or configure these in your deployment provider):

```env
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your-publishable-or-anon-key
VITE_MAP_TILE_URL=https://tile.openstreetmap.org/{z}/{x}/{y}.png
VITE_MAP_TILE_ATTRIBUTION=© OpenStreetMap contributors
VITE_USDA_API_KEY=
```

## Supabase Database Setup

Apply the SQL schemas in `supabase/` in your Supabase SQL Editor (with RLS enabled):

- `supabase/kinora_sync_schema.sql` — Cross-device workspace sync (`kinora_user_workspaces`)
- `supabase/schema.sql` — KINORA Run profiles, activities, routes, challenges, and clubs
- `supabase/fuelscan_schema.sql` — FuelScan nutrition goals and diary entries

## Local Development & Verification

```bash
npm install
npm run dev
```

Run tests, linter, and production build:

```bash
npx vitest run
npm run lint
npm run build
```
