import {
  Activity,
  BookOpen,
  Camera,
  History,
  ScanBarcode,
} from 'lucide-react'
import { useState } from 'react'
import type { FuelScanTab } from '../../types/nutrition'
import { BarcodeScannerView } from './BarcodeScannerView'
import { FoodDiaryView } from './FoodDiaryView'
import { FoodScannerView } from './FoodScannerView'
import { MealHistoryView } from './MealHistoryView'
import { NutritionDashboardView } from './NutritionDashboardView'

const FUELSCAN_TABS: {
  id: FuelScanTab
  label: string
  icon: typeof Camera
}[] = [
  { id: 'scanner', label: 'Food Scanner', icon: Camera },
  { id: 'barcode', label: 'Barcode Scanner', icon: ScanBarcode },
  { id: 'diary', label: 'Food Diary', icon: BookOpen },
  { id: 'dashboard', label: 'Nutrition Dashboard', icon: Activity },
  { id: 'history', label: 'Meal History', icon: History },
]

export function FuelScanModuleView() {
  const [activeTab, setActiveTab] = useState<FuelScanTab>('scanner')

  const switchTab = (tab: FuelScanTab) => {
    setActiveTab(tab)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  return (
    <div className="space-y-6 pb-20 lg:pb-6">
      {/* Desktop / Top Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--ff-border)] pb-4">
        <div className="flex items-center gap-3">
          <div className="px-3 py-1 rounded-full bg-[var(--ff-accent)] text-black text-[11px] font-extrabold tracking-[0.14em] uppercase">
            FuelScan
          </div>
          <span className="text-xs text-[var(--ff-muted)] hidden sm:inline">
            AI Nutrition Studio &amp; Micronutrient Analyzer
          </span>
        </div>

        <nav
          className="hidden sm:flex flex-wrap items-center gap-1 bg-white/[0.04] p-1 rounded-xl border border-[var(--ff-border)]"
          aria-label="FuelScan navigation"
        >
          {FUELSCAN_TABS.map((t) => {
            const Icon = t.icon
            const active = activeTab === t.id
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => switchTab(t.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer ${
                  active
                    ? 'bg-[var(--ff-accent)] text-black shadow-[0_0_16px_var(--ff-accent-glow)]'
                    : 'text-[var(--ff-muted)] hover:text-[var(--ff-text)]'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{t.label}</span>
              </button>
            )
          })}
        </nav>
      </div>

      {/* Active View */}
      {activeTab === 'scanner' && (
        <FoodScannerView onSavedToDiary={() => switchTab('diary')} />
      )}
      {activeTab === 'barcode' && (
        <BarcodeScannerView onSavedToDiary={() => switchTab('diary')} />
      )}
      {activeTab === 'diary' && <FoodDiaryView />}
      {activeTab === 'dashboard' && <NutritionDashboardView />}
      {activeTab === 'history' && <MealHistoryView />}

      {/* Mobile-First Bottom Navigation */}
      <nav
        aria-label="Mobile FuelScan navigation"
        className="sm:hidden fixed bottom-0 left-0 right-0 z-40 border-t border-[var(--ff-border)] bg-[var(--ff-bg)]/95 backdrop-blur-xl px-1.5 py-1.5 flex items-center justify-around"
      >
        {FUELSCAN_TABS.map((t) => {
          const Icon = t.icon
          const active = activeTab === t.id
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => switchTab(t.id)}
              className={`flex flex-col items-center gap-0.5 px-2 py-1 rounded-xl text-[10px] font-semibold cursor-pointer ${
                active ? 'text-lime-400' : 'text-[var(--ff-muted)]'
              }`}
            >
              <Icon className="w-5 h-5" />
              <span className="truncate max-w-[64px]">
                {t.label.replace(' Scanner', '').replace('Nutrition ', '')}
              </span>
            </button>
          )
        })}
      </nav>
    </div>
  )
}
