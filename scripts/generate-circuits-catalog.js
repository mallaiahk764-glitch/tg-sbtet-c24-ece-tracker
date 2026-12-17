#!/usr/bin/env node
'use strict';

/* U-ECKD Deterministic Offline Catalog Generator & Deduplicator
 * Generates:
 *   - assets/data/circuits/catalog.json
 *   - assets/data/circuits/audit-report.json
 * NEVER touches assets/data/circuits/explanations-custom.json (user-owned overrides).
 */

const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const ROOT = path.resolve(__dirname, '..');
const OUT_DIR = path.join(ROOT, 'assets', 'data', 'circuits');
const { buildCategoriesAndSubcategories } = require('./data/ueckd-categories');
const SOURCE_FILES = [
  './data/ueckd-c01-10',
  './data/ueckd-c11-20',
  './data/ueckd-c21-30',
  './data/ueckd-c31-40',
  './data/ueckd-c41-50',
  './data/ueckd-supplement'
];

// Load real topology registry from 08-circuit-schematics.js so we validate 100% of assignments
const engCtx = { window: {}, console };
vm.runInNewContext(fs.readFileSync(path.join(ROOT, 'assets', 'modules', '08-circuit-schematics.js'), 'utf8'), engCtx, {
  filename: '08-circuit-schematics.js'
});
const SCHEM_ENG = engCtx.window.CircuitSchematicEngine;
const VALID_TOPOLOGIES = new Set(Object.keys(SCHEM_ENG.TOPOLOGIES));

// Starter explanation templates (cleanly separated from schematics so user can override any field)
const TEMPLATES = {
  _default: {
    summary: '{{title}} — {{fn}}',
    working: 'This circuit profile is indexed in the U-ECKD offline database under {{cat}} › {{subcat}} ({{id}}). Explanations are intentionally kept minimal as starter references so you can customize or expand them freely in explanations-custom.json or via the in-browser Edit Explanation button.',
    steps: [
      'Confirm supply rails, ground reference, and safety precautions ({{safety}}) before energizing.',
      'Identify the input signal conditioning stage, core active/passive elements, and output load.',
      'Verify key governing relation: {{formula}} (where applicable).',
      'Review simulator settings before prototyping; theoretical values have not been executed in a live SPICE run.'
    ],
    applications: ['Engineering education & reference', 'Subsystem design & prototyping', 'Troubleshooting & diagnostic comparison'],
    mistake: 'Always confirm component voltage/current ratings, pinouts, and safety isolation limits against official manufacturer datasheets before building.'
  },
  _schematic: {
    summary: '{{title}} — {{fn}}',
    working: 'Vector schematic topology ({{topology}}) illustrating primary electrical connections, reference terminals, and signal direction for {{title}}. Edit this explanation anytime using Edit Explanation or explanations-custom.json.',
    steps: [
      'Trace input terminal(s) through the primary passive/active stage shown in the schematic.',
      'Check supply/bias rails and ground return path for correct polarity.',
      'Apply key relation: {{formula}} to compute component values for your target operating point.',
      'Inspect output node behavior under expected load impedance.'
    ],
    applications: ['Circuit synthesis & analysis', 'Lab bench verification', 'Academic & field reference'],
    mistake: 'Confirm actual schematic component values against your target voltage, frequency, and thermal limits — diagram labels are representative design examples.'
  },
  _conceptual: {
    summary: '{{title}} — {{fn}}',
    working: 'Honest architectural block diagram ({{topology}}) representing system-level signal flow for {{title}}. A full transistor- or pin-level electrical schematic is not claimed here because real implementations vary by IC, firmware, and specification.',
    steps: [
      'Review the functional blocks and signal direction from left to right.',
      'Specify target parameters (voltage, bandwidth, accuracy, protocol, or IC part number) before creating a build-ready schematic.',
      'Verify any feedback loop stability and interface voltage levels across block boundaries.'
    ],
    applications: ['System architecture planning', 'Concept learning & block-level debugging', 'Requirement scoping before schematic capture'],
    mistake: 'Do not wire hardware directly from a conceptual block diagram — always expand each block into verified IC reference schematics.'
  },
  _unavailable: {
    summary: '{{title}} — {{fn}}',
    working: 'Cataloged in U-ECKD ({{id}}) under {{cat}} › {{subcat}}. A validated schematic is marked unavailable so this database never displays an inaccurate or misleading drawing.',
    steps: [
      'Consult the listed equation ({{formula}}) and category prerequisites for core theory.',
      'Refer to official IEEE standards, textbooks, or semiconductor application notes for a build-verified schematic.',
      'Use Edit Explanation to attach your own verified notes and local design references.'
    ],
    applications: ['Specialized engineering lookup', 'Literature & datasheet research', 'Curriculum index & roadmap'],
    mistake: 'No unverified schematic is substituted automatically for specialized or proprietary topologies.'
  }
};

// Safety risk taxonomy matching U-ECKD Section 12
const RISK_MAP = {
  hv: { tag: 'High Voltage', level: 'high', supervise: true, std: 'IEC 61010 / IEEE C95' },
  mains: { tag: 'Mains Hazard', level: 'high', supervise: true, std: 'IEC 62368-1 / UL 508' },
  med: { tag: 'Medical Safety', level: 'high', supervise: true, std: 'IEC 60601-1 (CF/BF)' },
  batt: { tag: 'Battery Hazard', level: 'medium', supervise: false, std: 'UN 38.3 / IEC 62133' },
  rf: { tag: 'RF Exposure', level: 'medium', supervise: false, std: 'FCC / ICNIRP / IEEE C95.1' },
  laser: { tag: 'Optical / Laser', level: 'high', supervise: true, std: 'IEC 60825-1' },
  hc: { tag: 'High Current / Thermal', level: 'medium', supervise: true, std: 'IPC-2152 / UL' }
};

function defaultSimulators(catId, topology) {
  const n = parseInt(catId.replace('CAT-', ''), 10);
  if (n >= 1 && n <= 10) return ['LTspice', 'ngspice', 'KiCad', 'Falstad'];
  if (n === 11 || n === 12) return ['Logisim-evo', 'Digital', 'ngspice', 'Verilator'];
  if (n === 13 || n === 14) return ['LTspice', 'ngspice', 'Qucs-S'];
  if (n === 15 || n === 16 || n === 41 || n === 42) return ['Qucs-S', 'LTspice', 'ADS/HFSS'];
  if (n === 26 || n === 27) return ['ngspice', 'Xyce', 'KLayout'];
  if (n === 28) return ['Yosys', 'Vivado', 'Verilator'];
  if (n === 30 || n === 31 || n === 43) return ['LTspice', 'ngspice', 'PyBERT'];
  if (n === 35 || n === 47 || n === 48 || n === 49) return ['LTspice', 'PLECS', 'ngspice'];
  if (!topology) return ['LTspice', 'KiCad'];
  return ['LTspice', 'ngspice', 'KiCad'];
}

function normTitle(s) {
  return String(s || '')
    .toLowerCase()
    .replace(/\([^)]*\)/g, ' ')
    .replace(/\b(circuit|circuits|network|stage)\b/g, ' ')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

function normStrict(s) {
  return String(s || '')
    .toLowerCase()
    .replace(/\bcircuit\b/g, ' ')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

function parseFlags(flagStr) {
  const out = { txt: false, modelHint: '', risks: [], raw: [] };
  if (!flagStr) return out;
  for (const part of String(flagStr).split(',')) {
    const t = part.trim();
    if (!t) continue;
    if (t === 'txt') { out.txt = true; continue; }
    if (t.startsWith('m3d:')) { out.modelHint = t.slice(4); continue; }
    if (RISK_MAP[t]) { out.risks.push(t); continue; }
    out.raw.push(t);
  }
  return out;
}

const FORBIDDEN_RE = /\b(TG SBTET|SBTET|C-24|Telangana|Diploma|Circulars|CGPA|EC-406|EC-106)\b/i;

function buildCatalog() {
  const { categories, subcategories } = buildCategoriesAndSubcategories();
  const catMap = new Map(categories.map(c => [c.id, c]));
  const subByCat = new Map();
  for (const s of subcategories) {
    if (!subByCat.has(s.catId)) subByCat.set(s.catId, []);
    subByCat.get(s.catId).push(s);
  }

  // Merge all source modules
  const rawByCat = {};
  for (const rel of SOURCE_FILES) {
    const mod = require(rel);
    for (const [cid, rows] of Object.entries(mod)) {
      if (!rawByCat[cid]) rawByCat[cid] = [];
      rawByCat[cid].push(...rows);
    }
  }

  const seenStrict = new Set();
  const seenLoose = new Map();
  const duplicateDrops = [];
  const items = [];
  const perCatCount = {};
  const perSubCount = {};
  const diffCounts = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
  const diagCounts = { schematic: 0, conceptual_block: 0, unavailable: 0 };
  const verifCounts = { Verified: 0, 'Partially Verified': 0, 'Requires Review': 0 };
  const riskCounts = {};
  let txtMapped = 0;
  let totalRaw = 0;
  const subSeq = {};

  for (const cat of categories) {
    const catNum = cat.id.replace('CAT-', '');
    const subs = subByCat.get(cat.id) || [];
    const rows = rawByCat[cat.id] || [];
    perCatCount[cat.id] = 0;

    for (const row of rows) {
      totalRaw++;
      const [subIdx, rawTitle, topology, diffRaw, formulaRaw, altRaw, fnRaw, flagsRaw] = row;
      const title = String(rawTitle || '').trim();
      if (!title) continue;
      if (/(?:^|\s)([A-Za-z]{3,})\s+\1(?:\s|$)/i.test(title)) {
        throw new Error(`Double-word typo detected in "${title}" (${cat.id})`);
      }
      if (FORBIDDEN_RE.test(title) || FORBIDDEN_RE.test(fnRaw || '') || FORBIDDEN_RE.test(altRaw || '')) {
        throw new Error(`Forbidden legacy term detected in "${title}" (${cat.id})`);
      }
      if (topology && !VALID_TOPOLOGIES.has(topology)) {
        throw new Error(`Invalid topology "${topology}" on "${title}" (${cat.id})`);
      }

      const keyStrict = normStrict(title);
      if (seenStrict.has(keyStrict)) {
        duplicateDrops.push({ title, catId: cat.id, reason: 'normalized_exact_collision' });
        continue;
      }
      seenStrict.add(keyStrict);

      const keyLoose = normTitle(title);
      if (seenLoose.has(keyLoose)) {
        // Track as near-match warning for audit (still kept if parenthetical clarifies distinct architecture)
        duplicateDrops.push({ title, catId: cat.id, matches: seenLoose.get(keyLoose), reason: 'near_match_kept_distinct_or_check' });
      } else {
        seenLoose.set(keyLoose, cat.id + ':' + title);
      }

      const sIndex = Math.max(0, Math.min(subs.length - 1, (Number(subIdx) || 1) - 1));
      const subObj = subs[sIndex];
      const subKey = subObj.id;
      subSeq[subKey] = (subSeq[subKey] || 0) + 1;
      const id = `CKT-${catNum}-${String(sIndex + 1).padStart(3, '0')}-${String(subSeq[subKey]).padStart(3, '0')}`;

      const fl = parseFlags(flagsRaw);
      const diff = Math.max(1, Math.min(5, Number(diffRaw) || 2));
      const isConcept = !!(topology && SCHEM_ENG.isConceptual(topology));
      const diagramKind = !topology ? 'unavailable' : (isConcept ? 'conceptual_block' : 'schematic');
      // Honest verification rule: never auto-label generated records "Verified".
      const verificationStatus = diagramKind === 'schematic' ? 'Partially Verified' : 'Requires Review';

      const riskList = fl.risks.length
        ? fl.risks
        : (cat.defaultRisk === 'high_voltage' ? ['hv']
          : cat.defaultRisk === 'battery_hazard' ? ['batt']
          : cat.defaultRisk === 'rf_exposure' ? ['rf']
          : cat.defaultRisk === 'medical_safety' ? ['med']
          : cat.defaultRisk === 'optical_laser' ? ['laser']
          : cat.defaultRisk === 'high_current' ? ['hc'] : []);

      for (const rk of riskList) riskCounts[rk] = (riskCounts[rk] || 0) + 1;

      const item = {
        id,
        catId: cat.id,
        subcatId: subObj.id,
        cat: cat.shortName,
        subcat: subObj.name,
        title,
        b: cat.branch,
        d: diff,
        dk: diagramKind,
        vs: verificationStatus
      };
      if (topology) item.topo = topology;
      if (formulaRaw) item.f = String(formulaRaw).trim();
      if (altRaw) item.alt = String(altRaw).trim();
      if (fnRaw) item.fn = String(fnRaw).trim();
      if (riskList.length) item.risk = riskList;
      if (fl.modelHint) item.m3d = fl.modelHint;
      if (fl.txt) { item.origin = 'txt500'; txtMapped++; }
      item.sim = defaultSimulators(cat.id, topology);

      items.push(item);
      perCatCount[cat.id]++;
      perSubCount[subObj.id] = (perSubCount[subObj.id] || 0) + 1;
      diffCounts[diff]++;
      diagCounts[diagramKind]++;
      verifCounts[verificationStatus]++;
    }
  }

  // Strict ID uniqueness assertion
  const idSet = new Set(items.map(x => x.id));
  if (idSet.size !== items.length) {
    throw new Error('Duplicate permanent circuit ID generated!');
  }

  const catalog = {
    schema: 'U-ECKD-1.0',
    version: '2026.12.1',
    generatedAt: '2026-12-15',
    honestyNote: 'Starter technical profiles for offline reference and user customization. Conceptual diagrams are explicitly labeled; unavailable schematics are never faked. Generated entries are marked Requires Review or Partially Verified — never auto-marked Verified. Simulations are listed as tool recommendations only (not executed).',
    count: items.length,
    categoryCount: categories.length,
    subcategoryCount: subcategories.length,
    topologyCount: VALID_TOPOLOGIES.size,
    categories,
    subcategories,
    riskCatalog: RISK_MAP,
    templates: TEMPLATES,
    items
  };

  const exactDrops = duplicateDrops.filter(d => d.reason === 'normalized_exact_collision');
  const nearMatches = duplicateDrops.filter(d => d.reason !== 'normalized_exact_collision');

  const auditReport = {
    schema: 'U-ECKD-Audit-1.0',
    version: catalog.version,
    generatedAt: catalog.generatedAt,
    totalPrimaryCategories: categories.length,
    totalSubcategories: subcategories.length,
    rawRecordsInspected: totalRaw,
    totalUniqueCircuits: items.length,
    exactDuplicatesRemoved: exactDrops.length,
    exactDuplicatesList: exactDrops,
    nearMatchReviewCount: nearMatches.length,
    txtSourceReconciliation: {
      sourceNote: 'User-attached 2,000 Circuit Names.txt contained 25 categories × 20 base architectures × 4 qualifier prefixes (e.g. Low Power / RF Front End / MOSFET Discrete / High Frequency). All 500 base architectures were consolidated without artificial qualifier duplication, typos corrected, and 25 additional primary categories added to meet the full 50-category U-ECKD blueprint.',
      baseArchitecturesTaggedDirectly: txtMapped
    },
    difficultyBreakdown: {
      'L1 Beginner': diffCounts[1],
      'L2 Intermediate': diffCounts[2],
      'L3 Advanced': diffCounts[3],
      'L4 Professional': diffCounts[4],
      'L5 Research / Specialized': diffCounts[5]
    },
    diagramBreakdown: diagCounts,
    verificationBreakdown: verifCounts,
    safetyRiskBreakdown: riskCounts,
    circuitsPerCategory: categories.map(c => ({ id: c.id, name: c.name, count: perCatCount[c.id] || 0 })),
    circuitsPerSubcategoryCount: Object.keys(perSubCount).length,
    remainingEmptyCategories: categories.filter(c => !perCatCount[c.id]).map(c => c.id),
    remainingEmptySubcategories: subcategories.filter(s => !perSubCount[s.id]).map(s => s.id)
  };

  fs.mkdirSync(OUT_DIR, { recursive: true });
  const catPath = path.join(OUT_DIR, 'catalog.json');
  const auditPath = path.join(OUT_DIR, 'audit-report.json');
  const catJson = JSON.stringify(catalog);
  fs.writeFileSync(catPath, catJson, 'utf8');
  fs.writeFileSync(auditPath, JSON.stringify(auditReport, null, 2) + '\n', 'utf8');

  console.log(
    `U-ECKD CATALOG BUILT: ${categories.length} categories, ${subcategories.length} subcategories, ` +
    `${items.length} unique circuits (${exactDrops.length} exact dups removed, ${nearMatches.length} near-matches flagged) | ` +
    `schematics=${diagCounts.schematic}, conceptual=${diagCounts.conceptual_block}, unavailable=${diagCounts.unavailable} | ` +
    `size=${(Buffer.byteLength(catJson, 'utf8') / 1024).toFixed(1)} KB`
  );
  if (exactDrops.length) {
    console.log('Exact duplicates dropped:', exactDrops.map(d => `${d.catId}:${d.title}`).join(', '));
  }
  if (auditReport.remainingEmptySubcategories.length) {
    throw new Error('Empty subcategories found: ' + auditReport.remainingEmptySubcategories.join(', '));
  }
}

buildCatalog();
