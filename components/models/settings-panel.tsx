'use client'

import { useState } from 'react'
import { Card } from '@/components/ui/card'
import { Label } from '@/components/ui/label'
import { HelpText } from '@/components/ui/tooltip'
import { cn } from '@/lib/utils'

interface SettingsPanelProps {
  environment: string
  lighting: string
  onEnvironmentChange: (environment: string) => void
  onLightingChange: (lighting: string) => void
}

/**
 * SettingsPanel Component
 *
 * Provides controls for selecting environment and lighting settings.
 * Displays options with visual previews and descriptions.
 *
 * Requirements: 4.2, 4.3, 4.4, 4.5
 */
export function SettingsPanel({
  environment,
  lighting,
  onEnvironmentChange,
  onLightingChange,
}: SettingsPanelProps) {
  const [showEnvironmentTooltip, setShowEnvironmentTooltip] = useState<string | null>(null)
  const [showLightingTooltip, setShowLightingTooltip] = useState<string | null>(null)

  // Environment options
  const environmentOptions = [
    {
      id: 'studio_white',
      name: 'Studio White',
      description:
        'Clean white studio background. Perfect for e-commerce product pages and professional catalogs.',
      icon: '🏢',
    },
    {
      id: 'outdoor',
      name: 'Outdoor',
      description:
        'Natural outdoor setting with soft natural light. Ideal for lifestyle and seasonal collections.',
      icon: '🌳',
    },
    {
      id: 'lifestyle_interior',
      name: 'Lifestyle Interior',
      description:
        'Modern interior setting with warm ambiance. Great for casual and contemporary fashion.',
      icon: '🏠',
    },
  ]

  // Lighting options
  const lightingOptions = [
    {
      id: 'soft_studio',
      name: 'Soft Studio',
      description:
        'Soft, diffused studio lighting with minimal shadows. Creates a professional, clean look.',
      icon: '💡',
    },
    {
      id: 'dramatic',
      name: 'Dramatic',
      description:
        'High-contrast lighting with defined shadows. Adds depth and visual interest to the image.',
      icon: '🔦',
    },
    {
      id: 'natural',
      name: 'Natural',
      description:
        'Natural daylight simulation with soft shadows. Perfect for authentic, lifestyle photography.',
      icon: '☀️',
    },
  ]

  return (
    <div className="space-y-6">
      {/* Requirement 15.5: Help text explaining settings */}
      <HelpText>
        Customize the environment and lighting to match your brand aesthetic. 
        Hover over each option to see detailed descriptions.
      </HelpText>

      {/* Environment Settings */}
      <div className="space-y-3">
        <Label className="text-base font-semibold">Environment</Label>
        <p className="text-sm text-gray-600">
          Choose the background setting for your generated image
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {environmentOptions.map((option) => (
            <SettingOption
              key={option.id}
              id={option.id}
              name={option.name}
              description={option.description}
              icon={option.icon}
              isSelected={environment === option.id}
              onSelect={onEnvironmentChange}
              showTooltip={showEnvironmentTooltip === option.id}
              onShowTooltip={() => setShowEnvironmentTooltip(option.id)}
              onHideTooltip={() => setShowEnvironmentTooltip(null)}
            />
          ))}
        </div>
      </div>

      {/* Lighting Settings */}
      <div className="space-y-3">
        <Label className="text-base font-semibold">Lighting</Label>
        <p className="text-sm text-gray-600">Select the lighting style for your generated image</p>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {lightingOptions.map((option) => (
            <SettingOption
              key={option.id}
              id={option.id}
              name={option.name}
              description={option.description}
              icon={option.icon}
              isSelected={lighting === option.id}
              onSelect={onLightingChange}
              showTooltip={showLightingTooltip === option.id}
              onShowTooltip={() => setShowLightingTooltip(option.id)}
              onHideTooltip={() => setShowLightingTooltip(null)}
            />
          ))}
        </div>
      </div>

      {/* Default Selection Info */}
      <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
        <p className="text-sm text-blue-800">
          <span className="font-medium">💡 Tip:</span> Default selections (Studio White + Soft
          Studio) provide the fastest workflow and most consistent results.
        </p>
      </div>
    </div>
  )
}

/**
 * SettingOption Component
 *
 * Individual setting option card with icon, name, and tooltip.
 */
interface SettingOptionProps {
  id: string
  name: string
  description: string
  icon: string
  isSelected: boolean
  onSelect: (id: string) => void
  showTooltip: boolean
  onShowTooltip: () => void
  onHideTooltip: () => void
}

function SettingOption({
  id,
  name,
  description,
  icon,
  isSelected,
  onSelect,
  showTooltip,
  onShowTooltip,
  onHideTooltip,
}: SettingOptionProps) {
  return (
    <div className="relative">
      <Card
        className={cn(
          'cursor-pointer transition-all duration-200 p-4',
          'hover:shadow-md hover:scale-105',
          isSelected && 'ring-2 ring-primary ring-offset-2 shadow-md bg-primary/5'
        )}
        onClick={() => onSelect(id)}
        onMouseEnter={onShowTooltip}
        onMouseLeave={onHideTooltip}
      >
        <div className="flex items-center gap-3">
          {/* Icon */}
          <div className="text-3xl">{icon}</div>

          {/* Name and Selected Indicator */}
          <div className="flex-1">
            <p className="font-medium text-sm">{name}</p>
            {isSelected && <p className="text-xs text-primary font-medium mt-0.5">✓ Selected</p>}
          </div>
        </div>
      </Card>

      {/* Tooltip */}
      {showTooltip && (
        <div className="absolute z-10 top-full left-0 mt-2 w-full bg-gray-900 text-white text-xs rounded-lg p-3 shadow-lg">
          <p className="font-medium">{name}</p>
          <p className="text-gray-300 mt-1">{description}</p>
          {/* Arrow */}
          <div className="absolute bottom-full left-4 transform -mb-1">
            <div className="border-4 border-transparent border-b-gray-900"></div>
          </div>
        </div>
      )}
    </div>
  )
}
