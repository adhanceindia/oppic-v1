/**
 * Credit package definitions for purchase
 *
 * Requirements: 8.3, 8.4
 */

export interface CreditPackage {
  id: string
  name: string
  credits: number
  priceUsd: number
  priceInCents: number
  stripePriceId?: string // Will be set from environment variables
  popular?: boolean
}

export interface SubscriptionPlan {
  id: string
  name: string
  monthlyCredits: number
  priceUsd: number
  priceInCents: number
  stripePriceId?: string // Will be set from environment variables
  features: string[]
}

/**
 * One-time credit packages
 * Requirement 8.3: Offer packages: 10 credits for $8, 50 credits for $35, 150 credits for $90
 */
export const CREDIT_PACKAGES: CreditPackage[] = [
  {
    id: 'starter',
    name: 'Starter Pack',
    credits: 10,
    priceUsd: 8,
    priceInCents: 800,
    stripePriceId: process.env.STRIPE_PRICE_STARTER_PACK,
  },
  {
    id: 'popular',
    name: 'Popular Pack',
    credits: 50,
    priceUsd: 35,
    priceInCents: 3500,
    stripePriceId: process.env.STRIPE_PRICE_POPULAR_PACK,
    popular: true,
  },
  {
    id: 'pro',
    name: 'Pro Pack',
    credits: 150,
    priceUsd: 90,
    priceInCents: 9000,
    stripePriceId: process.env.STRIPE_PRICE_PRO_PACK,
  },
]

/**
 * Monthly subscription plans
 * Requirement 8.4: Offer subscriptions: Starter ($15/month for 20 credits) and Pro ($45/month for 75 credits)
 */
export const SUBSCRIPTION_PLANS: SubscriptionPlan[] = [
  {
    id: 'starter_monthly',
    name: 'Starter',
    monthlyCredits: 20,
    priceUsd: 15,
    priceInCents: 1500,
    stripePriceId: process.env.STRIPE_PRICE_STARTER_MONTHLY,
    features: [
      '20 credits per month',
      'Rollover up to 40 credits',
      'All AI models',
      'All poses and settings',
      'Email support',
    ],
  },
  {
    id: 'pro_monthly',
    name: 'Pro',
    monthlyCredits: 75,
    priceUsd: 45,
    priceInCents: 4500,
    stripePriceId: process.env.STRIPE_PRICE_PRO_MONTHLY,
    features: [
      '75 credits per month',
      'Rollover up to 150 credits',
      'All AI models',
      'All poses and settings',
      'Priority support',
      'Early access to new features',
    ],
  },
]

/**
 * Get a credit package by ID
 */
export function getCreditPackage(packageId: string): CreditPackage | undefined {
  return CREDIT_PACKAGES.find((pkg) => pkg.id === packageId)
}

/**
 * Get a subscription plan by ID
 */
export function getSubscriptionPlan(planId: string): SubscriptionPlan | undefined {
  return SUBSCRIPTION_PLANS.find((plan) => plan.id === planId)
}

/**
 * Get all available credit packages
 */
export function getAllCreditPackages(): CreditPackage[] {
  return CREDIT_PACKAGES
}

/**
 * Get all available subscription plans
 */
export function getAllSubscriptionPlans(): SubscriptionPlan[] {
  return SUBSCRIPTION_PLANS
}
