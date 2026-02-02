# Worker Quick Start Guide

## Overview

This guide will help you get the AI generation worker running quickly for development and testing.

## Prerequisites

- Python 3.10 or higher
- pip package manager
- (Optional) NVIDIA GPU with CUDA 11.8+ for production

## Quick Start (Mock Mode)

For development without GPU, you can run the worker in mock mode:

### 1. Install Dependencies

```bash
cd worker
pip install -r requirements.txt
```

Note: Some dependencies (torch, diffusers) are large. Installation may take several minutes.

### 2. Configure Environment

```bash
cp .env.example .env
```

Edit `.env` and set your Supabase credentials:

```bash
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_SERVICE_KEY=your-service-key-here
MOCK_MODE=true
```

### 3. Run Worker

```bash
python main.py
```

You should see:

```
============================================================
Oppic AI Generation Worker
============================================================
INFO - Worker initialized
INFO - Mock mode: True
INFO - Worker started
```

### 4. Test Health Endpoint

In another terminal:

```bash
curl http://localhost:8000/health
```

Expected response:

```json
{
  "status": "healthy",
  "mock_mode": true,
  "gpu_available": false,
  "gpu_memory_gb": 0,
  "config": {
    "poll_interval": 5,
    "batch_size": 1,
    "max_retries": 3
  }
}
```

### 5. Run Component Tests

```bash
python test_worker.py
```

Expected output:

```
============================================================
Worker Component Tests
============================================================
Testing configuration...
✓ Configuration test passed

Testing preprocessing...
✓ Preprocessing test passed

Testing prompt builder...
✓ Prompt builder test passed

Testing generation...
✓ Generation test passed

Testing color calibration...
✓ Color calibration test passed (ΔE: X.XX)

Testing post-processing...
✓ Post-processing test passed

============================================================
All tests passed! ✓
============================================================
```

## How It Works

### Mock Mode Behavior

In mock mode, the worker:

1. Polls database for queued jobs (every 5 seconds)
2. Simulates image generation (2 second delay)
3. Creates mock result URLs
4. Updates database with completion status
5. Deducts credits from user account

This allows you to:

- Test the complete workflow without GPU
- Develop and debug the Next.js frontend
- Verify database operations
- Test credit deduction logic

### Real Mode (Production)

In production with GPU:

1. Worker loads SDXL base model on startup
2. For each job:
   - Downloads product image from storage
   - Preprocesses image (background removal, color extraction)
   - Loads LoRA adapter for selected model
   - Constructs prompt from parameters
   - Generates image with SDXL
   - Post-processes (color calibration, resizing)
   - Uploads result to storage
   - Updates database
   - Deducts credits

## Testing with Database

To test with real generation jobs:

### 1. Create a test generation job in database:

```sql
INSERT INTO generations (
  id,
  user_id,
  upload_id,
  model_id,
  pose_id,
  environment,
  lighting,
  status,
  output_format,
  output_resolution
) VALUES (
  gen_uuid(),
  'your-user-id',
  'your-upload-id',
  'mdl_asian_female_athletic',
  'pose_standing_front',
  'studio_white',
  'soft_studio',
  'queued',
  'jpg',
  '1024x1024'
);
```

### 2. Watch worker logs:

The worker will pick up the job and process it:

```
INFO - Found 1 queued jobs
INFO - Processing 1 jobs
INFO - Processing job <job-id>
INFO - Mock mode: Simulating generation for job <job-id>
INFO - Completed job <job-id> in 2s
INFO - Deducted 1 credits from user <user-id>
```

### 3. Check database:

The job status should be updated to "completed":

```sql
SELECT id, status, result_url, processing_time_seconds
FROM generations
WHERE id = '<job-id>';
```

## Troubleshooting

### Import Errors

If you get import errors:

```bash
# Make sure you're in the worker directory
cd worker

# Reinstall dependencies
pip install -r requirements.txt
```

### Configuration Errors

If you get "SUPABASE_URL is required":

```bash
# Check .env file exists
ls -la .env

# Verify contents
cat .env

# Make sure MOCK_MODE=true for development
```

### Port Already in Use

If port 8000 is already in use:

```bash
# Find process using port 8000
lsof -i :8000

# Kill the process
kill -9 <PID>

# Or change port in api.py
```

## Next Steps

1. **Frontend Integration**: Test with Next.js frontend generation flow
2. **GPU Setup**: Follow `AI_WORKER_SETUP.md` for production deployment
3. **LoRA Training**: Train LoRA adapters for 8 AI models
4. **Monitoring**: Set up logging and monitoring for production

## Additional Resources

- `AI_WORKER_SETUP.md` - Complete production setup guide
- `AI_WORKER_IMPLEMENTATION.md` - Implementation details
- `README.md` - Worker architecture overview
- `../AI_WORKER_SETUP.md` - GPU infrastructure setup

## Support

For issues or questions:

1. Check logs for error messages
2. Verify environment configuration
3. Test individual components with `test_worker.py`
4. Review implementation documentation
