# Credit Components

This directory contains the UI components for the credit system in oppic.io.

## Components

### CreditBalance

Displays the user's current credit balance in the header. Shows a warning when credits fall below 3.

**Requirements:** 8.1, 8.2

**Props:**

- `onPurchaseClick?: () => void` - Callback when "Buy Credits" button is clicked
- `className?: string` - Additional CSS classes

**Features:**

- Real-time credit balance display
- Auto-refresh every 30 seconds
- Low balance warning (< 3 credits)
- Visual warning indicators (amber color)
- "Buy Credits" button with conditional styling

**Usage:**

```tsx
import { CreditBalance } from '@/components/credits'

export function Header() {
  return (
    <header>
      <CreditBalance onPurchaseClick={() => router.push('/credits')} />
    </header>
  )
}
```

---

### CreditPurchase

Displays credit packages and subscription plans for purchase. Integrates with Stripe Checkout.

**Requirements:** 8.3, 8.4, 8.5

**Props:**

- `onSuccess?: () => void` - Callback when purchase is successful
- `onCancel?: () => void` - Callback when user cancels

**Features:**

- Toggle between one-time packages and subscriptions
- Three one-time credit packages (Starter, Popular, Pro)
- Two subscription plans (Starter Monthly, Pro Monthly)
- "Most Popular" badge on Popular Pack
- Price per credit calculation
- Stripe Checkout integration
- Loading states during checkout creation
- Error handling and display

**Credit Packages:**

- **Starter Pack:** 10 credits for $8 ($0.80/credit)
- **Popular Pack:** 50 credits for $35 ($0.70/credit) - Most Popular
- **Pro Pack:** 150 credits for $90 ($0.60/credit)

**Subscription Plans:**

- **Starter:** 20 credits/month for $15 ($0.75/credit)
  - Rollover up to 40 credits
  - All AI models and poses
  - Email support
- **Pro:** 75 credits/month for $45 ($0.60/credit)
  - Rollover up to 150 credits
  - All AI models and poses
  - Priority support
  - Early access to new features

**Usage:**

```tsx
import { CreditPurchase } from '@/components/credits'

export function CreditsPage() {
  return (
    <CreditPurchase
      onSuccess={() => {
        toast.success('Credits added successfully!')
        router.push('/dashboard')
      }}
      onCancel={() => router.push('/dashboard')}
    />
  )
}
```

---

### TransactionHistory

Displays the user's credit transaction history, including all purchases and usage events.

**Requirements:** 8.8

**Props:** None

**Features:**

- List of all credit transactions (last 100)
- Transaction type indicators (purchase, usage, refund, bonus, subscription)
- Visual icons for credit additions (green up arrow) and deductions (gray down arrow)
- Formatted dates and times
- Stripe payment ID display (truncated)
- Empty state when no transactions
- Loading state
- Error handling

**Transaction Types:**

- **Purchase:** One-time credit package purchase
- **Subscription:** Monthly subscription credit addition
- **Usage:** Credit deduction for image generation
- **Refund:** Credit refund
- **Bonus:** Bonus credits (e.g., trial credits, promotions)

**Usage:**

```tsx
import { TransactionHistory } from '@/components/credits'

export function AccountPage() {
  return (
    <div>
      <h1>Account Settings</h1>
      <TransactionHistory />
    </div>
  )
}
```

---

## Integration with Backend

All components integrate with the following API endpoints:

- **GET /api/credits** - Fetch credit balance and transaction history
- **POST /api/credits/purchase** - Create Stripe Checkout session
- **POST /api/credits/webhook** - Handle Stripe webhook events (backend only)

See `/app/api/credits/README.md` for API documentation.

---

## Styling

Components use:

- Tailwind CSS for styling
- shadcn/ui components (Button, Card)
- lucide-react icons
- Responsive design (mobile-first)

---

## State Management

- Components use React hooks for local state
- No global state management required
- Credit balance is fetched on mount and refreshed periodically
- Transaction history is fetched on mount

---

## Error Handling

All components implement:

- Try-catch blocks for API calls
- Error state display
- User-friendly error messages
- Console logging for debugging

---

## Testing

To test the credit components:

1. **CreditBalance:**
   - Verify balance displays correctly
   - Test low balance warning (< 3 credits)
   - Test "Buy Credits" button click

2. **CreditPurchase:**
   - Test package selection
   - Test subscription selection
   - Test Stripe Checkout redirect
   - Test error handling

3. **TransactionHistory:**
   - Verify transactions display correctly
   - Test empty state
   - Test transaction type icons and colors
   - Test date formatting

---

## Future Enhancements

- Real-time balance updates via WebSockets
- Transaction filtering and search
- Export transaction history as CSV
- Credit usage analytics and charts
- Promotional codes and discounts
- Gift credits to other users
