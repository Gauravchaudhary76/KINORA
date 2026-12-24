import { useEffect, useMemo, useState } from 'react'
import {
  getPoseSpec,
  type Point,
  type PoseKeyframe,
  type SceneProp,
} from '../../data/exercisePoses'
import type { DemoMotion } from '../../types/fitness'

interface ExerciseVisualProps {
  exerciseId?: string
  motionType: DemoMotion
  compact?: boolean
  label?: string
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t
}

function lerpPoint(a: Point, b: Point, t: number): Point {
  return { x: lerp(a.x, b.x, t), y: lerp(a.y, b.y, t) }
}

function interpolatePose(
  k1: PoseKeyframe,
  k2: PoseKeyframe,
  t: number
): PoseKeyframe {
  return {
    head: lerpPoint(k1.head, k2.head, t),
    shoulder: lerpPoint(k1.shoulder, k2.shoulder, t),
    elbow: lerpPoint(k1.elbow, k2.elbow, t),
    wrist: lerpPoint(k1.wrist, k2.wrist, t),
    hip: lerpPoint(k1.hip, k2.hip, t),
    knee: lerpPoint(k1.knee, k2.knee, t),
    ankle: lerpPoint(k1.ankle, k2.ankle, t),
    elbow2: k1.elbow2 && k2.elbow2 ? lerpPoint(k1.elbow2, k2.elbow2, t) : undefined,
    wrist2: k1.wrist2 && k2.wrist2 ? lerpPoint(k1.wrist2, k2.wrist2, t) : undefined,
    knee2: k1.knee2 && k2.knee2 ? lerpPoint(k1.knee2, k2.knee2, t) : undefined,
    ankle2: k1.ankle2 && k2.ankle2 ? lerpPoint(k1.ankle2, k2.ankle2, t) : undefined,
  }
}

function renderSceneProp(prop: SceneProp, pose: PoseKeyframe) {
  switch (prop) {
    case 'wall':
      return (
        <g>
          <line x1="20" y1="133" x2="200" y2="133" stroke="rgba(255,255,255,0.16)" strokeWidth="2" />
          <line x1="170" y1="12" x2="170" y2="133" stroke="rgba(163,230,53,0.45)" strokeWidth="4" strokeLinecap="round" />
        </g>
      )
    case 'doorframe':
      return (
        <g>
          <line x1="20" y1="133" x2="200" y2="133" stroke="rgba(255,255,255,0.16)" strokeWidth="2" />
          <line x1="150" y1="14" x2="150" y2="133" stroke="rgba(163,230,53,0.55)" strokeWidth="5" strokeLinecap="round" />
        </g>
      )
    case 'incline-bench':
      return (
        <g>
          <line x1="20" y1="133" x2="200" y2="133" stroke="rgba(255,255,255,0.16)" strokeWidth="2" />
          <rect x="142" y="92" width="40" height="41" rx="4" fill="rgba(255,255,255,0.08)" stroke="rgba(163,230,53,0.45)" strokeWidth="2" />
        </g>
      )
    case 'chair-back':
      return (
        <g>
          <line x1="20" y1="133" x2="200" y2="133" stroke="rgba(255,255,255,0.16)" strokeWidth="2" />
          <rect x="34" y="92" width="52" height="41" rx="4" fill="rgba(255,255,255,0.08)" stroke="rgba(163,230,53,0.45)" strokeWidth="2" />
        </g>
      )
    case 'chair-front':
      return (
        <g>
          <line x1="20" y1="133" x2="200" y2="133" stroke="rgba(255,255,255,0.16)" strokeWidth="2" />
          <rect x="134" y="92" width="48" height="41" rx="4" fill="rgba(255,255,255,0.08)" stroke="rgba(163,230,53,0.45)" strokeWidth="2" />
        </g>
      )
    case 'bar':
      return (
        <g>
          <line x1="20" y1="133" x2="200" y2="133" stroke="rgba(255,255,255,0.14)" strokeWidth="1.5" strokeDasharray="4 4" />
          <line x1="56" y1="22" x2="164" y2="22" stroke="#a3e635" strokeWidth="4.5" strokeLinecap="round" />
        </g>
      )
    case 'low-bar':
      return (
        <g>
          <line x1="20" y1="133" x2="200" y2="133" stroke="rgba(255,255,255,0.16)" strokeWidth="2" />
          <line x1="92" y1="54" x2="164" y2="54" stroke="#a3e635" strokeWidth="4" strokeLinecap="round" />
          <line x1="158" y1="54" x2="158" y2="133" stroke="rgba(255,255,255,0.22)" strokeWidth="2.5" />
        </g>
      )
    case 'parallel-bars':
      return (
        <g>
          <line x1="20" y1="133" x2="200" y2="133" stroke="rgba(255,255,255,0.16)" strokeWidth="2" />
          <line x1="84" y1="74" x2="136" y2="74" stroke="#a3e635" strokeWidth="4" strokeLinecap="round" />
          <line x1="90" y1="74" x2="90" y2="133" stroke="rgba(255,255,255,0.22)" strokeWidth="2.5" />
          <line x1="130" y1="74" x2="130" y2="133" stroke="rgba(255,255,255,0.22)" strokeWidth="2.5" />
        </g>
      )
    case 'step':
      return (
        <g>
          <line x1="20" y1="133" x2="200" y2="133" stroke="rgba(255,255,255,0.16)" strokeWidth="2" />
          <rect x="104" y="118" width="46" height="15" rx="3" fill="rgba(255,255,255,0.1)" stroke="rgba(163,230,53,0.45)" strokeWidth="2" />
        </g>
      )
    case 'backpack':
      return (
        <g>
          <line x1="20" y1="133" x2="200" y2="133" stroke="rgba(255,255,255,0.16)" strokeWidth="2" />
          <rect
            x={pose.wrist.x - 6}
            y={pose.wrist.y + 3}
            width="16"
            height="20"
            rx="4"
            fill="rgba(163,230,53,0.28)"
            stroke="#a3e635"
            strokeWidth="2"
          />
        </g>
      )
    case 'towel-curl':
      return (
        <g>
          <line x1="20" y1="133" x2="200" y2="133" stroke="rgba(255,255,255,0.16)" strokeWidth="2" />
          <line
            x1={pose.wrist.x}
            y1={pose.wrist.y}
            x2={pose.knee.x}
            y2={pose.knee.y}
            stroke="#22d3ee"
            strokeWidth="2.5"
            strokeDasharray="3 2"
          />
        </g>
      )
    case 'floor':
    default:
      return (
        <line x1="20" y1="133" x2="200" y2="133" stroke="rgba(255,255,255,0.18)" strokeWidth="2" />
      )
  }
}

/**
 * Articulated biomechanical SVG demonstration powered by keyframe interpolation.
 * Renders anatomically faithful start-to-end form for each specific exercise.
 */
export function ExerciseVisual({
  exerciseId,
  motionType,
  compact = false,
  label,
}: ExerciseVisualProps) {
  const spec = useMemo(
    () => getPoseSpec(exerciseId, motionType),
    [exerciseId, motionType]
  )
  const [phase, setPhase] = useState(0)

  useEffect(() => {
    let rafId = 0
    const start = performance.now()
    const duration = spec.durationMs ?? 2200

    const tick = (now: number) => {
      const elapsed = (now - start) % duration
      // Smooth sine ping-pong 0 -> 1 -> 0
      const t = (1 - Math.cos((elapsed / duration) * Math.PI * 2)) / 2
      setPhase(t)
      rafId = requestAnimationFrame(tick)
    }

    rafId = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(rafId)
  }, [spec.durationMs])

  const pose = interpolatePose(
    spec.keyframes[0],
    spec.keyframes[1] ?? spec.keyframes[0],
    phase
  )

  const armColor = spec.activeLimbs.includes('arms') ? '#a3e635' : '#cbd5e1'
  const legColor = spec.activeLimbs.includes('legs') ? '#a3e635' : '#cbd5e1'
  const torsoColor =
    spec.activeLimbs.includes('torso') || spec.activeLimbs.includes('core')
      ? '#a3e635'
      : '#f3f4f6'

  const height = compact ? 136 : 210

  return (
    <div
      className="relative w-full rounded-xl bg-black/35 border border-white/10 overflow-hidden flex items-center justify-center"
      style={{ height }}
    >
      <div
        className="absolute inset-0 opacity-25 pointer-events-none"
        style={{
          backgroundImage:
            'radial-gradient(circle at 50% 45%, rgba(163, 230, 53, 0.24), transparent 65%)',
        }}
      />
      <svg
        viewBox="0 0 220 150"
        className="w-full h-full max-w-[260px]"
        aria-label={label ? `${label} movement animation` : 'Exercise animation'}
      >
        {renderSceneProp(spec.prop, pose)}

        {/* Far-side leg if asymmetric */}
        {pose.knee2 && pose.ankle2 && (
          <polyline
            points={`${pose.hip.x},${pose.hip.y} ${pose.knee2.x},${pose.knee2.y} ${pose.ankle2.x},${pose.ankle2.y}`}
            fill="none"
            stroke="rgba(203,213,225,0.5)"
            strokeWidth="4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        )}

        {/* Far-side arm if asymmetric */}
        {pose.elbow2 && pose.wrist2 && (
          <polyline
            points={`${pose.shoulder.x},${pose.shoulder.y} ${pose.elbow2.x},${pose.elbow2.y} ${pose.wrist2.x},${pose.wrist2.y}`}
            fill="none"
            stroke="rgba(203,213,225,0.5)"
            strokeWidth="3.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        )}

        {/* Primary leg */}
        <polyline
          points={`${pose.hip.x},${pose.hip.y} ${pose.knee.x},${pose.knee.y} ${pose.ankle.x},${pose.ankle.y}`}
          fill="none"
          stroke={legColor}
          strokeWidth="4.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {/* Torso */}
        <line
          x1={pose.shoulder.x}
          y1={pose.shoulder.y}
          x2={pose.hip.x}
          y2={pose.hip.y}
          stroke={torsoColor}
          strokeWidth="5"
          strokeLinecap="round"
        />

        {/* Primary arm */}
        <polyline
          points={`${pose.shoulder.x},${pose.shoulder.y} ${pose.elbow.x},${pose.elbow.y} ${pose.wrist.x},${pose.wrist.y}`}
          fill="none"
          stroke={armColor}
          strokeWidth="4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {/* Head */}
        <circle
          cx={pose.head.x}
          cy={pose.head.y}
          r="8.5"
          fill="#090b0f"
          stroke="#a3e635"
          strokeWidth="2.8"
        />

        {/* Key joint nodes */}
        {[pose.shoulder, pose.elbow, pose.hip, pose.knee].map((pt, i) => (
          <circle
            key={i}
            cx={pt.x}
            cy={pt.y}
            r="2.6"
            fill="#090b0f"
            stroke="#a3e635"
            strokeWidth="1.6"
          />
        ))}
      </svg>

      <span className="absolute bottom-2 right-2.5 text-[10px] font-semibold uppercase tracking-widest text-lime-400/80 bg-black/55 px-2 py-0.5 rounded-full border border-lime-400/20">
        Kinetic Demo
      </span>
    </div>
  )
}
