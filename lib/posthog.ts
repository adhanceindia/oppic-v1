/**
 * PostHog Analytics Integration (Client-Side)
 * 
 * This module provides client-side PostHog analytics tracking.
 * For server-side tracking, use lib/posthog-server.ts
 * 
 * Usage:
 * - Client-side: Use PostHogProvider in app layout
 * - Server-side: Import from lib/posthog-server.ts
 */

import posthog from 'posthog-js';

// Client-side PostHog instance
let posthogClient: typeof posthog | null = null;

/**
 * Initialize PostHog client-side
 * Should be called once in the app
 */
export function initPostHog() {
  if (typeof window === 'undefined') return null;
  
  const apiKey = process.env.NEXT_PUBLIC_POSTHOG_KEY;
  const apiHost = process.env.NEXT_PUBLIC_POSTHOG_HOST || 'https://app.posthog.com';
  
  if (!apiKey) {
    console.warn('PostHog API key not configured');
    return null;
  }
  
  if (!posthogClient) {
    posthog.init(apiKey, {
      api_host: apiHost,
      loaded: (posthog) => {
        if (process.env.NODE_ENV === 'development') {
          posthog.debug();
        }
      },
      capture_pageview: true,
      capture_pageleave: true,
      autocapture: true,
    });
    posthogClient = posthog;
  }
  
  return posthogClient;
}

/**
 * Get PostHog client instance
 */
export function getPostHog() {
  if (typeof window === 'undefined') return null;
  return posthogClient || initPostHog();
}

/**
 * Identify a user in PostHog
 * Call this after user signs up or logs in
 */
export function identifyUser(userId: string, properties?: Record<string, any>) {
  const ph = getPostHog();
  if (ph) {
    ph.identify(userId, properties);
  }
}

/**
 * Track a custom event
 */
export function captureEvent(eventName: string, properties?: Record<string, any>) {
  const ph = getPostHog();
  if (ph) {
    ph.capture(eventName, properties);
  }
}

/**
 * Reset PostHog (call on logout)
 */
export function resetPostHog() {
  const ph = getPostHog();
  if (ph) {
    ph.reset();
  }
}

// Event names for consistency
export const EVENTS = {
  // Authentication events
  USER_SIGNED_UP: 'user_signed_up',
  USER_LOGGED_IN: 'user_logged_in',
  USER_LOGGED_OUT: 'user_logged_out',
  
  // Upload events
  IMAGE_UPLOADED: 'image_uploaded',
  UPLOAD_FAILED: 'upload_failed',
  
  // Generation events
  GENERATION_STARTED: 'generation_started',
  GENERATION_COMPLETED: 'generation_completed',
  GENERATION_FAILED: 'generation_failed',
  REGENERATION_STARTED: 'regeneration_started',
  
  // Download events
  IMAGE_DOWNLOADED: 'image_downloaded',
  BATCH_DOWNLOADED: 'batch_downloaded',
  
  // Credit events
  CREDITS_PURCHASED: 'credits_purchased',
  SUBSCRIPTION_STARTED: 'subscription_started',
  SUBSCRIPTION_CANCELLED: 'subscription_cancelled',
  
  // Model selection events
  MODEL_SELECTED: 'model_selected',
  POSE_SELECTED: 'pose_selected',
  
  // Onboarding events
  TUTORIAL_STARTED: 'tutorial_started',
  TUTORIAL_COMPLETED: 'tutorial_completed',
  TUTORIAL_SKIPPED: 'tutorial_skipped',
} as const;
