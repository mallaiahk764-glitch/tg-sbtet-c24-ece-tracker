// Vercel Serverless Educational Media Retrieval Proxy (/api/media)
// Rate-limited, license-filtered Wikimedia Commons search returning candidate records
// (Candidates are ALWAYS returned as PENDING REVIEW — never auto-published.)
'use strict';

const ALLOWED_LIC = /\b(?:public\s*domain|pd(?:-|\b)|cc0|cc[\s-]*zero|cc[\s-]*by|creative\s*commons|gfdl|mit|bsd|apache)\b/i;
const BLOCKED_LIC = /\b(?:non[\s-]*free|fair\s*use|all\s*rights\s*reserved|copyrighted|non[\s-]*commercial|no[\s-]*deriv(?:ative|atives|s)?|nc|nd)\b/i;
const ALLOWED_MIMES = new Set(['image/jpeg', 'image/png', 'image/svg+xml', 'image/webp']);
const UPSTREAM_TIMEOUT_MS = 10000;
const RATE_WINDOW_MS = 60 * 1000;
const RATE_LIMIT_MAX = 25;
const MAX_RATE_KEYS = 2000;
const RATE = new Map();

function stripHtml(s) {
  return String(s || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 220);
}

function isAllowedLicense(lic, terms = '') {
  const combined = `${lic || ''} ${terms || ''}`.trim();
  if (!combined) return false;
  if (BLOCKED_LIC.test(combined)) return false;
  return ALLOWED_LIC.test(combined);
}

function isSafeHttpsUrl(raw) {
  if (!raw || typeof raw !== 'string') return false;
  try {
    const parsed = new URL(raw);
    return parsed.protocol === 'https:';
  } catch (_) {
    return false;
  }
}

function getClientIp(req) {
  const headers = (req && req.headers) || {};
  const direct = headers['x-vercel-forwarded-for'] || headers['x-real-ip'];
  if (direct) return String(direct).split(',')[0].trim().slice(0, 64);
  const fwd = String(headers['x-forwarded-for'] || '').split(',').map(s => s.trim()).filter(Boolean);
  return (fwd[fwd.length - 1] || 'local').slice(0, 64);
}

function checkRateLimit(ip, now = Date.now()) {
  if (RATE.size >= MAX_RATE_KEYS) {
    for (const [key, timestamps] of RATE.entries()) {
      const fresh = timestamps.filter(t => now - t < RATE_WINDOW_MS);
      if (fresh.length === 0) RATE.delete(key);
      else RATE.set(key, fresh);
    }
    if (RATE.size >= MAX_RATE_KEYS) {
      const oldestKey = RATE.keys().next().value;
      if (oldestKey !== undefined) RATE.delete(oldestKey);
    }
  }
  const hist = (RATE.get(ip) || []).filter(t => now - t < RATE_WINDOW_MS);
  if (hist.length >= RATE_LIMIT_MAX) return false;
  hist.push(now);
  RATE.set(ip, hist);
  return true;
}

async function fetchWithTimeout(url, options, timeoutMs = UPSTREAM_TIMEOUT_MS) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    return await fetch(url, { ...options, signal: ctrl.signal });
  } finally {
    clearTimeout(timer);
  }
}

async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  res.setHeader('Allow', 'GET, OPTIONS');
  res.setHeader('Cache-Control', 'no-store');

  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method !== 'GET') return res.status(405).json({ error: 'Method not allowed' });

  const ip = getClientIp(req);
  if (!checkRateLimit(ip)) {
    return res.status(429).json({ error: 'Rate limit exceeded. Try again in 1 minute.' });
  }

  const q = String((req.query && req.query.q) || '').trim().slice(0, 140);
  if (!q || q.length < 2) return res.status(400).json({ error: 'Missing search query ?q=' });

  const limit = Math.min(10, Math.max(1, parseInt((req.query && req.query.limit) || '6', 10) || 6));
  const params = new URLSearchParams({
    action: 'query',
    generator: 'search',
    gsrnamespace: '6',
    gsrsearch: q,
    gsrlimit: String(limit),
    prop: 'imageinfo',
    iiprop: 'url|size|mime|sha1|extmetadata',
    iiurlwidth: '480',
    format: 'json'
  });

  try {
    const resp = await fetchWithTimeout('https://commons.wikimedia.org/w/api.php?' + params.toString(), {
      headers: { 'User-Agent': 'TGSBTETStudyHub/21.0 (https://tg-sbtet-c24-ece-tracker.vercel.app; educational-proxy)' }
    });
    if (!resp.ok) return res.status(502).json({ error: 'Wikimedia Commons HTTP ' + resp.status });

    const data = await resp.json();
    const pages = Object.values((data.query && data.query.pages) || {}).sort((a, b) => (a.index ?? 99) - (b.index ?? 99));
    const qTerms = q.toLowerCase().split(/\W+/).filter(w => w.length > 2);

    const candidates = [];
    for (const p of pages) {
      const ii = (p.imageinfo && p.imageinfo[0]) || null;
      if (!ii) continue;
      if (!ALLOWED_MIMES.has(ii.mime)) continue;
      if ((ii.width || 0) < 160 || (ii.height || 0) < 120) continue;

      const remoteUrl = isSafeHttpsUrl(ii.thumburl) ? ii.thumburl : (isSafeHttpsUrl(ii.url) ? ii.url : '');
      const origUrl = isSafeHttpsUrl(ii.url) ? ii.url : '';
      if (!remoteUrl || !origUrl) continue;

      const meta = ii.extmetadata || {};
      const lic = stripHtml((meta.LicenseShortName && meta.LicenseShortName.value) || '');
      const terms = stripHtml((meta.UsageTerms && meta.UsageTerms.value) || '');
      if (!isAllowedLicense(lic, terms)) continue;

      const title = p.title || '';
      const desc = stripHtml((meta.ImageDescription && meta.ImageDescription.value) || '');
      const hay = (title + ' ' + desc).toLowerCase();
      const hits = qTerms.filter(t => hay.includes(t)).length;
      const score = Math.min(98, Math.round(52 + (qTerms.length ? (hits / qTerms.length) * 44 : 20)));

      candidates.push({
        file_title: title,
        title: title.replace(/^File:/i, '').replace(/\.[^.]+$/, '').replace(/_/g, ' '),
        description: desc,
        source_url: 'https://commons.wikimedia.org/wiki/' + encodeURIComponent(title.replace(/ /g, '_')),
        remote_url: remoteUrl,
        orig_url: origUrl,
        mime: ii.mime,
        format: ii.mime.split('/').pop().toUpperCase().replace('SVG+XML', 'SVG'),
        width: ii.width,
        height: ii.height,
        sha1: ii.sha1 || '',
        license: lic || terms.slice(0, 48),
        author: stripHtml((meta.Artist && meta.Artist.value) || '') || 'Wikimedia Commons Contributor',
        relevance_score: score,
        screening_band: score >= 95 ? 'Excellent candidate' : score >= 85 ? 'Strong candidate' : score >= 70 ? 'Manual review required' : 'Reject recommended',
        verification_status: 'PENDING REVIEW',
        publication_status: 'UNPUBLISHED'
      });
    }

    res.setHeader('Cache-Control', 'public, s-maxage=3600, stale-while-revalidate=600');
    return res.status(200).json({ query: q, count: candidates.length, candidates });
  } catch (err) {
    if (err && err.name === 'AbortError') {
      return res.status(504).json({ error: 'Wikimedia Commons request timed out' });
    }
    console.error('[api/media] Upstream fetch error:', err && err.message);
    return res.status(502).json({ error: 'Wikimedia Commons upstream error' });
  }
}

handler._internal = {
  isAllowedLicense,
  isSafeHttpsUrl,
  stripHtml,
  checkRateLimit,
  resetRateLimits: () => RATE.clear()
};

module.exports = handler;
