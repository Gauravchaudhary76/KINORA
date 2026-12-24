import React from 'react'

interface SectionHeaderProps {
  kicker: string
  title: string
  subtitle?: string
  icon?: React.ReactNode
  action?: React.ReactNode
}

export function SectionHeader({
  kicker,
  title,
  subtitle,
  icon,
  action,
}: SectionHeaderProps) {
  return (
    <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-2">
      <div className="space-y-1.5">
        <div className="inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.16em] text-lime-400">
          {icon}
          <span>{kicker}</span>
        </div>
        <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight leading-[1.08]">
          {title}
        </h1>
        {subtitle && (
          <p className="text-sm text-[var(--ff-muted)] max-w-2xl leading-relaxed">
            {subtitle}
          </p>
        )}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  )
}
