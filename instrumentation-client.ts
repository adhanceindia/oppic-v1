// This file configures the initialization of Sentry on the client.
// The added config here will be used whenever a users loads a page in their browser.
// https://docs.sentry.io/platforms/javascript/guides/nextjs/

import * as Sentry from '@sentry/nextjs'

const SENTRY_DSN = process.env.NEXT_PUBLIC_SENTRY_DSN
const ENVIRONMENT = process.env.NODE_ENV || 'development'
const IS_PRODUCTION = ENVIRONMENT === 'production'

Sentry.init({
  dsn: SENTRY_DSN,

  // Set environment for better error grouping
  environment: ENVIRONMENT,

  // Add optional integrations for additional features
  integrations: [
    Sentry.replayIntegration({
      // Mask all text and input content for privacy
      maskAllText: true,
      blockAllMedia: true,
    }),
    Sentry.browserTracingIntegration(),
    Sentry.feedbackIntegration({
      // Automatically inject user feedback form on errors
      autoInject: false, // We'll manually trigger this
    }),
  ],

  // Define how likely traces are sampled
  // Use lower rate in production to reduce costs
  tracesSampleRate: IS_PRODUCTION ? 0.1 : 1.0,

  // Enable logs to be sent to Sentry
  enableLogs: true,

  // Define how likely Replay events are sampled
  // Lower rate in production to reduce costs
  replaysSessionSampleRate: IS_PRODUCTION ? 0.01 : 0.1,

  // Always capture replays on errors
  replaysOnErrorSampleRate: 1.0,

  // Only send PII in development for debugging
  sendDefaultPii: !IS_PRODUCTION,

  // Configure error grouping
  beforeSend(event, hint) {
    // Don't send errors in development unless explicitly enabled
    if (!IS_PRODUCTION && !process.env.NEXT_PUBLIC_SENTRY_ENABLE_DEV) {
      return null
    }

    // Add custom fingerprinting for better error grouping
    if (event.exception?.values?.[0]) {
      const error = event.exception.values[0]
      
      // Group by error type and message
      event.fingerprint = [
        error.type || 'Error',
        error.value || 'Unknown error',
      ]
    }

    // Add user context if available (without PII)
    if (typeof window !== 'undefined') {
      const userId = localStorage.getItem('userId')
      if (userId) {
        event.user = {
          id: userId,
        }
      }
    }

    return event
  },

  // Ignore common errors that don't need tracking
  ignoreErrors: [
    // Browser extensions
    'top.GLOBALS',
    'chrome-extension://',
    'moz-extension://',
    // Network errors that are expected
    'NetworkError',
    'Failed to fetch',
    // Cancelled requests
    'AbortError',
    'The user aborted a request',
    // ResizeObserver errors (common and harmless)
    'ResizeObserver loop limit exceeded',
    'ResizeObserver loop completed with undelivered notifications',
  ],
})

export const onRouterTransitionStart = Sentry.captureRouterTransitionStart
