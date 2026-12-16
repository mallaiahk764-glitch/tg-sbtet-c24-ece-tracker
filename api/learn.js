// Vercel Serverless Auto-Learn & Persistent Circuit Library (/api/learn)
// When a student searches a circuit or topic not yet in the local bundle:
//   1. GET /api/learn?q=<query>  -> checks persistent store (Upstash Redis when configured,
//      else bounded warm-instance cache) so repeat searches by ANY student return instantly.
//   2. POST /api/learn { query } -> runs AI (strict 5.5s timeout), Wikipedia Search API +
//      Summary + Full Extracts, and DuckDuckGo Instant Answer IN PARALLEL so the endpoint
//      always resolves fast (well inside Vercel Hobby's 10s limit) even when legacy public
//      AI proxies hang or Wikipedia article titles differ from the query (e.g.
//      "Sigma-Delta Analog-to-Digital Converter" -> "Delta-sigma modulation").
//      Strictly sanitizes SVG & fields before saving permanently (zero TTL in Redis).
'use strict';

const crypto = require('node:crypto');
const { createRateLimiter } = require('./_rate-limit');

const MAX_BODY_BYTES = 4 * 1024;
const MAX_QUERY_LEN = 120;
const MAX_SVG_LEN = 24000;
const MAX_MEM_ENTRIES = 300;
const REDIS_HASH_KEY = 'ts:learned:v1';
const AI_TIMEOUT_MS = 5500;
const WIKI_TIMEOUT_MS = 4500;
const DDG_TIMEOUT_MS = 3500;
const USER_AGENT = 'TopicStudio/1.0 (https://tg-sbtet-c24-ece-tracker.vercel.app; educational)';

const ALLOWED_MODEL_IDS = new Set([
  '', 'm3d_opamp_amp', 'm3d_sigma_delta_adc', 'm3d_lc_oscillator', 'm3d_rc_oscillator', 'm3d_rc_filter',
  'm3d_rlc_series', 'm3d_voltage_reg', 'm3d_bridge_rect', 'm3d_logic_gate',
  'm3d_pn_junction', 'm3d_bjt_npn', 'm3d_mosfet', 'm3d_jfet', 'm3d_scr',
  'm3d_resistor', 'm3d_capacitor', 'm3d_inductor', 'm3d_transformer', 'm3d_pcb_stackup',
  'm3d_ic_dip8', 'm3d_em_wave', 'm3d_fiber', 'm3d_dipole', 'm3d_radar_dish', 'm3d_motor'
]);

const memStore = new Map();
const limiter = createRateLimiter({ namespace: 'learn', windowMs: 60 * 1000, max: 12, maxKeys: 2000 });

function resolveAllowedOrigin(req) {
  const origin = req && req.headers && req.headers.origin;
  if (!origin) return '';
  const envList = (process.env.ALLOWED_ORIGINS || '')
    .split(',')
    .map(s => s.trim())
    .filter(Boolean);
  const allowed = envList.length
    ? envList
    : [
        'https://topic-studio.vercel.app',
        'https://tg-sbtet-c24-ece-tracker.vercel.app',
        'http://localhost:3000',
        'http://127.0.0.1:3000'
      ];
  if (allowed.includes('*')) return '*';
  if (allowed.includes(origin)) return origin;
  if (/^https:\/\/(?:topic-studio|tg-sbtet-c24-ece-tracker)-[a-z0-9-]+\.vercel\.app$/i.test(origin)) {
    return origin;
  }
  return '';
}

function setSecurityHeaders(res, origin) {
  res.setHeader('Allow', 'GET, POST, OPTIONS');
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Cross-Origin-Resource-Policy', 'same-origin');
  res.setHeader('Vary', 'Origin');
  if (origin) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  }
}

function sanitizeQuery(raw) {
  return String(raw == null ? '' : raw)
    .replace(/[\r\n\t\0<>]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, MAX_QUERY_LEN);
}

function sanitizeRequestId(raw) {
  const s = String(raw == null ? '' : raw).trim();
  return /^[a-zA-Z0-9_-]{1,64}$/.test(s) ? s : '';
}

function slugify(q) {
  const base = sanitizeQuery(q)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 64);
  if (base) return base;
  return 't_' + crypto.createHash('sha1').update(String(q || '')).digest('hex').slice(0, 10);
}

function cleanText(raw, maxLen) {
  return String(raw == null ? '' : raw)
    .replace(/\0/g, '')
    .trim()
    .slice(0, maxLen);
}

function escXml(raw) {
  return String(raw == null ? '' : raw)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function sanitizeSvg(raw) {
  let s = String(raw == null ? '' : raw).trim();
  if (!s || s.length > MAX_SVG_LEN) return '';
  if (!/<svg[\s>]/i.test(s) || !/<\/svg>/i.test(s)) return '';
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

function classifyTopicServer(query, title) {
  const hay = String((query || '') + ' ' + (title || '')).trim();
  if (/active\s+noise\s+cancell|noise[- ]?cancell\w*|\banc\b/i.test(hay)) {
    return {
      topicClass: 'system_or_application',
      diagramType: 'conceptual_block',
      architectureNote: 'Active Noise Cancellation is a system/application with multiple valid architectures (analog feedforward/feedback op-amp inversion vs digital DSP/MCU adaptive LMS/FIR filtering).',
      needsInfo: 'Specify analog vs digital (DSP/MCU) architecture, feedforward vs feedback mic placement, anti-noise speaker driver stage, and power supply before drawing a complete electrical schematic.'
    };
  }
  if (/digital\s+filter|\bfir\b|\biir\b|kalman|adaptive\s+filter/i.test(hay)) {
    return {
      topicClass: 'system_or_application',
      diagramType: 'conceptual_block',
      architectureNote: 'Digital/adaptive filters are discrete-time signal-processing algorithms (implemented in DSP, FPGA, or MCU software) rather than fixed passive RC/analog schematics.',
      needsInfo: 'Specify FIR vs IIR topology, filter order, sampling rate, coefficient design method, and target hardware (DSP/FPGA/MCU).'
    };
  }
  if (/sigma[- ]?delta|delta[- ]?sigma/i.test(hay)) {
    return {
      topicClass: 'specific_circuit',
      diagramType: 'conceptual_block',
      architectureNote: 'Mixed-signal oversampling converter architecture combining an analog loop modulator and digital decimation filter.',
      needsInfo: 'Specify modulator order (1st/2nd), oversampling ratio (OSR), and switched-capacitor vs continuous-time loop implementation for transistor-level schematics.'
    };
  }
  if (/phase[- ]?locked|\bpll\b|superhet|radar|transceiver|feedback\s+control|pid\s+control|control\s+system|audio\s+system|iot\s+/i.test(hay)) {
    return {
      topicClass: 'system_or_application',
      diagramType: 'conceptual_block',
      architectureNote: 'Multi-stage electronic system or closed-loop architecture; a block diagram summarizes signal flow rather than a single component-level schematic.',
      needsInfo: 'Specify subsystem IC/topology (analog vs digital), operating frequency/bandwidth, supply rails, and interface stages.'
    };
  }
  if (/\b(?:adc|dac|analog[- ]?to[- ]?digital|digital[- ]?to[- ]?analog|oscillator|rectifier|amplifier|multivibrator|voltage\s+regulator|converter|filter|modulator)\b/i.test(hay) &&
      !/\b(?:555|sallen[- ]?key|wien|hartley|colpitts|rc\s+phase|bridge\s+rectifier|half[- ]?wave|full[- ]?wave|buck|boost|7805|lm317|instrumentation|inverting|non[- ]?inverting|logarithmic|antilog|class[- ]?[abcd]|common[- ]?emitter|sar|flash|r[- ]?2r)\b/i.test(hay)) {
    return {
      topicClass: 'circuit_family',
      diagramType: 'conceptual_block',
      architectureNote: 'Broad circuit family with multiple distinct implementations and topologies.',
      needsInfo: 'Specify the exact topology (for example, passive vs active, analog vs digital, or specific IC/transistor family) to get a verified component-level schematic.'
    };
  }
  return {
    topicClass: 'conceptual_topic',
    diagramType: 'conceptual_block',
    architectureNote: 'Auto-fetched reference overview — not a verified component-level electrical schematic.',
    needsInfo: 'Verify exact architecture, pinout, and component values against the reference source or datasheet before building hardware.'
  };
}

function guessModelHint(text) {
  const hay = String(text || '');
  if (/sigma[- ]?delta|delta[- ]?sigma/i.test(hay)) return 'm3d_sigma_delta_adc';
  if (/active\s+noise\s+cancell|noise[- ]?cancell|\banc\b/i.test(hay)) return '';
  if (/digital\s+filter|\bfir\b|\biir\b|kalman|adaptive\s+filter/i.test(hay)) return '';
  if (/analog[- ]?to[- ]?digital|digital[- ]?to[- ]?analog|\badc\b|\bdac\b/i.test(hay)) return '';
  if (/instrumentation\s*(?:amp|amplifier)/i.test(hay)) return '';
  if (/op-?amp|operational amplifier|sallen[- ]?key|integrator|differentiator|comparator|schmitt|gyrator|logarithmic|antilog/i.test(hay)) return 'm3d_opamp_amp';
  if (/colpitts|hartley|lc oscillator|clapp|tank circuit|armstrong/i.test(hay)) return 'm3d_lc_oscillator';
  if (/phase[- ]?shift|wien[- ]?bridge|rc oscillator/i.test(hay)) return 'm3d_rc_oscillator';
  if (/(?:low[- ]?pass|high[- ]?pass|band[- ]?pass|rc filter|butterworth|chebyshev)/i.test(hay) && !/waveguide|microwave|optical/i.test(hay)) return 'm3d_rc_filter';
  if (/cascode|darlington|bjt|npn|pnp|emitter follower|common emitter|common base/i.test(hay)) return 'm3d_bjt_npn';
  if (/mosfet|cmos|nmos|pmos|igbt|finfet/i.test(hay)) return 'm3d_mosfet';
  if (/jfet|pinch[- ]?off/i.test(hay)) return 'm3d_jfet';
  if (/thyristor|scr|triac|diac/i.test(hay)) return 'm3d_scr';
  if (/buck|boost|regulator|ldo|smps|power supply|flyback/i.test(hay)) return 'm3d_voltage_reg';
  if (/bridge rectifier|full[- ]?wave/i.test(hay)) return 'm3d_bridge_rect';
  if (/diode|zener|pn junction|rectifier|clipper|clamper|varactor|schottky/i.test(hay)) return 'm3d_pn_junction';
  if (/transformer|mutual inductance/i.test(hay)) return 'm3d_transformer';
  if (/inductor|solenoid|choke/i.test(hay)) return 'm3d_inductor';
  if (/capacitor|dielectric/i.test(hay)) return 'm3d_capacitor';
  if (/\b(?:am|fm)\s+modulat|\bamplitude\s+modulat|\bfrequency\s+modulat|\bem\s+wave|\belectromagnetic\s+wave/i.test(hay)) return 'm3d_em_wave';
  if (/optical fiber|fibre/i.test(hay)) return 'm3d_fiber';
  if (/antenna|dipole|yagi/i.test(hay)) return 'm3d_dipole';
  if (/radar/i.test(hay)) return 'm3d_radar_dish';
  if (/rlc|impedance|resonance/i.test(hay)) return 'm3d_rlc_series';
  return '';
}

// Builds a clean, truthful, zero-overlap dark-blueprint conceptual block diagram when
// a topic is retrieved from Wikipedia/DDG without a hand-authored schematic.
function buildConceptualBlockSvg(title, hay) {
  const safeTitle = escXml(cleanText(title, 54).toUpperCase());
  const h = String(hay || '');
  let blocks;
  let caption;
  let subtitle = 'Conceptual Block Diagram (Not a Complete Electrical Schematic)';
  if (/active\s+noise\s+cancell|noise[- ]?cancell|\banc\b/i.test(h)) {
    blocks = [
      { top: 'Ref Mic', sub: 'Ambient Noise x(t)' },
      { top: 'Filter / Invert', sub: 'Analog or DSP LMS' },
      { top: 'Anti-Noise Out', sub: '180° Out of Phase' },
      { top: 'Acoustic Sum', sub: 'Speaker + Error Mic' }
    ];
    subtitle = 'Conceptual System Block Diagram — Choose Analog vs Digital DSP/LMS Architecture';
    caption = 'Not a complete schematic: real designs require mic preamp, ADC/DAC or op-amp stage, amp & supply.';
  } else if (/digital\s+filter|\bfir\b|\biir\b|adaptive\s+filter/i.test(h)) {
    blocks = [
      { top: 'Input x[n]', sub: 'Sampled Signal' },
      { top: 'Delay Line', sub: 'z⁻¹ Registers' },
      { top: 'Weights / Coeff', sub: 'FIR bₖ / IIR aₖ' },
      { top: 'Σ Accumulator', sub: 'Filtered y[n]' }
    ];
    subtitle = 'Conceptual DSP Block Flow — Discrete-Time Algorithm (Not a Passive RC Schematic)';
    caption = 'Requires filter order, sampling rate f_s, coefficient precision & target DSP/FPGA/MCU.';
  } else if (/sigma[- ]?delta|delta[- ]?sigma/i.test(h)) {
    blocks = [
      { top: 'Analog In', sub: 'x(t) · Oversampled' },
      { top: 'Σ Subtractor', sub: 'x(t) − y_fb(t)' },
      { top: 'Integrator (∫)', sub: 'Noise Shaping' },
      { top: '1-Bit ADC', sub: 'Comparator / PDM' },
      { top: 'Decimation LPF', sub: 'Multi-Bit PCM Out' }
    ];
    caption = 'Conceptual ΔΣ ADC Block Flow (1-bit negative feedback loop shapes quantization noise above signal band)';
  } else if (/analog[- ]?to[- ]?digital|\badc\b/i.test(h)) {
    blocks = [
      { top: 'Analog Input', sub: 'V_in(t)' },
      { top: 'Sample & Hold', sub: 'f_s ≥ 2 f_max' },
      { top: 'Quantizer', sub: '2ⁿ Levels' },
      { top: 'Encoder', sub: 'Binary Words' }
    ];
    caption = 'Conceptual ADC Signal Conversion Pipeline (Auto-Generated Reference Block Diagram)';
  } else if (/digital[- ]?to[- ]?analog|\bdac\b/i.test(h)) {
    blocks = [
      { top: 'Digital Code', sub: 'n-Bit Binary' },
      { top: 'Ref & Switches', sub: 'V_ref Network' },
      { top: 'Summing Op-Amp', sub: 'I → V Stage' },
      { top: 'Recon. LPF', sub: 'Smooth V_out(t)' }
    ];
    caption = 'Conceptual DAC Signal Reconstruction Pipeline (Auto-Generated Reference Block Diagram)';
  } else if (/phase[- ]?locked|\bpll\b/i.test(h)) {
    blocks = [
      { top: 'Ref Clock', sub: 'f_ref' },
      { top: 'Phase Detector', sub: 'Δφ Error' },
      { top: 'Loop Filter', sub: 'LPF · V_ctrl' },
      { top: 'VCO Output', sub: 'f_out (Feedback)' }
    ];
    caption = 'Conceptual Closed-Loop PLL Architecture (Auto-Generated Reference Block Diagram)';
  } else if (/filter|low[- ]?pass|high[- ]?pass|band[- ]?pass|notch|sallen/i.test(h)) {
    blocks = [
      { top: 'Signal In', sub: 'All Frequencies' },
      { top: 'Reactive Stage', sub: 'R-C / Op-Amp' },
      { top: 'Freq. Select', sub: 'Pass / Stop Band' },
      { top: 'Filtered Out', sub: 'V_out(f)' }
    ];
    caption = 'Conceptual Frequency-Selective Filter Flow (Auto-Generated Reference Block Diagram)';
  } else {
    blocks = [
      { top: 'Input / Stimulus', sub: 'Source Signal' },
      { top: 'Core Function', sub: cleanText(title, 18) },
      { top: 'Output / Response', sub: 'Result / Load' }
    ];
    subtitle = 'Conceptual Overview Only — No Verified Circuit Schematic Available Yet';
    caption = 'Verify exact architecture, pinouts & component values from the reference source before building.';
  }

  const n = blocks.length;
  const padX = 24;
  const gap = n >= 5 ? 16 : 24;
  const boxW = Math.floor((650 - padX * 2 - gap * (n - 1)) / n);
  const boxH = 74;
  const boxY = 76;
  const parts = [
    `<svg viewBox="0 0 650 220" width="100%" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${safeTitle} conceptual block diagram">`,
    `<rect x="2" y="2" width="646" height="216" rx="10" fill="#0f172a" stroke="#334155" stroke-width="1.5"/>`,
    `<text x="325" y="28" text-anchor="middle" fill="#38bdf8" font-size="12" font-weight="800" font-family="system-ui,sans-serif">${safeTitle}</text>`,
    `<text x="325" y="45" text-anchor="middle" fill="#94a3b8" font-size="9.5" font-family="system-ui,sans-serif">${escXml(subtitle)}</text>`
  ];
  const palette = ['#38bdf8', '#fbbf24', '#34d399', '#a78bfa', '#38bdf8'];
  blocks.forEach((b, idx) => {
    const x = padX + idx * (boxW + gap);
    const stroke = palette[idx % palette.length];
    parts.push(`<rect x="${x}" y="${boxY}" width="${boxW}" height="${boxH}" rx="8" fill="#1e293b" stroke="${stroke}" stroke-width="2"/>`);
    const topFs = n >= 5 ? 10 : 11;
    const subFs = n >= 5 ? 8.5 : 9.5;
    parts.push(`<text x="${x + Math.round(boxW / 2)}" y="${boxY + 32}" text-anchor="middle" fill="#f1f5f9" font-size="${topFs}" font-weight="800" font-family="system-ui,sans-serif">${escXml(b.top)}</text>`);
    parts.push(`<text x="${x + Math.round(boxW / 2)}" y="${boxY + 52}" text-anchor="middle" fill="${stroke}" font-size="${subFs}" font-family="system-ui,sans-serif">${escXml(b.sub)}</text>`);
    if (idx < n - 1) {
      const ax0 = x + boxW;
      const ax1 = x + boxW + gap - 4;
      const ay = boxY + Math.round(boxH / 2);
      parts.push(`<line x1="${ax0}" y1="${ay}" x2="${ax1}" y2="${ay}" stroke="#cbd5e1" stroke-width="2"/>`);
      parts.push(`<polygon points="${ax1 - 4},${ay - 4} ${ax1 + 4},${ay} ${ax1 - 4},${ay + 4}" fill="#cbd5e1"/>`);
    }
  });
  // Add negative-feedback loop arrow for Sigma-Delta, PLL & Active Noise Cancellation topologies
  if (/sigma[- ]?delta|delta[- ]?sigma|phase[- ]?locked|\bpll\b|active\s+noise\s+cancell|noise[- ]?cancell|\banc\b/i.test(h) && n >= 4) {
    const isAnc = /active\s+noise\s+cancell|noise[- ]?cancell|\banc\b/i.test(h);
    const fbStartIdx = 3;
    const fbEndIdx = 1;
    const xStart = padX + fbStartIdx * (boxW + gap) + Math.round(boxW / 2);
    const xEnd = padX + fbEndIdx * (boxW + gap) + Math.round(boxW / 2);
    const yBot = boxY + boxH + 26;
    const fbLabel = /sigma[- ]?delta|delta[- ]?sigma/i.test(h)
      ? '1-Bit DAC Negative Feedback (−)'
      : (isAnc ? 'Error Mic Residual Noise Feedback e(t)' : '÷N Feedback Path');
    parts.push(`<path d="M${xStart},${boxY + boxH} V${yBot} H${xEnd} V${boxY + boxH + 4}" fill="none" stroke="#f87171" stroke-width="2" stroke-dasharray="5 3"/>`);
    parts.push(`<polygon points="${xEnd - 4},${boxY + boxH + 8} ${xEnd},${boxY + boxH} ${xEnd + 4},${boxY + boxH + 8}" fill="#f87171"/>`);
    parts.push(`<text x="${Math.round((xStart + xEnd) / 2)}" y="${yBot + 14}" text-anchor="middle" fill="#fca5a5" font-size="9" font-weight="700" font-family="system-ui,sans-serif">${escXml(fbLabel)}</text>`);
  }
  parts.push(`<text x="325" y="206" text-anchor="middle" fill="#cbd5e1" font-size="9.5" font-family="system-ui,sans-serif">${escXml(caption)}</text>`);
  parts.push(`</svg>`);
  return sanitizeSvg(parts.join(''));
}

function isAllowedSourceUrl(url) {
  return /^https:\/\/(?:en\.wikipedia\.org|duckduckgo\.com)\//i.test(String(url || ''));
}

function sanitizeEntry(raw, fallbackQuery) {
  if (!raw || typeof raw !== 'object') return null;
  const title = cleanText(raw.title || fallbackQuery, 120);
  if (!title) return null;
  const slug = slugify(raw.slug || title || fallbackQuery);
  const body = cleanText(raw.body, 3200);
  const why = cleanText(raw.why, 600);
  if (!body && !why) return null;

  let table = null;
  if (raw.table && Array.isArray(raw.table.headers) && Array.isArray(raw.table.rows)) {
    const headers = raw.table.headers.slice(0, 5).map(h => cleanText(h, 60)).filter(Boolean);
    const rows = raw.table.rows
      .slice(0, 8)
      .filter(Array.isArray)
      .map(r => r.slice(0, 5).map(c => cleanText(c, 160)));
    if (headers.length >= 2 && rows.length >= 1) table = { headers, rows };
  }

  const qa = Array.isArray(raw.qa)
    ? raw.qa
        .slice(0, 4)
        .filter(x => x && typeof x === 'object' && x.q && x.a)
        .map(x => ({
          m: Math.max(1, Math.min(10, parseInt(x.m, 10) || 2)),
          q: cleanText(x.q, 240),
          a: cleanText(x.a, 800)
        }))
    : [];

  const modelHintRaw = cleanText(raw.modelHint || '', 40);
  const modelHint = ALLOWED_MODEL_IDS.has(modelHintRaw) ? modelHintRaw : '';
  const cls = classifyTopicServer(fallbackQuery || title, title);
  const allowedClasses = new Set(['specific_circuit', 'system_or_application', 'conceptual_topic', 'circuit_family']);
  const topicClass = allowedClasses.has(raw.topicClass) ? raw.topicClass : cls.topicClass;
  const allowedDiagrams = new Set(['conceptual_block', 'verified_schematic', 'reference_overview']);
  const diagramType = allowedDiagrams.has(raw.diagramType) ? raw.diagramType : cls.diagramType;
  const architectureNote = cleanText(raw.architectureNote || cls.architectureNote, 400);
  const needsInfo = cleanText(raw.needsInfo || cls.needsInfo, 400);

  return {
    slug,
    circuitId: 'ckt_auto_' + slug,
    title,
    code: cleanText(raw.code || 'AUTO', 24).toUpperCase(),
    courseName: cleanText(raw.courseName || 'Electronics & Engineering Reference', 80),
    branch: ['EC', 'EE', 'CS', 'AI', 'ME', 'CE', 'General'].includes(raw.branch) ? raw.branch : 'EC',
    unitTitle: cleanText(raw.unitTitle || 'Auto-Learned Circuits', 80),
    why: why || ('Auto-fetched from the internet for “' + title + '” and saved permanently for fast repeat lookup.'),
    body: body || why,
    formula: cleanText(raw.formula, 320),
    table,
    example: cleanText(raw.example, 900),
    qa,
    svg: sanitizeSvg(raw.svg || ''),
    modelHint,
    topicClass,
    diagramType,
    architectureNote,
    needsInfo,
    sourceUrl: isAllowedSourceUrl(raw.sourceUrl) ? String(raw.sourceUrl).slice(0, 240) : '',
    provider: cleanText(raw.provider || 'web-learned', 32),
    learnedAt: cleanText(raw.learnedAt || new Date().toISOString(), 40)
  };
}

function parseBody(req) {
  const raw = req && req.body;
  if (!raw) return {};
  if (typeof raw === 'string') {
    if (Buffer.byteLength(raw, 'utf8') > MAX_BODY_BYTES) return { __oversized: true };
    try {
      const parsed = JSON.parse(raw);
      return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : null;
    } catch (_) {
      return null;
    }
  }
  if (typeof raw !== 'object' || Array.isArray(raw)) return null;
  if (Buffer.byteLength(JSON.stringify(raw), 'utf8') > MAX_BODY_BYTES) return { __oversized: true };
  return raw;
}

async function fetchWithTimeout(url, opts, timeoutMs) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    return await fetch(url, { ...opts, signal: ctrl.signal });
  } finally {
    clearTimeout(timer);
  }
}

function redisConfig() {
  const baseUrl = (process.env.UPSTASH_REDIS_REST_URL || '').replace(/\/+$/, '');
  const token = process.env.UPSTASH_REDIS_REST_TOKEN || '';
  return baseUrl && token ? { baseUrl, token } : null;
}

async function readPersistent(slug) {
  if (memStore.has(slug)) return { entry: memStore.get(slug), persisted: redisConfig() ? 'global' : 'instance' };
  const cfg = redisConfig();
  if (!cfg) return null;
  try {
    const resp = await fetchWithTimeout(`${cfg.baseUrl}/hget/${encodeURIComponent(REDIS_HASH_KEY)}/${encodeURIComponent(slug)}`, {
      method: 'GET',
      headers: { Authorization: `Bearer ${cfg.token}` }
    }, 2000);
    if (!resp.ok) return null;
    const data = await resp.json();
    if (!data || !data.result) return null;
    const parsed = JSON.parse(String(data.result));
    const entry = sanitizeEntry(parsed, slug);
    if (!entry) return null;
    saveMem(slug, entry);
    return { entry, persisted: 'global' };
  } catch (_) {
    return null;
  }
}

function saveMem(slug, entry) {
  if (!memStore.has(slug) && memStore.size >= MAX_MEM_ENTRIES) {
    const oldest = memStore.keys().next().value;
    if (oldest !== undefined) memStore.delete(oldest);
  }
  memStore.set(slug, entry);
}

async function writePersistent(entry) {
  saveMem(entry.slug, entry);
  const cfg = redisConfig();
  if (!cfg) return 'instance';
  try {
    const resp = await fetchWithTimeout(`${cfg.baseUrl}/pipeline`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${cfg.token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify([['HSET', REDIS_HASH_KEY, entry.slug, JSON.stringify(entry)]])
    }, 2500);
    return resp.ok ? 'global' : 'instance';
  } catch (_) {
    return 'instance';
  }
}

function extractJsonObject(text) {
  const s = String(text || '').trim();
  const fenced = s.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fenced ? fenced[1].trim() : s;
  const start = candidate.indexOf('{');
  const end = candidate.lastIndexOf('}');
  if (start === -1 || end <= start) return null;
  try {
    return JSON.parse(candidate.slice(start, end + 1));
  } catch (_) {
    return null;
  }
}

function buildLearnPrompt(query) {
  return [
    'Return ONLY valid JSON (no markdown commentary) describing the engineering/electronics topic "' + query + '" for diploma & B.Tech students.',
    'Classification rule: Classify honestly as specific_circuit, system_or_application, conceptual_topic, or circuit_family. Never fabricate a pin-level electrical schematic for an ambiguous system/application (such as Active Noise Cancellation) without explicitly identifying the architecture (e.g. analog feedforward/feedback vs digital DSP/LMS) — use diagramType "conceptual_block" instead and list missing design choices in needsInfo.',
    'Schema: {"title":"...","code":"ANALOG|DIGITAL|POWER|RF|COMM|CIRCUITS|CONTROL|GENERAL","courseName":"...","branch":"EC|EE|CS|AI|ME|CE|General","unitTitle":"...","topicClass":"specific_circuit|system_or_application|conceptual_topic|circuit_family","diagramType":"conceptual_block|reference_overview","architectureNote":"...","needsInfo":"...","why":"1-2 sentences","body":"Step-by-step construction, working, exact carrier/current flow direction, operating modes","formula":"Key equation(s) with SI units","table":{"headers":["Parameter","Value/Formula","Meaning"],"rows":[["...","...","..."]]},"example":"Short solved numerical example","qa":[{"m":2,"q":"...","a":"..."}],"modelHint":"m3d_opamp_amp|m3d_lc_oscillator|m3d_rc_oscillator|m3d_rc_filter|m3d_rlc_series|m3d_voltage_reg|m3d_bridge_rect|m3d_pn_junction|m3d_bjt_npn|m3d_mosfet|m3d_jfet|m3d_scr|m3d_em_wave|m3d_sigma_delta_adc|","svg":"<svg viewBox=\\"0 0 650 220\\" width=\\"100%\\" xmlns=\\"http://www.w3.org/2000/svg\\"><rect width=\\"650\\" height=\\"220\\" rx=\\"10\\" fill=\\"#0f172a\\"/>...</svg>"}'
  ].join('\n');
}

async function generateViaAi(query) {
  const prompt = buildLearnPrompt(query);
  const geminiKey = process.env.GEMINI_API_KEY;
  const groqKey = process.env.GROQ_API_KEY;
  const openaiKey = process.env.OPENAI_API_KEY;

  if (geminiKey) {
    try {
      const geminiModel = (process.env.GEMINI_MODEL || 'gemini-2.5-flash').trim();
      const r = await fetchWithTimeout(
        `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(geminiModel)}:generateContent?key=${encodeURIComponent(geminiKey)}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }],
            generationConfig: { responseMimeType: 'application/json', temperature: 0.2 }
          })
        },
        AI_TIMEOUT_MS
      );
      if (r.ok) {
        const d = await r.json();
        const txt = d?.candidates?.[0]?.content?.parts?.map(p => p?.text || '').join('\n') || '';
        const obj = extractJsonObject(txt);
        if (obj) return { obj, provider: 'gemini-server', status: 'ok' };
      }
      return { obj: null, provider: '', status: 'gemini-' + r.status };
    } catch (e) {
      return { obj: null, provider: '', status: 'gemini-' + (e && e.name === 'AbortError' ? 'timeout' : 'err') };
    }
  }

  const useKey = groqKey || openaiKey;
  const endpoint = groqKey
    ? 'https://api.groq.com/openai/v1/chat/completions'
    : openaiKey
      ? 'https://api.openai.com/openai/v1/chat/completions'
      : 'https://text.pollinations.ai/openai';
  const model = groqKey
    ? (process.env.GROQ_MODEL || 'llama-3.3-70b-versatile').trim()
    : openaiKey
      ? (process.env.OPENAI_MODEL || 'gpt-4o-mini').trim()
      : 'openai-fast';
  const headers = { 'Content-Type': 'application/json' };
  if (useKey) headers.Authorization = `Bearer ${useKey}`;

  try {
    const r = await fetchWithTimeout(endpoint, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        model,
        temperature: 0.2,
        messages: [
          { role: 'system', content: 'Output strictly valid JSON matching the requested engineering textbook schema.' },
          { role: 'user', content: prompt }
        ]
      })
    }, AI_TIMEOUT_MS);
    if (!r.ok) return { obj: null, provider: '', status: 'ai-http-' + r.status };
    const ct = (r.headers && typeof r.headers.get === 'function' && r.headers.get('content-type')) || '';
    const txt = ct.includes('json')
      ? String((await r.json())?.choices?.[0]?.message?.content || '')
      : String(await r.text() || '');
    const obj = extractJsonObject(txt);
    if (!obj) return { obj: null, provider: '', status: 'ai-non-json' };
    return { obj, provider: groqKey ? 'groq-server' : openaiKey ? 'openai-server' : 'web-ai', status: 'ok' };
  } catch (e) {
    return { obj: null, provider: '', status: 'ai-' + (e && e.name === 'AbortError' ? 'timeout' : 'err') };
  }
}

function buildWikiTable(title, extract) {
  // Avoid duplicating the first paragraph already shown directly above in Step 2!
  // Pull distinct sentences from later paragraphs (or structured headings) only.
  const paras = String(extract || '').split(/\n{2,}/).map(s => s.trim()).filter(Boolean);
  const later = paras.length > 1 ? paras.slice(1).join(' ') : '';
  const source = later.length >= 60 ? later : '';
  if (!source) return null;
  const sentences = source
    .replace(/\*\*[^*]+\*\*/g, '')
    .split(/(?<=[.!?])\s+/)
    .map(s => s.trim())
    .filter(s => s.length >= 28 && s.length <= 165)
    .slice(0, 4);
  if (sentences.length < 2) return null;
  const rows = sentences.map((s, idx) => ['Detail ' + (idx + 1), s]);
  return { headers: ['Additional Insight (' + cleanText(title, 26) + ')', 'Summary'], rows };
}

async function fetchWikipediaBest(query) {
  const headers = { Accept: 'application/json', 'User-Agent': USER_AGENT };
  let resolvedTitle = '';
  try {
    // 1) Try direct summary first in case query already matches exact title
    const directSlug = encodeURIComponent(query.trim().replace(/\s+/g, '_'));
    let directSummary = null;
    try {
      const dr = await fetchWithTimeout(`https://en.wikipedia.org/api/rest_v1/page/summary/${directSlug}`, { method: 'GET', headers }, WIKI_TIMEOUT_MS);
      if (dr.ok) {
        const dd = await dr.json();
        if (dd && dd.type !== 'disambiguation' && dd.extract) directSummary = dd;
      }
    } catch (_) {}

    // 2) If direct slug missed (e.g. "Sigma-Delta Analog-to-Digital Converter" -> "Delta-sigma modulation"),
    //    use Wikipedia Search API to discover the canonical article title!
    if (directSummary && directSummary.title) {
      resolvedTitle = directSummary.title;
    } else {
      const sr = await fetchWithTimeout(
        `https://en.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(query)}&srlimit=4&utf8=1&format=json`,
        { method: 'GET', headers },
        WIKI_TIMEOUT_MS
      );
      if (!sr.ok) return { obj: null, status: 'wiki-search-' + sr.status };
      const sj = await sr.json();
      const hits = (sj && sj.query && Array.isArray(sj.query.search)) ? sj.query.search : [];
      if (!hits.length || !hits[0] || !hits[0].title) return { obj: null, status: 'wiki-no-hit' };
      resolvedTitle = String(hits[0].title);
    }

    const titleSlug = encodeURIComponent(resolvedTitle.replace(/\s+/g, '_'));
    const [sumRes, extRes] = await Promise.allSettled([
      directSummary
        ? Promise.resolve(directSummary)
        : fetchWithTimeout(`https://en.wikipedia.org/api/rest_v1/page/summary/${titleSlug}`, { method: 'GET', headers }, WIKI_TIMEOUT_MS)
            .then(r => r.ok ? r.json() : null),
      fetchWithTimeout(
        `https://en.wikipedia.org/w/api.php?action=query&prop=extracts&explaintext=1&exchars=2600&redirects=1&titles=${encodeURIComponent(resolvedTitle)}&format=json`,
        { method: 'GET', headers },
        WIKI_TIMEOUT_MS
      ).then(r => r.ok ? r.json() : null)
    ]);

    const sum = sumRes.status === 'fulfilled' ? sumRes.value : null;
    const extJson = extRes.status === 'fulfilled' ? extRes.value : null;
    let longExtract = '';
    if (extJson && extJson.query && extJson.query.pages) {
      const firstPage = Object.values(extJson.query.pages)[0];
      if (firstPage && typeof firstPage.extract === 'string') {
        longExtract = firstPage.extract
          .replace(/={2,}\s*([^=]+?)\s*={2,}/g, '\n\n**$1**\n')
          .replace(/\n{3,}/g, '\n\n')
          .trim();
      }
    }

    const body = (longExtract.length > ((sum && sum.extract) || '').length ? longExtract : ((sum && sum.extract) || '')).slice(0, 3200);
    if (!body) return { obj: null, status: 'wiki-empty' };

    const finalTitle = (sum && sum.title) ? sum.title : resolvedTitle;
    const desc = (sum && sum.description)
      ? (sum.description.charAt(0).toUpperCase() + sum.description.slice(1) + '.')
      : ('Auto-fetched reference article for “' + query + '” from Wikipedia.');
    const sourceUrl = (sum && sum.content_urls && sum.content_urls.desktop && sum.content_urls.desktop.page)
      ? sum.content_urls.desktop.page
      : ('https://en.wikipedia.org/wiki/' + titleSlug);
    const hay = query + ' ' + finalTitle;
    const firstSentence = body.split(/(?<=[.!?])\s+/)[0] || desc;

    return {
      status: 'ok',
      obj: {
        title: finalTitle,
        code: 'WEB',
        courseName: 'Engineering Reference (Wikipedia)',
        branch: 'EC',
        unitTitle: 'Auto-Fetched Reference',
        why: desc,
        body,
        formula: '',
        table: buildWikiTable(finalTitle, body),
        example: '',
        qa: [
          { m: 2, q: 'What is ' + finalTitle + ' used for?', a: cleanText(firstSentence, 350) },
          { m: 3, q: 'Why does “' + query + '” map to ' + finalTitle + '?', a: '“' + query + '” is covered in the canonical reference topic “' + finalTitle + '” — review the block diagram and source link for full derivations and specifications.' }
        ],
        svg: buildConceptualBlockSvg(finalTitle, hay + ' ' + body.slice(0, 260)),
        modelHint: guessModelHint(hay),
        sourceUrl,
        provider: 'wikipedia'
      }
    };
  } catch (e) {
    return { obj: null, status: 'wiki-' + (e && e.name === 'AbortError' ? 'timeout' : 'err') };
  }
}

async function fetchDuckDuckGo(query) {
  try {
    const r = await fetchWithTimeout(
      `https://api.duckduckgo.com/?q=${encodeURIComponent(query)}&format=json&no_redirect=1&no_html=1&skip_disambig=1`,
      { method: 'GET', headers: { Accept: 'application/json', 'User-Agent': USER_AGENT } },
      DDG_TIMEOUT_MS
    );
    if (!r.ok) return { obj: null, status: 'ddg-' + r.status };
    const d = await r.json();
    const abs = cleanText(d && d.AbstractText, 2400);
    if (!abs) return { obj: null, status: 'ddg-empty' };
    const title = cleanText((d && d.Heading) || query, 120);
    const hay = query + ' ' + title;
    return {
      status: 'ok',
      obj: {
        title,
        code: 'WEB',
        courseName: 'Engineering Reference (Web Summary)',
        branch: 'EC',
        unitTitle: 'Auto-Fetched Reference',
        why: abs.split(/(?<=[.!?])\s+/)[0] || abs.slice(0, 180),
        body: abs,
        formula: '',
        table: buildWikiTable(title, abs),
        example: '',
        qa: [],
        svg: buildConceptualBlockSvg(title, hay + ' ' + abs.slice(0, 260)),
        modelHint: guessModelHint(hay),
        sourceUrl: isAllowedSourceUrl(d && d.AbstractURL) ? d.AbstractURL : '',
        provider: 'web-summary'
      }
    };
  } catch (e) {
    return { obj: null, status: 'ddg-' + (e && e.name === 'AbortError' ? 'timeout' : 'err') };
  }
}

async function handler(req, res) {
  const origin = resolveAllowedOrigin(req);
  if (req && req.headers && req.headers.origin && !origin) {
    setSecurityHeaders(res, '');
    return res.status(403).json({ error: 'Origin not allowed' });
  }
  setSecurityHeaders(res, origin);

  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method !== 'GET' && req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  const ip = limiter.getClientIp(req);
  if (!(await limiter.check(ip))) {
    res.setHeader('Retry-After', '60');
    return res.status(429).json({ error: 'Rate limit exceeded' });
  }

  if (req.method === 'GET') {
    const q = sanitizeQuery((req.query && req.query.q) || '');
    const requestId = sanitizeRequestId((req.query && (req.query.requestId || req.query.searchId)) || '');
    if (!q || q.length < 2) return res.status(400).json({ error: 'Missing query parameter q' });
    const slug = slugify(q);
    const hit = await readPersistent(slug);
    if (!hit) return res.status(404).json({ ok: false, found: false, slug, ...(requestId ? { requestId } : {}) });
    return res.status(200).json({ ok: true, found: true, entry: hit.entry, persisted: hit.persisted, cached: true, ...(requestId ? { requestId } : {}) });
  }

  const body = parseBody(req);
  if (!body) return res.status(400).json({ error: 'Invalid JSON body' });
  if (body.__oversized) return res.status(413).json({ error: 'Request payload too large' });

  const query = sanitizeQuery(body.query || '');
  const requestId = sanitizeRequestId(body.requestId || body.searchId || '');
  if (!query || query.length < 2) return res.status(400).json({ error: 'Please provide a valid topic or circuit name' });
  const slug = slugify(query);

  const existing = await readPersistent(slug);
  if (existing) {
    return res.status(200).json({ ok: true, entry: existing.entry, persisted: existing.persisted, cached: true, ...(requestId ? { requestId } : {}) });
  }

  // Run AI, Wikipedia Search+Extract, and DuckDuckGo IN PARALLEL so slow/deprecated
  // AI proxies never stall or time out the serverless function!
  const [aiSettled, wikiSettled, ddgSettled] = await Promise.allSettled([
    generateViaAi(query),
    fetchWikipediaBest(query),
    fetchDuckDuckGo(query)
  ]);

  const aiRes = aiSettled.status === 'fulfilled' ? aiSettled.value : { obj: null, status: 'ai-rejected' };
  const wikiRes = wikiSettled.status === 'fulfilled' ? wikiSettled.value : { obj: null, status: 'wiki-rejected' };
  const ddgRes = ddgSettled.status === 'fulfilled' ? ddgSettled.value : { obj: null, status: 'ddg-rejected' };

  let rawObj = null;
  let provider = '';
  if (aiRes && aiRes.obj) {
    rawObj = { ...aiRes.obj };
    if (!rawObj.sourceUrl && wikiRes && wikiRes.obj && wikiRes.obj.sourceUrl) {
      rawObj.sourceUrl = wikiRes.obj.sourceUrl;
    }
    if (!rawObj.svg && wikiRes && wikiRes.obj && wikiRes.obj.svg) {
      rawObj.svg = wikiRes.obj.svg;
    }
    if (!rawObj.modelHint) rawObj.modelHint = guessModelHint(query + ' ' + (rawObj.title || ''));
    provider = aiRes.provider;
  } else if (wikiRes && wikiRes.obj) {
    rawObj = wikiRes.obj;
    provider = 'wikipedia';
  } else if (ddgRes && ddgRes.obj) {
    rawObj = ddgRes.obj;
    provider = ddgRes.obj.provider || 'web-summary';
  }

  if (!rawObj) {
    return res.status(502).json({
      ok: false,
      error: 'Could not reach web sources right now. Please retry in a moment.',
      sources: { ai: aiRes.status, wiki: wikiRes.status, ddg: ddgRes.status },
      ...(requestId ? { requestId } : {})
    });
  }

  // Normalize AI modelHint & prevent fabricated schematics for ambiguous/DSP/system topics
  if (rawObj.modelHint && !ALLOWED_MODEL_IDS.has(rawObj.modelHint)) rawObj.modelHint = '';
  const serverCls = classifyTopicServer(query, rawObj.title || '');
  const mustBeConceptualBlock = /active\s+noise\s+cancell|noise[- ]?cancell\w*|\banc\b|digital\s+filter|\bfir\b|\biir\b|adaptive\s+filter|kalman/i.test(query + ' ' + (rawObj.title || ''));
  const mustStripModelHint = mustBeConceptualBlock || /instrumentation\s*(?:amp|amplifier)|\bpll\b|phase[- ]?locked|superhet(?:erodyne)?/i.test(query + ' ' + (rawObj.title || ''));
  if (mustStripModelHint) {
    rawObj.modelHint = '';
  }
  if (mustBeConceptualBlock) {
    rawObj.topicClass = serverCls.topicClass;
    rawObj.diagramType = 'conceptual_block';
    rawObj.architectureNote = serverCls.architectureNote;
    rawObj.needsInfo = serverCls.needsInfo;
    rawObj.svg = buildConceptualBlockSvg(rawObj.title || query, query + ' ' + (rawObj.title || ''));
  } else if (/instrumentation\s*(?:amp|amplifier)/i.test(query + ' ' + (rawObj.title || ''))) {
    if (!rawObj.topicClass) rawObj.topicClass = serverCls.topicClass;
    rawObj.diagramType = 'conceptual_block';
    if (!rawObj.architectureNote) rawObj.architectureNote = serverCls.architectureNote;
    if (!rawObj.needsInfo) rawObj.needsInfo = serverCls.needsInfo;
  }
  rawObj.slug = slug;
  rawObj.provider = provider;
  rawObj.learnedAt = new Date().toISOString();
  const entry = sanitizeEntry(rawObj, query);
  if (!entry) {
    return res.status(502).json({ ok: false, error: 'Fetched topic data was incomplete. Please retry.', ...(requestId ? { requestId } : {}) });
  }

  const persisted = await writePersistent(entry);
  return res.status(200).json({ ok: true, entry, persisted, cached: false, ...(requestId ? { requestId } : {}) });
}

handler._internal = {
  sanitizeQuery,
  slugify,
  sanitizeSvg,
  sanitizeEntry,
  extractJsonObject,
  guessModelHint,
  classifyTopicServer,
  buildConceptualBlockSvg,
  fetchWikipediaBest,
  resolveAllowedOrigin,
  reset: () => { memStore.clear(); limiter.reset(); },
  seed: (entry) => {
    const e = sanitizeEntry(entry, entry && entry.title);
    if (e) saveMem(e.slug, e);
    return e;
  }
};

module.exports = handler;
