#!/usr/bin/env tsx

/**
 * Stripe Configuration Verification Script
 *
 * This script verifies that all required Stripe configuration is present
 * and validates the connection to Stripe API.
 *
 * Usage:
 *   npm run verify-stripe
 *   or
 *   tsx scripts/verify-stripe-config.ts
 */

import Stripe from 'stripe'
import { config } from 'dotenv'
import { resolve } from 'path'

// Load environment variables
config({ path: resolve(__dirname, '../.env.local') })

interface ConfigCheck {
  name: string
  key: string
  required: boolean
  present: boolean
  value?: string
}

interface VerificationResult {
  success: boolean
  checks: ConfigCheck[]
  errors: string[]
  warnings: string[]
}

const REQUIRED_ENV_VARS = [
  { name: 'Stripe Publishable Key', key: 'NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY', required: true },
  { name: 'Stripe Secret Key', key: 'STRIPE_SECRET_KEY', required: true },
  { name: 'Stripe Webhook Secret', key: 'STRIPE_WEBHOOK_SECRET', required: true },
  { name: 'Starter Pack Price ID', key: 'STRIPE_PRICE_STARTER_PACK', required: true },
  { name: 'Popular Pack Price ID', key: 'STRIPE_PRICE_POPULAR_PACK', required: true },
  { name: 'Pro Pack Price ID', key: 'STRIPE_PRICE_PRO_PACK', required: true },
  { name: 'Starter Monthly Price ID', key: 'STRIPE_PRICE_STARTER_MONTHLY', required: true },
  { name: 'Pro Monthly Price ID', key: 'STRIPE_PRICE_PRO_MONTHLY', required: true },
]

async function verifyStripeConfig(): Promise<VerificationResult> {
  const result: VerificationResult = {
    success: true,
    checks: [],
    errors: [],
    warnings: [],
  }

  console.log('🔍 Verifying Stripe Configuration...\n')

  // Check environment variables
  console.log('📋 Checking Environment Variables:')
  for (const envVar of REQUIRED_ENV_VARS) {
    const value = process.env[envVar.key]
    const present = !!value && value.trim() !== ''

    const check: ConfigCheck = {
      name: envVar.name,
      key: envVar.key,
      required: envVar.required,
      present,
      value: present ? maskValue(value!) : undefined,
    }

    result.checks.push(check)

    if (present) {
      console.log(`  ✅ ${envVar.name}: ${maskValue(value!)}`)
    } else {
      console.log(`  ❌ ${envVar.name}: NOT SET`)
      if (envVar.required) {
        result.errors.push(`Missing required environment variable: ${envVar.key}`)
        result.success = false
      } else {
        result.warnings.push(`Optional environment variable not set: ${envVar.key}`)
      }
    }
  }

  console.log()

  // Verify Stripe API connection
  const secretKey = process.env.STRIPE_SECRET_KEY
  if (secretKey && secretKey.trim() !== '') {
    console.log('🔌 Testing Stripe API Connection...')
    try {
      const stripe = new Stripe(secretKey, {
        apiVersion: '2026-01-28.clover',
      })

      // Test API connection by retrieving account info
      const account = await stripe.accounts.retrieve()
      console.log(`  ✅ Connected to Stripe account: ${account.id}`)
      console.log(`  📧 Email: ${account.email || 'N/A'}`)
      console.log(`  🌍 Country: ${account.country}`)
      console.log(`  💰 Currency: ${account.default_currency?.toUpperCase()}`)
      console.log()

      // Verify price IDs exist
      console.log('💵 Verifying Price IDs...')
      const priceIds = [
        { name: 'Starter Pack', key: 'STRIPE_PRICE_STARTER_PACK' },
        { name: 'Popular Pack', key: 'STRIPE_PRICE_POPULAR_PACK' },
        { name: 'Pro Pack', key: 'STRIPE_PRICE_PRO_PACK' },
        { name: 'Starter Monthly', key: 'STRIPE_PRICE_STARTER_MONTHLY' },
        { name: 'Pro Monthly', key: 'STRIPE_PRICE_PRO_MONTHLY' },
      ]

      for (const priceConfig of priceIds) {
        const priceId = process.env[priceConfig.key]
        if (priceId && priceId.trim() !== '') {
          try {
            const price = await stripe.prices.retrieve(priceId)
            const amount = price.unit_amount ? (price.unit_amount / 100).toFixed(2) : 'N/A'
            const currency = price.currency.toUpperCase()
            const type = price.type === 'recurring' ? 'Subscription' : 'One-time'
            console.log(`  ✅ ${priceConfig.name}: ${currency} ${amount} (${type})`)
          } catch (error) {
            console.log(`  ❌ ${priceConfig.name}: Invalid price ID`)
            result.errors.push(`Invalid price ID for ${priceConfig.name}: ${priceId}`)
            result.success = false
          }
        }
      }
      console.log()
    } catch (error) {
      console.log(`  ❌ Failed to connect to Stripe API`)
      if (error instanceof Error) {
        console.log(`  Error: ${error.message}`)
        result.errors.push(`Stripe API connection failed: ${error.message}`)
      }
      result.success = false
      console.log()
    }
  } else {
    console.log('⚠️  Skipping Stripe API connection test (no secret key)\n')
  }

  // Check webhook secret format
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET
  if (webhookSecret && webhookSecret.trim() !== '') {
    if (webhookSecret.startsWith('whsec_')) {
      console.log('✅ Webhook secret format is valid')
    } else {
      console.log('⚠️  Webhook secret should start with "whsec_"')
      result.warnings.push('Webhook secret format may be incorrect')
    }
  }

  return result
}

function maskValue(value: string): string {
  if (value.length <= 8) {
    return '***'
  }
  return `${value.substring(0, 8)}...${value.substring(value.length - 4)}`
}

function printSummary(result: VerificationResult) {
  console.log('\n' + '='.repeat(60))
  console.log('📊 VERIFICATION SUMMARY')
  console.log('='.repeat(60))

  if (result.success) {
    console.log('✅ All checks passed! Stripe is configured correctly.')
  } else {
    console.log('❌ Configuration incomplete. Please fix the errors below.')
  }

  if (result.errors.length > 0) {
    console.log('\n🚨 ERRORS:')
    result.errors.forEach((error, index) => {
      console.log(`  ${index + 1}. ${error}`)
    })
  }

  if (result.warnings.length > 0) {
    console.log('\n⚠️  WARNINGS:')
    result.warnings.forEach((warning, index) => {
      console.log(`  ${index + 1}. ${warning}`)
    })
  }

  console.log('\n' + '='.repeat(60))

  if (!result.success) {
    console.log('\n📖 Next Steps:')
    console.log('  1. Review the STRIPE_SETUP_GUIDE.md file')
    console.log('  2. Set missing environment variables in .env.local')
    console.log('  3. Create missing products/prices in Stripe Dashboard')
    console.log('  4. Run this script again to verify')
    console.log()
  }
}

// Run verification
verifyStripeConfig()
  .then((result) => {
    printSummary(result)
    process.exit(result.success ? 0 : 1)
  })
  .catch((error) => {
    console.error('❌ Verification script failed:', error)
    process.exit(1)
  })
