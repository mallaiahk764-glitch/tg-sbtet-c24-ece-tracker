/* ==========================================================================
   Topic Studio — Separate Local Insights & Auto-Feedback Queue (/insights.html)
   • Reads localStorage written by Topic Studio (never exposed on the main page).
   • 100% CSP-safe: zero inline scripts, zero inline event handlers, zero eval.
   ========================================================================== */
(function () {
  'use strict';

  var INTEL_KEY = 'topic_studio_intel_v1';
  var FEEDBACK_KEY = 'topic_studio_feedback_v1';
  var PRO_PREFS_KEY = 'topic_studio_pro_v1';
  var FORBIDDEN = { __proto__: 1, prototype: 1, constructor: 1 };

  var AREA_MAP = {
    EC: 'Electronics',
    EE: 'Electrical',
    ME: 'Mechanical',
    CE: 'Civil',
    CS: 'Computer Science',
    AI: 'AI & ML'
  };

  var TYPE_LABELS = {
    missing_topic: 'Missing Topic',
    needs_3d: 'Needs 3D Sim',
    needs_depth: 'Needs More Depth',
    needs_circuit: 'Needs Circuit',
    wrong_match: 'Fix Ranking',
    reformulated: 'Query Refined',
    user_flag: 'User Pulse'
  };

  function esc(v) {
    return String(v == null ? '' : v)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function safeKey(k) {
    return typeof k === 'string' && k.length > 0 && !FORBIDDEN[k];
  }

  function readJson(key, fallback) {
    try {
      var raw = window.localStorage.getItem(key);
      if (!raw) return fallback;
      var parsed = JSON.parse(raw);
      return parsed && typeof parsed === 'object' ? parsed : fallback;
    } catch (_) {
      return fallback;
    }
  }

  function writeJson(key, val) {
    try {
      window.localStorage.setItem(key, JSON.stringify(val));
      return true;
    } catch (_) {
      return false;
    }
  }

  function getIntel() {
    var base = readJson(INTEL_KEY, null) || {};
    return {
      searches: Array.isArray(base.searches) ? base.searches : [],
      events: Array.isArray(base.events) ? base.events : [],
      keywordScore: base.keywordScore && typeof base.keywordScore === 'object' ? base.keywordScore : {},
      branchScore: base.branchScore && typeof base.branchScore === 'object' ? base.branchScore : {},
      topicScore: base.topicScore && typeof base.topicScore === 'object' ? base.topicScore : {},
      dwell: base.dwell && typeof base.dwell === 'object' ? base.dwell : {}
    };
  }

  function getFeedback() {
    var base = readJson(FEEDBACK_KEY, null) || {};
    return {
      pulses: Array.isArray(base.pulses) ? base.pulses : [],
      zeroHits: Array.isArray(base.zeroHits) ? base.zeroHits : [],
      reformulations: Array.isArray(base.reformulations) ? base.reformulations : [],
      upgradeQueue: base.upgradeQueue && typeof base.upgradeQueue === 'object' ? base.upgradeQueue : {}
    };
  }

  function getProPrefs() {
    var base = readJson(PRO_PREFS_KEY, null) || {};
    return base;
  }

  function areaName(br) {
    var k = String(br || '').toUpperCase();
    return AREA_MAP[k] || (br || 'General');
  }

  function analyzePatterns() {
    var intel = getIntel();
    var fb = getFeedback();
    var searches = intel.searches;
    var events = intel.events;
    var now = Date.now();

    var uniqueSet = {};
    searches.forEach(function (s) {
      uniqueSet[String(s && s.q || '').toLowerCase()] = 1;
    });
    var uniqueTopics = Object.keys(uniqueSet).filter(Boolean).length;
    var repeatCount = Math.max(0, searches.length - uniqueTopics);

    var kwRows = Object.keys(intel.keywordScore)
      .filter(safeKey)
      .map(function (k) { return { k: k, n: Number(intel.keywordScore[k]) || 0 }; })
      .filter(function (x) { return x.n > 0; })
      .sort(function (a, b) { return b.n - a.n; })
      .slice(0, 6);
    var maxKw = kwRows.length ? kwRows[0].n : 1;

    var brRows = Object.keys(intel.branchScore)
      .filter(function (b) { return safeKey(b) && b !== 'General'; })
      .map(function (b) { return { b: b, n: Number(intel.branchScore[b]) || 0 }; })
      .filter(function (x) { return x.n > 0; })
      .sort(function (a, b) { return b.n - a.n; })
      .slice(0, 4);
    var brTotal = brRows.reduce(function (acc, x) { return acc + x.n; }, 0) || 1;

    var studyRhythm = 'No sessions yet';
    if (searches.length) {
      var buckets = { Morning: 0, Afternoon: 0, Evening: 0, Night: 0 };
      searches.forEach(function (s) {
        var h = typeof s.hour === 'number' ? s.hour : new Date(s.ts || now).getHours();
        if (h >= 5 && h < 12) buckets.Morning++;
        else if (h >= 12 && h < 17) buckets.Afternoon++;
        else if (h >= 17 && h < 22) buckets.Evening++;
        else buckets.Night++;
      });
      var topBucket = Object.keys(buckets).sort(function (a, b) { return buckets[b] - buckets[a]; })[0];
      studyRhythm = {
        Morning: 'Morning learner (05:00–12:00)',
        Afternoon: 'Afternoon learner (12:00–17:00)',
        Evening: 'Evening learner (17:00–22:00)',
        Night: 'Night-owl learner (22:00–05:00)'
      }[topBucket];
    }

    var countEv = function (t) {
      return events.filter(function (e) { return e && e.type === t; }).length;
    };
    var c3d = countEv('open_3d');
    var cBook = countEv('open_book');
    var cQa = countEv('expand_qa');
    var cAi = countEv('ask_ai');
    var cCirc = searches.filter(function (s) { return s && s.hasSvg; }).length;

    var style = 'Exploring';
    if (searches.length >= 1) {
      if (c3d > 0 && c3d >= cQa) style = '3D Visual Learner';
      else if (cQa > 0 && cQa >= cBook) style = 'Exam Q&A Focused';
      else if (cAi > 0) style = 'Deep-Dive Curious';
      else if (cBook > 0) style = 'Structured Textbook Reader';
      else if (cCirc >= Math.ceil(searches.length * 0.5)) style = 'Circuit & Diagram Learner';
      else style = 'Active Concept Explorer';
    }

    var helpful = fb.pulses.filter(function (p) { return p && p.rating === 'up'; }).length;
    var needsMore = fb.pulses.filter(function (p) { return p && p.rating === 'down'; }).length;
    var upgrades = Object.keys(fb.upgradeQueue)
      .filter(safeKey)
      .map(function (k) { return fb.upgradeQueue[k]; })
      .filter(function (u) { return u && typeof u === 'object'; })
      .sort(function (a, b) { return (Number(b.count) || 0) - (Number(a.count) || 0); })
      .slice(0, 12);

    return {
      totalSearches: searches.length,
      uniqueTopics: uniqueTopics,
      repeatCount: repeatCount,
      keywords: kwRows.map(function (x) {
        return { k: x.k, n: x.n, pct: Math.max(8, Math.round((x.n / maxKw) * 100)) };
      }),
      branches: brRows.map(function (x) {
        return { b: x.b, n: x.n, pct: Math.round((x.n / brTotal) * 100) };
      }),
      studyRhythm: studyRhythm,
      style: style,
      helpful: helpful,
      needsMore: needsMore,
      zeroHit: fb.zeroHits.length,
      reformulations: fb.reformulations.length,
      upgrades: upgrades
    };
  }

  var toastTimer = null;
  function showToast(msg) {
    var el = document.getElementById('tsInsightsToast');
    if (!el) return;
    el.textContent = msg;
    el.hidden = false;
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.hidden = true; }, 2600);
  }

  function exportJson() {
    var payload = {
      exportedAt: new Date().toISOString(),
      intel: getIntel(),
      feedback: getFeedback(),
      summary: analyzePatterns()
    };
    var json = JSON.stringify(payload, null, 2);
    try {
      var blob = new Blob([json], { type: 'application/json' });
      var url = URL.createObjectURL(blob);
      var a = document.createElement('a');
      a.href = url;
      a.download = 'topic-studio-feedback-' + new Date().toISOString().slice(0, 10) + '.json';
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(function () { URL.revokeObjectURL(url); }, 3000);
      showToast('Update log JSON exported');
    } catch (_) {
      showToast('Unable to trigger download in this browser');
    }
  }

  function resetAll() {
    try {
      window.localStorage.removeItem(INTEL_KEY);
      window.localStorage.removeItem(FEEDBACK_KEY);
    } catch (_) {}
    render();
    showToast('Local search patterns & feedback cleared');
  }

  function setTelemetryOptIn(checked) {
    var prefs = getProPrefs();
    prefs.optInTelemetry = !!checked;
    writeJson(PRO_PREFS_KEY, prefs);
    showToast(checked ? 'Anonymous gap counts enabled' : 'Telemetry turned off');
  }

  function render() {
    var host = document.getElementById('tsInsightsHost');
    if (!host) return;
    var pat = analyzePatterns();
    var prefs = getProPrefs();

    var kwHtml = pat.keywords.length
      ? pat.keywords.map(function (x) {
          return '<div class="ts-bar-row">' +
            '<span class="ts-bar-lbl">' + esc(x.k) + '</span>' +
            '<span class="ts-bar-track"><span class="ts-bar-fill" data-pct="' + x.pct + '"></span></span>' +
            '<span class="ts-bar-val">' + x.n + '×</span>' +
          '</div>';
        }).join('')
      : '<p class="ts-muted">Search a few topics in Topic Studio to see your top keywords and focus trends.</p>';

    var brHtml = pat.branches.length
      ? '<div class="ts-br-chips">' + pat.branches.map(function (x) {
          return '<span class="ts-br-chip"><strong>' + esc(areaName(x.b)) + '</strong> ' + x.pct + '%</span>';
        }).join('') + '</div>'
      : '';

    var upgradesHtml = pat.upgrades.length
      ? '<ul class="ts-upg-list">' + pat.upgrades.map(function (u) {
          var label = TYPE_LABELS[u.type] || 'Update Idea';
          return '<li><span class="ts-upg-tag">' + esc(label) + '</span> ' +
            '<strong>' + esc(u.label) + '</strong>' +
            '<span class="ts-upg-meta">(' + (Number(u.count) || 0) + '× · ' + esc(u.reason || 'queued') + ')</span></li>';
        }).join('') + '</ul>'
      : '<p class="ts-muted">No gaps detected yet. As you search, reformulate queries, or leave optional 1-tap feedback, future update priorities appear here automatically — with zero popups.</p>';

    host.innerHTML =
      '<div class="ts-intel-grid2">' +
        '<section class="ts-intel-card">' +
          '<div class="ts-intel-hd"><h2>📊 Your Search Patterns</h2><span class="ts-badge">' + esc(pat.style) + '</span></div>' +
          '<div class="ts-stat-strip">' +
            '<div><b>' + pat.totalSearches + '</b><span>Searches</span></div>' +
            '<div><b>' + pat.uniqueTopics + '</b><span>Unique</span></div>' +
            '<div><b>' + pat.repeatCount + '</b><span>Revisits</span></div>' +
            '<div><b>' + (pat.helpful + pat.needsMore) + '</b><span>Pulses</span></div>' +
          '</div>' +
          '<div class="ts-subhd">Top Searched Keywords</div>' +
          kwHtml +
          (brHtml ? '<div class="ts-subhd">Subject Areas</div>' + brHtml : '') +
          '<div class="ts-rhythm">🕒 ' + esc(pat.studyRhythm) + '</div>' +
        '</section>' +

        '<section class="ts-intel-card">' +
          '<div class="ts-intel-hd"><h2>🔄 Auto-Feedback &amp; Future Update Queue</h2><span class="ts-tag-muted">Private · Local</span></div>' +
          '<div class="ts-fb-summary">' +
            '<span>👍 <strong>' + pat.helpful + '</strong> helpful</span>' +
            '<span>👎 <strong>' + pat.needsMore + '</strong> flagged</span>' +
            '<span>🕳️ <strong>' + pat.zeroHit + '</strong> 0-hit gaps</span>' +
            '<span>↻ <strong>' + pat.reformulations + '</strong> refined</span>' +
          '</div>' +
          upgradesHtml +
          '<div class="ts-intel-foot">' +
            '<button type="button" id="btnExportFeedback" class="btn btn-sm">↓ Export Update Log (JSON)</button>' +
            '<button type="button" id="btnResetIntel" class="btn btn-sm">↺ Reset Local Data</button>' +
          '</div>' +
          '<label class="ts-optin-row">' +
            '<input type="checkbox" id="tsTelemetryOptIn"' + (prefs.optInTelemetry ? ' checked' : '') + '>' +
            '<span>Opt in to share anonymous missing-topic counts to improve future updates (off by default — zero cookies or personal data).</span>' +
          '</label>' +
          '<p class="ts-priv-note">Quietly learns from your searches &amp; optional 1-tap pulses — never interrupts with popups and never sends data off your device.</p>' +
        '</section>' +
      '</div>';

    // Set bar widths via CSSOM (no inline style attribute in HTML markup)
    host.querySelectorAll('.ts-bar-fill[data-pct]').forEach(function (bar) {
      var p = Math.max(0, Math.min(100, Number(bar.getAttribute('data-pct')) || 0));
      bar.style.width = p + '%';
    });

    var btnExp = document.getElementById('btnExportFeedback');
    if (btnExp) btnExp.addEventListener('click', exportJson);
    var btnRes = document.getElementById('btnResetIntel');
    if (btnRes) btnRes.addEventListener('click', resetAll);
    var chk = document.getElementById('tsTelemetryOptIn');
    if (chk) chk.addEventListener('change', function () { setTelemetryOptIn(chk.checked); });
  }

  function applyTheme(t) {
    var theme = t === 'dark' ? 'dark' : 'light';
    document.documentElement.setAttribute('data-theme', theme);
    var btn = document.getElementById('btnInsightsTheme');
    if (btn) btn.textContent = theme === 'dark' ? '☀️ Light' : '🌙 Theme';
    try { window.localStorage.setItem('ts_insights_theme', theme); } catch (_) {}
  }

  var initialTheme = 'light';
  try {
    initialTheme = window.localStorage.getItem('ts_insights_theme') ||
      ((window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) ? 'dark' : 'light');
  } catch (_) {}
  applyTheme(initialTheme);

  var themeBtn = document.getElementById('btnInsightsTheme');
  if (themeBtn) {
    themeBtn.addEventListener('click', function () {
      var cur = document.documentElement.getAttribute('data-theme');
      applyTheme(cur === 'dark' ? 'light' : 'dark');
    });
  }

  window.addEventListener('storage', function (ev) {
    if (ev.key === INTEL_KEY || ev.key === FEEDBACK_KEY || ev.key === PRO_PREFS_KEY) render();
  });

  render();
})();
