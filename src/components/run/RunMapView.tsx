import {
  CheckCircle2,
  Compass,
  Heart,
  MapPin,
  Play,
  Plus,
  ShieldAlert,
  Trash2,
} from 'lucide-react'
import { useMemo, useState } from 'react'
import { useRun } from '../../context/RunContext'
import type { RunRoute } from '../../types/run'
import { haversineDistanceKm } from '../../utils/gpsTracking'
import { GlassCard } from '../common/GlassCard'
import { RunMapCanvas } from './RunMapCanvas'

interface RunMapViewProps {
  onStartRouteRun: (routeId: string) => void
}

type RouteFilter = 'all' | 'favorites' | 'completed' | 'create'

export function RunMapView({ onStartRouteRun }: RunMapViewProps) {
  const { data, addRoute, toggleFavoriteRoute, deleteRoute } = useRun()
  const [filter, setFilter] = useState<RouteFilter>('all')
  const [selectedRoute, setSelectedRoute] = useState<RunRoute | null>(
    data.routes[0] ?? null
  )

  // Custom Route Builder state
  const [draftPoints, setDraftPoints] = useState<{ lat: number; lng: number }[]>(
    []
  )
  const [routeName, setRouteName] = useState('')
  const [routeDesc, setRouteDesc] = useState('')
  const [routeDiff, setRouteDiff] = useState<RunRoute['difficulty']>('Moderate')

  const draftDistanceKm = useMemo(() => {
    let km = 0
    for (let i = 1; i < draftPoints.length; i++) {
      km += haversineDistanceKm(draftPoints[i - 1], draftPoints[i])
    }
    return Number(km.toFixed(2))
  }, [draftPoints])

  const filteredRoutes = useMemo(() => {
    if (filter === 'favorites') return data.routes.filter((r) => r.isFavorite)
    if (filter === 'completed')
      return data.routes.filter((r) => r.completedCount > 0)
    return data.routes
  }, [data.routes, filter])

  const handleSaveCustomRoute = (e: React.FormEvent) => {
    e.preventDefault()
    if (!routeName.trim() || draftPoints.length < 2) return
    const saved = addRoute({
      name: routeName.trim(),
      description: routeDesc.trim() || 'User-created custom running route.',
      distanceKm: draftDistanceKm,
      elevationGainMeters: 0,
      difficulty: routeDiff,
      points: draftPoints,
      verified: false, // Explicitly mark user-submitted routes as unverified
    })
    setSelectedRoute(saved)
    setDraftPoints([])
    setRouteName('')
    setRouteDesc('')
    setFilter('all')
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-bold tracking-tight flex items-center gap-2">
            <Compass className="w-5 h-5 text-lime-400" />
            <span>Route Discovery &amp; Explorer</span>
          </h2>
          <p className="text-xs text-[var(--ff-muted)] mt-0.5">
            Explore saved routes or plot your own custom path directly on the
            map. Unverified user-submitted routes are clearly badged.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {(
            [
              { id: 'all', label: 'All Routes' },
              { id: 'favorites', label: 'Saved' },
              { id: 'completed', label: 'Completed' },
              { id: 'create', label: '+ Create Route' },
            ] as { id: RouteFilter; label: string }[]
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setFilter(t.id)}
              className={`px-3.5 py-2 rounded-xl text-xs font-semibold cursor-pointer ${
                filter === t.id
                  ? 'bg-lime-400 text-black'
                  : 'bg-white/5 border border-[var(--ff-border)] text-[var(--ff-muted)]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* Interactive Map */}
      <RunMapCanvas
        points={
          filter === 'create' ? draftPoints : selectedRoute?.points ?? []
        }
        mapConfig={data.mapConfig}
        heightClass="h-72 sm:h-80"
        interactiveRouteDraw={filter === 'create'}
        onAddRoutePoint={(pt) => setDraftPoints((prev) => [...prev, pt])}
        label="Route Discovery Map"
      />

      {filter === 'create' ? (
        <GlassCard className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-base font-bold">Create Custom Route</h3>
              <p className="text-xs text-[var(--ff-muted)]">
                Click points along the map above to plot waypoints ({draftPoints.length}{' '}
                points • {draftDistanceKm.toFixed(2)} km).
              </p>
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() =>
                  setDraftPoints((prev) => prev.slice(0, -1))
                }
                disabled={draftPoints.length === 0}
                className="px-3 py-1.5 rounded-lg bg-white/5 text-xs cursor-pointer disabled:opacity-40"
              >
                Undo Point
              </button>
              <button
                type="button"
                onClick={() => setDraftPoints([])}
                disabled={draftPoints.length === 0}
                className="px-3 py-1.5 rounded-lg bg-white/5 text-xs cursor-pointer disabled:opacity-40"
              >
                Clear
              </button>
            </div>
          </div>

          <form
            onSubmit={handleSaveCustomRoute}
            className="grid grid-cols-1 md:grid-cols-3 gap-3"
          >
            <input
              type="text"
              value={routeName}
              onChange={(e) => setRouteName(e.target.value)}
              placeholder="Route name (e.g. Riverfront Loop)"
              required
              className="px-3 py-2 rounded-xl bg-black/40 border border-[var(--ff-border)] text-sm"
            />
            <select
              value={routeDiff}
              onChange={(e) =>
                setRouteDiff(e.target.value as RunRoute['difficulty'])
              }
              className="px-3 py-2 rounded-xl bg-black/40 border border-[var(--ff-border)] text-sm"
            >
              <option value="Easy">Easy</option>
              <option value="Moderate">Moderate</option>
              <option value="Challenging">Challenging</option>
            </select>
            <button
              type="submit"
              disabled={draftPoints.length < 2 || !routeName.trim()}
              className="px-4 py-2 rounded-xl bg-lime-400 text-black font-bold text-sm flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-40"
            >
              <Plus className="w-4 h-4" />
              <span>Save Custom Route</span>
            </button>
          </form>
        </GlassCard>
      ) : filteredRoutes.length === 0 ? (
        <GlassCard className="p-8 text-center space-y-3">
          <MapPin className="w-8 h-8 text-lime-400 mx-auto" />
          <div className="font-semibold text-base">
            No {filter === 'all' ? '' : filter} routes saved yet
          </div>
          <p className="text-xs text-[var(--ff-muted)] max-w-md mx-auto">
            Click <strong>+ Create Route</strong> to plot your own verified/custom
            neighborhood path, or record a live GPS run. We never display
            synthetic placeholder routes.
          </p>
          <button
            type="button"
            onClick={() => setFilter('create')}
            className="px-4 py-2 rounded-xl bg-lime-400 text-black text-xs font-bold cursor-pointer"
          >
            Plot Custom Route
          </button>
        </GlassCard>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredRoutes.map((route) => {
            const active = selectedRoute?.id === route.id
            return (
              <GlassCard
                key={route.id}
                interactive
                onClick={() => setSelectedRoute(route)}
                className={`space-y-3 ${
                  active ? 'border-lime-400/60' : ''
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex flex-wrap items-center gap-2 mb-1">
                      {route.verified ? (
                        <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-400/15 text-emerald-300 border border-emerald-400/30 font-semibold flex items-center gap-1">
                          <CheckCircle2 className="w-3 h-3" />
                          Verified
                        </span>
                      ) : (
                        <span className="text-[10px] px-2 py-0.5 rounded-full bg-amber-400/15 text-amber-300 border border-amber-400/30 font-semibold flex items-center gap-1">
                          <ShieldAlert className="w-3 h-3" />
                          User-Submitted (Unverified)
                        </span>
                      )}
                      <span className="text-[10px] px-2 py-0.5 rounded-full bg-white/10">
                        {route.difficulty}
                      </span>
                    </div>
                    <h3 className="font-bold text-base">{route.name}</h3>
                  </div>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation()
                        toggleFavoriteRoute(route.id)
                      }}
                      aria-label="Favorite route"
                      className="p-1.5 rounded-lg hover:bg-white/10 cursor-pointer"
                    >
                      <Heart
                        className={`w-4 h-4 ${
                          route.isFavorite
                            ? 'fill-rose-400 text-rose-400'
                            : 'text-[var(--ff-muted)]'
                        }`}
                      />
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation()
                        deleteRoute(route.id)
                      }}
                      aria-label="Delete route"
                      className="p-1.5 rounded-lg hover:bg-white/10 text-[var(--ff-muted)] hover:text-rose-400 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div className="flex items-center justify-between text-xs text-[var(--ff-muted)] pt-2 border-t border-[var(--ff-border)]">
                  <span>
                    <strong className="text-lime-400">
                      {route.distanceKm.toFixed(2)} km
                    </strong>{' '}
                    • +{route.elevationGainMeters}m • {route.completedCount} runs
                  </span>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation()
                      onStartRouteRun(route.id)
                    }}
                    className="px-3 py-1.5 rounded-lg bg-lime-400 text-black font-bold flex items-center gap-1 cursor-pointer"
                  >
                    <Play className="w-3 h-3" />
                    <span>Run Route</span>
                  </button>
                </div>
              </GlassCard>
            )
          })}
        </div>
      )}
    </div>
  )
}
