import { motion } from 'framer-motion'
import {
  AlertTriangle,
  ArrowDownRight,
  ArrowUpRight,
  CheckCircle2,
  Clock,
  Flame,
  Layers,
  Sparkles,
  X,
} from 'lucide-react'
import { useState } from 'react'
import type { Exercise } from '../../types/fitness'
import { ExerciseVisual } from '../common/ExerciseVisual'

interface ExerciseDetailModalProps {
  exercise: Exercise
  onClose: () => void
  onLogComplete: (exercise: Exercise) => void
}

export function ExerciseDetailModal({
  exercise,
  onClose,
  onLogComplete,
}: ExerciseDetailModalProps) {
  const [logged, setLogged] = useState(false)

  const handleLog = () => {
    onLogComplete(exercise)
    setLogged(true)
    setTimeout(() => setLogged(false), 2200)
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-labelledby="exercise-detail-title"
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.96, y: 12 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.96, y: 12 }}
        className="w-full max-w-3xl max-h-[90vh] overflow-y-auto glass-panel rounded-2xl p-6 shadow-2xl border border-lime-400/25"
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-4 mb-5">
          <div>
            <div className="flex flex-wrap items-center gap-2 mb-2">
              <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-lime-400/15 text-lime-400 border border-lime-400/30">
                {exercise.bodyPart}
              </span>
              <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-white/10">
                {exercise.difficulty}
              </span>
              <span className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-emerald-400/15 text-emerald-300 border border-emerald-400/25">
                {exercise.equipmentFree
                  ? 'Equipment-Free'
                  : exercise.equipment.join(', ')}
              </span>
            </div>
            <h2 id="exercise-detail-title" className="text-2xl font-bold">
              {exercise.name}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close exercise details"
            className="p-2 rounded-xl bg-white/5 hover:bg-white/10 transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Visual + Key Prescription */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5 mb-6">
          <ExerciseVisual
            exerciseId={exercise.id}
            motionType={exercise.demoMotion}
            label={exercise.name}
          />

          <div className="space-y-3">
            <div className="p-3.5 rounded-xl bg-white/5 border border-[var(--ff-border)]">
              <div className="text-xs text-[var(--ff-muted)] uppercase tracking-wider">
                Recommended Volume
              </div>
              <div className="text-lg font-bold text-lime-400 mt-0.5">
                {exercise.setsReps}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="p-3 rounded-xl bg-white/5 border border-[var(--ff-border)] flex items-center gap-2.5">
                <Clock className="w-4 h-4 text-lime-400" />
                <div>
                  <div className="text-[11px] text-[var(--ff-muted)]">Duration</div>
                  <div className="text-sm font-semibold">
                    ~{exercise.estimatedMinutes} min
                  </div>
                </div>
              </div>
              <div className="p-3 rounded-xl bg-white/5 border border-[var(--ff-border)] flex items-center gap-2.5">
                <Flame className="w-4 h-4 text-amber-400" />
                <div>
                  <div className="text-[11px] text-[var(--ff-muted)]">Est. Burn</div>
                  <div className="text-sm font-semibold">
                    ~{exercise.estimatedCalories} kcal
                  </div>
                </div>
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-white/5 border border-[var(--ff-border)]">
              <div className="text-xs text-[var(--ff-muted)] uppercase tracking-wider mb-1.5 flex items-center gap-1.5">
                <Layers className="w-3.5 h-3.5 text-lime-400" />
                <span>Targeted Muscles</span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {exercise.targetedMuscles.map((muscle) => (
                  <span
                    key={muscle}
                    className="text-xs px-2 py-0.5 rounded-md bg-white/10"
                  >
                    {muscle}
                  </span>
                ))}
              </div>
            </div>

            <div className="p-3 rounded-xl bg-white/5 border border-[var(--ff-border)] text-xs">
              <span className="text-[var(--ff-muted)]">Equipment: </span>
              <span className="font-medium">{exercise.equipment.join(', ')}</span>
            </div>
          </div>
        </div>

        {/* Instructions & Mistakes */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5 mb-6">
          <div className="p-4 rounded-xl bg-white/5 border border-[var(--ff-border)]">
            <h3 className="text-sm font-bold uppercase tracking-wider text-lime-400 mb-3">
              Proper Execution
            </h3>
            <ol className="space-y-2 text-sm text-[var(--ff-text)]">
              {exercise.instructions.map((step, i) => (
                <li key={i} className="flex gap-2.5">
                  <span className="w-5 h-5 rounded-full bg-lime-400/20 text-lime-400 text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">
                    {i + 1}
                  </span>
                  <span>{step}</span>
                </li>
              ))}
            </ol>
          </div>

          <div className="space-y-4">
            <div className="p-4 rounded-xl bg-rose-500/5 border border-rose-500/20">
              <h3 className="text-sm font-bold uppercase tracking-wider text-rose-400 mb-2.5 flex items-center gap-1.5">
                <AlertTriangle className="w-4 h-4" />
                <span>Common Mistakes</span>
              </h3>
              <ul className="space-y-1.5 text-sm">
                {exercise.commonMistakes.map((mistake, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <span className="text-rose-400 mt-1">•</span>
                    <span>{mistake}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="p-4 rounded-xl bg-emerald-500/5 border border-emerald-500/20">
              <h3 className="text-sm font-bold uppercase tracking-wider text-emerald-400 mb-2.5 flex items-center gap-1.5">
                <Sparkles className="w-4 h-4" />
                <span>Key Benefits</span>
              </h3>
              <ul className="space-y-1.5 text-sm">
                {exercise.benefits.map((benefit, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <span className="text-emerald-400 mt-1">•</span>
                    <span>{benefit}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>

        {/* Variations */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-6">
          <div className="p-3.5 rounded-xl bg-white/5 border border-[var(--ff-border)]">
            <div className="text-xs text-[var(--ff-muted)] flex items-center gap-1.5 mb-1">
              <ArrowDownRight className="w-3.5 h-3.5 text-cyan-400" />
              <span>Easier Variation</span>
            </div>
            <div className="text-sm font-medium">{exercise.easierVariation}</div>
          </div>
          <div className="p-3.5 rounded-xl bg-white/5 border border-[var(--ff-border)]">
            <div className="text-xs text-[var(--ff-muted)] flex items-center gap-1.5 mb-1">
              <ArrowUpRight className="w-3.5 h-3.5 text-lime-400" />
              <span>Harder Variation</span>
            </div>
            <div className="text-sm font-medium">{exercise.harderVariation}</div>
          </div>
        </div>

        {/* Action Footer */}
        <div className="flex flex-wrap items-center justify-end gap-3 pt-4 border-t border-[var(--ff-border)]">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2.5 rounded-xl border border-[var(--ff-border)] hover:bg-white/5 text-sm font-medium cursor-pointer"
          >
            Close
          </button>
          <button
            type="button"
            onClick={handleLog}
            className="px-5 py-2.5 rounded-xl bg-lime-400 text-black font-semibold text-sm hover:bg-lime-300 transition flex items-center gap-2 cursor-pointer"
          >
            <CheckCircle2 className="w-4 h-4" />
            <span>
              {logged ? 'Logged to Today’s Progress!' : 'Mark Exercise Completed'}
            </span>
          </button>
        </div>
      </motion.div>
    </div>
  )
}
