import type {
  GpsPoint,
  GpsSignalQuality,
  KmSplit,
  RunActivity,
  RunPersonalRecords,
} from '../types/run'

const EARTH_RADIUS_KM = 6371

export function haversineDistanceKm(
  a: { lat: number; lng: number },
  b: { lat: number; lng: number }
): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180
  const dLat = toRad(b.lat - a.lat)
  const dLng = toRad(b.lng - a.lng)
  const lat1 = toRad(a.lat)
  const lat2 = toRad(b.lat)

  const sinDLat = Math.sin(dLat / 2)
  const sinDLng = Math.sin(dLng / 2)
  const h =
    sinDLat * sinDLat + Math.cos(lat1) * Math.cos(lat2) * sinDLng * sinDLng
  return 2 * EARTH_RADIUS_KM * Math.asin(Math.min(1, Math.sqrt(h)))
}

export function classifyGpsSignal(accuracyMeters: number): GpsSignalQuality {
  if (!Number.isFinite(accuracyMeters) || accuracyMeters <= 0) return 'lost'
  if (accuracyMeters <= 10) return 'excellent'
  if (accuracyMeters <= 22) return 'good'
  if (accuracyMeters <= 40) return 'fair'
  return 'poor'
}

export interface GpsFilterResult {
  accepted: boolean
  reason?: 'invalid' | 'duplicate' | 'poor_accuracy' | 'stationary_drift' | 'speed_jump'
  deltaKm: number
  speedKmh: number
}

/**
 * Filters GPS noise, duplicate points, poor accuracy readings, and unrealistic location jumps.
 */
export function filterGpsPoint(
  prevPoint: GpsPoint | null,
  candidate: GpsPoint
): GpsFilterResult {
  if (
    !Number.isFinite(candidate.lat) ||
    !Number.isFinite(candidate.lng) ||
    Math.abs(candidate.lat) > 90 ||
    Math.abs(candidate.lng) > 180
  ) {
    return { accepted: false, reason: 'invalid', deltaKm: 0, speedKmh: 0 }
  }

  if (candidate.accuracy > 45) {
    return {
      accepted: false,
      reason: 'poor_accuracy',
      deltaKm: 0,
      speedKmh: 0,
    }
  }

  if (!prevPoint) {
    return { accepted: true, deltaKm: 0, speedKmh: 0 }
  }

  const dtSec = (candidate.timestamp - prevPoint.timestamp) / 1000
  if (dtSec <= 0) {
    return { accepted: false, reason: 'duplicate', deltaKm: 0, speedKmh: 0 }
  }

  const deltaKm = haversineDistanceKm(prevPoint, candidate)
  const deltaMeters = deltaKm * 1000

  // Reject tiny stationary GPS drift (< 2.5m)
  if (deltaMeters < 2.5) {
    return {
      accepted: false,
      reason: 'stationary_drift',
      deltaKm: 0,
      speedKmh: 0,
    }
  }

  const speedMps = deltaMeters / dtSec
  const speedKmh = speedMps * 3.6

  // Reject unrealistic human teleportation spikes (> 12 m/s = 43.2 km/h)
  if (speedMps > 12) {
    return { accepted: false, reason: 'speed_jump', deltaKm: 0, speedKmh }
  }

  return { accepted: true, deltaKm, speedKmh }
}

/**
 * Computes net elevation gain using hysteresis filtering only when altitude data is reliable.
 */
export function computeElevationGain(points: GpsPoint[]): {
  gainMeters: number
  reliable: boolean
} {
  const validAlts = points.filter(
    (p) =>
      typeof p.altitude === 'number' &&
      Number.isFinite(p.altitude) &&
      (p.altitudeAccuracy == null || p.altitudeAccuracy <= 25) &&
      p.accuracy <= 25
  )

  if (validAlts.length < 4) {
    return { gainMeters: 0, reliable: false }
  }

  let gain = 0
  let anchorAlt = validAlts[0].altitude as number
  const hysteresis = 2.5

  for (let i = 1; i < validAlts.length; i++) {
    const alt = validAlts[i].altitude as number
    const diff = alt - anchorAlt
    if (diff >= hysteresis) {
      gain += diff
      anchorAlt = alt
    } else if (diff <= -hysteresis) {
      anchorAlt = alt
    }
  }

  return { gainMeters: Math.round(gain), reliable: true }
}

export function computePaceAndSpeed(
  distanceKm: number,
  movingSeconds: number
): { avgPaceMinPerKm: number; avgSpeedKmh: number } {
  if (distanceKm <= 0.01 || movingSeconds <= 0) {
    return { avgPaceMinPerKm: 0, avgSpeedKmh: 0 }
  }
  const minutes = movingSeconds / 60
  const hours = movingSeconds / 3600
  const avgPaceMinPerKm = Number((minutes / distanceKm).toFixed(2))
  const avgSpeedKmh = Number((distanceKm / hours).toFixed(2))
  return { avgPaceMinPerKm, avgSpeedKmh }
}

export function estimateRunCalories(
  distanceKm: number,
  weightKg: number = 70
): number {
  if (distanceKm <= 0) return 0
  // Standard running energy cost ~ 1.036 kcal * kg * km
  return Math.max(1, Math.round(distanceKm * weightKg * 1.036))
}

export function formatPace(paceMinPerKm: number): string {
  if (!Number.isFinite(paceMinPerKm) || paceMinPerKm <= 0 || paceMinPerKm > 30) {
    return '--:--'
  }
  const wholeMins = Math.floor(paceMinPerKm)
  const secs = Math.round((paceMinPerKm - wholeMins) * 60)
  if (secs === 60) {
    return `${wholeMins + 1}:00`
  }
  return `${wholeMins}:${String(secs).padStart(2, '0')}`
}

export function formatDurationClock(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds))
  const hrs = Math.floor(safe / 3600)
  const mins = Math.floor((safe % 3600) / 60)
  const secs = safe % 60
  if (hrs > 0) {
    return `${hrs}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`
  }
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`
}

export function computeKmSplits(points: GpsPoint[]): KmSplit[] {
  if (points.length < 2) return []
  const splits: KmSplit[] = []

  let kmTarget = 1
  let cumulativeKm = 0
  let splitStartTime = points[0].timestamp
  let splitStartDistKm = 0
  let splitStartAlt = points[0].altitude ?? null

  for (let i = 1; i < points.length; i++) {
    const prev = points[i - 1]
    const curr = points[i]
    const segKm = haversineDistanceKm(prev, curr)
    cumulativeKm += segKm

    while (cumulativeKm >= kmTarget) {
      const durationSec = Math.max(
        1,
        Math.round((curr.timestamp - splitStartTime) / 1000)
      )
      const splitDistKm = Math.max(0.01, cumulativeKm - splitStartDistKm)
      const pace = Number((durationSec / 60 / splitDistKm).toFixed(2))
      const currAlt = curr.altitude ?? null
      const elevDelta =
        splitStartAlt != null && currAlt != null
          ? Math.round(currAlt - splitStartAlt)
          : 0

      splits.push({
        kmIndex: kmTarget,
        distanceMeters: Math.round(splitDistKm * 1000),
        durationSeconds: durationSec,
        paceMinPerKm: pace,
        elevationDeltaMeters: elevDelta,
      })

      kmTarget += 1
      splitStartTime = curr.timestamp
      splitStartDistKm = cumulativeKm
      splitStartAlt = currAlt
    }
  }

  // Final partial split if >= 100m
  const remainingKm = cumulativeKm - splitStartDistKm
  if (remainingKm >= 0.1) {
    const last = points[points.length - 1]
    const durationSec = Math.max(
      1,
      Math.round((last.timestamp - splitStartTime) / 1000)
    )
    const pace = Number((durationSec / 60 / remainingKm).toFixed(2))
    const lastAlt = last.altitude ?? null
    const elevDelta =
      splitStartAlt != null && lastAlt != null
        ? Math.round(lastAlt - splitStartAlt)
        : 0

    splits.push({
      kmIndex: splits.length + 1,
      distanceMeters: Math.round(remainingKm * 1000),
      durationSeconds: durationSec,
      paceMinPerKm: pace,
      elevationDeltaMeters: elevDelta,
    })
  }

  return splits
}

function findFastestSegmentSeconds(
  points: GpsPoint[],
  targetKm: number
): number | null {
  if (points.length < 2) return null

  const cumDist: number[] = [0]
  for (let i = 1; i < points.length; i++) {
    cumDist.push(cumDist[i - 1] + haversineDistanceKm(points[i - 1], points[i]))
  }

  const totalDist = cumDist[cumDist.length - 1]
  if (totalDist < targetKm) return null

  let bestSec: number | null = null
  let left = 0
  for (let right = 1; right < points.length; right++) {
    while (
      left < right - 1 &&
      cumDist[right] - cumDist[left + 1] >= targetKm
    ) {
      left += 1
    }
    const segDist = cumDist[right] - cumDist[left]
    if (segDist >= targetKm) {
      const segSec = (points[right].timestamp - points[left].timestamp) / 1000
      if (segSec > 0) {
        // Normalize proportionally if segment slightly exceeded targetKm
        const normalizedSec = Math.round((segSec / segDist) * targetKm)
        if (bestSec === null || normalizedSec < bestSec) {
          bestSec = normalizedSec
        }
      }
    }
  }
  return bestSec
}

/**
 * Evaluates personal records ONLY when backed by valid recorded GPS coordinates and distance.
 */
export function detectPersonalRecords(
  activity: Pick<
    RunActivity,
    'distanceKm' | 'movingSeconds' | 'points'
  >,
  currentPrs: RunPersonalRecords
): { updatedPrs: RunPersonalRecords; earnedBadges: string[] } {
  const nextPrs = { ...currentPrs }
  const earnedBadges: string[] = []

  if (activity.points.length < 2 || activity.movingSeconds <= 10 || activity.distanceKm <= 0) {
    return { updatedPrs: nextPrs, earnedBadges }
  }

  const best1k = findFastestSegmentSeconds(activity.points, 1)
  if (best1k !== null && (nextPrs.fastest1kSec === null || best1k < nextPrs.fastest1kSec)) {
    nextPrs.fastest1kSec = best1k
    earnedBadges.push('Fastest 1 KM PR')
  }

  const best5k = findFastestSegmentSeconds(activity.points, 5)
  if (best5k !== null && (nextPrs.fastest5kSec === null || best5k < nextPrs.fastest5kSec)) {
    nextPrs.fastest5kSec = best5k
    earnedBadges.push('Fastest 5 KM PR')
  }

  const best10k = findFastestSegmentSeconds(activity.points, 10)
  if (best10k !== null && (nextPrs.fastest10kSec === null || best10k < nextPrs.fastest10kSec)) {
    nextPrs.fastest10kSec = best10k
    earnedBadges.push('Fastest 10 KM PR')
  }

  if (activity.distanceKm > nextPrs.longestDistanceKm) {
    nextPrs.longestDistanceKm = Number(activity.distanceKm.toFixed(2))
    earnedBadges.push('Longest Distance PR')
  }

  if (activity.movingSeconds > nextPrs.longestDurationSec) {
    nextPrs.longestDurationSec = activity.movingSeconds
    earnedBadges.push('Longest Run Duration PR')
  }

  return { updatedPrs: nextPrs, earnedBadges }
}

/**
 * Masks the start and end zones (default 150m each) so precise home locations are never exposed.
 */
export function applyPrivacyMask<T extends { lat: number; lng: number }>(
  points: T[],
  trimMeters: number = 150
): T[] {
  if (points.length < 4) return []
  const trimKm = trimMeters / 1000

  let totalKm = 0
  for (let i = 1; i < points.length; i++) {
    totalKm += haversineDistanceKm(points[i - 1], points[i])
  }
  if (totalKm <= trimKm * 2.4) {
    return []
  }

  let accStart = 0
  let startIdx = 0
  for (let i = 1; i < points.length; i++) {
    accStart += haversineDistanceKm(points[i - 1], points[i])
    if (accStart >= trimKm) {
      startIdx = i
      break
    }
  }

  let accEnd = 0
  let endIdx = points.length - 1
  for (let i = points.length - 1; i > 0; i--) {
    accEnd += haversineDistanceKm(points[i], points[i - 1])
    if (accEnd >= trimKm) {
      endIdx = i - 1
      break
    }
  }

  if (startIdx >= endIdx) return []
  return points.slice(startIdx, endIdx + 1)
}

export interface GpsTrackingError {
  code: 'PERMISSION_DENIED' | 'POSITION_UNAVAILABLE' | 'TIMEOUT' | 'UNSUPPORTED'
  message: string
}

export interface GpsTrackingAdapter {
  mode: 'browser-foreground' | 'native-background'
  start: (
    onPoint: (pt: GpsPoint) => void,
    onError: (err: GpsTrackingError) => void
  ) => void
  stop: () => void
}

/**
 * Browser Geolocation tracking adapter (foreground web).
 * Designed behind GpsTrackingAdapter so Capacitor / native Android background GPS services can drop in cleanly.
 */
export function createBrowserGeolocationAdapter(): GpsTrackingAdapter {
  let watchId: number | null = null

  return {
    mode: 'browser-foreground',
    start(onPoint, onError) {
      if (typeof navigator === 'undefined' || !navigator.geolocation) {
        onError({
          code: 'UNSUPPORTED',
          message: 'Geolocation is not supported in this browser.',
        })
        return
      }

      watchId = navigator.geolocation.watchPosition(
        (pos) => {
          onPoint({
            lat: pos.coords.latitude,
            lng: pos.coords.longitude,
            timestamp: pos.timestamp || Date.now(),
            accuracy: pos.coords.accuracy,
            altitude: pos.coords.altitude,
            altitudeAccuracy: pos.coords.altitudeAccuracy,
            speed: pos.coords.speed,
          })
        },
        (err) => {
          if (err.code === err.PERMISSION_DENIED) {
            onError({
              code: 'PERMISSION_DENIED',
              message:
                'Location permission was denied. Enable GPS access in browser settings to record live runs.',
            })
          } else if (err.code === err.POSITION_UNAVAILABLE) {
            onError({
              code: 'POSITION_UNAVAILABLE',
              message:
                'GPS signal lost or unavailable. Move to an open area with clear sky.',
            })
          } else {
            onError({
              code: 'TIMEOUT',
              message:
                'GPS fix timed out while acquiring coordinates. Retrying signal lock...',
            })
          }
        },
        {
          enableHighAccuracy: true,
          maximumAge: 1000,
          timeout: 12000,
        }
      )
    },
    stop() {
      if (
        watchId !== null &&
        typeof navigator !== 'undefined' &&
        navigator.geolocation
      ) {
        navigator.geolocation.clearWatch(watchId)
        watchId = null
      }
    },
  }
}
