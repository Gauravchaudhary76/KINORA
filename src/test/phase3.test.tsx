import '@testing-library/jest-dom/vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it } from 'vitest'
import { CalisthenicsAcademyView } from '../components/academy/CalisthenicsAcademyView'
import { AchievementsView } from '../components/achievements/AchievementsView'
import { AppProvider } from '../context/AppContext'
import { CALISTHENICS_SKILLS } from '../data/calisthenics'
import { computeAchievements } from '../utils/achievements'
import { createDefaultState } from '../utils/storage'

describe('Phase 3 — Calisthenics Academy & Achievements', () => {
  beforeEach(() => {
    window.localStorage.clear()
  })

  it('contains all 18 required skills across Beginner, Intermediate, and Advanced levels', () => {
    expect(CALISTHENICS_SKILLS.filter((s) => s.level === 'Beginner')).toHaveLength(6)
    expect(CALISTHENICS_SKILLS.filter((s) => s.level === 'Intermediate')).toHaveLength(6)
    expect(CALISTHENICS_SKILLS.filter((s) => s.level === 'Advanced')).toHaveLength(6)
  })

  it('unlocks higher skills when prerequisites are completed', async () => {
    render(
      <AppProvider>
        <CalisthenicsAcademyView />
      </AppProvider>
    )

    // Knee Push-ups starts locked until Wall Push-ups is completed
    fireEvent.click(screen.getByRole('button', { name: /Knee Push-ups/i }))
    expect(screen.getByRole('button', { name: /^Locked$/i })).toBeDisabled()

    // Complete Wall Push-ups
    fireEvent.click(screen.getByRole('button', { name: /Wall Push-ups/i }))
    fireEvent.click(
      screen.getByRole('button', { name: /Complete Target & Unlock Next/i })
    )

    // Knee Push-ups should now be unlocked
    fireEvent.click(screen.getByRole('button', { name: /Knee Push-ups/i }))
    expect(
      screen.getByRole('button', { name: /Complete Target & Unlock Next/i })
    ).toBeEnabled()
  })

  it('unlocks achievements dynamically based on actual progress', () => {
    const base = createDefaultState()
    const initialBadges = computeAchievements(base)
    expect(initialBadges.find((b) => b.id === 'first-workout')?.unlocked).toBe(false)

    const withProgress = {
      ...base,
      logs: [
        {
          id: '1',
          exerciseId: 'standard-pushups',
          exerciseName: 'Standard Push-ups',
          bodyPart: 'Chest' as const,
          completedAt: new Date().toISOString(),
          dateKey: '2026-12-24',
          durationMinutes: 8,
          caloriesBurned: 55,
          source: 'library' as const,
        },
      ],
      completedAcademyIds: CALISTHENICS_SKILLS.filter(
        (s) => s.level === 'Beginner'
      ).map((s) => s.id),
      weeklyPlan: base.weeklyPlan.map((d) =>
        d.isRestDay ? d : { ...d, completed: true }
      ),
    }

    const unlocked = computeAchievements(withProgress)
    expect(unlocked.find((b) => b.id === 'first-workout')?.unlocked).toBe(true)
    expect(unlocked.find((b) => b.id === 'calisthenics-beginner')?.unlocked).toBe(true)
    expect(unlocked.find((b) => b.id === 'consistency-champion')?.unlocked).toBe(true)

    render(
      <AppProvider>
        <AchievementsView />
      </AppProvider>
    )
    expect(screen.getByText('First Workout')).toBeInTheDocument()
    expect(screen.getByText('7-Day Streak')).toBeInTheDocument()
  })
})
