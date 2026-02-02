# Generation History API

## Endpoint

`GET /api/generations`

Retrieves all generations for the authenticated user with support for pagination, sorting, filtering, and search.

## Authentication

Requires a valid JWT token in the Authorization header:

```
Authorization: Bearer <token>
```

## Query Parameters

### Pagination

- `page` (optional, default: 1): Page number (must be >= 1)
- `limit` (optional, default: 20): Items per page (must be between 1 and 100)

### Sorting

- `sort` (optional, default: 'date'): Sort field
  - `date`: Sort by creation date (created_at)
  - `product`: Sort by product name
  - `model`: Sort by model ID
  - `status`: Sort by generation status
- `order` (optional, default: 'desc'): Sort order
  - `asc`: Ascending order
  - `desc`: Descending order

### Filtering

- `status` (optional): Filter by generation status
  - Valid values: `queued`, `processing`, `completed`, `failed`
- `fromDate` (optional): Filter by date range start (ISO 8601 format)
- `toDate` (optional): Filter by date range end (ISO 8601 format)
- `category` (optional): Filter by product category
- `model` (optional): Filter by model ID

### Search

- `search` (optional): Search by product name or generation ID
  - Searches product names (case-insensitive, partial match)
  - If the search term is a valid UUID, also searches by generation ID

## Response Format

### Success Response (200 OK)

```json
{
  "generations": [
    {
      "id": "uuid",
      "user_id": "uuid",
      "upload_id": "uuid",
      "model_id": "string",
      "pose_id": "string",
      "environment": "studio_white",
      "lighting": "soft_studio",
      "status": "completed",
      "result_url": "https://...",
      "thumbnail_url": "https://...",
      "error_message": null,
      "output_format": "jpg",
      "output_resolution": "1024x1024",
      "processing_time_seconds": 45,
      "credits_used": 1,
      "batch_id": null,
      "parent_generation_id": null,
      "has_free_regeneration_remaining": true,
      "created_at": "2024-01-01T10:00:00Z",
      "started_at": "2024-01-01T10:00:05Z",
      "completed_at": "2024-01-01T10:00:50Z",
      "uploads": {
        "product_name": "Blue Summer Dress",
        "category": "dresses"
      }
    }
  ],
  "pagination": {
    "page": 1,
    "limit": 20,
    "totalPages": 5,
    "totalCount": 95
  }
}
```

### Error Responses

#### 401 Unauthorized

```json
{
  "error": {
    "code": "UNAUTHORIZED",
    "message": "Authentication required"
  }
}
```

#### 400 Bad Request

```json
{
  "error": {
    "code": "INVALID_PAGE",
    "message": "Page number must be greater than 0",
    "details": {
      "field": "page",
      "value": 0,
      "constraint": "Must be >= 1"
    }
  }
}
```

Other validation error codes:

- `INVALID_LIMIT`: Limit must be between 1 and 100
- `INVALID_SORT_FIELD`: Sort field must be one of: date, product, model, status
- `INVALID_SORT_ORDER`: Sort order must be one of: asc, desc
- `INVALID_STATUS_FILTER`: Status must be one of: queued, processing, completed, failed
- `INVALID_DATE_FILTER`: Date must be a valid ISO 8601 date string

#### 500 Internal Server Error

```json
{
  "error": {
    "code": "DATABASE_ERROR",
    "message": "Failed to fetch generations",
    "details": {
      "suggestion": "Please try again"
    }
  }
}
```

## Examples

### Basic Usage

Get the first page of generations (default sorting by date descending):

```bash
GET /api/generations
```

### Pagination

Get page 2 with 10 items per page:

```bash
GET /api/generations?page=2&limit=10
```

### Sorting

Sort by product name ascending:

```bash
GET /api/generations?sort=product&order=asc
```

Sort by model ID descending:

```bash
GET /api/generations?sort=model&order=desc
```

### Filtering

Filter by status:

```bash
GET /api/generations?status=completed
```

Filter by date range:

```bash
GET /api/generations?fromDate=2024-01-01T00:00:00Z&toDate=2024-01-31T23:59:59Z
```

Filter by category:

```bash
GET /api/generations?category=dresses
```

Filter by model:

```bash
GET /api/generations?model=mdl_asian_female_athletic
```

Combine multiple filters:

```bash
GET /api/generations?status=completed&category=dresses&model=mdl_asian_female_athletic
```

### Search

Search by product name:

```bash
GET /api/generations?search=blue%20dress
```

Search by generation ID:

```bash
GET /api/generations?search=550e8400-e29b-41d4-a716-446655440000
```

### Combined Operations

Sort, filter, and paginate:

```bash
GET /api/generations?sort=date&order=desc&status=completed&category=dresses&page=1&limit=20
```

Search with filtering:

```bash
GET /api/generations?search=summer&status=completed&fromDate=2024-01-01T00:00:00Z
```

## Requirements

This endpoint implements the following requirements:

- **7.1**: Display all user's generations with RLS enforcement
- **7.2**: Sorting by date, product, model, and status
- **7.3**: Filtering by date range, product category, and model
- **7.4**: Pagination with 20 items per page (configurable)
- **7.7**: Search by product name or generation ID

## Security

- Row-Level Security (RLS) policies ensure users can only access their own generations
- All queries are parameterized to prevent SQL injection
- Input validation prevents invalid query parameters
- Authentication is required for all requests

## Performance

- Indexed columns: `user_id`, `status`, `created_at`, `model_id`
- Join with uploads table is optimized with inner join
- Pagination limits result set size
- Query execution time: <150ms at P95 (per requirement 11.4)
