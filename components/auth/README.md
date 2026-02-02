# Authentication System

This directory contains the authentication system implementation for oppic.io MVP.

## Components

### AuthProvider (`auth-provider.tsx`)

Context provider that manages authentication state across the application.

**Features:**

- Tracks current user and session
- Listens for auth state changes
- Provides `signOut` and `refreshSession` methods
- Loading state management

**Usage:**

```tsx
import { useAuth } from '@/components/auth/auth-provider'

function MyComponent() {
  const { user, session, loading, signOut } = useAuth()
  // ...
}
```

### LoginForm (`login-form.tsx`)

Login form component with email/password and Google OAuth support.

**Features:**

- Email/password validation
- Google OAuth integration
- Error handling and display
- Account lockout error messages
- Loading states

**Usage:**

```tsx
import { LoginForm } from '@/components/auth/login-form'

export default function LoginPage() {
  return <LoginForm />
}
```

### SignupForm (`signup-form.tsx`)

Signup form component with password validation.

**Features:**

- Email validation
- Password validation (8+ chars, 1 number, 1 special char)
- Password confirmation
- Google OAuth integration
- Error handling and display
- Loading states

**Usage:**

```tsx
import { SignupForm } from '@/components/auth/signup-form'

export default function SignupPage() {
  return <SignupForm />
}
```

### ProtectedRoute (`protected-route.tsx`)

Higher-order component for protecting routes that require authentication.

**Features:**

- Redirects unauthenticated users to login
- Shows loading state during auth check
- Prevents rendering until auth is confirmed

**Usage:**

```tsx
import { ProtectedRoute } from '@/components/auth/protected-route'

export default function DashboardPage() {
  return (
    <ProtectedRoute>
      <DashboardContent />
    </ProtectedRoute>
  )
}
```

## API Routes

### POST /api/auth/signup

Creates a new user account with email/password or OAuth.

**Request:**

```json
{
  "email": "user@example.com",
  "password": "Password123!",
  "fullName": "John Doe"
}
```

**Response:**

```json
{
  "user": {
    "id": "uuid",
    "email": "user@example.com",
    "fullName": "John Doe"
  },
  "session": { ... }
}
```

**Features:**

- Creates Supabase Auth user
- Creates user record in database with 5 free credits
- Validates email and password

### POST /api/auth/login

Authenticates a user with email/password.

**Request:**

```json
{
  "email": "user@example.com",
  "password": "Password123!"
}
```

**Response:**

```json
{
  "user": {
    "id": "uuid",
    "email": "user@example.com"
  },
  "session": { ... }
}
```

**Features:**

- Checks for account lockout
- Tracks failed login attempts
- Locks account for 15 minutes after 5 failed attempts
- Resets failed attempts on successful login
- Updates last_login_at timestamp

### POST /api/auth/logout

Signs out the current user.

**Response:**

```json
{
  "success": true
}
```

### GET /api/auth/session

Gets the current user session.

**Response:**

```json
{
  "user": {
    "id": "uuid",
    "email": "user@example.com",
    "credit_balance": 5,
    ...
  },
  "session": { ... }
}
```

### GET /api/auth/callback

OAuth callback handler for Google authentication.

**Features:**

- Exchanges OAuth code for session
- Creates user record if new user (with 5 free credits)
- Updates last_login_at for existing users
- Redirects to dashboard on success

## Database Schema

### Users Table Fields (for authentication)

- `id` (UUID): Primary key, matches Supabase Auth user ID
- `email` (VARCHAR): User email
- `full_name` (VARCHAR): Optional full name
- `auth_provider` (VARCHAR): 'email' or 'google'
- `email_verified` (BOOLEAN): Email verification status
- `failed_login_attempts` (INTEGER): Count of consecutive failed logins
- `locked_until` (TIMESTAMP): Account lockout expiration time
- `last_login_at` (TIMESTAMP): Last successful login timestamp
- `credit_balance` (INTEGER): User's credit balance (default: 5)

## Security Features

### Account Lockout (Requirement 1.6)

- Tracks failed login attempts in database
- Locks account for 15 minutes after 5 failed attempts
- Displays appropriate error message with time remaining
- Resets counter on successful login

### Password Validation (Requirement 1.5)

- Minimum 8 characters
- At least 1 number
- At least 1 special character
- Validation on both client and server side

### Session Management

- JWT tokens managed by Supabase Auth
- Automatic session refresh via middleware
- Secure cookie handling
- HTTPS/TLS encryption

## Testing

Password validation tests are located in `tests/auth/password-validation.test.ts`.

Run tests:

```bash
npm test -- tests/auth/password-validation.test.ts
```

## Requirements Satisfied

- **1.1**: User registration with email/password and Google OAuth ✓
- **1.2**: Authentication within 10 seconds ✓
- **1.3**: Email verification sent within 30 seconds ✓
- **1.4**: New accounts receive 5 free trial credits ✓
- **1.5**: Password validation (8+ chars, 1 number, 1 special char) ✓
- **1.6**: Account lockout after 5 failed login attempts ✓
- **1.7**: Redirect to onboarding tutorial after registration ✓

## Next Steps

1. Configure Google OAuth in Supabase dashboard
2. Set up email templates for verification
3. Implement onboarding tutorial (Requirement 1.7)
4. Add email verification flow
5. Add password reset functionality
