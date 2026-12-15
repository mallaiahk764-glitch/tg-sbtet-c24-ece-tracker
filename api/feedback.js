// Opt-in Anonymous Product Telemetry Collector (/api/feedback)
// Stores strictly anonymized, non-PII aggregate counts for missing topics,
// search tags, and ratings. Disabled by default on the client until opted in.
//
// GET requires Authorization: Bearer <FEEDBACK_ADMIN_TOKEN> (returns 403 otherwise).
'use strict';

const { createRateLimiter } = require('./_rate-limit');

const MAX_BODY_BYTES = 4096;
const MAX_QUERY_LEN = 120;
const MAX_BUCKETS = 500;
const ALLOWED_TYPES = new Set(['search_gap', 'pulse', 'needs_3d', 'needs_depth', 'needs_circuit', 'wrong_match', 'missing_topic', 'client_error']);
const ALLOWED_TAGS = new Set(['', 'Needs 3D', 'More detail', 'Needs circuit', 'Wrong match', 'runtime_error']);

const limiter = createRateLimiter({ namespace: 'feedback', windowMs: 60 * 1000, max: 20, maxKeys: 2000 });
const aggregates = new Map();

function sanitizeQuery(raw) {
  return String(raw == null ? '' : raw)
    .replace(/[\r\n\t\0]+/g, ' ')
    .replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, '[redacted]')
    .replace(/\b\d{10,}\b/g, '[redacted]')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, MAX_QUERY_LEN);
}

function parseBody(req) {
  const raw = req && req.body;
  if (!raw) return null;
  if (typeof raw === 'string') {
    if (Buffer.byteLength(raw, 'utf8') > MAX_BODY_BYTES) return { __oversized: true };
    try {
      const parsed = JSON.parse(raw);
      return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : null;
    } catch (_) {
      return null;
    }
  }
  if (typeof raw !== 'object' || Array.isArray(raw)) return null;
  if (Buffer.byteLength(JSON.stringify(raw), 'utf8') > MAX_BODY_BYTES) return { __oversized: true };
  return raw;
}

function recordMemory(entry) {
  const key = `${entry.type}|${entry.query.toLowerCase()}|${entry.tag}`;
  if (!aggregates.has(key) && aggregates.size >= MAX_BUCKETS) {
    const oldest = aggregates.keys().next().value;
    if (oldest !== undefined) aggregates.delete(oldest);
  }
  const cur = aggregates.get(key) || {
    type: entry.type,
    query: entry.query,
    tag: entry.tag,
    count: 0,
    ratingSum: 0,
    zeroHits: 0,
    lastAt: ''
  };
  cur.count += 1;
  cur.ratingSum += entry.rating;
  if (entry.hits === 0) cur.zeroHits += 1;
  cur.lastAt = new Date().toISOString();
  aggregates.set(key, cur);
  return cur;
}

async function recordUpstash(entry) {
  const baseUrl = (process.env.UPSTASH_REDIS_REST_URL || '').replace(/\/+$/, '');
  const token = process.env.UPSTASH_REDIS_REST_TOKEN || '';
  if (!baseUrl || !token) return false;
  const field = `${entry.type}|${entry.query.toLowerCase()}|${entry.tag}`.slice(0, 180);
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 2000);
  try {
    const r = await fetch(`${baseUrl}/pipeline`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify([
        ['ZINCRBY', 'ts:feedback:counts', '1', field],
        ['EXPIRE', 'ts:feedback:counts', String(60 * 60 * 24 * 30)]
      ]),
      signal: ctrl.signal
    });
    return r.ok;
  } catch (_) {
    return false;
  } finally {
    clearTimeout(timer);
  }
}

async function readUpstash() {
  const baseUrl = (process.env.UPSTASH_REDIS_REST_URL || '').replace(/\/+$/, '');
  const token = process.env.UPSTASH_REDIS_REST_TOKEN || '';
  if (!baseUrl || !token) return null;
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 2000);
  try {
    const r = await fetch(`${baseUrl}/pipeline`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify([['ZREVRANGE', 'ts:feedback:counts', '0', '49', 'WITHSCORES']]),
      signal: ctrl.signal
    });
    if (!r.ok) return null;
    const data = await r.json();
    if (!data || !data[0] || !Array.isArray(data[0].result)) return null;
    const raw = data[0].result;
    const items = [];
    for (let i = 0; i < raw.length - 1; i += 2) {
      const parts = String(raw[i] || '').split('|');
      items.push({
        type: parts[0] || 'unknown',
        query: parts[1] || '',
        tag: parts[2] || '',
        count: Number(raw[i + 1]) || 0,
        source: 'redis'
      });
    }
    return items;
  } catch (_) {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

async function handler(req, res) {
  res.setHeader('Allow', 'POST, GET, OPTIONS');
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Cross-Origin-Resource-Policy', 'same-origin');

  if (req.method === 'OPTIONS') return res.status(204).end();

  if (req.method === 'GET') {
    const adminToken = (process.env.FEEDBACK_ADMIN_TOKEN || '').trim();
    const auth = String((req.headers && req.headers.authorization) || '');
    if (!adminToken || auth !== `Bearer ${adminToken}`) {
      return res.status(403).json({ error: 'Forbidden' });
    }
    const redisItems = await readUpstash();
    if (redisItems && redisItems.length >= 0) {
      return res.status(200).json({ count: redisItems.length, source: 'redis', items: redisItems });
    }
    const items = Array.from(aggregates.values())
      .sort((a, b) => b.count - a.count)
      .slice(0, 50);
    return res.status(200).json({ count: items.length, source: 'memory', items });
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const ip = limiter.getClientIp(req);
  if (!(await limiter.check(ip))) {
    res.setHeader('Retry-After', '60');
    return res.status(429).json({ error: 'Rate limit exceeded. Try again in 1 minute.' });
  }

  const body = parseBody(req);
  if (body && body.__oversized) {
    return res.status(413).json({ error: 'Request payload too large' });
  }
  if (!body) {
    return res.status(400).json({ error: 'Invalid JSON request body' });
  }

  const type = String(body.type || '').trim();
  const query = sanitizeQuery(body.query);
  const tag = String(body.tag || '').trim();
  const rating = body.rating === 1 ? 1 : (body.rating === -1 ? -1 : 0);
  const hits = Number.isFinite(Number(body.hits)) ? Math.max(0, Math.min(10000, Math.floor(Number(body.hits)))) : 0;

  if (!ALLOWED_TYPES.has(type)) {
    return res.status(400).json({ error: 'Unsupported feedback type' });
  }
  if (!query || query.length < 2) {
    return res.status(400).json({ error: 'Query is required' });
  }
  if (!ALLOWED_TAGS.has(tag)) {
    return res.status(400).json({ error: 'Unsupported tag' });
  }

  const entry = { type, query, tag, rating, hits };
  recordMemory(entry);
  const persisted = await recordUpstash(entry);

  return res.status(202).json({ accepted: true, persisted: persisted ? 'redis' : 'memory' });
}

handler._internal = {
  sanitizeQuery,
  parseBody,
  reset: () => {
    aggregates.clear();
    limiter.reset();
  },
  getAggregates: () => Array.from(aggregates.values())
};

module.exports = handler;
