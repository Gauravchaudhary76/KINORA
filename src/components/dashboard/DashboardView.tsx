import { motion, useReducedMotion } from 'framer-motion'
import {
  Activity,
  ArrowRight,
  CalendarCheck2,
  Camera,
  CheckCircle2,
  Clock,
  Dumbbell,
  Flame,
  Footprints,
  Sparkles,
  Swords,
  Target,
  Utensils,
  Zap,
} from 'lucide-react'
import { Suspense, lazy } from 'react'
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { EXERCISES } from '../../data/exercises'
import { useApp } from '../../context/AppContext'
import { useNutrition } from '../../context/NutritionContext'
import { useRun } from '../../context/RunContext'
import type { NavSection } from '../../types/fitness'
import { sumNutrients } from '../../utils/nutritionInsights'
import { getWeeklyCompletionPercentage } from '../../utils/planner'
import {
  computeCurrentStreak,
  getGreeting,
  getMotivationalMessage,
  getTodayDateKey,
  getTodayDayOfWeek,
  getTodayProgressSummary,
  getWeeklyActivitySeries,
  shiftDateKey,
} from '../../utils/stats'
import { AnimatedNumber } from '../common/AnimatedNumber'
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
  const prefersReduced = useReducedMotion()
  const { state, toggleWorkoutDayComplete, togglePlannedExerciseComplete } =
    useApp()
  const { data: runData } = useRun()
  const { data: nutritionData } = useNutrition()
  const { profile, weeklyPlan, logs } = state

  const today = new Date()
  const todayKey = getTodayDateKey(today)
  const todayFoodEntries = nutritionData.entries.filter(
    (e) => e.dateKey === todayKey
  )
  const todayNutrition = sumNutrients(todayFoodEntries)
  const last7Keys = new Set(
    Array.from({ length: 7 }, (_, i) => shiftDateKey(today, -i))
  )
  const nutritionDaysThisWeek = new Set(
    nutritionData.entries
      .filter((e) => last7Keys.has(e.dateKey))
      .map((e) => e.dateKey)
  ).size
  const workoutDaysThisWeek = new Set(
    logs.filter((l) => last7Keys.has(l.dateKey)).map((l) => l.dateKey)
  ).size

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

  const containerMotion = {
    hidden: { opacity: prefersReduced ? 1 : 0 },
    visible: {
      opacity: 1,
      transition: { staggerChildren: prefersReduced ? 0 : 0.05 },
    },
  }

  return (
    <motion.div
      variants={containerMotion}
      initial="hidden"
      animate="visible"
      className="space-y-6 pb-20 lg:pb-4"
    >
      {/* 1. HERO WORKOUT SHOWCASE (Asymmetric 12-Col Composition) */}
      <GlassCard
        variant="hero"
        className="relative overflow-hidden p-6 sm:p-8"
      >
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-center">
          <div className="xl:col-span-7 space-y-5">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-lime-400/15 border border-lime-400/30 text-lime-400 text-[11px] font-bold uppercase tracking-[0.14em]">
                <Sparkles className="w-3.5 h-3.5" />
                {todayName} • {profile.fitnessGoal}
              </span>
              {todaySummary.percentage >= 100 && (
                <motion.span
                  initial={prefersReduced ? false : { scale: 0.85, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-400/20 border border-emerald-400/35 text-emerald-300 text-[11px] font-bold uppercase tracking-wider"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Daily Target Reached
                </motion.span>
              )}
            </div>

            <div>
              <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight leading-[1.06]">
                {greeting},{' '}
                <span className="text-lime-400">{profile.name}</span>
              </h1>
              <p className="text-sm sm:text-base text-[var(--ff-muted)] mt-2.5 max-w-xl leading-relaxed">
                {motivation}
              </p>
            </div>

            {/* Dynamic Focus Pill */}
            <div className="inline-flex flex-wrap items-center gap-3 px-4 py-2.5 rounded-2xl bg-black/25 border border-[var(--ff-border)] text-xs">
              <span className="text-[var(--ff-muted)] uppercase tracking-wider font-semibold">
                Today&apos;s Focus:
              </span>
              <span className="font-bold text-sm">
                {todayPlan?.title ?? 'Home Bodyweight Flow'}
              </span>
              {todayPlan && !todayPlan.isRestDay && (
                <span className="kin-num text-lime-400 font-bold">
                  • {todayPlan.durationMinutes} min
                </span>
              )}
            </div>

            {/* Prominent Start Workout + Primary Module CTAs */}
            <div className="flex flex-wrap items-center gap-2.5 pt-1">
              <motion.button
                type="button"
                whileTap={prefersReduced ? undefined : { scale: 0.97 }}
                onClick={() => onNavigate('planner')}
                className="px-5 py-3 rounded-xl bg-lime-400 text-black font-extrabold text-sm hover:bg-lime-300 transition flex items-center gap-2 cursor-pointer"
              >
                <CalendarCheck2 className="w-4 h-4" />
                <span>Start Workout</span>
              </motion.button>
              <button
                type="button"
                onClick={() => onNavigate('run')}
                className="px-4 py-3 rounded-xl border border-[var(--ff-border-strong)] bg-white/5 hover:bg-white/10 font-semibold text-sm transition flex items-center gap-2 cursor-pointer"
              >
                <Footprints className="w-4 h-4 text-lime-400" />
                <span>KINORA Run</span>
              </button>
              <button
                type="button"
                onClick={() => onNavigate('fuelscan')}
                className="px-4 py-3 rounded-xl border border-[var(--ff-border-strong)] bg-white/5 hover:bg-white/10 font-semibold text-sm transition flex items-center gap-2 cursor-pointer"
              >
                <Utensils className="w-4 h-4 text-emerald-400" />
                <span>FuelScan</span>
              </button>
              <button
                type="button"
                onClick={() => onNavigate('library')}
                className="px-4 py-3 rounded-xl border border-[var(--ff-border)] hover:border-lime-400/40 text-sm font-medium transition flex items-center gap-2 cursor-pointer"
              >
                <Dumbbell className="w-4 h-4 text-lime-400" />
                <span>Explore Exercises</span>
              </button>
            </div>
          </div>

          {/* Right Hero: Progress Ring + 3D Kinetic Visual */}
          <div className="xl:col-span-5 grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-2 gap-3.5 items-stretch">
            <div className="rounded-2xl bg-black/25 border border-[var(--ff-border)] p-4 flex flex-col items-center justify-center text-center gap-2">
              <ProgressRing
                percentage={todaySummary.percentage}
                size={112}
                strokeWidth={9}
                sublabel="Today"
              />
              <div className="text-xs font-bold mt-1">
                <span className="kin-num text-lime-400">
                  {todaySummary.completedCount}
                </span>{' '}
                / {todaySummary.plannedTotal} Exercises
              </div>
              <div className="text-[11px] text-[var(--ff-muted)]">
                Weekly Plan: <strong className="kin-num">{weeklyPct}%</strong>
              </div>
            </div>

            <div className="flex flex-col justify-between gap-2">
              <Suspense
                fallback={
                  <div className="w-full h-44 rounded-2xl bg-black/30 border border-[var(--ff-border)] animate-pulse" />
                }
              >
                <FitnessScene3D progressPct={weeklyPct} />
              </Suspense>
            </div>
          </div>
        </div>
      </GlassCard>

      {/* 2. TODAY'S FITNESS STATISTICS (Bold Tabular Metrics) */}
      <div className="grid grid-cols-2 xl:grid-cols-4 gap-4">
        <GlassCard variant="compact" className="flex items-center justify-between gap-3">
          <div>
            <div className="text-[10px] font-bold uppercase tracking-[0.16em] text-[var(--ff-muted)]">
              Current Streak
            </div>
            <div className="text-3xl font-extrabold mt-1 flex items-baseline gap-1.5">
              <AnimatedNumber value={streak} />
              <span className="text-xs font-semibold text-[var(--ff-muted)]">
                {streak === 1 ? 'day' : 'days'}
              </span>
            </div>
            <div className="text-[11px] text-[var(--ff-muted)] mt-0.5">
              Best: {Math.max(streak, state.records.longestStreak)}d
            </div>
          </div>
          <div className="w-11 h-11 rounded-xl bg-lime-400/12 border border-lime-400/25 flex items-center justify-center text-lime-400">
            <Flame className="w-5 h-5" />
          </div>
        </GlassCard>

        <GlassCard variant="compact" className="flex items-center justify-between gap-3">
          <div>
            <div className="text-[10px] font-bold uppercase tracking-[0.16em] text-[var(--ff-muted)]">
              Total Workout Time
            </div>
            <div className="text-3xl font-extrabold mt-1 flex items-baseline gap-1.5">
              <AnimatedNumber value={totalMinutesAllTime} />
              <span className="text-xs font-semibold text-[var(--ff-muted)]">
                min
              </span>
            </div>
            <div className="text-[11px] text-[var(--ff-muted)] mt-0.5">
              {todaySummary.minutes}m today
            </div>
          </div>
          <div className="w-11 h-11 rounded-xl bg-emerald-400/12 border border-emerald-400/25 flex items-center justify-center text-emerald-400">
            <Clock className="w-5 h-5" />
          </div>
        </GlassCard>

        <GlassCard variant="compact" className="flex items-center justify-between gap-3">
          <div>
            <div className="text-[10px] font-bold uppercase tracking-[0.16em] text-[var(--ff-muted)]">
              Est. Calories Burned
            </div>
            <div className="text-3xl font-extrabold mt-1 flex items-baseline gap-1.5">
              <AnimatedNumber value={totalCaloriesAllTime} />
              <span className="text-xs font-semibold text-[var(--ff-muted)]">
                kcal
              </span>
            </div>
            <div className="text-[11px] text-[var(--ff-muted)] mt-0.5">
              {todaySummary.calories} kcal today
            </div>
          </div>
          <div className="w-11 h-11 rounded-xl bg-amber-400/12 border border-amber-400/25 flex items-center justify-center text-amber-400">
            <Zap className="w-5 h-5" />
          </div>
        </GlassCard>

        <GlassCard variant="compact" className="flex items-center justify-between gap-3">
          <div>
            <div className="text-[10px] font-bold uppercase tracking-[0.16em] text-[var(--ff-muted)]">
              Nutrition Intake
            </div>
            <div className="text-3xl font-extrabold mt-1 text-emerald-300 flex items-baseline gap-1.5">
              <AnimatedNumber value={todayNutrition.caloriesKcal ?? 0} />
              <span className="text-xs font-semibold text-[var(--ff-muted)]">
                kcal
              </span>
            </div>
            <div className="text-[11px] text-[var(--ff-muted)] mt-0.5">
              {todayNutrition.proteinG ?? 0}g protein • Diet {nutritionDaysThisWeek}/7d
            </div>
          </div>
          <div className="w-11 h-11 rounded-xl bg-cyan-400/12 border border-cyan-400/25 flex items-center justify-center text-cyan-400">
            <Utensils className="w-5 h-5" />
          </div>
        </GlassCard>
      </div>

      {/* 3. ASYMMETRIC BENTO GRID */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        {/* Left 7 Cols: Daily Recommendation + Weekly Activity Chart */}
        <div className="xl:col-span-7 space-y-6">
          <GlassCard className="flex flex-col justify-between">
            <div>
              <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                <div>
                  <div className="text-[11px] font-bold uppercase tracking-[0.16em] text-lime-400">
                    Daily Workout Recommendation
                  </div>
                  <h2 className="text-xl font-bold mt-0.5">
                    {todayName}: {todayPlan?.title ?? 'Home Bodyweight Flow'}
                  </h2>
                </div>

                {todayPlan && !todayPlan.isRestDay && (
                  <motion.button
                    type="button"
                    whileTap={prefersReduced ? undefined : { scale: 0.96 }}
                    onClick={() => toggleWorkoutDayComplete(todayPlan.day)}
                    className={`px-3.5 py-2 rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer ${
                      todayPlan.completed
                        ? 'bg-lime-400 text-black'
                        : 'bg-white/5 hover:bg-lime-400/15 border border-lime-400/30 text-lime-300'
                    }`}
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    <span>
                      {todayPlan.completed
                        ? 'Workout Completed'
                        : 'Complete Today’s Workout'}
                    </span>
                  </motion.button>
                )}
              </div>

              {todayPlan?.isRestDay ? (
                <div className="rounded-xl border border-[var(--ff-border)] bg-black/20 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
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
                <div className="space-y-2">
                  {todayPlan?.exercises.map((pe, idx) => {
                    const ex = EXERCISES.find((e) => e.id === pe.exerciseId)
                    if (!ex) return null
                    return (
                      <div
                        key={ex.id}
                        className={`flex items-center justify-between gap-3 p-3 rounded-xl border transition ${
                          pe.completed
                            ? 'bg-lime-400/10 border-lime-400/30'
                            : 'bg-black/20 border-[var(--ff-border)] hover:border-white/20'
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
                            className={`w-6 h-6 rounded-lg border text-[11px] font-bold flex items-center justify-center shrink-0 ${
                              pe.completed
                                ? 'bg-lime-400 border-lime-400 text-black'
                                : 'border-white/20 text-[var(--ff-muted)]'
                            }`}
                          >
                            {pe.completed ? (
                              <CheckCircle2 className="w-3.5 h-3.5" />
                            ) : (
                              idx + 1
                            )}
                          </div>
                          <div>
                            <div
                              className={`text-sm font-bold ${
                                pe.completed ? 'line-through opacity-70' : ''
                              }`}
                            >
                              {ex.name}
                            </div>
                            <div className="text-xs text-[var(--ff-muted)]">
                              {ex.bodyPart} • {pe.customSetsReps ?? ex.setsReps}{' '}
                              • {ex.estimatedMinutes} min
                            </div>
                          </div>
                        </button>

                        <span className="text-[11px] px-2.5 py-1 rounded-lg bg-white/5 border border-[var(--ff-border)] text-[var(--ff-muted)] shrink-0">
                          {ex.difficulty}
                        </span>
                      </div>
                    )
                  })}
                </div>
              )}
            </div>

            <div className="mt-4 pt-4 border-t border-[var(--ff-border)] flex flex-wrap items-center justify-between gap-3 text-xs text-[var(--ff-muted)]">
              <span>
                Weekly Plan Completion:{' '}
                <strong className="kin-num text-lime-400">{weeklyPct}%</strong>
              </span>
              <button
                type="button"
                onClick={() => onNavigate('planner')}
                className="inline-flex items-center gap-1 text-lime-400 hover:underline font-semibold cursor-pointer"
              >
                <span>Weekly Plan</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </GlassCard>

          {/* Weekly Activity Area Visualization */}
          <GlassCard className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-[11px] font-bold uppercase tracking-[0.16em] text-lime-400">
                  Weekly Activity Overview
                </div>
                <h2 className="text-lg font-bold mt-0.5">
                  7-Day Active Minutes Volume
                </h2>
              </div>
              <Activity className="w-5 h-5 text-lime-400" />
            </div>

            <div className="h-48 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={weeklySeries}>
                  <defs>
                    <linearGradient id="kinoraVolGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#b8f135" stopOpacity={0.35} />
                      <stop offset="95%" stopColor="#b8f135" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid
                    strokeDasharray="3 3"
                    stroke="rgba(255,255,255,0.06)"
                  />
                  <XAxis dataKey="label" stroke="#939cad" fontSize={11} />
                  <YAxis stroke="#939cad" fontSize={11} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#0d1117',
                      border: '1px solid rgba(184, 241, 53, 0.3)',
                      borderRadius: '12px',
                      fontSize: '12px',
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="minutes"
                    stroke="#b8f135"
                    strokeWidth={2.5}
                    fill="url(#kinoraVolGrad)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </GlassCard>
        </div>

        {/* Right 5 Cols: Daily Goals, Combined Running & Nutrition, Quick Access */}
        <div className="xl:col-span-5 space-y-6">
          <GlassCard className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-[11px] font-bold uppercase tracking-[0.16em] text-lime-400">
                  Daily Fitness Goals
                </div>
                <h2 className="text-xl font-bold mt-0.5">Today&apos;s Targets</h2>
              </div>
              <Target className="w-5 h-5 text-lime-400" />
            </div>

            <div className="space-y-3.5">
              <div>
                <div className="flex justify-between text-xs font-semibold mb-1.5">
                  <span>Active Minutes</span>
                  <span className="kin-num">
                    {todaySummary.minutes} / {profile.dailyGoals.targetMinutes}{' '}
                    min
                  </span>
                </div>
                <div className="h-2 rounded-full bg-white/10 overflow-hidden">
                  <motion.div
                    className="h-full bg-lime-400 rounded-full"
                    initial={prefersReduced ? false : { width: 0 }}
                    animate={{ width: `${minutesGoalPct}%` }}
                    transition={{ duration: 0.6 }}
                  />
                </div>
              </div>

              <div>
                <div className="flex justify-between text-xs font-semibold mb-1.5">
                  <span>Est. Calories Burned</span>
                  <span className="kin-num">
                    {todaySummary.calories} /{' '}
                    {profile.dailyGoals.targetCalories} kcal
                  </span>
                </div>
                <div className="h-2 rounded-full bg-white/10 overflow-hidden">
                  <motion.div
                    className="h-full bg-emerald-400 rounded-full"
                    initial={prefersReduced ? false : { width: 0 }}
                    animate={{ width: `${caloriesGoalPct}%` }}
                    transition={{ duration: 0.6 }}
                  />
                </div>
              </div>

              <div>
                <div className="flex justify-between text-xs font-semibold mb-1.5">
                  <span>Exercises Logged</span>
                  <span className="kin-num">
                    {todaySummary.completedCount} /{' '}
                    {profile.dailyGoals.targetExercises}
                  </span>
                </div>
                <div className="h-2 rounded-full bg-white/10 overflow-hidden">
                  <motion.div
                    className="h-full bg-cyan-400 rounded-full"
                    initial={prefersReduced ? false : { width: 0 }}
                    animate={{ width: `${exercisesGoalPct}%` }}
                    transition={{ duration: 0.6 }}
                  />
                </div>
              </div>
            </div>

            {/* Combined Fitness & FuelScan Split */}
            <div className="p-3.5 rounded-xl bg-black/20 border border-[var(--ff-border)] space-y-2.5 text-xs">
              <div className="text-[10px] uppercase tracking-[0.16em] text-lime-400 font-bold">
                Combined Fitness &amp; FuelScan Overview (Estimates)
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <div className="text-[var(--ff-muted)]">
                    Strength &amp; Calisthenics
                  </div>
                  <div className="kin-num font-bold text-sm mt-0.5">
                    {strengthLogs.length} sets • {strengthMinutes} min
                  </div>
                </div>
                <div>
                  <div className="text-[var(--ff-muted)]">KINORA Run</div>
                  <div className="kin-num font-bold text-sm text-lime-400 mt-0.5">
                    {runDistanceKm.toFixed(2)} km • {runMinutes} min
                  </div>
                </div>
                <div>
                  <div className="text-[var(--ff-muted)]">
                    Food Consumed Today
                  </div>
                  <div className="kin-num font-bold text-sm text-emerald-300 mt-0.5">
                    {todayNutrition.caloriesKcal ?? 0} kcal •{' '}
                    {todayNutrition.proteinG ?? 0}g P
                  </div>
                </div>
                <div>
                  <div className="text-[var(--ff-muted)]">
                    Weekly Consistency
                  </div>
                  <div className="kin-num font-bold text-sm mt-0.5">
                    Train {workoutDaysThisWeek}/7d • Diet {nutritionDaysThisWeek}/7d
                  </div>
                </div>
              </div>
            </div>
          </GlassCard>

          {/* Quick-Access Feature Cards */}
          <div className="grid grid-cols-3 gap-3">
            <GlassCard
              variant="compact"
              interactive
              onClick={() => onNavigate('coach')}
              className="flex flex-col justify-between gap-2 border-l-2 border-l-lime-400"
            >
              <Camera className="w-4 h-4 text-lime-400" />
              <div className="text-xs font-bold leading-snug">
                AI Form Coach
              </div>
            </GlassCard>
            <GlassCard
              variant="compact"
              interactive
              onClick={() => onNavigate('academy')}
              className="flex flex-col justify-between gap-2 border-l-2 border-l-cyan-400"
            >
              <Swords className="w-4 h-4 text-cyan-400" />
              <div className="text-xs font-bold leading-snug">
                Calisthenics
              </div>
            </GlassCard>
            <GlassCard
              variant="compact"
              interactive
              onClick={() => onNavigate('achievements')}
              className="flex flex-col justify-between gap-2 border-l-2 border-l-amber-400"
            >
              <Flame className="w-4 h-4 text-amber-400" />
              <div className="text-xs font-bold leading-snug">
                Progress
              </div>
            </GlassCard>
          </div>

          {/* Recently Completed Feed */}
          <GlassCard className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold">
                Recently Completed Exercises
              </h2>
              <button
                type="button"
                onClick={() => onNavigate('library')}
                className="text-xs text-lime-400 hover:underline font-semibold cursor-pointer"
              >
                + Log Exercise
              </button>
            </div>

            {logs.length === 0 ? (
              <div className="rounded-xl border border-dashed border-[var(--ff-border)] p-5 text-center">
                <p className="text-sm font-semibold">No exercises logged yet.</p>
                <p className="text-xs text-[var(--ff-muted)] mt-1">
                  Complete an exercise from today&apos;s plan or the Exercise
                  Library to build your streak.
                </p>
              </div>
            ) : (
              <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                {logs.slice(0, 5).map((log) => (
                  <div
                    key={log.id}
                    className="flex items-center justify-between p-2.5 rounded-xl bg-black/20 border border-[var(--ff-border)]"
                  >
                    <div className="min-w-0 pr-2">
                      <div className="text-xs font-bold truncate">
                        {log.exerciseName}
                      </div>
                      <div className="text-[11px] text-[var(--ff-muted)]">
                        {log.bodyPart} •{' '}
                        {log.repsOrHold ?? `${log.durationMinutes} min`}
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <div className="kin-num text-xs font-bold text-lime-400">
                        +{log.caloriesBurned} kcal
                      </div>
                      <div className="text-[10px] text-[var(--ff-muted)]">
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
    </motion.div>
  )
}
