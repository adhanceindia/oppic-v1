/**
 * Quality Metrics API
 * 
 * Provides access to quality gate metrics for monitoring and verification.
 * 
 * Requirements:
 * - 10.1: AI quality ≥85% acceptable
 * - 10.2: Regeneration rate <35% (beta) / <30% (production)
 * - 10.3: Color accuracy ΔE <10 on 85%+ (beta) / 90%+ (production)
 * - 10.4: Time to first image <3 minutes (P90)
 * - 10.5: Generation success rate ≥95%
 */

import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

export const dynamic = 'force-dynamic'

interface QualityMetric {
  metric_name: string
  metric_value: number
  target_value: number
  meets_target: boolean
  unit: string
}

interface QualityMetricsSummary {
  // Color Accuracy
  total_with_delta_e: number
  color_accurate_count: number
  color_accuracy_percentage: number
  avg_delta_e: number
  median_delta_e: number
  p95_delta_e: number
  
  // Quality Rating
  total_reviewed: number
  acceptable_quality_count: number
  quality_acceptance_percentage: number
  avg_quality_rating: number
  
  // Regeneration Rate
  original_generations: number
  regenerated_originals: number
  regeneration_rate: number
  
  // Processing Time
  total_with_processing_time: number
  avg_processing_seconds: number
  p50_processing_seconds: number
  p75_processing_seconds: number
  p90_processing_seconds: number
  p95_processing_seconds: number
  
  // Success Rate
  total_attempts: number
  successful_generations: number
  failed_generations: number
  success_rate: number
}

/**
 * GET /api/quality-metrics
 * 
 * Query parameters:
 * - timeRange: '1h' | '24h' | '7d' | '30d' | 'all' (default: '7d')
 * - format: 'summary' | 'detailed' | 'targets' (default: 'summary')
 */
export async function GET(request: NextRequest) {
  try {
    const supabase = await createClient()
    
    // Check authentication
    const { data: { user }, error: authError } = await supabase.auth.getUser()
    if (authError || !user) {
      return NextResponse.json(
        { error: { code: 'UNAUTHORIZED', message: 'Authentication required' } },
        { status: 401 }
      )
    }
    
    // Parse query parameters
    const searchParams = request.nextUrl.searchParams
    const timeRange = searchParams.get('timeRange') || '7d'
    const format = searchParams.get('format') || 'summary'
    
    // Calculate date range
    const { startDate, endDate } = getDateRange(timeRange)
    
    // Get metrics based on format
    if (format === 'targets') {
      // Get metrics with target comparison
      const { data: metrics, error } = await supabase
        .rpc('get_quality_metrics', {
          p_start_date: startDate.toISOString(),
          p_end_date: endDate.toISOString()
        })
      
      if (error) {
        console.error('Error fetching quality metrics:', error)
        return NextResponse.json(
          { error: { code: 'DATABASE_ERROR', message: 'Failed to fetch quality metrics' } },
          { status: 500 }
        )
      }
      
      return NextResponse.json({
        timeRange: {
          start: startDate.toISOString(),
          end: endDate.toISOString(),
          label: timeRange
        },
        metrics: metrics as QualityMetric[],
        summary: {
          total_metrics: metrics.length,
          metrics_meeting_target: metrics.filter((m: QualityMetric) => m.meets_target).length,
          overall_health: calculateOverallHealth(metrics as QualityMetric[])
        }
      })
    } else if (format === 'detailed') {
      // Get detailed daily metrics
      const { data: dailyMetrics, error } = await supabase
        .from('daily_quality_metrics')
        .select('*')
        .gte('metric_date', startDate.toISOString().split('T')[0])
        .lte('metric_date', endDate.toISOString().split('T')[0])
        .order('metric_date', { ascending: false })
      
      if (error) {
        console.error('Error fetching daily metrics:', error)
        return NextResponse.json(
          { error: { code: 'DATABASE_ERROR', message: 'Failed to fetch daily metrics' } },
          { status: 500 }
        )
      }
      
      return NextResponse.json({
        timeRange: {
          start: startDate.toISOString(),
          end: endDate.toISOString(),
          label: timeRange
        },
        dailyMetrics
      })
    } else {
      // Get summary metrics
      const { data: summary, error } = await supabase
        .from('quality_metrics_summary')
        .select('*')
        .single()
      
      if (error) {
        console.error('Error fetching quality summary:', error)
        return NextResponse.json(
          { error: { code: 'DATABASE_ERROR', message: 'Failed to fetch quality summary' } },
          { status: 500 }
        )
      }
      
      // Calculate quality gates status
      const qualityGates = calculateQualityGates(summary as QualityMetricsSummary)
      
      return NextResponse.json({
        timeRange: {
          start: startDate.toISOString(),
          end: endDate.toISOString(),
          label: timeRange
        },
        summary,
        qualityGates,
        overallStatus: qualityGates.every(g => g.status === 'pass') ? 'pass' : 'fail'
      })
    }
  } catch (error) {
    console.error('Unexpected error in quality metrics API:', error)
    return NextResponse.json(
      { error: { code: 'INTERNAL_ERROR', message: 'An unexpected error occurred' } },
      { status: 500 }
    )
  }
}

/**
 * Calculate date range from time range string
 */
function getDateRange(timeRange: string): { startDate: Date; endDate: Date } {
  const endDate = new Date()
  let startDate = new Date()
  
  switch (timeRange) {
    case '1h':
      startDate.setHours(startDate.getHours() - 1)
      break
    case '24h':
      startDate.setHours(startDate.getHours() - 24)
      break
    case '7d':
      startDate.setDate(startDate.getDate() - 7)
      break
    case '30d':
      startDate.setDate(startDate.getDate() - 30)
      break
    case 'all':
      startDate = new Date('2024-01-01') // Project start date
      break
    default:
      startDate.setDate(startDate.getDate() - 7) // Default to 7 days
  }
  
  return { startDate, endDate }
}

/**
 * Calculate quality gates status
 */
function calculateQualityGates(summary: QualityMetricsSummary) {
  return [
    {
      name: 'Color Accuracy',
      metric: 'color_accuracy_percentage',
      value: summary.color_accuracy_percentage,
      target: 85,
      unit: '%',
      status: summary.color_accuracy_percentage >= 85 ? 'pass' : 'fail',
      description: 'Percentage of generations with ΔE < 10'
    },
    {
      name: 'Regeneration Rate',
      metric: 'regeneration_rate',
      value: summary.regeneration_rate,
      target: 35,
      unit: '%',
      status: summary.regeneration_rate < 35 ? 'pass' : 'fail',
      description: 'Percentage of original generations that were regenerated'
    },
    {
      name: 'Processing Time (P90)',
      metric: 'p90_processing_seconds',
      value: summary.p90_processing_seconds,
      target: 180,
      unit: 'seconds',
      status: summary.p90_processing_seconds < 180 ? 'pass' : 'fail',
      description: '90th percentile processing time'
    },
    {
      name: 'Success Rate',
      metric: 'success_rate',
      value: summary.success_rate,
      target: 95,
      unit: '%',
      status: summary.success_rate >= 95 ? 'pass' : 'fail',
      description: 'Percentage of generation attempts that completed successfully'
    },
    {
      name: 'AI Quality (Manual Review)',
      metric: 'quality_acceptance_percentage',
      value: summary.quality_acceptance_percentage || 0,
      target: 85,
      unit: '%',
      status: summary.total_reviewed === 0 
        ? 'pending' 
        : summary.quality_acceptance_percentage >= 85 ? 'pass' : 'fail',
      description: 'Percentage of manually reviewed generations rated as acceptable (≥1)'
    }
  ]
}

/**
 * Calculate overall health score
 */
function calculateOverallHealth(metrics: QualityMetric[]): string {
  const passingMetrics = metrics.filter(m => m.meets_target).length
  const totalMetrics = metrics.length
  const percentage = (passingMetrics / totalMetrics) * 100
  
  if (percentage === 100) return 'excellent'
  if (percentage >= 80) return 'good'
  if (percentage >= 60) return 'fair'
  return 'poor'
}
