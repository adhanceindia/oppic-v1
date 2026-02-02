# Stripe Payment Integration

This document describes the Stripe payment integration for the oppic.io credit system.

## Overview

The Stripe integration handles:

- **One-time credit purchases**: Users can buy credit packages
- **Monthly subscriptions**: Recurring billing with automatic credit allocation
- **Webhook processing**: Automatic credit addition on successful payments
- **Subscription management**: Credit rollover with 2x monthly allocation cap

## Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                         Client                                   │
│  ┌──────────────────────────────────────────────────────────┐   │
│  │  Credit Purchase UI                                       │   │
│  │  - Package selection                                      │   │
│  │  - Stripe Checkout redirect                               │   │
│  └──────────────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────────────┘
                              │
                              ▼ POST /api/credits/purchase
┌─────────────────────────────────────────────────────────────────┐
│                    Next.js API Routes                            │
│  ┌──────────────────────────────────────────────────────────┐   │
│  │  POST /api/credits/purchase                              │   │
│  │  - Validate user authentication                          │   │
│  │  - Validate package/plan ID                              │   │
│  │  - Create Stripe Checkout session                        │   │
│  │  - Return checkout URL                                   │   │
│  └──────────────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────────────┘
                              │
                              ▼ Redirect to Stripe Checkout
┌─────────────────────────────────────────────────────────────────┐
│                      Stripe Checkout                             │
│  - Collect payment information                                   │
│  - Process payment                                               │
│  - Redirect back to app                                          │
└─────────────────────────────────────────────────────────────────┘
                              │
                              ▼ Webhook events
┌─────────────────────────────────────────────────────────────────┐
│                    Webhook Handler                               │
│  ┌──────────────────────────────────────────────────────────┐   │
│  │  POST /api/credits/webhook                               │   │
│  │  - Verify webhook signature                              │   │
│  │  - Handle checkout.session.completed                     │   │
│  │  - Handle invoice.payment_succeeded                      │   │
│  │  - Handle invoice.payment_failed                         │   │
│  │  - Handle customer.subscription.deleted                  │   │
│  └──────────────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────────────┘
                              │
                              ▼ Add credits
┌─────────────────────────────────────────────────────────────────┐
│                      Database                                    │
│  - Create credit_transaction record                              │
│  - Trigger updates user credit_balance                           │
│  - Transaction history maintained                                │
└─────────────────────────────────────────────────────────────────┘
```

## API Endpoints

### POST /api/credits/purchase

Creates a Stripe Checkout session for credit purchase.

**Request:**

```typescript
{
  packageId: string,      // 'starter', 'popular', 'pro', 'starter_monthly', 'pro_monthly'
  type?: 'one-time' | 'subscription'  // Default: 'one-time'
}
```

**Response:**

```typescript
{
  checkoutUrl: string,    // Stripe Checkout URL
  sessionId: string       // Checkout session ID
}
```

**Error Responses:**

- `401 UNAUTHORIZED`: User not authenticated
- `400 MISSING_PACKAGE_ID`: Package ID not provided
- `400 INVALID_PACKAGE`: Invalid credit package ID
- `400 INVALID_PLAN`: Invalid subscription plan ID
- `500 STRIPE_PRICE_NOT_CONFIGURED`: Stripe price ID not set
- `500 CHECKOUT_SESSION_FAILED`: Failed to create checkout session

### POST /api/credits/webhook

Handles Stripe webhook events.

**Headers:**

- `stripe-signature`: Webhook signature for verification

**Events Handled:**

- `checkout.session.completed`: One-time purchase completed
- `invoice.payment_succeeded`: Subscription payment succeeded
- `invoice.payment_failed`: Subscription payment failed
- `customer.subscription.deleted`: Subscription cancelled

**Response:**

```typescript
{
  received: boolean
}
```

**Error Responses:**

- `400 MISSING_SIGNATURE`: Stripe signature header missing
- `400 INVALID_SIGNATURE`: Invalid webhook signature
- `500 WEBHOOK_ERROR`: Failed to process webhook

## Credit Packages

### One-Time Packages

| Package ID | Name         | Credits | Price  | Stripe Price ID Env Var     |
| ---------- | ------------ | ------- | ------ | --------------------------- |
| `starter`  | Starter Pack | 10      | $8.00  | `STRIPE_PRICE_STARTER_PACK` |
| `popular`  | Popular Pack | 50      | $35.00 | `STRIPE_PRICE_POPULAR_PACK` |
| `pro`      | Pro Pack     | 150     | $90.00 | `STRIPE_PRICE_PRO_PACK`     |

### Subscription Plans

| Plan ID           | Name    | Monthly Credits | Price  | Rollover Cap | Stripe Price ID Env Var        |
| ----------------- | ------- | --------------- | ------ | ------------ | ------------------------------ |
| `starter_monthly` | Starter | 20              | $15.00 | 40           | `STRIPE_PRICE_STARTER_MONTHLY` |
| `pro_monthly`     | Pro     | 75              | $45.00 | 150          | `STRIPE_PRICE_PRO_MONTHLY`     |

## Webhook Event Handling

### checkout.session.completed

Triggered when a one-time purchase is completed.

**Flow:**

1. Extract metadata from session (userId, packageId, credits)
2. Validate package ID
3. Create credit transaction record
4. Database trigger updates user balance
5. Log success

**Metadata:**

```typescript
{
  userId: string,
  packageId: string,
  type: 'one-time',
  credits: string
}
```

### invoice.payment_succeeded

Triggered when a subscription payment succeeds (monthly renewal).

**Flow:**

1. Retrieve subscription from invoice
2. Extract metadata (userId, packageId)
3. Get current user balance
4. Calculate credits to add with rollover cap
5. Create credit transaction record
6. Database trigger updates user balance
7. Log success

**Rollover Logic:**

```typescript
const maxBalance = monthlyCredits * 2
const creditsToAdd = Math.min(monthlyCredits, maxBalance - currentBalance)
```

**Example:**

- Starter plan: 20 credits/month, cap at 40
- User has 35 credits
- Add min(20, 40 - 35) = 5 credits
- New balance: 40 (at cap)

### invoice.payment_failed

Triggered when a subscription payment fails.

**Flow:**

1. Log payment failure
2. (Future) Send notification to user
3. No credits added

### customer.subscription.deleted

Triggered when a subscription is cancelled.

**Flow:**

1. Log subscription cancellation
2. Credits remain in account
3. No more monthly credit additions

## Security

### Webhook Signature Verification

All webhook requests are verified using Stripe's signature verification:

```typescript
const signature = request.headers.get('stripe-signature')
const event = stripe.webhooks.constructEvent(body, signature, webhookSecret)
```

This prevents:

- Unauthorized webhook calls
- Replay attacks
- Man-in-the-middle attacks

### Environment Variables

Sensitive keys are stored in environment variables:

- `STRIPE_SECRET_KEY`: Server-side only, never exposed to client
- `STRIPE_WEBHOOK_SECRET`: Used for webhook verification
- `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY`: Client-side, safe to expose

### HTTPS Required

Webhook endpoints must use HTTPS in production for security.

## Testing

### Local Testing with Stripe CLI

1. Install Stripe CLI:

   ```bash
   brew install stripe/stripe-cli/stripe
   ```

2. Login to Stripe:

   ```bash
   stripe login
   ```

3. Forward webhooks to local server:

   ```bash
   stripe listen --forward-to localhost:3000/api/credits/webhook
   ```

4. Trigger test events:
   ```bash
   stripe trigger checkout.session.completed
   stripe trigger invoice.payment_succeeded
   ```

### Test Cards

Use these test cards in Stripe Checkout:

| Card Number           | Description        |
| --------------------- | ------------------ |
| `4242 4242 4242 4242` | Successful payment |
| `4000 0000 0000 0002` | Card declined      |
| `4000 0000 0000 9995` | Insufficient funds |

### Running Tests

```bash
# Run all tests
npm test

# Run Stripe webhook tests specifically
npm test tests/api/stripe-webhook.test.ts

# Verify Stripe configuration
npm run verify-stripe
```

## Monitoring

### Stripe Dashboard

Monitor payments in the Stripe Dashboard:

- **Payments**: View all successful/failed payments
- **Subscriptions**: View active subscriptions
- **Webhooks**: View webhook delivery status and logs
- **Logs**: View API request logs

### Application Logs

Webhook events are logged:

```typescript
console.log(`Added ${credits} credits to user ${userId}`)
console.error('Webhook signature verification failed:', err)
```

### Error Tracking

Errors are logged to console and should be sent to Sentry in production.

## Troubleshooting

### Credits Not Added After Payment

1. Check Stripe Dashboard → Webhooks for delivery status
2. Check webhook endpoint logs for errors
3. Verify webhook signature is correct
4. Check database for transaction records
5. Verify database triggers are working

### Webhook Signature Verification Fails

1. Ensure `STRIPE_WEBHOOK_SECRET` matches webhook endpoint secret
2. Check you're using correct mode (test vs live)
3. Verify webhook endpoint URL is correct
4. Check HTTPS is enabled in production

### Price ID Not Found

1. Verify price IDs in Stripe Dashboard
2. Check environment variables are set correctly
3. Ensure you're using correct mode (test vs live)
4. Run `npm run verify-stripe` to check configuration

### Subscription Credits Not Rolling Over

1. Check `invoice.payment_succeeded` webhook handler
2. Verify rollover logic (2x monthly allocation cap)
3. Check database for subscription transactions
4. Verify user's current balance

## Production Deployment

### Checklist

- [ ] Switch to Stripe live mode
- [ ] Create live products and prices
- [ ] Get live API keys
- [ ] Create production webhook endpoint
- [ ] Update environment variables with live values
- [ ] Test with real payment (small amount)
- [ ] Monitor webhook delivery
- [ ] Set up error alerts
- [ ] Enable HTTPS
- [ ] Test subscription billing cycle

### Environment Variables

Production environment must have:

```bash
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=pk_live_...
STRIPE_SECRET_KEY=sk_live_...
STRIPE_WEBHOOK_SECRET=whsec_...
STRIPE_PRICE_STARTER_PACK=price_...
STRIPE_PRICE_POPULAR_PACK=price_...
STRIPE_PRICE_PRO_PACK=price_...
STRIPE_PRICE_STARTER_MONTHLY=price_...
STRIPE_PRICE_PRO_MONTHLY=price_...
```

## Requirements Validated

This implementation validates the following requirements:

- **8.3**: Credit packages (10/$8, 50/$35, 150/$90) ✅
- **8.4**: Monthly subscriptions (Starter $15/20 credits, Pro $45/75 credits) ✅
- **8.5**: Stripe integration for payment processing ✅
- **8.6**: Immediate credit addition after payment confirmation ✅
- **8.7**: Confirmation email (to be implemented with notification system) ⏳
- **8.9**: Subscription credit rollover with 2x cap ✅

## Future Enhancements

1. **Email Notifications**: Send confirmation emails after purchases
2. **Invoice Generation**: Generate PDF invoices for purchases
3. **Refund Handling**: Implement refund webhook handling
4. **Promo Codes**: Support Stripe promotion codes
5. **Usage Analytics**: Track credit usage patterns
6. **Subscription Management UI**: Allow users to manage subscriptions
7. **Payment Method Management**: Allow users to update payment methods

## References

- [Stripe Documentation](https://stripe.com/docs)
- [Stripe Checkout](https://stripe.com/docs/payments/checkout)
- [Stripe Webhooks](https://stripe.com/docs/webhooks)
- [Stripe Testing](https://stripe.com/docs/testing)
- [Stripe CLI](https://stripe.com/docs/stripe-cli)
