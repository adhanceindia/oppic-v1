// This file configures the initialization of Sentry on the server.
// The config you add here will be used whenever the server handles a request.
// https://docs.sentry.io/platforms/javascript/guides/nextjs/

import * as Sentry from '@sentry/nextjs'

const SENTRY_DSN = process.env.NEXT_PUBLIC_SENTRY_DSN
const ENVIRONMENT = process.env.NODE_ENV || 'development'
const IS_PRODUCTION = ENVIRONMENT === 'production'

Sentry.init({
  dsn: SENTRY_DSN,

  // Set environment for better error grouping
  environment: ENVIRONMENT,

  // Define how likely traces are sampled
  // Use lower rate in production to reduce costs
  tracesSampleRate: IS_PRODUCTION ? 0.1 : 1.0,

  // Enable logs to be sent to Sentry
  enableLogs: true,

  // Only send PII in development for debugging
  // In production, we want to protect user privacy
  sendDefaultPii: !IS_PRODUCTION,

  // Configure error grouping
  beforeSend(event, hint) {
    // Don't send errors in development unless explicitly enabled
    if (!IS_PRODUCTION && !process.env.SENTRY_ENABLE_DEV) {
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
  ],

  // Configure integrations
  integrations: [
    // Capture console errors
    Sentry.captureConsoleIntegration({
      levels: ['error'],
    }),
  ],
})
