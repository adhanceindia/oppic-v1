import { NextRequest, NextResponse } from 'next/server'
import { validateAuthentication, generateCSRFToken } from '@/lib/security'

/**
 * GET /api/csrf-token
 *
 * Generates a CSRF token for the authenticated user.
 * This token must be included in the x-csrf-token header for all state-changing operations.
 *
 * Requirement 12.6: Implement CSRF tokens for state-changing operations
 */
export async function GET(request: NextRequest) {
  try {
    // Validate authentication
    const { user, error } = await validateAuthentication()
    if (error) {
      return error
    }

    // Generate CSRF token
    const csrfToken = await generateCSRFToken(user.id)

    return NextResponse.json(
      {
        csrfToken,
        expiresIn: 3600000, // 1 hour in milliseconds
      },
      { status: 200 }
    )
  } catch (error) {
    console.error('Error generating CSRF token:', error)
    return NextResponse.json(
      {
        error: {
          code: 'INTERNAL_ERROR',
          message: 'Failed to generate CSRF token',
        },
      },
      { status: 500 }
    )
  }
}
