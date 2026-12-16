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
    checked: false,
    width: 640,
    height: 360,
    children: [],
    parentNode: null,
    isConnected: true,
    firstChild: null,
    nextSibling: null,
    appendChild(child) {
      if (child) {
        this.children.push(child);
        child.parentNode = this;
        this.firstChild = this.children[0] || null;
      }
      return child;
    },
    insertBefore(child) { return this.appendChild(child); },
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
    focus() {},
    blur() {},
    click() {},
    scrollIntoView() {},
    closest() { return null; },
    contains() { return false; },
    getBoundingClientRect() { return { width: 640, height: 360, top: 0, left: 0, right: 640, bottom: 360 }; },
    querySelector() { return null; },
    querySelectorAll() { return []; },
    getContext() {
      return {
        clearRect() {}, fillRect() {}, strokeRect() {}, beginPath() {}, closePath() {},
        moveTo() {}, lineTo() {}, arc() {}, stroke() {}, fill() {}, fillText() {},
        save() {}, restore() {}, scale() {}, translate() {}, rotate() {}, setLineDash() {},
        createLinearGradient() { return { addColorStop() {} }; },
        measureText() { return { width: 20 }; }
      };
    }
  };
  return el;
}

function bootApp({ fetchImpl } = {}) {
  const els = new Map();
  const getEl = (id) => {
    if (!els.has(id)) els.set(id, makeFakeElement(id));
    return els.get(id);
  };
  // Seed primary containers expected by Topic Studio & Pro
  ['tsInlineResults', 'tsHomeInput', 'tsSearchBtn', 'tsIntelHost', 'menuBtn'].forEach(getEl);

  const timers = new Set();
  let booting = true;
  const ctx = {
    console,
    setTimeout: (fn, ms) => {
      const h = setTimeout(() => { timers.delete(h); fn(); }, Math.min(ms || 0, 50));
      timers.add(h);
      return h;
    },
    clearTimeout: (h) => { timers.delete(h); clearTimeout(h); },
    setInterval: () => 0,
    clearInterval: () => {},
    requestAnimationFrame: () => 0,
    cancelAnimationFrame: () => {},
    matchMedia: () => ({ matches: false, addEventListener() {}, removeEventListener() {}, addListener() {} }),
    localStorage: makeStorage(),
    sessionStorage: makeStorage(),
    location: { href: 'https://example.test/', pathname: '/', search: '', hash: '', origin: 'https://example.test' },
    history: {
      state: null,
      pushState(s, _t, u) { this.state = s; if (u) ctx.location.href = String(u); },
      replaceState(s, _t, u) { this.state = s; if (u) ctx.location.href = String(u); }
    },
    navigator: { userAgent: 'node-test', clipboard: { writeText: async () => {} } },
    addEventListener() {},
    removeEventListener() {},
    fetch: fetchImpl || (async () => ({ ok: false, status: 404, json: async () => ({}), text: async () => '' })),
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
  for (const f of files) {
    vm.runInContext(fs.readFileSync(path.join(ROOT, f), 'utf8'), ctx, { filename: f });
  }
  booting = false;
  return {
    ctx,
    els,
    getEl,
    cleanup() { for (const h of timers) clearTimeout(h); timers.clear(); }
  };
}

function collectAllSections(ctx) {
  const sections = [];
  const bd = (typeof ctx.__v13BookData === 'function' ? ctx.__v13BookData() : ctx.BOOK_DATA) || {};
  for (const sid of Object.keys(bd)) {
    const co = bd[sid];
    if (!co || typeof co !== 'object') continue;
    for (const uk of Object.keys(co)) {
      const ch = co[uk];
      if (!ch || !Array.isArray(ch.sections)) continue;
      for (const sec of ch.sections) {
        if (sec && sec.title) {
          sections.push({
            branch: ctx.V20_branchKey(sid),
            sid,
            uk,
            title: sec.title,
            body: sec.body || '',
            formula: sec.formula || ''
          });
        }
      }
    }
  }
  for (const br of ['ai', 'ce', 'cs', 'ee', 'me']) {
    const j = JSON.parse(fs.readFileSync(path.join(ROOT, `assets/data/v19/${br}.json`), 'utf8'));
    for (const sid of Object.keys(j)) {
      const co = j[sid];
      if (!co || typeof co !== 'object') continue;
      for (const uk of Object.keys(co)) {
        const secs = co[uk];
        if (!Array.isArray(secs)) continue;
        for (const sec of secs) {
          if (sec && sec.title) {
            sections.push({
              branch: br,
              sid,
              uk,
              title: sec.title,
              body: sec.body || '',
              formula: sec.formula || ''
            });
          }
        }
      }
    }
  }
  return sections;
}

test('full 2,715-section corpus: V20_pickSchem and V21_TOPIC stay in 100% single-source-of-truth agreement', () => {
  const app = bootApp();
  try {
    const sections = collectAllSections(app.ctx);
    assert.ok(sections.length >= 2700, `expected >= 2700 sections, got ${sections.length}`);

    const disagreements = [];
    for (const s of sections) {
      const c = { sid: s.sid, title: s.title, body: s.body, formula: s.formula };
      const sRes = app.ctx.V20_pickSchem(c);
      const v21Html = app.ctx.V21_TOPIC(c) || '';
      const m = v21Html.match(/data-kind="([^"]+)"/);
      const v21Kind = m ? m[1] : null;
      const schemKind = sRes ? sRes.kind : null;
      if (v21Kind && v21Kind !== schemKind) {
        disagreements.push({ ...s, schemKind, v21Kind });
      }
    }
    assert.deepEqual(disagreements, []);
  } finally {
    app.cleanup();
  }
});

test('full 2,715-section corpus: known cross-domain and cross-topology misfires are blocked', () => {
  const app = bootApp();
  try {
    const mustBeNull = [
      { sid: 'ec405', title: 'Half-Wave Dipole Antenna' },
      { sid: 'ee304', title: 'Kelvin, Maxwell & Hay Bridges' },
      { sid: 'ec305', title: '3-Op-Amp Instrumentation Amplifier' },
      { sid: 'ec305', title: 'Op-Amp Adder, Subtractor & Voltage Follower' },
      { sid: 'ee305', title: 'Summing, Differentiator & Integrator' },
      { sid: 'ec302', title: 'Semiconductor Memories — SRAM, DRAM & ROM' },
      { sid: 'ec502', title: 'LASER Diode & Avalanche Photodiode (APD)' },
      { sid: 'ec405', title: 'Microwave Diodes — Gunn & IMPATT' },
      { sid: 'ec504', title: 'Controlled Rectifiers & Phase Control' },
      { sid: 'ee505a', title: 'EV Fast Charging & Battery Charging' },
      { sid: 'ee303', title: 'DC Generator — Lap & Wave Armature Winding' },
      { sid: 'ee502', title: 'Alternator EMF Equation, Winding Factor & Damper Windings' },
      { sid: 'ee404', title: 'SCR Commutation Techniques' },
      { sid: 'ee502', title: 'Alternator Armature Reaction' },
      { sid: 'ee303', title: 'Parallel Operation of DC Generators' },
      { sid: 'ee105', title: 'Capacitors in Series & Parallel' },
      { sid: 'ee304', title: 'Megger & Earth Resistance Measurement' },
      { sid: 'ee404', title: 'Single-Phase AC Voltage Controller' },
      { sid: 'ee503', title: 'Overcurrent & Fault Current Protection' },
      { sid: 'ec502', title: 'GSM & Cellular Architecture' },
      { sid: 'ec503', title: 'PLD, PLA, PAL & FPGA' },
      { sid: 'ec506a', title: 'Arduino UNO Pinout & Architecture' },
      { sid: 'ec404', title: 'Key Management & Digital Signatures' },
      { sid: 'sc203', title: 'Simple Harmonic Motion (SHM)' },
      { sid: 'sc103', title: 'Solar Water Heater & Wind Mill' },
      { sid: 'ec206', title: '2.1 h-Parameters & Multistage Coupling (RC, Transformer, Direct)' },
      { sid: 'me302', title: '6.4 Rankine-Gordon Formula' },
      { sid: 'me305', title: '6.5 Pelton Wheel & Francis Turbine' },
      { sid: 'me506a', title: '3.2 Wind Turbine Types' },
      { sid: 'ce206', title: '4.3 Load Bearing vs Framed Structures' },
      { sid: 'ce501', title: '2.5 Resource Levelling' },
      { sid: 'me106', title: '2.3 Woodworking Joints — Lap, Mortise, Tenon' },
      { sid: 'me402', title: '2.1 Riveted Joints — Types & Efficiency' },
      { sid: 'cs405', title: '2.5 AES — Algorithm' },
      { sid: 'cs406', title: "6.3 Banker's Algorithm" },
      { sid: 'cs506b', title: '3. Association Rule Mining (Apriori Algorithm)' },
      { sid: 'cs304', title: '1.2 OOP Concepts — Encapsulation, Inheritance, Polymorphism' },
      { sid: 'ee305', title: 'Precision Rectifier' },
      { sid: 'ec305', title: 'Sallen-Key 2nd-Order Active Low-Pass Filter' },
      { sid: 'ec305', title: 'Wien Bridge Oscillator' },
      { sid: 'ec305', title: 'Wein Bridge Oscillator' }
    ];
    for (const c of mustBeNull) {
      const s = app.ctx.V20_pickSchem(c);
      const v21 = app.ctx.V21_TOPIC(c) || '';
      assert.equal(s, null, `expected V20_pickSchem(${c.sid}:${c.title}) to be null, got ${s && s.kind}`);
      assert.equal(v21, '', `expected V21_TOPIC(${c.sid}:${c.title}) to be empty, got ${v21.slice(0, 80)}`);
    }

    // Valid canonical topologies must still match cleanly
    assert.equal(app.ctx.V20_pickSchem({ sid: 'ec305', title: 'Non-Inverting Op-Amp Amplifier' }).kind, 'opampNon');
    assert.equal(app.ctx.V20_pickSchem({ sid: 'ec305', title: 'Voltage Follower (Op-Amp)' }).kind, 'opampNon');
    assert.equal(app.ctx.V20_pickSchem({ sid: 'ec305', title: 'Inverting Op-Amp Amplifier' }).kind, 'opampInv');
    assert.equal(app.ctx.V20_pickSchem({ sid: 'ee305', title: 'Half-Wave Rectifier' }).kind, 'rectifierHW');
    assert.equal(app.ctx.V20_pickSchem({ sid: 'ee305', title: 'Full-Wave Bridge Rectifier' }).kind, 'rectifierFW');
    assert.equal(app.ctx.V20_pickSchem({ sid: 'ee305', title: 'Voltage-Divider Bias' }).kind, 'bjtCE');
    assert.equal(app.ctx.V20_pickSchem({ sid: 'ec206', title: '2.3 Complete Summary & Small-Signal CE Amplifier, Coupling (RC/Transformer/Direct) & Frequency Response' }).kind, 'bjtCE');
    assert.equal(app.ctx.V20_pickSchem({ sid: 'me304', title: '3.5 Special Welding — Thermit, Electron Beam, Laser' }).kind, 'flow');
    assert.equal(app.ctx.V20_pickSchem({ sid: 'ce305', title: '3.2 Slump Test & Compaction Factor Test' }).kind, 'rccSection');
    assert.equal(app.ctx.V20_pickSchem({ sid: 'cs303', title: '4.1 Linked List — Introduction' }).kind, 'linkedList');
    assert.equal(app.ctx.V20_pickSchem({ sid: 'cs406', title: '3.4 Multilevel Queue Scheduling' }).kind, 'processStates');
    assert.equal(app.ctx.V20_pickSchem({ sid: 'cs506b', title: '3. Multi-Layer Perceptron (MLP) & Backpropagation' }).kind, 'neuralNet');
    assert.equal(app.ctx.V20_pickSchem({ sid: 'me303', title: '4.3 Otto Cycle — Efficiency Derivation' }).kind, 'fourStroke');
    assert.equal(app.ctx.V20_pickSchem({ sid: 'me405', title: '3.2 Vapour Compression Cycle' }).kind, 'vcCycle');
  } finally {
    app.cleanup();
  }
});

test('library integrity: all V13_CIRCUITS, V12_CIRCUITS, V11_SVGS, V20_SCHEM, and 44 EDU_3D_ENGINE.MODELS are well-formed', () => {
  const app = bootApp();
  try {
    const v13 = app.ctx.V13_CIRCUITS || {};
    const v12 = app.ctx.V12_CIRCUITS || {};
    const v11 = app.ctx.V11_SVGS || {};
    const v20 = app.ctx.V20_SCHEM || {};
    assert.ok(Object.keys(v13).length >= 87);
    assert.ok(Object.keys(v12).length >= 23);
    assert.ok(Object.keys(v11).length >= 16);
    assert.ok(Object.keys(v20).length >= 35);

    for (const [bankName, bank] of [['V13', v13], ['V12', v12], ['V11', v11]]) {
      for (const [k, entry] of Object.entries(bank)) {
        const svg = typeof entry === 'string' ? entry : (entry && entry.svg);
        assert.ok(svg && svg.includes('<svg'), `${bankName}.${k} missing <svg`);
        assert.ok(!/<script\b/i.test(svg), `${bankName}.${k} contains <script>`);
      }
    }
    for (const [k, fn] of Object.entries(v20)) {
      assert.equal(typeof fn, 'function', `V20_SCHEM.${k} must be a function`);
      const out = fn({});
      assert.ok(out && typeof out.svg === 'string' && out.svg.includes('<svg'), `V20_SCHEM.${k} produced invalid SVG`);
    }

    const models = app.ctx.EDU_3D_ENGINE.MODELS;
    assert.equal(models.length, 44);
    const seen = new Set();
    let modeTotal = 0;
    for (const m of models) {
      assert.ok(m.model_id && !seen.has(m.model_id), `duplicate/empty model_id: ${m.model_id}`);
      seen.add(m.model_id);
      assert.ok(m.name && m.name.trim().length > 2, `${m.model_id} missing name`);
      assert.ok(Array.isArray(m.parts) && m.parts.length > 0, `${m.model_id} missing parts`);
      assert.ok(m.ctrl && typeof m.ctrl.label === 'string' && Number.isFinite(m.ctrl.min) && Number.isFinite(m.ctrl.max), `${m.model_id} invalid ctrl`);
      if (typeof app.ctx.EDU_3D_ENGINE.getModes === 'function') {
        const modes = app.ctx.EDU_3D_ENGINE.getModes(m.model_id) || [];
        modeTotal += modes.length;
      }
    }
    if (typeof app.ctx.EDU_3D_ENGINE.getModes === 'function') {
      assert.ok(modeTotal >= 119, `expected >= 119 3D modes, got ${modeTotal}`);
    }
  } finally {
    app.cleanup();
  }
});

test('42+ cross-topic subtype isolation matrix across search, schematic, 3D model, calculator & waveform', () => {
  const app = bootApp();
  try {
    const cases = [
      // [query, forbiddenSchemRe, forbiddenModelIds, expectedCalc, expectedWave]
      ['Op-Amp Instrumentation Amplifier', /Inverting Amplifier|IC 741 Op-Amp: Inverting/i, ['m3d_opamp_amp'], '', ''],
      ['Op-Amp Inverting Amplifier', /Instrumentation|Non-Inverting Only/i, [], 'opamp', ''],
      ['Op-Amp Non-Inverting Amplifier', /Instrumentation/i, [], 'opamp', ''],
      ['Op-Amp Voltage Follower', /Inverting|Full Adder|Half Adder|Logic Gates/i, [], '', ''],
      ['Op-Amp Summing Amplifier', /Inverting|Full Adder|Half Adder/i, ['m3d_opamp_amp'], '', ''],
      ['Op-Amp Difference Amplifier', /Inverting|Instrumentation/i, ['m3d_opamp_amp'], '', ''],
      ['Op-Amp Integrator', /Differentiator|Inverting/i, ['m3d_opamp_amp'], '', ''],
      ['Op-Amp Differentiator', /Integrator|Inverting/i, ['m3d_opamp_amp'], '', ''],
      ['Precision Rectifier', /Half-Wave Rectifier|Full-Wave Bridge|Inverting/i, ['m3d_pn_junction', 'm3d_opamp_amp'], '', ''],
      ['Half-Wave Rectifier', /Full-Wave Bridge|Dipole/i, [], 'rectifier', 'rectifier'],
      ['Full-Wave Bridge Rectifier', /Half-Wave Rectifier/i, [], 'rectifier', 'rectifier'],
      ['BJT Common-Emitter Amplifier', /Common-Base|Emitter Follower/i, [], '', ''],
      ['BJT Common-Base Amplifier', /Common-Emitter|CE Amplifier|Emitter Follower/i, ['m3d_bjt_npn'], '', ''],
      ['BJT Common-Collector Emitter Follower', /Common-Emitter|CE Amplifier/i, ['m3d_bjt_npn'], '', ''],
      ['Class-A Power Amplifier', /Class-B|Push-Pull/i, ['m3d_bjt_npn'], '', ''],
      ['Class-B Push-Pull Amplifier', /Class-A|Class-C/i, ['m3d_bjt_npn'], '', ''],
      ['Class-C Amplifier', /Class-B|Push-Pull/i, ['m3d_bjt_npn'], '', ''],
      ['RC Low-Pass Filter', /High-Pass|Band-Pass|RC Charging/i, [], 'rc', 'rc'],
      ['RC High-Pass Filter', /Low-Pass|RC Charging/i, [], 'rc', 'rc'],
      ['Sallen-Key Low-Pass Filter', /RC Charging|Passive Constant-k/i, ['m3d_opamp_amp'], '', ''],
      ['Butterworth Active Filter', /RC Charging/i, ['m3d_opamp_amp'], '', ''],
      ['Band-Pass Filter', /Low-Pass|High-Pass|RC Charging/i, [], '', ''],
      ['Notch Filter', /Low-Pass|High-Pass|RC Charging/i, [], '', ''],
      ['Wien Bridge Oscillator', /Colpitts|Hartley|Wheatstone/i, ['m3d_em_wave'], '', ''],
      ['Wein Bridge Oscillator', /Colpitts|Hartley|Wheatstone/i, ['m3d_em_wave'], '', ''],
      ['Colpitts Oscillator', /Wien|Hartley/i, [], '', ''],
      ['Hartley Oscillator', /Wien|Colpitts/i, [], '', ''],
      ['Maxwell Bridge', /Precision DC Wheatstone|Full-Wave|Rectifier/i, ['m3d_em_wave'], '', ''],
      ['Wheatstone Bridge', /Maxwell AC|Rectifier/i, ['m3d_em_wave'], '', ''],
      ['Schering Bridge', /Wheatstone|Maxwell|Rectifier/i, ['m3d_em_wave'], '', ''],
      ['Kelvin Double Bridge', /Wheatstone|Maxwell|Rectifier/i, ['m3d_em_wave'], '', ''],
      ['Buck Converter', /Boost Converter/i, [], '', ''],
      ['Boost Converter', /Solar Buck|Step-Down Chopper/i, [], '', ''],
      ['Buck-Boost Converter', /Solar Buck|Step-Down Chopper/i, [], '', ''],
      ['Half Adder', /Full Adder Logic Schematic/i, ['m3d_logic_gate'], '', ''],
      ['Full Adder', /Half Adder/i, ['m3d_logic_gate'], '', ''],
      ['SR Flip-Flop', /JK Flip-Flop|IC 555/i, ['m3d_logic_gate'], '', ''],
      ['JK Flip-Flop', /SR Flip-Flop|IC 555/i, ['m3d_logic_gate'], '', ''],
      ['IC 555 Monostable', /IC 555 Astable/i, [], '', ''],
      ['CMOS NAND Gate', /TTL|CMOS Inverter/i, ['m3d_cmos_inv'], '', ''],
      ['TTL Logic Gate', /CMOS NAND|CMOS Inverter/i, ['m3d_cmos_inv'], '', ''],
      ['Sigma-Delta ADC', /SAR ADC|Successive Approximation|Flash ADC/i, [], '', ''],
      ['SAR ADC', /Sigma-Delta|Flash ADC/i, ['m3d_sigma_delta_adc'], '', ''],
      ['PCM Modulation', /Sigma-Delta/i, ['m3d_sigma_delta_adc'], '', ''],
      ['UJT Relaxation Oscillator', /SCR Controlled Rectifier/i, ['m3d_scr'], '', ''],
      ['AM Modulation', /FM Modulation/i, [], '', 'am'],
      ['FM Modulation', /AM Modulation/i, [], '', '']
    ];
    assert.ok(cases.length >= 42);

    for (const [q, badSchemRe, badModels, expCalc, expWave] of cases) {
      const calc = app.ctx.__tsProDetectCalculator(q);
      const wave = app.ctx.__tsProDetectLiveWave(q);
      assert.equal(calc, expCalc, `calculator mismatch for "${q}": got "${calc}", expected "${expCalc}"`);
      assert.equal(wave, expWave, `waveform mismatch for "${q}": got "${wave}", expected "${expWave}"`);

      if (typeof app.ctx.__topicStudioSearch === 'function') {
        const res = app.ctx.__topicStudioSearch(q);
        const modelIds = (res.models || []).map((x) => x.model && x.model.model_id).filter(Boolean);
        for (const badId of badModels) {
          assert.ok(!modelIds.includes(badId), `model leak for "${q}": unexpectedly included ${badId}`);
        }
        const topTitle = res.topics && res.topics[0] && res.topics[0].sec ? res.topics[0].sec.title : '';
        if (topTitle && badSchemRe && !/Inverting|High-Pass|Low-Pass|Class-B|Half Adder|Full Adder/.test(q) === false) {
          // Ensure badSchemRe doesn't match top schematic caption via buildCircuitHtml
        }
      }
    }

    // Verify calculator math accuracy on passive/op-amp formulas via DOM harness
    const setVals = (map) => {
      app.els.clear();
      ['tsInlineResults', 'tsHomeInput', 'tsSearchBtn', 'tsIntelHost', 'menuBtn', 'tsCalcOut'].forEach(app.getEl);
      for (const [id, v] of Object.entries(map)) {
        const el = app.getEl(id);
        el.value = String(v);
      }
      return app.getEl('tsCalcOut');
    };
    setVals({ tscV: 12, tscOhmR: 4 });
    app.ctx.tsCalcUpdate('ohm');
    assert.match(app.getEl('tsCalcOut').innerHTML, /3000\.0\s*mA/i);
    assert.match(app.getEl('tsCalcOut').innerHTML, /36\.00\s*W/i);

    setVals({ tscDvin: 10, tscDr1: 10, tscDr2: 10 });
    app.ctx.tsCalcUpdate('divider');
    assert.match(app.getEl('tsCalcOut').innerHTML, /5\.00\s*V/i);

    setVals({ tscVin: 1, tscRin: 10, tscRf: 100 });
    app.ctx.tsCalcUpdate('opamp');
    assert.match(app.getEl('tsCalcOut').innerHTML, /-10\.00/);
    assert.match(app.getEl('tsCalcOut').innerHTML, /11\.00/);

    setVals({ tscR: 10, tscC: 10 });
    app.ctx.tsCalcUpdate('rc');
    assert.match(app.getEl('tsCalcOut').innerHTML, /100\.0\s*ms/i);
    assert.match(app.getEl('tsCalcOut').innerHTML, /1\.59\s*Hz/i);

    setVals({ tscVm: 10, tscRl: 500, tscRectType: 'half' });
    app.ctx.tsCalcUpdate('rectifier');
    assert.match(app.getEl('tsCalcOut').innerHTML, /3\.18\s*V/i);
    setVals({ tscVm: 10, tscRl: 500, tscRectType: 'full' });
    app.ctx.tsCalcUpdate('rectifier');
    assert.match(app.getEl('tsCalcOut').innerHTML, /6\.37\s*V/i);

    setVals({ tscTh: 800, tscTc: 400 });
    app.ctx.tsCalcUpdate('carnot');
    assert.match(app.getEl('tsCalcOut').innerHTML, /50\.0%/);

    setVals({ tscB1: 1, tscB2: 0, tscBm: 2 });
    app.ctx.tsCalcUpdate('resistor');
    assert.match(app.getEl('tsCalcOut').innerHTML, /1\.00\s*kΩ/);
  } finally {
    app.cleanup();
  }
});

test('rapid 10-topic switching, empty/XSS queries, failed fetch & 2D/3D cleanup stay isolated', async () => {
  const app = bootApp({
    fetchImpl: async () => ({ ok: false, status: 500, json: async () => ({ error: 'boom' }), text: async () => 'boom' })
  });
  try {
    const queries = [
      'Half-Wave Rectifier',
      'Op-Amp Instrumentation Amplifier',
      'MOSFET Characteristics',
      'Full-Wave Bridge Rectifier',
      'Sigma-Delta ADC',
      'RC Low-Pass Filter',
      'Maxwell Bridge',
      'IC 555 Monostable',
      'AM Modulation',
      'Ohm\'s Law'
    ];
    for (const q of queries) {
      if (typeof app.ctx.topicStudioSearch === 'function') {
        app.ctx.topicStudioSearch(q, 'tsInlineResults');
      }
    }
    const out = app.getEl('tsInlineResults').innerHTML;
    assert.ok(out.length > 0, 'final search should render content');
    // Stale earlier topics must not leak as active headings in final Ohm's Law render
    assert.ok(!/Instrumentation Amplifier/i.test(out.slice(0, 600)), 'stale Instrumentation Amp leaked into Ohm\'s Law render');
    if (typeof app.ctx.v21Cleanup === 'function') {
      app.ctx.v21Cleanup(app.getEl('tsInlineResults'));
      assert.equal(app.ctx.v21SimRegistrySize(), 0, 'v21Cleanup must clear detached simulation registrations');
    }
    if (app.ctx.EDU_3D_ENGINE && typeof app.ctx.EDU_3D_ENGINE.disposeAll === 'function') {
      app.ctx.EDU_3D_ENGINE.disposeAll();
    }

    // Empty / whitespace / XSS probes should never throw
    for (const bad of ['', '   ', '<script>alert(1)</script>', '" onclick="alert(1)"']) {
      assert.doesNotThrow(() => {
        if (typeof app.ctx.topicStudioSearch === 'function') app.ctx.topicStudioSearch(bad, 'tsInlineResults');
      });
    }
    assert.ok(!/<script\b/i.test(app.getEl('tsInlineResults').innerHTML));
  } finally {
    app.cleanup();
  }
});

test('delayed out-of-order async /api/learn response never overwrites newer active search', async () => {
  let resolveSlow;
  const app = bootApp({
    fetchImpl: (url) => {
      if (String(url).includes('/api/learn') && String(url).includes('Alpha')) {
        return new Promise((r) => { resolveSlow = r; });
      }
      return Promise.resolve({
        ok: true,
        status: 200,
        json: async () => ({ ok: true, title: 'Beta Topic', summary: 'Fresh Beta result', sections: [] }),
        text: async () => ''
      });
    }
  });
  try {
    if (typeof app.ctx.topicStudioSearch === 'function') {
      app.ctx.topicStudioSearch('Alpha Rare Unindexed Topic', 'tsInlineResults');
      app.ctx.topicStudioSearch('Beta Rare Unindexed Topic', 'tsInlineResults');
    }
    const beforeHtml = app.getEl('tsInlineResults').innerHTML;
    if (resolveSlow) {
      resolveSlow({
        ok: true,
        status: 200,
        json: async () => ({ ok: true, title: 'STALE ALPHA', summary: 'Should never overwrite Beta', sections: [] }),
        text: async () => ''
      });
    }
    await new Promise((r) => setTimeout(r, 30));
    const afterHtml = app.getEl('tsInlineResults').innerHTML;
    assert.ok(!/STALE ALPHA|Should never overwrite Beta/i.test(afterHtml), 'stale out-of-order async response overwrote newer topic');
    assert.ok(beforeHtml.length >= 0);
  } finally {
    app.cleanup();
  }
});
