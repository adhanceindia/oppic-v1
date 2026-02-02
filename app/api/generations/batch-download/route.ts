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
 * POST /api/generations/batch-download
 *
 * Generates signed download URLs for multiple generations.
 * Used for batch download functionality.
 *
 * Requirements: 6.5
 */
export async function POST(request: NextRequest) {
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

    // Parse request body
    const body = await request.json()
    const { generationIds } = body

    if (!generationIds || !Array.isArray(generationIds) || generationIds.length === 0) {
      return NextResponse.json<ErrorResponse>(
        {
          error: {
            code: 'INVALID_REQUEST',
            message: 'Generation IDs array is required',
            details: {
              field: 'generationIds',
              constraint: 'Must be a non-empty array of generation IDs',
              suggestion: 'Provide an array of generation IDs to download',
            },
          },
        },
        { status: 400 }
      )
    }

    // Limit batch size to prevent abuse
    if (generationIds.length > 50) {
      return NextResponse.json<ErrorResponse>(
        {
          error: {
            code: 'BATCH_SIZE_EXCEEDED',
            message: 'Too many generations requested',
            details: {
              field: 'generationIds',
              value: generationIds.length,
              constraint: 'Maximum 50 generations per batch',
              suggestion: 'Split your download into multiple batches',
            },
          },
        },
        { status: 400 }
      )
    }

    // Fetch all generations
    // RLS policy ensures user can only access their own generations
    const { data: generations, error: generationsError } = await supabase
      .from('generations')
      .select('id, result_url, status, model_id, uploads!inner(product_name)')
      .in('id', generationIds)

    if (generationsError) {
      console.error('Error fetching generations:', generationsError)
      return NextResponse.json<ErrorResponse>(
        {
          error: {
            code: 'DATABASE_ERROR',
            message: 'Failed to fetch generations',
          },
        },
        { status: 500 }
      )
    }

    // Process each generation
    const downloadUrls: Array<{
      generationId: string
      downloadUrl: string | null
      filename: string
      error?: string
    }> = []

    for (const generation of generations || []) {
      // Skip if not completed
      if (generation.status !== 'completed' || !generation.result_url) {
        downloadUrls.push({
          generationId: generation.id,
          downloadUrl: null,
          filename: '',
          error: 'Generation not completed or result not available',
        })
        continue
      }

      try {
        // Extract storage path from result URL
        const urlParts = generation.result_url.split('/storage/v1/object/public/')
        if (urlParts.length < 2) {
          downloadUrls.push({
            generationId: generation.id,
            downloadUrl: null,
            filename: '',
            error: 'Invalid storage URL format',
          })
          continue
        }

        const [bucket, ...pathParts] = urlParts[1].split('/')
        const storagePath = pathParts.join('/')

        // Generate signed URL with 1-hour expiration
        const { data: signedUrlData, error: signedUrlError } = await supabase.storage
          .from(bucket)
          .createSignedUrl(storagePath, 3600)

        if (signedUrlError || !signedUrlData) {
          downloadUrls.push({
            generationId: generation.id,
            downloadUrl: null,
            filename: '',
            error: 'Failed to generate signed URL',
          })
          continue
        }

        // Generate filename
        const productName = (generation.uploads as any)?.product_name || 'product'
        const sanitizedProductName = productName
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/^-+|-+$/g, '')

        const timestamp = new Date().toISOString().split('T')[0]
        const filename = `${sanitizedProductName}-${generation.model_id}-${timestamp}.jpg`

        downloadUrls.push({
          generationId: generation.id,
          downloadUrl: signedUrlData.signedUrl,
          filename,
        })
      } catch (error) {
        console.error(`Error processing generation ${generation.id}:`, error)
        downloadUrls.push({
          generationId: generation.id,
          downloadUrl: null,
          filename: '',
          error: 'Unexpected error processing generation',
        })
      }
    }

    // Calculate expiration timestamp
    const expiresAt = new Date(Date.now() + 3600 * 1000).toISOString()

    return NextResponse.json(
      {
        downloads: downloadUrls,
        expiresAt,
        totalRequested: generationIds.length,
        totalSuccessful: downloadUrls.filter((d) => d.downloadUrl).length,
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
