import type {
  FoodDiaryEntry,
  FoodItem,
  NutritionGoals,
} from '../types/nutrition'

export interface FuelScanWorkspaceData {
  entries: FoodDiaryEntry[]
  customFoods: FoodItem[]
  goals: NutritionGoals
}

const DB_NAME = 'fitform_fuelscan_db'
const DB_VERSION = 1
const STORE_NAME = 'fuelscan_state'
const STORE_KEY = 'workspace'
const FALLBACK_KEY = 'fitform_fuelscan_fallback_v1'

export const DEFAULT_NUTRITION_GOALS: NutritionGoals = {
  caloriesTarget: 2200,
  proteinTargetG: 110,
  carbsTargetG: 260,
  fatTargetG: 70,
  fiberTargetG: 30,
  ironTargetMg: 14,
  calciumTargetMg: 1000,
}

export function sanitizeNutritionGoals(
  patch: Partial<NutritionGoals>
): NutritionGoals {
  const merged = { ...DEFAULT_NUTRITION_GOALS, ...patch }
  return {
    // Prevent unsafe restrictive calorie targets
    caloriesTarget: Math.max(1200, Math.round(merged.caloriesTarget)),
    proteinTargetG: Math.max(30, Math.round(merged.proteinTargetG)),
    carbsTargetG: Math.max(50, Math.round(merged.carbsTargetG)),
    fatTargetG: Math.max(25, Math.round(merged.fatTargetG)),
    fiberTargetG: Math.max(15, Math.round(merged.fiberTargetG)),
    ironTargetMg: Math.max(5, Math.round(merged.ironTargetMg)),
    calciumTargetMg: Math.max(400, Math.round(merged.calciumTargetMg)),
  }
}

export function createDefaultFuelScanWorkspace(): FuelScanWorkspaceData {
  return {
    entries: [],
    customFoods: [],
    goals: DEFAULT_NUTRITION_GOALS,
  }
}

function openFuelDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof window === 'undefined' || !('indexedDB' in window)) {
      reject(new Error('IndexedDB unavailable'))
      return
    }
    const req = window.indexedDB.open(DB_NAME, DB_VERSION)
    req.onupgradeneeded = () => {
      const db = req.result
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME)
      }
    }
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error ?? new Error('Failed to open FuelScan DB'))
  })
}

export async function loadFuelScanWorkspace(): Promise<FuelScanWorkspaceData> {
  const defaults = createDefaultFuelScanWorkspace()
  try {
    const db = await openFuelDb()
    const loaded = await new Promise<Partial<FuelScanWorkspaceData> | undefined>(
      (resolve, reject) => {
        const tx = db.transaction(STORE_NAME, 'readonly')
        const store = tx.objectStore(STORE_NAME)
        const getReq = store.get(STORE_KEY)
        getReq.onsuccess = () =>
          resolve(getReq.result as Partial<FuelScanWorkspaceData>)
        getReq.onerror = () => reject(getReq.error)
      }
    )
    db.close()
    if (!loaded) return defaults
    return {
      entries: Array.isArray(loaded.entries) ? loaded.entries : [],
      customFoods: Array.isArray(loaded.customFoods) ? loaded.customFoods : [],
      goals: sanitizeNutritionGoals(loaded.goals ?? {}),
    }
  } catch {
    try {
      const raw = window.localStorage.getItem(FALLBACK_KEY)
      if (!raw) return defaults
      const parsed = JSON.parse(raw) as Partial<FuelScanWorkspaceData>
      return {
        entries: Array.isArray(parsed.entries) ? parsed.entries : [],
        customFoods: Array.isArray(parsed.customFoods) ? parsed.customFoods : [],
        goals: sanitizeNutritionGoals(parsed.goals ?? {}),
      }
    } catch {
      return defaults
    }
  }
}

export async function saveFuelScanWorkspace(
  data: FuelScanWorkspaceData
): Promise<void> {
  try {
    const db = await openFuelDb()
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite')
      const store = tx.objectStore(STORE_NAME)
      store.put(data, STORE_KEY)
      tx.oncomplete = () => resolve()
      tx.onerror = () => reject(tx.error)
    })
    db.close()
  } catch {
    try {
      window.localStorage.setItem(FALLBACK_KEY, JSON.stringify(data))
    } catch {
      // Ignore quota errors gracefully
    }
  }
}
