'use client'

import { useState, useEffect } from 'react'
import { ProtectedRoute } from '@/components/auth/protected-route'
import { useAuth } from '@/components/auth/auth-provider'
import { CreditBalance } from '@/components/credits'
import { MobileNav } from '@/components/navigation'
import { Button } from '@/components/ui/button'
import { Tooltip } from '@/components/ui/tooltip'
import { OnboardingTutorial } from '@/components/onboarding'
import { useRouter } from 'next/navigation'

function DashboardContent() {
  const { user, signOut } = useAuth()
  const router = useRouter()
  const [showOnboarding, setShowOnboarding] = useState(false)

  // Check if user should see onboarding tutorial (Requirement 1.7, 15.1)
  useEffect(() => {
    if (user) {
      const hasSeenOnboarding = localStorage.getItem('oppic_onboarding_completed')
      if (!hasSeenOnboarding) {
        setShowOnboarding(true)
      }
    }
  }, [user])

  const handleOnboardingComplete = () => {
    localStorage.setItem('oppic_onboarding_completed', 'true')
    setShowOnboarding(false)
  }

  const handleOnboardingSkip = () => {
    localStorage.setItem('oppic_onboarding_completed', 'true')
    setShowOnboarding(false)
  }

  const handleSignOut = async () => {
    await signOut()
    router.push('/login')
  }

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Onboarding Tutorial Modal - Requirements 15.1, 15.2, 15.3 */}
      <OnboardingTutorial
        open={showOnboarding}
        onComplete={handleOnboardingComplete}
        onSkip={handleOnboardingSkip}
      />

      {/* Header with Credit Balance - Requirement 14.1: Responsive layout <768px */}
      <header className="bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 py-3 md:px-8 md:py-4">
          <div className="flex items-center justify-between gap-3">
            <h1 className="text-xl md:text-2xl font-bold text-slate-900">oppic.io</h1>
            <div className="flex items-center gap-3 md:gap-6">
              <CreditBalance onPurchaseClick={() => router.push('/credits')} />
              
              {/* Mobile Navigation - Requirement 14.3 */}
              <MobileNav onSignOut={handleSignOut} />
              
              {/* Desktop Sign Out Button */}
              <Button onClick={handleSignOut} variant="outline" size="sm" className="hidden md:flex">
                Sign Out
              </Button>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content - Requirement 14.1: Mobile-optimized padding and spacing */}
      <div className="max-w-7xl mx-auto px-4 py-6 md:px-8 md:py-8">
        <div className="bg-white rounded-lg shadow-sm p-4 md:p-6">
          <h2 className="text-2xl md:text-3xl font-bold mb-3 md:mb-4">Dashboard</h2>
          <p className="text-slate-600 mb-4 md:mb-6 text-sm md:text-base">Welcome, {user?.email}!</p>

          {/* Create Your First Image CTA - Requirements 15.3, 15.5 */}
          <div className="mb-6 p-4 md:p-6 bg-gradient-to-r from-blue-50 to-purple-50 rounded-lg border border-blue-200">
            <h3 className="text-lg md:text-xl font-semibold text-slate-900 mb-2">
              🎨 Ready to create professional product photos?
            </h3>
            <p className="text-slate-600 text-sm md:text-base mb-3">
              Transform your product images into professional fashion photography with AI models in just 3 easy steps.
            </p>
            
            {/* Help text explaining the process - Requirement 15.5 */}
            <div className="mb-4 space-y-2 text-xs md:text-sm text-slate-700">
              <div className="flex items-center gap-2">
                <span className="flex-shrink-0 w-6 h-6 rounded-full bg-blue-500 text-white flex items-center justify-center text-xs font-semibold">1</span>
                <span>Upload your product image</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="flex-shrink-0 w-6 h-6 rounded-full bg-blue-500 text-white flex items-center justify-center text-xs font-semibold">2</span>
                <span>Choose an AI model and pose</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="flex-shrink-0 w-6 h-6 rounded-full bg-blue-500 text-white flex items-center justify-center text-xs font-semibold">3</span>
                <span>Generate in ~45 seconds</span>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-3 items-start sm:items-center">
              <Button 
                onClick={() => router.push('/upload')} 
                size="lg"
                className="h-12 md:h-14 text-base md:text-lg px-6 md:px-8 w-full sm:w-auto"
              >
                Create Your First Image
              </Button>
              <p className="text-xs md:text-sm text-slate-600">
                ✨ You have 5 free credits to get started
              </p>
            </div>
          </div>

          {/* Requirement 14.1: Single column on mobile, 3 columns on desktop */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 md:gap-4">
            {/* Requirement 14.2: 44x44px minimum touch targets */}
            {/* Requirement 15.4: Tooltips on UI elements */}
            <Tooltip content="Start creating professional product photos with AI models" position="top">
              <Button onClick={() => router.push('/upload')} className="h-16 md:h-24 text-base md:text-lg w-full">
                Generate Image
              </Button>
            </Tooltip>
            <Tooltip content="Explore our diverse collection of 8 AI models" position="top">
              <Button onClick={() => router.push('/models')} variant="outline" className="h-16 md:h-24 text-base md:text-lg w-full">
                Browse Models
              </Button>
            </Tooltip>
            <Tooltip content="Manage your account, credits, and generation history" position="top">
              <Button onClick={() => router.push('/account')} variant="outline" className="h-16 md:h-24 text-base md:text-lg w-full">
                Account Settings
              </Button>
            </Tooltip>
          </div>
        </div>
      </div>
    </div>
  )
}

export default function DashboardPage() {
  return (
    <ProtectedRoute>
      <DashboardContent />
    </ProtectedRoute>
  )
}
