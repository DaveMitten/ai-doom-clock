import { NextResponse } from 'next/server'
import { getStats } from '@/lib/queries'

export const revalidate = 300

export async function GET() {
  try {
    const stats = await getStats()
    return NextResponse.json(stats, {
      headers: { 'Cache-Control': 'public, s-maxage=300, stale-while-revalidate=60' },
    })
  } catch (error) {
    return NextResponse.json({ error: 'Failed to fetch stats' }, { status: 500 })
  }
}
