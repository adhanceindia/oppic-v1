import { check, sleep, group } from 'k6';
import http from 'k6/http';
import { Counter, Trend, Rate } from 'k6/metrics';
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
const userJourneyDuration = new Trend('user_journey_duration');
const userJourneySuccess = new Rate('user_journey_success');
const generationDuration = new Trend('generation_duration');
const downloadDuration = new Trend('download_duration');

// Test configuration
export const options = {
  stages: config.stages.target,
  thresholds: {
    ...thresholds,
    user_journey_duration: ['p(95)<300000'], // 5 minutes for complete journey
    user_journey_success: ['rate>0.90'], // 90% of journeys should complete successfully
  },
};

export default function () {
  const journeyStartTime = Date.now();
  let journeySuccess = true;
  
  // Complete user journey:
  // 1. Login
  // 2. Browse models
  // 3. Upload product image
  // 4. Configure generation settings
  // 5. Initiate generation
  // 6. Poll for completion
  // 7. View result
  // 8. Download image
  // 9. View generation history
  
  const user = getRandomUser();
  let token;
  
  // Group 1: Authentication
  group('Authentication', function () {
    token = login(user.email, user.password);
    
    if (!token) {
      console.error('Login failed, aborting user journey');
      journeySuccess = false;
      return;
    }
    
    check(token, {
      'user authenticated': (t) => t !== null && t.length > 0,
    });
  });
  
  if (!journeySuccess) {
    userJourneySuccess.add(0);
    return;
  }
  
  sleep(sleepDurations.short);
  
  // Group 2: Browse Models
  group('Browse Models', function () {
    const modelsUrl = `${__ENV.API_BASE_URL}/models`;
    const modelsResponse = authenticatedRequest('GET', modelsUrl, null, token, { endpoint: 'api' });
    
    const modelsCheck = check(modelsResponse, {
      'models loaded': (r) => r.status === 200,
      'models list not empty': (r) => {
        if (r.status === 200) {
          const body = JSON.parse(r.body);
          return body.models && body.models.length > 0;
        }
        return false;
      },
    });
    
    checkResponseTime(modelsResponse, 800, 'models API');
    
    if (!modelsCheck) {
      journeySuccess = false;
    }
  });
  
  sleep(sleepDurations.medium);
  
  // Group 3: Upload Product Image
  let uploadId;
  group('Upload Product Image', function () {
    const uploadUrl = `${__ENV.API_BASE_URL}/uploads`;
    const imageData = createTestImageData();
    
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
    
    const uploadCheck = check(uploadResponse, {
      'upload successful': (r) => r.status === 200 || r.status === 201,
      'upload returns uploadId': (r) => {
        if (r.status === 200 || r.status === 201) {
          const body = JSON.parse(r.body);
          return body.uploadId;
        }
        return false;
      },
    });
    
    if (uploadCheck && (uploadResponse.status === 200 || uploadResponse.status === 201)) {
      const uploadData = JSON.parse(uploadResponse.body);
      uploadId = uploadData.uploadId;
    } else {
      journeySuccess = false;
    }
  });
  
  if (!journeySuccess) {
    userJourneySuccess.add(0);
    return;
  }
  
  sleep(sleepDurations.medium);
  
  // Group 4: Configure and Initiate Generation
  let jobId;
  const generationStartTime = Date.now();
  
  group('Initiate Generation', function () {
    const testData = getRandomTestData();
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
    
    const generateResponse = authenticatedRequest(
      'POST',
      generateUrl,
      generatePayload,
      token,
      { endpoint: 'api' }
    );
    
    const generateCheck = check(generateResponse, {
      'generation initiated': (r) => r.status === 200 || r.status === 201,
      'generation returns jobId': (r) => {
        if (r.status === 200 || r.status === 201) {
          const body = JSON.parse(r.body);
          return body.jobId;
        }
        return false;
      },
    });
    
    if (generateCheck && (generateResponse.status === 200 || generateResponse.status === 201)) {
      const generateData = JSON.parse(generateResponse.body);
      jobId = generateData.jobId;
    } else {
      journeySuccess = false;
    }
  });
  
  if (!journeySuccess) {
    userJourneySuccess.add(0);
    return;
  }
  
  sleep(sleepDurations.polling);
  
  // Group 5: Poll for Generation Completion
  let resultUrl;
  group('Wait for Generation', function () {
    const pollResult = pollGenerationStatus(jobId, token, 60, sleepDurations.polling);
    
    const generationEndTime = Date.now();
    const totalDuration = generationEndTime - generationStartTime;
    generationDuration.add(totalDuration);
    
    if (pollResult.success) {
      check(pollResult.response, {
        'generation completed': () => true,
        'generation has result URL': (r) => r.resultUrl && r.resultUrl.length > 0,
      });
      
      resultUrl = pollResult.response.resultUrl;
    } else {
      journeySuccess = false;
      console.error(`Generation failed or timed out for job ${jobId}`);
    }
  });
  
  if (!journeySuccess) {
    userJourneySuccess.add(0);
    return;
  }
  
  sleep(sleepDurations.short);
  
  // Group 6: View Result
  group('View Result', function () {
    const generationUrl = `${__ENV.API_BASE_URL}/generations/${jobId}`;
    const resultResponse = authenticatedRequest('GET', generationUrl, null, token, { endpoint: 'api' });
    
    check(resultResponse, {
      'result retrieved': (r) => r.status === 200,
      'result has image URL': (r) => {
        if (r.status === 200) {
          const body = JSON.parse(r.body);
          return body.resultUrl && body.resultUrl.length > 0;
        }
        return false;
      },
    });
    
    checkResponseTime(resultResponse, 800, 'result retrieval');
  });
  
  sleep(sleepDurations.short);
  
  // Group 7: Download Image
  group('Download Image', function () {
    const downloadStartTime = Date.now();
    const downloadUrl = `${__ENV.API_BASE_URL}/generations/${jobId}/download`;
    
    const downloadResponse = authenticatedRequest('GET', downloadUrl, null, token, { endpoint: 'download' });
    
    const downloadEndTime = Date.now();
    downloadDuration.add(downloadEndTime - downloadStartTime);
    
    check(downloadResponse, {
      'download successful': (r) => r.status === 200,
      'download returns signed URL': (r) => {
        if (r.status === 200) {
          const body = JSON.parse(r.body);
          return body.downloadUrl && body.downloadUrl.length > 0;
        }
        return false;
      },
    });
    
    checkResponseTime(downloadResponse, 2000, 'download');
  });
  
  sleep(sleepDurations.short);
  
  // Group 8: View Generation History
  group('View History', function () {
    const historyUrl = `${__ENV.API_BASE_URL}/generations?page=1&limit=20`;
    const historyResponse = authenticatedRequest('GET', historyUrl, null, token, { endpoint: 'api' });
    
    check(historyResponse, {
      'history loaded': (r) => r.status === 200,
      'history contains generations': (r) => {
        if (r.status === 200) {
          const body = JSON.parse(r.body);
          return body.generations && body.generations.length > 0;
        }
        return false;
      },
    });
    
    checkResponseTime(historyResponse, 800, 'history API');
  });
  
  // Calculate total journey duration
  const journeyEndTime = Date.now();
  const totalJourneyDuration = journeyEndTime - journeyStartTime;
  userJourneyDuration.add(totalJourneyDuration);
  
  // Record journey success
  userJourneySuccess.add(journeySuccess ? 1 : 0);
  
  sleep(sleepDurations.long);
}

export function handleSummary(data) {
  return {
    'results/full-user-journey-summary.json': JSON.stringify(data, null, 2),
    'results/full-user-journey-summary.html': htmlSummary(data),
    stdout: textSummary(data, { indent: ' ', enableColors: true }),
  };
}

function textSummary(data, options) {
  const indent = options.indent || '';
  
  let summary = '\n' + indent + '=== Full User Journey Load Test Summary ===\n\n';
  
  // Test configuration
  summary += indent + 'Test Configuration:\n';
  summary += indent + `  Duration: ${(data.state.testRunDurationMs / 1000).toFixed(0)}s\n`;
  summary += indent + `  Max VUs: ${data.metrics.vus.values.max}\n`;
  summary += indent + `  Total Iterations: ${data.metrics.iterations.values.count}\n\n`;
  
  // Key metrics
  summary += indent + 'Performance Metrics:\n';
  summary += indent + `  User Journey Duration (p95): ${(data.metrics.user_journey_duration?.values['p(95)'] / 1000).toFixed(2)}s\n`;
  summary += indent + `  User Journey Duration (avg): ${(data.metrics.user_journey_duration?.values.avg / 1000).toFixed(2)}s\n`;
  summary += indent + `  Generation Duration (p90): ${(data.metrics.generation_duration?.values['p(90)'] / 1000).toFixed(2)}s\n`;
  summary += indent + `  Download Duration (avg): ${data.metrics.download_duration?.values.avg.toFixed(2)}ms\n`;
  summary += indent + `  API Response Time (p95): ${data.metrics.http_req_duration?.values['p(95)'].toFixed(2)}ms\n`;
  summary += indent + `  HTTP Error Rate: ${(data.metrics.http_req_failed?.values.rate * 100).toFixed(2)}%\n\n`;
  
  // Success rates
  const successRate = (data.metrics.user_journey_success?.values.rate * 100).toFixed(2);
  
  summary += indent + 'Success Rates:\n';
  summary += indent + `  Successful Journeys: ${successRate}%\n`;
  summary += indent + `  Total Requests: ${data.metrics.http_reqs?.values.count}\n`;
  summary += indent + `  Failed Requests: ${(data.metrics.http_req_failed?.values.count || 0)}\n\n`;
  
  // Threshold results
  summary += indent + 'Threshold Results:\n';
  let passedThresholds = 0;
  let totalThresholds = 0;
  
  for (const [name, result] of Object.entries(data.thresholds || {})) {
    totalThresholds++;
    if (result.ok) passedThresholds++;
    const status = result.ok ? '✓ PASS' : '✗ FAIL';
    summary += indent + `  ${status}: ${name}\n`;
  }
  
  summary += '\n' + indent + `Thresholds: ${passedThresholds}/${totalThresholds} passed\n`;
  
  // Overall assessment
  summary += '\n' + indent + '=== Overall Assessment ===\n';
  
  const allThresholdsPassed = passedThresholds === totalThresholds;
  const apiResponseOk = (data.metrics.http_req_duration?.values['p(95)'] || 0) < 800;
  const generationTimeOk = (data.metrics.generation_duration?.values['p(90)'] || 0) < 180000;
  const successRateOk = parseFloat(successRate) >= 90;
  
  if (allThresholdsPassed && apiResponseOk && generationTimeOk && successRateOk) {
    summary += indent + '✓ System meets all performance requirements\n';
    summary += indent + '✓ Ready for production deployment with 100 concurrent users\n';
  } else {
    summary += indent + '✗ System does not meet all performance requirements\n';
    summary += indent + '✗ Performance optimization needed before production deployment\n';
    
    if (!apiResponseOk) {
      summary += indent + '  - API response time exceeds 800ms (P95)\n';
    }
    if (!generationTimeOk) {
      summary += indent + '  - Generation time exceeds 3 minutes (P90)\n';
    }
    if (!successRateOk) {
      summary += indent + '  - Success rate below 90%\n';
    }
  }
  
  return summary;
}

function htmlSummary(data) {
  // Generate HTML report
  return `
<!DOCTYPE html>
<html>
<head>
  <title>Load Test Report - Full User Journey</title>
  <style>
    body { font-family: Arial, sans-serif; margin: 40px; }
    h1 { color: #333; }
    h2 { color: #666; margin-top: 30px; }
    table { border-collapse: collapse; width: 100%; margin: 20px 0; }
    th, td { border: 1px solid #ddd; padding: 12px; text-align: left; }
    th { background-color: #f2f2f2; }
    .pass { color: green; font-weight: bold; }
    .fail { color: red; font-weight: bold; }
    .metric { background-color: #f9f9f9; padding: 10px; margin: 10px 0; border-left: 4px solid #4CAF50; }
  </style>
</head>
<body>
  <h1>Load Test Report: Full User Journey</h1>
  <p><strong>Date:</strong> ${new Date().toISOString()}</p>
  <p><strong>Duration:</strong> ${(data.state.testRunDurationMs / 1000).toFixed(0)}s</p>
  <p><strong>Max Concurrent Users:</strong> ${data.metrics.vus.values.max}</p>
  
  <h2>Performance Metrics</h2>
  <div class="metric">
    <strong>API Response Time (P95):</strong> ${data.metrics.http_req_duration?.values['p(95)'].toFixed(2)}ms
    ${(data.metrics.http_req_duration?.values['p(95)'] || 0) < 800 ? '<span class="pass">✓ PASS</span>' : '<span class="fail">✗ FAIL</span>'}
  </div>
  <div class="metric">
    <strong>Generation Time (P90):</strong> ${(data.metrics.generation_duration?.values['p(90)'] / 1000).toFixed(2)}s
    ${(data.metrics.generation_duration?.values['p(90)'] || 0) < 180000 ? '<span class="pass">✓ PASS</span>' : '<span class="fail">✗ FAIL</span>'}
  </div>
  <div class="metric">
    <strong>User Journey Success Rate:</strong> ${(data.metrics.user_journey_success?.values.rate * 100).toFixed(2)}%
    ${(data.metrics.user_journey_success?.values.rate || 0) >= 0.90 ? '<span class="pass">✓ PASS</span>' : '<span class="fail">✗ FAIL</span>'}
  </div>
  
  <h2>Threshold Results</h2>
  <table>
    <tr>
      <th>Threshold</th>
      <th>Status</th>
    </tr>
    ${Object.entries(data.thresholds || {}).map(([name, result]) => `
      <tr>
        <td>${name}</td>
        <td class="${result.ok ? 'pass' : 'fail'}">${result.ok ? '✓ PASS' : '✗ FAIL'}</td>
      </tr>
    `).join('')}
  </table>
</body>
</html>
  `;
}
