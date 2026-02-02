import { CreditPurchase } from '@/components/credits'

/**
 * Credits Purchase Page
 *
 * Allows users to purchase credit packages or subscribe to monthly plans.
 *
 * Requirements: 8.3, 8.4, 8.5
 */
export default function CreditsPage() {
  return (
    <div className="min-h-screen bg-slate-50 py-12">
      <CreditPurchase />
    </div>
  )
}
