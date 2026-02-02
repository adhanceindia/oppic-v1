'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'

interface BatchDownloadProps {
  generationIds: string[]
  onComplete?: () => void
}

/**
 * BatchDownload Component
 *
 * Handles batch downloading of multiple generations.
 * Downloads files individually (browser limitation for ZIP).
 *
 * Requirements: 6.5
 */
export function BatchDownload({ generationIds, onComplete }: BatchDownloadProps) {
  const [isDownloading, setIsDownloading] = useState(false)
  const [progress, setProgress] = useState(0)
  const [error, setError] = useState<string | null>(null)
  const [downloadResults, setDownloadResults] = useState<{
    successful: number
    failed: number
  } | null>(null)

  const handleBatchDownload = async () => {
    if (generationIds.length === 0) {
      setError('No generations selected')
      return
    }

    setIsDownloading(true)
    setError(null)
    setProgress(0)
    setDownloadResults(null)

    try {
      // Request batch download URLs
      const response = await fetch('/api/generations/batch-download', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ generationIds }),
      })

      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.error?.message || 'Failed to prepare batch download')
      }

      const data = await response.json()

      // Download each file
      let successful = 0
      let failed = 0

      for (let i = 0; i < data.downloads.length; i++) {
        const download = data.downloads[i]

        if (download.downloadUrl) {
          try {
            // Trigger download
            const link = document.createElement('a')
            link.href = download.downloadUrl
            link.download = download.filename
            link.target = '_blank'
            document.body.appendChild(link)
            link.click()
            document.body.removeChild(link)

            successful++

            // Small delay between downloads to avoid browser blocking
            if (i < data.downloads.length - 1) {
              await new Promise((resolve) => setTimeout(resolve, 500))
            }
          } catch (err) {
            console.error(`Failed to download ${download.filename}:`, err)
            failed++
          }
        } else {
          failed++
        }

        // Update progress
        setProgress(Math.round(((i + 1) / data.downloads.length) * 100))
      }

      setDownloadResults({ successful, failed })

      if (onComplete) {
        onComplete()
      }
    } catch (error) {
      console.error('Batch download error:', error)
      setError(error instanceof Error ? error.message : 'Failed to download images')
    } finally {
      setIsDownloading(false)
    }
  }

  return (
    <Card className="p-4">
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="font-semibold text-gray-900">Batch Download</h3>
            <p className="text-sm text-gray-600">
              {generationIds.length} {generationIds.length === 1 ? 'image' : 'images'} selected
            </p>
          </div>

          <Button
            onClick={handleBatchDownload}
            disabled={isDownloading || generationIds.length === 0}
          >
            {isDownloading ? (
              <>
                <div className="mr-2 h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                Downloading...
              </>
            ) : (
              <>
                <svg className="mr-2 h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"
                  />
                </svg>
                Download All
              </>
            )}
          </Button>
        </div>

        {/* Progress Bar */}
        {isDownloading && (
          <div className="space-y-2">
            <div className="h-2 w-full overflow-hidden rounded-full bg-gray-200">
              <div
                className="h-full bg-blue-600 transition-all duration-300"
                style={{ width: `${progress}%` }}
              />
            </div>
            <p className="text-xs text-gray-500 text-center">{progress}% complete</p>
          </div>
        )}

        {/* Error Message */}
        {error && (
          <div className="rounded-md bg-red-50 p-3">
            <p className="text-sm text-red-800">{error}</p>
          </div>
        )}

        {/* Results */}
        {downloadResults && (
          <div className="rounded-md bg-green-50 p-3">
            <p className="text-sm text-green-800">
              Successfully downloaded {downloadResults.successful}{' '}
              {downloadResults.successful === 1 ? 'image' : 'images'}
              {downloadResults.failed > 0 && ` (${downloadResults.failed} failed)`}
            </p>
          </div>
        )}

        {/* Info */}
        <p className="text-xs text-gray-500">
          Note: Files will be downloaded individually. Please allow pop-ups if prompted.
        </p>
      </div>
    </Card>
  )
}
