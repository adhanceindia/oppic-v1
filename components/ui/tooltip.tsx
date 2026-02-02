'use client'

import { useState, ReactNode } from 'react'
import { HelpCircle } from 'lucide-react'

interface TooltipProps {
  content: string | ReactNode
  children?: ReactNode
  position?: 'top' | 'bottom' | 'left' | 'right'
  showIcon?: boolean
  iconClassName?: string
  className?: string
}

/**
 * Tooltip Component
 *
 * Displays contextual help text on hover.
 * Can be used with custom children or default help icon.
 *
 * Requirements: 15.4
 */
export function Tooltip({
  content,
  children,
  position = 'top',
  showIcon = false,
  iconClassName = '',
  className = '',
}: TooltipProps) {
  const [isVisible, setIsVisible] = useState(false)

  const positionClasses = {
    top: 'bottom-full left-1/2 -translate-x-1/2 mb-2',
    bottom: 'top-full left-1/2 -translate-x-1/2 mt-2',
    left: 'right-full top-1/2 -translate-y-1/2 mr-2',
    right: 'left-full top-1/2 -translate-y-1/2 ml-2',
  }

  const arrowClasses = {
    top: 'top-full left-1/2 -translate-x-1/2 border-l-transparent border-r-transparent border-b-transparent border-t-gray-900',
    bottom: 'bottom-full left-1/2 -translate-x-1/2 border-l-transparent border-r-transparent border-t-transparent border-b-gray-900',
    left: 'left-full top-1/2 -translate-y-1/2 border-t-transparent border-b-transparent border-r-transparent border-l-gray-900',
    right: 'right-full top-1/2 -translate-y-1/2 border-t-transparent border-b-transparent border-l-transparent border-r-gray-900',
  }

  return (
    <div className={`relative inline-flex items-center ${className}`}>
      <div
        onMouseEnter={() => setIsVisible(true)}
        onMouseLeave={() => setIsVisible(false)}
        onFocus={() => setIsVisible(true)}
        onBlur={() => setIsVisible(false)}
        className="inline-flex items-center cursor-help"
        tabIndex={0}
        role="tooltip"
        aria-label={typeof content === 'string' ? content : 'Help information'}
      >
        {children || (showIcon && <HelpCircle className={`h-4 w-4 text-gray-400 hover:text-gray-600 ${iconClassName}`} />)}
      </div>

      {isVisible && (
        <div
          className={`
            absolute z-50 px-3 py-2 text-xs text-white bg-gray-900 rounded-lg shadow-lg
            max-w-xs whitespace-normal
            ${positionClasses[position]}
            animate-in fade-in-0 zoom-in-95 duration-200
          `}
        >
          {content}
          <div
            className={`
              absolute w-0 h-0 border-4
              ${arrowClasses[position]}
            `}
          />
        </div>
      )}
    </div>
  )
}

/**
 * HelpText Component
 *
 * Displays inline help text with optional icon.
 * Used for contextual guidance throughout the interface.
 *
 * Requirements: 15.5
 */
interface HelpTextProps {
  children: ReactNode
  showIcon?: boolean
  className?: string
}

export function HelpText({ children, showIcon = true, className = '' }: HelpTextProps) {
  return (
    <div className={`flex items-start gap-2 text-sm text-gray-600 ${className}`}>
      {showIcon && (
        <HelpCircle className="h-4 w-4 text-gray-400 flex-shrink-0 mt-0.5" />
      )}
      <p className="leading-relaxed">{children}</p>
    </div>
  )
}
