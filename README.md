# TG SBTET C-24 / C-26 Diploma Study Hub & Circuit Lab

Free Telangana SBTET study hub covering **18 authored branch syllabi** plus the EC/CS/EE/ME/CE/AI core (**2,545 topics**). Each topic opens a side-by-side 2D schematic and 3D circuit model with live simulation controls, characteristic curves, component descriptions, offline PWA support, and a syllabus-grounded AI tutor.

> **Version 21.2** builds on the v21.1 modular restoration with lazy per-branch curriculum loading, WebP thumbnails, an `esbuild` minification & content-hashing build pipeline, an offline Service Worker, unified HTML escaping, accessibility improvements, a shared Upstash-ready rate limiter, and Playwright E2E smoke tests. The 15 newly announced C-26 branches whose curricula TG SBTET has not yet published remain honestly marked as syllabus-pending in the app.

## Project Structure

```text
index.html                          # Slim, accessible app shell (~40 KB)
sw.js                               # Offline PWA Service Worker (cache-versioned in dist/)
assets/
  styles.css                        # Extracted stylesheet (with skip-link styles)
  modules/
    00-events.js                    # CSP-safe delegated event dispatcher (zero eval/Function)
    01-core.js                      # Core state, tabs, book/labs UI, T4 & V6–V11 engines
    02-v13-circuits-3d.js           # V15 media depth, V12/V13 IEEE/IEC circuits, 3D engine & DB
    03-v13-v14-ui.js                # V13 modals/manager + V14 AI/search/gallery/home/exam UI
    04-v16-v21-engines.js           # V16 scroll-to-top, V19 lazy loader, V20/V21 engines & SW boot
  data/
    core-data.js                    # BOOK_DATA, LAB_GUIDES, BOOK_SVGS, T4_BUNDLE
    v6-data.js                      # V6_BOOK_SECTIONS, V6_CURRICULUM, V6_DEEP_DATA
    v11-official-syllabus.js        # Official C-24 syllabus metadata
    v11-v12-svgs.js                 # Vector circuit & diagram SVG definitions
    v13-wm-records.js               # Wikimedia Commons metadata records
    wm-thumbs-map.js                # Map of resource ID -> /assets/thumbs/<id>.{webp,jpg}
    v19-ec.js                       # EC branch sections loaded on boot (~37 KB)
    v19/{ai,ce,cs,ee,me}.json       # Non-EC branch sections lazy-loaded on demand
    v19-meta.js                     # Branch sources, media index, course names
    v20-data.js                     # V20_KNOW and V20_GLOSS registries
  thumbs/                           # 70 extracted thumbnails (54 WebP + 16 JPEG, ~709 KB total)
api/
  _rate-limit.js                    # Shared Upstash REST + in-memory sliding-window limiter
  ai.js                             # Online AI serverless proxy (POST /api/ai)
  media.js                          # Open-license Wikimedia Commons proxy (GET /api/media)
  news.js                           # Daily SBTET bulletin (GET /api/news)
scripts/
  build.js                          # esbuild minifier + content-hashed dist/ emitter + sw.js updater
  check.js                          # Syntax, JSON, a11y, HTML asset & WebP/JPEG verifier
  preview.js                        # Local/preview HTTP server serving dist/ + /api/* routes
tests/
  api-ai.test.js                    # Unit tests for /api/ai
  api-media.test.js                 # Unit tests for /api/media
  api-news.test.js                  # Unit tests for /api/news
  api-rate-limit.test.js            # Unit tests for shared Upstash / in-memory rate limiter
  app-integrity.test.js             # VM smoke, lazy-load & security regression tests
  e2e/smoke.spec.js                 # Playwright E2E smoke suite (runs in CI)
.github/workflows/ci.yml            # GitHub Actions CI (verify + Playwright e2e jobs)
vercel.json                         # Security headers, strict enforced CSP, build & immutable cache rules
playwright.config.js                # Playwright config pointing at scripts/preview.js
manifest.webmanifest                # PWA manifest
robots.txt / sitemap.xml            # Crawler & sitemap metadata
.env.example                        # Optional environment variables template
LICENSE                             # MIT License
```

## Key Updates in v21.2

### Performance & Bundling
- **Per-branch lazy loading:** Replaced the 3.75 MB synchronous `v19-sections.js` bundle with `assets/data/v19-ec.js` (37 KB on boot) plus `assets/data/v19/{ai,ce,cs,ee,me}.json` fetched on demand via `window.__loadV19Branch(branch)`.
- **WebP thumbnails:** Converted 54 of 70 extracted thumbnails to WebP (kept 16 JPEGs where smaller), reducing total thumbnail size from 790 KB to **709 KB** (33% smaller than the original 1.05 MB base64 JSON).
- **Minification & content hashing:** Added `npm run build` (`scripts/build.js` powered by `esbuild`) to output minified, SHA-256-hashed CSS/JS assets into `dist/`, with `Cache-Control: public, max-age=31536000, immutable` in `vercel.json`.
- **Offline PWA Service Worker:** Added `sw.js` (auto-versioned per build in `dist/sw.js`) caching the app shell, using network-first for `/api/news` and navigations, and stale-while-revalidate for assets/thumbnails.

### Security, Accessibility & Maintainability
- **Shared distributed rate limiter (`api/_rate-limit.js`):** Used by both `/api/ai` and `/api/media`, supporting Upstash Redis REST (`UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN`) with automatic fallback to a bounded in-memory sliding window.
- **Unified HTML escaping:** Consolidated all 20 duplicate escape helpers into a single canonical `window.__escapeHtml` escaping `&`, `<`, `>`, `"`, and `'`.
- **Modular JS architecture:** Split the monolithic `assets/app.js` into 5 ordered modules under `assets/modules/` (`00-events.js` through `04-v16-v21-engines.js`).
- **Strict enforced CSP:** Migrated all 498 inline HTML event handlers (`onclick=`, `onchange=`, `oninput=`, `onkeydown=`, `onerror=`) to CSP-safe `data-on-*` attributes handled by `assets/modules/00-events.js` (zero `eval`/`Function`), and switched `vercel.json` and `scripts/preview.js` to enforced `Content-Security-Policy` with `script-src 'self'` (no `'unsafe-inline'` or `'unsafe-eval'`).
- **Node 24-native CI:** Upgraded GitHub Actions workflows to `actions/checkout@v7`, `actions/setup-node@v7`, and `actions/upload-artifact@v7`.
- **Accessibility & copy sync:** Added a keyboard skip link (`.skip-link`) targeting `#mainContent`, added explicit `type="button"` to all 64 untyped buttons in `index.html`, and updated SEO metadata / search UI copy to match v21 scope.
- **AI setup sync:** Updated `v13SaveAiSetup` to refresh `t4RenderAiModeBars` immediately after saving settings.

## API Endpoints

### `POST /api/ai`
Accepts `{ question?: string, systemPrompt?: string, messages?: Array<{role, content}>, model?: string }`. Returns `{ text: string, provider: string }`.

### `GET /api/media?q=<query>&limit=<1..10>`
Searches Wikimedia Commons for open-licensed (`CC0`, `PD`, `CC BY`, `CC BY-SA`, `GFDL`, `MIT`, `BSD`, `Apache` — excluding `NC`/`ND`) candidate images and returns records marked `PENDING REVIEW` / `UNPUBLISHED`.

### `GET /api/news`
Best-effort fetch of live SBTET Telangana portal notices merged with verified C-24 curriculum bulletin items.

See [`.env.example`](.env.example) for optional environment variables (`GEMINI_API_KEY`, `GROQ_API_KEY`, `OPENAI_API_KEY`, model overrides, `ALLOWED_ORIGINS`, `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN`).

## Local Development & Verification

Requires Node.js >= 20.

```bash
npm install

# Run syntax, JSON, a11y, asset, and thumbnail checks
npm run check

# Run unit & VM integration tests
npm test

# Build minified, content-hashed production output into dist/
npm run build

# Run check + test + build together
npm run verify

# Serve dist/ together with /api/ai, /api/media, and /api/news on port 4173
npm run preview

# Run Playwright E2E smoke tests (requires: npx playwright install chromium)
npm run test:e2e
```

## Deployment

Connect the repository to Vercel (`vercel.json` runs `npm run build` and serves `dist/` alongside root `api/*.js` serverless functions). GitHub Actions (`.github/workflows/ci.yml`) runs `verify` (`check`, `test`, `build`) and `e2e` (Playwright Chromium smoke suite) on pushes to `main` and pull requests.

## License

[MIT](LICENSE)
