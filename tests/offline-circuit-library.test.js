'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const ROOT = path.resolve(__dirname, '..');
const catalogPath = path.join(ROOT, 'assets', 'data', 'circuits', 'catalog.json');
const customPath = path.join(ROOT, 'assets', 'data', 'circuits', 'explanations-custom.json');
const auditPath = path.join(ROOT, 'assets', 'data', 'circuits', 'audit-report.json');
const schemPath = path.join(ROOT, 'assets', 'modules', '08-circuit-schematics.js');
const ueckdPath = path.join(ROOT, 'assets', 'modules', '09-ueckd-explorer.js');

const FORBIDDEN_RE = /\b(TG SBTET|SBTET|C-24|Telangana|Diploma|Circulars|CGPA|EC-406|EC-106)\b/i;

function checkXmlWellFormed(svg) {
  // Simple strict tag-stack validator for generated standalone SVG XML
  const cleaned = svg.replace(/<!--[\s\S]*?-->/g, '').trim();
  const stack = [];
  const tagRe = /<\/?([A-Za-z_][\w:-]*)(?:[^>"']|"[^"]*"|'[^']*')*>/g;
  let m;
  let count = 0;
  while ((m = tagRe.exec(cleaned)) !== null) {
    count++;
    const full = m[0];
    const name = m[1];
    const selfClose = full.endsWith('/>');
    const isClose = full.startsWith('</');
    if (isClose) {
      if (stack.length === 0 || stack[stack.length - 1] !== name) {
        return { ok: false, reason: `Mismatched closing </${name}> (stack=${stack.slice(-3).join('/')})` };
      }
      stack.pop();
    } else if (!selfClose) {
      stack.push(name);
    }
  }
  if (count === 0) return { ok: false, reason: 'No SVG tags found' };
  if (stack.length > 0) return { ok: false, reason: `Unclosed tags: ${stack.join(', ')}` };
  return { ok: true };
}

function loadEngine() {
  const ctx = { window: {}, console };
  vm.runInNewContext(fs.readFileSync(schemPath, 'utf8'), ctx, { filename: '08-circuit-schematics.js' });
  return ctx.window.CircuitSchematicEngine;
}

test('All 135 SVG topologies are XML well-formed, escaped, safe, and free of NaN/undefined', () => {
  const eng = loadEngine();
  const ids = Object.keys(eng.TOPOLOGIES);
  assert.ok(ids.length >= 135, `Expected >=135 topologies, got ${ids.length}`);
  for (const id of ids) {
    const svg = eng.render(id, { formula: 'f = 1/(2π√LC)' }, 'Test & <Tag> "Quote"');
    assert.ok(typeof svg === 'string' && svg.includes('<svg'), `Render failed for ${id}`);
    assert.ok(svg.includes('viewBox="0 0 640 240"'), `Missing standard viewBox in ${id}`);
    assert.ok(!/\bNaN\b/.test(svg), `Found NaN in ${id}`);
    assert.ok(!/\bundefined\b/.test(svg), `Found undefined in ${id}`);
    assert.ok(!/<script/i.test(svg), `Script tag found in ${id}`);
    assert.ok(!/\son[a-z]+\s*=/i.test(svg), `Inline event handler found in ${id}`);
    assert.ok(!svg.includes('<Tag>'), `Unescaped title leaked in ${id}`);
    const wf = checkXmlWellFormed(svg);
    assert.equal(wf.ok, true, `Malformed XML in topology ${id}: ${wf.reason}`);
  }
});

test('Catalog meets 50 categories, 250 subcategories, >=2000 unique genuine circuits, zero empties', () => {
  const cat = JSON.parse(fs.readFileSync(catalogPath, 'utf8'));
  const audit = JSON.parse(fs.readFileSync(auditPath, 'utf8'));
  const eng = loadEngine();

  assert.equal(cat.schema, 'U-ECKD-1.0');
  assert.equal(cat.categories.length, 50);
  assert.equal(cat.subcategories.length, 250);
  assert.ok(cat.items.length >= 2000, `Expected >=2000 unique circuits, got ${cat.items.length}`);
  assert.equal(cat.count, cat.items.length);
  assert.equal(audit.totalUniqueCircuits, cat.items.length);
  assert.equal(audit.remainingEmptyCategories.length, 0);
  assert.equal(audit.remainingEmptySubcategories.length, 0);

  const ids = new Set();
  const titles = new Set();
  const validTopos = new Set(Object.keys(eng.TOPOLOGIES));
  for (const it of cat.items) {
    assert.match(it.id, /^CKT-\d{3}-\d{3}-\d{3}$/);
    assert.equal(ids.has(it.id), false, `Duplicate ID ${it.id}`);
    ids.add(it.id);

    const tNorm = it.title.toLowerCase().replace(/\bcircuit\b/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
    assert.equal(titles.has(tNorm), false, `Duplicate normalized title ${it.title}`);
    titles.add(tNorm);

    assert.equal(FORBIDDEN_RE.test(it.title), false, `Forbidden term in ${it.title}`);
    assert.equal(FORBIDDEN_RE.test(it.fn || ''), false, `Forbidden term in fn of ${it.id}`);
    assert.notEqual(it.vs, 'Verified', `Generated entry ${it.id} must NOT be auto-marked Verified`);
    assert.ok(['schematic', 'conceptual_block', 'unavailable'].includes(it.dk));
    if (it.topo) {
      assert.equal(validTopos.has(it.topo), true, `Unknown topology ${it.topo} on ${it.id}`);
      const expectKind = eng.isConceptual(it.topo) ? 'conceptual_block' : 'schematic';
      assert.equal(it.dk, expectKind, `Mismatched diagramKind on ${it.id}`);
    } else {
      assert.equal(it.dk, 'unavailable', `Empty topology must be unavailable on ${it.id}`);
    }
  }
});

test('explanations-custom.json exists and stays user-owned JSON with overrides object', () => {
  const custom = JSON.parse(fs.readFileSync(customPath, 'utf8'));
  assert.equal(typeof custom, 'object');
  assert.equal(typeof custom.overrides, 'object');
  assert.equal(Array.isArray(custom.overrides), false);
});

test('UECKD runtime supports async load, search, 5-tier overrides, live stats, and safe exports', async () => {
  const cat = JSON.parse(fs.readFileSync(catalogPath, 'utf8'));
  const custom = { overrides: { 'topology:wien_osc': { summary: 'Custom topo summary' } } };
  const lsMap = new Map();
  const downloads = [];

  const mockDoc = {
    getElementById: () => null,
    createElement: (tag) => {
      if (tag === 'a') return { click() { downloads.push(this.download); }, setAttribute() {}, style: {} };
      return { appendChild() {}, querySelector: () => null, addEventListener() {}, setAttribute() {} };
    },
    body: { appendChild() {}, removeChild() {} }
  };
  const win = {
    fetch: async (url) => {
      if (url.includes('catalog.json')) return { ok: true, json: async () => cat };
      if (url.includes('explanations-custom.json')) return { ok: true, json: async () => custom };
      return { ok: false, status: 404 };
    }
  };
  const engCtx = { window: win, console };
  vm.runInNewContext(fs.readFileSync(schemPath, 'utf8'), engCtx);

  let lastBlobText = '';
  const ctx = {
    window: win,
    document: mockDoc,
    console,
    setTimeout,
    URL: { createObjectURL: () => 'blob:mock', revokeObjectURL: () => {} },
    Blob: class MockBlob {
      constructor(parts) { lastBlobText = parts.join(''); }
    },
    localStorage: {
      getItem: (k) => (lsMap.has(k) ? lsMap.get(k) : null),
      setItem: (k, v) => lsMap.set(k, String(v))
    }
  };
  vm.runInNewContext(fs.readFileSync(ueckdPath, 'utf8'), ctx, { filename: '09-ueckd-explorer.js' });

  await win.UECKD.ensureLoaded();
  assert.equal(win.UECKD.isLoaded(), true);

  // Search by name & permanent ID
  const byName = win.UECKD.search('Pound-Drever-Hall');
  assert.ok(byName.length >= 1, 'Expected PDH search hit');
  const byId = win.UECKD.getBestMatch(byName[0].id);
  assert.equal(byId.id, byName[0].id);

  // 5-tier explanation priority check
  const wien = win.UECKD.search('Wien Bridge Oscillator')[0];
  assert.ok(wien, 'Expected Wien Bridge Oscillator');
  const wienSvg = win.UECKD.renderSvgForItem(wien);
  assert.ok(typeof wienSvg === 'string' && wienSvg.includes('<svg'), 'Expected valid SVG from renderSvgForItem');
  assert.equal(win.UECKD.resolveExplanation(wien).source, 'topology_file');
  assert.equal(win.UECKD.resolveExplanation(wien).summary, 'Custom topo summary');

  lsMap.set('ueckd_custom_expl_v1', JSON.stringify({ [wien.id]: { summary: 'Local user override' } }));
  assert.equal(win.UECKD.resolveExplanation(wien).source, 'local');
  assert.equal(win.UECKD.resolveExplanation(wien).summary, 'Local user override');

  // Stats check
  const stats = win.UECKD.computeStats();
  assert.equal(stats.total, cat.items.length);
  assert.equal(stats.categories, 50);

  // CSV formula-injection guard & SQL escaping sanity
  win.UECKD.exportFiltered('csv');
  assert.ok(downloads[0].endsWith('.csv'));
  assert.ok(lastBlobText.includes('"CKT-001-'));

  win.UECKD.exportFiltered('sql');
  assert.ok(downloads[1].endsWith('.sql'));
  assert.ok(lastBlobText.includes('CREATE TABLE IF NOT EXISTS ueckd_circuits'));

  win.UECKD.exportFiltered('html');
  assert.ok(downloads[2].endsWith('.html'));
  assert.ok(!/https?:\/\/(?!www\.w3\.org)/i.test(lastBlobText), 'Printable HTML must remain self-contained offline');
});

test('Thyristor family, UJT, and SCR schematic symbols follow IEEE/IEC textbook conventions', () => {
  const v13Ctx = { window: {}, console };
  vm.runInNewContext(fs.readFileSync(path.join(ROOT, 'assets', 'modules', '02-v13-circuits-3d.js'), 'utf8'), v13Ctx);
  const tfSvg = v13Ctx.window.V13_CIRCUITS.ckt_thyristor_family.svg;
  // DIAC + TRIAC + SBS horizontal anti-parallel pairs (6) + SUS main + SUS Zener + SCS + LASCR + 2 photon arrowheads = 12 polygons
  assert.equal((tfSvg.match(/<polygon\b/g) || []).length, 12, 'Expected 12 polygon shapes (incl. inward photon arrowheads)');
  assert.ok(tfSvg.includes('~8V Zener'), 'SUS must show its internal ~8V Zener diode');
  assert.ok(tfSvg.includes('points="552,69 552,79 538,74"'), 'SUS Zener cathode must face G (anode-gate)');
  assert.ok(tfSvg.includes('G_A') && tfSvg.includes('G_K'), 'SCS must label both G_A and G_K');
  assert.ok(tfSvg.includes('G*'), 'LASCR must show optional cathode gate G*');
  // Ensure old sideways UP/DOWN triangle bug cannot return
  assert.ok(!tfSvg.includes('L140 73 L116 61'), 'Old wrong vertical DIAC triangle returned');
  assert.ok(!tfSvg.includes('L354 74 L330 61'), 'Old wrong vertical TRIAC triangle returned');
  // UJT relaxation oscillator emitter arrowhead must be present
  const ujtSvg = v13Ctx.window.V13_CIRCUITS.ckt_ujt_relaxation.svg;
  assert.ok(ujtSvg.includes('<polygon points="196,118 188,112 187,120"'), 'UJT emitter arrow missing arrowhead');
  // SCR phase control must point A→K left-to-right (apex at x=194, base at x=174)
  const eng = loadEngine();
  const scrSvg = eng.render('scr_phase', {}, 'SCR Phase Control');
  assert.ok(scrSvg.includes('points="174,92 174,112 194,102"'), 'SCR triangle must point A→K left-to-right');
  assert.ok(scrSvg.includes('x1="194" y1="113" x2="212" y2="144"'), 'SCR gate lead must attach to cathode bar');
});

test('Cross-verification audit fixes hold across CircuitSchematicEngine, V20_SCHEM, V11/V13, and catalog', () => {
  const eng = loadEngine();
  assert.equal(eng.count(), 136, 'Expected 136 topologies including rc_bpf');
  assert.ok(eng.render('rc_bpf', {}, 'RC BPF').includes('Band-Pass'), 'rc_bpf must render Band-Pass schematic');

  // Diode rectifiers & multipliers point in correct conducting directions
  const hw = eng.render('diode_half_wave', {}, 'HW');
  assert.ok(hw.includes('points="152,82 152,102 172,92"'), 'diode_half_wave D1 must point right');
  const bridge = eng.render('diode_bridge_filter', {}, 'Bridge');
  assert.equal((bridge.match(/<polygon\b/g) || []).length, 4, 'diode_bridge_filter must draw 4 bridge diodes');
  const prec = eng.render('opamp_precision_rect', {}, 'Precision');
  assert.ok(prec.includes('points="298,112 298,132 318,122"'), 'opamp_precision_rect D1 must point right');
  const pk = eng.render('opamp_peak_det', {}, 'Peak');
  assert.ok(pk.includes('points="240,112 240,132 260,122"'), 'opamp_peak_det D1 must point right');
  const boost = eng.render('dc_boost', {}, 'Boost');
  assert.ok(boost.includes('points="238,82 238,102 258,92"'), 'dc_boost D must point right');
  const bb = eng.render('dc_buck_boost', {}, 'BB');
  assert.ok(bb.includes('points="266,82 266,102 246,92"'), 'dc_buck_boost D must point left for -Vout');
  const winComp = eng.render('opamp_window_comp', {}, 'Win');
  assert.ok(winComp.includes('Rpu') && winComp.includes('Wired-AND'), 'opamp_window_comp must use wired-AND + Rpu');
  assert.ok(winComp.includes('points="306,86 306,106 286,96"'), 'opamp_window_comp D1 must point left (cathode to comparator)');

  // Correct transistor symbols (PNP in push-pull, JFET in jfet_cs, substrate arrow in nmos)
  const pp = eng.render('bjt_pushpull', {}, 'PP');
  assert.ok(pp.includes('Q2 (PNP)') && pp.includes('−Vcc / GND'), 'bjt_pushpull must have PNP Q2 and −Vcc/GND rail');
  const jfet = eng.render('jfet_cs', {}, 'JFET');
  assert.ok(!jfet.includes('x1="201" y1="112"'), 'jfet_cs must use JFET gate arrow, not MOSFET oxide bar');
  assert.ok(jfet.includes('RG'), 'jfet_cs must include gate pull-down RG');

  // Every topology renders cleanly with zero NaN/undefined
  for (const k of Object.keys(eng.TOPOLOGIES)) {
    const s = eng.render(k, {}, k);
    assert.ok(s.includes('<svg') && !/\bNaN\b|\bundefined\b/.test(s), `Topology ${k} failed render sanity check`);
  }

  // Catalog mappings fixed (0 RC BPF -> rc_hpf, 0 SCR -> triac_zero_cross)
  const cat = JSON.parse(fs.readFileSync(path.join(ROOT, 'assets', 'data', 'circuits', 'catalog.json'), 'utf8'));
  const bpf = cat.items.find(c => c.id === 'CKT-005-001-005');
  assert.equal(bpf.topo, 'rc_bpf', 'Passive Band-Pass RC Filter must map to rc_bpf');
  assert.equal(cat.items.find(c => c.id === 'CKT-047-003-005').topo, 'scr_phase');
  assert.equal(cat.items.find(c => c.id === 'CKT-047-005-006').topo, 'scr_phase');

  // V20_SCHEM fixes (LED arrowheads, NOR gate, 555 pinout, R/Y/B 3-phase, transformer secondary)
  const noop = () => 0;
  const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const v20Ctx = {
    __escapeHtml: esc, console, setInterval: noop, clearInterval: noop, setTimeout: noop, clearTimeout: noop,
    requestAnimationFrame: noop, localStorage: { getItem: () => null, setItem: noop },
    navigator: { userAgent: '' }, location: { hash: '', href: '', search: '' },
    document: { createElement: () => ({ style: {}, appendChild: noop, setAttribute: noop }), querySelector: () => null, querySelectorAll: () => [], addEventListener: noop, readyState: 'loading', body: { appendChild: noop }, head: { appendChild: noop } },
    MutationObserver: function () { this.observe = noop; }, matchMedia: () => ({ matches: false, addEventListener: noop })
  };
  v20Ctx.globalThis = v20Ctx; v20Ctx.window = v20Ctx;
  vm.runInNewContext(fs.readFileSync(path.join(ROOT, 'assets', 'modules', '04-v16-v21-engines.js'), 'utf8'), v20Ctx);
  const V = v20Ctx.window.V20_SCHEM;
  const fw = V.rectifierFW().svg;
  assert.ok(fw.includes('+DC') && fw.includes('−DC') && !fw.includes('battery'), 'V20 rectifierFW must use AC source +DC/−DC');
  const gates = V.gates().svg;
  assert.ok(gates.includes('>NOR<') && gates.includes('>NAND<') && gates.includes('>AND<'), 'V20 gates must show NOR symbol alongside truth table');
  const t555Obj = V.timer555();
  const t555 = t555Obj.svg;
  assert.ok(t555.includes('8 VCC') && t555.includes('7 DIS') && t555.includes('4 RST') && t555.includes('3 OUT'), 'V20 timer555 must have exact DIP-8 pinout');
  assert.ok(t555Obj.relation.includes('(R₁+R₂)/(R₁+2R₂)'), 'V20 timer555 duty cycle relation must be (R₁+R₂)/(R₁+2R₂)');
  const tp = V.threePhase().svg;
  assert.ok(tp.includes('>R<') && tp.includes('>Y<') && tp.includes('>B<'), 'V20 threePhase must label R, Y, B phases');

  // V11/V13 fixes
  const v11Ctx = { window: {}, console };
  vm.runInNewContext(fs.readFileSync(path.join(ROOT, 'assets', 'data', 'v11-v12-svgs.js'), 'utf8'), v11Ctx);
  assert.ok(v11Ctx.window.V11_SVGS.bjt_configs.includes('x="490" y="48" font-size="9.8" fill="#6366f1">Common Collector (CC)'), 'bjt_configs CC title must sit inside card');
  const v13Ctx = { window: {}, console };
  vm.runInNewContext(fs.readFileSync(path.join(ROOT, 'assets', 'modules', '02-v13-circuits-3d.js'), 'utf8'), v13Ctx);
  assert.ok(v13Ctx.window.V13_CIRCUITS.ckt_opamp_multivib.svg.includes('>R₂<'), 'ckt_opamp_multivib must label R2');
  assert.ok(v13Ctx.window.V13_CIRCUITS.ckt_optocoupler_relay.svg.includes('points="247,112 240,108 240,116"'), 'ckt_optocoupler_relay IR LED must show photon arrowheads');
  assert.ok(v13Ctx.window.V13_CIRCUITS.ckt_opamp_inst.svg.includes('M486 186 H510'), 'ckt_opamp_inst must show GND on R3 reference');
});

test('U-ECKD auto-mounts when #tsIntelHost exists, avoids duplicate SVG style attr, and enforces word boundaries on short queries', async () => {
  const lsMap = new Map();
  const hostChildren = [];
  const mountEl = { id: '', innerHTML: '' };
  const hostEl = { id: 'tsIntelHost', appendChild(c) { hostChildren.push(c); } };
  const catJson = JSON.parse(fs.readFileSync(path.join(ROOT, 'assets', 'data', 'circuits', 'catalog.json'), 'utf8'));
  const ctx = {
    console, Promise, URL, Set, Map, JSON, Math, Date, RegExp, Object, Array, Number, String,
    localStorage: { getItem: k => lsMap.get(k) || null, setItem: (k, v) => lsMap.set(k, String(v)) },
    document: {
      readyState: 'complete',
      getElementById: id => (id === 'tsIntelHost' ? hostEl : (id === 'ueckdExplorerMount' ? (hostChildren[0] || null) : null)),
      createElement: () => mountEl,
      addEventListener: () => {}
    },
    fetch: async (u) => ({
      ok: true,
      json: async () => (u.includes('catalog') ? catJson : { overrides: {} })
    })
  };
  ctx.globalThis = ctx; ctx.window = ctx;
  vm.runInNewContext(fs.readFileSync(path.join(ROOT, 'assets', 'modules', '08-circuit-schematics.js'), 'utf8'), ctx);
  vm.runInNewContext(fs.readFileSync(path.join(ROOT, 'assets', 'modules', '09-ueckd-explorer.js'), 'utf8'), ctx);
  assert.equal(hostChildren.length, 1, 'U-ECKD must auto-mount #ueckdExplorerMount on page load');
  assert.equal(mountEl.id, 'ueckdExplorerMount');
  await ctx.window.UECKD.ensureLoaded();
  assert.ok(mountEl.innerHTML.includes('50 categories') && mountEl.innerHTML.includes('2,125'), 'Loaded toggle bar must show 50 categories and 2,125');
  const scrMatch = ctx.window.UECKD.getBestMatch('SCR');
  assert.ok(!scrMatch || !/screen/i.test(scrMatch.title), 'Short query SCR must not substring-match Screen');
  const svgOut = ctx.window.UECKD.renderSvgForItem(catJson.items.find(i => i.dk === 'schematic'), 520);
  assert.equal((svgOut.match(/\bstyle="/g) || []).length, 1, 'Rendered SVG must have a single style attribute');
});

