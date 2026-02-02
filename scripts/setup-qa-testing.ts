#!/usr/bin/env tsx

/**
 * Setup script for Manual QA Testing
 * 
 * This script helps prepare the environment for manual QA testing by:
 * - Verifying environment configuration
 * - Checking database connectivity
 * - Verifying test data exists
 * - Checking third-party service connections
 * - Creating test accounts (optional)
 */

import { createClient } from '@supabase/supabase-js';
import * as dotenv from 'dotenv';
import * as path from 'path';

// Load environment variables
dotenv.config({ path: path.resolve(__dirname, '../.env.local') });

interface CheckResult {
  name: string;
  status: 'pass' | 'fail' | 'warning';
  message: string;
}

const results: CheckResult[] = [];

function logResult(result: CheckResult) {
  const icon = result.status === 'pass' ? '✅' : result.status === 'fail' ? '❌' : '⚠️';
  console.log(`${icon} ${result.name}: ${result.message}`);
  results.push(result);
}

async function checkEnvironmentVariables() {
  console.log('\n📋 Checking Environment Variables...\n');

  const requiredVars = [
    'NEXT_PUBLIC_SUPABASE_URL',
    'NEXT_PUBLIC_SUPABASE_ANON_KEY',
    'SUPABASE_SERVICE_ROLE_KEY',
    'NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY',
    'STRIPE_SECRET_KEY',
    'STRIPE_WEBHOOK_SECRET',
    'NEXT_PUBLIC_POSTHOG_KEY',
    'NEXT_PUBLIC_POSTHOG_HOST',
    'SENTRY_DSN',
  ];

  for (const varName of requiredVars) {
    if (process.env[varName]) {
      logResult({
        name: varName,
        status: 'pass',
        message: 'Configured',
      });
    } else {
      logResult({
        name: varName,
        status: 'fail',
        message: 'Missing - required for testing',
      });
    }
  }
}

async function checkSupabaseConnection() {
  console.log('\n🔌 Checking Supabase Connection...\n');

  try {
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

    if (!supabaseUrl || !supabaseKey) {
      logResult({
        name: 'Supabase Connection',
        status: 'fail',
        message: 'Missing Supabase credentials',
      });
      return;
    }

    const supabase = createClient(supabaseUrl, supabaseKey);

    // Test database connection
    const { data, error } = await supabase.from('users').select('count').limit(1);

    if (error) {
      logResult({
        name: 'Supabase Database',
        status: 'fail',
        message: `Connection failed: ${error.message}`,
      });
    } else {
      logResult({
        name: 'Supabase Database',
        status: 'pass',
        message: 'Connected successfully',
      });
    }

    // Check if tables exist
    const tables = ['users', 'uploads', 'ai_models', 'poses', 'generations', 'credit_transactions'];
    
    for (const table of tables) {
      const { error: tableError } = await supabase.from(table).select('count').limit(1);
      
      if (tableError) {
        logResult({
          name: `Table: ${table}`,
          status: 'fail',
          message: `Table not found or inaccessible`,
        });
      } else {
        logResult({
          name: `Table: ${table}`,
          status: 'pass',
          message: 'Exists',
        });
      }
    }

  } catch (error) {
    logResult({
      name: 'Supabase Connection',
      status: 'fail',
      message: `Error: ${error instanceof Error ? error.message : 'Unknown error'}`,
    });
  }
}

async function checkTestData() {
  console.log('\n📊 Checking Test Data...\n');

  try {
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

    if (!supabaseUrl || !supabaseKey) {
      logResult({
        name: 'Test Data Check',
        status: 'fail',
        message: 'Cannot check - missing Supabase credentials',
      });
      return;
    }

    const supabase = createClient(supabaseUrl, supabaseKey);

    // Check AI models
    const { data: models, error: modelsError } = await supabase
      .from('ai_models')
      .select('count');

    if (modelsError) {
      logResult({
        name: 'AI Models',
        status: 'fail',
        message: `Error checking models: ${modelsError.message}`,
      });
    } else {
      const count = models?.[0]?.count || 0;
      if (count >= 8) {
        logResult({
          name: 'AI Models',
          status: 'pass',
          message: `${count} models found (expected: 8)`,
        });
      } else {
        logResult({
          name: 'AI Models',
          status: 'warning',
          message: `Only ${count} models found (expected: 8) - run seed script`,
        });
      }
    }

    // Check poses
    const { data: poses, error: posesError } = await supabase
      .from('poses')
      .select('count');

    if (posesError) {
      logResult({
        name: 'Poses',
        status: 'fail',
        message: `Error checking poses: ${posesError.message}`,
      });
    } else {
      const count = poses?.[0]?.count || 0;
      if (count >= 6) {
        logResult({
          name: 'Poses',
          status: 'pass',
          message: `${count} poses found (expected: 6+)`,
        });
      } else {
        logResult({
          name: 'Poses',
          status: 'warning',
          message: `Only ${count} poses found (expected: 6+) - run seed script`,
        });
      }
    }

  } catch (error) {
    logResult({
      name: 'Test Data Check',
      status: 'fail',
      message: `Error: ${error instanceof Error ? error.message : 'Unknown error'}`,
    });
  }
}

async function checkStripeConfiguration() {
  console.log('\n💳 Checking Stripe Configuration...\n');

  const stripePublishable = process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY;
  const stripeSecret = process.env.STRIPE_SECRET_KEY;
  const stripeWebhook = process.env.STRIPE_WEBHOOK_SECRET;

  if (stripePublishable?.startsWith('pk_test_')) {
    logResult({
      name: 'Stripe Publishable Key',
      status: 'pass',
      message: 'Test mode key configured',
    });
  } else if (stripePublishable?.startsWith('pk_live_')) {
    logResult({
      name: 'Stripe Publishable Key',
      status: 'warning',
      message: 'Live mode key detected - use test mode for QA',
    });
  } else {
    logResult({
      name: 'Stripe Publishable Key',
      status: 'fail',
      message: 'Invalid or missing',
    });
  }

  if (stripeSecret?.startsWith('sk_test_')) {
    logResult({
      name: 'Stripe Secret Key',
      status: 'pass',
      message: 'Test mode key configured',
    });
  } else if (stripeSecret?.startsWith('sk_live_')) {
    logResult({
      name: 'Stripe Secret Key',
      status: 'warning',
      message: 'Live mode key detected - use test mode for QA',
    });
  } else {
    logResult({
      name: 'Stripe Secret Key',
      status: 'fail',
      message: 'Invalid or missing',
    });
  }

  if (stripeWebhook) {
    logResult({
      name: 'Stripe Webhook Secret',
      status: 'pass',
      message: 'Configured',
    });
  } else {
    logResult({
      name: 'Stripe Webhook Secret',
      status: 'warning',
      message: 'Not configured - webhook testing may fail',
    });
  }
}

async function checkMonitoringServices() {
  console.log('\n📈 Checking Monitoring Services...\n');

  // Check Sentry
  if (process.env.SENTRY_DSN) {
    logResult({
      name: 'Sentry',
      status: 'pass',
      message: 'DSN configured',
    });
  } else {
    logResult({
      name: 'Sentry',
      status: 'warning',
      message: 'Not configured - error tracking disabled',
    });
  }

  // Check PostHog
  if (process.env.NEXT_PUBLIC_POSTHOG_KEY && process.env.NEXT_PUBLIC_POSTHOG_HOST) {
    logResult({
      name: 'PostHog',
      status: 'pass',
      message: 'Configured',
    });
  } else {
    logResult({
      name: 'PostHog',
      status: 'warning',
      message: 'Not configured - analytics disabled',
    });
  }
}

function printSummary() {
  console.log('\n' + '='.repeat(60));
  console.log('📊 QA Testing Setup Summary');
  console.log('='.repeat(60) + '\n');

  const passed = results.filter(r => r.status === 'pass').length;
  const failed = results.filter(r => r.status === 'fail').length;
  const warnings = results.filter(r => r.status === 'warning').length;

  console.log(`✅ Passed: ${passed}`);
  console.log(`❌ Failed: ${failed}`);
  console.log(`⚠️  Warnings: ${warnings}`);
  console.log(`📋 Total Checks: ${results.length}\n`);

  if (failed > 0) {
    console.log('❌ Setup is NOT ready for QA testing.');
    console.log('   Please fix the failed checks above.\n');
    process.exit(1);
  } else if (warnings > 0) {
    console.log('⚠️  Setup is ready with warnings.');
    console.log('   Some features may not work as expected.\n');
  } else {
    console.log('✅ Setup is ready for QA testing!\n');
  }
}

function printNextSteps() {
  console.log('📝 Next Steps:\n');
  console.log('1. Start the development server:');
  console.log('   npm run dev\n');
  console.log('2. Open the QA testing checklist:');
  console.log('   oppic-app/MANUAL_QA_TESTING_CHECKLIST.md\n');
  console.log('3. Review the quick start guide:');
  console.log('   oppic-app/MANUAL_QA_QUICK_START.md\n');
  console.log('4. Create test accounts and begin testing\n');
  console.log('5. Document all issues found\n');
  console.log('6. Complete the test summary\n');
}

async function main() {
  console.log('\n' + '='.repeat(60));
  console.log('🧪 Manual QA Testing Setup Verification');
  console.log('='.repeat(60));

  await checkEnvironmentVariables();
  await checkSupabaseConnection();
  await checkTestData();
  await checkStripeConfiguration();
  await checkMonitoringServices();

  printSummary();
  printNextSteps();
}

// Run the setup verification
main().catch((error) => {
  console.error('\n❌ Setup verification failed:', error);
  process.exit(1);
});
