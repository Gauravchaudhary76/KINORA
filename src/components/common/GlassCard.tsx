import React from 'react'

interface GlassCardProps extends React.HTMLAttributes<HTMLDivElement> {
  children: React.ReactNode
  glow?: boolean
  interactive?: boolean
  variant?: 'default' | 'hero' | 'compact'
}

export function GlassCard({
  children,
  className = '',
  glow = false,
  interactive = false,
  variant = 'default',
  ...rest
}: GlassCardProps) {
  const surfaceClass =
    variant === 'hero' ? 'kin-hero-surface' : 'glass-panel'
  const paddingClass = variant === 'compact' ? 'p-4' : 'p-5'

  return (
    <div
      className={`${surfaceClass} rounded-2xl ${paddingClass} transition-all duration-200 ${
        glow ? 'accent-glow' : ''
      } ${
        interactive
          ? 'hover:border-lime-400/45 hover:-translate-y-0.5 active:scale-[0.99] cursor-pointer'
          : ''
      } ${className}`}
      {...rest}
    >
      {children}
    </div>
  )
}
