import '@testing-library/jest-dom/vitest'
import { act, fireEvent, render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import App from '../App'
import type { GpsPoint } from '../types/run'
import {
  applyPrivacyMask,
  computeElevationGain,
  computeKmSplits,
  detectPersonalRecords,
  filterGpsPoint,
  haversineDistanceKm,
} from '../utils/gpsTracking'

function buildStraightRunPoints(count: number, stepMeters = 65): GpsPoint[] {
  // ~1 deg lat = 111.32 km => 0.000584 deg ~ 65 m
  const dLat = stepMeters / 111320
  const baseTime = 1766560000000
  return Array.from({ length: count }, (_, i) => ({
    lat: 28.6139 + i * dLat,
    lng: 77.209,
    timestamp: baseTime + i * 20000, // ~3.25 m/s (~5:08 /km pace)
    accuracy: 8,
    altitude: 215 + (i % 3 === 0 ? 3 : 1),
    altitudeAccuracy: 6,
  }))
}

describe('FitForm Run — GPS Filtering, Splits, PRs & Privacy Masking', () => {
  it('filters duplicate, low-accuracy, drift, and teleportation GPS jumps', () => {
    const p0: GpsPoint = {
      lat: 28.6139,
      lng: 77.209,
      timestamp: 1000,
      accuracy: 8,
    }
    expect(filterGpsPoint(null, p0).accepted).toBe(true)

    // Poor accuracy (> 45m)
    expect(
      filterGpsPoint(p0, { ...p0, timestamp: 5000, accuracy: 80 }).reason
    ).toBe('poor_accuracy')

    // Duplicate timestamp
    expect(
      filterGpsPoint(p0, { ...p0, lat: 28.6145, timestamp: 1000 }).reason
    ).toBe('duplicate')

    // Stationary drift (< 2.5m)
    expect(
      filterGpsPoint(p0, { ...p0, lat: 28.613905, timestamp: 4000 }).reason
    ).toBe('stationary_drift')

    // Unrealistic speed jump (> 12 m/s)
    expect(
      filterGpsPoint(p0, { ...p0, lat: 28.625, timestamp: 5000 }).reason
    ).toBe('speed_jump')

    // Valid running stride (~50m in 15s = 3.33 m/s)
    const valid = filterGpsPoint(p0, {
      lat: 28.61435,
      lng: 77.209,
      timestamp: 16000,
      accuracy: 9,
    })
    expect(valid.accepted).toBe(true)
    expect(valid.deltaKm).toBeGreaterThan(0.04)
  })

  it('computes accurate splits, elevation reliability, PRs, and privacy masking', () => {
    const pts = buildStraightRunPoints(20, 65) // ~1.235 km
    const totalDist = pts.reduce(
      (acc, pt, idx) =>
        idx === 0 ? 0 : acc + haversineDistanceKm(pts[idx - 1], pt),
      0
    )
    expect(totalDist).toBeGreaterThan(1.1)

    const splits = computeKmSplits(pts)
    expect(splits.length).toBeGreaterThanOrEqual(1)
    expect(splits[0].kmIndex).toBe(1)

    const elev = computeElevationGain(pts)
    expect(elev.reliable).toBe(true)

    const noAltElev = computeElevationGain(
      pts.map((p) => ({ ...p, altitude: null }))
    )
    expect(noAltElev.reliable).toBe(false)

    // PR detection requires valid GPS points & distance
    const emptyPr = detectPersonalRecords(
      { distanceKm: 5, movingSeconds: 1500, points: [] },
      {
        fastest1kSec: null,
        fastest5kSec: null,
        fastest10kSec: null,
        longestDistanceKm: 0,
        longestDurationSec: 0,
      }
    )
    expect(emptyPr.earnedBadges).toHaveLength(0)

    const validPr = detectPersonalRecords(
      {
        distanceKm: totalDist,
        movingSeconds: 380,
        points: pts,
      },
      {
        fastest1kSec: null,
        fastest5kSec: null,
        fastest10kSec: null,
        longestDistanceKm: 0,
        longestDurationSec: 0,
      }
    )
    expect(validPr.earnedBadges).toContain('Fastest 1 KM PR')
    expect(validPr.earnedBadges).toContain('Longest Distance PR')

    // Privacy mask trims start/end zones
    const masked = applyPrivacyMask(pts, 150)
    expect(masked.length).toBeGreaterThan(0)
    expect(masked.length).toBeLessThan(pts.length)
  })
})

describe('FitForm Run — Live Tracker, Social Privacy, Community & App Integration', () => {
  beforeEach(() => {
    window.localStorage.clear()
  })

  it('handles GPS permission denial, records a real GPS run, updates Dashboard, and allows deletion', async () => {
    let watchCallback: PositionCallback | null = null
    let errorCallback: PositionErrorCallback | null = null

    const watchPositionMock = vi.fn(
      (success: PositionCallback, error?: PositionErrorCallback) => {
        watchCallback = success
        errorCallback = error ?? null
        return 1
      }
    )
    const clearWatchMock = vi.fn()

    Object.defineProperty(navigator, 'geolocation', {
      configurable: true,
      value: {
        watchPosition: watchPositionMock,
        clearWatch: clearWatchMock,
      },
    })

    render(<App />)

    // Open FitForm Run from Sidebar (allow time for lazy maplibre-gl + recharts module load)
    fireEvent.click(screen.getAllByRole('button', { name: /FitForm Run/i })[0])
    expect(
      await screen.findByRole(
        'heading',
        { name: /FitForm Run Dashboard/i },
        { timeout: 6000 }
      )
    ).toBeInTheDocument()

    // Check Feed shows honest Local Preview Mode (no fake global runners)
    fireEvent.click(screen.getAllByRole('button', { name: /^Feed$/i })[0])
    expect(await screen.findByText(/Local Preview Mode/i)).toBeInTheDocument()
    expect(
      screen.getByText(/Your activity feed is empty/i)
    ).toBeInTheDocument()

    // Switch to Record tab -> Permission is NOT requested until Start Run
    fireEvent.click(screen.getAllByRole('button', { name: /^Record$/i })[0])
    expect(watchPositionMock).not.toHaveBeenCalled()

    fireEvent.click(screen.getByRole('button', { name: /Start Run/i }))
    expect(watchPositionMock).toHaveBeenCalledTimes(1)

    // Simulate PERMISSION_DENIED error handling
    act(() => {
      errorCallback?.({
        code: 1,
        PERMISSION_DENIED: 1,
        POSITION_UNAVAILABLE: 2,
        TIMEOUT: 3,
        message: 'Denied',
      } as GeolocationPositionError)
    })
    expect(
      await screen.findByText(/Location Permission Denied/i)
    ).toBeInTheDocument()

    // Simulate real GPS coordinates arriving
    const pts = buildStraightRunPoints(18, 65)
    act(() => {
      for (const p of pts) {
        watchCallback?.({
          coords: {
            latitude: p.lat,
            longitude: p.lng,
            accuracy: p.accuracy,
            altitude: p.altitude ?? null,
            altitudeAccuracy: p.altitudeAccuracy ?? null,
            speed: 3.25,
            heading: 0,
          },
          timestamp: p.timestamp,
        } as GeolocationPosition)
      }
    })

    // Finish Run -> Transitions automatically to Activity Details
    fireEvent.click(screen.getByRole('button', { name: /Finish Run/i }))
    expect(
      await screen.findByText(/Kilometer-Wise Splits/i, {}, { timeout: 4000 })
    ).toBeInTheDocument()
    expect(screen.getByText(/KM 1/i)).toBeInTheDocument()

    // Navigate back to FitForm AI main Dashboard -> Run stats integrated!
    fireEvent.click(screen.getAllByRole('button', { name: /Dashboard/i })[0])
    expect(await screen.findByText(/Strength & Calisthenics/i)).toBeInTheDocument()
    expect(screen.getAllByText(/1\.10 km/i).length).toBeGreaterThanOrEqual(1)

    // Return to FitForm Run -> Delete activity & GPS data -> Dashboard resets to 0.00 km
    fireEvent.click(screen.getAllByRole('button', { name: /FitForm Run/i })[0])
    expect(
      await screen.findByRole('heading', { name: /FitForm Run Dashboard/i })
    ).toBeInTheDocument()
    const runCard = await screen.findByText(/Easy Run \(1\.10 km\)/i)
    fireEvent.click(runCard)
    const deleteBtn = await screen.findByRole('button', {
      name: /Delete GPS & Run/i,
    })
    fireEvent.click(deleteBtn)
    fireEvent.click(screen.getByRole('button', { name: /Confirm Delete/i }))
    expect(await screen.findByText(/No runs recorded yet\./i)).toBeInTheDocument()

    fireEvent.click(screen.getAllByRole('button', { name: /Dashboard/i })[0])
    expect(await screen.findByText(/0\.00 km/i)).toBeInTheDocument()
  })
})
