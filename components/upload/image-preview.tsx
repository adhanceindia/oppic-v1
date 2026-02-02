'use client'

import { useState } from 'react'
import { X, Download, Trash2 } from 'lucide-react'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'

interface ImagePreviewProps {
  uploadId: string
  previewUrl: string
  originalUrl: string
  metadata: {
    width: number
    height: number
    format: string
    sizeBytes: number
  }
  productName?: string
  onDelete?: (uploadId: string) => void
  onSelect?: (uploadId: string) => void
  selected?: boolean
}

export function ImagePreview({
  uploadId,
  previewUrl,
  originalUrl,
  metadata,
  productName,
  onDelete,
  onSelect,
  selected = false,
}: ImagePreviewProps) {
  const [isHovered, setIsHovered] = useState(false)
  const [showFullSize, setShowFullSize] = useState(false)

  const handleDownload = async () => {
    try {
      const response = await fetch(originalUrl)
      const blob = await response.blob()
      const url = window.URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = productName || `image_${uploadId}.${metadata.format}`
      document.body.appendChild(a)
      a.click()
      window.URL.revokeObjectURL(url)
      document.body.removeChild(a)
    } catch (error) {
      console.error('Download failed:', error)
    }
  }

  const handleDelete = () => {
    if (confirm('Are you sure you want to delete this image?')) {
      onDelete?.(uploadId)
    }
  }

  return (
    <>
      <Card
        className={`
          relative overflow-hidden cursor-pointer transition-all duration-200
          ${selected ? 'ring-2 ring-primary' : 'hover:shadow-lg'}
        `}
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
        onClick={() => onSelect?.(uploadId)}
      >
        <div className="aspect-square relative">
          <img
            src={previewUrl}
            alt={productName || 'Product image'}
            className="w-full h-full object-cover"
          />

          {isHovered && (
            <div className="absolute inset-0 bg-black/50 flex items-center justify-center gap-2 transition-opacity">
              <Button
                size="sm"
                variant="secondary"
                onClick={(e) => {
                  e.stopPropagation()
                  setShowFullSize(true)
                }}
              >
                View
              </Button>
              <Button
                size="sm"
                variant="secondary"
                onClick={(e) => {
                  e.stopPropagation()
                  handleDownload()
                }}
              >
                <Download className="w-4 h-4" />
              </Button>
              {onDelete && (
                <Button
                  size="sm"
                  variant="destructive"
                  onClick={(e) => {
                    e.stopPropagation()
                    handleDelete()
                  }}
                >
                  <Trash2 className="w-4 h-4" />
                </Button>
              )}
            </div>
          )}
        </div>

        <div className="p-3">
          {productName && <p className="font-medium text-sm truncate mb-1">{productName}</p>}
          <div className="flex items-center justify-between text-xs text-gray-500">
            <span>
              {metadata.width}x{metadata.height}
            </span>
            <span>{(metadata.sizeBytes / (1024 * 1024)).toFixed(2)} MB</span>
          </div>
        </div>
      </Card>

      {/* Full size modal */}
      {showFullSize && (
        <div
          className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4"
          onClick={() => setShowFullSize(false)}
        >
          <div className="relative max-w-4xl max-h-[90vh]">
            <Button
              variant="ghost"
              size="sm"
              className="absolute top-2 right-2 bg-white/10 hover:bg-white/20"
              onClick={() => setShowFullSize(false)}
            >
              <X className="w-4 h-4" />
            </Button>
            <img
              src={originalUrl}
              alt={productName || 'Product image'}
              className="max-w-full max-h-[90vh] object-contain"
              onClick={(e) => e.stopPropagation()}
            />
          </div>
        </div>
      )}
    </>
  )
}
