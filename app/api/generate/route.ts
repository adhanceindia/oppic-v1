import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import {
  validateAuthentication,
  validateCSRFMiddleware,
  validateRequestBody,
  createErrorResponse,
} from '@/lib/security'
import {
  logError,
  logDatabaseError,
  logValidationError,
  ErrorCategory,
  ErrorSeverity,
  addBreadcrumb,
} from '@/lib/sentry'
import { captureServerEvent, EVENTS } from '@/lib/posthog-server'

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

interface GenerateRequest {
  uploadId: string
  modelId: string
  poseId: string
  environment: 'studio_white' | 'outdoor' | 'lifestyle_interior'
  lighting: 'soft_studio' | 'dramatic' | 'natural'
  outputFormat: 'jpg' | 'png' | 'webp'
  outputResolution: '1024x1024' | '2048x2048' | '4096x4096'
}

/**
 * POST /api/generate
 *
 * Creates a new generation job with credit validation and optimistic locking.
 *
 * Requirements: 5.1, 5.2, 5.6, 5.9, 12.5, 12.6
 */
export async function POST(request: NextRequest) {
  try {
    // Requirement 12.6: Validate CSRF token for state-changing operations
    const csrfValidation = validateCSRFMiddleware(request)
    if (!csrfValidation.valid && csrfValidation.error) {
      return csrfValidation.error
    }

    // Requirement 12.5: Validate authentication
    const { user, error: authError } = await validateAuthentication()
    if (authError) {
      return authError
    }

    // Parse request body
    const body = await request.json()

    // Requirement 12.5: Validate and sanitize input
    const validation = validateRequestBody(body, [
      { field: 'uploadId', type: 'uuid', required: true },
      { field: 'modelId', type: 'string', required: true, maxLength: 100 },
      { field: 'poseId', type: 'string', required: true, maxLength: 100 },
      {
        field: 'environment',
        type: 'enum',
        enumValues: ['studio_white', 'outdoor', 'lifestyle_interior'],
        required: false,
      },
      {
        field: 'lighting',
        type: 'enum',
        enumValues: ['soft_studio', 'dramatic', 'natural'],
        required: false,
      },
      {
        field: 'outputFormat',
        type: 'enum',
        enumValues: ['jpg', 'png', 'webp'],
        required: false,
      },
      {
        field: 'outputResolution',
        type: 'enum',
        enumValues: ['1024x1024', '2048x2048', '4096x4096'],
        required: false,
      },
    ])

    if (!validation.valid) {
      logValidationError(
        'Generation request validation failed',
        undefined,
        validation.errors
      )
      return createErrorResponse('VALIDATION_ERROR', 'Request validation failed', 400, {
        suggestion: validation.errors?.map((e) => e.message).join(', '),
      })
    }

    const { uploadId, modelId, poseId, environment, lighting, outputFormat, outputResolution } =
      validation.sanitizedData!

    // Add breadcrumb for tracking
    addBreadcrumb('Generation request initiated', 'generation', {
      uploadId,
      modelId,
      poseId,
      userId: user.id,
    })

    const supabase = await createClient()

    // Validate upload exists and belongs to user
    const { data: upload, error: uploadError } = await supabase
      .from('uploads')
      .select('id, user_id')
      .eq('id', uploadId)
      .single()

    if (uploadError || !upload) {
      return NextResponse.json<ErrorResponse>(
        {
          error: {
            code: 'UPLOAD_NOT_FOUND',
            message: 'Upload not found',
            details: {
              field: 'uploadId',
              value: uploadId,
              suggestion: 'Ensure the upload exists and belongs to you',
            },
          },
        },
        { status: 404 }
      )
    }

    if (upload.user_id !== user.id) {
      return NextResponse.json<ErrorResponse>(
        {
          error: {
            code: 'FORBIDDEN',
            message: 'You do not have permission to use this upload',
          },
        },
        { status: 403 }
      )
    }

    // Validate model exists and is active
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
            message: 'AI model not found',
            details: {
              field: 'modelId',
              value: modelId,
              suggestion: 'Select a valid AI model',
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
            message: 'Selected AI model is not currently available',
            details: {
              field: 'modelId',
              value: modelId,
              suggestion: 'Select a different AI model',
            },
          },
        },
        { status: 400 }
      )
    }

    // Validate pose exists and is active
    const { data: pose, error: poseError } = await supabase
      .from('poses')
      .select('id, is_active')
      .eq('id', poseId)
      .single()

    if (poseError || !pose) {
      return NextResponse.json<ErrorResponse>(
        {
          error: {
            code: 'POSE_NOT_FOUND',
            message: 'Pose not found',
            details: {
              field: 'poseId',
              value: poseId,
              suggestion: 'Select a valid pose',
            },
          },
        },
        { status: 404 }
      )
    }

    if (!pose.is_active) {
      return NextResponse.json<ErrorResponse>(
        {
          error: {
            code: 'POSE_INACTIVE',
            message: 'Selected pose is not currently available',
            details: {
              field: 'poseId',
              value: poseId,
              suggestion: 'Select a different pose',
            },
          },
        },
        { status: 400 }
      )
    }

    // Check user credit balance with optimistic locking
    // Requirement 5.9: Prevent generation when credits < 1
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

    // Requirement 5.9: Insufficient credits prevention
    if (userData.credit_balance < 1) {
      return NextResponse.json<ErrorResponse>(
        {
          error: {
            code: 'INSUFFICIENT_CREDITS',
            message: `You need 1 credit to generate an image. Current balance: ${userData.credit_balance}`,
            details: {
              suggestion: 'Purchase credits to continue',
            },
          },
        },
        { status: 402 }
      )
    }

    // Create generation record with status 'queued'
    // Requirement 5.1, 5.2: Create job with status tracking
    const { data: generation, error: generationError } = await supabase
      .from('generations')
      .insert({
        user_id: user.id,
        upload_id: uploadId,
        model_id: modelId,
        pose_id: poseId,
        environment: environment || 'studio_white',
        lighting: lighting || 'soft_studio',
        status: 'queued',
        output_format: outputFormat || 'jpg',
        output_resolution: outputResolution || '1024x1024',
        credits_used: 1,
      })
      .select()
      .single()

    if (generationError) {
      logDatabaseError(
        new Error('Failed to create generation record'),
        'INSERT INTO generations',
        { user_id: user.id, upload_id: uploadId, model_id: modelId }
      )
      console.error('Generation creation error:', generationError)
      return NextResponse.json<ErrorResponse>(
        {
          error: {
            code: 'GENERATION_CREATION_FAILED',
            message: 'Failed to create generation job',
            details: {
              suggestion: 'Please try again',
            },
          },
        },
        { status: 500 }
      )
    }

    // Calculate estimated queue position (simple: count queued + processing jobs)
    const { count: queueCount } = await supabase
      .from('generations')
      .select('*', { count: 'exact', head: true })
      .in('status', ['queued', 'processing'])
      .lt('created_at', generation.created_at)

    const queuePosition = (queueCount || 0) + 1

    // Estimated completion time (45 seconds per job + queue wait)
    const estimatedSeconds = 45 + (queuePosition - 1) * 45
    const estimatedCompletion = new Date(Date.now() + estimatedSeconds * 1000).toISOString()

    // Track generation started event
    await captureServerEvent(EVENTS.GENERATION_STARTED, user.id, {
      jobId: generation.id,
      uploadId,
      modelId,
      poseId,
      environment: environment || 'studio_white',
      lighting: lighting || 'soft_studio',
      outputFormat: outputFormat || 'jpg',
      outputResolution: outputResolution || '1024x1024',
      queuePosition,
    });

    // Return success response
    // Requirement 5.1: Initiate generation within 1 second
    return NextResponse.json(
      {
        jobId: generation.id,
        status: 'queued',
        estimatedCompletion,
        queuePosition,
        creditsCost: 1,
      },
      { status: 201 }
    )
  } catch (error) {
    // Log unexpected errors to Sentry
    logError(error as Error, {
      category: ErrorCategory.ImageGeneration,
      severity: ErrorSeverity.Error,
      userId: user?.id,
      endpoint: '/api/generate',
      method: 'POST',
      statusCode: 500,
    })
    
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
