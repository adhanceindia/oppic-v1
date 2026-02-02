# Test Data Directory

This directory should contain sample product images for load testing.

## Required Test Images

Add 10-20 sample product images in various sizes:

### Small Images (512x512, ~500KB)
- `sample-product-small-1.jpg`
- `sample-product-small-2.jpg`
- `sample-product-small-3.jpg`

### Medium Images (1024x1024, ~2MB)
- `sample-product-medium-1.jpg`
- `sample-product-medium-2.jpg`
- `sample-product-medium-3.jpg`

### Large Images (2048x2048, ~5MB)
- `sample-product-large-1.jpg`
- `sample-product-large-2.jpg`
- `sample-product-large-3.jpg`

## Image Requirements

- **Formats**: JPG, PNG
- **Content**: Fashion products (clothing, accessories)
- **Quality**: High-quality product photography
- **Background**: Preferably white or neutral background
- **Size Range**: 500KB to 5MB

## Usage

These images are used by load test scripts to simulate real user uploads. The test scripts will randomly select images from this directory during load testing.

## Adding Images

1. Obtain sample product images (ensure you have rights to use them)
2. Resize to appropriate dimensions
3. Save in this directory with descriptive names
4. Update load test scripts if needed to reference new images

## Note

Do not commit actual product images to the repository if they contain proprietary or copyrighted content. Use placeholder images or images with appropriate licenses for testing purposes.
