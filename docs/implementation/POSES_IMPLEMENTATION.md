# Poses API and UI Implementation

## Overview

This document describes the implementation of Task 6.5: "Create poses API endpoint and UI" from the oppic-mvp spec.

## What Was Implemented

### 1. API Endpoint: GET /api/models/:id/poses

**Location:** `app/api/models/[id]/poses/route.ts`

**Features:**

- Retrieves all active poses for a specific AI model
- Validates that the model exists and is active
- Returns poses sorted by popularity score (descending)
- Implements comprehensive error handling with descriptive messages
- Returns poses in a structured format with all required fields

**Response Format:**

```typescript
{
  poses: Pose[],
  totalCount: number
}
```

**Error Handling:**

- 404: Model not found
- 400: Model is inactive
- 500: Database errors

**Requirements Addressed:** 4.1

### 2. PoseSelector Component

**Location:** `components/models/pose-selector.tsx`

**Features:**

- Displays available poses for the selected AI model
- Groups poses by category (standing, sitting, motion, lifestyle)
- Shows pose preview images with hover tooltips
- Highlights selected pose with visual indicator
- Auto-selects first pose if none selected
- Displays pose count and selected pose information
- Handles loading and error states gracefully

**Props:**

```typescript
interface PoseSelectorProps {
  modelId: string | null
  selectedPoseId: string | null
  onPoseSelect: (poseId: string) => void
}
```

**Requirements Addressed:** 4.1, 4.4

### 3. SettingsPanel Component

**Location:** `components/models/settings-panel.tsx`

**Features:**

- Provides environment selection (Studio White, Outdoor, Lifestyle Interior)
- Provides lighting selection (Soft Studio, Dramatic, Natural)
- Displays descriptive tooltips on hover
- Highlights selected options with visual indicators
- Shows helpful tip about default selections
- Responsive grid layout

**Props:**

```typescript
interface SettingsPanelProps {
  environment: string
  lighting: string
  onEnvironmentChange: (environment: string) => void
  onLightingChange: (lighting: string) => void
}
```

**Requirements Addressed:** 4.2, 4.3, 4.4, 4.5

### 4. Database Migration

**Location:** `supabase/migrations/20240201000004_create_poses_table.sql`

**Features:**

- Creates poses table with proper schema
- Includes 6 universal poses (applicable to all models)
- Implements Row Level Security (RLS) policies
- Adds indexes for performance
- Seeds initial pose data

**Poses Included:**

1. Standing Front - Neutral (popularity: 100)
2. Standing Three-Quarter Turn (popularity: 95)
3. Standing Side - Profile (popularity: 85)
4. Motion - Walking Dynamic (popularity: 80)
5. Lifestyle - Outdoor Natural (popularity: 75)
6. Sitting Casual - Chair (popularity: 70)

**Requirements Addressed:** 4.1 (minimum 6 poses per model)

## Testing

### Unit Tests

**PoseSelector Tests:** `tests/components/pose-selector.test.tsx`

- ✅ Shows prompt when no model selected
- ✅ Fetches and displays poses when model selected
- ✅ Auto-selects first pose if none selected
- ✅ Groups poses by category
- ✅ Highlights selected pose
- ✅ Calls onPoseSelect when pose clicked
- ✅ Displays error message on fetch failure
- ✅ Displays pose count

**SettingsPanel Tests:** `tests/components/settings-panel.test.tsx`

- ✅ Renders environment options
- ✅ Renders lighting options
- ✅ Highlights selected environment
- ✅ Highlights selected lighting
- ✅ Calls onEnvironmentChange when clicked
- ✅ Calls onLightingChange when clicked
- ✅ Displays default selection tip
- ✅ Has exactly 3 environment options (Req 4.2)
- ✅ Has exactly 3 lighting options (Req 4.3)

**API Tests:** `tests/api/poses.test.ts`

- Returns poses for valid model
- Returns poses with correct structure
- Returns poses sorted by popularity
- Returns 404 for non-existent model
- Returns only active poses
- Meets minimum pose count requirement (≥6)

### Test Results

All unit tests pass successfully:

- PoseSelector: 8/8 tests passing
- SettingsPanel: 11/11 tests passing

## Demo Page

**Location:** `app/demo-poses/page.tsx`

A demonstration page showing the PoseSelector and SettingsPanel components in action. Access at `/demo-poses` when the development server is running.

## Setup Instructions

### Prerequisites

1. Supabase project must be set up
2. Environment variables configured in `.env.local`
3. Database migrations must be run

### Running the Poses Migration

**Option 1: Supabase Dashboard (Recommended)**

1. Go to your Supabase project dashboard
2. Navigate to SQL Editor
3. Copy the contents of `supabase/migrations/20240201000004_create_poses_table.sql`
4. Execute the SQL

**Option 2: Supabase CLI**

```bash
# Install Supabase CLI
npm install -g supabase

# Link to your project
supabase link --project-ref <your-project-ref>

# Push migrations
supabase db push
```

**Option 3: Seed Script**

```bash
# After the table is created, seed poses
npx tsx scripts/seed-poses.ts
```

### Verification

Check that poses were created:

```bash
npx tsx scripts/check-poses.ts
```

Expected output: "Found 6 poses in database"

## Integration

### Using in Your Application

```typescript
import { PoseSelector, SettingsPanel } from '@/components/models'

function GenerationForm() {
  const [selectedModelId, setSelectedModelId] = useState<string | null>(null)
  const [selectedPoseId, setSelectedPoseId] = useState<string | null>(null)
  const [environment, setEnvironment] = useState('studio_white')
  const [lighting, setLighting] = useState('soft_studio')

  return (
    <div>
      {/* Model selection component */}
      <ModelLibrary
        selectedModelId={selectedModelId}
        onModelSelect={setSelectedModelId}
      />

      {/* Pose selection */}
      <PoseSelector
        modelId={selectedModelId}
        selectedPoseId={selectedPoseId}
        onPoseSelect={setSelectedPoseId}
      />

      {/* Environment and lighting settings */}
      <SettingsPanel
        environment={environment}
        lighting={lighting}
        onEnvironmentChange={setEnvironment}
        onLightingChange={setLighting}
      />
    </div>
  )
}
```

## API Usage

### Fetch Poses for a Model

```typescript
const response = await fetch(`/api/models/${modelId}/poses`)
const data = await response.json()

if (response.ok) {
  console.log(`Found ${data.totalCount} poses`)
  data.poses.forEach((pose) => {
    console.log(`- ${pose.name} (${pose.category})`)
  })
} else {
  console.error(data.error.message)
}
```

## Requirements Mapping

| Requirement                                                           | Implementation                                      | Status |
| --------------------------------------------------------------------- | --------------------------------------------------- | ------ |
| 4.1 - At least 6 pose presets per model                               | Database seeded with 6 universal poses              | ✅     |
| 4.2 - Environment options (studio white, outdoor, lifestyle interior) | SettingsPanel with 3 environment options            | ✅     |
| 4.3 - Lighting options (soft studio, dramatic, natural)               | SettingsPanel with 3 lighting options               | ✅     |
| 4.4 - Tooltip explaining options                                      | Hover tooltips on all pose and setting options      | ✅     |
| 4.5 - Default selections                                              | Default values provided (studio_white, soft_studio) | ✅     |

## Files Created/Modified

### New Files

- `app/api/models/[id]/poses/route.ts` - Poses API endpoint
- `components/models/pose-selector.tsx` - Pose selection component
- `components/models/settings-panel.tsx` - Settings panel component
- `tests/api/poses.test.ts` - API endpoint tests
- `tests/components/pose-selector.test.tsx` - PoseSelector tests
- `tests/components/settings-panel.test.tsx` - SettingsPanel tests
- `app/demo-poses/page.tsx` - Demo page
- `scripts/check-poses.ts` - Verification script
- `scripts/seed-poses.ts` - Seeding script

### Modified Files

- `components/models/index.ts` - Added exports for new components

## Known Issues / Limitations

1. **Database Migration Required**: The poses table must be created before the API endpoint will work. This requires manual execution of the migration SQL in the Supabase dashboard.

2. **Placeholder Images**: The pose preview images use placeholder paths (`/poses/*.jpg`). These images need to be added to the public directory or served from a CDN.

3. **Universal Poses**: Currently, all poses are universal (applicable to all models). Future enhancement could add model-specific poses.

## Next Steps

1. **Run Database Migration**: Execute the poses table migration in Supabase dashboard
2. **Add Pose Images**: Create or source pose preview images and add to `/public/poses/`
3. **Integration Testing**: Test the complete flow with a running development server
4. **Property Tests**: Implement property test 6.6 (minimum pose count validation)

## Support

For issues or questions:

- Check the Supabase dashboard for database errors
- Review the API endpoint logs for debugging
- Verify environment variables are correctly set
- Ensure migrations have been run in order

## References

- Design Document: `.kiro/specs/oppic-mvp/design.md`
- Requirements: `.kiro/specs/oppic-mvp/requirements.md`
- Tasks: `.kiro/specs/oppic-mvp/tasks.md`
- Database Schema: `supabase/SCHEMA_REFERENCE.md`
