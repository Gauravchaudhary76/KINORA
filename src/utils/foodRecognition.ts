import { FOOD_DATABASE } from '../data/foodDatabase'
import type { FoodItem, RecognizedFoodCandidate } from '../types/nutrition'

const LABEL_TO_FOOD_IDS: Record<string, string[]> = {
  egg: ['boiled-eggs', 'egg-omelette'],
  omelet: ['egg-omelette', 'boiled-eggs'],
  rice: ['cooked-white-rice', 'cooked-brown-rice', 'khichdi'],
  bread: ['wheat-chapati', 'dosa-plain'],
  flatbread: ['wheat-chapati', 'dosa-plain'],
  chapati: ['wheat-chapati', 'dal-tadka'],
  roti: ['wheat-chapati', 'dal-tadka'],
  dal: ['dal-tadka', 'khichdi'],
  lentil: ['dal-tadka', 'rajma-cooked'],
  soup: ['dal-tadka', 'chicken-curry'],
  stew: ['chicken-curry', 'rajma-cooked', 'dal-tadka'],
  curry: ['chicken-curry', 'dal-tadka', 'rajma-cooked'],
  chicken: ['grilled-chicken-breast', 'chicken-curry'],
  meat: ['grilled-chicken-breast', 'chicken-curry'],
  fish: ['fish-salmon'],
  salmon: ['fish-salmon'],
  milk: ['whole-milk', 'curd-yogurt'],
  cheese: ['paneer'],
  yogurt: ['curd-yogurt'],
  banana: ['banana'],
  apple: ['apple'],
  spinach: ['spinach-cooked'],
  broccoli: ['broccoli-steamed'],
  almond: ['almonds', 'peanut-butter'],
  nut: ['almonds', 'peanut-butter'],
  peanut: ['peanut-butter', 'almonds'],
  oat: ['rolled-oats'],
  cereal: ['rolled-oats', 'poha'],
  chickpea: ['chickpeas-boiled'],
  bean: ['rajma-cooked', 'chickpeas-boiled'],
  dosa: ['dosa-plain', 'idli'],
  idli: ['idli', 'dosa-plain'],
  poha: ['poha'],
  khichdi: ['khichdi'],
}

export function matchTextHintToFoods(
  hintText: string,
  extraFoods: FoodItem[] = []
): RecognizedFoodCandidate[] {
  const tokens = hintText
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((t) => t.length >= 3)
  const allFoods = [...extraFoods, ...FOOD_DATABASE]
  const scored = new Map<string, RecognizedFoodCandidate>()

  for (const token of tokens) {
    // Direct keyword map
    for (const [kw, ids] of Object.entries(LABEL_TO_FOOD_IDS)) {
      if (token.includes(kw) || kw.includes(token)) {
        ids.forEach((id, idx) => {
          const food = allFoods.find((f) => f.id === id)
          if (!food) return
          const score = Math.max(0.45, 0.85 - idx * 0.15)
          const existing = scored.get(food.id)
          if (!existing || existing.matchScore < score) {
            scored.set(food.id, { food, matchScore: score, matchedLabel: kw })
          }
        })
      }
    }

    // Name substring match
    for (const food of allFoods) {
      if (food.name.toLowerCase().includes(token)) {
        const existing = scored.get(food.id)
        const score = 0.78
        if (!existing || existing.matchScore < score) {
          scored.set(food.id, {
            food,
            matchScore: score,
            matchedLabel: token,
          })
        }
      }
    }
  }

  return Array.from(scored.values())
    .sort((a, b) => b.matchScore - a.matchScore)
    .slice(0, 5)
}

let cachedModel: {
  classify: (
    img: HTMLImageElement
  ) => Promise<{ className: string; probability: number }[]>
} | null = null

/**
 * Runs on-device MobileNet image recognition lazily without uploading the user's photo.
 * Gracefully falls back to filename/manual search if WebGL/CDN weights are unavailable.
 */
export async function recognizeFoodFromImage(
  imageElement: HTMLImageElement | null,
  filenameOrHint: string = '',
  extraFoods: FoodItem[] = []
): Promise<{
  candidates: RecognizedFoodCandidate[]
  rawLabels: string[]
  usedOnDeviceModel: boolean
  notice: string
}> {
  const hintMatches = matchTextHintToFoods(filenameOrHint, extraFoods)

  if (imageElement) {
    try {
      if (!cachedModel) {
        const tf = await import('@tensorflow/tfjs')
        await tf.ready()
        const mobilenet = await import('@tensorflow-models/mobilenet')
        cachedModel = await mobilenet.load({ version: 2, alpha: 0.5 })
      }
      const predictions = await cachedModel.classify(imageElement)
      const rawLabels = predictions.map((p) => p.className)
      const combinedMatches = matchTextHintToFoods(
        `${rawLabels.join(' ')} ${filenameOrHint}`,
        extraFoods
      )

      return {
        candidates:
          combinedMatches.length > 0
            ? combinedMatches
            : FOOD_DATABASE.slice(0, 4).map((food) => ({
                food,
                matchScore: 0.35,
                matchedLabel: 'suggested staple',
              })),
        rawLabels,
        usedOnDeviceModel: true,
        notice:
          'On-device visual recognition provides likely food matches only. Always confirm exact food items, cooking method, and portion weight.',
      }
    } catch {
      // Fallback cleanly when offline or WebGL unavailable
    }
  }

  return {
    candidates:
      hintMatches.length > 0
        ? hintMatches
        : FOOD_DATABASE.slice(0, 5).map((food) => ({
            food,
            matchScore: 0.3,
            matchedLabel: 'common home staple',
          })),
    rawLabels: [],
    usedOnDeviceModel: false,
    notice:
      'Visual model weights unavailable offline—select or search your identified foods below and adjust portions manually.',
  }
}
