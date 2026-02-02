"""
Image preprocessing pipeline for AI generation.

This module handles:
- Fetching product images from storage
- Background removal (optional)
- Garment extraction and masking
- Color profile extraction
- Resizing to processing dimensions
"""
import logging
import numpy as np
from typing import Optional, Tuple
from PIL import Image
import cv2

logger = logging.getLogger(__name__)


class ImagePreprocessor:
    """Image preprocessing pipeline."""
    
    def __init__(self, target_size: Tuple[int, int] = (1024, 1024)):
        """
        Initialize preprocessor.
        
        Args:
            target_size: Target dimensions for processing (width, height)
        """
        self.target_size = target_size
        logger.info(f"Preprocessor initialized with target size {target_size}")
    
    def preprocess(
        self,
        image: Image.Image,
        remove_background: bool = False
    ) -> dict:
        """
        Preprocess product image for generation.
        
        Args:
            image: Input product image
            remove_background: Whether to remove background
            
        Returns:
            Dictionary containing:
            - processed_image: Preprocessed PIL Image
            - mask: Garment mask (numpy array)
            - color_profile: Dominant colors
            - metadata: Processing metadata
        """
        logger.info("Starting image preprocessing")
        
        # Convert to RGB if needed
        if image.mode != 'RGB':
            image = image.convert('RGB')
            logger.info(f"Converted image from {image.mode} to RGB")
        
        # Store original dimensions
        original_size = image.size
        logger.info(f"Original size: {original_size}")
        
        # Remove background if requested
        if remove_background:
            image, mask = self._remove_background(image)
        else:
            # Create full mask (no background removal)
            mask = np.ones((image.height, image.width), dtype=np.uint8) * 255
        
        # Extract garment mask (refine the mask to focus on garment)
        garment_mask = self._extract_garment_mask(image, mask)
        
        # Extract color profile
        color_profile = self._extract_color_profile(image, garment_mask)
        
        # Resize to target dimensions
        processed_image = self._resize_image(image, self.target_size)
        resized_mask = self._resize_mask(garment_mask, self.target_size)
        
        logger.info("Preprocessing complete")
        
        return {
            'processed_image': processed_image,
            'mask': resized_mask,
            'color_profile': color_profile,
            'metadata': {
                'original_size': original_size,
                'target_size': self.target_size,
                'background_removed': remove_background
            }
        }
    
    def _remove_background(self, image: Image.Image) -> Tuple[Image.Image, np.ndarray]:
        """
        Remove background from image.
        
        Args:
            image: Input image
            
        Returns:
            Tuple of (image with transparent background, mask)
        """
        try:
            # Try to use rembg for background removal
            from rembg import remove
            
            logger.info("Removing background with rembg")
            
            # Remove background
            output = remove(image)
            
            # Extract alpha channel as mask
            if output.mode == 'RGBA':
                mask = np.array(output.split()[-1])
            else:
                mask = np.ones((output.height, output.width), dtype=np.uint8) * 255
            
            # Convert back to RGB
            if output.mode == 'RGBA':
                # Create white background
                background = Image.new('RGB', output.size, (255, 255, 255))
                background.paste(output, mask=output.split()[-1])
                output = background
            
            return output, mask
            
        except ImportError:
            logger.warning("rembg not available, skipping background removal")
            mask = np.ones((image.height, image.width), dtype=np.uint8) * 255
            return image, mask
        except Exception as e:
            logger.error(f"Error removing background: {e}")
            mask = np.ones((image.height, image.width), dtype=np.uint8) * 255
            return image, mask
    
    def _extract_garment_mask(
        self,
        image: Image.Image,
        initial_mask: np.ndarray
    ) -> np.ndarray:
        """
        Extract garment mask from image.
        
        This refines the initial mask to focus on the garment area.
        
        Args:
            image: Input image
            initial_mask: Initial mask (from background removal or full)
            
        Returns:
            Refined garment mask
        """
        # Convert image to numpy array
        img_array = np.array(image)
        
        # Apply initial mask
        masked_img = cv2.bitwise_and(img_array, img_array, mask=initial_mask)
        
        # Convert to grayscale
        gray = cv2.cvtColor(masked_img, cv2.COLOR_RGB2GRAY)
        
        # Apply threshold to separate garment from background
        _, thresh = cv2.threshold(gray, 10, 255, cv2.THRESH_BINARY)
        
        # Morphological operations to clean up mask
        kernel = np.ones((5, 5), np.uint8)
        mask = cv2.morphologyEx(thresh, cv2.MORPH_CLOSE, kernel)
        mask = cv2.morphologyEx(mask, cv2.MORPH_OPEN, kernel)
        
        # Find largest contour (assume it's the garment)
        contours, _ = cv2.findContours(mask, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
        
        if contours:
            # Get largest contour
            largest_contour = max(contours, key=cv2.contourArea)
            
            # Create new mask with only largest contour
            refined_mask = np.zeros_like(mask)
            cv2.drawContours(refined_mask, [largest_contour], -1, 255, -1)
            
            logger.info("Extracted garment mask")
            return refined_mask
        
        logger.warning("No contours found, using initial mask")
        return initial_mask
    
    def _extract_color_profile(
        self,
        image: Image.Image,
        mask: np.ndarray
    ) -> dict:
        """
        Extract color profile from garment.
        
        Args:
            image: Input image
            mask: Garment mask
            
        Returns:
            Dictionary with color information:
            - dominant_colors: List of (R, G, B) tuples
            - average_color: (R, G, B) tuple
            - color_histogram: Color distribution
        """
        # Convert image to numpy array
        img_array = np.array(image)
        
        # Apply mask to get garment pixels only
        masked_pixels = img_array[mask > 0]
        
        if len(masked_pixels) == 0:
            logger.warning("No pixels in mask, using full image")
            masked_pixels = img_array.reshape(-1, 3)
        
        # Calculate average color
        average_color = tuple(masked_pixels.mean(axis=0).astype(int).tolist())
        
        # Find dominant colors using k-means clustering
        try:
            from sklearn.cluster import KMeans
            
            # Sample pixels if too many
            if len(masked_pixels) > 10000:
                indices = np.random.choice(len(masked_pixels), 10000, replace=False)
                sample_pixels = masked_pixels[indices]
            else:
                sample_pixels = masked_pixels
            
            # Cluster into 5 dominant colors
            kmeans = KMeans(n_clusters=5, random_state=42, n_init=10)
            kmeans.fit(sample_pixels)
            
            dominant_colors = [
                tuple(color.astype(int).tolist())
                for color in kmeans.cluster_centers_
            ]
            
        except ImportError:
            logger.warning("sklearn not available, using average color only")
            dominant_colors = [average_color]
        except Exception as e:
            logger.error(f"Error extracting dominant colors: {e}")
            dominant_colors = [average_color]
        
        # Calculate color histogram
        hist_r = np.histogram(masked_pixels[:, 0], bins=32, range=(0, 256))[0]
        hist_g = np.histogram(masked_pixels[:, 1], bins=32, range=(0, 256))[0]
        hist_b = np.histogram(masked_pixels[:, 2], bins=32, range=(0, 256))[0]
        
        color_profile = {
            'dominant_colors': dominant_colors,
            'average_color': average_color,
            'color_histogram': {
                'r': hist_r.tolist(),
                'g': hist_g.tolist(),
                'b': hist_b.tolist()
            }
        }
        
        logger.info(f"Extracted color profile: avg={average_color}")
        return color_profile
    
    def _resize_image(
        self,
        image: Image.Image,
        target_size: Tuple[int, int]
    ) -> Image.Image:
        """
        Resize image to target dimensions.
        
        Args:
            image: Input image
            target_size: Target (width, height)
            
        Returns:
            Resized image
        """
        # Use high-quality Lanczos resampling
        resized = image.resize(target_size, Image.Resampling.LANCZOS)
        logger.info(f"Resized image to {target_size}")
        return resized
    
    def _resize_mask(
        self,
        mask: np.ndarray,
        target_size: Tuple[int, int]
    ) -> np.ndarray:
        """
        Resize mask to target dimensions.
        
        Args:
            mask: Input mask
            target_size: Target (width, height)
            
        Returns:
            Resized mask
        """
        # Use nearest neighbor for mask to preserve binary values
        resized = cv2.resize(mask, target_size, interpolation=cv2.INTER_NEAREST)
        return resized


def preprocess_product_image(
    image: Image.Image,
    remove_background: bool = False,
    target_size: Tuple[int, int] = (1024, 1024)
) -> dict:
    """
    Convenience function to preprocess product image.
    
    Args:
        image: Input product image
        remove_background: Whether to remove background
        target_size: Target dimensions
        
    Returns:
        Preprocessing results dictionary
    """
    preprocessor = ImagePreprocessor(target_size=target_size)
    return preprocessor.preprocess(image, remove_background=remove_background)
