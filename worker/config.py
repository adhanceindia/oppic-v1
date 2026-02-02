"""
Configuration management for AI generation worker.
"""
import os
from typing import Optional
from dotenv import load_dotenv

# Load environment variables
load_dotenv()


class Config:
    """Worker configuration."""
    
    # Supabase
    SUPABASE_URL: str = os.getenv("SUPABASE_URL", "")
    SUPABASE_SERVICE_KEY: str = os.getenv("SUPABASE_SERVICE_KEY", "")
    SUPABASE_STORAGE_BUCKET: str = os.getenv("SUPABASE_STORAGE_BUCKET", "uploads")
    
    # Model paths
    SDXL_MODEL_PATH: str = os.getenv("SDXL_MODEL_PATH", "/models/sdxl-base/sd_xl_base_1.0.safetensors")
    LORA_ADAPTERS_PATH: str = os.getenv("LORA_ADAPTERS_PATH", "/models/lora-adapters")
    POSES_PATH: str = os.getenv("POSES_PATH", "/models/poses")
    
    # Worker settings
    WORKER_POLL_INTERVAL: int = int(os.getenv("WORKER_POLL_INTERVAL", "5"))
    WORKER_BATCH_SIZE: int = int(os.getenv("WORKER_BATCH_SIZE", "1"))
    MAX_RETRIES: int = int(os.getenv("MAX_RETRIES", "3"))
    MOCK_MODE: bool = os.getenv("MOCK_MODE", "false").lower() == "true"
    
    # Generation settings
    DEFAULT_STEPS: int = int(os.getenv("DEFAULT_STEPS", "30"))
    DEFAULT_GUIDANCE_SCALE: float = float(os.getenv("DEFAULT_GUIDANCE_SCALE", "7.5"))
    DEFAULT_WIDTH: int = int(os.getenv("DEFAULT_WIDTH", "1024"))
    DEFAULT_HEIGHT: int = int(os.getenv("DEFAULT_HEIGHT", "1024"))
    
    # Performance settings
    ENABLE_XFORMERS: bool = os.getenv("ENABLE_XFORMERS", "true").lower() == "true"
    ENABLE_VAE_TILING: bool = os.getenv("ENABLE_VAE_TILING", "true").lower() == "true"
    
    @classmethod
    def validate(cls) -> None:
        """Validate required configuration."""
        if not cls.SUPABASE_URL:
            raise ValueError("SUPABASE_URL is required")
        if not cls.SUPABASE_SERVICE_KEY:
            raise ValueError("SUPABASE_SERVICE_KEY is required")
        if not cls.MOCK_MODE:
            if not os.path.exists(cls.SDXL_MODEL_PATH):
                raise ValueError(f"SDXL model not found at {cls.SDXL_MODEL_PATH}")
            if not os.path.exists(cls.LORA_ADAPTERS_PATH):
                raise ValueError(f"LoRA adapters directory not found at {cls.LORA_ADAPTERS_PATH}")


# Validate configuration on import
Config.validate()
