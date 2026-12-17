#!/usr/bin/env node
'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

const ROOT = path.resolve(__dirname, '..');

function fail(msg) {
  console.error('CHECK FAILED:', msg);
  process.exit(1);
}

function listJsFiles(dir) {
  const out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...listJsFiles(full));
    else if (entry.isFile() && entry.name.endsWith('.js')) out.push(full);
  }
  return out.sort();
}

// 1. Validate JSON configs + lazy branch JSON files
const jsonFiles = ['package.json', 'vercel.json', 'manifest.webmanifest'];
const v19Dir = path.join(ROOT, 'assets', 'data', 'v19');
if (!fs.existsSync(v19Dir)) fail('Missing lazy branch directory: assets/data/v19');
for (const f of fs.readdirSync(v19Dir).filter(n => n.endsWith('.json')).sort()) {
  jsonFiles.push(path.join('assets', 'data', 'v19', f));
}
const cktDir = path.join(ROOT, 'assets', 'data', 'circuits');
if (fs.existsSync(cktDir)) {
  for (const f of fs.readdirSync(cktDir).filter(n => n.endsWith('.json')).sort()) {
    jsonFiles.push(path.join('assets', 'data', 'circuits', f));
  }
}
for (const rel of jsonFiles) {
  const full = path.join(ROOT, rel);
  if (!fs.existsSync(full)) fail(`Missing required JSON file: ${rel}`);
  try {
    JSON.parse(fs.readFileSync(full, 'utf8'));
  } catch (err) {
    fail(`Invalid JSON in ${rel}: ${err.message}`);
  }
}

// 2. Check all JS files parse cleanly
const jsFiles = [
  path.join(ROOT, 'sw.js'),
  path.join(ROOT, 'playwright.config.js'),
  ...listJsFiles(path.join(ROOT, 'api')),
  ...listJsFiles(path.join(ROOT, 'assets')),
  ...listJsFiles(path.join(ROOT, 'scripts')),
  ...listJsFiles(path.join(ROOT, 'tests'))
];
for (const file of jsFiles) {
  try {
    execFileSync(process.execPath, ['--check', file], { stdio: 'pipe' });
  } catch (err) {
    fail(`Syntax error in ${path.relative(ROOT, file)}:\n${err.stderr.toString()}`);
  }
}

// 3. Validate index.html exists, is slim, accessible, and references real local assets
const htmlPath = path.join(ROOT, 'index.html');
const html = fs.readFileSync(htmlPath, 'utf8');
if (html.length > 100 * 1024) {
  fail(`index.html exceeds 100 KB budget (${html.length} bytes)`);
}
if (/PASTE_YOUR_VERIFICATION_CODE_HERE/i.test(html)) {
  fail('Found unresolved PASTE_YOUR_VERIFICATION_CODE_HERE placeholder in index.html');
}
if (!/<title>[^<]+<\/title>/i.test(html)) {
  fail('index.html must contain a non-empty <title>');
}
if (!html.includes('id="mainContent"') || !html.includes('class="skip-link"')) {
  fail('index.html must include skip-link and #mainContent landmark');
}
const untypedBtns = html.match(/<button(?![^>]*\btype\s*=)[^>]*>/gi) || [];
if (untypedBtns.length > 0) {
  fail(`Found ${untypedBtns.length} <button> element(s) without explicit type attribute in index.html`);
}

const localRefs = [...html.matchAll(/(?:src|href)="(\/[^"#?]+)"/g)].map(m => m[1]);
if (!localRefs.length) fail('index.html has no local asset references');
for (const ref of localRefs) {
  const full = path.join(ROOT, ref.replace(/^\//, ''));
  if (!fs.existsSync(full)) fail(`index.html references missing asset: ${ref}`);
}

// 3b. Enforce zero inline event handlers and strict script-src CSP
const insightsHtmlPath = path.join(ROOT, 'insights.html');
const inlineCheckFiles = [htmlPath, ...(fs.existsSync(insightsHtmlPath) ? [insightsHtmlPath] : []), ...listJsFiles(path.join(ROOT, 'assets', 'modules')), ...(fs.existsSync(path.join(ROOT, 'assets', 'insights.js')) ? [path.join(ROOT, 'assets', 'insights.js')] : [])];
const inlineEvRe = /(?<![\w.])(?:onclick|onchange|oninput|onkeydown|onkeyup|onkeypress|onerror)\s*=\s*["']/gi;
for (const file of inlineCheckFiles) {
  const src = fs.readFileSync(file, 'utf8');
  const hits = src.match(inlineEvRe);
  if (hits && hits.length > 0) {
    fail(`Found ${hits.length} inline event handler(s) in ${path.relative(ROOT, file)} — use data-on-* instead`);
  }
}
const vercelCfg = JSON.parse(fs.readFileSync(path.join(ROOT, 'vercel.json'), 'utf8'));
const allHeaders = (vercelCfg.headers || []).flatMap(h => h.headers || []);
const cspHeader = allHeaders.find(h => h.key.toLowerCase() === 'content-security-policy');
if (!cspHeader || /script-src[^;]*'unsafe-inline'/i.test(cspHeader.value) || /script-src[^;]*'unsafe-eval'/i.test(cspHeader.value)) {
  fail('vercel.json must enforce Content-Security-Policy with script-src free of unsafe-inline/unsafe-eval');
}

// 3c. Validate JSON-LD structured data blocks parse cleanly
for (const m of html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/gi)) {
  try {
    JSON.parse(m[1]);
  } catch (err) {
    fail(`Invalid JSON-LD block in index.html: ${err.message}`);
  }
}

// 4. Validate manifest icons exist
const manifest = JSON.parse(fs.readFileSync(path.join(ROOT, 'manifest.webmanifest'), 'utf8'));
for (const icon of manifest.icons || []) {
  const full = path.join(ROOT, icon.src.replace(/^\//, ''));
  if (!fs.existsSync(full)) fail(`manifest.webmanifest references missing icon: ${icon.src}`);
}

// 5. Validate sitemap.xml and robots.txt
const sitemap = fs.readFileSync(path.join(ROOT, 'sitemap.xml'), 'utf8');
if (!sitemap.includes('<urlset') || !sitemap.includes('<loc>https://')) {
  fail('sitemap.xml appears invalid or empty');
}
const robots = fs.readFileSync(path.join(ROOT, 'robots.txt'), 'utf8');
if (!/Sitemap:\s*https:\/\//i.test(robots)) {
  fail('robots.txt is missing Sitemap directive');
}

// 6. Confirm serverless API routes export handler functions
const apiFiles = ['api/ai.js', 'api/feedback.js', 'api/health.js', 'api/learn.js', 'api/news.js'];
for (const route of apiFiles) {
  const mod = require(path.join(ROOT, route));
  if (typeof mod !== 'function') fail(`${route} must export a handler function`);
}

console.log(
  `CHECK PASSED: ${jsFiles.length} JS files, ${jsonFiles.length} JSON files, ` +
  `${localRefs.length} HTML asset refs, ${apiFiles.length} API routes.`
);
