import { useState } from 'react'
import type { NutrientProfile } from '../../types/nutrition'
import {
  MICRONUTRIENT_DISPLAY,
  formatNutrientValue,
} from '../../utils/nutritionInsights'

interface NutrientBreakdownTableProps {
  servingNutrients: NutrientProfile
  per100gNutrients: NutrientProfile
  servingLabel: string
}

export function NutrientBreakdownTable({
  servingNutrients,
  per100gNutrients,
  servingLabel,
}: NutrientBreakdownTableProps) {
  const [mode, setMode] = useState<'serving' | '100g'>('serving')
  const active = mode === 'serving' ? servingNutrients : per100gNutrients

  const macros: { label: string; value: number | null; unit: string }[] = [
    { label: 'Calories', value: active.caloriesKcal, unit: 'kcal' },
    { label: 'Protein', value: active.proteinG, unit: 'g' },
    { label: 'Carbohydrates', value: active.carbsG, unit: 'g' },
    { label: 'Total Fat', value: active.fatG, unit: 'g' },
    { label: 'Dietary Fibre', value: active.fiberG, unit: 'g' },
    { label: 'Sugar', value: active.sugarG, unit: 'g' },
    { label: 'Saturated Fat', value: active.saturatedFatG, unit: 'g' },
  ]

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-semibold uppercase tracking-wider text-lime-400">
          Nutritional Breakdown
        </span>
        <div className="inline-flex rounded-xl bg-white/5 p-1 border border-[var(--ff-border)] text-xs">
          <button
            type="button"
            onClick={() => setMode('serving')}
            className={`px-3 py-1 rounded-lg font-semibold cursor-pointer ${
              mode === 'serving'
                ? 'bg-lime-400 text-black'
                : 'text-[var(--ff-muted)]'
            }`}
          >
            Serving ({servingLabel})
          </button>
          <button
            type="button"
            onClick={() => setMode('100g')}
            className={`px-3 py-1 rounded-lg font-semibold cursor-pointer ${
              mode === '100g'
                ? 'bg-lime-400 text-black'
                : 'text-[var(--ff-muted)]'
            }`}
          >
            Per 100g
          </button>
        </div>
      </div>

      {/* Macronutrients */}
      <div>
        <div className="text-[11px] uppercase tracking-wider text-[var(--ff-muted)] mb-2">
          Macronutrients
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          {macros.map((m) => (
            <div
              key={m.label}
              className="p-2.5 rounded-xl bg-white/5 border border-[var(--ff-border)]"
            >
              <div className="text-[10px] text-[var(--ff-muted)]">{m.label}</div>
              <div className="text-sm font-bold mt-0.5">
                {formatNutrientValue(m.value, m.unit)}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Micronutrients */}
      <div>
        <div className="text-[11px] uppercase tracking-wider text-[var(--ff-muted)] mb-2">
          Micronutrients (N/A = not reported by source)
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
          {MICRONUTRIENT_DISPLAY.map((micro) => {
            const val = active[micro.key]
            return (
              <div
                key={micro.key}
                className="p-2.5 rounded-xl bg-white/5 border border-[var(--ff-border)]"
              >
                <div className="text-[10px] text-[var(--ff-muted)]">
                  {micro.label}
                </div>
                <div
                  className={`text-xs font-bold mt-0.5 ${
                    val === null ? 'text-[var(--ff-muted)]' : 'text-emerald-300'
                  }`}
                >
                  {val === null ? 'N/A' : `${val} ${micro.unit}`}
                </div>
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}
