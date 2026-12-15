'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { createRateLimiter } = require('../api/_rate-limit');

test('falls back to bounded in-memory sliding window when Upstash env vars are unset', async () => {
  const savedUrl = process.env.UPSTASH_REDIS_REST_URL;
  const savedTok = process.env.UPSTASH_REDIS_REST_TOKEN;
  delete process.env.UPSTASH_REDIS_REST_URL;
  delete process.env.UPSTASH_REDIS_REST_TOKEN;

  try {
    const limiter = createRateLimiter({ namespace: 'test', windowMs: 60000, max: 2, maxKeys: 3 });
    assert.equal(await limiter.check('1.2.3.4', 1000), true);
    assert.equal(await limiter.check('1.2.3.4', 1001), true);
    assert.equal(await limiter.check('1.2.3.4', 1002), false);
    assert.equal(await limiter.check('1.2.3.4', 62000), true);
  } finally {
    if (savedUrl === undefined) delete process.env.UPSTASH_REDIS_REST_URL;
    else process.env.UPSTASH_REDIS_REST_URL = savedUrl;
    if (savedTok === undefined) delete process.env.UPSTASH_REDIS_REST_TOKEN;
    else process.env.UPSTASH_REDIS_REST_TOKEN = savedTok;
  }
});

test('uses Upstash REST pipeline when configured and fails open to memory on error', async () => {
  const savedUrl = process.env.UPSTASH_REDIS_REST_URL;
  const savedTok = process.env.UPSTASH_REDIS_REST_TOKEN;
  const origFetch = global.fetch;

  process.env.UPSTASH_REDIS_REST_URL = 'https://redis.example.upstash.io';
  process.env.UPSTASH_REDIS_REST_TOKEN = 'secret-token';

  try {
    const limiter = createRateLimiter({ namespace: 'ai', windowMs: 60000, max: 3 });
    let capturedAuth = '';
    global.fetch = async (url, opts) => {
      assert.equal(url, 'https://redis.example.upstash.io/pipeline');
      capturedAuth = opts.headers.Authorization;
      return { ok: true, json: async () => [{ result: 4 }, { result: 1 }] };
    };
    assert.equal(await limiter.check('9.9.9.9'), false);
    assert.equal(capturedAuth, 'Bearer secret-token');

    // Error falls back cleanly to in-memory limiter
    global.fetch = async () => { throw new Error('redis unreachable'); };
    assert.equal(await limiter.check('9.9.9.9'), true);
  } finally {
    global.fetch = origFetch;
    if (savedUrl === undefined) delete process.env.UPSTASH_REDIS_REST_URL;
    else process.env.UPSTASH_REDIS_REST_URL = savedUrl;
    if (savedTok === undefined) delete process.env.UPSTASH_REDIS_REST_TOKEN;
    else process.env.UPSTASH_REDIS_REST_TOKEN = savedTok;
  }
});
