# Setup Guide for oppic.io

This guide walks you through setting up the oppic.io development environment from scratch.

## Prerequisites

Before you begin, ensure you have:

- Node.js 20.x or higher installed
- npm or yarn package manager
- Git installed
- A Supabase account (free tier is fine for development)
- A Stripe account (test mode for development)

## Step 1: Project Setup

The project foundation is already configured with:

- ✅ Next.js 14 with TypeScript and App Router
- ✅ Tailwind CSS configured
- ✅ shadcn/ui component library setup
- ✅ Supabase client configuration
- ✅ ESLint and Prettier configured
- ✅ GitHub Actions CI/CD pipeline

## Step 2: Supabase Setup

### 2.1 Create a Supabase Project

1. Go to [https://supabase.com](https://supabase.com)
2. Sign in or create an account
3. Click "New Project"
4. Fill in:
   - Project name: `oppic-mvp`
   - Database password: (generate a strong password and save it)
   - Region: Choose closest to your location
5. Wait for the project to be created (~2 minutes)

### 2.2 Get Your Supabase Credentials

1. In your Supabase project dashboard, go to Settings → API
2. Copy the following values:
   - **Project URL**: `NEXT_PUBLIC_SUPABASE_URL`
   - **anon public key**: `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - **service_role key**: `SUPABASE_SERVICE_ROLE_KEY` (⚠️ Keep this secret!)

### 2.3 Configure Environment Variables

1. Copy the example environment file:

   ```bash
   cp .env.local.example .env.local
   ```

2. Edit `.env.local` and add your Supabase credentials:
   ```env
   NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
   SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
   ```

### 2.4 Set Up Authentication Providers

1. In Supabase dashboard, go to Authentication → Providers
2. Enable Email provider (enabled by default)
3. Enable Google OAuth:
   - Go to [Google Cloud Console](https://console.cloud.google.com)
   - Create a new project or select existing
   - Enable Google+ API
   - Create OAuth 2.0 credentials
   - Add authorized redirect URI: `https://your-project.supabase.co/auth/v1/callback`
   - Copy Client ID and Client Secret to Supabase

## Step 3: Stripe Setup

### 3.1 Create a Stripe Account

1. Go to [https://stripe.com](https://stripe.com)
2. Sign up for an account
3. Activate your account (you can use test mode for development)

### 3.2 Get Your Stripe Keys

1. In Stripe dashboard, go to Developers → API keys
2. Copy the following (use test mode keys):
   - **Publishable key**: `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY`
   - **Secret key**: `STRIPE_SECRET_KEY`

### 3.3 Set Up Webhook

1. In Stripe dashboard, go to Developers → Webhooks
2. Click "Add endpoint"
3. Endpoint URL: `https://your-domain.com/api/credits/webhook` (use ngrok for local testing)
4. Select events to listen to:
   - `checkout.session.completed`
   - `invoice.payment_succeeded`
   - `invoice.payment_failed`
5. Copy the webhook signing secret: `STRIPE_WEBHOOK_SECRET`

### 3.4 Update Environment Variables

Add your Stripe credentials to `.env.local`:

```env
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=pk_test_...
STRIPE_SECRET_KEY=sk_test_...
STRIPE_WEBHOOK_SECRET=whsec_...
```

## Step 4: Install Dependencies

```bash
npm install
```

## Step 5: Verify Setup

### 5.1 Run Type Check

```bash
npm run type-check
```

Should complete with no errors.

### 5.2 Run Linter

```bash
npm run lint
```

Should show "✔ No ESLint warnings or errors"

### 5.3 Start Development Server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) - you should see the Next.js welcome page.

## Step 6: Database Setup

### 6.1 Run Database Migrations

The database migrations are located in `supabase/migrations/`. To set up the database:

**Option A: Using Supabase Dashboard (Easiest)**

1. Go to your Supabase project dashboard
2. Navigate to SQL Editor
3. Copy and paste each migration file in order (see `supabase/MIGRATION_GUIDE.md`)

**Option B: Using Supabase CLI (Recommended)**

1. Install Supabase CLI:

   ```bash
   npm install -g supabase
   ```

2. Initialize and link to your project:

   ```bash
   supabase init
   supabase link --project-ref <your-project-ref>
   ```

3. Run migrations:

   ```bash
   npm run db:migrate
   ```

4. Verify schema:
   ```bash
   npm run db:verify
   ```

### 6.2 Configure Storage Buckets

Create three storage buckets in Supabase Dashboard (Storage → New Bucket):

- `uploads` - For product images (private, 10MB limit)
- `results` - For generated images (private, 50MB limit)
- `thumbnails` - For image thumbnails (public, 5MB limit)

See `supabase/MIGRATION_GUIDE.md` for detailed storage policy setup.

### 6.3 Verify Database Setup

After running migrations, you should have:

- ✅ 6 tables created (users, uploads, ai_models, poses, generations, credit_transactions)
- ✅ Row Level Security enabled on all tables
- ✅ 8 AI models seeded
- ✅ 6 pose presets seeded
- ✅ All indexes and foreign keys configured

For detailed migration instructions, see `supabase/MIGRATION_GUIDE.md`.

## Step 7: Testing Local Webhooks (Optional)

To test Stripe webhooks locally:

1. Install Stripe CLI:

   ```bash
   brew install stripe/stripe-cli/stripe
   ```

2. Login to Stripe:

   ```bash
   stripe login
   ```

3. Forward webhooks to local server:

   ```bash
   stripe listen --forward-to localhost:3000/api/credits/webhook
   ```

4. Use the webhook signing secret provided by the CLI in your `.env.local`

## Troubleshooting

### Issue: "Module not found" errors

**Solution**: Run `npm install` again to ensure all dependencies are installed.

### Issue: Supabase connection errors

**Solution**:

- Verify your Supabase URL and keys are correct in `.env.local`
- Ensure your Supabase project is active (not paused)
- Check that you're using the correct project URL

### Issue: Build fails with TypeScript errors

**Solution**: Run `npm run type-check` to see detailed error messages.

### Issue: ESLint errors

**Solution**: Run `npm run format` to auto-fix formatting issues, then `npm run lint` again.

## Next Steps

Once setup is complete, proceed to:

1. **Task 2**: Implement database schema and migrations
2. **Task 3**: Implement authentication system
3. Continue with remaining tasks in the implementation plan

## Additional Resources

- [Supabase Documentation](https://supabase.com/docs)
- [Next.js Documentation](https://nextjs.org/docs)
- [Stripe Documentation](https://stripe.com/docs)
- [shadcn/ui Documentation](https://ui.shadcn.com)
- [Tailwind CSS Documentation](https://tailwindcss.com/docs)

## Support

If you encounter issues not covered in this guide:

1. Check the [Design Document](../.kiro/specs/oppic-mvp/design.md) for architecture details
2. Review the [Requirements Document](../.kiro/specs/oppic-mvp/requirements.md)
3. Consult the [Implementation Tasks](../.kiro/specs/oppic-mvp/tasks.md)
