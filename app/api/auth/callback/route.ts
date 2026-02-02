import { createClient } from '@/lib/supabase/server'
import { NextResponse } from 'next/server'
import { NextRequest } from 'next/server'

export async function GET(request: NextRequest) {
  const requestUrl = new URL(request.url)
  const code = requestUrl.searchParams.get('code')

  if (code) {
    const supabase = await createClient()

    const {
      data: { user },
      error,
    } = await supabase.auth.exchangeCodeForSession(code)

    if (error) {
      return NextResponse.redirect(`${requestUrl.origin}/login?error=${error.message}`)
    }

    if (user) {
      // Check if user record exists in our database
      const { data: existingUser } = await supabase
        .from('users')
        .select('id')
        .eq('id', user.id)
        .single()

      // Create user record if it doesn't exist (OAuth signup)
      if (!existingUser) {
        await supabase.from('users').insert({
          id: user.id,
          email: user.email!,
          full_name: user.user_metadata?.full_name || user.user_metadata?.name || null,
          auth_provider: 'google',
          email_verified: true, // OAuth emails are pre-verified
          credit_balance: 5, // 5 free trial credits
        })
      } else {
        // Update last login time
        await supabase
          .from('users')
          .update({
            last_login_at: new Date().toISOString(),
          })
          .eq('id', user.id)
      }
    }
  }

  // Redirect to dashboard or home page
  return NextResponse.redirect(`${requestUrl.origin}/dashboard`)
}
