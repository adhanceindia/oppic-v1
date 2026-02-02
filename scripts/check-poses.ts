import { createClient } from '@supabase/supabase-js'
import * as dotenv from 'dotenv'
import * as path from 'path'

// Load environment variables
dotenv.config({ path: path.resolve(__dirname, '../.env.local') })

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!

async function checkPoses() {
  const supabase = createClient(supabaseUrl, supabaseServiceKey)

  console.log('Checking poses in database...')

  const { data: poses, error, count } = await supabase.from('poses').select('*', { count: 'exact' })

  if (error) {
    console.error('Error fetching poses:', error)
    return
  }

  console.log(`\nFound ${count} poses in database:`)
  poses?.forEach((pose) => {
    console.log(`- ${pose.id}: ${pose.name} (${pose.category})`)
  })

  if (count === 0) {
    console.log('\n⚠️  No poses found. Running migration...')
    // The migration should have been run already
    console.log('Please run: npm run migrate')
  } else if (count < 6) {
    console.log(`\n⚠️  Only ${count} poses found. Expected at least 6.`)
  } else {
    console.log('\n✅ Poses are properly seeded!')
  }
}

checkPoses()
