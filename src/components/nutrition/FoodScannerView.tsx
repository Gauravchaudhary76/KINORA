import {
  AlertCircle,
  Camera,
  CameraOff,
  CheckCircle2,
  Search,
  ShieldCheck,
  Sparkles,
  Trash2,
  Upload,
} from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { useNutrition } from '../../context/NutritionContext'
import { FOOD_DATABASE } from '../../data/foodDatabase'
import type {
  CookingMethod,
  FoodItem,
  MealCategory,
  RecognizedFoodCandidate,
} from '../../types/nutrition'
import {
  attachStreamToVideo,
  formatCameraErrorMessage,
  openCameraStream,
} from '../../utils/camera'
import { recognizeFoodFromImage } from '../../utils/foodRecognition'
import {
  searchLocalFoodDatabase,
  searchUsdaFoodData,
} from '../../utils/nutritionApi'
import { scaleNutrients } from '../../utils/nutritionInsights'
import { GlassCard } from '../common/GlassCard'
import { NutrientBreakdownTable } from './NutrientBreakdownTable'

const MEAL_CATEGORIES: MealCategory[] = [
  'Breakfast',
  'Lunch',
  'Evening Snacks',
  'Dinner',
]

const COOKING_METHODS: CookingMethod[] = [
  'As Prepared / Raw',
  'Boiled / Steamed',
  'Grilled / Roasted (Minimal Oil)',
  'Pan-Fried / Tava (Light Oil +40 kcal)',
  'Rich Gravy / Ghee (+85 kcal)',
]

interface FoodScannerViewProps {
  onSavedToDiary: () => void
}

export function FoodScannerView({ onSavedToDiary }: FoodScannerViewProps) {
  const { data, addDiaryEntry } = useNutrition()

  const [cameraActive, setCameraActive] = useState(false)
  const [cameraError, setCameraError] = useState<string | null>(null)
  const [photoDataUrl, setPhotoDataUrl] = useState<string | null>(null)
  const [analyzing, setAnalyzing] = useState(false)
  const [recognitionNotice, setRecognitionNotice] = useState<string | null>(null)
  const [candidates, setCandidates] = useState<RecognizedFoodCandidate[]>([])

  // Confirmed Meal Summary editor state
  const [selectedFood, setSelectedFood] = useState<FoodItem>(FOOD_DATABASE[0])
  const [servingGrams, setServingGrams] = useState<number>(
    FOOD_DATABASE[0].servingSizeGrams
  )
  const [cookingMethod, setCookingMethod] =
    useState<CookingMethod>('As Prepared / Raw')
  const [mealCategory, setMealCategory] = useState<MealCategory>('Breakfast')
  const [mealNotes, setMealNotes] = useState('')
  const [searchQuery, setSearchQuery] = useState('')
  const [usdaResults, setUsdaResults] = useState<FoodItem[]>([])
  const [searchingUsda, setSearchingUsda] = useState(false)
  const [savedToast, setSavedToast] = useState(false)

  const videoRef = useRef<HTMLVideoElement | null>(null)
  const streamRef = useRef<MediaStream | null>(null)

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop())
      streamRef.current = null
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null
    }
    setCameraActive(false)
  }

  useEffect(() => {
    if (cameraActive && streamRef.current && videoRef.current) {
      void attachStreamToVideo(videoRef.current, streamRef.current)
    }
  }, [cameraActive])

  useEffect(() => {
    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop())
      }
    }
  }, [])

  const startCamera = async () => {
    setCameraError(null)
    try {
      const stream = await openCameraStream()
      streamRef.current = stream
      setCameraActive(true)
      if (videoRef.current) {
        await attachStreamToVideo(videoRef.current, stream)
      }
    } catch (err) {
      stopCamera()
      setCameraError(
        formatCameraErrorMessage(
          err,
          'upload a food photo or search foods manually.'
        )
      )
    }
  }

  const runRecognitionOnDataUrl = async (
    dataUrl: string,
    hintName: string = ''
  ) => {
    setAnalyzing(true)
    const img = new Image()
    img.src = dataUrl
    await new Promise<void>((resolve) => {
      img.onload = () => resolve()
      img.onerror = () => resolve()
    })

    const res = await recognizeFoodFromImage(
      img.complete && img.naturalWidth > 0 ? img : null,
      hintName,
      data.customFoods
    )
    setCandidates(res.candidates)
    setRecognitionNotice(res.notice)
    if (res.candidates[0]) {
      setSelectedFood(res.candidates[0].food)
      setServingGrams(res.candidates[0].food.servingSizeGrams)
    }
    setAnalyzing(false)
  }

  const handleCapturePhoto = async () => {
    const video = videoRef.current
    if (!video) return

    const width = video.videoWidth || (streamRef.current ? 640 : 0)
    const height = video.videoHeight || (streamRef.current ? 480 : 0)
    if (width === 0 || height === 0) {
      setCameraError(
        'Camera stream is still warming up — wait a second and tap Capture Photo again.'
      )
      return
    }

    const canvas = document.createElement('canvas')
    canvas.width = width
    canvas.height = height
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height)
    const dataUrl = canvas.toDataURL('image/jpeg', 0.85)
    stopCamera()
    setPhotoDataUrl(dataUrl)
    await runRecognitionOnDataUrl(dataUrl)
  }

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    stopCamera()
    const reader = new FileReader()
    reader.onload = async () => {
      if (typeof reader.result === 'string') {
        setPhotoDataUrl(reader.result)
        await runRecognitionOnDataUrl(reader.result, file.name)
      }
    }
    reader.readAsDataURL(file)
  }

  const localResults = useMemo(
    () => searchLocalFoodDatabase(searchQuery, data.customFoods),
    [searchQuery, data.customFoods]
  )

  const handleSearchUsda = async () => {
    if (searchQuery.trim().length < 2) return
    setSearchingUsda(true)
    const res = await searchUsdaFoodData(searchQuery)
    setUsdaResults(res)
    setSearchingUsda(false)
  }

  const scaledNutrients = useMemo(
    () => scaleNutrients(selectedFood.per100g, servingGrams, cookingMethod),
    [selectedFood, servingGrams, cookingMethod]
  )

  const handleSaveMeal = () => {
    addDiaryEntry({
      food: selectedFood,
      mealCategory,
      servingGrams,
      servingLabel: `${servingGrams}g`,
      cookingMethod: selectedFood.isMixedDish ? cookingMethod : undefined,
      confidence:
        selectedFood.dataSource === 'Custom Entry'
          ? 'Low (Custom / Rough Portion)'
          : 'Medium (User-Confirmed Estimate)',
      photoDataUrl: photoDataUrl ?? undefined,
      notes: mealNotes.trim() || undefined,
    })
    setSavedToast(true)
    setTimeout(() => {
      setSavedToast(false)
      onSavedToDiary()
    }, 1000)
  }

  return (
    <div className="space-y-6">
      <GlassCard variant="hero" className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-extrabold tracking-tight flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-[var(--ff-accent)]" />
            <span>AI Food Scanner</span>
          </h2>
          <p className="text-xs text-[var(--ff-muted)] mt-1">
            Capture or upload a food photo to identify likely items, then
            confirm cooking method and portion weight.
          </p>
        </div>

        <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-emerald-500/10 border border-emerald-400/25 text-emerald-300 text-xs">
          <ShieldCheck className="w-4 h-4 shrink-0" />
          <span>Photos analyzed locally — never uploaded without consent.</span>
        </div>
      </GlassCard>

      {/* Camera / Upload Box */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <GlassCard className="space-y-4">
          <div className="relative aspect-video rounded-xl overflow-hidden bg-black/60 border border-[var(--ff-border)] flex items-center justify-center">
            <video
              ref={videoRef}
              playsInline
              muted
              autoPlay
              className={`w-full h-full object-cover ${
                cameraActive ? 'block' : 'hidden'
              }`}
            />
            {!cameraActive &&
              (photoDataUrl ? (
                <img
                  src={photoDataUrl}
                  alt="Captured meal"
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="text-center p-6 space-y-2">
                  <Camera className="w-10 h-10 text-lime-400 mx-auto" />
                  <div className="text-sm font-semibold">
                    Capture or Upload Food Photo
                  </div>
                  <p className="text-xs text-[var(--ff-muted)] max-w-xs mx-auto">
                    Camera permission is requested only when you tap Open Camera.
                  </p>
                </div>
              ))}

            {analyzing && (
              <div className="absolute inset-0 bg-black/75 flex flex-col items-center justify-center gap-2">
                <div className="w-8 h-8 rounded-full border-2 border-lime-400 border-t-transparent animate-spin" />
                <span className="text-xs font-semibold text-lime-400">
                  Identifying food items locally...
                </span>
              </div>
            )}
          </div>

          {cameraError && (
            <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-300 flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{cameraError}</span>
            </div>
          )}

          <div className="flex flex-wrap gap-2.5">
            {cameraActive ? (
              <>
                <button
                  type="button"
                  onClick={handleCapturePhoto}
                  className="px-4 py-2.5 rounded-xl bg-lime-400 text-black font-bold text-xs flex items-center gap-1.5 cursor-pointer"
                >
                  <Camera className="w-4 h-4" />
                  <span>Capture Photo</span>
                </button>
                <button
                  type="button"
                  onClick={stopCamera}
                  className="px-4 py-2.5 rounded-xl bg-rose-500/20 text-rose-300 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                >
                  <CameraOff className="w-4 h-4" />
                  <span>Cancel Camera</span>
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  onClick={startCamera}
                  className="px-4 py-2.5 rounded-xl bg-lime-400 text-black font-bold text-xs flex items-center gap-1.5 cursor-pointer"
                >
                  <Camera className="w-4 h-4" />
                  <span>Open Camera</span>
                </button>

                <label className="px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 border border-[var(--ff-border)] text-xs font-semibold flex items-center gap-1.5 cursor-pointer">
                  <Upload className="w-4 h-4 text-lime-400" />
                  <span>Upload Food Image</span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleFileUpload}
                    className="hidden"
                  />
                </label>

                {photoDataUrl && (
                  <button
                    type="button"
                    onClick={() => {
                      setPhotoDataUrl(null)
                      setCandidates([])
                    }}
                    className="px-3 py-2.5 rounded-xl text-rose-400 hover:bg-rose-500/10 text-xs font-semibold flex items-center gap-1 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Delete Photo</span>
                  </button>
                )}
              </>
            )}
          </div>

          {recognitionNotice && (
            <div className="p-3 rounded-xl bg-amber-400/10 border border-amber-400/30 text-xs text-amber-200">
              {recognitionNotice}
            </div>
          )}

          {candidates.length > 0 && (
            <div className="space-y-2">
              <div className="text-xs font-bold uppercase tracking-wider text-lime-400">
                Likely Detected Foods (Tap to Confirm)
              </div>
              <div className="flex flex-wrap gap-2">
                {candidates.map((c) => (
                  <button
                    key={c.food.id}
                    type="button"
                    onClick={() => {
                      setSelectedFood(c.food)
                      setServingGrams(c.food.servingSizeGrams)
                    }}
                    className={`px-3 py-1.5 rounded-xl text-xs font-semibold border cursor-pointer ${
                      selectedFood.id === c.food.id
                        ? 'bg-lime-400 text-black border-lime-400'
                        : 'bg-white/5 border-[var(--ff-border)]'
                    }`}
                  >
                    {c.food.name} ({Math.round(c.matchScore * 100)}%)
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Food Search / Override */}
          <div className="space-y-2 pt-2 border-t border-[var(--ff-border)]">
            <div className="text-xs font-semibold text-[var(--ff-muted)]">
              Search or Correct Food Item (Reference + USDA FoodData Central)
            </div>
            <div className="flex gap-2">
              <div className="relative flex-1">
                <Search className="w-3.5 h-3.5 text-[var(--ff-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search eggs, rice, chapati, dal, chicken..."
                  aria-label="Search foods"
                  className="w-full pl-9 pr-3 py-2 rounded-xl bg-black/40 border border-[var(--ff-border)] text-xs"
                />
              </div>
              <button
                type="button"
                onClick={handleSearchUsda}
                disabled={searchingUsda || searchQuery.trim().length < 2}
                className="px-3 py-2 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-semibold cursor-pointer disabled:opacity-40"
              >
                {searchingUsda ? 'Searching...' : 'Search USDA'}
              </button>
            </div>

            <div className="max-h-40 overflow-y-auto space-y-1">
              {[...localResults, ...usdaResults].slice(0, 8).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setSelectedFood(item)
                    setServingGrams(item.servingSizeGrams)
                  }}
                  className={`w-full text-left px-3 py-2 rounded-lg text-xs flex items-center justify-between cursor-pointer ${
                    selectedFood.id === item.id
                      ? 'bg-lime-400/15 border border-lime-400/40'
                      : 'bg-white/5 hover:bg-white/10'
                  }`}
                >
                  <span className="font-semibold">{item.name}</span>
                  <span className="text-[11px] text-[var(--ff-muted)]">
                    {item.per100g.caloriesKcal ?? 'N/A'} kcal/100g •{' '}
                    {item.dataSource}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </GlassCard>

        {/* Meal Summary Card & Confirmation */}
        <GlassCard glow className="space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <div className="text-[11px] font-bold uppercase tracking-wider text-lime-400">
                Meal Nutrition Summary
              </div>
              <h3 className="text-xl font-bold mt-0.5">{selectedFood.name}</h3>
              <div className="text-xs text-[var(--ff-muted)] mt-0.5">
                Source: {selectedFood.dataSource} •{' '}
                {selectedFood.dataSource === 'Custom Entry'
                  ? 'Custom Estimate'
                  : 'User-Confirmed Portion Estimate'}
              </div>
            </div>
            <span className="px-2.5 py-1 rounded-full bg-lime-400/15 border border-lime-400/30 text-lime-400 text-xs font-bold">
              {scaledNutrients.caloriesKcal ?? 'N/A'} kcal
            </span>
          </div>

          {/* Portion & Meal Category Controls */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-[var(--ff-muted)] mb-1">
                Serving Size (grams)
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="range"
                  min={10}
                  max={600}
                  step={5}
                  value={servingGrams}
                  onChange={(e) => setServingGrams(Number(e.target.value))}
                  className="flex-1 accent-lime-400"
                />
                <input
                  type="number"
                  min={1}
                  max={2000}
                  value={servingGrams}
                  onChange={(e) =>
                    setServingGrams(Math.max(1, Number(e.target.value) || 1))
                  }
                  aria-label="Serving grams"
                  className="w-20 px-2.5 py-1.5 rounded-lg bg-black/40 border border-[var(--ff-border)] text-xs font-bold"
                />
              </div>
              <div className="text-[11px] text-[var(--ff-muted)] mt-1">
                Reference: {selectedFood.servingLabel}
              </div>
            </div>

            <div>
              <label className="block text-xs text-[var(--ff-muted)] mb-1">
                Save to Meal Category
              </label>
              <select
                value={mealCategory}
                onChange={(e) =>
                  setMealCategory(e.target.value as MealCategory)
                }
                aria-label="Meal category"
                className="w-full px-3 py-2 rounded-xl bg-black/40 border border-[var(--ff-border)] text-xs font-semibold"
              >
                {MEAL_CATEGORIES.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Mixed Dish Confirmation */}
          {selectedFood.isMixedDish && (
            <div className="p-3 rounded-xl bg-amber-400/10 border border-amber-400/30 space-y-2">
              <div className="text-xs font-bold text-amber-300">
                Mixed Dish Confirmation — Cooking Method &amp; Added Oil/Ghee
              </div>
              <select
                value={cookingMethod}
                onChange={(e) =>
                  setCookingMethod(e.target.value as CookingMethod)
                }
                aria-label="Cooking method"
                className="w-full px-3 py-2 rounded-lg bg-black/50 border border-amber-400/30 text-xs"
              >
                {COOKING_METHODS.map((cm) => (
                  <option key={cm} value={cm}>
                    {cm}
                  </option>
                ))}
              </select>
            </div>
          )}

          <NutrientBreakdownTable
            servingNutrients={scaledNutrients}
            per100gNutrients={selectedFood.per100g}
            servingLabel={`${servingGrams}g`}
          />

          <input
            type="text"
            value={mealNotes}
            onChange={(e) => setMealNotes(e.target.value)}
            placeholder="Optional ingredients or preparation notes..."
            className="w-full px-3 py-2 rounded-xl bg-black/40 border border-[var(--ff-border)] text-xs"
          />

          <button
            type="button"
            onClick={handleSaveMeal}
            className="w-full py-3 rounded-xl bg-lime-400 text-black font-bold text-sm hover:bg-lime-300 transition flex items-center justify-center gap-2 cursor-pointer"
          >
            <CheckCircle2 className="w-4 h-4" />
            <span>
              {savedToast
                ? 'Saved to Food Diary!'
                : `Save to ${mealCategory}`}
            </span>
          </button>
        </GlassCard>
      </div>
    </div>
  )
}
