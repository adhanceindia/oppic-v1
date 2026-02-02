"""
SDXL + LoRA generation pipeline.

This module handles:
- Loading SDXL base model
- Loading LoRA adapters
- Running inference
- Managing GPU memory
"""
import logging
import os
from typing import Optional, Dict, Any
from PIL import Image
import torch
from config import Config

logger = logging.getLogger(__name__)


class SDXLGenerator:
    """SDXL + LoRA image generator."""
    
    def __init__(self):
        """Initialize generator."""
        self.pipeline = None
        self.current_lora = None
        self.device = "cuda" if torch.cuda.is_available() else "cpu"
        
        logger.info(f"Generator initialized on device: {self.device}")
        
        if not Config.MOCK_MODE:
            self._load_base_model()
    
    def _load_base_model(self):
        """Load SDXL base model."""
        try:
            from diffusers import StableDiffusionXLPipeline
            
            logger.info("Loading SDXL base model...")
            
            self.pipeline = StableDiffusionXLPipeline.from_pretrained(
                Config.SDXL_MODEL_PATH,
                torch_dtype=torch.float16 if self.device == "cuda" else torch.float32,
                use_safetensors=True,
                variant="fp16" if self.device == "cuda" else None
            )
            
            self.pipeline.to(self.device)
            
            # Enable memory optimizations
            if Config.ENABLE_XFORMERS and self.device == "cuda":
                try:
                    self.pipeline.enable_xformers_memory_efficient_attention()
                    logger.info("Enabled xformers memory optimization")
                except Exception as e:
                    logger.warning(f"Could not enable xformers: {e}")
            
            if Config.ENABLE_VAE_TILING:
                self.pipeline.enable_vae_tiling()
                logger.info("Enabled VAE tiling")
            
            logger.info("SDXL base model loaded successfully")
            
        except Exception as e:
            logger.error(f"Error loading SDXL model: {e}")
            raise
    
    def load_lora(self, model_id: str):
        """
        Load LoRA adapter for specific model.
        
        Args:
            model_id: AI model ID (e.g., 'mdl_asian_female_athletic')
        """
        if Config.MOCK_MODE:
            logger.info(f"Mock mode: Skipping LoRA load for {model_id}")
            self.current_lora = model_id
            return
        
        # Check if already loaded
        if self.current_lora == model_id:
            logger.info(f"LoRA {model_id} already loaded")
            return
        
        try:
            # Unload previous LoRA if any
            if self.current_lora:
                self.pipeline.unload_lora_weights()
                logger.info(f"Unloaded previous LoRA: {self.current_lora}")
            
            # Build LoRA path
            lora_path = os.path.join(Config.LORA_ADAPTERS_PATH, f"{model_id}.safetensors")
            
            if not os.path.exists(lora_path):
                raise FileNotFoundError(f"LoRA adapter not found: {lora_path}")
            
            # Load LoRA weights
            logger.info(f"Loading LoRA adapter: {model_id}")
            self.pipeline.load_lora_weights(lora_path)
            
            self.current_lora = model_id
            logger.info(f"LoRA {model_id} loaded successfully")
            
        except Exception as e:
            logger.error(f"Error loading LoRA: {e}")
            raise
    
    def generate(
        self,
        prompt: str,
        negative_prompt: str,
        width: int = 1024,
        height: int = 1024,
        num_inference_steps: int = None,
        guidance_scale: float = None,
        seed: Optional[int] = None
    ) -> Image.Image:
        """
        Generate image using SDXL + LoRA.
        
        Args:
            prompt: Generation prompt
            negative_prompt: Negative prompt
            width: Output width
            height: Output height
            num_inference_steps: Number of denoising steps
            guidance_scale: Guidance scale for classifier-free guidance
            seed: Random seed for reproducibility
            
        Returns:
            Generated PIL Image
        """
        if Config.MOCK_MODE:
            logger.info("Mock mode: Creating placeholder image")
            return self._create_mock_image(width, height)
        
        # Use defaults if not specified
        if num_inference_steps is None:
            num_inference_steps = Config.DEFAULT_STEPS
        if guidance_scale is None:
            guidance_scale = Config.DEFAULT_GUIDANCE_SCALE
        
        try:
            logger.info(f"Generating image: {width}x{height}, steps={num_inference_steps}")
            
            # Set random seed if provided
            generator = None
            if seed is not None:
                generator = torch.Generator(device=self.device).manual_seed(seed)
                logger.info(f"Using seed: {seed}")
            
            # Generate image
            output = self.pipeline(
                prompt=prompt,
                negative_prompt=negative_prompt,
                width=width,
                height=height,
                num_inference_steps=num_inference_steps,
                guidance_scale=guidance_scale,
                generator=generator
            )
            
            image = output.images[0]
            
            logger.info("Image generated successfully")
            return image
            
        except Exception as e:
            logger.error(f"Error generating image: {e}")
            raise
    
    def _create_mock_image(self, width: int, height: int) -> Image.Image:
        """
        Create mock image for testing.
        
        Args:
            width: Image width
            height: Image height
            
        Returns:
            Mock PIL Image
        """
        import numpy as np
        
        # Create gradient image
        gradient = np.linspace(0, 255, width, dtype=np.uint8)
        gradient = np.tile(gradient, (height, 1))
        
        # Create RGB image
        image_array = np.stack([gradient, gradient[::-1], gradient], axis=-1)
        image = Image.fromarray(image_array, mode='RGB')
        
        return image
    
    def clear_memory(self):
        """Clear GPU memory."""
        if self.device == "cuda" and not Config.MOCK_MODE:
            torch.cuda.empty_cache()
            logger.info("Cleared GPU memory")
    
    def __del__(self):
        """Cleanup on deletion."""
        self.clear_memory()


def generate_with_lora(
    model_id: str,
    prompt: str,
    negative_prompt: str,
    width: int = 1024,
    height: int = 1024,
    num_inference_steps: int = None,
    guidance_scale: float = None,
    seed: Optional[int] = None
) -> Image.Image:
    """
    Convenience function to generate image with LoRA.
    
    Args:
        model_id: AI model ID for LoRA adapter
        prompt: Generation prompt
        negative_prompt: Negative prompt
        width: Output width
        height: Output height
        num_inference_steps: Number of denoising steps
        guidance_scale: Guidance scale
        seed: Random seed
        
    Returns:
        Generated PIL Image
    """
    generator = SDXLGenerator()
    generator.load_lora(model_id)
    image = generator.generate(
        prompt,
        negative_prompt,
        width,
        height,
        num_inference_steps,
        guidance_scale,
        seed
    )
    generator.clear_memory()
    return image
