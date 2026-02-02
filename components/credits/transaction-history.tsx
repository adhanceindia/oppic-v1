'use client'

import { useEffect, useState } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { ArrowDownCircle, ArrowUpCircle, Loader2, Receipt } from 'lucide-react'

interface CreditTransaction {
  id: string
  transactionType: 'purchase' | 'usage' | 'refund' | 'bonus' | 'subscription'
  amount: number
  description: string
  stripePaymentId: string | null
  generationId: string | null
  createdAt: string
}

/**
 * TransactionHistory Component
 *
 * Displays the user's credit transaction history.
 * Shows all credit purchases and usage events.
 *
 * Requirements: 8.8
 * Validates: Requirements 8.8
 */
export function TransactionHistory() {
  const [transactions, setTransactions] = useState<CreditTransaction[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    fetchTransactions()
  }, [])

  const fetchTransactions = async () => {
    try {
      const response = await fetch('/api/credits')

      if (!response.ok) {
        throw new Error('Failed to fetch transaction history')
      }

      const data = await response.json()
      setTransactions(data.transactions || [])
      setError(null)
    } catch (err) {
      console.error('Error fetching transactions:', err)
      setError('Failed to load transaction history')
    } finally {
      setLoading(false)
    }
  }

  if (loading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Transaction History</CardTitle>
          <CardDescription>Your credit purchases and usage</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-center py-8">
            <Loader2 className="h-8 w-8 animate-spin text-slate-400" />
          </div>
        </CardContent>
      </Card>
    )
  }

  if (error) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Transaction History</CardTitle>
          <CardDescription>Your credit purchases and usage</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="text-center py-8 text-red-600">{error}</div>
        </CardContent>
      </Card>
    )
  }

  if (transactions.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Transaction History</CardTitle>
          <CardDescription>Your credit purchases and usage</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="text-center py-8 text-slate-500">
            <Receipt className="h-12 w-12 mx-auto mb-3 text-slate-300" />
            <p>No transactions yet</p>
            <p className="text-sm mt-1">Your credit purchases and usage will appear here</p>
          </div>
        </CardContent>
      </Card>
    )
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Transaction History</CardTitle>
        <CardDescription>Your credit purchases and usage</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="space-y-3">
          {transactions.map((transaction) => (
            <TransactionItem key={transaction.id} transaction={transaction} />
          ))}
        </div>
      </CardContent>
    </Card>
  )
}

interface TransactionItemProps {
  transaction: CreditTransaction
}

function TransactionItem({ transaction }: TransactionItemProps) {
  const isCredit = transaction.amount > 0
  const date = new Date(transaction.createdAt)
  const formattedDate = date.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })

  const getTransactionIcon = () => {
    if (isCredit) {
      return <ArrowUpCircle className="h-5 w-5 text-green-600" />
    }
    return <ArrowDownCircle className="h-5 w-5 text-slate-600" />
  }

  const getTransactionColor = () => {
    if (isCredit) {
      return 'text-green-600'
    }
    return 'text-slate-600'
  }

  const getTransactionTypeLabel = () => {
    switch (transaction.transactionType) {
      case 'purchase':
        return 'Purchase'
      case 'subscription':
        return 'Subscription'
      case 'usage':
        return 'Usage'
      case 'refund':
        return 'Refund'
      case 'bonus':
        return 'Bonus'
      default:
        return transaction.transactionType
    }
  }

  return (
    <div className="flex items-center justify-between p-4 border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors">
      <div className="flex items-center gap-3">
        {getTransactionIcon()}
        <div>
          <p className="font-medium text-slate-900">{transaction.description}</p>
          <div className="flex items-center gap-2 mt-1">
            <span className="text-xs text-slate-500">{formattedDate}</span>
            <span className="text-xs text-slate-400">•</span>
            <span className="text-xs text-slate-500">{getTransactionTypeLabel()}</span>
            {transaction.stripePaymentId && (
              <>
                <span className="text-xs text-slate-400">•</span>
                <span className="text-xs text-slate-500 font-mono">
                  {transaction.stripePaymentId.substring(0, 16)}...
                </span>
              </>
            )}
          </div>
        </div>
      </div>
      <div className={`text-lg font-semibold ${getTransactionColor()}`}>
        {isCredit ? '+' : ''}
        {transaction.amount}
      </div>
    </div>
  )
}
