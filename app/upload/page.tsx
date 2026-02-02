'use client'

import { useState } from 'react'
import { ImageUploader, ImagePreview } from '@/components/upload'
import { Card } from '@/components/ui/card'
import { FileValidationResult } from '@/lib/validation'

interface UploadResult {
  uploadId: string
  previewUrl: string
  originalUrl: string
  metadata: {
    width: number
    height: number
    format: string
    sizeBytes: number
  }
  createdAt: string
}

export default function UploadPage() {
  const [uploads, setUploads] = useState<UploadResult[]>([])
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)

  const handleUploadComplete = (result: UploadResult) => {
    setUploads((prev) => [result, ...prev])
    setSuccess('Image uploaded successfully!')
    setError(null)
    setTimeout(() => setSuccess(null), 3000)
  }

  const handleUploadError = (errorMessage: string) => {
    setError(errorMessage)
    setSuccess(null)
  }

  const handleValidationError = (validationResult: FileValidationResult) => {
    setError(validationResult.error || 'Validation failed')
    setSuccess(null)
  }

  const handleDelete = async (uploadId: string) => {
    // TODO: Implement delete API endpoint
    setUploads((prev) => prev.filter((u) => u.uploadId !== uploadId))
  }

  return (
    <div className="container mx-auto px-4 py-8 max-w-6xl">
      <div className="mb-8">
        <h1 className="text-3xl font-bold mb-2">Upload Product Images</h1>
        <p className="text-gray-600">
          Upload your product images to generate professional model photos
        </p>
      </div>

      {/* Error/Success Messages */}
      {error && (
        <Card className="mb-6 p-4 bg-red-50 border-red-200">
          <p className="text-red-800 text-sm">{error}</p>
        </Card>
      )}

      {success && (
        <Card className="mb-6 p-4 bg-green-50 border-green-200">
          <p className="text-green-800 text-sm">{success}</p>
        </Card>
      )}

      {/* Upload Section */}
      <div className="mb-8">
        <ImageUploader
          onUploadComplete={handleUploadComplete}
          onUploadError={handleUploadError}
          onValidationError={handleValidationError}
        />
      </div>

      {/* Uploaded Images Gallery */}
      {uploads.length > 0 && (
        <div>
          <h2 className="text-2xl font-semibold mb-4">Your Uploads</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {uploads.map((upload) => (
              <ImagePreview
                key={upload.uploadId}
                uploadId={upload.uploadId}
                previewUrl={upload.previewUrl}
                originalUrl={upload.originalUrl}
                metadata={upload.metadata}
                onDelete={handleDelete}
              />
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
