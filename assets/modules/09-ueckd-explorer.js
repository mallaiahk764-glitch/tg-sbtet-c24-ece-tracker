/* Universal Electronics Circuit Knowledge Database (U-ECKD) — Offline Engine & Explorer
 * Loads /assets/data/circuits/catalog.json & explanations-custom.json asynchronously (PWA-cached).
 * Zero inline handlers, zero eval/Function, strict CSP safe.
 * Cleanly separates technical circuit profiles & vector schematics from user-editable explanations.
 */
(function () {
  'use strict';

  var W = window;
  var CATALOG_URL = '/assets/data/circuits/catalog.json';
  var CUSTOM_URL = '/assets/data/circuits/explanations-custom.json';
  var LS_EXPL = 'ueckd_custom_expl_v1';
  var LS_BOOKMARKS = 'ueckd_bookmarks_v1';
  var LS_RECENTS = 'ueckd_recents_v1';
  var PAGE_SIZE = 24;

  var DIFF_LABELS = {
    1: 'L1 Beginner',
    2: 'L2 Intermediate',
    3: 'L3 Advanced',
    4: 'L4 Professional',
    5: 'L5 Specialized'
  };

  var DIAG_META = {
    schematic: { label: 'Vector Schematic', cls: 'is-schem' },
    conceptual_block: { label: 'Conceptual Block Diagram', cls: 'is-concept' },
    unavailable: { label: 'Diagram Unavailable', cls: 'is-unavail' }
  };

  var VERIF_CLS = {
    'Verified': 'is-ver',
    'Partially Verified': 'is-part',
    'Requires Review': 'is-rev'
  };

  var state = {
    loaded: false,
    loading: false,
    error: '',
    catalog: null,
    customFile: { overrides: {} },
    loadPromise: null,
    openExplorer: false,
    showStats: false,
    activeDetailId: '',
    page: 1,
    filters: {
      q: '',
      catId: '',
      subcatId: '',
      diff: '',
      dk: '',
      vs: '',
      risk: '',
      sim: '',
      view: 'all', // all | bookmarked | recent
      sort: 'relevance'
    }
  };

  var _index = null;
  var _catMap = null;
  var _subMap = null;

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function safeAttrArg(s) {
    return esc(String(s == null ? '' : s).replace(/\\/g, '\\\\').replace(/'/g, "\\'").replace(/[\r\n]/g, ' '));
  }

  function norm(s) {
    return String(s || '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, ' ')
      .trim();
  }

  function queryTokens(qNorm) {
    if (!qNorm) return [];
    var all = qNorm.split(' ').filter(function (t) { return t.length > 0; });
    var filtered = all.filter(function (t) { return t !== 'circuit' && t !== 'circuits'; });
    return filtered.length ? filtered : all;
  }

  function readLs(key, fallback) {
    try {
      var raw = localStorage.getItem(key);
      if (!raw) return fallback;
      var parsed = JSON.parse(raw);
      return parsed && typeof parsed === 'object' ? parsed : fallback;
    } catch (_) {
      return fallback;
    }
  }

  function writeLs(key, val) {
    try {
      localStorage.setItem(key, JSON.stringify(val));
      return true;
    } catch (_) {
      return false;
    }
  }

  function getBookmarks() {
    var arr = readLs(LS_BOOKMARKS, []);
    return Array.isArray(arr) ? arr : [];
  }

  function getRecents() {
    var arr = readLs(LS_RECENTS, []);
    return Array.isArray(arr) ? arr : [];
  }

  function getLocalOverrides() {
    var obj = readLs(LS_EXPL, {});
    return obj && !Array.isArray(obj) ? obj : {};
  }

  function toggleBookmark(id) {
    var bm = getBookmarks();
    var idx = bm.indexOf(id);
    if (idx >= 0) bm.splice(idx, 1);
    else bm.unshift(id);
    writeLs(LS_BOOKMARKS, bm.slice(0, 300));
    return idx < 0;
  }

  function pushRecent(id) {
    if (!id) return;
    var rec = getRecents().filter(function (x) { return x !== id; });
    rec.unshift(id);
    writeLs(LS_RECENTS, rec.slice(0, 40));
  }

  function buildIndex(cat) {
    _catMap = {};
    _subMap = {};
    (cat.categories || []).forEach(function (c) { _catMap[c.id] = c; });
    (cat.subcategories || []).forEach(function (s) { _subMap[s.id] = s; });
    _index = (cat.items || []).map(function (it) {
      var c = _catMap[it.catId] || {};
      return {
        item: it,
        idLow: it.id.toLowerCase(),
        titleNorm: norm(it.title),
        altNorm: norm(it.alt || ''),
        hayNorm: norm([
          it.id, it.title, it.alt, it.fn, it.cat, c.name, it.subcat,
          it.topo, it.f, (it.sim || []).join(' '), (it.risk || []).join(' ')
        ].join(' '))
      };
    });
  }

  function ensureLoaded() {
    if (state.loaded) return Promise.resolve(state.catalog);
    if (state.loadPromise) return state.loadPromise;
    if (typeof W.fetch !== 'function') return Promise.resolve(null);
    state.loading = true;
    state.loadPromise = Promise.all([
      W.fetch(CATALOG_URL, { credentials: 'same-origin' }).then(function (r) {
        if (!r || !r.ok) throw new Error('HTTP ' + (r ? r.status : 'err'));
        return r.json();
      }),
      W.fetch(CUSTOM_URL, { credentials: 'same-origin' }).then(function (r) {
        return r && r.ok ? r.json() : { overrides: {} };
      }).catch(function () { return { overrides: {} }; })
    ]).then(function (pair) {
      var cat = pair[0];
      if (!cat || !Array.isArray(cat.items)) throw new Error('Invalid U-ECKD catalog format');
      state.catalog = cat;
      state.customFile = pair[1] && typeof pair[1] === 'object' ? pair[1] : { overrides: {} };
      buildIndex(cat);
      state.loaded = true;
      state.loading = false;
      state.error = '';
      if (document.getElementById('ueckdExplorerMount')) renderExplorerInside();
      return cat;
    }).catch(function (err) {
      state.loading = false;
      state.error = String(err && err.message || 'Offline catalog unavailable');
      state.loadPromise = null;
      return null;
    });
    return state.loadPromise;
  }

  function riskTagsText(item) {
    var rc = (state.catalog && state.catalog.riskCatalog) || {};
    var arr = item.risk || [];
    if (!arr.length) return 'Standard low-voltage bench safety';
    return arr.map(function (k) { return (rc[k] && rc[k].tag) || k; }).join(', ');
  }

  function interpolateTemplate(str, item) {
    return String(str || '')
      .replace(/\{\{id\}\}/g, item.id)
      .replace(/\{\{title\}\}/g, item.title)
      .replace(/\{\{fn\}\}/g, item.fn || 'Core electronics circuit profile.')
      .replace(/\{\{cat\}\}/g, item.cat || '')
      .replace(/\{\{subcat\}\}/g, item.subcat || '')
      .replace(/\{\{topology\}\}/g, item.topo || 'unassigned')
      .replace(/\{\{formula\}\}/g, item.f || 'See datasheet / standard reference')
      .replace(/\{\{safety\}\}/g, riskTagsText(item));
  }

  /* 5-tier explanation priority:
   * 1. localStorage override (live browser Edit Explanation)
   * 2. explanations-custom.json overrides[id]
   * 3. explanations-custom.json overrides["topology:<name>"]
   * 4. catalog.json item.explanation
   * 5. catalog.json templates[_schematic | _conceptual | _unavailable | _default]
   */
  function resolveExplanation(item) {
    var local = getLocalOverrides();
    var fileOv = (state.customFile && state.customFile.overrides) || {};
    var tpls = (state.catalog && state.catalog.templates) || {};
    var baseKey = item.dk === 'schematic' ? '_schematic'
      : (item.dk === 'conceptual_block' ? '_conceptual'
      : (item.dk === 'unavailable' ? '_unavailable' : '_default'));
    var base = tpls[baseKey] || tpls._default || {};

    var tier = 'template';
    var chosen = null;
    if (local[item.id]) { chosen = local[item.id]; tier = 'local'; }
    else if (fileOv[item.id]) { chosen = fileOv[item.id]; tier = 'custom_file'; }
    else if (item.topo && fileOv['topology:' + item.topo]) { chosen = fileOv['topology:' + item.topo]; tier = 'topology_file'; }
    else if (item.explanation && typeof item.explanation === 'object') { chosen = item.explanation; tier = 'catalog'; }

    var src = chosen || {};
    var rawSteps = Array.isArray(src.steps) && src.steps.length ? src.steps : (base.steps || []);
    var rawApps = Array.isArray(src.applications) && src.applications.length ? src.applications : (base.applications || []);

    return {
      source: tier,
      summary: interpolateTemplate(src.summary || base.summary || item.fn || '', item),
      working: interpolateTemplate(src.working || base.working || '', item),
      steps: rawSteps.map(function (st) { return interpolateTemplate(st, item); }),
      applications: rawApps.map(function (a) { return interpolateTemplate(a, item); }),
      mistake: interpolateTemplate(src.mistake || base.mistake || '', item)
    };
  }

  function renderSvgForItem(item, maxWidthPx) {
    if (!item || !item.topo || item.dk === 'unavailable') return '';
    if (!W.CircuitSchematicEngine || typeof W.CircuitSchematicEngine.render !== 'function') return '';
    try {
      var rawSvg = W.CircuitSchematicEngine.render(
        item.topo,
        { title: item.title, formula: item.f || '', subtitle: item.cat + ' · ' + item.subcat },
        item.title
      );
      if (!rawSvg || typeof rawSvg !== 'string' || rawSvg.indexOf('<svg') < 0) return '';
      if (maxWidthPx) {
        var extraStyle = 'max-width:' + Number(maxWidthPx) + 'px;width:100%;height:auto;';
        if (/<svg\b[^>]*\sstyle="/.test(rawSvg)) {
          return rawSvg.replace(/(<svg\b[^>]*\sstyle=")([^"]*)"/, '$1' + extraStyle + '$2"');
        }
        return rawSvg.replace('<svg ', '<svg style="' + extraStyle + '" ');
      }
      return rawSvg;
    } catch (_) {
      return '';
    }
  }

  function hasToken(hay, tok) {
    if (!hay || !tok) return false;
    if (tok.length <= 3) {
      return (' ' + hay + ' ').indexOf(' ' + tok + ' ') >= 0;
    }
    return hay.indexOf(tok) >= 0;
  }

  function scoreMatch(entry, qRawLow, qNorm, qTokens) {
    if (!qNorm && !qRawLow) return 1;
    var s = 0;
    if (qRawLow && entry.idLow === qRawLow) return 1000;
    if (entry.titleNorm === qNorm) return 900;
    if (qRawLow && /^ckt-\d/.test(qRawLow) && entry.idLow.indexOf(qRawLow) >= 0) return 520;
    if (entry.idLow.indexOf(qNorm) >= 0) s += 420;
    if (hasToken(entry.titleNorm, qNorm)) s += 280;
    else if (entry.altNorm && hasToken(entry.altNorm, qNorm)) s += 210;
    var matched = 0;
    var titleHits = 0;
    for (var i = 0; i < qTokens.length; i++) {
      var tok = qTokens[i];
      if (!tok) continue;
      if (hasToken(entry.titleNorm, tok)) { titleHits++; matched++; s += 45; }
      else if (entry.altNorm && hasToken(entry.altNorm, tok)) { matched++; s += 28; }
      else if (hasToken(entry.hayNorm, tok)) { matched++; s += 16; }
    }
    if (qTokens.length > 0 && matched < qTokens.length) return 0;
    if (titleHits === qTokens.length && qTokens.length > 0) s += 90;
    if (entry.item.dk === 'schematic') s += 8;
    return s;
  }

  function filterItems(f) {
    if (!state.loaded || !_index) return [];
    var qRawLow = String(f.q || '').trim().toLowerCase();
    var qNorm = norm(f.q || '');
    var qTokens = queryTokens(qNorm);
    var bmSet = f.view === 'bookmarked' ? new Set(getBookmarks()) : null;
    var recList = f.view === 'recent' ? getRecents() : null;
    var recOrder = {};
    if (recList) recList.forEach(function (id, i) { recOrder[id] = i; });

    var hits = [];
    for (var i = 0; i < _index.length; i++) {
      var e = _index[i];
      var it = e.item;
      if (f.catId && it.catId !== f.catId) continue;
      if (f.subcatId && it.subcatId !== f.subcatId) continue;
      if (f.diff && String(it.d) !== String(f.diff)) continue;
      if (f.dk && it.dk !== f.dk) continue;
      if (f.vs && it.vs !== f.vs) continue;
      if (f.risk && (!(it.risk || []).includes(f.risk))) continue;
      if (f.sim && (!(it.sim || []).includes(f.sim))) continue;
      if (bmSet && !bmSet.has(it.id)) continue;
      if (recList && typeof recOrder[it.id] !== 'number') continue;

      var sc = scoreMatch(e, qRawLow, qNorm, qTokens);
      if (qTokens.length > 0 && sc <= 0) continue;
      hits.push({ item: it, score: sc, recPos: recList ? recOrder[it.id] : 0 });
    }

    var sort = f.sort || 'relevance';
    hits.sort(function (a, b) {
      if (f.view === 'recent' && !qNorm && sort === 'relevance') return a.recPos - b.recPos;
      if (sort === 'title') return a.item.title.localeCompare(b.item.title);
      if (sort === 'id') return a.item.id.localeCompare(b.item.id);
      if (sort === 'difficulty_asc') return (a.item.d - b.item.d) || a.item.title.localeCompare(b.item.title);
      if (sort === 'difficulty_desc') return (b.item.d - a.item.d) || a.item.title.localeCompare(b.item.title);
      return (b.score - a.score) || a.item.title.localeCompare(b.item.title);
    });
    return hits;
  }

  function search(query, limit) {
    if (!state.loaded || !_index) return [];
    var hits = filterItems({ q: query, sort: 'relevance' });
    return hits.slice(0, limit || 12).map(function (h) {
      return Object.assign({}, h.item, { _score: h.score });
    });
  }

  function getBestMatch(query) {
    var qRawLow = String(query || '').trim().toLowerCase();
    var qn = norm(query);
    if (!qn || qn.length < 3) return null;
    var list = search(query, 3);
    if (!list.length) return null;
    var top = list[0];
    if (top._score >= 210 || norm(top.title) === qn || top.id.toLowerCase() === qRawLow) return top;
    return null;
  }

  function getItemById(id) {
    if (!state.loaded || !state.catalog) return null;
    var arr = state.catalog.items;
    for (var i = 0; i < arr.length; i++) if (arr[i].id === id) return arr[i];
    return null;
  }

  function getRelated(item, limit) {
    if (!item || !state.loaded || !state.catalog) return [];
    var out = [];
    var items = state.catalog.items;
    for (var i = 0; i < items.length && out.length < (limit || 6); i++) {
      var cand = items[i];
      if (cand.id === item.id) continue;
      if (cand.subcatId === item.subcatId || (item.topo && cand.topo === item.topo)) {
        out.push(cand);
      }
    }
    return out;
  }

  function computeLiveStats() {
    var items = (state.catalog && state.catalog.items) || [];
    var diag = { schematic: 0, conceptual_block: 0, unavailable: 0 };
    var verif = { Verified: 0, 'Partially Verified': 0, 'Requires Review': 0 };
    var diff = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
    var risk = {};
    var customCount = Object.keys(getLocalOverrides()).length + Object.keys((state.customFile && state.customFile.overrides) || {}).length;
    items.forEach(function (it) {
      diag[it.dk] = (diag[it.dk] || 0) + 1;
      verif[it.vs] = (verif[it.vs] || 0) + 1;
      diff[it.d] = (diff[it.d] || 0) + 1;
      (it.risk || []).forEach(function (rk) { risk[rk] = (risk[rk] || 0) + 1; });
    });
    return {
      total: items.length,
      categories: (state.catalog && state.catalog.categories && state.catalog.categories.length) || 0,
      subcategories: (state.catalog && state.catalog.subcategories && state.catalog.subcategories.length) || 0,
      topologies: (state.catalog && state.catalog.topologyCount) || 0,
      diag: diag,
      verif: verif,
      diff: diff,
      risk: risk,
      bookmarked: getBookmarks().length,
      customExplanations: customCount
    };
  }

  /* ---------------- Client-Side Exports (Strict CSV / SQL Escaping) ---------------- */
  function triggerDownload(filename, mime, content) {
    var blob = new Blob([content], { type: mime });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    setTimeout(function () {
      try { document.body.removeChild(a); URL.revokeObjectURL(url); } catch (_) {}
    }, 500);
  }

  function csvCell(v) {
    var s = String(v == null ? '' : v);
    if (/^[=+\-@\t\r]/.test(s)) s = "'" + s;
    return '"' + s.replace(/"/g, '""') + '"';
  }

  function sqlLit(v) {
    if (v == null || v === '') return 'NULL';
    return "'" + String(v).replace(/'/g, "''") + "'";
  }

  function exportFiltered(format) {
    if (!state.loaded) return;
    var rows = filterItems(state.filters).map(function (h) { return h.item; });
    var stamp = new Date().toISOString().slice(0, 10);
    if (format === 'json') {
      var payload = {
        schema: state.catalog.schema,
        version: state.catalog.version,
        exportedAt: stamp,
        count: rows.length,
        honestyNote: state.catalog.honestyNote,
        items: rows.map(function (it) {
          return Object.assign({}, it, { activeExplanation: resolveExplanation(it) });
        })
      };
      triggerDownload('ueckd-circuits-' + stamp + '.json', 'application/json;charset=utf-8', JSON.stringify(payload, null, 2));
      return;
    }
    if (format === 'csv') {
      var cols = ['id', 'catId', 'subcatId', 'category', 'subcategory', 'title', 'alternativeNames', 'difficulty', 'diagramKind', 'verificationStatus', 'topology', 'formula', 'function', 'safetyRisks', 'simulators'];
      var lines = [cols.map(csvCell).join(',')];
      rows.forEach(function (it) {
        lines.push([
          it.id, it.catId, it.subcatId, it.cat, it.subcat, it.title, it.alt || '',
          it.d, it.dk, it.vs, it.topo || '', it.f || '', it.fn || '',
          (it.risk || []).join('|'), (it.sim || []).join('|')
        ].map(csvCell).join(','));
      });
      triggerDownload('ueckd-circuits-' + stamp + '.csv', 'text/csv;charset=utf-8', lines.join('\r\n'));
      return;
    }
    if (format === 'sql') {
      var sql = [
        '-- Universal Electronics Circuit Knowledge Database (U-ECKD) Export ' + stamp,
        'CREATE TABLE IF NOT EXISTS ueckd_circuits (',
        '  id TEXT PRIMARY KEY,',
        '  cat_id TEXT NOT NULL,',
        '  subcat_id TEXT NOT NULL,',
        '  category TEXT NOT NULL,',
        '  subcategory TEXT NOT NULL,',
        '  title TEXT NOT NULL,',
        '  alt_names TEXT,',
        '  difficulty INTEGER NOT NULL,',
        '  diagram_kind TEXT NOT NULL,',
        '  verification_status TEXT NOT NULL,',
        '  topology TEXT,',
        '  formula TEXT,',
        '  primary_function TEXT,',
        '  safety_risks TEXT,',
        '  simulators TEXT',
        ');'
      ];
      rows.forEach(function (it) {
        sql.push(
          'INSERT INTO ueckd_circuits VALUES (' + [
            sqlLit(it.id), sqlLit(it.catId), sqlLit(it.subcatId), sqlLit(it.cat),
            sqlLit(it.subcat), sqlLit(it.title), sqlLit(it.alt), String(it.d),
            sqlLit(it.dk), sqlLit(it.vs), sqlLit(it.topo), sqlLit(it.f),
            sqlLit(it.fn), sqlLit((it.risk || []).join(',')), sqlLit((it.sim || []).join(','))
          ].join(', ') + ');'
        );
      });
      triggerDownload('ueckd-circuits-' + stamp + '.sql', 'application/sql;charset=utf-8', sql.join('\n') + '\n');
      return;
    }
    if (format === 'md') {
      var md = [
        '# U-ECKD Offline Circuit Export (' + stamp + ')',
        '',
        '> ' + state.catalog.honestyNote,
        '',
        '**Exported Records:** ' + rows.length,
        '',
        '| ID | Circuit Name | Category | Subcategory | Level | Diagram | Status | Formula |',
        '|---|---|---|---|---|---|---|---|'
      ];
      rows.forEach(function (it) {
        var safeCell = function (x) { return String(x || '').replace(/\|/g, '\\|').replace(/\r?\n/g, ' '); };
        md.push('| ' + [it.id, it.title, it.cat, it.subcat, 'L' + it.d, it.dk, it.vs, it.f || '—'].map(safeCell).join(' | ') + ' |');
      });
      triggerDownload('ueckd-circuits-' + stamp + '.md', 'text/markdown;charset=utf-8', md.join('\n') + '\n');
      return;
    }
    if (format === 'html') {
      var cap = rows.slice(0, 250);
      var noteCap = rows.length > cap.length ? '<p><em>Showing first ' + cap.length + ' of ' + rows.length + ' records in printable HTML sheet (use JSON/CSV/SQL for complete dumps).</em></p>' : '';
      var cards = cap.map(function (it) {
        var ex = resolveExplanation(it);
        var svg = it.dk !== 'unavailable' ? renderSvgForItem(it, 520) : '<p style="color:#64748b;font-style:italic;">Schematic marked unavailable — never substituted with unrelated artwork.</p>';
        return '<article class="card">' +
          '<div class="meta"><code>' + esc(it.id) + '</code> · ' + esc(it.cat) + ' › ' + esc(it.subcat) + ' · ' + esc(DIFF_LABELS[it.d] || ('L' + it.d)) + ' · ' + esc(it.vs) + '</div>' +
          '<h2>' + esc(it.title) + '</h2>' +
          (it.f ? '<div class="formula">' + esc(it.f) + '</div>' : '') +
          '<div class="diag">' + svg + '</div>' +
          '<p>' + esc(ex.summary) + '</p>' +
          '<p class="small"><strong>Safety:</strong> ' + esc(riskTagsText(it)) + ' &nbsp;|&nbsp; <strong>Simulators (not executed):</strong> ' + esc((it.sim || []).join(', ')) + '</p>' +
        '</article>';
      }).join('\n');
      var doc = '<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><title>U-ECKD Reference Sheet</title>' +
        '<style>body{font-family:system-ui,sans-serif;max-width:900px;margin:0 auto;padding:24px;color:#0f172a;background:#fff}' +
        'h1{margin-bottom:4px}.note{background:#f8fafc;border:1px solid #cbd5e1;padding:10px 14px;border-radius:8px;font-size:13px;margin-bottom:18px}' +
        '.card{border:1px solid #cbd5e1;border-radius:10px;padding:14px 16px;margin-bottom:16px;page-break-inside:avoid}' +
        '.meta{font-size:11.5px;color:#475569}.formula{font-family:monospace;background:#f1f5f9;padding:4px 8px;border-radius:4px;display:inline-block;margin:6px 0}' +
        '.diag{margin:8px 0}.small{font-size:12px;color:#334155}@media print{body{padding:0}.no-print{display:none}}</style></head>' +
        '<body><h1>Universal Electronics Circuit Knowledge Database</h1>' +
        '<div class="note">' + esc(state.catalog.honestyNote) + '</div>' + noteCap + cards + '</body></html>';
      triggerDownload('ueckd-reference-' + stamp + '.html', 'text/html;charset=utf-8', doc);
    }
  }

  function exportCustomOverrides() {
    var merged = Object.assign({}, (state.customFile && state.customFile.overrides) || {}, getLocalOverrides());
    var out = {
      schema: 'U-ECKD-Explanations-1.0',
      description: 'User-owned explanation overrides merged into Topic Studio & U-ECKD Explorer.',
      exportedAt: new Date().toISOString().slice(0, 10),
      overrides: merged
    };
    triggerDownload('explanations-custom.json', 'application/json;charset=utf-8', JSON.stringify(out, null, 2));
  }

  /* ---------------- Printable / Modal Edit Explanation (CSP-Safe) ---------------- */
  function openEditModal(circuitId) {
    var item = getItemById(circuitId);
    if (!item) return;
    var ex = resolveExplanation(item);
    var existing = document.getElementById('ueckdEditBackdrop');
    if (existing) existing.remove();

    var backdrop = document.createElement('div');
    backdrop.id = 'ueckdEditBackdrop';
    backdrop.className = 'ueckd-modal-bg';
    backdrop.setAttribute('role', 'dialog');
    backdrop.setAttribute('aria-modal', 'true');
    backdrop.setAttribute('aria-label', 'Edit Explanation for ' + item.title);

    var box = document.createElement('div');
    box.className = 'ueckd-modal';
    box.innerHTML =
      '<div class="ueckd-modal-hd">' +
        '<div><strong>Edit Explanation</strong><div class="ueckd-sub">' + esc(item.id) + ' · ' + esc(item.title) + '</div></div>' +
        '<button type="button" class="btn btn-sm" id="ueckdEditClose" aria-label="Close">✕</button>' +
      '</div>' +
      '<div class="ueckd-modal-note">Stored cleanly in your browser (Tier 1 override). Use <em>Export overrides JSON</em> to save permanently into <code>assets/data/circuits/explanations-custom.json</code>. Schematics stay untouched.</div>' +
      '<label class="ueckd-lbl">Summary<textarea id="ueckdEdSum" rows="2"></textarea></label>' +
      '<label class="ueckd-lbl">Working Principle<textarea id="ueckdEdWork" rows="4"></textarea></label>' +
      '<label class="ueckd-lbl">Key Steps (one per line)<textarea id="ueckdEdSteps" rows="4"></textarea></label>' +
      '<label class="ueckd-lbl">Applications (one per line)<textarea id="ueckdEdApps" rows="3"></textarea></label>' +
      '<label class="ueckd-lbl">Common Mistake / Safety Note<textarea id="ueckdEdMist" rows="2"></textarea></label>' +
      '<div class="ueckd-modal-ft">' +
        '<button type="button" class="btn btn-sm" id="ueckdEdReset">Reset to Default</button>' +
        '<button type="button" class="btn btn-sm" id="ueckdEdExport">Export overrides JSON</button>' +
        '<button type="button" class="btn btn-primary btn-sm" id="ueckdEdSave">Save Explanation</button>' +
      '</div>';

    backdrop.appendChild(box);
    document.body.appendChild(backdrop);

    box.querySelector('#ueckdEdSum').value = ex.summary;
    box.querySelector('#ueckdEdWork').value = ex.working;
    box.querySelector('#ueckdEdSteps').value = (ex.steps || []).join('\n');
    box.querySelector('#ueckdEdApps').value = (ex.applications || []).join('\n');
    box.querySelector('#ueckdEdMist').value = ex.mistake;

    function close() { backdrop.remove(); }
    box.querySelector('#ueckdEditClose').addEventListener('click', close);
    backdrop.addEventListener('click', function (ev) { if (ev.target === backdrop) close(); });
    box.querySelector('#ueckdEdExport').addEventListener('click', exportCustomOverrides);
    box.querySelector('#ueckdEdReset').addEventListener('click', function () {
      var local = getLocalOverrides();
      delete local[item.id];
      writeLs(LS_EXPL, local);
      close();
      renderExplorerInside();
      if (typeof W.showToast === 'function') W.showToast('Reset explanation to catalog default.');
    });
    box.querySelector('#ueckdEdSave').addEventListener('click', function () {
      var local = getLocalOverrides();
      local[item.id] = {
        summary: box.querySelector('#ueckdEdSum').value.trim(),
        working: box.querySelector('#ueckdEdWork').value.trim(),
        steps: box.querySelector('#ueckdEdSteps').value.split('\n').map(function (s) { return s.trim(); }).filter(Boolean),
        applications: box.querySelector('#ueckdEdApps').value.split('\n').map(function (s) { return s.trim(); }).filter(Boolean),
        mistake: box.querySelector('#ueckdEdMist').value.trim()
      };
      writeLs(LS_EXPL, local);
      close();
      renderExplorerInside();
      if (typeof W.showToast === 'function') W.showToast('Saved custom explanation for ' + item.id + '.');
    });
  }

  /* ---------------- Detail Banner / Card inside Topic Studio Search ---------------- */
  function renderTopicResultCard(item) {
    if (!item) return '';
    var ex = resolveExplanation(item);
    var dm = DIAG_META[item.dk] || DIAG_META.unavailable;
    var vc = VERIF_CLS[item.vs] || 'is-rev';
    var rc = (state.catalog && state.catalog.riskCatalog) || {};
    var riskPills = (item.risk || []).map(function (rk) {
      var info = rc[rk] || { tag: rk, level: 'medium' };
      return '<span class="ueckd-pill ueckd-risk-' + esc(info.level || 'medium') + '">⚠ ' + esc(info.tag) + '</span>';
    }).join('');
    var bmActive = getBookmarks().indexOf(item.id) >= 0;
    var svg = item.dk !== 'unavailable' ? renderSvgForItem(item) : '';
    var diagHtml = svg
      ? '<figure class="ts-fig ueckd-fig" data-diagram-kind="' + esc(item.dk) + '"><div class="ts-fig-badge ' + (item.dk === 'conceptual_block' ? 'is-concept' : '') + '">' + esc(dm.label) + '</div>' +
          svg + '<figcaption>' + esc(item.title) + (item.topo ? ' · ' + esc(item.topo) : '') + '</figcaption>' +
          (item.dk === 'conceptual_block' ? '<div class="ts-fig-note">Architectural block diagram — full component-level schematic depends on chosen IC/spec.</div>' : '') +
        '</figure>'
      : '<div class="ts-none">Schematic marked <strong>unavailable</strong> for ' + esc(item.title) + ' — never substituted with unrelated drawings.</div>';
    var conceptBar = item.dk === 'conceptual_block'
      ? '<div class="ts-class-bar is-concept" data-topic-class="system_or_application">' +
          '<div class="ts-class-hd"><span class="ts-class-tag">System / Conceptual Architecture</span><span>Shown as an honest block diagram instead of a fake schematic.</span></div>' +
          '<div><strong>Needed for a full electrical schematic:</strong> Specify exact IC part numbers, supply rails, operating bandwidth/load, and interface levels.</div>' +
        '</div>'
      : '';
    var safeId = safeAttrArg(item.id);
    return '<section class="ts-step ueckd-ts-card" data-ueckd-id="' + esc(item.id) + '">' +
      '<div class="ueckd-ts-top">' +
        '<div>' +
          '<div class="ueckd-meta-row">' +
            '<code class="ueckd-id">' + esc(item.id) + '</code>' +
            '<span class="ueckd-crumb">' + esc(item.cat) + ' › ' + esc(item.subcat) + '</span>' +
            '<span class="ueckd-pill ' + esc(vc) + '">' + esc(item.vs) + '</span>' +
            '<span class="ueckd-pill ' + esc(dm.cls) + '">' + esc(dm.label) + '</span>' +
            '<span class="ueckd-pill">L' + esc(item.d) + '</span>' +
            riskPills +
          '</div>' +
          '<h3 class="ueckd-ts-title">' + esc(item.title) + '</h3>' +
          (item.alt ? '<div class="ueckd-alt">Also known as: ' + esc(item.alt) + '</div>' : '') +
        '</div>' +
        '<div class="ueckd-ts-actions">' +
          '<button type="button" class="btn btn-sm" data-on-click="ueckdToggleBookmark(\'' + safeId + '\')">' + (bmActive ? '★ Saved' : '☆ Save') + '</button>' +
          '<button type="button" class="btn btn-sm" data-on-click="ueckdEditExplanation(\'' + safeId + '\')">✎ Edit Explanation</button>' +
        '</div>' +
      '</div>' +
      (item.f ? '<div class="ts-formula"><span class="ts-formula-lbl">Key Relation</span><code>' + esc(item.f) + '</code></div>' : '') +
      conceptBar +
      diagHtml +
      '<div class="ueckd-expl-box">' +
        '<div class="ueckd-expl-hd"><strong>Explanation</strong> <span class="ueckd-sub">source: ' + esc(ex.source) + ' (editable)</span></div>' +
        '<p class="ts-p">' + esc(ex.working) + '</p>' +
        (ex.steps.length ? '<ol class="ts-list">' + ex.steps.map(function (st) { return '<li>' + esc(st) + '</li>'; }).join('') + '</ol>' : '') +
        '<div class="ueckd-sim-note"><strong>Recommended simulators (not executed here):</strong> ' + esc((item.sim || []).join(', ') || 'None specified') + '</div>' +
      '</div>' +
      '<div class="ts-none">No physical 3D simulation exists for “' + esc(item.title) + '” yet — we never substitute an unrelated 3D model.</div>' +
    '</section>';
  }

  /* ---------------- Main Collapsible Explorer UI inside #tsIntelHost ---------------- */
  function buildStatsHtml() {
    var st = computeLiveStats();
    var maxDiff = Math.max(1, st.diff[1], st.diff[2], st.diff[3], st.diff[4], st.diff[5]);
    var diffBars = [1, 2, 3, 4, 5].map(function (lvl) {
      var pct = Math.round(((st.diff[lvl] || 0) / maxDiff) * 100);
      return '<div class="ueckd-bar-row"><span>' + esc(DIFF_LABELS[lvl]) + '</span>' +
        '<span class="ueckd-bar-track"><span class="ueckd-bar-fill" style="width:' + pct + '%"></span></span>' +
        '<span>' + esc(st.diff[lvl] || 0) + '</span></div>';
    }).join('');
    return '<div class="ueckd-stats-panel">' +
      '<div class="ueckd-stat-grid">' +
        '<div class="ueckd-stat"><b>' + st.total.toLocaleString() + '</b><span>Unique Circuits</span></div>' +
        '<div class="ueckd-stat"><b>' + st.categories + '</b><span>Primary Categories</span></div>' +
        '<div class="ueckd-stat"><b>' + st.subcategories + '</b><span>Subcategories</span></div>' +
        '<div class="ueckd-stat"><b>' + st.diag.schematic.toLocaleString() + '</b><span>Vector Schematics</span></div>' +
        '<div class="ueckd-stat"><b>' + st.diag.conceptual_block + '</b><span>Conceptual Blocks</span></div>' +
        '<div class="ueckd-stat"><b>' + st.diag.unavailable + '</b><span>Diagram Unavailable</span></div>' +
        '<div class="ueckd-stat"><b>' + st.verif['Partially Verified'].toLocaleString() + '</b><span>Partially Verified</span></div>' +
        '<div class="ueckd-stat"><b>' + st.verif['Requires Review'] + '</b><span>Requires Review</span></div>' +
        '<div class="ueckd-stat"><b>' + st.topologies + '</b><span>SVG Topologies</span></div>' +
        '<div class="ueckd-stat"><b>' + st.bookmarked + '</b><span>Bookmarked</span></div>' +
      '</div>' +
      '<div class="ueckd-diff-bars">' + diffBars + '</div>' +
      '<div class="ueckd-honesty">' + esc((state.catalog && state.catalog.honestyNote) || '') + '</div>' +
    '</div>';
  }

  function buildDetailDrawerHtml(item) {
    var ex = resolveExplanation(item);
    var dm = DIAG_META[item.dk] || DIAG_META.unavailable;
    var vc = VERIF_CLS[item.vs] || 'is-rev';
    var bmActive = getBookmarks().indexOf(item.id) >= 0;
    var rc = (state.catalog && state.catalog.riskCatalog) || {};
    var riskHtml = (item.risk || []).map(function (rk) {
      var info = rc[rk] || { tag: rk, level: 'medium', std: '' };
      return '<span class="ueckd-pill ueckd-risk-' + esc(info.level || 'medium') + '">⚠ ' + esc(info.tag) + (info.std ? ' (' + esc(info.std) + ')' : '') + '</span>';
    }).join('');
    var svg = item.dk !== 'unavailable' ? renderSvgForItem(item) : '';
    var rel = getRelated(item, 5);
    var safeId = safeAttrArg(item.id);
    return '<div class="ueckd-detail">' +
      '<div class="ueckd-detail-hd">' +
        '<div>' +
          '<div class="ueckd-meta-row">' +
            '<code class="ueckd-id">' + esc(item.id) + '</code>' +
            '<span class="ueckd-crumb">' + esc(item.catId) + ' · ' + esc(item.cat) + ' › ' + esc(item.subcat) + '</span>' +
            '<span class="ueckd-pill ' + esc(vc) + '">' + esc(item.vs) + '</span>' +
            '<span class="ueckd-pill ' + esc(dm.cls) + '">' + esc(dm.label) + '</span>' +
            '<span class="ueckd-pill">' + esc(DIFF_LABELS[item.d] || ('L' + item.d)) + '</span>' +
          '</div>' +
          '<h4>' + esc(item.title) + '</h4>' +
          (item.alt ? '<div class="ueckd-alt">Aliases: ' + esc(item.alt) + '</div>' : '') +
        '</div>' +
        '<div class="ueckd-ts-actions">' +
          '<button type="button" class="btn btn-sm" data-on-click="ueckdToggleBookmark(\'' + safeId + '\')">' + (bmActive ? '★ Saved' : '☆ Save') + '</button>' +
          '<button type="button" class="btn btn-sm" data-on-click="ueckdEditExplanation(\'' + safeId + '\')">✎ Edit Explanation</button>' +
          '<button type="button" class="btn btn-sm" data-on-click="ueckdCloseDetail()">Close</button>' +
        '</div>' +
      '</div>' +
      (riskHtml ? '<div class="ueckd-risk-row">' + riskHtml + '</div>' : '') +
      (item.f ? '<div class="ts-formula"><span class="ts-formula-lbl">Key Relation</span><code>' + esc(item.f) + '</code></div>' : '') +
      (svg
        ? '<figure class="ts-fig ueckd-fig"><div class="ts-fig-badge ' + (item.dk === 'conceptual_block' ? 'is-concept' : '') + '">' + esc(dm.label) + '</div>' + svg +
          '<figcaption>' + esc(item.title) + (item.topo ? ' · topology: ' + esc(item.topo) : '') + '</figcaption>' +
          (item.dk === 'conceptual_block' ? '<div class="ts-fig-note">Conceptual architecture only — expand into vendor schematics before building hardware.</div>' : '') +
          '</figure>'
        : '<div class="ts-none">Schematic marked unavailable so no misleading drawing is displayed.</div>') +
      '<div class="ueckd-expl-box">' +
        '<div class="ueckd-expl-hd"><strong>Explanation</strong> <span class="ueckd-sub">source: ' + esc(ex.source) + '</span></div>' +
        '<p class="ts-p"><strong>Summary:</strong> ' + esc(ex.summary) + '</p>' +
        '<p class="ts-p">' + esc(ex.working) + '</p>' +
        (ex.steps.length ? '<ol class="ts-list">' + ex.steps.map(function (st) { return '<li>' + esc(st) + '</li>'; }).join('') + '</ol>' : '') +
        (ex.mistake ? '<div class="ts-warn"><strong>Safety / Mistake Note:</strong> ' + esc(ex.mistake) + '</div>' : '') +
        '<div class="ueckd-sim-note"><strong>Simulators (recommended only — not executed):</strong> ' + esc((item.sim || []).join(', ')) + '</div>' +
      '</div>' +
      (rel.length
        ? '<div class="ueckd-rel"><span class="ueckd-sub">Related circuits:</span> ' +
          rel.map(function (r) {
            return '<button type="button" class="ueckd-rel-btn" data-on-click="ueckdSelectCircuit(\'' + safeAttrArg(r.id) + '\')">' + esc(r.title) + '</button>';
          }).join('') + '</div>'
        : '') +
    '</div>';
  }

  function renderExplorerInside() {
    var mount = document.getElementById('ueckdExplorerMount');
    if (!mount) return;
    if (!state.loaded) {
      mount.innerHTML =
        '<div class="ueckd-shell">' +
          '<button type="button" class="ueckd-toggle-bar" data-on-click="ueckdToggleExplorer()">' +
            '<span><strong>Offline Circuit Library (U-ECKD)</strong> · 50 Categories · Loading catalog…</span>' +
            '<span>' + (state.error ? 'Unavailable' : 'Open ▾') + '</span>' +
          '</button>' +
        '</div>';
      return;
    }

    var st = computeLiveStats();
    if (!state.openExplorer) {
      mount.innerHTML =
        '<div class="ueckd-shell">' +
          '<button type="button" class="ueckd-toggle-bar" data-on-click="ueckdToggleExplorer()">' +
            '<span><strong>Browse Offline Circuit Database</strong> · ' + st.total.toLocaleString() + ' unique circuits · ' + st.categories + ' categories · ' + st.diag.schematic.toLocaleString() + ' schematics</span>' +
            '<span class="ueckd-open-lbl">Explore ▾</span>' +
          '</button>' +
        '</div>';
      return;
    }

    var f = state.filters;
    var cats = state.catalog.categories || [];
    var subs = (state.catalog.subcategories || []).filter(function (s) {
      return !f.catId || s.catId === f.catId;
    });
    var hits = filterItems(f);
    var totalPages = Math.max(1, Math.ceil(hits.length / PAGE_SIZE));
    if (state.page > totalPages) state.page = totalPages;
    var slice = hits.slice((state.page - 1) * PAGE_SIZE, state.page * PAGE_SIZE);
    var bmSet = new Set(getBookmarks());
    var riskCatalog = state.catalog.riskCatalog || {};

    var datalistOpts = (f.q && f.q.length >= 2 ? hits.slice(0, 10) : []).map(function (h) {
      return '<option value="' + esc(h.item.title) + '"></option>';
    }).join('');

    var rowsHtml = slice.length
      ? '<div class="ueckd-grid">' + slice.map(function (h) {
          var it = h.item;
          var dm = DIAG_META[it.dk] || DIAG_META.unavailable;
          var vc = VERIF_CLS[it.vs] || 'is-rev';
          var sid = safeAttrArg(it.id);
          return '<button type="button" class="ueckd-card' + (state.activeDetailId === it.id ? ' active' : '') + '" data-on-click="ueckdSelectCircuit(\'' + sid + '\')">' +
            '<div class="ueckd-card-top"><code>' + esc(it.id) + '</code><span>' + (bmSet.has(it.id) ? '★ ' : '') + 'L' + esc(it.d) + '</span></div>' +
            '<b class="ueckd-card-title">' + esc(it.title) + '</b>' +
            '<div class="ueckd-card-sub">' + esc(it.cat) + ' › ' + esc(it.subcat) + '</div>' +
            '<div class="ueckd-card-tags">' +
              '<span class="ueckd-pill ' + esc(dm.cls) + '">' + esc(dm.label) + '</span>' +
              '<span class="ueckd-pill ' + esc(vc) + '">' + esc(it.vs) + '</span>' +
            '</div>' +
          '</button>';
        }).join('') + '</div>'
      : '<div class="ts-none">No circuits match your active filters. Try clearing a filter or broadening the keyword.</div>';

    var detailItem = state.activeDetailId ? getItemById(state.activeDetailId) : null;

    mount.innerHTML =
      '<div class="ueckd-shell is-open">' +
        '<div class="ueckd-hd-bar">' +
          '<div class="ueckd-hd-title">' +
            '<strong>Offline Circuit Database (U-ECKD)</strong>' +
            '<span class="ueckd-sub">' + st.total.toLocaleString() + ' unique · ' + st.categories + ' categories · ' + st.subcategories + ' subcategories · ' + hits.length.toLocaleString() + ' shown</span>' +
          '</div>' +
          '<div class="ueckd-hd-btns">' +
            '<button type="button" class="btn btn-sm" data-on-click="ueckdToggleStats()">' + (state.showStats ? 'Hide Stats' : 'Stats') + '</button>' +
            '<button type="button" class="btn btn-sm" data-on-click="ueckdExport(\'json\')">JSON</button>' +
            '<button type="button" class="btn btn-sm" data-on-click="ueckdExport(\'csv\')">CSV</button>' +
            '<button type="button" class="btn btn-sm" data-on-click="ueckdExport(\'sql\')">SQL</button>' +
            '<button type="button" class="btn btn-sm" data-on-click="ueckdExport(\'md\')">MD</button>' +
            '<button type="button" class="btn btn-sm" data-on-click="ueckdExport(\'html\')">Print HTML</button>' +
            '<button type="button" class="btn btn-sm" data-on-click="ueckdToggleExplorer()">Collapse ▴</button>' +
          '</div>' +
        '</div>' +
        (state.showStats ? buildStatsHtml() : '') +
        '<div class="ueckd-filters">' +
          '<input id="ueckdFilterQ" type="search" list="ueckdSuggest" value="' + esc(f.q) + '" placeholder="Filter by name, ID (CKT-001…), formula, alias, component…" data-on-change="ueckdSetFilter(\'q\', this.value)" data-on-enter="ueckdSetFilter(\'q\', this.value)">' +
          '<datalist id="ueckdSuggest">' + datalistOpts + '</datalist>' +
          '<select aria-label="Category" data-on-change="ueckdSetFilter(\'catId\', this.value)">' +
            '<option value="">All 50 Categories</option>' +
            cats.map(function (c) {
              return '<option value="' + esc(c.id) + '"' + (f.catId === c.id ? ' selected' : '') + '>' + esc(c.id + ' · ' + c.shortName) + '</option>';
            }).join('') +
          '</select>' +
          '<select aria-label="Subcategory" data-on-change="ueckdSetFilter(\'subcatId\', this.value)">' +
            '<option value="">All Subcategories</option>' +
            subs.map(function (s) {
              return '<option value="' + esc(s.id) + '"' + (f.subcatId === s.id ? ' selected' : '') + '>' + esc(s.name) + '</option>';
            }).join('') +
          '</select>' +
          '<select aria-label="Difficulty" data-on-change="ueckdSetFilter(\'diff\', this.value)">' +
            '<option value="">Any Level</option>' +
            [1, 2, 3, 4, 5].map(function (lvl) {
              return '<option value="' + lvl + '"' + (String(f.diff) === String(lvl) ? ' selected' : '') + '>' + esc(DIFF_LABELS[lvl]) + '</option>';
            }).join('') +
          '</select>' +
          '<select aria-label="Diagram type" data-on-change="ueckdSetFilter(\'dk\', this.value)">' +
            '<option value="">Any Diagram</option>' +
            '<option value="schematic"' + (f.dk === 'schematic' ? ' selected' : '') + '>Vector Schematic</option>' +
            '<option value="conceptual_block"' + (f.dk === 'conceptual_block' ? ' selected' : '') + '>Conceptual Block</option>' +
            '<option value="unavailable"' + (f.dk === 'unavailable' ? ' selected' : '') + '>Unavailable</option>' +
          '</select>' +
          '<select aria-label="Verification status" data-on-change="ueckdSetFilter(\'vs\', this.value)">' +
            '<option value="">Any Status</option>' +
            '<option value="Partially Verified"' + (f.vs === 'Partially Verified' ? ' selected' : '') + '>Partially Verified</option>' +
            '<option value="Requires Review"' + (f.vs === 'Requires Review' ? ' selected' : '') + '>Requires Review</option>' +
            '<option value="Verified"' + (f.vs === 'Verified' ? ' selected' : '') + '>Verified</option>' +
          '</select>' +
          '<select aria-label="Safety risk" data-on-change="ueckdSetFilter(\'risk\', this.value)">' +
            '<option value="">Any Safety</option>' +
            Object.keys(riskCatalog).map(function (rk) {
              return '<option value="' + esc(rk) + '"' + (f.risk === rk ? ' selected' : '') + '>' + esc(riskCatalog[rk].tag) + '</option>';
            }).join('') +
          '</select>' +
          '<select aria-label="View" data-on-change="ueckdSetFilter(\'view\', this.value)">' +
            '<option value="all"' + (f.view === 'all' ? ' selected' : '') + '>All Circuits</option>' +
            '<option value="bookmarked"' + (f.view === 'bookmarked' ? ' selected' : '') + '>Bookmarked (' + st.bookmarked + ')</option>' +
            '<option value="recent"' + (f.view === 'recent' ? ' selected' : '') + '>Recently Viewed</option>' +
          '</select>' +
          '<select aria-label="Sort" data-on-change="ueckdSetFilter(\'sort\', this.value)">' +
            '<option value="relevance"' + (f.sort === 'relevance' ? ' selected' : '') + '>Sort: Relevance</option>' +
            '<option value="title"' + (f.sort === 'title' ? ' selected' : '') + '>Sort: Title A–Z</option>' +
            '<option value="id"' + (f.sort === 'id' ? ' selected' : '') + '>Sort: ID</option>' +
            '<option value="difficulty_asc"' + (f.sort === 'difficulty_asc' ? ' selected' : '') + '>Sort: Beginner → Spec.</option>' +
            '<option value="difficulty_desc"' + (f.sort === 'difficulty_desc' ? ' selected' : '') + '>Sort: Spec. → Beginner</option>' +
          '</select>' +
          '<button type="button" class="btn btn-sm" data-on-click="ueckdResetFilters()">Reset</button>' +
        '</div>' +
        (detailItem ? buildDetailDrawerHtml(detailItem) : '') +
        rowsHtml +
        '<div class="ueckd-pager">' +
          '<button type="button" class="btn btn-sm" data-on-click="ueckdSetPage(' + Math.max(1, state.page - 1) + ')"' + (state.page <= 1 ? ' disabled' : '') + '>← Prev</button>' +
          '<span>Page ' + state.page + ' of ' + totalPages + ' (' + hits.length.toLocaleString() + ' matching)</span>' +
          '<button type="button" class="btn btn-sm" data-on-click="ueckdSetPage(' + Math.min(totalPages, state.page + 1) + ')"' + (state.page >= totalPages ? ' disabled' : '') + '>Next →</button>' +
        '</div>' +
      '</div>';
  }

  function mountExplorer(hostId) {
    var host = document.getElementById(hostId || 'tsIntelHost');
    if (!host) return;
    var wrap = document.getElementById('ueckdExplorerMount');
    if (!wrap) {
      wrap = document.createElement('div');
      wrap.id = 'ueckdExplorerMount';
      host.appendChild(wrap);
    }
    ensureLoaded();
    renderExplorerInside();
  }

  /* ---------------- Exposed CSP-Safe Actions ---------------- */
  W.ueckdToggleExplorer = function () {
    state.openExplorer = !state.openExplorer;
    if (state.openExplorer) ensureLoaded();
    renderExplorerInside();
  };
  W.ueckdToggleStats = function () {
    state.showStats = !state.showStats;
    renderExplorerInside();
  };
  W.ueckdSetFilter = function (k, v) {
    state.filters[k] = String(v == null ? '' : v);
    if (k === 'catId') state.filters.subcatId = '';
    state.page = 1;
    renderExplorerInside();
  };
  W.ueckdResetFilters = function () {
    state.filters = { q: '', catId: '', subcatId: '', diff: '', dk: '', vs: '', risk: '', sim: '', view: 'all', sort: 'relevance' };
    state.page = 1;
    renderExplorerInside();
  };
  W.ueckdSetPage = function (p) {
    state.page = Math.max(1, Number(p) || 1);
    renderExplorerInside();
  };
  W.ueckdSelectCircuit = function (id) {
    var it = getItemById(id);
    if (!it) return;
    state.activeDetailId = id;
    pushRecent(id);
    renderExplorerInside();
  };
  W.ueckdCloseDetail = function () {
    state.activeDetailId = '';
    renderExplorerInside();
  };
  W.ueckdToggleBookmark = function (id) {
    var added = toggleBookmark(id);
    renderExplorerInside();
    if (typeof W.showToast === 'function') W.showToast(added ? 'Saved to bookmarks.' : 'Removed bookmark.');
  };
  W.ueckdEditExplanation = openEditModal;
  W.ueckdExport = exportFiltered;

  W.UECKD = {
    isLoaded: function () { return state.loaded; },
    ensureLoaded: ensureLoaded,
    search: search,
    getBestMatch: getBestMatch,
    getItemById: getItemById,
    resolveExplanation: resolveExplanation,
    renderSvgForItem: renderSvgForItem,
    renderTopicResultCard: renderTopicResultCard,
    mountExplorer: mountExplorer,
    computeStats: computeLiveStats,
    exportFiltered: exportFiltered,
    exportCustomOverrides: exportCustomOverrides
  };

  // Auto-mount on initial load because 05-topic-studio.js runs before 09-ueckd-explorer.js
  function autoMount() {
    if (document.getElementById('tsIntelHost')) {
      mountExplorer('tsIntelHost');
    }
  }
  if (document.readyState === 'loading' && typeof document.addEventListener === 'function') {
    document.addEventListener('DOMContentLoaded', autoMount);
  } else {
    autoMount();
  }
})();
