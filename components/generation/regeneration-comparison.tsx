'use client'

import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'

interface RegenerationComparisonProps {
  originalImageUrl: string
  regeneratedImageUrl: string
  originalGenerationId: string
  regeneratedGenerationId: string
  productName?: string
  onSelectOriginal?: () => void
  onSelectRegenerated?: () => void
  onClose?: () => void
}

/**
 * RegenerationComparison Component
 *
 * Displays side-by-side comparison of original and regenerated images.
 * Allows user to select which version they prefer.
 *
 * Requirement 9.5: Display side-by-side comparison of original vs regenerated
 */
export function RegenerationComparison({
  originalImageUrl,
  regeneratedImageUrl,
  originalGenerationId,
  regeneratedGenerationId,
  productName,
  onSelectOriginal,
  onSelectRegenerated,
  onClose,
}: RegenerationComparisonProps) {
  return (
    <Card className="overflow-hidden">
      <div className="border-b border-gray-200 bg-gray-50 px-6 py-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-lg font-semibold text-gray-900">Compare Versions</h3>
            {productName && <p className="text-sm text-gray-600">{productName}</p>}
          </div>
          {onClose && (
            <Button onClick={onClose} variant="ghost" size="sm">
              <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M6 18L18 6M6 6l12 12"
                />
              </svg>
            </Button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 p-6 md:grid-cols-2">
        {/* Original Image */}
        <div className="space-y-4">
          <div className="relative aspect-square w-full overflow-hidden rounded-lg border border-gray-200 bg-gray-100">
            <img
              src={originalImageUrl}
              alt="Original generation"
              className="h-full w-full object-contain"
            />
            <div className="absolute left-2 top-2 rounded bg-blue-600 px-2 py-1 text-xs font-medium text-white">
              Original
            </div>
          </div>

          {onSelectOriginal && (
            <Button onClick={onSelectOriginal} variant="outline" className="w-full">
              <svg className="mr-2 h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M5 13l4 4L19 7"
                />
              </svg>
              Use Original
            </Button>
          )}
        </div>

        {/* Regenerated Image */}
        <div className="space-y-4">
          <div className="relative aspect-square w-full overflow-hidden rounded-lg border border-gray-200 bg-gray-100">
            <img
              src={regeneratedImageUrl}
              alt="Regenerated version"
              className="h-full w-full object-contain"
            />
            <div className="absolute left-2 top-2 rounded bg-green-600 px-2 py-1 text-xs font-medium text-white">
              Regenerated
            </div>
          </div>

          {onSelectRegenerated && (
            <Button onClick={onSelectRegenerated} variant="outline" className="w-full">
              <svg className="mr-2 h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M5 13l4 4L19 7"
                />
              </svg>
              Use Regenerated
            </Button>
          )}
        </div>
      </div>

      <div className="border-t border-gray-200 bg-gray-50 px-6 py-4">
        <p className="text-sm text-gray-600">
          Both versions use the same model, pose, and settings but with different random seeds for
          variation.
        </p>
      </div>
    </Card>
  )
}
