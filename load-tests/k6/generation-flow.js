import { check, sleep } from 'k6';
import { Counter, Trend } from 'k6/metrics';
import { config, getRandomUser, getRandomTestData, sleepDurations } from './utils/config.js';
import { thresholds } from './utils/thresholds.js';
import { 
  login, 
  authenticatedRequest, 
  pollGenerationStatus,
  checkResponseTime,
  createTestImageData 
} from './utils/helpers.js';

// Custom metrics
const generationDuration = new Trend('generation_duration');
const generationSuccessRate = new Counter('generation_success');
const generationFailureRate = new Counter('generation_failure');
const pollingAttempts = new Trend('polling_attempts');

// Test configuration
export const options = {
  stages: config.stages.target,
  thresholds: {
    ...thresholds,
    generation_duration: ['p(90)<180000'], // 3 minutes
    generation_success_rate: ['rate>0.95'],
  },
};

export default function () {
  // Test scenario: Generation flow
  // 1. Login
  // 2. Upload product image
  // 3. Select model and settings
  // 4. Initiate generation
  // 5. Poll for completion
  // 6. Verify result
  
  // Step 1: Login
  const user = getRandomUser();
  const token = login(user.email, user.password);
  
  if (!token) {
    console.error('Login failed, skipping generation test');
    return;
  }
  
  sleep(sleepDurations.short);
  
  // Step 2: Upload product image
  const uploadUrl = `${__ENV.API_BASE_URL}/uploads`;
  const imageData = createTestImageData();
  
  // Note: In real scenario, load actual image file
  // For now, we'll simulate with a mock upload
  const uploadPayload = {
    file: imageData,
    productName: `Test Product ${Date.now()}`,
    category: 'apparel',
  };
  
  const uploadResponse = authenticatedRequest(
    'POST',
    uploadUrl,
    uploadPayload,
    token,
    { endpoint: 'upload' }
  );
  
  const uploadSuccess = check(uploadResponse, {
    'upload successful': (r) => r.status === 200 || r.status === 201,
    'upload returns uploadId': (r) => {
      if (r.status === 200 || r.status === 201) {
        const body = JSON.parse(r.body);
        return body.uploadId;
      }
      return false;
    },
  });
  
  if (!uploadSuccess) {
    console.error('Upload failed, skipping generation');
    return;
  }
  
  const uploadData = JSON.parse(uploadResponse.body);
  const uploadId = uploadData.uploadId;
  
  sleep(sleepDurations.medium);
  
  // Step 3: Get random test data for generation
  const testData = getRandomTestData();
  
  // Step 4: Initiate generation
  const generateUrl = `${__ENV.API_BASE_URL}/generate`;
  const generatePayload = {
    uploadId: uploadId,
    modelId: testData.modelId,
    poseId: testData.poseId,
    environment: testData.environment,
    lighting: testData.lighting,
    outputFormat: testData.outputFormat,
    outputResolution: testData.outputResolution,
  };
  
  const generationStartTime = Date.now();
  
  const generateResponse = authenticatedRequest(
    'POST',
    generateUrl,
    generatePayload,
    token,
    { endpoint: 'api' }
  );
  
  const generateSuccess = check(generateResponse, {
    'generation initiated': (r) => r.status === 200 || r.status === 201,
    'generation returns jobId': (r) => {
      if (r.status === 200 || r.status === 201) {
        const body = JSON.parse(r.body);
        return body.jobId;
      }
      return false;
    },
  });
  
  if (!generateSuccess) {
    console.error('Generation initiation failed');
    generationFailureRate.add(1);
    return;
  }
  
  const generateData = JSON.parse(generateResponse.body);
  const jobId = generateData.jobId;
  
  sleep(sleepDurations.polling);
  
  // Step 5: Poll for completion
  const pollResult = pollGenerationStatus(jobId, token, 60, sleepDurations.polling);
  
  const generationEndTime = Date.now();
  const totalDuration = generationEndTime - generationStartTime;
  
  generationDuration.add(totalDuration);
  pollingAttempts.add(pollResult.attempts);
  
  // Step 6: Verify result
  if (pollResult.success) {
    generationSuccessRate.add(1);
    
    check(pollResult.response, {
      'generation has result URL': (r) => r.resultUrl && r.resultUrl.length > 0,
      'generation has thumbnail URL': (r) => r.thumbnailUrl && r.thumbnailUrl.length > 0,
      'generation completed in time': () => totalDuration < 180000, // 3 minutes
    });
  } else {
    generationFailureRate.add(1);
    
    if (pollResult.timeout) {
      console.error(`Generation ${jobId} timed out after ${pollResult.attempts} attempts`);
    } else {
      console.error(`Generation ${jobId} failed`);
    }
  }
  
  sleep(sleepDurations.medium);
}

export function handleSummary(data) {
  return {
    'results/generation-flow-summary.json': JSON.stringify(data, null, 2),
    stdout: textSummary(data, { indent: ' ', enableColors: true }),
  };
}

function textSummary(data, options) {
  const indent = options.indent || '';
  
  let summary = '\n' + indent + '=== Generation Flow Load Test Summary ===\n\n';
  
  // Test configuration
  summary += indent + 'Test Configuration:\n';
  summary += indent + `  Duration: ${data.state.testRunDurationMs / 1000}s\n`;
  summary += indent + `  VUs: ${data.metrics.vus.values.max}\n`;
  summary += indent + `  Iterations: ${data.metrics.iterations.values.count}\n\n`;
  
  // Key metrics
  summary += indent + 'Performance Metrics:\n';
  summary += indent + `  Generation Duration (p90): ${(data.metrics.generation_duration?.values['p(90)'] / 1000).toFixed(2)}s\n`;
  summary += indent + `  Generation Duration (avg): ${(data.metrics.generation_duration?.values.avg / 1000).toFixed(2)}s\n`;
  summary += indent + `  Generation Duration (max): ${(data.metrics.generation_duration?.values.max / 1000).toFixed(2)}s\n`;
  summary += indent + `  Polling Attempts (avg): ${data.metrics.polling_attempts?.values.avg.toFixed(2)}\n`;
  summary += indent + `  HTTP Request Duration (p95): ${data.metrics.http_req_duration?.values['p(95)'].toFixed(2)}ms\n\n`;
  
  // Success rates
  const totalGenerations = data.metrics.generation_success?.values.count + data.metrics.generation_failure?.values.count;
  const successRate = totalGenerations > 0 
    ? (data.metrics.generation_success?.values.count / totalGenerations * 100).toFixed(2)
    : 0;
  
  summary += indent + 'Success Rates:\n';
  summary += indent + `  Successful Generations: ${data.metrics.generation_success?.values.count}\n`;
  summary += indent + `  Failed Generations: ${data.metrics.generation_failure?.values.count}\n`;
  summary += indent + `  Success Rate: ${successRate}%\n\n`;
  
  // Threshold results
  summary += indent + 'Threshold Results:\n';
  for (const [name, result] of Object.entries(data.thresholds || {})) {
    const status = result.ok ? '✓ PASS' : '✗ FAIL';
    summary += indent + `  ${status}: ${name}\n`;
  }
  
  // Performance assessment
  summary += '\n' + indent + 'Performance Assessment:\n';
  const p90Duration = data.metrics.generation_duration?.values['p(90)'] || 0;
  if (p90Duration < 180000) {
    summary += indent + `  ✓ Generation time meets requirement (P90 < 3 minutes)\n`;
  } else {
    summary += indent + `  ✗ Generation time exceeds requirement (P90 >= 3 minutes)\n`;
  }
  
  if (successRate >= 95) {
    summary += indent + `  ✓ Success rate meets requirement (>= 95%)\n`;
  } else {
    summary += indent + `  ✗ Success rate below requirement (< 95%)\n`;
  }
  
  return summary;
}
