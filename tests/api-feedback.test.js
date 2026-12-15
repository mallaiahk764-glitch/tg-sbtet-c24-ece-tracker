'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const feedbackHandler = require('../api/feedback');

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

test('api/feedback rejects unauthenticated GET, invalid payloads, and oversized bodies', async () => {
  feedbackHandler._internal.reset();
  const saved = process.env.FEEDBACK_ADMIN_TOKEN;
  process.env.FEEDBACK_ADMIN_TOKEN = 'secret-admin-123';
  try {
    const rNoAuth = createMockRes();
    await feedbackHandler({ method: 'GET', headers: {} }, rNoAuth);
    assert.equal(rNoAuth.statusCode, 403);

    const rBadType = createMockRes();
    await feedbackHandler({ method: 'POST', headers: { 'x-real-ip': '10.5.0.1' }, body: { type: 'evil', query: 'diode' } }, rBadType);
    assert.equal(rBadType.statusCode, 400);

    const rBadTag = createMockRes();
    await feedbackHandler({ method: 'POST', headers: { 'x-real-ip': '10.5.0.1' }, body: { type: 'pulse', query: 'diode', tag: 'bad' } }, rBadTag);
    assert.equal(rBadTag.statusCode, 400);

    const rBig = createMockRes();
    await feedbackHandler({ method: 'POST', headers: { 'x-real-ip': '10.5.0.1' }, body: JSON.stringify({ type: 'missing_topic', query: 'x'.repeat(5000) }) }, rBig);
    assert.equal(rBig.statusCode, 413);

    const rOk = createMockRes();
    await feedbackHandler({
      method: 'POST',
      headers: { 'x-real-ip': '10.5.0.2' },
      body: { type: 'missing_topic', query: 'contact me@example.com 9876543210 laser', hits: 0, tag: 'Needs 3D', rating: -1 }
    }, rOk);
    assert.equal(rOk.statusCode, 202);
    assert.equal(rOk.body.accepted, true);

    const rAdmin = createMockRes();
    await feedbackHandler({ method: 'GET', headers: { authorization: 'Bearer secret-admin-123' } }, rAdmin);
    assert.equal(rAdmin.statusCode, 200);
    assert.equal(rAdmin.body.items.length, 1);
    assert.equal(rAdmin.body.items[0].query.includes('me@example.com'), false);
    assert.equal(rAdmin.body.items[0].query.includes('9876543210'), false);
    assert.match(rAdmin.body.items[0].query, /\[redacted\]/);
  } finally {
    if (saved === undefined) delete process.env.FEEDBACK_ADMIN_TOKEN;
    else process.env.FEEDBACK_ADMIN_TOKEN = saved;
  }
});

test('api/feedback enforces rate limiting with Retry-After', async () => {
  feedbackHandler._internal.reset();
  for (let i = 0; i < 20; i++) {
    const r = createMockRes();
    await feedbackHandler({ method: 'POST', headers: { 'x-real-ip': '10.5.0.9' }, body: { type: 'missing_topic', query: 'quantum' } }, r);
    assert.equal(r.statusCode, 202);
  }
  const rLim = createMockRes();
  await feedbackHandler({ method: 'POST', headers: { 'x-real-ip': '10.5.0.9' }, body: { type: 'missing_topic', query: 'quantum' } }, rLim);
  assert.equal(rLim.statusCode, 429);
  assert.equal(rLim.getHeader('retry-after'), '60');
});

test('api/feedback reads Redis aggregates on GET and accepts client_error type', async () => {
  feedbackHandler._internal.reset();
  const origFetch = global.fetch;
  const saved = [process.env.FEEDBACK_ADMIN_TOKEN, process.env.UPSTASH_REDIS_REST_URL, process.env.UPSTASH_REDIS_REST_TOKEN];
  process.env.FEEDBACK_ADMIN_TOKEN = 'adm-tok';
  process.env.UPSTASH_REDIS_REST_URL = 'https://mock-upstash.example';
  process.env.UPSTASH_REDIS_REST_TOKEN = 'mock-token';
  global.fetch = async (_url, opts) => {
    const body = JSON.parse((opts && opts.body) || '[]');
    if (body[0] && body[0][0] === 'ZREVRANGE') {
      return { ok: true, json: async () => [{ result: ['missing_topic|quantum|', '7', 'client_error|timeout|runtime_error', '2'] }] };
    }
    return { ok: true, json: async () => [{ result: 1 }] };
  };
  try {
    const rErr = createMockRes();
    await feedbackHandler({ method: 'POST', headers: { 'x-real-ip': '10.5.0.4' }, body: { type: 'client_error', query: 'timeout', tag: 'runtime_error', rating: -1 } }, rErr);
    assert.equal(rErr.statusCode, 202);
    assert.equal(rErr.body.persisted, 'redis');

    const rGet = createMockRes();
    await feedbackHandler({ method: 'GET', headers: { authorization: 'Bearer adm-tok' } }, rGet);
    assert.equal(rGet.statusCode, 200);
    assert.equal(rGet.body.source, 'redis');
    assert.equal(rGet.body.items[0].query, 'quantum');
    assert.equal(rGet.body.items[0].count, 7);

    // Malformed Redis response falls back to in-memory aggregates instead of returning empty redis list
    global.fetch = async () => ({ ok: true, json: async () => [{ result: 'MALFORMED' }] });
    const rFallback = createMockRes();
    await feedbackHandler({ method: 'GET', headers: { authorization: 'Bearer adm-tok' } }, rFallback);
    assert.equal(rFallback.statusCode, 200);
    assert.equal(rFallback.body.source, 'memory');
    assert.equal(rFallback.body.items.length, 1);
  } finally {
    global.fetch = origFetch;
    if (saved[0] === undefined) delete process.env.FEEDBACK_ADMIN_TOKEN; else process.env.FEEDBACK_ADMIN_TOKEN = saved[0];
    if (saved[1] === undefined) delete process.env.UPSTASH_REDIS_REST_URL; else process.env.UPSTASH_REDIS_REST_URL = saved[1];
    if (saved[2] === undefined) delete process.env.UPSTASH_REDIS_REST_TOKEN; else process.env.UPSTASH_REDIS_REST_TOKEN = saved[2];
  }
});
