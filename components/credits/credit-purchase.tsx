'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { HelpText } from '@/components/ui/tooltip'
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { Check, Loader2, Sparkles } from 'lucide-react'
import {
  CREDIT_PACKAGES,
  SUBSCRIPTION_PLANS,
  type CreditPackage,
  type SubscriptionPlan,
} from '@/lib/credit-packages'

interface CreditPurchaseProps {
  onCancel?: () => void
}

type PurchaseType = 'one-time' | 'subscription'

/**
 * CreditPurchase Component
 *
 * Displays credit packages and subscription plans for purchase.
 * Integrates with Stripe Checkout for payment processing.
 *
 * Requirements: 8.3, 8.4, 8.5
 * Validates: Requirements 8.3, 8.4, 8.5
 */
export function CreditPurchase({ onCancel }: CreditPurchaseProps) {
  const [purchaseType, setPurchaseType] = useState<PurchaseType>('one-time')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handlePurchase = async (packageId: string, type: PurchaseType) => {
    setLoading(true)
    setError(null)

    try {
      // Requirement 8.5: Integrate with Stripe for payment processing
      const response = await fetch('/api/credits/purchase', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          packageId,
          type,
        }),
      })

      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.error?.message || 'Failed to create checkout session')
      }

      const data = await response.json()

      // Redirect to Stripe Checkout
      window.location.href = data.checkoutUrl
    } catch (err) {
      console.error('Purchase error:', err)
      setError(err instanceof Error ? err.message : 'An unexpected error occurred')
      setLoading(false)
    }
  }

  return (
    <div className="w-full max-w-6xl mx-auto p-4 md:p-6">
      <div className="mb-6 md:mb-8 text-center">
        <h2 className="text-2xl md:text-3xl font-bold text-slate-900 mb-2">Choose Your Plan</h2>
        <p className="text-sm md:text-base text-slate-600">
          Select a credit package or subscription that fits your needs
        </p>
      </div>

      {/* Requirement 15.5: Help text explaining credits */}
      <div className="max-w-2xl mx-auto mb-6">
        <HelpText>
          Each credit generates one professional product photo. 
          Subscriptions include monthly credits with rollover (up to 2x your monthly allocation). 
          Your first regeneration per image is always free.
        </HelpText>
      </div>

      {/* Purchase Type Toggle - Requirement 14.2: Touch-friendly toggle */}
      <div className="flex justify-center mb-6 md:mb-8">
        <div className="inline-flex rounded-lg border border-slate-200 p-1 bg-slate-50 w-full max-w-md sm:w-auto">
          <button
            onClick={() => setPurchaseType('one-time')}
            className={`flex-1 sm:flex-none px-4 md:px-6 py-3 md:py-2 rounded-md text-xs md:text-sm font-medium transition-colors ${
              purchaseType === 'one-time'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            One-Time Purchase
          </button>
          <button
            onClick={() => setPurchaseType('subscription')}
            className={`flex-1 sm:flex-none px-4 md:px-6 py-3 md:py-2 rounded-md text-xs md:text-sm font-medium transition-colors ${
              purchaseType === 'subscription'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Monthly Subscription
          </button>
        </div>
      </div>

      {error && (
        <div className="mb-4 md:mb-6 p-3 md:p-4 bg-red-50 border border-red-200 rounded-lg text-red-700 text-xs md:text-sm">
          {error}
        </div>
      )}

      {/* One-Time Packages - Requirement 14.1: Single column on mobile */}
      {purchaseType === 'one-time' && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 md:gap-6">
          {CREDIT_PACKAGES.map((pkg) => (
            <PackageCard
              key={pkg.id}
              package={pkg}
              onPurchase={() => handlePurchase(pkg.id, 'one-time')}
              loading={loading}
            />
          ))}
        </div>
      )}

      {/* Subscription Plans */}
      {purchaseType === 'subscription' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-6 max-w-4xl mx-auto">
          {SUBSCRIPTION_PLANS.map((plan) => (
            <SubscriptionCard
              key={plan.id}
              plan={plan}
              onPurchase={() => handlePurchase(plan.id, 'subscription')}
              loading={loading}
            />
          ))}
        </div>
      )}

      {onCancel && (
        <div className="mt-6 md:mt-8 text-center">
          <Button variant="ghost" onClick={onCancel} disabled={loading}>
            Cancel
          </Button>
        </div>
      )}
    </div>
  )
}

interface PackageCardProps {
  package: CreditPackage
  onPurchase: () => void
  loading: boolean
}

function PackageCard({ package: pkg, onPurchase, loading }: PackageCardProps) {
  const pricePerCredit = (pkg.priceUsd / pkg.credits).toFixed(2)

  return (
    <Card className={`relative ${pkg.popular ? 'border-2 border-slate-900 shadow-lg' : ''}`}>
      {pkg.popular && (
        <div className="absolute -top-3 left-1/2 -translate-x-1/2">
          <span className="inline-flex items-center gap-1 px-3 py-1 bg-slate-900 text-white text-xs font-semibold rounded-full">
            <Sparkles className="h-3 w-3" />
            Most Popular
          </span>
        </div>
      )}

      <CardHeader className="px-4 pt-6 md:px-6">
        <CardTitle className="text-lg md:text-xl">{pkg.name}</CardTitle>
        <CardDescription>
          <span className="text-2xl md:text-3xl font-bold text-slate-900">${pkg.priceUsd}</span>
          <span className="text-sm md:text-base text-slate-600 ml-2">one-time</span>
        </CardDescription>
      </CardHeader>

      <CardContent className="px-4 md:px-6">
        <div className="space-y-2 md:space-y-3">
          <div className="flex items-center gap-2">
            <Check className="h-4 w-4 md:h-5 md:w-5 text-green-600 flex-shrink-0" />
            <span className="text-xs md:text-sm text-slate-700">{pkg.credits} credits</span>
          </div>
          <div className="flex items-center gap-2">
            <Check className="h-4 w-4 md:h-5 md:w-5 text-green-600 flex-shrink-0" />
            <span className="text-xs md:text-sm text-slate-700">${pricePerCredit} per credit</span>
          </div>
          <div className="flex items-center gap-2">
            <Check className="h-4 w-4 md:h-5 md:w-5 text-green-600 flex-shrink-0" />
            <span className="text-xs md:text-sm text-slate-700">Never expires</span>
          </div>
          <div className="flex items-center gap-2">
            <Check className="h-4 w-4 md:h-5 md:w-5 text-green-600 flex-shrink-0" />
            <span className="text-xs md:text-sm text-slate-700">All AI models</span>
          </div>
        </div>
      </CardContent>

      <CardFooter className="px-4 pb-6 md:px-6">
        {/* Requirement 14.2: 44x44px minimum touch target */}
        <Button
          className="w-full h-11 md:h-10"
          onClick={onPurchase}
          disabled={loading}
          variant={pkg.popular ? 'default' : 'outline'}
        >
          {loading ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Processing...
            </>
          ) : (
            'Purchase Now'
          )}
        </Button>
      </CardFooter>
    </Card>
  )
}

interface SubscriptionCardProps {
  plan: SubscriptionPlan
  onPurchase: () => void
  loading: boolean
}

function SubscriptionCard({ plan, onPurchase, loading }: SubscriptionCardProps) {
  const pricePerCredit = (plan.priceUsd / plan.monthlyCredits).toFixed(2)

  return (
    <Card className="relative">
      <CardHeader className="px-4 pt-6 md:px-6">
        <CardTitle className="text-lg md:text-xl">{plan.name}</CardTitle>
        <CardDescription>
          <span className="text-2xl md:text-3xl font-bold text-slate-900">${plan.priceUsd}</span>
          <span className="text-sm md:text-base text-slate-600 ml-2">per month</span>
        </CardDescription>
      </CardHeader>

      <CardContent className="px-4 md:px-6">
        <div className="space-y-2 md:space-y-3">
          {plan.features.map((feature, index) => (
            <div key={index} className="flex items-center gap-2">
              <Check className="h-4 w-4 md:h-5 md:w-5 text-green-600 flex-shrink-0" />
              <span className="text-xs md:text-sm text-slate-700">{feature}</span>
            </div>
          ))}
          <div className="pt-2 border-t border-slate-200">
            <p className="text-xs md:text-sm text-slate-600">${pricePerCredit} per credit • Cancel anytime</p>
          </div>
        </div>
      </CardContent>

      <CardFooter className="px-4 pb-6 md:px-6">
        {/* Requirement 14.2: 44x44px minimum touch target */}
        <Button className="w-full h-11 md:h-10" onClick={onPurchase} disabled={loading}>
          {loading ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Processing...
            </>
          ) : (
            'Subscribe Now'
          )}
        </Button>
      </CardFooter>
    </Card>
  )
}
