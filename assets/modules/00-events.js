/* TG SBTET Study Hub — CSP-safe delegated event dispatcher (zero eval / zero Function) */
(function () {
  'use strict';

  var FORBIDDEN_KEYS = { __proto__: 1, prototype: 1, constructor: 1 };

  function isSafeKey(k) {
    return typeof k === 'string' && k.length > 0 && !FORBIDDEN_KEYS[k];
  }

  function skipWs(s, i) {
    while (i < s.length && /\s/.test(s.charAt(i))) i++;
    return i;
  }

  function parseString(s, i) {
    var quote = s.charAt(i++);
    var out = '';
    while (i < s.length) {
      var ch = s.charAt(i++);
      if (ch === '\\' && i < s.length) {
        var nx = s.charAt(i++);
        if (nx === 'n') out += '\n';
        else if (nx === 'r') out += '\r';
        else if (nx === 't') out += '\t';
        else out += nx;
      } else if (ch === quote) {
        return { value: out, next: i };
      } else {
        out += ch;
      }
    }
    throw new Error('Unterminated string literal');
  }

  function parseValue(s, i, el, ev) {
    i = skipWs(s, i);
    var ch = s.charAt(i);

    if (ch === "'" || ch === '"') {
      return parseString(s, i);
    }

    if (ch === '{') {
      i++;
      var obj = {};
      i = skipWs(s, i);
      while (i < s.length && s.charAt(i) !== '}') {
        var key;
        if (s.charAt(i) === "'" || s.charAt(i) === '"') {
          var kp = parseString(s, i);
          key = kp.value;
          i = skipWs(s, kp.next);
        } else {
          var km = /^[A-Za-z_$][\w$]*/.exec(s.slice(i));
          if (!km) throw new Error('Invalid object key');
          key = km[0];
          i = skipWs(s, i + key.length);
        }
        if (s.charAt(i) !== ':') throw new Error('Expected ":" in object literal');
        var vp = parseValue(s, i + 1, el, ev);
        if (isSafeKey(key)) obj[key] = vp.value;
        i = skipWs(s, vp.next);
        if (s.charAt(i) === ',') {
          i = skipWs(s, i + 1);
        } else if (s.charAt(i) !== '}') {
          throw new Error('Expected "," or "}" in object literal');
        }
      }
      if (s.charAt(i) !== '}') throw new Error('Unterminated object literal');
      return { value: obj, next: i + 1 };
    }

    if (ch === '+') {
      var up = parseValue(s, i + 1, el, ev);
      return { value: +up.value, next: up.next };
    }

    var nm = /^-?\d+(?:\.\d+)?/.exec(s.slice(i));
    if (nm) {
      return { value: Number(nm[0]), next: i + nm[0].length };
    }

    var im = /^[A-Za-z_$][\w$.]*/.exec(s.slice(i));
    if (im) {
      var tok = im[0];
      var next = i + tok.length;
      if (tok === 'true') return { value: true, next: next };
      if (tok === 'false') return { value: false, next: next };
      if (tok === 'null') return { value: null, next: next };
      if (tok === 'undefined') return { value: undefined, next: next };
      if (tok === 'this') return { value: el, next: next };
      if (tok === 'this.value') return { value: el ? el.value : '', next: next };
      if (tok === 'this.checked') return { value: !!(el && el.checked), next: next };
      if (tok === 'this.files') return { value: el ? el.files : null, next: next };
      if (tok === 'event') return { value: ev, next: next };
      throw new Error('Unsupported token: ' + tok);
    }

    throw new Error('Unexpected character: ' + ch);
  }

  function resolveCallable(pathStr) {
    var parts = pathStr.split('.');
    if (parts[0] === 'window') parts.shift();
    if (!parts.length) return null;
    var ctx = window;
    for (var i = 0; i < parts.length - 1; i++) {
      if (!isSafeKey(parts[i]) || ctx == null) return null;
      ctx = ctx[parts[i]];
    }
    var fnName = parts[parts.length - 1];
    if (!isSafeKey(fnName) || ctx == null) return null;
    var fn = ctx[fnName];
    return typeof fn === 'function' ? { ctx: ctx, fn: fn } : null;
  }

  function splitStatements(expr) {
    var stmts = [];
    var cur = '';
    var quote = '';
    var depth = 0;
    for (var i = 0; i < expr.length; i++) {
      var ch = expr.charAt(i);
      if (quote) {
        cur += ch;
        if (ch === '\\' && i + 1 < expr.length) {
          cur += expr.charAt(++i);
        } else if (ch === quote) {
          quote = '';
        }
      } else if (ch === "'" || ch === '"') {
        quote = ch;
        cur += ch;
      } else if (ch === '(' || ch === '{') {
        depth++;
        cur += ch;
      } else if (ch === ')' || ch === '}') {
        depth = Math.max(0, depth - 1);
        cur += ch;
      } else if (ch === ';' && depth === 0) {
        if (cur.trim()) stmts.push(cur.trim());
        cur = '';
      } else {
        cur += ch;
      }
    }
    if (cur.trim()) stmts.push(cur.trim());
    return stmts;
  }

  function invokeStatement(stmt, el, ev) {
    if (stmt === 'event.stopPropagation()') {
      if (ev && typeof ev.stopPropagation === 'function') ev.stopPropagation();
      return;
    }
    if (stmt === 'event.preventDefault()') {
      if (ev && typeof ev.preventDefault === 'function') ev.preventDefault();
      return;
    }
    var m = /^([A-Za-z_$][\w$.]*)\s*\(([\s\S]*)\)$/.exec(stmt);
    if (!m) {
      throw new Error('Invalid action statement: ' + stmt);
    }
    var target = resolveCallable(m[1]);
    if (!target) return;
    var argStr = m[2].trim();
    var args = [];
    if (argStr.length > 0) {
      var i = 0;
      while (i < argStr.length) {
        var parsed = parseValue(argStr, i, el, ev);
        args.push(parsed.value);
        i = skipWs(argStr, parsed.next);
        if (i < argStr.length) {
          if (argStr.charAt(i) !== ',') throw new Error('Expected "," between arguments');
          i = skipWs(argStr, i + 1);
        }
      }
    }
    return target.fn.apply(target.ctx, args);
  }

  function runAction(expr, el, ev) {
    if (!expr) return;
    var stmts = splitStatements(expr);
    for (var i = 0; i < stmts.length; i++) {
      try {
        invokeStatement(stmts[i], el, ev);
      } catch (err) {
        if (window.console && typeof window.console.warn === 'function') {
          window.console.warn('[events] failed to run action:', stmts[i], err);
        }
      }
    }
  }

  function bindDelegated(eventName, attrName, capture) {
    document.addEventListener(eventName, function (ev) {
      var target = ev && ev.target;
      if (!target) return;
      if (capture) {
        if (target.getAttribute && target.hasAttribute && target.hasAttribute(attrName)) {
          runAction(target.getAttribute(attrName), target, ev);
        }
        return;
      }
      var el = target.nodeType === 1 ? target : target.parentElement;
      if (!el || typeof el.closest !== 'function') return;
      var matched = el.closest('[' + attrName + ']');
      if (!matched) return;
      runAction(matched.getAttribute(attrName), matched, ev);
    }, !!capture);
  }

  bindDelegated('click', 'data-on-click', false);
  bindDelegated('change', 'data-on-change', false);
  bindDelegated('input', 'data-on-input', false);
  bindDelegated('keydown', 'data-on-keydown', false);
  bindDelegated('error', 'data-on-error', true);

  document.addEventListener('keydown', function (ev) {
    if (!ev || ev.key !== 'Enter') return;
    var target = ev.target;
    if (!target || typeof target.closest !== 'function') return;
    var matched = target.closest('[data-on-enter]');
    if (!matched) return;
    runAction(matched.getAttribute('data-on-enter'), matched, ev);
  }, false);

  // Small CSP-safe helpers replacing inline DOM mutations
  window.__toggleFlip = function (el) {
    if (el && el.classList && typeof el.classList.toggle === 'function') {
      el.classList.toggle('flipped');
    }
  };

  window.__updateTrainingNum = function (field, minVal, fallbackVal, rawVal) {
    if (typeof window.updateTrainingField === 'function') {
      window.updateTrainingField(field, Math.max(Number(minVal) || 0, Number(rawVal) || Number(fallbackVal) || 0));
    }
  };

  window.v6SetCurSem = function (sem) {
    window.V6_CUR_SEM = sem;
    if (typeof window.v6RenderCurriculum === 'function') window.v6RenderCurriculum();
  };

  window.v6SetCurQuery = function (query) {
    window.V6_CUR_QUERY = query;
    if (typeof window.v6RenderCurriculum === 'function') window.v6RenderCurriculum();
  };

  window.__dispatchEventExpr = runAction;
})();
