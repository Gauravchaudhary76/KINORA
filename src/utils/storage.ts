import type { AppState, UserProfile } from '../types/fitness'
import { generateWeeklyPlan } from './planner'

export const STORAGE_KEY = 'fitform_ai_state_v1'
const LEGACY_STORAGE_KEY = 'formforge_state_v1'
export const CURRENT_STATE_VERSION = 1

export const DEFAULT_PROFILE: UserProfile = {
  name: 'Athlete',
  age: 26,
  heightCm: 175,
  weightKg: 70,
  fitnessLevel: 'Beginner',
  fitnessGoal: 'Master Calisthenics',
  availableDays: [
    'Monday',
    'Tuesday',
    'Wednesday',
    'Thursday',
    'Friday',
    'Saturday',
  ],
  workoutDurationMinutes: 35,
  equipment: ['No Equipment'],
  dailyGoals: {
    targetMinutes: 35,
    targetCalories: 240,
    targetExercises: 4,
  },
  themeMode: 'dark',
  backgroundStyle: 'mesh-carbon',
}

export function createDefaultState(): AppState {
  return {
    version: CURRENT_STATE_VERSION,
    profile: DEFAULT_PROFILE,
    weeklyPlan: generateWeeklyPlan(DEFAULT_PROFILE),
    logs: [],
    coachSessions: [],
    unlockedAcademyIds: [
      'cal-wall-pushups',
      'cal-bodyweight-squats',
      'cal-plank',
    ],
    completedAcademyIds: [],
    records: {
      maxPushups: 0,
      maxSquats: 0,
      maxPlankSeconds: 0,
      longestStreak: 0,
    },
  }
}

export function loadAppState(): AppState {
  const fallback = createDefaultState()
  try {
    const raw =
      window.localStorage.getItem(STORAGE_KEY) ??
      window.localStorage.getItem(LEGACY_STORAGE_KEY)
    if (!raw) return fallback
    const parsed = JSON.parse(raw) as Partial<AppState>
    if (!parsed || typeof parsed !== 'object') return fallback

    const profile: UserProfile = {
      ...DEFAULT_PROFILE,
      ...(parsed.profile ?? {}),
      dailyGoals: {
        ...DEFAULT_PROFILE.dailyGoals,
        ...(parsed.profile?.dailyGoals ?? {}),
      },
    }

    return {
      version: CURRENT_STATE_VERSION,
      profile,
      weeklyPlan:
        Array.isArray(parsed.weeklyPlan) && parsed.weeklyPlan.length === 7
          ? parsed.weeklyPlan
          : generateWeeklyPlan(profile),
      logs: Array.isArray(parsed.logs) ? parsed.logs : [],
      coachSessions: Array.isArray(parsed.coachSessions)
        ? parsed.coachSessions
        : [],
      unlockedAcademyIds:
        Array.isArray(parsed.unlockedAcademyIds) &&
        parsed.unlockedAcademyIds.length > 0
          ? parsed.unlockedAcademyIds
          : fallback.unlockedAcademyIds,
      completedAcademyIds: Array.isArray(parsed.completedAcademyIds)
        ? parsed.completedAcademyIds
        : [],
      records: {
        ...fallback.records,
        ...(parsed.records ?? {}),
      },
    }
  } catch {
    return fallback
  }
}

export function saveAppState(state: AppState): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
  } catch {
    // Ignore storage quota or private browsing errors gracefully
  }
}
