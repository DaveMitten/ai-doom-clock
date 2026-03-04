import type { Prediction, PredictionStatus, PredictionType, Stats } from '@/types'
import { getDb } from '@/lib/db'

export async function getPredictions({
  status,
  type,
}: {
  status?: PredictionStatus
  type?: PredictionType
} = {}): Promise<Prediction[]> {
  const sql = getDb()

  let query = 'SELECT * FROM predictions WHERE 1=1'
  const params: (string | number)[] = []

  if (status) {
    params.push(status)
    query += ` AND status = $${params.length}`
  }

  if (type) {
    params.push(type)
    query += ` AND prediction_type = $${params.length}`
  }

  query += ' ORDER BY deadline_date ASC NULLS LAST'

  const rows = params.length > 0
    ? await sql.query(query, params)
    : await sql`SELECT * FROM predictions ORDER BY deadline_date ASC NULLS LAST`
  return ((rows as any).rows || rows) as Prediction[]
}

export async function getStats(): Promise<Stats> {
  const sql = getDb()

  const rows = await sql`SELECT status FROM predictions`

  return {
    total: rows.length,
    pending: rows.filter((p: any) => p.status === 'pending').length,
    expired: rows.filter((p: any) => p.status === 'expired').length,
    debunked: rows.filter((p: any) => p.status === 'debunked').length,
    partially_true: rows.filter((p: any) => p.status === 'partially_true').length,
  }
}
