/**
 * /api/news — Daily SBTET bulletin for the landing dashboard.
 * CommonJS (Vercel Node runtime).
 *
 * Strategy:
 *   1. Try the official SBTET Telangana portal (best effort, 5s timeout).
 *   2. Fall back to a curated, verifiable curriculum/exam-rules bulletin.
 * Never invents dated circulars. Every item carries a `source`.
 */
'use strict';

const { createRateLimiter } = require('./_rate-limit');

const SBTET_HOME = 'https://sbtet.telangana.gov.in';
const UPSTREAM_TIMEOUT_MS = 5000;
const MAX_UPSTREAM_HTML_BYTES = 512 * 1024;
const limiter = createRateLimiter({ namespace: 'news', windowMs: 60 * 1000, max: 30, maxKeys: 2000 });
const NOTICE_RX = /\b(?:notice|exam|result|fee|timetable|circular|admission|semester|notification|schedule)\b/i;
const NAV_NOISE_RX = /^(?:home|login|results|exams?|fees?|contact|about|downloads?|click here|read more|view all)$/i;

const CURRICULUM_BULLETIN = [
  {
    tag: 'Curriculum',
    title: 'C-24 curriculum is in force for 2024-25 onwards',
    body: 'TG SBTET C-24 replaced C-21. Semesters I–V carry 6 theory + 4 laboratory courses; Semester VI is the industry internship.',
    link: SBTET_HOME
  },
  {
    tag: 'Credits',
    title: 'Each semester = 20 credits (theory 2.5, practical 1.25)',
    body: 'A diploma requires 120 credits across six semesters, per AICTE norms.',
    link: SBTET_HOME
  },
  {
    tag: 'Exam pattern',
    title: 'CIE 60 + SEE 40 per course; 35/100 minimum to pass',
    body: 'Continuous Internal Evaluation carries 60 marks and the Semester End Examination 40. Minimum passing including internal marks is 35 for theory courses.',
    link: SBTET_HOME
  },
  {
    tag: 'Attendance',
    title: '75% attendance is required to sit the SEE',
    body: 'Condonation exists within board limits for documented medical cases. Always confirm the current rule on the official portal.',
    link: SBTET_HOME
  },
  {
    tag: 'Open book',
    title: 'Open-book assessment is used in selected subjects',
    body: 'SBTET introduced open-book exams to improve conceptual understanding. Check your subject’s current exam mode before the exam.',
    link: SBTET_HOME
  },
  {
    tag: 'Minor / MOOC',
    title: 'Minor programmes and SWAYAM/NPTEL credit transfer are allowed',
    body: 'Up to five theory courses may be taken through SWAYAM/NPTEL with credit transfer, and a minor in another diploma is permitted.',
    link: SBTET_HOME
  }
];

function getIstDateISO(date = new Date()) {
  try {
    return new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Kolkata',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit'
    }).format(date);
  } catch (_) {
    return date.toISOString().slice(0, 10);
  }
}

function decodeHtmlEntities(str) {
  const named = {
    '&amp;': '&',
    '&lt;': '<',
    '&gt;': '>',
    '&quot;': '"',
    '&#39;': "'",
    '&apos;': "'",
    '&nbsp;': ' ',
    '&ndash;': '–',
    '&mdash;': '—'
  };
  return String(str || '').replace(/&(?:#x([0-9a-f]+)|#(\d+)|[a-z]+);/gi, (match, hex, dec) => {
    if (hex) {
      const code = parseInt(hex, 16);
      return Number.isFinite(code) && code >= 0 && code <= 0x10ffff ? String.fromCodePoint(code) : match;
    }
    if (dec) {
      const code = parseInt(dec, 10);
      return Number.isFinite(code) && code >= 0 && code <= 0x10ffff ? String.fromCodePoint(code) : match;
    }
    return named[match.toLowerCase()] || match;
  });
}

function resolveNoticeUrl(rawHref) {
  if (!rawHref) return SBTET_HOME;
  const cleaned = decodeHtmlEntities(rawHref).trim();
  if (!cleaned || /^javascript:/i.test(cleaned) || cleaned === '#') return SBTET_HOME;
  try {
    const resolved = new URL(cleaned, SBTET_HOME);
    if (resolved.protocol === 'https:') return resolved.toString();
    return SBTET_HOME;
  } catch (_) {
    return SBTET_HOME;
  }
}

function extractLiveNotices(html, limit = 4) {
  const notices = [];
  const seen = new Set();
  const anchorRx = /<a\b([^>]*)>([\s\S]*?)<\/a>/gi;
  let match;
  while ((match = anchorRx.exec(String(html || ''))) !== null && notices.length < limit) {
    const attrs = match[1] || '';
    const inner = match[2] || '';
    const text = decodeHtmlEntities(inner.replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim();
    if (text.length < 18 || text.length > 140) continue;
    if (NAV_NOISE_RX.test(text)) continue;
    if (!NOTICE_RX.test(text)) continue;
    const key = text.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);

    const hrefMatch = attrs.match(/\bhref\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/i);
    const rawHref = hrefMatch ? (hrefMatch[1] ?? hrefMatch[2] ?? hrefMatch[3] ?? '') : '';
    notices.push({
      tag: 'Live notice',
      title: text,
      body: 'Published on the official SBTET Telangana portal.',
      link: resolveNoticeUrl(rawHref)
    });
  }
  return notices;
}

async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  res.setHeader('Allow', 'GET, OPTIONS');
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Cross-Origin-Resource-Policy', 'same-origin');

  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed. Use GET.' });
  }

  const ip = limiter.getClientIp(req);
  if (!(await limiter.check(ip))) {
    res.setHeader('Retry-After', '60');
    return res.status(429).json({ error: 'Rate limit exceeded. Try again in 1 minute.' });
  }

  const today = getIstDateISO();
  const items = CURRICULUM_BULLETIN.slice();
  let liveCount = 0;

  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), UPSTREAM_TIMEOUT_MS);
  try {
    const r = await fetch(SBTET_HOME, {
      signal: ctrl.signal,
      headers: { 'User-Agent': 'TopicStudio/21.2 (educational)' }
    });
    if (r && r.ok) {
      const html = String(await r.text()).slice(0, MAX_UPSTREAM_HTML_BYTES);
      const liveNotices = extractLiveNotices(html, 4);
      liveCount = liveNotices.length;
      for (let i = liveNotices.length - 1; i >= 0; i--) {
        items.unshift(liveNotices[i]);
      }
    }
  } catch (_) {
    // Silent fallback to curated curriculum bulletin.
  } finally {
    clearTimeout(timer);
  }

  // Cache live bulletins for 6h on CDN, fallback-only bulletins for 30m.
  res.setHeader(
    'Cache-Control',
    liveCount > 0
      ? 'public, s-maxage=21600, stale-while-revalidate=86400'
      : 'public, s-maxage=1800, stale-while-revalidate=21600'
  );

  return res.status(200).json({
    date: today,
    source: liveCount > 0 ? 'sbtet.telangana.gov.in + C-24 curriculum' : 'C-24 curriculum',
    live: liveCount > 0,
    generated_at: new Date().toISOString(),
    items: items.slice(0, 12)
  });
}

handler._internal = {
  getIstDateISO,
  decodeHtmlEntities,
  resolveNoticeUrl,
  extractLiveNotices,
  resetRateLimits: () => limiter.reset(),
  CURRICULUM_BULLETIN
};

module.exports = handler;
