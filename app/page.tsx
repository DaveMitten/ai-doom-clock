import { Suspense } from 'react'
import { getPredictions, getStats } from '@/lib/queries'
import { PredictionCard } from '@/components/PredictionCard'
import { FilterBar } from '@/components/FilterBar'
import { Ticker } from '@/components/Ticker'
import type { PredictionStatus, PredictionType } from '@/types'

export const revalidate = 300

interface PageProps {
  searchParams: { filter?: string }
}

function parseFilter(filter?: string): { status?: PredictionStatus; type?: PredictionType } {
  if (!filter) return {}
  const statuses: PredictionStatus[] = ['pending', 'expired', 'partially_true', 'debunked']
  const types: PredictionType[] = ['job_loss', 'agi', 'automation', 'other']
  if (statuses.includes(filter as PredictionStatus)) return { status: filter as PredictionStatus }
  if (types.includes(filter as PredictionType)) return { type: filter as PredictionType }
  return {}
}

function StatBlock({ value, label, colour }: { value: number; label: string; colour?: 'red' | 'amber' | 'green' }) {
  return (
    <div className="bg-zinc-950 p-6">
      <p className={colour === 'red' ? 'font-display text-6xl text-red-500' : colour === 'amber' ? 'font-display text-6xl text-amber-400' : colour === 'green' ? 'font-display text-6xl text-emerald-400' : 'font-display text-6xl text-zinc-100'}>
        {value}
      </p>
      <p className="mt-1 font-mono text-[9px] tracking-widest uppercase text-zinc-600">{label}</p>
    </div>
  )
}

export default async function HomePage({ searchParams }: PageProps) {
  const filter = parseFilter(searchParams.filter)
  const [predictions, stats, allPredictions] = await Promise.all([
    getPredictions(filter),
    getStats(),
    getPredictions(),
  ])

  return (
    <div className="min-h-screen">
      <Ticker predictions={allPredictions} />

      <header className="flex items-center justify-between border-b border-zinc-800 px-6 py-4 md:px-10">
        <div className="font-mono text-xs tracking-widest uppercase text-zinc-500">
          <span className="text-red-500">AI</span> Doomsday Clock
        </div>
        <nav className="flex gap-6 font-mono text-[10px] tracking-widest uppercase text-zinc-500">
          <a href="#predictions" className="transition-colors hover:text-zinc-200">Predictions</a>
          <a href="#about" className="transition-colors hover:text-zinc-200">About</a>
          <a href="https://twitter.com/aidoomsdayclock" target="_blank" rel="noopener noreferrer" className="transition-colors hover:text-zinc-200">Twitter/X</a>
        </nav>
      </header>

      <section className="border-b border-zinc-800 px-6 pb-0 pt-14 md:px-10">
        <p className="mb-4 font-mono text-[10px] tracking-widest uppercase text-red-500">
          // Prediction Accountability Tracker — Est. 2026
        </p>
        <h1 className="font-display text-[clamp(60px,12vw,160px)] leading-[0.88] tracking-tight text-zinc-100">
          AI WILL KILL<br />
          <span className="text-red-500">YOUR JOB.</span><br />
          <span className="text-zinc-700">EVENTUALLY.</span>
        </h1>
        <p className="mt-6 max-w-xl font-sans text-base leading-relaxed text-zinc-400">
          Tech executives keep predicting AI will replace{' '}
          <strong className="text-zinc-200">all white-collar jobs</strong> within months. We track every claim,
          every deadline, every broken promise. <strong className="text-zinc-200">With receipts.</strong>
        </p>
        <div className="mt-12 grid grid-cols-2 divide-x divide-y divide-zinc-800 border-t border-zinc-800 md:grid-cols-4">
          <StatBlock value={stats.total} label="Predictions Tracked" />
          <StatBlock value={stats.pending} label="Pending (Clock Running)" colour="amber" />
          <StatBlock value={stats.expired} label="Deadlines Expired ✗" colour="red" />
          <StatBlock value={stats.debunked} label="Proven Correct" colour="green" />
        </div>
      </section>

      <Suspense>
        <FilterBar />
      </Suspense>

      <main id="predictions" className="grid grid-cols-1 gap-px bg-zinc-800 md:grid-cols-2 xl:grid-cols-3">
        {predictions.length === 0
          ? <div className="col-span-full bg-zinc-950 px-10 py-20 text-center font-mono text-sm text-zinc-600">No predictions found for this filter.</div>
          : predictions.map((p) => <PredictionCard key={p.id} prediction={p} />)
        }
      </main>

      <footer id="about" className="flex flex-col gap-8 border-t border-zinc-800 px-6 py-12 md:flex-row md:items-end md:justify-between md:px-10">
        <div>
          <p className="font-display text-6xl leading-none text-zinc-800">RECEIPTS.<br />ALWAYS.</p>
          <p className="mt-4 max-w-sm font-mono text-[10px] leading-relaxed text-zinc-600">
            This tracker exists because accountability matters. Every prediction is sourced from public statements by named executives. We&apos;re not anti-AI — we&apos;re anti-hype without consequence.
          </p>
        </div>
        <div className="font-mono text-[10px] leading-loose text-zinc-600 md:text-right">
          <p>Updated daily via automated scraper</p>
          <p>New predictions added weekly</p>
          <div className="mt-2 flex gap-3 md:justify-end">
            <a href="https://twitter.com/aidoomsdayclock" className="transition-colors hover:text-zinc-300">Twitter/X</a>
            <span>·</span>
            <a href="https://github.com" className="transition-colors hover:text-zinc-300">GitHub</a>
          </div>
        </div>
      </footer>
    </div>
  )
}
