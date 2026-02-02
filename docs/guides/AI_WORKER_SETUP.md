# AI Generation Worker Setup Guide

## Overview

This guide covers setting up the GPU infrastructure for the oppic.io AI generation worker. The worker uses Stable Diffusion XL with LoRA adapters to generate professional fashion model photos.

## Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                    Next.js API (Job Creator)                     │
│  - Creates generation record in database                         │
│  - Validates credits and parameters                              │
│  - Returns jobId to client                                       │
└─────────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│                    Database (Job Queue)                          │
│  - Stores generation records with status: queued                 │
│  - Worker polls for queued jobs                                  │
└─────────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│                    AI Worker (GPU Instance)                      │
│  - Polls database for queued jobs                                │
│  - Processes images with SDXL + LoRA                             │
│  - Updates database with results                                 │
└─────────────────────────────────────────────────────────────────┘
```

## GPU Infrastructure Options

### Option 1: RunPod (Recommended for MVP)

**Pros:**

- Easy setup with pre-configured SDXL templates
- Pay-per-second billing
- Auto-scaling support
- Good GPU availability

**Specs:**

- GPU: NVIDIA RTX 4090 or A100
- VRAM: 24GB minimum
- Storage: 50GB SSD
- Network: 1Gbps

**Setup Steps:**

1. Create RunPod account at https://runpod.io
2. Deploy a pod with SDXL template
3. Install additional dependencies (see below)
4. Configure environment variables
5. Start the worker service

### Option 2: Vast.ai (Budget Option)

**Pros:**

- Lower cost
- Flexible GPU selection
- Good for testing

**Cons:**

- Less reliable availability
- More manual setup required

**Specs:**

- GPU: NVIDIA RTX 3090 or better
- VRAM: 24GB minimum
- Storage: 50GB SSD

## Software Requirements

### Base Dependencies

```bash
# Python 3.10+
python --version

# CUDA 11.8+ (for GPU support)
nvcc --version

# pip
pip --version
```

### Python Packages

```bash
# Core ML libraries
pip install torch==2.1.0 torchvision==0.16.0 --index-url https://download.pytorch.org/whl/cu118
pip install diffusers==0.25.0
pip install transformers==4.36.0
pip install accelerate==0.25.0
pip install safetensors==0.4.1

# Image processing
pip install Pillow==10.1.0
pip install opencv-python==4.8.1.78
pip install rembg==2.0.50  # Background removal

# Color science
pip install colormath==3.0.0
pip install scikit-image==0.22.0

# API server
pip install fastapi==0.108.0
pip install uvicorn==0.25.0
pip install python-multipart==0.0.6

# Supabase client
pip install supabase==2.3.0
pip install python-dotenv==1.0.0

# Utilities
pip install requests==2.31.0
pip install aiohttp==3.9.1
```

## LoRA Model Setup

### Model Storage Structure

```
/models/
├── sdxl-base/
│   ├── sd_xl_base_1.0.safetensors
│   └── sd_xl_vae.safetensors
├── lora-adapters/
│   ├── mdl_asian_female_athletic.safetensors
│   ├── mdl_black_female_curvy.safetensors
│   ├── mdl_white_male_athletic.safetensors
│   ├── mdl_latinx_female_slim.safetensors
│   ├── mdl_middle_eastern_male_average.safetensors
│   ├── mdl_white_female_plus.safetensors
│   ├── mdl_asian_male_slim.safetensors
│   └── mdl_black_male_athletic.safetensors
└── poses/
    ├── pose_standing_front.json
    ├── pose_standing_side.json
    ├── pose_sitting_front.json
    ├── pose_sitting_side.json
    ├── pose_walking.json
    └── pose_casual_lean.json
```

### Downloading Base Models

```bash
# Install huggingface-cli
pip install huggingface-hub

# Login to Hugging Face (requires account)
huggingface-cli login

# Download SDXL base model
huggingface-cli download stabilityai/stable-diffusion-xl-base-1.0 \
  --local-dir /models/sdxl-base \
  --include "*.safetensors" "*.json"
```

### Training LoRA Adapters

LoRA adapters need to be trained on curated fashion photography datasets. Each model requires:

- 500-1000 high-quality fashion photos
- Consistent model appearance across poses
- Diverse clothing styles and colors
- Professional lighting and composition

**Training Script** (using kohya_ss):

```bash
# Install kohya_ss
git clone https://github.com/kohya-ss/sd-scripts
cd sd-scripts
pip install -r requirements.txt

# Train LoRA adapter
python train_network.py \
  --pretrained_model_name_or_path=/models/sdxl-base/sd_xl_base_1.0.safetensors \
  --train_data_dir=/datasets/asian_female_athletic \
  --output_dir=/models/lora-adapters \
  --output_name=mdl_asian_female_athletic \
  --network_module=networks.lora \
  --network_dim=32 \
  --network_alpha=16 \
  --learning_rate=1e-4 \
  --max_train_steps=5000 \
  --save_every_n_steps=500
```

## Environment Configuration

Create `.env` file in worker directory:

```bash
# Supabase Configuration
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_SERVICE_KEY=your-service-key-here

# Storage Configuration
SUPABASE_STORAGE_BUCKET=uploads

# Model Configuration
SDXL_MODEL_PATH=/models/sdxl-base/sd_xl_base_1.0.safetensors
LORA_ADAPTERS_PATH=/models/lora-adapters
POSES_PATH=/models/poses

# Worker Configuration
WORKER_POLL_INTERVAL=5  # seconds
WORKER_BATCH_SIZE=1     # process 1 job at a time for MVP
MAX_RETRIES=3

# Generation Configuration
DEFAULT_STEPS=30
DEFAULT_GUIDANCE_SCALE=7.5
DEFAULT_WIDTH=1024
DEFAULT_HEIGHT=1024

# Performance Configuration
ENABLE_XFORMERS=true    # Memory optimization
ENABLE_VAE_TILING=true  # For high-res generation
```

## Worker Service Setup

### SystemD Service (Linux)

Create `/etc/systemd/system/oppic-worker.service`:

```ini
[Unit]
Description=Oppic AI Generation Worker
After=network.target

[Service]
Type=simple
User=oppic
WorkingDirectory=/opt/oppic-worker
Environment="PATH=/opt/oppic-worker/venv/bin"
ExecStart=/opt/oppic-worker/venv/bin/python worker.py
Restart=always
RestartSec=10

[Install]
WantedBy=multi-user.target
```

Enable and start:

```bash
sudo systemctl enable oppic-worker
sudo systemctl start oppic-worker
sudo systemctl status oppic-worker
```

### Docker Setup (Alternative)

```dockerfile
FROM nvidia/cuda:11.8.0-cudnn8-runtime-ubuntu22.04

# Install Python
RUN apt-get update && apt-get install -y \
    python3.10 \
    python3-pip \
    git \
    && rm -rf /var/lib/apt/lists/*

# Set working directory
WORKDIR /app

# Copy requirements
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# Copy worker code
COPY worker/ ./worker/
COPY .env .

# Run worker
CMD ["python", "worker/main.py"]
```

Build and run:

```bash
docker build -t oppic-worker .
docker run --gpus all -d --name oppic-worker oppic-worker
```

## Testing the Setup

### 1. Test SDXL Inference

```python
from diffusers import StableDiffusionXLPipeline
import torch

# Load pipeline
pipe = StableDiffusionXLPipeline.from_pretrained(
    "/models/sdxl-base",
    torch_dtype=torch.float16,
    use_safetensors=True
)
pipe.to("cuda")

# Generate test image
prompt = "professional fashion photography, woman wearing blue dress"
image = pipe(prompt, num_inference_steps=30).images[0]
image.save("test_output.png")
print("✓ SDXL inference working")
```

### 2. Test LoRA Loading

```python
from diffusers import StableDiffusionXLPipeline
import torch

pipe = StableDiffusionXLPipeline.from_pretrained(
    "/models/sdxl-base",
    torch_dtype=torch.float16
)
pipe.to("cuda")

# Load LoRA adapter
pipe.load_lora_weights("/models/lora-adapters/mdl_asian_female_athletic.safetensors")

# Generate with LoRA
prompt = "professional fashion photography, asian female model, athletic build"
image = pipe(prompt, num_inference_steps=30).images[0]
image.save("test_lora.png")
print("✓ LoRA loading working")
```

### 3. Test Database Connection

```python
from supabase import create_client
import os

supabase = create_client(
    os.getenv("SUPABASE_URL"),
    os.getenv("SUPABASE_SERVICE_KEY")
)

# Test query
result = supabase.table("generations").select("*").eq("status", "queued").limit(1).execute()
print(f"✓ Database connection working, found {len(result.data)} queued jobs")
```

### 4. Test Storage Access

```python
from supabase import create_client
import os

supabase = create_client(
    os.getenv("SUPABASE_URL"),
    os.getenv("SUPABASE_SERVICE_KEY")
)

# Test download
response = supabase.storage.from_("uploads").download("test-image.jpg")
print(f"✓ Storage download working, got {len(response)} bytes")

# Test upload
with open("test_output.png", "rb") as f:
    supabase.storage.from_("uploads").upload("test-upload.png", f)
print("✓ Storage upload working")
```

## Monitoring and Logging

### Logging Configuration

```python
import logging

logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s',
    handlers=[
        logging.FileHandler('/var/log/oppic-worker.log'),
        logging.StreamHandler()
    ]
)
```

### Key Metrics to Monitor

- **Jobs processed per hour**
- **Average processing time**
- **GPU utilization**
- **Memory usage**
- **Error rate**
- **Queue depth**

### Health Check Endpoint

```python
from fastapi import FastAPI

app = FastAPI()

@app.get("/health")
async def health_check():
    return {
        "status": "healthy",
        "gpu_available": torch.cuda.is_available(),
        "gpu_memory_allocated": torch.cuda.memory_allocated() / 1024**3,
        "queue_depth": get_queue_depth()
    }
```

## Troubleshooting

### Common Issues

**1. CUDA Out of Memory**

- Reduce batch size to 1
- Enable VAE tiling
- Use lower resolution (1024x1024 instead of 2048x2048)
- Enable xformers memory optimization

**2. Slow Generation Times**

- Check GPU utilization (should be >90%)
- Verify CUDA is being used (not CPU)
- Reduce number of inference steps (30 is good balance)
- Use fp16 precision

**3. Poor Image Quality**

- Increase inference steps (40-50)
- Adjust guidance scale (7-8 for SDXL)
- Check LoRA adapter quality
- Verify prompt construction

**4. Worker Crashes**

- Check memory leaks (clear CUDA cache between jobs)
- Verify all dependencies are installed
- Check disk space for model storage
- Review error logs

## Production Checklist

- [ ] GPU instance provisioned and accessible
- [ ] All dependencies installed
- [ ] SDXL base model downloaded
- [ ] LoRA adapters trained and uploaded
- [ ] Environment variables configured
- [ ] Database connection tested
- [ ] Storage access tested
- [ ] Worker service configured
- [ ] Logging and monitoring set up
- [ ] Health check endpoint working
- [ ] Test generation completed successfully
- [ ] Auto-restart configured
- [ ] Backup GPU instance configured (optional)

## Next Steps

After completing this setup:

1. Implement image preprocessing pipeline (Task 8.2)
2. Implement LoRA loading and prompt construction (Task 8.3)
3. Implement post-processing pipeline (Task 8.4)
4. Implement generation completion flow (Task 8.5)
