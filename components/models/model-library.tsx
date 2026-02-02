'use client'

import { useState, useEffect } from 'react'
import { ModelCard } from './model-card'
import { ModelFilter } from './model-filter'
import { Button } from '@/components/ui/button'
import { HelpText } from '@/components/ui/tooltip'
import axios from 'axios'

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

interface ModelLibraryProps {
  selectedModelId: string | null
  onModelSelect: (modelId: string) => void
}

/**
 * ModelLibrary Component
 *
 * Displays a grid of AI models with filtering capabilities.
 * Manages model selection state and communicates with the models API.
 *
 * Requirements: 3.1, 3.2, 3.4, 3.5, 3.6, 3.7
 */
export function ModelLibrary({ selectedModelId, onModelSelect }: ModelLibraryProps) {
  const [models, setModels] = useState<AIModel[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [filters, setFilters] = useState({
    gender: null as string | null,
    ethnicity: null as string | null,
    bodyType: null as string | null,
    ageRange: null as string | null,
  })

  // Fetch models from API
  const fetchModels = async () => {
    try {
      setLoading(true)
      setError(null)

      // Build query parameters
      const params = new URLSearchParams()
      if (filters.gender) params.append('gender', filters.gender)
      if (filters.ethnicity) params.append('ethnicity', filters.ethnicity)
      if (filters.bodyType) params.append('bodyType', filters.bodyType)
      if (filters.ageRange) params.append('ageRange', filters.ageRange)

      const response = await axios.get(`/api/models?${params.toString()}`)
      setModels(response.data.models)
    } catch (err: any) {
      console.error('Error fetching models:', err)
      setError(err.response?.data?.error?.message || 'Failed to load models')
    } finally {
      setLoading(false)
    }
  }

  // Fetch models on mount and when filters change
  useEffect(() => {
    fetchModels()
  }, [filters])

  // Handle filter changes
  const handleFilterChange = (filterType: string, value: string | null) => {
    setFilters((prev) => ({
      ...prev,
      [filterType]: value,
    }))
  }

  // Clear all filters
  const handleClearFilters = () => {
    setFilters({
      gender: null,
      ethnicity: null,
      bodyType: null,
      ageRange: null,
    })
  }

  // Handle model selection
  const handleModelSelect = (modelId: string) => {
    onModelSelect(modelId)
  }

  // Handle random model selection
  const handleRandomSelect = () => {
    if (models.length > 0) {
      const randomIndex = Math.floor(Math.random() * models.length)
      handleModelSelect(models[randomIndex].id)
    }
  }

  // Loading state
  if (loading) {
    return (
      <div className="space-y-4 md:space-y-6">
        <div className="flex items-center justify-between">
          <h2 className="text-xl md:text-2xl font-bold">Select AI Model</h2>
        </div>
        <div className="flex items-center justify-center py-12">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
        </div>
      </div>
    )
  }

  // Error state
  if (error) {
    return (
      <div className="space-y-4 md:space-y-6">
        <div className="flex items-center justify-between">
          <h2 className="text-xl md:text-2xl font-bold">Select AI Model</h2>
        </div>
        <div className="bg-red-50 border border-red-200 rounded-lg p-4">
          <p className="text-sm md:text-base text-red-800">{error}</p>
          <Button variant="outline" size="sm" onClick={fetchModels} className="mt-2">
            Try Again
          </Button>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-4 md:space-y-6">
      {/* Header - Requirement 14.1: Responsive text and spacing */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h2 className="text-xl md:text-2xl font-bold">Select AI Model</h2>
          <p className="text-sm md:text-base text-gray-600 mt-1">
            Choose from {models.length} diverse AI model{models.length !== 1 ? 's' : ''}
          </p>
        </div>
        <Button 
          variant="outline" 
          onClick={handleRandomSelect} 
          disabled={models.length === 0}
          className="w-full sm:w-auto"
        >
          Random Selection
        </Button>
      </div>

      {/* Requirement 15.5: Help text explaining model selection */}
      <HelpText>
        Our AI models represent diverse demographics and body types. 
        Select a model that best matches your target audience for authentic, professional results.
      </HelpText>

      {/* Filter Panel */}
      <ModelFilter
        filters={filters}
        onFilterChange={handleFilterChange}
        onClearFilters={handleClearFilters}
      />

      {/* Models Grid - Requirement 14.4: 2 columns on mobile, more on larger screens */}
      {models.length === 0 ? (
        <div className="text-center py-12">
          <p className="text-sm md:text-base text-gray-500">
            No models found matching your filters. Try adjusting your selection.
          </p>
          <Button variant="outline" onClick={handleClearFilters} className="mt-4">
            Clear Filters
          </Button>
        </div>
      ) : (
        <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3 md:gap-6">
          {models.map((model) => (
            <ModelCard
              key={model.id}
              model={model}
              isSelected={selectedModelId === model.id}
              onSelect={handleModelSelect}
            />
          ))}
        </div>
      )}

      {/* Selected Model Info */}
      {selectedModelId && (
        <div className="bg-primary/10 border border-primary/20 rounded-lg p-3 md:p-4">
          <p className="text-xs md:text-sm font-medium">
            Selected Model: {models.find((m) => m.id === selectedModelId)?.name}
          </p>
        </div>
      )}
    </div>
  )
}
