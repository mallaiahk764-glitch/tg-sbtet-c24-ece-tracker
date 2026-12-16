// Vercel Serverless Auto-Learn & Persistent Circuit Library (/api/learn)
// When a student searches a circuit or topic not yet in the local bundle:
//   1. GET /api/learn?q=<query>  -> checks persistent store (Upstash Redis when configured,
//      else bounded warm-instance cache) so repeat searches by ANY student return instantly.
//   2. POST /api/learn { query } -> fetches structured textbook explanation + clean dark
//      SVG schematic via configured AI keys (GEMINI/GROQ/OPENAI) or public AI proxy, with
//      Wikipedia REST summary fallback when AI is unavailable. Sanitizes strictly before
//      storing forever (no TTL in Redis) and returning to the browser's permanent local cache.
'use strict';

const crypto = require('node:crypto');
const { createRateLimiter } = require('./_rate-limit');

const MAX_BODY_BYTES = 4 * 1024;
const MAX_QUERY_LEN = 120;
const MAX_SVG_LEN = 24000;
const MAX_MEM_ENTRIES = 300;
const REDIS_HASH_KEY = 'ts:learned:v1';
const UPSTREAM_TIMEOUT_MS = 14000;
const ALLOWED_MODEL_IDS = new Set([
  '', 'm3d_opamp_amp', 'm3d_lc_oscillator', 'm3d_rc_oscillator', 'm3d_rc_filter',
  'm3d_rlc_series', 'm3d_voltage_reg', 'm3d_bridge_rect', 'm3d_logic_gate',
  'm3d_pn_junction', 'm3d_bjt_npn', 'm3d_mosfet', 'm3d_jfet', 'm3d_scr',
  'm3d_resistor', 'm3d_capacitor', 'm3d_inductor', 'm3d_transformer', 'm3d_pcb_stackup',
  'm3d_ic_dip8', 'm3d_em_wave', 'm3d_fiber', 'm3d_dipole', 'm3d_radar_dish', 'm3d_motor'
]);

const memStore = new Map();
const limiter = createRateLimiter({ namespace: 'learn', windowMs: 60 * 1000, max: 12, maxKeys: 2000 });

function resolveAllowedOrigin(req) {
  const origin = req && req.headers && req.headers.origin;
  if (!origin) return '';
  const envList = (process.env.ALLOWED_ORIGINS || '')
    .split(',')
    .map(s => s.trim())
    .filter(Boolean);
  const allowed = envList.length
    ? envList
    : [
        'https://topic-studio.vercel.app',
        'https://tg-sbtet-c24-ece-tracker.vercel.app',
        'http://localhost:3000',
        'http://127.0.0.1:3000'
      ];
  if (allowed.includes('*')) return '*';
  if (allowed.includes(origin)) return origin;
  if (/^https:\/\/(?:topic-studio|tg-sbtet-c24-ece-tracker)-[a-z0-9-]+\.vercel\.app$/i.test(origin)) {
    return origin;
  }
  return '';
}

function setSecurityHeaders(res, origin) {
  res.setHeader('Allow', 'GET, POST, OPTIONS');
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Cross-Origin-Resource-Policy', 'same-origin');
  res.setHeader('Vary', 'Origin');
  if (origin) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  }
}

function sanitizeQuery(raw) {
  return String(raw == null ? '' : raw)
    .replace(/[\r\n\t\0<>]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, MAX_QUERY_LEN);
}

function slugify(q) {
  const base = sanitizeQuery(q)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 64);
  if (base) return base;
  return 't_' + crypto.createHash('sha1').update(String(q || '')).digest('hex').slice(0, 10);
}

function cleanText(raw, maxLen) {
  return String(raw == null ? '' : raw)
    .replace(/\0/g, '')
    .trim()
    .slice(0, maxLen);
}

function sanitizeSvg(raw) {
  let s = String(raw == null ? '' : raw).trim();
  if (!s || s.length > MAX_SVG_LEN) return '';
  if (!/<svg[\s>]/i.test(s) || !/<\/svg>/i.test(s)) return '';
  s = s.replace(/<\?xml[\s\S]*?\?>/gi, '');
  s = s.replace(/<!DOCTYPE[\s\S]*?>/gi, '');
  s = s.replace(/<script[\s\S]*?<\/script>/gi, '');
  s = s.replace(/<foreignObject[\s\S]*?<\/foreignObject>/gi, '');
  s = s.replace(/<style[\s\S]*?<\/style>/gi, '');
  s = s.replace(/<(iframe|object|embed|audio|video|image|a|use)\b[\s\S]*?(?:<\/\1>|\/?>)/gi, '');
  s = s.replace(/\son[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '');
  s = s.replace(/\s(?:href|xlink:href)\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '');
  s = s.replace(/javascript\s*:/gi, '');
  s = s.replace(/url\(\s*['"]?https?:[^)]*\)/gi, 'none');
  // Escape bare unescaped '&' outside XML comments/entities so downloads remain valid XML
  s = s.replace(/&(?!amp;|lt;|gt;|quot;|apos;|#\d+;|#x[0-9a-fA-F]+;)/g, '&amp;');
  const m = s.match(/<svg[\s\S]*?<\/svg>/i);
  return m ? m[0] : '';
}

function sanitizeEntry(raw, fallbackQuery) {
  if (!raw || typeof raw !== 'object') return null;
  const title = cleanText(raw.title || fallbackQuery, 120);
  if (!title) return null;
  const slug = slugify(raw.slug || title || fallbackQuery);
  const body = cleanText(raw.body, 3200);
  const why = cleanText(raw.why, 600);
  if (!body && !why) return null;

  let table = null;
  if (raw.table && Array.isArray(raw.table.headers) && Array.isArray(raw.table.rows)) {
    const headers = raw.table.headers.slice(0, 5).map(h => cleanText(h, 60)).filter(Boolean);
    const rows = raw.table.rows
      .slice(0, 8)
      .filter(Array.isArray)
      .map(r => r.slice(0, 5).map(c => cleanText(c, 160)));
    if (headers.length >= 2 && rows.length >= 1) table = { headers, rows };
  }

  const qa = Array.isArray(raw.qa)
    ? raw.qa
        .slice(0, 4)
        .filter(x => x && typeof x === 'object' && x.q && x.a)
        .map(x => ({
          m: Math.max(1, Math.min(10, parseInt(x.m, 10) || 2)),
          q: cleanText(x.q, 240),
          a: cleanText(x.a, 800)
        }))
    : [];

  const modelHintRaw = cleanText(raw.modelHint || '', 40);
  const modelHint = ALLOWED_MODEL_IDS.has(modelHintRaw) ? modelHintRaw : '';

  return {
    slug,
    title,
    code: cleanText(raw.code || 'AUTO', 24).toUpperCase(),
    courseName: cleanText(raw.courseName || 'Electronics & Engineering Reference', 80),
    branch: ['EC', 'EE', 'CS', 'AI', 'ME', 'CE', 'General'].includes(raw.branch) ? raw.branch : 'EC',
    unitTitle: cleanText(raw.unitTitle || 'Auto-Learned Circuits', 80),
    why: why || ('Auto-fetched from the internet for “' + title + '” and saved permanently for fast repeat lookup.'),
    body: body || why,
    formula: cleanText(raw.formula, 320),
    table,
    example: cleanText(raw.example, 900),
    qa,
    svg: sanitizeSvg(raw.svg || ''),
    modelHint,
    sourceUrl: /^https:\/\/en\.wikipedia\.org\//i.test(String(raw.sourceUrl || '')) ? String(raw.sourceUrl).slice(0, 240) : '',
    provider: cleanText(raw.provider || 'web-learned', 32),
    learnedAt: cleanText(raw.learnedAt || new Date().toISOString(), 40)
  };
}

function parseBody(req) {
  const raw = req && req.body;
  if (!raw) return {};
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

async function fetchWithTimeout(url, opts, timeoutMs = UPSTREAM_TIMEOUT_MS) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    return await fetch(url, { ...opts, signal: ctrl.signal });
  } finally {
    clearTimeout(timer);
  }
}

function redisConfig() {
  const baseUrl = (process.env.UPSTASH_REDIS_REST_URL || '').replace(/\/+$/, '');
  const token = process.env.UPSTASH_REDIS_REST_TOKEN || '';
  return baseUrl && token ? { baseUrl, token } : null;
}

async function readPersistent(slug) {
  if (memStore.has(slug)) return { entry: memStore.get(slug), persisted: redisConfig() ? 'global' : 'instance' };
  const cfg = redisConfig();
  if (!cfg) return null;
  try {
    const resp = await fetchWithTimeout(`${cfg.baseUrl}/hget/${encodeURIComponent(REDIS_HASH_KEY)}/${encodeURIComponent(slug)}`, {
      method: 'GET',
      headers: { Authorization: `Bearer ${cfg.token}` }
    }, 2500);
    if (!resp.ok) return null;
    const data = await resp.json();
    if (!data || !data.result) return null;
    const parsed = JSON.parse(String(data.result));
    const entry = sanitizeEntry(parsed, slug);
    if (!entry) return null;
    saveMem(slug, entry);
    return { entry, persisted: 'global' };
  } catch (_) {
    return null;
  }
}

function saveMem(slug, entry) {
  if (!memStore.has(slug) && memStore.size >= MAX_MEM_ENTRIES) {
    const oldest = memStore.keys().next().value;
    if (oldest !== undefined) memStore.delete(oldest);
  }
  memStore.set(slug, entry);
}

async function writePersistent(entry) {
  saveMem(entry.slug, entry);
  const cfg = redisConfig();
  if (!cfg) return 'instance';
  try {
    const resp = await fetchWithTimeout(`${cfg.baseUrl}/pipeline`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${cfg.token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify([['HSET', REDIS_HASH_KEY, entry.slug, JSON.stringify(entry)]])
    }, 3000);
    return resp.ok ? 'global' : 'instance';
  } catch (_) {
    return 'instance';
  }
}

function extractJsonObject(text) {
  const s = String(text || '').trim();
  const fenced = s.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fenced ? fenced[1].trim() : s;
  const start = candidate.indexOf('{');
  const end = candidate.lastIndexOf('}');
  if (start === -1 || end <= start) return null;
  try {
    return JSON.parse(candidate.slice(start, end + 1));
  } catch (_) {
    return null;
  }
}

function buildLearnPrompt(query) {
  return [
    'Return ONLY valid JSON (no markdown commentary) describing the engineering/electronics topic "' + query + '" for polytechnic/diploma & B.Tech students.',
    'Schema:',
    '{',
    '  "title": "Exact textbook title",',
    '  "code": "ANALOG | DIGITAL | POWER | RF | COMM | CIRCUITS | CONTROL | GENERAL",',
    '  "courseName": "Short subject name",',
    '  "branch": "EC | EE | CS | AI | ME | CE | General",',
    '  "unitTitle": "Short unit name",',
    '  "why": "1-2 sentences explaining real-world importance and intuition.",',
    '  "body": "Clear step-by-step textbook explanation covering construction, working principle, exact carrier/current flow direction (e⁻ opposite I, h⁺ along I), and key operating modes.",',
    '  "formula": "Key governing equation(s) with SI units",',
    '  "table": { "headers": ["Parameter/Mode", "Condition/Formula", "Meaning"], "rows": [["...", "...", "..."]] },',
    '  "example": "One short solved numerical example with real values and final answer.",',
    '  "qa": [{ "m": 2, "q": "Exam question?", "a": "Concise accurate answer." }],',
    '  "modelHint": "Optional closest 3D model id from: m3d_opamp_amp, m3d_lc_oscillator, m3d_rc_oscillator, m3d_rc_filter, m3d_rlc_series, m3d_voltage_reg, m3d_bridge_rect, m3d_logic_gate, m3d_pn_junction, m3d_bjt_npn, m3d_mosfet, m3d_jfet, m3d_scr, m3d_resistor, m3d_capacitor, m3d_inductor, m3d_transformer, or empty string",',
    '  "svg": "Clean self-contained IEEE blueprint SVG schematic (<svg viewBox=\\"0 0 650 240\\" width=\\"100%\\" xmlns=\\"http://www.w3.org/2000/svg\\"> with <rect width=\\"650\\" height=\\"240\\" rx=\\"10\\" fill=\\"#0f172a\\"/>, crisp labeled wires, GND, V_in, V_out, all components, no scripts/external links, escape & as &amp;)"',
    '}',
    'Keep the SVG accurate, readable, dark-themed (#0f172a bg, #38bdf8/#fbbf24/#34d399/#e2e8f0 strokes/text), with NO overlapping labels.'
  ].join('\n');
}

async function generateViaAi(query) {
  const prompt = buildLearnPrompt(query);
  const geminiKey = process.env.GEMINI_API_KEY;
  const groqKey = process.env.GROQ_API_KEY;
  const openaiKey = process.env.OPENAI_API_KEY;

  if (geminiKey) {
    try {
      const geminiModel = (process.env.GEMINI_MODEL || 'gemini-2.5-flash').trim();
      const r = await fetchWithTimeout(
        `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(geminiModel)}:generateContent?key=${encodeURIComponent(geminiKey)}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }],
            generationConfig: { responseMimeType: 'application/json', temperature: 0.2 }
          })
        }
      );
      if (r.ok) {
        const d = await r.json();
        const txt = d?.candidates?.[0]?.content?.parts?.map(p => p?.text || '').join('\n') || '';
        const obj = extractJsonObject(txt);
        if (obj) return { obj, provider: 'gemini-server' };
      }
    } catch (_) {}
  }

  const useKey = groqKey || openaiKey;
  const endpoint = groqKey
    ? 'https://api.groq.com/openai/v1/chat/completions'
    : openaiKey
      ? 'https://api.openai.com/openai/v1/chat/completions'
      : 'https://text.pollinations.ai/openai';
  const model = groqKey
    ? (process.env.GROQ_MODEL || 'llama-3.3-70b-versatile').trim()
    : openaiKey
      ? (process.env.OPENAI_MODEL || 'gpt-4o-mini').trim()
      : 'openai';
  const headers = { 'Content-Type': 'application/json' };
  if (useKey) headers.Authorization = `Bearer ${useKey}`;

  try {
    const r = await fetchWithTimeout(endpoint, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        model,
        temperature: 0.2,
        messages: [
          { role: 'system', content: 'You are an expert electronics & engineering textbook author. Output strictly valid JSON matching the requested schema.' },
          { role: 'user', content: prompt }
        ]
      })
    });
    if (!r.ok) return null;
    const ct = (r.headers && typeof r.headers.get === 'function' && r.headers.get('content-type')) || '';
    const txt = ct.includes('json')
      ? String((await r.json())?.choices?.[0]?.message?.content || '')
      : String(await r.text() || '');
    const obj = extractJsonObject(txt);
    if (!obj) return null;
    return { obj, provider: groqKey ? 'groq-server' : openaiKey ? 'openai-server' : 'web-ai' };
  } catch (_) {
    return null;
  }
}

async function fetchWikipediaSummary(query) {
  const titleSlug = encodeURIComponent(query.trim().replace(/\s+/g, '_'));
  try {
    const r = await fetchWithTimeout(`https://en.wikipedia.org/api/rest_v1/page/summary/${titleSlug}`, {
      method: 'GET',
      headers: { Accept: 'application/json', 'User-Agent': 'TopicStudio/1.0 (https://tg-sbtet-c24-ece-tracker.vercel.app)' }
    }, 6000);
    if (!r.ok) return null;
    const d = await r.json();
    if (!d || d.type === 'disambiguation' || !d.extract) return null;
    const guessOpamp = /amplifier|filter|integrator|differentiator|comparator|schmitt|rectifier|converter|follower/i.test(query);
    return {
      title: d.title || query,
      code: 'WEB',
      courseName: 'Engineering Reference (Wikipedia)',
      branch: 'EC',
      unitTitle: 'Auto-Fetched Reference',
      why: d.description ? (d.description.charAt(0).toUpperCase() + d.description.slice(1) + '.') : 'Fetched live from Wikipedia reference.',
      body: d.extract,
      formula: '',
      table: null,
      example: '',
      qa: [],
      svg: '',
      modelHint: guessOpamp ? 'm3d_opamp_amp' : '',
      sourceUrl: d?.content_urls?.desktop?.page || '',
      provider: 'wikipedia'
    };
  } catch (_) {
    return null;
  }
}

async function handler(req, res) {
  const origin = resolveAllowedOrigin(req);
  if (req && req.headers && req.headers.origin && !origin) {
    setSecurityHeaders(res, '');
    return res.status(403).json({ error: 'Origin not allowed' });
  }
  setSecurityHeaders(res, origin);

  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method !== 'GET' && req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  const ip = limiter.getClientIp(req);
  if (!(await limiter.check(ip))) {
    res.setHeader('Retry-After', '60');
    return res.status(429).json({ error: 'Rate limit exceeded' });
  }

  if (req.method === 'GET') {
    const q = sanitizeQuery((req.query && req.query.q) || '');
    if (!q || q.length < 2) return res.status(400).json({ error: 'Missing query parameter q' });
    const slug = slugify(q);
    const hit = await readPersistent(slug);
    if (!hit) return res.status(404).json({ ok: false, found: false, slug });
    return res.status(200).json({ ok: true, found: true, entry: hit.entry, persisted: hit.persisted, cached: true });
  }

  const body = parseBody(req);
  if (!body) return res.status(400).json({ error: 'Invalid JSON body' });
  if (body.__oversized) return res.status(413).json({ error: 'Request payload too large' });

  const query = sanitizeQuery(body.query || '');
  if (!query || query.length < 2) return res.status(400).json({ error: 'Please provide a valid topic or circuit name' });
  const slug = slugify(query);

  // Fast return if already stored globally (or warm instance)
  const existing = await readPersistent(slug);
  if (existing) {
    return res.status(200).json({ ok: true, entry: existing.entry, persisted: existing.persisted, cached: true });
  }

  // Learn from internet: AI structured circuit generator first, Wikipedia REST fallback second
  let rawObj = null;
  let provider = '';
  const aiRes = await generateViaAi(query);
  if (aiRes && aiRes.obj) {
    rawObj = aiRes.obj;
    provider = aiRes.provider;
  } else {
    const wikiObj = await fetchWikipediaSummary(query);
    if (wikiObj) {
      rawObj = wikiObj;
      provider = 'wikipedia';
    }
  }

  if (!rawObj) {
    return res.status(502).json({ ok: false, error: 'Could not reach web sources right now. Please retry in a moment.' });
  }

  rawObj.slug = slug;
  rawObj.provider = provider;
  rawObj.learnedAt = new Date().toISOString();
  const entry = sanitizeEntry(rawObj, query);
  if (!entry) {
    return res.status(502).json({ ok: false, error: 'Fetched topic data was incomplete. Please retry.' });
  }

  const persisted = await writePersistent(entry);
  return res.status(200).json({ ok: true, entry, persisted, cached: false });
}

handler._internal = {
  sanitizeQuery,
  slugify,
  sanitizeSvg,
  sanitizeEntry,
  extractJsonObject,
  resolveAllowedOrigin,
  reset: () => { memStore.clear(); limiter.reset(); },
  seed: (entry) => {
    const e = sanitizeEntry(entry, entry && entry.title);
    if (e) saveMem(e.slug, e);
    return e;
  }
};

module.exports = handler;
