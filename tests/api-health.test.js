'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const healthHandler = require('../api/health');

function createMockRes() {
  const headers = {};
  return {
    statusCode: 200,
    body: undefined,
    headers,
    setHeader(k, v) { headers[String(k).toLowerCase()] = v; },
    getHeader(k) { return headers[String(k).toLowerCase()]; },
    status(code) { this.statusCode = code; return this; },
    json(payload) { this.body = payload; return this; },
    end() { return this; }
  };
}

test('api/health returns readiness flags without leaking secret values', async () => {
  healthHandler._internal.reset();
  const saved = process.env.GEMINI_API_KEY;
  process.env.GEMINI_API_KEY = 'super-secret-value-never-leak';
  try {
    const rOpt = createMockRes();
    await healthHandler({ method: 'OPTIONS', headers: {} }, rOpt);
    assert.equal(rOpt.statusCode, 204);

    const rPost = createMockRes();
    await healthHandler({ method: 'POST', headers: {} }, rPost);
    assert.equal(rPost.statusCode, 405);

    const rGet = createMockRes();
    await healthHandler({ method: 'GET', headers: { 'x-real-ip': '10.8.0.1' } }, rGet);
    assert.equal(rGet.statusCode, 200);
    assert.equal(rGet.body.status, 'ok');
    assert.equal(rGet.body.checks.aiKeysConfigured, true);
    assert.equal(JSON.stringify(rGet.body).includes('super-secret-value'), false);
    assert.equal(rGet.getHeader('x-content-type-options'), 'nosniff');
    assert.equal(rGet.getHeader('cache-control'), 'no-store');
  } finally {
    if (saved === undefined) delete process.env.GEMINI_API_KEY;
    else process.env.GEMINI_API_KEY = saved;
  }
});
