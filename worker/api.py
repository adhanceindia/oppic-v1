"""
FastAPI server for worker health checks and monitoring.
"""
import logging
from fastapi import FastAPI
from fastapi.responses import JSONResponse
from config import Config

logger = logging.getLogger(__name__)

app = FastAPI(title="Oppic AI Worker", version="1.0.0")


@app.get("/health")
async def health_check():
    """Health check endpoint."""
    try:
        # Check if GPU is available (if not in mock mode)
        gpu_available = False
        gpu_memory_allocated = 0
        
        if not Config.MOCK_MODE:
            try:
                import torch
                gpu_available = torch.cuda.is_available()
                if gpu_available:
                    gpu_memory_allocated = torch.cuda.memory_allocated() / 1024**3
            except ImportError:
                pass
        
        return JSONResponse({
            "status": "healthy",
            "mock_mode": Config.MOCK_MODE,
            "gpu_available": gpu_available,
            "gpu_memory_gb": round(gpu_memory_allocated, 2),
            "config": {
                "poll_interval": Config.WORKER_POLL_INTERVAL,
                "batch_size": Config.WORKER_BATCH_SIZE,
                "max_retries": Config.MAX_RETRIES
            }
        })
    except Exception as e:
        logger.error(f"Health check failed: {e}")
        return JSONResponse(
            {"status": "unhealthy", "error": str(e)},
            status_code=500
        )


@app.get("/metrics")
async def metrics():
    """Worker metrics endpoint."""
    # TODO: Implement metrics collection
    return JSONResponse({
        "jobs_processed": 0,
        "jobs_failed": 0,
        "average_processing_time": 0,
        "queue_depth": 0
    })


@app.get("/")
async def root():
    """Root endpoint."""
    return JSONResponse({
        "service": "Oppic AI Worker",
        "version": "1.0.0",
        "status": "running"
    })


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
