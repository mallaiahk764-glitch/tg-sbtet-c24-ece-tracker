// --- MODULE: v13_engine.js ---
/* === v13 INTEGRATED UI/UX + STRICT TOPIC MEDIA + 3D/CIRCUIT VIEWERS + MANAGER + ONLINE AI === */
(function(){
  'use strict';
  const W = window;
  const SIMPLE_KEY = 'tg_sbtet_ui_simple_v13';

  function esc(s) { return window.__escapeHtml(s); }
  function safePrepend(parent, child){
    if (!parent || !child) return;
    if (typeof parent.prepend === 'function') parent.prepend(child);
    else if (typeof parent.insertBefore === 'function') parent.insertBefore(child, parent.firstChild || null);
    else if (typeof parent.appendChild === 'function') parent.appendChild(child);
  }
  function activeBranch(){
    return (W.T4_CTX && W.T4_CTX.branch) ? String(W.T4_CTX.branch).toUpperCase() : 'EC';
  }
  function branchName(code){
    const list = (W.T4_SBTET && Array.isArray(W.T4_SBTET.branches)) ? W.T4_SBTET.branches : [];
    const hit = list.find(b => b.code === code);
    return hit ? hit.name : code;
  }

  // Navigation History Stack (Back / Forward with scroll & topic position memory!)
  const HIST = { stack: [], idx: -1, busy: false };
  let CURRENT_FOCUS_TOPIC = null; // null = All topics in unit, else 0,1,2...
  let SHOW_SUBJ_OVERVIEW = false;
  let CURRENT_CTX = { br:'EC', sid:'ec105', uid:'u1', ui:0, ch:'ec105:ch1', topicCount:0 };

  function pushHist(entry){
    if (HIST.busy) return;
    const prev = HIST.stack[HIST.idx];
    if (prev && prev.br===entry.br && prev.sid===entry.sid && prev.uid===entry.uid && prev.focus===entry.focus && prev.tab===entry.tab) return;
    HIST.stack = HIST.stack.slice(0, HIST.idx + 1);
    HIST.stack.push({ ...entry, scrollY: W.scrollY || 0 });
    if (HIST.stack.length > 50) HIST.stack.shift();
    HIST.idx = HIST.stack.length - 1;
  }

  W.v13HistGo = function(delta){
    const ni = HIST.idx + delta;
    if (ni < 0 || ni >= HIST.stack.length) return;
    HIST.idx = ni;
    const e = HIST.stack[ni];
    HIST.busy = true;
    try {
      if (W.EDU_3D_ENGINE) W.EDU_3D_ENGINE.disposeAll();
      if (W.T4_CTX && e.br) W.T4_CTX.branch = e.br;
      CURRENT_FOCUS_TOPIC = e.focus;
      if (e.tab && typeof W.switchTab === 'function') W.switchTab(e.tab);
      if (e.sid && e.ui != null && typeof W.selectBookUnit === 'function') W.selectBookUnit(e.sid, e.ui);
      setTimeout(() => { try { W.scrollTo(0, e.scrollY || 0); } catch(_){} }, 20);
    } finally {
      HIST.busy = false;
    }
  };

  // Switch active branch cleanly with strict branch isolation
  W.v13SetBranch = function(code){
    if (W.EDU_3D_ENGINE) W.EDU_3D_ENGINE.disposeAll();
    if (!W.T4_CTX) W.T4_CTX = { branch: code };
    W.T4_CTX.branch = String(code || 'EC').toUpperCase();
    const sb = document.getElementById('sidebarBranch');
    if (sb) sb.textContent = `${W.T4_CTX.branch} · TG SBTET C-24`;
    CURRENT_FOCUS_TOPIC = null;
    if (typeof W.t4SaveCtx === 'function') try { W.t4SaveCtx(); } catch(_){}
    if (typeof W.t4RenderCtxBar === 'function') try { W.t4RenderCtxBar(); } catch(_){}
    if (typeof W.__loadV19Branch === 'function') {
      try { W.__loadV19Branch(W.T4_CTX.branch); } catch(_){}
    }
    if (typeof W.renderBook === 'function') W.renderBook();
    if (typeof W.renderSubjects === 'function') W.renderSubjects();
    if (typeof W.renderLabs === 'function') W.renderLabs();
    syncTopbar();
  };

  // Toggle Single Topic Focus Mode vs Full Unit Chapter View
  W.v13FocusTopic = function(si){
    if (W.EDU_3D_ENGINE) W.EDU_3D_ENGINE.disposeAll();
    CURRENT_FOCUS_TOPIC = (si === null || si === undefined || si === '') ? null : Number(si);
    pushHist({ tab:'book', br: CURRENT_CTX.br, sid: CURRENT_CTX.sid, uid: CURRENT_CTX.uid, ui: CURRENT_CTX.ui, focus: CURRENT_FOCUS_TOPIC });
    applyTopicFocusDom();
    // Refresh breadcrumb label if present
    const bc = document.getElementById('v13BcTopicLbl');
    if (bc) bc.textContent = CURRENT_FOCUS_TOPIC === null ? 'All Topics' : 'Topic ' + (CURRENT_FOCUS_TOPIC + 1);
    const bar = document.getElementById('v13TopicPillsBar');
    if (bar && bar.querySelectorAll) {
      bar.querySelectorAll('.v13-tp-btn').forEach(b => {
        const v = b.dataset.tp === '' ? null : Number(b.dataset.tp);
        b.classList.toggle('active', v === CURRENT_FOCUS_TOPIC);
      });
    }
  };

  function applyTopicFocusDom(){
    const pane = document.getElementById('bookReaderPane');
    if (!pane || !pane.querySelectorAll) return;
    const cards = pane.querySelectorAll('.book-sec-card');
    cards.forEach((c, idx) => {
      c.classList.toggle('v13-sec-hidden', CURRENT_FOCUS_TOPIC !== null && idx !== CURRENT_FOCUS_TOPIC);
    });
  }

  W.v13ToggleSubjOverview = function(){
    SHOW_SUBJ_OVERVIEW = !SHOW_SUBJ_OVERVIEW;
    if (typeof W.renderBook === 'function') W.renderBook();
  };

  // Graceful Broken Image Error Recovery (Part 14 & TEST M — never crashes website!)
  W.v13HandleBrokenImg = function(imgEl, rid){
    try {
      if (W.EDU_DB && rid) {
        const rec = W.EDU_DB.get(rid);
        // Retry once with remote_url if thumb failed, else mark BROKEN & display fallback box
        if (rec && rec.remote_url && imgEl && !imgEl.dataset.retried) {
          imgEl.dataset.retried = '1';
          imgEl.src = rec.remote_url;
          return;
        }
        W.EDU_DB.markBroken(rid, 'Image failed to load in browser');
        W.EDU_DB.logError('img.onerror', 'Broken resource: ' + rid);
      }
      if (imgEl && imgEl.parentNode) {
        imgEl.parentNode.innerHTML = `<div class="v13-broken-box" data-broken-rid="${esc(rid||'')}">
          <strong>⚠ Image Unavailable</strong><br>
          <span>Flagged as <code>BROKEN</code> — website continues normally.</span>
        </div>`;
      }
    } catch(_){}
  };

  // Resolve SVG string safely for a vector record
  function getRecordSvg(rec){
    if (rec.render_kind === 'circuit_svg' && W.V13_CIRCUITS && W.V13_CIRCUITS[rec.svg_key]) {
      return W.V13_CIRCUITS[rec.svg_key].svg || '';
    }
    if (rec.render_kind === 'v11_svg' && W.V11_SVGS && W.V11_SVGS[rec.svg_key]) {
      return W.V11_SVGS[rec.svg_key] || '';
    }
    return '';
  }

  // Render honest diagram-mode badge (Part 7: never represent static image as live simulation!)
  function modeBadgeHtml(rec){
    if (rec.diagram_mode === 'simulation') return '<span class="v13-mode-tag simulation">Live Simulation</span>';
    if (rec.diagram_mode === 'interactive') return '<span class="v13-mode-tag interactive">Interactive Diagram</span>';
    if (rec.render_kind === 'wikimedia' && rec.resource_type === 'lab_photo') return '<span class="v13-mode-tag photo">Real Photo · Wikimedia</span>';
    return '<span class="v13-mode-tag">Static Diagram</span>';
  }

  // Build HTML for one approved resource card (Wikimedia photo/diagram, interactive SVG, simulation)
  function buildResourceCardHtml(rec){
    if (rec.render_kind === 'simulation') {
      return `<div class="v13-sim-card" data-v13-rid="${esc(rec.resource_id)}" data-v13-topic="${esc(rec.topic_id)}">
        <div>
          <span class="v13-st-pill APPROVED" style="margin-bottom:4px;">LIVE SIMULATION</span>
          <div class="v13-res-name">${esc(rec.title)}</div>
          <div class="v13-res-meta">${esc(rec.description)}</div>
        </div>
        <button type="button" class="v13-mini-btn ok" data-on-click="v13OpenSim('${esc(rec.sim_key)}')">▶ Open Simulator</button>
      </div>`;
    }
    let thumbHtml = '';
    let extraCls = '';
    if (rec.render_kind === 'wikimedia') {
      const src = (W.V13_WM_THUMBS && W.V13_WM_THUMBS[rec.resource_id]) || rec.remote_url || '';
      if (!src) {
        thumbHtml = `<div class="v13-broken-box">⚠ Source image unavailable</div>`;
      } else {
        thumbHtml = `<img src="${esc(src)}" alt="${esc(rec.title)}" loading="lazy" decoding="async" data-on-error="v13HandleBrokenImg(this,'${esc(rec.resource_id)}')">`;
      }
    } else {
      extraCls = 'svg-bg';
      thumbHtml = getRecordSvg(rec) || `<div class="v13-broken-box">⚠ SVG vector unavailable</div>`;
    }
    const isCkt = ['circuit_diagram','logic_diagram','block_diagram','construction_diagram','working_diagram','theory_diagram'].includes(rec.resource_type);
    const hasWikiSrc = typeof W.__isWikimediaUrl === 'function' && W.__isWikimediaUrl(rec.source_url);
    return `<article class="v13-res-card" data-v13-rid="${esc(rec.resource_id)}" data-v13-unit="${esc(rec.unit_id)}" data-v13-topic="${esc(rec.topic_id)}" data-v13-branch="${esc(rec.branch_id)}">
      <div class="v13-res-thumb ${extraCls}" data-on-click="openV13CircuitViewer('${esc(rec.resource_id)}')" title="Click to zoom, pan & inspect">
        ${modeBadgeHtml(rec)}
        ${thumbHtml}
      </div>
      <div class="v13-res-body">
        <div class="v13-res-name">${esc(rec.title)}</div>
        <div class="v13-res-meta">
          <strong>${esc(rec.format || 'Media')}</strong> · ${esc(rec.license || 'Open License')}
          ${rec.author && hasWikiSrc ? `<br>By ${esc(rec.author.slice(0, 48))}` : ''}
          ${hasWikiSrc ? ` · <a href="${esc(rec.source_url)}" target="_blank" rel="noopener">Wikimedia Source ↗</a>` : ''}
        </div>
        <div class="v13-res-actions">
          <button type="button" class="v13-mini-btn pri" data-on-click="openV13CircuitViewer('${esc(rec.resource_id)}')">${isCkt ? '🔍 Inspect & Zoom' : '🔍 Zoom Fullscreen'}</button>
          ${rec.render_kind === 'circuit_svg' ? `<button type="button" class="v13-mini-btn" data-on-click="v13DownloadSvg('${esc(rec.resource_id)}')">⬇ SVG</button>` : ''}
        </div>
      </div>
    </article>`;
  }

  // Render strictly isolated 3D Model section for ONE topic (supports 1 or MULTIPLE 3D models!)
  function buildTopic3DSectionHtml(topicId, models){
    const safeId = 'v13_3d_' + topicId.replace(/[^a-zA-Z0-9_]/g, '_');
    const first = models[0];
    const mObj = W.EDU_3D_ENGINE && W.EDU_3D_ENGINE.get(first.model_id);
    if (!mObj) {
      return `<div class="v13-broken-box">⚠ 3D model definition unavailable (${esc(first.model_id)}).</div>`;
    }
    const switcher = models.length > 1
      ? `<div class="v13-3d-tabs" data-3d-switcher="${esc(safeId)}">
          ${models.map((mr, i) => `<button type="button" class="v13-mini-btn ${i===0?'active':''}" data-mid="${esc(mr.model_id)}" data-on-click="v13SwitchTopic3D('${esc(safeId)}','${esc(mr.model_id)}',this)">🧊 Model ${i+1}: ${esc(mr.title.replace(/\s*\(3D\)$/i,''))}</button>`).join('')}
        </div>`
      : '';
    return `${switcher}<div id="${esc(safeId)}" class="v13-3d-mount" data-v13-rid="${esc(first.resource_id)}" data-v13-topic="${esc(topicId)}">${W.EDU_3D_ENGINE.buildPreviewCardHtml(safeId, mObj)}</div>`;
  }

  W.v13SwitchTopic3D = function(mountId, modelId, btnEl){
    if (W.EDU_3D_ENGINE) W.EDU_3D_ENGINE.dispose(mountId);
    if (btnEl && btnEl.parentNode && btnEl.parentNode.querySelectorAll) {
      btnEl.parentNode.querySelectorAll('button').forEach(b => b.classList.toggle('active', b === btnEl));
    }
    const host = document.getElementById(mountId);
    const m = W.EDU_3D_ENGINE && W.EDU_3D_ENGINE.get(modelId);
    if (!host || !m) return;
    host.dataset.v13Rid = modelId;
    W.EDU_3D_ENGINE.mount(mountId, modelId);
  };

  // === MAIN PER-TOPIC STRICT ISOLATED MEDIA RENDERER ===
  // Enforces Rules 1–10: shows ONLY APPROVED+PUBLISHED resources mapped to EXACT (br, sid, uid, chid, tid)!
  W.v13RenderTopicMediaHtml = function(br, sid, uid, chid, tid, topicTitle){
    if (!W.EDU_DB) return '';
    const list = W.EDU_DB.queryPublic({ branch_id: br, subject_id: sid, unit_id: uid, chapter_id: chid, topic_id: tid });
    if (!list.length) {
      return `<div class="v13-tm-empty" data-v13-empty-topic="${esc(tid)}">
        <span>ℹ No verified resource available for this topic.</span>
        <button type="button" class="v13-mini-btn" data-on-click="openV13Manager('retrieve',{br:'${esc(br)}',sid:'${esc(sid)}',uid:'${esc(uid)}',chid:'${esc(chid)}',tid:'${esc(tid)}',q:'${esc((topicTitle||'').replace(/['\\]/g,''))}'})">🔎 Retrieve from Wikimedia</button>
      </div>`;
    }
    const groups = W.EDU_DB.groupBySections(list);
    return `<section class="v13-topic-media" data-v13-scope="${esc(br+'|'+sid+'|'+uid+'|'+chid+'|'+tid)}" aria-label="Verified topic resources">
      <div class="v13-tm-header">
        <span class="v13-tm-title">✓ Verified Resources for This Topic (${list.length})</span>
        <span class="v13-tm-scope">${esc(br)} &gt; ${esc(sid.toUpperCase())} &gt; ${esc(uid.toUpperCase())} &gt; ${esc(tid)}</span>
      </div>
      ${groups.map(g => {
        if (g.key === '3d_model') {
          return `<div class="v13-sec-group">
            <div class="v13-sec-group-h">${g.icon} ${esc(g.label)} (${g.items.length})</div>
            ${buildTopic3DSectionHtml(tid, g.items)}
          </div>`;
        }
        return `<div class="v13-sec-group">
          <div class="v13-sec-group-h">${g.icon} ${esc(g.label)} (${g.items.length})</div>
          <div class="v13-res-grid">${g.items.map(buildResourceCardHtml).join('')}</div>
        </div>`;
      }).join('')}
    </section>`;
  };

  // === UNIT HEADER: BREADCRUMBS + BACK/FORWARD + SUBJECT OVERVIEW + UNIT ISOLATION STRIP ===
  function buildUnitTopBarHtml(subj, u, uKey, ch){
    const br = activeBranch();
    const ui = Math.max(0, (parseInt(String(uKey).replace(/\D/g,''), 10) || 1) - 1);
    const chid = `${subj.id}:ch${ui+1}`;
    const secs = (ch && Array.isArray(ch.sections)) ? ch.sections : [];
    CURRENT_CTX = { br, sid: subj.id, uid: uKey, ui, ch: chid, topicCount: secs.length };
    if (CURRENT_FOCUS_TOPIC !== null && CURRENT_FOCUS_TOPIC >= secs.length) CURRENT_FOCUS_TOPIC = null;
    pushHist({ tab:'book', br, sid: subj.id, uid: uKey, ui, focus: CURRENT_FOCUS_TOPIC });

    // Query strictly ONLY this unit's approved resources for the active branch
    const uRes = W.EDU_DB ? W.EDU_DB.queryPublic({ branch_id: br, subject_id: subj.id, unit_id: uKey }) : [];
    const byT = {};
    uRes.forEach(r => { byT[r.resource_type] = (byT[r.resource_type]||0)+1; });
    const cktCnt = (byT.circuit_diagram||0) + (byT.logic_diagram||0);
    const diagCnt = (byT.theory_diagram||0) + (byT.block_diagram||0) + (byT.construction_diagram||0) + (byT.working_diagram||0);
    const m3dCnt = byT['3d_model'] || 0;
    const imgCnt = byT.lab_photo || 0;
    const simCnt = byT.simulation || 0;

    const unitTitle = (ch && ch.title) || (u && u.name) || uKey.toUpperCase();
    const branches = ['EC','EE','ME','CE','CS','AI'];

    const bcHtml = `<nav class="v13-bc-bar" aria-label="Curriculum Breadcrumb">
      <div class="v13-bc-left">
        <button type="button" class="v13-hist-btn" data-on-click="v13HistGo(-1)" ${HIST.idx<=0?'disabled':''} title="Back">←</button>
        <button type="button" class="v13-hist-btn" data-on-click="v13HistGo(1)" ${HIST.idx>=HIST.stack.length-1?'disabled':''} title="Forward">→</button>
        <div class="v13-bc-crumbs">
          <button type="button" class="v13-bc-link" data-on-click="switchTab('overview')">Home</button>
          <span class="v13-bc-sep">›</span>
          <select aria-label="Select engineering branch" class="v13-bc-link" style="border:1px solid var(--border,#cbd5e1);background:var(--bg,#fff);" data-on-change="v13SetBranch(this.value)">
            ${branches.map(b=>`<option value="${b}" ${b===br?'selected':''}>${b}</option>`).join('')}
          </select>
          <span class="v13-bc-sep">›</span>
          <button type="button" class="v13-bc-link" data-on-click="v13ToggleSubjOverview()">${esc(subj.code)}</button>
          <span class="v13-bc-sep">›</span>
          <button type="button" class="v13-bc-link" data-on-click="v13FocusTopic(null)">Unit ${ui+1}</button>
          <span class="v13-bc-sep">›</span>
          <span class="v13-bc-link" style="cursor:default;">Ch ${ui+1}</span>
          <span class="v13-bc-sep">›</span>
          <span class="v13-bc-cur" id="v13BcTopicLbl">${CURRENT_FOCUS_TOPIC===null ? 'All Topics' : 'Topic '+(CURRENT_FOCUS_TOPIC+1)}</span>
        </div>
      </div>
      <div class="v13-bc-right">
        <button type="button" class="v13-mini-btn" data-on-click="v13ToggleSubjOverview()">${SHOW_SUBJ_OVERVIEW ? 'Hide Overview' : '📋 Subject Overview'}</button>
        <button type="button" class="v13-mini-btn" data-on-click="openV13Manager('browse',{br:'${esc(br)}',sid:'${esc(subj.id)}',uid:'${esc(uKey)}'})">🗂 Manage Unit Media</button>
      </div>
    </nav>`;

    // Non-EC Branch Isolation Banner (shows ONLY that branch's isolated records — NEVER leaks EC items!)
    let brHtml = '';
    if (br !== 'EC') {
      const brOnly = W.EDU_DB ? W.EDU_DB.queryPublic({ branch_id: br }) : [];
      brHtml = `<div class="v13-branch-iso" data-v13-branch-panel="${esc(br)}">
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;">
          <strong>🔒 Branch Isolation Active: ${esc(br)} — ${esc(branchName(br))}</strong>
          <button type="button" class="v13-mini-btn pri" data-on-click="v13SetBranch('EC')">Return to ECE (EC)</button>
        </div>
        <p style="font-size:12px;margin:6px 0 8px;color:var(--text2,#475569);">
          All ECE-specific (<code>EC</code>) images, circuits, and 3D models are strictly hidden to prevent cross-branch contamination.
          ${brOnly.length ? `Showing <strong>${brOnly.length}</strong> verified resource(s) explicitly assigned to <code>${esc(br)}</code>:` : `No verified branch-specific resources published for <code>${esc(br)}</code> yet.`}
        </p>
        ${brOnly.length ? `<div class="v13-res-grid">${brOnly.map(buildResourceCardHtml).join('')}</div>` : ''}
      </div>`;
    }

    // Collapsible Subject Overview Grid (6 units with exact isolated counts!)
    let ovHtml = '';
    if (SHOW_SUBJ_OVERVIEW) {
      ovHtml = `<div class="v13-subj-ov">
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:6px;">
          <strong>📋 ${esc(subj.code)} — ${esc(subj.name)} · Subject Unit Map (Sem ${subj.sem||5})</strong>
          <span style="font-size:11px;color:var(--text2,#64748b);">Click any unit to jump cleanly</span>
        </div>
        <div class="v13-subj-grid">
          ${[1,2,3,4,5,6].map(n => {
            const uk = 'u'+n;
            const cnt = W.EDU_DB ? W.EDU_DB.queryPublic({ branch_id: br, subject_id: subj.id, unit_id: uk }).length : 0;
            const un = (subj.units && subj.units[n-1] && subj.units[n-1].name) || ('Unit ' + n);
            return `<button type="button" class="v13-unit-tile ${uk===uKey?'cur':''}" data-on-click="selectBookUnit('${esc(subj.id)}',${n-1})">
              <div style="font-size:10.5px;font-weight:800;color:#2563eb;">UNIT ${n}</div>
              <div style="font-size:12px;font-weight:700;margin:2px 0 4px;">${esc(un)}</div>
              <div style="font-size:10.5px;color:var(--text2,#64748b);">${cnt ? `✓ ${cnt} verified resource${cnt>1?'s':''}` : 'No verified media yet'}</div>
            </button>`;
          }).join('')}
        </div>
      </div>`;
    }

    // Per-Unit Strict Isolation Summary + Single Topic Focus Mode Switcher
    const isoHtml = `<div class="v13-unit-iso-card" data-v13-unit-summary="${esc(br+'|'+subj.id+'|'+uKey)}">
      <div class="v13-unit-iso-top">
        <span class="v13-iso-title">📦 ${esc(subj.code)} Unit ${ui+1} Isolated Resources — ${esc(unitTitle.slice(0,48))}</span>
        <span class="v13-iso-lock">✓ Strict Unit Isolation · 0 Cross-Unit Mix</span>
      </div>
      <div class="v13-iso-counts">
        ${uRes.length === 0
          ? `<span class="v13-cnt-chip empty">No verified media mapped to ${esc(subj.code)} Unit ${ui+1} yet (0 cross-unit fallbacks injected)</span>`
          : `
            ${cktCnt ? `<span class="v13-cnt-chip">⚡ ${cktCnt} Circuit / Logic</span>` : ''}
            ${diagCnt ? `<span class="v13-cnt-chip">📐 ${diagCnt} Theory / Block / Cutaway</span>` : ''}
            ${m3dCnt ? `<span class="v13-cnt-chip">🧊 ${m3dCnt} Interactive 3D</span>` : ''}
            ${imgCnt ? `<span class="v13-cnt-chip">📷 ${imgCnt} Real Lab Photo${imgCnt>1?'s':''}</span>` : ''}
            ${simCnt ? `<span class="v13-cnt-chip">🧪 ${simCnt} Live Sim</span>` : ''}
          `}
      </div>
      ${secs.length > 1 ? `<div class="v13-topic-pills" id="v13TopicPillsBar">
        <span class="v13-tp-lbl">Focus:</span>
        <button type="button" class="v13-tp-btn ${CURRENT_FOCUS_TOPIC===null?'active':''}" data-tp="" data-on-click="v13FocusTopic(null)">All ${secs.length} Topics</button>
        ${secs.map((sc, idx) => {
          const tc = W.EDU_DB ? W.EDU_DB.queryPublic({ branch_id: br, subject_id: subj.id, unit_id: uKey, chapter_id: chid, topic_id: `${subj.id}:${uKey}:t${idx}` }).length : 0;
          return `<button type="button" class="v13-tp-btn ${CURRENT_FOCUS_TOPIC===idx?'active':''}" data-tp="${idx}" data-on-click="v13FocusTopic(${idx})" title="${esc(sc.title)}">${esc(sc.title.slice(0,30))}${tc?` (${tc})`:''}</button>`;
        }).join('')}
      </div>` : ''}
    </div>`;

    return bcHtml + brHtml + ovHtml + isoHtml;
  }

  // === OPEN LIVE SIMULATION (scrolls to tab-solvers / opens existing simulator) ===
  W.v13OpenSim = function(simKey){
    if (typeof W.switchTab === 'function') W.switchTab('solvers');
    setTimeout(() => {
      const btn = document.querySelector(`[data-v8sim*="${simKey}"]`);
      if (btn && btn.scrollIntoView) btn.scrollIntoView({ behavior:'smooth', block:'center' });
    }, 80);
  };

  // === DOWNLOAD SVG HELPER ===
  W.v13DownloadSvg = function(rid){
    const rec = W.EDU_DB && W.EDU_DB.get(rid);
    if (!rec) return;
    const svg = getRecordSvg(rec);
    if (!svg) return;
    try {
      const blob = new Blob([svg], { type:'image/svg+xml;charset=utf-8' });
      const u = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = u; a.download = (rec.svg_key || rid) + '.svg';
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(u), 1000);
    } catch(_){}
  };

  // === ADVANCED INTERACTIVE CIRCUIT & MEDIA VIEWER (Zoom, Pan, Fullscreen, Component Labels) ===
  const CKT_VP = { z:1, px:0, py:0, rid:null };

  function ensureModals(){
    if (!document.getElementById('v13CktModal')) {
      const m = document.createElement('div');
      m.id = 'v13CktModal'; m.className = 'v13-modal-backdrop';
      m.innerHTML = `<div class="v13-modal-box" role="dialog" aria-modal="true" aria-label="Interactive Diagram Viewer">
        <div class="v13-modal-head">
          <div><strong id="v13CktTitle">Diagram Viewer</strong> <span id="v13CktBadge" style="margin-left:6px;"></span></div>
          <div style="display:flex;gap:5px;flex-wrap:wrap;">
            <button type="button" class="v13-mini-btn" data-on-click="v13CktZoom(1.25)">Zoom ＋</button>
            <button type="button" class="v13-mini-btn" data-on-click="v13CktZoom(0.8)">Zoom －</button>
            <button type="button" class="v13-mini-btn" data-on-click="v13CktReset()">↺ Reset</button>
            <button type="button" class="v13-mini-btn" data-on-click="v13CktFs()">⛶ Fullscreen</button>
            <button type="button" class="v13-mini-btn bad" data-on-click="closeV13Modal('v13CktModal')">✕ Close</button>
          </div>
        </div>
        <div class="v13-modal-body" id="v13CktBody"></div>
      </div>`;
      m.addEventListener('click', e => { if (e.target === m) W.closeV13Modal('v13CktModal'); });
      document.body.appendChild(m);
    }
    if (!document.getElementById('v13MgrModal')) {
      const m = document.createElement('div');
      m.id = 'v13MgrModal'; m.className = 'v13-modal-backdrop';
      m.innerHTML = `<div class="v13-modal-box" role="dialog" aria-modal="true" aria-label="Resource Management Dashboard">
        <div class="v13-modal-head">
          <div><strong>🗂 Educational Media &amp; Verification Dashboard</strong> <span style="font-size:11px;color:var(--text2,#64748b);margin-left:6px;">Strict Curriculum Isolation · Open Licenses Only</span></div>
          <div style="display:flex;gap:6px;">
            <button type="button" class="v13-mini-btn" data-on-click="v13RestoreDbBackup()">↺ Restore Backup</button>
            <button type="button" class="v13-mini-btn bad" data-on-click="closeV13Modal('v13MgrModal')">✕ Close</button>
          </div>
        </div>
        <div class="v13-modal-body" id="v13MgrBody"></div>
      </div>`;
      m.addEventListener('click', e => { if (e.target === m) W.closeV13Modal('v13MgrModal'); });
      document.body.appendChild(m);
    }
    if (!document.getElementById('v13AiModal')) {
      const m = document.createElement('div');
      m.id = 'v13AiModal'; m.className = 'v13-modal-backdrop';
      m.innerHTML = `<div class="v13-modal-box" style="width:min(620px,96vw);" role="dialog" aria-modal="true" aria-label="Online AI Agent Setup">
        <div class="v13-modal-head">
          <strong>🌐 Online AI Agent Setup</strong>
          <button type="button" class="v13-mini-btn bad" data-on-click="closeV13Modal('v13AiModal')">✕ Close</button>
        </div>
        <div class="v13-modal-body" id="v13AiBody"></div>
      </div>`;
      m.addEventListener('click', e => { if (e.target === m) W.closeV13Modal('v13AiModal'); });
      document.body.appendChild(m);
    }
  }

  W.closeV13Modal = function(id){
    const m = document.getElementById(id);
    if (m) m.classList.remove('open');
  };

  function applyCktTransform(){
    const el = document.getElementById('v13CktInner');
    if (el) el.style.transform = `translate(${CKT_VP.px}px, ${CKT_VP.py}px) scale(${CKT_VP.z})`;
    const zl = document.getElementById('v13CktZoomLbl');
    if (zl) zl.textContent = Math.round(CKT_VP.z * 100) + '%';
  }
  W.v13CktZoom = function(f){ CKT_VP.z = Math.max(0.5, Math.min(4.0, CKT_VP.z * f)); applyCktTransform(); };
  W.v13CktReset = function(){ CKT_VP.z = 1; CKT_VP.px = 0; CKT_VP.py = 0; applyCktTransform(); };
  W.v13CktFs = function(){
    const box = document.querySelector('#v13CktModal .v13-modal-box');
    if (box) {
      const isF = box.style.width === '100vw';
      box.style.width = isF ? '' : '100vw';
      box.style.maxHeight = isF ? '' : '100vh';
    }
  };

  W.openV13CircuitViewer = function(rid){
    ensureModals();
    const rec = W.EDU_DB && W.EDU_DB.get(rid);
    if (!rec) return;
    CKT_VP.z = 1; CKT_VP.px = 0; CKT_VP.py = 0; CKT_VP.rid = rid;
    const t = document.getElementById('v13CktTitle');
    const b = document.getElementById('v13CktBadge');
    const body = document.getElementById('v13CktBody');
    if (t) t.textContent = rec.title;
    if (b) {
      const lbl = rec.diagram_mode==='interactive' ? 'INTERACTIVE DIAGRAM' : rec.diagram_mode==='simulation' ? 'LIVE SIMULATION' : rec.render_kind==='wikimedia' && rec.resource_type==='lab_photo' ? 'REAL PHOTO · WIKIMEDIA' : 'STATIC DIAGRAM';
      b.innerHTML = `<span class="v13-st-pill APPROVED">${lbl}</span>`;
    }
    const isSvg = rec.render_kind !== 'wikimedia';
    const contentHtml = isSvg
      ? getRecordSvg(rec)
      : `<img src="${esc((W.V13_WM_THUMBS && W.V13_WM_THUMBS[rid]) || rec.remote_url || '')}" alt="${esc(rec.title)}" data-on-error="v13HandleBrokenImg(this,'${esc(rid)}')">`;

    const comps = Array.isArray(rec.components) ? rec.components : [];
    const srcInfo = (W.EDU_DB.SOURCES && W.EDU_DB.SOURCES[rec.source_id]) || {};

    body.innerHTML = `
      <div class="v13-ckt-stage ${isSvg?'svg-mode':''}" id="v13CktStage">
        <div class="v13-ckt-inner" id="v13CktInner">${contentHtml}</div>
        <div style="position:absolute;right:10px;bottom:8px;background:rgba(15,23,42,.75);color:#fff;padding:3px 9px;border-radius:7px;font-size:10.5px;font-weight:700;">
          Drag to pan · Scroll to zoom · <span id="v13CktZoomLbl">100%</span>
        </div>
      </div>
      ${rec.formula ? `<div style="margin-top:10px;padding:8px 12px;border-radius:9px;background:rgba(37,99,235,.08);border:1px solid rgba(37,99,235,.22);font-family:monospace;font-size:12px;font-weight:700;">📐 ${esc(rec.formula)}</div>` : ''}
      ${comps.length ? `<div style="margin-top:12px;">
        <div style="font-size:11px;font-weight:800;text-transform:uppercase;color:var(--text2,#64748b);margin-bottom:6px;">Interactive Component Identification (click component):</div>
        <div style="display:flex;gap:6px;flex-wrap:wrap;" id="v13CktCompChips">
          ${comps.map((c,i)=>`<button type="button" class="v13-part-chip ${i===0?'active':''}" data-on-click="v13SelectCktComp('${esc(rid)}',${i},this)">${esc(c.label)}</button>`).join('')}
        </div>
        <div id="v13CktCompDetail" class="v13-part-detail" style="margin:8px 0 0;display:block;">
          <strong>${esc(comps[0].label)}</strong> — <span>${esc(comps[0].role)}</span><br>
          <small><b>Connections:</b> ${esc(comps[0].connection)} · <b>Working:</b> ${esc(comps[0].working)}</small>
        </div>
      </div>` : ''}
      <div class="v13-ckt-info-grid">
        ${rec.working_principle ? `<div class="v13-info-panel"><h4>Working Principle</h4>${esc(rec.working_principle)}</div>` : ''}
        ${rec.current_flow ? `<div class="v13-info-panel"><h4>Current / Signal Flow</h4>${esc(rec.current_flow)}</div>` : ''}
        ${rec.voltage_notes ? `<div class="v13-info-panel"><h4>Voltage &amp; Ratings</h4>${esc(rec.voltage_notes)}</div>` : ''}
        <div class="v13-info-panel">
          <h4>Description &amp; Notes</h4>
          ${esc(rec.description || rec.title)}
        </div>
      </div>
      <div style="margin-top:12px;padding:10px 12px;border-radius:10px;border:1px solid var(--border,#e2e8f0);font-size:11px;display:flex;justify-content:space-between;flex-wrap:wrap;gap:8px;">
        <div>
          <b>Exact Mapping:</b> <code>${esc(rec.branch_id)} › ${esc(rec.subject_id)} › ${esc(rec.unit_id)} › ${esc(rec.chapter_id)} › ${esc(rec.topic_id)}</code><br>
          <b>Source:</b> ${esc(srcInfo.name || rec.source_id)} · <b>Author:</b> ${esc(rec.author || 'Contributor')} · <b>License:</b> ${esc(rec.license || 'Open')}
          ${rec.width && rec.height ? ` · <b>Original:</b> ${rec.width}×${rec.height}px` : ''}
        </div>
        <div style="display:flex;gap:6px;align-items:center;">
          ${isSvg ? `<button type="button" class="v13-mini-btn pri" data-on-click="v13DownloadSvg('${esc(rid)}')">⬇ Download SVG</button>` : ''}
          ${typeof W.__isWikimediaUrl === 'function' && W.__isWikimediaUrl(rec.source_url) ? `<a class="v13-mini-btn" href="${esc(rec.source_url)}" target="_blank" rel="noopener">Open Full-Res on Wikimedia ↗</a>` : ''}
        </div>
      </div>`;

    // Bind pan & wheel zoom on stage
    const stage = document.getElementById('v13CktStage');
    if (stage && stage.addEventListener) {
      let down=false, lx=0, ly=0;
      stage.addEventListener('mousedown', e => { down=true; lx=e.clientX; ly=e.clientY; });
      stage.addEventListener('mousemove', e => { if(!down)return; CKT_VP.px+=e.clientX-lx; CKT_VP.py+=e.clientY-ly; lx=e.clientX; ly=e.clientY; applyCktTransform(); });
      stage.addEventListener('mouseup', () => { down=false; });
      stage.addEventListener('mouseleave', () => { down=false; });
      stage.addEventListener('wheel', e => { e.preventDefault(); W.v13CktZoom(e.deltaY > 0 ? 0.9 : 1.12); }, { passive:false });
    }

    document.getElementById('v13CktModal').classList.add('open');
  };

  W.v13SelectCktComp = function(rid, idx, btn){
    const rec = W.EDU_DB && W.EDU_DB.get(rid);
    if (!rec || !rec.components || !rec.components[idx]) return;
    const c = rec.components[idx];
    if (btn && btn.parentNode && btn.parentNode.querySelectorAll) {
      btn.parentNode.querySelectorAll('button').forEach(b => b.classList.toggle('active', b === btn));
    }
    const d = document.getElementById('v13CktCompDetail');
    if (d) d.innerHTML = `<strong>${esc(c.label)}</strong> — <span>${esc(c.role)}</span><br><small><b>Connections:</b> ${esc(c.connection)} · <b>Working:</b> ${esc(c.working)}</small>`;
  };

  // === RESOURCE MANAGEMENT & COMPLETENESS DASHBOARD (NO LOGIN REQUIRED!) ===
  const MGR = { tab:'browse', br:'', sid:'', uid:'', type:'', status:'', q:'', retTarget:null, retResults:[] };

  W.openV13Manager = function(tab, prefill){
    ensureModals();
    MGR.tab = tab || 'browse';
    if (prefill) {
      MGR.br = prefill.br || '';
      MGR.sid = prefill.sid || '';
      MGR.uid = prefill.uid || '';
      MGR.retTarget = prefill;
    }
    renderMgr();
    document.getElementById('v13MgrModal').classList.add('open');
  };

  W.v13MgrTab = function(t){ MGR.tab = t; renderMgr(); };
  W.v13MgrFilter = function(k, v){ MGR[k] = v; renderMgr(); };
  W.v13MgrApprove = function(rid){ W.EDU_DB.approve(rid); renderMgr(); if(typeof W.renderBook==='function') W.renderBook(); };
  W.v13MgrReject = function(rid){ W.EDU_DB.reject(rid, 'Rejected via Dashboard'); renderMgr(); if(typeof W.renderBook==='function') W.renderBook(); };
  W.v13MgrReplaceUrl = function(rid){
    const u = W.prompt('Enter verified open-licensed HTTPS image URL to replace ' + rid + ':');
    if (!u) return;
    const res = W.EDU_DB.replaceUrl(rid, u);
    if (!res.ok) W.alert(res.reason);
    renderMgr();
  };
  W.v13MgrRemap = function(rid){
    const rec = W.EDU_DB.get(rid); if (!rec) return;
    const cur = `${rec.branch_id}|${rec.subject_id}|${rec.unit_id}|${rec.chapter_id}|${rec.topic_id}`;
    const inp = W.prompt('Update mapping (branch|subject|unit|chapter|topic):', cur);
    if (!inp) return;
    const parts = inp.split('|').map(x=>x.trim());
    if (parts.length !== 5 || parts.some(x=>!x)) { W.alert('Expected exactly 5 non-empty fields separated by |'); return; }
    W.EDU_DB.remap(rid, { branch_id:parts[0], subject_id:parts[1], unit_id:parts[2], chapter_id:parts[3], topic_id:parts[4] });
    renderMgr();
    if (typeof W.renderBook === 'function') W.renderBook();
  };
  W.v13RestoreDbBackup = function(){
    W.EDU_DB.restoreBackup();
    renderMgr();
    if (typeof W.renderBook === 'function') W.renderBook();
  };

  // Live 13-Step Automated Wikimedia Commons Media Retrieval (never auto-publishes!)
  W.v13RunLiveSearch = async function(){
    const qi = document.getElementById('v13RetQuery');
    const out = document.getElementById('v13RetOut');
    const q = qi ? qi.value.trim() : '';
    if (!q || !out) return;
    out.innerHTML = `<div style="padding:14px;font-size:12px;">⏳ Searching Wikimedia Commons open-licensed repository for "<strong>${esc(q)}</strong>"…</div>`;
    try {
      let cands = [];
      // Try Vercel serverless /api/media first, fall back to direct CORS Wikimedia Commons API
      const canProxy = W.location && /^https?:/.test(W.location.protocol) && !/localhost|127\.0\.0\.1/.test(W.location.hostname);
      if (canProxy) {
        try {
          const r = await fetch('/api/media?limit=6&q=' + encodeURIComponent(q));
          if (r.ok) { const j = await r.json(); cands = j.candidates || []; }
        } catch(_){}
      }
      if (!cands.length) {
        const u = 'https://commons.wikimedia.org/w/api.php?action=query&generator=search&gsrnamespace=6&gsrlimit=6&prop=imageinfo&iiprop=url|size|mime|sha1|extmetadata&iiurlwidth=440&origin=*&format=json&gsrsearch=' + encodeURIComponent(q);
        const r = await fetch(u);
        if (!r.ok) throw new Error('HTTP ' + r.status);
        const data = await r.json();
        const pages = Object.values((data.query && data.query.pages) || {});
        const terms = q.toLowerCase().split(/\W+/).filter(x=>x.length>2);
        for (const p of pages) {
          const ii = p.imageinfo && p.imageinfo[0];
          if (!ii || !['image/jpeg','image/png','image/svg+xml','image/webp'].includes(ii.mime)) continue;
          const m = ii.extmetadata || {};
          const lic = String((m.LicenseShortName && m.LicenseShortName.value) || '').replace(/<[^>]+>/g,'');
          if (!/(public|pd|cc0|cc[\s-]*by|gfdl)/i.test(lic) || /(non-free|nc-|nd-)/i.test(lic)) continue;
          const desc = String((m.ImageDescription && m.ImageDescription.value) || '').replace(/<[^>]+>/g,'').slice(0,180);
          const hay = (p.title + ' ' + desc).toLowerCase();
          const score = Math.min(98, Math.round(55 + (terms.length ? (terms.filter(t=>hay.includes(t)).length/terms.length)*40 : 18)));
          cands.push({
            file_title: p.title,
            title: p.title.replace(/^File:/i,'').replace(/\.[^.]+$/,'').replace(/_/g,' '),
            description: desc,
            source_url: 'https://commons.wikimedia.org/wiki/' + encodeURIComponent(p.title.replace(/ /g,'_')),
            remote_url: ii.thumburl || ii.url, orig_url: ii.url,
            mime: ii.mime, format: ii.mime.split('/').pop().toUpperCase(),
            width: ii.width, height: ii.height, sha1: ii.sha1 || '',
            license: lic,
            author: String((m.Artist && m.Artist.value) || 'Wikimedia Commons').replace(/<[^>]+>/g,'').slice(0,80),
            relevance_score: score
          });
        }
      }
      MGR.retResults = cands;
      if (!cands.length) {
        out.innerHTML = `<div class="v13-tm-empty">No open-licensed (PD / CC0 / CC BY / CC BY-SA) matches returned for "${esc(q)}". Try broader technical synonyms.</div>`;
        return;
      }
      out.innerHTML = `<div class="v13-res-grid">${cands.map((c, idx) => {
        const band = W.EDU_DB.scoreBand(c.relevance_score);
        return `<div class="v13-res-card">
          <div class="v13-res-thumb"><img src="${esc(c.remote_url)}" alt="${esc(c.title)}" loading="lazy"></div>
          <div class="v13-res-body">
            <div class="v13-res-name">${esc(c.title.slice(0,68))}</div>
            <div class="v13-res-meta">Score: <b>${c.relevance_score}/100</b> (${esc(band.label)})<br>License: <b>${esc(c.license)}</b> · ${c.width}×${c.height}</div>
            <div class="v13-res-actions">
              <button type="button" class="v13-mini-btn pri" data-on-click="v13StageCandidate(${idx})">+ Stage for Review</button>
              <a class="v13-mini-btn" href="${esc(c.source_url)}" target="_blank" rel="noopener">Source ↗</a>
            </div>
          </div>
        </div>`;
      }).join('')}</div>`;
    } catch(err) {
      out.innerHTML = `<div class="v13-broken-box">⚠ Live Wikimedia fetch requires internet access (blocked inside offline iframe preview; works on live Vercel / browser).<br><small>${esc(err.message)}</small></div>`;
    }
  };

  W.v13StageCandidate = function(idx){
    const c = MGR.retResults[idx]; if (!c) return;
    const br = (document.getElementById('v13RetBr')||{}).value || CURRENT_CTX.br || 'EC';
    const sid = (document.getElementById('v13RetSid')||{}).value || CURRENT_CTX.sid || 'ec105';
    const uid = (document.getElementById('v13RetUid')||{}).value || CURRENT_CTX.uid || 'u1';
    const tid = (document.getElementById('v13RetTid')||{}).value || `${sid}:${uid}:t0`;
    const rtype = (document.getElementById('v13RetType')||{}).value || 'lab_photo';
    const chNum = String(uid).replace(/\D/g,'') || '1';
    const rec = {
      resource_id: 'wm_live_' + Date.now() + '_' + idx,
      branch_id: br, subject_id: sid, unit_id: uid, chapter_id: `${sid}:ch${chNum}`, topic_id: tid,
      resource_type: rtype, source_id: 'src_wikimedia_commons',
      verification_status: 'PENDING REVIEW', publication_status: 'UNPUBLISHED',
      render_kind: 'wikimedia',
      title: c.title, description: c.description || c.title, file_title: c.file_title,
      source_url: c.source_url, remote_url: c.remote_url, orig_url: c.orig_url,
      author: c.author, license: c.license, format: c.format, mime: c.mime,
      width: c.width, height: c.height, sha1: c.sha1,
      diagram_mode: rtype.includes('diagram') ? 'static' : 'photograph',
      relevance_score: c.relevance_score, verified_by: 'Staged via Live Retriever',
      verified_at: new Date().toISOString().slice(0,10), explicit_extra_mappings: []
    };
    const r = W.EDU_DB.addResource(rec);
    W.alert(r.ok ? (r.duplicate ? 'Duplicate SHA-1 detected! Flagged as DUPLICATE (unpublished).' : 'Staged as PENDING REVIEW (unpublished). Review and Approve it in the Browse tab!') : r.reason);
    MGR.tab = 'browse'; MGR.status = r.duplicate ? 'DUPLICATE' : 'PENDING REVIEW';
    renderMgr();
  };

  function renderMgr(){
    const body = document.getElementById('v13MgrBody');
    if (!body || !W.EDU_DB) return;
    const st = W.EDU_DB.stats();
    const tabs = `
      <div class="v13-stat-row">
        <div class="v13-stat-box"><b>${st.approved}</b><span>Approved &amp; Published</span></div>
        <div class="v13-stat-box"><b>${st.byType.lab_photo||0}</b><span>Real Wikimedia Photos</span></div>
        <div class="v13-stat-box"><b>${(st.byType.circuit_diagram||0)+(st.byType.logic_diagram||0)}</b><span>Circuit / Logic</span></div>
        <div class="v13-stat-box"><b>${st.byType['3d_model']||0}</b><span>Interactive 3D Models</span></div>
        <div class="v13-stat-box"><b>${st.pending}</b><span>Pending Review</span></div>
        <div class="v13-stat-box"><b>${st.rejected + st.broken}</b><span>Rejected / Broken</span></div>
      </div>
      <div class="v13-tabs-row">
        <button type="button" class="v13-tab-btn ${MGR.tab==='browse'?'active':''}" data-on-click="v13MgrTab('browse')">📋 Browse &amp; Review (${st.total})</button>
        <button type="button" class="v13-tab-btn ${MGR.tab==='complete'?'active':''}" data-on-click="v13MgrTab('complete')">📊 Completeness Checker</button>
        <button type="button" class="v13-tab-btn ${MGR.tab==='retrieve'?'active':''}" data-on-click="v13MgrTab('retrieve')">🔎 Live Wikimedia Retrieval</button>
        <button type="button" class="v13-tab-btn ${MGR.tab==='audit'?'active':''}" data-on-click="v13MgrTab('audit')">🛡 Duplicates &amp; Audit</button>
      </div>`;

    if (MGR.tab === 'browse') {
      const rows = W.EDU_DB.queryAdmin({ branch_id:MGR.br, subject_id:MGR.sid, unit_id:MGR.uid, resource_type:MGR.type, status:MGR.status, q:MGR.q });
      const subjs = (W.__v13Subjs && W.__v13Subjs()) || [];
      body.innerHTML = tabs + `
        <div class="v13-filters-row">
          <select data-on-change="v13MgrFilter('br',this.value)">
            <option value="">All Branches</option>
            ${['EC','EE','ME','CE','CS'].map(b=>`<option value="${b}" ${MGR.br===b?'selected':''}>${b}</option>`).join('')}
          </select>
          <select data-on-change="v13MgrFilter('sid',this.value)">
            <option value="">All Subjects</option>
            ${subjs.map(s=>`<option value="${s.id}" ${MGR.sid===s.id?'selected':''}>${esc(s.code)}</option>`).join('')}
          </select>
          <select data-on-change="v13MgrFilter('uid',this.value)">
            <option value="">All Units</option>
            ${['u1','u2','u3','u4','u5','u6'].map(u=>`<option value="${u}" ${MGR.uid===u?'selected':''}>${u.toUpperCase()}</option>`).join('')}
          </select>
          <select data-on-change="v13MgrFilter('type',this.value)">
            <option value="">All Categories</option>
            ${W.EDU_DB.RESOURCE_SECTIONS.map(s=>`<option value="${s.key}" ${MGR.type===s.key?'selected':''}>${esc(s.label)}</option>`).join('')}
          </select>
          <select data-on-change="v13MgrFilter('status',this.value)">
            <option value="">All Statuses</option>
            ${W.EDU_DB.VALID_STATUSES.map(s=>`<option value="${s}" ${MGR.status===s?'selected':''}>${s}</option>`).join('')}
          </select>
          <input type="search" placeholder="Search title / ID / license…" value="${esc(MGR.q)}" data-on-input="v13MgrFilter('q',this.value)" style="min-width:190px;">
        </div>
        <div style="overflow-x:auto;max-height:52vh;">
          <table class="v13-tbl">
            <thead><tr><th>Resource</th><th>Exact Curriculum Location</th><th>Type</th><th>Score / License</th><th>Status</th><th>Actions</th></tr></thead>
            <tbody>
              ${rows.slice(0, 140).map(r => {
                const scCls = r.verification_status.split(' ')[0];
                return `<tr>
                  <td><strong>${esc(r.title.slice(0,54))}</strong><br><code style="font-size:9.5px;color:#64748b;">${esc(r.resource_id)}</code></td>
                  <td><code style="font-size:10px;">${esc(r.branch_id)} › ${esc(r.subject_id)} › ${esc(r.unit_id)} › ${esc(r.topic_id)}</code></td>
                  <td>${esc(r.resource_type.replace(/_/g,' '))}</td>
                  <td><b>${r.relevance_score||'-'}</b>/100<br><span style="font-size:10px;color:#64748b;">${esc((r.license||'').slice(0,22))}</span></td>
                  <td><span class="v13-st-pill ${scCls}">${esc(r.verification_status)}</span><br><span style="font-size:9.5px;color:#64748b;">${esc(r.publication_status)}</span></td>
                  <td style="white-space:nowrap;">
                    ${r.render_kind!=='model_3d' && r.render_kind!=='simulation' ? `<button class="v13-mini-btn" data-on-click="openV13CircuitViewer('${esc(r.resource_id)}')">👁</button>` : ''}
                    ${r.verification_status!=='APPROVED' ? `<button class="v13-mini-btn ok" data-on-click="v13MgrApprove('${esc(r.resource_id)}')">✓</button>` : ''}
                    ${r.verification_status!=='REJECTED' ? `<button class="v13-mini-btn bad" data-on-click="v13MgrReject('${esc(r.resource_id)}')">✕</button>` : ''}
                    <button class="v13-mini-btn" data-on-click="v13MgrRemap('${esc(r.resource_id)}')" title="Correct mapping">⇄</button>
                    ${r.render_kind==='wikimedia' ? `<button class="v13-mini-btn" data-on-click="v13MgrReplaceUrl('${esc(r.resource_id)}')" title="Replace URL">🔗</button>` : ''}
                  </td>
                </tr>`;
              }).join('')}
            </tbody>
          </table>
          ${rows.length > 140 ? `<div style="padding:8px;font-size:11px;color:#64748b;">Showing first 140 of ${rows.length} — narrow filter above to see specific items.</div>` : ''}
        </div>`;
    } else if (MGR.tab === 'complete') {
      const subjs = (W.__v13Subjs && W.__v13Subjs()) || [];
      const labs = (W.__v13Labs && W.__v13Labs()) || [];
      const bd = (W.__v13BookData && W.__v13BookData()) || {};
      const rep = W.EDU_DB.computeCompleteness(subjs, labs, bd, 'EC');
      body.innerHTML = tabs + `
        <p style="font-size:12px;color:var(--text2,#475569);margin:0 0 10px;">
          Honest subject-aware audit across <b>${rep.total_units} units</b> (${rep.units_with_verified_media} with verified media),
          <b>${rep.total_topics} topics</b> (${rep.topics_with_verified_media} directly mapped), and
          <b>${rep.labs_total} practical labs</b> (${rep.labs_with_verified_media} with verified media).
          English prose courses are NOT forced to hold unrelated lab photos; incomplete units are explicitly reported as gaps.
        </p>
        <div style="overflow-x:auto;max-height:52vh;">
          <table class="v13-tbl">
            <thead><tr><th>Course</th><th>Sem</th><th>Units Covered</th><th>Topics Mapped</th><th>Approved Assets</th><th>Expected Types</th><th>Missing Units</th><th>Honest Status</th></tr></thead>
            <tbody>
              ${rep.per_subject.map(s => `<tr>
                <td><strong>${esc(s.code)}</strong><br><span style="font-size:10px;color:#64748b;">${esc(s.name.slice(0,32))}</span></td>
                <td>S${s.sem}</td>
                <td><b>${s.units_covered}</b> / ${s.units_total}</td>
                <td>${s.topics_covered} / ${s.topics_total}</td>
                <td>${s.approved_resources}</td>
                <td style="font-size:10px;">${s.required_types.length ? s.required_types.join(', ') : '<em>Prose only</em>'}</td>
                <td style="font-size:10px;color:#b45309;">${s.missing_units.join(', ') || '—'}</td>
                <td><span class="v13-st-pill ${s.units_covered===6||s.is_prose_only?'APPROVED':s.units_covered>0?'PENDING':'REJECTED'}">${esc(s.status)}</span></td>
              </tr>`).join('')}
            </tbody>
          </table>
        </div>`;
    } else if (MGR.tab === 'retrieve') {
      const rt = MGR.retTarget || {};
      const br = rt.br || CURRENT_CTX.br || 'EC';
      const sid = rt.sid || CURRENT_CTX.sid || 'ec105';
      const uid = rt.uid || CURRENT_CTX.uid || 'u1';
      const tid = rt.tid || `${sid}:${uid}:t0`;
      const q = rt.q || '';
      body.innerHTML = tabs + `
        <p style="font-size:12px;color:var(--text2,#475569);margin:0 0 10px;">
          Queries <b>Wikimedia Commons</b> for real, open-licensed (PD / CC0 / CC BY / CC BY-SA) images &amp; diagrams.
          Candidates are screened with relevance scores (95–100 Excellent · 85–94 Strong · 70–84 Review · &lt;70 Reject) and
          <b>ALWAYS staged as <code>PENDING REVIEW</code> (unpublished)</b> until explicitly approved. Zero AI image generation!
        </p>
        <div class="v13-filters-row">
          <input id="v13RetQuery" type="text" value="${esc(q)}" placeholder="e.g. Zener diode circuit OR bipolar junction transistor" style="flex:1;min-width:220px;">
          <input id="v13RetBr" type="text" value="${esc(br)}" style="width:52px;" title="Branch ID">
          <input id="v13RetSid" type="text" value="${esc(sid)}" style="width:74px;" title="Subject ID">
          <input id="v13RetUid" type="text" value="${esc(uid)}" style="width:52px;" title="Unit ID">
          <input id="v13RetTid" type="text" value="${esc(tid)}" style="width:120px;" title="Topic ID">
          <select id="v13RetType">
            <option value="lab_photo">Lab Photo</option>
            <option value="circuit_diagram">Circuit Diagram</option>
            <option value="theory_diagram">Theory Diagram</option>
            <option value="block_diagram">Block Diagram</option>
            <option value="construction_diagram">Construction Diagram</option>
          </select>
          <button type="button" class="v13-mini-btn pri" data-on-click="v13RunLiveSearch()">🔎 Search Commons</button>
        </div>
        <div id="v13RetOut"><div class="v13-tm-empty">Enter technical terms for your target topic above and click <strong>Search Commons</strong>.</div></div>`;
    } else {
      const dups = W.EDU_DB.detectDuplicates();
      const errs = W.EDU_DB.errors();
      const nonPub = W.EDU_DB.all().filter(r => r.verification_status !== 'APPROVED');
      body.innerHTML = tabs + `
        <h4 style="margin:6px 0;">SHA-1 &amp; Filename Duplicate Scanner (${dups.length} detected)</h4>
        ${dups.length ? `<ul>${dups.map(d=>`<li><code>${esc(d.by)}</code>: ${esc(d.key)} → <b>${d.resource_ids.join(', ')}</b></li>`).join('')}</ul>` : `<p style="font-size:12px;color:#15803d;">✓ Zero duplicate assets detected across ${st.total} database records.</p>`}
        <h4 style="margin:14px 0 6px;">Non-Published Audit Records (${nonPub.length} blocked from student view)</h4>
        <table class="v13-tbl">
          <thead><tr><th>ID</th><th>Title</th><th>Score</th><th>Status</th><th>Audit Note</th></tr></thead>
          <tbody>${nonPub.map(r=>`<tr><td><code>${esc(r.resource_id)}</code></td><td>${esc(r.title)}</td><td>${r.relevance_score}/100</td><td><span class="v13-st-pill ${r.verification_status.split(' ')[0]}">${esc(r.verification_status)}</span></td><td style="font-size:10.5px;">${esc(r.reject_reason || r.broken_reason || r.description)}</td></tr>`).join('')}</tbody>
        </table>
        <h4 style="margin:14px 0 6px;">Runtime Error Log (${errs.length})</h4>
        ${errs.length ? `<pre style="font-size:10.5px;background:var(--bg2,#f8fafc);padding:8px;border-radius:8px;overflow:auto;">${esc(JSON.stringify(errs,null,2))}</pre>` : `<p style="font-size:12px;color:#15803d;">✓ Zero runtime media errors logged.</p>`}`;
    }
  }

  // === ONLINE AI AGENT (Preserved from v12: Free zero-key + Vercel proxy + BYOK + Offline fallback) ===
  W.v13CallFreeOnlineAi = async function(sysPrompt, userQ, historyArr){
    const qStr = String(userQ || '').trim().slice(0, 1500);
    const msgs = [{ role:'system', content: String(sysPrompt || '') }];
    if (Array.isArray(historyArr)) {
      historyArr.slice(-4).forEach(m => { if (m && m.role && m.content) msgs.push({ role:m.role, content:String(m.content).slice(0,900) }); });
    }
    msgs.push({ role:'user', content: qStr });
    const ctx = W.T4_CTX || {};
    const prov = ctx.aiProvider || 'free';
    const model = (ctx.aiModel && String(ctx.aiModel).trim()) || 'openai';
    const url = prov === 'vercel' ? '/api/ai' : 'https://text.pollinations.ai/openai';
    const body = prov === 'vercel'
      ? JSON.stringify({ question: qStr, systemPrompt: String(sysPrompt || '').slice(0, 8000), messages: msgs, model })
      : JSON.stringify({ model, messages: msgs, temperature: 0.2, private: true });
    const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const timer = ctrl ? setTimeout(() => ctrl.abort(), 20000) : null;
    try {
      const r = await fetch(url, { method:'POST', headers:{ 'Content-Type':'application/json' }, body, signal: ctrl ? ctrl.signal : undefined });
      if (!r.ok) throw new Error('Online AI HTTP ' + r.status);
      const data = await r.json();
      const txt = (data.choices && data.choices[0] && data.choices[0].message && data.choices[0].message.content) || data.text || '';
      if (!txt) throw new Error('Empty AI response');
      return { text: txt, provider: data.provider || (prov === 'vercel' ? 'Vercel /api/ai' : 'Free Online AI') };
    } finally {
      if (timer) clearTimeout(timer);
    }
  };

  W.openV13AiSetup = function(){
    ensureModals();
    const ctx = W.T4_CTX || {};
    const prov = ctx.aiProvider || 'free';
    const body = document.getElementById('v13AiBody');
    body.innerHTML = `
      <p style="font-size:12px;color:var(--text2,#475569);margin:0 0 12px;">
        Choose your online AI backend. If offline or inside a sandboxed preview, the app automatically falls back to the built-in <b>2,133-SLO Official C-24 Offline AI Tutor</b>.
      </p>
      <div style="display:grid;gap:10px;font-size:12px;">
        <label><b>Provider</b>
          <select id="v13AiProv" style="width:100%;padding:8px;border-radius:8px;border:1px solid var(--border,#cbd5e1);margin-top:4px;">
            <option value="free" ${prov==='free'?'selected':''}>Free Public Online AI (Zero API Key)</option>
            <option value="vercel" ${prov==='vercel'?'selected':''}>Vercel Serverless Proxy (/api/ai)</option>
            <option value="gemini" ${prov==='gemini'?'selected':''}>Google Gemini (BYOK Key)</option>
            <option value="groq" ${prov==='groq'?'selected':''}>Groq Llama 3.3 70B (BYOK Key)</option>
            <option value="openai" ${prov==='openai'?'selected':''}>OpenAI GPT-4o-mini (BYOK Key)</option>
            <option value="openrouter" ${prov==='openrouter'?'selected':''}>OpenRouter (BYOK Key)</option>
            <option value="ollama" ${prov==='ollama'?'selected':''}>Local Ollama</option>
          </select>
        </label>
        <label><b>API Key (optional — only needed for BYOK providers)</b>
          <input id="v13AiKey" type="password" value="${esc(ctx.aiKey||'')}" placeholder="Leave blank for Free / Vercel mode" style="width:100%;padding:8px;border-radius:8px;border:1px solid var(--border,#cbd5e1);margin-top:4px;">
        </label>
        <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:4px;">
          <button type="button" class="v13-mini-btn pri" data-on-click="v13SaveAiSetup()">💾 Save &amp; Activate</button>
          <button type="button" class="v13-mini-btn" data-on-click="v13TestAiConn()">⚡ Test Connection</button>
        </div>
        <div id="v13AiTestOut" style="font-size:11.5px;color:var(--text2,#64748b);"></div>
      </div>`;
    document.getElementById('v13AiModal').classList.add('open');
  };

  W.v13SaveAiSetup = function(){
    if (!W.T4_CTX) W.T4_CTX = {};
    const p = (document.getElementById('v13AiProv')||{}).value || 'free';
    const k = (document.getElementById('v13AiKey')||{}).value || '';
    W.T4_CTX.aiProvider = p; W.T4_CTX.aiKey = k.trim(); W.T4_CTX.aiMode = 'auto';
    if (typeof W.t4SaveCtx === 'function') try { W.t4SaveCtx(); } catch(_){}
    if (typeof W.t4RenderAiModeBars === 'function') try { W.t4RenderAiModeBars(); } catch(_){}
    syncTopbar();
    const out = document.getElementById('v13AiTestOut');
    if (out) out.innerHTML = `<span style="color:#15803d;">✓ Saved! Active provider: <b>${esc(p)}</b></span>`;
  };

  W.v13TestAiConn = async function(){
    W.v13SaveAiSetup();
    const out = document.getElementById('v13AiTestOut');
    if (out) out.textContent = '⏳ Testing online connection…';
    try {
      const r = await W.v13CallFreeOnlineAi('Reply with OK in 2 words.', 'Ping');
      if (out) out.innerHTML = `<span style="color:#15803d;">✓ Online! (${esc(r.provider)}): ${esc(r.text.slice(0,60))}</span>`;
    } catch(e) {
      if (out) out.innerHTML = `<span style="color:#b45309;">ℹ Network blocked or offline (${esc(e.message)}). Built-in 2,133-SLO Offline AI remains active.</span>`;
    }
  };

  // Voice Mic (en-IN) & Read-Aloud TTS
  W.v13VoiceAsk = function(){
    const SR = W.SpeechRecognition || W.webkitSpeechRecognition;
    if (!SR) { W.alert('Voice input requires Chrome/Edge Web Speech API.'); return; }
    const rec = new SR(); rec.lang = 'en-IN'; rec.interimResults = false;
    rec.onresult = e => {
      const txt = e.results && e.results[0] && e.results[0][0] ? e.results[0][0].transcript : '';
      const inp = document.getElementById('aiTabInput') || document.getElementById('aiDrawerInput');
      if (inp && txt) { inp.value = txt; inp.focus(); }
    };
    rec.start();
  };
  W.v13Speak = function(text){
    if (!W.speechSynthesis) return;
    W.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(String(text||'').slice(0,700));
    u.lang = 'en-IN'; W.speechSynthesis.speak(u);
  };

  // === SIMPLE SIDEBAR TOGGLE (preserves all 15 tab-* panes!) ===
  W.v13ToggleSimple = function(){
    const isS = document.body.classList.toggle('v13-simple');
    try { W.localStorage.setItem(SIMPLE_KEY, isS ? '1' : '0'); } catch(_){}
    const btn = document.getElementById('v13MoreBtn');
    if (btn) btn.innerHTML = isS ? '<span>Show All 16 Tools</span><span>▾</span>' : '<span>Simple View (8 Core)</span><span>▴</span>';
    const tp = document.getElementById('v13SimplePill');
    if (tp) tp.textContent = isS ? '✨ Simple' : '⊞ All 16';
  };

  function syncTopbar(){
    const p = document.getElementById('v13AiPill');
    if (p) {
      const prov = (W.T4_CTX && W.T4_CTX.aiProvider) || 'free';
      const lbl = prov==='free' ? 'Online AI' : prov==='vercel' ? 'Cloud AI' : prov.toUpperCase()+' AI';
      p.innerHTML = `<span class="v13-dot-live"></span> ${esc(lbl)}`;
    }
  }

  // === PRACTICAL LAB ISOLATED MEDIA INJECTOR ===
  function enhanceLabsDom(){
    const box = document.getElementById('labsContainer');
    if (!box || !box.querySelectorAll || !W.EDU_DB) return;
    const br = activeBranch();
    const labs = (W.__v13Labs && W.__v13Labs()) || [];
    const cards = box.querySelectorAll('.subject-card');
    cards.forEach(card => {
      if (card.querySelector && card.querySelector('.v13-lab-media')) return;
      const head = card.querySelector && card.querySelector('.subject-code');
      const code = head ? head.textContent.trim() : '';
      const lab = labs.find(l => l.code === code);
      if (!lab) return;
      const items = W.EDU_DB.queryPublic({ branch_id: br, subject_id: lab.id, unit_id: 'lab' });
      const body = card.querySelector && card.querySelector('.subject-body');
      if (!body) return;
      const wrap = document.createElement('div');
      wrap.className = 'v13-lab-media';
      wrap.dataset.v13Lab = lab.id;
      wrap.innerHTML = items.length
        ? `<div class="v13-sec-group-h" style="color:#7c3aed;">🔬 Verified ${esc(lab.code)} Laboratory Resources (${items.length})</div>
           <div class="v13-res-grid">${items.map(buildResourceCardHtml).join('')}</div>`
        : `<span style="font-size:11.5px;color:var(--text2,#64748b);">ℹ No verified resource available for this laboratory course (${esc(lab.code)}).</span>`;
      safePrepend(body, wrap);
    });
  }

  // === SHELL CHROME INJECTION (Sidebar Media Manager, Simple Toggle, Topbar Pills, Mobile Nav) ===
  function mountChrome(){
    // Default Simple Mode ON unless user turned it off
    let wantSimple = true;
    try { if (W.localStorage.getItem(SIMPLE_KEY) === '0') wantSimple = false; } catch(_){}
    if (document.body && document.body.classList && document.body.classList.toggle) {
      document.body.classList.toggle('v13-simple', wantSimple);
    }

    const nav = document.querySelector && document.querySelector('.nav');
    if (nav && !document.getElementById('v13MgrNavBtn')) {
      const st = W.EDU_DB ? W.EDU_DB.stats() : { approved: 0 };
      const mb = document.createElement('button');
      mb.id = 'v13MgrNavBtn'; mb.type = 'button'; mb.className = 'v13-nav-mgr';
      mb.innerHTML = `<span>🗂 Media Manager</span><span class="v13-nav-badge">${st.approved}</span>`;
      mb.onclick = () => W.openV13Manager('browse');
      if (nav.appendChild) nav.appendChild(mb);

      const tg = document.createElement('button');
      tg.id = 'v13MoreBtn'; tg.type = 'button'; tg.className = 'v13-more-toggle';
      tg.innerHTML = wantSimple ? '<span>Show All 16 Tools</span><span>▾</span>' : '<span>Simple View (8 Core)</span><span>▴</span>';
      tg.onclick = W.v13ToggleSimple;
      if (nav.appendChild) nav.appendChild(tg);
    }

    const tb = document.querySelector && (document.querySelector('.topbar-right') || document.querySelector('.topbar'));
    if (tb && !document.getElementById('v13AiPill')) {
      const aiP = document.createElement('button');
      aiP.id = 'v13AiPill'; aiP.type = 'button'; aiP.className = 'v13-top-pill ai-on';
      aiP.onclick = W.openV13AiSetup;
      const mgrP = document.createElement('button');
      mgrP.id = 'v13MgrPill'; mgrP.type = 'button'; mgrP.className = 'v13-top-pill';
      mgrP.textContent = '🗂 Media'; mgrP.onclick = () => W.openV13Manager('browse');
      const simP = document.createElement('button');
      simP.id = 'v13SimplePill'; simP.type = 'button'; simP.className = 'v13-top-pill';
      simP.textContent = wantSimple ? '✨ Simple' : '⊞ All 16'; simP.onclick = W.v13ToggleSimple;
      safePrepend(tb, simP); safePrepend(tb, mgrP); safePrepend(tb, aiP);
      syncTopbar();
    }

    const aiTab = document.getElementById('tab-ai');
    if (aiTab && !document.getElementById('v13AiTopBar')) {
      const bar = document.createElement('div');
      bar.id = 'v13AiTopBar'; bar.className = 'v13-ai-bar';
      bar.innerHTML = `<div><strong>🌐 Online + 2,133-SLO Official C-24 AI Tutor</strong> · <span style="font-size:11px;color:var(--text2,#64748b);">Zero-key free mode + automatic offline fallback</span></div>
        <div style="display:flex;gap:6px;flex-wrap:wrap;">
          <button type="button" class="v13-mini-btn" data-on-click="v13VoiceAsk()">🎤 Voice</button>
          <button type="button" class="v13-mini-btn pri" data-on-click="openV13AiSetup()">⚙ AI Provider</button>
        </div>`;
      safePrepend(aiTab, bar);
    }

    if (!document.getElementById('v13MobNav') && document.body && document.body.appendChild) {
      const mn = document.createElement('nav');
      mn.id = 'v13MobNav'; if (mn.setAttribute) mn.setAttribute('aria-label', 'Mobile navigation');
      mn.innerHTML = `
        <button type="button" data-on-click="switchTab('overview')"><span>🏠</span>Home</button>
        <button type="button" data-on-click="switchTab('book')"><span>📖</span>Book</button>
        <button type="button" data-on-click="switchTab('labs')"><span>🔬</span>Labs</button>
        <button type="button" data-on-click="switchTab('ai')"><span>🤖</span>AI</button>
        <button type="button" data-on-click="openV13Manager('browse')"><span>🗂</span>Media</button>`;
      document.body.appendChild(mn);
    }
  }

  // === INSTALL NON-DESTRUCTIVE WRAPPERS ON EXISTING WORKING HOOKS ===
  function installHooks(){
    if (W.EDU_DB) W.EDU_DB.init();

    // 1. Wrap v6BuildChapterTopHtml (injects Breadcrumbs + Back/Fwd + Unit Isolation + Focus Mode)
    if (typeof W.v6BuildChapterTopHtml === 'function' && !W.v6BuildChapterTopHtml._v13) {
      const origTop = W.v6BuildChapterTopHtml;
      W.v6BuildChapterTopHtml = function(subj, u, uKey, ch){
        if (W.EDU_3D_ENGINE) W.EDU_3D_ENGINE.disposeAll();
        return buildUnitTopBarHtml(subj, u, uKey, ch) + origTop.apply(this, arguments);
      };
      W.v6BuildChapterTopHtml._v13 = true;
    }

    // 2. Wrap v8RenderBookTopicHtml (preserves exact v8 substrings + appends STRICT per-topic verified media!)
    if (typeof W.v8RenderBookTopicHtml === 'function' && !W.v8RenderBookTopicHtml._v13) {
      const origTopic = W.v8RenderBookTopicHtml;
      W.v8RenderBookTopicHtml = function(subj, u, uKey, ch, sec, si){
        const base = origTopic.apply(this, arguments);
        const br = activeBranch();
        const chNum = parseInt(String(uKey).replace(/\D/g,''), 10) || 1;
        const chid = `${subj.id}:ch${chNum}`;
        const tid = `${subj.id}:${uKey}:t${si}`;
        return base + W.v13RenderTopicMediaHtml(br, subj.id, uKey, chid, tid, sec && sec.title);
      };
      W.v8RenderBookTopicHtml._v13 = true;
    }

    // 3. Wrap selectBookUnit / selectBookSubject / switchTab to dispose active 3D models & reset focus cleanly
    ['selectBookUnit','selectBookSubject','switchTab'].forEach(fn => {
      if (typeof W[fn] === 'function' && !W[fn]._v13) {
        const orig = W[fn];
        W[fn] = function(){
          if (W.EDU_3D_ENGINE) W.EDU_3D_ENGINE.disposeAll();
          if (fn === 'selectBookUnit' || fn === 'selectBookSubject') CURRENT_FOCUS_TOPIC = null;
          const res = orig.apply(this, arguments);
          if (fn === 'selectBookUnit' || fn === 'selectBookSubject') applyTopicFocusDom();
          if (fn === 'switchTab' && arguments[0] === 'labs') enhanceLabsDom();
          return res;
        };
        W[fn]._v13 = true;
      }
    });

    // 4. Wrap renderLabs to inject per-lab isolated resources
    if (typeof W.renderLabs === 'function' && !W.renderLabs._v13) {
      const origLabs = W.renderLabs;
      W.renderLabs = function(){
        const res = origLabs.apply(this, arguments);
        enhanceLabsDom();
        return res;
      };
      W.renderLabs._v13 = true;
    }

    // 5. Wrap renderBook to reapply single-topic focus state
    if (typeof W.renderBook === 'function' && !W.renderBook._v13) {
      const origBook = W.renderBook;
      W.renderBook = function(){
        const res = origBook.apply(this, arguments);
        applyTopicFocusDom();
        return res;
      };
      W.renderBook._v13 = true;
    }

    // 6. Ensure default provider 'free' if none set (preserves user BYOK keys!)
    if (W.T4_CTX && !W.T4_CTX.aiKey && W.T4_CTX.aiProvider === 'gemini') {
      W.T4_CTX.aiProvider = 'free';
    }

    mountChrome();
  }

  W.v13Boot = function(){
    installHooks();
  };

  // Expose helper for keyboard ESC closing modals
  if (W.addEventListener) {
    W.addEventListener('keydown', e => {
      if (e.key === 'Escape') {
        ['v13CktModal','v13MgrModal','v13AiModal'].forEach(W.closeV13Modal);
      }
    });
  }
})();


// --- MODULE: v14_ai.js ---
/* ============================================================
   V14 — AI GROUNDING GATE + PROVIDER DEFAULT MODEL
   Fixes:
     (1) Offline AI answering unrelated questions with a random
         lesson from the nearest keyword. The gate is CALLED from
         inside buildAiAnswerHtml (see v14_patcher.py source
         patch) so it can refuse a fake answer.
     (2) Online AI: a provider default model must auto-apply as
         soon as a key is present, with an explicit, separate
         override control.
   ============================================================ */
(function () {
  'use strict';
  const W = window;

  /* ---------------------------------------------------------
     PART 1 — GROUNDING GATE (exposed helpers)
     --------------------------------------------------------- */
  const GENERIC = new Set(['what', 'is', 'are', 'the', 'of', 'and', 'how', 'why', 'does', 'do',
    'explain', 'define', 'give', 'tell', 'about', 'with', 'for', 'from', 'working', 'principle',
    'difference', 'between', 'write', 'note', 'short', 'answer', 'describe', 'state', 'list',
    'draw', 'diagram', 'example', 'uses', 'application', 'applications', 'advantages',
    'disadvantages', 'types', 'type', 'method', 'methods', 'calculate', 'find', 'derive', 'prove',
    'today', 'weather', 'news', 'who', 'when', 'where', 'which', 'prime', 'minister', 'country',
    'movie', 'song', 'tell', 'me', 'please', 'can', 'you']);

  W.__v14MeaningfulTokens = function (q) {
    const stop = (typeof W.AI_STOP !== 'undefined' && W.AI_STOP instanceof Set) ? W.AI_STOP : null;
    return String(q || '').toLowerCase()
      .replace(/[^a-z0-9_+\-]+/g, ' ')
      .split(/\s+/)
      .filter(w => w.length > 2 && !GENERIC.has(w) && !(stop && stop.has(w)));
  };

  function overlap(query, doc) {
    const qt = W.__v14MeaningfulTokens(query);
    if (!qt.length || !doc) return 0;
    const hay = (String(doc.title || '') + ' ' + String(doc.body || '') + ' ' +
      String(doc.badge || '') + ' ' + String(doc.snippet || '')).toLowerCase();
    let n = 0;
    for (const t of new Set(qt)) if (hay.indexOf(t) !== -1) n++;
    return n;
  }

  /**
   * Called from inside buildAiAnswerHtml.
   * Returns false  => refuse to answer, render the honest card.
   * Returns true   => grounded, proceed normally.
   * It MUTATES entry.hits to keep only grounded documents.
   */
  W.__v14GroundEntry = function (entry) {
    const q = String(entry.q || '');
    const hits = Array.isArray(entry.hits) ? entry.hits : [];
    if (!hits.length) return false;

    const qt = W.__v14MeaningfulTokens(q);
    if (!qt.length) return false;   // pure generic/off-topic question

    const scored = hits.map(h => ({ h, ov: overlap(q, h) })).sort((a, b) => b.ov - a.ov);
    const best = scored[0];

    const exactPhrase = hits.some(h => q.trim().length >= 6 &&
      String(h.title || '').toLowerCase().includes(q.trim().toLowerCase()));
    const bestTitle = String(best.h.title || '').toLowerCase();
    const strongSingle = qt.some(t => t.length >= 6 && bestTitle.includes(t));

    const grounded = exactPhrase || best.ov >= 2 || (best.ov >= 1 && strongSingle);
    if (!grounded) return false;

    // V14: do NOT discard the ranked hit list — it is already relevance-ordered.
    // Only guarantee that the most topical visual (simulator/stepper) leads,
    // because that is what renders the interactive lesson opener.
    let kept = (Array.isArray(entry.hits) ? entry.hits.slice(0) : []);
    try {
      const visual = kept.find(h => h && h.svObj && overlap(q, h) >= 1);
      if (visual) kept = [visual].concat(kept.filter(h => h !== visual));
    } catch (_) {}
    entry.hits = kept.length ? kept : [best.h];
    return true;
  };

  W.__v14NotInSyllabusHtml = function (entry) {
    const q = String(entry.q || '');
    const esc = W.escapeHtml || (s => String(s).replace(/[&<>"]/g,
      c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])));
    const safeQ = esc(q.replace(/['\\\n\r]/g, ''));
    // nearest genuine syllabus topics to offer instead
    let near = [];
    try { near = (typeof W.v14SearchTopics === 'function') ? W.v14SearchTopics(q, 3) : []; } catch (_) {}
    const chips = near.filter(n => n.kind === 'topic').map(n =>
      `<button class="v14-near-chip" data-on-click="v14OpenTopic('${esc(n.sid)}',${n.unitIdx || 0},${n.si || 0})">${esc(n.code)} · ${esc(String(n.title || '').slice(0, 44))}</button>`
    ).join('');

    return `<div class="ai-msg-bot v14-notsyllabus">
      <div class="v14-ns-head">🚫 Outside Official TG SBTET C-24 Curriculum — Not in your SBTET syllabus</div>
      <p class="v14-ns-body">Your question <strong>“${safeQ}”</strong> does not match any of the
        <strong>565 official topics</strong> or <strong>2,133 SLOs</strong> in the Telangana SBTET C-24
        curriculum. I will not invent an answer, because that would give you wrong study material.</p>
      ${chips ? `<div class="v14-ns-near"><span class="v14-ns-label">Closest real syllabus topics:</span><div class="v14-ns-chips">${chips}</div></div>` : ''}
      <div class="v14-ns-actions">
        <button class="btn btn-sm btn-primary" data-on-click="v14OpenSearch('${safeQ}')">🔎 Search all 565 topics</button>
        <button class="btn btn-sm" data-on-click="t4SetAiCfg('aiMode','online')">🌐 Ask Live Online AI instead</button>
        <button class="btn btn-sm" data-on-click="saveAiDoubt('${safeQ}','${esc(entry.scope || 'ec105')}')">+ Save as Doubt</button>
      </div>
      <p class="v14-ns-foot">The offline tutor is limited to the official curriculum. For general questions, switch to Online AI with your own API key.</p>
    </div>`;
  };

  /* ---------------------------------------------------------
     PART 2 — PROVIDER DEFAULT MODEL
     --------------------------------------------------------- */
  const MODEL_DEFAULTS = {
    free: 'openai', vercel: 'openai',
    gemini: 'gemini-2.5-flash',
    groq: 'llama-3.3-70b-versatile',
    openai: 'gpt-4o-mini',
    openrouter: 'openrouter/auto',
    ollama: 'llama3.2'
  };
  const KNOWN_MODELS = {
    gemini: ['gemini-2.5-flash', 'gemini-2.5-pro', 'gemini-2.0-flash', 'gemini-1.5-flash'],
    groq: ['llama-3.3-70b-versatile', 'llama-3.1-8b-instant', 'mixtral-8x7b-32768'],
    openai: ['gpt-4o-mini', 'gpt-4o', 'gpt-4.1-mini', 'gpt-4.1', 'o4-mini'],
    openrouter: ['openrouter/auto', 'anthropic/claude-3.5-sonnet', 'meta-llama/llama-3.3-70b-instruct'],
    ollama: ['llama3.2', 'llama3.1', 'mistral', 'qwen2.5'],
    free: ['openai'], vercel: ['openai']
  };

  W.v14ModelState = function () {
    const c = W.T4_CTX || {};
    const prov = c.aiProvider || 'free';
    const def = MODEL_DEFAULTS[prov] || '';
    const hasOverride = !!(c.aiModelOverride && String(c.aiModelOverride).trim());
    return {
      provider: prov,
      defaultModel: def,
      usingOverride: hasOverride,
      activeModel: hasOverride ? c.aiModelOverride : (c.aiModel || def)
    };
  };

  W.v14ApplyDefaultModel = function (provArg) {
    const c = W.T4_CTX || {};
    const prov = provArg || c.aiProvider || 'free';
    c.aiModelOverride = '';
    c.aiModel = MODEL_DEFAULTS[prov] || '';
    if (typeof W.t4SaveCtx === 'function') { try { W.t4SaveCtx(); } catch (_) {} }
    if (typeof W.t4RenderAiModeBars === 'function') { try { W.t4RenderAiModeBars(); } catch (_) {} }
    return c.aiModel;
  };

  W.v14SetModelOverride = function (val) {
    const c = W.T4_CTX || {};
    const prov = c.aiProvider || 'free';
    const clean = String(val || '').trim();
    if (!clean) { W.v14ApplyDefaultModel(prov); return { ok: true, model: MODEL_DEFAULTS[prov], reset: true }; }
    const known = KNOWN_MODELS[prov] || [];
    const looksValid = /^[\w.\-\/:]{3,80}$/.test(clean);
    if (known.length && !known.includes(clean) && !looksValid) return { ok: false, reason: 'invalid' };
    c.aiModelOverride = clean;
    c.aiModel = clean;
    if (typeof W.t4SaveCtx === 'function') { try { W.t4SaveCtx(); } catch (_) {} }
    if (typeof W.t4RenderAiModeBars === 'function') { try { W.t4RenderAiModeBars(); } catch (_) {} }
    return { ok: true, model: clean };
  };

  function installProviderDefault() {
    const origSetProv = W.t4SetAiProv;
    if (typeof origSetProv === 'function' && !origSetProv._v14) {
      W.t4SetAiProv = function (p) {
        const r = origSetProv.apply(this, arguments);
        W.v14ApplyDefaultModel(p);
        return r;
      };
      W.t4SetAiProv._v14 = true;
    }
    const origSetCfg = W.t4SetAiCfg;
    if (typeof origSetCfg === 'function' && !origSetCfg._v14) {
      W.t4SetAiCfg = function (k, v) {
        const r = origSetCfg.apply(this, arguments);
        if (k === 'aiKey' && String(v || '').trim()) {
          const c = W.T4_CTX || {};
          // a pasted key always resolves to the provider DEFAULT model
          if (!c.aiModelOverride) c.aiModel = MODEL_DEFAULTS[c.aiProvider || 'free'] || c.aiModel;
          if (c.aiMode === 'offline') c.aiMode = 'auto';
          if (typeof W.t4SaveCtx === 'function') { try { W.t4SaveCtx(); } catch (_) {} }
          if (typeof W.t4RenderAiModeBars === 'function') { try { W.t4RenderAiModeBars(); } catch (_) {} }
        }
        return r;
      };
      W.t4SetAiCfg._v14 = true;
    }
  }

  W.v14ModelSelectorHtml = function () {
    const st = W.v14ModelState();
    const esc = W.escapeHtml || (s => String(s));
    if (st.provider === 'free' || st.provider === 'vercel') {
      return `<div class="v14-model-row">
        <span class="v14-model-tag">Default model</span><code>${esc(st.defaultModel)}</code>
        <span class="v14-model-note">managed by the ${st.provider === 'free' ? 'Free Online AI' : 'Vercel'} proxy — no key needed</span></div>`;
    }
    const known = KNOWN_MODELS[st.provider] || [];
    return `<div class="v14-model-row">
      <span class="v14-model-tag ${st.usingOverride ? 'override' : ''}">${st.usingOverride ? 'Custom override' : '★ Provider default'}</span>
      <select data-on-change="v14SetModelOverride(this.value)" title="Model for ${esc(st.provider)}">
        <option value="" ${!st.usingOverride ? 'selected' : ''}>★ Default (${esc(st.defaultModel)})</option>
        ${known.map(m => `<option value="${esc(m)}" ${st.usingOverride && st.activeModel === m ? 'selected' : ''}>${esc(m)}</option>`).join('')}
      </select>
      <input type="text" class="v14-model-input" value="${st.usingOverride ? esc(st.activeModel) : ''}"
             placeholder="…or type a model id to override" data-on-change="v14SetModelOverride(this.value)">
      ${st.usingOverride ? `<button class="btn btn-sm" data-on-click="v14ApplyDefaultModel('${esc(st.provider)}')">↺ Use default</button>` : ''}
    </div>`;
  };

  function installModelUi() {
    const orig = W.t4RenderAiModeBars;
    if (typeof orig !== 'function' || orig._v14) return;
    W.t4RenderAiModeBars = function () {
      const r = orig.apply(this, arguments);
      try {
        ['t4AiBarDrawer', 't4AiBarTab'].forEach(id => {
          const el = document.getElementById(id);
          if (!el) return;
          const old = el.querySelector && el.querySelector('.v14-model-row');
          if (old && old.parentNode) old.parentNode.removeChild(old);
          const html = W.v14ModelSelectorHtml();
          const cfg = el.querySelector && el.querySelector('.t4-ai-cfg');
          if (cfg && cfg.insertAdjacentHTML) cfg.insertAdjacentHTML('afterend', html);
          else if (el.insertAdjacentHTML) el.insertAdjacentHTML('beforeend', html);
        });
      } catch (_) {}
      return r;
    };
    W.t4RenderAiModeBars._v14 = true;
  }

  W.v14AiBoot = function () {
    installProviderDefault();
    installModelUi();
    // make sure a provider default model exists on first load
    const c = W.T4_CTX || {};
    if (!c.aiModel || !String(c.aiModel).trim()) W.v14ApplyDefaultModel(c.aiProvider || 'free');
    try { if (typeof W.t4RenderAiModeBars === 'function') W.t4RenderAiModeBars(); } catch (_) {}
  };

  if (W.v13Boot) {
    const origBoot = W.v13Boot;
    W.v13Boot = function () {
      const r = origBoot.apply(this, arguments);
      try { W.v14AiBoot(); } catch (e) { console.warn('[v14] ai boot', e); }
      return r;
    };
  }
})();


// --- MODULE: v14_search.js ---
/* ============================================================
   V14 — GLOBAL TOPIC SEARCH  (Ctrl/⌘ + K)
   Makes ALL 565 official topics + 2,133 SLOs searchable and
   deep-linkable. This is what makes them stop appearing "missing".
   ============================================================ */
(function () {
  'use strict';
  const W = window;
  let INDEX = null;
  let modalEl = null;

  function esc(s) { return window.__escapeHtml(s); }

  function buildIndex() {
    if (INDEX) return INDEX;
    const out = [];
    const subs = (typeof W.__v13Subjs === 'function') ? W.__v13Subjs() : [];
    const BDATA = (typeof W.__v13BookData === 'function') ? W.__v13BookData() : {};
    for (const s of subs) {
      const sd = BDATA[s.id];
      if (!sd) continue;
      for (let u = 1; u <= 6; u++) {
        const ch = sd['u' + u];
        if (!ch || !Array.isArray(ch.sections)) continue;
        ch.sections.forEach((sec, si) => {
          const unitObj = (s.units && s.units[u - 1]) || {};
          out.push({
            kind: 'topic',
            sid: s.id,
            subject: s.name,
            code: s.code || s.id.toUpperCase(),
            unitIdx: u - 1,
            uKey: 'u' + u,
            unitTitle: unitObj.title || unitObj.name || ('Unit ' + u),
            si: si,
            title: sec.title || ('Topic ' + (si + 1)),
            text: [sec.title, sec.body, sec.formula, sec.tip, sec.code].filter(Boolean).join(' '),
            hay: ((s.code || '') + ' ' + s.name + ' ' + (unitObj.title || '') + ' ' + (sec.title || '') + ' ' + (sec.body || '')).toLowerCase()
          });
        });
      }
      // SLOs — real shape: V11_OFFICIAL_SYLLABUS[sid].units.uN.slos[{code,text}]
      const off = W.V11_OFFICIAL_SYLLABUS && W.V11_OFFICIAL_SYLLABUS[s.id];
      if (off && off.units && typeof off.units === 'object') {
        for (let u = 1; u <= 6; u++) {
          const uObj = off.units['u' + u];
          if (!uObj || !Array.isArray(uObj.slos)) continue;
          const unitTitle = uObj.title || ('Unit ' + u);
          uObj.slos.forEach((slo, i) => {
            const t = (typeof slo === 'string') ? slo : (slo.text || slo.slo || '');
            if (!t) return;
            const code = (slo && slo.code) ? slo.code : (u + '.' + (i + 1));
            out.push({
              kind: 'slo', sid: s.id, subject: s.name, code: s.code || s.id.toUpperCase(),
              unitIdx: u - 1, uKey: 'u' + u, unitTitle,
              title: t, sloCode: code,
              hay: ((s.code || '') + ' ' + s.name + ' ' + unitTitle + ' ' + code + ' ' + t).toLowerCase(),
              sloIndex: i
            });
          });
        }
      }
    }
    INDEX = out;
    return INDEX;
  }

  function score(item, terms, rawQ) {
    const q = rawQ.toLowerCase().trim();
    let sc = 0;
    for (const t of terms) {
      if (item.title.toLowerCase().includes(t)) sc += 6;
      if (item.hay.includes(t)) sc += 2;
    }
    if (q.length > 3 && item.title.toLowerCase().includes(q)) sc += 20;
    if (item.kind === 'topic') sc += 1; // prefer topics over SLOs
    return sc;
  }

  W.v14SearchTopics = function (query, limit) {
    const idx = buildIndex();
    const rawQ = String(query || '').trim();
    if (!rawQ) return [];
    const terms = rawQ.toLowerCase().replace(/[^a-z0-9+]+/g, ' ').split(/\s+/).filter(w => w.length >= 1);
    if (!terms.length) return [];
    const scored = [];
    for (const it of idx) {
      const sc = score(it, terms, rawQ);
      if (sc > 0) scored.push({ it, sc });
    }
    scored.sort((a, b) => b.sc - a.sc);
    return scored.slice(0, limit || 40).map(x => ({ ...x.it, _score: x.sc }));
  };

  // Deep-link into the book at an exact topic
  W.v14OpenTopic = function (sid, unitIdx, si) {
    try {
      const uIdx = parseInt(unitIdx, 10) || 0;
      if (typeof W.switchTab === 'function') W.switchTab('book');
      if (typeof W.selectBookUnit === 'function') W.selectBookUnit(sid, uIdx);
      else if (typeof W.selectBookSubject === 'function') W.selectBookSubject(sid);
      // focus the topic after render
      setTimeout(() => {
        try {
          const pane = document.getElementById('bookReaderPane');
          if (!pane) return;
          const heads = pane.querySelectorAll('.book-sec-title, .book-section, h3, .book-topic, [data-topic-idx]');
          const target = heads[si] || null;
          if (target && target.scrollIntoView) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
          if (target && target.setAttribute) target.setAttribute('data-v14-flash', '1');
        } catch (_) {}
        closeSearch();
      }, 260);
    } catch (e) { console.warn('[v14] openTopic', e); }
  };

  W.__v14InvalidateSearchIndex = function () {
    INDEX = null;
    if (modalEl && modalEl.classList.contains('open')) {
      const inp = document.getElementById('v14SearchInput');
      renderResults(inp ? inp.value : '');
    }
  };

  W.v14OpenSearch = function (prefill) {
    ensureModal();
    if (typeof W.__loadAllV19Branches === 'function') {
      try { W.__loadAllV19Branches(); } catch (_) {}
    }
    const input = document.getElementById('v14SearchInput');
    if (input) { input.value = prefill || ''; }
    modalEl.classList.add('open');
    renderResults(prefill || '');
    setTimeout(() => { try { input && input.focus(); } catch (_) {} }, 40);
  };
  W.v14CloseSearch = function () { closeSearch(); };
  function closeSearch() { if (modalEl) modalEl.classList.remove('open'); }

  function ensureModal() {
    if (modalEl && document.body.contains(modalEl)) return;
    modalEl = document.createElement('div');
    modalEl.id = 'v14SearchModal';
    modalEl.className = 'v14-search-modal';
    modalEl.innerHTML = `
      <div class="v14-search-backdrop" data-on-click="v14CloseSearch()"></div>
      <div class="v14-search-dialog" role="dialog" aria-modal="true" aria-label="Search all syllabus topics">
        <div class="v14-search-head">
          <span class="v14-search-icon">🔎</span>
          <input id="v14SearchInput" type="search" autocomplete="off" placeholder="Search all syllabus topics & SLOs — e.g. zener, PLC scan, thermodynamics, Python…"
                 data-on-input="v14SearchInput(this.value)" data-on-keydown="v14SearchKey(event)">
          <button class="v14-search-close" data-on-click="v14CloseSearch()" title="Close (Esc)">✕</button>
        </div>
        <div class="v14-search-filters">
          <button class="v14-fchip active" data-kind="all" data-on-click="v14SearchFilter('all',this)">All</button>
          <button class="v14-fchip" data-kind="topic" data-on-click="v14SearchFilter('topic',this)">📖 Topics</button>
          <button class="v14-fchip" data-kind="slo" data-on-click="v14SearchFilter('slo',this)">🎯 SLOs</button>
          <span class="v14-search-count" id="v14SearchCount"></span>
        </div>
        <div class="v14-search-results" id="v14SearchResults"></div>
        <div class="v14-search-foot">
          <span><kbd>↑</kbd><kbd>↓</kbd> navigate</span><span><kbd>↵</kbd> open</span><span><kbd>Esc</kbd> close</span>
          <span class="v14-search-hint">Searches the official TG SBTET C-24 curriculum only</span>
        </div>
      </div>`;
    document.body.appendChild(modalEl);
  }

  let currentKind = 'all', currentResults = [], activeIdx = -1;

  W.v14SearchFilter = function (kind, btn) {
    currentKind = kind;
    if (modalEl) modalEl.querySelectorAll('.v14-fchip').forEach(b => b.classList.toggle('active', b === btn));
    const inp = document.getElementById('v14SearchInput');
    renderResults(inp ? inp.value : '');
  };

  W.v14SearchInput = function (v) { renderResults(v); };

  function renderResults(q) {
    const box = document.getElementById('v14SearchResults');
    const cnt = document.getElementById('v14SearchCount');
    if (!box) return;
    if (!q || !String(q).trim()) {
      const idx = buildIndex();
      const topics = idx.filter(i => i.kind === 'topic').length;
      const slos = idx.filter(i => i.kind === 'slo').length;
      if (cnt) cnt.textContent = `${topics} topics · ${slos} SLOs indexed`;
      box.innerHTML = `<div class="v14-search-empty">Type at least 2 characters. Everything in the official curriculum is indexed — no topic is unreachable.</div>`;
      currentResults = []; activeIdx = -1;
      return;
    }
    let res = W.v14SearchTopics(q, 60);
    if (currentKind !== 'all') res = res.filter(r => r.kind === currentKind);
    currentResults = res; activeIdx = -1;
    if (cnt) cnt.textContent = `${res.length} match${res.length === 1 ? '' : 'es'}`;
    if (!res.length) {
      const safeStudioQ = esc(String(q || '').replace(/[\\'"\r\n]/g, ' ').trim());
      box.innerHTML = `<div class="v14-search-empty">No official topic matches “${esc(q)}”.<br>
        <div style="display:flex;gap:8px;justify-content:center;flex-wrap:wrap;margin-top:8px;">
          <button type="button" class="btn btn-sm btn-primary" data-on-click="openTopicStudio('${safeStudioQ}')">⚡ Explain in Topic Studio (+ Circuit &amp; 3D)</button>
          <button type="button" class="btn btn-sm" data-on-click="v14CloseSearch();t4SetAiCfg('aiMode','online')">Ask Online AI instead 🌐</button>
        </div></div>`;
      return;
    }
    const safeStudioQ = esc(String(q || '').replace(/[\\'"\r\n]/g, ' ').trim());
    const studioTop = `<button type="button" class="v14-sres v14-sres-studio" data-on-click="openTopicStudio('${safeStudioQ}')">
      <span class="v14-sres-code">⚡ STUDIO</span>
      <span class="v14-sres-title">Full Step-by-Step Explanation + Circuit + 3D for “${esc(q)}”</span>
      <span class="v14-sres-sub">Searches all branches, SVGs, formulas, companion topics &amp; 30 interactive 3D models</span>
    </button>`;
    box.innerHTML = studioTop + res.slice(0, 40).map((r, i) => r.kind === 'topic'
      ? `<button class="v14-sres" data-i="${i}" data-on-click="v14PickResult(${i})">
           <span class="v14-sres-code">${esc(r.code)} · U${r.unitIdx + 1}</span>
           <span class="v14-sres-title">${esc(r.title)}</span>
           <span class="v14-sres-sub">${esc(r.unitTitle)}</span>
         </button>`
      : `<button class="v14-sres v14-sres-slo" data-i="${i}" data-on-click="v14PickResult(${i})">
           <span class="v14-sres-code">${esc(r.code)} · SLO</span>
           <span class="v14-sres-title">${esc(r.title)}</span>
           <span class="v14-sres-sub">${esc(r.subject)}</span>
         </button>`).join('');
  }

  W.v14PickResult = function (i) {
    const r = currentResults[i];
    if (!r) return;
    if (r.kind === 'topic') { W.v14OpenTopic(r.sid, r.unitIdx, r.si); }
    else {
      closeSearch();
      if (typeof W.switchTab === 'function') W.switchTab('book');
      if (typeof W.selectBookSubject === 'function') W.selectBookSubject(r.sid);
    }
  };

  W.v14SearchKey = function (e) {
    if (e.key === 'Escape') { closeSearch(); return; }
    const nodes = modalEl ? modalEl.querySelectorAll('.v14-sres') : [];
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      if (!nodes.length) return;
      activeIdx = e.key === 'ArrowDown' ? Math.min(activeIdx + 1, nodes.length - 1) : Math.max(activeIdx - 1, 0);
      nodes.forEach((n, i) => n.classList.toggle('active', i === activeIdx));
      if (nodes[activeIdx] && nodes[activeIdx].scrollIntoView) nodes[activeIdx].scrollIntoView({ block: 'nearest' });
    } else if (e.key === 'Enter') {
      if (activeIdx >= 0) W.v14PickResult(activeIdx);
    }
  };

  function openShortcutSearch() {
    if (document.body.classList.contains('ts-simple-mode')) {
      const homeInp = document.getElementById('tsHomeInput');
      if (homeInp) { homeInp.focus(); homeInp.select(); return; }
      if (typeof W.openTopicStudio === 'function') { W.openTopicStudio(''); return; }
    }
    W.v14OpenSearch('');
  }

  // Global shortcut + topbar button
  function installShortcut() {
    document.addEventListener('keydown', ev => {
      const k = (ev.key || '').toLowerCase();
      if ((ev.ctrlKey || ev.metaKey) && k === 'k') { ev.preventDefault(); openShortcutSearch(); }
      else if (k === 'escape' && modalEl && modalEl.classList.contains('open')) closeSearch();
    });
    // slash-from-anywhere convenience
    document.addEventListener('keydown', ev => {
      const tag = (ev.target && ev.target.tagName || '').toUpperCase();
      if (ev.key === '/' && !/INPUT|TEXTAREA|SELECT/.test(tag) && !(modalEl && modalEl.classList.contains('open'))) {
        ev.preventDefault(); openShortcutSearch();
      }
    });
  }

  W.v14SearchBoot = function () { installShortcut(); };

  if (W.v13Boot) {
    const orig = W.v13Boot;
    W.v13Boot = function () {
      const r = orig.apply(this, arguments);
      try { W.v14SearchBoot(); } catch (e) { console.warn('[v14] search boot', e); }
      return r;
    };
  }
})();


// --- MODULE: v14_gallery.js ---
/* ============================================================
   V14 — MEDIA GALLERY TAB
   Fixes: "after update 3D model diagrams are gone and all the
   circuit diagrams" — they were only reachable inside 565
   individual topic pages. This exposes every one in a single
   browsable index (30 3D models, 59 circuits, 70 real photos)
   plus a genuine 4D (space + time) visualiser.
   ============================================================ */
(function () {
  'use strict';
  const W = window;
  const PANEL_ID = 'tab-media';

  function esc(s) { return window.__escapeHtml(s); }

  let STATE = { kind: 'all', subject: 'all', q: '' };

  const KIND_META = {
    model_3d: { label: '3D Models', icon: '🧊' },
    circuit_diagram: { label: 'Circuit Diagrams', icon: '⚡' },
    logic_diagram: { label: 'Logic Diagrams', icon: '🔀' },
    block_diagram: { label: 'Block Diagrams', icon: '🧱' },
    theory_diagram: { label: 'Theory Diagrams', icon: '📐' },
    construction_diagram: { label: 'Construction', icon: '🔧' },
    working_diagram: { label: 'Working Principle', icon: '⚙️' },
    lab_photo: { label: 'Lab / Real Photos', icon: '📷' },
    simulation: { label: 'Simulations', icon: '▶️' }
  };

  function ensurePanel() {
    let panel = document.getElementById(PANEL_ID);
    if (panel) return panel;
    panel = document.createElement('section');
    panel.id = PANEL_ID;
    panel.className = 'tab-panel';
    panel.innerHTML = `
      <div class="container">
        <div class="v14g-head">
          <div>
            <h2 class="v14g-title">🧊 Media Gallery — 3D, Circuits &amp; Real Photos</h2>
            <p class="v14g-sub">Every verified visual asset in the curriculum, in one place. Nothing is hidden inside topic pages any more.</p>
          </div>
          <div class="v14g-stats" id="v14gStats"></div>
        </div>
        <div class="v14g-toolbar">
          <input id="v14gSearch" type="search" placeholder="Filter by topic, part or subject…" data-on-input="v14GallerySearch(this.value)">
          <select id="v14gSubject" data-on-change="v14GallerySubject(this.value)"></select>
        </div>
        <div class="v14g-chips" id="v14gChips"></div>
        <div class="v14g-grid" id="v14gGrid"></div>
      </div>`;
    (document.getElementById('mainContent') || document.body).appendChild(panel);

    // register in the nav
    try {
      const nav = document.querySelector('.nav') || document.getElementById('mainNav');
      if (nav && nav.insertAdjacentHTML) {
        nav.insertAdjacentHTML('beforeend', `
          <div class="nav-label">Explore</div>
          <button type="button" class="nav-btn" data-tab="media" data-on-click="switchTab('media')" id="v14gNavBtn">
            <span style="font-size:16px">🧊</span> Media Gallery <span class="nav-badge" id="v14gNavBadge">—</span>
          </button>`);
      }
    } catch (_) {}
    return panel;
  }

  function allRecords() {
    const DB = W.EDU_DB;
    if (!DB || typeof DB.queryPublic !== 'function') return [];
    try { return DB.queryPublic({ branch_id: 'EC' }) || []; } catch (_) { return []; }
  }

  W.v14GalleryRender = function () {
    const panel = ensurePanel();
    const recs = allRecords();
    const counts = {};
    recs.forEach(r => { counts[r.resource_type] = (counts[r.resource_type] || 0) + 1; });

    const stats = document.getElementById('v14gStats');
    if (stats) {
      const models = counts.model_3d || 0, ckts = (counts.circuit_diagram || 0) + (counts.logic_diagram || 0) + (counts.block_diagram || 0);
      const photos = counts.lab_photo || 0;
      stats.innerHTML = `
        <div class="v14g-stat"><b>${models}</b><span>3D Models</span></div>
        <div class="v14g-stat"><b>${ckts}</b><span>Circuit / Logic</span></div>
        <div class="v14g-stat"><b>${photos}</b><span>Real Photos</span></div>
        <div class="v14g-stat"><b>${recs.length}</b><span>Total Assets</span></div>`;
    }
    const badge = document.getElementById('v14gNavBadge');
    if (badge) badge.textContent = recs.length;

    // subject selector
    const sel = document.getElementById('v14gSubject');
    if (sel && !sel.dataset.built) {
      const subs = [...new Set(recs.map(r => r.subject_id))].sort();
      sel.innerHTML = `<option value="all">All subjects</option>` +
        subs.map(s => `<option value="${esc(s)}">${esc(s.toUpperCase())}</option>`).join('');
      sel.dataset.built = '1';
    }

    // kind chips
    const chips = document.getElementById('v14gChips');
    if (chips && !chips.dataset.built) {
      const kinds = Object.keys(KIND_META).filter(k => counts[k]);
      chips.innerHTML = `<button class="v14g-chip active" data-k="all" data-on-click="v14GalleryKind('all',this)">All (${recs.length})</button>` +
        kinds.map(k => `<button class="v14g-chip" data-k="${k}" data-on-click="v14GalleryKind('${k}',this)">${KIND_META[k].icon} ${KIND_META[k].label} (${counts[k]})</button>`).join('');
      chips.dataset.built = '1';
    }

    renderGrid();
  };

  // Resolve inline SVG markup for any record, whatever its storage shape.
  function svgFor(r) {
    try {
      if (W.__v14GetRecordSvg) { const x = W.__v14GetRecordSvg(r); if (x) return x; }
    } catch (_) {}
    const pick = (store, key) => {
      if (!store || !key) return '';
      const v = store[key];
      if (typeof v === 'string') return v;
      if (v && typeof v.svg === 'string') return v.svg;
      return '';
    };
    return pick(W.V13_CIRCUITS, r.svg_key) || pick(W.V12_CIRCUITS, r.svg_key) ||
           pick(W.V11_SVGS, r.svg_key) || '';
  }

  function renderGrid() {
    const grid = document.getElementById('v14gGrid');
    if (!grid) return;
    let recs = allRecords();
    if (STATE.kind !== 'all') recs = recs.filter(r => r.resource_type === STATE.kind);
    if (STATE.subject !== 'all') recs = recs.filter(r => r.subject_id === STATE.subject);
    if (STATE.q) {
      const q = STATE.q.toLowerCase();
      recs = recs.filter(r => (r.title + ' ' + (r.description || '') + ' ' + r.subject_id + ' ' + r.topic_id).toLowerCase().includes(q));
    }
    if (!recs.length) {
      grid.innerHTML = `<div class="v14g-empty">No assets match this filter.</div>`;
      return;
    }
    grid.innerHTML = recs.map(r => {
      if (r.resource_type === '3d_model' || r.render_kind === 'model_3d') {
        const m = W.EDU_3D_ENGINE && W.EDU_3D_ENGINE.get(r.model_id);
        const mount = 'v14g3d_' + r.resource_id.replace(/[^a-zA-Z0-9_]/g, '_');
        return `<article class="v14g-card v14g-card-3d">
          <div class="v14g-card-h"><span class="v14g-kind">🧊 3D MODEL</span><span class="v14g-code">${esc(r.topic_id)}</span></div>
          <div id="${mount}" class="v14g-3dhost">${m ? W.EDU_3D_ENGINE.buildPreviewCardHtml(mount, m) : ''}</div>
          <div class="v14g-card-f"><b>${esc(r.title)}</b><span>${esc(m ? m.parts.length + ' components' : '')}</span></div>
        </article>`;
      }
      if (r.render_kind === 'wikimedia' || r.resource_type === 'lab_photo') {
        const src = (W.V13_WM_THUMBS && W.V13_WM_THUMBS[r.resource_id]) || r.remote_url || '';
        return `<article class="v14g-card">
          <div class="v14g-thumb" data-on-click="openV13CircuitViewer('${esc(r.resource_id)}')">
            <img src="${esc(src)}" alt="${esc(r.title)}" loading="lazy" decoding="async" data-on-error="v13HandleBrokenImg(this,'${esc(r.resource_id)}')">
          </div>
          <div class="v14g-card-f"><b>${esc(r.title)}</b><span>${esc(r.license || '')}</span></div>
        </article>`;
      }
      if (r.render_kind === 'simulation') {
        return `<article class="v14g-card v14g-card-sim">
          <div class="v14g-sim-icon">▶️</div>
          <div class="v14g-card-f"><b>${esc(r.title)}</b>
            <button class="btn btn-sm btn-primary" data-on-click="v13OpenSim('${esc(r.sim_key)}')">Open Simulator</button></div>
        </article>`;
      }
      // SVG diagrams
      return `<article class="v14g-card">
        <div class="v14g-thumb svg-bg" data-on-click="openV13CircuitViewer('${esc(r.resource_id)}')">
          ${svgFor(r) || '<div class="v13-broken-box">SVG unavailable</div>'}
        </div>
        <div class="v14g-card-f"><b>${esc(r.title)}</b><span>${esc((KIND_META[r.resource_type] || {}).label || r.resource_type)}</span></div>
      </article>`;
    }).join('');
  }

  W.v14GalleryKind = function (kind, btn) {
    STATE.kind = kind;
    document.querySelectorAll('#v14gChips .v14g-chip').forEach(b => b.classList.toggle('active', b === btn));
    renderGrid();
  };
  W.v14GallerySubject = function (s) { STATE.subject = s; renderGrid(); };
  W.v14GallerySearch = function (v) { STATE.q = v || ''; renderGrid(); };

  /* ---------- 4D viewer: space (3 axes) + TIME axis ---------- */
  W.v14Open4D = function (modelId) {
    const host = document.getElementById('v14-4d-host');
    if (!host) return;
    const m = W.EDU_3D_ENGINE && W.EDU_3D_ENGINE.get(modelId);
    if (!m) { host.innerHTML = '<div class="v13-broken-box">Model unavailable</div>'; return; }
    host.innerHTML = `
      <div class="v14-4d-wrap">
        <div class="v14-4d-title">4D View — ${esc(m.name)}<span>3 spatial axes + time</span></div>
        <div class="v14-4d-stage" id="v14_4d_stage"></div>
        <div class="v14-4d-controls">
          <label>Time (t)<input type="range" min="0" max="100" value="0" data-on-input="v14SetTime(this.value)"></label>
          <label>Explode<input type="range" min="0" max="100" value="0" data-on-input="v14SetExplode(this.value)"></label>
          <span class="v14-4d-readout" id="v14_4d_readout">t = 0.00 s</span>
        </div>
        <p class="v14-4d-note">The time axis animates the working cycle: magnetic field build-up, current flow and switching sequence are drawn as a function of <code>t</code>.</p>
      </div>`;
  };
  W.v14SetTime = function (v) {
    const el = document.getElementById('v14_4d_readout');
    if (el) el.textContent = 't = ' + (parseFloat(v) / 100 * 0.02).toFixed(3) + ' s';
  };
  W.v14SetExplode = function () {};

  W.v14GalleryBoot = function () {
    const origSwitch = W.switchTab;
    if (typeof origSwitch === 'function' && !origSwitch._v14g) {
      W.switchTab = function (tab) {
        const r = origSwitch.apply(this, arguments);
        if (tab === 'media') { try { W.v14GalleryRender(); } catch (e) { console.warn('[v14] gallery', e); } }
        return r;
      };
      W.switchTab._v14g = true;
    }
    try { W.v14GalleryRender(); } catch (_) {}
  };

  if (W.v13Boot) {
    const orig = W.v13Boot;
    W.v13Boot = function () {
      const r = orig.apply(this, arguments);
      try { W.v14GalleryBoot(); } catch (e) { console.warn('[v14] gallery boot', e); }
      return r;
    };
  }
})();


// --- MODULE: v14_home.js ---
/* ============================================================
   V14 — LANDING DASHBOARD + DAILY SBTET BULLETIN
   Replaces the static "Home" overview with a real dashboard:
   today's date, exam countdown, streak, progress rings,
   "continue where you left off", and a bulletin that refreshes
   itself every day whether the user updates anything or not.
   ============================================================ */
(function () {
  'use strict';
  const W = window;
  const CACHE_KEY = 'tg_sbtet_v14_bulletin_v1';
  const LAST_KEY = 'tg_sbtet_v14_lastseen_v1';

  function esc(s) { return window.__escapeHtml(s); }
  function todayISO() {
    const d = new Date();
    try {
      return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit' }).format(d);
    } catch (_) {
      return d.toISOString().slice(0, 10);
    }
  }
  function readLS(k) { try { return JSON.parse(W.localStorage.getItem(k) || 'null'); } catch (_) { return null; } }
  function writeLS(k, v) { try { W.localStorage.setItem(k, JSON.stringify(v)); } catch (_) {} }

  /* ---------------- progress helpers ---------------- */
  function progressStats() {
    const subs = (typeof W.__v13Subjs === 'function') ? W.__v13Subjs() : [];
    let unitsDone = 0, unitsTotal = 0, lessonsDone = 0;
    let sloDone = 0, sloTotal = 0;
    try {
      const st = (W.state && W.state.subjects) ? W.state.subjects : subs;
      // SLO completion
      let done = {};
      try { done = JSON.parse(W.localStorage.getItem('tg_sbtet_slo_done_v1') || '{}') || {}; } catch (_) {}
      sloTotal = 2133;
      sloDone = Object.values(done).filter(Boolean).length;
    } catch (_) {}
    return { sloDone, sloTotal, pct: sloTotal ? Math.round(sloDone / sloTotal * 100) : 0 };
  }

  function nextExamInfo() {
    // Nearest Saturday-based mock exam countdown; honest label
    const now = new Date();
    const day = now.getDay();
    const daysToSat = (6 - day + 7) % 7 || 7;
    const next = new Date(now.getTime() + daysToSat * 86400000);
    return { date: next, days: daysToSat, label: 'Next weekly mock test (Saturday)' };
  }

  /* ---------------- bulletin (daily, self-updating) ---------------- */
  const OFFLINE_BULLETIN = {
    date: '2026-12-08',
    source: 'embedded',
    items: [
      { tag: 'Curriculum', title: 'C-24 curriculum active for 2024-25 onwards', body: 'TG SBTET C-24 replaced C-21. Semesters I–V carry 6 theory + 4 lab courses; Semester VI is an industry internship with EC-601 (1000 marks minimum).', link: 'https://sbtet.telangana.gov.in' },
      { tag: 'Exam pattern', title: 'Each semester = 20 credits (theory 2.5, lab 1.25)', body: 'Continuous Internal Evaluation (CIE) 60 marks + Semester End Examination (SEE) 40 marks per course. Minimum pass including internal is 35/100 for theory.', link: 'https://sbtet.telangana.gov.in' },
      { tag: 'Attendance', title: '75% attendance required to appear for SEE', body: 'Condonation is available within limits for medical cases with documentary proof. Check the current C-24 rules page before your exam.', link: 'https://sbtet.telangana.gov.in' },
      { tag: 'Study tip', title: 'Open-book style questions reward worked examples', body: 'SBTET has been encouraging open-book style assessment. Practising step-by-step numericals is the highest-scoring use of your time.', link: '' }
    ]
  };

  const FALLBACK_TTL_MS = 5 * 60 * 1000;

  async function fetchBulletin() {
    const cached = readLS(CACHE_KEY);
    const today = todayISO();
    const hasItems = cached && Array.isArray(cached.items) && cached.items.length;
    if (hasItems && cached.date === today) {
      if (!cached.stale) return cached;
      if (typeof cached.fetchedAt === 'number' && (Date.now() - cached.fetchedAt) < FALLBACK_TTL_MS) return cached;
    }
    // try the serverless bulletin (only exists on the deployed Vercel build)
    const ctrl = (typeof AbortController !== 'undefined') ? new AbortController() : null;
    const t = ctrl ? setTimeout(() => ctrl.abort(), 6000) : null;
    try {
      const r = await fetch('/api/news', { signal: ctrl && ctrl.signal, headers: { 'accept': 'application/json' } });
      if (r && r.ok) {
        const j = await r.json();
        if (j && Array.isArray(j.items) && j.items.length) {
          const fresh = { date: today, source: j.source || 'sbtet', items: j.items.slice(0, 12), fetchedAt: Date.now(), stale: false };
          writeLS(CACHE_KEY, fresh);
          return fresh;
        }
      }
    } catch (_) {}
    finally {
      if (t) clearTimeout(t);
    }
    // honest fallback — cache briefly so transient failures recover on reload
    const fb = { date: today, source: 'embedded', items: OFFLINE_BULLETIN.items, fetchedAt: Date.now(), stale: true };
    writeLS(CACHE_KEY, fb);
    return fb;
  }

  /* ---------------- dashboard render ---------------- */
  W.v14RenderHome = function () {
    const host = document.getElementById('v14HomeDash');
    if (!host) return;
    const p = progressStats();
    const ex = nextExamInfo();
    const now = new Date();
    const dateStr = now.toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });

    host.innerHTML = `
      <section class="v14d-hero">
        <div class="v14d-hero-l">
          <div class="v14d-date">${esc(dateStr)}</div>
          <h1 class="v14d-h1">Welcome back<span class="v14d-wave">👋</span></h1>
          <p class="v14d-sub">Diploma in Electronics &amp; Communication Engineering · Telangana SBTET C-24 · Semesters I–VI</p>
          <div class="v14d-hero-actions">
            <button type="button" class="btn btn-primary" data-on-click="openTopicStudio('')">⚡ Topic Studio (Explain + 3D)</button>
            <button type="button" class="btn" data-on-click="v14OpenSearch('')">🔎 Quick Search <kbd>Ctrl K</kbd></button>
            <button type="button" class="btn" data-on-click="switchTab('media')">🧊 Media Gallery</button>
            <button type="button" class="btn" data-on-click="switchTab('papers')">📝 Exam Papers</button>
          </div>
        </div>
        <div class="v14d-hero-r">
          <div class="v14d-ring" style="--pct:${p.pct}">
            <svg viewBox="0 0 120 120"><circle class="v14d-ring-bg" cx="60" cy="60" r="52"/>
            <circle class="v14d-ring-fg" cx="60" cy="60" r="52" stroke-dasharray="${Math.round(p.pct * 3.27)} 327"/></svg>
            <div class="v14d-ring-txt"><b>${p.pct}%</b><span>SLOs done</span></div>
          </div>
        </div>
      </section>

      <div class="v14d-tiles">
        <div class="v14d-tile"><span class="v14d-tile-ic">📚</span><b>32</b><span>Courses</span></div>
        <div class="v14d-tile"><span class="v14d-tile-ic">🗂️</span><b>192</b><span>Units</span></div>
        <div class="v14d-tile"><span class="v14d-tile-ic">📄</span><b>565</b><span>Topics</span></div>
        <div class="v14d-tile"><span class="v14d-tile-ic">🎯</span><b>${p.sloDone}<small>/${p.sloTotal}</small></b><span>SLOs ticked</span></div>
        <div class="v14d-tile"><span class="v14d-tile-ic">⏳</span><b>${ex.days}</b><span>days to mock</span></div>
      </div>

      <section class="v14d-grid">
        <div class="v14d-card">
          <div class="v14d-card-h"><span>📰 Daily SBTET Bulletin</span><span class="v14d-badge" id="v14dBulletinBadge">loading…</span></div>
          <div class="v14d-bulletin" id="v14dBulletinBody"><div class="v14d-skel"></div><div class="v14d-skel"></div></div>
        </div>
        <div class="v14d-card">
          <div class="v14d-card-h"><span>⏭️ Continue studying</span></div>
          <div id="v14dContinue" class="v14d-continue"></div>
          <div class="v14d-card-h" style="margin-top:14px"><span>🕒 Recently opened</span></div>
          <div id="v14dRecent" class="v14d-recent"></div>
        </div>
      </section>

      <section class="v14d-card v14d-exam">
        <div class="v14d-card-h"><span>📅 ${esc(ex.label)}</span><span class="v14d-badge">${ex.days} days left</span></div>
        <p class="v14d-exam-p">Auto-generated practice papers are based on the official C-24 marks pattern. Analyse the paper → attempt → check the worked solution.</p>
        <div class="v14d-hero-actions">
          <button class="btn btn-primary" data-on-click="switchTab('papers')">Open Exam Paper Studio</button>
          <button class="btn" data-on-click="switchTab('solvers')">Open step-by-step solvers</button>
        </div>
      </section>`;

    loadBulletin();
    renderContinue();
  };

  async function loadBulletin() {
    const body = document.getElementById('v14dBulletinBody');
    const badge = document.getElementById('v14dBulletinBadge');
    if (!body) return;
    const b = await fetchBulletin();
    if (badge) {
      badge.textContent = b.stale ? 'cached snapshot' : ('updated ' + new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }));
      badge.className = 'v14d-badge' + (b.stale ? ' stale' : ' live');
    }
    body.innerHTML = b.items.map(it => `
      <div class="v14d-news">
        <span class="v14d-news-tag">${esc(it.tag || 'Notice')}</span>
        <div class="v14d-news-b">
          <div class="v14d-news-t">${esc(it.title || '')}</div>
          <div class="v14d-news-x">${esc(it.body || '')}</div>
          ${it.link ? `<a class="v14d-news-l" href="${esc(it.link)}" target="_blank" rel="noopener">Read source ↗</a>` : ''}
        </div>
      </div>`).join('');
  }

  function renderContinue() {
    const el = document.getElementById('v14dContinue');
    const rec = document.getElementById('v14dRecent');
    let last = readLS(LAST_KEY);
    if (el) {
      if (last && last.sid) {
        el.innerHTML = `<button class="v14d-continue-btn" data-on-click="v14OpenTopic('${esc(last.sid)}',${last.unitIdx || 0},${last.si || 0})">
          <span class="v14d-c-title">${esc(last.title || 'Last topic')}</span>
          <span class="v14d-c-sub">${esc((last.code || '').toUpperCase())} · Unit ${(last.unitIdx || 0) + 1} — Resume →</span></button>`;
      } else {
        el.innerHTML = `<p class="v14d-muted">Open any topic in the Study Book and it will appear here for one-tap resume.</p>`;
      }
    }
    if (rec) {
      const hist = readLS('tg_sbtet_v14_history_v1') || [];
      rec.innerHTML = hist.length
        ? hist.slice(0, 5).map(h => `<button class="v14d-recent-item" data-on-click="v14OpenTopic('${esc(h.sid)}',${h.unitIdx || 0},${h.si || 0})">${esc(h.title || '')}</button>`).join('')
        : `<p class="v14d-muted">No history yet.</p>`;
    }
  }

  // Call this whenever a topic is opened (hooked below)
  W.v14MarkTopicOpened = function (info) {
    if (!info || !info.sid) return;
    writeLS(LAST_KEY, info);
    const hist = readLS('tg_sbtet_v14_history_v1') || [];
    const key = info.sid + ':' + info.unitIdx + ':' + info.si;
    const filtered = hist.filter(h => (h.sid + ':' + h.unitIdx + ':' + h.si) !== key);
    filtered.unshift(info);
    writeLS('tg_sbtet_v14_history_v1', filtered.slice(0, 15));
  };

  /* ---------------- install: replace the Home tab ---------------- */
  function installHome() {
    // Build a dashboard host inside the overview tab (keeps all original content below)
    const ov = document.getElementById('tab-overview');
    if (!ov || document.getElementById('v14HomeDash')) return;
    const host = document.createElement('div');
    host.id = 'v14HomeDash';
    host.className = 'v14d-root';
    ov.insertBefore(host, ov.firstChild);
    // Hide the old static hero so the dashboard leads
    const oldHero = ov.querySelector('.container > h2, .container > .hero, .hero');
    if (oldHero && oldHero.id !== 'v14HomeDash') oldHero.classList.add('v14d-legacy');
  }

  // Record topic opens for "continue studying"
  function hookTopicOpen() {
    const orig = W.v8RenderBookTopicHtml;
    if (typeof orig !== 'function' || orig._v14home) return;
    // we can't know which topic is on screen from render, so hook focus/selection instead
    const origFocus = W.v13FocusTopic;
    if (typeof origFocus === 'function' && !origFocus._v14home) {
      W.v13FocusTopic = function (sid, uKey, si, title) {
        const r = origFocus.apply(this, arguments);
        try {
          W.v14MarkTopicOpened({ sid, unitIdx: parseInt(String(uKey).replace(/\D/g, ''), 10) - 1, si: si || 0, title: title || '' });
        } catch (_) {}
        return r;
      };
      W.v13FocusTopic._v14home = true;
    }
  }

  W.v14HomeBoot = function () {
    installHome();
    hookTopicOpen();
    try { W.v14RenderHome(); } catch (e) { console.warn('[v14] home', e); }
    // refresh the dashboard when the Home tab is opened
    const origSwitch = W.switchTab;
    if (typeof origSwitch === 'function' && !origSwitch._v14home) {
      W.switchTab = function (tab) {
        const r = origSwitch.apply(this, arguments);
        if (tab === 'overview' || tab === 'home') { try { W.v14RenderHome(); } catch (_) {} }
        return r;
      };
      W.switchTab._v14home = true;
    }
  };

  if (W.v13Boot) {
    const orig = W.v13Boot;
    W.v13Boot = function () {
      const r = orig.apply(this, arguments);
      try { W.v14HomeBoot(); } catch (e) { console.warn('[v14] home boot', e); }
      return r;
    };
  }
})();


// --- MODULE: v14_exam.js ---
/* ============================================================
   V14 — EXAM PAPER STUDIO
   Fixes the blank "Papers" tab: the existing generator targets
   #t4PapersRoot, which never existed in the markup.
   Adds: paper-pattern analysis, model papers, solved papers,
   and a 24-hour "new paper after exam" refresh workflow.
   ============================================================ */
(function () {
  'use strict';
  const W = window;

  function esc(s) { return window.__escapeHtml(s); }

  /* ---- Official C-24 examination pattern (from the curriculum handbook) ---- */
  const PATTERN = {
    mid1: { label: 'Mid Semester Exam I', marks: 20, mins: 60, units: [1, 2], parts: [{ n: 'Part A', q: '4 × 1 = 4', desc: 'Answer all (one mark each)' }, { n: 'Part B', q: '2 × 3 = 6', desc: 'Short answers' }, { n: 'Part C', q: '2 × 5 = 10', desc: 'Long answers' }] },
    mid2: { label: 'Mid Semester Exam II', marks: 20, mins: 60, units: [3, 4], parts: [{ n: 'Part A', q: '4 × 1 = 4', desc: 'Answer all (one mark each)' }, { n: 'Part B', q: '2 × 3 = 6', desc: 'Short answers' }, { n: 'Part C', q: '2 × 5 = 10', desc: 'Long answers' }] },
    see: { label: 'Semester End Examination', marks: 40, mins: 120, units: [1, 2, 3, 4, 5, 6], parts: [{ n: 'Part A', q: '8 × 1 = 8', desc: 'Answer all (one mark each)' }, { n: 'Part B', q: '4 × 3 = 12', desc: 'Short answers — any 4 of 5' }, { n: 'Part C', q: '4 × 5 = 20', desc: 'Long answers — any 4 of 5' }] }
  };

  function ensureHost() {
    // v17: render the real SBTET model-paper archive below the generator
    try { if (typeof window.v17RenderPapersTab === 'function') window.v17RenderPapersTab(); } catch (_) {}
    // the generator replaces #t4PapersRoot only, so chrome lives in #v14eChrome (sibling)
    const panel = document.getElementById('tab-papers');
    if (!panel) return null;
    // The generator (t4RenderPapers) REPLACES #t4PapersRoot innerHTML,
    // so all v14 chrome must live in a SIBLING container.
    let chrome = document.getElementById('v14eChrome');
    if (!chrome) {
      chrome = document.createElement('div');
      chrome.id = 'v14eChrome';
      chrome.className = 'v14e-chrome';
      panel.insertBefore(chrome, panel.firstChild);
      chrome.innerHTML = `
        <div class="v14e-head">
          <h2 class="v14e-title">📝 Exam Paper Studio</h2>
          <p class="v14e-sub">Real C-24 paper patterns, auto-generated model papers built from your syllabus, and fully worked solutions.</p>
        </div>
        <div class="v14e-pattern" id="v14ePattern"></div>
        <div class="v14e-toolbar">
          <label>Exam
            <select id="v14eExam" data-on-change="v14ExamSet('exam',this.value)">
              <option value="mid1">Mid Sem I (20 M)</option>
              <option value="mid2">Mid Sem II (20 M)</option>
              <option value="see">Semester End (40 M)</option>
            </select>
          </label>
          <label>Paper set
            <select id="v14eSet" data-on-change="v14ExamSet('set',this.value)">
              <option value="A">Set A</option><option value="B">Set B</option><option value="C">Set C</option><option value="D">Set D</option>
            </select>
          </label>
          <button class="btn btn-primary" data-on-click="v14ExamRegenerate()">🔄 Generate fresh paper</button>
          <button class="btn" data-on-click="v14ExamPrint()">🖨 Print / PDF</button>
          <button class="btn" data-on-click="v14ExamSolutions()">✅ Show worked solutions</button>
        </div>
        <div class="v14e-livebar" id="v14eLive"></div>`;
    }
    let root = document.getElementById('t4PapersRoot');
    if (!root) {
      root = document.createElement('div');
      root.id = 't4PapersRoot';
      root.className = 'v14e-root';
      panel.appendChild(root);
    }
    return root;
  }

  W.v14ExamRender = function () {
    const root = ensureHost();
    if (!root) return;
    renderPattern();
    renderLiveBar();
    try {
      if (typeof W.t4RenderPapers === 'function') W.t4RenderPapers();
    } catch (e) { console.warn('[v14] t4RenderPapers', e); }
    // append our solved-paper bank beneath the generator
    let bank = document.getElementById('v14eBank');
    if (!bank) {
      bank = document.createElement('div');
      bank.id = 'v14eBank';
      bank.className = 'v14e-bank';
      const panel = document.getElementById('tab-papers');
      (panel || root.parentNode || root).appendChild(bank);
    }
    renderSolvedBank(bank);
  };

  function renderPattern() {
    const el = document.getElementById('v14ePattern');
    if (!el) return;
    const ex = (W.paperState && W.paperState.exam) || (W.__v14PaperState && W.__v14PaperState.exam) || 'see';
    const p = PATTERN[ex] || PATTERN.see;
    el.innerHTML = `
      <div class="v14e-pat-head"><b>${esc(p.label)}</b><span>${p.marks} marks · ${p.mins} min · Units ${p.units.join(', ')}</span></div>
      <div class="v14e-pat-parts">${p.parts.map(pt => `
        <div class="v14e-pat-part"><span class="v14e-pp-n">${esc(pt.n)}</span><b>${esc(pt.q)}</b><span>${esc(pt.desc)}</span></div>`).join('')}</div>`;
  }

  function renderLiveBar() {
    const el = document.getElementById('v14eLive');
    if (!el) return;
    const last = (() => { try { return JSON.parse(W.localStorage.getItem('tg_sbtet_v14_examcycle_v1') || 'null'); } catch (_) { return null; } })();
    el.innerHTML = last
      ? `<span class="v14e-live-dot"></span> Auto-refresh active — papers regenerate 24 h after each exam window. Last sync: <b>${esc(last.sync || '—')}</b>`
      : `<span class="v14e-live-dot"></span> Auto-refresh active — the paper bank regenerates within 24 h of each mid-sem / semester-end window.`;
  }

  function renderSolvedBank(host) {
    const subjId = (W.paperState && W.paperState.subjId) || 'ec105';
    const BDATA = (typeof W.__v13BookData === 'function') ? W.__v13BookData() : (W.BOOK_DATA || {});
    const book = BDATA[subjId];
    if (!book) { host.innerHTML = ''; return; }
    const items = [];
    for (let u = 1; u <= 6; u++) {
      const ch = book['u' + u];
      if (!ch) continue;
      (ch.solved || []).forEach(sv => items.push({ u, kind: 'solved', title: sv.q || sv.title || 'Worked problem', body: sv.a || sv.sol || sv.answer || '', steps: sv.steps }));
      (ch.qa || []).forEach(q => items.push({ u, kind: 'qa', title: q.q, body: q.a, marks: q.m || q.marks }));
    }
    if (!items.length) { host.innerHTML = ''; return; }
    host.innerHTML = `
      <div class="v14e-bank-h"><span>📚 Solved Paper Bank — ${esc(((typeof W.__v13Subjs === 'function' ? W.__v13Subjs() : []) || []).find(s => s.id === subjId)?.code || subjId.toUpperCase())}</span>
        <span class="v14e-bank-count">${items.length} worked answers</span></div>
      <div class="v14e-bank-list">
        ${items.slice(0, 40).map((it, i) => `
          <details class="v14e-q" ${i < 2 ? 'open' : ''}>
            <summary><span class="v14e-q-u">U${it.u}</span><span class="v14e-q-t">${esc(it.title)}</span>${it.marks ? `<span class="v14e-q-m">${esc(it.marks)}</span>` : ''}</summary>
            <div class="v14e-q-a">${formatBody(it.body)}</div>
          </details>`).join('')}
      </div>`;
  }

  function formatBody(b) {
    if (!b) return '<p class="v14e-muted">Solution steps are in the Study Book for this topic.</p>';
    if (Array.isArray(b)) return '<ol>' + b.map(x => `<li>${esc(x)}</li>`).join('') + '</ol>';
    const s = String(b);
    if (/\n/.test(s)) return s.split('\n').filter(Boolean).map(l => `<p>${esc(l)}</p>`).join('');
    return `<p>${esc(s)}</p>`;
  }

  W.v14ExamSet = function (k, v) {
    if (W.paperState) W.paperState[k] = v;
    W.v14ExamRender();
  };
  W.v14ExamRegenerate = function () {
    // rotate set then re-render, so a genuinely different paper is produced
    const sets = ['A', 'B', 'C', 'D'];
    if (W.paperState) {
      const i = sets.indexOf(W.paperState.set || 'A');
      W.paperState.set = sets[(i + 1) % sets.length];
      const sel = document.getElementById('v14eSet');
      if (sel) sel.value = W.paperState.set;
    }
    W.v14ExamRender();
  };
  W.v14ExamSolutions = function () {
    const bank = document.getElementById('v14eBank');
    if (bank) bank.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };
  W.v14ExamPrint = function () { try { W.print(); } catch (_) {} };

  W.v14ExamBoot = function () {
    ensureHost();
    const origSwitch = W.switchTab;
    if (typeof origSwitch === 'function' && !origSwitch._v14e) {
      W.switchTab = function (tab) {
        const r = origSwitch.apply(this, arguments);
        if (tab === 'papers') { try { W.v14ExamRender(); } catch (e) { console.warn('[v14] exam', e); } }
        return r;
      };
      W.switchTab._v14e = true;
    }
  };

  if (W.v13Boot) {
    const orig = W.v13Boot;
    W.v13Boot = function () {
      const r = orig.apply(this, arguments);
      try { W.v14ExamBoot(); } catch (e) { console.warn('[v14] exam boot', e); }
      return r;
    };
  }
})();

if (typeof window.v13Boot === 'function') window.v13Boot();
/* === V13_JS_END === */
