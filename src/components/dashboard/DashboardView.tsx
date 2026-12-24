import { motion } from 'framer-motion'
import {
  Activity,
  ArrowRight,
  CalendarCheck2,
  CheckCircle2,
  Clock,
  Dumbbell,
  Flame,
  Footprints,
  Sparkles,
  Target,
  Zap,
} from 'lucide-react'
import { Suspense, lazy, useState } from 'react'
import { EXERCISES } from '../../data/exercises'
import { useApp } from '../../context/AppContext'
import { useRun } from '../../context/RunContext'
import type { NavSection } from '../../types/fitness'
import { getWeeklyCompletionPercentage } from '../../utils/planner'
import {
  computeCurrentStreak,
  getGreeting,
  getMotivationalMessage,
  getTodayDayOfWeek,
  getTodayProgressSummary,
  getWeeklyActivitySeries,
} from '../../utils/stats'
import { GlassCard } from '../common/GlassCard'
import { ProgressRing } from '../common/ProgressRing'

const FitnessScene3D = lazy(() =>
  import('../common/FitnessScene3D').then((m) => ({
    default: m.FitnessScene3D,
  }))
)

interface DashboardViewProps {
  onNavigate: (section: NavSection) => void
}

export function DashboardView({ onNavigate }: DashboardViewProps) {
  const { state, toggleWorkoutDayComplete, togglePlannedExerciseComplete } =
    useApp()
  const { data: runData } = useRun()
  const { profile, weeklyPlan, logs } = state
  const [hoveredBar, setHoveredBar] = useState<string | null>(null)

  const strengthLogs = logs.filter((l) => l.source !== 'run')
  const strengthMinutes = strengthLogs.reduce(
    (sum, l) => sum + l.durationMinutes,
    0
  )
  const runDistanceKm = runData.activities.reduce(
    (sum, a) => sum + a.distanceKm,
    0
  )
  const runMinutes = Math.round(
    runData.activities.reduce((sum, a) => sum + a.movingSeconds, 0) / 60
  )

  const todayName = getTodayDayOfWeek()
  const todayPlan = weeklyPlan.find((d) => d.day === todayName)
  const todaySummary = getTodayProgressSummary(
    logs,
    todayPlan,
    profile.dailyGoals.targetExercises
  )
  const weeklyPct = getWeeklyCompletionPercentage(weeklyPlan)
  const streak = computeCurrentStreak(logs)
  const weeklySeries = getWeeklyActivitySeries(logs)
  const maxBarMinutes = Math.max(
    30,
    ...weeklySeries.map((pt) => pt.minutes)
  )

  const totalMinutesAllTime = logs.reduce(
    (sum, l) => sum + l.durationMinutes,
    0
  )
  const totalCaloriesAllTime = logs.reduce(
    (sum, l) => sum + l.caloriesBurned,
    0
  )

  const greeting = getGreeting()
  const motivation = getMotivationalMessage(
    streak,
    todaySummary.percentage,
    profile.fitnessGoal
  )

  const minutesGoalPct = Math.min(
    100,
    Math.round(
      (todaySummary.minutes / Math.max(1, profile.dailyGoals.targetMinutes)) * 100
    )
  )
  const caloriesGoalPct = Math.min(
    100,
    Math.round(
      (todaySummary.calories / Math.max(1, profile.dailyGoals.targetCalories)) *
        100
    )
  )
  const exercisesGoalPct = Math.min(
    100,
    Math.round(
      (todaySummary.completedCount /
        Math.max(1, profile.dailyGoals.targetExercises)) *
        100
    )
  )

  return (
    <div className="space-y-6">
      {/* Greeting & Motivational Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-lime-400/10 border border-lime-400/25 text-lime-400 text-xs font-semibold mb-3">
            <Sparkles className="w-3.5 h-3.5" />
            <span>
              {todayName} • {profile.fitnessGoal}
            </span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-bold tracking-tight">
            {greeting}, <span className="text-lime-400">{profile.name}</span>
          </h1>
          <p className="text-sm sm:text-base text-[var(--ff-muted)] mt-1.5 max-w-2xl">
            {motivation}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => onNavigate('run')}
            className="px-4 py-2.5 rounded-xl bg-lime-400 text-black font-semibold text-sm hover:bg-lime-300 transition flex items-center gap-2 cursor-pointer shadow-[0_0_20px_rgba(163,230,53,0.3)]"
          >
            <Footprints className="w-4 h-4" />
            <span>FitForm Run</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigate('library')}
            className="px-4 py-2.5 rounded-xl border border-[var(--ff-border)] bg-white/5 hover:bg-white/10 text-sm font-medium transition flex items-center gap-2 cursor-pointer"
          >
            <Dumbbell className="w-4 h-4 text-lime-400" />
            <span>Explore Exercises</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigate('planner')}
            className="px-4 py-2.5 rounded-xl border border-[var(--ff-border)] bg-white/5 hover:bg-white/10 text-sm font-medium transition flex items-center gap-2 cursor-pointer"
          >
            <CalendarCheck2 className="w-4 h-4 text-lime-400" />
            <span>Weekly Plan</span>
          </button>
        </div>
      </div>

      {/* Top KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <GlassCard glow className="flex items-center justify-between gap-4">
          <div>
            <div className="text-xs uppercase tracking-wider text-[var(--ff-muted)]">
              Today&apos;s Progress
            </div>
            <div className="text-2xl font-bold mt-1">
              {todaySummary.completedCount} / {todaySummary.plannedTotal}
            </div>
            <div className="text-xs text-[var(--ff-muted)] mt-1">
              exercises completed today
            </div>
          </div>
          <ProgressRing
            percentage={todaySummary.percentage}
            size={84}
            strokeWidth={8}
          />
        </GlassCard>

        <GlassCard className="flex items-center justify-between gap-4">
          <div>
            <div className="text-xs uppercase tracking-wider text-[var(--ff-muted)]">
              Current Streak
            </div>
            <div className="text-2xl font-bold mt-1 flex items-center gap-2">
              <span>{streak}</span>
              <span className="text-sm font-medium text-[var(--ff-muted)]">
                {streak === 1 ? 'day' : 'days'}
              </span>
            </div>
            <div className="text-xs text-[var(--ff-muted)] mt-1">
              Best streak: {Math.max(streak, state.records.longestStreak)} days
            </div>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-lime-400/15 border border-lime-400/30 flex items-center justify-center text-lime-400">
            <Flame className="w-6 h-6" />
          </div>
        </GlassCard>

        <GlassCard className="flex items-center justify-between gap-4">
          <div>
            <div className="text-xs uppercase tracking-wider text-[var(--ff-muted)]">
              Total Workout Time
            </div>
            <div className="text-2xl font-bold mt-1">
              {totalMinutesAllTime}{' '}
              <span className="text-sm font-medium text-[var(--ff-muted)]">
                min
              </span>
            </div>
            <div className="text-xs text-[var(--ff-muted)] mt-1">
              {todaySummary.minutes} min logged today
            </div>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-emerald-400/15 border border-emerald-400/30 flex items-center justify-center text-emerald-400">
            <Clock className="w-6 h-6" />
          </div>
        </GlassCard>

        <GlassCard className="flex items-center justify-between gap-4">
          <div>
            <div className="text-xs uppercase tracking-wider text-[var(--ff-muted)]">
              Est. Calories Burned
            </div>
            <div className="text-2xl font-bold mt-1">
              {totalCaloriesAllTime}{' '}
              <span className="text-sm font-medium text-[var(--ff-muted)]">
                kcal
              </span>
            </div>
            <div className="text-xs text-[var(--ff-muted)] mt-1">
              {todaySummary.calories} kcal burned today
            </div>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-amber-400/15 border border-amber-400/30 flex items-center justify-center text-amber-400">
            <Zap className="w-6 h-6" />
          </div>
        </GlassCard>
      </div>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        {/* Daily Workout Recommendation */}
        <GlassCard className="xl:col-span-2 flex flex-col justify-between">
          <div>
            <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
              <div>
                <div className="text-xs font-semibold uppercase tracking-wider text-lime-400">
                  Daily Workout Recommendation
                </div>
                <h2 className="text-xl font-bold mt-0.5">
                  {todayName}: {todayPlan?.title ?? 'Home Bodyweight Flow'}
                </h2>
              </div>

              {todayPlan && !todayPlan.isRestDay && (
                <button
                  type="button"
                  onClick={() => toggleWorkoutDayComplete(todayPlan.day)}
                  className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition flex items-center gap-1.5 cursor-pointer ${
                    todayPlan.completed
                      ? 'bg-lime-400 text-black'
                      : 'bg-white/10 hover:bg-lime-400/20 border border-lime-400/30 text-lime-300'
                  }`}
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>
                    {todayPlan.completed
                      ? 'Workout Completed'
                      : 'Complete Today’s Workout'}
                  </span>
                </button>
              )}
            </div>

            {todayPlan?.isRestDay ? (
              <div className="rounded-xl border border-[var(--ff-border)] bg-white/5 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <div className="font-semibold text-base">
                    Scheduled Rest &amp; Recovery Day
                  </div>
                  <p className="text-sm text-[var(--ff-muted)] mt-1">
                    {todayPlan.notes ??
                      'Focus on mobility, hydration, and light walking—or pick a quick stretch from the library.'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate('library')}
                  className="px-4 py-2 rounded-xl bg-white/10 hover:bg-white/15 text-sm font-medium shrink-0 cursor-pointer"
                >
                  Optional Mobility
                </button>
              </div>
            ) : (
              <div className="space-y-2.5">
                {todayPlan?.exercises.map((pe) => {
                  const ex = EXERCISES.find((e) => e.id === pe.exerciseId)
                  if (!ex) return null
                  return (
                    <div
                      key={ex.id}
                      className={`flex items-center justify-between gap-3 p-3 rounded-xl border transition ${
                        pe.completed
                          ? 'bg-lime-400/10 border-lime-400/30'
                          : 'bg-white/5 border-[var(--ff-border)] hover:border-white/20'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() =>
                          togglePlannedExerciseComplete(todayPlan.day, ex.id)
                        }
                        className="flex items-center gap-3 text-left flex-1 cursor-pointer"
                      >
                        <div
                          className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 ${
                            pe.completed
                              ? 'bg-lime-400 border-lime-400 text-black'
                              : 'border-white/30'
                          }`}
                        >
                          {pe.completed && <CheckCircle2 className="w-3.5 h-3.5" />}
                        </div>
                        <div>
                          <div
                            className={`text-sm font-semibold ${
                              pe.completed ? 'line-through opacity-75' : ''
                            }`}
                          >
                            {ex.name}
                          </div>
                          <div className="text-xs text-[var(--ff-muted)]">
                            {ex.bodyPart} • {pe.customSetsReps ?? ex.setsReps} •{' '}
                            {ex.estimatedMinutes} min
                          </div>
                        </div>
                      </button>

                      <span className="text-[11px] px-2.5 py-1 rounded-lg bg-white/5 border border-white/10 text-[var(--ff-muted)] shrink-0">
                        {ex.difficulty}
                      </span>
                    </div>
                  )
                })}
              </div>
            )}
          </div>

          <div className="mt-5 pt-4 border-t border-[var(--ff-border)] flex flex-wrap items-center justify-between gap-3 text-xs text-[var(--ff-muted)]">
            <span>
              Weekly Plan Completion:{' '}
              <strong className="text-lime-400">{weeklyPct}%</strong>
            </span>
            <button
              type="button"
              onClick={() => onNavigate('planner')}
              className="inline-flex items-center gap-1 text-lime-400 hover:underline font-medium cursor-pointer"
            >
              <span>Customize schedule</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </GlassCard>

        {/* Daily Fitness Goals */}
        <GlassCard className="flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <div>
                <div className="text-xs font-semibold uppercase tracking-wider text-lime-400">
                  Daily Fitness Goals
                </div>
                <h2 className="text-xl font-bold mt-0.5">Today&apos;s Targets</h2>
              </div>
              <Target className="w-5 h-5 text-lime-400" />
            </div>

            <div className="space-y-4">
              <div>
                <div className="flex justify-between text-sm mb-1.5">
                  <span>Active Minutes</span>
                  <span className="font-semibold">
                    {todaySummary.minutes} / {profile.dailyGoals.targetMinutes}{' '}
                    min
                  </span>
                </div>
                <div className="h-2.5 rounded-full bg-white/10 overflow-hidden">
                  <motion.div
                    className="h-full bg-lime-400 rounded-full"
                    initial={{ width: 0 }}
                    animate={{ width: `${minutesGoalPct}%` }}
                    transition={{ duration: 0.6 }}
                  />
                </div>
              </div>

              <div>
                <div className="flex justify-between text-sm mb-1.5">
                  <span>Calories Burned</span>
                  <span className="font-semibold">
                    {todaySummary.calories} /{' '}
                    {profile.dailyGoals.targetCalories} kcal
                  </span>
                </div>
                <div className="h-2.5 rounded-full bg-white/10 overflow-hidden">
                  <motion.div
                    className="h-full bg-emerald-400 rounded-full"
                    initial={{ width: 0 }}
                    animate={{ width: `${caloriesGoalPct}%` }}
                    transition={{ duration: 0.6 }}
                  />
                </div>
              </div>

              <div>
                <div className="flex justify-between text-sm mb-1.5">
                  <span>Exercises Logged</span>
                  <span className="font-semibold">
                    {todaySummary.completedCount} /{' '}
                    {profile.dailyGoals.targetExercises}
                  </span>
                </div>
                <div className="h-2.5 rounded-full bg-white/10 overflow-hidden">
                  <motion.div
                    className="h-full bg-cyan-400 rounded-full"
                    initial={{ width: 0 }}
                    animate={{ width: `${exercisesGoalPct}%` }}
                    transition={{ duration: 0.6 }}
                  />
                </div>
              </div>
            </div>
          </div>

          <div className="mt-6 space-y-3">
            <Suspense
              fallback={
                <div className="w-full h-44 rounded-2xl bg-black/30 border border-lime-400/20 animate-pulse" />
              }
            >
              <FitnessScene3D progressPct={weeklyPct} />
            </Suspense>
            <div className="p-3.5 rounded-xl bg-white/5 border border-[var(--ff-border)] grid grid-cols-2 gap-3 text-xs">
              <div>
                <div className="text-[var(--ff-muted)]">Strength &amp; Calisthenics</div>
                <div className="font-bold text-sm mt-0.5">
                  {strengthLogs.length} sets • {strengthMinutes} min
                </div>
              </div>
              <div>
                <div className="text-[var(--ff-muted)]">FitForm Run</div>
                <div className="font-bold text-sm text-lime-400 mt-0.5">
                  {runDistanceKm.toFixed(2)} km • {runMinutes} min
                </div>
              </div>
            </div>
            <div className="p-3.5 rounded-xl bg-white/5 border border-[var(--ff-border)] flex items-center justify-between">
              <div>
                <div className="text-xs text-[var(--ff-muted)]">
                  Weekly Completion
                </div>
                <div className="text-lg font-bold text-lime-400">
                  {weeklyPct}% Complete
                </div>
              </div>
              <ProgressRing percentage={weeklyPct} size={58} strokeWidth={6} />
            </div>
          </div>
        </GlassCard>
      </div>

      {/* Bottom Row: Weekly Activity Chart + Recently Completed */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <GlassCard>
          <div className="flex items-center justify-between mb-4">
            <div>
              <div className="text-xs font-semibold uppercase tracking-wider text-lime-400">
                Weekly Activity Overview
              </div>
              <h2 className="text-lg font-bold mt-0.5">Last 7 Days Volume</h2>
            </div>
            <Activity className="w-5 h-5 text-lime-400" />
          </div>

          <div className="grid grid-cols-7 gap-2.5 items-end h-44 pt-4">
            {weeklySeries.map((pt) => {
              const heightPct = Math.max(
                8,
                Math.round((pt.minutes / maxBarMinutes) * 100)
              )
              const isHovered = hoveredBar === pt.dateKey
              return (
                <div
                  key={pt.dateKey}
                  onMouseEnter={() => setHoveredBar(pt.dateKey)}
                  onMouseLeave={() => setHoveredBar(null)}
                  className="flex flex-col items-center justify-end h-full relative"
                >
                  {isHovered && (
                    <div className="absolute -top-2 z-10 px-2 py-1 rounded-lg bg-black/90 border border-lime-400/40 text-[10px] whitespace-nowrap shadow-lg">
                      {pt.minutes}m • {pt.calories} kcal
                    </div>
                  )}
                  <div className="w-full flex-1 flex items-end justify-center">
                    <motion.div
                      initial={{ height: 0 }}
                      animate={{ height: `${heightPct}%` }}
                      transition={{ duration: 0.5 }}
                      className={`w-full max-w-[34px] rounded-t-lg transition-colors ${
                        pt.minutes > 0
                          ? 'bg-gradient-to-t from-lime-500/70 to-lime-300 shadow-[0_0_16px_rgba(163,230,53,0.3)]'
                          : 'bg-white/10'
                      }`}
                    />
                  </div>
                  <span className="text-[11px] text-[var(--ff-muted)] mt-2 font-medium">
                    {pt.label}
                  </span>
                </div>
              )
            })}
          </div>
        </GlassCard>

        <GlassCard>
          <div className="flex items-center justify-between mb-4">
            <div>
              <div className="text-xs font-semibold uppercase tracking-wider text-lime-400">
                Training Feed
              </div>
              <h2 className="text-lg font-bold mt-0.5">
                Recently Completed Exercises
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('library')}
              className="text-xs text-lime-400 hover:underline font-medium cursor-pointer"
            >
              + Log Exercise
            </button>
          </div>

          {logs.length === 0 ? (
            <div className="rounded-xl border border-dashed border-[var(--ff-border)] p-6 text-center">
              <p className="text-sm font-medium">No exercises logged yet.</p>
              <p className="text-xs text-[var(--ff-muted)] mt-1">
                Complete an exercise from today&apos;s plan or the Exercise
                Library to start building your streak.
              </p>
            </div>
          ) : (
            <div className="space-y-2.5 max-h-52 overflow-y-auto pr-1">
              {logs.slice(0, 6).map((log) => (
                <div
                  key={log.id}
                  className="flex items-center justify-between p-3 rounded-xl bg-white/5 border border-[var(--ff-border)]"
                >
                  <div>
                    <div className="text-sm font-semibold">
                      {log.exerciseName}
                    </div>
                    <div className="text-xs text-[var(--ff-muted)]">
                      {log.bodyPart} • {log.repsOrHold ?? `${log.durationMinutes} min`}
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-xs font-semibold text-lime-400">
                      +{log.caloriesBurned} kcal
                    </div>
                    <div className="text-[11px] text-[var(--ff-muted)]">
                      {log.dateKey}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </GlassCard>
      </div>
    </div>
  )
}
