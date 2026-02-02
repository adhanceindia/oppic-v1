import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import React from 'react'
import axios from 'axios'
import { ModelLibrary } from '@/components/models/model-library'
import { ModelCard } from '@/components/models/model-card'
import { ModelFilter } from '@/components/models/model-filter'

// Mock axios
vi.mock('axios')
const mockedAxios = axios as any

// Sample model data
const mockModels = [
  {
    id: 'mdl_asian_female_athletic',
    name: 'Asian Female Athletic',
    gender: 'female' as const,
    ethnicity: 'Asian',
    bodyType: 'athletic' as const,
    ageRange: '26-35' as const,
    description: 'Athletic build, professional appearance',
    sampleImageUrls: ['/sample1.jpg', '/sample2.jpg'],
    isActive: true,
    createdAt: '2024-01-01T00:00:00Z',
  },
  {
    id: 'mdl_black_male_slim',
    name: 'Black Male Slim',
    gender: 'male' as const,
    ethnicity: 'Black',
    bodyType: 'slim' as const,
    ageRange: '18-25' as const,
    description: 'Slim build, youthful appearance',
    sampleImageUrls: ['/sample3.jpg'],
    isActive: true,
    createdAt: '2024-01-01T00:00:00Z',
  },
]

describe('ModelCard', () => {
  it('should render model information correctly', () => {
    const onSelect = vi.fn()
    render(<ModelCard model={mockModels[0]} isSelected={false} onSelect={onSelect} />)

    expect(screen.getByText('Asian Female Athletic')).toBeInTheDocument()
    expect(screen.getByText('Asian')).toBeInTheDocument()
    expect(screen.getByText('Athletic')).toBeInTheDocument()
    expect(screen.getByText('26-35')).toBeInTheDocument()
    expect(screen.getByText(/2 samples/)).toBeInTheDocument()
  })

  it('should show selected state when isSelected is true', () => {
    const onSelect = vi.fn()
    render(<ModelCard model={mockModels[0]} isSelected={true} onSelect={onSelect} />)

    expect(screen.getByText('Selected')).toBeInTheDocument()
  })

  it('should call onSelect when clicked', () => {
    const onSelect = vi.fn()
    render(<ModelCard model={mockModels[0]} isSelected={false} onSelect={onSelect} />)

    const card = screen.getByText('Asian Female Athletic').closest('div')?.parentElement
    if (card) {
      fireEvent.click(card)
      expect(onSelect).toHaveBeenCalledWith('mdl_asian_female_athletic')
    }
  })

  it('should display sample count indicator for multiple samples', () => {
    const onSelect = vi.fn()
    render(<ModelCard model={mockModels[0]} isSelected={false} onSelect={onSelect} />)

    expect(screen.getByText('1 / 2')).toBeInTheDocument()
  })
})

describe('ModelFilter', () => {
  it('should render all filter categories', () => {
    const onFilterChange = vi.fn()
    const onClearFilters = vi.fn()
    const filters = {
      gender: null,
      ethnicity: null,
      bodyType: null,
      ageRange: null,
    }

    render(
      <ModelFilter
        filters={filters}
        onFilterChange={onFilterChange}
        onClearFilters={onClearFilters}
      />
    )

    expect(screen.getByText('Gender')).toBeInTheDocument()
    expect(screen.getByText('Ethnicity')).toBeInTheDocument()
    expect(screen.getByText('Body Type')).toBeInTheDocument()
    expect(screen.getByText('Age Range')).toBeInTheDocument()
  })

  it('should call onFilterChange when a filter is selected', () => {
    const onFilterChange = vi.fn()
    const onClearFilters = vi.fn()
    const filters = {
      gender: null,
      ethnicity: null,
      bodyType: null,
      ageRange: null,
    }

    render(
      <ModelFilter
        filters={filters}
        onFilterChange={onFilterChange}
        onClearFilters={onClearFilters}
      />
    )

    const femaleButton = screen.getByRole('button', { name: 'Female' })
    fireEvent.click(femaleButton)

    expect(onFilterChange).toHaveBeenCalledWith('gender', 'female')
  })

  it('should show Clear All button when filters are active', () => {
    const onFilterChange = vi.fn()
    const onClearFilters = vi.fn()
    const filters = {
      gender: 'female',
      ethnicity: null,
      bodyType: null,
      ageRange: null,
    }

    render(
      <ModelFilter
        filters={filters}
        onFilterChange={onFilterChange}
        onClearFilters={onClearFilters}
      />
    )

    const clearButton = screen.getByText('Clear All')
    expect(clearButton).toBeInTheDocument()

    fireEvent.click(clearButton)
    expect(onClearFilters).toHaveBeenCalled()
  })

  it('should toggle filter when clicked twice', () => {
    const onFilterChange = vi.fn()
    const onClearFilters = vi.fn()
    const filters = {
      gender: null,
      ethnicity: null,
      bodyType: null,
      ageRange: null,
    }

    const { rerender } = render(
      <ModelFilter
        filters={filters}
        onFilterChange={onFilterChange}
        onClearFilters={onClearFilters}
      />
    )

    // Get all Athletic buttons (there might be multiple in different sections)
    const athleticButtons = screen.getAllByRole('button', { name: 'Athletic' })
    const athleticButton = athleticButtons[0] // Get the first one (Body Type section)

    // First click - select
    fireEvent.click(athleticButton)
    expect(onFilterChange).toHaveBeenCalledWith('bodyType', 'athletic')

    // Simulate filter being active
    rerender(
      <ModelFilter
        filters={{ ...filters, bodyType: 'athletic' }}
        onFilterChange={onFilterChange}
        onClearFilters={onClearFilters}
      />
    )

    // Get the button again after rerender
    const athleticButtonsActive = screen.getAllByRole('button', { name: 'Athletic' })
    const athleticButtonActive = athleticButtonsActive[0]

    // Second click - deselect
    fireEvent.click(athleticButtonActive)
    expect(onFilterChange).toHaveBeenCalledWith('bodyType', null)
  })
})

describe('ModelLibrary', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('should fetch and display models on mount', async () => {
    mockedAxios.get.mockResolvedValueOnce({
      data: {
        models: mockModels,
        totalCount: 2,
      },
    })

    const onModelSelect = vi.fn()
    render(<ModelLibrary selectedModelId={null} onModelSelect={onModelSelect} />)

    // Should show loading spinner initially (no text, just a spinner div)
    expect(screen.getByText('Select AI Model')).toBeInTheDocument()

    // Wait for models to load
    await waitFor(() => {
      expect(screen.getByText('Asian Female Athletic')).toBeInTheDocument()
      expect(screen.getByText('Black Male Slim')).toBeInTheDocument()
    })

    expect(mockedAxios.get).toHaveBeenCalledWith('/api/models?')
  })

  it('should apply filters when filter changes', async () => {
    mockedAxios.get.mockResolvedValue({
      data: {
        models: [mockModels[0]],
        totalCount: 1,
      },
    })

    const onModelSelect = vi.fn()
    render(<ModelLibrary selectedModelId={null} onModelSelect={onModelSelect} />)

    await waitFor(() => {
      expect(screen.getByText('Asian Female Athletic')).toBeInTheDocument()
    })

    // Click female filter
    const femaleButton = screen.getByRole('button', { name: 'Female' })
    fireEvent.click(femaleButton)

    // Should fetch with filter
    await waitFor(() => {
      expect(mockedAxios.get).toHaveBeenCalledWith('/api/models?gender=female')
    })
  })

  it('should handle random selection', async () => {
    mockedAxios.get.mockResolvedValueOnce({
      data: {
        models: mockModels,
        totalCount: 2,
      },
    })

    const onModelSelect = vi.fn()
    render(<ModelLibrary selectedModelId={null} onModelSelect={onModelSelect} />)

    await waitFor(() => {
      expect(screen.getByText('Asian Female Athletic')).toBeInTheDocument()
    })

    const randomButton = screen.getByRole('button', { name: /random selection/i })
    fireEvent.click(randomButton)

    expect(onModelSelect).toHaveBeenCalled()
    const selectedId = onModelSelect.mock.calls[0][0]
    expect(['mdl_asian_female_athletic', 'mdl_black_male_slim']).toContain(selectedId)
  })

  it('should display error message when fetch fails', async () => {
    mockedAxios.get.mockRejectedValueOnce({
      response: {
        data: {
          error: {
            message: 'Failed to fetch models',
          },
        },
      },
    })

    const onModelSelect = vi.fn()
    render(<ModelLibrary selectedModelId={null} onModelSelect={onModelSelect} />)

    await waitFor(() => {
      expect(screen.getByText('Failed to fetch models')).toBeInTheDocument()
    })

    // Should show retry button
    const retryButton = screen.getByRole('button', { name: /try again/i })
    expect(retryButton).toBeInTheDocument()
  })

  it('should show no results message when no models match filters', async () => {
    mockedAxios.get.mockResolvedValueOnce({
      data: {
        models: [],
        totalCount: 0,
      },
    })

    const onModelSelect = vi.fn()
    render(<ModelLibrary selectedModelId={null} onModelSelect={onModelSelect} />)

    await waitFor(() => {
      expect(screen.getByText(/no models found matching your filters/i)).toBeInTheDocument()
    })
  })

  it('should highlight selected model', async () => {
    mockedAxios.get.mockResolvedValueOnce({
      data: {
        models: mockModels,
        totalCount: 2,
      },
    })

    const onModelSelect = vi.fn()
    render(
      <ModelLibrary selectedModelId="mdl_asian_female_athletic" onModelSelect={onModelSelect} />
    )

    await waitFor(() => {
      expect(screen.getByText('Selected')).toBeInTheDocument()
      expect(screen.getByText(/Selected Model: Asian Female Athletic/)).toBeInTheDocument()
    })
  })
})

describe('Model Selection Integration', () => {
  it('should complete full selection flow', async () => {
    mockedAxios.get.mockResolvedValueOnce({
      data: {
        models: mockModels,
        totalCount: 2,
      },
    })

    const onModelSelect = vi.fn()
    render(<ModelLibrary selectedModelId={null} onModelSelect={onModelSelect} />)

    // Wait for models to load
    await waitFor(() => {
      expect(screen.getByText('Asian Female Athletic')).toBeInTheDocument()
    })

    // Click on a model card
    const modelCard = screen.getByText('Asian Female Athletic').closest('div')?.parentElement
    if (modelCard) {
      fireEvent.click(modelCard)
      expect(onModelSelect).toHaveBeenCalledWith('mdl_asian_female_athletic')
    }
  })
})
