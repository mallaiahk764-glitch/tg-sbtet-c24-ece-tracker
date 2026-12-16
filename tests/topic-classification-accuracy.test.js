'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const ROOT = path.resolve(__dirname, '..');

function makeStorage() {
  const m = new Map();
  return {
    getItem: (k) => (m.has(k) ? m.get(k) : null),
    setItem: (k, v) => { m.set(k, String(v)); },
    removeItem: (k) => { m.delete(k); },
    clear: () => { m.clear(); }
  };
}

function makeFakeElement(id = '', tag = 'div') {
  const attrs = {};
  return {
    id,
    tagName: tag.toUpperCase(),
    style: { setProperty() {}, removeProperty() {}, getPropertyValue() { return ''; } },
    dataset: {},
    className: '',
    classList: {
      _s: new Set(),
      add(...cs) { cs.forEach((c) => this._s.add(c)); },
      remove(...cs) { cs.forEach((c) => this._s.delete(c)); },
      toggle(c, f) {
        const on = f === undefined ? !this._s.has(c) : !!f;
        if (on) this._s.add(c); else this._s.delete(c);
        return on;
      },
      contains(c) { return this._s.has(c); }
    },
    innerHTML: '',
    textContent: '',
    value: '',
    checked: false,
    children: [],
    appendChild(c) { this.children.push(c); return c; },
    insertBefore(c) { this.children.push(c); return c; },
    removeChild() {},
    remove() {},
    setAttribute(k, v) { attrs[k] = String(v); },
    getAttribute(k) { return Object.prototype.hasOwnProperty.call(attrs, k) ? attrs[k] : null; },
    removeAttribute(k) { delete attrs[k]; },
    addEventListener() {},
    removeEventListener() {},
    dispatchEvent() {},
    focus() {},
    blur() {},
    click() {},
    scrollIntoView() {},
    closest() { return null; },
    contains() { return false; },
    getBoundingClientRect() { return { width: 640, height: 360, top: 0, left: 0, right: 640, bottom: 360 }; },
    querySelector() { return null; },
    querySelectorAll() { return []; },
    getContext() { return null; }
  };
}

function bootApp() {
  const els = new Map();
  const getEl = (id) => {
    if (!els.has(id)) els.set(id, makeFakeElement(id));
    return els.get(id);
  };
  ['tsInlineResults', 'tsHomeInput', 'tsSearchBtn', 'tsIntelHost', 'menuBtn'].forEach(getEl);
  let booting = true;
  const ctx = {
    console,
    setTimeout: () => 0,
    clearTimeout() {},
    setInterval: () => 0,
    clearInterval() {},
    requestAnimationFrame: () => 0,
    cancelAnimationFrame() {},
    matchMedia: () => ({ matches: false, addEventListener() {}, removeEventListener() {} }),
    localStorage: makeStorage(),
    sessionStorage: makeStorage(),
    location: { href: 'https://example.test/', pathname: '/', search: '', hash: '', origin: 'https://example.test' },
    history: { state: null, pushState() {}, replaceState() {} },
    navigator: { userAgent: 'node-test', clipboard: { writeText: async () => {} } },
    addEventListener() {},
    removeEventListener() {},
    fetch: async () => ({ ok: false, status: 404, json: async () => ({}), text: async () => '' }),
    URL, URLSearchParams, AbortController, Date, Math, JSON, RegExp,
    Object, Array, String, Number, Boolean, Error, Map, Set, Promise,
    MutationObserver: function () { this.observe = () => {}; this.disconnect = () => {}; },
    IntersectionObserver: function () { this.observe = () => {}; this.disconnect = () => {}; },
    ResizeObserver: function () { this.observe = () => {}; this.disconnect = () => {}; },
    document: {
      readyState: 'complete',
      documentElement: makeFakeElement('html', 'html'),
      head: makeFakeElement('head', 'head'),
      body: makeFakeElement('body', 'body'),
      getElementById: (id) => (booting ? getEl(id) : (els.has(id) ? els.get(id) : null)),
      querySelector: () => null,
      querySelectorAll: () => [],
      createElement: (tag) => makeFakeElement('', tag),
      createTextNode: (t) => ({ textContent: String(t) }),
      createDocumentFragment: () => makeFakeElement('', 'frag'),
      addEventListener() {},
      removeEventListener() {}
    }
  };
  ctx.window = ctx;
  ctx.globalThis = ctx;
  ctx.self = ctx;
  vm.createContext(ctx);
  for (const f of [
    'assets/data/core-data.js',
    'assets/data/v6-data.js',
    'assets/data/v11-official-syllabus.js',
    'assets/data/v11-v12-svgs.js',
    'assets/data/v19-ec.js',
    'assets/data/v19-meta.js',
    'assets/data/v20-data.js',
    'assets/modules/00-events.js',
    'assets/modules/01-core.js',
    'assets/modules/02-v13-circuits-3d.js',
    'assets/modules/03-v13-v14-ui.js',
    'assets/modules/04-v16-v21-engines.js',
    'assets/modules/05-topic-studio.js',
    'assets/modules/06-topic-studio-pro.js',
    'assets/modules/07-topic-studio-extras.js'
  ]) {
    vm.runInContext(fs.readFileSync(path.join(ROOT, f), 'utf8'), ctx, { filename: f });
  }
  booting = false;
  return { ctx, getEl };
}

function attr(html, name) {
  const m = String(html || '').match(new RegExp(`${name}="([^"]+)"`));
  return m ? m[1] : '';
}

function figBadges(html) {
  return [...String(html || '').matchAll(/class="ts-fig-badge[^"]*">([^<]+)</g)].map((m) => m[1]);
}

test('Active Noise Cancellation & Digital Filter stay honest (no fabricated schematics, no wrong 3D)', () => {
  const learn = require(path.join(ROOT, 'api/learn.js'));
  const { ctx, getEl } = bootApp();

  // Offline local search must not leak passive RC filters or unrelated circuits
  for (const q of ['Active Noise Cancellation Circuit', 'Active Noise Cancellation', 'Digital Filter', 'Adaptive Filter']) {
    const res = ctx.__topicStudioSearchAll(q);
    assert.equal(res.topics.length, 0, `${q}: must not match unrelated local topics`);
    assert.equal(res.models.length, 0, `${q}: must not attach unrelated 3D model`);
  }
  assert.equal(ctx.__topicStudioIsModelAllowed('m3d_rc_filter', 'Digital Filter'), false);
  assert.equal(ctx.__topicStudioIsModelAllowed('m3d_rc_filter', 'Active Noise Cancellation Circuit'), false);
  assert.equal(ctx.__topicStudioIsModelAllowed('m3d_opamp_amp', 'Active Noise Cancellation Circuit'), false);

  // Server classification, modelHint suppression & conceptual block SVG honesty
  const ancCls = learn._internal.classifyTopicServer('Active Noise Cancellation Circuit', 'Active noise control');
  assert.equal(ancCls.topicClass, 'system_or_application');
  assert.equal(ancCls.diagramType, 'conceptual_block');
  assert.match(ancCls.architectureNote, /analog/i);
  assert.match(ancCls.architectureNote, /digital|DSP|LMS/i);
  assert.match(ancCls.needsInfo, /analog vs digital/i);
  assert.equal(learn._internal.guessModelHint('Active Noise Cancellation Circuit'), '');
  const ancSvg = learn._internal.buildConceptualBlockSvg('Active Noise Cancellation', 'Active Noise Cancellation Circuit');
  assert.match(ancSvg, /Not a complete schematic/i);
  assert.match(ancSvg, /Error Mic Residual Noise Feedback/i);

  assert.equal(learn._internal.guessModelHint('Digital Filter'), '');
  const dfSvg = learn._internal.buildConceptualBlockSvg('Digital Filter', 'Digital Filter FIR IIR');
  assert.match(dfSvg, /Not a Passive RC Schematic/i);

  // Client renders auto-learned ANC honestly with Conceptual Block Diagram badge & unavailable 3D
  const ancEntry = learn._internal.sanitizeEntry({
    slug: 'active-noise-cancellation-circuit',
    title: 'Active Noise Cancellation',
    why: 'Reduces ambient noise using destructive interference.',
    body: 'Uses a reference mic and anti-noise speaker; analog or digital DSP/LMS architectures exist.',
    svg: ancSvg,
    modelHint: 'm3d_rc_filter', // simulate a rogue AI modelHint; client must block it
    sourceUrl: 'https://en.wikipedia.org/wiki/Active_noise_control',
    provider: 'wikipedia'
  }, 'Active Noise Cancellation Circuit');
  assert.ok(ancEntry);
  ctx.__topicStudioSaveLearned(ancEntry, 'local');
  ctx.topicStudioSearch('Active Noise Cancellation Circuit', 'tsInlineResults');
  const html = getEl('tsInlineResults').innerHTML;
  assert.equal(attr(html, 'data-topic-class'), 'system_or_application');
  assert.equal(attr(html, 'data-diagram-kind'), 'conceptual_block');
  assert.equal(attr(html, 'data-bundle-valid'), 'true');
  assert.deepEqual(figBadges(html), ['Conceptual Block Diagram']);
  assert.match(html, /ts-class-bar/);
  assert.match(html, /Needed for a full electrical schematic/i);
  assert.match(html, /No physical 3D simulation exists/);
  assert.equal(html.includes('m3d_rc_filter'), false, 'client must strip disallowed modelHint from auto-learned ANC');
  assert.equal(html.includes('Vector Schematic'), false);
  ctx.__topicStudioRemoveLearned('active-noise-cancellation-circuit');
});

test('specific circuits, circuit families, systems, and 3D scope notes are classified accurately', () => {
  const { ctx, getEl } = bootApp();

  // Op-Amp Instrumentation Amplifier: true 3-op-amp schematic, honest unavailable 3D
  ctx.topicStudioSearch('Op-Amp Instrumentation Amplifier', 'tsInlineResults');
  let html = getEl('tsInlineResults').innerHTML;
  assert.equal(attr(html, 'data-topic-class'), 'specific_circuit');
  assert.equal(attr(html, 'data-diagram-kind'), 'schematic');
  assert.equal(attr(html, 'data-bundle-valid'), 'true');
  assert.deepEqual(figBadges(html), ['Vector Schematic']);
  assert.match(html, /3-Op-Amp Instrumentation Amplifier/);
  assert.match(html, /No physical 3D simulation exists/);

  // Astable Multivibrator (family) vs IC 555 Astable Multivibrator (specific)
  ctx.topicStudioSearch('Astable Multivibrator', 'tsInlineResults');
  html = getEl('tsInlineResults').innerHTML;
  assert.equal(attr(html, 'data-topic-class'), 'circuit_family');
  assert.equal(attr(html, 'data-bundle-valid'), 'true');
  assert.match(html, /two-transistor BJT astable/i);

  ctx.topicStudioSearch('IC 555 Astable Multivibrator', 'tsInlineResults');
  html = getEl('tsInlineResults').innerHTML;
  assert.equal(attr(html, 'data-topic-class'), 'specific_circuit');
  assert.equal(attr(html, 'data-bundle-valid'), 'true');

  // SCR: must NEVER match m3d_crt_tube via substring "screen"
  const scrRes = ctx.__topicStudioSearchAll('SCR');
  assert.deepEqual(Array.from(scrRes.models, (m) => m.model.model_id), ['m3d_scr']);

  // Rectifiers: single-phase bridge must never match 3-phase M3/B6; family lists options
  const fwbRes = ctx.__topicStudioSearchAll('Full-Wave Bridge Rectifier');
  assert.equal(/Three-Phase|M3|B6/i.test(fwbRes.topics[0].sec.title), false, 'single-phase bridge must not pick 3-phase M3/B6 lesson');
  ctx.topicStudioSearch('Full-Wave Bridge Rectifier', 'tsInlineResults');
  html = getEl('tsInlineResults').innerHTML;
  assert.equal(attr(html, 'data-topic-class'), 'specific_circuit');
  assert.equal(attr(html, 'data-bundle-valid'), 'true');
  assert.match(html, /class="v21-page" data-kind="rectifierFW"/);

  ctx.topicStudioSearch('Half-Wave Rectifier', 'tsInlineResults');
  html = getEl('tsInlineResults').innerHTML;
  assert.equal(attr(html, 'data-topic-class'), 'specific_circuit');
  assert.equal(attr(html, 'data-bundle-valid'), 'true');
  assert.match(html, /class="v21-page" data-kind="rectifierHW"/);

  ctx.topicStudioSearch('Rectifier', 'tsInlineResults');
  html = getEl('tsInlineResults').innerHTML;
  assert.equal(attr(html, 'data-topic-class'), 'circuit_family');

  // Family searches must NOT leak unrelated 3D models (bridge_rect/waveguide on Filter, heatsink on Amplifier, shm on Oscillator)
  assert.deepEqual(Array.from(ctx.__topicStudioSearchAll('Filter').models, (m) => m.model.model_id), ['m3d_rc_filter']);
  assert.deepEqual(Array.from(ctx.__topicStudioSearchAll('Amplifier').models, (m) => m.model.model_id), ['m3d_opamp_amp']);
  assert.equal(Array.from(ctx.__topicStudioSearchAll('Oscillator').models, (m) => m.model.model_id).includes('m3d_shm'), false);
  // Precision Rectifier must not attach bare PN-junction diode 3D model
  assert.equal(Array.from(ctx.__topicStudioSearchAll('Precision Rectifier').models, (m) => m.model.model_id).includes('m3d_pn_junction'), false);
  // Prior EC searches boosting branchScore must never promote weak summary hit "Audio Amplifier" above threshold
  for (const prevQ of ['SCR', 'MOSFET', 'BJT', 'Rectifier', 'Op-Amp', 'Filter', 'Oscillator', 'PLL', 'Radar', '8051']) {
    ctx.topicStudioSearch(prevQ, 'tsInlineResults');
  }
  assert.equal(ctx.__topicStudioSearchAll('Audio Amplifier').topics.length, 0, 'branch affinity must not fabricate Audio Amplifier summary hit');

  // System / block-diagram topics must NEVER be labeled "Vector Schematic" or "Schematic Diagram"
  for (const sysQ of ['PID Controller', 'Phase-Locked Loop', 'Superheterodyne Receiver', 'Feedback Control System', 'Sigma-Delta ADC']) {
    ctx.topicStudioSearch(sysQ, 'tsInlineResults');
    html = getEl('tsInlineResults').innerHTML;
    assert.equal(attr(html, 'data-diagram-kind'), 'block_diagram', `${sysQ}: must be block_diagram`);
    assert.equal(attr(html, 'data-bundle-valid'), 'true', `${sysQ}: bundle must validate`);
    assert.equal(figBadges(html).some((b) => /Vector Schematic|Schematic Diagram/.test(b)), false, `${sysQ}: must not claim Vector/Schematic Diagram`);
    assert.ok(figBadges(html).includes('Conceptual Block Diagram'), `${sysQ}: must badge Conceptual Block Diagram`);
  }

  // Feedback Control System must not pick Feedback Amplifiers
  const fcsTop = ctx.__topicStudioSearchAll('Feedback Control System').topics[0];
  assert.equal(/Feedback Amplifiers/i.test(fcsTop.sec.title), false);
  ctx.topicStudioSearch('PID Controller', 'tsInlineResults');
  assert.match(getEl('tsInlineResults').innerHTML, /Conceptual 3D Visualization:/);
  ctx.topicStudioSearch('Phase-Locked Loop', 'tsInlineResults');
  assert.match(getEl('tsInlineResults').innerHTML, /No physical 3D simulation exists/);
  ctx.topicStudioSearch('Superheterodyne Receiver', 'tsInlineResults');
  assert.match(getEl('tsInlineResults').innerHTML, /No physical 3D simulation exists/);
});

test('global horizontal navigation strip CSS & topbar pill mounting prevent sticky overlap', () => {
  const css = fs.readFileSync(path.join(ROOT, 'assets/styles.css'), 'utf8');
  const uiJs = fs.readFileSync(path.join(ROOT, 'assets/modules/03-v13-v14-ui.js'), 'utf8');

  // .t4-ctx-bar must never pin at top:0 above .topbar (z-index 35 over 30)
  const ctxBarLine = css.split('\n').find((l) => l.startsWith('.t4-ctx-bar{'));
  assert.ok(ctxBarLine, '.t4-ctx-bar rule must exist');
  assert.equal(/position:\s*sticky/.test(ctxBarLine), false, '.t4-ctx-bar must not collide with sticky .topbar');
  assert.match(ctxBarLine, /position:\s*relative/);

  // Simple Mode must hide injected legacy topbar pills and clear mobile bottom padding
  assert.match(css, /body\.ts-simple-mode\s+#v13AiPill/);
  assert.match(css, /body\.ts-simple-mode\s+#v13SimplePill/);
  assert.match(css, /html\s*\{\s*scroll-padding-top:\s*\d+px/);
  assert.match(css, /\.ts-step,\s*\.ts-res-head,\s*\.tab-panel\s*\{\s*scroll-margin-top:\s*\d+px/);
  assert.match(css, /body\.ts-simple-mode\s*\{\s*padding-bottom:\s*0\s*!important/);

  // Legacy topbar pills must target .topbar-actions before falling back to .topbar
  assert.match(uiJs, /querySelector\('\.topbar-right'\)\s*\|\|\s*document\.querySelector\('\.topbar-actions'\)/);
});
