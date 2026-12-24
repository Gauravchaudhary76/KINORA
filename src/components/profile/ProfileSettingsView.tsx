import {
  Check,
  Cloud,
  CloudOff,
  LogIn,
  LogOut,
  Moon,
  Palette,
  RefreshCw,
  RotateCcw,
  Save,
  Sun,
  User,
  UserPlus,
} from 'lucide-react'
import { useEffect, useState } from 'react'
import { useApp } from '../../context/AppContext'
import { useAuth } from '../../context/AuthContext'
import { useNutrition } from '../../context/NutritionContext'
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
import { SectionHeader } from '../common/SectionHeader'

const EQUIPMENT_OPTIONS: EquipmentOption[] = [
  'No Equipment',
  'Chair / Couch',
  'Backpack / Towel',
  'Pull-up Bar',
  'Resistance Band',
]

const BACKGROUNDS: { id: BackgroundStyle; label: string; desc: string }[] = [
  { id: 'mesh-carbon', label: 'Deep Graphite', desc: 'Mesh Carbon • Layered charcoal & lime glow' },
  { id: 'cyber-grid', label: 'Cyber Grid', desc: 'Minimal textured tactical precision grid' },
  { id: 'aurora-pulse', label: 'Carbon Gradient', desc: 'Aurora Pulse • Atmospheric dual-tone surface' },
  { id: 'obsidian-minimal', label: 'Midnight Black', desc: 'Obsidian Minimal • Clean matte dark finish' },
]

export function ProfileSettingsView() {
  const { state, updateProfile, resetProgress } = useApp()
  const { data: nutritionData } = useNutrition()
  const {
    user,
    syncStatus,
    lastSyncedAt,
    syncError,
    openAuthModal,
    signOut,
    syncNow,
  } = useAuth()
  const [form, setForm] = useState(state.profile)

  useEffect(() => {
    setForm(state.profile)
  }, [state.profile])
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
      <SectionHeader
        kicker="Personalization & Studio Theme"
        title="Profile & Settings"
        subtitle="Your stats and gear tailor daily recommendations, workout splits, and calorie estimates."
        icon={<User className="w-3.5 h-3.5" />}
      />

      {savedNotice && (
        <div className="px-4 py-3 rounded-xl bg-lime-400/15 border border-lime-400/40 text-lime-300 text-sm font-medium flex items-center gap-2">
          <Check className="w-4 h-4" />
          <span>{savedNotice}</span>
        </div>
      )}

      {/* Cross-Device Cloud Account Sync */}
      <GlassCard variant="hero" className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="w-11 h-11 rounded-xl bg-lime-400/15 border border-lime-400/30 flex items-center justify-center shrink-0">
              {user ? (
                <Cloud className="w-5 h-5 text-[var(--ff-accent)]" />
              ) : (
                <CloudOff className="w-5 h-5 text-amber-400" />
              )}
            </div>
            <div>
              <div className="text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--ff-accent)]">
                Cross-Device Cloud Account
              </div>
              <h2 className="text-lg font-extrabold mt-0.5">
                {user
                  ? `Signed in as ${user.email}`
                  : 'Sign Up or Sign In to Sync PC & Mobile'}
              </h2>
              <p className="text-xs text-[var(--ff-muted)] mt-1">
                {user
                  ? `Status: ${
                      syncStatus === 'syncing'
                        ? 'Syncing across cloud...'
                        : syncStatus === 'error'
                          ? syncError || 'Sync error'
                          : 'Synced — workouts, plans, runs, and FuelScan diary are accessible on PC & mobile.'
                    }${lastSyncedAt ? ` (Updated ${new Date(lastSyncedAt).toLocaleTimeString()})` : ''}`
                  : 'Currently saving on this device only. Sign up or sign in to save your workouts, planner, runs, and meals in the cloud and access them on mobile and PC.'}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {user ? (
              <>
                <button
                  type="button"
                  onClick={() => void syncNow()}
                  className="px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/15 border border-[var(--ff-border)] text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5 text-[var(--ff-accent)]" />
                  <span>Sync Now</span>
                </button>
                <button
                  type="button"
                  onClick={() => void signOut()}
                  className="px-3.5 py-2 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/30 text-rose-300 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Sign Out</span>
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => openAuthModal('signin')}
                  className="px-4 py-2 rounded-xl bg-lime-400 text-black text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                >
                  <LogIn className="w-3.5 h-3.5" />
                  <span>Sign In</span>
                </button>
                <button
                  type="button"
                  onClick={() => openAuthModal('signup')}
                  className="px-4 py-2 rounded-xl bg-white/10 hover:bg-white/15 border border-[var(--ff-border)] text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                >
                  <UserPlus className="w-3.5 h-3.5 text-[var(--ff-accent)]" />
                  <span>Sign Up</span>
                </button>
              </>
            )}
          </div>
        </div>
      </GlassCard>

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
                      ? 'bg-[var(--ff-accent)] text-black border border-transparent'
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
                state.profile.themeMode === 'dark'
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
                state.profile.themeMode === 'light'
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
            const active = state.profile.backgroundStyle === bg.id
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

      {/* Synced FuelScan Targets Summary */}
      <GlassCard className="space-y-3">
        <h2 className="text-lg font-bold">FuelScan Nutrition Targets</h2>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
          <div className="p-3 rounded-xl bg-white/5">
            <div className="text-[var(--ff-muted)]">Calories Target</div>
            <div className="text-base font-bold text-lime-400 mt-0.5">
              {nutritionData.goals.caloriesTarget} kcal
            </div>
          </div>
          <div className="p-3 rounded-xl bg-white/5">
            <div className="text-[var(--ff-muted)]">Protein Target</div>
            <div className="text-base font-bold mt-0.5">
              {nutritionData.goals.proteinTargetG} g
            </div>
          </div>
          <div className="p-3 rounded-xl bg-white/5">
            <div className="text-[var(--ff-muted)]">Fibre Target</div>
            <div className="text-base font-bold mt-0.5">
              {nutritionData.goals.fiberTargetG} g
            </div>
          </div>
          <div className="p-3 rounded-xl bg-white/5">
            <div className="text-[var(--ff-muted)]">Logged Meals</div>
            <div className="text-base font-bold mt-0.5">
              {nutritionData.entries.length}
            </div>
          </div>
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
