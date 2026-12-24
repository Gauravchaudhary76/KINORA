import React from 'react'

interface GlassCardProps extends React.HTMLAttributes<HTMLDivElement> {
  children: React.ReactNode
  glow?: boolean
  interactive?: boolean
}

export function GlassCard({
  children,
  className = '',
  glow = false,
  interactive = false,
  ...rest
}: GlassCardProps) {
  return (
    <div
      className={`glass-panel rounded-2xl p-5 transition-all duration-200 ${
        glow ? 'accent-glow border-lime-400/30' : ''
      } ${
        interactive
          ? 'hover:border-lime-400/40 hover:-translate-y-0.5 cursor-pointer'
          : ''
      } ${className}`}
      {...rest}
    >
      {children}
    </div>
  )
}
