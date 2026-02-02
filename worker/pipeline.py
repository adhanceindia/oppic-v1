"""
Complete AI generation pipeline.

This module orchestrates the entire generation process:
1. Fetch and preprocess product image
2. Load LoRA adapter and construct prompt
3. Run SDXL inference
4. Post-process result
5. Upload to storage and update database
"""
import logging
import time
from typing import Dict, Any, Tuple
from datetime import datetime

from database import DatabaseClient
from storage import StorageClient
from preprocessing import ImagePreprocessor
from prompt_builder import PromptBuilder
from generation import SDXLGenerator
from postprocessing import ImagePostprocessor
from config import Config

logger = logging.getLogger(__name__)


class GenerationPipeline:
    """Complete AI generation pipeline."""
    
    def __init__(self):
        """Initialize pipeline components."""
        self.db = DatabaseClient()
        self.storage = StorageClient()
        self.preprocessor = ImagePreprocessor()
        self.prompt_builder = PromptBuilder()
        self.postprocessor = ImagePostprocessor()
        
        # Initialize generator (loads SDXL model)
        if not Config.MOCK_MODE:
            self.generator = SDXLGenerator()
        else:
            self.generator = None
        
        logger.info("Generation pipeline initialized")
    
    def process_job(self, job: Dict[str, Any]) -> Tuple[str, str, int]:
        """
        Process a generation job end-to-end.
        
        Args:
            job: Generation job record from database
            
        Returns:
            Tuple of (result_url, thumbnail_url, processing_time_seconds)
        """
        job_id = job['id']
        start_time = time.time()
        
        logger.info(f"Starting pipeline for job {job_id}")
        
        try:
            # Step 1: Fetch product image
            logger.info("Step 1: Fetching product image")
            upload = self.db.get_upload(job['upload_id'])
            if not upload:
                raise ValueError(f"Upload not found: {job['upload_id']}")
            
            product_image = self.storage.download_image(upload['storage_path'])
            if not product_image:
                raise ValueError("Failed to download product image")
            
            # Step 2: Preprocess image
            logger.info("Step 2: Preprocessing image")
            preprocess_result = self.preprocessor.preprocess(
                product_image,
                remove_background=False  # Can be enabled based on requirements
            )
            
            # Step 3: Get model and pose data
            logger.info("Step 3: Fetching model and pose data")
            model_data = self.db.get_model(job['model_id'])
            pose_data = self.db.get_pose(job['pose_id'])
            
            if not model_data:
                raise ValueError(f"Model not found: {job['model_id']}")
            if not pose_data:
                raise ValueError(f"Pose not found: {job['pose_id']}")
            
            # Step 4: Build prompt
            logger.info("Step 4: Building prompt")
            prompt, negative_prompt = self.prompt_builder.build_prompt(
                model_data=model_data,
                pose_data=pose_data,
                environment=job.get('environment', 'studio_white'),
                lighting=job.get('lighting', 'soft_studio'),
                garment_description=upload.get('product_name'),
                color_info=preprocess_result['color_profile']
            )
            
            # Step 5: Generate image
            logger.info("Step 5: Generating image with SDXL + LoRA")
            
            if Config.MOCK_MODE:
                # Mock generation
                from PIL import Image
                import numpy as np
                
                width, height = 1024, 1024
                gradient = np.linspace(0, 255, width, dtype=np.uint8)
                gradient = np.tile(gradient, (height, 1))
                image_array = np.stack([gradient, gradient[::-1], gradient], axis=-1)
                generated_image = Image.fromarray(image_array, mode='RGB')
                
                logger.info("Mock mode: Created placeholder image")
            else:
                # Load LoRA adapter
                self.generator.load_lora(job['model_id'])
                
                # Parse output resolution
                output_res = job.get('output_resolution', '1024x1024')
                width, height = map(int, output_res.split('x'))
                
                # Generate with seed for reproducibility
                seed = job.get('seed')
                if not seed:
                    import random
                    seed = random.randint(0, 2**32 - 1)
                
                generated_image = self.generator.generate(
                    prompt=prompt,
                    negative_prompt=negative_prompt,
                    width=width,
                    height=height,
                    seed=seed
                )
            
            # Step 6: Post-process image
            logger.info("Step 6: Post-processing image")
            postprocess_result = self.postprocessor.postprocess(
                generated_image=generated_image,
                source_color_profile=preprocess_result['color_profile'],
                output_resolution=job.get('output_resolution', '1024x1024'),
                output_format=job.get('output_format', 'jpg'),
                garment_mask=preprocess_result['mask']
            )
            
            # Step 7: Upload results to storage
            logger.info("Step 7: Uploading results to storage")
            
            # Generate storage paths
            timestamp = datetime.utcnow().strftime('%Y%m%d_%H%M%S')
            result_path = f"generations/{job['user_id']}/{job_id}_{timestamp}.{job.get('output_format', 'jpg')}"
            thumbnail_path = f"thumbnails/{job['user_id']}/{job_id}_{timestamp}_thumb.jpg"
            
            # Upload result image
            result_url = self.storage.upload_image(
                postprocess_result['result_image'],
                result_path,
                format=job.get('output_format', 'jpg').upper(),
                quality=95
            )
            
            if not result_url:
                raise ValueError("Failed to upload result image")
            
            # Upload thumbnail
            thumbnail_url = self.storage.upload_image(
                postprocess_result['thumbnail'],
                thumbnail_path,
                format='JPEG',
                quality=85
            )
            
            if not thumbnail_url:
                raise ValueError("Failed to upload thumbnail")
            
            # Calculate processing time
            processing_time = int(time.time() - start_time)
            
            # Step 8: Update database with results
            logger.info("Step 8: Updating database")
            success = self.db.complete_job(
                job_id=job_id,
                result_url=result_url,
                thumbnail_url=thumbnail_url,
                processing_time_seconds=processing_time
            )
            
            if not success:
                raise ValueError("Failed to update database")
            
            # Step 9: Deduct credits (atomic operation)
            logger.info("Step 9: Deducting credits")
            credits_used = job.get('credits_used', 1)
            credit_success = self.db.deduct_credits(job['user_id'], credits_used)
            
            if not credit_success:
                logger.warning(f"Failed to deduct credits for job {job_id}")
            
            # Clear GPU memory
            if self.generator and not Config.MOCK_MODE:
                self.generator.clear_memory()
            
            logger.info(f"Pipeline complete for job {job_id} in {processing_time}s")
            logger.info(f"Color accuracy ΔE: {postprocess_result['delta_e']:.2f}")
            
            return result_url, thumbnail_url, processing_time
            
        except Exception as e:
            logger.error(f"Pipeline failed for job {job_id}: {e}", exc_info=True)
            
            # Mark job as failed
            self.db.fail_job(job_id, str(e))
            
            # Clear GPU memory on error
            if self.generator and not Config.MOCK_MODE:
                self.generator.clear_memory()
            
            raise


def process_generation_job(job: Dict[str, Any]) -> Tuple[str, str, int]:
    """
    Convenience function to process a generation job.
    
    Args:
        job: Generation job record
        
    Returns:
        Tuple of (result_url, thumbnail_url, processing_time_seconds)
    """
    pipeline = GenerationPipeline()
    return pipeline.process_job(job)
