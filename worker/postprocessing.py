"""
Post-processing pipeline for generated images.

This module handles:
- Color calibration
- Resolution resizing
- Format conversion
- Thumbnail generation
"""
import logging
from typing import Tuple, Dict, Any
from PIL import Image
import io

from color_calibration import calibrate_colors

logger = logging.getLogger(__name__)


class ImagePostprocessor:
    """Post-processing pipeline for generated images."""
    
    def __init__(self):
        """Initialize postprocessor."""
        logger.info("Postprocessor initialized")
    
    def postprocess(
        self,
        generated_image: Image.Image,
        source_color_profile: Dict[str, Any],
        output_resolution: str = "1024x1024",
        output_format: str = "jpg",
        garment_mask: Any = None
    ) -> Dict[str, Any]:
        """
        Post-process generated image.
        
        Args:
            generated_image: Generated image from SDXL
            source_color_profile: Color profile from source image
            output_resolution: Target resolution (e.g., "1024x1024", "2048x2048")
            output_format: Output format (jpg, png, webp)
            garment_mask: Optional garment mask for color calibration
            
        Returns:
            Dictionary containing:
            - result_image: Final processed image
            - thumbnail: Thumbnail image (256x256)
            - delta_e: Color accuracy metric
            - metadata: Processing metadata
        """
        logger.info("Starting post-processing")
        
        # Step 1: Color calibration
        calibrated_image, delta_e = calibrate_colors(
            generated_image,
            source_color_profile,
            garment_mask
        )
        
        # Step 2: Resize to requested resolution
        target_width, target_height = self._parse_resolution(output_resolution)
        resized_image = self._resize_image(calibrated_image, target_width, target_height)
        
        # Step 3: Convert to requested format
        result_image = self._convert_format(resized_image, output_format)
        
        # Step 4: Generate thumbnail
        thumbnail = self._generate_thumbnail(result_image, size=(256, 256))
        
        logger.info(f"Post-processing complete: {output_resolution}, {output_format}, ΔE={delta_e:.2f}")
        
        return {
            'result_image': result_image,
            'thumbnail': thumbnail,
            'delta_e': delta_e,
            'metadata': {
                'resolution': output_resolution,
                'format': output_format,
                'color_accuracy': delta_e,
                'color_accuracy_acceptable': delta_e < 10
            }
        }
    
    def _parse_resolution(self, resolution: str) -> Tuple[int, int]:
        """
        Parse resolution string to width and height.
        
        Args:
            resolution: Resolution string (e.g., "1024x1024")
            
        Returns:
            Tuple of (width, height)
        """
        try:
            width, height = resolution.lower().split('x')
            return int(width), int(height)
        except Exception as e:
            logger.warning(f"Invalid resolution '{resolution}', using 1024x1024")
            return 1024, 1024
    
    def _resize_image(
        self,
        image: Image.Image,
        width: int,
        height: int
    ) -> Image.Image:
        """
        Resize image to target dimensions.
        
        Args:
            image: Input image
            width: Target width
            height: Target height
            
        Returns:
            Resized image
        """
        if image.size == (width, height):
            logger.info("Image already at target resolution")
            return image
        
        # Use high-quality Lanczos resampling
        resized = image.resize((width, height), Image.Resampling.LANCZOS)
        logger.info(f"Resized image to {width}x{height}")
        return resized
    
    def _convert_format(
        self,
        image: Image.Image,
        format: str
    ) -> Image.Image:
        """
        Convert image to requested format.
        
        Args:
            image: Input image
            format: Target format (jpg, png, webp)
            
        Returns:
            Converted image
        """
        format = format.lower()
        
        # Ensure RGB mode for JPEG
        if format == 'jpg' or format == 'jpeg':
            if image.mode != 'RGB':
                image = image.convert('RGB')
                logger.info("Converted to RGB for JPEG")
        
        # PNG and WebP support transparency
        elif format == 'png' or format == 'webp':
            if image.mode not in ('RGB', 'RGBA'):
                image = image.convert('RGBA')
                logger.info(f"Converted to RGBA for {format.upper()}")
        
        return image
    
    def _generate_thumbnail(
        self,
        image: Image.Image,
        size: Tuple[int, int] = (256, 256)
    ) -> Image.Image:
        """
        Generate thumbnail from image.
        
        Args:
            image: Input image
            size: Thumbnail size (width, height)
            
        Returns:
            Thumbnail image
        """
        # Create thumbnail maintaining aspect ratio
        thumbnail = image.copy()
        thumbnail.thumbnail(size, Image.Resampling.LANCZOS)
        
        logger.info(f"Generated thumbnail: {thumbnail.size}")
        return thumbnail
    
    def image_to_bytes(
        self,
        image: Image.Image,
        format: str = "JPEG",
        quality: int = 95
    ) -> bytes:
        """
        Convert PIL Image to bytes.
        
        Args:
            image: PIL Image
            format: Image format (JPEG, PNG, WEBP)
            quality: Image quality (1-100)
            
        Returns:
            Image bytes
        """
        buffer = io.BytesIO()
        
        # Normalize format
        format = format.upper()
        if format == 'JPG':
            format = 'JPEG'
        
        # Save to buffer
        save_kwargs = {'format': format}
        if format in ('JPEG', 'WEBP'):
            save_kwargs['quality'] = quality
        
        image.save(buffer, **save_kwargs)
        buffer.seek(0)
        
        return buffer.getvalue()


def postprocess_image(
    generated_image: Image.Image,
    source_color_profile: Dict[str, Any],
    output_resolution: str = "1024x1024",
    output_format: str = "jpg",
    garment_mask: Any = None
) -> Dict[str, Any]:
    """
    Convenience function to post-process generated image.
    
    Args:
        generated_image: Generated image
        source_color_profile: Source color profile
        output_resolution: Target resolution
        output_format: Output format
        garment_mask: Optional garment mask
        
    Returns:
        Post-processing results dictionary
    """
    postprocessor = ImagePostprocessor()
    return postprocessor.postprocess(
        generated_image,
        source_color_profile,
        output_resolution,
        output_format,
        garment_mask
    )
