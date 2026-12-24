import React, { createContext, useContext, useEffect, useMemo, useState } from 'react'
import { EXERCISES } from '../data/exercises'
import type {
  AppState,
  CompletedExerciseLog,
  DayOfWeek,
  Exercise,
  FormCoachSessionLog,
  UserProfile,
  WorkoutDay,
} from '../types/fitness'
import { generateWeeklyPlan, swapWorkoutDays } from '../utils/planner'
import { computeCurrentStreak, getTodayDateKey } from '../utils/stats'
import { createDefaultState, loadAppState, saveAppState } from '../utils/storage'

interface AppContextValue {
  state: AppState
  updateProfile: (patch: Partial<UserProfile>, regeneratePlan?: boolean) => void
  regeneratePlan: (overrides?: Partial<UserProfile>) => void
  toggleWorkoutDayComplete: (day: DayOfWeek) => void
  togglePlannedExerciseComplete: (day: DayOfWeek, exerciseId: string) => void
  updateWorkoutDay: (day: DayOfWeek, updater: (prev: WorkoutDay) => WorkoutDay) => void
  rescheduleDays: (dayA: DayOfWeek, dayB: DayOfWeek) => void
  logExercise: (
    exercise: Exercise,
    source?: CompletedExerciseLog['source'],
    repsOrHold?: string
  ) => void
  recordCoachSession: (session: Omit<FormCoachSessionLog, 'id' | 'dateKey' | 'completedAt'>) => void
  completeAcademySkill: (skillId: string, unlocksIds: string[]) => void
  syncRunWorkout: (run: {
    id: string
    title: string
    dateKey: string
    startedAt: string
    durationMinutes: number
    caloriesBurned: number
    distanceKm: number
  }) => void
  removeRunWorkout: (runId: string) => void
  hydrateFromCloud: (nextState: AppState) => void
  resetProgress: () => void
}

const AppContext = createContext<AppContextValue | null>(null)

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<AppState>(() => loadAppState())

  useEffect(() => {
    saveAppState(state)
  }, [state])

  useEffect(() => {
    const root = document.documentElement
    if (state.profile.themeMode === 'light') {
      root.classList.remove('dark')
      root.classList.add('theme-light')
    } else {
      root.classList.add('dark')
      root.classList.remove('theme-light')
    }
  }, [state.profile.themeMode])

  const value = useMemo<AppContextValue>(() => {
    return {
      state,

      updateProfile: (patch, shouldRegenerate = false) => {
        setState((prev) => {
          const nextProfile: UserProfile = {
            ...prev.profile,
            ...patch,
            dailyGoals: {
              ...prev.profile.dailyGoals,
              ...(patch.dailyGoals ?? {}),
            },
          }
          return {
            ...prev,
            profile: nextProfile,
            weeklyPlan: shouldRegenerate
              ? generateWeeklyPlan(nextProfile)
              : prev.weeklyPlan,
          }
        })
      },

      regeneratePlan: (overrides) => {
        setState((prev) => {
          const nextProfile: UserProfile = overrides
            ? {
                ...prev.profile,
                ...overrides,
                dailyGoals: {
                  ...prev.profile.dailyGoals,
                  ...(overrides.dailyGoals ?? {}),
                },
              }
            : prev.profile
          return {
            ...prev,
            profile: nextProfile,
            weeklyPlan: generateWeeklyPlan(nextProfile),
          }
        })
      },

      toggleWorkoutDayComplete: (day) => {
        setState((prev) => {
          const targetDay = prev.weeklyPlan.find((d) => d.day === day)
          if (!targetDay || targetDay.isRestDay) return prev

          const nextCompleted = !targetDay.completed
          const todayKey = getTodayDateKey()
          let nextLogs = [...prev.logs]

          if (nextCompleted) {
            // Log any uncompleted exercises in this day so dashboard metrics & streak update cleanly
            targetDay.exercises.forEach((pe) => {
              const ex = EXERCISES.find((item) => item.id === pe.exerciseId)
              if (!ex) return
              const alreadyLoggedToday = nextLogs.some(
                (l) =>
                  l.dateKey === todayKey &&
                  l.exerciseId === ex.id &&
                  l.source === 'planner'
              )
              if (!alreadyLoggedToday) {
                nextLogs.unshift({
                  id: `${Date.now()}-${ex.id}-${Math.random().toString(36).slice(2, 6)}`,
                  exerciseId: ex.id,
                  exerciseName: ex.name,
                  bodyPart: ex.bodyPart,
                  completedAt: new Date().toISOString(),
                  dateKey: todayKey,
                  durationMinutes: ex.estimatedMinutes,
                  caloriesBurned: ex.estimatedCalories,
                  repsOrHold: pe.customSetsReps ?? ex.setsReps,
                  source: 'planner',
                })
              }
            })
          }

          const nextPlan = prev.weeklyPlan.map((d) =>
            d.day === day
              ? {
                  ...d,
                  completed: nextCompleted,
                  exercises: d.exercises.map((ex) => ({
                    ...ex,
                    completed: nextCompleted,
                  })),
                }
              : d
          )

          const streak = computeCurrentStreak(nextLogs)
          return {
            ...prev,
            weeklyPlan: nextPlan,
            logs: nextLogs,
            records: {
              ...prev.records,
              longestStreak: Math.max(prev.records.longestStreak, streak),
            },
          }
        })
      },

      togglePlannedExerciseComplete: (day, exerciseId) => {
        setState((prev) => {
          const todayKey = getTodayDateKey()
          let nextLogs = [...prev.logs]

          const nextPlan = prev.weeklyPlan.map((d) => {
            if (d.day !== day) return d
            const nextExercises = d.exercises.map((pe) => {
              if (pe.exerciseId !== exerciseId) return pe
              const nowDone = !pe.completed
              if (nowDone) {
                const ex = EXERCISES.find((item) => item.id === exerciseId)
                if (ex) {
                  nextLogs.unshift({
                    id: `${Date.now()}-${ex.id}-${Math.random().toString(36).slice(2, 6)}`,
                    exerciseId: ex.id,
                    exerciseName: ex.name,
                    bodyPart: ex.bodyPart,
                    completedAt: new Date().toISOString(),
                    dateKey: todayKey,
                    durationMinutes: ex.estimatedMinutes,
                    caloriesBurned: ex.estimatedCalories,
                    repsOrHold: pe.customSetsReps ?? ex.setsReps,
                    source: 'planner',
                  })
                }
              }
              return { ...pe, completed: nowDone }
            })
            const allDone =
              nextExercises.length > 0 && nextExercises.every((e) => e.completed)
            return {
              ...d,
              exercises: nextExercises,
              completed: allDone,
            }
          })

          const streak = computeCurrentStreak(nextLogs)
          return {
            ...prev,
            weeklyPlan: nextPlan,
            logs: nextLogs,
            records: {
              ...prev.records,
              longestStreak: Math.max(prev.records.longestStreak, streak),
            },
          }
        })
      },

      updateWorkoutDay: (day, updater) => {
        setState((prev) => ({
          ...prev,
          weeklyPlan: prev.weeklyPlan.map((d) => (d.day === day ? updater(d) : d)),
        }))
      },

      rescheduleDays: (dayA, dayB) => {
        setState((prev) => ({
          ...prev,
          weeklyPlan: swapWorkoutDays(prev.weeklyPlan, dayA, dayB),
        }))
      },

      logExercise: (exercise, source = 'library', repsOrHold) => {
        setState((prev) => {
          const todayKey = getTodayDateKey()
          const entry: CompletedExerciseLog = {
            id: `${Date.now()}-${exercise.id}-${Math.random().toString(36).slice(2, 6)}`,
            exerciseId: exercise.id,
            exerciseName: exercise.name,
            bodyPart: exercise.bodyPart,
            completedAt: new Date().toISOString(),
            dateKey: todayKey,
            durationMinutes: exercise.estimatedMinutes,
            caloriesBurned: exercise.estimatedCalories,
            repsOrHold: repsOrHold ?? exercise.setsReps,
            source,
          }
          const nextLogs = [entry, ...prev.logs]
          const streak = computeCurrentStreak(nextLogs)
          return {
            ...prev,
            logs: nextLogs,
            records: {
              ...prev.records,
              longestStreak: Math.max(prev.records.longestStreak, streak),
            },
          }
        })
      },

      recordCoachSession: (session) => {
        setState((prev) => {
          const todayKey = getTodayDateKey()
          const newSession: FormCoachSessionLog = {
            ...session,
            id: `coach-${Date.now()}`,
            dateKey: todayKey,
            completedAt: new Date().toISOString(),
          }
          const estMinutes = Math.max(1, Math.round(session.durationSeconds / 60))
          const estCalories = Math.max(8, Math.round(estMinutes * 7 + session.reps * 0.6))
          const newLog: CompletedExerciseLog = {
            id: `coach-log-${Date.now()}`,
            exerciseId: `coach-${session.exercise.toLowerCase()}`,
            exerciseName: `AI Coach: ${session.exercise}`,
            bodyPart:
              session.exercise === 'Push-ups'
                ? 'Chest'
                : session.exercise === 'Plank'
                  ? 'Abs and Core'
                  : 'Quads',
            completedAt: new Date().toISOString(),
            dateKey: todayKey,
            durationMinutes: estMinutes,
            caloriesBurned: estCalories,
            repsOrHold:
              session.exercise === 'Plank'
                ? `${session.durationSeconds}s hold`
                : `${session.reps} reps`,
            source: 'coach',
          }

          const nextLogs = [newLog, ...prev.logs]
          const streak = computeCurrentStreak(nextLogs)
          return {
            ...prev,
            coachSessions: [newSession, ...prev.coachSessions],
            logs: nextLogs,
            records: {
              ...prev.records,
              maxPushups:
                session.exercise === 'Push-ups'
                  ? Math.max(prev.records.maxPushups, session.reps)
                  : prev.records.maxPushups,
              maxSquats:
                session.exercise === 'Squats'
                  ? Math.max(prev.records.maxSquats, session.reps)
                  : prev.records.maxSquats,
              maxPlankSeconds:
                session.exercise === 'Plank'
                  ? Math.max(prev.records.maxPlankSeconds, session.durationSeconds)
                  : prev.records.maxPlankSeconds,
              longestStreak: Math.max(prev.records.longestStreak, streak),
            },
          }
        })
      },

      completeAcademySkill: (skillId, unlocksIds) => {
        setState((prev) => {
          const completed = Array.from(new Set([...prev.completedAcademyIds, skillId]))
          const unlocked = Array.from(
            new Set([...prev.unlockedAcademyIds, skillId, ...unlocksIds])
          )
          return {
            ...prev,
            completedAcademyIds: completed,
            unlockedAcademyIds: unlocked,
          }
        })
      },

      syncRunWorkout: (run) => {
        setState((prev) => {
          const filtered = prev.logs.filter((l) => l.id !== `run-${run.id}`)
          const runLog: CompletedExerciseLog = {
            id: `run-${run.id}`,
            exerciseId: `run-${run.id}`,
            exerciseName: `Run: ${run.title}`,
            bodyPart: 'Full Body',
            completedAt: run.startedAt,
            dateKey: run.dateKey,
            durationMinutes: Math.max(1, run.durationMinutes),
            caloriesBurned: Math.max(0, run.caloriesBurned),
            repsOrHold: `${run.distanceKm.toFixed(2)} km`,
            source: 'run',
          }
          const nextLogs = [runLog, ...filtered]
          const streak = computeCurrentStreak(nextLogs)
          return {
            ...prev,
            logs: nextLogs,
            records: {
              ...prev.records,
              longestStreak: Math.max(prev.records.longestStreak, streak),
            },
          }
        })
      },

      removeRunWorkout: (runId) => {
        setState((prev) => ({
          ...prev,
          logs: prev.logs.filter((l) => l.id !== `run-${runId}`),
        }))
      },

      hydrateFromCloud: (nextState) => {
        setState(nextState)
      },

      resetProgress: () => {
        const fresh = createDefaultState()
        setState((prev) => ({
          ...fresh,
          profile: prev.profile,
          weeklyPlan: generateWeeklyPlan(prev.profile),
        }))
      },
    }
  }, [state])

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>
}

export function useApp() {
  const ctx = useContext(AppContext)
  if (!ctx) throw new Error('useApp must be used inside AppProvider')
  return ctx
}
