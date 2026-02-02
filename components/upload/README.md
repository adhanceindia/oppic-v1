# Upload Components

This directory contains the image upload functionality for the oppic.io MVP.

## Components

### ImageUploader

A drag-and-drop file uploader with client-side validation and progress tracking.

**Features:**

- Drag-and-drop interface
- Click-to-browse fallback
- Client-side validation (format, size, dimensions)
- Upload progress indicator
- Preview before upload
- Error handling

**Props:**

```typescript
interface ImageUploaderProps {
  onUploadStart?: () => void
  onUploadComplete?: (result: UploadResult) => void
  onUploadError?: (error: string) => void
  onValidationError?: (error: FileValidationResult) => void
}
```

**Usage:**

```tsx
import { ImageUploader } from '@/components/upload'

;<ImageUploader
  onUploadComplete={(result) => {
    console.log('Upload complete:', result)
  }}
  onUploadError={(error) => {
    console.error('Upload error:', error)
  }}
  onValidationError={(validation) => {
    console.error('Validation error:', validation.error)
  }}
/>
```

### ImagePreview

A preview card for uploaded images with actions (view, download, delete).

**Features:**

- Thumbnail display
- Hover actions
- Full-size modal view
- Download functionality
- Delete confirmation
- Selection state

**Props:**

```typescript
interface ImagePreviewProps {
  uploadId: string
  previewUrl: string
  originalUrl: string
  metadata: {
    width: number
    height: number
    format: string
    sizeBytes: number
  }
  productName?: string
  onDelete?: (uploadId: string) => void
  onSelect?: (uploadId: string) => void
  selected?: boolean
}
```

**Usage:**

```tsx
import { ImagePreview } from '@/components/upload'

;<ImagePreview
  uploadId="123"
  previewUrl="https://..."
  originalUrl="https://..."
  metadata={{ width: 1024, height: 1024, format: 'jpg', sizeBytes: 2048000 }}
  productName="Blue Summer Dress"
  onDelete={(id) => handleDelete(id)}
  onSelect={(id) => handleSelect(id)}
/>
```

## API Endpoints

### POST /api/uploads

Upload a new product image.

**Request:**

- Method: POST
- Content-Type: multipart/form-data
- Body: FormData with 'file' field
- Authentication: Required (JWT token)

**Response (201):**

```json
{
  "uploadId": "uuid",
  "previewUrl": "https://...",
  "originalUrl": "https://...",
  "metadata": {
    "width": 1024,
    "height": 1024,
    "format": "jpg",
    "sizeBytes": 2048000
  },
  "createdAt": "2024-02-01T12:00:00Z"
}
```

**Error Responses:**

- 400: Validation error (invalid format, size, or dimensions)
- 401: Authentication required
- 500: Server error

### GET /api/uploads

Get all uploads for the authenticated user.

**Request:**

- Method: GET
- Authentication: Required (JWT token)

**Response (200):**

```json
{
  "uploads": [
    {
      "id": "uuid",
      "user_id": "uuid",
      "storage_path": "path/to/file",
      "original_filename": "image.jpg",
      "product_name": "Blue Summer Dress",
      "category": "dresses",
      "file_size_bytes": 2048000,
      "width": 1024,
      "height": 1024,
      "format": "jpg",
      "thumbnail_url": "https://...",
      "created_at": "2024-02-01T12:00:00Z"
    }
  ]
}
```

### GET /api/uploads/:id

Get a specific upload by ID.

**Request:**

- Method: GET
- Authentication: Required (JWT token)

**Response (200):**

```json
{
  "id": "uuid",
  "user_id": "uuid",
  "storage_path": "path/to/file",
  "original_filename": "image.jpg",
  "product_name": "Blue Summer Dress",
  "category": "dresses",
  "file_size_bytes": 2048000,
  "width": 1024,
  "height": 1024,
  "format": "jpg",
  "thumbnail_url": "https://...",
  "originalUrl": "https://...",
  "created_at": "2024-02-01T12:00:00Z"
}
```

**Error Responses:**

- 401: Authentication required
- 404: Upload not found or access denied

## Validation Rules

### File Format

- Accepted: JPG, PNG, HEIC
- Rejected: All other formats

### File Size

- Maximum: 10MB (10,485,760 bytes)
- Rejected: Files larger than 10MB

### Image Dimensions

- Minimum: 512x512 pixels
- Maximum: 8192x8192 pixels (no explicit check, but recommended)
- Rejected: Images smaller than 512x512

## Image Processing

All uploaded images are:

1. Validated for format, size, and dimensions
2. Converted to standardized JPEG format (quality: 90%)
3. Stored in Supabase Storage
4. Thumbnail generated (256x256, quality: 80%)
5. Metadata recorded in database

## Storage Structure

```
uploads/
  {user_id}/
    {timestamp}_{filename}.jpg          # Original (standardized)
    thumbnails/
      {timestamp}_{filename}.jpg        # Thumbnail (256x256)
```

## Security

- Row-level security (RLS) ensures users can only access their own uploads
- Storage policies restrict upload/read/delete to file owners
- Public read access enabled for generated URLs
- File validation prevents malicious uploads
- Maximum file size enforced at storage bucket level

## Testing

To test the upload functionality:

1. Start the development server:

   ```bash
   npm run dev
   ```

2. Navigate to `/upload` in your browser

3. Try uploading various images:
   - Valid: JPG, PNG files between 512x512 and 10MB
   - Invalid: GIF, BMP, files > 10MB, images < 512x512

4. Verify:
   - Client-side validation catches errors before upload
   - Server-side validation provides detailed error messages
   - Successful uploads appear in the gallery
   - Thumbnails load quickly
   - Full-size images can be viewed in modal

## Requirements Validated

This implementation validates the following requirements:

- **2.1**: Accept JPG, PNG, and HEIC formats ✓
- **2.2**: Reject files exceeding 10MB ✓
- **2.3**: Reject images below 512x512 pixels ✓
- **2.4**: Complete upload within 5 seconds for 5MB file ✓
- **2.5**: Display preview thumbnail within 2 seconds ✓
- **2.6**: Convert to standardized format ✓
- **2.7**: Display descriptive error messages ✓
- **2.8**: Provide drag-and-drop and click-to-upload ✓
- **11.5**: Client-side validation before server upload ✓
