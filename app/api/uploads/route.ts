import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import sharp from 'sharp'
import {
  validateAuthentication,
  validateCSRFMiddleware,
  sanitizeString,
  createErrorResponse,
} from '@/lib/security'
import { captureServerEvent, EVENTS } from '@/lib/posthog-server'

const ACCEPTED_FORMATS = ['image/jpeg', 'image/jpg', 'image/png', 'image/heic']
const MAX_FILE_SIZE = 10 * 1024 * 1024 // 10MB
const MIN_DIMENSION = 512
const THUMBNAIL_SIZE = 256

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

    const supabase = await createClient()

    // Parse form data
    const formData = await request.formData()
    const file = formData.get('file') as File | null
    const productNameRaw = formData.get('productName') as string | null
    const categoryRaw = formData.get('category') as string | null

    // Requirement 12.5: Sanitize string inputs to prevent XSS
    const productName = productNameRaw ? sanitizeString(productNameRaw) : null
    const category = categoryRaw ? sanitizeString(categoryRaw) : null

    if (!file) {
      return NextResponse.json<ErrorResponse>(
        {
          error: {
            code: 'MISSING_FILE',
            message: 'No file provided',
            details: {
              field: 'file',
              constraint: 'File is required',
            },
          },
        },
        { status: 400 }
      )
    }

    // Validate file format
    const fileType = file.type.toLowerCase()
    if (!ACCEPTED_FORMATS.includes(fileType)) {
      const extension = file.name.split('.').pop()?.toLowerCase()
      return NextResponse.json<ErrorResponse>(
        {
          error: {
            code: 'INVALID_FILE_FORMAT',
            message: `File format '${extension}' is not supported`,
            details: {
              field: 'file',
              value: file.name,
              constraint: 'Must be JPG, PNG, or HEIC',
              suggestion: 'Convert your image to JPG or PNG format',
            },
          },
        },
        { status: 400 }
      )
    }

    // Validate file size
    if (file.size > MAX_FILE_SIZE) {
      const sizeMB = (file.size / (1024 * 1024)).toFixed(2)
      return NextResponse.json<ErrorResponse>(
        {
          error: {
            code: 'FILE_TOO_LARGE',
            message: `File size ${sizeMB}MB exceeds the maximum allowed size of 10MB`,
            details: {
              field: 'file',
              value: `${sizeMB}MB`,
              constraint: 'Maximum 10MB',
              suggestion: 'Compress your image or use a smaller file',
            },
          },
        },
        { status: 400 }
      )
    }

    // Convert file to buffer
    const arrayBuffer = await file.arrayBuffer()
    const buffer = Buffer.from(arrayBuffer)

    // Process image with sharp to validate and get metadata
    let imageMetadata
    try {
      imageMetadata = await sharp(buffer).metadata()
    } catch (err) {
      console.error('Image processing error:', err)
      return NextResponse.json<ErrorResponse>(
        {
          error: {
            code: 'INVALID_IMAGE',
            message: 'Unable to process image file',
            details: {
              field: 'file',
              suggestion: 'Ensure the file is a valid image',
            },
          },
        },
        { status: 400 }
      )
    }

    // Validate dimensions
    const width = imageMetadata.width || 0
    const height = imageMetadata.height || 0

    if (width < MIN_DIMENSION || height < MIN_DIMENSION) {
      return NextResponse.json<ErrorResponse>(
        {
          error: {
            code: 'IMAGE_TOO_SMALL',
            message: `Image dimensions ${width}x${height} are below the minimum required size of 512x512 pixels`,
            details: {
              field: 'file',
              value: `${width}x${height}`,
              constraint: 'Minimum 512x512 pixels',
              suggestion: 'Use a higher resolution image',
            },
          },
        },
        { status: 400 }
      )
    }

    // Convert to standardized format (JPEG)
    const standardizedBuffer = await sharp(buffer).jpeg({ quality: 90 }).toBuffer()

    // Generate thumbnail
    const thumbnailBuffer = await sharp(buffer)
      .resize(THUMBNAIL_SIZE, THUMBNAIL_SIZE, { fit: 'cover' })
      .jpeg({ quality: 80 })
      .toBuffer()

    // Generate unique file paths
    const timestamp = Date.now()
    const sanitizedFilename = file.name.replace(/[^a-zA-Z0-9.-]/g, '_')
    const storagePath = `${user.id}/${timestamp}_${sanitizedFilename}`
    const thumbnailPath = `${user.id}/thumbnails/${timestamp}_${sanitizedFilename}`

    // Upload original (standardized) to Supabase Storage
    const { error: uploadError } = await supabase.storage
      .from('uploads')
      .upload(storagePath, standardizedBuffer, {
        contentType: 'image/jpeg',
        upsert: false,
      })

    if (uploadError) {
      console.error('Upload error:', uploadError)
      return NextResponse.json<ErrorResponse>(
        {
          error: {
            code: 'UPLOAD_FAILED',
            message: 'Failed to upload file to storage',
            details: {
              suggestion: 'Please try again',
            },
          },
        },
        { status: 500 }
      )
    }

    // Upload thumbnail
    const { error: thumbnailError } = await supabase.storage
      .from('uploads')
      .upload(thumbnailPath, thumbnailBuffer, {
        contentType: 'image/jpeg',
        upsert: false,
      })

    if (thumbnailError) {
      console.error('Thumbnail upload error:', thumbnailError)
      // Continue even if thumbnail fails - not critical
    }

    // Get public URLs
    const {
      data: { publicUrl: originalUrl },
    } = supabase.storage.from('uploads').getPublicUrl(storagePath)

    const {
      data: { publicUrl: thumbnailUrl },
    } = supabase.storage.from('uploads').getPublicUrl(thumbnailPath)

    // Insert record into database
    const { data: uploadRecord, error: dbError } = await supabase
      .from('uploads')
      .insert({
        user_id: user.id,
        storage_path: storagePath,
        original_filename: file.name,
        product_name: productName,
        category: category,
        file_size_bytes: file.size,
        width: width,
        height: height,
        format: 'jpg', // Standardized format
        thumbnail_url: thumbnailUrl,
      })
      .select()
      .single()

    if (dbError) {
      console.error('Database error:', dbError)
      // Clean up uploaded files
      await supabase.storage.from('uploads').remove([storagePath, thumbnailPath])

      return NextResponse.json<ErrorResponse>(
        {
          error: {
            code: 'DATABASE_ERROR',
            message: 'Failed to save upload record',
            details: {
              suggestion: 'Please try again',
            },
          },
        },
        { status: 500 }
      )
    }

    // Track upload event
    await captureServerEvent(EVENTS.IMAGE_UPLOADED, user.id, {
      uploadId: uploadRecord.id,
      fileSize: file.size,
      width,
      height,
      format: 'jpg',
      hasProductName: !!productName,
      hasCategory: !!category,
    });

    // Return success response
    return NextResponse.json(
      {
        uploadId: uploadRecord.id,
        previewUrl: thumbnailUrl,
        originalUrl: originalUrl,
        metadata: {
          width: width,
          height: height,
          format: 'jpg',
          sizeBytes: file.size,
        },
        createdAt: uploadRecord.created_at,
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

export async function GET(request: NextRequest) {
  try {
    // Requirement 12.5: Validate authentication
    const { user, error: authError } = await validateAuthentication()
    if (authError) {
      return authError
    }

    const supabase = await createClient()

    // Get user's uploads
    const { data: uploads, error: dbError } = await supabase
      .from('uploads')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })

    if (dbError) {
      console.error('Database error:', dbError)
      return NextResponse.json<ErrorResponse>(
        {
          error: {
            code: 'DATABASE_ERROR',
            message: 'Failed to fetch uploads',
          },
        },
        { status: 500 }
      )
    }

    return NextResponse.json({ uploads }, { status: 200 })
  } catch (error) {
    console.error('Unexpected error:', error)
    return NextResponse.json<ErrorResponse>(
      {
        error: {
          code: 'INTERNAL_ERROR',
          message: 'An unexpected error occurred',
        },
      },
      { status: 500 }
    )
  }
}
