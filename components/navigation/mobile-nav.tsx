'use client'

import { useState } from 'react'
import { useRouter, usePathname } from 'next/navigation'
import { Menu, X, Home, Image, CreditCard, User, Sparkles } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { cn } from '@/lib/utils'

interface MobileNavProps {
  onSignOut?: () => void
}

interface NavItem {
  label: string
  href: string
  icon: React.ReactNode
}

/**
 * MobileNav Component
 * 
 * Mobile-optimized navigation with hamburger menu.
 * Requirement 14.3: Mobile-optimized navigation
 * 
 * Features:
 * - Hamburger menu for mobile devices
 * - Full-screen overlay navigation
 * - Touch-friendly navigation items (44x44px minimum)
 * - Active route highlighting
 * - Smooth animations
 */
export function MobileNav({ onSignOut }: MobileNavProps) {
  const [isOpen, setIsOpen] = useState(false)
  const router = useRouter()
  const pathname = usePathname()

  const navItems: NavItem[] = [
    {
      label: 'Dashboard',
      href: '/dashboard',
      icon: <Home className="w-5 h-5" />,
    },
    {
      label: 'Generate',
      href: '/generate',
      icon: <Sparkles className="w-5 h-5" />,
    },
    {
      label: 'Models',
      href: '/models',
      icon: <Image className="w-5 h-5" />,
    },
    {
      label: 'Credits',
      href: '/credits',
      icon: <CreditCard className="w-5 h-5" />,
    },
    {
      label: 'Account',
      href: '/account',
      icon: <User className="w-5 h-5" />,
    },
  ]

  const handleNavigate = (href: string) => {
    router.push(href)
    setIsOpen(false)
  }

  const handleSignOut = () => {
    setIsOpen(false)
    onSignOut?.()
  }

  return (
    <>
      {/* Hamburger Menu Button - Requirement 14.2: 44x44px touch target */}
      <Button
        variant="ghost"
        size="icon"
        onClick={() => setIsOpen(!isOpen)}
        className="md:hidden h-11 w-11"
        aria-label="Toggle menu"
      >
        {isOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
      </Button>

      {/* Mobile Navigation Overlay */}
      {isOpen && (
        <>
          {/* Backdrop */}
          <div
            className="fixed inset-0 bg-black/50 z-40 md:hidden"
            onClick={() => setIsOpen(false)}
          />

          {/* Navigation Panel */}
          <Card className="fixed top-0 right-0 bottom-0 w-64 z-50 md:hidden rounded-none border-l shadow-xl">
            <div className="flex flex-col h-full">
              {/* Header */}
              <div className="flex items-center justify-between p-4 border-b">
                <h2 className="text-lg font-semibold">Menu</h2>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => setIsOpen(false)}
                  className="h-11 w-11"
                  aria-label="Close menu"
                >
                  <X className="w-5 h-5" />
                </Button>
              </div>

              {/* Navigation Items */}
              <nav className="flex-1 overflow-y-auto p-4">
                <ul className="space-y-2">
                  {navItems.map((item) => {
                    const isActive = pathname === item.href
                    return (
                      <li key={item.href}>
                        <button
                          onClick={() => handleNavigate(item.href)}
                          className={cn(
                            'w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-colors',
                            'min-h-[44px]', // Requirement 14.2: Touch target size
                            isActive
                              ? 'bg-primary text-primary-foreground'
                              : 'hover:bg-slate-100 text-slate-700'
                          )}
                        >
                          {item.icon}
                          <span className="font-medium">{item.label}</span>
                        </button>
                      </li>
                    )
                  })}
                </ul>
              </nav>

              {/* Footer Actions */}
              <div className="p-4 border-t">
                {onSignOut && (
                  <Button
                    variant="outline"
                    onClick={handleSignOut}
                    className="w-full h-11"
                  >
                    Sign Out
                  </Button>
                )}
              </div>
            </div>
          </Card>
        </>
      )}
    </>
  )
}
