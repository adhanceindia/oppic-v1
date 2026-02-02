"""
Prompt construction for SDXL generation.

This module builds prompts from generation parameters including:
- AI model characteristics
- Pose description
- Environment setting
- Lighting style
- Garment description
"""
import logging
from typing import Dict, Any, Optional

logger = logging.getLogger(__name__)


class PromptBuilder:
    """Builds prompts for SDXL generation."""
    
    # Environment descriptions
    ENVIRONMENTS = {
        'studio_white': 'clean white studio background, professional photography studio',
        'outdoor': 'outdoor natural setting, daylight, scenic background',
        'lifestyle_interior': 'modern interior lifestyle setting, home environment'
    }
    
    # Lighting descriptions
    LIGHTING = {
        'soft_studio': 'soft studio lighting, even illumination, professional lighting setup',
        'dramatic': 'dramatic lighting, strong shadows, high contrast',
        'natural': 'natural lighting, soft shadows, ambient light'
    }
    
    # Quality modifiers
    QUALITY_TERMS = [
        'high quality',
        'professional photography',
        'detailed fabric texture',
        'accurate colors',
        '8k resolution',
        'sharp focus',
        'photorealistic'
    ]
    
    # Negative prompt terms
    NEGATIVE_TERMS = [
        'distorted limbs',
        'extra fingers',
        'extra limbs',
        'deformed hands',
        'blurry',
        'low quality',
        'watermark',
        'text',
        'logo',
        'deformed',
        'unrealistic',
        'cartoon',
        'anime',
        'illustration',
        'painting',
        'drawing',
        'bad anatomy',
        'disfigured',
        'poorly drawn',
        'mutation',
        'mutated'
    ]
    
    def build_prompt(
        self,
        model_data: Dict[str, Any],
        pose_data: Dict[str, Any],
        environment: str,
        lighting: str,
        garment_description: Optional[str] = None,
        color_info: Optional[Dict[str, Any]] = None
    ) -> tuple[str, str]:
        """
        Build prompt and negative prompt for generation.
        
        Args:
            model_data: AI model information (gender, ethnicity, body type, age)
            pose_data: Pose information (name, description)
            environment: Environment setting key
            lighting: Lighting style key
            garment_description: Optional garment description
            color_info: Optional color information from preprocessing
            
        Returns:
            Tuple of (prompt, negative_prompt)
        """
        logger.info("Building prompt")
        
        # Build model description
        model_desc = self._build_model_description(model_data)
        
        # Build pose description
        pose_desc = self._build_pose_description(pose_data)
        
        # Get environment description
        env_desc = self.ENVIRONMENTS.get(environment, self.ENVIRONMENTS['studio_white'])
        
        # Get lighting description
        light_desc = self.LIGHTING.get(lighting, self.LIGHTING['soft_studio'])
        
        # Build garment description
        garment_desc = self._build_garment_description(garment_description, color_info)
        
        # Construct main prompt
        prompt_parts = [
            'professional fashion photography',
            model_desc,
            f'wearing {garment_desc}' if garment_desc else '',
            pose_desc,
            env_desc,
            light_desc,
            ', '.join(self.QUALITY_TERMS)
        ]
        
        # Filter out empty parts and join
        prompt = ', '.join(filter(None, prompt_parts))
        
        # Build negative prompt
        negative_prompt = ', '.join(self.NEGATIVE_TERMS)
        
        logger.info(f"Prompt: {prompt[:100]}...")
        logger.info(f"Negative prompt: {negative_prompt[:100]}...")
        
        return prompt, negative_prompt
    
    def _build_model_description(self, model_data: Dict[str, Any]) -> str:
        """
        Build model description from model data.
        
        Args:
            model_data: Model information
            
        Returns:
            Model description string
        """
        parts = []
        
        # Add ethnicity if available
        if model_data.get('ethnicity'):
            parts.append(model_data['ethnicity'].lower())
        
        # Add gender
        if model_data.get('gender'):
            parts.append(model_data['gender'].lower())
        
        # Add "model"
        parts.append('model')
        
        # Add age range
        if model_data.get('age_range'):
            age_range = model_data['age_range']
            # Convert age range to approximate age
            if age_range == '18-25':
                parts.append('age 22')
            elif age_range == '26-35':
                parts.append('age 30')
            elif age_range == '36-45':
                parts.append('age 40')
            elif age_range == '46+':
                parts.append('age 50')
        
        # Add body type
        if model_data.get('body_type'):
            body_type = model_data['body_type'].lower()
            parts.append(f'{body_type} build')
        
        return ' '.join(parts)
    
    def _build_pose_description(self, pose_data: Dict[str, Any]) -> str:
        """
        Build pose description from pose data.
        
        Args:
            pose_data: Pose information
            
        Returns:
            Pose description string
        """
        # Use pose description if available, otherwise use name
        if pose_data.get('description'):
            return pose_data['description'].lower()
        elif pose_data.get('name'):
            return pose_data['name'].lower().replace('_', ' ')
        else:
            return 'standing pose'
    
    def _build_garment_description(
        self,
        garment_description: Optional[str],
        color_info: Optional[Dict[str, Any]]
    ) -> str:
        """
        Build garment description with color information.
        
        Args:
            garment_description: Optional garment description
            color_info: Optional color information
            
        Returns:
            Garment description string
        """
        parts = []
        
        # Add color if available
        if color_info and 'average_color' in color_info:
            color = color_info['average_color']
            color_name = self._rgb_to_color_name(color)
            parts.append(color_name)
        
        # Add garment description or default
        if garment_description:
            parts.append(garment_description.lower())
        else:
            parts.append('clothing')
        
        return ' '.join(parts) if parts else 'clothing'
    
    def _rgb_to_color_name(self, rgb: tuple) -> str:
        """
        Convert RGB color to approximate color name.
        
        Args:
            rgb: (R, G, B) tuple
            
        Returns:
            Color name string
        """
        r, g, b = rgb
        
        # Simple color name mapping based on dominant channel
        if r > 200 and g > 200 and b > 200:
            return 'white'
        elif r < 50 and g < 50 and b < 50:
            return 'black'
        elif r > g and r > b:
            if r > 200:
                return 'red'
            else:
                return 'dark red'
        elif g > r and g > b:
            if g > 200:
                return 'green'
            else:
                return 'dark green'
        elif b > r and b > g:
            if b > 200:
                return 'blue'
            else:
                return 'dark blue'
        elif r > 150 and g > 150 and b < 100:
            return 'yellow'
        elif r > 150 and g < 100 and b > 150:
            return 'purple'
        elif r < 100 and g > 150 and b > 150:
            return 'cyan'
        elif r > 150 and g > 100 and b < 100:
            return 'orange'
        elif r > 100 and g > 100 and b > 100:
            return 'gray'
        else:
            return 'colored'


def build_generation_prompt(
    model_data: Dict[str, Any],
    pose_data: Dict[str, Any],
    environment: str,
    lighting: str,
    garment_description: Optional[str] = None,
    color_info: Optional[Dict[str, Any]] = None
) -> tuple[str, str]:
    """
    Convenience function to build generation prompt.
    
    Args:
        model_data: AI model information
        pose_data: Pose information
        environment: Environment setting
        lighting: Lighting style
        garment_description: Optional garment description
        color_info: Optional color information
        
    Returns:
        Tuple of (prompt, negative_prompt)
    """
    builder = PromptBuilder()
    return builder.build_prompt(
        model_data,
        pose_data,
        environment,
        lighting,
        garment_description,
        color_info
    )
