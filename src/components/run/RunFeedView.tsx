import {
  Award,
  Cloud,
  CloudOff,
  Heart,
  Lock,
  MessageCircle,
  Plus,
  Send,
  Trophy,
  Users,
} from 'lucide-react'
import { useMemo, useState } from 'react'
import { useRun } from '../../context/RunContext'
import {
  applyPrivacyMask,
  formatDurationClock,
  formatPace,
} from '../../utils/gpsTracking'
import {
  getSupabaseConfig,
  saveSupabaseConfig,
  signInWithSupabase,
  signOutSupabase,
  signUpWithSupabase,
} from '../../utils/supabaseClient'
import { GlassCard } from '../common/GlassCard'
import { RunMapCanvas } from './RunMapCanvas'

interface RunFeedViewProps {
  onOpenActivity: (id: string) => void
}

type CommunityTab = 'feed' | 'challenges' | 'clubs' | 'discover'

export function RunFeedView({ onOpenActivity }: RunFeedViewProps) {
  const {
    data,
    supabaseConfigured,
    cloudUserEmail,
    refreshCloudSession,
    toggleKudos,
    addComment,
    createChallenge,
    joinChallenge,
    createClub,
    joinClub,
    leaveClub,
  } = useRun()

  const [tab, setTab] = useState<CommunityTab>('feed')
  const [commentDrafts, setCommentDrafts] = useState<Record<string, string>>({})
  const [showCloudModal, setShowCloudModal] = useState(false)

  // Supabase Auth & Config form
  const initialCfg = getSupabaseConfig()
  const [sbUrl, setSbUrl] = useState(initialCfg.url)
  const [sbKey, setSbKey] = useState(initialCfg.anonKey)
  const [authEmail, setAuthEmail] = useState('')
  const [authPassword, setAuthPassword] = useState('')
  const [authNotice, setAuthNotice] = useState<string | null>(null)

  // Private Challenge form
  const [showChallengeForm, setShowChallengeForm] = useState(false)
  const [chTitle, setChTitle] = useState('')
  const [chTarget, setChTarget] = useState(25)

  // Club form
  const [showClubForm, setShowClubForm] = useState(false)
  const [clubName, setClubName] = useState('')
  const [clubDesc, setClubDesc] = useState('')
  const [clubVisibility, setClubVisibility] = useState<'public' | 'private'>(
    'public'
  )

  const visibleActivities = useMemo(
    () =>
      data.activities.filter(
        (a) => a.privacy !== 'private' || a.userId === data.athlete.id
      ),
    [data.activities, data.athlete.id]
  )

  // Real weekly distance leaderboard (only real recorded entries)
  const weeklyLeaderboard = useMemo(() => {
    const totalKm = data.activities.reduce((sum, a) => sum + a.distanceKm, 0)
    if (data.activities.length === 0) return []
    return [
      {
        rank: 1,
        name: data.athlete.displayName,
        username: data.athlete.username,
        km: totalKm,
        runs: data.activities.length,
      },
    ]
  }, [data.activities, data.athlete])

  const handleSaveSupabaseConfig = (e: React.FormEvent) => {
    e.preventDefault()
    saveSupabaseConfig({ url: sbUrl, anonKey: sbKey })
    setAuthNotice('Supabase configuration saved. You can sign in below.')
    refreshCloudSession()
  }

  const handleAuthAction = async (mode: 'signin' | 'signup') => {
    setAuthNotice(null)
    try {
      if (mode === 'signin') {
        const res = await signInWithSupabase(authEmail, authPassword)
        if (res.error) setAuthNotice(res.error.message)
        else {
          setAuthNotice('Signed in to Supabase cloud!')
          await refreshCloudSession()
        }
      } else {
        const res = await signUpWithSupabase(
          authEmail,
          authPassword,
          data.athlete.username,
          data.athlete.displayName
        )
        if (res.error) setAuthNotice(res.error.message)
        else {
          setAuthNotice('Account created! Check email confirmation if enabled.')
          await refreshCloudSession()
        }
      }
    } catch (err) {
      setAuthNotice(err instanceof Error ? err.message : 'Auth request failed')
    }
  }

  return (
    <div className="space-y-5">
      {/* Backend / Local Preview Status Banner */}
      <GlassCard className="p-4 flex flex-wrap items-center justify-between gap-3 border-lime-400/25">
        <div className="flex items-center gap-3">
          {supabaseConfigured && cloudUserEmail ? (
            <Cloud className="w-5 h-5 text-emerald-400 shrink-0" />
          ) : (
            <CloudOff className="w-5 h-5 text-amber-400 shrink-0" />
          )}
          <div>
            <div className="text-sm font-bold">
              {supabaseConfigured && cloudUserEmail
                ? `Connected to Supabase (${cloudUserEmail})`
                : 'Local Preview Mode (Offline Social Sandbox)'}
            </div>
            <div className="text-xs text-[var(--ff-muted)]">
              {supabaseConfigured && cloudUserEmail
                ? 'Activities sync securely using Row Level Security.'
                : 'Showing only your real recorded runs, challenges, and clubs. Connect Supabase to enable multi-user feeds and global leaderboards.'}
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setShowCloudModal((v) => !v)}
          className="px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/15 border border-[var(--ff-border)] text-xs font-semibold cursor-pointer"
        >
          {supabaseConfigured ? 'Cloud Account' : 'Connect Supabase'}
        </button>
      </GlassCard>

      {showCloudModal && (
        <GlassCard className="space-y-4 border-lime-400/30">
          <h3 className="text-sm font-bold uppercase tracking-wider text-lime-400">
            Supabase Auth &amp; PostgreSQL Connection
          </h3>
          <form
            onSubmit={handleSaveSupabaseConfig}
            className="grid grid-cols-1 md:grid-cols-3 gap-3"
          >
            <input
              type="url"
              value={sbUrl}
              onChange={(e) => setSbUrl(e.target.value)}
              placeholder="https://xyz.supabase.co"
              className="px-3 py-2 rounded-xl bg-black/40 border border-[var(--ff-border)] text-xs"
            />
            <input
              type="password"
              value={sbKey}
              onChange={(e) => setSbKey(e.target.value)}
              placeholder="Supabase Anon Key"
              className="px-3 py-2 rounded-xl bg-black/40 border border-[var(--ff-border)] text-xs"
            />
            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-lime-400 text-black text-xs font-bold cursor-pointer"
            >
              Save Backend Keys
            </button>
          </form>

          {supabaseConfigured && (
            <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-[var(--ff-border)]">
              {cloudUserEmail ? (
                <button
                  type="button"
                  onClick={async () => {
                    await signOutSupabase()
                    await refreshCloudSession()
                  }}
                  className="px-4 py-2 rounded-xl bg-rose-500/20 text-rose-300 text-xs font-semibold cursor-pointer"
                >
                  Sign Out
                </button>
              ) : (
                <>
                  <input
                    type="email"
                    value={authEmail}
                    onChange={(e) => setAuthEmail(e.target.value)}
                    placeholder="Email"
                    className="px-3 py-2 rounded-xl bg-black/40 border border-[var(--ff-border)] text-xs"
                  />
                  <input
                    type="password"
                    value={authPassword}
                    onChange={(e) => setAuthPassword(e.target.value)}
                    placeholder="Password"
                    className="px-3 py-2 rounded-xl bg-black/40 border border-[var(--ff-border)] text-xs"
                  />
                  <button
                    type="button"
                    onClick={() => handleAuthAction('signin')}
                    className="px-3.5 py-2 rounded-xl bg-lime-400 text-black text-xs font-bold cursor-pointer"
                  >
                    Sign In
                  </button>
                  <button
                    type="button"
                    onClick={() => handleAuthAction('signup')}
                    className="px-3.5 py-2 rounded-xl bg-white/10 text-xs font-semibold cursor-pointer"
                  >
                    Create Account
                  </button>
                </>
              )}
            </div>
          )}

          {authNotice && (
            <div className="text-xs text-lime-300">{authNotice}</div>
          )}
        </GlassCard>
      )}

      {/* Sub-navigation */}
      <div className="flex flex-wrap gap-2">
        {(
          [
            { id: 'feed', label: 'Activity Feed' },
            { id: 'challenges', label: 'Challenges & Leaderboards' },
            { id: 'clubs', label: 'Clubs & Community' },
            { id: 'discover', label: 'Discover Athletes' },
          ] as { id: CommunityTab; label: string }[]
        ).map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id)}
            className={`px-4 py-2 rounded-xl text-xs font-semibold cursor-pointer ${
              tab === item.id
                ? 'bg-lime-400 text-black'
                : 'bg-white/5 border border-[var(--ff-border)] text-[var(--ff-muted)]'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {/* FEED */}
      {tab === 'feed' && (
        <div className="space-y-4">
          {visibleActivities.length === 0 ? (
            <GlassCard className="p-8 text-center space-y-2">
              <p className="text-base font-semibold">Your activity feed is empty.</p>
              <p className="text-xs text-[var(--ff-muted)]">
                Record a live run in the Record tab to share it here. No fake
                demo posts are injected.
              </p>
            </GlassCard>
          ) : (
            visibleActivities.map((act) => {
              const liked = act.kudosUserIds.includes(data.athlete.id)
              const maskedPts = act.hideStartEnd
                ? applyPrivacyMask(act.points, 150)
                : act.points
              return (
                <GlassCard key={act.id} className="space-y-4">
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-lime-400 text-black font-extrabold flex items-center justify-center">
                        {act.username.slice(0, 2).toUpperCase()}
                      </div>
                      <div>
                        <div className="text-sm font-bold">
                          @{act.username}
                        </div>
                        <div className="text-[11px] text-[var(--ff-muted)]">
                          {act.dateKey} • {act.runType} • {act.privacy}
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => onOpenActivity(act.id)}
                      className="text-xs font-semibold text-lime-400 hover:underline cursor-pointer"
                    >
                      View Details
                    </button>
                  </div>

                  <div>
                    <h3 className="text-lg font-bold">{act.title}</h3>
                    {act.description && (
                      <p className="text-xs text-[var(--ff-muted)] mt-1">
                        {act.description}
                      </p>
                    )}
                  </div>

                  <div className="grid grid-cols-3 gap-3 p-3 rounded-xl bg-white/5">
                    <div>
                      <div className="text-[10px] text-[var(--ff-muted)] uppercase">
                        Distance
                      </div>
                      <div className="text-base font-bold text-lime-400">
                        {act.distanceKm.toFixed(2)} km
                      </div>
                    </div>
                    <div>
                      <div className="text-[10px] text-[var(--ff-muted)] uppercase">
                        Duration
                      </div>
                      <div className="text-base font-bold">
                        {formatDurationClock(act.movingSeconds)}
                      </div>
                    </div>
                    <div>
                      <div className="text-[10px] text-[var(--ff-muted)] uppercase">
                        Avg Pace
                      </div>
                      <div className="text-base font-bold">
                        {formatPace(act.avgPaceMinPerKm)} /km
                      </div>
                    </div>
                  </div>

                  {maskedPts.length >= 2 && (
                    <RunMapCanvas
                      points={maskedPts}
                      mapConfig={data.mapConfig}
                      heightClass="h-44"
                      label={`${act.title} route preview`}
                    />
                  )}

                  {act.photos.length > 0 && (
                    <div className="grid grid-cols-2 gap-2">
                      {act.photos.map((src, i) => (
                        <img
                          key={i}
                          src={src}
                          alt="Activity"
                          className="w-full h-32 object-cover rounded-xl"
                        />
                      ))}
                    </div>
                  )}

                  <div className="flex items-center gap-4 pt-2 border-t border-[var(--ff-border)] text-xs">
                    <button
                      type="button"
                      onClick={() => toggleKudos(act.id)}
                      className={`inline-flex items-center gap-1.5 font-semibold cursor-pointer ${
                        liked ? 'text-rose-400' : 'text-[var(--ff-muted)]'
                      }`}
                    >
                      <Heart
                        className={`w-4 h-4 ${liked ? 'fill-rose-400' : ''}`}
                      />
                      <span>{act.kudosCount} Kudos</span>
                    </button>
                    <span className="inline-flex items-center gap-1.5 text-[var(--ff-muted)]">
                      <MessageCircle className="w-4 h-4" />
                      <span>{act.comments.length} Comments</span>
                    </span>
                  </div>

                  {/* Comments */}
                  <div className="space-y-2">
                    {act.comments.map((c) => (
                      <div
                        key={c.id}
                        className="text-xs px-3 py-2 rounded-lg bg-white/5"
                      >
                        <strong className="text-lime-400">
                          @{c.authorUsername}:{' '}
                        </strong>
                        <span>{c.text}</span>
                      </div>
                    ))}
                    <form
                      onSubmit={(e) => {
                        e.preventDefault()
                        addComment(act.id, commentDrafts[act.id] ?? '')
                        setCommentDrafts((prev) => ({ ...prev, [act.id]: '' }))
                      }}
                      className="flex gap-2"
                    >
                      <input
                        type="text"
                        value={commentDrafts[act.id] ?? ''}
                        onChange={(e) =>
                          setCommentDrafts((prev) => ({
                            ...prev,
                            [act.id]: e.target.value,
                          }))
                        }
                        placeholder="Add a comment..."
                        className="flex-1 px-3 py-1.5 rounded-lg bg-black/40 border border-[var(--ff-border)] text-xs"
                      />
                      <button
                        type="submit"
                        aria-label="Post comment"
                        className="px-3 py-1.5 rounded-lg bg-lime-400 text-black text-xs font-bold cursor-pointer"
                      >
                        <Send className="w-3.5 h-3.5" />
                      </button>
                    </form>
                  </div>
                </GlassCard>
              )
            })
          )}
        </div>
      )}

      {/* CHALLENGES & LEADERBOARDS */}
      {tab === 'challenges' && (
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-bold flex items-center gap-2">
              <Award className="w-5 h-5 text-lime-400" />
              <span>Challenges</span>
            </h3>
            <button
              type="button"
              onClick={() => setShowChallengeForm((v) => !v)}
              className="px-3.5 py-2 rounded-xl bg-lime-400 text-black text-xs font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Create Private Challenge</span>
            </button>
          </div>

          {showChallengeForm && (
            <GlassCard className="space-y-3">
              <form
                onSubmit={(e) => {
                  e.preventDefault()
                  if (!chTitle.trim()) return
                  const today = new Date().toISOString().slice(0, 10)
                  const end = new Date(Date.now() + 14 * 86400000)
                    .toISOString()
                    .slice(0, 10)
                  createChallenge({
                    title: chTitle.trim(),
                    description: 'Private friends distance challenge.',
                    metric: 'distance_km',
                    targetValue: Math.max(1, chTarget),
                    startDate: today,
                    endDate: end,
                    visibility: 'private',
                    inviteCode: Math.random().toString(36).slice(2, 8).toUpperCase(),
                    badgeLabel: 'Private Champ',
                  })
                  setChTitle('')
                  setShowChallengeForm(false)
                }}
                className="grid grid-cols-1 sm:grid-cols-3 gap-3"
              >
                <input
                  type="text"
                  value={chTitle}
                  onChange={(e) => setChTitle(e.target.value)}
                  placeholder="Challenge name (e.g. Weekend 25K)"
                  required
                  className="px-3 py-2 rounded-xl bg-black/40 border border-[var(--ff-border)] text-xs"
                />
                <input
                  type="number"
                  min={1}
                  value={chTarget}
                  onChange={(e) => setChTarget(Number(e.target.value) || 25)}
                  className="px-3 py-2 rounded-xl bg-black/40 border border-[var(--ff-border)] text-xs"
                />
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-lime-400 text-black text-xs font-bold cursor-pointer"
                >
                  Create Challenge
                </button>
              </form>
            </GlassCard>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {data.challenges.map((ch) => {
              const joined = ch.participantIds.includes(data.athlete.id)
              const totalKm = data.activities.reduce((s, a) => s + a.distanceKm, 0)
              const pct = Math.min(
                100,
                Math.round((totalKm / Math.max(1, ch.targetValue)) * 100)
              )
              return (
                <GlassCard key={ch.id} className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-base">{ch.title}</span>
                        {ch.visibility === 'private' && (
                          <Lock className="w-3.5 h-3.5 text-amber-400" />
                        )}
                      </div>
                      <p className="text-xs text-[var(--ff-muted)] mt-0.5">
                        {ch.description}
                      </p>
                    </div>
                    <span className="text-xs px-2 py-0.5 rounded bg-lime-400/15 text-lime-400 font-semibold">
                      {ch.badgeLabel}
                    </span>
                  </div>

                  <div className="h-2 rounded-full bg-white/10 overflow-hidden">
                    <div
                      className="h-full bg-lime-400 rounded-full"
                      style={{ width: `${pct}%` }}
                    />
                  </div>

                  <div className="flex items-center justify-between text-xs text-[var(--ff-muted)]">
                    <span>
                      {ch.participantIds.length} participants • {ch.startDate} to{' '}
                      {ch.endDate}
                    </span>
                    <button
                      type="button"
                      disabled={joined}
                      onClick={() => joinChallenge(ch.id)}
                      className={`px-3 py-1.5 rounded-lg font-bold ${
                        joined
                          ? 'bg-emerald-400/20 text-emerald-300'
                          : 'bg-lime-400 text-black cursor-pointer'
                      }`}
                    >
                      {joined ? 'Joined' : 'Join'}
                    </button>
                  </div>
                </GlassCard>
              )
            })}
          </div>

          <GlassCard className="space-y-3">
            <h3 className="text-base font-bold flex items-center gap-2">
              <Trophy className="w-4 h-4 text-lime-400" />
              <span>Weekly Leaderboard</span>
            </h3>
            {weeklyLeaderboard.length === 0 ? (
              <p className="text-xs text-[var(--ff-muted)]">
                No verified runs recorded yet. Leaderboard ranks strictly reflect
                real recorded GPS distance (plus Supabase club/global peers when
                connected).
              </p>
            ) : (
              <div className="space-y-2">
                {weeklyLeaderboard.map((row) => (
                  <div
                    key={row.username}
                    className="flex items-center justify-between p-3 rounded-xl bg-white/5 text-sm"
                  >
                    <span>
                      <strong className="text-lime-400">#{row.rank}</strong>{' '}
                      {row.name} (@{row.username})
                    </span>
                    <span className="font-bold">
                      {row.km.toFixed(2)} km ({row.runs} runs)
                    </span>
                  </div>
                ))}
              </div>
            )}
          </GlassCard>
        </div>
      )}

      {/* CLUBS & COMMUNITY */}
      {tab === 'clubs' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-bold flex items-center gap-2">
              <Users className="w-5 h-5 text-lime-400" />
              <span>Running Clubs</span>
            </h3>
            <button
              type="button"
              onClick={() => setShowClubForm((v) => !v)}
              className="px-3.5 py-2 rounded-xl bg-lime-400 text-black text-xs font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Create Club</span>
            </button>
          </div>

          {showClubForm && (
            <GlassCard>
              <form
                onSubmit={(e) => {
                  e.preventDefault()
                  if (!clubName.trim()) return
                  createClub({
                    name: clubName.trim(),
                    description:
                      clubDesc.trim() || 'Community distance & calisthenics club.',
                    visibility: clubVisibility,
                  })
                  setClubName('')
                  setClubDesc('')
                  setShowClubForm(false)
                }}
                className="grid grid-cols-1 md:grid-cols-4 gap-3"
              >
                <input
                  type="text"
                  value={clubName}
                  onChange={(e) => setClubName(e.target.value)}
                  placeholder="Club Name"
                  required
                  className="px-3 py-2 rounded-xl bg-black/40 border border-[var(--ff-border)] text-xs"
                />
                <input
                  type="text"
                  value={clubDesc}
                  onChange={(e) => setClubDesc(e.target.value)}
                  placeholder="Short description"
                  className="px-3 py-2 rounded-xl bg-black/40 border border-[var(--ff-border)] text-xs"
                />
                <select
                  value={clubVisibility}
                  onChange={(e) =>
                    setClubVisibility(e.target.value as 'public' | 'private')
                  }
                  className="px-3 py-2 rounded-xl bg-black/40 border border-[var(--ff-border)] text-xs"
                >
                  <option value="public">Public Club</option>
                  <option value="private">Private Club</option>
                </select>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-lime-400 text-black text-xs font-bold cursor-pointer"
                >
                  Launch Club
                </button>
              </form>
            </GlassCard>
          )}

          {data.clubs.length === 0 ? (
            <GlassCard className="p-8 text-center space-y-2">
              <p className="text-sm font-semibold">No clubs created or joined yet.</p>
              <p className="text-xs text-[var(--ff-muted)]">
                Create a public or private running club above, or connect
                Supabase to discover community clubs.
              </p>
            </GlassCard>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {data.clubs.map((club) => {
                const isMember = club.memberIds.includes(data.athlete.id)
                return (
                  <GlassCard key={club.id} className="space-y-3">
                    <div className="flex items-start justify-between">
                      <div>
                        <h4 className="font-bold text-base">{club.name}</h4>
                        <p className="text-xs text-[var(--ff-muted)] mt-0.5">
                          {club.description}
                        </p>
                      </div>
                      <span className="text-[10px] px-2 py-0.5 rounded bg-white/10 uppercase">
                        {club.visibility}
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-xs pt-2 border-t border-[var(--ff-border)]">
                      <span className="text-[var(--ff-muted)]">
                        {club.memberIds.length} member(s):{' '}
                        {club.memberNames.join(', ')}
                      </span>
                      {isMember ? (
                        <button
                          type="button"
                          onClick={() => leaveClub(club.id)}
                          className="px-3 py-1 rounded-lg bg-white/10 text-xs cursor-pointer"
                        >
                          Leave
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => joinClub(club.id)}
                          className="px-3 py-1 rounded-lg bg-lime-400 text-black font-bold text-xs cursor-pointer"
                        >
                          Join
                        </button>
                      )}
                    </div>
                  </GlassCard>
                )
              })}
            </div>
          )}
        </div>
      )}

      {/* DISCOVER ATHLETES */}
      {tab === 'discover' && (
        <GlassCard className="p-8 text-center space-y-3">
          <Users className="w-8 h-8 text-lime-400 mx-auto" />
          <h3 className="text-base font-bold">Discover Runners</h3>
          <p className="text-xs text-[var(--ff-muted)] max-w-md mx-auto">
            {supabaseConfigured && cloudUserEmail
              ? 'Connected to Supabase. Public athlete profiles matching your region and clubs appear here as runners join.'
              : 'Connect Supabase above to search, follow, and view real athlete profiles. No synthetic fake runner profiles are generated.'}
          </p>
        </GlassCard>
      )}
    </div>
  )
}
