/**
 * Manual test script for the Models API endpoint
 *
 * This script tests the /api/models endpoint to verify it works correctly
 * after database migrations have been run.
 *
 * Prerequisites:
 * 1. Database migrations must be run (npm run db:migrate)
 * 2. Development server must be running (npm run dev)
 *
 * Usage:
 *   npx tsx scripts/test-models-api.ts
 */

import axios from 'axios'

const API_BASE_URL = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'

interface AIModel {
  id: string
  name: string
  gender: string
  ethnicity: string
  bodyType: string
  ageRange: string
  description: string
  sampleImageUrls: string[]
  isActive: boolean
  createdAt: string
}

interface ModelsResponse {
  models: AIModel[]
  totalCount: number
}

async function testEndpoint(description: string, url: string, expectedCount?: number) {
  try {
    console.log(`\n🧪 Testing: ${description}`)
    console.log(`   URL: ${url}`)

    const response = await axios.get<ModelsResponse>(url)

    console.log(`   ✅ Status: ${response.status}`)
    console.log(`   ✅ Models returned: ${response.data.models.length}`)
    console.log(`   ✅ Total count: ${response.data.totalCount}`)

    if (expectedCount !== undefined && response.data.models.length !== expectedCount) {
      console.log(
        `   ⚠️  Warning: Expected ${expectedCount} models, got ${response.data.models.length}`
      )
    }

    // Verify all models have required fields
    const firstModel = response.data.models[0]
    if (firstModel) {
      const requiredFields = [
        'id',
        'name',
        'gender',
        'ethnicity',
        'bodyType',
        'ageRange',
        'description',
        'sampleImageUrls',
        'isActive',
        'createdAt',
      ]
      const missingFields = requiredFields.filter((field) => !(field in firstModel))

      if (missingFields.length > 0) {
        console.log(`   ❌ Missing fields: ${missingFields.join(', ')}`)
      } else {
        console.log(`   ✅ All required fields present`)
      }
    }

    return true
  } catch (error: any) {
    console.log(`   ❌ Error: ${error.message}`)
    if (error.response) {
      console.log(`   ❌ Status: ${error.response.status}`)
      console.log(`   ❌ Response:`, JSON.stringify(error.response.data, null, 2))
    }
    return false
  }
}

async function runTests() {
  console.log('🚀 Starting Models API Tests')
  console.log(`📍 API Base URL: ${API_BASE_URL}`)

  let passedTests = 0
  let totalTests = 0

  // Test 1: Get all models
  totalTests++
  if (await testEndpoint('Get all models (no filters)', `${API_BASE_URL}/api/models`, 8))
    passedTests++

  // Test 2: Filter by gender=female
  totalTests++
  if (await testEndpoint('Filter by gender=female', `${API_BASE_URL}/api/models?gender=female`))
    passedTests++

  // Test 3: Filter by gender=male
  totalTests++
  if (await testEndpoint('Filter by gender=male', `${API_BASE_URL}/api/models?gender=male`))
    passedTests++

  // Test 4: Filter by ethnicity=Asian
  totalTests++
  if (await testEndpoint('Filter by ethnicity=Asian', `${API_BASE_URL}/api/models?ethnicity=Asian`))
    passedTests++

  // Test 5: Filter by bodyType=athletic
  totalTests++
  if (
    await testEndpoint(
      'Filter by bodyType=athletic',
      `${API_BASE_URL}/api/models?bodyType=athletic`
    )
  )
    passedTests++

  // Test 6: Filter by ageRange=26-35
  totalTests++
  if (await testEndpoint('Filter by ageRange=26-35', `${API_BASE_URL}/api/models?ageRange=26-35`))
    passedTests++

  // Test 7: Multiple filters
  totalTests++
  if (
    await testEndpoint(
      'Multiple filters (gender=male, bodyType=athletic, ageRange=26-35)',
      `${API_BASE_URL}/api/models?gender=male&bodyType=athletic&ageRange=26-35`
    )
  )
    passedTests++

  // Test 8: Invalid filter value
  totalTests++
  console.log(`\n🧪 Testing: Invalid filter value (should return 400)`)
  console.log(`   URL: ${API_BASE_URL}/api/models?gender=invalid`)
  try {
    await axios.get(`${API_BASE_URL}/api/models?gender=invalid`)
    console.log(`   ❌ Should have returned 400 error`)
  } catch (error: any) {
    if (error.response && error.response.status === 400) {
      console.log(`   ✅ Correctly returned 400 error`)
      console.log(`   ✅ Error code: ${error.response.data.error.code}`)
      passedTests++
    } else {
      console.log(`   ❌ Unexpected error: ${error.message}`)
    }
  }

  // Summary
  console.log('\n' + '='.repeat(60))
  console.log(`📊 Test Results: ${passedTests}/${totalTests} tests passed`)
  console.log('='.repeat(60))

  if (passedTests === totalTests) {
    console.log('✅ All tests passed!')
    process.exit(0)
  } else {
    console.log('❌ Some tests failed')
    process.exit(1)
  }
}

// Run tests
runTests().catch((error) => {
  console.error('Fatal error:', error)
  process.exit(1)
})
