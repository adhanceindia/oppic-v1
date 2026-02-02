# Manual QA Testing - Quick Start Guide

## Overview

This guide helps you quickly set up and execute manual QA testing for the oppic.io MVP (Task 21.3).

## Prerequisites

Before starting manual QA testing, ensure:

1. ✅ Development environment is running
2. ✅ Database migrations are applied
3. ✅ Test data is seeded
4. ✅ Environment variables are configured
5. ✅ All previous tasks (21.1, 21.2) are completed

## Quick Setup

### 1. Start the Development Server

```bash
cd oppic-app
npm run dev
```

The application should be available at: http://localhost:3000

### 2. Verify Environment

Check that these services are accessible:
- ✅ Next.js app: http://localhost:3000
- ✅ Supabase: Check `.env.local` for connection
- ✅ Stripe: Test mode enabled
- ✅ Sentry: Error tracking configured
- ✅ PostHog: Analytics configured

### 3. Create Test Accounts

Create at least 2 test accounts for testing:

**Test Account 1:**
- Email: qa-test1@oppic.io
- Password: TestPass123!
- Purpose: Primary testing account

**Test Account 2:**
- Email: qa-test2@oppic.io
- Password: TestPass123!
- Purpose: Secondary account for multi-user testing

### 4. Prepare Test Assets

Gather test images for upload testing:
- ✅ Valid JPG (< 10MB, > 512x512)
- ✅ Valid PNG (< 10MB, > 512x512)
- ✅ Valid HEIC (< 10MB, > 512x512)
- ✅ Invalid GIF (for error testing)
- ✅ Oversized file (> 10MB, for error testing)
- ✅ Undersized image (< 512x512, for error testing)

## Testing Workflow

### Phase 1: Desktop Browser Testing (2-3 hours)

1. **Chrome Testing** (1 hour)
   - Open `MANUAL_QA_TESTING_CHECKLIST.md`
   - Complete Section 1.1 (Chrome tests)
   - Document all issues found

2. **Firefox Testing** (45 minutes)
   - Complete Section 1.2 (Firefox tests)
   - Compare with Chrome results
   - Document browser-specific issues

3. **Safari Testing** (45 minutes)
   - Complete Section 1.3 (Safari tests)
   - Test HEIC upload (Safari-specific)
   - Document browser-specific issues

### Phase 2: Mobile Device Testing (2-3 hours)

1. **iOS Testing** (1.5 hours)
   - Use real iPhone or iOS Simulator
   - Complete Section 2.1 (iOS tests)
   - Test camera upload feature
   - Document mobile-specific issues

2. **Android Testing** (1.5 hours)
   - Use real Android device or emulator
   - Complete Section 2.2 (Android tests)
   - Test camera upload feature
   - Document mobile-specific issues

### Phase 3: Error Scenarios (1-2 hours)

1. **Authentication Errors** (20 minutes)
   - Test invalid credentials
   - Test account lockout
   - Test session management

2. **Upload Errors** (20 minutes)
   - Test file validation errors
   - Test upload failures
   - Test network interruptions

3. **Generation Errors** (20 minutes)
   - Test insufficient credits
   - Test generation failures
   - Test timeout scenarios

4. **Payment Errors** (20 minutes)
   - Test Stripe errors
   - Test payment flow interruptions

5. **Edge Cases** (20 minutes)
   - Test boundary values
   - Test concurrent operations
   - Test data integrity

### Phase 4: UI/UX Verification (1 hour)

1. **Visual Design** (30 minutes)
   - Verify typography
   - Verify colors
   - Verify spacing & layout
   - Verify components

2. **User Experience** (30 minutes)
   - Test navigation
   - Test feedback & confirmation
   - Test workflow efficiency
   - Basic accessibility testing

### Phase 5: Critical User Flows (1 hour)

Test these end-to-end flows:
1. New user onboarding (10 minutes)
2. First image generation (15 minutes)
3. Credit purchase (15 minutes)
4. Regeneration (10 minutes)
5. Batch download (10 minutes)

## Testing Tools

### Browser DevTools

**Chrome DevTools:**
```
F12 or Cmd+Option+I (Mac) / Ctrl+Shift+I (Windows)
```

**Useful Panels:**
- Console: Check for JavaScript errors
- Network: Monitor API requests
- Application: Check localStorage, cookies
- Performance: Measure page load times
- Lighthouse: Run performance audits

### Mobile Testing

**iOS Simulator (Mac only):**
```bash
# Open Xcode
# Go to Xcode > Open Developer Tool > Simulator
# Navigate to http://localhost:3000 in Safari
```

**Android Emulator:**
```bash
# Open Android Studio
# Go to Tools > AVD Manager
# Start an emulator
# Navigate to http://10.0.2.2:3000 in Chrome
```

**Real Device Testing:**
```bash
# Find your local IP address
# Mac: ifconfig | grep "inet "
# Windows: ipconfig

# Access from mobile device:
# http://[YOUR_IP]:3000
```

### Network Simulation

**Chrome DevTools Network Throttling:**
1. Open DevTools (F12)
2. Go to Network tab
3. Select throttling profile (Fast 3G, Slow 3G, Offline)

### Responsive Design Testing

**Chrome DevTools Device Mode:**
```
Cmd+Shift+M (Mac) / Ctrl+Shift+M (Windows)
```

Test these viewports:
- iPhone 12 Pro (390x844)
- iPhone SE (375x667)
- iPad (768x1024)
- Desktop (1920x1080)

## Common Test Scenarios

### Scenario 1: Happy Path - First Generation

```
1. Sign up with email/password
2. Verify 5 free credits awarded
3. Skip onboarding tutorial
4. Upload a product image (JPG, 2MB, 1024x1024)
5. Select "Asian Female Athletic" model
6. Select "Standing Front" pose
7. Select "Studio White" environment
8. Select "Soft Studio" lighting
9. Click "Generate"
10. Wait for generation to complete
11. Verify generated image displays
12. Verify credit balance = 4
13. Download image as JPG 2048x2048
14. Verify download completes
```

### Scenario 2: Error Handling - Insufficient Credits

```
1. Login with account that has 0 credits
2. Upload a product image
3. Select model and pose
4. Click "Generate"
5. Verify error message: "Insufficient credits"
6. Verify purchase credits prompt displays
7. Click "Purchase Credits"
8. Verify redirected to credit purchase page
```

### Scenario 3: Mobile Upload - Camera Capture

```
1. Open app on mobile device
2. Login to account
3. Navigate to upload page
4. Click upload button
5. Select "Take Photo" option
6. Capture photo with camera
7. Verify photo uploads successfully
8. Verify preview displays
9. Continue with generation flow
```

## Stripe Test Cards

Use these test cards in Stripe test mode:

**Successful Payment:**
```
Card Number: 4242 4242 4242 4242
Expiry: Any future date
CVC: Any 3 digits
ZIP: Any 5 digits
```

**Declined Card:**
```
Card Number: 4000 0000 0000 0002
```

**Insufficient Funds:**
```
Card Number: 4000 0000 0000 9995
```

**More test cards:** https://stripe.com/docs/testing

## Issue Reporting Template

When you find an issue, document it using this template:

```markdown
### Issue #[Number]

**Severity:** Critical / High / Medium / Low

**Browser/Device:** [Chrome 120 / iPhone 14 iOS 17 / etc.]

**Steps to Reproduce:**
1. Step 1
2. Step 2
3. Step 3

**Expected Behavior:**
[What should happen]

**Actual Behavior:**
[What actually happens]

**Screenshots:**
[Attach screenshots if applicable]

**Console Errors:**
[Copy any console errors]

**Additional Notes:**
[Any other relevant information]
```

## Checklist Progress Tracking

Track your progress through the checklist:

- [ ] Phase 1: Desktop Browser Testing
  - [ ] Chrome
  - [ ] Firefox
  - [ ] Safari
- [ ] Phase 2: Mobile Device Testing
  - [ ] iOS
  - [ ] Android
- [ ] Phase 3: Error Scenarios
- [ ] Phase 4: UI/UX Verification
- [ ] Phase 5: Critical User Flows
- [ ] Document all issues found
- [ ] Complete test summary
- [ ] Get sign-off

## Tips for Effective Testing

1. **Test Systematically:** Follow the checklist in order
2. **Document Everything:** Take screenshots of issues
3. **Test Edge Cases:** Don't just test the happy path
4. **Use Real Data:** Test with realistic product images
5. **Test Slowly:** Take time to observe behavior
6. **Clear Cache:** Clear browser cache between tests
7. **Test Incognito:** Use incognito/private mode
8. **Check Console:** Always check browser console for errors
9. **Test Accessibility:** Try keyboard navigation
10. **Think Like a User:** Test from user's perspective

## Performance Benchmarks

Target performance metrics to verify:

- **Page Load:** <3 seconds (75th percentile)
- **API Response:** <800ms (95th percentile)
- **Upload:** <5 seconds (5MB file)
- **Generation:** <3 minutes (90th percentile)
- **Download:** <2 seconds to initiate

Use Chrome DevTools Lighthouse to measure:
```
1. Open DevTools (F12)
2. Go to Lighthouse tab
3. Select categories: Performance, Accessibility, Best Practices, SEO
4. Click "Generate report"
5. Review scores (target: >90 for all)
```

## Accessibility Quick Checks

Basic accessibility tests:

1. **Keyboard Navigation:**
   - Tab through all interactive elements
   - Verify focus indicators are visible
   - Test Enter/Space on buttons

2. **Screen Reader (Basic):**
   - Mac: Enable VoiceOver (Cmd+F5)
   - Windows: Enable Narrator (Win+Ctrl+Enter)
   - Navigate through key pages

3. **Color Contrast:**
   - Use Chrome DevTools Lighthouse
   - Check contrast ratios meet WCAG AA

4. **Alt Text:**
   - Inspect images in DevTools
   - Verify alt attributes present

## Completion Criteria

Manual QA testing is complete when:

✅ All browser tests completed (Chrome, Firefox, Safari)
✅ All mobile tests completed (iOS, Android)
✅ All error scenarios tested
✅ UI/UX verification completed
✅ All critical user flows tested
✅ All issues documented
✅ Test summary completed
✅ Sign-off obtained

## Next Steps

After completing manual QA testing:

1. Review all documented issues
2. Prioritize issues (Critical, High, Medium, Low)
3. Create bug tickets for issues
4. Discuss with development team
5. Retest after fixes
6. Update test summary
7. Get final sign-off

## Support

If you encounter issues during testing:

- Check console for errors
- Review Sentry for logged errors
- Check PostHog for analytics
- Review application logs
- Contact development team

---

**Ready to start testing?**

1. Open `MANUAL_QA_TESTING_CHECKLIST.md`
2. Start with Section 1.1 (Chrome Testing)
3. Work through each section systematically
4. Document all findings
5. Complete test summary

Good luck with testing! 🚀
