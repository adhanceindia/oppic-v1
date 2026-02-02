// Performance thresholds based on requirements

export const thresholds = {
  // HTTP request duration - Requirement 11.2: API response time ≤800ms at P95
  http_req_duration: ['p(95)<800'],
  
  // HTTP request failed rate - Target <1% error rate
  http_req_failed: ['rate<0.01'],
  
  // Specific endpoint thresholds
  'http_req_duration{endpoint:api}': ['p(95)<800'],
  'http_req_duration{endpoint:page}': ['p(75)<3000'], // Requirement 11.3
  'http_req_duration{endpoint:auth}': ['p(95)<500'],
  'http_req_duration{endpoint:upload}': ['p(95)<5000'], // Allow more time for uploads
  'http_req_duration{endpoint:download}': ['p(95)<2000'],
  
  // Generation-specific - Requirement 10.4: ≤3 minutes at P90
  generation_duration: ['p(90)<180000'], // 3 minutes in milliseconds
  generation_success_rate: ['rate>0.95'], // Requirement 10.5: ≥95% success rate
  
  // Database queries - Requirement 11.4: ≤150ms at P95
  db_query_duration: ['p(95)<150'],
  
  // Iteration duration (complete user flow)
  iteration_duration: ['p(95)<300000'], // 5 minutes for complete flow
  
  // Checks (assertions)
  checks: ['rate>0.95'], // 95% of checks should pass
};

// Threshold descriptions for reporting
export const thresholdDescriptions = {
  http_req_duration: 'API Response Time (P95)',
  http_req_failed: 'HTTP Error Rate',
  'http_req_duration{endpoint:api}': 'API Endpoint Response Time (P95)',
  'http_req_duration{endpoint:page}': 'Page Load Time (P75)',
  'http_req_duration{endpoint:auth}': 'Authentication Response Time (P95)',
  'http_req_duration{endpoint:upload}': 'Upload Response Time (P95)',
  'http_req_duration{endpoint:download}': 'Download Response Time (P95)',
  generation_duration: 'Generation Completion Time (P90)',
  generation_success_rate: 'Generation Success Rate',
  db_query_duration: 'Database Query Time (P95)',
  iteration_duration: 'Complete User Flow Duration (P95)',
  checks: 'Assertion Pass Rate',
};

// Performance targets for reporting
export const performanceTargets = {
  apiResponseTime: {
    target: 800,
    unit: 'ms',
    percentile: 'P95',
    requirement: '11.2',
  },
  pageLoadTime: {
    target: 3000,
    unit: 'ms',
    percentile: 'P75',
    requirement: '11.3',
  },
  dbQueryTime: {
    target: 150,
    unit: 'ms',
    percentile: 'P95',
    requirement: '11.4',
  },
  generationTime: {
    target: 180000,
    unit: 'ms',
    percentile: 'P90',
    requirement: '10.4',
  },
  errorRate: {
    target: 1,
    unit: '%',
    requirement: 'General',
  },
  concurrentUsers: {
    target: 100,
    unit: 'users',
    requirement: '11.2',
  },
};
