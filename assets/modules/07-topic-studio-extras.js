/* ==========================================================================
   Topic Studio Extras (07-topic-studio-extras.js)
   100% CSP-safe, offline-first, zero inline JS, zero external trackers:
     1. Interactive Flashcards & Quick Quiz Mode (linked to Due for Review)
     2. Voice Search (SpeechRecognition) & Read-Aloud (speechSynthesis)
     3. Multi-Language UI Chrome (EN / తెలుగు / हिन्दी)
     4. Portable Sync & Backup (Export/Import JSON + Copy/Paste Sync Code)
     5. Footer links & modals: Keyboard Shortcuts, Privacy, About & Live Status
     6. Client-side Error Ring Buffer + opt-in anonymous error count reporting
   ========================================================================== */
(function () {
  'use strict';
  const W = window;

  const EXTRAS_KEY = 'topic_studio_extras_v1';
  const PRO_KEY = 'topic_studio_pro_v1';
  const INTEL_KEY = 'topic_studio_intel_v1';
  const FORBIDDEN = { __proto__: 1, prototype: 1, constructor: 1 };
  const MAX_ERRORS = 20;
  const LANGS = ['en', 'te', 'hi'];

  function esc(s) {
    if (typeof W.__escapeHtml === 'function') return W.__escapeHtml(s);
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  function safeAttr(raw) {
    return esc(String(raw == null ? '' : raw).replace(/[\\'"`\r\n\0]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 160));
  }

  function isSafeKey(k) {
    return typeof k === 'string' && k.length > 0 && !FORBIDDEN[k];
  }

  function readExtras() {
    try {
      const p = JSON.parse(W.localStorage.getItem(EXTRAS_KEY) || 'null');
      if (p && typeof p === 'object') {
        return {
          lang: LANGS.includes(p.lang) ? p.lang : 'en',
          errors: Array.isArray(p.errors) ? p.errors.slice(-MAX_ERRORS) : []
        };
      }
    } catch (_) {}
    return { lang: 'en', errors: [] };
  }

  function writeExtras(data) {
    try {
      data.errors = (data.errors || []).slice(-MAX_ERRORS);
      W.localStorage.setItem(EXTRAS_KEY, JSON.stringify(data));
    } catch (_) {}
  }

  function readJson(key, fallback) {
    try {
      const v = JSON.parse(W.localStorage.getItem(key) || 'null');
      return v && typeof v === 'object' ? v : fallback;
    } catch (_) { return fallback; }
  }

  function sanitizePlainObject(obj) {
    if (!obj || typeof obj !== 'object' || Array.isArray(obj)) return null;
    const out = Object.create(null);
    Object.keys(obj).forEach(function (k) {
      if (!isSafeKey(k)) return;
      const v = obj[k];
      if (v && typeof v === 'object' && !Array.isArray(v)) out[k] = sanitizePlainObject(v);
      else out[k] = v;
    });
    return out;
  }

  /* ---------------- 1. Multi-Language UI Chrome (EN / తెలుగు / हिन्दी) ---------------- */
  const I18N = {
    en: {
      brandSub: 'Search any topic',
      heroTitle: 'What do you want to learn today?',
      heroSub: 'Type any topic for step-by-step explanations, formulas, calculators, 2D diagrams, and 3D models.',
      searchPh: 'Search any topic…',
      searchBtn: 'Search',
      totd: 'Topic of the day:',
      quizBtn: 'Flashcards & Quiz',
      syncBtn: 'Sync',
      listenBtn: 'Listen',
      stopBtn: 'Stop',
      voiceTitle: 'Voice search',
      shortcutsLink: 'Shortcuts',
      privacyLink: 'Privacy',
      aboutLink: 'About & Status',
      footerNote: 'Offline-ready • Local-first privacy • Zero ads'
    },
    te: {
      brandSub: 'ఏ అంశమైనా వెతకండి',
      heroTitle: 'ఈరోజు మీరు ఏమి నేర్చుకోవాలనుకుంటున్నారు?',
      heroSub: 'దశల వారీ వివరణలు, సూత్రాలు, కాలిక్యులేటర్లు, 2D చిత్రాలు మరియు 3D నమూనాల కోసం టైప్ చేయండి.',
      searchPh: 'ఏ అంశమైనా వెతకండి…',
      searchBtn: 'వెతకండి',
      totd: 'నేటి అంశం:',
      quizBtn: 'ఫ్లాష్‌కార్డ్స్ & క్విజ్',
      syncBtn: 'సింక్',
      listenBtn: 'వినండి',
      stopBtn: 'ఆపండి',
      voiceTitle: 'వాయిస్ సెర్చ్',
      shortcutsLink: 'షార్ట్‌కట్స్',
      privacyLink: 'గోప్యత',
      aboutLink: 'గురించి & స్థితి',
      footerNote: 'ఆఫ్‌లైన్ సిద్ధంగా ఉంది • మీ డేటా మీ వద్దే ఉంటుంది • ప్రకటనలు లేవు'
    },
    hi: {
      brandSub: 'कोई भी विषय खोजें',
      heroTitle: 'आज आप क्या सीखना चाहते हैं?',
      heroSub: 'स्टेप-बाय-स्टेप व्याख्या, फ़ॉर्मूले, कैलकुलेटर, 2D आरेख और 3D मॉडल के लिए कोई भी विषय टाइप करें।',
      searchPh: 'कोई भी विषय खोजें…',
      searchBtn: 'खोजें',
      totd: 'आज का विषय:',
      quizBtn: 'फ़्लैशकार्ड और क्विज़',
      syncBtn: 'सिंक',
      listenBtn: 'सुनें',
      stopBtn: 'रोकें',
      voiceTitle: 'वॉइस खोज',
      shortcutsLink: 'शॉर्टकट',
      privacyLink: 'गोपनीयता',
      aboutLink: 'परिचय और स्थिति',
      footerNote: 'ऑफ़लाइन तैयार • लोकल-फ़र्स्ट प्राइवेसी • विज्ञापन नहीं'
    }
  };

  function tr(key) {
    const lang = readExtras().lang;
    return (I18N[lang] && I18N[lang][key]) || I18N.en[key] || key;
  }

  function applyLanguage() {
    const lang = readExtras().lang;
    try { document.documentElement.lang = lang; } catch (_) {}
    const sub = document.querySelector('#tsHomeWidget .ts-hero-sub');
    if (sub) sub.textContent = tr('heroSub');
    const inp = document.getElementById('tsHomeInput');
    if (inp) inp.setAttribute('placeholder', tr('searchPh'));
    const sBtn = document.querySelector('#tsHomeWidget .ts-search-bar-lg > .btn-primary');
    if (sBtn) sBtn.textContent = tr('searchBtn') + ' →';
    const totdLbl = document.querySelector('#tsTotd > span');
    if (totdLbl) totdLbl.textContent = tr('totd');
    const vBtn = document.getElementById('tsVoiceBtn');
    if (vBtn) vBtn.setAttribute('title', tr('voiceTitle'));
    const readBtn = document.getElementById('tsReadBtn');
    if (readBtn) readBtn.textContent = _speaking ? '⏹ ' + tr('stopBtn') : '🔊 ' + tr('listenBtn');
    const qChip = document.querySelector('#tsExtrasBar .ts-chip[data-on-click*="tsExOpenQuiz"]');
    if (qChip) qChip.textContent = '⚡ ' + tr('quizBtn');
    const sChip = document.querySelector('#tsExtrasBar .ts-chip[data-on-click*="tsExOpenSync"]');
    if (sChip) sChip.textContent = '☁ ' + tr('syncBtn');
    document.querySelectorAll('.ts-lang-btn').forEach(function (b) {
      b.classList.toggle('active', b.getAttribute('data-lang') === lang);
    });
    updateFooterLabels();
  }

  W.tsExSetLang = function (lang) {
    const next = LANGS.includes(lang) ? lang : 'en';
    const ex = readExtras();
    ex.lang = next;
    writeExtras(ex);
    applyLanguage();
    if (typeof W.showToast === 'function') {
      W.showToast(next === 'te' ? 'భాష తెలుగులోకి మార్చబడింది' : next === 'hi' ? 'भाषा हिन्दी में बदली गई' : 'Language set to English');
    }
  };

  /* ---------------- 2. Voice Search & Read-Aloud ---------------- */
  let _recognition = null;
  let _speaking = false;

  function stopSpeaking() {
    _speaking = false;
    try {
      if (W.speechSynthesis && typeof W.speechSynthesis.cancel === 'function') W.speechSynthesis.cancel();
    } catch (_) {}
    const btn = document.getElementById('tsReadBtn');
    if (btn) btn.textContent = '🔊 ' + tr('listenBtn');
  }

  W.tsExVoiceSearch = function () {
    const SR = W.SpeechRecognition || W.webkitSpeechRecognition;
    if (!SR) {
      if (typeof W.showToast === 'function') W.showToast('Voice search is not supported in this browser.');
      return;
    }
    const btn = document.getElementById('tsVoiceBtn');
    if (_recognition) {
      try { _recognition.stop(); } catch (_) {}
      _recognition = null;
      if (btn) btn.classList.remove('listening');
      return;
    }
    try {
      const rec = new SR();
      const lang = readExtras().lang;
      rec.lang = lang === 'te' ? 'te-IN' : lang === 'hi' ? 'hi-IN' : 'en-IN';
      rec.interimResults = false;
      rec.maxAlternatives = 1;
      _recognition = rec;
      if (btn) btn.classList.add('listening');
      rec.onresult = function (ev) {
        const transcript = ev && ev.results && ev.results[0] && ev.results[0][0] ? String(ev.results[0][0].transcript || '').trim() : '';
        if (transcript) {
          const inp = document.getElementById('tsHomeInput');
          if (inp) inp.value = transcript.slice(0, 200);
          if (typeof W.topicStudioSearch === 'function') W.topicStudioSearch(transcript.slice(0, 200), 'tsInlineResults');
        }
      };
      rec.onerror = function () {
        if (typeof W.showToast === 'function') W.showToast('Could not capture voice input.');
      };
      rec.onend = function () {
        _recognition = null;
        if (btn) btn.classList.remove('listening');
      };
      rec.start();
    } catch (_) {
      _recognition = null;
      if (btn) btn.classList.remove('listening');
      if (typeof W.showToast === 'function') W.showToast('Microphone permission denied or unavailable.');
    }
  };

  W.tsExToggleReadAloud = function () {
    if (!W.speechSynthesis || typeof W.SpeechSynthesisUtterance !== 'function') {
      if (typeof W.showToast === 'function') W.showToast('Read-aloud is not supported in this browser.');
      return;
    }
    if (_speaking) { stopSpeaking(); return; }
    const shell = document.querySelector('#tsInlineResults .ts-result-shell');
    if (!shell) return;
    const titleEl = shell.querySelector('.ts-res-title');
    const paras = Array.from(shell.querySelectorAll('.ts-step .ts-p')).slice(0, 3).map(function (el) { return el.textContent.trim(); });
    const text = [titleEl ? titleEl.textContent.trim() : ''].concat(paras).join('. ').slice(0, 1400);
    if (!text) return;
    try {
      const utt = new W.SpeechSynthesisUtterance(text);
      utt.rate = 1;
      utt.onend = stopSpeaking;
      utt.onerror = stopSpeaking;
      _speaking = true;
      const btn = document.getElementById('tsReadBtn');
      if (btn) btn.textContent = '⏹ ' + tr('stopBtn');
      W.speechSynthesis.cancel();
      W.speechSynthesis.speak(utt);
    } catch (_) {
      stopSpeaking();
    }
  };

  function injectVoiceButton() {
    const bar = document.querySelector('#tsHomeWidget .ts-search-bar-lg');
    if (!bar || document.getElementById('tsVoiceBtn')) return;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.id = 'tsVoiceBtn';
    btn.className = 'ts-voice-btn';
    btn.setAttribute('aria-label', 'Voice search');
    btn.setAttribute('title', tr('voiceTitle'));
    btn.setAttribute('data-on-click', 'tsExVoiceSearch()');
    btn.textContent = '🎤';
    const submitBtn = bar.querySelector('.btn-primary');
    if (submitBtn) bar.insertBefore(btn, submitBtn);
    else bar.appendChild(btn);
  }

  function injectReadButton() {
    const actions = document.querySelector('#tsInlineResults .ts-pro-actions');
    if (!actions || document.getElementById('tsReadBtn')) return;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.id = 'tsReadBtn';
    btn.className = 'btn btn-sm';
    btn.setAttribute('data-on-click', 'tsExToggleReadAloud()');
    btn.textContent = _speaking ? '⏹ ' + tr('stopBtn') : '🔊 ' + tr('listenBtn');
    actions.appendChild(btn);
  }

  /* ---------------- 3. Shared Extras Modal ---------------- */
  function ensureModal() {
    let m = document.getElementById('tsExModal');
    if (m) return m;
    m = document.createElement('div');
    m.id = 'tsExModal';
    m.className = 'ts-modal';
    m.innerHTML =
      '<div class="ts-modal-backdrop" data-on-click="tsExCloseModal()"></div>' +
      '<div class="ts-modal-dialog ts-ex-dialog" role="dialog" aria-modal="true" aria-labelledby="tsExModalTitle">' +
        '<div class="ts-modal-top">' +
          '<span class="ts-modal-logo" id="tsExModalTitle">Topic Studio</span>' +
          '<button type="button" class="btn btn-sm" data-on-click="tsExCloseModal()">✕ Close</button>' +
        '</div>' +
        '<div id="tsExModalBody" class="ts-ex-body"></div>' +
      '</div>';
    document.body.appendChild(m);
    return m;
  }

  function openModal(title, html) {
    const m = ensureModal();
    const t = document.getElementById('tsExModalTitle');
    const b = document.getElementById('tsExModalBody');
    if (t) t.textContent = title;
    if (b) b.innerHTML = html;
    m.classList.add('open');
  }

  W.tsExCloseModal = function () {
    const m = document.getElementById('tsExModal');
    if (m) m.classList.remove('open');
  };

  /* ---------------- 4. Interactive Flashcards & Quick Quiz ---------------- */
  const CORE_DECK = [
    { q: 'PN Junction Diode', f: 'I = I_s (e^(V / nV_T) − 1)', a: 'Conducts easily in forward bias (~0.7 V for Si, ~0.3 V for Ge) and blocks current in reverse bias until breakdown.' },
    { q: 'Half-Wave Rectifier', f: 'V_dc = V_m / π, η_max = 40.6%', a: 'Uses one diode to pass only half of the AC cycle; ripple factor is 1.21.' },
    { q: 'Full-Wave Rectifier', f: 'V_dc = 2V_m / π, η_max = 81.2%', a: 'Uses both halves of the AC cycle for double the DC output and lower ripple (0.482).' },
    { q: 'RC Low-Pass Filter', f: 'τ = RC, f_c = 1 / (2πRC)', a: 'Passes low frequencies and attenuates signals above the −3 dB cutoff frequency.' },
    { q: 'Op-Amp Inverting Amplifier', f: 'A_v = −R_f / R_in', a: 'Virtual ground at the inverting terminal fixes input current to V_in / R_in, producing an inverted scaled output.' },
    { q: "Ohm's Law", f: 'V = I × R, P = V² / R', a: 'Linear relation between voltage, current, and resistance in ohmic conductors.' },
    { q: 'Voltage Divider', f: 'V_out = V_in × R₂ / (R₁ + R₂)', a: 'Splits input voltage proportionally across series resistors when load current is negligible.' },
    { q: 'Carnot Cycle', f: 'η_max = 1 − T_C / T_H', a: 'Upper theoretical efficiency limit for any heat engine working between Kelvin temperatures T_H and T_C.' },
    { q: 'Mohr Circle', f: 'R = √(((σ_x − σ_y)/2)² + τ_xy²)', a: 'Graphical tool giving principal stresses σ₁, σ₂ and maximum shear stress τ_max on any rotated plane.' },
    { q: 'Shannon Capacity', f: 'C = B log₂(1 + SNR)', a: 'Maximum error-free data rate (bps) achievable over a channel of bandwidth B and signal-to-noise ratio SNR.' },
    { q: 'AVL Tree', f: '|BF| = |h_L − h_R| ≤ 1', a: 'Self-balancing binary search tree guaranteeing O(log n) lookup, insert, and delete via rotations.' },
    { q: 'Attention Mechanism', f: 'softmax(QKᵀ / √d_k) V', a: 'Weights each token against every other token in a sequence so models capture long-range context.' }
  ];

  let _deck = [];
  let _deckIdx = 0;
  let _flipped = false;
  let _quizMode = false;
  let _quizScore = 0;
  let _quizAnswered = 0;
  let _quizPicked = -1;

  function buildDeck() {
    const pro = readJson(PRO_KEY, { bookmarks: [], reviews: {} });
    const now = Date.now();
    const seen = new Set();
    const out = [];
    const addCard = function (q, f, a, tag) {
      const k = String(q || '').toLowerCase();
      if (!k || seen.has(k)) return;
      seen.add(k);
      out.push({ q: q, f: f || 'Core concept', a: a, tag: tag });
    };

    // Prioritize due spaced-repetition topics
    Object.values(pro.reviews || {}).forEach(function (r) {
      if (r && r.nextDue <= now) {
        const hit = CORE_DECK.find(function (c) { return c.q.toLowerCase() === String(r.q || '').toLowerCase(); });
        addCard(r.title || r.q, hit ? hit.f : 'Review topic', hit ? hit.a : 'Recall definition, formula, diagram, and one example — then open the topic to verify.', 'Due');
      }
    });
    // Saved bookmarks next
    (pro.bookmarks || []).forEach(function (b) {
      if (!b || !b.q) return;
      const hit = CORE_DECK.find(function (c) { return c.q.toLowerCase() === String(b.q).toLowerCase(); });
      addCard(b.title || b.q, hit ? hit.f : 'Saved topic', hit ? hit.a : 'Recall the main equation, working steps, and common mistake for this saved topic.', 'Saved');
    });
    CORE_DECK.forEach(function (c) { addCard(c.q, c.f, c.a, 'Core'); });
    return out;
  }

  function renderDeck() {
    if (!_deck.length) return;
    const card = _deck[_deckIdx % _deck.length];
    const modeTabs =
      '<div class="ts-ex-tabs">' +
        '<button type="button" class="ts-lvl-btn' + (!_quizMode ? ' active' : '') + '" data-on-click="tsExDeckMode(false)">Flashcards</button>' +
        '<button type="button" class="ts-lvl-btn' + (_quizMode ? ' active' : '') + '" data-on-click="tsExDeckMode(true)">Quick Quiz</button>' +
        '<span class="ts-ex-progress">Card ' + ((_deckIdx % _deck.length) + 1) + ' / ' + _deck.length + (_quizMode ? ' · Score ' + _quizScore + '/' + _quizAnswered : '') + '</span>' +
      '</div>';

    if (!_quizMode) {
      const body = modeTabs +
        '<div class="ts-flashcard' + (_flipped ? ' flipped' : '') + '" data-on-click="tsExFlipCard()">' +
          '<span class="ts-fc-tag">' + esc(card.tag) + '</span>' +
          '<h3>' + esc(card.q) + '</h3>' +
          (_flipped
            ? '<div class="ts-fc-ans"><div class="ts-fc-formula"><code>' + esc(card.f) + '</code></div><p>' + esc(card.a) + '</p></div>'
            : '<p class="ts-fc-hint">Tap card to reveal formula &amp; key explanation</p>') +
        '</div>' +
        '<div class="ts-ex-actions">' +
          '<button type="button" class="btn btn-sm" data-on-click="tsExRateCard(-1)">Again (12h)</button>' +
          '<button type="button" class="btn btn-sm btn-soft" data-on-click="tsExRateCard(1)">Good (Next)</button>' +
          '<button type="button" class="btn btn-sm btn-primary" data-on-click="tsExOpenDeckTopic(\'' + safeAttr(card.q) + '\')">Open Full Lesson →</button>' +
        '</div>';
      openModal('Flashcards & Quick Quiz', body);
      return;
    }

    // Build 4 deterministic options around card.f
    const distractors = CORE_DECK.filter(function (c) { return c.q.toLowerCase() !== card.q.toLowerCase(); });
    const picks = [card.f];
    for (let i = 0; picks.length < 4 && i < distractors.length; i++) {
      const alt = distractors[(_deckIdx + i * 3) % distractors.length].f;
      if (!picks.includes(alt)) picks.push(alt);
    }
    // Rotate deterministically per card
    const rot = _deckIdx % picks.length;
    const opts = picks.slice(rot).concat(picks.slice(0, rot));
    const correctIdx = opts.indexOf(card.f);

    const quizBody = modeTabs +
      '<div class="ts-quiz-card">' +
        '<span class="ts-fc-tag">' + esc(card.tag) + '</span>' +
        '<h3>Which formula matches <u>' + esc(card.q) + '</u>?</h3>' +
        '<div class="ts-quiz-opts">' +
          opts.map(function (o, i) {
            let cls = 'ts-quiz-opt';
            if (_quizPicked >= 0) {
              if (i === correctIdx) cls += ' correct';
              else if (i === _quizPicked) cls += ' wrong';
            }
            return '<button type="button" class="' + cls + '" data-on-click="tsExAnswerQuiz(' + i + ',' + correctIdx + ')"><code>' + esc(o) + '</code></button>';
          }).join('') +
        '</div>' +
        (_quizPicked >= 0 ? '<p class="ts-quiz-exp">' + esc(card.a) + '</p>' : '') +
      '</div>' +
      '<div class="ts-ex-actions">' +
        '<button type="button" class="btn btn-sm btn-primary" data-on-click="tsExNextQuiz()">Next Question →</button>' +
      '</div>';
    openModal('Flashcards & Quick Quiz', quizBody);
  }

  W.tsExOpenQuiz = function (startQuiz) {
    _deck = buildDeck();
    _deckIdx = 0;
    _flipped = false;
    _quizMode = !!startQuiz;
    _quizScore = 0;
    _quizAnswered = 0;
    _quizPicked = -1;
    renderDeck();
  };

  W.tsExDeckMode = function (qMode) {
    _quizMode = !!qMode;
    _flipped = false;
    _quizPicked = -1;
    renderDeck();
  };

  W.tsExFlipCard = function () { _flipped = !_flipped; renderDeck(); };

  W.tsExRateCard = function (rating) {
    const card = _deck[_deckIdx % _deck.length];
    if (card) {
      const pro = readJson(PRO_KEY, { level: 'standard', optInTelemetry: false, bookmarks: [], reviews: {} });
      const reviews = sanitizePlainObject(pro.reviews) || Object.create(null);
      const k = card.q.toLowerCase();
      if (isSafeKey(k)) {
        const cur = reviews[k] || { q: card.q, title: card.q, box: 0, lastTs: Date.now(), nextDue: Date.now() };
        const days = [1, 3, 7, 21];
        if (rating > 0) {
          const prevBox = Math.floor(Number(cur.box) || 0);
          cur.box = Math.max(0, Math.min(days.length - 1, Math.max(0, prevBox) + 1));
          cur.nextDue = Date.now() + days[cur.box] * 86400000;
        } else {
          cur.box = 0;
          cur.nextDue = Date.now() + 12 * 3600000;
        }
        cur.lastTs = Date.now();
        reviews[k] = cur;
        pro.reviews = reviews;
        try { W.localStorage.setItem(PRO_KEY, JSON.stringify(pro)); } catch (_) {}
      }
    }
    _deckIdx = (_deckIdx + 1) % _deck.length;
    _flipped = false;
    renderDeck();
  };

  W.tsExAnswerQuiz = function (picked, correct) {
    if (_quizPicked >= 0) return;
    _quizPicked = picked;
    _quizAnswered += 1;
    if (picked === correct) _quizScore += 1;
    renderDeck();
  };

  W.tsExNextQuiz = function () {
    _deckIdx = (_deckIdx + 1) % _deck.length;
    _quizPicked = -1;
    renderDeck();
  };

  W.tsExOpenDeckTopic = function (q) {
    W.tsExCloseModal();
    if (typeof W.topicStudioSearch === 'function') W.topicStudioSearch(q, 'tsInlineResults');
  };

  /* ---------------- 5. Portable Sync & Backup (JSON + Sync Code) ---------------- */
  function buildSnapshot() {
    return {
      schema: 'topic-studio-sync-v1',
      exportedAt: new Date().toISOString(),
      pro: readJson(PRO_KEY, {}),
      intel: readJson(INTEL_KEY, {}),
      extras: { lang: readExtras().lang }
    };
  }

  function applySnapshot(raw) {
    if (!raw || typeof raw !== 'object' || raw.schema !== 'topic-studio-sync-v1') return false;
    const cleanPro = sanitizePlainObject(raw.pro);
    const cleanIntel = sanitizePlainObject(raw.intel);
    if (cleanPro) {
      const safeBookmarks = Array.isArray(cleanPro.bookmarks)
        ? cleanPro.bookmarks
            .filter(function (b) { return b && typeof b === 'object' && typeof b.q === 'string' && b.q.trim(); })
            .slice(0, 60)
            .map(function (b) {
              const q = b.q.trim().slice(0, 140);
              const t = typeof b.title === 'string' && b.title.trim() ? b.title.trim().slice(0, 140) : q;
              const ts = Number.isFinite(Number(b.ts)) ? Number(b.ts) : Date.now();
              return { q: q, title: t, ts: ts };
            })
        : [];
      const rawReviews = sanitizePlainObject(cleanPro.reviews);
      const safeReviews = {};
      if (rawReviews) {
        Object.keys(rawReviews).slice(0, 100).forEach(function (rk) {
          if (!isSafeKey(rk)) return;
          const rv = rawReviews[rk];
          if (!rv || typeof rv !== 'object') return;
          const q = typeof rv.q === 'string' && rv.q.trim() ? rv.q.trim().slice(0, 140) : rk.slice(0, 140);
          const box = Math.max(0, Math.min(3, Math.floor(Number(rv.box) || 0)));
          safeReviews[rk] = {
            q: q,
            title: typeof rv.title === 'string' && rv.title.trim() ? rv.title.trim().slice(0, 140) : q,
            box: box,
            lastTs: Number.isFinite(Number(rv.lastTs)) ? Number(rv.lastTs) : Date.now(),
            nextDue: Number.isFinite(Number(rv.nextDue)) ? Number(rv.nextDue) : Date.now()
          };
        });
      }
      const safePro = {
        level: ['simple', 'standard', 'deep'].includes(cleanPro.level) ? cleanPro.level : 'standard',
        optInTelemetry: !!cleanPro.optInTelemetry,
        bookmarks: safeBookmarks,
        reviews: safeReviews
      };
      try { W.localStorage.setItem(PRO_KEY, JSON.stringify(safePro)); } catch (_) {}
    }
    if (cleanIntel) {
      try {
        const intelJson = JSON.stringify(cleanIntel);
        if (intelJson.length <= 65536) W.localStorage.setItem(INTEL_KEY, intelJson);
      } catch (_) {}
    }
    if (raw.extras && LANGS.includes(raw.extras.lang)) {
      const ex = readExtras();
      ex.lang = raw.extras.lang;
      writeExtras(ex);
      applyLanguage();
    }
    if (typeof W.__tsProAfterRender === 'function') W.__tsProAfterRender('', 'tsInlineResults');
    return true;
  }

  W.tsExOpenSync = function () {
    const snap = buildSnapshot();
    let code = '';
    try { code = btoa(unescape(encodeURIComponent(JSON.stringify(snap)))); } catch (_) {}
    const html =
      '<p class="ts-p">Your bookmarks, review queue, recent searches, level, and language stay private on your device. Transfer them anytime using a portable backup file or sync code.</p>' +
      '<div class="ts-ex-actions">' +
        '<button type="button" class="btn btn-sm btn-primary" data-on-click="tsExDownloadBackup()">⬇ Export JSON Backup</button>' +
        '<label class="btn btn-sm ts-file-btn">⬆ Import JSON<input id="tsExFileIn" type="file" accept="application/json,.json" data-on-change="tsExImportFile(this)"></label>' +
      '</div>' +
      '<div class="ts-sync-box">' +
        '<label for="tsSyncCode"><strong>Cross-device Sync Code</strong> (copy to your phone or paste below):</label>' +
        '<textarea id="tsSyncCode" rows="4" spellcheck="false">' + esc(code) + '</textarea>' +
        '<div class="ts-ex-actions">' +
          '<button type="button" class="btn btn-sm btn-soft" data-on-click="tsExCopySyncCode()">📋 Copy Code</button>' +
          '<button type="button" class="btn btn-sm" data-on-click="tsExApplySyncCode()">↻ Restore From Code</button>' +
        '</div>' +
      '</div>' +
      '<p class="ts-ex-note">Automatic account-based cloud sync requires connecting an external auth/database provider (e.g., Supabase or Firebase) — none is currently attached so zero personal data leaves your browser.</p>';
    openModal('Sync & Backup', html);
  };

  W.tsExDownloadBackup = function () {
    const blob = new Blob([JSON.stringify(buildSnapshot(), null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'topic-studio-backup.json';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
    if (typeof W.showToast === 'function') W.showToast('Backup downloaded');
  };

  W.tsExImportFile = function (input) {
    const file = input && input.files && input.files[0];
    if (!file) return;
    if (file.size > 512 * 1024) {
      if (typeof W.showToast === 'function') W.showToast('Backup file too large (max 512 KB)');
      return;
    }
    const reader = new FileReader();
    reader.onload = function () {
      try {
        const ok = applySnapshot(JSON.parse(String(reader.result || '')));
        if (typeof W.showToast === 'function') W.showToast(ok ? 'Progress restored!' : 'Invalid backup format');
        if (ok) W.tsExCloseModal();
      } catch (_) {
        if (typeof W.showToast === 'function') W.showToast('Could not parse backup file');
      }
    };
    reader.readAsText(file);
  };

  W.tsExCopySyncCode = function () {
    const el = document.getElementById('tsSyncCode');
    if (!el) return;
    try {
      if (W.navigator && W.navigator.clipboard && W.navigator.clipboard.writeText) {
        W.navigator.clipboard.writeText(el.value).catch(function () {});
      }
    } catch (_) {}
    if (typeof W.showToast === 'function') W.showToast('Sync code copied');
  };

  W.tsExApplySyncCode = function () {
    const el = document.getElementById('tsSyncCode');
    if (!el || !el.value.trim()) return;
    try {
      const json = decodeURIComponent(escape(atob(el.value.trim())));
      const ok = applySnapshot(JSON.parse(json));
      if (typeof W.showToast === 'function') W.showToast(ok ? 'Sync code restored!' : 'Invalid sync code');
      if (ok) W.tsExCloseModal();
    } catch (_) {
      if (typeof W.showToast === 'function') W.showToast('Invalid sync code');
    }
  };

  /* ---------------- 6. Privacy, Keyboard Shortcuts & About/Status Modals ---------------- */
  W.tsExOpenShortcuts = function () {
    openModal('Keyboard Shortcuts',
      '<table class="ts-table"><tbody>' +
        '<tr><th><kbd>/</kbd> or <kbd>Ctrl+K</kbd></th><td>Focus search input from anywhere</td></tr>' +
        '<tr><th><kbd>↑</kbd> / <kbd>↓</kbd></th><td>Move through live typo-tolerant suggestions</td></tr>' +
        '<tr><th><kbd>Enter</kbd></th><td>Open selected suggestion or search</td></tr>' +
        '<tr><th><kbd>Esc</kbd></th><td>Close suggestions or open dialog</td></tr>' +
        '<tr><th><kbd>Alt+T</kbd></th><td>Toggle Light / Dark theme</td></tr>' +
      '</tbody></table>'
    );
  };

  W.tsExOpenPrivacy = function () {
    openModal('Privacy & Data',
      '<ul class="ts-ex-list">' +
        '<li><strong>Local-first storage:</strong> Bookmarks, recent searches, level, language, and review schedule stay in your browser’s <code>localStorage</code>.</li>' +
        '<li><strong>Zero ads or tracking cookies:</strong> No analytics scripts, advertising pixels, or third-party trackers are loaded.</li>' +
        '<li><strong>Opt-in feedback only:</strong> Anonymous missing-topic &amp; error counts are <em>OFF by default</em>. When enabled, emails and phone numbers are redacted before counting.</li>' +
        '<li><strong>Live AI requests:</strong> Sent only when you click <em>Explain with Live AI</em>.</li>' +
      '</ul>' +
      '<div class="ts-ex-actions">' +
        '<button type="button" class="btn btn-sm btn-soft" data-on-click="tsExOpenSync()">Export / Backup My Data</button>' +
        '<button type="button" class="btn btn-sm" data-on-click="topicStudioResetIntel()">Clear All Local Data</button>' +
      '</div>'
    );
  };

  W.tsExOpenAbout = function () {
    const errors = readExtras().errors || [];
    const html =
      '<p class="ts-p"><strong>Topic Studio</strong> is an offline-ready engineering and science search workspace with step-by-step explanations, live formula calculators, 2D SVG waveform labs, 30 interactive 3D models, flashcards, and quizzes.</p>' +
      '<div id="tsHealthBox" class="ts-health-box">Checking live status…</div>' +
      '<div class="ts-subhd ts-ex-subhd">Recent Client Error Log (' + errors.length + ')</div>' +
      (errors.length
        ? '<ul class="ts-ex-list">' + errors.slice(-5).reverse().map(function (e) { return '<li><code>' + esc(e.at) + '</code> ' + esc(e.msg) + '</li>'; }).join('') + '</ul>'
        : '<p class="ts-ex-note">No runtime errors recorded in this browser.</p>');
    openModal('About & System Status', html);
    if (typeof W.fetch === 'function') {
      W.fetch('/api/health').then(function (r) { return r.json(); }).then(function (d) {
        const box = document.getElementById('tsHealthBox');
        if (!box || !d) return;
        box.innerHTML =
          '<span>Status: <b>' + esc(d.status || 'ok') + '</b></span>' +
          '<span>Version: <b>' + esc(d.version || '22.0') + '</b></span>' +
          '<span>AI Server Key: <b>' + (d.checks && d.checks.aiKeysConfigured ? 'Ready' : 'Fallback proxy') + '</b></span>' +
          '<span>Redis Store: <b>' + (d.checks && d.checks.redisConfigured ? 'Connected' : 'In-memory') + '</b></span>';
      }).catch(function () {
        const box = document.getElementById('tsHealthBox');
        if (box) box.textContent = 'Offline mode — local content, calculators, 2D SVG labs, and 3D models are ready.';
      });
    }
  };

  /* ---------------- 7. Lightweight Error Ring Buffer (Opt-in Telemetry Only) ---------------- */
  function recordClientError(msg) {
    const clean = String(msg || 'Unknown error').replace(/\s+/g, ' ').trim().slice(0, 140);
    const ex = readExtras();
    ex.errors = (ex.errors || []).concat([{ at: new Date().toISOString().slice(11, 19), msg: clean }]).slice(-MAX_ERRORS);
    writeExtras(ex);
    const pro = readJson(PRO_KEY, { optInTelemetry: false });
    if (pro.optInTelemetry && typeof W.fetch === 'function') {
      try {
        W.fetch('/api/feedback', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ type: 'client_error', query: clean, tag: 'runtime_error', hits: 0, rating: -1 })
        }).catch(function () {});
      } catch (_) {}
    }
  }

  W.addEventListener('error', function (ev) {
    if (ev && ev.message) recordClientError(ev.message);
  });
  W.addEventListener('unhandledrejection', function (ev) {
    const reason = ev && ev.reason;
    recordClientError(reason && reason.message ? reason.message : String(reason || 'Unhandled rejection'));
  });

  /* ---------------- 8. Hero Tools Bar & Clean Footer ---------------- */
  function mountExtrasBar() {
    const hero = document.querySelector('#tsHomeWidget .ts-search-hero');
    if (!hero || document.getElementById('tsExtrasBar')) return;
    const bar = document.createElement('div');
    bar.id = 'tsExtrasBar';
    bar.className = 'ts-extras-bar';
    bar.innerHTML =
      '<button type="button" class="ts-chip" data-on-click="tsExOpenQuiz(false)">⚡ ' + esc(tr('quizBtn')) + '</button>' +
      '<button type="button" class="ts-chip" data-on-click="tsExOpenSync()">☁ ' + esc(tr('syncBtn')) + '</button>' +
      '<span class="ts-lang-group" role="group" aria-label="Language">' +
        '<button type="button" class="ts-lang-btn" data-lang="en" data-on-click="tsExSetLang(\'en\')">EN</button>' +
        '<button type="button" class="ts-lang-btn" data-lang="te" data-on-click="tsExSetLang(\'te\')">తెలుగు</button>' +
        '<button type="button" class="ts-lang-btn" data-lang="hi" data-on-click="tsExSetLang(\'hi\')">हिन्दी</button>' +
      '</span>';
    hero.appendChild(bar);
  }

  function updateFooterLabels() {
    const f = document.getElementById('tsFooter');
    if (!f) return;
    f.innerHTML =
      '<div class="ts-footer-links">' +
        '<button type="button" class="ts-link-btn" data-on-click="tsExOpenQuiz(true)">⚡ ' + esc(tr('quizBtn')) + '</button>' +
        '<button type="button" class="ts-link-btn" data-on-click="tsExOpenSync()">☁ ' + esc(tr('syncBtn')) + '</button>' +
        '<button type="button" class="ts-link-btn" data-on-click="tsExOpenShortcuts()">⌨ ' + esc(tr('shortcutsLink')) + '</button>' +
        '<button type="button" class="ts-link-btn" data-on-click="tsExOpenPrivacy()">🛡 ' + esc(tr('privacyLink')) + '</button>' +
        '<button type="button" class="ts-link-btn" data-on-click="tsExOpenAbout()">ℹ ' + esc(tr('aboutLink')) + '</button>' +
      '</div>' +
      '<div class="ts-footer-note">' + esc(tr('footerNote')) + '</div>';
  }

  function mountFooter() {
    const home = document.getElementById('tsHomeWidget');
    if (!home || document.getElementById('tsFooter')) return;
    const f = document.createElement('footer');
    f.id = 'tsFooter';
    f.className = 'ts-footer';
    home.appendChild(f);
    updateFooterLabels();
  }

  /* ---------------- 9. Keyboard Shortcuts & Hook Chaining ---------------- */
  document.addEventListener('keydown', function (ev) {
    const tag = (ev.target && ev.target.tagName) || '';
    const typing = /INPUT|TEXTAREA|SELECT/.test(tag);
    if (ev.key === 'Escape') {
      W.tsExCloseModal();
    } else if (!typing && ev.key === '/') {
      const inp = document.getElementById('tsHomeInput');
      if (inp) { ev.preventDefault(); inp.focus(); }
    } else if (ev.altKey && (ev.key === 't' || ev.key === 'T')) {
      const tb = document.getElementById('btnTheme');
      if (tb) { ev.preventDefault(); tb.click(); }
    }
  });

  if (typeof W.__tsProAfterRender === 'function' && !W.__tsProAfterRender._tsEx) {
    const _prev = W.__tsProAfterRender;
    W.__tsProAfterRender = function (q, targetId) {
      const r = _prev.apply(this, arguments);
      injectReadButton();
      return r;
    };
    W.__tsProAfterRender._tsEx = true;
  }

  if (typeof W.topicStudioClear === 'function' && !W.topicStudioClear._tsEx) {
    const _prevClear = W.topicStudioClear;
    W.topicStudioClear = function () {
      stopSpeaking();
      return _prevClear.apply(this, arguments);
    };
    W.topicStudioClear._tsEx = true;
  }

  // Expose pure helpers for unit tests
  W.__tsExBuildDeck = buildDeck;
  W.__tsExSnapshot = buildSnapshot;
  W.__tsExApplySnapshot = applySnapshot;
  W.__tsExTranslate = tr;
  W.__tsExErrors = function () { return readExtras().errors || []; };

  injectVoiceButton();
  mountExtrasBar();
  injectReadButton();
  mountFooter();
  applyLanguage();
})();
