import { NextRequest, NextResponse } from 'next/server'
import { getDb } from '@/lib/db'
import type { PredictionStatus, PredictionType } from '@/types'

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url)
  const status = searchParams.get('status') as PredictionStatus | null
  const type = searchParams.get('type') as PredictionType | null

  try {
    const sql = getDb()
    let query = 'SELECT * FROM predictions WHERE 1=1'
    const params: string[] = []

    if (status) {
      params.push(status)
      query += ` AND status = $${params.length}`
    }

    if (type) {
      params.push(type)
      query += ` AND prediction_type = $${params.length}`
    }

    query += ' ORDER BY deadline_date ASC NULLS LAST'

    const data = params.length > 0
      ? await sql.query(query, params)
      : await sql`SELECT * FROM predictions ORDER BY deadline_date ASC NULLS LAST`

    return NextResponse.json((data as any).rows || data, {
      headers: { 'Cache-Control': 'public, s-maxage=300, stale-while-revalidate=60' },
    })
  } catch (error) {
    return NextResponse.json({ error: 'Failed to fetch predictions' }, { status: 500 })
  }
}
