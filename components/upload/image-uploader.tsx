'use client'

import { useState, useRef, DragEvent, ChangeEvent, useEffect } from 'react'
import { Upload, X, Camera } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Tooltip, HelpText } from '@/components/ui/tooltip'
import { validateUploadFile, FileValidationResult } from '@/lib/validation'
import { InlineError, ProgressBar, useToast } from '@/components/error'

interface ImageUploaderProps {
  onUploadStart?: () => void
  onUploadComplete?: (result: UploadResult) => void
  onUploadError?: (error: string) => void
  onValidationError?: (error: FileValidationResult) => void
}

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

export function ImageUploader({
  onUploadStart,
  onUploadComplete,
  onUploadError,
  onValidationError,
}: ImageUploaderProps) {
  const [isDragging, setIsDragging] = useState(false)
  const [isUploading, setIsUploading] = useState(false)
  const [uploadProgress, setUploadProgress] = useState(0)
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [isMobile, setIsMobile] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const cameraInputRef = useRef<HTMLInputElement>(null)
  const toast = useToast()

  // Detect mobile device on mount
  useEffect(() => {
    const checkMobile = () => {
      setIsMobile(window.innerWidth < 768)
    }
    checkMobile()
    window.addEventListener('resize', checkMobile)
    return () => window.removeEventListener('resize', checkMobile)
  }, [])

  const handleDragEnter = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault()
    e.stopPropagation()
    setIsDragging(true)
  }

  const handleDragLeave = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault()
    e.stopPropagation()
    setIsDragging(false)
  }

  const handleDragOver = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault()
    e.stopPropagation()
  }

  const handleDrop = async (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault()
    e.stopPropagation()
    setIsDragging(false)

    const files = e.dataTransfer.files
    if (files && files.length > 0) {
      await handleFile(files[0])
    }
  }

  const handleFileInputChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files
    if (files && files.length > 0) {
      await handleFile(files[0])
    }
  }

  const handleFile = async (file: File) => {
    // Clear previous errors
    setError(null)

    // Client-side validation
    const validationResult = await validateUploadFile(file)

    if (!validationResult.valid) {
      const errorMsg = validationResult.errors.join(', ')
      setError(errorMsg)
      toast.error('Invalid File', errorMsg)
      onValidationError?.(validationResult)
      return
    }

    // Set selected file and preview
    setSelectedFile(file)
    const objectUrl = URL.createObjectURL(file)
    setPreviewUrl(objectUrl)
  }

  const handleUpload = async () => {
    if (!selectedFile) return

    setIsUploading(true)
    setUploadProgress(0)
    setError(null)
    onUploadStart?.()

    try {
      const formData = new FormData()
      formData.append('file', selectedFile)

      // Simulate progress (since we can't track actual upload progress easily)
      const progressInterval = setInterval(() => {
        setUploadProgress((prev) => {
          if (prev >= 90) {
            clearInterval(progressInterval)
            return 90
          }
          return prev + 10
        })
      }, 200)

      const response = await fetch('/api/uploads', {
        method: 'POST',
        body: formData,
      })

      clearInterval(progressInterval)
      setUploadProgress(100)

      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.error?.message || 'Upload failed')
      }

      const result: UploadResult = await response.json()
      toast.success('Upload Complete', 'Your image is ready for generation')
      onUploadComplete?.(result)

      // Reset state
      setSelectedFile(null)
      setPreviewUrl(null)
      setUploadProgress(0)
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Upload failed'
      setError(errorMessage)
      toast.error('Upload Failed', errorMessage)
      onUploadError?.(errorMessage)
    } finally {
      setIsUploading(false)
    }
  }

  const handleClear = () => {
    setSelectedFile(null)
    setError(null)
    if (previewUrl) {
      URL.revokeObjectURL(previewUrl)
      setPreviewUrl(null)
    }
    if (fileInputRef.current) {
      fileInputRef.current.value = ''
    }
  }

  const handleClickUpload = () => {
    fileInputRef.current?.click()
  }

  const handleClickCamera = () => {
    cameraInputRef.current?.click()
  }

  return (
    <div className="w-full space-y-4">
      {/* Requirement 15.5: Help text throughout interface */}
      <HelpText>
        Upload a clear photo of your product on a plain background for best results. 
        The AI will place your product on a professional model.
      </HelpText>

      {error && (
        <InlineError
          message={error}
          onRetry={() => {
            setError(null)
            if (selectedFile) {
              handleUpload()
            }
          }}
        />
      )}

      {!selectedFile ? (
        <div className="space-y-3">
          <Card
            className={`
              relative border-2 border-dashed rounded-lg p-6 md:p-8 text-center cursor-pointer
              transition-colors duration-200
              ${
                isDragging ? 'border-primary bg-primary/5' : 'border-gray-300 hover:border-primary/50'
              }
            `}
            onDragEnter={handleDragEnter}
            onDragLeave={handleDragLeave}
            onDragOver={handleDragOver}
            onDrop={handleDrop}
            onClick={handleClickUpload}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/jpg,image/png,image/heic"
              onChange={handleFileInputChange}
              className="hidden"
            />

            <div className="flex flex-col items-center gap-3 md:gap-4">
              <div className="w-12 h-12 md:w-16 md:h-16 rounded-full bg-primary/10 flex items-center justify-center">
                <Upload className="w-6 h-6 md:w-8 md:h-8 text-primary" />
              </div>

              <div>
                <p className="text-base md:text-lg font-medium mb-1">
                  {isMobile ? 'Tap to select image' : 'Drop your product image here'}
                </p>
                <p className="text-xs md:text-sm text-gray-500">
                  {isMobile ? 'or use camera below' : 'or click to browse'}
                </p>
              </div>

              <div className="text-xs text-gray-400 space-y-1">
                <p>Supported formats: JPG, PNG, HEIC</p>
                <p>Maximum size: 10MB</p>
                <p className="hidden md:block">Minimum dimensions: 512x512 pixels</p>
              </div>

              {/* Requirement 15.4: Tooltip for additional help */}
              <Tooltip 
                content="For best results, use high-quality product photos with good lighting and minimal background clutter. The AI works best with clear, well-lit images."
                position="bottom"
              >
                <button className="text-xs text-primary hover:underline flex items-center gap-1">
                  Need help choosing an image?
                </button>
              </Tooltip>
            </div>
          </Card>

          {/* Mobile Camera Capture Button - Requirement 14.3 */}
          {isMobile && (
            <Button
              onClick={handleClickCamera}
              variant="outline"
              className="w-full h-12 gap-2"
              type="button"
            >
              <Camera className="w-5 h-5" />
              Take Photo with Camera
            </Button>
          )}

          {/* Hidden camera input for mobile */}
          <input
            ref={cameraInputRef}
            type="file"
            accept="image/jpeg,image/jpg,image/png"
            capture="environment"
            onChange={handleFileInputChange}
            className="hidden"
          />
        </div>
      ) : (
        <div className="space-y-4">
          <Card className="p-3 md:p-4">
            <div className="flex items-start gap-3 md:gap-4">
              {previewUrl && (
                <img 
                  src={previewUrl} 
                  alt="Preview" 
                  className="w-20 h-20 md:w-24 md:h-24 object-cover rounded"
                  loading="lazy"
                />
              )}

              <div className="flex-1 min-w-0">
                <p className="font-medium truncate text-sm md:text-base">{selectedFile.name}</p>
                <p className="text-xs md:text-sm text-gray-500">
                  {(selectedFile.size / (1024 * 1024)).toFixed(2)} MB
                </p>

                {isUploading && (
                  <div className="mt-2">
                    <ProgressBar
                      progress={uploadProgress}
                      label="Uploading..."
                      showPercentage
                    />
                  </div>
                )}
              </div>

              {!isUploading && (
                <Button variant="ghost" size="sm" onClick={handleClear} className="shrink-0 h-11 w-11 md:h-10 md:w-10">
                  <X className="w-4 h-4" />
                </Button>
              )}
            </div>
          </Card>

          {!isUploading && (
            <div className="flex gap-2">
              <Button onClick={handleUpload} className="flex-1 h-11 md:h-10" disabled={isUploading}>
                Upload Image
              </Button>
              <Button variant="outline" onClick={handleClear} disabled={isUploading} className="h-11 md:h-10">
                Cancel
              </Button>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
