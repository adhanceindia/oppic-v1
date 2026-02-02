import { createClient } from '@/lib/supabase/server'
import { NextResponse } from 'next/server'

export async function GET() {
  try {
    const supabase = await createClient()

    const {
      data: { user },
      error: userError,
    } = await supabase.auth.getUser()

    if (userError || !user) {
      return NextResponse.json({
        user: null,
        session: null,
      })
    }

    const {
      data: { session },
      error: sessionError,
    } = await supabase.auth.getSession()

    if (sessionError) {
      return NextResponse.json({
        user: null,
        session: null,
      })
    }

    // Fetch user profile data
    const { data: profile } = await supabase.from('users').select('*').eq('id', user.id).single()

    return NextResponse.json({
      user: profile || {
        id: user.id,
        email: user.email,
      },
      session,
    })
  } catch (error) {
    console.error('Session error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
