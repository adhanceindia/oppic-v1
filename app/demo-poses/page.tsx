'use client'

import { useState } from 'react'
import { PoseSelector, SettingsPanel } from '@/components/models'

/**
 * Demo page for PoseSelector and SettingsPanel components
 *
 * This page demonstrates the pose selection and settings functionality
 * implemented for task 6.5.
 */
export default function DemoPosesPage() {
  const [selectedModelId, setSelectedModelId] = useState<string | null>('mdl_asian_female_athletic')
  const [selectedPoseId, setSelectedPoseId] = useState<string | null>(null)
  const [environment, setEnvironment] = useState('studio_white')
  const [lighting, setLighting] = useState('soft_studio')

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">Pose Selection & Settings Demo</h1>
          <p className="mt-2 text-gray-600">Task 6.5: Poses API endpoint and UI components</p>
        </div>

        {/* Model Selection (Simplified for demo) */}
        <div className="bg-white rounded-lg shadow p-6 mb-6">
          <h2 className="text-xl font-semibold mb-4">Step 1: Select Model</h2>
          <div className="flex gap-4">
            <button
              onClick={() => setSelectedModelId('mdl_asian_female_athletic')}
              className={`px-4 py-2 rounded-lg ${
                selectedModelId === 'mdl_asian_female_athletic'
                  ? 'bg-blue-600 text-white'
                  : 'bg-gray-200 text-gray-700'
              }`}
            >
              Asian Female Athletic
            </button>
            <button
              onClick={() => setSelectedModelId('mdl_black_female_curvy')}
              className={`px-4 py-2 rounded-lg ${
                selectedModelId === 'mdl_black_female_curvy'
                  ? 'bg-blue-600 text-white'
                  : 'bg-gray-200 text-gray-700'
              }`}
            >
              Black Female Curvy
            </button>
            <button
              onClick={() => setSelectedModelId(null)}
              className="px-4 py-2 rounded-lg bg-red-100 text-red-700"
            >
              Clear Selection
            </button>
          </div>
        </div>

        {/* Pose Selector */}
        <div className="bg-white rounded-lg shadow p-6 mb-6">
          <h2 className="text-xl font-semibold mb-4">Step 2: Select Pose</h2>
          <PoseSelector
            modelId={selectedModelId}
            selectedPoseId={selectedPoseId}
            onPoseSelect={setSelectedPoseId}
          />
        </div>

        {/* Settings Panel */}
        <div className="bg-white rounded-lg shadow p-6 mb-6">
          <h2 className="text-xl font-semibold mb-4">Step 3: Configure Settings</h2>
          <SettingsPanel
            environment={environment}
            lighting={lighting}
            onEnvironmentChange={setEnvironment}
            onLightingChange={setLighting}
          />
        </div>

        {/* Summary */}
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-6">
          <h3 className="text-lg font-semibold mb-3">Current Selection Summary</h3>
          <div className="space-y-2 text-sm">
            <div>
              <span className="font-medium">Model:</span> {selectedModelId || 'None selected'}
            </div>
            <div>
              <span className="font-medium">Pose:</span> {selectedPoseId || 'None selected'}
            </div>
            <div>
              <span className="font-medium">Environment:</span> {environment}
            </div>
            <div>
              <span className="font-medium">Lighting:</span> {lighting}
            </div>
          </div>
        </div>

        {/* Implementation Notes */}
        <div className="mt-8 bg-gray-100 rounded-lg p-6">
          <h3 className="text-lg font-semibold mb-3">Implementation Notes</h3>
          <ul className="list-disc list-inside space-y-2 text-sm text-gray-700">
            <li>
              <strong>API Endpoint:</strong> GET /api/models/:id/poses returns poses for a model
            </li>
            <li>
              <strong>PoseSelector:</strong> Displays poses grouped by category with preview images
            </li>
            <li>
              <strong>SettingsPanel:</strong> Provides environment and lighting selection
            </li>
            <li>
              <strong>Requirements:</strong> Implements 4.1, 4.2, 4.3, 4.4, 4.5
            </li>
            <li>
              <strong>Database:</strong> Requires poses table migration to be run
            </li>
          </ul>
        </div>
      </div>
    </div>
  )
}
