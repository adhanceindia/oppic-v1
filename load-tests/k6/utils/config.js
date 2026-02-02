// Load test configuration
import { SharedArray } from 'k6/data';

// Base URL from environment or default
export const BASE_URL = __ENV.BASE_URL || 'http://localhost:3000';
export const API_BASE_URL = `${BASE_URL}/api`;

// Test user credentials
export const TEST_USERS = new SharedArray('test-users', function () {
  // Generate 100 test users
  const users = [];
  for (let i = 1; i <= 100; i++) {
    users.push({
      email: `loadtest-${i}@oppic.io`,
      password: 'LoadTest123!',
    });
  }
  return users;
});

// Test configuration
export const config = {
  // Load test stages
  stages: {
    baseline: [
      { duration: '2m', target: 10 }, // Ramp up to 10 users
      { duration: '5m', target: 10 }, // Stay at 10 users
      { duration: '1m', target: 0 },  // Ramp down
    ],
    target: [
      { duration: '2m', target: 50 },  // Ramp up to 50 users
      { duration: '5m', target: 100 }, // Ramp up to 100 users
      { duration: '10m', target: 100 }, // Stay at 100 users
      { duration: '2m', target: 0 },   // Ramp down
    ],
    stress: [
      { duration: '2m', target: 50 },  // Ramp up to 50
      { duration: '5m', target: 100 }, // Ramp up to 100
      { duration: '3m', target: 150 }, // Ramp up to 150
      { duration: '2m', target: 200 }, // Ramp up to 200
      { duration: '2m', target: 0 },   // Ramp down
    ],
    soak: [
      { duration: '2m', target: 80 },  // Ramp up to 80 users
      { duration: '30m', target: 80 }, // Stay at 80 users for 30 minutes
      { duration: '2m', target: 0 },   // Ramp down
    ],
  },
  
  // Test data
  testData: {
    modelIds: [
      'mdl_asian_female_athletic',
      'mdl_black_female_curvy',
      'mdl_white_male_athletic',
      'mdl_latinx_female_slim',
      'mdl_middle_eastern_male_average',
      'mdl_white_female_plus',
      'mdl_asian_male_slim',
      'mdl_black_male_athletic',
    ],
    poseIds: [
      'pose_standing_front',
      'pose_standing_side',
      'pose_sitting_casual',
      'pose_walking_forward',
      'pose_hands_on_hips',
      'pose_arms_crossed',
    ],
    environments: ['studio_white', 'outdoor', 'lifestyle_interior'],
    lighting: ['soft_studio', 'dramatic', 'natural'],
    outputFormats: ['jpg', 'png', 'webp'],
    outputResolutions: ['1024x1024', '2048x2048', '4096x4096'],
  },
};

// Get random item from array
export function randomItem(array) {
  return array[Math.floor(Math.random() * array.length)];
}

// Get random test user
export function getRandomUser() {
  return randomItem(TEST_USERS);
}

// Get random test data
export function getRandomTestData() {
  return {
    modelId: randomItem(config.testData.modelIds),
    poseId: randomItem(config.testData.poseIds),
    environment: randomItem(config.testData.environments),
    lighting: randomItem(config.testData.lighting),
    outputFormat: randomItem(config.testData.outputFormats),
    outputResolution: randomItem(config.testData.outputResolutions),
  };
}

// Sleep durations (in seconds)
export const sleepDurations = {
  short: 1,
  medium: 3,
  long: 5,
  polling: 3, // Generation status polling interval
};
