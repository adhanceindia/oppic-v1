# Generation Components

This directory contains React components for the AI image generation pipeline and download functionality.

## Components

### GenerationForm

Orchestrates the complete generation flow from initiation to completion.

**Features:**

- Validates user credits before generation
- Creates generation job via API
- Displays GenerationStatus component during processing
- Handles errors with retry functionality
- Shows cost information (1 credit per generation)

**Props:**

- `uploadId`: ID of the uploaded product image
- `modelId`: ID of the selected AI model
- `poseId`: ID of the selected pose
- `environment`: Background setting (studio_white, outdoor, lifestyle_interior)
- `lighting`: Lighting style (soft_studio, dramatic, natural)
- `outputFormat`: Image format (jpg, png, webp)
- `outputResolution`: Output resolution (1024x1024, 2048x2048, 4096x4096)
- `onGenerationComplete`: Callback when generation completes

**Usage:**

```tsx
import { GenerationForm } from '@/components/generation'

;<GenerationForm
  uploadId="uuid-here"
  modelId="mdl_asian_female_athletic"
  poseId="pose_standing_front"
  environment="studio_white"
  lighting="soft_studio"
  onGenerationComplete={(result) => {
    console.log('Generation complete:', result)
  }}
/>
```

### GenerationStatus

Polls the generation API every 3 seconds to display real-time status updates. Automatically displays GenerationResult component when completed.

**Features:**

- Automatic polling with 3-second interval
- Progress bar with estimated completion time
- Queue position display
- Status transitions: queued → processing → completed/failed
- Shows GenerationResult component on completion
- Error handling with retry option

**Props:**

- `jobId`: ID of the generation job
- `onComplete`: Callback when generation completes successfully
- `onError`: Callback when generation fails
- `showResult`: Whether to show GenerationResult component on completion (default: true)

**Usage:**

```tsx
import { GenerationStatus } from '@/components/generation'

;<GenerationStatus
  jobId="uuid-here"
  onComplete={(result) => {
    console.log('Result:', result)
  }}
  onError={(error) => {
    console.error('Error:', error)
  }}
  showResult={true}
/>
```

### GenerationResult

Displays completed generation with download options.

**Features:**

- Full-quality image display
- Quick download with default settings (JPG, 1024x1024)
- Advanced options for format selection (JPG, PNG, WebP)
- Advanced options for resolution selection (1024x1024, 2048x2048, 4096x4096)
- Filename generation based on product name
- Optional regenerate button
- Download progress indication

**Props:**

- `generationId`: ID of the generation
- `resultUrl`: URL of the generated image
- `thumbnailUrl`: URL of the thumbnail (optional)
- `productName`: Name of the product (optional)
- `modelId`: ID of the AI model used (optional)
- `processingTimeSeconds`: Processing time in seconds (optional)
- `onRegenerate`: Callback for regenerate action (optional)

**Usage:**

```tsx
import { GenerationResult } from '@/components/generation'

;<GenerationResult
  generationId="uuid-here"
  resultUrl="https://..."
  thumbnailUrl="https://..."
  productName="Blue Summer Dress"
  modelId="asian-female-athletic"
  processingTimeSeconds={42}
  onRegenerate={() => handleRegenerate()}
/>
```

### BatchDownload

Handles batch downloading of multiple generations.

**Features:**

- Downloads multiple generations at once
- Progress tracking
- Success/failure summary
- Individual file downloads (browser limitation)
- Automatic delay between downloads to prevent blocking

**Props:**

- `generationIds`: Array of generation IDs to download
- `onComplete`: Callback when batch download completes

**Usage:**

```tsx
import { BatchDownload } from '@/components/generation'

;<BatchDownload
  generationIds={['uuid1', 'uuid2', 'uuid3']}
  onComplete={() => console.log('Batch download complete')}
/>
```

## API Integration

These components integrate with the following API endpoints:

- `POST /api/generate` - Create generation job
- `GET /api/generations/:id` - Poll generation status
- `GET /api/generations/:id/download` - Get signed download URL
- `POST /api/generations/batch-download` - Get multiple signed URLs

## Download Flow

1. User clicks download button on GenerationResult
2. Component calls `/api/generations/:id/download?format=jpg&resolution=1024x1024`
3. API generates signed URL with 1-hour expiration
4. Component triggers browser download with filename based on product name
5. Signed URL expires after 1 hour

## Requirements Mapping

### Generation

- **Requirement 5.1**: Initiate generation within 1 second
- **Requirement 5.2**: Display real-time status updates (queued, processing, completed)
- **Requirement 5.3**: Display progress bar with estimated time
- **Requirement 5.8**: Notify user when generation completes

### Download

- **Requirement 6.1**: Initiate download within 2 seconds
- **Requirement 6.2**: Support JPG, PNG, WebP formats
- **Requirement 6.3**: Support 1024x1024, 2048x2048, 4096x4096 resolutions
- **Requirement 6.4**: Filename contains product name
- **Requirement 6.5**: Batch download support
- **Requirement 6.6**: Signed URLs expire after 1 hour

## Status Flow

```
User clicks "Generate"
        ↓
POST /api/generate (validates credits, creates job)
        ↓
GenerationStatus starts polling
        ↓
Status: queued (shows queue position)
        ↓
Status: processing (shows progress bar)
        ↓
Status: completed → GenerationResult component
        ↓
User clicks "Download"
        ↓
GET /api/generations/:id/download
        ↓
Browser downloads file
```

## Error Handling

All components handle various error scenarios:

- **Insufficient credits**: Shows error message with suggestion to purchase credits
- **Invalid parameters**: Shows validation error
- **Generation failure**: Shows error message with retry option
- **Network errors**: Shows error with retry option
- **Download errors**: Shows error with retry option
- **Invalid format/resolution**: Shows validation error

## Styling

Components use Tailwind CSS and shadcn/ui components for consistent styling:

- Card component for containers
- Button component for actions
- Color-coded status indicators (yellow=queued, blue=processing, green=completed, red=failed)
- Smooth animations for progress bars and loading states
- Responsive design for mobile and desktop
