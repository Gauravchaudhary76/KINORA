import { animate, useReducedMotion } from 'framer-motion'
import { useEffect, useState } from 'react'

interface AnimatedNumberProps {
  value: number
  decimals?: number
  suffix?: string
  prefix?: string
  className?: string
}

export function AnimatedNumber({
  value,
  decimals = 0,
  suffix = '',
  prefix = '',
  className = '',
}: AnimatedNumberProps) {
  const prefersReduced = useReducedMotion()
  const [display, setDisplay] = useState(value)

  useEffect(() => {
    if (prefersReduced) {
      setDisplay(value)
      return
    }
    const controls = animate(display, value, {
      duration: 0.65,
      ease: 'easeOut',
      onUpdate: (latest) => setDisplay(latest),
    })
    return () => controls.stop()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value, prefersReduced])

  const formatted =
    decimals > 0 ? display.toFixed(decimals) : Math.round(display).toString()

  return (
    <span className={`kin-num ${className}`}>
      {prefix}
      {formatted}
      {suffix}
    </span>
  )
}
