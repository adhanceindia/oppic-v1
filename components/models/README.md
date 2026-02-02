# Model Selection Components

This directory contains the UI components for AI model selection in the oppic.io MVP.

## Components

### ModelLibrary

The main container component that orchestrates model selection functionality.

**Features:**

- Fetches models from `/api/models` endpoint
- Manages filter state and applies filters to API requests
- Displays models in a responsive grid layout
- Provides "Random Selection" option for users without preference
- Shows loading and error states
- Displays selected model information

**Props:**

- `selectedModelId: string | null` - Currently selected model ID
- `onModelSelect: (modelId: string) => void` - Callback when a model is selected

**Requirements:** 3.1, 3.2, 3.4, 3.5, 3.6, 3.7

### ModelCard

Individual model display component with hover interactions.

**Features:**

- Displays model sample images with automatic cycling on hover
- Shows model demographics (gender, ethnicity, body type, age range)
- Visual highlight when selected
- Sample count indicator
- Responsive design

**Props:**

- `model: AIModel` - Model data object
- `isSelected: boolean` - Whether this model is currently selected
- `onSelect: (modelId: string) => void` - Callback when card is clicked

**Requirements:** 3.1, 3.2, 3.4, 3.7

### ModelFilter

Filter controls for narrowing down model selection.

**Features:**

- Filter by gender (male, female, non-binary)
- Filter by ethnicity (Asian, Black, White, Latinx, Middle Eastern)
- Filter by body type (athletic, slim, curvy, plus, average)
- Filter by age range (18-25, 26-35, 36-45, 46+)
- Clear all filters button
- Visual indication of active filters

**Props:**

- `filters: FilterState` - Current filter values
- `onFilterChange: (filterType: string, value: string | null) => void` - Callback for filter changes
- `onClearFilters: () => void` - Callback to clear all filters

**Requirements:** 3.2

## Usage Example

```tsx
'use client'

import { useState } from 'react'
import { ModelLibrary } from '@/components/models'

export default function ModelSelectionPage() {
  const [selectedModelId, setSelectedModelId] = useState<string | null>(null)

  return (
    <div className="container mx-auto py-8">
      <ModelLibrary selectedModelId={selectedModelId} onModelSelect={setSelectedModelId} />
    </div>
  )
}
```

## State Management

The ModelLibrary component manages its own internal state for:

- Models data fetched from API
- Loading and error states
- Filter values

The parent component only needs to manage the selected model ID, which is passed down and updated via the `onModelSelect` callback.

## API Integration

The components integrate with the `/api/models` endpoint:

**GET /api/models**

- Query params: `gender`, `ethnicity`, `bodyType`, `ageRange`
- Returns: `{ models: AIModel[], totalCount: number }`

## Performance Considerations

- Models are fetched on mount and when filters change
- Image cycling on hover uses intervals that are properly cleaned up
- Grid layout is responsive and optimized for different screen sizes
- Loading states prevent layout shift

## Accessibility

- Semantic HTML structure
- Keyboard navigation support via button components
- Clear visual feedback for selected state
- Descriptive alt text for images

## Testing

Unit tests should cover:

- Model fetching and display
- Filter application
- Model selection
- Random selection
- Error handling
- Loading states

Property tests should verify:

- Filter correctness (Property 6)
- Model data completeness (Property 7)
