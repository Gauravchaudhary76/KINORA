export interface PoseLandmark {
  x: number
  y: number
  z?: number
  visibility?: number
}

export type CoachExerciseType = 'Squats' | 'Push-ups' | 'Lunges' | 'Plank'

export type RepPhase = 'up' | 'down' | 'hold'

export interface PoseAnalysisResult {
  primaryAngle: number
  secondaryAngle: number
  formScore: number
  qualityLabel: 'Excellent' | 'Good' | 'Adjust Form'
  feedback: string[]
  nextPhase: RepPhase
  repIncrement: number
  hasIssue: boolean
}

export const POSE_CONNECTIONS: [number, number][] = [
  [11, 12], // shoulders
  [11, 13],
  [13, 15], // left arm
  [12, 14],
  [14, 16], // right arm
  [11, 23],
  [12, 24], // torso
  [23, 24], // hips
  [23, 25],
  [25, 27], // left leg
  [24, 26],
  [26, 28], // right leg
]

export const POSE_INDICES = {
  NOSE: 0,
  LEFT_SHOULDER: 11,
  RIGHT_SHOULDER: 12,
  LEFT_ELBOW: 13,
  RIGHT_ELBOW: 14,
  LEFT_WRIST: 15,
  RIGHT_WRIST: 16,
  LEFT_HIP: 23,
  RIGHT_HIP: 24,
  LEFT_KNEE: 25,
  RIGHT_KNEE: 26,
  LEFT_ANKLE: 27,
  RIGHT_ANKLE: 28,
} as const

export function calculateAngle(
  a: PoseLandmark,
  b: PoseLandmark,
  c: PoseLandmark
): number {
  const abx = a.x - b.x
  const aby = a.y - b.y
  const cbx = c.x - b.x
  const cby = c.y - b.y

  const magAB = Math.hypot(abx, aby)
  const magCB = Math.hypot(cbx, cby)
  if (magAB < 1e-5 || magCB < 1e-5) return 180

  const cosTheta = Math.max(
    -1,
    Math.min(1, (abx * cbx + aby * cby) / (magAB * magCB))
  )
  return Math.round((Math.acos(cosTheta) * 180) / Math.PI)
}

function pickBestSide(landmarks: PoseLandmark[]) {
  const leftVis =
    (landmarks[POSE_INDICES.LEFT_SHOULDER]?.visibility ?? 0.5) +
    (landmarks[POSE_INDICES.LEFT_HIP]?.visibility ?? 0.5) +
    (landmarks[POSE_INDICES.LEFT_KNEE]?.visibility ?? 0.5)
  const rightVis =
    (landmarks[POSE_INDICES.RIGHT_SHOULDER]?.visibility ?? 0.5) +
    (landmarks[POSE_INDICES.RIGHT_HIP]?.visibility ?? 0.5) +
    (landmarks[POSE_INDICES.RIGHT_KNEE]?.visibility ?? 0.5)
  return leftVis >= rightVis ? 'left' : 'right'
}

function avgPoint(a: PoseLandmark, b: PoseLandmark): PoseLandmark {
  return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }
}

export function analyzePoseFrame(
  exercise: CoachExerciseType,
  landmarks: PoseLandmark[],
  currentPhase: RepPhase
): PoseAnalysisResult {
  if (!landmarks || landmarks.length < 29) {
    return {
      primaryAngle: 180,
      secondaryAngle: 180,
      formScore: 0,
      qualityLabel: 'Adjust Form',
      feedback: ['Step fully into frame so shoulders, hips, and knees are visible.'],
      nextPhase: currentPhase,
      repIncrement: 0,
      hasIssue: true,
    }
  }

  const lShoulder = landmarks[POSE_INDICES.LEFT_SHOULDER]
  const rShoulder = landmarks[POSE_INDICES.RIGHT_SHOULDER]
  const lElbow = landmarks[POSE_INDICES.LEFT_ELBOW]
  const rElbow = landmarks[POSE_INDICES.RIGHT_ELBOW]
  const lWrist = landmarks[POSE_INDICES.LEFT_WRIST]
  const rWrist = landmarks[POSE_INDICES.RIGHT_WRIST]
  const lHip = landmarks[POSE_INDICES.LEFT_HIP]
  const rHip = landmarks[POSE_INDICES.RIGHT_HIP]
  const lKnee = landmarks[POSE_INDICES.LEFT_KNEE]
  const rKnee = landmarks[POSE_INDICES.RIGHT_KNEE]
  const lAnkle = landmarks[POSE_INDICES.LEFT_ANKLE]
  const rAnkle = landmarks[POSE_INDICES.RIGHT_ANKLE]

  const midShoulder = avgPoint(lShoulder, rShoulder)
  const midHip = avgPoint(lHip, rHip)
  const midKnee = avgPoint(lKnee, rKnee)
  const side = pickBestSide(landmarks)

  const feedback: string[] = []
  let score = 96
  let nextPhase: RepPhase = currentPhase
  let repIncrement = 0

  if (exercise === 'Squats') {
    const leftKneeAngle = calculateAngle(lHip, lKnee, lAnkle)
    const rightKneeAngle = calculateAngle(rHip, rKnee, rAnkle)
    const kneeAngle = Math.round((leftKneeAngle + rightKneeAngle) / 2)
    const hipTorsoAngle = calculateAngle(midShoulder, midHip, midKnee)

    // Knee valgus check (when facing camera)
    const ankleSpan = Math.abs(lAnkle.x - rAnkle.x)
    const kneeSpan = Math.abs(lKnee.x - rKnee.x)
    if (ankleSpan > 0.08 && kneeSpan < ankleSpan * 0.78 && kneeAngle < 145) {
      feedback.push('Your knees are moving inward.')
      score -= 22
    }

    // Back straightness / excessive forward fold check
    if (hipTorsoAngle < 62 && kneeAngle < 140) {
      feedback.push('Keep your back straight.')
      score -= 18
    }

    // Depth & rep state machine
    if (kneeAngle < 105) {
      nextPhase = 'down'
    } else if (kneeAngle <= 130 && currentPhase === 'up') {
      feedback.push('Go a little deeper.')
      score -= 10
    } else if (kneeAngle > 155 && currentPhase === 'down') {
      nextPhase = 'up'
      repIncrement = 1
    }

    if (feedback.length === 0) {
      feedback.push('Excellent form!')
    }

    return {
      primaryAngle: kneeAngle,
      secondaryAngle: hipTorsoAngle,
      formScore: Math.max(25, Math.min(100, score)),
      qualityLabel: score >= 85 ? 'Excellent' : score >= 68 ? 'Good' : 'Adjust Form',
      feedback,
      nextPhase,
      repIncrement,
      hasIssue: score < 85,
    }
  }

  if (exercise === 'Push-ups') {
    const elbowAngle =
      side === 'left'
        ? calculateAngle(lShoulder, lElbow, lWrist)
        : calculateAngle(rShoulder, rElbow, rWrist)
    const bodyLineAngle =
      side === 'left'
        ? calculateAngle(lShoulder, lHip, lAnkle)
        : calculateAngle(rShoulder, rHip, rAnkle)

    if (bodyLineAngle < 152) {
      feedback.push('Maintain your core stability.')
      feedback.push('Keep your back straight.')
      score -= 25
    }

    if (elbowAngle < 102) {
      nextPhase = 'down'
    } else if (elbowAngle <= 128 && currentPhase === 'up') {
      feedback.push('Go a little deeper.')
      score -= 10
    } else if (elbowAngle > 155 && currentPhase === 'down') {
      nextPhase = 'up'
      repIncrement = 1
    }

    if (feedback.length === 0) {
      feedback.push('Excellent form!')
    }

    return {
      primaryAngle: elbowAngle,
      secondaryAngle: bodyLineAngle,
      formScore: Math.max(25, Math.min(100, score)),
      qualityLabel: score >= 85 ? 'Excellent' : score >= 68 ? 'Good' : 'Adjust Form',
      feedback,
      nextPhase,
      repIncrement,
      hasIssue: score < 85,
    }
  }

  if (exercise === 'Lunges') {
    const leftKneeAngle = calculateAngle(lHip, lKnee, lAnkle)
    const rightKneeAngle = calculateAngle(rHip, rKnee, rAnkle)
    const activeKneeAngle = Math.min(leftKneeAngle, rightKneeAngle)
    const torsoAngle = calculateAngle(midShoulder, midHip, {
      x: midHip.x,
      y: midHip.y + 0.25,
    })

    if (torsoAngle < 145) {
      feedback.push('Keep your back straight.')
      score -= 18
    }

    if (activeKneeAngle < 105) {
      nextPhase = 'down'
    } else if (activeKneeAngle <= 130 && currentPhase === 'up') {
      feedback.push('Go a little deeper.')
      score -= 12
    } else if (activeKneeAngle > 155 && currentPhase === 'down') {
      nextPhase = 'up'
      repIncrement = 1
    }

    if (feedback.length === 0) {
      feedback.push('Excellent form!')
    }

    return {
      primaryAngle: activeKneeAngle,
      secondaryAngle: torsoAngle,
      formScore: Math.max(25, Math.min(100, score)),
      qualityLabel: score >= 85 ? 'Excellent' : score >= 68 ? 'Good' : 'Adjust Form',
      feedback,
      nextPhase,
      repIncrement,
      hasIssue: score < 85,
    }
  }

  // Plank
  const bodyLineAngle =
    side === 'left'
      ? calculateAngle(lShoulder, lHip, lAnkle)
      : calculateAngle(rShoulder, rHip, rAnkle)
  const shoulderWristAngle =
    side === 'left'
      ? calculateAngle(lElbow, lShoulder, lHip)
      : calculateAngle(rElbow, rShoulder, rHip)

  if (bodyLineAngle < 156) {
    feedback.push('Maintain your core stability.')
    feedback.push('Keep your back straight.')
    score -= 28
  } else if (bodyLineAngle < 166) {
    feedback.push('Maintain your core stability.')
    score -= 12
  } else {
    feedback.push('Excellent form!')
  }

  return {
    primaryAngle: bodyLineAngle,
    secondaryAngle: shoulderWristAngle,
    formScore: Math.max(25, Math.min(100, score)),
    qualityLabel: score >= 85 ? 'Excellent' : score >= 68 ? 'Good' : 'Adjust Form',
    feedback,
    nextPhase: 'hold',
    repIncrement: 0,
    hasIssue: score < 85,
  }
}

/**
 * Generates clean synthetic 33-point MediaPipe-compatible landmarks
 * for optional Demo Simulation mode when a device webcam is unavailable.
 */
export function generateSimulatedLandmarks(
  exercise: CoachExerciseType,
  timeSec: number
): PoseLandmark[] {
  const pts: PoseLandmark[] = Array.from({ length: 33 }, () => ({
    x: 0.5,
    y: 0.5,
    visibility: 0.99,
  }))

  const cycle = (Math.sin(timeSec * 2.2) + 1) / 2 // 0 (up) -> 1 (down)

  if (exercise === 'Squats' || exercise === 'Lunges') {
    const hipDrop = cycle * 0.22
    const kneeSpread = cycle * 0.09
    pts[0] = { x: 0.5, y: 0.16 + hipDrop * 0.9, visibility: 0.99 }
    pts[11] = { x: 0.43, y: 0.28 + hipDrop * 0.9, visibility: 0.99 }
    pts[12] = { x: 0.57, y: 0.28 + hipDrop * 0.9, visibility: 0.99 }
    pts[13] = { x: 0.39, y: 0.38 + hipDrop * 0.6, visibility: 0.99 }
    pts[14] = { x: 0.61, y: 0.38 + hipDrop * 0.6, visibility: 0.99 }
    pts[15] = { x: 0.42, y: 0.42 + hipDrop * 0.4, visibility: 0.99 }
    pts[16] = { x: 0.58, y: 0.42 + hipDrop * 0.4, visibility: 0.99 }
    pts[23] = { x: 0.44, y: 0.52 + hipDrop, visibility: 0.99 }
    pts[24] = { x: 0.56, y: 0.52 + hipDrop, visibility: 0.99 }
    pts[25] = { x: 0.42 - kneeSpread, y: 0.72 + hipDrop * 0.1, visibility: 0.99 }
    pts[26] = { x: 0.58 + kneeSpread, y: 0.72 + hipDrop * 0.1, visibility: 0.99 }
    pts[27] = { x: 0.43, y: 0.9, visibility: 0.99 }
    pts[28] = { x: 0.57, y: 0.9, visibility: 0.99 }
    return pts
  }

  // Push-ups or Plank horizontal silhouette
  const pushDrop = exercise === 'Push-ups' ? cycle * 0.14 : 0.02
  pts[0] = { x: 0.76, y: 0.48 + pushDrop, visibility: 0.99 }
  pts[11] = { x: 0.68, y: 0.52 + pushDrop, visibility: 0.99 }
  pts[12] = { x: 0.68, y: 0.54 + pushDrop, visibility: 0.99 }
  pts[13] = { x: 0.65 - pushDrop * 0.4, y: 0.66 + pushDrop * 0.4, visibility: 0.99 }
  pts[14] = { x: 0.65 - pushDrop * 0.4, y: 0.66 + pushDrop * 0.4, visibility: 0.99 }
  pts[15] = { x: 0.68, y: 0.8, visibility: 0.99 }
  pts[16] = { x: 0.68, y: 0.8, visibility: 0.99 }
  pts[23] = { x: 0.44, y: 0.6 + pushDrop * 0.55, visibility: 0.99 }
  pts[24] = { x: 0.44, y: 0.61 + pushDrop * 0.55, visibility: 0.99 }
  pts[25] = { x: 0.31, y: 0.69 + pushDrop * 0.25, visibility: 0.99 }
  pts[26] = { x: 0.31, y: 0.7 + pushDrop * 0.25, visibility: 0.99 }
  pts[27] = { x: 0.18, y: 0.79, visibility: 0.99 }
  pts[28] = { x: 0.18, y: 0.8, visibility: 0.99 }
  return pts
}
