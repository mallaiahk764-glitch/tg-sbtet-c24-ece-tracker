# Topic Studio

**Topic Studio** is a fast, offline-first engineering and science search workspace. Type any topic to get step-by-step explanations, formulas, interactive calculators, live 2D SVG waveform labs, 30 interactive 3D models, flashcards, quizzes, and optional Live AI explanations.

## Features

- **Fuzzy Typo-Tolerant Typeahead & Recovery:** Precomputed index across core concepts, offline textbook entries, and 3D models with Levenshtein typo correction (e.g. `rectifer` → `Rectifier`) and zero-hit **“Did you mean”** recovery chips.
- **Shareable Deep Links:** Syncs `?q=<topic>&level=<simple|standard|deep>` via `history.replaceState` with back/forward navigation and one-click **Share**.
- **Side-by-Side Comparison (`X vs Y`):** Compare pairs like `BJT vs MOSFET` or `Compare AM versus FM` in a clean comparison table.
- **7 Interactive Formula Calculators:** Pure-DOM, zero-`eval` sliders for **Rectifier**, **RC Time Constant & Cutoff**, **Op-Amp Gain**, **Carnot Efficiency**, **Voltage Divider**, **4-Band Resistor Color Code**, and **Ohm’s Law & Power**.
- **4 Live 2D SVG Labs:** Real-time interactive waveforms & diagrams for **Rectifier + Filter Capacitor**, **RC Step Response**, **AM Modulation Envelope**, and **Mohr’s Circle**.
- **Adaptive Depth Toggle:** Switch between **Simple**, **Standard**, and **Deep** views.
- **Prerequisite Concept Paths:** Clickable `Before → Current → Next` learning chains.
- **Flashcards, Quick Quiz & Spaced Repetition:** Flip cards and answer 4-option formula quizzes linked to the local `Due for Review` queue (`12h → 1d → 3d → 7d → 21d`).
- **Voice Search & Read-Aloud:** Microphone search (`SpeechRecognition`) and spoken lesson playback (`speechSynthesis`).
- **Multi-Language UI Chrome:** Switch live between **English (`EN`)**, **Telugu (`తెలుగు`)**, and **Hindi (`हिन्दी`)**.
- **Portable Sync & Backup:** Export/import JSON progress backups or copy/paste a compact cross-device Sync Code.
- **Clean Print / PDF Study Sheets:** One-click **PDF** button with dedicated `@media print` rules.
- **Offline-Ready PWA:** Auto-versioned `topic-studio-<hash>` Service Worker cache with an in-app **“New version ready — Refresh”** update toast.
- **Privacy & Security Hardening:** Strict CSP (`script-src 'self'`, zero `unsafe-eval` / inline handlers), HSTS, `X-Frame-Options`, `COOP`, `CORP`, `Permissions-Policy`, prototype-pollution defenses, SVG sanitization, rate limiting, and opt-in-only anonymous feedback (**OFF by default**).

## Project Structure

```text
index.html                          # Slim app shell, metadata, icons, manifest
404.html                            # Branded custom 404 fallback page
manifest.webmanifest                # Installable PWA manifest
favicon.ico / favicon.svg / icon-192.png / icon-512.png
robots.txt / sitemap.xml            # Search crawler directives & sitemap
og-image.png                        # 1200x630 Open Graph preview banner
sw.js                               # Offline Service Worker (topic-studio-*)
vercel.json                         # Headers, CSP, rewrites, build settings
assets/
  styles.css                        # Responsive light/dark theme + @media print
  modules/
    00-events.js                    # CSP-safe delegated data-on-* dispatcher
    01-core.js                      # Core app state & navigation helpers
    02-v13-circuits-3d.js           # 36 interactive 3D models & 2D circuits
    03-v13-v14-ui.js                # Search engine & UI renderers
    04-v16-v21-engines.js           # Simulations & lazy branch loader
    05-topic-studio.js              # Hardened search-first UI + smooth AI reveal
    06-topic-studio-pro.js          # Typeahead, deep links, compare, calculators, SVG labs, SR
    07-topic-studio-extras.js       # Flashcards, quiz, voice, i18n, sync, footer & modals
  data/
    core-data.js, v6-data.js, v11-official-syllabus.js, v11-v12-svgs.js,
    v19-ec.js, v19-meta.js, v20-data.js
    v19/{ai,ce,cs,ee,me}.json       # Lazy-loaded branch JSON
api/
  _rate-limit.js                    # Upstash Redis REST + bounded memory sliding window
  ai.js                             # AI proxy with 100-entry 6h LRU cache (X-Cache: HIT|MISS)
  feedback.js                       # Opt-in anonymous telemetry (Redis + memory, PII redaction)
  health.js                         # Uptime & readiness check (non-sensitive flags only)
  news.js                           # Live notices endpoint (retained for existing test suite)
scripts/
  check.js                          # Syntax, JSON, HTML ref, inline-JS, CSP & API checks
  build.js                          # esbuild minify, SHA-256 content-hashing, dist/sw.js
  preview.js                        # Local production-like server with security headers & APIs
tests/
  api-*.test.js                     # API route & rate-limiter unit tests
  app-integrity.test.js             # Offline dataset & core app checks
  security-hardening.test.js        # Security headers, XSS/SVG/prototype fuzz & Pro feature tests
  e2e/smoke.spec.js                 # Playwright real-Chromium E2E button & feature suite
```

## API Endpoints

- **`POST /api/ai`**: Server-side AI proxy (`GEMINI_API_KEY` → `GROQ_API_KEY` → `OPENAI_API_KEY` → public proxy fallback) with 32 KB body cap, `Retry-After: 60` rate limiting, and 6 h LRU response caching (`X-Cache: HIT|MISS`).
- **`POST /api/feedback`**: Opt-in anonymous product & runtime-error telemetry (`202`, 4 KB cap, strict whitelist, email/phone PII redaction, 20/min rate limit). **`GET /api/feedback`** requires `Authorization: Bearer <FEEDBACK_ADMIN_TOKEN>` (`403` otherwise) and reads aggregated counts from Upstash Redis (when configured) or in-memory state.
- **`GET /api/health`**: Lightweight uptime & configuration readiness check returning `{ status, service, version, timestamp, uptimeSec, checks }`.
- **`GET /api/news`**: Notices feed with upstream HTML size cap and rate limiting.

## Development & Verification

```bash
npm install

# Run static checks, unit tests, and production build -> dist/
npm run verify

# Serve dist/ together with /api/ai, /api/feedback, /api/health, and /api/news on port 4173
npm run preview

# Run Playwright real-Chromium E2E suite (requires installed Chromium)
npm run test:e2e
```

## Environment Variables (Vercel)

See `.env.example` for optional keys (`GEMINI_API_KEY`, `GROQ_API_KEY`, `OPENAI_API_KEY`, `ALLOWED_ORIGINS`, `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN`, `FEEDBACK_ADMIN_TOKEN`).

## License

MIT — see `LICENSE`.
