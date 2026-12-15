#!/usr/bin/env node
'use strict';

const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const { URL } = require('node:url');

const ROOT = path.resolve(__dirname, '..');
const SERVE_DIR = process.env.PREVIEW_ROOT
  ? path.resolve(ROOT, process.env.PREVIEW_ROOT)
  : (fs.existsSync(path.join(ROOT, 'dist', 'index.html')) ? path.join(ROOT, 'dist') : ROOT);

const PORT = Number(process.env.PORT || 4173);
const HOST = process.env.HOST || '0.0.0.0';

const apiRoutes = {
  '/api/ai': require(path.join(ROOT, 'api', 'ai.js')),
  '/api/feedback': require(path.join(ROOT, 'api', 'feedback.js')),
  '/api/health': require(path.join(ROOT, 'api', 'health.js')),
  '/api/news': require(path.join(ROOT, 'api', 'news.js'))
};

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.svg': 'image/svg+xml'
};

function enhanceRes(nodeRes) {
  nodeRes.status = (code) => {
    nodeRes.statusCode = code;
    return nodeRes;
  };
  nodeRes.json = (obj) => {
    if (!nodeRes.getHeader('Content-Type')) {
      nodeRes.setHeader('Content-Type', 'application/json; charset=utf-8');
    }
    nodeRes.end(JSON.stringify(obj));
    return nodeRes;
  };
  return nodeRes;
}

const MAX_BODY_BYTES = 32 * 1024;

function readJsonBody(req) {
  return new Promise((resolve) => {
    let data = '';
    let oversized = false;
    req.on('data', (chunk) => {
      data += chunk;
      if (Buffer.byteLength(data, 'utf8') > MAX_BODY_BYTES) {
        oversized = true;
        resolve({ __oversized: true });
      }
    });
    req.on('end', () => {
      if (oversized) return;
      if (!data) return resolve({});
      try { resolve(JSON.parse(data)); } catch (_) { resolve(null); }
    });
    req.on('error', () => {
      if (!oversized) resolve(null);
    });
  });
}

function applySecurityHeaders(res, ext) {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('X-Frame-Options', 'SAMEORIGIN');
  res.setHeader('Cross-Origin-Opener-Policy', 'same-origin');
  res.setHeader('Cross-Origin-Resource-Policy', 'same-origin');
  res.setHeader('X-DNS-Prefetch-Control', 'off');
  res.setHeader('X-Permitted-Cross-Domain-Policies', 'none');
  res.setHeader(
    'Permissions-Policy',
    'camera=(), microphone=(), geolocation=(), payment=(), usb=(), magnetometer=(), gyroscope=(), accelerometer=(), browsing-topics=()'
  );
  if (ext === '.html') {
    res.setHeader(
      'Content-Security-Policy',
      "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; " +
      "connect-src 'self' https://text.pollinations.ai https://generativelanguage.googleapis.com https://api.groq.com https://api.openai.com https://openrouter.ai http://localhost:11434; " +
      "font-src 'self' data:; object-src 'none'; base-uri 'self'; frame-ancestors 'self'; form-action 'self'"
    );
  }
}

const server = http.createServer(async (req, res) => {
  let reqUrl;
  let pathname;
  try {
    reqUrl = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
    pathname = decodeURIComponent(reqUrl.pathname);
  } catch (_) {
    applySecurityHeaders(res, '');
    res.writeHead(400, { 'Content-Type': 'text/plain; charset=utf-8' });
    return res.end('Bad Request');
  }

  if (pathname.includes('\0') || pathname.includes('\\')) {
    applySecurityHeaders(res, '');
    res.writeHead(400, { 'Content-Type': 'text/plain; charset=utf-8' });
    return res.end('Bad Request');
  }

  if (Object.prototype.hasOwnProperty.call(apiRoutes, pathname)) {
    const handler = apiRoutes[pathname];
    req.query = Object.fromEntries(reqUrl.searchParams.entries());
    if (req.method === 'POST' || req.method === 'PUT' || req.method === 'PATCH') {
      const body = await readJsonBody(req);
      if (body && body.__oversized) {
        applySecurityHeaders(res, '');
        res.writeHead(413, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
        return res.end(JSON.stringify({ error: 'Request payload too large' }));
      }
      req.body = body;
    }
    enhanceRes(res);
    return handler(req, res);
  }

  if (req.method !== 'GET' && req.method !== 'HEAD') {
    applySecurityHeaders(res, '');
    res.writeHead(405, { 'Content-Type': 'text/plain; charset=utf-8', Allow: 'GET, HEAD' });
    return res.end('Method Not Allowed');
  }

  // Block dotfiles & hidden paths (/.env, /.git, etc.)
  const segments = pathname.split('/').filter(Boolean);
  if (segments.some((s) => s.startsWith('.'))) {
    applySecurityHeaders(res, '');
    res.writeHead(403, { 'Content-Type': 'text/plain; charset=utf-8' });
    return res.end('Forbidden');
  }

  let relPath = pathname === '/' ? '/index.html' : pathname;
  if (relPath === '/diploma_study_tracker' || relPath === '/diploma_study_tracker.html') {
    relPath = '/index.html';
  }

  const safePath = path.normalize(path.join(SERVE_DIR, relPath));
  if (!safePath.startsWith(SERVE_DIR + path.sep) && safePath !== SERVE_DIR) {
    applySecurityHeaders(res, '');
    res.writeHead(403, { 'Content-Type': 'text/plain; charset=utf-8' });
    return res.end('Forbidden');
  }

  fs.stat(safePath, (err, stat) => {
    if (err || !stat.isFile()) {
      const notFoundHtml = path.join(SERVE_DIR, '404.html');
      if (req.method === 'GET' && fs.existsSync(notFoundHtml) && !pathname.startsWith('/api/')) {
        applySecurityHeaders(res, '.html');
        res.writeHead(404, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' });
        return fs.createReadStream(notFoundHtml).pipe(res);
      }
      applySecurityHeaders(res, '');
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' });
      return res.end('Not Found');
    }
    const ext = path.extname(safePath).toLowerCase();
    const isRevalidated = ext === '.html' || pathname === '/sw.js';
    applySecurityHeaders(res, ext);
    res.writeHead(200, {
      'Content-Type': MIME_TYPES[ext] || 'application/octet-stream',
      'Cache-Control': isRevalidated ? 'public, max-age=0, must-revalidate' : 'public, max-age=3600'
    });
    if (req.method === 'HEAD') return res.end();
    fs.createReadStream(safePath).pipe(res);
  });
});

server.listen(PORT, HOST, () => {
  console.log(`Preview server running at http://${HOST}:${PORT} (serving ${path.relative(ROOT, SERVE_DIR) || '.'})`);
});
