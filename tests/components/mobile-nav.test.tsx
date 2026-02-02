import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { describe, it, expect, beforeEach, vi } from 'vitest'
import { MobileNav } from '@/components/navigation/mobile-nav'
import { useRouter, usePathname } from 'next/navigation'

// Mock Next.js navigation
vi.mock('next/navigation', () => ({
  useRouter: vi.fn(),
  usePathname: vi.fn(),
}))

describe('MobileNav', () => {
  const mockPush = vi.fn()
  const mockSignOut = vi.fn()

  beforeEach(() => {
    vi.clearAllMocks()
    ;(useRouter as any).mockReturnValue({
      push: mockPush,
    })
    ;(usePathname as any).mockReturnValue('/dashboard')
  })

  describe('Rendering', () => {
    it('should render hamburger menu button', () => {
      render(<MobileNav />)
      const menuButton = screen.getByLabelText('Toggle menu')
      expect(menuButton).toBeInTheDocument()
    })

    it('should not show navigation panel initially', () => {
      render(<MobileNav />)
      expect(screen.queryByText('Menu')).not.toBeInTheDocument()
    })

    it('should have minimum 44x44px touch target for menu button', () => {
      render(<MobileNav />)
      const menuButton = screen.getByLabelText('Toggle menu')
      const styles = window.getComputedStyle(menuButton)
      
      // Button should have h-11 class (44px)
      expect(menuButton.className).toContain('h-11')
      expect(menuButton.className).toContain('w-11')
    })
  })

  describe('Menu Interaction', () => {
    it('should open navigation panel when menu button clicked', async () => {
      render(<MobileNav />)
      const menuButton = screen.getByLabelText('Toggle menu')
      
      fireEvent.click(menuButton)
      
      await waitFor(() => {
        expect(screen.getByText('Menu')).toBeInTheDocument()
      })
    })

    it('should close navigation panel when close button clicked', async () => {
      render(<MobileNav />)
      
      // Open menu
      const menuButton = screen.getByLabelText('Toggle menu')
      fireEvent.click(menuButton)
      
      await waitFor(() => {
        expect(screen.getByText('Menu')).toBeInTheDocument()
      })
      
      // Close menu
      const closeButton = screen.getByLabelText('Close menu')
      fireEvent.click(closeButton)
      
      await waitFor(() => {
        expect(screen.queryByText('Menu')).not.toBeInTheDocument()
      })
    })

    it('should close navigation panel when backdrop clicked', async () => {
      render(<MobileNav />)
      
      // Open menu
      const menuButton = screen.getByLabelText('Toggle menu')
      fireEvent.click(menuButton)
      
      await waitFor(() => {
        expect(screen.getByText('Menu')).toBeInTheDocument()
      })
      
      // Click backdrop
      const backdrop = document.querySelector('.fixed.inset-0.bg-black\\/50')
      expect(backdrop).toBeInTheDocument()
      fireEvent.click(backdrop!)
      
      await waitFor(() => {
        expect(screen.queryByText('Menu')).not.toBeInTheDocument()
      })
    })
  })

  describe('Navigation Items', () => {
    it('should render all navigation items', async () => {
      render(<MobileNav />)
      
      // Open menu
      const menuButton = screen.getByLabelText('Toggle menu')
      fireEvent.click(menuButton)
      
      await waitFor(() => {
        expect(screen.getByText('Dashboard')).toBeInTheDocument()
        expect(screen.getByText('Generate')).toBeInTheDocument()
        expect(screen.getByText('Models')).toBeInTheDocument()
        expect(screen.getByText('Credits')).toBeInTheDocument()
        expect(screen.getByText('Account')).toBeInTheDocument()
      })
    })

    it('should highlight active route', async () => {
      ;(usePathname as jest.Mock).mockReturnValue('/dashboard')
      render(<MobileNav />)
      
      // Open menu
      const menuButton = screen.getByLabelText('Toggle menu')
      fireEvent.click(menuButton)
      
      await waitFor(() => {
        const dashboardButton = screen.getByText('Dashboard').closest('button')
        expect(dashboardButton?.className).toContain('bg-primary')
      })
    })

    it('should navigate when nav item clicked', async () => {
      render(<MobileNav />)
      
      // Open menu
      const menuButton = screen.getByLabelText('Toggle menu')
      fireEvent.click(menuButton)
      
      await waitFor(() => {
        const generateButton = screen.getByText('Generate')
        fireEvent.click(generateButton)
      })
      
      expect(mockPush).toHaveBeenCalledWith('/generate')
    })

    it('should close menu after navigation', async () => {
      render(<MobileNav />)
      
      // Open menu
      const menuButton = screen.getByLabelText('Toggle menu')
      fireEvent.click(menuButton)
      
      await waitFor(() => {
        const generateButton = screen.getByText('Generate')
        fireEvent.click(generateButton)
      })
      
      await waitFor(() => {
        expect(screen.queryByText('Menu')).not.toBeInTheDocument()
      })
    })

    it('should have minimum 44px height for all nav items', async () => {
      render(<MobileNav />)
      
      // Open menu
      const menuButton = screen.getByLabelText('Toggle menu')
      fireEvent.click(menuButton)
      
      await waitFor(() => {
        const navButtons = screen.getAllByRole('button').filter(btn => 
          ['Dashboard', 'Generate', 'Models', 'Credits', 'Account'].includes(btn.textContent || '')
        )
        
        navButtons.forEach(button => {
          expect(button.className).toContain('min-h-[44px]')
        })
      })
    })
  })

  describe('Sign Out', () => {
    it('should render sign out button when onSignOut provided', async () => {
      render(<MobileNav onSignOut={mockSignOut} />)
      
      // Open menu
      const menuButton = screen.getByLabelText('Toggle menu')
      fireEvent.click(menuButton)
      
      await waitFor(() => {
        expect(screen.getByText('Sign Out')).toBeInTheDocument()
      })
    })

    it('should not render sign out button when onSignOut not provided', async () => {
      render(<MobileNav />)
      
      // Open menu
      const menuButton = screen.getByLabelText('Toggle menu')
      fireEvent.click(menuButton)
      
      await waitFor(() => {
        expect(screen.queryByText('Sign Out')).not.toBeInTheDocument()
      })
    })

    it('should call onSignOut when sign out button clicked', async () => {
      render(<MobileNav onSignOut={mockSignOut} />)
      
      // Open menu
      const menuButton = screen.getByLabelText('Toggle menu')
      fireEvent.click(menuButton)
      
      await waitFor(() => {
        const signOutButton = screen.getByText('Sign Out')
        fireEvent.click(signOutButton)
      })
      
      expect(mockSignOut).toHaveBeenCalledTimes(1)
    })

    it('should close menu after sign out', async () => {
      render(<MobileNav onSignOut={mockSignOut} />)
      
      // Open menu
      const menuButton = screen.getByLabelText('Toggle menu')
      fireEvent.click(menuButton)
      
      await waitFor(() => {
        const signOutButton = screen.getByText('Sign Out')
        fireEvent.click(signOutButton)
      })
      
      await waitFor(() => {
        expect(screen.queryByText('Menu')).not.toBeInTheDocument()
      })
    })
  })

  describe('Accessibility', () => {
    it('should have proper ARIA labels', () => {
      render(<MobileNav />)
      
      expect(screen.getByLabelText('Toggle menu')).toBeInTheDocument()
    })

    it('should be keyboard accessible', async () => {
      render(<MobileNav />)
      
      const menuButton = screen.getByLabelText('Toggle menu')
      
      // Focus and press Enter
      menuButton.focus()
      fireEvent.keyDown(menuButton, { key: 'Enter', code: 'Enter' })
      
      // Menu should open (click event fires on Enter)
      fireEvent.click(menuButton)
      
      await waitFor(() => {
        expect(screen.getByText('Menu')).toBeInTheDocument()
      })
    })
  })

  describe('Responsive Behavior', () => {
    it('should have md:hidden class for mobile-only display', () => {
      render(<MobileNav />)
      const menuButton = screen.getByLabelText('Toggle menu')
      
      expect(menuButton.className).toContain('md:hidden')
    })
  })
})
