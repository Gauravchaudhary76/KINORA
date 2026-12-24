import { motion } from 'framer-motion'
import {
  Award,
  BarChart3,
  CheckCircle2,
  Flame,
  Lock,
  Medal,
  Trophy,
} from 'lucide-react'
import { Suspense, lazy } from 'react'
import { CALISTHENICS_SKILLS } from '../../data/calisthenics'
import { useApp } from '../../context/AppContext'
import {
  computeAchievements,
  getCalisthenicsLevelLabel,
} from '../../utils/achievements'
import { getWeeklyCompletionPercentage } from '../../utils/planner'
import {
  computeCurrentStreak,
  getTodayProgressSummary,
  getWeeklyActivitySeries,
} from '../../utils/stats'
import { GlassCard } from '../common/GlassCard'
import { SectionHeader } from '../common/SectionHeader'

const TrophyScene3D = lazy(() =>
  import('../common/TrophyScene3D').then((m) => ({ default: m.TrophyScene3D }))
)

export function AchievementsView() {
  const { state } = useApp()
  const badges = computeAchievements(state)
  const unlockedCount = badges.filter((b) => b.unlocked).length

  const streak = computeCurrentStreak(state.logs)
  const weeklyPct = getWeeklyCompletionPercentage(state.weeklyPlan)
  const todaySummary = getTodayProgressSummary(
    state.logs,
    undefined,
    state.profile.dailyGoals.targetExercises
  )
  const totalMinutes = state.logs.reduce((sum, l) => sum + l.durationMinutes, 0)
  const totalExercises = state.logs.length
  const calisthenicsRank = getCalisthenicsLevelLabel(
    state.completedAcademyIds.length
  )
  const weeklySeries = getWeeklyActivitySeries(state.logs)
  const maxCal = Math.max(100, ...weeklySeries.map((pt) => pt.calories))

  return (
    <div className="space-y-6">
      <SectionHeader
        kicker="Gamified Fitness Journey"
        title="Achievements & Progress"
        subtitle="Badges unlock automatically from your real workouts, streaks, AI Form Coach PRs, and Calisthenics Academy mastery."
        icon={<Trophy className="w-3.5 h-3.5" />}
        action={
          <GlassCard variant="hero" glow className="py-3 px-4 flex items-center gap-3">
            <Medal className="w-6 h-6 text-[var(--ff-accent)]" />
            <div>
              <div className="text-[11px] uppercase text-[var(--ff-muted)]">
                Badges Earned
              </div>
              <div className="text-xl font-extrabold kin-num text-[var(--ff-accent)]">
                {unlockedCount} / {badges.length}
              </div>
            </div>
          </GlassCard>
        }
      />

      {/* 3D Trophy Showcase + Progress Metrics Bento */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        <GlassCard variant="hero" className="lg:col-span-4 flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--ff-accent)]">
              3D Achievement Crest
            </span>
            <span className="text-xs kin-num text-[var(--ff-muted)]">
              {Math.round((unlockedCount / Math.max(1, badges.length)) * 100)}%
            </span>
          </div>
          <Suspense
            fallback={
              <div className="w-full h-44 rounded-2xl bg-black/30 animate-pulse" />
            }
          >
            <TrophyScene3D
              unlockedRatio={unlockedCount / Math.max(1, badges.length)}
            />
          </Suspense>
        </GlassCard>

        <div className="lg:col-span-8 grid grid-cols-2 sm:grid-cols-3 gap-3.5">
          <GlassCard className="p-4">
            <div className="text-[11px] text-[var(--ff-muted)] uppercase">
              Daily Completion
            </div>
            <div className="text-2xl font-extrabold kin-num text-[var(--ff-accent)] mt-1">
              {todaySummary.percentage}%
            </div>
          </GlassCard>
          <GlassCard className="p-4">
            <div className="text-[11px] text-[var(--ff-muted)] uppercase">
              Weekly Completion
            </div>
            <div className="text-2xl font-extrabold kin-num text-emerald-400 mt-1">
              {weeklyPct}%
            </div>
          </GlassCard>
          <GlassCard className="p-4">
            <div className="text-[11px] text-[var(--ff-muted)] uppercase">
              Exercises Done
            </div>
            <div className="text-2xl font-extrabold kin-num mt-1">
              {totalExercises}
            </div>
          </GlassCard>
          <GlassCard className="p-4">
            <div className="text-[11px] text-[var(--ff-muted)] uppercase">
              Workout Streak
            </div>
            <div className="text-2xl font-extrabold kin-num mt-1 flex items-center gap-1.5">
              <Flame className="w-5 h-5 text-[var(--ff-accent)]" />
              <span>{streak}d</span>
            </div>
          </GlassCard>
          <GlassCard className="p-4">
            <div className="text-[11px] text-[var(--ff-muted)] uppercase">
              Training Time
            </div>
            <div className="text-2xl font-extrabold kin-num mt-1">
              {totalMinutes}m
            </div>
          </GlassCard>
          <GlassCard className="p-4">
            <div className="text-[11px] text-[var(--ff-muted)] uppercase">
              Academy Rank
            </div>
            <div className="text-sm font-bold text-[var(--ff-accent)] mt-1.5 leading-snug">
              {calisthenicsRank}
            </div>
          </GlassCard>
        </div>
      </div>

      {/* Achievement Badges Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {badges.map((badge, idx) => {
          const pct = Math.min(
            100,
            Math.round((badge.progress / Math.max(1, badge.target)) * 100)
          )
          return (
            <motion.div
              key={badge.id}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: idx * 0.04 }}
            >
              <GlassCard
                glow={badge.unlocked}
                className={`h-full flex flex-col justify-between gap-4 ${
                  !badge.unlocked ? 'opacity-80' : ''
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div
                      className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 ${
                        badge.unlocked
                          ? 'bg-lime-400 text-black shadow-[0_0_20px_rgba(163,230,53,0.45)]'
                          : 'bg-white/5 border border-[var(--ff-border)] text-[var(--ff-muted)]'
                      }`}
                    >
                      {badge.unlocked ? (
                        <Award className="w-5 h-5" />
                      ) : (
                        <Lock className="w-4 h-4" />
                      )}
                    </div>
                    <div>
                      <div className="text-[10px] uppercase tracking-wider text-lime-400 font-semibold">
                        {badge.category}
                      </div>
                      <h3 className="font-bold text-base">{badge.title}</h3>
                    </div>
                  </div>

                  {badge.unlocked && (
                    <CheckCircle2 className="w-5 h-5 text-lime-400 shrink-0" />
                  )}
                </div>

                <p className="text-xs text-[var(--ff-muted)]">
                  {badge.description}
                </p>

                <div>
                  <div className="flex justify-between text-xs mb-1">
                    <span className="text-[var(--ff-muted)]">Progress</span>
                    <span className="font-semibold">
                      {badge.progress} / {badge.target} {badge.unit}
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-white/10 overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${
                        badge.unlocked ? 'bg-lime-400' : 'bg-white/30'
                      }`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              </GlassCard>
            </motion.div>
          )
        })}
      </div>

      {/* Personal Records & Weekly Output Chart */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <GlassCard className="space-y-4">
          <h2 className="text-lg font-bold">Personal Records (PRs)</h2>
          <div className="grid grid-cols-2 gap-3">
            <div className="p-4 rounded-xl bg-white/5 border border-[var(--ff-border)]">
              <div className="text-xs text-[var(--ff-muted)]">
                Best Push-ups Set
              </div>
              <div className="text-2xl font-bold text-lime-400 mt-1">
                {state.records.maxPushups} reps
              </div>
            </div>
            <div className="p-4 rounded-xl bg-white/5 border border-[var(--ff-border)]">
              <div className="text-xs text-[var(--ff-muted)]">
                Best Squats Set
              </div>
              <div className="text-2xl font-bold text-lime-400 mt-1">
                {state.records.maxSquats} reps
              </div>
            </div>
            <div className="p-4 rounded-xl bg-white/5 border border-[var(--ff-border)]">
              <div className="text-xs text-[var(--ff-muted)]">
                Longest Plank Hold
              </div>
              <div className="text-2xl font-bold text-emerald-400 mt-1">
                {state.records.maxPlankSeconds} sec
              </div>
            </div>
            <div className="p-4 rounded-xl bg-white/5 border border-[var(--ff-border)]">
              <div className="text-xs text-[var(--ff-muted)]">
                Academy Skills Mastered
              </div>
              <div className="text-2xl font-bold text-cyan-400 mt-1">
                {state.completedAcademyIds.length} / {CALISTHENICS_SKILLS.length}
              </div>
            </div>
          </div>
        </GlassCard>

        <GlassCard className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold">7-Day Calorie Output</h2>
            <BarChart3 className="w-5 h-5 text-lime-400" />
          </div>
          <div className="grid grid-cols-7 gap-2.5 items-end h-40 pt-2">
            {weeklySeries.map((pt) => {
              const heightPct = Math.max(
                8,
                Math.round((pt.calories / maxCal) * 100)
              )
              return (
                <div
                  key={pt.dateKey}
                  className="flex flex-col items-center justify-end h-full"
                >
                  <div className="text-[10px] text-[var(--ff-muted)] mb-1">
                    {pt.calories > 0 ? pt.calories : ''}
                  </div>
                  <div className="w-full flex-1 flex items-end justify-center">
                    <div
                      className={`w-full max-w-[30px] rounded-t-lg ${
                        pt.calories > 0 ? 'bg-emerald-400' : 'bg-white/10'
                      }`}
                      style={{ height: `${heightPct}%` }}
                    />
                  </div>
                  <div className="text-[11px] text-[var(--ff-muted)] mt-1.5">
                    {pt.label}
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
