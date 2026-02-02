import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

interface ErrorResponse {
  error: {
    code: string
    message: string
    details?: {
      field?: string
      value?: string | number
      constraint?: string
      suggestion?: string
    }
  }
}

interface CreditTransaction {
  id: string
  transactionType: 'purchase' | 'usage' | 'refund' | 'bonus' | 'subscription'
  amount: number
  description: string
  stripePaymentId: string | null
  generationId: string | null
  createdAt: string
}

interface CreditsResponse {
  balance: number
  transactions: CreditTransaction[]
}

/**
 * GET /api/credits
 *
 * Returns the user's current credit balance and transaction history.
 *
 * Requirements: 8.1, 8.8
 * Validates: Requirements 8.1, 8.8
 */
export async function GET(request: NextRequest) {
  try {
    // Get authenticated user
    const supabase = await createClient()
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser()

    if (authError || !user) {
      return NextResponse.json<ErrorResponse>(
        {
          error: {
            code: 'UNAUTHORIZED',
            message: 'Authentication required',
          },
        },
        { status: 401 }
      )
    }

    // Get user's current credit balance
    const { data: userData, error: userError } = await supabase
      .from('users')
      .select('credit_balance')
      .eq('id', user.id)
      .single()

    if (userError || !userData) {
      return NextResponse.json<ErrorResponse>(
        {
          error: {
            code: 'USER_NOT_FOUND',
            message: 'User account not found',
          },
        },
        { status: 404 }
      )
    }

    // Get transaction history (RLS automatically filters to user's transactions)
    // Requirement 8.8: Display all credit purchases and usage
    const { data: transactions, error: transactionsError } = await supabase
      .from('credit_transactions')
      .select(
        'id, transaction_type, amount, description, stripe_payment_id, generation_id, created_at'
      )
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
      .limit(100) // Limit to last 100 transactions for performance

    if (transactionsError) {
      console.error('Error fetching transactions:', transactionsError)
      return NextResponse.json<ErrorResponse>(
        {
          error: {
            code: 'TRANSACTIONS_FETCH_FAILED',
            message: 'Failed to fetch transaction history',
          },
        },
        { status: 500 }
      )
    }

    // Transform transactions to match API response format
    const formattedTransactions: CreditTransaction[] = (transactions || []).map((tx) => ({
      id: tx.id,
      transactionType: tx.transaction_type as CreditTransaction['transactionType'],
      amount: tx.amount,
      description: tx.description || '',
      stripePaymentId: tx.stripe_payment_id,
      generationId: tx.generation_id,
      createdAt: tx.created_at,
    }))

    // Return credit balance and transaction history
    // Requirement 8.1: Display credit balance in header at all times
    return NextResponse.json<CreditsResponse>(
      {
        balance: userData.credit_balance,
        transactions: formattedTransactions,
      },
      { status: 200 }
    )
  } catch (error) {
    console.error('Unexpected error:', error)
    return NextResponse.json<ErrorResponse>(
      {
        error: {
          code: 'INTERNAL_ERROR',
          message: 'An unexpected error occurred',
          details: {
            suggestion: 'Please try again or contact support',
          },
        },
      },
      { status: 500 }
    )
  }
}
