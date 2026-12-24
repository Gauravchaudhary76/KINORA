import '@testing-library/jest-dom/vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { AiFormCoachView } from '../components/coach/AiFormCoachView'
import { AppProvider } from '../context/AppContext'
import {
  analyzePoseFrame,
  calculateAngle,
  generateSimulatedLandmarks,
  type PoseLandmark,
} from '../utils/poseAnalysis'

function makeBlankPose(): PoseLandmark[] {
  return Array.from({ length: 33 }, () => ({ x: 0.5, y: 0.5, visibility: 0.99 }))
}

describe('Phase 2 — Pose Angle Math & Exercise Form Analysis', () => {
  it('computes accurate joint angles in degrees', () => {
    const a = { x: 0, y: 1 }
    const b = { x: 0, y: 0 }
    const c = { x: 1, y: 0 }
    expect(calculateAngle(a, b, c)).toBe(90)
    expect(calculateAngle({ x: -1, y: 0 }, b, { x: 1, y: 0 })).toBe(180)
  })

  it('counts Squats reps cleanly across up -> down -> up transitions and flags knee valgus', () => {
    const standing = generateSimulatedLandmarks('Squats', 4.712) // sin ~ -1 -> cycle ~ 0 (up)
    const deepSquat = generateSimulatedLandmarks('Squats', 0.714) // sin ~ +1 -> cycle ~ 1 (down)

    const downCheck = analyzePoseFrame('Squats', deepSquat, 'up')
    expect(downCheck.nextPhase).toBe('down')
    expect(downCheck.repIncrement).toBe(0)

    const repDone = analyzePoseFrame('Squats', standing, 'down')
    expect(repDone.nextPhase).toBe('up')
    expect(repDone.repIncrement).toBe(1)

    // Simulate inward knee collapse (knees much narrower than ankles)
    const valgusPose = makeBlankPose()
    valgusPose[11] = { x: 0.43, y: 0.42, visibility: 0.99 }
    valgusPose[12] = { x: 0.57, y: 0.42, visibility: 0.99 }
    valgusPose[23] = { x: 0.44, y: 0.65, visibility: 0.99 }
    valgusPose[24] = { x: 0.56, y: 0.65, visibility: 0.99 }
    valgusPose[25] = { x: 0.48, y: 0.76, visibility: 0.99 } // narrow knees
    valgusPose[26] = { x: 0.52, y: 0.76, visibility: 0.99 }
    valgusPose[27] = { x: 0.38, y: 0.92, visibility: 0.99 } // wide ankles
    valgusPose[28] = { x: 0.62, y: 0.92, visibility: 0.99 }

    const valgusRes = analyzePoseFrame('Squats', valgusPose, 'up')
    expect(valgusRes.feedback).toContain('Your knees are moving inward.')
    expect(valgusRes.hasIssue).toBe(true)
  })

  it('analyzes Push-ups, Lunges, and Plank posture accurately', () => {
    // Push-ups sagging hip
    const sagPushup = makeBlankPose()
    sagPushup[11] = { x: 0.7, y: 0.5, visibility: 0.99 }
    sagPushup[13] = { x: 0.7, y: 0.68, visibility: 0.99 }
    sagPushup[15] = { x: 0.7, y: 0.85, visibility: 0.99 }
    sagPushup[23] = { x: 0.45, y: 0.82, visibility: 0.99 } // hips sagged low
    sagPushup[27] = { x: 0.2, y: 0.84, visibility: 0.99 }
    const pushRes = analyzePoseFrame('Push-ups', sagPushup, 'up')
    expect(pushRes.feedback).toContain('Maintain your core stability.')

    // Plank straight body alignment
    const straightPlank = makeBlankPose()
    straightPlank[11] = { x: 0.75, y: 0.6, visibility: 0.99 }
    straightPlank[13] = { x: 0.75, y: 0.78, visibility: 0.99 }
    straightPlank[23] = { x: 0.48, y: 0.68, visibility: 0.99 }
    straightPlank[27] = { x: 0.2, y: 0.76, visibility: 0.99 }
    const plankRes = analyzePoseFrame('Plank', straightPlank, 'hold')
    expect(plankRes.feedback).toContain('Excellent form!')
    expect(plankRes.formScore).toBeGreaterThanOrEqual(85)

    // Lunges depth transition (90-degree front knee)
    const lungeDown = makeBlankPose()
    lungeDown[11] = { x: 0.45, y: 0.3, visibility: 0.99 }
    lungeDown[12] = { x: 0.51, y: 0.3, visibility: 0.99 }
    lungeDown[23] = { x: 0.45, y: 0.62, visibility: 0.99 }
    lungeDown[24] = { x: 0.51, y: 0.62, visibility: 0.99 }
    lungeDown[25] = { x: 0.65, y: 0.62, visibility: 0.99 }
    lungeDown[27] = { x: 0.65, y: 0.88, visibility: 0.99 }
    lungeDown[26] = { x: 0.35, y: 0.76, visibility: 0.99 }
    lungeDown[28] = { x: 0.22, y: 0.88, visibility: 0.99 }
    const lungeRes = analyzePoseFrame('Lunges', lungeDown, 'up')
    expect(lungeRes.nextPhase).toBe('down')
  })
})

describe('Phase 2 — AI Form Coach UI & Camera Privacy', () => {
  beforeEach(() => {
    window.localStorage.clear()
  })

  it('handles denied camera permissions gracefully and supports Pose Demo Simulation', async () => {
    const getUserMediaMock = vi
      .fn()
      .mockRejectedValue(new DOMException('Permission denied', 'NotAllowedError'))
    Object.defineProperty(navigator, 'mediaDevices', {
      configurable: true,
      value: { getUserMedia: getUserMediaMock },
    })

    render(
      <AppProvider>
        <AiFormCoachView />
      </AppProvider>
    )

    // Permission is NOT requested on mount
    expect(getUserMediaMock).not.toHaveBeenCalled()

    // Clicking Start Camera requests permission and handles denial cleanly
    fireEvent.click(screen.getAllByRole('button', { name: /Start Camera/i })[0])
    expect(getUserMediaMock).toHaveBeenCalledTimes(1)
    expect(await screen.findByText(/Camera Permission Denied/i)).toBeInTheDocument()

    // Start Pose Simulation mode and log session
    fireEvent.click(screen.getByRole('button', { name: /Try Pose Simulation/i }))
    expect(await screen.findByText(/Pose Simulation Active/i)).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: /Save Session to Progress/i }))
    expect(await screen.findByText(/Session Logged!/i)).toBeInTheDocument()
  })
})
