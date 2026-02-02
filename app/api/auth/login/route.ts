import { createClient } from '@/lib/supabase/server'
import { NextResponse } from 'next/server'

export async function POST(request: Request) {
  try {
    const { email, password } = await request.json()

    // Validate input
    if (!email || !password) {
      return NextResponse.json({ error: 'Email and password are required' }, { status: 400 })
    }

    const supabase = await createClient()

    // Check for account lockout
    const { data: userData, error: userError } = await supabase
      .from('users')
      .select('id, failed_login_attempts, locked_until')
      .eq('email', email)
      .single()

    if (userError && userError.code !== 'PGRST116') {
      // PGRST116 is "not found" error, which is fine for new users
      console.error('Error checking user:', userError)
    }

    // Check if account is locked
    if (userData?.locked_until) {
      const lockedUntil = new Date(userData.locked_until)
      if (lockedUntil > new Date()) {
        const minutesRemaining = Math.ceil((lockedUntil.getTime() - Date.now()) / 60000)
        return NextResponse.json(
          { error: `Account is locked. Please try again in ${minutesRemaining} minutes.` },
          { status: 403 }
        )
      }
    }

    // Attempt login
    const { data: authData, error: authError } = await supabase.auth.signInWithPassword({
      email,
      password,
    })

    if (authError) {
      // Increment failed login attempts
      if (userData) {
        const failedAttempts = (userData.failed_login_attempts || 0) + 1
        const updateData: any = {
          failed_login_attempts: failedAttempts,
        }

        // Lock account after 5 failed attempts
        if (failedAttempts >= 5) {
          const lockUntil = new Date()
          lockUntil.setMinutes(lockUntil.getMinutes() + 15)
          updateData.locked_until = lockUntil.toISOString()
        }

        await supabase.from('users').update(updateData).eq('id', userData.id)
      }

      return NextResponse.json({ error: authError.message }, { status: 401 })
    }

    // Reset failed login attempts on successful login
    if (userData) {
      await supabase
        .from('users')
        .update({
          failed_login_attempts: 0,
          locked_until: null,
          last_login_at: new Date().toISOString(),
        })
        .eq('id', userData.id)
    }

    return NextResponse.json({
      user: {
        id: authData.user.id,
        email: authData.user.email,
      },
      session: authData.session,
    })
  } catch (error) {
    console.error('Login error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
