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
  '/api/media': require(path.join(ROOT, 'api', 'media.js')),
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

function readJsonBody(req) {
  return new Promise((resolve) => {
    let data = '';
    req.on('data', (chunk) => {
      data += chunk;
      if (data.length > 256 * 1024) {
        req.destroy();
        resolve(null);
      }
    });
    req.on('end', () => {
      if (!data) return resolve({});
      try { resolve(JSON.parse(data)); } catch (_) { resolve(null); }
    });
    req.on('error', () => resolve(null));
  });
}

const server = http.createServer(async (req, res) => {
  const reqUrl = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
  const pathname = decodeURIComponent(reqUrl.pathname);

  if (Object.prototype.hasOwnProperty.call(apiRoutes, pathname)) {
    const handler = apiRoutes[pathname];
    req.query = Object.fromEntries(reqUrl.searchParams.entries());
    if (req.method === 'POST' || req.method === 'PUT' || req.method === 'PATCH') {
      req.body = await readJsonBody(req);
    }
    enhanceRes(res);
    return handler(req, res);
  }

  let relPath = pathname === '/' ? '/index.html' : pathname;
  if (relPath === '/diploma_study_tracker' || relPath === '/diploma_study_tracker.html') {
    relPath = '/index.html';
  }

  const safePath = path.normalize(path.join(SERVE_DIR, relPath));
  if (!safePath.startsWith(SERVE_DIR + path.sep) && safePath !== SERVE_DIR) {
    res.writeHead(403, { 'Content-Type': 'text/plain; charset=utf-8' });
    return res.end('Forbidden');
  }

  fs.stat(safePath, (err, stat) => {
    if (err || !stat.isFile()) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      return res.end('Not Found');
    }
    const ext = path.extname(safePath).toLowerCase();
    const headers = {
      'Content-Type': MIME_TYPES[ext] || 'application/octet-stream',
      'X-Content-Type-Options': 'nosniff',
      'Referrer-Policy': 'strict-origin-when-cross-origin',
      'Cache-Control': ext === '.html' ? 'public, max-age=0, must-revalidate' : 'public, max-age=3600'
    };
    if (ext === '.html') {
      headers['Content-Security-Policy'] =
        "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob: https:; " +
        "connect-src 'self' https://text.pollinations.ai https://generativelanguage.googleapis.com https://api.groq.com https://api.openai.com https://openrouter.ai https://commons.wikimedia.org http://localhost:11434; " +
        "font-src 'self' data:; object-src 'none'; base-uri 'self'; form-action 'self'";
    }
    res.writeHead(200, headers);
    fs.createReadStream(safePath).pipe(res);
  });
});

server.listen(PORT, HOST, () => {
  console.log(`Preview server running at http://${HOST}:${PORT} (serving ${path.relative(ROOT, SERVE_DIR) || '.'})`);
});
