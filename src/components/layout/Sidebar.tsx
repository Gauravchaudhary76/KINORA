import {
  Award,
  CalendarDays,
  Camera,
  Cloud,
  Dumbbell,
  Flame,
  Footprints,
  LayoutDashboard,
  LogIn,
  LogOut,
  Menu,
  Moon,
  RefreshCw,
  Settings,
  Sun,
  Swords,
  Utensils,
  X,
} from 'lucide-react'
import { useState } from 'react'
import { useAuth } from '../../context/AuthContext'
import type { NavSection, ThemeMode } from '../../types/fitness'

interface SidebarProps {
  activeSection: NavSection
  onSelect: (section: NavSection) => void
  userName: string
  streak: number
  themeMode: ThemeMode
  onToggleTheme: () => void
}

const NAV_GROUPS: {
  group: string
  items: { id: NavSection; label: string; icon: typeof LayoutDashboard }[]
}[] = [
  {
    group: 'Core',
    items: [
      { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
      { id: 'run', label: 'KINORA Run', icon: Footprints },
      { id: 'fuelscan', label: 'FuelScan', icon: Utensils },
    ],
  },
  {
    group: 'Train',
    items: [
      { id: 'library', label: 'Exercise Library', icon: Dumbbell },
      { id: 'coach', label: 'AI Form Coach', icon: Camera },
      { id: 'planner', label: 'Weekly Planner', icon: CalendarDays },
      { id: 'academy', label: 'Calisthenics Academy', icon: Swords },
    ],
  },
  {
    group: 'Journey',
    items: [
      { id: 'achievements', label: 'Achievements', icon: Award },
      { id: 'profile', label: 'Profile & Settings', icon: Settings },
    ],
  },
]

const MOBILE_FIVE_PILLARS: {
  id: NavSection
  shortLabel: string
  icon: typeof LayoutDashboard
}[] = [
  { id: 'dashboard', shortLabel: 'Home', icon: LayoutDashboard },
  { id: 'library', shortLabel: 'Train', icon: Dumbbell },
  { id: 'run', shortLabel: 'Run', icon: Footprints },
  { id: 'fuelscan', shortLabel: 'Nutrition', icon: Utensils },
  { id: 'achievements', shortLabel: 'Progress', icon: Award },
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
  const { user, syncStatus, openAuthModal, signOut, syncNow } = useAuth()

  const handleNav = (id: NavSection) => {
    onSelect(id)
    setMobileOpen(false)
  }

  const hideGlobalBottomBar =
    activeSection === 'run' || activeSection === 'fuelscan'

  return (
    <>
      {/* Desktop Architectural Sidebar */}
      <aside className="hidden lg:flex flex-col w-72 shrink-0 h-screen sticky top-0 p-5 border-r border-[var(--ff-border)] bg-[var(--ff-surface)]/80 backdrop-blur-xl">
        <div className="px-2 py-2 mb-6">
          <div className="flex items-center gap-3">
            <img
              src="/favicon.png"
              alt="KINORA"
              className="w-10 h-10 rounded-xl object-cover border border-white/10 shadow-sm shrink-0"
            />
            <div className="font-extrabold text-xl tracking-wide leading-none">
              KINORA
            </div>
          </div>
          <div className="text-[11px] text-lime-400 font-semibold tracking-[0.14em] uppercase mt-2.5">
            Move Better. Live Stronger
          </div>
        </div>

        <nav
          className="flex-1 space-y-5 overflow-y-auto pr-1"
          aria-label="Main navigation"
        >
          {NAV_GROUPS.map((grp) => (
            <div key={grp.group} className="space-y-1">
              <div className="px-3 text-[10px] font-bold uppercase tracking-[0.18em] text-[var(--ff-muted)] mb-1.5">
                {grp.group}
              </div>
              {grp.items.map((item) => {
                const Icon = item.icon
                const active = activeSection === item.id
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleNav(item.id)}
                    className={`group relative w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-all cursor-pointer ${
                      active
                        ? 'bg-lime-400 text-black shadow-sm'
                        : 'text-[var(--ff-muted)] hover:text-[var(--ff-text)] hover:bg-white/5'
                    }`}
                  >
                    <span className="flex items-center gap-3">
                      <Icon className="w-4 h-4 shrink-0" />
                      <span>{item.label}</span>
                    </span>
                    {active && (
                      <span className="w-1.5 h-1.5 rounded-full bg-black/70" />
                    )}
                  </button>
                )
              })}
            </div>
          ))}
        </nav>

        <div className="mt-4 pt-4 border-t border-[var(--ff-border)] space-y-2.5">
          <button
            type="button"
            onClick={onToggleTheme}
            className="w-full px-3.5 py-2 rounded-xl border border-[var(--ff-border)] bg-white/5 hover:bg-white/10 text-xs font-semibold flex items-center justify-between cursor-pointer transition"
          >
            <span>{themeMode === 'dark' ? 'Dark Mode' : 'Light Mode'}</span>
            {themeMode === 'dark' ? (
              <Moon className="w-3.5 h-3.5 text-lime-400" />
            ) : (
              <Sun className="w-3.5 h-3.5 text-lime-500" />
            )}
          </button>

          <div className="glass-panel rounded-xl p-3 space-y-2.5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-8 h-8 rounded-lg bg-white/10 flex items-center justify-center text-xs font-bold text-lime-400 shrink-0">
                  {(user?.displayName || userName).slice(0, 2).toUpperCase()}
                </div>
                <div className="min-w-0">
                  <div className="text-[10px] uppercase tracking-wider text-[var(--ff-muted)] flex items-center gap-1">
                    {user ? (
                      <>
                        <Cloud className="w-3 h-3 text-emerald-400" />
                        <span>
                          {syncStatus === 'syncing'
                            ? 'Syncing...'
                            : syncStatus === 'error'
                              ? 'Sync Error'
                              : 'Cloud Synced'}
                        </span>
                      </>
                    ) : (
                      <span>Local Guest</span>
                    )}
                  </div>
                  <div className="text-xs font-bold truncate">
                    {user?.email || userName}
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-lime-400/15 border border-lime-400/25 text-lime-400 text-xs font-bold shrink-0">
                <Flame className="w-3.5 h-3.5" />
                <span className="kin-num">{streak}d</span>
              </div>
            </div>

            {user ? (
              <div className="grid grid-cols-2 gap-1.5 pt-1 border-t border-[var(--ff-border)]">
                <button
                  type="button"
                  onClick={() => void syncNow()}
                  className="px-2.5 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-[11px] font-semibold flex items-center justify-center gap-1 cursor-pointer"
                >
                  <RefreshCw className="w-3 h-3 text-lime-400" />
                  <span>Sync</span>
                </button>
                <button
                  type="button"
                  onClick={() => void signOut()}
                  className="px-2.5 py-1.5 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 text-rose-300 text-[11px] font-semibold flex items-center justify-center gap-1 cursor-pointer"
                >
                  <LogOut className="w-3 h-3" />
                  <span>Sign Out</span>
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => openAuthModal('signin')}
                className="w-full py-2 rounded-lg bg-lime-400 text-black hover:bg-lime-300 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition"
              >
                <LogIn className="w-3.5 h-3.5" />
                <span>Sign In / Sign Up</span>
              </button>
            )}
          </div>
        </div>
      </aside>

      {/* Mobile Top Header */}
      <header className="lg:hidden sticky top-0 z-40 flex items-center justify-between px-4 py-2.5 border-b border-[var(--ff-border)] bg-[var(--ff-bg)]/95 backdrop-blur-lg">
        <div>
          <div className="flex items-center gap-2">
            <img
              src="/favicon.png"
              alt="KINORA"
              className="w-8 h-8 rounded-lg object-cover border border-white/10 shrink-0"
            />
            <span className="font-extrabold text-base tracking-wide leading-none">
              KINORA
            </span>
          </div>
          <div className="text-[10px] text-lime-400 font-medium tracking-wider uppercase mt-1 leading-none">
            Move Better. Live Stronger
          </div>
        </div>

        <div className="flex items-center gap-2">
          {user ? (
            <button
              type="button"
              onClick={() => void syncNow()}
              title={`Synced: ${user.email ?? user.displayName}`}
              className="flex items-center gap-1 px-2 py-1 rounded-lg bg-emerald-400/15 border border-emerald-400/30 text-emerald-300 text-[11px] font-semibold cursor-pointer"
            >
              <Cloud className="w-3.5 h-3.5" />
              <span className="hidden xs:inline">Synced</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => openAuthModal('signin')}
              className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-lime-400 text-black text-[11px] font-bold cursor-pointer"
            >
              <LogIn className="w-3 h-3" />
              <span>Sign In</span>
            </button>
          )}
          <div className="flex items-center gap-1 px-2 py-1 rounded-lg bg-lime-400/15 border border-lime-400/25 text-lime-400 text-xs font-bold">
            <Flame className="w-3.5 h-3.5" />
            <span className="kin-num">{streak}</span>
          </div>
          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            aria-label="Toggle navigation menu"
            className="p-2 rounded-lg border border-[var(--ff-border)] hover:bg-white/5 cursor-pointer"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </header>

      {/* Mobile Drawer (full navigation access) */}
      {mobileOpen && (
        <div className="lg:hidden fixed inset-0 z-50 bg-black/75 backdrop-blur-sm">
          <div className="w-72 h-full bg-[var(--ff-surface-solid)] border-r border-[var(--ff-border)] p-4 flex flex-col">
            <div className="flex items-center justify-between mb-6">
              <div>
                <span className="font-extrabold text-lg">KINORA</span>
                <div className="text-[10px] text-lime-400 uppercase tracking-wider">
                  Move Better. Live Stronger
                </div>
              </div>
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                aria-label="Close navigation menu"
                className="p-1.5 rounded-lg hover:bg-white/5 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <nav className="space-y-4 flex-1 overflow-y-auto">
              {NAV_GROUPS.map((grp) => (
                <div key={grp.group} className="space-y-1">
                  <div className="px-3 text-[10px] font-bold uppercase tracking-[0.16em] text-[var(--ff-muted)]">
                    {grp.group}
                  </div>
                  {grp.items.map((item) => {
                    const Icon = item.icon
                    const active = activeSection === item.id
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => handleNav(item.id)}
                        className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold ${
                          active
                            ? 'bg-lime-400 text-black'
                            : 'text-[var(--ff-muted)] hover:bg-white/5'
                        }`}
                      >
                        <Icon className="w-4 h-4" />
                        <span>{item.label}</span>
                      </button>
                    )
                  })}
                </div>
              ))}
            </nav>

            <div className="pt-4 mt-4 border-t border-[var(--ff-border)] space-y-2">
              {user ? (
                <div className="space-y-2">
                  <div className="text-xs font-semibold truncate text-[var(--ff-muted)]">
                    Signed in: <span className="text-[var(--ff-text)]">{user.email}</span>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => void syncNow()}
                      className="px-3 py-2 rounded-xl bg-white/5 border border-[var(--ff-border)] text-xs font-semibold flex items-center justify-center gap-1 cursor-pointer"
                    >
                      <RefreshCw className="w-3.5 h-3.5 text-lime-400" />
                      <span>Sync Now</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        void signOut()
                        setMobileOpen(false)
                      }}
                      className="px-3 py-2 rounded-xl bg-rose-500/15 text-rose-300 text-xs font-semibold flex items-center justify-center gap-1 cursor-pointer"
                    >
                      <LogOut className="w-3.5 h-3.5" />
                      <span>Sign Out</span>
                    </button>
                  </div>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setMobileOpen(false)
                    openAuthModal('signin')
                  }}
                  className="w-full py-2.5 rounded-xl bg-lime-400 text-black text-xs font-bold flex items-center justify-center gap-2 cursor-pointer"
                >
                  <LogIn className="w-4 h-4" />
                  <span>Sign In / Sign Up</span>
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Mobile 5-Section Bottom Dock (Home, Train, Run, Nutrition, Progress) */}
      {!hideGlobalBottomBar && (
        <nav
          aria-label="Mobile quick navigation"
          className="lg:hidden fixed bottom-0 left-0 right-0 z-40 border-t border-[var(--ff-border)] bg-[var(--ff-bg)]/95 backdrop-blur-xl px-2 py-1.5 flex items-center justify-around"
        >
          {MOBILE_FIVE_PILLARS.map((p) => {
            const Icon = p.icon
            const active = activeSection === p.id
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => handleNav(p.id)}
                className={`flex flex-col items-center gap-0.5 px-3 py-1 rounded-xl text-[10px] font-semibold cursor-pointer ${
                  active ? 'text-lime-400' : 'text-[var(--ff-muted)]'
                }`}
              >
                <Icon className="w-5 h-5" />
                <span>{p.shortLabel}</span>
              </button>
            )
          })}
        </nav>
      )}
    </>
  )
}
