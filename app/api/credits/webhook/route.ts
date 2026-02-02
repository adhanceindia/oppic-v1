import { NextRequest, NextResponse } from 'next/server'
import Stripe from 'stripe'
import { createServiceRoleClient } from '@/lib/supabase/service-role'
import { getCreditPackage, getSubscriptionPlan } from '@/lib/credit-packages'

interface ErrorResponse {
  error: {
    code: string
    message: string
  }
}

// Initialize Stripe
const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, {
  apiVersion: '2026-01-28.clover',
})

const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET!

/**
 * POST /api/credits/webhook
 *
 * Handles Stripe webhook events for payment processing.
 *
 * Requirements: 8.5, 8.6, 8.7, 8.9
 * Validates: Requirements 8.5, 8.6, 8.7, 8.9
 */
export async function POST(request: NextRequest) {
  try {
    // Get the raw body for signature verification
    const body = await request.text()
    const signature = request.headers.get('stripe-signature')

    if (!signature) {
      return NextResponse.json<ErrorResponse>(
        {
          error: {
            code: 'MISSING_SIGNATURE',
            message: 'Missing Stripe signature header',
          },
        },
        { status: 400 }
      )
    }

    // Verify webhook signature
    // Requirement 8.5: Implement webhook signature verification
    let event: Stripe.Event

    try {
      event = stripe.webhooks.constructEvent(body, signature, webhookSecret)
    } catch (err) {
      console.error('Webhook signature verification failed:', err)
      return NextResponse.json<ErrorResponse>(
        {
          error: {
            code: 'INVALID_SIGNATURE',
            message: 'Invalid webhook signature',
          },
        },
        { status: 400 }
      )
    }

    // Handle the event
    switch (event.type) {
      case 'checkout.session.completed':
        await handleCheckoutSessionCompleted(event.data.object as Stripe.Checkout.Session)
        break

      case 'invoice.payment_succeeded':
        await handleInvoicePaymentSucceeded(event.data.object as Stripe.Invoice)
        break

      case 'invoice.payment_failed':
        await handleInvoicePaymentFailed(event.data.object as Stripe.Invoice)
        break

      case 'customer.subscription.deleted':
        await handleSubscriptionDeleted(event.data.object as Stripe.Subscription)
        break

      default:
        console.log(`Unhandled event type: ${event.type}`)
    }

    return NextResponse.json({ received: true }, { status: 200 })
  } catch (error) {
    console.error('Webhook error:', error)
    return NextResponse.json<ErrorResponse>(
      {
        error: {
          code: 'WEBHOOK_ERROR',
          message: 'Failed to process webhook',
        },
      },
      { status: 500 }
    )
  }
}

/**
 * Handle successful checkout session completion
 * Requirement 8.6: Add credits immediately after payment confirmation
 */
async function handleCheckoutSessionCompleted(session: Stripe.Checkout.Session) {
  const supabase = createServiceRoleClient()

  const userId = session.metadata?.userId
  const packageId = session.metadata?.packageId
  const type = session.metadata?.type

  if (!userId || !packageId || !type) {
    console.error('Missing metadata in checkout session:', session.id)
    return
  }

  // Handle one-time credit purchase
  if (type === 'one-time') {
    const creditPackage = getCreditPackage(packageId)

    if (!creditPackage) {
      console.error('Invalid package ID:', packageId)
      return
    }

    // Create credit transaction (trigger will update balance)
    // Requirement 8.6: Add credits to account immediately
    const { error } = await supabase.from('credit_transactions').insert({
      user_id: userId,
      transaction_type: 'purchase',
      amount: creditPackage.credits,
      description: `Purchased ${creditPackage.name} (${creditPackage.credits} credits)`,
      stripe_payment_id: session.payment_intent as string,
    })

    if (error) {
      console.error('Failed to create credit transaction:', error)
      return
    }

    console.log(`Added ${creditPackage.credits} credits to user ${userId}`)
  }

  // Handle subscription - credits will be added via invoice.payment_succeeded
  else if (type === 'subscription') {
    console.log(`Subscription created for user ${userId}`)
  }
}

/**
 * Handle successful invoice payment (for subscriptions)
 * Requirement 8.9: Add monthly credits with rollover
 */
/**
 * Handle successful invoice payment (for subscriptions)
 * Requirement 8.9: Add monthly credits with rollover
 */
async function handleInvoicePaymentSucceeded(invoice: Stripe.Invoice) {
  const supabase = createServiceRoleClient()

  // Only process subscription invoices
  // @ts-ignore - Stripe types may vary by version
  if (!invoice.subscription || typeof invoice.subscription !== 'string') {
    return
  }

  // @ts-ignore - Stripe types may vary by version
  const subscription = await stripe.subscriptions.retrieve(invoice.subscription)
  const userId = subscription.metadata?.userId
  const packageId = subscription.metadata?.packageId

  if (!userId || !packageId) {
    console.error('Missing metadata in subscription:', subscription.id)
    return
  }

  const plan = getSubscriptionPlan(packageId)

  if (!plan) {
    console.error('Invalid plan ID:', packageId)
    return
  }

  // Get current credit balance
  const { data: userData, error: userError } = await supabase
    .from('users')
    .select('credit_balance')
    .eq('id', userId)
    .single()

  if (userError || !userData) {
    console.error('Failed to fetch user:', userError)
    return
  }

  // Calculate credits to add with rollover cap
  // Requirement 8.9: Credits roll over with 2x monthly allocation cap
  const maxBalance = plan.monthlyCredits * 2
  const currentBalance = userData.credit_balance
  const creditsToAdd = Math.min(plan.monthlyCredits, maxBalance - currentBalance)

  if (creditsToAdd <= 0) {
    console.log(`User ${userId} already at max balance (${currentBalance}/${maxBalance})`)
    return
  }

  // Get payment intent ID
  // @ts-ignore - Stripe types may vary by version
  const paymentIntentId =
    typeof invoice.payment_intent === 'string'
      ? // @ts-ignore
        invoice.payment_intent
      : // @ts-ignore
        invoice.payment_intent?.id || null

  // Create credit transaction
  const { error } = await supabase.from('credit_transactions').insert({
    user_id: userId,
    transaction_type: 'subscription',
    amount: creditsToAdd,
    description: `Monthly subscription credits (${plan.name} plan)`,
    stripe_payment_id: paymentIntentId,
  })

  if (error) {
    console.error('Failed to create subscription credit transaction:', error)
    return
  }

  console.log(`Added ${creditsToAdd} subscription credits to user ${userId}`)
}

/**
 * Handle failed invoice payment
 */
async function handleInvoicePaymentFailed(invoice: Stripe.Invoice) {
  console.error('Invoice payment failed:', invoice.id)
  // TODO: Send notification to user about failed payment
  // This will be implemented in the notification system
}

/**
 * Handle subscription deletion
 */
async function handleSubscriptionDeleted(subscription: Stripe.Subscription) {
  const userId = subscription.metadata?.userId

  if (!userId) {
    console.error('Missing userId in subscription metadata:', subscription.id)
    return
  }

  console.log(`Subscription deleted for user ${userId}`)
  // Credits remain in account, just no more monthly additions
  // TODO: Update user's plan_tier in database if needed
}
