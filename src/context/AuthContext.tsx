import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react'
import {
  mergeAppStates,
  mergeNutritionWorkspaces,
  mergeRunWorkspaces,
  sanitizeNutritionForCloud,
  sanitizeRunForCloud,
} from '../utils/cloudMerge'
import { createDefaultFuelScanWorkspace } from '../utils/nutritionDb'
import { createDefaultRunWorkspace } from '../utils/runDb'
import { createDefaultState } from '../utils/storage'
import {
  fetchKinoraCloudWorkspace,
  getSupabaseClient,
  isSupabaseConfigured,
  signInWithSupabase,
  signOutSupabase,
  signUpKinoraAccount,
  upsertKinoraCloudWorkspace,
} from '../utils/supabaseClient'
import { useApp } from './AppContext'
import { useNutrition } from './NutritionContext'
import { useRun } from './RunContext'

const LAST_SYNCED_UID_KEY = 'kinora_last_synced_uid_v1'

export type CloudSyncStatus = 'local-only' | 'syncing' | 'synced' | 'error'

export interface AuthUserSummary {
  id: string
  email: string | null
  displayName: string
}

interface AuthContextValue {
  user: AuthUserSummary | null
  authLoading: boolean
  isCloudConfigured: boolean
  syncStatus: CloudSyncStatus
  lastSyncedAt: string | null
  syncError: string | null
  authModalOpen: boolean
  authModalInitialTab: 'signin' | 'signup'
  openAuthModal: (tab?: 'signin' | 'signup') => void
  closeAuthModal: () => void
  signIn: (
    email: string,
    password: string
  ) => Promise<{ ok: boolean; error?: string }>
  signUp: (
    email: string,
    password: string,
    displayName: string
  ) => Promise<{
    ok: boolean
    needsEmailVerification?: boolean
    error?: string
  }>
  signOut: () => Promise<void>
  syncNow: () => Promise<void>
}

const AuthContext = createContext<AuthContextValue | null>(null)

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const {
    state: appState,
    hydrateFromCloud: hydrateAppFromCloud,
  } = useApp()
  const {
    data: runData,
    hydrated: runHydrated,
    hydrateFromCloud: hydrateRunFromCloud,
    refreshCloudSession,
  } = useRun()
  const {
    data: nutritionData,
    hydrated: nutritionHydrated,
    hydrateFromCloud: hydrateNutritionFromCloud,
  } = useNutrition()

  const [user, setUser] = useState<AuthUserSummary | null>(null)
  const [authLoading, setAuthLoading] = useState(true)
  const [syncStatus, setSyncStatus] = useState<CloudSyncStatus>('local-only')
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(null)
  const [syncError, setSyncError] = useState<string | null>(null)
  const [authModalOpen, setAuthModalOpen] = useState(false)
  const [authModalInitialTab, setAuthModalInitialTab] = useState<
    'signin' | 'signup'
  >('signin')

  const isApplyingCloudRef = useRef(false)
  const lastPullMsRef = useRef(0)
  const syncedThisSessionRef = useRef<string | null>(null)

  const latestRef = useRef({ appState, runData, nutritionData })
  latestRef.current = { appState, runData, nutritionData }

  const pushToCloud = useCallback(
    async (targetUser: AuthUserSummary) => {
      if (!isSupabaseConfigured()) return
      setSyncStatus('syncing')
      setSyncError(null)
      const { appState: a, runData: r, nutritionData: n } = latestRef.current
      const res = await upsertKinoraCloudWorkspace({
        userId: targetUser.id,
        email: targetUser.email,
        displayName: targetUser.displayName || a.profile.name,
        appState: a,
        runState: sanitizeRunForCloud(r),
        nutritionState: sanitizeNutritionForCloud(n),
      })
      if (res.ok) {
        setSyncStatus('synced')
        setLastSyncedAt(res.updatedAt ?? new Date().toISOString())
      } else {
        setSyncStatus('error')
        setSyncError(res.error ?? 'Cloud sync failed')
      }
    },
    []
  )

  const pullAndMergeCloud = useCallback(
    async (targetUser: AuthUserSummary, force = false) => {
      if (!isSupabaseConfigured()) return
      const now = Date.now()
      if (!force && now - lastPullMsRef.current < 12_000) return
      lastPullMsRef.current = now

      setSyncStatus('syncing')
      setSyncError(null)

      const { row, error } = await fetchKinoraCloudWorkspace(targetUser.id)
      if (error) {
        setSyncStatus('error')
        setSyncError(error)
        return
      }

      let previousUid: string | null = null
      try {
        previousUid = window.localStorage.getItem(LAST_SYNCED_UID_KEY)
      } catch {
        // Ignore storage read issues
      }

      const sameAccount = previousUid === targetUser.id
      const isDifferentPreviousUser =
        previousUid !== null && previousUid !== targetUser.id

      const localBaseApp = isDifferentPreviousUser
        ? createDefaultState()
        : latestRef.current.appState
      const localBaseRun = isDifferentPreviousUser
        ? createDefaultRunWorkspace(targetUser.displayName)
        : latestRef.current.runData
      const localBaseNutrition = isDifferentPreviousUser
        ? createDefaultFuelScanWorkspace()
        : latestRef.current.nutritionData

      if (row) {
        const mergedApp = mergeAppStates(
          row.app_state_json,
          localBaseApp,
          sameAccount
        )
        if (
          mergedApp.profile.name === 'Athlete' &&
          targetUser.displayName &&
          targetUser.displayName !== 'Athlete'
        ) {
          mergedApp.profile = {
            ...mergedApp.profile,
            name: targetUser.displayName,
          }
        }
        const mergedRun = mergeRunWorkspaces(
          row.run_state_json,
          localBaseRun,
          sameAccount
        )
        const mergedNutrition = mergeNutritionWorkspaces(
          row.nutrition_state_json,
          localBaseNutrition,
          sameAccount
        )

        isApplyingCloudRef.current = true
        hydrateAppFromCloud(mergedApp)
        hydrateRunFromCloud(mergedRun)
        hydrateNutritionFromCloud(mergedNutrition)

        try {
          window.localStorage.setItem(LAST_SYNCED_UID_KEY, targetUser.id)
        } catch {
          // Ignore storage issues
        }

        // Persist merged snapshot back so any local workouts/meals created offline sync up cleanly
        latestRef.current = {
          appState: mergedApp,
          runData: mergedRun,
          nutritionData: mergedNutrition,
        }
        await pushToCloud(targetUser)
        setTimeout(() => {
          isApplyingCloudRef.current = false
        }, 400)
      } else {
        // Brand-new cloud account: upload current local progress immediately
        if (
          localBaseApp.profile.name === 'Athlete' &&
          targetUser.displayName &&
          targetUser.displayName !== 'Athlete'
        ) {
          const updatedLocalApp = {
            ...localBaseApp,
            profile: {
              ...localBaseApp.profile,
              name: targetUser.displayName,
            },
          }
          isApplyingCloudRef.current = true
          hydrateAppFromCloud(updatedLocalApp)
          latestRef.current.appState = updatedLocalApp
          setTimeout(() => {
            isApplyingCloudRef.current = false
          }, 400)
        }
        try {
          window.localStorage.setItem(LAST_SYNCED_UID_KEY, targetUser.id)
        } catch {
          // Ignore storage issues
        }
        await pushToCloud(targetUser)
      }
    },
    [
      hydrateAppFromCloud,
      hydrateNutritionFromCloud,
      hydrateRunFromCloud,
      pushToCloud,
    ]
  )

  useEffect(() => {
    const client = getSupabaseClient()
    if (!client) {
      setUser(null)
      setSyncStatus('local-only')
      setAuthLoading(false)
      return
    }

    let active = true
    const toSummary = (u: {
      id: string
      email?: string | null
      user_metadata?: Record<string, unknown>
    }): AuthUserSummary => {
      const metaName =
        typeof u.user_metadata?.display_name === 'string'
          ? u.user_metadata.display_name
          : u.email?.split('@')[0] || 'Athlete'
      return {
        id: u.id,
        email: u.email ?? null,
        displayName: metaName,
      }
    }

    client.auth
      .getSession()
      .then(({ data }) => {
        if (!active) return
        if (data.session?.user) {
          setUser(toSummary(data.session.user))
        } else {
          setUser(null)
          setSyncStatus('local-only')
        }
        setAuthLoading(false)
      })
      .catch(() => {
        if (!active) return
        setUser(null)
        setSyncStatus('local-only')
        setAuthLoading(false)
      })

    const { data: sub } = client.auth.onAuthStateChange((_event, session) => {
      if (!active) return
      if (session?.user) {
        setUser(toSummary(session.user))
      } else {
        syncedThisSessionRef.current = null
        setUser(null)
        setSyncStatus('local-only')
        setLastSyncedAt(null)
      }
    })

    return () => {
      active = false
      sub.subscription.unsubscribe()
    }
  }, [])

  // Pull & merge once IndexedDB stores finish hydrating for the active signed-in user
  useEffect(() => {
    if (!user || !runHydrated || !nutritionHydrated) return
    if (syncedThisSessionRef.current === user.id) return
    syncedThisSessionRef.current = user.id
    void pullAndMergeCloud(user, true)
  }, [user, runHydrated, nutritionHydrated, pullAndMergeCloud])

  // Debounced auto-push whenever local data changes while signed in
  useEffect(() => {
    if (!user || !runHydrated || !nutritionHydrated) return
    if (isApplyingCloudRef.current) return
    if (syncedThisSessionRef.current !== user.id) return

    const timer = window.setTimeout(() => {
      void pushToCloud(user)
    }, 1200)
    return () => window.clearTimeout(timer)
  }, [appState, runData, nutritionData, user, runHydrated, nutritionHydrated, pushToCloud])

  // Re-pull fresh cloud edits when switching back to this device/tab (PC <-> Mobile)
  useEffect(() => {
    if (!user) return
    const onVisibility = () => {
      if (document.visibilityState === 'visible') {
        void pullAndMergeCloud(user, false)
      }
    }
    document.addEventListener('visibilitychange', onVisibility)
    return () => document.removeEventListener('visibilitychange', onVisibility)
  }, [user, pullAndMergeCloud])

  const value = useMemo<AuthContextValue>(() => {
    return {
      user,
      authLoading,
      isCloudConfigured: isSupabaseConfigured(),
      syncStatus,
      lastSyncedAt,
      syncError,
      authModalOpen,
      authModalInitialTab,
      openAuthModal: (tab = 'signin') => {
        setAuthModalInitialTab(tab)
        setAuthModalOpen(true)
      },
      closeAuthModal: () => setAuthModalOpen(false),
      signIn: async (email, password) => {
        try {
          const res = await signInWithSupabase(email.trim(), password)
          if (res.error) {
            return { ok: false, error: res.error.message }
          }
          await refreshCloudSession()
          setAuthModalOpen(false)
          return { ok: true }
        } catch (err) {
          return {
            ok: false,
            error: err instanceof Error ? err.message : 'Sign in failed',
          }
        }
      },
      signUp: async (email, password, displayName) => {
        try {
          const res = await signUpKinoraAccount(email, password, displayName)
          if (res.error) {
            return { ok: false, error: res.error.message }
          }
          await refreshCloudSession()
          if (res.data.session) {
            setAuthModalOpen(false)
            return { ok: true, needsEmailVerification: false }
          }
          return { ok: true, needsEmailVerification: true }
        } catch (err) {
          return {
            ok: false,
            error: err instanceof Error ? err.message : 'Sign up failed',
          }
        }
      },
      signOut: async () => {
        await signOutSupabase()
        await refreshCloudSession()
        syncedThisSessionRef.current = null
        setUser(null)
        setSyncStatus('local-only')
        setLastSyncedAt(null)
        setSyncError(null)
      },
      syncNow: async () => {
        if (!user) return
        await pullAndMergeCloud(user, true)
      },
    }
  }, [
    user,
    authLoading,
    syncStatus,
    lastSyncedAt,
    syncError,
    authModalOpen,
    authModalInitialTab,
    refreshCloudSession,
    pullAndMergeCloud,
  ])

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider')
  return ctx
}
