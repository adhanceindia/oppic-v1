# Manual QA Testing Checklist - Task 21.3

**Date:** $(date)  
**Tester:** [Your Name]  
**Build Version:** MVP Phase 1  
**Environment:** [Development/Staging/Production]

## Overview

This document provides a comprehensive manual QA testing checklist for the oppic.io MVP. The testing covers:
- ✅ Browser compatibility (Chrome, Firefox, Safari)
- ✅ Mobile device testing (iOS, Android)
- ✅ Error scenarios and edge cases
- ✅ UI/UX design specification verification

**Testing Status Legend:**
- ✅ Pass
- ❌ Fail
- ⚠️ Warning/Issue
- ⏭️ Skipped
- 🔄 In Progress

---

## 1. Browser Compatibility Testing

### 1.1 Chrome (Latest Version)

**Test Environment:**
- Browser: Chrome [Version]
- OS: [Windows/macOS/Linux]
- Screen Resolution: [Resolution]

#### Authentication & Onboarding
- [ ] Sign up with email/password
- [ ] Sign up with Google OAuth
- [ ] Login with email/password
- [ ] Login with Google OAuth
- [ ] Logout functionality
- [ ] Password validation (8+ chars, 1 number, 1 special char)
- [ ] Email verification flow
- [ ] Onboarding tutorial displays correctly
- [ ] Tutorial can be skipped
- [ ] 5 free credits awarded on signup

#### Image Upload
- [ ] Drag-and-drop upload works
- [ ] Click-to-upload works
- [ ] JPG upload accepted
- [ ] PNG upload accepted
- [ ] HEIC upload accepted
- [ ] File >10MB rejected with error message
- [ ] Image <512x512 rejected with error message
- [ ] Preview thumbnail displays within 2 seconds
- [ ] Upload progress indicator works
- [ ] Multiple uploads work correctly

#### Model Selection
- [ ] Model library displays 8 models
- [ ] Model cards display correctly
- [ ] Model hover shows sample images
- [ ] Gender filter works
- [ ] Ethnicity filter works
- [ ] Body type filter works
- [ ] Age range filter works
- [ ] Model selection highlights correctly
- [ ] "Random" option works

#### Pose & Settings Selection
- [ ] Pose selector displays 6+ poses per model
- [ ] Pose preview images load correctly
- [ ] Environment options display (studio white, outdoor, lifestyle interior)
- [ ] Lighting options display (soft studio, dramatic, natural)
- [ ] Tooltips display on hover
- [ ] Default selections are pre-selected

#### Generation Flow
- [ ] "Generate" button initiates generation
- [ ] Status updates display (queued, processing, completed)
- [ ] Progress bar displays with estimated time
- [ ] Generation completes within 3 minutes
- [ ] Generated image displays in preview
- [ ] Credit balance decreases by 1
- [ ] Insufficient credits shows purchase prompt
- [ ] In-app notification on completion
- [ ] Failed generation shows error with retry option

#### Download Functionality
- [ ] Download button works
- [ ] Format options display (JPG, PNG, WebP)
- [ ] Resolution options display (1024x1024, 2048x2048, 4096x4096)
- [ ] Download initiates within 2 seconds
- [ ] Filename includes product name
- [ ] Batch download creates ZIP file
- [ ] Downloaded files are valid and openable

#### Generation History
- [ ] History displays all user's generations
- [ ] Gallery view displays correctly
- [ ] Sort by date works
- [ ] Sort by product works
- [ ] Sort by model works
- [ ] Filter by date range works
- [ ] Filter by category works
- [ ] Filter by model works
- [ ] Search by product name works
- [ ] Search by generation ID works
- [ ] Infinite scroll loads 20 per page
- [ ] Full-screen view works
- [ ] Metadata displays correctly
- [ ] Bulk delete works
- [ ] Bulk download works

#### Credit System
- [ ] Credit balance displays in header
- [ ] Low credit warning (<3 credits) displays
- [ ] Credit packages display correctly
- [ ] Subscription plans display correctly
- [ ] Stripe checkout redirects correctly
- [ ] Payment success adds credits immediately
- [ ] Transaction history displays all transactions
- [ ] Confirmation email received

#### Regeneration
- [ ] "Regenerate" button displays
- [ ] First regeneration is free
- [ ] Subsequent regenerations cost 1 credit
- [ ] Side-by-side comparison displays
- [ ] Free regeneration status displays
- [ ] Parameters preserved from original

#### UI/UX Elements
- [ ] Navigation menu works
- [ ] Header displays correctly
- [ ] Footer displays correctly
- [ ] Buttons have correct styling
- [ ] Forms have proper validation
- [ ] Loading spinners display
- [ ] Toast notifications work
- [ ] Modals display correctly
- [ ] Tooltips display on hover
- [ ] Error boundaries catch errors

**Chrome Testing Notes:**
```
[Add any issues, bugs, or observations here]
```

---

### 1.2 Firefox (Latest Version)

**Test Environment:**
- Browser: Firefox [Version]
- OS: [Windows/macOS/Linux]
- Screen Resolution: [Resolution]

#### Core Functionality Tests
- [ ] Repeat all tests from Chrome section above
- [ ] Verify CSS rendering matches Chrome
- [ ] Check for Firefox-specific console errors
- [ ] Test file upload with Firefox file picker
- [ ] Verify OAuth popup behavior
- [ ] Check WebP image support

**Firefox Testing Notes:**
```
[Add any issues, bugs, or observations here]
```

---

### 1.3 Safari (Latest Version)

**Test Environment:**
- Browser: Safari [Version]
- OS: macOS [Version]
- Screen Resolution: [Resolution]

#### Core Functionality Tests
- [ ] Repeat all tests from Chrome section above
- [ ] Verify HEIC file upload works (Safari-specific)
- [ ] Check for Safari-specific CSS issues
- [ ] Test with Safari's privacy features enabled
- [ ] Verify cookie handling
- [ ] Check localStorage/sessionStorage
- [ ] Test with Safari's content blockers

**Safari Testing Notes:**
```
[Add any issues, bugs, or observations here]
```

---

## 2. Mobile Device Testing

### 2.1 iOS Testing (iPhone)

**Test Environment:**
- Device: iPhone [Model]
- iOS Version: [Version]
- Browser: Safari
- Screen Size: [Size]

#### Responsive Layout
- [ ] Layout adapts to mobile screen (<768px)
- [ ] All text is readable without zooming
- [ ] Images scale appropriately
- [ ] No horizontal scrolling
- [ ] Navigation menu is mobile-optimized
- [ ] Header displays correctly
- [ ] Footer displays correctly

#### Touch Interactions
- [ ] All buttons are tappable (44x44px minimum)
- [ ] Tap targets don't overlap
- [ ] Swipe gestures work (if applicable)
- [ ] Pinch-to-zoom works on images
- [ ] Scroll performance is smooth
- [ ] No accidental taps

#### Mobile-Specific Features
- [ ] Camera capture for upload works
- [ ] Photo library access works
- [ ] Image optimization for mobile
- [ ] Mobile navigation menu works
- [ ] Pull-to-refresh (if applicable)

#### Core Functionality on Mobile
- [ ] Sign up/login works
- [ ] Image upload from camera works
- [ ] Image upload from photo library works
- [ ] Model selection works
- [ ] Pose selection works
- [ ] Generation flow works
- [ ] Download works
- [ ] History gallery displays (2 columns)
- [ ] Credit purchase works
- [ ] All forms are usable

#### Performance on Mobile
- [ ] Page load time <3 seconds
- [ ] Images load progressively
- [ ] No layout shifts during load
- [ ] Smooth scrolling
- [ ] No memory issues

**iOS Testing Notes:**
```
[Add any issues, bugs, or observations here]
```

---

### 2.2 Android Testing

**Test Environment:**
- Device: [Android Device Model]
- Android Version: [Version]
- Browser: Chrome
- Screen Size: [Size]

#### Responsive Layout
- [ ] Layout adapts to mobile screen (<768px)
- [ ] All text is readable without zooming
- [ ] Images scale appropriately
- [ ] No horizontal scrolling
- [ ] Navigation menu is mobile-optimized

#### Touch Interactions
- [ ] All buttons are tappable (44x44px minimum)
- [ ] Tap targets don't overlap
- [ ] Swipe gestures work (if applicable)
- [ ] Pinch-to-zoom works on images
- [ ] Scroll performance is smooth

#### Mobile-Specific Features
- [ ] Camera capture for upload works
- [ ] Gallery access works
- [ ] Image optimization for mobile
- [ ] Mobile navigation menu works

#### Core Functionality on Mobile
- [ ] Sign up/login works
- [ ] Image upload from camera works
- [ ] Image upload from gallery works
- [ ] Model selection works
- [ ] Pose selection works
- [ ] Generation flow works
- [ ] Download works
- [ ] History gallery displays (2 columns)
- [ ] Credit purchase works
- [ ] All forms are usable

**Android Testing Notes:**
```
[Add any issues, bugs, or observations here]
```

---

## 3. Error Scenarios and Edge Cases

### 3.1 Authentication Errors

#### Invalid Credentials
- [ ] Wrong password shows error message
- [ ] Non-existent email shows error message
- [ ] Error messages are user-friendly
- [ ] No sensitive information leaked in errors

#### Account Lockout
- [ ] 5 failed login attempts locks account
- [ ] Lockout lasts 15 minutes
- [ ] Appropriate error message displayed
- [ ] User can recover after lockout period

#### Session Management
- [ ] Expired session redirects to login
- [ ] Session persists across page refreshes
- [ ] Logout clears session completely
- [ ] Multiple tabs handle session correctly

**Test Results:**
```
[Document test results here]
```

---

### 3.2 Upload Errors

#### File Validation Errors
- [ ] GIF file rejected with clear error
- [ ] BMP file rejected with clear error
- [ ] File >10MB rejected with size in error
- [ ] Image <512x512 rejected with dimensions in error
- [ ] Corrupted file rejected with error
- [ ] Non-image file rejected with error

#### Upload Failures
- [ ] Network interruption during upload handled
- [ ] Retry option available on failure
- [ ] Partial uploads cleaned up
- [ ] Error message explains issue

**Test Results:**
```
[Document test results here]
```

---

### 3.3 Generation Errors

#### Insufficient Credits
- [ ] Generation blocked when credits = 0
- [ ] Error message explains insufficient credits
- [ ] Purchase credits prompt displayed
- [ ] Credit balance displayed in error

#### Generation Failures
- [ ] AI pipeline failure shows error
- [ ] Retry button available
- [ ] Credits not deducted on failure
- [ ] Error logged to Sentry
- [ ] User-friendly error message

#### Timeout Scenarios
- [ ] Generation timeout handled gracefully
- [ ] Status updates stop appropriately
- [ ] User can retry after timeout
- [ ] Timeout error message clear

**Test Results:**
```
[Document test results here]
```

---

### 3.4 Payment Errors

#### Stripe Errors
- [ ] Declined card shows error
- [ ] Insufficient funds shows error
- [ ] Invalid card number shows error
- [ ] Expired card shows error
- [ ] Error messages are user-friendly
- [ ] User can update payment method

#### Payment Flow Interruptions
- [ ] Closing checkout window handled
- [ ] Network failure during payment handled
- [ ] Webhook failure handled gracefully
- [ ] Credits not added on failed payment

**Test Results:**
```
[Document test results here]
```

---

### 3.5 Edge Cases

#### Boundary Values
- [ ] File exactly 10MB uploads successfully
- [ ] File 10MB + 1 byte rejected
- [ ] Image exactly 512x512 uploads successfully
- [ ] Image 511x511 rejected
- [ ] Credit balance = 0 prevents generation
- [ ] Credit balance = 1 allows generation

#### Concurrent Operations
- [ ] Multiple uploads simultaneously
- [ ] Multiple generations simultaneously
- [ ] Concurrent credit purchases
- [ ] Race conditions handled (credit deduction)

#### Data Integrity
- [ ] Special characters in product name handled
- [ ] Very long product names handled
- [ ] Unicode characters in names handled
- [ ] SQL injection attempts blocked
- [ ] XSS attempts blocked

#### Network Conditions
- [ ] Slow network (3G) tested
- [ ] Intermittent connectivity handled
- [ ] Offline mode shows appropriate message
- [ ] Recovery after network restoration

**Test Results:**
```
[Document test results here]
```

---

## 4. UI/UX Design Verification

### 4.1 Visual Design

#### Typography
- [ ] Font families match design specs
- [ ] Font sizes match design specs
- [ ] Font weights match design specs
- [ ] Line heights are appropriate
- [ ] Text is readable on all backgrounds

#### Colors
- [ ] Primary colors match design
- [ ] Secondary colors match design
- [ ] Error states use correct colors
- [ ] Success states use correct colors
- [ ] Warning states use correct colors
- [ ] Contrast ratios meet WCAG AA standards

#### Spacing & Layout
- [ ] Padding matches design specs
- [ ] Margins match design specs
- [ ] Grid system consistent
- [ ] Alignment is precise
- [ ] White space used effectively

#### Components
- [ ] Buttons match design specs
- [ ] Input fields match design specs
- [ ] Cards match design specs
- [ ] Modals match design specs
- [ ] Tooltips match design specs
- [ ] Loading spinners match design specs

**Design Verification Notes:**
```
[Document any design discrepancies here]
```

---

### 4.2 User Experience

#### Navigation
- [ ] Navigation is intuitive
- [ ] User can find all features easily
- [ ] Breadcrumbs (if applicable) work
- [ ] Back button behavior is correct
- [ ] Deep linking works

#### Feedback & Confirmation
- [ ] Success messages display for actions
- [ ] Error messages are helpful
- [ ] Loading states are clear
- [ ] Progress indicators are accurate
- [ ] Confirmation dialogs for destructive actions

#### Workflow Efficiency
- [ ] Upload → Select → Generate flow is smooth
- [ ] Minimal clicks required for common tasks
- [ ] Default selections speed up workflow
- [ ] Keyboard shortcuts work (if applicable)
- [ ] Form auto-fill works

#### Accessibility
- [ ] Keyboard navigation works
- [ ] Tab order is logical
- [ ] Focus indicators visible
- [ ] Alt text on images
- [ ] ARIA labels present
- [ ] Screen reader compatible (basic test)

**UX Notes:**
```
[Document UX observations and suggestions here]
```

---

## 5. Performance Testing

### 5.1 Page Load Performance

- [ ] Homepage loads in <3 seconds
- [ ] Dashboard loads in <3 seconds
- [ ] Model library loads in <2 seconds
- [ ] Generation history loads in <3 seconds
- [ ] No layout shifts during load (CLS)
- [ ] Images load progressively
- [ ] Fonts load without FOIT/FOUT

### 5.2 API Performance

- [ ] API responses <800ms (P95)
- [ ] Upload completes in <5 seconds (5MB file)
- [ ] Generation status polling works smoothly
- [ ] No rate limiting issues during normal use
- [ ] Database queries are fast

### 5.3 Resource Usage

- [ ] Memory usage is reasonable
- [ ] No memory leaks during extended use
- [ ] CPU usage is acceptable
- [ ] Network requests are optimized
- [ ] Images are properly compressed

**Performance Notes:**
```
[Document performance observations here]
```

---

## 6. Security Testing

### 6.1 Authentication Security

- [ ] Passwords are not visible in network requests
- [ ] JWT tokens are stored securely
- [ ] Session timeout works
- [ ] CSRF protection works
- [ ] XSS attempts are blocked

### 6.2 Data Security

- [ ] User can only see their own data
- [ ] Row-level security prevents data leaks
- [ ] Signed URLs expire after 1 hour
- [ ] Sensitive data is encrypted
- [ ] API keys not exposed in client

### 6.3 Input Validation

- [ ] All inputs are validated server-side
- [ ] SQL injection attempts blocked
- [ ] File upload validation works
- [ ] Rate limiting prevents abuse

**Security Notes:**
```
[Document security observations here]
```

---

## 7. Integration Testing

### 7.1 Third-Party Integrations

#### Supabase
- [ ] Authentication works
- [ ] Database queries work
- [ ] Storage uploads work
- [ ] Storage downloads work
- [ ] RLS policies enforced

#### Stripe
- [ ] Checkout session creation works
- [ ] Payment processing works
- [ ] Webhook handling works
- [ ] Credit addition works
- [ ] Receipt emails sent

#### Sentry
- [ ] Errors are logged
- [ ] Error grouping works
- [ ] Source maps work
- [ ] Alerts are sent

#### PostHog
- [ ] Events are tracked
- [ ] User identification works
- [ ] Funnels work
- [ ] Analytics display

**Integration Notes:**
```
[Document integration observations here]
```

---

## 8. Critical User Flows (End-to-End)

### 8.1 New User Onboarding Flow
**Steps:**
1. [ ] Visit homepage
2. [ ] Click "Sign Up"
3. [ ] Complete registration
4. [ ] Verify email (if required)
5. [ ] View onboarding tutorial
6. [ ] Skip or complete tutorial
7. [ ] See 5 free credits in account
8. [ ] Redirected to dashboard

**Result:** ✅ Pass / ❌ Fail  
**Notes:**
```
[Add notes here]
```

---

### 8.2 First Image Generation Flow
**Steps:**
1. [ ] Login to account
2. [ ] Navigate to upload page
3. [ ] Upload product image
4. [ ] See preview thumbnail
5. [ ] Select AI model
6. [ ] Select pose
7. [ ] Select environment and lighting
8. [ ] Click "Generate"
9. [ ] See status updates
10. [ ] Generation completes
11. [ ] View generated image
12. [ ] Credit balance decreased by 1

**Result:** ✅ Pass / ❌ Fail  
**Notes:**
```
[Add notes here]
```

---

### 8.3 Credit Purchase Flow
**Steps:**
1. [ ] Login to account
2. [ ] Navigate to credits page
3. [ ] Select credit package
4. [ ] Click "Purchase"
5. [ ] Redirected to Stripe checkout
6. [ ] Enter payment details
7. [ ] Complete payment
8. [ ] Redirected back to app
9. [ ] Credits added immediately
10. [ ] Confirmation email received

**Result:** ✅ Pass / ❌ Fail  
**Notes:**
```
[Add notes here]
```

---

### 8.4 Regeneration Flow
**Steps:**
1. [ ] Login to account
2. [ ] Navigate to generation history
3. [ ] Select a generated image
4. [ ] Click "Regenerate"
5. [ ] First regeneration is free
6. [ ] See side-by-side comparison
7. [ ] Regenerate again
8. [ ] Second regeneration costs 1 credit
9. [ ] Credit balance updated

**Result:** ✅ Pass / ❌ Fail  
**Notes:**
```
[Add notes here]
```

---

### 8.5 Batch Download Flow
**Steps:**
1. [ ] Login to account
2. [ ] Navigate to generation history
3. [ ] Select multiple images
4. [ ] Click "Batch Download"
5. [ ] ZIP file downloads
6. [ ] ZIP contains all selected images
7. [ ] Images are valid and openable

**Result:** ✅ Pass / ❌ Fail  
**Notes:**
```
[Add notes here]
```

---

## 9. Regression Testing

### 9.1 Previously Fixed Bugs
- [ ] [Bug #1 description] - Verified fixed
- [ ] [Bug #2 description] - Verified fixed
- [ ] [Bug #3 description] - Verified fixed

### 9.2 Known Issues
- [ ] [Known issue #1] - Still present / Fixed
- [ ] [Known issue #2] - Still present / Fixed

**Regression Notes:**
```
[Document regression test results here]
```

---

## 10. Test Summary

### 10.1 Overall Results

**Browser Compatibility:**
- Chrome: ✅ Pass / ❌ Fail / 🔄 In Progress
- Firefox: ✅ Pass / ❌ Fail / 🔄 In Progress
- Safari: ✅ Pass / ❌ Fail / 🔄 In Progress

**Mobile Compatibility:**
- iOS: ✅ Pass / ❌ Fail / 🔄 In Progress
- Android: ✅ Pass / ❌ Fail / 🔄 In Progress

**Error Handling:** ✅ Pass / ❌ Fail / 🔄 In Progress

**UI/UX Verification:** ✅ Pass / ❌ Fail / 🔄 In Progress

---

### 10.2 Critical Issues Found

| Issue # | Severity | Description | Browser/Device | Status |
|---------|----------|-------------|----------------|--------|
| 1       | High     | [Description] | [Browser]    | Open   |
| 2       | Medium   | [Description] | [Browser]    | Open   |
| 3       | Low      | [Description] | [Browser]    | Open   |

---

### 10.3 Recommendations

**High Priority:**
1. [Recommendation 1]
2. [Recommendation 2]

**Medium Priority:**
1. [Recommendation 1]
2. [Recommendation 2]

**Low Priority:**
1. [Recommendation 1]
2. [Recommendation 2]

---

### 10.4 Sign-Off

**QA Tester:** [Name]  
**Date:** [Date]  
**Status:** ✅ Approved for Release / ❌ Requires Fixes / ⚠️ Approved with Known Issues

**Notes:**
```
[Final notes and comments]
```

---

## Appendix A: Test Data

### Test Accounts
- Email: test1@oppic.io / Password: [Password]
- Email: test2@oppic.io / Password: [Password]

### Test Images
- Product Image 1: [Path/URL]
- Product Image 2: [Path/URL]
- Product Image 3: [Path/URL]

### Test Credit Cards (Stripe Test Mode)
- Success: 4242 4242 4242 4242
- Decline: 4000 0000 0000 0002
- Insufficient Funds: 4000 0000 0000 9995

---

## Appendix B: Testing Tools

- Browser DevTools (Chrome, Firefox, Safari)
- Lighthouse (Performance, Accessibility, SEO)
- BrowserStack (Cross-browser testing)
- Charles Proxy (Network debugging)
- Postman (API testing)
- Sentry (Error monitoring)
- PostHog (Analytics verification)

---

## Appendix C: Environment Details

**Development Environment:**
- URL: http://localhost:3000
- Database: Supabase (Development)
- Storage: Supabase Storage (Development)
- Stripe: Test Mode

**Staging Environment:**
- URL: [Staging URL]
- Database: Supabase (Staging)
- Storage: Supabase Storage (Staging)
- Stripe: Test Mode

**Production Environment:**
- URL: [Production URL]
- Database: Supabase (Production)
- Storage: Supabase Storage (Production)
- Stripe: Live Mode

---

**End of Manual QA Testing Checklist**
