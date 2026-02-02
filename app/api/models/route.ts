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

interface AIModel {
  id: string
  name: string
  gender: 'male' | 'female' | 'non-binary'
  ethnicity: string
  bodyType: 'athletic' | 'slim' | 'curvy' | 'plus' | 'average'
  ageRange: '18-25' | '26-35' | '36-45' | '46+'
  description: string
  sampleImageUrls: string[]
  isActive: boolean
  createdAt: string
}

/**
 * GET /api/models
 *
 * Retrieves AI models with optional filtering by gender, ethnicity, body type, and age range.
 *
 * Query Parameters:
 * - gender: Filter by gender (male, female, non-binary)
 * - ethnicity: Filter by ethnicity (e.g., Asian, Black, White, Latinx, Middle Eastern)
 * - bodyType: Filter by body type (athletic, slim, curvy, plus, average)
 * - ageRange: Filter by age range (18-25, 26-35, 36-45, 46+)
 *
 * Returns:
 * - models: Array of AI model objects
 * - totalCount: Total number of models matching the filters
 *
 * Requirements: 3.1, 3.2
 */
export async function GET(request: NextRequest) {
  try {
    // Create Supabase client (no authentication required for viewing models)
    const supabase = await createClient()

    // Parse query parameters
    const searchParams = request.nextUrl.searchParams
    const gender = searchParams.get('gender')
    const ethnicity = searchParams.get('ethnicity')
    const bodyType = searchParams.get('bodyType')
    const ageRange = searchParams.get('ageRange')

    // Build query with filters
    let query = supabase.from('ai_models').select('*', { count: 'exact' }).eq('is_active', true)

    // Apply filters if provided
    if (gender) {
      // Validate gender value
      const validGenders = ['male', 'female', 'non-binary']
      if (!validGenders.includes(gender.toLowerCase())) {
        return NextResponse.json<ErrorResponse>(
          {
            error: {
              code: 'INVALID_FILTER',
              message: `Invalid gender filter value: ${gender}`,
              details: {
                field: 'gender',
                value: gender,
                constraint: 'Must be one of: male, female, non-binary',
                suggestion: 'Use a valid gender value',
              },
            },
          },
          { status: 400 }
        )
      }
      query = query.eq('gender', gender.toLowerCase())
    }

    if (ethnicity) {
      query = query.eq('ethnicity', ethnicity)
    }

    if (bodyType) {
      // Validate body type value
      const validBodyTypes = ['athletic', 'slim', 'curvy', 'plus', 'average']
      if (!validBodyTypes.includes(bodyType.toLowerCase())) {
        return NextResponse.json<ErrorResponse>(
          {
            error: {
              code: 'INVALID_FILTER',
              message: `Invalid bodyType filter value: ${bodyType}`,
              details: {
                field: 'bodyType',
                value: bodyType,
                constraint: 'Must be one of: athletic, slim, curvy, plus, average',
                suggestion: 'Use a valid body type value',
              },
            },
          },
          { status: 400 }
        )
      }
      query = query.eq('body_type', bodyType.toLowerCase())
    }

    if (ageRange) {
      // Validate age range value
      const validAgeRanges = ['18-25', '26-35', '36-45', '46+']
      if (!validAgeRanges.includes(ageRange)) {
        return NextResponse.json<ErrorResponse>(
          {
            error: {
              code: 'INVALID_FILTER',
              message: `Invalid ageRange filter value: ${ageRange}`,
              details: {
                field: 'ageRange',
                value: ageRange,
                constraint: 'Must be one of: 18-25, 26-35, 36-45, 46+',
                suggestion: 'Use a valid age range value',
              },
            },
          },
          { status: 400 }
        )
      }
      query = query.eq('age_range', ageRange)
    }

    // Execute query
    const { data: models, error: dbError, count } = await query

    if (dbError) {
      console.error('Database error:', dbError)
      return NextResponse.json<ErrorResponse>(
        {
          error: {
            code: 'DATABASE_ERROR',
            message: 'Failed to fetch AI models',
            details: {
              suggestion: 'Please try again',
            },
          },
        },
        { status: 500 }
      )
    }

    // Transform database records to API response format
    const transformedModels: AIModel[] = (models || []).map((model) => ({
      id: model.id,
      name: model.name,
      gender: model.gender,
      ethnicity: model.ethnicity,
      bodyType: model.body_type,
      ageRange: model.age_range,
      description: model.description,
      sampleImageUrls: model.sample_image_urls || [],
      isActive: model.is_active,
      createdAt: model.created_at,
    }))

    // Return success response
    return NextResponse.json(
      {
        models: transformedModels,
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
