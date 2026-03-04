'use client'

import { useRouter, useSearchParams } from 'next/navigation'
import { cn } from '@/lib/utils'

const FILTERS = [
  { label: 'All', value: '' },
  { label: '⏳ Pending', value: 'pending' },
  { label: '✗ Expired', value: 'expired' },
  { label: 'Job Loss', value: 'job_loss' },
  { label: 'AGI Claims', value: 'agi' },
  { label: 'Automation', value: 'automation' },
] as const

export function FilterBar() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const active = searchParams.get('filter') ?? ''

  function setFilter(value: string) {
    const params = new URLSearchParams(searchParams.toString())
    if (value) {
      params.set('filter', value)
    } else {
      params.delete('filter')
    }
    router.push(`?${params.toString()}`, { scroll: false })
  }

  return (
    <div className="flex flex-wrap items-center gap-2 border-b border-zinc-800 px-6 py-4 md:px-10">
      <span className="mr-2 font-mono text-[10px] tracking-widest uppercase text-zinc-600">Filter:</span>
      {FILTERS.map((f) => (
        <button
          key={f.value}
          onClick={() => setFilter(f.value)}
          className={cn(
            'border px-3 py-1.5 font-mono text-[10px] tracking-widest uppercase transition-all duration-150',
            active === f.value
              ? f.value === 'expired'
                ? 'border-red-600 bg-red-600 text-white'
                : 'border-zinc-100 bg-zinc-100 text-zinc-950'
              : 'border-zinc-800 text-zinc-500 hover:border-zinc-400 hover:text-zinc-200'
          )}
        >
          {f.label}
        </button>
      ))}
    </div>
  )
}
