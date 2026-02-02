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
 * GET /api/generations
 *
 * Retrieves all generations for the authenticated user with pagination, sorting, filtering, and search.
 *
 * Query Parameters:
 * - page: Page number (default: 1)
 * - limit: Items per page (default: 20)
 * - sort: Sort field (date, product, model, status) - 'date' maps to created_at
 * - order: Sort order (asc, desc)
 * - status: Filter by status
 * - fromDate: Filter by date range start (ISO string)
 * - toDate: Filter by date range end (ISO string)
 * - category: Filter by product category
 * - model: Filter by model ID
 * - search: Search by product name or generation ID
 *
 * Requirements: 7.1, 7.2, 7.3, 7.4, 7.7
 */
export async function GET(request: NextRequest) {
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

    // Parse query parameters
    const searchParams = request.nextUrl.searchParams
    const page = parseInt(searchParams.get('page') || '1', 10)
    const limit = parseInt(searchParams.get('limit') || '20', 10)
    const sort = searchParams.get('sort') || 'date'
    const order = searchParams.get('order') || 'desc'
    const status = searchParams.get('status')
    const fromDate = searchParams.get('fromDate')
    const toDate = searchParams.get('toDate')
    const category = searchParams.get('category')
    const model = searchParams.get('model')
    const search = searchParams.get('search')

    // Validate pagination parameters
    if (page < 1) {
      return NextResponse.json<ErrorResponse>(
        {
          error: {
            code: 'INVALID_PAGE',
            message: 'Page number must be greater than 0',
            details: {
              field: 'page',
              value: page,
              constraint: 'Must be >= 1',
            },
          },
        },
        { status: 400 }
      )
    }

    if (limit < 1 || limit > 100) {
      return NextResponse.json<ErrorResponse>(
        {
          error: {
            code: 'INVALID_LIMIT',
            message: 'Limit must be between 1 and 100',
            details: {
              field: 'limit',
              value: limit,
              constraint: 'Must be between 1 and 100',
            },
          },
        },
        { status: 400 }
      )
    }

    // Validate sort field
    const validSortFields = ['date', 'product', 'model', 'status']
    if (!validSortFields.includes(sort)) {
      return NextResponse.json<ErrorResponse>(
        {
          error: {
            code: 'INVALID_SORT_FIELD',
            message: `Invalid sort field: ${sort}`,
            details: {
              field: 'sort',
              value: sort,
              constraint: 'Must be one of: date, product, model, status',
            },
          },
        },
        { status: 400 }
      )
    }

    // Validate sort order
    const validOrders = ['asc', 'desc']
    if (!validOrders.includes(order)) {
      return NextResponse.json<ErrorResponse>(
        {
          error: {
            code: 'INVALID_SORT_ORDER',
            message: `Invalid sort order: ${order}`,
            details: {
              field: 'order',
              value: order,
              constraint: 'Must be one of: asc, desc',
            },
          },
        },
        { status: 400 }
      )
    }

    // Build query - need to join with uploads table for product name and category
    let query = supabase
      .from('generations')
      .select(
        `
        *,
        uploads!inner(product_name, category)
      `,
        { count: 'exact' }
      )
      .eq('user_id', user.id)

    // Apply filters
    if (status) {
      const validStatuses = ['queued', 'processing', 'completed', 'failed']
      if (!validStatuses.includes(status)) {
        return NextResponse.json<ErrorResponse>(
          {
            error: {
              code: 'INVALID_STATUS_FILTER',
              message: `Invalid status filter: ${status}`,
              details: {
                field: 'status',
                value: status,
                constraint: 'Must be one of: queued, processing, completed, failed',
              },
            },
          },
          { status: 400 }
        )
      }
      query = query.eq('status', status)
    }

    if (fromDate) {
      try {
        const date = new Date(fromDate)
        if (isNaN(date.getTime())) {
          throw new Error('Invalid date')
        }
        query = query.gte('created_at', date.toISOString())
      } catch (err) {
        return NextResponse.json<ErrorResponse>(
          {
            error: {
              code: 'INVALID_DATE_FILTER',
              message: `Invalid date format: ${fromDate}`,
              details: {
                field: 'fromDate',
                value: fromDate,
                constraint: 'Must be a valid ISO date string',
              },
            },
          },
          { status: 400 }
        )
      }
    }

    if (toDate) {
      try {
        const date = new Date(toDate)
        if (isNaN(date.getTime())) {
          throw new Error('Invalid date')
        }
        query = query.lte('created_at', date.toISOString())
      } catch (err) {
        return NextResponse.json<ErrorResponse>(
          {
            error: {
              code: 'INVALID_DATE_FILTER',
              message: `Invalid date format: ${toDate}`,
              details: {
                field: 'toDate',
                value: toDate,
                constraint: 'Must be a valid ISO date string',
              },
            },
          },
          { status: 400 }
        )
      }
    }

    if (category) {
      query = query.eq('uploads.category', category)
    }

    if (model) {
      query = query.eq('model_id', model)
    }

    if (search) {
      // Search by product name or generation ID
      // Use OR condition: product_name contains search OR id equals search (if valid UUID)
      const isUUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(search)

      if (isUUID) {
        // If search is a valid UUID, search by ID or product name
        query = query.or(`id.eq.${search},uploads.product_name.ilike.%${search}%`)
      } else {
        // Otherwise, just search by product name
        query = query.ilike('uploads.product_name', `%${search}%`)
      }
    }

    // Apply sorting
    // Map 'date' to 'created_at', 'product' to 'uploads.product_name', 'model' to 'model_id'
    let sortField = sort
    if (sort === 'date') {
      sortField = 'created_at'
    } else if (sort === 'product') {
      sortField = 'uploads.product_name'
    } else if (sort === 'model') {
      sortField = 'model_id'
    }

    query = query.order(sortField, { ascending: order === 'asc' })

    // Apply pagination
    const from = (page - 1) * limit
    const to = from + limit - 1
    query = query.range(from, to)

    // Execute query
    const { data: generations, error: generationsError, count } = await query

    if (generationsError) {
      console.error('Database error:', generationsError)
      return NextResponse.json<ErrorResponse>(
        {
          error: {
            code: 'DATABASE_ERROR',
            message: 'Failed to fetch generations',
            details: {
              suggestion: 'Please try again',
            },
          },
        },
        { status: 500 }
      )
    }

    // Calculate pagination metadata
    const totalCount = count || 0
    const totalPages = Math.ceil(totalCount / limit)

    return NextResponse.json(
      {
        generations: generations || [],
        pagination: {
          page,
          limit,
          totalPages,
          totalCount,
        },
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
