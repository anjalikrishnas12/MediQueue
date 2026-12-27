const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test-only-secret-value-for-unit-tests';
process.env.CLIENT_URL = 'http://localhost:5173';

const { createApp } = require('../app');

function startTestServer() {
  const app = createApp();
  return new Promise((resolve) => {
    const server = http.createServer(app);
    server.listen(0, '127.0.0.1', () => {
      const address = server.address();
      resolve({
        server,
        baseUrl: `http://127.0.0.1:${address.port}`,
      });
    });
  });
}

test('GET /api/departments returns supported hospital departments', async () => {
  const { server, baseUrl } = await startTestServer();
  try {
    const res = await fetch(`${baseUrl}/api/departments`);
    const body = await res.json();

    assert.equal(res.status, 200);
    assert.equal(body.success, true);
    assert.ok(Array.isArray(body.data));
    assert.ok(body.data.some((d) => d.name === 'General Medicine' && d.prefix === 'GM'));
    assert.ok(body.data.some((d) => d.name === 'Pediatrics' && d.prefix === 'PED'));
    assert.ok(body.data.some((d) => d.name === 'Dental' && d.prefix === 'DEN'));
  } finally {
    server.close();
  }
});

test('POST /api/tokens rejects invalid registration payloads with 400', async () => {
  const { server, baseUrl } = await startTestServer();
  try {
    const res = await fetch(`${baseUrl}/api/tokens`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        patientName: '',
        mobileNumber: 'abc',
        age: 0,
        department: '',
      }),
    });
    const body = await res.json();

    assert.equal(res.status, 400);
    assert.equal(body.success, false);
    assert.ok(body.errors.patientName);
    assert.ok(body.errors.mobileNumber);
    assert.ok(body.errors.age);
    assert.ok(body.errors.department);
  } finally {
    server.close();
  }
});

test('GET /api/tokens/:tokenNumber rejects malformed token numbers', async () => {
  const { server, baseUrl } = await startTestServer();
  try {
    const res = await fetch(`${baseUrl}/api/tokens/invalid-token`);
    const body = await res.json();

    assert.equal(res.status, 400);
    assert.equal(body.success, false);
  } finally {
    server.close();
  }
});

test('GET /api/queue/:department rejects unknown departments', async () => {
  const { server, baseUrl } = await startTestServer();
  try {
    const res = await fetch(`${baseUrl}/api/queue/UnknownDept`);
    const body = await res.json();

    assert.equal(res.status, 400);
    assert.equal(body.success, false);
  } finally {
    server.close();
  }
});

test('Admin routes block unauthenticated requests with 401', async () => {
  const { server, baseUrl } = await startTestServer();
  try {
    const [tokensRes, summaryRes, callNextRes, statusRes, meRes] = await Promise.all([
      fetch(`${baseUrl}/api/admin/tokens`),
      fetch(`${baseUrl}/api/admin/summary`),
      fetch(`${baseUrl}/api/admin/tokens/call-next`, { method: 'POST' }),
      fetch(`${baseUrl}/api/admin/tokens/000000000000000000000000/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: 'Called' }),
      }),
      fetch(`${baseUrl}/api/auth/me`),
    ]);

    assert.equal(tokensRes.status, 401);
    assert.equal(summaryRes.status, 401);
    assert.equal(callNextRes.status, 401);
    assert.equal(statusRes.status, 401);
    assert.equal(meRes.status, 401);
  } finally {
    server.close();
  }
});

test('GET /api/health responds with JSON status and security headers', async () => {
  const { server, baseUrl } = await startTestServer();
  try {
    const res = await fetch(`${baseUrl}/api/health`);
    const body = await res.json();

    // Without MongoDB connected during unit tests, health reports 503 degraded cleanly
    assert.equal(res.status, 503);
    assert.equal(body.database, 'disconnected');
    assert.equal(body.service, 'mediqueue-server');
    assert.ok(res.headers.get('x-content-type-options'));
  } finally {
    server.close();
  }
});

test('Unknown API endpoint returns 404 JSON', async () => {
  const { server, baseUrl } = await startTestServer();
  try {
    const res = await fetch(`${baseUrl}/api/does-not-exist`);
    const body = await res.json();

    assert.equal(res.status, 404);
    assert.equal(body.success, false);
  } finally {
    server.close();
  }
});
