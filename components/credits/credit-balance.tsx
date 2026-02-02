'use client'

import { useEffect, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Tooltip } from '@/components/ui/tooltip'
import { Coins, AlertCircle } from 'lucide-react'

interface CreditBalanceProps {
  onPurchaseClick?: () => void
  className?: string
}

/**
 * CreditBalance Component
 *
 * Displays the user's current credit balance in the header.
 * Shows a warning when credits fall below 3.
 *
 * Requirements: 8.1, 8.2
 * Validates: Requirements 8.1, 8.2
 */
export function CreditBalance({ onPurchaseClick, className = '' }: CreditBalanceProps) {
  const [balance, setBalance] = useState<number | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    fetchBalance()

    // Refresh balance every 30 seconds
    const interval = setInterval(fetchBalance, 30000)
    return () => clearInterval(interval)
  }, [])

  const fetchBalance = async () => {
    try {
      const response = await fetch('/api/credits')

      if (!response.ok) {
        throw new Error('Failed to fetch credit balance')
      }

      const data = await response.json()
      setBalance(data.balance)
      setError(null)
    } catch (err) {
      console.error('Error fetching credit balance:', err)
      setError('Failed to load balance')
    } finally {
      setLoading(false)
    }
  }

  // Requirement 8.2: Display warning when balance falls below 3
  const showWarning = balance !== null && balance < 3

  if (loading) {
    return (
      <div className={`flex items-center gap-2 ${className}`}>
        <Coins className="h-5 w-5 text-slate-400 animate-pulse" />
        <span className="text-sm text-slate-400">Loading...</span>
      </div>
    )
  }

  if (error) {
    return (
      <div className={`flex items-center gap-2 ${className}`}>
        <AlertCircle className="h-5 w-5 text-red-500" />
        <span className="text-sm text-red-500">{error}</span>
      </div>
    )
  }

  return (
    <div className={`flex items-center gap-3 ${className}`}>
      {/* Requirement 15.4: Tooltip explaining credits */}
      <Tooltip 
        content="Credits are used to generate images. Each generation costs 1 credit. Your first regeneration per image is free."
        position="bottom"
      >
        <div className="flex items-center gap-2 cursor-help">
          <Coins className={`h-5 w-5 ${showWarning ? 'text-amber-500' : 'text-slate-700'}`} />
          <div className="flex flex-col">
            <span
              className={`text-sm font-semibold ${showWarning ? 'text-amber-600' : 'text-slate-900'}`}
            >
              {balance} {balance === 1 ? 'Credit' : 'Credits'}
            </span>
            {showWarning && (
              <span className="text-xs text-amber-600 flex items-center gap-1">
                <AlertCircle className="h-3 w-3" />
                Low balance
              </span>
            )}
          </div>
        </div>
      </Tooltip>

      <Tooltip
        content={showWarning ? "You're running low on credits. Purchase more to continue generating images." : "Purchase credit packages or subscribe for monthly credits"}
        position="bottom"
      >
        <Button
          size="sm"
          variant={showWarning ? 'default' : 'outline'}
          onClick={onPurchaseClick}
          className={showWarning ? 'bg-amber-500 hover:bg-amber-600' : ''}
        >
          Buy Credits
        </Button>
      </Tooltip>
    </div>
  )
}
