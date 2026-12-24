import { Check, Filter, Search, Sparkles } from 'lucide-react'
import { useMemo, useState } from 'react'
import { BODY_PARTS, EXERCISES } from '../../data/exercises'
import { useApp } from '../../context/AppContext'
import type { BodyPart, DifficultyLevel, Exercise } from '../../types/fitness'
import { filterExercises } from '../../utils/filters'
import { ExerciseVisual } from '../common/ExerciseVisual'
import { GlassCard } from '../common/GlassCard'
import { ExerciseDetailModal } from './ExerciseDetailModal'

const DIFFICULTIES: (DifficultyLevel | 'All')[] = [
  'All',
  'Beginner',
  'Intermediate',
  'Advanced',
]

export function ExerciseLibraryView() {
  const { logExercise } = useApp()
  const [selectedBodyPart, setSelectedBodyPart] = useState<BodyPart | 'All'>(
    'Chest'
  )
  const [difficulty, setDifficulty] = useState<DifficultyLevel | 'All'>('All')
  const [equipmentFreeOnly, setEquipmentFreeOnly] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [activeExercise, setActiveExercise] = useState<Exercise | null>(null)
  const [justLoggedId, setJustLoggedId] = useState<string | null>(null)

  const filtered = useMemo(
    () =>
      filterExercises(EXERCISES, {
        bodyPart: selectedBodyPart,
        difficulty,
        equipmentFreeOnly,
        searchQuery,
      }),
    [selectedBodyPart, difficulty, equipmentFreeOnly, searchQuery]
  )

  const handleQuickLog = (ex: Exercise) => {
    logExercise(ex, 'library')
    setJustLoggedId(ex.id)
    setTimeout(() => {
      setJustLoggedId((prev) => (prev === ex.id ? null : prev))
    }, 1800)
  }

  const resetFilters = () => {
    setSelectedBodyPart('All')
    setDifficulty('All')
    setEquipmentFreeOnly(false)
    setSearchQuery('')
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-lime-400/10 border border-lime-400/25 text-lime-400 text-xs font-semibold mb-2">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Train by Body Part • Home-First</span>
          </div>
          <h1 className="text-3xl font-bold tracking-tight">Exercise Library</h1>
          <p className="text-sm text-[var(--ff-muted)] mt-1">
            {EXERCISES.length} home-ready movements across all 12 muscle groups
            with kinetic form cues and variations.
          </p>
        </div>

        {/* Search */}
        <div className="relative w-full md:w-72">
          <Search className="w-4 h-4 text-[var(--ff-muted)] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search exercise or muscle..."
            aria-label="Search exercises"
            className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-white/5 border border-[var(--ff-border)] focus:border-lime-400/60 focus:outline-none text-sm"
          />
        </div>
      </div>

      {/* 12 Body Part Selector */}
      <div className="flex flex-wrap gap-2" role="tablist" aria-label="Body part filter">
        <button
          type="button"
          onClick={() => setSelectedBodyPart('All')}
          className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition cursor-pointer ${
            selectedBodyPart === 'All'
              ? 'bg-lime-400 text-black'
              : 'bg-white/5 border border-[var(--ff-border)] text-[var(--ff-muted)] hover:text-[var(--ff-text)]'
          }`}
        >
          All Muscles ({EXERCISES.length})
        </button>
        {BODY_PARTS.map((part) => {
          const active = selectedBodyPart === part
          return (
            <button
              key={part}
              type="button"
              onClick={() => setSelectedBodyPart(part)}
              className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition cursor-pointer ${
                active
                  ? 'bg-lime-400 text-black shadow-[0_0_16px_rgba(163,230,53,0.3)]'
                  : 'bg-white/5 border border-[var(--ff-border)] text-[var(--ff-muted)] hover:text-[var(--ff-text)] hover:border-white/20'
              }`}
            >
              {part}
            </button>
          )
        })}
      </div>

      {/* Difficulty + Equipment-Free Filters */}
      <GlassCard className="p-4 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold text-[var(--ff-muted)] flex items-center gap-1.5 mr-1">
            <Filter className="w-3.5 h-3.5 text-lime-400" />
            Difficulty:
          </span>
          {DIFFICULTIES.map((lvl) => (
            <button
              key={lvl}
              type="button"
              onClick={() => setDifficulty(lvl)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
                difficulty === lvl
                  ? 'bg-lime-400/20 text-lime-300 border border-lime-400/40'
                  : 'bg-white/5 text-[var(--ff-muted)] hover:bg-white/10 border border-transparent'
              }`}
            >
              {lvl}
            </button>
          ))}
        </div>

        <label className="inline-flex items-center gap-2.5 text-xs font-semibold cursor-pointer select-none">
          <input
            type="checkbox"
            checked={equipmentFreeOnly}
            onChange={(e) => setEquipmentFreeOnly(e.target.checked)}
            className="w-4 h-4 accent-lime-400 rounded cursor-pointer"
          />
          <span>Equipment-free only</span>
        </label>
      </GlassCard>

      {/* Results Grid */}
      {filtered.length === 0 ? (
        <GlassCard className="p-10 text-center">
          <p className="text-lg font-semibold">No exercises match those filters.</p>
          <p className="text-sm text-[var(--ff-muted)] mt-1">
            Try clearing your search query or switching difficulty/body part.
          </p>
          <button
            type="button"
            onClick={resetFilters}
            className="mt-4 px-4 py-2 rounded-xl bg-lime-400 text-black text-sm font-semibold cursor-pointer"
          >
            Reset Filters
          </button>
        </GlassCard>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {filtered.map((ex) => {
            const isJustLogged = justLoggedId === ex.id
            return (
              <GlassCard
                key={ex.id}
                interactive
                onClick={() => setActiveExercise(ex)}
                className="flex flex-col justify-between gap-4"
              >
                <div className="space-y-3">
                  <ExerciseVisual
                    exerciseId={ex.id}
                    motionType={ex.demoMotion}
                    compact
                    label={ex.name}
                  />

                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-lime-400/15 text-lime-400 border border-lime-400/25">
                      {ex.difficulty}
                    </span>
                    <span className="text-[11px] text-[var(--ff-muted)]">
                      {ex.equipmentFree ? 'No Equipment' : ex.equipment[0]}
                    </span>
                  </div>

                  <div>
                    <h3 className="text-lg font-bold leading-snug">{ex.name}</h3>
                    <p className="text-xs text-[var(--ff-muted)] mt-1">
                      Targets: {ex.targetedMuscles.slice(0, 3).join(', ')}
                    </p>
                  </div>
                </div>

                <div className="pt-3 border-t border-[var(--ff-border)] flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-lime-400">
                    {ex.setsReps}
                  </span>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation()
                        handleQuickLog(ex)
                      }}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition flex items-center gap-1 cursor-pointer ${
                        isJustLogged
                          ? 'bg-emerald-400 text-black'
                          : 'bg-white/10 hover:bg-lime-400 hover:text-black'
                      }`}
                    >
                      <Check className="w-3.5 h-3.5" />
                      <span>{isJustLogged ? 'Logged' : 'Log'}</span>
                    </button>
                  </div>
                </div>
              </GlassCard>
            )
          })}
        </div>
      )}

      {activeExercise && (
        <ExerciseDetailModal
          exercise={activeExercise}
          onClose={() => setActiveExercise(null)}
          onLogComplete={(ex) => logExercise(ex, 'library')}
        />
      )}
    </div>
  )
}
