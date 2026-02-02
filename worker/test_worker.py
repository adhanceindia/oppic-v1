"""
Basic tests for worker components.

Run with: python test_worker.py
"""
import os
import sys
from PIL import Image
import numpy as np

# Set mock mode for testing
os.environ['MOCK_MODE'] = 'true'
os.environ['SUPABASE_URL'] = 'https://test.supabase.co'
os.environ['SUPABASE_SERVICE_KEY'] = 'test-key'

def test_config():
    """Test configuration loading."""
    print("Testing configuration...")
    from config import Config
    
    assert Config.MOCK_MODE == True
    assert Config.WORKER_POLL_INTERVAL == 5
    assert Config.DEFAULT_STEPS == 30
    print("✓ Configuration test passed")

def test_preprocessing():
    """Test image preprocessing."""
    print("\nTesting preprocessing...")
    from preprocessing import ImagePreprocessor
    
    # Create test image
    test_image = Image.new('RGB', (512, 512), color='red')
    
    preprocessor = ImagePreprocessor(target_size=(1024, 1024))
    result = preprocessor.preprocess(test_image, remove_background=False)
    
    assert result['processed_image'].size == (1024, 1024)
    assert 'color_profile' in result
    assert 'dominant_colors' in result['color_profile']
    assert 'average_color' in result['color_profile']
    print("✓ Preprocessing test passed")

def test_prompt_builder():
    """Test prompt construction."""
    print("\nTesting prompt builder...")
    from prompt_builder import PromptBuilder
    
    builder = PromptBuilder()
    
    model_data = {
        'gender': 'female',
        'ethnicity': 'asian',
        'body_type': 'athletic',
        'age_range': '26-35'
    }
    
    pose_data = {
        'name': 'standing_front',
        'description': 'standing pose facing camera'
    }
    
    prompt, negative_prompt = builder.build_prompt(
        model_data,
        pose_data,
        'studio_white',
        'soft_studio'
    )
    
    assert 'professional fashion photography' in prompt
    assert 'asian' in prompt
    assert 'female' in prompt
    assert 'distorted limbs' in negative_prompt
    print("✓ Prompt builder test passed")

def test_generation():
    """Test SDXL generation (mock mode)."""
    print("\nTesting generation...")
    from generation import SDXLGenerator
    
    generator = SDXLGenerator()
    
    image = generator.generate(
        prompt="test prompt",
        negative_prompt="test negative",
        width=512,
        height=512
    )
    
    assert image.size == (512, 512)
    assert image.mode == 'RGB'
    print("✓ Generation test passed")

def test_color_calibration():
    """Test color calibration."""
    print("\nTesting color calibration...")
    from color_calibration import ColorCalibrator
    
    calibrator = ColorCalibrator()
    
    # Create test image
    test_image = Image.new('RGB', (256, 256), color=(100, 150, 200))
    
    # Create source color profile
    source_profile = {
        'average_color': (120, 160, 180),
        'dominant_colors': [(120, 160, 180)]
    }
    
    calibrated, delta_e = calibrator.calibrate(test_image, source_profile)
    
    assert calibrated.size == test_image.size
    assert isinstance(delta_e, float)
    assert delta_e >= 0
    print(f"✓ Color calibration test passed (ΔE: {delta_e:.2f})")

def test_postprocessing():
    """Test post-processing."""
    print("\nTesting post-processing...")
    from postprocessing import ImagePostprocessor
    
    postprocessor = ImagePostprocessor()
    
    # Create test image
    test_image = Image.new('RGB', (1024, 1024), color='blue')
    
    # Create source color profile
    source_profile = {
        'average_color': (0, 0, 255),
        'dominant_colors': [(0, 0, 255)]
    }
    
    result = postprocessor.postprocess(
        test_image,
        source_profile,
        output_resolution='512x512',
        output_format='jpg'
    )
    
    assert result['result_image'].size == (512, 512)
    assert result['thumbnail'].size[0] <= 256
    assert result['thumbnail'].size[1] <= 256
    assert 'delta_e' in result
    print("✓ Post-processing test passed")

def main():
    """Run all tests."""
    print("=" * 60)
    print("Worker Component Tests")
    print("=" * 60)
    
    try:
        test_config()
        test_preprocessing()
        test_prompt_builder()
        test_generation()
        test_color_calibration()
        test_postprocessing()
        
        print("\n" + "=" * 60)
        print("All tests passed! ✓")
        print("=" * 60)
        
    except Exception as e:
        print(f"\n✗ Test failed: {e}")
        import traceback
        traceback.print_exc()
        sys.exit(1)

if __name__ == "__main__":
    main()
