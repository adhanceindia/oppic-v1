import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import Stripe from 'stripe'
import { getCreditPackage, getSubscriptionPlan } from '@/lib/credit-packages'
import {
  validateAuthentication,
  validateCSRFMiddleware,
  validateRequestBody,
  createErrorResponse,
} from '@/lib/security'

interface ErrorResponse {
  error: {
    code: string
    message: string
    details?: {
      field?: string
      value?: string | number
      constraint?: string
      suggestion?: string
    }
  }
}

interface PurchaseRequest {
  packageId: string
  type?: 'one-time' | 'subscription'
}

interface PurchaseResponse {
  checkoutUrl: string
  sessionId: string
}

// Initialize Stripe
const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, {
  apiVersion: '2026-01-28.clover',
})

/**
 * POST /api/credits/purchase
 *
 * Creates a Stripe Checkout session for credit purchase.
 *
 * Requirements: 8.3, 8.4, 8.5, 12.5, 12.6
 * Validates: Requirements 8.3, 8.4, 8.5
 */
export async function POST(request: NextRequest) {
  try {
    // Requirement 12.6: Validate CSRF token for state-changing operations
    const csrfValidation = validateCSRFMiddleware(request)
    if (!csrfValidation.valid && csrfValidation.error) {
      return csrfValidation.error
    }

    // Requirement 12.5: Validate authentication
    const { user, error: authError } = await validateAuthentication()
    if (authError) {
      return authError
    }

    // Parse request body
    const body = await request.json()

    // Requirement 12.5: Validate and sanitize input
    const validation = validateRequestBody(body, [
      { field: 'packageId', type: 'string', required: true, maxLength: 100 },
      {
        field: 'type',
        type: 'enum',
        enumValues: ['one-time', 'subscription'],
        required: false,
      },
    ])

    if (!validation.valid) {
      return createErrorResponse('VALIDATION_ERROR', 'Request validation failed', 400, {
        suggestion: validation.errors?.map((e) => e.message).join(', '),
      })
    }

    const { packageId, type = 'one-time' } = validation.sanitizedData!

    const supabase = await createClient()

    // Get user email for Stripe
    const { data: userData, error: userError } = await supabase
      .from('users')
      .select('email')
      .eq('id', user.id)
      .single()

    if (userError || !userData) {
      return NextResponse.json<ErrorResponse>(
        {
          error: {
            code: 'USER_NOT_FOUND',
            message: 'User account not found',
          },
        },
        { status: 404 }
      )
    }

    let lineItems: Stripe.Checkout.SessionCreateParams.LineItem[]
    let mode: Stripe.Checkout.SessionCreateParams.Mode
    let metadata: Record<string, string>

    if (type === 'subscription') {
      // Handle subscription purchase
      // Requirement 8.4: Monthly subscriptions
      const plan = getSubscriptionPlan(packageId)

      if (!plan) {
        return NextResponse.json<ErrorResponse>(
          {
            error: {
              code: 'INVALID_PLAN',
              message: 'Invalid subscription plan',
              details: {
                field: 'packageId',
                value: packageId,
                suggestion: 'Select a valid subscription plan',
              },
            },
          },
          { status: 400 }
        )
      }

      if (!plan.stripePriceId) {
        return NextResponse.json<ErrorResponse>(
          {
            error: {
              code: 'STRIPE_PRICE_NOT_CONFIGURED',
              message: 'Stripe price ID not configured for this plan',
              details: {
                suggestion: 'Contact support to resolve this issue',
              },
            },
          },
          { status: 500 }
        )
      }

      lineItems = [
        {
          price: plan.stripePriceId,
          quantity: 1,
        },
      ]
      mode = 'subscription'
      metadata = {
        userId: user.id,
        packageId: packageId,
        type: 'subscription',
        monthlyCredits: plan.monthlyCredits.toString(),
      }
    } else {
      // Handle one-time credit package purchase
      // Requirement 8.3: Credit packages
      const creditPackage = getCreditPackage(packageId)

      if (!creditPackage) {
        return NextResponse.json<ErrorResponse>(
          {
            error: {
              code: 'INVALID_PACKAGE',
              message: 'Invalid credit package',
              details: {
                field: 'packageId',
                value: packageId,
                suggestion: 'Select a valid credit package',
              },
            },
          },
          { status: 400 }
        )
      }

      if (!creditPackage.stripePriceId) {
        return NextResponse.json<ErrorResponse>(
          {
            error: {
              code: 'STRIPE_PRICE_NOT_CONFIGURED',
              message: 'Stripe price ID not configured for this package',
              details: {
                suggestion: 'Contact support to resolve this issue',
              },
            },
          },
          { status: 500 }
        )
      }

      lineItems = [
        {
          price: creditPackage.stripePriceId,
          quantity: 1,
        },
      ]
      mode = 'payment'
      metadata = {
        userId: user.id,
        packageId: packageId,
        type: 'one-time',
        credits: creditPackage.credits.toString(),
      }
    }

    // Create Stripe Checkout session
    // Requirement 8.5: Integrate with Stripe for payment processing
    const appUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'

    const session = await stripe.checkout.sessions.create({
      customer_email: userData.email,
      line_items: lineItems,
      mode: mode,
      success_url: `${appUrl}/dashboard?payment=success&session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${appUrl}/dashboard?payment=cancelled`,
      metadata: metadata,
      allow_promotion_codes: true,
      billing_address_collection: 'auto',
    })

    if (!session.url) {
      return NextResponse.json<ErrorResponse>(
        {
          error: {
            code: 'CHECKOUT_SESSION_FAILED',
            message: 'Failed to create checkout session',
          },
        },
        { status: 500 }
      )
    }

    // Return checkout URL
    return NextResponse.json<PurchaseResponse>(
      {
        checkoutUrl: session.url,
        sessionId: session.id,
      },
      { status: 200 }
    )
  } catch (error) {
    console.error('Unexpected error:', error)

    // Handle Stripe-specific errors
    if (error instanceof Stripe.errors.StripeError) {
      return NextResponse.json<ErrorResponse>(
        {
          error: {
            code: 'STRIPE_ERROR',
            message: error.message,
            details: {
              suggestion: 'Please try again or contact support',
            },
          },
        },
        { status: 500 }
      )
    }

    return NextResponse.json<ErrorResponse>(
      {
        error: {
          code: 'INTERNAL_ERROR',
          message: 'An unexpected error occurred',
          details: {
            suggestion: 'Please try again or contact support',
          },
        },
      },
      { status: 500 }
    )
  }
}
