import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { GenerationResult } from '@/components/generation/generation-result'
import { RegenerationComparison } from '@/components/generation/regeneration-comparison'

// Mock fetch
global.fetch = vi.fn() as any

describe('Regeneration UI Components', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('GenerationResult - Regeneration', () => {
    const mockProps = {
      generationId: 'test-gen-id',
      resultUrl: 'https://example.com/result.jpg',
      thumbnailUrl: 'https://example.com/thumb.jpg',
      productName: 'Test Product',
      modelId: 'mdl_test',
      processingTimeSeconds: 42,
      hasFreeRegenerationRemaining: true,
    }

    it('should display regenerate button', () => {
      render(<GenerationResult {...mockProps} />)

      const regenerateButton = screen.getByRole('button', { name: /regenerate/i })
      expect(regenerateButton).toBeTruthy()
    })

    it('should show "Free" badge when free regeneration is available', () => {
      render(<GenerationResult {...mockProps} hasFreeRegenerationRemaining={true} />)

      const freeBadge = screen.getByText('Free')
      expect(freeBadge).toBeTruthy()
    })

    it('should not show "Free" badge when free regeneration is not available', () => {
      render(<GenerationResult {...mockProps} hasFreeRegenerationRemaining={false} />)

      const freeBadge = screen.queryByText('Free')
      expect(freeBadge).toBeFalsy()
    })

    it('should call regenerate API when button is clicked', async () => {
      const mockFetch = global.fetch as any
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          jobId: 'new-job-id',
          status: 'queued',
          creditsCost: 0,
          isFreeRegeneration: true,
        }),
      } as Response)

      const onRegenerateSuccess = vi.fn()
      render(<GenerationResult {...mockProps} onRegenerateSuccess={onRegenerateSuccess} />)

      const regenerateButton = screen.getByRole('button', { name: /regenerate/i })
      fireEvent.click(regenerateButton)

      await waitFor(() => {
        expect(mockFetch).toHaveBeenCalledWith(
          '/api/generations/test-gen-id/regenerate',
          expect.objectContaining({
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
            },
          })
        )
      })

      await waitFor(() => {
        expect(onRegenerateSuccess).toHaveBeenCalledWith('new-job-id')
      })
    })

    it('should show loading state while regenerating', async () => {
      const mockFetch = global.fetch as any
      mockFetch.mockImplementationOnce(
        () =>
          new Promise((resolve) =>
            setTimeout(
              () =>
                resolve({
                  ok: true,
                  json: async () => ({ jobId: 'new-job-id' }),
                } as Response),
              100
            )
          )
      )

      render(<GenerationResult {...mockProps} />)

      const regenerateButton = screen.getByRole('button', { name: /regenerate/i })
      fireEvent.click(regenerateButton)

      await waitFor(() => {
        const loadingButton = screen.getByRole('button', { name: /regenerating/i })
        expect(loadingButton).toBeTruthy()
      })
    })

    it('should display error message when regeneration fails', async () => {
      const mockFetch = global.fetch as any
      mockFetch.mockResolvedValueOnce({
        ok: false,
        json: async () => ({
          error: {
            code: 'INSUFFICIENT_CREDITS',
            message: 'You need 1 credit to regenerate this image',
          },
        }),
      } as Response)

      render(<GenerationResult {...mockProps} />)

      const regenerateButton = screen.getByRole('button', { name: /regenerate/i })
      fireEvent.click(regenerateButton)

      await waitFor(() => {
        const errorMessage = screen.getByText(/You need 1 credit to regenerate this image/i)
        expect(errorMessage).toBeTruthy()
      })
    })

    it('should display success message after successful regeneration', async () => {
      const mockFetch = global.fetch as any
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          jobId: 'new-job-id',
          status: 'queued',
        }),
      } as Response)

      render(<GenerationResult {...mockProps} />)

      const regenerateButton = screen.getByRole('button', { name: /regenerate/i })
      fireEvent.click(regenerateButton)

      await waitFor(() => {
        const successMessage = screen.getByText(/Regeneration started/i)
        expect(successMessage).toBeTruthy()
      })
    })

    it('should disable regenerate button while regenerating', async () => {
      const mockFetch = global.fetch as any
      mockFetch.mockImplementationOnce(
        () =>
          new Promise((resolve) =>
            setTimeout(
              () =>
                resolve({
                  ok: true,
                  json: async () => ({ jobId: 'new-job-id' }),
                } as Response),
              100
            )
          )
      )

      render(<GenerationResult {...mockProps} />)

      const regenerateButton = screen.getByRole('button', { name: /regenerate/i })
      fireEvent.click(regenerateButton)

      await waitFor(() => {
        const button = screen.getByRole('button', { name: /regenerating/i })
        expect(button).toHaveProperty('disabled', true)
      })
    })
  })

  describe('RegenerationComparison', () => {
    const mockProps = {
      originalImageUrl: 'https://example.com/original.jpg',
      regeneratedImageUrl: 'https://example.com/regenerated.jpg',
      originalGenerationId: 'original-id',
      regeneratedGenerationId: 'regenerated-id',
      productName: 'Test Product',
    }

    it('should display both images side by side', () => {
      render(<RegenerationComparison {...mockProps} />)

      const images = screen.getAllByRole('img')
      expect(images).toHaveLength(2)

      const originalImage = screen.getByAltText('Original generation')
      const regeneratedImage = screen.getByAltText('Regenerated version')

      expect(originalImage).toBeTruthy()
      expect(regeneratedImage).toBeTruthy()
    })

    it('should display "Original" and "Regenerated" labels', () => {
      render(<RegenerationComparison {...mockProps} />)

      const originalLabel = screen.getByText('Original')
      const regeneratedLabel = screen.getByText('Regenerated')

      expect(originalLabel).toBeTruthy()
      expect(regeneratedLabel).toBeTruthy()
    })

    it('should display product name', () => {
      render(<RegenerationComparison {...mockProps} />)

      const productName = screen.getByText('Test Product')
      expect(productName).toBeTruthy()
    })

    it('should call onSelectOriginal when "Use Original" is clicked', () => {
      const onSelectOriginal = vi.fn()
      render(<RegenerationComparison {...mockProps} onSelectOriginal={onSelectOriginal} />)

      const useOriginalButton = screen.getByRole('button', { name: /use original/i })
      fireEvent.click(useOriginalButton)

      expect(onSelectOriginal).toHaveBeenCalledTimes(1)
    })

    it('should call onSelectRegenerated when "Use Regenerated" is clicked', () => {
      const onSelectRegenerated = vi.fn()
      render(<RegenerationComparison {...mockProps} onSelectRegenerated={onSelectRegenerated} />)

      const useRegeneratedButton = screen.getByRole('button', { name: /use regenerated/i })
      fireEvent.click(useRegeneratedButton)

      expect(onSelectRegenerated).toHaveBeenCalledTimes(1)
    })

    it('should call onClose when close button is clicked', () => {
      const onClose = vi.fn()
      render(<RegenerationComparison {...mockProps} onClose={onClose} />)

      const closeButton = screen
        .getAllByRole('button')
        .find((button) => button.querySelector('svg path[d*="M6 18L18 6M6 6l12 12"]'))

      expect(closeButton).toBeTruthy()
      if (closeButton) {
        fireEvent.click(closeButton)
        expect(onClose).toHaveBeenCalledTimes(1)
      }
    })

    it('should display explanation text', () => {
      render(<RegenerationComparison {...mockProps} />)

      const explanation = screen.getByText(
        /same model, pose, and settings but with different random seeds/i
      )
      expect(explanation).toBeTruthy()
    })

    it('should not display selection buttons when callbacks are not provided', () => {
      render(<RegenerationComparison {...mockProps} />)

      const useOriginalButton = screen.queryByRole('button', { name: /use original/i })
      const useRegeneratedButton = screen.queryByRole('button', { name: /use regenerated/i })

      expect(useOriginalButton).toBeFalsy()
      expect(useRegeneratedButton).toBeFalsy()
    })
  })
})
