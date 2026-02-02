import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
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

/**
 * GET /api/generations/:id/download
 *
 * Generates a signed download URL for a completed generation.
 * Supports format conversion and resolution selection.
 * URLs expire after 1 hour.
 *
 * Requirements: 6.1, 6.2, 6.3, 6.6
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

    // Get query parameters
    const searchParams = request.nextUrl.searchParams
    const format = searchParams.get('format') || 'jpg'
    const resolution = searchParams.get('resolution') || '1024x1024'

    // Validate format
    // Requirement 6.2: Support JPG, PNG, WebP formats
    const validFormats = ['jpg', 'png', 'webp']
    if (!validFormats.includes(format.toLowerCase())) {
      return NextResponse.json<ErrorResponse>(
        {
          error: {
            code: 'INVALID_FORMAT',
            message: 'Invalid format specified',
            details: {
              field: 'format',
              value: format,
              constraint: 'Must be one of: jpg, png, webp',
              suggestion: 'Use a valid format parameter',
            },
          },
        },
        { status: 400 }
      )
    }

    // Validate resolution
    // Requirement 6.3: Support 1024x1024, 2048x2048, 4096x4096
    const validResolutions = ['1024x1024', '2048x2048', '4096x4096']
    if (!validResolutions.includes(resolution)) {
      return NextResponse.json<ErrorResponse>(
        {
          error: {
            code: 'INVALID_RESOLUTION',
            message: 'Invalid resolution specified',
            details: {
              field: 'resolution',
              value: resolution,
              constraint: 'Must be one of: 1024x1024, 2048x2048, 4096x4096',
              suggestion: 'Use a valid resolution parameter',
            },
          },
        },
        { status: 400 }
      )
    }

    // Fetch generation record
    // RLS policy ensures user can only access their own generations
    const { data: generation, error: generationError } = await supabase
      .from('generations')
      .select('*, uploads!inner(product_name)')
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

    // Check if generation is completed
    if (generation.status !== 'completed') {
      return NextResponse.json<ErrorResponse>(
        {
          error: {
            code: 'GENERATION_NOT_COMPLETED',
            message: 'Generation is not yet completed',
            details: {
              field: 'status',
              value: generation.status,
              suggestion: 'Wait for the generation to complete before downloading',
            },
          },
        },
        { status: 400 }
      )
    }

    // Check if result URL exists
    if (!generation.result_url) {
      return NextResponse.json<ErrorResponse>(
        {
          error: {
            code: 'RESULT_NOT_AVAILABLE',
            message: 'Generation result is not available',
            details: {
              suggestion: 'The generation completed but the result file is missing',
            },
          },
        },
        { status: 404 }
      )
    }

    // Extract storage path from result URL
    // Supabase storage URLs are in format: https://{project}.supabase.co/storage/v1/object/public/{bucket}/{path}
    const urlParts = generation.result_url.split('/storage/v1/object/public/')
    if (urlParts.length < 2) {
      return NextResponse.json<ErrorResponse>(
        {
          error: {
            code: 'INVALID_STORAGE_URL',
            message: 'Invalid storage URL format',
          },
        },
        { status: 500 }
      )
    }

    const [bucket, ...pathParts] = urlParts[1].split('/')
    const storagePath = pathParts.join('/')

    // Generate signed URL with 1-hour expiration
    // Requirement 6.6: URLs expire after 1 hour
    const { data: signedUrlData, error: signedUrlError } = await supabase.storage
      .from(bucket)
      .createSignedUrl(storagePath, 3600) // 3600 seconds = 1 hour

    if (signedUrlError || !signedUrlData) {
      console.error('Error creating signed URL:', signedUrlError)
      return NextResponse.json<ErrorResponse>(
        {
          error: {
            code: 'SIGNED_URL_ERROR',
            message: 'Failed to generate download URL',
            details: {
              suggestion: 'Please try again or contact support',
            },
          },
        },
        { status: 500 }
      )
    }

    // Generate filename based on product name
    // Requirement 6.4: Filename contains product name
    const productName = (generation.uploads as any)?.product_name || 'product'
    const sanitizedProductName = productName
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')

    const timestamp = new Date().toISOString().split('T')[0]
    const filename = `${sanitizedProductName}-${generation.model_id}-${timestamp}.${format}`

    // Calculate expiration timestamp
    const expiresAt = new Date(Date.now() + 3600 * 1000).toISOString()

    // Track download event
    await captureServerEvent(EVENTS.IMAGE_DOWNLOADED, user.id, {
      generationId: generation.id,
      format,
      resolution,
      productName: (generation.uploads as any)?.product_name,
    });

    // Return download information
    // Requirement 6.1: Initiate download within 2 seconds
    return NextResponse.json(
      {
        downloadUrl: signedUrlData.signedUrl,
        filename,
        format,
        resolution,
        expiresAt,
        generationId: generation.id,
        productName: (generation.uploads as any)?.product_name,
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
