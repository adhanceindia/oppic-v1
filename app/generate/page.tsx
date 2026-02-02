'use client'

import { useState, useEffect } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { GenerationForm } from '@/components/generation'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'

/**
 * Generate Page
 *
 * Displays the generation form with selected parameters.
 * Expects query parameters: uploadId, modelId, poseId
 * Optional: environment, lighting
 */
export default function GeneratePage() {
  const router = useRouter()
  const searchParams = useSearchParams()

  const uploadId = searchParams.get('uploadId')
  const modelId = searchParams.get('modelId')
  const poseId = searchParams.get('poseId')
  const environment = (searchParams.get('environment') as any) || 'studio_white'
  const lighting = (searchParams.get('lighting') as any) || 'soft_studio'

  const [isLoading, setIsLoading] = useState(true)
  const [uploadData, setUploadData] = useState<any>(null)
  const [modelData, setModelData] = useState<any>(null)
  const [poseData, setPoseData] = useState<any>(null)

  useEffect(() => {
    const fetchData = async () => {
      if (!uploadId || !modelId || !poseId) {
        setIsLoading(false)
        return
      }

      try {
        // Fetch upload details
        const uploadRes = await fetch(`/api/uploads/${uploadId}`)
        if (uploadRes.ok) {
          const upload = await uploadRes.json()
          setUploadData(upload)
        }

        // Fetch model details
        const modelsRes = await fetch('/api/models')
        if (modelsRes.ok) {
          const { models } = await modelsRes.json()
          const model = models.find((m: any) => m.id === modelId)
          setModelData(model)
        }

        // Fetch pose details
        const posesRes = await fetch(`/api/models/${modelId}/poses`)
        if (posesRes.ok) {
          const { poses } = await posesRes.json()
          const pose = poses.find((p: any) => p.id === poseId)
          setPoseData(pose)
        }
      } catch (error) {
        console.error('Error fetching data:', error)
      } finally {
        setIsLoading(false)
      }
    }

    fetchData()
  }, [uploadId, modelId, poseId])

  const handleGenerationComplete = (result: any) => {
    // Redirect to generation result page or history
    router.push(`/generations/${result.jobId}`)
  }

  if (isLoading) {
    return (
      <div className="container mx-auto max-w-4xl px-4 py-6 md:py-8">
        <div className="flex items-center justify-center py-12">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-gray-300 border-t-blue-600" />
        </div>
      </div>
    )
  }

  if (!uploadId || !modelId || !poseId) {
    return (
      <div className="container mx-auto max-w-4xl px-4 py-6 md:py-8">
        <Card className="p-4 md:p-6">
          <h1 className="text-xl md:text-2xl font-bold text-gray-900">Missing Parameters</h1>
          <p className="mt-2 text-sm md:text-base text-gray-600">
            Please select an upload, model, and pose before generating.
          </p>
          <Button onClick={() => router.push('/upload')} className="mt-4">
            Go to Upload
          </Button>
        </Card>
      </div>
    )
  }

  return (
    <div className="container mx-auto max-w-4xl px-4 py-6 md:py-8">
      <div className="mb-4 md:mb-6">
        <h1 className="text-2xl md:text-3xl font-bold text-gray-900">Generate Image</h1>
        <p className="mt-2 text-sm md:text-base text-gray-600">
          Review your selections and generate your professional product photo.
        </p>
      </div>

      {/* Selection Summary - Requirement 14.1: Responsive grid */}
      <Card className="mb-4 md:mb-6 p-4 md:p-6">
        <h2 className="mb-3 md:mb-4 text-base md:text-lg font-semibold text-gray-900">Your Selections</h2>

        <div className="grid gap-4 md:gap-6 grid-cols-1 sm:grid-cols-3">
          {/* Upload */}
          <div>
            <h3 className="mb-2 text-xs md:text-sm font-medium text-gray-700">Product Image</h3>
            {uploadData ? (
              <div className="space-y-2">
                {uploadData.thumbnailUrl && (
                  <img
                    src={uploadData.thumbnailUrl}
                    alt="Product"
                    className="h-24 w-24 md:h-32 md:w-32 rounded-lg object-cover mx-auto sm:mx-0"
                  />
                )}
                <p className="text-xs md:text-sm text-gray-600 text-center sm:text-left">
                  {uploadData.productName || 'Uploaded image'}
                </p>
              </div>
            ) : (
              <p className="text-xs md:text-sm text-gray-500">Loading...</p>
            )}
          </div>

          {/* Model */}
          <div>
            <h3 className="mb-2 text-xs md:text-sm font-medium text-gray-700">AI Model</h3>
            {modelData ? (
              <div className="space-y-2">
                {modelData.sampleImageUrls?.[0] && (
                  <img
                    src={modelData.sampleImageUrls[0]}
                    alt={modelData.name}
                    className="h-24 w-24 md:h-32 md:w-32 rounded-lg object-cover mx-auto sm:mx-0"
                  />
                )}
                <p className="text-xs md:text-sm font-medium text-gray-900 text-center sm:text-left">{modelData.name}</p>
                <p className="text-xs text-gray-500 text-center sm:text-left">
                  {modelData.gender} • {modelData.ethnicity}
                </p>
              </div>
            ) : (
              <p className="text-xs md:text-sm text-gray-500">Loading...</p>
            )}
          </div>

          {/* Pose */}
          <div>
            <h3 className="mb-2 text-xs md:text-sm font-medium text-gray-700">Pose & Settings</h3>
            {poseData ? (
              <div className="space-y-2">
                {poseData.previewImageUrl && (
                  <img
                    src={poseData.previewImageUrl}
                    alt={poseData.name}
                    className="h-24 w-24 md:h-32 md:w-32 rounded-lg object-cover mx-auto sm:mx-0"
                  />
                )}
                <p className="text-xs md:text-sm font-medium text-gray-900 text-center sm:text-left">{poseData.name}</p>
                <p className="text-xs text-gray-500 text-center sm:text-left">
                  {environment} • {lighting}
                </p>
              </div>
            ) : (
              <p className="text-xs md:text-sm text-gray-500">Loading...</p>
            )}
          </div>
        </div>

        <div className="mt-4 flex gap-2">
          <Button onClick={() => router.back()} variant="outline" size="sm" className="w-full sm:w-auto">
            Change Selections
          </Button>
        </div>
      </Card>

      {/* Generation Form */}
      <GenerationForm
        uploadId={uploadId}
        modelId={modelId}
        poseId={poseId}
        environment={environment}
        lighting={lighting}
        onGenerationComplete={handleGenerationComplete}
      />
    </div>
  )
}
