# Stripe Payment Integration Setup Guide

This guide walks through setting up Stripe payment processing for the oppic.io credit system.

## Overview

The credit system supports:

- **One-time credit packages**: 10 credits ($8), 50 credits ($35), 150 credits ($90)
- **Monthly subscriptions**: Starter ($15/month, 20 credits), Pro ($45/month, 75 credits)
- **Webhook handling**: Automatic credit addition on successful payment
- **Subscription management**: Monthly credit rollover with 2x cap

## Prerequisites

- Stripe account (sign up at https://stripe.com)
- Access to Stripe Dashboard
- Stripe CLI installed (for webhook testing)

## Step 1: Create Stripe Account and Get API Keys

### 1.1 Sign Up for Stripe

1. Go to https://stripe.com and create an account
2. Complete the account verification process
3. Navigate to the Stripe Dashboard

### 1.2 Get API Keys

1. In the Stripe Dashboard, go to **Developers** → **API keys**
2. You'll see two types of keys:
   - **Publishable key** (starts with `pk_test_` or `pk_live_`)
   - **Secret key** (starts with `sk_test_` or `sk_live_`)

3. Copy these keys and add them to your `.env.local` file:

```bash
# Stripe Configuration
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=pk_test_your_publishable_key_here
STRIPE_SECRET_KEY=sk_test_your_secret_key_here
```

**⚠️ Important**: Never commit your secret key to version control!

## Step 2: Create Products and Prices in Stripe

You need to create products and prices for each credit package and subscription plan.

### 2.1 Create One-Time Credit Packages

#### Starter Pack (10 credits - $8)

1. Go to **Products** → **Add product**
2. Fill in:
   - **Name**: Starter Pack - 10 Credits
   - **Description**: 10 image generation credits
   - **Pricing**: One-time payment
   - **Price**: $8.00 USD
3. Click **Save product**
4. Copy the **Price ID** (starts with `price_`)
5. Add to `.env.local`:

```bash
STRIPE_PRICE_STARTER_PACK=price_your_starter_pack_id_here
```

#### Popular Pack (50 credits - $35)

1. Go to **Products** → **Add product**
2. Fill in:
   - **Name**: Popular Pack - 50 Credits
   - **Description**: 50 image generation credits (most popular)
   - **Pricing**: One-time payment
   - **Price**: $35.00 USD
3. Click **Save product**
4. Copy the **Price ID**
5. Add to `.env.local`:

```bash
STRIPE_PRICE_POPULAR_PACK=price_your_popular_pack_id_here
```

#### Pro Pack (150 credits - $90)

1. Go to **Products** → **Add product**
2. Fill in:
   - **Name**: Pro Pack - 150 Credits
   - **Description**: 150 image generation credits (best value)
   - **Pricing**: One-time payment
   - **Price**: $90.00 USD
3. Click **Save product**
4. Copy the **Price ID**
5. Add to `.env.local`:

```bash
STRIPE_PRICE_PRO_PACK=price_your_pro_pack_id_here
```

### 2.2 Create Subscription Plans

#### Starter Monthly ($15/month - 20 credits)

1. Go to **Products** → **Add product**
2. Fill in:
   - **Name**: Starter Monthly Subscription
   - **Description**: 20 credits per month with rollover
   - **Pricing**: Recurring
   - **Billing period**: Monthly
   - **Price**: $15.00 USD
3. Click **Save product**
4. Copy the **Price ID**
5. Add to `.env.local`:

```bash
STRIPE_PRICE_STARTER_MONTHLY=price_your_starter_monthly_id_here
```

#### Pro Monthly ($45/month - 75 credits)

1. Go to **Products** → **Add product**
2. Fill in:
   - **Name**: Pro Monthly Subscription
   - **Description**: 75 credits per month with rollover (best for power users)
   - **Pricing**: Recurring
   - **Billing period**: Monthly
   - **Price**: $45.00 USD
3. Click **Save product**
4. Copy the **Price ID**
5. Add to `.env.local`:

```bash
STRIPE_PRICE_PRO_MONTHLY=price_your_pro_monthly_id_here
```

## Step 3: Configure Webhook Endpoint

Webhooks allow Stripe to notify your application when payments succeed or fail.

### 3.1 Set Up Webhook Endpoint in Stripe Dashboard

1. Go to **Developers** → **Webhooks**
2. Click **Add endpoint**
3. Fill in:
   - **Endpoint URL**: `https://your-domain.com/api/credits/webhook`
     - For local testing: Use Stripe CLI (see Step 3.2)
     - For production: Use your actual domain
   - **Description**: oppic.io credit webhook
4. Select events to listen to:
   - `checkout.session.completed`
   - `invoice.payment_succeeded`
   - `invoice.payment_failed`
   - `customer.subscription.deleted`
5. Click **Add endpoint**
6. Copy the **Signing secret** (starts with `whsec_`)
7. Add to `.env.local`:

```bash
STRIPE_WEBHOOK_SECRET=whsec_your_webhook_secret_here
```

### 3.2 Test Webhooks Locally with Stripe CLI

For local development, use the Stripe CLI to forward webhooks:

1. Install Stripe CLI: https://stripe.com/docs/stripe-cli
2. Login to Stripe CLI:
   ```bash
   stripe login
   ```
3. Forward webhooks to your local server:
   ```bash
   stripe listen --forward-to localhost:3000/api/credits/webhook
   ```
4. The CLI will output a webhook signing secret (starts with `whsec_`)
5. Use this secret in your `.env.local` for local testing

## Step 4: Verify Environment Variables

Your `.env.local` file should now have all Stripe configuration:

```bash
# Stripe Configuration
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=pk_test_...
STRIPE_SECRET_KEY=sk_test_...
STRIPE_WEBHOOK_SECRET=whsec_...

# Stripe Price IDs - One-time packages
STRIPE_PRICE_STARTER_PACK=price_...
STRIPE_PRICE_POPULAR_PACK=price_...
STRIPE_PRICE_PRO_PACK=price_...

# Stripe Price IDs - Subscriptions
STRIPE_PRICE_STARTER_MONTHLY=price_...
STRIPE_PRICE_PRO_MONTHLY=price_...
```

## Step 5: Test the Integration

### 5.1 Test One-Time Credit Purchase

1. Start your development server:

   ```bash
   cd oppic-app
   npm run dev
   ```

2. In another terminal, start Stripe webhook forwarding:

   ```bash
   stripe listen --forward-to localhost:3000/api/credits/webhook
   ```

3. Navigate to your app and attempt to purchase credits
4. Use Stripe test card: `4242 4242 4242 4242`
   - Any future expiry date
   - Any 3-digit CVC
   - Any ZIP code

5. Verify:
   - Checkout session is created
   - Payment succeeds
   - Webhook is received
   - Credits are added to user account

### 5.2 Test Subscription

1. Follow the same setup as above
2. Purchase a subscription plan
3. Use the same test card
4. Verify:
   - Subscription is created
   - Initial credits are added
   - Subscription shows as active

### 5.3 Test Webhook Events

Monitor the Stripe CLI output to see webhook events:

```bash
# You should see events like:
checkout.session.completed [evt_...]
invoice.payment_succeeded [evt_...]
```

Check your application logs to verify:

- Webhook signature verification passes
- Credits are added correctly
- Transactions are recorded

## Step 6: Testing Checklist

- [ ] Stripe API keys are configured
- [ ] All 3 one-time credit packages are created with price IDs
- [ ] Both subscription plans are created with price IDs
- [ ] Webhook endpoint is configured
- [ ] Webhook secret is set
- [ ] Local webhook forwarding works
- [ ] Test purchase completes successfully
- [ ] Credits are added to user account
- [ ] Transaction is recorded in database
- [ ] Test subscription creates recurring billing
- [ ] Subscription credits are added monthly

## Step 7: Production Deployment

When deploying to production:

1. **Switch to Live Mode** in Stripe Dashboard
2. **Create production products and prices** (repeat Step 2 in live mode)
3. **Get live API keys** (starts with `pk_live_` and `sk_live_`)
4. **Create production webhook endpoint** with your production URL
5. **Update environment variables** in your production environment:
   - Vercel: Project Settings → Environment Variables
   - Add all Stripe variables with live values
6. **Test with real payment methods** (small amounts first)

## Troubleshooting

### Webhook Signature Verification Fails

- Ensure `STRIPE_WEBHOOK_SECRET` matches the webhook endpoint secret
- Check that you're using the correct secret for test/live mode
- Verify the webhook endpoint URL is correct

### Credits Not Added After Payment

- Check webhook logs in Stripe Dashboard
- Verify webhook events are being received
- Check application logs for errors
- Ensure database triggers are working correctly

### Price ID Not Found

- Verify price IDs are copied correctly from Stripe Dashboard
- Ensure you're using the correct mode (test vs live)
- Check that environment variables are loaded correctly

### Subscription Credits Not Rolling Over

- Check the `invoice.payment_succeeded` webhook handler
- Verify the rollover logic (2x monthly allocation cap)
- Check database for subscription transactions

## Security Best Practices

1. **Never expose secret keys**: Keep `STRIPE_SECRET_KEY` server-side only
2. **Always verify webhook signatures**: Prevents unauthorized webhook calls
3. **Use HTTPS in production**: Required for webhook endpoints
4. **Implement idempotency**: Handle duplicate webhook events gracefully
5. **Log all transactions**: Maintain audit trail for debugging
6. **Monitor webhook failures**: Set up alerts in Stripe Dashboard

## Additional Resources

- [Stripe Documentation](https://stripe.com/docs)
- [Stripe Checkout](https://stripe.com/docs/payments/checkout)
- [Stripe Webhooks](https://stripe.com/docs/webhooks)
- [Stripe Testing](https://stripe.com/docs/testing)
- [Stripe CLI](https://stripe.com/docs/stripe-cli)

## Support

If you encounter issues:

1. Check Stripe Dashboard logs
2. Review application logs
3. Test with Stripe CLI
4. Contact Stripe support for payment-related issues
5. Check database for transaction records

---

**Requirements Validated:**

- 8.3: Credit packages configured
- 8.4: Subscription plans configured
- 8.5: Stripe integration complete
- 8.6: Webhook handling for credit addition
