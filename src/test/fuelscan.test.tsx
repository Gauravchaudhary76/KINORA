import '@testing-library/jest-dom/vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import App from '../App'
import { FOOD_DATABASE } from '../data/foodDatabase'
import { lookupBarcodeOpenFoodFacts } from '../utils/nutritionApi'
import {
  DEFAULT_NUTRITION_GOALS,
  sanitizeNutritionGoals,
} from '../utils/nutritionDb'
import {
  generateNutritionSuggestions,
  scaleNutrients,
  sumNutrients,
} from '../utils/nutritionInsights'

describe('FuelScan — Nutrition Scaling, Missing Nutrients & Guardrails', () => {
  it('scales nutrients accurately without inventing missing micronutrients', () => {
    const chapati = FOOD_DATABASE.find((f) => f.id === 'wheat-chapati')!
    expect(chapati.per100g.vitaminAMcg).toBeNull()

    const scaled = scaleNutrients(chapati.per100g, 80)
    expect(scaled.caloriesKcal).toBeCloseTo(211.2, 1)
    expect(scaled.proteinG).toBeCloseTo(6.9, 1)
    // Null nutrient stays null rather than fabricated
    expect(scaled.vitaminAMcg).toBeNull()

    const dal = FOOD_DATABASE.find((f) => f.id === 'dal-tadka')!
    const dalWithGhee = scaleNutrients(
      dal.per100g,
      200,
      'Rich Gravy / Ghee (+85 kcal)'
    )
    expect(dalWithGhee.caloriesKcal).toBe(232 + 85)
  })

  it('enforces safe minimum calorie goals and generates non-diagnostic suggestions', () => {
    const safe = sanitizeNutritionGoals({ caloriesTarget: 650 })
    expect(safe.caloriesTarget).toBe(1200)

    const egg = FOOD_DATABASE.find((f) => f.id === 'boiled-eggs')!
    const sampleEntry = {
      id: 'e1',
      dateKey: '2026-12-24',
      mealCategory: 'Breakfast' as const,
      foodName: egg.name,
      category: egg.category,
      servingGrams: 100,
      servingLabel: '100g',
      nutrients: scaleNutrients(egg.per100g, 100),
      per100g: egg.per100g,
      dataSource: egg.dataSource,
      confidence: 'High (Verified Database / Barcode)' as const,
      createdAt: new Date().toISOString(),
    }

    const totals = sumNutrients([sampleEntry])
    const suggestions = generateNutritionSuggestions(
      totals,
      [sampleEntry],
      [sampleEntry],
      DEFAULT_NUTRITION_GOALS
    )
    expect(suggestions.some((s) => s.id === 'low-protein')).toBe(true)
    expect(suggestions.some((s) => s.id === 'low-fiber')).toBe(true)
  })

  it('parses Open Food Facts barcode products while keeping unreported nutrients null', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        status: 1,
        product: {
          product_name: 'High Protein Oats',
          brands: 'FitBrand',
          serving_quantity: 50,
          serving_size: '50 g',
          ingredients_text: 'Wholegrain rolled oats, whey isolate',
          allergens: 'en:milk,en:gluten',
          nutriments: {
            'energy-kcal_100g': 380,
            proteins_100g: 22,
            carbohydrates_100g: 54,
            fat_100g: 7,
            fiber_100g: 8,
            sugars_100g: 2,
            sodium_100g: 0.12,
          },
        },
      }),
    })
    vi.stubGlobal('fetch', fetchMock)

    const res = await lookupBarcodeOpenFoodFacts('3017620422003')
    expect(res.found).toBe(true)
    expect(res.item?.name).toBe('High Protein Oats')
    expect(res.item?.per100g.sodiumMg).toBe(120)
    expect(res.item?.per100g.vitaminB12Mcg).toBeNull()
    expect(res.item?.allergens).toContain('milk')

    vi.unstubAllGlobals()
  })
})

describe('FuelScan — Scanner, Camera Privacy, Diary & FitForm AI Dashboard Integration', () => {
  beforeEach(() => {
    window.localStorage.clear()
  })

  it('handles denied camera, logs a scanned meal to diary, updates Dashboard, and deletes entry', async () => {
    const getUserMediaMock = vi
      .fn()
      .mockRejectedValue(new DOMException('Denied', 'NotAllowedError'))
    Object.defineProperty(navigator, 'mediaDevices', {
      configurable: true,
      value: { getUserMedia: getUserMediaMock },
    })

    render(<App />)

    // Navigate to FuelScan
    fireEvent.click(screen.getAllByRole('button', { name: /FuelScan/i })[0])
    expect(
      await screen.findByRole(
        'heading',
        { name: /AI Food Scanner/i },
        { timeout: 5000 }
      )
    ).toBeInTheDocument()

    // Camera is NOT requested until Open Camera is clicked
    expect(getUserMediaMock).not.toHaveBeenCalled()
    fireEvent.click(screen.getByRole('button', { name: /Open Camera/i }))
    expect(getUserMediaMock).toHaveBeenCalledTimes(1)
    expect(
      await screen.findByText(/Camera permission was denied/i)
    ).toBeInTheDocument()

    // Default Boiled Eggs is loaded -> Save to Breakfast
    fireEvent.click(screen.getByRole('button', { name: /Save to Breakfast/i }))

    // Diary opens automatically with Boiled Eggs logged
    expect(
      await screen.findByRole(
        'heading',
        { name: /Daily Food Diary/i },
        { timeout: 3000 }
      )
    ).toBeInTheDocument()
    expect(screen.getAllByText(/Boiled Eggs/i).length).toBeGreaterThanOrEqual(1)

    // Check Nutrition Dashboard & Meal History tabs
    fireEvent.click(
      screen.getAllByRole('button', { name: /Nutrition Dashboard/i })[0]
    )
    expect(
      await screen.findByRole('heading', { name: /Daily Nutrition Dashboard/i })
    ).toBeInTheDocument()

    fireEvent.click(screen.getAllByRole('button', { name: /Meal History/i })[0])
    expect(
      await screen.findByRole('heading', { name: /Meal History/i })
    ).toBeInTheDocument()

    // Check Main FitForm AI Dashboard reflects Food Consumed Today separately from Exercise Calories Burned
    fireEvent.click(screen.getAllByRole('button', { name: /Dashboard/i })[0])
    expect(await screen.findByText(/Food Consumed Today/i)).toBeInTheDocument()
    expect(screen.getByText(/155 kcal • 12\.6g P/i)).toBeInTheDocument()
  })

  it('attaches live camera stream to mounted video element and captures a food photo', async () => {
    const stopTrackMock = vi.fn()
    const fakeStream = {
      getTracks: () => [{ stop: stopTrackMock }],
    } as unknown as MediaStream

    const getUserMediaMock = vi.fn().mockResolvedValue(fakeStream)
    Object.defineProperty(navigator, 'mediaDevices', {
      configurable: true,
      value: { getUserMedia: getUserMediaMock },
    })

    const origPlay = HTMLMediaElement.prototype.play
    HTMLMediaElement.prototype.play = vi.fn().mockResolvedValue(undefined)
    const origGetCtx = HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext = vi.fn().mockReturnValue({
      drawImage: vi.fn(),
    }) as never
    const origToDataURL = HTMLCanvasElement.prototype.toDataURL
    HTMLCanvasElement.prototype.toDataURL = vi
      .fn()
      .mockReturnValue('data:image/jpeg;base64,KINORA_CAPTURED')

    try {
      const { container } = render(<App />)
      fireEvent.click(screen.getAllByRole('button', { name: /FuelScan/i })[0])
      expect(
        await screen.findByRole('heading', { name: /AI Food Scanner/i })
      ).toBeInTheDocument()

      fireEvent.click(screen.getByRole('button', { name: /Open Camera/i }))

      const captureBtn = await screen.findByRole('button', {
        name: /Capture Photo/i,
      })
      const videoEl = container.querySelector('video')
      expect(videoEl).not.toBeNull()
      expect(videoEl?.srcObject).toBe(fakeStream)

      fireEvent.click(captureBtn)

      expect(await screen.findByAltText(/Captured meal/i)).toHaveAttribute(
        'src',
        'data:image/jpeg;base64,KINORA_CAPTURED'
      )
      expect(stopTrackMock).toHaveBeenCalled()
    } finally {
      HTMLMediaElement.prototype.play = origPlay
      HTMLCanvasElement.prototype.getContext = origGetCtx
      HTMLCanvasElement.prototype.toDataURL = origToDataURL
    }
  })
})
