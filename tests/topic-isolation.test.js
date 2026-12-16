'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const ROOT = path.resolve(__dirname, '..');

function makeStorage() {
  const map = new Map();
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => { map.set(k, String(v)); },
    removeItem: (k) => { map.delete(k); },
    clear: () => { map.clear(); }
  };
}

function makeFakeElement(id = '', tag = 'div') {
  const attrs = {};
  const listeners = new Map();
  const el = {
    id,
    tagName: tag.toUpperCase(),
    style: {
      setProperty() {},
      removeProperty() {},
      getPropertyValue() { return ''; }
    },
    dataset: {},
    className: '',
    classList: {
      _set: new Set(),
      add(...cs) { cs.forEach((c) => this._set.add(c)); },
      remove(...cs) { cs.forEach((c) => this._set.delete(c)); },
      toggle(c, force) {
        if (force === true) { this._set.add(c); return true; }
        if (force === false) { this._set.delete(c); return false; }
        if (this._set.has(c)) { this._set.delete(c); return false; }
        this._set.add(c); return true;
      },
      contains(c) { return this._set.has(c); }
    },
    innerHTML: '',
    textContent: '',
    value: '',
    width: 640,
    height: 360,
    children: [],
    parentNode: null,
    isConnected: true,
    firstChild: null,
    nextSibling: null,
    appendChild(child) {
      this.children.push(child);
      child.parentNode = this;
      this.firstChild = this.children[0] || null;
      return child;
    },
    insertBefore(child) {
      this.children.push(child);
      child.parentNode = this;
      this.firstChild = this.children[0] || null;
      return child;
    },
    removeChild(child) {
      this.children = this.children.filter((c) => c !== child);
      this.firstChild = this.children[0] || null;
    },
    remove() { this.isConnected = false; },
    setAttribute(k, v) { attrs[k] = String(v); },
    getAttribute(k) { return Object.prototype.hasOwnProperty.call(attrs, k) ? attrs[k] : null; },
    removeAttribute(k) { delete attrs[k]; },
    addEventListener(ev, fn) {
      if (!listeners.has(ev)) listeners.set(ev, []);
      listeners.get(ev).push(fn);
    },
    removeEventListener(ev, fn) {
      if (!listeners.has(ev)) return;
      listeners.set(ev, listeners.get(ev).filter((f) => f !== fn));
    },
    dispatchEvent(ev) {
      const list = listeners.get(ev.type) || [];
      for (const fn of list) fn(ev);
    },
    getBoundingClientRect() { return { width: 640, height: 360, top: 0, left: 0 }; },
    querySelector() { return null; },
    querySelectorAll() { return []; },
    closest() { return null; },
    getContext() { return null; }
  };
  return el;
}

function createAppHarness(opts = {}) {
  const els = new Map();
  const winListeners = new Map();
  const historyCalls = [];
  const timers = new Map();
  let nextTimerId = 1;
  let rafQueue = [];

  const getEl = (id) => {
    if (!els.has(id)) els.set(id, makeFakeElement(id));
    return els.get(id);
  };

  const doc = {
    documentElement: makeFakeElement('html', 'html'),
    body: {
      appendChild() {},
      contains(node) { return !!(node && node.isConnected !== false); },
      classList: makeFakeElement('body', 'body').classList
    },
    getElementById: getEl,
    createElement: (tag) => makeFakeElement('', tag),
    querySelector: () => null,
    querySelectorAll: () => [],
    addEventListener() {},
    removeEventListener() {}
  };

  const W = {
    console,
    URL,
    URLSearchParams,
    Date,
    Math,
    JSON,
    Set,
    Map,
    RegExp,
    Object,
    Array,
    Number,
    String,
    Boolean,
    Error,
    Promise,
    AbortController: globalThis.AbortController,
    document: doc,
    localStorage: makeStorage(),
    sessionStorage: makeStorage(),
    navigator: { userAgent: 'node-test' },
    location: {
      href: opts.href || 'https://example.test/',
      origin: 'https://example.test',
      pathname: '/',
      search: opts.search || '',
      hash: ''
    },
    history: {
      pushState(state, title, url) {
        historyCalls.push({ method: 'pushState', url: String(url) });
        W.location.href = new URL(url, 'https://example.test/').href;
      },
      replaceState(state, title, url) {
        historyCalls.push({ method: 'replaceState', url: String(url) });
        W.location.href = new URL(url, 'https://example.test/').href;
      }
    },
    matchMedia: () => ({ matches: true }),
    addEventListener(ev, fn) {
      if (!winListeners.has(ev)) winListeners.set(ev, []);
      winListeners.get(ev).push(fn);
    },
    removeEventListener(ev, fn) {
      if (!winListeners.has(ev)) return;
      winListeners.set(ev, winListeners.get(ev).filter((f) => f !== fn));
    },
    listenerCount(ev) {
      return (winListeners.get(ev) || []).length;
    },
    dispatchWindowEvent(ev) {
      for (const fn of (winListeners.get(ev.type) || [])) fn(ev);
    },
    requestAnimationFrame(fn) {
      rafQueue.push(fn);
      return rafQueue.length;
    },
    cancelAnimationFrame() {},
    setTimeout(fn, ms) {
      const id = nextTimerId++;
      timers.set(id, { fn, ms });
      return id;
    },
    clearTimeout(id) {
      timers.delete(id);
    },
    setInterval(fn) {
      const id = nextTimerId++;
      timers.set(id, { fn, interval: true });
      return id;
    },
    clearInterval(id) {
      timers.delete(id);
    },
    fetch: opts.fetch || (async () => ({ ok: false, status: 404, json: async () => ({}) }))
  };
  W.window = W;
  W.globalThis = W;

  const files = [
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
    'assets/modules/06-topic-studio-pro.js'
  ];
  for (const rel of files) {
    vm.runInNewContext(fs.readFileSync(path.join(ROOT, rel), 'utf8'), W, { filename: rel });
  }

  return {
    W,
    els,
    getEl,
    historyCalls,
    timers,
    flushTimers() {
      const pending = Array.from(timers.entries());
      timers.clear();
      for (const [, t] of pending) t.fn();
    },
    flushRaf() {
      const pending = rafQueue.slice();
      rafQueue = [];
      for (const fn of pending) fn();
    }
  };
}

function extractStageId(html) {
  const m = String(html || '').match(/id="(ts3dStage_[^"]+)"/);
  return m ? m[1] : '';
}

function extractAttr(html, name) {
  const m = String(html || '').match(new RegExp(name + '="([^"]*)"'));
  return m ? m[1] : '';
}

function extractV21Kind(html) {
  const m = String(html || '').match(/class="v21-page" data-kind="([^"]+)"/);
  return m ? m[1] : '';
}

function extractFigCaption(html) {
  const m = String(html || '').match(/<figcaption>([^<]+)<\/figcaption>/);
  return m ? m[1] : '';
}

test('sequential topic isolation: zero cross-topic schematic, V21, 3D, calculator, or wave leakage', () => {
  const h = createAppHarness();
  const cases = [
    { q: 'Astable Multivibrator', v21: 'timer555', figRe: /555 Astable/i, m3d: 'm3d_ic_dip8', calc: '', wave: '' },
    { q: 'SCR', v21: '', figRe: /SCR Controlled Rectifier/i, m3d: 'm3d_scr', calc: '', wave: '' },
    { q: 'Rectifier', v21: 'rectifierFW', figRe: /Rectifier/i, m3d: 'm3d_bridge_rect', calc: 'rectifier', wave: 'rectifier' },
    { q: 'Amplifier', v21: 'opampInv', figRe: /Op-Amp Inverting/i, m3d: 'm3d_opamp_amp', calc: '', wave: '' },
    { q: 'MOSFET', v21: '', figRe: /MOSFET/i, m3d: 'm3d_mosfet', calc: '', wave: '' },
    { q: 'Three-Phase Power', v21: 'threePhase', figRe: null, m3d: '', calc: '', wave: '' },
    { q: 'FM Modulation', v21: '', figRe: /AM vs FM/i, m3d: '', calc: '', wave: '' },
    { q: 'UART', v21: '', figRe: /8051/i, m3d: 'm3d_8051', calc: '', wave: '' },
    { q: 'Schmitt Trigger', v21: '', figRe: /Schmitt Trigger/i, m3d: 'm3d_opamp_amp', calc: '', wave: '' },
    { q: 'DC Motor', v21: 'dcMotor', figRe: /DC Shunt Motor/i, m3d: 'm3d_motor', calc: '', wave: '' },
    { q: 'Zener Diode', v21: 'diodeCurve', figRe: /Zener Diode/i, m3d: 'm3d_pn_junction', calc: '', wave: '' },
    { q: 'Half-Wave Rectifier', v21: 'rectifierHW', figRe: null, m3d: 'm3d_pn_junction', calc: 'rectifier', wave: 'rectifier' },
    { q: 'Full-Wave Rectifier', v21: 'rectifierFW', figRe: null, m3d: 'm3d_pn_junction', calc: 'rectifier', wave: 'rectifier' }
  ];

  const seenSearchIds = new Set();
  const seenCircuitIds = new Set();
  const seenStageIds = new Set();
  let prevSeq = 0;

  for (const c of cases) {
    h.W.topicStudioSearch(c.q, 'tsInlineResults');
    const st = h.W.__topicStudioState();
    const res = h.W.__topicStudioSearchAll(c.q);
    const html = h.getEl('tsInlineResults').innerHTML;

    assert.ok(st.searchSeq > prevSeq, `${c.q}: searchSeq must strictly increase`);
    prevSeq = st.searchSeq;
    assert.ok(!seenSearchIds.has(st.searchId), `${c.q}: searchId must be unique`);
    assert.ok(!seenCircuitIds.has(st.circuitId), `${c.q}: circuitId must be unique`);
    seenSearchIds.add(st.searchId);
    seenCircuitIds.add(st.circuitId);

    assert.equal(extractAttr(html, 'data-search-id'), st.searchId, `${c.q}: DOM data-search-id mismatch`);
    assert.equal(extractAttr(html, 'data-circuit-id'), st.circuitId, `${c.q}: DOM data-circuit-id mismatch`);
    assert.equal(extractAttr(html, 'data-search-seq'), String(st.searchSeq), `${c.q}: DOM data-search-seq mismatch`);
    assert.equal(extractV21Kind(html), c.v21, `${c.q}: unexpected V21 kind`);
    if (c.figRe) {
      assert.match(extractFigCaption(html), c.figRe, `${c.q}: wrong schematic figcaption`);
    }
    const gotM3d = (res.models[0] && res.models[0].model.model_id) || '';
    assert.equal(gotM3d, c.m3d, `${c.q}: unexpected 3D model`);
    if (gotM3d) {
      const sid = extractStageId(html);
      assert.ok(sid && !seenStageIds.has(sid), `${c.q}: 3D stageId must be unique per render`);
      seenStageIds.add(sid);
      assert.equal(extractAttr(html, 'data-model-id'), gotM3d, `${c.q}: stage data-model-id mismatch`);
    }
    assert.equal(h.W.__tsProDetectCalculator(c.q), c.calc, `${c.q}: unexpected calculator`);
    assert.equal(h.W.__tsProDetectLiveWave(c.q), c.wave, `${c.q}: unexpected live wave`);
  }
});

test('rapid multi-topic searches & reopening same topic assign unique IDs and keep only latest stage', () => {
  const h = createAppHarness();
  const ids = [];
  const stageIds = [];
  for (const q of ['SCR', 'Astable Multivibrator', 'Rectifier', 'SCR', 'SCR']) {
    h.W.topicStudioSearch(q, 'tsInlineResults');
    const st = h.W.__topicStudioState();
    ids.push(st.searchId);
    stageIds.push(st.activeStages.tsInlineResults);
    assert.ok(st.pendingTimers.length <= 1, 'pending 3D mount timers must never accumulate');
  }
  assert.equal(new Set(ids).size, 5, 'every search including repeats must get a unique searchId');
  assert.equal(new Set(stageIds).size, 5, 'every render including repeats must get a unique 3D stageId');
});

test('stale async topicStudioAutoLearn response is rejected after newer search starts', async () => {
  let resolveOld;
  const oldPromise = new Promise((r) => { resolveOld = r; });
  const h = createAppHarness({
    fetch: async (url) => {
      if (String(url).includes('old-topic') || String(url).includes('Old%20Topic')) {
        return oldPromise;
      }
      return { ok: false, status: 404, json: async () => ({ found: false }) };
    }
  });

  h.W.topicStudioSearch('Old Topic', 'tsInlineResults');
  const oldSt = h.W.__topicStudioState();
  const oldTask = h.W.topicStudioAutoLearn('Old Topic', 'tsInlineResults');

  // Switch immediately to SCR before Old Topic resolves
  h.W.topicStudioSearch('SCR', 'tsInlineResults');
  const scrSt = h.W.__topicStudioState();
  assert.ok(scrSt.searchSeq > oldSt.searchSeq);

  resolveOld({
    ok: true,
    status: 200,
    json: async () => ({
      found: true,
      requestId: oldSt.searchId,
      entry: {
        slug: 'old-topic',
        title: 'Old Topic',
        why: 'Stale summary',
        body: 'Stale body text that must never overwrite SCR.'
      }
    })
  });

  const applied = await oldTask;
  assert.equal(applied, false, 'stale autoLearn task must return false');
  assert.equal(h.W.__topicStudioState().query, 'SCR', 'active query must stay SCR');
  assert.equal(h.W.__topicStudioState().searchId, scrSt.searchId, 'searchId must stay SCR');
  assert.ok(!h.getEl('tsInlineResults').innerHTML.includes('Old Topic'), 'stale DOM must not appear');
});

test('stale async topicStudioAskAi response is rejected after switching topics', async () => {
  let resolveAi;
  const h = createAppHarness();
  h.W.v13CallFreeOnlineAi = () => new Promise((r) => { resolveAi = r; });

  h.W.topicStudioSearch('Astable Multivibrator', 'tsInlineResults');
  const aiTask = h.W.topicStudioAskAi('tsInlineResults');

  h.W.topicStudioSearch('MOSFET', 'tsInlineResults');
  resolveAi({ text: 'STALE_ASTABLE_EXPLANATION_MUST_NOT_APPEAR', provider: 'mock' });
  await aiTask;

  assert.equal(h.W.__topicStudioState().query, 'MOSFET');
  assert.ok(!h.getEl('tsInlineResults').innerHTML.includes('STALE_ASTABLE_EXPLANATION_MUST_NOT_APPEAR'));
});

test('history pushState/popstate and refresh deep-link preserve exact topic without duplicate entries', () => {
  const h = createAppHarness({ href: 'https://example.test/?q=SCR&level=standard' });
  assert.equal(h.W.__topicStudioState().query, 'SCR', 'initial ?q= must auto-load SCR');
  const initialPushes = h.historyCalls.filter((c) => c.method === 'pushState').length;
  assert.equal(initialPushes, 0, 'initial deep-link load must replaceState, not pushState');

  h.W.topicStudioSearch('Rectifier', 'tsInlineResults');
  h.W.topicStudioSearch('Amplifier', 'tsInlineResults');
  const pushesAfterSearches = h.historyCalls.filter((c) => c.method === 'pushState');
  assert.equal(pushesAfterSearches.length, 2, 'each user search must push history entry');
  assert.ok(pushesAfterSearches[0].url.includes('q=Rectifier'));
  assert.ok(pushesAfterSearches[1].url.includes('q=Amplifier'));

  // Simulate Back to Rectifier
  const beforePopPushes = h.historyCalls.filter((c) => c.method === 'pushState').length;
  h.W.location.href = 'https://example.test/?q=Rectifier&level=standard';
  h.W.dispatchWindowEvent({ type: 'popstate' });
  assert.equal(h.W.__topicStudioState().query, 'Rectifier');
  assert.equal(
    h.historyCalls.filter((c) => c.method === 'pushState').length,
    beforePopPushes,
    'popstate must not push a new history entry'
  );
});

test('ensureAllBranchesLoaded runs only the latest pending search callback', async () => {
  let resolveBranches;
  const h = createAppHarness();
  const called = [];
  h.W.__loadAllV19Branches = () => new Promise((r) => { resolveBranches = r; });

  h.W.topicStudioSearch('Astable Multivibrator', 'tsInlineResults');
  const seqA = h.W.__topicStudioState().searchSeq;
  h.W.topicStudioSearch('SCR', 'tsInlineResults');
  const seqB = h.W.__topicStudioState().searchSeq;
  assert.ok(seqB > seqA);

  resolveBranches();
  await new Promise((r) => setImmediate(r));
  await new Promise((r) => setImmediate(r));

  assert.equal(h.W.__topicStudioState().query, 'SCR');
  assert.equal(h.W.__topicStudioState().searchSeq, seqB);
  void called;
});

test('3D engine detached-canvas self-dispose, unloadToPreview guard & V21 single resize listener', () => {
  const h = createAppHarness();
  const resizeCountBefore = h.W.listenerCount('resize');
  h.W.v21Boot();
  h.W.v21Boot();
  assert.equal(h.W.listenerCount('resize'), resizeCountBefore, 'v21Boot must not register duplicate resize listeners');

  // Verify unloadToPreview ignores mismatched modelId
  const host = h.getEl('stageGuard');
  host.setAttribute('data-model-id', 'm3d_scr');
  host.innerHTML = '<div data-live="scr">KEEP</div>';
  h.W.EDU_3D_ENGINE.unloadToPreview('stageGuard', 'm3d_bridge_rect');
  assert.equal(host.innerHTML, '<div data-live="scr">KEEP</div>', 'stale unloadToPreview must not wipe newer model');

  // Mount a fake canvas stage, detach it, run one RAF frame, verify auto-dispose
  const stageId = 'ts3dStage_tsInlineResults_s99_scr';
  const stage = h.getEl(stageId);
  stage.isConnected = true;
  const cvEl = h.getEl(stageId + '_cv');
  cvEl.getContext = () => ({
    setTransform() {}, clearRect() {}, save() {}, restore() {},
    beginPath() {}, closePath() {}, moveTo() {}, lineTo() {}, arc() {},
    fill() {}, stroke() {}, fillRect() {}, strokeRect() {},
    createLinearGradient() { return { addColorStop() {} }; },
    createRadialGradient() { return { addColorStop() {} }; },
    fillText() {}, measureText() { return { width: 10 }; },
    quadraticCurveTo() {}, ellipse() {}, setLineDash() {}, roundRect() {},
    translate() {}, rotate() {}, scale() {}, clip() {}
  });
  h.W.EDU_3D_ENGINE.mount(stageId, 'm3d_scr', { searchId: 'srch_99_scr' });
  assert.equal(h.W.EDU_3D_ENGINE.activeCount(), 1);
  stage.isConnected = false;
  h.flushRaf();
  assert.equal(h.W.EDU_3D_ENGINE.activeCount(), 0, 'detached 3D canvas must self-dispose on next frame');
  assert.equal(typeof h.W.v21Cleanup, 'function');
  assert.equal(typeof h.W.v21SimRegistrySize, 'function');
});

test('api/learn echoes requestId, attaches unique circuitId, and restricts guessModelHint', async () => {
  const learnMod = require(path.join(ROOT, 'api/learn.js'));
  const saved = {
    UPSTASH_REDIS_REST_URL: process.env.UPSTASH_REDIS_REST_URL,
    UPSTASH_REDIS_REST_TOKEN: process.env.UPSTASH_REDIS_REST_TOKEN
  };
  delete process.env.UPSTASH_REDIS_REST_URL;
  delete process.env.UPSTASH_REDIS_REST_TOKEN;

  try {
    const callApi = async (req) => {
      const res = {
        statusCode: 200,
        headers: {},
        body: null,
        setHeader(k, v) { this.headers[k] = v; },
        status(code) { this.statusCode = code; return this; },
        json(obj) { this.body = obj; return this; },
        end(raw) { this.body = raw ? JSON.parse(raw) : this.body; }
      };
      await learnMod(req, res);
      return res;
    };

    const miss = await callApi({
      method: 'GET',
      url: '/api/learn?q=UnknownIsolationTopic&requestId=srch_77_test',
      query: { q: 'UnknownIsolationTopic', requestId: 'srch_77_test' },
      headers: { host: 'example.test' }
    });
    assert.equal(miss.statusCode, 404);
    assert.equal(miss.body.requestId, 'srch_77_test');

    const cleaned = learnMod._internal.sanitizeEntry({
      slug: 'mems-accelerometer',
      title: 'MEMS Accelerometer',
      why: 'Measures acceleration.',
      body: 'Unlike an op-amp filter or bridge rectifier, MEMS sensors use silicon proof masses.'
    }, 'MEMS Accelerometer');
    assert.equal(cleaned.circuitId, 'ckt_auto_mems_accelerometer');
    assert.equal(cleaned.modelHint, '', 'body prose must never hijack 3D modelHint');
    assert.equal(
      learnMod._internal.guessModelHint('MEMS Accelerometer', 'Unlike an op-amp filter or bridge rectifier, silicon proof masses.'),
      '',
      'guessModelHint must ignore unrelated body prose words'
    );

    const scr = learnMod._internal.sanitizeEntry({
      slug: 'scr-phase-control',
      title: 'SCR Phase Control',
      why: 'Controls AC power.',
      body: 'A silicon controlled rectifier delays gate firing angle.'
    }, 'SCR Phase Control');
    assert.equal(scr.circuitId, 'ckt_auto_scr_phase_control');
    assert.equal(learnMod._internal.guessModelHint('SCR Phase Control', ''), 'm3d_scr');
  } finally {
    if (saved.UPSTASH_REDIS_REST_URL === undefined) delete process.env.UPSTASH_REDIS_REST_URL;
    else process.env.UPSTASH_REDIS_REST_URL = saved.UPSTASH_REDIS_REST_URL;
    if (saved.UPSTASH_REDIS_REST_TOKEN === undefined) delete process.env.UPSTASH_REDIS_REST_TOKEN;
    else process.env.UPSTASH_REDIS_REST_TOKEN = saved.UPSTASH_REDIS_REST_TOKEN;
  }
});

test('v13OpenSim reads #tsHomeInput before legacy #tsSearchInput and #tsInlineInput', () => {
  const src = fs.readFileSync(path.join(ROOT, 'assets/modules/03-v13-v14-ui.js'), 'utf8');
  const idxTs = src.indexOf("getElementById('tsHomeInput')");
  const idxSearch = src.indexOf("getElementById('tsSearchInput')");
  const idxInline = src.indexOf("getElementById('tsInlineInput')");
  assert.ok(idxTs > -1 && idxSearch > -1 && idxInline > -1 && idxTs < idxSearch && idxSearch < idxInline, 'v13OpenSim must prefer #tsHomeInput');
});
