import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import axios from 'axios'
import { PoseSelector } from '@/components/models/pose-selector'

// Mock axios
vi.mock('axios')
const mockedAxios = axios as any

describe('PoseSelector Component', () => {
  const mockPoses = [
    {
      id: 'standing-front-neutral',
      name: 'Standing Front - Neutral',
      description: 'Classic standing pose facing camera',
      category: 'standing',
      previewImageUrl: '/poses/standing-front-neutral.jpg',
      isActive: true,
      popularityScore: 100,
      createdAt: '2024-01-01T00:00:00Z',
    },
    {
      id: 'standing-side-profile',
      name: 'Standing Side - Profile',
      description: 'Side profile standing pose',
      category: 'standing',
      previewImageUrl: '/poses/standing-side-profile.jpg',
      isActive: true,
      popularityScore: 85,
      createdAt: '2024-01-01T00:00:00Z',
    },
    {
      id: 'sitting-casual-chair',
      name: 'Sitting Casual - Chair',
      description: 'Relaxed sitting pose on chair',
      category: 'sitting',
      previewImageUrl: '/poses/sitting-casual-chair.jpg',
      isActive: true,
      popularityScore: 70,
      createdAt: '2024-01-01T00:00:00Z',
    },
  ]

  const mockOnPoseSelect = vi.fn()

  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('should show prompt when no model is selected', () => {
    render(<PoseSelector modelId={null} selectedPoseId={null} onPoseSelect={mockOnPoseSelect} />)

    expect(screen.getByText('Please select an AI model first')).toBeInTheDocument()
  })

  it('should fetch and display poses when model is selected', async () => {
    mockedAxios.get.mockResolvedValueOnce({
      data: {
        poses: mockPoses,
        totalCount: 3,
      },
    })

    render(
      <PoseSelector modelId="test-model-id" selectedPoseId={null} onPoseSelect={mockOnPoseSelect} />
    )

    // Wait for poses to load
    await waitFor(() => {
      expect(screen.getByText('Standing Front - Neutral')).toBeInTheDocument()
    })

    expect(screen.getByText('Standing Side - Profile')).toBeInTheDocument()
    expect(screen.getByText('Sitting Casual - Chair')).toBeInTheDocument()
  })

  it('should auto-select first pose if none selected', async () => {
    mockedAxios.get.mockResolvedValueOnce({
      data: {
        poses: mockPoses,
        totalCount: 3,
      },
    })

    render(
      <PoseSelector modelId="test-model-id" selectedPoseId={null} onPoseSelect={mockOnPoseSelect} />
    )

    await waitFor(() => {
      expect(mockOnPoseSelect).toHaveBeenCalledWith('standing-front-neutral')
    })
  })

  it('should group poses by category', async () => {
    mockedAxios.get.mockResolvedValueOnce({
      data: {
        poses: mockPoses,
        totalCount: 3,
      },
    })

    render(
      <PoseSelector modelId="test-model-id" selectedPoseId={null} onPoseSelect={mockOnPoseSelect} />
    )

    await waitFor(() => {
      expect(screen.getByText('standing')).toBeInTheDocument()
    })

    expect(screen.getByText('sitting')).toBeInTheDocument()
  })

  it('should highlight selected pose', async () => {
    mockedAxios.get.mockResolvedValueOnce({
      data: {
        poses: mockPoses,
        totalCount: 3,
      },
    })

    render(
      <PoseSelector
        modelId="test-model-id"
        selectedPoseId="standing-side-profile"
        onPoseSelect={mockOnPoseSelect}
      />
    )

    await waitFor(() => {
      expect(screen.getByText('Standing Side - Profile')).toBeInTheDocument()
    })

    // Check that selected pose info is displayed
    expect(screen.getByText(/Selected Pose: Standing Side - Profile/)).toBeInTheDocument()
  })

  it('should call onPoseSelect when pose is clicked', async () => {
    const user = userEvent.setup()

    mockedAxios.get.mockResolvedValueOnce({
      data: {
        poses: mockPoses,
        totalCount: 3,
      },
    })

    render(
      <PoseSelector
        modelId="test-model-id"
        selectedPoseId="standing-front-neutral"
        onPoseSelect={mockOnPoseSelect}
      />
    )

    await waitFor(() => {
      expect(screen.getByText('Standing Side - Profile')).toBeInTheDocument()
    })

    // Click on a different pose
    const poseCard = screen.getByText('Standing Side - Profile').closest('div')
    if (poseCard) {
      await user.click(poseCard)
      expect(mockOnPoseSelect).toHaveBeenCalledWith('standing-side-profile')
    }
  })

  it('should display error message on fetch failure', async () => {
    mockedAxios.get.mockRejectedValueOnce({
      response: {
        data: {
          error: {
            message: 'Failed to load poses',
          },
        },
      },
    })

    render(
      <PoseSelector modelId="test-model-id" selectedPoseId={null} onPoseSelect={mockOnPoseSelect} />
    )

    await waitFor(() => {
      expect(screen.getByText('Failed to load poses')).toBeInTheDocument()
    })
  })

  it('should display pose count', async () => {
    mockedAxios.get.mockResolvedValueOnce({
      data: {
        poses: mockPoses,
        totalCount: 3,
      },
    })

    render(
      <PoseSelector modelId="test-model-id" selectedPoseId={null} onPoseSelect={mockOnPoseSelect} />
    )

    await waitFor(() => {
      expect(screen.getByText('3 poses available')).toBeInTheDocument()
    })
  })
})
