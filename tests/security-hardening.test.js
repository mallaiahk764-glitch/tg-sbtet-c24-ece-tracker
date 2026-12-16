'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const aiHandler = require('../api/ai');
const newsHandler = require('../api/news');

const ROOT = path.resolve(__dirname, '..');

function createMockRes() {
  const headers = {};
  return {
    statusCode: 200,
    body: undefined,
    ended: false,
    headers,
    setHeader(k, v) { headers[String(k).toLowerCase()] = v; },
    getHeader(k) { return headers[String(k).toLowerCase()]; },
    status(code) { this.statusCode = code; return this; },
    json(payload) { this.body = payload; this.ended = true; return this; },
    end() { this.ended = true; return this; }
  };
}

function makeStorage() {
  const m = new Map();
  return {
    getItem(k) { return m.has(k) ? m.get(k) : null; },
    setItem(k, v) { m.set(k, String(v)); },
    removeItem(k) { m.delete(k); },
    clear() { m.clear(); }
  };
}

function bootTopicStudioSandbox(seedLocalStorage) {
  const localStorage = seedLocalStorage || makeStorage();
  const sessionStorage = makeStorage();
  const elMap = new Map();
  const makeEl = (id) => {
    if (elMap.has(id)) return elMap.get(id);
    const el = {
      id,
      innerHTML: '',
      textContent: '',
      value: '',
      className: '',
      style: { setProperty() {} },
      dataset: {},
      firstChild: null,
      classList: { add() {}, remove() {}, toggle() {}, contains(c) { return c === 'ts-simple-mode'; } },
      appendChild() {},
      insertBefore() {},
      remove() {},
      setAttribute() {},
      getAttribute() { return ''; },
      addEventListener() {},
      querySelector() { return null; },
      querySelectorAll() { return []; },
      focus() {},
      click() {}
    };
    elMap.set(id, el);
    return el;
  };

  const sandbox = {
    console: { log() {}, warn() {}, error() {} },
    localStorage,
    sessionStorage,
    URL,
    Blob: class { constructor(parts) { this.parts = parts; } },
    Date,
    Math,
    JSON,
    Object,
    Array,
    String,
    Number,
    Boolean,
    RegExp,
    Set,
    Map,
    Promise,
    Error,
    encodeURIComponent,
    decodeURIComponent,
    parseInt,
    parseFloat,
    isNaN,
    isFinite,
    setTimeout: () => 0,
    clearTimeout() {},
    setInterval: () => 0,
    clearInterval() {},
    requestAnimationFrame: () => 0,
    matchMedia: () => ({ matches: false, addEventListener() {} }),
    location: { href: 'http://localhost:4173/', protocol: 'http:', hostname: 'localhost', pathname: '/', origin: 'http://localhost:4173' },
    navigator: { userAgent: 'hard-test' },
    history: { replaceState() {}, pushState() {} },
    fetch: async (url) => {
      if (String(url).startsWith('/assets/data/v19/')) {
        return { ok: true, json: async () => JSON.parse(fs.readFileSync(path.join(ROOT, String(url).replace(/^\//, '')), 'utf8')) };
      }
      return { ok: false, json: async () => ({}) };
    },
    document: {
      body: makeEl('__body__'),
      head: makeEl('__head__'),
      documentElement: makeEl('__html__'),
      readyState: 'complete',
      getElementById: (id) => makeEl(id),
      querySelector: () => null,
      querySelectorAll: () => [],
      createElement: (tag) => makeEl('__tmp_' + tag + '_' + Math.random()),
      addEventListener() {}
    },
    addEventListener() {}
  };
  sandbox.window = sandbox;
  sandbox.self = sandbox;
  sandbox.globalThis = sandbox;

  const files = [
    'assets/data/core-data.js',
    'assets/data/v6-data.js',
    'assets/data/v11-official-syllabus.js',
    'assets/data/v11-v12-svgs.js',
    'assets/data/v19-meta.js',
    'assets/data/v19-ec.js',
    'assets/data/v20-data.js',
    'assets/modules/00-events.js',
    'assets/modules/01-core.js',
    'assets/modules/02-v13-circuits-3d.js',
    'assets/modules/03-v13-v14-ui.js',
    'assets/modules/04-v16-v21-engines.js',
    'assets/modules/05-topic-studio.js',
    'assets/modules/06-topic-studio-pro.js',
    'assets/modules/07-topic-studio-extras.js'
  ];
  for (const f of files) {
    vm.runInNewContext(fs.readFileSync(path.join(ROOT, f), 'utf8'), sandbox, { filename: f });
  }
  const bd = sandbox.__v13BookData();
  for (const b of ['ai', 'ce', 'cs', 'ee', 'me']) {
    Object.assign(bd, JSON.parse(fs.readFileSync(path.join(ROOT, 'assets/data/v19/' + b + '.json'), 'utf8')));
  }
  return { sandbox, makeEl, localStorage };
}

test('api/ai rejects oversized payloads, sets security headers, Retry-After, and strips SBTET default prompt', async () => {
  aiHandler._internal.resetRateLimits();
  const huge = JSON.stringify({ question: 'A'.repeat(40000) });
  const rHuge = createMockRes();
  await aiHandler({ method: 'POST', headers: { 'x-real-ip': '10.9.0.1' }, body: huge }, rHuge);
  assert.equal(rHuge.statusCode, 413);
  assert.equal(rHuge.getHeader('x-content-type-options'), 'nosniff');
  assert.equal(rHuge.getHeader('cross-origin-resource-policy'), 'same-origin');

  const norm = aiHandler._internal.normalizeRequestPayload({ question: 'Ohm law' });
  assert.equal(/\b(TG SBTET|SBTET|C-24)\b/i.test(norm.systemPrompt), false);

  for (let i = 0; i < 20; i++) {
    const r = createMockRes();
    await aiHandler({ method: 'POST', headers: { 'x-real-ip': '10.9.0.2' }, body: { question: '' } }, r);
    assert.equal(r.statusCode, 400);
  }
  const rLimited = createMockRes();
  await aiHandler({ method: 'POST', headers: { 'x-real-ip': '10.9.0.2' }, body: { question: 'hi' } }, rLimited);
  assert.equal(rLimited.statusCode, 429);
  assert.equal(rLimited.getHeader('retry-after'), '60');
});

test('api/news enforces rate limit, sets security headers, and caps huge upstream HTML', async () => {
  newsHandler._internal.resetRateLimits();
  const origFetch = global.fetch;
  global.fetch = async () => ({
    ok: true,
    text: async () => '<html><body>' + 'x'.repeat(600000) + '<a href="javascript:alert(1)">Exam notice circular test link</a></body></html>'
  });
  try {
    for (let i = 0; i < 30; i++) {
      const r = createMockRes();
      await newsHandler({ method: 'GET', headers: { 'x-real-ip': '10.8.0.1' } }, r);
      assert.equal(r.statusCode, 200);
      assert.equal(r.getHeader('x-content-type-options'), 'nosniff');
      assert.equal(r.getHeader('cross-origin-resource-policy'), 'same-origin');
      assert.ok(r.body.items.every((it) => !/^javascript:/i.test(it.link)));
    }
    const rLim = createMockRes();
    await newsHandler({ method: 'GET', headers: { 'x-real-ip': '10.8.0.1' } }, rLim);
    assert.equal(rLim.statusCode, 429);
    assert.equal(rLim.getHeader('retry-after'), '60');
  } finally {
    global.fetch = origFetch;
  }
});

test('vercel.json carries full production security headers and zero Wikimedia origins', () => {
  const cfg = JSON.parse(fs.readFileSync(path.join(ROOT, 'vercel.json'), 'utf8'));
  const rootRule = cfg.headers.find((h) => h.source === '/(.*)');
  assert.ok(rootRule);
  const map = Object.fromEntries(rootRule.headers.map((x) => [x.key.toLowerCase(), x.value]));
  assert.match(map['strict-transport-security'], /max-age=\d+.*includeSubDomains/i);
  assert.equal(map['x-content-type-options'], 'nosniff');
  assert.equal(map['x-frame-options'], 'SAMEORIGIN');
  assert.equal(map['cross-origin-opener-policy'], 'same-origin');
  assert.equal(map['cross-origin-resource-policy'], 'same-origin');
  assert.equal(map['x-dns-prefetch-control'], 'off');
  assert.equal(map['x-permitted-cross-domain-policies'], 'none');
  assert.match(map['permissions-policy'], /camera=\(\)/);
  assert.match(map['permissions-policy'], /payment=\(\)/);
  assert.match(map['content-security-policy'], /frame-ancestors 'self'/);
  assert.equal(map['content-security-policy'].includes('unsafe-eval'), false);
  assert.equal(map['content-security-policy'].includes('wikimedia'), false);
});

test('delegated event dispatcher blocks prototype pollution and arbitrary code execution', () => {
  const { sandbox } = bootTopicStudioSandbox();
  for (const expr of [
    "__proto__.polluted('x')",
    "constructor.constructor('return 1')()",
    "window.eval('1+1')",
    "Object.assign({}, {__proto__: {hacked: true}})",
    "topicStudioSearch('unterminated",
    "alert(1)"
  ]) {
    try { sandbox.__dispatchEventExpr(expr, { value: '' }, { stopPropagation() {}, preventDefault() {} }); } catch (_) {}
  }
  assert.equal(({}).polluted, undefined);
  assert.equal(({}).hacked, undefined);
});

test('hard stress test: clicks every Topic Studio button action, fuzzes 25+ queries, verifies XSS/SVG/prototype defense', async () => {
  const poisoned = makeStorage();
  poisoned.setItem('topic_studio_intel_v1', '{"__proto__":{"pwned":true},"searches":[],"events":[],"keywordScore":{"__proto__":99,"constructor":50,"diode":2},"branchScore":{"__proto__":7}}');
  const { sandbox, makeEl } = bootTopicStudioSandbox(poisoned);

  assert.equal(({}).pwned, undefined);
  const intel = sandbox.__topicStudioIntel();
  assert.equal(intel.keywordScore.constructor, undefined);
  assert.equal(intel.keywordScore.diode, 2);

  // SVG sanitizer strips dangerous tags, inline handlers, and javascript: URIs
  const dirtySvg = '<svg onload="alert(1)"><script>alert(2)</script><foreignObject><b>x</b></foreignObject><a xlink:href="javascript:alert(3)"><circle r="5"/></a></svg>';
  const cleanSvg = sandbox.__topicStudioSanitizeSvg(dirtySvg);
  assert.equal(/<script/i.test(cleanSvg), false);
  assert.equal(/foreignObject/i.test(cleanSvg), false);
  assert.equal(/onload=/i.test(cleanSvg), false);
  assert.equal(/javascript:/i.test(cleanSvg), false);

  // Click every single interactive Topic Studio action
  sandbox.topicStudioPickRec('PN Junction Diode', 'tsInlineResults');
  sandbox.topicStudioPickTopic(999, 'tsInlineResults');   // out-of-bounds clamp
  sandbox.topicStudioPickTopic(-5, 'tsInlineResults');    // negative clamp
  sandbox.topicStudioPickModel('m3d_pn_junction', 'tsInlineResults');
  sandbox.topicStudioPulse(1, 'tsInlineResults');
  sandbox.topicStudioPulse(-1, 'tsInlineResults');
  sandbox.topicStudioPulseTag('Needs 3D', 'tsInlineResults');
  sandbox.topicStudioPulseTag('INJECTED_INVALID_TAG', 'tsInlineResults');
  const fb = sandbox.__topicStudioFeedback();
  assert.equal(fb.entries[0].tag, 'Needs 3D', 'Non-whitelisted pulse tag must be rejected');

  // Test modal open/search/close + export + reset + clear + Ask AI offline fallback
  sandbox.openTopicStudio('half wave rectifier');
  sandbox.topicStudioCloseModal();
  const exported = sandbox.topicStudioExportFeedback();
  assert.ok(exported && exported.summary && exported.intel && exported.feedback);
  await sandbox.topicStudioAskAi('tsInlineResults');
  sandbox.topicStudioResetIntel();
  assert.equal(sandbox.__topicStudioIntel().searches.length, 0);
  sandbox.topicStudioClear('tsInlineResults');
  assert.equal(makeEl('tsInlineResults').innerHTML, '');

  // Fuzz 25+ tricky queries (XSS, SQLi, traversal, prototype keys, 50 KB paste, Unicode, core topics)
  const queries = [
    '',
    '   ',
    'A'.repeat(50000),
    '<script>alert(1)</script>',
    '"><img src=x onerror=alert(1)>',
    "'; DROP TABLE users;--",
    '../../etc/passwd',
    '__proto__',
    'constructor',
    'prototype',
    '⚡ 🔬 డయోడ్',
    'half wave rectifier',
    'CMOS Fabrication',
    'Transformer',
    'PN Junction Diode',
    'BJT CE Amplifier',
    '8051 Microcontroller',
    'Optical Fiber',
    'Mohr Circle',
    'Carnot Cycle',
    'K-Map',
    'AVL Tree',
    'Neural Network',
    'Self-Attention',
    'Shannon Capacity',
    'Vector Cross Product'
  ];
  const leakedRe = /\b(TG SBTET|SBTET|C-24|Telangana|Diploma|Circulars|CGPA|EC-406|EC-106|SLO\s+\d)\b/i;
  for (const q of queries) {
    sandbox.topicStudioSearch(q, 'tsInlineResults');
    const html = makeEl('tsInlineResults').innerHTML;
    assert.equal(/<(?:script|img|iframe|object|embed)\b/i.test(html), false, `Unsafe HTML tag leaked for query: ${q.slice(0, 30)}`);
    assert.equal(/<[^>]*\bon(?:error|load|click|mouseover|focus)\s*=/i.test(html), false, `Inline event attribute leaked for query: ${q.slice(0, 30)}`);
    const txt = html.replace(/<svg[\s\S]*?<\/svg>/gi, '').replace(/<[^>]+>/g, ' ');
    assert.equal(leakedRe.test(txt), false, `SBTET text leaked for query: ${q.slice(0, 30)} -> ${(txt.match(leakedRe) || [])[0]}`);
  }
  assert.equal(sandbox.__topicStudioIntel().searches[0].q.length <= 200, true);
  assert.equal(({}).pwned, undefined);
});

test('api/ai caches repeated prompts with X-Cache MISS -> HIT', async () => {
  aiHandler._internal.resetRateLimits();
  const origFetch = global.fetch;
  let calls = 0;
  global.fetch = async () => {
    calls++;
    return {
      ok: true,
      headers: { get: () => 'application/json' },
      json: async () => ({ choices: [{ message: { content: 'Cached explanation reply' } }] })
    };
  };
  const saved = [process.env.GEMINI_API_KEY, process.env.GROQ_API_KEY, process.env.OPENAI_API_KEY];
  delete process.env.GEMINI_API_KEY;
  delete process.env.GROQ_API_KEY;
  delete process.env.OPENAI_API_KEY;
  try {
    const r1 = createMockRes();
    await aiHandler({ method: 'POST', headers: { 'x-real-ip': '10.7.0.1' }, body: { question: 'Explain diode' } }, r1);
    assert.equal(r1.statusCode, 200);
    assert.equal(r1.getHeader('x-cache'), 'MISS');
    assert.equal(r1.body.cached, false);

    const r2 = createMockRes();
    await aiHandler({ method: 'POST', headers: { 'x-real-ip': '10.7.0.1' }, body: { question: 'Explain diode' } }, r2);
    assert.equal(r2.statusCode, 200);
    assert.equal(r2.getHeader('x-cache'), 'HIT');
    assert.equal(r2.body.cached, true);
    assert.equal(calls, 1);
  } finally {
    global.fetch = origFetch;
    if (saved[0] !== undefined) process.env.GEMINI_API_KEY = saved[0];
    if (saved[1] !== undefined) process.env.GROQ_API_KEY = saved[1];
    if (saved[2] !== undefined) process.env.OPENAI_API_KEY = saved[2];
  }
});

test('Topic Studio Pro features: fuzzy typeahead, vs compare, calculators, live SVG waves, bookmarks, depth levels, telemetry default OFF', async () => {
  const { sandbox, makeEl } = bootTopicStudioSandbox();
  assert.equal(sandbox.__tsProPrefs().optInTelemetry, false);

  // Fuzzy typo correction
  const rectSugg = sandbox.__tsProSuggestions('rectifer', 5);
  assert.ok(rectSugg.some((s) => /rectifier/i.test(s.t)), 'Expected typo "rectifer" to suggest rectifier');
  const ohmTypo = sandbox.__tsProSuggestions('ohms lw', 5);
  assert.ok(ohmTypo.length > 0 && /ohm/i.test(ohmTypo[0].t), `Expected Ohm's Law for "ohms lw", got: ${JSON.stringify(ohmTypo)}`);
  assert.equal(ohmTypo.some((s) => /always|railway|spillway/i.test(s.t)), false, 'Short token matched mid-word substring');
  // Compound-word queries match cleanly instead of false fuzzy hits (e.g. lowpass -> Compass)
  for (const [q, re] of [['ohmslaw', /ohm/i], ['opamp', /op-?amp/i], ['lowpass', /low.?pass/i], ['halfwave', /half.?wave/i], ['fullwave', /full.?wave/i], ['zenerdiode', /zener/i], ['mohrcircle', /mohr/i], ['carnotcycle', /carnot/i]]) {
    const res = sandbox.__tsProSuggestions(q, 3);
    assert.ok(res.length > 0 && re.test(res[0].t), `Expected ${re} for "${q}", got: ${JSON.stringify(res)}`);
  }
  const mod6Src = fs.readFileSync(path.join(ROOT, 'assets/modules/06-topic-studio-pro.js'), 'utf8');
  assert.equal((mod6Src.match(/id="tsCalcOut" class="ts-calc-out" role="status" aria-live="polite"/g) || []).length, 7);
  // No leftover "diploma" wording in rendered Arduino topic
  sandbox.topicStudioSearch('Embedded Systems Overview & Arduino Platform', 'tsInlineResults');
  assert.equal(/\bdiploma\b/i.test(makeEl('tsInlineResults').innerHTML.replace(/<[^>]+>/g, ' ')), false, 'Rendered topic leaked "diploma"');
  const mosSugg = sandbox.__tsProSuggestions('mosft', 5);
  assert.ok(mosSugg.some((s) => /mosfet/i.test(s.t)), 'Expected typo "mosft" to suggest MOSFET');

  // Comparison parser
  assert.deepEqual({ ...sandbox.__tsProParseComparison('BJT vs MOSFET') }, { left: 'BJT', right: 'MOSFET' });
  assert.equal(sandbox.__tsProParseComparison('   vs   '), null);
  assert.equal(sandbox.__tsProParseComparison('Voltage and Current'), null);
  assert.equal(typeof sandbox.__tsSanitizeProse, 'function');
  assert.equal(/\b(TG\s*SBTET|SBTET|C-24|diploma|polytechnic)\b/i.test(sandbox.__tsSanitizeProse('TG SBTET C-24 college diploma lab polytechnic')), false);
  assert.deepEqual({ ...sandbox.__tsProParseComparison('Compare AM versus FM') }, { left: 'AM', right: 'FM' });
  assert.equal(sandbox.__tsProParseComparison('PN Junction Diode'), null);

  // Calculator & Live SVG Wave detectors
  assert.equal(sandbox.__tsProDetectCalculator('Half-Wave Rectifier'), 'rectifier');
  assert.equal(sandbox.__tsProDetectCalculator('RC low pass filter'), 'rc');
  assert.equal(sandbox.__tsProDetectCalculator('Op-Amp Inverting'), 'opamp');
  assert.equal(sandbox.__tsProDetectCalculator('Carnot Cycle'), 'carnot');
  assert.equal(sandbox.__tsProDetectCalculator('Voltage divider'), 'divider');
  assert.equal(sandbox.__tsProDetectCalculator('4-band resistor color code'), 'resistor');
  assert.equal(sandbox.__tsProDetectLiveWave('Half-Wave Rectifier'), 'rectifier');
  assert.equal(sandbox.__tsProDetectLiveWave('Mohr Circle'), 'mohr');
  assert.equal(sandbox.__tsProDetectLiveWave('AM Modulation'), 'am');

  // All calculators & live SVG labs render cleanly without errors (incl. div-by-zero edge cases)
  for (const k of ['rectifier', 'rc', 'opamp', 'carnot', 'divider', 'resistor', 'ohm']) {
    sandbox.tsCalcUpdate(k);
    const out = makeEl('tsCalcOut').innerHTML;
    assert.ok(out.length > 10, `Calculator ${k} returned empty output`);
    assert.equal(/NaN|Infinity|undefined/i.test(out), false, `Calculator ${k} produced NaN/Infinity`);
  }
  for (const [id, val] of [['tscRin', '0'], ['tscOhmR', '0'], ['tscDr1', '0'], ['tscDr2', '0'], ['tscRl', '0'], ['tscR', '0'], ['tscC', '0']]) {
    makeEl(id).value = val;
  }
  for (const k of ['rectifier', 'rc', 'opamp', 'carnot', 'divider', 'ohm']) {
    sandbox.tsCalcUpdate(k);
    assert.equal(/NaN|Infinity/i.test(makeEl('tsCalcOut').innerHTML), false, `Zero-edge calculator ${k} leaked NaN/Infinity`);
  }
  for (const w of ['rectifier', 'rc', 'am', 'mohr']) {
    sandbox.tsWaveUpdate(w);
    const svg = makeEl('tsWaveSvgHost').innerHTML;
    assert.match(svg, /<svg\b/i, `Live wave ${w} did not emit SVG`);
    assert.equal(/NaN|Infinity|undefined/i.test(svg), false, `Live wave ${w} emitted NaN/Infinity`);
  }
  // Extreme Mohr & RC slider bounds stay finite and inside the SVG viewBox
  makeEl('tswTau').value = '0';
  sandbox.tsWaveUpdate('rc');
  assert.equal(/NaN|Infinity/i.test(makeEl('tsWaveSvgHost').innerHTML), false);
  makeEl('tswSx').value = '-500'; makeEl('tswSy').value = '-500'; makeEl('tswTx').value = '0';
  sandbox.tsWaveUpdate('mohr');
  const mohrSvg = makeEl('tsWaveSvgHost').innerHTML;
  const cx = parseFloat(/cx="(-?[\d.]+)"/.exec(mohrSvg)[1]);
  const rr = parseFloat(/r="(-?[\d.]+)"/.exec(mohrSvg)[1]);
  assert.ok(cx - rr >= 0 && cx + rr <= 520, `Mohr circle clipped: cx=${cx}, r=${rr}`);

  // Service worker skips all dynamic API routes including /api/health
  const swSrc = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8');
  for (const ep of ['/api/ai', '/api/feedback', '/api/health']) {
    assert.equal(swSrc.includes(`'${ep}'`), true, `sw.js must skip caching ${ep}`);
  }

  // Zero SBTET/C-24/EC-xxx leaks on previously leaking tables/code/SLO topics
  for (const q of ["Ohm's Law", 'Security vs Privacy']) {
    sandbox.topicStudioSearch(q, 'tsInlineResults');
    const txt = makeEl('tsInlineResults').innerHTML.replace(/<[^>]+>/g, ' ');
    assert.equal(/\b(?:SBTET|TG\s*SBTET|C-24|C24|EC-\d{3})\b/i.test(txt), false, `Brand leak found for query "${q}"`);
  }

  // Search precision: partial single-word collisions must NOT return unrelated topics
  for (const [q, badTitleRe] of [
    ['Carnot Cycle', /Instruction Cycle/i],
    ['Neural Network', /Network Topology/i],
    ["Ohm's Law", /Moore.s Law/i]
  ]) {
    sandbox.topicStudioSearch(q, 'tsInlineResults');
    const titleMatch = /class="ts-res-title"[^>]*>([^<]+)/.exec(makeEl('tsInlineResults').innerHTML);
    if (titleMatch) assert.equal(badTitleRe.test(titleMatch[1]), false, `"${q}" falsely matched "${titleMatch[1]}"`);
  }

  // Bookmarks, levels, shareable link, and spaced-repetition schedule
  sandbox.tsProSetLevel('deep');
  assert.equal(sandbox.__tsProPrefs().level, 'deep');
  sandbox.tsProToggleBookmark('CMOS Fabrication', 'CMOS Fabrication');
  assert.equal(sandbox.__tsProPrefs().bookmarks.length, 1);
  assert.match(sandbox.tsProCopyLink('CMOS Fabrication'), /q=CMOS\+Fabrication|q=CMOS%20Fabrication/);
  sandbox.topicStudioSearch('PN Junction Diode', 'tsInlineResults');
  sandbox.topicStudioPulse(1, 'tsInlineResults');
  assert.ok(Object.keys(sandbox.__tsProPrefs().reviews).length >= 1, 'Expected spaced-repetition review scheduled');

  // Extras: flashcards deck, i18n, portable sync round-trip & prototype-pollution guard, assets
  assert.ok(sandbox.__tsExBuildDeck().length >= 10);
  sandbox.tsExSetLang('te');
  assert.equal(sandbox.__tsExTranslate('searchBtn'), 'వెతకండి');
  sandbox.tsExSetLang('hi');
  assert.equal(sandbox.__tsExTranslate('searchBtn'), 'खोजें');
  sandbox.tsExSetLang('en');
  assert.equal(sandbox.__tsExTranslate('searchBtn'), 'Search');

  const poisoned = JSON.parse('{"schema":"topic-studio-sync-v1","pro":{"level":"deep","bookmarks":[{"q":"Diode","title":"Diode"}],"__proto__":{"polluted":true}},"extras":{"lang":"hi"}}');
  assert.equal(sandbox.__tsExApplySnapshot(poisoned), true);
  assert.equal(({}).polluted, undefined);
  assert.equal(sandbox.__tsExTranslate('searchBtn'), 'खोजें');
  // Sync snapshot import sanitizes malformed bookmarks/reviews and clamps SM-2 box to [0, 3]
  assert.equal(sandbox.__tsExApplySnapshot({
    schema: 'topic-studio-sync-v1',
    pro: {
      bookmarks: [null, 42, { q: 'Diode', title: {} }, { q: 'x'.repeat(500), title: 'y'.repeat(500) }],
      reviews: { diode: { q: 'Diode', box: -999, nextDue: 'NaN' } }
    }
  }), true);
  const snapSan = sandbox.__tsExSnapshot();
  assert.equal(snapSan.pro.bookmarks.length, 2);
  assert.equal(snapSan.pro.bookmarks[0].title, 'Diode');
  assert.equal(snapSan.pro.bookmarks[1].q.length, 140);
  assert.equal(snapSan.pro.reviews.diode.box, 0);
  assert.equal(Number.isFinite(snapSan.pro.reviews.diode.nextDue), true);
  assert.equal(fs.existsSync(path.join(ROOT, '404.html')), true);
  assert.equal(fs.existsSync(path.join(ROOT, 'favicon.ico')), true);
  const ogBuf = fs.readFileSync(path.join(ROOT, 'og-image.png'));
  assert.equal(ogBuf.readUInt32BE(16), 1200);
  assert.equal(ogBuf.readUInt32BE(20), 630);

  // Curated flagship search topics & hyphen/2-of-3 matching regression checks
  for (const q of [
    'RC Low-Pass Filter',
    'rc low pass filter',
    'RC High-Pass Filter',
    'Op-Amp Inverting Amplifier',
    'BJT CE Amplifier',
    'Resistor Color Code',
    'A* Heuristic'
  ]) {
    const sr = sandbox.__topicStudioSearchAll(q);
    assert.ok(sr.topics.length >= 1, `Expected topic match for "${q}"`);
  }
  const lpfRes = sandbox.__topicStudioSearchAll('RC Low-Pass Filter');
  assert.equal(lpfRes.topics[0].sec.title, 'RC Low-Pass Filter');
  assert.ok(lpfRes.topics[0].sec.svgRaw && lpfRes.topics[0].sec.svgRaw.includes('<svg'));
  assert.ok(lpfRes.models.some((m) => m.model.model_id === 'm3d_capacitor'));

  // 3D & schematic diagram accuracy, library coverage, dark mode, and clean footer checks
  const mustHaveSvg = [
    'RC Low-Pass Filter',
    'RC High-Pass Filter',
    'Op-Amp Inverting Amplifier',
    'PN Junction Diode',
    'BJT CE Amplifier',
    'Resistor Color Code',
    'IC 555 Timer',
    'CMOS Inverter',
    'MOSFET',
    'Transformer',
    'Wheatstone Bridge',
    'Optical Fiber',
    'Superheterodyne Receiver',
    'RLC Resonance',
    'AM Modulation',
    'Waveguide',
    'Fourier Series'
  ];
  for (const q of mustHaveSvg) {
    sandbox.topicStudioSearch(q, 'tsInlineResults');
    const html = makeEl('tsInlineResults').innerHTML;
    assert.ok(/Circuit \/ Diagram Available/.test(html), `Expected schematic diagram for "${q}"`);
    assert.equal(/y1="-10"/.test(html), false, `Clipped capacitor artifact leaked for "${q}"`);
    assert.equal(/Exact Topic:\s*<code>/.test(html), false, `Raw internal tid leaked for "${q}"`);
  }
  const checkKind = (q) => {
    sandbox.topicStudioSearch(q, 'tsInlineResults');
    const m = makeEl('tsInlineResults').innerHTML.match(/data-kind="([^"]+)"/);
    return m ? m[1] : 'none';
  };
  assert.notEqual(checkKind('RC Low-Pass Filter'), 'rc');
  assert.notEqual(checkKind('RC High-Pass Filter'), 'rc');
  assert.notEqual(checkKind('Wheatstone Bridge'), 'vcCycle');
  assert.notEqual(checkKind('Fourier Series'), 'rc');
  assert.notEqual(checkKind('Laplace Transform'), 'rc');
  assert.notEqual(checkKind('AM Modulation'), 'rlc');
  assert.notEqual(checkKind('Waveguide'), 'rlc');
  assert.notEqual(checkKind('Three Phase'), 'rectifierHW');
  assert.equal(checkKind('IC 555 Timer'), 'timer555');
  assert.equal(checkKind('Transformer'), 'xformer');
  assert.equal(sandbox.__topicStudioSearchAll('PN Junction Diode').topics[0].sec.title, 'PN Junction Diode');
  assert.ok(Object.keys(sandbox.V13_CIRCUITS).length >= 55);
  assert.ok(Object.keys(sandbox.V11_SVGS).length >= 16);
  for (const m of sandbox.EDU_3D_ENGINE.MODELS) {
    const id = 'stage_chk_' + m.model_id;
    sandbox.EDU_3D_ENGINE.mount(id, m.model_id);
    const out = makeEl(id).innerHTML;
    assert.ok(out.includes('v13-3d-canvas'), `3D model failed to mount: ${m.model_id}`);
    assert.equal(/Exact Topic:\s*<code>/.test(out), false, `Raw tid leaked in 3D model: ${m.model_id}`);
  }
  const stylesCss = fs.readFileSync(path.join(ROOT, 'assets/styles.css'), 'utf8');
  assert.ok(/\[data-theme="dark"\]\s*\.v21-page/.test(stylesCss));
  assert.ok(/\[data-theme="dark"\]\s*\.ts-fig/.test(stylesCss));

  // Search Patterns & Auto-Feedback Queue must stay hidden from main user view and live in insights.html
  sandbox.topicStudioSearch('Diode', 'tsInlineResults');
  const intelHtml = makeEl('tsIntelHost').innerHTML;
  assert.ok(intelHtml.includes('Recommended For You'));
  assert.equal(/Your Search Patterns/i.test(intelHtml), false);
  assert.equal(/Auto-Feedback/i.test(intelHtml), false);
  assert.equal(/tsTelemetryOptIn/.test(makeEl('tsProStrip').innerHTML), false);
  const insightsPage = fs.readFileSync(path.join(ROOT, 'insights.html'), 'utf8');
  assert.ok(insightsPage.includes('noindex,nofollow'));
  assert.ok(insightsPage.includes('/assets/insights.js'));
  const insightsJs = fs.readFileSync(path.join(ROOT, 'assets/insights.js'), 'utf8');
  assert.ok(insightsJs.includes('Your Search Patterns'));
  assert.ok(insightsJs.includes('Auto-Feedback &amp; Future Update Queue'));
  assert.ok(insightsJs.includes('tsTelemetryOptIn'));
  assert.equal(fs.readFileSync(path.join(ROOT, 'robots.txt'), 'utf8').includes('Disallow: /insights.html'), true);

  // 3D electron flow accuracy & multi-case operating mode explanations
  const engineSrc = fs.readFileSync(path.join(ROOT, 'assets/modules/02-v13-circuits-3d.js'), 'utf8');
  assert.equal(engineSrc.includes('Math.sin(ang*1.3)'), false);
  assert.ok(engineSrc.includes('function wrapPos('));
  const modeMap = sandbox.EDU_3D_ENGINE.MODEL_MODES;
  let totalCases = 0;
  for (const [mid, modes] of Object.entries(modeMap)) {
    totalCases += modes.length;
    const cid = 'stage_mode_' + mid;
    sandbox.EDU_3D_ENGINE.mount(cid, mid);
    const out = makeEl(cid).innerHTML;
    assert.ok(out.includes('v13-3d-legend'), `Missing carrier legend for ${mid}`);
    assert.ok(out.includes('v13-case-card'), `Missing case explanation cards for ${mid}`);
    modes.forEach((_, idx) => sandbox.EDU_3D_ENGINE.setMode(cid, idx));
  }
  assert.equal(Object.keys(modeMap).length, 44);
  assert.equal(totalCases, 119);
  const scrHtml = makeEl('stage_mode_m3d_scr').innerHTML;
  for (const label of ['Reverse Blocking', 'Forward Blocking', 'Forward Conduction', 'Forward Breakover']) {
    assert.ok(scrHtml.includes(label), `Missing SCR mode: ${label}`);
  }
  const bjtHtml = makeEl('stage_mode_m3d_bjt_npn').innerHTML;
  for (const label of ['Cutoff', 'Active (Amplifier)', 'Saturation (ON)', 'Reverse-Active']) {
    assert.ok(bjtHtml.includes(label), `Missing BJT mode: ${label}`);
  }
  const mosHtml = makeEl('stage_mode_m3d_mosfet').innerHTML;
  for (const label of ['Cutoff (OFF)', 'Linear / Triode', 'Saturation (Pinch-Off)']) {
    assert.ok(mosHtml.includes(label), `Missing MOSFET mode: ${label}`);
  }

  // Online search bar circuit routing, auto-mode selection & Live AI physics prompt
  const onlineCases = [
    ['SCR reverse blocking', 'm3d_scr', 'Reverse Blocking'],
    ['SCR forward blocking', 'm3d_scr', 'Forward Blocking'],
    ['DIAC breakover', 'm3d_scr', 'Forward Breakover'],
    ['GTO thyristor', 'm3d_scr', null],
    ['IGBT switching', 'm3d_mosfet', null],
    ['MOSFET triode linear', 'm3d_mosfet', 'Linear / Triode'],
    ['MOSFET pinch-off', 'm3d_mosfet', 'Saturation (Pinch-Off)'],
    ['BJT reverse active', 'm3d_bjt_npn', 'Reverse-Active'],
    ['Schottky reverse breakdown', 'm3d_pn_junction', 'Reverse Breakdown'],
    ['JFET pinch-off', 'm3d_jfet', 'Pinch-Off / Cutoff']
  ];
  const prevTimer = sandbox.setTimeout;
  const prevCreateEl = sandbox.document.createElement;
  sandbox.setTimeout = (cb) => { if (typeof cb === 'function') cb(); return 1; };
  sandbox.document.createElement = (tag) => { const el = prevCreateEl(tag); if (tag === 'canvas') el.getContext = () => null; return el; };
  try {
    const seenStages = new Set();
    for (const [q, expModel, expMode] of onlineCases) {
      sandbox.topicStudioSearch(q, 'tsInlineResults');
      const activeStage = sandbox.__topicStudioState().activeStages.tsInlineResults;
      assert.ok(activeStage && !seenStages.has(activeStage), `Query "${q}" must mount in a unique 3D stageId`);
      seenStages.add(activeStage);
      const stHtml = makeEl(activeStage).innerHTML;
      assert.ok(stHtml.includes(`data-model-id="${expModel}"`), `Query "${q}" expected ${expModel}`);
      if (expMode) {
        assert.ok(
          new RegExp(`class="v13-mode-btn active"[^>]*>${expMode.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}<`).test(stHtml),
          `Query "${q}" expected active mode "${expMode}"`
        );
      }
    }
  } finally {
    sandbox.setTimeout = prevTimer;
    sandbox.document.createElement = prevCreateEl;
  }
  let capturedSys = '', capturedQ = '';
  const origAi = sandbox.v13CallFreeOnlineAi;
  sandbox.v13CallFreeOnlineAi = async (sys, q) => { capturedSys = sys; capturedQ = q; return { text: 'ok', provider: 'mock' }; };
  sandbox.topicStudioSearch('SCR forward conduction', 'tsInlineResults');
  await sandbox.topicStudioAskAi('tsInlineResults');
  sandbox.v13CallFreeOnlineAi = origAi;
  assert.ok(capturedSys.includes('CRITICAL PHYSICS ACCURACY RULE'));
  assert.ok(capturedSys.includes('Reverse Blocking') && capturedSys.includes('Forward Breakover'));
  assert.ok(capturedQ.includes('ALL operating modes/cases'));

  const apiAiSrc = fs.readFileSync(path.join(ROOT, 'api/ai.js'), 'utf8');
  assert.ok(apiAiSrc.includes('Forward Blocking') && apiAiSrc.includes('Reverse Blocking'));
  const coreSrc = fs.readFileSync(path.join(ROOT, 'assets/modules/01-core.js'), 'utf8');
  assert.ok(coreSrc.includes('PHYSICS & OPERATING-MODE ACCURACY RULE'));

  // Thyristor Family table rendering, accurate 6-device schematic, Recent dedup & word-boundary recs
  assert.ok(sandbox.V13_CIRCUITS.ckt_thyristor_family && sandbox.V13_CIRCUITS.ckt_thyristor_family.svg.includes('<svg'));
  sandbox.topicStudioSearch('Thyristor Family: DIAC, TRIAC, SUS, SBS, SCS & LASCR', 'tsInlineResults');
  sandbox.topicStudioSearch('Thyristor Family: DIAC, TRIAC, SUS, SBS, SCS & LASCR', 'tsInlineResults');
  const thyHtml = makeEl('tsInlineResults').innerHTML;
  assert.ok(thyHtml.includes('ts-tbl-wrap') && thyHtml.includes('Silicon Unilateral Switch') && thyHtml.includes('Silicon Bilateral Switch') && thyHtml.includes('Silicon Controlled Switch') && thyHtml.includes('Light-Activated SCR'));
  assert.ok(thyHtml.includes('Thyristor Family Symbols — DIAC, TRIAC, SUS, SBS, SCS &amp; LASCR'));
  assert.equal(thyHtml.includes('SCR Controlled Rectifier Schematic'), false);
  assert.ok(thyHtml.includes('3D Building-Block Reference'));

  sandbox.topicStudioSearch('Op-Amp Multivibrators', 'tsInlineResults');
  assert.ok(makeEl('tsInlineResults').innerHTML.includes('Op-Amp Astable &amp; Schmitt Trigger'));
  sandbox.topicStudioSearch('MOSFET', 'tsInlineResults');
  assert.ok(makeEl('tsInlineResults').innerHTML.includes('Enhancement MOSFET'));
  assert.equal(makeEl('tsInlineResults').innerHTML.includes('JFET Self-Bias'), false);

  sandbox.topicStudioSearch('rc', 'tsInlineResults');
  sandbox.topicStudioSearch('rc', 'tsInlineResults');
  const savedIntel = JSON.parse(sandbox.localStorage.getItem('topic_studio_intel_v1') || '{}');
  const rList = (savedIntel.searches || []).map((s) => s.q.toLowerCase());
  assert.equal(rList.length, new Set(rList).size);
  const recsHtml = makeEl('tsIntelHost').innerHTML;
  assert.equal(/Moore|Harmonic/i.test(recsHtml), false);

  // Specificity gate, effective-token matching, analogy guard, 3D word-boundary alias check & exam-banner stripping
  sandbox.topicStudioSearch('radar system', 'tsInlineResults');
  const radarHtml = makeEl('tsInlineResults').innerHTML;
  assert.equal(radarHtml.includes('OFC System Block Diagram'), false, '"radar system" must not match OFC analogy');
  assert.ok(radarHtml.includes('Principle of Radar'), 'Should surface real Radar lesson for "radar system"');
  assert.ok(radarHtml.includes('Pulsed Radar System'), 'Should render built-in ckt_radar_block SVG');
  assert.equal(/<h3>What It Is &amp; Everyday Intuition<\/h3><\/div>\s*<\/div>/.test(radarHtml), false, 'Step 1 must never render blank');
  assert.ok(radarHtml.includes('pulsed Radar system'), 'Should retain genuine Radar SLO');

  sandbox.topicStudioSearch('radar', 'tsInlineResults');
  assert.equal(makeEl('tsInlineResults').innerHTML.includes('OFC System Block Diagram'), false, 'Single-word "radar" must not match OFC analogy');

  sandbox.topicStudioSearch('scr principle', 'tsInlineResults');
  assert.ok(makeEl('tsInlineResults').innerHTML.includes('SCR Controlled Rectifier Schematic'));

  sandbox.topicStudioSearch('microwave oven', 'tsInlineResults');
  assert.equal(sandbox.__topicStudioSearchAll('microwave oven').totalHits, 0, '"microwave oven" should have zero local hits');
  assert.ok(
    /Searching local library|Auto-fetching|Could not load/.test(makeEl('tsInlineResults').innerHTML),
    'Missing local topic must check remaining branches then trigger automatic web fetch & save instead of dead-ending'
  );

  for (const [trap, badModel] of [['geometry', 'm3d_satellite'], ['atmosphere', 'm3d_mosfet'], ['solution', 'm3d_fpga'], ['electron spin', 'm3d_pn_junction']]) {
    sandbox.topicStudioSearch(trap, 'tsInlineResults');
    assert.equal(makeEl('tsInlineResults').innerHTML.includes(`data-model-id="${badModel}"`), false, `"${trap}" must not falsely trigger ${badModel}`);
  }

  sandbox.topicStudioSearch('OFC System Block Diagram & OTDR', 'tsInlineResults');
  assert.equal(makeEl('tsInlineResults').innerHTML.includes('HIGH-YIELD SEE UNIT'), false);
  sandbox.topicStudioSearch('Optical Fiber', 'tsInlineResults');
  assert.equal(/class="ts-res-title">Complete Summary/.test(makeEl('tsInlineResults').innerHTML), false);

  // Full-site audit locks: 87 V13 SVGs (all wired, incl. Sigma-Delta ADC, Log & Antilog Amps), 44 rich 3D models (incl. full-circuit Sigma-Delta ADC, LC/RC oscillators, Op-Amp, RLC, 7805, PCB, RC filter), per-device legends, clean SVGs, enrichments, favicon.svg & CORS
  const E = sandbox.EDU_3D_ENGINE;
  assert.equal(E.MODELS.length, 44);
  assert.equal(Object.keys(sandbox.V13_CIRCUITS || {}).length, 87);
  assert.ok(E.MODELS.every((m) => Array.isArray(m.parts) && m.parts.length >= 3), 'Every 3D model must have >= 3 inspectable parts');
  assert.ok(E.MODELS.every((m) => !/tg-sbtet/i.test(m.source_url || '')), '3D source URLs must not leak legacy domain');
  for (const [id, v] of Object.entries(sandbox.V13_CIRCUITS || {})) {
    const vis = String(typeof v === 'string' ? v : (v.svg || '')).replace(/<[^>]+>/g, ' ');
    assert.equal(/\b(?:EC|EE|ME|CE|CS|AI)-\d{3}\b|SBTET|C-?24/i.test(vis), false, `SVG ${id} must not leak course/brand codes`);
  }
  sandbox.topicStudioSearch('Thyristor Family', 'tsInlineResults');
  const thyrHtml = makeEl('tsInlineResults').innerHTML;
  assert.ok(thyrHtml.includes('ts-scope-chips'));
  assert.ok(/Intuition &amp; why it matters|Everyday intuition:|Why it matters:|Core takeaway:/.test(thyrHtml));
  sandbox.topicStudioSearch('Verilog Operators', 'tsInlineResults');
  assert.equal(/5M SEE|HIGH-YIELD|EXAM GOLD/i.test(makeEl('tsInlineResults').innerHTML), false);
  // New Task 11 SVG, 3D model & TOPIC_ENRICHMENTS checks
  sandbox.topicStudioSearch('PID Controller', 'tsInlineResults');
  assert.ok(makeEl('tsInlineResults').innerHTML.includes('PID Controller'), 'Should wire ckt_pid_controller SVG');
  sandbox.topicStudioSearch('Pulsed Radar & Branch-Type Duplexer', 'tsInlineResults');
  const prHtml = makeEl('tsInlineResults').innerHTML;
  assert.ok(prHtml.includes('Worked Example (Step-by-Step)'), 'Should surface TOPIC_ENRICHMENTS worked example');
  assert.ok(prHtml.includes('R_unamb'), 'Should surface TOPIC_ENRICHMENTS formula');
  // Favicon & CORS checks
  assert.ok(fs.existsSync(path.join(ROOT, 'favicon.svg')), 'favicon.svg must exist');
  assert.ok(fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8').includes('/favicon.svg'));
  assert.ok(fs.readFileSync(path.join(ROOT, 'api/ai.js'), 'utf8').includes('https://topic-studio.vercel.app'));
  assert.ok(fs.readFileSync(path.join(ROOT, 'api/ai.js'), 'utf8').includes('https://tg-sbtet-c24-ece-tracker.vercel.app'));

  // Task 13 regression checks: demote v19 Falcon stubs, fix false analogies, add Wien/Sallen-Key/LC/DC-DC/Mirror lessons & stop-word suggestions
  const eeJson = JSON.parse(fs.readFileSync(path.join(ROOT, 'assets/data/v19/ee.json'), 'utf8'));
  Object.assign(sandbox.__v13BookData(), eeJson);

  sandbox.topicStudioSearch('Wien Bridge Oscillator', 'tsInlineResults');
  const wienHtml = makeEl('tsInlineResults').innerHTML;
  assert.ok(wienHtml.includes('Wien Bridge Oscillator'), 'Should rank authored Wien Bridge Oscillator lesson above ee.json stub');
  assert.ok(wienHtml.includes('Wien Bridge Sine-Wave Oscillator'), 'Should render ckt_wien_osc SVG');
  assert.equal(/See the prescribed chapter|Work through the solved example printed|covered in the prescribed text/i.test(wienHtml), false, 'Must not leak Falcon stub boilerplate');

  sandbox.topicStudioSearch('Sallen-Key Filter', 'tsInlineResults');
  const skHtml = makeEl('tsInlineResults').innerHTML;
  assert.ok(skHtml.includes('Sallen-Key 2nd-Order Active Low-Pass Filter'), 'Should resolve Sallen-Key Filter directly');
  assert.ok(skHtml.includes('−40 dB/decade'), 'Should render ckt_sallen_key SVG');

  sandbox.topicStudioSearch('DC Motor (L293D H-Bridge), Servo & Stepper Motors', 'tsInlineResults');
  const motorHtml = makeEl('tsInlineResults').innerHTML;
  assert.ok(motorHtml.includes('revolving door driven by magnets'), 'DC Motor/H-Bridge/Stepper must get motor analogy');
  assert.equal(motorHtml.includes('8085'), false, 'DC Motor/Stepper must not trigger 8085 chef analogy');

  sandbox.topicStudioSearch('Schmitt Trigger', 'tsInlineResults');
  assert.equal(makeEl('tsInlineResults').innerHTML.includes('Ferris wheel'), false, 'Schmitt Trigger must not trigger trigonometry Ferris wheel');

  sandbox.topicStudioSearch('Wheatstone Bridge', 'tsInlineResults');
  assert.equal(makeEl('tsInlineResults').innerHTML.includes('cruise control'), false, 'Wheatstone Bridge must not trigger oscillator cruise control');

  assert.equal(sandbox.__topicStudioSearchAll('phase shift oscillator').topics[0].sec.title.includes('Oscillators'), true, 'Phase shift oscillator must resolve to 5.1 Oscillators');
  assert.equal(sandbox.__tsProSuggestions('foobar key').length, 0, 'Stop-word-only filler "key" must not trigger bogus SCR suggestions');
  assert.ok(sandbox.__topicStudioSearchAll('hartley oscillator').topics[0].sec.title.includes('Hartley'));
  assert.ok(sandbox.__topicStudioSearchAll('colpitts oscillator').topics[0].sec.title.includes('Colpitts'));
  assert.ok(sandbox.__topicStudioSearchAll('buck converter').topics[0].sec.title.includes('Buck'));
  assert.ok(sandbox.__topicStudioSearchAll('boost converter').topics[0].sec.title.includes('Boost'));
  assert.ok(sandbox.__topicStudioSearchAll('current mirror').topics[0].sec.title.includes('Current Mirror'));

  // Task 14 (PR #18) IEEE blueprint schematic locks: verify all 10 new SVGs + 5 new curated topics render real SVGs
  for (const [q, marker] of [
    ['l293d h-bridge motor driver', 'L293D Logic Truth Table'],
    ['schmitt trigger', 'Hysteresis Transfer Curve'],
    ['hartley oscillator', 'Hartley LC Oscillator'],
    ['colpitts oscillator', 'Colpitts LC Oscillator'],
    ['boost converter', 'Boost (Step-Up) DC–DC Converter'],
    ['differential amplifier', 'Matched BJT Differential Amplifier'],
    ['7805 regulator', 'LM7805'],
    ['single phase inverter', 'Single-Phase Full-Bridge Inverter'],
    ['am modulator', 'E_max (1 + μ)'],
    ['optocoupler relay driver', '5 kV Isolation'],
    ['pid controller', 'Step Response'],
    ['lcd interfacing', '16×2 LCD']
  ]) {
    sandbox.topicStudioSearch(q, 'tsInlineResults');
    const h = makeEl('tsInlineResults').innerHTML;
    assert.ok(h.includes('Circuit / Diagram Available'), `Query "${q}" must display a real SVG schematic`);
    assert.ok(h.includes(marker), `Query "${q}" must render expected schematic marker "${marker}"`);
  }

  // Task 15 (PR #19) 3D dark-mode CSS, full-circuit RC filter 3D model, scope note & per-device legends/pills
  const css = fs.readFileSync(path.join(ROOT, 'assets/styles.css'), 'utf8');
  assert.ok(css.includes('[data-theme="dark"] .v13-3d-shell'));
  assert.ok(css.includes('[data-theme="dark"] .v13-mini-btn'));
  assert.ok(css.includes('[data-theme="dark"] .v13-part-chip'));

  sandbox.topicStudioSearch('RC Low-Pass Filter', 'tsInlineResults');
  const rcHtml = makeEl('tsInlineResults').innerHTML;
  assert.ok(rcHtml.includes('m3d_rc_filter'), 'RC Low-Pass Filter must mount full-circuit 3D model m3d_rc_filter');
  assert.ok(rcHtml.includes('Full 3D Circuit Assembly'), 'Full circuit 3D model must show Full 3D Circuit Assembly badge');

  sandbox.topicStudioSearch('Buck Converter', 'tsInlineResults');
  assert.ok(makeEl('tsInlineResults').innerHTML.includes('3D Component Zoom'), 'Single-component 3D model must show 3D Component Zoom note');

  // Verify m3d_capacitor legend & mode pills no longer show diode wording, and sc.addSphere exists (fixes radar_dish/solar_cell/logic_gate/rc_filter)
  const capHost = makeEl('tsCap3dTest');
  E.mount('tsCap3dTest', 'm3d_capacitor', { modeIdx: 1 });
  const src02 = fs.readFileSync(path.join(ROOT, 'assets/modules/02-v13-circuits-3d.js'), 'utf8');
  assert.equal(src02.includes("if (mid === 'm3d_capacitor') return [['v13-dot-e', 'Electric Field Flux (V/d)']"), true);
  assert.equal(src02.includes("if (mid === 'm3d_capacitor') return md.id === 'hi' || /high/i.test(md.label) ? 'High C'"), true);
  assert.equal(src02.includes('function addSphere('), true, 'createScene must define addSphere');
  assert.equal(src02.includes('return { addBox, addCyl, addLine, addDot, addSphere, addTag, flush };'), true, 'createScene must export addSphere and addTag');
  assert.ok(capHost);

  // Verify 100% of electronic V13_CIRCUITS & V12_CIRCUITS map to accurate 3D models (including Colpitts/Hartley/Wien/Op-Amp/RLC/7805/PCB)
  for (const [q, expectedId] of [
    ['Colpitts Oscillator', 'm3d_lc_oscillator'],
    ['Hartley Oscillator', 'm3d_lc_oscillator'],
    ['Wien Bridge Oscillator', 'm3d_rc_oscillator'],
    ['RC Phase Shift Oscillator', 'm3d_rc_oscillator'],
    ['Op-Amp Inverting Amplifier', 'm3d_opamp_amp'],
    ['Series RLC', 'm3d_rlc_series'],
    ['IC 7805', 'm3d_voltage_reg'],
    ['PCB Stack-Up', 'm3d_pcb_stackup'],
    ['AM Amplitude Modulator', 'm3d_em_wave'],
    ['nand universal', 'm3d_logic_gate'],
  ]) {
    const res = sandbox.__topicStudioSearchAll(q);
    assert.ok(res.models.length > 0, `Expected 3D model for "${q}"`);
    assert.equal(res.models[0].model.model_id, expectedId, `Expected ${expectedId} for "${q}"`);
  }
  sandbox.topicStudioSearch('Colpitts Oscillator', 'tsInlineResults');
  const colpittsHtml = makeEl('tsInlineResults').innerHTML;
  assert.equal(colpittsHtml.includes('m3d_lc_oscillator'), true);
  assert.equal(colpittsHtml.includes('Full 3D Circuit Assembly'), true);
  assert.equal(colpittsHtml.includes('No physical 3D simulation exists'), false);

  // Verify Colpitts 2D schematic physics fixes (C_c DC block, C_b DC block, R_E||C_E, C_out->V_out, grounded C2-C1 midpoint, NPN arrow) + 3D legend & autoRot defaults
  const colpittsSvg = String(sandbox.V13_CIRCUITS.ckt_colpitts_osc.svg || '');
  assert.equal(colpittsSvg.includes('C_c'), true, 'Colpitts SVG must isolate +V_CC from tank via C_c');
  assert.equal(colpittsSvg.includes('C_b'), true, 'Colpitts SVG must block DC bias via C_b');
  assert.equal(colpittsSvg.includes('C_E'), true, 'Colpitts SVG must include emitter bypass capacitor C_E');
  assert.equal(colpittsSvg.includes('C_out'), true, 'Colpitts SVG must include output coupling capacitor C_out');
  assert.equal(colpittsSvg.includes('Midpoint = GND'), true, 'Colpitts SVG must ground C2-C1 midpoint for 180° phase flip');
  assert.equal(colpittsSvg.includes('polygon points="254,130'), true, 'Colpitts SVG must draw NPN emitter arrow');
  const hartleySvg = String(sandbox.V13_CIRCUITS.ckt_hartley_osc.svg || '');
  assert.equal(hartleySvg.includes('C_c') && hartleySvg.includes('C_b') && hartleySvg.includes('C_out'), true, 'Hartley SVG must include C_c, C_b, C_out');
  assert.equal(hartleySvg.includes('polygon points="254,130'), true, 'Hartley SVG must draw NPN emitter arrow');
  assert.equal(src02.includes('function addTag('), true, 'createScene must define addTag for 3D labels');
  assert.equal(src02.includes("['v13-dot-g', '180° Feedback Tap']"), true, 'Colpitts 3D legend must use emerald dot matching feedback wire');
  assert.equal(fs.readFileSync(path.join(ROOT, 'assets/styles.css'), 'utf8').includes('.v13-dot-g'), true, 'styles.css must define .v13-dot-g');

  // Verify zero-input guard on V20_SIMS (no raw NaN/Infinity), strict XML '&amp;' on ckt_verilog_flow, and v13OpenSim mapping
  assert.equal(sandbox.V13_CIRCUITS.ckt_verilog_flow.svg.includes('Ports &amp; timing'), true, 'ckt_verilog_flow must escape & as &amp;');
  assert.equal(sandbox.V13_CIRCUITS.ckt_verilog_flow.svg.includes('Place &amp; Route'), true, 'ckt_verilog_flow must escape & as &amp;');
  const src03 = fs.readFileSync(path.join(ROOT, 'assets/modules/03-v13-v14-ui.js'), 'utf8');
  assert.equal(src03.includes("ic555: '555_astable'") && src03.includes("fiber: 'ofc_tir'"), true, 'v13OpenSim must map ic555 & fiber to real v8 sim IDs');
  const rlcOut = makeEl('sim_rlc_zero_out');
  makeEl('sim_rlc_zero_R').value = '0'; makeEl('sim_rlc_zero_L').value = '0'; makeEl('sim_rlc_zero_C').value = '0';
  sandbox.v20Sim('sim_rlc_zero', 'rlc');
  assert.equal(/\b(NaN|Infinity)\b/.test(rlcOut.innerHTML), false, 'v20Sim must never leak NaN or Infinity on zero inputs');

  // Verify Sigma-Delta ADC matches curated textbook lesson with ZERO Star-Delta/threePhase pollution & ZERO misleading op-amp 3D
  assert.ok(sandbox.V13_CIRCUITS.ckt_sigma_delta_adc && sandbox.V13_CIRCUITS.ckt_sigma_delta_adc.svg.includes('<svg'));
  sandbox.topicStudioSearch('Sigma-Delta Analog-to-Digital Converter', 'tsInlineResults');
  const sdHtml = makeEl('tsInlineResults').innerHTML;
  assert.ok(sdHtml.includes('Sigma-Delta (ΔΣ) Analog-to-Digital Converter'), 'Sigma-Delta ADC must match curated textbook lesson');
  assert.ok(sdHtml.includes('Decimation LPF') && sdHtml.includes('SQNR'), 'Sigma-Delta ADC must include full noise-shaping schematic & SQNR formula');
  assert.equal(/three[- ]?phase|V_L = √3|Star: V_L/i.test(sdHtml), false, 'Sigma-Delta ADC must NEVER render 3-phase Star-Delta diagram/wave');
  assert.equal(sdHtml.includes('data-model-id="m3d_opamp_amp"'), false, 'Sigma-Delta ADC must NOT falsely show an Inverting Op-Amp as Full 3D Circuit Assembly');
  assert.equal(sdHtml.includes('m3d_sigma_delta_adc'), true, 'Sigma-Delta ADC must render its dedicated full-circuit 3D model m3d_sigma_delta_adc');
  assert.equal(sandbox.V20_branchKey('ts_auto_delta_sigma_modulation'), 'auto', 'Auto-learned topics must not fall into ee V20 rules');

  // Verify Logarithmic Amplifier & Antilogarithmic Amplifier built-in local matches + SVG + 3D link
  assert.ok(sandbox.V13_CIRCUITS.ckt_log_amp && sandbox.V13_CIRCUITS.ckt_log_amp.svg.includes('<svg'));
  assert.ok(sandbox.V13_CIRCUITS.ckt_antilog_amp && sandbox.V13_CIRCUITS.ckt_antilog_amp.svg.includes('<svg'));
  const logRes = sandbox.__topicStudioSearchAll('Logarithmic Amplifier');
  assert.ok(logRes.topics.length >= 1 && /logarithmic/i.test(logRes.topics[0].sec.title), 'Logarithmic Amplifier must match locally');
  assert.ok(logRes.topics[0].sec.svgRaw.includes('<svg'), 'Logarithmic Amplifier must include schematic SVG');
  assert.ok(logRes.models.some((x) => x.model && x.model.model_id === 'm3d_opamp_amp'), 'Logarithmic Amplifier must link m3d_opamp_amp 3D model');
  const antiRes = sandbox.__topicStudioSearchAll('Antilogarithmic Amplifier');
  assert.ok(antiRes.topics.length >= 1 && /antilogarithmic/i.test(antiRes.topics[0].sec.title), 'Antilogarithmic Amplifier must match locally');

  // Verify client permanent auto-learn store (save -> sanitize SVG -> instant local search -> remove)
  const savedItem = sandbox.__topicStudioSaveLearned({
    slug: 'sallen_key_filter',
    title: 'Sallen-Key Low-Pass Filter',
    code: 'ANALOG',
    courseName: 'Active Filters',
    branch: 'EC',
    unitTitle: 'Second-Order Active Filters',
    why: 'Sharp -40 dB/dec roll-off using a single op-amp.',
    body: 'Non-inverting unity-gain op-amp topology with two resistors and two capacitors.',
    formula: 'f_c = 1 / (2π√(R₁R₂C₁C₂))',
    modelHint: 'm3d_opamp_amp',
    svg: '<svg viewBox="0 0 640 220" onload="alert(1)"><script>alert(2)</script><rect width="640" height="220" fill="#0f172a"/><text x="20" y="30">A & B</text></svg>'
  }, 'local');
  assert.ok(savedItem && savedItem.sec.isLearned === true, 'Saved auto-learned topic must be flagged isLearned');
  assert.equal(/<script|onload/i.test(savedItem.sec.svgRaw), false, 'Client auto-learn SVG sanitizer must strip script & event handlers');
  assert.equal(savedItem.sec.svgRaw.includes('A &amp; B'), true, 'Client auto-learn SVG sanitizer must escape bare &');
  const skRes = sandbox.__topicStudioSearchAll('Sallen-Key Low-Pass Filter');
  assert.ok(skRes.topics.length >= 1 && skRes.topics[0].sec.isLearned === true, 'Auto-learned topic must immediately return on local search');
  assert.ok(skRes.models.some((x) => x.model && x.model.model_id === 'm3d_opamp_amp'), 'Auto-learned modelHint must attach matching 3D model');
  assert.ok(sandbox.V13_CIRCUITS.ckt_auto_sallen_key_filter, 'Auto-learned SVG must register in V13_CIRCUITS');
  sandbox.__topicStudioRemoveLearned('sallen_key_filter');
  assert.equal(sandbox.V13_CIRCUITS.ckt_auto_sallen_key_filter, undefined, 'Removing auto-learned topic must clean V13_CIRCUITS');
});

test('api/learn validates origin, methods, sanitizes SVGs/entries, and serves persistent cache hits', async () => {
  const learn = require(path.join(ROOT, 'api/learn.js'));
  learn._internal.reset();

  const dirtySvg = '<svg viewBox="0 0 600 200" onclick="xss()"><script>bad()</script><foreignObject><div/></foreignObject><style>body{}</style><use href="https://evil.test/x"/><rect width="600" height="200" fill="url(https://evil.test/bg)"/><text>R & C</text></svg>';
  const cleanSvg = learn._internal.sanitizeSvg(dirtySvg);
  assert.ok(cleanSvg.startsWith('<svg') && cleanSvg.endsWith('</svg>'));
  assert.equal(/<script|<foreignObject|<style|<use|onclick|evil\.test|javascript:/i.test(cleanSvg), false, 'api/learn sanitizeSvg must strip active/external SVG content');
  assert.equal(cleanSvg.includes('R &amp; C'), true, 'api/learn sanitizeSvg must escape bare &');

  const parsed = learn._internal.extractJsonObject('Here you go:\n```json\n{"title":"Gyrator","body":"Simulates inductance."}\n```');
  assert.equal(parsed && parsed.title, 'Gyrator');
  assert.equal(learn._internal.extractJsonObject('not json at all'), null);

  const sanitized = learn._internal.sanitizeEntry({
    title: 'Gyrator Circuit',
    body: 'Op-amp impedance converter simulating an inductor.',
    modelHint: 'evil_model_id',
    sourceUrl: 'https://evil.example.com/bad',
    svg: dirtySvg
  }, 'Gyrator');
  assert.equal(sanitized.modelHint, '', 'api/learn must reject unknown modelHint');
  assert.equal(sanitized.sourceUrl, '', 'api/learn must restrict sourceUrl to en.wikipedia.org');

  const makeRes = () => {
    const out = { statusCode: 200, headers: {}, body: null };
    return {
      out,
      setHeader(k, v) { out.headers[k.toLowerCase()] = v; },
      status(code) { out.statusCode = code; return this; },
      json(obj) { out.body = obj; return this; },
      end() { return this; }
    };
  };

  let r = makeRes();
  await learn({ method: 'OPTIONS', headers: { origin: 'https://tg-sbtet-c24-ece-tracker.vercel.app' } }, r);
  assert.equal(r.out.statusCode, 204);

  r = makeRes();
  await learn({ method: 'GET', headers: { origin: 'https://evil.attacker.com' }, query: { q: 'Gyrator' } }, r);
  assert.equal(r.out.statusCode, 403);

  r = makeRes();
  await learn({ method: 'DELETE', headers: {}, query: {} }, r);
  assert.equal(r.out.statusCode, 405);

  r = makeRes();
  await learn({ method: 'GET', headers: {}, query: {} }, r);
  assert.equal(r.out.statusCode, 400);

  r = makeRes();
  await learn({ method: 'GET', headers: {}, query: { q: 'Cascode Amplifier' } }, r);
  assert.equal(r.out.statusCode, 404);
  assert.equal(r.out.body.found, false);

  learn._internal.seed({
    title: 'Cascode Amplifier',
    body: 'Common-emitter stage driving a common-base stage to eliminate Miller capacitance.',
    formula: 'A_v ≈ −g_m · R_L',
    modelHint: 'm3d_bjt_npn'
  });

  r = makeRes();
  await learn({ method: 'GET', headers: { origin: 'https://tg-sbtet-c24-ece-tracker.vercel.app' }, query: { q: 'Cascode Amplifier' } }, r);
  assert.equal(r.out.statusCode, 200);
  assert.equal(r.out.body.found, true);
  assert.equal(r.out.body.cached, true);
  assert.equal(r.out.body.entry.title, 'Cascode Amplifier');
  assert.equal(r.out.headers['access-control-allow-origin'], 'https://tg-sbtet-c24-ece-tracker.vercel.app');

  // Verify Sigma-Delta Analog-to-Digital Converter resolves via Wikipedia Search API -> Delta-sigma modulation
  // even when direct slug 404s and legacy Pollinations AI returns 500!
  const origFetch = global.fetch;
  try {
    global.fetch = async (url) => {
      const u = String(url);
      if (u.includes('text.pollinations.ai')) return { ok: false, status: 500, headers: { get: () => 'text/plain' }, text: async () => 'deprecated' };
      if (u.includes('/page/summary/Sigma-Delta')) return { ok: false, status: 404, json: async () => ({}) };
      if (u.includes('list=search')) {
        return { ok: true, status: 200, json: async () => ({ query: { search: [{ title: 'Delta-sigma modulation' }] } }) };
      }
      if (u.includes('/page/summary/Delta-sigma_modulation')) {
        return {
          ok: true, status: 200,
          json: async () => ({
            type: 'standard',
            title: 'Delta-sigma modulation',
            description: 'oversampling method for encoding analog signals',
            extract: 'Delta-sigma modulation encodes analog signals into high-rate low-bit-depth streams used in ADCs and DACs.',
            content_urls: { desktop: { page: 'https://en.wikipedia.org/wiki/Delta-sigma_modulation' } }
          })
        };
      }
      if (u.includes('prop=extracts')) {
        return {
          ok: true, status: 200,
          json: async () => ({
            query: {
              pages: {
                '1': {
                  extract: 'Delta-sigma (or sigma-delta) modulation is an oversampling method for encoding analog signals into low bit depth digital signals as part of delta-sigma analog-to-digital converters (ADCs).\n\nIt uses a negative feedback loop with an integrator and 1-bit quantizer to shape quantization noise into higher frequencies above the signal band. A digital decimation low-pass filter then removes high-frequency noise to output high-resolution multi-bit PCM data.'
                }
              }
            }
          })
        };
      }
      if (u.includes('api.duckduckgo.com')) return { ok: true, status: 200, json: async () => ({ AbstractText: '' }) };
      return { ok: false, status: 404, json: async () => ({}) };
    };

    r = makeRes();
    await learn({
      method: 'POST',
      headers: { origin: 'https://tg-sbtet-c24-ece-tracker.vercel.app' },
      body: JSON.stringify({ query: 'Sigma-Delta Analog-to-Digital Converter' })
    }, r);
    assert.equal(r.out.statusCode, 200, 'Sigma-Delta ADC must succeed via Wikipedia Search fallback');
    assert.equal(r.out.body.ok, true);
    assert.equal(r.out.body.entry.title, 'Delta-sigma modulation');
    assert.equal(r.out.body.entry.provider, 'wikipedia');
    assert.equal(r.out.body.entry.sourceUrl, 'https://en.wikipedia.org/wiki/Delta-sigma_modulation');
    assert.equal(r.out.body.entry.modelHint, 'm3d_sigma_delta_adc', 'api/learn must attach dedicated m3d_sigma_delta_adc 3D model to Sigma-Delta ADC');
    assert.ok(r.out.body.entry.svg.includes('<svg') && r.out.body.entry.svg.includes('Decimation LPF'), 'must build Sigma-Delta block diagram');
    assert.equal(/&(?!amp;|lt;|gt;|quot;|apos;|#\d+;|#x[0-9a-fA-F]+;)/.test(r.out.body.entry.svg), false, 'generated SVG must escape bare &');
    assert.ok(r.out.body.entry.table && r.out.body.entry.table.rows.length >= 2, 'must extract key-point table');

    // Second lookup must return cached hit instantly!
    r = makeRes();
    await learn({ method: 'GET', headers: {}, query: { q: 'Sigma-Delta Analog-to-Digital Converter' } }, r);
    assert.equal(r.out.statusCode, 200);
    assert.equal(r.out.body.found, true);
    assert.equal(r.out.body.cached, true);
  } finally {
    global.fetch = origFetch;
  }

  learn._internal.reset();
});
