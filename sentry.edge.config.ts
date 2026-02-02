// This file configures the initialization of Sentry for edge features (middleware, edge routes, and so on).
// The config you add here will be used whenever one of the edge features is loaded.
// Note that this config is unrelated to the Vercel Edge Runtime and is also required when running locally.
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

  // Ignore common errors
  ignoreErrors: [
    'top.GLOBALS',
    'chrome-extension://',
    'moz-extension://',
    'NetworkError',
    'Failed to fetch',
    'AbortError',
    'The user aborted a request',
  ],
})
