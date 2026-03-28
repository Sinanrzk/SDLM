import http from 'k6/http';
import { check, sleep } from 'k6';

export const options = {
  vus: 20,          // 20 virtual users
  duration: '1m',   // Run for 1 minute
  thresholds: {
    http_req_duration: ['p(95)<1000'],
    http_req_failed: ['rate<0.05'],
  },
};

const BASE_URL = __ENV.BASE_URL || 'http://localhost:10000';

export default function () {
  const uniqueEmail = `loadtest-${__VU}-${__ITER}@test.com`;

  // 1. Register
  const registerRes = http.post(
    `${BASE_URL}/api/auth/test-register`,
    JSON.stringify({
      email: uniqueEmail,
      password: 'TestPass123!',
      firstName: 'Load',
      lastName: 'Tester',
    }),
    { headers: { 'Content-Type': 'application/json' } }
  );
  check(registerRes, {
    'register status 201 or 409': (r) => r.status === 201 || r.status === 409,
  });

  // 2. Login
  const loginRes = http.post(
    `${BASE_URL}/api/auth/test-login`,
    JSON.stringify({ email: uniqueEmail, password: 'TestPass123!' }),
    { headers: { 'Content-Type': 'application/json' } }
  );
  check(loginRes, {
    'login status 200': (r) => r.status === 200,
  });

  let token;
  try {
    token = loginRes.json('accessToken');
  } catch (e) {
    // login failed, skip the rest
  }

  // 3. Fetch projects (authenticated)
  if (token) {
    const projectsRes = http.get(`${BASE_URL}/api/projects`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    check(projectsRes, {
      'projects status 200': (r) => r.status === 200,
    });
  }

  sleep(1);
}
