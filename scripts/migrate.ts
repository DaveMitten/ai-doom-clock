import { neon } from '@neondatabase/serverless'
import { readFileSync } from 'fs'
import { join } from 'path'

async function runMigration() {
  const sql = neon(process.env.DATABASE_URL!)

  console.log('🚀 Running migration...')

  const migrationPath = join(process.cwd(), 'db', 'migrations', '001_initial.sql')
  const migrationSQL = readFileSync(migrationPath, 'utf-8')

  try {
    await sql(migrationSQL as any)
    console.log('✅ Migration completed successfully!')

    // Verify by counting predictions
    const result = await sql`SELECT COUNT(*) as count FROM predictions`
    console.log(`📊 Total predictions in database: ${result[0].count}`)
  } catch (error) {
    console.error('❌ Migration failed:', error)
    process.exit(1)
  }
}

runMigration()
