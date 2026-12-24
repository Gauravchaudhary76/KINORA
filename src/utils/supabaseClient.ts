import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import type { RunActivity, RunPrivacy } from '../types/run'
import { applyPrivacyMask } from './gpsTracking'

const CFG_KEY = 'fitform_run_supabase_cfg_v1'

export interface SupabaseRuntimeConfig {
  url: string
  anonKey: string
}

export function getSupabaseConfig(): SupabaseRuntimeConfig {
  const envUrl = (import.meta.env.VITE_SUPABASE_URL as string | undefined) ?? ''
  const envKey =
    (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined) ?? ''

  if (envUrl.trim() && envKey.trim()) {
    return { url: envUrl.trim(), anonKey: envKey.trim() }
  }

  try {
    const raw = window.localStorage.getItem(CFG_KEY)
    if (!raw) return { url: '', anonKey: '' }
    const parsed = JSON.parse(raw) as Partial<SupabaseRuntimeConfig>
    return {
      url: parsed.url?.trim() ?? '',
      anonKey: parsed.anonKey?.trim() ?? '',
    }
  } catch {
    return { url: '', anonKey: '' }
  }
}

export function saveSupabaseConfig(cfg: SupabaseRuntimeConfig): void {
  try {
    window.localStorage.setItem(CFG_KEY, JSON.stringify(cfg))
  } catch {
    // Ignore storage issues
  }
}

export function isSupabaseConfigured(): boolean {
  const cfg = getSupabaseConfig()
  return cfg.url.startsWith('https://') && cfg.anonKey.length > 20
}

let cachedClient: SupabaseClient | null = null
let cachedKeySignature = ''

export function getSupabaseClient(): SupabaseClient | null {
  const cfg = getSupabaseConfig()
  if (!cfg.url.startsWith('https://') || cfg.anonKey.length <= 20) {
    return null
  }
  const sig = `${cfg.url}|${cfg.anonKey}`
  if (!cachedClient || cachedKeySignature !== sig) {
    cachedClient = createClient(cfg.url, cfg.anonKey)
    cachedKeySignature = sig
  }
  return cachedClient
}

export async function signInWithSupabase(email: string, password: string) {
  const client = getSupabaseClient()
  if (!client) throw new Error('Supabase is not configured.')
  return client.auth.signInWithPassword({ email, password })
}

export async function signUpWithSupabase(
  email: string,
  password: string,
  username: string,
  displayName: string
) {
  const client = getSupabaseClient()
  if (!client) throw new Error('Supabase is not configured.')
  const res = await client.auth.signUp({ email, password })
  if (res.data.user) {
    await client.from('run_profiles').upsert({
      id: res.data.user.id,
      username,
      display_name: displayName,
    })
  }
  return res
}

export async function signOutSupabase() {
  const client = getSupabaseClient()
  if (!client) return
  await client.auth.signOut()
}

export async function publishActivityToSupabase(
  activity: RunActivity
): Promise<{ ok: boolean; error?: string }> {
  const client = getSupabaseClient()
  if (!client) return { ok: false, error: 'Supabase not configured' }

  try {
    const { data: userData } = await client.auth.getUser()
    const uid = userData.user?.id
    if (!uid) {
      return { ok: false, error: 'Sign in required for cloud sync' }
    }

    // Apply privacy masking before uploading non-private routes
    const safePoints =
      activity.hideStartEnd && activity.privacy !== 'private'
        ? applyPrivacyMask(activity.points, 150)
        : activity.points

    const { error } = await client.from('run_activities').upsert({
      id: activity.id,
      user_id: uid,
      title: activity.title,
      description: activity.description,
      run_type: activity.runType,
      privacy: activity.privacy as RunPrivacy,
      hide_start_end: activity.hideStartEnd,
      started_at: activity.startedAt,
      ended_at: activity.endedAt,
      distance_km: activity.distanceKm,
      duration_seconds: activity.durationSeconds,
      moving_seconds: activity.movingSeconds,
      avg_pace_min_per_km: activity.avgPaceMinPerKm,
      best_pace_min_per_km: activity.bestPaceMinPerKm,
      avg_speed_kmh: activity.avgSpeedKmh,
      calories_burned: activity.caloriesBurned,
      elevation_gain_meters: activity.elevationGainMeters,
      points_json: safePoints,
      splits_json: activity.splits,
      photos_json: activity.photos,
      notes: activity.notes,
    })

    if (error) return { ok: false, error: error.message }
    return { ok: true }
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Network error during sync',
    }
  }
}

export async function deleteActivityFromSupabase(activityId: string) {
  const client = getSupabaseClient()
  if (!client) return
  await client.from('run_activities').delete().eq('id', activityId)
}
