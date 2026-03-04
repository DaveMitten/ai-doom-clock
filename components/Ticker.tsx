import type { Prediction } from '@/types'
import { isOverdue } from '@/lib/utils'

interface TickerProps {
  predictions: Prediction[]
}

export function Ticker({ predictions }: TickerProps) {
  const items = predictions.map((p) => {
    const overdue = p.deadline_date ? isOverdue(p.deadline_date) : false
    const status = overdue ? '✗ EXPIRED' : '⏳ TRACKING'
    return `⚠ ${p.claimant.toUpperCase()}: "${p.summary.toUpperCase()}" — ${status}`
  })
  const doubled = [...items, ...items]

  return (
    <div className="overflow-hidden bg-red-600 py-2 font-mono text-[11px] tracking-wider text-white whitespace-nowrap">
      <div className="inline-flex animate-ticker gap-0">
        {doubled.map((item, i) => (
          <span key={i} className="mx-10">{item}</span>
        ))}
      </div>
    </div>
  )
}
