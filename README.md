# TG SBTET C-24 / C-26 Diploma Study Hub & Circuit Lab

Free Telangana SBTET study hub covering **18 authored branch syllabi** plus the EC/CS/EE/ME/CE/AI core (**2,545 topics**). Each topic opens a side-by-side 2D schematic and 3D circuit model with live simulation controls, characteristic curves, component descriptions, and an offline/online syllabus-grounded AI tutor.

> **Note:** Version 21.1 restores the v21 build from commit `ff203e5`, splits the 9.1 MB single-file `index.html` into cacheable assets, fixes serverless API and client-side bugs, and adds automated checks and CI. The 15 newly announced C-26 branches whose curricula TG SBTET has not yet published remain honestly marked as syllabus-pending in the app.

## Project Structure

```text
index.html                          # Slim app shell (~39 KB, semantic markup & ordered asset tags)
assets/
  styles.css                        # Extracted stylesheet (~173 KB)
  app.js                            # Application logic & interactive engines
  data/
    core-data.js                    # BOOK_DATA, LAB_GUIDES, BOOK_SVGS, T4_BUNDLE
    v6-data.js                      # V6_BOOK_SECTIONS, V6_CURRICULUM, V6_DEEP_DATA
    v11-official-syllabus.js        # Official C-24 syllabus metadata
    v11-v12-svgs.js                 # Vector circuit & diagram SVG definitions
    v13-wm-records.js               # Wikimedia Commons metadata records
    wm-thumbs-map.js                # Map of resource ID -> /assets/thumbs/<id>.jpg
    v19-sections.js                 # Branch curriculum section content
    v19-meta.js                     # Branch sources, media index, course names
    v20-data.js                     # V20_KNOW and V20_GLOSS registries
  thumbs/                           # 70 extracted JPEG thumbnails (~790 KB binary)
api/
  ai.js                             # Online AI serverless proxy (POST /api/ai)
  media.js                          # Open-license Wikimedia Commons search proxy (GET /api/media)
  news.js                           # Daily SBTET bulletin (GET /api/news)
scripts/
  check.js                          # Syntax, config, HTML asset & JPEG thumbnail verifier
tests/
  api-ai.test.js                    # Unit tests for /api/ai
  api-media.test.js                 # Unit tests for /api/media
  api-news.test.js                  # Unit tests for /api/news
  app-integrity.test.js             # VM smoke & security regression tests for extracted frontend
.github/workflows/ci.yml            # GitHub Actions CI running npm run check && npm test
vercel.json                         # Security headers, rewrites & per-asset caching rules
manifest.webmanifest                # PWA manifest
robots.txt / sitemap.xml            # Crawler & sitemap metadata
.env.example                        # Optional environment variables template
LICENSE                             # MIT License
```

## Key Updates in v21.1

### Modularization & Performance
- Reduced `index.html` from **9.13 MB (73,982 lines)** to **~39 KB (687 lines)**.
- Extracted inline CSS to `assets/styles.css`, static registries to `assets/data/*.js`, and app logic to `assets/app.js` with cache-friendly `Cache-Control` headers in `vercel.json`.
- Decoded all 70 embedded base64 JPEG thumbnails into real files under `assets/thumbs/*.jpg` (saving ~265 KB immediately and enabling per-image caching and lazy loading).
- Removed the commented `PASTE_YOUR_VERIFICATION_CODE_HERE` placeholder from `index.html`.

### Security & Bug Fixes
- **`api/ai.js`:** Fixed request contract mismatch (now accepts both `{ question }` and `{ messages }` payloads), validated message roles/types/lengths, added Origin-based CORS allowlisting (`ALLOWED_ORIGINS`), bounded sliding-window rate limiting, 15s upstream timeouts, env-configurable models (`GEMINI_MODEL`, `GROQ_MODEL`, `OPENAI_MODEL`), failure logging on Gemini fallback, and sanitized `500` errors.
- **`api/media.js`:** Fixed license filter regex so `CC BY-NC`, `CC BY-ND`, `Non-Commercial`, and `NoDerivs` variants are reliably rejected; moved `s-maxage=3600` CDN caching to `200` responses only; added bounded rate-limit map pruning, `https:` URL validation, 10s timeouts, and sanitized `502` errors.
- **`api/news.js`:** Moved `clearTimeout` into `finally` after reading the response body, upgraded notice extraction to decode HTML entities and preserve real `https:` links, switched bulletin dates to `Asia/Kolkata` (IST), and shortened fallback CDN caching to 30 minutes (`s-maxage=1800`) vs 6 hours for live notices.
- **`assets/app.js`:**
  - Fixed a runtime crash where `submitStudyAi` passed the `{ text, provider }` object returned for `free`/`vercel` providers directly to `formatAiMarkdown`.
  - Fixed `v13CallFreeOnlineAi` to send `question`, `systemPrompt`, `messages`, and configured `model` with a 20s timeout.
  - Fixed `v13SaveAiSetup` calling nonexistent `window.saveT4Ctx` instead of `window.t4SaveCtx`.
  - Moved user-entered `aiKey` out of `localStorage` into `sessionStorage` (with automatic migration/scrubbing of legacy keys).
  - Replaced substring `source_url.includes('wikimedia.org')` checks with strict `https:` + hostname parsing (`window.__isWikimediaUrl`).
  - Stopped caching failed `/api/news` fallbacks for the whole day (now retries after 5 minutes) and switched dashboard date checks to IST.
- **`vercel.json`:** Added `X-Frame-Options: SAMEORIGIN`, `Permissions-Policy: camera=(), microphone=(), geolocation=()`, `Referrer-Policy`, and asset-specific `Cache-Control` headers. *(Note: a strict `Content-Security-Policy` is deferred until the legacy inline event handlers in `assets/app.js` are refactored to `addEventListener`.)*

## API Endpoints

### `POST /api/ai`
Accepts JSON `{ question?: string, systemPrompt?: string, messages?: Array<{role, content}>, model?: string }`. At least `question` or a `user` message in `messages` is required. Returns `{ text: string, provider: string }`.

Optional environment variables (see `.env.example`):
- `GEMINI_API_KEY`, `GROQ_API_KEY`, `OPENAI_API_KEY` (priority order; falls back to public proxy when unset)
- `GEMINI_MODEL`, `GROQ_MODEL`, `OPENAI_MODEL`
- `ALLOWED_ORIGINS` (comma-separated CORS allowlist)

*Note: In-memory rate limiting in `api/ai.js` and `api/media.js` is per-instance and best-effort on serverless runtimes; add an external store (e.g., Upstash Redis / Vercel KV) if strict global limits are needed.*

### `GET /api/media?q=<query>&limit=<1..10>`
Searches Wikimedia Commons for open-licensed (`CC0`, `PD`, `CC BY`, `CC BY-SA`, `GFDL`, `MIT`, `BSD`, `Apache` — excluding `NC`/`ND`) candidate images and returns records marked `PENDING REVIEW` / `UNPUBLISHED`.

### `GET /api/news`
Best-effort fetch of live SBTET Telangana portal notices merged with verified C-24 curriculum bulletin items.

## Local Development & Verification

Requires Node.js >= 20 (zero external npm dependencies).

```bash
# Run syntax, config, HTML asset reference, and JPEG integrity checks
npm run check

# Run unit and integration tests
npm test

# Run both
npm run verify
```

To preview the static site locally, serve the repository root with any static HTTP server (e.g., `npx serve .` or `npx vercel dev` to test `/api/*` routes locally).

## Deployment

Connect the repository to Vercel. Every push to `main` deploys the static site plus serverless functions under `api/`. GitHub Actions (`.github/workflows/ci.yml`) runs `npm run check` and `npm test` on pushes to `main` and pull requests.

## License

[MIT](LICENSE)
