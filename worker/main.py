"""
Main entry point for AI generation worker.

This worker polls the database for queued generation jobs and processes them
using Stable Diffusion XL with LoRA adapters.
"""
import logging
import time
import sys
from datetime import datetime
from typing import Optional
import asyncio
import threading

from config import Config
from database import DatabaseClient
from storage import StorageClient

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s',
    handlers=[
        logging.StreamHandler(sys.stdout)
    ]
)

logger = logging.getLogger(__name__)


class GenerationWorker:
    """AI generation worker."""
    
    def __init__(self):
        """Initialize worker."""
        self.db = DatabaseClient()
        self.storage = StorageClient()
        self.running = False
        
        logger.info("Worker initialized")
        logger.info(f"Mock mode: {Config.MOCK_MODE}")
        logger.info(f"Poll interval: {Config.WORKER_POLL_INTERVAL}s")
    
    def start(self):
        """Start worker loop."""
        self.running = True
        logger.info("Worker started")
        
        # Start API server in background thread
        api_thread = threading.Thread(target=self._start_api_server, daemon=True)
        api_thread.start()
        
        # Main worker loop
        while self.running:
            try:
                self._process_jobs()
                time.sleep(Config.WORKER_POLL_INTERVAL)
            except KeyboardInterrupt:
                logger.info("Received shutdown signal")
                self.stop()
            except Exception as e:
                logger.error(f"Error in worker loop: {e}", exc_info=True)
                time.sleep(Config.WORKER_POLL_INTERVAL)
    
    def stop(self):
        """Stop worker."""
        self.running = False
        logger.info("Worker stopped")
    
    def _start_api_server(self):
        """Start FastAPI server for health checks."""
        try:
            import uvicorn
            from api import app
            uvicorn.run(app, host="0.0.0.0", port=8000, log_level="warning")
        except Exception as e:
            logger.error(f"Error starting API server: {e}")
    
    def _process_jobs(self):
        """Process queued generation jobs."""
        # Get queued jobs
        jobs = self.db.get_queued_jobs(limit=Config.WORKER_BATCH_SIZE)
        
        if not jobs:
            return
        
        logger.info(f"Processing {len(jobs)} jobs")
        
        for job in jobs:
            try:
                self._process_job(job)
            except Exception as e:
                logger.error(f"Error processing job {job['id']}: {e}", exc_info=True)
                self.db.fail_job(job['id'], str(e))
    
    def _process_job(self, job: dict):
        """
        Process a single generation job.
        
        Args:
            job: Generation job record
        """
        job_id = job['id']
        logger.info(f"Processing job {job_id}")
        
        # Update status to processing
        self.db.update_job_status(
            job_id,
            "processing",
            started_at=datetime.utcnow()
        )
        
        start_time = time.time()
        
        try:
            # In mock mode, simulate generation
            if Config.MOCK_MODE:
                logger.info(f"Mock mode: Simulating generation for job {job_id}")
                time.sleep(2)  # Simulate processing time
                
                # Create mock result URLs
                result_url = f"https://mock-storage.com/results/{job_id}.jpg"
                thumbnail_url = f"https://mock-storage.com/thumbnails/{job_id}.jpg"
            else:
                # Real generation pipeline (to be implemented in subsequent tasks)
                result_url, thumbnail_url = self._generate_image(job)
            
            # Calculate processing time
            processing_time = int(time.time() - start_time)
            
            # Complete job
            self.db.complete_job(
                job_id,
                result_url,
                thumbnail_url,
                processing_time
            )
            
            # Deduct credits from user
            self.db.deduct_credits(job['user_id'], job.get('credits_used', 1))
            
            logger.info(f"Completed job {job_id} in {processing_time}s")
            
        except Exception as e:
            logger.error(f"Failed to process job {job_id}: {e}", exc_info=True)
            self.db.fail_job(job_id, str(e))
    
    def _generate_image(self, job: dict) -> tuple[str, str]:
        """
        Generate image using SDXL + LoRA pipeline.
        
        Args:
            job: Generation job record
            
        Returns:
            Tuple of (result_url, thumbnail_url)
        """
        from pipeline import process_generation_job
        
        # Process job through complete pipeline
        result_url, thumbnail_url, _ = process_generation_job(job)
        
        return result_url, thumbnail_url


def main():
    """Main entry point."""
    logger.info("=" * 60)
    logger.info("Oppic AI Generation Worker")
    logger.info("=" * 60)
    
    try:
        # Validate configuration
        Config.validate()
        logger.info("Configuration validated")
        
        # Create and start worker
        worker = GenerationWorker()
        worker.start()
        
    except KeyboardInterrupt:
        logger.info("Shutdown requested")
    except Exception as e:
        logger.error(f"Fatal error: {e}", exc_info=True)
        sys.exit(1)


if __name__ == "__main__":
    main()
