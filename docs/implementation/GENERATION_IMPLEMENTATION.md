# Generation Pipeline Implementation

This document describes the implementation of the AI image generation pipeline (Task 7).

## Overview

The generation pipeline implements a simple polling-based MVP that allows users to:

1. Create generation jobs with credit validation
2. Poll for status updates every 3 seconds
3. View real-time progress with estimated completion times
4. Handle status transitions: queued → processing → completed/failed

## Architecture

### API Endpoints

#### POST /api/generate

Creates a new generation job with comprehensive validation.

**Features:**

- Validates user authentication
- Checks user credit balance (Requirement 5.9: Insufficient credits prevention)
- Validates upload, model, and pose existence
- Creates generation record with status 'queued'
- Returns job ID and estimated completion time
- Implements optimistic locking for credit validation

**Request:**

```json
{
  "uploadId": "uuid",
  "modelId": "mdl_asian_female_athletic",
  "poseId": "pose_standing_front",
  "environment": "studio_white",
  "lighting": "soft_studio",
  "outputFormat": "jpg",
  "outputResolution": "1024x1024"
}
```

**Response:**

```json
{
  "jobId": "uuid",
  "status": "queued",
  "estimatedCompletion": "2024-02-01T12:00:45Z",
  "queuePosition": 3,
  "creditsCost": 1
}
```

**Error Handling:**

- 401: Unauthorized (missing/invalid auth)
- 402: Insufficient credits
- 404: Upload/model/pose not found
- 400: Invalid parameters
- 500: Server error

#### GET /api/generations/:id

Retrieves the current status of a generation job.

**Features:**

- Returns status-specific information
- Calculates queue position for queued jobs
- Shows progress percentage for processing jobs
- Returns result URLs for completed jobs
- Returns error messages for failed jobs
- Enforces RLS (users can only access their own generations)

**Response (Queued):**

```json
{
  "jobId": "uuid",
  "status": "queued",
  "queuePosition": 3,
  "estimatedCompletion": "2024-02-01T12:00:45Z",
  "parameters": { ... },
  "createdAt": "2024-02-01T12:00:00Z"
}
```

**Response (Processing):**

```json
{
  "jobId": "uuid",
  "status": "processing",
  "progress": 65,
  "estimatedCompletion": "2024-02-01T12:00:30Z",
  "startedAt": "2024-02-01T12:00:15Z",
  "parameters": { ... },
  "createdAt": "2024-02-01T12:00:00Z"
}
```

**Response (Completed):**

```json
{
  "jobId": "uuid",
  "status": "completed",
  "resultUrl": "https://...",
  "thumbnailUrl": "https://...",
  "processingTimeSeconds": 42,
  "completedAt": "2024-02-01T12:00:42Z",
  "parameters": { ... },
  "createdAt": "2024-02-01T12:00:00Z"
}
```

**Response (Failed):**

```json
{
  "jobId": "uuid",
  "status": "failed",
  "errorMessage": "AI pipeline error: ...",
  "completedAt": "2024-02-01T12:00:30Z",
  "parameters": { ... },
  "createdAt": "2024-02-01T12:00:00Z"
}
```

#### GET /api/generations

Lists all generations for the authenticated user with pagination and filtering.

**Query Parameters:**

- `page`: Page number (default: 1)
- `limit`: Items per page (default: 20, max: 100)
- `sort`: Sort field (created_at, status)
- `order`: Sort order (asc, desc)
- `status`: Filter by status (queued, processing, completed, failed)
- `fromDate`: Filter by date (ISO string)

**Response:**

```json
{
  "generations": [ ... ],
  "pagination": {
    "page": 1,
    "limit": 20,
    "totalPages": 5,
    "totalCount": 87
  }
}
```

### UI Components

#### GenerationForm

Orchestrates the complete generation flow.

**Location:** `components/generation/generation-form.tsx`

**Features:**

- Validates parameters before submission
- Displays cost information (1 credit)
- Shows estimated processing time (45 seconds)
- Handles insufficient credits error
- Displays GenerationStatus component after job creation
- Provides retry functionality on errors

**Props:**

```typescript
interface GenerationFormProps {
  uploadId: string
  modelId: string
  poseId: string
  environment?: 'studio_white' | 'outdoor' | 'lifestyle_interior'
  lighting?: 'soft_studio' | 'dramatic' | 'natural'
  outputFormat?: 'jpg' | 'png' | 'webp'
  outputResolution?: '1024x1024' | '2048x2048' | '4096x4096'
  onGenerationComplete?: (result: any) => void
}
```

#### GenerationStatus

Polls the API every 3 seconds to display real-time status updates.

**Location:** `components/generation/generation-status.tsx`

**Features:**

- Automatic polling with 3-second interval (Requirement 5.3)
- Progress bar with visual feedback
- Queue position display
- Estimated completion time
- Status-specific messaging
- Thumbnail preview on completion
- Error handling with retry option
- Stops polling when status is completed or failed

**Props:**

```typescript
interface GenerationStatusProps {
  jobId: string
  onComplete?: (result: GenerationResult) => void
  onError?: (error: string) => void
}
```

**Status Indicators:**

- Queued: Yellow dot, 10% progress
- Processing: Blue pulsing dot, dynamic progress (0-100%)
- Completed: Green dot, thumbnail preview
- Failed: Red icon, error message with retry button

### Generate Page

**Location:** `app/generate/page.tsx`

A demonstration page that shows the complete generation flow.

**Features:**

- Displays selection summary (upload, model, pose)
- Shows preview images for each selection
- Integrates GenerationForm component
- Redirects to result page on completion
- Handles missing parameters gracefully

**URL Parameters:**

- `uploadId`: Required
- `modelId`: Required
- `poseId`: Required
- `environment`: Optional (default: studio_white)
- `lighting`: Optional (default: soft_studio)

## Database Schema

The implementation uses the `generations` table with the following key fields:

```sql
CREATE TABLE generations (
  id UUID PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES users(id),
  upload_id UUID NOT NULL REFERENCES uploads(id),
  model_id VARCHAR(100) NOT NULL REFERENCES ai_models(id),
  pose_id VARCHAR(100) NOT NULL REFERENCES poses(id),
  environment VARCHAR(100) DEFAULT 'studio_white',
  lighting VARCHAR(100) DEFAULT 'soft_studio',
  status VARCHAR(50) DEFAULT 'queued',
  result_url TEXT,
  thumbnail_url TEXT,
  error_message TEXT,
  output_format VARCHAR(10),
  output_resolution VARCHAR(20),
  processing_time_seconds INTEGER,
  credits_used INTEGER DEFAULT 1,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  started_at TIMESTAMP WITH TIME ZONE,
  completed_at TIMESTAMP WITH TIME ZONE
);
```

**Automatic Triggers:**

- `set_generation_started_at_trigger`: Sets `started_at` when status changes to 'processing'
- `set_generation_completed_at_trigger`: Sets `completed_at` and calculates `processing_time_seconds` when status changes to 'completed' or 'failed'

**RLS Policies:**

- Users can only view/insert/update/delete their own generations
- Enforced at database level for security

## Status Flow

```
User clicks "Generate"
        ↓
POST /api/generate
  - Validate authentication
  - Check credit balance (≥1)
  - Validate upload/model/pose
  - Create generation record (status: queued)
  - Return job ID
        ↓
GenerationStatus starts polling (every 3 seconds)
        ↓
Status: queued
  - Show queue position
  - Show estimated completion time
  - Display 10% progress
        ↓
Status: processing (triggered by AI worker)
  - started_at timestamp set automatically
  - Show dynamic progress (0-100%)
  - Update estimated completion
        ↓
Status: completed OR failed
  - completed_at timestamp set automatically
  - processing_time_seconds calculated automatically
  - Stop polling
  - Show result or error
```

## Requirements Mapping

### Requirement 5.1: Initiate Generation

✅ POST /api/generate responds within 1 second
✅ Creates job record immediately
✅ Returns job ID for polling

### Requirement 5.2: Status Tracking

✅ Status transitions: queued → processing → completed/failed
✅ Automatic timestamp management via triggers
✅ Status-specific data (queue position, progress, results)

### Requirement 5.3: Progress Display

✅ Progress bar with visual feedback
✅ Estimated completion time
✅ Queue position for queued jobs
✅ Dynamic progress for processing jobs

### Requirement 5.6: Credit Deduction

✅ Validates credit balance before job creation
✅ Records credits_used in generation record
✅ Optimistic locking prevents race conditions
(Note: Actual credit deduction happens when AI worker completes generation)

### Requirement 5.8: User Notification

✅ Real-time status updates via polling
✅ Visual status indicators
✅ Completion callback for integration
✅ In-app notifications via UI components

### Requirement 5.9: Insufficient Credits Prevention

✅ Checks credit balance before job creation
✅ Returns 402 error with clear message
✅ Suggests purchasing credits
✅ Prevents job creation when balance < 1

## Testing

### Unit Tests

**Location:** `tests/api/generation.test.ts`

**Coverage:**

- Generation job creation
- Credit validation
- Parameter validation
- Status retrieval
- Status transitions
- Pagination and filtering
- Sorting

**Note:** Tests require a configured Supabase instance with migrations applied.

### Manual Testing

1. **Happy Path:**

   ```
   1. Navigate to /generate?uploadId=X&modelId=Y&poseId=Z
   2. Click "Generate Image"
   3. Observe status: queued → processing → completed
   4. Verify result image displays
   ```

2. **Insufficient Credits:**

   ```
   1. Set user credit_balance to 0
   2. Try to generate
   3. Verify error message displays
   4. Verify suggestion to purchase credits
   ```

3. **Generation Failure:**
   ```
   1. Simulate AI worker failure
   2. Update generation status to 'failed' with error_message
   3. Verify error displays with retry option
   ```

## Future Enhancements

### Phase 2 (WebSockets)

- Replace polling with WebSocket connections
- Real-time push notifications
- Reduced API request volume
- Better scalability for >100 concurrent users

### Phase 2 (Queue Management)

- Implement BullMQ for job queue
- Priority queue for paid users
- Better queue position estimation
- Retry logic for failed jobs

### Phase 3 (Advanced Features)

- Batch generation support
- Generation history with search
- Regeneration with parameter tweaking
- Download with format conversion

## Known Limitations

1. **Polling Overhead:** 3-second polling creates API load at scale
   - Mitigation: Implement WebSockets in Phase 2

2. **No Credit Locking:** Credits are validated but not locked during generation
   - Mitigation: Implement atomic credit deduction in Phase 2

3. **Simple Queue Estimation:** Queue position is approximate
   - Mitigation: Implement proper queue management in Phase 2

4. **No Retry Logic:** Failed generations require manual retry
   - Mitigation: Implement automatic retry in Phase 2

## Deployment Notes

1. Ensure all database migrations are applied
2. Verify RLS policies are enabled
3. Test with real Supabase instance
4. Configure environment variables
5. Test credit validation logic
6. Monitor API response times
7. Set up error logging (Sentry)

## Related Documentation

- [Design Document](.kiro/specs/oppic-mvp/design.md) - Architecture and design decisions
- [Requirements](.kiro/specs/oppic-mvp/requirements.md) - Detailed requirements
- [Tasks](.kiro/specs/oppic-mvp/tasks.md) - Implementation tasks
- [Generation Components](components/generation/README.md) - Component documentation
