#!/usr/bin/env node
'use strict';

const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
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

// 1. Validate JSON configs
for (const rel of ['package.json', 'vercel.json', 'manifest.webmanifest']) {
  const full = path.join(ROOT, rel);
  if (!fs.existsSync(full)) fail(`Missing required file: ${rel}`);
  try {
    JSON.parse(fs.readFileSync(full, 'utf8'));
  } catch (err) {
    fail(`Invalid JSON in ${rel}: ${err.message}`);
  }
}

// 2. Check all JS files parse cleanly
const jsFiles = [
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

// 3. Validate index.html exists, is slim, and references real local assets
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

const localRefs = [...html.matchAll(/(?:src|href)="(\/[^"#?]+)"/g)].map(m => m[1]);
if (!localRefs.length) fail('index.html has no local asset references');
for (const ref of localRefs) {
  const full = path.join(ROOT, ref.replace(/^\//, ''));
  if (!fs.existsSync(full)) fail(`index.html references missing asset: ${ref}`);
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

// 6. Validate extracted Wikimedia thumbnails match wm-thumbs-map.js and are real JPEGs
const thumbsMapCode = fs.readFileSync(path.join(ROOT, 'assets/data/wm-thumbs-map.js'), 'utf8');
const sandbox = { window: {} };
vm.runInNewContext(thumbsMapCode, sandbox, { filename: 'wm-thumbs-map.js' });
const thumbsMap = sandbox.window.V13_WM_THUMBS;
const thumbEntries = Object.entries(thumbsMap || {});
if (thumbEntries.length < 70) {
  fail(`Expected at least 70 thumbnails in wm-thumbs-map.js, found ${thumbEntries.length}`);
}
for (const [id, webPath] of thumbEntries) {
  const full = path.join(ROOT, webPath.replace(/^\//, ''));
  if (!fs.existsSync(full)) fail(`Missing thumbnail file for ${id}: ${webPath}`);
  const header = fs.readFileSync(full).subarray(0, 2);
  if (header[0] !== 0xff || header[1] !== 0xd8) {
    fail(`Thumbnail ${webPath} does not have a valid JPEG header`);
  }
}

// 7. Confirm serverless API modules export handler functions
for (const route of ['api/ai.js', 'api/media.js', 'api/news.js']) {
  const mod = require(path.join(ROOT, route));
  if (typeof mod !== 'function') fail(`${route} must export a handler function`);
}

console.log(`CHECK PASSED: ${jsFiles.length} JS files, ${localRefs.length} HTML asset refs, ${thumbEntries.length} JPEG thumbnails, 3 API routes.`);
