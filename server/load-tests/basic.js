import http from 'k6/http';
import { check, sleep } from 'k6';

export const options = {
  // Ramp up from 0 to 50 users over 30s, hold for 1m, ramp down
  stages: [
    { duration: '30s', target: 50 },
    { duration: '1m',  target: 50 },
    { duration: '10s', target: 0 },
  ],
  thresholds: {
    http_req_duration: ['p(95)<500'],  // 95% of requests < 500ms
    http_req_failed: ['rate<0.01'],    // < 1% errors
  },
};

const BASE_URL = __ENV.BASE_URL || 'http://localhost:10000';

export default function () {
  // Health check
  const healthRes = http.get(`${BASE_URL}/`);
  check(healthRes, {
    'health status is 200': (r) => r.status === 200,
    'response body contains API': (r) => r.body.includes('API is running'),
  });

  sleep(1);
}
