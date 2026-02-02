import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { OnboardingTutorial } from '@/components/onboarding/onboarding-tutorial'

// Mock next/navigation
const mockPush = vi.fn()
vi.mock('next/navigation', () => ({
  useRouter: () => ({
    push: mockPush,
  }),
}))

describe('OnboardingTutorial', () => {
  const mockOnComplete = vi.fn()
  const mockOnSkip = vi.fn()

  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('Requirement 15.1: Tutorial Display and Skippability', () => {
    it('should display the tutorial when open is true', () => {
      render(
        <OnboardingTutorial
          open={true}
          onComplete={mockOnComplete}
          onSkip={mockOnSkip}
        />
      )

      expect(screen.getByText('Welcome to oppic.io!')).toBeInTheDocument()
      expect(
        screen.getByText('Learn how to create professional product photos in 3 simple steps')
      ).toBeInTheDocument()
    })

    it('should not display the tutorial when open is false', () => {
      render(
        <OnboardingTutorial
          open={false}
          onComplete={mockOnComplete}
          onSkip={mockOnSkip}
        />
      )

      expect(screen.queryByText('Welcome to oppic.io!')).not.toBeInTheDocument()
    })

    it('should be skippable with a Skip Tutorial button', () => {
      render(
        <OnboardingTutorial
          open={true}
          onComplete={mockOnComplete}
          onSkip={mockOnSkip}
        />
      )

      const skipButton = screen.getByText('Skip Tutorial')
      expect(skipButton).toBeInTheDocument()

      fireEvent.click(skipButton)
      expect(mockOnSkip).toHaveBeenCalledTimes(1)
    })
  })

  describe('Requirement 15.2: Tutorial Content - Upload → Select Model → Generate Flow', () => {
    it('should display Step 1: Upload Your Product', () => {
      render(
        <OnboardingTutorial
          open={true}
          onComplete={mockOnComplete}
          onSkip={mockOnSkip}
        />
      )

      expect(screen.getByText('Step 1: Upload Your Product')).toBeInTheDocument()
      expect(
        screen.getByText('Start by uploading a photo of your fashion product')
      ).toBeInTheDocument()
      expect(screen.getByText('Drag and drop or click to upload')).toBeInTheDocument()
      expect(screen.getByText('Supports JPG, PNG, and HEIC formats')).toBeInTheDocument()
    })

    it('should navigate to Step 2: Select an AI Model', () => {
      render(
        <OnboardingTutorial
          open={true}
          onComplete={mockOnComplete}
          onSkip={mockOnSkip}
        />
      )

      const nextButton = screen.getByText('Next')
      fireEvent.click(nextButton)

      expect(screen.getByText('Step 2: Select an AI Model')).toBeInTheDocument()
      expect(
        screen.getByText('Choose from 8 diverse AI models to showcase your product')
      ).toBeInTheDocument()
      expect(
        screen.getByText('Browse models by gender, ethnicity, and body type')
      ).toBeInTheDocument()
    })

    it('should navigate to Step 3: Generate & Download', () => {
      render(
        <OnboardingTutorial
          open={true}
          onComplete={mockOnComplete}
          onSkip={mockOnSkip}
        />
      )

      // Click Next twice to reach step 3
      const nextButton = screen.getByText('Next')
      fireEvent.click(nextButton)
      fireEvent.click(nextButton)

      expect(screen.getByText('Step 3: Generate & Download')).toBeInTheDocument()
      expect(
        screen.getByText('Create professional photos in under 3 minutes')
      ).toBeInTheDocument()
      expect(screen.getByText('Click Generate to start the process')).toBeInTheDocument()
    })

    it('should display all three steps in sequence', () => {
      render(
        <OnboardingTutorial
          open={true}
          onComplete={mockOnComplete}
          onSkip={mockOnSkip}
        />
      )

      // Step 1
      expect(screen.getByText('Step 1: Upload Your Product')).toBeInTheDocument()

      // Navigate to Step 2
      fireEvent.click(screen.getByText('Next'))
      expect(screen.getByText('Step 2: Select an AI Model')).toBeInTheDocument()

      // Navigate to Step 3
      fireEvent.click(screen.getByText('Next'))
      expect(screen.getByText('Step 3: Generate & Download')).toBeInTheDocument()
    })
  })

  describe('Requirement 15.3: Redirect to Dashboard After Completion', () => {
    it('should redirect to dashboard when tutorial is completed', async () => {
      render(
        <OnboardingTutorial
          open={true}
          onComplete={mockOnComplete}
          onSkip={mockOnSkip}
        />
      )

      // Navigate to the last step
      const nextButton = screen.getByText('Next')
      fireEvent.click(nextButton)
      fireEvent.click(nextButton)

      // Click "Get Started" on the last step
      const getStartedButton = screen.getByText('Get Started')
      fireEvent.click(getStartedButton)

      await waitFor(() => {
        expect(mockOnComplete).toHaveBeenCalledTimes(1)
        expect(mockPush).toHaveBeenCalledWith('/dashboard')
      })
    })

    it('should redirect to dashboard when tutorial is skipped', async () => {
      render(
        <OnboardingTutorial
          open={true}
          onComplete={mockOnComplete}
          onSkip={mockOnSkip}
        />
      )

      const skipButton = screen.getByText('Skip Tutorial')
      fireEvent.click(skipButton)

      await waitFor(() => {
        expect(mockOnSkip).toHaveBeenCalledTimes(1)
        expect(mockPush).toHaveBeenCalledWith('/dashboard')
      })
    })
  })

  describe('Tutorial Navigation', () => {
    it('should show progress indicator for all steps', () => {
      render(
        <OnboardingTutorial
          open={true}
          onComplete={mockOnComplete}
          onSkip={mockOnSkip}
        />
      )

      expect(screen.getByText('Step 1 of 3')).toBeInTheDocument()
    })

    it('should allow navigation back to previous steps', () => {
      render(
        <OnboardingTutorial
          open={true}
          onComplete={mockOnComplete}
          onSkip={mockOnSkip}
        />
      )

      // Navigate to step 2
      fireEvent.click(screen.getByText('Next'))
      expect(screen.getByText('Step 2: Select an AI Model')).toBeInTheDocument()

      // Navigate back to step 1
      const backButton = screen.getByText('Back')
      fireEvent.click(backButton)
      expect(screen.getByText('Step 1: Upload Your Product')).toBeInTheDocument()
    })

    it('should not show Back button on first step', () => {
      render(
        <OnboardingTutorial
          open={true}
          onComplete={mockOnComplete}
          onSkip={mockOnSkip}
        />
      )

      expect(screen.queryByText('Back')).not.toBeInTheDocument()
    })

    it('should show "Get Started" button on last step instead of "Next"', () => {
      render(
        <OnboardingTutorial
          open={true}
          onComplete={mockOnComplete}
          onSkip={mockOnSkip}
        />
      )

      // Navigate to last step
      const nextButton = screen.getByText('Next')
      fireEvent.click(nextButton)
      fireEvent.click(nextButton)

      expect(screen.queryByText('Next')).not.toBeInTheDocument()
      expect(screen.getByText('Get Started')).toBeInTheDocument()
    })

    it('should update step counter as user navigates', () => {
      render(
        <OnboardingTutorial
          open={true}
          onComplete={mockOnComplete}
          onSkip={mockOnSkip}
        />
      )

      expect(screen.getByText('Step 1 of 3')).toBeInTheDocument()

      fireEvent.click(screen.getByText('Next'))
      expect(screen.getByText('Step 2 of 3')).toBeInTheDocument()

      fireEvent.click(screen.getByText('Next'))
      expect(screen.getByText('Step 3 of 3')).toBeInTheDocument()
    })
  })

  describe('Tutorial Content Details', () => {
    it('should display detailed information for each step', () => {
      render(
        <OnboardingTutorial
          open={true}
          onComplete={mockOnComplete}
          onSkip={mockOnSkip}
        />
      )

      // Step 1 details
      expect(screen.getByText('Minimum 512x512 pixels, max 10MB')).toBeInTheDocument()
      expect(screen.getByText('Clear product photos work best')).toBeInTheDocument()

      // Navigate to Step 2
      fireEvent.click(screen.getByText('Next'))
      expect(screen.getByText('View sample images for each model')).toBeInTheDocument()
      expect(screen.getByText('Select the pose and environment')).toBeInTheDocument()

      // Navigate to Step 3
      fireEvent.click(screen.getByText('Next'))
      expect(screen.getByText('Watch real-time progress updates')).toBeInTheDocument()
      expect(
        screen.getByText('Download in multiple formats (JPG, PNG, WebP)')
      ).toBeInTheDocument()
    })
  })

  describe('Mobile Responsiveness', () => {
    it('should render with responsive classes for mobile', () => {
      const { container } = render(
        <OnboardingTutorial
          open={true}
          onComplete={mockOnComplete}
          onSkip={mockOnSkip}
        />
      )

      // Check that the dialog content has responsive max-width
      const dialogContent = container.querySelector('.max-w-3xl')
      expect(dialogContent).toBeInTheDocument()
    })
  })
})
