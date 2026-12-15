'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const aiHandler = require('../api/ai');

function createMockRes() {
  const headers = {};
  const res = {
    statusCode: 200,
    body: undefined,
    ended: false,
    headers,
    setHeader(k, v) { headers[String(k).toLowerCase()] = v; },
    getHeader(k) { return headers[String(k).toLowerCase()]; },
    status(code) { this.statusCode = code; return this; },
    json(payload) { this.body = payload; this.ended = true; return this; },
    end() { this.ended = true; return this; }
  };
  return res;
}

function withEnv(vars, fn) {
  const saved = {};
  for (const [k, v] of Object.entries(vars)) {
    saved[k] = process.env[k];
    if (v === undefined) delete process.env[k];
    else process.env[k] = v;
  }
  return Promise.resolve()
    .then(fn)
    .finally(() => {
      for (const [k, v] of Object.entries(saved)) {
        if (v === undefined) delete process.env[k];
        else process.env[k] = v;
      }
    });
}

test('OPTIONS returns 204 with Allow header', async () => {
  aiHandler._internal.resetRateLimits();
  const req = { method: 'OPTIONS', headers: { origin: 'https://tg-sbtet-c24-ece-tracker.vercel.app' } };
  const res = createMockRes();
  await aiHandler(req, res);
  assert.equal(res.statusCode, 204);
  assert.equal(res.getHeader('allow'), 'POST, OPTIONS');
  assert.equal(res.getHeader('access-control-allow-origin'), 'https://tg-sbtet-c24-ece-tracker.vercel.app');
});

test('non-POST returns 405', async () => {
  aiHandler._internal.resetRateLimits();
  const res = createMockRes();
  await aiHandler({ method: 'GET', headers: {} }, res);
  assert.equal(res.statusCode, 405);
  assert.equal(res.getHeader('cache-control'), 'no-store');
});

test('disallowed Origin returns 403', async () => {
  aiHandler._internal.resetRateLimits();
  const res = createMockRes();
  await aiHandler({ method: 'POST', headers: { origin: 'https://evil.example' }, body: { question: 'Hi' } }, res);
  assert.equal(res.statusCode, 403);
});

test('accepts messages-only payload without question field (frontend contract fix)', async () => {
  aiHandler._internal.resetRateLimits();
  const origFetch = global.fetch;
  let capturedBody;
  global.fetch = async (_url, opts) => {
    capturedBody = JSON.parse(opts.body);
    return {
      ok: true,
      headers: { get: () => 'application/json' },
      json: async () => ({ choices: [{ message: { content: 'Ohm law: V = I * R' } }] })
    };
  };

  try {
    await withEnv({ GEMINI_API_KEY: undefined, GROQ_API_KEY: undefined, OPENAI_API_KEY: undefined }, async () => {
      const res = createMockRes();
      await aiHandler({
        method: 'POST',
        headers: { 'x-real-ip': '10.0.0.1' },
        body: {
          model: 'openai',
          messages: [
            { role: 'system', content: 'Tutor prompt' },
            { role: 'bad-role', content: 'Should be dropped' },
            { role: 'user', content: 12345 },
            { role: 'user', content: 'Explain Ohm law' }
          ]
        }
      }, res);
      assert.equal(res.statusCode, 200);
      assert.equal(res.body.text, 'Ohm law: V = I * R');
      assert.equal(res.body.provider, 'public-proxy');
      assert.deepEqual(capturedBody.messages, [
        { role: 'system', content: 'Tutor prompt' },
        { role: 'user', content: 'Explain Ohm law' }
      ]);
    });
  } finally {
    global.fetch = origFetch;
  }
});

test('rejects invalid JSON string body and empty question', async () => {
  aiHandler._internal.resetRateLimits();
  const resBad = createMockRes();
  await aiHandler({ method: 'POST', headers: { 'x-real-ip': '10.0.0.2' }, body: '{bad json' }, resBad);
  assert.equal(resBad.statusCode, 400);

  const resEmpty = createMockRes();
  await aiHandler({ method: 'POST', headers: { 'x-real-ip': '10.0.0.2' }, body: { messages: [{ role: 'system', content: 'Only sys' }] } }, resEmpty);
  assert.equal(resEmpty.statusCode, 400);
});

test('uses GEMINI_MODEL env override and falls through gracefully on Gemini failure', async () => {
  aiHandler._internal.resetRateLimits();
  const origFetch = global.fetch;
  const origWarn = console.warn;
  const calls = [];
  console.warn = () => {};
  global.fetch = async (url, opts) => {
    calls.push({ url, model: JSON.parse(opts.body).model });
    if (url.includes('generativelanguage.googleapis.com')) {
      return { ok: false, status: 500 };
    }
    return {
      ok: true,
      headers: { get: () => 'application/json' },
      json: async () => ({ choices: [{ message: { content: 'Groq answer' } }] })
    };
  };

  try {
    await withEnv({
      GEMINI_API_KEY: 'test-gemini',
      GEMINI_MODEL: 'gemini-2.5-pro',
      GROQ_API_KEY: 'test-groq',
      GROQ_MODEL: 'llama-custom',
      OPENAI_API_KEY: undefined
    }, async () => {
      const res = createMockRes();
      await aiHandler({
        method: 'POST',
        headers: { 'x-real-ip': '10.0.0.3' },
        body: { question: 'What is KVL?' }
      }, res);
      assert.equal(res.statusCode, 200);
      assert.equal(res.body.provider, 'groq-server');
      assert.equal(res.body.text, 'Groq answer');
      assert.match(calls[0].url, /gemini-2\.5-pro/);
      assert.equal(calls[1].model, 'llama-custom');
    });
  } finally {
    global.fetch = origFetch;
    console.warn = origWarn;
  }
});

test('sanitizes unexpected errors on 500 and enforces rate limiting', async () => {
  aiHandler._internal.resetRateLimits();
  const origFetch = global.fetch;
  const origError = console.error;
  console.error = () => {};
  global.fetch = async () => { throw new Error('secret internal stack'); };

  try {
    await withEnv({ GEMINI_API_KEY: undefined, GROQ_API_KEY: undefined, OPENAI_API_KEY: undefined }, async () => {
      const res = createMockRes();
      await aiHandler({ method: 'POST', headers: { 'x-real-ip': '10.0.0.4' }, body: { question: 'Hi' } }, res);
      assert.equal(res.statusCode, 500);
      assert.equal(res.body.error, 'Internal server error');
      assert.equal(JSON.stringify(res.body).includes('secret internal stack'), false);
    });
  } finally {
    global.fetch = origFetch;
    console.error = origError;
  }

  aiHandler._internal.resetRateLimits();
  for (let i = 0; i < 20; i++) {
    assert.equal(aiHandler._internal.checkRateLimit('192.0.2.1', 1000 + i), true);
  }
  assert.equal(aiHandler._internal.checkRateLimit('192.0.2.1', 1025), false);
});
