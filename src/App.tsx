import { AnimatePresence, motion } from 'framer-motion'
import { Suspense, lazy, useState } from 'react'
import { DashboardView } from './components/dashboard/DashboardView'
import { Sidebar } from './components/layout/Sidebar'
import { ExerciseLibraryView } from './components/library/ExerciseLibraryView'
import { WeeklyPlannerView } from './components/planner/WeeklyPlannerView'
import { ProfileSettingsView } from './components/profile/ProfileSettingsView'
import { AppProvider, useApp } from './context/AppContext'
import { RunProvider } from './context/RunContext'
import type { NavSection } from './types/fitness'
import { computeCurrentStreak } from './utils/stats'

const RunModuleView = lazy(() =>
  import('./components/run/RunModuleView').then((m) => ({
    default: m.RunModuleView,
  }))
)

const AiFormCoachView = lazy(() =>
  import('./components/coach/AiFormCoachView').then((m) => ({
    default: m.AiFormCoachView,
  }))
)
const CalisthenicsAcademyView = lazy(() =>
  import('./components/academy/CalisthenicsAcademyView').then((m) => ({
    default: m.CalisthenicsAcademyView,
  }))
)
const AchievementsView = lazy(() =>
  import('./components/achievements/AchievementsView').then((m) => ({
    default: m.AchievementsView,
  }))
)

function SectionLoader() {
  return (
    <div className="flex flex-col items-center justify-center min-h-[320px] gap-3">
      <div className="w-10 h-10 rounded-full border-2 border-lime-400 border-t-transparent animate-spin" />
      <span className="text-xs font-semibold uppercase tracking-widest text-lime-400">
        Loading Module...
      </span>
    </div>
  )
}

function AppShell() {
  const [activeSection, setActiveSection] = useState<NavSection>('dashboard')
  const { state, updateProfile } = useApp()
  const streak = computeCurrentStreak(state.logs)

  const bgClass = `bg-${state.profile.backgroundStyle}`

  const toggleTheme = () => {
    updateProfile(
      { themeMode: state.profile.themeMode === 'dark' ? 'light' : 'dark' },
      false
    )
  }

  const handleSelectSection = (section: NavSection) => {
    setActiveSection(section)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const renderContent = () => {
    switch (activeSection) {
      case 'dashboard':
        return <DashboardView onNavigate={handleSelectSection} />
      case 'run':
        return <RunModuleView />
      case 'library':
        return <ExerciseLibraryView />
      case 'planner':
        return <WeeklyPlannerView />
      case 'profile':
        return <ProfileSettingsView />
      case 'coach':
        return <AiFormCoachView />
      case 'academy':
        return <CalisthenicsAcademyView />
      case 'achievements':
        return <AchievementsView />
    }
  }

  return (
    <div
      className={`min-h-screen flex flex-col lg:flex-row ${bgClass} transition-colors duration-300`}
    >
      <Sidebar
        activeSection={activeSection}
        onSelect={handleSelectSection}
        userName={state.profile.name}
        streak={streak}
        themeMode={state.profile.themeMode}
        onToggleTheme={toggleTheme}
      />
      <main className="flex-1 min-w-0 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
        <Suspense fallback={<SectionLoader />}>
          <AnimatePresence mode="wait">
            <motion.div
              key={activeSection}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.2 }}
            >
              {renderContent()}
            </motion.div>
          </AnimatePresence>
        </Suspense>
      </main>
    </div>
  )
}

export function App() {
  return (
    <AppProvider>
      <RunProvider>
        <AppShell />
      </RunProvider>
    </AppProvider>
  )
}

export default App
