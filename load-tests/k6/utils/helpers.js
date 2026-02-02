import { check, sleep } from 'k6';
import http from 'k6/http';

// Helper function to make authenticated requests
export function authenticatedRequest(method, url, body, token, tags = {}) {
  const params = {
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`,
    },
    tags: tags,
  };
  
  let response;
  if (method === 'GET') {
    response = http.get(url, params);
  } else if (method === 'POST') {
    response = http.post(url, JSON.stringify(body), params);
  } else if (method === 'PUT') {
    response = http.put(url, JSON.stringify(body), params);
  } else if (method === 'DELETE') {
    response = http.del(url, params);
  }
  
  return response;
}

// Helper function to upload a file
export function uploadFile(url, fileData, token, tags = {}) {
  const boundary = '----WebKitFormBoundary' + Math.random().toString(36).substring(2);
  
  const body = 
    `--${boundary}\r\n` +
    `Content-Disposition: form-data; name="file"; filename="test-product.jpg"\r\n` +
    `Content-Type: image/jpeg\r\n\r\n` +
    fileData +
    `\r\n--${boundary}--\r\n`;
  
  const params = {
    headers: {
      'Content-Type': `multipart/form-data; boundary=${boundary}`,
      'Authorization': `Bearer ${token}`,
    },
    tags: tags,
  };
  
  return http.post(url, body, params);
}

// Helper function to poll for generation completion
export function pollGenerationStatus(generationId, token, maxAttempts = 60, pollInterval = 3) {
  const url = `${__ENV.API_BASE_URL}/generations/${generationId}`;
  let attempts = 0;
  let status = 'queued';
  let response;
  
  while (attempts < maxAttempts && status !== 'completed' && status !== 'failed') {
    response = authenticatedRequest('GET', url, null, token, { endpoint: 'api' });
    
    check(response, {
      'generation status check successful': (r) => r.status === 200,
    });
    
    if (response.status === 200) {
      const data = JSON.parse(response.body);
      status = data.status;
      
      if (status === 'completed' || status === 'failed') {
        return {
          success: status === 'completed',
          attempts: attempts + 1,
          response: data,
        };
      }
    }
    
    sleep(pollInterval);
    attempts++;
  }
  
  // Timeout
  return {
    success: false,
    attempts: attempts,
    response: null,
    timeout: true,
  };
}

// Helper function to perform login
export function login(email, password) {
  const url = `${__ENV.API_BASE_URL}/auth/login`;
  const payload = {
    email: email,
    password: password,
  };
  
  const response = http.post(url, JSON.stringify(payload), {
    headers: { 'Content-Type': 'application/json' },
    tags: { endpoint: 'auth' },
  });
  
  const success = check(response, {
    'login successful': (r) => r.status === 200,
    'login returns token': (r) => {
      if (r.status === 200) {
        const body = JSON.parse(r.body);
        return body.session && body.session.access_token;
      }
      return false;
    },
  });
  
  if (success && response.status === 200) {
    const body = JSON.parse(response.body);
    return body.session.access_token;
  }
  
  return null;
}

// Helper function to perform signup
export function signup(email, password, fullName) {
  const url = `${__ENV.API_BASE_URL}/auth/signup`;
  const payload = {
    email: email,
    password: password,
    fullName: fullName,
  };
  
  const response = http.post(url, JSON.stringify(payload), {
    headers: { 'Content-Type': 'application/json' },
    tags: { endpoint: 'auth' },
  });
  
  const success = check(response, {
    'signup successful': (r) => r.status === 200 || r.status === 201,
    'signup returns token': (r) => {
      if (r.status === 200 || r.status === 201) {
        const body = JSON.parse(r.body);
        return body.session && body.session.access_token;
      }
      return false;
    },
  });
  
  if (success && (response.status === 200 || response.status === 201)) {
    const body = JSON.parse(response.body);
    return body.session.access_token;
  }
  
  return null;
}

// Helper function to check response time
export function checkResponseTime(response, maxTime, description) {
  return check(response, {
    [`${description} response time < ${maxTime}ms`]: (r) => r.timings.duration < maxTime,
  });
}

// Helper function to generate random string
export function randomString(length) {
  const chars = 'abcdefghijklmnopqrstuvwxyz0123456789';
  let result = '';
  for (let i = 0; i < length; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
}

// Helper function to create test image data (mock)
export function createTestImageData() {
  // In a real scenario, you would load actual image files
  // For load testing, we can use a small mock image or load from file
  // This is a placeholder - replace with actual image loading
  return 'mock-image-data';
}

// Helper function to measure custom metric
export function measureDuration(startTime) {
  return Date.now() - startTime;
}

// Helper function to log error details
export function logError(response, context) {
  console.error(`Error in ${context}:`);
  console.error(`  Status: ${response.status}`);
  console.error(`  Body: ${response.body}`);
}

// Helper function to validate JSON response
export function validateJsonResponse(response) {
  try {
    JSON.parse(response.body);
    return true;
  } catch (e) {
    return false;
  }
}
