import {
  ArrowLeftRight,
  CalendarDays,
  CheckCircle2,
  Edit3,
  Plus,
  RefreshCw,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react'
import { useState } from 'react'
import { EXERCISES } from '../../data/exercises'
import { useApp } from '../../context/AppContext'
import type {
  DayOfWeek,
  DifficultyLevel,
  FitnessGoal,
  WorkoutDay,
} from '../../types/fitness'
import { DAYS_OF_WEEK, getWeeklyCompletionPercentage } from '../../utils/planner'
import { getTodayDayOfWeek } from '../../utils/stats'
import { GlassCard } from '../common/GlassCard'

const LEVELS: DifficultyLevel[] = ['Beginner', 'Intermediate', 'Advanced']
const GOALS: FitnessGoal[] = [
  'Master Calisthenics',
  'Build Muscle',
  'Lose Fat',
  'Improve Mobility & Core',
  'General Fitness',
]
const DURATIONS = [20, 30, 35, 45, 60]

export function WeeklyPlannerView() {
  const {
    state,
    regeneratePlan,
    toggleWorkoutDayComplete,
    togglePlannedExerciseComplete,
    updateWorkoutDay,
    rescheduleDays,
  } = useApp()

  const { profile, weeklyPlan } = state
  const [swapSourceDay, setSwapSourceDay] = useState<DayOfWeek | null>(null)
  const [editingDay, setEditingDay] = useState<DayOfWeek | null>(null)
  const [exerciseToAdd, setExerciseToAdd] = useState<string>(EXERCISES[0].id)

  const todayName = getTodayDayOfWeek()
  const weeklyPct = getWeeklyCompletionPercentage(weeklyPlan)
  const activeCount = weeklyPlan.filter((d) => !d.isRestDay).length
  const completedCount = weeklyPlan.filter(
    (d) => !d.isRestDay && d.completed
  ).length

  const toggleDayAvailability = (day: DayOfWeek) => {
    const exists = profile.availableDays.includes(day)
    const nextDays = exists
      ? profile.availableDays.filter((d) => d !== day)
      : [...profile.availableDays, day]
    regeneratePlan({ availableDays: nextDays })
  }

  const handleCardRescheduleClick = (day: DayOfWeek) => {
    if (!swapSourceDay) {
      setSwapSourceDay(day)
      return
    }
    if (swapSourceDay === day) {
      setSwapSourceDay(null)
      return
    }
    rescheduleDays(swapSourceDay, day)
    setSwapSourceDay(null)
  }

  const activeEditDay: WorkoutDay | undefined = editingDay
    ? weeklyPlan.find((d) => d.day === editingDay)
    : undefined

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-lime-400/10 border border-lime-400/25 text-lime-400 text-xs font-semibold mb-2">
            <CalendarDays className="w-3.5 h-3.5" />
            <span>Personalized Split Generator</span>
          </div>
          <h1 className="text-3xl font-bold tracking-tight">
            Weekly Workout Planner
          </h1>
          <p className="text-sm text-[var(--ff-muted)] mt-1">
            Generate, customize, reschedule, and check off your 7-day home
            training split.
          </p>
        </div>

        <GlassCard className="py-3 px-4 flex items-center gap-4">
          <div>
            <div className="text-[11px] uppercase tracking-wider text-[var(--ff-muted)]">
              Weekly Completion
            </div>
            <div className="text-xl font-bold text-lime-400">
              {weeklyPct}% ({completedCount}/{activeCount} workouts)
            </div>
          </div>
          <div className="w-24 h-2.5 rounded-full bg-white/10 overflow-hidden">
            <div
              className="h-full bg-lime-400 transition-all duration-500"
              style={{ width: `${weeklyPct}%` }}
            />
          </div>
        </GlassCard>
      </div>

      {/* Generator Controls */}
      <GlassCard className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-base font-bold flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-lime-400" />
            <span>Schedule Preferences</span>
          </h2>
          <button
            type="button"
            onClick={() => regeneratePlan()}
            className="px-4 py-2 rounded-xl bg-lime-400 text-black font-semibold text-xs hover:bg-lime-300 transition flex items-center gap-1.5 cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Generate Weekly Schedule</span>
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs text-[var(--ff-muted)] mb-1.5">
              Fitness Level
            </label>
            <select
              value={profile.fitnessLevel}
              onChange={(e) =>
                regeneratePlan({
                  fitnessLevel: e.target.value as DifficultyLevel,
                })
              }
              aria-label="Planner fitness level"
              className="w-full px-3 py-2 rounded-xl bg-black/40 border border-[var(--ff-border)] text-sm focus:border-lime-400 focus:outline-none"
            >
              {LEVELS.map((l) => (
                <option key={l} value={l}>
                  {l}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs text-[var(--ff-muted)] mb-1.5">
              Fitness Goal
            </label>
            <select
              value={profile.fitnessGoal}
              onChange={(e) =>
                regeneratePlan({ fitnessGoal: e.target.value as FitnessGoal })
              }
              aria-label="Planner fitness goal"
              className="w-full px-3 py-2 rounded-xl bg-black/40 border border-[var(--ff-border)] text-sm focus:border-lime-400 focus:outline-none"
            >
              {GOALS.map((g) => (
                <option key={g} value={g}>
                  {g}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs text-[var(--ff-muted)] mb-1.5">
              Session Duration
            </label>
            <select
              value={profile.workoutDurationMinutes}
              onChange={(e) =>
                regeneratePlan({
                  workoutDurationMinutes: Number(e.target.value),
                })
              }
              aria-label="Planner workout duration"
              className="w-full px-3 py-2 rounded-xl bg-black/40 border border-[var(--ff-border)] text-sm focus:border-lime-400 focus:outline-none"
            >
              {DURATIONS.map((m) => (
                <option key={m} value={m}>
                  {m} minutes
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Training Days Picker */}
        <div>
          <div className="text-xs text-[var(--ff-muted)] mb-2">
            Training Days (unselected days automatically become Rest &amp;
            Recovery):
          </div>
          <div className="flex flex-wrap gap-2">
            {DAYS_OF_WEEK.map((day) => {
              const selected = profile.availableDays.includes(day)
              return (
                <button
                  key={day}
                  type="button"
                  onClick={() => toggleDayAvailability(day)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition cursor-pointer ${
                    selected
                      ? 'bg-lime-400 text-black'
                      : 'bg-white/5 border border-[var(--ff-border)] text-[var(--ff-muted)]'
                  }`}
                >
                  {day.slice(0, 3)}
                </button>
              )
            })}
          </div>
        </div>
      </GlassCard>

      {swapSourceDay && (
        <div className="px-4 py-3 rounded-xl bg-lime-400/15 border border-lime-400/40 flex items-center justify-between text-sm">
          <span>
            Rescheduling <strong>{swapSourceDay}</strong> — click another day&apos;s{' '}
            <strong>Swap</strong> button to trade places.
          </span>
          <button
            type="button"
            onClick={() => setSwapSourceDay(null)}
            className="text-xs font-semibold underline cursor-pointer"
          >
            Cancel
          </button>
        </div>
      )}

      {/* Visual 7-Day Calendar Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
        {weeklyPlan.map((dayObj) => {
          const isToday = dayObj.day === todayName
          const isSwapSource = swapSourceDay === dayObj.day
          return (
            <GlassCard
              key={dayObj.day}
              glow={isToday}
              className={`flex flex-col justify-between gap-4 ${
                isSwapSource ? 'ring-2 ring-lime-400' : ''
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-2">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-base">{dayObj.day}</span>
                    {isToday && (
                      <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-lime-400 text-black">
                        Today
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => handleCardRescheduleClick(dayObj.day)}
                      title="Reschedule / Swap day"
                      className={`p-1.5 rounded-lg text-xs border transition cursor-pointer ${
                        isSwapSource
                          ? 'bg-lime-400 text-black border-lime-400'
                          : 'bg-white/5 border-[var(--ff-border)] hover:border-lime-400/40'
                      }`}
                    >
                      <ArrowLeftRight className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditingDay(dayObj.day)}
                      title="Customize workout day"
                      className="p-1.5 rounded-lg text-xs bg-white/5 border border-[var(--ff-border)] hover:border-lime-400/40 transition cursor-pointer"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <div className="text-sm font-semibold text-lime-400 mb-1">
                  {dayObj.title}
                </div>

                {dayObj.isRestDay ? (
                  <div className="mt-3 p-3.5 rounded-xl bg-white/5 border border-dashed border-[var(--ff-border)] text-xs text-[var(--ff-muted)]">
                    {dayObj.notes ??
                      'Rest and Recovery: light mobility, hydration, and sleep.'}
                  </div>
                ) : (
                  <>
                    <div className="text-xs text-[var(--ff-muted)] mb-3">
                      ~{dayObj.durationMinutes} min • {dayObj.exercises.length}{' '}
                      exercises
                    </div>
                    <div className="space-y-1.5">
                      {dayObj.exercises.map((pe) => {
                        const ex = EXERCISES.find(
                          (item) => item.id === pe.exerciseId
                        )
                        if (!ex) return null
                        return (
                          <button
                            key={ex.id}
                            type="button"
                            onClick={() =>
                              togglePlannedExerciseComplete(dayObj.day, ex.id)
                            }
                            className={`w-full text-left px-2.5 py-2 rounded-lg text-xs flex items-center gap-2 border transition cursor-pointer ${
                              pe.completed
                                ? 'bg-lime-400/10 border-lime-400/30 line-through opacity-75'
                                : 'bg-white/5 border-[var(--ff-border)] hover:border-white/20'
                            }`}
                          >
                            <CheckCircle2
                              className={`w-3.5 h-3.5 shrink-0 ${
                                pe.completed
                                  ? 'text-lime-400'
                                  : 'text-[var(--ff-muted)]'
                              }`}
                            />
                            <span className="truncate">{ex.name}</span>
                          </button>
                        )
                      })}
                    </div>
                  </>
                )}
              </div>

              {!dayObj.isRestDay && (
                <button
                  type="button"
                  onClick={() => toggleWorkoutDayComplete(dayObj.day)}
                  className={`w-full py-2 rounded-xl text-xs font-semibold transition flex items-center justify-center gap-1.5 cursor-pointer ${
                    dayObj.completed
                      ? 'bg-lime-400 text-black'
                      : 'bg-white/10 hover:bg-lime-400/20 border border-lime-400/30 text-lime-300'
                  }`}
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>
                    {dayObj.completed ? 'Completed' : 'Mark Day Complete'}
                  </span>
                </button>
              )}
            </GlassCard>
          )
        })}
      </div>

      {/* Customize Day Modal */}
      {activeEditDay && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-md"
          role="dialog"
          aria-modal="true"
        >
          <GlassCard className="w-full max-w-lg border border-lime-400/30 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold">
                Customize {activeEditDay.day}
              </h3>
              <button
                type="button"
                onClick={() => setEditingDay(null)}
                className="p-1.5 rounded-lg hover:bg-white/10 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div>
              <label className="block text-xs text-[var(--ff-muted)] mb-1">
                Workout Title
              </label>
              <input
                type="text"
                value={activeEditDay.title}
                onChange={(e) =>
                  updateWorkoutDay(activeEditDay.day, (prev) => ({
                    ...prev,
                    title: e.target.value,
                  }))
                }
                className="w-full px-3 py-2 rounded-xl bg-black/40 border border-[var(--ff-border)] text-sm"
              />
            </div>

            <label className="flex items-center gap-2.5 text-sm cursor-pointer">
              <input
                type="checkbox"
                checked={activeEditDay.isRestDay}
                onChange={(e) =>
                  updateWorkoutDay(activeEditDay.day, (prev) => ({
                    ...prev,
                    isRestDay: e.target.checked,
                    title: e.target.checked
                      ? 'Rest & Recovery'
                      : prev.title === 'Rest & Recovery'
                        ? 'Custom Home Session'
                        : prev.title,
                  }))
                }
                className="w-4 h-4 accent-lime-400"
              />
              <span>Set as Rest &amp; Recovery Day</span>
            </label>

            {!activeEditDay.isRestDay && (
              <>
                <div className="space-y-2 max-h-48 overflow-y-auto">
                  {activeEditDay.exercises.map((pe) => {
                    const ex = EXERCISES.find(
                      (item) => item.id === pe.exerciseId
                    )
                    if (!ex) return null
                    return (
                      <div
                        key={ex.id}
                        className="flex items-center justify-between p-2.5 rounded-xl bg-white/5 border border-[var(--ff-border)] text-xs"
                      >
                        <span>
                          <strong>{ex.name}</strong> ({ex.bodyPart})
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            updateWorkoutDay(activeEditDay.day, (prev) => ({
                              ...prev,
                              exercises: prev.exercises.filter(
                                (item) => item.exerciseId !== ex.id
                              ),
                            }))
                          }
                          className="p-1 text-rose-400 hover:bg-rose-400/10 rounded cursor-pointer"
                          aria-label={`Remove ${ex.name}`}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )
                  })}
                </div>

                <div className="flex gap-2">
                  <select
                    value={exerciseToAdd}
                    onChange={(e) => setExerciseToAdd(e.target.value)}
                    className="flex-1 px-3 py-2 rounded-xl bg-black/40 border border-[var(--ff-border)] text-xs"
                  >
                    {EXERCISES.map((ex) => (
                      <option key={ex.id} value={ex.id}>
                        {ex.name} ({ex.bodyPart})
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={() => {
                      updateWorkoutDay(activeEditDay.day, (prev) => {
                        if (
                          prev.exercises.some(
                            (item) => item.exerciseId === exerciseToAdd
                          )
                        ) {
                          return prev
                        }
                        const exObj = EXERCISES.find(
                          (item) => item.id === exerciseToAdd
                        )
                        return {
                          ...prev,
                          exercises: [
                            ...prev.exercises,
                            { exerciseId: exerciseToAdd, completed: false },
                          ],
                          durationMinutes:
                            prev.durationMinutes +
                            (exObj?.estimatedMinutes ?? 6),
                        }
                      })
                    }}
                    className="px-3.5 py-2 rounded-xl bg-lime-400 text-black text-xs font-semibold flex items-center gap-1 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add</span>
                  </button>
                </div>
              </>
            )}

            <div className="flex justify-end pt-2">
              <button
                type="button"
                onClick={() => setEditingDay(null)}
                className="px-4 py-2 rounded-xl bg-lime-400 text-black text-xs font-semibold cursor-pointer"
              >
                Done
              </button>
            </div>
          </GlassCard>
        </div>
      )}
    </div>
  )
}
