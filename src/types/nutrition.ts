export type FuelScanTab =
  | 'scanner'
  | 'barcode'
  | 'diary'
  | 'dashboard'
  | 'history'

export type MealCategory =
  | 'Breakfast'
  | 'Lunch'
  | 'Evening Snacks'
  | 'Dinner'

export type FoodCategory =
  | 'Protein & Eggs'
  | 'Grains & Bread'
  | 'Indian Meals'
  | 'Dairy'
  | 'Fruits & Veg'
  | 'Nuts & Seeds'
  | 'Packaged'
  | 'Custom'

export type CookingMethod =
  | 'As Prepared / Raw'
  | 'Boiled / Steamed'
  | 'Grilled / Roasted (Minimal Oil)'
  | 'Pan-Fried / Tava (Light Oil +40 kcal)'
  | 'Rich Gravy / Ghee (+85 kcal)'

export interface NutrientProfile {
  // Macronutrients
  caloriesKcal: number | null
  proteinG: number | null
  carbsG: number | null
  fatG: number | null
  fiberG: number | null
  sugarG: number | null
  saturatedFatG: number | null
  // Micronutrients
  ironMg: number | null
  calciumMg: number | null
  potassiumMg: number | null
  magnesiumMg: number | null
  zincMg: number | null
  sodiumMg: number | null
  vitaminAMcg: number | null
  vitaminB12Mcg: number | null
  vitaminCMg: number | null
  vitaminDMcg: number | null
}

export type FoodDataSource =
  | 'USDA / IFCT Reference'
  | 'Open Food Facts'
  | 'USDA FoodData Central'
  | 'Custom Entry'

export interface FoodItem {
  id: string
  name: string
  brand?: string
  barcode?: string
  category: FoodCategory
  servingSizeGrams: number
  servingLabel: string
  per100g: NutrientProfile
  ingredients?: string
  allergens?: string
  isMixedDish?: boolean
  dataSource: FoodDataSource
}

export type EstimationConfidence =
  | 'High (Verified Database / Barcode)'
  | 'Medium (User-Confirmed Estimate)'
  | 'Low (Custom / Rough Portion)'

export interface FoodDiaryEntry {
  id: string
  dateKey: string // YYYY-MM-DD
  mealCategory: MealCategory
  foodName: string
  brand?: string
  category: FoodCategory
  servingGrams: number
  servingLabel: string
  nutrients: NutrientProfile
  per100g: NutrientProfile
  photoDataUrl?: string
  dataSource: FoodDataSource
  confidence: EstimationConfidence
  cookingMethod?: CookingMethod
  notes?: string
  createdAt: string
}

export interface NutritionGoals {
  caloriesTarget: number
  proteinTargetG: number
  carbsTargetG: number
  fatTargetG: number
  fiberTargetG: number
  ironTargetMg: number
  calciumTargetMg: number
}

export interface RecognizedFoodCandidate {
  food: FoodItem
  matchScore: number // 0..1
  matchedLabel: string
}
