"""
Color calibration for generated images.

This module ensures color accuracy between source product images
and generated fashion model photos, targeting ΔE < 10.
"""
import logging
import numpy as np
from typing import Tuple, Dict, Any
from PIL import Image
import cv2

logger = logging.getLogger(__name__)


class ColorCalibrator:
    """Color calibration for generated images."""
    
    def __init__(self):
        """Initialize calibrator."""
        logger.info("Color calibrator initialized")
    
    def calibrate(
        self,
        generated_image: Image.Image,
        source_color_profile: Dict[str, Any],
        garment_mask: np.ndarray = None
    ) -> Tuple[Image.Image, float]:
        """
        Calibrate colors in generated image to match source.
        
        Args:
            generated_image: Generated image to calibrate
            source_color_profile: Color profile from source image
            garment_mask: Optional mask for garment area
            
        Returns:
            Tuple of (calibrated_image, delta_e)
        """
        logger.info("Starting color calibration")
        
        # Convert to numpy array
        img_array = np.array(generated_image).astype(np.float32)
        
        # Get source average color
        source_color = np.array(source_color_profile['average_color'], dtype=np.float32)
        
        # Calculate current average color in generated image
        if garment_mask is not None and garment_mask.shape[:2] == img_array.shape[:2]:
            # Use mask to focus on garment area
            masked_pixels = img_array[garment_mask > 0]
        else:
            # Use center region as approximation
            h, w = img_array.shape[:2]
            center_h, center_w = h // 2, w // 2
            region_size = min(h, w) // 3
            masked_pixels = img_array[
                center_h - region_size:center_h + region_size,
                center_w - region_size:center_w + region_size
            ].reshape(-1, 3)
        
        if len(masked_pixels) == 0:
            logger.warning("No pixels to calibrate, using full image")
            masked_pixels = img_array.reshape(-1, 3)
        
        current_color = masked_pixels.mean(axis=0)
        
        # Calculate color difference before calibration
        delta_e_before = self._calculate_delta_e(source_color, current_color)
        logger.info(f"ΔE before calibration: {delta_e_before:.2f}")
        
        # Apply color correction
        calibrated_array = self._apply_color_correction(
            img_array,
            source_color,
            current_color
        )
        
        # Calculate delta E after calibration
        if garment_mask is not None and garment_mask.shape[:2] == calibrated_array.shape[:2]:
            calibrated_pixels = calibrated_array[garment_mask > 0]
        else:
            calibrated_pixels = calibrated_array[
                center_h - region_size:center_h + region_size,
                center_w - region_size:center_w + region_size
            ].reshape(-1, 3)
        
        final_color = calibrated_pixels.mean(axis=0)
        delta_e_after = self._calculate_delta_e(source_color, final_color)
        
        logger.info(f"ΔE after calibration: {delta_e_after:.2f}")
        
        # Convert back to PIL Image
        calibrated_array = np.clip(calibrated_array, 0, 255).astype(np.uint8)
        calibrated_image = Image.fromarray(calibrated_array)
        
        return calibrated_image, delta_e_after
    
    def _apply_color_correction(
        self,
        image: np.ndarray,
        target_color: np.ndarray,
        current_color: np.ndarray
    ) -> np.ndarray:
        """
        Apply color correction to match target color.
        
        Args:
            image: Image array (H, W, 3)
            target_color: Target RGB color
            current_color: Current average RGB color
            
        Returns:
            Corrected image array
        """
        # Calculate color shift
        color_shift = target_color - current_color
        
        # Apply shift with smooth blending
        # Use a weighted approach to avoid over-correction
        correction_strength = 0.7  # 70% correction
        adjusted_shift = color_shift * correction_strength
        
        # Apply correction
        corrected = image + adjusted_shift
        
        # Preserve image contrast by adjusting only mean
        # This prevents washing out the image
        original_std = image.std(axis=(0, 1))
        corrected_std = corrected.std(axis=(0, 1))
        
        if corrected_std.any():
            scale = original_std / (corrected_std + 1e-6)
            corrected_mean = corrected.mean(axis=(0, 1))
            corrected = (corrected - corrected_mean) * scale + corrected_mean
        
        return corrected
    
    def _calculate_delta_e(
        self,
        color1: np.ndarray,
        color2: np.ndarray
    ) -> float:
        """
        Calculate Delta E (CIE76) color difference.
        
        Args:
            color1: First RGB color
            color2: Second RGB color
            
        Returns:
            Delta E value
        """
        # Convert RGB to LAB color space for perceptual difference
        lab1 = self._rgb_to_lab(color1)
        lab2 = self._rgb_to_lab(color2)
        
        # Calculate Euclidean distance in LAB space
        delta_e = np.sqrt(np.sum((lab1 - lab2) ** 2))
        
        return float(delta_e)
    
    def _rgb_to_lab(self, rgb: np.ndarray) -> np.ndarray:
        """
        Convert RGB to LAB color space.
        
        Args:
            rgb: RGB color (0-255)
            
        Returns:
            LAB color
        """
        # Normalize RGB to 0-1
        rgb_normalized = rgb / 255.0
        
        # Convert to XYZ
        # Apply sRGB gamma correction
        rgb_linear = np.where(
            rgb_normalized > 0.04045,
            ((rgb_normalized + 0.055) / 1.055) ** 2.4,
            rgb_normalized / 12.92
        )
        
        # RGB to XYZ matrix (D65 illuminant)
        matrix = np.array([
            [0.4124564, 0.3575761, 0.1804375],
            [0.2126729, 0.7151522, 0.0721750],
            [0.0193339, 0.1191920, 0.9503041]
        ])
        
        xyz = matrix @ rgb_linear
        
        # Normalize by D65 white point
        xyz = xyz / np.array([0.95047, 1.00000, 1.08883])
        
        # XYZ to LAB
        xyz = np.where(
            xyz > 0.008856,
            xyz ** (1/3),
            (7.787 * xyz) + (16/116)
        )
        
        L = (116 * xyz[1]) - 16
        a = 500 * (xyz[0] - xyz[1])
        b = 200 * (xyz[1] - xyz[2])
        
        return np.array([L, a, b])


def calibrate_colors(
    generated_image: Image.Image,
    source_color_profile: Dict[str, Any],
    garment_mask: np.ndarray = None
) -> Tuple[Image.Image, float]:
    """
    Convenience function to calibrate image colors.
    
    Args:
        generated_image: Generated image
        source_color_profile: Source color profile
        garment_mask: Optional garment mask
        
    Returns:
        Tuple of (calibrated_image, delta_e)
    """
    calibrator = ColorCalibrator()
    return calibrator.calibrate(generated_image, source_color_profile, garment_mask)
