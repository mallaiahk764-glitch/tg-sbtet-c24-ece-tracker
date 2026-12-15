// Shared serverless rate-limiting & client-IP helper (/api/_rate-limit.js)
// Underscore prefix ensures Vercel does not expose this module as a public route.
//
// Uses Upstash Redis REST API when UPSTASH_REDIS_REST_URL and
// UPSTASH_REDIS_REST_TOKEN are configured; otherwise falls back to a bounded
// per-instance in-memory sliding window.
'use strict';

function createRateLimiter({ namespace = 'api', windowMs = 60000, max = 20, maxKeys = 2000 } = {}) {
  const store = new Map();
  const windowSec = Math.max(1, Math.ceil(windowMs / 1000));

  function getClientIp(req) {
    const headers = (req && req.headers) || {};
    const direct = headers['x-vercel-forwarded-for'] || headers['x-real-ip'];
    if (direct) return String(direct).split(',')[0].trim().slice(0, 64);
    const fwd = String(headers['x-forwarded-for'] || '')
      .split(',')
      .map(s => s.trim())
      .filter(Boolean);
    return (fwd[fwd.length - 1] || 'local').slice(0, 64);
  }

  function checkMemory(ip, now = Date.now()) {
    if (store.size >= maxKeys) {
      for (const [key, timestamps] of store.entries()) {
        const fresh = timestamps.filter(t => now - t < windowMs);
        if (fresh.length === 0) store.delete(key);
        else store.set(key, fresh);
      }
      if (store.size >= maxKeys) {
        const oldestKey = store.keys().next().value;
        if (oldestKey !== undefined) store.delete(oldestKey);
      }
    }
    const hist = (store.get(ip) || []).filter(t => now - t < windowMs);
    if (hist.length >= max) return false;
    hist.push(now);
    store.set(ip, hist);
    return true;
  }

  async function checkUpstash(ip) {
    const baseUrl = (process.env.UPSTASH_REDIS_REST_URL || '').replace(/\/+$/, '');
    const token = process.env.UPSTASH_REDIS_REST_TOKEN || '';
    if (!baseUrl || !token) return null;

    const bucket = Math.floor(Date.now() / windowMs);
    const key = `rl:${namespace}:${ip}:${bucket}`;
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 2000);
    try {
      const resp = await fetch(`${baseUrl}/pipeline`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify([
          ['INCR', key],
          ['EXPIRE', key, String(windowSec), 'NX']
        ]),
        signal: ctrl.signal
      });
      if (!resp.ok) return null;
      const results = await resp.json();
      const count = Number(results && results[0] && results[0].result);
      if (!Number.isFinite(count)) return null;
      return count <= max;
    } catch (_) {
      return null;
    } finally {
      clearTimeout(timer);
    }
  }

  async function check(ip, now = Date.now()) {
    const distributed = await checkUpstash(ip);
    if (typeof distributed === 'boolean') return distributed;
    return checkMemory(ip, now);
  }

  return {
    getClientIp,
    checkMemory,
    check,
    reset: () => store.clear()
  };
}

module.exports = { createRateLimiter };
