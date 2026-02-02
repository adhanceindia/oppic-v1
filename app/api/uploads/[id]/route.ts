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

export async function GET(request: NextRequest, { params }: { params: { id: string } }) {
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

    const { id } = params

    // Get upload record
    const { data: upload, error: dbError } = await supabase
      .from('uploads')
      .select('*')
      .eq('id', id)
      .eq('user_id', user.id) // Ensure user owns this upload
      .single()

    if (dbError || !upload) {
      return NextResponse.json<ErrorResponse>(
        {
          error: {
            code: 'UPLOAD_NOT_FOUND',
            message: 'Upload not found or access denied',
          },
        },
        { status: 404 }
      )
    }

    // Get public URL for the upload
    const {
      data: { publicUrl },
    } = supabase.storage.from('uploads').getPublicUrl(upload.storage_path)

    return NextResponse.json(
      {
        ...upload,
        originalUrl: publicUrl,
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
        },
      },
      { status: 500 }
    )
  }
}
