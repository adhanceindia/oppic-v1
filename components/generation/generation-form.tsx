'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { HelpText } from '@/components/ui/tooltip'
import { GenerationStatus } from './generation-status'
import { InlineError, useToast } from '@/components/error'
import { CreditCard } from 'lucide-react'

interface GenerationFormProps {
  uploadId: string
  modelId: string
  poseId: string
  environment?: 'studio_white' | 'outdoor' | 'lifestyle_interior'
  lighting?: 'soft_studio' | 'dramatic' | 'natural'
  outputFormat?: 'jpg' | 'png' | 'webp'
  outputResolution?: '1024x1024' | '2048x2048' | '4096x4096'
  onGenerationComplete?: (result: any) => void
}

interface GenerationJob {
  jobId: string
  status: string
  estimatedCompletion: string
  queuePosition: number
  creditsCost: number
}

/**
 * GenerationForm Component
 *
 * Orchestrates the generation flow:
 * 1. User clicks "Generate"
 * 2. Validates credits and creates job
 * 3. Shows GenerationStatus component with polling
 * 4. Handles completion or errors
 *
 * Requirements: 5.1, 5.2, 5.8
 */
export function GenerationForm({
  uploadId,
  modelId,
  poseId,
  environment = 'studio_white',
  lighting = 'soft_studio',
  outputFormat = 'jpg',
  outputResolution = '1024x1024',
  onGenerationComplete,
}: GenerationFormProps) {
  const [isGenerating, setIsGenerating] = useState(false)
  const [generationJob, setGenerationJob] = useState<GenerationJob | null>(null)
  const [error, setError] = useState<string | null>(null)
  const toast = useToast()

  const handleGenerate = async () => {
    try {
      setIsGenerating(true)
      setError(null)

      // Requirement 5.1: Initiate generation within 1 second
      const response = await fetch('/api/generate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          uploadId,
          modelId,
          poseId,
          environment,
          lighting,
          outputFormat,
          outputResolution,
        }),
      })

      if (!response.ok) {
        const errorData = await response.json()

        // Handle insufficient credits error specially
        if (errorData.error?.code === 'INSUFFICIENT_CREDITS') {
          toast.error('Insufficient Credits', errorData.error.message)
          throw new Error(errorData.error.message)
        }

        throw new Error(errorData.error?.message || 'Failed to start generation')
      }

      const job: GenerationJob = await response.json()
      setGenerationJob(job)
      toast.info('Generation Started', 'Your image is being generated')
    } catch (err) {
      console.error('Error starting generation:', err)
      const errorMsg = err instanceof Error ? err.message : 'Failed to start generation'
      setError(errorMsg)
      setIsGenerating(false)
    }
  }

  const handleGenerationComplete = (result: any) => {
    setIsGenerating(false)
    toast.success('Generation Complete', 'Your image is ready!')
    if (onGenerationComplete) {
      onGenerationComplete(result)
    }
  }

  const handleGenerationError = (errorMsg: string) => {
    setError(errorMsg)
    setIsGenerating(false)
    toast.error('Generation Failed', errorMsg)
  }

  const handleRetry = () => {
    setError(null)
    setGenerationJob(null)
    setIsGenerating(false)
  }

  // Show generation status if job is active
  if (generationJob) {
    return (
      <div className="space-y-4">
        <GenerationStatus
          jobId={generationJob.jobId}
          onComplete={handleGenerationComplete}
          onError={handleGenerationError}
        />

        {error && (
          <InlineError
            message={error}
            onRetry={handleRetry}
          />
        )}
      </div>
    )
  }

  // Show generate button
  return (
    <div className="space-y-4">
      {error && (
        <InlineError
          message={error}
          onRetry={handleRetry}
        />
      )}

      <Card className="p-4 md:p-6">
        <div className="space-y-4">
          <div>
            <h3 className="text-base md:text-lg font-semibold text-gray-900">Ready to Generate</h3>
            <p className="mt-1 text-xs md:text-sm text-gray-600">
              Click the button below to generate your professional product photo. This will use 1
              credit.
            </p>
          </div>

          {/* Requirement 15.5: Help text explaining generation */}
          <HelpText>
            Your product will be professionally styled on the selected AI model. 
            The first regeneration is free if you want to try a different variation.
          </HelpText>

          {/* Requirement 14.1: Stack on mobile, row on desktop */}
          <div className="flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-4">
            {/* Requirement 14.2: 44x44px minimum touch target */}
            <Button onClick={handleGenerate} disabled={isGenerating} className="min-w-[120px] h-11 md:h-10">
              {isGenerating ? (
                <>
                  <div className="mr-2 h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                  Generating...
                </>
              ) : (
                'Generate Image'
              )}
            </Button>

            <div className="flex items-center gap-2 text-xs md:text-sm text-gray-600 justify-center sm:justify-start">
              <CreditCard className="h-4 w-4 md:h-5 md:w-5" />
              <span>Cost: 1 credit</span>
            </div>
          </div>

          <div className="rounded-lg bg-blue-50 p-3 md:p-4">
            <div className="flex gap-2 md:gap-3">
              <svg
                className="h-5 w-5 flex-shrink-0 text-blue-600"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                />
              </svg>
              <div className="text-xs md:text-sm text-blue-900">
                <p className="font-medium">Generation typically takes 45 seconds</p>
                <p className="mt-1 text-blue-700">
                  You'll see real-time progress updates as your image is being created.
                </p>
              </div>
            </div>
          </div>
        </div>
      </Card>
    </div>
  )
}
