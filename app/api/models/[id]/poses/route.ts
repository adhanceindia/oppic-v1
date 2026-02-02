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

interface Pose {
  id: string
  name: string
  description: string
  category: 'standing' | 'sitting' | 'motion' | 'lifestyle'
  previewImageUrl: string
  isActive: boolean
  popularityScore: number
  createdAt: string
}

/**
 * GET /api/models/:id/poses
 *
 * Retrieves available poses for a specific AI model.
 * Currently returns all active poses (universal poses applicable to all models).
 *
 * Path Parameters:
 * - id: The AI model ID
 *
 * Returns:
 * - poses: Array of pose objects
 * - totalCount: Total number of poses
 *
 * Requirements: 4.1
 */
export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id: modelId } = await params

    // Create Supabase client (no authentication required for viewing poses)
    const supabase = await createClient()

    // First, verify the model exists and is active
    const { data: model, error: modelError } = await supabase
      .from('ai_models')
      .select('id, is_active')
      .eq('id', modelId)
      .single()

    if (modelError || !model) {
      return NextResponse.json<ErrorResponse>(
        {
          error: {
            code: 'MODEL_NOT_FOUND',
            message: `AI model with ID '${modelId}' not found`,
            details: {
              field: 'id',
              value: modelId,
              suggestion: 'Use a valid model ID from /api/models',
            },
          },
        },
        { status: 404 }
      )
    }

    if (!model.is_active) {
      return NextResponse.json<ErrorResponse>(
        {
          error: {
            code: 'MODEL_INACTIVE',
            message: `AI model with ID '${modelId}' is not active`,
            details: {
              field: 'id',
              value: modelId,
              suggestion: 'Select an active model from /api/models',
            },
          },
        },
        { status: 400 }
      )
    }

    // Fetch all active poses (universal poses applicable to all models)
    const {
      data: poses,
      error: posesError,
      count,
    } = await supabase
      .from('poses')
      .select('*', { count: 'exact' })
      .eq('is_active', true)
      .order('popularity_score', { ascending: false })

    if (posesError) {
      console.error('Database error:', posesError)
      return NextResponse.json<ErrorResponse>(
        {
          error: {
            code: 'DATABASE_ERROR',
            message: 'Failed to fetch poses',
            details: {
              suggestion: 'Please try again',
            },
          },
        },
        { status: 500 }
      )
    }

    // Transform database records to API response format
    const transformedPoses: Pose[] = (poses || []).map((pose) => ({
      id: pose.id,
      name: pose.name,
      description: pose.description,
      category: pose.category,
      previewImageUrl: pose.preview_image_url,
      isActive: pose.is_active,
      popularityScore: pose.popularity_score,
      createdAt: pose.created_at,
    }))

    // Return success response
    return NextResponse.json(
      {
        poses: transformedPoses,
        totalCount: count || 0,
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
