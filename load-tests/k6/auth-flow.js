import { check, sleep } from 'k6';
import http from 'k6/http';
import { Counter, Trend } from 'k6/metrics';
import { config, getRandomUser, sleepDurations } from './utils/config.js';
import { thresholds } from './utils/thresholds.js';
import { login, signup, randomString, checkResponseTime } from './utils/helpers.js';

// Custom metrics
const loginDuration = new Trend('login_duration');
const signupDuration = new Trend('signup_duration');
const loginSuccessRate = new Counter('login_success');
const signupSuccessRate = new Counter('signup_success');

// Test configuration
export const options = {
  stages: config.stages.target,
  thresholds: thresholds,
};

export default function () {
  // Test scenario: Authentication flow
  // 1. Signup (20% of users)
  // 2. Login (80% of users)
  // 3. Validate session
  
  const shouldSignup = Math.random() < 0.2;
  let token;
  
  if (shouldSignup) {
    // Signup flow
    const email = `loadtest-${randomString(10)}@oppic.io`;
    const password = 'LoadTest123!';
    const fullName = `Load Test User ${randomString(5)}`;
    
    const startTime = Date.now();
    token = signup(email, password, fullName);
    const duration = Date.now() - startTime;
    
    loginDuration.add(duration);
    
    if (token) {
      signupSuccessRate.add(1);
    } else {
      signupSuccessRate.add(0);
    }
    
    sleep(sleepDurations.short);
  } else {
    // Login flow
    const user = getRandomUser();
    
    const startTime = Date.now();
    token = login(user.email, user.password);
    const duration = Date.now() - startTime;
    
    loginDuration.add(duration);
    
    if (token) {
      loginSuccessRate.add(1);
    } else {
      loginSuccessRate.add(0);
      return; // Can't continue without token
    }
    
    sleep(sleepDurations.short);
  }
  
  // Validate session
  if (token) {
    const sessionUrl = `${__ENV.API_BASE_URL}/auth/session`;
    const sessionResponse = http.get(sessionUrl, {
      headers: {
        'Authorization': `Bearer ${token}`,
      },
      tags: { endpoint: 'auth' },
    });
    
    check(sessionResponse, {
      'session validation successful': (r) => r.status === 200,
      'session returns user data': (r) => {
        if (r.status === 200) {
          const body = JSON.parse(r.body);
          return body.user && body.user.email;
        }
        return false;
      },
    });
    
    checkResponseTime(sessionResponse, 500, 'session validation');
  }
  
  sleep(sleepDurations.medium);
}

export function handleSummary(data) {
  return {
    'results/auth-flow-summary.json': JSON.stringify(data, null, 2),
    stdout: textSummary(data, { indent: ' ', enableColors: true }),
  };
}

function textSummary(data, options) {
  const indent = options.indent || '';
  const enableColors = options.enableColors || false;
  
  let summary = '\n' + indent + '=== Authentication Flow Load Test Summary ===\n\n';
  
  // Test configuration
  summary += indent + 'Test Configuration:\n';
  summary += indent + `  Duration: ${data.state.testRunDurationMs / 1000}s\n`;
  summary += indent + `  VUs: ${data.metrics.vus.values.max}\n`;
  summary += indent + `  Iterations: ${data.metrics.iterations.values.count}\n\n`;
  
  // Key metrics
  summary += indent + 'Performance Metrics:\n';
  summary += indent + `  Login Duration (avg): ${data.metrics.login_duration?.values.avg.toFixed(2)}ms\n`;
  summary += indent + `  Signup Duration (avg): ${data.metrics.signup_duration?.values.avg.toFixed(2)}ms\n`;
  summary += indent + `  HTTP Request Duration (p95): ${data.metrics.http_req_duration?.values['p(95)'].toFixed(2)}ms\n`;
  summary += indent + `  HTTP Request Failed Rate: ${(data.metrics.http_req_failed?.values.rate * 100).toFixed(2)}%\n\n`;
  
  // Success rates
  summary += indent + 'Success Rates:\n';
  summary += indent + `  Login Success: ${data.metrics.login_success?.values.count} / ${data.metrics.iterations.values.count}\n`;
  summary += indent + `  Signup Success: ${data.metrics.signup_success?.values.count}\n\n`;
  
  // Threshold results
  summary += indent + 'Threshold Results:\n';
  for (const [name, result] of Object.entries(data.thresholds || {})) {
    const status = result.ok ? '✓ PASS' : '✗ FAIL';
    summary += indent + `  ${status}: ${name}\n`;
  }
  
  return summary;
}
