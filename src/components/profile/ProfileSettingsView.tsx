import { Check, Moon, Palette, RotateCcw, Save, Sun, User } from 'lucide-react'
import { useState } from 'react'
import { useApp } from '../../context/AppContext'
import type {
  BackgroundStyle,
  DayOfWeek,
  DifficultyLevel,
  EquipmentOption,
  FitnessGoal,
  ThemeMode,
} from '../../types/fitness'
import { DAYS_OF_WEEK } from '../../utils/planner'
import { GlassCard } from '../common/GlassCard'

const EQUIPMENT_OPTIONS: EquipmentOption[] = [
  'No Equipment',
  'Chair / Couch',
  'Backpack / Towel',
  'Pull-up Bar',
  'Resistance Band',
]

const BACKGROUNDS: { id: BackgroundStyle; label: string; desc: string }[] = [
  { id: 'mesh-carbon', label: 'Mesh Carbon', desc: 'Charcoal + subtle lime glow' },
  { id: 'cyber-grid', label: 'Cyber Grid', desc: 'Precision tactical grid lines' },
  { id: 'aurora-pulse', label: 'Aurora Pulse', desc: 'Lime & cyan gradient aura' },
  { id: 'obsidian-minimal', label: 'Obsidian Minimal', desc: 'Clean matte dark gradient' },
]

export function ProfileSettingsView() {
  const { state, updateProfile, resetProgress } = useApp()
  const [form, setForm] = useState(state.profile)
  const [savedNotice, setSavedNotice] = useState<string | null>(null)
  const [confirmReset, setConfirmReset] = useState(false)

  const toggleDay = (day: DayOfWeek) => {
    setForm((prev) => ({
      ...prev,
      availableDays: prev.availableDays.includes(day)
        ? prev.availableDays.filter((d) => d !== day)
        : [...prev.availableDays, day],
    }))
  }

  const toggleEquipment = (item: EquipmentOption) => {
    setForm((prev) => {
      const exists = prev.equipment.includes(item)
      const next = exists
        ? prev.equipment.filter((e) => e !== item)
        : [...prev.equipment, item]
      return {
        ...prev,
        equipment: next.length > 0 ? next : ['No Equipment'],
      }
    })
  }

  const handleSave = (regenerate: boolean) => {
    updateProfile(form, regenerate)
    setSavedNotice(
      regenerate
        ? 'Profile saved & Weekly Plan regenerated!'
        : 'Profile & theme preferences saved!'
    )
    setTimeout(() => setSavedNotice(null), 2600)
  }

  const handleThemeChange = (themeMode: ThemeMode) => {
    setForm((prev) => ({ ...prev, themeMode }))
    updateProfile({ themeMode }, false)
  }

  const handleBackgroundChange = (backgroundStyle: BackgroundStyle) => {
    setForm((prev) => ({ ...prev, backgroundStyle }))
    updateProfile({ backgroundStyle }, false)
  }

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-lime-400/10 border border-lime-400/25 text-lime-400 text-xs font-semibold mb-2">
          <User className="w-3.5 h-3.5" />
          <span>Personalization &amp; Studio Theme</span>
        </div>
        <h1 className="text-3xl font-bold tracking-tight">
          Profile &amp; Settings
        </h1>
        <p className="text-sm text-[var(--ff-muted)] mt-1">
          Your stats and gear tailor daily recommendations, workout splits, and
          calorie estimates.
        </p>
      </div>

      {savedNotice && (
        <div className="px-4 py-3 rounded-xl bg-lime-400/15 border border-lime-400/40 text-lime-300 text-sm font-medium flex items-center gap-2">
          <Check className="w-4 h-4" />
          <span>{savedNotice}</span>
        </div>
      )}

      {/* Personal Stats */}
      <GlassCard className="space-y-4">
        <h2 className="text-lg font-bold">Athlete Profile</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="sm:col-span-2">
            <label className="block text-xs text-[var(--ff-muted)] mb-1">
              Name
            </label>
            <input
              type="text"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl bg-black/30 border border-[var(--ff-border)] text-sm"
            />
          </div>
          <div>
            <label className="block text-xs text-[var(--ff-muted)] mb-1">
              Age
            </label>
            <input
              type="number"
              min={12}
              max={99}
              value={form.age}
              onChange={(e) =>
                setForm({ ...form, age: Number(e.target.value) || 25 })
              }
              className="w-full px-3.5 py-2.5 rounded-xl bg-black/30 border border-[var(--ff-border)] text-sm"
            />
          </div>
          <div>
            <label className="block text-xs text-[var(--ff-muted)] mb-1">
              Height (cm)
            </label>
            <input
              type="number"
              min={100}
              max={240}
              value={form.heightCm}
              onChange={(e) =>
                setForm({ ...form, heightCm: Number(e.target.value) || 175 })
              }
              className="w-full px-3.5 py-2.5 rounded-xl bg-black/30 border border-[var(--ff-border)] text-sm"
            />
          </div>
          <div>
            <label className="block text-xs text-[var(--ff-muted)] mb-1">
              Weight (kg)
            </label>
            <input
              type="number"
              min={30}
              max={250}
              value={form.weightKg}
              onChange={(e) =>
                setForm({ ...form, weightKg: Number(e.target.value) || 70 })
              }
              className="w-full px-3.5 py-2.5 rounded-xl bg-black/30 border border-[var(--ff-border)] text-sm"
            />
          </div>
          <div>
            <label className="block text-xs text-[var(--ff-muted)] mb-1">
              Fitness Level
            </label>
            <select
              value={form.fitnessLevel}
              onChange={(e) =>
                setForm({
                  ...form,
                  fitnessLevel: e.target.value as DifficultyLevel,
                })
              }
              className="w-full px-3.5 py-2.5 rounded-xl bg-black/30 border border-[var(--ff-border)] text-sm"
            >
              <option value="Beginner">Beginner</option>
              <option value="Intermediate">Intermediate</option>
              <option value="Advanced">Advanced</option>
            </select>
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs text-[var(--ff-muted)] mb-1">
              Primary Goal
            </label>
            <select
              value={form.fitnessGoal}
              onChange={(e) =>
                setForm({
                  ...form,
                  fitnessGoal: e.target.value as FitnessGoal,
                })
              }
              className="w-full px-3.5 py-2.5 rounded-xl bg-black/30 border border-[var(--ff-border)] text-sm"
            >
              <option value="Master Calisthenics">Master Calisthenics</option>
              <option value="Build Muscle">Build Muscle</option>
              <option value="Lose Fat">Lose Fat</option>
              <option value="Improve Mobility & Core">
                Improve Mobility &amp; Core
              </option>
              <option value="General Fitness">General Fitness</option>
            </select>
          </div>
        </div>
      </GlassCard>

      {/* Training Schedule & Equipment */}
      <GlassCard className="space-y-4">
        <h2 className="text-lg font-bold">Training Preferences &amp; Gear</h2>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs text-[var(--ff-muted)] mb-1">
              Daily Goal (Minutes)
            </label>
            <input
              type="number"
              min={10}
              max={180}
              value={form.dailyGoals.targetMinutes}
              onChange={(e) =>
                setForm({
                  ...form,
                  dailyGoals: {
                    ...form.dailyGoals,
                    targetMinutes: Number(e.target.value) || 30,
                  },
                })
              }
              className="w-full px-3.5 py-2 rounded-xl bg-black/30 border border-[var(--ff-border)] text-sm"
            />
          </div>
          <div>
            <label className="block text-xs text-[var(--ff-muted)] mb-1">
              Daily Goal (Calories)
            </label>
            <input
              type="number"
              min={50}
              max={1500}
              value={form.dailyGoals.targetCalories}
              onChange={(e) =>
                setForm({
                  ...form,
                  dailyGoals: {
                    ...form.dailyGoals,
                    targetCalories: Number(e.target.value) || 200,
                  },
                })
              }
              className="w-full px-3.5 py-2 rounded-xl bg-black/30 border border-[var(--ff-border)] text-sm"
            />
          </div>
          <div>
            <label className="block text-xs text-[var(--ff-muted)] mb-1">
              Workout Duration (min)
            </label>
            <input
              type="number"
              min={15}
              max={120}
              value={form.workoutDurationMinutes}
              onChange={(e) =>
                setForm({
                  ...form,
                  workoutDurationMinutes: Number(e.target.value) || 35,
                })
              }
              className="w-full px-3.5 py-2 rounded-xl bg-black/30 border border-[var(--ff-border)] text-sm"
            />
          </div>
        </div>

        <div>
          <div className="text-xs text-[var(--ff-muted)] mb-2">
            Available Workout Days
          </div>
          <div className="flex flex-wrap gap-2">
            {DAYS_OF_WEEK.map((day) => {
              const active = form.availableDays.includes(day)
              return (
                <button
                  key={day}
                  type="button"
                  onClick={() => toggleDay(day)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold cursor-pointer ${
                    active
                      ? 'bg-lime-400 text-black'
                      : 'bg-white/5 border border-[var(--ff-border)] text-[var(--ff-muted)]'
                  }`}
                >
                  {day}
                </button>
              )
            })}
          </div>
        </div>

        <div>
          <div className="text-xs text-[var(--ff-muted)] mb-2">
            Equipment Availability
          </div>
          <div className="flex flex-wrap gap-2">
            {EQUIPMENT_OPTIONS.map((item) => {
              const active = form.equipment.includes(item)
              return (
                <button
                  key={item}
                  type="button"
                  onClick={() => toggleEquipment(item)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold cursor-pointer ${
                    active
                      ? 'bg-lime-400/20 text-lime-300 border border-lime-400/40'
                      : 'bg-white/5 border border-[var(--ff-border)] text-[var(--ff-muted)]'
                  }`}
                >
                  {item}
                </button>
              )
            })}
          </div>
        </div>
      </GlassCard>

      {/* Theme & Built-in Background Options */}
      <GlassCard className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold flex items-center gap-2">
            <Palette className="w-4 h-4 text-lime-400" />
            <span>Theme &amp; Background</span>
          </h2>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => handleThemeChange('dark')}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 cursor-pointer ${
                form.themeMode === 'dark'
                  ? 'bg-lime-400 text-black'
                  : 'bg-white/5 border border-[var(--ff-border)]'
              }`}
            >
              <Moon className="w-3.5 h-3.5" />
              <span>Dark</span>
            </button>
            <button
              type="button"
              onClick={() => handleThemeChange('light')}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 cursor-pointer ${
                form.themeMode === 'light'
                  ? 'bg-lime-400 text-black'
                  : 'bg-white/5 border border-[var(--ff-border)]'
              }`}
            >
              <Sun className="w-3.5 h-3.5" />
              <span>Light</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {BACKGROUNDS.map((bg) => {
            const active = form.backgroundStyle === bg.id
            return (
              <button
                key={bg.id}
                type="button"
                onClick={() => handleBackgroundChange(bg.id)}
                className={`p-3 rounded-xl text-left border transition cursor-pointer ${
                  active
                    ? 'border-lime-400 bg-lime-400/10'
                    : 'border-[var(--ff-border)] bg-white/5 hover:border-white/25'
                }`}
              >
                <div className="text-sm font-semibold">{bg.label}</div>
                <div className="text-[11px] text-[var(--ff-muted)] mt-0.5">
                  {bg.desc}
                </div>
              </button>
            )
          })}
        </div>
      </GlassCard>

      {/* Actions */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          {!confirmReset ? (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="px-4 py-2.5 rounded-xl border border-rose-500/30 text-rose-400 hover:bg-rose-500/10 text-xs font-semibold flex items-center gap-2 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset Workout Progress</span>
            </button>
          ) : (
            <div className="flex items-center gap-2">
              <span className="text-xs text-rose-400">Reset all logs &amp; streaks?</span>
              <button
                type="button"
                onClick={() => {
                  resetProgress()
                  setConfirmReset(false)
                  setSavedNotice('Workout history and streaks cleared.')
                }}
                className="px-3 py-1.5 rounded-lg bg-rose-500 text-white text-xs font-semibold cursor-pointer"
              >
                Confirm Reset
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="px-3 py-1.5 rounded-lg bg-white/10 text-xs cursor-pointer"
              >
                Cancel
              </button>
            </div>
          )}
        </div>

        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => handleSave(false)}
            className="px-4 py-2.5 rounded-xl border border-[var(--ff-border)] bg-white/5 hover:bg-white/10 text-sm font-semibold flex items-center gap-2 cursor-pointer"
          >
            <Save className="w-4 h-4" />
            <span>Save Preferences</span>
          </button>
          <button
            type="button"
            onClick={() => handleSave(true)}
            className="px-5 py-2.5 rounded-xl bg-lime-400 text-black hover:bg-lime-300 text-sm font-semibold flex items-center gap-2 cursor-pointer"
          >
            <Save className="w-4 h-4" />
            <span>Save &amp; Regenerate Plan</span>
          </button>
        </div>
      </div>
    </div>
  )
}
