'use client'

import { useState } from 'react'
import { Card } from '@/components/ui/card'
import { cn } from '@/lib/utils'

interface AIModel {
  id: string
  name: string
  gender: 'male' | 'female' | 'non-binary'
  ethnicity: string
  bodyType: 'athletic' | 'slim' | 'curvy' | 'plus' | 'average'
  ageRange: '18-25' | '26-35' | '36-45' | '46+'
  description: string
  sampleImageUrls: string[]
  isActive: boolean
  createdAt: string
}

interface ModelCardProps {
  model: AIModel
  isSelected: boolean
  onSelect: (modelId: string) => void
}

/**
 * ModelCard Component
 *
 * Displays an individual AI model with sample images and metadata.
 * Shows sample images on hover and highlights when selected.
 *
 * Requirements: 3.1, 3.2, 3.4, 3.7
 */
export function ModelCard({ model, isSelected, onSelect }: ModelCardProps) {
  const [currentImageIndex, setCurrentImageIndex] = useState(0)
  const [isHovered, setIsHovered] = useState(false)

  // Cycle through sample images on hover
  const handleMouseEnter = () => {
    setIsHovered(true)
    if (model.sampleImageUrls.length > 1) {
      const interval = setInterval(() => {
        setCurrentImageIndex((prev) => (prev + 1) % model.sampleImageUrls.length)
      }, 1000)

      // Store interval ID to clear on mouse leave
      ;(window as any).__modelCardInterval = interval
    }
  }

  const handleMouseLeave = () => {
    setIsHovered(false)
    setCurrentImageIndex(0)

    // Clear the interval
    if ((window as any).__modelCardInterval) {
      clearInterval((window as any).__modelCardInterval)
      ;(window as any).__modelCardInterval = null
    }
  }

  const handleClick = () => {
    onSelect(model.id)
  }

  // Format body type for display
  const formatBodyType = (bodyType: string) => {
    return bodyType.charAt(0).toUpperCase() + bodyType.slice(1)
  }

  // Get the current sample image URL
  const currentImageUrl = model.sampleImageUrls[currentImageIndex] || '/placeholder-model.jpg'

  return (
    <Card
      className={cn(
        'cursor-pointer transition-all duration-200 overflow-hidden',
        'hover:shadow-lg hover:scale-105',
        isSelected && 'ring-2 ring-primary ring-offset-2 shadow-lg'
      )}
      onClick={handleClick}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
    >
      {/* Model Image */}
      <div className="relative aspect-[3/4] bg-gray-100 overflow-hidden">
        <img
          src={currentImageUrl}
          alt={`${model.name} sample`}
          className="w-full h-full object-cover transition-opacity duration-300"
        />

        {/* Sample count indicator */}
        {model.sampleImageUrls.length > 1 && (
          <div className="absolute bottom-2 right-2 bg-black/60 text-white text-xs px-2 py-1 rounded">
            {currentImageIndex + 1} / {model.sampleImageUrls.length}
          </div>
        )}

        {/* Selected indicator */}
        {isSelected && (
          <div className="absolute top-2 right-2 bg-primary text-white text-xs px-2 py-1 rounded font-medium">
            Selected
          </div>
        )}
      </div>

      {/* Model Info */}
      <div className="p-4 space-y-2">
        {/* Model Name */}
        <h3 className="font-semibold text-lg">{model.name}</h3>

        {/* Demographics */}
        <div className="space-y-1 text-sm text-gray-600">
          <div className="flex items-center gap-2">
            <span className="font-medium">Gender:</span>
            <span className="capitalize">{model.gender}</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="font-medium">Ethnicity:</span>
            <span>{model.ethnicity}</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="font-medium">Body Type:</span>
            <span>{formatBodyType(model.bodyType)}</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="font-medium">Age Range:</span>
            <span>{model.ageRange}</span>
          </div>
        </div>

        {/* Description */}
        {model.description && (
          <p className="text-sm text-gray-500 line-clamp-2 mt-2">{model.description}</p>
        )}

        {/* Sample count */}
        <div className="text-xs text-gray-400 mt-2">
          {model.sampleImageUrls.length} sample{model.sampleImageUrls.length !== 1 ? 's' : ''}
        </div>
      </div>
    </Card>
  )
}
