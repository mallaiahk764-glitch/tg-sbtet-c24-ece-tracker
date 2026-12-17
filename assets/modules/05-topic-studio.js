/* ==========================================================================
   Topic Studio (05-topic-studio.js)
   Simple, clean search-first engineering & science explainer:
     • Search any topic → step-by-step explanation, formulas, worked examples,
       2D circuit schematics & interactive 3D simulations.
     • Personalized recommendations based on local search history.
     • Compact search pattern analysis & quiet, zero-popup feedback queue.
     • 100% private (localStorage only) & CSP-safe (zero inline events).
   ========================================================================== */
(function () {
  'use strict';
  const W = window;

  const INTEL_KEY = 'topic_studio_intel_v1';
  const FEEDBACK_KEY = 'topic_studio_feedback_v1';
  const LEARNED_KEY = 'ts_learned_topics_v1';
  const MAX_LEARNED_TOPICS = 60;
  const MAX_SEARCH_LOG = 200;
  const MAX_EVENTS_LOG = 300;
  const MAX_FEEDBACK_LOG = 200;
  const MAX_QUERY_LEN = 200;
  const FORBIDDEN_KEYS = { __proto__: 1, prototype: 1, constructor: 1 };
  const ALLOWED_PULSE_TAGS = new Set(['Needs 3D', 'More detail', 'Needs circuit', 'Wrong match']);

  function slugifyTopic(raw) {
    return String(raw == null ? '' : raw)
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '_')
      .replace(/^_+|_+$/g, '')
      .slice(0, 64);
  }

  function sanitizeLearnedSvg(raw) {
    let s = String(raw == null ? '' : raw).trim();
    if (!s || s.length > 24000 || !/<svg[\s>]/i.test(s) || !/<\/svg>/i.test(s)) return '';
    s = s.replace(/<\?xml[\s\S]*?\?>/gi, '');
    s = s.replace(/<!DOCTYPE[\s\S]*?>/gi, '');
    s = s.replace(/<script[\s\S]*?<\/script>/gi, '');
    s = s.replace(/<foreignObject[\s\S]*?<\/foreignObject>/gi, '');
    s = s.replace(/<style[\s\S]*?<\/style>/gi, '');
    s = s.replace(/<(iframe|object|embed|audio|video|image|a|use)\b[\s\S]*?(?:<\/\1>|\/?>)/gi, '');
    s = s.replace(/\son[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '');
    s = s.replace(/\s(?:href|xlink:href)\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '');
    s = s.replace(/javascript\s*:/gi, '');
    s = s.replace(/url\(\s*['"]?https?:[^)]*\)/gi, 'none');
    s = s.replace(/&(?!amp;|lt;|gt;|quot;|apos;|#\d+;|#x[0-9a-fA-F]+;)/g, '&amp;');
    const m = s.match(/<svg[\s\S]*?<\/svg>/i);
    return m ? m[0] : '';
  }

  const LEARNED_TOPICS = [];
  function learnedEntryToCurated(entry, persisted) {
    if (!entry || typeof entry !== 'object') return null;
    const title = String(entry.title || '').replace(/\0/g, '').trim().slice(0, 120);
    const slug = slugifyTopic(entry.slug || title);
    const body = String(entry.body || '').replace(/\0/g, '').trim().slice(0, 3200);
    const why = String(entry.why || '').replace(/\0/g, '').trim().slice(0, 600);
    if (!title || !slug || (!body && !why)) return null;
    const cleanSvg = sanitizeLearnedSvg(entry.svg || '');
    if (cleanSvg && W.V13_CIRCUITS && typeof W.V13_CIRCUITS === 'object') {
      W.V13_CIRCUITS['ckt_auto_' + slug] = {
        title: title,
        code: String(entry.code || 'AUTO').slice(0, 24),
        cat: 'Auto-Learned',
        formula: String(entry.formula || '').slice(0, 320),
        svg: cleanSvg,
        notes: why
      };
    }
    const tbl = (entry.table && Array.isArray(entry.table.headers) && Array.isArray(entry.table.rows))
      ? [entry.table.headers].concat(entry.table.rows)
      : undefined;
    const qa = Array.isArray(entry.qa)
      ? entry.qa.filter(function (x) { return x && x.q && x.a; }).slice(0, 4).map(function (x) {
          return { m: Number(x.m) || 2, q: String(x.q).slice(0, 240), a: String(x.a).slice(0, 800) };
        })
      : [];
    const safeSourceUrl = /^https:\/\/(?:en\.wikipedia\.org|duckduckgo\.com)\//i.test(String(entry.sourceUrl || ''))
      ? String(entry.sourceUrl).slice(0, 240)
      : '';
    return {
      sid: 'ts_auto_' + slug,
      code: String(entry.code || 'AUTO').slice(0, 24),
      courseName: String(entry.courseName || 'Auto-Learned Engineering Reference').slice(0, 80),
      branch: String(entry.branch || 'EC').slice(0, 12),
      sem: 0,
      uk: 'u1',
      unitIdx: 0,
      unitTitle: String(entry.unitTitle || 'Auto-Learned Circuits').slice(0, 80),
      sec: {
        title: title,
        why: why,
        body: body || why,
        formula: String(entry.formula || '').slice(0, 320),
        table: tbl,
        example: String(entry.example || '').slice(0, 900),
        svgRaw: cleanSvg,
        modelHint: String(entry.modelHint || '').slice(0, 40),
        topicClass: String(entry.topicClass || '').slice(0, 32),
        diagramType: String(entry.diagramType || '').slice(0, 32),
        architectureNote: String(entry.architectureNote || '').slice(0, 400),
        needsInfo: String(entry.needsInfo || '').slice(0, 400),
        isLearned: true,
        learnedSlug: slug,
        persisted: persisted || entry.persisted || 'local',
        provider: String(entry.provider || 'web-learned').slice(0, 32),
        learnedAt: String(entry.learnedAt || '').slice(0, 40),
        sourceUrl: safeSourceUrl
      },
      ch: {
        title: title,
        qa: qa
      }
    };
  }

  function loadLearnedTopics() {
    LEARNED_TOPICS.length = 0;
    try {
      const raw = W.localStorage.getItem(LEARNED_KEY);
      if (!raw) return;
      const list = JSON.parse(raw);
      if (!Array.isArray(list)) return;
      list.slice(0, MAX_LEARNED_TOPICS).forEach(function (item) {
        const cur = learnedEntryToCurated(item, item && item.persisted);
        if (cur) LEARNED_TOPICS.push(cur);
      });
    } catch (_) {}
  }

  function persistLearnedList(list) {
    try {
      W.localStorage.setItem(LEARNED_KEY, JSON.stringify(list.slice(0, MAX_LEARNED_TOPICS)));
    } catch (_) {
      try {
        W.localStorage.setItem(LEARNED_KEY, JSON.stringify(list.slice(0, Math.min(20, list.length))));
      } catch (__) {}
    }
  }

  function saveLearnedEntry(entry, persisted) {
    const rec = Object.assign({}, entry, { persisted: persisted === 'global' ? 'global' : 'local' });
    const cur = learnedEntryToCurated(rec, rec.persisted);
    if (!cur) return null;
    const slug = cur.sec.learnedSlug;
    let rawList = [];
    try {
      const parsed = JSON.parse(W.localStorage.getItem(LEARNED_KEY) || '[]');
      if (Array.isArray(parsed)) rawList = parsed;
    } catch (_) {}
    rawList = rawList.filter(function (x) { return x && slugifyTopic(x.slug || x.title) !== slug; });
    rawList.unshift(rec);
    persistLearnedList(rawList);
    for (let i = LEARNED_TOPICS.length - 1; i >= 0; i--) {
      if (LEARNED_TOPICS[i].sec && LEARNED_TOPICS[i].sec.learnedSlug === slug) LEARNED_TOPICS.splice(i, 1);
    }
    LEARNED_TOPICS.unshift(cur);
    return cur;
  }

  function removeLearnedEntry(slug) {
    const clean = slugifyTopic(slug);
    if (!clean) return;
    try {
      const parsed = JSON.parse(W.localStorage.getItem(LEARNED_KEY) || '[]');
      if (Array.isArray(parsed)) {
        persistLearnedList(parsed.filter(function (x) { return x && slugifyTopic(x.slug || x.title) !== clean; }));
      }
    } catch (_) {}
    for (let i = LEARNED_TOPICS.length - 1; i >= 0; i--) {
      if (LEARNED_TOPICS[i].sec && LEARNED_TOPICS[i].sec.learnedSlug === clean) LEARNED_TOPICS.splice(i, 1);
    }
    if (W.V13_CIRCUITS && W.V13_CIRCUITS['ckt_auto_' + clean]) {
      delete W.V13_CIRCUITS['ckt_auto_' + clean];
    }
  }

  function isSafeKey(k) {
    return typeof k === 'string' && k.length > 0 && !FORBIDDEN_KEYS[k];
  }

  function safeDict(obj) {
    const out = Object.create(null);
    if (!obj || typeof obj !== 'object') return out;
    Object.keys(obj).forEach(function (k) {
      if (isSafeKey(k)) out[k] = obj[k];
    });
    return out;
  }

  function safeAttrArg(raw) {
    return esc(String(raw == null ? '' : raw).replace(/[\\'"`\r\n\0]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, MAX_QUERY_LEN));
  }

  function sanitizeSvg(html) {
    if (!html) return '';
    return String(html)
      .replace(/<script\b[\s\S]*?<\/script>/gi, '')
      .replace(/<foreignObject\b[\s\S]*?<\/foreignObject>/gi, '')
      .replace(/\s+on[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '')
      .replace(/(href|xlink:href)\s*=\s*(["'])\s*javascript:[\s\S]*?\2/gi, '$1=$2#$2');
  }

  const SUBJECT_AREA = {
    EC: 'Electronics',
    EE: 'Electrical',
    ME: 'Mechanical',
    CE: 'Civil',
    CS: 'Computer Science',
    AI: 'AI & Data',
    CH: 'Chemical',
    AME: 'Automobile',
    BM: 'Biomedical',
    MIN: 'Mining',
    MET: 'Metallurgy',
    SC: 'Physics & Maths',
    HU: 'Communication'
  };

  function areaName(code) {
    return SUBJECT_AREA[String(code || '').toUpperCase()] || 'Engineering';
  }

  function cleanCourseTitle(raw) {
    return sanitizeProse(String(raw || '')
      .replace(/\[[^\]]*\]/g, '')
      .replace(/\s*\(Elective[^)]*\)/gi, ''))
      .replace(/\s+/g, ' ')
      .trim() || 'Engineering';
  }

  function cleanTopicTitle(raw) {
    return sanitizeProse(String(raw || '').replace(/^\s*(?:\d+(?:\.\d+)*[.):\s-]*)+/, '').replace(/^[.\-–—:;\s]+/, '')).trim() || String(raw || '');
  }

  function sanitizeProse(raw) {
    return String(raw == null ? '' : raw)
      .replace(/\s*\([^)]*(?:TG\s*SBTET|SBTET|C-24|SLO\s*\d|Memorize\s+All|Check\s+Every|Every\s+Official|Ready\s+for\s+SEE|frequent\s+exam|favorite\s+\*{0,2}\d+-?mark|5M\s+SEE|Exam\s+Gold|Official\s+SEE|Official\s+C-?24|both\s+on\s+official|model\s+q!)[^)]*\)/gi, '')
      .replace(/\bHello\s+TG\s*SBTET\s*C-24\b/gi, 'Hello Topic Studio')
      .replace(/\bTG\s*SBTET\s*C-24\b/gi, 'Topic Studio')
      .replace(/\b(?:TG\s*SBTET|SBTET|Telangana\s+State\s+Board(?:\s+of\s+Technical\s+Education)?)\b/gi, 'Topic Studio')
      .replace(/\bC-24\s+(?:Diploma|scheme|curriculum|syllabus|exam)\b/gi, 'core engineering')
      .replace(/\bC-?24\b/gi, '')
      .replace(/\bcollege\s+diploma\b/gi, 'engineering')
      .replace(/\bdiploma\s+(lab|project|exam|level|course|students?)\b/gi, 'engineering $1')
      .replace(/\bdiploma\b/gi, 'engineering')
      .replace(/\bpolytechnic\b/gi, 'engineering')
      .replace(/\bexam staples in\s+(?:EC|EE|ME|CE|CS|AI|CH|SC|HU|AME|BM|MIN|MET)-\d{3}[A-Z]?\b/gi, 'core concepts')
      .replace(/\bin\s+(?:EC|EE|ME|CE|CS|AI|CH|SC|HU|AME|BM|MIN|MET)-\d{3}[A-Z]?\b/gi, 'in this subject')
      .replace(/\b(?:EC|EE|ME|CE|CS|AI|CH|SC|HU|AME|BM|MIN|MET)-\d{3}[A-Z]?\b/g, '')
      .replace(/\bSLO\s*\d+(?:\.\d+)*\b/gi, '')
      .replace(/\b(?:HIGH[- ]YIELD|OPEN[- ]BOOK)\s+(?:SEE|EXAM|MID|ECET)(?:\s+&\s+ECET)?(?:\s+(?:UNIT|TIP|FACT))?:?!?/gi, '')
      .replace(/\b(?:EXAM\s+GOLD|EXAM\s+TIP|EXAM[- ]READY):?!?\s*/gi, '')
      .replace(/\b\d+[Mm]\s+(?:SEE|exam|case-study)\s*(?:question|favorite|topic|q)?s?:?!?/gi, '')
      .replace(/\b(?:favorite|official)\s+\*{0,2}\d+-?mark\s+(?:SEE\s+)?question!?\*{0,2}/gi, '')
      .replace(/\bfor\s+any\s+case-study\s+question:/gi, 'pattern:')
      .replace(/\bfor\s+BOTH\s+`?\s*`?\s+theory\s+and\s+`?\s*`?\s+lab\b/gi, 'across theory and lab')
      .replace(/\bOpen\s+Book\b/gi, '')
      .replace(/\(\s*\)/g, '')
      .replace(/[ \t]{2,}/g, ' ')
      .replace(/\s+([.,;:])/g, '$1')
      .replace(/\s+-\s*$/g, '')
      .trim();
  }

  function esc(s) {
    if (typeof W.__escapeHtml === 'function') return W.__escapeHtml(s);
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  function fmtInline(s) {
    let out = esc(sanitizeProse(s));
    out = out.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
    out = out.replace(/\*([^*\n]+)\*/g, '<em>$1</em>');
    out = out.replace(/`([^`]+)`/g, '<code>$1</code>');
    return out;
  }

  function bodyToHtml(text) {
    if (!text) return '';
    return String(text).split(/\n{2,}/).map(function (blk) {
      const lines = blk.split('\n').map(function (l) { return l.trim(); }).filter(Boolean);
      if (!lines.length) return '';
      if (lines.every(function (l) { return /^[•\-*]\s+/.test(l); })) {
        return '<ul class="ts-list">' + lines.map(function (l) {
          return '<li>' + fmtInline(l.replace(/^[•\-*]\s+/, '')) + '</li>';
        }).join('') + '</ul>';
      }
      if (lines.every(function (l) { return /^\d+\.\s+/.test(l); })) {
        return '<ol class="ts-list">' + lines.map(function (l) {
          return '<li>' + fmtInline(l.replace(/^\d+\.\s+/, '')) + '</li>';
        }).join('') + '</ol>';
      }
      return '<p class="ts-p">' + lines.map(fmtInline).join('<br>') + '</p>';
    }).join('');
  }

  function tblHtml(input) {
    if (!input) return '';
    let head = [];
    let body = [];
    if (Array.isArray(input)) {
      if (!input.length) return '';
      head = Array.isArray(input[0]) ? input[0] : [];
      body = input.slice(1);
    } else if (typeof input === 'object' && Array.isArray(input.rows)) {
      head = Array.isArray(input.headers) ? input.headers : [];
      body = input.rows;
    } else {
      return '';
    }
    if (!head.length && !body.length) return '';
    return '<div class="ts-tbl-wrap"><table class="ts-tbl">' +
      (head.length ? '<thead><tr>' + head.map(function (c) { return '<th>' + fmtInline(c) + '</th>'; }).join('') + '</tr></thead>' : '') +
      '<tbody>' +
      body.map(function (r) {
        const cols = Array.isArray(r) ? r : [r];
        return '<tr>' + cols.map(function (c) { return '<td>' + fmtInline(c) + '</td>'; }).join('') + '</tr>';
      }).join('') +
      '</tbody></table></div>';
  }

  /* ---------------- Safe localStorage intel & silent feedback stores ---------------- */
  function readJson(key, fallback) {
    try {
      const raw = W.localStorage.getItem(key);
      if (!raw) return fallback;
      const parsed = JSON.parse(raw);
      return parsed && typeof parsed === 'object' ? parsed : fallback;
    } catch (_) {
      return fallback;
    }
  }

  function writeJson(key, val) {
    try {
      W.localStorage.setItem(key, JSON.stringify(val));
    } catch (_) {}
  }

  function getIntel() {
    const base = readJson(INTEL_KEY, null);
    if (base && Array.isArray(base.searches)) {
      base.events = Array.isArray(base.events) ? base.events : [];
      base.topicBoost = safeDict(base.topicBoost);
      base.branchScore = safeDict(base.branchScore);
      base.keywordScore = safeDict(base.keywordScore);
      return base;
    }
    return {
      v: 1,
      searches: [],     // { q, tokens, ts, hour, hits, branches, topSid, topUk, topTitle, hasSvg, has3d, reformulatedFrom }
      events: [],       // { type, q, sid, branch, val, ts }  type: view_topic|open_book|open_3d|expand_qa|ask_ai|rec_click|dwell
      topicBoost: Object.create(null),   // { 'ec406:u1': number }
      branchScore: Object.create(null),  // { EC: number }
      keywordScore: Object.create(null)  // { diode: number }
    };
  }

  function saveIntel(intel) {
    if (intel.searches.length > MAX_SEARCH_LOG) intel.searches = intel.searches.slice(0, MAX_SEARCH_LOG);
    if (intel.events.length > MAX_EVENTS_LOG) intel.events = intel.events.slice(0, MAX_EVENTS_LOG);
    writeJson(INTEL_KEY, intel);
  }

  function getFeedback() {
    const base = readJson(FEEDBACK_KEY, null);
    if (base && Array.isArray(base.entries)) {
      base.gaps = safeDict(base.gaps);
      return base;
    }
    return {
      v: 1,
      entries: [],      // { q, sid, uk, title, rating: 1|-1, tag, implicit, ts }
      gaps: Object.create(null)          // { key: { type, q, label, count, lastTs, reason } }
    };
  }

  function saveFeedback(fb) {
    if (fb.entries.length > MAX_FEEDBACK_LOG) fb.entries = fb.entries.slice(0, MAX_FEEDBACK_LOG);
    writeJson(FEEDBACK_KEY, fb);
  }

  function addGap(type, q, label, reason) {
    const cleanQ = String(q || '').trim().toLowerCase();
    if (!cleanQ && !label) return;
    const key = type + ':' + (cleanQ || label.toLowerCase()).slice(0, 60);
    const fb = getFeedback();
    const cur = fb.gaps[key] || { type: type, q: q || label, label: label || q, count: 0, lastTs: 0, reason: reason || '' };
    cur.count += 1;
    cur.lastTs = Date.now();
    if (reason) cur.reason = reason;
    fb.gaps[key] = cur;
    saveFeedback(fb);
  }

  /* ---------------- Curated keywords for all 36 EDU_3D_ENGINE models ---------------- */
  const MODEL_ALIASES = {
    m3d_resistor: ['resistor', 'resistance', 'color code', 'colour code', 'carbon film', 'ohm', 'ohms law', 'axial'],
    m3d_rc_filter: ['rc low-pass', 'rc low pass', 'rc low-pass filter', 'rc high-pass', 'rc high pass', 'rc filter', 'low-pass filter', 'low pass filter', 'high-pass filter', 'high pass filter', 'rc transient', 'time constant', 'cutoff frequency'],
    m3d_lc_oscillator: ['colpitts', 'hartley', 'lc oscillator', 'tank circuit', 'rf oscillator', 'split capacitor', 'tapped inductor', 'clapp', 'armstrong'],
    m3d_rc_oscillator: ['rc phase-shift', 'rc phase shift', 'phase-shift oscillator', 'phase shift oscillator', 'rc oscillator', 'wien bridge', 'wien oscillator', 'barkhausen', 'audio sine'],
    m3d_opamp_amp: ['op-amp', 'opamp', 'inverting amplifier', 'non-inverting', 'schmitt trigger', 'negative feedback', 'feedback amplifier', 'feedback topologies', 'voltage follower', 'logarithmic amplifier', 'log amplifier', 'log amp', 'antilogarithmic amplifier', 'antilog amplifier', 'antilog amp', 'exponential amplifier', 'transdiode'],
    m3d_sigma_delta_adc: ['sigma-delta', 'sigma delta', 'delta-sigma', 'delta sigma', 'oversampling adc', 'noise shaping', 'decimation filter', 'pdm bitstream', 'sinc3'],
    m3d_rlc_series: ['series rlc', 'rlc circuit', 'rlc series', 'impedance triangle', 'rlc resonance', 'series resonance', 'parallel resonance'],
    m3d_voltage_reg: ['7805', 'ic 7805', '7812', 'lm317', 'voltage regulator', 'linear regulator', 'power supply', 'regulated dc', 'dropout voltage'],
    m3d_pcb_stackup: ['pcb stack-up', 'pcb stackup', 'pcb', 'fr-4', '4-layer', 'via construction', 'plated through', 'microstrip', 'stripline', 'gerber'],
    m3d_capacitor: ['capacitor', 'capacitance', 'dielectric', 'parallel plate', 'rc low-pass', 'rc filter', 'low-pass', 'low pass', 'esr', 'farad'],
    m3d_inductor: ['inductor', 'inductance', 'solenoid', 'coil', 'ferrite', 'choke', 'henry', 'flux', 'lenz', 'magnetic flux', 'electromagnet', 'self inductance', 'back emf', 'boost inductor'],
    m3d_transformer: ['transformer', 'step down', 'step up', 'turns ratio', 'mutual inductance', 'eddy current', 'hysteresis', 'laminated core', 'faraday', 'core flux', 'isolation transformer', 'autotransformer', 'center tap', 'flyback transformer'],
    m3d_toroid: ['toroid', 'toroidal', 'ring core', 'choke', 'stray flux'],
    m3d_relay: ['relay', 'spdt', 'electromagnetic relay', 'armature', 'flyback diode', 'contactor'],
    m3d_si_lattice: ['silicon', 'crystal lattice', 'intrinsic', 'extrinsic', 'doping', 'pentavalent', 'trivalent', 'semiconductor', 'covalent bond', 'n-type', 'p-type', 'hole drift', 'electron drift', 'donor', 'acceptor', 'boron', 'phosphorus', 'arsenic', 'drift velocity', 'recombination'],
    m3d_pn_junction: ['pn junction', 'diode', 'depletion', 'rectifier', 'half wave', 'full wave', 'bridge rectifier', 'zener', 'forward bias', 'reverse bias', 'barrier potential', 'clipper', 'clamper', 'schottky', 'varactor', 'tunnel diode', 'pin diode', 'photodiode', 'led', 'avalanche', 'breakdown', 'reverse breakdown', 'zener breakdown', 'zero bias', 'knee voltage', 'shockley'],
    m3d_bjt_npn: ['bjt', 'npn', 'pnp', 'bipolar junction', 'common emitter', 'ce amplifier', 'q-point', 'biasing', 'base current', 'collector current', 'thermal runaway', 'early effect', 'active region', 'reverse active', 'reverse-active', 'cutoff', 'cut-off', 'saturation region', 'switch mode'],
    m3d_jfet: ['jfet', 'pinch off', 'pinch-off', 'field effect transistor', 'drain characteristics', 'transconductance', 'n-channel', 'p-channel', 'ohmic region', 'idss', 'depletion wedge'],
    m3d_mosfet: ['mosfet', 'nmos', 'pmos', 'igbt', 'vmos', 'dmos', 'power mosfet', 'mos transistor', 'enhancement', 'depletion mosfet', 'insulated gate', 'gate oxide', 'threshold voltage', 'channel inversion', 'triode', 'triode region', 'linear region', 'pinch off', 'pinch-off', 'inversion layer', 'finfet', 'body effect', 'buck', 'boost', 'buck-boost', 'chopper'],
    m3d_heatsink: ['heatsink', 'heat sink', 'to-220', 'power transistor', 'thermal resistance', 'power dissipation', 'cooling fin'],
    m3d_kmap_cube: ['k-map', 'kmap', 'karnaugh', 'boolean', 'gray code', 'logic simplification', 'minterm', 'maxterm', 'hypercube', 'digital logic'],
    m3d_em_wave: ['em wave', 'electromagnetic wave', 'maxwell equations', 'maxwell equation', 'poynting', 'polarization', 'transverse wave', 'propagation', 'am modulator', 'am amplitude', 'envelope waveform', 'am detector', 'amplitude modulation', 'fm discriminator', 'superhet', 'superheterodyne', 'mixer', 'digital modulation', 'ask', 'fsk', 'bpsk', 'qpsk'],
    m3d_crt_tube: ['crt', 'cro', 'cathode ray', 'oscilloscope', 'electron gun', 'deflection plate', 'phosphor screen'],
    m3d_8085: ['8085', '8255', '8255a', 'ppi', 'microprocessor', 'opcode', 'accumulator', 'alu', 'address bus', 'data bus', 'flag register'],
    m3d_8051: ['8051', 'microcontroller', 'sfr', 'port 0', 'timer 0', 'uart', 'keil', 'embedded'],
    m3d_coax: ['coax', 'coaxial', 'transmission line', 'characteristic impedance', 'vswr', 'smith chart', 'reflection coefficient'],
    m3d_dipole: ['dipole', 'antenna', 'half wave dipole', 'radiation pattern', 'gain', 'directivity', 'friis', 'yagi', 'cellular', 'frequency reuse', 'hexagonal cluster'],
    m3d_waveguide: ['waveguide', 'te10', 'microwave', 'cutoff frequency', 'hollow guide', 's-parameter', 'cavity'],
    m3d_cmos_inv: ['cmos', 'cmos inverter', 'p-well', 'n-well', 'twin-tub', 'twin tub', 'latch-up', 'latchup', 'vlsi fabrication', 'cmos fabrication', 'stick diagram', 'static power', 'pmos pull-up', 'nmos pull-down', 'noise margin'],
    m3d_satellite: ['satellite', 'geo', 'meo', 'leo', 'orbit', 'transponder', 'uplink', 'downlink', 'footprint', 'link budget'],
    m3d_fiber: ['optical fiber', 'optical fibre', 'fiber optic', 'total internal reflection', 'numerical aperture', 'snell', 'single mode', 'multimode', 'dispersion', 'dwm', 'dwdm', 'tcp/ip', 'osi', 'encapsulation'],
    m3d_fpga: ['fpga', 'clb', 'lookup table', 'lut', 'verilog', 'hdl', 'cpld', 'asic', 'synthesis'],
    m3d_scr: ['scr', 'thyristor', 'diac', 'gto', 'lascr', 'scs', 'sus', 'sbs', 'silicon controlled rectifier', 'snubber', 'latching current', 'holding current', 'firing angle', 'controlled rectifier', 'forward blocking', 'reverse blocking', 'forward conduction', 'forward breakover', 'breakover', 'phase control', 'half controlled', 'full controlled', 'regenerative', 'latching'],
    m3d_laplace: ['laplace', 'pole zero', 'pole-zero', 'transfer function', 's-plane', 'bibo stability', 'heaviside', 'control loop', 'control system', 'pid', 'bode', 'nyquist', 'convolution', 'lti system'],
    m3d_arduino: ['arduino', 'uno', 'atmega328', 'iot', 'esp32', 'gpio', 'arduino pwm', 'arduino adc'],
    m3d_neural: ['neural network', 'mlp', 'perceptron', 'deep learning', 'backpropagation', 'activation function', 'softmax', 'self-attention', 'transformer architecture', 'ai model'],
    m3d_vectors: ['vector', 'cross product', 'right hand rule', 'dot product', 'curl', 'gradient', 'divergence', 'conic', 'ellipse', 'parabola', 'hyperbola', 'eccentricity'],
    m3d_shm: ['shm', 'simple harmonic', 'spring mass', 'oscillation', 'pendulum', 'angular frequency', 'damping', 'resonance mechanical', 'trigonometric', 'unit circle', 'derivative', 'definite integral', 'calculus'],
    m3d_radar_dish: ['radar', 'radar block', 'radar dish', 'parabolic dish', 'radar antenna', 'mti radar', 'cw radar', 'doppler radar', 'pulsed radar', 'ppi display', 'duplexer', 'azimuth scan', 'radar range'],
    m3d_motor: ['induction motor', 'dc motor', 'ac motor', 'squirrel cage', 'slip', 'stator', 'armature', 'rotating magnetic field', '3-phase motor', 'blc', 'bldc', 'stepper motor'],
    m3d_solar_cell: ['solar cell', 'photovoltaic', 'pv panel', 'mppt', 'photodiode', 'open circuit voltage', 'irradiance', 'am1.5'],
    m3d_ic_dip8: ['ic 555', '555 timer', '555 astable', 'ic 741', '741 op-amp', 'dip-8', 'dip8', 'astable multivibrator', 'monostable', 'leadframe', 'bond wire'],
    m3d_bridge_rect: ['bridge rectifier', 'full wave bridge', 'full-wave bridge', 'filter capacitor', 'ripple factor', 'piv', 'rectifier filter', 'd1 d2 d3 d4'],
    m3d_logic_gate: ['d flip flop', 'd-flip-flop', 'd flip-flop', 'sequential memory', 'setup time', 'hold time', 'edge triggered', 'nand universal']
  };

  /* ---------------- Stop words & tokenizer ---------------- */
  const STOP_WORDS = new Set([
    'a', 'an', 'the', 'is', 'are', 'was', 'were', 'be', 'been', 'of', 'to', 'in', 'on', 'at', 'by',
    'for', 'with', 'about', 'from', 'and', 'or', 'as', 'into', 'that', 'this', 'what', 'how', 'why',
    'when', 'where', 'which', 'who', 'explain', 'detail', 'details', 'detailed', 'step', 'steps',
    'give', 'me', 'show', 'tell', 'please', 'full', 'complete', 'circuit', 'diagram', 'simulation',
    'sim', '3d', 'model', 'using', 'working', 'principle', 'note', 'notes', 'textbook', 'topic',
    'related', 'all', 'find', 'search', 'its', 'their', 'if', 'available'
  ]);

  function normHay(raw) {
    return String(raw || '').toLowerCase().replace(/\ba\*/g, 'a-star').replace(/\b([a-z])\.([a-z])\./g, '$1$2');
  }

  function makeTokenRegex(t) {
    if (t.indexOf('-') !== -1) {
      const parts = t.split('-').filter(Boolean).map(function (p) {
        return p.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      });
      if (parts.length > 1) return new RegExp('\\b' + parts.join('[-\\s]?') + '\\b');
    }
    return new RegExp('\\b' + t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\b');
  }

  function tokenize(raw) {
    const clean = String(raw || '').toLowerCase().replace(/\ba\*/g, 'a-star').replace(/\b([a-z])\.([a-z])\./g, '$1$2').replace(/[^a-z0-9.+\-\s]/g, ' ').trim();
    const parts = clean.split(/\s+/).filter(Boolean);
    const meaningful = parts.filter(function (w) { return w.length >= 2 && !STOP_WORDS.has(w); });
    const tokens = meaningful.length ? meaningful : parts.filter(function (w) { return w.length >= 2; });
    return {
      raw: clean,
      all: parts,
      tokens: tokens,
      phrase: tokens.join(' '),
      tokenRes: tokens.map(makeTokenRegex)
    };
  }

  function courseMetaMap() {
    const map = {};
    const branches = ['EC', 'CS', 'EE', 'ME', 'CE', 'AI', 'CH', 'AME', 'BM', 'MIN', 'MET'];
    if (typeof W.t4GetBranchCourses === 'function') {
      branches.forEach(function (br) {
        try {
          (W.t4GetBranchCourses(br, 0) || []).forEach(function (c) {
            if (c && c.id && !map[c.id]) {
              map[c.id] = { id: c.id, code: c.code || c.id.toUpperCase(), name: c.name || c.id, branch: br, sem: c.sem || 0 };
            }
          });
        } catch (_) {}
      });
    }
    if (typeof W.__v13Subjs === 'function') {
      try {
        (W.__v13Subjs() || []).forEach(function (c) {
          if (c && c.id && !map[c.id]) {
            map[c.id] = { id: c.id, code: c.code || c.id.toUpperCase(), name: c.name || c.id, branch: 'EC', sem: c.sem || 0 };
          }
        });
      } catch (_) {}
    }
    return map;
  }

  /* ---------------- Curated flagship topics (instant, zero lazy-load miss) ---------------- */
  const CURATED_TOPICS = [
    {
      sid: 'ts_rc_lpf',
      code: 'CIRCUITS',
      courseName: 'Analog Circuits & Filters',
      branch: 'EC',
      sem: 0,
      uk: 'u1',
      unitIdx: 0,
      unitTitle: 'Passive First-Order Filters',
      sec: {
        title: 'RC Low-Pass Filter',
        body: 'An **RC Low-Pass Filter** passes low-frequency signals cleanly while attenuating frequencies above its cutoff frequency (`f_c`). It consists of a series resistor **R** followed by a shunt capacitor **C** to ground, with the output taken across the capacitor.\n\nAt low frequencies (`f ≪ f_c`), capacitive reactance `X_C = 1 / (2πfC)` is very large compared to `R`, so almost the entire input voltage appears at the output. At high frequencies (`f ≫ f_c`), `X_C` drops toward zero, shunting high-frequency energy to ground at a **−20 dB/decade** roll-off rate.',
        steps: [
          'Model the circuit as a voltage divider using impedances: `Z_R = R` and `Z_C = 1 / (jωC)`.',
          'Write the complex transfer function: `H(jω) = V_out / V_in = Z_C / (Z_R + Z_C) = 1 / (1 + jωRC)`.',
          'Find the magnitude response: `|H(jω)| = 1 / √(1 + (f / f_c)²)` where `f_c = 1 / (2πRC)`.',
          'At cutoff `f = f_c`, `|H| = 1 / √2 ≈ 0.707` (−3 dB half-power point) and phase shift `φ = −tan⁻¹(f / f_c) = −45°`.',
          'In the time domain, time constant `τ = RC` governs step response: `V_out(t) = V_in (1 − e^(−t/τ))`.'
        ],
        formula: 'f_c = 1 / (2πRC)   |   τ = RC   |   |H(f)| = 1 / √(1 + (f/f_c)²)   |   φ = −tan⁻¹(f/f_c)',
        symbols: [
          ['R', 'Series resistance', 'Ω'],
          ['C', 'Shunt capacitance', 'F'],
          ['f_c', '−3 dB cutoff (corner) frequency', 'Hz'],
          ['τ', 'RC time constant (`τ = RC`)', 's'],
          ['φ', 'Phase shift between output and input', 'deg']
        ],
        example: 'Let `R = 1 kΩ` and `C = 1 µF`.\n\n1. Time constant: `τ = 1000 × 10⁻⁶ = 1 ms`.\n2. Cutoff frequency: `f_c = 1 / (2π × 1000 × 10⁻⁶) ≈ 159.15 Hz`.\n3. At `f = 159.15 Hz`: `|H| = 0.707` (−3 dB), phase lag = `−45°`.\n4. At `f = 1591.5 Hz` (one decade above `f_c`): `|H| ≈ 0.0995` (≈ −20 dB attenuation).',
        tip: 'For steeper roll-off (−40 dB/decade), cascade two buffered RC stages or use an active Sallen-Key second-order filter. Use the interactive **RC Filter Calculator & Bode Lab** right below to test values live.',
        svgRaw: '<svg viewBox="0 0 560 220" width="100%" role="img" aria-label="RC Low-Pass Filter schematic and magnitude roll-off" style="max-width:560px;height:auto;display:block;margin:8px auto">' +
          '<rect x="4" y="4" width="552" height="212" rx="12" fill="#0f172a" stroke="#334155" stroke-width="1.5"/>' +
          '<text x="155" y="28" text-anchor="middle" fill="#38bdf8" font-size="13" font-weight="800" font-family="system-ui,sans-serif">First-Order RC Low-Pass Filter</text>' +
          '<circle cx="48" cy="88" r="5" fill="#0f172a" stroke="#38bdf8" stroke-width="2"/>' +
          '<text x="48" y="74" text-anchor="middle" fill="#38bdf8" font-size="12" font-weight="700" font-family="system-ui,sans-serif">V_in</text>' +
          '<line x1="53" y1="88" x2="96" y2="88" stroke="#94a3b8" stroke-width="2.2"/>' +
          '<polyline points="96,88 103,76 115,100 127,76 139,100 151,76 163,100 170,88" fill="none" stroke="#fbbf24" stroke-width="2.5" stroke-linejoin="round"/>' +
          '<text x="133" y="64" text-anchor="middle" fill="#fbbf24" font-size="12" font-weight="700" font-family="system-ui,sans-serif">R</text>' +
          '<line x1="170" y1="88" x2="262" y2="88" stroke="#34d399" stroke-width="2.2"/>' +
          '<circle cx="212" cy="88" r="3.8" fill="#fbbf24"/>' +
          '<circle cx="266" cy="88" r="5" fill="#0f172a" stroke="#34d399" stroke-width="2"/>' +
          '<text x="266" y="74" text-anchor="middle" fill="#34d399" font-size="12" font-weight="700" font-family="system-ui,sans-serif">V_out</text>' +
          '<line x1="212" y1="88" x2="212" y2="122" stroke="#94a3b8" stroke-width="2.2"/>' +
          '<line x1="192" y1="122" x2="232" y2="122" stroke="#38bdf8" stroke-width="3"/>' +
          '<line x1="192" y1="134" x2="232" y2="134" stroke="#38bdf8" stroke-width="3"/>' +
          '<text x="242" y="133" fill="#38bdf8" font-size="12" font-weight="700" font-family="system-ui,sans-serif">C</text>' +
          '<line x1="212" y1="134" x2="212" y2="174" stroke="#94a3b8" stroke-width="2.2"/>' +
          '<line x1="48" y1="174" x2="266" y2="174" stroke="#64748b" stroke-width="2"/>' +
          '<line x1="198" y1="174" x2="226" y2="174" stroke="#cbd5e1" stroke-width="2.4"/>' +
          '<line x1="203" y1="181" x2="221" y2="181" stroke="#cbd5e1" stroke-width="2"/>' +
          '<line x1="208" y1="188" x2="216" y2="188" stroke="#cbd5e1" stroke-width="1.8"/>' +
          '<text x="155" y="204" text-anchor="middle" fill="#cbd5e1" font-size="11" font-family="system-ui,sans-serif">f_c = 1 / (2πRC)  ·  −3 dB at f_c</text>' +
          '<line x1="330" y1="54" x2="330" y2="174" stroke="#94a3b8" stroke-width="1.6"/>' +
          '<line x1="330" y1="174" x2="530" y2="174" stroke="#94a3b8" stroke-width="1.6"/>' +
          '<text x="430" y="28" text-anchor="middle" fill="#38bdf8" font-size="13" font-weight="800" font-family="system-ui,sans-serif">Magnitude Response (|H| dB)</text>' +
          '<path d="M332,74 L410,74 C432,74 440,86 446,94 L524,162" fill="none" stroke="#34d399" stroke-width="2.6"/>' +
          '<line x1="432" y1="74" x2="432" y2="174" stroke="#f472b6" stroke-width="1.4" stroke-dasharray="4 3"/>' +
          '<circle cx="432" cy="84" r="3.8" fill="#f472b6"/>' +
          '<text x="336" y="68" fill="#cbd5e1" font-size="10.5" font-family="system-ui,sans-serif">0 dB</text>' +
          '<text x="438" y="83" fill="#f472b6" font-size="10.5" font-weight="700" font-family="system-ui,sans-serif">−3 dB</text>' +
          '<text x="432" y="190" text-anchor="middle" fill="#f472b6" font-size="11" font-weight="700" font-family="system-ui,sans-serif">f_c</text>' +
          '<text x="492" y="128" fill="#34d399" font-size="10.5" font-weight="700" font-family="system-ui,sans-serif">−20 dB/dec</text>' +
          '<text x="518" y="190" text-anchor="end" fill="#cbd5e1" font-size="10.5" font-family="system-ui,sans-serif">freq (log)</text>' +
          '</svg>'
      },
      ch: {
        title: 'Passive First-Order Filters',
        qa: [
          { m: 2, q: 'Why is the cutoff frequency defined as the −3 dB point?', a: 'At `f = f_c`, output voltage drops to `1/√2 ≈ 0.707` of input voltage, so output power `(V²/R)` drops to exactly half (`10 log₁₀(0.5) ≈ −3.01 dB`).' },
          { m: 3, q: 'What is the phase shift of an RC low-pass filter at f = f_c?', a: '`φ(f_c) = −tan⁻¹(1) = −45°`. At very low frequencies phase approaches `0°`, and well above cutoff it approaches `−90°`.' },
          { m: 5, q: 'Where are RC low-pass filters commonly used?', a: 'Anti-aliasing before ADCs, audio treble roll-off, power-supply ripple smoothing, switch debouncing, PWM-to-DC DAC conversion, and PLL loop filters.' }
        ]
      }
    },
    {
      sid: 'ts_rc_hpf',
      code: 'CIRCUITS',
      courseName: 'Analog Circuits & Filters',
      branch: 'EC',
      sem: 0,
      uk: 'u2',
      unitIdx: 1,
      unitTitle: 'Passive First-Order Filters',
      sec: {
        title: 'RC High-Pass Filter',
        body: 'An **RC High-Pass Filter** blocks DC and low-frequency signals while passing frequencies above its cutoff frequency (`f_c`). Swapping the capacitor and resistor relative to the low-pass filter places **C** in series with the input and **R** to ground.\n\nAt DC (`f = 0`), `X_C → ∞`, so zero voltage reaches the output (DC blocking / AC coupling). Above `f_c`, `X_C` is small and `V_out ≈ V_in`.',
        steps: [
          'Place series capacitor `C` between `V_in` and `V_out`, and shunt resistor `R` from `V_out` to ground.',
          'Apply the impedance divider: `H(jω) = R / (R + 1/(jωC)) = jωRC / (1 + jωRC)`.',
          'Magnitude response: `|H(f)| = (f/f_c) / √(1 + (f/f_c)²)` with `f_c = 1 / (2πRC)`.',
          'Phase response: `φ(f) = +tan⁻¹(f_c / f)` (+45° lead at `f = f_c`).'
        ],
        formula: 'f_c = 1 / (2πRC)   |   |H(f)| = (f/f_c) / √(1 + (f/f_c)²)   |   φ = +tan⁻¹(f_c/f)',
        example: 'For AC coupling with `R = 10 kΩ` and `C = 1 µF`: `f_c = 1 / (2π × 10⁴ × 10⁻⁶) ≈ 15.9 Hz`, passing the full audio band (20 Hz – 20 kHz) while blocking DC bias.',
        svgRaw: '<svg viewBox="0 0 420 185" width="100%" role="img" aria-label="RC High-Pass Filter schematic" style="max-width:420px;height:auto;display:block;margin:8px auto">' +
          '<rect x="4" y="4" width="412" height="177" rx="12" fill="#0f172a" stroke="#334155" stroke-width="1.5"/>' +
          '<text x="210" y="28" text-anchor="middle" fill="#38bdf8" font-size="13" font-weight="800" font-family="system-ui,sans-serif">First-Order RC High-Pass Filter</text>' +
          '<circle cx="62" cy="76" r="5" fill="#0f172a" stroke="#38bdf8" stroke-width="2"/>' +
          '<text x="62" y="61" text-anchor="middle" fill="#38bdf8" font-size="12" font-weight="700" font-family="system-ui,sans-serif">V_in</text>' +
          '<line x1="67" y1="76" x2="152" y2="76" stroke="#94a3b8" stroke-width="2.2"/>' +
          '<line x1="152" y1="56" x2="152" y2="96" stroke="#38bdf8" stroke-width="3"/>' +
          '<line x1="164" y1="56" x2="164" y2="96" stroke="#38bdf8" stroke-width="3"/>' +
          '<text x="158" y="46" text-anchor="middle" fill="#38bdf8" font-size="12" font-weight="700" font-family="system-ui,sans-serif">C</text>' +
          '<line x1="164" y1="76" x2="346" y2="76" stroke="#34d399" stroke-width="2.2"/>' +
          '<circle cx="262" cy="76" r="3.8" fill="#fbbf24"/>' +
          '<circle cx="350" cy="76" r="5" fill="#0f172a" stroke="#34d399" stroke-width="2"/>' +
          '<text x="350" y="61" text-anchor="middle" fill="#34d399" font-size="12" font-weight="700" font-family="system-ui,sans-serif">V_out</text>' +
          '<line x1="262" y1="76" x2="262" y2="92" stroke="#94a3b8" stroke-width="2.2"/>' +
          '<polyline points="262,92 250,98 274,108 250,118 274,128 250,138 262,144" fill="none" stroke="#fbbf24" stroke-width="2.5" stroke-linejoin="round"/>' +
          '<text x="284" y="122" fill="#fbbf24" font-size="12" font-weight="700" font-family="system-ui,sans-serif">R</text>' +
          '<line x1="262" y1="144" x2="262" y2="156" stroke="#94a3b8" stroke-width="2.2"/>' +
          '<line x1="62" y1="156" x2="350" y2="156" stroke="#64748b" stroke-width="2"/>' +
          '<text x="210" y="172" text-anchor="middle" fill="#cbd5e1" font-size="11" font-family="system-ui,sans-serif">Blocks DC  ·  +20 dB/dec below f_c = 1 / (2πRC)</text>' +
          '</svg>'
      },
      ch: {
        title: 'Passive First-Order Filters',
        qa: [
          { m: 2, q: 'How does an RC high-pass filter block DC?', a: 'At `f = 0 Hz`, capacitor reactance `X_C = 1/(2πfC)` becomes infinite (open circuit), preventing DC current from reaching `R` and `V_out`.' }
        ]
      }
    },
    {
      sid: 'ts_opamp_inv',
      code: 'ANALOG',
      courseName: 'Operational Amplifiers',
      branch: 'EC',
      sem: 0,
      uk: 'u1',
      unitIdx: 0,
      unitTitle: 'Op-Amp Amplifier Configurations',
      sec: {
        title: 'Op-Amp Inverting Amplifier',
        body: 'An **Op-Amp Inverting Amplifier** produces an output voltage scaled by `−R_f / R_in` and inverted by **180°** relative to the input. Because the non-inverting terminal (`+`) is grounded and negative feedback drives the differential voltage toward zero, the inverting node (`−`) sits at a **virtual ground** (`0 V`).',
        steps: [
          'Assume an ideal op-amp: infinite open-loop gain (`A_OL → ∞`), infinite input impedance (`I_− ≈ 0`), and negative feedback.',
          'Since `V_+ = 0 V`, the virtual-short condition gives `V_− ≈ 0 V` (virtual ground).',
          'Apply KCL at the inverting node: `(V_in − 0) / R_in + (V_out − 0) / R_f = 0`.',
          'Solve for output: `V_out = −(R_f / R_in) · V_in`, so closed-loop gain is `A_v = −R_f / R_in`.'
        ],
        formula: 'A_v = V_out / V_in = −R_f / R_in   |   Z_in ≈ R_in',
        example: 'With `R_in = 10 kΩ`, `R_f = 100 kΩ`, and `V_in = +0.5 V`: `A_v = −100 / 10 = −10`, giving `V_out = −5.0 V`.',
        tip: 'Input impedance equals `R_in` (not infinite), so pick `R_in` large enough to avoid loading the source without creating excessive thermal noise.',
        svgRaw: '<svg viewBox="0 0 480 205" width="100%" role="img" aria-label="Inverting Op-Amp schematic" style="max-width:480px;height:auto;display:block;margin:8px auto">' +
          '<rect x="4" y="4" width="472" height="197" rx="12" fill="#0f172a" stroke="#334155" stroke-width="1.5"/>' +
          '<text x="240" y="26" text-anchor="middle" fill="#f1f5f9" font-size="13" font-weight="700" font-family="system-ui,sans-serif">Inverting Op-Amp Amplifier</text>' +
          '<circle cx="48" cy="108" r="5" fill="#0f172a" stroke="#60a5fa" stroke-width="2"/>' +
          '<text x="48" y="94" text-anchor="middle" fill="#60a5fa" font-size="12" font-weight="700" font-family="system-ui,sans-serif">V_in</text>' +
          '<line x1="53" y1="108" x2="92" y2="108" stroke="#e2e8f0" stroke-width="2.2"/>' +
          '<polyline points="92,108 98,97 108,119 118,97 128,119 138,97 146,108" fill="none" stroke="#fbbf24" stroke-width="2.2"/>' +
          '<text x="119" y="90" text-anchor="middle" fill="#fde68a" font-size="11.5" font-weight="700" font-family="system-ui,sans-serif">R_in</text>' +
          '<line x1="146" y1="108" x2="210" y2="108" stroke="#e2e8f0" stroke-width="2.2"/>' +
          '<circle cx="176" cy="108" r="3.5" fill="#f87171"/>' +
          '<line x1="176" y1="108" x2="176" y2="54" stroke="#e2e8f0" stroke-width="2"/>' +
          '<line x1="176" y1="54" x2="226" y2="54" stroke="#e2e8f0" stroke-width="2"/>' +
          '<polyline points="226,54 232,43 242,65 252,43 262,65 272,43 280,54" fill="none" stroke="#34d399" stroke-width="2.2"/>' +
          '<text x="253" y="40" text-anchor="middle" fill="#a7f3d0" font-size="11.5" font-weight="700" font-family="system-ui,sans-serif">R_f</text>' +
          '<line x1="280" y1="54" x2="368" y2="54" stroke="#e2e8f0" stroke-width="2"/>' +
          '<line x1="368" y1="54" x2="368" y2="122" stroke="#e2e8f0" stroke-width="2"/>' +
          '<polygon points="210,82 210,162 328,122" fill="#1e293b" stroke="#e2e8f0" stroke-width="2.4"/>' +
          '<text x="224" y="113" fill="#f87171" font-size="14" font-weight="800" font-family="system-ui,sans-serif">−</text>' +
          '<text x="224" y="143" fill="#34d399" font-size="14" font-weight="800" font-family="system-ui,sans-serif">+</text>' +
          '<line x1="210" y1="138" x2="176" y2="138" stroke="#e2e8f0" stroke-width="2"/>' +
          '<line x1="176" y1="138" x2="176" y2="168" stroke="#e2e8f0" stroke-width="2"/>' +
          '<line x1="162" y1="168" x2="190" y2="168" stroke="#e2e8f0" stroke-width="2.2"/>' +
          '<line x1="167" y1="174" x2="185" y2="174" stroke="#e2e8f0" stroke-width="1.8"/>' +
          '<line x1="328" y1="122" x2="412" y2="122" stroke="#e2e8f0" stroke-width="2.2"/>' +
          '<circle cx="368" cy="122" r="3.5" fill="#e2e8f0"/>' +
          '<circle cx="416" cy="122" r="5" fill="#0f172a" stroke="#34d399" stroke-width="2"/>' +
          '<text x="416" y="108" text-anchor="middle" fill="#34d399" font-size="12" font-weight="700" font-family="system-ui,sans-serif">V_out</text>' +
          '<text x="260" y="188" text-anchor="middle" fill="#94a3b8" font-size="11" font-family="system-ui,sans-serif">V_out = −(R_f / R_in) · V_in  ·  Virtual ground at (−)</text>' +
          '</svg>'
      },
      ch: {
        title: 'Op-Amp Amplifier Configurations',
        qa: [
          { m: 2, q: 'Why is the inverting input called a virtual ground?', a: 'Negative feedback keeps `V_− ≈ V_+`. Since `V_+` is tied to ground (`0 V`), the inverting node sits at nearly `0 V` without being physically shorted to ground.' },
          { m: 3, q: 'How do you invert a signal without changing amplitude?', a: 'Set `R_f = R_in` (unity-gain inverter), yielding `A_v = −1`.' }
        ]
      }
    },
    {
      sid: 'ts_bjt_ce',
      code: 'ANALOG',
      courseName: 'Transistor Amplifiers',
      branch: 'EC',
      sem: 0,
      uk: 'u1',
      unitIdx: 0,
      unitTitle: 'BJT Common-Emitter Amplifier',
      sec: {
        title: 'BJT CE Amplifier (Common-Emitter)',
        body: 'The **BJT Common-Emitter (CE) Amplifier** is the workhorse transistor voltage amplifier. It provides **high voltage gain**, **high current gain**, **highest power gain** among CB/CE/CC configurations, and a **180° phase inversion** between input and output.\n\nA voltage-divider network (`R_1, R_2`) with emitter degeneration (`R_E`) sets a stable Q-point in the active region, while bypass capacitor `C_E` restores maximum AC gain.',
        steps: [
          'Bias the NPN transistor into the active region (`V_BE ≈ 0.7 V`, `V_CE > 0.3 V`) using `R_1, R_2, R_C, R_E`.',
          'Couple the AC input through `C_in` to the base; output is taken at the collector via `C_out`.',
          'Small-signal voltage gain (with bypassed `R_E`): `A_v ≈ −g_m (R_C ∥ R_L) = −β (R_C ∥ R_L) / r_π`.',
          'Phase inversion happens because a rising base voltage increases `I_C`, increasing the drop across `R_C` and pulling `V_C = V_CC − I_C R_C` lower.'
        ],
        formula: 'A_v ≈ −g_m (R_C ∥ R_L)   |   g_m = I_C / V_T   |   Z_in ≈ R_1 ∥ R_2 ∥ r_π',
        example: 'At `I_C = 1 mA` (`V_T ≈ 26 mV`), `g_m ≈ 38.5 mS`. With `R_C ∥ R_L = 2.2 kΩ`, `A_v ≈ −38.5×10⁻³ × 2200 ≈ −84.7` (180° inverted).',
        svgRaw: '<svg viewBox="0 0 500 245" width="100%" role="img" aria-label="BJT Common-Emitter voltage-divider amplifier schematic" style="max-width:500px;height:auto;display:block;margin:8px auto">' +
          '<rect x="4" y="4" width="492" height="237" rx="12" fill="#0f172a" stroke="#334155" stroke-width="1.5"/>' +
          '<text x="250" y="25" text-anchor="middle" fill="#f1f5f9" font-size="13" font-weight="700" font-family="system-ui,sans-serif">BJT Common-Emitter (CE) Amplifier · Voltage-Divider Bias</text>' +
          '<line x1="150" y1="44" x2="365" y2="44" stroke="#f87171" stroke-width="2.4"/>' +
          '<text x="372" y="48" fill="#f87171" font-size="12" font-weight="700" font-family="system-ui,sans-serif">+V_CC</text>' +
          '<line x1="175" y1="44" x2="175" y2="62" stroke="#e2e8f0" stroke-width="2"/>' +
          '<polyline points="175,62 165,67 185,75 165,83 185,91 165,99 175,104" fill="none" stroke="#fbbf24" stroke-width="2"/>' +
          '<text x="150" y="86" text-anchor="end" fill="#fde68a" font-size="11.5" font-weight="700" font-family="system-ui,sans-serif">R₁</text>' +
          '<line x1="175" y1="104" x2="175" y2="142" stroke="#e2e8f0" stroke-width="2"/>' +
          '<polyline points="175,142 165,147 185,155 165,163 185,171 165,179 175,184" fill="none" stroke="#fbbf24" stroke-width="2"/>' +
          '<text x="150" y="166" text-anchor="end" fill="#fde68a" font-size="11.5" font-weight="700" font-family="system-ui,sans-serif">R₂</text>' +
          '<line x1="175" y1="184" x2="175" y2="210" stroke="#e2e8f0" stroke-width="2"/>' +
          '<circle cx="48" cy="126" r="5" fill="#0f172a" stroke="#60a5fa" stroke-width="2"/>' +
          '<text x="48" y="112" text-anchor="middle" fill="#60a5fa" font-size="11.5" font-weight="700" font-family="system-ui,sans-serif">V_in</text>' +
          '<line x1="53" y1="126" x2="96" y2="126" stroke="#e2e8f0" stroke-width="2"/>' +
          '<line x1="96" y1="112" x2="96" y2="140" stroke="#38bdf8" stroke-width="2.6"/>' +
          '<line x1="105" y1="112" x2="105" y2="140" stroke="#38bdf8" stroke-width="2.6"/>' +
          '<text x="101" y="104" text-anchor="middle" fill="#7dd3fc" font-size="10.5" font-weight="700" font-family="system-ui,sans-serif">C_in</text>' +
          '<line x1="105" y1="126" x2="256" y2="126" stroke="#e2e8f0" stroke-width="2"/>' +
          '<circle cx="175" cy="126" r="3.5" fill="#e2e8f0"/>' +
          '<circle cx="278" cy="126" r="24" fill="#1e293b" stroke="#e2e8f0" stroke-width="2"/>' +
          '<line x1="266" y1="110" x2="266" y2="142" stroke="#e2e8f0" stroke-width="3"/>' +
          '<line x1="256" y1="126" x2="266" y2="126" stroke="#e2e8f0" stroke-width="2"/>' +
          '<line x1="266" y1="118" x2="294" y2="96" stroke="#e2e8f0" stroke-width="2"/>' +
          '<line x1="266" y1="134" x2="294" y2="156" stroke="#e2e8f0" stroke-width="2"/>' +
          '<polygon points="294,156 283,153 288,145" fill="#e2e8f0"/>' +
          '<text x="278" y="170" text-anchor="middle" fill="#cbd5e1" font-size="10" font-weight="700" font-family="system-ui,sans-serif">NPN</text>' +
          '<line x1="294" y1="44" x2="294" y2="56" stroke="#e2e8f0" stroke-width="2"/>' +
          '<polyline points="294,56 284,60 304,67 284,74 304,81 294,85" fill="none" stroke="#fbbf24" stroke-width="2"/>' +
          '<text x="314" y="74" fill="#fde68a" font-size="11.5" font-weight="700" font-family="system-ui,sans-serif">R_C</text>' +
          '<line x1="294" y1="85" x2="294" y2="96" stroke="#e2e8f0" stroke-width="2"/>' +
          '<circle cx="294" cy="91" r="3.5" fill="#e2e8f0"/>' +
          '<line x1="294" y1="91" x2="386" y2="91" stroke="#e2e8f0" stroke-width="2"/>' +
          '<line x1="386" y1="77" x2="386" y2="105" stroke="#38bdf8" stroke-width="2.6"/>' +
          '<line x1="395" y1="77" x2="395" y2="105" stroke="#38bdf8" stroke-width="2.6"/>' +
          '<text x="391" y="69" text-anchor="middle" fill="#7dd3fc" font-size="10.5" font-weight="700" font-family="system-ui,sans-serif">C_out</text>' +
          '<line x1="395" y1="91" x2="438" y2="91" stroke="#e2e8f0" stroke-width="2"/>' +
          '<circle cx="443" cy="91" r="5" fill="#0f172a" stroke="#34d399" stroke-width="2"/>' +
          '<text x="443" y="77" text-anchor="middle" fill="#34d399" font-size="11.5" font-weight="700" font-family="system-ui,sans-serif">V_out</text>' +
          '<line x1="294" y1="156" x2="294" y2="164" stroke="#e2e8f0" stroke-width="2"/>' +
          '<polyline points="294,164 284,169 304,177 284,185 304,193 294,198" fill="none" stroke="#fbbf24" stroke-width="2"/>' +
          '<text x="275" y="185" text-anchor="end" fill="#fde68a" font-size="11" font-weight="700" font-family="system-ui,sans-serif">R_E</text>' +
          '<line x1="294" y1="198" x2="294" y2="210" stroke="#e2e8f0" stroke-width="2"/>' +
          '<line x1="294" y1="164" x2="352" y2="164" stroke="#e2e8f0" stroke-width="1.8"/>' +
          '<line x1="352" y1="164" x2="352" y2="180" stroke="#e2e8f0" stroke-width="1.8"/>' +
          '<line x1="340" y1="180" x2="364" y2="180" stroke="#38bdf8" stroke-width="2.4"/>' +
          '<line x1="340" y1="188" x2="364" y2="188" stroke="#38bdf8" stroke-width="2.4"/>' +
          '<text x="372" y="188" fill="#7dd3fc" font-size="10.5" font-weight="700" font-family="system-ui,sans-serif">C_E</text>' +
          '<line x1="352" y1="188" x2="352" y2="210" stroke="#e2e8f0" stroke-width="1.8"/>' +
          '<line x1="150" y1="210" x2="375" y2="210" stroke="#94a3b8" stroke-width="2.2"/>' +
          '<text x="250" y="230" text-anchor="middle" fill="#94a3b8" font-size="11" font-family="system-ui,sans-serif">A_v ≈ −g_m (R_C ∥ R_L)  ·  180° phase inversion</text>' +
          '</svg>'
      },
      ch: {
        title: 'BJT Common-Emitter Amplifier',
        qa: [
          { m: 2, q: 'Why does a CE amplifier invert the output by 180°?', a: 'When `V_in` rises, base and collector current rise, increasing the voltage drop `I_C R_C` and lowering collector output voltage `V_C = V_CC − I_C R_C`.' }
        ]
      }
    },
    {
      sid: 'ts_sigma_delta_adc',
      code: 'EC-305',
      courseName: 'Data Converters & Mixed-Signal ICs',
      branch: 'EC',
      sem: 0,
      uk: 'u4',
      unitIdx: 3,
      unitTitle: 'Oversampling & Sigma-Delta ADCs',
      sec: {
        title: 'Sigma-Delta (ΔΣ) Analog-to-Digital Converter',
        why: 'Instead of building ultra-precise laser-trimmed resistor ladders (expensive and drift-prone), a Sigma-Delta (ΔΣ) ADC uses a **single 1-bit comparator** clocked hundreds of times faster than Nyquist (`f_s ≫ 2f_B`). Negative feedback shapes quantization noise up to ultrasonic/high frequencies, where a digital low-pass filter slices it away — delivering true **16–24-bit precision** for audio codecs, weigh scales, thermocouples, and ECG front-ends.',
        body: 'A **Sigma-Delta (ΔΣ) ADC** (also called **Delta-Sigma ADC**) converts a slow, band-limited analog signal `x(t)` (`0` to `f_B`) into a high-resolution `N`-bit PCM word using two stages: an **analog ΔΣ modulator** and a **digital decimation filter**.\n\n**Exact signal & feedback loop flow:**\n1. **Σ (Delta / Subtractor):** Computes the instantaneous error `e(t) = x(t) − y_fb(t)` between the analog input and the 1-bit DAC feedback level (`±V_ref`).\n2. **Integrator `1/(1 − z⁻¹)`:** Accumulates low-frequency error (very high DC/in-band gain). This places the **integrator before the quantizer** — the key difference from ordinary Delta Modulation.\n3. **1-Bit Quantizer (Comparator + D-FF):** Samples at a very high oversampling clock `f_s = OSR · 2f_B` and outputs a **Pulse-Density Modulated (PDM)** stream of `1`s and `0`s. More `1`s appear near `+V_ref`; more `0`s near `−V_ref`.\n4. **1-Bit DAC Negative Feedback:** Maps `1 → +V_ref` and `0 → −V_ref`. Because it has only two endpoints, it is **inherently linear** (zero resistor-mismatch distortion!).\n5. **Digital Decimation LPF (`Sinc³`):** Low-pass filters out the quantization noise pushed above `f_B` and downsamples (`↓ OSR`) to `N`-bit PCM output words at the Nyquist rate `2f_B`.',
        steps: [
          'Choose the **Oversampling Ratio** `OSR = f_s / (2 · f_B)` (typically `64` to `256` or higher for 24-bit precision).',
          'Subtract the 1-bit DAC feedback (`±V_ref`) from `x(t)` to form `e(t) = x(t) − y_fb(t)`.',
          'Integrate `e(t)` via an op-amp or switched-capacitor integrator: `H(z) = 1 / (1 − z⁻¹)`.',
          'Latch the integrator sign once per clock (`f_s`) with a 1-bit comparator + D-FF to create the **PDM** bitstream.',
          'Derive the z-domain output: `Y(z) = X(z)·z⁻¹ + E(z)·(1 − z⁻¹)` — signal passes cleanly (`|STF| = 1`), while quantization error `E(z)` is high-pass filtered (`NTF = 1 − z⁻¹`) above `f_B`.',
          'Pass the PDM stream through a digital **Decimation Low-Pass Filter** (`Sinc³` / FIR) to eliminate high-frequency noise and output `N`-bit PCM at `2f_B`.'
        ],
        formula: 'OSR = f_s / (2f_B)   |   Y(z) = X(z)·z⁻¹ + E(z)·(1−z⁻¹)   |   SQNR₁ ≈ 6.02N − 3.41 + 30·log₁₀(OSR) dB   |   ENOB = (SQNR − 1.76) / 6.02',
        table: [
          ['ADC Architecture', 'Speed', 'Resolution', 'Analog Matching', 'Best Application'],
          ['Flash ADC', 'Fastest (GSPS)', '6 – 8 bits', 'High (2ⁿ−1 comparators)', 'Radar, oscilloscopes, RF'],
          ['SAR ADC', 'Medium (1–10 MSPS)', '12 – 18 bits', 'High (precision DAC caps)', 'MCU DAQs, multiplexed sensors'],
          ['Dual-Slope ADC', 'Slow (10–100 SPS)', '16 – 22 bits', 'Low (integrating)', 'Digital multimeters (50/60 Hz reject)'],
          ['Sigma-Delta (ΔΣ)', 'Low–Med (kSPS–MSPS)', '16 – 24+ bits', 'Very Low (1-bit DAC!)', 'Hi-Fi audio, weigh scales, ECG, thermocouples']
        ],
        example: 'Find the theoretical **SQNR** and **ENOB** of a **1-bit, 1st-order ΔΣ ADC** for audio bandwidth `f_B = 20 kHz` sampled at `f_s = 10.24 MHz`:\n\n• **OSR** `= f_s / (2·f_B) = 10.24 MHz / (2 × 20 kHz) = 256`.\n• **SQNR₁** `≈ 6.02(1) − 3.41 + 30·log₁₀(256) = 2.61 + 30(2.4082) ≈ 74.9 dB`.\n• **ENOB** `= (74.9 − 1.76) / 6.02 ≈ 12.1 bits`.\n\n**Bonus (2nd-order ΔΣ):** Adds a second integrator (`NTF = (1−z⁻¹)²`, **+15 dB / +2.5 bits per 2× OSR**), pushing OSR = 256 past **16–18 bits** from the very same 1-bit comparator!',
        mistake: 'Do **NOT** confuse a **Sigma-Delta (ΔΣ) ADC** with a **3-phase Star–Delta (`Y–Δ`) AC network** (they share only the Greek word “delta”) — and do **NOT** confuse **Σ–Δ Modulation** with **Delta Modulation (DM)**. In DM, the integrator is in the *feedback* loop (tracks derivative, suffers slope overload); in Σ–Δ, the integrator is in the *forward* path (shapes quantization noise upward and handles DC cleanly).',
        svgRaw: (W.V13_CIRCUITS && W.V13_CIRCUITS.ckt_sigma_delta_adc) ? W.V13_CIRCUITS.ckt_sigma_delta_adc.svg : ''
      },
      ch: {
        title: 'Oversampling & Sigma-Delta ADCs',
        qa: [
          { m: 2, q: 'What is noise shaping in a Sigma-Delta ADC?', a: 'Because `NTF(z) = 1 − z⁻¹` behaves like a high-pass filter, quantization error `E(z)` is pushed out of the low-frequency signal band (`0` to `f_B`) into high frequencies (`f_B` to `f_s/2`), where the digital decimation low-pass filter removes it.' },
          { m: 3, q: 'Why does a 1-bit feedback DAC make ΔΣ ADCs exceptionally linear?', a: 'A 1-bit DAC outputs only two levels (`−V_ref` and `+V_ref`). Any two points define an exact straight line — so it has zero differential nonlinearity or resistor-ladder mismatch error.' },
          { m: 5, q: 'Compare Sigma-Delta Modulation vs Delta Modulation.', a: 'Delta Modulation places the integrator in the feedback path, so it encodes the signal slope (`dx/dt`), suffers slope overload, and does not noise-shape. Sigma-Delta places the integrator in the forward path before the quantizer, encodes signal amplitude (`x(t)`), handles DC cleanly, and strongly pushes quantization noise above `f_B`.' }
        ]
      }
    },
    {
      sid: 'ts_log_amp',
      code: 'EC-305',
      courseName: 'Linear Integrated Circuits & Op-Amps',
      branch: 'EC',
      sem: 0,
      uk: 'u3',
      unitIdx: 2,
      unitTitle: 'Nonlinear Op-Amp Applications',
      sec: {
        title: 'Logarithmic Amplifier (Log Amp)',
        why: 'Real sensors (photodiodes, microphones, seismographs) span 5–7 decades of current or voltage. A logarithmic amplifier compresses that huge dynamic range into a compact linear voltage scale (~60 mV per decade) without clipping — and lets analog circuits multiply or divide signals by simply adding/subtracting voltages.',
        body: 'A **Logarithmic Amplifier** produces an output voltage proportional to the **natural logarithm** of its input voltage (`V_out ∝ −ln(V_in)`). It is built by taking a standard inverting op-amp stage and replacing the linear feedback resistor `R_f` with an exponential P–N junction device — either a **silicon diode `D₁`** (simple log amp) or a **grounded-base NPN BJT `Q₁`** (precision **transdiode** log amp, `n ≈ 1`).\n\n**Current & carrier flow path (for `V_in > 0`):** The non-inverting pin (`+`) is tied to ground, so negative feedback holds the inverting pin (`−`) at **virtual ground (`0 V`)**. Conventional input current `I₁ = V_in / R₁` flows through `R₁` into the summing node and cannot enter the ideal op-amp, so it flows entirely through forward-biased `D₁` (anode→cathode, or NPN `C→E`) to `V_out`. Electrons (`e⁻`) move opposite: from `V_out` back through `D₁` (`K→A`) and `R₁` toward the source. Because `V⁻ = 0 V`, the output voltage equals `V_out = −V_D` (always negative for `V_in > 0`).',
        steps: [
          'Connect input voltage `V_in > 0` through series resistor `R₁` to the op-amp inverting terminal (`−`), and tie the non-inverting terminal (`+`) directly to GND.',
          'Place diode `D₁` (anode at `−`, cathode at `V_out`) or NPN transistor `Q₁` (collector at `−`, base to GND, emitter at `V_out`) in the negative-feedback loop.',
          'Apply virtual ground (`V⁻ ≈ 0 V`) and KCL at the inverting node: `I_D = I₁ = V_in / R₁`.',
          'Substitute into the Shockley diode equation `I_D = I_S · exp(V_D / (nV_T))` and take the natural log of both sides: `V_D = nV_T · ln(V_in / (I_S · R₁))`.',
          'Since `V_out = −V_D`, the final transfer law is `V_out = −nV_T · ln(V_in / (I_S · R₁))` (with `V_T = kT/q ≈ 25.85 mV` at 300 K).'
        ],
        formula: 'V_out = −nV_T · ln( V_in / (I_S · R₁) )   |   BJT (n=1): ΔV_out ≈ −59.5 mV / decade @ 300 K',
        table: [
          ['Configuration', 'Ideality Factor (n)', 'Dynamic Range', 'Key Behavior / Use'],
          ['Diode Log Amp (D₁)', 'n ≈ 1.5 – 2.0 (Si)', '2 – 3 decades', 'Simplest circuit; noticeable bulk-resistance error at high I_D'],
          ['BJT Transdiode (Q₁, V_CB = 0)', 'n ≈ 1.00 (ideal)', '5 – 7 decades', 'High accuracy; eliminates base-current & ohmic drop errors'],
          ['Temp-Compensated Log Amp', 'n = 1.00 (matched pair)', '6+ decades', 'Cancels I_S(T) drift & V_T ∝ T slope (e.g. AD8304 / LOG112)']
        ],
        example: 'For a **BJT transdiode log amp** (`n = 1`, `V_T = 25.85 mV` at `300 K`), compute the output change when `V_in` jumps **10×** (1 decade) from `0.1 V` to `1.0 V`:\n\n`ΔV_out = −V_T · ln(10) = −0.02585 × 2.3026 = −59.5 mV`.\n\nSo every 10× increase in `V_in` shifts `V_out` by only **−59.5 mV**, compressing a `1000×` (`3-decade`) input swing into just `−178.5 mV`!',
        mistake: 'Applying a **negative** `V_in` reverse-biases `D₁`/`Q₁`, breaking negative feedback and slamming `V_out` into positive saturation (`+V_sat`). Also remember `I_S` roughly doubles every `+10 °C`, so practical circuits use a matched transistor pair to cancel temperature drift.',
        svgRaw: (W.V13_CIRCUITS && W.V13_CIRCUITS.ckt_log_amp) ? W.V13_CIRCUITS.ckt_log_amp.svg : ''
      },
      ch: {
        title: 'Nonlinear Op-Amp Applications',
        qa: [
          { m: 2, q: 'Why does a BJT transdiode give better logarithmic accuracy than a plain diode?', a: 'A grounded-base NPN transistor operates at `V_CB = 0 V` so its collector current tracks `I_S · exp(V_BE / V_T)` with ideality factor `n ≈ 1.00` across 5–7 decades, avoiding bulk series-resistance errors.' },
          { m: 3, q: 'How can an analog multiplier be built using log and antilog amplifiers?', a: 'Take `ln(V₁)` and `ln(V₂)` with two log amps, sum them with an inverting summer (`ln(V₁) + ln(V₂) = ln(V₁V₂)`), then pass the sum into an antilog amplifier to obtain `V_out ∝ V₁ × V₂`.' },
          { m: 5, q: 'What causes temperature drift in a basic log amplifier and how is it fixed?', a: 'Both reverse saturation current `I_S` (doubles every ~10 °C) and thermal voltage `V_T = kT/q` (`+0.33%/°C`) vary with temperature. A second matched transistor cancels `I_S` via differential `ln(I₁/I₂)`, and a PTC thermistor compensates `V_T`.' }
        ]
      }
    },
    {
      sid: 'ts_antilog_amp',
      code: 'EC-305',
      courseName: 'Linear Integrated Circuits & Op-Amps',
      branch: 'EC',
      sem: 0,
      uk: 'u3',
      unitIdx: 2,
      unitTitle: 'Nonlinear Op-Amp Applications',
      sec: {
        title: 'Antilogarithmic Amplifier (Antilog / Exponential Amp)',
        why: 'An Antilog Amplifier performs the exact inverse of a log amplifier — expanding a compressed logarithmic signal back into real linear units (vital for analog multipliers, exponential audio synthesizers like 1 V/octave VCOs, and gamma/light-intensity expansion).',
        body: 'An **Antilogarithmic (Exponential) Amplifier** swaps the resistor and P–N junction positions relative to the logarithmic amplifier: the **diode `D₁` (or NPN BJT `Q₁`)** sits at the input (`V_in → virtual ground`), while linear resistor **`R_f`** sits in the negative-feedback path.\n\n**Current & carrier flow path (`V_in > 0`):** Input voltage directly forward-biases `D₁`, driving an exponential current `I_D = I_S · exp(V_in / (nV_T))` into the op-amp inverting node (`V⁻ = 0 V`). That entire current flows across feedback resistor `R_f`, producing `V_out = −I_D · R_f = −I_S · R_f · exp(V_in / (nV_T))`.',
        steps: [
          'Connect `V_in > 0` through diode `D₁` (anode to `V_in`, cathode to inverting pin `−`), and tie `+` to GND.',
          'Place feedback resistor `R_f` from inverting pin (`−`) to `V_out`.',
          'Because `V⁻ = 0 V`, the voltage across `D₁` is `V_D = V_in`, so `I_D = I_S · exp(V_in / (nV_T))`.',
          'By KCL at the inverting node, `I_f = I_D`, giving `V_out = −I_f · R_f = −I_S · R_f · exp(V_in / (nV_T))`.'
        ],
        formula: 'V_out = −I_S · R_f · exp( V_in / (nV_T) )   |   BJT (n=1): +59.5 mV in → 10× |V_out|',
        table: [
          ['Aspect', 'Logarithmic Amplifier', 'Antilogarithmic Amplifier'],
          ['Input Element', 'Resistor `R₁`', 'Diode `D₁` / BJT `Q₁`'],
          ['Feedback Element', 'Diode `D₁` / BJT `Q₁`', 'Resistor `R_f`'],
          ['Transfer Law', '`V_out = −nV_T ln(V_in / I_S R₁)`', '`V_out = −I_S R_f exp(V_in / nV_T)`'],
          ['Input Range Sensitivity', 'Huge input range (5–7 decades)', 'Small input range (~0.1–0.65 V before saturation)']
        ],
        example: 'With `I_S = 10⁻¹² A`, `R_f = 10 kΩ`, `n = 1`, `V_T = 25.85 mV` and `V_in = 0.50 V`: `I_D = 10⁻¹² × exp(0.50 / 0.02585) ≈ 0.251 mA` → `V_out = −0.251 mA × 10 kΩ = −2.51 V`. Increasing `V_in` by just `+59.5 mV` (`0.5595 V`) jumps `V_out` by `10×` to `−25.1 V` (rail saturation!).',
        mistake: 'Feeding even `0.7 V–1.0 V` directly into an unattenuated antilog amp drives `I_D` into tens of milliamps and slams `V_out` straight to the negative supply rail (`−V_sat`). Always scale `V_in` down with a divider first.',
        svgRaw: (W.V13_CIRCUITS && W.V13_CIRCUITS.ckt_antilog_amp) ? W.V13_CIRCUITS.ckt_antilog_amp.svg : ''
      },
      ch: {
        title: 'Nonlinear Op-Amp Applications',
        qa: [
          { m: 2, q: 'How does the antilog amplifier differ structurally from the log amplifier?', a: 'Simply swap the resistor and the diode/BJT: log amp has `R₁` in input and diode in feedback; antilog amp has diode in input and `R_f` in feedback.' }
        ]
      }
    },
    {
      sid: 'ts_resistor_code',
      code: 'COMPONENTS',
      courseName: 'Basic Electronic Components',
      branch: 'EC',
      sem: 0,
      uk: 'u1',
      unitIdx: 0,
      unitTitle: 'Resistor Color Code',
      sec: {
        title: 'Resistor Color Code',
        body: 'Axial through-hole resistors encode their resistance value and tolerance with colored bands. In the **4-band code**: Band 1 = first digit, Band 2 = second digit, Band 3 = multiplier (`10ⁿ`), Band 4 = tolerance (Gold `±5%`, Silver `±10%`).\n\nClassic mnemonic (0 → 9): **B**lack (0), **B**rown (1), **R**ed (2), **O**range (3), **Y**ellow (4), **G**reen (5), **B**lue (6), **V**iolet (7), **G**rey (8), **W**hite (9).',
        formula: 'R (4-band) = (10 · d₁ + d₂) × 10ᵐ   ± tolerance',
        table: [
          ['Color', 'Digit', 'Multiplier', 'Tolerance'],
          ['Black', '0', '×1', '—'],
          ['Brown', '1', '×10', '±1%'],
          ['Red', '2', '×100', '±2%'],
          ['Orange', '3', '×1 k', '—'],
          ['Yellow', '4', '×10 k', '—'],
          ['Green', '5', '×100 k', '±0.5%'],
          ['Blue', '6', '×1 M', '±0.25%'],
          ['Violet', '7', '×10 M', '±0.1%'],
          ['Gold / Silver', '—', '×0.1 / ×0.01', '±5% / ±10%']
        ],
        example: '**Brown – Black – Red – Gold**: digits `1, 0`, multiplier `10² = 100`, tolerance `±5%` → `10 × 100 = 1000 Ω = 1 kΩ ±5%`.',
        svgRaw: '<svg viewBox="0 0 500 165" width="100%" role="img" aria-label="4-band axial resistor color code diagram for 1 kilo-ohm" style="max-width:500px;height:auto;display:block;margin:8px auto">' +
          '<rect x="4" y="4" width="492" height="157" rx="12" fill="#0f172a" stroke="#334155" stroke-width="1.5"/>' +
          '<text x="250" y="25" text-anchor="middle" fill="#f1f5f9" font-size="13" font-weight="700" font-family="system-ui,sans-serif">4-Band Axial Resistor — Brown · Black · Red · Gold</text>' +
          '<line x1="36" y1="86" x2="122" y2="86" stroke="#94a3b8" stroke-width="8" stroke-linecap="round"/>' +
          '<line x1="378" y1="86" x2="464" y2="86" stroke="#94a3b8" stroke-width="8" stroke-linecap="round"/>' +
          '<rect x="118" y="54" width="264" height="64" rx="22" fill="#e8cfa6" stroke="#a37d59" stroke-width="2.4"/>' +
          '<rect x="158" y="55" width="22" height="62" fill="#7c3f18"/>' +
          '<rect x="202" y="55" width="22" height="62" fill="#09090b"/>' +
          '<rect x="246" y="55" width="22" height="62" fill="#dc2626"/>' +
          '<rect x="320" y="55" width="22" height="62" fill="#f59e0b"/>' +
          '<text x="169" y="138" text-anchor="middle" fill="#d97706" font-size="11" font-weight="700" font-family="system-ui,sans-serif">1 (Brown)</text>' +
          '<text x="213" y="138" text-anchor="middle" fill="#e2e8f0" font-size="11" font-weight="700" font-family="system-ui,sans-serif">0 (Black)</text>' +
          '<text x="257" y="138" text-anchor="middle" fill="#f87171" font-size="11" font-weight="700" font-family="system-ui,sans-serif">×100 (Red)</text>' +
          '<text x="331" y="138" text-anchor="middle" fill="#fbbf24" font-size="11" font-weight="700" font-family="system-ui,sans-serif">±5% (Gold)</text>' +
          '<text x="250" y="155" text-anchor="middle" fill="#94a3b8" font-size="11" font-weight="700" font-family="system-ui,sans-serif">Result: 10 × 100 Ω = 1 kΩ ±5%</text>' +
          '</svg>'
      },
      ch: {
        title: 'Resistor Color Code',
        qa: [
          { m: 2, q: 'Decode Yellow-Violet-Orange-Gold.', a: 'Yellow = 4, Violet = 7, Orange = `×10³` → **`47 kΩ ±5%`**.' }
        ]
      }
    },
    {
      sid: 'ts_pn_diode',
      code: 'DEVICES',
      courseName: 'Semiconductor Devices',
      branch: 'EC',
      sem: 0,
      uk: 'u1',
      unitIdx: 0,
      unitTitle: 'PN Junction Diode',
      sec: {
        title: 'PN Junction Diode',
        body: 'A **PN Junction Diode** is a two-terminal semiconductor device formed by joining **P-type** (holes) and **N-type** (electrons) doped silicon or germanium. At the boundary, carrier diffusion creates a charge-free **depletion region** with an internal **barrier potential** (`≈ 0.7 V` for Si, `≈ 0.3 V` for Ge).\n\nIn **forward bias** (anode `+`, cathode `−`), the barrier shrinks and exponential current flows past the knee voltage. In **reverse bias**, the depletion region widens and only tiny leakage current (`I_S`) flows until breakdown.',
        steps: [
          'Zero bias: diffusion leaves uncovered fixed donor (`+`) and acceptor (`−`) ions, establishing barrier potential `V_B`.',
          'Forward bias (`V_D > 0`): external supply opposes `V_B`, narrowing the depletion zone and enabling large forward current once `V_D ≈ 0.7 V` (Si).',
          'Reverse bias (`V_D < 0`): external supply widens the depletion zone; only reverse saturation current `I_S` flows (nA to µA).',
          'Use a series current-limiting resistor: `R = (V_S − V_D) / I_F` to prevent thermal damage.'
        ],
        formula: 'I_D = I_S (e^(V_D / (η V_T)) − 1)   |   V_T ≈ 26 mV at 300 K   |   V_γ ≈ 0.7 V (Si), 0.3 V (Ge)',
        example: 'With a `5 V` supply driving a silicon diode (`V_D = 0.7 V`) at `I_F = 10 mA`: `R = (5 − 0.7) / 0.01 = 430 Ω` (use standard `470 Ω`).',
        tip: 'Always verify diode polarity: the silver/printed band on the physical diode marks the **cathode (N-side)**.',
        svgRaw: '<svg viewBox="0 0 560 205" width="100%" role="img" aria-label="PN junction diode schematic and V-I characteristic curve" style="max-width:560px;height:auto;display:block;margin:8px auto">' +
          '<rect x="4" y="4" width="552" height="197" rx="12" fill="#0f172a" stroke="#334155" stroke-width="1.5"/>' +
          '<text x="150" y="25" text-anchor="middle" fill="#f1f5f9" font-size="13" font-weight="700" font-family="system-ui,sans-serif">PN Junction Diode &amp; Symbol</text>' +
          '<rect x="52" y="54" width="76" height="50" rx="6" fill="#1e3a8a" stroke="#60a5fa" stroke-width="2"/>' +
          '<rect x="128" y="54" width="44" height="50" fill="#451a03" stroke="#fbbf24" stroke-width="1.8" stroke-dasharray="4 2"/>' +
          '<rect x="172" y="54" width="76" height="50" rx="6" fill="#064e3b" stroke="#34d399" stroke-width="2"/>' +
          '<text x="90" y="84" text-anchor="middle" fill="#bfdbfe" font-size="14" font-weight="800" font-family="system-ui,sans-serif">P (+)</text>' +
          '<text x="150" y="75" text-anchor="middle" fill="#fde68a" font-size="9" font-weight="700" font-family="system-ui,sans-serif">Depl.</text>' +
          '<text x="150" y="88" text-anchor="middle" fill="#fde68a" font-size="9" font-weight="700" font-family="system-ui,sans-serif">−  +</text>' +
          '<text x="210" y="84" text-anchor="middle" fill="#a7f3d0" font-size="14" font-weight="800" font-family="system-ui,sans-serif">N (−)</text>' +
          '<line x1="26" y1="79" x2="52" y2="79" stroke="#e2e8f0" stroke-width="2.4"/>' +
          '<line x1="248" y1="79" x2="274" y2="79" stroke="#e2e8f0" stroke-width="2.4"/>' +
          '<line x1="66" y1="150" x2="132" y2="150" stroke="#e2e8f0" stroke-width="2.4"/>' +
          '<polygon points="132,130 132,170 168,150" fill="#3b82f6" stroke="#e2e8f0" stroke-width="2"/>' +
          '<line x1="168" y1="130" x2="168" y2="170" stroke="#e2e8f0" stroke-width="3.2"/>' +
          '<line x1="168" y1="150" x2="234" y2="150" stroke="#e2e8f0" stroke-width="2.4"/>' +
          '<text x="86" y="138" text-anchor="middle" fill="#93c5fd" font-size="11" font-weight="700" font-family="system-ui,sans-serif">Anode (+)</text>' +
          '<text x="214" y="138" text-anchor="middle" fill="#6ee7b7" font-size="11" font-weight="700" font-family="system-ui,sans-serif">Cathode (−)</text>' +
          '<text x="150" y="190" text-anchor="middle" fill="#94a3b8" font-size="10.5" font-family="system-ui,sans-serif">V_γ ≈ 0.7 V (Si)  ·  0.3 V (Ge)</text>' +
          '<text x="425" y="25" text-anchor="middle" fill="#f1f5f9" font-size="13" font-weight="700" font-family="system-ui,sans-serif">V–I Characteristic Curve</text>' +
          '<line x1="315" y1="132" x2="532" y2="132" stroke="#64748b" stroke-width="1.6"/>' +
          '<line x1="418" y1="42" x2="418" y2="180" stroke="#64748b" stroke-width="1.6"/>' +
          '<path d="M332,175 L335,137 C345,134 405,134 418,132 C448,132 464,130 475,120 C486,108 492,76 497,46" fill="none" stroke="#38bdf8" stroke-width="2.8"/>' +
          '<line x1="472" y1="132" x2="472" y2="146" stroke="#f87171" stroke-width="1.5"/>' +
          '<text x="472" y="159" text-anchor="middle" fill="#f87171" font-size="10.5" font-weight="700" font-family="system-ui,sans-serif">0.7 V</text>' +
          '<text x="425" y="52" fill="#34d399" font-size="10.5" font-weight="700" font-family="system-ui,sans-serif">+I_F</text>' +
          '<text x="526" y="147" text-anchor="end" fill="#94a3b8" font-size="10" font-family="system-ui,sans-serif">+V_F</text>' +
          '<text x="336" y="122" fill="#f87171" font-size="9.5" font-weight="700" font-family="system-ui,sans-serif">Breakdown</text>' +
          '<text x="394" y="176" text-anchor="end" fill="#94a3b8" font-size="9.5" font-family="system-ui,sans-serif">−I_R (leakage)</text>' +
          '</svg>'
      },
      ch: {
        title: 'PN Junction Diode',
        qa: [
          { m: 2, q: 'Why is the knee voltage ~0.7 V for silicon but ~0.3 V for germanium?', a: 'Silicon has a wider energy band gap (`1.1 eV`) than germanium (`0.67 eV`), producing a higher built-in potential barrier across the PN junction.' },
          { m: 3, q: 'What happens to the depletion region in forward vs reverse bias?', a: 'Forward bias narrows the depletion width so majority carriers cross easily; reverse bias widens it, blocking majority current.' }
        ]
      }
    },
    {
      sid: 'ts_transformer',
      code: 'MACHINES',
      courseName: 'Electrical Fundamentals',
      branch: 'EC',
      sem: 0,
      uk: 'u1',
      unitIdx: 0,
      unitTitle: 'Transformer',
      sec: {
        title: 'Transformer',
        body: 'A **Transformer** is a static electromagnetic device that transfers AC electrical energy from a **primary winding (`N₁`)** to a **secondary winding (`N₂`)** at the same frequency via mutual induction through a laminated silicon-steel core.\n\nIf `N₂ > N₁`, it is a **step-up transformer** (`V₂ > V₁`, `I₂ < I₁`). If `N₂ < N₁`, it is a **step-down transformer** (`V₂ < V₁`, `I₂ > I₁`). Transformers do not work on steady DC because `dΦ/dt = 0`.',
        steps: [
          'AC supply excites primary winding `N₁`, creating alternating core flux `Φ(t) = Φ_m sin(ωt)`.',
          'By Faraday’s law, changing flux induces EMF in both windings: `E = 4.44 · f · N · Φ_m`.',
          'Transformation ratio `K = N₂ / N₁ = V₂ / V₁ = I₁ / I₂` (ideal, lossless power `V₁I₁ = V₂I₂`).',
          'Efficiency `η = P_out / (P_out + P_cu + P_core)`, peaking when copper loss equals core loss.'
        ],
        formula: 'E₁ = 4.44 f N₁ Φ_m   |   K = N₂ / N₁ = V₂ / V₁ = I₁ / I₂   |   η = P_out / (P_out + P_cu + P_i)',
        example: 'A `230 V → 12 V`, `50 Hz` step-down transformer has turns ratio `K = 12 / 230 ≈ 0.0522`. If `N₂ = 60` turns, then `N₁ = 60 / 0.0522 ≈ 1150` turns.',
        tip: 'Laminating the steel core sharply reduces **eddy-current losses**, while silicon steel reduces **hysteresis losses**.'
      },
      ch: {
        title: 'Transformer',
        qa: [
          { m: 2, q: 'Why cannot a transformer step up or step down DC voltage?', a: 'DC produces constant magnetic flux (`dΦ/dt = 0`), so no secondary EMF is induced and only low winding resistance limits primary current.' },
          { m: 3, q: 'What is the condition for maximum transformer efficiency?', a: 'Maximum efficiency occurs when variable copper loss (`I²R`) equals constant core (iron) loss (`P_cu = P_i`).' }
        ]
      }
    },
    {
      sid: 'ts_astar',
      code: 'AI',
      courseName: 'Search Algorithms & AI',
      branch: 'AI',
      sem: 0,
      uk: 'u1',
      unitIdx: 0,
      unitTitle: 'Informed Search',
      sec: {
        title: 'A* Search & Heuristic Function',
        body: '**A* (A-Star)** is an informed best-first graph search algorithm that finds the lowest-cost path using `f(n) = g(n) + h(n)`, where `g(n)` is the exact cost spent from start to node `n` and `h(n)` is a heuristic estimate of remaining cost from `n` to the goal.\n\nWhen `h(n)` is **admissible** (never overestimates the true cost), A* tree search is guaranteed **optimal**. When `h(n)` is also **consistent** (triangle inequality), A* graph search never needs to re-expand closed nodes.',
        steps: [
          'Initialize the open priority queue with start node `s` at `g(s) = 0, f(s) = h(s)`.',
          'Pop the node `n` with the lowest `f(n)` from the open set.',
          'If `n` is the goal, reconstruct and return the shortest path.',
          'For each neighbor `m`, compute `tentative_g = g(n) + cost(n, m)`. If smaller than known `g(m)`, update `g(m)`, set `f(m) = g(m) + h(m)`, and push to open set.'
        ],
        formula: 'f(n) = g(n) + h(n)   |   Admissible: 0 ≤ h(n) ≤ h*(n)',
        example: 'With grid movement, **Manhattan distance** `|x₁−x₂| + |y₁−y₂|` is admissible for 4-way steps; **Euclidean distance** `√((Δx)²+(Δy)²)` is admissible for diagonal/free motion. Setting `h(n) = 0` reduces A* exactly to Dijkstra’s algorithm.'
      },
      ch: {
        title: 'Informed Search',
        qa: [
          { m: 2, q: 'How does A* differ from Greedy Best-First Search and Dijkstra?', a: 'Dijkstra minimizes `g(n)` only (optimal, slower); Greedy minimizes `h(n)` only (fast, not guaranteed optimal); A* balances both via `g(n) + h(n)`.' }
        ]
      }
    },
    {
      sid: 'ts_wien_osc',
      code: 'ANALOG',
      courseName: 'Analog Circuits & Oscillators',
      branch: 'EC',
      sem: 0,
      uk: 'u5',
      unitIdx: 4,
      unitTitle: 'Sinusoidal Oscillators (Barkhausen Criterion)',
      sec: {
        title: 'Wien Bridge Oscillator',
        why: 'Audio generators, distortion analyzers, and laboratory sine-wave sources need pure, low-distortion waveforms across 10 Hz – 1 MHz without bulky inductors — the Wien Bridge Oscillator delivers this with just two resistors, two capacitors, and one op-amp.',
        body: 'The **Wien Bridge Oscillator** combines a frequency-selective **lead-lag RC bridge** (series `R–C` in series with parallel `R–C`) with a **non-inverting op-amp** (`Aᵥ = 1 + R_f / R₁`). At the resonant frequency `f₀`, capacitive lead and lag cancel to produce exactly **0° phase shift** and a feedback factor `β = 1/3`.\n\nTo satisfy the **Barkhausen criterion** (`Aᵥ·β ≥ 1`), the op-amp must supply voltage gain **`Aᵥ ≥ 3`** (meaning **`R_f ≥ 2R₁`**). Practical designs use anti-parallel diodes, a tungsten lamp, or a JFET across `R_f` to gently reduce gain to `3.0` as amplitude grows — preventing clipping distortion.',
        steps: [
          'Connect a series `R–C` branch from `V_out` to the non-inverting `(+)` input and a parallel `R–C` branch from `(+)` to GND.',
          'At `f₀ = 1/(2πRC)`, compute divider ratio: `β = Z_p / (Z_s + Z_p) = 1/3 ∠ 0°`.',
          'Set the non-inverting amplifier gain `Aᵥ = 1 + R_f/R₁ ≥ 3` (start slightly above `3`, e.g., `R_f = 2.05 R₁`).',
          'Add amplitude stabilization (e.g., lamp/diode soft limiter) so steady-state loop gain settles to `|Aᵥβ| = 1.0` for a clean sine wave.'
        ],
        formula: 'f₀ = 1 / (2πRC)   |   β(f₀) = ⅓ ∠0°   |   Aᵥ = 1 + R_f / R₁ ≥ 3  (R_f ≥ 2R₁)',
        example: 'Design a **1 kHz** Wien Bridge Oscillator using `C = 10 nF` and `R₁ = 10 kΩ`.\n\n1. `R = 1 / (2π × 1000 × 10×10⁻⁹) ≈ 15.9 kΩ` (use standard `16 kΩ` ±1%).\n2. Gain condition: `R_f = 2 × R₁ = 20 kΩ` (use `22 kΩ` pot tuned just above `20 kΩ` for clean startup).',
        table: {
          headers: ['Feature', 'Wien Bridge', 'RC Phase-Shift', 'Hartley / Colpitts'],
          rows: [
            ['Frequency Range', '10 Hz – 1 MHz (Audio)', '1 Hz – 100 kHz', '100 kHz – 100 MHz (RF)'],
            ['Feedback Network', 'Lead-Lag RC bridge (0°)', '3-stage RC ladder (180°)', 'Tapped LC tank'],
            ['Min Gain |Aᵥ|', '≥ 3 (non-inverting)', '≥ 29 (inverting)', 'Depends on tap ratio'],
            ['Harmonic Distortion', 'Very low (pure sine)', 'Moderate', 'Low (high-Q tank)']
          ]
        },
        tip: 'Use a dual-gang potentiometer for both `R` resistors to sweep frequency over a full 10:1 decade with a single knob.',
        check: [
          ['Why must non-inverting gain be at least 3 in a Wien Bridge Oscillator?', 'Because the equal-R, equal-C lead-lag bridge attenuates V_out by β = 1/3 at f₀, so Aᵥ ≥ 3 is required to achieve |Aᵥβ| ≥ 1.'],
          ['What happens if R_f is much greater than 2R₁ without stabilization?', 'Output grows until it hits the op-amp supply rails, clipping the sine wave into a distorted square wave.']
        ]
      },
      ch: {
        title: 'Sinusoidal Oscillators (Barkhausen Criterion)',
        qa: [
          { m: 3, q: 'State the Barkhausen condition for a Wien Bridge Oscillator and calculate f₀ for R = 10 kΩ, C = 15.9 nF.', a: 'Total loop gain `|Aβ| ≥ 1` and loop phase `0°` (or `360°`). With `β = 1/3`, `Aᵥ = 1 + R_f/R₁ ≥ 3`. `f₀ = 1/(2π×10⁴×15.9×10⁻⁹) ≈ 1 kHz`.' }
        ]
      }
    },
    {
      sid: 'ts_sallen_key',
      code: 'FILTERS',
      courseName: 'Active Filters & Op-Amp Circuits',
      branch: 'EC',
      sem: 0,
      uk: 'u4',
      unitIdx: 3,
      unitTitle: 'Second-Order Active Filters',
      sec: {
        title: 'Sallen-Key 2nd-Order Active Low-Pass Filter',
        why: 'Every audio crossover, sensor anti-aliasing front-end, and biomedical ECG amplifier needs sharp −40 dB/decade noise rejection without heavy inductors — the single-op-amp Sallen-Key topology is the industry workhorse.',
        body: 'The **Sallen-Key Filter** is a unity-gain (or low-gain) **voltage-controlled voltage-source (VCVS)** second-order active filter using just **one op-amp, two resistors (`R₁, R₂`), and two capacitors (`C₁, C₂`)**. Bootstrap feedback through `C₁` shapes the corner damping (`Q`) to yield Butterworth (maximally flat), Bessel (linear phase), or Chebyshev (steepest roll-off) responses.\n\nAbove its cutoff frequency `f_c`, the gain falls at **−40 dB/decade** (−12 dB/octave) — twice as steep as a first-order RC filter.',
        steps: [
          'Write the 2nd-order transfer function: `H(s) = ω₀² / (s² + (ω₀/Q)s + ω₀²)` where `ω₀ = 1 / √(R₁R₂C₁C₂)`.',
          'For equal-resistor unity-gain design (`R₁ = R₂ = R`), damping is controlled purely by `Q = ½ √(C₁ / C₂)`.',
          'Select **Butterworth** (maximally flat passband, `Q = 0.7071`): set **`C₁ = 2·C₂`**.',
          'Compute `R = 1 / (2π f_c √(C₁C₂))` and verify op-amp bandwidth `GBW ≥ 50 × f_c`.'
        ],
        formula: 'f_c = 1 / (2π √(R₁R₂C₁C₂))   |   Q = ½ √(C₁/C₂)  (equal R, unity gain)   |   Butterworth: C₁ = 2C₂',
        example: 'Design a **1 kHz Butterworth** Sallen-Key Low-Pass Filter (`Q = 0.707`) with `C₂ = 10 nF`.\n\n1. `C₁ = 2 × C₂ = 20 nF`.\n2. `R₁ = R₂ = 1 / (2π × 1000 × √(20×10⁻⁹ × 10×10⁻⁹)) ≈ 11.25 kΩ` (use `11.3 kΩ` 1%).\n3. At `10 kHz` (1 decade above `f_c`), output drops by **`−40 dB`** (1/100th amplitude!).',
        table: {
          headers: ['Response Type', 'Q Factor', 'C₁/C₂ (equal R)', 'Key Trait'],
          rows: [
            ['Bessel', '0.577', '1.33', 'Linear phase, zero overshoot'],
            ['Butterworth', '0.707', '2.00', 'Maximally flat passband (−3 dB at f_c)'],
            ['Chebyshev (1 dB)', '0.957', '3.66', 'Steepest transition, small ripple']
          ]
        },
        tip: 'Swap `R` and `C` positions (`R` to ground/feedback, `C` in series) to convert the Sallen-Key Low-Pass into a 2nd-order High-Pass Filter with the exact same `f_c` formula!',
        check: [
          ['What roll-off slope does a 2nd-order Sallen-Key filter achieve?', '−40 dB/decade (−12 dB/octave), twice the slope of a 1st-order RC filter.'],
          ['What capacitor ratio yields a Butterworth response with equal resistors?', 'C₁ = 2·C₂ (giving Q = ½√2 = 0.7071).']
        ]
      },
      ch: {
        title: 'Second-Order Active Filters',
        qa: [
          { m: 3, q: 'Why does Sallen-Key outperform two cascaded passive RC stages?', a: 'Bootstrap feedback lets you pick exact Q (e.g., Butterworth 0.707 flat corner instead of overdamped Q = 0.5) while the op-amp buffers the output at near-zero impedance.' }
        ]
      }
    },
    {
      sid: 'ts_hartley_osc',
      code: 'ANALOG',
      courseName: 'Analog Circuits & Oscillators',
      branch: 'EC',
      sem: 0,
      uk: 'u5',
      unitIdx: 4,
      unitTitle: 'RF LC Oscillators',
      sec: {
        title: 'Hartley LC Oscillator',
        why: 'Radio receivers, local oscillators, and induction heaters rely on high-Q LC tanks to generate clean MHz sine waves — Hartley uses a **tapped inductor (`L₁, L₂`)** with a single capacitor `C`.',
        body: 'The **Hartley Oscillator** uses a parallel resonant tank formed by two series inductors (`L₁`, `L₂`, or one tapped coil) and a capacitor `C`, feeding back across `L₁` into the amplifier to achieve `180°` tank inversion plus `180°` CE/inverting amplifier inversion (`360°` loop total).',
        formula: 'f₀ = 1 / (2π √(L_eq · C)),   L_eq = L₁ + L₂ + 2M   |   h_fe ≥ L₁ / L₂',
        example: 'With `L₁ = 1 mH`, `L₂ = 0.5 mH`, `M = 0`, and `C = 100 pF`: `L_eq = 1.5 mH` → `f₀ = 1/(2π√(1.5×10⁻³ × 10⁻¹⁰)) ≈ 411 kHz`.'
      },
      ch: { title: 'RF LC Oscillators', qa: [{ m: 2, q: 'Memory trick to tell Hartley vs Colpitts apart?', a: '**H**artley = **H**enry (tapped inductor `L₁, L₂` + one `C`); **C**olpitts = **C**apacitor (split `C₁, C₂` + one `L`).' }] }
    },
    {
      sid: 'ts_colpitts_osc',
      code: 'ANALOG',
      courseName: 'Analog Circuits & Oscillators',
      branch: 'EC',
      sem: 0,
      uk: 'u5',
      unitIdx: 4,
      unitTitle: 'RF LC Oscillators',
      sec: {
        title: 'Colpitts LC Oscillator',
        why: 'High-frequency VHF/RF oscillators and crystal clock drivers favor Colpitts because two small capacitors (`C₁, C₂`) are cheaper, cleaner, and have far better frequency stability than tapped coils.',
        body: 'The **Colpitts Oscillator** pairs one inductor `L` with a **capacitive voltage divider (`C₂` collector side, `C₁` base-feedback side, midpoint grounded)**. Because the midpoint between `C₂` and `C₁` is tied to `GND`, the tank delivers an exact `180°` inverted feedback signal through DC-blocking capacitor `C_b` while `C_c` isolates `+V_CC` from the tank coil.',
        formula: 'f₀ = 1 / (2π √(L · C_eq)),   C_eq = C₁C₂ / (C₁ + C₂)   |   h_fe ≥ C₁ / C₂',
        example: 'For `L = 10 µH`, `C₂ = 100 pF` (upper/collector), `C₁ = 1 nF` (lower/base tap): `C_eq ≈ 90.9 pF` → `f₀ ≈ 5.28 MHz`, `β = C₂/C₁ = 0.1` ⇒ `h_fe ≥ C₁/C₂ = 10` (use `C_c, C_b, C_out = 10 nF` for DC isolation).'
      },
      ch: { title: 'RF LC Oscillators', qa: [{ m: 2, q: 'Why does Colpitts give better RF stability than Hartley?', a: 'Capacitors avoid mutual-inductance drift and stray coupling, yielding purer VHF spectra and easier tuning.' }] }
    },
    {
      sid: 'ts_buck_conv',
      code: 'POWER',
      courseName: 'Power Electronics & DC–DC Converters',
      branch: 'EE',
      sem: 0,
      uk: 'u3',
      unitIdx: 2,
      unitTitle: 'Switch-Mode DC–DC Converters',
      sec: {
        title: 'Buck Converter (Step-Down DC–DC)',
        why: 'Linear regulators like 7805 burn `(12V − 5V)×I` straight into heat (~42% efficiency) — a switching Buck Converter steps `12 V → 5 V` at **88–95% efficiency** inside every phone charger, laptop, and EV.',
        body: 'A **Buck Converter** rapidly switches an input DC voltage through an **inductor `L`**, freewheeling **diode `D`**, and output **filter capacitor `C`** at duty cycle `D = T_on / T_s`. Because the inductor averages the chopped rectangular pulse, `V_out = D · V_in` (always ≤ `V_in`).',
        formula: 'V_out = D · V_in   |   D = T_on / T_s   |   ΔI_L = V_out (1 − D) / (L · f_s)',
        example: 'Step `24 V` down to `5 V` at `f_s = 100 kHz`: required duty cycle `D = 5 / 24 = 20.8%`. With `L = 47 µH`, inductor ripple `ΔI_L = 5 × 0.792 / (47×10⁻⁶ × 10⁵) ≈ 0.84 A`.'
      },
      ch: { title: 'Switch-Mode DC–DC Converters', qa: [{ m: 2, q: 'Why is a Buck Converter far more efficient than a 7805 linear regulator?', a: 'The MOSFET operates either fully ON (tiny R_ds·on drop) or fully OFF (zero current), avoiding continuous resistive power dissipation.' }] }
    },
    {
      sid: 'ts_boost_conv',
      code: 'POWER',
      courseName: 'Power Electronics & DC–DC Converters',
      branch: 'EE',
      sem: 0,
      uk: 'u3',
      unitIdx: 2,
      unitTitle: 'Switch-Mode DC–DC Converters',
      sec: {
        title: 'Boost Converter (Step-Up DC–DC)',
        why: 'Battery-powered gadgets (3.7 V Li-ion → 5 V USB, LED drivers, solar MPPT strings) must step DC voltage UP — a Boost Converter stores magnetic energy in `L` and adds its inductive flyback kick straight onto `V_in`.',
        body: 'When the switch closes, inductor `L` charges directly from `V_in`. When it opens, `L` reverses polarity to keep current flowing, pushing energy through diode `D` into `C` at **`V_out = V_in / (1 − D)`** (always ≥ `V_in` in continuous conduction mode).',
        formula: 'V_out = V_in / (1 − D)   |   I_in = I_out / (1 − D)   |   ΔI_L = V_in · D / (L · f_s)',
        example: 'Boost `3.7 V` Li-ion cell to `5.0 V`: `1 − D = 3.7 / 5.0 = 0.74` ⇒ duty cycle **`D = 26%`**.'
      },
      ch: { title: 'Switch-Mode DC–DC Converters', qa: [{ m: 2, q: 'Why should a Boost Converter never run at D → 100%?', a: 'Parasitic inductor/switch resistances collapse real voltage gain sharply at D > 85%, causing extreme peak current and overheating.' }] }
    },
    {
      sid: 'ts_current_mirror',
      code: 'ANALOG',
      courseName: 'Analog IC Design & Biasing',
      branch: 'EC',
      sem: 0,
      uk: 'u2',
      unitIdx: 1,
      unitTitle: 'IC Biasing & Active Loads',
      sec: {
        title: 'Current Mirror (BJT & MOSFET)',
        why: 'Integrated circuits avoid bulky resistors — a two-transistor Current Mirror copies one precision reference current `I_REF` to dozens of op-amp and differential stages identically across temperature.',
        body: 'In a matched **BJT Current Mirror**, `Q₁` is diode-connected (`V_CB = 0`) so its base-emitter voltage `V_BE` biases `Q₂` identically. Because matched transistors on the same silicon die share identical `I_S` and temperature, `I_out ≈ I_REF` (with small finite-`β` error `1 / (1 + 2/β)`). In **MOSFET mirrors**, scaling `(W/L)₂ / (W/L)₁` multiplies or divides current precisely.',
        formula: 'I_out / I_REF = 1 / (1 + 2/β)  [BJT]   |   I_out = I_REF · (W/L)₂ / (W/L)₁  [MOSFET]',
        example: 'For `I_REF = 1 mA` and matched BJTs with `β = 100`: `I_out = 1 / (1 + 2/100) ≈ 0.980 mA` (~2% base-current error, eliminated using a Wilson or Widlar mirror).'
      },
      ch: { title: 'IC Biasing & Active Loads', qa: [{ m: 2, q: 'How do IC designers reduce the 2/β error in a BJT current mirror?', a: 'Add a third transistor (Wilson or base-current-compensated mirror) so base currents come from `Q₃`, slashing error from `2/β` down to `2/β²`.' }] }
    },
    {
      sid: 'ts_pid_ctrl',
      code: 'CONTROL',
      courseName: 'Control Systems & Automation',
      branch: 'EC',
      sem: 0,
      uk: 'u3',
      unitIdx: 2,
      unitTitle: 'Industrial Feedback Controllers',
      sec: {
        title: 'PID Controller (Proportional-Integral-Derivative)',
        why: 'Over 90% of real industrial control loops — temperature ovens, drone flight stabilization, CNC motors, and cruise control — rely on PID feedback to reach targets fast without ringing.',
        body: 'A **PID Controller** calculates error `e(t) = r(t) − y(t)` and sums three actions: **Proportional (`Kₚ·e`)** reacts immediately to current error, **Integral (`Kᵢ·∫e dt`)** eliminates steady-state offset, and **Derivative (`K_d·de/dt`)** anticipates error slope to damp overshoot.',
        formula: 'u(t) = Kₚ·e(t) + Kᵢ·∫e(t)dt + K_d·de/dt   |   C(s) = Kₚ + Kᵢ/s + K_d·s',
        example: 'A 3D printer hotend uses **P** to heat quickly from 25 °C toward 200 °C, **I** to hold exactly 200.0 °C against ambient cooling loss, and **D** to slow power before overshooting past 200 °C.'
      },
      ch: { title: 'Industrial Feedback Controllers', qa: [{ m: 2, q: 'Which PID term removes steady-state error?', a: 'The **Integral (I)** term integrates even tiny persistent errors over time until `e_ss = 0`.' }] }
    },
    {
      sid: 'ts_7805_reg',
      code: 'POWER',
      courseName: 'Linear Power Supplies & Voltage Regulators',
      branch: 'EC',
      sem: 0,
      uk: 'u4',
      unitIdx: 3,
      unitTitle: 'Three-Terminal IC Voltage Regulators',
      sec: {
        title: 'IC 7805 Linear +5 V Voltage Regulator',
        why: 'Microcontrollers, logic ICs, and sensors need a rock-steady `+5.0 V` DC rail — the 3-pin `LM7805` turns any noisy 7–24 V rectified DC source into regulated `+5 V` with built-in thermal shutdown.',
        body: 'The **LM7805** combines a precision bandgap reference, error amplifier, and series pass transistor. Place **`1000 µF`** bulk filter before `IN`, **`0.33 µF`** ceramic near pin 1, and **`0.1 µF`** ceramic near pin 3 (`OUT`) to suppress ripple and prevent oscillation.',
        formula: 'V_in(min) ≈ V_out + 2 V = 7 V   |   P_D = (V_in − 5) · I_L   |   η = 5 / V_in',
        example: 'Supplying `500 mA` at `5 V` from a `12 V` adapter: dissipated heat `P_D = (12 − 5) × 0.5 = 3.5 W` (requires a TO-220 heatsink; efficiency is only `5/12 ≈ 41.7%`).'
      },
      ch: { title: 'Three-Terminal IC Voltage Regulators', qa: [{ m: 2, q: 'Why does a 7805 need at least 7 V DC at its input?', a: 'Its internal pass transistor and reference require ~2 V dropout headroom (`V_in − V_out ≥ 2 V`) to maintain regulation.' }] }
    },
    {
      sid: 'ts_am_mod',
      code: 'COMM',
      courseName: 'Analog Communication Systems',
      branch: 'EC',
      sem: 0,
      uk: 'u1',
      unitIdx: 0,
      unitTitle: 'Amplitude Modulation (DSB-FC)',
      sec: {
        title: 'AM Modulator (Amplitude Modulation)',
        why: 'Baseband audio (20 Hz – 20 kHz) cannot radiate efficiently from practical antennas — Amplitude Modulation shifts the signal onto a high-frequency carrier `f_c` so radio transmitters cover hundreds of kilometers.',
        body: 'In **AM (DSB-FC)**, carrier amplitude varies linearly with message signal `m(t)`: `s(t) = A_c[1 + μ·cos(ω_m t)]cos(ω_c t)`. Bandwidth is **`BW = 2·f_m`**, and modulation index `μ = A_m / A_c = (E_max − E_min)/(E_max + E_min)` must stay **`≤ 1`** to avoid envelope distortion.',
        formula: 'μ = (E_max − E_min)/(E_max + E_min)   |   P_t = P_c(1 + μ²/2)   |   BW = 2·f_m',
        example: 'At 100% modulation (`μ = 1`), total power `P_t = 1.5 P_c`: two-thirds sits in the carrier and **33.3%** carries information in the two sidebands.'
      },
      ch: { title: 'Amplitude Modulation (DSB-FC)', qa: [{ m: 2, q: 'What happens if modulation index μ > 1 in AM?', a: 'Overmodulation clips the envelope zero crossings, introducing severe distortion when demodulated by an envelope detector.' }] }
    },
    {
      sid: 'ts_sp_inverter',
      code: 'POWER',
      courseName: 'Power Electronics & Inverters',
      branch: 'EE',
      sem: 0,
      uk: 'u4',
      unitIdx: 3,
      unitTitle: 'DC–AC Converters (Inverters)',
      sec: {
        title: 'Single-Phase Full-Bridge (H-Bridge) Inverter',
        why: 'Solar rooftops, EV traction drives, and home UPS units store DC battery power — the H-Bridge Inverter flips polarity electronically to deliver usable AC voltage.',
        body: 'Four MOSFET/IGBT switches (`Q₁–Q₄`) with anti-parallel freewheeling diodes alternate diagonal conduction pairs: `Q₁+Q₄` drive `+V_DC`, while `Q₃+Q₂` drive `−V_DC`. Using **SPWM** pulse widths filters easily into a clean 50 Hz sine wave.',
        formula: 'V_rms = V_DC  [Square]   |   V₁(rms) = (4·V_DC) / (√2·π) ≈ 0.9·V_DC',
        example: 'With a `24 V` DC battery bus, a square-wave H-bridge outputs `24 V` RMS AC (fundamental `21.6 V` RMS) before stepping up via a transformer.'
      },
      ch: { title: 'DC–AC Converters (Inverters)', qa: [{ m: 2, q: 'Why are anti-parallel diodes required across inverter switches?', a: 'Inductive loads lag current behind voltage; freewheeling diodes return reactive energy safely to the DC link without blowing the MOSFETs.' }] }
    },
    {
      sid: 'ts_optocoupler',
      code: 'EMBEDDED',
      courseName: 'Embedded Hardware & Power Isolation',
      branch: 'EC',
      sem: 0,
      uk: 'u2',
      unitIdx: 1,
      unitTitle: 'Galvanic Isolation & Relay Drivers',
      sec: {
        title: 'Optocoupler (Opto-Coupler PC817) Isolated Relay Driver',
        why: 'Driving 230 V AC mains bulbs, pumps, or motors directly from an Arduino/ESP32 pin risks destroying the board or causing shock — an optocoupler transfers control signals via infrared light across up to **5 kV** isolation.',
        body: 'A `PC817` houses an **infrared LED** facing an isolated **phototransistor**. When the MCU outputs HIGH through a `330 Ω` series resistor, IR light switches on the phototransistor and relay driver transistor (`Q₁`). A reverse **`1N4007` flyback diode** across the coil safely absorbs turn-off inductive voltage spikes.',
        formula: 'R_LED = (V_GPIO − V_F) / I_F   |   CTR = (I_C / I_F) × 100%',
        example: 'For `5 V` GPIO, `V_F = 1.2 V`, and `I_F = 10 mA`: `R_LED = (5 − 1.2) / 0.010 = 380 Ω` (use standard `330 Ω` or `390 Ω`).'
      },
      ch: { title: 'Galvanic Isolation & Relay Drivers', qa: [{ m: 2, q: 'Why is a 1N4007 diode placed backward across a DC relay coil?', a: 'When the coil shuts off, `V = −L·dI/dt` spikes sharply; the reverse flyback diode circulates current until magnetic energy dissipates safely.' }] }
    }
  ];

  function isStubSection(sec) {
    if (!sec) return false;
    const blob = String(sec.body || '') + ' ' + String(sec.formula || '') + ' ' + String(sec.example || '') + ' ' + String(sec.why || '') + ' ' + String(sec.tip || '');
    return /See the prescribed chapter|Work through the solved example printed|Unit \d+\.\d+ in the syllabus maps directly|Cite Ch\.\d+/i.test(blob);
  }

  /* ---------------- Multi-source search across ENTIRE corpus ---------------- */
  function scoreText(hay, qObj, weights) {
    if (!hay) return 0;
    const low = normHay(hay);
    let score = 0;
    const strictWord = weights.sub === 0;
    const phrase = qObj.phrase || qObj.tokens.join(' ');
    if (phrase.length >= 3) {
      const pHit = strictWord ? makeTokenRegex(phrase).test(low) : low.includes(phrase);
      if (pHit) score += weights.phrase;
    }
    if (qObj.raw.length >= 3 && qObj.raw !== phrase) {
      const rHit = strictWord ? makeTokenRegex(qObj.raw).test(low) : low.includes(qObj.raw);
      if (rHit) score += weights.phrase;
    }
    let hits = 0;
    for (let i = 0; i < qObj.tokens.length; i++) {
      const t = qObj.tokens[i];
      const re = qObj.tokenRes && qObj.tokenRes[i];
      const wordMatch = re ? re.test(low) : new RegExp('\\b' + t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\b').test(low);
      if (wordMatch) {
        hits++;
        score += weights.word;
      } else if (!strictWord && low.includes(t)) {
        hits++;
        score += weights.sub;
      }
    }
    if (qObj.tokens.length > 1 && hits === qObj.tokens.length) score += weights.allMatch;
    return score;
  }

  // Shared 3D model compatibility gate used by searchModels, modelHint validation & bundle verification
  function isModelAllowedForQuery(modelId, rawQuery, isExplicitHint) {
    const raw = normHay(rawQuery);
    if (modelId === 'm3d_waveguide' && /\b(oven|cooker|kitchen)\b/.test(raw)) return false;
    if (modelId === 'm3d_waveguide' && !/\b(waveguide|microwave|te10|hollow|cavity|s-parameter|cutoff)\b/.test(raw)) return false;
    if (modelId === 'm3d_em_wave' && /\bbridge\b/.test(raw)) return false;
    if (modelId === 'm3d_em_wave' && /\b(?:pll|phase[- ]?locked|superhet(?:erodyne)?)\b/.test(raw) && !/\b(?:em\s+wave|electromagnetic\s+wave|maxwell|poynting|polarization)\b/.test(raw)) return false;
    if (modelId === 'm3d_bridge_rect' && /\bfilter\b/.test(raw) && !/\b(bridge|rectif\w*|power\s+supply|ripple|smoothing|full[- ]?wave)\b/.test(raw)) return false;
    if (modelId === 'm3d_rc_filter' && /\b(digital\s+filter|fir|iir|kalman|adaptive\s+filter|active\s+noise|noise[- ]?cancell\w*|anc)\b/.test(raw)) return false;
    if (modelId === 'm3d_heatsink' && !/\b(heatsink|heat\s+sink|to-?220|thermal|dissipation|runaway|cooling|class[- ]?[ab]|power\s+amp\w*|power\s+transistor)\b/.test(raw)) return false;
    if (modelId === 'm3d_sigma_delta_adc' && /\b(?:pcm|sar|flash|dual[- ]?slope)\b/.test(raw) && !/\b(?:sigma[- ]?delta|delta[- ]?sigma)\b/.test(raw)) return false;
    if (modelId === 'm3d_bjt_npn' && /\b(mosfet|cmos|nmos|pmos|jfet|igbt|triode|common[- ]?base|common[- ]?collector|emitter\s+follower|darlington|cascode|push[- ]?pull|class[- ]?[abc]|class[- ]?ab)\b/.test(raw) && !/\b(?:bjt|npn|pnp|common[- ]?emitter|ce\s+amp)\b/.test(raw)) return false;
    if (modelId === 'm3d_mosfet' && /\bjfet\b/.test(raw) && !/\b(mosfet|nmos|pmos|igbt)\b/.test(raw)) return false;
    if (modelId === 'm3d_cmos_inv' && /\b(nand|nor|xor|transmission\s+gate|ttl)\b/.test(raw) && !/\binverter\b/.test(raw)) return false;
    if (modelId === 'm3d_opamp_amp' && /\b(instrumentation|difference\s+amp|subtractor|summing|integrator|differentiator|comparator|precision\s+rectif|peak\s+detector|sample\s+and\s+hold|butterworth|chebyshev|w[ie]{2}n|phase[- ]?shift|noise[- ]?cancell\w*|active\s+noise)\b/.test(raw) && !/\b(?:inverting\s+amp|non[- ]?inverting|schmitt)\b/.test(raw)) return false;
    if (modelId === 'm3d_opamp_amp' && !isExplicitHint && /\bsallen[- ]?key\b/.test(raw) && !/\b(?:inverting\s+amp|non[- ]?inverting|schmitt)\b/.test(raw)) return false;
    if (modelId === 'm3d_pn_junction' && /\b(scr|thyristor|triac|diac|gto|lascr|forward blocking|reverse blocking|forward breakover|breakover|precision\s+rectif\w*)\b/.test(raw) && !/\b(pn junction|diode|zener|schottky|varactor)\b/.test(raw)) return false;
    if (modelId === 'm3d_scr' && /\b(triac|ujt|unijunction|relaxation\s+oscillat)\b/.test(raw) && !/\b(scr|thyristor|diac|gto|lascr|sus|sbs|scs)\b/.test(raw)) return false;
    if (modelId === 'm3d_neural' && /\btransformer\b/.test(raw) && !/\b(ai|neural|deep|attention|llm|gpt|nlp)\b/.test(raw)) return false;
    if (modelId === 'm3d_shm' && /\boscillator\b/.test(raw) && !/\b(mechanical|spring|pendulum|harmonic|shm|mass|damping)\b/.test(raw)) return false;
    return true;
  }

  function tokenMatchRatio(text, qObj) {
    if (!qObj.tokens.length) return 0;
    const low = normHay(text);
    let hits = 0;
    for (let i = 0; i < qObj.tokens.length; i++) {
      const re = qObj.tokenRes && qObj.tokenRes[i];
      if (re ? re.test(low) : new RegExp('\\b' + qObj.tokens[i].replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\b').test(low)) hits++;
    }
    return hits / qObj.tokens.length;
  }

  function searchModels(qObj) {
    const E = W.EDU_3D_ENGINE;
    if (!E || !Array.isArray(E.MODELS)) return [];
    const out = [];
    const phrase = qObj.tokens.join(' ');
    E.MODELS.forEach(function (m) {
      const aliases = MODEL_ALIASES[m.model_id] || [];
      let s = 0;
      s += scoreText(m.name || '', qObj, { phrase: 110, word: 28, sub: 0, allMatch: 60 });
      s += scoreText(m.desc || '', qObj, { phrase: 45, word: 8, sub: 0, allMatch: 20 });
      const phraseNorm = phrase.replace(/-/g, ' ');
      const rawNorm = qObj.raw.replace(/-/g, ' ');
      const exactAliasHits = aliases.filter(function (a) {
        const aNorm = a.replace(/-/g, ' ');
        if (a.includes(' ') || a.includes('-')) return makeTokenRegex(a).test(qObj.raw) || makeTokenRegex(aNorm).test(rawNorm);
        return qObj.tokens.includes(a);
      });
      if (exactAliasHits.length) {
        s += 60 + exactAliasHits.length * 30;
      }
      if (!isModelAllowedForQuery(m.model_id, qObj.raw)) {
        s = 0;
      }
      if (m.model_id === 'm3d_scr' && /\b(scr|thyristor|diac|gto|lascr|forward blocking|reverse blocking|forward conduction|breakover)\b/.test(qObj.raw)) {
        s += 45;
      }
      if (s >= 45) out.push({ model: m, score: s });
    });
    out.sort(function (a, b) { return b.score - a.score; });
    return out.slice(0, 4);
  }

  function detectModeIdxForQuery(modelId, rawQuery) {
    const q = String(rawQuery || '').toLowerCase();
    if (!q || !modelId) return null;
    if (modelId === 'm3d_scr') {
      if (/\breverse\s*block/.test(q)) return 0;
      if (/\bforward\s*block/.test(q)) return 1;
      if (/\bbreakover|\bv_?bo\b/.test(q)) return 3;
      if (/\bforward\s*conduct|\blatch|\bgate\s*(on|trigger|pulse)|\bconduction\b/.test(q)) return 2;
    } else if (modelId === 'm3d_pn_junction') {
      if (/\bzero\s*bias|\bequilibrium\b/.test(q)) return 0;
      if (/\bbreakdown|\bavalanche|\bzener\b/.test(q)) return 3;
      if (/\breverse\s*bias|\breverse\s*block/.test(q)) return 2;
      if (/\bforward\s*bias|\bforward\s*conduct/.test(q)) return 1;
    } else if (modelId === 'm3d_bjt_npn') {
      if (/\bcut[- ]?off\b/.test(q)) return 0;
      if (/\breverse[- ]?active\b/.test(q)) return 3;
      if (/\bsaturation|\bsaturated\b/.test(q)) return 2;
      if (/\bactive\b/.test(q)) return 1;
    } else if (modelId === 'm3d_mosfet') {
      if (/\bcut[- ]?off\b/.test(q)) return 0;
      if (/\blinear|\btriode|\bohmic\b/.test(q)) return 1;
      if (/\bsaturation|\bpinch[- ]?off\b/.test(q)) return 2;
    } else if (modelId === 'm3d_jfet') {
      if (/\bpinch[- ]?off|\bcut[- ]?off\b/.test(q)) return 2;
      if (/\bohmic|\bv_?gs\s*=\s*0\b/.test(q)) return 0;
      if (/\bactive|\bnarrow|\bsqueeze/.test(q)) return 1;
    } else if (modelId === 'm3d_cmos_inv') {
      if (/\binput\s*high|\bhigh\b|\bnmos\s*on|\bvin\s*=\s*1\b/.test(q)) return 1;
      if (/\binput\s*low|\blow\b|\bpmos\s*on|\bvin\s*=\s*0\b/.test(q)) return 0;
    } else if (modelId === 'm3d_si_lattice') {
      if (/\bp[- ]?type|\bboron|\bacceptor\b/.test(q)) return 2;
      if (/\bn[- ]?type|\bphosphorus|\bdonor\b/.test(q)) return 1;
      if (/\bintrinsic|\bpure\b/.test(q)) return 0;
    }
    return null;
  }

  const GENERIC_WORDS = new Set([
    'system', 'systems', 'block', 'blocks', 'unit', 'units', 'type', 'types',
    'basic', 'basics', 'overview', 'introduction', 'intro', 'concept', 'concepts',
    'theory', 'method', 'methods', 'principle', 'principles', 'application', 'applications',
    'advantage', 'advantages', 'disadvantage', 'disadvantages', 'characteristic', 'characteristics',
    'property', 'properties', 'function', 'functions', 'operation', 'analysis', 'design',
    'construction', 'working', 'structure', 'effect', 'law', 'rule', 'mode', 'modes',
    'case', 'cases', 'control', 'process', 'device', 'devices', 'element', 'elements',
    'component', 'components', 'formula', 'equation', 'example', 'problem', 'definition',
    'classification', 'comparison', 'difference', 'between', 'vs', 'versus',
    'equipment', 'tool', 'module', 'section', 'part', 'parts', 'study', 'guide',
    'architecture', 'architectures'
  ]);

  function passesSpecificityGate(titleText, bodyText, qObj) {
    if (!qObj || !qObj.tokens || !qObj.tokens.length) return false;
    const specific = qObj.tokens.filter(function (t) { return !GENERIC_WORDS.has(t); });
    const tLow = normHay(titleText);
    const bLow = normHay(bodyText).replace(/[*_`"'()[\]]+/g, ' ');
    // All-generic query (e.g. "control system"): require full phrase or every token in title
    if (!specific.length) {
      return tokenMatchRatio(tLow, qObj) >= 0.99 || (qObj.phrase.length >= 4 && bLow.includes(qObj.phrase));
    }
    const specRes = specific.map(makeTokenRegex);
    let titleSpecHits = 0;
    let bodyStrongHits = 0;
    for (let i = 0; i < specific.length; i++) {
      const tok = specific[i];
      const re = specRes[i];
      if (re.test(tLow)) {
        titleSpecHits++;
        bodyStrongHits++;
        continue;
      }
      // In body: ignore passing analogies like "works like an *optical radar*"
      const analogyRe = new RegExp('\\b(?:like|similar\\s+to|just\\s+like|acts\\s+as|works\\s+like|compared\\s+to|think\\s+of)\\s+(?:an?|the)?\\s*(?:[a-z0-9-]+\\s+){0,2}' + tok.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\b', 'gi');
      const cleanedBody = bLow.replace(analogyRe, ' ');
      const gRe = new RegExp(re.source, 'g');
      const matches = cleanedBody.match(gRe);
      if (matches && matches.length >= 2) {
        bodyStrongHits++;
      }
    }
    const need = specific.length === 1 ? 1 : Math.ceil(specific.length * 0.66);
    if (titleSpecHits >= need) return true;
    if (qObj.tokens.length >= 2 && qObj.phrase.length >= 4 && (tLow.includes(qObj.phrase) || bLow.includes(qObj.phrase))) return true;
    return bodyStrongHits >= need;
  }

  function getEffectiveObj(qObj) {
    if (!qObj || !qObj.tokens || !qObj.tokens.length) return qObj;
    const specific = qObj.tokens.filter(function (t) { return !GENERIC_WORDS.has(t); });
    if (!specific.length || specific.length === qObj.tokens.length) return qObj;
    return {
      raw: qObj.raw,
      phrase: specific.join(' '),
      tokens: specific,
      tokenRes: specific.map(makeTokenRegex)
    };
  }

  // Declarative cross-topology / subtype exclusivity rules (global guard across
  // searchAll, findLibrarySchematic, and buildCircuitHtml). If the user query
  // explicitly names one subtype (side A) and a candidate title belongs to a
  // mutually exclusive subtype (side B) without matching side A, it is rejected
  // so sibling circuits (e.g. Instrumentation Amp vs Inverting Amp, Maxwell vs
  // Wheatstone DC, Class B vs Class A, Full vs Half Adder, Precision vs Passive
  // Rectifier) never masquerade as each other.
  const TOPIC_SUBTYPE_CONFLICTS = [
    // Op-Amp topologies
    [/\binstrumentation\s+amp\w*\b/, /\b(?:invert\w*|non[- ]?invert\w*|voltage\s+follower|summing|adder|subtractor|difference\s+amp\w*|integrator|differentiator|schmitt|comparator|log\w*\s+amp\w*|antilog\w*|precision\s+rectif\w*)\b/, /\binstrumentation\b/],
    [/\bnon[- ]?invert\w*\b/, /\binverting\b/, /\bnon[- ]?invert\w*\b/],
    [/\binverting\b(?!.*non[- ]?invert)/, /\bnon[- ]?invert\w*\b/, /\binverting\b/],
    [/\b(?:difference\s+amp\w*|differential\s+amp\w*|subtractor)\b/, /\b(?:invert\w*|non[- ]?invert\w*|voltage\s+follower|instrumentation|summing|integrator|differentiator|schmitt|comparator)\b/, /\b(?:difference|differential|subtractor)\b/],
    [/\b(?:summing\s+amp\w*|op[- ]?amp\s+adder|analog\s+adder)\b/, /\b(?:invert\w*|non[- ]?invert\w*|half\s+adder|full\s+adder|binary\s+adder|ripple\s+carry|bcd\s+adder|instrumentation|integrator|differentiator)\b/, /\b(?:summing|analog\s+adder|op[- ]?amp\s+adder)\b/],
    [/\bvoltage\s+follower\b/, /\b(?:invert\w*|instrumentation|summing|integrator|differentiator|adder|subtractor|schmitt)\b/, /\b(?:follower|buffer)\b/],
    [/\bintegrator\b/, /\b(?:differentiator|invert\w*|non[- ]?invert\w*|instrumentation|summing|schmitt|comparator)\b/, /\bintegrator\b/],
    [/\bdifferentiator\b/, /\b(?:integrator|invert\w*|non[- ]?invert\w*|instrumentation|summing|schmitt|comparator)\b/, /\bdifferentiator\b/],
    [/\b(?:log\w*\s+amp\w*|antilog\w*\s+amp\w*)\b/, /\b(?:invert\w*|non[- ]?invert\w*|instrumentation|summing|schmitt|comparator|integrator|differentiator)\b/, /\b(?:log\w*|antilog\w*|exponential)\b/],
    [/\bprecision\s+rectif\w*\b/, /\b(?:half[- ]?wave\s+rectif\w*|full[- ]?wave\s+rectif\w*|bridge\s+rectif\w*|inverting\s+amp\w*|non[- ]?inverting\s+amp\w*)\b/, /\bprecision\b/],
    // BJT / power-amp topologies
    [/\bcommon[- ]?base\b|\bcb\s+amp\w*\b/, /\b(?:common[- ]?emitter|ce\s+amp\w*|common[- ]?collector|cc\s+amp\w*|emitter\s+follower)\b/, /\b(?:common[- ]?base|cb\s+amp\w*)\b/],
    [/\b(?:common[- ]?collector|cc\s+amp\w*|emitter\s+follower)\b/, /\b(?:common[- ]?emitter|ce\s+amp\w*|common[- ]?base|cb\s+amp\w*)\b/, /\b(?:common[- ]?collector|cc\s+amp\w*|emitter\s+follower)\b/],
    [/\bcommon[- ]?emitter\b|\bce\s+amp\w*\b/, /\b(?:common[- ]?base|common[- ]?collector|emitter\s+follower)\b/, /\b(?:common[- ]?emitter|ce\s+amp\w*)\b/],
    [/\bclass[- ]?a\b/, /\bclass[- ]?(?:b|c|ab)\b|\bpush[- ]?pull\b/, /\bclass[- ]?a\b/],
    [/\bclass[- ]?c\b/, /\bclass[- ]?(?:a|b|ab)\b|\bpush[- ]?pull\b/, /\bclass[- ]?c\b/],
    [/\bclass[- ]?b\b|\bpush[- ]?pull\b/, /\bclass[- ]?(?:a|c)\b/, /\b(?:class[- ]?b|push[- ]?pull)\b/],
    // Filter / oscillator topologies
    [/\bsallen[- ]?key\b/, /\b(?:rc\s+(?:low|high)[- ]?pass|passive\s+(?:rc|filter)|constant[- ]?k|inverting\s+amp\w*|non[- ]?inverting\s+amp\w*)\b/, /\bsallen[- ]?key\b/],
    [/\bhigh[- ]?pass\b/, /\b(?:low[- ]?pass|band[- ]?pass|band[- ]?stop|notch)\b/, /\bhigh[- ]?pass\b/],
    [/\blow[- ]?pass\b/, /\b(?:high[- ]?pass|band[- ]?pass|band[- ]?stop|notch)\b/, /\blow[- ]?pass\b/],
    [/\bband[- ]?pass\b/, /\b(?:low[- ]?pass|high[- ]?pass|band[- ]?stop|notch)\b/, /\bband[- ]?pass\b/],
    [/\b(?:band[- ]?stop|notch)\b/, /\b(?:low[- ]?pass|high[- ]?pass|band[- ]?pass)\b/, /\b(?:band[- ]?stop|notch)\b/],
    [/\bw[ie]{2}n\s+(?:bridge|oscillat\w*)\b/, /\b(?:colpitts|hartley|phase[- ]?shift|crystal|555|wheatstone|bridge\s+rectif\w*)\b/, /\bw[ie]{2}n\b/],
    [/\bcolpitts\b/, /\b(?:hartley|w[ie]{2}n|phase[- ]?shift|crystal|555)\b/, /\bcolpitts\b/],
    [/\bhartley\b/, /\b(?:colpitts|w[ie]{2}n|phase[- ]?shift|crystal|555)\b/, /\bhartley\b/],
    // Rectifiers & power converters
    [/\bhalf[- ]?wave\b/, /\b(?:full[- ]?wave|bridge\s+rectif\w*|center[- ]?tap\w*|dipole|antenna)\b/, /\bhalf[- ]?wave\b/],
    [/\bfull[- ]?wave\b/, /\bhalf[- ]?wave\b/, /\bfull[- ]?wave\b/],
    [/\bbuck[- ]?boost\b/, /\b(?:buck\s+converter|boost\s+converter|step[- ]?down\s+chopper|step[- ]?up\s+chopper)\b/, /\bbuck[- ]?boost\b/],
    [/\bboost\b(?!.*buck)/, /\b(?:buck|flyback)\b/, /\bboost\b/],
    [/\bbuck\b(?!.*boost)/, /\b(?:boost|flyback)\b/, /\bbuck\b/],
    // Bridges (measuring vs rectifier)
    [/\bmaxwell\s+bridge\b/, /\b(?:wheatstone\s+dc|precision\s+dc\s+wheatstone|schering|kelvin|hay\s+bridge|w[ie]{2}n|rectif\w*)\b/, /\bmaxwell\b/],
    [/\b(?:schering|kelvin|hay)\s+bridge\b/, /\b(?:wheatstone|maxwell|rectif\w*)\b/, /\b(?:schering|kelvin|hay)\b/],
    [/\bwheatstone\b/, /\b(?:maxwell|schering|kelvin|hay|rectif\w*)\b/, /\bwheatstone\b/],
    // Single-phase vs three-phase rectifiers / converters
    [/\b(?:half[- ]?wave|full[- ]?wave|bridge)\s+rectif\w*\b(?!.*(?:three[- ]?phase|3[- ]?phase|\bm3\b|\bb6\b))/, /\b(?:three[- ]?phase|3[- ]?phase|m3|b6)\b/, /\b(?:single[- ]?phase|1[- ]?phase)\b/],
    // Feedback control system vs feedback amplifier
    [/\b(?:feedback\s+control|control\s+system|control\s+loop|closed[- ]?loop\s+control)\b/, /\bfeedback\s+amplif\w*\b/, /\b(?:control\s+system|control\s+loop|pid)\b/],
    [/\bfeedback\s+amplif\w*\b/, /\b(?:control\s+system|control\s+loop|pid\s+controller)\b/, /\bfeedback\s+amplif\w*\b/],
    // Digital / adaptive / noise-cancellation filters vs analog RC/passive filters
    [/\b(?:digital\s+filter|fir\s+filter|iir\s+filter|adaptive\s+filter|active\s+noise|noise[- ]?cancell\w*)\b/, /\b(?:rc\s+(?:low|high)[- ]?pass|passive\s+(?:rc|filter)|constant[- ]?k|sallen[- ]?key)\b/, /\b(?:digital|fir|iir|adaptive|noise\s+cancell\w*)\b/],
    // Digital logic & sequential subtypes
    [/\bhalf\s+adder\b/, /\bfull\s+adder\b/, /\bhalf\s+adder\b/],
    [/\bfull\s+adder\b/, /\bhalf\s+adder\b/, /\bfull\s+adder\b/],
    [/\b(?:sr|rs)\s+flip[- ]?flop\b/, /\b(?:jk|d|t)\s+flip[- ]?flop\b|\b555\b/, /\b(?:sr|rs)\b/],
    [/\bjk\s+flip[- ]?flop\b/, /\b(?:sr|rs|d|t)\s+flip[- ]?flop\b/, /\bjk\b/],
    [/\b(?:cmos\s+nand|nand\s+gate\s+cmos)\b/, /\b(?:ttl|cmos\s+nor|cmos\s+inverter)\b/, /\bnand\b/],
    [/\bttl\b/, /\b(?:cmos|ecl|nmos|pmos)\b/, /\bttl\b/],
    [/\bmonostable\b/, /\bastable\b/, /\bmonostable\b/],
    [/\bastable\b/, /\bmonostable\b/, /\bastable\b/],
    // ADC subtypes
    [/\b(?:sigma[- ]?delta|delta[- ]?sigma)\b/, /\b(?:sar\s+adc|successive\s+approximation|flash\s+adc|dual[- ]?slope|r[- ]?2r)\b/, /\b(?:sigma[- ]?delta|delta[- ]?sigma)\b/],
    [/\b(?:sar\s+adc|successive\s+approximation)\b/, /\b(?:sigma[- ]?delta|delta[- ]?sigma|flash\s+adc|dual[- ]?slope)\b/, /\b(?:sar|successive)\b/],
    [/\bflash\s+adc\b/, /\b(?:sigma[- ]?delta|delta[- ]?sigma|sar\s+adc|dual[- ]?slope)\b/, /\bflash\b/]
  ];

  function hasSubtypeConflict(queryText, candidateTitle) {
    const qLow = String(queryText || '').toLowerCase();
    const tLow = String(candidateTitle || '').toLowerCase().replace(/non[- ]?invert\w*/g, 'noninverting');
    const qNorm = qLow.replace(/non[- ]?invert\w*/g, 'noninverting');
    if (!qNorm || !tLow) return false;
    for (let i = 0; i < TOPIC_SUBTYPE_CONFLICTS.length; i++) {
      const rule = TOPIC_SUBTYPE_CONFLICTS[i];
      const qHit = rule[0].test(qLow);
      if (!qHit) continue;
      // Avoid matching bare "inverting" inside "noninverting"
      const isInvOnly = (rule[0].source === '\\binverting\\b(?!.*non[- ]?invert)');
      if (isInvOnly && qNorm.includes('noninverting') && !qNorm.replace(/noninverting/g, '').includes('inverting')) continue;
      const candHasWrong = rule[1].test(candidateTitle.toLowerCase());
      const candHasRight = rule[2].test(candidateTitle.toLowerCase());
      if (candHasWrong && !candHasRight) return true;
    }
    return false;
  }

  function searchAll(query) {
    const safeQuery = String(query == null ? '' : query).replace(/\0/g, '').trim().slice(0, MAX_QUERY_LEN);
    const qObj = tokenize(safeQuery);
    const effObj = getEffectiveObj(qObj);
    if (!qObj.tokens.length) {
      return { query: safeQuery, qObj: qObj, topics: [], extras: [], slos: [], models: [], branches: [], totalHits: 0 };
    }

    const intel = getIntel();
    const bd = typeof W.__v13BookData === 'function' ? W.__v13BookData() : (W.BOOK_DATA || {});
    const meta = courseMetaMap();
    const seenTopicKey = new Set();
    const topics = [];

    Object.keys(bd || {}).forEach(function (cid) {
      const course = bd[cid];
      if (!course || typeof course !== 'object') return;
      const cm = meta[cid] || { id: cid, code: cid.toUpperCase(), name: cid.toUpperCase(), branch: 'General', sem: 0 };
      Object.keys(course).forEach(function (uk) {
        const ch = course[uk];
        if (!ch || !Array.isArray(ch.sections)) return;
        const unitIdx = Math.max(0, (parseInt(String(uk).replace(/\D/g, ''), 10) || 1) - 1);
        const uTitle = ch.title || ('Unit ' + (unitIdx + 1));

        ch.sections.forEach(function (sec, si) {
          if (!sec || !sec.title) return;
          const titleHay = cm.name + ' ' + uTitle + ' ' + sec.title;
          const bodyHay = (sec.formula || '') + ' ' + (sec.body || '');
          const allHay = cm.code + ' ' + titleHay + ' ' + bodyHay;
          const ratio = tokenMatchRatio(allHay, effObj);
          const titleRatio = tokenMatchRatio(titleHay, effObj);
          if (effObj.tokens.length === 2 && ratio < 0.99 && titleRatio < 0.99) return;
          if (effObj.tokens.length >= 3 && ratio < 0.66 && titleRatio < 0.66) return;
          if (!passesSpecificityGate(titleHay, bodyHay, qObj)) return;
          if (hasSubtypeConflict(safeQuery, sec.title)) return;

          let s = 0;
          s += scoreText(sec.title, qObj, { phrase: 140, word: 38, sub: 8, allMatch: 80 });
          s += scoreText(cm.code + ' ' + cm.name, qObj, { phrase: 110, word: 28, sub: 5, allMatch: 55 });
          s += scoreText(uTitle, qObj, { phrase: 55, word: 14, sub: 4, allMatch: 25 });
          s += scoreText(sec.formula || '', qObj, { phrase: 50, word: 14, sub: 4, allMatch: 15 });
          s += scoreText(sec.body || '', qObj, { phrase: 38, word: 7, sub: 1, allMatch: 20 });
          s += scoreText((sec.steps || []).join(' '), qObj, { phrase: 24, word: 5, sub: 1, allMatch: 8 });
          s += scoreText(sec.example || '', qObj, { phrase: 18, word: 4, sub: 1, allMatch: 6 });
          if (sec.svgRaw) s += 8;
          if (sec.v11) s += 10;
          if (W.TEXTBOOK_CHAPTERS && W.TEXTBOOK_CHAPTERS[cid] && W.TEXTBOOK_CHAPTERS[cid][uk]) s += 20;
          if (/^complete summary\b/i.test(cleanTopicTitle(sec.title))) s -= 35;
          if (isStubSection(sec)) s -= 180;
          const ownTitleLow = normHay(cleanTopicTitle(sec.title));
          if (effObj.phrase.length >= 4 && ownTitleLow.includes(effObj.phrase)) s += 110;
          else if (effObj.tokens.length >= 2 && tokenMatchRatio(ownTitleLow, effObj) >= 0.85) s += 85;

          // Silently apply learned user feedback & branch affinity boost/demote (only re-rank genuine matches)
          const baseScore = s;
          const fbBoost = Number(intel.topicBoost[cid + ':' + uk] || 0);
          s += Math.max(-45, Math.min(35, fbBoost * 10));
          if (intel.branchScore[cm.branch]) {
            s += Math.min(10, intel.branchScore[cm.branch] * 1.2);
          }

          if (baseScore >= 28 && s >= 28 && ratio > 0) {
            const key = cid + ':' + uk + ':' + si;
            if (!seenTopicKey.has(key)) {
              seenTopicKey.add(key);
              topics.push({
                kind: 'topic',
                sid: cid,
                code: cm.code,
                courseName: cm.name,
                branch: cm.branch,
                sem: cm.sem,
                uk: uk,
                unitIdx: unitIdx,
                unitTitle: uTitle,
                si: si,
                sec: sec,
                ch: ch,
                score: s
              });
            }
          }
        });
      });
    });
    const rawSlug = slugifyTopic(query);
    CURATED_TOPICS.concat(LEARNED_TOPICS).forEach(function (ct) {
      const sec = ct.sec;
      const slugHit = !!(sec.isLearned && sec.learnedSlug && rawSlug && sec.learnedSlug === rawSlug);
      const titleHay = sec.title + ' ' + ct.unitTitle + (sec.isLearned && sec.learnedSlug ? (' ' + sec.learnedSlug.replace(/_/g, ' ')) : '');
      const bodyHay = (sec.formula || '') + ' ' + (sec.body || '');
      const allHay = ct.code + ' ' + ct.courseName + ' ' + titleHay + ' ' + bodyHay;
      const ratio = tokenMatchRatio(allHay, effObj);
      const titleRatio = tokenMatchRatio(titleHay, effObj);
      if (!slugHit) {
        if (effObj.tokens.length === 2 && ratio < 0.99 && titleRatio < 0.99) return;
        if (effObj.tokens.length >= 3 && ratio < 0.66 && titleRatio < 0.66) return;
        if (!passesSpecificityGate(titleHay, bodyHay, qObj)) return;
        if (hasSubtypeConflict(safeQuery, sec.title)) return;
      }
      let s = slugHit ? 190 : 0;
      s += scoreText(sec.title, qObj, { phrase: 160, word: 42, sub: 10, allMatch: 95 });
      s += scoreText(ct.unitTitle, qObj, { phrase: 60, word: 16, sub: 4, allMatch: 25 });
      s += scoreText(sec.formula || '', qObj, { phrase: 45, word: 12, sub: 3, allMatch: 12 });
      s += scoreText(sec.body || '', qObj, { phrase: 38, word: 7, sub: 1, allMatch: 20 });
      if (sec.svgRaw) s += 12;
      const ownCuratedTitle = normHay(cleanTopicTitle(sec.title));
      const queryIsCore = (effObj.phrase.length >= 3 && ownCuratedTitle.startsWith(effObj.phrase)) ||
        (effObj.tokens.length >= 2 && titleRatio >= 0.99) ||
        (ownCuratedTitle.split(/[^a-z0-9]+/).filter(Boolean).length <= 3 && titleRatio >= 0.99);
      if (!sec.isLearned && queryIsCore) s += 120;
      else if (!sec.isLearned && titleRatio >= 0.99) s += 30;
      if (titleRatio >= 0.99) s += 20;
      if (s >= 28 && (slugHit || ratio > 0)) {
        topics.push({
          kind: 'topic',
          sid: ct.sid,
          code: ct.code,
          courseName: ct.courseName,
          branch: ct.branch,
          sem: ct.sem,
          uk: ct.uk,
          unitIdx: ct.unitIdx,
          unitTitle: ct.unitTitle,
          si: 0,
          sec: sec,
          ch: ct.ch,
          score: s
        });
      }
    });
    topics.sort(function (a, b) { return b.score - a.score; });

    const extras = [];
    const tx = W.TEXTBOOK_EXTRAS || {};
    Object.keys(tx).forEach(function (cid) {
      const cm = meta[cid] || { id: cid, code: cid.toUpperCase(), name: cid.toUpperCase(), branch: 'General', sem: 0 };
      Object.keys(tx[cid] || {}).forEach(function (uk) {
        const entry = tx[cid][uk];
        const unitIdx = Math.max(0, (parseInt(String(uk).replace(/\D/g, ''), 10) || 1) - 1);
        (entry.topics || []).forEach(function (tp) {
          const exTitle = cm.code + ' ' + cm.name + ' ' + (tp.t || '');
          const exBody = (tp.d || '') + ' ' + (tp.f || '');
          const exHay = exTitle + ' ' + exBody;
          const exRatio = tokenMatchRatio(exHay, effObj);
          if (effObj.tokens.length >= 2 && exRatio < 0.99) return;
          if (!passesSpecificityGate(exTitle, exBody, qObj)) return;
          let s = 0;
          s += scoreText(tp.t || '', qObj, { phrase: 100, word: 28, sub: 8, allMatch: 40 });
          s += scoreText(tp.d || '', qObj, { phrase: 35, word: 7, sub: 2, allMatch: 12 });
          s += scoreText(tp.f || '', qObj, { phrase: 40, word: 10, sub: 3, allMatch: 10 });
          s += scoreText(cm.code + ' ' + cm.name, qObj, { phrase: 40, word: 10, sub: 3, allMatch: 12 });
          if (s >= 28 && exRatio > 0) {
            extras.push({
              kind: 'extra',
              sid: cid,
              code: cm.code,
              courseName: cm.name,
              branch: cm.branch,
              uk: uk,
              unitIdx: unitIdx,
              ref: entry.ref || 'Standard Textbook',
              topic: tp,
              score: s
            });
          }
        });
      });
    });
    extras.sort(function (a, b) { return b.score - a.score; });

    const slos = [];
    const syl = W.V11_OFFICIAL_SYLLABUS || {};
    Object.keys(syl).forEach(function (cid) {
      const co = syl[cid];
      if (!co || !co.units) return;
      const cm = meta[cid] || { id: cid, code: co.code || cid.toUpperCase(), name: co.name || cid.toUpperCase(), branch: 'EC' };
      Object.keys(co.units).forEach(function (uk) {
        const u = co.units[uk];
        const unitIdx = Math.max(0, (parseInt(String(uk).replace(/\D/g, ''), 10) || 1) - 1);
        (u.slos || []).forEach(function (sl) {
          const text = typeof sl === 'string' ? sl : (sl.text || sl.t || sl.title || '');
          const code = typeof sl === 'string' ? '' : (sl.code || sl.id || '');
          const slHay = text + ' ' + code;
          const slRatio = tokenMatchRatio(slHay, effObj);
          if (effObj.tokens.length >= 2 && slRatio < 0.99) return;
          if (!passesSpecificityGate(slHay, '', qObj)) return;
          const s = scoreText(text + ' ' + code, qObj, { phrase: 80, word: 22, sub: 6, allMatch: 30 });
          if (s >= 28 && slRatio > 0) {
            slos.push({
              kind: 'slo',
              sid: cid,
              code: cm.code,
              courseName: cm.name,
              branch: cm.branch,
              uk: uk,
              unitIdx: unitIdx,
              sloCode: code,
              text: text,
              score: s
            });
          }
        });
      });
    });
    slos.sort(function (a, b) { return b.score - a.score; });

    const models = searchModels(qObj);
    if (topics.length && topics[0].sec && topics[0].sec.modelHint && W.EDU_3D_ENGINE && Array.isArray(W.EDU_3D_ENGINE.MODELS)) {
      const hintId = topics[0].sec.modelHint;
      const hintAllowed = isModelAllowedForQuery(hintId, qObj.raw, true) && !hasSubtypeConflict(safeQuery, topics[0].sec.title);
      const already = models.some(function (x) { return x.model && x.model.model_id === hintId; });
      const found = hintAllowed && !already && W.EDU_3D_ENGINE.MODELS.find(function (m) { return m.model_id === hintId; });
      if (found) models.unshift({ model: found, score: 85 });
    }
    const branchSet = new Set();
    topics.forEach(function (t) { branchSet.add(t.branch); });
    extras.forEach(function (t) { branchSet.add(t.branch); });
    slos.forEach(function (t) { branchSet.add(t.branch); });

    return {
      query: String(query || '').trim(),
      searchId: STATE.searchId || ('srch_0_' + (rawSlug || 'topic')),
      circuitId: STATE.circuitId || ('ckt_0_' + (rawSlug || 'topic')),
      qObj: qObj,
      topics: topics,
      extras: extras.slice(0, 12),
      slos: slos.slice(0, 12),
      models: models,
      branches: Array.from(branchSet),
      totalHits: topics.length + extras.length + slos.length + models.length
    };
  }

  /* ---------------- Passive Telemetry & Implicit Feedback ---------------- */
  let lastSearchTs = 0;
  let lastSearchQ = '';
  let lastDwellStart = 0;
  let lastDwellQ = '';
  let lastDwellSid = '';
  let lastDwellBranch = '';

  function flushDwell() {
    if (!lastDwellStart || !lastDwellQ) return;
    const secs = Math.round((Date.now() - lastDwellStart) / 1000);
    lastDwellStart = 0;
    if (secs >= 20 && secs < 1800) {
      const intel = getIntel();
      intel.events.unshift({ type: 'dwell', q: lastDwellQ, sid: lastDwellSid, branch: lastDwellBranch, val: secs, ts: Date.now() });
      if (lastDwellSid) intel.topicBoost[lastDwellSid] = (intel.topicBoost[lastDwellSid] || 0) + 0.5;
      saveIntel(intel);
    }
  }

  function recordSearch(res) {
    if (!res || !res.query || res.query.length < 2) return;
    const now = Date.now();
    const hour = new Date(now).getHours();
    const primary = res.topics[0] || null;
    const hasSvg = !!(primary && (primary.sec.svgRaw || primary.sec.svg));
    const has3d = res.models.length > 0;
    const reformulated = !!(lastSearchQ && lastSearchQ.toLowerCase() !== res.query.toLowerCase() && (now - lastSearchTs) < 60000);

    const intel = getIntel();
    // Deduplicate immediate duplicate re-renders of the exact same search from lazy branch reload
    const head = intel.searches[0];
    if (head && head.q.toLowerCase() === res.query.toLowerCase() && (now - head.ts) < 15000) {
      head.hits = res.totalHits;
      head.branches = res.branches;
      head.topSid = primary ? primary.sid : '';
      head.topUk = primary ? primary.uk : '';
      head.topTitle = primary ? primary.sec.title : '';
      head.hasSvg = hasSvg;
      head.has3d = has3d;
      saveIntel(intel);
      return;
    }

    // Always keep at most one recent entry per unique query (newest first)
    const qLow = res.query.toLowerCase();
    intel.searches = (intel.searches || []).filter(function (item) {
      return !(item && typeof item.q === 'string' && item.q.toLowerCase() === qLow);
    });

    intel.searches.unshift({
      q: res.query,
      tokens: res.qObj.tokens,
      ts: now,
      hour: hour,
      hits: res.totalHits,
      branches: res.branches,
      topSid: primary ? primary.sid : '',
      topUk: primary ? primary.uk : '',
      topTitle: primary ? primary.sec.title : '',
      hasSvg: hasSvg,
      has3d: has3d,
      reformulatedFrom: reformulated ? lastSearchQ : ''
    });

    res.qObj.tokens.forEach(function (t) {
      if (isSafeKey(t)) intel.keywordScore[t] = (Number(intel.keywordScore[t]) || 0) + 1;
    });
    res.branches.forEach(function (br) {
      if (isSafeKey(br)) intel.branchScore[br] = (Number(intel.branchScore[br]) || 0) + 1;
    });
    saveIntel(intel);

    // Silent auto-feedback gap detection (zero nagging!)
    if (res.totalHits === 0) {
      addGap('missing_topic', res.query, res.query, 'Returned 0 local matches — add topic coverage');
    } else {
      if (reformulated) {
        addGap('reformulated', lastSearchQ, lastSearchQ, 'User quickly refined query to "' + res.query + '" — improve ranking/clarity');
      }
      if (!has3d && /\b(circuit|diode|motor|rectifier|amplifier|transistor|transformer|beam|engine|turbine|pump|cycle|wave|antenna|filter|sensor)\b/i.test(res.query)) {
        addGap('needs_3d', res.query, res.query, 'Searched a physical/circuit topic without a mapped 3D simulation');
      }
    }

    lastSearchTs = now;
    lastSearchQ = res.query;
    lastDwellStart = now;
    lastDwellQ = res.query;
    lastDwellSid = primary ? (primary.sid + ':' + primary.uk) : '';
    lastDwellBranch = primary ? primary.branch : '';
  }

  function recordEvent(type, info) {
    const intel = getIntel();
    const d = info || {};
    intel.events.unshift({
      type: type,
      q: d.q || STATE.query || '',
      sid: d.sid || '',
      branch: d.branch || '',
      val: d.val || 1,
      ts: Date.now()
    });
    if (d.sid && (type === 'open_book' || type === 'open_3d' || type === 'expand_qa')) {
      intel.topicBoost[d.sid] = (intel.topicBoost[d.sid] || 0) + 1;
    }
    if (type === 'ask_ai' && (d.q || STATE.query)) {
      addGap('needs_depth', d.q || STATE.query, d.q || STATE.query, 'User requested Live AI expansion — expand local textbook depth');
    }
    saveIntel(intel);
  }

  /* ---------------- Pattern Analysis Engine ---------------- */
  function analyzePatterns() {
    const intel = getIntel();
    const fb = getFeedback();
    const searches = intel.searches || [];
    const events = intel.events || [];
    const now = Date.now();

    const uniqueQueries = new Set(searches.map(function (s) { return String(s.q || '').toLowerCase(); }));
    const repeatCount = Math.max(0, searches.length - uniqueQueries.size);

    // Top keywords
    const kwRows = Object.keys(intel.keywordScore || {})
      .map(function (k) { return { k: k, n: intel.keywordScore[k] }; })
      .sort(function (a, b) { return b.n - a.n; })
      .slice(0, 6);
    const maxKw = kwRows.length ? kwRows[0].n : 1;

    // Branch split
    const brEntries = Object.keys(intel.branchScore || {})
      .filter(function (b) { return b && b !== 'General'; })
      .map(function (b) { return { b: b, n: intel.branchScore[b] }; })
      .sort(function (a, b) { return b.n - a.n; })
      .slice(0, 4);
    const brTotal = brEntries.reduce(function (acc, x) { return acc + x.n; }, 0) || 1;

    // Active study time window
    let studyRhythm = 'No sessions yet';
    if (searches.length) {
      const buckets = { Morning: 0, Afternoon: 0, Evening: 0, Night: 0 };
      searches.forEach(function (s) {
        const h = typeof s.hour === 'number' ? s.hour : new Date(s.ts || now).getHours();
        if (h >= 5 && h < 12) buckets.Morning++;
        else if (h >= 12 && h < 17) buckets.Afternoon++;
        else if (h >= 17 && h < 22) buckets.Evening++;
        else buckets.Night++;
      });
      const topBucket = Object.keys(buckets).sort(function (a, b) { return buckets[b] - buckets[a]; })[0];
      const windowLbl = {
        Morning: 'Morning learner (05:00–12:00)',
        Afternoon: 'Afternoon learner (12:00–17:00)',
        Evening: 'Evening learner (17:00–22:00)',
        Night: 'Night-owl learner (22:00–05:00)'
      }[topBucket];
      studyRhythm = windowLbl;
    }

    // Learning style inference from implicit actions
    const countEv = function (t) { return events.filter(function (e) { return e.type === t; }).length; };
    const c3d = countEv('open_3d');
    const cBook = countEv('open_book');
    const cQa = countEv('expand_qa');
    const cAi = countEv('ask_ai');
    const cCirc = searches.filter(function (s) { return s.hasSvg; }).length;
    let style = 'Exploring';
    if (searches.length >= 1) {
      if (c3d > 0 && c3d >= cQa) style = '3D Visual Learner';
      else if (cQa > 0 && cQa >= cBook) style = 'Exam Q&A Focused';
      else if (cAi > 0) style = 'Deep-Dive Curious';
      else if (cBook > 0) style = 'Structured Textbook Reader';
      else if (cCirc >= Math.ceil(searches.length * 0.5)) style = 'Circuit & Diagram Focused';
      else style = 'Concept Explorer';
    }

    // Feedback stats
    const helpful = fb.entries.filter(function (e) { return e.rating > 0; }).length;
    const needsMore = fb.entries.filter(function (e) { return e.rating < 0; }).length;
    const zeroHit = searches.filter(function (s) { return s.hits === 0; }).length;
    const reformulations = searches.filter(function (s) { return !!s.reformulatedFrom; }).length;

    // Auto-detected future update backlog (sorted by frequency & recency)
    const upgrades = Object.values(fb.gaps || {})
      .sort(function (a, b) { return (b.count - a.count) || (b.lastTs - a.lastTs); })
      .slice(0, 6);

    return {
      totalSearches: searches.length,
      uniqueTopics: uniqueQueries.size,
      repeatCount: repeatCount,
      keywords: kwRows.map(function (x) { return { k: x.k, n: x.n, pct: Math.round((x.n / maxKw) * 100) }; }),
      branches: brEntries.map(function (x) { return { b: x.b, n: x.n, pct: Math.round((x.n / brTotal) * 100) }; }),
      studyRhythm: studyRhythm,
      style: style,
      helpful: helpful,
      needsMore: needsMore,
      zeroHit: zeroHit,
      reformulations: reformulations,
      upgrades: upgrades,
      recentSearches: searches.slice(0, 5)
    };
  }

  /* ---------------- Personalized Recommendation Engine ---------------- */
  const COLD_START_BY_BRANCH = {
    EC: [
      { q: 'PN Junction Diode', tag: 'Electronics · Diagram + 3D' },
      { q: 'Half-Wave Rectifier', tag: 'Electronics · Circuit + 3D' },
      { q: 'CMOS Fabrication', tag: 'VLSI Design · Diagrams + 3D' },
      { q: 'BJT CE Amplifier', tag: 'Analog Circuits · 3D Model' },
      { q: '8051 Microcontroller', tag: 'Microcontrollers · 3D Model' },
      { q: 'Optical Fiber', tag: 'Communications · Diagram + 3D' }
    ],
    EE: [
      { q: 'Transformer', tag: 'Electrical Machines · Circuit + 3D' },
      { q: 'Three-Phase Power', tag: 'Power Systems · Core Concept' },
      { q: 'Half-Wave Rectifier', tag: 'Power Electronics · Circuit + 3D' },
      { q: 'PN Junction Diode', tag: 'Semiconductors · Diagram + 3D' }
    ],
    ME: [
      { q: 'Carnot Cycle', tag: 'Thermodynamics · Diagram' },
      { q: 'Mohr Circle', tag: 'Mechanics · Diagram' },
      { q: 'Simple Harmonic', tag: 'Physics · 3D Oscillator' },
      { q: 'Transformer', tag: 'Electromagnetics · 3D Model' }
    ],
    CE: [
      { q: 'Mohr Circle', tag: 'Soil & Mechanics · Diagram' },
      { q: 'Limit State Method', tag: 'Structural Design' },
      { q: 'Conjugate Beam', tag: 'Structural Analysis' },
      { q: 'Vector Cross Product', tag: 'Engineering Maths · 3D' }
    ],
    CS: [
      { q: 'Shannon Capacity', tag: 'Networking Core' },
      { q: 'Cache Mapping', tag: 'Computer Architecture' },
      { q: 'AVL Tree', tag: 'Data Structures' },
      { q: 'K-Map', tag: 'Digital Logic · 3D Cube' }
    ],
    AI: [
      { q: 'Neural Network', tag: 'Deep Learning · 3D Model' },
      { q: 'A* Heuristic', tag: 'Search Algorithms' },
      { q: 'Self-Attention', tag: 'Transformers' },
      { q: 'Python Programming', tag: 'Programming Core' }
    ]
  };

  function computeRecommendations() {
    const intel = getIntel();
    const activeBranch = (W.T4_CTX && W.T4_CTX.branch) || 'EC';
    const searches = intel.searches || [];

    if (!searches.length) {
      const pool = COLD_START_BY_BRANCH[activeBranch] || COLD_START_BY_BRANCH.EC;
      return {
        personalized: false,
        note: 'Starter picks — adapts automatically to your searches & feedback.',
        items: pool.slice(0, 6).map(function (it) {
          return { query: it.q, title: it.q, reason: it.tag, badge: areaName(activeBranch) };
        })
      };
    }

    const out = [];
    const seen = new Set();
    const searchedLow = new Set(searches.map(function (s) { return s.q.toLowerCase(); }));
    const pushRec = function (query, title, reason, badge, score) {
      const k = String(query || '').toLowerCase().trim();
      if (!k || seen.has(k)) return;
      seen.add(k);
      out.push({ query: query, title: title || query, reason: reason, badge: badge || areaName(activeBranch), score: score || 0 });
    };

    // 1. Revisit topics searched multiple times (struggle / revision signal)
    const freq = {};
    searches.forEach(function (s) {
      const k = s.q.toLowerCase();
      freq[k] = (freq[k] || { q: s.q, n: 0, title: cleanTopicTitle(s.topTitle || s.q), br: (s.branches && s.branches[0]) || activeBranch });
      freq[k].n += 1;
    });
    Object.values(freq).filter(function (x) { return x.n >= 2; })
      .sort(function (a, b) { return b.n - a.n; })
      .slice(0, 2)
      .forEach(function (x) {
        pushRec(x.q, x.title, 'Revisit · searched ' + x.n + '×', areaName(x.br), 95 + x.n);
      });

    // 2. Next logical topic in the user's most-engaged subject
    const bd = typeof W.__v13BookData === 'function' ? W.__v13BookData() : (W.BOOK_DATA || {});
    const meta = courseMetaMap();
    const recentWithCourse = searches.find(function (s) { return s.topSid && s.topUk; });
    if (recentWithCourse && bd[recentWithCourse.topSid]) {
      const curNum = parseInt(String(recentWithCourse.topUk).replace(/\D/g, ''), 10) || 1;
      const nextUk = 'u' + (curNum + 1);
      const nextCh = bd[recentWithCourse.topSid][nextUk];
      if (nextCh && nextCh.sections && nextCh.sections[0]) {
        const cm = meta[recentWithCourse.topSid] || { name: 'Next Topic', branch: activeBranch };
        const nt = cleanTopicTitle(nextCh.sections[0].title || nextCh.title || '');
        pushRec(nt, nt, 'Next in ' + cleanCourseTitle(cm.name), areaName(cm.branch), 92);
      }
    }

    // 3. Unexplored topics matching the student's strongest keywords & feedback boosts
    const topKeywords = Object.keys(intel.keywordScore || {})
      .sort(function (a, b) { return intel.keywordScore[b] - intel.keywordScore[a]; })
      .slice(0, 4);
    if (topKeywords.length) {
      const topBr = Object.keys(intel.branchScore || {}).sort(function (a, b) { return intel.branchScore[b] - intel.branchScore[a]; })[0] || activeBranch;
      const cands = [];
      Object.keys(bd || {}).forEach(function (cid) {
        const cm = meta[cid];
        if (!cm) return;
        Object.keys(bd[cid] || {}).forEach(function (uk) {
          const ch = bd[cid][uk];
          if (!ch || !Array.isArray(ch.sections)) return;
          ch.sections.slice(0, 2).forEach(function (sec) {
            const cleanT = cleanTopicTitle(sec.title || '');
            if (!cleanT || searchedLow.has(cleanT.toLowerCase())) return;
            const hay = (cleanT + ' ' + (sec.body || '').slice(0, 240)).toLowerCase();
            let sc = 0;
            let hitKw = '';
            topKeywords.forEach(function (kw, idx) {
              if (!kw) return;
              if (makeTokenRegex(kw).test(hay)) {
                sc += (20 - idx * 3);
                if (!hitKw) hitKw = kw;
              }
            });
            if (cm.branch === topBr) sc += 8;
            if (sec.svgRaw) sc += 6;
            const boost = Number(intel.topicBoost[cid + ':' + uk] || 0);
            if (boost < 0) sc -= 20;
            if (sc >= 14) {
              cands.push({ q: cleanT, title: cleanT, reason: 'Because you searched “' + hitKw + '”', badge: areaName(cm.branch), score: sc });
            }
          });
        });
      });
      cands.sort(function (a, b) { return b.score - a.score; });
      cands.slice(0, 3).forEach(function (c) { pushRec(c.q, c.title, c.reason, c.badge, c.score); });
    }

    // 4. Fill remaining slots with high-yield unexplored 3D/circuit picks
    const branchPool = COLD_START_BY_BRANCH[activeBranch] || COLD_START_BY_BRANCH.EC;
    branchPool.forEach(function (it) {
      if (out.length < 6 && !searchedLow.has(it.q.toLowerCase())) {
        pushRec(it.q, it.q, it.tag, areaName(activeBranch), 10);
      }
    });

    return {
      personalized: true,
      note: 'Adapted from your ' + searches.length + ' search' + (searches.length === 1 ? '' : 'es') + ' & silent feedback — stored locally on this device.',
      items: out.slice(0, 6)
    };
  }

  /* ---------------- Studio state ---------------- */
  const STATE = {
    query: '',
    searchSeq: 0,
    searchId: '',
    circuitId: '',
    results: null,
    activeTopicIdx: 0,
    activeModelId: '',
    aiText: '',
    aiSource: '',
    aiLoading: false,
    autoLearnLoading: false,
    autoLearnStatus: '',
    autoLearnError: '',
    autoLearnTried: Object.create(null),
    loadingAllBranches: false,
    branchesLoaded: false,
    fbGiven: {}   // { 'query|sid': { rating, tag } }
  };
  const _pending3dTimers = Object.create(null);
  const _activeStageIds = Object.create(null);
  let _pendingBranchCb = null;
  let _pendingBranchSeq = 0;

  function makeSearchContext(query) {
    STATE.searchSeq += 1;
    const slug = slugifyTopic(query) || 'topic';
    const seq = STATE.searchSeq;
    const sid = 'srch_' + seq + '_' + slug.slice(0, 32);
    const cid = 'ckt_' + seq + '_' + slug.slice(0, 32);
    return { seq: seq, searchId: sid, circuitId: cid, slug: slug };
  }

  function clearTargetRuntime(targetId) {
    const tid = targetId || 'tsInlineResults';
    if (_pending3dTimers[tid]) {
      clearTimeout(_pending3dTimers[tid]);
      delete _pending3dTimers[tid];
    }
    const prevStage = _activeStageIds[tid];
    if (prevStage && W.EDU_3D_ENGINE && typeof W.EDU_3D_ENGINE.dispose === 'function') {
      try { W.EDU_3D_ENGINE.dispose(prevStage); } catch (_) {}
    }
    delete _activeStageIds[tid];
    if (W.EDU_3D_ENGINE && typeof W.EDU_3D_ENGINE.disposeByPrefix === 'function') {
      try { W.EDU_3D_ENGINE.disposeByPrefix('ts3dStage_' + String(tid).replace(/[^a-zA-Z0-9_]/g, '') + '_'); } catch (_) {}
    }
    const host = document.getElementById(tid);
    if (host && typeof W.v21Cleanup === 'function') {
      try { W.v21Cleanup(host); } catch (_) {}
    }
  }

  function abortPendingAsync() {
    cancelAiReveal();
    if (_autoLearnAbort) {
      try { _autoLearnAbort.abort(); } catch (_) {}
      _autoLearnAbort = null;
    }
    _pendingBranchCb = null;
    _pendingBranchSeq = 0;
  }

  /* Strict keyword map to existing crisp vector schematics in V13_CIRCUITS (87), V12_CIRCUITS (23) & V11_SVGS (16) */
  const LIBRARY_SCHEMATICS = [
    [/\b(?:sigma[- ]?delta|delta[- ]?sigma)\b/i, 'v13', 'ckt_sigma_delta_adc', 'Sigma-Delta (ΔΣ) Analog-to-Digital Converter & Noise-Shaping Spectrum'],
    [/\b(?:antilogarithmic|antilog)\s*(?:amp|amplifier)\b/i, 'v13', 'ckt_antilog_amp', 'Op-Amp Antilogarithmic (Exponential) Amplifier'],
    [/\b(?:logarithmic|log)\s*(?:amp|amplifier)\b/i, 'v13', 'ckt_log_amp', 'Op-Amp Logarithmic Amplifier (Diode & BJT Transdiode)'],
    [/\b(?:otdr|ofc system|fiber link|optical time domain|fusion splice)\b/i, 'v13', 'ckt_ofc_otdr', 'OFC System Block Diagram & OTDR Backscatter Trace'],
    [/\bl293d\b|\bh[- ]?bridge\s*(?:motor|driver|dc)?\b/i, 'v13', 'ckt_l293d_hbridge', 'L293D H-Bridge Bidirectional DC Motor Driver & Truth Table'],
    [/\bschmitt\s*trigger\b/i, 'v13', 'ckt_schmitt_hyst', 'Op-Amp Schmitt Trigger & Hysteresis Transfer Curve'],
    [/\bhartley\b/i, 'v13', 'ckt_hartley_osc', 'Hartley RF LC Oscillator (Tapped Inductor Tank)'],
    [/\bcolpitts\b/i, 'v13', 'ckt_colpitts_osc', 'Colpitts RF LC Oscillator (Split-Capacitor Tank)'],
    [/\bboost\s*converter\b|\bstep[- ]?up\s*dc/i, 'v13', 'ckt_boost_conv', 'Boost (Step-Up) Switch-Mode DC–DC Converter'],
    [/\bdifferential\s*amplifier\b/i, 'v13', 'ckt_diff_amp', 'Dual-Input Balanced BJT Differential Amplifier'],
    [/\b7805\b|\blm7805\b/i, 'v13', 'ckt_7805_reg', 'IC 7805 Linear +5 V Regulated DC Power Supply'],
    [/\b(?:single[- ]phase\s*inverter|full[- ]bridge\s*inverter|h[- ]bridge\s*inverter|dc[- ]to[- ]ac\s*inverter|power\s*inverter)\b/i, 'v13', 'ckt_hbridge_inv', 'Single-Phase Full-Bridge (H-Bridge) DC→AC Inverter'],
    [/\bam\s*modulat|\bamplitude\s*modulat/i, 'v13', 'ckt_am_modulator', 'AM Amplitude Modulator & Envelope Waveform'],
    [/\bopto[- ]?coupler\b|\bpc817\b/i, 'v13', 'ckt_optocoupler_relay', 'PC817 Optocoupler Galvanically Isolated Relay Driver'],
    [/\blcd\s*interfac/i, 'v12', 'ckt_8051_lcd_stepper', '8051 Interfacing — 16×2 LCD & ULN2003 Stepper Motor'],
    [/\b(?:cw radar|mti radar|doppler radar|moving target indicator|delay line canceller|fmcw)\b/i, 'v13', 'ckt_cw_mti_radar', 'CW Doppler & MTI Radar Block Diagram'],
    [/\b(?:pid control|pid controller|proportional integral|tuning ziegler)\b/i, 'v13', 'ckt_pid_controller', 'Closed-Loop PID Controller Block Diagram & Step Response'],
    [/\b(?:pll|phase[- ]?locked loop|vco|phase detector)\b/i, 'v13', 'ckt_pll_block', 'Phase-Locked Loop (PLL) Block Diagram'],
    [/\b(?:r[- ]?2r|sar\s+adc|flash\s+adc|successive\s+approximation|binary[- ]?weighted\s+dac)\b/i, 'v13', 'ckt_adc_dac', '4-Bit R-2R Ladder DAC & Successive Approximation (SAR) ADC'],
    [/\b(?:flip[- ]?flop timing|setup time|hold time|d[- ]?flip[- ]?flop|jk[- ]?flip[- ]?flop|timing diagram)\b/i, 'v13', 'ckt_flipflop_timing', 'D & JK Flip-Flop Logic Timing & Edge-Trigger Diagrams'],
    [/\b(?:ujt|unijunction|relaxation oscillator|intrinsic standoff)\b/i, 'v13', 'ckt_ujt_relaxation', 'UJT Relaxation Oscillator Schematic & Waveforms'],
    [/\b(?:induction motor|dc motor|ac motor|squirrel cage|shunt motor|slip speed|torque[- ]?slip)\b/i, 'v13', 'ckt_motor_dc_ac', 'DC Shunt Motor & 3-Phase Induction Motor Torque–Slip Curve'],
    [/\b(?:8085|8085 architecture|8085 pinout|ale latch|ad0[- ]?ad7|flag register 8085)\b/i, 'v13', 'ckt_8085_arch', '8085 Microprocessor Internal Architecture Block Diagram'],
    [/\b(?:bode plot|nyquist plot|gain margin|phase margin|stability margin|frequency response plot)\b/i, 'v13', 'ckt_bode_nyquist', 'Bode Magnitude/Phase Plot (GM & PM) & Nyquist Contour'],
    [/\b(?:pcb stackup|pcb layout|fr-4|gerber|soldermask|microstrip|via drill)\b/i, 'v13', 'ckt_pcb_stackup', '4-Layer PCB Stackup, Traces, Pads & Plated Through-Via'],
    [/\bw[ie]{2}n\s*(?:bridge\s*)?osc|\bw[ie]{2}n\s*bridge\b/i, 'v13', 'ckt_wien_osc', 'Wien Bridge Sine-Wave Oscillator (Lead-Lag RC)'],
    [/\bsallen[- ]?key/i, 'v13', 'ckt_sallen_key', 'Sallen-Key 2nd-Order Active Low-Pass Filter'],
    [/\b(?:constant[- ]?k|passive filter)\b/i, 'v13', 'ckt_passive_filters', 'Passive Constant-k Low-Pass, High-Pass & Band-Pass Filters'],
    [/\b(?:rc charging|rc discharging|time constant|rc transient)\b/i, 'v13', 'ckt_rc_charging', 'RC Charging & Discharging Circuit'],
    [/\b(?:step[- ]?down transformer|transformer)\b/i, 'v13', 'ckt_transformer_ideal', 'Single-Phase Two-Winding Step-Down Transformer'],
    [/\b(?:cmos inverter|cmos vtc|cmos logic)\b/i, 'v11', 'cmos_inverter', 'CMOS Inverter Schematic & VTC Transfer Curve'],
    [/\b(?:stick diagram|cmos stick|lambda rule)\b/i, 'v13', 'ckt_cmos_stick', 'CMOS Inverter Stick Diagram'],
    [/\b(?:cmos nand|nand gate cmos)\b/i, 'v13', 'ckt_cmos_nand', 'CMOS NAND Gate Schematic'],
    [/\b(?:mosfet|nmos|pmos)\b/i, 'v13', 'ckt_mosfet_enh', 'N-Channel Enhancement MOSFET — Symbol, Cross-Section & Modes'],
    [/\b(?:jfet|pinch[- ]?off|drain characteristics)\b/i, 'v13', 'ckt_jfet_chars', 'N-Channel JFET Self-Bias & Drain Characteristics'],
    [/\b(?:555|ic 555|astable multivibrator)\b/i, 'v13', 'ckt_555_astable', 'IC 555 Astable Multivibrator Schematic'],
    [/\b(?:741|ic 741|op[- ]?amp pinout)\b/i, 'v11', 'opamp_741', 'IC 741 Op-Amp Pinout & Symbol'],
    [/\b(?:instrumentation amplifier|3[- ]op[- ]amp)\b/i, 'v13', 'ckt_opamp_inst', '3-Op-Amp Instrumentation Amplifier'],
    [/\b(?:schmitt trigger|op[- ]?amp multivibrators?)\b/i, 'v13', 'ckt_opamp_multivib', 'Op-Amp Astable & Schmitt Trigger'],
    [/\b(?:zener)\b/i, 'v13', 'ckt_zener_regulator', 'Zener Diode Voltage Regulator Schematic'],
    [/\b(?:bridge rectifier)\b/i, 'v13', 'ckt_bridge_filter', 'Full-Wave Bridge Rectifier with Capacitor Filter'],
    [/\b(?:clipper|clamper|wave shaping)\b/i, 'v13', 'ckt_half_wave_clamp', 'Diode Clipper & Clamper Wave-Shaping Circuits'],
    [/\b(?:class[- ]?b|push[- ]?pull)\b/i, 'v13', 'ckt_class_b_pushpull', 'Class-B Push-Pull Power Amplifier'],
    [/\bmaxwell\s+bridge\b/i, 'v12', 'ckt_wheatstone_maxwell', 'Wheatstone DC Bridge & Maxwell AC Inductance Bridge'],
    [/\bwheatstone\b/i, 'v13', 'ckt_wheatstone_dc', 'Precision DC Wheatstone Bridge'],
    [/\b(?:rlc resonance|series rlc|q[- ]?factor)\b/i, 'v11', 'rlc_resonance', 'Series RLC Resonance Curve & Bandwidth'],
    [/\b(?:kcl|kvl|star[- ]?delta|kirchhoff)\b/i, 'v13', 'ckt_kvl_kcl_stardelta', 'KCL Node, KVL Loop & Star–Delta Transform'],
    [/\b(?:voltage divider|thevenin)\b/i, 'v13', 'ckt_voltage_divider_thevenin', 'Voltage Divider & Thevenin Equivalent'],
    [/\b(?:relay|flyback diode)\b/i, 'v13', 'ckt_relay_flyback', 'SPDT Relay Driver with Flyback Diode'],
    [/\b(?:superheterodyne|superhet)\b/i, 'v11', 'superhet_rx', 'Superheterodyne Receiver Block Diagram'],
    [/\b(?:am vs fm|amplitude modulation|frequency modulation|why modulation|am modulation|fm modulation)\b/i, 'v11', 'am_fm_wave', 'AM vs FM Modulated Waveforms'],
    [/\b(?:series circuit|parallel circuit|series and parallel)\b/i, 'v13', 'ckt_resistor_series_par', 'Resistor Series, Parallel & Voltage Divider Networks'],
    [/\b(?:ask|fsk|bpsk|digital modulation)\b/i, 'v13', 'ckt_digital_mod', 'Digital Modulation — ASK, FSK & BPSK'],
    [/\b(?:optical fiber|optical fibre|fiber optic|total internal reflection)\b/i, 'v11', 'optical_fiber', 'Optical Fiber Total Internal Reflection Path'],
    [/\b(?:waveguide|te10)\b/i, 'v11', 'waveguide_te10', 'Rectangular Waveguide TE₁₀ Field Distribution'],
    [/\b(?:transmission line|smith chart|characteristic impedance)\b/i, 'v13', 'ckt_tx_line_rlgc', 'Two-Wire Transmission Line Equivalent (RLGC)'],
    [/\b(?:8051)\b/i, 'v13', 'ckt_8051_min', '8051 Microcontroller Minimum System Schematic'],
    [/\b(?:8255|ppi)\b/i, 'v11', 'ppi_8255', '8255A PPI Architecture'],
    [/\b(?:8251|usart)\b/i, 'v11', 'usart_8251', '8251 USART Serial Interface'],
    [/\b(?:8257|dma controller)\b/i, 'v11', 'dma_8257', '8257 DMA Controller'],
    [/\b(?:osi 7|osi layer|iso[- ]?osi)\b/i, 'v11', 'osi_layers', 'ISO–OSI 7-Layer Reference Model'],
    [/\b(?:tcp\/ip|encapsulation)\b/i, 'v13', 'ckt_osi_tcpip', 'TCP/IP 4-Layer Suite & Header Stack'],
    [/\b(?:full adder)\b/i, 'v13', 'ckt_full_adder', 'Full Adder Logic Schematic'],
    [/\b(?:ripple counter)\b/i, 'v13', 'ckt_ripple_counter', 'Ripple Counter Schematic'],
    [/\b(?:4:1 mux|multiplexer)\b/i, 'v13', 'ckt_mux_4to1', '4:1 Multiplexer Logic Gate Realization'],
    [/\b(?:jk flip|shift register|siso)\b/i, 'v13', 'ckt_jk_shiftreg', 'JK Flip-Flop & Shift Register'],
    [/\b(?:thyristor family|diac|triac|sus|sbs|scs|lascr)\b/i, 'v13', 'ckt_thyristor_family', 'Thyristor Family Symbols — DIAC, TRIAC, SUS, SBS, SCS & LASCR'],
    [/\b(?:scr|silicon controlled rectifier|controlled rectifier)\b/i, 'v13', 'ckt_scr_rectifier', 'SCR Controlled Rectifier Schematic'],
    [/\b(?:buck converter|solar buck|step[- ]?down chopper|dc chopper)\b/i, 'v13', 'ckt_solar_buck', 'Solar Buck DC–DC Converter / Step-Down Chopper'],
    [/\b(?:plc|ladder logic)\b/i, 'v13', 'ckt_plc_ladder', 'PLC Start/Stop Seal-In Ladder Logic'],
    [/\b(?:neural network|perceptron|activation function)\b/i, 'v13', 'ckt_ml_perceptron', 'Artificial Neuron (Perceptron) & Activation'],
    [/\b(?:fourier series|odd harmonics)\b/i, 'v13', 'ckt_fourier_sq', 'Fourier Series Synthesis of Square Wave'],
    [/\b(?:pmmc|moving[- ]?coil|d.arsonval)\b/i, 'v11', 'pmmc_meter', 'PMMC Moving-Coil Meter Construction'],
    [/\b(?:cellular|frequency reuse)\b/i, 'v13', 'ckt_cellular_cluster', 'Cellular 7-Cell Frequency Reuse Cluster'],
    [/\b(?:energy band|band gap)\b/i, 'v13', 'ckt_energy_bands', 'Energy Band Diagrams — Conductor / Semiconductor / Insulator'],
    [/\b(?:radar|duplexer|pulsed radar)\b/i, 'v12', 'ckt_radar_block', 'Pulsed Radar System & Duplexer T/R Architecture'],
    [/\b(?:am detector|envelope detector|am demodulat)\b/i, 'v12', 'ckt_am_detector', 'AM Diode Envelope Detector (Linear Demodulator)'],
    [/\b(?:fm discriminator|if channel|superhet(?:erodyne)? mixer)\b/i, 'v12', 'ckt_superhet_mixer', 'FM Discriminator & Superheterodyne IF Channel Strip'],
    [/\b(?:radio wave propagation|sky wave|ground wave|space wave|ionospher)\b/i, 'v12', 'ckt_wave_prop', 'Radio Wave Propagation — Ground, Sky & Space Waves'],
    [/\b(?:rc phase[- ]?shift|phase[- ]?shift oscillator|barkhausen)\b/i, 'v12', 'ckt_rc_oscillator', 'RC Phase-Shift Oscillator (Barkhausen Criterion)'],
    [/\b(?:inverting amplifier|non[- ]?inverting amplifier)\b/i, 'v12', 'ckt_opamp_configs', 'IC 741 Op-Amp: Inverting & Non-Inverting Amplifiers'],
    [/\b(?:negative feedback topolog|voltage[- ]series|current[- ]shunt|feedback amplifier)\b/i, 'v12', 'ckt_feedback_4', 'Four Negative Feedback Amplifier Topologies'],
    [/\b(?:ce amplifier|common[- ]?emitter amplifier|single[- ]stage bjt)\b/i, 'v12', 'ckt_ce_amplifier', 'Single-Stage BJT Common-Emitter (CE) Amplifier'],
    [/\b(?:universal nand|nand gate realization|universal gate)\b/i, 'v12', 'ckt_nand_universal', 'Universal NAND Gate Realization (NOT, AND, OR, XOR)'],
    [/\b(?:fpga|clb|4[- ]?input lut|look[- ]?up table)\b/i, 'v12', 'ckt_vlsi_fpga_lut', 'FPGA Configurable Logic Block (CLB) & 4-Input LUT'],
    [/\b(?:verilog|asic flow|fpga design flow|hdl)\b/i, 'v12', 'ckt_verilog_flow', 'VLSI Digital ASIC / FPGA Design Flow using Verilog HDL'],
    [/\b(?:closed[- ]?loop control|control system block|feedback control)\b/i, 'v12', 'ckt_control_loop', 'Closed-Loop Negative Feedback Control System Block Diagram'],
    [/\b(?:convolution|lti system|elementary signal)\b/i, 'v12', 'ckt_signals_conv', 'LTI System Convolution & Standard Elementary Signals'],
    [/\b(?:8255.*interfac|port a led)\b/i, 'v12', 'ckt_8255_interface', '8255A PPI Interfacing — Port A LEDs & Port B Switches'],
    [/\b(?:8051.*(?:lcd|stepper)|hd44780|uln2003)\b/i, 'v12', 'ckt_8051_lcd_stepper', '8051 Interfacing — 16×2 LCD & ULN2003 Stepper Motor'],
    [/\b(?:hc[- ]?sr04|ultrasonic|relay iot)\b/i, 'v12', 'ckt_iot_hcsr04', 'ESP32 / MCU + HC-SR04 Ultrasonic & Relay IoT Driver'],
    [/\b(?:iot architecture|5[- ]?layer iot|internet of things)\b/i, 'v12', 'ckt_iot_5layer', '5-Layer Internet of Things (IoT) Architecture Stack'],
    [/\b(?:trigonometric curve|unit circle)\b/i, 'v12', 'ckt_math_trig', 'Standard Trigonometric Curves — sin(θ), cos(θ) & Unit Circle'],
    [/\b(?:conic section|ellipse|parabola|hyperbola|eccentricity)\b/i, 'v12', 'ckt_math_conics', 'Conic Sections — Circle, Ellipse, Parabola & Hyperbola'],
    [/\b(?:definite integral|tangent slope)\b/i, 'v12', 'ckt_diff_integral', 'Calculus Visual — Derivative (Tangent Slope) vs Definite Integral'],
    [/\b(?:control[- ]?flow|if[- ]?else|while loop|do[- ]?while|for loop)\b/i, 'v12', 'ckt_c_loop_flow', 'C Programming Control-Flow Diagrams (if-else, while, for, do-while)'],
    [/\b(?:break[- ]?even)\b/i, 'v12', 'ckt_mgmt_breakeven', 'Break-Even Analysis Chart (Fixed Cost, Variable Cost & Revenue)'],
    [/\b(?:parallelogram law|vector addition|dot product|cross product)\b/i, 'v12', 'ckt_physics_vectors', 'Parallelogram Law of Vector Addition & Dot/Cross Products'],
    [/\b(?:faraday.*lenz|electromagnetic induction|fleming)\b/i, 'v12', 'ckt_physics_ohm_wheat', 'Faraday & Lenz Electromagnetic Induction + Fleming Rules'],
    [/\b(?:series rlc|rlc ac circuit|impedance triangle)\b/i, 'v12', 'ckt_rlc_series', 'Series RLC AC Circuit & Impedance / Phase Triangle'],
    [/\b(?:wheatstone.*maxwell|maxwell.*bridge)\b/i, 'v12', 'ckt_wheatstone_maxwell', 'Wheatstone DC Bridge & Maxwell AC Inductance Bridge']
  ];

  /* ---------------- Honest Diagram & Topic Classification + Bundle Validation ---------------- */
  const BLOCK_DIAGRAM_IDS = new Set([
    'ckt_ofc_otdr', 'ckt_cw_mti_radar', 'ckt_pid_controller', 'ckt_pll_block',
    'ckt_8085_arch', 'superhet_rx', 'ppi_8255', 'osi_layers', 'ckt_osi_tcpip',
    'ckt_radar_block', 'ckt_control_loop', 'ckt_iot_5layer', 'ckt_sigma_delta_adc',
    'ts_sigma_delta_adc', 'usart_8251', 'dma_8257', 'ckt_8255_interface', 'ckt_iot_hcsr04', 'ckt_8051_lcd_stepper'
  ]);
  const CHART_OR_CONCEPT_IDS = new Set([
    'ckt_motor_dc_ac', 'ckt_bode_nyquist', 'rlc_resonance', 'am_fm_wave',
    'waveguide_te10', 'ckt_fourier_sq', 'ckt_cellular_cluster', 'ckt_energy_bands',
    'ckt_wave_prop', 'ckt_signals_conv', 'ckt_math_trig', 'ckt_math_conics',
    'ckt_diff_integral', 'ckt_mgmt_breakeven', 'ckt_physics_vectors',
    'ckt_physics_ohm_wheat', 'ckt_flipflop_timing', 'ckt_ml_perceptron', 'ckt_digital_mod'
  ]);
  const FLOW_IDS = new Set(['ckt_verilog_flow', 'ckt_c_loop_flow', 'ckt_plc_ladder']);
  const SYMBOL_IDS = new Set(['ckt_thyristor_family']);
  const LAYOUT_IDS = new Set(['ckt_cmos_stick', 'ckt_pcb_stackup']);

  function classifyDiagramType(entryId, caption, svgRaw, sec) {
    const id = String(entryId || '');
    const cap = String(caption || '');
    const svg = String(svgRaw || '');
    const isLearned = !!(sec && sec.isLearned);
    const metaType = sec && sec.diagramType ? String(sec.diagramType) : '';

    if (isLearned) {
      if (metaType === 'verified_schematic' && !/Conceptual|Auto-Generated/i.test(svg)) {
        return { kind: 'schematic', badge: 'Schematic Diagram', isSchematic: true, note: '' };
      }
      return {
        kind: 'conceptual_block',
        badge: 'Conceptual Block Diagram',
        isSchematic: false,
        note: (sec && sec.needsInfo) || 'Auto-generated conceptual block flow — not a complete component-level electrical schematic. Verify exact architecture, pinouts, and component values before building.'
      };
    }
    if (SYMBOL_IDS.has(id) || /\bsymbols?\b/i.test(cap) && !/\bschematic\b/i.test(cap)) {
      return { kind: 'symbol_reference', badge: 'Symbol Reference', isSchematic: false, note: 'Standard device symbols and terminal conventions — not a full biased application circuit.' };
    }
    if (FLOW_IDS.has(id) || /\b(?:design flow|control-flow|ladder logic)\b/i.test(cap)) {
      return { kind: 'design_flow', badge: 'Flowchart / Design Flow', isSchematic: false, note: 'Process/logic flow representation — not a discrete component schematic.' };
    }
    if (LAYOUT_IDS.has(id) || /\b(?:stick diagram|pcb stackup)\b/i.test(cap)) {
      return { kind: 'layout', badge: 'Physical / Layout Diagram', isSchematic: false, note: 'Cross-section / physical layout view rather than a node-by-node electrical schematic.' };
    }
    if (BLOCK_DIAGRAM_IDS.has(id) || /\b(?:block diagram|architecture|reference model|layer suite|layer stack|5-layer|noise-shaping spectrum)\b/i.test(cap)) {
      return {
        kind: 'block_diagram',
        badge: 'Conceptual Block Diagram',
        isSchematic: false,
        note: 'System/block-level architecture showing signal flow and functional stages — not a complete component-level electrical schematic.'
      };
    }
    if (CHART_OR_CONCEPT_IDS.has(id) || /\b(?:curve|plot|break-even|wave propagation|energy band|fourier|frequency reuse|field distribution|convolution|trigonometric|conic|calculus|vector addition|modulated waveforms?|digital modulation|timing diagram|perceptron)\b/i.test(cap)) {
      return { kind: 'reference_chart', badge: 'Diagram & Characteristics', isSchematic: false, note: 'Analytical plot, waveform, or conceptual engineering diagram — not a complete wired schematic.' };
    }
    if (svg && /Conceptual Block Diagram|Conceptual Overview|Auto-Generated from Reference/i.test(svg)) {
      return { kind: 'conceptual_block', badge: 'Conceptual Block Diagram', isSchematic: false, note: 'Conceptual block flow only — not a complete electrical schematic.' };
    }
    return {
      kind: 'schematic',
      badge: entryId ? 'Vector Schematic' : 'Schematic Diagram',
      isSchematic: true,
      note: ''
    };
  }

  // Declarative family & system classification rules (shared across all queries)
  const TOPIC_FAMILY_RULES = [
    {
      re: /\bastable\s+multivibrator\b|\bmultivibrator\b/,
      specificRe: /\b(555|ne555|lm555|ic\s*555|bjt|transistor|op[- ]?amp|cmos|schmitt)\b/,
      alternatives: 'IC 555 timer, two-transistor BJT astable, or op-amp relaxation oscillator',
      needsInfo: 'Specify whether you want the IC 555 timer, BJT cross-coupled, or op-amp implementation.'
    },
    {
      re: /\boscillators?\b/,
      specificRe: /\b(w[ie]{2}n|hartley|colpitts|clapp|crystal|phase[- ]?shift|rc\s+osc|lc\s+osc|ujt|relaxation|ring|555|armstrong)\b/,
      alternatives: 'Wien Bridge, RC Phase-Shift, Hartley (LC), Colpitts (LC), Crystal, or Relaxation oscillators',
      needsInfo: 'Specify frequency range (audio vs RF), waveform (sine vs square), and topology (RC, LC, or crystal).'
    },
    {
      re: /\brectifiers?\b/,
      specificRe: /\b(half[- ]?wave|full[- ]?wave|bridge|center[- ]?tap|precision|controlled|scr|three[- ]?phase|3[- ]?phase)\b/,
      alternatives: 'Half-wave, Center-tap full-wave, Single-phase diode bridge, Controlled (SCR), or 3-phase bridge',
      needsInfo: 'Specify single-phase vs 3-phase, uncontrolled diode vs SCR controlled, and filter requirement.'
    },
    {
      re: /\bfilters?\b/,
      specificRe: /\b(low[- ]?pass|high[- ]?pass|band[- ]?pass|band[- ]?stop|notch|sallen[- ]?key|butterworth|chebyshev|bessel|constant[- ]?k|rc\s+filter|rlc|active|passive|digital|fir|iir|kalman|adaptive|pi\s+filter)\b/,
      alternatives: 'Passive RC/RLC/LC, Active Op-Amp (Sallen-Key, Butterworth, Chebyshev), or Digital DSP (FIR/IIR)',
      needsInfo: 'Specify analog vs digital, pass/stop band type (LPF/HPF/BPF/Notch), order, and cutoff frequency.'
    },
    {
      re: /\bamplifiers?\b/,
      specificRe: /\b(inverting|non[- ]?inverting|instrumentation|differential|difference|summing|log\w*|antilog\w*|common[- ]?emitter|\bce\b|common[- ]?base|\bcb\b|common[- ]?collector|\bcc\b|emitter\s+follower|class[- ]?[abcd]|class[- ]?ab|push[- ]?pull|cascode|darlington|operational|op[- ]?amp|audio)\b/,
      alternatives: 'Op-amp (inverting, non-inverting, differential, instrumentation), BJT (CE/CB/CC), FET, or Power (Class A/B/AB/D)',
      needsInfo: 'Specify active device (op-amp, BJT, MOSFET), topology, target gain/bandwidth, and load power.'
    },
    {
      re: /\bvoltage\s+regulators?\b/,
      specificRe: /\b(7805|7812|7905|lm317|zener|ldo|buck|boost|switching|smps|linear)\b/,
      alternatives: 'Zener shunt regulator, linear IC (7805/LM317/LDO), or switching DC–DC (buck/boost)',
      needsInfo: 'Specify linear vs switching topology, input/output voltage, and load current.'
    },
    {
      re: /\b(?:adc|analog[- ]?to[- ]?digital|dac|digital[- ]?to[- ]?analog)\b/,
      specificRe: /\b(sigma[- ]?delta|delta[- ]?sigma|sar|successive\s+approximation|flash|dual[- ]?slope|r[- ]?2r|binary[- ]?weighted)\b/,
      alternatives: 'SAR, Flash, Dual-Slope, Sigma-Delta (ADC) or R-2R Ladder / Binary-Weighted (DAC)',
      needsInfo: 'Specify resolution (bits), sampling rate, and converter architecture.'
    }
  ];

  function classifyTopic(query, primaryTopic, circuit, models) {
    const q = String(query || '').trim();
    const qLow = normHay(q);
    const sec = primaryTopic && primaryTopic.sec ? primaryTopic.sec : null;
    const title = sec ? String(sec.title || '') : '';
    const hay = qLow + ' ' + normHay(title);

    if (sec && sec.isLearned && sec.topicClass) {
      return {
        topicClass: sec.topicClass,
        label: sec.topicClass === 'system_or_application' ? 'System / Application'
          : (sec.topicClass === 'circuit_family' ? 'Circuit Family'
            : (sec.topicClass === 'specific_circuit' ? 'Specific Electronic Circuit' : 'Conceptual Engineering Topic')),
        note: sec.architectureNote || '',
        alternatives: '',
        needsInfo: sec.needsInfo || ''
      };
    }

    if (/\b(?:active\s+noise\s+cancell|noise[- ]?cancell\w*|\banc\b)\b/i.test(qLow)) {
      return {
        topicClass: 'system_or_application',
        label: 'System / Application (Multiple Architectures)',
        note: 'Active Noise Cancellation is a multi-block acoustic/electronic system — not a single fixed circuit.',
        alternatives: 'Analog feedforward/feedback op-amp phase inversion, or Digital DSP/MCU adaptive LMS/FIR filtering',
        needsInfo: 'Identify analog vs digital (DSP/MCU) architecture, mic placement (feedforward/feedback/hybrid), ADC/DAC or op-amp error stage, speaker driver, and power supply.'
      };
    }
    if (/\b(?:digital\s+filter|fir\s+filter|iir\s+filter|adaptive\s+filter|kalman\s+filter)\b/i.test(qLow)) {
      return {
        topicClass: 'system_or_application',
        label: 'System / DSP Topic',
        note: 'Digital/adaptive filters execute discrete-time math in DSP/FPGA/MCU hardware rather than a passive RC/analog schematic.',
        alternatives: 'FIR (moving-average / windowed), IIR (biquad / Butterworth), or Adaptive LMS/RLS',
        needsInfo: 'Specify FIR vs IIR, sampling frequency f_s, filter order, cutoff(s), and target platform (MCU/DSP/FPGA).'
      };
    }
    if (circuit && circuit.hasV21 && (circuit.diagramKind === 'block_diagram' || circuit.diagramKind === 'conceptual_block') && /\b(?:555|astable|monostable|rectifier|op[- ]?amp|bjt|mosfet)\b/i.test(qLow)) {
      return {
        topicClass: 'specific_circuit',
        label: 'Specific Electronic Circuit',
        note: 'Includes an internal block diagram plus the interactive circuit schematic below.',
        alternatives: '',
        needsInfo: ''
      };
    }
    if (circuit && (circuit.diagramKind === 'block_diagram' || circuit.diagramKind === 'design_flow')) {
      return {
        topicClass: 'system_or_application',
        label: circuit.diagramKind === 'design_flow' ? 'Conceptual Workflow' : 'Electronic System / Architecture',
        note: circuit.diagramNote || 'System-level block diagram summarizing functional stages rather than a complete component-level schematic.',
        alternatives: '',
        needsInfo: 'Specify concrete subsystem ICs, analog vs digital implementation, operating specs, and interface rails for a full schematic.'
      };
    }
    for (let i = 0; i < TOPIC_FAMILY_RULES.length; i++) {
      const rule = TOPIC_FAMILY_RULES[i];
      if (rule.re.test(qLow) && !rule.specificRe.test(qLow)) {
        return {
          topicClass: 'circuit_family',
          label: 'Circuit Family (Multiple Implementations)',
          note: 'Showing one representative implementation — “' + q + '” covers multiple distinct topologies.',
          alternatives: rule.alternatives,
          needsInfo: rule.needsInfo
        };
      }
    }
    if (circuit && (circuit.diagramKind === 'reference_chart' || circuit.diagramKind === 'symbol_reference' || circuit.diagramKind === 'layout' || circuit.diagramKind === 'conceptual_block')) {
      return {
        topicClass: 'conceptual_topic',
        label: 'Conceptual / Reference Topic',
        note: circuit.diagramNote || 'Conceptual engineering diagram — not a complete wired electrical schematic.',
        alternatives: '',
        needsInfo: ''
      };
    }
    if (circuit && circuit.hasSvg) {
      return {
        topicClass: 'specific_circuit',
        label: 'Specific Electronic Circuit',
        note: '',
        alternatives: '',
        needsInfo: ''
      };
    }
    if (!primaryTopic && (!models || !models.length)) {
      return {
        topicClass: 'conceptual_topic',
        label: 'Unmatched / External Topic',
        note: 'No verified local schematic or 3D model exists for this topic yet.',
        alternatives: '',
        needsInfo: 'Specify exact architecture or subsystem before designing hardware.'
      };
    }
    return {
      topicClass: /\b(control|system|receiver|transmitter|transceiver|radar|network|architecture|audio\s+system|iot)\b/i.test(hay)
        ? 'system_or_application'
        : 'conceptual_topic',
      label: /\b(control|system|receiver|transmitter|transceiver|radar|network|architecture|audio\s+system|iot)\b/i.test(hay)
        ? 'Electronic System / Application'
        : 'Conceptual Engineering Topic',
      note: 'No single verified schematic matches this query directly — review theory/reference below.',
      alternatives: '',
      needsInfo: ''
    };
  }

  function validateRenderBundle(query, primary, circuit, models, topicMeta) {
    const issues = [];
    const primaryTitle = primary && primary.sec && primary.sec.title ? primary.sec.title : '';
    if (primaryTitle && hasSubtypeConflict(query, primaryTitle)) {
      issues.push('primary_subtype_conflict');
    }
    if (Array.isArray(models)) {
      const hintId = primary && primary.sec && primary.sec.modelHint ? primary.sec.modelHint : '';
      models.forEach(function (entry) {
        const mid = entry && entry.model && entry.model.model_id;
        if (mid && !isModelAllowedForQuery(mid, query, mid === hintId)) {
          issues.push('model_excluded:' + mid);
        }
      });
    }
    if (circuit && circuit.diagramKind && circuit.diagramKind !== 'schematic' && circuit.diagramBadge && /\b(?:Vector Schematic|Schematic Diagram)\b/i.test(circuit.diagramBadge)) {
      issues.push('badge_overclaims_schematic');
    }
    if (topicMeta && topicMeta.topicClass === 'system_or_application' && circuit && circuit.diagramKind === 'schematic' && !circuit.hasV21) {
      issues.push('system_labeled_as_schematic');
    }
    return { valid: issues.length === 0, issues: issues };
  }

  function findLibrarySchematic(query, primaryTopic) {
    const q = String(query || '').trim();
    const t = primaryTopic && primaryTopic.sec && primaryTopic.sec.title ? primaryTopic.sec.title : '';
    const qObj = tokenize(q);
    const titleAligned = !!t && qObj.tokens.length > 0 && tokenMatchRatio(t, getEffectiveObj(qObj)) >= 0.66 && !hasSubtypeConflict(q, t);
    const qLow = q.toLowerCase();
    const targets = titleAligned ? [qLow, (q + ' ' + t).toLowerCase()] : [qLow];
    for (const target of targets) {
      for (let i = 0; i < LIBRARY_SCHEMATICS.length; i++) {
        const rule = LIBRARY_SCHEMATICS[i];
        if (!rule[0].test(target)) continue;
        // Global subtype-exclusivity gate: never attach a sibling schematic whose title conflicts with the query
        if (hasSubtypeConflict(q, rule[3])) continue;
        if (rule[2] === 'ckt_rc_charging' && /\b(low[- ]?pass|high[- ]?pass|band[- ]?pass|band[- ]?stop|notch|sallen[- ]?key|butterworth|chebyshev)\b/i.test(q)) continue;
        if (rule[2] === 'ckt_opamp_configs' && /\b(instrumentation|difference|subtractor|summing|adder|integrator|differentiator|schmitt|comparator|log\w*|antilog\w*|precision\s+rectif|sallen[- ]?key)\b/i.test(q)) continue;
        if (rule[2] === 'ckt_555_astable' && /\b(monostable|sr\s+flip|jk\s+flip|d\s+flip)\b/i.test(q)) continue;
        if (rule[2] === 'ckt_full_adder' && /\b(half\s+adder|summing|op[- ]?amp|analog\s+adder)\b/i.test(q)) continue;
        if (rule[2] === 'ckt_ce_amplifier' && /\b(common[- ]?base|common[- ]?collector|emitter\s+follower|darlington|cascode)\b/i.test(q)) continue;
        if (rule[2] === 'ckt_class_b_pushpull' && /\b(class[- ]?a\b|class[- ]?c\b)\b/i.test(q)) continue;
        if (rule[2] === 'ckt_cmos_nand' && /\b(ttl|nor|inverter)\b/i.test(q)) continue;
        if (rule[2] === 'ckt_scr_rectifier' && /\b(ujt|unijunction|relaxation\s+oscillat|triac|diac)\b/i.test(q) && !/\bscr\b/i.test(q)) continue;
        if (rule[2] === 'ckt_thyristor_family' && /\bscr\b/i.test(q) && !/\b(?:thyristor family|diac|triac|sus|sbs|scs|lascr)\b/i.test(q)) continue;
        if (rule[2] === 'ckt_ujt_relaxation' && /\bscr\b/i.test(q) && !/\b(?:ujt|unijunction|relaxation|intrinsic standoff)\b/i.test(q)) continue;
        const src = rule[1] === 'v11'
          ? W.V11_SVGS
          : ((W.V13_CIRCUITS && W.V13_CIRCUITS[rule[2]]) ? W.V13_CIRCUITS : W.V12_CIRCUITS);
        if (!src || !src[rule[2]]) continue;
        const entry = src[rule[2]];
        const raw = typeof entry === 'string' ? entry : (entry.svg || '');
        if (!raw || !raw.includes('<svg')) continue;
        const diag = classifyDiagramType(rule[2], rule[3], raw, null);
        const badgeCls = diag.isSchematic ? 'ts-fig-badge' : 'ts-fig-badge is-concept';
        const noteHtml = diag.note ? '<div class="ts-fig-note">' + esc(diag.note) + '</div>' : '';
        return {
          html: '<figure class="ts-fig" data-diagram-kind="' + esc(diag.kind) + '"><div class="' + badgeCls + '">' + esc(diag.badge) + '</div>' +
            sanitizeSvg(raw) +
            '<figcaption>' + esc(rule[3]) + '</figcaption>' + noteHtml + '</figure>',
          diag: diag
        };
      }
    }
    return { html: '', diag: null };
  }

  function buildCircuitHtml(query, primaryTopic) {
    const qObj = tokenize(query);
    const effQ = getEffectiveObj(qObj);
    const primaryTitle = primaryTopic && primaryTopic.sec && primaryTopic.sec.title ? primaryTopic.sec.title : '';
    const subtypeMismatch = !!primaryTitle && hasSubtypeConflict(query, primaryTitle);
    const primaryMatchesQuery = !subtypeMismatch && !!primaryTitle && effQ.tokens.length > 0 && tokenMatchRatio(primaryTitle, effQ) >= 0.66;
    const ctx = primaryTopic
      ? {
          sid: primaryTopic.sid,
          title: primaryMatchesQuery ? primaryTitle : query,
          body: query,
          formula: primaryMatchesQuery ? (primaryTopic.sec.formula || '') : ''
        }
      : { sid: '', title: query, body: query };
    let v21Html = '';
    const skipV21 = !!(primaryTopic && primaryTopic.sec && (primaryTopic.sec.isLearned || /^ts_sigma_delta_adc$/i.test(String(primaryTopic.sid || ''))));
    if (!skipV21 && typeof W.V21_TOPIC === 'function') {
      try {
        v21Html = W.V21_TOPIC(ctx) || '';
        if (!v21Html && primaryMatchesQuery && query) {
          v21Html = W.V21_TOPIC({ sid: primaryTopic ? primaryTopic.sid : '', title: query, body: query }) || '';
        }
      } catch (_) {
        v21Html = '';
      }
    }
    let primarySvg = '';
    let primaryDiag = null;
    if (!subtypeMismatch && primaryTopic && primaryTopic.sec) {
      if (primaryTopic.sec.svgRaw) {
        const capRaw = cleanTopicTitle(primaryTopic.sec.title) + ' · ' + cleanCourseTitle(primaryTopic.courseName);
        primaryDiag = classifyDiagramType(primaryTopic.sid, capRaw, primaryTopic.sec.svgRaw, primaryTopic.sec);
        const pBadgeCls = primaryDiag.isSchematic ? 'ts-fig-badge' : 'ts-fig-badge is-concept';
        const pNoteHtml = primaryDiag.note ? '<div class="ts-fig-note">' + esc(primaryDiag.note) + '</div>' : '';
        primarySvg = '<figure class="ts-fig" data-diagram-kind="' + esc(primaryDiag.kind) + '"><div class="' + pBadgeCls + '">' + esc(primaryDiag.badge) + '</div>' + sanitizeSvg(primaryTopic.sec.svgRaw) +
          '<figcaption>' + esc(capRaw) + '</figcaption>' + pNoteHtml + '</figure>';
      } else if (primaryTopic.sec.svg && W.V11_SVGS && W.V11_SVGS[primaryTopic.sec.svg]) {
        const v11Raw = W.V11_SVGS[primaryTopic.sec.svg];
        const capV11 = cleanTopicTitle(primaryTopic.sec.title) + ' · ' + cleanCourseTitle(primaryTopic.courseName);
        primaryDiag = classifyDiagramType(primaryTopic.sec.svg, capV11, v11Raw, primaryTopic.sec);
        const vBadgeCls = primaryDiag.isSchematic ? 'ts-fig-badge' : 'ts-fig-badge is-concept';
        const vNoteHtml = primaryDiag.note ? '<div class="ts-fig-note">' + esc(primaryDiag.note) + '</div>' : '';
        primarySvg = '<figure class="ts-fig" data-diagram-kind="' + esc(primaryDiag.kind) + '"><div class="' + vBadgeCls + '">' + esc(primaryDiag.badge) + '</div>' + sanitizeSvg(v11Raw) +
          '<figcaption>' + esc(capV11) + '</figcaption>' + vNoteHtml + '</figure>';
      }
    }
    const extraLib = primarySvg ? { html: '', diag: null } : findLibrarySchematic(query, primaryTopic);
    const extraLibSvg = extraLib.html;
    const chosenDiag = primaryDiag || extraLib.diag || (v21Html ? { kind: 'schematic', badge: 'Interactive Schematic', isSchematic: true, note: '' } : { kind: 'none', badge: '', isSchematic: false, note: '' });
    const combined = primarySvg + extraLibSvg + v21Html;
    return {
      html: combined,
      hasPrimarySvg: !!primarySvg || !!extraLibSvg,
      hasV21: !!v21Html,
      has3dStage: v21Html.includes('v21-pane-3d') || v21Html.includes('v21-stage'),
      hasSvg: !!primarySvg || !!extraLibSvg || v21Html.includes('<svg'),
      diagramKind: chosenDiag.kind,
      diagramBadge: chosenDiag.badge,
      diagramNote: chosenDiag.note,
      isSchematic: !!chosenDiag.isSchematic
    };
  }

  function collectQa(res, primary) {
    const out = [];
    const seen = new Set();
    const push = function (q, a, m, srcLabel) {
      const k = String(q || '').toLowerCase().trim().slice(0, 60);
      if (!k || seen.has(k)) return;
      seen.add(k);
      out.push({ q: q, a: a, m: m || 0, src: srcLabel || '' });
    };
    if (primary && primary.ch && Array.isArray(primary.ch.qa)) {
      primary.ch.qa.forEach(function (qa) {
        const s = scoreText((qa.q || '') + ' ' + (qa.a || ''), res.qObj, { phrase: 20, word: 5, sub: 1, allMatch: 8 });
        if (s > 0 || out.length < 4) push(qa.q, qa.a, qa.m, areaName(primary.branch));
      });
    }
    res.topics.slice(1, 5).forEach(function (t) {
      if (t.ch && Array.isArray(t.ch.qa)) {
        t.ch.qa.slice(0, 2).forEach(function (qa) {
          if (scoreText((qa.q || '') + ' ' + (qa.a || ''), res.qObj, { phrase: 18, word: 4, sub: 1, allMatch: 6 }) >= 4) {
            push(qa.q, qa.a, qa.m, areaName(t.branch));
          }
        });
      }
    });
    const extraQas = (primary && primary.enrich && Array.isArray(primary.enrich.qa)) ? primary.enrich.qa : [];
    extraQas.forEach(function (qa) { push(qa.q, qa.a, qa.m || 3, 'Enriched Guide'); });
    return out.slice(0, 10);
  }

  /* ---------------- Curated Topic Enrichments (fills missing formula/table/example/QA for core EC/EE/CS sections) ---------------- */
  const TOPIC_ENRICHMENTS = [
    {
      re: /pulsed radar|branch-type duplexer/i,
      formula: 'R_unamb = c / (2 · PRF)   |   Duty Cycle = τ / T = τ · PRF   |   P_avg = P_t · (τ / T)',
      table: { headers: ['Parameter', 'Symbol', 'Typical Value', 'Design Trade-Off'], rows: [
        ['Pulse Width', 'τ', '0.1 – 10 µs', 'Shorter τ improves range resolution ΔR = cτ/2'],
        ['Pulse Rep. Freq.', 'PRF', '300 Hz – 10 kHz', 'Higher PRF gives more hits; lowers R_unamb'],
        ['Peak Power', 'P_t', '100 kW – 5 MW', 'Sets max detection range (R_max ∝ P_t^¼)'],
        ['Duplexer Switch', 'T/R + ATR', '< 1 µs recovery', 'Blocks kW Tx pulse from burning sensitive LNA']
      ]},
      example: 'A pulsed radar operates at PRF = 1 kHz with pulse width τ = 2 µs and peak power P_t = 500 kW.\n• Step 1 — Unambiguous Range: R_u = c / (2·PRF) = (3×10^8) / (2×1000) = **150 km**.\n• Step 2 — Range Resolution: ΔR = c·τ / 2 = (3×10^8 × 2×10^-6) / 2 = **300 m**.\n• Step 3 — Duty Cycle & Average Power: D = τ·PRF = 2×10^-6 × 1000 = **0.002 (0.2%)**; P_avg = 500 kW × 0.002 = **1 kW**.',
      qa: [{ q: 'Why does a pulsed radar need a duplexer (T/R & ATR switch)?', a: 'To share one high-gain dish safely between a megawatt transmitter and a microvolt receiver by shorting the Rx branch during the transmit pulse.', m: 3 }]
    },
    {
      re: /radar display|a-scope|ppi/i,
      formula: 'Range R = (c · t) / 2   (≈ 150 km per 1 ms round-trip echo delay)',
      table: { headers: ['Display Type', 'Axes Plotted', 'Primary Use', 'Limitation'], rows: [
        ['A-Scope', 'Echo Amplitude vs Range', 'Precision range & SNR inspection', 'Single fixed beam angle only'],
        ['PPI (Plan Position)', 'Polar (Range r, Azimuth θ)', 'ATC, marine & weather 360° mapping', 'No direct elevation angle'],
        ['B-Scope', 'Azimuth vs Range (rect.)', 'Fire-control & sector scanning', 'Distorts short-range geometry'],
        ['C-Scope', 'Azimuth vs Elevation', 'Airborne target lock boresight', 'Does not show target range']
      ]},
      example: 'An ATC radar receives an echo **0.4 ms** after transmitting a pulse at azimuth **120°**.\n• Step 1 — Range: R = (3×10^8 × 0.4×10^-3) / 2 = **60 km**.\n• Step 2 — Plot on PPI: Radial ring at **60 km**, bearing ray at **120° SE**.',
      qa: [{ q: 'What is the fundamental difference between A-Scope and PPI radar displays?', a: 'A-Scope plots echo strength vs time/range on a linear trace; PPI plots a sweeping 360° top-down polar map of range and azimuth bearing.', m: 3 }]
    },
    {
      re: /ofc system|otdr/i,
      formula: 'Loss (dB) = α · L   |   Distance to Fault z = (c · t) / (2 · n_core)',
      table: { headers: ['Wavelength Window', 'Attenuation (dB/km)', 'Chromatic Disp.', 'Typical Application'], rows: [
        ['850 nm (1st)', '2.5 – 3.5 dB/km', 'High', 'Short LAN / campus MMF links'],
        ['1310 nm (2nd)', '0.35 – 0.45 dB/km', 'Zero (~0 ps/nm·km)', 'Metro & FTTH access trunks'],
        ['1550 nm (3rd)', '0.18 – 0.25 dB/km', '17 ps/nm·km (SMF)', 'Long-haul submarine & DWDM + EDFA']
      ]},
      example: 'An OTDR launches a pulse into an SMF fiber (n = 1.48) and records a Fresnel break reflection at **t = 120 µs**.\n• Step 1 — Speed of light in glass: v = c / n = (3×10^8) / 1.48 ≈ **2.027×10^8 m/s**.\n• Step 2 — Fault distance: z = (v · t) / 2 = (2.027×10^8 × 120×10^-6) / 2 ≈ **12.16 km** from launch port.',
      qa: [{ q: 'How does an OTDR locate a hidden underground fiber break from one end?', a: 'It launches short laser pulses and times returning Rayleigh backscatter and Fresnel reflections; step drops reveal splices while sharp spikes mark connectors or breaks.', m: 3 }]
    },
    {
      re: /ujt triggering|diac-triac|relaxation oscillator/i,
      formula: 'V_p = η · V_BB + V_D   |   f ≈ 1 / (R · C · ln(1 / (1 − η)))',
      table: { headers: ['Device', 'Quadrants', 'Trigger Mechanism', 'Primary Application'], rows: [
        ['UJT (2N2646)', 'Unidirectional', 'Emitter reaches V_p = ηV_BB + 0.7V', 'Sharp pulse trigger for SCR gate'],
        ['DIAC (DB3)', 'Bidirectional', 'Breakover ±32 V (symmetrical)', 'Gate trigger for TRIAC lamp dimmer'],
        ['TRIAC (BT136)', 'All 4 (Q1–Q4)', 'Positive or negative gate pulse', 'AC fan regulator, heater & dimmer']
      ]},
      example: 'A UJT relaxation oscillator has η = 0.65, V_BB = 15 V, R = 10 kΩ, C = 0.1 µF.\n• Step 1 — Peak point voltage: V_p = 0.65 × 15 + 0.7 = **10.45 V**.\n• Step 2 — Period: T ≈ R·C·ln(1/(1−0.65)) = 10^4 × 10^-7 × ln(2.857) ≈ **1.05 ms**.\n• Step 3 — Frequency: f = 1 / 1.05 ms ≈ **952 Hz**.',
      qa: [{ q: 'Why is a DIAC placed in series with a TRIAC gate in AC dimmers?', a: 'A DIAC breaks over symmetrically at ±30 V delivering a crisp sharp pulse, eliminating asymmetric firing hysteresis and reducing RFI noise.', m: 3 }]
    },
    {
      re: /v-i characteristics.*scr|key ratings of scr/i,
      formula: 'I_L ≈ 2 – 3 × I_H   |   Snubber: dV/dt_max = 0.632 · V_s / (R_s · C_s)',
      table: { headers: ['SCR State', 'Anode Bias', 'Gate Current', 'Condition'], rows: [
        ['Forward Blocking', 'V_AK > 0', 'I_G = 0', 'J₁, J₃ fwd · J₂ rev — tiny leakage'],
        ['Forward Conduction', 'V_AK > 0', 'Pulse > I_GT', 'Latched ON once I_A > I_L; V_on ≈ 1.2 V'],
        ['Reverse Blocking', 'V_AK < 0', 'Any', 'J₁, J₃ rev — blocks up to V_RRM']
      ]},
      example: 'An SCR has latching current I_L = 40 mA and holding current I_H = 15 mA across a 100 Ω load on 10 V DC.\n• Step 1 — Load current: I_A = (10 − 1.2) / 100 = **88 mA**.\n• Step 2 — Since 88 mA > I_L (40 mA), SCR **latches ON** permanently after the gate pulse ends until I_A drops below 15 mA.',
      qa: [{ q: 'Distinguish between Latching Current (I_L) and Holding Current (I_H).', a: 'I_L is the minimum anode current needed during turn-on to keep SCR ON after removing gate; I_H is the lower minimum current needed to prevent turn-off.', m: 3 }]
    },
    {
      re: /inverter.*series inverter|voltage source inverter/i,
      formula: 'V_rms (square) = V_dc   |   V₁(rms) = (2√2 / π) · V_dc ≈ 0.90 · V_dc',
      table: { headers: ['Topology', 'Peak Switch V', 'Output V₁(rms)', 'Common Use'], rows: [
        ['Half-Bridge VSI', 'V_dc', '0.45 · V_dc', 'Compact low-power SMPS'],
        ['Full-Bridge VSI', 'V_dc', '0.90 · V_dc', 'Solar inverters, UPS & AC drives'],
        ['3-Phase VSI (180°)', 'V_dc', '0.78 · V_dc (L–L)', 'EV traction & VFD induction motors']
      ]},
      example: 'A 1-phase full-bridge VSI feeds an R-load from a **48 V** battery bank.\n• Step 1 — RMS square-wave output: V_rms = V_dc = **48.0 V**.\n• Step 2 — Fundamental (50 Hz) RMS component: V₁ = 0.90 × 48 = **43.2 V**.',
      qa: [{ q: 'Why are antiparallel freewheeling diodes required in a VSI?', a: 'Inductive loads keep current flowing after switches turn off; freewheeling diodes return reactive energy safely to the DC bus and prevent voltage spikes.', m: 3 }]
    },
    {
      re: /classification of transducers|resistive & capacitive/i,
      formula: 'Gauge Factor GF = (ΔR / R) / ε   |   C = ε₀ ε_r A / d',
      table: { headers: ['Type', 'Needs Ext. Power?', 'Examples', 'Measured Quantity'], rows: [
        ['Active (Self-Gen)', 'No', 'Thermocouple, Piezo, Solar Cell', 'Temperature, vibration, light'],
        ['Passive', 'Yes', 'RTD, Thermistor, LVDT, Strain Gauge', 'Force, displacement, temp'],
        ['Analog vs Digital', 'Depends', 'Potentiometer vs Optical Encoder', 'Linear/rotary position']
      ]},
      example: 'A metal foil strain gauge (R = 120 Ω, GF = 2.0) experiences strain ε = 500 µε (5×10^-4).\n• Step 1 — Fractional change: ΔR / R = GF × ε = 2.0 × 5×10^-4 = **0.001**.\n• Step 2 — Change in Ω: ΔR = 120 × 0.001 = **0.12 Ω** (measured with a Wheatstone bridge!).',
      qa: [{ q: 'What separates an active transducer from a passive transducer?', a: 'Active transducers generate their own voltage/charge directly from the input energy (e.g., thermocouple); passive ones vary R, L, or C and require external excitation.', m: 3 }]
    },
    {
      re: /elementary standard signals|basic operations on signals/i,
      formula: 'y(t) = x(a·t + b): Shift FIRST (x(t + b)), then Scale time by 1/a!',
      table: { headers: ['Operation', 'Expression', 'Visual Effect', 'Example'], rows: [
        ['Time Delay', 'x(t − t₀)', 'Shifts RIGHT by t₀', 'Causal pipe/cable delay'],
        ['Time Advance', 'x(t + t₀)', 'Shifts LEFT by t₀', 'Non-causal preview'],
        ['Compression', 'x(2t)', 'Shrinks width by ½', 'Double-speed playback'],
        ['Time Reversal', 'x(−t)', 'Mirror across t = 0', 'Convolution flip step']
      ]},
      example: 'Suppose pulse x(t) runs from t = 0 to t = 4. Find the active span of **y(t) = x(2t − 2)**.\n• Step 1 — Solve lower edge: 2t − 2 = 0 ⇒ **t = 1**.\n• Step 2 — Solve upper edge: 2t − 2 = 4 ⇒ **t = 3**.\n• Result: Shifted right by 1 and compressed 2× → active on **[1, 3]**!',
      qa: [{ q: 'In y(t) = x(a·t − t₀), which transformation should you apply first?', a: 'Shift x(t) right by t₀ first, then divide every time coordinate by a (compress if |a| > 1, expand if |a| < 1).', m: 3 }]
    },
    {
      re: /cross-correlation|auto-correlation/i,
      formula: 'R_xx(0) = Energy E_x ≥ |R_xx(τ)|   |   R_xy(τ) = ∫ x(t) · y(t − τ) dt',
      table: { headers: ['Property', 'Auto-Correlation R_xx(τ)', 'Cross-Correlation R_xy(τ)'], rows: [
        ['Symmetry', 'Even: R_xx(−τ) = R_xx(τ)', 'R_xy(−τ) = R_yx(τ)'],
        ['Peak Location', 'Always at zero lag τ = 0', 'At echo delay τ = t_d'],
        ['Key Application', 'Periodic pitch detection & PSD', 'Radar echo delay & template matching']
      ]},
      example: 'Find discrete auto-correlation energy R_xx[0] for x[n] = [2, −1, 3].\n• Step 1 — Square each sample: 2² + (−1)² + 3² = 4 + 1 + 9 = **14**.\n• Note: Every shifted lag |R_xx[k]| will always be ≤ 14!',
      qa: [{ q: 'Why does auto-correlation peak at lag τ = 0?', a: 'By the Cauchy–Schwarz inequality, a signal aligns perfectly with itself at zero shift, so R_xx(0) equals total signal energy and bounds all other lags.', m: 3 }]
    },
    {
      re: /adders?\s*&\s*subtractors?|combinational msi/i,
      formula: 'Full Adder: Sum = A ⊕ B ⊕ Cin   |   Cout = AB + BCin + ACin',
      table: { headers: ['Block', 'Inputs → Outputs', 'Key Verilog Expression', 'Hardware Mapped'], rows: [
        ['Half Adder', '2 → S, C', 'assign {c,s} = a + b;', '1 XOR + 1 AND'],
        ['4:1 MUX', '4 data + 2 sel → 1', 'assign y = d[sel];', '1× 4-LUT'],
        ['2:4 Decoder', '2 + en → 4 one-hot', 'assign y = en ? (4\'b1<<a) : 0;', '4 AND gates']
      ]},
      example: 'Trace Full Adder with A = 1, B = 1, Cin = 1:\n• Sum = 1 ⊕ 1 ⊕ 1 = **1**.\n• Cout = (1·1) + (1·1) + (1·1) = **1** → `{Cout, Sum} = 2\'b11` (decimal **3** ✓).',
      qa: [{ q: 'How many 2:1 MUXes are needed to construct one 4:1 MUX?', a: 'Three 2:1 MUXes arranged in two stages (two controlled by S₀ feeding one controlled by S₁).', m: 3 }]
    },
    {
      re: /lexical conventions|4-value logic/i,
      formula: '<size>\'<base><value>   e.g. 8\'hA5 = 8\'b1010_0101 = 8\'d165',
      table: { headers: ['Value', 'Meaning', 'Typical Source', 'Synthesizable?'], rows: [
        ['0', 'Logic LOW / False', 'GND driver', 'Yes'],
        ['1', 'Logic HIGH / True', 'VDD driver', 'Yes'],
        ['x', 'Unknown / Conflict', 'Uninitialized reg or bus fight', 'Simulation only'],
        ['z', 'High-Impedance (Tri-state)', 'Disabled output buffer', 'Top I/O pads']
      ]},
      example: 'Convert Verilog literal **6\'d13** to binary width:\n• Decimal 13 = `1101` (4 bits).\n• Zero-padded to declared 6-bit width ⇒ **`6\'b001101`** (no truncation!).',
      qa: [{ q: 'When should a Verilog signal be declared `reg` vs `wire`?', a: 'Use `wire` for continuous `assign` and gate outputs; use `reg` for signals assigned inside `always` or `initial` blocks (it only synthesizes a flip-flop when clocked).', m: 3 }]
    },
    {
      re: /arduino uno pinout|shields.*power management/i,
      formula: 'Max Pin I = 20 mA safe (40 mA abs)   |   ADC Res = V_ref / 1023 (≈ 4.88 mV @ 5 V)',
      table: { headers: ['Interface', 'UNO Pins', 'Speed / Spec', 'Typical Peripheral'], rows: [
        ['UART (Serial)', 'D0 (RX), D1 (TX)', 'Up to 115,200 bps', 'USB console, GPS, Bluetooth'],
        ['I²C (TWI)', 'A4 (SDA), A5 (SCL)', '100 / 400 kHz', 'OLED 0.96", BME280, RTC'],
        ['SPI', 'D10–D13 (SS/MOSI/MISO/SCK)', 'Up to 8 MHz', 'SD card, TFT, LoRa SX1278'],
        ['PWM (~)', 'D3, D5, D6, D9, D10, D11', '8-bit (0–255)', 'LED dimming & DC motor speed']
      ]},
      example: 'Calculate the voltage represented by **analogRead(A0) = 716** on a 5 V Arduino UNO:\n• V = (716 / 1023) × 5.0 V ≈ **3.50 V**.\n• Tip: Never feed > 5.0 V directly into A0 — use a resistor voltage divider for 12 V batteries!',
      qa: [{ q: 'Which pins support I²C communication on Arduino UNO?', a: 'A4 (SDA — Serial Data) and A5 (SCL — Serial Clock), driven via the built-in `Wire.h` library.', m: 3 }]
    },
    {
      re: /basic building blocks of an iot|logical design of iot/i,
      formula: 'Power Budget: I_avg = (I_active·t_on + I_sleep·t_off) / (t_on + t_off)',
      table: { headers: ['IoT Layer', 'Hardware / Protocol', 'Core Function'], rows: [
        ['Perception', 'DHT22, HC-SR04, PIR, Servo', 'Sense world & actuate loads'],
        ['Network', 'Wi-Fi, BLE, LoRaWAN, NB-IoT', 'Move telemetry packets securely'],
        ['Middleware', 'MQTT Broker, REST API, TLS', 'Route pub/sub & authenticate devices'],
        ['Application', 'Dashboard, Alerts, ML Analytics', 'Visualize KPIs & trigger rules']
      ]},
      example: 'An ESP32 wakes for 0.5 s drawing 80 mA and deep-sleeps for 9.5 s drawing 0.02 mA:\n• I_avg = (80×0.5 + 0.02×9.5) / 10 = **4.02 mA**.\n• On a 2000 mAh cell: Runtime ≈ 2000 / 4.02 ≈ **498 hours (~21 days)** — 20× longer than always-on!',
      qa: [{ q: 'Compare MQTT vs HTTP for battery-powered IoT sensor nodes.', a: 'MQTT uses a tiny 2-byte header over persistent TCP pub/sub, cutting bandwidth and battery drain drastically compared to verbose stateless HTTP requests.', m: 3 }]
    },
    {
      re: /overfitting.*underfitting|bias-variance/i,
      formula: 'Total Error = Bias² + Variance + Irreducible Noise',
      table: { headers: ['Condition', 'Train Error', 'Validation Error', 'Fix'], rows: [
        ['Underfitting (High Bias)', 'High', 'High', 'More features, deeper model, train longer'],
        ['Good Fit (Balanced)', 'Low', 'Low (close)', 'Deploy & monitor drift'],
        ['Overfitting (High Var.)', 'Very Low (~0%)', 'High', 'More data, L2 reg, Dropout, early stopping']
      ]},
      example: 'Model A scores **99% train / 68% val**; Model B scores **91% train / 89% val**.\n• Model A is **overfitting** (memorized noise — gap 31%!).\n• Pick **Model B**: generalizes accurately to unseen test data with only a 2% gap.',
      qa: [{ q: 'How can you spot overfitting immediately from learning curves?', a: 'Training loss keeps dropping toward zero while validation loss stops improving and begins rising — creating a widening generalization gap.', m: 3 }]
    },
    {
      re: /k-means clustering|elbow method/i,
      formula: 'J (WCSS) = Σ_{k=1..K} Σ_{x ∈ C_k} ‖x − μ_k‖²',
      table: { headers: ['Algorithm', 'Needs K?', 'Cluster Shape', 'Handles Outliers?'], rows: [
        ['K-Means', 'Yes', 'Spherical / convex', 'Sensitive to outliers'],
        ['Hierarchical', 'No (cut dendrogram)', 'Any', 'Moderate'],
        ['DBSCAN', 'No (eps, minPts)', 'Arbitrary non-linear', 'Marks noise explicitly (-1)']
      ]},
      example: 'For 1D points {2, 4, 10, 12} with initial centroids μ₁ = 2, μ₂ = 10:\n• Assignment: {2, 4} → C₁, {10, 12} → C₂.\n• Updated centroids: μ₁ = (2+4)/2 = **3.0**, μ₂ = (10+12)/2 = **11.0** (WCSS = 4).',
      qa: [{ q: 'What is the Elbow Method used for in K-Means?', a: 'Plotting WCSS against K from 1 to 10; the bend ("elbow") where adding another cluster stops reducing error sharply gives the optimal K.', m: 3 }]
    },
    {
      re: /multi-layer perceptron|backpropagation/i,
      formula: 'w ← w − η · (∂L / ∂w)   |   ReLU(z) = max(0, z)   |   Sigmoid σ(z) = 1 / (1 + e^−z)',
      table: { headers: ['Activation', 'Output Range', 'Main Benefit', 'Watch Out'], rows: [
        ['Sigmoid', '(0, 1)', 'Binary probability output', 'Vanishing gradient at extremes'],
        ['Tanh', '(−1, 1)', 'Zero-centered hidden units', 'Saturates for large |z|'],
        ['ReLU', '[0, ∞)', 'Fast, solves vanishing gradient', 'Dying ReLU if z < 0 always']
      ]},
      example: 'One gradient-descent step: weight w = 0.8, gradient ∂L/∂w = 2.0, learning rate η = 0.1.\n• w_new = 0.8 − 0.1 × 2.0 = **0.6** (moves downhill along loss surface!).',
      qa: [{ q: 'Why do modern hidden layers prefer ReLU over Sigmoid?', a: 'ReLU has derivative 1 for all positive inputs, avoiding vanishing gradients in deep networks and computing far faster than exponentials.', m: 3 }]
    },
    {
      re: /cellular architecture|channel assignment|handoff/i,
      formula: 'N = i² + i·j + j²   |   Reuse Ratio Q = D / R = √(3N)   |   C = M · k · S / N',
      table: { headers: ['Technique', 'How It Boosts Capacity', 'Trade-Off'], rows: [
        ['Cell Splitting', 'Halves cell radius → 4× more cells', 'More frequent handoffs & towers'],
        ['Sectoring (120°)', 'Directional antennas cut co-channel I', 'Drops trunking efficiency slightly'],
        ['Micro-Cells', 'Low-power street antennas', 'Dense urban backhaul required']
      ]},
      example: 'A cellular system has cluster size N = 7 and cell radius R = 2 km.\n• Step 1 — Reuse ratio: Q = √(3×7) = √21 ≈ **4.58**.\n• Step 2 — Min co-channel distance: D = Q × R = 4.58 × 2 ≈ **9.17 km**.',
      qa: [{ q: 'Differentiate between Hard Handoff and Soft Handoff.', a: 'Hard handoff (break-before-make) disconnects the old tower before joining the new (GSM/TDMA); soft handoff (make-before-break) links both simultaneously (CDMA/3G).', m: 3 }]
    },
    {
      re: /gsm architecture|gprs vs edge/i,
      formula: 'TDMA Frame: 8 time slots × 577 µs = 4.615 ms   |   200 kHz RF carrier spacing',
      table: { headers: ['Generation', 'Access / Data', 'Peak Rate', 'Core Feature'], rows: [
        ['GSM (2G)', 'FDMA/TDMA circuit', '9.6 – 14.4 kbps', 'SIM card, voice & SMS'],
        ['GPRS (2.5G)', 'Packet-switched slots', '~171 kbps', 'Always-on basic IP data'],
        ['EDGE (2.75G)', '8-PSK modulation', '~384 kbps', '3× bits/symbol over GMSK']
      ]},
      example: 'Each GSM 200 kHz carrier holds **8 TDMA slots** of **577 µs**.\n• Total frame duration: 8 × 0.577 ms = **4.615 ms** per frame (~217 frames/sec).',
      qa: [{ q: 'What is the role of HLR vs VLR inside a GSM core network?', a: 'HLR permanently stores subscriber identity, plan & current location; VLR caches active roaming subscribers currently inside that local MSC area.', m: 3 }]
    }
  ];

  function findEnrichment(sec) {
    if (!sec) return null;
    const t = cleanTopicTitle(sec.title || '');
    for (let i = 0; i < TOPIC_ENRICHMENTS.length; i++) {
      if (TOPIC_ENRICHMENTS[i].re.test(t)) return TOPIC_ENRICHMENTS[i];
    }
    return null;
  }

  /* ---------------- Render Personalized Recommendations + Pattern Analytics ---------------- */
  function renderIntelPanel(hostId) {
    const host = document.getElementById(hostId || 'tsIntelHost');
    if (!host) return;
    const recs = computeRecommendations();
    const pat = analyzePatterns();

    const recCardsHtml = recs.items.map(function (it) {
      const safeQ = safeAttrArg(it.query);
      return '<button type="button" class="ts-rec-card" data-on-click="topicStudioPickRec(\'' + safeQ + '\',\'tsInlineResults\')">' +
        '<span class="ts-rec-badge">' + esc(it.badge) + '</span>' +
        '<b class="ts-rec-title">' + esc(it.title) + '</b>' +
        '<span class="ts-rec-why">' + esc(it.reason) + '</span>' +
      '</button>';
    }).join('');

    const kwHtml = pat.keywords.length
      ? pat.keywords.map(function (x) {
          return '<div class="ts-bar-row">' +
            '<span class="ts-bar-lbl">' + esc(x.k) + '</span>' +
            '<span class="ts-bar-track"><span class="ts-bar-fill" style="width:' + x.pct + '%"></span></span>' +
            '<span class="ts-bar-val">' + x.n + '×</span>' +
          '</div>';
        }).join('')
      : '<p class="ts-muted">Search a few topics to see your top keywords and focus trends.</p>';

    const brHtml = pat.branches.length
      ? '<div class="ts-br-chips">' + pat.branches.map(function (x) {
          return '<span class="ts-br-chip"><strong>' + esc(areaName(x.b)) + '</strong> ' + x.pct + '%</span>';
        }).join('') + '</div>'
      : '';

    const upgradesHtml = pat.upgrades.length
      ? '<ul class="ts-upg-list">' + pat.upgrades.map(function (u) {
          const typeLabel = {
            missing_topic: 'Missing Topic',
            needs_3d: 'Needs 3D Sim',
            needs_depth: 'Needs More Depth',
            needs_circuit: 'Needs Circuit',
            wrong_match: 'Fix Ranking',
            reformulated: 'Query Refined',
            user_flag: 'User Pulse'
          }[u.type] || 'Update Idea';
          return '<li><span class="ts-upg-tag">' + esc(typeLabel) + '</span> ' +
            '<strong>' + esc(u.label) + '</strong>' +
            '<span class="ts-upg-meta">(' + u.count + '× · ' + esc(u.reason || 'queued') + ')</span></li>';
        }).join('') + '</ul>'
      : '<p class="ts-muted">No gaps detected yet. As you search, reformulate queries, or leave optional 1-tap feedback, future update priorities appear here automatically — with zero popups.</p>';

    host.innerHTML =
      '<div class="ts-intel-wrap">' +
        '<section class="ts-intel-sec">' +
          '<div class="ts-intel-hd">' +
            '<h3>✨ Recommended For You</h3>' +
            '<span class="ts-intel-sub">' + esc(recs.note) + '</span>' +
          '</div>' +
          '<div class="ts-rec-grid">' + recCardsHtml + '</div>' +
        '</section>' +
      '</div>';
    if (W.UECKD && typeof W.UECKD.mountExplorer === 'function') {
      W.UECKD.mountExplorer(hostId || 'tsIntelHost');
    }
    void kwHtml; void brHtml; void upgradesHtml; void pat;
  }

  /* ---------------- Render the 5-step Universal Topic Studio Results ---------------- */
  function renderStudioBody(targetId) {
    const box = document.getElementById(targetId);
    if (!box) return;
    // Always dispose any previous 3D canvas / pending mount timer / V21 sim timers in this target
    clearTargetRuntime(targetId);
    const res = STATE.results;
    const intelHost = document.getElementById('tsIntelHost');

    if (!res || !res.query) {
      box.innerHTML = '';
      if (intelHost && targetId === 'tsInlineResults') {
        intelHost.style.display = 'block';
        renderIntelPanel('tsIntelHost');
      }
      return;
    }

    // Keep landing screen clean: show results prominently, refresh compact insights right underneath
    if (intelHost && targetId === 'tsInlineResults') {
      intelHost.style.display = 'block';
      renderIntelPanel('tsIntelHost');
    }

    if (!res.totalHits && !STATE.aiText) {
      const ueckdMatch = (W.UECKD && typeof W.UECKD.isLoaded === 'function' && W.UECKD.isLoaded())
        ? W.UECKD.getBestMatch(res.query)
        : null;
      if (ueckdMatch) {
        const uMatches = W.UECKD.search(res.query, 8);
        const relChips = uMatches.filter(function (x) { return x.id !== ueckdMatch.id; }).slice(0, 6).map(function (x) {
          return '<button type="button" class="ts-pill" data-on-click="topicStudioSearch(\'' + safeAttrArg(x.title) + '\',\'' + esc(targetId) + '\')">' + esc(x.title) + '</button>';
        }).join('');
        const uClass = ueckdMatch.dk === 'conceptual_block' ? 'system_or_application' : 'specific_circuit';
        box.innerHTML = '<div class="ts-card ts-result-shell" data-search-id="' + esc(STATE.searchId) + '" data-topic-class="' + esc(uClass) + '" data-diagram-kind="' + esc(ueckdMatch.dk) + '" data-bundle-valid="true">' +
          '<div class="ts-hd-row">' +
            '<div>' +
              '<span class="ts-tag-ok">Offline U-ECKD Match</span>' +
              '<h2>' + esc(ueckdMatch.title) + '</h2>' +
              '<p class="ts-muted">Served instantly offline from the Universal Electronics Circuit Knowledge Database — zero online dependency.</p>' +
            '</div>' +
            '<div class="ts-actions">' +
              '<button type="button" class="btn btn-sm" data-on-click="topicStudioClear(\'' + esc(targetId) + '\')">✕ Close</button>' +
            '</div>' +
          '</div>' +
          W.UECKD.renderTopicResultCard(ueckdMatch) +
          (relChips ? '<div class="ts-step"><div class="ts-subhd">Related Offline Circuits</div><div class="ts-pill-row">' + relChips + '</div></div>' : '') +
        '</div>';
        return;
      }
      const slug = slugifyTopic(res.query);
      if (STATE.loadingAllBranches) {
        box.innerHTML = '<div class="ts-card ts-empty ts-autolearn-card" data-search-id="' + esc(STATE.searchId) + '">' +
          '<div class="ts-autolearn-spin" aria-hidden="true"></div>' +
          '<h3>Searching local library for “' + esc(res.query) + '”…</h3>' +
          '<p class="ts-muted">Checking all engineering branches before fetching from the internet.</p>' +
        '</div>';
        return;
      }
      if (!STATE.autoLearnLoading && slug && !STATE.autoLearnTried[slug] && res.query.length >= 2) {
        STATE.autoLearnTried[slug] = 1;
        STATE.autoLearnLoading = true;
        STATE.autoLearnError = '';
        STATE.autoLearnStatus = 'Checking shared library & fetching from the internet…';
        const autoSeq = STATE.searchSeq;
        const autoQ = res.query;
        setTimeout(function () {
          if (STATE.searchSeq === autoSeq && STATE.query === autoQ && typeof W.topicStudioAutoLearn === 'function') {
            W.topicStudioAutoLearn(autoQ, targetId);
          }
        }, 0);
      }
      if (STATE.autoLearnLoading) {
        box.innerHTML = '<div class="ts-card ts-empty ts-autolearn-card" data-search-id="' + esc(STATE.searchId) + '">' +
          '<div class="ts-autolearn-spin" aria-hidden="true"></div>' +
          '<h3>Auto-fetching “' + esc(res.query) + '” from the internet…</h3>' +
          '<p class="ts-muted">' + esc(STATE.autoLearnStatus || 'Downloading explanation & schematic and saving permanently to your local library…') + '</p>' +
          '<div class="ts-actions" style="justify-content:center">' +
            '<button type="button" class="btn btn-sm" data-on-click="topicStudioCancelAutoLearn(\'' + esc(targetId) + '\')">Cancel</button>' +
          '</div>' +
        '</div>';
        return;
      }
      box.innerHTML = '<div class="ts-card ts-empty" data-search-id="' + esc(STATE.searchId) + '">' +
        '<h3>Could not load “' + esc(res.query) + '” locally yet</h3>' +
        '<p class="ts-p">' + esc(STATE.autoLearnError || 'Web sources are temporarily unreachable. Retry auto-fetch or ask Live AI below.') + '</p>' +
        '<div class="ts-actions" style="justify-content:center">' +
          '<button type="button" class="btn btn-primary" data-on-click="topicStudioAutoLearn(\'' + safeAttrArg(res.query) + '\',\'' + esc(targetId) + '\')">🌐 Retry Fetch &amp; Save</button>' +
          '<button type="button" class="btn" data-on-click="topicStudioAskAi(\'' + esc(targetId) + '\')">🤖 Explain with Live AI</button>' +
          '<button type="button" class="btn" data-on-click="topicStudioClear(\'' + esc(targetId) + '\')">Clear Search</button>' +
        '</div>' +
      '</div>';
      try { if (typeof W.__tsProAfterRender === 'function') W.__tsProAfterRender(res.query, targetId); } catch (_) {}
      return;
    }

    const primary = res.topics[STATE.activeTopicIdx] || res.topics[0] || null;
    const primaryIsStub = !!(primary && isStubSection(primary.sec));
    const know = typeof W._aiFindKnowledge === 'function'
      ? (W._aiFindKnowledge(res.query) || (primary ? W._aiFindKnowledge(primary.sec.title) : null))
      : null;
    const circuit = buildCircuitHtml(res.query, primary);
    const topicMeta = classifyTopic(res.query, primary, circuit, res.models);
    const bundleCheck = validateRenderBundle(res.query, primary, circuit, res.models, topicMeta);
    const primaryHintId = primary && primary.sec && primary.sec.modelHint ? primary.sec.modelHint : '';
    const safeModels = bundleCheck.valid
      ? res.models
      : res.models.filter(function (x) { return x && x.model && isModelAllowedForQuery(x.model.model_id, res.query, x.model.model_id === primaryHintId); });
    const has3dModels = safeModels.length > 0;
    const activeModel = has3dModels
      ? (safeModels.find(function (x) { return x.model.model_id === STATE.activeModelId; }) || safeModels[0]).model
      : null;
    const enrich = primary ? findEnrichment(primary.sec) : null;
    if (primary && enrich) primary.enrich = enrich;
    const rawFormula = primary ? (primary.sec.formula || '') : '';
    const effFormula = primary ? ((rawFormula && !/See the prescribed chapter/i.test(rawFormula) ? rawFormula : '') || (enrich && enrich.formula) || '') : '';
    const rawTable = primary ? (primary.sec.table || null) : null;
    const isStubTable = rawTable && /First distinguishing characteristic/i.test(JSON.stringify(rawTable));
    const effTable = primary ? ((!isStubTable && rawTable) || (enrich && enrich.table) || null) : null;
    const rawExample = primary ? (primary.sec.example || '') : '';
    const effExample = primary ? ((rawExample && !/Work through the solved example printed/i.test(rawExample) ? rawExample : '') || (enrich && enrich.example) || '') : '';
    const rawWhy = primary && primary.sec.why && !/Unit \d+\.\d+ in the syllabus|prescribed in/i.test(primary.sec.why) ? primary.sec.why : '';
    const rawTip = primary && primary.sec.tip && !/Cite Ch\.\d+/i.test(primary.sec.tip) ? primary.sec.tip : '';
    const cleanBody = primary && primary.sec.body && !primaryIsStub ? primary.sec.body : '';
    const qas = collectQa(res, primary);
    const qSlug = slugifyTopic(res.query).slice(0, 20) || 'topic';
    const stageId = 'ts3dStage_' + targetId.replace(/[^a-zA-Z0-9_]/g, '') + '_s' + STATE.searchSeq + '_' + qSlug;
    _activeStageIds[targetId] = stageId;

    const switchPills = res.topics.slice(0, 8).map(function (t, i) {
      const active = i === STATE.activeTopicIdx;
      return '<button type="button" class="ts-pill ' + (active ? 'active' : '') + '" data-on-click="topicStudioPickTopic(' + i + ',\'' + esc(targetId) + '\')">' +
        '<span class="ts-pill-code">' + esc(areaName(t.branch)) + '</span> · ' +
        esc(cleanTopicTitle(t.sec.title || '').slice(0, 42)) +
      '</button>';
    }).join('');

    const scopeChips = [];
    if (primary) {
      scopeChips.push(areaName(primary.branch));
      if (effFormula) scopeChips.push('📐 Key Formula');
      if (effTable || (Array.isArray(primary.sec.tables) && primary.sec.tables.length)) scopeChips.push('📊 Data Table');
      if (effExample) scopeChips.push('✏️ Worked Example');
      if (primary.sec.code) scopeChips.push('💻 Code Snippet');
    }
    if (circuit.hasSvg) scopeChips.push(circuit.isSchematic ? '⚡ Vector Schematic' : '🧩 ' + (circuit.diagramBadge || 'Conceptual Diagram'));
    if (topicMeta && topicMeta.topicClass !== 'specific_circuit') scopeChips.push('🏷 ' + topicMeta.label);
    if (has3dModels) scopeChips.push('🧊 Interactive 3D');
    if (qas.length) scopeChips.push('❓ ' + qas.length + ' Q&A' + (qas.length === 1 ? '' : 's'));

    if (primary && primary.sec && primary.sec.isLearned) {
      scopeChips.push(primary.sec.persisted === 'global' ? '🌐 Shared Globally' : '🌐 Saved Locally');
    }
    const scopeHtml = (scopeChips.length
      ? '<div class="ts-scope-chips">' + scopeChips.map(function (c, idx) {
          const cls = c.indexOf('Saved Locally') !== -1 || c.indexOf('Shared Globally') !== -1 ? ' ts-badge-learned' : (idx === 0 ? ' ts-badge-br' : '');
          return '<span class="ts-badge' + cls + '">' + esc(c) + '</span>';
        }).join('') + '</div>'
      : '') +
      (primary && primary.sec && primary.sec.isLearned
        ? '<div class="ts-learned-meta">' +
            '<span>' + (primary.sec.persisted === 'global'
              ? 'Downloaded from the internet &amp; cached permanently on this device and shared store.'
              : 'Downloaded from the internet &amp; saved permanently in this browser for instant offline access.') + '</span>' +
            (primary.sec.sourceUrl
              ? '<a href="' + esc(primary.sec.sourceUrl) + '" target="_blank" rel="noopener noreferrer">Source</a>'
              : '') +
            '<button type="button" class="ts-learned-del" data-on-click="topicStudioRemoveLearned(\'' + safeAttrArg(primary.sec.learnedSlug) + '\',\'' + esc(targetId) + '\')">Remove saved copy</button>' +
          '</div>'
        : '');

    const TOPIC_WHY_GUIDES = [
      [/principle of radar|range equation/i, 'Radar measures target distance by timing radio echoes at the speed of light (R = c·t/2), while the range equation reveals why doubling range requires 16× more transmit power (R_max ∝ P_t^¼).'],
      [/pulsed radar|duplexer/i, 'A pulsed radar fires intense microsecond RF bursts and listens between pulses using a fast T/R duplexer — letting one single dish act as both megaphone and ear without burning the sensitive receiver.'],
      [/radar display|a-scope|ppi/i, 'Radar displays turn raw microsecond echo voltages into human decisions: A-Scope plots amplitude vs range along one line, while PPI paints a sweeping 360° map of range and azimuth bearing.'],
      [/cw radar|mti radar/i, 'Stationary clutter (hills, buildings) drowns out airplanes on ordinary radar; CW & MTI radars exploit the Doppler frequency shift (f_d = 2·v_r/λ) to lock onto moving targets while canceling fixed echoes.'],
      [/ofc system|otdr/i, 'Fiber-optic links carry terabits per second over hair-thin glass with tiny loss (~0.2 dB/km at 1550 nm), while an OTDR sends short light pulses and reads backscattered echoes to pinpoint cable breaks down to the meter.'],
      [/thyristor family|diac|triac|sus|sbs|scs|lascr/i, 'Standard diodes only conduct one way without control; thyristors add latching P–N–P–N feedback so tiny gate pulses, light flashes, or voltage breakovers switch kilowatt AC/DC loads cleanly.'],
      [/verilog operator/i, 'Unlike C software, every Verilog operator synthesizes into real silicon wires and gates — confusing logical (&&) with bitwise (&) or reduction operators instantly changes hardware width and routing.'],
      [/adders?\s*&\s*subtractors?|combinational msi/i, 'Adders, MUXes, decoders, and encoders are the LEGO bricks of every CPU and FPGA — describing them cleanly in synthesizable Verilog lets tools map them straight onto LUTs and carry chains.'],
      [/flip-?flops?:/i, 'Flip-flops give digital hardware memory by capturing inputs strictly on a clock edge; non-blocking assignments (<=) ensure all registers update together in parallel without race conditions.'],
      [/shift registers?|synchronous counters?/i, 'Shift registers move serial streams across parallel buses (SPI/UART), while synchronous counters drive every clock pin together so timing stays sharp without ripple-delay glitches.'],
      [/moore.*sequence detector|mealy.*sequence detector/i, 'Finite State Machines recognize serial bit patterns inside protocol decoders: Moore outputs depend only on the current state (glitch-free), while Mealy reacts immediately to input changes using fewer states.'],
      [/block diagram reduction/i, 'Complex multi-loop control plants (drones, motors, HVAC) simplify algebraically via six reduction rules down to a single closed-loop transfer function C(s)/R(s) for stability analysis.'],
      [/classification of systems/i, 'Checking linearity, time-invariance, causality, and stability tells you immediately whether Fourier, Laplace, or Z-transform tools apply to a circuit or signal-processing block.'],
      [/fourier series|fourier transform pair/i, 'Fourier analysis converts messy time waveforms into clean frequency spectra — showing exactly how much bandwidth a signal needs and which harmonics a filter will pass or kill.'],
      [/initial value.*final value/i, 'IVT and FVT let you read a circuit’s instant startup value x(0⁺) and final steady-state value x(∞) straight from X(s) — saving pages of partial-fraction inverse transforms.'],
      [/z-?transform pair/i, 'The Z-transform is the discrete-time twin of Laplace: it turns difference equations inside DSP chips and digital filters into simple ratios H(z) whose poles show stability inside the unit circle.'],
      [/3g vs 4g vs 5g/i, 'Each mobile generation redesigned the radio layer — from 3G CDMA to 4G OFDMA to 5G NR beamforming & mmWave — slashing latency from ~100 ms down toward 1 ms for real-time IoT and AR.'],
      [/entrepreneur vs intrapreneur/i, 'Knowing whether a builder takes independent venture risk (entrepreneur), innovates inside an employer (intrapreneur), or optimizes operations (manager) clarifies incentives, funding, and ownership.']
    ];
    let matchedWhy = '';
    if (primary && !rawWhy && !(know && know.analogy) && !rawTip) {
      const wt = cleanTopicTitle(primary.sec.title || '');
      for (let wi = 0; wi < TOPIC_WHY_GUIDES.length; wi++) {
        if (TOPIC_WHY_GUIDES[wi][0].test(wt)) { matchedWhy = TOPIC_WHY_GUIDES[wi][1]; break; }
      }
    }

    const step1Body = rawWhy
      ? '<div class="ts-callout"><strong>Why it matters:</strong> ' + fmtInline(rawWhy) + '</div>'
      : (know && know.analogy
          ? '<div class="ts-callout"><strong>Everyday intuition:</strong> ' + esc(know.analogy) + '</div>'
          : (matchedWhy
              ? '<div class="ts-callout"><strong>Intuition &amp; why it matters:</strong> ' + esc(matchedWhy) + '</div>'
              : (rawTip
                  ? '<div class="ts-callout"><strong>Core takeaway:</strong> ' + fmtInline(rawTip) + '</div>'
                  : (effFormula
                      ? '<div class="ts-callout"><strong>Core relation:</strong> <code>' + fmtInline(effFormula) + '</code> — explore the full derivation, diagrams &amp; examples in Steps 2–5 below.</div>'
                      : (primary
                          ? '<p class="ts-p">Core lesson in <strong>' + esc(cleanCourseTitle(primary.courseName)) + '</strong> covering <em>' + esc(cleanTopicTitle(primary.sec.title)) + '</em>. Use the step-by-step explanation, schematic &amp; practice cards below.</p>'
                          : '<p class="ts-p ts-muted">No quick overview stored locally for “' + esc(sanitizeProse(res.query)) + '” — review the learning objectives below or click <b>Expand with Live AI</b>.</p>')))));
    const step1Html =
      '<div class="ts-step">' +
        '<div class="ts-step-hd"><span class="ts-step-num">1</span><h3>What It Is &amp; Everyday Intuition</h3></div>' +
        scopeHtml +
        step1Body +
        (primary && primary.ch && primary.ch.hook
          ? '<p class="ts-p ts-hook">' + fmtInline(primary.ch.hook) + '</p>'
          : '') +
      '</div>';

    const extraTablesHtml = (primary && Array.isArray(primary.sec.tables))
      ? primary.sec.tables.map(function (tb) {
          return (tb && tb.title ? '<div class="ts-subhd">' + esc(sanitizeProse(tb.title)) + '</div>' : '') + tblHtml(tb);
        }).join('')
      : '';
    const symHtml = (primary && Array.isArray(primary.sec.symbols) && primary.sec.symbols.length)
      ? '<div class="ts-subhd">Symbol Definitions</div>' + tblHtml([['Symbol', 'Meaning', 'Unit']].concat(primary.sec.symbols))
      : '';
    const matchingExtrasHtml = res.extras.length
      ? '<div class="ts-subhd">📚 Further Reading &amp; Companion Concepts</div>' +
        '<div class="ts-extras-grid">' + res.extras.slice(0, 6).map(function (e) {
          return '<div class="ts-extra-card">' +
            '<div class="ts-extra-meta">' + esc(areaName(e.branch)) + ' · ' + esc(sanitizeProse(e.ref)) + '</div>' +
            '<div class="ts-extra-t">' + esc(sanitizeProse(e.topic.t)) + '</div>' +
            '<div class="ts-extra-d">' + esc(sanitizeProse(e.topic.d)) + '</div>' +
            (e.topic.f ? '<div class="ts-formula-sm">' + fmtInline(e.topic.f) + '</div>' : '') +
          '</div>';
        }).join('') + '</div>'
      : '';

    const step2Html =
      '<div class="ts-step">' +
        '<div class="ts-step-hd"><span class="ts-step-num">2</span><h3>Complete Step-by-Step Explanation</h3></div>' +
        (primary
          ? (cleanBody ? bodyToHtml(cleanBody) : (primaryIsStub ? '<p class="ts-p ts-muted">Full worked lesson not yet authored locally for this syllabus item — click <b>Expand with Live AI</b> for a complete derivation, worked example &amp; practice problems.</p>' : '')) +
            (Array.isArray(primary.sec.steps) && primary.sec.steps.length
              ? '<div class="ts-subhd">Step-by-Step Working / Procedure</div><ol class="ts-list">' +
                primary.sec.steps.map(function (st) { return '<li>' + fmtInline(st) + '</li>'; }).join('') + '</ol>'
              : '') +
            (effFormula
              ? '<div class="ts-formula"><span class="ts-formula-lbl">Key Formula</span><code>' + fmtInline(effFormula) + '</code></div>'
              : '') +
            symHtml +
            (effTable ? tblHtml(effTable) : '') +
            extraTablesHtml +
            (primary.sec.code ? '<pre class="ts-code">' + esc(sanitizeProse(primary.sec.code)) + '</pre>' : '') +
            (effExample
              ? '<div class="ts-example"><div class="ts-subhd">✏️ Worked Example (Step-by-Step)</div>' + bodyToHtml(effExample) + '</div>'
              : '') +
            (primary.sec.mistake
              ? '<div class="ts-warn"><strong>⚠️ Common Mistake to Avoid:</strong> ' + fmtInline(primary.sec.mistake) + '</div>'
              : (rawTip ? '<div class="ts-warn"><strong>💡 Quick Tip:</strong> ' + fmtInline(rawTip) + '</div>' : ''))
          : (know && know.parts
              ? '<ul class="ts-list">' + know.parts.map(function (p) { return '<li>' + esc(p) + '</li>'; }).join('') + '</ul>' +
                (know.trick ? '<div class="ts-warn"><strong>💡 Key Trick:</strong> ' + esc(know.trick) + '</div>' : '')
              : '<p class="ts-p">No deep lesson section matched directly. Review related concepts &amp; companion topics below, or expand with Live AI.</p>')) +
        matchingExtrasHtml +
      '</div>';

    const asciiFallback = (!circuit.hasSvg && know && know.ascii)
      ? '<div class="ts-subhd">Block / Schematic Sketch</div><pre class="ts-code ts-ascii">' + esc(know.ascii) + '</pre>'
      : '';
    const classBannerCls = topicMeta.topicClass === 'circuit_family' ? ' is-family'
      : (topicMeta.topicClass === 'conceptual_topic' ? ' is-concept' : '');
    const classBannerHtml = (topicMeta && topicMeta.topicClass !== 'specific_circuit' && (topicMeta.note || topicMeta.alternatives || topicMeta.needsInfo))
      ? '<div class="ts-class-bar' + classBannerCls + '" data-topic-class="' + esc(topicMeta.topicClass) + '">' +
          '<div class="ts-class-hd"><span class="ts-class-tag">' + esc(topicMeta.label) + '</span>' +
          (topicMeta.note ? '<span>' + esc(topicMeta.note) + '</span>' : '') + '</div>' +
          (topicMeta.alternatives ? '<div><strong>Common implementations:</strong> ' + esc(topicMeta.alternatives) + '</div>' : '') +
          (topicMeta.needsInfo ? '<div><strong>Needed for a full electrical schematic:</strong> ' + esc(topicMeta.needsInfo) + '</div>' : '') +
        '</div>'
      : '';
    const step3Tag = circuit.hasSvg
      ? '<span class="ts-tag-ok">Circuit / Diagram Available</span>' +
        (!circuit.isSchematic ? '<span class="ts-tag-muted">' + esc(circuit.diagramBadge || 'Conceptual Diagram') + '</span>' : '')
      : '<span class="ts-tag-muted">Concept / Theory Topic</span>';
    const step3Html =
      '<div class="ts-step">' +
        '<div class="ts-step-hd"><span class="ts-step-num">3</span><h3>Circuit Schematic, Diagrams &amp; Interactive Analysis</h3>' +
        step3Tag +
        '</div>' +
        classBannerHtml +
        (circuit.html
          ? '<div class="ts-circuit-host">' + circuit.html + '</div>'
          : (asciiFallback || '<div class="ts-none">No circuit schematic applies directly to “' + esc(sanitizeProse(res.query)) + '” — keeping results accurate with zero unrelated diagrams.</div>')) +
      '</div>';

    const modelTabs = safeModels.length > 1
      ? '<div class="ts-pill-row">' + safeModels.map(function (entry) {
          const m = entry.model;
          const act = activeModel && activeModel.model_id === m.model_id;
          return '<button type="button" class="ts-pill ' + (act ? 'active' : '') + '" data-on-click="topicStudioPickModel(\'' + esc(m.model_id) + '\',\'' + esc(targetId) + '\')">🧊 ' + esc(m.name) + '</button>';
        }).join('') + '</div>'
      : '';
    const previewHtml = activeModel && W.EDU_3D_ENGINE && typeof W.EDU_3D_ENGINE.buildPreviewCardHtml === 'function'
      ? '<div id="' + esc(stageId) + '" class="ts-3d-host" data-search-id="' + esc(STATE.searchId) + '" data-circuit-id="' + esc(STATE.circuitId) + '" data-search-seq="' + STATE.searchSeq + '" data-model-id="' + esc(activeModel.model_id) + '">' + W.EDU_3D_ENGINE.buildPreviewCardHtml(stageId, activeModel) + '</div>'
      : '';
    const FULL_CIRCUIT_3D = new Set(['m3d_rc_filter', 'm3d_lc_oscillator', 'm3d_rc_oscillator', 'm3d_opamp_amp', 'm3d_sigma_delta_adc', 'm3d_rlc_series', 'm3d_voltage_reg', 'm3d_pcb_stackup', 'm3d_bridge_rect', 'm3d_arduino', 'm3d_8051', 'm3d_8085']);
    const CONCEPTUAL_3D = new Set(['m3d_laplace', 'm3d_em_wave', 'm3d_vectors', 'm3d_shm', 'm3d_kmap_cube', 'm3d_neural', 'm3d_si_lattice']);
    const scope3dNote = activeModel
      ? (primary && primary.sec && primary.sec.isLearned
          ? '<div class="ts-3d-scope-note"><strong>🔍 Related 3D Building Block:</strong> Showing the interactive <b>' + esc(activeModel.name) + '</b> model for conceptual reference. The exact block/circuit flow for this auto-fetched topic is shown in Step 3 above.</div>'
          : (CONCEPTUAL_3D.has(activeModel.model_id)
              ? '<div class="ts-3d-scope-note concept"><strong>📊 Conceptual 3D Visualization:</strong> Showing an interactive <b>' + esc(activeModel.name) + '</b> model to illustrate the underlying math/physics — not a physical circuit board or component cutaway.</div>'
              : (FULL_CIRCUIT_3D.has(activeModel.model_id)
                  ? '<div class="ts-3d-scope-note full"><strong>✅ Full 3D Circuit Assembly:</strong> Showing the complete interactive <b>' + esc(activeModel.name) + '</b> layout — tap pins below to inspect every stage.</div>'
                  : '<div class="ts-3d-scope-note"><strong>🔍 3D Component Zoom:</strong> Showing the internal structure of <b>' + esc(activeModel.name) + '</b> inside this topic. Other parts of the full circuit (resistors, sources, load, connections) are shown in the Step 3 schematic above.</div>')))
      : '';
    const familyNote = (activeModel && activeModel.model_id === 'm3d_scr' && /\b(?:diac|triac|sus|sbs|scs|lascr)\b/i.test(res.query + ' ' + (primary && primary.sec ? primary.sec.title : '')))
      ? '<div class="ts-callout"><strong>3D Building-Block Reference:</strong> Showing the 4-layer <b>P–N–P–N SCR</b> unit cell. <b>DIAC / TRIAC / SBS</b> use bidirectional anti-parallel P–N–P–N pairs; <b>SUS</b> adds an ~8 V Zener; <b>SCS</b> adds an anode gate (G_A); <b>LASCR</b> adds an optical window (hν).</div>'
      : '';
    const step4Html =
      '<div class="ts-step">' +
        '<div class="ts-step-hd"><span class="ts-step-num">4</span><h3>Interactive 3D Circuit / Model Simulation</h3>' +
        ((has3dModels || circuit.has3dStage) ? '<span class="ts-tag-ok">3D Available</span>' : '<span class="ts-tag-muted">No 3D Model Mapped</span>') +
        '</div>' +
        (has3dModels
          ? scope3dNote + familyNote + modelTabs + previewHtml +
            (circuit.has3dStage ? '<p class="ts-muted">Tip: A live interactive 3D circuit stage is also embedded in Step 3 above.</p>' : '')
          : (circuit.has3dStage
              ? '<div class="ts-none">Interactive 3D circuit view is rendered right inside <strong>Step 3</strong> above.</div>'
              : '<div class="ts-none">No physical 3D simulation exists for “' + esc(sanitizeProse(res.query)) + '” yet — we never substitute an unrelated 3D model.</div>')) +
      '</div>';

    const qaHtml = qas.length
      ? '<div class="ts-qa-list">' + qas.map(function (qa) {
          return '<details class="ts-qa"><summary>' +
            (qa.m ? '<span class="ts-mark">' + esc(qa.m) + 'M</span>' : '') +
            '<span>' + fmtInline(qa.q) + '</span>' +
            (qa.src ? '<span class="ts-qa-src">' + esc(sanitizeProse(qa.src)) + '</span>' : '') +
          '</summary><div class="ts-qa-a">' + bodyToHtml(qa.a) + '</div></details>';
        }).join('') + '</div>'
      : '';

    const filteredChecks = (primary && Array.isArray(primary.sec.check))
      ? primary.sec.check.filter(function (pair) { return pair && !/covered in the prescribed text|Unit \d+\.\d+ in the syllabus/i.test(String(pair[0] || '') + ' ' + String(pair[1] || '')); })
      : [];
    const checkHtml = filteredChecks.length
      ? '<div class="ts-subhd">🧠 Quick Self-Check (tap to reveal)</div>' +
        filteredChecks.map(function (pair) {
          return '<details class="ts-qa"><summary>' + fmtInline(pair[0]) + '</summary><div class="ts-qa-a">✓ ' + fmtInline(pair[1]) + '</div></details>';
        }).join('')
      : '';

    const relatedTopicsHtml = res.topics.length > 1
      ? '<div class="ts-subhd">Related Topics Found (' + res.topics.length + ' across ' + (res.branches.length || 1) + ' subject area' + (res.branches.length === 1 ? '' : 's') + ')</div>' +
        '<div class="ts-rel-grid">' + res.topics.slice(0, 12).map(function (t, i) {
          return '<button type="button" class="ts-rel-card" data-on-click="topicStudioPickTopic(' + i + ',\'' + esc(targetId) + '\')">' +
            '<span class="ts-rel-code">' + esc(areaName(t.branch)) + (t.sec.svgRaw ? ' · SVG' : '') + '</span>' +
            '<b>' + esc(cleanTopicTitle(t.sec.title)) + '</b>' +
            '<span class="ts-rel-sub">' + esc(cleanCourseTitle(t.courseName)) + '</span>' +
          '</button>';
        }).join('') + '</div>'
      : '';

    const cleanSlos = res.slos.map(function (sl) {
      return { sl: sl, text: sanitizeProse(String(sl.text || '').split(/STATE BOARD DIPLOMA/i)[0]).trim() };
    }).filter(function (item) { return !!item.text; });
    const slosHtml = cleanSlos.length
      ? '<div class="ts-subhd">🎯 Key Learning Objectives (' + cleanSlos.length + ')</div>' +
        '<div class="ts-slo-list">' + cleanSlos.slice(0, 8).map(function (item) {
          return '<button type="button" class="ts-slo-row" data-on-click="topicStudioSearch(\'' + safeAttrArg(item.text.slice(0, 48)) + '\',\'' + safeAttrArg(targetId) + '\')">' +
            '<span class="ts-badge">' + esc(areaName(item.sl.branch)) + '</span>' +
            '<span>' + esc(item.text) + '</span>' +
          '</button>';
        }).join('') + '</div>'
      : '';

    const aiBoxHtml = STATE.aiText || STATE.aiLoading
      ? '<div class="ts-ai-box">' +
          '<div class="ts-ai-hd"><span>🤖 Live AI Deep Explanation</span>' +
          (STATE.aiSource ? '<span class="ts-badge">' + esc(STATE.aiSource) + '</span>' : '') + '</div>' +
          (STATE.aiLoading
            ? '<p class="ts-muted">Generating step-by-step deep explanation…</p>'
            : '<div class="ts-ai-body">' + bodyToHtml(STATE.aiText) + '</div>') +
        '</div>'
      : '';

    const step5Html =
      '<div class="ts-step">' +
        '<div class="ts-step-hd"><span class="ts-step-num">5</span><h3>Practice Q&amp;As, Self-Check &amp; Related Topics</h3></div>' +
        qaHtml + checkHtml + relatedTopicsHtml + slosHtml +
      '</div>';

    // Quiet, non-blocking inline feedback pulse (zero popups!)
    const fbKey = res.query.toLowerCase() + '|' + (primary ? primary.sid + ':' + primary.uk : '');
    const fbState = STATE.fbGiven[fbKey] || null;
    const pulseHtml = fbState
      ? (fbState.rating > 0
          ? '<div class="ts-pulse done"><span>✓ Saved — future recommendations will prioritize topics like this.</span></div>'
          : '<div class="ts-pulse done"><span>✓ Quietly logged for future updates. Optional: what was missing?</span>' +
            '<div class="ts-pulse-tags">' +
              ['Needs 3D', 'More detail', 'Needs circuit', 'Wrong match'].map(function (tg) {
                const act = fbState.tag === tg;
                return '<button type="button" class="ts-chip ' + (act ? 'active' : '') + '" data-on-click="topicStudioPulseTag(\'' + esc(tg) + '\',\'' + esc(targetId) + '\')">' + esc(tg) + '</button>';
              }).join('') +
            '</div></div>')
      : '<div class="ts-pulse">' +
          '<span class="ts-muted">Optional silent pulse (never interrupts):</span>' +
          '<div class="ts-pulse-btns">' +
            '<button type="button" class="ts-pulse-btn" data-on-click="topicStudioPulse(1,\'' + esc(targetId) + '\')">👍 Helpful</button>' +
            '<button type="button" class="ts-pulse-btn" data-on-click="topicStudioPulse(-1,\'' + esc(targetId) + '\')">👎 Needs more</button>' +
          '</div>' +
        '</div>';

    const areaList = Array.from(new Set((res.branches || []).map(areaName)));

    box.innerHTML =
      '<div class="ts-result-shell" data-search-id="' + esc(STATE.searchId) + '" data-circuit-id="' + esc(STATE.circuitId) + '" data-search-seq="' + STATE.searchSeq + '" data-topic-class="' + esc(topicMeta.topicClass) + '" data-diagram-kind="' + esc(circuit.diagramKind || 'none') + '" data-bundle-valid="' + (bundleCheck.valid ? 'true' : 'false') + '">' +
        '<div class="ts-res-head">' +
          '<div>' +
            '<div class="ts-eyebrow">Topic Studio · ' +
              res.totalHits + ' match' + (res.totalHits === 1 ? '' : 'es') +
              (areaList.length ? ' across ' + esc(areaList.join(', ')) : '') +
              (STATE.loadingAllBranches ? ' · scanning more subjects…' : '') +
            '</div>' +
            '<h2 class="ts-res-title">' + esc(primary ? cleanTopicTitle(primary.sec.title) : res.query) + '</h2>' +
            (primary
              ? '<div class="ts-res-meta">' + esc(areaName(primary.branch)) + ' · ' + esc(cleanCourseTitle(primary.courseName)) + '</div>'
              : '') +
          '</div>' +
          '<div class="ts-actions">' +
            '<button type="button" class="btn btn-sm btn-soft" data-on-click="topicStudioAskAi(\'' + esc(targetId) + '\')">🤖 Expand with Live AI</button>' +
            '<button type="button" class="btn btn-sm" data-on-click="topicStudioClear(\'' + esc(targetId) + '\')">✕ Clear</button>' +
          '</div>' +
        '</div>' +
        (switchPills ? '<div class="ts-pill-row">' + switchPills + '</div>' : '') +
        aiBoxHtml +
        step1Html +
        step2Html +
        step3Html +
        step4Html +
        step5Html +
        pulseHtml +
      '</div>';

    try { if (typeof W.v21Bind === 'function') W.v21Bind(box); } catch (_) {}
    try { if (typeof W.v21FigBind === 'function') W.v21FigBind(box); } catch (_) {}
    try { if (typeof W.v21SimBoot === 'function') W.v21SimBoot(box); } catch (_) {}
    try { if (typeof W.v21Boot === 'function') W.v21Boot(); } catch (_) {}
    try { if (typeof W.__tsProAfterRender === 'function') W.__tsProAfterRender(res.query, targetId); } catch (_) {}

    if (activeModel && W.EDU_3D_ENGINE && typeof W.EDU_3D_ENGINE.mount === 'function') {
      const initialModeIdx = detectModeIdxForQuery(activeModel.model_id, res.query);
      const mySeq = STATE.searchSeq;
      const mySearchId = STATE.searchId;
      const myStageId = stageId;
      const myModelId = activeModel.model_id;
      _pending3dTimers[targetId] = setTimeout(function () {
        delete _pending3dTimers[targetId];
        if (STATE.searchSeq !== mySeq || STATE.searchId !== mySearchId) return;
        const el = document.getElementById(myStageId);
        if (!el) return;
        const domSeq = el.getAttribute ? el.getAttribute('data-search-seq') : String(mySeq);
        const domModel = el.getAttribute ? el.getAttribute('data-model-id') : myModelId;
        if (domSeq && domSeq !== String(mySeq)) return;
        if (domModel && domModel !== myModelId) return;
        try {
          if (typeof W.document.createElement('canvas').getContext === 'function') {
            const mountOpts = { searchId: mySearchId };
            if (initialModeIdx !== null) mountOpts.initialModeIdx = initialModeIdx;
            W.EDU_3D_ENGINE.mount(myStageId, myModelId, mountOpts);
          }
        } catch (_) {}
      }, 30);
    }
  }

  /* ---------------- Actions exposed via window (CSP-safe) ---------------- */
  function ensureAllBranchesLoaded(callback, mySeq) {
    if (STATE.branchesLoaded || typeof W.__loadAllV19Branches !== 'function') return;
    _pendingBranchCb = typeof callback === 'function' ? callback : null;
    _pendingBranchSeq = typeof mySeq === 'number' ? mySeq : STATE.searchSeq;
    if (STATE.loadingAllBranches) return;
    STATE.loadingAllBranches = true;
    W.__loadAllV19Branches()
      .then(function () {
        STATE.branchesLoaded = true;
        STATE.loadingAllBranches = false;
        const cb = _pendingBranchCb;
        const cbSeq = _pendingBranchSeq;
        _pendingBranchCb = null;
        _pendingBranchSeq = 0;
        if (typeof cb === 'function' && cbSeq === STATE.searchSeq) cb();
      })
      .catch(function () {
        STATE.loadingAllBranches = false;
        _pendingBranchCb = null;
        _pendingBranchSeq = 0;
      });
  }

  W.topicStudioSearch = function (query, targetId) {
    const q = String(query == null ? '' : query).replace(/\0/g, '').trim().slice(0, MAX_QUERY_LEN);
    const tid = targetId || 'tsInlineResults';
    if (!q) { W.topicStudioClear(tid); return; }
    flushDwell();
    // Tear down all prior search async work, timers, and 3D instances BEFORE creating the new context
    abortPendingAsync();
    clearTargetRuntime(tid);
    const ctx = makeSearchContext(q);
    STATE.query = q;
    STATE.searchId = ctx.searchId;
    STATE.circuitId = ctx.circuitId;
    ['tsHomeInput', 'tsModalInput'].forEach(function (id) {
      const inp = document.getElementById(id);
      if (inp && inp.value !== q) inp.value = q;
    });
    STATE.activeTopicIdx = 0;
    STATE.activeModelId = '';
    STATE.aiText = '';
    STATE.aiSource = '';
    STATE.aiLoading = false;
    STATE.autoLearnLoading = false;
    STATE.autoLearnStatus = '';
    STATE.autoLearnError = '';
    STATE.results = searchAll(q);
    recordSearch(STATE.results);
    renderStudioBody(tid);
    if (W.UECKD && typeof W.UECKD.isLoaded === 'function' && !W.UECKD.isLoaded() && typeof W.UECKD.ensureLoaded === 'function') {
      W.UECKD.ensureLoaded().then(function (cat) {
        if (cat && STATE.searchSeq === ctx.seq && STATE.query === q && (!STATE.results || !STATE.results.totalHits)) {
          renderStudioBody(tid);
        }
      }).catch(function () {});
    }
    ensureAllBranchesLoaded(function () {
      if (STATE.searchSeq === ctx.seq && STATE.query === q) {
        STATE.results = searchAll(q);
        recordSearch(STATE.results);
        renderStudioBody(tid);
      }
    }, ctx.seq);
  };

  W.topicStudioRunFromInput = function (inputId, targetId) {
    const inp = document.getElementById(inputId);
    if (!inp) return;
    W.topicStudioSearch(inp.value, targetId);
  };

  W.topicStudioPickRec = function (topic, targetId) {
    recordEvent('rec_click', { q: topic });
    W.topicStudioSearch(topic, targetId || 'tsInlineResults');
  };

  W.topicStudioQuick = function (topic, targetId) {
    W.topicStudioSearch(topic, targetId || 'tsInlineResults');
  };

  W.topicStudioPickTopic = function (idx, targetId) {
    const list = (STATE.results && STATE.results.topics) || [];
    const n = Number(idx);
    STATE.activeTopicIdx = Number.isFinite(n) && n >= 0 && n < list.length ? Math.floor(n) : 0;
    const t = list[STATE.activeTopicIdx];
    STATE.activeModelId = '';
    if (t) recordEvent('view_topic', { q: STATE.query, sid: t.sid + ':' + t.uk, branch: t.branch });
    renderStudioBody(targetId || 'tsInlineResults');
  };

  W.topicStudioPickModel = function (modelId, targetId) {
    STATE.activeModelId = modelId || '';
    const primary = STATE.results && STATE.results.topics[STATE.activeTopicIdx];
    recordEvent('open_3d', { q: STATE.query, sid: primary ? primary.sid + ':' + primary.uk : '', branch: primary ? primary.branch : '' });
    renderStudioBody(targetId || 'tsInlineResults');
  };

  W.topicStudioPulse = function (rating, targetId) {
    const res = STATE.results;
    if (!res || !res.query) return;
    const primary = res.topics[STATE.activeTopicIdx] || res.topics[0] || null;
    const sid = primary ? (primary.sid + ':' + primary.uk) : '';
    const fbKey = res.query.toLowerCase() + '|' + sid;
    const r = Number(rating) > 0 ? 1 : -1;
    STATE.fbGiven[fbKey] = { rating: r, tag: '' };

    const fb = getFeedback();
    fb.entries.unshift({ q: res.query, sid: primary ? primary.sid : '', uk: primary ? primary.uk : '', title: primary ? primary.sec.title : res.query, rating: r, tag: '', implicit: false, ts: Date.now() });
    saveFeedback(fb);

    const intel = getIntel();
    if (sid) intel.topicBoost[sid] = (intel.topicBoost[sid] || 0) + (r > 0 ? 1.5 : -1.5);
    saveIntel(intel);

    if (r < 0) addGap('user_flag', res.query, primary ? primary.sec.title : res.query, 'User tapped Needs more');
    renderStudioBody(targetId || 'tsInlineResults');
  };

  W.topicStudioPulseTag = function (tag, targetId) {
    const res = STATE.results;
    if (!res || !res.query) return;
    const cleanTag = ALLOWED_PULSE_TAGS.has(tag) ? tag : '';
    if (!cleanTag) return;
    const primary = res.topics[STATE.activeTopicIdx] || res.topics[0] || null;
    const sid = primary ? (primary.sid + ':' + primary.uk) : '';
    const fbKey = res.query.toLowerCase() + '|' + sid;
    STATE.fbGiven[fbKey] = { rating: -1, tag: cleanTag };

    const mapType = { 'Needs 3D': 'needs_3d', 'More detail': 'needs_depth', 'Needs circuit': 'needs_circuit', 'Wrong match': 'wrong_match' };
    addGap(mapType[cleanTag] || 'user_flag', res.query, primary ? primary.sec.title : res.query, 'User feedback: ' + cleanTag);

    const fb = getFeedback();
    if (fb.entries[0] && fb.entries[0].q === res.query) {
      fb.entries[0].tag = cleanTag;
      saveFeedback(fb);
    }
    renderStudioBody(targetId || 'tsInlineResults');
  };

  W.topicStudioClear = function (targetId) {
    flushDwell();
    abortPendingAsync();
    clearTargetRuntime(targetId || 'tsInlineResults');
    STATE.searchSeq += 1;
    STATE.searchId = '';
    STATE.circuitId = '';
    STATE.query = '';
    STATE.results = null;
    STATE.activeTopicIdx = 0;
    STATE.activeModelId = '';
    STATE.aiText = '';
    STATE.aiSource = '';
    STATE.aiLoading = false;
    STATE.autoLearnLoading = false;
    STATE.autoLearnStatus = '';
    STATE.autoLearnError = '';
    ['tsHomeInput', 'tsModalInput'].forEach(function (id) {
      const inp = document.getElementById(id);
      if (inp) inp.value = '';
    });
    renderStudioBody(targetId || 'tsInlineResults');
  };

  let _autoLearnAbort = null;
  W.topicStudioCancelAutoLearn = function (targetId) {
    if (_autoLearnAbort) { try { _autoLearnAbort.abort(); } catch (_) {} _autoLearnAbort = null; }
    STATE.autoLearnLoading = false;
    STATE.autoLearnStatus = '';
    STATE.autoLearnError = 'Auto-fetch cancelled. Click Retry Fetch & Save to try again.';
    renderStudioBody(targetId || 'tsInlineResults');
  };

  W.topicStudioRemoveLearned = function (slug, targetId) {
    const clean = slugifyTopic(slug);
    if (!clean) return;
    clearTargetRuntime(targetId || 'tsInlineResults');
    removeLearnedEntry(clean);
    delete STATE.autoLearnTried[clean];
    if (STATE.query) {
      STATE.results = searchAll(STATE.query);
    }
    if (W.showToast) W.showToast('Removed saved circuit from local library');
    renderStudioBody(targetId || 'tsInlineResults');
  };

  W.topicStudioAutoLearn = async function (query, targetId) {
    const q = String(query || STATE.query || '').replace(/\0/g, '').trim().slice(0, 120);
    const tid = targetId || 'tsInlineResults';
    if (!q || q.length < 2) return false;
    const slug = slugifyTopic(q);
    const mySeq = STATE.searchSeq;
    const mySearchId = STATE.searchId || ('srch_' + mySeq + '_' + slug.slice(0, 32));
    if (_autoLearnAbort) { try { _autoLearnAbort.abort(); } catch (_) {} }
    const ctrl = typeof AbortController === 'function' ? new AbortController() : null;
    _autoLearnAbort = ctrl;
    STATE.autoLearnTried[slug] = 1;
    STATE.autoLearnLoading = true;
    STATE.autoLearnError = '';
    STATE.autoLearnStatus = 'Checking shared library for “' + q + '”…';
    if (STATE.searchSeq === mySeq && STATE.query === q) renderStudioBody(tid);

    try {
      // 1) Fast check for already-cached entry shared across students
      let foundData = null;
      try {
        const gResp = await fetch('/api/learn?q=' + encodeURIComponent(q) + '&requestId=' + encodeURIComponent(mySearchId), {
          method: 'GET',
          signal: ctrl ? ctrl.signal : undefined
        });
        if (STATE.searchSeq !== mySeq) return false;
        if (gResp && gResp.ok) {
          const gj = await gResp.json();
          if (STATE.searchSeq !== mySeq) return false;
          if (gj && gj.requestId && gj.requestId !== mySearchId) return false;
          if (gj && gj.found && gj.entry) foundData = gj;
        }
      } catch (e) {
        if (e && e.name === 'AbortError') return false;
      }

      if (STATE.searchSeq !== mySeq) return false;

      // 2) Miss -> fetch from internet, sanitize, save permanently on server (if Redis configured) & return
      if (!foundData) {
        STATE.autoLearnStatus = 'Fetching textbook explanation & schematic from the internet…';
        if (STATE.searchSeq === mySeq && STATE.query === q) renderStudioBody(tid);
        const pResp = await fetch('/api/learn', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ query: q, requestId: mySearchId }),
          signal: ctrl ? ctrl.signal : undefined
        });
        if (STATE.searchSeq !== mySeq) return false;
        if (pResp && pResp.ok) {
          const pj = await pResp.json();
          if (STATE.searchSeq !== mySeq) return false;
          if (pj && pj.requestId && pj.requestId !== mySearchId) return false;
          if (pj && pj.ok && pj.entry) foundData = pj;
        } else {
          let errMsg = 'Web lookup returned HTTP ' + (pResp ? pResp.status : 'error') + '.';
          try {
            const ej = pResp ? await pResp.json() : null;
            if (ej && ej.error) errMsg = String(ej.error);
            if (ej && ej.sources && typeof ej.sources === 'object') {
              const bits = ['ai', 'wiki', 'ddg']
                .filter(function (k) { return ej.sources[k]; })
                .map(function (k) { return k + ':' + String(ej.sources[k]).slice(0, 24); });
              if (bits.length) errMsg += ' (' + bits.join(', ') + ')';
            }
          } catch (_) {}
          throw new Error(errMsg);
        }
      }

      if (!foundData || !foundData.entry) throw new Error('Incomplete circuit data received.');
      // Verify entry belongs to the requested slug so mismatched server payloads can never poison another topic
      const entrySlug = slugifyTopic(foundData.entry.slug || '');
      if (entrySlug && slug && entrySlug !== slug) throw new Error('Mismatched topic response ignored.');
      const saved = saveLearnedEntry(Object.assign({}, foundData.entry, { slug: slug }), foundData.persisted);
      if (!saved) throw new Error('Received entry failed validation.');

      // Reject outdated responses if a newer search started while waiting
      if (STATE.searchSeq !== mySeq || STATE.query !== q) return false;

      STATE.autoLearnLoading = false;
      STATE.autoLearnStatus = '';
      STATE.autoLearnError = '';
      if (W.showToast) {
        W.showToast(foundData.persisted === 'global'
          ? 'Saved locally & shared for all future students!'
          : 'Saved permanently to this browser for offline use!');
      }
      STATE.results = searchAll(q);
      STATE.activeTopicIdx = 0;
      renderStudioBody(tid);
      return true;
    } catch (err) {
      if (err && err.name === 'AbortError') return false;
      if (STATE.searchSeq !== mySeq || STATE.query !== q) return false;
      STATE.autoLearnLoading = false;
      STATE.autoLearnStatus = '';
      STATE.autoLearnError = (err && err.message) ? String(err.message) : 'Could not reach the internet right now.';
      renderStudioBody(tid);
      return false;
    } finally {
      if (_autoLearnAbort === ctrl) _autoLearnAbort = null;
    }
  };

  W.topicStudioToggleBook = function (show) {
    const wrap = document.getElementById('bookLegacyWrap');
    const studio = document.getElementById('tsHomeWidget');
    if (!wrap) return;
    const open = !!show;
    wrap.classList.toggle('book-legacy-collapsed', !open);
    if (open) {
      wrap.hidden = false;
      wrap.removeAttribute('hidden');
      wrap.removeAttribute('aria-hidden');
      if (typeof W.renderBook === 'function') W.renderBook();
    } else {
      wrap.hidden = true;
      wrap.setAttribute('hidden', '');
      wrap.setAttribute('aria-hidden', 'true');
    }
    if (studio) studio.style.display = open ? 'none' : '';
  };

  W.topicStudioOpenBook = function (sid, unitIdx, si) {
    if (/^ts_/.test(String(sid || ''))) return;
    recordEvent('open_book', { q: STATE.query, sid: sid + ':u' + ((Number(unitIdx) || 0) + 1) });
    W.topicStudioCloseModal();
    W.topicStudioToggleBook(true);
    if (typeof W.v14OpenTopic === 'function') W.v14OpenTopic(sid, unitIdx, si || 0);
  };

  W.topicStudioExportFeedback = function () {
    const payload = {
      exportedAt: new Date().toISOString(),
      intel: getIntel(),
      feedback: getFeedback(),
      summary: analyzePatterns()
    };
    const json = JSON.stringify(payload, null, 2);
    try {
      const blob = new Blob([json], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'topic-studio-feedback-' + new Date().toISOString().slice(0, 10) + '.json';
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(function () { URL.revokeObjectURL(url); }, 3000);
      if (W.showToast) W.showToast('Update log JSON exported');
    } catch (_) {
      return payload;
    }
    return payload;
  };

  W.topicStudioResetIntel = function () {
    try {
      W.localStorage.removeItem(INTEL_KEY);
      W.localStorage.removeItem(FEEDBACK_KEY);
    } catch (_) {}
    STATE.fbGiven = {};
    renderIntelPanel('tsIntelHost');
    if (W.showToast) W.showToast('Local search patterns & feedback cleared');
  };

  let _aiRevealTimer = null;
  function cancelAiReveal() {
    if (_aiRevealTimer) { clearInterval(_aiRevealTimer); _aiRevealTimer = null; }
  }

  W.topicStudioAskAi = async function (targetId) {
    const tid = targetId || 'tsInlineResults';
    const res = STATE.results;
    const q = STATE.query || (res && res.query) || '';
    if (!q) return;
    cancelAiReveal();
    const primary = res && res.topics && res.topics[STATE.activeTopicIdx];
    recordEvent('ask_ai', { q: q, sid: primary ? primary.sid + ':' + primary.uk : '', branch: primary ? primary.branch : '' });

    const matchedModel = res && res.models && res.models[0] ? res.models[0].model : null;
    const modeCtx = matchedModel && W.EDU_3D_ENGINE && W.EDU_3D_ENGINE.MODEL_MODES && W.EDU_3D_ENGINE.MODEL_MODES[matchedModel.model_id]
      ? 'Required operating modes to cover accurately:\n' + W.EDU_3D_ENGINE.MODEL_MODES[matchedModel.model_id].map(function (md) {
          return '- ' + md.label + ' (' + md.cond + ' | ' + md.junctions + '): ' + md.path;
        }).join('\n')
      : '';
    const sys = [
      'You are an expert engineering and science tutor.',
      'Explain the user topic step-by-step like a clear textbook: (1) Definition & everyday intuition, (2) Construction / block diagram explanation, (3) Working principle & exact carrier/current flow paths step-by-step, (4) ALL possible operating modes / cases in a structured table (condition, junction/barrier states, carrier direction, current/switch state), (5) Key equations with SI units, (6) One solved numerical example, (7) Common mistakes & 2 quick review questions.',
      'CRITICAL PHYSICS ACCURACY RULE: Never invert or randomize electron/hole flow directions. Electrons (e⁻) always move opposite to conventional current (I); holes (h⁺) move in the same direction as I. Explicitly state exact terminal-to-terminal paths (e.g., PN diode: e⁻ N→P, h⁺/I_D P→N; BJT NPN: e⁻ E→B→C + small I_B; MOSFET/JFET: e⁻ S→D; SCR: e⁻ K→A & I_A/h⁺ A→K; CMOS: PMOS h⁺ V_DD→OUT, NMOS e⁻ GND→OUT) and never skip blocking, cutoff, breakdown/breakover, reverse-active, triode/linear, or pinch-off cases.',
      modeCtx,
      primary ? ('Reference context: ' + cleanCourseTitle(primary.courseName) + ' — ' + cleanTopicTitle(primary.sec.title) + '\n' + String(primary.sec.body || '').slice(0, 900)) : ''
    ].filter(Boolean).join('\n');

    if (typeof W.v13CallFreeOnlineAi !== 'function') {
      if (typeof W.openAiDrawer === 'function') W.openAiDrawer('Explain "' + q + '" step by step with exact carrier flow paths, all operating modes/cases, equations & worked example.', primary ? primary.sid : undefined);
      return;
    }
    STATE.aiLoading = true;
    STATE.aiText = '';
    const mySeq = STATE.searchSeq;
    renderStudioBody(tid);
    let fullText = '';
    try {
      const reply = await W.v13CallFreeOnlineAi(sys, 'Explain "' + q + '" step by step including exact electron/hole flow paths and ALL operating modes/cases (blocking, conduction, breakdown/breakover, cutoff, active, saturation, triode/pinch-off as applicable).', []);
      if (STATE.searchSeq !== mySeq || STATE.query !== q) return;
      STATE.aiLoading = false;
      fullText = (reply && reply.text) ? String(reply.text) : 'No response returned. Open the Study AI Drawer to configure a provider.';
      STATE.aiSource = (reply && reply.provider) ? reply.provider : 'Live AI';
    } catch (_) {
      if (STATE.searchSeq !== mySeq || STATE.query !== q) return;
      STATE.aiLoading = false;
      fullText = 'Live AI is unavailable right now (offline or API key not configured). All matched textbook explanations, SVG diagrams, and 3D models above work offline!';
      STATE.aiSource = 'Offline Notice';
    }
    const reduced = W.matchMedia && W.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced || fullText.length < 80 || typeof setInterval !== 'function') {
      STATE.aiText = fullText;
      renderStudioBody(tid);
      return;
    }
    const words = fullText.split(/(\s+)/);
    const step = Math.max(4, Math.ceil(words.length / 18));
    let idx = step;
    STATE.aiText = words.slice(0, idx).join('');
    renderStudioBody(tid);
    _aiRevealTimer = setInterval(function () {
      if (STATE.searchSeq !== mySeq || STATE.query !== q) { cancelAiReveal(); return; }
      idx = Math.min(words.length, idx + step);
      STATE.aiText = words.slice(0, idx).join('');
      renderStudioBody(tid);
      if (idx >= words.length) cancelAiReveal();
    }, 32);
  };

  /* ---------------- Full-screen Modal Studio (reachable from any tab / Ctrl+K) ---------------- */
  let modalEl = null;
  function ensureStudioModal() {
    if (modalEl && document.body.contains(modalEl)) return modalEl;
    modalEl = document.createElement('div');
    modalEl.id = 'topicStudioModal';
    modalEl.className = 'ts-modal';
    modalEl.innerHTML =
      '<div class="ts-modal-backdrop" data-on-click="topicStudioCloseModal()"></div>' +
      '<div class="ts-modal-dialog" role="dialog" aria-modal="true" aria-label="Topic Studio">' +
        '<div class="ts-modal-top">' +
          '<span class="ts-modal-logo">⚡ Topic Studio</span>' +
          '<button type="button" class="btn btn-sm" data-on-click="topicStudioCloseModal()" aria-label="Close Topic Studio">✕ Close</button>' +
        '</div>' +
        '<div class="ts-search-bar">' +
          '<span class="ts-search-ic">🔎</span>' +
          '<input id="tsModalInput" type="search" maxlength="200" autocomplete="off" placeholder="Search ANY topic — step-by-step explanation, circuit &amp; 3D simulation…" data-on-enter="topicStudioRunFromInput(\'tsModalInput\',\'tsModalResults\')">' +
          '<button type="button" class="btn btn-primary" data-on-click="topicStudioRunFromInput(\'tsModalInput\',\'tsModalResults\')">Explain →</button>' +
        '</div>' +
        '<div id="tsModalResults" class="ts-modal-results"></div>' +
      '</div>';
    document.body.appendChild(modalEl);
    return modalEl;
  }

  W.openTopicStudio = function (prefill) {
    ensureStudioModal();
    if (typeof W.v14CloseSearch === 'function') W.v14CloseSearch();
    modalEl.classList.add('open');
    const inp = document.getElementById('tsModalInput');
    if (inp) {
      inp.value = prefill || STATE.query || '';
      setTimeout(function () { try { inp.focus(); } catch (_) {} }, 40);
    }
    if (prefill && String(prefill).trim()) {
      W.topicStudioSearch(prefill, 'tsModalResults');
    } else if (STATE.results) {
      renderStudioBody('tsModalResults');
    }
  };

  W.topicStudioCloseModal = function () {
    flushDwell();
    clearTargetRuntime('tsModalResults');
    if (modalEl) modalEl.classList.remove('open');
  };

  /* ---------------- Mount Ultra-Clean Search-First Landing on #tab-book ---------------- */
  function mountHomeStudioBar() {
    const bookTab = document.getElementById('tab-book');
    if (bookTab && !document.getElementById('tsHomeWidget')) {
      const widget = document.createElement('section');
      widget.id = 'tsHomeWidget';
      widget.className = 'ts-home-widget ts-minimal-hero';
      widget.innerHTML =
        '<div class="ts-search-hero">' +
          '<button type="button" class="ts-hero-brand ts-simple-brand" data-on-click="topicStudioClear(\'tsInlineResults\')">Topic Studio</button>' +
          '<p class="ts-hero-sub">Search any engineering or science topic — explanation, circuit diagram &amp; 3D simulation.</p>' +
          '<div class="ts-search-bar ts-search-bar-lg">' +
            '<span class="ts-search-ic">🔎</span>' +
            '<input id="tsHomeInput" type="search" maxlength="200" autocomplete="off" placeholder="Search any topic…" data-on-enter="topicStudioRunFromInput(\'tsHomeInput\',\'tsInlineResults\')">' +
            '<button type="button" class="btn btn-primary" data-on-click="topicStudioRunFromInput(\'tsHomeInput\',\'tsInlineResults\')">Search →</button>' +
          '</div>' +
        '</div>' +
        '<div id="tsInlineResults" class="ts-inline-results"></div>' +
        '<div id="tsIntelHost" class="ts-intel-host"></div>';

      bookTab.insertBefore(widget, bookTab.firstChild);
      if (STATE.results && STATE.query) {
        const inp = document.getElementById('tsHomeInput');
        if (inp) inp.value = STATE.query;
        renderStudioBody('tsInlineResults');
      } else {
        renderIntelPanel('tsIntelHost');
      }
    }

    const tbActions = document.querySelector('.topbar-actions');
    if (tbActions && !document.getElementById('btnOpenTopicStudio')) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.id = 'btnOpenTopicStudio';
      btn.className = 'btn btn-primary btn-sm';
      btn.setAttribute('data-on-click', "openTopicStudio('')");
      btn.title = 'Search ANY topic for step-by-step explanation, circuit diagram & 3D simulation';
      btn.textContent = '⚡ Topic Studio';
      tbActions.insertBefore(btn, tbActions.firstChild);
    }
  }

  // Automatically reveal the full book reader when a specific unit is opened programmatically or from a link
  if (typeof W.selectBookUnit === 'function' && !W.selectBookUnit._tsWrap) {
    const _origSelect = W.selectBookUnit;
    W.selectBookUnit = function () {
      W.topicStudioToggleBook(true);
      return _origSelect.apply(this, arguments);
    };
    W.selectBookUnit._tsWrap = true;
  }

  // Expose pure inspection hooks for tests & diagnostics
  W.__topicStudioSearchAll = searchAll;
  W.__topicStudioModelsCount = function () { return Object.keys(MODEL_ALIASES).length; };
  W.__topicStudioRecommendations = computeRecommendations;
  W.__topicStudioPatterns = analyzePatterns;
  W.__topicStudioIntel = getIntel;
  W.__topicStudioFeedback = getFeedback;
  W.__topicStudioSanitizeSvg = sanitizeSvg;
  W.__topicStudioSanitizeLearnedSvg = sanitizeLearnedSvg;
  W.__topicStudioClassify = classifyTopic;
  W.__topicStudioClassifyDiagram = classifyDiagramType;
  W.__topicStudioValidateBundle = validateRenderBundle;
  W.__topicStudioIsModelAllowed = isModelAllowedForQuery;
  W.__topicStudioLearned = function () { return LEARNED_TOPICS.slice(); };
  W.__topicStudioSaveLearned = saveLearnedEntry;
  W.__topicStudioRemoveLearned = removeLearnedEntry;
  W.__topicStudioState = function () {
    return {
      query: STATE.query,
      searchSeq: STATE.searchSeq,
      searchId: STATE.searchId,
      circuitId: STATE.circuitId,
      activeTopicIdx: STATE.activeTopicIdx,
      activeModelId: STATE.activeModelId,
      activeStages: Object.assign({}, _activeStageIds),
      pendingTimers: Object.keys(_pending3dTimers)
    };
  };

  // Hydrate previously auto-learned circuits from localStorage on startup
  loadLearnedTopics();

  // Hook Home renderer cleanly
  const origRenderHome = W.v14RenderHome;
  if (typeof origRenderHome === 'function' && !origRenderHome._tsHooked) {
    W.v14RenderHome = function () {
      const r = origRenderHome.apply(this, arguments);
      try { mountHomeStudioBar(); } catch (_) {}
      return r;
    };
    W.v14RenderHome._tsHooked = true;
  }

  // Listen to delegated clicks inside Studio for passive QA/3D telemetry
  document.addEventListener('click', function (ev) {
    const t = ev && ev.target;
    if (!t || typeof t.closest !== 'function') return;
    if (t.closest('.ts-qa summary')) {
      recordEvent('expand_qa', { q: STATE.query });
    } else if (t.closest('.v13-launch-3d-btn')) {
      const primary = STATE.results && STATE.results.topics && STATE.results.topics[STATE.activeTopicIdx];
      recordEvent('open_3d', { q: STATE.query, sid: primary ? primary.sid + ':' + primary.uk : '', branch: primary ? primary.branch : '' });
    }
  }, false);

  document.addEventListener('keydown', function (ev) {
    if (ev && ev.key === 'Escape' && modalEl && modalEl.classList.contains('open')) {
      W.topicStudioCloseModal();
    }
  });

  if (typeof W.addEventListener === 'function') {
    W.addEventListener('beforeunload', flushDwell);
  }

  W.__tsSanitizeProse = sanitizeProse;
  try { mountHomeStudioBar(); } catch (_) {}
})();
