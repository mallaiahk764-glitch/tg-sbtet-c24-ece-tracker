# Topic Studio — Offline Circuit Library

This directory holds the built-in **2,000+ offline circuit catalog** served directly from your app and cached by the Service Worker (`sw.js`) so searches resolve locally without depending on online APIs.

## Files
- **`catalog.json`** — Generated deterministically by `node scripts/generate-circuits-catalog.js`. Contains:
  - `version`, `count`, `categories`
  - `templates` — Per-topology starter explanation templates (with `{{param}}` tokens)
  - `items` — Individual circuit specs (`id`, `title`, `cat`, `subcat`, `topology`, `branch`, `params`, `tags`, optional `formula`/`modelHint`/`topicClass`/`diagramType`/`explanation`)
- **`explanations-custom.json`** — **Edit your own explanations here!** Keys in `overrides` never get overwritten when regenerating `catalog.json`.

## How to Customize Any Explanation
1. Open `explanations-custom.json` and add an entry inside `"overrides"` using either:
   - Exact circuit ID: `"cir_rc_lpf_1000hz": { "summary": "...", "working": "...", "steps": ["..."], "formula": "...", "example": "...", "applications": ["..."], "note": "..." }`
   - Entire circuit family/topology: `"topology:rc_lpf": { ... }`
2. **Or** use the in-browser **Edit Explanation** button on any offline circuit card to save custom text locally and click **Export JSON** to paste straight into `explanations-custom.json`.
3. Priority order when displaying a circuit:
   1. Browser local override (from Edit Explanation)
   2. `explanations-custom.json` (`id` match)
   3. `explanations-custom.json` (`topology:<name>` match)
   4. Per-circuit `explanation` in `catalog.json`
   5. Built-in `templates[topology]` in `catalog.json`

## Regenerating the Catalog
```bash
node scripts/generate-circuits-catalog.js
npm run verify
```
