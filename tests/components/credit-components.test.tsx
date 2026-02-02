import { describe, it, expect, beforeEach, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import { CreditBalance } from '@/components/credits/credit-balance'
import { TransactionHistory } from '@/components/credits/transaction-history'

/**
 * Basic component rendering tests for credit UI components
 *
 * Requirements: 8.1, 8.2, 8.8
 */

// Mock fetch for tests
global.fetch = vi.fn()

describe('Credit Components', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('CreditBalance', () => {
    it('should render loading state initially', () => {
      ;(global.fetch as any).mockImplementation(
        () => new Promise(() => {}) // Never resolves to keep loading state
      )

      render(<CreditBalance />)
      expect(screen.getByText('Loading...')).toBeInTheDocument()
    })

    it('should display credit balance when loaded', async () => {
      ;(global.fetch as any).mockResolvedValueOnce({
        ok: true,
        json: async () => ({ balance: 42, transactions: [] }),
      })

      render(<CreditBalance />)

      // Wait for balance to load
      const balance = await screen.findByText(/42/)
      expect(balance).toBeInTheDocument()
    })

    it('should show "Buy Credits" button', async () => {
      ;(global.fetch as any).mockResolvedValueOnce({
        ok: true,
        json: async () => ({ balance: 10, transactions: [] }),
      })

      render(<CreditBalance />)

      const button = await screen.findByText('Buy Credits')
      expect(button).toBeInTheDocument()
    })

    it('should show low balance warning when credits < 3', async () => {
      ;(global.fetch as any).mockResolvedValueOnce({
        ok: true,
        json: async () => ({ balance: 2, transactions: [] }),
      })

      render(<CreditBalance />)

      const warning = await screen.findByText('Low balance')
      expect(warning).toBeInTheDocument()
    })
  })

  describe('TransactionHistory', () => {
    it('should render loading state initially', () => {
      ;(global.fetch as any).mockImplementation(
        () => new Promise(() => {}) // Never resolves to keep loading state
      )

      render(<TransactionHistory />)
      expect(screen.getByText('Transaction History')).toBeInTheDocument()
    })

    it('should display empty state when no transactions', async () => {
      ;(global.fetch as any).mockResolvedValueOnce({
        ok: true,
        json: async () => ({ balance: 10, transactions: [] }),
      })

      render(<TransactionHistory />)

      const emptyMessage = await screen.findByText('No transactions yet')
      expect(emptyMessage).toBeInTheDocument()
    })

    it('should display transactions when available', async () => {
      const mockTransactions = [
        {
          id: '1',
          transactionType: 'purchase',
          amount: 50,
          description: 'Purchased Popular Pack (50 credits)',
          stripePaymentId: 'pi_123',
          generationId: null,
          createdAt: new Date().toISOString(),
        },
      ]

      ;(global.fetch as any).mockResolvedValueOnce({
        ok: true,
        json: async () => ({ balance: 50, transactions: mockTransactions }),
      })

      render(<TransactionHistory />)

      const transaction = await screen.findByText('Purchased Popular Pack (50 credits)')
      expect(transaction).toBeInTheDocument()
    })
  })
})
