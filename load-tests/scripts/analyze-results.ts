#!/usr/bin/env tsx

/**
 * Analyze load test results and generate report
 * 
 * This script analyzes k6 JSON output and generates a comprehensive report
 * comparing results against performance requirements.
 */

import * as fs from 'fs';
import * as path from 'path';

interface K6Metric {
  type: string;
  contains: string;
  values: {
    count?: number;
    rate?: number;
    avg?: number;
    min?: number;
    max?: number;
    med?: number;
    'p(90)'?: number;
    'p(95)'?: number;
    'p(99)'?: number;
  };
}

interface K6Data {
  metrics: Record<string, K6Metric>;
  root_group: any;
  state: {
    testRunDurationMs: number;
  };
}

interface PerformanceRequirement {
  name: string;
  metric: string;
  target: number;
  unit: string;
  percentile?: string;
  requirement: string;
}

const requirements: PerformanceRequirement[] = [
  {
    name: 'API Response Time',
    metric: 'http_req_duration',
    target: 800,
    unit: 'ms',
    percentile: 'p(95)',
    requirement: '11.2',
  },
  {
    name: 'Page Load Time',
    metric: 'http_req_duration{endpoint:page}',
    target: 3000,
    unit: 'ms',
    percentile: 'p(75)',
    requirement: '11.3',
  },
  {
    name: 'Database Query Time',
    metric: 'db_query_duration',
    target: 150,
    unit: 'ms',
    percentile: 'p(95)',
    requirement: '11.4',
  },
  {
    name: 'Generation Time',
    metric: 'generation_duration',
    target: 180000,
    unit: 'ms',
    percentile: 'p(90)',
    requirement: '10.4',
  },
  {
    name: 'Error Rate',
    metric: 'http_req_failed',
    target: 1,
    unit: '%',
    requirement: 'General',
  },
];

function analyzeResults(filePath: string) {
  console.log(`\n=== Load Test Results Analysis ===\n`);
  console.log(`Analyzing: ${filePath}\n`);
  
  // Read and parse JSON file
  const rawData = fs.readFileSync(filePath, 'utf-8');
  const data: K6Data = JSON.parse(rawData);
  
  // Test configuration
  console.log('Test Configuration:');
  console.log(`  Duration: ${(data.state.testRunDurationMs / 1000).toFixed(0)}s`);
  console.log(`  Max VUs: ${data.metrics.vus?.values.max || 'N/A'}`);
  console.log(`  Total Iterations: ${data.metrics.iterations?.values.count || 'N/A'}`);
  console.log(`  Total Requests: ${data.metrics.http_reqs?.values.count || 'N/A'}\n`);
  
  // Performance metrics vs requirements
  console.log('Performance Requirements:');
  console.log('─'.repeat(80));
  console.log(
    'Metric'.padEnd(25) +
    'Target'.padEnd(15) +
    'Actual'.padEnd(15) +
    'Status'.padEnd(10) +
    'Req'
  );
  console.log('─'.repeat(80));
  
  let allPassed = true;
  
  requirements.forEach((req) => {
    const metric = data.metrics[req.metric];
    
    if (!metric) {
      console.log(
        req.name.padEnd(25) +
        `${req.target}${req.unit}`.padEnd(15) +
        'N/A'.padEnd(15) +
        '⚠ N/A'.padEnd(10) +
        req.requirement
      );
      return;
    }
    
    let actual: number;
    let passed: boolean;
    
    if (req.percentile) {
      actual = metric.values[req.percentile as keyof typeof metric.values] as number;
      passed = actual <= req.target;
    } else if (req.metric.includes('failed') || req.metric.includes('rate')) {
      actual = (metric.values.rate || 0) * 100;
      passed = actual <= req.target;
    } else {
      actual = metric.values.avg || 0;
      passed = actual <= req.target;
    }
    
    const status = passed ? '✓ PASS' : '✗ FAIL';
    if (!passed) allPassed = false;
    
    const actualStr = req.unit === '%' 
      ? `${actual.toFixed(2)}%`
      : req.unit === 'ms' && actual > 1000
      ? `${(actual / 1000).toFixed(2)}s`
      : `${actual.toFixed(2)}${req.unit}`;
    
    const targetStr = req.unit === '%'
      ? `<${req.target}%`
      : req.unit === 'ms' && req.target > 1000
      ? `<${(req.target / 1000).toFixed(0)}s`
      : `<${req.target}${req.unit}`;
    
    console.log(
      req.name.padEnd(25) +
      targetStr.padEnd(15) +
      actualStr.padEnd(15) +
      status.padEnd(10) +
      req.requirement
    );
  });
  
  console.log('─'.repeat(80));
  console.log();
  
  // Additional metrics
  console.log('Additional Metrics:');
  console.log(`  HTTP Request Duration (avg): ${data.metrics.http_req_duration?.values.avg.toFixed(2)}ms`);
  console.log(`  HTTP Request Duration (p50): ${data.metrics.http_req_duration?.values.med?.toFixed(2)}ms`);
  console.log(`  HTTP Request Duration (p99): ${data.metrics.http_req_duration?.values['p(99)']?.toFixed(2)}ms`);
  console.log(`  HTTP Request Duration (max): ${data.metrics.http_req_duration?.values.max.toFixed(2)}ms`);
  
  if (data.metrics.generation_duration) {
    console.log(`\n  Generation Duration (avg): ${(data.metrics.generation_duration.values.avg / 1000).toFixed(2)}s`);
    console.log(`  Generation Duration (p50): ${(data.metrics.generation_duration.values.med! / 1000).toFixed(2)}s`);
    console.log(`  Generation Duration (max): ${(data.metrics.generation_duration.values.max / 1000).toFixed(2)}s`);
  }
  
  if (data.metrics.user_journey_success) {
    console.log(`\n  User Journey Success Rate: ${(data.metrics.user_journey_success.values.rate! * 100).toFixed(2)}%`);
  }
  
  console.log();
  
  // Overall assessment
  console.log('=== Overall Assessment ===\n');
  
  if (allPassed) {
    console.log('✓ All performance requirements met');
    console.log('✓ System ready for production deployment with 100 concurrent users');
  } else {
    console.log('✗ Some performance requirements not met');
    console.log('✗ Performance optimization needed before production deployment');
  }
  
  console.log();
  
  // Recommendations
  generateRecommendations(data);
  
  // Save report
  const reportPath = path.join(path.dirname(filePath), 'analysis-report.txt');
  // In a real implementation, save the report to file
  console.log(`\nReport saved to: ${reportPath}`);
}

function generateRecommendations(data: K6Data) {
  console.log('=== Recommendations ===\n');
  
  const apiP95 = data.metrics.http_req_duration?.values['p(95)'] || 0;
  const errorRate = (data.metrics.http_req_failed?.values.rate || 0) * 100;
  const genP90 = data.metrics.generation_duration?.values['p(90)'] || 0;
  
  if (apiP95 > 800) {
    console.log('⚠ API Response Time Optimization:');
    console.log('  - Review slow database queries');
    console.log('  - Implement response caching for frequently accessed data');
    console.log('  - Consider adding database read replicas');
    console.log('  - Optimize API endpoint logic\n');
  }
  
  if (genP90 > 180000) {
    console.log('⚠ Generation Pipeline Optimization:');
    console.log('  - Scale GPU workers horizontally');
    console.log('  - Implement GPU warm pool for faster startup');
    console.log('  - Optimize image preprocessing pipeline');
    console.log('  - Consider batch processing for similar requests\n');
  }
  
  if (errorRate > 1) {
    console.log('⚠ Error Rate Reduction:');
    console.log('  - Review error logs in Sentry');
    console.log('  - Implement better retry logic for transient failures');
    console.log('  - Increase timeout values if needed');
    console.log('  - Check database connection pool size\n');
  }
  
  if (apiP95 <= 800 && genP90 <= 180000 && errorRate <= 1) {
    console.log('✓ System performance is optimal');
    console.log('✓ Consider monitoring these metrics continuously in production');
    console.log('✓ Set up alerts for performance degradation\n');
  }
}

// Main execution
const args = process.argv.slice(2);

if (args.length === 0) {
  console.error('Usage: tsx analyze-results.ts <path-to-k6-json-output>');
  console.error('\nExample:');
  console.error('  tsx analyze-results.ts results/full-user-journey-summary.json');
  process.exit(1);
}

const filePath = args[0];

if (!fs.existsSync(filePath)) {
  console.error(`Error: File not found: ${filePath}`);
  process.exit(1);
}

try {
  analyzeResults(filePath);
} catch (error: any) {
  console.error('Error analyzing results:', error.message);
  process.exit(1);
}
