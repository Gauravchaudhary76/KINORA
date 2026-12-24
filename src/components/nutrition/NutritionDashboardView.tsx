import {
  Activity,
  Info,
  Settings,
  Sparkles,
} from 'lucide-react'
import { Suspense, lazy, useMemo, useState } from 'react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { useNutrition } from '../../context/NutritionContext'
import {
  MICRONUTRIENT_DISPLAY,
  generateNutritionSuggestions,
  sumNutrients,
} from '../../utils/nutritionInsights'
import { getTodayDateKey, shiftDateKey } from '../../utils/stats'
import { GlassCard } from '../common/GlassCard'
import { ProgressRing } from '../common/ProgressRing'

const NutritionMacro3D = lazy(() =>
  import('./NutritionMacro3D').then((m) => ({
    default: m.NutritionMacro3D,
  }))
)

export function NutritionDashboardView() {
  const { data, updateGoals } = useNutrition()
  const { entries, goals } = data
  const [showGoalEditor, setShowGoalEditor] = useState(false)
  const [goalForm, setGoalForm] = useState(goals)

  const today = new Date()
  const todayKey = getTodayDateKey(today)
  const todayEntries = useMemo(
    () => entries.filter((e) => e.dateKey === todayKey),
    [entries, todayKey]
  )

  const last7Keys = useMemo(
    () => new Set(Array.from({ length: 7 }, (_, i) => shiftDateKey(today, -i))),
    [today]
  )
  const weeklyEntries = useMemo(
    () => entries.filter((e) => last7Keys.has(e.dateKey)),
    [entries, last7Keys]
  )

  const dailyTotals = useMemo(
    () => sumNutrients(todayEntries),
    [todayEntries]
  )

  const weeklyChart = useMemo(() => {
    const pts: { day: string; kcal: number; protein: number }[] = []
    for (let i = -6; i <= 0; i++) {
      const key = shiftDateKey(today, i)
      const d = new Date(today)
      d.setDate(d.getDate() + i)
      const dayItems = entries.filter((e) => e.dateKey === key)
      const sums = sumNutrients(dayItems)
      pts.push({
        day: d.toLocaleDateString(undefined, { weekday: 'short' }),
        kcal: sums.caloriesKcal ?? 0,
        protein: sums.proteinG ?? 0,
      })
    }
    return pts
  }, [entries, today])

  const suggestions = useMemo(
    () =>
      generateNutritionSuggestions(
        dailyTotals,
        todayEntries,
        weeklyEntries,
        goals
      ),
    [dailyTotals, todayEntries, weeklyEntries, goals]
  )

  const calPct = Math.min(
    100,
    Math.round(
      ((dailyTotals.caloriesKcal ?? 0) / Math.max(1, goals.caloriesTarget)) * 100
    )
  )
  const proPct = Math.min(
    100,
    Math.round(
      ((dailyTotals.proteinG ?? 0) / Math.max(1, goals.proteinTargetG)) * 100
    )
  )
  const carbPct = Math.min(
    100,
    Math.round(
      ((dailyTotals.carbsG ?? 0) / Math.max(1, goals.carbsTargetG)) * 100
    )
  )
  const fatPct = Math.min(
    100,
    Math.round(((dailyTotals.fatG ?? 0) / Math.max(1, goals.fatTargetG)) * 100)
  )
  const fiberPct = Math.min(
    100,
    Math.round(
      ((dailyTotals.fiberG ?? 0) / Math.max(1, goals.fiberTargetG)) * 100
    )
  )

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-bold tracking-tight flex items-center gap-2">
            <Activity className="w-5 h-5 text-lime-400" />
            <span>Daily Nutrition Dashboard</span>
          </h2>
          <p className="text-xs text-[var(--ff-muted)] mt-0.5">
            Macro rings, micronutrient intake, 7-day trends, and informational
            food suggestions.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setGoalForm(goals)
            setShowGoalEditor((v) => !v)
          }}
          className="px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/15 border border-[var(--ff-border)] text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
        >
          <Settings className="w-3.5 h-3.5 text-lime-400" />
          <span>Configure Nutrition Goals</span>
        </button>
      </div>

      {showGoalEditor && (
        <GlassCard className="space-y-3 border-lime-400/35">
          <div className="text-xs font-bold uppercase text-lime-400">
            Configure Daily Targets (Minimum safe floor: 1200 kcal)
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
            <label>
              Calories Target (kcal)
              <input
                type="number"
                min={1200}
                value={goalForm.caloriesTarget}
                onChange={(e) =>
                  setGoalForm({
                    ...goalForm,
                    caloriesTarget: Number(e.target.value) || 1200,
                  })
                }
                className="w-full mt-1 px-3 py-1.5 rounded-lg bg-black/40 border border-[var(--ff-border)]"
              />
            </label>
            <label>
              Protein (g)
              <input
                type="number"
                min={30}
                value={goalForm.proteinTargetG}
                onChange={(e) =>
                  setGoalForm({
                    ...goalForm,
                    proteinTargetG: Number(e.target.value) || 30,
                  })
                }
                className="w-full mt-1 px-3 py-1.5 rounded-lg bg-black/40 border border-[var(--ff-border)]"
              />
            </label>
            <label>
              Carbs (g)
              <input
                type="number"
                min={50}
                value={goalForm.carbsTargetG}
                onChange={(e) =>
                  setGoalForm({
                    ...goalForm,
                    carbsTargetG: Number(e.target.value) || 50,
                  })
                }
                className="w-full mt-1 px-3 py-1.5 rounded-lg bg-black/40 border border-[var(--ff-border)]"
              />
            </label>
            <label>
              Fibre (g)
              <input
                type="number"
                min={15}
                value={goalForm.fiberTargetG}
                onChange={(e) =>
                  setGoalForm({
                    ...goalForm,
                    fiberTargetG: Number(e.target.value) || 15,
                  })
                }
                className="w-full mt-1 px-3 py-1.5 rounded-lg bg-black/40 border border-[var(--ff-border)]"
              />
            </label>
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowGoalEditor(false)}
              className="px-3 py-1.5 rounded-lg bg-white/10 text-xs cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => {
                updateGoals(goalForm)
                setShowGoalEditor(false)
              }}
              className="px-4 py-1.5 rounded-lg bg-lime-400 text-black text-xs font-bold cursor-pointer"
            >
              Save Goals
            </button>
          </div>
        </GlassCard>
      )}

      {/* Animated Macro Rings */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        {[
          {
            label: 'Calories Consumed',
            pct: calPct,
            value: `${dailyTotals.caloriesKcal ?? 0}`,
            target: `${goals.caloriesTarget} kcal`,
            hero: true,
          },
          {
            label: 'Protein',
            pct: proPct,
            value: `${dailyTotals.proteinG ?? 0}g`,
            target: `${goals.proteinTargetG}g`,
          },
          {
            label: 'Carbohydrates',
            pct: carbPct,
            value: `${dailyTotals.carbsG ?? 0}g`,
            target: `${goals.carbsTargetG}g`,
          },
          {
            label: 'Total Fat',
            pct: fatPct,
            value: `${dailyTotals.fatG ?? 0}g`,
            target: `${goals.fatTargetG}g`,
          },
          {
            label: 'Dietary Fibre',
            pct: fiberPct,
            value: `${dailyTotals.fiberG ?? 0}g`,
            target: `${goals.fiberTargetG}g`,
          },
        ].map((ring) => (
          <GlassCard
            key={ring.label}
            variant={ring.hero ? 'hero' : 'default'}
            className="p-4 flex flex-col items-center text-center gap-2"
          >
            <ProgressRing
              percentage={ring.pct}
              size={88}
              strokeWidth={7}
              label={ring.value}
            />
            <div className="text-xs font-bold mt-1">{ring.label}</div>
            <div className="text-[11px] text-[var(--ff-muted)] kin-num">
              Goal: {ring.target}
            </div>
          </GlassCard>
        ))}
      </div>

      {/* 3D Macro Core + Weekly Trend */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <GlassCard className="space-y-3">
          <h3 className="text-base font-bold">3D Macro Balance</h3>
          <Suspense
            fallback={
              <div className="w-full h-44 rounded-2xl bg-black/30 animate-pulse" />
            }
          >
            <NutritionMacro3D
              proteinG={dailyTotals.proteinG ?? 0}
              carbsG={dailyTotals.carbsG ?? 0}
              fatG={dailyTotals.fatG ?? 0}
            />
          </Suspense>
        </GlassCard>

        <GlassCard className="lg:col-span-2 space-y-3">
          <h3 className="text-base font-bold">7-Day Calorie &amp; Protein Trend</h3>
          <div className="h-44 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={weeklyChart}>
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke="rgba(255,255,255,0.08)"
                />
                <XAxis dataKey="day" stroke="#9ca3af" fontSize={11} />
                <YAxis stroke="#9ca3af" fontSize={11} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#090b0f',
                    border: '1px solid rgba(163,230,53,0.3)',
                    borderRadius: '12px',
                  }}
                />
                <Bar dataKey="kcal" fill="#a3e635" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </GlassCard>
      </div>

      {/* Micronutrient Progress Bars */}
      <GlassCard className="space-y-4">
        <h3 className="text-base font-bold">
          Micronutrient Intake Today (Estimated from Logged Foods)
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5">
          {MICRONUTRIENT_DISPLAY.map((m) => {
            const val = dailyTotals[m.key]
            const refVal =
              m.key === 'ironMg'
                ? goals.ironTargetMg
                : m.key === 'calciumMg'
                  ? goals.calciumTargetMg
                  : m.dailyRef
            const pct =
              val !== null
                ? Math.min(100, Math.round((val / Math.max(1, refVal)) * 100))
                : 0
            return (
              <div
                key={m.key}
                className="p-3 rounded-xl bg-white/5 border border-[var(--ff-border)] space-y-1.5"
              >
                <div className="flex justify-between text-xs">
                  <span className="font-semibold">{m.label}</span>
                  <span className="text-lime-400 font-bold">
                    {val === null ? 'N/A' : `${val} ${m.unit}`}
                  </span>
                </div>
                <div className="h-1.5 rounded-full bg-white/10 overflow-hidden">
                  <div
                    className="h-full bg-emerald-400 rounded-full"
                    style={{ width: `${pct}%` }}
                  />
                </div>
                <div className="text-[10px] text-[var(--ff-muted)]">
                  Ref: {refVal} {m.unit}
                </div>
              </div>
            )
          })}
        </div>
      </GlassCard>

      {/* Informational Nutrition Suggestions */}
      <GlassCard className="space-y-3">
        <h3 className="text-base font-bold flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-lime-400" />
          <span>AI Nutrition Recommendations</span>
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {suggestions.map((s) => (
            <div
              key={s.id}
              className={`p-3.5 rounded-xl border space-y-2 ${
                s.tone === 'attention'
                  ? 'bg-amber-400/10 border-amber-400/30'
                  : 'bg-white/5 border-[var(--ff-border)]'
              }`}
            >
              <div className="text-sm font-bold">{s.title}</div>
              <p className="text-xs text-[var(--ff-muted)]">{s.message}</p>
              <div className="flex flex-wrap gap-1.5 pt-1">
                {s.suggestedFoods.map((f) => (
                  <span
                    key={f}
                    className="text-[10px] px-2 py-0.5 rounded-full bg-lime-400/15 text-lime-300 border border-lime-400/25 font-semibold"
                  >
                    {f}
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>
        <div className="flex items-start gap-2 text-[11px] text-[var(--ff-muted)] pt-2 border-t border-[var(--ff-border)]">
          <Info className="w-4 h-4 shrink-0 mt-0.5" />
          <span>
            Nutrition logs and estimates are informational only—not medical
            advice or a clinical diagnosis of nutrient deficiencies.
          </span>
        </div>
      </GlassCard>
    </div>
  )
}
