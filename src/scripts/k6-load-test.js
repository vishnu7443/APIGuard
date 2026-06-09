import http from 'k6/http';
import { check, sleep } from 'k6';

export const options = {
  stages: [
    { duration: '30s', target: 100 },   // Ramp up to 100 virtual users
    { duration: '1m', target: 1000 },   // Scale up to 1,000 concurrent users
    { duration: '30s', target: 0 },      // Ramp down to 0
  ],
  thresholds: {
    // Assert that 95% of requests complete in under 15ms (accounting for network latency)
    http_req_duration: ['p(95)<15'],
    // Assert that less than 1% of requests fail with unexpected errors (e.g. 500 status codes)
    http_req_failed: ['rate<0.01'],
  },
};

// Pull configuration from environment variables or use local defaults
const apiKey = __ENV.API_KEY || 'apig_live_mock_load_test_key';
const targetUrl = __ENV.TARGET_URL || 'http://localhost:3000/api/v1/validate';

export default function () {
  const params = {
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${apiKey}`,
    },
  };

  const payload = JSON.stringify({
    requiredScopes: ['read:analytics'],
  });

  const res = http.post(targetUrl, payload, params);

  // Assert expected outcomes (rate limiting 429 is a valid and expected behavior during a load test)
  check(res, {
    'status is 200 or 429': (r) => r.status === 200 || r.status === 429,
    'latency is sub-10ms': (r) => r.timings.duration < 10,
  });

  // Short sleep to simulate active request polling pacing
  sleep(0.1);
}
