import { StatusBadge } from '@/components/StatusBadge'
import { cn, getDaysUntil, isOverdue, formatDeadlineDate, getInitials } from '@/lib/utils'
import type { Prediction } from '@/types'
import { ExternalLink } from 'lucide-react'

interface PredictionCardProps {
  prediction: Prediction
}

export function PredictionCard({ prediction }: PredictionCardProps) {
  const { claimant, claimant_title, claimant_company, quote, deadline_date,
    deadline_raw, deadline_confidence, status, source_url, source_name, published_at } = prediction

  const overdue = deadline_date ? isOverdue(deadline_date) : false
  const daysUntil = deadline_date ? getDaysUntil(deadline_date) : null

  return (
    <article className={cn(
      'flex flex-col gap-4 bg-zinc-900 p-6',
      'border border-zinc-800 transition-colors duration-150',
      'hover:bg-zinc-800/60 hover:border-zinc-700'
    )}>
      <StatusBadge status={status} />

      <div className="flex items-start gap-3">
        <div className="flex size-10 shrink-0 items-center justify-center bg-zinc-800 font-display text-xl text-zinc-400">
          {getInitials(claimant)}
        </div>
        <div>
          <p className="font-display text-xl tracking-wide text-zinc-100">{claimant}</p>
          <p className="font-mono text-[10px] tracking-wider text-zinc-500 uppercase">
            {claimant_title}{claimant_company && ` · ${claimant_company}`}
          </p>
        </div>
      </div>

      <blockquote className="border-l-2 border-red-600 pl-3.5 font-sans text-sm italic leading-relaxed text-zinc-400">
        "{quote}"
      </blockquote>

      {deadline_date && (
        <div className="grid grid-cols-2 gap-px bg-zinc-800 border border-zinc-800">
          <div className="bg-zinc-950 p-3">
            <p className="font-mono text-[9px] tracking-widest uppercase text-zinc-600 mb-1">Their Claim</p>
            <p className="font-mono text-xs text-zinc-300">{deadline_raw ?? 'Unspecified'}</p>
            {deadline_confidence === 'estimated' && (
              <p className="font-mono text-[9px] text-zinc-600 mt-0.5">est. deadline</p>
            )}
          </div>
          <div className="bg-zinc-950 p-3">
            <p className="font-mono text-[9px] tracking-widest uppercase text-zinc-600 mb-1">Deadline</p>
            <p className={cn('font-mono text-xs', overdue ? 'text-red-500' : 'text-amber-400')}>
              {formatDeadlineDate(deadline_date)}
            </p>
          </div>
          <div className="col-span-2 bg-zinc-950 p-3">
            <p className="font-mono text-[9px] tracking-widest uppercase text-zinc-600 mb-1">
              {overdue ? 'Overdue By' : 'Time Remaining'}
            </p>
            <p className={cn('font-display text-4xl tracking-wide', overdue ? 'text-red-500' : 'text-amber-400')}>
              {daysUntil !== null
                ? overdue
                  ? `${Math.abs(daysUntil)} DAYS`
                  : daysUntil < 30
                  ? `${daysUntil} DAYS`
                  : `${Math.floor(daysUntil / 30)}M ${daysUntil % 30}D`
                : 'VAGUE'}
            </p>
          </div>
        </div>
      )}

      <div className="mt-auto flex items-center gap-2 border-t border-zinc-800 pt-3">
        <ExternalLink className="size-3 shrink-0 text-zinc-600" />
        <a
          href={source_url}
          target="_blank"
          rel="noopener noreferrer"
          className="font-mono text-[10px] text-zinc-500 transition-colors hover:text-zinc-300 truncate"
        >
          {source_name ?? source_url}{published_at && ` — ${published_at}`}
        </a>
      </div>
    </article>
  )
}
