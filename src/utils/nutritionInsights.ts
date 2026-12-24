import type {
  CookingMethod,
  FoodDiaryEntry,
  NutrientProfile,
  NutritionGoals,
} from '../types/nutrition'

export const EMPTY_NUTRIENTS: NutrientProfile = {
  caloriesKcal: null,
  proteinG: null,
  carbsG: null,
  fatG: null,
  fiberG: null,
  sugarG: null,
  saturatedFatG: null,
  ironMg: null,
  calciumMg: null,
  potassiumMg: null,
  magnesiumMg: null,
  zincMg: null,
  sodiumMg: null,
  vitaminAMcg: null,
  vitaminB12Mcg: null,
  vitaminCMg: null,
  vitaminDMcg: null,
}

export const NUTRIENT_KEYS: (keyof NutrientProfile)[] = [
  'caloriesKcal',
  'proteinG',
  'carbsG',
  'fatG',
  'fiberG',
  'sugarG',
  'saturatedFatG',
  'ironMg',
  'calciumMg',
  'potassiumMg',
  'magnesiumMg',
  'zincMg',
  'sodiumMg',
  'vitaminAMcg',
  'vitaminB12Mcg',
  'vitaminCMg',
  'vitaminDMcg',
]

export const MICRONUTRIENT_DISPLAY: {
  key: keyof NutrientProfile
  label: string
  unit: string
  dailyRef: number
}[] = [
  { key: 'ironMg', label: 'Iron', unit: 'mg', dailyRef: 14 },
  { key: 'calciumMg', label: 'Calcium', unit: 'mg', dailyRef: 1000 },
  { key: 'potassiumMg', label: 'Potassium', unit: 'mg', dailyRef: 3400 },
  { key: 'magnesiumMg', label: 'Magnesium', unit: 'mg', dailyRef: 400 },
  { key: 'zincMg', label: 'Zinc', unit: 'mg', dailyRef: 11 },
  { key: 'sodiumMg', label: 'Sodium', unit: 'mg', dailyRef: 2300 },
  { key: 'vitaminAMcg', label: 'Vitamin A', unit: 'µg', dailyRef: 800 },
  { key: 'vitaminB12Mcg', label: 'Vitamin B12', unit: 'µg', dailyRef: 2.4 },
  { key: 'vitaminCMg', label: 'Vitamin C', unit: 'mg', dailyRef: 80 },
  { key: 'vitaminDMcg', label: 'Vitamin D', unit: 'µg', dailyRef: 15 },
]

function cookingOilBonus(method?: CookingMethod): {
  extraKcal: number
  extraFatG: number
} {
  if (method === 'Pan-Fried / Tava (Light Oil +40 kcal)') {
    return { extraKcal: 40, extraFatG: 4.5 }
  }
  if (method === 'Rich Gravy / Ghee (+85 kcal)') {
    return { extraKcal: 85, extraFatG: 9.5 }
  }
  return { extraKcal: 0, extraFatG: 0 }
}

/**
 * Scales per-100g nutrients to exact serving grams while preserving null for unavailable nutrients.
 */
export function scaleNutrients(
  per100g: NutrientProfile,
  servingGrams: number,
  cookingMethod?: CookingMethod
): NutrientProfile {
  const factor = Math.max(0, servingGrams) / 100
  const scaled: NutrientProfile = { ...EMPTY_NUTRIENTS }

  for (const key of NUTRIENT_KEYS) {
    const val = per100g[key]
    if (val === null || val === undefined || !Number.isFinite(val)) {
      scaled[key] = null
    } else {
      scaled[key] = Number((val * factor).toFixed(1))
    }
  }

  const bonus = cookingOilBonus(cookingMethod)
  if (bonus.extraKcal > 0 && scaled.caloriesKcal !== null) {
    scaled.caloriesKcal = Math.round(scaled.caloriesKcal + bonus.extraKcal)
  }
  if (bonus.extraFatG > 0 && scaled.fatG !== null) {
    scaled.fatG = Number((scaled.fatG + bonus.extraFatG).toFixed(1))
  }

  return scaled
}

/**
 * Sums nutrients across diary entries; keeps a nutrient null if no entry provided a known value.
 */
export function sumNutrients(entries: FoodDiaryEntry[]): NutrientProfile {
  const total: NutrientProfile = { ...EMPTY_NUTRIENTS }

  for (const key of NUTRIENT_KEYS) {
    let seenValid = false
    let sum = 0
    for (const entry of entries) {
      const val = entry.nutrients[key]
      if (val !== null && val !== undefined && Number.isFinite(val)) {
        seenValid = true
        sum += val
      }
    }
    total[key] = seenValid ? Number(sum.toFixed(1)) : null
  }

  return total
}

export function formatNutrientValue(
  val: number | null,
  unit: string
): string {
  if (val === null || val === undefined || !Number.isFinite(val)) {
    return 'N/A'
  }
  return `${val} ${unit}`
}

export interface NutritionSuggestion {
  id: string
  title: string
  message: string
  suggestedFoods: string[]
  tone: 'info' | 'attention'
}

/**
 * Generates non-diagnostic informational nutrition suggestions based on logged intake.
 */
export function generateNutritionSuggestions(
  dailyTotals: NutrientProfile,
  dailyEntries: FoodDiaryEntry[],
  weeklyEntries: FoodDiaryEntry[],
  goals: NutritionGoals
): NutritionSuggestion[] {
  const suggestions: NutritionSuggestion[] = []

  if (dailyEntries.length === 0) {
    suggestions.push({
      id: 'start-logging',
      title: 'Log Today’s Meals for Insights',
      message:
        'Scan a meal, scan a packaged barcode, or add a food in your diary to view macro and micronutrient trends.',
      suggestedFoods: ['Boiled Eggs', 'Dal', 'Paneer', 'Banana', 'Spinach'],
      tone: 'info',
    })
    return suggestions
  }

  const protein = dailyTotals.proteinG ?? 0
  if (protein < goals.proteinTargetG * 0.7) {
    suggestions.push({
      id: 'low-protein',
      title: 'Protein Below Daily Target',
      message: `Estimated protein intake (${protein}g) is currently below your ${goals.proteinTargetG}g target.`,
      suggestedFoods: ['Eggs', 'Paneer', 'Dal', 'Chicken', 'Fish', 'Milk'],
      tone: 'attention',
    })
  }

  const fiber = dailyTotals.fiberG
  if (fiber !== null && fiber < goals.fiberTargetG * 0.45) {
    suggestions.push({
      id: 'low-fiber',
      title: 'Low Estimated Fibre Today',
      message: `You have logged ${fiber}g of dietary fibre today compared to your ${goals.fiberTargetG}g goal.`,
      suggestedFoods: ['Chickpeas', 'Chapati', 'Oats', 'Spinach', 'Apple', 'Nuts'],
      tone: 'attention',
    })
  }

  const iron = dailyTotals.ironMg
  if (iron !== null && iron < goals.ironTargetMg * 0.4) {
    suggestions.push({
      id: 'low-iron',
      title: 'Consider Iron-Rich Foods',
      message: `Recorded iron intake is around ${iron} mg today (target ${goals.ironTargetMg} mg). Note: some packaged items do not report iron.`,
      suggestedFoods: ['Spinach', 'Chickpeas', 'Dal', 'Eggs', 'Almonds'],
      tone: 'info',
    })
  }

  const vegFruitCountWeek = weeklyEntries.filter(
    (e) => e.category === 'Fruits & Veg'
  ).length
  if (weeklyEntries.length >= 4 && vegFruitCountWeek < 3) {
    suggestions.push({
      id: 'low-veg-week',
      title: 'Low Vegetable & Fruit Variety This Week',
      message:
        'Only a few standalone fruit or vegetable servings were logged this week.',
      suggestedFoods: ['Spinach', 'Broccoli', 'Bananas', 'Apple'],
      tone: 'info',
    })
  }

  if (suggestions.length === 0) {
    suggestions.push({
      id: 'balanced-day',
      title: 'Balanced Nutrition Trajectory',
      message:
        'Today’s logged meals cover protein, fibre, and key micronutrients well relative to your targets.',
      suggestedFoods: ['Nuts', 'Curd', 'Bananas'],
      tone: 'info',
    })
  }

  return suggestions
}
