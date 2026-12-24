import { History, ImageOff, Trash2 } from 'lucide-react'
import { useMemo } from 'react'
import { useNutrition } from '../../context/NutritionContext'
import { sumNutrients } from '../../utils/nutritionInsights'
import { GlassCard } from '../common/GlassCard'

export function MealHistoryView() {
  const { data, deleteDiaryEntry, deleteEntryPhoto } = useNutrition()

  const groupedDays = useMemo(() => {
    const map = new Map<string, typeof data.entries>()
    for (const entry of data.entries) {
      const list = map.get(entry.dateKey) ?? []
      list.push(entry)
      map.set(entry.dateKey, list)
    }
    return Array.from(map.entries()).sort((a, b) => b[0].localeCompare(a[0]))
  }, [data.entries])

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold tracking-tight flex items-center gap-2">
          <History className="w-5 h-5 text-lime-400" />
          <span>Meal History</span>
        </h2>
        <p className="text-xs text-[var(--ff-muted)] mt-0.5">
          Review previous days of logged meals, photos, and delete stored
          nutrition history anytime.
        </p>
      </div>

      {groupedDays.length === 0 ? (
        <GlassCard className="p-8 text-center space-y-2">
          <p className="text-sm font-semibold">No meal history recorded yet.</p>
          <p className="text-xs text-[var(--ff-muted)]">
            Scan a meal, scan a barcode, or log foods in your Food Diary to
            build multi-day history.
          </p>
        </GlassCard>
      ) : (
        <div className="space-y-4">
          {groupedDays.map(([dateKey, entries]) => {
            const totals = sumNutrients(entries)
            return (
              <GlassCard key={dateKey} className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[var(--ff-border)]">
                  <div className="font-bold text-base">{dateKey}</div>
                  <div className="text-xs font-semibold text-lime-400">
                    {totals.caloriesKcal ?? 0} kcal • Protein{' '}
                    {totals.proteinG ?? 0}g • Carbs {totals.carbsG ?? 0}g • Fat{' '}
                    {totals.fatG ?? 0}g
                  </div>
                </div>

                <div className="space-y-2">
                  {entries.map((entry) => (
                    <div
                      key={entry.id}
                      className="flex flex-wrap items-center justify-between gap-3 p-2.5 rounded-xl bg-white/5 text-xs"
                    >
                      <div className="flex items-center gap-3">
                        {entry.photoDataUrl && (
                          <img
                            src={entry.photoDataUrl}
                            alt={entry.foodName}
                            className="w-10 h-10 rounded-lg object-cover"
                          />
                        )}
                        <div>
                          <div className="font-bold">
                            {entry.foodName} ({entry.servingGrams}g)
                          </div>
                          <div className="text-[11px] text-[var(--ff-muted)]">
                            {entry.mealCategory} • {entry.dataSource} •{' '}
                            {entry.nutrients.caloriesKcal ?? 'N/A'} kcal
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        {entry.photoDataUrl && (
                          <button
                            type="button"
                            onClick={() => deleteEntryPhoto(entry.id)}
                            title="Delete photo"
                            className="p-1.5 text-[var(--ff-muted)] hover:text-amber-300 cursor-pointer"
                          >
                            <ImageOff className="w-3.5 h-3.5" />
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => deleteDiaryEntry(entry.id)}
                          aria-label={`Delete history ${entry.foodName}`}
                          className="p-1.5 text-[var(--ff-muted)] hover:text-rose-400 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </GlassCard>
            )
          })}
        </div>
      )}
    </div>
  )
}
