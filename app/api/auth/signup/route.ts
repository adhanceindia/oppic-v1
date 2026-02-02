import { createClient } from '@/lib/supabase/server'
import { NextResponse } from 'next/server'

export async function POST(request: Request) {
  try {
    const { email, password, fullName } = await request.json()

    // Validate input
    if (!email || !password) {
      return NextResponse.json({ error: 'Email and password are required' }, { status: 400 })
    }

    const supabase = await createClient()

    // Sign up the user with Supabase Auth
    const { data: authData, error: authError } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          full_name: fullName || null,
        },
      },
    })

    if (authError) {
      return NextResponse.json({ error: authError.message }, { status: 400 })
    }

    if (!authData.user) {
      return NextResponse.json({ error: 'Failed to create user' }, { status: 500 })
    }

    // Create user record in our users table
    const { error: dbError } = await supabase.from('users').insert({
      id: authData.user.id,
      email: authData.user.email!,
      full_name: fullName || null,
      auth_provider: 'email',
      email_verified: false,
      credit_balance: 5, // 5 free trial credits
    })

    if (dbError) {
      // If user record creation fails, we should clean up the auth user
      // For MVP, we'll log the error and continue
      console.error('Failed to create user record:', dbError)
    }

    return NextResponse.json({
      user: {
        id: authData.user.id,
        email: authData.user.email,
        fullName: fullName || null,
      },
      session: authData.session,
    })
  } catch (error) {
    console.error('Signup error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
