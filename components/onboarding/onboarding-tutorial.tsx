'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogBody,
  DialogFooter,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Upload, Users, Sparkles } from 'lucide-react'

interface OnboardingTutorialProps {
  open: boolean
  onComplete: () => void
  onSkip: () => void
}

interface TutorialStep {
  title: string
  description: string
  icon: React.ReactNode
  details: string[]
}

const tutorialSteps: TutorialStep[] = [
  {
    title: 'Upload Your Product',
    description: 'Start by uploading a photo of your fashion product',
    icon: <Upload className="w-12 h-12 text-blue-600" />,
    details: [
      'Drag and drop or click to upload',
      'Supports JPG, PNG, and HEIC formats',
      'Minimum 512x512 pixels, max 10MB',
      'Clear product photos work best',
    ],
  },
  {
    title: 'Select an AI Model',
    description: 'Choose from 8 diverse AI models to showcase your product',
    icon: <Users className="w-12 h-12 text-purple-600" />,
    details: [
      'Browse models by gender, ethnicity, and body type',
      'View sample images for each model',
      'Select the pose and environment',
      'Customize lighting settings',
    ],
  },
  {
    title: 'Generate & Download',
    description: 'Create professional photos in under 3 minutes',
    icon: <Sparkles className="w-12 h-12 text-green-600" />,
    details: [
      'Click Generate to start the process',
      'Watch real-time progress updates',
      'Download in multiple formats (JPG, PNG, WebP)',
      'Choose your preferred resolution',
    ],
  },
]

export function OnboardingTutorial({ open, onComplete, onSkip }: OnboardingTutorialProps) {
  const [currentStep, setCurrentStep] = useState(0)
  const router = useRouter()

  const isLastStep = currentStep === tutorialSteps.length - 1
  const step = tutorialSteps[currentStep]

  const handleNext = () => {
    if (isLastStep) {
      handleComplete()
    } else {
      setCurrentStep(currentStep + 1)
    }
  }

  const handleBack = () => {
    if (currentStep > 0) {
      setCurrentStep(currentStep - 1)
    }
  }

  const handleComplete = () => {
    onComplete()
    // Redirect to dashboard after completion (Requirement 15.3)
    router.push('/dashboard')
  }

  const handleSkip = () => {
    onSkip()
    // Redirect to dashboard after skipping (Requirement 15.3)
    router.push('/dashboard')
  }

  return (
    <Dialog open={open} onOpenChange={() => {}}>
      <DialogContent className="max-w-3xl">
        <DialogHeader>
          <DialogTitle>Welcome to oppic.io!</DialogTitle>
          <DialogDescription>
            Learn how to create professional product photos in 3 simple steps
          </DialogDescription>
        </DialogHeader>

        <DialogBody>
          {/* Progress Indicator */}
          <div className="flex items-center justify-center gap-2 mb-6">
            {tutorialSteps.map((_, index) => (
              <div
                key={index}
                className={`h-2 rounded-full transition-all ${
                  index === currentStep
                    ? 'w-8 bg-blue-600'
                    : index < currentStep
                    ? 'w-2 bg-blue-400'
                    : 'w-2 bg-slate-300'
                }`}
              />
            ))}
          </div>

          {/* Step Content */}
          <div className="text-center mb-6">
            <div className="flex justify-center mb-4">{step.icon}</div>
            <h3 className="text-xl font-semibold text-slate-900 mb-2">
              Step {currentStep + 1}: {step.title}
            </h3>
            <p className="text-slate-600 mb-6">{step.description}</p>

            {/* Step Details */}
            <div className="bg-slate-50 rounded-lg p-6 text-left">
              <ul className="space-y-3">
                {step.details.map((detail, index) => (
                  <li key={index} className="flex items-start gap-3">
                    <div className="w-1.5 h-1.5 rounded-full bg-blue-600 mt-2 flex-shrink-0" />
                    <span className="text-slate-700">{detail}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Step Counter */}
          <div className="text-center text-sm text-slate-500">
            Step {currentStep + 1} of {tutorialSteps.length}
          </div>
        </DialogBody>

        <DialogFooter className="flex-col sm:flex-row gap-2">
          {/* Skip Button - Make tutorial skippable (Requirement 15.1) */}
          <Button
            variant="outline"
            onClick={handleSkip}
            className="w-full sm:w-auto order-2 sm:order-1"
          >
            Skip Tutorial
          </Button>

          <div className="flex gap-2 w-full sm:w-auto order-1 sm:order-2">
            {/* Back Button */}
            {currentStep > 0 && (
              <Button
                variant="outline"
                onClick={handleBack}
                className="flex-1 sm:flex-none"
              >
                Back
              </Button>
            )}

            {/* Next/Finish Button */}
            <Button
              onClick={handleNext}
              className="flex-1 sm:flex-none min-w-[120px]"
            >
              {isLastStep ? 'Get Started' : 'Next'}
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
