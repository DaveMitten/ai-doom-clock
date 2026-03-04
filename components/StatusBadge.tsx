import { cn } from '@/lib/utils'
import type { PredictionStatus } from '@/types'

const statusConfig: Record<PredictionStatus, { label: string; className: string; pulse: boolean }> = {
  pending: {
    label: '⏳ Clock Running',
    className: 'text-amber-400 border-amber-900/60',
    pulse: true,
  },
  expired: {
    label: '✗ Deadline Passed',
    className: 'text-red-500 border-red-900',
    pulse: false,
  },
  partially_true: {
    label: '≈ Partially True',
    className: 'text-yellow-400 border-yellow-900/60',
    pulse: false,
  },
  debunked: {
    label: '✓ Debunked',
    className: 'text-emerald-400 border-emerald-900/60',
    pulse: false,
  },
}

interface StatusBadgeProps {
  status: PredictionStatus
  className?: string
}

export function StatusBadge({ status, className }: StatusBadgeProps) {
  const config = statusConfig[status]
  return (
    <span className={cn(
      'inline-flex items-center gap-1.5 border px-2.5 py-1',
      'font-mono text-[10px] tracking-widest uppercase',
      config.className,
      className
    )}>
      <span className={cn('size-1.5 rounded-full bg-current', config.pulse && 'animate-status-pulse')} />
      {config.label}
    </span>
  )
}
