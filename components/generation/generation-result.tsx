'use client'

import { useState } from 'react'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'

interface GenerationResultProps {
  generationId: string
  resultUrl: string
  thumbnailUrl?: string
  productName?: string
  modelId?: string
  processingTimeSeconds?: number
  hasFreeRegenerationRemaining?: boolean
  onRegenerateSuccess?: (jobId: string) => void
}

type DownloadFormat = 'jpg' | 'png' | 'webp'
type DownloadResolution = '1024x1024' | '2048x2048' | '4096x4096'

/**
 * GenerationResult Component
 *
 * Displays a completed generation with download options.
 * Supports format selection (JPG, PNG, WebP) and resolution selection.
 *
 * Requirements: 6.1, 6.2, 6.3, 6.5
 */
export function GenerationResult({
  generationId,
  resultUrl,
  thumbnailUrl,
  productName,
  modelId,
  processingTimeSeconds,
  hasFreeRegenerationRemaining = false,
  onRegenerateSuccess,
}: GenerationResultProps) {
  const [selectedFormat, setSelectedFormat] = useState<DownloadFormat>('jpg')
  const [selectedResolution, setSelectedResolution] = useState<DownloadResolution>('1024x1024')
  const [isDownloading, setIsDownloading] = useState(false)
  const [downloadError, setDownloadError] = useState<string | null>(null)
  const [showOptions, setShowOptions] = useState(false)
  const [isRegenerating, setIsRegenerating] = useState(false)
  const [regenerateError, setRegenerateError] = useState<string | null>(null)
  const [regenerateSuccess, setRegenerateSuccess] = useState(false)

  const handleDownload = async () => {
    setIsDownloading(true)
    setDownloadError(null)

    try {
      // Requirement 6.1: Initiate download within 2 seconds
      const response = await fetch(
        `/api/generations/${generationId}/download?format=${selectedFormat}&resolution=${selectedResolution}`
      )

      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.error?.message || 'Failed to generate download URL')
      }

      const data = await response.json()

      // Trigger browser download
      const link = document.createElement('a')
      link.href = data.downloadUrl
      link.download = data.filename
      link.target = '_blank'
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)

      setShowOptions(false)
    } catch (error) {
      console.error('Download error:', error)
      setDownloadError(error instanceof Error ? error.message : 'Failed to download image')
    } finally {
      setIsDownloading(false)
    }
  }

  const handleQuickDownload = async () => {
    // Quick download with default settings
    setIsDownloading(true)
    setDownloadError(null)

    try {
      const response = await fetch(
        `/api/generations/${generationId}/download?format=jpg&resolution=1024x1024`
      )

      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.error?.message || 'Failed to generate download URL')
      }

      const data = await response.json()

      const link = document.createElement('a')
      link.href = data.downloadUrl
      link.download = data.filename
      link.target = '_blank'
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)
    } catch (error) {
      console.error('Download error:', error)
      setDownloadError(error instanceof Error ? error.message : 'Failed to download image')
    } finally {
      setIsDownloading(false)
    }
  }

  const handleRegenerate = async () => {
    setIsRegenerating(true)
    setRegenerateError(null)
    setRegenerateSuccess(false)

    try {
      // Requirement 9.1, 9.2: Regenerate with same parameters but different seed
      const response = await fetch(`/api/generations/${generationId}/regenerate`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
      })

      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.error?.message || 'Failed to regenerate image')
      }

      const data = await response.json()

      setRegenerateSuccess(true)

      // Notify parent component of successful regeneration
      if (onRegenerateSuccess) {
        onRegenerateSuccess(data.jobId)
      }

      // Show success message for 3 seconds
      setTimeout(() => {
        setRegenerateSuccess(false)
      }, 3000)
    } catch (error) {
      console.error('Regenerate error:', error)
      setRegenerateError(error instanceof Error ? error.message : 'Failed to regenerate image')
    } finally {
      setIsRegenerating(false)
    }
  }

  return (
    <Card className="overflow-hidden">
      {/* Image Display */}
      <div className="relative aspect-square w-full bg-gray-100">
        <img
          src={resultUrl}
          alt={productName || 'Generated image'}
          className="h-full w-full object-contain"
        />
      </div>

      {/* Info and Actions */}
      <div className="p-6 space-y-4">
        {/* Metadata */}
        <div className="space-y-2">
          {productName && <h3 className="text-lg font-semibold text-gray-900">{productName}</h3>}

          <div className="flex items-center gap-4 text-sm text-gray-600">
            {modelId && (
              <span className="flex items-center gap-1">
                <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"
                  />
                </svg>
                {modelId}
              </span>
            )}

            {processingTimeSeconds && (
              <span className="flex items-center gap-1">
                <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"
                  />
                </svg>
                {processingTimeSeconds}s
              </span>
            )}
          </div>
        </div>

        {/* Error Message */}
        {downloadError && (
          <div className="rounded-md bg-red-50 p-3">
            <p className="text-sm text-red-800">{downloadError}</p>
          </div>
        )}

        {/* Regenerate Error Message */}
        {regenerateError && (
          <div className="rounded-md bg-red-50 p-3">
            <p className="text-sm text-red-800">{regenerateError}</p>
          </div>
        )}

        {/* Regenerate Success Message */}
        {regenerateSuccess && (
          <div className="rounded-md bg-green-50 p-3">
            <p className="text-sm text-green-800">
              Regeneration started! Check your generation history for the new image.
            </p>
          </div>
        )}

        {/* Download Options */}
        {showOptions && (
          <div className="space-y-4 rounded-lg border border-gray-200 bg-gray-50 p-4">
            {/* Format Selection */}
            <div className="space-y-2">
              <Label className="text-sm font-medium text-gray-700">Format</Label>
              <div className="flex gap-2">
                {(['jpg', 'png', 'webp'] as DownloadFormat[]).map((format) => (
                  <button
                    key={format}
                    onClick={() => setSelectedFormat(format)}
                    className={`flex-1 rounded-md border px-3 py-2 text-sm font-medium transition-colors ${
                      selectedFormat === format
                        ? 'border-blue-600 bg-blue-50 text-blue-700'
                        : 'border-gray-300 bg-white text-gray-700 hover:bg-gray-50'
                    }`}
                  >
                    {format.toUpperCase()}
                  </button>
                ))}
              </div>
            </div>

            {/* Resolution Selection */}
            <div className="space-y-2">
              <Label className="text-sm font-medium text-gray-700">Resolution</Label>
              <div className="flex flex-col gap-2">
                {(['1024x1024', '2048x2048', '4096x4096'] as DownloadResolution[]).map(
                  (resolution) => (
                    <button
                      key={resolution}
                      onClick={() => setSelectedResolution(resolution)}
                      className={`rounded-md border px-3 py-2 text-sm font-medium transition-colors ${
                        selectedResolution === resolution
                          ? 'border-blue-600 bg-blue-50 text-blue-700'
                          : 'border-gray-300 bg-white text-gray-700 hover:bg-gray-50'
                      }`}
                    >
                      {resolution}
                    </button>
                  )
                )}
              </div>
            </div>

            {/* Download Button */}
            <Button onClick={handleDownload} disabled={isDownloading} className="w-full">
              {isDownloading ? (
                <>
                  <div className="mr-2 h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                  Downloading...
                </>
              ) : (
                <>
                  <svg
                    className="mr-2 h-4 w-4"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"
                    />
                  </svg>
                  Download {selectedFormat.toUpperCase()} ({selectedResolution})
                </>
              )}
            </Button>

            <Button onClick={() => setShowOptions(false)} variant="ghost" className="w-full">
              Cancel
            </Button>
          </div>
        )}

        {/* Action Buttons */}
        {!showOptions && (
          <div className="flex gap-2">
            <Button onClick={handleQuickDownload} disabled={isDownloading} className="flex-1">
              {isDownloading ? (
                <>
                  <div className="mr-2 h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                  Downloading...
                </>
              ) : (
                <>
                  <svg
                    className="mr-2 h-4 w-4"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"
                    />
                  </svg>
                  Download
                </>
              )}
            </Button>

            <Button onClick={() => setShowOptions(true)} variant="outline">
              <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z"
                />
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"
                />
              </svg>
            </Button>

            <Button
              onClick={handleRegenerate}
              disabled={isRegenerating}
              variant="outline"
              className="relative"
            >
              {isRegenerating ? (
                <>
                  <div className="mr-2 h-4 w-4 animate-spin rounded-full border-2 border-gray-600 border-t-transparent" />
                  Regenerating...
                </>
              ) : (
                <>
                  <svg
                    className="mr-2 h-4 w-4"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
                    />
                  </svg>
                  Regenerate
                  {/* Requirement 9.6: Show free regeneration status */}
                  {hasFreeRegenerationRemaining && (
                    <span className="ml-1 rounded bg-green-100 px-1.5 py-0.5 text-xs font-medium text-green-700">
                      Free
                    </span>
                  )}
                </>
              )}
            </Button>
          </div>
        )}
      </div>
    </Card>
  )
}
