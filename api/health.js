// Lightweight Uptime & Configuration Health Check (/api/health)
// Returns non-sensitive readiness flags only — never exposes secret values.
'use strict';

const { createRateLimiter } = require('./_rate-limit');
const pkg = require('../package.json');

const limiter = createRateLimiter({ namespace: 'health', windowMs: 60 * 1000, max: 60, maxKeys: 2000 });

async function handler(req, res) {
  res.setHeader('Allow', 'GET, OPTIONS');
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Cross-Origin-Resource-Policy', 'same-origin');

  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method !== 'GET') return res.status(405).json({ error: 'Method not allowed' });

  const ip = limiter.getClientIp(req);
  if (!(await limiter.check(ip))) {
    res.setHeader('Retry-After', '60');
    return res.status(429).json({ error: 'Rate limit exceeded' });
  }

  return res.status(200).json({
    status: 'ok',
    service: 'topic-studio',
    version: pkg.version || '22.0.0',
    timestamp: new Date().toISOString(),
    uptimeSec: Math.round(process.uptime()),
    checks: {
      aiKeysConfigured: Boolean(process.env.GEMINI_API_KEY || process.env.GROQ_API_KEY || process.env.OPENAI_API_KEY),
      redisConfigured: Boolean(process.env.UPSTASH_REDIS_REST_URL && process.env.UPSTASH_REDIS_REST_TOKEN),
      feedbackAdminConfigured: Boolean((process.env.FEEDBACK_ADMIN_TOKEN || '').trim()),
      autoLearnConfigured: true,
      sharedLearnStoreConfigured: Boolean(process.env.UPSTASH_REDIS_REST_URL && process.env.UPSTASH_REDIS_REST_TOKEN)
    }
  });
}

handler._internal = {
  reset: () => limiter.reset()
};

module.exports = handler;
