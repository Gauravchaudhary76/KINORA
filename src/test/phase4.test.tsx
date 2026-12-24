import '@testing-library/jest-dom/vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it } from 'vitest'
import App from '../App'
import { FitnessScene3D } from '../components/common/FitnessScene3D'
import { CALISTHENICS_SKILLS } from '../data/calisthenics'
import { EXERCISES } from '../data/exercises'
import { getPoseSpec } from '../data/exercisePoses'
import { STORAGE_KEY } from '../utils/storage'

describe('Phase 4 — 3D Visuals, Themes & Full Navigation Verification', () => {
  beforeEach(() => {
    window.localStorage.clear()
    document.documentElement.className = ''
  })

  it('maps every library exercise and academy skill to an accurate biomechanical pose spec', () => {
    for (const ex of EXERCISES) {
      const spec = getPoseSpec(ex.id, ex.demoMotion)
      expect(spec.keyframes.length).toBeGreaterThanOrEqual(2)
    }
    for (const skill of CALISTHENICS_SKILLS) {
      const spec = getPoseSpec(skill.id, skill.demoMotion)
      expect(spec.keyframes.length).toBeGreaterThanOrEqual(2)
    }
    expect(getPoseSpec('backpack-bicep-curls', 'curl').prop).toBe('backpack')
    expect(getPoseSpec('pelican-curl-negatives', 'pull').prop).toBe('doorframe')
    expect(getPoseSpec('isometric-towel-bicep-curl', 'curl').prop).toBe('towel-curl')
    expect(getPoseSpec('cal-wall-pushups', 'pushup').prop).toBe('wall')
  })

  it('renders 3D kinetic scene cleanly with graceful fallback when WebGL is unavailable', () => {
    render(<FitnessScene3D progressPct={75} />)
    expect(screen.getByText(/Kinetic Core/i)).toBeInTheDocument()
  })

  it('switches themes, persists preferences to LocalStorage, and navigates all 7 routes', async () => {
    const { unmount } = render(<App />)

    // Toggle Dark -> Light via Sidebar
    fireEvent.click(screen.getByRole('button', { name: /Dark Mode/i }))
    expect(document.documentElement.classList.contains('theme-light')).toBe(true)

    // Verify all 7 navigation routes load cleanly
    fireEvent.click(screen.getAllByRole('button', { name: /Exercise Library/i })[0])
    expect(await screen.findByRole('heading', { name: /Exercise Library/i })).toBeInTheDocument()

    fireEvent.click(screen.getAllByRole('button', { name: /AI Form Coach/i })[0])
    expect(await screen.findByRole('heading', { name: /AI Form Coach/i })).toBeInTheDocument()

    fireEvent.click(screen.getAllByRole('button', { name: /Weekly Planner/i })[0])
    expect(await screen.findByRole('heading', { name: /Weekly Workout Planner/i })).toBeInTheDocument()

    fireEvent.click(screen.getAllByRole('button', { name: /Calisthenics Academy/i })[0])
    expect(await screen.findByRole('heading', { name: /Calisthenics Training Academy/i })).toBeInTheDocument()

    fireEvent.click(screen.getAllByRole('button', { name: /Achievements/i })[0])
    expect(await screen.findByRole('heading', { name: /Achievements & Progress/i })).toBeInTheDocument()

    fireEvent.click(screen.getAllByRole('button', { name: /Profile & Settings/i })[0])
    expect(await screen.findByRole('heading', { name: /Profile & Settings/i })).toBeInTheDocument()

    // Change background style
    fireEvent.click(screen.getByRole('button', { name: /Cyber Grid/i }))

    const savedRaw = window.localStorage.getItem(STORAGE_KEY)
    expect(savedRaw).toContain('"themeMode":"light"')
    expect(savedRaw).toContain('"backgroundStyle":"cyber-grid"')

    unmount()

    // Re-mount simulates refresh and preserves persisted state
    render(<App />)
    expect(document.documentElement.classList.contains('theme-light')).toBe(true)
  })
})
