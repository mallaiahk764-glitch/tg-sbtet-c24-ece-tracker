/* ==========================================================================
   TG SBTET Study Hub — Universal Topic Studio (05-topic-studio.js)
   Search-first learning engine: type ANY topic → searches across ALL
   branches, courses, units, SLOs, Textbook Chapters, Textbook Companion
   Extras, 2D circuit schematics, and all 30 interactive 3D models → renders
   a unified step-by-step explainer with diagrams, live 3D simulation,
   worked examples, exam Q&As, related cross-branch results & on-demand AI.
   Strictly CSP-safe (zero inline event handlers, zero eval/Function).
   ========================================================================== */
(function () {
  'use strict';
  const W = window;

  function esc(s) {
    if (typeof W.__escapeHtml === 'function') return W.__escapeHtml(s);
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  function fmtInline(s) {
    // Escapes everything first, then applies tiny safe markdown subset
    let out = esc(s);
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

  function tblHtml(rows) {
    if (!Array.isArray(rows) || !rows.length) return '';
    const head = rows[0];
    const body = rows.slice(1);
    return '<div class="ts-tbl-wrap"><table class="ts-tbl"><thead><tr>' +
      head.map(function (c) { return '<th>' + fmtInline(c) + '</th>'; }).join('') +
      '</tr></thead><tbody>' +
      body.map(function (r) {
        return '<tr>' + r.map(function (c) { return '<td>' + fmtInline(c) + '</td>'; }).join('') + '</tr>';
      }).join('') +
      '</tbody></table></div>';
  }

  /* ---------------- Curated keywords for all 30 EDU_3D_ENGINE models ---------------- */
  const MODEL_ALIASES = {
    m3d_resistor: ['resistor', 'resistance', 'color code', 'colour code', 'carbon film', 'ohm', 'ohms law', 'axial'],
    m3d_capacitor: ['capacitor', 'capacitance', 'dielectric', 'parallel plate', 'rc transient', 'esr', 'farad'],
    m3d_inductor: ['inductor', 'inductance', 'solenoid', 'coil', 'ferrite', 'choke', 'henry', 'flux', 'lenz'],
    m3d_transformer: ['transformer', 'step down', 'step up', 'turns ratio', 'mutual inductance', 'eddy current', 'hysteresis', 'laminated core', 'faraday', 'rectifier'],
    m3d_toroid: ['toroid', 'toroidal', 'ring core', 'choke', 'stray flux'],
    m3d_relay: ['relay', 'spdt', 'electromagnetic relay', 'armature', 'flyback diode', 'contactor'],
    m3d_si_lattice: ['silicon', 'crystal lattice', 'intrinsic', 'extrinsic', 'doping', 'pentavalent', 'trivalent', 'semiconductor', 'covalent bond', 'n-type', 'p-type'],
    m3d_pn_junction: ['pn junction', 'diode', 'depletion', 'rectifier', 'half wave', 'full wave', 'bridge rectifier', 'zener', 'forward bias', 'reverse bias', 'barrier potential', 'clipper', 'clamper'],
    m3d_bjt_npn: ['bjt', 'npn', 'pnp', 'bipolar junction', 'common emitter', 'ce amplifier', 'q-point', 'biasing', 'base current', 'collector current', 'thermal runaway'],
    m3d_jfet: ['jfet', 'pinch off', 'pinch-off', 'field effect transistor', 'drain characteristics', 'transconductance'],
    m3d_mosfet: ['mosfet', 'nmos', 'pmos', 'mos transistor', 'enhancement', 'depletion mosfet', 'insulated gate', 'gate oxide', 'threshold voltage', 'channel inversion', 'vlsi', 'wafer', 'photolithography'],
    m3d_heatsink: ['heatsink', 'heat sink', 'to-220', 'power transistor', 'thermal resistance', 'power dissipation', 'cooling fin'],
    m3d_kmap_cube: ['k-map', 'kmap', 'karnaugh', 'boolean', 'gray code', 'logic simplification', 'minterm', 'maxterm', 'hypercube', 'digital logic'],
    m3d_em_wave: ['em wave', 'electromagnetic wave', 'maxwell', 'poynting', 'polarization', 'transverse wave', 'propagation'],
    m3d_crt_tube: ['crt', 'cro', 'cathode ray', 'oscilloscope', 'electron gun', 'deflection plate', 'phosphor screen'],
    m3d_8085: ['8085', 'microprocessor', 'opcode', 'accumulator', 'alu', 'address bus', 'data bus', 'flag register'],
    m3d_8051: ['8051', 'microcontroller', 'sfr', 'port 0', 'timer 0', 'uart', 'keil', 'embedded'],
    m3d_coax: ['coax', 'coaxial', 'transmission line', 'characteristic impedance', 'vswr', 'smith chart', 'reflection coefficient'],
    m3d_dipole: ['dipole', 'antenna', 'half wave dipole', 'radiation pattern', 'gain', 'directivity', 'friis', 'yagi'],
    m3d_waveguide: ['waveguide', 'te10', 'microwave', 'cutoff frequency', 'hollow guide', 's-parameter', 'cavity'],
    m3d_cmos_inv: ['cmos', 'inverter', 'p-well', 'n-well', 'twin-tub', 'twin tub', 'latch-up', 'latchup', 'vlsi fabrication', 'cmos fabrication', 'stick diagram', 'static power'],
    m3d_satellite: ['satellite', 'geo', 'meo', 'leo', 'orbit', 'transponder', 'uplink', 'downlink', 'footprint', 'link budget'],
    m3d_fiber: ['optical fiber', 'optical fibre', 'fiber optic', 'total internal reflection', 'numerical aperture', 'snell', 'single mode', 'multimode', 'dispersion', 'dwm', 'dwdm'],
    m3d_fpga: ['fpga', 'clb', 'lookup table', 'lut', 'verilog', 'hdl', 'cpld', 'asic', 'synthesis'],
    m3d_scr: ['scr', 'thyristor', 'triac', 'diac', 'snubber', 'power electronics', 'latching current', 'holding current', 'firing angle', 'controlled rectifier'],
    m3d_laplace: ['laplace', 'pole zero', 'pole-zero', 'transfer function', 's-plane', 'bibo stability', 'heaviside'],
    m3d_arduino: ['arduino', 'uno', 'atmega328', 'iot', 'esp32', 'pwm', 'gpio', 'adc'],
    m3d_neural: ['neural network', 'mlp', 'perceptron', 'deep learning', 'backpropagation', 'activation function', 'softmax', 'self-attention', 'transformer architecture', 'ai model'],
    m3d_vectors: ['vector', 'cross product', 'right hand rule', 'dot product', 'curl', 'gradient', 'divergence'],
    m3d_shm: ['shm', 'simple harmonic', 'spring mass', 'oscillation', 'pendulum', 'angular frequency', 'damping', 'resonance mechanical']
  };

  /* ---------------- Stop words & tokenizer ---------------- */
  const STOP_WORDS = new Set([
    'a', 'an', 'the', 'is', 'are', 'was', 'were', 'be', 'been', 'of', 'to', 'in', 'on', 'at', 'by',
    'for', 'with', 'about', 'from', 'and', 'or', 'as', 'into', 'that', 'this', 'what', 'how', 'why',
    'when', 'where', 'which', 'who', 'explain', 'detail', 'details', 'detailed', 'step', 'steps',
    'give', 'me', 'show', 'tell', 'please', 'full', 'complete', 'circuit', 'diagram', 'simulation',
    'sim', '3d', 'model', 'using', 'working', 'principle', 'note', 'notes', 'textbook', 'topic',
    'related', 'all', 'find', 'search', 'and', 'its', 'their', 'if', 'available'
  ]);

  function tokenize(raw) {
    const clean = String(raw || '').toLowerCase().replace(/[^a-z0-9.+\-\s]/g, ' ').trim();
    const parts = clean.split(/\s+/).filter(Boolean);
    const meaningful = parts.filter(function (w) { return w.length >= 2 && !STOP_WORDS.has(w); });
    return {
      raw: clean,
      all: parts,
      tokens: meaningful.length ? meaningful : parts.filter(function (w) { return w.length >= 2; })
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

  /* ---------------- Multi-source search across ENTIRE corpus ---------------- */
  function scoreText(hay, qObj, weights) {
    if (!hay) return 0;
    const low = String(hay).toLowerCase();
    let score = 0;
    const phrase = qObj.tokens.join(' ');
    if (phrase.length >= 3 && low.includes(phrase)) score += weights.phrase;
    if (qObj.raw.length >= 3 && qObj.raw !== phrase && low.includes(qObj.raw)) score += weights.phrase;
    let hits = 0;
    qObj.tokens.forEach(function (t) {
      if (low.includes(t)) {
        hits++;
        // Word-boundary bonus
        const escT = t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        if (new RegExp('\\b' + escT + '\\b').test(low)) score += weights.word;
        else score += weights.sub;
      }
    });
    if (qObj.tokens.length > 1 && hits === qObj.tokens.length) score += weights.allMatch;
    return score;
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
      // Match whole aliases (multi-word aliases must match as full phrase, never just "wave" from "half wave"!)
      const exactAliasHits = aliases.filter(function (a) {
        if (phrase.length >= 3 && phrase.includes(a)) return true;
        if (a.includes(' ')) return qObj.raw.includes(a);
        return qObj.tokens.includes(a);
      });
      if (exactAliasHits.length) {
        s += 60 + exactAliasHits.length * 30;
      }
      // Never leak BJT model onto pure MOSFET/CMOS queries
      if (m.model_id === 'm3d_bjt_npn' && /\b(mosfet|cmos|nmos|pmos|jfet)\b/.test(qObj.raw) && !/\bbjt\b|\bnpn\b|\bpnp\b/.test(qObj.raw)) {
        s = 0;
      }
      if (m.model_id === 'm3d_neural' && /\btransformer\b/.test(qObj.raw) && !/\b(ai|neural|deep|attention|llm|gpt|nlp)\b/.test(qObj.raw)) {
        s = 0;
      }
      if (s >= 45) out.push({ model: m, score: s });
    });
    out.sort(function (a, b) { return b.score - a.score; });
    return out.slice(0, 4);
  }

  function tokenMatchRatio(text, qObj) {
    if (!qObj.tokens.length) return 0;
    const low = String(text || '').toLowerCase();
    let hits = 0;
    qObj.tokens.forEach(function (t) {
      const escT = t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      if (new RegExp('\\b' + escT + '\\b').test(low)) hits++;
    });
    return hits / qObj.tokens.length;
  }

  function searchAll(query) {
    const qObj = tokenize(query);
    if (!qObj.tokens.length) {
      return { query: String(query || '').trim(), qObj, topics: [], extras: [], slos: [], models: [], totalBranchesSearched: 0 };
    }

    const bd = typeof W.__v13BookData === 'function' ? W.__v13BookData() : (W.BOOK_DATA || {});
    const meta = courseMetaMap();
    const seenTopicKey = new Set();
    const topics = [];

    Object.keys(bd || {}).forEach(function (cid) {
      const course = bd[cid];
      if (!course || typeof course !== 'object') return;
      const cm = meta[cid] || { id: cid, code: cid.toUpperCase(), name: cid.toUpperCase(), branch: 'C-24', sem: 0 };
      Object.keys(course).forEach(function (uk) {
        const ch = course[uk];
        if (!ch || !Array.isArray(ch.sections)) return;
        const unitIdx = Math.max(0, (parseInt(String(uk).replace(/\D/g, ''), 10) || 1) - 1);
        const uTitle = ch.title || ('Unit ' + (unitIdx + 1));

        ch.sections.forEach(function (sec, si) {
          if (!sec || !sec.title) return;
          const allHay = (cm.code + ' ' + cm.name + ' ' + uTitle + ' ' + sec.title + ' ' + (sec.formula || '') + ' ' + (sec.body || ''));
          const ratio = tokenMatchRatio(allHay, qObj);
          const titleRatio = tokenMatchRatio(cm.name + ' ' + uTitle + ' ' + sec.title, qObj);
          if (qObj.tokens.length >= 2 && ratio < 0.5 && titleRatio < 0.5) return;
          let s = 0;
          s += scoreText(sec.title, qObj, { phrase: 140, word: 38, sub: 8, allMatch: 80 });
          s += scoreText(cm.code + ' ' + cm.name, qObj, { phrase: 110, word: 28, sub: 5, allMatch: 55 });
          s += scoreText(uTitle, qObj, { phrase: 55, word: 14, sub: 4, allMatch: 25 });
          s += scoreText(sec.formula || '', qObj, { phrase: 50, word: 14, sub: 4, allMatch: 15 });
          s += scoreText(sec.body || '', qObj, { phrase: 38, word: 7, sub: 1, allMatch: 20 });
          s += scoreText((sec.steps || []).join(' '), qObj, { phrase: 24, word: 5, sub: 1, allMatch: 8 });
          s += scoreText((sec.example || ''), qObj, { phrase: 18, word: 4, sub: 1, allMatch: 6 });
          if (sec.svgRaw) s += 8;
          if (sec.v11) s += 10;
          if (W.TEXTBOOK_CHAPTERS && W.TEXTBOOK_CHAPTERS[cid] && W.TEXTBOOK_CHAPTERS[cid][uk]) s += 20;

          if (s >= 28 && ratio > 0) {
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
    topics.sort(function (a, b) { return b.score - a.score; });

    // Search TEXTBOOK_EXTRAS (31 courses / 118 units / 190 companion topics)
    const extras = [];
    const tx = W.TEXTBOOK_EXTRAS || {};
    Object.keys(tx).forEach(function (cid) {
      const cm = meta[cid] || { id: cid, code: cid.toUpperCase(), name: cid.toUpperCase(), branch: 'C-24', sem: 0 };
      Object.keys(tx[cid] || {}).forEach(function (uk) {
        const entry = tx[cid][uk];
        const unitIdx = Math.max(0, (parseInt(String(uk).replace(/\D/g, ''), 10) || 1) - 1);
        (entry.topics || []).forEach(function (tp) {
          const exHay = cm.code + ' ' + cm.name + ' ' + (tp.t || '') + ' ' + (tp.d || '') + ' ' + (tp.f || '');
          const exRatio = tokenMatchRatio(exHay, qObj);
          if (qObj.tokens.length >= 2 && exRatio < 0.5) return;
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

    // Search V11_OFFICIAL_SYLLABUS SLOs
    const slos = [];
    const syl = W.V11_OFFICIAL_SYLLABUS || {};
    Object.keys(syl).forEach(function (cid) {
      const co = syl[cid];
      if (!co || !co.units) return;
      const cm = meta[cid] || { id: cid, code: (co.code || cid.toUpperCase()), name: (co.name || cid.toUpperCase()), branch: 'EC' };
      Object.keys(co.units).forEach(function (uk) {
        const u = co.units[uk];
        const unitIdx = Math.max(0, (parseInt(String(uk).replace(/\D/g, ''), 10) || 1) - 1);
        (u.slos || []).forEach(function (sl) {
          const text = typeof sl === 'string' ? sl : (sl.text || sl.t || sl.title || '');
          const code = typeof sl === 'string' ? '' : (sl.code || sl.id || '');
          const slRatio = tokenMatchRatio(text + ' ' + code, qObj);
          if (qObj.tokens.length >= 2 && slRatio < 0.5) return;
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

    // Search all 30 physical 3D models
    const models = searchModels(qObj);

    const branchSet = new Set();
    topics.forEach(function (t) { branchSet.add(t.branch); });
    extras.forEach(function (t) { branchSet.add(t.branch); });
    slos.forEach(function (t) { branchSet.add(t.branch); });

    return {
      query: String(query || '').trim(),
      qObj: qObj,
      topics: topics,
      extras: extras.slice(0, 12),
      slos: slos.slice(0, 12),
      models: models,
      branches: Array.from(branchSet),
      totalHits: topics.length + extras.length + slos.length + models.length
    };
  }

  /* ---------------- Studio state ---------------- */
  const STATE = {
    query: '',
    results: null,
    activeTopicIdx: 0,
    activeModelId: '',
    aiText: '',
    aiSource: '',
    aiLoading: false,
    loadingAllBranches: false,
    branchesLoaded: false
  };

  const QUICK_TOPICS = [
    'PN Junction Diode',
    'Half-Wave Rectifier',
    'CMOS Fabrication',
    'BJT CE Amplifier',
    'Transformer',
    '4-Band Resistor',
    '8051 Microcontroller',
    'Optical Fiber',
    'Three-Phase Power',
    'Mohr’s Circle',
    'Carnot Cycle',
    'Shannon Capacity'
  ];

  /* ---------------- Build matching V21 circuit/diagram HTML safely ---------------- */
  function buildCircuitHtml(query, primaryTopic) {
    if (typeof W.V21_TOPIC !== 'function') return { html: '', has3dStage: false, hasSvg: false };
    const ctx = primaryTopic
      ? {
          sid: primaryTopic.sid,
          title: primaryTopic.sec.title || query,
          body: (primaryTopic.sec.body || '') + ' ' + query,
          formula: primaryTopic.sec.formula || ''
        }
      : {
          sid: '',
          title: query,
          body: query
        };
    let v21Html = '';
    try {
      v21Html = W.V21_TOPIC(ctx) || '';
      if (!v21Html && primaryTopic && query) {
        v21Html = W.V21_TOPIC({ sid: primaryTopic.sid, title: query, body: query }) || '';
      }
    } catch (_) {
      v21Html = '';
    }
    // Check direct inline SVG / V11 SVG attached to the primary section
    let primarySvg = '';
    if (primaryTopic && primaryTopic.sec) {
      if (primaryTopic.sec.svgRaw) {
        primarySvg = '<figure class="ts-fig">' + primaryTopic.sec.svgRaw +
          '<figcaption>' + esc(primaryTopic.sec.title) + ' (' + esc(primaryTopic.code) + ' · ' + esc(primaryTopic.uk.toUpperCase()) + ')</figcaption></figure>';
      } else if (primaryTopic.sec.svg && W.V11_SVGS && W.V11_SVGS[primaryTopic.sec.svg]) {
        primarySvg = '<figure class="ts-fig">' + W.V11_SVGS[primaryTopic.sec.svg] +
          '<figcaption>' + esc(primaryTopic.sec.title) + ' (' + esc(primaryTopic.code) + ' · ' + esc(primaryTopic.uk.toUpperCase()) + ')</figcaption></figure>';
      }
    }
    const combined = primarySvg + v21Html;
    return {
      html: combined,
      hasPrimarySvg: !!primarySvg,
      hasV21: !!v21Html,
      has3dStage: v21Html.includes('v21-pane-3d') || v21Html.includes('v21-stage'),
      hasSvg: !!primarySvg || v21Html.includes('<svg')
    };
  }

  /* ---------------- Collect relevant Q&As & flashcards across matches ---------------- */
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
        if (s > 0 || out.length < 4) push(qa.q, qa.a, qa.m, primary.code + ' ' + primary.uk.toUpperCase());
      });
    }
    res.topics.slice(1, 5).forEach(function (t) {
      if (t.ch && Array.isArray(t.ch.qa)) {
        t.ch.qa.slice(0, 2).forEach(function (qa) {
          if (scoreText((qa.q || '') + ' ' + (qa.a || ''), res.qObj, { phrase: 18, word: 4, sub: 1, allMatch: 6 }) >= 4) {
            push(qa.q, qa.a, qa.m, t.code + ' ' + t.uk.toUpperCase());
          }
        });
      }
    });
    return out.slice(0, 8);
  }

  /* ---------------- Render the full Studio results HTML ---------------- */
  function renderStudioBody(targetId) {
    const box = document.getElementById(targetId);
    if (!box) return;
    const res = STATE.results;
    if (!res || !res.query) {
      box.innerHTML = '';
      return;
    }

    if (!res.totalHits && !STATE.aiText) {
      const loadingNote = STATE.loadingAllBranches
        ? '<p class="ts-muted">Searching all remaining C-24 branches right now…</p>'
        : '';
      box.innerHTML = '<div class="ts-card ts-empty">' +
        '<h3>No exact syllabus match found for “' + esc(res.query) + '”</h3>' +
        loadingNote +
        '<p class="ts-p">You can still get a complete step-by-step explanation using Live AI Tutor, or try one of the quick engineering topics below.</p>' +
        '<div class="ts-actions">' +
          '<button type="button" class="btn btn-primary" data-on-click="topicStudioAskAi(\'' + esc(targetId) + '\')">🤖 Explain “' + esc(res.query) + '” with Live AI</button>' +
          '<button type="button" class="btn" data-on-click="topicStudioClear(\'' + esc(targetId) + '\')">Clear Search</button>' +
        '</div>' +
      '</div>';
      return;
    }

    const primary = res.topics[STATE.activeTopicIdx] || res.topics[0] || null;
    const know = typeof W._aiFindKnowledge === 'function' ? W._aiFindKnowledge(primary ? primary.sec.title : res.query) : null;
    const circuit = buildCircuitHtml(res.query, primary);
    const has3dModels = res.models.length > 0;
    const activeModel = has3dModels
      ? (res.models.find(function (x) { return x.model.model_id === STATE.activeModelId; }) || res.models[0]).model
      : null;
    const qas = collectQa(res, primary);

    const stageId = 'ts3dStage_' + targetId.replace(/[^a-zA-Z0-9_]/g, '');

    /* Cross-branch / multi-source match pills */
    const switchPills = res.topics.slice(0, 8).map(function (t, i) {
      const active = i === STATE.activeTopicIdx;
      return '<button type="button" class="ts-pill ' + (active ? 'active' : '') + '" data-on-click="topicStudioPickTopic(' + i + ',\'' + esc(targetId) + '\')">' +
        '<span class="ts-pill-code">' + esc(t.code) + ' · U' + (t.unitIdx + 1) + '</span> ' +
        esc(String(t.sec.title || '').replace(/^\d+(?:\.\d+)*\.?\s*/, '').slice(0, 42)) +
      '</button>';
    }).join('');

    /* Step 1 — Intuition & Overview */
    const step1Html =
      '<div class="ts-step">' +
        '<div class="ts-step-hd"><span class="ts-step-num">1</span><h3>What It Is &amp; Everyday Intuition</h3></div>' +
        (primary && primary.sec.why
          ? '<div class="ts-callout"><strong>Why it matters:</strong> ' + fmtInline(primary.sec.why) + '</div>'
          : (know && know.analogy
              ? '<div class="ts-callout"><strong>Everyday intuition:</strong> ' + esc(know.analogy) + '</div>'
              : '')) +
        (primary && Array.isArray(primary.sec.slos) && primary.sec.slos.length
          ? '<div class="ts-badges">' + primary.sec.slos.map(function (s) { return '<span class="ts-badge">SLO ' + esc(s) + '</span>'; }).join('') + '</div>'
          : '') +
        (primary && primary.ch && primary.ch.hook
          ? '<p class="ts-p ts-hook">' + fmtInline(primary.ch.hook) + '</p>'
          : '') +
      '</div>';

    /* Step 2 — Full Step-by-Step Explanation, Formulas, Tables & Worked Example */
    const extraTablesHtml = (primary && Array.isArray(primary.sec.tables))
      ? primary.sec.tables.map(function (tb) {
          return (tb && tb.title ? '<div class="ts-subhd">' + esc(tb.title) + '</div>' : '') + tblHtml(tb.rows || tb);
        }).join('')
      : '';
    const symHtml = (primary && Array.isArray(primary.sec.symbols) && primary.sec.symbols.length)
      ? '<div class="ts-subhd">Symbol Definitions</div>' + tblHtml([['Symbol', 'Meaning', 'Unit']].concat(primary.sec.symbols))
      : '';
    const matchingExtrasHtml = res.extras.length
      ? '<div class="ts-subhd">📚 Related Textbook Companion Topics (Beyond Syllabus)</div>' +
        '<div class="ts-extras-grid">' + res.extras.slice(0, 6).map(function (e) {
          return '<div class="ts-extra-card">' +
            '<div class="ts-extra-meta">' + esc(e.code) + ' · U' + (e.unitIdx + 1) + ' · ' + esc(e.ref) + '</div>' +
            '<div class="ts-extra-t">' + esc(e.topic.t) + '</div>' +
            '<div class="ts-extra-d">' + esc(e.topic.d) + '</div>' +
            (e.topic.f ? '<div class="ts-formula-sm">' + fmtInline(e.topic.f) + '</div>' : '') +
          '</div>';
        }).join('') + '</div>'
      : '';

    const step2Html =
      '<div class="ts-step">' +
        '<div class="ts-step-hd"><span class="ts-step-num">2</span><h3>Complete Step-by-Step Explanation</h3></div>' +
        (primary
          ? bodyToHtml(primary.sec.body || '') +
            (Array.isArray(primary.sec.steps) && primary.sec.steps.length
              ? '<div class="ts-subhd">Step-by-Step Working / Procedure</div><ol class="ts-list">' +
                primary.sec.steps.map(function (st) { return '<li>' + fmtInline(st) + '</li>'; }).join('') + '</ol>'
              : '') +
            (primary.sec.formula
              ? '<div class="ts-formula"><span class="ts-formula-lbl">Key Formula</span><code>' + fmtInline(primary.sec.formula) + '</code></div>'
              : '') +
            symHtml +
            (primary.sec.table ? tblHtml(primary.sec.table) : '') +
            extraTablesHtml +
            (primary.sec.code ? '<pre class="ts-code">' + esc(primary.sec.code) + '</pre>' : '') +
            (primary.sec.example
              ? '<div class="ts-example"><div class="ts-subhd">✏️ Worked Example (Step-by-Step)</div>' + bodyToHtml(primary.sec.example) + '</div>'
              : '') +
            (primary.sec.mistake
              ? '<div class="ts-warn"><strong>⚠️ Common Mistake to Avoid:</strong> ' + fmtInline(primary.sec.mistake) + '</div>'
              : (primary.sec.tip ? '<div class="ts-warn"><strong>💡 Exam Tip:</strong> ' + fmtInline(primary.sec.tip) + '</div>' : ''))
          : (know && know.parts
              ? '<ul class="ts-list">' + know.parts.map(function (p) { return '<li>' + esc(p) + '</li>'; }).join('') + '</ul>' +
                (know.trick ? '<div class="ts-warn"><strong>💡 Key Trick:</strong> ' + esc(know.trick) + '</div>' : '')
              : '<p class="ts-p">No deep lesson section matched directly. Review the matching SLOs &amp; companion topics below, or expand with Live AI.</p>')) +
        matchingExtrasHtml +
      '</div>';

    /* Step 3 — 2D Circuit Schematic & Diagrams */
    const asciiFallback = (!circuit.hasSvg && know && know.ascii)
      ? '<div class="ts-subhd">Block / Schematic Sketch</div><pre class="ts-code ts-ascii">' + esc(know.ascii) + '</pre>'
      : '';
    const step3Html =
      '<div class="ts-step">' +
        '<div class="ts-step-hd"><span class="ts-step-num">3</span><h3>Circuit Schematic, Diagrams &amp; Interactive Analysis</h3>' +
        (circuit.hasSvg ? '<span class="ts-tag-ok">Circuit / Diagram Available</span>' : '<span class="ts-tag-muted">Concept / Theory Topic</span>') +
        '</div>' +
        (circuit.html
          ? '<div class="ts-circuit-host">' + circuit.html + '</div>'
          : (asciiFallback || '<div class="ts-none">No circuit schematic applies directly to “' + esc(res.query) + '” — keeping this page accurate with zero unrelated diagrams. Try searching a circuit topic (e.g. <em>PN Junction Diode</em>, <em>Half-Wave Rectifier</em>, <em>BJT CE Amplifier</em>, or <em>Transformer</em>) to see full schematics &amp; simulations.</div>')) +
      '</div>';

    /* Step 4 — Interactive 3D Simulation */
    const modelTabs = res.models.length > 1
      ? '<div class="ts-pill-row">' + res.models.map(function (entry) {
          const m = entry.model;
          const act = activeModel && activeModel.model_id === m.model_id;
          return '<button type="button" class="ts-pill ' + (act ? 'active' : '') + '" data-on-click="topicStudioPickModel(\'' + esc(m.model_id) + '\',\'' + esc(targetId) + '\')">🧊 ' + esc(m.name) + '</button>';
        }).join('') + '</div>'
      : '';
    const previewHtml = activeModel && W.EDU_3D_ENGINE && typeof W.EDU_3D_ENGINE.buildPreviewCardHtml === 'function'
      ? '<div id="' + esc(stageId) + '" class="ts-3d-host">' + W.EDU_3D_ENGINE.buildPreviewCardHtml(stageId, activeModel) + '</div>'
      : '';
    const step4Html =
      '<div class="ts-step">' +
        '<div class="ts-step-hd"><span class="ts-step-num">4</span><h3>Interactive 3D Circuit / Model Simulation</h3>' +
        ((has3dModels || circuit.has3dStage) ? '<span class="ts-tag-ok">3D Available</span>' : '<span class="ts-tag-muted">No 3D Model Mapped</span>') +
        '</div>' +
        (has3dModels
          ? modelTabs + previewHtml +
            (circuit.has3dStage ? '<p class="ts-muted">Tip: A live interactive 3D circuit stage is also embedded in Step 3 above (drag to rotate, scroll/buttons to zoom).</p>' : '')
          : (circuit.has3dStage
              ? '<div class="ts-none">Interactive 3D circuit view is rendered right inside <strong>Step 3</strong> above — drag to rotate, spin, or inspect every component.</div>'
              : '<div class="ts-none">No physical 3D simulation exists for “' + esc(res.query) + '” yet — we never substitute an unrelated 3D model.</div>')) +
      '</div>';

    /* Step 5 — Exam Q&As, Quick Self-Check, Live AI & ALL Related Results */
    const qaHtml = qas.length
      ? '<div class="ts-qa-list">' + qas.map(function (qa) {
          return '<details class="ts-qa"><summary>' +
            (qa.m ? '<span class="ts-mark">' + esc(qa.m) + 'M</span>' : '') +
            '<span>' + fmtInline(qa.q) + '</span>' +
            (qa.src ? '<span class="ts-qa-src">' + esc(qa.src) + '</span>' : '') +
          '</summary><div class="ts-qa-a">' + bodyToHtml(qa.a) + '</div></details>';
        }).join('') + '</div>'
      : '';

    const checkHtml = (primary && Array.isArray(primary.sec.check) && primary.sec.check.length)
      ? '<div class="ts-subhd">🧠 Quick Self-Check (tap to reveal)</div>' +
        primary.sec.check.map(function (pair) {
          return '<details class="ts-qa"><summary>' + fmtInline(pair[0]) + '</summary><div class="ts-qa-a">✓ ' + fmtInline(pair[1]) + '</div></details>';
        }).join('')
      : '';

    const relatedTopicsHtml = res.topics.length > 1
      ? '<div class="ts-subhd">All Related Topics Found (' + res.topics.length + ' across ' + (res.branches.length || 1) + ' branch' + (res.branches.length === 1 ? '' : 'es') + ')</div>' +
        '<div class="ts-rel-grid">' + res.topics.slice(0, 12).map(function (t, i) {
          return '<button type="button" class="ts-rel-card" data-on-click="topicStudioPickTopic(' + i + ',\'' + esc(targetId) + '\')">' +
            '<span class="ts-rel-code">' + esc(t.code) + ' · U' + (t.unitIdx + 1) + (t.sec.svgRaw ? ' · SVG' : '') + '</span>' +
            '<b>' + esc(t.sec.title) + '</b>' +
            '<span class="ts-rel-sub">' + esc(t.courseName) + '</span>' +
          '</button>';
        }).join('') + '</div>'
      : '';

    const slosHtml = res.slos.length
      ? '<div class="ts-subhd">🎯 Matching Official C-24 Syllabus SLOs (' + res.slos.length + ')</div>' +
        '<div class="ts-slo-list">' + res.slos.slice(0, 8).map(function (sl) {
          return '<button type="button" class="ts-slo-row" data-on-click="v14OpenTopic(\'' + esc(sl.sid) + '\',' + sl.unitIdx + ',0);topicStudioCloseModal()">' +
            '<span class="ts-badge">' + esc(sl.code) + (sl.sloCode ? ' · ' + esc(sl.sloCode) : '') + '</span>' +
            '<span>' + esc(sl.text) + '</span>' +
          '</button>';
        }).join('') + '</div>'
      : '';

    const aiBoxHtml = STATE.aiText || STATE.aiLoading
      ? '<div class="ts-ai-box">' +
          '<div class="ts-ai-hd"><span>🤖 Live AI Deep Explanation</span>' +
          (STATE.aiSource ? '<span class="ts-badge">' + esc(STATE.aiSource) + '</span>' : '') + '</div>' +
          (STATE.aiLoading
            ? '<p class="ts-muted">Generating step-by-step deep explanation grounded in C-24 context…</p>'
            : '<div class="ts-ai-body">' + bodyToHtml(STATE.aiText) + '</div>') +
        '</div>'
      : '';

    const step5Html =
      '<div class="ts-step">' +
        '<div class="ts-step-hd"><span class="ts-step-num">5</span><h3>Solved Exam Q&amp;As, Self-Check &amp; Related Results</h3></div>' +
        qaHtml + checkHtml + relatedTopicsHtml + slosHtml +
      '</div>';

    /* Final HTML shell */
    const openBookBtn = primary
      ? '<button type="button" class="btn btn-sm btn-primary" data-on-click="v14OpenTopic(\'' + esc(primary.sid) + '\',' + primary.unitIdx + ',' + primary.si + ');topicStudioCloseModal()">📖 Open Full Unit in Book →</button>'
      : '';

    box.innerHTML =
      '<div class="ts-result-shell">' +
        '<div class="ts-res-head">' +
          '<div>' +
            '<div class="ts-eyebrow">Universal Topic Studio · ' +
              res.totalHits + ' match' + (res.totalHits === 1 ? '' : 'es') +
              (res.branches.length ? ' across ' + esc(res.branches.join(', ')) : '') +
              (STATE.loadingAllBranches ? ' · scanning more branches…' : '') +
            '</div>' +
            '<h2 class="ts-res-title">' + esc(primary ? primary.sec.title : res.query) + '</h2>' +
            (primary
              ? '<div class="ts-res-meta">' + esc(primary.code) + ' · ' + esc(primary.courseName) + ' · Unit ' + (primary.unitIdx + 1) + ' (' + esc(primary.unitTitle) + ')</div>'
              : '') +
          '</div>' +
          '<div class="ts-actions">' +
            openBookBtn +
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
      '</div>';

    // Bind V21 interactive zoom/pan/simulation controls safely
    try { if (typeof W.v21Bind === 'function') W.v21Bind(box); } catch (_) {}
    try { if (typeof W.v21FigBind === 'function') W.v21FigBind(box); } catch (_) {}
    try { if (typeof W.v21SimBoot === 'function') W.v21SimBoot(box); } catch (_) {}
    try { if (typeof W.v21Boot === 'function') W.v21Boot(); } catch (_) {}

    // Auto-mount the top 3D model when a real canvas browser environment is present
    if (activeModel && W.EDU_3D_ENGINE && typeof W.EDU_3D_ENGINE.mount === 'function') {
      setTimeout(function () {
        const el = document.getElementById(stageId);
        if (!el) return;
        try {
          if (typeof W.document.createElement('canvas').getContext === 'function') {
            W.EDU_3D_ENGINE.mount(stageId, activeModel.model_id);
          }
        } catch (_) {}
      }, 30);
    }
  }

  /* ---------------- Actions exposed via window (CSP-safe) ---------------- */
  function ensureAllBranchesLoaded(callback) {
    if (STATE.branchesLoaded || typeof W.__loadAllV19Branches !== 'function') return;
    if (STATE.loadingAllBranches) return;
    STATE.loadingAllBranches = true;
    W.__loadAllV19Branches()
      .then(function () {
        STATE.branchesLoaded = true;
        STATE.loadingAllBranches = false;
        if (typeof callback === 'function') callback();
      })
      .catch(function () {
        STATE.loadingAllBranches = false;
      });
  }

  W.topicStudioSearch = function (query, targetId) {
    const q = String(query || '').trim();
    const tid = targetId || 'tsInlineResults';
    if (!q) { W.topicStudioClear(tid); return; }
    // Sync inputs
    ['tsHomeInput', 'tsModalInput'].forEach(function (id) {
      const inp = document.getElementById(id);
      if (inp && inp.value !== q) inp.value = q;
    });
    STATE.query = q;
    STATE.activeTopicIdx = 0;
    STATE.activeModelId = '';
    STATE.aiText = '';
    STATE.aiSource = '';
    STATE.aiLoading = false;
    STATE.results = searchAll(q);
    renderStudioBody(tid);
    ensureAllBranchesLoaded(function () {
      if (STATE.query === q) {
        STATE.results = searchAll(q);
        renderStudioBody(tid);
      }
    });
    const el = document.getElementById(tid);
    if (el && typeof el.scrollIntoView === 'function') {
      try { el.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); } catch (_) {}
    }
  };

  W.topicStudioRunFromInput = function (inputId, targetId) {
    const inp = document.getElementById(inputId);
    if (!inp) return;
    W.topicStudioSearch(inp.value, targetId);
  };

  W.topicStudioQuick = function (topic, targetId) {
    const tid = targetId || 'tsInlineResults';
    W.topicStudioSearch(topic, tid);
  };

  W.topicStudioPickTopic = function (idx, targetId) {
    STATE.activeTopicIdx = Number(idx) || 0;
    STATE.activeModelId = '';
    renderStudioBody(targetId || 'tsInlineResults');
  };

  W.topicStudioPickModel = function (modelId, targetId) {
    STATE.activeModelId = modelId || '';
    renderStudioBody(targetId || 'tsInlineResults');
  };

  W.topicStudioClear = function (targetId) {
    STATE.query = '';
    STATE.results = null;
    STATE.aiText = '';
    STATE.aiSource = '';
    STATE.aiLoading = false;
    ['tsHomeInput', 'tsModalInput'].forEach(function (id) {
      const inp = document.getElementById(id);
      if (inp) inp.value = '';
    });
    const box = document.getElementById(targetId || 'tsInlineResults');
    if (box) box.innerHTML = '';
  };

  W.topicStudioAskAi = async function (targetId) {
    const tid = targetId || 'tsInlineResults';
    const res = STATE.results;
    const q = STATE.query || (res && res.query) || '';
    if (!q) return;
    const primary = res && res.topics && res.topics[STATE.activeTopicIdx];
    const sys = [
      'You are an expert TG SBTET C-24 Diploma engineering tutor.',
      'Explain the user topic step-by-step like a clear textbook: (1) Definition & everyday intuition, (2) Construction / block diagram explanation, (3) Working principle step-by-step, (4) Key equations with SI units, (5) One solved numerical example, (6) Common exam mistakes & 2 viva questions.',
      primary ? ('Official reference context: ' + primary.code + ' ' + primary.courseName + ' — ' + primary.sec.title + '\n' + String(primary.sec.body || '').slice(0, 900)) : ''
    ].filter(Boolean).join('\n');

    if (typeof W.v13CallFreeOnlineAi !== 'function') {
      if (typeof W.openAiDrawer === 'function') W.openAiDrawer('Explain "' + q + '" step by step with diagram notes, equations & worked example.', primary ? primary.sid : undefined);
      return;
    }
    STATE.aiLoading = true;
    STATE.aiText = '';
    renderStudioBody(tid);
    try {
      const reply = await W.v13CallFreeOnlineAi(sys, 'Explain "' + q + '" step by step with full details.', []);
      STATE.aiLoading = false;
      STATE.aiText = (reply && reply.text) ? String(reply.text) : 'No response returned. Open the Study AI Drawer to try another provider or offline search.';
      STATE.aiSource = (reply && reply.provider) ? reply.provider : 'Live AI';
    } catch (err) {
      STATE.aiLoading = false;
      STATE.aiText = 'Live AI is unavailable right now (offline or API key not configured on this server). Every matched textbook explanation, SVG diagram, and 3D model above is available offline! You can also click "Ask Study AI" in the corner to configure a key or use offline Q&A.';
      STATE.aiSource = 'Offline Notice';
    }
    renderStudioBody(tid);
  };

  /* ---------------- Full-screen Modal Studio (from ANY tab / Ctrl+K) ---------------- */
  let modalEl = null;
  function ensureStudioModal() {
    if (modalEl && document.body.contains(modalEl)) return modalEl;
    modalEl = document.createElement('div');
    modalEl.id = 'topicStudioModal';
    modalEl.className = 'ts-modal';
    modalEl.innerHTML =
      '<div class="ts-modal-backdrop" data-on-click="topicStudioCloseModal()"></div>' +
      '<div class="ts-modal-dialog" role="dialog" aria-modal="true" aria-label="Universal Topic Studio">' +
        '<div class="ts-modal-top">' +
          '<span class="ts-modal-logo">⚡ Universal Topic Studio</span>' +
          '<button type="button" class="btn btn-sm" data-on-click="topicStudioCloseModal()" aria-label="Close Topic Studio">✕ Close</button>' +
        '</div>' +
        '<div class="ts-search-bar">' +
          '<span class="ts-search-ic">🔎</span>' +
          '<input id="tsModalInput" type="search" autocomplete="off" placeholder="Search ANY topic across all branches — e.g. half wave rectifier, CMOS fabrication, BJT, Mohr circle…" data-on-enter="topicStudioRunFromInput(\'tsModalInput\',\'tsModalResults\')">' +
          '<button type="button" class="btn btn-primary" data-on-click="topicStudioRunFromInput(\'tsModalInput\',\'tsModalResults\')">Explain →</button>' +
        '</div>' +
        '<div class="ts-quick-row">' +
          QUICK_TOPICS.slice(0, 8).map(function (tp) {
            return '<button type="button" class="ts-chip" data-on-click="topicStudioQuick(\'' + esc(tp) + '\',\'tsModalResults\')">' + esc(tp) + '</button>';
          }).join('') +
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
    if (modalEl) modalEl.classList.remove('open');
  };

  /* ---------------- Mount Universal Search Bar at top of default landing (#tab-book) ---------------- */
  function mountHomeStudioBar() {
    // 1. Always-visible search-first bar on the default landing tab (#tab-book)
    const bookTab = document.getElementById('tab-book');
    if (bookTab && !document.getElementById('tsHomeWidget')) {
      const widget = document.createElement('section');
      widget.id = 'tsHomeWidget';
      widget.className = 'ts-home-widget';
      widget.innerHTML =
        '<div class="ts-home-head">' +
          '<div>' +
            '<div class="ts-eyebrow">⚡ Instant Search-First Learning · All Branches + Circuits + 3D</div>' +
            '<h2 class="ts-home-title">Search any topic — get a full step-by-step explanation, circuit &amp; 3D simulation</h2>' +
          '</div>' +
        '</div>' +
        '<div class="ts-search-bar">' +
          '<span class="ts-search-ic">🔎</span>' +
          '<input id="tsHomeInput" type="search" autocomplete="off" placeholder="Try: Half-Wave Rectifier, CMOS Fabrication, BJT CE Amplifier, Transformer, Optical Fiber, Carnot Cycle…" data-on-enter="topicStudioRunFromInput(\'tsHomeInput\',\'tsInlineResults\')">' +
          '<button type="button" class="btn btn-primary" data-on-click="topicStudioRunFromInput(\'tsHomeInput\',\'tsInlineResults\')">Search &amp; Explain →</button>' +
        '</div>' +
        '<div class="ts-quick-row">' +
          '<span class="ts-quick-lbl">Popular:</span>' +
          QUICK_TOPICS.map(function (tp) {
            return '<button type="button" class="ts-chip" data-on-click="topicStudioQuick(\'' + esc(tp) + '\',\'tsInlineResults\')">' + esc(tp) + '</button>';
          }).join('') +
        '</div>' +
        '<div id="tsInlineResults" class="ts-inline-results"></div>';

      bookTab.insertBefore(widget, bookTab.firstChild);
      if (STATE.results && STATE.query) {
        const inp = document.getElementById('tsHomeInput');
        if (inp) inp.value = STATE.query;
        renderStudioBody('tsInlineResults');
      }
    }

    // 2. Also ensure a quick launcher sits in the topbar so Topic Studio is 1 click from every tab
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

  // Expose search helper cleanly for tests and inspection
  W.__topicStudioSearchAll = searchAll;
  W.__topicStudioModelsCount = function () { return Object.keys(MODEL_ALIASES).length; };

  // Hook Home renderer so Universal Topic Studio always mounts right after hero
  const origRenderHome = W.v14RenderHome;
  if (typeof origRenderHome === 'function' && !origRenderHome._tsHooked) {
    W.v14RenderHome = function () {
      const r = origRenderHome.apply(this, arguments);
      try { mountHomeStudioBar(); } catch (_) {}
      return r;
    };
    W.v14RenderHome._tsHooked = true;
  }

  // Escape closes studio modal
  document.addEventListener('keydown', function (ev) {
    if (ev && ev.key === 'Escape' && modalEl && modalEl.classList.contains('open')) {
      W.topicStudioCloseModal();
    }
  });

  // Boot immediately if Home already rendered
  try { mountHomeStudioBar(); } catch (_) {}
})();
