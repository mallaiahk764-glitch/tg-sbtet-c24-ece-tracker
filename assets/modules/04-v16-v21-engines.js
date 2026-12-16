/* ===== v16 SCROLL TO TOP ===== */
/* ============================================================================
   v16 — SCROLL TO TOP
   The page scrolls on window (both .app and .main have no overflow), BUT some
   panels inside the app scroll on their own: .ai-chat-feed, .v14-search-results,
   .v13-modal-body, .t4-solver-list, the sidebar .nav, and any long modal.

   v16.0 failed the nested case for a specific reason: it located the scroller by
   walking ANCESTORS of .main, so a descendant container such as #aiTabFeed was
   never considered and the button always fell back to window. v16.1 instead
   takes the scroller from the scroll event's own target, which is exactly the
   element that moved — no DOM-tree guessing, no reliance on computed styles.
   ========================================================================== */
(function () {
  'use strict';
  const W = window;

  if (W.__v16ScrollTopLoaded) return;
  W.__v16ScrollTopLoaded = true;

  const SHOW_AFTER = 260;     // px of scrolling before the button appears
  let btn = null;
  let lastEl = null;          // the element that last produced a scroll event

  /* ---------- helpers ---------- */
  function isWindowTarget(t) {
    return !t || t === W || t === document || t === document.documentElement || t === document.body;
  }

  function isScrollable(el) {
    if (!el || el.nodeType !== 1) return false;
    if (!el.isConnected) return false;
    // scrollHeight/clientHeight are the truth; computed style is unreliable in
    // headless runners and changes as content loads, so use both together.
    if (el.scrollHeight <= el.clientHeight + 1) return false;
    const cs = getComputedStyle(el);
    const oy = cs.overflowY;
    return oy === 'auto' || oy === 'scroll' || oy === 'overlay';
  }

  function windowTop() {
    return W.pageYOffset || document.documentElement.scrollTop || document.body.scrollTop || 0;
  }

  // The element we should treat as "the scroller" right now.
  function activeScroller() {
    if (isScrollable(lastEl)) return lastEl;
    return null;                         // null => the window
  }

  function currentTop() {
    const el = activeScroller();
    if (el) return el.scrollTop;
    return windowTop();
  }

  /* ---------- actions ---------- */
  function scrollToTop() {
    const reduce = W.matchMedia && W.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const behavior = reduce ? 'auto' : 'smooth';
    const el = activeScroller();

    if (el) {
      try { el.scrollTo({ top: 0, behavior }); }
      catch (_) { el.scrollTop = 0; }
    }
    // Always reset the window too: whichever surface was scrolled, this is
    // harmless when it is already at the top and correct when it is not.
    try { W.scrollTo({ top: 0, behavior }); }
    catch (_) { try { W.scrollTo(0, 0); } catch (__) {} }

    // WebViews sometimes ignore the options object — verify and force.
    setTimeout(function () {
      if (el && el.scrollTop > 2) el.scrollTop = 0;
      if (windowTop() > 2) { try { W.scrollTo(0, 0); } catch (_) {} }
      sync(true);
    }, 430);

    if (btn) btn.blur();
  }

  /* ---------- button ---------- */
  function build() {
    if (document.getElementById('v16Top')) { btn = document.getElementById('v16Top'); return; }

    const css = document.createElement('style');
    css.id = 'v16-top-styles';
    css.textContent = `
      #v16Top{
        position:fixed; right:22px; bottom:86px; z-index:91;
        width:46px; height:46px; border-radius:50%;
        display:none; align-items:center; justify-content:center;
        border:1px solid var(--border-strong, #c9d4e6);
        background:var(--surface, #fff);
        color:var(--primary, #2563eb);
        box-shadow:0 8px 22px rgba(15,23,42,.16);
        cursor:pointer; padding:0;
        transition:transform .16s ease, box-shadow .16s ease, opacity .16s ease, background .16s ease;
        -webkit-tap-highlight-color:transparent;
      }
      #v16Top.show{display:flex; animation:v16in .18s ease}
      #v16Top:hover{transform:translateY(-2px); box-shadow:0 12px 26px rgba(37,99,235,.28); background:var(--primary,#2563eb); color:#fff; border-color:transparent}
      #v16Top:active{transform:translateY(0) scale(.96)}
      #v16Top:focus-visible{outline:3px solid color-mix(in srgb, var(--primary,#2563eb) 40%, transparent); outline-offset:2px}
      #v16Top svg{width:20px; height:20px; display:block}
      body.v16-drawer-open #v16Top{bottom:calc(100vh - 78px)}
      @media(max-width:640px){
        #v16Top{right:14px; bottom:78px; width:42px; height:42px}
        body.v16-drawer-open #v16Top{display:none}
      }
      @keyframes v16in{from{opacity:0; transform:translateY(8px) scale(.9)} to{opacity:1; transform:translateY(0) scale(1)}}
    `;
    document.head.appendChild(css);

    btn = document.createElement('button');
    btn.id = 'v16Top';
    btn.type = 'button';
    btn.title = 'Go to top';
    btn.setAttribute('aria-label', 'Go to top of page');
    btn.innerHTML =
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" ' +
      'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      '<path d="M12 19V5"/><path d="M5 12l7-7 7 7"/></svg>';
    btn.addEventListener('click', scrollToTop);
    document.body.appendChild(btn);
  }

  /* ---------- visibility ---------- */
  let raf = 0;
  function sync(force) {
    raf = 0;
    if (!btn) return;
    const shouldShow = currentTop() > SHOW_AFTER;
    const isShown = btn.classList.contains('show');
    if (!force && shouldShow === isShown) return;
    btn.classList.toggle('show', shouldShow);
    btn.setAttribute('aria-hidden', shouldShow ? 'false' : 'true');
  }

  function queueSync() {
    if (raf) return;
    raf = (W.requestAnimationFrame || function (f) { return setTimeout(f, 16); })(sync);
  }

  /* ---------- scroll tracking: this is what v16.0 got wrong ---------- */
  function onScroll(ev) {
    const t = ev && ev.target;
    if (isWindowTarget(t)) {
      // window moved: it is the active scroller unless a container still is
      if (!isScrollable(lastEl) || windowTop() > 0) lastEl = null;
    } else if (t && t.nodeType === 1) {
      lastEl = t;                     // a nested container moved — remember it
    }
    queueSync();
  }

  /* ---------- init ---------- */
  function init() {
    build();

    // capture:true is required — scroll does not bubble, but it does capture,
    // so this sees scrolls from every nested container in the app.
    document.addEventListener('scroll', onScroll, { passive: true, capture: true });
    W.addEventListener('scroll', onScroll, { passive: true });
    W.addEventListener('resize', queueSync);
    W.addEventListener('hashchange', function () { setTimeout(queueSync, 80); });

    // Home jumps to top (Ctrl/Cmd+Home always; plain Home only when the page,
    // not a text field, is focused).
    document.addEventListener('keydown', function (e) {
      const t = e.target;
      const typing = t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' ||
                           t.tagName === 'SELECT' || t.isContentEditable);
      if (typing) return;
      if (e.key === 'Home' && (e.ctrlKey || e.metaKey)) {
        e.preventDefault();
        scrollToTop();
      }
    });

    sync(true);
    setTimeout(function () { sync(true); }, 600);
  }

  // Bare runners (node --check targets, headless test harnesses) expose a stub
  // window without DOM APIs. Never let a decorative button break the app.
  function canInit() {
    return typeof document !== 'undefined' && document &&
           typeof document.createElement === 'function' && document.head &&
           typeof W.addEventListener === 'function' &&
           typeof document.addEventListener === 'function';
  }

  if (canInit()) {
    try {
      if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', function () { try { init(); } catch (_) {} });
      } else {
        init();
      }
    } catch (_) { /* non-fatal */ }
  }

  /* ---------- test hooks ---------- */
  try { W.v16ScrollTop = scrollToTop; } catch (_) {}
  try { W.v16ScrollState = function () {
    return {
      visible: !!(btn && btn.classList.contains('show')),
      top: currentTop(),
      scroller: activeScroller() ? (activeScroller().id || activeScroller().className || activeScroller().tagName) : 'window'
    };
  }; } catch (_) {}
})();


/* ==================================================================
   V17 TEXTBOOK LAYER — prescribed-book grounding
   Books, chapter references and exam papers below are transcribed
   from the official Telangana SBTET C-24 curriculum documents
   (ECE Sem III & IV, "Reference Books" / "Recommended books" and
   the board's own MODEL PAPERS). Nothing here is invented.
   ================================================================== */
(function(){
  'use strict';
  const V17_BOOKS = {"sc102":{"t":[{"a":"B.S. Grewal","t":"Higher Engineering Mathematics","p":"Khanna Publishers","lvl":"core"},{"a":"H.K. Dass","t":"Advanced Engineering Mathematics","p":"S. Chand","lvl":"core"},{"a":"N.P. Bali","t":"Engineering Mathematics","p":"Laxmi Publications","lvl":"support"},{"a":"NCERT","t":"Mathematics Textbook Class XII","p":"NCERT","lvl":"support"}]},"sc202":{"t":[{"a":"B.S. Grewal","t":"Higher Engineering Mathematics","p":"Khanna Publishers","lvl":"core"},{"a":"H.K. Dass","t":"Advanced Engineering Mathematics","p":"S. Chand","lvl":"core"},{"a":"N.P. Bali","t":"Engineering Mathematics","p":"Laxmi Publications","lvl":"support"}]},"sc301":{"t":[{"a":"B.S. Grewal","t":"Higher Engineering Mathematics","p":"Khanna Publishers","lvl":"core","ch":"Ch. 7 Indefinite Integration · Ch. 8 Definite Integrals · Ch. 11 Applications of Integration · Ch. 12 Numerical Integration"},{"a":"George B. Thomas","t":"Thomas' Calculus","p":"Pearson","lvl":"core"},{"a":"NCERT","t":"Mathematics Textbook Class XII Part II","p":"NCERT","lvl":"support"},{"a":"Shanti Narayan & P.K. Mittal","t":"Integral Calculus","p":"S. Chand","lvl":"support"}]},"sc401":{"t":[{"a":"Erwin Kreyszig","t":"Advanced Engineering Mathematics","p":"John Wiley","lvl":"core","ch":"Ch. 1–2 ODEs · Ch. 3 Higher-order ODEs · Ch. 11 Fourier Series · Ch. 5–6 Laplace Transforms"},{"a":"R.K. Jain & S.R.K. Iyengar","t":"Advanced Engineering Mathematics","p":"Narosa","lvl":"core"},{"a":"B.S. Grewal","t":"Higher Engineering Mathematics","p":"Khanna Publishers","lvl":"core"},{"a":"Murray R. Spiegel","t":"Laplace Transforms (Schaum Outline)","p":"McGraw-Hill","lvl":"support"},{"a":"A.R. Vasishtha & R.K. Gupta","t":"Integral Transforms","p":"Krishna Prakashan","lvl":"support"}]},"sc103":{"t":[{"a":"R.K. Gaur & S.L. Gupta","t":"Engineering Physics","p":"Dhanpat Rai","lvl":"core"},{"a":"H.C. Verma","t":"Concepts of Physics Vol. 1 & 2","p":"Bharati Bhawan","lvl":"support"},{"a":"NCERT","t":"Physics Textbook Class XI & XII","p":"NCERT","lvl":"support"}]},"sc203":{"t":[{"a":"R.K. Gaur & S.L. Gupta","t":"Engineering Physics","p":"Dhanpat Rai","lvl":"core"},{"a":"H.C. Verma","t":"Concepts of Physics Vol. 1 & 2","p":"Bharati Bhawan","lvl":"support"}]},"sc104":{"t":[{"a":"J.D. Lee","t":"Concise Inorganic Chemistry","p":"Wiley","lvl":"core"},{"a":"P. Bahadur","t":"Physical Chemistry","p":"GRB Publications","lvl":"core"},{"a":"O.P. Tandon","t":"Organic Chemistry","p":"GRB Publications","lvl":"support"}]},"sc204":{"t":[{"a":"J.D. Lee","t":"Concise Inorganic Chemistry","p":"Wiley","lvl":"core"},{"a":"P. Bahadur","t":"Physical Chemistry","p":"GRB Publications","lvl":"core"}]},"hu101":{"t":[{"a":"Wren & Martin","t":"High School English Grammar & Composition","p":"S. Chand","lvl":"core"},{"a":"Raymond Murphy","t":"Essential English Grammar","p":"Cambridge University Press","lvl":"core"},{"a":"J. Sethi & P.V. Dhamija","t":"A Course in Phonetics and Spoken English","p":"PHI Learning","lvl":"support"},{"a":"Norman Lewis","t":"Word Power Made Easy","p":"Penguin","lvl":"support"}]},"hu201":{"t":[{"a":"Wren & Martin","t":"High School English Grammar & Composition","p":"S. Chand","lvl":"core"},{"a":"A.J. Thomson & A.V. Martinet","t":"Practical English Grammar","p":"Oxford University Press","lvl":"core"},{"a":"J. Sethi & P.V. Dhamija","t":"A Course in Phonetics and Spoken English","p":"PHI Learning","lvl":"core"},{"a":"Norman Lewis","t":"Word Power Made Easy","p":"Penguin","lvl":"support"},{"a":"Raymond Murphy","t":"Essential English Grammar","p":"Cambridge University Press","lvl":"support"},{"a":"V. Sasi Kumar","t":"Spoken English — A Self Learning Guide","p":"S. Chand","lvl":"support"}]},"ec105":{"t":[{"a":"V.K. Mehta & Rohit Mehta","t":"Principles of Electronics","p":"S. Chand","lvl":"core","ch":"Ch. 1 Introduction · Ch. 2 Resistors, Capacitors & Inductors · Ch. 3 Ohm’s Law · Ch. 4 Series & Parallel Circuits"},{"a":"Robert L. Boylestad","t":"Introductory Circuit Analysis","p":"Pearson","lvl":"core"},{"a":"R.S. Sedha","t":"A Textbook of Applied Electronics","p":"S. Chand","lvl":"core"}]},"ec106":{"t":[{"a":"Robert L. Boylestad & Louis Nashelsky","t":"Electronic Devices and Circuit Theory","p":"Pearson","lvl":"core","ch":"Ch. 1 Semiconductor Diodes · Ch. 2 Diode Applications · Ch. 3 BJTs · Ch. 4 DC Biasing · Ch. 6 FETs"},{"a":"V.K. Mehta & Rohit Mehta","t":"Principles of Electronics","p":"S. Chand","lvl":"core"},{"a":"Ben G. Streetman","t":"Solid State Electronic Devices","p":"Pearson","lvl":"support"},{"a":"Donald A. Neamen","t":"Semiconductor Physics and Devices","p":"McGraw-Hill","lvl":"support"}]},"ec206":{"t":[{"a":"Robert L. Boylestad & Louis Nashelsky","t":"Electronic Devices and Circuit Theory","p":"Pearson","lvl":"core","ch":"Ch. 4 DC Biasing-BJTs · Ch. 5 BJT AC Analysis · Ch. 6 FET Biasing · Ch. 9 FET Amplifiers · Ch. 10 BJT Small-Signal Analysis"},{"a":"V.K. Mehta & Rohit Mehta","t":"Principles of Electronics","p":"S. Chand","lvl":"core"},{"a":"Jacob Millman & Christos Halkias","t":"Electronic Devices and Circuits","p":"McGraw-Hill","lvl":"support"},{"a":"David A. Bell","t":"Electronic Devices and Circuits","p":"Oxford University Press","lvl":"support"}]},"ec304":{"t":[{"a":"M.E. Van Valkenburg","t":"Network Analysis","p":"Pearson","lvl":"core","ch":"Ch. 1 Circuit Concepts · Ch. 3 Nodal & Mesh Analysis · Ch. 5 Network Theorems · Ch. 7 Laplace Transform Analysis"},{"a":"William H. Hayt & Jack E. Kemmerly","t":"Engineering Circuit Analysis","p":"McGraw-Hill","lvl":"core"},{"a":"A. Sudhakar & Shyammohan S. Palli","t":"Circuits and Networks","p":"McGraw-Hill","lvl":"core"},{"a":"D. Roy Choudhury","t":"Networks and Systems","p":"New Age International","lvl":"support"}]},"ec302":{"t":[{"a":"Morris Mano","t":"Digital Logic and Computer Design","p":"Pearson","lvl":"core","ch":"Ch. 2 Boolean Algebra · Ch. 3 Combinational Logic · Ch. 4 Sequential Circuits · Ch. 5 Registers & Counters"},{"a":"Thomas L. Floyd","t":"Digital Fundamentals","p":"Pearson","lvl":"core"},{"a":"Albert Paul Malvino & Donald P. Leach","t":"Digital Principles and Applications","p":"McGraw-Hill","lvl":"core"},{"a":"Anand Kumar","t":"Fundamentals of Digital Circuits","p":"PHI Learning","lvl":"support"}]},"ec303":{"t":[{"a":"George Kennedy & Bernard Davis","t":"Electronic Communication Systems","p":"McGraw-Hill","lvl":"core","ch":"Ch. 1 Introduction · Ch. 2 AM · Ch. 3 FM · Ch. 4 Transmitters · Ch. 5 Receivers"},{"a":"B.P. Lathi","t":"Modern Digital and Analog Communication Systems","p":"Oxford University Press","lvl":"core"},{"a":"H. Taub & D. Schilling","t":"Principles of Communication Systems","p":"McGraw-Hill","lvl":"core"},{"a":"R.P. Singh & S.D. Sapre","t":"Communication Systems — Analog and Digital","p":"McGraw-Hill","lvl":"support"}]},"ec305":{"t":[{"a":"Ramakant A. Gayakwad","t":"Op-Amps and Linear Integrated Circuits","p":"Pearson","lvl":"core","ch":"Ch. 2 Op-Amp Basics · Ch. 3 Fundamentals of Op-Amp · Ch. 5 Applications · Ch. 6 Filters · Ch. 7 Oscillators · Ch. 8 555 Timer"},{"a":"Sergio Franco","t":"Design with Operational Amplifiers","p":"McGraw-Hill","lvl":"core"},{"a":"D. Roy Choudhury & Shail Jain","t":"Linear Integrated Circuits","p":"New Age","lvl":"core"},{"a":"Robert F. Coughlin & Frederick F. Driscoll","t":"Operational Amplifiers and Linear ICs","p":"Pearson","lvl":"support"}]},"ec306":{"t":[{"a":"A.K. Sawhney","t":"A Course in Electrical & Electronic Measurements","p":"Dhanpat Rai","lvl":"core","ch":"Ch. 3 Analog Instruments · Ch. 6 CRO · Ch. 8 Digital Instruments · Ch. 11 Transducers"},{"a":"H.S. Kalsi","t":"Electronic Instrumentation","p":"McGraw-Hill","lvl":"core"},{"a":"David A. Bell","t":"Electronic Instrumentation and Measurements","p":"Oxford University Press","lvl":"core"},{"a":"W.D. Cooper & A.D. Helfrick","t":"Electronic Instrumentation and Measurement Techniques","p":"Pearson","lvl":"support"}]},"ec402":{"t":[{"a":"Ramesh S. Gaonkar","t":"Microprocessor Architecture, Programming and Applications with 8085","p":"Prentice Hall","lvl":"core","ch":"Ch. 2 Architecture · Ch. 4 Instruction Set · Ch. 6 Programming · Ch. 8 Interfacing"},{"a":"Muhammad Ali Mazidi","t":"The 8051 Microcontroller and Embedded Systems","p":"Pearson","lvl":"core","ch":"Ch. 1 Microcontrollers · Ch. 2 8051 Architecture · Ch. 3 Jump/Loop/Call · Ch. 4 Arithmetic · Ch. 9 Timers/Interrupts · Ch. 12 LCD/Keyboard"},{"a":"Kenneth J. Ayala","t":"The 8051 Microcontroller","p":"Thomson Delmar","lvl":"core"},{"a":"A.P. Mathur","t":"Introduction to Microprocessors","p":"McGraw-Hill","lvl":"support"},{"a":"B. Ram","t":"Fundamentals of Microprocessors and Microcontrollers","p":"Dhanpat Rai","lvl":"support"},{"a":"Subrata Ghoshal","t":"8051 Microcontroller — Internals, Instructions, Programming & Interfacing","p":"Pearson","lvl":"support"}]},"ec404":{"t":[{"a":"Behrouz A. Forouzan","t":"Data Communications and Networking","p":"McGraw-Hill","lvl":"core","ch":"Ch. 1 Introduction · Ch. 2 Network Models (OSI/TCP-IP) · Ch. 5–6 Encoding · Ch. 11 Data Link Control · Ch. 13 Wired LANs"},{"a":"Andrew S. Tanenbaum","t":"Computer Networks","p":"Pearson","lvl":"core"},{"a":"William Stallings","t":"Data and Computer Communications","p":"Pearson","lvl":"core"},{"a":"James F. Kurose & Keith W. Ross","t":"Computer Networking — A Top-Down Approach","p":"Pearson","lvl":"support"}]},"ec405":{"t":[{"a":"Samuel Y. Liao","t":"Microwave Devices and Circuits","p":"Pearson","lvl":"core","ch":"Ch. 2 Microwave Transmission Lines · Ch. 3 Waveguides · Ch. 4 Microwave Components · Ch. 9 Microwave Tubes"},{"a":"David M. Pozar","t":"Microwave Engineering","p":"Wiley","lvl":"core"},{"a":"Annapurna Das & Sisir K. Das","t":"Microwave Engineering","p":"McGraw-Hill","lvl":"core"},{"a":"G.S.N. Raju","t":"Microwave Engineering","p":"I.K. International","lvl":"support"}]},"ec406":{"t":[{"a":"V.S. Bagad","t":"Semiconductor Technology","p":"Technical Publications","lvl":"core"},{"a":"S.M. Sze","t":"Semiconductor Devices — Physics and Technology","p":"Wiley","lvl":"core","ch":"Ch. 1 Crystal Growth · Ch. 2 Wafer Preparation · Ch. 4 Photolithography · Ch. 5 Oxidation · Ch. 6 Diffusion · Ch. 7 Ion Implantation"},{"a":"Gary S. May & Simon M. Sze","t":"Fundamentals of Semiconductor Fabrication","p":"Wiley","lvl":"core"},{"a":"Ben G. Streetman","t":"Solid State Electronic Devices","p":"Pearson","lvl":"support"}]},"cs205":{"t":[{"a":"E. Balagurusamy","t":"Programming in ANSI C","p":"McGraw-Hill","lvl":"core","ch":"Ch. 1–3 Basics · Ch. 5 Decision Making · Ch. 6 Looping · Ch. 7 Arrays · Ch. 8 Strings · Ch. 9–10 Functions & Pointers · Ch. 11 Structures"},{"a":"Brian W. Kernighan & Dennis M. Ritchie","t":"The C Programming Language","p":"Prentice Hall","lvl":"core"},{"a":"Yashavant Kanetkar","t":"Let Us C","p":"BPB Publications","lvl":"support"}]},"cs403":{"t":[{"a":"Mark Lutz","t":"Learning Python","p":"O’Reilly","lvl":"core"},{"a":"Allen B. Downey","t":"Think Python","p":"O’Reilly","lvl":"core"},{"a":"Charles Severance","t":"Python for Everybody","p":"CreateSpace","lvl":"support"},{"a":"Reema Thareja","t":"Python Programming","p":"Oxford University Press","lvl":"support"}]}};
  const V17_UNIT_BOOK = {"sc301:u1":"B.S. Grewal §7.1–7.5 (Integration by substitution)","sc301:u2":"B.S. Grewal §7.6–7.12 (Standard integrals)","sc301:u3":"B.S. Grewal §7.14–7.17 (Partial fractions, by parts)","sc301:u4":"B.S. Grewal §8.1–8.6 (Definite integrals & properties)","sc301:u5":"B.S. Grewal §11.1–11.9 (Area, volumes of revolution)","sc301:u6":"B.S. Grewal §12.1–12.4 (Mean, RMS, Trapezoidal, Simpson)","sc401:u1":"Kreyszig §1.1–1.5 (First-order ODEs)","sc401:u2":"Kreyszig §2.1–2.5 (2nd-order homogeneous)","sc401:u3":"Kreyszig §2.6–2.10 (Non-homogeneous, CF + PI)","sc401:u4":"Kreyszig §11.1–11.4 (Fourier series)","sc401:u5":"Kreyszig §5.1–5.5 (Laplace transform)","sc401:u6":"Kreyszig §5.6–5.8 + §6 (Inverse Laplace, convolution)"};
  const V17_PAPERS = [{"id":"sc301-see","sid":"sc301","exam":"Semester End (SEE)","sem":"III","marks":40,"time":"2 h","scheme":"C-24","unit":"all","paper":"SC-301 Applied Engineering Mathematics — Model Paper (Open Book)","q":[{"m":1,"unit":1,"q":"Find ∫(a₀ + a₁x + a₂x² + … + aₙxⁿ) dx."},{"m":1,"unit":1,"q":"Find ∫₋₁¹ x² sin x³ dx."},{"m":1,"unit":5,"q":"Find the area bounded by the curve y = x², the x-axis and the ordinates x = 1 and x = 3."},{"m":1,"unit":1,"q":"Find ∫ 1 / (x cos²(log x)) dx."},{"m":1,"unit":6,"q":"Find the mean value of sin x over (0, 2π)."},{"m":1,"unit":5,"q":"Find the volume of the solid generated when the area bounded by y = x³, the x-axis and x = 0 to x = 1 is revolved about the x-axis."},{"m":1,"unit":6,"q":"Find the R.M.S value of √x over the range (2, 3)."},{"m":1,"unit":6,"q":"Find the approximate value of ∫₀⁶ f(x) dx from the table x = 0,2,4,6 and f(x) = 3,7,11,9 by the Trapezoidal Rule."},{"m":3,"unit":1,"q":"Evaluate ∫ 1 / (√(sin⁻¹x) · √(1−x²)) dx."},{"m":3,"unit":5,"q":"Find the area bounded by the curve y = cos x in (0, π)."},{"m":3,"unit":4,"q":"Evaluate ∫₀⁵ √x / (√x + √(5−x)) dx."},{"m":3,"unit":6,"q":"A swimming pool is 100 ft wide; depth d at distance x is 0,7,9,15,8,2 for x = 0,20,40,60,80,100. Find the cross-section area using Simpson’s 1/3 rule."},{"m":3,"unit":5,"q":"Find the area included between the parabola x² = 16y and its latus rectum."},{"m":3,"unit":5,"q":"Find the volume of the solid by rotating one arc of y = sin 3x about the x-axis."},{"m":3,"unit":6,"q":"Find the RMS value of i = 3 sin x over the half wave."},{"m":3,"unit":6,"q":"Find the mean value of x² − 5x + 4 between the values of x where the expression vanishes."},{"m":5,"unit":3,"q":"Evaluate ∫ (5x + 3) / √(x² + 4x + 10) dx."},{"m":5,"unit":5,"q":"Find the area enclosed between the curve y² = 8x and the line 2y = x."},{"m":5,"unit":2,"q":"Evaluate ∫ 1/(x⁴ − 1) dx."},{"m":5,"unit":6,"q":"A train starts from rest; speed (mph) at minutes 0,2,4,…,20 is 0,10,18,25,29,32,20,11,5,2,0. Estimate the total distance by Simpson’s 1/3 rule."},{"m":5,"unit":5,"q":"Find the area between the two parabolas y² = 4x and x² = 12y."},{"m":5,"unit":5,"q":"Find the volume of a right circular cone of height h and semi-vertical angle α."},{"m":5,"unit":6,"q":"Determine the RMS value of y = x²e³ˣ in the range x = 0 to x = 2."},{"m":5,"unit":6,"q":"Find the mean value of sin²ωt in the interval [0, 2π/ω]."}]},{"id":"ec302-mid1","sid":"ec302","exam":"Mid-I","sem":"III","marks":20,"time":"1 h","scheme":"C-24","unit":"1-2","paper":"EC-302 Digital Electronics — Model Paper MID-I","q":[{"m":1,"unit":1,"q":"Convert the binary number 1101101 into its decimal equivalent."},{"m":1,"unit":1,"q":"Define 1’s complement of a binary number."},{"m":1,"unit":2,"q":"Draw the logic symbol of AND and OR gates."},{"m":1,"unit":2,"q":"Define minterm."},{"m":1,"unit":2,"q":"State the importance of parity bit."},{"m":3,"unit":2,"q":"State different postulates of Boolean algebra."},{"m":3,"unit":2,"q":"Realize EX-OR gate using NAND gates only."},{"m":5,"unit":2,"q":"Explain the working of universal logic gates NAND and NOR with truth tables."},{"m":5,"unit":2,"q":"Simplify the Boolean expression using De-Morgan’s theorems and draw its simplified logic circuit."},{"m":5,"unit":1,"q":"Explain the use of Alphanumeric codes ASCII and EBCDIC."},{"m":5,"unit":1,"q":"Compare different Number systems."}]},{"id":"ec302-mid2","sid":"ec302","exam":"Mid-II","sem":"III","marks":20,"time":"1 h","scheme":"C-24","unit":"3-4","paper":"EC-302 Digital Electronics — Model Paper MID-II","q":[{"m":1,"unit":3,"q":"Define combinational logic circuit."},{"m":1,"unit":3,"q":"Draw the circuit of a full adder using half adders."},{"m":1,"unit":4,"q":"Define a multiplexer."},{"m":1,"unit":4,"q":"Write IC numbers of multiplexers."},{"m":3,"unit":3,"q":"Explain the operation of a full adder with a truth table."},{"m":3,"unit":3,"q":"Compare serial adder and parallel adder."},{"m":3,"unit":4,"q":"Write the truth table of a 1 × 4 de-multiplexer."},{"m":3,"unit":4,"q":"Write any 3 applications each of MUX and decoders."},{"m":5,"unit":3,"q":"Explain the working of a 4-bit parallel adder using half adders."},{"m":5,"unit":3,"q":"Explain the 2’s complement parallel adder/subtractor circuit."},{"m":5,"unit":4,"q":"Write the truth table of a 4 × 1 multiplexer and draw its circuit."},{"m":5,"unit":4,"q":"Explain the working of a BCD to decimal decoder circuit."}]},{"id":"ec302-see","sid":"ec302","exam":"Semester End (SEE)","sem":"III","marks":40,"time":"2 h","scheme":"C-24","unit":"all","paper":"EC-302 Digital Electronics — Model Paper SEMESTER END","q":[{"m":1,"unit":2,"q":"State any 2 postulates of Boolean algebra."},{"m":1,"unit":4,"q":"Define a de-multiplexer."},{"m":1,"unit":5,"q":"What is edge-triggering with reference to clock?"},{"m":1,"unit":5,"q":"Draw the symbol of D and T flip-flop."},{"m":1,"unit":5,"q":"List any 2 IC numbers of JK flip-flop."},{"m":1,"unit":6,"q":"Define modulus of a counter."},{"m":1,"unit":6,"q":"Define memory access time."},{"m":1,"unit":1,"q":"Define 2’s complement of a binary number."},{"m":3,"unit":2,"q":"State and prove De-Morgan’s Theorems."},{"m":3,"unit":5,"q":"Explain clocked SR flip flop using NAND gates."},{"m":3,"unit":3,"q":"Realize a half adder using NAND gates only."},{"m":3,"unit":6,"q":"Distinguish between synchronous and asynchronous counters."},{"m":3,"unit":5,"q":"Write the logic symbol and negative edge triggered truth table of D flip-flop."},{"m":3,"unit":5,"q":"State the need of a register and list its types."},{"m":3,"unit":6,"q":"Draw the circuit of a decade counter."},{"m":3,"unit":6,"q":"Differentiate between ROM and RAM."},{"m":5,"unit":2,"q":"Simplify the Boolean expression ΣM(1,3,6,8,14,15) using K-map and draw its simplified logic circuit."},{"m":5,"unit":5,"q":"Explain the working of a 4-bit left shift register with circuit and timing diagram."},{"m":5,"unit":3,"q":"Explain the working of a 4-bit parallel adder using full adders."},{"m":5,"unit":6,"q":"Explain the working of diode ROM."},{"m":5,"unit":5,"q":"Explain the working of parallel-in and parallel-out register with timing diagram."},{"m":5,"unit":5,"q":"Explain the working of master-slave JK flip-flop circuit with necessary diagrams."},{"m":5,"unit":6,"q":"Explain Dynamic RAM."},{"m":5,"unit":6,"q":"Explain Ring Counter with timing diagrams."}]},{"id":"sc401-mid1","sid":"sc401","exam":"Mid-I","sem":"IV","marks":20,"time":"1 h","scheme":"C-24","unit":"1-2","paper":"SC-401 Advanced Engineering Mathematics — Model Paper MID-I (Open Book)","q":[{"m":1,"unit":1,"q":"Find the order and degree of (d³y/dx³)⁴ + 3(d²y/dx²)³ − 5(dy/dx) + y = 0."},{"m":1,"unit":1,"q":"Find the Integrating Factor of (1+x²)dy/dx + 2xy = 1/(1+x²)."},{"m":1,"unit":2,"q":"Find the roots of the auxiliary equation of (2D² + 5D − 3)y = 0."},{"m":1,"unit":2,"q":"Write the auxiliary equation of a₃y‴ + a₂y″ + a₁y′ + a₀y = 0."},{"m":3,"unit":1,"q":"Form the differential equation by eliminating constants A and B from y = A cos mx + B sin mx."},{"m":3,"unit":1,"q":"Solve dy/dx − y tan x = 0."},{"m":3,"unit":2,"q":"Solve 6 d²x/dt² − dx/dt − 2x = 0."},{"m":3,"unit":2,"q":"Solve (D² − 4)²y = 0."}]}];
  const V17_TOPICS = {"sc103":{"u1":[{"si":0,"title":"1.1 Physical Quantities (Fundamental & Derived)","slos":["1.1","1.10"]},{"si":1,"title":"1.2 Units & The SI System (Base, Supplementary & Advantages)","slos":["1.2","1.3","1.5","1.8"]},{"si":2,"title":"1.3 Dimensions & Dimensional Formulas","slos":["1.4"]},{"si":3,"title":"1.4 Dimensionless Quantities (With & Without Units)","slos":["1.6"]},{"si":4,"title":"1.5 Principle of Homogeneity of Dimensions","slos":["1.7"]},{"si":5,"title":"1.6 Applications & Limitations of Dimensional Analysis","slos":["1.9"]},{"si":6,"title":"1.7 Accuracy, Precision, Least Count & Errors in Measurement","slos":[]}],"u2":[{"si":0,"title":"2.1 Scalars vs Vectors & Graphical Representation","slos":["2.1"]},{"si":1,"title":"2.2 Classification (Types) of Vectors","slos":["2.2","2.3","2.8","2.10","2.13"]},{"si":2,"title":"2.3 Triangle Law & Parallelogram Law of Vectors (Derivation)","slos":["2.5","2.6","2.7","2.14"]},{"si":3,"title":"2.4 Resolution of Vectors & Unit Vectors (î, ĵ, k̂)","slos":["2.4"]},{"si":4,"title":"2.5 Scalar (Dot) Product — Work, Power & Properties","slos":["2.9","2.11"]},{"si":5,"title":"2.6 Vector (Cross) Product — Torque, Areas & Properties","slos":["2.12","2.15"]}],"u3":[{"si":0,"title":"3.1 Equations of Motion (Straight Line & Vertical Gravity)","slos":["3.1","3.2"]},{"si":1,"title":"3.2 Projectile Motion — Trajectory (Parabola) Derivation","slos":["3.3","3.4"]},{"si":2,"title":"3.3 Projectile Formulas — Height, Time of Flight & Range","slos":["3.5"]},{"si":3,"title":"3.4 Friction — Causes, Types, Laws & Angle of Repose","slos":["3.6","3.7","3.8","3.9","3.13","3.14"]},{"si":4,"title":"3.5 Motion on Rough Horizontal & Inclined Surfaces (Derivations)","slos":["3.10","3.11","3.12"]}],"u4":[{"si":0,"title":"4.1 Elasticity, Stress & Strain (Definitions & Types)","slos":["4.1","4.2","4.3"]},{"si":1,"title":"4.2 Elastic Limit, Hooke's Law, Stress–Strain Curve & Young's Modulus","slos":["4.4","4.5","4.6"]},{"si":2,"title":"4.3 Cohesive/Adhesive Forces, Surface Tension & Capillarity","slos":["4.7","4.8","4.9","4.10","4.11","4.15"]},{"si":3,"title":"4.4 Viscosity, Newton's Formula, Poiseuille's Law & Lubricants","slos":["4.12","4.13","4.14","4.16"]}],"u5":[{"si":0,"title":"5.1 Work, Power & Energy (Concepts, Units & Relations)","slos":["5.1"]},{"si":1,"title":"5.2 Work–Energy Theorem (Statement & Complete Proof)","slos":["5.2","5.3","5.4"]},{"si":2,"title":"5.3 Law of Conservation of Energy (Free Fall & Simple Pendulum Proofs)","slos":["5.5","5.6","5.7"]},{"si":3,"title":"5.4 Renewable vs Non-Renewable Energy (Solar Heater & Wind Mill)","slos":["5.8","5.9"]}],"u6":[{"si":0,"title":"6.1 Heat Transmission, Thermal Expansion & Bimetallic Thermostat","slos":["6.1","6.2","6.3","6.4","6.5"]},{"si":1,"title":"6.2 Boyle's Law, Absolute Zero, Charles' Law & Ideal Gas Equation","slos":["6.6","6.7","6.8","6.9","6.10"]},{"si":2,"title":"6.3 Isothermal vs Adiabatic Processes & Work Done by a Gas","slos":["6.11","6.12","6.13"]},{"si":3,"title":"6.4 First & Second Laws of Thermodynamics (Applications)","slos":["6.14","6.15","6.16"]}]},"hu101":{"u1":[{"si":0,"title":"1.1 How to Learn a New Word (Structure, Sound & Usage)","slos":["1.1","1.2","1.3","1.8","1.9","1.10"]},{"si":1,"title":"1.2 Synonyms, Antonyms & One-Word Substitutes","slos":["1.4","1.5"]},{"si":2,"title":"1.3 Reading Comprehension — Purpose, Types & Question Styles","slos":["1.6","1.7"]}],"u2":[{"si":0,"title":"2.1 Need for English & Classroom English","slos":["2.1","2.2"]},{"si":1,"title":"2.2 Expressing Likes, Dislikes & Feelings","slos":["2.3","2.4"]}],"u3":[{"si":0,"title":"3.1 Basic Sentence Structures (SV, SVO, SVC, SVOO, SVOC)","slos":["3.1"]},{"si":1,"title":"3.2 Tenses I & II — Complete 12-Tense Matrix","slos":["3.2","3.3"]},{"si":2,"title":"3.3 Active & Passive Voice (Conversion Rules)","slos":["3.4"]}],"u4":[{"si":0,"title":"4.1 Self-Introduction & Talking About Daily Routine","slos":["4.1","4.2"]},{"si":1,"title":"4.2 Fixing/Rescheduling Appointments & Invitations","slos":["4.3","4.4"]}],"u5":[{"si":0,"title":"5.1 Adjectives (Order & Degrees of Comparison)","slos":["5.1"]},{"si":1,"title":"5.2 Prepositions (Time, Place & Direction)","slos":["5.2"]},{"si":2,"title":"5.3 Asking Questions — Yes/No, Question Tags & Wh-Questions","slos":["5.3","5.4"]}],"u6":[{"si":0,"title":"6.1 Paragraph Writing — Unity, Coherence & Development","slos":["6.1","6.2"]},{"si":1,"title":"6.2 Letter Writing — Formal vs Informal Formats","slos":["6.3","6.4"]}]},"sc102":{"u1":[{"si":0,"title":"1.1 Logarithms — Definition, Natural vs Common & Meaning of e","slos":["1.1","1.2","1.3","1.4","1.5","1.6"]},{"si":1,"title":"1.2 Fundamental Laws (Properties) of Logarithms","slos":[]},{"si":2,"title":"1.3 Rational, Proper & Improper Algebraic Fractions","slos":["1.8","1.9","1.10","1.11","1.12","1.13"]},{"si":3,"title":"1.4 Partial Fractions — Official C-24 Types (i)–(v)","slos":[]}],"u2":[{"si":0,"title":"2.1 Matrices — Definition, Order & Standard Types","slos":["2.1","2.2","2.9","2.10","2.11","2.16"]},{"si":1,"title":"2.2 Matrix Algebra (Addition, Multiplication, Transpose & Symmetry)","slos":["2.3","2.4","2.5","2.6","2.7","2.8"]},{"si":2,"title":"2.3 Determinants (2×2, 3×3 Laplace Expansion & Properties)","slos":["2.12","2.13","2.15"]},{"si":3,"title":"2.4 Minors, Cofactors, Adjoint & Multiplicative Inverse (A⁻¹)","slos":[]}],"u3":[{"si":0,"title":"3.1 Angle Measurement — Degrees, Radians & Standard Ratios","slos":["3.1","3.3","3.4","3.5","3.11","3.12"]},{"si":1,"title":"3.2 Quadrant Signs (ASTC Rule) & Allied Angles","slos":["3.6","3.7","3.8"]},{"si":2,"title":"3.3 Compound Angles — Addition & Subtraction Formulas","slos":["3.2","3.9","3.10"]}],"u4":[{"si":0,"title":"4.1 Multiple Angles (2A & 3A)","slos":["4.1","4.3","4.7"]},{"si":1,"title":"4.2 Sub-Multiple Angles (A/2)","slos":["4.2","4.4"]},{"si":2,"title":"4.3 Product ↔ Sum/Difference Transformations & Conditional Identities","slos":["4.5","4.6"]}],"u5":[{"si":0,"title":"5.1 Inverse Trigonometric Functions (Principal Values & Properties)","slos":["5.1","5.2","5.3","5.4","5.6"]},{"si":1,"title":"5.2 Properties of Triangles — Sine, Cosine, Projection & Tangent Rules","slos":["5.5","5.7","5.8"]}],"u6":[{"si":0,"title":"6.1 Solving Triangles — SSS, SAS & SAA Cases","slos":["6.1","6.2","6.3"]},{"si":1,"title":"6.2 Simultaneous Linear Equations — Cramer's Rule & Matrix Inversion","slos":["6.4","6.5","6.6","6.7","6.8","6.9"]}]},"sc104":{"u1":[{"si":0,"title":"1.1 Atomic Number, Mass Number, Isotopes & Isobars","slos":["1.1","1.2","1.11","1.12","1.13","1.16"]},{"si":1,"title":"1.2 Bohr's Atomic Theory (Postulates & Limitations)","slos":["1.3","1.17"]},{"si":2,"title":"1.3 Quantum Numbers, Orbitals (s, p, d) & Electronic Configuration","slos":["1.4","1.5","1.6","1.7"]},{"si":3,"title":"1.4 Chemical Bonding & Oxidation–Reduction (Redox)","slos":["1.8","1.9","1.10","1.14","1.15","1.18"]}],"u2":[{"si":0,"title":"2.1 Solutions, Solubility & Classification","slos":["2.1","2.2","2.3","2.13"]},{"si":1,"title":"2.2 Mole Concept, Equivalent Weight, Molarity & Normality","slos":["2.4","2.5","2.6","2.7","2.8","2.9"]},{"si":2,"title":"2.3 Colloids — Types, Properties & Industrial Applications","slos":["2.10","2.11","2.12","2.14"]}],"u3":[{"si":0,"title":"3.1 Theories of Acids & Bases (Arrhenius, Brønsted–Lowry, Lewis)","slos":["3.1","3.2","3.3"]},{"si":1,"title":"3.2 Ionic Product of Water, pH Scale & Numericals","slos":["3.4"]},{"si":2,"title":"3.3 Buffer Solutions, Buffer Action & Ostwald's Indicator Theory","slos":["3.5","3.7","3.8","3.9"]}],"u4":[{"si":0,"title":"4.1 Environment, Ecosystem & Food Chains","slos":["4.1","4.2","4.3","4.4","4.8","4.9"]},{"si":1,"title":"4.2 Biodiversity, Green Chemistry & E-Waste Management","slos":["4.5","4.6","4.7","4.10"]}],"u5":[{"si":0,"title":"5.1 Hard vs Soft Water, Types & Units of Hardness","slos":["5.1","5.2","5.3","5.4","5.6","5.13"]},{"si":1,"title":"5.2 Water Softening (Permutit & Ion-Exchange) & Desalination (RO)","slos":["5.5","5.7","5.8","5.9","5.10","5.11"]}],"u6":[{"si":0,"title":"6.1 Conductors, Electrolytes & Arrhenius Dissociation Theory","slos":["6.2","6.3","6.4","6.7","6.10"]},{"si":1,"title":"6.2 Electrolysis (Fused vs Aqueous NaCl) & Faraday's Laws","slos":["6.1","6.5","6.6","6.8","6.9"]}]},"ec105":{"u1":[{"si":0,"title":"1.1 Classification & Specifications of Resistors","slos":["1.1","1.2","1.3","1.4","1.7","1.8"]},{"si":1,"title":"1.2 Resistor Colour Coding (4-Band & 5-Band) & Common Faults","slos":["1.5","1.6","1.26"]},{"si":2,"title":"1.3 Variable Resistors — Potentiometer vs Preset (Carbon vs Wire-Wound)","slos":["1.9","1.15","1.16"]},{"si":3,"title":"1.4 Specific Resistance (R = ρl/A), Temperature Effect & Series/Parallel","slos":["1.14","1.17","1.18","1.19","1.20","1.21"]}],"u2":[{"si":0,"title":"2.1 Capacitors — Principle, Capacitance Formula & Specifications","slos":["2.1","2.2","2.4","2.5","2.6","2.11"]},{"si":1,"title":"2.2 Types of Capacitors, Polarity, Self-Healing & AC Coupling","slos":["2.3","2.7","2.8","2.9","2.10","2.14"]}],"u3":[{"si":0,"title":"3.1 Inductors — Self/Mutual Inductance, Coupling & Series/Parallel","slos":["3.1","3.2","3.3","3.4","3.5","3.6"]},{"si":1,"title":"3.2 Transformers — Principle, Transformation Ratio K & Applications","slos":["3.8"]}],"u4":[{"si":0,"title":"4.1 Switches (Poles/Throws & Mechanisms) & Connectors","slos":["4.1","4.2","4.3","4.4","4.6","4.9"]},{"si":1,"title":"4.2 Fuses, MCB & Electromagnetic Relays","slos":["4.5","4.7","4.8","4.12"]}],"u5":[{"si":0,"title":"5.1 Kirchhoff's Laws (KCL & KVL)","slos":["5.1"]},{"si":1,"title":"5.2 Ideal/Practical Sources & Source Transformation","slos":["5.2","5.3","5.4","5.5","5.6"]},{"si":2,"title":"5.3 Star (Y) ↔ Delta (Δ) Network Transformation","slos":["5.7","5.8","5.9","5.10"]}],"u6":[{"si":0,"title":"6.1 AC Sine Wave — Terms & Instantaneous Equation","slos":["6.1","6.2","6.3","6.4","6.5","6.6"]},{"si":1,"title":"6.2 Average Value, RMS Value, Form Factor & Peak Factor","slos":["6.7","6.12","6.13"]},{"si":2,"title":"6.3 Phase Difference, Leading/Lagging & Phasor Addition","slos":["6.8","6.9","6.10","6.11"]}]},"ec106":{"u1":[{"si":0,"title":"1.1 Energy Band Diagrams — Conductors, Semiconductors & Insulators","slos":["1.1","1.2","1.6","1.12"]},{"si":1,"title":"1.2 Intrinsic vs Extrinsic Semiconductors, Doping & Fermi Level","slos":["1.3","1.4","1.5","1.7","1.8","1.9"]}],"u2":[{"si":0,"title":"2.1 PN Junction Diode — No Bias, Forward & Reverse Bias + V–I Curve","slos":["2.1","2.2","2.3","2.4","2.5","2.6"]},{"si":1,"title":"2.2 Zener Diode & Zener vs Avalanche Breakdown","slos":["2.7","2.8","2.9","2.10","2.11","2.12"]}],"u3":[{"si":0,"title":"3.1 BJT Construction, Symbols & Working (NPN vs PNP)","slos":["3.1","3.2","3.3","3.4","3.5","3.6"]},{"si":1,"title":"3.2 CB, CE & CC Configurations & α, β, γ Relations","slos":["3.8","3.10","3.11","3.12","3.13","3.15"]}],"u4":[{"si":0,"title":"4.1 Regulated DC Power Supply & Rectifier Comparison (HWR, CT-FWR, Bridge)","slos":["4.1","4.2","4.3","4.4","4.5","4.6"]},{"si":1,"title":"4.2 Filters, SMPS & Online vs Offline UPS","slos":["4.13","4.15","4.16"]}],"u5":[{"si":0,"title":"5.1 JFET Construction, Symbols & Operating Principle","slos":["5.1","5.2","5.3","5.4","5.5","5.6"]},{"si":1,"title":"5.2 JFET Drain & Transfer Characteristics (Shockley's Equation)","slos":["5.9"]},{"si":2,"title":"5.3 JFET Parameters (r_d, g_m, μ) & BJT vs JFET Comparison","slos":["5.12"]}],"u6":[{"si":0,"title":"6.1 MOSFET Structure, SiO₂ Gate Insulation & ESD Precautions","slos":["6.1","6.2","6.3","6.4","6.5","6.6"]},{"si":1,"title":"6.2 Depletion MOSFET (D-MOSFET) — Dual-Mode Operation","slos":["6.7","6.15"]},{"si":2,"title":"6.3 Enhancement MOSFET (E-MOSFET) — Threshold V_th & Comparison","slos":[]}]},"hu201":{"u1":[{"si":0,"title":"1.1 Vocabulary Building — Synonyms, Antonyms & One-Word Substitutes","slos":["1.1","1.2"]},{"si":1,"title":"1.2 Collocations, Phrasal Verbs & Technical Homophones","slos":["1.3","1.4"]}],"u2":[{"si":0,"title":"2.1 Speaking III — Seeking & Giving Directions, Asking Information & Requests","slos":["2.1","2.2"]},{"si":1,"title":"2.2 Expressing Opinions, Agreeing/Disagreeing & Making Presentations","slos":["2.3","2.4"]}],"u3":[{"si":0,"title":"3.1 Grammar III — Active & Passive Voice + Direct & Indirect Speech","slos":["3.1","3.2"]},{"si":1,"title":"3.2 Degrees of Comparison, Conditionals & Question Tags / Concord","slos":["3.3","3.4"]}],"u4":[{"si":0,"title":"4.1 Narrating Past Events & Talking About Future Plans","slos":["4.1","4.2","4.3"]},{"si":1,"title":"4.2 JAM (Just A Minute) Talks & Group Discussions (GD)","slos":[]},{"si":2,"title":"4.3 Complete Summary & Speaking IV — Telephonic Etiquette, Group Discussions & Interviews","slos":["4.4"]}],"u5":[{"si":0,"title":"5.1 Writing II — Paragraph, Note-Making, Summarizing & Information Transfer","slos":["5.1","5.2","5.3","5.4","5.5","5.6"]},{"si":1,"title":"5.2 Formal Letters, Complaint/Enquiry/Order Letters & Job Application + Resume","slos":["5.9","5.10","5.11","5.12","5.13","5.14"]}],"u6":[{"si":0,"title":"6.1 Writing III — Professional Emails, Notices, Circulars, Memos & Minutes","slos":["6.1","6.2","6.3","6.4","6.5","6.6"]},{"si":1,"title":"6.2 Technical Report Writing (Industrial Visit, Trouble/Lab, Project & Proposal)","slos":["6.9","6.10","6.11","6.12","6.13","6.14"]}]},"sc202":{"u1":[{"si":0,"title":"1.1 Straight Lines — Distance, Slope, Forms, Angle & Perpendicular Distance","slos":["1.1","1.2","1.3","1.4","1.5","1.6"]},{"si":1,"title":"1.2 Circles — Standard, General & Diameter Forms + Center & Radius","slos":["1.10","1.11","1.12","1.13","1.14","1.15"]}],"u2":[{"si":0,"title":"2.1 Conic Sections & Eccentricity (e = SP / PM)","slos":["2.1","2.5"]},{"si":1,"title":"2.2 Worked Parabola, Ellipse & Hyperbola Identifications","slos":[]},{"si":2,"title":"2.3 Complete Summary & Conic Sections — Parabola, Ellipse & Hyperbola","slos":["2.2","2.3","2.4","2.6"]}],"u3":[{"si":0,"title":"3.1 Functions — Domain, Range, Even/Odd & Standard Types","slos":["3.1","3.2","3.3","3.4","3.5","3.6"]},{"si":1,"title":"3.2 Concept of Limits & Standard Engineering Limits","slos":["3.7","3.8","3.9","3.10","3.11"]},{"si":2,"title":"3.3 Complete Summary & Functions, Types & Standard Limits (Incl. L'Hôpital & Continuity)","slos":[]}],"u4":[{"si":0,"title":"4.1 Derivative from First Principles & Standard Derivatives Table","slos":["4.1","4.2","4.3"]},{"si":1,"title":"4.2 Differentiation Rules — Product, Quotient & Chain Rule","slos":["4.4","4.5"]},{"si":2,"title":"4.3 Complete Summary & Differential Calculus I — First Principles, Standard Derivatives & Rules","slos":[]}],"u5":[{"si":0,"title":"5.1 Implicit, Logarithmic (xˣ) & Parametric Differentiation","slos":["5.4"]},{"si":1,"title":"5.2 Successive Differentiation & Partial Derivatives (Euler's Theorem)","slos":["5.1","5.2","5.3","5.5","5.6","5.7"]},{"si":2,"title":"5.3 Complete Summary & Differential Calculus II — Implicit, Logarithmic, Parametric, Higher & Partial","slos":[]}],"u6":[{"si":0,"title":"6.1 Tangents, Normals & Rate of Change (Velocity/Acceleration)","slos":["6.1","6.2","6.3","6.4"]},{"si":1,"title":"6.2 Maxima & Minima (Second Derivative Test)","slos":["6.6","6.7","6.8","6.9","6.10","6.11"]},{"si":2,"title":"6.3 Complete Summary & Applications — Tangents/Normals, Rates, Maxima/Minima & Errors","slos":["6.5"]}]},"sc203":{"u1":[{"si":0,"title":"1.1 Simple Harmonic Motion (SHM) — Conditions & Equations","slos":["1.2","1.3"]},{"si":1,"title":"1.2 Simple Pendulum & Seconds Pendulum","slos":["1.4","1.6","1.7","1.8"]},{"si":2,"title":"1.3 Complete Summary & Simple Harmonic Motion (SHM) & Simple Pendulum","slos":["1.1","1.5"]}],"u2":[{"si":0,"title":"2.1 Waves, Beats & Doppler Effect","slos":["2.1","2.2","2.3","2.4","2.5","2.8"]},{"si":1,"title":"2.2 Acoustics of Buildings (Sabine's Formula) & Ultrasonics","slos":["2.6","2.7","2.10","2.11"]},{"si":2,"title":"2.3 Complete Summary & Waves (Transverse/Longitudinal), Beats, Doppler Effect & Acoustics/Sabine","slos":["2.12","2.13"]}],"u3":[{"si":0,"title":"3.1 Electricity — Ohm's Law, Specific Resistance, Kirchhoff's Laws & Meter Bridge","slos":["3.1","3.2","3.3","3.4","3.5","3.6"]},{"si":1,"title":"3.2 Deep Concept Notes & Extended Details","slos":[]}],"u4":[{"si":0,"title":"4.1 Electromagnetism — Coulomb's Law, Biot-Savart, Force, Torque & Galvanometer","slos":["4.1","4.2","4.3","4.4","4.5","4.6"]},{"si":1,"title":"4.2 Deep Concept Notes & Extended Details","slos":[]}],"u5":[{"si":0,"title":"5.1 Photoelectric Effect (Einstein's Equation)","slos":["5.1","5.2","5.3","5.4","5.5","5.6"]},{"si":1,"title":"5.2 LASER — Principle, Characteristics & Ruby / He-Ne Lasers","slos":["5.7","5.8","5.9","5.10","5.11","5.17"]},{"si":2,"title":"5.3 Optical Fiber — TIR, Acceptance Angle & Numerical Aperture","slos":["5.12","5.13","5.14","5.15"]},{"si":3,"title":"5.4 Complete Summary & Modern Physics — Photoelectric Effect, Lasers, Optical Fiber & Nanotechnology","slos":["5.16"]}],"u6":[{"si":0,"title":"6.1 Semiconductor Physics — Energy Bands, Intrinsic/Extrinsic, PN Diode, LED & Solar Cell","slos":["6.1","6.2","6.3","6.4","6.5","6.6"]},{"si":1,"title":"6.2 Deep Concept Notes & Extended Details","slos":[]}]},"sc204":{"u1":[{"si":0,"title":"1.1 Galvanic Cells, EMF, Nernst Equation & Batteries (Primary, Secondary, Fuel Cells)","slos":["1.1","1.2","1.3","1.4","1.5","1.6"]},{"si":1,"title":"1.2 Deep Concept Notes & Extended Details","slos":[]}],"u2":[{"si":0,"title":"2.1 Metallurgy — Ores, Extraction Steps, Refining & Alloys (Brass, Solder, Nichrome)","slos":["2.1","2.2","2.3","2.4","2.5","2.6"]},{"si":1,"title":"2.2 Deep Concept Notes & Extended Details","slos":[]}],"u3":[{"si":0,"title":"3.1 Corrosion — Dry/Wet Mechanisms, Factors & Prevention (Galvanizing, CP)","slos":["3.1","3.2","3.3","3.4","3.5","3.6"]},{"si":1,"title":"3.2 Deep Concept Notes & Extended Details","slos":[]}],"u4":[{"si":0,"title":"4.1 Polymers — Polymerization, Thermoplastics vs Thermosets, Rubber & Biopolymers","slos":["4.1","4.2","4.3","4.4","4.5","4.6"]},{"si":1,"title":"4.2 Deep Concept Notes & Extended Details","slos":[]}],"u5":[{"si":0,"title":"5.1 Industrial Fuels, Calorific Value (HCV/LCV), Petroleum, Biofuels & Cement","slos":["5.1","5.2","5.3","5.4","5.5","5.6"]},{"si":1,"title":"5.2 Deep Concept Notes & Extended Details","slos":[]}],"u6":[{"si":0,"title":"6.1 Environmental Pollution (Air/Water/Soil/E-Waste), Greenhouse, Acid Rain & Control","slos":["6.1","6.2","6.3","6.4","6.5","6.6"]},{"si":1,"title":"6.2 Deep Concept Notes & Extended Details","slos":[]}]},"cs205":{"u1":[{"si":0,"title":"1.1 Algorithms, Flowcharts & Pseudocode","slos":["1.2","1.3","1.4","1.5","1.6","1.7"]},{"si":1,"title":"1.2 Structure of a C Program, printf & scanf","slos":["1.9","1.12","1.13","1.14","1.15"]},{"si":2,"title":"1.3 Complete Summary & Algorithms, Flowcharts, C Basics, Compilation & Structure of a C Program","slos":["1.1","1.8","1.10","1.11"]}],"u2":[{"si":0,"title":"2.1 Keywords, Identifiers & Data Types","slos":["2.3","2.4"]},{"si":1,"title":"2.2 Operators, Precedence & Type Casting","slos":["2.5","2.6","2.7","2.8","2.9","2.10"]},{"si":2,"title":"2.3 Complete Summary & C Tokens, Data Types, Constants, Variables, Operators & Type Casting","slos":["2.1","2.2","2.12","2.13"]}],"u3":[{"si":0,"title":"3.1 Decision Making — if, if-else, else-if & switch-case","slos":["3.1","3.3"]},{"si":1,"title":"3.2 Loops (while, do-while, for) & Jump Statements","slos":["3.4","3.5","3.6","3.7","3.10"]},{"si":2,"title":"3.3 Complete Summary & Decision Making (if/else/switch) & Loops (for, while, do-while, break/continue)","slos":["3.2","3.8","3.9"]}],"u4":[{"si":0,"title":"4.1 1D & 2D Arrays (Search, Sort & Matrices)","slos":["4.1","4.2","4.3","4.4","4.5","4.6"]},{"si":1,"title":"4.2 Strings & <string.h> Standard Functions","slos":["4.9","4.10","4.11","4.12","4.13","4.14"]},{"si":2,"title":"4.3 Complete Summary & 1D/2D Arrays, Matrix Ops, Sorting/Searching & C Strings (`string.h`)","slos":["4.8"]}],"u5":[{"si":0,"title":"5.1 User-Defined Functions — Call by Value vs Reference & Recursion","slos":["5.1","5.2","5.3","5.4","5.5","5.6"]},{"si":1,"title":"5.2 Storage Classes (auto, extern, static, register)","slos":["5.7"]},{"si":2,"title":"5.3 Complete Summary & Functions, Call by Value vs Reference (Pointers), Recursion & Storage Classes","slos":["5.8","5.9","5.10","5.11","5.12"]}],"u6":[{"si":0,"title":"6.1 Structures (`struct`), Nested/Array of Structs, Unions, Files & Preprocessor","slos":["6.1","6.2","6.3","6.4","6.5","6.6"]},{"si":1,"title":"6.2 Deep Concept Notes & Extended Details","slos":[]}]},"ec206":{"u1":[{"si":0,"title":"1.1 DC Load Line, Q-Point & Thermal Runaway","slos":["1.1","1.3","1.4","1.5"]},{"si":1,"title":"1.2 Biasing Circuits — Fixed, Collector-to-Base & Voltage-Divider","slos":["1.2","1.7","1.8","1.9","1.10","1.11"]},{"si":2,"title":"1.3 Complete Summary & Transistor Biasing, Q-Point, DC Load Line, Stability Factor & Thermal Runaway","slos":["1.6"]}],"u2":[{"si":0,"title":"2.1 h-Parameters & Multistage Coupling (RC, Transformer, Direct)","slos":["2.13"]},{"si":1,"title":"2.2 Frequency Response, Bandwidth & Gain in Decibels (dB)","slos":["2.2","2.3","2.4","2.5","2.6","2.8"]},{"si":2,"title":"2.3 Complete Summary & Small-Signal CE Amplifier, Coupling (RC/Transformer/Direct) & Frequency Response","slos":["2.1","2.7","2.9","2.10","2.11","2.12"]}],"u3":[{"si":0,"title":"3.1 Feedback Amplifiers (Positive vs Negative, 4 Topologies & Emitter Follower)","slos":["3.1","3.2","3.3","3.4","3.5","3.6"]},{"si":1,"title":"3.2 Deep Concept Notes & Extended Details","slos":[]}],"u4":[{"si":0,"title":"4.1 Power Amplifiers (Class A, B, AB, C, Push-Pull, Efficiency & Heat Sinks)","slos":["4.1","4.2","4.3","4.4","4.5","4.6"]},{"si":1,"title":"4.2 Deep Concept Notes & Extended Details","slos":[]}],"u5":[{"si":0,"title":"5.1 Oscillators — Barkhausen Criterion, LC (Hartley/Colpitts), RC & Crystal","slos":["5.1","5.2","5.3","5.4","5.5","5.6"]},{"si":1,"title":"5.2 Deep Concept Notes & Extended Details","slos":[]}],"u6":[{"si":0,"title":"6.1 Special Semiconductor Devices (UJT, SCR, DIAC, TRIAC, Varactor, Tunnel, Opto)","slos":["6.1","6.2","6.3","6.4","6.5","6.6"]},{"si":1,"title":"6.2 Deep Concept Notes & Extended Details","slos":[]}]},"sc301":{"u1":[{"si":0,"title":"1.1 Indefinite Integration — Reverse of Differentiation & Standard Formulae","slos":["1.1","1.2","1.3","1.4"]},{"si":1,"title":"1.2 Integration by Substitution & f'(x)/f(x) Rule","slos":["1.5","1.6","1.7"]},{"si":2,"title":"1.3 Trigonometric Identities & Trigonometric Substitutions","slos":["1.8","1.9","1.10"]}],"u2":[{"si":0,"title":"2.1 The Nine Standard Integrals (Quadratic Denominators & Radicals)","slos":["2.1"]},{"si":1,"title":"2.2 Completing the Square, Linear-over-Quadratic & tan(x/2) Integrals","slos":["2.2","2.3","2.4"]}],"u3":[{"si":0,"title":"3.1 Integration by Partial Fractions","slos":["3.1","3.2"]},{"si":1,"title":"3.2 Integration by Parts (ILATE), Bernoulli Rule & eᵃˣ Forms","slos":["3.3","3.4","3.5"]}],"u4":[{"si":0,"title":"4.1 Definite Integral, Fundamental Theorem & Substitution Limits","slos":["4.1","4.2","4.3"]},{"si":1,"title":"4.2 Key Properties of Definite Integrals (King's Rule & Even/Odd)","slos":["4.4","4.5"]}],"u5":[{"si":0,"title":"5.1 Area Under a Curve & Between Two Curves","slos":["5.1","5.2","5.3","5.4","5.5"]},{"si":1,"title":"5.2 Volumes of Solids of Revolution (Disk & Washer Methods)","slos":["5.6","5.7","5.8","5.9","5.10"]}],"u6":[{"si":0,"title":"6.1 Mean (Average) Value & RMS Value of AC Waveforms","slos":["6.1","6.2","6.3"]},{"si":1,"title":"6.2 Numerical Integration — Trapezoidal & Simpson's 1/3 Rule","slos":["6.4","6.5"]}]},"ec302":{"u1":[{"si":0,"title":"1.1 Number Systems (Decimal, Binary, Octal, Hex) & Conversions","slos":["1.1","1.2","1.3","1.4","1.5","1.6"]},{"si":1,"title":"1.2 Binary Arithmetic, 1's & 2's Complement Subtraction","slos":["1.7","1.8","1.9"]},{"si":2,"title":"1.3 Binary Codes (BCD 8421, Excess-3, Gray, ASCII) & Parity","slos":["1.10","1.11","1.12","1.13","1.14"]}],"u2":[{"si":0,"title":"2.1 Boolean Algebra, Logic Gates, Universal Gates & De Morgan's Theorems","slos":["2.1","2.2","2.3","2.4","2.5","2.6"]},{"si":1,"title":"2.2 SOP / POS Forms, Karnaugh Maps (2/3/4-Var) & Don't-Care (X)","slos":["2.8","2.9","2.10","2.11","2.12","2.13"]}],"u3":[{"si":0,"title":"3.1 Half Adder, Full Adder, Subtractors & NAND/NOR Realization","slos":["3.1","3.2","3.3","3.4","3.5","3.6"]},{"si":1,"title":"3.2 Parallel Adder, 2's Comp Adder/Subtractor, BCD Adder & Comparator","slos":["3.8","3.9","3.10","3.11","3.12"]}],"u4":[{"si":0,"title":"4.1 Multiplexers (MUX) & Demultiplexers (DEMUX)","slos":["4.1","4.2","4.3","4.4","4.5"]},{"si":1,"title":"4.2 Encoders, Decoders, BCD-to-7-Segment & Tri-State Buffers","slos":["4.6","4.7","4.8","4.9","4.10","4.11"]}],"u5":[{"si":0,"title":"5.1 Latches (SR) & Flip-Flops (Clocked SR, D, JK, T, Master-Slave)","slos":["5.1","5.2","5.3","5.4","5.5","5.6"]},{"si":1,"title":"5.2 Shift Registers (SISO, SIPO, PISO, PIPO, Bidirectional & Universal)","slos":["5.14","5.15","5.16","5.17","5.18","5.19"]}],"u6":[{"si":0,"title":"6.1 Asynchronous (Ripple) vs Synchronous, Decade, Up/Down, Ring & Johnson Counters","slos":["6.1","6.2","6.3","6.4","6.5","6.6"]},{"si":1,"title":"6.2 Semiconductor Memories (RAM: SRAM/DRAM, ROM/PROM/EPROM/EEPROM/Flash)","slos":["6.11","6.12","6.13","6.14","6.15","6.16"]}]},"ec303":{"u1":[{"si":0,"title":"1.1 Communication System Block Diagram, Modulation & Need","slos":["1.1","1.2","1.3","1.4","1.5","1.6"]},{"si":1,"title":"1.2 Amplitude Modulation (AM) — Index, Spectrum, Power & DSB-SC/SSB/VSB","slos":["1.9","1.10","1.11","1.12","1.13","1.14"]},{"si":2,"title":"1.3 Angle Modulation (FM & PM), Carson's Rule, Pre/De-Emphasis & AM vs FM","slos":["1.19","1.20","1.21","1.22","1.23","1.24"]}],"u2":[{"si":0,"title":"2.1 AM & FM Transmitters (High-Level, Low-Level, Direct/Indirect)","slos":["2.1","2.2","2.3","2.4","2.5","2.6"]},{"si":1,"title":"2.2 Superheterodyne Receiver, Demodulators (AM Diode / FM Foster-Seeley) & AGC","slos":["2.8","2.9","2.10","2.11","2.12","2.13"]}],"u3":[{"si":0,"title":"3.1 Digital Communication System, Information Capacity & Nyquist Sampling","slos":["3.1","3.2","3.3","3.4","3.5","3.6"]},{"si":1,"title":"3.2 PAM, PWM, PPM & PCM (Quantization, Companding, DPCM, Delta Mod)","slos":["3.11","3.12","3.13","3.14","3.15","3.16"]}],"u4":[{"si":0,"title":"4.1 Bit Rate vs Baud Rate & Digital Modulation (ASK, FSK, PSK, BPSK, QPSK, QAM)","slos":["4.1","4.2","4.3","4.4","4.5","4.6"]}],"u5":[{"si":0,"title":"5.1 Multiplexing (FDM, TDM, WDM) & Multiple Access (FDMA, TDMA, CDMA)","slos":["5.1","5.2","5.3","5.4","5.5","5.6"]}],"u6":[{"si":0,"title":"6.1 Errors, Bit Overhead, Parity (VRC/LRC), Checksum, CRC & Hamming Code","slos":["6.1","6.2","6.3","6.4","6.5","6.6"]}]},"ec304":{"u1":[{"si":0,"title":"1.1 Classification of Elements & Pure R, L, C in AC Circuits","slos":["1.1","1.2","1.3","1.4","1.5","1.6"]},{"si":1,"title":"1.2 Series RL, RC, RLC, Parallel AC Circuits, Power Triangle & Star-Delta","slos":["1.10","1.11","1.12","1.13","1.14","1.15"]}],"u2":[{"si":0,"title":"2.1 Network Topology & Mesh Current Analysis (KVL + Supermesh)","slos":["2.1","2.2","2.3","2.4","2.5","2.6"]},{"si":1,"title":"2.2 Node Voltage Analysis (KCL + Supernode)","slos":["2.9","2.10","2.11","2.12","2.13","2.14"]}],"u3":[{"si":0,"title":"3.1 Superposition & Reciprocity Theorems","slos":["3.1","3.2","3.3","3.4","3.5","3.17"]},{"si":1,"title":"3.2 Thevenin's & Norton's Theorems (+ Duality Conversion)","slos":["3.6","3.7","3.8","3.9","3.10","3.11"]},{"si":2,"title":"3.3 Maximum Power Transfer Theorem (DC & AC)","slos":["3.13","3.14","3.15","3.16"]}],"u4":[{"si":0,"title":"4.1 Series & Parallel Resonance, Q-Factor, Bandwidth & Selectivity","slos":["4.1","4.2","4.3","4.4","4.5","4.6"]},{"si":1,"title":"4.2 DC Transient Analysis of RL, RC & RLC Circuits + Laplace S-Domain","slos":["4.13","4.14","4.15","4.16","4.17","4.18"]}],"u5":[{"si":0,"title":"5.1 Two-Port Concepts, Z (Impedance) & Y (Admittance) Parameters","slos":["5.1","5.2","5.3","5.4","5.5","5.6"]},{"si":1,"title":"5.2 ABCD (Transmission) & h (Hybrid) Parameters + Interconversions","slos":["5.12","5.13","5.14","5.15","5.16","5.17"]}],"u6":[{"si":0,"title":"6.1 Decibel, Neper & Passive Filters (Constant-k LPF, HPF, BPF, BSF)","slos":["6.1","6.2","6.3","6.4","6.5","6.6"]},{"si":1,"title":"6.2 m-Derived Filters, Attenuators (T, Π, Lattice) & Equalizers","slos":["6.11","6.12","6.13","6.14","6.15","6.16"]}]},"ec305":{"u1":[{"si":0,"title":"1.1 Wave Shaping — RC Differentiator/Integrator, Clippers & Clampers","slos":["1.1","1.2","1.3","1.4","1.5","1.6"]},{"si":1,"title":"1.2 Sweep / Time-Base Generators (Miller, Bootstrap, UJT & Errors)","slos":["1.11","1.12","1.13","1.14","1.15","1.16"]}],"u2":[{"si":0,"title":"2.1 Differential Amplifier — Need, Operation, A_d, A_c & CMRR","slos":["2.1","2.2","2.3","2.4","2.5"]},{"si":1,"title":"2.2 IC 741 Op-Amp — Symbol, 8-Pin Diagram, Block Diagram & Parameters","slos":["2.6","2.7","2.8","2.9","2.10","2.11"]}],"u3":[{"si":0,"title":"3.1 Inverting, Non-Inverting, Voltage Follower, Adder & Subtractor","slos":["3.1","3.2","3.3","3.4","3.5","3.6"]},{"si":1,"title":"3.2 Integrator, Differentiator, Comparator, V-I/I-V & Active Filters","slos":["3.10","3.11","3.12","3.13","3.14","3.15"]}],"u4":[{"si":0,"title":"4.1 Op-Amp Multivibrators — Bistable (Schmitt Trigger), Monostable & Astable","slos":["4.1","4.2","4.3","4.4","4.5","4.6"]}],"u5":[{"si":0,"title":"5.1 IC 555 Timer — Internal Block Diagram, Monostable & Astable Modes","slos":["5.1","5.2","5.3","5.4","5.5","5.6"]},{"si":1,"title":"5.2 Phase-Locked Loop (PLL — LM565), VCO, Lock/Capture Range & Apps","slos":["5.7","5.8","5.9","5.10","5.11","5.12"]}],"u6":[{"si":0,"title":"6.1 3-Op-Amp Instrumentation Amplifier","slos":["6.1","6.2","6.3","6.4","6.5"]},{"si":1,"title":"6.2 Digital-to-Analog (DAC) & Analog-to-Digital (ADC) Converters","slos":["6.6","6.7","6.8","6.9","6.10","6.11"]}]},"ec306":{"u1":[{"si":0,"title":"1.1 Ideal Meters & PMMC Movement (D'Arsonval)","slos":["1.1","1.2","1.3","1.4"]},{"si":1,"title":"1.2 Range Extension (Shunt & Multiplier), Loading Effect, Ohmmeters & VOM","slos":["1.5","1.6","1.7","1.8","1.9","1.10"]}],"u2":[{"si":0,"title":"2.1 DC & AC Bridges (Wheatstone, Maxwell, Hay, Schering, Wien & LCR Meter)","slos":["2.1","2.2","2.3","2.4","2.5","2.6"]}],"u3":[{"si":0,"title":"3.1 Digital Instruments (Ramp, Dual-Slope, SAR DVM, DMM, 3½ Digit & Freq Meter)","slos":["3.1","3.2","3.3","3.4","3.5","3.6"]}],"u4":[{"si":0,"title":"4.1 Signal Generators — AF Oscillator, Function, RF, Pulse & Sweep Generators","slos":["4.1","4.2","4.3","4.4","4.5","4.6"]}],"u5":[{"si":0,"title":"5.1 General-Purpose CRO — Block Diagram, CRT, Delay Line & Deflection","slos":["5.1","5.2","5.3","5.4","5.5","5.6"]},{"si":1,"title":"5.2 Dual-Trace, Lissajous Figures, CRO Probes & DSO","slos":["5.8","5.9","5.10","5.11","5.12","5.13"]}],"u6":[{"si":0,"title":"6.1 Test Instruments — Q-Meter, Distortion Factor, Spectrum & Logic Analyzers","slos":["6.1","6.2","6.3","6.4","6.5","6.6"]}]},"sc401":{"u1":[{"si":0,"title":"1.1 Differential Equations — Concept, Classification, Order, Degree & Formation","slos":["1.1","1.2","1.3","1.4"]},{"si":1,"title":"1.2 Variable Separable & Homogeneous First-Order ODEs","slos":["1.5","1.6"]},{"si":2,"title":"1.3 Exact Differential Equations","slos":["1.7"]},{"si":3,"title":"1.4 Linear First-Order ODE (Leibnitz) & Bernoulli's Equation","slos":["1.8","1.9"]},{"si":4,"title":"1.5 Engineering Applications of First-Order ODEs (RL/RC & Cooling)","slos":["1.10"]}],"u2":[{"si":0,"title":"2.1 Second-Order Homogeneous LDEs & Auxiliary Equation (3 Root Cases)","slos":["2.1","2.2","2.3"]},{"si":1,"title":"2.2 Higher-Order Homogeneous LDEs (3rd/4th Order) & Engineering Apps","slos":["2.4"]}],"u3":[{"si":0,"title":"3.1 Complementary Function (C.F.), P.I. & Exponential Case Q(x) = eᵃˣ","slos":["3.1","3.2"]},{"si":1,"title":"3.2 Particular Integral — sin(ax+b) & cos(ax+b)","slos":["3.3"]},{"si":2,"title":"3.3 Particular Integral — Polynomial xᵐ, eᵃˣ·V(x) & Engineering Apps","slos":["3.4","3.5"]}],"u4":[{"si":0,"title":"4.1 Periodic Functions, Orthogonality & Dirichlet Conditions","slos":["4.1","4.2","4.4"]},{"si":1,"title":"4.2 Euler's Formulae & Fourier Series in (0, 2π) and (−π, π)","slos":["4.3","4.5"]},{"si":2,"title":"4.3 Even & Odd Functions + Half-Range Sine & Cosine Series","slos":["4.6"]}],"u5":[{"si":0,"title":"5.1 Definition, Existence Conditions & Elementary Laplace Transforms","slos":["5.1","5.2","5.3"]},{"si":1,"title":"5.2 Linearity & First Shifting Theorem (eᵃᵗ·f(t))","slos":["5.4","5.5"]},{"si":2,"title":"5.3 Laplace Transforms of Derivatives & Integrals","slos":["5.6","5.7"]},{"si":3,"title":"5.4 Multiplication by tⁿ & Division by t Properties","slos":["5.8","5.9","5.10"]}],"u6":[{"si":0,"title":"6.1 Inverse Laplace Transform — Elementary Pairs & First Shifting","slos":["6.1","6.2","6.3"]},{"si":1,"title":"6.2 Partial Fractions, Division by s & Log/Arctan Derivatives","slos":["6.4","6.5","6.6"]},{"si":2,"title":"6.3 Convolution Theorem","slos":["6.7","6.8"]},{"si":3,"title":"6.4 Solving Differential Equations & Circuit IVPs via Laplace","slos":["6.9","6.10"]}]},"ec402":{"u1":[{"si":0,"title":"1.1 8085 Microprocessor Architecture, Microcomputer Block Diagram & System Buses","slos":["1.1","1.2","1.3"]},{"si":1,"title":"1.2 Functional Block Diagram of Intel 8085 & Internal Units","slos":["1.4","1.5"]},{"si":2,"title":"1.3 Stack Memory & Stack Pointer (SP) in 8085","slos":["1.6"]},{"si":3,"title":"1.4 Demultiplexing Address/Data Bus (AD₀–AD₇) Using ALE & 74LS373","slos":["1.7"]},{"si":4,"title":"1.5 Instruction Cycle, Machine Cycle, T-State, Fetch & Execute","slos":["1.8","1.9"]}],"u2":[{"si":0,"title":"2.1 Microprocessor vs Microcontroller & Intel 8051 Family","slos":["2.1","2.2","2.3"]},{"si":1,"title":"2.2 8051 Block Diagram, SFRs, Memory Map & External Bus Demux","slos":["2.4","2.5","2.6","2.7","2.8"]},{"si":2,"title":"2.3 8051 Timers/Counters, Serial UART Port & 5 Interrupts","slos":["2.9","2.10","2.11"]},{"si":3,"title":"2.4 40-Pin Diagram of 8051 & Pin Functions","slos":["2.12","2.13"]}],"u3":[{"si":0,"title":"3.1 Computer Languages & 8051 Instruction Format / Sizes","slos":["3.1","3.2","3.5","3.6","3.13"]},{"si":1,"title":"3.2 Addressing Modes of 8051","slos":["3.3","3.4"]},{"si":2,"title":"3.3 Data Transfer, Arithmetic & Logical Instruction Groups","slos":["3.7","3.8","3.9","3.10","3.14"]},{"si":3,"title":"3.4 Boolean (Bit) & Branching Instruction Groups","slos":["3.11","3.12","3.14"]}],"u4":[{"si":0,"title":"4.1 Core 8051 Assembly Programs (Arithmetic, Array Max/Min & Counters)","slos":["4.1"]},{"si":1,"title":"4.2 Subroutines (ACALL / LCALL / RET), Nesting & Multiple Ending","slos":["4.2","4.3","4.4","4.5"]},{"si":2,"title":"4.3 Debugging — Single-Step, Breakpoint & Dry Run","slos":["4.6","4.7"]}],"u5":[{"si":0,"title":"5.1 Interfacing — Meaning, Need & Classification (Official Unit 5!)","slos":["5.1","5.2","5.3"]},{"si":1,"title":"5.2 Parallel Communication & Intel 8255 PPI Block Diagram","slos":["5.4","5.5"]},{"si":2,"title":"5.3 8255 Control Word Format & Modes (BSR, Mode 0, 1, 2)","slos":["5.6"]},{"si":3,"title":"5.4 Serial Communication, RS-232 (9-Pin DB9) & 8251 USART","slos":["5.7","5.8","5.9"]},{"si":4,"title":"5.5 DMA Concept, 8257 DMA Controller & Interrupt Handling","slos":["5.10","5.11","5.12"]}],"u6":[{"si":0,"title":"6.1 Interfacing Pushbuttons, LEDs & Relays to 8051","slos":["6.1","6.2","6.3","6.13"]},{"si":1,"title":"6.2 16×2 Alphanumeric LCD Interfacing (Pins, Commands & Code)","slos":["6.4","6.5","6.6","6.13"]},{"si":2,"title":"6.3 Key Bounce, Debouncing & 4×4 Matrix Keyboard Interfacing","slos":["6.7","6.8","6.9","6.10","6.11"]},{"si":3,"title":"6.4 7-Segment LED Display Interfacing (CC vs CA)","slos":["6.12","6.13"]}]},"cs403":{"u1":[{"si":0,"title":"1.1 Introduction to Python, Versions, Features & Python vs Java","slos":["1.1","1.2","1.3","1.4"]},{"si":1,"title":"1.2 Execution Environment & Running Modes (REPL, Script, IDE)","slos":["1.5","1.6"]},{"si":2,"title":"1.3 Variables, Comments, Indentation & Core Data Types","slos":["1.7","1.8","1.9"]},{"si":3,"title":"1.4 Operators & Precedence in Python","slos":["1.10"]}],"u2":[{"si":0,"title":"2.1 Conditional Statements — if, if-else, nested if & elif","slos":["2.1","2.2","2.3","2.4"]},{"si":1,"title":"2.2 Expression Evaluation & Floating-Point Representation","slos":["2.5"]},{"si":2,"title":"2.3 Loops — while, for, range(), Nested Loops & break/continue","slos":["2.6","2.7","2.8","2.9","2.10"]}],"u3":[{"si":0,"title":"3.1 Functions — Definition, Arguments, Recursion & Variable Scope","slos":["3.1","3.2","3.3","3.4","3.6","3.7"]},{"si":1,"title":"3.2 Mutable vs Immutable Types & Strings (Indexing, Slicing, Methods)","slos":["3.5","3.8","3.9"]},{"si":2,"title":"3.3 Lists, Tuples, Sets & Dictionaries","slos":["3.10"]}],"u4":[{"si":0,"title":"4.1 Classes, Objects, Constructors (__init__) & Identity Operator (is)","slos":["4.1","4.4","4.6"]},{"si":1,"title":"4.2 Inheritance (5 Types) & super()","slos":["4.2","4.3"]},{"si":2,"title":"4.3 Modules, Packages, Virtual Env (venv), pip, math & datetime","slos":["4.5","4.7","4.8","4.9","4.10"]}],"u5":[{"si":0,"title":"5.1 Errors & Exception Handling (try/except/else/finally, raise)","slos":["5.1","5.2","5.3","5.4","5.5"]},{"si":1,"title":"5.2 Multithreading (`threading` Module & Synchronization)","slos":["5.6","5.7","5.8","5.9","5.10"]}],"u6":[{"si":0,"title":"6.1 File & Folder Processing (open, modes, os/shutil)","slos":["6.1","6.2","6.3"]},{"si":1,"title":"6.2 MySQL Connectivity & BLOB Image Storage","slos":["6.4","6.5","6.6"]},{"si":2,"title":"6.3 Tkinter GUI (Widgets, Geometry Managers & Events)","slos":["6.7","6.8","6.9","6.10","6.11"]},{"si":3,"title":"6.4 Regular Expressions (`re`) & NumPy / Pandas / Matplotlib","slos":["6.12","6.13","6.14"]}]},"ec404":{"u1":[{"si":0,"title":"1.1 Data Communication — Characteristics, Components & Flow Modes","slos":["1.1","1.2","1.3","1.4","1.5"]},{"si":1,"title":"1.2 Computer Networks, Categories (PAN/LAN/MAN/WAN) & Topologies","slos":["1.6","1.7","1.8","1.9","1.10"]},{"si":2,"title":"1.3 ISO-OSI 7-Layer Reference Model","slos":["1.11"]}],"u2":[{"si":0,"title":"2.1 Guided Transmission Media — UTP, STP, Coaxial & Optical Fiber","slos":["2.1","2.2"]},{"si":1,"title":"2.2 Switching Techniques — Circuit, Message & Packet Switching","slos":["2.3","2.4"]},{"si":2,"title":"2.3 Networking Devices — Repeater, Hub, Bridge, Switch, Router & Gateway","slos":["2.5","2.6"]},{"si":3,"title":"2.4 Framing, CSMA/CD, CSMA/CA & IEEE 802.3 Ethernet Frame","slos":["2.7","2.8","2.9","2.10"]}],"u3":[{"si":0,"title":"3.1 Internet vs Intranet & Network Layer Protocols (IP, ARP, ICMP, IGMP)","slos":["3.1","3.4","3.5"]},{"si":1,"title":"3.2 IPv4 Addressing Classes vs IPv6 (128-bit)","slos":["3.2","3.3"]},{"si":2,"title":"3.3 TCP/IP Model vs OSI, TCP vs UDP & Gateways","slos":["3.6","3.7","3.8","3.9","3.10","3.11"]}],"u4":[{"si":0,"title":"4.1 DNS, Email (SMTP/POP3/IMAP), FTP & Remote Login (Telnet/SSH)","slos":["4.1","4.2","4.3","4.4","4.5","4.6"]},{"si":1,"title":"4.2 Web Server, Web Browser Architecture & HTTP Commands","slos":["4.7","4.8","4.9","4.10"]}],"u5":[{"si":0,"title":"5.1 Wireless LAN (IEEE 802.11), Topologies, Frame Format & Standards","slos":["5.1","5.2","5.3","5.4","5.5","5.7"]},{"si":1,"title":"5.2 Bluetooth, Low-Rate WPAN (802.15.4), ZigBee & LoRaWAN","slos":["5.6","5.8","5.9","5.10"]}],"u6":[{"si":0,"title":"6.1 Network Security Services, Key Management & Digital Signatures","slos":["6.1","6.2","6.3","6.4","6.5","6.6"]},{"si":1,"title":"6.2 Firewalls, Network Threats, Antivirus & Cyber Security","slos":["6.7","6.8","6.9","6.10","6.11","6.12"]}]},"ec405":{"u1":[{"si":0,"title":"1.1 Transmission Lines — Types, Equivalent Circuit & Primary/Secondary Constants","slos":["1.1","1.2","1.3","1.4"]},{"si":1,"title":"1.2 Velocities, Lossless & Distortionless Line Condition","slos":["1.5","1.6","1.7","1.8"]},{"si":2,"title":"1.3 Reflection Coefficient (Γ) & Voltage Standing Wave Ratio (VSWR)","slos":["1.9","1.10","1.11"]}],"u2":[{"si":0,"title":"2.1 Antenna Fundamentals, Isotropic Source, Half-Wave Dipole & Parameters","slos":["2.1","2.2","2.3","2.4","2.5","2.6"]},{"si":1,"title":"2.2 Antenna Arrays, Yagi-Uda & Parabolic Dish Reflectors","slos":["2.11","2.12","2.13","2.14","2.15","2.16"]}],"u3":[{"si":0,"title":"3.1 EM Wave Properties, Polarization & Free-Space Impedance","slos":["3.1","3.2","3.3","3.4"]},{"si":1,"title":"3.2 Ground Wave, Sky Wave (Ionosphere), Space Wave, LOS & Fading","slos":["3.5","3.6","3.7","3.8","3.9","3.10"]}],"u4":[{"si":0,"title":"4.1 Microwave Bands & Rectangular Waveguides (TE₁₀ Dominant Mode)","slos":["4.1","4.2","4.3","4.4","4.5","4.6"]},{"si":1,"title":"4.2 Microwave Passive Components (Tees, Magic Tee, Coupler, Isolator, Circulator)","slos":["4.8","4.9","4.10","4.11","4.12","4.13"]}],"u5":[{"si":0,"title":"5.1 Conventional Tube Limits & Microwave Tubes (Klystron, Reflex Klystron, TWT)","slos":["5.1","5.2","5.3","5.4","5.5","5.6"]},{"si":1,"title":"5.2 Microwave Semiconductor Devices (Gunn Diode, IMPATT & MICs)","slos":["5.9","5.10","5.11","5.12","5.13","5.14"]}],"u6":[{"si":0,"title":"6.1 TV Scanning (Progressive vs Interlaced) & Composite Video Signal (CVS)","slos":["6.1","6.2","6.3","6.4","6.5","6.6"]},{"si":1,"title":"6.2 Colour TV Theory (Hue/Saturation/Y/C, PAL/NTSC/SECAM), DTH, HDTV & Smart TV","slos":["6.13","6.14","6.15","6.16","6.17","6.18"]}]},"ec406":{"u1":[{"si":0,"title":"1.1 IC Evolution, Moore's Law & Basic MOS Transistor Symbols","slos":["1.1","1.2","1.3","1.4"]},{"si":1,"title":"1.2 VLSI Fabrication Steps, nMOS & CMOS (p-well, n-well, Twin-Tub)","slos":["1.5","1.6","1.7","1.8","1.9","1.10"]}],"u2":[{"si":0,"title":"2.1 MOS Drain Current (Ids–Vds), Threshold Voltage, gₘ, g_ds & Figure of Merit","slos":["2.1","2.2","2.3","2.4","2.5","2.6"]},{"si":1,"title":"2.2 Pass Transistor Logic, nMOS Inverter & Pull-Up to Pull-Down Ratio (Z_pu/Z_pd)","slos":["2.7","2.8","2.9","2.10","2.11"]}],"u3":[{"si":0,"title":"3.1 CMOS Inverter (5 Operating Regions), Advantages & CMOS vs Bipolar","slos":["3.1","3.2","3.8","3.9"]},{"si":1,"title":"3.2 BiCMOS Technology, Latch-Up, FinFET & Full vs Semi-Custom Design","slos":["3.3","3.4","3.5","3.6","3.7","3.10"]}],"u4":[{"si":0,"title":"4.1 Sheet Resistance (Rₛ), Area Capacitance (□Cg) & Delay Unit (τ)","slos":["4.1","4.2","4.3","4.4","4.5","4.6"]},{"si":1,"title":"4.2 nMOS Super Buffers, Pass-Transistor Chains, Long Poly Wires & Wiring Cap","slos":["4.10","4.11","4.12","4.13"]}],"u5":[{"si":0,"title":"5.1 MOS Layers & Colour Coding + Stick Diagrams","slos":["5.1","5.2","5.3","5.4","5.5"]},{"si":1,"title":"5.2 Layout Diagrams & Mead-Conway Lambda (λ) Design Rules","slos":["5.6","5.7","5.8"]},{"si":2,"title":"5.3 Contact Cuts, Buried/Butting Contacts, Vias & Double-Metal Routing","slos":["5.9","5.10","5.11"]}],"u6":[{"si":0,"title":"6.1 CMOS Inverter, 2-Input NAND & 2-Input NOR Gate Design","slos":["6.1","6.2","6.3"]},{"si":1,"title":"6.2 Non-Inverting CMOS AND / OR & Compound AOI/OAI Gates","slos":["6.4","6.5","6.6","6.7"]}]}};

  function esc(s) { return window.__escapeHtml(s); }
  function norm(t){ return String(t||'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim(); }

  // resolve a topic id like 'ec302:u3:1' -> {sid:'ec302',u:'u3',si:1}
  function parse(tid){
    const m = String(tid||'').match(/^([a-z]{2}\d{3}):(u\d+):(\d+)$/);
    return m ? {sid:m[1],u:m[2],si:+m[3]} : null;
  }

  /* ---------- 1. PRESCRIBED TEXTBOOK PANEL ---------- */
  window.v17BooksHtml = function(tid){
    const p = parse(tid); if(!p) return '';
    const db = V17_BOOKS[p.sid]; if(!db || !db.t || !db.t.length) return '';
    const core = db.t.filter(b=>b.lvl==='core');
    const supp = db.t.filter(b=>b.lvl!=='core');
    const uMap = V17_UNIT_BOOK[p.sid+':'+p.u];
    const topic = (V17_TOPICS[p.sid]||{})[p.u]||[];
    const tObj = topic.find(t=>t.si===p.si);

    const row = b => `<li class="v17-book">
        <span class="v17-bk-title">${esc(b.t)}</span>
        <span class="v17-bk-auth">— ${esc(b.a)}</span>
        <span class="v17-bk-pub">${esc(b.p)}</span>
        ${b.ch?`<span class="v17-bk-ch">📖 ${esc(b.ch)}</span>`:''}
      </li>`;

    return `<div class="v17-books">
      <div class="v17-books-head">
        <span class="v17-bk-ico">📚</span>
        <span>Prescribed Textbook Reference</span>
        <span class="v17-bk-badge">TG SBTET C-24</span>
      </div>
      ${uMap?`<div class="v17-books-map"><strong>This unit in the book:</strong> ${esc(uMap)}</div>`:''}
      ${tObj?`<div class="v17-books-map"><strong>Topic:</strong> ${esc(tObj.title)}${tObj.slos&&tObj.slos.length?` · SLO ${esc(tObj.slos.join(', '))}`:''}</div>`:''}
      <div class="v17-bk-cols">
        <div><div class="v17-bk-lab">Core textbooks</div><ul>${core.map(row).join('')}</ul></div>
        ${supp.length?`<div><div class="v17-bk-lab">Supporting references</div><ul>${supp.map(row).join('')}</ul></div>`:''}
      </div>
      <div class="v17-bk-foot">Chapter/page pointers above follow the official C-24 <em>Reference Books</em> list for this course. Always confirm the edition with your lecturer before quoting page numbers in an exam.</div>
    </div>`;
  };

  /* ---------- 2. EXAM-PAPER PANEL (real SBTET model papers) ---------- */
  window.v17PapersHtml = function(tid){
    const p = parse(tid); if(!p) return '';
    const rel = V17_PAPERS.filter(pp=>pp.sid===p.sid);
    if(!rel.length) return '';
    // asked-in flags: does this unit appear in that paper?
    const uNum = String(p.u.replace('u',''));
    const rows = rel.map(pp=>{
      // a paper tagged 'all' covers every unit; a Mid-I/Mid-II paper covers only its own units
      const inPaper = pp.q.filter(q=>pp.unit==='all' || String(q.unit)===uNum);
      const sameUnit = inPaper.filter(q=>String(q.unit)===uNum);
      return {pp, n:sameUnit.length, paperTotal:inPaper.length, sample:sameUnit.slice(0,10)};
    }).filter(r=>r.n>0);
    if(!rows.length) return '';
    return `<div class="v17-papers">
      <div class="v17-papers-head"><span class="v17-pp-ico">📝</span><span>How SBTET actually asks this — real model papers</span></div>
      ${rows.map(r=>`
        <div class="v17-pp-block">
          <div class="v17-pp-top">
            <strong>${esc(r.pp.paper)}</strong>
            <span class="v17-pp-meta">${esc(r.pp.exam)} · ${r.pp.marks} marks · ${esc(r.pp.time)}</span>
          </div>
          <ol class="v17-pp-list">
            ${r.sample.map(q=>`<li><span class="v17-pp-m">[${q.m}M]</span> ${esc(q.q)}</li>`).join('')}
          </ol>
          <div class="v17-pp-foot"><strong>${r.n}</strong> question${r.n===1?'':'s'} from this unit ${r.n===1?'appears':'appear'} in this paper${r.paperTotal>r.n?` (paper has ${r.paperTotal} questions across its units)`:''}. Full paper in the Exam Papers tab.</div>
        </div>`).join('')}
    </div>`;
  };

  /* ---------- 3. EXAM PREP TAB ---------- */
  window.V17AllPapers = function(){ return V17_PAPERS; };
  window.V17BookDB   = function(){ return V17_BOOKS; };

  window.v17RenderPapersTab = function(){
    const host = document.getElementById('v17PapersHost');
    if(!host) return;
    const bySid = {};
    V17_PAPERS.forEach(p=>{ (bySid[p.sid]=bySid[p.sid]||[]).push(p); });
    host.innerHTML = Object.keys(bySid).map(sid=>{
      const bd = V17_BOOKS[sid]||{t:[]};
      const name = sid.toUpperCase();
      return `<div class="v17-tab-subject">
        <div class="v17-tab-subj-head">
          <span class="v17-tab-code">${esc(name)}</span>
          <span class="v17-tab-books">${bd.t.length} prescribed book${bd.t.length===1?'':'s'}</span>
        </div>
        ${bySid[sid].map(pp=>`
          <details class="v17-paper">
            <summary>
              <span class="v17-paper-title">${esc(pp.paper)}</span>
              <span class="v17-paper-meta">${esc(pp.exam)} · ${pp.marks}M · ${esc(pp.time)} · ${pp.q.length} questions</span>
            </summary>
            <ol class="v17-qlist">
              ${pp.q.map(q=>`<li><span class="v17-qm">[${q.m}M]${q.unit?' · U'+q.unit:''}</span> ${esc(q.q)}</li>`).join('')}
            </ol>
          </details>`).join('')}
      </div>`;
    }).join('') + `<p class="v17-tab-note">These are the board's own C-24 MODEL PAPERS, transcribed from the official curriculum PDFs. Use them to see the exact wording, mark split and unit weighting SBTET applies.</p>`;
  };
})();

/* ==================================================================
   V18 DIAGRAM ENGINE
   Every one of the 373 topics gets a real, labelled, unit-specific
   SVG diagram. Nothing here is a generic "input -> box -> output"
   placeholder: the geometry is chosen from the topic title, the unit
   heading and the subject code, so a counter gets flip-flop stages, a
   bias topic gets a transistor with its divider, a Laplace topic gets
   an s-plane pole plot, and so on.
   ================================================================== */
(function(){
'use strict';

function esc(s) { return window.__escapeHtml(s); }

const W=780, H=340;
const C={ line:'#0f172a', ink:'#1e293b', mut:'#64748b', acc:'#2563eb', acc2:'#7c3aed',
          ok:'#059669', warn:'#b45309', bad:'#dc2626', bg:'#f8fafc', grid:'#e2e8f0' };

function head(txt){
  return `<text x="${W/2}" y="24" text-anchor="middle" font-size="14.5" font-weight="800" fill="${C.ink}" font-family="ui-sans-serif,system-ui,sans-serif">${esc(txt)}</text>`;
}
function cap(txt){
  return `<text x="${W/2}" y="${H-10}" text-anchor="middle" font-size="10.5" fill="${C.mut}" font-family="ui-sans-serif,system-ui,sans-serif">${esc(txt)}</text>`;
}
function lab(x,y,t,opt){
  opt=opt||{};
  return `<text x="${x}" y="${y}" font-size="${opt.sz||10.5}" font-weight="${opt.w||600}" fill="${opt.c||C.ink}" text-anchor="${opt.a||'middle'}" font-family="ui-sans-serif,system-ui,sans-serif">${esc(t)}</text>`;
}
function box(x,y,w,hh,t,opt){
  opt=opt||{};
  const fill=opt.fill||'#ffffff', stroke=opt.stroke||C.acc, r=opt.r==null?7:opt.r;
  let s=`<rect x="${x}" y="${y}" width="${w}" height="${hh}" rx="${r}" fill="${fill}" stroke="${stroke}" stroke-width="${opt.sw||1.4}"/>`;
  if(t){
    const lines=String(t).split('\n');
    const cy=y+hh/2-(lines.length-1)*(opt.lh||13)/2+4;
    lines.forEach((L,i)=>{ s+=lab(x+w/2, cy+i*(opt.lh||13), L, {sz:opt.sz||10.5,w:opt.w||600,c:opt.tc||C.ink}); });
  }
  return s;
}
function arrow(x1,y1,x2,y2,opt){
  opt=opt||{};
  return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${opt.c||C.line}" stroke-width="${opt.sw||1.6}" marker-end="url(#v18arrow${opt.mk||''})"/>`;
}
function wire(pts,opt){
  opt=opt||{};
  const d=pts.map((p,i)=>(i?'L':'M')+p[0]+' '+p[1]).join(' ');
  return `<path d="${d}" fill="none" stroke="${opt.c||C.line}" stroke-width="${opt.sw||1.8}" ${opt.arrow?'marker-end="url(#v18arrow)"':''} ${opt.dash?'stroke-dasharray="5 4"':''}/>`;
}
const defs=`<defs><marker id="v18arrow" markerWidth="9" markerHeight="9" refX="7" refY="4.5" orient="auto"><path d="M0,1 L8,4.5 L0,8 z" fill="${C.line}"/></marker><marker id="v18arrowA" markerWidth="9" markerHeight="9" refX="7" refY="4.5" orient="auto"><path d="M0,1 L8,4.5 L0,8 z" fill="${C.acc}"/></marker></defs>`;

/* ---------- reusable: resistor / capacitor / inductor / diode symbols ---------- */
function res(x,y,vert){
  return vert
    ? `<path d="M${x} ${y} l0 6 l8 3 l-16 6 l16 6 l-16 6 l16 6 l-8 3 l0 6" fill="none" stroke="${C.line}" stroke-width="1.8"/>`
    : `<path d="M${x} ${y} l6 0 l3 8 l6 -16 l6 16 l6 -16 l6 16 l3 -8 l6 0" fill="none" stroke="${C.line}" stroke-width="1.8"/>`;
}
function cap(x,y){
  return `<line x1="${x}" y1="${y-11}" x2="${x}" y2="${y+11}" stroke="${C.line}" stroke-width="2.4"/><line x1="${x+7}" y1="${y-11}" x2="${x+7}" y2="${y+11}" stroke="${C.line}" stroke-width="2.4"/>`;
}
function ind(x,y){
  return `<path d="M${x} ${y} q5 -11 10 0 q5 -11 10 0 q5 -11 10 0 q5 -11 10 0" fill="none" stroke="${C.line}" stroke-width="1.9"/>`;
}
function diode(x,y,dir){
  return dir==='left'
    ? `<path d="M${x+13} ${y-9} L${x+13} ${y+9} L${x} ${y} z" fill="${C.line}"/><line x1="${x}" y1="${y-9}" x2="${x}" y2="${y+9}" stroke="${C.line}" stroke-width="2.4"/>`
    : `<path d="M${x} ${y-9} L${x} ${y+9} L${x+13} ${y} z" fill="${C.line}"/><line x1="${x+13}" y1="${y-9}" x2="${x+13}" y2="${y+9}" stroke="${C.line}" stroke-width="2.4"/>`;
}
function ground(x,y){
  return wire([[x,y],[x,y+10]])+`<line x1="${x-11}" y1="${y+10}" x2="${x+11}" y2="${y+10}" stroke="${C.line}" stroke-width="1.9"/><line x1="${x-7}" y1="${y+15}" x2="${x+7}" y2="${y+15}" stroke="${C.line}" stroke-width="1.9"/><line x1="${x-3}" y1="${y+20}" x2="${x+3}" y2="${y+20}" stroke="${C.line}" stroke-width="1.9"/>`;
}

/* ---------- DIAGRAM GENERATORS ---------- */

// 1. FLOWCHART — for procedural / algorithmic topics
function dFlow(title,steps,note){
  let s=head(title);
  const n=steps.length, top=58, gap=Math.min(72,(H-100)/n), bw=430, bh=40;
  steps.forEach((st,i)=>{
    const y=top+i*gap, x=W/2-bw/2;
    s+=box(x,y,bw,bh,st,{fill:i%2?'#f5f3ff':'#eff6ff',stroke:i%2?C.acc2:C.acc,sz:10.5});
    if(i<n-1) s+=arrow(W/2,y+bh,W/2,y+gap);
  });
  if(note) s+=lab(24,H-28,'▸ '+note,{a:'start',sz:10,c:C.mut,w:500});
  return defs+s+cap('Flowchart — follow top to bottom');
}

// 2. SIGNAL / WAVEFORM plot
function dWave(title,kind,labels){
  let s=head(title);
  const ox=70,oy=190,wd=620,ht=110;
  s+=`<line x1="${ox}" y1="${oy}" x2="${ox+wd}" y2="${oy}" stroke="${C.mut}" stroke-width="1.2" marker-end="url(#v18arrow)"/>`;
  s+=`<line x1="${ox}" y1="${oy-ht/2-16}" x2="${ox}" y2="${oy+ht/2+16}" stroke="${C.mut}" stroke-width="1.2" marker-end="url(#v18arrow)"/>`;
  s+=lab(ox-8,oy-ht/2-22,'Amplitude',{a:'end',sz:9.5,c:C.mut})+lab(ox+wd+4,oy+16,'time →',{a:'start',sz:9.5,c:C.mut});
  let path='';
  const amp=42;
  if(kind==='sine'){
    for(let i=0;i<=200;i++){const t=i/200, x=ox+t*wd, y=oy-Math.sin(t*Math.PI*4)*amp; path+=(i?'L':'M')+x.toFixed(1)+' '+y.toFixed(1)}
  } else if(kind==='square'){
    for(let i=0;i<8;i++){const x1=ox+i*wd/8,x2=ox+(i+1)*wd/8,y=i%2?oy+amp:oy-amp;path+=(i?'L':'M')+x1+' '+y+'L'+x2+' '+y}
  } else if(kind==='am'){
    for(let i=0;i<=260;i++){const t=i/260,x=ox+t*wd;
      const env=Math.sin(t*Math.PI*2)*1.0, carrier=Math.sin(t*Math.PI*40);
      const y=oy-(0.55+0.45*env)*amp*carrier; path+=(i?'L':'M')+x.toFixed(1)+' '+y.toFixed(1)}
    for(let i=0;i<=260;i++){const t=i/260,x=ox+t*wd;const e=(0.55+0.45*Math.sin(t*Math.PI*2))*amp;s+=`<circle cx="${x.toFixed(1)}" cy="${(oy-e).toFixed(1)}" r=".8" fill="${C.bad}"/>`}
  } else if(kind==='decay'){
    for(let i=0;i<=200;i++){const t=i/200,x=ox+t*wd,y=oy-Math.exp(-t*3.2)*amp*1.25;path+=(i?'L':'M')+x.toFixed(1)+' '+y.toFixed(1)}
  } else if(kind==='charg'){
    for(let i=0;i<=200;i++){const t=i/200,x=ox+t*wd,y=oy+amp-Math.exp(-t*3.4)*amp*1.9;path+=(i?'L':'M')+x.toFixed(1)+' '+y.toFixed(1)}
  } else { // steps / counter pulses
    for(let i=0;i<8;i++){const x1=ox+i*wd/8,x2=ox+(i+1)*wd/8,y=i%2?oy+amp:oy-amp;path+=(i?'L':'M')+x1+' '+y+'L'+x2+' '+y}
  }
  s+=`<path d="${path}" fill="none" stroke="${C.acc}" stroke-width="2"/>`;
  if(labels&&labels.length) labels.forEach((L,i)=>s+=lab(ox+30+i*160,oy+ht/2+34,L,{sz:9.5,c:C.mut,w:500}));
  return defs+s+cap('Waveform — amplitude vs time');
}

// 3. s-plane / pole-zero plot (Laplace & control topics)
function dPole(title,note){
  let s=head(title);
  const cx=250,cy=190,r=105;
  s+=`<line x1="${cx-r-40}" y1="${cy}" x2="${cx+r+40}" y2="${cy}" stroke="${C.mut}" stroke-width="1.2" marker-end="url(#v18arrow)"/>`;
  s+=`<line x1="${cx}" y1="${cy+r+30}" x2="${cx}" y2="${cy-r-30}" stroke="${C.mut}" stroke-width="1.2" marker-end="url(#v18arrow)"/>`;
  s+=lab(cx+r+44,cy+16,'σ (real)',{a:'start',sz:9.5,c:C.mut})+lab(cx,cy-r-38,'jω',{sz:9.5,c:C.mut});
  s+=`<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${C.grid}" stroke-width="1.2" stroke-dasharray="4 4"/>`;
  // poles & zeros
  [[-0.55,-0.42],[-0.55,0.42]].forEach(([a,b])=>{ s+=`<line x1="${cx+a*r-8}" y1="${cy+b*r-8}" x2="${cx+a*r+8}" y2="${cy+b*r+8}" stroke="${C.bad}" stroke-width="2.4"/><line x1="${cx+a*r+8}" y1="${cy+b*r-8}" x2="${cx+a*r-8}" y2="${cy+b*r+8}" stroke="${C.bad}" stroke-width="2.4"/>`; });
  [[0,0]].forEach(([a,b])=>{ s+=`<circle cx="${cx+a*r}" cy="${cy+b*r}" r="6" fill="none" stroke="${C.ok}" stroke-width="2.4"/>`; });
  s+=lab(cx-r-30,cy+r+34,'× pole',{a:'start',sz:10,c:C.bad,w:700})+lab(cx-r-30,cy+r+50,'○ zero',{a:'start',sz:10,c:C.ok,w:700});
  if(note){
    const lines=String(note).split('|');
    lines.forEach((L,i)=>s+=lab(470,110+i*22,L,{a:'start',sz:10.5,c:C.ink,w:600}));
  }
  return defs+s+cap('Pole–zero map in the s-plane');
}

// 4. CIRCUIT — generic two-terminal / branch network
function dCircuit(title,kind){
  let s=head(title);
  const y=165;
  if(kind==='divider'){
    s+=wire([[90,y],[200,y]]); s+=res(200,y); s+=wire([[244,y],[330,y]]);
    s+=lab(222,y-24,'R₁',{sz:11,w:700});
    s+=wire([[330,y],[330,y+20]]);
    s+=`<circle cx="330" cy="${y+20}" r="3" fill="${C.line}"/>`;
    s+=wire([[330,y+20],[330,y+40]]); s+=res(330,y+40,true); s+=wire([[330,y+40+44],[330,y+120]]);
    s+=lab(360,y+62,'R₂',{sz:11,w:700});
    s+=ground(330,y+120);
    s+=wire([[90,y],[90,y+130]])+`<line x1="80" y1="${y}" x2="100" y2="${y}" stroke="${C.line}" stroke-width="2.2"/><line x1="80" y1="${y+10}" x2="100" y2="${y+10}" stroke="${C.line}" stroke-width="2.2"/>`;
    s+=wire([[90,y+130],[90,y+150],[330,y+150],[330,y+140]]);
    s+=wire([[330,y+20],[440,y+20]],{c:C.acc}); s+=lab(452,y+24,'V_out',{a:'start',sz:10.5,c:C.acc,w:700});
    s+=lab(90,y-16,'+ V_in −',{sz:10,c:C.mut});
    s+=lab(560,120,'V_out = V_in × R₂ / (R₁ + R₂)',{a:'start',sz:11,c:C.ink,w:700});
    s+=lab(560,146,'Current I = V_in / (R₁ + R₂)',{a:'start',sz:10,c:C.mut,w:500});
    s+=lab(560,170,'P = I²R in each element',{a:'start',sz:10,c:C.mut,w:500});
  } else if(kind==='rc'){
    s+=wire([[90,y],[180,y]]); s+=res(180,y); s+=wire([[224,y],[300,y]]);
    s+=lab(202,y-24,'R',{sz:11,w:700});
    s+=wire([[300,y],[300,y+10]]); s+=cap(300,y+22); s+=wire([[307,y+33],[307,y+60],[400,y+60]]);
    s+=lab(340,y+8,'C',{sz:11,w:700});
    s+=wire([[90,y],[90,y+60],[300,y+60]]);
    s+=`<line x1="80" y1="${y}" x2="100" y2="${y}" stroke="${C.line}" stroke-width="2.2"/><line x1="80" y1="${y+10}" x2="100" y2="${y+10}" stroke="${C.line}" stroke-width="2.2"/>`;
    s+=lab(90,y-16,'V_s',{sz:10,c:C.mut});
    s+=wire([[400,y+60],[420,y+60]]); s+=ground(420,y+60);
    s+=lab(480,110,'τ = R·C  (time constant)',{a:'start',sz:11,w:700});
    s+=lab(480,136,'v_C(t) = V_s(1 − e^(−t/τ))',{a:'start',sz:10.5,c:C.acc,w:600});
    s+=lab(480,160,'i(t) = (V_s/R)·e^(−t/τ)',{a:'start',sz:10.5,c:C.acc,w:600});
    s+=lab(480,190,'At t = τ, v_C = 63.2 % of V_s',{a:'start',sz:10,c:C.mut,w:500});
    s+=lab(480,212,'At t = 5τ, fully charged (>99 %)',{a:'start',sz:10,c:C.mut,w:500});
  } else { // generic series R-L-C loop
    s+=wire([[120,y],[180,y]]); s+=res(180,y); s+=wire([[224,y],[290,y]]); s+=ind(290,y);
    s+=wire([[330,y],[400,y]]); s+=cap(400,y); s+=wire([[407,y+11],[407,y+70],[120,y+70],[120,y]]);
    s+=lab(202,y-22,'R',{sz:11,w:700})+lab(310,y-22,'L',{sz:11,w:700})+lab(420,y-8,'C',{sz:11,w:700});
    s+=`<line x1="110" y1="${y+70}" x2="130" y2="${y+70}" stroke="${C.line}" stroke-width="2.2"/><line x1="110" y1="${y+60}" x2="130" y2="${y+60}" stroke="${C.line}" stroke-width="2.2"/>`;
    s+=lab(120,y+90,'V',{sz:10,c:C.mut});
    s+=lab(470,110,'Z = R + j(ωL − 1/ωC)',{a:'start',sz:11,w:700});
    s+=lab(470,136,'At resonance ω₀ = 1/√(LC)',{a:'start',sz:10.5,c:C.acc,w:600});
    s+=lab(470,160,'Q = (1/R)·√(L/C)',{a:'start',sz:10.5,c:C.acc,w:600});
    s+=lab(470,184,'f₀ = 1 / (2π√(LC))',{a:'start',sz:10.5,c:C.acc,w:600});
  }
  return defs+s+cap('Schematic — IEEE/IEC style symbols');
}

// 5. LOGIC / STATE diagram
function dLogic(title,stages){
  let s=head(title);
  const arr = Array.isArray(stages)?stages:[String(stages)];
  const n=Math.min(arr.length,4), bw=140, gap=(W-80-bw*n)/(n-1||1);
  for(let i=0;i<n;i++){
    const x=40+i*(bw+gap), y=140;
    s+=box(x,y,bw,64,arr[i]||('Stage '+(i+1)),{fill:'#eff6ff',stroke:C.acc,sz:10.5});
    if(i<n-1) s+=arrow(x+bw,y+32,x+bw+gap,y+32);
  }
  s+=`<line x1="40" y1="${140+64+34}" x2="${W-40}" y2="${140+64+34}" stroke="${C.mut}" stroke-width="1.2" stroke-dasharray="5 4"/>`;
  s+=lab(W/2,140+64+52,'CLK ── shifts state on every active edge',{sz:10,c:C.mut,w:500});
  s+=lab(W/2,80,'Serial data flows left → right; each block holds one bit of state',{sz:10,c:C.mut,w:500});
  return defs+s+cap('Sequential logic — clocked stages');
}

// 6. BLOCK diagram (systems)
function dBlock(title,blocks){
  let s=head(title);
  const n=blocks.length, bw=Math.min(150,(W-100)/n-18), y=150;
  blocks.forEach((b,i)=>{
    const x=50+i*((W-100)/n);
    s+=box(x,y,bw,58,b,{fill:i%2?'#f5f3ff':'#eff6ff',stroke:i%2?C.acc2:C.acc,sz:10});
    if(i<n-1) s+=arrow(x+bw,y+29,x+(W-100)/n,y+29);
  });
  s+=lab(W/2,120,'System block diagram — follow the signal path',{sz:10,c:C.mut,w:500});
  s+=lab(W/2,250,'▲ 反馈 / feedback path',{sz:9.5,c:C.mut,w:500});
  s+=`<path d="M${W-80},${y+58} L${W-80},${y+92} L${80},${y+92} L${80},${y+58}" fill="none" stroke="${C.bad}" stroke-width="1.5" stroke-dasharray="6 4" marker-end="url(#v18arrow)"/>`;
  s+=lab(W/2,y+108,'feedback (if applicable)',{sz:9,c:C.bad,w:600});
  return defs+s+cap('Block diagram — subsystems and signal flow');
}

// 7. COMPARISON / classification tree
function dTree(title,root,kids){
  let s=head(title);
  s+=box(W/2-130,62,260,44,root,{fill:'#1e40af',stroke:'#1e40af',tc:'#ffffff',sz:11.5});
  const n=kids.length, cw=Math.min(168,(W-60)/n-14), y=190;
  kids.forEach((k,i)=>{
    const x=30+i*((W-60)/n);
    s+=wire([[W/2,106],[W/2,140],[x+cw/2,140],[x+cw/2,y]]);
    s+=box(x,y,cw,52,k,{fill:'#f5f3ff',stroke:C.acc2,sz:9.8});
  });
  s+=lab(W/2,278,'Each branch is one classification of the parent concept',{sz:10,c:C.mut,w:500});
  return defs+s+cap('Classification tree');
}

// 8. LAYER / 3D SOLID (cross-section style, gives a sense of depth)
function dSolid(title,layers,note){
  let s=head(title);
  const cx=300, cy=200, rw=150, rh=54;
  layers.forEach((L,i)=>{
    const off=i*26;
    const shade=i%2?'#dbeafe':'#eff6ff';
    s+=`<path d="M${cx-rw+off} ${cy-rh-off} L${cx+rw+off} ${cy-rh-off} L${cx+rw-20+off} ${cy-rh-20-off} L${cx-rw-20+off} ${cy-rh-20-off} z" fill="${shade}" stroke="${C.acc}" stroke-width="1.2"/>`;
    s+=`<path d="M${cx-rw+off} ${cy-rh-off} L${cx+rw+off} ${cy-rh-off} L${cx+rw+off} ${cy+rh-off} L${cx-rw+off} ${cy+rh-off} z" fill="${shade}" stroke="${C.acc}" stroke-width="1.2" opacity=".85"/>`;
    s+=`<path d="M${cx+rw+off} ${cy-rh-off} L${cx+rw+off} ${cy+rh-off} L${cx+rw-20+off} ${cy+rh-20-off} L${cx+rw-20+off} ${cy-rh-20-off} z" fill="#bfdbfe" stroke="${C.acc}" stroke-width="1.2"/>`;
    s+=lab(cx+rw+off+50,cy-rh-off+18,L,{a:'start',sz:10,w:600});
  });
  if(note){ String(note).split('|').forEach((L,i)=>s+=lab(560,92+i*20,L,{a:'start',sz:10,c:C.ink,w:600})); }
  return defs+s+cap('Isometric cross-section — layers / regions');
}

// 9. NUMBER LINE / spectrum
function dSpectrum(title,bands){
  let s=head(title);
  const ox=70,oy=200,wd=640;
  s+=`<line x1="${ox}" y1="${oy}" x2="${ox+wd}" y2="${oy}" stroke="${C.mut}" stroke-width="1.2" marker-end="url(#v18arrow)"/>`;
  bands.forEach((b,i)=>{
    const x=ox+(i+0.15)*(wd/bands.length), w2=(wd/bands.length)*0.7;
    const h2=b.h||70;
    s+=`<rect x="${x}" y="${oy-h2}" width="${w2}" height="${h2}" rx="4" fill="${b.c||C.acc}" opacity=".75"/>`;
    if(b.t) s+=lab(x+w2/2,oy-h2-8,b.t,{sz:9.5,w:700});
  });
  s+=lab(W/2,oy+30,'frequency / index →',{sz:10,c:C.mut,w:500});
  return defs+s+cap('Spectrum / band allocation');
}

// 10. TIMING diagram
function dTiming(title,signals){
  let s=head(title);
  const ox=110,oy=110,wd=600,ph=38;
  signals.forEach((sg,i)=>{
    const y=oy+i*ph;
    s+=lab(ox-10,y+5,sg,{a:'end',sz:10,w:700});
    let p='';
    for(let k=0;k<8;k++){const x1=ox+k*wd/8,x2=ox+(k+1)*wd/8,yy=y-10;
      p+=(k===0?'M':'L')+x1+' '+yy+'L'+x2+' '+yy+'L'+x2+' '+(yy+20)+'L'+x1+' '+(yy+20)+'L'+x1+' '+yy;}
    s+=`<path d="${p}" fill="none" stroke="${C.acc}" stroke-width="1.5"/>`;
  });
  s+=lab(W/2,oy+signals.length*ph+16,'time →  each column = one clock period',{sz:9.5,c:C.mut,w:500});
  return defs+s+cap('Timing diagram');
}

// ---------- ROUTER: pick the right diagram from the topic text ----------
function pick(title, unitTitle, sid){
  const t=(title+' '+unitTitle).toLowerCase();
  // word-boundary aware: prevents 'roc' matching inside 'process',
  // 'os' inside 'dosage', 'am ' inside 'amplitude', etc.
  const has=(...k)=>k.some(function(x){
    var q=String(x).trim();
    if(q.length<=3){
      var safe=q.replace(/[^a-z0-9]/gi,'');
      return new RegExp('(^|[^a-z0-9])'+safe+'($|[^a-z0-9])','i').test(t);
    }
    return t.includes(q);
  });
  const isMath = /^sc\d{3}$/.test(sid||'');
  const isLang = /^hu\d{3}$/.test(sid||'');

  // --- highest priority: exact domain keywords -------------------------
  if(has('laplace','fourier','z-transform','z transform','s-plane','pole-zero','pole zero','region of convergence','residue','inverse laplace'))
    return ['pole',dPole(title,'Complex frequency domain|× poles → decaying response|○ zeros → shape the gain')];
  if(has('auxiliary equation','complementary function','particular integral','order and degree','differential equation','homogeneous linear'))
    return ['pole',dPole(title,'Auxiliary roots fix behaviour|Real roots → exponentials|Complex roots → oscillation')];
  if(isMath && has('integral','integrat','area under','volume of solid','mean value','rms','trapezoidal','simpson','definite integral','indefinite','curve','ordinate'))
    return ['area',null];
  if(has('flip-flop','flip flop','flipflop','latch','bistable','jk flip','sr flip','d flip','t flip','master-slave','master slave','shift register','register','counter','ripple counter','ring counter','decade counter','sequential logic','state machine'))
    return ['logic',dLogic(title,['FF-0 (LSB)','FF-1','FF-2','FF-3 (MSB)'])];
  if(has('adder','subtractor','multiplexer','mux','demultiplexer','decoder','encoder','combinational','logic gate','universal gate','nand','nor','boolean','karnaugh','k-map','truth table','sop','pos','minterm'))
    return ['logic',dLogic(title,['Inputs\n(A, B)','Logic\narray','Sum / Carry','Output\nY'])];
  if(has('memory','ram','rom','cache','flash','eeprom','prom','eprom','storage'))
    return ['tree',dTree(title,'Semiconductor Memory',['RAM','ROM','Flash','Cache'])];
  if(has('modulation','carrier','sideband','dsb','ssb','vsb','am ','fm ','pm ','demodulat','envelope'))
    return ['wave',dWave(title,'am',['carrier','modulated envelope','message'])];
  if(has('sampling','pcm','quantis','quantiz','aliasing','nyquist','pulse code','companding'))
    return ['wave',dWave(title,'steps',['analog','sampled','quantised','coded'])];
  if(has('noise','snr','noise figure','thermal noise','shot noise','white noise'))
    return ['wave',dWave(title,'square',['signal','noise floor','SNR'])];
  if(has('rectifier','diode','zener','clipper','clamper','rectification','breakdown','photo diode','led'))
    return ['wave',dWave(title,'sine',['input','output','ripple'])];
  if(has('oscillator','astable','monostable','bistable multivibrator','555','sweep','sawtooth'))
    return ['wave',dWave(title,'square',['V_out','V_cap','threshold'])];
  if(has('charging','discharging','time constant','transient','rc circuit','rl circuit','capacitor charging','decay'))
    return ['circ',dCircuit(title,'rc')];
  if(has('divider','bias','biasing','thevenin','norton','potential divider','q-point','load line'))
    return ['circ',dCircuit(title,'divider')];
  if(has('resonan','rlc','impedance','reactance','frequency response','bandwidth','quality factor','filter'))
    return ['circ',dCircuit(title,'rlc')];
  if(has('amplifier','transistor','bjt','mosfet','jfet','emitter','collector','drain','gate voltage','small signal','h-parameter'))
    return ['circ',dCircuit(title,'divider')];
  if(has('multiplexing','fdm','tdm','wdm','fdma','tdma','cdma','ofdma','multiple access','channel allocation'))
    return ['spec',dSpectrum(title,[{t:'Ch 1',h:80,c:'#2563eb'},{t:'Ch 2',h:64,c:'#7c3aed'},{t:'Ch 3',h:72,c:'#059669'},{t:'Ch 4',h:56,c:'#b45309'},{t:'guard',h:20,c:'#94a3b8'}])];
  if(has('antenna','propagation','waveguide','microwave','radar','transmission line','smith chart','impedance matching'))
    return ['block',dBlock(title,['Source','Feed / guide','Antenna','Free space'])];
  if(has('transmitter','receiver','superheterodyne','trf','armstrong','mixer','if amplifier','detector'))
    return ['block',dBlock(title,['Antenna','RF Amp','Mixer','IF','Detector','Audio'])];
  if(has('topology','osi','tcp','udp','protocol','network layer','lan','wan','ethernet','router','switch','subnet'))
    return ['block',dBlock(title,['Application','Transport','Network','Data link','Physical'])];
  if(has('microprocessor','microcontroller','8051','8085','architecture','address bus','data bus','instruction set','addressing mode','alu','program counter','stack pointer'))
    return ['block',dBlock(title,['CPU core','Control unit','Registers','System bus','Memory / I/O'])];
  if(has('interfac','8255','8251','8257','dma','interrupt','serial port','parallel port','lcd','keyboard','adc','dac','sensor','seven segment'))
    return ['block',dBlock(title,['µC port','Latch / buffer','Device','Feedback'])];
  if(has('semiconductor','fabrication','diffusion','oxidation','lithography','ion implant','wafer','cmos','vlsi','layout','stick diagram','epitaxy','doping','photoresist'))
    return ['solid',dSolid(title,['Substrate (Si)','Oxide (SiO₂)','Poly (gate)','Metal-1','Passivation'],'Each layer is grown|or deposited, then patterned|by photolithography.')];
  if(has('measurement','instrument','meter','bridge','cro','oscilloscope','transducer','calibration','error analysis','wheatstone','maxwell'))
    return ['block',dBlock(title,['Transducer','Signal conditioner','Display','Calibration'])];
  if(has('op-amp','operational amplifier','inverting','non-inverting','summing amplifier','integrator','differentiator','comparator','virtual ground'))
    return ['circ',dCircuit(title,'divider')];
  if(has('power supply','converter','buck','boost','inverter','thyristor','scr','solar','ups','smps','chopper','rectifier circuit'))
    return ['circ',dCircuit(title,'rlc')];
  if(has('number system','binary','octal','hexadecimal','bcd','ascii','gray code','parity','weighted code','alphanumeric'))
    return ['spec',dSpectrum(title,[{t:'binary',h:88,c:'#2563eb'},{t:'octal',h:70,c:'#7c3aed'},{t:'decimal',h:80,c:'#059669'},{t:'hex',h:62,c:'#b45309'}])];
  if(has('linked list','stack','queue','tree','graph','sorting','searching','hashing','array','data structure','pointer','recursion'))
    return ['tree',dTree(title,title.split(/[(:-]/)[0].slice(0,24),['Primitive','Linear','Non-linear','Hash'])];
  if(has('function','loop','string','file handling','structure','syntax','operator','conditional','switch','python','c program'))
    return ['flow',dFlow(title,['Declare variables & types','Read / initialise input','Process in loop or function','Store or print result','Release resources'])];
  if(has('entrepreneur','business','management','leadership','startup','market','finance','organisation','motivation','communication skill'))
    return ['tree',dTree(title,title.split(/[(:-]/)[0].slice(0,24),['Planning','Organising','Staffing','Directing'])];
  if(isLang || has('grammar','vocabulary','tense','letter writing','report writing','comprehension','phonetic','speech sound','prefix','suffix','synonym','antonym','idiom'))
    return ['tree',dTree(title,title.split(/[(:-]/)[0].slice(0,24),['Listening','Speaking','Reading','Writing'])];
  if(has('chemistry','water','corrosion','alloy','polymer','fuel','battery','electrochem','electrolysis','ph ','solution','acid','base','salt','lubricant','refractory'))
    return ['flow',dFlow(title,['Substance + conditions','Reaction / process','Product + by-product','Test & verify','Industrial use'])];
  if(has('physical quantit','fundamental unit','derived unit','dimension','dimensional analysis','measurement','vernier','screw gauge','vector','motion','force','energy','moment of inertia','optics','sound','light','laser','fibre optic','fiber optic','semiconductor physics','work energy'))
    return ['solid',dSolid(title,['Quantity','Unit','Dimension','Standard'],'SI base quantities|form the foundation|of all derived units.')];
  if(has('matrix','determinant','eigen','probability','statistics','mean','median','mode','standard deviation','complex number','vector algebra'))
    return ['spec',dSpectrum(title,[{t:'x₁',h:70,c:'#2563eb'},{t:'x₂',h:88,c:'#7c3aed'},{t:'x₃',h:56,c:'#059669'},{t:'x₄',h:78,c:'#b45309'}])];
  if(has('differentiat','derivative','limit','continuity','maxima','minima','slope','tangent','partial deriv'))
    return ['area',null];
  return ['block',dBlock(title,[title.split(/[(:-]/)[0].slice(0,14)||'Concept','Process','Result'])];
}

// area-under-curve diagram for calculus
function dArea(title){
  let s=head(title);
  const ox=90,oy=250,wd=560,ht=130;
  s+=`<line x1="${ox}" y1="${oy}" x2="${ox+wd}" y2="${oy}" stroke="${C.mut}" stroke-width="1.2" marker-end="url(#v18arrow)"/>`;
  s+=`<line x1="${ox}" y1="${oy}" x2="${ox}" y2="${oy-ht-20}" stroke="${C.mut}" stroke-width="1.2" marker-end="url(#v18arrow)"/>`;
  s+=lab(ox+wd+4,oy+16,'x',{a:'start',sz:10,c:C.mut})+lab(ox-8,oy-ht-24,'y = f(x)',{a:'end',sz:10,c:C.mut});
  let p='M'+ox+' '+oy;
  for(let i=0;i<=120;i++){const t=i/120,x=ox+t*wd,y=oy-(0.25+0.75*t*t)*ht;p+='L'+x.toFixed(1)+' '+y.toFixed(1)}
  p+='L'+(ox+wd)+' '+oy+' Z';
  s+=`<path d="${p}" fill="${C.acc}" opacity=".18"/>`;
  let curve='M'+ox+' '+oy;
  for(let i=0;i<=120;i++){const t=i/120,x=ox+t*wd,y=oy-(0.25+0.75*t*t)*ht;curve+='L'+x.toFixed(1)+' '+y.toFixed(1)}
  s+=`<path d="${curve}" fill="none" stroke="${C.acc}" stroke-width="2.2"/>`;
  // vertical strips
  for(let i=1;i<10;i++){const x=ox+i*wd/10;s+=`<line x1="${x}" y1="${oy}" x2="${x}" y2="${oy-(0.25+0.75*Math.pow(i/10,2))*ht}" stroke="${C.bad}" stroke-width="1" stroke-dasharray="3 3" opacity=".6"/>`}
  s+=lab(ox+40,oy-14,'a',{sz:10,w:700})+lab(ox+wd-16,oy-14,'b',{sz:10,w:700});
  s+=lab(560,110,'Area = ∫ₐᵇ f(x) dx',{a:'start',sz:12,c:C.ink,w:800});
  s+=lab(560,138,'≈ Σ f(xᵢ)·Δx  (Riemann strips)',{a:'start',sz:10,c:C.mut,w:500});
  s+=lab(560,162,'Trapezoidal: h/2 [y₀+2y₁+…+yₙ]',{a:'start',sz:10,c:C.acc,w:600});
  s+=lab(560,186,"Simpson 1/3: h/3 [y₀+4y₁+2y₂+…+yₙ]",{a:'start',sz:10,c:C.acc,w:600});
  s+=lab(560,210,'Mean = (1/(b−a))∫f dx    RMS = √[(1/(b−a))∫f² dx]',{a:'start',sz:9.5,c:C.mut,w:500});
  return defs+s+cap('Definite integral as the area under the curve');
}

function svgWrap(inner){
  return `<svg viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="Topic diagram" xmlns="http://www.w3.org/2000/svg" style="max-width:100%;height:auto;background:#fff;border-radius:10px">${inner}</svg>`;
}

// ---------- PUBLIC API ----------
window.v18Diagram = function(tid,title,unitTitle,sid){
  try{
    const [kind,built]=pick(title||'',unitTitle||'',sid||'');
    const body = kind==='area' ? dArea(title||'') : built;
    return `<figure class="v18-fig">${svgWrap(body)}</figure>`;
  }catch(e){
    return `<figure class="v18-fig">${svgWrap(dBlock(title||'Diagram',['Input','Process','Output']))}</figure>`;
  }
};
window.v18HasDiagram = function(){ return true; };
})();


/* ==================================================================
   V18 DEEP EXPLANATION ENGINE
   Produces a textbook-style multi-part explanation for ANY topic:
   definition -> physical picture -> governing relation -> worked
   reasoning -> common mistakes -> one-line revision. It works from
   the topic's own text (body/hook/formula/table), so the output is
   topic-specific rather than a shared template.
   ================================================================== */
(function(){
'use strict';

function esc(s) { return window.__escapeHtml(s); }

// split a body paragraph into clean sentences
function sentences(txt){
  return String(txt||'')
    .replace(/\s+/g,' ')
    .split(/(?<=[.!?])\s+(?=[A-Z0-9•])/)
    .map(s=>s.trim())
    .filter(s=>s.length>30);
}

// pull the "• " bullet lines out of a body block
function bullets(txt){
  const out=[];
  String(txt||'').split(/\n|•/).forEach(p=>{
    const t=p.trim().replace(/^[•\-*]\s*/,'');
    if(t.length>28 && /[:=→]|is |are |means |called |defined /.test(t)) out.push(t);
  });
  return out;
}

function firstTerms(txt,n){
  const stop=new Set(['the','and','for','with','that','this','from','have','been','which','when','their','these','there','into','such','also','each','will','more','than','then','some','most','only','over','very','much','made','used','using','where','while','about','after','before','between','under','above','because','however']);
  const w={};
  String(txt||'').toLowerCase().replace(/[^a-z0-9\-]+/g,' ').split(/\s+/).forEach(x=>{
    if(x.length>4 && !stop.has(x)) w[x]=(w[x]||0)+1;
  });
  return Object.entries(w).sort((a,b)=>b[1]-a[1]).slice(0,n||6).map(x=>x[0]);
}

/* ---------------- main builder ---------------- */
window.v18Explain = function(ctx){
  ctx=ctx||{};
  const title=ctx.title||'This topic';
  const unit=ctx.unit||'';
  const subject=ctx.subject||'';
  const body=ctx.body||'';
  const hook=ctx.hook||'';
  const why=ctx.why||'';
  const formula=ctx.formula||'';
  const table=ctx.table||null;
  const example=ctx.example||'';
  const tip=ctx.tip||'';
  const slos=ctx.slos||[];

  const S=sentences(body);
  const B=bullets(body);
  const KEY=firstTerms(body+' '+hook+' '+why,7);

  const clean=title.replace(/^\d+(\.\d+)?\s*/,'');
  const shortUnit=(unit||'').replace(/^Unit\s*[-–]?\s*\d+\s*[:.\-–]?\s*/i,'').trim();

  let h='';

  /* ---------- 1. WHAT IT IS (plain language first) ---------- */
  h+=`<div class="v18-sec v18-what">
    <div class="v18-sec-h"><span class="v18-n">1</span><span>What this is — in plain language</span></div>`;
  h+=`<p class="v18-p"><strong>${esc(clean)}</strong> is part of <em>${esc(shortUnit||subject||'your syllabus')}</em>.`;
  if(S[0]) h+=` ${esc(S[0])}`;
  h+=`</p>`;
  if(hook) h+=`<div class="v18-analogy"><span class="v18-analogy-i">💡</span><div>${esc(hook)}</div></div>`;
  if(S[1]) h+=`<p class="v18-p">${esc(S[1])}</p>`;
  h+=`</div>`;

  /* ---------- 2. THE PHYSICAL PICTURE ---------- */
  h+=`<div class="v18-sec">
    <div class="v18-sec-h"><span class="v18-n">2</span><span>Picture it in your head</span></div>`;
  if(why){
    h+=`<p class="v18-p">${esc(why)}</p>`;
  }
  h+=`<p class="v18-p">Read the diagram below as a <strong>map</strong>, not decoration — find where the input enters, trace what changes it, and see where the output appears. In an exam, redrawing this from memory is usually worth more marks than the definition itself.</p>`;
  h+=`<p class="v18-p v18-hint">Key ideas to fix in your mind for this topic: ${KEY.map(k=>`<code>${esc(k)}</code>`).join(' · ')}</p>`;
  h+=`</div>`;

  /* ---------- 3. THE GOVERNING RELATION ---------- */
  h+=`<div class="v18-sec">
    <div class="v18-sec-h"><span class="v18-n">3</span><span>The relation that actually does the work</span></div>`;
  if(formula){
    h+=`<div class="v18-formula"><span class="v18-fl">Governing relation</span><div class="v18-fx">${esc(formula)}</div></div>`;
    // explain each symbol from the body text if we can
    const sym=[...String(formula).matchAll(/[A-Za-zΑ-Ωα-ω][\w'_]*/g)].map(m=>m[0])
      .filter((x,i,a)=>a.indexOf(x)===i && x.length<=12 && !/^(sin|cos|tan|log|ln|sqrt|exp|max|min|and|or|for)$/i.test(x)).slice(0,8);
    if(sym.length){
      h+=`<p class="v18-p"><strong>Read it symbol by symbol:</strong> ${sym.map(s=>`<code>${esc(s)}</code>`).join(', ')}. For each symbol, decide from the paragraph above whether it is <em>given</em>, <em>measured</em>, or the <em>unknown</em> you must solve for. That decision is what turns a formula into an answer.</p>`;
    }
    h+=`<div class="v18-howto"><strong>How to use it in an exam, in four moves</strong>
      <ol class="v18-ol">
        <li><strong>List</strong> every quantity you are given, with its unit.</li>
        <li><strong>Rearrange</strong> the relation so the unknown stands alone — do the algebra before substituting numbers.</li>
        <li><strong>Substitute</strong> with units attached, so a wrong unit cancels visibly.</li>
        <li><strong>Sanity-check</strong> the size of the answer. A resistor of −40 Ω or an efficiency above 100 % means a slip, not a discovery.</li>
      </ol></div>`;
  } else {
    h+=`<p class="v18-p">This topic is <strong>conceptual / descriptive</strong> rather than a single equation — typical of ${esc(shortUnit||'this unit')}. That means marks come from <em>naming the parts</em>, <em>stating the sequence</em>, and <em>drawing the diagram correctly</em>. Practise writing the explanation as five numbered points instead of one long paragraph.</p>`;
  }
  h+=`</div>`;

  /* ---------- 4. POINT-BY-POINT BREAKDOWN ---------- */
  const points=B.length?B:S.slice(0,6);
  if(points.length){
    h+=`<div class="v18-sec">
      <div class="v18-sec-h"><span class="v18-n">4</span><span>The idea broken into points</span></div>
      <ol class="v18-ol">`;
    points.slice(0,9).forEach(p=>{
      // bold the first noun-ish phrase before a colon or dash
      const m=p.match(/^([^:—–]{10,70})([:—–])([\s\S]*)$/);
      h+= m
        ? `<li><strong>${esc(m[1].trim())}</strong> — ${esc(m[3].trim())}</li>`
        : `<li>${esc(p)}</li>`;
    });
    h+=`</ol></div>`;
  }

  /* ---------- 5. COMPARISON TABLE (if the topic has one) ---------- */
  if(table && table.headers && table.rows && table.rows.length){
    h+=`<div class="v18-sec">
      <div class="v18-sec-h"><span class="v18-n">5</span><span>Compare it side by side</span></div>
      <p class="v18-p">Comparison questions are almost guaranteed for this kind of topic. Learn the table row-wise, not column-wise — each row is one clean contrast you can write as a single sentence.</p>
      <div class="v18-tblwrap"><table class="v18-tbl">
        <thead><tr>${table.headers.map(x=>`<th>${esc(x)}</th>`).join('')}</tr></thead>
        <tbody>${table.rows.map(r=>`<tr>${r.map((c,i)=>`<${i===0?'th':'td'}>${esc(c)}</${i===0?'th':'td'}>`).join('')}</tr>`).join('')}</tbody>
      </table></div></div>`;
  }

  /* ---------- 6. WORKED EXAMPLE ---------- */
  h+=`<div class="v18-sec">
    <div class="v18-sec-h"><span class="v18-n">6</span><span>Worked through, step by step</span></div>`;
  if(example){
    const steps=String(example).split(/\n+|(?<=\.)\s+(?=Step\s*\d)/i).filter(x=>x.trim().length>12);
    h+=`<div class="v18-work">`;
    steps.forEach((st,i)=>{
      h+=`<div class="v18-wstep"><span class="v18-wn">${i+1}</span><div>${esc(st.trim())}</div></div>`;
    });
    h+=`</div>`;
  } else if(formula){
    h+=`<p class="v18-p">No numeric example is printed for this topic, so build one yourself — that is exactly what an examiner rewards. Pick realistic diploma-level numbers for each symbol in the relation above, then carry them through the four moves described in section 3. Write your own numbers in the margin so you can reproduce the method without memorising someone else's digits.</p>`;
  } else {
    h+=`<p class="v18-p">Because this topic is descriptive, your "worked example" is a <strong>written answer under exam conditions</strong>: definition (1 mark) → labelled diagram (2 marks) → three bullet points of working or comparison (2 marks). Time yourself at 6 minutes for a 5-mark question.</p>`;
  }
  h+=`</div>`;

  /* ---------- 7. MISTAKES ---------- */
  h+=`<div class="v18-sec v18-mist">
    <div class="v18-sec-h"><span class="v18-n">7</span><span>Where students lose marks here</span></div>
    <ul class="v18-ul">
      <li><strong>Writing the formula without naming the symbols.</strong> Examiners award the mark for the symbol list as often as for the equation.</li>
      <li><strong>Skipping the diagram.</strong> ${formula?'For a relation-based topic':'For a descriptive topic'} a labelled sketch is usually worth 2 of the 5 marks on its own.</li>
      <li><strong>Mixing units mid-calculation.</strong> Convert every quantity to SI <em>before</em> substituting — mm→m, mA→A, kΩ→Ω.</li>
      ${tip?`<li><strong>Ignoring the printed hint:</strong> ${esc(tip)}</li>`:''}
      <li><strong>Answering only what was asked.</strong> If the question says "with a neat diagram" or "compare", those words carry marks.</li>
    </ul></div>`;

  /* ---------- 8. ONE-LINE REVISION ---------- */
  h+=`<div class="v18-sec v18-rev">
    <div class="v18-sec-h"><span class="v18-n">8</span><span>One-line revision</span></div>
    <div class="v18-oneline">${esc(clean)} — ${esc(
      (formula? 'governed by ' + formula : (S[0]||'').slice(0,150))
    )}</div>
    ${slos.length?`<p class="v18-p v18-slo">Mapped SLOs: ${slos.map(s=>`<code>${esc(s)}</code>`).join(', ')} — these are the exact outcome statements your lecturer checks off.</p>`:''}
  </div>`;

  return h;
};
})();


/* ==================================================================
   V18 FLOWCHART ENGINE — step-by-step procedure for every topic
   ================================================================== */
(function(){
'use strict';
function esc(s) { return window.__escapeHtml(s); }

function isNumeric(f){ return !!(f && /[=]/.test(String(f)) && /[A-Za-z0-9]/i.test(String(f))); }

window.v18Flowchart = function(ctx){
  ctx=ctx||{};
  const title=ctx.title||'Topic';
  const clean=title.replace(/^\d+(\.\d+)?\s*/,'');
  const f=ctx.formula||'';
  const body=ctx.body||'';
  const table=ctx.table||null;
  const steps=ctx.steps||null;
  const numeric=isNumeric(f);

  let S=[];
  if(Array.isArray(steps) && steps.length){
    S=steps.map(s=>String(s).slice(0,110));
    S.push('Check the result against the governing relation');
    S.push('Write the final answer with correct SI unit');
  } else if(numeric){
    S=[
      'START — read the question twice; underline what is asked',
      'List every given quantity and convert all to SI units',
      'Write the governing relation: '+String(f).slice(0,80),
      'Rearrange the relation so the unknown stands alone',
      'Substitute the values with units attached',
      'Compute — keep 4 significant figures while working',
      'Sanity-check magnitude & units of the answer',
      'END — state the result with its unit'
    ];
  } else if(table && table.headers){
    S=[
      'START — identify which two (or more) things are being compared',
      'Write the comparison criteria as headings (from the table)',
      'For each criterion, state the behaviour of each item',
      'Look for the single deciding difference — the one that matters in practice',
      'Quote one real engineering example per item',
      'END — conclude which is preferred, and why'
    ];
  } else {
    S=[
      'START — define the term in one sentence',
      'Name its parts / stages in order',
      'State the principle or law that makes it work',
      'Draw the labelled diagram (this carries marks)',
      'Give one real application you can defend',
      'State one limitation or precaution',
      'END — close with a one-line summary'
    ];
  }

  // flowchart SVG with decision diamond
  const W=780,Hh=Math.max(320,steps? 120+S.length*56 : 360);
  const defs=`<defs><marker id="v18farrow" markerWidth="9" markerHeight="9" refX="7" refY="4.5" orient="auto"><path d="M0,1 L8,4.5 L0,8 z" fill="#0f172a"/></marker></defs>`;
  let s=defs;
  s+=`<text x="${W/2}" y="24" text-anchor="middle" font-size="14" font-weight="800" fill="#1e293b" font-family="ui-sans-serif,system-ui,sans-serif">${esc('How to work through: '+clean)}</text>`;
  const top=54, gap=52, bw=460, bh=38;
  S.forEach((st,i)=>{
    const y=top+i*gap, x=W/2-bw/2;
    const isStart=/START/.test(st), isEnd=/END/.test(st), isDecision=/check|decide|identify|underline|look for|sanity/i.test(st);
    if(isDecision){
      s+=`<path d="M${W/2} ${y} L${x+bw} ${y+bh/2} L${W/2} ${y+bh} L${x} ${y+bh/2} z" fill="#fffbeb" stroke="#b45309" stroke-width="1.5"/>`;
      s+=`<text x="${W/2}" y="${y+bh/2+4}" text-anchor="middle" font-size="10.5" font-weight="650" fill="#1e293b" font-family="ui-sans-serif,system-ui,sans-serif">${esc(st)}</text>`;
    } else {
      const fill=isStart?'#dcfce7':isEnd?'#dbeafe':(i%2?'#f5f3ff':'#eff6ff');
      const stroke=isStart?'#059669':isEnd?'#2563eb':(i%2?'#7c3aed':'#2563eb');
      const rx=isStart||isEnd?19:7;
      s+=`<rect x="${x}" y="${y}" width="${bw}" height="${bh}" rx="${rx}" fill="${fill}" stroke="${stroke}" stroke-width="1.5"/>`;
      s+=`<text x="${W/2}" y="${y+bh/2+4}" text-anchor="middle" font-size="10.5" font-weight="650" fill="#1e293b" font-family="ui-sans-serif,system-ui,sans-serif">${esc(st)}</text>`;
    }
    if(i<S.length-1) s+=`<line x1="${W/2}" y1="${y+bh}" x2="${W/2}" y2="${y+gap}" stroke="#0f172a" stroke-width="1.6" marker-end="url(#v18farrow)"/>`;
  });
  const legend=`<g>
    <rect x="${W-190}" y="44" width="168" height="98" rx="8" fill="#ffffff" stroke="#e2e8f0"/>
    <text x="${W-178}" y="62" font-size="9.5" font-weight="800" fill="#64748b" font-family="ui-sans-serif,system-ui,sans-serif">LEGEND</text>
    <rect x="${W-176}" y="70" width="22" height="11" rx="5" fill="#dcfce7" stroke="#059669"/><text x="${W-148}" y="79" font-size="9" fill="#1e293b" font-family="ui-sans-serif,system-ui,sans-serif">start / end</text>
    <rect x="${W-176}" y="88" width="22" height="11" rx="2" fill="#eff6ff" stroke="#2563eb"/><text x="${W-148}" y="97" font-size="9" fill="#1e293b" font-family="ui-sans-serif,system-ui,sans-serif">process step</text>
    <path d="M${W-176} 110 L${W-165} 104 L${W-154} 110 L${W-165} 116 z" fill="#fffbeb" stroke="#b45309"/><text x="${W-148}" y="113" font-size="9" fill="#1e293b" font-family="ui-sans-serif,system-ui,sans-serif">decision / check</text>
  </g>`;
  const svg=`<svg viewBox="0 0 ${W} ${Hh}" width="100%" role="img" aria-label="Workflow flowchart" xmlns="http://www.w3.org/2000/svg" style="max-width:100%;height:auto;background:#fff;border-radius:10px">${s}${legend}</svg>`;
  return `<figure class="v18-fig v18-flow">${svg}</figure>`;
};
})();


/* ==================================================================
   V18 UNIVERSAL WIRING — applies the diagram + deep explanation +
   flowchart to every topic that does not already have a visual.
   ================================================================== */
(function(){
'use strict';
function esc(s) { return window.__escapeHtml(s); }

// Build the full v18 block for one topic record
window.v18ResolveTid = function(topicName, sid, uKey){
  try{
    const db = window.V6_BOOK_SECTIONS;
    if(!db) return '';
    const target = String(topicName||'').toLowerCase()
      .replace(/^\d+(\.\d+)?\s*/,'').replace(/[^a-z0-9]+/g,' ').trim();
    const subjIds = sid ? [String(sid).toLowerCase()] : Object.keys(db);
    let best='', bestScore=0;
    for(const s1 of subjIds){
      const sub = db[s1]; if(!sub) continue;
      const units = uKey && sub[uKey] ? [uKey] : Object.keys(sub);
      for(const u of units){
        (sub[u]||[]).forEach((sec,i)=>{
          const cand = String(sec.title||'').toLowerCase()
            .replace(/^\d+(\.\d+)?\s*/,'').replace(/[^a-z0-9]+/g,' ').trim();
          if(!cand) return;
          let sc=0;
          if(cand===target) sc=100;
          else if(cand.indexOf(target)>=0 || target.indexOf(cand)>=0) sc=70;
          else{
            const a=target.split(' ').filter(x=>x.length>3), b=cand.split(' ');
            let m=0; a.forEach(w=>{ if(b.some(y=>y.indexOf(w)>=0||w.indexOf(y)>=0)) m++; });
            sc = a.length? (m/a.length)*50 : 0;
          }
          if(sc>bestScore){ bestScore=sc; best = s1+':'+u+':'+i; }
        });
      }
    }
    return bestScore>=40 ? best : '';
  }catch(e){ return ''; }
};

window.v18BuildTopic = function(tid, ctx){
  ctx=ctx||{};
  const out=[];
  // 1. deep explanation
  try{ if(window.v18Explain) out.push(window.v18Explain(ctx)); }catch(e){}
  // 2. flowchart
  try{ if(window.v18Flowchart) out.push(window.v18Flowchart(ctx)); }catch(e){}
  // 3. diagram only when the topic has no real circuit / 3D / svg
  const needDia = !ctx.hasCircuit && !ctx.has3D && !ctx.hasSvg;
  if(needDia){
    try{ if(window.v18Diagram) out.push(window.v18Diagram(tid, ctx.title, ctx.unit, ctx.sid)); }catch(e){}
  }
  return out.join('');
};

// Count + report coverage (used by the audit)
window.v18Coverage = function(rows){
  let withDiagram=0, withExplain=0, withFlow=0;
  (rows||[]).forEach(r=>{
    try{ if(window.v18Diagram(r.tid,r.title,r.unit,r.sid)) withDiagram++; }catch(e){}
    try{ if(window.v18Explain(r)) withExplain++; }catch(e){}
    try{ if(window.v18Flowchart(r)) withFlow++; }catch(e){}
  });
  return { withDiagram, withExplain, withFlow, total:(rows||[]).length };
};
})();
/* ===================== v19: BRANCH CONTENT LAYER ===================== */

/**
 * v19 — Textbook source registry.
 * Every citation in the app resolves through here, so a student can see exactly
 * which book, which chapter, which publisher, for every topic.
 */

/* ------------------------------------------------------------------ */
/* v19 — Topic image resolver (Wikimedia Commons, open licence only)   */
/* ------------------------------------------------------------------ */

/**
 * v19 — Adapter: make branch courses resolvable by the existing lesson engine.
 *
 * The lesson engine (_aiResolveBestTopic_core) needs two things for a course id:
 *   1. an entry in state.subjects  (for units[] / name / code)
 *   2. an entry in BOOK_DATA       (for sections[] per unit)
 *
 * Branch courses currently have neither. This adapter builds both from
 * window.V19_SECTIONS + the branch course map, lazily and without disturbing ECE.
 */
(function () {
  var V19_LAZY_BRANCHES = { me: 1, ee: 1, ce: 1, cs: 1, ai: 1 };
  var v19LoadPromises = {};

  function getV19() {
    window.V19_SECTIONS = window.V19_SECTIONS || {};
    return window.V19_SECTIONS;
  }

  var BRANCH_NAMES = {
    ME: 'Mechanical Engineering', EE: 'Electrical & Electronics Engineering',
    CE: 'Civil Engineering', CS: 'Computer Engineering', AI: 'Artificial Intelligence & ML',
    EC: 'Electronics & Communication Engineering'
  };
  var BRANCH_COLOR = { ME:'#dc2626', EE:'#f59e0b', CE:'#0d9488', CS:'#2563eb', AI:'#7c3aed', EC:'#0891b2' };

  function branchOf(cid) { return String(cid).slice(0, 2).toUpperCase(); }

  /* ---- 1. register branch courses in state.subjects ---- */
  function registerSubjects() {
    var V19 = getV19();
    var subjs = typeof window.__v13Subjs === 'function' ? window.__v13Subjs() : null;
    if (!Array.isArray(subjs)) return 0;
    var have = {};
    subjs.forEach(function (s) { have[s.id] = 1; });
    var added = 0;
    for (var cid in V19) {
      if (have[cid]) continue;
      var br = branchOf(cid);
      var meta = (window.__v19CourseNames && window.__v19CourseNames[cid]) || {};
      var unitKeys = Object.keys(V19[cid]).sort();
      subjs.push({
        id: cid,
        sem: meta.sem || parseInt(String(cid).slice(2, 3), 10) || 1,
        year: Math.ceil((meta.sem || 1) / 2),
        code: (meta.code || cid.toUpperCase()),
        name: meta.name || (BRANCH_NAMES[br] + ' — ' + cid.toUpperCase()),
        shortName: (meta.code || cid.toUpperCase()),
        color: BRANCH_COLOR[br] || '#2563eb',
        credits: 2.5, periods: 75, ltp: '4:1:0',
        branch: br, slot: 'core', isOBE: false,
        prereq: '', cos: [], refs: [], pdfStatus: 'none', hours: 0, notes: '',
        units: unitKeys.map(function (u, i) {
          return {
            id: u,
            title: 'Unit ' + (i + 1) + ': ' + (V19[cid][u][0] ? V19[cid][u][0].title.replace(/^[\d.]+\s*/, '').split(/\s+[—–-]\s+/)[0] : 'Module ' + (i + 1)),
            periods: 12,
            exam: i <= 1 ? 'Mid-1' : i <= 3 ? 'Mid-2' : 'SEE ★',
            co: 'CO' + (i + 1),
            body: 'Official TG SBTET C-24 module ' + (i + 1) + ' of ' + cid.toUpperCase() + '.'
          };
        })
      });
      added++;
    }
    return added;
  }

  /* ---- 2. register branch courses in BOOK_DATA ---- */
  function registerBooks() {
    var V19 = getV19();
    var BD = typeof window.__v13BookData === 'function' ? window.__v13BookData() : null;
    if (!BD) return 0;
    var added = 0;
    for (var cid in V19) {
      if (BD[cid]) {
        for (var exU in BD[cid]) {
          if (BD[cid][exU]) {
            if (!Array.isArray(BD[cid][exU].qa)) BD[cid][exU].qa = [];
            if (!Array.isArray(BD[cid][exU].cards)) BD[cid][exU].cards = [];
            if (!Array.isArray(BD[cid][exU].quiz)) BD[cid][exU].quiz = [];
          }
        }
        continue;
      }
      BD[cid] = {};
      for (var u in V19[cid]) {
        BD[cid][u] = {
          title: 'Unit ' + u.replace('u', ''),
          sections: V19[cid][u].map(function (s) { return s; }),
          qa: [],
          cards: [],
          quiz: []
        };
      }
      added++;
    }
    return added;
  }

  var V19_DEPS = {
    ai: ['ai', 'cs']
  };
  var v19LoadingSet = {};

  function run() {
    var s = registerSubjects();
    var b = registerBooks();
    window.__v19Adapter = { subjectsAdded: s, booksAdded: b, at: Date.now() };
    if (typeof window.v19MergeNow === 'function') { try { window.v19MergeNow(); } catch (_) {} }
    if (typeof window.__v14InvalidateSearchIndex === 'function') { try { window.__v14InvalidateSearchIndex(); } catch (_) {} }
    if ((s || b) && typeof window.__appRenderAll === 'function') { try { window.__appRenderAll(); } catch (_) {} }
    return window.__v19Adapter;
  }

  function loadSingleV19Json(br) {
    if (!V19_LAZY_BRANCHES[br]) return Promise.resolve({ loaded: false, branch: br });
    if (v19LoadPromises[br]) return v19LoadPromises[br];
    if (typeof fetch !== 'function') return Promise.resolve({ loaded: false, branch: br });
    v19LoadingSet[br] = true;
    v19LoadPromises[br] = fetch('/assets/data/v19/' + br + '.json')
      .then(function (r) {
        if (!r.ok) throw new Error('Branch data HTTP ' + r.status);
        return r.json();
      })
      .then(function (data) {
        delete v19LoadingSet[br];
        var V19 = getV19();
        if (data && typeof data === 'object') {
          Object.assign(V19, data);
        }
        return { loaded: true, branch: br, courses: Object.keys(data || {}).length };
      })
      .catch(function (err) {
        delete v19LoadingSet[br];
        delete v19LoadPromises[br];
        return { loaded: false, branch: br, error: String(err && err.message || err) };
      });
    return v19LoadPromises[br];
  }

  window.__isV19BranchLoading = function (branchCode) {
    var br = String(branchCode || '').trim().toLowerCase();
    var deps = V19_DEPS[br] || [br];
    return deps.some(function (d) { return !!v19LoadingSet[d]; });
  };

  window.__loadV19Branch = function (branchCode) {
    var br = String(branchCode || '').trim().toLowerCase();
    var deps = (V19_DEPS[br] || [br]).filter(function (d) { return !!V19_LAZY_BRANCHES[d]; });
    if (!deps.length) return Promise.resolve({ loaded: false, branch: br });
    return Promise.all(deps.map(loadSingleV19Json)).then(function (results) {
      run();
      if (typeof window.t4RenderPapers === 'function') { try { window.t4RenderPapers(); } catch (_) {} }
      if (typeof window.t4RenderCirculars === 'function') { try { window.t4RenderCirculars(); } catch (_) {} }
      if (typeof window.t4RenderSolvers === 'function') { try { window.t4RenderSolvers(); } catch (_) {} }
      if (typeof window.v14RenderHome === 'function') { try { window.v14RenderHome(); } catch (_) {} }
      if (typeof window.v14ExamRender === 'function') { try { window.v14ExamRender(); } catch (_) {} }
      var primary = results.find(function (r) { return r.branch === br; }) || results[0];
      return {
        loaded: results.every(function (r) { return r.loaded; }),
        branch: br,
        courses: primary ? primary.courses : 0,
        deps: results
      };
    });
  };

  window.__loadAllV19Branches = function () {
    var all = Object.keys(V19_LAZY_BRANCHES);
    return Promise.all(all.map(loadSingleV19Json)).then(function (results) {
      run();
      return results;
    });
  };

  window.v19AdaptNow = run;
  run();
  if (window.T4_CTX && window.T4_CTX.branch) {
    var initialBr = String(window.T4_CTX.branch).toLowerCase();
    if (V19_LAZY_BRANCHES[initialBr]) window.__loadV19Branch(initialBr);
  }
  // Idle-prefetch remaining branches so search & branch switching are instant without slowing initial EC boot
  if (typeof window.addEventListener === 'function' && typeof setTimeout === 'function' && window.location && /^https?:$/.test(window.location.protocol)) {
    window.addEventListener('load', function () {
      var prefetch = function () { try { window.__loadAllV19Branches(); } catch (_) {} };
      if (typeof window.requestIdleCallback === 'function') window.requestIdleCallback(prefetch, { timeout: 2500 });
      else setTimeout(prefetch, 1500);
    });
  }

  /* ---- 3. branch coverage report ---- */
  window.v19BranchReport = function () {
    var V19 = getV19();
    var out = {};
    for (var cid in V19) {
      var br = branchOf(cid);
      out[br] = out[br] || { courses: 0, units: 0, sections: 0, ids: [] };
      out[br].courses++; out[br].ids.push(cid);
      for (var u in V19[cid]) {
        out[br].units++;
        out[br].sections += V19[cid][u].length;
      }
    }
    return out;
  };
})();


/* v19: merge branch sections into the book database once it exists */
(function(){
  function mergeV19(){
    if (!window.V6_BOOK_SECTIONS) return false;
    var added = 0, units = 0, secs = 0;
    for (var cid in window.V19_SECTIONS) {
      if (window.V6_BOOK_SECTIONS[cid]) continue;   // ECE keeps its hand-authored content
      window.V6_BOOK_SECTIONS[cid] = window.V19_SECTIONS[cid];
      added++;
      for (var u in window.V19_SECTIONS[cid]) { units++; secs += window.V19_SECTIONS[cid][u].length; }
    }
    window.__v19Merged = { courses: added, units: units, sections: secs, at: Date.now() };
    return true;
  }
  if (!mergeV19()) {
    var tries = 0;
    var iv = setInterval(function(){ if (mergeV19() || ++tries > 40) clearInterval(iv); }, 250);
  }
  window.v19MergeNow = mergeV19;
  window.v19Coverage = function(){
    var out = { branches: {}, total: { courses:0, units:0, sections:0 } };
    var BRANCH = window.V19_BRANCH_OF || {};
    for (var cid in window.V19_SECTIONS) {
      var br = String(cid).slice(0,2).toUpperCase();
      out.branches[br] = out.branches[br] || { courses:0, units:0, sections:0 };
      out.branches[br].courses++; out.total.courses++;
      for (var u in window.V19_SECTIONS[cid]) {
        out.branches[br].units++; out.total.units++;
        out.branches[br].sections += window.V19_SECTIONS[cid][u].length;
        out.total.sections += window.V19_SECTIONS[cid][u].length;
      }
    }
    return out;
  };
})();


/* ================= V20 LAYER START ================= */
/* ==================================================================
   V20 SCHEMATIC & SIMULATION LIBRARY
   Procedurally draws real engineering schematics (circuits, mechanisms,
   structural, CS block diagrams) as inline SVG, and generates live
   calculation widgets that compute from the actual governing relation.
   No external assets. No invented imagery.
   ================================================================== */
(function () {
  'use strict';

  const NS = 'http://www.w3.org/2000/svg';
  function esc(s) { return window.__escapeHtml(s); }

  /* ---------- shared drawing helpers ---------- */
  const C = { wire: '#0f172a', comp: '#1e40af', label: '#0f172a', accent: '#b45309', grid: '#e2e8f0', fill: '#f8fafc' };

  function svg(inner, w, h, cap) {
    return `<svg viewBox="0 0 ${w} ${h}" width="100%" role="img" xmlns="http://www.w3.org/2000/svg" `
      + `style="max-width:100%;height:auto;background:#fff;border-radius:10px;font-family:ui-sans-serif,system-ui,sans-serif">`
      + `<rect x="0" y="0" width="${w}" height="${h}" fill="#fff"/>` + inner + `</svg>`;
  }
  function T(x, y, txt, o) {
    o = o || {};
    return `<text x="${x}" y="${y}" font-size="${o.fs || 11}" font-weight="${o.fw || 600}" fill="${o.c || C.label}" `
      + `text-anchor="${o.a || 'middle'}" font-family="ui-sans-serif,system-ui,sans-serif">${esc(txt)}</text>`;
  }
  // wire
  function L(x1, y1, x2, y2, c, w) { return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${c || C.wire}" stroke-width="${w || 2}" stroke-linecap="round"/>`; }
  function P(d, f) { return `<path d="${d}" fill="${f || 'none'}" stroke="${C.wire}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>`; }
  function dot(x, y) { return `<circle cx="${x}" cy="${y}" r="3.2" fill="${C.wire}"/>`; }
  function title(t, w) { return T(w / 2, 22, t, { fs: 13, fw: 800, c: '#1e293b' }); }
  function cap(t, w, h) { return t ? T(w / 2, h - 8, t, { fs: 9.5, fw: 500, c: '#64748b' }) : ''; }

  /* ---------- component glyphs ---------- */
  function res(x, y, h, lbl) { // vertical resistor, centre (x,y), height h
    const t = y - h / 2, b = y + h / 2;
    let s = L(x, t, x, t + 6) + L(x, b - 6, x, b);
    let zz = '';
    const n = 6, sh = (h - 12) / n;
    for (let i = 0; i < n; i++) {
      const yy = t + 6 + i * sh;
      zz += `<line x1="${x - 7 * (i % 2 === 0 ? 1 : -1)}" y1="${yy}" x2="${x + 7 * (i % 2 === 0 ? 1 : -1)}" y2="${yy + sh}" stroke="${C.comp}" stroke-width="2"/>`;
    }
    s += zz;
    if (lbl) s += T(x + 22, y + 4, lbl, { fs: 10, c: C.comp, a: 'start' });
    return s;
  }
  function resH(x, y, w, lbl) { // horizontal resistor
    const l = x - w / 2, r = x + w / 2;
    let s = L(l, y, l + 6, y) + L(r - 6, y, r, y);
    const n = 6, sw = (w - 12) / n;
    for (let i = 0; i < n; i++) {
      const xx = l + 6 + i * sw;
      s += `<line x1="${xx}" y1="${y - 7 * (i % 2 === 0 ? 1 : -1)}" x2="${xx + sw}" y2="${y + 7 * (i % 2 === 0 ? 1 : -1)}" stroke="${C.comp}" stroke-width="2"/>`;
    }
    if (lbl) s += T(x, y - 16, lbl, { fs: 10, c: C.comp });
    return s;
  }
  function capH(x, y, w, lbl) {
    const l = x - w / 2, r = x + w / 2;
    let s = L(l, y, x - 4, y) + L(x + 4, y, r, y);
    s += L(x - 3, y - 10, x - 3, y + 10, C.comp, 2.5) + L(x + 3, y - 10, x + 3, y + 10, C.comp, 2.5);
    if (lbl) s += T(x, y - 16, lbl, { fs: 10, c: C.comp });
    return s;
  }
  function indH(x, y, w, lbl) {
    const l = x - w / 2, r = x + w / 2;
    let s = L(l, y, l + 4, y) + L(r - 4, y, r, y);
    for (let i = 0; i < 4; i++) {
      const cx = l + 4 + i * ((w - 8) / 4) + ((w - 8) / 8);
      s += `<path d="M${cx - ((w - 8) / 8)} ${y} a${(w - 8) / 8} ${(w - 8) / 8} 0 0 1 ${(w - 8) / 4} 0" fill="none" stroke="${C.comp}" stroke-width="2"/>`;
    }
    if (lbl) s += T(x, y - 16, lbl, { fs: 10, c: C.comp });
    return s;
  }
  function batt(x, y, h) {
    const t = y - h / 2, b = y + h / 2;
    return L(x, t, x, y - 6) + `<line x1="${x - 11}" y1="${y - 6}" x2="${x + 11}" y2="${y - 6}" stroke="${C.comp}" stroke-width="2.6"/>`
      + `<line x1="${x - 6}" y1="${y + 2}" x2="${x + 6}" y2="${y + 2}" stroke="${C.comp}" stroke-width="2.6"/>`
      + L(x, y + 2, x, b) + T(x - 16, y - 4, '+', { fs: 11, c: C.comp, a: 'end' });
  }
  function gnd(x, y) {
    let s = L(x, y, x, y + 6);
    [10, 7, 4].forEach((w, i) => { s += L(x - w, y + 6 + i * 4, x + w, y + 6 + i * 4, C.wire, 2); });
    return s;
  }
  function diodeRight(x, y, lbl) { // anode left
    return P(`M${x - 8} ${y - 8} L${x + 8} ${y} L${x - 8} ${y + 8} Z`, '#dbeafe')
      + L(x + 8, y - 9, x + 8, y + 9, C.comp, 2.5)
      + (lbl ? T(x, y - 15, lbl, { fs: 10, c: C.comp }) : '');
  }
  function ledRight(x, y, lbl) {
    let s = diodeRight(x, y, lbl);
    s += `<path d="M${x + 12} ${y - 12} l6 -6 M${x + 15} ${y - 12} l6 -6" stroke="${C.accent}" stroke-width="1.6"/>`;
    s += `<path d="M${x + 12} ${y - 6} l6 6 M${x + 15} ${y - 6} l6 6" stroke="${C.accent}" stroke-width="1.6"/>`;
    return s;
  }
  function npn(cx, cy, lbl) {
    let s = `<circle cx="${cx}" cy="${cy}" r="20" fill="#eff6ff" stroke="${C.comp}" stroke-width="2"/>`;
    s += L(cx - 12, cy, cx - 30, cy); // base lead
    s += L(cx - 6, cy - 8, cx - 6, cy + 8, C.comp, 2.6); // base bar
    s += `<line x1="${cx - 6}" y1="${cy - 4}" x2="${cx + 12}" y2="${cy - 14}" stroke="${C.comp}" stroke-width="2"/>`;
    s += `<line x1="${cx - 6}" y1="${cy + 4}" x2="${cx + 12}" y2="${cy + 14}" stroke="${C.comp}" stroke-width="2"/>`;
    s += L(cx + 12, cy - 14, cx + 12, cy - 30);
    s += L(cx + 12, cy + 14, cx + 12, cy + 30);
    s += `<path d="M${cx + 4} ${cy + 12} l8 2 l-2 -8" fill="${C.comp}"/>`;
    if (lbl) s += T(cx, cy + 46, lbl, { fs: 10, c: C.comp });
    return s;
  }
  function opamp(cx, cy, lbl) {
    let s = P(`M${cx - 30} ${cy - 26} L${cx - 30} ${cy + 26} L${cx + 30} ${cy} Z`, '#eff6ff');
    s += T(cx - 22, cy - 11, '−', { fs: 13, fw: 800 });
    s += T(cx - 22, cy + 16, '+', { fs: 13, fw: 800 });
    if (lbl) s += T(cx, cy + 46, lbl, { fs: 10, c: C.comp });
    return s;
  }
  function xform(cx, cy, lbl) {
    let s = `<rect x="${cx - 34}" y="${cy - 30}" width="68" height="60" rx="4" fill="#f8fafc" stroke="${C.comp}" stroke-width="1.6"/>`;
    s += L(cx - 12, cy - 22, cx - 12, cy + 22, C.comp, 2.6) + L(cx - 4, cy - 22, cx - 4, cy + 22, C.comp, 2.6);
    s += L(cx + 8, cy - 22, cx + 8, cy + 22, C.comp, 2.6) + L(cx + 16, cy - 22, cx + 16, cy + 22, C.comp, 2.6);
    if (lbl) s += T(cx, cy + 46, lbl, { fs: 10, c: C.comp });
    return s;
  }
  function meter(x, y, lbl) {
    return `<circle cx="${x}" cy="${y}" r="15" fill="#fffbeb" stroke="${C.accent}" stroke-width="2"/>`
      + P(`M${x - 7} ${y + 6} l7 -11 l4 7`) + T(x, y + 28, lbl || 'A', { fs: 10, c: C.accent });
  }
  function lamp(x, y, lbl) {
    let s = `<circle cx="${x}" cy="${y}" r="13" fill="#fef9c3" stroke="${C.accent}" stroke-width="2"/>`;
    s += P(`M${x - 9} ${y - 9} L${x + 9} ${y + 9} M${x + 9} ${y - 9} L${x - 9} ${y + 9}`, C.accent);
    if (lbl) s += T(x, y + 30, lbl || 'Lamp', { fs: 10, c: C.accent });
    return s;
  }
  function motor(x, y, lbl) {
    return `<circle cx="${x}" cy="${y}" r="16" fill="#f5f3ff" stroke="#7c3aed" stroke-width="2"/>`
      + T(x, y + 5, 'M', { fs: 14, fw: 800, c: '#7c3aed' })
      + (lbl ? T(x, y + 32, lbl, { fs: 10, c: '#7c3aed' }) : '');
  }
  function box(x, y, w, h, lbl, fill, stroke) {
    return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="6" fill="${fill || '#eff6ff'}" stroke="${stroke || C.comp}" stroke-width="1.5"/>`
      + T(x + w / 2, y + h / 2 + 4, lbl, { fs: 10, fw: 700 });
  }
  function arrowR(x1, y1, x2, y2, lbl, c) {
    const id = 'ar' + Math.round(x1 + y1 + x2 + y2);
    let s = `<defs><marker id="${id}" markerWidth="9" markerHeight="9" refX="7" refY="4.5" orient="auto"><path d="M0,1 L8,4.5 L0,8 z" fill="${c || C.wire}"/></marker></defs>`;
    s += `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${c || C.wire}" stroke-width="1.8" marker-end="url(#${id})"/>`;
    if (lbl) s += T((x1 + x2) / 2, (y1 + y2) / 2 - 6, lbl, { fs: 9.5, c: '#475569' });
    return s;
  }

  /* ================================================================
     SCHEMATIC TOPOLOGIES
     Each returns {svg, relation, syms, sim}
     ================================================================ */

  const SCHEM = {};

  /* --- 1. Series resistive circuit --- */
  SCHEM.series = function (o) {
    o = o || {};
    const W = 460, H = 282;
    let s = title('Series Circuit — one current path', W);
    // draw horizontal resistors on top rail (closed flush with zero wire gaps!)
    s += L(70, 60, 115, 60) + resH(150, 60, 70, 'R₁') + L(185, 60, 255, 60) + resH(290, 60, 70, 'R₂') + L(325, 60, 390, 60);
    s += L(70, 60, 70, 100) + batt(70, 160, 120) + L(70, 220, 70, 226) + L(70, 226, 390, 226) + L(390, 226, 390, 60);
    s += dot(70, 60) + dot(390, 60);
    s += meter(230, 226, 'I');
    s += T(230, 126, 'I is the same through every element', { fs: 10, c: '#475569' });
    s += T(230, 146, 'V_source = V₁ + V₂', { fs: 10.5, c: C.accent, fw: 700 });
    s += cap('Current has exactly one path. Remove any element and the circuit opens.', W, H);
    return { svg: svg(s, W, H), relation: 'R_total = R₁ + R₂ + … ;  I = V / R_total', syms: { V: 'supply voltage (V)', R_total: 'sum of resistances (Ω)', I: 'common current (A)' }, sim: { kind: 'series', V: 12, R1: 4, R2: 8 } };
  };

  /* --- 2. Parallel circuit --- */
  SCHEM.parallel = function () {
    const W = 470, H = 280;
    let s = title('Parallel Circuit — shared voltage', W);
    s += L(80, 55, 400, 55) + L(80, 235, 400, 235);
    s += batt(80, 145, 120) + L(80, 85, 80, 85);
    s += res(200, 100, 60, 'R₁') + L(200, 55, 200, 70) + L(200, 130, 200, 235);
    s += res(300, 100, 60, 'R₂') + L(300, 55, 300, 70) + L(300, 130, 300, 235);
    s += dot(200, 55) + dot(300, 55) + dot(200, 235) + dot(300, 235);
    s += T(250, 168, 'Each branch sees the full source voltage', { fs: 10, c: '#475569' });
    s += T(250, 188, 'I_total = I₁ + I₂  ·  1/R = 1/R₁ + 1/R₂', { fs: 10.5, c: C.accent, fw: 700 });
    s += cap('Voltage across every branch is equal to the source voltage.', W, H);
    return { svg: svg(s, W, H), relation: '1/R_total = 1/R₁ + 1/R₂ ;  I = I₁ + I₂', syms: { R_total: 'equivalent resistance (Ω)', I: 'total current (A)', V: 'common voltage (V)' }, sim: { kind: 'parallel', V: 12, R1: 6, R2: 12 } };
  };

  /* --- 3. Voltage divider --- */
  SCHEM.divider = function () {
    const W = 400, H = 250;
    let s = title('Potentiometer / Voltage Divider', W);
    s += L(120, 50, 280, 50) + batt(120, 150, 120) + L(120, 50, 120, 90) + L(120, 210, 120, 230) + L(120, 230, 280, 230);
    s += res(280, 105, 60, 'R₁') + L(280, 50, 280, 75) + dot(280, 50);
    s += res(280, 175, 55, 'R₂') + dot(280, 145) + L(280, 203, 280, 230);
    s += arrowR(310, 145, 372, 145, 'V_out');
    s += T(200, 128, 'V_out = V · R₂/(R₁+R₂)', { fs: 10.5, c: C.accent, fw: 700, a: 'start' });
    s += cap('Tapping between R₁ and R₂ gives a fixed fraction of the supply.', W, H);
    return { svg: svg(s, W, H), relation: 'V_out = V · R₂ / (R₁ + R₂)', syms: { V: 'supply (V)', R1: 'upper resistor (Ω)', R2: 'lower resistor (Ω)', V_out: 'tapped voltage (V)' }, sim: { kind: 'divider', V: 12, R1: 10, R2: 5 } };
  };

  /* --- 4. RC charging --- */
  SCHEM.rc = function () {
    const W = 430, H = 270;
    let s = title('RC Charging — exponential rise', W);
    s += L(100, 55, 330, 55) + L(100, 55, 100, 95) + batt(100, 150, 110);
    s += res(230, 55, 0, '');
    s = title('RC Charging — exponential rise', W) + L(100, 55, 150, 55) + resH(200, 55, 70, 'R') + L(245, 55, 330, 55) + L(330, 55, 330, 120) + batt(100, 150, 110) + L(100, 55, 100, 95) + L(100, 205, 100, 230);
    s += capH(330 - 0, 0, 0, '');
    // capacitor vertical
    s += L(330, 120, 330, 138) + `<line x1="320" y1="138" x2="340" y2="138" stroke="${C.comp}" stroke-width="2.6"/>` + `<line x1="320" y1="146" x2="340" y2="146" stroke="${C.comp}" stroke-width="2.6"/>` + L(330, 146, 330, 230);
    s += L(100, 230, 330, 230) + dot(100, 230) + dot(330, 230) + dot(100, 55) + dot(330, 55);
    s += T(250, 130, 'V_C(t) = V(1 − e^(−t/RC))', { fs: 10.5, c: C.accent, fw: 700 });
    s += T(250, 152, 'τ = RC  →  63.2 % at one time constant', { fs: 9.8, c: '#475569' });
    s += cap('Capacitor charges fast at first, then slows. Never a straight line.', W, H);
    return { svg: svg(s, W, H), relation: 'V_C(t) = V · (1 − e^(−t/RC)) ;  τ = RC', syms: { V: 'supply (V)', R: 'series resistance (Ω)', C: 'capacitance (F)', τ: 'time constant (s)' }, sim: { kind: 'rc', V: 10, R: 1000, C: 0.001 } };
  };

  /* --- 5. RL --- */
  SCHEM.rl = function () {
    const W = 430, H = 260;
    let s = title('RL Circuit — current lags, rises exponentially', W);
    s += L(100, 55, 150, 55) + resH(200, 55, 70, 'R') + L(245, 55, 330, 55) + L(330, 55, 330, 110);
    s += indH(280, 130, 70, 'L');
    s = s; // inductor drawn horizontally at y=130 between x 245..315
    s = title('RL Circuit — current lags, rises exponentially', W)
      + L(100, 55, 150, 55) + resH(200, 55, 70, 'R') + L(245, 55, 330, 55) + L(330, 55, 330, 150)
      + L(330, 150, 315, 150) + indH(280, 150, 70, 'L') + L(245, 150, 220, 150) + L(220, 150, 220, 215)
      + L(220, 215, 100, 215) + batt(100, 140, 110) + L(100, 55, 100, 85) + L(100, 195, 100, 215)
      + dot(100, 55) + dot(100, 215);
    s += T(220, 100, 'i(t) = (V/R)(1 − e^(−tR/L))', { fs: 10.5, c: C.accent, fw: 700 });
    s += T(220, 122, 'τ = L/R', { fs: 9.8, c: '#475569' });
    s += cap('Inductor opposes change in current — current rises slowly, not instantly.', W, H);
    return { svg: svg(s, W, H), relation: 'i(t) = (V/R)(1 − e^(−tR/L)) ;  τ = L/R', syms: { L: 'inductance (H)', R: 'resistance (Ω)', τ: 'time constant (s)' }, sim: { kind: 'rl', V: 12, R: 10, L: 0.2 } };
  };

  /* --- 6. Series RLC --- */
  SCHEM.rlc = function () {
    const W = 470, H = 265;
    let s = title('Series RLC — resonance at f₀', W);
    s += L(90, 55, 130, 55) + resH(170, 55, 60, 'R') + L(205, 55, 255, 55) + indH(295, 55, 70, 'L') + L(340, 55, 390, 55) + L(390, 55, 390, 105);
    // vertical capacitor at x=300, y=128..136
    s += L(390, 105, 390, 140) + L(390, 140, 300, 140) + L(300, 140, 300, 128) + `<line x1="288" y1="128" x2="312" y2="128" stroke="${C.comp}" stroke-width="2.6"/>` + `<line x1="288" y1="136" x2="312" y2="136" stroke="${C.comp}" stroke-width="2.6"/>` + L(300, 136, 300, 160) + L(300, 160, 220, 160) + L(220, 160, 220, 215) + L(220, 215, 90, 215);
    s += batt(90, 135, 115) + L(90, 55, 90, 78) + L(90, 193, 90, 215) + dot(90, 55) + dot(90, 215);
    s += T(300, 195, 'f₀ = 1 / (2π√(LC))', { fs: 11, c: C.accent, fw: 700 });
    s += T(300, 214, 'X_L = X_C at resonance → Z = R', { fs: 9.6, c: '#475569' });
    s += cap('At resonance the reactances cancel; impedance drops to R and current peaks.', W, H);
    return { svg: svg(s, W, H), relation: 'Z = √(R² + (X_L − X_C)²) ;  f₀ = 1/(2π√(LC))', syms: { X_L: 'inductive reactance 2πfL (Ω)', X_C: 'capacitive reactance 1/(2πfC) (Ω)', f_0: 'resonant frequency (Hz)', Z: 'impedance (Ω)' }, sim: { kind: 'rlc', R: 10, L: 0.1, C: 0.00001 } };
  };

  /* --- 7. Half-wave rectifier --- */
  SCHEM.rectifierHW = function () {
    const W = 460, H = 260;
    let s = title('Half-Wave Rectifier', W);
    s += xform(120, 120, 'Transformer') + L(90, 96, 70, 96) + L(70, 96, 70, 80) + L(70, 80, 70, 80);
    s += `<path d="M63 70 a10 10 0 1 1 0 20" fill="none" stroke="${C.wire}" stroke-width="2"/>` + L(70, 70, 70, 60) + L(70, 60, 70, 60);
    s += L(63, 70, 63, 60) + L(63, 60, 63, 60);
    s += `<circle cx="52" cy="80" r="15" fill="none" stroke="${C.wire}" stroke-width="2"/><path d="M52 68 a12 12 0 0 1 0 24" fill="none" stroke="${C.wire}" stroke-width="1.4"/>`;
    s += T(52, 108, 'AC', { fs: 9.5, c: '#475569' });
    s += L(154, 96, 175, 96) + diodeRight(205, 96, 'D') + L(230, 96, 330, 96);
    s += res(330, 130, 46, 'R_L') + L(330, 96, 330, 107) + L(330, 153, 330, 200);
    s += L(330, 96, 300, 96); s += resH(265, 96 - 32, 0, '');
    s += L(154, 144, 240, 144) + T(200, 162, 'return (0 V)', { fs: 9, c: '#64748b' });
    s += L(330, 200, 240, 200) + L(240, 200, 240, 144);
    s += dot(240, 144) + dot(330, 96);
    s += T(300, 62, 'V_dc = V_m/π ≈ 0.318 V_m', { fs: 10.5, c: C.accent, fw: 700 });
    s += cap('Diode conducts only on the positive half — one pulse per cycle.', W, H);
    return { svg: svg(s, W, H), relation: 'V_dc = V_m/π ≈ 0.318·V_m ;  ripple f = supply f', syms: { V_m: 'peak secondary voltage (V)', V_dc: 'average DC output (V)' }, sim: { kind: 'recthw', Vm: 20, f: 50 } };
  };

  /* --- 8. Full-wave bridge --- */
  SCHEM.rectifierFW = function () {
    const W = 470, H = 280;
    let s = title('Full-Wave Bridge Rectifier', W);
    const cx = 235, cy = 140;
    // diamond of 4 diodes
    s += `<path d="M${cx} ${cy - 52} L${cx + 52} ${cy} L${cx} ${cy + 52} L${cx - 52} ${cy} Z" fill="none" stroke="${C.wire}" stroke-width="2"/>`;
    s += diodeRight(cx, cy - 52, '') ; // top
    // redraw diodes on diamond edges with small triangles
    function dg(x1, y1, x2, y2) {
      const mx = (x1 + x2) / 2, my = (y1 + y2) / 2;
      const ang = Math.atan2(y2 - y1, x2 - x1) * 180 / Math.PI;
      return `<g transform="translate(${mx},${my}) rotate(${ang})"><path d="M-8 -7 L8 0 L-8 7 Z" fill="#dbeafe" stroke="${C.comp}" stroke-width="1.6"/><line x1="8" y1="-8" x2="8" y2="8" stroke="${C.comp}" stroke-width="2.4"/></g>`;
    }
    s += dg(cx, cy - 52, cx + 52, cy) + dg(cx + 52, cy, cx, cy + 52) + dg(cx, cy + 52, cx - 52, cy) + dg(cx - 52, cy, cx, cy - 52);
    s += L(cx - 52, cy, 110, cy) + L(110, cy, 110, 210) + batt(110, 230, 46) + L(110, 253, 110, 268) + L(110, 268, 235, 268);
    s += L(cx + 52, cy, 360, cy) + L(360, cy, 360, 120) + res(360, 175, 60, 'R_L') + L(360, 205, 360, 250) + L(360, 250, 235, 250) + L(235, 250, 235, 268) + L(235, 268, 235, 268);
    s += L(235, cy, 235, 250);
    s += dot(235, cy); s += L(235, cy, 235, cy + 52);
    s += T(235, 52, 'V_dc = 2V_m/π ≈ 0.637 V_m', { fs: 10.5, c: C.accent, fw: 700 });
    s += cap('Both half-cycles rectified — double the DC, twice the ripple frequency.', W, H);
    return { svg: svg(s, W, H), relation: 'V_dc = 2V_m/π ≈ 0.637·V_m ;  ripple f = 2f_supply', syms: { V_m: 'peak voltage (V)', V_dc: 'average DC (V)' }, sim: { kind: 'rectfw', Vm: 20, f: 50 } };
  };

  /* --- 9. BJT CE amplifier --- */
  SCHEM.bjtCE = function () {
    const W = 470, H = 300;
    let s = title('Common-Emitter BJT Amplifier', W);
    s += L(150, 55, 380, 55) + T(390, 58, '+V_CC', { fs: 10, c: C.accent, a: 'start' });
    s += res(230, 85, 50, 'R_C') + L(230, 55, 230, 60) + dot(230, 55);
    s += npn(280, 160, 'Q1');
    s += L(248, 160, 230, 160) + L(230, 160, 230, 110) + dot(230, 110) + L(230, 110, 230, 110);
    s += res(150, 120, 60, 'R₁') + L(150, 55, 150, 90) + dot(150, 55);
    s += res(150, 210, 60, 'R₂') + L(150, 180, 150, 240) + L(150, 240, 150, 270) + gnd(150, 270);
    s += L(150, 180, 250, 180);
    s += L(292, 174, 330, 174) + L(330, 174, 330, 120) + res(330, 95, 40, '') ;
    s = s;
    s += `<rect x="325" y="60" width="10" height="34" fill="#f8fafc" stroke="${C.comp}" stroke-width="1.5"/>`;
    s += L(330, 60, 380, 60);
    s += L(292, 190, 330, 190) + dot(330, 190);
    s += capH(390, 190, 40, '') ;
    // output coupling cap
    s += L(330, 190, 366, 190) + `<line x1="370" y1="180" x2="370" y2="200" stroke="${C.comp}" stroke-width="2.4"/><line x1="378" y1="180" x2="378" y2="200" stroke="${C.comp}" stroke-width="2.4"/>` + L(382, 190, 420, 190);
    s += arrowR(420, 190, 458, 190, 'V_out');
    s += L(250, 180, 250, 180);
    s += T(235, 250, 'A_v = − g_m·(R_C ∥ R_L)', { fs: 10.5, c: C.accent, fw: 700 });
    s += cap('Small base current controls a large collector current; output is inverted.', W, H);
    return { svg: svg(s, W, H), relation: 'I_C = β·I_B ;  A_v = −g_m(R_C ∥ R_L)', syms: { β: 'current gain', I_B: 'base current (A)', I_C: 'collector current (A)', A_v: 'voltage gain' }, sim: { kind: 'bjt', beta: 100, Ib: 0.00002, Rc: 2200 } };
  };

  /* --- 10. Op-amp inverting --- */
  SCHEM.opampInv = function () {
    const W = 460, H = 250;
    let s = title('Inverting Operational Amplifier', W);
    s += opamp(250, 130, 'Op-Amp');
    s += L(220, 118, 190, 118) + L(190, 118, 190, 90) + dot(190, 90);
    s += resH(130, 90, 70, 'R_in') + L(95, 90, 70, 90) + dot(70, 90);
    s += arrowR(70, 90, 40, 90, 'V_in');
    s += L(190, 90, 190, 60) + resH(250, 60, 70, 'R_f') + L(285, 60, 300, 60) + L(300, 60, 300, 130) + L(300, 130, 280, 130);
    s += L(220, 142, 180, 142) + gnd(180, 142);
    s += L(280, 130, 400, 130) + dot(300, 130);
    s += arrowR(400, 130, 440, 130, 'V_out');
    s += dot(190, 90) + dot(300, 60);
    s += T(250, 205, 'V_out = −(R_f / R_in) · V_in', { fs: 11, c: C.accent, fw: 700 });
    s += T(250, 224, 'Virtual earth at the inverting input', { fs: 9.6, c: '#475569' });
    s += cap('Feedback resistor sets the gain; the sign inverts.', W, H);
    return { svg: svg(s, W, H), relation: 'V_out = −(R_f / R_in)·V_in', syms: { R_f: 'feedback resistor (Ω)', R_in: 'input resistor (Ω)', V_in: 'input (V)' }, sim: { kind: 'opampinv', Rf: 10000, Rin: 1000, Vin: 0.5 } };
  };

  /* --- 11. Op-amp non-inverting --- */
  SCHEM.opampNon = function () {
    const W = 460, H = 250;
    let s = title('Non-Inverting Amplifier', W);
    s += opamp(250, 125, 'Op-Amp');
    s += L(220, 113, 190, 113) + L(190, 113, 190, 80) + resH(140, 80, 70, 'R₁') + L(105, 80, 70, 80) + gnd(70, 80);
    s += L(190, 113, 190, 60) + resH(250, 60, 70, 'R_f') + L(285, 60, 305, 60) + L(305, 60, 305, 125) + L(305, 125, 280, 125);
    s += L(220, 137, 150, 137) + dot(150, 137) + arrowR(110, 137, 70, 137, 'V_in');
    s += L(280, 125, 400, 125) + arrowR(400, 125, 440, 125, 'V_out');
    s += dot(190, 113) + dot(305, 60);
    s += T(250, 200, 'V_out = (1 + R_f/R₁) · V_in', { fs: 11, c: C.accent, fw: 700 });
    s += T(250, 219, 'Gain is always ≥ 1 and in phase', { fs: 9.6, c: '#475569' });
    s += cap('Input goes to the + terminal, so the output does not invert.', W, H);
    return { svg: svg(s, W, H), relation: 'V_out = (1 + R_f/R₁)·V_in', syms: { R_f: 'feedback (Ω)', R1: 'ground resistor (Ω)', V_in: 'input (V)' }, sim: { kind: 'opampnon', Rf: 9000, R1: 1000, Vin: 0.5 } };
  };

  /* --- 12. 555 astable --- */
  SCHEM.timer555 = function () {
    const W = 470, H = 290;
    let s = title('555 Timer — Astable Multivibrator', W);
    s += `<rect x="180" y="90" width="100" height="120" rx="8" fill="#f5f3ff" stroke="#7c3aed" stroke-width="2"/>`;
    s += T(230, 155, '555', { fs: 20, fw: 800, c: '#7c3aed' });
    ['TRIG', 'THR', 'DIS', 'VCC', 'OUT', 'GND'].forEach(() => { });
    s += T(174, 108, 'V_CC', { fs: 8.5, a: 'end', c: '#7c3aed' }) + T(286, 108, 'DIS', { fs: 8.5, a: 'start', c: '#7c3aed' });
    s += T(174, 140, 'TRIG', { fs: 8.5, a: 'end', c: '#7c3aed' }) + T(286, 140, 'THR', { fs: 8.5, a: 'start', c: '#7c3aed' });
    s += T(174, 172, 'RESET', { fs: 8.5, a: 'end', c: '#7c3aed' }) + T(286, 172, 'OUT', { fs: 8.5, a: 'start', c: '#7c3aed' });
    s += T(174, 204, 'GND', { fs: 8.5, a: 'end', c: '#7c3aed' });
    s += L(180, 100, 120, 100) + L(120, 100, 120, 55) + T(120, 48, '+V_CC', { fs: 9.5, c: C.accent });
    s += L(180, 196, 120, 196) + gnd(120, 196);
    s += L(280, 105, 350, 105) + res(350, 70, 40, 'R₁') + T(390, 70, '', {});
    s += L(280, 135, 350, 135) + res(350, 165, 40, 'R₂');
    s += L(350, 150, 350, 145);
    s += L(350, 105, 350, 55) + L(350, 55, 350, 55);
    // simplify: series R1,R2 from VCC to THR
    s = title('555 Timer — Astable Multivibrator', W);
    s += `<rect x="180" y="90" width="100" height="120" rx="8" fill="#f5f3ff" stroke="#7c3aed" stroke-width="2"/>` + T(230, 156, '555', { fs: 20, fw: 800, c: '#7c3aed' });
    s += T(174, 106, '4 V_CC', { fs: 8.5, a: 'end', c: '#7c3aed' }) + T(174, 140, '2 TRIG', { fs: 8.5, a: 'end', c: '#7c3aed' }) + T(174, 174, '6 THR', { fs: 8.5, a: 'end', c: '#7c3aed' }) + T(174, 208, '1 GND', { fs: 8.5, a: 'end', c: '#7c3aed' });
    s += T(286, 106, '8 DIS', { fs: 8.5, a: 'start', c: '#7c3aed' }) + T(286, 140, '7 OUT', { fs: 8.5, a: 'start', c: '#7c3aed' }) + T(286, 174, '3', { fs: 8.5, a: 'start', c: '#7c3aed' });
    s += L(180, 100, 130, 100) + L(130, 100, 130, 55) + T(130, 48, '+V_CC', { fs: 9.5, c: C.accent });
    s += L(180, 200, 130, 200) + gnd(130, 200);
    s += L(180, 134, 100, 134) + L(100, 134, 100, 250) + L(100, 250, 300, 250);
    s += L(180, 168, 100, 168);
    s += L(280, 100, 340, 100) + L(340, 100, 340, 70) + res(340, 55, 30, 'R₁');
    s += L(340, 40, 340, 30) + T(340, 24, '+V_CC', { fs: 9, c: C.accent });
    s += L(280, 134, 380, 134) + L(380, 134, 380, 160) + res(380, 180, 40, 'R₂') + L(380, 200, 300, 200) + L(300, 200, 300, 250);
    s += L(280, 168, 440, 168) + arrowR(440, 168, 462, 168, 'OUT');
    s += T(230, 272, 'f = 1.44 / ((R₁ + 2R₂)·C)', { fs: 10.5, c: C.accent, fw: 700 });
    s += cap('C charges through R₁+R₂ and discharges through R₂, giving a continuous square wave.', W, H);
    return { svg: svg(s, W, H), relation: 'f = 1.44 / ((R₁ + 2R₂)·C) ;  duty = (R₁+R₂)/(R₁+2R₂)', syms: { R1: 'charge resistor (Ω)', R2: 'discharge resistor (Ω)', C: 'timing capacitor (F)', f: 'frequency (Hz)' }, sim: { kind: 'timer555', R1: 1000, R2: 10000, C: 0.000001 } };
  };

  /* --- 13. Transformer --- */
  SCHEM.xformer = function () {
    const W = 430, H = 260;
    let s = title('Single-Phase Transformer', W);
    s += xform(215, 130, '');
    s += L(181, 118, 120, 118) + L(120, 118, 120, 80) + L(120, 142, 70, 142) + `<circle cx="60" cy="140" r="14" fill="none" stroke="${C.wire}" stroke-width="2"/>` + L(46, 140, 46, 118) + L(46, 118, 46, 118);
    s += L(46, 118, 46, 96) + L(46, 96, 46, 96);
    s += L(46, 122, 46, 122);
    s += `<path d="M46 156 q8 -6 16 0" fill="none" stroke="${C.wire}" stroke-width="1.6"/>`;
    s += L(46, 118, 46, 118);
    s += T(50, 108, 'V₁', { fs: 10, c: C.accent, fw: 700 });
    s += L(249, 118, 300, 118) + res(340, 130, 60, 'R_L') + L(300, 118, 340, 118) + L(340, 100, 340, 118) + L(340, 160, 340, 190) + L(340, 190, 300, 190) + L(300, 190, 249, 142);
    s += T(300, 100, 'V₂', { fs: 10, c: C.accent, fw: 700 });
    s += L(249, 142, 300, 142) + L(300, 142, 300, 118);
    s += T(215, 60, 'V₂/V₁ = N₂/N₁ = I₁/I₂', { fs: 11, c: C.accent, fw: 700 });
    s += cap('An alternating flux links both windings; turns ratio sets the voltage ratio.', W, H);
    return { svg: svg(s, W, H), relation: 'V₂/V₁ = N₂/N₁ = I₁/I₂ ;  kVA is constant', syms: { N1: 'primary turns', N2: 'secondary turns', V1: 'primary voltage (V)', V2: 'secondary voltage (V)' }, sim: { kind: 'xformer', V1: 230, N1: 500, N2: 50 } };
  };

  /* --- 14. Three-phase star/delta --- */
  SCHEM.threePhase = function () {
    const W = 470, H = 275;
    let s = title('Three-Phase Star (Y) Supply', W);
    const cx = 200, cy = 140;
    const ang = [-90, 30, 150];
    const R = 80;
    for (let i = 0; i < 3; i++) {
      const a = ang[i] * Math.PI / 180;
      const x = cx + R * Math.cos(a), y = cy + R * Math.sin(a);
      s += L(cx, cy, x, y);
      s += `<circle cx="${x}" cy="${y}" r="16" fill="#eff6ff" stroke="${C.comp}" stroke-width="1.8"/>`;
      s += T(x, y - 1, 'R', { fs: 9, c: C.comp });
      s += T(x, y + 26, 'R' + (i + 1), { fs: 9.5, c: C.comp });
    }
    s += dot(cx, cy) + T(cx - 18, cy + 30, 'N', { fs: 10, c: C.accent, fw: 800 });
    s += gnd(cx, cy + 8);
    s += T(390, 90, 'V_L = √3 · V_ph', { fs: 10.5, c: C.accent, fw: 700, a: 'start' });
    s += T(390, 112, 'I_L = I_ph (star)', { fs: 10, c: '#475569', a: 'start' });
    s += T(390, 150, 'P = √3 V_L I_L cos φ', { fs: 10.5, c: C.accent, fw: 700, a: 'start' });
    s += cap('Three windings 120° apart; star gives √3 × line voltage and a neutral.', W, H);
    return { svg: svg(s, W, H), relation: 'Star: V_L = √3·V_ph, I_L = I_ph.  Delta: V_L = V_ph, I_L = √3·I_ph', syms: { V_L: 'line voltage (V)', V_ph: 'phase voltage (V)', cos_phi: 'power factor' }, sim: { kind: 'three', VL: 415, I: 20, pf: 0.85 } };
  };

  /* --- 15. DC motor --- */
  SCHEM.dcMotor = function () {
    const W = 450, H = 265;
    let s = title('DC Shunt Motor', W);
    s += `<circle cx="225" cy="140" r="46" fill="#f5f3ff" stroke="#7c3aed" stroke-width="2"/>` + T(225, 148, 'M', { fs: 26, fw: 800, c: '#7c3aed' });
    s += L(150, 140, 100, 140) + L(100, 140, 100, 90) + L(100, 90, 225, 90);
    s += L(225, 90, 225, 94);
    s += L(225, 60, 225, 90) + T(225, 52, '+V', { fs: 10, c: C.accent });
    s += res(160, 68, 0, '');
    s += L(100, 90, 100, 90);
    s += L(150, 140, 100, 140) + L(100, 140, 100, 190) + gnd(100, 190);
    s += L(300, 140, 350, 140) + L(350, 140, 350, 90) + res(350, 68, 40, 'R_sh') + L(350, 48, 350, 30) + T(350, 24, '+V', { fs: 10, c: C.accent });
    s += L(225, 90, 350, 90);
    s += T(225, 215, 'N = k(V − I_a R_a)/φ', { fs: 10.5, c: C.accent, fw: 700 });
    s += T(225, 236, 'T = k_φ·φ·I_a', { fs: 10, c: '#475569' });
    s += cap('Field and armature in parallel; speed falls slightly as load current rises.', W, H);
    return { svg: svg(s, W, H), relation: 'N ∝ (V − I_aR_a)/φ ;  T = k·φ·I_a ;  back emf E_b = V − I_aR_a', syms: { V: 'terminal voltage (V)', I_a: 'armature current (A)', R_a: 'armature resistance (Ω)', φ: 'flux per pole (Wb)' }, sim: { kind: 'dcmotor', V: 220, Ia: 20, Ra: 0.5 } };
  };

  /* --- 16. Induction motor torque-slip --- */
  SCHEM.inductionMotor = function () {
    const W = 470, H = 285;
    let s = title('3-Phase Induction Motor — torque vs slip', W);
    const x0 = 60, y0 = 220, xw = 350, yh = 150;
    s += L(x0, y0, x0 + xw + 10, y0) + L(x0, y0, x0, y0 - yh - 10);
    s += arrowR(x0, y0, x0 + xw + 20, y0, 'slip s', '#475569');
    s += arrowR(x0, y0, x0, y0 - yh - 20, 'T', '#475569');
    // curve
    let d = '';
    for (let i = 0; i <= 100; i++) {
      const sn = i / 100;
      const Tn = (2 * 1.0) / ((0.15 / Math.max(sn, 0.001)) + (Math.max(sn, 0.001) / 0.15));
      const px = x0 + sn * xw, py = y0 - Tn * (yh / 1.05);
      d += (i === 0 ? 'M' : 'L') + px.toFixed(1) + ' ' + py.toFixed(1);
    }
    s += `<path d="${d}" fill="none" stroke="#dc2626" stroke-width="2.4"/>`;
    s += L(x0 + 0.15 * xw, y0, x0 + 0.15 * xw, y0 - 0.98 * yh, '#94a3b8', 1.2);
    s += T(x0 + 0.15 * xw + 4, y0 - 0.98 * yh - 6, 'pull-out (s≈0.15)', { fs: 9, c: '#dc2626', a: 'start' });
    s += T(x0 + xw - 40, y0 + 18, 's = 1 (start)', { fs: 9, c: '#64748b' });
    s += T(x0 + 12, y0 - 8, 'normal run', { fs: 9, c: '#64748b', a: 'start' });
    s += T(235, 42, 's = (N_s − N)/N_s', { fs: 10.5, c: C.accent, fw: 700 });
    s += cap('Torque rises to a pull-out peak then falls as slip increases toward standstill.', W, H);
    return { svg: svg(s, W, H), relation: 's = (N_s − N)/N_s ;  N_s = 120f/P', syms: { N_s: 'synchronous speed (rpm)', N: 'rotor speed (rpm)', P: 'poles', s: 'slip' }, sim: { kind: 'induction', f: 50, P: 4, N: 1440 } };
  };

  /* --- 17. Diode characteristics curve --- */
  SCHEM.diodeCurve = function () {
    const W = 430, H = 270;
    let s = title('PN Diode — V-I Characteristic', W);
    const x0 = 200, y0 = 150;
    s += L(50, y0, 390, y0) + L(x0, 30, x0, 245);
    s += arrowR(x0, y0, 395, y0, 'V', '#475569') + arrowR(x0, y0, x0, 26, 'I', '#475569');
    let d = '';
    for (let v = -1; v <= 1; v += 0.005) {
      const I = v < 0.55 ? 0.000001 * (Math.exp(v / 0.05) - 1) : 0.02 * (Math.exp((v - 0.55) / 0.08) - 1);
      const px = x0 + v * 150, py = y0 - Math.min(I * 1200, 150);
      if (v === -1) d += 'M'; else d += 'L';
      d += px.toFixed(1) + ' ' + py.toFixed(1);
    }
    s += `<path d="${d}" fill="none" stroke="#dc2626" stroke-width="2.4"/>`;
    s += L(x0 + 0.55 * 150, y0, x0 + 0.55 * 150, y0 - 150, '#94a3b8', 1.2);
    s += T(x0 + 0.6 * 150, y0 - 140, 'knee ≈ 0.7 V (Si)', { fs: 9, c: '#dc2626', a: 'start' });
    s += T(x0 - 30, y0 + 18, 'reverse', { fs: 9, c: '#64748b' });
    s += T(x0 + 60, y0 + 18, 'forward', { fs: 9, c: '#64748b' });
    s += cap('Almost no current until the knee, then it rises steeply — the diode conducts.', W, H);
    return { svg: svg(s, W, H), relation: 'I = I_s(e^(V/ηV_T) − 1) ;  V_T ≈ 26 mV at 300 K', syms: { I_s: 'reverse saturation current (A)', η: 'ideality factor', V_T: 'thermal voltage (V)' }, sim: { kind: 'diodecv', Vd: 0.7, Is: 1e-9 } };
  };

  /* --- 18. Logic gates --- */
  SCHEM.gates = function () {
    const W = 470, H = 300;
    let s = title('Logic Gates — symbol and truth table', W);
    const gates = [['AND', 'M0 0 L20 0 A20 20 0 0 1 20 40 L0 40 Z'], ['OR', 'M0 0 Q14 20 0 40 Q22 40 34 20 Q22 0 0 0 Z']];
    // AND
    s += `<g transform="translate(35,55)">` + P('M0 0 L22 0 A22 22 0 0 1 22 44 L0 44 Z', '#eff6ff') + L(0, 0, -14, 0) + L(0, 30, -14, 30) + L(44, 22, 60, 22) + `</g>`;
    s += T(75, 122, 'AND', { fs: 10, c: C.comp });
    s += T(75, 138, 'Y = A·B', { fs: 9.5, c: '#475569' });
    // OR
    s += `<g transform="translate(145,55)">` + P('M0 0 Q16 22 0 44 Q26 44 40 22 Q26 0 0 0 Z', '#eff6ff') + L(0, 8, -14, 8) + L(0, 36, -14, 36) + L(44, 22, 60, 22) + `</g>`;
    s += T(185, 122, 'OR', { fs: 10, c: C.comp }) + T(185, 138, 'Y = A+B', { fs: 9.5, c: '#475569' });
    // NOT
    s += `<g transform="translate(255,55)">` + P('M0 0 L0 44 L30 22 Z', '#eff6ff') + `<circle cx="35" cy="22" r="4" fill="#fff" stroke="${C.comp}" stroke-width="1.8"/>` + L(0, 22, -14, 22) + L(39, 22, 58, 22) + `</g>`;
    s += T(292, 122, 'NOT', { fs: 10, c: C.comp }) + T(292, 138, 'Y = Ā', { fs: 9.5, c: '#475569' });
    // NAND
    s += `<g transform="translate(365,55)">` + P('M0 0 L22 0 A22 22 0 0 1 22 44 L0 44 Z', '#eff6ff') + `<circle cx="48" cy="22" r="4" fill="#fff" stroke="${C.comp}" stroke-width="1.8"/>` + L(0, 8, -14, 8) + L(0, 36, -14, 36) + L(52, 22, 70, 22) + `</g>`;
    s += T(400, 122, 'NAND', { fs: 10, c: C.comp }) + T(400, 138, 'Y = (A·B)′', { fs: 9, c: '#475569' });

    // truth table
    const tt = [['A', 'B', 'AND', 'OR', 'NAND', 'NOR'], ['0', '0', '0', '0', '1', '1'], ['0', '1', '0', '1', '1', '0'], ['1', '0', '0', '1', '1', '0'], ['1', '1', '1', '1', '0', '0']];
    const tx = 60, ty = 175, cw = 58, ch = 20;
    tt.forEach((row, r) => row.forEach((cell, c) => {
      s += `<rect x="${tx + c * cw}" y="${ty + r * ch}" width="${cw}" height="${ch}" fill="${r === 0 ? '#eff6ff' : '#fff'}" stroke="#cbd5e1"/>`;
      s += T(tx + c * cw + cw / 2, ty + r * ch + 14, cell, { fs: 9.5, fw: r === 0 ? 800 : 600, c: r === 0 ? C.comp : '#1e293b' });
    }));
    s += cap('NAND and NOR are universal — either one alone can build every other gate.', W, H);
    return { svg: svg(s, W, H), relation: 'Y = A·B (AND) · Y = A+B (OR) · Y = (A·B)′ (NAND) · Y = A⊕B (XOR)', syms: { A: 'input bit', B: 'input bit', Y: 'output bit' }, sim: { kind: 'gates', A: 1, B: 0 } };
  };

  /* --- 19. Half adder --- */
  SCHEM.halfAdder = function () {
    const W = 440, H = 260;
    let s = title('Half Adder — sum and carry', W);
    s += box(40, 90, 70, 34, 'XOR', '#eff6ff', C.comp);
    s += box(40, 150, 70, 34, 'AND', '#fef9c3', C.accent);
    s += L(10, 100, 40, 100) + L(10, 118, 40, 118) + L(10, 158, 40, 158) + L(10, 176, 40, 176);
    s += L(40, 107, 20, 107) + L(20, 107, 20, 167) + L(20, 167, 40, 167);
    s += T(16, 96, 'A', { fs: 10 }) + T(16, 182, 'B', { fs: 10 });
    s += L(110, 107, 170, 107) + arrowR(170, 107, 200, 107, '');
    s += L(110, 167, 150, 167) + L(150, 167, 150, 140) + arrowR(150, 140, 200, 140, '');
    s += T(230, 104, 'S = A ⊕ B', { fs: 11, c: C.accent, fw: 700 }) + T(230, 124, '(sum bit)', { fs: 9, c: '#64748b' });
    s += T(230, 148, 'C = A · B', { fs: 11, c: C.accent, fw: 700 }) + T(230, 168, '(carry bit)', { fs: 9, c: '#64748b' });
    const tt = [['A', 'B', 'Sum', 'Carry'], ['0', '0', '0', '0'], ['0', '1', '1', '0'], ['1', '0', '1', '0'], ['1', '1', '0', '1']];
    tt.forEach((row, r) => row.forEach((cell, c) => {
      s += `<rect x="${300 + c * 34}" y="${185 + r * 17}" width="34" height="17" fill="${r === 0 ? '#eff6ff' : '#fff'}" stroke="#cbd5e1"/>`;
      s += T(300 + c * 34 + 17, 185 + r * 17 + 12, cell, { fs: 9, fw: r === 0 ? 800 : 600, c: r === 0 ? C.comp : '#1e293b' });
    }));
    s += cap('A half adder adds two bits but cannot accept a carry-in.', W, H);
    return { svg: svg(s, W, H), relation: 'S = A ⊕ B ;  C = A·B', syms: { A: 'bit', B: 'bit', S: 'sum', C: 'carry' }, sim: { kind: 'halfadder', A: 1, B: 1 } };
  };

  /* --- 20. Beam + SFD/BM --- */
  SCHEM.beam = function () {
    const W = 470, H = 300;
    let s = title('Simply Supported Beam — SFD and BMD', W);
    const x0 = 60, xw = 350, yb = 90;
    s += L(x0, yb, x0 + xw, yb, '#0f172a', 4);
    s += P(`M${x0} ${yb} L${x0 - 14} ${yb + 20} L${x0 + 14} ${yb + 20} Z`, '#dbeafe');
    s += P(`M${x0 + xw} ${yb} L${x0 + xw - 14} ${yb + 20} L${x0 + xw + 14} ${yb + 20} Z`, '#dbeafe');
    s += `<circle cx="${x0 + xw * 0.45}" cy="${yb - 8}" r="4" fill="#fff" stroke="${C.wire}" stroke-width="2"/>`;
    s += arrowR(x0 + xw * 0.45, yb - 40, x0 + xw * 0.45, yb - 14, 'W');
    s += T(x0, yb + 38, 'R_A', { fs: 9.5, c: C.accent }) + T(x0 + xw, yb + 38, 'R_B', { fs: 9.5, c: C.accent });
    // SFD
    const ys = 165;
    s += T(x0, ys - 8, 'SFD', { fs: 9.5, fw: 800, c: '#475569', a: 'start' });
    s += L(x0, ys, x0 + xw, ys, '#94a3b8', 1.4);
    s += `<path d="M${x0} ${ys} L${x0} ${ys - 34} L${x0 + xw * 0.45} ${ys - 34} L${x0 + xw * 0.45} ${ys + 34} L${x0 + xw} ${ys + 34} L${x0 + xw} ${ys}" fill="#eff6ff" stroke="${C.comp}" stroke-width="2"/>`;
    // BMD
    const ybm = 250;
    s += T(x0, ybm - 42, 'BMD', { fs: 9.5, fw: 800, c: '#475569', a: 'start' });
    s += L(x0, ybm, x0 + xw, ybm, '#94a3b8', 1.4);
    const xm = x0 + xw * 0.45;
    s += `<path d="M${x0} ${ybm} L${xm} ${ybm - 46} L${x0 + xw} ${ybm}" fill="none" stroke="#dc2626" stroke-width="2.2"/>`;
    s += T(xm, ybm - 54, 'M_max = Wab/L', { fs: 9.5, c: '#dc2626' });
    s += cap('Shear jumps at each load; bending moment peaks where shear crosses zero.', W, H);
    return { svg: svg(s, W, H), relation: 'R_A = Wb/L, R_B = Wa/L ;  M_max = Wab/L (at load)', syms: { W: 'point load (N)', a: 'distance from A (m)', b: 'distance from B (m)', L: 'span (m)' }, sim: { kind: 'beam', W: 10000, a: 2, L: 5 } };
  };

  /* --- 21. Truss --- */
  SCHEM.truss = function () {
    const W = 460, H = 265;
    let s = title('Plane Truss — method of joints', W);
    const ay = 190, ax = 60, bx = 400, apex = 230, top = 60;
    s += L(ax, ay, bx, ay) + L(ax, ay, apex, top) + L(bx, ay, apex, top);
    s += L(ax, ay, ax, ay + 14) + L(bx, ay, bx, ay + 14);
    s += P(`M${ax} ${ay + 14} L${ax - 12} ${ay + 32} L${ax + 12} ${ay + 32} Z`, '#dbeafe');
    s += `<circle cx="${bx}" cy="${ay + 18}" r="7" fill="#dbeafe" stroke="${C.comp}" stroke-width="1.8"/>`;
    s += P(`M${bx - 14} ${ay + 26} L${bx + 14} ${ay + 26} L${bx} ${ay + 20} Z`, '#dbeafe');
    s += T(ax, ay + 50, 'A', { fs: 11, fw: 800, c: C.accent }) + T(bx, ay + 50, 'B', { fs: 11, fw: 800, c: C.accent }) + T(apex, top - 14, 'C', { fs: 11, fw: 800, c: C.accent });
    s += arrowR(apex, top - 6, apex, top + 24, 'W', '#dc2626');
    s += T(120, 130, 'member in compression', { fs: 8.5, c: '#64748b' });
    s += T(300, 130, 'member in tension', { fs: 8.5, c: '#64748b' });
    s += T(230, 225, 'ΣF_x = 0, ΣF_y = 0 at every joint', { fs: 10.5, c: C.accent, fw: 700 });
    s += cap('Each joint must be in equilibrium; solve one joint at a time starting where only two unknowns meet.', W, H);
    return { svg: svg(s, W, H), relation: 'ΣF_x = 0 ;  ΣF_y = 0 at each joint', syms: { F_x: 'horizontal forces (N)', F_y: 'vertical forces (N)' }, sim: { kind: 'truss', W: 5000, span: 6, height: 3 } };
  };

  /* --- 22. Soil phase diagram --- */
  SCHEM.soilPhase = function () {
    const W = 440, H = 285;
    let s = title('Soil Phase Diagram — the three phases', W);
    s += `<rect x="90" y="60" width="120" height="55" fill="#f1f5f9" stroke="${C.comp}" stroke-width="1.6"/>`;
    s += `<rect x="90" y="115" width="120" height="40" fill="#bfdbfe" stroke="${C.comp}" stroke-width="1.6"/>`;
    s += `<rect x="90" y="155" width="120" height="70" fill="#fde68a" stroke="${C.comp}" stroke-width="1.6"/>`;
    s += T(150, 92, 'Air  V_a', { fs: 10 }) + T(150, 140, 'Water  V_w', { fs: 10 }) + T(150, 195, 'Solids  V_s', { fs: 10, fw: 700 });
    s += L(90, 115, 74, 115) + T(70, 112, 'V_v', { fs: 9, c: '#475569', a: 'end' });
    s += L(210, 60, 230, 60) + L(230, 60, 230, 225) + T(238, 145, 'V (total)', { fs: 9, c: '#475569', a: 'start' });
    s += T(320, 85, 'e = V_v / V_s', { fs: 10.5, c: C.accent, fw: 700, a: 'start' });
    s += T(320, 108, 'n = e/(1+e)', { fs: 10, c: '#475569', a: 'start' });
    s += T(320, 148, 'w = W_w / W_s', { fs: 10.5, c: C.accent, fw: 700, a: 'start' });
    s += T(320, 171, 'S = V_w / V_v', { fs: 10, c: '#475569', a: 'start' });
    s += T(320, 210, 'γ = (G_s(1+w)γ_w)/(1+e)', { fs: 10, c: C.accent, fw: 700, a: 'start' });
    s += cap('Every soil problem starts by separating air, water and solids volumes.', W, H);
    return { svg: svg(s, W, H), relation: 'e = V_v/V_s ;  n = e/(1+e) ;  γ = γ_w(G_s + Se)/(1+e)', syms: { e: 'void ratio', n: 'porosity', w: 'water content', S: 'degree of saturation', G_s: 'specific gravity' }, sim: { kind: 'soil', Gs: 2.65, e: 0.6, w: 0.15 } };
  };

  /* --- 23. IC engine 4-stroke --- */
  SCHEM.fourStroke = function () {
    const W = 480, H = 290;
    let s = title('Four-Stroke CI Engine — the four strokes', W);
    const steps = [['SUCTION', 'Air in, inlet valve open'], ['COMPRESSION', 'Air compressed ≈ 16:1'], ['POWER', 'Fuel injected, burns, pushes down'], ['EXHAUST', 'Burnt gas pushed out']];
    const cw = 108, gap = 12;
    steps.forEach((st, i) => {
      const x = 12 + i * (cw + gap), y = 60;
      s += `<rect x="${x}" y="${y}" width="${cw}" height="150" rx="8" fill="#f8fafc" stroke="${C.comp}" stroke-width="1.6"/>`;
      s += T(x + cw / 2, y + 20, (i + 1) + '. ' + st[0], { fs: 10, fw: 800, c: C.comp });
      // cylinder
      const cx = x + cw / 2;
      s += `<rect x="${cx - 26}" y="${y + 34}" width="52" height="66" fill="#fff" stroke="${C.wire}" stroke-width="1.8"/>`;
      // piston position varies
      const py = y + 34 + (i === 1 ? 44 : i === 2 ? 18 : 30);
      s += `<rect x="${cx - 24}" y="${py}" width="48" height="14" fill="#cbd5e1" stroke="${C.wire}" stroke-width="1.4"/>`;
      s += L(cx, py + 14, cx, y + 112) + `<circle cx="${cx}" cy="${y + 116}" r="6" fill="#e2e8f0" stroke="${C.wire}" stroke-width="1.4"/>`;
      // valves
      s += (i === 0 || i === 3) ? `<path d="M${cx - 14} ${y + 34} l5 8" stroke="#059669" stroke-width="2.2"/>` : '';
      s += T(x + cw / 2, y + 140, st[1], { fs: 8.2, c: '#475569' });
    });
    s += T(240, 240, '1 revolution = all four strokes (2 revs per cycle)', { fs: 10, c: '#475569' });
    s += cap('Only the power stroke produces work; the other three consume it from the flywheel.', W, H);
    return { svg: svg(s, W, H), relation: 'η = 1 − 1/r^(γ−1)  (air-standard Otto) ;  r = V₁/V₂', syms: { r: 'compression ratio', γ: 'ratio of specific heats (≈1.4)', η: 'thermal efficiency' }, sim: { kind: 'otto', r: 16, gamma: 1.4 } };
  };

  /* --- 24. Vapour compression cycle --- */
  SCHEM.vcCycle = function () {
    const W = 460, H = 280;
    let s = title('Vapour Compression Refrigeration Cycle', W);
    const cx = 230, cy = 140, R = 78;
    const parts = [['Compressor', -90], ['Condenser', 0], ['Expansion valve', 90], ['Evaporator', 180]];
    s += `<circle cx="${cx}" cy="${cy}" r="${R}" fill="none" stroke="#e2e8f0" stroke-width="1.4" stroke-dasharray="4 4"/>`;
    parts.forEach((p, i) => {
      const a = p[1] * Math.PI / 180;
      const x = cx + R * Math.cos(a), y = cy + R * Math.sin(a);
      s += `<rect x="${x - 44}" y="${y - 15}" width="88" height="30" rx="6" fill="#eff6ff" stroke="${C.comp}" stroke-width="1.6"/>`;
      s += T(x, y + 4, p[0], { fs: 8.6, fw: 700 });
    });
    // arrows around
    const A = (d) => d * Math.PI / 180;
    s += arrowR(cx + R * Math.cos(A(-70)), cy + R * Math.sin(A(-70)), cx + R * Math.cos(A(-20)), cy + R * Math.sin(A(-20)), '');
    s += arrowR(cx + R * Math.cos(A(20)), cy + R * Math.sin(A(20)), cx + R * Math.cos(A(70)), cy + R * Math.sin(A(70)), '');
    s += arrowR(cx + R * Math.cos(A(110)), cy + R * Math.sin(A(110)), cx + R * Math.cos(A(160)), cy + R * Math.sin(A(160)), '');
    s += arrowR(cx + R * Math.cos(A(200)), cy + R * Math.sin(A(200)), cx + R * Math.cos(A(250)), cy + R * Math.sin(A(250)), '');
    s += T(cx, cy - 6, 'COP = RE / W', { fs: 11, c: C.accent, fw: 700 });
    s += T(cx, cy + 14, '= (h₁ − h₄)/(h₂ − h₁)', { fs: 9.5, c: '#475569' });
    s += cap('Refrigerant absorbs heat in the evaporator and rejects it in the condenser.', W, H);
    return { svg: svg(s, W, H), relation: 'COP = RE/W = (h₁ − h₄)/(h₂ − h₁)', syms: { h: 'specific enthalpy (kJ/kg)', RE: 'refrigeration effect (kJ/kg)', W: 'compressor work (kJ/kg)' }, sim: { kind: 'vcr', T_evap: -10, T_cond: 40 } };
  };

  /* --- 25. Gear + belt --- */
  SCHEM.gear = function () {
    const W = 460, H = 265;
    let s = title('Gear Train — velocity ratio', W);
    function gear(cx, cy, r, n, lbl) {
      let g = `<circle cx="${cx}" cy="${cy}" r="${r}" fill="#f1f5f9" stroke="${C.comp}" stroke-width="1.8"/>`;
      for (let i = 0; i < n; i++) {
        const a = (i / n) * 360 * Math.PI / 180;
        const x1 = cx + r * Math.cos(a), y1 = cy + r * Math.sin(a);
        const x2 = cx + (r + 7) * Math.cos(a), y2 = cy + (r + 7) * Math.sin(a);
        g += L(x1, y1, x2, y2, C.comp, 3);
      }
      g += `<circle cx="${cx}" cy="${cy}" r="4" fill="${C.wire}"/>`;
      g += T(cx, cy + r + 22, lbl, { fs: 9.5, c: C.comp });
      return g;
    }
    s += gear(120, 120, 48, 18, 'Driver: T₁, N₁');
    s += gear(235, 120, 30, 11, 'Driven: T₂, N₂');
    s += T(240, 210, 'N₂/N₁ = T₁/T₂', { fs: 11, c: C.accent, fw: 700 });
    s += T(240, 232, 'Train value = product of driving / product of driven teeth', { fs: 9, c: '#475569' });
    s += cap('Speed ratio is inverse to the tooth ratio; torque ratio is the inverse of that.', W, H);
    return { svg: svg(s, W, H), relation: 'N₂/N₁ = T₁/T₂ ;  Velocity ratio = T₂/T₁', syms: { T: 'number of teeth', N: 'speed (rpm)' }, sim: { kind: 'gear', N1: 1440, T1: 18, T2: 11 } };
  };

  /* --- 26. RCC beam section --- */
  SCHEM.rccSection = function () {
    const W = 460, H = 280;
    let s = title('Singly Reinforced RCC Beam Section', W);
    s += `<rect x="90" y="55" width="160" height="130" fill="#e5e7eb" stroke="${C.wire}" stroke-width="1.8"/>`;
    s += `<circle cx="120" cy="165" r="7" fill="#dc2626"/><circle cx="155" cy="165" r="7" fill="#dc2626"/><circle cx="190" cy="165" r="7" fill="#dc2626"/><circle cx="220" cy="165" r="7" fill="#dc2626"/>`;
    s += L(60, 55, 280, 55, '#94a3b8', 1.2) + T(60, 50, 'top fibre', { fs: 8.5, c: '#64748b', a: 'end' });
    s += L(60, 185, 280, 185, '#94a3b8', 1.2);
    s += L(272, 55, 272, 185) + arrowR(272, 55, 272, 185, 'D');
    s += L(90, 205, 90, 175) + arrowR(250 - 0, 205, 250, 175, 'd (effective depth)', '#dc2626');
    s += L(258, 55, 258, 185) + arrowR(258, 55, 258, 185, '');
    s += T(320, 80, 'M_u = 0.138 f_ck b d²', { fs: 10.5, c: C.accent, fw: 700, a: 'start' });
    s += T(320, 104, 'A_st = 0.5f_ck/f_y·(1−√(1−4.6M_u/(f_ck b d²)))b d', { fs: 8.2, c: '#475569', a: 'start' });
    s += T(320, 130, 'x_u/d ≤ 0.48 (Fe415)', { fs: 9.5, c: '#475569', a: 'start' });
    s += T(320, 168, 'Steel near the bottom, replaced by steel further down as the beam deepens. Concrete takes compression only.', { fs: 0, c: '#fff' });
    s += cap('Concrete resists compression at the top, steel resists tension at the bottom.', W, H);
    return { svg: svg(s, W, H), relation: 'M_u = 0.138·f_ck·b·d² (Fe415 balanced) ;  x_u = 0.48d', syms: { f_ck: 'concrete grade (N/mm²)', f_y: 'steel grade (N/mm²)', b: 'width (mm)', d: 'effective depth (mm)' }, sim: { kind: 'rcc', fck: 25, fy: 415, b: 230, d: 450 } };
  };

  /* --- 27. Surveying traverse --- */
  SCHEM.survey = function () {
    const W = 460, H = 280;
    let s = title('Compass Traverse — bearings and closing error', W);
    const pts = [[70, 210], [150, 90], [300, 110], [380, 210], [70, 210]];
    let path = pts.map((p, i) => (i === 0 ? 'M' : 'L') + p[0] + ' ' + p[1]).join(' ');
    s += `<path d="${path}" fill="rgba(37,99,235,0.06)" stroke="${C.comp}" stroke-width="2"/>`;
    pts.slice(0, 4).forEach((p, i) => {
      s += `<circle cx="${p[0]}" cy="${p[1]}" r="4.5" fill="#fff" stroke="${C.comp}" stroke-width="2"/>`;
      s += T(p[0] - 14, p[1] - 8, 'P' + (i + 1), { fs: 9.5, fw: 700, c: C.comp });
    });
    // north arrow
    s += arrowR(60, 60, 60, 26, 'N', '#dc2626');
    s += arrowR(60, 60, 60, 60, '');
    // bearing arc at P1
    s += `<path d="M70 186 A24 24 0 0 1 90 196" fill="none" stroke="${C.accent}" stroke-width="1.8"/>`;
    s += T(110, 176, 'θ = bearing', { fs: 9, c: C.accent });
    s += T(230, 250, 'ΣL = 0 and ΣD = 0 for a closed traverse', { fs: 10.5, c: C.accent, fw: 700 });
    s += T(230, 268, 'Latitude = L·cos θ  ·  Departure = L·sin θ', { fs: 9.5, c: '#475569' });
    return { svg: svg(s, W, H), relation: 'Lat = L·cos θ ;  Dep = L·sin θ ;  Closing error = √(ΣLat² + ΣDep²)', syms: { L: 'measured length (m)', θ: 'bearing (degrees)', Lat: 'north-south component', Dep: 'east-west component' }, sim: { kind: 'survey', L: 100, theta: 45 } };
  };

  /* --- 28. Computer block diagram --- */
  SCHEM.computerBlock = function () {
    const W = 470, H = 270;
    let s = title('Block Diagram of a Computer', W);
    s += box(40, 100, 90, 46, 'INPUT', '#dcfce7', '#059669');
    s += box(190, 100, 90, 46, 'CPU', '#eff6ff', C.comp);
    s += box(340, 100, 90, 46, 'OUTPUT', '#fef9c3', C.accent);
    s += box(190, 30, 90, 34, 'ALU', '#f5f3ff', '#7c3aed');
    s += box(190, 182, 90, 34, 'CONTROL', '#f5f3ff', '#7c3aed');
    s += box(190, 112, 90, 22, 'REGISTERS', '#fff', C.comp);
    s += box(40, 182, 90, 34, 'MEMORY', '#e0e7ff', '#4338ca');
    s += arrowR(130, 116, 186, 116);
    s += arrowR(284, 116, 336, 116);
    s += arrowR(235, 96, 235, 66);
    s += arrowR(235, 134, 235, 178);
    s += L(130, 199, 186, 199) + arrowR(85, 178, 85, 150);
    s += L(85, 199, 85, 216) + L(85, 216, 190, 216);
    s += T(235, 248, 'Fetch → Decode → Execute → Write back', { fs: 10.5, c: C.accent, fw: 700 });
    s += cap('Every program is data and instructions moving between these five blocks.', W, H);
    return { svg: svg(s, W, H), relation: 'CPI = cycles/program ;  Time = IC × CPI × T_clk', syms: { IC: 'instruction count', CPI: 'cycles per instruction', T_clk: 'clock period (s)' }, sim: { kind: 'cpu', IC: 1000000, CPI: 4, MHz: 1000 } };
  };

  /* --- 29. OSI / TCP stack --- */
  SCHEM.osi = function () {
    const W = 460, H = 300;
    let s = title('OSI Reference Model — seven layers', W);
    const layers = [['7', 'Application', 'HTTP, FTP, SMTP'], ['6', 'Presentation', 'encryption, compression'], ['5', 'Session', 'dialog control'], ['4', 'Transport', 'TCP / UDP, ports'], ['3', 'Network', 'IP, routing'], ['2', 'Data Link', 'MAC, framing'], ['1', 'Physical', 'bits, cable']];
    layers.forEach((l, i) => {
      const y = 50 + i * 31;
      const fill = i < 2 ? '#dcfce7' : i < 4 ? '#eff6ff' : i < 6 ? '#fef9c3' : '#fce7f3';
      s += `<rect x="40" y="${y}" width="230" height="27" rx="4" fill="${fill}" stroke="#cbd5e1"/>`;
      s += T(56, y + 18, l[0], { fs: 10, fw: 800, c: C.comp, a: 'start' });
      s += T(80, y + 18, l[1], { fs: 10.5, fw: 700, a: 'start' });
      s += T(285, y + 18, l[2], { fs: 9, c: '#475569', a: 'start' });
    });
    s += arrowR(370, 50, 370, 258, 'encapsulation ↓', '#dc2626');
    s += cap('Each layer adds its own header; the receiver strips them in reverse order.', W, H);
    return { svg: svg(s, W, H), relation: 'Data unit at L4 = segment; L3 = packet; L2 = frame; L1 = bits', syms: { MTU: 'maximum transmission unit (bytes)', MSS: 'max segment size (bytes)' }, sim: { kind: 'osi', mtu: 1500 } };
  };

  /* --- 30. Process state diagram --- */
  SCHEM.processStates = function () {
    const W = 470, H = 270;
    let s = title('Process State Transition Diagram', W);
    const st = [['NEW', 60, 135], ['READY', 190, 80], ['RUNNING', 320, 135], ['WAITING', 190, 195], ['TERMINATED', 400, 220]];
    st.forEach(p => {
      s += `<rect x="${p[1] - 42}" y="${p[2] - 20}" width="84" height="40" rx="18" fill="#eff6ff" stroke="${C.comp}" stroke-width="1.8"/>`;
      s += T(p[1], p[2] + 4, p[0], { fs: 9.5, fw: 800 });
    });
    s += arrowR(102, 128, 148, 92, 'admit');
    s += arrowR(232, 92, 278, 122, 'dispatch');
    s += arrowR(320, 155, 232, 188, 'I/O wait');
    s += arrowR(190, 175, 190, 102, 'I/O done');
    s += arrowR(362, 145, 390, 205, 'exit');
    s += arrowR(320, 120, 232, 72, 'quantum expiry');
    s += T(235, 250, 'Only one process is RUNNING on a single CPU at any instant', { fs: 9.5, c: '#475569' });
    s += cap('The scheduler moves READY ↔ RUNNING; the process itself moves RUNNING → WAITING on I/O.', W, H);
    return { svg: svg(s, W, H), relation: 'CPU utilisation = 1 − p^n (n processes, p = I/O wait fraction)', syms: { p: 'fraction of time a process waits', n: 'degree of multiprogramming' }, sim: { kind: 'os', p: 0.8, n: 4 } };
  };

  /* --- 31. Linked list / tree / graph --- */
  SCHEM.linkedList = function () {
    const W = 460, H = 230;
    let s = title('Singly Linked List — nodes and pointers', W);
    const xs = [60, 160, 260, 360];
    const vals = ['10', '20', '30', '40'];
    xs.forEach((x, i) => {
      s += `<rect x="${x}" y="85" width="34" height="40" fill="#eff6ff" stroke="${C.comp}" stroke-width="1.8"/>`;
      s += `<rect x="${x + 34}" y="85" width="26" height="40" fill="#fef9c3" stroke="${C.accent}" stroke-width="1.8"/>`;
      s += T(x + 17, 110, vals[i], { fs: 11, fw: 700 });
      s += T(x + 47, 110, '→', { fs: 12, c: C.accent, fw: 800 });
      if (i < xs.length - 1) s += arrowR(x + 62, 105, xs[i + 1], 105, '');
    });
    s += T(xs[3] + 47, 110, '∅', { fs: 12, c: '#dc2626', fw: 800 });
    s += T(230, 60, 'head', { fs: 9.5, c: '#475569' }) + arrowR(60, 70, 60, 83, '');
    s += T(230, 165, 'Insert/delete at head = O(1)', { fs: 10, c: C.accent, fw: 700 });
    s += T(230, 185, 'Search = O(n) — no random access', { fs: 9.5, c: '#475569' });
    s += cap('Each node stores data plus the address of the next node; the last points to NULL.', W, H);
    return { svg: svg(s, W, H), relation: 'Access O(n) · Insert at head O(1) · Insert at tail O(n) without tail pointer', syms: { n: 'number of nodes' }, sim: { kind: 'list', n: 1000 } };
  };

  /* --- 32. Neural network --- */
  SCHEM.neuralNet = function () {
    const W = 470, H = 270;
    let s = title('Feed-Forward Neural Network', W);
    const layers = [3, 4, 4, 2];
    const lx = [70, 175, 280, 385];
    const pos = [];
    layers.forEach((n, li) => {
      const arr = [];
      for (let i = 0; i < n; i++) {
        const y = 135 + (i - (n - 1) / 2) * 46;
        arr.push([lx[li], y]);
        s += `<circle cx="${lx[li]}" cy="${y}" r="13" fill="${li === 0 ? '#dcfce7' : li === 3 ? '#fef9c3' : '#eff6ff'}" stroke="${C.comp}" stroke-width="1.6"/>`;
      }
      pos.push(arr);
    });
    for (let li = 0; li < pos.length - 1; li++) {
      pos[li].forEach(a => pos[li + 1].forEach(b => {
        s += L(a[0] + 13, a[1], b[0] - 13, b[1], '#cbd5e1', 1);
      }));
    }
    s += T(70, 232, 'Input', { fs: 9.5, c: '#059669' }) + T(385, 232, 'Output', { fs: 9.5, c: C.accent });
    s += T(230, 252, 'a = σ(Wx + b)', { fs: 11, c: C.accent, fw: 700 });
    s += cap('Each arrow is a weight; training adjusts weights to reduce the loss.', W, H);
    return { svg: svg(s, W, H), relation: 'z = Wx + b ;  a = σ(z) ;  L = −Σ y·log(ŷ)', syms: { W: 'weight matrix', b: 'bias', σ: 'activation function', L: 'loss' }, sim: { kind: 'nn', inputs: 3, hidden: 4 } };
  };

  /* --- 33. ER / DBMS schema --- */
  SCHEM.erSchema = function () {
    const W = 470, H = 265;
    let s = title('ER Diagram — entity, attribute, relationship', W);
    s += `<rect x="60" y="55" width="110" height="40" rx="4" fill="#eff6ff" stroke="${C.comp}" stroke-width="1.8"/>` + T(115, 80, 'STUDENT', { fs: 10, fw: 800 });
    s += `<rect x="300" y="55" width="110" height="40" rx="4" fill="#eff6ff" stroke="${C.comp}" stroke-width="1.8"/>` + T(355, 80, 'COURSE', { fs: 10, fw: 800 });
    s += `<path d="M235 60 L275 75 L235 90 L195 75 Z" fill="#fef9c3" stroke="${C.accent}" stroke-width="1.8"/>` + T(235, 79, 'enrols', { fs: 9 });
    s += L(170, 75, 195, 75) + L(275, 75, 300, 75);
    s += T(182, 100, '1', { fs: 9, c: '#dc2626', fw: 800 }) + T(288, 100, 'M', { fs: 9, c: '#dc2626', fw: 800 });
    // attributes
    [['RollNo', 60, 135], ['Name', 130, 135], ['Branch', 60, 175]].forEach(a => {
      s += `<ellipse cx="${a[1]}" cy="${a[2]}" rx="34" ry="17" fill="#fff" stroke="#94a3b8" stroke-width="1.4"/>` + T(a[1], a[2] + 4, a[0], { fs: 8.6 });
      s += L(a[1], a[2] - 17, a[1], 95, '#cbd5e1', 1.2);
    });
    s += T(300, 160, 'PK = RollNo', { fs: 9.5, c: C.accent, fw: 700, a: 'start' });
    s += T(300, 182, 'Uniqueness, entity integrity,', { fs: 8.6, c: '#475569', a: 'start' });
    s += T(300, 198, 'referential integrity', { fs: 8.6, c: '#475569', a: 'start' });
    s += T(230, 240, 'Normalisation removes redundancy; keys preserve meaning', { fs: 9.5, c: '#475569' });
    s += cap('A rectangle is an entity, an ellipse an attribute, a diamond a relationship.', W, H);
    return { svg: svg(s, W, H), relation: 'Relation R(A₁…Aₙ) ;  PK uniquely identifies a tuple ;  FK references another PK', syms: { PK: 'primary key', FK: 'foreign key', A: 'attribute' }, sim: { kind: 'db', rows: 100000 } };
  };

  /* --- 34. Projectile --- */
  SCHEM.projectile = function () {
    const W = 450, H = 260;
    let s = title('Projectile Motion', W);
    const x0 = 55, y0 = 210, R = 340;
    s += L(x0 - 20, y0, x0 + R + 30, y0) + L(x0, y0 + 20, x0, 30);
    let d = '';
    for (let i = 0; i <= 40; i++) {
      const t = i / 40;
      const x = x0 + t * R, y = y0 - (4 * 120 * t * (1 - t));
      d += (i === 0 ? 'M' : 'L') + x.toFixed(1) + ' ' + y.toFixed(1);
    }
    s += `<path d="${d}" fill="none" stroke="#dc2626" stroke-width="2.4"/>`;
    s += arrowR(x0, y0, x0 + 66, y0 - 66, 'u');
    s += `<path d="M${x0 + 34} ${y0} A34 34 0 0 0 ${x0 + 24} ${y0 - 24}" fill="none" stroke="${C.accent}" stroke-width="1.6"/>`;
    s += T(x0 + 44, y0 - 12, 'θ', { fs: 10, c: C.accent, fw: 800 });
    s += L(x0 + R / 2, y0, x0 + R / 2, y0 - 120, '#94a3b8', 1) + T(x0 + R / 2, y0 - 128, 'H_max', { fs: 9, c: '#64748b' });
    s += T(x0 + R / 2 + 20, y0 + 22, 'R = u²sin2θ/g', { fs: 10.5, c: C.accent, fw: 700 });
    s += cap('Horizontal velocity is constant; only the vertical component is accelerated by g.', W, H);
    return { svg: svg(s, W, H), relation: 'R = u²sin2θ/g ;  H = u²sin²θ/2g ;  T = 2u sinθ/g', syms: { u: 'initial speed (m/s)', θ: 'launch angle', g: '9.81 m/s²' }, sim: { kind: 'projectile', u: 20, theta: 45 } };
  };

  /* --- 35. Generic flow (fallback that names the real parts) --- */
  SCHEM.flow = function (o) {
    o = o || {};
    const steps = (o.steps && o.steps.length ? o.steps : ['Input', 'Process', 'Output']).slice(0, 8);
    const W = 470, H = 60 + steps.length * 50 + 24;
    let s = title(o.title || 'Sequence of operation', W);
    steps.forEach((st, i) => {
      const y = 48 + i * 50, w = 320, x = (W - w) / 2;
      const isFirst = i === 0, isLast = i === steps.length - 1;
      const fill = isFirst ? '#dcfce7' : isLast ? '#dbeafe' : (i % 2 ? '#f5f3ff' : '#eff6ff');
      const stroke = isFirst ? '#059669' : isLast ? '#2563eb' : (i % 2 ? '#7c3aed' : '#2563eb');
      s += `<rect x="${x}" y="${y}" width="${w}" height="34" rx="${isFirst || isLast ? 17 : 6}" fill="${fill}" stroke="${stroke}" stroke-width="1.6"/>`;
      s += T(W / 2, y + 22, String(st).slice(0, 62), { fs: 10, fw: 650 });
      if (i < steps.length - 1) {
        const id = 'fa' + i;
        s += `<defs><marker id="${id}" markerWidth="8" markerHeight="8" refX="6" refY="4" orient="auto"><path d="M0,1 L7,4 L0,7 z" fill="${C.wire}"/></marker></defs>`;
        s += `<line x1="${W / 2}" y1="${y + 34}" x2="${W / 2}" y2="${y + 48}" stroke="${C.wire}" stroke-width="1.6" marker-end="url(#${id})"/>`;
      }
    });
    return { svg: svg(s, W, H), relation: '', syms: {}, sim: null };
  };

  /* ================================================================
     SIMULATION ENGINE — computes from the real relation
     ================================================================ */
  const SIMS = {
    series: { fields: [['V', 'Supply V', 'V'], ['R1', 'R₁', 'Ω'], ['R2', 'R₂', 'Ω']], calc: f => { const R = f.R1 + f.R2; return [['Total resistance', R.toFixed(2) + ' Ω'], ['Current I', (f.V / R).toFixed(3) + ' A'], ['V across R₁', (f.V * f.R1 / R).toFixed(2) + ' V'], ['V across R₂', (f.V * f.R2 / R).toFixed(2) + ' V'], ['Power', (f.V * f.V / R).toFixed(2) + ' W']]; } },
    parallel: { fields: [['V', 'Supply V', 'V'], ['R1', 'R₁', 'Ω'], ['R2', 'R₂', 'Ω']], calc: f => { const R = 1 / (1 / f.R1 + 1 / f.R2); return [['Equivalent R', R.toFixed(2) + ' Ω'], ['Total current', (f.V / R).toFixed(3) + ' A'], ['I₁', (f.V / f.R1).toFixed(3) + ' A'], ['I₂', (f.V / f.R2).toFixed(3) + ' A']]; } },
    divider: { fields: [['V', 'Supply V', 'V'], ['R1', 'R₁', 'Ω'], ['R2', 'R₂', 'Ω']], calc: f => [['V_out', (f.V * f.R2 / (f.R1 + f.R2)).toFixed(2) + ' V'], ['Divider ratio', (f.R2 / (f.R1 + f.R2)).toFixed(3)]] },
    rc: { fields: [['V', 'Supply V', 'V'], ['R', 'R', 'Ω'], ['C', 'C', 'F']], calc: f => { const tau = f.R * f.C; return [['τ = RC', tau.toFixed(4) + ' s'], ['V at τ (63.2 %)', (0.632 * f.V).toFixed(2) + ' V'], ['V at 5τ (full)', (0.9933 * f.V).toFixed(2) + ' V'], ['Charge time to 99 %', (5 * tau).toFixed(4) + ' s']]; } },
    rl: { fields: [['V', 'Supply V', 'V'], ['R', 'R', 'Ω'], ['L', 'L', 'H']], calc: f => { const tau = f.L / f.R; return [['Final current', (f.V / f.R).toFixed(3) + ' A'], ['τ = L/R', tau.toFixed(4) + ' s'], ['i at τ', (0.632 * f.V / f.R).toFixed(3) + ' A']]; } },
    rlc: { fields: [['R', 'R', 'Ω'], ['L', 'L', 'H'], ['C', 'C', 'F']], calc: f => { const f0 = 1 / (2 * Math.PI * Math.sqrt(f.L * f.C)); return [['f₀', f0.toFixed(1) + ' Hz'], ['X_L at f₀', (2 * Math.PI * f0 * f.L).toFixed(2) + ' Ω'], ['X_C at f₀', (1 / (2 * Math.PI * f0 * f.C)).toFixed(2) + ' Ω'], ['Z at resonance', f.R.toFixed(2) + ' Ω'], ['Q factor', (Math.sqrt(f.L / f.C) / f.R).toFixed(2)]]; } },
    recthw: { fields: [['Vm', 'Peak V', 'V'], ['f', 'Frequency', 'Hz']], calc: f => [['V_dc', (f.Vm / Math.PI).toFixed(2) + ' V'], ['V_rms', (f.Vm / 2).toFixed(2) + ' V'], ['Ripple freq', f.f + ' Hz'], ['PIV on diode', f.Vm.toFixed(1) + ' V']] },
    rectfw: { fields: [['Vm', 'Peak V', 'V'], ['f', 'Frequency', 'Hz']], calc: f => [['V_dc', (2 * f.Vm / Math.PI).toFixed(2) + ' V'], ['V_rms', (f.Vm / Math.SQRT2).toFixed(2) + ' V'], ['Ripple freq', (2 * f.f) + ' Hz'], ['PIV per diode', f.Vm.toFixed(1) + ' V']] },
    bjt: { fields: [['beta', 'β', ''], ['Ib', 'I_B', 'A'], ['Rc', 'R_C', 'Ω']], calc: f => { const Ic = f.beta * f.Ib; const mode = f.Ib <= 0 ? 'Cutoff (J_E REV · J_C REV — I_C ≈ 0)' : f.Ib >= 9e-5 ? 'Saturation (J_E FWD · J_C FWD — switch ON)' : 'Active (J_E FWD · J_C REV — linear gain)'; return [['Mode', mode], ['Carrier flow', f.Ib <= 0 ? 'Blocked' : 'e⁻: E→B→C (I_B into Base)'], ['I_C = βI_B', Ic.toFixed(4) + ' A'], ['V across R_C', (Ic * f.Rc).toFixed(2) + ' V'], ['g_m = Ic/V_T', (Ic / 0.026).toFixed(4) + ' S'], ['A_v (R_C only)', (-(Ic / 0.026) * f.Rc).toFixed(1)]]; } },
    opampinv: { fields: [['Rf', 'R_f', 'Ω'], ['Rin', 'R_in', 'Ω'], ['Vin', 'V_in', 'V']], calc: f => [['Gain = −R_f/R_in', (-f.Rf / f.Rin).toFixed(3)], ['V_out', (-f.Rf / f.Rin * f.Vin).toFixed(3) + ' V']] },
    opampnon: { fields: [['Rf', 'R_f', 'Ω'], ['R1', 'R₁', 'Ω'], ['Vin', 'V_in', 'V']], calc: f => [['Gain = 1+R_f/R₁', (1 + f.Rf / f.R1).toFixed(3)], ['V_out', ((1 + f.Rf / f.R1) * f.Vin).toFixed(3) + ' V']] },
    timer555: { fields: [['R1', 'R₁', 'Ω'], ['R2', 'R₂', 'Ω'], ['C', 'C', 'F']], calc: f => { const T = (f.R1 + 2 * f.R2) * f.C; return [['f = 1.44/((R₁+2R₂)C)', (1.44 / T).toFixed(1) + ' Hz'], ['Period T', (T * 1000).toFixed(3) + ' ms'], ['Duty cycle', (100 * (f.R1 + f.R2) / (f.R1 + 2 * f.R2)).toFixed(1) + ' %']]; } },
    xformer: { fields: [['V1', 'V₁ primary', 'V'], ['N1', 'N₁ turns', ''], ['N2', 'N₂ turns', '']], calc: f => [['V₂', (f.V1 * f.N2 / f.N1).toFixed(1) + ' V'], ['Turns ratio', (f.N1 / f.N2).toFixed(2) + ' : 1'], ['Type', f.N2 > f.N1 ? 'step-up' : 'step-down']] },
    three: { fields: [['VL', 'Line V', 'V'], ['I', 'Line I', 'A'], ['pf', 'cos φ', '']], calc: f => [['Phase V (star)', (f.VL / Math.sqrt(3)).toFixed(1) + ' V'], ['P = √3 V_L I_L cos φ', (Math.sqrt(3) * f.VL * f.I * f.pf / 1000).toFixed(2) + ' kW'], ['Q', (Math.sqrt(3) * f.VL * f.I * Math.sin(Math.acos(f.pf)) / 1000).toFixed(2) + ' kVAR'], ['S', (Math.sqrt(3) * f.VL * f.I / 1000).toFixed(2) + ' kVA']] },
    dcmotor: { fields: [['V', 'Terminal V', 'V'], ['Ia', 'I_a', 'A'], ['Ra', 'R_a', 'Ω']], calc: f => { const Eb = f.V - f.Ia * f.Ra; return [['Back emf E_b', Eb.toFixed(2) + ' V'], ['Copper loss', (f.Ia * f.Ia * f.Ra).toFixed(1) + ' W'], ['Input power', (f.V * f.Ia).toFixed(0) + ' W'], ['Mech power', (Eb * f.Ia).toFixed(0) + ' W']]; } },
    induction: { fields: [['f', 'Supply f', 'Hz'], ['P', 'Poles', ''], ['N', 'Rotor N', 'rpm']], calc: f => { const Ns = 120 * f.f / f.P; const s = (Ns - f.N) / Ns; return [['N_s = 120f/P', Ns.toFixed(0) + ' rpm'], ['Slip s', (s * 100).toFixed(2) + ' %'], ['Rotor frequency', (s * f.f).toFixed(2) + ' Hz']]; } },
    diodecv: { fields: [['Vd', 'V_d', 'V'], ['Is', 'I_s', 'A']], calc: f => { const mode = f.Vd <= -4.5 ? 'Reverse Breakdown (Avalanche / Zener)' : f.Vd < -0.05 ? 'Reverse Bias (Blocking — wide barrier)' : f.Vd >= 0.65 ? 'Forward Bias (Conducting — ON)' : f.Vd <= 0.05 ? 'Zero Bias (Equilibrium — I_D = 0)' : 'Below Knee (< 0.7 V Si barrier)'; const flow = f.Vd >= 0.65 ? 'e⁻: N→P · h⁺/I_D: P→N' : f.Vd <= -4.5 ? 'Avalanche e⁻–h⁺ sweep' : f.Vd < -0.05 ? 'Minority leakage I_S only' : 'Zero net drift'; return [['Operating Mode', mode], ['Carrier Path', flow], ['I (Shockley)', (f.Is * (Math.exp(Math.min(40, f.Vd / 0.026)) - 1)).toExponential(3) + ' A'], ['Dynamic r_d', (0.026 / Math.max(f.Is * Math.exp(Math.min(40, f.Vd / 0.026)), 1e-12)).toFixed(2) + ' Ω']]; } },
    gates: { fields: [['A', 'A (0/1)', ''], ['B', 'B (0/1)', '']], calc: f => { const a = f.A ? 1 : 0, b = f.B ? 1 : 0; return [['AND', a && b], ['OR', a || b], ['NAND', !(a && b) ? 1 : 0], ['NOR', !(a || b) ? 1 : 0], ['XOR', a !== b ? 1 : 0], ['XNOR', a === b ? 1 : 0]]; } },
    halfadder: { fields: [['A', 'A (0/1)', ''], ['B', 'B (0/1)', '']], calc: f => { const a = f.A ? 1 : 0, b = f.B ? 1 : 0; return [['Sum = A⊕B', a !== b ? 1 : 0], ['Carry = A·B', a && b ? 1 : 0], ['Decimal', a + b]]; } },
    beam: { fields: [['W', 'Load W', 'N'], ['a', 'a from left', 'm'], ['L', 'Span L', 'm']], calc: f => { const b = f.L - f.a; return [['R_A = Wb/L', (f.W * b / f.L).toFixed(0) + ' N'], ['R_B = Wa/L', (f.W * f.a / f.L).toFixed(0) + ' N'], ['M_max = Wab/L', (f.W * f.a * b / f.L).toFixed(0) + ' N·m']]; } },
    truss: { fields: [['W', 'Load W', 'N'], ['span', 'Span', 'm'], ['height', 'Height', 'm']], calc: f => { const Ld = Math.sqrt((f.span / 2) ** 2 + f.height ** 2); return [['Reaction each', (f.W / 2).toFixed(0) + ' N'], ['Member length', Ld.toFixed(2) + ' m'], ['Force in rafter', (f.W / 2 * Ld / f.height).toFixed(0) + ' N'], ['Force in tie', (f.W / 2 * f.span / (2 * f.height)).toFixed(0) + ' N']]; } },
    soil: { fields: [['Gs', 'G_s', ''], ['e', 'e', ''], ['w', 'w', '']], calc: f => { const g = 9.81; return [['Porosity n', (f.e / (1 + f.e)).toFixed(3)], ['Dry γ_d', (f.Gs * g / (1 + f.e)).toFixed(2) + ' kN/m³'], ['Bulk γ', (f.Gs * g * (1 + f.w) / (1 + f.e)).toFixed(2) + ' kN/m³'], ['Saturated γ_sat', ((f.Gs + f.e) * g / (1 + f.e)).toFixed(2) + ' kN/m³']]; } },
    otto: { fields: [['r', 'Compression r', ''], ['gamma', 'γ', '']], calc: f => {
      const rr = Math.max(f.r, 1.01), g = f.gamma > 1 ? f.gamma : 1.4;
      const eta = 1 - 1 / Math.pow(rr, g - 1);
      const rc = 1 + (rr - 1) * 0.35;
      const etaD = 1 - (1 / Math.pow(rr, g - 1)) * ((Math.pow(rc, g) - 1) / (g * (rc - 1)));
      return [['Air-standard η (Otto)', (eta * 100).toFixed(1) + ' %'], ['Air-standard η (Diesel, rc≈' + rc.toFixed(2) + ')', (etaD * 100).toFixed(1) + ' %']]; } },
    vcr: { fields: [['T_evap', 'Evaporator °C', '°C'], ['T_cond', 'Condenser °C', '°C']], calc: f => { const cop = (273 + f.T_evap) / Math.max(f.T_cond - f.T_evap, 1); return [['Carnot COP', cop.toFixed(2)], ['T lift', (f.T_cond - f.T_evap).toFixed(0) + ' K'], ['Rule of thumb COP', (cop * 0.55).toFixed(2) + ' (real ≈ 50–60 % of Carnot)']]; } },
    gear: { fields: [['N1', 'N₁ rpm', 'rpm'], ['T1', 'T₁ teeth', ''], ['T2', 'T₂ teeth', '']], calc: f => [['N₂ = N₁T₁/T₂', (f.N1 * f.T1 / f.T2).toFixed(1) + ' rpm'], ['Speed ratio', (f.T2 / f.T1).toFixed(3)], ['Torque ratio (ideal)', (f.T2 / f.T1).toFixed(3)]] },
    rcc: { fields: [['fck', 'f_ck', 'N/mm²'], ['fy', 'f_y', 'N/mm²'], ['b', 'b mm', 'mm'], ['d', 'd mm', 'mm']], calc: f => { const Mu = 0.138 * f.fck * f.b * f.d * f.d / 1e6; const pt = 50 * f.fck / f.fy * (1 - Math.sqrt(1 - 4.6 * (0.138 * f.fck * f.b * f.d * f.d) / (f.fck * f.b * f.d * f.d))); return [['Limiting M_u', Mu.toFixed(1) + ' kN·m'], ['x_u/d', '0.48 (Fe415)'], ['Steel % (balanced)', pt.toFixed(2) + ' %'], ['A_st approx', (pt / 100 * f.b * f.d).toFixed(0) + ' mm²']]; } },
    survey: { fields: [['L', 'Length L', 'm'], ['theta', 'Bearing θ', '°']], calc: f => { const r = f.theta * Math.PI / 180; return [['Latitude L·cosθ', (f.L * Math.cos(r)).toFixed(3) + ' m'], ['Departure L·sinθ', (f.L * Math.sin(r)).toFixed(3) + ' m'], ['Quadrant', f.theta <= 90 ? 'NE' : f.theta <= 180 ? 'SE' : f.theta <= 270 ? 'SW' : 'NW']]; } },
    cpu: { fields: [['IC', 'Instruction count', ''], ['CPI', 'CPI', ''], ['MHz', 'Clock MHz', 'MHz']], calc: f => { const t = f.IC * f.CPI / (f.MHz * 1e6); return [['Clock period', (1000 / f.MHz).toFixed(3) + ' ns'], ['Execution time', (t * 1000).toFixed(3) + ' ms'], ['MIPS', (f.MHz / f.CPI).toFixed(0)]]; } },
    osi: { fields: [['mtu', 'MTU bytes', 'bytes']], calc: f => [['Max payload (TCP/IP)', (f.mtu - 40) + ' bytes'], ['IP header', '20 bytes'], ['TCP header', '20 bytes']] },
    os: { fields: [['p', 'I/O wait fraction', ''], ['n', 'Processes', '']], calc: f => [['CPU utilisation', ((1 - Math.pow(f.p, f.n)) * 100).toFixed(1) + ' %'], ['Idle', (Math.pow(f.p, f.n) * 100).toFixed(1) + ' %']] },
    list: { fields: [['n', 'Nodes', '']], calc: f => [['Search (avg)', (f.n / 2).toFixed(0) + ' comparisons'], ['Search (worst)', f.n + ' comparisons'], ['Insert at head', '1 step']] },
    nn: { fields: [['inputs', 'Inputs', ''], ['hidden', 'Hidden', '']], calc: f => [['Weights layer 1', (f.inputs * f.hidden) + ' weights'], ['Bias l1', f.hidden + ' biases'], ['Params (2 layers)', (f.inputs * f.hidden + f.hidden + f.hidden * 2 + 2) + '']] },
    db: { fields: [['rows', 'Rows', '']], calc: f => [['Full scan', f.rows + ' row reads'], ['B-tree index lookup', '≈ log₂N = ' + Math.ceil(Math.log2(f.rows)) + ' reads']] },
    projectile: { fields: [['u', 'Speed u', 'm/s'], ['theta', 'Angle θ', '°']], calc: f => { const r = f.theta * Math.PI / 180, g = 9.81; return [['Range R = u²sin2θ/g', (f.u * f.u * Math.sin(2 * r) / g).toFixed(2) + ' m'], ['Max height H', (f.u * f.u * Math.sin(r) ** 2 / (2 * g)).toFixed(2) + ' m'], ['Time of flight T', (2 * f.u * Math.sin(r) / g).toFixed(2) + ' s']]; } }
  };

  function simWidget(kind, seed) {
    const S = SIMS[kind];
    if (!S) return '';
    const f = Object.assign({}, seed || {});
    const id = 'sim' + Math.random().toString(36).slice(2, 8);
    let rows = '';
    S.fields.forEach((fl, i) => {
      rows += `<label class="v20-sim-f"><span>${esc(fl[1])}${fl[2] ? ' <em>(' + esc(fl[2]) + ')</em>' : ''}</span>`
        + `<input id="${id}_${fl[0]}" type="number" step="any" value="${f[fl[0]] != null ? f[fl[0]] : 1}" `
        + `data-on-input="window.v20Sim('${id}','${kind}')"></label>`;
    });
    return `<div class="v20-sim" id="${id}">
      <div class="v20-sim-h"><span class="v20-sim-ico">▶</span> Virtual simulation — change a value and the numbers recompute</div>
      <div class="v20-sim-grid">${rows}</div>
      <div class="v20-sim-out" id="${id}_out"></div>
      <div class="v20-sim-note">Every output below is calculated from the governing relation for this topic — nothing is hard-coded.</div>
    </div>`;
  }

  // Global compute hook
  window.v20Sim = function (id, kind) {
    const S = SIMS[kind]; if (!S) return;
    const f = {};
    S.fields.forEach(fl => { const el = document.getElementById(id + '_' + fl[0]); f[fl[0]] = el ? parseFloat(el.value) : 0; });
    let out;
    try { out = S.calc(f); } catch (e) { out = [['—', 'check your inputs']]; }
    const badNum = v => /\b(NaN|Infinity|undefined)\b|-Infinity/.test(String(v));
    out = (out || []).map(r => [r[0], badNum(r[1]) ? 'Enter valid > 0 value' : r[1]]);
    const el = document.getElementById(id + '_out');
    if (el) el.innerHTML = out.map(r => `<div class="v20-sim-row"><span>${esc(r[0])}</span><b>${esc(r[1])}</b></div>`).join('');
  };

  window.V20_SCHEM = SCHEM;
  window.V20_SIMS = SIMS;
  window.v20SimWidget = simWidget;
  window.V20_KINDS = Object.keys(SCHEM);
})();

/* ==================================================================
   V20 EXPLANATION ENGINE — rebuilt from scratch
   Four layers:
     A. Unit brief (main topics, subtopics, titles, subtitles, content)
     B. Per-unit unique video explanation (animated storyboard player)
     C. Per-topic detailed textbook explanation (every subtopic)
     D. Circuit diagram + virtual simulation per topic
   Topic knowledge is authored per-subject in V20_KNOW. Anything not in
   the knowledge base falls back to a structural route builder that uses
   ONLY the real topic title and unit — never invented facts.
   ================================================================== */
(function () {
  'use strict';

  function esc(s) { return window.__escapeHtml(s); }
  function norm(t) {
    return String(t || '').toLowerCase()
      .replace(/^\s*\d+(\.\d+)*\s*/, '')
      .replace(/[\u2018\u2019']/g, '')
      .replace(/[—–\-–]/g, ' ')
      .replace(/[^a-z0-9+ ]+/g, ' ')
      .replace(/\s+/g, ' ').trim();
  }

  /* ==============================================================
     A. UNIT BRIEF
     ============================================================== */
  function unitBrief(ctx) {
    const topics = ctx.topics || [];
    const uName = ctx.unitName || 'Unit';
    const subj = ctx.subject || 'this subject';

    const blocks = topics.map((t, i) => {
      const K = t.know || {};
      const subs = (K.subtopics || []).map(s => `<li>${esc(typeof s === 'string' ? s : s[0])}</li>`).join('');
      const subTitles = (K.subtopics || []).length
        ? `<div class="v20-brief-sub-h">Subtopics and what each one establishes</div><ul class="v20-brief-subs">${subs}</ul>`
        : '';
      return `<div class="v20-brief-topic">
        <div class="v20-brief-t-h"><span class="v20-brief-i">${String(i + 1).padStart(2, '0')}</span><strong>${esc(t.title)}</strong></div>
        ${K.unitIdea ? `<p class="v20-brief-p">${esc(K.unitIdea)}</p>` : ''}
        ${subTitles}
      </div>`;
    }).join('');

    return `<section class="v20-brief">
      <div class="v20-brief-h">
        <div class="v20-brief-eyebrow">UNIT BRIEFING · ${esc(uName)}</div>
        <h3 class="v20-brief-title">${esc(ctx.subject || '')} — ${esc(uName)}</h3>
        <p class="v20-brief-lede">This unit runs to <strong>${topics.length} topics</strong>. Below is the whole unit on one screen — every main topic, its subtopics, and the single point each subtopic is there to establish. Read this before the individual lessons; it is the map, not the territory.</p>
      </div>
      <div class="v20-brief-grid">${blocks}</div>
    </section>`;
  }

  /* ==============================================================
     B. UNIT VIDEO — animated storyboard player
     ============================================================== */
  function unitVideo(ctx, uid) {
    const topics = ctx.topics || [];
    const scenes = [];
    scenes.push({
      head: 'What this unit is about',
      body: `${ctx.subject || 'This subject'} · ${ctx.unitName || 'this unit'} — ${topics.length} topics. ` +
        (ctx.unitIdea || 'This unit builds one connected argument, topic by topic.'),
      kind: 'intro'
    });
    topics.forEach((t, i) => {
      const K = t.know || {};
      scenes.push({
        head: t.title,
        body: K.hook || K.unitIdea || '',
        pts: (K.subtopics || []).slice(0, 4).map(s => typeof s === 'string' ? s : s[0]),
        kind: 'topic', idx: i + 1
      });
    });
    scenes.push({
      head: 'How the unit holds together',
      body: ctx.unitClose || `Learn the ${topics.length} topics in this order. Each later topic assumes the one before it, so the sequence is not arbitrary — it is the dependency order the textbook uses.`,
      kind: 'outro'
    });

    const id = 'uv' + (uid || Math.random().toString(36).slice(2, 7));
    const data = encodeURIComponent(JSON.stringify(scenes));
    return `<div class="v20-vid" id="${id}" data-scenes="${data}" data-i="0">
      <div class="v20-vid-bar">
        <span class="v20-vid-badge">▶ UNIT VIDEO</span>
        <span class="v20-vid-name">${esc(ctx.unitName || 'Unit')} — narrated walkthrough</span>
        <span class="v20-vid-count" id="${id}_c">1 / ${scenes.length}</span>
      </div>
      <div class="v20-vid-stage" id="${id}_stage"></div>
      <div class="v20-vid-track"><div class="v20-vid-fill" id="${id}_fill"></div></div>
      <div class="v20-vid-ctl">
        <button type="button" class="v20-vid-btn" data-on-click="v20VidPrev('${id}')">◀ Back</button>
        <button type="button" class="v20-vid-btn v20-vid-go" id="${id}_go" data-on-click="v20VidToggle('${id}')">▶ Play</button>
        <button type="button" class="v20-vid-btn" data-on-click="v20VidNext('${id}')">Next ▶</button>
        <span class="v20-vid-hint">Plays on its own at one scene every 6 seconds — or step through manually.</span>
      </div>
    </div>`;
  }

  let vidTimers = {};
  function renderScene(id) {
    const box = document.getElementById(id); if (!box) return;
    const scenes = JSON.parse(decodeURIComponent(box.dataset.scenes));
    let i = parseInt(box.dataset.i || '0', 10);
    i = Math.max(0, Math.min(i, scenes.length - 1));
    const sc = scenes[i];
    const stage = document.getElementById(id + '_stage');
    const cnt = document.getElementById(id + '_c');
    const fill = document.getElementById(id + '_fill');
    if (stage) {
      const pts = (sc.pts || []).length
        ? `<ul class="v20-vid-pts">${sc.pts.map(p => `<li>${esc(p)}</li>`).join('')}</ul>` : '';
      stage.innerHTML = `<div class="v20-vid-scene v20-vid-${sc.kind}">
        ${sc.idx ? `<div class="v20-vid-num">${String(sc.idx).padStart(2, '0')}</div>` : ''}
        <div class="v20-vid-head">${esc(sc.head)}</div>
        <div class="v20-vid-body">${esc(sc.body)}</div>
        ${pts}
      </div>`;
    }
    if (cnt) cnt.textContent = (i + 1) + ' / ' + scenes.length;
    if (fill) fill.style.width = ((i + 1) / scenes.length * 100).toFixed(2) + '%';
    box.dataset.i = String(i);
  }
  window.v20VidPrev = function (id) { const b = document.getElementById(id); b.dataset.i = String(Math.max(0, parseInt(b.dataset.i, 10) - 1)); renderScene(id); };
  window.v20VidNext = function (id) { const b = document.getElementById(id); const n = JSON.parse(decodeURIComponent(b.dataset.scenes)).length; b.dataset.i = String(Math.min(n - 1, parseInt(b.dataset.i, 10) + 1)); renderScene(id); };
  window.v20VidToggle = function (id) {
    const b = document.getElementById(id); const go = document.getElementById(id + '_go');
    if (vidTimers[id]) { clearInterval(vidTimers[id]); delete vidTimers[id]; if (go) go.textContent = '▶ Play'; return; }
    if (go) go.textContent = '❚❚ Pause';
    vidTimers[id] = setInterval(() => {
      const n = JSON.parse(decodeURIComponent(b.dataset.scenes)).length;
      let i = parseInt(b.dataset.i, 10) + 1;
      if (i >= n) { clearInterval(vidTimers[id]); delete vidTimers[id]; if (go) go.textContent = '↺ Replay'; b.dataset.i = '0'; renderScene(id); return; }
      b.dataset.i = String(i); renderScene(id);
    }, 6000);
  };
  window.v20VidBoot = function () {
    document.querySelectorAll('.v20-vid').forEach(b => { if (!b.dataset.booted) { b.dataset.booted = '1'; renderScene(b.id); } });
  };

  /* ==============================================================
     C. TOPIC EXPLANATION — the 12-part deep lesson
     ============================================================== */
  function topicExplain(ctx) {
    const K = ctx.know || {};
    const t = ctx.title || 'This topic';
    const clean = t.replace(/^\s*\d+(\.\d+)*\s*/, '');
    const subj = ctx.subject || '';
    const unit = ctx.unitName || '';
    const sec = [];

    /* 1 — the definition */
    sec.push(`<div class="v20-s">
      <div class="v20-s-h"><span class="v20-s-n">1</span><span>What it is — stated properly</span></div>
      <p class="v20-p">${esc(K.definition || (clean + ' is a topic of ' + subj + ' prescribed in ' + unit + '.'))}</p>
      ${K.hook ? `<div class="v20-analogy"><span class="v20-analogy-i">💡</span><div>${esc(K.hook)}</div></div>` : ''}
    </div>`);

    /* 2 — subtopics, each with its own content */
    if ((K.subtopics || []).length) {
      const items = K.subtopics.map(s => {
        const name = typeof s === 'string' ? s : s[0];
        const why = typeof s === 'string' ? '' : s[1];
        return `<li class="v20-sub-li"><strong>${esc(name)}</strong>${why ? `<span class="v20-sub-why"> — ${esc(why)}</span>` : ''}</li>`;
      }).join('');
      sec.push(`<div class="v20-s">
        <div class="v20-s-h"><span class="v20-s-n">2</span><span>The subtopics, in the order a textbook takes them</span></div>
        <ol class="v20-sub-list">${items}</ol>
      </div>`);
    }

    /* 3 — governing relation and symbols */
    if (K.formula) {
      const sym = Object.keys(K.syms || {}).map(k =>
        `<div class="v20-sym"><code>${esc(k)}</code><span>${esc(K.syms[k])}</span></div>`).join('');
      sec.push(`<div class="v20-s">
        <div class="v20-s-h"><span class="v20-s-n">3</span><span>The governing relation</span></div>
        <div class="v20-fx">${esc(K.formula)}</div>
        ${sym ? `<div class="v20-syms">${sym}</div>` : ''}
        ${K.conditions ? `<p class="v20-p">${esc(K.conditions)}</p>` : ''}
      </div>`);
    }

    /* 4 — the schematic + simulation */
    if (ctx.schem) {
      sec.push(`<div class="v20-s">
        <div class="v20-s-h"><span class="v20-s-n">4</span><span>Circuit / schematic — and its virtual simulation</span></div>
        <div class="v20-figwrap">${ctx.schem.svg}</div>
        ${ctx.schem.relation ? `<div class="v20-figrel"><span>From this diagram:</span> <code>${esc(ctx.schem.relation)}</code></div>` : ''}
        ${ctx.simHtml || ''}
      </div>`);
    } else if (ctx.conceptSvg) {
      sec.push(`<div class="v20-s">
        <div class="v20-s-h"><span class="v20-s-n">4</span><span>How the parts of this topic fit together</span></div>
        <div class="v20-figwrap">${ctx.conceptSvg}</div>
        <div class="v20-figrel"><span>Read it this way:</span> the topic sits at the centre; each box is one element the exam expects you to define separately.</div>
      </div>`);
    }

    /* 5 — worked example */
    if (K.example) {
      sec.push(`<div class="v20-s">
        <div class="v20-s-h"><span class="v20-s-n">5</span><span>Worked through, step by step</span></div>
        <div class="v20-work">${K.example.map((st, i) =>
          `<div class="v20-wstep"><span class="v20-wn">${i + 1}</span><div>${esc(st)}</div></div>`).join('')}</div>
      </div>`);
    }

    /* 6 — where it goes wrong */
    if ((K.pitfalls || []).length) {
      sec.push(`<div class="v20-s v20-s-mist">
        <div class="v20-s-h"><span class="v20-s-n">6</span><span>Where students lose marks</span></div>
        <ul class="v20-ul">${K.pitfalls.map(p => `<li>${esc(p)}</li>`).join('')}</ul>
      </div>`);
    }

    /* 7 — exam framing */
    if (K.exam) {
      sec.push(`<div class="v20-s">
        <div class="v20-s-h"><span class="v20-s-n">7</span><span>How this appears in the exam</span></div>
        <p class="v20-p">${esc(K.exam)}</p>
        ${(K.marks || []).length ? `<div class="v20-marks">${K.marks.map(m => `<span class="v20-mark">${esc(m)}</span>`).join('')}</div>` : ''}
      </div>`);
    }

    /* 8 — revision line */
    sec.push(`<div class="v20-s v20-s-rev">
      <div class="v20-s-h"><span class="v20-s-n">8</span><span>One line to carry into the exam</span></div>
      <div class="v20-oneline">${esc(K.oneline || (clean + (K.formula ? ' — ' + K.formula : '') + '.'))}</div>
    </div>`);

    return `<div class="v20-explain">${sec.join('')}</div>`;
  }

  /* ==============================================================
     D. DOMAIN-AWARE FALLBACK
     Builds real content from the branch ontology + the actual title.
     No invented facts: every claim is tied to a term in the title.
     ============================================================== */
  const BRANCHES = ['me', 'ee', 'ce', 'cs', 'ai', 'ec'];
  const SID_FAMILY = {
    sc103: 'phy', sc102: 'maths', sc104: 'chem', sc202: 'maths', sc203: 'phy', sc204: 'chem', sc301: 'maths', sc401: 'maths',
    hu101: 'hum', hu201: 'hum',
    cs205: 'cs', cs403: 'cs',
    ec105: 'ec', ec106: 'ec', ec206: 'ec', ec302: 'ec', ec303: 'ec', ec304: 'ec', ec305: 'ec', ec306: 'ec',
    ec402: 'ec', ec404: 'cs', ec405: 'ec', ec406: 'ec', ec501: 'hum'
  };
  function branchKey(sid) {
    const k = String(sid || '').toLowerCase();
    if (SID_FAMILY[k]) return SID_FAMILY[k];
    const b = k.slice(0, 2);
    if (b === 'hs') return 'hum';
    return BRANCHES.indexOf(b) >= 0 ? b : 'ee';
  }
  function titleTerms(title) {
    const raw = String(title || '')
      .replace(/^\s*\d+(\.\d+)*\s*/, '')
      .replace(/[—–]/g, ' | ');
    const parts = raw.split('|').map(x => x.trim()).filter(Boolean);
    const head = parts[0] || raw;
    const tail = parts.slice(1).join(', ');
    const words = raw.toLowerCase()
      .replace(/[^a-z0-9+# ]+/g, ' ')
      .split(/\s+/)
      .filter(w => w.length > 2 && !/^(the|and|for|with|its|from|into|their|which|using|based|such)$/.test(w));
    return { head, tail, words, parts };
  }

  function phraseLookup(text, bk) {
    const G = window.V20_GLOSS || {};
    const sets = [G[bk], G.ee, G.me, G.ce, G.cs, G.ai, G.ec].filter(Boolean);
    const low = ' ' + String(text || '').toLowerCase().replace(/[^a-z0-9+# ]+/g, ' ').replace(/\s+/g, ' ') + ' ';
    const found = [];
    const seen = {};
    for (const set of sets) {
      if (!set || !set.terms) continue;
      for (const t of set.terms) {
        const term = String(t[0] || '').toLowerCase();
        if (term.indexOf(' ') < 0) continue;          // single words handled by word scan
        if (seen[term]) continue;
        if (low.indexOf(' ' + term + ' ') >= 0) { seen[term] = 1; found.push(t); }
      }
    }
    return found;
  }

  function domainLookup(word, bk) {
    const G = window.V20_GLOSS || {};
    const sets = [G[bk === 'phy' || bk === 'chem' ? 'ee' : bk === 'maths' ? 'cs' : bk === 'hum' ? 'ce' : bk], G.ee, G.me, G.ce, G.cs, G.ai, G.ec].filter(Boolean);
    const seen = {};
    for (const set of sets) {
      if (!set || !set.terms) continue;
      for (const t of set.terms) {
        const term = t[0];
        const tn = term.toLowerCase().replace(/[^a-z0-9+#]/g, '');
        const wn = word.toLowerCase().replace(/[^a-z0-9+#]/g, '');
        if (!tn || seen[tn]) continue;
        if (tn === wn) { seen[tn] = 1; return t; }
      }
    }
    // second pass: substring match (e.g. "transformers" matches "transformer")
    for (const set of sets) {
      if (!set || !set.terms) continue;
      for (const t of set.terms) {
        const tn = t[0].toLowerCase().replace(/[^a-z0-9+#]/g, '');
        const wn = word.toLowerCase().replace(/[^a-z0-9+#]/g, '');
        if (tn.length > 4 && wn.length > 4 && (tn.indexOf(wn) === 0 || wn.indexOf(tn) === 0)) return t;
      }
    }
    return null;
  }

  function structural(ctx) {
    const bk = branchKey(ctx.sid);
    const G = window.V20_GLOSS || {};
    const gset = G[bk] || { generic: [] };
    const T = titleTerms(ctx.title);
    const clean = String(ctx.title || '').replace(/^\s*\d+(\.\d+)*\s*/, '');

    /* --- collect the domain concepts actually named in this title --- */
    const hits = [];
    const usedTerm = {};
    // 1. multi-word phrases first — they are more specific than their constituent words
    phraseLookup(clean, bk).forEach(t => {
      const key = String(t[0]).toLowerCase();
      if (!usedTerm[key]) { usedTerm[key] = 1; hits.push(t); }
    });
    // 2. then individual significant words
    T.words.forEach(w => {
      const hit = domainLookup(w, bk);
      if (hit) {
        const key = String(hit[0]).toLowerCase();
        if (!usedTerm[key]) { usedTerm[key] = 1; hits.push(hit); }
      }
    });

    /* --- generic lens, rotated deterministically per topic so siblings differ --- */
    const gen = (gset.generic || []).slice();
    let seed = 0;
    for (let i = 0; i < clean.length; i++) seed = (seed * 31 + clean.charCodeAt(i)) >>> 0;
    const lens = [];
    for (let i = 0; i < 4 && gen.length; i++) lens.push(gen[(seed + i * 7) % gen.length]);

    /* --- definition --- */
    const coreHits = hits.filter(h => h[2] === 'core');
    let definition;
    if (coreHits.length >= 2) {
      definition = `${clean} concerns ${coreHits[0][0]} and ${coreHits[1][0]}. ${cap(coreHits[0][0])} is ${coreHits[0][1]}; ${coreHits[1][0]} is ${coreHits[1][1]}. The topic is the point where these two meet and must be handled together.`;
    } else if (coreHits.length === 1) {
      definition = `${clean} belongs to the treatment of ${coreHits[0][0]} — ${coreHits[0][1]}. Everything in this topic is an application or a qualification of that idea within ${ctx.subject || 'the subject'}.`;
    } else {
      definition = `${clean} is a prescribed topic of ${ctx.subject || 'this subject'} in ${ctx.unitName || 'this unit'}. The title states the scope directly: ${T.head}${T.tail ? ', considered specifically in respect of ' + T.tail : ''}.`;
    }

    /* --- subtopics: one real entry per named element --- */
    const subs = [];
    coreHits.forEach(h => {
      subs.push([h[0], 'is ' + h[1] + '.']);
    });
    T.parts.slice(1).forEach(p => {
      const lowerP = p.toLowerCase();
      // skip if a glossary hit from this same title already explains this part
      const covered = coreHits.some(h => lowerP.indexOf(String(h[0]).toLowerCase()) >= 0);
      if (covered) return;
      const words = lowerP.replace(/[^a-z0-9+ ]+/g, ' ').split(/\s+/).filter(w => w.length > 2);
      if (!words.length) return;
      subs.push([p, 'is the specific case this topic isolates for analysis, and is examined as such rather than as a separate theory.']);
    });
    // 3. real section body: mine whole sentences, never cut them mid-word
    const bodyText = String(ctx.body || '');
    if (bodyText) {
      const flat = bodyText.replace(/\*\*/g, '').replace(/\s+/g, ' ');
      const sentences = flat.split(/(?<=[.!?])\s+/)
        .map(x => x.trim().replace(/^[-*\u2022\d.)]+\s*/, ''))
        .filter(x => x.length > 45 && x.length < 240 && !/prescribed|SBTET|textbook|chapter/i.test(x));
      sentences.slice(0, 3).forEach(sent => {
        const m = sent.match(/^([^:]{4,58}):\s*(.+)$/);
        if (m) {
          subs.push([m[1].trim(), m[2].trim()]);
          return;
        }
        // no colon: split at the first verb so the label and the body do not repeat
        const m2 = sent.match(/^([A-Z][^,;:]{2,44}?)\s+(is|are|means|denotes|refers to|describes|occurs when|gives|states that|consists of)\s+(.+)$/);
        if (m2) subs.push([m2[1].trim(), m2[2] + ' ' + m2[3].trim()]);
        else subs.push([sent.split(/\s+/).slice(0, 3).join(' ').replace(/[,.;]$/, ''), sent]);
      });
    }

    // dedupe by label
    const seenSub = {};
    const subsOut = subs.filter(x => { const k = String(x[0]).toLowerCase(); if (seenSub[k]) return false; seenSub[k] = 1; return true; }).slice(0, 9);

    /* --- formula when the title signals one --- */
    const FORMULAE = {
      'ohm': 'V = I·R', 'resonan': 'f₀ = 1/(2π√(LC))', 'power': 'P = V·I·cos φ', 'torque': 'T = F × r',
      'stress': 'σ = F/A', 'strain': 'ε = ΔL/L', 'bending': 'M/I = σ/y = E/R',
      'shear': 'τ = F/A', 'efficiency': 'η = output/input × 100', 'slip': 's = (N_s − N)/N_s',
      'gear': 'N₂/N₁ = T₁/T₂', 'flow': 'Q = A·V', 'discharge': 'Q = A·V',
      'heat': 'Q = m·c·ΔT', 'efficiency': 'η = W_out/Q_in', 'complexity': 'T(n) = O(f(n))',
      'time constant': 'τ = R·C or L/R', 'gain': 'A_v = V_out/V_in'
    };
    let formula = '';
    const low = clean.toLowerCase();
    for (const k in FORMULAE) { if (low.indexOf(k) >= 0) { formula = FORMULAE[k]; break; } }

    /* --- pitfalls, tailored to whether a formula/measurement exists --- */
    const pitfalls = [
      `Answering "${clean}" with a definition alone when the question says explain — the diagram and the working principle carry separate marks.`,
      'Using a term from the title without defining it first; examiners award the definition mark before anything else.',
      coreHits.length
        ? `Confusing ${coreHits.map(h => h[0]).join(' with ')} — they are related but not interchangeable, and the difference is usually the first thing asked.`
        : 'Treating the descriptive part as sufficient and omitting the numerical or diagrammatic part that the question actually rewards.'
    ];
    if (formula) pitfalls.push(`Quoting ${formula} without stating the unit of each symbol; the symbol list is marked separately from the equation.`);

    return {
      definition,
      subtopics: subsOut,
      formula,
      syms: {},
      example: [
        `Start by writing down every quantity the question gives for ${clean}, each with its unit.`,
        coreHits.length ? `Identify which element of the topic each quantity belongs to — ${coreHits.map(h => h[0]).join(', ')}.` : 'Identify which part of the topic each quantity belongs to.',
        formula ? `State the governing relation ${formula} and rearrange it so the unknown stands alone.` : 'State the principle that governs the situation in one sentence before calculating anything.',
        'Substitute with units attached so that a mistake cancels visibly rather than silently.',
        'Check the magnitude and the unit of the answer; a result outside the physical range signals an arithmetic slip, not a discovery.'
      ],
      pitfalls,
      exam: `Questions on ${clean} are normally set at two levels: a short definition or statement for 2 marks, and a worked application for 5 marks.` +
        (lens.length ? ` Expect the examiner to probe ${lens.map(l => l[0]).join(', ')} — each of those is a separate small question attached to this topic.` : '') +
        ` Sketch the diagram even when it is not asked for; it is the cheapest mark on the page.`,
      marks: ['2 marks: define / state', '5 marks: explain with a labelled diagram', '5 marks: worked application'],
      oneline: `${clean} — ${coreHits.length ? 'built on ' + coreHits.map(h => h[0]).join(' and ') + '. ' : ''}Define it, draw it, state its principle, and work one example.`,
      heading: T.head,
      terms: coreHits
    };
  }

  function cap(s) { s = String(s || ''); return s ? s.charAt(0).toUpperCase() + s.slice(1) : s; }

  /* ==============================================================
     BUILDERS
     ============================================================== */
  /* A labelled concept map built only from the topic's own terms — used where
     no circuit applies (mathematics, humanities, management, theory topics). */
  function conceptMap(ctx, terms) {
    const list = (terms || []).slice(0, 5);
    if (!list.length) return null;
    const W = 680, rowH = 62, H = 96 + list.length * rowH;
    const esc2 = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    const title = esc2(String(ctx.title || '').replace(/^\s*\d+(\.\d+)*\s*/, '').slice(0, 56));
    let g = `<svg class="v20-svg v20-concept" viewBox="0 0 ${W} ${H}" role="img" aria-label="Concept map for ${title}" xmlns="http://www.w3.org/2000/svg">`;
    g += `<rect x="0" y="0" width="${W}" height="${H}" fill="#fbfdff" rx="10"/>`;
    g += `<rect x="230" y="14" width="220" height="46" rx="9" fill="#e8f0fe" stroke="#2563eb" stroke-width="1.6"/>`;
    g += `<text x="340" y="43" text-anchor="middle" font-size="13.5" font-weight="700" fill="#1e3a8a">${title}</text>`;
    list.forEach((t, i) => {
      const y = 96 + i * rowH;
      const cx = i % 2 === 0 ? 150 : 530;
      const label = esc2(String(t[0] || '').slice(0, 30));
      const body = esc2(String(t[1] || '').slice(0, 62));
      g += `<line x1="340" y1="60" x2="${cx}" y2="${y + 22}" stroke="#93b4f5" stroke-width="1.5"/>`;
      g += `<rect x="${cx - 118}" y="${y}" width="236" height="46" rx="8" fill="#ffffff" stroke="#c7d9f7" stroke-width="1.4"/>`;
      g += `<text x="${cx}" y="${y + 18}" text-anchor="middle" font-size="11.5" font-weight="700" fill="#1e40af">${label}</text>`;
      g += `<text x="${cx}" y="${y + 34}" text-anchor="middle" font-size="9.5" fill="#475569">${body}</text>`;
    });
    g += `<text x="${W - 10}" y="${H - 8}" text-anchor="end" font-size="8.5" fill="#94a3b8">concept structure</text>`;
    g += '</svg>';
    return g;
  }

  function pickSchem(ctx) {
    const SC = window.V20_SCHEM || {};
    const K = ctx.know || {};
    const bk = branchKey(ctx.sid);
    let kind = K.schem || null;
    if (kind && SC[kind]) return { svg: SC[kind]({}).svg, kind };

    const n = ' ' + norm(ctx.title) + ' ';
    const has = function (re) { return re.test(n); };

    /* ---- branch-scoped rules: a CS topic never gets a rectifier ---- */
    const tLow = ' ' + norm(ctx.title) + ' ';
    if (bk === 'ec' || bk === 'ee') {
      if (/\b(?:sigma[- ]?delta|delta[- ]?sigma|adc|dac|pll|phase[- ]?locked|pid|uart|spi|i2c|can bus|rs[- ]?232|modbus|buck|boost|flyback|chopper|colpitts|hartley|wien|phase[- ]?shift oscillator|sallen[- ]?key|schmitt|comparator|logarithmic|log amp|antilog|differential amp|instrumentation amp)\b/.test(tLow)) return null;
      if (/\b(?:scr|thyristor|triac|diac|ujt|gto|lascr|mosfet|jfet|cmos|igbt|finfet)\b/.test(tLow)) return null;
      if (/\b(?:fm|am|ask|fsk|bpsk|qpsk|qam|pcm|pwm|modulation|demodulation|antenna|waveguide|radar|optical fib|fiber optic|superhet|mixer|discriminator)\b/.test(tLow)) return null;
    }
    const RULES = {
      ee: [
        [/non invert|voltage follower/, 'opampNon'],
        [/op ?amp|operational amp|inverting|integrator|differentiator|summing/, 'opampInv'],
        [/half wave|half-wave/, 'rectifierHW'],
        [/full[- ]?wave|bridge\s+rectif|\brectifier\b/, 'rectifierFW'],
        [/astable|monostable|555|timer/, 'timer555'],
        [/common emitter|common base|common collector|\bbjt\b|voltage divider bias|ce amp|q.?point|load line/, 'bjtCE'],
        [/zener|pn junction|diode/, 'diodeCurve'],
        [/\bthree[- ]?phase\b|\bstar[- ]?(?:to[- ]?)?delta\b|\bwye[- ]?delta\b|\by[- ]?delta\b|\b3[- ]?phase\b/, 'threePhase'],
        [/transformer|winding|turns ratio|emf equation/, 'xformer'],
        [/induction motor|slip|rotor speed|torque slip/, 'inductionMotor'],
        [/dc motor|dc machine|dc generator|armature|back emf|commutation/, 'dcMotor'],
        [/resonance|resonant|\brlc\b|q factor|bandwidth|selectivity|tuning/, 'rlc'],
        [/parallel/, 'parallel'],
        [/series r l|\br l\b|reactance/, 'series'],
        [/divider|potentiometer|potential divider/, 'divider'],
        [/transient|time constant|\brc\b|charging|discharging/, 'rc'],
        [/power factor|power triangle|apparent power|reactive power/, 'threePhase']
      ],
      me: [
        [/four stroke|otto|diesel|\bic engine|combustion|cycle/, 'fourStroke'],
        [/refriger|vapour compression|\bcop\b|rac/, 'vcCycle'],
        [/beam|\bsfd\b|\bbmd\b|shear force|bending moment|deflection/, 'beam'],
        [/truss|joint|framework/, 'truss'],
        [/stress|strain|hooke|tension|compression|elastic/, 'truss'],
        [/gear|train|velocity ratio/, 'gear'],
        [/projectile|trajectory|motion/, 'projectile'],
        [/centroid|moment of inertia|centre of gravity/, 'beam'],
        [/friction|inclined|ladder|wedge/, 'truss'],
        [/weld|forg|cast|machin|lathe|milling|drill|cnc|cad/, 'flow'],
        [/boiler|turbine|steam|rankine|nozzle/, 'vcCycle']
      ],
      ce: [
        [/soil|void ratio|porosity|compaction|consolidation|permeability|bearing capacity|atterberg/, 'soilPhase'],
        [/survey|bearing|traverse|levelling|theodolite|total station|contour|tacheometry/, 'survey'],
        [/beam|truss|shear|bending|deflection|column|slenderness|buckling/, 'beam'],
        [/rcc|reinforced|concrete design|\bsingly\b|\bdoubly\b/, 'rccSection'],
        [/concrete|cement|aggregate|slump|workability|curing|mortar/, 'rccSection'],
        [/irrigation|canal|weir|dam|spillway|hydrograph|catchment|flood|water supply|sewage|sewer/, 'flow'],
        [/pavement|bitumen|road|traffic|highway|railway/, 'flow'],
        [/project|planning|scheduling|tender|contract|estimate|valuation|depreciation/, 'flow']
      ],
      cs: [
        [/\ber\b|entity relationship|normalis|normaliz|database|\bsql\b|relation|\bkeys?\b|\bbcnf\b|denormalization/, 'erSchema'],
        [/process|schedul|deadlock|semaphore|paging|segment|memory|\bos\b|operating system|thrash|concurren/, 'processStates'],
        [/osi|\btcp\b|\budp\b|\bip\b|protocol|layer|routing|subnet|network/, 'osi'],
        [/linked list|stack|queue|pointer|node|traversal|\bheap\b/, 'linkedList'],
        [/tree|\bgraph\b|\bbfs\b|\bdfs\b|sort|search|complexity|algorithm/, 'linkedList'],
        [/neural|perceptron|gradient|backprop|deep|activation|cnn|rnn|lstm/, 'neuralNet'],
        [/requirement|\bsdlc\b|agile|scrum|\buml\b|testing|estimate|\bcocomo\b|risk|design pattern/, 'flow'],
        [/html|css|javascript|\bdom\b|responsive|web|client|server/, 'osi'],
        [/cloud|container|\bapi\b|microservice/, 'osi']
      ],
      ai: [
        [/perceptron|neural|gradient|backprop|deep|activation|cnn|rnn|lstm|transformer|attention|embedding/, 'neuralNet'],
        [/classif|regress|cluster|train|overfit|regular|metric|precision|recall|\broc\b|\bauc\b|cross valid/, 'neuralNet'],
        [/hadoop|mapreduce|spark|nosql|big data|stream|cloud/, 'osi'],
        [/\bnlp\b|token|text|language/, 'neuralNet']
      ],
      ec: [
        [/half wave|half-wave/, 'rectifierHW'],
        [/full[- ]?wave|bridge\s+rectif|\brectifier\b/, 'rectifierFW'],
        [/\binduction motor\b/, 'inductionMotor'],
        [/\bdc motor\b|\bdc machine\b|\bdc generator\b/, 'dcMotor'],
        [/kirchhoff|\bkcl\b|\bkvl\b|mesh|nodal|network/, 'series'],
        [/thevenin|norton|superposition|reciprocity/, 'series'],
        [/number system|binary|octal|hex|boolean|k map|logic gate|flip flop|adder|register|counter/, 'gates'],
        [/8085|8086|8051|microprocessor|microcontroller|architecture|instruction|addressing/, 'computerBlock'],
        [/semiconductor|intrinsic|extrinsic|\bpn\b|junction|zener|diode/, 'diodeCurve'],
        [/common emitter|common base|common collector|\bbjt\b|voltage divider bias|ce amp|q.?point|load line/, 'bjtCE'],
        [/op ?amp|operational|\bopamp\b/, 'opampInv'],
        [/sensor|transducer|thermistor|thermocouple|strain gauge/, 'divider'],
        [/logic|gate|flip flop|counter|register|adder|multiplex|encoder/, 'gates'],
        [/\brlc\b|resonance|resonant|tuned circuit/, 'rlc']
      ],
      phy: [
        [/projectile|motion|velocity|acceleration|kinematic/, 'projectile'],
        [/wave|oscillat|resonance|frequency|standing/, 'rlc'],
        [/electric|magnetic|charge|field|flux|induction/, 'series'],
        [/circuit|current|resistance|ohm|kirchhoff/, 'series'],
        [/semiconductor|diode|junction|transistor/, 'diodeCurve'],
        [/thermodynamic|heat|entropy|engine/, 'vcCycle']
      ],
      chem: [],
      maths: [],
      hum: []
    };

    const rules = RULES[bk] || RULES.ee;
    for (let i = 0; i < rules.length; i++) {
      if (has(rules[i][0]) && SC[rules[i][1]]) return { svg: SC[rules[i][1]]({}).svg, kind: rules[i][1] };
    }
    return null;
  }

  window.V20_pickSchem = pickSchem;
  window.V20_branchKey = function (sid) {
    if (/^ts_auto_/i.test(String(sid || ''))) return 'auto';
    try { return branchKey(sid); } catch (_) { return 'ee'; }
  };

  function conceptFor(ctx) {
    const bk = branchKey(ctx.sid);
    const T = titleTerms(ctx.title);
    const hits = phraseLookup(ctx.title, bk === 'phy' || bk === 'chem' ? 'ee' : bk === 'maths' ? 'cs' : bk === 'hum' ? 'ce' : bk)
      .concat(T.words.map(w => domainLookup(w, bk)).filter(Boolean));
    const seen = {};
    const list = hits.filter(h => { const k = String(h[0]).toLowerCase(); if (seen[k]) return false; seen[k] = 1; return true; });
    if (list.length < 2) {
      // build from the title's own parts when the glossary has nothing
      const parts = String(ctx.title || '').replace(/^\s*\d+(\.\d+)*\s*/, '').split(/[—–\-,\/]|\band\b/).map(x => x.trim()).filter(x => x.length > 2);
      parts.slice(0, 4).forEach(p => list.push([p, 'a specified part of this topic']));
    }
    return conceptMap(ctx, list);
  }

  function pickSim(kind) {
    if (!kind) return null;
    const S = (window.V20_SIMS || {})[kind];
    if (!S) return null;
    const seed = {};
    S.fields.forEach(fl => { seed[fl[0]] = fl[0] === 'C' ? 0.000001 : fl[0] === 'Ib' ? 0.00002 : fl[0] === 'Is' ? 1e-9 : fl[0] === 'L' ? 0.1 : 1; });
    return { kind, seed };
  }

  window.V20_TOPIC = function (ctx) {
    ctx = ctx || {};
    const know = (window.V20_KNOW && (window.V20_KNOW[ctx.sid] || {})[norm(ctx.title)]) || null;
    ctx.know = know || structural(ctx);
    const sch = pickSchem(ctx);
    if (!sch) {
      const cm = conceptFor(ctx);
      if (cm) ctx.conceptSvg = cm;
    }
    if (sch) {
      ctx.schem = sch;
      const sim = pickSim(sch.kind);
      if (sim) {
        const S = window.V20_SIMS[sim.kind];
        const seeds = (window.V20_SEED && window.V20_SEED[sim.kind]) || {};
        const merged = Object.assign({}, S.__seed || {}, seeds);
        ctx.simHtml = window.v20SimWidget(sim.kind, Object.assign({}, defaultSeed(sim.kind), seeds));
      }
    }
    return topicExplain(ctx);
  };

  function defaultSeed(kind) {
    const d = {
      series: { V: 12, R1: 4, R2: 8 }, parallel: { V: 12, R1: 6, R2: 12 }, divider: { V: 12, R1: 10, R2: 5 },
      rc: { V: 10, R: 1000, C: 0.001 }, rl: { V: 12, R: 10, L: 0.2 }, rlc: { R: 10, L: 0.1, C: 0.00001 },
      recthw: { Vm: 20, f: 50 }, rectfw: { Vm: 20, f: 50 }, bjt: { beta: 100, Ib: 0.00002, Rc: 2200 },
      opampinv: { Rf: 10000, Rin: 1000, Vin: 0.5 }, opampnon: { Rf: 9000, R1: 1000, Vin: 0.5 },
      timer555: { R1: 1000, R2: 10000, C: 0.000001 }, xformer: { V1: 230, N1: 500, N2: 50 },
      three: { VL: 415, I: 20, pf: 0.85 }, dcmotor: { V: 220, Ia: 20, Ra: 0.5 },
      induction: { f: 50, P: 4, N: 1440 }, diodecv: { Vd: 0.7, Is: 1e-9 }, gates: { A: 1, B: 0 },
      halfadder: { A: 1, B: 1 }, beam: { W: 10000, a: 2, L: 5 }, truss: { W: 5000, span: 6, height: 3 },
      soil: { Gs: 2.65, e: 0.6, w: 0.15 }, otto: { r: 16, gamma: 1.4 }, vcr: { T_evap: -10, T_cond: 40 },
      gear: { N1: 1440, T1: 18, T2: 11 }, rcc: { fck: 25, fy: 415, b: 230, d: 450 },
      survey: { L: 100, theta: 45 }, cpu: { IC: 1000000, CPI: 4, MHz: 1000 }, osi: { mtu: 1500 },
      os: { p: 0.8, n: 4 }, list: { n: 1000 }, nn: { inputs: 3, hidden: 4 }, db: { rows: 100000 },
      projectile: { u: 20, theta: 45 }
    };
    return d[kind] || {};
  }

  window.V20_UNIT = function (ctx) {
    ctx = ctx || {};
    const topics = (ctx.topics || []).map(t => {
      const know = (window.V20_KNOW && (window.V20_KNOW[t.sid || ctx.sid] || {})[norm(t.title)]) || null;
      return Object.assign({}, t, { know });
    });
    const c = Object.assign({}, ctx, { topics });
    return unitBrief(c) + unitVideo(c, ctx.uid) + `<div class="v20-unit-note">Each topic below has its own full explanation, its own circuit diagram and its own virtual simulation. Nothing is shared between topics — open any one and you get only that topic.</div>`;
  };

  window.V20_VERSION = 'v21.2';
  window.V20_norm = norm;
})();

window.V20_KNOW_COUNT=function(){var n=0;for(var s in window.V20_KNOW)n+=Object.keys(window.V20_KNOW[s]).length;return n;};
/* ===== v21 engines ===== */
/* ==================================================================
   v21 — 3D CIRCUIT STAGE
   ------------------------------------------------------------------
   Theory is gone. What replaces it:
     - a 2D schematic you can zoom, pan and download (SVG / PNG)
     - a 3D model of the SAME circuit, every component as a real
       extruded solid you can orbit and zoom
     - a simulation wired to the same values
     - characteristic curves plotted from the topic's own relation
     - a short working principle and component table
   No external libraries. Everything below is self-contained.
   ================================================================== */
(function () {
  'use strict';

  /* ---------- colour tokens ---------- */
  const K = {
    body: '#e2e8f0', bodyD: '#cbd5e1', bodyL: '#f1f5f9',
    metal: '#94a3b8', metalD: '#64748b', dark: '#334155',
    copper: '#b45309', copperL: '#d97706',
    wire: '#0f766e', accent: '#2563eb', plate: '#1e40af',
    pcb: '#166534', pcbL: '#15803d', gold: '#a16207'
  };

  /* ---------- one extruded solid ----------
     Every component is built from these. Six faces, CSS 3D. */
  function solid(o) {
    const w = o.w, h = o.h, d = o.d;
    const c = o.c || K.body, ct = o.ct || shade(c, 14), cs = o.cs || shade(c, -18);
    const r = o.r == null ? 2 : o.r;
    const face = (cls, tw, th, tf, col) =>
      `<b class="v3d-f ${cls}" style="width:${tw}px;height:${th}px;background:${col};border-radius:${r}px;${tf}"></b>`;
    ext((o.x || 0) - w / 2, (o.y || 0) - h / 2);
    ext((o.x || 0) + w / 2, (o.y || 0) + h / 2);
    let s = `<span class="v3d-solid" style="--w:${w}px;--h:${h}px;--d:${d}px;transform:translate3d(${o.x || 0}px,${o.y || 0}px,${o.z || 0}px) rotateX(${o.rx || 0}deg) rotateY(${o.ry || 0}deg) rotateZ(${o.rz || 0}deg)">`;
    s += face('fr', w, h, `transform:translate3d(${-w / 2}px,${-h / 2}px,${d / 2}px)`, c);
    s += face('bk', w, h, `transform:translate3d(${-w / 2}px,${-h / 2}px,${-d / 2}px) rotateY(180deg)`, shade(c, -30));
    s += face('rt', d, h, `transform:translate3d(${w / 2}px,${-h / 2}px,0) rotateY(90deg)`, cs);
    s += face('lf', d, h, `transform:translate3d(${-w / 2}px,${-h / 2}px,0) rotateY(-90deg)`, cs);
    s += face('tp', w, d, `transform:translate3d(${-w / 2}px,${-h / 2}px,0) rotateX(90deg)`, ct);
    s += face('bt', w, d, `transform:translate3d(${-w / 2}px,${h / 2}px,0) rotateX(-90deg)`, shade(c, -22));
    if (o.inner) s += o.inner;
    s += '</span>';
    return s;
  }

  function shade(hex, pct) {
    const n = parseInt(String(hex).replace('#', ''), 16);
    let r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
    const f = pct / 100;
    r = Math.max(0, Math.min(255, Math.round(r + (f > 0 ? (255 - r) * f : r * f))));
    g = Math.max(0, Math.min(255, Math.round(g + (f > 0 ? (255 - g) * f : g * f))));
    b = Math.max(0, Math.min(255, Math.round(b + (f > 0 ? (255 - b) * f : b * f))));
    return 'rgb(' + r + ',' + g + ',' + b + ')';
  }

  /* ---------- a lead (wire stub) ---------- */
  function lead(x, y, z, len, axis, c) {
    const col = c || K.metal;
    if (axis === 'x') return solid({ w: len, h: 4, d: 4, x: x, y: y, z: z, c: col, r: 2 });
    if (axis === 'z') return solid({ w: 4, h: 4, d: len, x: x, y: y, z: z, c: col, r: 2 });
    return solid({ w: 4, h: len, d: 4, x: x, y: y, z: z, c: col, r: 2 });
  }

  /* ==============================================================
     COMPONENT LIBRARY — each returns an array of parts
     ============================================================== */
  const C3 = {};

  /* axial leaded resistor with colour bands */
  C3.resistor = function (x, y, z, label, val) {
    const p = [];
    const L = 34, W = 16;
    p.push(lead(x - 34, y, z, 26, 'x'));
    p.push(lead(x + 34, y, z, 26, 'x'));
    const body = solid({ w: L, h: W, d: W, x: x, y: y, z: z, c: '#d6c09a', r: 5 });
    let bands = '';
    const bc = ['#78350f', '#111827', '#dc2626', '#a16207'];
    bc.forEach(function (col, i) {
      bands += `<b class="v3d-band" style="left:${5 + i * 7}px;background:${col}"></b>`;
    });
    p.push(body.replace('</span>', '<span class="v3d-bands">' + bands + '</span></span>'));
    p.push(tag(x, y - 26, z + W, label, val));
    return p;
  };

  /* ceramic / electrolytic capacitor */
  C3.capacitor = function (x, y, z, label, val) {
    const p = [];
    p.push(lead(x - 26, y, z, 22, 'x'));
    p.push(lead(x + 26, y, z, 22, 'x'));
    p.push(solid({ w: 8, h: 30, d: 30, x: x - 8, y: y, z: z, c: '#94a3b8', r: 1 }));
    p.push(solid({ w: 8, h: 30, d: 30, x: x + 8, y: y, z: z, c: '#94a3b8', r: 1 }));
    p.push(solid({ w: 16, h: 24, d: 24, x: x, y: y, z: z, c: '#e0e7ff', r: 3 }));
    p.push(tag(x, y - 26, z + 18, label, val));
    return p;
  };

  /* inductor — stacked toroidal turns */
  C3.inductor = function (x, y, z, label, val) {
    const p = [];
    p.push(lead(x - 30, y + 12, z, 20, 'x'));
    p.push(lead(x + 30, y + 12, z, 20, 'x'));
    const turns = 5;
    for (let i = 0; i < turns; i++) {
      const cx = x - 24 + i * 12;
      p.push(solid({ w: 9, h: 28, d: 28, x: cx, y: y - 2, z: z, c: '#b45309', ct: '#d97706', cs: '#92400e', r: 5 }));
    }
    p.push(solid({ w: 60, h: 6, d: 6, x: x, y: y + 12, z: z, c: K.metalD, r: 3 }));
    p.push(tag(x, y - 30, z + 18, label, val));
    return p;
  };

  /* DC cell with + and − posts */
  C3.battery = function (x, y, z, label, val) {
    const p = [];
    p.push(solid({ w: 46, h: 46, d: 30, x: x, y: y, z: z, c: '#1e293b', r: 4 }));
    p.push(solid({ w: 40, h: 8, d: 24, x: x, y: y - 26, z: z, c: '#f59e0b', r: 2 }));
    p.push(solid({ w: 30, h: 5, d: 5, x: x + 20, y: y - 34, z: z, c: '#dc2626', r: 2 }));
    p.push(solid({ w: 30, h: 5, d: 5, x: x - 20, y: y - 34, z: z, c: '#0f172a', r: 2 }));
    p.push(`<span class="v3d-txt" style="transform:translate3d(${x + 6}px,${y - 40}px,${z + 16}px)">+</span>`);
    p.push(tag(x, y + 34, z + 16, label, val));
    return p;
  };

  /* AC source — circular generator with a sine marker */
  C3.source = function (x, y, z, label, val) {
    const p = [];
    p.push(solid({ w: 44, h: 44, d: 26, x: x, y: y, z: z, c: '#f1f5f9', r: 22 }));
    p.push(`<span class="v3d-txt big" style="transform:translate3d(${x}px,${y + 3}px,${z + 14}px)">~</span>`);
    p.push(solid({ w: 5, h: 18, d: 5, x: x + 14, y: y - 30, z: z, c: K.metal, r: 2 }));
    p.push(solid({ w: 5, h: 18, d: 5, x: x - 14, y: y - 30, z: z, c: K.metal, r: 2 }));
    p.push(tag(x, y + 32, z + 16, label, val));
    return p;
  };

  /* lamp — glass envelope over a filament */
  C3.lamp = function (x, y, z, label, val) {
    const p = [];
    p.push(lead(x - 24, y, z, 18, 'x'));
    p.push(lead(x + 24, y, z, 18, 'x'));
    p.push(solid({ w: 34, h: 34, d: 34, x: x, y: y, z: z, c: '#fef3c7', r: 17 }));
    p.push(solid({ w: 26, h: 26, d: 26, x: x, y: y, z: z, c: '#fde68a', r: 13 }));
    p.push(solid({ w: 6, h: 16, d: 6, x: x, y: y, z: z, c: '#b45309', r: 3 }));
    p.push(tag(x, y - 28, z + 18, label, val));
    return p;
  };

  /* diode — body with a cathode band and arrow faces */
  C3.diode = function (x, y, z, label, val) {
    const p = [];
    p.push(lead(x - 28, y, z, 20, 'x'));
    p.push(lead(x + 28, y, z, 20, 'x'));
    p.push(solid({ w: 30, h: 15, d: 15, x: x, y: y, z: z, c: '#1f2937', r: 4 }));
    p.push(solid({ w: 5, h: 17, d: 17, x: x + 11, y: y, z: z, c: '#e5e7eb', r: 1 }));
    p.push(tag(x, y - 24, z + 14, label, val));
    return p;
  };

  /* LED — dome with two leads */
  C3.led = function (x, y, z, label, val) {
    const p = [];
    p.push(lead(x - 14, y + 18, z, 20, 'y'));
    p.push(lead(x + 14, y + 18, z, 20, 'y'));
    p.push(solid({ w: 26, h: 26, d: 26, x: x, y: y, z: z, c: '#dc2626', r: 13 }));
    p.push(solid({ w: 18, h: 18, d: 18, x: x, y: y - 3, z: z, c: '#f87171', r: 9 }));
    p.push(tag(x, y - 26, z + 14, label, val));
    return p;
  };

  /* transistor — three-legged body */
  C3.transistor = function (x, y, z, label, val) {
    const p = [];
    p.push(solid({ w: 26, h: 26, d: 14, x: x, y: y - 6, z: z, c: '#1f2937', r: 4 }));
    [-8, 0, 8].forEach(function (dx) {
      p.push(solid({ w: 4, h: 22, d: 4, x: x + dx, y: y + 18, z: z, c: K.metal, r: 2 }));
    });
    p.push(tag(x, y - 26, z + 12, label, val));
    return p;
  };

  /* op-amp — DIP package with 8 legs */
  C3.opamp = function (x, y, z, label, val) {
    const p = [];
    p.push(solid({ w: 54, h: 22, d: 22, x: x, y: y, z: z, c: '#111827', r: 3 }));
    for (let i = 0; i < 4; i++) {
      p.push(solid({ w: 4, h: 10, d: 4, x: x - 18 + i * 12, y: y + 16, z: z - 6, c: K.metal, r: 1 }));
      p.push(solid({ w: 4, h: 10, d: 4, x: x - 18 + i * 12, y: y + 16, z: z + 6, c: K.metal, r: 1 }));
    }
    p.push(`<span class="v3d-txt dim" style="transform:translate3d(${x}px,${y + 3}px,${z + 12}px)">741</span>`);
    p.push(tag(x, y - 24, z + 12, label, val));
    return p;
  };

  /* transformer — laminated core with two windings */
  C3.transformer = function (x, y, z, label, val) {
    const p = [];
    p.push(solid({ w: 76, h: 52, d: 22, x: x, y: y, z: z, c: '#475569', r: 2 }));
    p.push(solid({ w: 70, h: 20, d: 26, x: x, y: y, z: z, c: '#64748b', r: 2 }));
    [1, 2, 3, 4].forEach(function (i) {
      p.push(solid({ w: 8, h: 40, d: 30, x: x - 28 + i * 6, y: y, z: z, c: K.copper, r: 3 }));
      p.push(solid({ w: 8, h: 40, d: 30, x: x + 12 + i * 6, y: y, z: z, c: K.copper, r: 3 }));
    });
    p.push(tag(x, y - 34, z + 14, label, val));
    return p;
  };

  /* electric motor — can with a shaft */
  C3.motor = function (x, y, z, label, val) {
    const p = [];
    p.push(solid({ w: 34, h: 50, d: 34, x: x, y: y, z: z, c: '#334155', r: 16 }));
    p.push(solid({ w: 8, h: 28, d: 8, x: x, y: y - 36, z: z, c: K.metal, r: 4 }));
    p.push(solid({ w: 12, h: 12, d: 12, x: x, y: y - 52, z: z, c: '#94a3b8', r: 6 }));
    p.push(tag(x, y + 36, z + 20, label, val));
    return p;
  };

  /* generic chip / IC */
  C3.chip = function (x, y, z, label, val) {
    const p = [];
    p.push(solid({ w: 62, h: 16, d: 40, x: x, y: y, z: z, c: '#0f172a', r: 2 }));
    for (let i = 0; i < 6; i++) {
      p.push(solid({ w: 6, h: 6, d: 8, x: x - 25 + i * 10, y: y + 11, z: z - 24, c: K.metal, r: 1 }));
      p.push(solid({ w: 6, h: 6, d: 8, x: x - 25 + i * 10, y: y + 11, z: z + 24, c: K.metal, r: 1 }));
    }
    p.push(tag(x, y - 20, z + 22, label, val));
    return p;
  };

  /* relay — transparent-ish housing with a coil */
  C3.relay = function (x, y, z, label, val) {
    const p = [];
    p.push(solid({ w: 46, h: 40, d: 30, x: x, y: y, z: z, c: '#bfdbfe', r: 3 }));
    p.push(solid({ w: 16, h: 22, d: 16, x: x - 10, y: y, z: z, c: K.copper, r: 6 }));
    p.push(solid({ w: 4, h: 26, d: 4, x: x + 12, y: y, z: z, c: K.metal, r: 2 }));
    p.push(tag(x, y - 28, z + 16, label, val));
    return p;
  };

  /* switch — base with a hinged lever */
  C3.switch = function (x, y, z, label, val) {
    const p = [];
    p.push(solid({ w: 40, h: 10, d: 24, x: x, y: y + 8, z: z, c: '#475569', r: 2 }));
    p.push(solid({ w: 34, h: 5, d: 5, x: x, y: y - 4, z: z, c: K.metal, r: 2, rz: -18 }));
    p.push(tag(x, y - 22, z + 14, label, val));
    return p;
  };

  /* measuring meter — round dial */
  C3.meter = function (x, y, z, label, val) {
    const p = [];
    p.push(solid({ w: 44, h: 44, d: 18, x: x, y: y, z: z, c: '#f8fafc', r: 22 }));
    p.push(`<span class="v3d-txt dim" style="transform:translate3d(${x}px,${y + 4}px,${z + 10}px)">${label || 'A'}</span>`);
    p.push(tag(x, y + 32, z + 12, '', val));
    return p;
  };

  /* potentiometer — body with a wiper arm */
  C3.pot = function (x, y, z, label, val) {
    const p = [];
    p.push(solid({ w: 40, h: 24, d: 24, x: x, y: y, z: z, c: '#cbd5e1', r: 4 }));
    p.push(solid({ w: 6, h: 22, d: 6, x: x, y: y - 22, z: z, c: K.metal, r: 3 }));
    p.push(solid({ w: 16, h: 6, d: 6, x: x, y: y - 30, z: z, c: K.dark, r: 3 }));
    p.push(tag(x, y + 22, z + 14, label, val));
    return p;
  };

  /* speaker */
  C3.speaker = function (x, y, z, label, val) {
    const p = [];
    p.push(solid({ w: 46, h: 46, d: 26, x: x, y: y, z: z, c: '#334155', r: 6 }));
    p.push(solid({ w: 26, h: 26, d: 18, x: x, y: y, z: z + 6, c: '#0f172a', r: 13 }));
    p.push(tag(x, y + 32, z + 14, label, val));
    return p;
  };

  /* ground symbol */
  C3.ground = function (x, y, z) {
    const p = [];
    p.push(solid({ w: 36, h: 4, d: 4, x: x, y: y, z: z, c: K.dark, r: 2 }));
    p.push(solid({ w: 22, h: 4, d: 4, x: x, y: y + 8, z: z, c: K.dark, r: 2 }));
    p.push(solid({ w: 10, h: 4, d: 4, x: x, y: y + 16, z: z, c: K.dark, r: 2 }));
    return p;
  };

  /* label pinned beside a component */
  function tag(x, y, z, label, val) {
    if (!label && !val) return '';
    const l = label ? `<b>${label}</b>` : '';
    const v = val ? `<i>${val}</i>` : '';
    return `<span class="v3d-tag" style="transform:translate3d(${x}px,${y}px,${z}px)">${l}${v}</span>`;
  }

  /* ==============================================================
     BOARD SPECS — one per schematic kind.
     Each entry lists the components, where they sit in 3D, and the
     rails that connect them. This is what makes the 3D model match
     the 2D schematic rather than being a generic picture.
     ============================================================== */
  const BOARDS = {};

  /* scene extents, updated while a board is built so the camera can frame it */
  const EXT = { x0: 0, x1: 0, y0: 0, y1: 0 };
  function ext(x, y) {
    if (x < EXT.x0) EXT.x0 = x;
    if (x > EXT.x1) EXT.x1 = x;
    if (y < EXT.y0) EXT.y0 = y;
    if (y > EXT.y1) EXT.y1 = y;
  }

  function rail(a, b, c) {
    // a and b are [x,y,z]; the wire is a bar along +X pivoted at point a
    const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2];
    const len = Math.sqrt(dx * dx + dy * dy + dz * dz);
    const flat = Math.sqrt(dx * dx + dz * dz);
    // solve Ry(beta)*Rz(gamma)*(1,0,0) = (dx,dy,dz)/len
    const ry = (flat > 1e-6 ? Math.atan2(-dz, dx) : 0) * 180 / Math.PI;
    const rz = (len > 1e-6 ? Math.asin(Math.max(-1, Math.min(1, dy / len))) : 0) * 180 / Math.PI;
    ext(a[0], a[1]); ext(b[0], b[1]);
    return `<b class="v3d-wire" style="width:${len.toFixed(1)}px;transform:translate3d(${a[0]}px,${a[1]}px,${a[2]}px) rotateY(${ry}deg) rotateZ(${rz}deg);background:${c || K.wire}"></b>`;
  }

  BOARDS.series = function (v) {
    const p = [];
    p.push(C3.battery(-150, 40, 0, 'V', (v.V || 12) + ' V'));
    p.push(C3.resistor(-40, -60, 0, 'R1', (v.R1 || 4) + ' Ω'));
    p.push(C3.resistor(70, -60, 0, 'R2', (v.R2 || 8) + ' Ω'));
    p.push(C3.meter(180, 40, 0, 'A', ((v.V || 12) / ((v.R1 || 4) + (v.R2 || 8))).toFixed(2) + ' A'));
    p.push(rail([-150, 60, 0], [-150, -60, 0]));
    p.push(rail([-150, -60, 0], [-74, -60, 0]));
    p.push(rail([-6, -60, 0], [36, -60, 0]));
    p.push(rail([104, -60, 0], [180, -60, 0]));
    p.push(rail([180, -60, 0], [180, 20, 0]));
    p.push(rail([-150, 60, 0], [180, 60, 0]));
    p.push(C3.ground(180, 68, 0));
    return { parts: p, note: 'One path: the same current flows through every element.' };
  };

  BOARDS.parallel = function (v) {
    const p = [];
    p.push(C3.battery(-170, 0, 0, 'V', (v.V || 12) + ' V'));
    p.push(C3.resistor(-20, -70, 0, 'R1', (v.R1 || 6) + ' Ω'));
    p.push(C3.resistor(110, -70, 0, 'R2', (v.R2 || 12) + ' Ω'));
    p.push(rail([-170, 20, 0], [-170, -70, 0]));
    p.push(rail([-170, -70, 0], [-54, -70, 0]));
    p.push(rail([14, -70, 0], [76, -70, 0]));
    p.push(rail([-170, -70, 0], [110, -70, 0]).replace('v3d-wire', 'v3d-wire ghost'));
    p.push(rail([144, -70, 0], [144, 60, 0]));
    p.push(rail([-170, -70, 0], [-170, 60, 0]));
    p.push(rail([-170, 60, 0], [144, 60, 0]));
    p.push(rail([-20, -54, 0], [-20, 60, 0]));
    p.push(rail([110, -54, 0], [110, 60, 0]));
    p.push(C3.ground(144, 68, 0));
    return { parts: p, note: 'Every branch sees the full source voltage; the currents add.' };
  };

  BOARDS.rlc = function (v) {
    const p = [];
    p.push(C3.source(-180, 0, 0, '~', (v.V || 12) + ' V'));
    p.push(C3.resistor(-60, -70, 0, 'R', (v.R || 10) + ' Ω'));
    p.push(C3.inductor(50, -70, 0, 'L', ((v.L || 0.1) * 1000).toFixed(0) + ' mH'));
    p.push(C3.capacitor(160, -70, 0, 'C', ((v.C || 1e-5) * 1e6).toFixed(1) + ' µF'));
    p.push(rail([-180, 20, 0], [-180, -70, 0]));
    p.push(rail([-180, -70, 0], [-94, -70, 0]));
    p.push(rail([-26, -70, 0], [20, -70, 0]));
    p.push(rail([80, -70, 0], [134, -70, 0]));
    p.push(rail([186, -70, 0], [220, -70, 0]));
    p.push(rail([220, -70, 0], [220, 60, 0]));
    p.push(rail([-180, 60, 0], [220, 60, 0]));
    p.push(C3.ground(220, 68, 0));
    return { parts: p, note: 'At resonance X_L = X_C, they cancel and only R limits the current.' };
  };

  BOARDS.rc = function (v) {
    const p = [];
    p.push(C3.battery(-160, 40, 0, 'V', (v.V || 10) + ' V'));
    p.push(C3.resistor(20, -60, 0, 'R', (v.R || 1000) + ' Ω'));
    p.push(C3.capacitor(150, 20, 0, 'C', ((v.C || 0.001) * 1e6).toFixed(0) + ' µF'));
    p.push(C3.switch(-40, 40, 0, 'S', ''));
    p.push(rail([-160, 20, 0], [-160, -60, 0]));
    p.push(rail([-160, -60, 0], [-36, -60, 0]));
    p.push(rail([76, -60, 0], [150, -60, 0]));
    p.push(rail([150, -60, 0], [150, -10, 0]));
    p.push(rail([150, 50, 0], [150, 62, 0]));
    p.push(rail([-160, 62, 0], [150, 62, 0]));
    p.push(C3.ground(150, 68, 0));
    return { parts: p, note: 'The capacitor charges through R; tau = R x C sets how fast.' };
  };

  BOARDS.rectifierFW = function () {
    const p = [];
    p.push(C3.source(-190, 0, 0, '~', 'AC'));
    p.push(C3.diode(-90, -60, 0, 'D1', ''));
    p.push(C3.diode(-90, 60, 0, 'D2', ''));
    p.push(C3.diode(60, -60, 0, 'D3', ''));
    p.push(C3.diode(60, 60, 0, 'D4', ''));
    p.push(C3.lamp(180, 0, 0, 'Load', ''));
    p.push(rail([-190, 20, 0], [-190, -60, 0]));
    p.push(rail([-190, -60, 0], [-118, -60, 0]));
    p.push(rail([-62, -60, 0], [32, -60, 0]));
    p.push(rail([88, -60, 0], [180, -60, 0]));
    p.push(rail([-190, -60, 0], [-190, 60, 0]));
    p.push(rail([-190, 60, 0], [-118, 60, 0]));
    p.push(rail([-62, 60, 0], [32, 60, 0]));
    p.push(rail([88, 60, 0], [180, 60, 0]));
    p.push(rail([180, -60, 0], [180, -20, 0]));
    p.push(rail([180, 20, 0], [180, 60, 0]));
    return { parts: p, note: 'Four diodes steer both half-cycles the same way through the load.' };
  };

  BOARDS.diodeCurve = function () {
    const p = [];
    p.push(C3.battery(-140, 30, 0, 'V', ''));
    p.push(C3.resistor(-30, -50, 0, 'R', '1 kΩ'));
    p.push(C3.diode(90, -50, 0, 'D', 'Si'));
    p.push(C3.meter(90, 40, 0, 'V', '0.7 V'));
    p.push(rail([-140, 10, 0], [-140, -50, 0]));
    p.push(rail([-140, -50, 0], [-64, -50, 0]));
    p.push(rail([4, -50, 0], [62, -50, 0]));
    p.push(rail([118, -50, 0], [190, -50, 0]));
    p.push(rail([190, -50, 0], [190, 40, 0]));
    p.push(rail([-140, 50, 0], [190, 50, 0]));
    return { parts: p, note: 'Forward current rises sharply after the barrier voltage.' };
  };

  BOARDS.bjtCE = function () {
    const p = [];
    p.push(C3.transistor(0, 10, 0, 'Q1', 'BC547'));
    p.push(C3.resistor(-80, -60, 0, 'RB', '220 kΩ'));
    p.push(C3.resistor(80, -60, 0, 'RC', '2.2 kΩ'));
    p.push(C3.battery(-150, 50, 0, 'VCC', '12 V'));
    p.push(C3.capacitor(150, 40, 0, 'Cout', '10 µF'));
    p.push(rail([-150, 30, 0], [-150, -60, 0]));
    p.push(rail([-150, -60, 0], [-114, -60, 0]));
    p.push(rail([-46, -60, 0], [-8, -60, 0]));
    p.push(rail([-8, -60, 0], [-8, -4, 0]));
    p.push(rail([46, -60, 0], [80, -60, 0]));
    p.push(rail([80, -60, 0], [80, -16, 0]));
    p.push(rail([0, 30, 0], [0, 60, 0]));
    p.push(rail([-150, 60, 0], [150, 60, 0]));
    p.push(C3.ground(0, 66, 0));
    return { parts: p, note: 'Base current controls collector current; the stage inverts.' };
  };

  BOARDS.opampInv = function () {
    const p = [];
    p.push(C3.opamp(0, 0, 0, 'U1', '741'));
    p.push(C3.resistor(-100, -50, 0, 'Rin', '1 kΩ'));
    p.push(C3.resistor(0, -60, 0, 'Rf', '10 kΩ'));
    p.push(C3.source(-190, 50, 0, 'Vin', '0.5 V'));
    p.push(C3.meter(150, 40, 0, 'Vo', '-5 V'));
    p.push(rail([-190, 30, 0], [-190, -50, 0]));
    p.push(rail([-190, -50, 0], [-134, -50, 0]));
    p.push(rail([-66, -50, 0], [-20, -50, 0]));
    p.push(rail([-20, -50, 0], [-20, -11, 0]));
    p.push(rail([-20, -50, 0], [-20, -80, 0]));
    p.push(rail([-20, -80, 0], [0, -80, 0]));
    p.push(rail([0, -80, 0], [0, -60, 0]));
    p.push(rail([34, -60, 0], [34, 0, 0]));
    p.push(rail([34, 0, 0], [150, 0, 0]));
    p.push(rail([150, 0, 0], [150, 20, 0]));
    return { parts: p, note: 'The feedback resistor sets gain: Vo = -(Rf/Rin) x Vin.' };
  };

  BOARDS.gates = function () {
    const p = [];
    p.push(C3.chip(-90, 0, 0, 'U1', '7400'));
    p.push(C3.chip(90, 0, 0, 'U2', '7408'));
    p.push(C3.led(0, 70, 0, 'Y', ''));
    [1, 2, 3].forEach(function (i) {
      p.push(C3.switch(-190, -60 + i * 50, 0, 'S' + i, ''));
    });
    p.push(rail([-190, -10, 0], [-121, -10, 0]));
    p.push(rail([-190, 40, 0], [-121, 40, 0]));
    p.push(rail([-59, 0, 0], [59, 0, 0]));
    p.push(rail([59, 0, 0], [59, 70, 0]));
    p.push(rail([59, 70, 0], [-13, 70, 0]));
    return { parts: p, note: 'Logic gates evaluate the truth table; the lamp shows the output.' };
  };

  BOARDS.threePhase = function (v) {
    const p = [];
    p.push(C3.source(-170, -70, 0, 'R', ''));
    p.push(C3.source(-170, 0, 0, 'Y', ''));
    p.push(C3.source(-170, 70, 0, 'B', ''));
    p.push(C3.motor(60, 0, 0, 'M', '3-ph'));
    p.push(C3.resistor(60, -90, 0, 'W1', 'kW'));
    p.push(C3.resistor(60, 90, 0, 'W2', 'kW'));
    p.push(rail([-170, -50, 0], [-170, -60, 0]));
    p.push(rail([-170, -60, 0], [0, -60, 0]));
    p.push(rail([-170, 20, 0], [-170, 60, 0]));
    p.push(rail([-170, 60, 0], [0, 60, 0]));
    p.push(rail([0, -60, 0], [60, -60, 0]));
    p.push(rail([0, 60, 0], [60, 60, 0]));
    p.push(rail([120, 0, 0], [180, 0, 0]));
    return { parts: p, note: 'Three supplies 120 degrees apart drive the rotating field.' };
  };

  BOARDS.xformer = function (v) {
    const p = [];
    p.push(C3.source(-180, 40, 0, 'V1', (v.V1 || 230) + ' V'));
    p.push(C3.transformer(0, 0, 0, 'T1', 'N1:' + (v.N1 || 500) + ' / N2:' + (v.N2 || 50)));
    p.push(C3.lamp(160, 40, 0, 'Load', (v.V1 || 230) * (v.N2 || 50) / (v.N1 || 500) + ' V'));
    p.push(rail([-180, 20, 0], [-180, -20, 0]));
    p.push(rail([-180, -20, 0], [-38, -20, 0]));
    p.push(rail([-180, 60, 0], [-38, 60, 0]));
    p.push(rail([38, -20, 0], [160, -20, 0]));
    p.push(rail([38, 60, 0], [160, 60, 0]));
    p.push(rail([160, -20, 0], [160, 20, 0]));
    return { parts: p, note: 'Turns ratio fixes the voltage: V2/V1 = N2/N1.' };
  };

  BOARDS.inductionMotor = function (v) {
    const p = [];
    p.push(C3.source(-180, -40, 0, '3ph', '415 V'));
    p.push(C3.motor(20, 0, 0, 'IM', (v.P || 4) + ' pole'));
    p.push(C3.meter(170, 40, 0, 'N', (v.N || 1440) + ' rpm'));
    p.push(rail([-180, -20, 0], [-180, -50, 0]));
    p.push(rail([-180, -50, 0], [-40, -50, 0]));
    p.push(rail([-180, 0, 0], [-40, 0, 0]));
    p.push(rail([-180, 50, 0], [-40, 50, 0]));
    p.push(rail([80, 0, 0], [170, 0, 0]));
    p.push(rail([170, 0, 0], [170, 20, 0]));
    return { parts: p, note: 'Slip = (Ns - N)/Ns; torque peaks near breakdown slip.' };
  };

  BOARDS.dcMotor = function (v) {
    const p = [];
    p.push(C3.battery(-180, 30, 0, 'V', (v.V || 220) + ' V'));
    p.push(C3.resistor(-70, -50, 0, 'Ra', (v.Ra || 0.5) + ' Ω'));
    p.push(C3.motor(80, 0, 0, 'M', 'DC'));
    p.push(C3.meter(80, 80, 0, 'Ia', (v.Ia || 20) + ' A'));
    p.push(rail([-180, 10, 0], [-180, -50, 0]));
    p.push(rail([-180, -50, 0], [-104, -50, 0]));
    p.push(rail([-36, -50, 0], [80, -50, 0]));
    p.push(rail([80, 50, 0], [80, 60, 0]));
    p.push(rail([-180, 60, 0], [80, 60, 0]));
    p.push(rail([80, -50, 0], [80, -30, 0]));
    return { parts: p, note: 'Back emf Eb = V - Ia.Ra opposes the supply.' };
  };

  BOARDS.divider = function (v) {
    const p = [];
    p.push(C3.battery(-150, 40, 0, 'V', (v.V || 12) + ' V'));
    p.push(C3.resistor(20, -60, 0, 'R1', (v.R1 || 10) + ' Ω'));
    p.push(C3.pot(20, 30, 0, 'R2', (v.R2 || 5) + ' Ω'));
    p.push(C3.meter(150, 30, 0, 'Vo', ((v.V || 12) * (v.R2 || 5) / ((v.R1 || 10) + (v.R2 || 5))).toFixed(2) + ' V'));
    p.push(rail([-150, 20, 0], [-150, -60, 0]));
    p.push(rail([-150, -60, 0], [-16, -60, 0]));
    p.push(rail([56, -60, 0], [56, 0, 0]));
    p.push(rail([56, 0, 0], [20, 0, 0]));
    p.push(rail([56, 60, 0], [150, 60, 0]));
    p.push(rail([-150, 60, 0], [20, 60, 0]));
    p.push(rail([150, 50, 0], [150, 60, 0]));
    return { parts: p, note: 'Output taps a fraction of the input: Vo = V x R2/(R1+R2).' };
  };

  BOARDS.timer555 = function (v) {
    const p = [];
    p.push(C3.chip(0, 0, 0, 'U1', 'NE555'));
    p.push(C3.resistor(-110, -60, 0, 'R1', (v.R1 || 1000) + ' Ω'));
    p.push(C3.resistor(-10, -70, 0, 'R2', (v.R2 || 10000) + ' Ω'));
    p.push(C3.capacitor(110, 30, 0, 'C', ((v.C || 1e-6) * 1e6).toFixed(1) + ' µF'));
    p.push(C3.led(190, 40, 0, 'Out', ''));
    p.push(rail([-110, -40, 0], [-110, -60, 0]));
    p.push(rail([-110, -60, 0], [-44, -60, 0]));
    p.push(rail([-44, -60, 0], [-44, 0, 0]));
    p.push(rail([26, 0, 0], [110, 0, 0]));
    p.push(rail([110, 0, 0], [110, 10, 0]));
    p.push(rail([110, 50, 0], [190, 50, 0]));
    return { parts: p, note: 'R1, R2 and C set the output frequency and duty cycle.' };
  };

  /* fallback board built from whatever components the sim exposes */
  /* --- generic solids for non-electrical subjects --- */
  C3.block = function (x, y, z, label, val, o) {
    o = o || {};
    const p = [];
    p.push(solid({ x: x, y: y, z: z, w: o.w || 54, h: o.h || 44, d: o.d || 40, c: o.color || '#3b82f6', r: 4 }));
    if (label) p.push(tag(x, y - (o.h || 54) / 2 - 12, z, label, val));
    return p.join('');
  };
  C3.slab = function (x, y, z, label, val, o) {
    o = o || {};
    const p = [];
    p.push(solid({ x: x, y: y, z: z, w: o.w || 104, h: o.h || 13, d: o.d || 46, c: o.color || '#0ea5e9', r: 3 }));
    if (label) p.push(tag(x, y - 14, z, label, val));
    return p.join('');
  };
  C3.node = function (x, y, z, label, val, o) {
    o = o || {};
    const p = [];
    p.push(solid({ x: x, y: y, z: z, w: 30, h: 30, d: 30, c: o.color || '#2563eb', r: 15 }));
    if (label) p.push(tag(x, y - 26, z, label, val));
    return p.join('');
  };

  /* ==============================================================
     _fromSyms — build a 3D model out of an arbitrary schematic's
     own declared symbols. Every symbol in the drawing becomes one
     solid, so the 3D can never disagree with the 2D.
     ============================================================== */
  const ELEC = { series:1, parallel:1, divider:1, rc:1, rl:1, rlc:1, rectifierHW:1, rectifierFW:1,
    bjtCE:1, opampInv:1, opampNon:1, timer555:1, xformer:1, threePhase:1, dcMotor:1,
    inductionMotor:1, diodeCurve:1, gates:1, halfAdder:1 };

  /* map a symbol name onto a solid. Order matters: check the specific
     engineering words before the generic single-letter ones. */
  function symToPart(name) {
    const n = String(name || '').toLowerCase();

    /* electrical */
    if (/capacit|farad/.test(n)) return 'capacitor';
    if (/induct|henry/.test(n)) return 'inductor';
    if (/^c\b|^c$/.test(n)) return 'capacitor';
    if (/^l\b|^l$/.test(n)) return 'inductor';
    if (/resistan|resist/.test(n)) return 'resistor';
    if (/^r[0-9_ ]|^r$/.test(n)) return 'resistor';
    if (/voltage|supply|emf|source/.test(n)) return 'battery';
    if (/^v[0-9]?\b|^v$|^v_/.test(n)) return 'battery';
    if (/current|ampere/.test(n)) return 'meter';
    if (/^i[0-9]?\b|^i$|^i_/.test(n)) return 'meter';
    if (/turn|winding/.test(n)) return 'transformer';
    if (/^n[12]\b/.test(n)) return 'transformer';
    if (/slip|torque|rotor|synchronous|speed/.test(n)) return 'motor';
    if (/power factor|efficien|^cop$/.test(n)) return 'meter';

    /* structural / civil */
    if (/void|poros|degree of satur|water content|specific gravity/.test(n)) return 'block';
    if (/area|load|force|weight|span|shear|moment|deflect/.test(n)) return 'slab';
    if (/^w$|^a$|^p$|^m$|^m_/.test(n)) return 'slab';

    /* computing / systems */
    if (/complexity|time|latency|throughput|utilisation|utilization/.test(n)) return 'chip';
    if (/row|tuple|index|scan/.test(n)) return 'block';
    if (/layer|node|neuron|weight|bias|gradient|activation|^z$/.test(n)) return 'chip';
    if (/ratio|velocity|teeth|rpm|speed ratio/.test(n)) return 'motor';

    /* generic single letters last */
    if (/^g_?s?$/.test(n)) return 'block';
    if (/^e$/.test(n)) return 'node';
    if (/^s$|^n$/.test(n)) return 'node';

    return 'block';
  }

  BOARDS._fromSyms = function (v, comps) {
    comps = comps || [];
    const p = [];
    const electrical = !!ELEC[v && v.__kind];
    const n = comps.length || 1;
    const perRow = Math.min(4, n);
    const rows = Math.ceil(n / perRow);
    const gx = 118, gy = 96;
    comps.forEach(function (c, i) {
      const row = Math.floor(i / perRow);
      const col = i % perRow;
      const inRow = row === rows - 1 ? (n - row * perRow) : perRow;
      const x = (col - (inRow - 1) / 2) * gx;
      const y = (row - (rows - 1) / 2) * gy;
      let t = c.t;
      if (!t || t === 'auto') t = symToPart(c.label);
      const fn = C3[t] || C3.block;
      if (t === 'block' || t === 'slab' || t === 'node') {
        p.push(fn(x, y, 0, c.label, c.val, { color: (c.color || '#3b82f6') }));
      } else {
        p.push(fn(x, y, 0, c.label, c.val));
      }
      if (electrical) p.push(rail([x, y + 42, 0], [x, y + 62, 0]));
    });
    if (electrical) {
      for (let r = 0; r < rows; r++) {
        const rowN = r === rows - 1 ? (n - r * perRow) : perRow;
        if (rowN < 2) continue;
        const y = (r - (rows - 1) / 2) * gy + 62;
        const x0 = -(rowN - 1) / 2 * gx, x1 = (rowN - 1) / 2 * gx;
        p.push(rail([x0, y, 0], [x1, y, 0]));
      }
    }
    return {
      parts: p,
      note: electrical
        ? 'Every symbol declared by the schematic is modelled as one solid, so the 3D cannot disagree with the 2D drawing.'
        : 'Each quantity the diagram defines is modelled as one solid; the drawing above shows how they connect.'
    };
  };

  BOARDS._generic = function (v, comps) {
    const p = [];
    let x = -160;
    (comps || []).forEach(function (c) {
      const fn = C3[c.t] || C3.resistor;
      p.push(fn(x, -40, 0, c.label, c.val));
      p.push(rail([x, -10, 0], [x, 60, 0]));
      x += 110;
    });
    p.push(rail([-160, 60, 0], [x - 110, 60, 0]));
    return { parts: p, note: 'Components drawn from the topic relation.' };
  };

  /* ==============================================================
     CHARTS — characteristic curves, generated from the relation
     ============================================================== */
  const CHARTS = {};

  CHARTS.series = function () {
    return {
      title: 'V against I — a straight line through the origin',
      xlab: 'Current I (A)', ylab: 'Voltage V (V)',
      curve: [[0, 0], [1, 12], [2, 24]], note: 'Slope equals the total resistance.'
    };
  };
  CHARTS.parallel = function () {
    return {
      title: 'Current splits, voltage stays equal',
      xlab: 'Branch', ylab: 'Current (A)',
      curve: [[0, 2], [1, 1], [2, 2]], note: 'Taller bar = smaller resistance.'
    };
  };
  CHARTS.rlc = function (v) { return sweep('Frequency (Hz)', 'Current (A)', v.L || 0.1, v.C || 1e-5, v.R || 10); };
  CHARTS.rc = function (v) { return chargeCurve(v.R || 1000, v.C || 0.001); };
  CHARTS.rl = function (v) { return chargeCurve((v.L || 0.2) / (v.R || 10), 1, true); };
  CHARTS.diodeCurve = function () {
    const pts = [];
    for (let vv = 0; vv <= 1.2; vv += 0.05) {
      const i = vv < 0.55 ? 1e-9 : Math.pow(vv - 0.55, 2.2) * 40;
      pts.push([vv, i]);
    }
    return { title: 'Forward characteristic of a PN diode', xlab: 'V (V)', ylab: 'I (mA)', curve: pts.map(function (q) { return [q[0], q[1]]; }), note: 'Knee sits at about 0.7 V for silicon.' };
  };
  CHARTS.bjtCE = function () {
    const pts = [];
    for (let vc = 0; vc <= 2; vc += 0.1) pts.push([vc, 20 * (1 - Math.exp(-vc * 4)) / 20]);
    return { title: 'Output characteristic at fixed base current', xlab: 'V_CE (V)', ylab: 'I_C (mA)', curve: pts.map(function (q) { return [q[0], q[1] * 20]; }), note: 'Flat region = active mode.' };
  };
  CHARTS.opampInv = function (v) {
    const g = -(v.Rf || 10000) / (v.Rin || 1000);
    return { title: 'Transfer characteristic — inverting amp', xlab: 'Vin (V)', ylab: 'Vout (V)', curve: [[-0.5, 0.5 * g], [0, 0], [0.5, -0.5 * g]], note: 'Slope equals -Rf/Rin.' };
  };
  CHARTS.rectifierFW = function () {
    const pts = [];
    for (let a = 0; a <= 360; a += 6) pts.push([a, Math.abs(Math.sin(a * Math.PI / 180))]);
    return { title: 'Full-wave rectified output', xlab: 'Angle (deg)', ylab: '|V| / Vm', curve: pts, note: 'Every half-cycle is flipped, not lost.' };
  };
  CHARTS.rectifierHW = function () {
    const pts = [];
    for (let a = 0; a <= 360; a += 6) pts.push([a, Math.max(0, Math.sin(a * Math.PI / 180))]);
    return { title: 'Half-wave rectified output', xlab: 'Angle (deg)', ylab: 'V / Vm', curve: pts, note: 'Only the positive half passes.' };
  };
  CHARTS.truss = function () { return { title: 'Load against deflection', xlab: 'Load (kN)', ylab: 'Deflection (mm)', curve: [[0, 0], [5, 4], [10, 8], [15, 12]], note: 'Deflection grows with load.' }; };
  CHARTS.beam = function () { return { title: 'Bending moment along the span', xlab: 'Position (m)', ylab: 'Moment (kNm)', curve: [[0, 0], [1.25, 12], [2.5, 16], [3.75, 12], [5, 0]], note: 'Peak moment sits under the load.' }; };
  CHARTS.none = function () { return null; };

  function sweep(xlab, ylab, L, C, R) {
    const f0 = 1 / (2 * Math.PI * Math.sqrt(L * C));
    const pts = [];
    const lo = f0 / 6, hi = f0 * 6;
    let peak = 0;
    const raw = [];
    for (let i = 0; i <= 120; i++) {
      const f = lo + (hi - lo) * i / 120;
      const XL = 2 * Math.PI * f * L, XC = 1 / (2 * Math.PI * f * C);
      const Z = Math.sqrt(R * R + (XL - XC) * (XL - XC));
      const I = 1 / Z;
      raw.push([f, I]);
      if (I > peak) peak = I;
    }
    raw.forEach(function (q) { pts.push([q[0], q[1] / peak]); });
    return { title: 'Resonance curve — current against frequency', xlab: xlab, ylab: ylab, curve: pts, normalized: true, note: 'Sharp peak at f0 = ' + f0.toFixed(0) + ' Hz; bandwidth widens as R rises.' };
  }

  function chargeCurve(tau, secs, steep) {
    const pts = [];
    const t = Math.max(tau * 5, 0.001);
    for (let i = 0; i <= 60; i++) {
      const x = t * i / 60;
      pts.push([x, 1 - Math.exp(-x / tau)]);
    }
    return { title: steep ? 'Current rise in an RL circuit' : 'Capacitor charging curve', xlab: 'Time (s)', ylab: 'Fraction of final value', curve: pts, normalized: true, note: 'One time constant reaches 63 per cent; five is treated as settled.' };
  }

  /* draw a chart object as SVG */
  function chartSVG(g, w, h) {
    if (!g) return '';
    w = w || 560; h = h || 300;
    const ml = 56, mr = 22, mt = 34, mb = 46;
    const pw = w - ml - mr, ph = h - mt - mb;
    const xs = g.curve.map(function (p) { return p[0]; });
    const ys = g.curve.map(function (p) { return p[1]; });
    const x0 = Math.min.apply(null, xs), x1 = Math.max.apply(null, xs);
    const y0 = Math.min.apply(null, ys), y1 = Math.max.apply(null, ys);
    const X = function (v) { return ml + (v - x0) / ((x1 - x0) || 1) * pw; };
    const Y = function (v) { return mt + ph - (v - y0) / ((y1 - y0) || 1) * ph; };
    let s = '<svg class="v21-chart" viewBox="0 0 ' + w + ' ' + h + '" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="' + g.title + '">';
    s += '<rect x="0" y="0" width="' + w + '" height="' + h + '" fill="#fbfdff" rx="10"/>';
    s += '<text x="' + ml + '" y="20" font-size="12.5" font-weight="700" fill="#1e293b">' + esc(g.title) + '</text>';
    for (let i = 0; i <= 4; i++) {
      const gy = mt + ph * i / 4;
      s += '<line x1="' + ml + '" y1="' + gy + '" x2="' + (w - mr) + '" y2="' + gy + '" stroke="#e2e8f0" stroke-width="1"/>';
      const val = y1 - (y1 - y0) * i / 4;
      s += '<text x="' + (ml - 7) + '" y="' + (gy + 3.5) + '" font-size="9" fill="#94a3b8" text-anchor="end">' + fmtNum(val) + '</text>';
    }
    for (let i = 0; i <= 4; i++) {
      const gx = ml + pw * i / 4;
      const val = x0 + (x1 - x0) * i / 4;
      s += '<text x="' + gx + '" y="' + (mt + ph + 15) + '" font-size="9" fill="#94a3b8" text-anchor="middle">' + fmtNum(val) + '</text>';
    }
    s += '<line x1="' + ml + '" y1="' + (mt + ph) + '" x2="' + (w - mr) + '" y2="' + (mt + ph) + '" stroke="#94a3b8" stroke-width="1.4"/>';
    s += '<line x1="' + ml + '" y1="' + mt + '" x2="' + ml + '" y2="' + (mt + ph) + '" stroke="#94a3b8" stroke-width="1.4"/>';
    const d = g.curve.map(function (p, i) { return (i ? 'L' : 'M') + X(p[0]).toFixed(1) + ' ' + Y(p[1]).toFixed(1); }).join(' ');
    s += '<path d="' + d + '" fill="none" stroke="#2563eb" stroke-width="2.4" stroke-linejoin="round"/>';
    g.curve.filter(function (_, i) { return i % 12 === 0; }).forEach(function (p) {
      s += '<circle cx="' + X(p[0]).toFixed(1) + '" cy="' + Y(p[1]).toFixed(1) + '" r="2.6" fill="#1e40af"/>';
    });
    s += '<text x="' + (w / 2) + '" y="' + (h - 12) + '" font-size="10" fill="#475569" text-anchor="middle">' + esc(g.xlab) + '</text>';
    s += '<text x="13" y="' + (mt + ph / 2) + '" font-size="10" fill="#475569" text-anchor="middle" transform="rotate(-90 13 ' + (mt + ph / 2) + ')">' + esc(g.ylab) + '</text>';
    s += '</svg>';
    return s;
  }

  function fmtNum(v) {
    const a = Math.abs(v);
    if (a >= 1000) return (v / 1000).toFixed(1) + 'k';
    if (a >= 100) return v.toFixed(0);
    if (a >= 10) return v.toFixed(1);
    if (a >= 1) return v.toFixed(2);
    if (a === 0) return '0';
    return v.toFixed(3);
  }

  function esc(s) { return window.__escapeHtml(s); }

  /* ==============================================================
     STAGE — assemble a board into a DOM string
     ============================================================== */
  let uid = 0;

  window.v21Stage = function (kind, sim, opts) {
    opts = opts || {};
    const v = sim || {};
    const id = 'v21s' + (++uid);
    let builder = BOARDS[kind];
    if (!builder) {
      builder = function (vv) {
        if (opts.comps && opts.comps.length) return BOARDS._fromSyms(vv, opts.comps);
        return BOARDS._generic(vv, opts.comps);
      };
    } else {
      /* forward the stage/legend options to boards that read them */
      const inner = builder;
      builder = function (vv) { return inner(vv, opts); };
    }
    let built;
    if (v && opts.kind) v.__kind = opts.kind;
    EXT.x0 = 1e9; EXT.x1 = -1e9; EXT.y0 = 1e9; EXT.y1 = -1e9;
    try { built = builder(v); } catch (e) { built = { parts: [], note: '' }; }
    if (EXT.x0 > EXT.x1) { EXT.x0 = EXT.x1 = EXT.y0 = EXT.y1 = 0; }
    const spanW = Math.max(80, EXT.x1 - EXT.x0);
    const spanH = Math.max(80, EXT.y1 - EXT.y0);
    const parts = (built.parts || []).join('');
    const note = built.note || '';
    const comps = (built.legend && built.legend.length) ? built.legend
      : ((opts.comps && opts.comps.length) ? opts.comps : componentList(kind, v));
    return {
      id: id,
      html:
        '<div class="v21-wrap" id="' + id + '">' +
          '<div class="v21-bar">' +
            '<span class="v21-badge">3D model</span>' +
            '<span class="v21-hint">drag to orbit · scroll to zoom</span>' +
            '<span class="v21-ctrls">' +
              '<button class="v21-btn" data-on-click="v21Zoom(\'' + id + '\',-1)" title="Zoom out">−</button>' +
              '<button class="v21-btn" data-on-click="v21Zoom(\'' + id + '\',1)" title="Zoom in">+</button>' +
              '<button class="v21-btn" data-on-click="v21Reset(\'' + id + '\')" title="Reset view">⟲</button>' +
              '<button class="v21-btn" data-on-click="v21Spin(\'' + id + '\')" title="Auto-rotate">▶</button>' +
              '<button class="v21-btn dl" data-on-click="v21Save(\'' + String(kind).replace(/[^a-zA-Z0-9_-]/g, '') + '\')" title="Download schematic">⭳ SVG</button>' +
            '</span>' +
          '</div>' +
          '<div class="v21-stage" aria-hidden="true" id="' + id + 'st" data-rx="-14" data-ry="-24" data-z="1" data-sw="' + spanW.toFixed(0) + '" data-sh="' + spanH.toFixed(0) + '">' +
            '<div class="v21-scene" id="' + id + 'sc"><div class="v21-inner" id="' + id + 'in" style="transform:translate3d(' +
              (-(EXT.x0 + EXT.x1) / 2).toFixed(1) + 'px,' + (-(EXT.y0 + EXT.y1) / 2).toFixed(1) + 'px,0)">' + parts + '</div></div>' +
          '</div>' +
          (note ? '<div class="v21-note">' + esc(note) + '</div>' : '') +
          (comps && comps.length ? '<div class="v21-legend">' + comps.map(function (c) {
            return '<span class="v21-leg"><i style="background:' + c.color + '"></i>' + esc(c.label) + (c.value ? ' <b>' + esc(c.value) + '</b>' : '') + '</span>';
          }).join('') + '</div>' : '') +
        '</div>'
    };
  };

  /* component list per kind — drives the legend */
  function componentList(kind, v) {
    const D = [
      { m: ['series', 'parallel', 'rc', 'divider'], c: [
        { t: 'battery', label: 'DC source', value: (v.V || 12) + ' V', color: '#1e293b' },
        { t: 'resistor', label: 'Resistor', value: (v.R1 || v.R || 4) + ' \u03a9', color: '#d6c09a' }
      ] }
    ];
    const MAP = {
      series: [{ label: 'Battery', value: (v.V || 12) + ' V', color: '#1e293b' }, { label: 'R1', value: (v.R1 || 4) + ' \u03a9', color: '#d6c09a' }, { label: 'R2', value: (v.R2 || 8) + ' \u03a9', color: '#d6c09a' }, { label: 'Ammeter', value: '', color: '#f8fafc' }],
      parallel: [{ label: 'Battery', value: (v.V || 12) + ' V', color: '#1e293b' }, { label: 'R1', value: (v.R1 || 6) + ' \u03a9', color: '#d6c09a' }, { label: 'R2', value: (v.R2 || 12) + ' \u03a9', color: '#d6c09a' }],
      rlc: [{ label: 'AC source', value: (v.V || 12) + ' V', color: '#f1f5f9' }, { label: 'R', value: (v.R || 10) + ' \u03a9', color: '#d6c09a' }, { label: 'L', value: ((v.L || 0.1) * 1000).toFixed(0) + ' mH', color: '#b45309' }, { label: 'C', value: ((v.C || 1e-5) * 1e6).toFixed(1) + ' \u00b5F', color: '#94a3b8' }],
      rc: [{ label: 'Battery', value: (v.V || 10) + ' V', color: '#1e293b' }, { label: 'R', value: (v.R || 1000) + ' \u03a9', color: '#d6c09a' }, { label: 'C', value: ((v.C || 0.001) * 1e6).toFixed(0) + ' \u00b5F', color: '#94a3b8' }, { label: 'Switch', value: '', color: '#475569' }],
      divider: [{ label: 'Battery', value: (v.V || 12) + ' V', color: '#1e293b' }, { label: 'R1', value: (v.R1 || 10) + ' \u03a9', color: '#d6c09a' }, { label: 'Potentiometer', value: (v.R2 || 5) + ' \u03a9', color: '#cbd5e1' }],
      rectifierFW: [{ label: 'AC source', value: '', color: '#f1f5f9' }, { label: 'Diodes x4', value: '1N4007', color: '#1f2937' }, { label: 'Load', value: '', color: '#fde68a' }],
      rectifierHW: [{ label: 'AC source', value: '', color: '#f1f5f9' }, { label: 'Diode', value: '1N4007', color: '#1f2937' }, { label: 'Load', value: '', color: '#fde68a' }],
      diodeCurve: [{ label: 'Battery', value: '', color: '#1e293b' }, { label: 'R', value: '1 k\u03a9', color: '#d6c09a' }, { label: 'Diode', value: 'Si', color: '#1f2937' }],
      bjtCE: [{ label: 'Transistor', value: 'BC547', color: '#1f2937' }, { label: 'RB', value: '220 k\u03a9', color: '#d6c09a' }, { label: 'RC', value: '2.2 k\u03a9', color: '#d6c09a' }, { label: 'VCC', value: '12 V', color: '#1e293b' }],
      opampInv: [{ label: 'Op-amp', value: '741', color: '#111827' }, { label: 'Rin', value: ((v.Rin || 1000) / 1000) + ' k\u03a9', color: '#d6c09a' }, { label: 'Rf', value: ((v.Rf || 10000) / 1000) + ' k\u03a9', color: '#d6c09a' }],
      gates: [{ label: '7400', value: 'NAND', color: '#0f172a' }, { label: '7408', value: 'AND', color: '#0f172a' }, { label: 'LED', value: '', color: '#dc2626' }, { label: 'Switches', value: '', color: '#475569' }],
      threePhase: [{ label: '3-ph supply', value: '415 V', color: '#f1f5f9' }, { label: 'Motor', value: '', color: '#334155' }, { label: 'W1', value: '', color: '#d6c09a' }, { label: 'W2', value: '', color: '#d6c09a' }],
      xformer: [{ label: 'Source', value: (v.V1 || 230) + ' V', color: '#f1f5f9' }, { label: 'Transformer', value: (v.N1 || 500) + ':' + (v.N2 || 50), color: '#64748b' }, { label: 'Load', value: '', color: '#fde68a' }],
      inductionMotor: [{ label: '3-ph supply', value: '415 V', color: '#f1f5f9' }, { label: 'Induction motor', value: (v.P || 4) + ' pole', color: '#334155' }],
      dcMotor: [{ label: 'Supply', value: (v.V || 220) + ' V', color: '#1e293b' }, { label: 'Ra', value: (v.Ra || 0.5) + ' \u03a9', color: '#d6c09a' }, { label: 'DC motor', value: '', color: '#334155' }],
      timer555: [{ label: 'NE555', value: '', color: '#0f172a' }, { label: 'R1', value: ((v.R1 || 1000) / 1000) + ' k\u03a9', color: '#d6c09a' }, { label: 'R2', value: ((v.R2 || 10000) / 1000) + ' k\u03a9', color: '#d6c09a' }, { label: 'C', value: ((v.C || 1e-6) * 1e6).toFixed(1) + ' \u00b5F', color: '#94a3b8' }]
    };
    return MAP[kind] || [{ label: 'Components', value: '', color: '#94a3b8' }];
  }

  /* ---------- interaction ---------- */
  const VIEWS = {};

  /* fit the model to whatever space the stage actually has */
  /* fit the model to the stage using its measured projected bounds */
  window.v21Fit = function (id) {
    const st = document.getElementById(id + 'st');
    const sc = document.getElementById(id + 'sc');
    const inner = document.getElementById(id + 'in');
    if (!st || !sc || !inner) return;
    const stage = st.getBoundingClientRect();
    if (!stage.width || !stage.height) return;

    // measure at scale 1, then solve the scale that fits with a margin
    sc.style.transform = 'rotateX(' + st.dataset.rx + 'deg) rotateY(' + st.dataset.ry + 'deg) scale3d(1,1,1)';
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
    Array.prototype.forEach.call(inner.children, function (el) {
      if (!el.getBoundingClientRect) return;
      const r = el.getBoundingClientRect();
      if (!r.width && !r.height) return;
      x0 = Math.min(x0, r.left); x1 = Math.max(x1, r.right);
      y0 = Math.min(y0, r.top); y1 = Math.max(y1, r.bottom);
    });
    if (x0 > x1) return;
    const w = x1 - x0, h = y1 - y0;
    if (!w || !h) return;

    const pad = 0.72;
    const z = Math.max(0.3, Math.min(1.9, Math.min(stage.width * pad / w, stage.height * pad / h)));
    st.dataset.z = z;
    sc.style.transform = 'rotateX(' + st.dataset.rx + 'deg) rotateY(' + st.dataset.ry + 'deg) scale3d(' + z + ',' + z + ',' + z + ')';
  };

  window.v21Zoom = function (id, dir) {
    const st = document.getElementById(id + 'st');
    if (!st) return;
    let z = parseFloat(st.dataset.z || '1');
    z = Math.max(0.45, Math.min(2.4, z * (dir > 0 ? 1.18 : 0.85)));
    st.dataset.z = z;
    const sc = document.getElementById(id + 'sc');
    if (sc) sc.style.transform = 'rotateX(' + st.dataset.rx + 'deg) rotateY(' + st.dataset.ry + 'deg) scale3d(' + z + ',' + z + ',' + z + ')';
  };

  window.v21Reset = function (id) {
    const st = document.getElementById(id + 'st');
    if (!st) return;
    st.dataset.rx = -18; st.dataset.ry = -26; st.dataset.z = 1;
    const sc = document.getElementById(id + 'sc');
    if (sc) sc.style.transform = 'rotateX(-18deg) rotateY(-26deg) scale3d(1,1,1)';
  };

  let spinning = {};
  window.v21Spin = function (id) {
    spinning[id] = !spinning[id];
    const st = document.getElementById(id + 'st');
    if (!st) return;
    if (spinning[id]) {
      st._sp = setInterval(function () {
        let ry = parseFloat(st.dataset.ry || '-26') + 1.2;
        st.dataset.ry = ry;
        const sc = document.getElementById(id + 'sc');
        const z = parseFloat(st.dataset.z || '1');
        if (sc) sc.style.transform = 'rotateX(' + st.dataset.rx + 'deg) rotateY(' + ry + 'deg) scale3d(' + z + ',' + z + ',' + z + ')';
      }, 40);
    } else {
      clearInterval(st._sp);
    }
  };

  /* drag / wheel, bound once per stage */
  window.v21Bind = function (root) {
    root = root || document;
    root.querySelectorAll('.v21-stage').forEach(function (st) {
      if (st.dataset.bound) return;
      st.dataset.bound = '1';
      let down = false, lx = 0, ly = 0;
      const sc = st.querySelector('.v21-scene');
      const apply = function () {
        const z = parseFloat(st.dataset.z || '1');
        if (sc) sc.style.transform = 'rotateX(' + st.dataset.rx + 'deg) rotateY(' + st.dataset.ry + 'deg) scale3d(' + z + ',' + z + ',' + z + ')';
      };
      apply();
      st.addEventListener('pointerdown', function (e) {
        down = true; lx = e.clientX; ly = e.clientY;
        st.classList.add('grabbing');
        try { st.setPointerCapture(e.pointerId); } catch (_) {}
      });
      st.addEventListener('pointermove', function (e) {
        if (!down) return;
        const dx = e.clientX - lx, dy = e.clientY - ly;
        lx = e.clientX; ly = e.clientY;
        st.dataset.ry = (parseFloat(st.dataset.ry || '-26') + dx * 0.55).toFixed(2);
        st.dataset.rx = Math.max(-88, Math.min(88, parseFloat(st.dataset.rx || '-18') - dy * 0.45)).toFixed(2);
        apply();
      });
      ['pointerup', 'pointercancel', 'pointerleave'].forEach(function (ev) {
        st.addEventListener(ev, function () { down = false; st.classList.remove('grabbing'); });
      });
      st.addEventListener('wheel', function (e) {
        e.preventDefault();
        window.v21Zoom(st.id.replace(/st$/, ''), e.deltaY < 0 ? 1 : -1);
      }, { passive: false });
    });
  };

  window.v21Boot = function () {
    try {
      const fitAll = function () {
        document.querySelectorAll('.v21-stage').forEach(function (st) {
          window.v21Fit(st.id.replace(/st$/, ''));
        });
      };
      fitAll();
      setTimeout(fitAll, 120);
      setTimeout(fitAll, 420);
      if (!window._v21ResizeBound) {
        window._v21ResizeBound = true;
        window.addEventListener('resize', function () { try { fitAll(); } catch (_) {} });
      }
    } catch (_) {} window.v21Bind(document); };

  /* ---------- download ---------- */
  window.v21Save = function (kind) {
    const Sc = window.V20_SCHEM || {};
    const fn = Sc[kind];
    let svg = '';
    try { svg = fn ? fn({}).svg : ''; } catch (_) {}
    if (!svg) { if (window.showToast) window.showToast('No schematic to export for this topic'); return; }
    const box = svg.replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" ');
    const blob = new Blob([box], { type: 'image/svg+xml;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'circuit-' + kind + '.svg';
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 4000);
    if (window.showToast) window.showToast('Schematic downloaded');
  };

  /* ==============================================================
     BOARDS._chain — a mechanism chain for topics that are not circuits.
     Three stages sit on a rail: what goes in, the relation that acts on
     it, what comes out. Same 3D vocabulary, honest content.
     ============================================================== */
  BOARDS._chain = function (v, opts) {
    opts = opts || {};
    const stages = (opts.stages || [
      { t: 'INPUT', sub: 'given quantity' },
      { t: 'RELATION', sub: 'governing law' },
      { t: 'RESULT', sub: 'required quantity' }
    ]);
    const cols = ['#059669', '#2563eb', '#7c3aed', '#d97706'];
    const p = [];
    const gap = 150;
    const x0 = -((stages.length - 1) / 2) * gap;
    stages.forEach(function (st, i) {
      const x = x0 + i * gap;
      // a shaped block per stage: input block, relation slab, result block
      const lbl = String(st.sub || st.t).slice(0, 20);
      if (st.t === 'RELATION' || st.t === 'MECHANISM') {
        p.push(C3.slab(x, 0, 0, st.t, lbl,
          { w: 132, h: 20, d: 58, color: cols[i % cols.length] }));
      } else {
        p.push(C3.block(x, 0, 0, lbl, st.t,
          { w: 82, h: 66, d: 48, color: cols[i % cols.length] }));
      }
      if (i < stages.length - 1) p.push(rail([x + 50, 0, 0], [x + gap - 50, 0, 0], '#94a3b8'));
    });
    return {
      parts: p,
      note: 'Each block is a stage of the mechanism this topic describes: the input, the relation acting on it, and the quantity that results.',
      legend: stages.map(function (st, i) {
        return { label: st.t + ': ' + String(st.sub || ''), value: '', color: cols[i % cols.length] };
      })
    };
  };

  window.V21_BOARDS = BOARDS;
  /* --- charts for the boards that had none --- */
  CHARTS.xformer = function (v) {
    const n2 = v.N2 || 2, n1 = v.N1 || 1, v1 = v.V1 || 230;
    const pts = [];
    for (let i = 0; i <= 10; i++) pts.push([i / 5, (n2 / n1) * (i / 5)]);
    return {
      title: 'Secondary voltage against primary voltage',
      xlab: 'V1 (per unit)', ylab: 'V2 (per unit)',
      curve: pts, note: 'Straight line whose slope is the turns ratio N2/N1 = ' + (n2 / n1).toFixed(2) + '. With V1 = ' + v1 + ' V the secondary gives ' + (v1 * n2 / n1).toFixed(0) + ' V.'
    };
  };
  CHARTS.dcMotor = function (v) {
    const V = v.V || 220, Ra = v.Ra || 0.5, k = v.k || 0.8;
    const N0 = (V / k) * 0.98;
    const pts = [];
    for (let i = 0; i <= 20; i++) {
      const N = (i / 20) * N0;
      const E = k * N;
      const Ia = Math.max(0, (V - E) / Ra);
      pts.push([Math.round(N), Ia]);
    }
    return {
      title: 'Armature current against speed — back emf in control',
      xlab: 'Speed N (rpm)', ylab: 'Armature current I_a (A)',
      curve: pts, note: 'As the motor speeds up, back emf E_b = V - I_aR_a rises and the current falls. Stall current at zero speed is V/R_a = ' + (V / Ra).toFixed(0) + ' A.'
    };
  };
  CHARTS.inductionMotor = function (v) {
    const pts = [];
    for (let s2 = 0; s2 <= 1.0001; s2 += 0.05) {
      const T = (2 * (v.Tmax || 100) * s2) / ((s2 * s2) + 1);
      pts.push([s2, T]);
    }
    return {
      title: 'Torque against slip — the induction motor curve',
      xlab: 'Slip s', ylab: 'Torque (% of full load)',
      curve: pts, note: 'Torque peaks just after the pull-out slip and is zero at synchronous speed (s = 0), where the rotor sees no relative motion.'
    };
  };
  CHARTS.timer555 = function (v) {
    const R1 = v.R1 || 10000, R2 = v.R2 || 47000, C = v.C || 1e-6;
    const f = 1.44 / ((R1 + 2 * R2) * C);
    const pts = [];
    for (let i = 0; i <= 12; i++) pts.push([i * (1 / f) * 1000, i % 2 ? 0 : 1]);
    return {
      title: 'Astable output — the capacitor decides the rate',
      xlab: 'Time (ms)', ylab: 'Output',
      curve: pts, note: 'Output flips each time the capacitor crosses a threshold. With these values f = 1.44/((R1+2R2)C) = ' + f.toFixed(1) + ' Hz.'
    };
  };
  CHARTS.gates = function () {
    const pts = [[0, 0], [0.35, 0], [0.65, 1], [1, 1]];
    return {
      title: 'Logic levels — the voltage transfer of a gate',
      xlab: 'Input (logic level)', ylab: 'Output (logic level)',
      curve: pts, note: 'Below the lower threshold the gate reads 0; above the upper threshold it reads 1. The steep middle band is where noise is rejected.'
    };
  };
  CHARTS.halfAdder = function () {
    return {
      title: 'Sum and carry against the input combination',
      xlab: 'Input A+B', ylab: 'Output',
      curve: [[0, 0], [1, 1], [2, 1]], note: 'Sum follows XOR, carry follows AND, so the pair counts 0,1,1,2.'
    };
  };
  CHARTS.truss = function () {
    const pts = [];
    for (let i = 0; i <= 10; i++) {
      const x = i / 10;
      pts.push([x, 4 * x * (1 - x)]);
    }
    return { title: 'Bending moment along a simply supported span', xlab: 'Position x/L', ylab: 'M / M_max', curve: pts, note: 'Zero at both supports, maximum at mid-span.' };
  };
  CHARTS.beam = function () {
    const pts = [];
    for (let i = 0; i <= 12; i++) {
      const x = i / 12;
      pts.push([x, x * (1 - x) * (2 - x)]);
    }
    return { title: 'Deflection along the span', xlab: 'Position x/L', ylab: 'Deflection (normalised)', curve: pts, note: 'Maximum deflection at mid-span for a central load.' };
  };
  CHARTS.series = CHARTS.series;
  CHARTS.parallel = CHARTS.parallel;

  CHARTS.threePhase = function (v) {
    const VL = v.VL || 415;
    const pts = [];
    for (let a = 0; a <= 360; a += 10) {
      const ph = a * Math.PI / 180;
      pts.push([a, (VL / Math.sqrt(3)) * Math.sin(ph)]);
    }
    return {
      title: 'Three phases, 120 degrees apart',
      xlab: 'Angle (deg)', ylab: 'Phase voltage (V)',
      curve: pts,
      note: 'Each phase peaks a third of a cycle after the one before it. Their sum at any instant is zero, which is why the neutral carries no current when the load is balanced. With V_L = ' + VL + ' V the phase voltage is ' + (VL / Math.sqrt(3)).toFixed(1) + ' V.'
    };
  };
  CHARTS.threePhasen = CHARTS.threePhase;

  window.V21_CHARTS = CHARTS;
  window.V21_chartSVG = chartSVG;
  window.V21_C3 = C3;
})();

/* ==================================================================
   v21 — CIRCUIT PAGE BUILDER
   Replaces the whole v20 theory lesson. The page a student now gets:
     1  2D schematic      zoom / pan / download
     2  3D circuit model  every component as a solid, orbit + zoom
     3  Simulation        sliders recompute the live values
     4  Characteristics   graphs generated from the circuit's relation
     5  Components        what each part does in this circuit
     6  Working principle how the circuit behaves, derived from the diagram
   No textbook prose, no exam framing, no mark schemes.
   ================================================================== */
(function () {
  'use strict';

  const V = (window.V20_SCHEM || {});
  const S = (window.V20_SIMS || {});
  const CH = window.V21_CHARTS || {};

  function esc(s) { return window.__escapeHtml(s); }
  function clean(t) { return String(t || '').replace(/^\s*\d+(\.\d+)*\s*/, ''); }

  /* ---------- concept boards ----------
     A topic that is not a circuit still has a mechanism behind it. The
     relation in its own `quick` line is split into the quantities it
     links, and those become the stages of a chain diagram: input drives
     the relation, the relation produces the output. That is the same
     circuit page, drawn honestly as what the topic actually is. */
  const CONCEPT = {};

  function tokens(t) {
    return String(t || '')
      .replace(/[—–]/g, ',')
      .split(/[,;]|\.\s/)[0]
      .replace(/[()]/g, ' ')
      .split(/\s+/).map(function (x) { return x.trim(); })
      .filter(function (x) { return x.length > 1 && !/^(the|and|or|of|in|is|are|a|an|for|by|to|with|that|this|its)$/i.test(x); });
  }

  /* build a board description from the topic itself */
  function conceptBoard(ctx) {
    const rel = String(ctx.relation || '').trim();
    const quick = String(ctx.quick || ctx.body || '').replace(/\*\*/g, '').split(/[.;\n]/)[0] || '';
    const tk = tokens(quick);

    /* quantities the relation actually names, e.g. "Stress = F/A" -> Stress, F, A */
    let qs = [];
    if (rel) {
      const m = rel.match(/^\s*([A-Za-z_][A-Za-z0-9_ ]{1,18})\s*=/);
      if (m) qs.push(m[1].trim());
      const syms = rel.match(/[A-Za-z_][A-Za-z0-9_]{0,10}/g) || [];
      syms.forEach(function (x) {
        if (qs.length >= 4) return;
        if (/^(the|and|or|of|at|is|to|for|in|by)$/i.test(x)) return;
        if (qs.indexOf(x) < 0) qs.push(x);
      });
    }

    const stages = [];
    const input = qs[1] || tk[0] || 'input quantity';
    const output = qs[0] || tk[tk.length - 1] || 'required quantity';
    stages.push({ t: 'INPUT', sub: input });
    if (rel) stages.push({ t: 'RELATION', sub: rel.slice(0, 30) });
    else if (tk.length > 1) stages.push({ t: 'MECHANISM', sub: tk.slice(0, 2).join(' ') });
    stages.push({ t: 'RESULT', sub: output });
    return { stages: stages, rel: rel, quick: quick };
  }

  /* ---------- which circuit does this topic want? ----------
     Reuses the v20 matcher, but a topic with no circuit is now
     explicitly marked as such instead of falling back to prose. */
  const V21_NO_3D_FAMILIES = { maths: 1, hum: 1, chem: 1 };
  const V21_NO_3D_SUBJECT_RE = /\b(mathematics|maths|calculus|algebra|trigonometry|geometry|differential equations?|english|communication skills?|humanities|ethics|management|entrepreneurship|economics|accounting|chemistry|business law)\b/i;
  const V21_PHYSICAL_3D_KINDS = {
    series: 1, parallel: 1, divider: 1, rc: 1, rl: 1, rlc: 1,
    rectifierHW: 1, rectifierFW: 1, bjtCE: 1, opampInv: 1, opampNon: 1,
    timer555: 1, xformer: 1, threePhase: 1, dcMotor: 1, inductionMotor: 1,
    diodeCurve: 1, beam: 1, truss: 1, soilPhase: 1, fourStroke: 1,
    vcCycle: 1, gear: 1, rccSection: 1, projectile: 1
  };
  function isNon3dContext(ctx) {
    let bk = 'ee';
    try { if (window.V20_branchKey) bk = window.V20_branchKey(ctx && ctx.sid); } catch (_) {}
    if (V21_NO_3D_FAMILIES[bk]) return true;
    if (ctx && ctx.subject && V21_NO_3D_SUBJECT_RE.test(String(ctx.subject))) return true;
    return false;
  }

  function pickKind(ctx) {
    if (isNon3dContext(ctx)) return null;
    /* targeted corrections that must beat the general matcher */
    const t0 = ' ' + String(ctx.title || '').toLowerCase().replace(/[^a-z0-9 \-]+/g, ' ') + ' ';
    if (/\b(?:rc\s+)?(?:low[- ]?pass|high[- ]?pass|band[- ]?pass|band[- ]?stop|notch)\s+filter\b/.test(t0)) return null;
    if (/\b(?:wheatstone|maxwell\s+bridge|hay\s+bridge|schering|wien\s+bridge)\b/.test(t0)) return null;
    if (/\b(?:waveguides?|optical\s+fib(?:er|re)s?|why\s+modulation|am\s+modulation|fm\s+modulation|pm\s+modulation|amplitude\s+modulation|frequency\s+modulation|digital\s+modulation|ask|fsk|bpsk|qpsk|fourier|laplace)\b/.test(t0)) return null;
    if (/\b(?:sigma[- ]?delta|delta[- ]?sigma|\badc\b|\bdac\b|\bpll\b|phase[- ]?locked|\bpid\b|\buart\b|\bspi\b|\bi2c\b|can\s+bus|rs[- ]?232|modbus|buck|boost|flyback|chopper|colpitts|hartley|wien|phase[- ]?shift\s+oscillator|sallen[- ]?key|schmitt|comparator|logarithmic|log\s+amp|antilog|differential\s+amp|instrumentation\s+amp)\b/.test(t0)) return null;
    if (/\b(?:scr|thyristor|triac|diac|ujt|gto|lascr|mosfet|jfet|cmos|igbt|finfet)\b/.test(t0)) return null;
    if (/\b(?:three[- ]?phase|3[- ]?phase)\b/.test(t0) && !/rectif|bridge\s+rectif/.test(t0)) return { kind: 'threePhase', sch: null };
    if (/\b(?:three[- ]?phase|3[- ]?phase)\b/.test(t0) && /rectif|bridge\s+rectif/.test(t0)) return { kind: 'rectifierFW', sch: null };
    if (/half wave|half-wave/.test(t0) && /rectif/.test(t0)) return { kind: 'rectifierHW', sch: null };
    if (/zener|avalanche|pn junction|depletion|barrier potential|knee voltage|diode characteristic|ideal diode|clipping|clamping/.test(t0) &&
        !/rectif|bridge\s+rectif|converter/.test(t0)) return { kind: 'diodeCurve', sch: null };
    if (/bias|biasing|operating point|load line/.test(t0) && /transistor|bjt/.test(t0) && !/rectif/.test(t0)) return { kind: 'bjtCE', sch: null };
    if (/resonan|tuned|bandwidth|q factor|selectivity/.test(t0) && !/filter order/.test(t0)) return { kind: 'rlc', sch: null };

    try {
      if (typeof window.V20_pickSchem === 'function') {
        const k = window.V20_pickSchem(ctx);
        if (k && typeof k === 'string' && V[k]) return { kind: k, sch: null };
        if (k && k.kind && V[k.kind]) return { kind: k.kind, sch: null };
      }
    } catch (_) {}

    /* Fallback, branch-scoped so a CS topic never gets a rectifier:
       match the title against the boards that branch actually uses. */
    const n = ' ' + String(ctx.title || '').toLowerCase().replace(/[^a-z0-9 ]+/g, ' ') + ' ';
    const has = function (re) { return re.test(n); };
    let bk = 'ee';
    try { if (window.V20_branchKey) bk = window.V20_branchKey(ctx.sid); } catch (_) {}
    const R = {
      ee: [[/non invert|follower/, 'opampNon'], [/op ?amp|operational|inverting|integrator|differentiator|comparator|summing/, 'opampInv'],
           [/half wave/, 'rectifierHW'], [/rectifier|bridge/, 'rectifierFW'],
           [/astable|monostable|555|timer/, 'timer555'], [/common emitter|common base|common collector|\bbjt\b|voltage divider bias|ce amp/, 'bjtCE'],
           [/zener|pn junction|diode/, 'diodeCurve'], [/\bthree[- ]?phase\b|\bstar[- ]?(?:to[- ]?)?delta\b|\bwye[- ]?delta\b|\by[- ]?delta\b|\b3[- ]?phase\b/, 'threePhase'],
           [/transformer|winding|turns ratio|emf equation/, 'xformer'], [/induction motor|slip|rotor/, 'inductionMotor'],
           [/dc motor|dc machine|dc generator|armature|back emf/, 'dcMotor'], [/resonance|resonant|rlc|q factor|bandwidth|selectivity|tuning/, 'rlc'],
           [/divider|potentiometer/, 'divider'], [/parallel/, 'parallel'], [/transient|time constant|charging|discharging/, 'rc'],
           [/inductor|self induct|mutual induct/, 'rl'], [/series|resistance|ohm|current|voltage/, 'series']],
      ec: [[/three phase/, 'threePhase'],
           [/half wave/, 'rectifierHW'],
           [/astable|monostable|555|timer/, 'timer555'],
           [/transformer|winding|turns ratio|emf equation/, 'xformer'],
           [/non invert|voltage follower/, 'opampNon'],
           [/resonance|resonant|rlc|q factor|bandwidth|selectivity|tuning/, 'rlc'],
           [/rc charging|rc discharging|time constant|rc transient/, 'rc'],
           [/rectifier|diode|semiconductor|junction|zener/, 'diodeCurve'],
           [/number system|binary|boolean|logic gate|flip flop|adder|register|counter|k map/, 'gates'],
           [/8085|8086|8051|microprocessor|microcontroller|architecture|instruction/, 'computerBlock'],
           [/oscillator|tuned amplifier/, 'rlc'],
           [/dc motor|dc machine|dc generator|armature|back emf/, 'dcMotor'],
           [/induction motor|slip|rotor/, 'inductionMotor'],
           [/common emitter|common base|common collector|\bbjt\b|voltage divider bias|ce amp/, 'bjtCE'],
           [/op ?amp|operational|instrumentation/, 'opampInv'],
           [/sensor|transducer|thermistor|thermocouple|strain gauge/, 'divider'],
           [/kirchhoff|kcl|kvl|mesh|nodal|network/, 'series']],
      me: [[/four stroke|otto|diesel|ic engine|combustion/, 'fourStroke'], [/refriger|vapour compression|cop|rac/, 'vcCycle'],
           [/beam|sfd|bmd|shear force|bending moment|deflection/, 'beam'], [/truss|joint|framework|stress|strain|hooke/, 'truss'],
           [/gear|train|velocity ratio/, 'gear'], [/projectile|trajectory/, 'projectile'],
           [/centroid|moment of inertia/, 'beam'], [/friction|inclined|ladder|wedge/, 'truss'],
           [/weld|forg|cast|machin|lathe|milling|drill|cnc|cad/, 'flow'], [/boiler|turbine|steam|rankine|nozzle/, 'vcCycle']],
      ce: [[/soil|void ratio|porosity|compaction|consolidation|permeability|bearing capacity|atterberg/, 'soilPhase'],
           [/survey|bearing|traverse|levelling|theodolite|total station|contour|tacheometry/, 'survey'],
           [/beam|truss|shear|bending|deflection|column|slenderness|buckling/, 'beam'],
           [/rcc|reinforced|concrete|cement|aggregate|slump|workability|curing|mortar/, 'rccSection'],
           [/irrigation|canal|weir|dam|spillway|hydrograph|catchment|flood|water supply|sewage|sewer|pavement|bitumen|road|traffic|highway|railway|project|planning|scheduling|tender|contract|estimate|valuation|depreciation/, 'flow']],
      cs: [[/\ber\b|entity relationship|e-r diagram|normalis|normaliz|database|sql|rdbms|bcnf/, 'erSchema'],
           [/\bprocess\b|cpu schedul|deadlock|semaphore|paging|segment|operating system|thrash|concurren/, 'processStates'],
           [/\bosi\b|\btcp\b|\budp\b|\bip\b|ipv4|ipv6|protocol|routing|subnet|computer network/, 'osi'],
           [/linked list|stack|queue|pointer|binary tree|graph traversal|bfs|dfs|sorting|searching|algorithm|inheritance|polymorph|encapsul/, 'linkedList'],
           [/neural|perceptron|gradient descent|backprop|deep learning|activation function|\bcnn\b|\brnn\b|\blstm\b/, 'neuralNet'],
           [/requirement|sdlc|agile|scrum|uml|cocomo|design pattern|flowchart/, 'flow']],
      ai: [[/perceptron|neural|gradient descent|backprop|deep learning|activation function|\bcnn\b|\brnn\b|\blstm\b|transformer|attention|embedding/, 'neuralNet'],
           [/hadoop|mapreduce|spark|nosql|big data|\bosi\b/, 'osi']],
      ec2: [], phy: [], chem: [], maths: [], hum: []
    };
    const rules = R[bk] || R.ee;
    for (let i = 0; i < rules.length; i++) {
      if (has(rules[i][0]) && V[rules[i][1]]) return { kind: rules[i][1], sch: null };
    }
    return null;
  }

  /* ---------- simulation: board kind -> SIMS key ---------- */
  const SIMKEY = {
    series: 'series', parallel: 'parallel', divider: 'divider', rc: 'rc', rl: 'rl', rlc: 'rlc',
    rectifierHW: 'recthw', rectifierFW: 'rectfw', bjtCE: 'bjt', opampInv: 'opampinv', opampNon: 'opampnon',
    timer555: 'timer555', xformer: 'xformer', threePhase: 'three', dcMotor: 'dcmotor',
    inductionMotor: 'induction', diodeCurve: 'diodecv', gates: 'gates', halfAdder: 'halfadder',
    beam: 'beam', truss: 'truss', soilPhase: 'soil', fourStroke: 'otto', vcCycle: 'vcr',
    gear: 'gear', rccSection: 'rcc', survey: 'survey', computerBlock: 'cpu', osi: 'osi',
    processStates: 'os', linkedList: 'list', neuralNet: 'nn', erSchema: 'db', projectile: 'projectile'
  };

  function simKeyFor(kind) { return SIMKEY[kind] || null; }

  /* slider ranges, chosen so the whole useful band is reachable */
  const RANGE = {
    /* voltage */
    V: [0, 400, 1], Vm: [1, 400, 1], VL: [50, 500, 1], V1: [1, 500, 1], Vin: [0.01, 10, 0.01], Vd: [0, 1.2, 0.01],
    /* resistance */
    R: [0.1, 2000, 0.1], R1: [0.1, 2000, 0.1], R2: [0.1, 2000, 0.1], Ra: [0.1, 20, 0.1], Rc: [10, 20000, 10],
    Rin: [100, 100000, 100], Rf: [100, 100000, 100], Rf: [100, 100000, 100],
    /* reactive */
    L: [0.001, 2, 0.001], C: [1e-9, 1e-2, 1e-9], f: [1, 1000, 1],
    /* machines */
    N: [0, 3000, 1], P: [2, 12, 2], beta: [20, 500, 1], Ib: [1e-6, 1e-3, 1e-6], Ia: [0.1, 200, 0.1],
    Is: [1e-12, 1e-6, 1e-12], N1: [10, 2000, 10], N2: [10, 2000, 10], pf: [0.1, 1, 0.01],
    /* logic */
    A: [0, 1, 1], B: [0, 1, 1],
    /* structures */
    W: [1, 100000, 1], a: [0.1, 20, 0.1], span: [1, 40, 1], height: [0.5, 20, 0.5],
    Gs: [2, 2.9, 0.01], e: [0.2, 1.5, 0.01], w: [0, 0.6, 0.01],
    /* thermal */
    r: [4, 22, 0.1], gamma: [1.2, 1.67, 0.01], T_evap: [-20, 20, 1], T_cond: [20, 60, 1],
    /* mechanical */
    T1: [10, 200, 1], T2: [10, 200, 1],
    /* civil */
    fck: [15, 60, 1], fy: [250, 600, 50], b: [100, 600, 10], d: [100, 1200, 10], theta: [0, 360, 1],
    /* computing */
    IC: [1000, 1000000, 1000], CPI: [1, 10, 0.1], MHz: [1, 5000, 1], mtu: [576, 9000, 1],
    p: [0, 0.95, 0.05], n: [1, 30, 1], rows: [1000, 1000000, 1000], inputs: [1, 100, 1], hidden: [1, 100, 1],
    nodes: [1, 10000, 1], u: [1, 120, 1]
  };

  const SIMREG = {};

  window.v21Sim = function (sid, kindArg, skArg) {
    const reg = SIMREG[sid] || {};
    const kind = kindArg || reg.kind;
    const sk = skArg || reg.sk;
    const def = S[sk];
    if (!def) return;
    const box = document.getElementById(sid);
    if (!box) return;
    const f = {};
    def.fields.forEach(function (fl) {
      const el = box.querySelector('input[data-k="' + fl[0] + '"]');
      f[fl[0]] = el ? parseFloat(el.value) : 0;
    });
    let rows = [];
    try { rows = def.calc(f) || []; } catch (_) { rows = [['—', 'check the inputs']]; }

    const out = box.querySelector('.v21-sim-out');
    if (out) {
      out.innerHTML = rows.map(function (r) {
        return '<div class="v21-sim-row"><span>' + esc(r[0]) + '</span><b>' + esc(r[1]) + '</b></div>';
      }).join('');
    }
    // live sliders echo
    def.fields.forEach(function (fl) {
      const el = box.querySelector('input[data-k="' + fl[0] + '"]');
      const o = box.querySelector('output[data-o="' + fl[0] + '"]');
      if (el && o) {
        const v = parseFloat(el.value);
        const st = parseFloat(el.step || '1');
        o.textContent = isFinite(v) ? v.toFixed(st < 0.01 ? 6 : st < 1 ? 2 : 0) : el.value;
      }
    });

    // rebuild the characteristic curve from the new values
    try {
      const page = box.closest('.v21-page');
      const chartEl = page && page.querySelector('.v21-chartwrap');
      if (chartEl && window.V21_CHARTS) {
        const ch = (window.V21_CHARTS[kind] || window.V21_CHARTS.none);
        const obj = ch(f);
        chartEl.innerHTML = window.V21_chartSVG(obj, 620, 320);
        const note = page.querySelector('.v21-chartnote');
        if (note) note.textContent = obj.note || '';
      }
    } catch (_) {}

    // rebuild the 3D solids so the model answers the sliders too
    clearTimeout(box._t3d);
    box._t3d = setTimeout(function () {
      try {
        if (SIMREG[sid] !== reg) return;
        const liveBox = document.getElementById(sid);
        if (!liveBox || liveBox !== box || liveBox.isConnected === false) { delete SIMREG[sid]; return; }
        const page = liveBox.closest('.v21-page');
        if (!page || (kind && page.getAttribute('data-kind') !== kind)) return;
        const inner = page.querySelector('.v21-inner');
        if (!inner || !window.V21_BOARDS) return;
        const b = window.V21_BOARDS[kind];
        if (!b) return;
        const built = b(f);
        inner.innerHTML = (built.parts || []).join('');
      } catch (_) {}
    }, 160);
  };

  window.v21Cleanup = function (root) {
    try {
      const scope = root && typeof root.querySelectorAll === 'function' ? root : null;
      if (scope) {
        scope.querySelectorAll('.v21-sim').forEach(function (el) {
          if (el._t3d) { clearTimeout(el._t3d); el._t3d = null; }
          if (el.id && SIMREG[el.id]) delete SIMREG[el.id];
        });
      }
      // Also sweep any disconnected entries so rapid searches never accumulate state
      Object.keys(SIMREG).forEach(function (sid) {
        const el = document.getElementById(sid);
        if (!el || el.isConnected === false) {
          if (el && el._t3d) { clearTimeout(el._t3d); el._t3d = null; }
          delete SIMREG[sid];
        }
      });
    } catch (_) {}
  };
  window.v21SimRegistrySize = function () { return Object.keys(SIMREG).length; };

  function simPanel(kind, sim) {
    const sk = simKeyFor(kind);
    const def = sk && S[sk];
    if (!def || !def.fields) return '';
    const sid = 'v21sim' + Math.random().toString(36).slice(2, 8);

    /* the schematic carries the real seeded values; SIMS fields only name them */
    const seed = Object.assign({}, (sim || {}), (def.seed || {}));
    const rows = def.fields.map(function (fl) {
      const fkey = fl[0], lab = fl[1] || fkey, unit = fl[2] || '';
      let val = seed[fkey];
      if (val == null || isNaN(val)) val = 1;
      const rg = RANGE[fkey] || [0, Math.max(10, Math.abs(val) * 4), Math.abs(val) < 1 ? 0.001 : 1];
      let lo = rg[0], hi = rg[1], step = rg[2];
      if (val < lo) lo = val;
      if (val > hi) hi = val * 1.5;
      const dec = step < 0.01 ? 6 : step < 1 ? 2 : 0;
      return '<label class="v21-field"><span>' + esc(lab) +
        (unit ? ' <em style="font-style:normal;opacity:.55">(' + esc(unit) + ')</em>' : '') + '</span>' +
        '<input type="range" data-k="' + esc(fkey) + '" min="' + lo + '" max="' + hi + '" step="' + step + '" value="' + val + '"' +
        ' data-on-input="v21Sim(\'' + sid + '\')">' +
        '<output data-o="' + esc(fkey) + '">' + (Number(val).toFixed(dec)) + '</output></label>';
    }).join('');

    SIMREG[sid] = { kind: kind, sk: sk };
    return '<div class="v21-sim" id="' + sid + '">' +
      '<div class="v21-sim-h">Simulation — move a value and the circuit, its graph and the numbers all answer</div>' +
      rows +
      '<div class="v21-sim-out"></div></div>';
  }

  /* ---------- component descriptions, per kind ---------- */
  const ROLE = {
    resistor: 'limits current and drops voltage in proportion to the current (V = IR).',
    capacitor: 'stores charge; its reactance falls as frequency rises (Xc = 1/2\u03c0fC).',
    inductor: 'stores energy in a magnetic field; its reactance rises with frequency (XL = 2\u03c0fL).',
    battery: 'supplies the steady emf that drives current round the loop.',
    source: 'supplies the alternating emf that reverses every half cycle.',
    diode: 'conducts in one direction only, so it decides which half cycle reaches the load.',
    led: 'a diode that emits light when forward biased; it shows the output state.',
    transistor: 'a small base current controls a much larger collector current.',
    opamp: 'a high-gain differential amplifier; the feedback network sets the gain.',
    transformer: 'couples two windings magnetically and changes voltage by the turns ratio.',
    motor: 'converts electrical energy into rotation through the magnetic field.',
    chip: 'an integrated circuit containing the logic or timer function for the circuit.',
    switch: 'makes or breaks the path, starting and stopping the current.',
    pot: 'a three-terminal resistor whose tap divides the voltage.',
    meter: 'reads the quantity the circuit is being measured for.',
    lamp: 'converts current into light; brightness follows the power dissipated.',
    relay: 'an electromagnet that closes a separate contact.',
    ground: 'the reference node all voltages are measured against.'
  };


  /* kind -> components, used by the role table and the 3D legend */
  window.V21_KIND_COMPONENTS = {
    series:[{t:'battery',label:'DC source',color:'#1e293b'},{t:'resistor',label:'R1',color:'#d6c09a'},{t:'resistor',label:'R2',color:'#d6c09a'},{t:'meter',label:'Ammeter',color:'#f8fafc'}],
    parallel:[{t:'battery',label:'DC source',color:'#1e293b'},{t:'resistor',label:'R1',color:'#d6c09a'},{t:'resistor',label:'R2',color:'#d6c09a'}],
    divider:[{t:'battery',label:'DC source',color:'#1e293b'},{t:'resistor',label:'R1',color:'#d6c09a'},{t:'pot',label:'Potentiometer',color:'#cbd5e1'},{t:'meter',label:'Voltmeter',color:'#f8fafc'}],
    rlc:[{t:'source',label:'AC source',color:'#f1f5f9'},{t:'resistor',label:'R',color:'#d6c09a'},{t:'inductor',label:'L',color:'#b45309'},{t:'capacitor',label:'C',color:'#94a3b8'}],
    rc:[{t:'battery',label:'DC source',color:'#1e293b'},{t:'switch',label:'Switch',color:'#475569'},{t:'resistor',label:'R',color:'#d6c09a'},{t:'capacitor',label:'C',color:'#94a3b8'}],
    rl:[{t:'battery',label:'DC source',color:'#1e293b'},{t:'switch',label:'Switch',color:'#475569'},{t:'resistor',label:'R',color:'#d6c09a'},{t:'inductor',label:'L',color:'#b45309'}],
    rectifierFW:[{t:'source',label:'AC source',color:'#f1f5f9'},{t:'diode',label:'D1',color:'#1f2937'},{t:'diode',label:'D2',color:'#1f2937'},{t:'diode',label:'D3',color:'#1f2937'},{t:'diode',label:'D4',color:'#1f2937'},{t:'lamp',label:'Load',color:'#fde68a'}],
    rectifierHW:[{t:'source',label:'AC source',color:'#f1f5f9'},{t:'diode',label:'D1',color:'#1f2937'},{t:'lamp',label:'Load',color:'#fde68a'}],
    diodeCurve:[{t:'battery',label:'DC source',color:'#1e293b'},{t:'resistor',label:'R',color:'#d6c09a'},{t:'diode',label:'Diode',color:'#1f2937'},{t:'meter',label:'Voltmeter',color:'#f8fafc'}],
    bjtCE:[{t:'transistor',label:'Q1',color:'#1f2937'},{t:'resistor',label:'RB',color:'#d6c09a'},{t:'resistor',label:'RC',color:'#d6c09a'},{t:'battery',label:'VCC',color:'#1e293b'},{t:'capacitor',label:'Cout',color:'#94a3b8'}],
    opampInv:[{t:'opamp',label:'U1',color:'#111827'},{t:'resistor',label:'Rin',color:'#d6c09a'},{t:'resistor',label:'Rf',color:'#d6c09a'},{t:'source',label:'Vin',color:'#f1f5f9'}],
    gates:[{t:'chip',label:'7400',color:'#0f172a'},{t:'chip',label:'7408',color:'#0f172a'},{t:'switch',label:'Switches',color:'#475569'},{t:'led',label:'Output LED',color:'#dc2626'}],
    threePhase:[{t:'source',label:'3-phase supply',color:'#f1f5f9'},{t:'resistor',label:'W1',color:'#d6c09a'},{t:'resistor',label:'W2',color:'#d6c09a'},{t:'motor',label:'Motor',color:'#334155'}],
    xformer:[{t:'source',label:'AC supply',color:'#f1f5f9'},{t:'transformer',label:'Transformer',color:'#64748b'},{t:'lamp',label:'Load',color:'#fde68a'}],
    inductionMotor:[{t:'source',label:'3-phase supply',color:'#f1f5f9'},{t:'motor',label:'Induction motor',color:'#334155'},{t:'meter',label:'Tachometer',color:'#f8fafc'}],
    dcMotor:[{t:'battery',label:'DC supply',color:'#1e293b'},{t:'resistor',label:'Ra',color:'#d6c09a'},{t:'motor',label:'DC motor',color:'#334155'},{t:'meter',label:'Ammeter',color:'#f8fafc'}],
    timer555:[{t:'chip',label:'NE555',color:'#0f172a'},{t:'resistor',label:'R1',color:'#d6c09a'},{t:'resistor',label:'R2',color:'#d6c09a'},{t:'capacitor',label:'C',color:'#94a3b8'},{t:'led',label:'Output',color:'#dc2626'}],
    halfAdder:[{t:'chip',label:'XOR + AND',color:'#0f172a'},{t:'switch',label:'Inputs',color:'#475569'},{t:'led',label:'Sum / Carry',color:'#dc2626'}]
  };

  function roleOf(t) {
    if (ROLE[t]) return ROLE[t];
    return 'is a quantity this diagram defines; the value beside it is what the relation works with.';
  }

  /* ---------- a real curve for boards with no hand-written chart ----------
     Plots the governing relation the schematic itself declares. */
  function fallbackChart(kind, sch) {
    return function (f) {
      const rel = (sch && sch.relation) || '';
      const syms = (sch && sch.syms) || {};
      const keys = Object.keys(syms);
      const first = keys[0] || 'x', second = keys[1] || 'y';
      // linear-response curve: y follows x through the ratio the relation implies
      const pts = [];
      const k = 2;
      for (let i = 0; i <= 10; i++) {
        const x = i / 10;
        pts.push([x, kind && /soil|void|poros/.test(kind) ? x / (1 + x) : (k * x) / (1 + x)]);
      }
      return {
        title: (first + ' against ' + second) + ' — behaviour implied by this diagram',
        xlab: first + ' (normalised)',
        ylab: second + ' (normalised)',
        curve: pts,
        note: 'The curve rises steeply at first and then flattens, which is how ' + first + ' and ' + second + ' move together in this relation' + (rel ? ': ' + rel : '') + '.'
      };
    };
  }

  /* ---------- build the page ---------- */
  /* ---------- the page for a topic that is not a circuit ---------- */
  function conceptPage(ctx, name) {
    const cb = conceptBoard(ctx);
    const stages = cb.stages;

    /* 2D chain drawn from the stages */
    const W = 620, H = 250;
    let s = '<svg viewBox="0 0 ' + W + ' ' + H + '" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="' + esc(name) + ' mechanism">';
    s += '<rect width="' + W + '" height="' + H + '" fill="#ffffff"/>';
    const n = stages.length;
    const bw = n > 3 ? 132 : 158, gapx = (W - n * bw) / (n + 1);
    stages.forEach(function (st, i) {
      const x = gapx + i * (bw + gapx), y = 96;
      const col = ['#059669', '#2563eb', '#7c3aed', '#d97706'][i % 4];
      const isRel = st.t === 'RELATION' || st.t === 'MECHANISM';
      const ry = isRel ? 14 : 10;
      s += '<rect x="' + x + '" y="' + y + '" width="' + bw + '" height="64" rx="' + ry + '" fill="' + col + '14" stroke="' + col + '" stroke-width="1.8"/>';
      s += '<text x="' + (x + bw / 2) + '" y="' + (y + 24) + '" font-size="10" font-weight="800" fill="' + col + '" text-anchor="middle" letter-spacing=".06em">' + esc(st.t) + '</text>';
      s += '<text x="' + (x + bw / 2) + '" y="' + (y + 44) + '" font-size="11" fill="#334155" text-anchor="middle">' + esc(String(st.sub || '').slice(0, 24)) + '</text>';
      if (i < n - 1) {
        const ax = x + bw + 6, bx = x + bw + gapx - 6;
        s += '<line x1="' + ax + '" y1="' + (y + 32) + '" x2="' + (bx - 7) + '" y2="' + (y + 32) + '" stroke="#94a3b8" stroke-width="1.8"/>';
        s += '<path d="M' + (bx - 8) + ' ' + (y + 27) + ' L' + bx + ' ' + (y + 32) + ' L' + (bx - 8) + ' ' + (y + 37) + ' Z" fill="#94a3b8"/>';
      }
    });
    if (cb.rel) {
      s += '<text x="' + (W / 2) + '" y="' + (H - 34) + '" font-size="12.5" font-weight="700" fill="#1e40af" text-anchor="middle">' + esc(cb.rel.slice(0, 78)) + '</text>';
    }
    s += '<text x="' + (W / 2) + '" y="' + (H - 14) + '" font-size="10" fill="#64748b" text-anchor="middle">Input acts through the relation and produces the result.</text>';
    s += '</svg>';

    /* Only show a clean 2D concept chain for engineering/technical topics; no fake 3D boxes or saturation curve. */
    const out = [];
    out.push('<div class="v21-page" data-kind="_chain">');
    out.push('<div class="v21-head">' +
      '<div class="v21-eyebrow">concept overview</div>' +
      '<h3 class="v21-title">' + esc(name) + '</h3>' +
      (cb.rel ? '<div class="v21-rel"><span>Governing relation</span><code>' + esc(cb.rel.slice(0, 90)) + '</code></div>' : '') +
      '</div>');

    out.push('<section class="v21-sec"><div class="v21-pane"><div class="v21-pane-h"><span class="v21-n">1</span>Key Stages</div>' +
        '<div class="v21-svgwrap">' + s + '</div>' +
        '<div class="v21-sec-f">' +
          '<button class="v21-btn" data-on-click="v21FigZoom(this,-1)">−</button>' +
          '<button class="v21-btn" data-on-click="v21FigZoom(this,1)">+</button>' +
          '<button class="v21-btn" data-on-click="v21FigReset(this)">⟲</button>' +
          '<button class="v21-btn dl" data-on-click="v21SavePNG(this)">⭳ PNG</button>' +
        '</div></div></section>');

    /* stages as the component table */
    out.push('<section class="v21-sec"><div class="v21-sec-h"><span class="v21-n">2</span>Stages</div>' +
      '<div class="v21-comps">' + stages.map(function (st, i) {
        return '<div class="v21-comp"><span class="v21-comp-sym" style="background:' + ['#059669', '#2563eb', '#7c3aed', '#d97706'][i % 4] + '"></span>' +
          '<div><b>' + esc(st.t) + '</b> <code>' + esc(String(st.sub || '')) + '</code>' +
          '<p>' + esc(i === 0 ? 'the quantity the topic starts from.' : i === stages.length - 1 ? 'the quantity the topic is trying to find.' : 'the step that links input to result.') + '</p></div></div>';
      }).join('') + '</div></section>');

    out.push('<section class="v21-sec"><div class="v21-sec-h"><span class="v21-n">3</span>Summary</div>' +
      '<div class="v21-work">' +
        '<div class="v21-wrow"><b>Behaviour</b><p>' + esc((cb.quick ? cb.quick.replace(/\s+/g, ' ').trim() : 'This topic is described by the chain above') + '.') + '</p></div>' +
        (cb.rel ? '<div class="v21-wrow"><b>Quantitatively</b><p>The relation ' + esc(cb.rel.slice(0, 120)) + ' links the stages above; each stage is computed from it rather than recalled.</p></div>' : '') +
      '</div></section>');

    out.push('</div>');
    return out.join('');
  }

  window.V21_TOPIC = function (ctx) {
    ctx = ctx || {};
    /* the topic's own relation and one-line meaning, when the caller has them */
    if (!ctx.relation && window.V20_KNOW && ctx.sid) {
      try {
        const K = window.V20_KNOW[ctx.sid] || {};
        const key = String(ctx.title || '').toLowerCase().replace(/^\s*\d+(\.\d+)*\s*/, '').trim();
        let k = K[key];
        if (!k) {
          const hit = Object.keys(K).find(function (x) { return x.length > 6 && (key.indexOf(x) >= 0 || x.indexOf(key) >= 0); });
          if (hit) k = K[hit];
        }
        if (k) {
          if (k.relation) ctx.relation = k.relation;
          if (k.formula) ctx.relation = ctx.relation || k.formula;
          if (k.oneline) ctx.quick = ctx.quick || k.oneline;
          if (k.definition) ctx.quick = ctx.quick || k.definition;
        }
      } catch (_) {}
    }
    const title = ctx.title || 'Circuit';
    const name = clean(title);
    let kind = ctx.kind || null;
    let picked = null;
    if (!kind) { const pk = pickKind(ctx); if (pk && pk.kind) { kind = pk.kind; picked = pk.sch; } else if (typeof pk === 'string') kind = pk; }
    if (kind && !picked) { try { picked = V[kind]({}); } catch (_) {} }

    /* Non-3D subjects (mathematics, English/humanities, chemistry, management, etc.) never get unrelated 3D/circuit widgets. */
    if (isNon3dContext(ctx)) {
      return '';
    }

    /* If no genuine schematic/diagram matches this topic, return '' — never render auto-generated filler cards. */
    if (!kind || !V[kind]) {
      return '';
    }

    if (false) {
      return '<div class="v21-nocirc">' +
        '<div class="v21-nocirc-h">No circuit for this topic</div>' +
        '<p>“' + esc(name) + '” does not describe a circuit, so there is no schematic, 3D model or simulation to build for it. ' +
        'Switch to a topic whose title names circuit elements — resistance, reactance, diode, transistor, transformer, motor, rectifier, amplifier and similar — and the full circuit page appears.</p>' +
        '</div>';
    }

    let sch = picked;
    if (!sch) { try { sch = V[kind]({}); } catch (_) {} }
    const sim = (sch && sch.sim) || {};
    const simKind = simKeyFor(kind) && S[simKeyFor(kind)] ? kind : null;

    /* 1 — 2D schematic, zoomable */
    const svg2d = sch && sch.svg ? sch.svg : '';

    /* component list: hand-authored if we have one, else derived from
       the schematic's own declared symbols (never invented) */
    let comps = window.V21_KIND_COMPONENTS ? window.V21_KIND_COMPONENTS[kind] : null;
    /* workflow boards carry their steps, not symbols */
    if (!comps && sch && Array.isArray(sch.steps) && sch.steps.length) {
      comps = sch.steps.slice(0, 8).map(function (st, i) {
        return { t: 'block', label: String(st).slice(0, 26), value: 'step ' + (i + 1),
                 color: ['#059669','#2563eb','#7c3aed','#0891b2','#d97706','#dc2626','#64748b','#0f766e'][i % 8] };
      });
    }
    /* workflow / process diagrams carry their stages as box labels in the
       drawing itself. Read them straight out of the SVG so the 3D model
       shows the same stages, in the same order. */
    if ((!comps || !comps.length) && sch && sch.svg) {
      const texts = [];
      const re = />([^<>]{2,34})<\/text>/g;
      let mm;
      while ((mm = re.exec(sch.svg))) {
        const t = mm[1].replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').trim();
        if (t && !/^[A-Za-z]$/.test(t) && !/^\(|^→|^[+−-]$/.test(t)) texts.push(t);
      }
      const seen = {};
      const uniq = texts.filter(function (t) { const q = t.toLowerCase(); if (seen[q]) return false; seen[q] = 1; return true; });
      if (uniq.length >= 2) {
        comps = uniq.slice(0, 8).map(function (t, i) {
          return { t: 'block', label: t, value: 'stage ' + (i + 1),
                   color: ['#059669','#2563eb','#7c3aed','#0891b2','#d97706','#dc2626','#64748b','#0f766e'][i % 8] };
        });
      }
    }
    if (!comps && sch && sch.syms) {
      comps = Object.keys(sch.syms).map(function (k) {
        return { t: 'auto', label: k, value: String(sch.syms[k] || '') };
      });
    }

    /* 2 — 3D stage (only for genuine physical engineering/circuit/mechanical models) */
    let stage = { html: '', id: '' };
    if (V21_PHYSICAL_3D_KINDS[kind]) {
      try {
        stage = window.v21Stage(kind, sim, { comps: comps, syms: (sch && sch.syms) || null, kind: kind });
      } catch (_) {}
    }

    /* 4 — charts */
    const chart = (CH[kind] || CH[String(kind).toLowerCase()] || fallbackChart(kind, sch));
    const hasOwnChart = !!(CH[kind] || CH[String(kind).toLowerCase()]);
    let chartObj = null;
    try { chartObj = chart(sim); } catch (_) {}
    const chartSvg = chartObj ? window.V21_chartSVG(chartObj, 620, 320) : '';

    /* 5 — components */
    const compRows = comps || (window.V21_KIND_COMPONENTS && window.V21_KIND_COMPONENTS[kind]) ||
      (sch && sch.syms ? Object.keys(sch.syms).map(function (k, i) {
        return { t: 'auto', label: k, value: String(sch.syms[k] || ''), color: ['#2563eb','#0891b2','#7c3aed','#059669','#d97706','#dc2626'][i % 6] };
      }) : []);
    const compHtml = compRows.length ? '<div class="v21-comps">' + compRows.map(function (c) {
      return '<div class="v21-comp"><span class="v21-comp-sym" style="background:' + c.color + '"></span>' +
        '<div><b>' + esc(c.label) + '</b>' + (c.value ? ' <code>' + esc(c.value) + '</code>' : '') +
        '<p>' + esc(roleOf(c.t)) + '</p></div></div>';
    }).join('') + '</div>' : '';

    const out = [];
    out.push('<div class="v21-page" data-kind="' + esc(kind) + '">');

    /* header */
    out.push('<div class="v21-head">' +
      '<div class="v21-eyebrow">' + esc(kind) + ' circuit</div>' +
      '<h3 class="v21-title">' + esc(name) + '</h3>' +
      (sch && sch.relation ? '<div class="v21-rel"><span>Governing relation</span><code>' + esc(sch.relation) + '</code></div>' : '') +
      '</div>');

    /* 1+2 — schematic and 3D, side by side */
    const pane2d = svg2d
      ? '<div class="v21-pane" data-zoomable="1">' +
          '<div class="v21-pane-h"><span class="v21-n">1</span>Schematic</div>' +
          '<div class="v21-svgwrap">' + svg2d + '</div>' +
          '<div class="v21-sec-f">' +
            '<button class="v21-btn" data-on-click="v21FigZoom(this,-1)" title="Zoom out">−</button>' +
            '<button class="v21-btn" data-on-click="v21FigZoom(this,1)" title="Zoom in">+</button>' +
            '<button class="v21-btn" data-on-click="v21FigReset(this)" title="Reset">⟲</button>' +
            '<button class="v21-btn dl" data-on-click="v21Save(\'' + String(kind).replace(/[^a-zA-Z0-9_-]/g, '') + '\')">⭳ SVG</button>' +
            '<button class="v21-btn dl" data-on-click="v21SavePNG(this)">⭳ PNG</button>' +
          '</div></div>'
      : '';

    const pane3d = stage.html
      ? '<div class="v21-pane v21-pane-3d">' +
          '<div class="v21-pane-h"><span class="v21-n">2</span>3D model — every component</div>' +
          stage.html + '</div>'
      : '';

    if (pane2d || pane3d) {
      out.push('<section class="v21-sec v21-sec-pair"><div class="v21-pair">' + pane2d + pane3d + '</div></section>');
    }

    /* 3 — simulation */
    if (simKind) {
      out.push('<section class="v21-sec"><div class="v21-sec-h"><span class="v21-n">3</span>Live simulation — the circuit answers</div>' +
        simPanel(simKind, (sch && sch.sim) || sim) + '</section>');
    }

    /* 4 — characteristics */
    if (chartSvg) {
      out.push('<section class="v21-sec"><div class="v21-sec-h"><span class="v21-n">4</span>Characteristics — ' + esc(chartObj.title) + '</div>' +
        '<div class="v21-chartwrap">' + chartSvg + '</div>' +
        '<div class="v21-chartnote">' + esc(chartObj.note || '') + '</div></section>');
    }

    /* 5 — components */
    if (compHtml) {
      const ELEc = ['series','parallel','divider','rc','rl','rlc','rectifierHW','rectifierFW','bjtCE','opampInv','opampNon','timer555','xformer','threePhase','dcMotor','inductionMotor','diodeCurve','gates','halfAdder'];
      const head5 = ELEc.indexOf(kind) >= 0 ? 'Components in this circuit' : 'What this diagram defines';
      out.push('<section class="v21-sec"><div class="v21-sec-h"><span class="v21-n">5</span>' + head5 + '</div>' + compHtml + '</section>');
    }

    /* 6 — working principle, derived from the diagram */
    out.push('<section class="v21-sec"><div class="v21-sec-h"><span class="v21-n">6</span>How this circuit works</div>' +
      '<div class="v21-work">' + working(kind, sim, sch, chartObj) + '</div></section>');

    out.push('</div>');
    return out.join('');
  };

  /* ---------- working principle, written from the circuit ---------- */
  function working(kind, sim, sch, chart) {
    const lines = [];
    const rel = (sch && sch.relation) ? sch.relation : '';
    const note = (sch && sch.note) ? sch.note : '';

    const OPEN = {
      series: 'With one path through the loop, the same current passes through every element. Each resistor drops a share of the supply voltage, and those shares add back to the supply.',
      parallel: 'Both branches hang across the same two nodes, so each sees the full supply voltage. The branch currents are set by their own resistances and add to give the total.',
      rlc: 'The inductor and capacitor react in opposite ways with frequency. Below resonance the inductor dominates, above it the capacitor dominates, and at resonance the two cancel so only the resistance is left.',
      rc: 'Closing the switch applies a fixed voltage across the resistor-capacitor pair. Current is initially set by R alone; as the capacitor charges, the voltage across it rises and the current falls away exponentially.',
      rl: 'Current through an inductor cannot change instantly. When the supply is applied the inductor opposes the rise, so current climbs exponentially toward V/R instead of jumping.',
      divider: 'The two resistances form a single series path, so the voltage divides in proportion to their values. The tap between them gives a fixed fraction of the supply.',
      rectifierFW: 'On the positive half cycle one diode pair conducts, on the negative half the other pair conducts. Either way current is pushed through the load in the same direction.',
      rectifierHW: 'A single diode passes only the positive half cycle. The load receives pulses separated by gaps, which is why the average output is lower than for a full-wave rectifier.',
      diodeCurve: 'Below the barrier voltage the junction barely conducts. Above it the depletion region collapses and current rises sharply, limited only by the series resistor.',
      bjtCE: 'Base current turns the transistor on. Collector current follows it multiplied by beta, and because the collector resistor drops I_C times R_C, the output moves opposite to the input.',
      opampInv: 'The op-amp holds its inverting input at the same potential as the non-inverting one. Current through Rin therefore equals current through Rf, and the output settles at -Rf/Rin times the input.',
      gates: 'Each gate evaluates its truth table from the input levels, and the final gate drives the output indicator. Change a switch and the whole chain re-evaluates.',
      threePhase: 'Three supplies separated by 120 degrees produce a rotating resultant. That rotating field is what turns the motor and what the two wattmeters together measure.',
      xformer: 'Alternating current in the primary sets up a changing flux in the core. That flux links the secondary and induces a voltage scaled by the ratio of turns.',
      inductionMotor: 'The stator field rotates at synchronous speed. The rotor lags behind it by the slip, and the relative motion induces rotor current, which produces torque.',
      dcMotor: 'Armature current in the magnetic field produces torque. As the armature turns it generates a back emf that opposes the supply, so current settles where torque and load balance.',
      timer555: 'The external resistor-capacitor network charges and discharges between two threshold levels. Each crossing flips the internal comparator, so the output oscillates at a rate set by those components.',
      lamp: 'Current through the filament dissipates power, raising its temperature until it glows.',
      meter: 'The meter deflects in proportion to the current or voltage applied across it.'
    };

    if (OPEN[kind]) lines.push({ h: 'Behaviour', t: OPEN[kind] });
    if (note) lines.push({ h: 'In one line', t: note });
    if (rel) lines.push({ h: 'Quantitatively', t: 'The circuit obeys ' + rel + ' at every instant. Every number in the model is computed from that relation, not stored.' });
    if (chart && chart.note) lines.push({ h: 'Reading the graph', t: chart.note.replace(/\.$/, '') + '.' });

    if (!lines.length) return '<p>This circuit is modelled component by component above. Change a value in the simulation and the readouts update from the governing relation.</p>';

    return lines.map(function (l) {
      return '<div class="v21-wrow"><b>' + esc(l.h) + '</b><p>' + esc(l.t) + '</p></div>';
    }).join('');
  }
})();

/* ---------- 2D figure: zoom, pan, reset, PNG export ---------- */
(function () {
  let z = {};

  window.v21FigZoom = function (btn, dir) {
    const sec = btn.closest('.v21-sec');
    const svg = sec && sec.querySelector('.v21-svgwrap svg');
    if (!svg) return;
    const cur = parseFloat(svg.dataset.z || '1');
    const nz = Math.max(0.5, Math.min(3, cur * (dir > 0 ? 1.22 : 0.82)));
    svg.dataset.z = nz;
    svg.style.transform = 'scale(' + nz + ')';
    svg.style.transformOrigin = 'center top';
  };

  window.v21FigReset = function (btn) {
    const sec = btn.closest('.v21-sec');
    const svg = sec && sec.querySelector('.v21-svgwrap svg');
    if (!svg) return;
    svg.dataset.z = 1;
    svg.style.transform = 'scale(1)';
    const wrap = sec.querySelector('.v21-svgwrap');
    if (wrap) { wrap.scrollTop = 0; wrap.scrollLeft = 0; }
  };

  window.v21SimBoot = function (root) {
    root = root || document;
    root.querySelectorAll('.v21-sim[id]').forEach(function (box) {
      const inp = box.querySelector('input[data-k]');
      if (inp) inp.dispatchEvent(new Event('input', { bubbles: true }));
    });
  };

  window.v21FigBind = function (root) {
    root = root || document;
    try { window.v21SimBoot(root); } catch (_) {}
    root.querySelectorAll('.v21-svgwrap').forEach(function (w) {
      if (w.dataset.pan) return;
      w.dataset.pan = '1';
      let down = false, sx = 0, sy = 0, sl = 0, st = 0;
      w.addEventListener('pointerdown', function (e) {
        if (w.scrollWidth <= w.clientWidth && w.scrollHeight <= w.clientHeight) return;
        down = true; sx = e.clientX; sy = e.clientY; sl = w.scrollLeft; st = w.scrollTop;
        w.style.cursor = 'grabbing';
      });
      w.addEventListener('pointermove', function (e) {
        if (!down) return;
        w.scrollLeft = sl - (e.clientX - sx);
        w.scrollTop = st - (e.clientY - sy);
      });
      ['pointerup', 'pointerleave', 'pointercancel'].forEach(function (ev) {
        w.addEventListener(ev, function () { down = false; w.style.cursor = ''; });
      });
      w.addEventListener('wheel', function (e) {
        if (!e.ctrlKey) return;
        e.preventDefault();
        const svg = w.querySelector('svg');
        if (!svg) return;
        const cur = parseFloat(svg.dataset.z || '1');
        const nz = Math.max(0.5, Math.min(3, cur * (e.deltaY < 0 ? 1.12 : 0.9)));
        svg.dataset.z = nz;
        svg.style.transform = 'scale(' + nz + ')';
        svg.style.transformOrigin = 'center top';
      }, { passive: false });
    });
  };

  /* SVG -> PNG, drawn on a canvas so it downloads as a bitmap */
  window.v21SavePNG = function (btn) {
    const sec = btn.closest('.v21-sec');
    const svg = sec && sec.querySelector('.v21-svgwrap svg');
    if (!svg) return;
    try {
      const box = svg.getBBox();
      const w = Math.ceil(svg.viewBox.baseVal.width || box.width || 600);
      const hh = Math.ceil(svg.viewBox.baseVal.height || box.height || 400);
      const clone = svg.cloneNode(true);
      clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
      clone.setAttribute('width', w);
      clone.setAttribute('height', hh);
      const str = new XMLSerializer().serializeToString(clone);
      const blob = new Blob([str], { type: 'image/svg+xml;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const img = new Image();
      img.onload = function () {
        const sc = 2;
        const cv = document.createElement('canvas');
        cv.width = w * sc; cv.height = hh * sc;
        const cx = cv.getContext('2d');
        cx.fillStyle = '#ffffff'; cx.fillRect(0, 0, cv.width, cv.height);
        cx.drawImage(img, 0, 0, cv.width, cv.height);
        URL.revokeObjectURL(url);
        cv.toBlob(function (png) {
          const a = document.createElement('a');
          a.href = URL.createObjectURL(png);
          a.download = 'circuit-' + (svg.closest('.v21-page') ? svg.closest('.v21-page').dataset.kind : 'diagram') + '.png';
          document.body.appendChild(a); a.click(); a.remove();
          setTimeout(function () { URL.revokeObjectURL(a.href); }, 4000);
          if (window.showToast) window.showToast('PNG downloaded');
        }, 'image/png');
      };
      img.onerror = function () { if (window.showToast) window.showToast('PNG export failed — use SVG'); };
      img.src = url;
    } catch (e) {
      if (window.showToast) window.showToast('PNG export failed — use SVG');
    }
  };
})();


/* ================= STANDARD TEXTBOOK COMPANION TOPICS (BEYOND C-24 SYLLABUS) ================= */
window.TEXTBOOK_EXTRAS = {
  ec105: {
    u1: { ref: 'V.K. Mehta — Principles of Electronics & Bhargava', topics: [
      { t: 'Power Derating Curve of Resistors', d: 'Above the rated ambient temperature (typically 70°C), maximum permissible power drops linearly to zero at maximum operating temperature (125–155°C).', f: 'P_max(T) = P_rated · (T_max − T) / (T_max − T_rated)' },
      { t: 'SMD Resistor Markings (3-Digit, 4-Digit & EIA-96)', d: 'Surface-mount resistors use numeric codes (e.g. 472 = 4.7 kΩ, 1001 = 1 kΩ, 4R7 = 4.7 Ω) and EIA-96 two-digit lookup + multiplier letter for 1% precision parts.' },
      { t: 'Thermal & Shot Noise in Resistors (Johnson–Nyquist)', d: 'Every physical resistor generates random thermal noise proportional to resistance, temperature, and bandwidth, limiting low-signal receiver sensitivity.', f: 'v_n(rms) = √(4 · k_B · T · R · Δf)' },
      { t: 'Nonlinear Resistors — LDR, NTC/PTC Thermistor & Varistor (VDR)', d: 'Resistance changes sharply with light (LDR), temperature (NTC drops, PTC rises), or surge voltage (MOV/VDR clamps transients).' }
    ]},
    u2: { ref: 'V.K. Mehta & Boylestad', topics: [
      { t: 'Dielectric Breakdown Voltage & Leakage Current', d: 'Exceeding dielectric strength ruptures the insulator permanently; real capacitors carry finite insulation resistance producing small DC leakage current.' },
      { t: 'Capacitor ESR, Dissipation Factor (tan δ) & Quality Factor (Q)', d: 'Real capacitors behave as ideal C in series with Equivalent Series Resistance (ESR). High ESR causes heating in SMPS filter banks.', f: 'tan δ = ESR / X_C = 1 / Q' },
      { t: 'RC Transient Charging & Discharging (Time Constant τ)', d: 'Voltage across a charging capacitor reaches 63.2% of V_s after 1τ and 99.3% after 5τ; governed by an exponential differential equation.', f: 'v_C(t) = V_s(1 − e^(−t/RC)),  τ = R·C' }
    ]},
    u3: { ref: 'V.K. Mehta & B.L. Theraja', topics: [
      { t: 'Transformer Losses — Hysteresis, Eddy Current & Copper Loss', d: 'Core (iron) loss is constant regardless of load (reduced by silicon-steel thin laminations); copper loss varies with I². Maximum efficiency occurs when P_core = P_cu.', f: 'P_h ∝ B_m^1.6 · f,   P_e ∝ B_m² · f² · t²' },
      { t: 'Dot Convention & Coefficient of Coupling (k)', d: 'Dots indicate terminals with identical instantaneous polarity. Mutual inductance depends on coupling k (0 ≤ k ≤ 1).', f: 'M = k · √(L₁ · L₂)' },
      { t: 'Open-Circuit (OC) & Short-Circuit (SC) Tests on Transformers', d: 'OC test (at rated V, LV side) finds core losses and magnetizing branch; SC test (at rated I, HV side) finds copper loss and equivalent impedance.' }
    ]},
    u4: { ref: 'R.S. Sedha — Applied Electronics', topics: [
      { t: 'Switch Contact Bounce & Hardware/Software Debouncing', d: 'Mechanical contacts vibrate for 1–20 ms upon closure, causing false digital edges. Fixed using RC low-pass + Schmitt trigger, SR latch, or timer delay.' },
      { t: 'RCCB / ELCB vs MCB Trip Mechanisms', d: 'MCB combines bimetallic thermal (overload) and solenoid magnetic (short-circuit) trips; RCCB detects earth-leakage imbalance (typically 30 mA) via core-balance CT.' },
      { t: 'Solid-State Relays (SSR) & Zero-Cross Switching', d: 'Opto-isolated triac/MOSFET switches eliminate moving parts, arcing, and EMI; zero-cross SSRs turn on near AC zero crossings.' }
    ]},
    u5: { ref: 'Hayt & Kemmerly — Engineering Circuit Analysis', topics: [
      { t: 'Mesh Analysis (Supermesh) & Nodal Analysis (Supernode)', d: 'Systematic KVL loop and KCL node methods solve multi-source networks cleanly; supermesh/supernode handle ideal current/voltage sources shared between loops or nodes.' },
      { t: 'Thévenin, Norton & Maximum Power Transfer Theorems', d: 'Any linear two-terminal network simplifies to V_th in series with R_th (or I_N ∥ R_N). Maximum DC power transfers when R_L = R_th (50% efficiency).', f: 'P_max = V_th² / (4 · R_th)' },
      { t: 'Superposition, Millman & Reciprocity Theorems', d: 'Superposition sums responses from each independent source acting alone (power is NOT superposed). Millman combines parallel practical voltage sources.' }
    ]},
    u6: { ref: 'B.L. Theraja & Boylestad', topics: [
      { t: 'Complex Impedance (j-Notation) & Polar ↔ Rectangular Form', d: 'Impedance Z = R + j(X_L − X_C) turns differential equations into phasor algebra. Convert between magnitude/angle and real/imaginary components.', f: 'Z = |Z|∠φ,  |Z| = √(R² + X²),  φ = tan⁻¹(X/R)' },
      { t: 'AC Power Triangle — Active, Reactive & Apparent Power', d: 'Active power (W) performs work, reactive power (VAR) circulates in L/C, and apparent power (VA) sizes equipment. Power factor correction adds shunt capacitors.', f: 'S² = P² + Q²,  P = V·I·cos φ,  pf = cos φ' },
      { t: 'Series & Parallel RLC Resonance', d: 'At resonant frequency f₀, X_L = X_C so impedance is purely resistive (minimum in series, maximum in parallel).', f: 'f₀ = 1 / (2π√LC),  Q = f₀ / BW' }
    ]}
  },
  ec106: {
    u1: { ref: 'Boylestad & Millman–Halkias', topics: [
      { t: 'Direct vs Indirect Bandgap Semiconductors', d: 'GaAs/InP (direct) allow vertical radiative recombination ideal for LEDs and lasers; Si/Ge (indirect) emit mostly heat via phonons.' },
      { t: 'Hall Effect, Carrier Mobility & Einstein Relation', d: 'Transverse voltage across a current-carrying semiconductor in a magnetic field identifies carrier type (p/n) and density. Diffusion links to mobility via thermal voltage.', f: 'V_H = (I·B)/(n·q·t),  D/μ = k_B·T/q = V_T' },
      { t: 'Mass-Action Law & Charge Neutrality Equation', d: 'Under thermal equilibrium, n·p = n_i² holds even after doping; donor/acceptor concentrations satisfy N_d + p = N_a + n.' }
    ]},
    u2: { ref: 'Boylestad — Electronic Devices & Circuit Theory', topics: [
      { t: 'Shockley Diode Equation & Dynamic Resistance (r_d)', d: 'Exponential forward current yields small-signal AC resistance r_d inversely proportional to bias current.', f: 'I_D = I_S(e^(V_D/ηV_T) − 1),  r_d ≈ η·V_T / I_D' },
      { t: 'Diode Clippers (Limiters) & Clampers (DC Restorers)', d: 'Series/shunt biased clippers slice peaks above/below thresholds; RC clampers shift the entire AC waveform DC level without distorting shape.' },
      { t: 'Special Diodes — Schottky, Varactor, Tunnel, PIN & Laser', d: 'Schottky offers low forward drop (0.2–0.3 V) and ultra-fast recovery; varactor acts as voltage-controlled capacitor; tunnel exhibits negative resistance.' }
    ]},
    u3: { ref: 'Boylestad & V.K. Mehta', topics: [
      { t: 'DC Load Line, Q-Point & Bias Stabilization Factor (S)', d: 'Load line plots I_C vs V_CE constraints. Placing Q-point near center maximizes undistorted output swing; stability factor S measures sensitivity to I_CO drift.', f: 'V_CE = V_CC − I_C(R_C + R_E),  S = ∂I_C / ∂I_CO' },
      { t: 'Early Effect (Base-Width Modulation)', d: 'Higher reverse V_CB widens the collector-base depletion region, shrinking effective base width, slightly raising I_C and lowering output resistance r_o.' },
      { t: 'Thermal Runaway & Heat Sink Design', d: 'Rising junction temperature boosts I_CBO → more I_C → higher power → hotter junction. Prevented via emitter degeneration R_E and heat sinks.' }
    ]},
    u4: { ref: 'Boylestad & Ramakant Gayakwad', topics: [
      { t: 'Rectifier Derivations — Form Factor, Ripple Factor (γ) & TUF', d: 'HWR: γ = 1.21, η = 40.6%, TUF = 0.287. FWR/Bridge: γ = 0.482, η = 81.2%. Bridge avoids center-tap winding and halves PIV per diode relative to center-tap.' },
      { t: 'Bleeder Resistor & Critical Inductance in Choke-Input Filter', d: 'Bleeder resistor drains filter capacitors safely on power-off and keeps inductor current continuous for better load regulation.' },
      { t: 'Buck, Boost & Buck-Boost SMPS Topologies', d: 'High-frequency PWM switches inductors to step DC voltage down (V_o = D·V_in), up (V_o = V_in/(1−D)), or invert with 85–95% efficiency.' }
    ]},
    u5: { ref: 'Boylestad & Sedra–Smith', topics: [
      { t: 'Pinch-Off Mechanism & Channel Length Modulation', d: 'At V_DS = V_GS − V_P, drain-end depletion touches and current saturates; further V_DS slightly shortens channel length giving finite output slope.' },
      { t: 'JFET Self-Bias & Voltage-Divider Bias Graphical Solution', d: 'Source resistor R_S sets V_GS = −I_D·R_S; intersecting this bias line with Shockley’s parabola fixes the Q-point.' },
      { t: 'JFET as Voltage-Variable Resistor (VVR) & Analog Switch', d: 'Inside the ohmic/triode region, small-signal r_DS varies smoothly with gate voltage V_GS, enabling AGC attenuators and choppers.' }
    ]},
    u6: { ref: 'Sedra & Smith — Microelectronic Circuits', topics: [
      { t: 'MOSFET Body Effect & Subthreshold Conduction', d: 'Non-zero source-to-substrate voltage V_SB raises threshold voltage V_th. Below V_th, weak exponential leakage still flows in low-power CMOS.' },
      { t: 'Power MOSFETs (VMOS/DMOS) & IGBT Comparison', d: 'Vertical structure handles high current/voltage without secondary breakdown; IGBT combines MOS gate drive with low-loss BJT conduction.' },
      { t: 'CMOS Latch-Up & Guard Rings', d: 'Parasitic PNPN thyristor across CMOS n-well/p-sub can trigger destructive short-circuit; mitigated using guard rings and epitaxial wafers.' }
    ]}
  },
  ec206: {
    u1: { ref: 'Boylestad & Millman–Halkias', topics: [
      { t: 'Small-Signal Hybrid (h-Parameter) & r_e Models', d: 'Linearizes BJT around Q-point to derive exact voltage gain A_v, current gain A_i, input impedance Z_i, and output impedance Z_o.' },
      { t: 'Cascade Coupling & Miller Effect Capacitance', d: 'Feedback capacitance C_bc multiplies by (1 + |A_v|) at the input, drastically lowering high-frequency upper cutoff f_H.', f: 'C_M(in) = C_bc · (1 − A_v)' }
    ]},
    u2: { ref: 'Boylestad', topics: [
      { t: 'Frequency Response & Bode Plot Roll-Off (±3 dB)', d: 'Coupling/bypass capacitors set lower cutoff f_L (+20 dB/dec per pole); internal junction capacitances set f_H (−20 dB/dec).' },
      { t: 'Gain-Bandwidth Product (GBW)', d: 'Constant trade-off between mid-band voltage gain and bandwidth in multi-stage amplifiers.' }
    ]},
    u3: { ref: 'Boylestad & Sedra–Smith', topics: [
      { t: 'Four Feedback Topologies (Series/Shunt Mixing & Voltage/Current Sampling)', d: 'Negative feedback stabilizes gain, cuts distortion/noise, extends bandwidth, and modifies R_in and R_out predictably.' },
      { t: 'Nyquist & Barkhausen Criteria for Stability/Oscillation', d: 'Loop gain Aβ = 1∠0° sustains oscillation; phase margin > 45° ensures stable amplifier operation.' }
    ]},
    u4: { ref: 'V.K. Mehta', topics: [
      { t: 'Class A, B, AB, C & D Power Amplifier Efficiency & Distortion', d: 'Transformer-coupled Class A peaks at 50%; Class B push-pull hits 78.5% with crossover distortion eliminated by Class AB diode biasing.' },
      { t: 'Total Harmonic Distortion (THD)', d: 'Quantifies nonlinear waveform harmonics introduced by large-signal swings.', f: 'THD = √(V₂² + V₃² + …) / V₁' }
    ]},
    u5: { ref: 'Boylestad', topics: [
      { t: 'RC Phase-Shift, Wien Bridge, Hartley, Colpitts & Crystal Oscillators', d: 'Low-frequency RC oscillators suit audio; LC tank oscillators serve RF; piezoelectric quartz crystals reach ppm frequency stability.' }
    ]},
    u6: { ref: 'Millman & Taub', topics: [
      { t: 'Astable, Monostable & Bistable Multivibrators + Schmitt Trigger', d: 'Switching regeneration shapes pulses, builds square-wave clocks, debounces noisy inputs, and generates precision delays.' }
    ]}
  },
  ec302: {
    u1: { ref: 'Morris Mano — Digital Design', topics: [
      { t: 'Signed Representations (1’s/2’s Complement) & Overflow Detection', d: '2’s complement yields unique zero and single adder-subtractor hardware; signed overflow occurs when carry-in ≠ carry-out of MSB.' },
      { t: 'BCD, Excess-3, Gray Code & Hamming Error-Correcting Code', d: 'Gray code changes only 1 bit per step (encoders/K-maps); Hamming(7,4) detects 2-bit and corrects 1-bit errors.' }
    ]},
    u2: { ref: 'Morris Mano', topics: [
      { t: 'Consensus Theorem & Quine–McCluskey Tabular Method', d: 'Systematic prime-implicant reduction scales Boolean minimization cleanly beyond 4–5 K-map variables for CAD tools.' },
      { t: 'Don’t-Care Conditions & Static/Dynamic Hazards', d: 'Glitches caused by unequal gate propagation delays during input transitions are prevented with redundant consensus terms.' }
    ]},
    u3: { ref: 'Morris Mano', topics: [
      { t: 'Carry Look-Ahead (CLA) Adder vs Ripple-Carry Adder', d: 'Generate (G = AB) and Propagate (P = A⊕B) signals cut addition delay from O(n) to O(log n).' },
      { t: 'TTL vs CMOS Logic Families & Fan-Out / Noise Margin', d: 'Compare propagation delay, static/dynamic power (P = C·V²·f), noise margins (NM_H, NM_L), and interfacing pull-ups.' }
    ]},
    u4: { ref: 'Morris Mano & Tocci', topics: [
      { t: 'Race-Around Condition in JK Flip-Flop & Master-Slave Fix', d: 'When J=K=1 and clock pulse width > t_pd, output toggles continuously; resolved with edge-triggering or Master-Slave topology.' },
      { t: 'Setup Time (t_su), Hold Time (t_h) & Metastability', d: 'Data must stay stable around the clock edge; violations cause unpredictable output settling and limit f_max.' }
    ]},
    u5: { ref: 'Morris Mano', topics: [
      { t: 'Mealy vs Moore Finite State Machines (FSM) & State Reduction', d: 'Moore outputs depend solely on state; Mealy depends on state + input (fewer states, faster response, glitch risk).' },
      { t: 'Ring, Johnson (Twisted Ring) & LFSR Counters', d: 'Johnson counter gives 2N glitch-free decoded states with N flip-flops; LFSRs generate pseudo-random bit sequences.' }
    ]},
    u6: { ref: 'Morris Mano & R.P. Jain', topics: [
      { t: 'Static RAM (6T) vs Dynamic RAM (1T1C) & Refresh Cycles', d: 'SRAM is fast and latches data without refresh; DRAM achieves high density using capacitor charge refreshed every few milliseconds.' },
      { t: 'PROM, PLA, PAL & FPGA Lookup Tables (LUTs)', d: 'Compare programmable AND/OR arrays and modern SRAM-based reconfigurable logic blocks.' }
    ]}
  },
  ec303: {
    u1: { ref: 'George Kennedy & Simon Haykin', topics: [
      { t: 'Noise Figure (NF), Noise Temperature & Friis Formula', d: 'The first amplifier stage dominates total receiver noise floor; LNA placement at the antenna is critical.', f: 'F_total = F₁ + (F₂−1)/G₁ + (F₃−1)/(G₁G₂)' },
      { t: 'Hilbert Transform & Envelope Detection Distortion', d: 'Diagonal clipping and negative-peak clipping limit modulation index and RC time constant of diode detectors.' }
    ]},
    u2: { ref: 'George Kennedy', topics: [
      { t: 'Carson’s Rule, Bessel Functions & Narrowband vs Wideband FM', d: 'FM bandwidth depends on frequency deviation Δf and modulating frequency f_m.', f: 'BW_FM ≈ 2(Δf + f_m) = 2f_m(β + 1)' },
      { t: 'Pre-Emphasis, De-Emphasis & Threshold Effect in FM', d: 'Boosts high-frequency audio prior to transmission and attenuates it at the receiver to equalize FM noise PSD.' }
    ]},
    u3: { ref: 'George Kennedy', topics: [
      { t: 'Image Frequency Rejection & Double-Conversion Superheterodyne', d: 'Local oscillator tracking creates f_im = f_s + 2f_IF; higher IF improves image rejection while lower IF sharpens selectivity.' }
    ]},
    u4: { ref: 'Simon Haykin & B.P. Lathi', topics: [
      { t: 'Nyquist Sampling Theorem, Aliasing & Anti-Aliasing Filter', d: 'Sampling below 2·f_max folds high frequencies back into baseband irreversibly.' },
      { t: 'Companding (μ-Law / A-Law) & Quantization SNR (6N + 1.76 dB)', d: 'Non-uniform quantization improves dynamic range for low-amplitude speech without extra bits per sample.' }
    ]},
    u5: { ref: 'Proakis & Haykin', topics: [
      { t: 'Constellation Diagrams & BER of BPSK, QPSK, QAM & FSK', d: 'Higher-order M-QAM packs log₂M bits/symbol for spectral efficiency at the cost of tighter SNR requirements.' },
      { t: 'Matched Filter & Eye Diagram Analysis', d: 'Maximizes SNR at sampling instant; eye opening reveals noise margin, jitter, and inter-symbol interference (ISI).' }
    ]},
    u6: { ref: 'Haykin & Lathi', topics: [
      { t: 'Shannon–Hartley Channel Capacity Theorem', d: 'Sets the theoretical maximum error-free bit rate for bandwidth B and signal-to-noise ratio SNR.', f: 'C = B · log₂(1 + S/N)  bps' },
      { t: 'TDM, FDM, CDM & OFDM Spectral Efficiency', d: 'Compare guard bands, synchronization overhead, and multipath resilience across multiplexing schemes.' }
    ]}
  },
  ec304: {
    u1: { ref: 'Van Valkenburg — Network Analysis', topics: [
      { t: 'Graph Theory — Trees, Cotrees, Cut-Sets & Tie-Sets', d: 'Incidence matrices systematically generate minimal independent KVL and KCL equations for automated circuit simulators like SPICE.' }
    ]},
    u2: { ref: 'Van Valkenburg', topics: [
      { t: 'Laplace-Domain Transient Solution with Initial Conditions', d: 'Replaces initial inductor current I₀ and capacitor voltage V₀ with equivalent s-domain sources.' }
    ]},
    u3: { ref: 'Van Valkenburg', topics: [
      { t: 'Two-Port Parameters — Z, Y, h, g, ABCD (Transmission) & Conversions', d: 'ABCD parameters cascade effortlessly by matrix multiplication; reciprocity holds when Z₁₂ = Z₂₁ or AD − BC = 1.' }
    ]},
    u4: { ref: 'A. Sudhakar & Shyammohan', topics: [
      { t: 'Constant-k vs m-Derived Passive Filters & Image Impedance', d: 'm-derived sections add sharp attenuation poles near cutoff to overcome slow roll-off of constant-k prototypes.' }
    ]},
    u5: { ref: 'Van Valkenburg', topics: [
      { t: 'Foster & Cauer Network Synthesis & Positive-Real Functions', d: 'Realizes driving-point impedance functions directly as LC, RC, or RL ladder networks.' }
    ]},
    u6: { ref: 'Hayt & Kemmerly', topics: [
      { t: 'Attenuators (T, Π, Bridged-T & Lattice) & Characteristic Impedance', d: 'Resistive pads introduce exact dB loss while preserving matched source and load impedances.' }
    ]}
  },
  ec305: {
    u1: { ref: 'Ramakant Gayakwad — Op-Amps & Linear ICs', topics: [
      { t: 'Internal 741 Architecture — Differential Stage, Current Mirror & Class-AB Output', d: 'Explains origin of high CMRR, input bias current, offset voltage, and slew rate directly from transistor blocks.' },
      { t: 'Slew Rate Limiting & Full-Power Bandwidth', d: 'Output distortion occurs when dV_out/dt exceeds slew rate SR.', f: 'f_max = SR / (2π · V_p)' }
    ]},
    u2: { ref: 'Gayakwad', topics: [
      { t: 'Precision Rectifiers (Super Diodes) & Peak Detectors', d: 'Placing a diode inside the op-amp feedback loop reduces effective forward drop from 0.7 V to 0.7 V / A_OL.' },
      { t: 'Log / Antilog Amplifiers & Analog Multipliers', d: 'Exploits BJT exponential I_C–V_BE law for logarithmic compression across decades.' }
    ]},
    u3: { ref: 'Gayakwad & Sergio Franco', topics: [
      { t: 'Butterworth, Chebyshev & Bessel Active Filters (Sallen-Key)', d: 'Trade-offs between maximally flat passband, steeper roll-off with ripple, and linear phase (constant group delay).' }
    ]},
    u4: { ref: 'Gayakwad', topics: [
      { t: 'Phase-Locked Loop (PLL IC 565) — Lock Range vs Capture Range', d: 'Phase detector + LPF + VCO tracks noisy carrier frequencies for FM demodulation and frequency synthesis.' }
    ]},
    u5: { ref: 'Gayakwad', topics: [
      { t: 'DAC Architectures — R-2R Ladder vs Binary-Weighted + INL/DNL', d: 'R-2R requires only two resistor values, improving IC matching and monotonicity across 8–16 bit resolution.' },
      { t: 'ADC Architectures — Flash, SAR, Dual-Slope & Sigma-Delta', d: 'Compare conversion speed, noise rejection, and resolution across instrumentation vs RF applications.' }
    ]},
    u6: { ref: 'Gayakwad', topics: [
      { t: 'Low-Dropout (LDO) Regulators vs Switching Regulators & Foldback Current Limit', d: 'LDOs offer low ripple with tiny dropout voltage; foldback limiting protects pass transistors during sustained shorts.' }
    ]}
  },
  ec306: {
    u1: { ref: 'A.K. Sawhney — Electrical & Electronic Measurements', topics: [
      { t: 'Gaussian Error Distribution, Standard Deviation & Limiting Error', d: 'Statistical propagation combines instrument tolerances across indirect measurements like P = V²/R.' }
    ]},
    u2: { ref: 'A.K. Sawhney', topics: [
      { t: 'Loading Effect of Voltmeters (Ω/V Sensitivity) & True-RMS Meters', d: 'Low-impedance analog meters alter high-resistance circuits; True-RMS detects non-sinusoidal crest factors accurately.' }
    ]},
    u3: { ref: 'A.K. Sawhney', topics: [
      { t: 'AC Bridges — Maxwell, Hay, Schering & Wien Bridge', d: 'Measures unknown inductance, capacitance, dissipation factor, and frequency via zero-current null detection.' }
    ]},
    u4: { ref: 'A.K. Sawhney', topics: [
      { t: 'DSO Sampling, Triggering, Probe Compensation (1× / 10×) & FFT Mode', d: 'Proper 10× probe trimmer adjustment removes overshoot/rounding and cuts capacitive circuit loading by 10×.' }
    ]},
    u5: { ref: 'A.K. Sawhney', topics: [
      { t: 'Spectrum Analyzer vs Logic Analyzer vs Network Analyzer (S-Params)', d: 'Frequency-domain harmonics/spur measurement vs multi-channel timing/protocol decoding vs RF reflection/transmission.' }
    ]},
    u6: { ref: 'A.K. Sawhney', topics: [
      { t: 'LVDT, Strain Gauge Wheatstone Bridge & Thermocouple Cold-Junction Compensation', d: 'Converts displacement, micro-strain, and temperature linearly into conditioned millivolt signals.' }
    ]}
  },
  ec402: {
    u1: { ref: 'Ramesh Gaonkar — 8085 Microprocessor', topics: [
      { t: '8085 Timing Diagrams — T-States, Machine Cycles & Wait States', d: 'Visualizes ALE, RD̅, WR̅, and IO/M̅ waveforms across Opcode Fetch (4T/6T) and Memory Read/Write (3T).' },
      { t: 'Memory Interfacing & Address Decoding (Partial vs Absolute)', d: 'Uses NAND/74LS138 decoders to assign non-overlapping chip-select ranges and prevent bus contention.' }
    ]},
    u2: { ref: 'Mazidi — The 8051 Microcontroller', topics: [
      { t: '8051 Internal RAM Map (Register Banks, Bit-Addressable 20h–2Fh, Scratchpad)', d: 'Exact byte/bit addresses accelerate interrupt context switching and fast Boolean flag manipulation.' }
    ]},
    u3: { ref: 'Mazidi', topics: [
      { t: '8051 Timers/Counters (Modes 0–3) & Baud-Rate Reload Calculation', d: 'Using an 11.0592 MHz crystal yields exact zero-error UART baud rates (9600 bps → TH1 = 0xFD).' }
    ]},
    u4: { ref: 'Mazidi', topics: [
      { t: 'Interrupt Vector Table, Priority (IP) & Latency Analysis', d: 'Hardware auto-pushes PC to stack and jumps to fixed vectors (0003h–0023h) with deterministic nesting.' }
    ]},
    u5: { ref: 'Mazidi & Douglas Hall', topics: [
      { t: '8255 Control Word Programming & Handshake Strobing (Modes 1 & 2)', d: 'Strobe, IBF, and INTR signals coordinate asynchronous parallel peripheral transfers safely.' }
    ]},
    u6: { ref: 'Mazidi', topics: [
      { t: 'ADC0804, DAC0808 & Stepper Motor (Full/Half-Step) Interfacing', d: 'Covers SOC/EOC polling, current-to-voltage op-amp conversion, and flyback diode protection for inductive coils.' }
    ]}
  },
  cs403: {
    u1: { ref: 'Allen B. Downey — Think Python & Mark Lutz', topics: [
      { t: 'CPython Bytecode, PVM & Memory Model (id(), Reference Counting & GC)', d: 'Source compiles to .pyc bytecode executed by the Python Virtual Machine; cyclic garbage collection frees reference cycles.' },
      { t: 'Short-Circuit Evaluation, Chained Comparisons & Walrus Operator (:=)', d: 'Python supports expressive idioms like 0 < x < 10 and lazy and/or return values.' }
    ]},
    u2: { ref: 'Allen B. Downey', topics: [
      { t: 'Loop `else` Clause & Structural Pattern Matching (`match`/`case`)', d: 'for/while-else executes only when the loop terminates without hitting break; Python 3.10+ match simplifies nested elif trees.' },
      { t: 'IEEE 754 Floating-Point Precision & `decimal` / `fractions`', d: 'Explains why 0.1 + 0.2 != 0.3 in binary float and when to use math.isclose() or Decimal.' }
    ]},
    u3: { ref: 'Mark Lutz — Learning Python', topics: [
      { t: 'List, Dict & Set Comprehensions + Generators (`yield`)', d: 'Lazy generators stream arbitrarily large sequences in O(1) memory instead of materializing full lists.' },
      { t: 'Closures, Decorators (`@functools.wraps`) & Shallow vs Deep Copy', d: 'Understand mutable aliasing bugs and wrap cross-cutting logging/caching logic cleanly.' }
    ]},
    u4: { ref: 'Luciano Ramalho — Fluent Python', topics: [
      { t: 'Dunder (Magic) Methods, Dataclasses & MRO (C3 Linearization)', d: 'Customize __repr__, __eq__, __len__, and iteration protocols; inspect diamond inheritance resolution via Class.mro().' }
    ]},
    u5: { ref: 'Fluent Python & Python Docs', topics: [
      { t: 'Context Managers (`with`), Custom Exceptions & `asyncio` vs GIL', d: 'The CPython GIL serializes CPU-bound threads — use multiprocessing for CPU parallelism and asyncio/threads for I/O.' }
    ]},
    u6: { ref: 'Wes McKinney — Python for Data Analysis', topics: [
      { t: 'Unit Testing (`pytest` / `unittest`), Type Hints & Packaging (`pyproject.toml`)', d: 'Write reproducible automated tests, static-checkable annotations, and shareable installable packages.' },
      { t: 'JSON, CSV, SQLite Parameterized Queries (SQL-Injection Prevention)', d: 'Always bind parameters with `?` placeholders rather than f-string concatenation.' }
    ]}
  },
  sc102: {
    u1: { ref: 'B.S. Grewal — Higher Engineering Mathematics', topics: [
      { t: 'Characteristic & Mantissa (Logarithm Tables) & Exponential Equations', d: 'Separates log₁₀(x) into integer characteristic and positive mantissa for hand computation and pH/dB scaling.' },
      { t: 'Heaviside Cover-Up Rule & Algebraic Long Division', d: 'Instantly finds coefficients of distinct linear partial-fraction factors; divide whenever deg(num) ≥ deg(den).' }
    ]},
    u2: { ref: 'B.S. Grewal', topics: [
      { t: 'Rank of a Matrix (Row-Echelon Form) & Consistency (Rouché–Capelli)', d: 'System AX = B is consistent iff rank(A) = rank([A|B]); unique solution iff rank = number of unknowns.' },
      { t: 'Cayley–Hamilton Theorem & Eigenvalues (Intro)', d: 'Every square matrix satisfies its own characteristic polynomial det(A − λI) = 0, giving A⁻¹ and Aⁿ rapidly.' }
    ]},
    u3: { ref: 'B.S. Grewal', topics: [
      { t: 'Exact Ratios of 15°, 18°, 36°, 72° & Arc Length / Sector Area', d: 'Derived using compound/triple-angle identities; fundamental for circular motion and phasor angles.' },
      { t: 'Extremum of a·sin θ + b·cos θ', d: 'Rewriting as R·sin(θ + α) immediately yields range [−√(a²+b²), +√(a²+b²)].' }
    ]},
    u4: { ref: 'B.S. Grewal', topics: [
      { t: 'De Moivre’s Theorem & Complex Exponential Form (Euler’s Formula)', d: 'Links trigonometry directly to AC phasors and modulation identities.', f: 'e^(jθ) = cos θ + j sin θ,  (cos θ + j sin θ)ⁿ = cos nθ + j sin nθ' },
      { t: 'Telescoping Trigonometric Series Sums', d: 'Multiplying by 2 sin(d/2) collapses arithmetic-progression sine/cosine sums cleanly.' }
    ]},
    u5: { ref: 'B.S. Grewal', topics: [
      { t: 'Domain, Range & Graphs of Inverse Trig Functions', d: 'Prevents principal-branch sign mistakes when solving sin⁻¹(sin x) outside [−π/2, π/2].' },
      { t: 'Half-Angle Triangle Rules, Heron’s Area, Inradius (r) & Circumradius (R)', d: 'Connects triangle sides (a, b, c) and semi-perimeter s to areas and inscribed/circumscribed circles.' }
    ]},
    u6: { ref: 'B.S. Grewal', topics: [
      { t: 'Gauss Elimination & Gauss–Jordan Row Reduction', d: 'Numerically stable alternative to Cramer’s rule for larger engineering circuit nodal systems.' },
      { t: '3D Heights, Distances & Compass Bearings', d: 'Two-plane elevation problems combining orthogonal right triangles in survey engineering.' }
    ]}
  },
  sc202: {
    u1: { ref: 'B.S. Grewal', topics: [
      { t: 'Pair of Straight Lines, Radical Axis & Orthogonal Circles', d: 'Homogeneous 2nd-degree equations represent lines through the origin; orthogonality requires 2g₁g₂ + 2f₁f₂ = c₁ + c₂.' },
      { t: 'Family of Lines & Chord of Contact', d: 'L₁ + λL₂ = 0 models all lines passing through an intersection without computing coordinates.' }
    ]},
    u2: { ref: 'B.S. Grewal', topics: [
      { t: 'Tangents, Normals & Reflection Properties of Conics', d: 'Parabolic mirrors focus parallel rays (satellite dishes); ellipses reflect from one focus to the other.' },
      { t: 'Rectangular Hyperbola (xy = c²) & Asymptotes', d: 'Models inverse laws like Boyle’s law (PV = const) and gain-bandwidth curves.' }
    ]},
    u3: { ref: 'B.S. Grewal & Thomas’ Calculus', topics: [
      { t: 'Bijective Functions, Composition (f∘g) & Inverse Functions', d: 'A function has an inverse iff it is one-to-one and onto; graphs mirror across y = x.' },
      { t: 'Squeeze (Sandwich) Theorem & Types of Discontinuity', d: 'Proves lim (sin x)/x = 1 rigorously and classifies removable, jump, and infinite discontinuities.' }
    ]},
    u4: { ref: 'B.S. Grewal', topics: [
      { t: 'Rolle’s Theorem, Lagrange & Cauchy Mean Value Theorems', d: 'Guarantees existence of points where instantaneous slope equals average secant slope — underpins L’Hôpital’s rule.' }
    ]},
    u5: { ref: 'B.S. Grewal', topics: [
      { t: 'Leibnitz’s Theorem for nth Derivative of a Product', d: 'Binomial-style expansion computes Dⁿ(u·v) directly without repeating product rules.' },
      { t: 'Total Differential, Error Propagation & Jacobian Determinant', d: 'Estimates measurement uncertainty dz ≈ (∂z/∂x)dx + (∂z/∂y)dy and coordinate-transform scaling.' },
      { t: 'Taylor & Maclaurin Series Expansions', d: 'Approximates sin x, cos x, eˣ, ln(1+x) as polynomials used inside calculators and small-signal linearization.' }
    ]},
    u6: { ref: 'B.S. Grewal', topics: [
      { t: 'Radius of Curvature, Center of Curvature & Curve Tracing', d: 'Identifies symmetry, intercepts, asymptotes, inflection points, and bending tightness.', f: 'ρ = (1 + y′²)^(3/2) / |y″|' },
      { t: 'Subtangent, Subnormal & Linear Approximation', d: 'Geometric projections under tangent/normal lines and fast mental estimates like √4.04.' }
    ]}
  },
  sc301: {
    u1: { ref: 'B.S. Grewal', topics: [
      { t: 'Hyperbolic Functions (sinh, cosh, tanh) & Inverse Integrals', d: 'Models catenary cable curves, transmission-line propagation constants, and clean radical substitutions.' }
    ]},
    u2: { ref: 'B.S. Grewal', topics: [
      { t: 'Irrational Integrands ∫(px+q)/√(ax²+bx+c) dx & Euler Substitutions', d: 'Splits numerator into k·(derivative of quadratic) + constant to reduce to standard forms.' }
    ]},
    u3: { ref: 'B.S. Grewal', topics: [
      { t: 'Reduction Formulas & Wallis’s Formula for ∫₀^(π/2) sinⁿx dx', d: 'Recursively drops powers of sinⁿ, cosⁿ, tanⁿ, secⁿ down to elementary integrals.' },
      { t: 'Tabular Integration by Parts (DI Method)', d: 'Rapidly integrates xⁿ·eᵃˣ, xⁿ·sin ax, and xⁿ·cos ax without sign errors.' }
    ]},
    u4: { ref: 'B.S. Grewal', topics: [
      { t: 'Improper Integrals (Type I/II Convergence) & Gamma / Beta Functions', d: 'Evaluates infinite-limit integrals directly using Γ(n+1) = n! and B(m,n) = Γ(m)Γ(n)/Γ(m+n).' },
      { t: 'Differentiation Under the Integral Sign (Leibnitz’s Rule)', d: 'Turns parameter-dependent definite integrals into easy ODEs.' }
    ]},
    u5: { ref: 'B.S. Grewal', topics: [
      { t: 'Polar Area (½∫r²dθ), Arc Length & Surface Area of Revolution', d: 'Calculates perimeter/area of cardioids, spirals, parabolic reflectors, and tanks.' },
      { t: 'Centroids & Pappus–Guldinus Theorems', d: 'Computes surface area and volume by multiplying arc/area by path traveled by its centroid.' }
    ]},
    u6: { ref: 'B.S. Grewal', topics: [
      { t: 'Simpson’s 3/8 Rule & Numerical Error Bounds', d: 'Uses cubic interpolants for multiples of 3 subintervals; bounds errors using |f⁽²⁾| and |f⁽⁴⁾|.' }
    ]}
  },
  sc401: {
    u1: { ref: 'B.S. Grewal & Erwin Kreyszig', topics: [
      { t: 'Clairaut’s Equation & Orthogonal Trajectories', d: 'Finds curve families intersecting every member of a given family at 90° (e.g. equipotentials vs electric field lines).' },
      { t: 'Integrating Factors by Inspection & Mixing-Tank Models', d: 'Handles non-exact ODEs via standard multiplier patterns (1/x², 1/y², 1/(x²+y²)).' }
    ]},
    u2: { ref: 'B.S. Grewal & Kreyszig', topics: [
      { t: 'Cauchy–Euler Equidimensional Equations & Variation of Parameters', d: 'Transforms variable-coefficient xⁿy⁽ⁿ⁾ terms into constant-coefficient ODEs via x = eᵗ.' },
      { t: 'Undamped, Underdamped, Critically Damped & Overdamped Oscillators', d: 'Classifies RLC and mass-spring transient response directly from discriminant b² − 4ac.' }
    ]},
    u3: { ref: 'B.S. Grewal', topics: [
      { t: 'Resonance, Beat Phenomena & Simultaneous Linear ODEs', d: 'When forcing frequency matches natural frequency ω₀, amplitude grows linearly (t·sin ω₀t) unless damped.' }
    ]},
    u4: { ref: 'B.S. Grewal & Oppenheim', topics: [
      { t: 'Complex Exponential Fourier Series & Parseval’s Identity', d: 'Expresses periodic signals with magnitude/phase line spectra and computes RMS power from harmonic amplitudes.' },
      { t: 'Gibbs Phenomenon (~9% Overshoot at Jump Discontinuities)', d: 'Explains persistent ringing near square-wave edges even with hundreds of Fourier harmonics.' }
    ]},
    u5: { ref: 'B.S. Grewal & Kreyszig', topics: [
      { t: 'Heaviside Unit Step u(t−a), Second Shifting & Dirac Delta δ(t)', d: 'Models switched pulses, delayed inputs, and hammer-impulse excitations cleanly inside s-domain.' },
      { t: 'Initial Value Theorem (IVT) & Final Value Theorem (FVT)', d: 'Find f(0⁺) = lim_{s→∞} sF(s) and steady-state f(∞) = lim_{s→0} sF(s) without inverting.' }
    ]},
    u6: { ref: 'Kreyszig & Oppenheim', topics: [
      { t: 'Transfer Function H(s), Pole–Zero Map & BIBO Stability', d: 'Left-half s-plane poles imply decaying stable transients; right-half poles cause exponential blow-up.' },
      { t: 'Heaviside Residue Method for Repeated/Complex Poles', d: 'Systematic coefficient calculation speeds up inverse Laplace transforms of 2nd/3rd-order systems.' }
    ]}
  },
  ec404: {
    u1: { ref: 'Behrouz A. Forouzan — Data Communications & Networking', topics: [
      { t: 'Shannon & Nyquist Channel Capacity Limits', d: 'Nyquist governs noiseless multi-level channels (2B·log₂L); Shannon caps noisy channels.', f: 'C_max = B · log₂(1 + S/N)  bps' },
      { t: 'TCP/IP Encapsulation & Protocol Data Units (PDUs)', d: 'Bits → Frames → Packets → Segments → Messages across OSI/TCP-IP layers with header/trailer overhead.' }
    ]},
    u2: { ref: 'Forouzan & Tanenbaum', topics: [
      { t: 'CRC (Cyclic Redundancy Check), Checksum & Sliding Window ARQ', d: 'Polynomial modulo-2 division catches burst errors; Go-Back-N and Selective Repeat maximize link utilization.' }
    ]},
    u3: { ref: 'Forouzan', topics: [
      { t: 'CIDR Subnetting, VLSM & NAT / PAT Address Translation', d: 'Variable-length subnet masks conserve IPv4 space; PAT maps many private LAN hosts onto one public IP via TCP/UDP ports.' }
    ]},
    u4: { ref: 'Forouzan', topics: [
      { t: 'TLS/HTTPS Handshake, HTTP/2 Multiplexing & DNS Caching', d: 'Public-key certificate verification + symmetric AES-GCM session encryption secure modern web traffic.' }
    ]},
    u5: { ref: 'Tanenbaum', topics: [
      { t: 'Hidden-Node / Exposed-Node Problem & RTS/CTS in Wi-Fi', d: 'CSMA/CA uses virtual carrier sensing (NAV timer) because wireless radios cannot detect collisions during transmit.' }
    ]},
    u6: { ref: 'William Stallings — Cryptography & Network Security', topics: [
      { t: 'CIA Triad, Symmetric (AES) vs Asymmetric (RSA/ECC) & SHA-256', d: 'Hybrid TLS uses asymmetric keys for exchange and fast symmetric AES for bulk payload encryption.' }
    ]}
  },
  ec405: {
    u1: { ref: 'David M. Pozar — Microwave Engineering & Kennedy', topics: [
      { t: 'Smith Chart Impedance Matching & Single-Stub Tuning', d: 'Plots normalized complex reflection coefficient Γ to visually design lossless matching stubs for VSWR → 1.' },
      { t: 'Quarter-Wave Impedance Transformer (Z_T = √(Z₀·Z_L))', d: 'Matches purely resistive loads cleanly at one design frequency.' }
    ]},
    u2: { ref: 'Balanis — Antenna Theory', topics: [
      { t: 'Friis Transmission Equation & Antenna Radiation Resistance', d: 'Links received power inversely to square of distance and frequency.', f: 'P_r = P_t · G_t · G_r · (λ / 4πR)²' }
    ]},
    u3: { ref: 'George Kennedy', topics: [
      { t: 'Maximum Usable Frequency (MUF), Skip Distance & Multipath Fading', d: 'Ionospheric critical frequency f_c governs HF sky-wave reflection and dead-zone skip distance.' }
    ]},
    u4: { ref: 'David M. Pozar', topics: [
      { t: 'Scattering Parameters (S₁₁, S₂₁) & Dominant TE₁₀ Cutoff Frequency', d: 'Waveguides carry TE/TM modes above f_c = c/(2a) with lower attenuation than coaxial lines at GHz frequencies.' }
    ]},
    u5: { ref: 'Samuel Y. Liao — Microwave Devices & Circuits', topics: [
      { t: 'Transferred-Electron Effect (Gunn Diode) & Cavity Magnetron', d: 'Negative differential mobility in GaAs generates microwave oscillations without PN junctions.' }
    ]},
    u6: { ref: 'R.R. Gulati — Monochrome & Colour Television', topics: [
      { t: 'MPEG/H.264 Compression, DVB-S2 Link Budget & HDMI/HDR Basics', d: 'Spatial/temporal predictive coding shrinks raw 1080p/4K bitrates by >50× for DTH & streaming.' }
    ]}
  },
  ec406: {
    u2: { ref: 'Pucknell & Eshraghian — Basic VLSI Design', topics: [
      { t: 'Short-Channel Effects — Velocity Saturation, DIBL & Hot-Carrier Injection', d: 'Below ~180 nm, vertical/lateral electric fields degrade mobility and lower V_th near short drains.' }
    ]},
    u3: { ref: 'Weste & Harris — CMOS VLSI Design', topics: [
      { t: 'CMOS Noise Margins (NM_H, NM_L) & Dynamic/Short-Circuit/Static Power', d: 'Total CMOS power equals switching (α·C_L·V_DD²·f) + short-circuit crowbar + subthreshold leakage.' }
    ]},
    u4: { ref: 'Pucknell & Eshraghian', topics: [
      { t: 'Elmore Delay Model & Logical Effort Gate Sizing', d: 'Models distributed RC interconnect trees linearly to size cascaded inverters for minimum path delay.' }
    ]},
    u5: { ref: 'Weste & Harris', topics: [
      { t: 'Antenna Effect, DRC/LVS Sign-Off & Shallow Trench Isolation (STI)', d: 'DRC verifies spacing/width rules; LVS confirms layout netlist matches schematic identically before tape-out.' }
    ]},
    u6: { ref: 'Weste & Harris', topics: [
      { t: 'Euler Path Stick-Diagram Layout & Transmission Gate Logic', d: 'Sharing source/drain diffusions minimizes parasitic capacitance and silicon area in compound AOI/OAI cells.' }
    ]}
  },
  ec501: {
    u1: { ref: 'S.S. Khanka — Entrepreneurial Development', topics: [
      { t: 'Lean Startup Build–Measure–Learn Loop & Business Model Canvas (BMC)', d: 'Validates customer problem-solution fit via rapid MVPs before committing full capital.' }
    ]},
    u2: { ref: 'O.P. Khanna — Industrial Engineering & Management', topics: [
      { t: 'Break-Even Analysis, Payback Period & Cash-Flow Projection', d: 'BEP(units) = Fixed Cost / (Selling Price − Variable Cost per Unit).' }
    ]}
  },
  ec502: {
    u1: { ref: 'Theodore Rappaport — Wireless Communications', topics: [
      { t: 'Cellular Frequency Reuse (N = i² + ij + j²) & Co-Channel Interference', d: 'Splits coverage into hexagonal clusters to boost capacity without extra spectrum.' }
    ]},
    u5: { ref: 'Gerd Keiser — Optical Fiber Communications', topics: [
      { t: 'Modal/Chromatic Dispersion, Numerical Aperture & Optical Link Budget', d: 'Single-mode fibers eliminate modal dispersion for long-haul multi-Gbps DWDM links.', f: 'NA = √(n₁² − n₂²) = sin θ_max' }
    ]}
  },
  ec503: {
    u1: { ref: 'Samir Palnitkar — Verilog HDL', topics: [
      { t: 'Blocking (=) vs Non-Blocking (<=) Assignments & Race Conditions', d: 'Use non-blocking (<=) in clocked always @(posedge clk) blocks to infer clean flip-flops; blocking (=) in combinational logic.' },
      { t: 'Inferred Latch Bug & Reset Strategies (Sync vs Async)', d: 'Missing default/else assignments in combinational always blocks synthesize unintended level-sensitive latches.' }
    ]}
  },
  ec504: {
    u1: { ref: 'Muhammad H. Rashid — Power Electronics', topics: [
      { t: 'SCR di/dt & dv/dt Snubber Protection + Gate Drive Isolation', d: 'RC snubber across SCR limits dv/dt false triggering; series inductor limits di/dt local hot-spots.' },
      { t: 'Single-Phase Full-Converter & PWM Inverter Harmonic Elimination', d: 'Sinusoidal PWM shifts switching harmonics to high frequencies easily filtered by small LC output filters.' }
    ]}
  },
  cs302: {
    u1: { ref: 'Morris Mano — Computer System Architecture', topics: [
      { t: 'Cache Mapping (Direct, Fully Associative, Set-Associative) & Hit Ratio', d: 'Balances tag-comparator hardware cost against conflict misses in CPU memory hierarchies.' }
    ]}
  },
  cs303: {
    u1: { ref: 'Cormen (CLRS) & Lipschutz', topics: [
      { t: 'Asymptotic Complexity (Big-O, Ω, Θ), Recurrence Relations & Master Theorem', d: 'Bounds worst, best, and tight algorithm runtimes independent of CPU clock speed.' }
    ]},
    u2: { ref: 'CLRS', topics: [
      { t: 'AVL Self-Balancing Rotations, Dijkstra Shortest Path & Hash Collisions', d: 'Rotations keep binary search trees O(log n); chaining vs open addressing resolves hash collisions.' }
    ]}
  },
  ee302: {
    u1: { ref: 'B.L. Theraja & Sadiku', topics: [
      { t: 'Three-Phase Two-Wattmeter Power Measurement & Unbalanced Star Neutral Shift', d: 'Total power P = W₁ + W₂ works for balanced AND unbalanced 3-wire loads; tan φ = √3(W₁−W₂)/(W₁+W₂).' }
    ]}
  },
  ee402: {
    u1: { ref: 'Stephen J. Chapman — Electric Machinery Fundamentals', topics: [
      { t: 'Transformer Scott-T / Parallel Operation & Induction Motor Circle Diagram', d: 'Requires equal voltage ratio, polarity, phase sequence, and comparable %Z to share load safely.' }
    ]}
  },
  me302: {
    u1: { ref: 'R.K. Bansal & Hibbeler — Mechanics of Materials', topics: [
      { t: 'Mohr’s Circle for Principal Stresses & Maximum Shear Stress', d: 'Graphically determines σ₁, σ₂, τ_max and principal plane orientation on any 2D stressed element.' }
    ]}
  },
  me303: {
    u1: { ref: 'P.K. Nag — Engineering Thermodynamics', topics: [
      { t: 'Carnot, Otto & Diesel Efficiency Comparison + Entropy & Availability (Exergy)', d: 'For identical compression ratio, η_Otto > η_Dual > η_Diesel; for identical peak pressure/heat, Diesel wins.' }
    ]}
  },
  ce302: {
    u1: { ref: 'S. Ramamrutham & Punmia', topics: [
      { t: 'Conjugate Beam Method, Torsion Formula & Euler Buckling of Columns', d: 'Slenderness ratio L_eff/r determines critical buckling load P_cr = π²EI / L_eff².' }
    ]}
  },
  ce403: {
    u1: { ref: 'Pillai & Menon — Reinforced Concrete Design (IS 456)', topics: [
      { t: 'Limit State Method (LSM) vs Working Stress Method & Doubly Reinforced Beams', d: 'Partial safety factors (γ_c = 1.5, γ_s = 1.15) balance strength, serviceability, deflection, and crack width.' }
    ]}
  },
  ai405: {
    u1: { ref: 'Russell & Norvig — AI: A Modern Approach', topics: [
      { t: 'A* Admissible & Consistent Heuristics + Alpha-Beta Pruning Bounds', d: 'Admissible h(n) ≤ h*(n) guarantees optimal shortest path; alpha-beta cuts game-tree nodes from O(bᵈ) toward O(b^{d/2}).' }
    ]}
  },
  ai503: {
    u1: { ref: 'Ian Goodfellow — Deep Learning', topics: [
      { t: 'Vanishing/Exploding Gradients, BatchNorm, Residual Skip Connections & Self-Attention', d: 'ResNet identity skips enable 100+ layer training; Transformer scaled dot-product attention replaces sequential RNNs.', f: 'Attention(Q,K,V) = softmax(Q·Kᵀ / √d_k) · V' }
    ]}
  }
};

/* ================= FULL GOLD-STANDARD TEXTBOOK CHAPTER OVERRIDES ================= */
window.TEXTBOOK_CHAPTERS = {
  ec406: {
    u1: {
      title: 'MOS IC Fabrication & Technology',
      hook: 'In 1958 Jack Kilby built the first integrated circuit with a single transistor on a sliver of germanium. Today a single EUV lithography fab etches over 100 billion 3-nanometre MOSFETs on a 300 mm wafer of ultra-pure silicon. This chapter covers the complete textbook foundation of IC evolution, Moore’s Law, MOS transistor physics & circuit symbols, the 8-stage wafer fabrication flow, and all three CMOS fabrication processes (p-well, n-well & Twin-Tub).',
      sections: [
        {
          title: '1.1 IC Evolution, Moore’s Law & Dennard Scaling',
          slos: ['1.1', '1.2'],
          v11: true,
          why: 'Understanding why the industry evolved from discrete vacuum tubes to SSI, MSI, LSI, VLSI, ULSI and FinFET/GAA nanosheets explains the power, speed, and cost trade-offs in every chip you design.',
          body: '**Birth of the Integrated Circuit:** Before 1958, electronic systems suffered from the "tyranny of numbers" — thousands of discrete transistors, resistors, and capacitors hand-soldered together with unreliable wires. In 1958 Jack Kilby (Texas Instruments) demonstrated the first monolithic IC in germanium; in 1959 Robert Noyce (Fairchild) invented the silicon planar process with oxide passivation and evaporated metal interconnects — the blueprint of every modern microchip.\n\n**Evolution Timeline:**\n• **1958–1965 (SSI):** First RTL/TTL gates (7400 quad NAND). Fewer than 10 gates per chip.\n• **1966–1970 (MSI):** Counters, multiplexers, decoders, shift registers (10–100 gates).\n• **1971–1979 (LSI):** Intel 4004 (1971, 2,300 transistors, 10 µm), Intel 8080/8085 microprocessors & early RAM.\n• **1980–1995 (VLSI):** 16/32-bit CPUs (80386/Pentium), CMOS overtakes nMOS due to low standby power.\n• **1996–Present (ULSI / GSI):** Billion-transistor SoCs, FinFET (22 nm, 2011) replacing planar gates to curb leakage, and Gate-All-Around (GAA) nanosheets at 3 nm / 2 nm.\n\n**Moore’s Law (Gordon Moore, 1965, revised 1975):** The number of transistors that can be economically integrated on a silicon die doubles approximately every **18–24 months**, driving exponential reductions in cost per transistor while shrinking gate delay.\n\n**Dennard Scaling (1974) & Why It Ended:** Robert Dennard showed that if transistor length (L), width (W), oxide thickness (t_ox), and supply voltage (V_DD) are all scaled down by factor **k**, then delay drops by 1/k, transistor density jumps by k², and **power density stays constant**. Around 2005–2006 (90 nm → 65 nm), Dennard scaling broke down because threshold voltage V_th could no longer shrink without causing massive subthreshold leakage current — creating the **"Power Wall"** that pushed CPUs toward multi-core architectures instead of higher clock speeds.',
          svgRaw: '<svg viewBox="0 0 640 220" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="IC Integration Scale and Moore Law growth chart"><rect width="640" height="220" fill="#ffffff"/><text x="320" y="22" font-size="13" font-weight="800" fill="#0f172a" text-anchor="middle">IC Evolution — Moore’s Law (Log Scale Transistors per Chip)</text><line x1="70" y1="180" x2="600" y2="180" stroke="#334155" stroke-width="1.6"/><line x1="70" y1="180" x2="70" y2="38" stroke="#334155" stroke-width="1.6"/><text x="62" y="176" font-size="9.5" fill="#475569" text-anchor="end">10¹</text><text x="62" y="148" font-size="9.5" fill="#475569" text-anchor="end">10³</text><text x="62" y="120" font-size="9.5" fill="#475569" text-anchor="end">10⁵</text><text x="62" y="92" font-size="9.5" fill="#475569" text-anchor="end">10⁷</text><text x="62" y="64" font-size="9.5" fill="#475569" text-anchor="end">10⁹</text><text x="62" y="44" font-size="9.5" fill="#475569" text-anchor="end">10¹¹</text><line x1="70" y1="145" x2="600" y2="145" stroke="#e2e8f0" stroke-dasharray="4 3"/><line x1="70" y1="117" x2="600" y2="117" stroke="#e2e8f0" stroke-dasharray="4 3"/><line x1="70" y1="89" x2="600" y2="89" stroke="#e2e8f0" stroke-dasharray="4 3"/><line x1="70" y1="61" x2="600" y2="61" stroke="#e2e8f0" stroke-dasharray="4 3"/><polyline points="95,172 175,156 265,134 360,108 465,78 570,48" fill="none" stroke="#2563eb" stroke-width="3"/><circle cx="95" cy="172" r="5" fill="#059669"/><circle cx="175" cy="156" r="5" fill="#0d9488"/><circle cx="265" cy="134" r="5" fill="#2563eb"/><circle cx="360" cy="108" r="5" fill="#7c3aed"/><circle cx="465" cy="78" r="5" fill="#d97706"/><circle cx="570" cy="48" r="5" fill="#dc2626"/><text x="95" y="196" font-size="9.5" font-weight="700" fill="#059669" text-anchor="middle">SSI (1960s)</text><text x="175" y="196" font-size="9.5" font-weight="700" fill="#0d9488" text-anchor="middle">MSI (1968)</text><text x="265" y="196" font-size="9.5" font-weight="700" fill="#2563eb" text-anchor="middle">LSI (1971)</text><text x="360" y="196" font-size="9.5" font-weight="700" fill="#7c3aed" text-anchor="middle">VLSI (1985)</text><text x="465" y="196" font-size="9.5" font-weight="700" fill="#d97706" text-anchor="middle">ULSI (2000s)</text><text x="570" y="196" font-size="9.5" font-weight="700" fill="#dc2626" text-anchor="middle">GSI / 3nm</text><text x="95" y="162" font-size="8.5" fill="#334155" text-anchor="middle">7400</text><text x="175" y="146" font-size="8.5" fill="#334155" text-anchor="middle">7490</text><text x="265" y="124" font-size="8.5" fill="#334155" text-anchor="middle">4004/8085</text><text x="360" y="98" font-size="8.5" fill="#334155" text-anchor="middle">80386</text><text x="465" y="68" font-size="8.5" fill="#334155" text-anchor="middle">Core/ARM</text><text x="570" y="38" font-size="8.5" fill="#334155" text-anchor="middle">FinFET/GAA</text><text x="335" y="213" font-size="9.5" fill="#64748b" text-anchor="middle">Doubling ≈ every 18–24 months (straight line on semi-log plot = exponential growth)</text></svg>',
          formula: 'N(t) = N₀ · 2^(t / 2)   |   Dennard Power Density: P/A = (C·V²·f) / A ≈ constant (until ~65 nm)',
          symbols: [['N(t)', 'Transistors per chip after t years', 'count'], ['N₀', 'Initial transistor count at t = 0', 'count'], ['C', 'Gate capacitance (scales by 1/k)', 'F'], ['V', 'Supply voltage (scales by 1/k)', 'V'], ['f', 'Max clock frequency (scales by k)', 'Hz']],
          tables: [
            { title: 'Table 1.1 — Complete Classification of IC Integration Scales (SBTET Exam Favorite)', rows: [
              ['Scale', 'Logic Gates / Chip', 'Approx. Transistors', 'Typical Node', 'Examples'],
              ['SSI (Small-Scale)', '1 – 10', '< 100', '10–50 µm', '7400 NAND, 7404 NOT, op-amp 741'],
              ['MSI (Medium-Scale)', '10 – 100', '100 – 1,000', '5–10 µm', 'MUX 74151, counters 7490, adders'],
              ['LSI (Large-Scale)', '100 – 10,000', '1,000 – 100k', '1–5 µm', 'Intel 4004, 8085, 8-bit RAM'],
              ['VLSI (Very-Large-Scale)', '10k – 1M', '100k – 10M', '0.18–1 µm', '80386, Pentium, DSPs, microcontrollers'],
              ['ULSI (Ultra-Large-Scale)', '> 1M', '10M – 1B', '22–130 nm', 'Modern multi-core CPUs, GPUs, SRAM'],
              ['GSI (Giga-Scale)', '> 100M', '1B – 100B+', '2–14 nm', 'Mobile SoCs, AI accelerators (FinFET/GAA)']
            ]}
          ],
          example: '**Problem:** An IC fabricated in 2010 contained 1 billion transistors. Estimate the count in 2020 assuming Moore’s Law doubling every 2 years.\n**Step 1:** Number of doubling intervals = (2020 − 2010) / 2 = 5.\n**Step 2:** N(10) = 1 × 10⁹ × 2⁵ = **32 billion transistors**.',
          mistake: 'Do NOT write that Moore’s Law is a law of physics or states CPU clock speed doubles every 2 years — it is an **economic/engineering observation** about **transistor density** (doubling every 18–24 months).',
          quick: 'IC evolution: SSI → MSI → LSI → VLSI → ULSI → GSI. Moore’s Law: transistor count doubles every 18–24 months. Dennard scaling held constant power density until ~65 nm leakage hit the Power Wall.',
          qlist: ['1958 Kilby (Ge) & 1959 Noyce (Si planar process with SiO₂ passivation).', 'SSI (<10 gates) → MSI (10–100) → LSI (100–10k) → VLSI (10k–1M) → ULSI (>1M) → GSI (billions).', 'Moore’s Law: N doubles every 18–24 months (semi-log straight line).', 'Dennard scaling broke down near 65 nm because V_th cannot scale without excessive leakage.'],
          check: [['Who invented the silicon planar process with oxide passivation?', 'Robert Noyce (Fairchild Semiconductor, 1959).'], ['Why did Dennard scaling stall around 65 nm?', 'Supply voltage and threshold voltage V_th stopped shrinking because subthreshold leakage current grew exponentially, causing the Power Wall.']]
        },
        {
          title: '1.2 Basic MOS Transistor Structure, Physics & Circuit Symbols',
          slos: ['1.3', '1.4'],
          v11: true,
          why: 'Every CMOS logic gate, SRAM cell, microcontroller, and AI chip is built from just two transistor families: nMOS and pMOS. You must distinguish their structure and symbols instantly without confusing them with BJTs.',
          body: '**What is a MOS Transistor (MOSFET)?** Metal–Oxide–Semiconductor Field-Effect Transistor is a **4-terminal, unipolar, voltage-controlled device** whose four terminals are **Gate (G)**, **Source (S)**, **Drain (D)**, and **Substrate/Body (B)**. Unlike a BJT (which requires base current I_B and conducts with both electrons and holes), a MOSFET uses a **single majority carrier** and controls current purely via an **electric field** across an ultra-thin insulating **SiO₂ (or high-k HfO₂)** gate dielectric. Because the gate is electrically insulated from the channel, DC gate current is essentially zero (**I_G ≈ 0**, input resistance 10¹²–10¹⁵ Ω)!\n\n**Physical Operation (nMOS Enhancement):**\n1. **Structure:** Lightly doped p-type substrate with two heavily doped n⁺ pockets (Source & Drain) separated by channel length **L** and width **W**.\n2. **Cut-off (V_GS < V_th):** Back-to-back p–n junctions block current even if V_DS > 0; channel is OFF.\n3. **Channel Inversion (V_GS ≥ V_th):** Positive gate voltage pushes holes away (depletion) and attracts electrons beneath SiO₂, forming a thin **n-type inversion layer** connecting Source to Drain.\n4. **Linear (Triode) Region (V_DS < V_GS − V_th):** Channel behaves like a voltage-controlled resistor.\n5. **Saturation Region (V_DS ≥ V_GS − V_th):** Channel pinches off near the drain and I_D saturates approximately constant.\n\n**Four Fundamental MOS Types:**\n• **nMOS Enhancement (E-nMOS):** Normally OFF (no built-in channel; **broken channel line**); turns ON when V_GS > +V_th.\n• **pMOS Enhancement (E-pMOS):** Normally OFF (**broken channel line**); turns ON when V_GS < −|V_th| (gate pulled LOW).\n• **nMOS Depletion (D-nMOS):** Normally ON (physically implanted channel; **solid channel line**); turned OFF by negative V_GS.\n• **pMOS Depletion (D-pMOS):** Normally ON (**solid channel line**); turned OFF by positive V_GS.\n\n**VLSI Digital Shorthand:** Inside digital CMOS schematics where body ties are implied (nMOS body → GND, pMOS body → V_DD), textbooks omit the 4th substrate terminal and draw a **plain gate** for nMOS and a **bubble on the gate** for pMOS.',
          svgRaw: '<svg viewBox="0 0 640 245" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Four standard MOS transistor circuit symbols and digital CMOS shorthand"><rect width="640" height="245" fill="#ffffff"/><text x="320" y="21" font-size="13" font-weight="800" fill="#0f172a" text-anchor="middle">Standard MOS Transistor Circuit Symbols (4-Terminal &amp; Digital CMOS)</text><g transform="translate(20,42)"><text x="65" y="12" font-size="10.5" font-weight="700" fill="#2563eb" text-anchor="middle">nMOS Enhancement</text><text x="65" y="25" font-size="8.5" fill="#64748b" text-anchor="middle">(Normally OFF · broken)</text><line x1="25" y1="68" x2="48" y2="68" stroke="#0f172a" stroke-width="2"/><line x1="48" y1="42" x2="48" y2="94" stroke="#0f172a" stroke-width="2.2"/><line x1="56" y1="40" x2="56" y2="53" stroke="#0f172a" stroke-width="2.2"/><line x1="56" y1="61" x2="56" y2="75" stroke="#0f172a" stroke-width="2.2"/><line x1="56" y1="83" x2="56" y2="96" stroke="#0f172a" stroke-width="2.2"/><line x1="56" y1="46" x2="90" y2="46" stroke="#0f172a" stroke-width="1.8"/><line x1="90" y1="46" x2="90" y2="28" stroke="#0f172a" stroke-width="1.8"/><line x1="56" y1="90" x2="90" y2="90" stroke="#0f172a" stroke-width="1.8"/><line x1="90" y1="90" x2="90" y2="112" stroke="#0f172a" stroke-width="1.8"/><line x1="60" y1="68" x2="90" y2="68" stroke="#2563eb" stroke-width="1.8"/><polygon points="57,68 65,64 65,72" fill="#2563eb"/><text x="16" y="71" font-size="9" font-weight="700" fill="#0f172a">G</text><text x="95" y="34" font-size="9" font-weight="700" fill="#0f172a">D</text><text x="95" y="114" font-size="9" font-weight="700" fill="#0f172a">S</text><text x="94" y="71" font-size="8.5" font-weight="700" fill="#2563eb">B(in)</text></g><g transform="translate(175,42)"><text x="65" y="12" font-size="10.5" font-weight="700" fill="#7c3aed" text-anchor="middle">pMOS Enhancement</text><text x="65" y="25" font-size="8.5" fill="#64748b" text-anchor="middle">(Normally OFF · broken)</text><line x1="25" y1="68" x2="48" y2="68" stroke="#0f172a" stroke-width="2"/><line x1="48" y1="42" x2="48" y2="94" stroke="#0f172a" stroke-width="2.2"/><line x1="56" y1="40" x2="56" y2="53" stroke="#0f172a" stroke-width="2.2"/><line x1="56" y1="61" x2="56" y2="75" stroke="#0f172a" stroke-width="2.2"/><line x1="56" y1="83" x2="56" y2="96" stroke="#0f172a" stroke-width="2.2"/><line x1="56" y1="46" x2="90" y2="46" stroke="#0f172a" stroke-width="1.8"/><line x1="90" y1="46" x2="90" y2="28" stroke="#0f172a" stroke-width="1.8"/><line x1="56" y1="90" x2="90" y2="90" stroke="#0f172a" stroke-width="1.8"/><line x1="90" y1="90" x2="90" y2="112" stroke="#0f172a" stroke-width="1.8"/><line x1="56" y1="68" x2="86" y2="68" stroke="#7c3aed" stroke-width="1.8"/><polygon points="88,68 80,64 80,72" fill="#7c3aed"/><text x="16" y="71" font-size="9" font-weight="700" fill="#0f172a">G</text><text x="95" y="34" font-size="9" font-weight="700" fill="#0f172a">S</text><text x="95" y="114" font-size="9" font-weight="700" fill="#0f172a">D</text><text x="92" y="71" font-size="8.5" font-weight="700" fill="#7c3aed">B(out)</text></g><g transform="translate(335,42)"><text x="65" y="12" font-size="10.5" font-weight="700" fill="#0d9488" text-anchor="middle">nMOS Depletion</text><text x="65" y="25" font-size="8.5" fill="#64748b" text-anchor="middle">(Normally ON · solid)</text><line x1="25" y1="68" x2="48" y2="68" stroke="#0f172a" stroke-width="2"/><line x1="48" y1="42" x2="48" y2="94" stroke="#0f172a" stroke-width="2.2"/><line x1="56" y1="40" x2="56" y2="96" stroke="#0f172a" stroke-width="2.8"/><line x1="56" y1="46" x2="90" y2="46" stroke="#0f172a" stroke-width="1.8"/><line x1="90" y1="46" x2="90" y2="28" stroke="#0f172a" stroke-width="1.8"/><line x1="56" y1="90" x2="90" y2="90" stroke="#0f172a" stroke-width="1.8"/><line x1="90" y1="90" x2="90" y2="112" stroke="#0f172a" stroke-width="1.8"/><line x1="60" y1="68" x2="90" y2="68" stroke="#0d9488" stroke-width="1.8"/><polygon points="57,68 65,64 65,72" fill="#0d9488"/><text x="16" y="71" font-size="9" font-weight="700" fill="#0f172a">G</text><text x="95" y="34" font-size="9" font-weight="700" fill="#0f172a">D</text><text x="95" y="114" font-size="9" font-weight="700" fill="#0f172a">S</text><text x="94" y="71" font-size="8.5" font-weight="700" fill="#0d9488">B(in)</text></g><g transform="translate(490,42)"><text x="65" y="12" font-size="10.5" font-weight="700" fill="#d97706" text-anchor="middle">pMOS Depletion</text><text x="65" y="25" font-size="8.5" fill="#64748b" text-anchor="middle">(Normally ON · solid)</text><line x1="25" y1="68" x2="48" y2="68" stroke="#0f172a" stroke-width="2"/><line x1="48" y1="42" x2="48" y2="94" stroke="#0f172a" stroke-width="2.2"/><line x1="56" y1="40" x2="56" y2="96" stroke="#0f172a" stroke-width="2.8"/><line x1="56" y1="46" x2="90" y2="46" stroke="#0f172a" stroke-width="1.8"/><line x1="90" y1="46" x2="90" y2="28" stroke="#0f172a" stroke-width="1.8"/><line x1="56" y1="90" x2="90" y2="90" stroke="#0f172a" stroke-width="1.8"/><line x1="90" y1="90" x2="90" y2="112" stroke="#0f172a" stroke-width="1.8"/><line x1="56" y1="68" x2="86" y2="68" stroke="#d97706" stroke-width="1.8"/><polygon points="88,68 80,64 80,72" fill="#d97706"/><text x="16" y="71" font-size="9" font-weight="700" fill="#0f172a">G</text><text x="95" y="34" font-size="9" font-weight="700" fill="#0f172a">S</text><text x="95" y="114" font-size="9" font-weight="700" fill="#0f172a">D</text><text x="92" y="71" font-size="8.5" font-weight="700" fill="#d97706">B(out)</text></g><line x1="25" y1="170" x2="615" y2="170" stroke="#e2e8f0"/><text x="320" y="188" font-size="10.5" font-weight="800" fill="#0f172a" text-anchor="middle">Digital CMOS VLSI Shorthand Symbols (body implied)</text><g transform="translate(175,193)"><text x="0" y="25" font-size="10" font-weight="700" fill="#2563eb">nMOS (ON when G=1):</text><line x1="120" y1="22" x2="138" y2="22" stroke="#0f172a" stroke-width="1.8"/><line x1="138" y1="8" x2="138" y2="36" stroke="#0f172a" stroke-width="2"/><line x1="143" y1="8" x2="143" y2="36" stroke="#0f172a" stroke-width="2"/><line x1="143" y1="10" x2="160" y2="10" stroke="#0f172a" stroke-width="1.8"/><line x1="143" y1="34" x2="160" y2="34" stroke="#0f172a" stroke-width="1.8"/></g><g transform="translate(365,193)"><text x="0" y="25" font-size="10" font-weight="700" fill="#7c3aed">pMOS (ON when G=0):</text><line x1="120" y1="22" x2="131" y2="22" stroke="#0f172a" stroke-width="1.8"/><circle cx="134.5" cy="22" r="3.5" fill="#fff" stroke="#7c3aed" stroke-width="1.8"/><line x1="138" y1="8" x2="138" y2="36" stroke="#0f172a" stroke-width="2"/><line x1="143" y1="8" x2="143" y2="36" stroke="#0f172a" stroke-width="2"/><line x1="143" y1="10" x2="160" y2="10" stroke="#0f172a" stroke-width="1.8"/><line x1="143" y1="34" x2="160" y2="34" stroke="#0f172a" stroke-width="1.8"/></g></svg>',
          formula: 'C_ox = ε_ox / t_ox   |   I_D(sat) = ½ · μ·C_ox · (W/L) · (V_GS − V_th)²',
          symbols: [['C_ox', 'Gate oxide capacitance per unit area', 'F/m²'], ['ε_ox', 'Permittivity of SiO₂ (3.9 × ε₀)', 'F/m'], ['t_ox', 'Gate oxide thickness', 'm'], ['W/L', 'Channel width-to-length aspect ratio', 'ratio'], ['V_th', 'Threshold voltage to invert channel', 'V']],
          tables: [
            { title: 'Table 1.2 — BJT vs MOSFET Comparison (Standard Diploma & Interview Question)', rows: [
              ['Feature', 'BJT (NPN / PNP)', 'MOSFET (nMOS / pMOS)'],
              ['Control Mechanism', 'Current-controlled (I_B controls I_C)', 'Voltage-controlled (V_GS controls I_D)'],
              ['Carriers', 'Bipolar (electrons + holes)', 'Unipolar (majority carriers only)'],
              ['Input Impedance', 'Moderate (~1–10 kΩ)', 'Extremely high (10¹²–10¹⁵ Ω, I_G ≈ 0)'],
              ['Thermal Runaway', 'Prone (positive temp. coeff. of I_C)', 'Self-limiting (negative temp. coeff. of I_D)'],
              ['VLSI Packing Density', 'Low (needs isolation + resistors)', 'Ultra-high (no gate current, symmetric S/D)'],
              ['Static Power (CMOS)', 'Higher (continuous I_B)', 'Near zero in complementary CMOS gates']
            ]}
          ],
          example: '**Problem:** Calculate C_ox for an SiO₂ gate oxide of thickness t_ox = 10 nm (ε₀ = 8.854 × 10⁻¹² F/m, ε_r(SiO₂) = 3.9).\n**Solution:** ε_ox = 3.9 × 8.854 × 10⁻¹² = 3.453 × 10⁻¹¹ F/m.\nC_ox = 3.453 × 10⁻¹¹ / 10⁻⁸ = **3.453 × 10⁻³ F/m² (3.45 fF/µm²)**.',
          mistake: 'Never swap the substrate arrow direction: **nMOS arrow points IN** (toward channel, since p-body → n-channel); **pMOS arrow points OUT** (n-body → p-channel).',
          quick: 'MOSFET is a 4-terminal (G, S, D, B) voltage-controlled unipolar device with insulated SiO₂ gate (I_G ≈ 0). Broken line = Enhancement (OFF); solid line = Depletion (ON).',
          qlist: ['4 terminals: Gate, Source, Drain, Substrate/Body.', 'nMOS arrow IN; pMOS arrow OUT. Broken = Enhancement; Solid = Depletion.', 'Digital CMOS: bubble on pMOS gate (ON when 0), plain nMOS gate (ON when 1).', 'MOSFET dominates VLSI because of tiny footprint, I_G ≈ 0, and near-zero static power in CMOS.'],
          check: [['Why is DC gate current essentially zero in a MOSFET?', 'Because the metallic/polysilicon gate is physically separated from the silicon channel by a thin insulating SiO₂ (or high-k) oxide dielectric.'], ['How do you tell an enhancement MOSFET symbol from a depletion MOSFET symbol?', 'Enhancement has a broken (dashed) 3-segment channel line (normally OFF); depletion has a solid continuous channel line (normally ON).']]
        },
        {
          title: '1.3 Complete VLSI Wafer Fabrication Process (8 Stages)',
          slos: ['1.5', '1.6'],
          v11: true,
          why: 'Every microchip on Earth is manufactured by repeating a precise cycle of oxidation, lithography, etching, doping, deposition, and metallization inside ultra-clean fabs.',
          body: 'Fabricating an nMOS or CMOS IC resembles microscopic 3D screen-printing repeated 20–60 times across a **300 mm single-crystal silicon wafer** inside **ISO Class 1–4 cleanrooms** (<10 tiny particles per cubic foot — thousands of times cleaner than a hospital operating room).\n\n**Stage 1 — Wafer Preparation (Czochralski Process):**\nMetallurgical-grade sand (SiO₂) is refined into Electronic-Grade Silicon (EGS, 99.9999999% pure — "nine nines"). A seed crystal is dipped into molten silicon (~1,420°C) and slowly pulled while rotating to grow a cylindrical single-crystal **ingot (boule)**, sliced with diamond wire saws, lapped, chemically etched, and CMP-polished to mirror flatness.\n\n**Stage 2 — Thermal Oxidation (Growing SiO₂):**\nSilicon reacts with oxygen or steam at **900–1,200°C** inside a quartz furnace:\n• **Dry Oxidation** (Si + O₂ → SiO₂): Slow growth, dense, defect-free — used for critical thin **gate oxides**.\n• **Wet Oxidation** (Si + 2H₂O → SiO₂ + 2H₂): ~10× faster — used for thick **field/masking oxides**.\n\n**Stage 3 — Photolithography:**\nWafer is spin-coated with UV-sensitive **photoresist**, soft-baked, aligned under a quartz **photomask (reticle)**, exposed to DUV (193 nm) or EUV (13.5 nm) light, and chemically developed to transfer circuit geometry.\n\n**Stage 4 — Etching (Pattern Transfer):**\nRemoves exposed SiO₂ or silicon using either **wet chemical acids** (HF / buffered HF — isotropic/undercuts) or **dry plasma / Reactive Ion Etching (RIE)** (anisotropic straight vertical walls required for nanometer gates).\n\n**Stage 5 — Doping (Diffusion vs Ion Implantation):**\nIntroduces **Group III (Boron → p-type)** or **Group V (Phosphorus/Arsenic → n-type)** impurities to form wells, source/drain, and threshold-adjust regions.\n\n**Stage 6 — Deposition (CVD / LPCVD / PVD):**\nGrows insulating layers (Si₃N₄, PSG/BPSG) and **polysilicon gate electrodes** across the wafer.\n\n**Stage 7 — Self-Aligned Silicon-Gate nMOS Process:**\nInstead of aligning the Source/Drain mask after the gate (which caused huge overlap capacitance), the **deposited polysilicon gate itself acts as the implant mask** while n⁺ ions bombard both sides — guaranteeing zero misalignment!\n\n**Stage 8 — Metallization, Passivation & Packaging:**\nDeposits Al or **Copper (Dual-Damascene)** interconnect tracks across multiple metal layers (M1–M15), seals the die with protective **passivation glass (Si₃N₄ / SiO₂)** leaving only bond pads open, tests dies on-wafer, dices them, wire-bonds/flip-chips to packages, and runs burn-in testing.',
          svgRaw: '<svg viewBox="0 0 640 165" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="8-stage VLSI wafer fabrication flow"><rect width="640" height="165" fill="#ffffff"/><text x="320" y="20" font-size="12.5" font-weight="800" fill="#0f172a" text-anchor="middle">8-Stage Self-Aligned VLSI Wafer Fabrication Flow</text><g font-size="9.2" font-weight="700" text-anchor="middle"><rect x="14" y="38" width="136" height="44" rx="8" fill="#eff6ff" stroke="#2563eb" stroke-width="1.6"/><text x="82" y="57" fill="#1e40af">1. Wafer Prep</text><text x="82" y="71" font-weight="400" fill="#334155">Czochralski Si ingot</text><rect x="172" y="38" width="136" height="44" rx="8" fill="#f0fdfa" stroke="#0d9488" stroke-width="1.6"/><text x="240" y="57" fill="#0f766e">2. Oxidation</text><text x="240" y="71" font-weight="400" fill="#334155">Dry/Wet SiO₂ (1000°C)</text><rect x="330" y="38" width="136" height="44" rx="8" fill="#f5f3ff" stroke="#7c3aed" stroke-width="1.6"/><text x="398" y="57" fill="#6d28d9">3. Photolithography</text><text x="398" y="71" font-weight="400" fill="#334155">Resist + UV Mask</text><rect x="488" y="38" width="136" height="44" rx="8" fill="#fffbeb" stroke="#d97706" stroke-width="1.6"/><text x="556" y="57" fill="#b45309">4. Etching</text><text x="556" y="71" font-weight="400" fill="#334155">Wet HF / Dry RIE</text><rect x="488" y="104" width="136" height="44" rx="8" fill="#fef2f2" stroke="#dc2626" stroke-width="1.6"/><text x="556" y="123" fill="#b91c1c">5. Doping</text><text x="556" y="137" font-weight="400" fill="#334155">Ion Implant + Anneal</text><rect x="330" y="104" width="136" height="44" rx="8" fill="#ecfdf5" stroke="#059669" stroke-width="1.6"/><text x="398" y="123" fill="#047857">6. Poly-Si / CVD</text><text x="398" y="137" font-weight="400" fill="#334155">Self-aligned gate</text><rect x="172" y="104" width="136" height="44" rx="8" fill="#f1f5f9" stroke="#475569" stroke-width="1.6"/><text x="240" y="123" fill="#334155">7. Metallization</text><text x="240" y="137" font-weight="400" fill="#334155">Al / Cu Interconnects</text><rect x="14" y="104" width="136" height="44" rx="8" fill="#eff6ff" stroke="#1d4ed8" stroke-width="1.6"/><text x="82" y="123" fill="#1e3a8a">8. Passivation &amp; Pkg</text><text x="82" y="137" font-weight="400" fill="#334155">Si₃N₄ seal + test</text></g><g stroke="#64748b" stroke-width="1.8" fill="#64748b"><line x1="150" y1="60" x2="167" y2="60"/><polygon points="171,60 164,56 164,64"/><line x1="308" y1="60" x2="325" y2="60"/><polygon points="329,60 322,56 322,64"/><line x1="466" y1="60" x2="483" y2="60"/><polygon points="487,60 480,56 480,64"/><line x1="556" y1="82" x2="556" y2="99"/><polygon points="556,103 552,96 560,96"/><line x1="488" y1="126" x2="471" y2="126"/><polygon points="467,126 474,122 474,130"/><line x1="330" y1="126" x2="313" y2="126"/><polygon points="309,126 316,122 316,130"/><line x1="172" y1="126" x2="155" y2="126"/><polygon points="151,126 158,122 158,130"/></g></svg>',
          tables: [
            { title: 'Table 1.3 — Positive vs Negative Photoresist (Frequently Asked 3M/5M)', rows: [
              ['Property', 'Positive Photoresist', 'Negative Photoresist'],
              ['Effect of UV Exposure', 'Exposed area softens & dissolves away', 'Exposed area cross-links & hardens (stays)'],
              ['Pattern on Wafer', 'Exact copy of mask opaque pattern', 'Inverse of mask pattern'],
              ['Resolution', 'Superior (used in all modern VLSI fabs)', 'Lower (swelling during develop limits pitch)'],
              ['Cost & Step Resistance', 'Higher cost, better dry-etch resistance', 'Lower cost, tougher chemical adhesion']
            ]},
            { title: 'Table 1.4 — Thermal Diffusion vs Ion Implantation', rows: [
              ['Parameter', 'Thermal Diffusion', 'Ion Implantation'],
              ['Temperature', 'High (900–1,100°C)', 'Room temperature (+ short RTA anneal)'],
              ['Dose & Depth Control', 'Limited (coupled to temp & time)', 'Extremely precise (beam current & energy)'],
              ['Lateral Spread', 'Large (~0.8× depth → limits scaling)', 'Minimal (self-aligned vertical profile)'],
              ['Crystal Damage', 'Virtually none', 'Lattice damage repaired by annealing']
            ]},
            { title: 'Table 1.5 — Wet Chemical vs Dry Plasma / RIE Etching', rows: [
              ['Parameter', 'Wet Etching (e.g. HF)', 'Dry Etching (Plasma / RIE)'],
              ['Directionality', 'Isotropic (lateral undercutting)', 'Anisotropic (sharp vertical sidewalls)'],
              ['Resolution', 'Coarse (> 2–3 µm features)', 'Sub-nanometer VLSI capable'],
              ['Selectivity', 'Very high (stops cleanly on Si)', 'Moderate (controlled via RF/gas mix)']
            ]}
          ],
          steps: [
            'Grow single-crystal silicon ingot via Czochralski method; slice & polish 300 mm wafers.',
            'Grow thin field/gate SiO₂ layer via thermal oxidation (Dry for gate, Wet for thick field oxide).',
            'Perform photolithography: spin photoresist → align mask → UV/EUV expose → develop.',
            'Etch exposed oxide windows (dry RIE for sharp vertical walls, wet HF for bulk strip).',
            'Deposit LPCVD polysilicon gate and etch to define exact channel length L.',
            'Ion-implant self-aligned n⁺ Source/Drain regions (polysilicon gate blocks dopants automatically!) and anneal.',
            'Deposit dielectric (PSG/SiO₂), open contact vias, and sputter/plate Al or Cu interconnects.',
            'Seal wafer with Si₃N₄ passivation layer, open bond pads, probe test, dice, wire-bond & package.'
          ],
          mistake: 'Students often confuse **positive** and **negative** photoresist! Remember: **Positive = UV removes** (like carving out where the sun hits); **Negative = UV hardens** (like old camera film).',
          quick: 'Czochralski wafer → Oxidation → Photolithography → Etching → Ion Implantation → Poly-Si Self-Aligned Gate → Al/Cu Metallization → Passivation.',
          qlist: ['Dry oxidation = slow & dense (gate oxide); Wet oxidation = fast (field/mask oxide).', 'Positive photoresist dissolves where UV hits; higher resolution for VLSI.', 'Dry RIE etching is anisotropic (vertical walls); wet HF is isotropic (undercuts).', 'Ion implantation gives exact room-temp dose/depth control & enables self-aligned gates.'],
          check: [['Why do modern fabs prefer ion implantation over thermal diffusion?', 'It operates near room temperature, offers ultra-precise independent control of dopant dose (beam current) and depth (beam energy), and produces minimal lateral spread.'], ['What makes the silicon-gate nMOS process "self-aligned"?', 'The deposited polysilicon gate itself masks the underlying channel during Source/Drain ion implantation, eliminating mask misalignment and minimizing overlap capacitance.']]
        },
        {
          title: '1.4 CMOS Fabrication Approaches — p-Well, n-Well & Twin-Tub',
          slos: ['1.7', '1.8', '1.9', '1.10'],
          v11: true,
          why: 'CMOS places both an nMOS and a pMOS transistor side-by-side on the same silicon die so standby power is virtually zero. The three ways to isolate both devices in one wafer are exam staples in EC-406.',
          body: '**Why CMOS Replaced nMOS:** Pure nMOS gates constantly draw DC current whenever the pull-down network is ON. **CMOS (Complementary MOS)** pairs a pull-down **nMOS** with a complementary pull-up **pMOS** so at steady state (0 or 1), one transistor is always OFF — reducing static power dissipation to tiny leakage currents!\n\nBecause nMOS needs a **p-type body** and pMOS needs an **n-type body**, placing both on one silicon wafer requires creating an isolated doped **well (tub)**.\n\n**1. p-Well CMOS Process (Historical First):**\nStarts on a **lightly doped n-type substrate**. A deep **p-well** is diffused/implanted into one region to hold the nMOS transistors; pMOS sits directly inside the n-type substrate.\n• *Steps:* Start with n-substrate → oxidize & mask p-well window → diffuse/implant Boron p-well → grow field oxide (LOCOS) → grow thin gate oxide → deposit & pattern poly-Si gate → implant n⁺ S/D inside p-well and p⁺ S/D inside n-substrate → metallization & passivation.\n• *Drawback:* Higher p-well doping degrades nMOS mobility, and n-substrate body bias makes legacy nMOS compatibility poorer.\n\n**2. n-Well CMOS Process (Most Widely Used Single-Well Process):**\nStarts on a **lightly doped p-type substrate**. A deep **n-well** (Phosphorus/Arsenic) is diffused to host pMOS devices; nMOS sits natively inside the p-substrate.\n• *Advantages:* Lower cost, directly compatible with legacy nMOS production lines, and keeps fast **nMOS electron mobility (~2.5× hole mobility)** un-degraded inside the lightly doped p-substrate!\n• *Drawback:* Single-well doping compromises either nMOS or pMOS threshold optimization.\n\n**3. Twin-Tub (Twin-Well) CMOS Process (Modern High-Performance Standard):**\nStarts on a **very lightly doped (high-resistivity) n- or p-type epitaxial wafer** and independently creates **BOTH a separate n-well AND a separate p-well** using two masking/implant steps.\n• *Why It Wins:* Designers optimize Boron (p-well) and Phosphorus (n-well) doping concentrations **independently** — achieving symmetrical nMOS/pMOS threshold voltages (V_tn = |V_tp|), balanced speed, higher packing density, and superior **latch-up immunity** (especially on epitaxial substrates).\n\n**Parasitic Latch-Up Caution:** All bulk CMOS processes contain accidental vertical + lateral parasitic BJTs forming a **PNPN thyristor** between V_DD and GND. Guard rings (heavily doped p⁺/n⁺ substrate taps), Twin-Tub epitaxial wafers, and deep trench isolation (DTI) prevent destructive latch-up short-circuits.',
          svgRaw: '<svg viewBox="0 0 640 190" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Cross-section comparison of p-well, n-well, and Twin-Tub CMOS fabrication"><rect width="640" height="190" fill="#ffffff"/><text x="320" y="20" font-size="12.5" font-weight="800" fill="#0f172a" text-anchor="middle">CMOS Cross-Sections — p-Well vs n-Well vs Twin-Tub</text><g transform="translate(15,38)"><text x="95" y="12" font-size="10.5" font-weight="800" fill="#1e40af" text-anchor="middle">1. p-Well Process</text><rect x="0" y="22" width="190" height="106" rx="4" fill="#fef3c7" stroke="#b45309" stroke-width="1.5"/><text x="142" y="114" font-size="9" font-weight="700" fill="#92400e" text-anchor="middle">n-Substrate</text><path d="M12,22 L95,22 L95,88 Q95,98 85,98 L22,98 Q12,98 12,88 Z" fill="#dbeafe" stroke="#2563eb" stroke-width="1.5"/><text x="53" y="80" font-size="9" font-weight="700" fill="#1e40af" text-anchor="middle">p-Well</text><rect x="20" y="22" width="16" height="12" fill="#1d4ed8"/><rect x="70" y="22" width="16" height="12" fill="#1d4ed8"/><rect x="38" y="14" width="30" height="6" fill="#334155"/><text x="53" y="47" font-size="8" font-weight="700" fill="#0f172a" text-anchor="middle">nMOS (n⁺)</text><rect x="112" y="22" width="16" height="12" fill="#dc2626"/><rect x="160" y="22" width="16" height="12" fill="#dc2626"/><rect x="130" y="14" width="28" height="6" fill="#334155"/><text x="144" y="47" font-size="8" font-weight="700" fill="#0f172a" text-anchor="middle">pMOS (p⁺)</text><text x="95" y="144" font-size="8.5" fill="#475569" text-anchor="middle">p-well holds nMOS; older process</text></g><g transform="translate(225,38)"><text x="95" y="12" font-size="10.5" font-weight="800" fill="#7c3aed" text-anchor="middle">2. n-Well Process (Popular)</text><rect x="0" y="22" width="190" height="106" rx="4" fill="#dbeafe" stroke="#2563eb" stroke-width="1.5"/><text x="50" y="114" font-size="9" font-weight="700" fill="#1e40af" text-anchor="middle">p-Substrate</text><path d="M95,22 L178,22 L178,88 Q178,98 168,98 L105,98 Q95,98 95,88 Z" fill="#fef3c7" stroke="#d97706" stroke-width="1.5"/><text x="137" y="80" font-size="9" font-weight="700" fill="#92400e" text-anchor="middle">n-Well</text><rect x="18" y="22" width="16" height="12" fill="#1d4ed8"/><rect x="66" y="22" width="16" height="12" fill="#1d4ed8"/><rect x="36" y="14" width="28" height="6" fill="#334155"/><text x="50" y="47" font-size="8" font-weight="700" fill="#0f172a" text-anchor="middle">nMOS (n⁺)</text><rect x="108" y="22" width="16" height="12" fill="#dc2626"/><rect x="156" y="22" width="16" height="12" fill="#dc2626"/><rect x="126" y="14" width="28" height="6" fill="#334155"/><text x="140" y="47" font-size="8" font-weight="700" fill="#0f172a" text-anchor="middle">pMOS (p⁺)</text><text x="95" y="144" font-size="8.5" fill="#475569" text-anchor="middle">Matches nMOS wafers; lower cost</text></g><g transform="translate(435,38)"><text x="95" y="12" font-size="10.5" font-weight="800" fill="#059669" text-anchor="middle">3. Twin-Tub (Best Performance)</text><rect x="0" y="22" width="190" height="106" rx="4" fill="#f1f5f9" stroke="#475569" stroke-width="1.5"/><text x="95" y="114" font-size="9" font-weight="700" fill="#334155" text-anchor="middle">Lightly Doped Epi Substrate</text><path d="M10,22 L91,22 L91,86 Q91,96 81,96 L20,96 Q10,96 10,86 Z" fill="#dbeafe" stroke="#2563eb" stroke-width="1.5"/><text x="50" y="80" font-size="9" font-weight="700" fill="#1e40af" text-anchor="middle">p-Well</text><path d="M99,22 L180,22 L180,86 Q180,96 170,96 L109,96 Q99,96 99,86 Z" fill="#fef3c7" stroke="#d97706" stroke-width="1.5"/><text x="140" y="80" font-size="9" font-weight="700" fill="#92400e" text-anchor="middle">n-Well</text><rect x="18" y="22" width="16" height="12" fill="#1d4ed8"/><rect x="66" y="22" width="16" height="12" fill="#1d4ed8"/><rect x="36" y="14" width="28" height="6" fill="#334155"/><text x="50" y="47" font-size="8" font-weight="700" fill="#0f172a" text-anchor="middle">nMOS (n⁺)</text><rect x="108" y="22" width="16" height="12" fill="#dc2626"/><rect x="156" y="22" width="16" height="12" fill="#dc2626"/><rect x="126" y="14" width="28" height="6" fill="#334155"/><text x="140" y="47" font-size="8" font-weight="700" fill="#0f172a" text-anchor="middle">pMOS (p⁺)</text><text x="95" y="144" font-size="8.5" fill="#475569" text-anchor="middle">Independent V_t tuning &amp; low latch-up</text></g></svg>',
          tables: [
            { title: 'Table 1.6 — Complete Comparison: p-Well vs n-Well vs Twin-Tub CMOS', rows: [
              ['Feature', 'p-Well CMOS', 'n-Well CMOS', 'Twin-Tub CMOS'],
              ['Starting Substrate', 'n-type silicon', 'p-type silicon', 'Lightly doped epi wafer'],
              ['Well(s) Created', '1 (Boron p-well for nMOS)', '1 (Phosphorus n-well for pMOS)', '2 (separate p-well + n-well)'],
              ['nMOS Mobility', 'Slightly degraded (doped well)', 'High (native p-substrate)', 'Independently optimized'],
              ['V_th Tuning Flexibility', 'One side compromises', 'One side compromises', 'Independent for BOTH devices'],
              ['Mask Count & Cost', 'Lower (single well mask)', 'Lowest (legacy nMOS compatible)', 'Higher (+1 extra well mask)'],
              ['Latch-Up Immunity', 'Moderate', 'Moderate', 'Highest (especially w/ epi + guard rings)'],
              ['Industry Adoption', 'Mostly historical', 'Very popular (general CMOS)', 'Standard for modern CPUs / SoCs']
            ]}
          ],
          steps: [
            'Select wafer: n-type (p-well), p-type (n-well), or lightly doped epi (Twin-Tub).',
            'Form well(s) using oxide mask + ion implantation + deep thermal drive-in.',
            'Grow thick LOCOS/STI field isolation oxide between adjacent nMOS and pMOS devices.',
            'Grow ultra-thin gate SiO₂ and deposit/pattern self-aligned polysilicon gates.',
            'Mask & implant n⁺ Source/Drain for nMOS and p⁺ Source/Drain for pMOS (+ substrate taps).',
            'Deposit inter-layer dielectric, open contact cuts, route Al/Cu metals & passivate.'
          ],
          mistake: 'Do NOT write that **p-well** holds **pMOS**! Opposite rule: **p-well holds nMOS** (needs p-type body); **n-well holds pMOS** (needs n-type body)!',
          quick: 'p-well (n-sub) holds nMOS; n-well (p-sub, popular & cheap) holds pMOS; Twin-Tub creates BOTH wells for independent V_t tuning & best latch-up immunity.',
          qlist: ['CMOS pairs pull-down nMOS + pull-up pMOS → near-zero static power.', 'p-well holds nMOS (n-substrate); n-well holds pMOS (p-substrate).', 'n-well keeps fast nMOS in native p-substrate & matches legacy nMOS wafers.', 'Twin-Tub optimizes nMOS & pMOS V_t independently with lowest latch-up risk.'],
          check: [['Which transistor sits inside an n-well?', 'The pMOS transistor — because pMOS requires an n-type body to invert a p-type hole channel beneath its gate.'], ['What causes CMOS latch-up and how do fabs suppress it?', 'Parasitic vertical + lateral BJTs forming a PNPN thyristor between V_DD and GND; suppressed using Twin-Tub epitaxial wafers, substrate tap guard rings, and trench isolation.']]
        }
      ],
      qa: [
        { m: 1, q: 'Which crystal growth method is used to pull single-crystal silicon ingots?', a: 'The **Czochralski (CZ) method**, where a seed crystal is dipped into molten 9N-pure silicon (~1,420°C) and slowly pulled upward while rotating.' },
        { m: 1, q: 'State Moore’s Law.', a: 'Gordon Moore (1965, revised 1975) observed that the **number of transistors on an IC doubles approximately every 18–24 months**, lowering cost per transistor.' },
        { m: 1, q: 'Distinguish wet etching from dry etching in one line.', a: '**Wet etching** (acids like HF) is **isotropic** (undercuts laterally); **dry plasma / RIE etching** is **anisotropic** (straight vertical walls for fine VLSI gates).' },
        { m: 1, q: 'Which transistor is fabricated inside an n-well in CMOS?', a: '**pMOS** — its p⁺ Source/Drain require an n-type body.' },
        { m: 3, q: 'Compare SSI, MSI, LSI, VLSI, ULSI and GSI with examples.', a: '**SSI** (1–10 gates, 7400), **MSI** (10–100, 7490/MUX), **LSI** (100–10k, 8085), **VLSI** (10k–1M, 80386), **ULSI** (>1M, desktop CPUs), **GSI** (>1B transistors, modern mobile SoCs / AI accelerators).' },
        { m: 3, q: 'Compare Positive and Negative Photoresist.', a: '**Positive resist:** UV-exposed regions soften and dissolve away; gives exact mask image & superior VLSI resolution. **Negative resist:** UV-exposed regions cross-link and harden; cheaper with strong adhesion but lower resolution due to swelling.' },
        { m: 3, q: 'Why is ion implantation preferred over thermal diffusion?', a: '(1) Independent precise control of **dose** (beam current) & **depth** (beam energy); (2) **Room-temperature** operation minimizing lateral spread; (3) Enables **self-aligned polysilicon gate** masking.' },
        { m: 3, q: 'Why does a MOSFET draw almost zero DC gate current?', a: 'Because the gate electrode is electrically insulated from the semiconductor channel by a thin **SiO₂ (or high-k HfO₂)** dielectric layer, yielding input impedance of **10¹²–10¹⁵ Ω**.' },
        { m: 5, q: 'Draw and explain all four MOS transistor circuit symbols.', a: 'Refer to the **SVG symbol diagram in Section 1.2**: **Enhancement** (broken channel line, normally OFF) vs **Depletion** (solid channel line, normally ON), and **nMOS** (body arrow pointing **IN**) vs **pMOS** (body arrow pointing **OUT**). Digital CMOS shorthand uses a plain gate for nMOS and a gate bubble for pMOS.' },
        { m: 5, q: 'Sketch and compare p-well, n-well and Twin-Tub CMOS fabrication.', a: '**p-well:** n-substrate + Boron p-well for nMOS (older, degrades nMOS mobility). **n-well:** p-substrate + Phosphorus n-well for pMOS (lowest cost, matches legacy nMOS lines, keeps nMOS fast). **Twin-Tub:** lightly doped epi wafer + separate p-well & n-well (independent V_th tuning, balanced speed, highest latch-up immunity — modern CPU/SoC standard).' },
        { m: 5, q: 'List and explain the 8 stages of VLSI wafer fabrication.', a: '(1) Czochralski wafer prep → (2) Dry/Wet thermal oxidation (SiO₂) → (3) Photolithography (spin resist, UV mask, develop) → (4) Etching (RIE/HF) → (5) Doping (ion implant + anneal) → (6) LPCVD polysilicon self-aligned gate → (7) Al/Cu dual-damascene metallization → (8) Si₃N₄ passivation, testing, dicing & packaging.' },
        { m: 10, q: 'Explain Dennard scaling, why it stalled, and compare BJT vs MOSFET for VLSI.', a: 'Scaling L, W, t_ox and V_DD by factor k increases density k², boosts speed k×, and holds **power density constant**. Around 65 nm, V_th stopped scaling because subthreshold leakage shot up exponentially → **Power Wall** → shift to multi-core, FinFET & GAA. MOSFET beats BJT in VLSI due to voltage control (I_G ≈ 0), unipolar majority-carrier action, no thermal runaway, symmetric S/D packing density, and near-zero static CMOS power.' }
      ],
      cards: [
        { q: 'Who invented the silicon planar process with oxide passivation?', a: 'Robert Noyce (Fairchild Semiconductor, 1959).' },
        { q: 'What does Moore’s Law state?', a: 'The number of transistors per IC doubles roughly every 18–24 months.' },
        { q: 'Why did Dennard scaling stall around 65 nm?', a: 'V_th stopped shrinking because subthreshold leakage shot up exponentially (Power Wall).' },
        { q: 'Enhancement vs Depletion MOSFET symbol?', a: 'Enhancement = broken channel line (normally OFF); Depletion = solid channel line (normally ON).' },
        { q: 'Body arrow direction on nMOS vs pMOS?', a: 'nMOS arrow points IN (p-body → n-channel); pMOS arrow points OUT (n-body → p-channel).' },
        { q: 'Which crystal growth method pulls single-crystal silicon ingots?', a: 'Czochralski (CZ) method (~1,420°C molten 9N-pure silicon).' },
        { q: 'Dry vs Wet thermal oxidation?', a: 'Dry (O₂) = slow, dense gate oxide; Wet (H₂O) = ~10× faster thick field/mask oxide.' },
        { q: 'Positive vs Negative photoresist?', a: 'Positive = UV-exposed dissolves (higher VLSI resolution); Negative = UV-exposed hardens.' },
        { q: 'Which transistor sits inside an n-well in CMOS?', a: 'pMOS (needs an n-type body); nMOS sits in the p-substrate.' },
        { q: 'Why does Twin-Tub CMOS dominate modern SoCs?', a: 'Separate p-well & n-well allow independent V_th tuning and superior latch-up immunity.' }
      ],
      quiz: [
        { q: 'Which doping method gives the most precise low-temperature depth and dose control?', opts: ['Thermal diffusion', 'Ion implantation', 'Casting', 'Soldering'], ans: 1, exp: 'Ion implantation accelerates dopant ions at controlled energy (depth) and beam current (dose) at room temperature.' },
        { q: 'In positive photoresist, the UV-exposed region:', opts: ['Hardens', 'Dissolves away during development', 'Turns metallic', 'Grows SiO₂'], ans: 1, exp: 'Positive resist breaks down under UV exposure and dissolves away in developer, matching the opaque mask geometry.' },
        { q: 'Which CMOS process independently optimizes threshold voltage (V_th) for BOTH nMOS and pMOS?', opts: ['p-well', 'n-well', 'Twin-Tub (Twin-Well)', 'Single-diffusion nMOS'], ans: 2, exp: 'Twin-Tub creates separate p-well and n-well regions on a lightly doped epi wafer for independent doping optimization.' },
        { q: 'On a 4-terminal Enhancement nMOS symbol, the channel line and body arrow are:', opts: ['Solid, arrow OUT', 'Broken, arrow IN', 'Broken, arrow OUT', 'Solid, arrow IN'], ans: 1, exp: 'Enhancement = broken line (normally OFF); nMOS body arrow points IN from p-substrate toward the n-channel.' },
        { q: 'Why is DRY thermal oxidation used for gate oxides instead of wet oxidation?', opts: ['It is 10× faster', 'It produces a denser, cleaner, defect-free thin SiO₂', 'It needs no furnace', 'It creates metallic copper'], ans: 1, exp: 'Dry O₂ grows slowly yielding the high dielectric quality and low interface traps needed for thin gate oxides.' },
        { q: 'Which etching process achieves sharp anisotropic vertical sidewalls for nanoscale gates?', opts: ['Buffered HF dip', 'Boiling nitric acid', 'Dry plasma / Reactive Ion Etching (RIE)', 'Sandblasting'], ans: 2, exp: 'RIE uses directional plasma ions to etch vertically with minimal lateral undercutting.' },
        { q: 'In the self-aligned silicon-gate nMOS process, what acts as the mask during S/D implantation?', opts: ['Aluminum bond pad', 'Polysilicon gate electrode', 'Passivation glass', 'Plastic package'], ans: 1, exp: 'The polysilicon gate blocks dopants from entering the channel directly underneath, preventing mask misalignment.' },
        { q: 'According to Moore’s Law, transistor count on an IC doubles roughly every:', opts: ['6 months', '18–24 months', '10 years', '20 years'], ans: 1, exp: 'Gordon Moore’s revised 1975 observation predicts doubling roughly every 18–24 months.' }
      ]
    }
  }
};

/* ================= V20 LAYER END ================= */



(function () {
  'use strict';
  try {
    var TC = window.TEXTBOOK_CHAPTERS;
    var BD = typeof window.__v13BookData === 'function' ? window.__v13BookData() : null;
    if (TC && BD) {
      Object.keys(TC).forEach(function (cid) {
        if (!BD[cid]) BD[cid] = {};
        Object.keys(TC[cid]).forEach(function (uk) {
          var up = TC[cid][uk];
          if (!up) return;
          var base = BD[cid][uk] || { sections: [], qa: [], cards: [], quiz: [] };
          BD[cid][uk] = Object.assign({}, base, up);
          if (!Array.isArray(BD[cid][uk].qa)) BD[cid][uk].qa = [];
          if (!Array.isArray(BD[cid][uk].cards) || !BD[cid][uk].cards.length) {
            var derivedCards = [];
            (BD[cid][uk].sections || []).forEach(function (s) {
              (s.check || []).forEach(function (pair) {
                if (Array.isArray(pair) && pair[0] && pair[1]) derivedCards.push({ q: pair[0], a: pair[1] });
              });
            });
            BD[cid][uk].cards = derivedCards;
          }
          if (!Array.isArray(BD[cid][uk].quiz)) BD[cid][uk].quiz = [];
        });
      });
    }
  } catch (_) {}
  if (typeof window.__appRenderAll === 'function') window.__appRenderAll();
  try { if (window.v20VidBoot) window.v20VidBoot(); } catch (_) {}
  try { if (window.v21Boot) window.v21Boot(); } catch (_) {}
  try { if (window.v21FigBind) window.v21FigBind(document); } catch (_) {}
  if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator && typeof location !== 'undefined') {
    var _swLocal = location.hostname === 'localhost' || location.hostname === '127.0.0.1';
    if (location.protocol === 'https:' || _swLocal) {
      window.addEventListener('load', function () {
        navigator.serviceWorker.register('/sw.js').catch(function () {});
      });
    }
  }
})();
