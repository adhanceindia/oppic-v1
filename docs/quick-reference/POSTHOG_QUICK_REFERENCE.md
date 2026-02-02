# PostHog Quick Reference

Quick reference for PostHog analytics integration in oppic.io.

## Environment Variables

```bash
NEXT_PUBLIC_POSTHOG_KEY=phc_your_key_here
NEXT_PUBLIC_POSTHOG_HOST=https://app.posthog.com
```

## Import Statements

```typescript
// Client-side
import { captureEvent, identifyUser, resetPostHog, EVENTS } from '@/lib/posthog';

// Server-side
import { captureServerEvent, EVENTS } from '@/lib/posthog';
```

## Common Usage

### Track Event (Client)
```typescript
captureEvent(EVENTS.MODEL_SELECTED, {
  modelId: 'mdl_asian_female_athletic',
  modelName: 'Asian Female Athletic',
});
```

### Track Event (Server)
```typescript
await captureServerEvent(EVENTS.GENERATION_STARTED, userId, {
  jobId: generation.id,
  modelId: 'mdl_asian_female_athletic',
});
```

### Identify User
```typescript
identifyUser(user.id, {
  email: user.email,
  planTier: user.planTier,
});
```

### Reset on Logout
```typescript
resetPostHog();
```

## Event Names

Use the `EVENTS` constant for consistency:

```typescript
// Authentication
EVENTS.USER_SIGNED_UP
EVENTS.USER_LOGGED_IN
EVENTS.USER_LOGGED_OUT

// Upload
EVENTS.IMAGE_UPLOADED
EVENTS.UPLOAD_FAILED

// Generation
EVENTS.GENERATION_STARTED
EVENTS.GENERATION_COMPLETED
EVENTS.GENERATION_FAILED
EVENTS.REGENERATION_STARTED

// Download
EVENTS.IMAGE_DOWNLOADED
EVENTS.BATCH_DOWNLOADED

// Credits
EVENTS.CREDITS_PURCHASED
EVENTS.SUBSCRIPTION_STARTED
EVENTS.SUBSCRIPTION_CANCELLED

// Model Selection
EVENTS.MODEL_SELECTED
EVENTS.POSE_SELECTED

// Onboarding
EVENTS.TUTORIAL_STARTED
EVENTS.TUTORIAL_COMPLETED
EVENTS.TUTORIAL_SKIPPED
```

## Key Funnels to Set Up

1. **Signup to First Generation**
   - user_signed_up → image_uploaded → generation_started → generation_completed

2. **Credit Purchase**
   - View credits page → credits_purchased

3. **Generation Success**
   - generation_started → generation_completed → image_downloaded

## Key Cohorts to Create

1. **Active Users**: Generated image in last 30 days
2. **Power Users**: 10+ generations all time
3. **Paying Customers**: Purchased credits or subscribed
4. **At-Risk Users**: Signed up but no generations

## Dashboard Metrics

- Daily Active Users (DAU)
- Signup Conversion Rate
- Generation Success Rate
- Average Generations per User
- Credit Purchase Rate
- Download Rate

## Troubleshooting

**Events not showing?**
- Check browser console for errors
- Verify environment variables are set
- Check PostHog Live Events feed
- Disable ad blockers

**Server events not working?**
- Verify `posthog-node` is installed
- Check server logs for errors
- Ensure API key is accessible server-side

## Files Modified

- `lib/posthog.ts` - Core PostHog utilities
- `components/analytics/posthog-provider.tsx` - Client provider
- `app/layout.tsx` - Provider integration
- `components/auth/signup-form.tsx` - Signup tracking
- `components/auth/login-form.tsx` - Login tracking
- `app/api/uploads/route.ts` - Upload tracking
- `app/api/generate/route.ts` - Generation tracking
- `app/api/generations/[id]/download/route.ts` - Download tracking

## Next Steps

1. Create PostHog account at https://app.posthog.com
2. Get API key from Project Settings
3. Add to `.env.local`
4. Test events in PostHog Live Events
5. Set up funnels and cohorts
6. Create dashboards
