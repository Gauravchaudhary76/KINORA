import '@testing-library/jest-dom/vitest'
import { fireEvent, render, screen, within } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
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

const mocks = vi.hoisted(() => {
  const cloudApp = {
    profile: {
      name: 'SyncedUserPC',
      age: 26,
      heightCm: 175,
      weightKg: 70,
      fitnessLevel: 'Beginner',
      fitnessGoal: 'Master Calisthenics',
      availableDays: [
        'Monday',
        'Tuesday',
        'Wednesday',
        'Thursday',
        'Friday',
        'Saturday',
      ],
      workoutDurationMinutes: 35,
      equipment: ['No Equipment'],
      dailyGoals: { targetMinutes: 35, targetCalories: 240, targetExercises: 4 },
      themeMode: 'dark',
      backgroundStyle: 'mesh-carbon',
    },
    weeklyPlan: [],
    logs: [],
    coachSessions: [],
    unlockedAcademyIds: ['cal-wall-pushups'],
    completedAcademyIds: ['cal-wall-pushups'],
    records: {
      maxPushups: 18,
      maxSquats: 25,
      maxPlankSeconds: 60,
      longestStreak: 3,
    },
    version: 1,
  }

  const authCallbacks = new Set<(event: string, session: unknown) => void>()
  const mockClient = {
    auth: {
      getSession: vi.fn().mockResolvedValue({ data: { session: null } }),
      getUser: vi.fn().mockResolvedValue({ data: { user: null } }),
      onAuthStateChange: vi.fn((cb) => {
        authCallbacks.add(cb)
        return {
          data: {
            subscription: {
              unsubscribe: vi.fn(() => authCallbacks.delete(cb)),
            },
          },
        }
      }),
    },
  }

  return {
    cloudApp,
    mockClient,
    triggerAuth: (event: string, session: unknown) => {
      authCallbacks.forEach((cb) => cb(event, session))
    },
  }
})

vi.mock('../utils/supabaseClient', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../utils/supabaseClient')>()
  return {
    ...actual,
    isSupabaseConfigured: () => true,
    getSupabaseClient: () => mocks.mockClient as never,
    signInWithSupabase: vi.fn(async (email: string) => {
      const fakeUser = {
        id: 'user-123',
        email,
        user_metadata: { display_name: 'SyncedUserPC' },
      }
      mocks.triggerAuth('SIGNED_IN', { user: fakeUser })
      return {
        data: { user: fakeUser, session: { user: fakeUser } },
        error: null,
      } as never
    }),
    fetchKinoraCloudWorkspace: vi.fn(async () => ({
      row: {
        user_id: 'user-123',
        email: 'gaurav@kinora.fit',
        display_name: 'SyncedUserPC',
        app_state_json: mocks.cloudApp,
        run_state_json: null,
        nutrition_state_json: null,
        updated_at: '2026-12-24T06:00:00Z',
      },
    })),
    upsertKinoraCloudWorkspace: vi.fn(async () => ({
      ok: true,
      updatedAt: '2026-12-24T06:00:01Z',
    })),
  }
})

import App from '../App'

describe('KINORA Auth & Cross-Device Cloud Sync (PC <-> Mobile)', () => {
  beforeEach(() => {
    window.localStorage.clear()
  })

  it('merges cloud & local workouts, PRs, runs, and strips private photos before upload', () => {
    const cloudApp = createDefaultState()
    cloudApp.profile.name = 'MobileGaurav'
    cloudApp.records.maxPushups = 32
    cloudApp.completedAcademyIds = ['cal-wall-pushups']
    cloudApp.logs = [
      {
        id: 'log-cloud-1',
        exerciseId: 'pushups',
        exerciseName: 'Push-ups',
        bodyPart: 'Chest',
        completedAt: '2026-12-24T06:00:00Z',
        dateKey: '2026-12-24',
        durationMinutes: 10,
        caloriesBurned: 65,
        source: 'library',
      },
    ]

    const freshLocalApp = createDefaultState()
    const hydratedOnNewDevice = mergeAppStates(cloudApp, freshLocalApp, false)
    expect(hydratedOnNewDevice.profile.name).toBe('MobileGaurav')
    expect(hydratedOnNewDevice.records.maxPushups).toBe(32)
    expect(hydratedOnNewDevice.logs).toHaveLength(1)
    expect(hydratedOnNewDevice.completedAcademyIds).toContain('cal-wall-pushups')

    const localNutrition = createDefaultFuelScanWorkspace()
    localNutrition.entries = [
      {
        id: 'meal-1',
        dateKey: '2026-12-24',
        mealCategory: 'Breakfast',
        foodName: 'Boiled Eggs',
        category: 'Protein & Eggs',
        servingGrams: 100,
        servingLabel: '100g',
        nutrients: { caloriesKcal: 155, proteinG: 12.6 } as never,
        per100g: { caloriesKcal: 155, proteinG: 12.6 } as never,
        photoDataUrl: 'data:image/jpeg;base64,FAKEPHOTO',
        dataSource: 'USDA / IFCT Reference',
        confidence: 'Medium (User-Confirmed Estimate)',
        createdAt: '2026-12-24T07:00:00Z',
      },
    ]
    const cleanCloudNutrition = sanitizeNutritionForCloud(localNutrition)
    expect(cleanCloudNutrition.entries[0].photoDataUrl).toBeUndefined()

    const mergedNutr = mergeNutritionWorkspaces(
      cleanCloudNutrition,
      createDefaultFuelScanWorkspace(),
      false
    )
    expect(mergedNutr.entries).toHaveLength(1)

    const localRun = createDefaultRunWorkspace('Athlete')
    localRun.activities = [
      {
        id: 'run-1',
        userId: 'u1',
        username: 'athlete',
        title: 'Morning 5K',
        description: '',
        runType: 'Easy',
        privacy: 'followers',
        hideStartEnd: true,
        startedAt: '2026-12-24T05:00:00Z',
        endedAt: '2026-12-24T05:25:00Z',
        dateKey: '2026-12-24',
        distanceKm: 5,
        durationSeconds: 1500,
        movingSeconds: 1500,
        avgPaceMinPerKm: 5,
        bestPaceMinPerKm: 4.8,
        avgSpeedKmh: 12,
        caloriesBurned: 340,
        elevationGainMeters: 15,
        hasReliableElevation: true,
        points: [],
        splits: [],
        photos: ['data:image/png;base64,SECRET'],
        notes: '',
        kudosCount: 0,
        kudosUserIds: [],
        comments: [],
        earnedPrBadges: [],
        syncedToCloud: false,
      },
    ]
    const cleanRun = sanitizeRunForCloud(localRun)
    expect(cleanRun.activities[0].photos).toEqual([])
    const mergedRun = mergeRunWorkspaces(
      cleanRun,
      createDefaultRunWorkspace('Athlete'),
      false
    )
    expect(mergedRun.activities).toHaveLength(1)
  })

  it('opens Sign In / Sign Up modal, validates inputs, signs in, and syncs profile from cloud', async () => {
    render(<App />)

    fireEvent.click(
      screen.getAllByRole('button', { name: /Sign In \/ Sign Up/i })[0]
    )
    const dialog = await screen.findByRole('dialog')
    expect(
      within(dialog).getByRole('heading', { name: /Sign In to KINORA/i })
    ).toBeInTheDocument()

    // Switch to Sign Up tab then back to Sign In
    fireEvent.click(within(dialog).getByRole('button', { name: /^Sign Up$/i }))
    expect(
      within(dialog).getByRole('heading', { name: /Create KINORA Account/i })
    ).toBeInTheDocument()

    fireEvent.click(within(dialog).getByRole('button', { name: /^Sign In$/i }))
    fireEvent.change(
      within(dialog).getByPlaceholderText(/athlete@example\.com/i),
      {
        target: { value: 'gaurav@kinora.fit' },
      }
    )
    fireEvent.change(
      within(dialog).getByPlaceholderText(/At least 6 characters/i),
      {
        target: { value: 'secret123' },
      }
    )
    fireEvent.click(
      within(dialog).getByRole('button', { name: /Sign In & Sync Data/i })
    )

    expect(await screen.findByText(/Cloud Synced/i)).toBeInTheDocument()
    expect(await screen.findByText(/gaurav@kinora\.fit/i)).toBeInTheDocument()
  })
})
