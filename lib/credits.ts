import { createServiceRoleClient } from '@/lib/supabase/service-role'

/**
 * Credit management utilities with atomic operations and optimistic locking
 *
 * Requirements: 8.6, 5.6
 */

export interface CreditDeductionResult {
  success: boolean
  newBalance: number
  transactionId?: string
  error?: string
}

/**
 * Atomically deduct credits from a user's account with optimistic locking
 *
 * This function uses the database function `deduct_credits_for_generation`
 * which implements row-level locking to prevent race conditions.
 *
 * Requirement 5.6: Atomic credit operations with optimistic locking
 * Requirement 8.6: Immediate credit deduction
 *
 * @param userId - The user's ID
 * @param generationId - The generation ID for tracking
 * @param creditsToDeduct - Number of credits to deduct (default: 1)
 * @returns Result object with success status and new balance
 */
export async function deductCreditsForGeneration(
  userId: string,
  generationId: string,
  creditsToDeduct: number = 1
): Promise<CreditDeductionResult> {
  const supabase = createServiceRoleClient()

  try {
    // Call the database function that implements optimistic locking
    const { data, error } = await supabase.rpc('deduct_credits_for_generation', {
      p_user_id: userId,
      p_generation_id: generationId,
      p_credits_to_deduct: creditsToDeduct,
    })

    if (error) {
      console.error('Credit deduction error:', error)
      return {
        success: false,
        newBalance: 0,
        error: error.message,
      }
    }

    // Get updated balance
    const { data: userData, error: userError } = await supabase
      .from('users')
      .select('credit_balance')
      .eq('id', userId)
      .single()

    if (userError || !userData) {
      return {
        success: false,
        newBalance: 0,
        error: 'Failed to fetch updated balance',
      }
    }

    return {
      success: true,
      newBalance: userData.credit_balance,
    }
  } catch (error) {
    console.error('Unexpected error in credit deduction:', error)
    return {
      success: false,
      newBalance: 0,
      error: error instanceof Error ? error.message : 'Unknown error',
    }
  }
}

/**
 * Add credits to a user's account (for purchases, bonuses, refunds)
 *
 * Requirement 8.6: Add credits immediately after payment confirmation
 *
 * @param userId - The user's ID
 * @param credits - Number of credits to add
 * @param transactionType - Type of transaction
 * @param description - Description of the transaction
 * @param stripePaymentId - Optional Stripe payment ID
 * @returns Result object with success status
 */
export async function addCredits(
  userId: string,
  credits: number,
  transactionType: 'purchase' | 'bonus' | 'refund' | 'subscription',
  description: string,
  stripePaymentId?: string
): Promise<CreditDeductionResult> {
  const supabase = createServiceRoleClient()

  try {
    // Create credit transaction (trigger will update balance)
    const { data, error } = await supabase
      .from('credit_transactions')
      .insert({
        user_id: userId,
        transaction_type: transactionType,
        amount: credits,
        description: description,
        stripe_payment_id: stripePaymentId,
      })
      .select('id')
      .single()

    if (error) {
      console.error('Failed to add credits:', error)
      return {
        success: false,
        newBalance: 0,
        error: error.message,
      }
    }

    // Get updated balance
    const { data: userData, error: userError } = await supabase
      .from('users')
      .select('credit_balance')
      .eq('id', userId)
      .single()

    if (userError || !userData) {
      return {
        success: false,
        newBalance: 0,
        error: 'Failed to fetch updated balance',
      }
    }

    return {
      success: true,
      newBalance: userData.credit_balance,
      transactionId: data.id,
    }
  } catch (error) {
    console.error('Unexpected error adding credits:', error)
    return {
      success: false,
      newBalance: 0,
      error: error instanceof Error ? error.message : 'Unknown error',
    }
  }
}

/**
 * Check if a user has sufficient credits
 *
 * @param userId - The user's ID
 * @param requiredCredits - Number of credits required
 * @returns True if user has sufficient credits
 */
export async function hasSufficientCredits(
  userId: string,
  requiredCredits: number
): Promise<boolean> {
  const supabase = createServiceRoleClient()

  try {
    const { data, error } = await supabase
      .from('users')
      .select('credit_balance')
      .eq('id', userId)
      .single()

    if (error || !data) {
      return false
    }

    return data.credit_balance >= requiredCredits
  } catch (error) {
    console.error('Error checking credit balance:', error)
    return false
  }
}

/**
 * Get a user's current credit balance
 *
 * @param userId - The user's ID
 * @returns Current credit balance or null if error
 */
export async function getCreditBalance(userId: string): Promise<number | null> {
  const supabase = createServiceRoleClient()

  try {
    const { data, error } = await supabase
      .from('users')
      .select('credit_balance')
      .eq('id', userId)
      .single()

    if (error || !data) {
      return null
    }

    return data.credit_balance
  } catch (error) {
    console.error('Error fetching credit balance:', error)
    return null
  }
}
