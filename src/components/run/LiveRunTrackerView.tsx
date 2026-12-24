import {
  AlertTriangle,
  CheckCircle2,
  Flag,
  MapPin,
  Navigation,
  Pause,
  Play,
  Radio,
  ShieldCheck,
  Zap,
} from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { useApp } from '../../context/AppContext'
import { useRun } from '../../context/RunContext'
import type { GpsPoint, GpsSignalQuality, RunActivity, RunType } from '../../types/run'
import {
  classifyGpsSignal,
  computeElevationGain,
  computePaceAndSpeed,
  createBrowserGeolocationAdapter,
  estimateRunCalories,
  filterGpsPoint,
  formatDurationClock,
  formatPace,
  type GpsTrackingAdapter,
  type GpsTrackingError,
} from '../../utils/gpsTracking'
import { GlassCard } from '../common/GlassCard'
import { RunMapCanvas } from './RunMapCanvas'

interface LiveRunTrackerViewProps {
  selectedRouteId?: string
  onRunFinished: (activity: RunActivity) => void
}

const RUN_TYPES: RunType[] = ['Easy', 'Tempo', 'Intervals', 'Long Run', 'Trail']

export function LiveRunTrackerView({
  selectedRouteId,
  onRunFinished,
}: LiveRunTrackerViewProps) {
  const { state: appState } = useApp()
  const { data, finishAndSaveRun, saveDraftRun, updateAthlete } = useRun()

  const [status, setStatus] = useState<'idle' | 'tracking' | 'paused' | 'auto-paused'>(
    'idle'
  )
  const [runType, setRunType] = useState<RunType>('Easy')
  const [points, setPoints] = useState<GpsPoint[]>([])
  const [distanceKm, setDistanceKm] = useState(0)
  const [movingSeconds, setMovingSeconds] = useState(0)
  const [totalSeconds, setTotalSeconds] = useState(0)
  const [currentSpeedKmh, setCurrentSpeedKmh] = useState(0)
  const [signalQuality, setSignalQuality] = useState<GpsSignalQuality>('lost')
  const [accuracyMeters, setAccuracyMeters] = useState<number | null>(null)
  const [gpsError, setGpsError] = useState<GpsTrackingError | null>(null)
  const [noiseWarning, setNoiseWarning] = useState<string | null>(null)

  const adapterRef = useRef<GpsTrackingAdapter | null>(null)
  const startedAtRef = useRef<string | null>(null)
  const lastAcceptedMsRef = useRef<number>(0)
  const pointsRef = useRef<GpsPoint[]>([])

  useEffect(() => {
    pointsRef.current = points
  }, [points])

  // Cleanup GPS watch on unmount
  useEffect(() => {
    return () => {
      adapterRef.current?.stop()
    }
  }, [])

  // Active & total timers + Auto-Pause detection
  useEffect(() => {
    if (status === 'idle') return
    const id = window.setInterval(() => {
      setTotalSeconds((prev) => prev + 1)
      if (status === 'tracking') {
        setMovingSeconds((prev) => prev + 1)

        if (
          data.athlete.autoPauseEnabled &&
          lastAcceptedMsRef.current > 0 &&
          Date.now() - lastAcceptedMsRef.current > 12000
        ) {
          setStatus('auto-paused')
          setCurrentSpeedKmh(0)
        }
      }
    }, 1000)
    return () => window.clearInterval(id)
  }, [status, data.athlete.autoPauseEnabled])

  const handleIncomingPoint = useCallback(
    (candidate: GpsPoint) => {
      setGpsError(null)
      setAccuracyMeters(Math.round(candidate.accuracy))
      setSignalQuality(classifyGpsSignal(candidate.accuracy))

      const lastPoint =
        pointsRef.current.length > 0
          ? pointsRef.current[pointsRef.current.length - 1]
          : null

      const result = filterGpsPoint(lastPoint, candidate)
      if (!result.accepted) {
        if (result.reason === 'poor_accuracy') {
          setNoiseWarning(
            `Low GPS accuracy (${Math.round(candidate.accuracy)}m) — waiting for sharper signal.`
          )
        } else if (result.reason === 'speed_jump') {
          setNoiseWarning('Filtered unrealistic GPS location jump.')
        }
        return
      }

      setNoiseWarning(null)
      lastAcceptedMsRef.current = Date.now()
      if (status === 'auto-paused') {
        setStatus('tracking')
      }

      setCurrentSpeedKmh(Number(result.speedKmh.toFixed(1)))
      setDistanceKm((prev) => Number((prev + result.deltaKm).toFixed(3)))
      const nextPoints = [...pointsRef.current, candidate]
      pointsRef.current = nextPoints
      setPoints(nextPoints)
      if (startedAtRef.current) {
        saveDraftRun({
          id: `draft-${startedAtRef.current}`,
          startedAt: startedAtRef.current,
          points: nextPoints,
          elapsedActiveSeconds: movingSeconds,
          status: 'tracking',
          selectedRouteId,
          savedAt: new Date().toISOString(),
        })
      }
    },
    [movingSeconds, saveDraftRun, selectedRouteId, status]
  )

  const startWatchingGps = () => {
    adapterRef.current?.stop()
    const adapter = createBrowserGeolocationAdapter()
    adapterRef.current = adapter
    adapter.start(handleIncomingPoint, (err) => {
      setGpsError(err)
      if (err.code === 'POSITION_UNAVAILABLE') {
        setSignalQuality('lost')
      }
    })
  }

  const handleStartRun = () => {
    setGpsError(null)
    setNoiseWarning(null)
    setPoints([])
    setDistanceKm(0)
    setMovingSeconds(0)
    setTotalSeconds(0)
    setCurrentSpeedKmh(0)
    startedAtRef.current = new Date().toISOString()
    lastAcceptedMsRef.current = Date.now()
    setStatus('tracking')
    startWatchingGps()
  }

  const handleResumeDraft = () => {
    if (!data.draftRun) return
    setPoints(data.draftRun.points)
    let km = 0
    for (let i = 1; i < data.draftRun.points.length; i++) {
      const res = filterGpsPoint(data.draftRun.points[i - 1], data.draftRun.points[i])
      km += res.deltaKm
    }
    setDistanceKm(Number(km.toFixed(3)))
    setMovingSeconds(data.draftRun.elapsedActiveSeconds)
    setTotalSeconds(data.draftRun.elapsedActiveSeconds)
    startedAtRef.current = data.draftRun.startedAt
    lastAcceptedMsRef.current = Date.now()
    setStatus('tracking')
    startWatchingGps()
  }

  const handlePause = () => {
    adapterRef.current?.stop()
    setCurrentSpeedKmh(0)
    setStatus('paused')
  }

  const handleResume = () => {
    lastAcceptedMsRef.current = Date.now()
    setStatus('tracking')
    startWatchingGps()
  }

  const handleFinishRun = () => {
    adapterRef.current?.stop()
    const activity = finishAndSaveRun({
      runType,
      points,
      startedAt: startedAtRef.current ?? new Date().toISOString(),
      endedAt: new Date().toISOString(),
      movingSeconds: Math.max(1, movingSeconds),
      totalSeconds: Math.max(1, totalSeconds),
      routeId: selectedRouteId,
    })
    setStatus('idle')
    onRunFinished(activity)
  }

  const { avgPaceMinPerKm } = computePaceAndSpeed(distanceKm, movingSeconds)
  const currentPace =
    currentSpeedKmh > 0.5 ? Number((60 / currentSpeedKmh).toFixed(2)) : 0
  const calories = estimateRunCalories(distanceKm, appState.profile.weightKg)
  const elev = computeElevationGain(points)
  const currentLoc =
    points.length > 0 ? points[points.length - 1] : null

  return (
    <div className="space-y-5">
      {/* Privacy & Foreground Notice */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-bold tracking-tight flex items-center gap-2">
            <Navigation className="w-5 h-5 text-lime-400" />
            <span>Live GPS Run Tracker</span>
          </h2>
          <p className="text-xs text-[var(--ff-muted)] mt-0.5">
            Keep this tab open in the foreground for uninterrupted browser GPS
            recording. Native background GPS adapter ready.
          </p>
        </div>

        {/* GPS Accuracy Pill */}
        <div
          className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-xl text-xs font-semibold border ${
            signalQuality === 'excellent' || signalQuality === 'good'
              ? 'bg-lime-400/15 border-lime-400/35 text-lime-300'
              : signalQuality === 'fair'
                ? 'bg-amber-400/15 border-amber-400/35 text-amber-300'
                : 'bg-white/5 border-[var(--ff-border)] text-[var(--ff-muted)]'
          }`}
        >
          <Radio className="w-3.5 h-3.5" />
          <span>
            GPS: {signalQuality.toUpperCase()}
            {accuracyMeters !== null ? ` (±${accuracyMeters}m)` : ''}
          </span>
        </div>
      </div>

      {/* Interrupted Draft Recovery Banner */}
      {status === 'idle' && data.draftRun && data.draftRun.points.length > 0 && (
        <GlassCard className="border-amber-400/40 bg-amber-400/10 flex flex-wrap items-center justify-between gap-3">
          <div className="text-sm">
            <strong>Interrupted Run Found:</strong>{' '}
            {data.draftRun.points.length} GPS points saved locally.
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={handleResumeDraft}
              className="px-3.5 py-1.5 rounded-xl bg-lime-400 text-black text-xs font-semibold cursor-pointer"
            >
              Resume Run
            </button>
            <button
              type="button"
              onClick={() => saveDraftRun(null)}
              className="px-3.5 py-1.5 rounded-xl bg-white/10 text-xs font-semibold cursor-pointer"
            >
              Discard
            </button>
          </div>
        </GlassCard>
      )}

      {/* GPS Errors / Permission Denial */}
      {gpsError && (
        <GlassCard className="border-rose-500/40 bg-rose-500/10 flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 text-rose-400 shrink-0 mt-0.5" />
          <div className="flex-1 text-sm">
            <div className="font-bold text-rose-300">
              {gpsError.code === 'PERMISSION_DENIED'
                ? 'Location Permission Denied'
                : 'GPS Signal Issue'}
            </div>
            <p className="text-xs text-[var(--ff-muted)] mt-1">
              {gpsError.message}
            </p>
          </div>
          <button
            type="button"
            onClick={startWatchingGps}
            className="px-3 py-1.5 rounded-lg bg-white/10 text-xs font-semibold cursor-pointer"
          >
            Retry GPS
          </button>
        </GlassCard>
      )}

      {noiseWarning && (
        <div className="px-3.5 py-2 rounded-xl bg-amber-400/10 border border-amber-400/30 text-amber-200 text-xs">
          {noiseWarning}
        </div>
      )}

      {/* Interactive MapLibre Route Map */}
      <RunMapCanvas
        points={points}
        currentPosition={currentLoc}
        mapConfig={data.mapConfig}
        heightClass="h-64 sm:h-80"
        label="Live GPS Running Map"
      />

      {/* Large Readable Athletic Metrics */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <GlassCard variant="hero" glow className="p-4">
          <div className="text-[11px] uppercase tracking-wider text-[var(--ff-muted)]">
            Distance
          </div>
          <div className="text-3xl sm:text-4xl font-extrabold kin-num text-[var(--ff-accent)] mt-1">
            {distanceKm.toFixed(2)}{' '}
            <span className="text-sm font-semibold">km</span>
          </div>
        </GlassCard>

        <GlassCard className="p-4">
          <div className="text-[11px] uppercase tracking-wider text-[var(--ff-muted)]">
            Duration
          </div>
          <div className="text-3xl sm:text-4xl font-extrabold kin-num mt-1">
            {formatDurationClock(movingSeconds)}
          </div>
        </GlassCard>

        <GlassCard className="p-4">
          <div className="text-[11px] uppercase tracking-wider text-[var(--ff-muted)]">
            Current / Avg Pace
          </div>
          <div className="text-2xl sm:text-3xl font-extrabold kin-num mt-1">
            {formatPace(currentPace)}{' '}
            <span className="text-sm font-normal text-[var(--ff-muted)]">
              / {formatPace(avgPaceMinPerKm)}
            </span>
          </div>
          <div className="text-[10px] text-[var(--ff-muted)]">min/km</div>
        </GlassCard>

        <GlassCard className="p-4">
          <div className="text-[11px] uppercase tracking-wider text-[var(--ff-muted)]">
            Speed • Burn • Elev
          </div>
          <div className="text-lg sm:text-xl font-bold kin-num mt-1">
            {currentSpeedKmh.toFixed(1)} km/h
          </div>
          <div className="text-xs text-[var(--ff-muted)] kin-num flex items-center gap-2 mt-0.5">
            <span className="flex items-center gap-1">
              <Zap className="w-3 h-3 text-amber-400" />
              {calories} kcal
            </span>
            <span>•</span>
            <span>
              {elev.reliable ? `+${elev.gainMeters}m` : 'Elev N/A'}
            </span>
          </div>
        </GlassCard>
      </div>

      {/* Controls & Options */}
      <GlassCard className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <select
            value={runType}
            onChange={(e) => setRunType(e.target.value as RunType)}
            disabled={status !== 'idle'}
            aria-label="Run type"
            className="px-3 py-2 rounded-xl bg-black/40 border border-[var(--ff-border)] text-xs font-semibold"
          >
            {RUN_TYPES.map((rt) => (
              <option key={rt} value={rt}>
                {rt}
              </option>
            ))}
          </select>

          <label className="inline-flex items-center gap-2 text-xs font-semibold cursor-pointer">
            <input
              type="checkbox"
              checked={data.athlete.autoPauseEnabled}
              onChange={(e) =>
                updateAthlete({ autoPauseEnabled: e.target.checked })
              }
              className="w-4 h-4 accent-lime-400"
            />
            <span>Auto Pause</span>
          </label>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {status === 'idle' && (
            <button
              type="button"
              onClick={handleStartRun}
              className="px-7 py-3.5 rounded-xl bg-[var(--ff-accent)] text-black font-extrabold text-sm hover:brightness-105 active:scale-[0.98] transition flex items-center gap-2 cursor-pointer accent-glow"
            >
              <Play className="w-4 h-4 fill-current" />
              <span>Start Run</span>
            </button>
          )}

          {(status === 'tracking' || status === 'auto-paused') && (
            <>
              <button
                type="button"
                onClick={handlePause}
                className="px-5 py-3 rounded-xl bg-amber-400 text-black font-bold text-sm flex items-center gap-2 cursor-pointer"
              >
                <Pause className="w-4 h-4" />
                <span>
                  {status === 'auto-paused' ? 'Auto-Paused (Pause)' : 'Pause'}
                </span>
              </button>
              <button
                type="button"
                onClick={handleFinishRun}
                className="px-5 py-3 rounded-xl bg-emerald-400 text-black font-bold text-sm flex items-center gap-2 cursor-pointer"
              >
                <Flag className="w-4 h-4" />
                <span>Finish Run</span>
              </button>
            </>
          )}

          {status === 'paused' && (
            <>
              <button
                type="button"
                onClick={handleResume}
                className="px-5 py-3 rounded-xl bg-lime-400 text-black font-bold text-sm flex items-center gap-2 cursor-pointer"
              >
                <Play className="w-4 h-4" />
                <span>Resume</span>
              </button>
              <button
                type="button"
                onClick={handleFinishRun}
                className="px-5 py-3 rounded-xl bg-emerald-400 text-black font-bold text-sm flex items-center gap-2 cursor-pointer"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>Finish Run</span>
              </button>
            </>
          )}
        </div>
      </GlassCard>

      {/* Location Privacy Reminder */}
      <div className="flex items-center gap-2 text-xs text-[var(--ff-muted)] px-1">
        <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
        <span>
          Location permission is requested only when you tap Start Run. Your
          default privacy is <strong>{data.athlete.defaultPrivacy}</strong>
          {data.athlete.hideStartEndByDefault
            ? ' with start/end zones masked.'
            : '.'}
        </span>
        {selectedRouteId && (
          <span className="ml-auto inline-flex items-center gap-1 text-lime-400 font-semibold">
            <MapPin className="w-3.5 h-3.5" /> Route Linked
          </span>
        )}
      </div>
    </div>
  )
}
