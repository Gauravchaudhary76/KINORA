import { motion, useReducedMotion } from 'framer-motion'

interface ProgressRingProps {
  percentage: number
  size?: number
  strokeWidth?: number
  label?: string
  sublabel?: string
  accentColor?: string
}

export function ProgressRing({
  percentage,
  size = 128,
  strokeWidth = 10,
  label,
  sublabel,
  accentColor = 'var(--ff-accent)',
}: ProgressRingProps) {
  const prefersReduced = useReducedMotion()
  const clamped = Math.max(0, Math.min(100, percentage))
  const radius = (size - strokeWidth) / 2
  const circumference = 2 * Math.PI * radius
  const dashOffset = circumference - (clamped / 100) * circumference

  return (
    <div
      className="relative inline-flex items-center justify-center shrink-0"
      style={{ width: size, height: size }}
    >
      <svg width={size} height={size} className="-rotate-90">
        {/* Subtle outer guide track */}
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="transparent"
          stroke="currentColor"
          strokeWidth={strokeWidth}
          className="text-white/10"
        />
        <motion.circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="transparent"
          stroke={accentColor}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          initial={
            prefersReduced
              ? { strokeDashoffset: dashOffset }
              : { strokeDashoffset: circumference }
          }
          animate={{ strokeDashoffset: dashOffset }}
          transition={{ duration: prefersReduced ? 0 : 0.75, ease: 'easeOut' }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-1">
        <span className="kin-num text-xl sm:text-2xl font-extrabold tracking-tight leading-none">
          {label ?? `${clamped}%`}
        </span>
        {sublabel && (
          <span className="text-[10px] uppercase tracking-[0.14em] text-[var(--ff-muted)] mt-1">
            {sublabel}
          </span>
        )}
      </div>
    </div>
  )
}
