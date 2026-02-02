import { config } from 'dotenv'
import path from 'path'
import '@testing-library/jest-dom'

// Load environment variables from .env.local
config({ path: path.resolve(__dirname, '../.env.local') })

// Ensure required environment variables are set
if (!process.env.NEXT_PUBLIC_SUPABASE_URL) {
  console.warn(
    'Warning: NEXT_PUBLIC_SUPABASE_URL is not set. Tests requiring Supabase will be skipped.'
  )
}

if (!process.env.SUPABASE_SERVICE_ROLE_KEY) {
  console.warn(
    'Warning: SUPABASE_SERVICE_ROLE_KEY is not set. Tests requiring Supabase will be skipped.'
  )
}
