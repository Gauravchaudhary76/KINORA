import { motion } from 'framer-motion'
import {
  Award,
  Flame,
  Footprints,
  Plus,
  Route as RouteIcon,
  Target,
  Trash2,
  TrendingUp,
} from 'lucide-react'
import { useMemo, useState } from 'react'
import { useRun } from '../../context/RunContext'
import type { RunGoalMetric, RunSubTab } from '../../types/run'
import { formatDurationClock, formatPace } from '../../utils/gpsTracking'
import { getTodayDateKey, shiftDateKey } from '../../utils/stats'
import { GlassCard } from '../common/GlassCard'
import { ProgressRing } from '../common/ProgressRing'

interface RunHomeViewProps {
  onOpenActivity: (id: string) => void
  onSwitchTab: (tab: RunSubTab) => void
}

export function RunHomeView({ onOpenActivity, onSwitchTab }: RunHomeViewProps) {
  const { data, addGoal, deleteGoal } = useRun()
  const [showGoalForm, setShowGoalForm] = useState(false)
  const [goalTitle, setGoalTitle] = useState('Run 5 KM Continuously')
  const [goalMetric, setGoalMetric] = useState<RunGoalMetric>('single_run_km')
  const [goalTarget, setGoalTarget] = useState(5)

  const today = useMemo(() => new Date(), [])
  const todayKey = getTodayDateKey(today)

  const last7Keys = useMemo(
    () => new Set(Array.from({ length: 7 }, (_, i) => shiftDateKey(today, -i))),
    [today]
  )
  const monthPrefix = todayKey.slice(0, 7)

  const totalKm = useMemo(
    () => data.activities.reduce((sum, a) => sum + a.distanceKm, 0),
    [data.activities]
  )
  const weeklyKm = useMemo(
    () =>
      data.activities
        .filter((a) => last7Keys.has(a.dateKey))
        .reduce((sum, a) => sum + a.distanceKm, 0),
    [data.activities, last7Keys]
  )
  const monthlyKm = useMemo(
    () =>
      data.activities
        .filter((a) => a.dateKey.startsWith(monthPrefix))
        .reduce((sum, a) => sum + a.distanceKm, 0),
    [data.activities, monthPrefix]
  )
  const dailyKm = useMemo(
    () =>
      data.activities
        .filter((a) => a.dateKey === todayKey)
        .reduce((sum, a) => sum + a.distanceKm, 0),
    [data.activities, todayKey]
  )

  const totalMovingSec = useMemo(
    () => data.activities.reduce((sum, a) => sum + a.movingSeconds, 0),
    [data.activities]
  )
  const avgPace =
    totalKm > 0.01 && totalMovingSec > 0
      ? Number((totalMovingSec / 60 / totalKm).toFixed(2))
      : 0

  const runningStreak = useMemo(() => {
    const activeDates = new Set(data.activities.map((a) => a.dateKey))
    if (activeDates.size === 0) return 0
    let offset = activeDates.has(todayKey)
      ? 0
      : activeDates.has(shiftDateKey(today, -1))
        ? -1
        : 999
    if (offset === 999) return 0
    let streak = 0
    while (activeDates.has(shiftDateKey(today, offset))) {
      streak += 1
      offset -= 1
    }
    return streak
  }, [data.activities, today, todayKey])

  const computeGoalProgress = (metric: RunGoalMetric, target: number) => {
    let current = 0
    if (metric === 'daily_km') current = dailyKm
    else if (metric === 'weekly_km') current = weeklyKm
    else if (metric === 'monthly_km') current = monthlyKm
    else if (metric === 'single_run_km') {
      current =
        data.activities.length > 0
          ? Math.max(...data.activities.map((a) => a.distanceKm))
          : 0
    } else if (metric === 'target_pace') {
      current = avgPace
      if (avgPace <= 0) return { currentText: '--:--', pct: 0 }
      const pct = Math.min(100, Math.round((target / avgPace) * 100))
      return { currentText: `${formatPace(avgPace)} /km`, pct }
    }
    const pct = Math.min(100, Math.round((current / Math.max(0.1, target)) * 100))
    return { currentText: `${current.toFixed(1)} km`, pct }
  }

  const handleAddGoal = (e: React.FormEvent) => {
    e.preventDefault()
    if (!goalTitle.trim()) return
    addGoal({
      title: goalTitle.trim(),
      metric: goalMetric,
      targetValue: Math.max(0.5, goalTarget),
      unit: goalMetric === 'target_pace' ? 'min/km' : 'km',
    })
    setShowGoalForm(false)
  }

  return (
    <div className="space-y-6">
      {/* Top Hero */}
      <GlassCard variant="hero" className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--ff-accent)] mb-1">
            Performance Telemetry
          </div>
          <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
            KINORA Run Dashboard
          </h2>
          <p className="text-xs text-[var(--ff-muted)] mt-1">
            Track real GPS runs, analyze pace splits, crush goals, and explore
            routes.
          </p>
        </div>
        <button
          type="button"
          onClick={() => onSwitchTab('record')}
          className="px-6 py-3 rounded-xl bg-[var(--ff-accent)] text-black font-extrabold text-sm hover:brightness-105 active:scale-[0.98] transition flex items-center gap-2 cursor-pointer accent-glow"
        >
          <Footprints className="w-4 h-4" />
          <span>Start Live Run</span>
        </button>
      </GlassCard>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <GlassCard glow className="p-4">
          <div className="text-[11px] uppercase tracking-wider text-[var(--ff-muted)]">
            Weekly Volume
          </div>
          <div className="text-2xl sm:text-3xl font-extrabold kin-num text-[var(--ff-accent)] mt-1">
            {weeklyKm.toFixed(2)} km
          </div>
          <div className="text-xs text-[var(--ff-muted)] kin-num mt-1">
            {totalKm.toFixed(1)} km all-time
          </div>
        </GlassCard>

        <GlassCard className="p-4">
          <div className="text-[11px] uppercase tracking-wider text-[var(--ff-muted)]">
            Average Pace
          </div>
          <div className="text-2xl sm:text-3xl font-extrabold kin-num mt-1">
            {formatPace(avgPace)}{' '}
            <span className="text-xs font-normal text-[var(--ff-muted)]">
              /km
            </span>
          </div>
          <div className="text-xs text-[var(--ff-muted)] kin-num mt-1">
            {data.activities.length} recorded runs
          </div>
        </GlassCard>

        <GlassCard className="p-4">
          <div className="text-[11px] uppercase tracking-wider text-[var(--ff-muted)]">
            Running Streak
          </div>
          <div className="text-2xl sm:text-3xl font-extrabold kin-num mt-1 flex items-center gap-2">
            <Flame className="w-5 h-5 text-[var(--ff-accent)]" />
            <span>{runningStreak}d</span>
          </div>
          <div className="text-xs text-[var(--ff-muted)] kin-num mt-1">
            Longest: {data.prs.longestDistanceKm.toFixed(1)} km
          </div>
        </GlassCard>

        <GlassCard className="p-4">
          <div className="text-[11px] uppercase tracking-wider text-[var(--ff-muted)]">
            Fastest 1 KM / 5 KM
          </div>
          <div className="text-lg sm:text-xl font-extrabold kin-num mt-1 text-emerald-400">
            {data.prs.fastest1kSec
              ? formatDurationClock(data.prs.fastest1kSec)
              : '--:--'}{' '}
            /{' '}
            {data.prs.fastest5kSec
              ? formatDurationClock(data.prs.fastest5kSec)
              : '--:--'}
          </div>
          <div className="text-xs text-[var(--ff-muted)] mt-1">
            Valid GPS PRs only
          </div>
        </GlassCard>
      </div>

      {/* Running Goals */}
      <GlassCard className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Target className="w-4 h-4 text-lime-400" />
            <h3 className="text-base font-bold">Personal Running Goals</h3>
          </div>
          <button
            type="button"
            onClick={() => setShowGoalForm((v) => !v)}
            className="px-3 py-1.5 rounded-xl bg-white/10 hover:bg-lime-400 hover:text-black text-xs font-semibold flex items-center gap-1 cursor-pointer transition"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Goal</span>
          </button>
        </div>

        {showGoalForm && (
          <form
            onSubmit={handleAddGoal}
            className="p-3.5 rounded-xl bg-white/5 border border-[var(--ff-border)] grid grid-cols-1 sm:grid-cols-4 gap-3 items-end"
          >
            <div className="sm:col-span-2">
              <label className="block text-[11px] text-[var(--ff-muted)] mb-1">
                Goal Title
              </label>
              <input
                type="text"
                value={goalTitle}
                onChange={(e) => setGoalTitle(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-black/40 border border-[var(--ff-border)] text-xs"
              />
            </div>
            <div>
              <label className="block text-[11px] text-[var(--ff-muted)] mb-1">
                Type
              </label>
              <select
                value={goalMetric}
                onChange={(e) =>
                  setGoalMetric(e.target.value as RunGoalMetric)
                }
                className="w-full px-3 py-2 rounded-lg bg-black/40 border border-[var(--ff-border)] text-xs"
              >
                <option value="daily_km">Daily KM</option>
                <option value="single_run_km">Single Run KM</option>
                <option value="weekly_km">Weekly KM</option>
                <option value="monthly_km">Monthly KM</option>
                <option value="target_pace">Target Avg Pace</option>
              </select>
            </div>
            <div className="flex gap-2">
              <input
                type="number"
                step="0.5"
                min="0.5"
                value={goalTarget}
                onChange={(e) => setGoalTarget(Number(e.target.value) || 5)}
                className="w-20 px-2.5 py-2 rounded-lg bg-black/40 border border-[var(--ff-border)] text-xs"
              />
              <button
                type="submit"
                className="flex-1 px-3 py-2 rounded-lg bg-lime-400 text-black text-xs font-bold cursor-pointer"
              >
                Save
              </button>
            </div>
          </form>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {data.goals.map((g) => {
            const { currentText, pct } = computeGoalProgress(
              g.metric,
              g.targetValue
            )
            return (
              <div
                key={g.id}
                className="p-3.5 rounded-xl bg-white/5 border border-[var(--ff-border)] flex items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3">
                  <ProgressRing percentage={pct} size={56} strokeWidth={5} />
                  <div>
                    <div className="text-sm font-bold">{g.title}</div>
                    <div className="text-xs text-[var(--ff-muted)]">
                      {currentText} / {g.targetValue} {g.unit}
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => deleteGoal(g.id)}
                  aria-label={`Delete ${g.title}`}
                  className="p-1.5 text-[var(--ff-muted)] hover:text-rose-400 cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            )
          })}
        </div>
      </GlassCard>

      {/* Recent Runs & Quick Links */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <GlassCard className="lg:col-span-2 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-lime-400" />
              <span>Recorded Runs</span>
            </h3>
            <button
              type="button"
              onClick={() => onSwitchTab('map')}
              className="text-xs text-lime-400 hover:underline font-semibold cursor-pointer flex items-center gap-1"
            >
              <RouteIcon className="w-3.5 h-3.5" />
              <span>Explore Routes</span>
            </button>
          </div>

          {data.activities.length === 0 ? (
            <div className="p-6 rounded-xl border border-dashed border-[var(--ff-border)] text-center space-y-2">
              <p className="text-sm font-semibold">No runs recorded yet.</p>
              <p className="text-xs text-[var(--ff-muted)]">
                KINORA Run never fabricates fake runs or distances. Tap Start
                Live Run outdoors to record your first real GPS track.
              </p>
            </div>
          ) : (
            <div className="space-y-2.5">
              {data.activities.map((act) => (
                <motion.button
                  key={act.id}
                  type="button"
                  whileHover={{ y: -1 }}
                  onClick={() => onOpenActivity(act.id)}
                  className="w-full text-left p-3.5 rounded-xl bg-white/5 hover:bg-white/10 border border-[var(--ff-border)] flex flex-wrap items-center justify-between gap-3 cursor-pointer"
                >
                  <div>
                    <div className="font-bold text-sm">{act.title}</div>
                    <div className="text-xs text-[var(--ff-muted)]">
                      {act.dateKey} • {act.runType} • {act.privacy}
                    </div>
                  </div>
                  <div className="flex items-center gap-4 text-xs">
                    <span className="font-bold text-lime-400">
                      {act.distanceKm.toFixed(2)} km
                    </span>
                    <span>{formatDurationClock(act.movingSeconds)}</span>
                    <span>{formatPace(act.avgPaceMinPerKm)} /km</span>
                  </div>
                </motion.button>
              ))}
            </div>
          )}
        </GlassCard>

        <GlassCard className="space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold flex items-center gap-2">
              <Award className="w-4 h-4 text-lime-400" />
              <span>Active Challenges</span>
            </h3>
            <button
              type="button"
              onClick={() => onSwitchTab('feed')}
              className="text-xs text-lime-400 hover:underline font-semibold cursor-pointer"
            >
              View All
            </button>
          </div>
          <div className="space-y-2.5">
            {data.challenges.slice(0, 4).map((ch) => {
              const progressVal =
                ch.metric === 'distance_km'
                  ? weeklyKm
                  : ch.metric === 'streak_days'
                    ? runningStreak
                    : data.prs.longestDistanceKm
              const pct = Math.min(
                100,
                Math.round((progressVal / Math.max(1, ch.targetValue)) * 100)
              )
              return (
                <div
                  key={ch.id}
                  className="p-3 rounded-xl bg-white/5 border border-[var(--ff-border)] space-y-1.5"
                >
                  <div className="flex justify-between text-xs font-semibold">
                    <span>{ch.title}</span>
                    <span className="text-lime-400">{pct}%</span>
                  </div>
                  <div className="h-1.5 rounded-full bg-white/10 overflow-hidden">
                    <div
                      className="h-full bg-lime-400 rounded-full"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              )
            })}
          </div>
        </GlassCard>
      </div>
    </div>
  )
}
