// Vercel Serverless Online AI Proxy (/api/ai)
// Uses GEMINI_API_KEY, GROQ_API_KEY, or OPENAI_API_KEY when configured in
// Vercel environment variables; otherwise falls back to the public proxy.
'use strict';

const DEFAULT_SYSTEM_PROMPT = 'You are a TG SBTET C-24 ECE syllabus tutor.';
const ALLOWED_ROLES = new Set(['system', 'user', 'assistant']);
const MAX_QUESTION_LEN = 1500;
const MAX_SYSTEM_LEN = 8000;
const MAX_MESSAGE_LEN = 2000;
const MAX_MESSAGES = 8;
const UPSTREAM_TIMEOUT_MS = 15000;

const RATE_WINDOW_MS = 60 * 1000;
const RATE_LIMIT_MAX = 20;
const MAX_RATE_KEYS = 2000;
const RATE = new Map();

function getClientIp(req) {
  const headers = (req && req.headers) || {};
  const vercelIp = headers['x-vercel-forwarded-for'] || headers['x-real-ip'];
  if (vercelIp) return String(vercelIp).split(',')[0].trim().slice(0, 64);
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
        'https://tg-sbtet-c24-ece-tracker.vercel.app',
        'http://localhost:3000',
        'http://127.0.0.1:3000'
      ];
  if (allowed.includes('*')) return '*';
  if (allowed.includes(origin)) return origin;
  if (/^https:\/\/tg-sbtet-c24-ece-tracker-[a-z0-9-]+\.vercel\.app$/i.test(origin)) {
    return origin;
  }
  return '';
}

function parseBody(req) {
  const raw = req && req.body;
  if (!raw) return {};
  if (typeof raw === 'string') {
    try {
      const parsed = JSON.parse(raw);
      return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : null;
    } catch (_) {
      return null;
    }
  }
  return typeof raw === 'object' && !Array.isArray(raw) ? raw : null;
}

function sanitizeMessages(rawMessages) {
  if (!Array.isArray(rawMessages)) return [];
  const cleaned = [];
  for (const m of rawMessages.slice(-MAX_MESSAGES)) {
    if (!m || typeof m !== 'object') continue;
    const role = String(m.role || '').trim().toLowerCase();
    if (!ALLOWED_ROLES.has(role)) continue;
    if (typeof m.content !== 'string') continue;
    const maxLen = role === 'system' ? MAX_SYSTEM_LEN : MAX_MESSAGE_LEN;
    const content = m.content.trim().slice(0, maxLen);
    if (!content) continue;
    cleaned.push({ role, content });
  }
  return cleaned;
}

function normalizeRequestPayload(body) {
  const sys = typeof body.systemPrompt === 'string' && body.systemPrompt.trim()
    ? body.systemPrompt.trim().slice(0, MAX_SYSTEM_LEN)
    : DEFAULT_SYSTEM_PROMPT;

  const messages = sanitizeMessages(body.messages);
  let question = typeof body.question === 'string'
    ? body.question.trim().slice(0, MAX_QUESTION_LEN)
    : '';

  if (!question && messages.length) {
    for (let i = messages.length - 1; i >= 0; i--) {
      if (messages[i].role === 'user') {
        question = messages[i].content.slice(0, MAX_QUESTION_LEN);
        break;
      }
    }
  }

  const chatMsgs = messages.length
    ? messages
    : [{ role: 'system', content: sys }, { role: 'user', content: question }];

  const hasSystem = chatMsgs.some(m => m.role === 'system');
  const finalMsgs = hasSystem ? chatMsgs : [{ role: 'system', content: sys }, ...chatMsgs].slice(-MAX_MESSAGES);

  const requestedModel = typeof body.model === 'string' && /^[\w.\-/:]{2,80}$/.test(body.model.trim())
    ? body.model.trim()
    : '';

  return { question, systemPrompt: sys, messages: finalMsgs, requestedModel };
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
  const allowedOrigin = resolveAllowedOrigin(req);
  if (allowedOrigin) {
    res.setHeader('Access-Control-Allow-Origin', allowedOrigin);
    res.setHeader('Vary', 'Origin');
  }
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  res.setHeader('Allow', 'POST, OPTIONS');
  res.setHeader('Cache-Control', 'no-store');

  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  const origin = req && req.headers && req.headers.origin;
  if (origin && !allowedOrigin) {
    return res.status(403).json({ error: 'Origin not allowed' });
  }

  const ip = getClientIp(req);
  if (!checkRateLimit(ip)) {
    return res.status(429).json({ error: 'Rate limit exceeded. Try again in 1 minute.' });
  }

  const body = parseBody(req);
  if (body === null) {
    return res.status(400).json({ error: 'Invalid JSON request body' });
  }

  const { question, systemPrompt, messages } = normalizeRequestPayload(body);
  if (!question) {
    return res.status(400).json({ error: 'Empty question' });
  }

  try {
    const geminiKey = process.env.GEMINI_API_KEY;
    const groqKey = process.env.GROQ_API_KEY;
    const openaiKey = process.env.OPENAI_API_KEY;

    if (geminiKey) {
      const geminiModel = (process.env.GEMINI_MODEL || 'gemini-2.5-flash').trim();
      const r = await fetchWithTimeout(
        `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(geminiModel)}:generateContent?key=${encodeURIComponent(geminiKey)}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{ parts: [{ text: systemPrompt + '\n\nStudent Question: ' + question }] }]
          })
        }
      );
      if (r.ok) {
        const d = await r.json();
        const text = (d && d.candidates && d.candidates[0] && d.candidates[0].content && Array.isArray(d.candidates[0].content.parts))
          ? d.candidates[0].content.parts.map(p => (p && typeof p.text === 'string' ? p.text : '')).join('\n').trim()
          : '';
        if (text) return res.status(200).json({ text, provider: 'gemini-server' });
        console.warn('[api/ai] Gemini returned empty response; falling through to next provider');
      } else {
        console.warn('[api/ai] Gemini upstream HTTP', r.status, '; falling through to next provider');
      }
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

    const r = await fetchWithTimeout(endpoint, {
      method: 'POST',
      headers,
      body: JSON.stringify({ model, messages, temperature: 0.25 })
    });
    if (!r.ok) return res.status(502).json({ error: 'Upstream AI service error (' + r.status + ')' });

    const ct = (r.headers && typeof r.headers.get === 'function' && r.headers.get('content-type')) || '';
    const text = ct.includes('json')
      ? String(((await r.json())?.choices?.[0]?.message?.content) || '').trim()
      : String(await r.text()).trim();
    if (!text) return res.status(502).json({ error: 'Empty upstream reply' });

    return res.status(200).json({
      text,
      provider: groqKey ? 'groq-server' : openaiKey ? 'openai-server' : 'public-proxy'
    });
  } catch (err) {
    if (err && err.name === 'AbortError') {
      return res.status(504).json({ error: 'Upstream AI request timed out' });
    }
    console.error('[api/ai] Unexpected server error:', err && err.message);
    return res.status(500).json({ error: 'Internal server error' });
  }
}

handler._internal = {
  normalizeRequestPayload,
  sanitizeMessages,
  parseBody,
  checkRateLimit,
  resetRateLimits: () => RATE.clear(),
  resolveAllowedOrigin
};

module.exports = handler;
