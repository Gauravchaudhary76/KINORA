import { Award, Map, Save, Shield, User } from 'lucide-react'
import { useMemo, useState } from 'react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { useRun } from '../../context/RunContext'
import type { RunPrivacy } from '../../types/run'
import { formatDurationClock, formatPace } from '../../utils/gpsTracking'
import { shiftDateKey } from '../../utils/stats'
import { GlassCard } from '../common/GlassCard'

export function RunProfileView() {
  const { data, updateAthlete, updateMapConfig } = useRun()
  const [displayName, setDisplayName] = useState(data.athlete.displayName)
  const [username, setUsername] = useState(data.athlete.username)
  const [bio, setBio] = useState(data.athlete.bio)
  const [tileName, setTileName] = useState(data.mapConfig.providerName)
  const [tileUrl, setTileUrl] = useState(data.mapConfig.tileUrlTemplate)
  const [savedMsg, setSavedMsg] = useState<string | null>(null)

  const totalKm = data.activities.reduce((s, a) => s + a.distanceKm, 0)
  const totalSec = data.activities.reduce((s, a) => s + a.movingSeconds, 0)
  const avgPace =
    totalKm > 0.01 && totalSec > 0 ? Number((totalSec / 60 / totalKm).toFixed(2)) : 0

  const weeklyChart = useMemo(() => {
    const today = new Date()
    const days: { day: string; km: number }[] = []
    for (let i = -6; i <= 0; i++) {
      const key = shiftDateKey(today, i)
      const d = new Date(today)
      d.setDate(d.getDate() + i)
      const label = d.toLocaleDateString(undefined, { weekday: 'short' })
      const km = data.activities
        .filter((a) => a.dateKey === key)
        .reduce((s, a) => s + a.distanceKm, 0)
      days.push({ day: label, km: Number(km.toFixed(2)) })
    }
    return days
  }, [data.activities])

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault()
    updateAthlete({
      displayName: displayName.trim() || 'Athlete',
      username: username.trim().toLowerCase() || 'athlete',
      bio: bio.trim(),
    })
    updateMapConfig({
      ...data.mapConfig,
      providerName: tileName.trim() || 'Custom Tile Provider',
      tileUrlTemplate:
        tileUrl.trim() || 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
    })
    setSavedMsg('Running profile, privacy & map settings saved!')
    setTimeout(() => setSavedMsg(null), 2200)
  }

  return (
    <div className="space-y-6">
      <GlassCard variant="hero" className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-16 h-16 rounded-2xl bg-[var(--ff-accent)] text-black font-extrabold text-2xl flex items-center justify-center accent-glow">
            {data.athlete.displayName.slice(0, 2).toUpperCase()}
          </div>
          <div>
            <h2 className="text-2xl font-extrabold">{data.athlete.displayName}</h2>
            <div className="text-xs text-[var(--ff-accent)] font-semibold kin-num">
              @{data.athlete.username} • {data.athlete.followersIds.length}{' '}
              Followers • {data.athlete.followingIds.length} Following
            </div>
            <p className="text-xs text-[var(--ff-muted)] mt-1">
              {data.athlete.bio}
            </p>
          </div>
        </div>
      </GlassCard>

      {/* Career Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
        {[
          { label: 'Total Distance', value: `${totalKm.toFixed(2)} km`, accent: true },
          { label: 'Activities', value: `${data.activities.length}` },
          { label: 'Running Time', value: formatDurationClock(totalSec) },
          { label: 'Average Pace', value: `${formatPace(avgPace)} /km` },
          {
            label: 'Longest Run',
            value: `${data.prs.longestDistanceKm.toFixed(2)} km`,
          },
        ].map((item) => (
          <GlassCard key={item.label} className="p-3.5">
            <div className="text-[10px] uppercase text-[var(--ff-muted)]">
              {item.label}
            </div>
            <div
              className={`text-lg font-bold mt-1 ${
                item.accent ? 'text-lime-400' : ''
              }`}
            >
              {item.value}
            </div>
          </GlassCard>
        ))}
      </div>

      {/* Performance Chart + Personal Records */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <GlassCard className="space-y-3">
          <h3 className="text-base font-bold">7-Day Distance Trend (km)</h3>
          <div className="h-52 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={weeklyChart}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.08)" />
                <XAxis dataKey="day" stroke="#9ca3af" fontSize={11} />
                <YAxis stroke="#9ca3af" fontSize={11} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#090b0f',
                    border: '1px solid rgba(163,230,53,0.3)',
                    borderRadius: '12px',
                  }}
                />
                <Bar dataKey="km" fill="#a3e635" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </GlassCard>

        <GlassCard className="space-y-3">
          <h3 className="text-base font-bold flex items-center gap-2">
            <Award className="w-4 h-4 text-lime-400" />
            <span>Personal Records (Verified GPS Only)</span>
          </h3>
          <div className="grid grid-cols-2 gap-3 text-sm">
            <div className="p-3 rounded-xl bg-white/5">
              <div className="text-xs text-[var(--ff-muted)]">Fastest 1 KM</div>
              <div className="font-bold text-lime-400 mt-0.5">
                {data.prs.fastest1kSec
                  ? formatDurationClock(data.prs.fastest1kSec)
                  : 'Not set'}
              </div>
            </div>
            <div className="p-3 rounded-xl bg-white/5">
              <div className="text-xs text-[var(--ff-muted)]">Fastest 5 KM</div>
              <div className="font-bold text-lime-400 mt-0.5">
                {data.prs.fastest5kSec
                  ? formatDurationClock(data.prs.fastest5kSec)
                  : 'Not set'}
              </div>
            </div>
            <div className="p-3 rounded-xl bg-white/5">
              <div className="text-xs text-[var(--ff-muted)]">Fastest 10 KM</div>
              <div className="font-bold text-lime-400 mt-0.5">
                {data.prs.fastest10kSec
                  ? formatDurationClock(data.prs.fastest10kSec)
                  : 'Not set'}
              </div>
            </div>
            <div className="p-3 rounded-xl bg-white/5">
              <div className="text-xs text-[var(--ff-muted)]">
                Longest Duration
              </div>
              <div className="font-bold text-emerald-400 mt-0.5">
                {data.prs.longestDurationSec > 0
                  ? formatDurationClock(data.prs.longestDurationSec)
                  : 'Not set'}
              </div>
            </div>
          </div>
        </GlassCard>
      </div>

      {/* Athlete Info, Privacy Controls & Map Provider Configuration */}
      <form onSubmit={handleSaveProfile} className="space-y-6">
        <GlassCard className="space-y-4">
          <h3 className="text-base font-bold flex items-center gap-2">
            <User className="w-4 h-4 text-lime-400" />
            <span>Athlete Identity</span>
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs text-[var(--ff-muted)] mb-1">
                Display Name
              </label>
              <input
                type="text"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-black/40 border border-[var(--ff-border)] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs text-[var(--ff-muted)] mb-1">
                Username
              </label>
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-black/40 border border-[var(--ff-border)] text-sm"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs text-[var(--ff-muted)] mb-1">
              Short Bio
            </label>
            <input
              type="text"
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-black/40 border border-[var(--ff-border)] text-sm"
            />
          </div>
        </GlassCard>

        <GlassCard className="space-y-4">
          <h3 className="text-base font-bold flex items-center gap-2">
            <Shield className="w-4 h-4 text-lime-400" />
            <span>GPS Privacy &amp; Security</span>
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-center">
            <div>
              <label className="block text-xs text-[var(--ff-muted)] mb-1">
                Default Activity Visibility
              </label>
              <select
                value={data.athlete.defaultPrivacy}
                onChange={(e) =>
                  updateAthlete({ defaultPrivacy: e.target.value as RunPrivacy })
                }
                className="w-full px-3 py-2 rounded-xl bg-black/40 border border-[var(--ff-border)] text-sm"
              >
                <option value="public">Public</option>
                <option value="followers">Followers Only</option>
                <option value="private">Private</option>
              </select>
            </div>
            <label className="inline-flex items-center gap-2.5 text-sm cursor-pointer pt-4">
              <input
                type="checkbox"
                checked={data.athlete.hideStartEndByDefault}
                onChange={(e) =>
                  updateAthlete({ hideStartEndByDefault: e.target.checked })
                }
                className="w-4 h-4 accent-lime-400"
              />
              <span>Hide start &amp; end home locations by default</span>
            </label>
          </div>
        </GlassCard>

        <GlassCard className="space-y-4">
          <h3 className="text-base font-bold flex items-center gap-2">
            <Map className="w-4 h-4 text-lime-400" />
            <span>Configurable Map Tile Provider</span>
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs text-[var(--ff-muted)] mb-1">
                Provider Name
              </label>
              <input
                type="text"
                value={tileName}
                onChange={(e) => setTileName(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-black/40 border border-[var(--ff-border)] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs text-[var(--ff-muted)] mb-1">
                Tile URL Template ({'{z}/{x}/{y}'})
              </label>
              <input
                type="text"
                value={tileUrl}
                onChange={(e) => setTileUrl(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-black/40 border border-[var(--ff-border)] text-sm"
              />
            </div>
          </div>
        </GlassCard>

        <div className="flex items-center justify-end gap-3">
          {savedMsg && (
            <span className="text-xs text-lime-400 font-semibold">
              {savedMsg}
            </span>
          )}
          <button
            type="submit"
            className="px-5 py-2.5 rounded-xl bg-lime-400 text-black font-bold text-sm flex items-center gap-2 cursor-pointer"
          >
            <Save className="w-4 h-4" />
            <span>Save Run Settings</span>
          </button>
        </div>
      </form>
    </div>
  )
}
