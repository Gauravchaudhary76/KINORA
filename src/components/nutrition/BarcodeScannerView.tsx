import {
  AlertTriangle,
  Camera,
  CameraOff,
  CheckCircle2,
  Package,
  Search,
  ShieldCheck,
} from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { useNutrition } from '../../context/NutritionContext'
import type { FoodItem, MealCategory } from '../../types/nutrition'
import {
  lookupBarcodeOpenFoodFacts,
  searchOpenFoodFactsByName,
} from '../../utils/nutritionApi'
import { EMPTY_NUTRIENTS, scaleNutrients } from '../../utils/nutritionInsights'
import { GlassCard } from '../common/GlassCard'
import { NutrientBreakdownTable } from './NutrientBreakdownTable'

interface BarcodeScannerViewProps {
  onSavedToDiary: () => void
}

export function BarcodeScannerView({
  onSavedToDiary,
}: BarcodeScannerViewProps) {
  const { addDiaryEntry, addCustomFood } = useNutrition()
  const [cameraActive, setCameraActive] = useState(false)
  const [cameraError, setCameraError] = useState<string | null>(null)
  const [barcodeInput, setBarcodeInput] = useState('')
  const [productQuery, setProductQuery] = useState('')
  const [loading, setLoading] = useState(false)
  const [lookupMessage, setLookupMessage] = useState<string | null>(null)
  const [product, setProduct] = useState<FoodItem | null>(null)
  const [searchResults, setSearchResults] = useState<FoodItem[]>([])
  const [servingGrams, setServingGrams] = useState(100)
  const [mealCategory, setMealCategory] =
    useState<MealCategory>('Evening Snacks')
  const [savedToast, setSavedToast] = useState(false)

  // Manual fallback product entry state
  const [showManualEntry, setShowManualEntry] = useState(false)
  const [manualName, setManualName] = useState('')
  const [manualBrand, setManualBrand] = useState('')
  const [manualKcal, setManualKcal] = useState(250)
  const [manualProtein, setManualProtein] = useState(8)
  const [manualCarbs, setManualCarbs] = useState(32)
  const [manualFat, setManualFat] = useState(9)

  const videoRef = useRef<HTMLVideoElement | null>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const zxingControlsRef = useRef<{ stop: () => void } | null>(null)
  const rafRef = useRef<number | null>(null)

  const stopCamera = () => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current)
      rafRef.current = null
    }
    zxingControlsRef.current?.stop()
    zxingControlsRef.current = null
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
    return () => {
      stopCamera()
    }
  }, [])

  const runBarcodeLookup = async (code: string) => {
    setLoading(true)
    setLookupMessage(null)
    const res = await lookupBarcodeOpenFoodFacts(code)
    setLoading(false)

    if (res.found && res.item) {
      setProduct(res.item)
      setServingGrams(res.item.servingSizeGrams)
      setShowManualEntry(false)
    } else {
      setProduct(null)
      setLookupMessage(
        res.error ??
          `Barcode ${code} was not found in Open Food Facts. Try product search or manual entry below.`
      )
      setShowManualEntry(true)
    }
  }

  const startBarcodeCamera = async () => {
    stopCamera()
    setCameraError(null)
    if (!navigator.mediaDevices?.getUserMedia) {
      setCameraError(
        'Camera is unavailable in this browser. Enter a barcode number or search products manually.'
      )
      return
    }

    try {
      setCameraActive(true)
      // Prefer native BarcodeDetector when supported; fall back cleanly to @zxing/browser
      if ('BarcodeDetector' in window) {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: 'environment' },
          audio: false,
        })
        streamRef.current = stream
        if (videoRef.current) {
          videoRef.current.srcObject = stream
          await videoRef.current.play()
        }
        const DetectorCtor = (
          window as unknown as {
            BarcodeDetector: new (opts: { formats: string[] }) => {
              detect: (
                src: HTMLVideoElement
              ) => Promise<{ rawValue: string }[]>
            }
          }
        ).BarcodeDetector
        const detector = new DetectorCtor({
          formats: ['ean_13', 'ean_8', 'upc_a', 'upc_e', 'code_128'],
        })
        const scanTick = async () => {
          if (!videoRef.current || !streamRef.current) return
          try {
            const found = await detector.detect(videoRef.current)
            if (found[0]?.rawValue) {
              const code = found[0].rawValue
              setBarcodeInput(code)
              stopCamera()
              await runBarcodeLookup(code)
              return
            }
          } catch {
            // Keep scanning
          }
          rafRef.current = requestAnimationFrame(scanTick)
        }
        rafRef.current = requestAnimationFrame(scanTick)
      } else {
        const { BrowserMultiFormatReader } = await import('@zxing/browser')
        const reader = new BrowserMultiFormatReader()
        if (videoRef.current) {
          const controls = await reader.decodeFromVideoDevice(
            undefined,
            videoRef.current,
            (result) => {
              if (result) {
                const code = result.getText()
                setBarcodeInput(code)
                stopCamera()
                runBarcodeLookup(code)
              }
            }
          )
          zxingControlsRef.current = controls
        }
      }
    } catch (err) {
      stopCamera()
      const domErr = err as DOMException
      setCameraError(
        domErr?.name === 'NotAllowedError'
          ? 'Camera permission denied. Enter the barcode digits or search packaged foods below.'
          : 'Could not start barcode scanner. Enter the barcode manually below.'
      )
    }
  }

  const handleProductSearch = async (e: React.FormEvent) => {
    e.preventDefault()
    if (productQuery.trim().length < 2) return
    setLoading(true)
    const items = await searchOpenFoodFactsByName(productQuery)
    setSearchResults(items)
    setLoading(false)
    if (items.length === 0) {
      setLookupMessage(
        'No matching packaged products returned from Open Food Facts. You can enter nutrition manually below.'
      )
    }
  }

  const handleCreateManualProduct = (e: React.FormEvent) => {
    e.preventDefault()
    if (!manualName.trim()) return
    const item: FoodItem = {
      id: `manual-pkg-${Date.now()}`,
      name: manualName.trim(),
      brand: manualBrand.trim() || undefined,
      barcode: barcodeInput.trim() || undefined,
      category: 'Packaged',
      servingSizeGrams: 100,
      servingLabel: '100g',
      dataSource: 'Custom Entry',
      per100g: {
        ...EMPTY_NUTRIENTS,
        caloriesKcal: manualKcal,
        proteinG: manualProtein,
        carbsG: manualCarbs,
        fatG: manualFat,
      },
    }
    addCustomFood(item)
    setProduct(item)
    setServingGrams(100)
    setShowManualEntry(false)
  }

  const scaled = useMemo(
    () => (product ? scaleNutrients(product.per100g, servingGrams) : null),
    [product, servingGrams]
  )

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-bold tracking-tight flex items-center gap-2">
            <Package className="w-5 h-5 text-lime-400" />
            <span>Barcode Scanner</span>
          </h2>
          <p className="text-xs text-[var(--ff-muted)] mt-0.5">
            Scan packaged product barcodes or look up Open Food Facts nutrition
            labels.
          </p>
        </div>

        <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-white/5 border border-[var(--ff-border)] text-xs text-[var(--ff-muted)]">
          <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>Uses Open Food Facts API on barcode/product lookup.</span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <GlassCard className="space-y-4">
          {/* Camera preview */}
          <div className="relative aspect-video rounded-xl overflow-hidden bg-black/60 border border-[var(--ff-border)] flex items-center justify-center">
            <video
              ref={videoRef}
              playsInline
              muted
              className={`w-full h-full object-cover ${
                cameraActive ? 'block' : 'hidden'
              }`}
            />
            {!cameraActive && (
              <div className="text-center p-5 space-y-2">
                <Camera className="w-9 h-9 text-lime-400 mx-auto" />
                <div className="text-sm font-semibold">
                  Scan EAN / UPC Barcode
                </div>
                <p className="text-xs text-[var(--ff-muted)]">
                  Permission requested only when you tap Start Barcode Camera.
                </p>
              </div>
            )}
          </div>

          {cameraError && (
            <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-300">
              {cameraError}
            </div>
          )}

          <div className="flex flex-wrap gap-2">
            {cameraActive ? (
              <button
                type="button"
                onClick={stopCamera}
                className="px-4 py-2 rounded-xl bg-rose-500/20 text-rose-300 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
              >
                <CameraOff className="w-4 h-4" />
                <span>Stop Camera</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={startBarcodeCamera}
                className="px-4 py-2 rounded-xl bg-lime-400 text-black font-bold text-xs flex items-center gap-1.5 cursor-pointer"
              >
                <Camera className="w-4 h-4" />
                <span>Start Barcode Camera</span>
              </button>
            )}
          </div>

          {/* Manual Barcode Input */}
          <form
            onSubmit={(e) => {
              e.preventDefault()
              runBarcodeLookup(barcodeInput)
            }}
            className="flex gap-2 pt-2 border-t border-[var(--ff-border)]"
          >
            <input
              type="text"
              value={barcodeInput}
              onChange={(e) => setBarcodeInput(e.target.value)}
              placeholder="Enter barcode (e.g. 3017620422003)"
              aria-label="Barcode number"
              className="flex-1 px-3 py-2 rounded-xl bg-black/40 border border-[var(--ff-border)] text-xs"
            />
            <button
              type="submit"
              disabled={loading}
              className="px-4 py-2 rounded-xl bg-lime-400 text-black text-xs font-bold cursor-pointer disabled:opacity-50"
            >
              {loading ? 'Looking up...' : 'Lookup'}
            </button>
          </form>

          {/* Product Search Fallback */}
          <form onSubmit={handleProductSearch} className="flex gap-2">
            <div className="relative flex-1">
              <Search className="w-3.5 h-3.5 text-[var(--ff-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={productQuery}
                onChange={(e) => setProductQuery(e.target.value)}
                placeholder="Or search packaged product by name..."
                className="w-full pl-9 pr-3 py-2 rounded-xl bg-black/40 border border-[var(--ff-border)] text-xs"
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="px-3.5 py-2 rounded-xl bg-white/10 text-xs font-semibold cursor-pointer"
            >
              Search
            </button>
          </form>

          {searchResults.length > 0 && (
            <div className="space-y-1.5 max-h-40 overflow-y-auto">
              {searchResults.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setProduct(item)
                    setServingGrams(item.servingSizeGrams)
                  }}
                  className="w-full text-left px-3 py-2 rounded-lg bg-white/5 hover:bg-white/10 text-xs flex justify-between cursor-pointer"
                >
                  <span className="font-semibold">
                    {item.name} {item.brand ? `(${item.brand})` : ''}
                  </span>
                  <span className="text-lime-400">
                    {item.per100g.caloriesKcal ?? 'N/A'} kcal/100g
                  </span>
                </button>
              ))}
            </div>
          )}

          {lookupMessage && (
            <div className="p-3 rounded-xl bg-amber-400/10 border border-amber-400/30 text-xs text-amber-200">
              {lookupMessage}
            </div>
          )}

          <button
            type="button"
            onClick={() => setShowManualEntry((v) => !v)}
            className="text-xs text-lime-400 hover:underline font-semibold cursor-pointer"
          >
            {showManualEntry
              ? 'Hide Manual Product Entry'
              : '+ Enter Product Manually'}
          </button>

          {showManualEntry && (
            <form
              onSubmit={handleCreateManualProduct}
              className="p-3.5 rounded-xl bg-white/5 border border-[var(--ff-border)] space-y-2.5"
            >
              <div className="text-xs font-bold">Manual Packaged Food Entry</div>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  required
                  value={manualName}
                  onChange={(e) => setManualName(e.target.value)}
                  placeholder="Product Name"
                  className="px-2.5 py-1.5 rounded-lg bg-black/40 border border-[var(--ff-border)] text-xs"
                />
                <input
                  type="text"
                  value={manualBrand}
                  onChange={(e) => setManualBrand(e.target.value)}
                  placeholder="Brand (optional)"
                  className="px-2.5 py-1.5 rounded-lg bg-black/40 border border-[var(--ff-border)] text-xs"
                />
              </div>
              <div className="grid grid-cols-4 gap-2 text-[10px]">
                <label>
                  kcal/100g
                  <input
                    type="number"
                    value={manualKcal}
                    onChange={(e) => setManualKcal(Number(e.target.value) || 0)}
                    className="w-full mt-0.5 px-2 py-1 rounded bg-black/40 border border-[var(--ff-border)]"
                  />
                </label>
                <label>
                  Protein(g)
                  <input
                    type="number"
                    value={manualProtein}
                    onChange={(e) =>
                      setManualProtein(Number(e.target.value) || 0)
                    }
                    className="w-full mt-0.5 px-2 py-1 rounded bg-black/40 border border-[var(--ff-border)]"
                  />
                </label>
                <label>
                  Carbs(g)
                  <input
                    type="number"
                    value={manualCarbs}
                    onChange={(e) =>
                      setManualCarbs(Number(e.target.value) || 0)
                    }
                    className="w-full mt-0.5 px-2 py-1 rounded bg-black/40 border border-[var(--ff-border)]"
                  />
                </label>
                <label>
                  Fat(g)
                  <input
                    type="number"
                    value={manualFat}
                    onChange={(e) => setManualFat(Number(e.target.value) || 0)}
                    className="w-full mt-0.5 px-2 py-1 rounded bg-black/40 border border-[var(--ff-border)]"
                  />
                </label>
              </div>
              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-lime-400 text-black text-xs font-bold cursor-pointer"
              >
                Load Product
              </button>
            </form>
          )}
        </GlassCard>

        {/* Product Nutrition Card */}
        <GlassCard glow className="space-y-4">
          {!product || !scaled ? (
            <div className="h-full flex flex-col items-center justify-center text-center p-8 space-y-2">
              <Package className="w-10 h-10 text-[var(--ff-muted)]" />
              <div className="font-semibold text-sm">
                No product loaded yet
              </div>
              <p className="text-xs text-[var(--ff-muted)] max-w-xs">
                Scan a barcode, look up an EAN/UPC number, or search a packaged
                item to inspect calories, macros, ingredients, and allergens.
              </p>
            </div>
          ) : (
            <>
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="text-[11px] font-bold uppercase text-lime-400">
                    {product.dataSource}
                  </span>
                  <h3 className="text-xl font-bold">{product.name}</h3>
                  {product.brand && (
                    <div className="text-xs text-[var(--ff-muted)]">
                      Brand: {product.brand}
                    </div>
                  )}
                </div>
                <span className="px-2.5 py-1 rounded-full bg-lime-400/15 text-lime-400 text-xs font-bold">
                  {scaled.caloriesKcal ?? 'N/A'} kcal
                </span>
              </div>

              {product.allergens && (
                <div className="p-2.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-300 flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  <span>
                    <strong>Allergens:</strong> {product.allergens}
                  </span>
                </div>
              )}

              {product.ingredients && (
                <div className="p-3 rounded-xl bg-white/5 border border-[var(--ff-border)] text-xs">
                  <span className="text-[var(--ff-muted)]">Ingredients: </span>
                  <span>{product.ingredients}</span>
                </div>
              )}

              <div className="grid grid-cols-2 gap-3">
                <label className="text-xs">
                  Serving (grams)
                  <input
                    type="number"
                    min={1}
                    value={servingGrams}
                    onChange={(e) =>
                      setServingGrams(Math.max(1, Number(e.target.value) || 1))
                    }
                    className="w-full mt-1 px-3 py-2 rounded-xl bg-black/40 border border-[var(--ff-border)] text-xs font-bold"
                  />
                </label>
                <label className="text-xs">
                  Meal Category
                  <select
                    value={mealCategory}
                    onChange={(e) =>
                      setMealCategory(e.target.value as MealCategory)
                    }
                    className="w-full mt-1 px-3 py-2 rounded-xl bg-black/40 border border-[var(--ff-border)] text-xs"
                  >
                    <option value="Breakfast">Breakfast</option>
                    <option value="Lunch">Lunch</option>
                    <option value="Evening Snacks">Evening Snacks</option>
                    <option value="Dinner">Dinner</option>
                  </select>
                </label>
              </div>

              <NutrientBreakdownTable
                servingNutrients={scaled}
                per100gNutrients={product.per100g}
                servingLabel={`${servingGrams}g`}
              />

              <button
                type="button"
                onClick={() => {
                  addDiaryEntry({
                    food: product,
                    mealCategory,
                    servingGrams,
                    servingLabel: `${servingGrams}g`,
                    confidence: 'High (Verified Database / Barcode)',
                  })
                  setSavedToast(true)
                  setTimeout(() => {
                    setSavedToast(false)
                    onSavedToDiary()
                  }, 900)
                }}
                className="w-full py-3 rounded-xl bg-lime-400 text-black font-bold text-sm flex items-center justify-center gap-2 cursor-pointer"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>
                  {savedToast ? 'Saved to Food Diary!' : `Save to ${mealCategory}`}
                </span>
              </button>
            </>
          )}
        </GlassCard>
      </div>
    </div>
  )
}
