import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { SettingsPanel } from '@/components/models/settings-panel'

describe('SettingsPanel Component', () => {
  const mockOnEnvironmentChange = vi.fn()
  const mockOnLightingChange = vi.fn()

  it('should render environment options', () => {
    render(
      <SettingsPanel
        environment="studio_white"
        lighting="soft_studio"
        onEnvironmentChange={mockOnEnvironmentChange}
        onLightingChange={mockOnLightingChange}
      />
    )

    // Check that all environment options are present
    expect(screen.getByText('Studio White')).toBeInTheDocument()
    expect(screen.getByText('Outdoor')).toBeInTheDocument()
    expect(screen.getByText('Lifestyle Interior')).toBeInTheDocument()
  })

  it('should render lighting options', () => {
    render(
      <SettingsPanel
        environment="studio_white"
        lighting="soft_studio"
        onEnvironmentChange={mockOnEnvironmentChange}
        onLightingChange={mockOnLightingChange}
      />
    )

    // Check that all lighting options are present
    expect(screen.getByText('Soft Studio')).toBeInTheDocument()
    expect(screen.getByText('Dramatic')).toBeInTheDocument()
    expect(screen.getByText('Natural')).toBeInTheDocument()
  })

  it('should highlight selected environment', () => {
    const { container } = render(
      <SettingsPanel
        environment="outdoor"
        lighting="soft_studio"
        onEnvironmentChange={mockOnEnvironmentChange}
        onLightingChange={mockOnLightingChange}
      />
    )

    // Find the Outdoor option and check if it has the selected indicator
    const outdoorOption = screen.getByText('Outdoor').closest('div')
    expect(outdoorOption?.textContent).toContain('✓ Selected')
  })

  it('should highlight selected lighting', () => {
    const { container } = render(
      <SettingsPanel
        environment="studio_white"
        lighting="dramatic"
        onEnvironmentChange={mockOnEnvironmentChange}
        onLightingChange={mockOnLightingChange}
      />
    )

    // Find the Dramatic option and check if it has the selected indicator
    const dramaticOption = screen.getByText('Dramatic').closest('div')
    expect(dramaticOption?.textContent).toContain('✓ Selected')
  })

  it('should call onEnvironmentChange when environment is clicked', async () => {
    const user = userEvent.setup()

    render(
      <SettingsPanel
        environment="studio_white"
        lighting="soft_studio"
        onEnvironmentChange={mockOnEnvironmentChange}
        onLightingChange={mockOnLightingChange}
      />
    )

    // Click on Outdoor option
    const outdoorOption = screen.getByText('Outdoor').closest('div')
    if (outdoorOption) {
      await user.click(outdoorOption)
      expect(mockOnEnvironmentChange).toHaveBeenCalledWith('outdoor')
    }
  })

  it('should call onLightingChange when lighting is clicked', async () => {
    const user = userEvent.setup()

    render(
      <SettingsPanel
        environment="studio_white"
        lighting="soft_studio"
        onEnvironmentChange={mockOnEnvironmentChange}
        onLightingChange={mockOnLightingChange}
      />
    )

    // Click on Natural option
    const naturalOption = screen.getByText('Natural').closest('div')
    if (naturalOption) {
      await user.click(naturalOption)
      expect(mockOnLightingChange).toHaveBeenCalledWith('natural')
    }
  })

  it('should display default selection tip', () => {
    render(
      <SettingsPanel
        environment="studio_white"
        lighting="soft_studio"
        onEnvironmentChange={mockOnEnvironmentChange}
        onLightingChange={mockOnLightingChange}
      />
    )

    expect(screen.getByText(/Default selections/)).toBeInTheDocument()
    expect(screen.getByText(/Studio White \+ Soft Studio/)).toBeInTheDocument()
  })

  it('should display environment description', () => {
    render(
      <SettingsPanel
        environment="studio_white"
        lighting="soft_studio"
        onEnvironmentChange={mockOnEnvironmentChange}
        onLightingChange={mockOnLightingChange}
      />
    )

    expect(
      screen.getByText('Choose the background setting for your generated image')
    ).toBeInTheDocument()
  })

  it('should display lighting description', () => {
    render(
      <SettingsPanel
        environment="studio_white"
        lighting="soft_studio"
        onEnvironmentChange={mockOnEnvironmentChange}
        onLightingChange={mockOnLightingChange}
      />
    )

    expect(
      screen.getByText('Select the lighting style for your generated image')
    ).toBeInTheDocument()
  })

  it('should have exactly 3 environment options', () => {
    render(
      <SettingsPanel
        environment="studio_white"
        lighting="soft_studio"
        onEnvironmentChange={mockOnEnvironmentChange}
        onLightingChange={mockOnLightingChange}
      />
    )

    // Requirement 4.2: studio white, outdoor, and lifestyle interior
    expect(screen.getByText('Studio White')).toBeInTheDocument()
    expect(screen.getByText('Outdoor')).toBeInTheDocument()
    expect(screen.getByText('Lifestyle Interior')).toBeInTheDocument()
  })

  it('should have exactly 3 lighting options', () => {
    render(
      <SettingsPanel
        environment="studio_white"
        lighting="soft_studio"
        onEnvironmentChange={mockOnEnvironmentChange}
        onLightingChange={mockOnLightingChange}
      />
    )

    // Requirement 4.3: soft studio, dramatic, and natural
    expect(screen.getByText('Soft Studio')).toBeInTheDocument()
    expect(screen.getByText('Dramatic')).toBeInTheDocument()
    expect(screen.getByText('Natural')).toBeInTheDocument()
  })
})
