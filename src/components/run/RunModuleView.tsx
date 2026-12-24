import { Compass, Home, Navigation, User, Users } from 'lucide-react'
import { useState } from 'react'
import { useRun } from '../../context/RunContext'
import type { RunSubTab } from '../../types/run'
import { LiveRunTrackerView } from './LiveRunTrackerView'
import { RunActivityDetailView } from './RunActivityDetailView'
import { RunFeedView } from './RunFeedView'
import { RunHomeView } from './RunHomeView'
import { RunMapView } from './RunMapView'
import { RunProfileView } from './RunProfileView'

const RUN_TABS: { id: RunSubTab; label: string; icon: typeof Home }[] = [
  { id: 'home', label: 'Home', icon: Home },
  { id: 'map', label: 'Map', icon: Compass },
  { id: 'record', label: 'Record', icon: Navigation },
  { id: 'feed', label: 'Feed', icon: Users },
  { id: 'profile', label: 'Profile', icon: User },
]

export function RunModuleView() {
  const { data } = useRun()
  const [activeTab, setActiveTab] = useState<RunSubTab>('home')
  const [selectedActivityId, setSelectedActivityId] = useState<string | null>(
    null
  )
  const [linkedRouteId, setLinkedRouteId] = useState<string | undefined>(
    undefined
  )

  const selectedActivity = selectedActivityId
    ? data.activities.find((a) => a.id === selectedActivityId) ?? null
    : null

  const handleOpenActivity = (id: string) => {
    setSelectedActivityId(id)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const handleTabSwitch = (tab: RunSubTab) => {
    setSelectedActivityId(null)
    setActiveTab(tab)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  return (
    <div className="space-y-6 pb-20 lg:pb-6">
      {/* Desktop / Top Navigation Strip */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--ff-border)] pb-4">
        <div className="flex items-center gap-3">
          <div className="px-3 py-1 rounded-full bg-[var(--ff-accent)] text-black text-[11px] font-extrabold tracking-[0.14em] uppercase">
            KINORA Run
          </div>
          <span className="text-xs text-[var(--ff-muted)] hidden sm:inline">
            Telemetry GPS Tracker &amp; Route Explorer
          </span>
        </div>

        <nav
          className="hidden sm:flex items-center gap-1 bg-white/[0.04] p-1 rounded-xl border border-[var(--ff-border)]"
          aria-label="Running navigation"
        >
          {RUN_TABS.map((tab) => {
            const Icon = tab.icon
            const active = !selectedActivity && activeTab === tab.id
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => handleTabSwitch(tab.id)}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer ${
                  active
                    ? 'bg-[var(--ff-accent)] text-black shadow-[0_0_16px_var(--ff-accent-glow)]'
                    : 'text-[var(--ff-muted)] hover:text-[var(--ff-text)]'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{tab.label}</span>
              </button>
            )
          })}
        </nav>
      </div>

      {/* Main Content */}
      {selectedActivity ? (
        <RunActivityDetailView
          activity={selectedActivity}
          onBack={() => setSelectedActivityId(null)}
        />
      ) : activeTab === 'home' ? (
        <RunHomeView
          onOpenActivity={handleOpenActivity}
          onSwitchTab={handleTabSwitch}
        />
      ) : activeTab === 'map' ? (
        <RunMapView
          onStartRouteRun={(routeId) => {
            setLinkedRouteId(routeId)
            handleTabSwitch('record')
          }}
        />
      ) : activeTab === 'record' ? (
        <LiveRunTrackerView
          selectedRouteId={linkedRouteId}
          onRunFinished={(act) => {
            setLinkedRouteId(undefined)
            setSelectedActivityId(act.id)
          }}
        />
      ) : activeTab === 'feed' ? (
        <RunFeedView onOpenActivity={handleOpenActivity} />
      ) : (
        <RunProfileView />
      )}

      {/* Mobile-First Bottom Navigation Bar */}
      <nav
        aria-label="Mobile running navigation"
        className="sm:hidden fixed bottom-0 left-0 right-0 z-40 border-t border-[var(--ff-border)] bg-[var(--ff-bg)]/95 backdrop-blur-xl px-2 py-1.5 flex items-center justify-around"
      >
        {RUN_TABS.map((tab) => {
          const Icon = tab.icon
          const active = !selectedActivity && activeTab === tab.id
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => handleTabSwitch(tab.id)}
              className={`flex flex-col items-center gap-0.5 px-3 py-1 rounded-xl text-[10px] font-semibold cursor-pointer ${
                active ? 'text-lime-400' : 'text-[var(--ff-muted)]'
              }`}
            >
              <Icon
                className={`w-5 h-5 ${
                  tab.id === 'record'
                    ? 'p-0.5 rounded-full bg-lime-400 text-black'
                    : ''
                }`}
              />
              <span>{tab.label}</span>
            </button>
          )
        })}
      </nav>
    </div>
  )
}
