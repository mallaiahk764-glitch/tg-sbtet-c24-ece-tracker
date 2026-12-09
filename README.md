# TG SBTET C-24 ECE Study Hub — Vercel Deploy Bundle (v16)

Official TG SBTET **C-24 Diploma in Electronics & Communication Engineering (Sem I–VI)** standalone interactive textbook, study tracker, verified media hub, 3D engineering viewer, and AI tutor.

## What's new in v16

| Change | Detail |
|---|---|
| **Scroll-to-top button** | Appears after 260px of scrolling, bottom-right above the Smart-AI button. Works on the window and on nested containers (a v16.0 build that only walked ancestor nodes failed the nested case — fixed by taking the scroller from the scroll event's own target). Ctrl/Cmd+Home also jumps to top. |

## What's new in v15

| Change | Detail |
|---|---|
| **Real circuit diagrams in lessons** | Section 6 previously checked only `ch.svg`, so a topic whose schematic lived in `V13_CIRCUIT_MAP` (58 topics) rendered a fabricated ASCII box. It now asks the media engine first. |
| **Working 3D models in lessons** | `EDU_3D_ENGINE.mount(containerId, modelId)` takes an element ID string first — the earlier wiring passed a DOM node with reversed arguments, so mounting failed silently. 29 topics now mount with Rotate / Exploded / Cutaway / Reset. |
| **Prescribed lab experiments** | 139 topics link to their actual experiment, e.g. resistor colour code → "Identify resistors, capacitors, inductors & decode 4-band codes" in EC-108. |
| **Generic filler removed** | Sections 10 and 11 no longer print sentences that fit any topic ("Gives a rigorous, standardized way to predict system behavior…"). Unit-specific trade-offs are written for 7 units; elsewhere the app says so honestly instead of padding. |
| **Renderer precedence** | A generic "circulars" card was discarding a fully-built 25 KB lesson for real curriculum topics. Topic matches now win. |

## What's new in v14 (bug-fix release)

Eight bugs reported after the v13 update were reproduced in a real DOM and fixed:

| # | Reported problem | Root cause | Fix |
|---|---|---|---|
| 1 | Offline AI answered unrelated questions ("how is the weather today" → a Python lesson) | `buildAiAnswerHtml` wrapped **any** return from `buildTwoPartOfflineLesson` as a lesson, including the out-of-syllabus notice. The syllabus guard also classified everyday words ("today") as topical evidence. | Grounding gate + `NON_SYLLABUS_RX` front-door blocklist; honest refusal card with the 3 nearest real topics |
| 2 | Pasted API key should apply the **default** model, with a **separate** override | `t4SetAiProv()` overwrote `aiModel` every time; no default/override concept | `aiModelOverride` + provider defaults; "★ Provider default" vs "Custom override" selector |
| 3 | "Most topics are missing" | All 565 topics existed but **nothing was searchable** — no search surface at all | Global search on **Ctrl/⌘ + K**: 565 topics + 2,133 SLOs, deep-links into the Book |
| 4 | 3D models and circuit diagrams "gone" | They worked, but were reachable only inside individual topic pages (30 topics have 3D) | New **Media Gallery** tab: 30 3D models + 59 vector circuits + 70 real photos in one index |
| 5 | Diagrams inside explanations are fine | — | Confirms the media engine core is healthy |
| 6 | Need a landing dashboard + SBTET news that updates by itself | Home tab was a static syllabus summary | **Landing dashboard** with progress ring, tiles, continue-studying, and a **Daily SBTET Bulletin** that self-refreshes via `/api/news` |
| 7 | Analyse past papers, generate papers, solved papers, 24-h refresh | `t4RenderPapers` targeted `#t4PapersRoot`, which did not exist in the markup → blank tab | Exam Paper Studio: C-24 pattern strip, model papers, solved paper bank, print/PDF |
| 8 | "All branches, all units explained" | Only ECE (32 subjects / 192 units / 565 topics) has authored content | Documented honestly; the tracker is scoped to ECE |

## Deploy
1. Upload the unzipped contents to the `main` branch of `mallaiahk764-glitch/tg-sbtet-c24-ece-tracker`.
2. Vercel project `tg-sbtet-c24-ece-tracker` rebuilds automatically.
3. Optional env vars for Online AI: `GEMINI_API_KEY`, `GROQ_API_KEY`, `OPENAI_API_KEY`.

## Bundle contents (11 files)
- `index.html` (SHA-256 identical to `diploma_study_tracker.html`)
- `api/ai.js` — Online AI proxy (CommonJS)
- `api/media.js` — Wikimedia search proxy (CommonJS, outputs PENDING REVIEW only)
- `api/news.js` — Daily SBTET bulletin (6-hour CDN cache)
- `vercel.json`, `robots.txt`, `sitemap.xml`, `manifest.webmanifest`, `og-image.png`, `icon-192.png`, `icon-512.png`
