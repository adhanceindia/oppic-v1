'use client'

import { useState, useEffect } from 'react'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { HelpText } from '@/components/ui/tooltip'
import { cn } from '@/lib/utils'
import axios from 'axios'

interface Pose {
  id: string
  name: string
  description: string
  category: 'standing' | 'sitting' | 'motion' | 'lifestyle'
  previewImageUrl: string
  isActive: boolean
  popularityScore: number
  createdAt: string
}

interface PoseSelectorProps {
  modelId: string | null
  selectedPoseId: string | null
  onPoseSelect: (poseId: string) => void
}

/**
 * PoseSelector Component
 *
 * Displays available poses for the selected AI model.
 * Shows pose preview images with descriptions and allows selection.
 *
 * Requirements: 4.1, 4.4
 */
export function PoseSelector({ modelId, selectedPoseId, onPoseSelect }: PoseSelectorProps) {
  const [poses, setPoses] = useState<Pose[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // Fetch poses when model is selected
  useEffect(() => {
    if (!modelId) {
      setPoses([])
      return
    }

    const fetchPoses = async () => {
      try {
        setLoading(true)
        setError(null)

        const response = await axios.get(`/api/models/${modelId}/poses`)
        setPoses(response.data.poses)

        // Auto-select first pose if none selected
        if (!selectedPoseId && response.data.poses.length > 0) {
          onPoseSelect(response.data.poses[0].id)
        }
      } catch (err: any) {
        console.error('Error fetching poses:', err)
        setError(err.response?.data?.error?.message || 'Failed to load poses')
      } finally {
        setLoading(false)
      }
    }

    fetchPoses()
  }, [modelId])

  // If no model selected, show prompt
  if (!modelId) {
    return (
      <div className="space-y-4">
        <h3 className="text-xl font-semibold">Select Pose</h3>
        <div className="bg-gray-50 border border-gray-200 rounded-lg p-8 text-center">
          <p className="text-gray-500">Please select an AI model first</p>
        </div>
      </div>
    )
  }

  // Loading state
  if (loading) {
    return (
      <div className="space-y-4">
        <h3 className="text-xl font-semibold">Select Pose</h3>
        <div className="flex items-center justify-center py-8">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
        </div>
      </div>
    )
  }

  // Error state
  if (error) {
    return (
      <div className="space-y-4">
        <h3 className="text-xl font-semibold">Select Pose</h3>
        <div className="bg-red-50 border border-red-200 rounded-lg p-4">
          <p className="text-red-800 text-sm">{error}</p>
        </div>
      </div>
    )
  }

  // Group poses by category
  const posesByCategory = poses.reduce(
    (acc, pose) => {
      if (!acc[pose.category]) {
        acc[pose.category] = []
      }
      acc[pose.category].push(pose)
      return acc
    },
    {} as Record<string, Pose[]>
  )

  const categories = Object.keys(posesByCategory).sort()

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-xl font-semibold">Select Pose</h3>
          <p className="text-sm text-gray-600 mt-1">
            {poses.length} pose{poses.length !== 1 ? 's' : ''} available
          </p>
        </div>
      </div>

      {/* Requirement 15.5: Help text explaining poses */}
      <HelpText>
        Choose a pose that best showcases your product. 
        Hover over each pose to see its name and description.
      </HelpText>

      {/* Poses by Category */}
      <div className="space-y-6">
        {categories.map((category) => (
          <div key={category} className="space-y-3">
            {/* Category Header */}
            <h4 className="text-sm font-medium text-gray-700 uppercase tracking-wide">
              {category}
            </h4>

            {/* Poses Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
              {posesByCategory[category].map((pose) => (
                <PoseCard
                  key={pose.id}
                  pose={pose}
                  isSelected={selectedPoseId === pose.id}
                  onSelect={onPoseSelect}
                />
              ))}
            </div>
          </div>
        ))}
      </div>

      {/* Selected Pose Info */}
      {selectedPoseId && (
        <div className="bg-primary/10 border border-primary/20 rounded-lg p-4">
          <p className="text-sm font-medium">
            Selected Pose: {poses.find((p) => p.id === selectedPoseId)?.name}
          </p>
          <p className="text-xs text-gray-600 mt-1">
            {poses.find((p) => p.id === selectedPoseId)?.description}
          </p>
        </div>
      )}
    </div>
  )
}

/**
 * PoseCard Component
 *
 * Individual pose card with preview image and selection state.
 */
interface PoseCardProps {
  pose: Pose
  isSelected: boolean
  onSelect: (poseId: string) => void
}

function PoseCard({ pose, isSelected, onSelect }: PoseCardProps) {
  const [showTooltip, setShowTooltip] = useState(false)

  return (
    <div className="relative">
      <Card
        className={cn(
          'cursor-pointer transition-all duration-200 overflow-hidden',
          'hover:shadow-md hover:scale-105',
          isSelected && 'ring-2 ring-primary ring-offset-2 shadow-md'
        )}
        onClick={() => onSelect(pose.id)}
        onMouseEnter={() => setShowTooltip(true)}
        onMouseLeave={() => setShowTooltip(false)}
      >
        {/* Pose Preview Image */}
        <div className="relative aspect-[3/4] bg-gray-100 overflow-hidden">
          <img src={pose.previewImageUrl} alt={pose.name} className="w-full h-full object-cover" />

          {/* Selected indicator */}
          {isSelected && (
            <div className="absolute top-1 right-1 bg-primary text-white text-xs px-2 py-0.5 rounded font-medium">
              ✓
            </div>
          )}
        </div>

        {/* Pose Name */}
        <div className="p-2">
          <p className="text-xs font-medium text-center line-clamp-2">{pose.name}</p>
        </div>
      </Card>

      {/* Tooltip */}
      {showTooltip && (
        <div className="absolute z-10 bottom-full left-1/2 transform -translate-x-1/2 mb-2 w-48 bg-gray-900 text-white text-xs rounded-lg p-2 shadow-lg">
          <p className="font-medium">{pose.name}</p>
          <p className="text-gray-300 mt-1">{pose.description}</p>
          {/* Arrow */}
          <div className="absolute top-full left-1/2 transform -translate-x-1/2 -mt-1">
            <div className="border-4 border-transparent border-t-gray-900"></div>
          </div>
        </div>
      )}
    </div>
  )
}
