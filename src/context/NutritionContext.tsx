import React, {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react'
import type {
  CookingMethod,
  EstimationConfidence,
  FoodDiaryEntry,
  FoodItem,
  MealCategory,
  NutritionGoals,
} from '../types/nutrition'
import {
  createDefaultFuelScanWorkspace,
  loadFuelScanWorkspace,
  sanitizeNutritionGoals,
  saveFuelScanWorkspace,
  type FuelScanWorkspaceData,
} from '../utils/nutritionDb'
import { scaleNutrients } from '../utils/nutritionInsights'
import { getTodayDateKey } from '../utils/stats'

interface AddDiaryEntryPayload {
  food: FoodItem
  mealCategory: MealCategory
  dateKey?: string
  servingGrams: number
  servingLabel?: string
  cookingMethod?: CookingMethod
  confidence: EstimationConfidence
  photoDataUrl?: string
  notes?: string
}

interface NutritionContextValue {
  data: FuelScanWorkspaceData
  hydrated: boolean
  addDiaryEntry: (payload: AddDiaryEntryPayload) => FoodDiaryEntry
  updateDiaryEntryServing: (
    entryId: string,
    newServingGrams: number,
    cookingMethod?: CookingMethod
  ) => void
  deleteDiaryEntry: (entryId: string) => void
  deleteEntryPhoto: (entryId: string) => void
  addCustomFood: (food: FoodItem) => void
  updateGoals: (patch: Partial<NutritionGoals>) => void
  hydrateFromCloud: (nextData: FuelScanWorkspaceData) => void
}

const NutritionContext = createContext<NutritionContextValue | null>(null)

export function NutritionProvider({ children }: { children: React.ReactNode }) {
  const [data, setData] = useState<FuelScanWorkspaceData>(() =>
    createDefaultFuelScanWorkspace()
  )
  const [hydrated, setHydrated] = useState(false)

  useEffect(() => {
    let active = true
    loadFuelScanWorkspace().then((loaded) => {
      if (!active) return
      setData(loaded)
      setHydrated(true)
    })
    return () => {
      active = false
    }
  }, [])

  useEffect(() => {
    if (!hydrated) return
    saveFuelScanWorkspace(data)
  }, [data, hydrated])

  const value = useMemo<NutritionContextValue>(() => {
    return {
      data,
      hydrated,

      addDiaryEntry: (payload) => {
        const grams = Math.max(1, payload.servingGrams)
        const scaled = scaleNutrients(
          payload.food.per100g,
          grams,
          payload.cookingMethod
        )
        const entry: FoodDiaryEntry = {
          id: `meal-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          dateKey: payload.dateKey ?? getTodayDateKey(),
          mealCategory: payload.mealCategory,
          foodName: payload.food.name,
          brand: payload.food.brand,
          category: payload.food.category,
          servingGrams: grams,
          servingLabel: payload.servingLabel ?? `${grams}g`,
          nutrients: scaled,
          per100g: payload.food.per100g,
          photoDataUrl: payload.photoDataUrl,
          dataSource: payload.food.dataSource,
          confidence: payload.confidence,
          cookingMethod: payload.cookingMethod,
          notes: payload.notes,
          createdAt: new Date().toISOString(),
        }

        setData((prev) => ({
          ...prev,
          entries: [entry, ...prev.entries],
        }))
        return entry
      },

      updateDiaryEntryServing: (entryId, newServingGrams, cookingMethod) => {
        const safeGrams = Math.max(1, newServingGrams)
        setData((prev) => ({
          ...prev,
          entries: prev.entries.map((e) => {
            if (e.id !== entryId) return e
            const method = cookingMethod ?? e.cookingMethod
            return {
              ...e,
              servingGrams: safeGrams,
              servingLabel: `${safeGrams}g`,
              cookingMethod: method,
              nutrients: scaleNutrients(e.per100g, safeGrams, method),
            }
          }),
        }))
      },

      deleteDiaryEntry: (entryId) => {
        setData((prev) => ({
          ...prev,
          entries: prev.entries.filter((e) => e.id !== entryId),
        }))
      },

      deleteEntryPhoto: (entryId) => {
        setData((prev) => ({
          ...prev,
          entries: prev.entries.map((e) =>
            e.id === entryId ? { ...e, photoDataUrl: undefined } : e
          ),
        }))
      },

      addCustomFood: (food) => {
        setData((prev) => ({
          ...prev,
          customFoods: [food, ...prev.customFoods],
        }))
      },

      updateGoals: (patch) => {
        setData((prev) => ({
          ...prev,
          goals: sanitizeNutritionGoals({ ...prev.goals, ...patch }),
        }))
      },

      hydrateFromCloud: (nextData) => {
        setData(nextData)
      },
    }
  }, [data, hydrated])

  return (
    <NutritionContext.Provider value={value}>
      {children}
    </NutritionContext.Provider>
  )
}

export function useNutrition() {
  const ctx = useContext(NutritionContext)
  if (!ctx) throw new Error('useNutrition must be used inside NutritionProvider')
  return ctx
}
