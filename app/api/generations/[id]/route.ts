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

interface GenerationParameters {
  uploadId: string
  modelId: string
  poseId: string
  environment: string
  lighting: string
  outputFormat: string
  outputResolution: string
}

/**
 * GET /api/generations/:id
 *
 * Retrieves the status and details of a generation job.
 * Used for polling to check generation progress.
 *
 * Requirements: 5.2, 5.3
 */
export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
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

    // Get generation ID from params
    const { id: generationId } = await params

    if (!generationId) {
      return NextResponse.json<ErrorResponse>(
        {
          error: {
            code: 'MISSING_GENERATION_ID',
            message: 'Generation ID is required',
          },
        },
        { status: 400 }
      )
    }

    // Fetch generation record
    // RLS policy ensures user can only access their own generations
    const { data: generation, error: generationError } = await supabase
      .from('generations')
      .select('*')
      .eq('id', generationId)
      .single()

    if (generationError || !generation) {
      return NextResponse.json<ErrorResponse>(
        {
          error: {
            code: 'GENERATION_NOT_FOUND',
            message: 'Generation not found',
            details: {
              field: 'id',
              value: generationId,
              suggestion: 'Ensure the generation ID is correct and belongs to you',
            },
          },
        },
        { status: 404 }
      )
    }

    // Build parameters object
    const parameters: GenerationParameters = {
      uploadId: generation.upload_id,
      modelId: generation.model_id,
      poseId: generation.pose_id,
      environment: generation.environment,
      lighting: generation.lighting,
      outputFormat: generation.output_format,
      outputResolution: generation.output_resolution,
    }

    // Build response based on status
    // Requirement 5.2: Status tracking (queued → processing → completed/failed)
    const response: any = {
      jobId: generation.id,
      status: generation.status,
      parameters,
      createdAt: generation.created_at,
    }

    // Add status-specific fields
    if (generation.status === 'queued') {
      // Calculate queue position
      const { count: queueCount } = await supabase
        .from('generations')
        .select('*', { count: 'exact', head: true })
        .in('status', ['queued', 'processing'])
        .lt('created_at', generation.created_at)

      const queuePosition = (queueCount || 0) + 1
      const estimatedSeconds = 45 + (queuePosition - 1) * 45
      const estimatedCompletion = new Date(Date.now() + estimatedSeconds * 1000).toISOString()

      response.queuePosition = queuePosition
      response.estimatedCompletion = estimatedCompletion
    }

    if (generation.status === 'processing') {
      response.startedAt = generation.started_at

      // Calculate estimated completion based on average processing time
      if (generation.started_at) {
        const elapsedSeconds = Math.floor(
          (Date.now() - new Date(generation.started_at).getTime()) / 1000
        )
        const remainingSeconds = Math.max(0, 45 - elapsedSeconds)
        const estimatedCompletion = new Date(Date.now() + remainingSeconds * 1000).toISOString()

        response.estimatedCompletion = estimatedCompletion
        response.progress = Math.min(100, Math.floor((elapsedSeconds / 45) * 100))
      }
    }

    if (generation.status === 'completed') {
      // Requirement 5.5: Display generated image
      response.resultUrl = generation.result_url
      response.thumbnailUrl = generation.thumbnail_url
      response.completedAt = generation.completed_at
      response.processingTimeSeconds = generation.processing_time_seconds
    }

    if (generation.status === 'failed') {
      // Requirement 5.7: Provide error message with retry option
      response.errorMessage = generation.error_message
      response.completedAt = generation.completed_at
    }

    return NextResponse.json(response, { status: 200 })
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
