# oppic.io - AI-Powered Product Photography Platform

oppic.io is an AI-powered product photography platform that generates professional fashion model photos from product images. Built for D2C fashion brands on Shopify who need fast, affordable, diverse product photography.

## 🚀 Core Value Proposition

- **Fast**: Generate professional photos in under 3 minutes
- **Affordable**: $0.80/image vs $200-300 traditional photography
- **Diverse**: 8 curated AI models representing diverse demographics
- **Integrated**: Direct Shopify integration for one-click publishing

## 🛠️ Tech Stack

- **Frontend**: Next.js 14, React 18, TypeScript, Tailwind CSS, shadcn/ui
- **Backend**: Supabase (Auth, Database, Storage, Edge Functions)
- **AI**: LoRA-tuned Stable Diffusion XL
- **Payments**: Stripe
- **Hosting**: Vercel (frontend), RunPod/Vast.ai (GPU)
- **Monitoring**: Sentry, PostHog

## 📋 Prerequisites

- Node.js 20.x or higher
- npm or yarn
- Supabase account
- Stripe account (for payments)

## 🏁 Getting Started

### 1. Clone the repository

```bash
git clone <repository-url>
cd oppic-app
```

### 2. Install dependencies

```bash
npm install
```

### 3. Set up environment variables

Copy the example environment file and fill in your values:

```bash
cp .env.local.example .env.local
```

Required environment variables:

- `NEXT_PUBLIC_SUPABASE_URL`: Your Supabase project URL
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`: Your Supabase anonymous key
- `SUPABASE_SERVICE_ROLE_KEY`: Your Supabase service role key
- `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY`: Your Stripe publishable key
- `STRIPE_SECRET_KEY`: Your Stripe secret key

### 4. Run the development server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

## 📝 Available Scripts

- `npm run dev` - Start development server
- `npm run build` - Build for production
- `npm run start` - Start production server
- `npm run lint` - Run ESLint
- `npm run format` - Format code with Prettier
- `npm run format:check` - Check code formatting
- `npm run type-check` - Run TypeScript type checking

## 🏗️ Project Structure

```
oppic-app/
├── app/                    # Next.js App Router pages
├── components/             # React components
├── lib/                    # Utility functions and configurations
│   ├── supabase/          # Supabase client configurations
│   └── utils.ts           # Shared utilities
├── public/                # Static assets
├── .github/workflows/     # GitHub Actions CI/CD
└── middleware.ts          # Next.js middleware for auth
```

## 🔐 Authentication

The app uses Supabase Auth with support for:

- Email/password authentication
- Google OAuth
- JWT-based session management

## 🗄️ Database

The app uses Supabase PostgreSQL with the following core tables:

- `users` - User accounts and credit balances
- `uploads` - Product image uploads
- `ai_models` - AI model library (8 curated models)
- `poses` - Pose presets (6 per model)
- `generations` - Generation jobs and results
- `credit_transactions` - Credit purchase and usage history

## 🧪 Testing

Testing strategy includes:

- **Unit tests**: Specific examples and edge cases
- **Property-based tests**: Universal correctness properties (31 properties)
- **Integration tests**: API endpoints with real database
- **E2E tests**: Critical user flows

## 📦 Deployment

### Vercel (Frontend)

The app is configured for automatic deployment to Vercel:

1. Connect your GitHub repository to Vercel
2. Configure environment variables in Vercel dashboard
3. Deploy automatically on push to main branch

### Supabase (Backend)

1. Create a Supabase project
2. Run database migrations (see Task 2 in implementation plan)
3. Configure Row Level Security (RLS) policies
4. Set up Storage buckets for uploads and results

## 🤝 Contributing

1. Create a feature branch from `develop`
2. Make your changes
3. Run linting and type checking: `npm run lint && npm run type-check`
4. Format code: `npm run format`
5. Create a pull request

## 📄 License

[Add your license here]

## 🔗 Links

- [Design Document](../.kiro/specs/oppic-mvp/design.md)
- [Requirements Document](../.kiro/specs/oppic-mvp/requirements.md)
- [Implementation Tasks](../.kiro/specs/oppic-mvp/tasks.md)
- [Supabase Documentation](https://supabase.com/docs)
- [Next.js Documentation](https://nextjs.org/docs)
- [shadcn/ui Documentation](https://ui.shadcn.com)
