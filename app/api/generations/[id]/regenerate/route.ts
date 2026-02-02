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

/**
 * POST /api/generations/:id/regenerate
 *
 * Creates a new generation using the same parameters as the original generation
 * but with a different random seed for variation.
 *
 * First regeneration per generation is free, subsequent regenerations cost 1 credit.
 *
 * Requirements: 9.1, 9.2, 9.3, 9.4, 9.6
 */
export async function POST(request: NextRequest, { params }: { params: { id: string } }) {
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

    const generationId = params.id

    // Fetch the original generation
    // Requirement 9.1: Preserve original parameters
    const { data: originalGeneration, error: generationError } = await supabase
      .from('generations')
      .select('*')
      .eq('id', generationId)
      .single()

    if (generationError || !originalGeneration) {
      return NextResponse.json<ErrorResponse>(
        {
          error: {
            code: 'GENERATION_NOT_FOUND',
            message: 'Original generation not found',
            details: {
              field: 'id',
              value: generationId,
              suggestion: 'Ensure the generation exists',
            },
          },
        },
        { status: 404 }
      )
    }

    // Verify the generation belongs to the user
    if (originalGeneration.user_id !== user.id) {
      return NextResponse.json<ErrorResponse>(
        {
          error: {
            code: 'FORBIDDEN',
            message: 'You do not have permission to regenerate this image',
          },
        },
        { status: 403 }
      )
    }

    // Determine if this is a free regeneration
    // Requirement 9.3: First regeneration free
    // Requirement 9.4: Subsequent regenerations cost 1 credit
    const isFreeRegeneration = originalGeneration.has_free_regeneration_remaining
    const creditsCost = isFreeRegeneration ? 0 : 1

    // If not free, check user has sufficient credits
    if (!isFreeRegeneration) {
      const { data: userData, error: userError } = await supabase
        .from('users')
        .select('id, credit_balance')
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

      if (userData.credit_balance < 1) {
        return NextResponse.json<ErrorResponse>(
          {
            error: {
              code: 'INSUFFICIENT_CREDITS',
              message: `You need 1 credit to regenerate this image. Current balance: ${userData.credit_balance}`,
              details: {
                suggestion: 'Purchase credits to continue',
              },
            },
          },
          { status: 402 }
        )
      }
    }

    // Update the original generation to mark free regeneration as used
    // Requirement 9.6: Track free regeneration usage
    if (isFreeRegeneration) {
      const { error: updateError } = await supabase
        .from('generations')
        .update({ has_free_regeneration_remaining: false })
        .eq('id', generationId)

      if (updateError) {
        console.error('Failed to update free regeneration flag:', updateError)
        // Continue anyway - this is not critical
      }
    }

    // Create new generation with same parameters but different seed
    // Requirement 9.1: Use identical parameters (product, model, pose, settings)
    // Requirement 9.2: Use different random seed (handled by AI worker)
    const { data: newGeneration, error: createError } = await supabase
      .from('generations')
      .insert({
        user_id: user.id,
        upload_id: originalGeneration.upload_id,
        model_id: originalGeneration.model_id,
        pose_id: originalGeneration.pose_id,
        environment: originalGeneration.environment,
        lighting: originalGeneration.lighting,
        status: 'queued',
        output_format: originalGeneration.output_format,
        output_resolution: originalGeneration.output_resolution,
        credits_used: creditsCost,
        parent_generation_id: generationId, // Link to original generation
        has_free_regeneration_remaining: true, // New generation gets its own free regeneration
      })
      .select()
      .single()

    if (createError) {
      console.error('Generation creation error:', createError)
      return NextResponse.json<ErrorResponse>(
        {
          error: {
            code: 'GENERATION_CREATION_FAILED',
            message: 'Failed to create regeneration job',
            details: {
              suggestion: 'Please try again',
            },
          },
        },
        { status: 500 }
      )
    }

    // Calculate estimated queue position
    const { count: queueCount } = await supabase
      .from('generations')
      .select('*', { count: 'exact', head: true })
      .in('status', ['queued', 'processing'])
      .lt('created_at', newGeneration.created_at)

    const queuePosition = (queueCount || 0) + 1

    // Estimated completion time (45 seconds per job + queue wait)
    const estimatedSeconds = 45 + (queuePosition - 1) * 45
    const estimatedCompletion = new Date(Date.now() + estimatedSeconds * 1000).toISOString()

    // Return success response
    return NextResponse.json(
      {
        jobId: newGeneration.id,
        status: 'queued',
        estimatedCompletion,
        queuePosition,
        creditsCost,
        isFreeRegeneration,
        originalGenerationId: generationId,
      },
      { status: 201 }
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
