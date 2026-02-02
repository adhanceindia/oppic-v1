import { createClient } from '@supabase/supabase-js'
import * as dotenv from 'dotenv'
import * as path from 'path'

// Load environment variables
dotenv.config({ path: path.resolve(__dirname, '../.env.local') })

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!

const poses = [
  {
    id: 'standing-front-neutral',
    name: 'Standing Front - Neutral',
    description:
      'Classic standing pose facing camera with neutral expression. Arms relaxed at sides. Perfect for showcasing full garment details.',
    category: 'standing',
    preview_image_url: '/poses/standing-front-neutral.jpg',
    is_active: true,
    popularity_score: 100,
  },
  {
    id: 'standing-side-profile',
    name: 'Standing Side - Profile',
    description:
      'Side profile standing pose showing garment silhouette. One hand on hip, confident posture. Ideal for highlighting garment fit and drape.',
    category: 'standing',
    preview_image_url: '/poses/standing-side-profile.jpg',
    is_active: true,
    popularity_score: 85,
  },
  {
    id: 'standing-three-quarter',
    name: 'Standing Three-Quarter Turn',
    description:
      'Three-quarter turn with slight shoulder rotation. Natural and approachable. Great for e-commerce product pages.',
    category: 'standing',
    preview_image_url: '/poses/standing-three-quarter.jpg',
    is_active: true,
    popularity_score: 95,
  },
  {
    id: 'sitting-casual-chair',
    name: 'Sitting Casual - Chair',
    description:
      'Relaxed sitting pose on chair or stool. Legs crossed, leaning slightly forward. Perfect for casual and lifestyle fashion.',
    category: 'sitting',
    preview_image_url: '/poses/sitting-casual-chair.jpg',
    is_active: true,
    popularity_score: 70,
  },
  {
    id: 'motion-walking-dynamic',
    name: 'Motion - Walking Dynamic',
    description:
      'Dynamic walking pose with natural movement. Hair and garment in motion. Ideal for activewear and contemporary fashion.',
    category: 'motion',
    preview_image_url: '/poses/motion-walking-dynamic.jpg',
    is_active: true,
    popularity_score: 80,
  },
  {
    id: 'lifestyle-outdoor-natural',
    name: 'Lifestyle - Outdoor Natural',
    description:
      'Natural outdoor lifestyle pose. Relaxed and candid appearance. Perfect for lifestyle brands and seasonal collections.',
    category: 'lifestyle',
    preview_image_url: '/poses/lifestyle-outdoor-natural.jpg',
    is_active: true,
    popularity_score: 75,
  },
]

async function seedPoses() {
  const supabase = createClient(supabaseUrl, supabaseServiceKey)

  console.log('Seeding poses...')

  // Check if poses table exists
  const { data: existingPoses, error: checkError } = await supabase
    .from('poses')
    .select('id')
    .limit(1)

  if (checkError) {
    console.error('❌ Poses table does not exist. Please run migrations first.')
    console.error('Error:', checkError)
    return
  }

  // Insert poses (upsert to avoid duplicates)
  for (const pose of poses) {
    const { error } = await supabase.from('poses').upsert(pose, { onConflict: 'id' })

    if (error) {
      console.error(`Error inserting pose ${pose.id}:`, error)
    } else {
      console.log(`✅ Seeded pose: ${pose.name}`)
    }
  }

  // Verify
  const { data: allPoses, count } = await supabase.from('poses').select('*', { count: 'exact' })

  console.log(`\n✅ Total poses in database: ${count}`)
}

seedPoses()
