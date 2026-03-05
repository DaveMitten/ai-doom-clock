import { NextRequest, NextResponse } from 'next/server'
import Anthropic from '@anthropic-ai/sdk'
import crypto from 'crypto'
import { z } from 'zod'
import { getDb } from '@/lib/db'
import type { ExtractedPrediction } from '@/types'

class RateLimitError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'RateLimitError'
  }
}

const IMPORTANT_PEOPLE = [
  'Mustafa Suleyman',
  'Dario Amodei',
  'Sam Altman',
  'Mark Zuckerberg',
  'Elon Musk',
  'Jensen Huang',
  'Satya Nadella',
  'Sundar Pichai',
  'Jeff Bezos',
  'Bill Gates',
  'Steve Jobs',
  'Tim Cook',
  'Larry Page',
  'Sergey Brin',
  'Larry Ellison',
  'Mark Cuban',
  'Peter Thiel',
  'Reid Hoffman',
  'Sean Parker',
  'Ryan Hoover',
  'Vivek Gr',
  'Adele Goldberg',
  'Carolyn Porco',
  'Deborah Estrin',
  'Ellen Ullman',
  'Eric Schmidt',
  'Gene Kranz',
  'George Dyson',
  'Gordon Bell',
  'John Warnock',
  'Ken Olsen',
  'Lawrence Lessig',
  'Linus Torvalds',
  'Margaret Hamilton',
]

const TECH_COMPANIES = [
  'Hewlett Packard',
  'IBM',
  'Intel',
  'Nvidia',
  'AMD',
  'ARM',
  'Qualcomm',
  'Samsung',
  'Sony',
  'Microsoft',
  'Apple',
  'Google',
]

const SOCIAL_MEDIA_PLATFORMS = [
  'Twitter',
  'LinkedIn',
  'Instagram',
  'TikTok',
  'YouTube',
  'Snapchat',
  'Pinterest',
]

const SEARCH_QUERIES = [
  'AI CEO prediction jobs',
  'AI CEO prediction jobs timeline',
  'AI CEO prediction jobs timeline prediction',
  'AI CEO prediction jobs timeline',
  'AGI artificial general intelligence timeline CEO prediction',
  'AI agents replace workers prediction deadline',
  'AI jobs prediction',
  'AI jobs warning timeline',
  'AI replace jobs prediction',
  'AI engineers code replace',
  'AGI timeline prediction',
  'AI jobs automation prediction',
]

const ExtractedPredictionSchema = z.object({
  claimant: z.string().min(1),
  claimant_title: z.string().optional().default(''),
  claimant_company: z.string().optional().default(''),
  quote: z.string().min(1),
  summary: z.string().min(1),
  prediction_type: z.enum(['job_loss', 'agi', 'automation', 'other']),
  deadline_raw: z.string(),
  deadline_date: z.string(),
  deadline_confidence: z.enum(['exact', 'estimated', 'vague']),
  virality_score: z.number().min(0).max(10),
})

function buildEntityQueries(
  entities: string[],
  baseQueries: string[]
): string[] {
  return entities.flatMap((e) => baseQueries.map((q) => `${e} ${q}`))
}

function validatePredictions(raw: unknown): ExtractedPrediction[] {
  if (!Array.isArray(raw)) return []
  return raw.filter((p): p is ExtractedPrediction =>
    ExtractedPredictionSchema.safeParse(p).success
  ) as ExtractedPrediction[]
}

async function searchArticles(query: string): Promise<{ link: string; source?: string; date?: string }[]> {
  const params = new URLSearchParams({
    q: query,
    tbm: 'nws',
    num: '5',
    api_key: process.env.SERP_API_KEY!,
    tbs: 'qdr:w',
  })
  const res = await fetch(`https://serpapi.com/search.json?${params}`)
  const data = await res.json().catch(() => ({}))

  if (res.status === 429 || data?.error?.toLowerCase?.().includes('search') || data?.error?.toLowerCase?.().includes('limit')) {
    throw new RateLimitError(data?.error ?? 'SerpAPI rate limit exceeded')
  }
  if (!res.ok) return []
  return data.news_results ?? []
}

async function fetchArticleText(url: string): Promise<string | null> {
  try {
    const res = await fetch(url, {
      headers: { 'User-Agent': 'Mozilla/5.0 (compatible; AIDoomClock/1.0)' },
      signal: AbortSignal.timeout(8000),
    })
    if (!res.ok) return null
    const html = await res.text()
    return html
      .replace(/<script[^>]*>[\s\S]*?<\/script>/gi, '')
      .replace(/<style[^>]*>[\s\S]*?<\/style>/gi, '')
      .replace(/<[^>]+>/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 8000)
  } catch {
    return null
  }
}

async function extractWithClaude(
  text: string,
  url: string,
  source: string,
  publishedAt: string
): Promise<ExtractedPrediction[]> {
  const anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY })
  const response = await anthropic.messages.create({
    model: 'claude-sonnet-4-5-20250929',
    max_tokens: 2000,
    messages: [
      {
        role: 'user',
        content: `Extract AI doom predictions with timelines from this article.
Return [] for articles with no real AI doom predictions (off-topic, no timeline, or no concrete prediction).
Source: ${source} | URL: ${url} | Published: ${publishedAt}
Article: ${text}
Return JSON array or []. Schema:
[{"claimant","claimant_title","claimant_company","quote","summary","prediction_type":"job_loss|agi|automation|other","deadline_raw","deadline_date":"YYYY-MM-DD","deadline_confidence":"exact|estimated|vague","virality_score":1-10}]
Raw JSON only.`,
      },
    ],
  })
  const firstBlock = response.content[0]
  if (firstBlock.type === 'text') {
    try {
      const parsed = JSON.parse(firstBlock.text.trim())
      return validatePredictions(parsed)
    } catch {
      return []
    }
  }
  return []
}

type Phase = 'people' | 'companies' | 'platforms'

const PHASES: { phase: Phase; entities: string[] }[] = [
  { phase: 'people', entities: IMPORTANT_PEOPLE },
  { phase: 'companies', entities: TECH_COMPANIES },
  { phase: 'platforms', entities: SOCIAL_MEDIA_PLATFORMS },
]

async function loadCheckpoint(sql: ReturnType<typeof getDb>): Promise<{ phase: Phase; entityIndex: number } | null> {
  const result = await sql`SELECT phase, entity_index FROM scrape_checkpoint WHERE id = 'default' LIMIT 1`
  if (!result.length) return null
  const row = result[0] as { phase: Phase; entity_index: number }
  return { phase: row.phase, entityIndex: row.entity_index }
}

async function saveCheckpoint(
  sql: ReturnType<typeof getDb>,
  phase: Phase,
  entityIndex: number
): Promise<void> {
  await sql`
    INSERT INTO scrape_checkpoint (id, phase, entity_index, updated_at)
    VALUES ('default', ${phase}, ${entityIndex}, now())
    ON CONFLICT (id) DO UPDATE SET phase = ${phase}, entity_index = ${entityIndex}, updated_at = now()
  `
}

async function processQueries(
  queries: string[],
  processedUrls: Set<string>,
  sql: ReturnType<typeof getDb>
): Promise<{ articlesFound: number; predictionsAdded: number }> {
  let articlesFound = 0
  let predictionsAdded = 0

  for (const query of queries) {
    const articles = await searchArticles(query)
    articlesFound += articles.length

    for (const article of articles) {
      if (processedUrls.has(article.link)) continue
      processedUrls.add(article.link)

      const text = await fetchArticleText(article.link)
      if (!text) continue

      const predictions = await extractWithClaude(
        text,
        article.link,
        article.source ?? 'Unknown',
        article.date ?? new Date().toISOString().split('T')[0]
      )

      for (const p of predictions) {
        const hash = crypto.createHash('md5').update(p.claimant + p.summary).digest('hex')

        const existing = await sql`SELECT id FROM predictions WHERE content_hash = ${hash} LIMIT 1`
        if (existing.length > 0) continue

        await sql`
          INSERT INTO predictions (
            claimant, claimant_title, claimant_company, quote, summary,
            prediction_type, deadline_date, deadline_raw, deadline_confidence,
            source_url, source_name, published_at, status, virality_score, content_hash
          ) VALUES (
            ${p.claimant}, ${p.claimant_title ?? ''}, ${p.claimant_company ?? ''}, ${p.quote}, ${p.summary},
            ${p.prediction_type}, ${p.deadline_date}, ${p.deadline_raw}, ${p.deadline_confidence},
            ${article.link}, ${article.source ?? 'Unknown'}, ${article.date}, 'pending', ${p.virality_score}, ${hash}
          )
        `
        predictionsAdded++
      }
      await new Promise((r) => setTimeout(r, 1000))
    }
  }

  return { articlesFound, predictionsAdded }
}

export async function POST(request: NextRequest) {
  if (request.headers.get('x-cron-secret') !== process.env.CRON_SECRET) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const sql = getDb()
  let totalArticlesFound = 0
  let totalPredictionsAdded = 0
  const processedUrls = new Set<string>()
  let rateLimited = false

  try {
    // Phase 0: Base queries (always run first)
    const baseResult = await processQueries(SEARCH_QUERIES, processedUrls, sql)
    totalArticlesFound += baseResult.articlesFound
    totalPredictionsAdded += baseResult.predictionsAdded

    // Phases 1–3: Entity-combined queries with checkpoint
    const checkpoint = await loadCheckpoint(sql)
    let phaseIndex = checkpoint
      ? PHASES.findIndex((p) => p.phase === checkpoint.phase)
      : 0
    let entityIndex = checkpoint?.entityIndex ?? 0

    if (phaseIndex < 0) phaseIndex = 0

    for (let i = phaseIndex; i < PHASES.length; i++) {
      const { phase, entities } = PHASES[i]
      const entitiesToProcess = entities.slice(entityIndex)

      for (let j = 0; j < entitiesToProcess.length; j++) {
        const entity = entitiesToProcess[j]
        const queries = buildEntityQueries([entity], SEARCH_QUERIES)

        try {
          const result = await processQueries(queries, processedUrls, sql)
          totalArticlesFound += result.articlesFound
          totalPredictionsAdded += result.predictionsAdded
          await saveCheckpoint(sql, phase, entityIndex + j + 1)
        } catch (err) {
          if (err instanceof RateLimitError) {
            rateLimited = true
            await saveCheckpoint(sql, phase, entityIndex + j)
            break
          }
          throw err
        }
      }

      if (rateLimited) break
      entityIndex = 0
      if (i === PHASES.length - 1) {
        await saveCheckpoint(sql, 'people', 0)
      }
    }
  } catch (err) {
    if (err instanceof RateLimitError) {
      await sql`
        INSERT INTO scrape_runs (articles_found, predictions_added, status, error_message)
        VALUES (${totalArticlesFound}, ${totalPredictionsAdded}, 'success', ${err.message})
      `
      return NextResponse.json({
        articlesFound: processedUrls.size,
        predictionsAdded: totalPredictionsAdded,
        rateLimited: true,
        message: err.message,
      })
    }
    await sql`
      INSERT INTO scrape_runs (articles_found, predictions_added, status, error_message)
      VALUES (${totalArticlesFound}, ${totalPredictionsAdded}, 'failed', ${String(err)})
    `
    throw err
  }

  await sql`
    INSERT INTO scrape_runs (articles_found, predictions_added, status)
    VALUES (${totalArticlesFound}, ${totalPredictionsAdded}, 'success')
  `

  return NextResponse.json({
    articlesFound: processedUrls.size,
    predictionsAdded: totalPredictionsAdded,
  })
}
