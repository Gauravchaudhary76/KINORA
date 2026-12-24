import type { AppState } from '../types/fitness'
import type { FuelScanWorkspaceData } from './nutritionDb'
import type { RunWorkspaceData } from './runDb'

function mergeById<T extends { id: string }>(primary: T[], secondary: T[]): T[] {
  const map = new Map<string, T>()
  for (const item of secondary) {
    map.set(item.id, item)
  }
  for (const item of primary) {
    map.set(item.id, item)
  }
  return Array.from(map.values())
}

function uniqueStrings(a: string[], b: string[]): string[] {
  return Array.from(new Set([...a, ...b]))
}

/**
 * Strips raw base64 camera images before saving nutrition/run state to cloud
 * so photos stay strictly private on-device and payloads remain fast.
 */
export function sanitizeNutritionForCloud(
  data: FuelScanWorkspaceData
): FuelScanWorkspaceData {
  return {
    ...data,
    entries: data.entries.map((entry) => ({
      ...entry,
      photoDataUrl: undefined,
    })),
  }
}

export function sanitizeRunForCloud(data: RunWorkspaceData): RunWorkspaceData {
  return {
    ...data,
    draftRun: null,
    activities: data.activities.map((act) => ({
      ...act,
      photos: [],
    })),
  }
}

export function mergeAppStates(
  cloud: AppState | null | undefined,
  local: AppState,
  sameAccountAlreadySynced: boolean
): AppState {
  if (!cloud || typeof cloud !== 'object' || !cloud.profile) {
    return local
  }

  const preferLocal =
    sameAccountAlreadySynced ||
    (local.logs.length > 0 && cloud.logs.length === 0)

  const baseProfile = preferLocal ? local.profile : cloud.profile
  const basePlan =
    preferLocal && local.weeklyPlan.length === 7
      ? local.weeklyPlan
      : cloud.weeklyPlan?.length === 7
        ? cloud.weeklyPlan
        : local.weeklyPlan

  const mergedLogs = mergeById(local.logs, cloud.logs ?? []).sort((a, b) =>
    b.completedAt.localeCompare(a.completedAt)
  )
  const mergedCoach = mergeById(
    local.coachSessions,
    cloud.coachSessions ?? []
  ).sort((a, b) => b.completedAt.localeCompare(a.completedAt))

  return {
    version: local.version,
    profile: {
      ...cloud.profile,
      ...baseProfile,
      dailyGoals: {
        ...cloud.profile.dailyGoals,
        ...baseProfile.dailyGoals,
      },
    },
    weeklyPlan: basePlan,
    logs: mergedLogs,
    coachSessions: mergedCoach,
    unlockedAcademyIds: uniqueStrings(
      local.unlockedAcademyIds,
      cloud.unlockedAcademyIds ?? []
    ),
    completedAcademyIds: uniqueStrings(
      local.completedAcademyIds,
      cloud.completedAcademyIds ?? []
    ),
    records: {
      maxPushups: Math.max(
        local.records.maxPushups,
        cloud.records?.maxPushups ?? 0
      ),
      maxSquats: Math.max(
        local.records.maxSquats,
        cloud.records?.maxSquats ?? 0
      ),
      maxPlankSeconds: Math.max(
        local.records.maxPlankSeconds,
        cloud.records?.maxPlankSeconds ?? 0
      ),
      longestStreak: Math.max(
        local.records.longestStreak,
        cloud.records?.longestStreak ?? 0
      ),
    },
  }
}

export function mergeRunWorkspaces(
  cloud: RunWorkspaceData | null | undefined,
  local: RunWorkspaceData,
  sameAccountAlreadySynced: boolean
): RunWorkspaceData {
  if (!cloud || typeof cloud !== 'object' || !cloud.athlete) {
    return local
  }

  const preferLocal =
    sameAccountAlreadySynced ||
    (local.activities.length > 0 && cloud.activities.length === 0)

  const minSec = (a: number | null, b: number | null): number | null => {
    if (a === null) return b
    if (b === null) return a
    return Math.min(a, b)
  }

  return {
    athlete: preferLocal ? local.athlete : cloud.athlete,
    activities: mergeById(local.activities, cloud.activities ?? []).sort(
      (a, b) => b.startedAt.localeCompare(a.startedAt)
    ),
    routes: mergeById(local.routes, cloud.routes ?? []),
    goals: mergeById(local.goals, cloud.goals ?? []),
    challenges: mergeById(local.challenges, cloud.challenges ?? []),
    clubs: mergeById(local.clubs, cloud.clubs ?? []),
    prs: {
      fastest1kSec: minSec(local.prs.fastest1kSec, cloud.prs?.fastest1kSec ?? null),
      fastest5kSec: minSec(local.prs.fastest5kSec, cloud.prs?.fastest5kSec ?? null),
      fastest10kSec: minSec(local.prs.fastest10kSec, cloud.prs?.fastest10kSec ?? null),
      longestDistanceKm: Math.max(
        local.prs.longestDistanceKm,
        cloud.prs?.longestDistanceKm ?? 0
      ),
      longestDurationSec: Math.max(
        local.prs.longestDurationSec,
        cloud.prs?.longestDurationSec ?? 0
      ),
    },
    mapConfig: preferLocal ? local.mapConfig : cloud.mapConfig ?? local.mapConfig,
    draftRun: local.draftRun,
  }
}

export function mergeNutritionWorkspaces(
  cloud: FuelScanWorkspaceData | null | undefined,
  local: FuelScanWorkspaceData,
  sameAccountAlreadySynced: boolean
): FuelScanWorkspaceData {
  if (!cloud || typeof cloud !== 'object' || !cloud.goals) {
    return local
  }

  const preferLocal =
    sameAccountAlreadySynced ||
    (local.entries.length > 0 && cloud.entries.length === 0)

  return {
    entries: mergeById(local.entries, cloud.entries ?? []).sort((a, b) =>
      b.createdAt.localeCompare(a.createdAt)
    ),
    customFoods: mergeById(local.customFoods, cloud.customFoods ?? []),
    goals: preferLocal ? local.goals : cloud.goals,
  }
}
