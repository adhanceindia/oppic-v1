import { createClient } from '@supabase/supabase-js'
import * as dotenv from 'dotenv'
import * as path from 'path'
import * as fs from 'fs'

// Load environment variables
dotenv.config({ path: path.resolve(__dirname, '../.env.local') })

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!

async function runMigration() {
  const supabase = createClient(supabaseUrl, supabaseServiceKey)

  console.log('Running poses table migration...')

  // Read the migration file
  const migrationPath = path.resolve(
    __dirname,
    '../supabase/migrations/20240201000004_create_poses_table.sql'
  )
  const migrationSQL = fs.readFileSync(migrationPath, 'utf-8')

  // Split by semicolons and execute each statement
  const statements = migrationSQL
    .split(';')
    .map((s) => s.trim())
    .filter((s) => s.length > 0 && !s.startsWith('--'))

  for (const statement of statements) {
    try {
      const { error } = await supabase.rpc('exec_sql', { sql: statement })
      if (error) {
        console.error('Error executing statement:', error)
        console.error('Statement:', statement.substring(0, 100) + '...')
      }
    } catch (err) {
      console.error('Error:', err)
    }
  }

  console.log('Migration completed!')

  // Verify poses were created
  const { data: poses, error, count } = await supabase.from('poses').select('*', { count: 'exact' })

  if (error) {
    console.error('Error fetching poses:', error)
  } else {
    console.log(`\n✅ Found ${count} poses in database`)
  }
}

runMigration()
