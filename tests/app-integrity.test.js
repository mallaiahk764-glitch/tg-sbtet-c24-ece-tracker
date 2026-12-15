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

function makeFakeElement() {
  return {
    style: { setProperty() {}, removeProperty() {}, getPropertyValue() { return ''; } },
    dataset: {},
    classList: { add() {}, remove() {}, toggle() {}, contains() { return false; } },
    attributes: {},
    innerHTML: '',
    textContent: '',
    value: '',
    children: [],
    parentNode: null,
    appendChild(child) { this.children.push(child); child.parentNode = this; return child; },
    insertBefore(child) { this.children.push(child); child.parentNode = this; return child; },
    removeChild() {},
    setAttribute(k, v) { this.attributes[k] = String(v); },
    getAttribute(k) { return this.attributes[k] ?? null; },
    removeAttribute(k) { delete this.attributes[k]; },
    addEventListener() {},
    removeEventListener() {},
    querySelector() { return null; },
    querySelectorAll() { return []; },
    getBoundingClientRect() { return { top: 0, left: 0, width: 0, height: 0 }; },
    contains() { return false; },
    closest() { return null; },
    focus() {},
    scrollIntoView() {}
  };
}

test('slim index.html uses lazy branch loading and a11y landmarks', () => {
  const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  assert.ok(Buffer.byteLength(html, 'utf8') < 60 * 1024, 'index.html should stay slim (<60 KB)');
  assert.match(html, /<link rel="stylesheet" href="\/assets\/styles\.css">/);
  assert.match(html, /<script src="\/assets\/data\/v19-ec\.js"><\/script>/);
  assert.equal(html.includes('v19-sections.js'), false, 'monolithic v19-sections.js must be replaced by lazy loading');
  assert.equal(html.includes('data:image/jpeg;base64,'), false, 'base64 JPEG blobs must not be inlined in index.html');
  assert.match(html, /class="skip-link"/);
  assert.match(html, /id="mainContent"/);
  // Raw crawler-visible HTML text must carry zero legacy SBTET/C-24/diploma branding
  const htmlTextOnly = html
    .replace(/https?:\/\/[^\s"'<>]+/g, '')
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/\b(?:id|for|name|data-[a-z-]+)="[^"]*"/gi, '');
  assert.equal(/\b(TG\s*SBTET|SBTET|C-24|Telangana|diploma|polytechnic|EC-501|EC-510|EC-601)\b/i.test(htmlTextOnly), false, 'index.html still contains legacy branding');
  assert.match(html, /<noscript>[\s\S]*Topic Studio[\s\S]*<\/noscript>/);
  assert.match(html, /id="bookLegacyWrap"[^>]*\bhidden\b[^>]*aria-hidden="true"/);
});

test('all extracted data scripts and app.js execute without errors and enforce fixes', async () => {
  const localStorage = makeStorage();
  const sessionStorage = makeStorage();

  localStorage.setItem('tg_sbtet_ctx_v4', JSON.stringify({
    scheme: 'C-24',
    branch: 'EC',
    aiProvider: 'gemini',
    aiKey: 'legacy-secret-key'
  }));

  const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  const htmlIds = new Set([...html.matchAll(/\bid="([^"]+)"/g)].map(m => m[1]));
  const elById = new Map();
  const getOrCreateEl = (id) => {
    if (!htmlIds.has(id)) return null;
    if (!elById.has(id)) {
      const el = makeFakeElement();
      el.id = id;
      elById.set(id, el);
    }
    return elById.get(id);
  };

  const document = {
    body: makeFakeElement(),
    head: makeFakeElement(),
    documentElement: makeFakeElement(),
    readyState: 'complete',
    activeElement: null,
    getElementById(id) { return getOrCreateEl(id); },
    querySelector() { return null; },
    querySelectorAll() { return []; },
    createElement() { return makeFakeElement(); },
    createElementNS() { return makeFakeElement(); },
    createTextNode(t) { return { textContent: t }; },
    addEventListener() {},
    removeEventListener() {}
  };

  let lastFetchUrl = '';
  let lastFetchBody = null;
  const mockFetch = async (url, opts) => {
    lastFetchUrl = url;
    if (String(url).startsWith('/assets/data/v19/')) {
      const payload = JSON.parse(fs.readFileSync(path.join(ROOT, String(url).replace(/^\//, '')), 'utf8'));
      return { ok: true, json: async () => payload };
    }
    lastFetchBody = opts && opts.body ? JSON.parse(opts.body) : null;
    return {
      ok: true,
      json: async () => ({ text: 'Mocked proxy reply', provider: 'gemini-server' })
    };
  };

  const sandbox = {
    console: { log() {}, warn() {}, error() {} },
    localStorage,
    sessionStorage,
    document,
    navigator: { userAgent: 'node-test' },
    location: { href: 'https://tg-sbtet-c24-ece-tracker.vercel.app/', hash: '', search: '', pathname: '/', hostname: 'tg-sbtet-c24-ece-tracker.vercel.app', protocol: 'https:', origin: 'https://tg-sbtet-c24-ece-tracker.vercel.app' },
    history: { replaceState() {}, pushState() {} },
    fetch: mockFetch,
    URL,
    URLSearchParams,
    AbortController,
    Intl,
    setTimeout: () => 0,
    clearTimeout() {},
    setInterval: () => 0,
    clearInterval() {},
    requestAnimationFrame: () => 0,
    cancelAnimationFrame() {},
    matchMedia: () => ({ matches: false, addEventListener() {}, addListener() {} }),
    addEventListener() {},
    removeEventListener() {},
    scrollTo() {},
    scrollY: 0,
    innerWidth: 1280,
    innerHeight: 800,
    devicePixelRatio: 1
  };
  sandbox.window = sandbox;
  sandbox.globalThis = sandbox;
  sandbox.self = sandbox;

  const scriptSrcs = [...html.matchAll(/<script src="(\/assets\/[^"]+)"><\/script>/g)].map(m => m[1]);
  assert.ok(scriptSrcs.length >= 10, 'expected modular script tags in index.html');

  for (const src of scriptSrcs) {
    const full = path.join(ROOT, src.replace(/^\//, ''));
    const code = fs.readFileSync(full, 'utf8');
    vm.runInNewContext(code, sandbox, { filename: src });
  }

  // Canonical escape helper escapes all 5 HTML special characters
  assert.equal(sandbox.__escapeHtml(`<a href="x">'&'</a>`), '&lt;a href=&quot;x&quot;&gt;&#39;&amp;&#39;&lt;/a&gt;');
  assert.equal(sandbox.t4Esc(`'test'`), '&#39;test&#39;');

  // Extracted globals populated cleanly (EC-only on initial boot; media assets removed)
  assert.equal(sandbox.V13_WM_THUMBS, undefined);
  assert.equal(Object.keys(sandbox.V19_SECTIONS).length, 1);
  assert.ok(Object.keys(sandbox.V20_KNOW).length > 0);
  assert.ok(Object.keys(sandbox.V20_GLOSS).length > 0);
  assert.ok(sandbox.V21_BOARDS);
  assert.equal(sandbox.V20_VERSION, 'v21.2');

  // Delegated CSP event dispatcher parses safe literals, objects, and blocks prototypes
  let captured = null;
  let stopped = false;
  sandbox.__testTarget = (a, b, c, d) => { captured = { a, b, c, d }; };
  sandbox.__dispatchEventExpr(
    "event.stopPropagation();__testTarget('hi', -42.5, {sid:'ec105', ok:true}, this.value)",
    { value: 'abc' },
    { stopPropagation() { stopped = true; } }
  );
  assert.equal(stopped, true);
  assert.equal(JSON.stringify(captured), JSON.stringify({ a: 'hi', b: -42.5, c: { sid: 'ec105', ok: true }, d: 'abc' }));
  captured = null;
  sandbox.__dispatchEventExpr('constructor.constructor("return 1")()', {}, {});
  assert.equal(captured, null);

  // Lazy-loading AI branch fetches both AI (6) and shared CS (17) courses
  const loadRes = await sandbox.__loadV19Branch('AI');
  assert.equal(loadRes.loaded, true);
  assert.equal(loadRes.courses, 6);
  assert.equal(Object.keys(sandbox.V19_SECTIONS).length, 24);
  const aiCourses = sandbox.t4GetBranchCourses('AI', 0);
  const aiMissing = aiCourses.filter((c) => {
    const b = sandbox.__v13BookData()[c.id];
    return !b || Object.keys(b).length === 0;
  });
  assert.equal(aiCourses.length, 30);
  assert.equal(aiMissing.length, 0);

  // EC includes all 32 official courses (including CS-403 Python Programming)
  const ecCourses = sandbox.t4GetBranchCourses('EC', 0);
  assert.equal(ecCourses.length, 32);
  assert.ok(ecCourses.some((c) => c.id === 'cs403'));

  // v13SetBranch triggers lazy load and updates v14 search index
  sandbox.v14SearchTopics('lathe', 5);
  sandbox.v13SetBranch('ME');
  await new Promise((r) => setTimeout(r, 30));
  const meHits = sandbox.v14SearchTopics('lathe', 5).map((r) => r.code);
  assert.ok(meHits.some((code) => code.startsWith('ME-')), `Expected ME hit for "lathe", got ${meHits.join(',')}`);

  // All remaining branches load cleanly and renderBook never crashes or shows "Custom Added Unit"
  await sandbox.__loadAllV19Branches();
  for (const [br, sid, expectSec] of [
    ['EC', 'ec105', true],
    ['EC', 'cs403', true],
    ['ME', 'me302', true],
    ['EE', 'ee302', true],
    ['CE', 'ce302', true],
    ['CS', 'cs302', true],
    ['AI', 'ai401', true],
    ['CH', 'ch302', false],
    ['AME', 'ame105', false]
  ]) {
    sandbox.T4_CTX.branch = br;
    sandbox.selectBookUnit(sid, 0);
    const pane = document.getElementById('bookReaderPane').innerHTML;
    assert.ok(pane.length > 200, `Empty reader pane for ${br}/${sid}`);
    assert.equal(pane.includes('Custom Added Unit'), false, `Unexpected Custom Added Unit for ${br}/${sid}`);
    if (expectSec) {
      assert.ok(pane.includes('class="book-section"'), `Missing book sections for ${br}/${sid}`);
    } else {
      assert.ok(pane.includes('Syllabus Topics'), `Missing syllabus outline topics for ${br}/${sid}`);
    }
  }

  // v14OpenTopic lands on the requested subject & unit (not ec501 unit 1)
  sandbox.T4_CTX.branch = 'ME';
  sandbox.v14OpenTopic('me302', 2, 0);
  const jumpedPane = document.getElementById('bookReaderPane').innerHTML;
  assert.ok(jumpedPane.includes('ME-302') || jumpedPane.includes('me302'));
  assert.ok(/UNIT 3/i.test(jumpedPane));

  // No 3D models or fake concept charts on non-3D subjects (Maths, English, Chemistry, Entrepreneurship, CS/Networking)
  const bookMap = sandbox.__v13BookData();
  for (const sid of ['sc102', 'sc202', 'sc301', 'sc401', 'sc104', 'sc204', 'hu101', 'hu201', 'ec501']) {
    for (const uk of Object.keys(bookMap[sid] || {})) {
      for (const sec of (bookMap[sid][uk].sections || [])) {
        assert.equal(sandbox.V21_TOPIC({ sid, title: sec.title || '', body: sec.body || '' }), '', `Unexpected V21 3D/card for ${sid}/${uk}: ${sec.title}`);
      }
    }
  }
  for (const sid of ['ec404', 'cs302', 'cs303', 'cs403']) {
    for (const uk of Object.keys(bookMap[sid] || {})) {
      for (const sec of (bookMap[sid][uk].sections || [])) {
        const h = sandbox.V21_TOPIC({ sid, title: sec.title || '', body: sec.body || '' });
        assert.equal(h.includes('v21-pane-3d'), false, `Unexpected 3D pane on ${sid}/${uk}: ${sec.title}`);
      }
    }
  }
  // Physical engineering subjects retain their real interactive 3D panels
  let ec106Has3d = false;
  for (const uk of Object.keys(bookMap.ec106 || {})) {
    for (const sec of (bookMap.ec106[uk].sections || [])) {
      if (sandbox.V21_TOPIC({ sid: 'ec106', title: sec.title || '', body: sec.body || '' }).includes('v21-pane-3d')) ec106Has3d = true;
    }
  }
  assert.equal(ec106Has3d, true, 'Expected EC-106 to keep its genuine 3D semiconductor/diode models');

  // Grouped subject picker (no merged flat soup), semester filter, and IoT typo fixed
  sandbox.T4_CTX.branch = 'EC';
  sandbox.toggleShowAllBookSubjs();
  const branchBar = document.getElementById('bookBranchBar').innerHTML;
  assert.ok(branchBar.includes('Switch branch (separate syllabus):'));
  const pillsHtml = document.getElementById('bookSubjPills').innerHTML;
  assert.ok(pillsHtml.includes('Core EC Subjects'));
  assert.ok(pillsHtml.includes('Electives'));
  assert.ok(pillsHtml.includes('Shared Inter-Dept Courses'));
  assert.ok(pillsHtml.includes('Common Foundation (HU / SC)'));
  assert.equal(pillsHtml.includes('IoT (IoT)'), false);
  sandbox.setBookSemFilter(1);
  const sem1Pills = document.getElementById('bookSubjPills').innerHTML;
  assert.ok(sem1Pills.includes('EC-105') && sem1Pills.includes('SC-102'));
  assert.equal(sem1Pills.includes('EC-402'), false);
  sandbox.setBookSemFilter(0);

  // Full textbook lessons (v8-shell) restored and Textbook Companion extras expanded (31 courses, 118 units, 190 topics)
  let tbCourses = 0, tbUnits = 0, tbTopics = 0;
  for (const cid of Object.keys(sandbox.TEXTBOOK_EXTRAS || {})) {
    tbCourses++;
    for (const uk of Object.keys(sandbox.TEXTBOOK_EXTRAS[cid] || {})) {
      tbUnits++;
      tbTopics += (sandbox.TEXTBOOK_EXTRAS[cid][uk].topics || []).length;
    }
  }
  assert.equal(tbCourses, 31);
  assert.equal(tbUnits, 118);
  assert.equal(tbTopics, 190);
  sandbox.selectBookUnit('ec106', 0);
  const ec106Pane = document.getElementById('bookReaderPane').innerHTML;
  assert.ok(ec106Pane.includes('v8-shell'), 'Expected full textbook v8-shell lesson on EC-106');
  assert.ok(ec106Pane.includes('tb-companion-card'), 'Expected Textbook Companion extras on EC-106');
  assert.ok(ec106Pane.includes('v21-pane-3d'), 'Expected genuine 3D semiconductor pane on EC-106');
  assert.ok(ec106Pane.includes('aria-hidden="true"'), 'Expected decorative 3D stage to carry aria-hidden="true"');

  // Gold-standard EC-406 Unit 1 textbook chapter + zero BJT leak + dynamic quiz pass threshold
  const ec406Ch = bookMap.ec406 && bookMap.ec406.u1;
  assert.ok(ec406Ch, 'Expected EC-406 u1 textbook chapter');
  assert.equal(ec406Ch.sections.length, 4);
  assert.equal(ec406Ch.sections.filter((s) => !!s.svgRaw).length, 4);
  assert.equal(ec406Ch.sections.reduce((a, s) => a + (s.tables ? s.tables.length : 0), 0), 6);
  assert.equal(ec406Ch.qa.length, 12);
  assert.equal(ec406Ch.cards.length, 10);
  assert.equal(ec406Ch.quiz.length, 8);
  sandbox.T4_CTX.branch = 'EC';
  sandbox.selectBookUnit('ec406', 0);
  const ec406Pane = document.getElementById('bookReaderPane').innerHTML;
  assert.ok(ec406Pane.includes('Full Textbook (AI)'), 'Expected Full Textbook (AI) button in reader header');
  assert.ok(ec406Pane.includes('Table 1.6'), 'Expected Table 1.6 CMOS comparison table');
  assert.ok(ec406Pane.includes('Score 6/8+'), 'Expected dynamic quiz pass threshold 6/8+ for 8 MCQs');
  assert.ok(ec406Pane.includes('SLO 1.1') && ec406Pane.includes('SLO 1.10'), 'Expected all SLO badges 1.1–1.10');
  assert.equal(ec406Pane.includes('Common-Emitter'), false, 'MOSFET/CMOS chapter must not leak BJT Common-Emitter content');
  assert.equal(ec406Pane.includes('v21-stage'), false, 'EC-406 Unit 1 should not inject unrelated 3D stage');
  assert.ok(ec406Pane.includes('Who invented the silicon planar process'), 'Expected EC-406 Unit 1 flashcards to render');

  // _aiFindKnowledge distinguishes MOSFET / CMOS / JFET from BJT
  assert.match(sandbox._aiFindKnowledge('Basic MOS Transistor Structure & Circuit Symbols').analogy, /MOSFET/i);
  assert.match(sandbox._aiFindKnowledge('CMOS Fabrication p-well n-well Twin-Tub').analogy, /MOSFET/i);
  assert.match(sandbox._aiFindKnowledge('JFET transistor characteristics').analogy, /MOSFET/i);
  assert.match(sandbox._aiFindKnowledge('BJT Common Emitter Amplifier Biasing').analogy, /BJT/i);

  // V21_TOPIC never falls back to fake conceptPage card filler
  assert.equal(sandbox.V21_TOPIC({ sid: 'ec406', title: 'Introduction to IC Evolution', body: 'Moore law scaling' }), '');

  // Universal Topic Studio searches across ALL branches, circuits, SVGs & 3D models
  assert.equal(typeof sandbox.topicStudioSearch, 'function');
  assert.equal(typeof sandbox.openTopicStudio, 'function');
  assert.equal(sandbox.__topicStudioModelsCount(), 30);
  const tsRect = sandbox.__topicStudioSearchAll('explain half wave rectifier step by step with circuit');
  assert.ok(tsRect.totalHits >= 10, 'Expected multi-branch hits for half-wave rectifier');
  assert.ok(tsRect.branches.includes('EE') && tsRect.branches.includes('EC'));
  assert.equal(tsRect.models[0].model.model_id, 'm3d_pn_junction');
  const tsCmos = sandbox.__topicStudioSearchAll('CMOS Fabrication p-well n-well Twin-Tub');
  assert.equal(tsCmos.topics[0].sid, 'ec406');
  assert.equal(tsCmos.models[0].model.model_id, 'm3d_cmos_inv');
  assert.equal(tsCmos.models.some((m) => m.model.model_id === 'm3d_bjt_npn'), false, 'CMOS query must never match BJT 3D model');
  const tsTrf = sandbox.__topicStudioSearchAll('Transformer');
  assert.equal(tsTrf.models[0].model.model_id, 'm3d_transformer');
  assert.equal(tsTrf.models.some((m) => m.model.model_id === 'm3d_neural'), false, 'Electrical transformer must not match neural MLP');
  const tsMiss = sandbox.__topicStudioSearchAll('quantum unicorn xyzzy');
  assert.equal(tsMiss.totalHits, 0, 'Unmatched gibberish query must return 0 hits (no junk matches)');

  // Personalized Recommendations, Search Pattern Analysis & Silent Auto-Feedback
  sandbox.topicStudioResetIntel();
  const coldRecs = sandbox.__topicStudioRecommendations();
  assert.equal(coldRecs.personalized, false);
  assert.ok(coldRecs.items.length >= 4);

  sandbox.topicStudioSearch('PN Junction Diode', 'tsInlineResults');
  sandbox.topicStudioSearch('PN Junction Diode', 'tsInlineResults');
  sandbox.topicStudioSearch('quantum unicorn xyzzy', 'tsInlineResults');
  const pat = sandbox.__topicStudioPatterns();
  assert.ok(pat.totalSearches >= 2, 'Expected recorded searches in pattern analytics');
  assert.equal(pat.zeroHit, 1, 'Expected 0-hit query logged automatically');
  assert.ok(pat.upgrades.some((u) => u.type === 'missing_topic'), 'Expected 0-hit query auto-queued for future updates');
  assert.ok(pat.keywords.some((k) => k.k === 'diode'), 'Expected keyword frequency tracked');

  const hotRecs = sandbox.__topicStudioRecommendations();
  assert.equal(hotRecs.personalized, true, 'Recommendations must personalize after searches');

  // Silent inline pulse (no modal) updates feedback store & future-update queue
  sandbox.topicStudioSearch('CMOS Fabrication', 'tsInlineResults');
  sandbox.topicStudioPulse(-1, 'tsInlineResults');
  sandbox.topicStudioPulseTag('Needs 3D', 'tsInlineResults');
  const fbAfter = sandbox.__topicStudioFeedback();
  assert.equal(fbAfter.entries.length, 1);
  assert.equal(fbAfter.entries[0].rating, -1);
  assert.equal(fbAfter.entries[0].tag, 'Needs 3D');
  assert.ok(Object.values(fbAfter.gaps).some((g) => g.type === 'needs_3d'));

  // No data-on-* attribute uses raw JSON.stringify (double-quote break)
  for (const file of ['index.html', ...fs.readdirSync(path.join(ROOT, 'assets/modules')).filter((f) => f.endsWith('.js')).map((f) => path.join('assets/modules', f))]) {
    const src = fs.readFileSync(path.join(ROOT, file), 'utf8');
    assert.equal(/data-on-[a-z]+="[^"]*JSON\.stringify/.test(src), false, `Nested JSON.stringify inside data-on-* in ${file}`);
  }

  // Legacy aiKey migrated from localStorage -> sessionStorage
  assert.equal(sandbox.T4_CTX.aiKey, 'legacy-secret-key');
  assert.equal(sessionStorage.getItem('tg_sbtet_ai_key_session_v1'), 'legacy-secret-key');
  assert.equal(JSON.parse(localStorage.getItem('tg_sbtet_ctx_v4')).aiKey, undefined);

  // Saving new aiKey keeps localStorage clean
  sandbox.T4_CTX.aiKey = 'new-session-key';
  sandbox.t4SaveCtx();
  assert.equal(sessionStorage.getItem('tg_sbtet_ai_key_session_v1'), 'new-session-key');
  assert.equal(JSON.parse(localStorage.getItem('tg_sbtet_ctx_v4')).aiKey, undefined);

  // Wikimedia URL validator blocks spoofing and non-HTTPS schemes
  assert.equal(sandbox.__isWikimediaUrl('https://commons.wikimedia.org/wiki/File:Test.jpg'), true);
  assert.equal(sandbox.__isWikimediaUrl('https://evil.example/?ref=wikimedia.org'), false);
  assert.equal(sandbox.__isWikimediaUrl('javascript:alert("wikimedia.org")'), false);
  assert.equal(sandbox.__isWikimediaUrl('http://commons.wikimedia.org/wiki/File:Test.jpg'), false);

  // v13CallFreeOnlineAi sends question + systemPrompt + messages to /api/ai
  sandbox.T4_CTX.aiProvider = 'vercel';
  sandbox.T4_CTX.aiModel = 'gemini-2.5-flash';
  const reply = await sandbox.v13CallFreeOnlineAi('Tutor system prompt', 'What is a PN junction?', []);
  assert.equal(lastFetchUrl, '/api/ai');
  assert.equal(lastFetchBody.question, 'What is a PN junction?');
  assert.equal(lastFetchBody.systemPrompt, 'Tutor system prompt');
  assert.equal(lastFetchBody.model, 'gemini-2.5-flash');
  assert.ok(Array.isArray(lastFetchBody.messages));
  assert.equal(reply.text, 'Mocked proxy reply');
  assert.equal(reply.provider, 'gemini-server');

  // Lazy-render guard: renderBook() does not populate legacy DOM while #bookLegacyWrap is hidden
  const legacyWrap = sandbox.document.getElementById('bookLegacyWrap');
  const paneEl = sandbox.document.getElementById('bookReaderPane');
  paneEl.innerHTML = '';
  legacyWrap.hidden = true;
  sandbox.renderBook();
  assert.equal(paneEl.innerHTML, '', 'renderBook must stay skipped while #bookLegacyWrap is hidden');
  legacyWrap.hidden = false;
  sandbox.renderBook();
  assert.ok(paneEl.innerHTML.length > 0, 'renderBook must populate #bookReaderPane once unhidden');
});
