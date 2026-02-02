#!/usr/bin/env tsx

/**
 * Create test users for load testing
 * 
 * This script creates 100 test user accounts with:
 * - Email: loadtest-{1-100}@oppic.io
 * - Password: LoadTest123!
 * - Initial credits: 50
 */

import { createClient } from '@supabase/supabase-js';
import * as dotenv from 'dotenv';
import * as path from 'path';

// Load environment variables
dotenv.config({ path: path.join(__dirname, '../../.env.local') });

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;

if (!supabaseUrl || !supabaseServiceKey) {
  console.error('Error: Missing Supabase credentials');
  console.error('Please ensure NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are set in .env.local');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseServiceKey, {
  auth: {
    autoRefreshToken: false,
    persistSession: false,
  },
});

async function createTestUsers() {
  console.log('Creating test users for load testing...\n');
  
  const totalUsers = 100;
  const batchSize = 10;
  let created = 0;
  let skipped = 0;
  let errors = 0;
  
  for (let i = 1; i <= totalUsers; i += batchSize) {
    const batch = [];
    
    for (let j = i; j < i + batchSize && j <= totalUsers; j++) {
      batch.push(createUser(j));
    }
    
    const results = await Promise.allSettled(batch);
    
    results.forEach((result, index) => {
      const userNum = i + index;
      if (result.status === 'fulfilled') {
        if (result.value.created) {
          created++;
          console.log(`✓ Created user ${userNum}: loadtest-${userNum}@oppic.io`);
        } else {
          skipped++;
          console.log(`- Skipped user ${userNum}: ${result.value.message}`);
        }
      } else {
        errors++;
        console.error(`✗ Error creating user ${userNum}:`, result.reason);
      }
    });
    
    // Small delay between batches
    if (i + batchSize <= totalUsers) {
      await new Promise(resolve => setTimeout(resolve, 1000));
    }
  }
  
  console.log('\n=== Summary ===');
  console.log(`Created: ${created}`);
  console.log(`Skipped: ${skipped}`);
  console.log(`Errors: ${errors}`);
  console.log(`Total: ${totalUsers}`);
  
  if (created > 0) {
    console.log('\n✓ Test users created successfully!');
    console.log('\nTest user credentials:');
    console.log('  Email: loadtest-{1-100}@oppic.io');
    console.log('  Password: LoadTest123!');
    console.log('  Initial credits: 50');
  }
}

async function createUser(num: number): Promise<{ created: boolean; message?: string }> {
  const email = `loadtest-${num}@oppic.io`;
  const password = 'LoadTest123!';
  const fullName = `Load Test User ${num}`;
  
  try {
    // Check if user already exists
    const { data: existingUser } = await supabase
      .from('users')
      .select('id')
      .eq('email', email)
      .single();
    
    if (existingUser) {
      return { created: false, message: 'User already exists' };
    }
    
    // Create auth user
    const { data: authData, error: authError } = await supabase.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: {
        full_name: fullName,
      },
    });
    
    if (authError) {
      throw authError;
    }
    
    if (!authData.user) {
      throw new Error('User creation failed - no user returned');
    }
    
    // Update user record with initial credits
    const { error: updateError } = await supabase
      .from('users')
      .update({
        full_name: fullName,
        credit_balance: 50,
        email_verified: true,
      })
      .eq('id', authData.user.id);
    
    if (updateError) {
      console.warn(`Warning: Could not update credits for user ${num}:`, updateError.message);
    }
    
    return { created: true };
  } catch (error: any) {
    throw new Error(error.message || 'Unknown error');
  }
}

// Run the script
createTestUsers()
  .then(() => {
    console.log('\nDone!');
    process.exit(0);
  })
  .catch((error) => {
    console.error('\nFatal error:', error);
    process.exit(1);
  });
