'use client'

import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'

interface ModelFilterProps {
  filters: {
    gender: string | null
    ethnicity: string | null
    bodyType: string | null
    ageRange: string | null
  }
  onFilterChange: (filterType: string, value: string | null) => void
  onClearFilters: () => void
}

/**
 * ModelFilter Component
 *
 * Provides filtering controls for AI models by gender, ethnicity, body type, and age range.
 *
 * Requirements: 3.2
 */
export function ModelFilter({ filters, onFilterChange, onClearFilters }: ModelFilterProps) {
  const genderOptions = [
    { value: 'male', label: 'Male' },
    { value: 'female', label: 'Female' },
    { value: 'non-binary', label: 'Non-Binary' },
  ]

  const ethnicityOptions = [
    { value: 'Asian', label: 'Asian' },
    { value: 'Black', label: 'Black' },
    { value: 'White', label: 'White' },
    { value: 'Latinx', label: 'Latinx' },
    { value: 'Middle Eastern', label: 'Middle Eastern' },
  ]

  const bodyTypeOptions = [
    { value: 'athletic', label: 'Athletic' },
    { value: 'slim', label: 'Slim' },
    { value: 'curvy', label: 'Curvy' },
    { value: 'plus', label: 'Plus' },
    { value: 'average', label: 'Average' },
  ]

  const ageRangeOptions = [
    { value: '18-25', label: '18-25' },
    { value: '26-35', label: '26-35' },
    { value: '36-45', label: '36-45' },
    { value: '46+', label: '46+' },
  ]

  const hasActiveFilters = Object.values(filters).some((value) => value !== null)

  return (
    <Card className="p-4 space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="font-semibold text-lg">Filter Models</h3>
        {hasActiveFilters && (
          <Button variant="ghost" size="sm" onClick={onClearFilters} className="text-sm">
            Clear All
          </Button>
        )}
      </div>

      {/* Gender Filter */}
      <div className="space-y-2">
        <label className="text-sm font-medium text-gray-700">Gender</label>
        <div className="flex flex-wrap gap-2">
          {genderOptions.map((option) => (
            <Button
              key={option.value}
              variant={filters.gender === option.value ? 'default' : 'outline'}
              size="sm"
              onClick={() =>
                onFilterChange('gender', filters.gender === option.value ? null : option.value)
              }
            >
              {option.label}
            </Button>
          ))}
        </div>
      </div>

      {/* Ethnicity Filter */}
      <div className="space-y-2">
        <label className="text-sm font-medium text-gray-700">Ethnicity</label>
        <div className="flex flex-wrap gap-2">
          {ethnicityOptions.map((option) => (
            <Button
              key={option.value}
              variant={filters.ethnicity === option.value ? 'default' : 'outline'}
              size="sm"
              onClick={() =>
                onFilterChange(
                  'ethnicity',
                  filters.ethnicity === option.value ? null : option.value
                )
              }
            >
              {option.label}
            </Button>
          ))}
        </div>
      </div>

      {/* Body Type Filter */}
      <div className="space-y-2">
        <label className="text-sm font-medium text-gray-700">Body Type</label>
        <div className="flex flex-wrap gap-2">
          {bodyTypeOptions.map((option) => (
            <Button
              key={option.value}
              variant={filters.bodyType === option.value ? 'default' : 'outline'}
              size="sm"
              onClick={() =>
                onFilterChange('bodyType', filters.bodyType === option.value ? null : option.value)
              }
            >
              {option.label}
            </Button>
          ))}
        </div>
      </div>

      {/* Age Range Filter */}
      <div className="space-y-2">
        <label className="text-sm font-medium text-gray-700">Age Range</label>
        <div className="flex flex-wrap gap-2">
          {ageRangeOptions.map((option) => (
            <Button
              key={option.value}
              variant={filters.ageRange === option.value ? 'default' : 'outline'}
              size="sm"
              onClick={() =>
                onFilterChange('ageRange', filters.ageRange === option.value ? null : option.value)
              }
            >
              {option.label}
            </Button>
          ))}
        </div>
      </div>
    </Card>
  )
}
