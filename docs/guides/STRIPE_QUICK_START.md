# Stripe Integration Quick Start

## 🚀 5-Minute Setup

### 1. Get Stripe Keys (2 minutes)

1. Sign up at https://stripe.com
2. Go to **Developers** → **API keys**
3. Copy your keys

### 2. Add to .env.local (1 minute)

```bash
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=pk_test_...
STRIPE_SECRET_KEY=sk_test_...
STRIPE_WEBHOOK_SECRET=whsec_...
```

### 3. Create Products in Stripe (2 minutes)

Go to **Products** → **Add product** and create:

**One-Time Packages:**

- Starter Pack: $8 (10 credits) → Copy price ID
- Popular Pack: $35 (50 credits) → Copy price ID
- Pro Pack: $90 (150 credits) → Copy price ID

**Subscriptions:**

- Starter Monthly: $15/month (20 credits) → Copy price ID
- Pro Monthly: $45/month (75 credits) → Copy price ID

Add price IDs to `.env.local`:

```bash
STRIPE_PRICE_STARTER_PACK=price_...
STRIPE_PRICE_POPULAR_PACK=price_...
STRIPE_PRICE_PRO_PACK=price_...
STRIPE_PRICE_STARTER_MONTHLY=price_...
STRIPE_PRICE_PRO_MONTHLY=price_...
```

### 4. Test Locally

```bash
# Terminal 1: Start dev server
npm run dev

# Terminal 2: Forward webhooks
stripe listen --forward-to localhost:3000/api/credits/webhook

# Terminal 3: Verify config
npm run verify-stripe
```

### 5. Test Purchase

1. Go to your app
2. Try to purchase credits
3. Use test card: `4242 4242 4242 4242`
4. Check credits were added

## ✅ Verification Checklist

Run this command to verify everything is set up:

```bash
npm run verify-stripe
```

Should show:

- ✅ All environment variables set
- ✅ Connected to Stripe API
- ✅ All price IDs valid
- ✅ Webhook secret format correct

## 🧪 Test Cards

| Card                  | Result                |
| --------------------- | --------------------- |
| `4242 4242 4242 4242` | ✅ Success            |
| `4000 0000 0000 0002` | ❌ Declined           |
| `4000 0000 0000 9995` | ❌ Insufficient funds |

Use any future expiry, any CVC, any ZIP.

## 🔍 Troubleshooting

### Credits not added?

```bash
# Check webhook logs
stripe logs tail

# Check app logs
# Look for "Added X credits to user Y"
```

### Webhook signature fails?

```bash
# Get new webhook secret
stripe listen --forward-to localhost:3000/api/credits/webhook
# Copy the whsec_... and update .env.local
```

### Price ID not found?

```bash
# Verify price IDs in Stripe Dashboard
# Make sure you're in test mode
# Run: npm run verify-stripe
```

## 📚 Full Documentation

- **Setup Guide**: `STRIPE_SETUP_GUIDE.md` (detailed step-by-step)
- **Integration Docs**: `STRIPE_INTEGRATION.md` (architecture & API)
- **Tests**: `tests/api/stripe-webhook.test.ts`

## 🚢 Production Deployment

1. Switch to **Live mode** in Stripe
2. Create products again (in live mode)
3. Get live API keys (pk*live*..., sk*live*...)
4. Create production webhook endpoint
5. Update production environment variables
6. Test with real payment (small amount first!)

## 💡 Quick Commands

```bash
# Verify Stripe config
npm run verify-stripe

# Run webhook tests
npm test tests/api/stripe-webhook.test.ts

# Forward webhooks locally
stripe listen --forward-to localhost:3000/api/credits/webhook

# Trigger test events
stripe trigger checkout.session.completed
stripe trigger invoice.payment_succeeded

# View webhook logs
stripe logs tail
```

## 🎯 What's Implemented

✅ One-time credit purchases  
✅ Monthly subscriptions  
✅ Webhook signature verification  
✅ Automatic credit addition  
✅ Subscription rollover (2x cap)  
✅ Transaction history  
✅ Error handling

## 📞 Need Help?

1. Check `STRIPE_SETUP_GUIDE.md` for detailed instructions
2. Run `npm run verify-stripe` to diagnose issues
3. Check Stripe Dashboard → Webhooks for delivery logs
4. Review `STRIPE_INTEGRATION.md` for architecture details
