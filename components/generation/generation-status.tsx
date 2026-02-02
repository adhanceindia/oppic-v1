'use client'

import { useEffect, useState } from 'react'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { GenerationResult as GenerationResultComponent } from './generation-result'

interface GenerationStatusProps {
  jobId: string
  onComplete?: (result: GenerationResult) => void
  onError?: (error: string) => void
  showResult?: boolean
}

interface GenerationResult {
  jobId: string
  status: 'queued' | 'processing' | 'completed' | 'failed'
  resultUrl?: string
  thumbnailUrl?: string
  errorMessage?: string
  processingTimeSeconds?: number
  queuePosition?: number
  estimatedCompletion?: string
  progress?: number
  parameters?: {
    uploadId: string
    modelId: string
    poseId: string
  }
}

/**
 * GenerationStatus Component
 *
 * Polls the generation API every 3 seconds to check status.
 * Displays progress bar and estimated time.
 * Handles status transitions: queued → processing → completed/failed
 * Shows GenerationResult component when completed.
 *
 * Requirements: 5.1, 5.2, 5.3, 5.8, 6.1, 6.2, 6.3
 */
export function GenerationStatus({
  jobId,
  onComplete,
  onError,
  showResult = true,
}: GenerationStatusProps) {
  const [status, setStatus] = useState<GenerationResult | null>(null)
  const [isPolling, setIsPolling] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let intervalId: NodeJS.Timeout | null = null

    const pollStatus = async () => {
      try {
        const response = await fetch(`/api/generations/${jobId}`)

        if (!response.ok) {
          const errorData = await response.json()
          throw new Error(errorData.error?.message || 'Failed to fetch generation status')
        }

        const data: GenerationResult = await response.json()
        setStatus(data)

        // Stop polling when generation is complete or failed
        if (data.status === 'completed') {
          setIsPolling(false)
          if (onComplete) {
            onComplete(data)
          }
        } else if (data.status === 'failed') {
          setIsPolling(false)
          const errorMsg = data.errorMessage || 'Generation failed'
          setError(errorMsg)
          if (onError) {
            onError(errorMsg)
          }
        }
      } catch (err) {
        console.error('Error polling generation status:', err)
        const errorMsg = err instanceof Error ? err.message : 'Failed to check generation status'
        setError(errorMsg)
        setIsPolling(false)
        if (onError) {
          onError(errorMsg)
        }
      }
    }

    // Initial poll
    pollStatus()

    // Set up polling interval (3 seconds)
    // Requirement 5.3: Display progress bar with estimated time
    if (isPolling) {
      intervalId = setInterval(pollStatus, 3000)
    }

    // Cleanup
    return () => {
      if (intervalId) {
        clearInterval(intervalId)
      }
    }
  }, [jobId, isPolling, onComplete, onError])

  const handleRetry = () => {
    setError(null)
    setIsPolling(true)
  }

  if (error) {
    return (
      <Card className="p-6">
        <div className="space-y-4">
          <div className="flex items-center gap-2 text-red-600">
            <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
              />
            </svg>
            <h3 className="font-semibold">Generation Failed</h3>
          </div>
          <p className="text-sm text-gray-600">{error}</p>
          <Button onClick={handleRetry} variant="outline">
            Retry
          </Button>
        </div>
      </Card>
    )
  }

  if (!status) {
    return (
      <Card className="p-6">
        <div className="flex items-center gap-3">
          <div className="h-5 w-5 animate-spin rounded-full border-2 border-gray-300 border-t-blue-600" />
          <p className="text-sm text-gray-600">Loading generation status...</p>
        </div>
      </Card>
    )
  }

  // Show GenerationResult component when completed
  if (status.status === 'completed' && showResult && status.resultUrl) {
    return (
      <GenerationResultComponent
        generationId={jobId}
        resultUrl={status.resultUrl}
        thumbnailUrl={status.thumbnailUrl}
        modelId={status.parameters?.modelId}
        processingTimeSeconds={status.processingTimeSeconds}
      />
    )
  }

  return (
    <Card className="p-6">
      <div className="space-y-4">
        {/* Status Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            {status.status === 'queued' && (
              <>
                <div className="h-2 w-2 rounded-full bg-yellow-500" />
                <span className="font-medium text-gray-900">Queued</span>
              </>
            )}
            {status.status === 'processing' && (
              <>
                <div className="h-2 w-2 animate-pulse rounded-full bg-blue-500" />
                <span className="font-medium text-gray-900">Processing</span>
              </>
            )}
            {status.status === 'completed' && (
              <>
                <div className="h-2 w-2 rounded-full bg-green-500" />
                <span className="font-medium text-gray-900">Completed</span>
              </>
            )}
          </div>

          {status.queuePosition && status.queuePosition > 1 && (
            <span className="text-sm text-gray-500">Position in queue: {status.queuePosition}</span>
          )}
        </div>

        {/* Progress Bar */}
        {(status.status === 'queued' || status.status === 'processing') && (
          <div className="space-y-2">
            <div className="h-2 w-full overflow-hidden rounded-full bg-gray-200">
              <div
                className="h-full bg-blue-600 transition-all duration-500"
                style={{
                  width: status.status === 'queued' ? '10%' : `${status.progress || 50}%`,
                }}
              />
            </div>

            {status.estimatedCompletion && (
              <p className="text-xs text-gray-500">
                Estimated completion: {new Date(status.estimatedCompletion).toLocaleTimeString()}
              </p>
            )}
          </div>
        )}

        {/* Status Message */}
        <div className="text-sm text-gray-600">
          {status.status === 'queued' && (
            <p>Your image is in the queue and will be processed shortly.</p>
          )}
          {status.status === 'processing' && (
            <p>AI is generating your professional product photo...</p>
          )}
        </div>
      </div>
    </Card>
  )
}
