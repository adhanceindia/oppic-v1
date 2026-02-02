# PostHog Analytics Integration

This document describes the PostHog analytics integration for oppic.io, including setup instructions, tracked events, and usage guidelines.

## Overview

PostHog is integrated to track key user events throughout the application lifecycle:
- **Authentication**: Signup, login, logout
- **Upload**: Image uploads and failures
- **Generation**: Generation started, completed, failed, regeneration
- **Download**: Single and batch downloads
- **Credits**: Purchases and subscriptions
- **Onboarding**: Tutorial interactions

## Setup Instructions

### 1. Create PostHog Account

1. Go to [PostHog Cloud](https://app.posthog.com/signup)
2. Create a new account or sign in
3. Create a new project for oppic.io

### 2. Get API Keys

1. In PostHog dashboard, go to **Project Settings** → **Project API Key**
2. Copy your **Project API Key**
3. Note the **API Host** (usually `https://app.posthog.com`)

### 3. Configure Environment Variables

Add the following to your `.env.local` file:

```bash
# PostHog Analytics
NEXT_PUBLIC_POSTHOG_KEY=phc_your_project_api_key_here
NEXT_PUBLIC_POSTHOG_HOST=https://app.posthog.com
```

**Important**: The `NEXT_PUBLIC_` prefix is required for client-side access.

### 4. Verify Installation

1. Start the development server: `npm run dev`
2. Open the browser console
3. Look for PostHog initialization messages
4. Navigate through the app and check PostHog dashboard for events

## Architecture

### Client-Side Tracking

- **Provider**: `PostHogProvider` wraps the app in `app/layout.tsx`
- **Initialization**: Automatic on app load
- **Page Views**: Automatically tracked on route changes
- **User Identification**: Called after signup/login

### Server-Side Tracking

- **API Routes**: Use `captureServerEvent()` for server-side events
- **Worker**: Can track generation pipeline events
- **Webhooks**: Track payment events from Stripe

## Tracked Events

### Authentication Events

#### `user_signed_up`
Tracked when a new user creates an account.

**Properties:**
- `authProvider`: 'email' | 'google'
- `hasFullName`: boolean

**Location:** `components/auth/signup-form.tsx`

#### `user_logged_in`
Tracked when a user logs in.

**Properties:**
- `authProvider`: 'email' | 'google'

**Location:** `components/auth/login-form.tsx`

#### `user_logged_out`
Tracked when a user logs out.

**Location:** Auth provider or logout handler

---

### Upload Events

#### `image_uploaded`
Tracked when a user successfully uploads an image.

**Properties:**
- `uploadId`: string
- `fileSize`: number (bytes)
- `width`: number
- `height`: number
- `format`: 'jpg' | 'png' | 'heic'
- `hasProductName`: boolean
- `hasCategory`: boolean

**Location:** `app/api/uploads/route.ts`

#### `upload_failed`
Tracked when an upload fails validation or processing.

**Properties:**
- `errorCode`: string
- `errorMessage`: string
- `fileSize`: number (if available)
- `format`: string (if available)

**Location:** Upload error handlers

---

### Generation Events

#### `generation_started`
Tracked when a user initiates image generation.

**Properties:**
- `jobId`: string
- `uploadId`: string
- `modelId`: string
- `poseId`: string
- `environment`: string
- `lighting`: string
- `outputFormat`: string
- `outputResolution`: string
- `queuePosition`: number

**Location:** `app/api/generate/route.ts`

#### `generation_completed`
Tracked when generation successfully completes.

**Properties:**
- `jobId`: string
- `processingTimeSeconds`: number
- `outputFormat`: string
- `outputResolution`: string

**Location:** Worker completion handler or status update

#### `generation_failed`
Tracked when generation fails.

**Properties:**
- `jobId`: string
- `errorCode`: string
- `errorMessage`: string
- `processingTimeSeconds`: number (if available)

**Location:** Worker error handler or status update

#### `regeneration_started`
Tracked when a user regenerates an existing image.

**Properties:**
- `originalJobId`: string
- `newJobId`: string
- `isFreeRegeneration`: boolean
- `creditsUsed`: number

**Location:** Regeneration API route

---

### Download Events

#### `image_downloaded`
Tracked when a user downloads a generated image.

**Properties:**
- `generationId`: string
- `format`: 'jpg' | 'png' | 'webp'
- `resolution`: string
- `productName`: string (if available)

**Location:** `app/api/generations/[id]/download/route.ts`

#### `batch_downloaded`
Tracked when a user downloads multiple images as a batch.

**Properties:**
- `generationIds`: string[]
- `count`: number
- `format`: string

**Location:** Batch download API route

---

### Credit Events

#### `credits_purchased`
Tracked when a user purchases credits.

**Properties:**
- `packageId`: string
- `amount`: number
- `price`: number
- `currency`: string
- `paymentMethod`: string

**Location:** Stripe webhook handler

#### `subscription_started`
Tracked when a user starts a subscription.

**Properties:**
- `planId`: string
- `planName`: string
- `monthlyCredits`: number
- `price`: number
- `currency`: string

**Location:** Stripe webhook handler

#### `subscription_cancelled`
Tracked when a user cancels their subscription.

**Properties:**
- `planId`: string
- `planName`: string
- `cancellationReason`: string (if provided)

**Location:** Stripe webhook handler

---

### Model Selection Events

#### `model_selected`
Tracked when a user selects an AI model.

**Properties:**
- `modelId`: string
- `modelName`: string
- `gender`: string
- `ethnicity`: string
- `bodyType`: string

**Location:** Model selection component

#### `pose_selected`
Tracked when a user selects a pose.

**Properties:**
- `poseId`: string
- `poseName`: string
- `category`: string

**Location:** Pose selection component

---

### Onboarding Events

#### `tutorial_started`
Tracked when a user starts the onboarding tutorial.

**Location:** Onboarding tutorial component

#### `tutorial_completed`
Tracked when a user completes the tutorial.

**Properties:**
- `timeSpentSeconds`: number

**Location:** Onboarding tutorial component

#### `tutorial_skipped`
Tracked when a user skips the tutorial.

**Properties:**
- `stepSkippedAt`: number

**Location:** Onboarding tutorial component

---

## Usage Examples

### Client-Side Event Tracking

```typescript
import { captureEvent, EVENTS } from '@/lib/posthog';

// Track a simple event
captureEvent(EVENTS.MODEL_SELECTED, {
  modelId: 'mdl_asian_female_athletic',
  modelName: 'Asian Female Athletic',
  gender: 'female',
});

// Track with user identification
import { identifyUser } from '@/lib/posthog';

identifyUser(user.id, {
  email: user.email,
  planTier: user.planTier,
  creditBalance: user.creditBalance,
});
```

### Server-Side Event Tracking

```typescript
import { captureServerEvent, EVENTS } from '@/lib/posthog';

// In an API route
await captureServerEvent(EVENTS.GENERATION_COMPLETED, userId, {
  jobId: generation.id,
  processingTimeSeconds: 42,
  outputFormat: 'jpg',
});
```

### User Identification

```typescript
import { identifyUser } from '@/lib/posthog';

// After signup or login
identifyUser(user.id, {
  email: user.email,
  fullName: user.fullName,
  authProvider: 'email',
  planTier: 'free',
  creditBalance: 5,
});
```

### Reset on Logout

```typescript
import { resetPostHog } from '@/lib/posthog';

// On logout
resetPostHog();
```

## Setting Up Funnels

### Signup to First Generation Funnel

1. Go to PostHog dashboard → **Insights** → **New Insight**
2. Select **Funnel**
3. Add steps:
   - Step 1: `user_signed_up`
   - Step 2: `image_uploaded`
   - Step 3: `generation_started`
   - Step 4: `generation_completed`
4. Save as "Signup to First Generation"

### Credit Purchase Funnel

1. Create new funnel
2. Add steps:
   - Step 1: View credit purchase page (pageview)
   - Step 2: `credits_purchased`
3. Save as "Credit Purchase Conversion"

### Generation Success Funnel

1. Create new funnel
2. Add steps:
   - Step 1: `generation_started`
   - Step 2: `generation_completed`
   - Step 3: `image_downloaded`
3. Save as "Generation Success Rate"

## Setting Up Cohorts

### Active Users

**Definition:** Users who have generated at least one image in the last 30 days

**Criteria:**
- Event: `generation_started`
- Time range: Last 30 days
- Count: At least 1

### Power Users

**Definition:** Users who have generated 10+ images

**Criteria:**
- Event: `generation_completed`
- All time
- Count: At least 10

### Paying Customers

**Definition:** Users who have purchased credits or subscribed

**Criteria:**
- Event: `credits_purchased` OR `subscription_started`
- All time
- Count: At least 1

### At-Risk Users

**Definition:** Users who signed up but haven't generated any images

**Criteria:**
- Event: `user_signed_up`
- Time range: Last 7 days
- AND NOT event: `generation_started`

## Dashboard Recommendations

### Key Metrics Dashboard

Create a dashboard with:
1. **Daily Active Users (DAU)**: Unique users per day
2. **Signup Conversion Rate**: Signups → First generation
3. **Generation Success Rate**: Started → Completed
4. **Average Generations per User**: Total generations / Total users
5. **Credit Purchase Rate**: Purchases / Active users
6. **Download Rate**: Downloads / Completed generations

### Retention Dashboard

1. **Weekly Retention Cohorts**: User retention by signup week
2. **Feature Adoption**: % of users using each feature
3. **Time to First Generation**: Average time from signup to first generation

### Revenue Dashboard

1. **Monthly Recurring Revenue (MRR)**: From subscriptions
2. **Average Revenue Per User (ARPU)**
3. **Credit Package Distribution**: Which packages sell most
4. **Subscription Churn Rate**

## Privacy Considerations

### GDPR Compliance

- PostHog is GDPR compliant
- User data is stored in EU (if using EU cloud)
- Users can request data deletion

### Data Retention

- Configure data retention in PostHog settings
- Recommended: 12 months for events
- Longer retention for aggregated metrics

### Opt-Out

To implement user opt-out:

```typescript
import { getPostHog } from '@/lib/posthog';

// Allow users to opt out
const ph = getPostHog();
if (ph && userOptedOut) {
  ph.opt_out_capturing();
}
```

## Troubleshooting

### Events Not Appearing

1. Check browser console for errors
2. Verify `NEXT_PUBLIC_POSTHOG_KEY` is set correctly
3. Check PostHog dashboard → **Live Events** for real-time feed
4. Ensure PostHog is not blocked by ad blockers

### Server-Side Events Not Tracking

1. Verify `NEXT_PUBLIC_POSTHOG_KEY` is accessible server-side
2. Check server logs for PostHog errors
3. Ensure `posthog-node` is installed

### Duplicate Events

1. Check for multiple PostHog initializations
2. Ensure events are only tracked once per action
3. Use React's `useEffect` dependencies correctly

## Performance Considerations

- PostHog SDK is lightweight (~30KB gzipped)
- Events are batched and sent asynchronously
- No impact on page load performance
- Server-side events are fire-and-forget

## Testing

### Development Mode

PostHog automatically enables debug mode in development:

```typescript
if (process.env.NODE_ENV === 'development') {
  posthog.debug();
}
```

### Test Events

Use PostHog's test mode to avoid polluting production data:

```typescript
posthog.init(apiKey, {
  api_host: apiHost,
  loaded: (posthog) => {
    if (process.env.NODE_ENV === 'development') {
      posthog.debug();
    }
  },
  // Disable in test environment
  autocapture: process.env.NODE_ENV !== 'test',
});
```

## Resources

- [PostHog Documentation](https://posthog.com/docs)
- [PostHog JavaScript SDK](https://posthog.com/docs/libraries/js)
- [PostHog Node SDK](https://posthog.com/docs/libraries/node)
- [PostHog Funnels](https://posthog.com/docs/user-guides/funnels)
- [PostHog Cohorts](https://posthog.com/docs/user-guides/cohorts)

## Support

For issues with PostHog integration:
1. Check this documentation
2. Review PostHog's official docs
3. Check PostHog community forum
4. Contact PostHog support (for paid plans)
