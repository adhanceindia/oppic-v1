# AI Generation Worker

This directory contains the AI generation worker that processes image generation jobs using Stable Diffusion XL with LoRA adapters.

## Directory Structure

```
worker/
├── README.md                 # This file
├── main.py                   # Worker entry point
├── config.py                 # Configuration management
├── database.py               # Database operations
├── storage.py                # Supabase Storage operations
├── preprocessing.py          # Image preprocessing pipeline
├── generation.py             # SDXL + LoRA generation
├── postprocessing.py         # Post-processing pipeline
├── prompt_builder.py         # Prompt construction
├── color_calibration.py      # Color accuracy calibration
├── requirements.txt          # Python dependencies
└── .env.example              # Environment variables template
```

## Quick Start

1. Install dependencies:

```bash
cd worker
pip install -r requirements.txt
```

2. Configure environment:

```bash
cp .env.example .env
# Edit .env with your configuration
```

3. Run worker:

```bash
python main.py
```

## Development Mode

For development without GPU, the worker can run in mock mode:

```bash
MOCK_MODE=true python main.py
```

This will simulate generation without actually running SDXL inference.

## Testing

Run tests:

```bash
pytest tests/
```

## Deployment

See `../AI_WORKER_SETUP.md` for production deployment instructions.
