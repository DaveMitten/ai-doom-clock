import { neon } from '@neondatabase/serverless'
import { readFileSync } from 'fs'
import { join } from 'path'

async function run() {
  const sql = neon(process.env.DATABASE_URL!)
  const migrationSQL = readFileSync(
    join(process.cwd(), 'db', 'migrations', '002_scrape_checkpoint.sql'),
    'utf-8'
  )
  await sql(migrationSQL as any)
  console.log('✅ Checkpoint migration completed')
}

run().catch((e) => {
  console.error(e)
  process.exit(1)
})
