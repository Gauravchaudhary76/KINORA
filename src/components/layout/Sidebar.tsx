import {
  Award,
  CalendarDays,
  Camera,
  Dumbbell,
  Flame,
  Footprints,
  LayoutDashboard,
  Menu,
  Moon,
  Settings,
  Sun,
  Swords,
  X,
} from 'lucide-react'
import { useState } from 'react'
import type { NavSection, ThemeMode } from '../../types/fitness'

interface SidebarProps {
  activeSection: NavSection
  onSelect: (section: NavSection) => void
  userName: string
  streak: number
  themeMode: ThemeMode
  onToggleTheme: () => void
}

const NAV_ITEMS: {
  id: NavSection
  label: string
  icon: typeof LayoutDashboard
  badge?: string
}[] = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'run', label: 'FitForm Run', icon: Footprints },
  { id: 'library', label: 'Exercise Library', icon: Dumbbell },
  { id: 'coach', label: 'AI Form Coach', icon: Camera },
  { id: 'planner', label: 'Weekly Planner', icon: CalendarDays },
  { id: 'academy', label: 'Calisthenics Academy', icon: Swords },
  { id: 'achievements', label: 'Achievements', icon: Award },
  { id: 'profile', label: 'Profile & Settings', icon: Settings },
]

export function Sidebar({
  activeSection,
  onSelect,
  userName,
  streak,
  themeMode,
  onToggleTheme,
}: SidebarProps) {
  const [mobileOpen, setMobileOpen] = useState(false)

  const handleNav = (id: NavSection) => {
    onSelect(id)
    setMobileOpen(false)
  }

  return (
    <>
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex flex-col w-68 shrink-0 h-screen sticky top-0 p-4 border-r border-[var(--ff-border)] bg-black/25 backdrop-blur-xl">
        <div className="flex items-center gap-3 px-3 py-3 mb-6">
          <div className="w-10 h-10 rounded-xl bg-lime-400 text-black flex items-center justify-center font-extrabold text-lg shadow-[0_0_20px_rgba(163,230,53,0.45)]">
            FF
          </div>
          <div>
            <div className="font-bold text-lg tracking-tight leading-none">
              FitForm AI
            </div>
            <div className="text-[11px] text-lime-400 font-medium tracking-wider uppercase mt-1">
              Home Fitness &amp; Form
            </div>
          </div>
        </div>

        <nav className="flex-1 space-y-1.5" aria-label="Main navigation">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon
            const active = activeSection === item.id
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNav(item.id)}
                className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all cursor-pointer ${
                  active
                    ? 'bg-lime-400 text-black font-semibold shadow-[0_0_22px_rgba(163,230,53,0.3)]'
                    : 'text-[var(--ff-muted)] hover:text-[var(--ff-text)] hover:bg-white/5'
                }`}
              >
                <span className="flex items-center gap-3">
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{item.label}</span>
                </span>
                {item.badge && !active && (
                  <span className="text-[10px] px-1.5 py-0.5 rounded-md bg-white/5 border border-white/10 text-[var(--ff-muted)]">
                    {item.badge}
                  </span>
                )}
              </button>
            )
          })}
        </nav>

        <div className="mt-4 space-y-2.5">
          <button
            type="button"
            onClick={onToggleTheme}
            className="w-full px-3.5 py-2 rounded-xl border border-[var(--ff-border)] bg-white/5 hover:bg-white/10 text-xs font-semibold flex items-center justify-between cursor-pointer"
          >
            <span>{themeMode === 'dark' ? 'Dark Mode' : 'Light Mode'}</span>
            {themeMode === 'dark' ? (
              <Moon className="w-3.5 h-3.5 text-lime-400" />
            ) : (
              <Sun className="w-3.5 h-3.5 text-lime-500" />
            )}
          </button>

          <div className="glass-panel rounded-xl p-3.5 flex items-center justify-between">
            <div>
              <div className="text-xs text-[var(--ff-muted)]">Active Athlete</div>
              <div className="text-sm font-semibold truncate max-w-[130px]">
                {userName}
              </div>
            </div>
            <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-lime-400/15 border border-lime-400/30 text-lime-400 text-xs font-bold">
              <Flame className="w-3.5 h-3.5" />
              <span>{streak}d</span>
            </div>
          </div>
        </div>
      </aside>

      {/* Mobile Top Header */}
      <header className="lg:hidden sticky top-0 z-40 flex items-center justify-between px-4 py-3 border-b border-[var(--ff-border)] bg-[var(--ff-bg)]/90 backdrop-blur-lg">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-lime-400 text-black flex items-center justify-center font-extrabold text-sm">
            FF
          </div>
          <span className="font-bold text-base">FitForm AI</span>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1 px-2 py-1 rounded-lg bg-lime-400/15 border border-lime-400/30 text-lime-400 text-xs font-bold">
            <Flame className="w-3.5 h-3.5" />
            <span>{streak}</span>
          </div>
          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            aria-label="Toggle navigation menu"
            className="p-2 rounded-lg border border-[var(--ff-border)] hover:bg-white/5"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </header>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="lg:hidden fixed inset-0 z-50 bg-black/70 backdrop-blur-sm">
          <div className="w-72 h-full bg-[var(--ff-surface-solid)] border-r border-[var(--ff-border)] p-4 flex flex-col">
            <div className="flex items-center justify-between mb-6">
              <span className="font-bold text-lg">FitForm AI</span>
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                aria-label="Close navigation menu"
                className="p-1.5 rounded-lg hover:bg-white/5"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <nav className="space-y-1.5 flex-1">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon
                const active = activeSection === item.id
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleNav(item.id)}
                    className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-medium ${
                      active
                        ? 'bg-lime-400 text-black font-semibold'
                        : 'text-[var(--ff-muted)] hover:bg-white/5'
                    }`}
                  >
                    <span className="flex items-center gap-3">
                      <Icon className="w-4 h-4" />
                      <span>{item.label}</span>
                    </span>
                    {item.badge && !active && (
                      <span className="text-[10px] px-1.5 py-0.5 rounded bg-white/5">
                        {item.badge}
                      </span>
                    )}
                  </button>
                )
              })}
            </nav>
          </div>
        </div>
      )}
    </>
  )
}
