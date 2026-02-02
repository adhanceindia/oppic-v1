'use client'

import { useState } from 'react'
import { ModelLibrary } from '@/components/models'
import { Button } from '@/components/ui/button'
import { useRouter } from 'next/navigation'

/**
 * Model Selection Page
 *
 * Allows users to browse and select AI models for image generation.
 *
 * Requirements: 3.1, 3.2, 3.4, 3.6, 3.7
 */
export default function ModelsPage() {
  const [selectedModelId, setSelectedModelId] = useState<string | null>(null)
  const router = useRouter()

  const handleContinue = () => {
    if (selectedModelId) {
      // In a real flow, this would navigate to pose selection or generation
      // For now, we'll just show an alert
      alert(`Selected model: ${selectedModelId}. Next step: Pose selection`)
      // router.push(`/generate?modelId=${selectedModelId}`)
    }
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="container mx-auto px-4 py-8">
        {/* Page Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold mb-2">Choose Your AI Model</h1>
          <p className="text-gray-600">
            Select from our diverse collection of AI models to represent your brand
          </p>
        </div>

        {/* Model Library */}
        <ModelLibrary selectedModelId={selectedModelId} onModelSelect={setSelectedModelId} />

        {/* Action Buttons */}
        <div className="mt-8 flex items-center justify-between">
          <Button variant="outline" onClick={() => router.back()}>
            Back
          </Button>
          <Button onClick={handleContinue} disabled={!selectedModelId}>
            Continue to Pose Selection
          </Button>
        </div>
      </div>
    </div>
  )
}
