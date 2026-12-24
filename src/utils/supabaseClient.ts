import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import type { AppState } from '../types/fitness'
import type { RunActivity, RunPrivacy } from '../types/run'
import { applyPrivacyMask } from './gpsTracking'
import type { FuelScanWorkspaceData } from './nutritionDb'
import type { RunWorkspaceData } from './runDb'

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
    const isTestEnv = import.meta.env.MODE === 'test'
    cachedClient = createClient(
      cfg.url,
      cfg.anonKey,
      isTestEnv
        ? { auth: { autoRefreshToken: false, persistSession: false } }
        : undefined
    )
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

export interface KinoraCloudWorkspaceRow {
  user_id: string
  email: string | null
  display_name: string
  app_state_json: AppState | null
  run_state_json: RunWorkspaceData | null
  nutrition_state_json: FuelScanWorkspaceData | null
  updated_at: string
}

export async function signUpKinoraAccount(
  email: string,
  password: string,
  displayName: string
) {
  const client = getSupabaseClient()
  if (!client) throw new Error('Cloud sync backend is not configured.')
  const cleanName = displayName.trim() || 'Athlete'
  const usernameBase =
    cleanName
      .toLowerCase()
      .replace(/[^a-z0-9_]/g, '')
      .slice(0, 14) || 'athlete'
  const res = await client.auth.signUp({
    email: email.trim(),
    password,
    options: {
      data: { display_name: cleanName },
    },
  })
  if (res.data.user && res.data.session) {
    await client.from('run_profiles').upsert({
      id: res.data.user.id,
      username: `${usernameBase}_${res.data.user.id.slice(0, 4)}`,
      display_name: cleanName,
    })
  }
  return res
}

export async function fetchKinoraCloudWorkspace(
  userId: string
): Promise<{ row: KinoraCloudWorkspaceRow | null; error?: string }> {
  const client = getSupabaseClient()
  if (!client) return { row: null, error: 'Supabase not configured' }

  const { data, error } = await client
    .from('kinora_user_workspaces')
    .select(
      'user_id, email, display_name, app_state_json, run_state_json, nutrition_state_json, updated_at'
    )
    .eq('user_id', userId)
    .maybeSingle()

  if (error) return { row: null, error: error.message }
  return { row: (data as KinoraCloudWorkspaceRow | null) ?? null }
}

export async function upsertKinoraCloudWorkspace(payload: {
  userId: string
  email: string | null
  displayName: string
  appState: AppState
  runState: RunWorkspaceData
  nutritionState: FuelScanWorkspaceData
}): Promise<{ ok: boolean; updatedAt?: string; error?: string }> {
  const client = getSupabaseClient()
  if (!client) return { ok: false, error: 'Supabase not configured' }

  const nowIso = new Date().toISOString()
  const { error } = await client.from('kinora_user_workspaces').upsert({
    user_id: payload.userId,
    email: payload.email,
    display_name: payload.displayName,
    app_state_json: payload.appState,
    run_state_json: payload.runState,
    nutrition_state_json: payload.nutritionState,
    updated_at: nowIso,
  })

  if (error) return { ok: false, error: error.message }
  return { ok: true, updatedAt: nowIso }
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
