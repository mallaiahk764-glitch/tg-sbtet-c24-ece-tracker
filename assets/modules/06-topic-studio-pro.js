/* ==========================================================================
   Topic Studio Pro Enhancements (06-topic-studio-pro.js)
   Layered cleanly on top of 05-topic-studio.js — 100% CSP-safe, offline-first,
   zero inline event handlers, zero SBTET branding:
     1. Fast precomputed title index + fuzzy typo-tolerant typeahead dropdown
     2. Shareable URL deep links (?q=...&level=...) + popstate + Copy Link
     3. Comparison mode (X vs Y) side-by-side table
     4. Adaptive explanation depth toggle (Simple / Standard / Deep)
     5. Interactive live parameter calculators (Ohm, RC, Divider, Rectifier,
        Op-Amp, Carnot, 4-Band Resistor Color Code)
     6. Interactive live 2D SVG waveform & diagram sliders (Rectifier, RC Step,
        AM Modulation, Mohr's Circle)
     7. Prerequisite & Concept Path (Before -> Current -> Next)
     8. Spaced-repetition "Due for Review" scheduler (1d -> 3d -> 7d -> 21d)
     9. Private Bookmarks + Recent Searches strip
    10. Clean Print / PDF Study Sheet trigger
    11. Opt-in Anonymous Telemetry toggle (OFF by default -> POST /api/feedback)
    12. Offline-first Topic of the Day badge + PWA Service Worker update toast
   ========================================================================== */
(function () {
  'use strict';
  const W = window;

  const PREFS_KEY = 'topic_studio_pro_v1';
  const MAX_BOOKMARKS = 60;
  const REVIEW_DAYS = [1, 3, 7, 21];
  const LEVELS = new Set(['simple', 'standard', 'deep']);
  const FORBIDDEN = { __proto__: 1, prototype: 1, constructor: 1 };

  function esc(s) {
    if (typeof W.__escapeHtml === 'function') return W.__escapeHtml(s);
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  function safeAttr(raw) {
    return esc(String(raw == null ? '' : raw).replace(/[\\'"`\r\n\0]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 180));
  }

  function cleanTitle(raw) {
    return String(raw || '').replace(/^\d+(?:\.\d+)*\.?\s*/, '').replace(/\s*\([^)]*(?:SBTET|C-24|SLO)[^)]*\)/gi, '').trim();
  }

  function isSafeKey(k) {
    return typeof k === 'string' && k.length > 0 && !FORBIDDEN[k];
  }

  function readPrefs() {
    try {
      const parsed = JSON.parse(W.localStorage.getItem(PREFS_KEY) || 'null');
      if (parsed && typeof parsed === 'object') {
        const reviews = Object.create(null);
        if (parsed.reviews && typeof parsed.reviews === 'object') {
          Object.keys(parsed.reviews).forEach(function (k) {
            if (isSafeKey(k)) reviews[k] = parsed.reviews[k];
          });
        }
        return {
          level: LEVELS.has(parsed.level) ? parsed.level : 'standard',
          optInTelemetry: !!parsed.optInTelemetry,
          bookmarks: Array.isArray(parsed.bookmarks) ? parsed.bookmarks.slice(0, MAX_BOOKMARKS) : [],
          reviews: reviews
        };
      }
    } catch (_) {}
    return { level: 'standard', optInTelemetry: false, bookmarks: [], reviews: Object.create(null) };
  }

  function writePrefs(p) {
    try {
      p.bookmarks = (p.bookmarks || []).slice(0, MAX_BOOKMARKS);
      W.localStorage.setItem(PREFS_KEY, JSON.stringify(p));
    } catch (_) {}
  }

  /* ---------------- 1. Precomputed Index & Fuzzy Typo-Tolerant Typeahead ---------------- */
  let INDEX = null;
  let INDEX_COURSE_COUNT = 0;
  let ACTIVE_SUGG_IDX = -1;

  function buildIndex() {
    const bdCheck = typeof W.__v13BookData === 'function' ? W.__v13BookData() : (W.BOOK_DATA || {});
    INDEX_COURSE_COUNT = Object.keys(bdCheck || {}).length;
    const items = [];
    const seen = new Set();
    const push = function (title, kind, badge) {
      const t = cleanTitle(title);
      if (!t || t.length < 3 || t.length > 90) return;
      const k = t.toLowerCase();
      if (seen.has(k)) return;
      seen.add(k);
      const tokens = k.replace(/['’]/g, '').split(/[^a-z0-9]+/).filter(Boolean);
      items.push({ t: t, k: k, tokens: tokens, joined: tokens.join(''), kind: kind, badge: badge || '' });
    };

    // High-priority curated concepts first
    [
      ['PN Junction Diode', 'Electronics'],
      ['Half-Wave Rectifier', 'Electronics'],
      ['Full-Wave Rectifier', 'Electronics'],
      ['Bridge Rectifier', 'Electronics'],
      ['Zener Diode Voltage Regulator', 'Electronics'],
      ['CMOS Fabrication', 'VLSI Design'],
      ['BJT CE Amplifier', 'Analog Circuits'],
      ['MOSFET Characteristics', 'Electronics'],
      ['Op-Amp Inverting Amplifier', 'Analog Circuits'],
      ['RC Low-Pass Filter', 'Circuits'],
      ['Transformer', 'Electrical'],
      ['Three-Phase Power', 'Electrical'],
      ['8051 Microcontroller', 'Microcontrollers'],
      ['Optical Fiber', 'Communications'],
      ['AM Modulation', 'Communications'],
      ['Mohr Circle', 'Mechanics'],
      ['Carnot Cycle', 'Thermodynamics'],
      ['Limit State Method', 'Civil'],
      ['K-Map', 'Digital Logic'],
      ['AVL Tree', 'Computer Science'],
      ['Cache Mapping', 'Computer Architecture'],
      ['Shannon Capacity', 'Networking'],
      ['Neural Network', 'AI & Data'],
      ['Attention Mechanism', 'AI & Data'],
      ['A* Search Algorithm', 'AI & Data'],
      ["Ohm's Law", 'Circuits'],
      ['Voltage Divider', 'Circuits'],
      ['Resistor Color Code', 'Circuits'],
      ['Simple Harmonic Motion', 'Physics'],
      ['Vector Cross Product', 'Mathematics'],
      ['Wien Bridge Oscillator', 'Analog Circuits'],
      ['Sallen-Key Active Filter', 'Analog Circuits'],
      ['Hartley Oscillator', 'Analog Circuits'],
      ['Colpitts Oscillator', 'Analog Circuits'],
      ['Buck Converter', 'Power Electronics'],
      ['Boost Converter', 'Power Electronics'],
      ['Current Mirror', 'Analog Circuits'],
      ['PID Controller', 'Control Systems'],
      ['IC 7805 Voltage Regulator', 'Power Electronics'],
      ['AM Modulator', 'Communications'],
      ['Single-Phase H-Bridge Inverter', 'Power Electronics'],
      ['Optocoupler Relay Driver', 'Embedded Hardware'],
      ['L293D H-Bridge Motor Driver', 'Embedded Hardware']
    ].forEach(function (pair) { push(pair[0], 'core', pair[1]); });

    const bd = typeof W.__v13BookData === 'function' ? W.__v13BookData() : (W.BOOK_DATA || {});
    Object.keys(bd || {}).forEach(function (cid) {
      const course = bd[cid];
      if (!course || typeof course !== 'object') return;
      Object.keys(course).forEach(function (uk) {
        const ch = course[uk];
        if (!ch || !Array.isArray(ch.sections)) return;
        ch.sections.forEach(function (sec) {
          if (!sec || !sec.title) return;
          const isStub = /See the prescribed chapter|Work through the solved example printed|Unit \d+\.\d+ in the syllabus maps directly/i.test(
            String(sec.body || '') + ' ' + String(sec.formula || '') + ' ' + String(sec.example || '')
          );
          if (!isStub) push(sec.title, 'topic', '');
        });
      });
    });

    const E = W.EDU_3D_ENGINE;
    if (E && Array.isArray(E.MODELS)) {
      E.MODELS.forEach(function (m) {
        if (m && m.name) push(m.name, '3d', '3D Model');
      });
    }

    INDEX = items;
    return INDEX;
  }

  function editDistance(a, b, maxDist) {
    if (a === b) return 0;
    const la = a.length, lb = b.length;
    if (Math.abs(la - lb) > maxDist) return maxDist + 1;
    let prev = new Array(lb + 1);
    for (let j = 0; j <= lb; j++) prev[j] = j;
    for (let i = 1; i <= la; i++) {
      const cur = [i];
      let rowMin = i;
      for (let j = 1; j <= lb; j++) {
        const cost = a.charCodeAt(i - 1) === b.charCodeAt(j - 1) ? 0 : 1;
        const val = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + cost);
        cur.push(val);
        if (val < rowMin) rowMin = val;
      }
      if (rowMin > maxDist) return maxDist + 1;
      prev = cur;
    }
    return prev[lb];
  }

  function getSuggestions(rawQuery, limit) {
    const q = String(rawQuery || '').toLowerCase().trim();
    if (q.length < 2) return [];
    const bdNow = typeof W.__v13BookData === 'function' ? W.__v13BookData() : (W.BOOK_DATA || {});
    const SUGGEST_STOP = new Set([
      'a','an','the','and','or','of','to','in','on','for','with','by','as','vs','is','are',
      'key','need','terms','type','types','basic','intro','introduction','overview','study',
      'unit','part','step','new','use','uses','low','high','max','min','compare',
      'characteristics','working','principle','circuit','diagram','ratings','mode','modes'
    ]);
    const nowCount = Object.keys(bdNow || {}).length;
    const idx = (!INDEX || nowCount !== INDEX_COURSE_COUNT) ? buildIndex() : INDEX;
    const qTokens = q.replace(/['’]/g, '').split(/[^a-z0-9]+/).filter(Boolean);
    const sigTokens = qTokens.filter(function (t) { return !SUGGEST_STOP.has(t); });
    const qJoined = qTokens.join('');
    const maxN = limit || 6;
    const scored = [];

    for (let i = 0; i < idx.length; i++) {
      const it = idx[i];
      let s = 0;
      if (it.k === q) s = 200;
      else if (it.k.startsWith(q)) s = 140;
      else if (it.k.includes(q)) s = 95;
      else if (qJoined.length >= 5 && it.joined === qJoined) s = 185;
      else if (qJoined.length >= 5 && it.joined.startsWith(qJoined)) s = 125;
      else if (qJoined.length >= 5 && it.joined.includes(qJoined)) s = 92;
      else if (qTokens.length) {
        let hit = 0;
        let sigHit = 0;
        let fuzzy = 0;
        for (let qt = 0; qt < qTokens.length; qt++) {
          const tok = qTokens[qt];
          const isSig = !SUGGEST_STOP.has(tok);
          const tokHit = tok.length <= 3
            ? it.tokens.some(function (wt) { return wt === tok || wt.startsWith(tok); })
            : it.k.includes(tok);
          if (tokHit) { hit++; if (isSig) sigHit++; }
          else if (tok.length >= 2) {
            const maxD = tok.length >= 7 ? 2 : 1;
            if (it.tokens.some(function (wt) { return wt.length >= 2 && editDistance(tok, wt, maxD) <= maxD; })) {
              fuzzy++;
              if (isSig) sigHit += 0.7;
            }
          }
        }
        if (hit === qTokens.length) s = 85;
        else if (hit + fuzzy === qTokens.length && fuzzy > 0) s = 58 - fuzzy * 8;
        else if (hit > 0 && (!sigTokens.length || sigHit >= 0.7)) s = 26 * sigHit;
      }
      if (s > 0) {
        if (it.kind === 'core') s += 14;
        if (it.kind === '3d') s += 8;
        scored.push({ t: it.t, badge: it.badge, s: s });
      }
    }
    scored.sort(function (a, b) { return b.s - a.s; });
    return scored.slice(0, maxN);
  }

  function ensureSuggestBox() {
    let box = document.getElementById('tsSuggestBox');
    if (box) return box;
    const bar = document.querySelector('#tsHomeWidget .ts-search-bar-lg');
    if (!bar) return null;
    box = document.createElement('div');
    box.id = 'tsSuggestBox';
    box.className = 'ts-suggest-box';
    box.setAttribute('role', 'listbox');
    box.setAttribute('aria-label', 'Topic suggestions');
    bar.appendChild(box);
    return box;
  }

  function hideSuggestions() {
    ACTIVE_SUGG_IDX = -1;
    const box = document.getElementById('tsSuggestBox');
    if (box) { box.classList.remove('open'); box.innerHTML = ''; }
  }

  W.tsProOnInput = function (val) {
    const q = String(val || '').trim();
    if (q.length < 2 || /\b(?:vs\.?|versus|compare)\b/i.test(q)) {
      hideSuggestions();
      return;
    }
    const list = getSuggestions(q, 6);
    const box = ensureSuggestBox();
    if (!box) return;
    if (!list.length) { hideSuggestions(); return; }
    ACTIVE_SUGG_IDX = -1;
    box.innerHTML = list.map(function (it, i) {
      return '<button type="button" role="option" class="ts-sugg-item" data-sugg-idx="' + i + '" data-on-click="tsProPickSuggest(\'' + safeAttr(it.t) + '\')">' +
        '<span class="ts-sugg-title">' + esc(it.t) + '</span>' +
        (it.badge ? '<span class="ts-sugg-badge">' + esc(it.badge) + '</span>' : '') +
      '</button>';
    }).join('');
    box.classList.add('open');
  };

  W.tsProPickSuggest = function (topic) {
    hideSuggestions();
    if (typeof W.topicStudioSearch === 'function') W.topicStudioSearch(topic, 'tsInlineResults');
  };

  W.tsProHideSuggest = hideSuggestions;

  /* ---------------- 2. Shareable Deep Links (?q=&level=) + Copy Link ---------------- */
  function syncUrl(q, level, mode) {
    if (!W.history || !W.location) return;
    try {
      const url = new URL(W.location.href);
      const prevQ = url.searchParams.get('q') || '';
      const nextQ = q ? String(q).slice(0, 200) : '';
      if (nextQ) url.searchParams.set('q', nextQ);
      else url.searchParams.delete('q');
      if (level && level !== 'standard') url.searchParams.set('level', level);
      else url.searchParams.delete('level');
      const nextHref = url.pathname + (url.search || '') + (url.hash || '');
      const shouldPush = mode === 'push' && nextQ !== prevQ && typeof W.history.pushState === 'function';
      if (shouldPush) W.history.pushState({ q: nextQ, level: level || 'standard' }, '', nextHref);
      else if (typeof W.history.replaceState === 'function') W.history.replaceState({ q: nextQ, level: level || 'standard' }, '', nextHref);
    } catch (_) {}
  }

  W.tsProCopyLink = function (query) {
    const q = String(query || '').trim();
    const prefs = readPrefs();
    let link = '';
    try {
      const u = new URL(W.location.href);
      if (q) u.searchParams.set('q', q);
      if (prefs.level && prefs.level !== 'standard') u.searchParams.set('level', prefs.level);
      else u.searchParams.delete('level');
      link = u.toString();
    } catch (_) {
      link = '?q=' + encodeURIComponent(q);
    }
    try {
      if (W.navigator && W.navigator.clipboard && typeof W.navigator.clipboard.writeText === 'function') {
        W.navigator.clipboard.writeText(link).catch(function () {});
      }
    } catch (_) {}
    if (typeof W.showToast === 'function') W.showToast('Shareable link copied');
    return link;
  };

  /* ---------------- 3. Comparison Mode (X vs Y) ---------------- */
  function parseComparison(q) {
    const m = /^(.{2,60}?)\s+(?:vs\.?|versus|compared\s+to|compare\s+with|and)\s+(.{2,60})$/i.exec(String(q || '').trim());
    if (!m) return null;
    if (/\band\b/i.test(q) && !/compare|difference/i.test(q)) return null;
    const left = m[1].replace(/^(?:compare|difference\s+between)\s+/i, '').trim();
    const right = m[2].replace(/\?+$/, '').trim();
    if (!left || !right || left.toLowerCase() === right.toLowerCase()) return null;
    return { left: left, right: right };
  }

  function renderCompareHtml(query, pair, targetId) {
    if (typeof W.__topicStudioSearchAll !== 'function') return '';
    const rA = W.__topicStudioSearchAll(pair.left);
    const rB = W.__topicStudioSearchAll(pair.right);
    const a = (rA && rA.topics && rA.topics[0]) || null;
    const b = (rB && rB.topics && rB.topics[0]) || null;
    if (!a && !b) return '';

    const cleanProse = function (s) {
      const raw = String(s == null ? '' : s).replace(/\s+/g, ' ').trim();
      return typeof W.__tsSanitizeProse === 'function'
        ? W.__tsSanitizeProse(raw)
        : raw.replace(/\b(?:TG\s*SBTET|SBTET|C-?24|diploma|polytechnic)\b/gi, 'engineering');
    };
    const cleanSnippet = function (t) {
      if (!t || !t.sec) return 'No exact local entry found — click below to search with Live AI.';
      const txt = cleanProse(t.sec.why || t.sec.body || '');
      return txt.slice(0, 220) + (txt.length > 220 ? '…' : '');
    };
    const row = function (label, va, vb) {
      return '<tr><th>' + esc(label) + '</th><td>' + va + '</td><td>' + vb + '</td></tr>';
    };

    return '<section class="ts-step ts-compare-card">' +
      '<div class="ts-step-hd"><span class="ts-step-num">⇄</span><h3>Side-by-Side Comparison: ' + esc(pair.left) + ' vs ' + esc(pair.right) + '</h3></div>' +
      '<div class="ts-table-wrap"><table class="ts-table ts-compare-table">' +
        '<thead><tr><th>Aspect</th><th>' + esc(a ? cleanTitle(cleanProse(a.sec.title)) : pair.left) + '</th><th>' + esc(b ? cleanTitle(cleanProse(b.sec.title)) : pair.right) + '</th></tr></thead>' +
        '<tbody>' +
          row('Overview', esc(cleanSnippet(a)), esc(cleanSnippet(b))) +
          row('Key Formula', a && a.sec.formula ? '<code>' + esc(cleanProse(a.sec.formula)) + '</code>' : '—', b && b.sec.formula ? '<code>' + esc(cleanProse(b.sec.formula)) + '</code>' : '—') +
          row('Diagrams', (a && (a.sec.svgRaw || a.sec.svg)) ? '✓ 2D Diagram' : 'Text / Concept', (b && (b.sec.svgRaw || b.sec.svg)) ? '✓ 2D Diagram' : 'Text / Concept') +
          row('3D Model', (rA && rA.models && rA.models.length) ? '✓ ' + esc(rA.models[0].model.name) : '—', (rB && rB.models && rB.models.length) ? '✓ ' + esc(rB.models[0].model.name) : '—') +
          row('Quick Tip', esc((a && (a.sec.mistake || a.sec.tip)) ? cleanProse(a.sec.mistake || a.sec.tip) : '—'), esc((b && (b.sec.mistake || b.sec.tip)) ? cleanProse(b.sec.mistake || b.sec.tip) : '—')) +
        '</tbody>' +
      '</table></div>' +
      '<div class="ts-compare-actions">' +
        '<button type="button" class="btn btn-sm btn-soft" data-on-click="topicStudioSearch(\'' + safeAttr(pair.left) + '\',\'' + safeAttr(targetId) + '\')">Open ' + esc(pair.left) + ' →</button>' +
        '<button type="button" class="btn btn-sm btn-soft" data-on-click="topicStudioSearch(\'' + safeAttr(pair.right) + '\',\'' + safeAttr(targetId) + '\')">Open ' + esc(pair.right) + ' →</button>' +
      '</div>' +
    '</section>';
  }

  /* ---------------- 4. Interactive Formula Calculators (Pure DOM, Zero Eval) ---------------- */
  const RESISTOR_COLORS = [
    { name: 'Black', hex: '#111827', d: 0, m: 1 },
    { name: 'Brown', hex: '#78350f', d: 1, m: 10 },
    { name: 'Red', hex: '#dc2626', d: 2, m: 100 },
    { name: 'Orange', hex: '#ea580c', d: 3, m: 1000 },
    { name: 'Yellow', hex: '#eab308', d: 4, m: 10000 },
    { name: 'Green', hex: '#16a34a', d: 5, m: 100000 },
    { name: 'Blue', hex: '#2563eb', d: 6, m: 1000000 },
    { name: 'Violet', hex: '#7c3aed', d: 7, m: 10000000 }
  ];

  function detectCalculator(q) {
    const s = String(q || '').toLowerCase();
    if (/\b(?:sigma[- ]?delta|delta[- ]?sigma|three[- ]?phase|3[- ]?phase|star[- ]?delta|wye[- ]?delta|pll|pid|uart|spi|i2c|radar|antenna|waveguide|optical\s+fib\w*|fiber\s+optic\w*|modulat\w*|precision\s+rectif\w*)\b/.test(s)) return '';
    if (/\b(?:scr|silicon controlled rectifier|thyristor|triac|diac|ujt|gto|lascr)\b/.test(s) && !/\b(?:half[- ]?wave rectifier|full[- ]?wave rectifier|bridge rectifier)\b/.test(s)) return '';
    if (/\b(?:half[- ]?wave|full[- ]?wave|bridge)\s+rectif\w*|\brectifier\b/.test(s)) return 'rectifier';
    if (/\b(?:sallen[- ]?key|butterworth|chebyshev|active\s+filter|2nd[- ]?order|second[- ]?order|band[- ]?pass|band[- ]?stop|notch)\b/.test(s)) return '';
    if (/\b(?:rc\s+(?:low|high)[- ]?pass|rc\s+filter|rc\s+time\s+constant|rc\s+transient|time\s+constant|cutoff\s+frequency|low[- ]?pass\s+filter|high[- ]?pass\s+filter)\b/.test(s)) return 'rc';
    if (/\b(?:schmitt|comparator|log(?:arithmic)?\s*amp\w*|antilog(?:arithmic)?\s*amp\w*|differential\s*amp\w*|difference\s*amp\w*|instrumentation\s*amp\w*|subtractor|summing|adder|integrator|differentiator|voltage\s+follower|buffer|peak\s+detector|sample\s+and\s+hold|w[ie]{2}n|phase[- ]?shift|oscillat\w*)\b/.test(s)) return '';
    if (/\b(?:inverting\s+amp\w*|non[- ]?inverting\s+amp\w*|ic\s*741|lm741)\b/.test(s) || (/\bop[- ]?amp\b/.test(s) && !/\b(?:filter|oscillat\w*|multivibrat\w*)\b/.test(s))) {
      // Bare "Op-Amp" or "Op-Amp Inverting/Non-Inverting/IC 741" only
      if (/\b(?:inverting|non[- ]?inverting|ic\s*741|lm741)\b/.test(s) || /^\s*op[- ]?amp\s*(?:gain|amplifier)?\s*$/.test(s)) return 'opamp';
      return '';
    }
    if (/\bcarnot|heat engine\b/.test(s)) return 'carnot';
    if (/\bvoltage divider|potential divider\b/.test(s)) return 'divider';
    if (/\b(?:color code|colour code|4[- ]?band|resistor colou?r)\b/.test(s)) return 'resistor';
    if (/\b(?:ohm'?s?\s*law|power\s+dissipat|series\s+resistor|parallel\s+resistor)\b/.test(s)) return 'ohm';
    return '';
  }

  function buildCalculatorHtml(kind) {
    if (!kind) return '';
    if (kind === 'rectifier') {
      return '<div class="ts-calc" id="tsCalcHost">' +
        '<div class="ts-subhd">🎛 Interactive Rectifier Calculator</div>' +
        '<div class="ts-calc-grid">' +
          '<label>Peak Voltage V<sub>m</sub> (V)<input id="tscVm" type="range" min="2" max="50" step="1" value="12" data-on-input="tsCalcUpdate(\'rectifier\')"></label>' +
          '<label>Load R<sub>L</sub> (Ω)<input id="tscRl" type="range" min="50" max="2000" step="50" value="500" data-on-input="tsCalcUpdate(\'rectifier\')"></label>' +
          '<label>Type<select id="tscRectType" data-on-change="tsCalcUpdate(\'rectifier\')"><option value="half">Half-Wave</option><option value="full">Full-Wave / Bridge</option></select></label>' +
        '</div>' +
        '<div id="tsCalcOut" class="ts-calc-out" role="status" aria-live="polite"></div>' +
      '</div>';
    }
    if (kind === 'rc') {
      return '<div class="ts-calc" id="tsCalcHost">' +
        '<div class="ts-subhd">🎛 Interactive RC Time Constant &amp; Cutoff Calculator</div>' +
        '<div class="ts-calc-grid">' +
          '<label>Resistance R (kΩ)<input id="tscR" type="range" min="1" max="100" step="1" value="10" data-on-input="tsCalcUpdate(\'rc\')"></label>' +
          '<label>Capacitance C (μF)<input id="tscC" type="range" min="1" max="100" step="1" value="10" data-on-input="tsCalcUpdate(\'rc\')"></label>' +
        '</div>' +
        '<div id="tsCalcOut" class="ts-calc-out" role="status" aria-live="polite"></div>' +
      '</div>';
    }
    if (kind === 'opamp') {
      return '<div class="ts-calc" id="tsCalcHost">' +
        '<div class="ts-subhd">🎛 Interactive Op-Amp Gain Calculator</div>' +
        '<div class="ts-calc-grid">' +
          '<label>R<sub>f</sub> (kΩ)<input id="tscRf" type="range" min="1" max="100" step="1" value="47" data-on-input="tsCalcUpdate(\'opamp\')"></label>' +
          '<label>R<sub>in</sub> (kΩ)<input id="tscRin" type="range" min="1" max="50" step="1" value="10" data-on-input="tsCalcUpdate(\'opamp\')"></label>' +
          '<label>V<sub>in</sub> (V)<input id="tscVin" type="range" min="0.1" max="5" step="0.1" value="1" data-on-input="tsCalcUpdate(\'opamp\')"></label>' +
        '</div>' +
        '<div id="tsCalcOut" class="ts-calc-out" role="status" aria-live="polite"></div>' +
      '</div>';
    }
    if (kind === 'carnot') {
      return '<div class="ts-calc" id="tsCalcHost">' +
        '<div class="ts-subhd">🎛 Interactive Carnot Efficiency Calculator</div>' +
        '<div class="ts-calc-grid">' +
          '<label>Hot Source T<sub>H</sub> (K)<input id="tscTh" type="range" min="350" max="1500" step="10" value="800" data-on-input="tsCalcUpdate(\'carnot\')"></label>' +
          '<label>Cold Sink T<sub>C</sub> (K)<input id="tscTc" type="range" min="200" max="700" step="10" value="300" data-on-input="tsCalcUpdate(\'carnot\')"></label>' +
        '</div>' +
        '<div id="tsCalcOut" class="ts-calc-out" role="status" aria-live="polite"></div>' +
      '</div>';
    }
    if (kind === 'divider') {
      return '<div class="ts-calc" id="tsCalcHost">' +
        '<div class="ts-subhd">🎛 Interactive Voltage Divider Calculator</div>' +
        '<div class="ts-calc-grid">' +
          '<label>V<sub>in</sub> (V)<input id="tscDvin" type="range" min="1" max="24" step="0.5" value="12" data-on-input="tsCalcUpdate(\'divider\')"></label>' +
          '<label>R<sub>1</sub> (kΩ)<input id="tscDr1" type="range" min="1" max="100" step="1" value="10" data-on-input="tsCalcUpdate(\'divider\')"></label>' +
          '<label>R<sub>2</sub> (kΩ)<input id="tscDr2" type="range" min="1" max="100" step="1" value="10" data-on-input="tsCalcUpdate(\'divider\')"></label>' +
        '</div>' +
        '<div id="tsCalcOut" class="ts-calc-out" role="status" aria-live="polite"></div>' +
      '</div>';
    }
    if (kind === 'resistor') {
      const opts = RESISTOR_COLORS.map(function (c, i) { return '<option value="' + i + '">' + c.name + '</option>'; }).join('');
      return '<div class="ts-calc" id="tsCalcHost">' +
        '<div class="ts-subhd">🎛 Interactive 4-Band Resistor Color Code Calculator</div>' +
        '<div class="ts-calc-grid">' +
          '<label>Band 1<select id="tscB1" data-on-change="tsCalcUpdate(\'resistor\')">' + opts.replace('value="1"', 'value="1" selected') + '</select></label>' +
          '<label>Band 2<select id="tscB2" data-on-change="tsCalcUpdate(\'resistor\')">' + opts + '</select></label>' +
          '<label>Multiplier<select id="tscBm" data-on-change="tsCalcUpdate(\'resistor\')">' + opts.replace('value="2"', 'value="2" selected') + '</select></label>' +
        '</div>' +
        '<div id="tsCalcOut" class="ts-calc-out" role="status" aria-live="polite"></div>' +
      '</div>';
    }
    return '<div class="ts-calc" id="tsCalcHost">' +
      '<div class="ts-subhd">🎛 Interactive Ohm’s Law &amp; Power Calculator</div>' +
      '<div class="ts-calc-grid">' +
        '<label>Voltage V (V)<input id="tscV" type="range" min="1" max="48" step="1" value="12" data-on-input="tsCalcUpdate(\'ohm\')"></label>' +
        '<label>Resistance R (Ω)<input id="tscOhmR" type="range" min="10" max="2000" step="10" value="100" data-on-input="tsCalcUpdate(\'ohm\')"></label>' +
      '</div>' +
      '<div id="tsCalcOut" class="ts-calc-out" role="status" aria-live="polite"></div>' +
    '</div>';
  }

  function num(id, def) {
    const el = document.getElementById(id);
    const v = el ? parseFloat(el.value) : NaN;
    return Number.isFinite(v) ? v : def;
  }

  W.tsCalcUpdate = function (kind) {
    const out = document.getElementById('tsCalcOut');
    if (!out) return;
    if (kind === 'rectifier') {
      const vm = Math.max(0.1, num('tscVm', 12));
      const rl = Math.max(1, num('tscRl', 500));
      const typeEl = document.getElementById('tscRectType');
      const full = typeEl && typeEl.value === 'full';
      const vdc = full ? (2 * vm / Math.PI) : (vm / Math.PI);
      const vrms = full ? (vm / Math.SQRT2) : (vm / 2);
      const eta = full ? 81.2 : 40.6;
      const rf = full ? 0.482 : 1.21;
      out.innerHTML = '<span>V<sub>m</sub> = <b>' + vm.toFixed(1) + ' V</b></span>' +
        '<span>V<sub>dc</sub> = <b>' + vdc.toFixed(2) + ' V</b></span>' +
        '<span>I<sub>dc</sub> = <b>' + ((vdc / rl) * 1000).toFixed(1) + ' mA</b></span>' +
        '<span>V<sub>rms</sub> = <b>' + vrms.toFixed(2) + ' V</b></span>' +
        '<span>Efficiency η = <b>' + eta + '%</b></span>' +
        '<span>Ripple = <b>' + rf + '</b></span>';
      return;
    }
    if (kind === 'rc') {
      const rK = Math.max(0.1, num('tscR', 10));
      const cU = Math.max(0.1, num('tscC', 10));
      const tauMs = rK * cU; // kOhm * uF = ms
      const fc = 1000 / (2 * Math.PI * tauMs);
      out.innerHTML = '<span>R = <b>' + rK + ' kΩ</b></span>' +
        '<span>C = <b>' + cU + ' μF</b></span>' +
        '<span>τ = RC = <b>' + tauMs.toFixed(1) + ' ms</b></span>' +
        '<span>5τ (99.3%) = <b>' + (tauMs * 5).toFixed(1) + ' ms</b></span>' +
        '<span>f<sub>c</sub> = <b>' + fc.toFixed(2) + ' Hz</b></span>';
      return;
    }
    if (kind === 'opamp') {
      const rf = Math.max(0, num('tscRf', 47)), rin = Math.max(0.1, num('tscRin', 10)), vin = num('tscVin', 1);
      const invG = -(rf / rin), nonG = 1 + rf / rin;
      out.innerHTML = '<span>Inverting A<sub>v</sub> = <b>' + invG.toFixed(2) + '</b> (V<sub>o</sub> = ' + (invG * vin).toFixed(2) + ' V)</span>' +
        '<span>Non-Inverting A<sub>v</sub> = <b>' + nonG.toFixed(2) + '</b> (V<sub>o</sub> = ' + (nonG * vin).toFixed(2) + ' V)</span>';
      return;
    }
    if (kind === 'carnot') {
      const th = Math.max(210, num('tscTh', 800)), tc = Math.max(1, Math.min(num('tscTc', 300), th - 10));
      const eta = (1 - tc / th) * 100;
      const cop = tc / Math.max(1, th - tc);
      out.innerHTML = '<span>T<sub>H</sub> = <b>' + th + ' K</b></span>' +
        '<span>T<sub>C</sub> = <b>' + tc + ' K</b></span>' +
        '<span>η<sub>max</sub> = <b>' + eta.toFixed(1) + '%</b></span>' +
        '<span>COP (refrigerator) = <b>' + cop.toFixed(2) + '</b></span>';
      return;
    }
    if (kind === 'divider') {
      const vin = Math.max(0, num('tscDvin', 12)), r1 = Math.max(0.1, num('tscDr1', 10)), r2 = Math.max(0.1, num('tscDr2', 10));
      const vo = vin * (r2 / (r1 + r2));
      out.innerHTML = '<span>V<sub>in</sub> = <b>' + vin.toFixed(1) + ' V</b></span>' +
        '<span>V<sub>out</sub> = <b>' + vo.toFixed(2) + ' V</b></span>' +
        '<span>I = <b>' + (vin / (r1 + r2)).toFixed(2) + ' mA</b></span>';
      return;
    }
    if (kind === 'resistor') {
      const b1 = RESISTOR_COLORS[Math.max(0, Math.min(7, Math.floor(num('tscB1', 1))))];
      const b2 = RESISTOR_COLORS[Math.max(0, Math.min(7, Math.floor(num('tscB2', 0))))];
      const bm = RESISTOR_COLORS[Math.max(0, Math.min(7, Math.floor(num('tscBm', 2))))];
      const ohms = (b1.d * 10 + b2.d) * bm.m;
      const fmt = ohms >= 1e6 ? (ohms / 1e6).toFixed(2) + ' MΩ' : ohms >= 1e3 ? (ohms / 1e3).toFixed(2) + ' kΩ' : ohms + ' Ω';
      out.innerHTML = '<span class="ts-r-bands"><i style="background:' + b1.hex + '"></i><i style="background:' + b2.hex + '"></i><i style="background:' + bm.hex + '"></i><i style="background:#ca8a04"></i></span>' +
        '<span>Value = <b>' + fmt + ' ±5%</b></span>';
      return;
    }
    const v = Math.max(0, num('tscV', 12)), r = Math.max(1, num('tscOhmR', 100));
    const iMa = (v / r) * 1000;
    const pW = (v * v) / r;
    out.innerHTML = '<span>V = <b>' + v + ' V</b></span>' +
      '<span>R = <b>' + r + ' Ω</b></span>' +
      '<span>I = V/R = <b>' + iMa.toFixed(1) + ' mA</b></span>' +
      '<span>P = V²/R = <b>' + pW.toFixed(2) + ' W</b></span>';
  };

  /* ---------------- 5. Interactive 2D Live SVG Waveforms & Mohr's Circle ---------------- */
  function detectLiveWave(q) {
    const s = String(q || '').toLowerCase();
    if (/\b(?:fm\s+modulat\w*|frequency\s+modulat\w*|pm\s+modulat\w*|phase\s+modulat\w*|ask|fsk|bpsk|qpsk|qam|pcm|pwm|sigma[- ]?delta|delta[- ]?sigma|precision\s+rectif\w*)\b/.test(s)) return '';
    if (/\b(?:scr|silicon controlled rectifier|thyristor|triac|diac|ujt|gto|lascr)\b/.test(s) && !/\b(?:half[- ]?wave rectifier|full[- ]?wave rectifier|bridge rectifier)\b/.test(s)) return '';
    if (/\b(?:half[- ]?wave|full[- ]?wave|bridge)\s+rectif\w*|\brectifier\b/.test(s)) return 'rectifier';
    if (/\b(?:sallen[- ]?key|butterworth|chebyshev|active\s+filter|2nd[- ]?order|second[- ]?order|band[- ]?pass|band[- ]?stop|notch)\b/.test(s)) return '';
    if (/\b(?:rc\s+(?:low|high)[- ]?pass|rc\s+filter|rc\s+time\s+constant|rc\s+transient|time\s+constant|rc\s+step|rc\s+charg\w*)\b/.test(s)) return 'rc';
    if (/\b(?:am\s+modulat\w*|amplitude\s+modulat\w*|am\s+envelope|am\s+wave\w*|am\s+detector|dsb[- ]?sc|ssb)\b/.test(s)) return 'am';
    if (/\bmohr\b/.test(s)) return 'mohr';
    return '';
  }

  function buildLiveWaveHtml(kind) {
    if (!kind) return '';
    if (kind === 'rectifier') {
      return '<div class="ts-wave-lab">' +
        '<div class="ts-subhd">📈 Live Rectifier Waveform Lab</div>' +
        '<div class="ts-calc-grid">' +
          '<label>Mode<select id="tswMode" data-on-change="tsWaveUpdate(\'rectifier\')"><option value="half">Half-Wave</option><option value="full">Full-Wave</option></select></label>' +
          '<label>Filter Capacitor<input id="tswFilt" type="range" min="0" max="100" step="5" value="0" data-on-input="tsWaveUpdate(\'rectifier\')"></label>' +
        '</div>' +
        '<div id="tsWaveSvgHost" class="ts-wave-svg"></div>' +
      '</div>';
    }
    if (kind === 'rc') {
      return '<div class="ts-wave-lab">' +
        '<div class="ts-subhd">📈 Live RC Step-Response Lab</div>' +
        '<div class="ts-calc-grid">' +
          '<label>Time Constant Scale<input id="tswTau" type="range" min="1" max="5" step="0.5" value="2" data-on-input="tsWaveUpdate(\'rc\')"></label>' +
        '</div>' +
        '<div id="tsWaveSvgHost" class="ts-wave-svg"></div>' +
      '</div>';
    }
    if (kind === 'am') {
      return '<div class="ts-wave-lab">' +
        '<div class="ts-subhd">📈 Live AM Modulation Envelope Lab</div>' +
        '<div class="ts-calc-grid">' +
          '<label>Modulation Index m<input id="tswM" type="range" min="0" max="1.4" step="0.1" value="0.7" data-on-input="tsWaveUpdate(\'am\')"></label>' +
        '</div>' +
        '<div id="tsWaveSvgHost" class="ts-wave-svg"></div>' +
      '</div>';
    }
    return '<div class="ts-wave-lab">' +
      '<div class="ts-subhd">📐 Live Mohr’s Circle Explorer</div>' +
      '<div class="ts-calc-grid">' +
        '<label>σ<sub>x</sub> (MPa)<input id="tswSx" type="range" min="-60" max="120" step="5" value="80" data-on-input="tsWaveUpdate(\'mohr\')"></label>' +
        '<label>σ<sub>y</sub> (MPa)<input id="tswSy" type="range" min="-60" max="100" step="5" value="20" data-on-input="tsWaveUpdate(\'mohr\')"></label>' +
        '<label>τ<sub>xy</sub> (MPa)<input id="tswTx" type="range" min="0" max="80" step="5" value="40" data-on-input="tsWaveUpdate(\'mohr\')"></label>' +
      '</div>' +
      '<div id="tsWaveSvgHost" class="ts-wave-svg"></div>' +
    '</div>';
  }

  W.tsWaveUpdate = function (kind) {
    const host = document.getElementById('tsWaveSvgHost');
    if (!host) return;
    const Wd = 520, Ht = 150, mid = 78;

    if (kind === 'rectifier') {
      const modeEl = document.getElementById('tswMode');
      const full = modeEl && modeEl.value === 'full';
      const filt = Math.max(0, Math.min(1, num('tswFilt', 0) / 100));
      let inPts = '', outPts = '';
      let cap = 0;
      for (let x = 0; x <= Wd; x += 4) {
        const theta = (x / Wd) * Math.PI * 6;
        const s = Math.sin(theta);
        const yIn = mid - s * 52;
        const rect = full ? Math.abs(s) : Math.max(0, s);
        if (filt > 0) {
          cap = Math.max(rect, cap * (1 - (1 - filt * 0.92) * 0.14));
        } else {
          cap = rect;
        }
        const yOut = mid - cap * 52;
        inPts += (x ? 'L' : 'M') + x + ' ' + yIn.toFixed(1) + ' ';
        outPts += (x ? 'L' : 'M') + x + ' ' + yOut.toFixed(1) + ' ';
      }
      host.innerHTML = '<svg viewBox="0 0 ' + Wd + ' ' + Ht + '" role="img" aria-label="Live rectifier waveform">' +
        '<line x1="0" y1="' + mid + '" x2="' + Wd + '" y2="' + mid + '" stroke="#94a3b8" stroke-dasharray="4 4"/>' +
        '<path d="' + inPts + '" fill="none" stroke="#94a3b8" stroke-width="1.5" stroke-dasharray="4 3"/>' +
        '<path d="' + outPts + '" fill="none" stroke="#2563eb" stroke-width="2.6"/>' +
        '<text x="10" y="16" font-size="11" fill="currentColor">Dashed: AC Input · Blue: ' + (full ? 'Full-Wave' : 'Half-Wave') + (filt > 0 ? ' + Capacitor Filter' : ' Output') + '</text>' +
      '</svg>';
      return;
    }

    if (kind === 'rc') {
      const tau = Math.max(0.2, num('tswTau', 2));
      let pts = '';
      for (let x = 0; x <= Wd; x += 6) {
        const t = (x / Wd) * 10;
        const v = 1 - Math.exp(-t / tau);
        const y = 132 - v * 106;
        pts += (x ? 'L' : 'M') + x + ' ' + y.toFixed(1) + ' ';
      }
      const tx = Math.min(Wd - 20, (tau / 10) * Wd);
      const ty = 132 - 0.632 * 106;
      host.innerHTML = '<svg viewBox="0 0 ' + Wd + ' ' + Ht + '" role="img" aria-label="RC charging waveform">' +
        '<line x1="0" y1="132" x2="' + Wd + '" y2="132" stroke="#94a3b8"/>' +
        '<line x1="0" y1="26" x2="' + Wd + '" y2="26" stroke="#cbd5e1" stroke-dasharray="4 4"/>' +
        '<line x1="' + tx.toFixed(1) + '" y1="132" x2="' + tx.toFixed(1) + '" y2="' + ty.toFixed(1) + '" stroke="#f59e0b" stroke-dasharray="3 3"/>' +
        '<circle cx="' + tx.toFixed(1) + '" cy="' + ty.toFixed(1) + '" r="4.5" fill="#f59e0b"/>' +
        '<path d="' + pts + '" fill="none" stroke="#2563eb" stroke-width="2.6"/>' +
        '<text x="10" y="16" font-size="11" fill="currentColor">V_c(t) = V_s (1 − e^(−t/τ)) · Dot marks 1τ (63.2%)</text>' +
      '</svg>';
      return;
    }

    if (kind === 'am') {
      const m = Math.max(0, Math.min(2, num('tswM', 0.7)));
      let wave = '', envTop = '';
      for (let x = 0; x <= Wd; x += 2) {
        const u = x / Wd;
        const env = 1 + m * Math.cos(u * Math.PI * 4);
        const carrier = Math.sin(u * Math.PI * 64);
        const y = mid - env * carrier * 24;
        const ye = mid - env * 24;
        wave += (x ? 'L' : 'M') + x + ' ' + y.toFixed(1) + ' ';
        envTop += (x ? 'L' : 'M') + x + ' ' + ye.toFixed(1) + ' ';
      }
      const warn = m > 1 ? ' (Over-modulated!)' : m === 1 ? ' (Critical 100%)' : '';
      host.innerHTML = '<svg viewBox="0 0 ' + Wd + ' ' + Ht + '" role="img" aria-label="AM modulation waveform">' +
        '<line x1="0" y1="' + mid + '" x2="' + Wd + '" y2="' + mid + '" stroke="#cbd5e1"/>' +
        '<path d="' + wave + '" fill="none" stroke="#2563eb" stroke-width="1.4"/>' +
        '<path d="' + envTop + '" fill="none" stroke="#ef4444" stroke-width="1.8" stroke-dasharray="4 3"/>' +
        '<text x="10" y="16" font-size="11" fill="currentColor">m = ' + m.toFixed(1) + esc(warn) + ' · Red: Envelope</text>' +
      '</svg>';
      return;
    }

    const sx = num('tswSx', 80), sy = num('tswSy', 20), tx = num('tswTx', 40);
    const avg = (sx + sy) / 2;
    const rad = Math.sqrt(Math.pow((sx - sy) / 2, 2) + tx * tx);
    const s1 = avg + rad, s2 = avg - rad;
    const rr = Math.min(58, Math.max(8, rad * 0.72));
    const cx = Math.max(rr + 18, Math.min(Wd - rr - 18, 260 + avg * 0.9)), cy = 78;
    host.innerHTML = '<svg viewBox="0 0 ' + Wd + ' ' + Ht + '" role="img" aria-label="Live Mohr circle">' +
      '<line x1="20" y1="' + cy + '" x2="500" y2="' + cy + '" stroke="#94a3b8"/>' +
      '<line x1="260" y1="12" x2="260" y2="142" stroke="#cbd5e1" stroke-dasharray="3 3"/>' +
      '<circle cx="' + cx.toFixed(1) + '" cy="' + cy + '" r="' + rr.toFixed(1) + '" fill="rgba(37,99,235,0.08)" stroke="#2563eb" stroke-width="2.4"/>' +
      '<circle cx="' + cx.toFixed(1) + '" cy="' + cy + '" r="3.5" fill="#f59e0b"/>' +
      '<text x="12" y="18" font-size="11" fill="currentColor">σ₁ = ' + s1.toFixed(1) + ' MPa · σ₂ = ' + s2.toFixed(1) + ' MPa · τ_max = ' + rad.toFixed(1) + ' MPa</text>' +
    '</svg>';
  };

  /* ---------------- 6. Prerequisite & Concept Path ---------------- */
  const PATH_CHAINS = [
    ['PN Junction Diode', 'Half-Wave Rectifier', 'Full-Wave Rectifier', 'Bridge Rectifier', 'Zener Diode Voltage Regulator'],
    ['PN Junction Diode', 'BJT CE Amplifier', 'Op-Amp Inverting Amplifier', 'RC Low-Pass Filter'],
    ['MOSFET Characteristics', 'CMOS Fabrication', 'K-Map', '8051 Microcontroller'],
    ["Ohm's Law", 'Voltage Divider', 'Resistor Color Code', 'Transformer'],
    ['Vector Cross Product', 'Mohr Circle', 'Limit State Method'],
    ['AVL Tree', 'Cache Mapping', 'Shannon Capacity'],
    ['A* Search Algorithm', 'Neural Network', 'Attention Mechanism']
  ];

  function buildConceptPathHtml(title, targetId) {
    const low = String(title || '').toLowerCase();
    for (let i = 0; i < PATH_CHAINS.length; i++) {
      const chain = PATH_CHAINS[i];
      const idx = chain.findIndex(function (node) {
        return low.includes(node.toLowerCase().split(' ')[0]) && low.includes(node.toLowerCase().split(' ').slice(-1)[0]);
      });
      if (idx >= 0) {
        const start = Math.max(0, idx - 1);
        const nodes = chain.slice(start, Math.min(chain.length, idx + 2));
        return '<div class="ts-path-row" aria-label="Learning path"><span class="ts-path-lbl">Path:</span>' +
          nodes.map(function (n, k) {
            const isCur = start + k === idx;
            return '<button type="button" class="ts-path-chip' + (isCur ? ' active' : '') + '" data-on-click="topicStudioSearch(\'' + safeAttr(n) + '\',\'' + safeAttr(targetId) + '\')">' +
              (start + k < idx ? '← ' : '') + esc(n) + (start + k > idx ? ' →' : '') +
            '</button>';
          }).join('<span class="ts-path-sep">›</span>') +
        '</div>';
      }
    }
    return '';
  }

  /* ---------------- 7. Explanation Level, Bookmarks, Spaced Repetition & Telemetry ---------------- */
  W.tsProSetLevel = function (level) {
    const lv = LEVELS.has(level) ? level : 'standard';
    const prefs = readPrefs();
    prefs.level = lv;
    writePrefs(prefs);
    const shell = document.querySelector('#tsInlineResults .ts-result-shell');
    if (shell) {
      shell.classList.remove('ts-lvl-simple', 'ts-lvl-standard', 'ts-lvl-deep');
      shell.classList.add('ts-lvl-' + lv);
    }
    document.querySelectorAll('.ts-lvl-btn').forEach(function (b) {
      b.classList.toggle('active', b.getAttribute('data-lvl') === lv);
    });
    const inp = document.getElementById('tsHomeInput');
    syncUrl(inp ? inp.value.trim() : '', lv);
  };

  W.tsProToggleBookmark = function (query, title) {
    const q = String(query || '').trim();
    if (!q) return;
    const prefs = readPrefs();
    const k = q.toLowerCase();
    const exists = prefs.bookmarks.findIndex(function (b) { return b.q.toLowerCase() === k; });
    if (exists >= 0) {
      prefs.bookmarks.splice(exists, 1);
      if (typeof W.showToast === 'function') W.showToast('Removed from saved topics');
    } else {
      prefs.bookmarks.unshift({ q: q, title: cleanTitle(title || q), ts: Date.now() });
      if (typeof W.showToast === 'function') W.showToast('Saved locally for quick review');
    }
    writePrefs(prefs);
    document.querySelectorAll('#tsBookmarkBtn').forEach(function (b) {
      const saved = exists < 0;
      b.textContent = saved ? '★ Saved' : '☆ Save';
      b.classList.toggle('active', saved);
    });
    renderProIntelAdditions();
  };

  W.tsProPrint = function () {
    if (typeof W.print === 'function') W.print();
  };

  W.tsProToggleTelemetry = function (checked) {
    const prefs = readPrefs();
    prefs.optInTelemetry = !!checked;
    writePrefs(prefs);
    if (typeof W.showToast === 'function') {
      W.showToast(checked ? 'Anonymous feedback sharing enabled' : 'Local-only privacy mode enabled');
    }
  };

  function sendOptInTelemetry(payload) {
    const prefs = readPrefs();
    if (!prefs.optInTelemetry || typeof W.fetch !== 'function') return;
    try {
      W.fetch('/api/feedback', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      }).catch(function () {});
    } catch (_) {}
  }

  function scheduleReview(query, title, rating) {
    const q = String(query || '').trim();
    if (!q) return;
    const prefs = readPrefs();
    const k = q.toLowerCase();
    if (!isSafeKey(k)) return;
    const cur = prefs.reviews[k] || { q: q, title: cleanTitle(title || q), box: 0, lastTs: Date.now(), nextDue: Date.now() };
    if (rating > 0) {
      cur.box = Math.min(REVIEW_DAYS.length - 1, cur.box + 1);
      cur.nextDue = Date.now() + REVIEW_DAYS[cur.box] * 86400000;
    } else {
      cur.box = 0;
      cur.nextDue = Date.now() + 12 * 3600000;
    }
    cur.lastTs = Date.now();
    prefs.reviews[k] = cur;
    writePrefs(prefs);
  }

  const DAILY_TOPICS = [
    'PN Junction Diode', 'Half-Wave Rectifier', 'CMOS Fabrication', 'Transformer',
    'Mohr Circle', 'Carnot Cycle', 'Optical Fiber', '8051 Microcontroller',
    'AVL Tree', 'Neural Network', 'Self-Attention', 'K-Map', 'RC Low-Pass Filter', 'Op-Amp Inverting Amplifier'
  ];

  function getTopicOfDay() {
    const dayIdx = Math.floor(Date.now() / 86400000) % DAILY_TOPICS.length;
    return DAILY_TOPICS[dayIdx];
  }

  /* ---------------- 8. Enhance Rendered Results & Intel Panel ---------------- */
  let _proHistoryMode = 'replace';
  let _proActiveQuery = '';

  function enhanceResults(query, targetId, urlMode) {
    if (targetId !== 'tsInlineResults') return;
    const box = document.getElementById('tsInlineResults');
    if (!box) return;
    const shell = box.querySelector('.ts-result-shell');
    const prefs = readPrefs();

    syncUrl(query, prefs.level, urlMode || _proHistoryMode);

    if (!shell) {
      // Zero-hit fuzzy "Did you mean?" recovery
      const emptyCard = box.querySelector('.ts-empty');
      if (emptyCard && !box.querySelector('.ts-dym-row')) {
        const dym = getSuggestions(query, 4);
        if (dym.length) {
          const row = document.createElement('div');
          row.className = 'ts-dym-row';
          row.innerHTML = '<span>Did you mean:</span> ' + dym.map(function (it) {
            return '<button type="button" class="ts-chip" data-on-click="tsProPickSuggest(\'' + safeAttr(it.t) + '\')">' + esc(it.t) + '</button>';
          }).join('');
          emptyCard.appendChild(row);
        }
        sendOptInTelemetry({ type: 'missing_topic', query: query, hits: 0, tag: '', rating: 0 });
      }
      return;
    }

    shell.classList.remove('ts-lvl-simple', 'ts-lvl-standard', 'ts-lvl-deep');
    shell.classList.add('ts-lvl-' + prefs.level);

    const actions = shell.querySelector('.ts-actions');
    const titleEl = shell.querySelector('.ts-res-title');
    const resTitle = titleEl ? titleEl.textContent : query;
    const isSaved = prefs.bookmarks.some(function (b) { return b.q.toLowerCase() === query.toLowerCase(); });

    if (actions && !shell.querySelector('#tsBookmarkBtn')) {
      const extra = document.createElement('span');
      extra.className = 'ts-pro-actions';
      extra.innerHTML =
        '<span class="ts-lvl-group" role="group" aria-label="Explanation depth">' +
          ['simple', 'standard', 'deep'].map(function (lv) {
            const label = lv.charAt(0).toUpperCase() + lv.slice(1);
            return '<button type="button" class="ts-lvl-btn' + (prefs.level === lv ? ' active' : '') + '" data-lvl="' + lv + '" data-on-click="tsProSetLevel(\'' + lv + '\')">' + label + '</button>';
          }).join('') +
        '</span>' +
        '<button type="button" id="tsBookmarkBtn" class="btn btn-sm' + (isSaved ? ' active' : '') + '" data-on-click="tsProToggleBookmark(\'' + safeAttr(query) + '\',\'' + safeAttr(resTitle) + '\')">' + (isSaved ? '★ Saved' : '☆ Save') + '</button>' +
        '<button type="button" class="btn btn-sm" data-on-click="tsProCopyLink(\'' + safeAttr(query) + '\')">🔗 Share</button>' +
        '<button type="button" class="btn btn-sm" data-on-click="tsProPrint()">🖨 PDF</button>';
      actions.insertBefore(extra, actions.firstChild);
    }

    // Comparison mode card (X vs Y)
    const cmp = parseComparison(query);
    if (cmp && !shell.querySelector('.ts-compare-card')) {
      const cmpHtml = renderCompareHtml(query, cmp, targetId);
      if (cmpHtml) {
        const tmp = document.createElement('div');
        tmp.innerHTML = cmpHtml;
        const head = shell.querySelector('.ts-res-head');
        if (head && head.nextSibling) shell.insertBefore(tmp.firstChild, head.nextSibling);
      }
    }

    // Concept prerequisite path
    const pathHtml = buildConceptPathHtml(resTitle, targetId);
    if (pathHtml && !shell.querySelector('.ts-path-row')) {
      const tmp = document.createElement('div');
      tmp.innerHTML = pathHtml;
      const head = shell.querySelector('.ts-res-head');
      if (head && head.nextSibling) shell.insertBefore(tmp.firstChild, head.nextSibling);
    }

    // Interactive parameter calculator inside Step 2 (strictly matched to user query — never blindly inherited from a mismatched fallback title)
    const steps = shell.querySelectorAll('.ts-step');
    const calcKind = detectCalculator(query);
    if (steps[1] && calcKind && !steps[1].querySelector('.ts-calc')) {
      const tmp = document.createElement('div');
      tmp.innerHTML = buildCalculatorHtml(calcKind);
      steps[1].appendChild(tmp.firstChild);
      W.tsCalcUpdate(calcKind);
    }

    // Interactive 2D live SVG waveform inside Step 3 (strictly matched to user query)
    const waveKind = detectLiveWave(query);
    if (steps[2] && waveKind && !steps[2].querySelector('.ts-wave-lab')) {
      const tmp = document.createElement('div');
      tmp.innerHTML = buildLiveWaveHtml(waveKind);
      steps[2].appendChild(tmp.firstChild);
      W.tsWaveUpdate(waveKind);
    }
  }

  function renderProIntelAdditions() {
    const intelHost = document.getElementById('tsIntelHost');
    if (!intelHost) return;
    const prefs = readPrefs();
    const intel = typeof W.__topicStudioIntel === 'function' ? W.__topicStudioIntel() : { searches: [] };
    const now = Date.now();
    const due = Object.values(prefs.reviews || {}).filter(function (r) { return r && r.nextDue <= now; }).slice(0, 4);

    let extra = document.getElementById('tsProStrip');
    if (!extra) {
      extra = document.createElement('div');
      extra.id = 'tsProStrip';
      extra.className = 'ts-pro-strip';
      intelHost.appendChild(extra);
    }

    const parts = [];
    if (due.length) {
      parts.push('<div class="ts-mini-row"><strong>⏰ Due for Review:</strong> ' + due.map(function (r) {
        return '<button type="button" class="ts-chip" data-on-click="topicStudioSearch(\'' + safeAttr(r.q) + '\',\'tsInlineResults\')">' + esc(r.title) + '</button>';
      }).join('') + '</div>');
    }
    if (prefs.bookmarks.length) {
      parts.push('<div class="ts-mini-row"><strong>★ Saved Topics:</strong> ' + prefs.bookmarks.slice(0, 6).map(function (b) {
        return '<button type="button" class="ts-chip" data-on-click="topicStudioSearch(\'' + safeAttr(b.q) + '\',\'tsInlineResults\')">' + esc(b.title) + '</button>';
      }).join('') + '</div>');
    }
    const seenRecent = new Set();
    const recent = (intel.searches || []).filter(function (s) {
      const k = String((s && s.q) || '').toLowerCase().trim();
      if (!k || seenRecent.has(k)) return false;
      seenRecent.add(k);
      return true;
    }).slice(0, 5);
    if (recent.length) {
      parts.push('<div class="ts-mini-row"><strong>↺ Recent:</strong> ' + recent.map(function (s) {
        return '<button type="button" class="ts-chip" data-on-click="topicStudioSearch(\'' + safeAttr(s.q) + '\',\'tsInlineResults\')">' + esc(s.q) + '</button>';
      }).join('') + '</div>');
    }

    extra.innerHTML = parts.join('');
    extra.hidden = parts.length === 0;
  }

  function mountTopicOfDay() {
    const hero = document.querySelector('#tsHomeWidget .ts-search-hero');
    if (!hero || document.getElementById('tsTotd')) return;
    const t = getTopicOfDay();
    const div = document.createElement('div');
    div.id = 'tsTotd';
    div.className = 'ts-totd';
    div.innerHTML = '<span>Topic of the day:</span> <button type="button" class="ts-chip" data-on-click="topicStudioSearch(\'' + safeAttr(t) + '\',\'tsInlineResults\')">' + esc(t) + '</button>';
    hero.appendChild(div);
  }

  /* ---------------- 9. Wrap Base Topic Studio Hooks Cleanly ---------------- */
  if (typeof W.topicStudioSearch === 'function' && !W.topicStudioSearch._tsPro) {
    const _origSearch = W.topicStudioSearch;
    W.topicStudioSearch = function (query, targetId, opts) {
      hideSuggestions();
      const q = String(query == null ? '' : query).trim();
      const cmp = parseComparison(q);
      const prevMode = _proHistoryMode;
      const prevQ = _proActiveQuery;
      _proHistoryMode = (opts && opts.fromPopState) ? 'replace' : 'push';
      _proActiveQuery = q;
      const r = _origSearch.call(this, cmp ? cmp.left : q, targetId);
      if (cmp) {
        const inp = document.getElementById('tsHomeInput');
        if (inp) inp.value = q;
      }
      enhanceResults(q, targetId || 'tsInlineResults', _proHistoryMode);
      _proHistoryMode = prevMode;
      renderProIntelAdditions();
      void prevQ;
      return r;
    };
    W.topicStudioSearch._tsPro = true;
  }

  if (typeof W.topicStudioClear === 'function' && !W.topicStudioClear._tsPro) {
    const _origClear = W.topicStudioClear;
    W.topicStudioClear = function (targetId, opts) {
      hideSuggestions();
      _proActiveQuery = '';
      const r = _origClear.apply(this, arguments);
      syncUrl('', readPrefs().level, (opts && opts.fromPopState) ? 'replace' : 'push');
      renderProIntelAdditions();
      return r;
    };
    W.topicStudioClear._tsPro = true;
  }

  if (typeof W.topicStudioPulse === 'function' && !W.topicStudioPulse._tsPro) {
    const _origPulse = W.topicStudioPulse;
    W.topicStudioPulse = function (rating, targetId) {
      const inp = document.getElementById('tsHomeInput');
      const q = inp ? inp.value.trim() : '';
      const r = _origPulse.apply(this, arguments);
      scheduleReview(q, q, Number(rating));
      sendOptInTelemetry({ type: 'pulse', query: q, hits: 1, tag: '', rating: Number(rating) > 0 ? 1 : -1 });
      renderProIntelAdditions();
      return r;
    };
    W.topicStudioPulse._tsPro = true;
  }

  if (typeof W.topicStudioPulseTag === 'function' && !W.topicStudioPulseTag._tsPro) {
    const _origTag = W.topicStudioPulseTag;
    W.topicStudioPulseTag = function (tag, targetId) {
      const inp = document.getElementById('tsHomeInput');
      const q = inp ? inp.value.trim() : '';
      const r = _origTag.apply(this, arguments);
      sendOptInTelemetry({ type: 'pulse', query: q, hits: 1, tag: String(tag || ''), rating: -1 });
      return r;
    };
    W.topicStudioPulseTag._tsPro = true;
  }

  if (typeof W.topicStudioResetIntel === 'function' && !W.topicStudioResetIntel._tsPro) {
    const _origReset = W.topicStudioResetIntel;
    W.topicStudioResetIntel = function () {
      try { W.localStorage.removeItem(PREFS_KEY); } catch (_) {}
      const r = _origReset.apply(this, arguments);
      renderProIntelAdditions();
      return r;
    };
    W.topicStudioResetIntel._tsPro = true;
  }

  // Bind typeahead input + keyboard arrow navigation on #tsHomeInput
  function wireSearchInput() {
    const inp = document.getElementById('tsHomeInput');
    if (!inp || inp._tsProWired) return;
    inp._tsProWired = true;
    inp.setAttribute('aria-autocomplete', 'list');
    inp.setAttribute('aria-controls', 'tsSuggestBox');
    inp.addEventListener('input', function () { W.tsProOnInput(inp.value); });
    inp.addEventListener('keydown', function (ev) {
      const box = document.getElementById('tsSuggestBox');
      if (!box || !box.classList.contains('open')) return;
      const items = box.querySelectorAll('.ts-sugg-item');
      if (!items.length) return;
      if (ev.key === 'ArrowDown') {
        ev.preventDefault();
        ACTIVE_SUGG_IDX = (ACTIVE_SUGG_IDX + 1) % items.length;
        items.forEach(function (el, i) { el.classList.toggle('active', i === ACTIVE_SUGG_IDX); });
      } else if (ev.key === 'ArrowUp') {
        ev.preventDefault();
        ACTIVE_SUGG_IDX = ACTIVE_SUGG_IDX <= 0 ? items.length - 1 : ACTIVE_SUGG_IDX - 1;
        items.forEach(function (el, i) { el.classList.toggle('active', i === ACTIVE_SUGG_IDX); });
      } else if (ev.key === 'Enter' && ACTIVE_SUGG_IDX >= 0 && items[ACTIVE_SUGG_IDX]) {
        ev.preventDefault();
        items[ACTIVE_SUGG_IDX].click();
      } else if (ev.key === 'Escape') {
        hideSuggestions();
      }
    });
  }

  // Outside click closes typeahead dropdown
  document.addEventListener('click', function (ev) {
    const t = ev && ev.target;
    if (!t || typeof t.closest !== 'function') return;
    if (!t.closest('.ts-search-bar-lg')) hideSuggestions();
  });

  // Back/Forward history navigation for ?q=
  if (typeof W.addEventListener === 'function') {
    W.addEventListener('popstate', function () {
      try {
        const u = new URL(W.location.href);
        const q = u.searchParams.get('q') || '';
        const lv = u.searchParams.get('level') || 'standard';
        if (LEVELS.has(lv)) {
          const prefs = readPrefs(); prefs.level = lv; writePrefs(prefs);
        }
        if (q) W.topicStudioSearch(q, 'tsInlineResults', { fromPopState: true });
        else W.topicStudioClear('tsInlineResults', { fromPopState: true });
      } catch (_) {}
    });
  }

  /* ---------------- 10. PWA Service Worker Registration & Update Notice ---------------- */
  function registerPwa() {
    if (!W.navigator || !('serviceWorker' in W.navigator)) return;
    if (!W.location || !/^(https:|http:\/\/localhost|http:\/\/127\.0\.0\.1)/.test(W.location.href)) return;
    try {
      W.navigator.serviceWorker.register('/sw.js').then(function (reg) {
        if (!reg) return;
        reg.addEventListener('updatefound', function () {
          const nw = reg.installing;
          if (!nw) return;
          nw.addEventListener('statechange', function () {
            if (nw.state === 'installed' && W.navigator.serviceWorker.controller) {
              const bar = document.createElement('div');
              bar.className = 'ts-sw-toast';
              bar.innerHTML = '<span>New version ready</span> <button type="button" class="btn btn-sm btn-primary" data-on-click="tsProReloadApp()">Refresh</button>';
              document.body.appendChild(bar);
              W.tsProReloadApp = function () {
                try { nw.postMessage({ type: 'SKIP_WAITING' }); } catch (_) {}
                W.location.reload();
              };
            }
          });
        });
      }).catch(function () {});
    } catch (_) {}
  }

  // Expose pure test & re-render hooks
  W.__tsProAfterRender = function (q, targetId) {
    const tid = targetId || 'tsInlineResults';
    const fullQ = _proActiveQuery && parseComparison(_proActiveQuery) && tid === 'tsInlineResults'
      ? _proActiveQuery
      : String(q || '').trim();
    enhanceResults(fullQ, tid, _proHistoryMode);
    renderProIntelAdditions();
  };
  W.__tsProSuggestions = getSuggestions;
  W.__tsProParseComparison = parseComparison;
  W.__tsProDetectCalculator = detectCalculator;
  W.__tsProDetectLiveWave = detectLiveWave;
  W.__tsProPrefs = readPrefs;

  /* ---------------- Boot Pro Enhancements ---------------- */
  wireSearchInput();
  mountTopicOfDay();
  renderProIntelAdditions();
  registerPwa();

  // Auto-load ?q= and ?level= deep links on initial page load
  try {
    const startUrl = new URL(W.location.href);
    const startLv = startUrl.searchParams.get('level');
    if (startLv && LEVELS.has(startLv)) {
      const prefs = readPrefs(); prefs.level = startLv; writePrefs(prefs);
    }
    const startQ = startUrl.searchParams.get('q');
    if (startQ && startQ.trim()) {
      W.topicStudioSearch(startQ.trim(), 'tsInlineResults', { fromPopState: true });
    }
  } catch (_) {}
})();
