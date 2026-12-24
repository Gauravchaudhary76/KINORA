import '@testing-library/jest-dom/vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it } from 'vitest'
import App from '../App'
import { BODY_PARTS, EXERCISES } from '../data/exercises'
import type { CompletedExerciseLog } from '../types/fitness'
import { filterExercises } from '../utils/filters'
import {
  generateWeeklyPlan,
  getWeeklyCompletionPercentage,
  swapWorkoutDays,
} from '../utils/planner'
import {
  computeCurrentStreak,
  getTodayDateKey,
  shiftDateKey,
} from '../utils/stats'
import {
  DEFAULT_PROFILE,
  STORAGE_KEY,
  loadAppState,
  saveAppState,
  createDefaultState,
} from '../utils/storage'

describe('Phase 1 — Exercise Library & Filters', () => {
  it('covers all 12 required body parts with rich home-first metadata', () => {
    expect(BODY_PARTS).toHaveLength(12)
    expect(EXERCISES.length).toBeGreaterThanOrEqual(72)
    expect(new Set(EXERCISES.map((e) => e.id)).size).toBe(EXERCISES.length)
    for (const part of BODY_PARTS) {
      const matching = EXERCISES.filter((ex) => ex.bodyPart === part)
      expect(matching.length).toBeGreaterThanOrEqual(6)
      for (const ex of matching) {
        expect(ex.instructions.length).toBeGreaterThanOrEqual(3)
        expect(ex.commonMistakes.length).toBeGreaterThanOrEqual(2)
        expect(ex.benefits.length).toBeGreaterThanOrEqual(2)
        expect(ex.easierVariation.length).toBeGreaterThan(0)
        expect(ex.harderVariation.length).toBeGreaterThan(0)
      }
    }
  })

  it('filters by body part, difficulty, equipment-free, and search query', () => {
    const chestBeginner = filterExercises(EXERCISES, {
      bodyPart: 'Chest',
      difficulty: 'Beginner',
      equipmentFreeOnly: true,
      searchQuery: '',
    })
    expect(chestBeginner.length).toBeGreaterThanOrEqual(1)
    expect(chestBeginner.every((e) => e.bodyPart === 'Chest' && e.difficulty === 'Beginner' && e.equipmentFree)).toBe(true)

    const squatSearch = filterExercises(EXERCISES, {
      bodyPart: 'All',
      difficulty: 'All',
      equipmentFreeOnly: false,
      searchQuery: 'bulgarian',
    })
    expect(squatSearch.map((e) => e.id)).toContain('bulgarian-split-squat')
  })
})

describe('Phase 1 — Weekly Workout Planner', () => {
  it('generates rest days for unavailable days and respects equipment constraints', () => {
    const plan = generateWeeklyPlan({
      ...DEFAULT_PROFILE,
      availableDays: ['Monday', 'Wednesday', 'Friday'],
      equipment: ['No Equipment'],
      workoutDurationMinutes: 30,
    })

    expect(plan).toHaveLength(7)
    expect(plan.find((d) => d.day === 'Tuesday')?.isRestDay).toBe(true)
    expect(plan.find((d) => d.day === 'Monday')?.isRestDay).toBe(false)

    const mondayExIds = plan.find((d) => d.day === 'Monday')?.exercises.map((e) => e.exerciseId) ?? []
    expect(mondayExIds.length).toBeGreaterThanOrEqual(3)
    for (const id of mondayExIds) {
      const ex = EXERCISES.find((item) => item.id === id)
      expect(ex?.equipmentFree).toBe(true)
    }
  })

  it('swaps two workout days and computes completion percentage accurately', () => {
    const plan = generateWeeklyPlan(DEFAULT_PROFILE)
    const mondayTitle = plan.find((d) => d.day === 'Monday')?.title
    const sundayTitle = plan.find((d) => d.day === 'Sunday')?.title

    const swapped = swapWorkoutDays(plan, 'Monday', 'Sunday')
    expect(swapped.find((d) => d.day === 'Monday')?.title).toBe(sundayTitle)
    expect(swapped.find((d) => d.day === 'Sunday')?.title).toBe(mondayTitle)

    const withOneDone = plan.map((d) =>
      d.day === 'Monday' ? { ...d, completed: true } : d
    )
    const activeTotal = plan.filter((d) => !d.isRestDay).length
    expect(getWeeklyCompletionPercentage(withOneDone)).toBe(
      Math.round((1 / activeTotal) * 100)
    )
  })
})

describe('Phase 1 — Streaks & LocalStorage Persistence', () => {
  beforeEach(() => {
    window.localStorage.clear()
  })

  it('computes consecutive daily streak up to today or yesterday', () => {
    const refDate = new Date(2026, 11, 24, 10, 0, 0)
    const makeLog = (deltaDays: number): CompletedExerciseLog => ({
      id: `log-${deltaDays}`,
      exerciseId: 'standard-pushups',
      exerciseName: 'Standard Push-ups',
      bodyPart: 'Chest',
      completedAt: refDate.toISOString(),
      dateKey: shiftDateKey(refDate, deltaDays),
      durationMinutes: 8,
      caloriesBurned: 55,
      source: 'library',
    })

    expect(computeCurrentStreak([], refDate)).toBe(0)
    expect(computeCurrentStreak([makeLog(0), makeLog(-1), makeLog(-2)], refDate)).toBe(3)
    expect(computeCurrentStreak([makeLog(-1), makeLog(-2)], refDate)).toBe(2)
    expect(computeCurrentStreak([makeLog(-2), makeLog(-3)], refDate)).toBe(0)
  })

  it('persists and recovers state cleanly, falling back on invalid JSON', () => {
    const state = createDefaultState()
    state.profile.name = 'Gaurav'
    saveAppState(state)

    const loaded = loadAppState()
    expect(loaded.profile.name).toBe('Gaurav')

    window.localStorage.setItem(STORAGE_KEY, '{broken-json')
    const recovered = loadAppState()
    expect(recovered.profile.name).toBe(DEFAULT_PROFILE.name)
    expect(getTodayDateKey(new Date(2026, 0, 5))).toBe('2026-01-05')
  })
})

describe('Phase 1 — End-to-End UI Navigation & Interactions', () => {
  beforeEach(() => {
    window.localStorage.clear()
  })

  it('navigates across Phase 1 sections, filters exercises, opens details, and logs completion', async () => {
    render(<App />)

    expect(screen.getByText(/Daily Workout Recommendation/i)).toBeInTheDocument()

    // Navigate to Exercise Library
    fireEvent.click(screen.getAllByRole('button', { name: /Exercise Library/i })[0])
    expect(await screen.findByRole('heading', { name: /Exercise Library/i })).toBeInTheDocument()

    // Filter to Quads and open Bodyweight Squat modal
    fireEvent.click(screen.getByRole('button', { name: 'Quads' }))
    const squatCardTitle = await screen.findByText('Bodyweight Squat')
    fireEvent.click(squatCardTitle)
    expect(await screen.findByRole('dialog')).toBeInTheDocument()

    // Mark exercise completed inside modal and close
    fireEvent.click(screen.getByRole('button', { name: /Mark Exercise Completed/i }))
    fireEvent.click(screen.getByRole('button', { name: /Close exercise details/i }))

    // Navigate to Weekly Planner
    fireEvent.click(screen.getAllByRole('button', { name: /Weekly Planner/i })[0])
    expect(await screen.findByRole('heading', { name: /Weekly Workout Planner/i })).toBeInTheDocument()

    // Navigate to Profile & Settings and update athlete name
    fireEvent.click(screen.getAllByRole('button', { name: /Profile & Settings/i })[0])
    expect(await screen.findByRole('heading', { name: /Profile & Settings/i })).toBeInTheDocument()

    // Return to Dashboard and confirm logged exercise appears
    fireEvent.click(screen.getAllByRole('button', { name: /Dashboard/i })[0])
    expect(await screen.findByText(/Recently Completed Exercises/i)).toBeInTheDocument()
    expect(screen.getAllByText('Bodyweight Squat').length).toBeGreaterThanOrEqual(1)
  })
})
