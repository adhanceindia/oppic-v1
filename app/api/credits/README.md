# Credits API

This directory contains the credit management API endpoints for the oppic.io platform.

## Endpoints

### GET /api/credits

Returns the user's current credit balance and transaction history.

**Authentication:** Required

**Response:**

```json
{
  "balance": 42,
  "transactions": [
    {
      "id": "uuid",
      "transactionType": "purchase",
      "amount": 50,
      "description": "Purchased Popular Pack (50 credits)",
      "stripePaymentId": "pi_xxx",
      "generationId": null,
      "createdAt": "2024-01-15T10:30:00Z"
    },
    {
      "id": "uuid",
      "transactionType": "usage",
      "amount": -1,
      "description": "Credit deduction for image generation",
      "stripePaymentId": null,
      "generationId": "uuid",
      "createdAt": "2024-01-15T11:00:00Z"
    }
  ]
}
```

**Requirements:** 8.1, 8.8

---

### POST /api/credits/purchase

Creates a Stripe Checkout session for credit purchase.

**Authentication:** Required

**Request Body:**

```json
{
  "packageId": "popular",
  "type": "one-time"
}
```

**Parameters:**

- `packageId` (required): ID of the credit package or subscription plan
  - One-time packages: `starter`, `popular`, `pro`
  - Subscriptions: `starter_monthly`, `pro_monthly`
- `type` (optional): `one-time` or `subscription` (default: `one-time`)

**Response:**

```json
{
  "checkoutUrl": "https://checkout.stripe.com/...",
  "sessionId": "cs_xxx"
}
```

**Requirements:** 8.3, 8.4, 8.5

---

### POST /api/credits/webhook

Handles Stripe webhook events for payment processing.

**Authentication:** Stripe signature verification

**Headers:**

- `stripe-signature`: Stripe webhook signature

**Handled Events:**

- `checkout.session.completed`: One-time credit purchase completed
- `invoice.payment_succeeded`: Subscription payment succeeded (monthly credits)
- `invoice.payment_failed`: Subscription payment failed
- `customer.subscription.deleted`: Subscription cancelled

**Response:**

```json
{
  "received": true
}
```

**Requirements:** 8.5, 8.6, 8.7, 8.9

---

## Credit Packages

### One-Time Packages

| Package ID | Name         | Credits | Price |
| ---------- | ------------ | ------- | ----- |
| `starter`  | Starter Pack | 10      | $8    |
| `popular`  | Popular Pack | 50      | $35   |
| `pro`      | Pro Pack     | 150     | $90   |

### Subscription Plans

| Plan ID           | Name    | Monthly Credits | Price     | Rollover Cap |
| ----------------- | ------- | --------------- | --------- | ------------ |
| `starter_monthly` | Starter | 20              | $15/month | 40 credits   |
| `pro_monthly`     | Pro     | 75              | $45/month | 150 credits  |

**Rollover:** Unused credits roll over to the next month, up to 2x the monthly allocation.

---

## Atomic Credit Operations

The credit system implements atomic operations with optimistic locking to prevent race conditions:

1. **Credit Deduction:** Uses database function `deduct_credits_for_generation` with row-level locking
2. **Credit Addition:** Uses database trigger `update_credit_balance_on_transaction` for automatic balance updates
3. **Insufficient Credits:** Transactions are rolled back if balance would go negative

---

## Environment Variables

Required environment variables:

```bash
# Stripe Configuration
STRIPE_SECRET_KEY=sk_test_xxx
STRIPE_WEBHOOK_SECRET=whsec_xxx
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=pk_test_xxx

# Stripe Price IDs (create in Stripe Dashboard)
STRIPE_PRICE_STARTER_PACK=price_xxx
STRIPE_PRICE_POPULAR_PACK=price_xxx
STRIPE_PRICE_PRO_PACK=price_xxx
STRIPE_PRICE_STARTER_MONTHLY=price_xxx
STRIPE_PRICE_PRO_MONTHLY=price_xxx

# Supabase
SUPABASE_SERVICE_ROLE_KEY=xxx
```

---

## Testing

### Test Credit Purchase Flow

1. Create a Stripe test account
2. Set up test price IDs in Stripe Dashboard
3. Use test card: `4242 4242 4242 4242`
4. Verify credits are added after successful payment

### Test Webhook Locally

Use Stripe CLI to forward webhooks:

```bash
stripe listen --forward-to localhost:3000/api/credits/webhook
stripe trigger checkout.session.completed
```

---

## Error Codes

| Code                          | Status | Description                     |
| ----------------------------- | ------ | ------------------------------- |
| `UNAUTHORIZED`                | 401    | Authentication required         |
| `USER_NOT_FOUND`              | 404    | User account not found          |
| `MISSING_PACKAGE_ID`          | 400    | Package ID not provided         |
| `INVALID_PACKAGE`             | 400    | Invalid credit package ID       |
| `INVALID_PLAN`                | 400    | Invalid subscription plan ID    |
| `STRIPE_PRICE_NOT_CONFIGURED` | 500    | Stripe price ID not set         |
| `CHECKOUT_SESSION_FAILED`     | 500    | Failed to create Stripe session |
| `STRIPE_ERROR`                | 500    | Stripe API error                |
| `MISSING_SIGNATURE`           | 400    | Missing webhook signature       |
| `INVALID_SIGNATURE`           | 400    | Invalid webhook signature       |
| `WEBHOOK_ERROR`               | 500    | Failed to process webhook       |
| `INTERNAL_ERROR`              | 500    | Unexpected server error         |

---

## Implementation Notes

- **RLS Policies:** Users can only view their own transactions
- **Service Role:** Webhook handler uses service role to bypass RLS
- **Idempotency:** Stripe webhooks may be sent multiple times; handle idempotently
- **Logging:** All credit operations are logged for audit trail
- **Security:** Webhook signature verification prevents unauthorized credit additions
