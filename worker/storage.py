"""
Supabase Storage operations for image upload/download.
"""
import logging
import io
from typing import Optional
from PIL import Image
from supabase import create_client, Client
from config import Config

logger = logging.getLogger(__name__)


class StorageClient:
    """Client for storage operations."""
    
    def __init__(self):
        """Initialize Supabase client."""
        self.client: Client = create_client(
            Config.SUPABASE_URL,
            Config.SUPABASE_SERVICE_KEY
        )
        self.bucket = Config.SUPABASE_STORAGE_BUCKET
    
    def download_image(self, storage_path: str) -> Optional[Image.Image]:
        """
        Download image from storage.
        
        Args:
            storage_path: Path in storage bucket
            
        Returns:
            PIL Image or None if error
        """
        try:
            # Download file bytes
            response = self.client.storage.from_(self.bucket).download(storage_path)
            
            # Convert to PIL Image
            image = Image.open(io.BytesIO(response))
            logger.info(f"Downloaded image from {storage_path}")
            return image
        except Exception as e:
            logger.error(f"Error downloading image: {e}")
            return None
    
    def upload_image(
        self,
        image: Image.Image,
        path: str,
        format: str = "JPEG",
        quality: int = 95
    ) -> Optional[str]:
        """
        Upload image to storage.
        
        Args:
            image: PIL Image to upload
            path: Destination path in bucket
            format: Image format (JPEG, PNG, WEBP)
            quality: Image quality (1-100)
            
        Returns:
            Public URL or None if error
        """
        try:
            # Convert image to bytes
            buffer = io.BytesIO()
            image.save(buffer, format=format, quality=quality)
            buffer.seek(0)
            
            # Upload to storage
            self.client.storage.from_(self.bucket).upload(
                path,
                buffer.getvalue(),
                file_options={"content-type": f"image/{format.lower()}"}
            )
            
            # Get public URL
            url = self.client.storage.from_(self.bucket).get_public_url(path)
            logger.info(f"Uploaded image to {path}")
            return url
        except Exception as e:
            logger.error(f"Error uploading image: {e}")
            return None
    
    def upload_bytes(
        self,
        data: bytes,
        path: str,
        content_type: str = "image/jpeg"
    ) -> Optional[str]:
        """
        Upload raw bytes to storage.
        
        Args:
            data: Bytes to upload
            path: Destination path in bucket
            content_type: MIME type
            
        Returns:
            Public URL or None if error
        """
        try:
            self.client.storage.from_(self.bucket).upload(
                path,
                data,
                file_options={"content-type": content_type}
            )
            
            url = self.client.storage.from_(self.bucket).get_public_url(path)
            logger.info(f"Uploaded bytes to {path}")
            return url
        except Exception as e:
            logger.error(f"Error uploading bytes: {e}")
            return None
    
    def delete_file(self, path: str) -> bool:
        """
        Delete file from storage.
        
        Args:
            path: File path in bucket
            
        Returns:
            True if deletion successful
        """
        try:
            self.client.storage.from_(self.bucket).remove([path])
            logger.info(f"Deleted file {path}")
            return True
        except Exception as e:
            logger.error(f"Error deleting file: {e}")
            return False
