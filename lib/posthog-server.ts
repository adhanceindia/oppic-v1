/**
 * PostHog Server-Side Analytics
 * 
 * This module provides server-side PostHog tracking for API routes.
 * Import this ONLY in server-side code (API routes, server components).
 */

import { PostHog } from 'posthog-node';

/**
 * Get PostHog server instance
 * Creates a new instance for each call to ensure proper cleanup
 */
export async function getServerPostHog(): Promise<PostHog | null> {
  const apiKey = process.env.NEXT_PUBLIC_POSTHOG_KEY;
  const apiHost = process.env.NEXT_PUBLIC_POSTHOG_HOST || 'https://app.posthog.com';
  
  if (!apiKey) {
    console.warn('PostHog API key not configured');
    return null;
  }
  
  return new PostHog(apiKey, {
    host: apiHost,
  });
}

/**
 * Track a server-side event
 * Use this in API routes
 */
export async function captureServerEvent(
  eventName: string,
  distinctId: string,
  properties?: Record<string, any>
) {
  const ph = await getServerPostHog();
  if (ph) {
    ph.capture({
      distinctId,
      event: eventName,
      properties,
    });
    // Flush and shutdown immediately for API routes
    await ph.shutdown();
  }
}

// Re-export event names for convenience
export { EVENTS } from './posthog';
