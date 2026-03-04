import { NextRequest, NextResponse } from 'next/server'
import Anthropic from '@anthropic-ai/sdk'
import crypto from 'crypto'
import { getDb } from '@/lib/db'
import type { ExtractedPrediction } from '@/types'

const SEARCH_QUERIES = [
  'AI will replace jobs within months CEO prediction',
  'AI automation white collar jobs timeline prediction',
  'AGI artificial general intelligence timeline CEO prediction',
  'AI agents replace workers prediction deadline',
  'Mustafa Suleyman AI jobs prediction',
  'Dario Amodei AI jobs warning timeline',
  'Sam Altman AI replace jobs prediction',
  'Mark Zuckerberg AI engineers code replace',
  'Elon Musk AGI timeline prediction',
  'Jensen Huang AI jobs automation prediction',
]

async function searchArticles(query: string) {
  const params = new URLSearchParams({
    q: query, tbm: 'nws', num: '5',
    api_key: process.env.SERP_API_KEY!,
    tbs: 'qdr:w',
  })
  const res = await fetch(`https://serpapi.com/search.json?${params}`)
  if (!res.ok) return []
  const data = await res.json()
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
  } catch { return null }
}

async function extractWithClaude(
  text: string, url: string, source: string, publishedAt: string
): Promise<ExtractedPrediction[]> {
  const anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY })
  const response = await anthropic.messages.create({
    model: 'claude-sonnet-4-5-20250929',
    max_tokens: 2000,
    messages: [{
      role: 'user',
      content: `Extract AI doom predictions with timelines from this article.
Source: ${source} | URL: ${url} | Published: ${publishedAt}
Article: ${text}
Return JSON array or []. Schema:
[{"claimant","claimant_title","claimant_company","quote","summary","prediction_type":"job_loss|agi|automation|other","deadline_raw","deadline_date":"YYYY-MM-DD","deadline_confidence":"exact|estimated|vague","virality_score":1-10}]
Raw JSON only.`,
    }],
  })
  const firstBlock = response.content[0]
  if (firstBlock.type === 'text') {
    try { return JSON.parse(firstBlock.text.trim()) } catch { return [] }
  }
  return []
}

export async function POST(request: NextRequest) {
  if (request.headers.get('x-cron-secret') !== process.env.CRON_SECRET) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const sql = getDb()
  let articlesFound = 0, predictionsAdded = 0
  const processedUrls = new Set<string>()

  for (const query of SEARCH_QUERIES) {
    const articles = await searchArticles(query)
    articlesFound += articles.length

    for (const article of articles) {
      if (processedUrls.has(article.link)) continue
      processedUrls.add(article.link)

      const text = await fetchArticleText(article.link)
      if (!text) continue

      const predictions = await extractWithClaude(
        text, article.link,
        article.source ?? 'Unknown',
        article.date ?? new Date().toISOString().split('T')[0]
      )

      for (const p of predictions) {
        const hash = crypto.createHash('md5').update(p.claimant + p.summary).digest('hex')

        // Check if prediction already exists
        const existing = await sql.query('SELECT id FROM predictions WHERE content_hash = $1', [hash])
        if ((existing as any).rows.length > 0) continue

        // Insert new prediction
        await sql.query(`
          INSERT INTO predictions (
            claimant, claimant_title, claimant_company, quote, summary,
            prediction_type, deadline_date, deadline_raw, deadline_confidence,
            source_url, source_name, published_at, status, virality_score, content_hash
          ) VALUES (
            $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15
          )
        `, [
          p.claimant, p.claimant_title, p.claimant_company, p.quote, p.summary,
          p.prediction_type, p.deadline_date, p.deadline_raw, p.deadline_confidence,
          article.link, article.source ?? 'Unknown', article.date, 'pending', p.virality_score, hash
        ])
        predictionsAdded++
      }
      await new Promise((r) => setTimeout(r, 1000))
    }
  }

  // Log scrape run
  await sql.query(`
    INSERT INTO scrape_runs (articles_found, predictions_added, status)
    VALUES ($1, $2, $3)
  `, [articlesFound, predictionsAdded, 'success'])

  return NextResponse.json({ articlesFound: processedUrls.size, predictionsAdded })
}
