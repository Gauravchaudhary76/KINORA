import {
  BookOpen,
  ImageOff,
  Plus,
  Search,
  Trash2,
} from 'lucide-react'
import { useMemo, useState } from 'react'
import { useNutrition } from '../../context/NutritionContext'
import type { FoodItem, MealCategory } from '../../types/nutrition'
import { searchLocalFoodDatabase } from '../../utils/nutritionApi'
import { EMPTY_NUTRIENTS, sumNutrients } from '../../utils/nutritionInsights'
import { getTodayDateKey } from '../../utils/stats'
import { GlassCard } from '../common/GlassCard'

const MEALS: MealCategory[] = [
  'Breakfast',
  'Lunch',
  'Evening Snacks',
  'Dinner',
]

export function FoodDiaryView() {
  const {
    data,
    addDiaryEntry,
    updateDiaryEntryServing,
    deleteDiaryEntry,
    deleteEntryPhoto,
    addCustomFood,
  } = useNutrition()

  const [selectedDate, setSelectedDate] = useState(getTodayDateKey())
  const [addingMeal, setAddingMeal] = useState<MealCategory | null>(null)
  const [searchQuery, setSearchQuery] = useState('')
  const [quickGrams, setQuickGrams] = useState(100)

  // Custom meal builder
  const [showCustomForm, setShowCustomForm] = useState(false)
  const [customName, setCustomName] = useState('')
  const [customKcal, setCustomKcal] = useState(250)
  const [customProtein, setCustomProtein] = useState(15)
  const [customCarbs, setCustomCarbs] = useState(25)
  const [customFat, setCustomFat] = useState(8)

  const dayEntries = useMemo(
    () => data.entries.filter((e) => e.dateKey === selectedDate),
    [data.entries, selectedDate]
  )

  const dailyTotals = useMemo(() => sumNutrients(dayEntries), [dayEntries])

  const searchResults = useMemo(
    () => searchLocalFoodDatabase(searchQuery, data.customFoods),
    [searchQuery, data.customFoods]
  )

  const handleCreateCustomFood = (e: React.FormEvent) => {
    e.preventDefault()
    if (!customName.trim() || !addingMeal) return
    const food: FoodItem = {
      id: `custom-${Date.now()}`,
      name: customName.trim(),
      category: 'Custom',
      servingSizeGrams: 100,
      servingLabel: '100g',
      dataSource: 'Custom Entry',
      per100g: {
        ...EMPTY_NUTRIENTS,
        caloriesKcal: customKcal,
        proteinG: customProtein,
        carbsG: customCarbs,
        fatG: customFat,
      },
    }
    addCustomFood(food)
    addDiaryEntry({
      food,
      mealCategory: addingMeal,
      dateKey: selectedDate,
      servingGrams: 100,
      servingLabel: '100g',
      confidence: 'Low (Custom / Rough Portion)',
    })
    setCustomName('')
    setShowCustomForm(false)
    setAddingMeal(null)
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight flex items-center gap-2">
            <BookOpen className="w-5 h-5 text-lime-400" />
            <span>Daily Food Diary</span>
          </h2>
          <p className="text-xs text-[var(--ff-muted)] mt-0.5">
            Track meals across Breakfast, Lunch, Evening Snacks, and Dinner.
          </p>
        </div>

        <input
          type="date"
          value={selectedDate}
          onChange={(e) => setSelectedDate(e.target.value)}
          aria-label="Diary date"
          className="px-3.5 py-2 rounded-xl bg-black/40 border border-[var(--ff-border)] text-xs font-semibold"
        />
      </div>

      {/* Daily Totals Strip */}
      <GlassCard glow className="grid grid-cols-2 sm:grid-cols-5 gap-3 p-4">
        <div>
          <div className="text-[10px] uppercase text-[var(--ff-muted)]">
            Calories
          </div>
          <div className="text-xl font-extrabold text-lime-400">
            {dailyTotals.caloriesKcal ?? 0} kcal
          </div>
        </div>
        <div>
          <div className="text-[10px] uppercase text-[var(--ff-muted)]">
            Protein
          </div>
          <div className="text-xl font-bold">
            {dailyTotals.proteinG ?? 0} g
          </div>
        </div>
        <div>
          <div className="text-[10px] uppercase text-[var(--ff-muted)]">
            Carbs
          </div>
          <div className="text-xl font-bold">{dailyTotals.carbsG ?? 0} g</div>
        </div>
        <div>
          <div className="text-[10px] uppercase text-[var(--ff-muted)]">Fat</div>
          <div className="text-xl font-bold">{dailyTotals.fatG ?? 0} g</div>
        </div>
        <div>
          <div className="text-[10px] uppercase text-[var(--ff-muted)]">
            Fibre
          </div>
          <div className="text-xl font-bold">{dailyTotals.fiberG ?? 0} g</div>
        </div>
      </GlassCard>

      {/* Quick Add Drawer */}
      {addingMeal && (
        <GlassCard className="space-y-4 border-lime-400/35">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold">
              Add Food to <span className="text-lime-400">{addingMeal}</span>
            </h3>
            <button
              type="button"
              onClick={() => setAddingMeal(null)}
              className="text-xs text-[var(--ff-muted)] hover:underline cursor-pointer"
            >
              Close
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-2 relative">
              <Search className="w-4 h-4 text-[var(--ff-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search food database (eggs, chapati, dal, paneer...)"
                className="w-full pl-9 pr-3 py-2 rounded-xl bg-black/40 border border-[var(--ff-border)] text-xs"
              />
            </div>
            <label className="flex items-center gap-2 text-xs">
              <span>Serving (g):</span>
              <input
                type="number"
                min={10}
                value={quickGrams}
                onChange={(e) =>
                  setQuickGrams(Math.max(1, Number(e.target.value) || 100))
                }
                className="w-20 px-2.5 py-2 rounded-xl bg-black/40 border border-[var(--ff-border)] text-xs font-bold"
              />
            </label>
          </div>

          <div className="max-h-48 overflow-y-auto space-y-1.5">
            {searchResults.slice(0, 10).map((food) => (
              <div
                key={food.id}
                className="flex items-center justify-between p-2.5 rounded-xl bg-white/5 border border-[var(--ff-border)] text-xs"
              >
                <div>
                  <div className="font-bold">{food.name}</div>
                  <div className="text-[11px] text-[var(--ff-muted)]">
                    {food.per100g.caloriesKcal ?? 'N/A'} kcal • P{' '}
                    {food.per100g.proteinG ?? 'N/A'}g / 100g
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    addDiaryEntry({
                      food,
                      mealCategory: addingMeal,
                      dateKey: selectedDate,
                      servingGrams: quickGrams,
                      servingLabel: `${quickGrams}g`,
                      confidence: 'High (Verified Database / Barcode)',
                    })
                    setAddingMeal(null)
                  }}
                  className="px-3 py-1.5 rounded-lg bg-lime-400 text-black font-bold cursor-pointer"
                >
                  Add
                </button>
              </div>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setShowCustomForm((v) => !v)}
            className="text-xs text-lime-400 font-semibold hover:underline cursor-pointer"
          >
            {showCustomForm ? 'Hide Custom Meal' : '+ Add Custom Meal'}
          </button>

          {showCustomForm && (
            <form
              onSubmit={handleCreateCustomFood}
              className="p-3.5 rounded-xl bg-white/5 border border-[var(--ff-border)] space-y-3"
            >
              <input
                type="text"
                required
                value={customName}
                onChange={(e) => setCustomName(e.target.value)}
                placeholder="Custom meal name (e.g. Homemade Protein Shake)"
                className="w-full px-3 py-2 rounded-lg bg-black/40 border border-[var(--ff-border)] text-xs"
              />
              <div className="grid grid-cols-4 gap-2 text-[10px]">
                <label>
                  kcal/100g
                  <input
                    type="number"
                    value={customKcal}
                    onChange={(e) => setCustomKcal(Number(e.target.value) || 0)}
                    className="w-full mt-0.5 px-2 py-1 rounded bg-black/40 border border-[var(--ff-border)]"
                  />
                </label>
                <label>
                  Protein(g)
                  <input
                    type="number"
                    value={customProtein}
                    onChange={(e) =>
                      setCustomProtein(Number(e.target.value) || 0)
                    }
                    className="w-full mt-0.5 px-2 py-1 rounded bg-black/40 border border-[var(--ff-border)]"
                  />
                </label>
                <label>
                  Carbs(g)
                  <input
                    type="number"
                    value={customCarbs}
                    onChange={(e) =>
                      setCustomCarbs(Number(e.target.value) || 0)
                    }
                    className="w-full mt-0.5 px-2 py-1 rounded bg-black/40 border border-[var(--ff-border)]"
                  />
                </label>
                <label>
                  Fat(g)
                  <input
                    type="number"
                    value={customFat}
                    onChange={(e) => setCustomFat(Number(e.target.value) || 0)}
                    className="w-full mt-0.5 px-2 py-1 rounded bg-black/40 border border-[var(--ff-border)]"
                  />
                </label>
              </div>
              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-lime-400 text-black text-xs font-bold cursor-pointer"
              >
                Save Custom Meal
              </button>
            </form>
          )}
        </GlassCard>
      )}

      {/* Meal Category Sections */}
      <div className="space-y-4">
        {MEALS.map((meal) => {
          const mealEntries = dayEntries.filter((e) => e.mealCategory === meal)
          const mealSum = sumNutrients(mealEntries)
          return (
            <GlassCard key={meal} className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-base font-bold">{meal}</h3>
                  <div className="text-xs text-[var(--ff-muted)]">
                    {mealSum.caloriesKcal ?? 0} kcal • P {mealSum.proteinG ?? 0}g
                    • C {mealSum.carbsG ?? 0}g • F {mealSum.fatG ?? 0}g
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setAddingMeal(meal)}
                  className="px-3 py-1.5 rounded-xl bg-white/10 hover:bg-lime-400 hover:text-black text-xs font-semibold flex items-center gap-1 cursor-pointer transition"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Food</span>
                </button>
              </div>

              {mealEntries.length === 0 ? (
                <div className="text-xs text-[var(--ff-muted)] py-2 border-t border-white/5">
                  No entries logged for {meal} on {selectedDate}.
                </div>
              ) : (
                <div className="space-y-2 pt-2 border-t border-[var(--ff-border)]">
                  {mealEntries.map((entry) => (
                    <div
                      key={entry.id}
                      className="flex flex-wrap items-center justify-between gap-3 p-3 rounded-xl bg-white/5 border border-[var(--ff-border)]"
                    >
                      <div className="flex items-center gap-3">
                        {entry.photoDataUrl && (
                          <img
                            src={entry.photoDataUrl}
                            alt={entry.foodName}
                            className="w-12 h-12 rounded-lg object-cover border border-white/10"
                          />
                        )}
                        <div>
                          <div className="text-sm font-bold">
                            {entry.foodName}
                          </div>
                          <div className="text-[11px] text-[var(--ff-muted)]">
                            {entry.nutrients.caloriesKcal ?? 'N/A'} kcal • P{' '}
                            {entry.nutrients.proteinG ?? 'N/A'}g • C{' '}
                            {entry.nutrients.carbsG ?? 'N/A'}g • F{' '}
                            {entry.nutrients.fatG ?? 'N/A'}g
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <input
                          type="number"
                          min={5}
                          value={entry.servingGrams}
                          onChange={(e) =>
                            updateDiaryEntryServing(
                              entry.id,
                              Math.max(5, Number(e.target.value) || 5)
                            )
                          }
                          aria-label={`${entry.foodName} serving grams`}
                          className="w-16 px-2 py-1 rounded-lg bg-black/40 border border-[var(--ff-border)] text-xs font-bold"
                        />
                        <span className="text-[11px] text-[var(--ff-muted)]">
                          g
                        </span>
                        {entry.photoDataUrl && (
                          <button
                            type="button"
                            onClick={() => deleteEntryPhoto(entry.id)}
                            title="Delete attached photo"
                            className="p-1.5 text-[var(--ff-muted)] hover:text-amber-300 cursor-pointer"
                          >
                            <ImageOff className="w-3.5 h-3.5" />
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => deleteDiaryEntry(entry.id)}
                          aria-label={`Delete ${entry.foodName}`}
                          className="p-1.5 text-[var(--ff-muted)] hover:text-rose-400 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </GlassCard>
          )
        })}
      </div>
    </div>
  )
}
