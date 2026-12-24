import { FOOD_DATABASE } from '../data/foodDatabase'
import type { FoodItem, NutrientProfile } from '../types/nutrition'
import { EMPTY_NUTRIENTS } from './nutritionInsights'

function numOrNull(val: unknown): number | null {
  if (typeof val === 'number' && Number.isFinite(val)) return Number(val.toFixed(2))
  if (typeof val === 'string' && val.trim() !== '') {
    const parsed = Number(val)
    if (Number.isFinite(parsed)) return Number(parsed.toFixed(2))
  }
  return null
}

function mapOffNutriments(n: Record<string, unknown>): NutrientProfile {
  const kcal =
    numOrNull(n['energy-kcal_100g']) ??
    numOrNull(n['energy-kcal']) ??
    (numOrNull(n['energy_100g']) !== null
      ? Math.round((numOrNull(n['energy_100g']) as number) / 4.184)
      : null)

  // Open Food Facts often reports sodium in grams (convert g -> mg)
  const sodiumG = numOrNull(n['sodium_100g'])
  const ironG = numOrNull(n['iron_100g'])
  const calciumG = numOrNull(n['calcium_100g'])
  const potassiumG = numOrNull(n['potassium_100g'])
  const magnesiumG = numOrNull(n['magnesium_100g'])
  const zincG = numOrNull(n['zinc_100g'])
  const vitCG = numOrNull(n['vitamin-c_100g'])

  return {
    ...EMPTY_NUTRIENTS,
    caloriesKcal: kcal,
    proteinG: numOrNull(n['proteins_100g']),
    carbsG: numOrNull(n['carbohydrates_100g']),
    fatG: numOrNull(n['fat_100g']),
    fiberG: numOrNull(n['fiber_100g']),
    sugarG: numOrNull(n['sugars_100g']),
    saturatedFatG: numOrNull(n['saturated-fat_100g']),
    sodiumMg: sodiumG !== null ? Math.round(sodiumG * 1000) : null,
    ironMg: ironG !== null ? Number((ironG * 1000).toFixed(2)) : null,
    calciumMg: calciumG !== null ? Math.round(calciumG * 1000) : null,
    potassiumMg: potassiumG !== null ? Math.round(potassiumG * 1000) : null,
    magnesiumMg: magnesiumG !== null ? Math.round(magnesiumG * 1000) : null,
    zincMg: zincG !== null ? Number((zincG * 1000).toFixed(2)) : null,
    vitaminCMg: vitCG !== null ? Number((vitCG * 1000).toFixed(1)) : null,
    vitaminAMcg:
      numOrNull(n['vitamin-a_100g']) !== null
        ? Math.round((numOrNull(n['vitamin-a_100g']) as number) * 1e6)
        : null,
    vitaminB12Mcg:
      numOrNull(n['vitamin-b12_100g']) !== null
        ? Number(((numOrNull(n['vitamin-b12_100g']) as number) * 1e6).toFixed(2))
        : null,
    vitaminDMcg:
      numOrNull(n['vitamin-d_100g']) !== null
        ? Number(((numOrNull(n['vitamin-d_100g']) as number) * 1e6).toFixed(2))
        : null,
  }
}

export async function lookupBarcodeOpenFoodFacts(
  barcode: string
): Promise<{ found: boolean; item?: FoodItem; error?: string }> {
  const cleaned = barcode.replace(/[^0-9]/g, '')
  if (cleaned.length < 6) {
    return { found: false, error: 'Enter a valid numeric barcode (6+ digits).' }
  }

  try {
    const res = await fetch(
      `https://world.openfoodfacts.org/api/v2/product/${encodeURIComponent(cleaned)}.json`
    )
    if (!res.ok) {
      return { found: false, error: `Open Food Facts returned HTTP ${res.status}` }
    }
    const json = (await res.json()) as {
      status?: number
      product?: Record<string, unknown>
    }
    if (json.status !== 1 || !json.product) {
      return { found: false }
    }

    const p = json.product
    const name =
      (p.product_name as string) ||
      (p.generic_name as string) ||
      `Packaged Item #${cleaned}`
    const brand = (p.brands as string) || undefined
    const servingQty = numOrNull(p.serving_quantity) ?? 100
    const servingLabel =
      (p.serving_size as string) || `${servingQty}g serving`
    const nutriments = (p.nutriments as Record<string, unknown>) ?? {}

    return {
      found: true,
      item: {
        id: `off-${cleaned}`,
        name,
        brand,
        barcode: cleaned,
        category: 'Packaged',
        servingSizeGrams: servingQty,
        servingLabel,
        per100g: mapOffNutriments(nutriments),
        ingredients: (p.ingredients_text as string) || undefined,
        allergens:
          (p.allergens as string)?.replace(/en:/g, '') || undefined,
        dataSource: 'Open Food Facts',
      },
    }
  } catch (err) {
    return {
      found: false,
      error:
        err instanceof Error
          ? err.message
          : 'Network error querying Open Food Facts',
    }
  }
}

export async function searchOpenFoodFactsByName(
  query: string
): Promise<FoodItem[]> {
  const q = query.trim()
  if (q.length < 2) return []
  try {
    const res = await fetch(
      `https://world.openfoodfacts.org/cgi/search.pl?search_terms=${encodeURIComponent(
        q
      )}&search_simple=1&action=process&json=1&page_size=6`
    )
    if (!res.ok) return []
    const json = (await res.json()) as {
      products?: Record<string, unknown>[]
    }
    return (json.products ?? [])
      .filter((p) => typeof p.product_name === 'string' && p.product_name.trim())
      .map((p, idx) => {
        const nutriments = (p.nutriments as Record<string, unknown>) ?? {}
        const servingQty = numOrNull(p.serving_quantity) ?? 100
        return {
          id: `off-search-${(p.code as string) || idx}`,
          name: (p.product_name as string).trim(),
          brand: (p.brands as string) || undefined,
          barcode: (p.code as string) || undefined,
          category: 'Packaged' as const,
          servingSizeGrams: servingQty,
          servingLabel: (p.serving_size as string) || `${servingQty}g serving`,
          per100g: mapOffNutriments(nutriments),
          ingredients: (p.ingredients_text as string) || undefined,
          allergens:
            (p.allergens as string)?.replace(/en:/g, '') || undefined,
          dataSource: 'Open Food Facts' as const,
        }
      })
  } catch {
    return []
  }
}

export async function searchUsdaFoodData(query: string): Promise<FoodItem[]> {
  const q = query.trim()
  if (q.length < 2) return []
  const apiKey =
    ((import.meta.env.VITE_USDA_API_KEY as string | undefined) ?? '').trim() ||
    'DEMO_KEY'

  try {
    const res = await fetch(
      `https://api.nal.usda.gov/fdc/v1/foods/search?api_key=${encodeURIComponent(
        apiKey
      )}&query=${encodeURIComponent(q)}&pageSize=6`
    )
    if (!res.ok) return []
    const json = (await res.json()) as {
      foods?: {
        fdcId: number
        description: string
        brandName?: string
        foodNutrients?: { nutrientNumber?: string; value?: number }[]
      }[]
    }

    return (json.foods ?? []).map((f) => {
      const findNum = (numStr: string): number | null => {
        const found = f.foodNutrients?.find((n) => n.nutrientNumber === numStr)
        return typeof found?.value === 'number'
          ? Number(found.value.toFixed(2))
          : null
      }
      return {
        id: `usda-${f.fdcId}`,
        name: f.description,
        brand: f.brandName,
        category: 'Custom' as const,
        servingSizeGrams: 100,
        servingLabel: '100g',
        dataSource: 'USDA FoodData Central' as const,
        per100g: {
          ...EMPTY_NUTRIENTS,
          caloriesKcal: findNum('208'),
          proteinG: findNum('203'),
          carbsG: findNum('205'),
          fatG: findNum('204'),
          fiberG: findNum('291'),
          sugarG: findNum('269'),
          saturatedFatG: findNum('606'),
          ironMg: findNum('303'),
          calciumMg: findNum('301'),
          potassiumMg: findNum('306'),
          magnesiumMg: findNum('304'),
          zincMg: findNum('309'),
          sodiumMg: findNum('307'),
          vitaminAMcg: findNum('320'),
          vitaminB12Mcg: findNum('418'),
          vitaminCMg: findNum('401'),
          vitaminDMcg: findNum('328'),
        },
      }
    })
  } catch {
    return []
  }
}

export function searchLocalFoodDatabase(
  query: string,
  customFoods: FoodItem[] = []
): FoodItem[] {
  const q = query.trim().toLowerCase()
  const combined = [...customFoods, ...FOOD_DATABASE]
  if (!q) return combined
  return combined.filter(
    (item) =>
      item.name.toLowerCase().includes(q) ||
      item.category.toLowerCase().includes(q) ||
      (item.brand?.toLowerCase().includes(q) ?? false)
  )
}
