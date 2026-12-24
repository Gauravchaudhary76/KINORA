import {
  ArrowLeft,
  Award,
  Camera,
  Copy,
  EyeOff,
  Lock,
  Share2,
  Trash2,
  X,
} from 'lucide-react'
import { useMemo, useState } from 'react'
import {
  Area,
  AreaChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { useRun } from '../../context/RunContext'
import type { RunActivity, RunPrivacy, RunType } from '../../types/run'
import {
  applyPrivacyMask,
  formatDurationClock,
  formatPace,
  haversineDistanceKm,
} from '../../utils/gpsTracking'
import { GlassCard } from '../common/GlassCard'
import { RunMapCanvas } from './RunMapCanvas'

interface RunActivityDetailViewProps {
  activity: RunActivity
  onBack: () => void
}

export function RunActivityDetailView({
  activity,
  onBack,
}: RunActivityDetailViewProps) {
  const { data, updateActivity, deleteActivity } = useRun()
  const [showShareModal, setShowShareModal] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [copiedNotice, setCopiedNotice] = useState(false)

  const displayedPoints = useMemo(() => {
    if (!activity.hideStartEnd) return activity.points
    const masked = applyPrivacyMask(activity.points, 150)
    return masked.length > 0 ? masked : []
  }, [activity.points, activity.hideStartEnd])

  // Build pace & elevation series for Recharts
  const chartData = useMemo(() => {
    if (activity.points.length < 2) {
      return activity.splits.map((s) => ({
        km: `KM ${s.kmIndex}`,
        pace: s.paceMinPerKm,
        elevation: s.elevationDeltaMeters,
      }))
    }
    const pts: { km: string; pace: number; elevation: number }[] = []
    let cumKm = 0
    for (let i = 1; i < activity.points.length; i++) {
      const prev = activity.points[i - 1]
      const curr = activity.points[i]
      const dKm = haversineDistanceKm(prev, curr)
      cumKm += dKm
      const dtMin = Math.max(0.01, (curr.timestamp - prev.timestamp) / 60000)
      const instPace = dKm > 0.002 ? Math.min(18, Number((dtMin / dKm).toFixed(2))) : activity.avgPaceMinPerKm
      pts.push({
        km: `${cumKm.toFixed(2)}k`,
        pace: instPace,
        elevation: Math.round(curr.altitude ?? 0),
      })
    }
    return pts
  }, [activity])

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        updateActivity(activity.id, {
          photos: [...activity.photos, reader.result],
        })
      }
    }
    reader.readAsDataURL(file)
  }

  const handleDelete = async () => {
    await deleteActivity(activity.id)
    onBack()
  }

  const handleCopyShareSummary = () => {
    const text = `${activity.title} — ${activity.distanceKm.toFixed(2)} km in ${formatDurationClock(
      activity.movingSeconds
    )} (${formatPace(activity.avgPaceMinPerKm)} /km) via KINORA Run`
    navigator.clipboard?.writeText(text).catch(() => {})
    setCopiedNotice(true)
    setTimeout(() => setCopiedNotice(false), 2000)
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-[var(--ff-border)] text-xs font-semibold cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back</span>
        </button>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setShowShareModal(true)}
            className="px-4 py-2 rounded-xl bg-lime-400 text-black text-xs font-bold flex items-center gap-1.5 cursor-pointer"
          >
            <Share2 className="w-3.5 h-3.5" />
            <span>Share Card</span>
          </button>

          {!confirmDelete ? (
            <button
              type="button"
              onClick={() => setConfirmDelete(true)}
              className="px-3.5 py-2 rounded-xl border border-rose-500/35 text-rose-400 hover:bg-rose-500/10 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Delete GPS &amp; Run</span>
            </button>
          ) : (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleDelete}
                className="px-3 py-1.5 rounded-lg bg-rose-500 text-white text-xs font-bold cursor-pointer"
              >
                Confirm Delete
              </button>
              <button
                type="button"
                onClick={() => setConfirmDelete(false)}
                className="px-3 py-1.5 rounded-lg bg-white/10 text-xs cursor-pointer"
              >
                Cancel
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Title & PR Badges */}
      <div className="space-y-2">
        <div className="flex flex-wrap items-center gap-2">
          <span className="px-2.5 py-0.5 rounded-full bg-lime-400/15 border border-lime-400/30 text-lime-400 text-xs font-semibold">
            {activity.runType}
          </span>
          <span className="px-2.5 py-0.5 rounded-full bg-white/5 border border-[var(--ff-border)] text-xs flex items-center gap-1">
            <Lock className="w-3 h-3" />
            {activity.privacy}
          </span>
          {activity.earnedPrBadges.map((badge) => (
            <span
              key={badge}
              className="px-2.5 py-0.5 rounded-full bg-amber-400/20 border border-amber-400/40 text-amber-300 text-xs font-bold flex items-center gap-1"
            >
              <Award className="w-3 h-3" />
              {badge}
            </span>
          ))}
        </div>
        <h1 className="text-2xl sm:text-3xl font-bold">{activity.title}</h1>
        <p className="text-xs text-[var(--ff-muted)]">
          Recorded on {new Date(activity.startedAt).toLocaleString()}
        </p>
      </div>

      {/* Map + Privacy Toggle */}
      <div className="space-y-2">
        <RunMapCanvas
          points={displayedPoints}
          mapConfig={data.mapConfig}
          heightClass="h-72"
          label="Activity Route Map"
        />
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--ff-muted)]">
          <label className="inline-flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={activity.hideStartEnd}
              onChange={(e) =>
                updateActivity(activity.id, { hideStartEnd: e.target.checked })
              }
              className="w-4 h-4 accent-lime-400"
            />
            <EyeOff className="w-3.5 h-3.5 text-lime-400" />
            <span>Hide start &amp; end locations (masks first/last 150m)</span>
          </label>
          {activity.hideStartEnd && displayedPoints.length === 0 && activity.points.length > 0 && (
            <span className="text-amber-300">
              Short route masked completely for home privacy.
            </span>
          )}
        </div>
      </div>

      {/* Key Metrics */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
        {[
          { label: 'Distance', value: `${activity.distanceKm.toFixed(2)} km`, accent: true },
          { label: 'Duration', value: formatDurationClock(activity.movingSeconds) },
          { label: 'Avg Pace', value: `${formatPace(activity.avgPaceMinPerKm)} /km` },
          { label: 'Best Pace', value: `${formatPace(activity.bestPaceMinPerKm)} /km` },
          { label: 'Avg Speed', value: `${activity.avgSpeedKmh.toFixed(1)} km/h` },
          { label: 'Calories', value: `${activity.caloriesBurned} kcal` },
          {
            label: 'Elev Gain',
            value: activity.hasReliableElevation
              ? `+${activity.elevationGainMeters} m`
              : 'N/A',
          },
        ].map((stat) => (
          <GlassCard key={stat.label} variant={stat.accent ? 'hero' : 'compact'} className="p-3.5">
            <div className="text-[10px] uppercase tracking-wider text-[var(--ff-muted)]">
              {stat.label}
            </div>
            <div
              className={`text-lg font-extrabold kin-num mt-1 ${
                stat.accent ? 'text-[var(--ff-accent)]' : ''
              }`}
            >
              {stat.value}
            </div>
          </GlassCard>
        ))}
      </div>

      {/* Graphs: Pace & Elevation */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <GlassCard className="space-y-3">
          <h2 className="text-base font-bold">Pace Over Distance (min/km)</h2>
          {chartData.length === 0 ? (
            <p className="text-xs text-[var(--ff-muted)] py-8 text-center">
              Insufficient GPS points to plot pace curve.
            </p>
          ) : (
            <div className="h-52 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.08)" />
                  <XAxis dataKey="km" stroke="#9ca3af" fontSize={11} />
                  <YAxis stroke="#9ca3af" fontSize={11} reversed />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#090b0f',
                      border: '1px solid rgba(163,230,53,0.3)',
                      borderRadius: '12px',
                    }}
                  />
                  <Line
                    type="monotone"
                    dataKey="pace"
                    stroke="#a3e635"
                    strokeWidth={2.5}
                    dot={false}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}
        </GlassCard>

        <GlassCard className="space-y-3">
          <h2 className="text-base font-bold">Elevation Profile (m)</h2>
          {!activity.hasReliableElevation || chartData.length === 0 ? (
            <p className="text-xs text-[var(--ff-muted)] py-8 text-center">
              Reliable altitude data was unavailable from this device GPS stream.
            </p>
          ) : (
            <div className="h-52 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.08)" />
                  <XAxis dataKey="km" stroke="#9ca3af" fontSize={11} />
                  <YAxis stroke="#9ca3af" fontSize={11} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#090b0f',
                      border: '1px solid rgba(34,211,238,0.3)',
                      borderRadius: '12px',
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="elevation"
                    stroke="#22d3ee"
                    fill="rgba(34,211,238,0.22)"
                    strokeWidth={2}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}
        </GlassCard>
      </div>

      {/* Kilometer Splits */}
      <GlassCard className="space-y-3">
        <h2 className="text-base font-bold">Kilometer-Wise Splits</h2>
        {activity.splits.length === 0 ? (
          <p className="text-xs text-[var(--ff-muted)]">
            No splits recorded (minimum 100m recorded GPS track required).
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead>
                <tr className="text-xs uppercase text-[var(--ff-muted)] border-b border-[var(--ff-border)]">
                  <th className="py-2 pr-4">Split</th>
                  <th className="py-2 pr-4">Distance</th>
                  <th className="py-2 pr-4">Time</th>
                  <th className="py-2 pr-4">Pace</th>
                  <th className="py-2">Elev Δ</th>
                </tr>
              </thead>
              <tbody>
                {activity.splits.map((s) => (
                  <tr key={s.kmIndex} className="border-b border-white/5">
                    <td className="py-2 pr-4 font-semibold">KM {s.kmIndex}</td>
                    <td className="py-2 pr-4">{(s.distanceMeters / 1000).toFixed(2)} km</td>
                    <td className="py-2 pr-4">{formatDurationClock(s.durationSeconds)}</td>
                    <td className="py-2 pr-4 text-lime-400 font-semibold">
                      {formatPace(s.paceMinPerKm)} /km
                    </td>
                    <td className="py-2">
                      {s.elevationDeltaMeters >= 0
                        ? `+${s.elevationDeltaMeters}m`
                        : `${s.elevationDeltaMeters}m`}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </GlassCard>

      {/* Edit Activity Metadata, Photos & Notes */}
      <GlassCard className="space-y-4">
        <h2 className="text-base font-bold">Activity Details, Photos &amp; Notes</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs text-[var(--ff-muted)] mb-1">
              Activity Title
            </label>
            <input
              type="text"
              value={activity.title}
              onChange={(e) =>
                updateActivity(activity.id, { title: e.target.value })
              }
              className="w-full px-3 py-2 rounded-xl bg-black/40 border border-[var(--ff-border)] text-sm"
            />
          </div>
          <div>
            <label className="block text-xs text-[var(--ff-muted)] mb-1">
              Running Type
            </label>
            <select
              value={activity.runType}
              onChange={(e) =>
                updateActivity(activity.id, {
                  runType: e.target.value as RunType,
                })
              }
              className="w-full px-3 py-2 rounded-xl bg-black/40 border border-[var(--ff-border)] text-sm"
            >
              <option value="Easy">Easy</option>
              <option value="Tempo">Tempo</option>
              <option value="Intervals">Intervals</option>
              <option value="Long Run">Long Run</option>
              <option value="Trail">Trail</option>
            </select>
          </div>
          <div>
            <label className="block text-xs text-[var(--ff-muted)] mb-1">
              Privacy
            </label>
            <select
              value={activity.privacy}
              onChange={(e) =>
                updateActivity(activity.id, {
                  privacy: e.target.value as RunPrivacy,
                })
              }
              className="w-full px-3 py-2 rounded-xl bg-black/40 border border-[var(--ff-border)] text-sm"
            >
              <option value="public">Public</option>
              <option value="followers">Followers Only</option>
              <option value="private">Private</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs text-[var(--ff-muted)] mb-1">
              Description
            </label>
            <textarea
              rows={2}
              value={activity.description}
              onChange={(e) =>
                updateActivity(activity.id, { description: e.target.value })
              }
              placeholder="How did the run feel?"
              className="w-full px-3 py-2 rounded-xl bg-black/40 border border-[var(--ff-border)] text-sm"
            />
          </div>
          <div>
            <label className="block text-xs text-[var(--ff-muted)] mb-1">
              Personal Notes
            </label>
            <textarea
              rows={2}
              value={activity.notes}
              onChange={(e) =>
                updateActivity(activity.id, { notes: e.target.value })
              }
              placeholder="Shoes worn, cadence, hydration notes..."
              className="w-full px-3 py-2 rounded-xl bg-black/40 border border-[var(--ff-border)] text-sm"
            />
          </div>
        </div>

        <div className="space-y-2">
          <label className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-[var(--ff-border)] text-xs font-semibold cursor-pointer">
            <Camera className="w-4 h-4 text-lime-400" />
            <span>Add Activity Photo</span>
            <input
              type="file"
              accept="image/*"
              onChange={handlePhotoUpload}
              className="hidden"
            />
          </label>

          {activity.photos.length > 0 && (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
              {activity.photos.map((src, idx) => (
                <img
                  key={idx}
                  src={src}
                  alt={`Run photo ${idx + 1}`}
                  className="w-full h-28 object-cover rounded-xl border border-[var(--ff-border)]"
                />
              ))}
            </div>
          )}
        </div>
      </GlassCard>

      {/* Social Media Share Card Modal */}
      {showShareModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md"
          role="dialog"
          aria-modal="true"
        >
          <GlassCard className="w-full max-w-md space-y-4 border-lime-400/40">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-widest text-lime-400">
                KINORA Run Share Card
              </span>
              <button
                type="button"
                onClick={() => setShowShareModal(false)}
                className="p-1.5 rounded-lg hover:bg-white/10 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 rounded-2xl bg-gradient-to-br from-zinc-900 via-black to-lime-950/40 border border-lime-400/30 space-y-4">
              <div className="flex items-center justify-between">
                <div className="font-bold text-lg">{activity.title}</div>
                <span className="text-xs px-2 py-0.5 rounded bg-lime-400 text-black font-extrabold">
                  KINORA
                </span>
              </div>
              <div className="grid grid-cols-3 gap-2 text-center">
                <div className="p-2.5 rounded-xl bg-white/5">
                  <div className="text-[10px] text-[var(--ff-muted)] uppercase">
                    Distance
                  </div>
                  <div className="text-lg font-extrabold text-lime-400">
                    {activity.distanceKm.toFixed(2)}k
                  </div>
                </div>
                <div className="p-2.5 rounded-xl bg-white/5">
                  <div className="text-[10px] text-[var(--ff-muted)] uppercase">
                    Pace
                  </div>
                  <div className="text-lg font-extrabold">
                    {formatPace(activity.avgPaceMinPerKm)}
                  </div>
                </div>
                <div className="p-2.5 rounded-xl bg-white/5">
                  <div className="text-[10px] text-[var(--ff-muted)] uppercase">
                    Time
                  </div>
                  <div className="text-lg font-extrabold">
                    {formatDurationClock(activity.movingSeconds)}
                  </div>
                </div>
              </div>
              <div className="text-xs text-[var(--ff-muted)] flex justify-between">
                <span>@{activity.username}</span>
                <span>{activity.dateKey}</span>
              </div>
            </div>

            <button
              type="button"
              onClick={handleCopyShareSummary}
              className="w-full py-2.5 rounded-xl bg-lime-400 text-black font-bold text-sm flex items-center justify-center gap-2 cursor-pointer"
            >
              <Copy className="w-4 h-4" />
              <span>
                {copiedNotice ? 'Copied Share Summary!' : 'Copy Share Summary'}
              </span>
            </button>
          </GlassCard>
        </div>
      )}
    </div>
  )
}
