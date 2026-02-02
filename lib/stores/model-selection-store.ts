import { create } from 'zustand'
import { persist } from 'zustand/middleware'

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

interface ModelSelectionState {
  selectedModelId: string | null
  selectedModel: AIModel | null
  setSelectedModel: (modelId: string, model: AIModel) => void
  clearSelectedModel: () => void
}

/**
 * Model Selection Store
 *
 * Global state management for AI model selection.
 * Persists selection to localStorage for better UX across page navigation.
 *
 * Requirements: 3.4 (model selection state management)
 */
export const useModelSelectionStore = create<ModelSelectionState>()(
  persist(
    (set) => ({
      selectedModelId: null,
      selectedModel: null,
      setSelectedModel: (modelId: string, model: AIModel) =>
        set({ selectedModelId: modelId, selectedModel: model }),
      clearSelectedModel: () => set({ selectedModelId: null, selectedModel: null }),
    }),
    {
      name: 'model-selection-storage',
    }
  )
)
