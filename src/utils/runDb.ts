import type {
  MapTileConfig,
  RunActivity,
  RunAthleteProfile,
  RunChallenge,
  RunClub,
  RunDraftState,
  RunGoal,
  RunPersonalRecords,
  RunRoute,
} from '../types/run'

export interface RunWorkspaceData {
  athlete: RunAthleteProfile
  activities: RunActivity[]
  routes: RunRoute[]
  goals: RunGoal[]
  challenges: RunChallenge[]
  clubs: RunClub[]
  prs: RunPersonalRecords
  mapConfig: MapTileConfig
  draftRun: RunDraftState | null
}

const DB_NAME = 'fitform_run_db'
const DB_VERSION = 1
const STORE_KEY = 'workspace'
const STORE_NAME = 'run_state'
const FALLBACK_KEY = 'fitform_run_fallback_v1'

export function getDefaultMapConfig(): MapTileConfig {
  const envUrl = import.meta.env.VITE_MAP_TILE_URL as string | undefined
  const envAttr = import.meta.env.VITE_MAP_TILE_ATTRIBUTION as string | undefined
  return {
    providerName: envUrl ? 'Configured Provider' : 'OpenStreetMap Standard',
    tileUrlTemplate:
      envUrl && envUrl.trim().length > 0
        ? envUrl.trim()
        : 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
    attribution:
      envAttr && envAttr.trim().length > 0
        ? envAttr.trim()
        : '© OpenStreetMap contributors',
    maxZoom: 19,
  }
}

export function getDefaultChallenges(): RunChallenge[] {
  const now = new Date()
  const year = now.getFullYear()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const startOfMonth = `${year}-${month}-01`
  const endOfMonth = `${year}-${month}-28`

  return [
    {
      id: 'ch-weekly-20k',
      title: '20 KM Weekly Challenge',
      description: 'Log 20 km of real GPS running across any 7-day window.',
      metric: 'distance_km',
      targetValue: 20,
      startDate: startOfMonth,
      endDate: endOfMonth,
      visibility: 'public',
      participantIds: [],
      createdBy: 'system',
      badgeLabel: '20K Mover',
    },
    {
      id: 'ch-monthly-50k',
      title: '50 KM Monthly Challenge',
      description: 'Accumulate 50 km this month to earn the Endurance badge.',
      metric: 'distance_km',
      targetValue: 50,
      startDate: startOfMonth,
      endDate: endOfMonth,
      visibility: 'public',
      participantIds: [],
      createdBy: 'system',
      badgeLabel: '50K Endurance',
    },
    {
      id: 'ch-monthly-100k',
      title: '100 KM Monthly Challenge',
      description: 'Elite monthly volume milestone for committed distance runners.',
      metric: 'distance_km',
      targetValue: 100,
      startDate: startOfMonth,
      endDate: endOfMonth,
      visibility: 'public',
      participantIds: [],
      createdBy: 'system',
      badgeLabel: '100K Centurion',
    },
    {
      id: 'ch-5day-streak',
      title: '5-Day Running Streak',
      description: 'Record a valid run on 5 consecutive days.',
      metric: 'streak_days',
      targetValue: 5,
      startDate: startOfMonth,
      endDate: endOfMonth,
      visibility: 'public',
      participantIds: [],
      createdBy: 'system',
      badgeLabel: '5-Day Streak',
    },
    {
      id: 'ch-first-5k',
      title: 'First 5 KM',
      description: 'Complete a single GPS-tracked run of at least 5.0 km.',
      metric: 'single_run_km',
      targetValue: 5,
      startDate: startOfMonth,
      endDate: endOfMonth,
      visibility: 'public',
      participantIds: [],
      createdBy: 'system',
      badgeLabel: '5K Finisher',
    },
    {
      id: 'ch-first-10k',
      title: 'First 10 KM',
      description: 'Complete a single GPS-tracked run of at least 10.0 km.',
      metric: 'single_run_km',
      targetValue: 10,
      startDate: startOfMonth,
      endDate: endOfMonth,
      visibility: 'public',
      participantIds: [],
      createdBy: 'system',
      badgeLabel: '10K Finisher',
    },
    {
      id: 'ch-pace-5k',
      title: 'Improve Your 5 KM Pace',
      description: 'Beat your previous 5K pace PR on a valid 5+ km run.',
      metric: 'pace_improvement',
      targetValue: 1,
      startDate: startOfMonth,
      endDate: endOfMonth,
      visibility: 'public',
      participantIds: [],
      createdBy: 'system',
      badgeLabel: 'Pace Breaker',
    },
  ]
}

export function createDefaultRunWorkspace(
  displayName: string = 'Athlete'
): RunWorkspaceData {
  return {
    athlete: {
      id: 'local-athlete',
      username: displayName.toLowerCase().replace(/[^a-z0-9]/g, '') || 'athlete',
      displayName,
      bio: 'Home calisthenics & endurance runner.',
      followersIds: [],
      followingIds: [],
      defaultPrivacy: 'followers',
      hideStartEndByDefault: true,
      autoPauseEnabled: true,
    },
    activities: [],
    routes: [],
    goals: [
      {
        id: 'goal-weekly-20',
        title: 'Reach 20 KM Weekly',
        metric: 'weekly_km',
        targetValue: 20,
        unit: 'km',
        createdAt: new Date().toISOString(),
      },
      {
        id: 'goal-5k-single',
        title: 'Run 5 KM Continuously',
        metric: 'single_run_km',
        targetValue: 5,
        unit: 'km',
        createdAt: new Date().toISOString(),
      },
    ],
    challenges: getDefaultChallenges(),
    clubs: [],
    prs: {
      fastest1kSec: null,
      fastest5kSec: null,
      fastest10kSec: null,
      longestDistanceKm: 0,
      longestDurationSec: 0,
    },
    mapConfig: getDefaultMapConfig(),
    draftRun: null,
  }
}

function openRunDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof window === 'undefined' || !('indexedDB' in window)) {
      reject(new Error('IndexedDB unavailable'))
      return
    }
    const req = window.indexedDB.open(DB_NAME, DB_VERSION)
    req.onupgradeneeded = () => {
      const db = req.result
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME)
      }
    }
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error ?? new Error('Failed to open IndexedDB'))
  })
}

export async function loadRunWorkspace(
  defaultName: string = 'Athlete'
): Promise<RunWorkspaceData> {
  const defaults = createDefaultRunWorkspace(defaultName)
  try {
    const db = await openRunDb()
    const loaded = await new Promise<Partial<RunWorkspaceData> | undefined>(
      (resolve, reject) => {
        const tx = db.transaction(STORE_NAME, 'readonly')
        const store = tx.objectStore(STORE_NAME)
        const getReq = store.get(STORE_KEY)
        getReq.onsuccess = () => resolve(getReq.result as Partial<RunWorkspaceData>)
        getReq.onerror = () => reject(getReq.error)
      }
    )
    db.close()
    if (!loaded) return defaults
    return {
      ...defaults,
      ...loaded,
      athlete: { ...defaults.athlete, ...(loaded.athlete ?? {}) },
      prs: { ...defaults.prs, ...(loaded.prs ?? {}) },
      mapConfig: { ...defaults.mapConfig, ...(loaded.mapConfig ?? {}) },
      challenges:
        Array.isArray(loaded.challenges) && loaded.challenges.length > 0
          ? loaded.challenges
          : defaults.challenges,
    }
  } catch {
    try {
      const raw = window.localStorage.getItem(FALLBACK_KEY)
      if (!raw) return defaults
      const parsed = JSON.parse(raw) as Partial<RunWorkspaceData>
      return {
        ...defaults,
        ...parsed,
        athlete: { ...defaults.athlete, ...(parsed.athlete ?? {}) },
        prs: { ...defaults.prs, ...(parsed.prs ?? {}) },
        mapConfig: { ...defaults.mapConfig, ...(parsed.mapConfig ?? {}) },
      }
    } catch {
      return defaults
    }
  }
}

export async function saveRunWorkspace(data: RunWorkspaceData): Promise<void> {
  try {
    const db = await openRunDb()
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite')
      const store = tx.objectStore(STORE_NAME)
      store.put(data, STORE_KEY)
      tx.oncomplete = () => resolve()
      tx.onerror = () => reject(tx.error)
    })
    db.close()
  } catch {
    try {
      window.localStorage.setItem(FALLBACK_KEY, JSON.stringify(data))
    } catch {
      // Ignore quota errors gracefully
    }
  }
}
