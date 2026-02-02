import { readFileSync } from 'fs'
import { join } from 'path'
import dotenv from 'dotenv'

// Load environment variables
dotenv.config({ path: join(__dirname, '../.env.local') })

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!

if (!supabaseUrl || !supabaseServiceKey) {
  console.error('❌ Missing Supabase credentials in .env.local')
  process.exit(1)
}

const migrations = [
  '20240201000001_create_users_table.sql',
  '20240201000002_create_uploads_table.sql',
  '20240201000003_create_ai_models_table.sql',
  '20240201000004_create_poses_table.sql',
  '20240201000005_create_generations_table.sql',
  '20240201000006_create_credit_transactions_table.sql',
  '20240201000007_add_login_lockout_fields.sql',
  '20240201000008_create_uploads_bucket.sql',
]

async function executeSql(sql: string): Promise<{ success: boolean; error?: string }> {
  try {
    // Use Supabase's SQL execution endpoint
    const response = await fetch(`${supabaseUrl}/rest/v1/rpc/exec_sql`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        apikey: supabaseServiceKey,
        Authorization: `Bearer ${supabaseServiceKey}`,
        Prefer: 'return=minimal',
      },
      body: JSON.stringify({ query: sql }),
    })

    if (!response.ok) {
      const errorText = await response.text()
      return { success: false, error: errorText }
    }

    return { success: true }
  } catch (err) {
    return { success: false, error: String(err) }
  }
}

async function runMigrations() {
  console.log('🚀 Running database migrations...\n')
  console.log(
    '⚠️  Note: Some migrations may need to be run manually in Supabase Dashboard SQL Editor\n'
  )

  const results: { migration: string; success: boolean; error?: string }[] = []

  for (const migration of migrations) {
    console.log(`📦 Running migration: ${migration}`)

    try {
      const migrationPath = join(__dirname, '../supabase/migrations', migration)
      const sql = readFileSync(migrationPath, 'utf-8')

      const result = await executeSql(sql)

      if (result.success) {
        console.log(`   ✅ Success`)
        results.push({ migration, success: true })
      } else {
        console.error(`   ❌ Failed: ${result.error}`)
        console.log(`   ⚠️  Please run this migration manually in Supabase Dashboard`)
        results.push({ migration, success: false, error: result.error })
      }
    } catch (err) {
      console.error(`   ❌ Error: ${err}`)
      console.log(`   ⚠️  Please run this migration manually in Supabase Dashboard`)
      results.push({ migration, success: false, error: String(err) })
    }

    console.log('')
  }

  console.log('\n📊 Migration Summary:')
  console.log(`   ✅ Successful: ${results.filter((r) => r.success).length}`)
  console.log(`   ❌ Failed: ${results.filter((r) => !r.success).length}`)

  if (results.some((r) => !r.success)) {
    console.log('\n⚠️  Some migrations failed. Please run them manually:')
    console.log('   1. Go to https://app.supabase.com')
    console.log('   2. Select your project')
    console.log('   3. Go to SQL Editor')
    console.log('   4. Copy and paste the failed migration files')
    console.log('   5. Click "Run"\n')

    results
      .filter((r) => !r.success)
      .forEach((r) => {
        console.log(`   - ${r.migration}`)
      })
  }

  console.log('\n✅ Migration process completed!\n')
  console.log('Next steps:')
  console.log('1. Verify tables in Supabase Dashboard')
  console.log('2. Run tests: npm test')
  console.log('')
}

runMigrations().catch(console.error)
