import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react'
import type {
  GpsPoint,
  MapTileConfig,
  RunActivity,
  RunAthleteProfile,
  RunChallenge,
  RunClub,
  RunDraftState,
  RunGoal,
  RunRoute,
  RunType,
} from '../types/run'
import {
  computeElevationGain,
  computeKmSplits,
  computePaceAndSpeed,
  detectPersonalRecords,
  estimateRunCalories,
  haversineDistanceKm,
} from '../utils/gpsTracking'
import {
  createDefaultRunWorkspace,
  loadRunWorkspace,
  saveRunWorkspace,
  type RunWorkspaceData,
} from '../utils/runDb'
import { getTodayDateKey } from '../utils/stats'
import {
  deleteActivityFromSupabase,
  getSupabaseClient,
  isSupabaseConfigured,
  publishActivityToSupabase,
} from '../utils/supabaseClient'
import { useApp } from './AppContext'

interface FinishRunPayload {
  title?: string
  description?: string
  runType?: RunType
  points: GpsPoint[]
  startedAt: string
  endedAt: string
  movingSeconds: number
  totalSeconds: number
  routeId?: string
}

interface RunContextValue {
  data: RunWorkspaceData
  hydrated: boolean
  supabaseConfigured: boolean
  cloudUserEmail: string | null
  finishAndSaveRun: (payload: FinishRunPayload) => RunActivity
  updateActivity: (id: string, patch: Partial<RunActivity>) => void
  deleteActivity: (id: string) => Promise<void>
  toggleKudos: (activityId: string) => void
  addComment: (activityId: string, text: string) => void
  addRoute: (route: Omit<RunRoute, 'id' | 'createdAt' | 'isFavorite' | 'completedCount' | 'createdBy'>) => RunRoute
  toggleFavoriteRoute: (routeId: string) => void
  deleteRoute: (routeId: string) => void
  addGoal: (goal: Omit<RunGoal, 'id' | 'createdAt'>) => void
  deleteGoal: (goalId: string) => void
  createChallenge: (
    challenge: Omit<RunChallenge, 'id' | 'participantIds' | 'createdBy'>
  ) => void
  joinChallenge: (challengeId: string) => void
  createClub: (
    club: Omit<RunClub, 'id' | 'memberIds' | 'memberNames' | 'createdBy' | 'challengeIds' | 'createdAt'>
  ) => void
  joinClub: (clubId: string) => void
  leaveClub: (clubId: string) => void
  saveDraftRun: (draft: RunDraftState | null) => void
  updateAthlete: (patch: Partial<RunAthleteProfile>) => void
  updateMapConfig: (cfg: MapTileConfig) => void
  hydrateFromCloud: (nextData: RunWorkspaceData) => void
  refreshCloudSession: () => Promise<void>
}

const RunContext = createContext<RunContextValue | null>(null)

export function RunProvider({ children }: { children: React.ReactNode }) {
  const { state: appState, syncRunWorkout, removeRunWorkout } = useApp()
  const [data, setData] = useState<RunWorkspaceData>(() =>
    createDefaultRunWorkspace(appState.profile.name)
  )
  const [hydrated, setHydrated] = useState(false)
  const [cloudUserEmail, setCloudUserEmail] = useState<string | null>(null)

  const refreshCloudSession = useCallback(async () => {
    const client = getSupabaseClient()
    if (!client) {
      setCloudUserEmail(null)
      return
    }
    try {
      const { data: sess } = await client.auth.getUser()
      setCloudUserEmail(sess.user?.email ?? null)
    } catch {
      setCloudUserEmail(null)
    }
  }, [])

  useEffect(() => {
    let active = true
    loadRunWorkspace(appState.profile.name).then((loaded) => {
      if (!active) return
      setData(loaded)
      setHydrated(true)
    })
    refreshCloudSession()

    const client = getSupabaseClient()
    const sub = client?.auth.onAuthStateChange((_event, session) => {
      if (active) {
        setCloudUserEmail(session?.user?.email ?? null)
      }
    })

    return () => {
      active = false
      sub?.data.subscription.unsubscribe()
    }
  }, [appState.profile.name, refreshCloudSession])

  useEffect(() => {
    if (!hydrated) return
    saveRunWorkspace(data)
  }, [data, hydrated])

  const value = useMemo<RunContextValue>(() => {
    return {
      data,
      hydrated,
      supabaseConfigured: isSupabaseConfigured(),
      cloudUserEmail,
      refreshCloudSession,

      finishAndSaveRun: (payload) => {
        let distanceKm = 0
        for (let i = 1; i < payload.points.length; i++) {
          distanceKm += haversineDistanceKm(
            payload.points[i - 1],
            payload.points[i]
          )
        }
        distanceKm = Number(distanceKm.toFixed(3))

        const splits = computeKmSplits(payload.points)
        const { avgPaceMinPerKm, avgSpeedKmh } = computePaceAndSpeed(
          distanceKm,
          payload.movingSeconds
        )
        const bestPaceMinPerKm =
          splits.length > 0
            ? Math.min(...splits.map((s) => s.paceMinPerKm))
            : avgPaceMinPerKm
        const elev = computeElevationGain(payload.points)
        const caloriesBurned = estimateRunCalories(
          distanceKm,
          appState.profile.weightKg
        )

        const dateKey = getTodayDateKey(new Date(payload.startedAt))
        const { updatedPrs, earnedBadges } = detectPersonalRecords(
          {
            distanceKm,
            movingSeconds: payload.movingSeconds,
            points: payload.points,
          },
          data.prs
        )

        const newActivity: RunActivity = {
          id: `act-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          userId: data.athlete.id,
          username: data.athlete.username,
          avatarUrl: data.athlete.avatarUrl,
          title:
            payload.title?.trim() ||
            `${payload.runType ?? 'Easy'} Run (${distanceKm.toFixed(2)} km)`,
          description: payload.description?.trim() ?? '',
          runType: payload.runType ?? 'Easy',
          privacy: data.athlete.defaultPrivacy,
          hideStartEnd: data.athlete.hideStartEndByDefault,
          startedAt: payload.startedAt,
          endedAt: payload.endedAt,
          dateKey,
          distanceKm,
          durationSeconds: payload.totalSeconds,
          movingSeconds: payload.movingSeconds,
          avgPaceMinPerKm,
          bestPaceMinPerKm,
          avgSpeedKmh,
          caloriesBurned,
          elevationGainMeters: elev.gainMeters,
          hasReliableElevation: elev.reliable,
          points: payload.points,
          splits,
          photos: [],
          notes: '',
          kudosCount: 0,
          kudosUserIds: [],
          comments: [],
          earnedPrBadges: earnedBadges,
          routeId: payload.routeId,
          syncedToCloud: false,
        }

        setData((prev) => ({
          ...prev,
          activities: [newActivity, ...prev.activities],
          prs: updatedPrs,
          draftRun: null,
          routes: payload.routeId
            ? prev.routes.map((r) =>
                r.id === payload.routeId
                  ? { ...r, completedCount: r.completedCount + 1 }
                  : r
              )
            : prev.routes,
        }))

        syncRunWorkout({
          id: newActivity.id,
          title: newActivity.title,
          dateKey,
          startedAt: newActivity.startedAt,
          durationMinutes: Math.max(1, Math.round(newActivity.movingSeconds / 60)),
          caloriesBurned: newActivity.caloriesBurned,
          distanceKm: newActivity.distanceKm,
        })

        // Attempt optional cloud sync if signed in
        if (isSupabaseConfigured() && cloudUserEmail) {
          publishActivityToSupabase(newActivity).then((res) => {
            if (res.ok) {
              setData((prev) => ({
                ...prev,
                activities: prev.activities.map((a) =>
                  a.id === newActivity.id ? { ...a, syncedToCloud: true } : a
                ),
              }))
            }
          })
        }

        return newActivity
      },

      updateActivity: (id, patch) => {
        setData((prev) => ({
          ...prev,
          activities: prev.activities.map((a) =>
            a.id === id ? { ...a, ...patch } : a
          ),
        }))
      },

      deleteActivity: async (id) => {
        setData((prev) => ({
          ...prev,
          activities: prev.activities.filter((a) => a.id !== id),
        }))
        removeRunWorkout(id)
        await deleteActivityFromSupabase(id)
      },

      toggleKudos: (activityId) => {
        setData((prev) => ({
          ...prev,
          activities: prev.activities.map((a) => {
            if (a.id !== activityId) return a
            const uid = prev.athlete.id
            const exists = a.kudosUserIds.includes(uid)
            const nextIds = exists
              ? a.kudosUserIds.filter((id) => id !== uid)
              : [...a.kudosUserIds, uid]
            return {
              ...a,
              kudosUserIds: nextIds,
              kudosCount: nextIds.length,
            }
          }),
        }))
      },

      addComment: (activityId, text) => {
        const trimmed = text.trim()
        if (!trimmed) return
        setData((prev) => ({
          ...prev,
          activities: prev.activities.map((a) => {
            if (a.id !== activityId) return a
            return {
              ...a,
              comments: [
                ...a.comments,
                {
                  id: `cmt-${Date.now()}`,
                  activityId,
                  authorId: prev.athlete.id,
                  authorName: prev.athlete.displayName,
                  authorUsername: prev.athlete.username,
                  text: trimmed,
                  createdAt: new Date().toISOString(),
                },
              ],
            }
          }),
        }))
      },

      addRoute: (route) => {
        const newRoute: RunRoute = {
          ...route,
          id: `route-${Date.now()}`,
          createdBy: data.athlete.username,
          isFavorite: true,
          completedCount: 0,
          createdAt: new Date().toISOString(),
        }
        setData((prev) => ({
          ...prev,
          routes: [newRoute, ...prev.routes],
        }))
        return newRoute
      },

      toggleFavoriteRoute: (routeId) => {
        setData((prev) => ({
          ...prev,
          routes: prev.routes.map((r) =>
            r.id === routeId ? { ...r, isFavorite: !r.isFavorite } : r
          ),
        }))
      },

      deleteRoute: (routeId) => {
        setData((prev) => ({
          ...prev,
          routes: prev.routes.filter((r) => r.id !== routeId),
        }))
      },

      addGoal: (goal) => {
        setData((prev) => ({
          ...prev,
          goals: [
            {
              ...goal,
              id: `goal-${Date.now()}`,
              createdAt: new Date().toISOString(),
            },
            ...prev.goals,
          ],
        }))
      },

      deleteGoal: (goalId) => {
        setData((prev) => ({
          ...prev,
          goals: prev.goals.filter((g) => g.id !== goalId),
        }))
      },

      createChallenge: (challenge) => {
        setData((prev) => ({
          ...prev,
          challenges: [
            {
              ...challenge,
              id: `ch-${Date.now()}`,
              createdBy: prev.athlete.id,
              participantIds: [prev.athlete.id],
            },
            ...prev.challenges,
          ],
        }))
      },

      joinChallenge: (challengeId) => {
        setData((prev) => ({
          ...prev,
          challenges: prev.challenges.map((c) => {
            if (c.id !== challengeId) return c
            if (c.participantIds.includes(prev.athlete.id)) return c
            return {
              ...c,
              participantIds: [...c.participantIds, prev.athlete.id],
            }
          }),
        }))
      },

      createClub: (club) => {
        setData((prev) => ({
          ...prev,
          clubs: [
            {
              ...club,
              id: `club-${Date.now()}`,
              createdBy: prev.athlete.id,
              memberIds: [prev.athlete.id],
              memberNames: [prev.athlete.displayName],
              challengeIds: [],
              createdAt: new Date().toISOString(),
            },
            ...prev.clubs,
          ],
        }))
      },

      joinClub: (clubId) => {
        setData((prev) => ({
          ...prev,
          clubs: prev.clubs.map((c) => {
            if (c.id !== clubId) return c
            if (c.memberIds.includes(prev.athlete.id)) return c
            return {
              ...c,
              memberIds: [...c.memberIds, prev.athlete.id],
              memberNames: [...c.memberNames, prev.athlete.displayName],
            }
          }),
        }))
      },

      leaveClub: (clubId) => {
        setData((prev) => ({
          ...prev,
          clubs: prev.clubs.map((c) => {
            if (c.id !== clubId) return c
            return {
              ...c,
              memberIds: c.memberIds.filter((id) => id !== prev.athlete.id),
              memberNames: c.memberNames.filter(
                (n) => n !== prev.athlete.displayName
              ),
            }
          }),
        }))
      },

      saveDraftRun: (draft) => {
        setData((prev) => ({ ...prev, draftRun: draft }))
      },

      updateAthlete: (patch) => {
        setData((prev) => ({
          ...prev,
          athlete: { ...prev.athlete, ...patch },
        }))
      },

      updateMapConfig: (cfg) => {
        setData((prev) => ({ ...prev, mapConfig: cfg }))
      },

      hydrateFromCloud: (nextData) => {
        setData(nextData)
      },
    }
  }, [
    data,
    hydrated,
    cloudUserEmail,
    refreshCloudSession,
    appState.profile.weightKg,
    syncRunWorkout,
    removeRunWorkout,
  ])

  return <RunContext.Provider value={value}>{children}</RunContext.Provider>
}

export function useRun() {
  const ctx = useContext(RunContext)
  if (!ctx) throw new Error('useRun must be used inside RunProvider')
  return ctx
}
