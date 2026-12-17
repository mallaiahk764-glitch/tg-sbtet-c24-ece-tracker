/* Topic Studio — Offline Parametric SVG Schematic Engine (v1.0)
 * Pure deterministic, zero-dependency, CSP/XSS-safe vector schematics & conceptual block diagrams.
 * Every dynamic text value is XML-escaped; no scripts, handlers, foreignObject, or external URLs.
 */
(function (W) {
  'use strict';

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function pVal(params, key, fallback) {
    if (!params || params[key] == null || params[key] === '') return fallback || '';
    return String(params[key]).slice(0, 48);
  }

  // Dark-slate textbook canvas (matches existing V13_CIRCUITS palette)
  const BG = '#0f172a';
  const BORDER = '#334155';
  const WIRE = '#94a3b8';
  const CYAN = '#38bdf8';
  const AMBER = '#fbbf24';
  const GREEN = '#34d399';
  const PINK = '#f472b6';
  const VIOLET = '#a78bfa';
  const RED = '#f87171';
  const TEXT = '#e2e8f0';
  const MUTED = '#94a3b8';
  const CARD = '#1e293b';

  function frame(title, subtitle, body, isConcept) {
    const badgeColor = isConcept ? '#f59e0b' : CYAN;
    const tag = isConcept ? 'CONCEPTUAL BLOCK' : 'SCHEMATIC';
    return (
      '<svg viewBox="0 0 640 240" width="100%" role="img" aria-label="' + esc(title) + '" xmlns="http://www.w3.org/2000/svg" style="max-width:640px;height:auto;display:block;margin:8px auto">' +
        '<rect x="3" y="3" width="634" height="234" rx="12" fill="' + BG + '" stroke="' + BORDER + '" stroke-width="1.5"/>' +
        '<text x="20" y="26" fill="' + badgeColor + '" font-size="13" font-weight="800" font-family="system-ui,-apple-system,sans-serif">' + esc(String(title || '').slice(0, 62)) + '</text>' +
        '<rect x="524" y="12" width="100" height="19" rx="9" fill="' + CARD + '" stroke="' + badgeColor + '" stroke-width="1"/>' +
        '<text x="574" y="25" text-anchor="middle" fill="' + badgeColor + '" font-size="8.6" font-weight="800" font-family="system-ui,sans-serif">' + tag + '</text>' +
        body +
        (subtitle ? '<text x="320" y="226" text-anchor="middle" fill="' + MUTED + '" font-size="10.8" font-family="system-ui,-apple-system,sans-serif">' + esc(String(subtitle).slice(0, 96)) + '</text>' : '') +
      '</svg>'
    );
  }

  // ---- ANSI / IEC Component Symbol Primitives ----
  function wire(x1, y1, x2, y2, col) {
    return '<line x1="' + x1 + '" y1="' + y1 + '" x2="' + x2 + '" y2="' + y2 + '" stroke="' + (col || WIRE) + '" stroke-width="2.1" stroke-linecap="round"/>';
  }
  function dot(x, y, col) {
    return '<circle cx="' + x + '" cy="' + y + '" r="3.4" fill="' + (col || AMBER) + '"/>';
  }
  function term(x, y, lbl, col, dy) {
    return '<circle cx="' + x + '" cy="' + y + '" r="4.5" fill="' + BG + '" stroke="' + (col || CYAN) + '" stroke-width="2"/>' +
      (lbl ? '<text x="' + x + '" y="' + (y + (dy == null ? -11 : dy)) + '" text-anchor="middle" fill="' + (col || CYAN) + '" font-size="11" font-weight="700" font-family="system-ui,sans-serif">' + esc(lbl) + '</text>' : '');
  }
  function gnd(x, y) {
    return wire(x, y, x, y + 8, WIRE) +
      wire(x - 13, y + 8, x + 13, y + 8, '#cbd5e1') +
      wire(x - 8, y + 14, x + 8, y + 14, '#cbd5e1') +
      wire(x - 3.5, y + 20, x + 3.5, y + 20, '#cbd5e1');
  }
  function vcc(x, y, lbl, col) {
    return wire(x, y, x, y - 14, col || RED) +
      wire(x - 10, y - 14, x + 10, y - 14, col || RED) +
      '<text x="' + x + '" y="' + (y - 20) + '" text-anchor="middle" fill="' + (col || RED) + '" font-size="10.5" font-weight="700" font-family="system-ui,sans-serif">' + esc(lbl || 'Vcc') + '</text>';
  }
  function resH(cx, cy, lbl, val, col) {
    const c = col || AMBER;
    const pts = [
      (cx - 26) + ',' + cy, (cx - 21) + ',' + (cy - 8), (cx - 13) + ',' + (cy + 8),
      (cx - 5) + ',' + (cy - 8), (cx + 3) + ',' + (cy + 8), (cx + 11) + ',' + (cy - 8),
      (cx + 19) + ',' + (cy + 8), (cx + 26) + ',' + cy
    ].join(' ');
    return '<polyline points="' + pts + '" fill="none" stroke="' + c + '" stroke-width="2.2" stroke-linejoin="round"/>' +
      (lbl ? '<text x="' + cx + '" y="' + (cy - 13) + '" text-anchor="middle" fill="' + c + '" font-size="10.5" font-weight="700" font-family="system-ui,sans-serif">' + esc(lbl) + '</text>' : '') +
      (val ? '<text x="' + cx + '" y="' + (cy + 20) + '" text-anchor="middle" fill="' + TEXT + '" font-size="9.6" font-family="system-ui,sans-serif">' + esc(val) + '</text>' : '');
  }
  function resV(cx, cy, lbl, val, col) {
    const c = col || AMBER;
    const pts = [
      cx + ',' + (cy - 24), (cx + 8) + ',' + (cy - 19), (cx - 8) + ',' + (cy - 12),
      (cx + 8) + ',' + (cy - 4), (cx - 8) + ',' + (cy + 4), (cx + 8) + ',' + (cy + 12),
      (cx - 8) + ',' + (cy + 19), cx + ',' + (cy + 24)
    ].join(' ');
    return '<polyline points="' + pts + '" fill="none" stroke="' + c + '" stroke-width="2.2" stroke-linejoin="round"/>' +
      (lbl ? '<text x="' + (cx + 13) + '" y="' + (cy - 2) + '" fill="' + c + '" font-size="10.5" font-weight="700" font-family="system-ui,sans-serif">' + esc(lbl) + '</text>' : '') +
      (val ? '<text x="' + (cx + 13) + '" y="' + (cy + 11) + '" fill="' + TEXT + '" font-size="9.5" font-family="system-ui,sans-serif">' + esc(val) + '</text>' : '');
  }
  function capV(cx, cy, lbl, val, col) {
    const c = col || CYAN;
    return wire(cx - 16, cy - 5, cx + 16, cy - 5, c).replace('2.1', '2.8') +
      wire(cx - 16, cy + 5, cx + 16, cy + 5, c).replace('2.1', '2.8') +
      (lbl ? '<text x="' + (cx + 21) + '" y="' + (cy - 1) + '" fill="' + c + '" font-size="10.5" font-weight="700" font-family="system-ui,sans-serif">' + esc(lbl) + '</text>' : '') +
      (val ? '<text x="' + (cx + 21) + '" y="' + (cy + 11) + '" fill="' + TEXT + '" font-size="9.4" font-family="system-ui,sans-serif">' + esc(val) + '</text>' : '');
  }
  function capH(cx, cy, lbl, val, col) {
    const c = col || CYAN;
    return wire(cx - 5, cy - 16, cx - 5, cy + 16, c).replace('2.1', '2.8') +
      wire(cx + 5, cy - 16, cx + 5, cy + 16, c).replace('2.1', '2.8') +
      (lbl ? '<text x="' + cx + '" y="' + (cy - 21) + '" text-anchor="middle" fill="' + c + '" font-size="10.5" font-weight="700" font-family="system-ui,sans-serif">' + esc(lbl) + '</text>' : '') +
      (val ? '<text x="' + cx + '" y="' + (cy + 28) + '" text-anchor="middle" fill="' + TEXT + '" font-size="9.4" font-family="system-ui,sans-serif">' + esc(val) + '</text>' : '');
  }
  function indH(cx, cy, lbl, val, col) {
    const c = col || VIOLET;
    return '<path d="M' + (cx - 28) + ',' + cy + ' A7,7 0 0,1 ' + (cx - 14) + ',' + cy +
      ' A7,7 0 0,1 ' + cx + ',' + cy + ' A7,7 0 0,1 ' + (cx + 14) + ',' + cy +
      ' A7,7 0 0,1 ' + (cx + 28) + ',' + cy + '" fill="none" stroke="' + c + '" stroke-width="2.4"/>' +
      (lbl ? '<text x="' + cx + '" y="' + (cy - 13) + '" text-anchor="middle" fill="' + c + '" font-size="10.5" font-weight="700" font-family="system-ui,sans-serif">' + esc(lbl) + '</text>' : '') +
      (val ? '<text x="' + cx + '" y="' + (cy + 19) + '" text-anchor="middle" fill="' + TEXT + '" font-size="9.5" font-family="system-ui,sans-serif">' + esc(val) + '</text>' : '');
  }
  function indV(cx, cy, lbl, val, col) {
    const c = col || VIOLET;
    return '<path d="M' + cx + ',' + (cy - 28) + ' A7,7 0 0,1 ' + cx + ',' + (cy - 14) +
      ' A7,7 0 0,1 ' + cx + ',' + cy + ' A7,7 0 0,1 ' + cx + ',' + (cy + 14) +
      ' A7,7 0 0,1 ' + cx + ',' + (cy + 28) + '" fill="none" stroke="' + c + '" stroke-width="2.4"/>' +
      (lbl ? '<text x="' + (cx + 13) + '" y="' + (cy - 2) + '" fill="' + c + '" font-size="10.5" font-weight="700" font-family="system-ui,sans-serif">' + esc(lbl) + '</text>' : '') +
      (val ? '<text x="' + (cx + 13) + '" y="' + (cy + 11) + '" fill="' + TEXT + '" font-size="9.5" font-family="system-ui,sans-serif">' + esc(val) + '</text>' : '');
  }
  function diodeH(cx, cy, lbl, zener, rev, col) {
    const c = col || GREEN;
    const d = rev ? 1 : -1;
    const tri = (cx + d * 10) + ',' + (cy - 10) + ' ' + (cx + d * 10) + ',' + (cy + 10) + ' ' + (cx - d * 10) + ',' + cy;
    const bx = cx - d * 10;
    const bar = zener
      ? '<polyline points="' + (bx - 4 * d) + ',' + (cy - 11) + ' ' + bx + ',' + (cy - 9) + ' ' + bx + ',' + (cy + 9) + ' ' + (bx + 4 * d) + ',' + (cy + 11) + '" fill="none" stroke="' + c + '" stroke-width="2.4"/>'
      : wire(bx, cy - 11, bx, cy + 11, c).replace('2.1', '2.6');
    return '<polygon points="' + tri + '" fill="none" stroke="' + c + '" stroke-width="2.2"/>' + bar +
      (lbl ? '<text x="' + cx + '" y="' + (cy - 16) + '" text-anchor="middle" fill="' + c + '" font-size="10.2" font-weight="700" font-family="system-ui,sans-serif">' + esc(lbl) + '</text>' : '');
  }
  function diodeV(cx, cy, lbl, zener, up, col) {
    const c = col || GREEN;
    const s = up ? 1 : -1;
    const tri = (cx - 10) + ',' + (cy + s * 10) + ' ' + (cx + 10) + ',' + (cy + s * 10) + ' ' + cx + ',' + (cy - s * 10);
    const by = cy - s * 10;
    const bar = zener
      ? '<polyline points="' + (cx - 12) + ',' + (by + 4 * s) + ' ' + (cx - 9) + ',' + by + ' ' + (cx + 9) + ',' + by + ' ' + (cx + 12) + ',' + (by - 4 * s) + '" fill="none" stroke="' + c + '" stroke-width="2.4"/>'
      : wire(cx - 11, by, cx + 11, by, c).replace('2.1', '2.6');
    return '<polygon points="' + tri + '" fill="none" stroke="' + c + '" stroke-width="2.2"/>' + bar +
      (lbl ? '<text x="' + (cx + 16) + '" y="' + (cy + 4) + '" fill="' + c + '" font-size="10.2" font-weight="700" font-family="system-ui,sans-serif">' + esc(lbl) + '</text>' : '');
  }
  function opamp(cx, cy, lbl, invTop, col) {
    const c = col || CYAN;
    const topSym = invTop ? '−' : '+';
    const botSym = invTop ? '+' : '−';
    return '<polygon points="' + (cx - 32) + ',' + (cy - 34) + ' ' + (cx - 32) + ',' + (cy + 34) + ' ' + (cx + 36) + ',' + cy + '" fill="' + CARD + '" stroke="' + c + '" stroke-width="2.2" stroke-linejoin="round"/>' +
      '<text x="' + (cx - 24) + '" y="' + (cy - 11) + '" fill="' + TEXT + '" font-size="13" font-weight="800" font-family="system-ui,sans-serif">' + topSym + '</text>' +
      '<text x="' + (cx - 24) + '" y="' + (cy + 19) + '" fill="' + TEXT + '" font-size="13" font-weight="800" font-family="system-ui,sans-serif">' + botSym + '</text>' +
      (lbl ? '<text x="' + (cx - 2) + '" y="' + (cy + 4) + '" text-anchor="middle" fill="' + AMBER + '" font-size="9.5" font-weight="700" font-family="system-ui,sans-serif">' + esc(lbl) + '</text>' : '');
  }
  function bjtNpn(cx, cy, lbl) {
    return '<circle cx="' + cx + '" cy="' + cy + '" r="22" fill="' + CARD + '" stroke="' + CYAN + '" stroke-width="1.8"/>' +
      wire(cx - 7, cy - 12, cx - 7, cy + 12, TEXT).replace('2.1', '2.8') +
      wire(cx - 22, cy, cx - 7, cy, WIRE) +
      wire(cx - 7, cy - 6, cx + 10, cy - 18, WIRE) +
      wire(cx + 10, cy - 18, cx + 10, cy - 28, WIRE) +
      wire(cx - 7, cy + 6, cx + 10, cy + 18, WIRE) +
      wire(cx + 10, cy + 18, cx + 10, cy + 28, WIRE) +
      '<polygon points="' + (cx + 8) + ',' + (cy + 16) + ' ' + (cx + 1) + ',' + (cy + 16) + ' ' + (cx + 5) + ',' + (cy + 10) + '" fill="' + GREEN + '"/>' +
      (lbl ? '<text x="' + (cx + 27) + '" y="' + (cy + 4) + '" fill="' + AMBER + '" font-size="10.2" font-weight="700" font-family="system-ui,sans-serif">' + esc(lbl) + '</text>' : '');
  }
  function bjtPnp(cx, cy, lbl) {
    // PNP with emitter on TOP (connected to +Vcc/Vout side) and collector on BOTTOM, arrow pointing IN toward base
    return '<circle cx="' + cx + '" cy="' + cy + '" r="22" fill="' + CARD + '" stroke="' + VIOLET + '" stroke-width="1.8"/>' +
      wire(cx - 7, cy - 12, cx - 7, cy + 12, TEXT).replace('2.1', '2.8') +
      wire(cx - 22, cy, cx - 7, cy, WIRE) +
      wire(cx - 7, cy - 6, cx + 10, cy - 18, WIRE) +
      wire(cx + 10, cy - 18, cx + 10, cy - 28, WIRE) +
      wire(cx - 7, cy + 6, cx + 10, cy + 18, WIRE) +
      wire(cx + 10, cy + 18, cx + 10, cy + 28, WIRE) +
      '<polygon points="' + (cx - 5) + ',' + (cy - 7) + ' ' + (cx + 2) + ',' + (cy - 16) + ' ' + (cx + 5) + ',' + (cy - 10) + '" fill="' + VIOLET + '"/>' +
      (lbl ? '<text x="' + (cx + 27) + '" y="' + (cy + 4) + '" fill="' + VIOLET + '" font-size="10.2" font-weight="700" font-family="system-ui,sans-serif">' + esc(lbl) + '</text>' : '');
  }
  function nmos(cx, cy, lbl) {
    return '<circle cx="' + cx + '" cy="' + cy + '" r="22" fill="' + CARD + '" stroke="' + VIOLET + '" stroke-width="1.8"/>' +
      wire(cx - 22, cy + 8, cx - 9, cy + 8, WIRE) +
      wire(cx - 9, cy - 12, cx - 9, cy + 12, CYAN).replace('2.1', '2.4') +
      wire(cx - 4, cy - 13, cx - 4, cy - 6, TEXT).replace('2.1', '2.6') +
      wire(cx - 4, cy - 3, cx - 4, cy + 4, TEXT).replace('2.1', '2.6') +
      wire(cx - 4, cy + 7, cx - 4, cy + 14, TEXT).replace('2.1', '2.6') +
      wire(cx - 4, cy - 10, cx + 10, cy - 10, WIRE) +
      wire(cx + 10, cy - 10, cx + 10, cy - 28, WIRE) +
      wire(cx - 4, cy + 10, cx + 10, cy + 10, WIRE) +
      wire(cx + 10, cy + 10, cx + 10, cy + 28, WIRE) +
      wire(cx - 4, cy, cx + 10, cy, WIRE) + wire(cx + 10, cy, cx + 10, cy + 10, WIRE) +
      '<polygon points="' + (cx - 4) + ',' + cy + ' ' + (cx + 3) + ',' + (cy - 3.5) + ' ' + (cx + 3) + ',' + (cy + 3.5) + '" fill="' + GREEN + '"/>' +
      (lbl ? '<text x="' + (cx + 27) + '" y="' + (cy + 4) + '" fill="' + VIOLET + '" font-size="10.2" font-weight="700" font-family="system-ui,sans-serif">' + esc(lbl) + '</text>' : '');
  }
  function jfetN(cx, cy, lbl) {
    // N-channel JFET: solid continuous channel bar + inward gate arrow (no MOS oxide gap)
    return '<circle cx="' + cx + '" cy="' + cy + '" r="22" fill="' + CARD + '" stroke="' + CYAN + '" stroke-width="1.8"/>' +
      wire(cx - 22, cy + 8, cx - 7, cy + 8, WIRE) +
      '<polygon points="' + (cx - 6) + ',' + (cy + 8) + ' ' + (cx - 14) + ',' + (cy + 4) + ' ' + (cx - 14) + ',' + (cy + 12) + '" fill="' + CYAN + '"/>' +
      wire(cx - 6, cy - 13, cx - 6, cy + 13, TEXT).replace('2.1', '3.0') +
      wire(cx - 6, cy - 10, cx + 10, cy - 10, WIRE) +
      wire(cx + 10, cy - 10, cx + 10, cy - 28, WIRE) +
      wire(cx - 6, cy + 10, cx + 10, cy + 10, WIRE) +
      wire(cx + 10, cy + 10, cx + 10, cy + 28, WIRE) +
      (lbl ? '<text x="' + (cx + 27) + '" y="' + (cy + 4) + '" fill="' + CYAN + '" font-size="10.2" font-weight="700" font-family="system-ui,sans-serif">' + esc(lbl) + '</text>' : '');
  }
  function box(x, y, w, h, line1, line2, col) {
    const c = col || CYAN;
    return '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="8" fill="' + CARD + '" stroke="' + c + '" stroke-width="1.8"/>' +
      '<text x="' + (x + w / 2) + '" y="' + (y + (line2 ? h / 2 - 4 : h / 2 + 4)) + '" text-anchor="middle" fill="' + TEXT + '" font-size="11" font-weight="700" font-family="system-ui,sans-serif">' + esc(line1) + '</text>' +
      (line2 ? '<text x="' + (x + w / 2) + '" y="' + (y + h / 2 + 12) + '" text-anchor="middle" fill="' + c + '" font-size="9.5" font-family="system-ui,sans-serif">' + esc(line2) + '</text>' : '');
  }
  function arrow(x1, y1, x2, y2, col) {
    const c = col || GREEN;
    const ang = Math.atan2(y2 - y1, x2 - x1);
    const ax1 = x2 - 8 * Math.cos(ang - 0.45), ay1 = y2 - 8 * Math.sin(ang - 0.45);
    const ax2 = x2 - 8 * Math.cos(ang + 0.45), ay2 = y2 - 8 * Math.sin(ang + 0.45);
    return wire(x1, y1, x2, y2, c) +
      '<polygon points="' + x2 + ',' + y2 + ' ' + ax1.toFixed(1) + ',' + ay1.toFixed(1) + ' ' + ax2.toFixed(1) + ',' + ay2.toFixed(1) + '" fill="' + c + '"/>';
  }
  function plotAxes(x, y, w, h, title, curvePath, curveCol, note) {
    return '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="8" fill="#0b1220" stroke="' + BORDER + '" stroke-width="1.1"/>' +
      '<text x="' + (x + w / 2) + '" y="' + (y + 17) + '" text-anchor="middle" fill="' + MUTED + '" font-size="10" font-weight="700" font-family="system-ui,sans-serif">' + esc(title) + '</text>' +
      wire(x + 22, y + 26, x + 22, y + h - 22, MUTED) +
      wire(x + 22, y + h - 22, x + w - 16, y + h - 22, MUTED) +
      '<path d="' + curvePath + '" fill="none" stroke="' + (curveCol || GREEN) + '" stroke-width="2.3"/>' +
      (note ? '<text x="' + (x + w / 2) + '" y="' + (y + h - 7) + '" text-anchor="middle" fill="' + (curveCol || GREEN) + '" font-size="9.5" font-weight="700" font-family="system-ui,sans-serif">' + esc(note) + '</text>' : '');
  }
  function infoStrip(items) {
    return items.map(function (it, i) {
      const bx = 438, by = 52 + i * 38;
      return '<rect x="' + bx + '" y="' + by + '" width="184" height="30" rx="6" fill="' + CARD + '" stroke="' + BORDER + '"/>' +
        '<text x="' + (bx + 10) + '" y="' + (by + 19) + '" fill="' + MUTED + '" font-size="9.6" font-weight="700" font-family="system-ui,sans-serif">' + esc(it[0]) + '</text>' +
        '<text x="' + (bx + 174) + '" y="' + (by + 19) + '" text-anchor="end" fill="' + (it[2] || CYAN) + '" font-size="10.2" font-weight="800" font-family="system-ui,sans-serif">' + esc(it[1]) + '</text>';
    }).join('');
  }
  function blockChain(nodes, arrowCol) {
    const n = nodes.length;
    const gap = 22;
    const bw = Math.floor((580 - gap * (n - 1)) / n);
    let out = '';
    nodes.forEach(function (nd, i) {
      const x = 30 + i * (bw + gap);
      out += box(x, 86, bw, 62, nd[0], nd[1], nd[2] || CYAN);
      if (i < n - 1) out += arrow(x + bw + 2, 117, x + bw + gap - 2, 117, arrowCol || GREEN);
    });
    return out;
  }

  // ---- Conceptual / Block-Diagram Topologies (NEVER mislabeled as full schematics) ----
  const CONCEPTUAL_TOPOLOGIES = new Set([
    'anc_block',
    'dsp_filter_block',
    'pll_block',
    'pid_control_block',
    'comm_block',
    'rf_modulator',
    'rf_demodulator',
    'adc_sar_block',
    'solar_mppt_block',
    'mcu_interface_block',
    'system_block'
  ]);

  // ---- 48 Textbook-Accurate Parametric Topologies ----
  const TOPOLOGIES = {
    rc_lpf: function (p, t) {
      const R = pVal(p, 'R', '10 kΩ'), C = pVal(p, 'C', '15.9 nF'), fc = pVal(p, 'fc', '1 kHz');
      const b = term(52, 96, 'Vin', CYAN) + wire(57, 96, 112, 96) + resH(138, 96, 'R', R) +
        wire(164, 96, 300, 96, GREEN) + dot(228, 96) + term(305, 96, 'Vout', GREEN) +
        wire(228, 96, 228, 128) + capV(228, 134, 'C', C) + wire(228, 140, 228, 174) +
        wire(52, 174, 305, 174, '#64748b') + gnd(228, 174) +
        plotAxes(376, 48, 240, 144, 'Magnitude |H(f)| (dB)', 'M404,84 L486,84 C506,84 514,96 520,104 L592,162', GREEN, 'fc = ' + fc + ' · −20 dB/dec');
      return frame(t, 'First-Order RC Low-Pass Filter · fc = ' + fc + ' · τ = ' + pVal(p, 'tau', 'RC'), b, false);
    },
    rc_hpf: function (p, t) {
      const R = pVal(p, 'R', '10 kΩ'), C = pVal(p, 'C', '15.9 nF'), fc = pVal(p, 'fc', '1 kHz');
      const b = term(52, 96, 'Vin', CYAN) + wire(57, 96, 132, 96) + capH(138, 96, 'C', C) +
        wire(144, 96, 300, 96, GREEN) + dot(228, 96) + term(305, 96, 'Vout', GREEN) +
        wire(228, 96, 228, 114) + resV(228, 138, 'R', R) + wire(228, 162, 228, 174) +
        wire(52, 174, 305, 174, '#64748b') + gnd(228, 174) +
        plotAxes(376, 48, 240, 144, 'Magnitude |H(f)| (dB)', 'M404,162 L476,104 C484,95 492,84 514,84 L594,84', CYAN, 'fc = ' + fc + ' · +20 dB/dec');
      return frame(t, 'First-Order RC High-Pass (DC-Blocking) Filter · fc = ' + fc, b, false);
    },
    rc_bpf: function (p, t) {
      const b = term(42, 96, 'Vin', CYAN) + wire(47, 96, 92, 96) + capH(98, 96, 'C1', pVal(p, 'C1', '100 nF')) +
        wire(104, 96, 210, 96) + dot(152, 96) + wire(152, 96, 152, 114) + resV(152, 138, 'R1', pVal(p, 'R1', '10 kΩ')) + wire(152, 162, 152, 174) +
        resH(236, 96, 'R2', pVal(p, 'R2', '10 kΩ')) + wire(262, 96, 340, 96, GREEN) + dot(300, 96) +
        wire(300, 96, 300, 128) + capV(300, 134, 'C2', pVal(p, 'C2', '1 nF')) + wire(300, 140, 300, 174) +
        wire(42, 174, 346, 174, '#64748b') + gnd(152, 174) + gnd(300, 174) + term(346, 96, 'Vout', GREEN) +
        plotAxes(382, 48, 234, 144, 'Band-Pass |H(f)|', 'M408,162 L456,100 C468,86 480,82 500,82 C520,82 532,86 544,100 L592,162', GREEN, 'fL = 1/(2πR1C1) · fH = 1/(2πR2C2)');
      return frame(t, 'Passive RC Band-Pass Filter (HPF Cascaded with LPF)', b, false);
    },
    rl_lpf: function (p, t) {
      const R = pVal(p, 'R', '1 kΩ'), L = pVal(p, 'L', '10 mH'), fc = pVal(p, 'fc', '15.9 kHz');
      const b = term(52, 96, 'Vin', CYAN) + wire(57, 96, 110, 96) + indH(138, 96, 'L', L) +
        wire(166, 96, 300, 96, GREEN) + dot(228, 96) + term(305, 96, 'Vout', GREEN) +
        wire(228, 96, 228, 114) + resV(228, 138, 'R', R) + wire(228, 162, 228, 174) +
        wire(52, 174, 305, 174, '#64748b') + gnd(228, 174) +
        plotAxes(376, 48, 240, 144, 'RL Low-Pass Response', 'M404,84 L486,84 C506,84 514,96 522,106 L592,162', VIOLET, 'fc = R/(2πL) = ' + fc);
      return frame(t, 'First-Order RL Low-Pass Filter · τ = L/R · fc = ' + fc, b, false);
    },
    rl_hpf: function (p, t) {
      const R = pVal(p, 'R', '1 kΩ'), L = pVal(p, 'L', '10 mH'), fc = pVal(p, 'fc', '15.9 kHz');
      const b = term(52, 96, 'Vin', CYAN) + wire(57, 96, 112, 96) + resH(138, 96, 'R', R) +
        wire(164, 96, 300, 96, GREEN) + dot(228, 96) + term(305, 96, 'Vout', GREEN) +
        wire(228, 96, 228, 110) + indV(228, 138, 'L', L) + wire(228, 166, 228, 174) +
        wire(52, 174, 305, 174, '#64748b') + gnd(228, 174) +
        plotAxes(376, 48, 240, 144, 'RL High-Pass Response', 'M404,162 L476,104 C484,94 494,84 516,84 L594,84', VIOLET, 'fc = R/(2πL) = ' + fc);
      return frame(t, 'First-Order RL High-Pass Filter · fc = ' + fc, b, false);
    },
    rlc_series: function (p, t) {
      const b = term(48, 96, 'Vin', CYAN) + wire(53, 96, 86, 96) + resH(112, 96, 'R', pVal(p, 'R', '100 Ω')) +
        wire(138, 96, 164, 96) + indH(192, 96, 'L', pVal(p, 'L', '10 mH')) +
        wire(220, 96, 250, 96) + capH(256, 96, 'C', pVal(p, 'C', '100 nF')) +
        wire(262, 96, 326, 96, GREEN) + term(332, 96, 'Vout', GREEN) +
        wire(332, 102, 332, 174) + wire(48, 174, 332, 174, '#64748b') + gnd(192, 174) +
        plotAxes(376, 48, 240, 144, 'Resonance / Selectivity', 'M404,162 Q458,158 488,82 Q502,60 516,82 Q546,158 594,162', AMBER, 'f0 = ' + pVal(p, 'f0', '5.03 kHz') + ' · Q = ' + pVal(p, 'Q', '3.16'));
      return frame(t, 'Series RLC Band-Pass / Resonant Network · f0 = 1/(2π√LC)', b, false);
    },
    rlc_parallel: function (p, t) {
      const b = term(48, 86, 'Vin', CYAN) + wire(53, 86, 326, 86) +
        dot(132, 86) + dot(222, 86) + term(332, 86, 'Tank', GREEN) +
        wire(132, 86, 132, 106) + resV(132, 130, 'R', pVal(p, 'R', '1 kΩ')) + wire(132, 154, 132, 174) +
        wire(222, 86, 222, 102) + indV(222, 130, 'L', pVal(p, 'L', '1 mH')) + wire(222, 158, 222, 174) +
        wire(296, 86, 296, 124) + capV(296, 130, 'C', pVal(p, 'C', '10 nF')) + wire(296, 136, 296, 174) +
        wire(48, 174, 332, 174, '#64748b') + gnd(222, 174) +
        plotAxes(376, 48, 240, 144, 'Tank Impedance |Z(f)|', 'M404,162 Q462,158 494,76 Q504,58 514,76 Q546,158 594,162', CYAN, 'f0 = ' + pVal(p, 'f0', '50.3 kHz'));
      return frame(t, 'Parallel RLC Tank / Band-Stop Resonant Circuit', b, false);
    },
    voltage_divider: function (p, t) {
      const b = term(82, 54, 'Vin = ' + pVal(p, 'Vin', '12 V'), RED) + wire(82, 59, 82, 70) +
        wire(82, 70, 210, 70) + wire(210, 70, 210, 82) + resV(210, 106, 'R1', pVal(p, 'R1', '10 kΩ')) +
        wire(210, 130, 210, 146) + dot(210, 138) + wire(210, 138, 330, 138, GREEN) + term(336, 138, 'Vout = ' + pVal(p, 'Vout', '6 V'), GREEN) +
        resV(210, 168, 'R2', pVal(p, 'R2', '10 kΩ')) + gnd(210, 192) +
        infoStrip([
          ['Input', pVal(p, 'Vin', '12 V'), RED],
          ['Output', pVal(p, 'Vout', '6 V'), GREEN],
          ['Ratio', pVal(p, 'ratio', '0.50'), CYAN],
          ['Current', pVal(p, 'I', '0.6 mA'), AMBER]
        ]);
      return frame(t, 'Resistive Voltage Divider · Vout = Vin · R2 / (R1 + R2)', b, false);
    },
    bridge_wheatstone: function (p, t) {
      const b = vcc(210, 62, pVal(p, 'Vin', '5 V')) +
        wire(210, 62, 128, 122, AMBER) + wire(210, 62, 292, 122, AMBER) +
        wire(128, 122, 210, 182, AMBER) + wire(292, 122, 210, 182, AMBER) +
        '<text x="148" y="88" fill="' + AMBER + '" font-size="10.5" font-weight="700">R1 ' + esc(pVal(p, 'R1', '')) + '</text>' +
        '<text x="256" y="88" fill="' + AMBER + '" font-size="10.5" font-weight="700">R2 ' + esc(pVal(p, 'R2', '')) + '</text>' +
        '<text x="140" y="164" fill="' + CYAN + '" font-size="10.5" font-weight="700">R3 ' + esc(pVal(p, 'R3', '')) + '</text>' +
        '<text x="256" y="164" fill="' + GREEN + '" font-size="10.5" font-weight="700">' + esc(pVal(p, 'Rx', 'Rx')) + '</text>' +
        wire(128, 122, 292, 122, CYAN) + dot(128, 122) + dot(292, 122) +
        '<circle cx="210" cy="122" r="15" fill="' + CARD + '" stroke="' + CYAN + '" stroke-width="2"/>' +
        '<text x="210" y="126" text-anchor="middle" fill="' + TEXT + '" font-size="10" font-weight="800">' + esc(pVal(p, 'meter', 'G')) + '</text>' +
        gnd(210, 182) +
        infoStrip([
          ['Bridge Type', pVal(p, 'type', 'Wheatstone'), CYAN],
          ['Balance', pVal(p, 'balance', 'R1·Rx = R2·R3'), GREEN],
          ['Excitation', pVal(p, 'Vin', '5 V'), RED],
          ['Target', pVal(p, 'Rx', 'Rx'), AMBER]
        ]);
      return frame(t, 'Precision Bridge Measurement Network', b, false);
    },
    attenuator_pi: function (p, t) {
      const b = term(54, 92, 'IN (' + pVal(p, 'Z0', '50 Ω') + ')', CYAN) + wire(59, 92, 146, 92) +
        dot(146, 92) + resH(210, 92, 'R_series', pVal(p, 'Rser', '37.3 Ω')) +
        dot(274, 92) + wire(236, 92, 356, 92, GREEN) + term(362, 92, 'OUT', GREEN) +
        wire(146, 92, 146, 114) + resV(146, 138, 'R_sh1', pVal(p, 'Rsh', '150 Ω')) + wire(146, 162, 146, 178) +
        wire(274, 92, 274, 114) + resV(274, 138, 'R_sh2', pVal(p, 'Rsh', '150 Ω')) + wire(274, 162, 274, 178) +
        wire(54, 178, 362, 178, '#64748b') + gnd(210, 178) +
        infoStrip([
          ['Attenuation', pVal(p, 'attn', '6 dB'), PINK],
          ['Impedance Z0', pVal(p, 'Z0', '50 Ω'), CYAN],
          ['R_series', pVal(p, 'Rser', '37.3 Ω'), AMBER],
          ['R_shunt (×2)', pVal(p, 'Rsh', '150 Ω'), GREEN]
        ]);
      return frame(t, 'Symmetric Pi (Π) Matched Attenuator · Z0 = ' + pVal(p, 'Z0', '50 Ω'), b, false);
    },
    attenuator_t: function (p, t) {
      const b = term(48, 92, 'IN', CYAN) + wire(53, 92, 88, 92) + resH(114, 92, 'R1', pVal(p, 'Rser', '16.6 Ω')) +
        wire(140, 92, 276, 92) + dot(208, 92) + resH(302, 92, 'R2', pVal(p, 'Rser', '16.6 Ω')) +
        wire(328, 92, 362, 92, GREEN) + term(368, 92, 'OUT', GREEN) +
        wire(208, 92, 208, 114) + resV(208, 138, 'R3', pVal(p, 'Rsh', '66.9 Ω')) + wire(208, 162, 208, 178) +
        wire(48, 178, 368, 178, '#64748b') + gnd(208, 178) +
        infoStrip([
          ['Attenuation', pVal(p, 'attn', '6 dB'), PINK],
          ['Impedance Z0', pVal(p, 'Z0', '50 Ω'), CYAN],
          ['R_series (×2)', pVal(p, 'Rser', '16.6 Ω'), AMBER],
          ['R_shunt', pVal(p, 'Rsh', '66.9 Ω'), GREEN]
        ]);
      return frame(t, 'Symmetric T-Pad Matched Attenuator · Z0 = ' + pVal(p, 'Z0', '50 Ω'), b, false);
    },
    matching_l: function (p, t) {
      const b = term(54, 92, 'Rs ' + pVal(p, 'Rs', '50 Ω'), CYAN) + wire(59, 92, 132, 92) +
        indH(160, 92, 'L', pVal(p, 'L', '22 nH')) + wire(188, 92, 356, 92, GREEN) +
        dot(266, 92) + wire(266, 92, 266, 128) + capV(266, 134, 'C', pVal(p, 'C', '4.7 pF')) +
        wire(266, 140, 266, 176) + term(362, 92, 'RL ' + pVal(p, 'RL', '200 Ω'), GREEN) +
        wire(54, 176, 362, 176, '#64748b') + gnd(266, 176) +
        infoStrip([
          ['Center Freq', pVal(p, 'f0', '2.4 GHz'), PINK],
          ['Source Rs', pVal(p, 'Rs', '50 Ω'), CYAN],
          ['Load RL', pVal(p, 'RL', '200 Ω'), GREEN],
          ['Network Q', pVal(p, 'Q', '1.73'), AMBER]
        ]);
      return frame(t, 'RF L-Section Impedance Matching Network · ' + pVal(p, 'f0', 'RF'), b, false);
    },
    matching_pi: function (p, t) {
      const b = term(48, 92, 'Z1', CYAN) + wire(53, 92, 124, 92) + dot(124, 92) +
        indH(208, 92, 'L', pVal(p, 'L', '15 nH')) + wire(124, 92, 180, 92) + wire(236, 92, 292, 92) +
        dot(292, 92) + wire(292, 92, 358, 92, GREEN) + term(364, 92, 'Z2', GREEN) +
        wire(124, 92, 124, 128) + capV(124, 134, 'C1', pVal(p, 'C1', '6.8 pF')) + wire(124, 140, 124, 176) +
        wire(292, 92, 292, 128) + capV(292, 134, 'C2', pVal(p, 'C2', '3.3 pF')) + wire(292, 140, 292, 176) +
        wire(48, 176, 364, 176, '#64748b') + gnd(208, 176) +
        infoStrip([
          ['Frequency', pVal(p, 'f0', '433 MHz'), PINK],
          ['Z_in / Z_out', pVal(p, 'Z0', '50 Ω'), CYAN],
          ['Topology', 'Pi (C-L-C)', AMBER],
          ['Harmonic Rej', 'Low-Pass', GREEN]
        ]);
      return frame(t, 'RF Pi Matching & Harmonic Suppression Network', b, false);
    },
    diode_half_wave: function (p, t) {
      const b = term(54, 92, 'AC In', CYAN) + wire(59, 92, 152, 92) + diodeH(162, 92, 'D1', false, false) +
        wire(172, 92, 318, 92, GREEN) + dot(248, 92) + wire(248, 92, 248, 114) + resV(248, 138, 'RL', pVal(p, 'RL', '1 kΩ')) +
        wire(248, 162, 248, 176) + wire(54, 176, 322, 176, '#64748b') + gnd(248, 176) + term(324, 92, 'Vdc', GREEN) +
        plotAxes(376, 48, 240, 144, 'Rectified Output Waveform', 'M404,158 Q428,62 452,158 L496,158 Q520,62 544,158 L592,158', GREEN, 'Vdc ≈ Vp/π · PIV = Vp');
      return frame(t, 'Half-Wave Diode Rectifier · Ripple Factor = 1.21', b, false);
    },
    diode_full_wave_ct: function (p, t) {
      const b = '<rect x="52" y="68" width="60" height="114" rx="6" fill="' + CARD + '" stroke="' + VIOLET + '" stroke-width="1.8"/>' +
        '<text x="82" y="128" text-anchor="middle" fill="' + VIOLET + '" font-size="10" font-weight="800">CT</text>' +
        wire(112, 82, 180, 82) + diodeH(190, 82, 'D1', false, false) + wire(200, 82, 250, 82) +
        wire(112, 168, 180, 168) + diodeH(190, 168, 'D2', false, false) + wire(200, 168, 250, 168) +
        wire(250, 82, 250, 168, GREEN) + dot(250, 125) + wire(250, 125, 310, 125, GREEN) +
        resV(310, 150, 'RL', pVal(p, 'RL', '1 kΩ')) + wire(112, 125, 152, 125) + gnd(152, 125) + gnd(310, 174) +
        plotAxes(376, 48, 240, 144, 'Full-Wave Pulses (2f)', 'M404,158 Q428,68 452,158 Q476,68 500,158 Q524,68 548,158 Q572,68 594,158', GREEN, 'Vdc = 2Vp/π · PIV = 2Vp');
      return frame(t, 'Center-Tapped Full-Wave Rectifier · 2-Diode Topology', b, false);
    },
    diode_bridge_filter: function (p, t) {
      // Real 4-diode diamond bridge: AC at Top(168,72) & Bottom(168,172); -/GND at Left(118,122); +Vdc at Right(218,122)
      const diagD = (x1, y1, x2, y2, col) => {
        const mx = (x1 + x2) / 2, my = (y1 + y2) / 2, ang = (Math.atan2(y2 - y1, x2 - x1) * 180 / Math.PI).toFixed(1);
        return wire(x1, y1, x2, y2, col) +
          '<g transform="translate(' + mx + ',' + my + ') rotate(' + ang + ')">' +
          '<polygon points="-7,-6 -7,6 7,0" fill="' + CARD + '" stroke="' + col + '" stroke-width="1.8"/>' +
          '<line x1="7" y1="-7" x2="7" y2="7" stroke="' + col + '" stroke-width="2.2"/></g>';
      };
      const b = term(56, 72, 'AC ~', CYAN) + wire(61, 72, 168, 72, CYAN) +
        term(56, 172, 'AC ~', CYAN) + wire(61, 172, 168, 172, CYAN) +
        diagD(168, 72, 218, 122, GREEN) + diagD(168, 172, 218, 122, GREEN) +
        diagD(118, 122, 168, 72, VIOLET) + diagD(118, 122, 168, 172, VIOLET) +
        dot(168, 72, CYAN) + dot(168, 172, CYAN) + dot(218, 122, GREEN) + dot(118, 122, WIRE) +
        wire(218, 122, 238, 122, GREEN) + wire(238, 122, 238, 60, GREEN) + wire(238, 60, 344, 60, GREEN) +
        dot(276, 60, GREEN) + wire(276, 60, 276, 108) + capV(276, 114, 'Cf', pVal(p, 'C', '1000 µF')) + wire(276, 120, 276, 188) +
        wire(328, 60, 328, 96) + resV(328, 120, 'RL', pVal(p, 'RL', '470 Ω')) + wire(328, 144, 328, 188) +
        wire(118, 122, 104, 122) + wire(104, 122, 104, 188) + wire(104, 188, 344, 188, '#64748b') + gnd(276, 188) +
        term(350, 60, '+Vdc', GREEN) +
        plotAxes(386, 48, 230, 144, 'Filtered DC Output', 'M414,88 L434,76 L456,90 L478,76 L500,90 L522,76 L544,90 L566,76 L588,90', AMBER, 'Vout = ' + pVal(p, 'Vout', '12 V DC'));
      return frame(t, 'Full-Wave Bridge Rectifier with Shunt Capacitor Filter', b, false);
    },
    diode_clipper: function (p, t) {
      const b = term(56, 92, 'Vin', CYAN) + wire(61, 92, 120, 92) + resH(146, 92, 'Rs', pVal(p, 'R', '1 kΩ')) +
        wire(172, 92, 316, 92, GREEN) + dot(238, 92) + wire(238, 92, 238, 116) +
        diodeV(238, 126, 'D1', false, false) + wire(238, 136, 238, 152) +
        box(212, 152, 52, 24, pVal(p, 'Vref', 'Vref'), '', AMBER) + gnd(238, 176) + term(322, 92, 'Vout', GREEN) +
        plotAxes(376, 48, 240, 144, 'Clipped Output Wave', 'M404,132 L426,96 L470,96 L496,158 Q514,174 532,158 L556,96 L594,96', PINK, 'Clip @ ' + pVal(p, 'clip', '±(Vref + Vf)'));
      return frame(t, 'Biased Diode Wave-Shaping Clipper Circuit', b, false);
    },
    diode_clamper: function (p, t) {
      const b = term(56, 92, 'AC In', CYAN) + wire(61, 92, 132, 92) + capH(138, 92, 'C', pVal(p, 'C', '10 µF')) +
        wire(144, 92, 316, 92, GREEN) + dot(228, 92) + wire(228, 92, 228, 126) +
        diodeV(228, 136, 'D1', false, true) + wire(228, 146, 228, 178) +
        wire(282, 92, 282, 114) + resV(282, 138, 'R', pVal(p, 'R', '100 kΩ')) + wire(282, 162, 282, 178) +
        wire(56, 178, 322, 178, '#64748b') + gnd(228, 178) + term(322, 92, 'DC Shift', GREEN) +
        plotAxes(376, 48, 240, 144, 'DC-Restored Output', 'M404,158 L428,74 L452,158 L476,74 L500,158 L524,74 L548,158 L572,74 L594,158', GREEN, 'Shift: ' + pVal(p, 'shift', '+Vp (RC ≫ T)'));
      return frame(t, 'Diode Clamper (DC Restorer) Circuit · τ = RC ≫ T', b, false);
    },
    voltage_doubler: function (p, t) {
      const b = term(52, 110, 'AC In', CYAN) + wire(57, 110, 112, 110) + capH(118, 110, 'C1', pVal(p, 'C', '10 µF')) +
        wire(124, 110, 196, 110) + dot(196, 110) + wire(196, 110, 196, 136) + diodeV(196, 146, 'D1', false, true) +
        wire(196, 156, 196, 178) + wire(196, 110, 232, 74) + diodeH(248, 74, 'D2', false, false) +
        wire(260, 74, 344, 74, GREEN) + dot(302, 74) + wire(302, 74, 302, 118) + capV(302, 124, 'C2', pVal(p, 'C', '10 µF')) +
        wire(302, 130, 302, 178) + wire(52, 178, 344, 178, '#64748b') + gnd(196, 178) + term(350, 74, pVal(p, 'Vout', '2Vp DC'), GREEN) +
        infoStrip([
          ['Stages', pVal(p, 'stages', '2× (Doubler)'), PINK],
          ['Output', pVal(p, 'Vout', '≈ 2·Vp'), GREEN],
          ['Cap Value', pVal(p, 'C', '10 µF'), CYAN],
          ['Type', pVal(p, 'type', 'Villard/Greinacher'), AMBER]
        ]);
      return frame(t, 'Charge-Pump / Cockcroft-Walton Voltage Multiplier', b, false);
    },
    zener_regulator: function (p, t) {
      const b = term(56, 92, 'Vin ' + pVal(p, 'Vin', '12 V'), RED) + wire(61, 92, 120, 92) +
        resH(146, 92, 'Rs', pVal(p, 'Rs', '330 Ω')) + wire(172, 92, 336, 92, GREEN) +
        dot(226, 92) + dot(292, 92) + wire(226, 92, 226, 126) + diodeV(226, 136, 'Dz', true, true, PINK) +
        wire(226, 146, 226, 178) + wire(292, 92, 292, 116) + resV(292, 140, 'RL', pVal(p, 'RL', '1 kΩ')) +
        wire(292, 164, 292, 178) + wire(56, 178, 340, 178, '#64748b') + gnd(226, 178) +
        term(342, 92, pVal(p, 'Vz', '5.1 V'), GREEN) +
        infoStrip([
          ['Zener Vz', pVal(p, 'Vz', '5.1 V'), PINK],
          ['Series Rs', pVal(p, 'Rs', '330 Ω'), AMBER],
          ['Input Vin', pVal(p, 'Vin', '12 V'), RED],
          ['Rating', pVal(p, 'P', '0.5 W'), CYAN]
        ]);
      return frame(t, 'Zener Shunt Voltage Regulator · Vz = ' + pVal(p, 'Vz', '5.1 V'), b, false);
    },
    protection_polarity: function (p, t) {
      const b = term(56, 92, 'Vin', RED) + wire(61, 92, 122, 92) +
        box(122, 74, 62, 36, 'FUSE', pVal(p, 'I', '2 A'), AMBER) + wire(184, 92, 232, 92) +
        dot(232, 92) + diodeH(268, 92, pVal(p, 'dev', 'TVS / D1'), false, false, GREEN) +
        wire(280, 92, 354, 92, GREEN) + term(360, 92, 'Load', GREEN) +
        wire(232, 92, 232, 126) + diodeV(232, 136, 'Clamp', true, true, PINK) + wire(232, 146, 232, 178) +
        wire(56, 178, 360, 178, '#64748b') + gnd(232, 178) +
        infoStrip([
          ['Protection', pVal(p, 'type', 'OVP / Polarity'), CYAN],
          ['Trip / Vclamp', pVal(p, 'V', '15 V'), PINK],
          ['Fuse / Rating', pVal(p, 'I', '2 A'), AMBER],
          ['Drop', pVal(p, 'drop', 'Low'), GREEN]
        ]);
      return frame(t, 'Input Protection & Clamping Circuit', b, false);
    },
    snubber_rc: function (p, t) {
      const b = vcc(196, 62, pVal(p, 'Vin', '24–230 V')) +
        box(156, 114, 80, 42, pVal(p, 'sw', 'TRIAC / SW'), '', VIOLET) +
        wire(196, 62, 196, 114) + wire(196, 156, 196, 184) + gnd(196, 184) +
        dot(196, 78) + dot(196, 168) + wire(196, 78, 290, 78) + wire(290, 78, 290, 88) +
        resV(290, 108, 'Rs', pVal(p, 'R', '100 Ω')) + wire(290, 132, 290, 144) +
        capV(290, 150, 'Cs', pVal(p, 'C', '100 nF')) + wire(290, 156, 290, 168) + wire(290, 168, 196, 168) +
        infoStrip([
          ['Snubber R', pVal(p, 'R', '100 Ω'), AMBER],
          ['Snubber C', pVal(p, 'C', '100 nF'), CYAN],
          ['dV/dt Limit', pVal(p, 'dvdt', 'Damped'), GREEN],
          ['Cap Class', 'X2 / 400 V+', PINK]
        ]);
      return frame(t, 'RC / RCD Snubber Transient Suppression Network', b, false);
    },
    opamp_inv: function (p, t) {
      const b = term(52, 108, 'Vin', CYAN) + wire(57, 108, 92, 108) + resH(118, 108, 'Rin', pVal(p, 'Rin', '10 kΩ')) +
        wire(144, 108, 204, 108) + dot(180, 108) + wire(180, 108, 180, 58) + wire(180, 58, 212, 58) +
        resH(238, 58, 'Rf', pVal(p, 'Rf', '100 kΩ')) + wire(264, 58, 306, 58) + wire(306, 58, 306, 122) +
        opamp(236, 122, pVal(p, 'ic', '741'), true) + wire(272, 122, 352, 122, GREEN) + dot(306, 122) +
        term(358, 122, 'Vout', GREEN) + wire(204, 136, 180, 136) + wire(180, 136, 180, 168) + gnd(180, 168) +
        infoStrip([
          ['Closed Gain', pVal(p, 'gain', '−10 V/V'), GREEN],
          ['Rin / Rf', pVal(p, 'Rin', '10k') + ' / ' + pVal(p, 'Rf', '100k'), AMBER],
          ['Phase Shift', '180° (Inverted)', PINK],
          ['Z_in', '≈ Rin', CYAN]
        ]);
      return frame(t, 'Inverting Op-Amp Amplifier · Av = −Rf / Rin', b, false);
    },
    opamp_noninv: function (p, t) {
      const b = term(52, 108, 'Vin', CYAN) + wire(57, 108, 204, 108) +
        opamp(236, 122, pVal(p, 'ic', 'TL072'), false) + wire(272, 122, 352, 122, GREEN) +
        dot(306, 122) + term(358, 122, 'Vout', GREEN) +
        wire(204, 136, 178, 136) + wire(178, 136, 178, 168) + dot(178, 168) +
        resV(178, 190, 'R1', pVal(p, 'R1', '10 kΩ')) + wire(178, 168, 306, 168) +
        resH(242, 168, 'Rf', pVal(p, 'Rf', '90 kΩ')) + wire(306, 168, 306, 122) +
        gnd(178, 214).replace('y2="234"', 'y2="218"') +
        infoStrip([
          ['Closed Gain', pVal(p, 'gain', '+10 V/V'), GREEN],
          ['Formula', '1 + Rf/R1', CYAN],
          ['Phase Shift', '0° (Non-Inv)', AMBER],
          ['Z_in', 'Very High (MΩ+)', PINK]
        ]);
      return frame(t, 'Non-Inverting Op-Amp Amplifier · Av = 1 + Rf / R1', b, false);
    },
    opamp_buffer: function (p, t) {
      const b = term(62, 108, 'Vin', CYAN) + wire(67, 108, 204, 108) +
        opamp(236, 122, pVal(p, 'ic', 'OPA'), false) + wire(272, 122, 352, 122, GREEN) +
        dot(306, 122) + wire(306, 122, 306, 174) + wire(306, 174, 178, 174) +
        wire(178, 174, 178, 136) + wire(178, 136, 204, 136) + term(358, 122, 'Vout = Vin', GREEN) +
        infoStrip([
          ['Voltage Gain', 'Av = +1 (0 dB)', GREEN],
          ['Input Z', 'Very High (GΩ)', CYAN],
          ['Output Z', 'Very Low (<1 Ω)', AMBER],
          ['Role', 'Impedance Buffer', VIOLET]
        ]);
      return frame(t, 'Unity-Gain Voltage Follower (Buffer) · Vout = Vin', b, false);
    },
    opamp_summing: function (p, t) {
      const b = term(52, 76, 'V1', CYAN) + wire(57, 76, 86, 76) + resH(112, 76, 'R1', pVal(p, 'R', '10k')) + wire(138, 76, 172, 76) +
        term(52, 114, 'V2', CYAN) + wire(57, 114, 86, 114) + resH(112, 114, 'R2', pVal(p, 'R', '10k')) + wire(138, 114, 172, 114) +
        term(52, 152, 'V3', CYAN) + wire(57, 152, 86, 152) + resH(112, 152, 'R3', pVal(p, 'R', '10k')) + wire(138, 152, 172, 152) +
        wire(172, 76, 172, 152) + dot(172, 114) + wire(172, 114, 204, 114) +
        wire(182, 114, 182, 58) + wire(182, 58, 212, 58) + resH(238, 58, 'Rf', pVal(p, 'Rf', '10k')) +
        wire(264, 58, 306, 58) + wire(306, 58, 306, 128) + opamp(236, 128, 'Σ', true) +
        wire(204, 142, 186, 142) + wire(186, 142, 186, 174) + gnd(186, 174) +
        wire(272, 128, 352, 128, GREEN) + term(358, 128, 'Vout', GREEN) +
        infoStrip([
          ['Inputs', pVal(p, 'inputs', '3-Channel'), CYAN],
          ['Output', '−Rf·Σ(Vi/Ri)', GREEN],
          ['Node', 'Virtual Ground', AMBER],
          ['Use', pVal(p, 'use', 'Audio Mixer'), PINK]
        ]);
      return frame(t, 'Inverting Summing Amplifier (Weighted Adder / Mixer)', b, false);
    },
    opamp_diff: function (p, t) {
      const b = term(52, 108, 'V1', CYAN) + wire(57, 108, 86, 108) + resH(112, 108, 'R1', pVal(p, 'R1', '10k')) +
        wire(138, 108, 204, 108) + dot(174, 108) + wire(174, 108, 174, 58) + wire(174, 58, 212, 58) +
        resH(238, 58, 'R2', pVal(p, 'R2', '100k')) + wire(264, 58, 306, 58) + wire(306, 58, 306, 122) + dot(306, 122) +
        term(52, 136, 'V2', CYAN, 19) + wire(57, 136, 86, 136) + resH(112, 136, 'R3', pVal(p, 'R1', '10k')).replace('y="123"', 'y="151"').replace('y="156"', 'y="163"') +
        wire(138, 136, 204, 136) + dot(174, 136) + wire(174, 136, 174, 152) + resV(174, 176, 'R4', pVal(p, 'R2', '100k')) + gnd(174, 200).replace('y2="220"', 'y2="212"') +
        opamp(236, 122, 'Δ', true) + wire(272, 122, 352, 122, GREEN) + term(358, 122, 'Vout', GREEN) +
        infoStrip([
          ['Gain', pVal(p, 'gain', '10×'), GREEN],
          ['Output', '(R2/R1)(V2−V1)', CYAN],
          ['CMRR', 'Resistor Match', AMBER],
          ['Topology', '4-Res Diff Amp', VIOLET]
        ]);
      return frame(t, 'Op-Amp Difference (Subtractor) Amplifier', b, false);
    },
    opamp_integrator: function (p, t) {
      const b = term(52, 108, 'Vin', CYAN) + wire(57, 108, 92, 108) + resH(118, 108, 'R', pVal(p, 'R', '10 kΩ')) +
        wire(144, 108, 204, 108) + dot(180, 108) + wire(180, 108, 180, 62) + wire(180, 62, 232, 62) +
        capH(238, 62, 'C', pVal(p, 'C', '100 nF')) + wire(244, 62, 306, 62) + wire(306, 62, 306, 122) +
        opamp(236, 122, '∫', true) + wire(204, 136, 180, 136) + wire(180, 136, 180, 168) + gnd(180, 168) +
        wire(272, 122, 352, 122, GREEN) + term(358, 122, 'Vout', GREEN) +
        plotAxes(384, 48, 232, 144, 'Square → Triangle Wave', 'M412,146 L456,78 L500,146 L544,78 L588,146', GREEN, 'Vout = −(1/RC)∫Vin dt');
      return frame(t, 'Op-Amp Integrator · Ramp & Triangle Generator', b, false);
    },
    opamp_differentiator: function (p, t) {
      const b = term(52, 108, 'Vin', CYAN) + wire(57, 108, 114, 108) + capH(120, 108, 'C', pVal(p, 'C', '10 nF')) +
        wire(126, 108, 204, 108) + dot(180, 108) + wire(180, 108, 180, 62) + wire(180, 62, 212, 62) +
        resH(238, 62, 'R', pVal(p, 'R', '10 kΩ')) + wire(264, 62, 306, 62) + wire(306, 62, 306, 122) +
        opamp(236, 122, 'd/dt', true) + wire(204, 136, 180, 136) + wire(180, 136, 180, 168) + gnd(180, 168) +
        wire(272, 122, 352, 122, GREEN) + term(358, 122, 'Vout', GREEN) +
        plotAxes(384, 48, 232, 144, 'Triangle → Square Wave', 'M412,142 L412,86 L466,86 L466,142 L520,142 L520,86 L574,86 L574,142', AMBER, 'Vout = −RC·dVin/dt');
      return frame(t, 'Op-Amp Differentiator · Edge & Rate Detector', b, false);
    },
    opamp_schmitt: function (p, t) {
      const b = term(52, 108, 'Vin', CYAN) + wire(57, 108, 204, 108) +
        opamp(236, 122, 'HYST', true) + wire(272, 122, 344, 122, GREEN) + dot(306, 122) +
        wire(306, 122, 306, 168) + resH(242, 168, 'R2', pVal(p, 'R2', '100 kΩ')) + wire(178, 168, 178, 136) +
        dot(178, 168) + wire(178, 136, 204, 136) + wire(268, 168, 306, 168) + wire(178, 168, 216, 168) +
        resV(178, 188, 'R1', pVal(p, 'R1', '10 kΩ')) + gnd(178, 212).replace('y2="232"', 'y2="222"') + term(350, 122, 'Out', GREEN) +
        plotAxes(384, 48, 232, 144, 'Hysteresis Loop', 'M422,142 L524,142 L524,84 L584,84 M524,84 L468,84 L468,142 L414,142', PINK, 'V_H = ' + pVal(p, 'hyst', '±1.1 V'));
      return frame(t, 'Schmitt Trigger Comparator with Positive-Feedback Hysteresis', b, false);
    },
    opamp_comparator: function (p, t) {
      const b = term(56, 108, 'Vin', CYAN) + wire(61, 108, 204, 108) +
        term(56, 142, pVal(p, 'Vref', 'Vref'), AMBER) + wire(61, 142, 152, 142) + wire(152, 142, 152, 136) + wire(152, 136, 204, 136) +
        opamp(236, 122, pVal(p, 'ic', 'LM393'), false) + wire(272, 122, 352, 122, GREEN) + term(358, 122, 'Out', GREEN) +
        vcc(322, 82, 'Vpu') + resV(322, 102, 'Rpu', pVal(p, 'Rpu', '10k')) +
        plotAxes(386, 48, 230, 144, 'Transfer Curve', 'M414,148 L498,148 L498,78 L586,78', GREEN, pVal(p, 'mode', 'Zero-Cross / Ref'));
      return frame(t, 'Voltage Comparator / Zero-Crossing Detector', b, false);
    },
    opamp_inst_3: function (p, t) {
      const b = opamp(148, 86, 'A1', false) + opamp(148, 166, 'A2', true) +
        opamp(318, 126, 'A3', true) +
        term(56, 72, 'V+', CYAN) + wire(61, 72, 116, 72) +
        term(56, 180, 'V−', CYAN) + wire(61, 180, 116, 180) +
        wire(116, 100, 96, 100) + wire(96, 100, 96, 152) + wire(96, 152, 116, 152) +
        resV(96, 126, 'RG', pVal(p, 'RG', '1 kΩ')) +
        wire(184, 86, 244, 86) + resH(248, 86, 'R', '') + wire(274, 86, 286, 112) +
        wire(184, 166, 244, 166) + resH(248, 166, 'R', '') + wire(274, 166, 286, 140) +
        wire(354, 126, 408, 126, GREEN) + term(414, 126, 'Vout', GREEN) +
        infoStrip([
          ['Gain G', pVal(p, 'gain', '1 + 2R1/RG'), GREEN],
          ['IC', pVal(p, 'ic', 'INA128 / AD620'), CYAN],
          ['CMRR', pVal(p, 'cmrr', '> 100 dB'), PINK],
          ['Sensor', pVal(p, 'use', 'Bridge / ECG'), AMBER]
        ]);
      return frame(t, '3-Op-Amp Instrumentation Amplifier · High CMRR', b, false);
    },
    opamp_precision_rect: function (p, t) {
      const b = term(52, 108, 'Vin', CYAN) + wire(57, 108, 92, 108) + resH(118, 108, 'R1', pVal(p, 'R', '10k')) +
        wire(144, 108, 204, 108) + dot(180, 108) +
        opamp(236, 122, 'U1', true) + wire(272, 122, 298, 122) + diodeH(308, 122, 'D1', false, false, GREEN) +
        wire(318, 122, 358, 122, GREEN) + term(364, 122, 'Vout', GREEN) +
        wire(180, 108, 180, 62) + wire(180, 62, 212, 62) + resH(238, 62, 'Rf', pVal(p, 'R', '10k')) +
        wire(264, 62, 336, 62) + wire(336, 62, 336, 122) + dot(336, 122) +
        wire(204, 136, 180, 136) + wire(180, 136, 180, 168) + gnd(180, 168) +
        plotAxes(392, 48, 224, 144, 'Super-Diode (Zero Vf)', 'M420,158 Q444,68 468,158 L512,158 Q536,68 560,158 L594,158', GREEN, 'Vf_eff ≈ Vf / A_ol ≈ 0');
      return frame(t, 'Precision Op-Amp Rectifier (Super Diode) · Eliminates 0.7 V Drop', b, false);
    },
    opamp_peak_det: function (p, t) {
      const b = term(56, 108, 'Vin', CYAN) + wire(61, 108, 146, 108) +
        opamp(178, 122, 'BUF', false) + wire(214, 122, 240, 122) + diodeH(250, 122, 'D1', false, false, GREEN) +
        wire(260, 122, 358, 122, GREEN) + dot(300, 122) + wire(300, 122, 300, 142) +
        capV(300, 148, 'Ch', pVal(p, 'C', '1 µF')) + wire(300, 154, 300, 182) + gnd(300, 182) +
        wire(332, 122, 332, 182) + wire(332, 182, 126, 182) + wire(126, 182, 126, 136) + wire(126, 136, 146, 136) +
        term(364, 122, 'Vpk', GREEN) +
        infoStrip([
          ['Hold Cap', pVal(p, 'C', '1 µF'), CYAN],
          ['Mode', pVal(p, 'mode', 'Peak / S&H'), GREEN],
          ['Feedback', 'Zero Diode Drop', AMBER],
          ['Reset', 'MOSFET Bleed', PINK]
        ]);
      return frame(t, 'Op-Amp Peak Detector / Sample-and-Hold Stage', b, false);
    },
    sallen_key: function (p, t) {
      const b = term(44, 124, 'Vin', CYAN) + wire(49, 124, 68, 124) + resH(94, 124, 'R1', pVal(p, 'R', '10k')) +
        wire(120, 124, 144, 124) + dot(134, 124) + resH(168, 124, 'R2', pVal(p, 'R', '10k')) +
        wire(194, 124, 218, 124) + dot(204, 124) + wire(204, 124, 204, 154) +
        capV(204, 160, 'C2', pVal(p, 'C2', '10n')) + wire(204, 166, 204, 186) + gnd(204, 186) +
        wire(134, 124, 134, 62) + wire(134, 62, 224, 62) + capH(230, 62, 'C1', pVal(p, 'C1', '22n')) +
        wire(236, 62, 326, 62) + wire(326, 62, 326, 138) + opamp(252, 138, 'SK', false) +
        wire(288, 138, 356, 138, GREEN) + dot(326, 138) +
        wire(326, 138, 326, 178) + wire(326, 178, 220, 178) + wire(220, 178, 220, 152) +
        term(362, 138, 'Out', GREEN) +
        plotAxes(392, 48, 224, 144, pVal(p, 'resp', 'Butterworth') + ' 2nd-Order', 'M420,84 L486,84 C508,84 516,98 524,116 L588,166', GREEN, 'fc = ' + pVal(p, 'fc', '1 kHz') + ' · −40 dB/dec');
      return frame(t, 'Sallen-Key 2nd-Order Active Filter · Q = ' + pVal(p, 'Q', '0.707'), b, false);
    },
    mfb_filter: function (p, t) {
      const b = term(44, 114, 'Vin', CYAN) + wire(49, 114, 72, 114) + resH(98, 114, 'R1', pVal(p, 'R1', '10k')) +
        wire(124, 114, 160, 114) + dot(138, 114) + capH(166, 114, 'C1', pVal(p, 'C', '10n')) +
        wire(172, 114, 220, 114) + dot(196, 114) +
        wire(138, 114, 138, 56) + wire(138, 56, 224, 56) + capH(230, 56, 'C2', pVal(p, 'C2', '10n')) +
        wire(236, 56, 326, 56) + wire(326, 56, 326, 128) +
        wire(196, 114, 196, 86) + wire(196, 86, 224, 86) + resH(250, 86, 'R2', pVal(p, 'R2', '20k')) +
        wire(276, 86, 326, 86) + dot(326, 86) +
        opamp(252, 128, 'MFB', true) + wire(288, 128, 356, 128, GREEN) + dot(326, 128) +
        wire(220, 142, 198, 142) + wire(198, 142, 198, 174) + gnd(198, 174) +
        wire(138, 114, 138, 146) + resV(138, 170, 'R3', pVal(p, 'R3', '1k')) + gnd(138, 194) +
        term(362, 128, 'Out', GREEN) +
        plotAxes(392, 48, 224, 144, 'MFB Band-Pass Response', 'M420,162 Q468,156 498,86 Q508,68 518,86 Q548,156 592,162', CYAN, 'f0 = ' + pVal(p, 'fc', '1 kHz') + ' · Q = ' + pVal(p, 'Q', '5'));
      return frame(t, 'Multiple-Feedback (MFB) Active Band-Pass Filter Topology', b, false);
    },
    twin_t_notch: function (p, t) {
      const b = term(48, 96, 'Vin', CYAN) + wire(53, 96, 86, 96) + dot(86, 96) +
        resH(126, 74, 'R', pVal(p, 'R', '31.8k')) + resH(222, 74, 'R', pVal(p, 'R', '31.8k')) +
        capH(126, 126, 'C', pVal(p, 'C', '100n')) + capH(222, 126, 'C', pVal(p, 'C', '100n')) +
        wire(86, 74, 100, 74) + wire(152, 74, 196, 74) + wire(248, 74, 272, 74) +
        wire(86, 126, 120, 126) + wire(132, 126, 216, 126) + wire(228, 126, 272, 126) +
        wire(86, 74, 86, 126) + wire(272, 74, 272, 126) + dot(174, 74) + dot(174, 126) +
        capV(174, 152, '2C', pVal(p, 'C2', '200n')) + wire(174, 158, 174, 184) + gnd(174, 184) +
        wire(272, 100, 344, 100, GREEN) + term(350, 100, 'Out', GREEN) +
        plotAxes(384, 48, 232, 144, 'Notch Attenuation', 'M412,82 L470,82 Q494,84 500,164 Q506,84 530,82 L588,82', PINK, 'f_n = ' + pVal(p, 'f0', '50 Hz'));
      return frame(t, 'Twin-T Notch (Band-Reject) Filter · f_n = 1/(2πRC)', b, false);
    },
    wien_osc: function (p, t) {
      const b = opamp(222, 108, 'A=3', false) + wire(258, 108, 336, 108, GREEN) + dot(296, 108) +
        wire(296, 108, 296, 172) + wire(296, 172, 258, 172) + resH(232, 172, '2R1', pVal(p, 'Rf', '20k')) +
        wire(206, 172, 168, 172) + dot(168, 172) + wire(168, 172, 168, 122) + wire(168, 122, 190, 122) +
        resV(168, 196, 'R1', pVal(p, 'R1', '10k')).replace('220', '214') + gnd(168, 212).replace('y2="232"', 'y2="220"') +
        box(76, 70, 96, 62, 'R + C Lead', 'R || C Lag', AMBER) +
        wire(172, 94, 190, 94) + wire(296, 52, 296, 108) + wire(124, 52, 296, 52) + wire(124, 52, 124, 70) + gnd(124, 132) +
        term(344, 108, 'Sine', GREEN) +
        plotAxes(384, 48, 232, 144, 'Low-THD Sine Output', 'M412,118 Q434,68 456,118 T500,118 T544,118 T588,118', GREEN, 'f0 = ' + pVal(p, 'f0', '1 kHz'));
      return frame(t, 'Wien-Bridge Sine-Wave Oscillator · Av ≥ 3 · f0 = 1/(2πRC)', b, false);
    },
    allpass_filter: function (p, t) {
      const b = term(50, 114, 'Vin', CYAN) + wire(55, 114, 104, 114) + dot(104, 114) +
        wire(104, 114, 104, 108) + resH(142, 108, 'R', pVal(p, 'R', '10k')) + wire(168, 108, 204, 108) + dot(182, 108) +
        wire(182, 108, 182, 62) + wire(182, 62, 212, 62) + resH(238, 62, 'Rf=R', pVal(p, 'R', '10k')) +
        wire(264, 62, 306, 62) + wire(306, 62, 306, 122) + dot(306, 122) +
        wire(104, 114, 104, 136) + resH(142, 136, 'Rφ', pVal(p, 'R', '10k')) + wire(168, 136, 204, 136) + dot(182, 136) +
        wire(182, 136, 182, 162) + capV(182, 168, 'C', pVal(p, 'C', '15.9n')) + gnd(182, 174) +
        opamp(236, 122, 'φ', true) + wire(272, 122, 344, 122, GREEN) + term(350, 122, 'Out', GREEN) +
        plotAxes(384, 48, 232, 144, 'Flat |H|, Sweeping φ', 'M412,84 L588,84', CYAN, '0 dB · φ = −90° @ ' + pVal(p, 'f0', '1 kHz'));
      return frame(t, 'First-Order All-Pass Phase Shifter · |H(f)| = 1', b, false);
    },
    biquad_filter: function (p, t) {
      const b = box(36, 94, 102, 52, 'Σ Summer', 'Input', CYAN) +
        arrow(138, 120, 166, 120, GREEN) + box(166, 94, 104, 52, '∫ Integrator 1', '−1 / (sRC)', AMBER) +
        arrow(270, 120, 298, 120, GREEN) + box(298, 94, 104, 52, '∫ Integrator 2', '−1 / (sRC)', GREEN) +
        arrow(402, 120, 444, 120, GREEN) + box(444, 94, 156, 52, 'LP / BP / HP Outputs', pVal(p, 'f0', 'f0 = 1 kHz'), VIOLET) +
        wire(350, 146, 350, 182, PINK) + wire(350, 182, 87, 182, PINK) + arrow(87, 182, 87, 146, PINK) +
        '<text x="220" y="198" text-anchor="middle" fill="' + PINK + '" font-size="9.6" font-weight="700">State-Variable Feedback (Independent f0 &amp; Q Tuning)</text>';
      return frame(t, 'State-Variable / Tow-Thomas Biquad Active Filter', b, false);
    },
    active_crossover: function (p, t) {
      const b = term(52, 118, 'Audio', CYAN) + arrow(60, 118, 134, 118, CYAN) +
        box(134, 58, 164, 50, 'Low-Pass (24 dB/oct)', 'Woofer < ' + pVal(p, 'fc', '2.5 kHz'), AMBER) +
        box(134, 132, 164, 50, 'High-Pass (24 dB/oct)', 'Tweeter > ' + pVal(p, 'fc', '2.5 kHz'), GREEN) +
        arrow(298, 83, 350, 83, AMBER) + arrow(298, 157, 350, 157, GREEN) +
        box(350, 58, 108, 50, 'LF Amp', 'Woofer', AMBER) + box(350, 132, 108, 50, 'HF Amp', 'Tweeter', GREEN) +
        infoStrip([
          ['Crossover fc', pVal(p, 'fc', '2.5 kHz'), PINK],
          ['Alignment', pVal(p, 'align', 'Linkwitz-Riley'), CYAN]
        ]).replace(/x="438"/g, 'x="480"').replace(/x="448"/g, 'x="490"').replace(/x="612"/g, 'x="612"').replace(/width="184"/g, 'width="140"');
      return frame(t, 'Active Speaker Crossover Network · ' + pVal(p, 'fc', '2.5 kHz'), b, false);
    },
    tia_opamp: function (p, t) {
      const b = diodeV(92, 146, 'PD', false, true, CYAN) + gnd(92, 178) + wire(92, 156, 92, 178) + wire(92, 136, 92, 108) +
        wire(92, 108, 204, 108) + dot(176, 108) + wire(176, 108, 176, 66) + wire(176, 66, 212, 66) +
        resH(238, 66, 'Rf', pVal(p, 'Rf', '100 kΩ')) + wire(264, 66, 306, 66) + wire(306, 66, 306, 122) +
        dot(194, 66) + dot(282, 66) + wire(194, 66, 194, 44) + wire(194, 44, 233, 44) +
        capH(238, 44, 'Cf', pVal(p, 'Cf', '10 pF')) + wire(243, 44, 282, 44) + wire(282, 44, 282, 66) +
        opamp(236, 122, 'TIA', true) + wire(204, 136, 176, 136) + wire(176, 136, 176, 168) + gnd(176, 168) +
        wire(272, 122, 352, 122, GREEN) + term(358, 122, 'Vout', GREEN) +
        infoStrip([
          ['Gain (V/I)', pVal(p, 'Rf', '100 kΩ'), GREEN],
          ['Output', 'Vout = +I_in·Rf', CYAN],
          ['Comp Cap Cf', pVal(p, 'Cf', '10 pF'), AMBER],
          ['Use', 'Photodiode / Sensor', PINK]
        ]);
      return frame(t, 'Transimpedance (Current-to-Voltage) Amplifier', b, false);
    },
    howland_ccs: function (p, t) {
      const b = term(50, 108, 'Vin', CYAN) + wire(55, 108, 92, 108) + resH(118, 108, 'R1', pVal(p, 'R', '10k')) +
        wire(144, 108, 204, 108) + dot(176, 108) + wire(176, 108, 176, 58) + wire(176, 58, 212, 58) +
        resH(238, 58, 'R2', pVal(p, 'R', '10k')) + wire(264, 58, 306, 58) + wire(306, 58, 306, 122) + dot(306, 122) +
        opamp(236, 122, 'I-SRC', true) +
        wire(204, 136, 176, 136) + dot(176, 136) + wire(176, 136, 176, 166) + dot(176, 166) +
        wire(176, 166, 212, 166) + resH(238, 166, 'R4', pVal(p, 'R', '10k')) +
        wire(264, 166, 306, 166) + wire(306, 166, 306, 122) +
        wire(176, 166, 122, 166) + resV(122, 188, 'R3', pVal(p, 'R', '10k')) + gnd(122, 212).replace('y2="232"', 'y2="220"') +
        wire(176, 166, 176, 198, GREEN) + wire(176, 198, 338, 198, GREEN) + resV(338, 174, 'RL', 'Load') + gnd(338, 148) +
        wire(272, 122, 306, 122, GREEN) + wire(338, 198, 358, 198, GREEN) + term(364, 198, 'I_L', GREEN) +
        infoStrip([
          ['I_out', pVal(p, 'Iout', '−Vin / R1'), GREEN],
          ['Topology', 'Howland Pump', CYAN],
          ['Match', 'R1·R4 = R2·R3', AMBER],
          ['Load', 'Grounded @ (+)', PINK]
        ]);
      return frame(t, 'Howland Precision Voltage-to-Current Source', b, false);
    },
    gyrator_opamp: function (p, t) {
      const b = term(56, 82, 'L_eq', VIOLET) + wire(61, 82, 134, 82) + dot(108, 82) +
        resH(160, 82, 'R1', pVal(p, 'R1', '10k')) + wire(186, 82, 316, 82) + wire(316, 82, 316, 122) + dot(316, 122) +
        wire(108, 82, 108, 132) + capH(144, 132, 'C', pVal(p, 'C', '10 nF')) + wire(108, 132, 138, 132) +
        wire(150, 132, 214, 132) + dot(182, 132) + resV(182, 166, 'R2', pVal(p, 'R2', '1k')) + wire(182, 132, 182, 142) + gnd(182, 190).replace('y2="210"', 'y2="204"') +
        opamp(246, 118, 'GYR', true) + wire(214, 104, 198, 104) + wire(198, 104, 198, 82) + dot(198, 82) +
        wire(282, 118, 344, 118, GREEN) + term(350, 118, 'Buf', GREEN) +
        infoStrip([
          ['L_eq ≈ R1·R2·C', pVal(p, 'Leq', '100 mH'), VIOLET],
          ['Realizes', 'Inductorless Tank', GREEN],
          ['R1 / R2', pVal(p, 'R1', '10k') + ' / ' + pVal(p, 'R2', '1k'), AMBER],
          ['Use', 'Active EQ / Filters', CYAN]
        ]);
      return frame(t, 'Op-Amp Gyrator — Active Simulated Inductor', b, false);
    },
    bjt_ce: function (p, t) {
      const b = vcc(226, 48, pVal(p, 'Vcc', '12 V')) +
        resV(154, 86, 'R1', pVal(p, 'R1', '47k')) + wire(154, 48, 226, 48) + wire(154, 48, 154, 62) +
        wire(154, 110, 154, 148) + dot(154, 128) + resV(154, 168, 'R2', pVal(p, 'R2', '10k')) + gnd(154, 192) +
        resV(226, 74, 'RC', pVal(p, 'RC', '2.2k')) + wire(226, 48, 226, 50) + dot(226, 100) +
        bjtNpn(216, 128, pVal(p, 'q', '2N3904')) + wire(154, 128, 194, 128) +
        resV(226, 174, 'RE', pVal(p, 'RE', '470 Ω')) + gnd(226, 198).replace('y2="218"', 'y2="210"') +
        capH(104, 128, 'Cin', '1 µF') + wire(110, 128, 154, 128) + term(56, 128, 'Vin', CYAN) +
        capH(284, 100, 'Cout', '1 µF') + wire(226, 100, 278, 100) + wire(290, 100, 344, 100, GREEN) + term(350, 100, 'Vout', GREEN) +
        infoStrip([
          ['Gain |Av|', pVal(p, 'gain', '≈ RC/RE'), GREEN],
          ['Phase Shift', '180° (Inverted)', PINK],
          ['Biasing', pVal(p, 'bias', 'Voltage Divider'), AMBER],
          ['Supply', pVal(p, 'Vcc', '12 V'), RED]
        ]);
      return frame(t, 'BJT Common-Emitter Amplifier Stage', b, false);
    },
    bjt_cc: function (p, t) {
      const b = vcc(226, 48, pVal(p, 'Vcc', '12 V')) +
        bjtNpn(216, 120, pVal(p, 'q', '2N2222')) + wire(226, 48, 226, 92) +
        capH(116, 120, 'Cin', '1 µF') + term(64, 120, 'Vin', CYAN) + wire(122, 120, 194, 120) +
        dot(226, 154) + resV(226, 176, 'RE', pVal(p, 'RE', '1 kΩ')) + gnd(226, 200).replace('y2="220"', 'y2="212"') +
        capH(288, 154, 'Cout', '10 µF') + wire(226, 154, 282, 154) + wire(294, 154, 348, 154, GREEN) + term(354, 154, 'Vout', GREEN) +
        infoStrip([
          ['Voltage Gain', 'Av ≈ +1 (Buffer)', GREEN],
          ['Phase Shift', '0° (In-Phase)', CYAN],
          ['Current Gain', '≈ β + 1', AMBER],
          ['Output Z', 'Low (Impedance Match)', PINK]
        ]);
      return frame(t, 'BJT Common-Collector (Emitter Follower) Buffer', b, false);
    },
    bjt_cb: function (p, t) {
      const b = vcc(226, 48, pVal(p, 'Vcc', '12 V')) + resV(226, 74, 'RC', pVal(p, 'RC', '2.2k')) +
        bjtNpn(216, 128, pVal(p, 'q', 'RF NPN')) + wire(194, 128, 148, 128) + gnd(148, 128) +
        term(116, 168, 'Vin (E)', CYAN) + capH(154, 168, 'Cin', '100 nF') + wire(160, 168, 226, 168) + dot(226, 168) +
        resV(226, 186, 'RE', pVal(p, 'RE', '1 kΩ')) + gnd(226, 210).replace('y2="230"', 'y2="220"') + wire(226, 100, 340, 100, GREEN) + term(346, 100, 'Vout', GREEN) +
        infoStrip([
          ['Phase Shift', '0° (Non-Inv)', GREEN],
          ['Input Z', 'Low (re ≈ 25Ω/IE)', CYAN],
          ['Bandwidth', 'Wide (No Miller)', PINK],
          ['Use', 'RF Preamp / Cascode', AMBER]
        ]);
      return frame(t, 'BJT Common-Base High-Frequency Amplifier', b, false);
    },
    bjt_darlington: function (p, t) {
      const b = vcc(260, 48, pVal(p, 'Vcc', '12 V')) + wire(190, 62, 260, 62) + wire(260, 48, 260, 96) +
        bjtNpn(180, 90, 'Q1') + wire(190, 118, 190, 124) + wire(190, 124, 228, 124) +
        bjtNpn(250, 124, 'Q2') + wire(190, 62, 190, 62) + dot(260, 62) +
        term(72, 90, 'Ib', CYAN) + resH(120, 90, 'Rb', pVal(p, 'Rb', '10k')) + wire(146, 90, 158, 90) +
        wire(260, 152, 260, 160) + resV(260, 184, 'RL', pVal(p, 'RL', '8 Ω')) + gnd(260, 208).replace('y2="228"', 'y2="216"') +
        infoStrip([
          ['Total β', 'β₁ × β₂ (≈ 5,000+)', GREEN],
          ['V_BE (total)', '≈ 1.4 V (2 drops)', AMBER],
          ['Type', pVal(p, 'type', 'Darlington / Sziklai'), CYAN],
          ['IC Example', pVal(p, 'ic', 'TIP122 / ULN2003'), PINK]
        ]);
      return frame(t, 'Darlington High-Gain Compound Transistor Pair', b, false);
    },
    bjt_cascode: function (p, t) {
      const b = vcc(226, 48, pVal(p, 'Vcc', '12 V')) + resV(226, 68, 'RL', pVal(p, 'RC', '2.2k')) +
        bjtNpn(216, 108, 'Q2 (CB)') + bjtNpn(216, 168, 'Q1 (CE)') + wire(226, 136, 226, 140) +
        term(86, 168, 'Vin', CYAN) + wire(91, 168, 194, 168) +
        term(116, 108, 'Vbias', AMBER) + wire(121, 108, 194, 108) +
        wire(226, 82, 344, 82, GREEN) + term(350, 82, 'Vout', GREEN) + gnd(226, 196).replace('y2="216"', 'y2="210"') +
        infoStrip([
          ['Key Benefit', 'Eliminates Miller Cap', GREEN],
          ['Bandwidth', 'Very Wide (RF/IF)', PINK],
          ['Output Z', 'Very High (gm·ro²)', CYAN],
          ['Stages', 'CE + CB Stack', AMBER]
        ]);
      return frame(t, 'Cascode Amplifier (Common-Emitter + Common-Base)', b, false);
    },
    bjt_diff_pair: function (p, t) {
      const b = vcc(150, 48, 'Vcc') + vcc(290, 48, 'Vcc') +
        resV(150, 72, 'RC1', pVal(p, 'RC', '10k')) + resV(290, 72, 'RC2', pVal(p, 'RC', '10k')) +
        dot(150, 96) + wire(150, 96, 98, 96, GREEN) + term(92, 96, 'Vo1', GREEN) +
        dot(290, 96) + wire(290, 96, 342, 96, GREEN) + term(348, 96, 'Vo2', GREEN) +
        bjtNpn(140, 122, 'Q1') + bjtNpn(280, 122, 'Q2') +
        wire(150, 150, 220, 162) + wire(290, 150, 220, 162) + resV(220, 184, 'R_EE', pVal(p, 'Iee', '1 mA tail')) + gnd(220, 208).replace('y2="228"', 'y2="216"') +
        term(70, 122, 'Vin+', CYAN) + wire(75, 122, 118, 122) +
        term(360, 122, 'Vin−', CYAN) + wire(302, 122, 355, 122) +
        infoStrip([
          ['Output', 'Ad(V1 − V2)', GREEN],
          ['CMRR', 'High (Tail Source)', PINK],
          ['Matched Pair', 'Q1 = Q2', CYAN],
          ['Role', 'Op-Amp Input Stage', AMBER]
        ]);
      return frame(t, 'Emitter-Coupled Differential Amplifier Pair', b, false);
    },
    bjt_current_mirror: function (p, t) {
      const b = vcc(148, 48, pVal(p, 'Vcc', '12 V')) + resV(148, 76, 'Rref', pVal(p, 'Rref', '10k')) +
        bjtNpn(138, 134, 'Q1 (Ref)') + bjtNpn(276, 134, 'Q2 (Out)') +
        wire(116, 134, 254, 134, AMBER) + wire(148, 102, 116, 102) + wire(116, 102, 116, 134) + dot(116, 134) +
        wire(286, 106, 286, 72, GREEN) + term(286, 66, 'I_out', GREEN) +
        gnd(148, 162) + gnd(286, 162) +
        infoStrip([
          ['I_ref', pVal(p, 'Iref', '1.1 mA'), CYAN],
          ['I_out', pVal(p, 'Iout', '≈ I_ref'), GREEN],
          ['Variant', pVal(p, 'type', 'Simple / Wilson'), PINK],
          ['Compliance', 'High Output Z', AMBER]
        ]);
      return frame(t, 'Matched Current Mirror Active Bias / Load', b, false);
    },
    bjt_pushpull: function (p, t) {
      const b = vcc(236, 46, '+Vcc') + bjtNpn(226, 86, 'Q1 (NPN)') +
        bjtPnp(226, 158, 'Q2 (PNP)') + wire(236, 114, 236, 130) + dot(236, 122) +
        wire(236, 186, 236, 198, CYAN) + '<text x="236" y="211" text-anchor="middle" fill="' + CYAN + '" font-size="10" font-weight="700" font-family="system-ui,sans-serif">−Vcc / GND</text>' +
        term(76, 122, 'Vin', CYAN) + wire(81, 122, 136, 122) +
        wire(136, 86, 204, 86) + wire(136, 158, 204, 158) + wire(136, 86, 136, 158) +
        wire(236, 122, 342, 122, GREEN) + capH(284, 122, 'Cc', '470µF') + resV(342, 152, 'RL', pVal(p, 'RL', '8 Ω')) + gnd(342, 176) +
        infoStrip([
          ['Class', pVal(p, 'cls', 'Class-AB'), PINK],
          ['Max Eff.', pVal(p, 'eff', '78.5%'), GREEN],
          ['Load RL', pVal(p, 'RL', '8 Ω'), CYAN],
          ['Crossover', 'D1/D2 Bias Fixed', AMBER]
        ]);
      return frame(t, 'Complementary Push-Pull Power Amplifier Stage', b, false);
    },
    bjt_relay_driver: function (p, t) {
      const b = vcc(250, 48, pVal(p, 'Vcoil', '12 V')) +
        indV(250, 78, 'Coil', pVal(p, 'coil', 'Relay')) +
        diodeV(308, 78, '1N4007', false, true, PINK) + wire(250, 52, 308, 52) + wire(250, 106, 308, 106) +
        bjtNpn(240, 146, pVal(p, 'q', 'BC547')) + gnd(250, 174) +
        term(62, 146, 'MCU', CYAN) + resH(132, 146, 'Rb', pVal(p, 'Rb', '1 kΩ')) + wire(158, 146, 218, 146) +
        infoStrip([
          ['Flyback', '1N4007 Clamp', PINK],
          ['Drive', pVal(p, 'vin', '3.3 / 5 V GPIO'), CYAN],
          ['Load', pVal(p, 'coil', 'Relay / Solenoid'), AMBER],
          ['Switch', pVal(p, 'q', 'Low-Side NPN'), GREEN]
        ]);
      return frame(t, 'Low-Side Transistor Relay / Solenoid Driver with Flyback Diode', b, false);
    },
    bjt_hbridge: function (p, t) {
      const b = vcc(218, 48, pVal(p, 'Vin', '12 V')) +
        wire(138, 54, 298, 54) + wire(138, 186, 298, 186) + gnd(218, 186) +
        box(116, 66, 46, 36, 'Q1', 'HI-L', CYAN) + box(274, 66, 46, 36, 'Q2', 'HI-R', CYAN) +
        box(116, 140, 46, 36, 'Q3', 'LO-L', GREEN) + box(274, 140, 46, 36, 'Q4', 'LO-R', GREEN) +
        wire(139, 102, 139, 140) + wire(297, 102, 297, 140) +
        wire(139, 121, 188, 121) + wire(248, 121, 297, 121) +
        '<circle cx="218" cy="121" r="26" fill="' + CARD + '" stroke="' + AMBER + '" stroke-width="2.2"/>' +
        '<text x="218" y="125" text-anchor="middle" fill="' + AMBER + '" font-size="13" font-weight="800">M</text>' +
        infoStrip([
          ['Direction', 'FWD / REV / BRAKE', GREEN],
          ['Control', 'PWM Speed', CYAN],
          ['IC Option', pVal(p, 'ic', 'L293D / L298N'), PINK],
          ['Supply', pVal(p, 'Vin', '6–24 V'), RED]
        ]);
      return frame(t, 'H-Bridge Bidirectional DC Motor / Inverter Bridge', b, false);
    },
    mosfet_cs: function (p, t) {
      const b = vcc(226, 48, pVal(p, 'Vdd', '12 V')) + resV(226, 74, 'RD', pVal(p, 'RD', '4.7k')) +
        nmos(216, 128, pVal(p, 'q', '2N7000')) + resV(226, 174, 'RS', pVal(p, 'RS', '1k')) + gnd(226, 198).replace('y2="218"', 'y2="210"') +
        term(62, 136, 'Vin', CYAN) + capH(120, 136, 'Cg', '100n') + wire(126, 136, 194, 136) +
        wire(226, 100, 340, 100, GREEN) + term(346, 100, 'Vout', GREEN) +
        infoStrip([
          ['Gain |Av|', '≈ gm · RD', GREEN],
          ['Input Z', 'Gate Insulated (GΩ)', CYAN],
          ['Phase Shift', '180° (Inverted)', PINK],
          ['Topology', 'MOSFET CS', VIOLET]
        ]);
      return frame(t, 'MOSFET Common-Source Amplifier Stage', b, false);
    },
    mosfet_switch: function (p, t) {
      const b = vcc(250, 48, pVal(p, 'Vload', '24 V')) + resV(250, 76, 'Load', pVal(p, 'load', 'Motor/LED')) +
        nmos(240, 136, pVal(p, 'q', 'IRLZ44N')) + gnd(250, 164) +
        term(56, 144, 'PWM', CYAN) + resH(122, 144, 'Rg', pVal(p, 'Rg', '100 Ω')) + wire(148, 144, 218, 144) +
        resV(182, 172, 'Rpd', '10k') + gnd(182, 196).replace('y2="216"', 'y2="210"') +
        infoStrip([
          ['RDS(on)', pVal(p, 'rds', 'Low mΩ'), GREEN],
          ['Gate Drive', pVal(p, 'vgs', 'Logic 3.3/5V'), CYAN],
          ['Pull-Down', '10 kΩ Safe Off', AMBER],
          ['Switch', pVal(p, 'q', 'N-MOSFET'), VIOLET]
        ]);
      return frame(t, 'Low-Side Logic-Level N-MOSFET Power Switch', b, false);
    },
    mosfet_cmos_inv: function (p, t) {
      const b = vcc(218, 48, pVal(p, 'Vdd', '3.3 / 5 V')) +
        box(188, 66, 60, 40, 'PMOS', 'Pull-Up', VIOLET) +
        box(188, 136, 60, 40, 'NMOS', 'Pull-Down', CYAN) +
        wire(218, 48, 218, 66) + wire(218, 106, 218, 136) + wire(218, 176, 218, 190) + gnd(218, 190) +
        dot(218, 121) + wire(218, 121, 344, 121, GREEN) + term(350, 121, 'OUT = A̅', GREEN) +
        term(86, 121, 'IN (A)', CYAN) + wire(91, 121, 146, 121) +
        wire(146, 86, 188, 86) + wire(146, 156, 188, 156) + wire(146, 86, 146, 156) +
        plotAxes(388, 48, 228, 144, 'CMOS VTC Transfer Curve', 'M416,74 L486,74 C502,74 504,162 520,162 L588,162', VIOLET, 'Zero Static Power · Rail-to-Rail');
      return frame(t, 'CMOS Inverter — Complementary PMOS + NMOS Pair', b, false);
    },
    mosfet_cmos_gate: function (p, t) {
      const b = vcc(218, 48, 'VDD') +
        box(156, 64, 124, 42, 'PUN (PMOS)', pVal(p, 'pun', 'Parallel / Series'), VIOLET) +
        box(156, 136, 124, 42, 'PDN (NMOS)', pVal(p, 'pdn', 'Series / Parallel'), CYAN) +
        wire(218, 106, 218, 136) + dot(218, 121) + wire(218, 121, 340, 121, GREEN) + term(346, 121, 'Y', GREEN) +
        gnd(218, 178) + term(84, 86, 'A, B…', CYAN) + wire(90, 86, 156, 86) + wire(90, 156, 156, 156) +
        infoStrip([
          ['Gate', pVal(p, 'gate', 'CMOS NAND2'), GREEN],
          ['Transistors', pVal(p, 'count', '4T / 6T'), VIOLET],
          ['Static I', '≈ 0 (Leakage)', CYAN],
          ['Logic', pVal(p, 'expr', 'Y = (A·B)̅'), AMBER]
        ]);
      return frame(t, 'Static CMOS Logic Gate · Pull-Up + Pull-Down Network', b, false);
    },
    jfet_cs: function (p, t) {
      const b = vcc(226, 48, pVal(p, 'Vdd', '15 V')) + resV(226, 74, 'RD', pVal(p, 'RD', '3.3k')) +
        jfetN(216, 128, pVal(p, 'q', 'JFET')) + resV(226, 174, 'RS', pVal(p, 'RS', '1k')) + gnd(226, 198).replace('y2="218"', 'y2="210"') +
        term(62, 136, 'Vin', CYAN) + dot(136, 136) + resV(136, 168, 'RG', '1 MΩ') + wire(67, 136, 194, 136) + gnd(136, 192).replace('y2="212"', 'y2="208"') +
        wire(226, 100, 340, 100, GREEN) + term(346, 100, 'Vout', GREEN) +
        infoStrip([
          ['Mode', 'Depletion (Idss)', CYAN],
          ['Input Z', '> 100 MΩ', GREEN],
          ['Noise', 'Ultra-Low Audio', PINK],
          ['Bias', 'Self-Bias RS', AMBER]
        ]);
      return frame(t, 'JFET Common-Source Self-Biased Amplifier', b, false);
    },
    scr_phase: function (p, t) {
      const b = term(56, 102, 'AC Line', CYAN) + wire(61, 102, 174, 102) +
        diodeH(184, 102, 'SCR', false, false, VIOLET) + wire(194, 113, 212, 144, PINK) +
        '<text x="216" y="150" fill="' + PINK + '" font-size="10" font-weight="700">Gate α</text>' +
        wire(194, 102, 318, 102, GREEN) + resV(276, 138, 'Load', pVal(p, 'load', 'Heater/Motor')) + gnd(276, 162) +
        plotAxes(384, 48, 232, 144, 'Phase-Controlled Wave', 'M412,158 L442,158 L442,84 Q456,66 472,158 L544,158 L544,84 Q558,66 574,158', VIOLET, 'Firing Angle α = ' + pVal(p, 'alpha', '0–180°'));
      return frame(t, 'SCR Controlled Rectifier / AC Phase-Control Circuit', b, false);
    },
    triac_dimmer: function (p, t) {
      const b = term(56, 92, 'AC Mains', RED) + wire(61, 92, 128, 92) +
        box(128, 72, 92, 40, pVal(p, 'load', 'Lamp / Fan'), 'Load', AMBER) +
        wire(220, 92, 272, 92) + box(246, 118, 76, 40, 'TRIAC', pVal(p, 'ic', 'BT136'), VIOLET) +
        wire(284, 92, 284, 118) + wire(284, 158, 284, 184) + gnd(284, 184) +
        box(122, 126, 76, 36, 'DIAC DB3', 'R-C Phase', CYAN) + arrow(198, 144, 246, 144, PINK) +
        plotAxes(384, 48, 232, 144, 'Bidirectional AC Chop', 'M412,122 L434,122 L434,74 Q450,80 462,122 L494,122 L494,166 Q510,160 522,122', AMBER, 'Full-Cycle 0–100% Control');
      return frame(t, 'TRIAC + DIAC AC Dimmer / Motor Speed Regulator', b, false);
    },
    ujt_relax: function (p, t) {
      const b = vcc(148, 48, 'Vbb') + resV(148, 76, 'R', pVal(p, 'R', '22k')) + dot(148, 118) +
        capV(148, 154, 'C', pVal(p, 'C', '0.1 µF')) + gnd(148, 178) +
        box(212, 96, 86, 44, pVal(p, 'dev', 'UJT 2N2646'), 'η ≈ 0.65', VIOLET) +
        wire(148, 118, 212, 118) + gnd(255, 140) +
        plotAxes(384, 48, 232, 144, 'Sawtooth Relaxation', 'M412,158 L466,76 L466,158 L520,76 L520,158 L574,76 L574,158', GREEN, 'f ≈ 1 / (R·C·ln(1/(1−η)))');
      return frame(t, 'Relaxation Sawtooth / Pulse Trigger Oscillator', b, false);
    },
    reg_linear_3pin: function (p, t) {
      const b = term(56, 108, pVal(p, 'Vin', '12 V'), RED) + wire(61, 108, 158, 108) +
        dot(114, 108) + wire(114, 108, 114, 134) + capV(114, 140, 'Cin', '0.33 µF') + gnd(114, 158) +
        box(158, 86, 116, 46, pVal(p, 'ic', 'LM7805'), 'IN · GND · OUT', GREEN) +
        wire(216, 132, 216, 172) + gnd(216, 172) +
        wire(274, 108, 356, 108, GREEN) + dot(314, 108) + wire(314, 108, 314, 134) +
        capV(314, 140, 'Cout', '0.1 µF') + gnd(314, 158) + term(362, 108, pVal(p, 'Vout', '5.0 V'), GREEN) +
        infoStrip([
          ['Regulator', pVal(p, 'ic', 'LM7805'), GREEN],
          ['Output', pVal(p, 'Vout', '5.0 V DC'), CYAN],
          ['Max Current', pVal(p, 'Iout', '1.0 A'), AMBER],
          ['Dropout', pVal(p, 'drop', '≈ 2 V'), PINK]
        ]);
      return frame(t, 'Fixed 3-Terminal Linear Voltage Regulator · ' + pVal(p, 'Vout', '5 V'), b, false);
    },
    reg_lm317: function (p, t) {
      const b = term(56, 98, pVal(p, 'Vin', '18 V'), RED) + wire(61, 98, 154, 98) +
        box(154, 76, 116, 46, pVal(p, 'ic', 'LM317'), 'IN · ADJ · OUT', GREEN) +
        wire(270, 98, 356, 98, GREEN) + dot(312, 98) + wire(312, 98, 312, 116) +
        resV(312, 138, 'R1', pVal(p, 'R1', '240 Ω')) + wire(312, 162, 312, 162) + dot(312, 162) +
        resV(312, 186, 'R2', pVal(p, 'R2', '720 Ω')) + gnd(312, 210).replace('y2="230"', 'y2="216"') +
        wire(212, 122, 212, 162) + wire(212, 162, 312, 162, AMBER) + term(362, 98, pVal(p, 'Vout', '5.0 V'), GREEN) +
        infoStrip([
          ['Vout Set', pVal(p, 'Vout', '5.0 V'), GREEN],
          ['R1 / R2', pVal(p, 'R1', '240 Ω') + ' / ' + pVal(p, 'R2', '720 Ω'), AMBER],
          ['Vref', '1.25 V Internal', CYAN],
          ['Formula', '1.25·(1 + R2/R1)', PINK]
        ]);
      return frame(t, 'Adjustable Linear Regulator (' + pVal(p, 'ic', 'LM317') + ') · ' + pVal(p, 'Vout', '5 V'), b, false);
    },
    reg_tl431: function (p, t) {
      const b = term(56, 86, pVal(p, 'Vin', '12 V'), RED) + wire(61, 86, 124, 86) +
        resH(150, 86, 'Rs', pVal(p, 'Rs', '470 Ω')) + wire(176, 86, 356, 86, GREEN) +
        dot(224, 86) + diodeV(224, 132, 'TL431', true, true, PINK) + wire(224, 142, 224, 178) + gnd(224, 178) +
        dot(304, 86) + resV(304, 112, 'R1', pVal(p, 'R1', '10k')) + dot(304, 136) +
        resV(304, 162, 'R2', pVal(p, 'R2', '10k')) + gnd(304, 186) +
        wire(234, 136, 304, 136, AMBER) + term(362, 86, pVal(p, 'Vout', '5.0 V'), GREEN) +
        infoStrip([
          ['Ref Voltage', '2.50 V ± 0.5%', PINK],
          ['Target Vout', pVal(p, 'Vout', '5.0 V'), GREEN],
          ['Formula', '2.5·(1 + R1/R2)', CYAN],
          ['Shunt I', '1–100 mA', AMBER]
        ]);
      return frame(t, 'TL431 Programmable Shunt Voltage Reference', b, false);
    },
    dc_buck: function (p, t) {
      const b = term(48, 92, pVal(p, 'Vin', '12 V'), RED) + wire(53, 92, 92, 92) +
        box(92, 74, 58, 36, 'SW', 'MOSFET', VIOLET) + wire(150, 92, 188, 92) + dot(188, 92) +
        indH(222, 92, 'L', pVal(p, 'L', '47 µH')) + wire(250, 92, 356, 92, GREEN) +
        diodeV(188, 134, 'D_fw', false, true, PINK) + wire(188, 144, 188, 178) +
        dot(304, 92) + capV(304, 130, 'Cout', pVal(p, 'C', '470 µF')) + wire(304, 92, 304, 124) + wire(304, 136, 304, 178) +
        wire(48, 178, 362, 178, '#64748b') + gnd(188, 178) + term(362, 92, pVal(p, 'Vout', '5 V'), GREEN) +
        infoStrip([
          ['Conversion', pVal(p, 'Vin', '12V') + ' → ' + pVal(p, 'Vout', '5V'), GREEN],
          ['Duty Cycle D', pVal(p, 'D', '41.7%'), AMBER],
          ['Inductor L', pVal(p, 'L', '47 µH'), VIOLET],
          ['Efficiency', pVal(p, 'eff', '≈ 90%'), CYAN]
        ]);
      return frame(t, 'Synchronous / Asynchronous Buck (Step-Down) Converter', b, false);
    },
    dc_boost: function (p, t) {
      const b = term(48, 92, pVal(p, 'Vin', '5 V'), RED) + wire(53, 92, 96, 92) +
        indH(124, 92, 'L', pVal(p, 'L', '100 µH')) + wire(152, 92, 238, 92) + dot(188, 92) +
        box(160, 126, 56, 36, 'SW', 'MOSFET', VIOLET) + wire(188, 92, 188, 126) + wire(188, 162, 188, 180) +
        diodeH(248, 92, 'D', false, false, PINK) + wire(258, 92, 356, 92, GREEN) +
        dot(308, 92) + wire(308, 92, 308, 126) + capV(308, 132, 'Cout', pVal(p, 'C', '220 µF')) + wire(308, 138, 308, 180) +
        wire(48, 180, 362, 180, '#64748b') + gnd(188, 180) + term(362, 92, pVal(p, 'Vout', '12 V'), GREEN) +
        infoStrip([
          ['Conversion', pVal(p, 'Vin', '5V') + ' → ' + pVal(p, 'Vout', '12V'), GREEN],
          ['Duty Cycle D', pVal(p, 'D', '58.3%'), AMBER],
          ['Formula', 'Vout = Vin/(1−D)', CYAN],
          ['Inductor L', pVal(p, 'L', '100 µH'), VIOLET]
        ]);
      return frame(t, 'Boost (Step-Up) Switch-Mode DC–DC Converter', b, false);
    },
    dc_buck_boost: function (p, t) {
      const b = term(48, 92, pVal(p, 'Vin', '12 V'), RED) + wire(53, 92, 88, 92) +
        box(88, 74, 54, 36, 'SW', 'PWM', VIOLET) + wire(142, 92, 246, 92) + dot(188, 92) +
        indV(188, 132, 'L', pVal(p, 'L', '100 µH')) + wire(188, 160, 188, 180) +
        diodeH(256, 92, 'D', false, true, PINK) + wire(266, 92, 356, 92, GREEN) +
        dot(310, 92) + wire(310, 92, 310, 126) + capV(310, 132, 'Cout', '470 µF') + wire(310, 138, 310, 180) +
        wire(48, 180, 362, 180, '#64748b') + gnd(188, 180) + term(362, 92, pVal(p, 'Vout', '−12 V'), GREEN) +
        infoStrip([
          ['Polarity', pVal(p, 'pol', 'Inverting'), PINK],
          ['Formula', '|Vout| = Vin·D/(1−D)', CYAN],
          ['Duty Cycle', pVal(p, 'D', '50%'), AMBER],
          ['Topology', pVal(p, 'type', 'Buck-Boost'), GREEN]
        ]);
      return frame(t, 'Buck-Boost (Step-Up / Step-Down) DC–DC Converter', b, false);
    },
    dc_flyback: function (p, t) {
      const b = term(48, 86, pVal(p, 'Vin', '230 VAC/DC'), RED) +
        box(122, 62, 76, 94, 'Coupled L', 'Np : Ns', VIOLET) +
        dot(132, 74, AMBER) + dot(188, 142, AMBER) +
        wire(54, 86, 122, 86) + wire(122, 132, 96, 132) +
        box(68, 146, 56, 32, 'MOSFET', 'PWM', CYAN) + wire(96, 132, 96, 146) + gnd(96, 178) +
        wire(198, 86, 250, 86) + diodeH(260, 86, 'D_s', false, false, GREEN) + wire(270, 86, 360, 86, GREEN) +
        dot(316, 86) + capV(316, 124, 'Cout', '1000 µF') + wire(316, 86, 316, 118) + wire(316, 130, 316, 176) +
        wire(198, 132, 360, 132, '#64748b') + wire(316, 176, 198, 176, '#64748b') + term(366, 86, pVal(p, 'Vout', '12 V Iso'), GREEN) +
        infoStrip([
          ['Isolation', 'Galvanic (Xfrm)', GREEN],
          ['Controller', pVal(p, 'ic', 'UC3842'), CYAN],
          ['Freq', pVal(p, 'fsw', '65 kHz'), AMBER],
          ['Output', pVal(p, 'Vout', '12 V / 2 A'), PINK]
        ]);
      return frame(t, 'Isolated Flyback SMPS Converter', b, false);
    },
    dc_sepic: function (p, t) {
      const b = term(48, 88, pVal(p, 'Vin', '12 V'), RED) + indH(104, 88, 'L1', pVal(p, 'L', '47 µH')) +
        capH(182, 88, 'Cp', '10 µF') + diodeH(270, 88, 'D', false, false, PINK) +
        wire(54, 88, 76, 88) + wire(132, 88, 176, 88) + wire(188, 88, 258, 88) + wire(282, 88, 356, 88, GREEN) +
        box(134, 126, 48, 32, 'SW', 'PWM', VIOLET) + wire(158, 88, 158, 126) + gnd(158, 158) +
        indV(218, 134, 'L2', pVal(p, 'L', '47 µH')) + wire(218, 88, 218, 106) + gnd(218, 162) +
        capV(318, 134, 'Cout', '220 µF') + wire(318, 88, 318, 128) + gnd(318, 140) + term(362, 88, pVal(p, 'Vout', '12 V'), GREEN) +
        infoStrip([
          ['Polarity', 'Non-Inverting!', GREEN],
          ['Conversion', 'Buck or Boost', CYAN],
          ['Coupling Cap', 'Cp Blocks DC', AMBER],
          ['Topology', pVal(p, 'type', 'SEPIC / Ćuk'), PINK]
        ]);
      return frame(t, 'SEPIC / Ćuk Non-Inverting Step-Up/Down DC–DC Converter', b, false);
    },
    dc_inverter_hbridge: function (p, t) {
      const b = term(52, 118, pVal(p, 'Vin', '48 VDC'), RED) +
        box(122, 62, 118, 114, 'SPWM H-Bridge', 'Q1–Q4 MOSFET/IGBT', VIOLET) +
        wire(58, 118, 122, 118) + arrow(240, 118, 274, 118, GREEN) +
        box(274, 88, 86, 60, 'LC Filter', '50 / 60 Hz', CYAN) +
        arrow(360, 118, 398, 118, AMBER) +
        plotAxes(398, 56, 218, 132, 'Filtered AC Output', 'M424,122 Q446,72 468,122 T512,122 T556,122 T592,122', AMBER, pVal(p, 'Vout', '230 VAC · 50 Hz'));
      return frame(t, 'DC→AC Sine-Wave Inverter (H-Bridge + LC Filter)', b, false);
    },
    solar_mppt_block: function (p, t) {
      const b = blockChain([
        ['Solar PV', pVal(p, 'pv', '12–48 V'), AMBER],
        ['DC–DC Stage', pVal(p, 'stage', 'Buck/Boost'), VIOLET],
        ['MPPT MCU', pVal(p, 'algo', 'P&O / IncCond'), CYAN],
        ['Battery / Load', pVal(p, 'bat', 'LiFePO4 / SLA'), GREEN]
      ], GREEN);
      return frame(t, 'Solar MPPT Charge Controller · Conceptual Architecture', b, true);
    },
    osc_555_astable: function (p, t) {
      const b = vcc(116, 48, 'Vcc ' + pVal(p, 'Vcc', '5–15 V')) +
        resV(116, 74, 'R1', pVal(p, 'R1', '10k')) + dot(116, 102) +
        resV(116, 128, 'R2', pVal(p, 'R2', '47k')) + dot(116, 154) +
        capV(116, 174, 'C', pVal(p, 'C', '10 µF')) + gnd(116, 188) +
        box(188, 66, 118, 118, 'NE555', '8·4·7·6·2·3·5·1', AMBER) +
        wire(116, 102, 188, 102) + wire(116, 154, 188, 154) +
        wire(306, 112, 362, 112, GREEN) + term(368, 112, 'OUT (3)', GREEN) +
        plotAxes(392, 48, 224, 144, 'Square Output', 'M418,144 L418,86 L466,86 L466,144 L496,144 L496,86 L544,86 L544,144 L574,144', GREEN, 'f = ' + pVal(p, 'f0', '1.38 Hz') + ' · D = ' + pVal(p, 'duty', '54%'));
      return frame(t, 'IC 555 Astable Multivibrator · f = 1.44 / ((R1 + 2R2)·C)', b, false);
    },
    osc_555_monostable: function (p, t) {
      const b = vcc(116, 48, 'Vcc') + resV(116, 78, 'R', pVal(p, 'R', '91 kΩ')) + dot(116, 114) +
        capV(116, 150, 'C', pVal(p, 'C', '10 µF')) + gnd(116, 176) +
        box(188, 66, 118, 118, 'NE555', 'One-Shot', CYAN) +
        wire(116, 114, 188, 114) + term(64, 146, 'TRIG (2)', PINK) + wire(70, 146, 188, 146) +
        wire(306, 112, 362, 112, GREEN) + term(368, 112, 'OUT (3)', GREEN) +
        plotAxes(392, 48, 224, 144, 'Timed Single Pulse', 'M418,144 L452,144 L452,82 L536,82 L536,144 L590,144', CYAN, 'T = 1.1·R·C = ' + pVal(p, 'T', '1.0 s'));
      return frame(t, 'IC 555 Monostable (One-Shot Timer) · T = 1.1 × R × C', b, false);
    },
    osc_555_pwm: function (p, t) {
      const b = box(188, 66, 118, 118, 'NE555 / PWM', 'D1/D2 Steering', PINK) +
        term(62, 108, 'Pot / Vctrl', AMBER) + wire(68, 108, 188, 108) +
        capV(132, 158, 'C', pVal(p, 'C', '10 nF')) + gnd(132, 178) +
        wire(306, 112, 362, 112, GREEN) + term(368, 112, 'PWM Out', GREEN) +
        plotAxes(392, 48, 224, 144, 'Variable Duty PWM', 'M418,144 L418,84 L484,84 L484,144 L506,144 L506,84 L572,84 L572,144', PINK, 'f = ' + pVal(p, 'f0', '10 kHz') + ' · D = 5–95%');
      return frame(t, 'Pulse-Width Modulation (PWM) Variable Duty Controller', b, false);
    },
    osc_hartley: function (p, t) {
      const b = vcc(296, 48, 'Vcc') + indV(296, 70, 'RFC', '').replace('A7,7 0 0,1 296,56 A7,7 0 0,1 296,70 A7,7 0 0,1 296,84 A7,7 0 0,1 296,98', 'A5,5 0 0,1 296,58 A5,5 0 0,1 296,68 A5,5 0 0,1 296,78 A5,5 0 0,1 296,88') +
        bjtNpn(286, 126, 'Q1') + wire(296, 98, 296, 98) + gnd(296, 154) +
        indV(104, 88, 'L1', pVal(p, 'L1', '10 µH')) + indV(104, 152, 'L2', pVal(p, 'L2', '10 µH')) +
        capV(166, 120, 'C', pVal(p, 'C', '100 pF')) + wire(104, 60, 166, 60) + wire(166, 60, 166, 114) +
        wire(166, 126, 166, 180) + wire(104, 180, 166, 180) + dot(104, 120) + gnd(104, 120) +
        wire(166, 60, 224, 60) + wire(224, 60, 224, 98) + wire(224, 98, 296, 98) + dot(296, 98) +
        wire(296, 98, 344, 98, GREEN) + term(350, 98, 'RF Out', GREEN) +
        wire(166, 180, 224, 180, AMBER) + wire(224, 180, 224, 126, AMBER) + capH(242, 126, 'Cb', '') + wire(247, 126, 264, 126, AMBER) +
        plotAxes(384, 48, 232, 144, 'LC Tank Oscillation', 'M412,118 Q434,68 456,118 T500,118 T544,118 T588,118', VIOLET, 'f0 = ' + pVal(p, 'f0', '11.2 MHz'));
      return frame(t, 'Hartley LC Oscillator (Tapped Inductor Tank)', b, false);
    },
    osc_colpitts: function (p, t) {
      const b = vcc(296, 48, 'Vcc') + indV(296, 70, 'RFC', '') +
        bjtNpn(286, 126, 'Q1') + gnd(296, 154) +
        capV(104, 88, 'C1', pVal(p, 'C1', '100 pF')) + capV(104, 152, 'C2', pVal(p, 'C2', '100 pF')) +
        indV(166, 120, 'L', pVal(p, 'L', '1 µH')) + wire(104, 60, 166, 60) + wire(166, 60, 166, 92) +
        wire(166, 148, 166, 180) + wire(104, 180, 166, 180) + dot(104, 120) + gnd(104, 120) +
        wire(166, 60, 224, 60) + wire(224, 60, 224, 98) + wire(224, 98, 296, 98) + dot(296, 98) +
        wire(296, 98, 344, 98, GREEN) + term(350, 98, 'RF Out', GREEN) +
        wire(166, 180, 224, 180, AMBER) + wire(224, 180, 224, 126, AMBER) + capH(242, 126, 'Cb', '') + wire(247, 126, 264, 126, AMBER) +
        plotAxes(384, 48, 232, 144, 'LC Tank Oscillation', 'M412,118 Q434,68 456,118 T500,118 T544,118 T588,118', CYAN, 'f0 = ' + pVal(p, 'f0', '22.5 MHz'));
      return frame(t, 'Colpitts / Clapp LC Oscillator (Capacitive Divider Tank)', b, false);
    },
    osc_phase_shift: function (p, t) {
      const b = opamp(284, 114, 'Av=−29', true) + wire(320, 114, 360, 114, GREEN) +
        dot(336, 114) + wire(336, 114, 336, 178) + wire(336, 178, 62, 178) + wire(62, 178, 62, 100) +
        wire(62, 100, 88, 100) + capH(94, 100, 'C', pVal(p, 'C', '10n')) +
        wire(100, 100, 140, 100) + capH(146, 100, 'C', pVal(p, 'C', '10n')) +
        wire(152, 100, 192, 100) + capH(198, 100, 'C', pVal(p, 'C', '10n')) + wire(204, 100, 252, 100) +
        dot(120, 100) + resV(120, 134, 'R', pVal(p, 'R', '6.5k')) + gnd(120, 158) +
        dot(172, 100) + resV(172, 134, 'R', pVal(p, 'R', '6.5k')) + gnd(172, 158) +
        dot(222, 100) + resV(222, 134, 'R', '') + gnd(222, 158) +
        wire(252, 128, 246, 128) + wire(246, 128, 246, 158) + gnd(246, 158) +
        wire(222, 100, 222, 56) + resH(282, 56, 'Rf=29R', '') + wire(308, 56, 336, 56) + wire(336, 56, 336, 114) +
        term(366, 114, 'Sine', GREEN) +
        plotAxes(392, 48, 224, 144, '3×60° = 180° Feedback', 'M418,118 Q440,70 462,118 T506,118 T550,118 T588,118', GREEN, 'f0 = 1/(2πRC√6) = ' + pVal(p, 'f0', '1 kHz'));
      return frame(t, '3-Stage RC Phase-Shift Sine Oscillator', b, false);
    },
    osc_crystal: function (p, t) {
      const b = box(156, 62, 114, 38, 'Inverter / Gate', '74HCU04 / MCU', CYAN) +
        resH(213, 120, 'Rf', '1 MΩ') +
        '<rect x="192" y="150" width="42" height="24" rx="2" fill="' + CARD + '" stroke="' + AMBER + '" stroke-width="2"/>' +
        wire(182, 146, 182, 178, AMBER) + wire(244, 146, 244, 178, AMBER) +
        '<text x="213" y="166" text-anchor="middle" fill="' + AMBER + '" font-size="9.5" font-weight="800">XTAL</text>' +
        wire(112, 82, 156, 82) + wire(270, 82, 314, 82) + wire(112, 82, 112, 162) + wire(314, 82, 314, 162) +
        wire(112, 162, 182, 162) + wire(244, 162, 314, 162) +
        capV(112, 186, 'C1', pVal(p, 'CL', '22 pF')) + capV(314, 186, 'C2', pVal(p, 'CL', '22 pF')) +
        gnd(112, 198).replace('y2="218"', 'y2="210"') + gnd(314, 198).replace('y2="218"', 'y2="210"') +
        term(358, 82, 'CLK', GREEN) + wire(314, 82, 352, 82, GREEN) +
        infoStrip([
          ['Crystal Freq', pVal(p, 'f0', '16.000 MHz'), AMBER],
          ['Stability', '±20–50 ppm', GREEN],
          ['Load Caps', pVal(p, 'CL', '22 pF ×2'), CYAN],
          ['Topology', 'Pierce Crystal', PINK]
        ]);
      return frame(t, 'Pierce Crystal Clock Oscillator · ' + pVal(p, 'f0', '16 MHz'), b, false);
    },
    logic_gate: function (p, t) {
      const b = term(68, 92, 'A', CYAN) + term(68, 146, 'B', CYAN) + wire(74, 92, 146, 92) + wire(74, 146, 146, 146) +
        box(146, 72, 134, 94, pVal(p, 'gate', 'NAND'), pVal(p, 'expr', 'Y = (A·B)̅'), GREEN) +
        wire(280, 119, 358, 119, GREEN) + term(364, 119, 'Y', GREEN) +
        infoStrip([
          ['IC Family', pVal(p, 'ic', '74HC00 / CD4011'), CYAN],
          ['Boolean', pVal(p, 'expr', 'Y = (A·B)̅'), GREEN],
          ['Inputs', pVal(p, 'inputs', '2-Input'), AMBER],
          ['Type', pVal(p, 'kind', 'Logic Gate'), VIOLET]
        ]);
      return frame(t, 'Digital Logic Gate · ' + pVal(p, 'gate', 'Gate') + ' (' + pVal(p, 'ic', '74HCxx') + ')', b, false);
    },
    logic_adder: function (p, t) {
      const b = term(56, 82, 'A', CYAN) + term(56, 120, 'B', CYAN) + term(56, 158, pVal(p, 'cin', 'Cin'), AMBER) +
        wire(62, 82, 150, 82) + wire(62, 120, 150, 120) + wire(62, 158, 150, 158) +
        box(150, 62, 148, 118, pVal(p, 'block', 'Full Adder'), pVal(p, 'bits', '1-Bit / N-Bit'), GREEN) +
        wire(298, 96, 362, 96, GREEN) + term(368, 96, 'Sum (S)', GREEN) +
        wire(298, 146, 362, 146, PINK) + term(368, 146, 'Cout', PINK) +
        infoStrip([
          ['Width', pVal(p, 'bits', '1-Bit'), CYAN],
          ['Sum', pVal(p, 'sumEq', 'A ⊕ B ⊕ Cin'), GREEN],
          ['Carry', pVal(p, 'carryEq', 'AB + Cin(A⊕B)'), PINK],
          ['IC', pVal(p, 'ic', '74HC283'), AMBER]
        ]);
      return frame(t, 'Combinational Binary Arithmetic Block', b, false);
    },
    logic_mux: function (p, t) {
      const b = term(56, 78, 'D0', CYAN) + term(56, 108, 'D1', CYAN) + term(56, 138, 'D2..Dn', CYAN) +
        wire(62, 78, 150, 78) + wire(62, 108, 150, 108) + wire(62, 138, 150, 138) +
        '<polygon points="150,58 292,82 292,158 150,182" fill="' + CARD + '" stroke="' + AMBER + '" stroke-width="2.1"/>' +
        '<text x="218" y="118" text-anchor="middle" fill="' + TEXT + '" font-size="13" font-weight="800">' + esc(pVal(p, 'block', 'MUX')) + '</text>' +
        '<text x="218" y="136" text-anchor="middle" fill="' + AMBER + '" font-size="10">' + esc(pVal(p, 'ratio', '4 : 1')) + '</text>' +
        wire(220, 198, 220, 170, PINK) + '<text x="220" y="210" text-anchor="middle" fill="' + PINK + '" font-size="10" font-weight="700">Select (S)</text>' +
        wire(292, 120, 358, 120, GREEN) + term(364, 120, 'Y', GREEN) +
        infoStrip([
          ['Function', pVal(p, 'ratio', '4:1 MUX'), AMBER],
          ['Select Lines', pVal(p, 'sel', '2 Bits'), PINK],
          ['IC', pVal(p, 'ic', '74HC153 / 151'), CYAN],
          ['Enable', 'Active-LOW', GREEN]
        ]);
      return frame(t, 'Multiplexer / Demultiplexer / Decoder Routing Block', b, false);
    },
    logic_flipflop: function (p, t) {
      const b = box(158, 62, 126, 118, pVal(p, 'ff', 'D Flip-Flop'), pVal(p, 'edge', 'Pos-Edge ↑'), CYAN) +
        term(64, 86, pVal(p, 'in1', 'D / J'), CYAN) + wire(70, 86, 158, 86) +
        term(64, 122, 'CLK', AMBER) + wire(70, 122, 158, 122) +
        term(64, 158, pVal(p, 'in2', 'RST / K'), PINK) + wire(70, 158, 158, 158) +
        wire(284, 92, 358, 92, GREEN) + term(364, 92, 'Q', GREEN) +
        wire(284, 148, 358, 148, MUTED) + term(364, 148, 'Q̅', MUTED) +
        infoStrip([
          ['Trigger', pVal(p, 'edge', 'Positive Edge'), AMBER],
          ['Next State', pVal(p, 'eq', 'Q(n+1) = D'), GREEN],
          ['IC', pVal(p, 'ic', '74HC74 / 74LS76'), CYAN],
          ['Storage', '1-Bit Sync', VIOLET]
        ]);
      return frame(t, 'Sequential Flip-Flop / Bistable Storage Cell', b, false);
    },
    logic_counter: function (p, t) {
      const b = blockChain([
        ['CLK Input', pVal(p, 'clk', 'Rising Edge'), AMBER],
        [pVal(p, 'block', 'MOD-N Counter'), pVal(p, 'mod', '0 → N−1'), CYAN],
        ['Decode / Outputs', pVal(p, 'out', 'Q0..Qn'), GREEN]
      ], GREEN);
      return frame(t, 'Digital Binary / Decade / Ring Counter (' + pVal(p, 'ic', '74HCxx / CD4017') + ')', b, false);
    },
    logic_shift_reg: function (p, t) {
      const b = blockChain([
        ['FF0', 'Q0', CYAN],
        ['FF1', 'Q1', CYAN],
        ['FF2', 'Q2', CYAN],
        ['FF3', 'Q3', GREEN]
      ], AMBER) +
        wire(76, 172, 560, 172, PINK) +
        '<text x="320" y="189" text-anchor="middle" fill="' + PINK + '" font-size="10" font-weight="700">Common Clock (CLK) · Mode: ' + esc(pVal(p, 'mode', 'SISO / SIPO / PISO / PIPO')) + '</text>';
      return frame(t, 'Shift Register Pipeline (' + pVal(p, 'ic', '74HC595 / 74HC164') + ')', b, false);
    },
    logic_debounce: function (p, t) {
      const b = vcc(116, 56, '3.3 / 5 V') + resV(116, 82, 'R1', pVal(p, 'R', '10k')) + dot(116, 114) +
        box(52, 146, 56, 30, 'BTN', 'SW', AMBER) + wire(116, 114, 80, 146) + gnd(80, 176) +
        resH(164, 114, 'R2', '1 kΩ') + wire(116, 114, 138, 114) + wire(190, 114, 244, 114) +
        dot(216, 114) + capV(216, 150, 'C', pVal(p, 'C', '100 nF')) + gnd(216, 174) +
        box(244, 90, 92, 48, '74HC14', 'Schmitt Inv', GREEN) + wire(336, 114, 376, 114, GREEN) + term(382, 114, 'Clean', GREEN) +
        plotAxes(406, 48, 210, 144, 'Clean Edge Output', 'M430,86 L464,86 L464,148 L566,148 L566,86 L594,86', GREEN, 'τ = ' + pVal(p, 'tau', '10 ms'));
      return frame(t, 'Hardware Switch Debounce with Schmitt Trigger', b, false);
    },
    logic_level_shift: function (p, t) {
      const b = vcc(124, 52, pVal(p, 'vlo', '3.3 V')) + vcc(302, 52, pVal(p, 'vhi', '5.0 V')) +
        resV(124, 78, 'R1', '10k') + resV(302, 78, 'R2', '10k') +
        term(60, 124, 'LV', CYAN) + wire(66, 124, 184, 124) + dot(124, 124) +
        box(184, 100, 68, 48, 'BSS138', 'N-MOS', VIOLET) +
        wire(252, 124, 362, 124, GREEN) + dot(302, 124) + term(368, 124, 'HV', GREEN) +
        wire(218, 100, 218, 62, CYAN) + wire(218, 62, 124, 62, CYAN) +
        infoStrip([
          ['Direction', 'Bidirectional', GREEN],
          ['Low Side', pVal(p, 'vlo', '3.3 V'), CYAN],
          ['High Side', pVal(p, 'vhi', '5.0 V'), AMBER],
          ['Use', 'I2C / UART / SPI', PINK]
        ]);
      return frame(t, 'Bidirectional MOSFET Logic-Level Shifter', b, false);
    },
    adc_r2r_dac: function (p, t) {
      const b = term(52, 78, 'b0', CYAN) + term(52, 118, 'b1', CYAN) + term(52, 158, 'bN', CYAN) +
        resV(96, 98, '2R', '') + resV(154, 118, '2R', '') + resV(212, 138, '2R', '') +
        resH(126, 78, 'R', pVal(p, 'R', '10k')) + resH(184, 78, 'R', pVal(p, 'R', '10k')) +
        wire(242, 78, 266, 78) + opamp(298, 92, 'DAC', true) + wire(334, 92, 376, 92, GREEN) + term(382, 92, 'Vout', GREEN) +
        infoStrip([
          ['Resolution', pVal(p, 'bits', '8-Bit (256 lv)'), CYAN],
          ['Values', 'Only R & 2R!', GREEN],
          ['Step LSB', 'Vref / 2^N', AMBER],
          ['Settling', 'Fast (~ns–µs)', PINK]
        ]);
      return frame(t, 'R-2R Ladder Digital-to-Analog Converter (DAC)', b, false);
    },
    adc_sar_block: function (p, t) {
      const b = blockChain([
        ['S&H', 'Hold Vin', CYAN],
        ['Comparator', 'Vin vs Vdac', AMBER],
        ['SAR Logic', pVal(p, 'bits', '12-Bit'), VIOLET],
        ['Internal DAC', 'Binary Search', GREEN]
      ], GREEN);
      return frame(t, 'ADC Architecture Block Diagram · Conceptual Overview', b, true);
    },
    sensor_divider: function (p, t) {
      const b = vcc(196, 52, pVal(p, 'Vcc', '3.3 / 5 V')) +
        box(156, 76, 80, 38, pVal(p, 'sensor', 'NTC / LDR'), 'R_sense', AMBER) +
        wire(196, 52, 196, 76) + wire(196, 114, 196, 144) + dot(196, 130) +
        resV(196, 168, 'Rref', pVal(p, 'Rref', '10 kΩ')) + gnd(196, 192).replace('y2="212"', 'y2="206"') +
        wire(196, 130, 336, 130, GREEN) + term(342, 130, 'ADC Pin', GREEN) +
        infoStrip([
          ['Sensor', pVal(p, 'sensor', 'NTC / LDR'), AMBER],
          ['Pull-Down', pVal(p, 'Rref', '10 kΩ'), CYAN],
          ['Supply', pVal(p, 'Vcc', '3.3 / 5 V'), RED],
          ['Target', pVal(p, 'mcu', 'MCU ADC'), GREEN]
        ]);
      return frame(t, 'Resistive Sensor Signal-Conditioning Divider', b, false);
    },
    mcu_interface_block: function (p, t) {
      const b = blockChain([
        [pVal(p, 'mcu', 'MCU / ESP32'), pVal(p, 'vcc', '3.3 / 5 V'), CYAN],
        ['Interface', pVal(p, 'bus', 'I2C / SPI / UART'), AMBER],
        [pVal(p, 'dev', 'Sensor / Module'), pVal(p, 'spec', 'Pin Mapping'), GREEN]
      ], GREEN);
      return frame(t, 'Microcontroller Peripheral Interfacing Block Diagram', b, true);
    },
    bus_i2c_pullup: function (p, t) {
      const b = vcc(186, 48, pVal(p, 'vcc', '3.3 V')) + vcc(250, 48, pVal(p, 'vcc', '3.3 V')) +
        resV(186, 76, 'Rp', pVal(p, 'R', '4.7k')) + resV(250, 76, 'Rp', pVal(p, 'R', '4.7k')) +
        wire(64, 120, 368, 120, CYAN) + '<text x="58" y="114" fill="' + CYAN + '" font-size="10" font-weight="800">SDA</text>' +
        wire(64, 160, 368, 160, GREEN) + '<text x="58" y="154" fill="' + GREEN + '" font-size="10" font-weight="800">SCL</text>' +
        dot(186, 120) + wire(186, 100, 186, 120) + dot(250, 160) + wire(250, 100, 250, 160) +
        box(78, 174, 88, 30, 'Master MCU', '', AMBER) + box(258, 174, 96, 30, 'Slave Devices', '', VIOLET) +
        infoStrip([
          ['Pull-Up Rp', pVal(p, 'R', '4.7 kΩ'), AMBER],
          ['Speed', pVal(p, 'speed', '100/400 kHz'), CYAN],
          ['Topology', 'Open-Drain Bus', GREEN],
          ['Rail', pVal(p, 'vcc', '3.3 V'), RED]
        ]);
      return frame(t, 'I²C Open-Drain Two-Wire Bus & Pull-Up Resistors', b, false);
    },
    bus_rs485: function (p, t) {
      const b = box(54, 84, 114, 70, pVal(p, 'ic', 'MAX485'), 'DE/RE · DI · RO', CYAN) +
        wire(168, 102, 360, 102, AMBER) + wire(168, 138, 360, 138, GREEN) +
        '<text x="240" y="94" text-anchor="middle" fill="' + AMBER + '" font-size="10" font-weight="700">A (+)</text>' +
        '<text x="240" y="154" text-anchor="middle" fill="' + GREEN + '" font-size="10" font-weight="700">B (−)</text>' +
        resV(336, 120, 'RT', pVal(p, 'RT', '120 Ω')) +
        box(360, 84, 114, 70, 'Remote Node', 'Diff Rx/Tx', VIOLET) +
        infoStrip([
          ['Termination', pVal(p, 'RT', '120 Ω'), PINK],
          ['Distance', pVal(p, 'dist', 'Up to 1.2 km'), GREEN],
          ['Standard', pVal(p, 'std', 'RS-485 / CAN'), CYAN]
        ]).replace(/x="438"/g, 'x="488"').replace(/x="448"/g, 'x="496"').replace(/x="612"/g, 'x="616"').replace(/width="184"/g, 'width="134"');
      return frame(t, 'Differential Twisted-Pair Fieldbus Transceiver', b, false);
    },
    opto_isolator: function (p, t) {
      const b = term(52, 108, 'MCU', CYAN) + resH(104, 108, 'R1', pVal(p, 'R', '330 Ω')) +
        box(144, 68, 124, 96, pVal(p, 'ic', 'PC817'), 'LED  ⟹  Photo-BJT', AMBER) +
        wire(130, 108, 144, 108) + gnd(176, 164) +
        '<line x1="206" y1="62" x2="206" y2="176" stroke="' + PINK + '" stroke-width="1.5" stroke-dasharray="5 4"/>' +
        vcc(322, 62, 'V_iso') + resV(322, 86, 'R2', '4.7k') + wire(268, 108, 322, 108) +
        term(366, 108, 'Iso Out', GREEN) + wire(322, 108, 360, 108, GREEN) +
        infoStrip([
          ['Isolation', pVal(p, 'iso', '5 kVrms'), PINK],
          ['LED Resistor', pVal(p, 'R', '330 Ω'), AMBER],
          ['Part', pVal(p, 'ic', 'PC817 / 4N35'), CYAN],
          ['Barrier', 'Optical Coupling', GREEN]
        ]);
      return frame(t, 'Galvanically Isolated Optocoupler Interface', b, false);
    },
    battery_charger: function (p, t) {
      const b = term(52, 108, pVal(p, 'Vin', '5 V USB'), RED) + wire(58, 108, 126, 108) +
        box(126, 74, 134, 72, pVal(p, 'ic', 'TP4056'), 'CC / CV Charger', GREEN) +
        resV(192, 166, 'Rprog', pVal(p, 'Rprog', '1.2 kΩ')) + gnd(192, 190).replace('y2="210"', 'y2="204"') +
        wire(260, 108, 316, 108, AMBER) +
        box(316, 84, 76, 54, pVal(p, 'cell', 'Li-Ion 1S'), pVal(p, 'Vout', '4.2 V'), AMBER) +
        infoStrip([
          ['Charge I', pVal(p, 'I', '1.0 A'), CYAN],
          ['Cutoff V', pVal(p, 'Vout', '4.20 V'), GREEN],
          ['Rprog', pVal(p, 'Rprog', '1.2 kΩ'), AMBER],
          ['Mode', 'CC → CV Taper', PINK]
        ]);
      return frame(t, 'Battery Charger / BMS Protection Module', b, false);
    },
    audio_lm386: function (p, t) {
      const b = term(48, 114, 'Audio In', CYAN) + capH(102, 114, 'Cin', '100n') +
        wire(54, 114, 96, 114) + wire(108, 114, 166, 114) +
        box(166, 72, 124, 92, pVal(p, 'ic', 'LM386'), 'Gain ' + pVal(p, 'gain', '20×'), GREEN) +
        vcc(228, 48, pVal(p, 'Vcc', '9 V')) + wire(228, 48, 228, 72) +
        capH(322, 114, 'Cout', '250 µF') + wire(290, 114, 316, 114) +
        wire(328, 114, 368, 114, AMBER) + resV(368, 144, 'SPK', pVal(p, 'RL', '8 Ω')) + gnd(368, 168) +
        infoStrip([
          ['Power Out', pVal(p, 'P', '0.5–1 W'), AMBER],
          ['Gain Set', pVal(p, 'gain', '20× (26 dB)'), GREEN],
          ['Speaker', pVal(p, 'RL', '8 Ω'), CYAN],
          ['Supply', pVal(p, 'Vcc', '5–12 V'), RED]
        ]);
      return frame(t, 'Audio Power Amplifier Stage (' + pVal(p, 'ic', 'LM386') + ')', b, false);
    },
    baxandall_tone: function (p, t) {
      const b = term(48, 118, 'In', CYAN) + box(88, 68, 108, 40, 'Bass RC', '±15 dB @ 100Hz', AMBER) +
        box(88, 128, 108, 40, 'Treble RC', '±15 dB @ 10kHz', CYAN) +
        wire(54, 118, 88, 88) + wire(54, 118, 88, 148) +
        wire(142, 108, 142, 118) + wire(142, 128, 142, 118) + dot(142, 118) + wire(142, 118, 206, 118) +
        wire(206, 118, 206, 104) + wire(206, 104, 226, 104) +
        wire(196, 88, 326, 88) + wire(196, 148, 326, 148) + wire(326, 88, 326, 148) + dot(326, 118) +
        wire(226, 132, 212, 132) + wire(212, 132, 212, 168) + gnd(212, 168) +
        opamp(258, 118, 'EQ', true) + wire(294, 118, 358, 118, GREEN) + term(364, 118, 'Out', GREEN) +
        infoStrip([
          ['Topology', 'Baxandall EQ', GREEN],
          ['Range', pVal(p, 'range', '±12–15 dB'), PINK],
          ['Bands', pVal(p, 'bands', 'Bass / Treble'), CYAN],
          ['Op-Amp', pVal(p, 'ic', 'NE5532 / TL072'), AMBER]
        ]);
      return frame(t, 'Active Tone Control / Graphic Equalizer Stage', b, false);
    },
    rf_modulator: function (p, t) {
      const b = blockChain([
        ['Baseband', pVal(p, 'mod', 'Audio / Bits'), CYAN],
        ['Modulator', pVal(p, 'scheme', 'AM / FM / QAM'), AMBER],
        ['RF Carrier', pVal(p, 'fc', 'Carrier LO'), VIOLET],
        ['PA / Antenna', 'Tx Output', GREEN]
      ], GREEN);
      return frame(t, 'Modulation Transmitter · Conceptual Block Diagram', b, true);
    },
    rf_demodulator: function (p, t) {
      const b = blockChain([
        ['RF / IF In', pVal(p, 'fc', 'Bandpass'), CYAN],
        ['Detector', pVal(p, 'scheme', 'Envelope / PLL'), PINK],
        ['LPF / Recovery', pVal(p, 'lpf', 'Baseband'), AMBER],
        ['Output', 'Audio / Data', GREEN]
      ], GREEN);
      return frame(t, 'Demodulation Receiver · Conceptual Block Diagram', b, true);
    },
    pll_block: function (p, t) {
      const b = blockChain([
        ['Phase Det', 'e(t) ∝ Δφ', CYAN],
        ['Loop Filter', pVal(p, 'lf', 'Lag-Lead RC'), AMBER],
        ['VCO', pVal(p, 'f0', 'f0 = Kv·Vc'), VIOLET],
        ['Output', 'Locked Clock', GREEN]
      ], GREEN) +
        wire(538, 148, 538, 184, PINK) + wire(538, 184, 96, 184, PINK) + arrow(96, 184, 96, 148, PINK) +
        '<text x="320" y="198" text-anchor="middle" fill="' + PINK + '" font-size="9.6" font-weight="700">÷N Feedback Divider (Frequency Synthesis / Tracking)</text>';
      return frame(t, 'Phase-Locked Loop (PLL) · Conceptual Block Diagram', b, true);
    },
    pid_control_block: function (p, t) {
      const b = blockChain([
        ['Error e(t)', 'r(t) − y(t)', CYAN],
        ['PID Control', pVal(p, 'gains', 'Kp + Ki/s + Kd·s'), AMBER],
        ['Plant G(s)', pVal(p, 'plant', 'Actuator / Motor'), VIOLET],
        ['Output y(t)', 'Controlled Var', GREEN]
      ], GREEN) +
        wire(538, 148, 538, 184, PINK) + wire(538, 184, 96, 184, PINK) + arrow(96, 184, 96, 148, PINK) +
        '<text x="320" y="198" text-anchor="middle" fill="' + PINK + '" font-size="9.6" font-weight="700">Negative Unity Feedback Sensor Loop</text>';
      return frame(t, 'Closed-Loop Feedback / PID Controller · Conceptual Block Diagram', b, true);
    },
    dsp_filter_block: function (p, t) {
      const b = blockChain([
        ['x[n] Input', 'ADC / Samples', CYAN],
        [pVal(p, 'type', 'FIR / IIR'), pVal(p, 'order', 'Order N'), VIOLET],
        ['DSP / ALU', 'MAC Tap Sum', AMBER],
        ['y[n] Output', 'Filtered Signal', GREEN]
      ], GREEN) +
        '<text x="320" y="182" text-anchor="middle" fill="#f59e0b" font-size="10" font-weight="700">Conceptual Signal-Flow Block — Not a Passive RC Schematic</text>';
      return frame(t, 'Digital Signal Filter (' + pVal(p, 'type', 'FIR / IIR') + ') · Conceptual Block Diagram', b, true);
    },
    anc_block: function (p, t) {
      const b = blockChain([
        ['Ref Mic', 'Ambient Noise', CYAN],
        [pVal(p, 'arch', 'Adaptive DSP / Amp'), pVal(p, 'algo', 'FxLMS / −180°'), VIOLET],
        ['Anti-Noise', 'Inverted Wave', PINK],
        ['Ear / Zone', 'Cancellation', GREEN]
      ], GREEN) +
        wire(538, 148, 538, 182, AMBER) + wire(538, 182, 238, 182, AMBER) + arrow(238, 182, 238, 148, AMBER) +
        '<text x="388" y="196" text-anchor="middle" fill="' + AMBER + '" font-size="9.6" font-weight="700">Error Mic Residual Noise Feedback — Not a Complete Schematic</text>';
      return frame(t, 'Active Noise Cancellation · Conceptual Block Diagram', b, true);
    },
    comm_block: function (p, t) {
      const b = blockChain([
        ['Tx Source', pVal(p, 'src', 'Data / Frame'), CYAN],
        ['Channel / Phy', pVal(p, 'phy', 'RF / Fiber / Line'), AMBER],
        ['Rx Front-End', pVal(p, 'rx', 'Sync / Decode'), GREEN]
      ], GREEN);
      return frame(t, 'Communication Link Architecture · Conceptual Block Diagram', b, true);
    },
    vlsi_sram6t: function (p, t) {
      const b = wire(72, 64, 344, 64, PINK) + '<text x="64" y="68" text-anchor="end" fill="' + PINK + '" font-size="10" font-weight="800">WL</text>' +
        wire(102, 50, 102, 192, CYAN) + '<text x="102" y="205" text-anchor="middle" fill="' + CYAN + '" font-size="10" font-weight="800">BL</text>' +
        wire(318, 50, 318, 192, GREEN) + '<text x="318" y="205" text-anchor="middle" fill="' + GREEN + '" font-size="10" font-weight="800">BL̅</text>' +
        box(122, 92, 62, 34, 'M5 Acc', 'NMOS', AMBER) + box(236, 92, 62, 34, 'M6 Acc', 'NMOS', AMBER) +
        box(144, 138, 132, 44, 'Cross-Coupled', 'M1–M4 Inverters', VIOLET) +
        infoStrip([
          ['Cell', pVal(p, 'cell', '6T SRAM'), VIOLET],
          ['Volatility', pVal(p, 'vol', 'Volatile'), PINK],
          ['Access', 'Wordline WL', AMBER],
          ['Read', 'Diff Sense Amp', CYAN]
        ]);
      return frame(t, 'VLSI Memory Cell (' + pVal(p, 'cell', '6T SRAM') + ')', b, false);
    },
    system_block: function (p, t) {
      const b = blockChain([
        [pVal(p, 'b1', 'Input Stage'), pVal(p, 's1', 'Signal / Power'), CYAN],
        [pVal(p, 'b2', 'Core Processing'), pVal(p, 's2', 'Control / Filter'), VIOLET],
        [pVal(p, 'b3', 'Output Stage'), pVal(p, 's3', 'Drive / Load'), GREEN]
      ], GREEN);
      return frame(t, 'Engineering System Architecture · Conceptual Block Diagram', b, true);
    },

    // ---- Extended Engineering Topologies (28 New Accurate Schematics) ----
    diode_tripler: function (p, t) {
      // Exact Greinacher/Villard 3× Voltage Tripler: top=+2Vp (C1/D1/D2/C2), bottom=-Vp (D3/C3), diff = 3Vp
      const b = term(44, 120, 'AC', CYAN) + wire(49, 120, 86, 120) + dot(86, 120) +
        // Upper positive doubler (+2Vp at B1)
        wire(86, 120, 86, 86) + capH(126, 86, 'C1', pVal(p, 'C', '10 µF')) + wire(86, 86, 120, 86) + wire(132, 86, 232, 86) +
        dot(176, 86) + diodeV(176, 106, 'D1', false, true) + wire(176, 86, 176, 96) + wire(176, 116, 176, 126) +
        diodeH(242, 86, 'D2', false, false) + wire(252, 86, 356, 86, GREEN) +
        dot(304, 86) + capV(304, 106, 'C2', '2Vp') + wire(304, 86, 304, 100) + wire(304, 112, 304, 126) +
        // Reference / return rail (0 V)
        wire(176, 126, 356, 126, '#64748b') + dot(304, 126) + gnd(176, 126) +
        // Lower negative peak rectifier (-Vp at B2)
        wire(86, 120, 86, 168) + wire(86, 168, 232, 168) + diodeH(242, 168, 'D3', false, true, PINK) + wire(252, 168, 356, 168, PINK) +
        dot(304, 168) + capV(304, 148, 'C3', '1Vp') + wire(304, 126, 304, 142) + wire(304, 154, 304, 168) +
        term(362, 86, '+2Vp', GREEN) + term(362, 168, '−Vp', PINK) +
        '<text x="362" y="185" text-anchor="middle" fill="' + CYAN + '" font-size="9.5" font-weight="700" font-family="system-ui,sans-serif">Δ = 3Vp</text>' +
        infoStrip([['Top +2Vp', 'C1/D1/D2/C2', GREEN], ['Bot −Vp', 'D3/C3 Rect.', PINK], ['Output ΔV', '≈ 3·Vp (No Load)', CYAN], ['Caution', 'HV Energy', RED]]);
      return frame(t, 'Voltage Tripler (+2Vp − (−Vp) = 3Vp) · Cascade Multiplier', b, false);
    },
    hv_cockcroft_walton: function (p, t) {
      const stages = pVal(p, 'stages', 'N');
      // Textbook 2-stage (4×) Cockcroft-Walton ladder:
      // Top DC chain: GND -> C2 -> B1 (2Vp) -> C4 -> B2 (4Vp)
      // Bot AC chain: AC  -> C1 -> A1       -> C3 -> A2
      // Diodes: D0 (GND->A1), D1 (A1->B1), D2 (B1->A2), D3 (A2->B2)
      const b = term(42, 160, 'AC', CYAN) + wire(47, 160, 108, 160) + capH(114, 160, 'C1', '') + wire(120, 160, 154, 160) + dot(154, 160) +
        capH(210, 160, 'C3', '') + wire(154, 160, 204, 160) + wire(216, 160, 266, 160) + dot(266, 160) +
        gnd(72, 128).replace('y2="148"', 'y2="142"') + wire(72, 92, 72, 128) + dot(72, 92) +
        capH(114, 92, 'C2', '2Vp') + wire(72, 92, 108, 92) + wire(120, 92, 154, 92) + dot(154, 92) +
        capH(210, 92, 'C4', '4Vp') + wire(154, 92, 204, 92) + wire(216, 92, 362, 92, RED) + dot(322, 92) +
        // Zig-zag diode ladder: D0 (72,92 -> 154,160), D1 (154,160 -> 154,92), D2 (154,92 -> 266,160), D3 (266,160 -> 266,92)
        wire(72, 92, 106, 120) + diodeH(114, 126, 'D0', false, false).replace('y="110"', 'y="114"') + wire(124, 126, 154, 160) +
        diodeV(154, 126, 'D1', false, true) + wire(154, 160, 154, 136) + wire(154, 116, 154, 92) +
        wire(154, 92, 202, 126) + diodeH(212, 126, 'D2', false, false) + wire(222, 126, 266, 160) +
        diodeV(266, 126, 'D3', false, true) + wire(266, 160, 266, 136) + wire(266, 116, 266, 92) +
        resV(322, 128, 'R_b', 'Bleed') + wire(322, 92, 322, 104) + gnd(322, 152) +
        term(368, 92, '2N·Vp', RED) +
        infoStrip([['Stages', stages + ' Stages', VIOLET], ['Ideal Vout', '2N · Vpk', RED], ['Drop', '∝ N³·I/(fC)', AMBER], ['Hazard', 'HV Stored Energy', RED]]);
      return frame(t, 'Cockcroft-Walton High-Voltage Multiplier Ladder', b, false);
    },
    hv_marx: function (p, t) {
      const b = term(42, 74, '+HV DC', RED) + wire(47, 74, 340, 74, RED) +
        resH(92, 74, 'Rc', '') + resH(190, 74, 'Rc', '') + resH(288, 74, 'Rc', '') +
        wire(136, 74, 136, 108) + capV(136, 114, 'C1', '') + wire(136, 120, 136, 176) +
        wire(234, 74, 234, 108) + capV(234, 114, 'C2', '') + wire(234, 120, 234, 176) +
        wire(332, 74, 332, 108) + capV(332, 114, 'C3', '') + wire(332, 120, 332, 176) +
        wire(42, 176, 384, 176, '#64748b') + resH(184, 176, 'Rg', '') + resH(282, 176, 'Rg', '') + gnd(136, 176) +
        // Spark gaps diagonally connecting C1 top -> C2 bottom, etc.
        wire(136, 92, 174, 126, AMBER) + '<circle cx="180" cy="132" r="4" fill="' + AMBER + '"/>' + '<circle cx="192" cy="142" r="4" fill="' + AMBER + '"/>' + wire(196, 146, 234, 168, AMBER) +
        wire(234, 92, 272, 126, AMBER) + '<circle cx="278" cy="132" r="4" fill="' + AMBER + '"/>' + '<circle cx="290" cy="142" r="4" fill="' + AMBER + '"/>' + wire(294, 146, 332, 168, AMBER) +
        wire(332, 92, 376, 92, RED) + term(382, 92, 'N·HV', RED) +
        infoStrip([['Charge', 'Parallel Rc', CYAN], ['Discharge', 'Series Gaps', AMBER], ['Peak Pulse', '≈ N × Vch', RED], ['Hazard', 'Lethal HV / Arc', RED]]);
      return frame(t, 'Marx High-Voltage Impulse Generator (Parallel Charge → Series Fire)', b, false);
    },
    dc_cuk: function (p, t) {
      const b = term(44, 86, 'Vin', RED) + wire(49, 86, 86, 86) + indH(114, 86, 'L1', pVal(p, 'L1', '470 µH')) +
        wire(142, 86, 206, 86) + dot(172, 86) + nmos(162, 134, 'Q1') + wire(172, 86, 172, 106) + wire(172, 162, 172, 182) +
        capH(212, 86, 'C_t', pVal(p, 'C', '10 µF')) + wire(218, 86, 278, 86) + dot(252, 86) +
        diodeV(252, 134, 'D1', false, false) + wire(252, 86, 252, 124) + wire(252, 144, 252, 182) +
        indH(306, 86, 'L2', pVal(p, 'L2', '470 µH')) + wire(334, 86, 392, 86, PINK) +
        dot(362, 86) + capV(362, 134, 'Co', '') + wire(362, 86, 362, 128) + wire(362, 140, 362, 182) +
        term(398, 86, '−Vout', PINK) + wire(44, 182, 398, 182, '#64748b') + gnd(252, 182) +
        infoStrip([['Transfer', 'Cap C_t Energy', CYAN], ['Polarity', 'Inverted (−V)', PINK], ['Vout/Vin', '−D / (1 − D)', AMBER], ['Current', 'Continuous I/O', GREEN]]);
      return frame(t, 'Ćuk Inverting DC-DC Converter · Continuous Input & Output Current', b, false);
    },
    dc_forward: function (p, t) {
      const b = term(44, 78, 'Vin', RED) + wire(49, 78, 126, 78) + wire(126, 78, 126, 126) +
        // Transformer primary & secondary
        indV(126, 108, 'Np', '') + dot(116, 86, AMBER) + wire(126, 136, 126, 138) + nmos(116, 166, 'Q1') + gnd(126, 194).replace('y2="214"', 'y2="206"') +
        wire(154, 74, 154, 142, MUTED) + wire(160, 74, 160, 142, MUTED) +
        indV(188, 108, 'Ns', '') + dot(198, 86, AMBER) + wire(188, 78, 224, 78) + diodeH(234, 78, 'D1', false, false) +
        wire(244, 78, 290, 78) + dot(268, 78) + diodeV(268, 128, 'D2', false, true) + wire(268, 78, 268, 118) + wire(268, 138, 268, 182) +
        indH(318, 78, 'Lo', pVal(p, 'L', '100 µH')) + wire(346, 78, 396, 78, GREEN) +
        dot(370, 78) + capV(370, 128, 'Co', '') + wire(370, 78, 370, 122) + wire(370, 134, 370, 182) +
        term(402, 78, 'Vout', GREEN) + wire(188, 136, 188, 182) + wire(188, 182, 402, 182, '#64748b') + gnd(268, 182) +
        infoStrip([['Transfer', 'Forward Active', GREEN], ['Isolation', 'Transformer', VIOLET], ['Duty Max', '≤ 0.5 (Reset)', AMBER], ['Vout', 'D·Vin·Ns/Np', CYAN]]);
      return frame(t, 'Isolated Single-Switch Forward DC-DC Converter', b, false);
    },
    dc_half_bridge: function (p, t) {
      const b = term(44, 62, 'Vbus', RED) + wire(49, 62, 166, 62, RED) +
        capV(86, 98, 'C1', '') + wire(86, 62, 86, 92) + wire(86, 104, 86, 122) + dot(86, 122) +
        capV(86, 152, 'C2', '') + wire(86, 122, 86, 146) + wire(86, 158, 86, 182) +
        nmos(142, 92, 'Q1') + wire(152, 62, 152, 64) + wire(152, 120, 152, 124) + dot(152, 122) +
        nmos(142, 152, 'Q2') + wire(152, 180, 152, 182) +
        wire(86, 122, 114, 122) + wire(152, 122, 206, 122) + indV(206, 106, 'Np', '') +
        wire(206, 78, 206, 62) + wire(228, 72, 228, 140, MUTED) + wire(234, 72, 234, 140, MUTED) +
        indV(258, 106, 'Ns', '') + box(284, 78, 68, 56, 'Rect', '+ LC Filter', GREEN) +
        wire(258, 78, 284, 78) + wire(258, 134, 284, 134) + wire(352, 106, 400, 106, GREEN) + term(406, 106, 'Vout', GREEN) +
        wire(44, 182, 210, 182, '#64748b') + gnd(152, 182) +
        infoStrip([['Stress', 'Vbus/2 Primary', CYAN], ['Core', 'Bipolar Flux', VIOLET], ['Power', '150–1000 W', AMBER], ['Hazard', 'High DC Bus', RED]]);
      return frame(t, 'Half-Bridge Isolated DC-DC Converter · Bipolar Core Excitation', b, false);
    },
    dc_llc: function (p, t) {
      const b = term(44, 82, 'Vin', RED) + box(70, 62, 64, 76, 'Half-Br', 'Q1 / Q2', VIOLET) +
        wire(134, 92, 160, 92) + capH(166, 92, 'Cr', pVal(p, 'Cr', '22 nF')) + wire(172, 92, 198, 92) +
        indH(226, 92, 'Lr', pVal(p, 'Lr', '33 µH')) + wire(254, 92, 278, 92) +
        indV(278, 120, 'Lm', '') + wire(278, 148, 134, 148) + wire(134, 132, 134, 148) +
        wire(296, 92, 296, 148, MUTED) + wire(302, 92, 302, 148, MUTED) +
        indV(320, 120, 'Ns', '') + box(338, 90, 60, 56, 'Sync', 'Rect + C', GREEN) +
        wire(320, 92, 338, 92) + wire(320, 148, 338, 148) + wire(398, 118, 422, 118, GREEN) + term(428, 118, 'Vout', GREEN) +
        infoStrip([['Switching', 'ZVS / ZCS', GREEN], ['Tank', 'Lr − Cr − Lm', VIOLET], ['Efficiency', '94–97% Typ.', CYAN], ['Control', 'PFM Freq.', AMBER]]);
      return frame(t, 'LLC Resonant Isolated DC-DC Converter · Soft-Switching (ZVS)', b, false);
    },
    bldc_3ph: function (p, t) {
      const b = term(42, 54, '+Vbus', RED) + wire(47, 54, 306, 54, RED) + wire(42, 192, 306, 192, '#64748b') + gnd(108, 192) +
        box(76, 68, 52, 34, 'Q1', 'UH', VIOLET) + box(76, 142, 52, 34, 'Q2', 'UL', VIOLET) + wire(102, 54, 102, 68) + wire(102, 102, 102, 142) + wire(102, 176, 102, 192) +
        box(156, 68, 52, 34, 'Q3', 'VH', VIOLET) + box(156, 142, 52, 34, 'Q4', 'VL', VIOLET) + wire(182, 54, 182, 68) + wire(182, 102, 182, 142) + wire(182, 176, 182, 192) +
        box(236, 68, 52, 34, 'Q5', 'WH', VIOLET) + box(236, 142, 52, 34, 'Q6', 'WL', VIOLET) + wire(262, 54, 262, 68) + wire(262, 102, 262, 142) + wire(262, 176, 262, 192) +
        wire(102, 122, 346, 122, CYAN) + dot(102, 122) + wire(182, 128, 346, 128, AMBER) + dot(182, 128) + wire(262, 134, 346, 134, GREEN) + dot(262, 134) +
        '<circle cx="378" cy="128" r="30" fill="' + CARD + '" stroke="' + GREEN + '" stroke-width="2"/>' +
        '<text x="378" y="124" text-anchor="middle" fill="' + TEXT + '" font-size="11" font-weight="800">3Φ</text>' +
        '<text x="378" y="139" text-anchor="middle" fill="' + GREEN + '" font-size="9.5" font-weight="700">M</text>' +
        infoStrip([['Topology', '6-Switch Bridge', VIOLET], ['Drive', 'PWM / FOC / 6-Step', CYAN], ['Dead-Time', 'Required', AMBER], ['Hazard', 'High Current', RED]]);
      return frame(t, 'Three-Phase 6-Switch BLDC / Inverter Bridge', b, false);
    },
    bms_balancer: function (p, t) {
      const b = box(78, 56, 70, 52, 'Cell 1', '3.0–4.2 V', GREEN) + box(78, 126, 70, 52, 'Cell 2', '3.0–4.2 V', GREEN) +
        wire(113, 108, 113, 126) + wire(148, 56, 266, 56) + wire(148, 108, 266, 108) +
        resV(204, 82, 'Rb1', '33 Ω') + nmos(256, 82, 'Q1') + wire(266, 56, 266, 54) + wire(266, 108, 266, 110) +
        wire(148, 126, 266, 126) + wire(148, 178, 266, 178) +
        resV(204, 152, 'Rb2', '33 Ω') + nmos(256, 152, 'Q2') + wire(266, 126, 266, 124) + wire(266, 178, 266, 180) +
        box(320, 88, 92, 64, 'BMS AFE', 'Vcell / Temp', CYAN) + arrow(320, 104, 294, 90, AMBER) + arrow(320, 140, 294, 160, AMBER) +
        infoStrip([['Mode', 'Passive Bleed', AMBER], ['Trigger', 'ΔV > 20–50 mV', CYAN], ['Loss', 'I²·R Heat', PINK], ['Hazard', 'Li-Ion Fire', RED]]);
      return frame(t, 'BMS Passive Cell Balancing Stage (Series Li-Ion Stack)', b, false);
    },
    emc_cm_choke: function (p, t) {
      const b = term(44, 78, 'Line', RED) + term(44, 162, 'Neut', CYAN) +
        wire(49, 78, 132, 78) + wire(49, 162, 132, 162) +
        capV(100, 120, 'Cx1', 'X2') + wire(100, 78, 100, 114) + wire(100, 126, 100, 162) +
        indH(160, 78, 'L_CM', '10 mH') + indH(160, 162, 'L_CM', '') +
        wire(136, 116, 184, 116, MUTED) + wire(136, 124, 184, 124, MUTED) +
        wire(188, 78, 340, 78) + wire(188, 162, 340, 162) +
        capV(246, 100, 'Cy1', 'Y2') + wire(246, 78, 246, 94) + wire(246, 106, 246, 120) +
        capV(246, 142, 'Cy2', 'Y2') + wire(246, 120, 246, 136) + wire(246, 148, 246, 162) +
        wire(246, 120, 290, 120, GREEN) + gnd(290, 120) +
        capV(316, 120, 'Cx2', 'X2') + wire(316, 78, 316, 114) + wire(316, 126, 316, 162) +
        term(346, 78, 'L_f', GREEN) + term(346, 162, 'N_f', GREEN) +
        infoStrip([['Diff Mode', 'Cx + Leakage L', CYAN], ['Comm Mode', 'L_CM + Cy', VIOLET], ['Safety', 'X2 / Y2 Rated', AMBER], ['Hazard', 'Mains AC', RED]]);
      return frame(t, 'Common-Mode Choke + X/Y Safety Capacitor EMI Mains Filter', b, false);
    },
    emc_pi_filter: function (p, t) {
      const b = term(48, 96, 'Vin', RED) + wire(53, 96, 162, 96) + dot(112, 96) +
        capV(112, 136, 'C1', pVal(p, 'C', '10 µF')) + wire(112, 96, 112, 130) + wire(112, 142, 112, 178) +
        indH(190, 96, 'L / FB', pVal(p, 'L', '10 µH')) + wire(218, 96, 336, 96, GREEN) + dot(276, 96) +
        capV(276, 136, 'C2', pVal(p, 'C', '10 µF')) + wire(276, 96, 276, 130) + wire(276, 142, 276, 178) +
        term(342, 96, 'Vout', GREEN) + wire(48, 178, 342, 178, '#64748b') + gnd(190, 178) +
        plotAxes(384, 48, 232, 144, 'Conducted Attenuation', 'M412,84 L488,84 C508,84 516,102 528,124 L594,164', CYAN, '−60 dB/decade (3rd Order)');
      return frame(t, 'EMI Conducted π (Pi) Filter · LC / Ferrite Bead Suppression', b, false);
    },
    gate_drv_iso: function (p, t) {
      const b = term(42, 112, 'PWM', CYAN) + wire(47, 112, 74, 112) + resH(100, 112, 'Rin', '') +
        box(126, 76, 86, 84, 'Iso Barrier', 'Opto / Cap', AMBER) +
        wire(169, 68, 169, 168, RED) +
        box(238, 76, 82, 84, 'Push-Pull', 'Driver IC', VIOLET) +
        wire(212, 112, 238, 112) + wire(320, 112, 344, 112) + resH(370, 112, 'Rg', '10 Ω') +
        wire(396, 112, 414, 112) + nmos(436, 104, 'Q_pwr') + wire(446, 132, 446, 168) + gnd(446, 168) +
        vcc(279, 76, 'Vdrv +12V', RED) +
        infoStrip([['CMTI', '> 50 kV/µs', GREEN], ['Isolation', '2.5–5 kVrms', RED], ['Rg', 'Limits dV/dt', AMBER], ['Source', 'Iso DC-DC', CYAN]]);
      return frame(t, 'Galvanically Isolated MOSFET / IGBT Gate Driver', b, false);
    },
    kelvin_bridge: function (p, t) {
      const b = wire(62, 118, 356, 118, '#64748b') + term(62, 118, 'I+', RED) + term(356, 118, 'I−', CYAN) +
        resH(126, 118, 'R_x', 'Low Ω') + resH(292, 118, 'R_s', 'Ref') +
        resH(208, 118, 'r_lead', 'Lead') +
        wire(154, 118, 154, 72) + wire(264, 118, 264, 72) +
        resH(208, 72, 'R1/R2', 'Inner') +
        wire(100, 118, 100, 168) + wire(320, 118, 320, 168) +
        resH(162, 168, 'R3', '') + resH(256, 168, 'R4', '') +
        '<circle cx="208" cy="118" r="14" fill="none"/>' +
        box(188, 132, 42, 24, 'G', 'Null', GREEN) + wire(208, 72, 208, 132, GREEN) + wire(208, 156, 208, 168, GREEN) +
        infoStrip([['Range', '1 µΩ – 1 Ω', CYAN], ['Eliminates', 'Lead Resistance', GREEN], ['Balance', 'Rx = Rs·R3/R4', AMBER], ['Kelvin', '4-Wire Sense', VIOLET]]);
      return frame(t, 'Kelvin Double Bridge · 4-Wire Ultra-Low Resistance Measurement', b, false);
    },
    maxwell_bridge: function (p, t) {
      const b = wire(210, 54, 110, 120) + wire(210, 54, 310, 120) + wire(110, 120, 210, 186) + wire(310, 120, 210, 186) +
        resH(160, 86, 'Rx,Lx', 'DUT') + resH(260, 86, 'R2', '') +
        resH(160, 154, 'R3', '') + resH(260, 154, 'R4‖C4', 'Std') +
        box(184, 106, 52, 28, 'AC Det', 'Null', GREEN) + wire(110, 120, 184, 120) + wire(236, 120, 310, 120) +
        term(210, 48, 'AC~', AMBER) + gnd(210, 192) +
        infoStrip([['Measures', 'Inductance Lx', VIOLET], ['Lx =', 'R2·R3·C4', CYAN], ['Rx =', 'R2·R3 / R4', AMBER], ['Best Q', '1 < Q < 10', GREEN]]);
      return frame(t, 'Maxwell-Wien AC Bridge · Unknown Inductance & Q Measurement', b, false);
    },
    schering_bridge: function (p, t) {
      const b = wire(210, 54, 110, 120) + wire(210, 54, 310, 120) + wire(110, 120, 210, 186) + wire(310, 120, 210, 186) +
        capH(160, 86, 'Cx,rx', 'DUT') + capH(260, 86, 'C2', 'Std') +
        resH(160, 154, 'R3', '') + resH(260, 154, 'R4‖C4', 'Loss') +
        box(184, 106, 52, 28, 'AC Det', 'Null', GREEN) + wire(110, 120, 184, 120) + wire(236, 120, 310, 120) +
        term(210, 48, 'AC/HV', RED) + gnd(210, 192) +
        infoStrip([['Measures', 'Cx & tan δ', CYAN], ['Cx =', 'C2·(R4 / R3)', AMBER], ['D = tan δ', 'ω·C4·R4', GREEN], ['Use', 'Dielectric Test', RED]]);
      return frame(t, 'Schering AC Bridge · Precision Capacitance & Loss Factor (tan δ)', b, false);
    },
    bias_tee: function (p, t) {
      const b = term(48, 92, 'RF In', CYAN) + wire(53, 92, 146, 92) + capH(152, 92, 'C_blk', pVal(p, 'C', '100 pF')) +
        wire(158, 92, 344, 92, GREEN) + dot(232, 92) + term(350, 92, 'RF+DC', GREEN) +
        wire(232, 92, 232, 110) + indV(232, 138, 'L_rfc', pVal(p, 'L', '1 µH')) + wire(232, 166, 232, 184) + dot(314, 184) +
        capV(314, 162, 'C_byp', '') + wire(314, 168, 314, 184) + wire(314, 156, 314, 132) + gnd(314, 120) +
        wire(232, 184, 344, 184) + term(350, 184, 'DC Bias', RED) +
        infoStrip([['RF Path', 'Series C_blk', CYAN], ['DC Path', 'Shunt L_rfc', VIOLET], ['Isolates', 'DC from VNA', GREEN], ['Band', 'MHz–GHz', AMBER]]);
      return frame(t, 'RF Bias-Tee Network · Superimpose DC Bias on RF Line', b, false);
    },
    balun_rf: function (p, t) {
      const b = term(48, 86, 'Unbal', CYAN) + wire(53, 86, 140, 86) + indV(140, 120, 'L1', '50 Ω') + wire(140, 148, 140, 178) + gnd(140, 178) +
        wire(176, 80, 176, 156, MUTED) + wire(184, 80, 184, 156, MUTED) +
        indV(220, 120, 'L2', 'CT') + wire(220, 86, 324, 86, GREEN) + wire(220, 148, 324, 148, GREEN) +
        wire(220, 118, 256, 118, AMBER) + gnd(256, 118) +
        term(330, 86, 'Bal+', GREEN) + term(330, 148, 'Bal−', GREEN) +
        infoStrip([['Ratio', pVal(p, 'ratio', '1:1 / 1:4'), CYAN], ['Core', 'Ferrite Toroid', VIOLET], ['Mode', 'CM Rejection', GREEN], ['Use', 'Dipole / Mixer', AMBER]]);
      return frame(t, 'RF Transmission-Line Transformer Balun (Balanced ↔ Unbalanced)', b, false);
    },
    rf_lna: function (p, t) {
      const b = vcc(226, 46, 'Vdd', RED) + indV(226, 74, 'Ld', 'RF Choke') +
        term(44, 138, 'RF In', CYAN) + capH(80, 138, 'Cin', '') + wire(86, 138, 124, 138) + indH(152, 138, 'Lg', 'Match') +
        wire(180, 138, 194, 138) + nmos(216, 130, 'M1 LNA') +
        indV(226, 186, 'Ls', 'Degen') + gnd(226, 214).replace('y2="234"', 'y2="218"') +
        dot(226, 102) + wire(226, 102, 286, 102) + capH(292, 102, 'Cout', '') + wire(298, 102, 344, 102, GREEN) + term(350, 102, 'RF Out', GREEN) +
        infoStrip([['Noise Fig.', '0.5–2 dB Typ.', GREEN], ['Source Ls', 'Re(Zin)=50 Ω', CYAN], ['Gain', '12–20 dB', AMBER], ['Goal', 'Min Friis NF', VIOLET]]);
      return frame(t, 'Inductively Degenerated RF Low-Noise Amplifier (LNA)', b, false);
    },
    rf_mixer_dbm: function (p, t) {
      const b = term(42, 122, 'RF In', CYAN) + box(64, 80, 58, 84, 'T1', 'Balun', VIOLET) +
        wire(122, 92, 184, 92) + wire(122, 152, 184, 152) +
        // 4-diode ring
        box(184, 80, 88, 84, 'D1–D4', 'Ring Quad', AMBER) +
        wire(272, 92, 326, 92) + wire(272, 152, 326, 152) +
        box(326, 80, 58, 84, 'T2', 'Balun', VIOLET) +
        term(406, 122, 'IF Out', GREEN) + wire(384, 122, 400, 122, GREEN) +
        term(228, 48, 'LO Drive', PINK) + arrow(228, 54, 228, 80, PINK) +
        infoStrip([['Output', '|f_RF ± f_LO|', GREEN], ['Isolation', 'LO–RF, LO–IF', CYAN], ['Passive', '≈ 6–7 dB Loss', AMBER], ['Match', 'Schottky Quad', VIOLET]]);
      return frame(t, 'Double-Balanced Diode Ring RF Mixer (DBM)', b, false);
    },
    opamp_log: function (p, t) {
      const b = term(52, 122, 'Vin > 0', CYAN) + wire(57, 122, 114, 122) + resH(140, 122, 'Rin', pVal(p, 'R', '10 kΩ')) +
        wire(166, 122, 210, 122) + dot(188, 122) + opamp(242, 134, 'OA', true) +
        wire(188, 122, 188, 72) + wire(188, 72, 220, 72) + diodeH(246, 72, 'D1 / Q1', false, false) +
        wire(256, 72, 304, 72) + wire(304, 72, 304, 134) + dot(304, 134) +
        wire(278, 134, 360, 134, GREEN) + term(366, 134, 'Vout', GREEN) +
        wire(210, 146, 196, 146) + wire(196, 146, 196, 186) + gnd(196, 186) +
        infoStrip([['Transfer', '−Vt·ln(Vin/R·Is)', AMBER], ['Temp Co.', 'Needs Q2 Comp', PINK], ['Range', 'Decades Dynamic', CYAN], ['Guard', 'Unipolar Vin', GREEN]]);
      return frame(t, 'Op-Amp Logarithmic Amplifier (BJT/Diode Feedback)', b, false);
    },
    opamp_window_comp: function (p, t) {
      const b = term(44, 122, 'Vin', CYAN) + wire(49, 122, 116, 122) + dot(116, 122) +
        wire(116, 122, 116, 86) + wire(116, 86, 152, 86) + opamp(184, 96, 'U1', true) +
        term(116, 108, 'V_H', RED) + wire(122, 108, 152, 108) +
        wire(116, 122, 116, 162) + wire(116, 162, 152, 162) + opamp(184, 152, 'U2', true) +
        term(116, 142, 'V_L', AMBER) + wire(122, 142, 152, 142) +
        wire(220, 96, 286, 96) + diodeH(296, 96, 'D1', false, true) + wire(306, 96, 336, 96) +
        wire(220, 152, 286, 152) + diodeH(296, 152, 'D2', false, true) + wire(306, 152, 336, 152) +
        wire(336, 96, 336, 152) + dot(336, 124) + vcc(356, 62, '+Vcc', RED) + resV(356, 88, 'Rpu', '10k') +
        wire(356, 112, 356, 124) + dot(356, 124) + wire(336, 124, 386, 124, GREEN) + term(392, 124, 'In-Win', GREEN) +
        infoStrip([['High Ref', 'V_H Threshold', RED], ['Low Ref', 'V_L Threshold', AMBER], ['Output', 'Wired-AND + Rpu', GREEN], ['Use', 'Go/No-Go Test', CYAN]]);
      return frame(t, 'Dual Op-Amp Window Comparator (V_L < Vin < V_H)', b, false);
    },
    opamp_sample_hold: function (p, t) {
      const b = term(42, 114, 'Vin', CYAN) + opamp(98, 128, 'A1', false) + wire(47, 114, 66, 114) +
        wire(134, 128, 178, 128) + box(178, 110, 44, 36, 'SW', 'CLK', AMBER) +
        wire(222, 128, 288, 128) + dot(252, 128) + capV(252, 160, 'C_H', 'Hold') + wire(252, 128, 252, 154) + wire(252, 166, 252, 190) + gnd(252, 190) +
        opamp(320, 142, 'A2', false) + wire(356, 142, 398, 142, GREEN) + term(404, 142, 'Vout', GREEN) +
        wire(134, 128, 134, 168) + wire(134, 168, 66, 168) + wire(66, 168, 66, 142) +
        wire(356, 142, 356, 178) + wire(356, 178, 288, 178) + wire(288, 178, 288, 156) +
        infoStrip([['Sample', 'SW Closed Track', CYAN], ['Hold', 'C_H Stores V', AMBER], ['Buffer A2', 'High Zin FET', VIOLET], ['Use', 'ADC Front-End', GREEN]]);
      return frame(t, 'Sample-and-Hold Circuit · Track-Hold Buffer for ADC Sampling', b, false);
    },
    bjt_wilson_mirror: function (p, t) {
      // Q1(132,152): B(110,152), C(142,124), E(142,180)
      // Q2(238,152): B(216,152), C(248,124), E(248,180)
      // Q3(238, 92): B(216, 92), C(248, 64), E(248,120)
      const b = term(94, 54, 'I_ref', CYAN) + wire(94, 59, 94, 62) + resV(94, 86, 'Rref', '') +
        wire(94, 110, 94, 124) + wire(94, 124, 142, 124) + dot(142, 124) +
        wire(142, 124, 142, 92) + wire(142, 92, 216, 92) +
        bjtNpn(132, 152, 'Q1') + bjtNpn(238, 152, 'Q2') + bjtNpn(238, 92, 'Q3') +
        wire(110, 152, 94, 152) + wire(94, 152, 94, 166) + wire(94, 166, 198, 166) +
        wire(198, 166, 198, 152) + wire(198, 152, 216, 152) + dot(198, 152) +
        wire(198, 152, 198, 122) + wire(198, 122, 248, 122) + dot(248, 122) +
        wire(142, 180, 142, 194) + wire(248, 180, 248, 194) + wire(142, 194, 248, 194) + gnd(196, 194) +
        term(248, 52, 'I_out', GREEN) + wire(248, 57, 248, 64) +
        infoStrip([['Error', '~2 / β² (Tiny!)', GREEN], ['Rout', 'β·ro / 2 (High)', CYAN], ['Devices', '3 Matched BJTs', VIOLET], ['Advantage', 'Beats 2-BJT', AMBER]]);
      return frame(t, '3-Transistor Wilson Precision Current Mirror', b, false);
    },
    cmos_nand: function (p, t) {
      const b = vcc(220, 48, 'VDD', RED) + wire(154, 48, 286, 48, RED) +
        box(130, 62, 48, 34, 'MP1', 'PMOS A', PINK) + box(262, 62, 48, 34, 'MP2', 'PMOS B', PINK) +
        wire(154, 48, 154, 62) + wire(286, 48, 286, 62) +
        wire(154, 96, 154, 116) + wire(286, 96, 286, 116) + wire(154, 116, 286, 116) + dot(220, 116) +
        wire(220, 116, 366, 116, GREEN) + term(372, 116, 'Y=¬(A·B)', GREEN) +
        box(196, 128, 48, 32, 'MN1', 'NMOS A', CYAN) + box(196, 168, 48, 32, 'MN2', 'NMOS B', CYAN) +
        wire(220, 116, 220, 128) + wire(220, 160, 220, 168) + wire(220, 200, 220, 210) + gnd(220, 202) +
        term(64, 80, 'A', CYAN) + wire(70, 80, 130, 80) + term(64, 144, 'B', AMBER) + wire(70, 144, 196, 144) +
        infoStrip([['Pull-Up', 'MP1 ‖ MP2', PINK], ['Pull-Down', 'MN1 + MN2', CYAN], ['Static I', '≈ 0 (CMOS)', GREEN], ['Universal', 'Yes (NAND)', AMBER]]);
      return frame(t, '2-Input Static CMOS NAND Gate (4 Transistors)', b, false);
    },
    audio_class_d: function (p, t) {
      const b = term(42, 92, 'Audio', CYAN) + opamp(102, 102, 'CMP', false) + wire(47, 92, 70, 92) +
        term(42, 122, 'Δ Osc', AMBER) + wire(47, 114, 70, 114) +
        wire(138, 102, 170, 102) + box(170, 74, 74, 58, 'Gate Drv', '+ Half-Br', VIOLET) +
        wire(244, 102, 266, 102) + indH(294, 102, 'L', '22 µH') + wire(322, 102, 368, 102, GREEN) +
        dot(344, 102) + capV(344, 142, 'C', '0.47 µF') + wire(344, 102, 344, 136) + wire(344, 148, 344, 178) + gnd(344, 178) +
        box(368, 82, 46, 40, 'Spk', '4–8 Ω', GREEN) + wire(391, 122, 391, 178) + wire(344, 178, 391, 178) +
        infoStrip([['Carrier', '250–600 kHz', AMBER], ['Efficiency', '88–95%', GREEN], ['Filter', '2nd-Order LC', VIOLET], ['Mod.', 'PWM Class-D', CYAN]]);
      return frame(t, 'Class-D PWM Switching Audio Power Amplifier + LC Demodulator', b, false);
    },
    surge_mov_tvs: function (p, t) {
      const b = term(44, 88, 'Line', RED) + wire(49, 88, 92, 88) + box(92, 74, 48, 28, 'F1', 'Fuse', AMBER) +
        wire(140, 88, 326, 88) + dot(188, 88) + dot(268, 88) +
        box(164, 114, 48, 42, 'MOV', 'Clamp', PINK) + wire(188, 88, 188, 114) + wire(188, 156, 188, 184) +
        diodeV(268, 136, 'TVS', true, true) + wire(268, 88, 268, 126) + wire(268, 146, 268, 184) +
        wire(44, 184, 326, 184, '#64748b') + gnd(228, 184) + term(332, 88, 'Prot', GREEN) +
        infoStrip([['Stage 1', 'Fuse + MOV', AMBER], ['Stage 2', 'Fast TVS <1ns', GREEN], ['Standard', 'IEC 61000-4-5', CYAN], ['Hazard', 'Mains Surge', RED]]);
      return frame(t, 'Layered Surge Protection · Fuse + MOV + TVS Clamp', b, false);
    },
    fiber_pin_tia: function (p, t) {
      const b = term(48, 72, '+Vrev', RED) + diodeV(86, 108, 'PIN', false, true) + wire(86, 72, 86, 98) +
        arrow(56, 98, 72, 108, AMBER) + arrow(56, 112, 72, 120, AMBER) +
        wire(86, 118, 86, 126) + wire(86, 126, 178, 126) + opamp(210, 140, 'TIA', true) +
        dot(148, 126) + wire(148, 126, 148, 78) + resH(208, 78, 'Rf', '10 kΩ') +
        wire(148, 78, 182, 78) + wire(234, 78, 272, 78) + wire(272, 78, 272, 140) + dot(272, 140) +
        dot(166, 78) + dot(252, 78) + wire(166, 78, 166, 52) + wire(166, 52, 203, 52) +
        capH(208, 52, 'Cf', '') + wire(213, 52, 252, 52) + wire(252, 52, 252, 78) +
        wire(246, 140, 324, 140, GREEN) + term(330, 140, 'Vout', GREEN) +
        wire(178, 154, 162, 154) + wire(162, 154, 162, 188) + gnd(162, 188) +
        infoStrip([['Optical In', 'hν → I_photo', CYAN], ['Gain', 'Vout = −Ip·Rf', AMBER], ['Bandwidth', 'MHz–Gbps', GREEN], ['Bias', 'Reverse PIN', VIOLET]]);
      return frame(t, 'Fiber-Optic PIN Photodiode + Transimpedance Amplifier (TIA)', b, false);
    },
    solar_pv_bypass: function (p, t) {
      const b = box(86, 62, 78, 42, 'PV Sub-1', '12 V / Isc', AMBER) + box(86, 126, 78, 42, 'PV Sub-2', 'Shaded!', PINK) +
        wire(125, 104, 125, 126) + wire(125, 48, 125, 62) + wire(125, 168, 125, 190) +
        diodeV(212, 83, 'D_bp1', false, true) + wire(164, 62, 212, 62) + wire(212, 62, 212, 73) + wire(212, 93, 212, 104) + wire(164, 104, 212, 104) +
        diodeV(212, 147, 'D_bp2', false, true) + wire(164, 126, 212, 126) + wire(212, 126, 212, 137) + wire(212, 157, 212, 168) + wire(164, 168, 212, 168) +
        diodeH(292, 54, 'D_blk', false, false) + wire(125, 54, 282, 54) + wire(302, 54, 376, 54, GREEN) + term(382, 54, '+Array', GREEN) + gnd(125, 190) +
        infoStrip([['Bypass', 'Prevents Hotspot', PINK], ['Blocking', 'No Night Drain', AMBER], ['Diode', 'Schottky Low Vf', CYAN], ['Loss', '1 Substring Drop', VIOLET]]);
      return frame(t, 'Solar PV String · Bypass & Blocking Diode Protection', b, false);
    },
    current_shunt_ina: function (p, t) {
      const b = term(44, 72, 'I_load→', RED) + wire(49, 72, 114, 72) + resH(140, 72, 'R_shunt', '10 mΩ') +
        wire(166, 72, 250, 72) + term(256, 72, 'Load', GREEN) +
        wire(114, 72, 114, 122) + wire(166, 72, 166, 150) +
        wire(114, 122, 224, 122) + wire(166, 150, 224, 150) +
        opamp(266, 136, 'INA', false) + wire(302, 136, 366, 136, GREEN) + term(372, 136, 'V_sense', GREEN) +
        infoStrip([['Voltage', 'V = I × R_sh', AMBER], ['CMRR', '> 80–120 dB', CYAN], ['Mode', 'High-Side Diff', VIOLET], ['Loss', 'P = I²·R_sh', PINK]]);
      return frame(t, 'High-Side Shunt Resistor Current-Sense Amplifier', b, false);
    },
    triac_zero_cross: function (p, t) {
      const b = term(42, 112, 'MCU', CYAN) + resH(92, 112, 'R_in', '330 Ω') +
        box(126, 78, 86, 68, 'MOC3041', 'Zero-Cross', AMBER) +
        wire(212, 112, 252, 112) + resH(278, 112, 'R_g', '360 Ω') +
        box(320, 82, 62, 64, 'TRIAC', 'AC Sw', VIOLET) +
        wire(351, 56, 351, 82, RED) + term(351, 48, 'AC Load', RED) +
        wire(351, 146, 351, 184) + term(351, 192, 'Neutral', CYAN) +
        capV(408, 100, 'C_s', '') + resV(408, 140, 'R_s', '') +
        wire(351, 66, 408, 66) + wire(408, 66, 408, 94) + wire(408, 106, 408, 116) + wire(408, 164, 408, 174) + wire(408, 174, 351, 174) +
        infoStrip([['Trigger', 'Zero-Cross Only', GREEN], ['Isolation', 'Optotriac 5kV', CYAN], ['EMI', 'Low dv/dt', AMBER], ['Hazard', 'Mains AC', RED]]);
      return frame(t, 'Zero-Cross Optotriac Isolated AC Switch + RC Snubber', b, false);
    }
  };

  function render(topology, params, title) {
    const fn = TOPOLOGIES[topology];
    if (!fn) return '';
    return fn(params || {}, title || topology);
  }

  function isConceptual(topology) {
    return CONCEPTUAL_TOPOLOGIES.has(String(topology || ''));
  }

  function count() {
    return Object.keys(TOPOLOGIES).length;
  }

  W.CircuitSchematicEngine = {
    TOPOLOGIES: TOPOLOGIES,
    CONCEPTUAL_TOPOLOGIES: CONCEPTUAL_TOPOLOGIES,
    render: render,
    isConceptual: isConceptual,
    count: count,
    esc: esc
  };
})(typeof window !== 'undefined' ? window : globalThis);
