# FitForm AI — Home Workouts, Calisthenics & AI Posture Coach

A local-first, zero-paid-API home fitness, calisthenics mastery, and real-time AI posture coaching web application built with React, TypeScript, Tailwind CSS, Framer Motion, Three.js / React Three Fiber, and MediaPipe Pose Landmarker.

## Features

- **Main Dashboard**: Personalized greeting, daily workout recommendation, animated progress rings, 7-day activity overview, streak tracking, daily fitness goals, estimated calories, and 3D Kinetic Core visual.
- **Exercise Library (72 Home Exercises)**: Covers all 12 muscle groups (`Chest`, `Back`, `Shoulders`, `Biceps`, `Triceps`, `Forearms`, `Abs and Core`, `Quads`, `Hamstrings`, `Glutes`, `Calves`, `Full Body`) with articulated animated form demos, difficulty/equipment-free/search filters, instructions, common mistakes, benefits, and variations.
- **AI Form Coach**: On-device browser pose estimation via MediaPipe `PoseLandmarker` with skeleton overlay, joint-angle calculations, automatic rep counting, and live posture feedback for Squats, Push-ups, Lunges, and Plank (plus an optional offline Pose Demo Simulation mode). Camera frames are processed locally and never uploaded or stored.
- **Weekly Workout Planner**: Personalized 7-day split generator, custom workout day editor, 2-click day rescheduling, rest & recovery days, and completion tracking.
- **Calisthenics Training Academy**: 18 progressive skills across Beginner, Intermediate, and Advanced tiers with prerequisite unlocking.
- **Achievements & Profile**: Dynamic badge unlocking, personal records, LocalStorage persistence, Dark/Light themes, and built-in studio backgrounds.

## Tech Stack

- React 19 + TypeScript + Vite
- Tailwind CSS v4
- Framer Motion
- Three.js + React Three Fiber
- Lucide React
- MediaPipe Tasks Vision (`PoseLandmarker`)
- Vitest + React Testing Library

## Local Development

```bash
npm install
npm run dev
```

## Testing & Build

```bash
npx vitest run
npm run lint
npm run build
```
