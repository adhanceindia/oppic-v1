# Mobile Features Quick Reference

## Overview

This guide provides quick reference for using the mobile-specific features implemented in Task 17.2.

## Mobile Camera Capture

### Usage

The `ImageUploader` component automatically detects mobile devices and shows a camera capture button.

```tsx
import { ImageUploader } from '@/components/upload'

<ImageUploader
  onUploadComplete={(result) => {
    console.log('Image uploaded:', result.uploadId)
  }}
/>
```

### Features

- **Automatic Detection**: Shows camera button only on mobile (<768px)
- **Native Camera**: Uses device's native camera app
- **Seamless Integration**: Same upload flow as file selection
- **Touch-Friendly**: 48px button height for easy tapping

### Browser Support

- ✅ iOS Safari (iOS 11+)
- ✅ Chrome Mobile (Android 5+)
- ✅ Samsung Internet
- ⚠️ Requires HTTPS in production

## Image Optimization

### Basic Usage

```tsx
import { OptimizedImage } from '@/components/ui/optimized-image'

<OptimizedImage
  src={imageUrl}
  alt="Product image"
  width={512}
  height={512}
  lazy={true}
/>
```

### Props

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `src` | string | required | Image URL |
| `alt` | string | required | Alt text |
| `width` | number | optional | Image width |
| `height` | number | optional | Image height |
| `priority` | boolean | false | Load immediately (above fold) |
| `lazy` | boolean | true | Lazy load (below fold) |
| `className` | string | optional | Additional CSS classes |
| `onLoad` | function | optional | Callback when loaded |
| `onError` | function | optional | Callback on error |

### Utility Functions

```tsx
import {
  isMobileDevice,
  isSlowConnection,
  getOptimalImageQuality,
  buildOptimizedImageUrl,
  setupLazyLoading,
} from '@/lib/image-optimization'

// Check if mobile
if (isMobileDevice()) {
  console.log('Mobile device')
}

// Check connection speed
if (isSlowConnection()) {
  console.log('Slow connection detected')
}

// Get optimal quality
const quality = getOptimalImageQuality() // 'low' | 'medium' | 'high'

// Build optimized URL
const url = buildOptimizedImageUrl(imageUrl, {
  width: 512,
  height: 512,
  quality: 75,
  format: 'webp',
})

// Set up lazy loading for existing images
useEffect(() => {
  const cleanup = setupLazyLoading('img[data-lazy]')
  return cleanup
}, [])
```

### Quality Levels

| Quality | Mobile | Desktop | JPEG Quality |
|---------|--------|---------|--------------|
| Low | 512px | 1024px | 60% |
| Medium | 768px | 1536px | 75% |
| High | 2048px | 2048px | 90% |

### When to Use

**Priority Images (Above Fold):**
```tsx
<OptimizedImage
  src={heroImage}
  alt="Hero"
  priority={true}
  lazy={false}
/>
```

**Lazy Images (Below Fold):**
```tsx
<OptimizedImage
  src={thumbnailUrl}
  alt="Thumbnail"
  lazy={true}
/>
```

## Mobile Navigation

### Usage

```tsx
import { MobileNav } from '@/components/navigation'

<header>
  <div className="flex items-center justify-between">
    <h1>oppic.io</h1>
    <MobileNav onSignOut={handleSignOut} />
  </div>
</header>
```

### Features

- **Hamburger Menu**: Touch-friendly button (44x44px)
- **Slide-out Panel**: Smooth animation from right
- **Active Highlighting**: Shows current page
- **Auto-hide**: Only visible on mobile (<768px)

### Navigation Items

- Dashboard (Home icon)
- Generate (Sparkles icon)
- Models (Image icon)
- Credits (CreditCard icon)
- Account (User icon)

### Customization

The navigation items are defined in the component. To modify:

1. Edit `oppic-app/components/navigation/mobile-nav.tsx`
2. Update the `navItems` array
3. Add/remove items as needed

## Responsive Patterns

### Mobile-First Approach

```tsx
// Mobile: single column, Desktop: 3 columns
<div className="grid grid-cols-1 md:grid-cols-3 gap-3 md:gap-6">

// Mobile: 16px padding, Desktop: 32px padding
<div className="px-4 md:px-8">

// Mobile: text-base, Desktop: text-lg
<p className="text-base md:text-lg">

// Mobile: 44px height, Desktop: 40px height
<Button className="h-11 md:h-10">
```

### Touch Targets

All interactive elements meet 44x44px minimum on mobile:

```tsx
// Buttons
<Button className="h-11 md:h-10">

// Icon buttons
<Button size="icon" className="h-11 w-11 md:h-10 md:w-10">

// Nav items
<button className="min-h-[44px]">
```

### Conditional Rendering

```tsx
// Show only on mobile
<div className="md:hidden">Mobile content</div>

// Show only on desktop
<div className="hidden md:block">Desktop content</div>

// Different text for mobile/desktop
<span className="hidden sm:inline">Desktop text</span>
<span className="sm:hidden">Mobile text</span>
```

## Testing

### Run Tests

```bash
# All mobile feature tests
npm test -- tests/components/mobile-nav.test.tsx
npm test -- tests/lib/image-optimization.test.ts

# Watch mode
npm test -- tests/components/mobile-nav.test.tsx --watch
```

### Test Coverage

- ✅ Mobile navigation (18 tests)
- ✅ Image optimization (32 tests)
- ✅ Camera capture (integrated in ImageUploader)

## Performance Tips

### Image Loading

1. **Use priority for above-fold images**
   ```tsx
   <OptimizedImage priority={true} lazy={false} />
   ```

2. **Lazy load below-fold images**
   ```tsx
   <OptimizedImage lazy={true} />
   ```

3. **Preload critical images**
   ```tsx
   import { preloadImage } from '@/lib/image-optimization'
   
   useEffect(() => {
     preloadImage('/hero-image.jpg')
   }, [])
   ```

### Mobile Navigation

1. **Menu opens in <100ms**
2. **Smooth 60fps animations**
3. **Minimal JavaScript bundle**

## Browser Compatibility

### Camera Capture

| Browser | Support | Notes |
|---------|---------|-------|
| iOS Safari | ✅ | iOS 11+ |
| Chrome Mobile | ✅ | Android 5+ |
| Samsung Internet | ✅ | Latest |
| Desktop Browsers | ❌ | By design |

### Image Optimization

| Feature | Support | Fallback |
|---------|---------|----------|
| WebP | Modern browsers | JPEG |
| Lazy Loading | Modern browsers | Eager load |
| Connection API | Chrome, Edge | Device detection |

### Mobile Navigation

| Browser | Support |
|---------|---------|
| All modern mobile browsers | ✅ |
| iOS Safari | ✅ |
| Chrome Mobile | ✅ |
| Samsung Internet | ✅ |

## Troubleshooting

### Camera Not Working

**Issue**: Camera button doesn't open camera

**Solutions**:
1. Ensure HTTPS in production
2. Check browser permissions
3. Verify mobile device (<768px)
4. Test on actual device (not emulator)

### Images Not Loading

**Issue**: Images fail to load or show error state

**Solutions**:
1. Check image URL is valid
2. Verify CORS headers
3. Check network connection
4. Inspect browser console for errors

### Navigation Not Showing

**Issue**: Mobile navigation doesn't appear

**Solutions**:
1. Verify screen width <768px
2. Check component is imported correctly
3. Ensure `md:hidden` class is present
4. Test responsive breakpoints

## Best Practices

### Camera Capture

✅ **Do:**
- Provide clear instructions
- Show preview before upload
- Handle errors gracefully
- Test on real devices

❌ **Don't:**
- Force camera on desktop
- Skip validation
- Ignore permissions errors

### Image Optimization

✅ **Do:**
- Use priority for hero images
- Lazy load below-fold images
- Provide alt text
- Handle loading states

❌ **Don't:**
- Load full resolution on mobile
- Skip lazy loading
- Ignore slow connections
- Forget error states

### Mobile Navigation

✅ **Do:**
- Keep menu items concise
- Use clear icons
- Highlight active route
- Close menu after navigation

❌ **Don't:**
- Add too many items
- Use small touch targets
- Forget accessibility
- Block content with menu

## Examples

### Complete Mobile Page

```tsx
'use client'

import { useState } from 'react'
import { MobileNav } from '@/components/navigation'
import { OptimizedImage } from '@/components/ui/optimized-image'
import { ImageUploader } from '@/components/upload'

export default function MobilePage() {
  const [uploadedImage, setUploadedImage] = useState<string | null>(null)

  return (
    <div className="min-h-screen">
      {/* Header with mobile nav */}
      <header className="bg-white border-b">
        <div className="max-w-7xl mx-auto px-4 py-3">
          <div className="flex items-center justify-between">
            <h1 className="text-xl font-bold">oppic.io</h1>
            <MobileNav onSignOut={() => console.log('Sign out')} />
          </div>
        </div>
      </header>

      {/* Main content */}
      <main className="max-w-7xl mx-auto px-4 py-6">
        {/* Hero image (priority) */}
        <OptimizedImage
          src="/hero.jpg"
          alt="Hero"
          priority={true}
          lazy={false}
          className="w-full h-64 rounded-lg mb-6"
        />

        {/* Upload section */}
        <div className="mb-6">
          <h2 className="text-lg font-semibold mb-3">Upload Image</h2>
          <ImageUploader
            onUploadComplete={(result) => {
              setUploadedImage(result.previewUrl)
            }}
          />
        </div>

        {/* Gallery (lazy loaded) */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {[1, 2, 3, 4].map((i) => (
            <OptimizedImage
              key={i}
              src={`/gallery/${i}.jpg`}
              alt={`Gallery ${i}`}
              lazy={true}
              className="w-full aspect-square rounded"
            />
          ))}
        </div>
      </main>
    </div>
  )
}
```

## Related Documentation

- [Task 17.2 Implementation Summary](./TASK_17.2_MOBILE_FEATURES_SUMMARY.md)
- [Responsive Layout Implementation](./RESPONSIVE_LAYOUT_IMPLEMENTATION.md)
- [Component Documentation](./components/README.md)

## Support

For issues or questions:
1. Check the troubleshooting section above
2. Review the implementation summary
3. Check browser console for errors
4. Test on actual mobile devices
