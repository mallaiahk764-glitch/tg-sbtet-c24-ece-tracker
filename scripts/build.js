#!/usr/bin/env node
'use strict';

const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const esbuild = require('esbuild');

const ROOT = path.resolve(__dirname, '..');
const DIST = path.join(ROOT, 'dist');

function hashContent(buf) {
  return crypto.createHash('sha256').update(buf).digest('hex').slice(0, 10);
}

function ensureDir(dir) {
  fs.mkdirSync(dir, { recursive: true });
}

function copyDirRecursive(src, dest) {
  ensureDir(dest);
  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
    const from = path.join(src, entry.name);
    const to = path.join(dest, entry.name);
    if (entry.isDirectory()) copyDirRecursive(from, to);
    else fs.copyFileSync(from, to);
  }
}

async function build() {
  fs.rmSync(DIST, { recursive: true, force: true });
  ensureDir(path.join(DIST, 'assets', 'data'));

  const assetMap = new Map();
  let rawTotal = 0;
  let minTotal = 0;

  // 1. Minify and content-hash CSS
  const cssIn = fs.readFileSync(path.join(ROOT, 'assets', 'styles.css'), 'utf8');
  const cssRes = await esbuild.transform(cssIn, { loader: 'css', minify: true });
  const cssHash = hashContent(cssRes.code);
  const cssOutRel = `/assets/styles.${cssHash}.css`;
  fs.writeFileSync(path.join(DIST, cssOutRel.slice(1)), cssRes.code, 'utf8');
  assetMap.set('/assets/styles.css', cssOutRel);
  rawTotal += Buffer.byteLength(cssIn, 'utf8');
  minTotal += Buffer.byteLength(cssRes.code, 'utf8');

  // 2. Minify and content-hash JS files referenced by index.html & insights.html
  const htmlSrc = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  const insightsSrc = fs.readFileSync(path.join(ROOT, 'insights.html'), 'utf8');
  const jsRefs = [...new Set([
    ...[...htmlSrc.matchAll(/<script src="(\/assets\/[^"]+\.js)"><\/script>/g)].map(m => m[1]),
    ...[...insightsSrc.matchAll(/<script src="(\/assets\/[^"]+\.js)"><\/script>/g)].map(m => m[1])
  ])];

  for (const ref of jsRefs) {
    const fullIn = path.join(ROOT, ref.slice(1));
    const codeIn = fs.readFileSync(fullIn, 'utf8');
    const jsRes = await esbuild.transform(codeIn, {
      loader: 'js',
      minify: true,
      target: 'es2020'
    });
    const h = hashContent(jsRes.code);
    const parsed = path.posix.parse(ref);
    const outRel = `${parsed.dir}/${parsed.name}.${h}.js`;
    const fullOut = path.join(DIST, outRel.slice(1));
    ensureDir(path.dirname(fullOut));
    fs.writeFileSync(fullOut, jsRes.code, 'utf8');
    assetMap.set(ref, outRel);
    rawTotal += Buffer.byteLength(codeIn, 'utf8');
    minTotal += Buffer.byteLength(jsRes.code, 'utf8');
  }

  // 3. Copy lazy branch JSON & U-ECKD offline circuit database
  copyDirRecursive(path.join(ROOT, 'assets', 'data', 'v19'), path.join(DIST, 'assets', 'data', 'v19'));
  const circuitsDir = path.join(ROOT, 'assets', 'data', 'circuits');
  if (fs.existsSync(circuitsDir)) {
    copyDirRecursive(circuitsDir, path.join(DIST, 'assets', 'data', 'circuits'));
  }

  // 4. Copy static root assets
  for (const file of ['manifest.webmanifest', 'robots.txt', 'sitemap.xml', 'icon-192.png', 'icon-512.png', 'favicon.ico', 'favicon.svg', 'og-image.png', '404.html']) {
    fs.copyFileSync(path.join(ROOT, file), path.join(DIST, file));
  }

  // 5. Emit rewritten index.html and insights.html pointing at hashed assets
  let htmlOut = htmlSrc;
  let insightsOut = insightsSrc;
  for (const [orig, hashed] of assetMap.entries()) {
    htmlOut = htmlOut.replaceAll(`"${orig}"`, `"${hashed}"`);
    insightsOut = insightsOut.replaceAll(`"${orig}"`, `"${hashed}"`);
  }
  fs.writeFileSync(path.join(DIST, 'index.html'), htmlOut, 'utf8');
  fs.writeFileSync(path.join(DIST, 'insights.html'), insightsOut, 'utf8');

  // 6. Emit dist/sw.js with hashed precache list & version derived from asset hashes
  const swSrc = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8');
  const buildVersion = hashContent([...assetMap.values()].sort().join('|')).slice(0, 8);
  const precacheList = [
    '/',
    '/index.html',
    '/manifest.webmanifest',
    '/icon-192.png',
    '/icon-512.png',
    ...(fs.existsSync(path.join(ROOT, 'assets', 'data', 'circuits', 'catalog.json'))
      ? ['/assets/data/circuits/catalog.json', '/assets/data/circuits/explanations-custom.json']
      : []),
    ...[...assetMap.entries()].filter(([orig]) => orig !== '/assets/insights.js').map(([, hashed]) => hashed)
  ];
  const swOut = swSrc
    .replace(/const CACHE_NAME = '[^']+';/, `const CACHE_NAME = 'topic-studio-${buildVersion}';`)
    .replace(/const PRECACHE_URLS = \[[\s\S]*?\];/, `const PRECACHE_URLS = ${JSON.stringify(precacheList, null, 2)};`);
  fs.writeFileSync(path.join(DIST, 'sw.js'), swOut, 'utf8');

  const savedPct = ((1 - minTotal / rawTotal) * 100).toFixed(1);
  console.log(
    `BUILD PASSED: ${assetMap.size} hashed assets -> dist/ | ` +
    `${(rawTotal / 1024).toFixed(1)} KB -> ${(minTotal / 1024).toFixed(1)} KB (-${savedPct}%) | sw cache topic-studio-${buildVersion}`
  );
}

build().catch((err) => {
  console.error('BUILD FAILED:', err);
  process.exit(1);
});
