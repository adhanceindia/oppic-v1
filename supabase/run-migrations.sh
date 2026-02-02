#!/bin/bash

# Script to run Supabase migrations in order
# Usage: ./supabase/run-migrations.sh

set -e  # Exit on error

echo "🚀 Running oppic.io database migrations..."
echo ""

# Check if Supabase CLI is installed
if ! command -v supabase &> /dev/null; then
    echo "❌ Supabase CLI is not installed."
    echo "Install it with: npm install -g supabase"
    exit 1
fi

# Check if we're linked to a project
if [ ! -f ".supabase/config.toml" ]; then
    echo "❌ Supabase project not initialized."
    echo "Run: supabase init"
    echo "Then: supabase link --project-ref <your-project-ref>"
    exit 1
fi

echo "✅ Supabase CLI found"
echo ""

# Run migrations
echo "📦 Pushing migrations to Supabase..."
supabase db push

echo ""
echo "✅ Migrations completed successfully!"
echo ""
echo "Next steps:"
echo "1. Verify tables in Supabase Dashboard"
echo "2. Configure Storage buckets (uploads, results, thumbnails)"
echo "3. Set up Auth providers (Email, Google OAuth)"
echo "4. Update .env.local with Supabase credentials"
echo ""
