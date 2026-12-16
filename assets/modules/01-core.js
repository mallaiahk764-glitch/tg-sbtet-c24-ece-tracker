(function () {
  'use strict';

  const STORAGE_KEY = 'arena_tg_sbtet_c24_ece_v2';
  const SUBJECT_COLORS = ['#2563eb', '#0d9488', '#7c3aed', '#d97706', '#e11d48', '#059669', '#0284c7', '#9333ea'];
  const PDF_STATUSES = [
    { id: 'none', label: 'Not Uploaded', cls: 'badge-slate' },
    { id: 'uploaded', label: 'Uploaded · Check OCR', cls: 'badge-amber' },
    { id: 'ocr_ready', label: 'Ready (Searchable)', cls: 'badge-emerald' },
    { id: 'split', label: 'Split by Units', cls: 'badge-blue' }
  ];
  const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

  let storageAvailable = true;
  function safeGet(key) {
    try { return window.localStorage.getItem(key); }
    catch (e) { storageAvailable = false; return null; }
  }
  function safeSet(key, val) {
    try { window.localStorage.setItem(key, val); storageAvailable = true; return true; }
    catch (e) { storageAvailable = false; return false; }
  }

  function uid() {
    return 'id_' + Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
  }

  window.__escapeHtml = function (str) {
    return String(str == null ? '' : str).replace(/[&<>"']/g, function (c) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c];
    });
  };
  function escapeHtml(str) { return window.__escapeHtml(str); }

  function makeUnits(count = 5, prefix = 'Unit') {
    const arr = [];
    for (let i = 1; i <= count; i++) {
      arr.push({
        id: uid(),
        title: `${prefix} ${i}: (Click to enter topic title)`,
        concept: false,
        notes: false,
        examQs: false,
        quiz: false,
        confidence: 0
      });
    }
    return arr;
  }

  function makeExperiments(count = 6) {
    const arr = [];
    for (let i = 1; i <= count; i++) {
      arr.push({
        id: uid(),
        title: `Experiment ${i}: (Click to enter aim)`,
        prep: false,
        performed: false,
        record: false,
        viva: false
      });
    }
    return arr;
  }

  const TRAINING_PARAMS = [
    { id: 'p1', name: 'Attendance and punctuality', max: 20 },
    { id: 'p2', name: 'Familiarity of tools and material', max: 30 },
    { id: 'p3', name: 'Engineering skills', max: 50 },
    { id: 'p4', name: 'Application of knowledge & problem-solving skills', max: 50 },
    { id: 'p5', name: 'Comprehension and observation', max: 10 },
    { id: 'p6', name: 'Professionalism / professional ethics', max: 20 },
    { id: 'p7', name: 'Safety and environmental consciousness', max: 10 },
    { id: 'p8', name: 'Communication skills', max: 20 },
    { id: 'p9', name: 'Supervisory skills', max: 50 },
    { id: 'p10', name: 'General conduct during the period', max: 40 }
  ];

  const TRAINING_INTERNAL_ITEMS = [
    { id: 'r1', name: '1st Report Submission', timing: 'After 8 Weeks', max: 50 },
    { id: 's1', name: 'Seminar-I', timing: '9th to 10th Week', max: 50 },
    { id: 'r2', name: '2nd Report Submission', timing: 'After 18 Weeks', max: 50 },
    { id: 'lb', name: 'Log Book', timing: 'Before Viva-Voce', max: 100 },
    { id: 's2', name: 'Seminar-II', timing: 'Before Viva-Voce', max: 50 }
  ];

  const TRAINING_OBJECTIVES = [
    { id: 'o11', group: '1.0 Organisational Set-up', text: '1.1 Identify the type of organization' },
    { id: 'o12', group: '1.0 Organisational Set-up', text: '1.2 Draw the organization chart' },
    { id: 'o13', group: '1.0 Organisational Set-up', text: '1.3 List powers, duties & responsibilities of various positions' },
    { id: 'o14', group: '1.0 Organisational Set-up', text: '1.4 Identify various functions of the organization' },
    { id: 'o21', group: '2.0 Automation of Organization', text: '2.1 Identify various activities that are automated' },
    { id: 'o22', group: '2.0 Automation of Organization', text: '2.2 List equipment and software used for each automated activity' },
    { id: 'o23', group: '2.0 Automation of Organization', text: '2.3 List automated operations in which you are trained / exposed' }
  ];

  const PROJ_RUBRIC_ITEMS = [
    { id: 'spell1', label: '1. Project Work I Spell (Abstract)', max: 25 },
    { id: 'spell2', label: '2. Project Work II Spell (Final)', max: 25 },
    { id: 'logbook', label: '3(a). Maintenance of Log Book', max: 15 },
    { id: 'record', label: '3(b). Record Work', max: 15 },
    { id: 'seminar', label: '4(a). Seminar', max: 10 },
    { id: 'viva', label: '4(b). Viva Voce', max: 10 }
  ];

  function mkUnit(id, title, periods, part, co, topics) {
    return { id, title, periods, part, co, topics, showTopics: false, concept: false, notes: false, examQs: false, quiz: false, confidence: 0 };
  }

  function mkExp(id, co, title) {
    return { id, co, title, prep: false, performed: false, record: false, viva: false };
  }

  function createDefaultState() {
    const midEmpty = () => { const o = {}; TRAINING_PARAMS.forEach(p => { o[p.id] = ''; }); return o; };
    const intEmpty = () => { const o = {}; TRAINING_INTERNAL_ITEMS.forEach(it => { o[it.id] = { score: '', done: false }; }); return o; };
    const objEmpty = {}; TRAINING_OBJECTIVES.forEach(ob => { objEmpty[ob.id] = false; });

    return {
      profile: {
        branch: 'TG SBTET C-24 · ECE',
        pin: '',
        activeBatch: 'v_sem',
        elective1: 'cs505a',
        elective2: 'ec506a',
        examDate: '2027-04-05',
        theme: 'light'
      },
      subjects: [
        {
          id: 'ec501', slot: 'core', code: 'EC-501', name: 'Entrepreneurship & Startups',
          color: '#d97706', credits: 2.5, periods: 75, ltp: '4:1:0', isOBE: true,
          badgeNote: 'Open Book Exam · 2 books allowed · U5 & U6 handouts issued 11-11-2026',
          prereq: 'Basic finance and business knowledge.',
          pdfStatus: 'none', pdfFile: '', hours: 0, notes: '', open: true,
          marks: { mid1: '', mid2: '', internal: '', see: '' },
          cos: [
            'CO1: Comprehend management practices like leadership, ownership & resource institutes.',
            'CO2: Identify dynamic role of entrepreneurship & startups in India and Telangana State.',
            'CO3: Identify business ideas and develop plans to implement.',
            'CO4: Comprehend basic concepts of financial management and their application.',
            'CO5: Assess support agencies & incubators in India and Telangana State.',
            'CO6: Build Project Proposal and understand CSR, ethics, Ex-Im & exit strategies.'
          ],
          refs: [
            'Entrepreneurship Development — S. Anil Kumar (New Age Intl.)',
            'Entrepreneurial Development — S.S. Khanka (S. Chand)',
            'Entrepreneurship — Hisrich & Manimala (McGraw Hill)',
            'The Lean Startup — Eric Ries (Penguin UK)',
            'The Startup Owner’s Manual — Steve Blank & Bob Dorf',
            'Entrepreneurship Development — E. Gordon & K. Natarajan (Himalaya)',
            'Entrepreneurship Development & Small Business — Poornima Charantimath (Pearson)'
          ],
          units: [
            mkUnit('u1', 'Unit 1: Management Practices', 12, 'Mid-1', 'CO1', 'Industry vs Commerce vs Business; types of ownerships; leadership models; functions of management; planning; staffing (recruitment & talent mgmt); Management vs Administration.'),
            mkUnit('u2', 'Unit 2: Introduction to Entrepreneurship & Start-Ups', 13, 'Mid-1', 'CO2', 'Definition, characteristics & functions; types of entrepreneurship; Entrepreneur vs Intrapreneur; Entrepreneur vs Manager; 7-M Resources; MSME & Startup India; Startup Telangana schemes, eligibility, registration & benefits.'),
            mkUnit('u3', 'Unit 3: Business Ideas & Their Implementation', 13, 'Mid-2', 'CO3', 'Idea generation, activity map, brainstorming, SCAMPER; ideation canvas & Business Model Canvas; market research terms; Marketing Mix (4Ps); product lifecycle (PLC), mortality curve, inventory & SCM; innovation; risk & SWOT analysis.'),
            mkUnit('u4', 'Unit 4: Finance Management', 12, 'Mid-2', 'CO4', 'Objectives of financial management; types & sources of capital; startup funding (VC, crowdfunding, series funding); production & labour budgets; Profit & Loss account; Balance Sheet proforma; Excise, Service, Income Tax, GST & Custom Duty.'),
            mkUnit('u5', 'Unit 5: Support Agencies & Incubators', 13, 'SEE ★', 'CO5', 'National & State info sources; NSIC, SIDO, SISI, SSIB; Telangana State Industry Policy (TSIP); demographic merits of Telangana; SSIDC, DIC, APIITCO; SIDBI & APSFC; thrust/core sectors; women & SC/ST schemes; TS-IPASS; Legal: Contracts, Copyrights, IPR, Patents, Trademarks, Trade Secrets.'),
            mkUnit('u6', 'Unit 6: Project Proposal & Exit Strategy', 12, 'SEE ★', 'CO6', 'Project planning & report steps; feasibility study; project cost estimation; Break-Even analysis (graphical); ROI & ROS; Corporate Social Responsibility (CSR); managerial ethics; Ex-Im policies; succession, harvesting & bankruptcy avoidance.')
          ]
        },
        {
          id: 'ec502', slot: 'core', code: 'EC-502', name: 'Mobile & Optical Fibre Communications',
          color: '#2563eb', credits: 2.5, periods: 75, ltp: '4:1:0', isOBE: false,
          prereq: 'Basic knowledge of communication, electronics & measuring instruments.',
          pdfStatus: 'none', pdfFile: '', hours: 0, notes: '', open: false,
          marks: { mid1: '', mid2: '', internal: '', see: '' },
          cos: [
            'CO1: Outline the principle of Radar.',
            'CO2: Comprehend Satellite Communication.',
            'CO3: Analyze concepts of Mobile Communication Systems.',
            'CO4: Analyze Modern Wireless Communication Systems.',
            'CO5: Use Fibre Optic Communication & interpret optical components/devices.',
            'CO6: Analyze optical measuring instruments & Wavelength Division Multiplexing.'
          ],
          refs: [
            'Mobile and Personal Communication Systems and Services — Raj Pandya (PHI)',
            'Wireless Communications: Principles and Practice — Theodore S. Rappaport (Pearson)',
            'Mobile Cellular Telecommunications — William C.Y. Lee (McGraw Hill)'
          ],
          units: [
            mkUnit('u1', 'Unit 1: Radar', 10, 'Mid-1', 'CO1', 'Principle & block diagram of Radar; Radar range equation & performance factors; pulsed Radar; branch-type duplexer; radar displays (A-scope & PPI); CW Radar principle, block diagram & limitations; MTI Radar; applications.'),
            mkUnit('u2', 'Unit 2: Satellite Communication', 15, 'Mid-1', 'CO2', 'Fixed microwave link; need, classification & advantages of satellites; LEO, MEO, GEO features; azimuth & elevation; apogee & perigee; C-band & Ku-band uplink/downlink; communication satellite block diagram; single-conversion, double-conversion & regenerative transponders; Earth station.'),
            mkUnit('u3', 'Unit 3: Basic Concepts of Mobile Communication', 12, 'Mid-2', 'CO3', 'Conventional mobile limitations; MS, BS, Roamer, MSC; voice & control channels; FDD vs TDD; uplink/downlink; cellular call progress; hexagonal cells; frequency reuse; cell & cluster capacity; co-channel & adjacent interference; hand-off types; Fixed vs Dynamic channel assignment; cell splitting, sectoring, micro-cell zone, umbrella cell.'),
            mkUnit('u4', 'Unit 4: Modern Mobile Communication Systems', 13, 'Mid-2', 'CO4', 'Digital cellular features; GSM architecture, channels, services & security; EDGE; DECT architecture & specs; GSM vs GPRS vs EDGE; micro-cell drawbacks & intelligent micro-cell; mobile data networks; Wireless Local Loop (WLL); 3G, 4G & 5G features & comparison.'),
            mkUnit('u5', 'Unit 5: Basics of Optical Fiber Communication', 12, 'SEE ★', 'CO5', 'Merits of light-wave over EM; optical spectral bands; fiber structure; step-index vs graded-index; SMF vs MMF; Total Internal Reflection (TIR); acceptance angle, cone of acceptance, Numerical Aperture (NA) & relation; losses & dispersions (incl. PMD); connectors, attenuator, isolator; mechanical vs fusion splice; coupler/splitter.'),
            mkUnit('u6', 'Unit 6: Optical Measuring Instruments & WDM', 13, 'SEE ★', 'CO6', 'OTDR working; OFC system block diagram; LASER Diode construction & working; Avalanche Photo Diode (APD); OTDM principle & block diagram; WDM (wideband vs narrowband); DWDM block diagram; repeaters vs optical amplifiers; EDFA block diagram & applications; local telephone & Cable TV applications.')
          ]
        },
        {
          id: 'ec503', slot: 'core', code: 'EC-503', name: 'Digital Circuit Design using Verilog HDL',
          color: '#7c3aed', credits: 2.5, periods: 75, ltp: '4:1:0', isOBE: false,
          prereq: 'Switching theory, combinational & sequential circuits, basic C/C++.',
          pdfStatus: 'none', pdfFile: '', hours: 0, notes: '', open: false,
          marks: { mid1: '', mid2: '', internal: '', see: '' },
          cos: [
            'CO1: Comprehend Verilog HDL basic concepts.',
            'CO2: Use Verilog HDL constructs and conventions.',
            'CO3: Design combinational circuits using Gate-level & Dataflow modeling.',
            'CO4: Use concepts of Behavioral modeling.',
            'CO5: Develop and test combinational & sequential logic circuits.',
            'CO6: Design Finite State Machines and construct PLDs.'
          ],
          refs: [
            'Verilog HDL: A Guide to Digital Design & Synthesis — Samir Palnitkar',
            'Digital Systems Design — M. Morris Mano',
            'A Verilog HDL Primer — J. Bhasker (BSP)',
            'Design through Verilog HDL — Padmanabhan & Bala Tripura Sundari',
            'Fundamentals of Digital Logic with Verilog — Brown & Vranesic (TMH)'
          ],
          units: [
            mkUnit('u1', 'Unit 1: Introduction to Verilog HDL', 13, 'Mid-1', 'CO1', 'VLSI IC design flow; importance & types of HDLs; features of Verilog; VHDL vs Verilog; Verilog module components; modules vs instances; instantiation & inference; port connection rules; 4 levels of abstraction; hierarchical modeling.'),
            mkUnit('u2', 'Unit 2: Language Constructs & Conventions', 12, 'Mid-1', 'CO2', 'Lexical conventions (numbers, identifiers, keywords); data types (4-value set, nets, reg, vectors, integer, real, arrays, memories, strings); expressions & operators; defparam vs localparam; system tasks ($display, $monitor) & compiler directives (`define, `include, `timescale).'),
            mkUnit('u3', 'Unit 3: Gate Level & Data Flow Modeling', 13, 'Mid-2', 'CO3', 'Gate primitives (and/or, buf/not); rise, fall & turn-off delays; continuous assignment (assign) & dataflow delays; Gate-level vs Dataflow; Half/Full Adder, Half/Full Subtractor, 4×1 MUX, 1×4 DEMUX, 4:2 Encoder, 2:4 Decoder in both styles.'),
            mkUnit('u4', 'Unit 4: Behavioral Modeling', 12, 'Mid-2', 'CO4', 'initial & always procedural blocks; blocking (=) vs non-blocking (<=) assignments; delay & event timing controls; if/else, case/casex/casez; while, for, repeat, forever loops; begin-end vs fork-join blocks; User Defined Primitives (UDP).'),
            mkUnit('u5', 'Unit 5: Modeling Comb. & Seq. Logic (Behavioral)', 13, 'SEE ★', 'CO5', '1-bit comparator & ALU; RS, JK, T & D flip-flops; SISO & PIPO shift registers; 4-bit synchronous UP & DOWN counters; test bench / stimulus block structure; stimulus modules for Half/Full Adder & T/D Flip-Flops.'),
            mkUnit('u6', 'Unit 6: System Design Concepts (FSMs & PLDs)', 12, 'SEE ★', 'CO6', 'Finite State Machines (FSM) concepts; Mealy vs Moore state machines; Mealy & Moore Verilog HDL design with examples; Programmable Logic Devices (PLDs); architecture of PLAs; architecture of FPGAs; applications of PLDs.')
          ]
        },
        {
          id: 'ec504', slot: 'core', code: 'EC-504', name: 'Industrial & Power Electronics',
          color: '#0d9488', credits: 2.5, periods: 75, ltp: '4:1:0', isOBE: false,
          prereq: 'Electronic devices and circuits.',
          pdfStatus: 'none', pdfFile: '', hours: 0, notes: '', open: false,
          marks: { mid1: '', mid2: '', internal: '', see: '' },
          cos: [
            'CO1: Use of Power Electronics Devices.',
            'CO2: Analyze applications of thyristors.',
            'CO3: Use thyristors as choppers and inverters.',
            'CO4: Comprehend working of transducers and MEMS.',
            'CO5: Use PLCs & develop simple circuits using SCADA.',
            'CO6: Apply Control Engineering techniques to minimize circuits.'
          ],
          refs: [
            'Principles of Electronics — V.K. Mehta',
            'Electronic Devices & Circuits — Millman & Halkias',
            'Electronic Devices & Circuits — J.B. Gupta'
          ],
          units: [
            mkUnit('u1', 'Unit 1: Thyristors', 15, 'Mid-1', 'CO1', 'Thyristor family symbols; SCR construction & two-transistor analogy; SCR V-I characteristics & ratings (VBO, IL, IH, ton, toff); DIAC & TRIAC characteristics; compare SUS, SBS, SCS, LASCR; UJT triggering of SCR + waveforms; DIAC-TRIAC AC phase control + waveforms; specs & applications.'),
            mkUnit('u2', 'Unit 2: Applications of Thyristors (Rectifiers)', 10, 'Mid-1', 'CO2', 'Need for controlled rectifiers; 1-phase half-wave controlled rectifier (R load); 1-phase full-wave controlled rectifier (R load); 3-phase half-wave controlled rectifier (R load); 3-phase full-wave controlled rectifier (R load); applications.'),
            mkUnit('u3', 'Unit 3: Choppers & Inverters', 13, 'Mid-2', 'CO3', 'Chopper principle; constant & variable frequency control strategies; step-up & step-down choppers; Type A (1st Q), Type B (2nd Q), Type C, Type D & 4-quadrant (Type E) choppers; inverters — need, types, series inverter, 1-phase bridge inverter.'),
            mkUnit('u4', 'Unit 4: Transducers & MEMS', 12, 'Mid-2', 'CO4', 'Classification of transducers; construction, working & applications of Strain gauge, Potentiometric, Capacitive, LVDT, Piezoelectric & Thermocouple transducers; MEMS basics, need & applications.'),
            mkUnit('u5', 'Unit 5: PLCs & SCADA Basics', 13, 'SEE ★', 'CO5', 'Need, principle, merits/demerits & functional block diagram of PLC; Ladder diagrams for OR, AND, XOR logic + PLC code; PLC timers & counters with examples; Siemens & Allen-Bradley PLC features; SCADA importance, typical system & applications.'),
            mkUnit('u6', 'Unit 6: Control Engineering', 12, 'SEE ★', 'CO6', 'System & control system definitions & classification; basic block diagram; Open-loop system (examples, merits/demerits); Closed-loop system (block diagram & examples); Open vs Closed-loop comparison; Transfer function; block diagram reduction techniques & simple problems.')
          ]
        },
        {
          id: 'cs505a', slot: 'e1a', code: 'CS-505(A)', name: 'Internet of Things (IoT) [Elective I]',
          color: '#059669', credits: 2.5, periods: 75, ltp: '4:1:0', isOBE: false,
          prereq: 'Basic Python programming, networking & basic electronic components.',
          pdfStatus: 'none', pdfFile: '', hours: 0, notes: '', open: false,
          marks: { mid1: '', mid2: '', internal: '', see: '' },
          cos: [
            'CO1: Familiarize with IoT Physical & Logical Design and Levels.',
            'CO2: Understand IoT System Management with NETCONF-YANG.',
            'CO3: Understand IoT hardware & software components and applications.',
            'CO4: Interpret IoT Application Development.',
            'CO5: Discuss Security, Privacy and Governance in IoT.',
            'CO6: Explain IIoT and Case studies for IoT Design.'
          ],
          refs: [
            'Internet of Things: A Hands-On Approach — Arshdeep Bahga & Vijay Madisetti',
            'Getting Started with Raspberry Pi — Matt Richardson & Shawn Wallace (O’Reilly)',
            'Introduction to IoT: A Practical Approach — Dr. SRN Reddy et al.',
            'Internet of Things: Architecture & Design — Raj Kamal (McGraw Hill)'
          ],
          units: [
            mkUnit('u1', 'Unit 1: Introduction to Internet of Things', 12, 'Mid-1', 'CO1', 'Definition & characteristics; Physical design, Things & protocols; Logical design, functional blocks, communication models & APIs; enabling technologies (WSN, Cloud, Big Data, protocols, embedded); IoT Levels 1–6 & templates; platforms & domain-specific IoTs.'),
            mkUnit('u2', 'Unit 2: M2M & NETCONF-YANG Management', 13, 'Mid-1', 'CO2', 'M2M; IoT vs M2M; SDN & NFV for IoT; need for IoT systems management; SNMP; Network operator requirements; NETCONF; YANG; IoT systems management with NETCONF-YANG.'),
            mkUnit('u3', 'Unit 3: Elements of IoT', 12, 'Mid-2', 'CO3', 'Basic building blocks of IoT; Hardware: Raspberry Pi, Arduino, Sensors, Actuators, Smart objects, RFID; Software: Python packages for IoT; Networking protocols.'),
            mkUnit('u4', 'Unit 4: IoT Application Development', 13, 'Mid-2', 'CO4', 'IoT Design Methodology; Linux on Raspberry Pi; Raspberry Pi interfaces (Serial, SPI, I2C); Python programming on Raspberry Pi; data storage on cloud / local server.'),
            mkUnit('u5', 'Unit 5: IoT Privacy, Security & Governance', 12, 'SEE ★', 'CO5', 'Governance, security & privacy overview; Security, Privacy & Trust in IoT; IoT security life cycle; use of Blockchain in IoT security.'),
            mkUnit('u6', 'Unit 6: IIoT & Case Studies on IoT Design', 13, 'SEE ★', 'CO6', 'Industrial IoT (IIoT); IoT vs IIoT; Case studies: Home Automation, Urban Cities, Environment, Agriculture, Health Care, Transportation.')
          ]
        },
        {
          id: 'ec505b', slot: 'e1b', code: 'EC-505(B)', name: 'Signals and Systems [Elective I]',
          color: '#0284c7', credits: 2.5, periods: 75, ltp: '4:1:0', isOBE: false,
          prereq: 'Basic Mathematics (calculus, Fourier & Laplace fundamentals).',
          pdfStatus: 'none', pdfFile: '', hours: 0, notes: '', open: false,
          marks: { mid1: '', mid2: '', internal: '', see: '' },
          cos: [
            'CO1: Identify various signals and systems.',
            'CO2: Apply Fourier series on continuous-time signals.',
            'CO3: Apply Fourier Transform (time ↔ frequency domain).',
            'CO4: Use concepts of convolution and correlation.',
            'CO5: Analyze continuous-time signals with Laplace Transform.',
            'CO6: Analyze discrete-time signals with Z-Transform.'
          ],
          refs: [
            'Signals & Systems — Simon Haykin & Barry Van Veen (Wiley, 2nd Ed.)',
            'Signals & Systems — Schaum’s Outline Series (2nd Ed.)',
            'Principles of Linear Systems and Signals — B.P. Lathi'
          ],
          units: [
            mkUnit('u1', 'Unit 1: Introduction to Signals & Systems', 13, 'Mid-1', 'CO1', 'Elementary signals (impulse, step, ramp, signum, exp, sinusoid); CT/DT, even/odd, periodic/aperiodic, energy/power, deterministic/random; operations (add, sub, mul, shift, scale, reversal); Systems: linear, time-invariant, causal, invertible, static/dynamic, stable.'),
            mkUnit('u2', 'Unit 2: Fourier Series', 12, 'Mid-1', 'CO2', 'Fourier series of CT periodic signals (trig & exponential); convergence; CTFS properties: linearity, time shifting, reversal, scaling, multiplication, conjugation & conjugate symmetry; Parseval’s relation.'),
            mkUnit('u3', 'Unit 3: Fourier Transforms', 13, 'Mid-2', 'CO3', 'Deriving FT from Fourier series; convergence; FT of periodic & standard signals; properties: linearity, time shifting, differentiation, integration, time & frequency scaling, convolution; Inverse FT.'),
            mkUnit('u4', 'Unit 4: Convolution, Correlation & Sampling', 12, 'Mid-2', 'CO4', 'Time-domain convolution; cross-correlation & auto-correlation + properties; Energy Density Spectrum (ESD); Parseval’s theorem; Power Density Spectrum (PDS); convolution vs correlation; LTI transfer function; distortionless transmission.'),
            mkUnit('u5', 'Unit 5: Laplace Transforms', 13, 'SEE ★', 'CO5', 'Laplace transform & ROC; elementary signals; Inverse LT & simple problems; properties: linearity, time/freq shifting, time scaling, diff in time/freq, integration, convolution, Initial & Final value theorems; relation between LT and FT.'),
            mkUnit('u6', 'Unit 6: Z-Transforms', 12, 'SEE ★', 'CO6', 'Z-Transform concept & ROC; ZT of discrete-time signals; Inverse ZT; properties: linearity, time/freq shifting, z-domain scaling, z-domain differentiation, convolution, Initial & Final value theorems.')
          ]
        },
        {
          id: 'ec506a', slot: 'e2a', code: 'EC-506(A)', name: 'Embedded Systems with Arduino [Elective II]',
          color: '#e11d48', credits: 2.5, periods: 75, ltp: '4:1:0', isOBE: false,
          prereq: 'Basic microcontrollers, electronics, and C programming.',
          pdfStatus: 'none', pdfFile: '', hours: 0, notes: '', open: false,
          marks: { mid1: '', mid2: '', internal: '', see: '' },
          cos: [
            'CO1: Select appropriate Arduino board for various applications.',
            'CO2: Develop basic Arduino programs and sketches.',
            'CO3: Use standard Arduino libraries to design applications.',
            'CO4: Interface sensors and displays to Arduino.',
            'CO5: Interface actuators and Wi-Fi module to Arduino.',
            'CO6: Develop real-time applications using Arduino.'
          ],
          refs: [
            'Arduino-Based Embedded Systems — Rajesh Singh, Anita Gehlot et al.',
            'Getting Started with Arduino — Massimo Banzi',
            'Arduino Made Simple — Ashwin Pajankar',
            'Embedded C — Michael J. Pont',
            'Become an App Inventor — Karen Lang (MIT App Inventor Guide)'
          ],
          units: [
            mkUnit('u1', 'Unit 1: Introduction to Arduino', 10, 'Mid-1', 'CO1', 'Open-source hardware concept; Arduino intro & advantages; Arduino family; Arduino UNO R3 hardware, pinout & specs; Arduino UNO R4 WiFi hardware, pinout & specs; UNO R3 vs UNO R4 WiFi.'),
            mkUnit('u2', 'Unit 2: Arduino Software Tools & Programming', 15, 'Mid-1', 'CO2', 'Arduino IDE 2 setup & Board Packages; Arduino programming vs C; Language Reference: variables, constants, data types, Digital/Analog I/O, communication & interrupt functions, operators, control structures; sketch structure & basic programs.'),
            mkUnit('u3', 'Unit 3: Official Libraries & Simulation Software', 12, 'Mid-2', 'CO3', 'Standard libraries: Communication, Data Storage, Device Control, Display, Sensors, Signal I/O, Timing; Arduino simulators: TinkerCAD & Wokwi Arduino Simulator.'),
            mkUnit('u4', 'Unit 4: Interfacing Sensors & Displays', 13, 'Mid-2', 'CO4', 'Sensors: Humidity, Proximity, IR Motion, Accelerometer, Sound, Light, Distance, Pressure, Thermal; reading analog/digital sensors on Serial Monitor; Seven-Segment & 16×2 LCD displays.'),
            mkUnit('u5', 'Unit 5: Interfacing Actuators & Wi-Fi Module', 12, 'SEE ★', 'CO5', 'Actuators functioning; interfacing relays, DC & stepper motors (L298N driver) to Arduino; interfacing ESP8266 Wi-Fi module to Arduino.'),
            mkUnit('u6', 'Unit 6: Real-Time Applications using Arduino', 13, 'SEE ★', 'CO6', 'Arduino-based smart house, automatic street light system, automatic plant watering; introduction to Arduino Cloud; introduction to MIT App Inventor.')
          ]
        },
        {
          id: 'cs506b', slot: 'e2b', code: 'CS-506(B)', name: 'Machine Learning [Elective II]',
          color: '#9333ea', credits: 2.5, periods: 75, ltp: '4:1:0', isOBE: false,
          prereq: 'Basic linear algebra, calculus, probability & statistics, Python.',
          pdfStatus: 'none', pdfFile: '', hours: 0, notes: '', open: false,
          marks: { mid1: '', mid2: '', internal: '', see: '' },
          cos: [
            'CO1: Explain fundamental principles of data and machine learning.',
            'CO2: Comprehend linear models in regression and classification.',
            'CO3: Explain principles of non-linear models for classification.',
            'CO4: Interpret architecture & working of Neural Networks.',
            'CO5: Interpret clustering & dimensionality reduction.',
            'CO6: Understand Deep Learning algorithms & ML applications.'
          ],
          refs: [
            'Pattern Recognition and Machine Learning — Christopher Bishop',
            'Introduction to Machine Learning — Ethem Alpaydin',
            'Machine Learning — Saikat Dutt & Subramanian Chandramouli',
            'Machine Learning — Tom M. Mitchell (McGraw Hill)',
            'Neural Networks and Deep Learning — Charu C. Aggarwal (Springer)'
          ],
          units: [
            mkUnit('u1', 'Unit 1: Introduction of Machine Learning', 9, 'Mid-1', 'CO1', 'Types of data (continuous/discrete), data preprocessing (missing values, binning, scaling, transforms); ML definition & apps; supervised, unsupervised & reinforcement learning; supervised learning issues & workflow.'),
            mkUnit('u2', 'Unit 2: Linear Models for Supervised Learning', 16, 'Mid-1', 'CO2', 'Regression: Linear & Multivariate Linear Regression; metrics (MAE, MSE, R²); Classification: Logistic Regression, Naïve Bayes; metrics: Accuracy, Confusion Matrix, Precision, Recall, F1-Score.'),
            mkUnit('u3', 'Unit 3: Decision Trees & Ensemble Methods', 11, 'Mid-2', 'CO3', 'Linear vs non-linear models; Decision Tree induction, pros/cons, overfitting & pruning; Ensemble methods rationale & Bagging.'),
            mkUnit('u4', 'Unit 4: Artificial Neural Networks', 14, 'Mid-2', 'CO4', 'Perceptron algorithm & limitations; Neural Network intro, activation functions, cost functions, architecture, training (learning) & optimization.'),
            mkUnit('u5', 'Unit 5: Clustering & Dimensionality Reduction', 14, 'SEE ★', 'CO5', 'Clustering metrics & types; K-Means clustering & Elbow curve; K-Nearest Neighbor (KNN); Apriori algorithm; Curse of dimensionality; Dimensionality reduction techniques.'),
            mkUnit('u6', 'Unit 6: Deep Learning & ML Applications', 11, 'SEE ★', 'CO6', 'Deep Learning definition & working; CNN, LSTM, GAN & RNN working principles; ML applications in Computer Vision & Natural Language Processing (NLP).')
          ]
        }
      ],
      labs: [
        {
          id: 'ec507', code: 'EC-507', name: 'Digital Circuit Design using Verilog HDL Lab',
          credits: 1.25, periods: 45, tools: 'Xilinx ISE 9.2i / ModelSim (or EDA Playground / Icarus Verilog)',
          pdfStatus: 'none', pdfFile: '', hours: 0, notes: '', open: true,
          marks: { mid1: '', mid2: '', internal: '', see: '' },
          experiments: [
            mkExp('e1', 'CO1', '1. Implement Basic Logic Gates'),
            mkExp('e2', 'CO1', '2. Implement Special Gates'),
            mkExp('e3', 'CO1', '3. Implement Universal Gates'),
            mkExp('e4', 'CO2', '4. Implement Half Adder'),
            mkExp('e5', 'CO2', '5. Implement Full Adder'),
            mkExp('e6', 'CO2', '6. Implement Half Subtractor'),
            mkExp('e7', 'CO2', '7. Implement Full Subtractor'),
            mkExp('e8', 'CO2', '8. Implement 4-bit Parallel Adder'),
            mkExp('e9', 'CO2', '9. Implement 4×1 Multiplexer'),
            mkExp('e10', 'CO2', '10. Implement 1×4 Demultiplexer'),
            mkExp('e11', 'CO2', '11. Implement 2 to 4 Decoder'),
            mkExp('e12', 'CO2', '12. Implement 4 to 2 Encoder'),
            mkExp('e13', 'CO2', '13. Implement 2-bit Comparator'),
            mkExp('e14', 'CO2', '14. Implement ALU'),
            mkExp('e15', 'CO3', '15. Implement D-Flip Flop'),
            mkExp('e16', 'CO3', '16. Implement T-Flip Flop'),
            mkExp('e17', 'CO3', '17. Implement SR-Flip Flop'),
            mkExp('e18', 'CO3', '18. Implement JK-Flip Flop'),
            mkExp('e19', 'CO3', '19. Implement Serial In Serial Out (SISO) Shift Register'),
            mkExp('e20', 'CO3', '20. Implement Serial In Parallel Out (SIPO) Shift Register'),
            mkExp('e21', 'CO3', '21. Implement Parallel In Serial Out (PISO) Shift Register'),
            mkExp('e22', 'CO3', '22. Implement Parallel In Parallel Out (PIPO) Shift Register'),
            mkExp('e23', 'CO3', '23. Implement 4-bit Synchronous Up Counter'),
            mkExp('e24', 'CO3', '24. Implement 4-bit Synchronous Down Counter')
          ]
        },
        {
          id: 'ec508', code: 'EC-508', name: 'Industrial & Power Electronics Lab',
          credits: 1.25, periods: 45, tools: 'DMM, CRO, SCR/TRIAC/DIAC/UJT/MOSFET trainers, LVDT, RTD, LM335, Load Cell',
          pdfStatus: 'none', pdfFile: '', hours: 0, notes: '', open: false,
          marks: { mid1: '', mid2: '', internal: '', see: '' },
          experiments: [
            mkExp('e1', 'CO1', '1. Identify & test using DMM: SCR, TRIAC, DIAC, SUS, SBS'),
            mkExp('e2', 'CO1', '2. Identify & test using DMM: MOSFET, IGBT, LASCR, UJT, Optocouplers (MCT2E, MOC3011)'),
            mkExp('e3', 'CO1', '3. Plot MOSFET characteristics & determine gate-source threshold voltage'),
            mkExp('e4', 'CO1', '4. Plot SCR characteristics & determine triggering current'),
            mkExp('e5', 'CO1', '5. Plot UJT characteristics & determine intrinsic standoff ratio (η)'),
            mkExp('e6', 'CO2', '6. Construct UJT Relaxation oscillator & observe output waveforms on CRO'),
            mkExp('e7', 'CO2', '7. Trigger SCR by UJT and control output power'),
            mkExp('e8', 'CO1', '8. Plot characteristics of TRIAC and DIAC'),
            mkExp('e9', 'CO2', '9. Verify TRIAC triggering by positive and negative pulses'),
            mkExp('e10', 'CO2', '10. Implement 100W 230V AC Lamp Control using MOC3011 & 4A TRIAC'),
            mkExp('e11', 'CO3', '11. Draw performance characteristics of LVDT'),
            mkExp('e12', 'CO3', '12. Draw performance characteristics of RTD'),
            mkExp('e13', 'CO3', '13. Measure temperature using IC LM335'),
            mkExp('e14', 'CO3', '14. Implement ON/OFF temperature controller (LM335) & Load cell characteristics')
          ]
        },
        {
          id: 'ec509', code: 'EC-509', name: 'IoT with Arduino Lab',
          credits: 1.25, periods: 45, tools: 'Arduino IDE 2, Arduino UNO / ESP8266, TinkerCAD / Wokwi simulator',
          pdfStatus: 'none', pdfFile: '', hours: 0, notes: '', open: false,
          marks: { mid1: '', mid2: '', internal: '', see: '' },
          experiments: [
            mkExp('e1', 'CO1', '1. Download and install latest Arduino IDE'),
            mkExp('e2', 'CO1', '2. Connect an LED to pin 13 and write a sketch to blink it'),
            mkExp('e3', 'CO1', '3. Connect multiple LEDs to different pins and blink alternately'),
            mkExp('e4', 'CO1', '4. Use PWM to vary LED brightness'),
            mkExp('e5', 'CO1', '5. Use a push button to toggle an LED'),
            mkExp('e6', 'CO2', '6. Use an LDR to control LED brightness based on ambient light'),
            mkExp('e7', 'CO2', '7. Make a buzzer beep at different frequencies'),
            mkExp('e8', 'CO2', '8. Control position of a servo motor using Arduino'),
            mkExp('e9', 'CO2', '9. Connect TMP36 temperature sensor & display readings'),
            mkExp('e10', 'CO2', '10. Ultrasonic distance measurement using HC-SR04 sensor'),
            mkExp('e11', 'CO2', '11. Detect sound using microphone/piezo sensor & trigger LED'),
            mkExp('e12', 'CO2', '12. Display messages on a 16×2 LCD'),
            mkExp('e13', 'CO1', '13. Simulate a traffic light sequence using LEDs & code'),
            mkExp('e14', 'CO2', '14. Control motor speed & direction using L293D motor driver'),
            mkExp('e15', 'CO2', '15. Serial communication between Arduino and PC'),
            mkExp('e16', 'CO3', '16. Connect Arduino to internet & send sensor data to cloud')
          ]
        }
      ],
      project: {
        title: 'EC-510 Final Year Diploma Project (Click Edit Details)',
        domain: 'Embedded / IoT / VLSI / Power Electronics',
        guide: 'Faculty Guide Name',
        team: 'Your Name, Teammate(s)',
        dueDate: '2027-03-20',
        hours: 0,
        summary: 'V-Semester Project Work (EC-510 · 1.25 credits · 45 contact hrs · 100 marks · min 50% to pass). Click Edit Details to enter your project title, abstract & guide.',
        stack: ['Arduino / ESP32', 'Sensors / Relays', 'Verilog / Xilinx'],
        rubric: { spell1: '', spell2: '', logbook: '', record: '', seminar: '', viva: '' },
        phases: [
          { id: 'p1', title: 'I Spell — Abstract & Literature', status: 'active' },
          { id: 'p2', title: 'Block Diagram & Circuit Design', status: 'pending' },
          { id: 'p3', title: 'Simulation & Sourcing (BOM)', status: 'pending' },
          { id: 'p4', title: 'Hardware Build & Firmware', status: 'pending' },
          { id: 'p5', title: 'II Spell — Testing & Final Build', status: 'pending' },
          { id: 'p6', title: 'Log Book, Record, Seminar & Viva', status: 'pending' }
        ],
        tasks: [
          { id: uid(), title: 'Finalize problem statement & submit I Spell abstract (25M)', phase: 'p1', status: 'todo', priority: 'High', due: '' },
          { id: uid(), title: 'Start maintaining official Project Log Book (15M)', phase: 'p2', status: 'todo', priority: 'High', due: '' },
          { id: uid(), title: 'Simulate circuit in TinkerCAD / Wokwi / Xilinx & verify BOM', phase: 'p3', status: 'todo', priority: 'Medium', due: '' }
        ],
        bom: [
          { id: uid(), name: 'Arduino UNO / ESP32 Board (Sample)', qty: 1, unitCost: 450, status: 'Needed' },
          { id: uid(), name: 'Power Supply / 5V Regulator Module', qty: 1, unitCost: 180, status: 'Needed' }
        ],
        logs: [
          { id: uid(), date: '2026-12-08', note: 'Loaded official TG SBTET C-24 EC-510 rubric (100 marks, 50% min pass).' }
        ]
      },
      training: {
        orgName: 'Industry / Organization Name (Edit)',
        location: 'Hyderabad, Telangana',
        domain: 'Electronics / Telecom / Embedded / Automation',
        supervisor: '',
        facultyGuide: '',
        startDate: '',
        endDate: '',
        orgSigned: false,
        attendedDays: 0,
        totalDays: 144,
        weeksDone: Array(24).fill(false),
        mid1: midEmpty(),
        mid2: midEmpty(),
        internal: intEmpty(),
        see: { viva: '', demo: '' },
        objectives: objEmpty,
        notes: ''
      },
      calc: {
        tad: 68,
        entryType: 'regular',
        sgpas: ['', '', '', '', '', '']
      },
      schedule: [
        { id: uid(), day: 'Mon', time: '18:00', target: 'ec503', topic: 'Verilog HDL — Unit 5/6 (High SEE)', done: false },
        { id: uid(), day: 'Tue', time: '18:00', target: 'ec502', topic: 'Mobile & OFC — Unit 1/5 Concepts', done: false },
        { id: uid(), day: 'Wed', time: '18:00', target: 'ec504', topic: 'Power Electronics — SCR / PLC Ladder', done: false },
        { id: uid(), day: 'Thu', time: '18:00', target: 'ec507', topic: 'Verilog Lab Code + Viva Prep', done: false },
        { id: uid(), day: 'Fri', time: '18:00', target: 'cs505a', topic: 'Elective I Concept Deep Dive', done: false },
        { id: uid(), day: 'Sat', time: '10:00', target: 'project', topic: 'EC-510 Project Build & Log Book', done: false },
        { id: uid(), day: 'Sun', time: '11:00', target: 'ec501', topic: 'EC-501 Open Book Case Practice', done: false }
      ],
      doubts: [
        { id: uid(), target: 'ec503', type: 'Concept', text: 'Example: When should I use blocking (=) vs non-blocking (<=) assignments in Verilog always blocks?', resolved: false }
      ],
      customBooks: [],
      unitNotes: {},
      qaDone: {},
      fcProgress: {},
      pdfBookmarks: [],
      aiHistory: [],
      boost: { xp: 0, streak: 1, lastDay: '', dailyXp: 0, dailyGoal: 80, quizzesDone: 0, perfectQuizzes: 0, doubtsAsked: 0, cardsReviewed: 0, xpLog: {} }
    };
  }

  function loadState() {
    const raw = safeGet(STORAGE_KEY);
    if (!raw) return createDefaultState();
    try {
      const parsed = JSON.parse(raw);
      const def = createDefaultState();
      return {
        profile: { ...def.profile, ...(parsed.profile || {}) },
        subjects: Array.isArray(parsed.subjects) && parsed.subjects.length ? parsed.subjects : def.subjects,
        labs: Array.isArray(parsed.labs) && parsed.labs.length ? parsed.labs : def.labs,
        project: { ...def.project, ...(parsed.project || {}), rubric: { ...def.project.rubric, ...((parsed.project && parsed.project.rubric) || {}) } },
        training: {
          ...def.training, ...(parsed.training || {}),
          mid1: { ...def.training.mid1, ...((parsed.training && parsed.training.mid1) || {}) },
          mid2: { ...def.training.mid2, ...((parsed.training && parsed.training.mid2) || {}) },
          internal: { ...def.training.internal, ...((parsed.training && parsed.training.internal) || {}) },
          see: { ...def.training.see, ...((parsed.training && parsed.training.see) || {}) },
          objectives: { ...def.training.objectives, ...((parsed.training && parsed.training.objectives) || {}) },
          weeksDone: Array.isArray(parsed.training && parsed.training.weeksDone) && parsed.training.weeksDone.length === 24 ? parsed.training.weeksDone : def.training.weeksDone
        },
        calc: {
          ...def.calc, ...(parsed.calc || {}),
          sgpas: Array.isArray(parsed.calc && parsed.calc.sgpas) && parsed.calc.sgpas.length === 6 ? parsed.calc.sgpas : def.calc.sgpas
        },
        schedule: Array.isArray(parsed.schedule) ? parsed.schedule : def.schedule,
        doubts: Array.isArray(parsed.doubts) ? parsed.doubts : def.doubts,
        customBooks: Array.isArray(parsed.customBooks) ? parsed.customBooks : [],
        unitNotes: (parsed.unitNotes && typeof parsed.unitNotes === 'object') ? parsed.unitNotes : {},
        qaDone: (parsed.qaDone && typeof parsed.qaDone === 'object') ? parsed.qaDone : {},
        fcProgress: (parsed.fcProgress && typeof parsed.fcProgress === 'object') ? parsed.fcProgress : {},
        pdfBookmarks: Array.isArray(parsed.pdfBookmarks) ? parsed.pdfBookmarks : [],
        aiHistory: Array.isArray(parsed.aiHistory) ? parsed.aiHistory : [],
        boost: { ...def.boost, ...(parsed.boost || {}), xpLog: { ...((parsed.boost && parsed.boost.xpLog) || {}) } }
      };
    } catch (e) {
      return createDefaultState();
    }
  }

  let state = loadState();
  let activeTab = 'book';
  let taskFilter = 'all';
  let doubtFilter = 'open';

  // Timer state
  let timerDuration = 25 * 60;
  let timerRemaining = 25 * 60;
  let timerRunning = false;
  let timerInterval = null;
  let timerTarget = 'ec501';

  function saveState(silent = false) {
    const ok = safeSet(STORAGE_KEY, JSON.stringify(state));
    updateStoragePill(ok);
    if (!silent) {
      // light autosave
    }
  }

  function updateStoragePill(ok) {
    const dot = document.getElementById('storageDot');
    const txt = document.getElementById('storageText');
    if (ok && storageAvailable) {
      dot.className = 'dot-live';
      txt.textContent = 'Auto-saved in browser';
    } else {
      dot.className = 'dot-live dot-warn';
      txt.textContent = 'Session only · Use Backup JSON';
    }
  }

  let toastTimer = null;
  function showToast(msg) {
    const el = document.getElementById('toast');
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('show'), 2600);
  }

  // Stats helpers
  function subjectStats(s) {
    const total = s.units.length;
    if (!total) return { total: 0, overall: 0, conceptPct: 0, examPct: 0, doneUnits: 0 };
    let checks = 0, conceptChecks = 0, examChecks = 0, doneUnits = 0;
    s.units.forEach(u => {
      if (u.concept) { checks++; conceptChecks++; }
      if (u.quiz) { checks++; conceptChecks++; }
      if (u.notes) { checks++; examChecks++; }
      if (u.examQs) { checks++; examChecks++; }
      if (u.concept && u.notes && u.examQs && u.quiz) doneUnits++;
    });
    return {
      total,
      overall: Math.round((checks / (total * 4)) * 100),
      conceptPct: Math.round((conceptChecks / (total * 2)) * 100),
      examPct: Math.round((examChecks / (total * 2)) * 100),
      doneUnits
    };
  }

  function labStats(l) {
    const total = l.experiments.length;
    if (!total) return { total: 0, pct: 0, done: 0 };
    let checks = 0, done = 0;
    l.experiments.forEach(ex => {
      if (ex.prep) checks++;
      if (ex.performed) checks++;
      if (ex.record) checks++;
      if (ex.viva) checks++;
      if (ex.prep && ex.performed && ex.record && ex.viva) done++;
    });
    return { total, pct: Math.round((checks / (total * 4)) * 100), done };
  }

  function projectStats() {
    const phases = state.project.phases || [];
    const tasks = state.project.tasks || [];
    let pScore = 0;
    let pDone = 0;
    phases.forEach(p => {
      if (p.status === 'done') { pScore += 1; pDone++; }
      else if (p.status === 'active') pScore += 0.4;
    });
    const phasePct = phases.length ? (pScore / phases.length) * 100 : 0;
    const tDone = tasks.filter(t => t.status === 'done').length;
    const taskPct = tasks.length ? (tDone / tasks.length) * 100 : phasePct;
    const pct = Math.round(tasks.length ? (phasePct * 0.5 + taskPct * 0.5) : phasePct);
    const bomTotal = (state.project.bom || []).reduce((acc, b) => acc + (Number(b.qty) || 0) * (Number(b.unitCost) || 0), 0);
    return { pct, pDone, pTotal: phases.length, tDone, tTotal: tasks.length, bomTotal };
  }

  function activeSubjects() {
    const e1 = state.profile.elective1 || 'cs505a';
    const e2 = state.profile.elective2 || 'ec506a';
    const semF = (window.T4_CTX && window.T4_CTX.sem) ? Number(window.T4_CTX.sem) : 0;
    const br = (window.T4_CTX && window.T4_CTX.branch) ? window.T4_CTX.branch : 'EC';
    // v20.1 — EC used to fall through to raw state.subjects, which is the whole
    // app (all branches, 108 entries). Resolve EC through its own course map so
    // only EC courses reach the Book tab, the dashboards and the planners.
    if (window.t4GetBranchCourses) {
      const scoped = window.t4GetBranchCourses(br, semF === 6 ? 0 : semF);
      if (scoped && scoped.length) {
        // keep the elective-slot logic for the courses that actually use it
        return scoped.filter(s => {
          if (!s.slot || s.slot === 'core' || s.slot === 'custom') return true;
          if (s.slot === 'e1a') return e1 === 'cs505a';
          if (s.slot === 'e1b') return e1 === 'ec505b';
          if (s.slot === 'e2a') return e2 === 'ec506a';
          if (s.slot === 'e2b') return e2 === 'cs506b';
          return true;
        });
      }
    }
    return state.subjects.filter(s => {
      if (semF && semF <= 5 && (s.sem || 5) !== semF) return false;
      if (!s.slot || s.slot === 'core' || s.slot === 'custom') return true;
      if (s.slot === 'e1a') return e1 === 'cs505a';
      if (s.slot === 'e1b') return e1 === 'ec505b';
      if (s.slot === 'e2a') return e2 === 'ec506a';
      if (s.slot === 'e2b') return e2 === 'cs506b';
      return true;
    });
  }

  function courseMarksInfo(marks, isPractical) {
    const m = marks || {};
    const hasAny = [m.mid1, m.mid2, m.internal, m.see].some(v => v !== '' && v !== null && v !== undefined);
    const cie = (Number(m.mid1) || 0) + (Number(m.mid2) || 0) + (Number(m.internal) || 0);
    const seeEntered = m.see !== '' && m.see !== null && m.see !== undefined;
    const see = Number(m.see) || 0;
    const total = +(cie + see).toFixed(1);
    const minSee = isPractical ? 20 : 14;
    const seePass = !seeEntered ? null : (see >= minSee);
    let grade = '—', gp = 0;
    if (hasAny && seeEntered) {
      if (isPractical) {
        if (see < 20 || total < 50) { grade = 'E'; gp = 0; }
        else if (total >= 90) { grade = 'A+'; gp = 10; }
        else if (total >= 82.5) { grade = 'A'; gp = 9; }
        else if (total >= 75) { grade = 'B+'; gp = 8; }
        else if (total >= 67.5) { grade = 'B'; gp = 7; }
        else if (total >= 60) { grade = 'C+'; gp = 6; }
        else if (total >= 55) { grade = 'C'; gp = 5; }
        else { grade = 'D'; gp = 4; }
      } else {
        if (see < 14 || total < 35) { grade = 'E'; gp = 0; }
        else if (total >= 90) { grade = 'A+'; gp = 10; }
        else if (total >= 80) { grade = 'A'; gp = 9; }
        else if (total >= 70) { grade = 'B+'; gp = 8; }
        else if (total >= 60) { grade = 'B'; gp = 7; }
        else if (total >= 50) { grade = 'C+'; gp = 6; }
        else if (total >= 40) { grade = 'C'; gp = 5; }
        else { grade = 'D'; gp = 4; }
      }
    }
    return { hasAny, seeEntered, cie: +cie.toFixed(1), see, total, minSee, seePass, grade, gp };
  }

  function projectRubricTotal() {
    const r = state.project.rubric || {};
    const entered = PROJ_RUBRIC_ITEMS.some(it => r[it.id] !== '' && r[it.id] !== undefined);
    const total = +PROJ_RUBRIC_ITEMS.reduce((a, it) => a + (Number(r[it.id]) || 0), 0).toFixed(1);
    return { entered, total, passed: entered && total >= 50 };
  }

  function trainingStats() {
    const t = state.training || {};
    const mid1 = TRAINING_PARAMS.reduce((a, p) => a + (Number((t.mid1 || {})[p.id]) || 0), 0);
    const mid2 = TRAINING_PARAMS.reduce((a, p) => a + (Number((t.mid2 || {})[p.id]) || 0), 0);
    const intScore = TRAINING_INTERNAL_ITEMS.reduce((a, it) => a + (Number(((t.internal || {})[it.id] || {}).score) || 0), 0);
    const intDone = TRAINING_INTERNAL_ITEMS.filter(it => ((t.internal || {})[it.id] || {}).done).length;
    const seeScore = (Number((t.see || {}).viva) || 0) + (Number((t.see || {}).demo) || 0);
    const total = +(mid1 + mid2 + intScore + seeScore).toFixed(1);
    const weeks = (t.weeksDone || []).filter(Boolean).length;
    const objDone = TRAINING_OBJECTIVES.filter(o => (t.objectives || {})[o.id]).length;
    const totalDays = Math.max(1, Number(t.totalDays) || 144);
    const attDays = Math.max(0, Number(t.attendedDays) || 0);
    const attPct = +(Math.min(100, (attDays / totalDays) * 100)).toFixed(1);
    const pct = Math.round((weeks / 24) * 55 + (intDone / 5) * 30 + (objDone / 7) * 15);
    return { mid1, mid2, intScore, intDone, seeScore, total, weeks, objDone, attDays, totalDays, attPct, pct };
  }

  function computeVSemSGPA() {
    let crSum = 0, ptSum = 0, count = 0;
    activeSubjects().forEach(s => {
      const mi = courseMarksInfo(s.marks, false);
      if (mi.seeEntered) { crSum += 2.5; ptSum += mi.gp * 2.5; count++; }
    });
    state.labs.filter(l => !(window.T4_CTX && window.T4_CTX.sem && window.T4_CTX.sem<=5) || (l.sem||5)===Number(window.T4_CTX.sem)).forEach(l => {
      const mi = courseMarksInfo(l.marks, true);
      if (mi.seeEntered) { crSum += 1.25; ptSum += mi.gp * 1.25; count++; }
    });
    const pr = projectRubricTotal();
    if (pr.entered) {
      const t = pr.total;
      let gp = 0;
      if (t >= 90) gp = 10; else if (t >= 82.5) gp = 9; else if (t >= 75) gp = 8;
      else if (t >= 67.5) gp = 7; else if (t >= 60) gp = 6; else if (t >= 55) gp = 5;
      else if (t >= 50) gp = 4;
      crSum += 1.25; ptSum += gp * 1.25; count++;
    }
    return { sgpa: crSum ? +(ptSum / crSum).toFixed(2) : null, creditsCounted: +crSum.toFixed(2), coursesCounted: count };
  }

  function overallStats() {
    const act = activeSubjects();
    const subjPcts = act.map(s => subjectStats(s).overall);
    const theoryPct = subjPcts.length ? Math.round(subjPcts.reduce((a, b) => a + b, 0) / subjPcts.length) : 0;
    const labPcts = state.labs.map(l => labStats(l).pct);
    const labsPct = labPcts.length ? Math.round(labPcts.reduce((a, b) => a + b, 0) / labPcts.length) : 0;
    const proj = projectStats();
    const tr = trainingStats();
    const vSemPct = Math.round(theoryPct * 0.60 + labsPct * 0.25 + proj.pct * 0.15);
    const overall = state.profile.activeBatch === 'vi_sem' ? Math.round(tr.pct * 0.60 + vSemPct * 0.40) : vSemPct;
    const totalHours =
      state.subjects.reduce((a, s) => a + (Number(s.hours) || 0), 0) +
      state.labs.reduce((a, l) => a + (Number(l.hours) || 0), 0) +
      (Number(state.project.hours) || 0);
    const allPdfs = [...act, ...state.labs];
    const readyPdfs = allPdfs.filter(x => x.pdfStatus === 'ocr_ready' || x.pdfStatus === 'split').length;
    const uploadedPdfs = allPdfs.filter(x => x.pdfStatus !== 'none').length;
    const openDoubts = state.doubts.filter(d => !d.resolved).length;
    const vSgpa = computeVSemSGPA();
    return { theoryPct, labsPct, projPct: proj.pct, trainPct: tr.pct, vSemPct, overall, totalHours, readyPdfs, uploadedPdfs, totalPdfs: allPdfs.length, openDoubts, vSgpa };
  }

  function pdfBadge(statusId) {
    const f = PDF_STATUSES.find(p => p.id === statusId) || PDF_STATUSES[0];
    return `<span class="badge ${f.cls}">${escapeHtml(f.label)}</span>`;
  }

  function targetLabel(id) {
    if (id === 'project') return 'Final Year Project';
    const s = state.subjects.find(x => x.id === id);
    if (s) return s.name;
    const l = state.labs.find(x => x.id === id);
    if (l) return l.name;
    return 'General';
  }

  function targetColor(id) {
    if (id === 'project') return '#059669';
    const s = state.subjects.find(x => x.id === id);
    if (s) return s.color;
    const l = state.labs.find(x => x.id === id);
    if (l) return '#7c3aed';
    return '#2563eb';
  }

  function targetOptionsHtml(selected) {
    let html = '<optgroup label="V-Sem Theory Subjects (Active)">';
    activeSubjects().forEach(s => {
      html += `<option value="${escapeHtml(s.id)}" ${selected === s.id ? 'selected' : ''}>${escapeHtml(s.code)} — ${escapeHtml(s.name)}</option>`;
    });
    html += '</optgroup><optgroup label="Practical Labs">';
    state.labs.filter(l => !(window.T4_CTX && window.T4_CTX.sem && window.T4_CTX.sem<=5) || (l.sem||5)===Number(window.T4_CTX.sem)).forEach(l => {
      html += `<option value="${escapeHtml(l.id)}" ${selected === l.id ? 'selected' : ''}>${escapeHtml(l.code)} — ${escapeHtml(l.name)}</option>`;
    });
    html += '</optgroup><optgroup label="Project">';
    html += `<option value="project" ${selected === 'project' ? 'selected' : ''}>Final Year Project</option>`;
    html += '</optgroup>';
    return html;
  }

  // Tab navigation
  const TAB_META = {
    book: ['Built-in Study Book', 'All 3 Years (Sem I–VI) · 32 ECE Courses (192 Units) · 28 Diagrams · Visual Step-by-Step Math'],
    boost: ['Study Boost Hub', 'XP Levels, Streak, Achievement Badges, 192 Flip Flashcards, 144 MCQs & Cheat Sheet'],
    ai: ['Dual Study AI Tutor', 'Live Online AI (Gemini/Groq/OpenAI/OpenRouter/Ollama) + Instant Offline KB (192 Units & 34 Circulars)'],
    overview: ['Command Center', 'Telangana SBTET · All 3 Years (120 Credits) · 40 Branches · C-24 & C-26 Schemes'],
    subjects: ['Theory Subjects (Sem I–V)', 'All 32 ECE Courses (192 Units) + Multi-Branch Catalog · Use top bar to filter semester'],
    labs: ['Practical Labs (Sem I–V)', '19 Official C-24 Labs · 151 Step-by-Step Experiment & Viva Guides across Years 1–3'],
    project: ['Project Work · EC-510', '1.25 credits · 100 marks (50% min pass) · Official rubric, phases, tasks & BOM'],
    training: ['Industrial Training · EC-601', 'VI Semester · 24 Weeks · 20 Credits · 1000 Marks · 90% Min Attendance'],
    planner: ['Planner & Focus Timer', 'Pomodoro focus timer, hour distribution & weekly timetable'],
    doubts: ['Doubts & Viva Queue', 'Capture tough concepts & solve them directly with Dual Online + Offline AI'],
    circulars: ['TG SBTET Circulars & All Schemes', '34 Verified Notices (May 2024 – 01 Dec 2026) · C-26 to C-18 Comparator · All 40 Branches'],
    papers: ['Practice & Model Exam Papers', 'TG SBTET Mid-1, Mid-2 & SEE Papers (Sets A/B/C) · Timer · Visual Step-by-Step Answer Keys'],
    solvers: ['22 Visual Step-by-Step Solvers', 'Formatted Fractions, Roots & Equations — Maths, Circuits, Digital, Comm, 8051, ML & Attendance'],
    rules: ['C-24 Rules, Grading & CGPA', 'Official Preamble rules, attendance & CGPA calculators, blueprints & fees']
  };

  window.switchTab = function (tab) {
    activeTab = tab;
    document.querySelectorAll('.tab-panel').forEach(p => p.classList.toggle('active', p.id === 'tab-' + tab));
    document.querySelectorAll('.nav-btn').forEach(b => b.classList.toggle('active', b.dataset.tab === tab));
    const meta = TAB_META[tab] || ['Hub', ''];
    if (document.body.classList.contains('ts-simple-mode')) {
      document.getElementById('pageTitle').textContent = 'Topic Studio';
      document.getElementById('pageSub').textContent = '';
    } else {
      document.getElementById('pageTitle').textContent = meta[0];
      document.getElementById('pageSub').textContent = meta[1];
    }
    closeSidebar();
    renderAll();
  };

  function closeSidebar() {
    document.getElementById('sidebar').classList.remove('open');
    document.getElementById('sidebarOverlay').classList.remove('show');
  }

  // Theme
  function applyTheme() {
    const t = state.profile.theme === 'dark' ? 'dark' : 'light';
    document.documentElement.setAttribute('data-theme', t);
    const icon = document.getElementById('themeIcon');
    if (t === 'dark') {
      icon.innerHTML = '<circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/><line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/>';
    } else {
      icon.innerHTML = '<path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/>';
    }
  }

  // Modal helpers
  function openModal(title, bodyHtml, footHtml) {
    document.getElementById('modalTitle').textContent = title;
    document.getElementById('modalBody').innerHTML = bodyHtml;
    document.getElementById('modalFoot').innerHTML = footHtml;
    document.getElementById('modalBackdrop').classList.add('open');
  }
  function closeModal() {
    document.getElementById('modalBackdrop').classList.remove('open');
  }
  window.closeModal = closeModal;

  // Renderers
  function renderSidebarBadges() {
    const st = overallStats();
    document.getElementById('sidebarBranch').textContent = state.profile.pin
      ? `${state.profile.pin} · C-24 ECE` : (state.profile.branch || 'TG SBTET C-24 · ECE');
    document.getElementById('navOverallPct').textContent = `${st.overall}%`;
    document.getElementById('navSubjCount').textContent = `${activeSubjects().length}`;
    document.getElementById('navLabCount').textContent = `${state.labs.length}`;
    document.getElementById('navProjPct').textContent = `${st.projPct}%`;
    document.getElementById('navTrainPct').textContent = `${st.trainPct}%`;
    document.getElementById('navDoubtCount').textContent = `${st.openDoubts}`;
    document.getElementById('navSgpaBadge').textContent = st.vSgpa.sgpa !== null ? st.vSgpa.sgpa.toFixed(1) : 'C-24';
  }

  function renderOverview() {
    const st = overallStats();
    const act = activeSubjects();
    const proj = projectStats();
    const prub = projectRubricTotal();
    const tr = trainingStats();
    const totalUnits = act.reduce((a, s) => a + s.units.length, 0);
    const doneUnits = act.reduce((a, s) => a + subjectStats(s).doneUnits, 0);
    const totalExps = state.labs.reduce((a, l) => a + l.experiments.length, 0);
    const doneExps = state.labs.reduce((a, l) => a + labStats(l).done, 0);

    const e1Label = state.profile.elective1 === 'ec505b' ? 'EC-505(B) Signals & Systems' : 'CS-505(A) IoT';
    const e2Label = state.profile.elective2 === 'cs506b' ? 'CS-506(B) Machine Learning' : 'EC-506(A) Arduino';
    const bEl = document.getElementById('bannerElectiveSummary');
    if (bEl) {
      bEl.innerHTML = `Active Electives: <strong>${escapeHtml(e1Label)}</strong> &amp; <strong>${escapeHtml(e2Label)}</strong> · <strong>${totalUnits}</strong> theory units, <strong>${totalExps}</strong> lab experiments, <strong>EC-510</strong> (100M) &amp; <strong>EC-601</strong> (1000M). <strong>EC-501</strong> is an <strong>Open Book Exam</strong> (U5–U6 handouts issued 11-11-2026).`;
    }

    document.getElementById('kpiGrid').innerHTML = `
      <div class="kpi" style="--kpi-accent:var(--primary);--kpi-soft:var(--primary-soft);">
        <div class="kpi-top">
          <span>V-Sem Theory (${act.length})</span>
          <span class="kpi-icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/></svg></span>
        </div>
        <div class="kpi-val">${st.theoryPct}%</div>
        <div class="bar-track"><div class="bar-fill" style="width:${st.theoryPct}%;background:var(--primary);"></div></div>
        <div class="kpi-meta"><span>${doneUnits} / ${totalUnits} units mastered</span><span>15 credits</span></div>
      </div>

      <div class="kpi" style="--kpi-accent:var(--violet);--kpi-soft:var(--violet-soft);">
        <div class="kpi-top">
          <span>V-Sem Labs (${state.labs.length})</span>
          <span class="kpi-icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 3h6M10 3v6l-5 8.5A2 2 0 0 0 6.7 20h10.6a2 2 0 0 0 1.7-2.5L14 9V3"/></svg></span>
        </div>
        <div class="kpi-val">${st.labsPct}%</div>
        <div class="bar-track"><div class="bar-fill" style="width:${st.labsPct}%;background:var(--violet);"></div></div>
        <div class="kpi-meta"><span>${doneExps} / ${totalExps} exps complete</span><span>3.75 credits</span></div>
      </div>

      <div class="kpi" style="--kpi-accent:var(--emerald);--kpi-soft:var(--emerald-soft);">
        <div class="kpi-top">
          <span>Project · EC-510</span>
          <span class="kpi-icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polygon points="12 2 2 7 12 12 22 7 12 2"/><polyline points="2 17 12 22 22 17"/><polyline points="2 12 12 17 22 12"/></svg></span>
        </div>
        <div class="kpi-val">${proj.pct}%</div>
        <div class="bar-track"><div class="bar-fill" style="width:${proj.pct}%;background:var(--emerald);"></div></div>
        <div class="kpi-meta"><span>${prub.entered ? `${prub.total}/100 marks` : `${proj.pDone}/${proj.pTotal} phases`}</span><span>&#8377;${proj.bomTotal.toLocaleString('en-IN')}</span></div>
      </div>

      <div class="kpi" style="--kpi-accent:var(--teal);--kpi-soft:var(--teal-soft);">
        <div class="kpi-top">
          <span>VI-Sem Training · EC-601</span>
          <span class="kpi-icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="2" y="7" width="20" height="14" rx="2"/><path d="M16 7V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v2"/></svg></span>
        </div>
        <div class="kpi-val">${tr.weeks}<span style="font-size:14px;font-weight:600;color:var(--text-3);">/24 wk</span></div>
        <div class="bar-track"><div class="bar-fill" style="width:${tr.pct}%;background:var(--teal);"></div></div>
        <div class="kpi-meta"><span>${tr.total}/1000 marks · 20 cr</span><span>${st.totalHours.toFixed(1)}h logged</span></div>
      </div>
    `;

    document.getElementById('overviewSubjectsList').innerHTML = act.map(s => {
      const m = subjectStats(s);
      const mi = courseMarksInfo(s.marks, false);
      return `
        <div class="subj-row">
          <div class="subj-row-top">
            <div class="subj-row-name" data-on-click="jumpToSubject('${escapeHtml(s.id)}')">
              <span class="color-dot" style="background:${escapeHtml(s.color)};"></span>
              <span class="subject-code">${escapeHtml(s.code)}</span>
              <span>${escapeHtml(s.name)}</span>
              ${s.isOBE ? '<span class="badge badge-obe" style="font-size:10px;padding:1px 6px;">OBE</span>' : ''}
            </div>
            <div style="display:flex;align-items:center;gap:8px;">
              ${mi.hasAny ? `<span class="badge ${mi.seePass === false ? 'badge-rose' : 'badge-emerald'} mono" style="font-size:10.5px;">${mi.total}/100${mi.grade !== '—' ? ' · ' + mi.grade : ''}</span>` : `<span class="muted mono" style="font-size:10.5px;">${m.doneUnits}/${m.total}u</span>`}
              <span class="mono" style="font-size:12px;font-weight:700;min-width:34px;text-align:right;">${m.overall}%</span>
            </div>
          </div>
          <div class="dual-bars">
            <div>
              <div class="mini-bar-label"><span>Concept &amp; Quiz</span><span>${m.conceptPct}%</span></div>
              <div class="bar-track" style="height:5px;"><div class="bar-fill" style="width:${m.conceptPct}%;background:var(--teal);"></div></div>
            </div>
            <div>
              <div class="mini-bar-label"><span>Notes &amp; Exam Qs</span><span>${m.examPct}%</span></div>
              <div class="bar-track" style="height:5px;"><div class="bar-fill" style="width:${m.examPct}%;background:var(--amber);"></div></div>
            </div>
          </div>
        </div>
      `;
    }).join('');

    const circ = 326.7;
    document.getElementById('overallRingCircle').setAttribute('stroke-dashoffset', (circ - (circ * st.overall) / 100).toFixed(1));
    document.getElementById('overallRingPct').textContent = `${st.overall}%`;
    document.getElementById('overallLegend').innerHTML = `
      <div class="legend-item"><span class="legend-left"><span class="color-dot" style="background:var(--primary)"></span>Theory (15 cr)</span><strong class="mono">${st.theoryPct}%</strong></div>
      <div class="legend-item"><span class="legend-left"><span class="color-dot" style="background:var(--violet)"></span>Labs (3.75 cr)</span><strong class="mono">${st.labsPct}%</strong></div>
      <div class="legend-item"><span class="legend-left"><span class="color-dot" style="background:var(--emerald)"></span>EC-510 (1.25 cr)</span><strong class="mono">${st.projPct}%</strong></div>
      <div class="legend-item"><span class="legend-left"><span class="color-dot" style="background:var(--teal)"></span>EC-601 (20 cr)</span><strong class="mono">${st.trainPct}%</strong></div>
    `;

    const wrap = document.getElementById('examCountdownWrap');
    if (state.profile.examDate) {
      const diff = Math.ceil((new Date(state.profile.examDate + 'T00:00:00') - new Date()) / 86400000);
      wrap.innerHTML = diff >= 0 ? `<span class="badge badge-blue mono">${diff}d left</span>` : `<span class="badge badge-amber mono">Date passed</span>`;
    } else { wrap.innerHTML = ''; }

    document.getElementById('profileBranchInput').value = state.profile.branch || '';
    document.getElementById('profileExamDate').value = state.profile.examDate || '';
    document.getElementById('profilePinInput').value = state.profile.pin || '';
    document.getElementById('profileBatchSelect').value = state.profile.activeBatch || 'v_sem';
    document.getElementById('quickTimerTarget').innerHTML = targetOptionsHtml(timerTarget);

    document.getElementById('overviewLabsList').innerHTML = state.labs.filter(l => !(window.T4_CTX && window.T4_CTX.sem && window.T4_CTX.sem<=5) || (l.sem||5)===Number(window.T4_CTX.sem)).map(l => {
      const m = labStats(l);
      return `
        <div class="subj-row">
          <div class="subj-row-top">
            <span class="subj-row-name" data-on-click="jumpToLab('${escapeHtml(l.id)}')">
              <span class="subject-code">${escapeHtml(l.code)}</span>
              <span style="font-size:12.5px;">${escapeHtml(l.name)}</span>
            </span>
            <span class="mono" style="font-size:11.5px;font-weight:700;">${m.done}/${m.total}</span>
          </div>
          <div class="bar-track" style="height:6px;"><div class="bar-fill" style="width:${m.pct}%;background:var(--violet);"></div></div>
        </div>
      `;
    }).join('');

    const activePhase = state.project.phases.find(p => p.status === 'active') || state.project.phases.find(p => p.status === 'pending');
    const nextTasks = state.project.tasks.filter(t => t.status !== 'done').slice(0, 3);
    document.getElementById('overviewProjectBox').innerHTML = `
      <div style="font-weight:700;font-size:13.5px;margin-bottom:3px;">${escapeHtml(state.project.title)}</div>
      <div class="muted" style="margin-bottom:8px;">Phase: <strong style="color:var(--text);">${activePhase ? escapeHtml(activePhase.title) : 'All Complete!'}</strong> · Score: <strong class="mono">${prub.total}/100</strong></div>
      <div class="bar-track" style="height:7px;margin-bottom:10px;"><div class="bar-fill" style="width:${proj.pct}%;background:var(--emerald);"></div></div>
      ${nextTasks.length ? nextTasks.map(t => `
        <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;padding:5px 0;border-bottom:1px solid var(--border);font-size:12px;">
          <span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${escapeHtml(t.title)}</span>
          <span class="badge ${t.status === 'blocked' ? 'badge-rose' : t.status === 'doing' ? 'badge-blue' : 'badge-slate'}" style="font-size:10px;">${t.status === 'doing' ? 'Doing' : t.status === 'blocked' ? 'Blocked' : 'To Do'}</span>
        </div>
      `).join('') : '<div class="muted">No open project tasks!</div>'}
    `;

    document.getElementById('overviewTrainingBox').innerHTML = `
      <div style="font-weight:700;font-size:13.5px;margin-bottom:3px;">${escapeHtml(state.training.orgName || 'Organization Not Set')}</div>
      <div class="muted" style="margin-bottom:8px;">6 Months · 20 Credits · Min <strong>90%</strong> attendance · Min <strong>500/1000</strong> pass</div>
      <div class="mini-bar-label"><span>Weeks Completed</span><strong>${tr.weeks} / 24</strong></div>
      <div class="bar-track" style="height:7px;margin-bottom:8px;"><div class="bar-fill" style="width:${Math.round((tr.weeks/24)*100)}%;background:var(--teal);"></div></div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;font-size:11.5px;margin-top:8px;">
        <div style="background:var(--surface-2);border:1px solid var(--border);border-radius:6px;padding:6px 8px;">
          <div class="muted" style="font-size:10px;">Attendance</div>
          <strong class="mono" style="color:${tr.attPct >= 90 ? 'var(--emerald)' : 'var(--amber)'};">${tr.attPct}%</strong>
        </div>
        <div style="background:var(--surface-2);border:1px solid var(--border);border-radius:6px;padding:6px 8px;">
          <div class="muted" style="font-size:10px;">Marks Total</div>
          <strong class="mono">${tr.total} / 1000</strong>
        </div>
      </div>
      <div class="muted" style="margin-top:8px;font-size:11px;">Milestones: ${tr.intDone}/5 reports &amp; seminars · ${tr.objDone}/7 objectives</div>
    `;
  }

  window.jumpToSubject = function (id) {
    state.subjects.forEach(s => s.open = (s.id === id));
    saveState(true);
    switchTab('subjects');
  };
  window.jumpToLab = function (id) {
    state.labs.forEach(l => l.open = (l.id === id));
    saveState(true);
    switchTab('labs');
  };

  function checkSvg() {
    return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>';
  }

  function renderConfDots(subjId, unitId, val) {
    const cls = val <= 2 ? 'low' : val <= 3 ? 'mid' : 'high';
    let html = '<div class="conf-dots" title="Click to set confidence (1–5)">';
    for (let i = 1; i <= 5; i++) {
      html += `<button class="conf-dot ${i <= val ? 'on ' + cls : ''}" data-on-click="setUnitConf('${escapeHtml(subjId)}','${escapeHtml(unitId)}',${i})" aria-label="Confidence ${i}"></button>`;
    }
    html += '</div>';
    return html;
  }

  function renderSubjects() {
    const e1 = state.profile.elective1 || 'cs505a';
    const e2 = state.profile.elective2 || 'ec506a';
    document.getElementById('electiveBar').innerHTML = `
      <div class="elective-group">
        <span class="elective-label">Elective I:</span>
        <div class="seg-toggle">
          <button class="seg-btn ${e1 === 'cs505a' ? 'active' : ''}" data-on-click="setElective(1,'cs505a')">CS-505(A) IoT</button>
          <button class="seg-btn ${e1 === 'ec505b' ? 'active' : ''}" data-on-click="setElective(1,'ec505b')">EC-505(B) Signals &amp; Systems</button>
        </div>
      </div>
      <div class="elective-group">
        <span class="elective-label">Elective II:</span>
        <div class="seg-toggle">
          <button class="seg-btn ${e2 === 'ec506a' ? 'active' : ''}" data-on-click="setElective(2,'ec506a')">EC-506(A) Arduino</button>
          <button class="seg-btn ${e2 === 'cs506b' ? 'active' : ''}" data-on-click="setElective(2,'cs506b')">CS-506(B) Machine Learning</button>
        </div>
      </div>
      <span class="muted" style="font-size:11px;">Progress saved separately for all 4 electives</span>
    `;

    document.getElementById('subjectsContainer').innerHTML = activeSubjects().map(s => {
      const m = subjectStats(s);
      const mi = courseMarksInfo(s.marks, false);
      const mk = s.marks || { mid1: '', mid2: '', internal: '', see: '' };
      return `
        <div class="subject-card ${s.open ? 'open' : ''}" data-sid="${escapeHtml(s.id)}">
          <div class="subject-head" style="--accent:${escapeHtml(s.color)};" data-on-click="toggleSubjectOpen('${escapeHtml(s.id)}')">
            <div class="subject-head-left">
              <div class="subject-title-row">
                <span class="subject-code">${escapeHtml(s.code)}</span>
                <span class="subject-name">${escapeHtml(s.name)}</span>
                ${s.isOBE ? '<span class="badge badge-obe">Open Book Exam</span>' : ''}
                <span class="badge badge-slate mono">${s.credits || 2.5} cr · ${s.periods || 75}p</span>
                ${mi.seeEntered ? `<span class="badge ${mi.grade === 'E' ? 'badge-rose' : 'badge-emerald'} mono">${mi.total}/100 · ${mi.grade}</span>` : ''}
              </div>
              <div class="muted">
                ${m.doneUnits}/${m.total} units complete · Concept ${m.conceptPct}% · Exam Prep ${m.examPct}% · ${(Number(s.hours) || 0).toFixed(1)} hrs logged
                ${s.badgeNote ? ` · <strong style="color:var(--amber);">${escapeHtml(s.badgeNote)}</strong>` : ''}
              </div>
            </div>
            <div class="subject-head-right" data-on-click="event.stopPropagation()">
              <div style="width:110px;">
                <div class="mini-bar-label"><span>Mastery</span><strong>${m.overall}%</strong></div>
                <div class="bar-track" style="height:6px;"><div class="bar-fill" style="width:${m.overall}%;background:${escapeHtml(s.color)};"></div></div>
              </div>
              <button class="btn btn-sm" data-on-click="openEditSubjectModal('${escapeHtml(s.id)}')">Edit</button>
              <button class="btn btn-icon btn-sm chevron" data-on-click="toggleSubjectOpen('${escapeHtml(s.id)}')" aria-label="Expand">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="6 9 12 15 18 9"/></svg>
              </button>
            </div>
          </div>

          <div class="subject-body">
            <div class="marks-strip">
              <span style="font-weight:700;font-size:11px;color:var(--text-3);text-transform:uppercase;">CIE 60 + SEE 40:</span>
              <div class="mark-box"><label>Mid-1</label><input class="mark-inp" type="number" min="0" max="20" step="0.5" placeholder="—" value="${escapeHtml(mk.mid1)}" data-on-change="updateCourseMark('subject','${escapeHtml(s.id)}','mid1',this.value,20)"><span class="muted">/20</span></div>
              <div class="mark-box"><label>Mid-2</label><input class="mark-inp" type="number" min="0" max="20" step="0.5" placeholder="—" value="${escapeHtml(mk.mid2)}" data-on-change="updateCourseMark('subject','${escapeHtml(s.id)}','mid2',this.value,20)"><span class="muted">/20</span></div>
              <div class="mark-box"><label>Int</label><input class="mark-inp" type="number" min="0" max="20" step="0.5" placeholder="—" value="${escapeHtml(mk.internal)}" data-on-change="updateCourseMark('subject','${escapeHtml(s.id)}','internal',this.value,20)"><span class="muted">/20</span></div>
              <div class="mark-box"><label>SEE</label><input class="mark-inp" type="number" min="0" max="40" step="0.5" placeholder="—" value="${escapeHtml(mk.see)}" data-on-change="updateCourseMark('subject','${escapeHtml(s.id)}','see',this.value,40)"><span class="muted">/40</span></div>
              <span class="mono" style="font-weight:700;">CIE: ${mi.cie}/60 · Total: ${mi.hasAny ? mi.total : '—'}/100</span>
              ${mi.seeEntered ? `<span class="badge ${mi.seePass && mi.total >= 35 ? 'badge-emerald' : 'badge-rose'} mono">${mi.seePass ? 'SEE ≥14 ✓' : 'SEE <14!'} · Est. ${mi.grade}</span>` : `<span class="muted" style="font-size:11px;">Min SEE: 14 (or 35% of topper)</span>`}
            </div>

            <div class="subj-toolbar">
              <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;">
                <span class="part-tag part-m1">Mid-1: U1–U2</span>
                <span class="part-tag part-m2">Mid-2: U3–U4</span>
                <span class="part-tag part-see">SEE ★: U5–U6 (50%+ weight)</span>
              </div>
              <div style="display:flex;gap:6px;flex-wrap:wrap;">
                <button class="btn btn-sm" data-on-click="toggleAllTopics('${escapeHtml(s.id)}')">Toggle Topics</button>
                <button class="btn btn-sm btn-soft" data-on-click="copyStudyPrompt('${escapeHtml(s.id)}')">Ask Study AI ✦</button>
                <button class="btn btn-sm" data-on-click="addUnit('${escapeHtml(s.id)}')">+ Add Unit</button>
              </div>
            </div>

            <div class="unit-table-wrap">
              <table>
                <thead>
                  <tr>
                    <th style="width:46%;">Unit / Official Syllabus Topics</th>
                    <th class="center">Concept</th>
                    <th class="center">Notes</th>
                    <th class="center">Exam Qs</th>
                    <th class="center">Quiz</th>
                    <th class="center">Confidence</th>
                    <th class="center" style="width:42px;"></th>
                  </tr>
                </thead>
                <tbody>
                  ${s.units.map((u, uIdx) => {
                    const pCls = u.part === 'Mid-1' ? 'part-m1' : u.part === 'Mid-2' ? 'part-m2' : 'part-see';
                    return `
                    <tr>
                      <td>
                        <div style="display:flex;align-items:center;gap:4px;flex-wrap:wrap;margin-bottom:2px;">
                          ${u.part ? `<span class="part-tag ${pCls}">${escapeHtml(u.part)}</span>` : ''}
                          ${u.periods ? `<span class="muted mono" style="font-size:10.5px;">${u.periods}p</span>` : ''}
                          ${u.co ? `<span class="muted mono" style="font-size:10.5px;">· ${escapeHtml(u.co)}</span>` : ''}
                          ${u.topics ? `<button class="unit-mini-btn" data-on-click="toggleUnitTopics('${escapeHtml(s.id)}','${escapeHtml(u.id)}')">${u.showTopics ? 'Hide topics' : 'Topics'}</button>` : ''}
                          <button class="unit-mini-btn" style="background:var(--primary-soft);color:var(--primary);border-color:rgba(37,99,235,0.3);font-weight:700;" data-on-click="selectBookUnit('${escapeHtml(s.id)}',${uIdx})">📖 Read Book</button>
                          <button class="unit-mini-btn" data-on-click="copyUnitPrompt('${escapeHtml(s.id)}','${escapeHtml(u.id)}')">Teach me ↗</button>
                        </div>
                        <input class="inline-input" type="text" value="${escapeHtml(u.title)}"
                          data-on-change="renameUnit('${escapeHtml(s.id)}','${escapeHtml(u.id)}', this.value)">
                        ${u.showTopics && u.topics ? `<div class="unit-topics-row">${escapeHtml(u.topics)}</div>` : ''}
                      </td>
                      <td class="center"><button class="chk-btn ${u.concept ? 'checked' : ''}" style="--chk-color:var(--teal);" data-on-click="toggleUnitField('${escapeHtml(s.id)}','${escapeHtml(u.id)}','concept')">${checkSvg()}</button></td>
                      <td class="center"><button class="chk-btn ${u.notes ? 'checked' : ''}" style="--chk-color:var(--primary);" data-on-click="toggleUnitField('${escapeHtml(s.id)}','${escapeHtml(u.id)}','notes')">${checkSvg()}</button></td>
                      <td class="center"><button class="chk-btn ${u.examQs ? 'checked' : ''}" style="--chk-color:var(--amber);" data-on-click="toggleUnitField('${escapeHtml(s.id)}','${escapeHtml(u.id)}','examQs')">${checkSvg()}</button></td>
                      <td class="center"><button class="chk-btn ${u.quiz ? 'checked' : ''}" style="--chk-color:var(--emerald);" data-on-click="toggleUnitField('${escapeHtml(s.id)}','${escapeHtml(u.id)}','quiz')">${checkSvg()}</button></td>
                      <td class="center">${renderConfDots(s.id, u.id, u.confidence || 0)}</td>
                      <td class="center"><button class="btn btn-icon btn-sm" style="border:none;color:var(--text-3);" data-on-click="deleteUnit('${escapeHtml(s.id)}','${escapeHtml(u.id)}')" title="Remove unit">&times;</button></td>
                    </tr>`;
                  }).join('')}
                </tbody>
              </table>
            </div>

            ${(s.cos && s.cos.length) || (s.refs && s.refs.length) ? `
            <details class="syllabus-meta-box">
              <summary>Course Outcomes (CO1–CO6), Prerequisites &amp; Official Reference Books</summary>
              ${s.prereq ? `<p class="muted" style="margin-top:6px;"><strong>Prerequisite:</strong> ${escapeHtml(s.prereq)}</p>` : ''}
              ${s.cos && s.cos.length ? `<div class="co-list">${s.cos.map(c => {
                const pts = c.split(':');
                return `<div class="co-item"><strong>${escapeHtml(pts[0])}:</strong>${escapeHtml(pts.slice(1).join(':'))}</div>`;
              }).join('')}</div>` : ''}
              ${s.refs && s.refs.length ? `<div style="margin-top:10px;font-weight:650;font-size:11.5px;">Prescribed Reference Books:</div><ol class="ref-list">${s.refs.map(r => `<li>${escapeHtml(r)}</li>`).join('')}</ol>` : ''}
            </details>` : ''}

            <div class="subject-footer">
              <div>
                <label style="display:block;margin-bottom:4px;font-size:11.5px;">Key Formulas, Diagrams &amp; Personal Exam Notes</label>
                <textarea class="notes-area" placeholder="Write key equations, block diagrams, 3M/5M repeated questions, or OBE page markers..."
                  data-on-change="updateSubjectNotes('${escapeHtml(s.id)}', this.value)">${escapeHtml(s.notes || '')}</textarea>
              </div>
              <div style="display:flex;flex-direction:column;gap:6px;padding-top:20px;">
                <button class="btn btn-sm" data-on-click="quickAddHours('subject','${escapeHtml(s.id)}', 0.5)">+30m Study</button>
                <button class="btn btn-sm btn-danger" data-on-click="deleteSubject('${escapeHtml(s.id)}')">Delete</button>
              </div>
            </div>
          </div>
        </div>
      `;
    }).join('');
  }

  function renderLabs() {
    document.getElementById('labsContainer').innerHTML = state.labs.filter(l => !(window.T4_CTX && window.T4_CTX.sem && window.T4_CTX.sem<=5) || (l.sem||5)===Number(window.T4_CTX.sem)).map(l => {
      const m = labStats(l);
      const mi = courseMarksInfo(l.marks, true);
      const mk = l.marks || { mid1: '', mid2: '', internal: '', see: '' };
      return `
        <div class="subject-card ${l.open ? 'open' : ''}">
          <div class="subject-head" style="--accent:var(--violet);" data-on-click="toggleLabOpen('${escapeHtml(l.id)}')">
            <div class="subject-head-left">
              <div class="subject-title-row">
                <span class="subject-code">${escapeHtml(l.code)}</span>
                <span class="subject-name">${escapeHtml(l.name)}</span>
                <span class="badge badge-slate mono">${l.credits || 1.25} cr · ${l.periods || 45}p</span>
                ${mi.seeEntered ? `<span class="badge ${mi.grade === 'E' ? 'badge-rose' : 'badge-emerald'} mono">${mi.total}/100 · ${mi.grade}</span>` : ''}
              </div>
              <div class="muted">${m.done}/${m.total} experiments fully completed · ${(Number(l.hours) || 0).toFixed(1)} hrs logged${l.tools ? ` · Tools: ${escapeHtml(l.tools)}` : ''}</div>
            </div>
            <div class="subject-head-right" data-on-click="event.stopPropagation()">
              <div style="width:110px;">
                <div class="mini-bar-label"><span>Progress</span><strong>${m.pct}%</strong></div>
                <div class="bar-track" style="height:6px;"><div class="bar-fill" style="width:${m.pct}%;background:var(--violet);"></div></div>
              </div>
              <button class="btn btn-sm" data-on-click="openEditLabModal('${escapeHtml(l.id)}')">Edit</button>
              <button class="btn btn-icon btn-sm chevron" data-on-click="toggleLabOpen('${escapeHtml(l.id)}')" aria-label="Expand">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="6 9 12 15 18 9"/></svg>
              </button>
            </div>
          </div>
          <div class="subject-body">
            <div class="marks-strip">
              <span style="font-weight:700;font-size:11px;color:var(--text-3);text-transform:uppercase;">Lab Marks (CIE 60 + SEE 40 · 3 hrs):</span>
              <div class="mark-box"><label>Mid-1</label><input class="mark-inp" type="number" min="0" max="20" step="0.5" placeholder="—" value="${escapeHtml(mk.mid1)}" data-on-change="updateCourseMark('lab','${escapeHtml(l.id)}','mid1',this.value,20)"><span class="muted">/20</span></div>
              <div class="mark-box"><label>Mid-2</label><input class="mark-inp" type="number" min="0" max="20" step="0.5" placeholder="—" value="${escapeHtml(mk.mid2)}" data-on-change="updateCourseMark('lab','${escapeHtml(l.id)}','mid2',this.value,20)"><span class="muted">/20</span></div>
              <div class="mark-box"><label>Int</label><input class="mark-inp" type="number" min="0" max="20" step="0.5" placeholder="—" value="${escapeHtml(mk.internal)}" data-on-change="updateCourseMark('lab','${escapeHtml(l.id)}','internal',this.value,20)"><span class="muted">/20</span></div>
              <div class="mark-box"><label>SEE</label><input class="mark-inp" type="number" min="0" max="40" step="0.5" placeholder="—" value="${escapeHtml(mk.see)}" data-on-change="updateCourseMark('lab','${escapeHtml(l.id)}','see',this.value,40)"><span class="muted">/40</span></div>
              <span class="mono" style="font-weight:700;">Total: ${mi.hasAny ? mi.total : '—'}/100</span>
              ${mi.seeEntered ? `<span class="badge ${mi.seePass && mi.total >= 50 ? 'badge-emerald' : 'badge-rose'} mono">${mi.seePass ? 'SEE ≥20 ✓' : 'SEE <20!'} · Est. ${mi.grade}</span>` : `<span class="muted" style="font-size:11px;">Min SEE: 20 (or 50% of topper)</span>`}
            </div>
            <div class="subj-toolbar">
              <div class="muted" style="font-size:12px;">Click any experiment to rename · External + Internal 2-examiner SEE</div>
              <div style="display:flex;gap:6px;flex-wrap:wrap;">
                <button class="btn btn-sm btn-soft" data-on-click="copyLabPrompt('${escapeHtml(l.id)}')">Copy Lab Viva Prompt</button>
                <button class="btn btn-sm" data-on-click="addExperiment('${escapeHtml(l.id)}')">+ Add Experiment</button>
              </div>
            </div>
            <div class="unit-table-wrap">
              <table>
                <thead>
                  <tr>
                    <th style="width:52%;">Official C-24 Experiment</th>
                    <th class="center">Circuit / Code</th>
                    <th class="center">Performed</th>
                    <th class="center">Record</th>
                    <th class="center">Viva Ready</th>
                    <th class="center" style="width:42px;"></th>
                  </tr>
                </thead>
                <tbody>
                  ${l.experiments.map((ex, eIdx) => `
                    <tr>
                      <td style="display:flex;align-items:center;">
                        ${ex.co ? `<span class="exp-co-pill">${escapeHtml(ex.co)}</span>` : ''}
                        <input class="inline-input" type="text" value="${escapeHtml(ex.title)}" data-on-change="renameExperiment('${escapeHtml(l.id)}','${escapeHtml(ex.id)}', this.value)">
                        ${(LAB_GUIDES[l.id] && LAB_GUIDES[l.id][eIdx]) ? `<button class="unit-mini-btn" style="flex-shrink:0;margin-left:4px;background:var(--violet-soft);color:var(--violet);" data-on-click="openLabGuideModal('${escapeHtml(l.id)}',${eIdx})">Guide</button>` : ''}
                      </td>
                      <td class="center"><button class="chk-btn ${ex.prep ? 'checked' : ''}" style="--chk-color:var(--primary);" data-on-click="toggleExpField('${escapeHtml(l.id)}','${escapeHtml(ex.id)}','prep')">${checkSvg()}</button></td>
                      <td class="center"><button class="chk-btn ${ex.performed ? 'checked' : ''}" style="--chk-color:var(--teal);" data-on-click="toggleExpField('${escapeHtml(l.id)}','${escapeHtml(ex.id)}','performed')">${checkSvg()}</button></td>
                      <td class="center"><button class="chk-btn ${ex.record ? 'checked' : ''}" style="--chk-color:var(--amber);" data-on-click="toggleExpField('${escapeHtml(l.id)}','${escapeHtml(ex.id)}','record')">${checkSvg()}</button></td>
                      <td class="center"><button class="chk-btn ${ex.viva ? 'checked' : ''}" style="--chk-color:var(--violet);" data-on-click="toggleExpField('${escapeHtml(l.id)}','${escapeHtml(ex.id)}','viva')">${checkSvg()}</button></td>
                      <td class="center"><button class="btn btn-icon btn-sm" style="border:none;color:var(--text-3);" data-on-click="deleteExperiment('${escapeHtml(l.id)}','${escapeHtml(ex.id)}')" title="Remove">&times;</button></td>
                    </tr>
                  `).join('')}
                </tbody>
              </table>
            </div>
            <div class="subject-footer">
              <div>
                <label style="display:block;margin-bottom:4px;font-size:11.5px;">Apparatus, Pinouts, Simulation Tips &amp; Expected Viva Q&amp;A</label>
                <textarea class="notes-area" placeholder="CRO settings, Verilog testbench notes, MOC3011/LM335 pinouts, Arduino sketch notes..."
                  data-on-change="updateLabNotes('${escapeHtml(l.id)}', this.value)">${escapeHtml(l.notes || '')}</textarea>
              </div>
              <div style="display:flex;flex-direction:column;gap:6px;padding-top:20px;">
                <button class="btn btn-sm" data-on-click="quickAddHours('lab','${escapeHtml(l.id)}', 1)">+1h Lab</button>
                <button class="btn btn-sm btn-danger" data-on-click="deleteLab('${escapeHtml(l.id)}')">Delete</button>
              </div>
            </div>
          </div>
        </div>
      `;
    }).join('');
  }

  function renderProject() {
    const p = state.project;
    const ps = projectStats();
    document.getElementById('projectHeaderCard').innerHTML = `
      <div style="display:flex;align-items:flex-start;justify-content:space-between;gap:14px;flex-wrap:wrap;">
        <div style="flex:1;min-width:250px;">
          <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:6px;">
            <span class="badge badge-emerald">${escapeHtml(p.domain || 'Engineering Project')}</span>
            ${p.dueDate ? `<span class="badge badge-blue mono">Due: ${escapeHtml(p.dueDate)}</span>` : ''}
            <span class="badge badge-slate mono">${(Number(p.hours) || 0).toFixed(1)} hrs logged</span>
          </div>
          <h2 style="font-size:19px;font-weight:800;letter-spacing:-0.02em;margin-bottom:6px;">${escapeHtml(p.title)}</h2>
          <p style="font-size:13px;color:var(--text-2);max-width:740px;">${escapeHtml(p.summary)}</p>
          <div style="display:flex;gap:18px;flex-wrap:wrap;margin-top:10px;font-size:12px;color:var(--text-3);">
            <span><strong>Guide:</strong> ${escapeHtml(p.guide || '—')}</span>
            <span><strong>Team:</strong> ${escapeHtml(p.team || '—')}</span>
          </div>
          <div class="tag-list">
            ${(p.stack || []).map(t => `<span class="tag-chip">${escapeHtml(t)}</span>`).join('')}
          </div>
        </div>
        <div style="display:flex;flex-direction:column;align-items:flex-end;gap:10px;min-width:170px;">
          <div style="text-align:right;">
            <div class="mono" style="font-size:28px;font-weight:800;color:var(--emerald);line-height:1;">${ps.pct}%</div>
            <div class="muted">Overall Project Progress</div>
          </div>
          <div style="display:flex;gap:6px;">
            <button class="btn btn-sm" data-on-click="quickAddHours('project','project', 1)">+1h Work</button>
            <button class="btn btn-primary btn-sm" data-on-click="openEditProjectModal()">Edit Details</button>
          </div>
        </div>
      </div>
    `;

    const pr = projectRubricTotal();
    const rb = document.getElementById('projRubricTotalBadge');
    rb.textContent = `${pr.total} / 100${pr.entered ? (pr.passed ? ' · PASS ✓' : ' · <50 FAIL') : ''}`;
    rb.className = `badge mono ${!pr.entered ? 'badge-blue' : pr.passed ? 'badge-emerald' : 'badge-rose'}`;
    const rObj = p.rubric || {};
    document.getElementById('projRubricGrid').innerHTML = PROJ_RUBRIC_ITEMS.map(it => `
      <div class="rubric-card">
        <div class="rc-title">${escapeHtml(it.label)}</div>
        <div class="rc-row">
          <input type="number" min="0" max="${it.max}" step="0.5" placeholder="0" class="mono" style="font-weight:700;width:72px;padding:5px 8px;"
            value="${escapeHtml(rObj[it.id] ?? '')}" data-on-change="updateProjRubric('${it.id}', this.value, ${it.max})">
          <span class="muted mono">/ ${it.max}</span>
        </div>
      </div>
    `).join('');

    // Phases
    document.getElementById('projectPhaseBadge').textContent = `${ps.pDone} / ${ps.pTotal} Done`;
    document.getElementById('projectPhasesGrid').innerHTML = p.phases.map((ph, idx) => {
      const icon = ph.status === 'done' ? '&#10003;' : ph.status === 'active' ? '&#9679;' : '&#9675;';
      const lbl = ph.status === 'done' ? 'Done' : ph.status === 'active' ? 'Active' : 'Pending';
      return `
        <div class="phase-step ${ph.status}" data-on-click="cyclePhase('${escapeHtml(ph.id)}')">
          <div class="phase-num"><span>PHASE 0${idx + 1}</span><span>${icon} ${lbl}</span></div>
          <div class="phase-title">${escapeHtml(ph.title)}</div>
        </div>
      `;
    }).join('');

    // Task filters
    const filters = [
      { id: 'all', label: `All (${p.tasks.length})` },
      { id: 'todo', label: `To Do (${p.tasks.filter(t => t.status === 'todo').length})` },
      { id: 'doing', label: `In Progress (${p.tasks.filter(t => t.status === 'doing').length})` },
      { id: 'blocked', label: `Blocked (${p.tasks.filter(t => t.status === 'blocked').length})` },
      { id: 'done', label: `Done (${p.tasks.filter(t => t.status === 'done').length})` }
    ];
    document.getElementById('taskFilterBar').innerHTML = filters.map(f =>
      `<button class="pill-btn ${taskFilter === f.id ? 'active' : ''}" data-on-click="setTaskFilter('${f.id}')">${escapeHtml(f.label)}</button>`
    ).join('');

    const visibleTasks = taskFilter === 'all' ? p.tasks : p.tasks.filter(t => t.status === taskFilter);
    document.getElementById('projectTasksWrap').innerHTML = visibleTasks.length ? `
      <table>
        <thead>
          <tr>
            <th>Task</th>
            <th>Phase</th>
            <th>Priority</th>
            <th>Status</th>
            <th style="width:36px;"></th>
          </tr>
        </thead>
        <tbody>
          ${visibleTasks.map(t => {
            const phIdx = p.phases.findIndex(x => x.id === t.phase);
            const priCls = t.priority === 'High' ? 'badge-rose' : t.priority === 'Medium' ? 'badge-amber' : 'badge-slate';
            return `
              <tr>
                <td>
                  <div style="font-weight:550;${t.status === 'done' ? 'text-decoration:line-through;opacity:0.6;' : ''}">${escapeHtml(t.title)}</div>
                  ${t.due ? `<div class="muted mono" style="font-size:10.5px;">Due ${escapeHtml(t.due)}</div>` : ''}
                </td>
                <td><span class="badge badge-slate mono">P0${phIdx >= 0 ? phIdx + 1 : 1}</span></td>
                <td><span class="badge ${priCls}">${escapeHtml(t.priority)}</span></td>
                <td>
                  <select style="width:auto;padding:4px 7px;font-size:11.5px;" data-on-change="updateTaskStatus('${escapeHtml(t.id)}', this.value)">
                    <option value="todo" ${t.status === 'todo' ? 'selected' : ''}>To Do</option>
                    <option value="doing" ${t.status === 'doing' ? 'selected' : ''}>In Progress</option>
                    <option value="blocked" ${t.status === 'blocked' ? 'selected' : ''}>Blocked</option>
                    <option value="done" ${t.status === 'done' ? 'selected' : ''}>Done</option>
                  </select>
                </td>
                <td><button class="btn btn-icon btn-sm" style="border:none;color:var(--text-3);" data-on-click="deleteTask('${escapeHtml(t.id)}')">&times;</button></td>
              </tr>
            `;
          }).join('')}
        </tbody>
      </table>
    ` : '<div class="muted" style="padding:18px 0;text-align:center;">No tasks in this filter. Click "+ Add Task" to add one.</div>';

    // Logs
    document.getElementById('projectLogsWrap').innerHTML = (p.logs && p.logs.length) ? p.logs.map(lg => `
      <div class="log-item">
        <div style="display:flex;justify-content:space-between;align-items:center;">
          <span class="mono" style="font-size:11px;font-weight:700;color:var(--primary);">${escapeHtml(lg.date)}</span>
          <button class="btn btn-icon btn-sm" style="border:none;color:var(--text-3);width:22px;height:22px;" data-on-click="deleteLog('${escapeHtml(lg.id)}')">&times;</button>
        </div>
        <div style="font-size:12.5px;color:var(--text-2);margin-top:2px;">${escapeHtml(lg.note)}</div>
      </div>
    `).join('') : '<div class="muted">No review logs yet.</div>';

    // BOM
    document.getElementById('bomTotalBadge').textContent = `Total: ₹${ps.bomTotal.toLocaleString('en-IN')}`;
    document.getElementById('projectBomWrap').innerHTML = (p.bom && p.bom.length) ? `
      <table>
        <thead>
          <tr>
            <th>Component / Module / Tool</th>
            <th class="center">Qty</th>
            <th class="center">Unit Cost (&#8377;)</th>
            <th class="center">Subtotal (&#8377;)</th>
            <th class="center">Status</th>
            <th style="width:36px;"></th>
          </tr>
        </thead>
        <tbody>
          ${p.bom.map(b => {
            const sub = (Number(b.qty) || 0) * (Number(b.unitCost) || 0);
            return `
              <tr>
                <td style="font-weight:550;">${escapeHtml(b.name)}</td>
                <td class="center mono">${Number(b.qty) || 0}</td>
                <td class="center mono">&#8377;${(Number(b.unitCost) || 0).toLocaleString('en-IN')}</td>
                <td class="center mono" style="font-weight:700;">&#8377;${sub.toLocaleString('en-IN')}</td>
                <td class="center">
                  <select style="width:auto;padding:4px 7px;font-size:11.5px;" data-on-change="updateBomStatus('${escapeHtml(b.id)}', this.value)">
                    <option value="Needed" ${b.status === 'Needed' ? 'selected' : ''}>Needed</option>
                    <option value="Ordered" ${b.status === 'Ordered' ? 'selected' : ''}>Ordered</option>
                    <option value="Received" ${b.status === 'Received' ? 'selected' : ''}>Received</option>
                    <option value="Lab Stock" ${b.status === 'Lab Stock' ? 'selected' : ''}>Lab Stock</option>
                  </select>
                </td>
                <td><button class="btn btn-icon btn-sm" style="border:none;color:var(--text-3);" data-on-click="deleteBom('${escapeHtml(b.id)}')">&times;</button></td>
              </tr>
            `;
          }).join('')}
        </tbody>
      </table>
    ` : '<div class="muted" style="padding:14px 0;text-align:center;">No components listed yet.</div>';
  }

  function renderPlanner() {
    document.getElementById('fullTimerTarget').innerHTML = targetOptionsHtml(timerTarget);
    const items = [
      ...activeSubjects().map(s => ({ label: `${s.code} · ${s.name}`, hours: Number(s.hours) || 0, color: s.color })),
      ...state.labs.map(l => ({ label: `${l.code} · ${l.name}`, hours: Number(l.hours) || 0, color: '#7c3aed' })),
      { label: 'Final Year Project', hours: Number(state.project.hours) || 0, color: '#059669' }
    ];
    const total = items.reduce((a, x) => a + x.hours, 0);
    const maxH = Math.max(1, ...items.map(x => x.hours));
    document.getElementById('totalHoursSub').textContent = `Total logged: ${total.toFixed(1)} hrs`;

    document.getElementById('hoursDistWrap').innerHTML = items.map(it => `
      <div style="margin-bottom:8px;">
        <div class="mini-bar-label">
          <span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;max-width:78%;color:var(--text-2);font-family:var(--font-sans);font-size:12px;">${escapeHtml(it.label)}</span>
          <strong style="color:var(--text);">${it.hours.toFixed(1)}h</strong>
        </div>
        <div class="bar-track" style="height:6px;"><div class="bar-fill" style="width:${Math.round((it.hours / maxH) * 100)}%;background:${escapeHtml(it.color)};"></div></div>
      </div>
    `).join('');

    const jsDay = new Date().getDay();
    const todayName = DAYS[(jsDay + 6) % 7];

    document.getElementById('weekGrid').innerHTML = DAYS.map(d => {
      const blocks = state.schedule.filter(b => b.day === d).sort((a, b) => (a.time || '').localeCompare(b.time || ''));
      return `
        <div class="day-col">
          <div class="day-head ${d === todayName ? 'today' : ''}">
            <span>${d}${d === todayName ? ' · Today' : ''}</span>
            <span class="mono muted" style="font-size:10.5px;">${blocks.length}</span>
          </div>
          ${blocks.map(b => `
            <div class="block-card ${b.done ? 'done' : ''}" style="--b-color:${escapeHtml(targetColor(b.target))};">
              <div class="block-time">
                <span>${escapeHtml(b.time || '')}</span>
                <span style="display:flex;gap:4px;">
                  <button style="border:none;background:none;cursor:pointer;color:var(--emerald);font-size:12px;padding:0;" data-on-click="toggleBlock('${escapeHtml(b.id)}')" title="Toggle done">${b.done ? '&#8634;' : '&#10003;'}</button>
                  <button style="border:none;background:none;cursor:pointer;color:var(--text-3);font-size:13px;padding:0;" data-on-click="deleteBlock('${escapeHtml(b.id)}')" title="Remove">&times;</button>
                </span>
              </div>
              <div style="font-weight:650;line-height:1.25;">${escapeHtml(b.topic)}</div>
              <div style="font-size:10.5px;color:var(--text-3);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${escapeHtml(targetLabel(b.target))}</div>
            </div>
          `).join('')}
        </div>
      `;
    }).join('');
  }

  function renderDoubts() {
    const openCount = state.doubts.filter(d => !d.resolved).length;
    const resCount = state.doubts.filter(d => d.resolved).length;
    document.getElementById('doubtFilterBar').innerHTML = [
      { id: 'open', label: `Open (${openCount})` },
      { id: 'resolved', label: `Resolved (${resCount})` },
      { id: 'all', label: `All (${state.doubts.length})` }
    ].map(f => `<button class="pill-btn ${doubtFilter === f.id ? 'active' : ''}" data-on-click="setDoubtFilter('${f.id}')">${f.label}</button>`).join('');

    const list = state.doubts.filter(d => doubtFilter === 'all' ? true : doubtFilter === 'open' ? !d.resolved : d.resolved);
    document.getElementById('doubtsListWrap').innerHTML = list.length ? list.map(d => `
      <div class="doubt-item ${d.resolved ? 'resolved' : ''}">
        <div style="display:flex;gap:10px;align-items:flex-start;flex:1;">
          <button class="chk-btn ${d.resolved ? 'checked' : ''}" style="--chk-color:var(--emerald);margin-top:2px;flex-shrink:0;" data-on-click="toggleDoubt('${escapeHtml(d.id)}')">${checkSvg()}</button>
          <div>
            <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:4px;">
              <span class="badge badge-blue">${escapeHtml(targetLabel(d.target))}</span>
              <span class="badge ${d.type === 'Viva' ? 'badge-violet' : d.type === 'Numerical' ? 'badge-amber' : 'badge-teal'}">${escapeHtml(d.type)}</span>
            </div>
            <div class="doubt-text" style="font-size:13px;">${escapeHtml(d.text)}</div>
          </div>
        </div>
        <button class="btn btn-icon btn-sm" style="border:none;color:var(--text-3);" data-on-click="deleteDoubt('${escapeHtml(d.id)}')">&times;</button>
      </div>
    `).join('') : '<div class="muted" style="padding:22px 0;text-align:center;">No items here. Add tough concepts, derivations, or viva questions anytime!</div>';
  }

  function renderTraining() {
    const t = state.training;
    const st = trainingStats();
    const milestones = { 8: 'Report 1', 9: 'Sem-I', 10: 'Sem-I', 12: 'Mid-I Q1', 18: 'Report 2', 24: 'SEE Viva' };

    document.getElementById('trainingContainer').innerHTML = `
      <div class="card">
        <div style="display:flex;align-items:flex-start;justify-content:space-between;gap:14px;flex-wrap:wrap;">
          <div style="flex:1;min-width:260px;">
            <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:6px;">
              <span class="badge badge-teal">VI Semester · EC-601</span>
              <span class="badge badge-blue mono">20 Credits · 24 Weeks</span>
              <span class="badge ${st.total >= 500 ? 'badge-emerald' : 'badge-amber'} mono">Min Pass: 500 / 1000 (50%)</span>
              <span class="badge ${st.attPct >= 90 ? 'badge-emerald' : 'badge-rose'} mono">Min Attendance: 90%</span>
            </div>
            <h2 style="font-size:19px;font-weight:800;margin-bottom:4px;">${escapeHtml(t.orgName || 'Industrial Training Organization')}</h2>
            <p class="muted" style="font-size:12.5px;">${escapeHtml(t.domain || 'ECE Industry')} · ${escapeHtml(t.location || 'Telangana')}${t.startDate ? ` · Start: <span class="mono">${escapeHtml(t.startDate)}</span>` : ''}${t.supervisor ? ` · Supervisor: <strong>${escapeHtml(t.supervisor)}</strong>` : ''}</p>
            <div style="margin-top:8px;">
              <label style="display:inline-flex;align-items:center;gap:6px;font-size:12px;cursor:pointer;">
                <input type="checkbox" ${t.orgSigned ? 'checked' : ''} data-on-change="updateTrainingField('orgSigned', this.checked)" style="width:auto;">
                Project report signed by Organizational Representative
              </label>
            </div>
          </div>
          <div style="text-align:right;min-width:190px;">
            <div class="calc-big" style="color:${st.total >= 500 ? 'var(--emerald)' : 'var(--primary)'};">${st.total}<span style="font-size:15px;color:var(--text-3);"> / 1000</span></div>
            <div class="muted" style="margin-bottom:8px;">Mid-I ${st.mid1} + Mid-II ${st.mid2} + Int ${st.intScore} + SEE ${st.seeScore}</div>
            <button class="btn btn-primary btn-sm" data-on-click="openEditTrainingModal()">Edit Organization Details</button>
          </div>
        </div>
      </div>

      <div class="grid-2 gap-top">
        <div class="card">
          <div class="card-header">
            <div>
              <div class="card-title">90% Mandatory Attendance Tracker</div>
              <div class="card-sub">Failing candidates must repeat training at own cost (no stipend)</div>
            </div>
            <span class="badge ${st.attPct >= 90 ? 'badge-emerald' : 'badge-rose'} mono">${st.attPct}%</span>
          </div>
          <div class="form-row">
            <div class="form-group" style="margin:0;">
              <label>Days Attended</label>
              <input type="number" min="0" max="200" value="${escapeHtml(t.attendedDays)}" data-on-change="__updateTrainingNum('attendedDays',0,0,this.value)">
            </div>
            <div class="form-group" style="margin:0;">
              <label>Total Working Days (6 mo)</label>
              <input type="number" min="1" max="200" value="${escapeHtml(t.totalDays)}" data-on-change="__updateTrainingNum('totalDays',1,144,this.value)">
            </div>
          </div>
          <div class="bar-track" style="height:10px;margin-top:12px;">
            <div class="bar-fill" style="width:${st.attPct}%;background:${st.attPct >= 90 ? 'var(--emerald)' : 'var(--rose)'};"></div>
          </div>
          <div class="muted" style="margin-top:6px;font-size:11.5px;">
            Required for 90%: <strong class="mono">${Math.ceil(st.totalDays * 0.9)}</strong> days · Remaining: <strong class="mono">${Math.max(0, Math.ceil(st.totalDays * 0.9) - st.attDays)}</strong> days
          </div>
        </div>

        <div class="card">
          <div class="card-header">
            <div>
              <div class="card-title">Syllabus Objectives Checklist (EC-601)</div>
              <div class="card-sub">Document these in your final report &amp; viva</div>
            </div>
            <span class="badge badge-teal mono">${st.objDone} / 7</span>
          </div>
          ${TRAINING_OBJECTIVES.map(o => `
            <label style="display:flex;align-items:flex-start;gap:8px;padding:4px 0;font-size:12px;cursor:pointer;color:var(--text-2);">
              <input type="checkbox" style="width:auto;margin-top:2px;" ${(t.objectives || {})[o.id] ? 'checked' : ''} data-on-change="toggleTrainingObj('${o.id}')">
              <span>${escapeHtml(o.text)}</span>
            </label>
          `).join('')}
        </div>
      </div>

      <div class="card gap-top">
        <div class="card-header">
          <div>
            <div class="card-title">24-Week Training Timeline</div>
            <div class="card-sub">Click weeks as you finish them · Dashed border = official evaluation milestone</div>
          </div>
          <span class="badge badge-emerald mono">${st.weeks} / 24 Weeks</span>
        </div>
        <div class="weeks-grid">
          ${Array.from({ length: 24 }, (_, i) => {
            const w = i + 1;
            const done = !!(t.weeksDone && t.weeksDone[i]);
            const ms = milestones[w];
            return `<button class="week-pill ${done ? 'done' : ''} ${ms ? 'milestone' : ''}" data-on-click="toggleTrainingWeek(${i})">
              <span class="wnum">W${w}${done ? ' ✓' : ''}</span>
              <span class="wtag">${ms ? escapeHtml(ms) : 'Training'}</span>
            </button>`;
          }).join('')}
        </div>
      </div>

      <div class="card gap-top">
        <div class="card-header">
          <div>
            <div class="card-title">A. Industry Assessment — 600 Marks (Mid-I: 300 + Mid-II: 300)</div>
            <div class="card-sub">Assessed quarterly by Industry Supervisor on 10 official parameters</div>
          </div>
          <span class="badge badge-blue mono">${st.mid1 + st.mid2} / 600</span>
        </div>
        <div class="unit-table-wrap">
          <table>
            <thead>
              <tr><th style="width:52%;">S.No · Learning Parameter</th><th class="center">Max Each</th><th class="center">Mid-I (Q1)</th><th class="center">Mid-II (Q2)</th></tr>
            </thead>
            <tbody>
              ${TRAINING_PARAMS.map((p, i) => `
                <tr>
                  <td><span class="muted mono" style="margin-right:6px;">${i + 1}.</span>${escapeHtml(p.name)}</td>
                  <td class="center mono muted">${p.max}</td>
                  <td class="center"><input class="mark-inp" style="width:58px !important;" type="number" min="0" max="${p.max}" placeholder="—" value="${escapeHtml((t.mid1 || {})[p.id] ?? '')}" data-on-change="updateTrainingParam('mid1','${p.id}',this.value,${p.max})"></td>
                  <td class="center"><input class="mark-inp" style="width:58px !important;" type="number" min="0" max="${p.max}" placeholder="—" value="${escapeHtml((t.mid2 || {})[p.id] ?? '')}" data-on-change="updateTrainingParam('mid2','${p.id}',this.value,${p.max})"></td>
                </tr>
              `).join('')}
              <tr style="font-weight:800;background:var(--surface-2);">
                <td>Subtotal</td><td class="center mono">300</td>
                <td class="center mono">${st.mid1} / 300</td>
                <td class="center mono">${st.mid2} / 300</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <div class="grid-2 gap-top">
        <div class="card">
          <div class="card-header">
            <div>
              <div class="card-title">B. Institutional Internal — 300 Marks</div>
              <div class="card-sub">Reports, Seminars &amp; Log Book evaluated at institute</div>
            </div>
            <span class="badge badge-violet mono">${st.intScore} / 300</span>
          </div>
          <div class="unit-table-wrap">
            <table>
              <thead><tr><th>Criteria</th><th>Timing</th><th class="center">Done</th><th class="center">Marks</th></tr></thead>
              <tbody>
                ${TRAINING_INTERNAL_ITEMS.map(it => {
                  const row = (t.internal || {})[it.id] || { score: '', done: false };
                  return `<tr>
                    <td style="font-weight:600;">${escapeHtml(it.name)}</td>
                    <td class="muted" style="font-size:11.5px;">${escapeHtml(it.timing)}</td>
                    <td class="center"><button class="chk-btn ${row.done ? 'checked' : ''}" style="--chk-color:var(--emerald);" data-on-click="toggleTrainingIntDone('${it.id}')">${checkSvg()}</button></td>
                    <td class="center"><input class="mark-inp" type="number" min="0" max="${it.max}" placeholder="—" value="${escapeHtml(row.score ?? '')}" data-on-change="updateTrainingIntScore('${it.id}',this.value,${it.max})"> <span class="muted mono">/${it.max}</span></td>
                  </tr>`;
                }).join('')}
              </tbody>
            </table>
          </div>
        </div>

        <div class="card">
          <div class="card-header">
            <div>
              <div class="card-title">C. Semester End Exam (SEE) — 100 Marks</div>
              <div class="card-sub">After 24 wks · 3-member panel average (Internal + External/Industry + HOD)</div>
            </div>
            <span class="badge badge-emerald mono">${st.seeScore} / 100</span>
          </div>
          <div class="rubric-grid" style="margin-bottom:14px;">
            <div class="rubric-card">
              <div class="rc-title">1. Viva-Voce</div>
              <div class="rc-row">
                <input type="number" min="0" max="50" step="0.5" placeholder="0" class="mono" style="width:72px;font-weight:700;"
                  value="${escapeHtml((t.see || {}).viva ?? '')}" data-on-change="updateTrainingSee('viva',this.value)">
                <span class="muted mono">/ 50</span>
              </div>
            </div>
            <div class="rubric-card">
              <div class="rc-title">2. Presentation / Demo of Skills</div>
              <div class="rc-row">
                <input type="number" min="0" max="50" step="0.5" placeholder="0" class="mono" style="width:72px;font-weight:700;"
                  value="${escapeHtml((t.see || {}).demo ?? '')}" data-on-change="updateTrainingSee('demo',this.value)">
                <span class="muted mono">/ 50</span>
              </div>
            </div>
          </div>
          <label style="display:block;font-size:11.5px;margin-bottom:4px;">Training Observations &amp; Weekly Log Notes</label>
          <textarea class="notes-area" style="min-height:110px;" placeholder="Record department rotations, automated tools/software, circuits & takeaways for your 1st/2nd report..."
            data-on-change="updateTrainingField('notes', this.value)">${escapeHtml(t.notes || '')}</textarea>
        </div>
      </div>
    `;
  }

  function renderRules() {
    const c = state.calc;
    const tad = Math.max(0, Math.min(90, Number(c.tad) || 0));
    const attPct = +((tad / 90) * 100).toFixed(2);
    let attStatus = 'DETAINED (<65%)', attCls = 'badge-rose', attNote = `Short of condonation (58.5d) by ${(58.5 - tad).toFixed(1)} days. Must seek re-admission next term.`;
    if (attPct >= 75) {
      attStatus = 'ELIGIBLE — REGULAR (≥75%)'; attCls = 'badge-emerald';
      attNote = 'Direct Hall Ticket eligible after exam fee payment & mandatory online teacher feedback.';
    } else if (attPct >= 65) {
      attStatus = 'CONDONATION (65%–<75%)'; attCls = 'badge-amber';
      attNote = `Medical grounds only! Needs Principal online approval + medical certificate + ₹600 fee. Need ${(67.5 - tad).toFixed(1)} more days for 75%.`;
    }

    const isLat = c.entryType === 'lateral';
    const startIdx = isLat ? 2 : 0;
    const enteredSems = [];
    for (let i = startIdx; i < 6; i++) {
      const v = c.sgpas[i];
      if (v !== '' && v !== null && v !== undefined && !isNaN(Number(v))) enteredSems.push(Number(v));
    }
    const cgpa = enteredSems.length ? +(enteredSems.reduce((a, b) => a + b, 0) / enteredSems.length).toFixed(2) : null;
    const eqPct = cgpa !== null ? +(Math.max(0, (cgpa - 0.5) * 10)).toFixed(2) : null;
    let divText = 'Enter SGPAs above', divCls = 'badge-slate';
    if (cgpa !== null) {
      if (cgpa >= 8.0) { divText = 'First Class with Distinction'; divCls = 'badge-emerald'; }
      else if (cgpa >= 6.5) { divText = 'First Class'; divCls = 'badge-blue'; }
      else if (cgpa >= 4.0) { divText = 'Second Class'; divCls = 'badge-amber'; }
      else { divText = 'Pass (with 120 cr)'; divCls = 'badge-slate'; }
    }
    const vSgpa = computeVSemSGPA();

    const pdfRows = [
      ...activeSubjects().map(s => ({ kind: 'subject', id: s.id, code: s.code, name: s.name, pdfStatus: s.pdfStatus, pdfFile: s.pdfFile })),
      ...state.labs.map(l => ({ kind: 'lab', id: l.id, code: l.code, name: l.name, pdfStatus: l.pdfStatus, pdfFile: l.pdfFile }))
    ];
    const readyPdfs = pdfRows.filter(r => r.pdfStatus === 'ocr_ready' || r.pdfStatus === 'split').length;

    const officialLinks = [
      ['SBTET Telangana Portal', 'sbtet.telangana.gov.in'],
      ['C-24 Official Preamble PDF', 'sbtet.telangana.gov.in/Downloads/Syllabus/C24/C-24%20Preamble.pdf'],
      ['Nov 2026 Exam Notification PDF', 'sbtet.telangana.gov.in/downloads/Circular/End%20Exam%20Notification%20NOV-2026%20Merged.pdf'],
      ['ECE V-Sem Syllabus PDF (99 pp.)', 'aits-hyd.edu.in/diploma-syllabus/C-24-SYLLABUS/electronics-communication/ECE-V-SEM-min.pdf'],
      ['ECE VI-Sem EC-601 PDF', 'asrahyd.ac.in/assets/pdf/syllabus/C24_EC_VI%20SEM.pdf'],
      ['Previous Year Papers (Unofficial)', 'sbtetonline.com']
    ];

    document.getElementById('rulesContainer').innerHTML = `
      <div class="grid-2">
        <div class="card">
          <div class="card-header">
            <div>
              <div class="card-title">Biometric Attendance Calculator</div>
              <div class="card-sub">Official formula: <span class="mono">(TAD / 90) × 100</span></div>
            </div>
            <span class="badge ${attCls}">${attStatus}</span>
          </div>
          <div style="display:flex;align-items:center;gap:18px;flex-wrap:wrap;margin-bottom:10px;">
            <div>
              <label style="display:block;font-size:11.5px;margin-bottom:4px;">Total Attended Days (TAD / 90)</label>
              <input type="number" min="0" max="90" step="0.5" value="${escapeHtml(tad)}" class="mono" style="width:120px;font-size:18px;font-weight:800;" data-on-change="updateCalcTad(this.value)">
            </div>
            <div>
              <div class="calc-big" style="color:${attPct >= 75 ? 'var(--emerald)' : attPct >= 65 ? 'var(--amber)' : 'var(--rose)'};">${attPct}%</div>
              <div class="muted" style="font-size:11px;">Min 67.5d = 75% · Min 58.5d = 65%</div>
            </div>
          </div>
          <div class="bar-track" style="height:10px;margin-bottom:8px;">
            <div class="bar-fill" style="width:${Math.min(100, attPct)}%;background:${attPct >= 75 ? 'var(--emerald)' : attPct >= 65 ? 'var(--amber)' : 'var(--rose)'};"></div>
          </div>
          <p style="font-size:12px;color:var(--text-2);margin-bottom:8px;">${attNote}</p>
          <div class="muted" style="font-size:11px;border-top:1px solid var(--border);padding-top:8px;">
            <strong>Aadhaar Biometric Rule:</strong> Mon–Sat (7 × 50 min periods). Punched twice daily — <strong>≥6 hr gap = Full Day</strong> · <strong>≥3 hr gap = Half Day</strong>. Re-admission: within 15 days of classwork start (counted from Day 1).
          </div>
        </div>

        <div class="card">
          <div class="card-header">
            <div>
              <div class="card-title">CGPA &amp; Percentage Calculator</div>
              <div class="card-sub">Formula: <span class="mono">Equivalent % = (CGPA − 0.5) × 10</span></div>
            </div>
            <div class="seg-toggle">
              <button class="seg-btn ${!isLat ? 'active' : ''}" data-on-click="setEntryType('regular')">Regular (6)</button>
              <button class="seg-btn ${isLat ? 'active' : ''}" data-on-click="setEntryType('lateral')">Lateral (4)</button>
            </div>
          </div>
          <div class="sgpa-grid" style="margin-bottom:12px;">
            ${[1,2,3,4,5,6].map((sn, i) => `
              <div style="opacity:${isLat && i < 2 ? '0.4' : '1'};">
                <label style="display:block;font-size:10.5px;margin-bottom:2px;">Sem ${sn} (20cr)</label>
                <input type="number" min="0" max="10" step="0.01" placeholder="${isLat && i < 2 ? 'Exempt' : '0.00'}" ${isLat && i < 2 ? 'disabled' : ''}
                  class="mono" style="font-weight:700;padding:5px 7px;" value="${escapeHtml(c.sgpas[i] ?? '')}" data-on-change="updateCalcSgpa(${i}, this.value)">
              </div>
            `).join('')}
          </div>
          <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;padding:10px 12px;background:var(--surface-2);border:1px solid var(--border);border-radius:var(--radius-sm);">
            <div>
              <div class="muted" style="font-size:10.5px;">OVERALL CGPA (${enteredSems.length} sem${enteredSems.length===1?'':'s'})</div>
              <div class="calc-big" style="font-size:26px;">${cgpa !== null ? cgpa.toFixed(2) : '—'} <span style="font-size:14px;color:var(--text-3);">${eqPct !== null ? `(${eqPct}%)` : ''}</span></div>
            </div>
            <div style="text-align:right;">
              <span class="badge ${divCls}" style="margin-bottom:6px;display:inline-block;">${divText}</span><br>
              <button class="btn btn-sm btn-soft" data-on-click="syncSem56Sgpa()">Sync V &amp; VI from Marks</button>
            </div>
          </div>
          <div class="muted" style="font-size:11px;margin-top:8px;">
            Live V-Sem Estimate: <strong class="mono">${vSgpa.sgpa !== null ? `${vSgpa.sgpa} SGPA (${vSgpa.creditsCounted}/20 cr entered)` : 'Enter SEE marks on Theory/Labs tabs'}</strong> · Required: <strong>120 / 120 credits</strong> (Max 6 yrs regular / 4 yrs lateral).
          </div>
        </div>
      </div>

      <div class="grid-2 gap-top">
        <div class="card">
          <div class="card-header">
            <div>
              <div class="card-title">Official C-24 Hybrid Grading System</div>
              <div class="card-sub">Hybrid cut-off = <span class="mono">min(Absolute, Relative Top k/8)</span></div>
            </div>
            <span class="badge badge-blue">Preamble</span>
          </div>
          <div class="unit-table-wrap">
            <table>
              <thead><tr><th class="center">Grade</th><th class="center">GP</th><th>Theory (Abs)</th><th>Practical / Drg</th><th>Relative</th></tr></thead>
              <tbody>
                <tr><td class="center mono"><strong>A+</strong></td><td class="center mono">10</td><td>&gt; 90%</td><td>&gt; 90%</td><td>Top 1/8</td></tr>
                <tr><td class="center mono"><strong>A</strong></td><td class="center mono">9</td><td>&gt; 80% – &lt; 90%</td><td>&gt; 82.5% – &lt; 90%</td><td>Top 2/8</td></tr>
                <tr><td class="center mono"><strong>B+</strong></td><td class="center mono">8</td><td>&gt; 70% – &lt; 80%</td><td>&gt; 75% – &lt; 82.5%</td><td>Top 3/8</td></tr>
                <tr><td class="center mono"><strong>B</strong></td><td class="center mono">7</td><td>&gt; 60% – &lt; 70%</td><td>&gt; 67.5% – &lt; 75%</td><td>Top 4/8</td></tr>
                <tr><td class="center mono"><strong>C+</strong></td><td class="center mono">6</td><td>&gt; 50% – &lt; 60%</td><td>&gt; 60% – &lt; 67.5%</td><td>Top 5/8</td></tr>
                <tr><td class="center mono"><strong>C</strong></td><td class="center mono">5</td><td>&gt; 40% – &lt; 50%</td><td>&gt; 55% – &lt; 60%</td><td>Top 6/8</td></tr>
                <tr><td class="center mono"><strong>D</strong></td><td class="center mono">4</td><td>&gt; 35% – &lt; 40%</td><td>&gt; 50% – &lt; 55%</td><td>Top 7/8</td></tr>
                <tr><td class="center mono"><strong>E</strong></td><td class="center mono">0</td><td colspan="3">Fail (Rest of candidates)</td></tr>
              </tbody>
            </table>
          </div>
          <p class="muted" style="font-size:11.5px;margin-top:8px;line-height:1.45;">
            <strong>Pass Rule:</strong> Total ≥ D-Hybrid minimum <strong>AND</strong> <span class="mono">(SEE / SEE Topper) × 100</span> ≥ <strong>35%</strong> (Theory) or <strong>50%</strong> (Practical). Backlogs are graded <strong>D (4 GP)</strong> or <strong>F</strong>.
          </p>
        </div>

        <div class="card">
          <div class="card-header">
            <div>
              <div class="card-title">CIE / SEE Blueprint &amp; Open Book Rule</div>
              <div class="card-sub">Every theory course: CIE 60 + SEE 40 = 100 marks</div>
            </div>
            <span class="badge badge-obe">EC-501 OBE</span>
          </div>
          <div style="font-size:12px;line-height:1.55;color:var(--text-2);">
            <p style="margin-bottom:8px;"><strong>Internals (20M):</strong> Slip Test-1 (<strong>5</strong>) + Slip Test-2 (<strong>5</strong>) + Assignments (<strong>5</strong>) + Seminar / Quiz / GD / Paper (<strong>5</strong>).</p>
            <p style="margin-bottom:8px;"><strong>Mid-I (U1–U2) &amp; Mid-II (U3–U4) — 1 hr, 20M each:</strong><br>
              Part-A: <span class="mono">4×1=4M</span> (R) · Part-B: <span class="mono">2×3=6M</span> (U, choice) · Part-C: <span class="mono">2×5=10M</span> (A, choice).</p>
            <p style="margin-bottom:8px;"><strong>SEE — 2 hrs, 40M (20M from U5–U6 + 20M overall):</strong><br>
              Part-A: <span class="mono">8×1=8M</span> (Q1–Q8) · Part-B: <span class="mono">4×3=12M</span> (Q9–Q12 choice) · Part-C: <span class="mono">4×5=20M</span> (Q13–Q16 choice).</p>
            <div style="padding:9px 11px;background:rgba(234,88,12,0.08);border:1px solid rgba(234,88,12,0.24);border-radius:8px;margin-top:8px;">
              <strong>Open Book Exam (EC-501):</strong> Carry any <strong>2 prescribed reference books</strong>. Understanding &amp; Application questions only. Check SBTET circular <strong>11-11-2026</strong> for official Unit-5 &amp; Unit-6 handouts!
            </div>
            <p style="margin-top:10px;"><strong>SWAYAM / NPTEL MOOCs:</strong> Up to <strong>20% (16.6 cr)</strong> transferable (2.5 cr/course). <strong>Minor Diploma:</strong> <strong>15 extra credits</strong> from another branch (CS, AI, ES, CPS, EE).</p>
          </div>
        </div>
      </div>

      <div class="grid-2 gap-top">
        <div class="card">
          <div class="card-header">
            <div>
              <div class="card-title">Fee Schedule (Ref: Nov 2026 Notification)</div>
              <div class="card-sub">Verify latest circular before paying online</div>
            </div>
          </div>
          <div class="unit-table-wrap">
            <table>
              <thead><tr><th>Fee Item</th><th class="center">V Sem</th><th class="center">VI Sem (EC-601)</th></tr></thead>
              <tbody>
                <tr><td>Regular Exam Fee</td><td class="center mono"><strong>₹650</strong></td><td class="center mono"><strong>₹1,250</strong> <span class="muted">(incl. ₹600 cert)</span></td></tr>
                <tr><td>Late Fee Penalty</td><td class="center mono">+₹400</td><td class="center mono">+₹400</td></tr>
                <tr><td>Attendance Condonation</td><td class="center mono">₹600</td><td class="center muted">N/A (90% req.)</td></tr>
                <tr><td>Tatkal Scheme (total)</td><td class="center mono">₹3,000</td><td class="center mono">₹3,600</td></tr>
              </tbody>
            </table>
          </div>
          <div class="muted" style="font-size:11.5px;margin-top:10px;">
            <strong>Mandatory:</strong> Complete online Student Teacher Feedback to download Hall Ticket.<br>
            <strong>Helpdesk:</strong> <span class="mono">08031404549</span> · <span class="mono">sbtet-helpdesk@telangana.gov.in</span> (10:30 AM – 5:00 PM) · Legacy: <span class="mono">040-23222192</span>.<br>
            <strong>Discrepancies:</strong> Represent within <strong>1 month</strong> of result release.
          </div>
        </div>

        <div class="card">
          <div class="card-header">
            <div>
              <div class="card-title">Verified Official Source Paths</div>
              <div class="card-sub">Click any path to copy full HTTPS link for your browser</div>
            </div>
          </div>
          <div style="display:flex;flex-direction:column;gap:8px;">
            ${officialLinks.map(([lbl, u]) => `
              <div>
                <div style="font-size:11.5px;font-weight:650;margin-bottom:2px;">${escapeHtml(lbl)}</div>
                <button class="url-chip" data-on-click="copyHttpsPath('${escapeHtml(u)}')">${escapeHtml(u)}</button>
              </div>
            `).join('')}
          </div>
        </div>
      </div>

      <details class="card gap-top" style="padding:14px 18px;">
        <summary style="cursor:pointer;font-weight:700;font-size:13.5px;">Optional: Personal Notes / Handouts Drive PDF Checklist (${readyPdfs}/${pdfRows.length} Ready)</summary>
        <p class="muted" style="margin:8px 0 12px;font-size:12px;">No textbooks are required — the official C-24 syllabus is already loaded. If you later upload EC-501 handouts or class notes to Google Drive, track them here (keep PDFs &lt;100 MB with OCR).</p>
        <div class="unit-table-wrap">
          <table>
            <thead><tr><th>Course</th><th>Drive PDF Filename</th><th>Status</th></tr></thead>
            <tbody>
              ${pdfRows.map(r => `
                <tr>
                  <td><span class="subject-code">${escapeHtml(r.code)}</span> <span style="font-weight:600;margin-left:4px;">${escapeHtml(r.name)}</span></td>
                  <td><input class="inline-input mono" style="font-size:12px;" type="text" placeholder="e.g. ${escapeHtml(r.code)}.pdf" value="${escapeHtml(r.pdfFile || '')}" data-on-change="updatePdfFilename('${r.kind}','${escapeHtml(r.id)}', this.value)"></td>
                  <td><select style="width:auto;padding:4px 8px;font-size:12px;" data-on-change="${r.kind === 'subject' ? 'updateSubjectPdf' : 'updateLabPdf'}('${escapeHtml(r.id)}', this.value)">${PDF_STATUSES.map(p => `<option value="${p.id}" ${r.pdfStatus === p.id ? 'selected' : ''}>${escapeHtml(p.label)}</option>`).join('')}</select></td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </details>
    `;
  }

  function renderAll() {
    applyTheme();
    renderSidebarBadges();
    renderBoostPill();
    if (activeTab === 'book') renderBook();
    if (activeTab === 'boost') renderBoost();
    if (activeTab === 'ai') renderAiFeeds();
    if (activeTab === 'overview') renderOverview();
    if (activeTab === 'subjects') renderSubjects();
    if (activeTab === 'labs') renderLabs();
    if (activeTab === 'project') renderProject();
    if (activeTab === 'training') renderTraining();
    if (activeTab === 'planner') renderPlanner();
    if (activeTab === 'doubts') renderDoubts();
    if (activeTab === 'rules') renderRules();
    updateTimerDisplay();
  }

  // ==================== MUTATIONS ====================
  window.toggleSubjectOpen = function (id) {
    const s = state.subjects.find(x => x.id === id);
    if (s) { s.open = !s.open; saveState(true); renderSubjects(); }
  };
  window.toggleUnitField = function (sid, uidVal, field) {
    const s = state.subjects.find(x => x.id === sid);
    const u = s && s.units.find(x => x.id === uidVal);
    if (u) { u[field] = !u[field]; saveState(); renderAll(); }
  };
  window.setUnitConf = function (sid, uidVal, val) {
    const s = state.subjects.find(x => x.id === sid);
    const u = s && s.units.find(x => x.id === uidVal);
    if (u) { u.confidence = (u.confidence === val) ? 0 : val; saveState(); if (activeTab === 'book') renderBook(); else renderSubjects(); }
  };
  window.renameUnit = function (sid, uidVal, val) {
    const s = state.subjects.find(x => x.id === sid);
    const u = s && s.units.find(x => x.id === uidVal);
    if (u && val.trim()) { u.title = val.trim(); saveState(); showToast('Unit renamed'); }
  };
  window.addUnit = function (sid) {
    const s = state.subjects.find(x => x.id === sid);
    if (s) {
      s.units.push({ id: uid(), title: `Unit ${s.units.length + 1}: New Topic`, concept: false, notes: false, examQs: false, quiz: false, confidence: 0 });
      saveState(); renderAll(); showToast('Unit added');
    }
  };
  window.deleteUnit = function (sid, uidVal) {
    const s = state.subjects.find(x => x.id === sid);
    if (s) {
      s.units = s.units.filter(x => x.id !== uidVal);
      saveState(); renderAll(); showToast('Unit removed');
    }
  };
  window.updateSubjectNotes = function (sid, val) {
    const s = state.subjects.find(x => x.id === sid);
    if (s) { s.notes = val; saveState(); showToast('Notes saved'); }
  };
  window.updateSubjectPdf = function (sid, val) {
    const s = state.subjects.find(x => x.id === sid);
    if (s) { s.pdfStatus = val; saveState(); renderAll(); showToast('PDF status updated'); }
  };
  window.updateLabPdf = function (lid, val) {
    const l = state.labs.find(x => x.id === lid);
    if (l) { l.pdfStatus = val; saveState(); renderAll(); showToast('Lab manual status updated'); }
  };
  window.updatePdfFilename = function (kind, id, val) {
    const arr = kind === 'subject' ? state.subjects : state.labs;
    const item = arr.find(x => x.id === id);
    if (item) { item.pdfFile = val.trim(); saveState(); showToast('Filename saved'); }
  };
  window.quickAddHours = function (kind, id, hrs) {
    if (kind === 'project') state.project.hours = +(Number(state.project.hours || 0) + hrs).toFixed(2);
    else if (kind === 'subject') {
      const s = state.subjects.find(x => x.id === id);
      if (s) s.hours = +(Number(s.hours || 0) + hrs).toFixed(2);
    } else if (kind === 'lab') {
      const l = state.labs.find(x => x.id === id);
      if (l) l.hours = +(Number(l.hours || 0) + hrs).toFixed(2);
    }
    saveState(); renderAll(); showToast(`Logged +${hrs} hr`);
  };
  window.deleteSubject = function (sid) {
    const s = state.subjects.find(x => x.id === sid);
    if (!s) return;
    openModal('Delete Subject', `<p>Remove <strong>${escapeHtml(s.name)}</strong> and all its units?</p>`, `
      <button class="btn" data-on-click="closeModal()">Cancel</button>
      <button class="btn btn-danger" data-on-click="confirmDeleteSubject('${escapeHtml(sid)}')">Delete</button>
    `);
  };
  window.confirmDeleteSubject = function (sid) {
    state.subjects = state.subjects.filter(x => x.id !== sid);
    saveState(); closeModal(); renderAll(); showToast('Subject deleted');
  };

  window.openEditSubjectModal = function (sid) {
    const s = state.subjects.find(x => x.id === sid);
    if (!s) return;
    openModal('Edit Subject', `
      <div class="form-row">
        <div class="form-group"><label>Subject Code</label><input type="text" id="esCode" value="${escapeHtml(s.code)}"></div>
        <div class="form-group"><label>Accent Color</label>
          <select id="esColor">
            ${SUBJECT_COLORS.map((c, i) => `<option value="${c}" ${s.color === c ? 'selected' : ''}>Color ${i + 1} (${c})</option>`).join('')}
          </select>
        </div>
      </div>
      <div class="form-group"><label>Subject Name</label><input type="text" id="esName" value="${escapeHtml(s.name)}"></div>
      <div class="form-row">
        <div class="form-group"><label>Drive PDF Filename</label><input type="text" id="esFile" value="${escapeHtml(s.pdfFile || '')}" placeholder="e.g. Microcontrollers.pdf"></div>
        <div class="form-group"><label>Hours Logged</label><input type="number" step="0.5" min="0" id="esHours" value="${Number(s.hours) || 0}"></div>
      </div>
    `, `
      <button class="btn" data-on-click="closeModal()">Cancel</button>
      <button class="btn btn-primary" data-on-click="saveSubjectEdit('${escapeHtml(sid)}')">Save Changes</button>
    `);
  };
  window.saveSubjectEdit = function (sid) {
    const s = state.subjects.find(x => x.id === sid);
    if (!s) return;
    s.code = document.getElementById('esCode').value.trim() || s.code;
    s.name = document.getElementById('esName').value.trim() || s.name;
    s.color = document.getElementById('esColor').value;
    s.pdfFile = document.getElementById('esFile').value.trim();
    s.hours = Math.max(0, Number(document.getElementById('esHours').value) || 0);
    saveState(); closeModal(); renderAll(); showToast('Subject updated');
  };

  // Labs
  window.toggleLabOpen = function (id) {
    const l = state.labs.find(x => x.id === id);
    if (l) { l.open = !l.open; saveState(true); renderLabs(); }
  };
  window.toggleExpField = function (lid, eid, field) {
    const l = state.labs.find(x => x.id === lid);
    const ex = l && l.experiments.find(x => x.id === eid);
    if (ex) { ex[field] = !ex[field]; saveState(); renderAll(); }
  };
  window.renameExperiment = function (lid, eid, val) {
    const l = state.labs.find(x => x.id === lid);
    const ex = l && l.experiments.find(x => x.id === eid);
    if (ex && val.trim()) { ex.title = val.trim(); saveState(); showToast('Experiment renamed'); }
  };
  window.addExperiment = function (lid) {
    const l = state.labs.find(x => x.id === lid);
    if (l) {
      l.experiments.push({ id: uid(), title: `Experiment ${l.experiments.length + 1}: New Aim`, prep: false, performed: false, record: false, viva: false });
      saveState(); renderAll(); showToast('Experiment added');
    }
  };
  window.deleteExperiment = function (lid, eid) {
    const l = state.labs.find(x => x.id === lid);
    if (l) { l.experiments = l.experiments.filter(x => x.id !== eid); saveState(); renderAll(); showToast('Experiment removed'); }
  };
  window.updateLabNotes = function (lid, val) {
    const l = state.labs.find(x => x.id === lid);
    if (l) { l.notes = val; saveState(); showToast('Lab notes saved'); }
  };
  window.deleteLab = function (lid) {
    const l = state.labs.find(x => x.id === lid);
    if (!l) return;
    openModal('Delete Lab', `<p>Remove <strong>${escapeHtml(l.name)}</strong>?</p>`, `
      <button class="btn" data-on-click="closeModal()">Cancel</button>
      <button class="btn btn-danger" data-on-click="confirmDeleteLab('${escapeHtml(lid)}')">Delete</button>
    `);
  };
  window.confirmDeleteLab = function (lid) {
    state.labs = state.labs.filter(x => x.id !== lid);
    saveState(); closeModal(); renderAll(); showToast('Lab deleted');
  };
  window.openEditLabModal = function (lid) {
    const l = state.labs.find(x => x.id === lid);
    if (!l) return;
    openModal('Edit Lab', `
      <div class="form-row">
        <div class="form-group"><label>Lab Code</label><input type="text" id="elCode" value="${escapeHtml(l.code)}"></div>
        <div class="form-group"><label>Hours Logged</label><input type="number" step="0.5" min="0" id="elHours" value="${Number(l.hours) || 0}"></div>
      </div>
      <div class="form-group"><label>Lab Name</label><input type="text" id="elName" value="${escapeHtml(l.name)}"></div>
      <div class="form-group"><label>Drive Manual PDF Filename</label><input type="text" id="elFile" value="${escapeHtml(l.pdfFile || '')}" placeholder="e.g. Embedded_Lab_Manual.pdf"></div>
    `, `
      <button class="btn" data-on-click="closeModal()">Cancel</button>
      <button class="btn btn-primary" data-on-click="saveLabEdit('${escapeHtml(lid)}')">Save Changes</button>
    `);
  };
  window.saveLabEdit = function (lid) {
    const l = state.labs.find(x => x.id === lid);
    if (!l) return;
    l.code = document.getElementById('elCode').value.trim() || l.code;
    l.name = document.getElementById('elName').value.trim() || l.name;
    l.pdfFile = document.getElementById('elFile').value.trim();
    l.hours = Math.max(0, Number(document.getElementById('elHours').value) || 0);
    saveState(); closeModal(); renderAll(); showToast('Lab updated');
  };

  // Project
  window.cyclePhase = function (pid) {
    const ph = state.project.phases.find(x => x.id === pid);
    if (!ph) return;
    ph.status = ph.status === 'pending' ? 'active' : ph.status === 'active' ? 'done' : 'pending';
    saveState(); renderAll();
  };
  window.setTaskFilter = function (f) { taskFilter = f; renderProject(); };
  window.updateTaskStatus = function (tid, val) {
    const t = state.project.tasks.find(x => x.id === tid);
    if (t) { t.status = val; saveState(); renderAll(); }
  };
  window.deleteTask = function (tid) {
    state.project.tasks = state.project.tasks.filter(x => x.id !== tid);
    saveState(); renderAll(); showToast('Task removed');
  };
  window.deleteLog = function (lgid) {
    state.project.logs = state.project.logs.filter(x => x.id !== lgid);
    saveState(); renderProject(); showToast('Log entry deleted');
  };
  window.updateBomStatus = function (bid, val) {
    const b = state.project.bom.find(x => x.id === bid);
    if (b) { b.status = val; saveState(); }
  };
  window.deleteBom = function (bid) {
    state.project.bom = state.project.bom.filter(x => x.id !== bid);
    saveState(); renderAll(); showToast('Component removed');
  };
  window.openEditProjectModal = function () {
    const p = state.project;
    openModal('Edit Final Year Project', `
      <div class="form-group"><label>Project Title</label><input type="text" id="epTitle" value="${escapeHtml(p.title)}"></div>
      <div class="form-row">
        <div class="form-group"><label>Domain</label><input type="text" id="epDomain" value="${escapeHtml(p.domain)}"></div>
        <div class="form-group"><label>Submission Date</label><input type="date" id="epDue" value="${escapeHtml(p.dueDate || '')}"></div>
      </div>
      <div class="form-row">
        <div class="form-group"><label>Faculty Guide</label><input type="text" id="epGuide" value="${escapeHtml(p.guide)}"></div>
        <div class="form-group"><label>Team Members</label><input type="text" id="epTeam" value="${escapeHtml(p.team)}"></div>
      </div>
      <div class="form-group"><label>Problem Statement / Overview</label><textarea id="epSummary" rows="3">${escapeHtml(p.summary)}</textarea></div>
      <div class="form-group"><label>Hardware / Software Stack (comma-separated)</label><input type="text" id="epStack" value="${escapeHtml((p.stack || []).join(', '))}" placeholder="ESP32, Proteus, MATLAB, C/C++"></div>
    `, `
      <button class="btn" data-on-click="closeModal()">Cancel</button>
      <button class="btn btn-primary" data-on-click="saveProjectEdit()">Save Project</button>
    `);
  };
  window.saveProjectEdit = function () {
    const p = state.project;
    p.title = document.getElementById('epTitle').value.trim() || p.title;
    p.domain = document.getElementById('epDomain').value.trim();
    p.dueDate = document.getElementById('epDue').value;
    p.guide = document.getElementById('epGuide').value.trim();
    p.team = document.getElementById('epTeam').value.trim();
    p.summary = document.getElementById('epSummary').value.trim();
    p.stack = document.getElementById('epStack').value.split(',').map(s => s.trim()).filter(Boolean);
    saveState(); closeModal(); renderAll(); showToast('Project details saved');
  };

  // Schedule
  window.toggleBlock = function (id) {
    const b = state.schedule.find(x => x.id === id);
    if (b) { b.done = !b.done; saveState(); renderPlanner(); }
  };
  window.deleteBlock = function (id) {
    state.schedule = state.schedule.filter(x => x.id !== id);
    saveState(); renderPlanner(); showToast('Study block deleted');
  };

  // Doubts
  window.setDoubtFilter = function (f) { doubtFilter = f; renderDoubts(); };
  window.toggleDoubt = function (id) {
    const d = state.doubts.find(x => x.id === id);
    if (d) { d.resolved = !d.resolved; saveState(); renderAll(); }
  };
  window.deleteDoubt = function (id) {
    state.doubts = state.doubts.filter(x => x.id !== id);
    saveState(); renderAll(); showToast('Removed');
  };

  // TG SBTET C-24 ECE Handlers
  window.setElective = function (slotNum, val) {
    if (slotNum === 1) state.profile.elective1 = val;
    if (slotNum === 2) state.profile.elective2 = val;
    saveState(); renderAll();
    showToast(`Elective ${slotNum === 1 ? 'I' : 'II'} updated`);
  };

  window.openElectivesModal = function () {
    const e1 = state.profile.elective1 || 'cs505a';
    const e2 = state.profile.elective2 || 'ec506a';
    openModal('Choose V-Semester Electives (C-24 ECE)', `
      <p class="muted" style="margin-bottom:12px;font-size:12.5px;">Switch anytime — unit checkmarks, notes, and marks are stored separately for all 4 elective options so nothing is lost.</p>
      <div class="form-group">
        <label>Elective I (Slot 505 · 2.5 Credits)</label>
        <select id="modE1">
          <option value="cs505a" ${e1 === 'cs505a' ? 'selected' : ''}>CS-505(A) — Internet of Things (IoT)</option>
          <option value="ec505b" ${e1 === 'ec505b' ? 'selected' : ''}>EC-505(B) — Signals and Systems</option>
        </select>
      </div>
      <div class="form-group" style="margin-bottom:0;">
        <label>Elective II (Slot 506 · 2.5 Credits)</label>
        <select id="modE2">
          <option value="ec506a" ${e2 === 'ec506a' ? 'selected' : ''}>EC-506(A) — Embedded Systems with Arduino</option>
          <option value="cs506b" ${e2 === 'cs506b' ? 'selected' : ''}>CS-506(B) — Machine Learning</option>
        </select>
      </div>
    `, `
      <button class="btn" data-on-click="closeModal()">Cancel</button>
      <button class="btn btn-primary" data-on-click="saveElectivesModal()">Save Electives</button>
    `);
  };

  window.saveElectivesModal = function () {
    state.profile.elective1 = document.getElementById('modE1').value;
    state.profile.elective2 = document.getElementById('modE2').value;
    saveState(); closeModal(); renderAll();
    showToast('Active electives updated!');
  };

  window.toggleUnitTopics = function (sid, uidVal) {
    const s = state.subjects.find(x => x.id === sid);
    const u = s && s.units.find(x => x.id === uidVal);
    if (!u) return;
    u.showTopics = !u.showTopics;
    saveState(true); renderSubjects();
  };

  window.toggleAllTopics = function (sid) {
    const s = state.subjects.find(x => x.id === sid);
    if (!s) return;
    const anyHidden = s.units.some(u => !u.showTopics);
    s.units.forEach(u => { u.showTopics = anyHidden; });
    saveState(true); renderSubjects();
  };

  window.updateCourseMark = function (kind, id, field, val, maxVal) {
    const list = kind === 'subject' ? state.subjects : state.labs;
    const item = list.find(x => x.id === id);
    if (!item) return;
    if (!item.marks) item.marks = { mid1: '', mid2: '', internal: '', see: '' };
    const trimmed = String(val).trim();
    item.marks[field] = trimmed === '' ? '' : Math.max(0, Math.min(maxVal, Number(trimmed) || 0));
    saveState(); renderAll();
  };

  window.updateProjRubric = function (key, val, maxVal) {
    if (!state.project.rubric) state.project.rubric = {};
    const trimmed = String(val).trim();
    state.project.rubric[key] = trimmed === '' ? '' : Math.max(0, Math.min(maxVal, Number(trimmed) || 0));
    saveState(); renderAll();
  };

  window.updateTrainingField = function (field, val) {
    state.training[field] = val;
    saveState(); renderAll();
  };

  window.toggleTrainingWeek = function (idx) {
    state.training.weeksDone[idx] = !state.training.weeksDone[idx];
    saveState(); renderAll();
  };

  window.toggleTrainingObj = function (oid) {
    state.training.objectives[oid] = !state.training.objectives[oid];
    saveState(); renderAll();
  };

  window.updateTrainingParam = function (midKey, pid, val, maxVal) {
    const trimmed = String(val).trim();
    state.training[midKey][pid] = trimmed === '' ? '' : Math.max(0, Math.min(maxVal, Number(trimmed) || 0));
    saveState(); renderAll();
  };

  window.toggleTrainingIntDone = function (iid) {
    if (!state.training.internal[iid]) state.training.internal[iid] = { score: '', done: false };
    state.training.internal[iid].done = !state.training.internal[iid].done;
    saveState(); renderAll();
  };

  window.updateTrainingIntScore = function (iid, val, maxVal) {
    if (!state.training.internal[iid]) state.training.internal[iid] = { score: '', done: false };
    const trimmed = String(val).trim();
    state.training.internal[iid].score = trimmed === '' ? '' : Math.max(0, Math.min(maxVal, Number(trimmed) || 0));
    saveState(); renderAll();
  };

  window.updateTrainingSee = function (field, val) {
    const trimmed = String(val).trim();
    state.training.see[field] = trimmed === '' ? '' : Math.max(0, Math.min(50, Number(trimmed) || 0));
    saveState(); renderAll();
  };

  window.openEditTrainingModal = function () {
    const t = state.training;
    openModal('Edit VI-Sem Training (EC-601)', `
      <div class="form-group"><label>Organization / Company Name</label><input type="text" id="trOrg" value="${escapeHtml(t.orgName || '')}"></div>
      <div class="form-row">
        <div class="form-group"><label>Domain / Dept</label><input type="text" id="trDom" value="${escapeHtml(t.domain || '')}"></div>
        <div class="form-group"><label>Location</label><input type="text" id="trLoc" value="${escapeHtml(t.location || '')}"></div>
      </div>
      <div class="form-row">
        <div class="form-group"><label>Industry Supervisor</label><input type="text" id="trSup" value="${escapeHtml(t.supervisor || '')}"></div>
        <div class="form-group"><label>Faculty Mentor</label><input type="text" id="trFac" value="${escapeHtml(t.facultyGuide || '')}"></div>
      </div>
      <div class="form-row">
        <div class="form-group" style="margin-bottom:0;"><label>Start Date</label><input type="date" id="trStart" value="${escapeHtml(t.startDate || '')}"></div>
        <div class="form-group" style="margin-bottom:0;"><label>End Date (24 wks)</label><input type="date" id="trEnd" value="${escapeHtml(t.endDate || '')}"></div>
      </div>
    `, `
      <button class="btn" data-on-click="closeModal()">Cancel</button>
      <button class="btn btn-primary" data-on-click="saveTrainingModal()">Save</button>
    `);
  };

  window.saveTrainingModal = function () {
    state.training.orgName = document.getElementById('trOrg').value.trim() || 'Industrial Training Organization';
    state.training.domain = document.getElementById('trDom').value.trim();
    state.training.location = document.getElementById('trLoc').value.trim();
    state.training.supervisor = document.getElementById('trSup').value.trim();
    state.training.facultyGuide = document.getElementById('trFac').value.trim();
    state.training.startDate = document.getElementById('trStart').value;
    state.training.endDate = document.getElementById('trEnd').value;
    saveState(); closeModal(); renderAll(); showToast('Training details saved');
  };

  window.updateCalcTad = function (val) {
    state.calc.tad = Math.max(0, Math.min(90, Number(val) || 0));
    saveState(true); renderRules();
  };

  window.setEntryType = function (et) {
    state.calc.entryType = et;
    saveState(true); renderRules();
  };

  window.updateCalcSgpa = function (idx, val) {
    const trimmed = String(val).trim();
    state.calc.sgpas[idx] = trimmed === '' ? '' : Math.max(0, Math.min(10, Number(trimmed) || 0));
    saveState(true); renderRules();
  };

  window.syncSem56Sgpa = function () {
    const v = computeVSemSGPA();
    const tr = trainingStats();
    let changed = 0;
    if (v.sgpa !== null) { state.calc.sgpas[4] = v.sgpa; changed++; }
    if (tr.total > 0) {
      const p = tr.total / 10;
      let gp = 0;
      if (p >= 90) gp = 10; else if (p >= 82.5) gp = 9; else if (p >= 75) gp = 8;
      else if (p >= 67.5) gp = 7; else if (p >= 60) gp = 6; else if (p >= 55) gp = 5;
      else if (p >= 50) gp = 4;
      state.calc.sgpas[5] = gp; changed++;
    }
    saveState(); renderRules();
    showToast(changed ? 'Synced available marks to Sem V / VI!' : 'Enter SEE marks first to sync');
  };

  window.copyHttpsPath = function (p) {
    copyTextOrShowModal('Official SBTET Link', 'https://' + p);
  };

  window.copyUnitPrompt = function (sid, uidVal) {
    const s = state.subjects.find(x => x.id === sid);
    const u = s && s.units.find(x => x.id === uidVal);
    if (!s || !u) return;
    const prompt = window.buildProfessorTopicPrompt(`Teach me ${s.code} (${s.name}) — ${u.title} [${u.part || ''}, ${u.periods || ''}p] per official Telangana SBTET C-24 ECE syllabus.`, `Official topics (explain each individually): ${u.topics || u.title}${s.isOBE ? '\nNote: Open Book Exam course — emphasise deep conceptual reasoning & real-world application.' : ''}`);
    copyTextOrShowModal(`Study Prompt — ${s.code} ${u.title}`, prompt);
  };

  window.copyLabPrompt = function (lid) {
    const l = state.labs.find(x => x.id === lid);
    if (!l) return;
    const nextExp = l.experiments.find(e => !e.performed || !e.viva) || l.experiments[0];
    const expTitle = nextExp ? nextExp.title : 'Experiment 1';
    const prompt = window.buildProfessorTopicPrompt(
      `Teach me Lab Experiment "${expTitle}" in ${l.code} (${l.name}) — Official Telangana SBTET C-24 ECE Lab.`,
      'Include labelled circuit diagram / synthesizable code + testbench, apparatus explanation, expected observations/waveforms, troubleshooting common lab mistakes, and separate quick-revision viva notes.'
    );
    copyTextOrShowModal(`Lab Study Prompt — ${l.code}`, prompt);
  };

  // Copy helper with safe modal fallback
  function copyTextOrShowModal(title, text) {
    let copied = false;
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(() => showToast('Copied to clipboard!')).catch(() => showCopyModal(title, text));
        copied = true;
      }
    } catch (e) {}
    if (!copied) {
      try {
        const ta = document.createElement('textarea');
        ta.value = text;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        const ok = document.execCommand('copy');
        document.body.removeChild(ta);
        if (ok) { showToast('Copied to clipboard!'); return; }
      } catch (e) {}
      showCopyModal(title, text);
    }
  }

  function showCopyModal(title, text) {
    openModal(title, `
      <p class="muted" style="margin-bottom:8px;">Review, print, or copy your study summary below:</p>
      <textarea class="code-box" id="copyFallbackArea" readonly>${escapeHtml(text)}</textarea>
    `, `<button class="btn btn-primary" data-on-click="closeModal()">Done</button>`);
    setTimeout(() => {
      const a = document.getElementById('copyFallbackArea');
      if (a) { a.focus(); a.select(); }
    }, 50);
  }

  function buildProgressSummary() {
    const st = overallStats();
    const ps = projectStats();
    const lines = [
      `## Diploma Final Year (${state.profile.branch}) — Study & Project Snapshot`,
      `- **Overall Readiness:** ${st.overall}% (Theory ${st.theoryPct}% | Labs ${st.labsPct}% | Project ${ps.pct}%)`,
      `- **Total Hours Logged:** ${st.totalHours.toFixed(1)} hrs | **Exam Date:** ${state.profile.examDate || 'Not set'}`,
      `- **Drive PDFs Ready:** ${st.readyPdfs}/${st.totalPdfs}`,
      '',
      '### Theory Subjects'
    ];
    activeSubjects().forEach(s => {
      const m = subjectStats(s);
      const weak = s.units.filter(u => !u.concept || (u.confidence > 0 && u.confidence <= 2)).map(u => u.title).slice(0, 2);
      lines.push(`- **${s.code} — ${s.name}:** ${m.overall}% (Concept ${m.conceptPct}%, Exam ${m.examPct}%)${s.pdfFile ? ` [PDF: ${s.pdfFile}]` : ''}${weak.length ? ` · Focus next: ${weak.join('; ')}` : ''}`);
    });
    lines.push('', '### Practical Labs');
    state.labs.filter(l => !(window.T4_CTX && window.T4_CTX.sem && window.T4_CTX.sem<=5) || (l.sem||5)===Number(window.T4_CTX.sem)).forEach(l => {
      const m = labStats(l);
      lines.push(`- **${l.code} — ${l.name}:** ${m.done}/${m.total} experiments complete (${m.pct}%)`);
    });
    const trs = trainingStats();
    lines.push('', `### VI-Sem Training (EC-601): ${state.training.orgName} — ${trs.weeks}/24 wks, ${trs.attPct}% att, ${trs.total}/1000 marks`);
    lines.push('', `### Project Work (EC-510): ${state.project.title} (${ps.pct}%, ${projectRubricTotal().total}/100 marks)`);
    const openTasks = state.project.tasks.filter(t => t.status !== 'done').slice(0, 5);
    if (openTasks.length) {
      openTasks.forEach(t => lines.push(`- [${t.status}] ${t.title} (${t.priority})`));
    }
    const openDoubts = state.doubts.filter(d => !d.resolved);
    if (openDoubts.length) {
      lines.push('', '### Open Doubts for Review');
      openDoubts.forEach((d, i) => lines.push(`${i + 1}. (${targetLabel(d.target)} · ${d.type}) ${d.text}`));
    }
    return lines.join('\n');
  }

  window.copyStudyPrompt = function (sid) {
    const s = state.subjects.find(x => x.id === sid);
    if (!s) return;
    const nextUnit = s.units.find(u => !u.concept || !u.examQs) || s.units[0];
    if (nextUnit) { window.copyUnitPrompt(sid, nextUnit.id); return; }
    if(window.t4AskAiDirect) window.t4AskAiDirect(`Teach ${s.code} ${s.name} from fundamentals with complete explanation and separate quick revision`);
  };

  // Timer functions
  function formatTime(sec) {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }
  function updateTimerDisplay() {
    const str = formatTime(timerRemaining);
    document.getElementById('quickTimerText').textContent = str;
    document.getElementById('fullTimerText').textContent = str;
    document.getElementById('miniTimerText').textContent = str;
    document.getElementById('miniTimerPill').classList.toggle('show', timerRunning);
    document.getElementById('quickTimerToggle').textContent = timerRunning ? 'Pause' : 'Start';
    document.getElementById('fullTimerToggle').textContent = timerRunning ? 'Pause' : 'Start Focus';
  }
  function toggleTimer() {
    if (timerRunning) {
      clearInterval(timerInterval);
      timerRunning = false;
    } else {
      timerRunning = true;
      timerInterval = setInterval(() => {
        timerRemaining--;
        if (timerRemaining <= 0) {
          clearInterval(timerInterval);
          timerRunning = false;
          const loggedHrs = +(timerDuration / 3600).toFixed(2);
          if (timerDuration >= 20 * 60) {
            if (timerTarget === 'project') state.project.hours = +(Number(state.project.hours || 0) + loggedHrs).toFixed(2);
            else {
              const s = state.subjects.find(x => x.id === timerTarget);
              const l = state.labs.find(x => x.id === timerTarget);
              if (s) s.hours = +(Number(s.hours || 0) + loggedHrs).toFixed(2);
              if (l) l.hours = +(Number(l.hours || 0) + loggedHrs).toFixed(2);
            }
            saveState();
            showToast(`Session done! Logged +${Math.round(timerDuration / 60)}m to ${targetLabel(timerTarget)}`);
          } else {
            showToast('Break finished! Ready for next focus block.');
          }
          timerRemaining = timerDuration;
          renderAll();
        }
        updateTimerDisplay();
      }, 1000);
    }
    updateTimerDisplay();
  }
  function resetTimer() {
    clearInterval(timerInterval);
    timerRunning = false;
    timerRemaining = timerDuration;
    updateTimerDisplay();
  }

  // ==================== EVENT LISTENERS ====================
  document.querySelectorAll('.nav-btn').forEach(btn => {
    btn.addEventListener('click', () => switchTab(btn.dataset.tab));
  });
  document.getElementById('menuBtn').addEventListener('click', () => {
    document.getElementById('sidebar').classList.toggle('open');
    document.getElementById('sidebarOverlay').classList.toggle('show');
  });
  document.getElementById('sidebarOverlay').addEventListener('click', closeSidebar);
  document.getElementById('modalClose').addEventListener('click', closeModal);
  document.getElementById('modalBackdrop').addEventListener('click', (e) => {
    if (e.target.id === 'modalBackdrop') closeModal();
  });
  document.getElementById('btnTheme').addEventListener('click', () => {
    state.profile.theme = state.profile.theme === 'dark' ? 'light' : 'dark';
    saveState(true); applyTheme();
  });
  document.getElementById('btnSwitchElectives').addEventListener('click', () => window.openElectivesModal());
  document.getElementById('btnQuickRules').addEventListener('click', () => window.switchTab('rules'));
  document.getElementById('miniTimerPill').addEventListener('click', () => switchTab('planner'));

  document.getElementById('profileBranchInput').addEventListener('change', (e) => {
    state.profile.branch = e.target.value.trim() || 'ECE / EEE';
    saveState(); renderSidebarBadges(); showToast('Branch updated');
  });
  document.getElementById('profileExamDate').addEventListener('change', (e) => {
    state.profile.examDate = e.target.value;
    saveState(); renderOverview(); showToast('Exam date updated');
  });
  document.getElementById('profilePinInput').addEventListener('change', (e) => {
    state.profile.pin = e.target.value.trim().toUpperCase();
    saveState(); renderSidebarBadges(); showToast('PIN updated');
  });
  document.getElementById('profileBatchSelect').addEventListener('change', (e) => {
    state.profile.activeBatch = e.target.value;
    saveState(); renderAll(); showToast('Current term updated');
  });

  document.getElementById('quickTimerToggle').addEventListener('click', toggleTimer);
  document.getElementById('fullTimerToggle').addEventListener('click', toggleTimer);
  document.getElementById('quickTimerReset').addEventListener('click', resetTimer);
  document.getElementById('fullTimerReset').addEventListener('click', resetTimer);
  document.getElementById('quickTimerTarget').addEventListener('change', (e) => { timerTarget = e.target.value; });
  document.getElementById('fullTimerTarget').addEventListener('change', (e) => { timerTarget = e.target.value; });

  document.querySelectorAll('.timer-modes .pill-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.timer-modes .pill-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      clearInterval(timerInterval);
      timerRunning = false;
      timerDuration = Number(btn.dataset.mins) * 60;
      timerRemaining = timerDuration;
      updateTimerDisplay();
    });
  });

  document.getElementById('btnExpandAllSubj').addEventListener('click', () => {
    activeSubjects().forEach(s => s.open = true); saveState(true); renderSubjects();
  });
  document.getElementById('btnCollapseAllSubj').addEventListener('click', () => {
    activeSubjects().forEach(s => s.open = false); saveState(true); renderSubjects();
  });

  document.getElementById('btnAddSubject').addEventListener('click', () => {
    const idx = state.subjects.length + 1;
    openModal('Add Theory Subject', `
      <div class="form-row">
        <div class="form-group"><label>Subject Code</label><input type="text" id="nsCode" value="SUB-0${idx}"></div>
        <div class="form-group"><label>Units Count</label><input type="number" id="nsUnits" value="6" min="1" max="12"></div>
      </div>
      <div class="form-group"><label>Subject Name</label><input type="text" id="nsName" placeholder="e.g. Power Electronics"></div>
    `, `
      <button class="btn" data-on-click="closeModal()">Cancel</button>
      <button class="btn btn-primary" data-on-click="confirmAddSubject()">Add Subject</button>
    `);
  });
  window.confirmAddSubject = function () {
    const name = document.getElementById('nsName').value.trim();
    if (!name) return showToast('Please enter a subject name');
    const code = document.getElementById('nsCode').value.trim() || `SUB-0${state.subjects.length + 1}`;
    const count = Math.max(1, Math.min(12, Number(document.getElementById('nsUnits').value) || 5));
    state.subjects.push({
      id: uid(), code, name,
      color: SUBJECT_COLORS[state.subjects.length % SUBJECT_COLORS.length],
      pdfStatus: 'none', pdfFile: '', hours: 0, notes: '', open: true,
      units: makeUnits(count)
    });
    saveState(); closeModal(); renderAll(); showToast('Subject added');
  };

  document.getElementById('btnAddLab').addEventListener('click', () => {
    const idx = state.labs.length + 1;
    openModal('Add Practical Lab', `
      <div class="form-row">
        <div class="form-group"><label>Lab Code</label><input type="text" id="nlCode" value="LAB-0${idx}"></div>
        <div class="form-group"><label>Experiments Count</label><input type="number" id="nlExps" value="6" min="1" max="20"></div>
      </div>
      <div class="form-group"><label>Lab Name</label><input type="text" id="nlName" placeholder="e.g. Microcontrollers Lab"></div>
    `, `
      <button class="btn" data-on-click="closeModal()">Cancel</button>
      <button class="btn btn-primary" data-on-click="confirmAddLab()">Add Lab</button>
    `);
  });
  window.confirmAddLab = function () {
    const name = document.getElementById('nlName').value.trim();
    if (!name) return showToast('Please enter a lab name');
    const code = document.getElementById('nlCode').value.trim() || `LAB-0${state.labs.length + 1}`;
    const count = Math.max(1, Math.min(20, Number(document.getElementById('nlExps').value) || 6));
    state.labs.push({
      id: uid(), code, name, pdfStatus: 'none', pdfFile: '', hours: 0, notes: '', open: true,
      experiments: makeExperiments(count)
    });
    saveState(); closeModal(); renderAll(); showToast('Lab added');
  };

  document.getElementById('btnAddTask').addEventListener('click', () => {
    openModal('Add Project Task', `
      <div class="form-group"><label>Task Title</label><input type="text" id="ntTitle" placeholder="e.g. Simulate inverter circuit in Proteus"></div>
      <div class="form-row">
        <div class="form-group"><label>Phase</label>
          <select id="ntPhase">
            ${state.project.phases.map((p, i) => `<option value="${escapeHtml(p.id)}">P0${i + 1}: ${escapeHtml(p.title)}</option>`).join('')}
          </select>
        </div>
        <div class="form-group"><label>Priority</label>
          <select id="ntPri"><option>High</option><option selected>Medium</option><option>Low</option></select>
        </div>
      </div>
      <div class="form-group"><label>Target Date (optional)</label><input type="date" id="ntDue"></div>
    `, `
      <button class="btn" data-on-click="closeModal()">Cancel</button>
      <button class="btn btn-primary" data-on-click="confirmAddTask()">Add Task</button>
    `);
  });
  window.confirmAddTask = function () {
    const title = document.getElementById('ntTitle').value.trim();
    if (!title) return showToast('Enter a task title');
    state.project.tasks.push({
      id: uid(), title,
      phase: document.getElementById('ntPhase').value,
      priority: document.getElementById('ntPri').value,
      due: document.getElementById('ntDue').value,
      status: 'todo'
    });
    saveState(); closeModal(); renderAll(); showToast('Task added');
  };

  document.getElementById('btnAddLog').addEventListener('click', () => {
    openModal('Add Guide Review / Progress Entry', `
      <div class="form-group"><label>Date</label><input type="date" id="nlgDate" value="${new Date().toISOString().slice(0, 10)}"></div>
      <div class="form-group"><label>Summary / Guide Feedback / Next Steps</label><textarea id="nlgNote" rows="4" placeholder="What was reviewed or built today?"></textarea></div>
    `, `
      <button class="btn" data-on-click="closeModal()">Cancel</button>
      <button class="btn btn-primary" data-on-click="confirmAddLog()">Save Entry</button>
    `);
  });
  window.confirmAddLog = function () {
    const note = document.getElementById('nlgNote').value.trim();
    if (!note) return showToast('Enter a log note');
    state.project.logs.unshift({ id: uid(), date: document.getElementById('nlgDate').value || new Date().toISOString().slice(0, 10), note });
    saveState(); closeModal(); renderProject(); showToast('Log saved');
  };

  document.getElementById('btnAddBom').addEventListener('click', () => {
    openModal('Add Component / BOM Item', `
      <div class="form-group"><label>Component / Module Name</label><input type="text" id="nbName" placeholder="e.g. ESP32 DevKit v1 / MOSFET IRF540N / Relay 5V"></div>
      <div class="form-row">
        <div class="form-group"><label>Quantity</label><input type="number" id="nbQty" value="1" min="1"></div>
        <div class="form-group"><label>Unit Cost (&#8377;)</label><input type="number" id="nbCost" value="100" min="0"></div>
      </div>
      <div class="form-group"><label>Status</label>
        <select id="nbStatus"><option>Needed</option><option>Ordered</option><option>Received</option><option>Lab Stock</option></select>
      </div>
    `, `
      <button class="btn" data-on-click="closeModal()">Cancel</button>
      <button class="btn btn-primary" data-on-click="confirmAddBom()">Add Component</button>
    `);
  });
  window.confirmAddBom = function () {
    const name = document.getElementById('nbName').value.trim();
    if (!name) return showToast('Enter component name');
    state.project.bom.push({
      id: uid(), name,
      qty: Math.max(1, Number(document.getElementById('nbQty').value) || 1),
      unitCost: Math.max(0, Number(document.getElementById('nbCost').value) || 0),
      status: document.getElementById('nbStatus').value
    });
    saveState(); closeModal(); renderAll(); showToast('Component added');
  };

  document.getElementById('btnLogManualHours').addEventListener('click', () => {
    openModal('Log Study / Project Time', `
      <div class="form-group"><label>Subject / Lab / Project</label><select id="lmTarget">${targetOptionsHtml(timerTarget)}</select></div>
      <div class="form-group"><label>Minutes Studied</label><input type="number" id="lmMins" value="45" min="5" max="600"></div>
    `, `
      <button class="btn" data-on-click="closeModal()">Cancel</button>
      <button class="btn btn-primary" data-on-click="confirmLogManual()">Log Time</button>
    `);
  });
  window.confirmLogManual = function () {
    const t = document.getElementById('lmTarget').value;
    const mins = Math.max(1, Number(document.getElementById('lmMins').value) || 0);
    const hrs = +(mins / 60).toFixed(2);
    if (t === 'project') state.project.hours = +(Number(state.project.hours || 0) + hrs).toFixed(2);
    else {
      const s = state.subjects.find(x => x.id === t);
      const l = state.labs.find(x => x.id === t);
      if (s) s.hours = +(Number(s.hours || 0) + hrs).toFixed(2);
      if (l) l.hours = +(Number(l.hours || 0) + hrs).toFixed(2);
    }
    saveState(); closeModal(); renderAll(); showToast(`Logged +${mins} min`);
  };

  document.getElementById('btnAddBlock').addEventListener('click', () => {
    openModal('Add Weekly Study Block', `
      <div class="form-row">
        <div class="form-group"><label>Day</label><select id="sbDay">${DAYS.map(d => `<option>${d}</option>`).join('')}</select></div>
        <div class="form-group"><label>Start Time</label><input type="time" id="sbTime" value="18:00"></div>
      </div>
      <div class="form-group"><label>Subject / Lab / Project</label><select id="sbTarget">${targetOptionsHtml(timerTarget)}</select></div>
      <div class="form-group"><label>Focus Topic</label><input type="text" id="sbTopic" placeholder="e.g. Unit 2 Thyristor commutation + 5 numericals"></div>
    `, `
      <button class="btn" data-on-click="closeModal()">Cancel</button>
      <button class="btn btn-primary" data-on-click="confirmAddBlock()">Add Block</button>
    `);
  });
  window.confirmAddBlock = function () {
    const topic = document.getElementById('sbTopic').value.trim();
    if (!topic) return showToast('Enter a focus topic');
    state.schedule.push({
      id: uid(),
      day: document.getElementById('sbDay').value,
      time: document.getElementById('sbTime').value,
      target: document.getElementById('sbTarget').value,
      topic, done: false
    });
    saveState(); closeModal(); renderPlanner(); showToast('Study block added');
  };

  document.getElementById('btnAddDoubt').addEventListener('click', () => {
    openModal('Add Doubt / Tough Formula / Viva Q', `
      <div class="form-row">
        <div class="form-group"><label>Subject / Lab / Project</label><select id="ndTarget">${targetOptionsHtml(timerTarget)}</select></div>
        <div class="form-group"><label>Category</label><select id="ndType"><option>Concept</option><option>Derivation</option><option>Numerical</option><option>Circuit</option><option>Viva</option><option>Project</option></select></div>
      </div>
      <div class="form-group"><label>Question or Topic</label><textarea id="ndText" rows="3" placeholder="e.g. Why is a freewheeling diode connected across an inductive load in a controlled rectifier?"></textarea></div>
    `, `
      <button class="btn" data-on-click="closeModal()">Cancel</button>
      <button class="btn btn-primary" data-on-click="confirmAddDoubt()">Save to Queue</button>
    `);
  });
  window.confirmAddDoubt = function () {
    const text = document.getElementById('ndText').value.trim();
    if (!text) return showToast('Enter your question');
    state.doubts.unshift({
      id: uid(),
      target: document.getElementById('ndTarget').value,
      type: document.getElementById('ndType').value,
      text, resolved: false
    });
    saveState(); closeModal(); renderAll(); showToast('Added to doubts queue');
  };

  document.getElementById('btnExportProgress').addEventListener('click', () => {
    copyTextOrShowModal('Your Study Progress Report', buildProgressSummary());
  });

  document.getElementById('btnCopyDoubtsPrompt').addEventListener('click', () => {
    const open = state.doubts.filter(d => !d.resolved);
    if (!open.length) return showToast('No open doubts to copy!');
    const prompt = `Please help me deeply understand these open diploma (${state.profile.branch}) doubts with clear intuition, diagrams/steps, and exam-ready answers:\n\n` +
      open.map((d, i) => `${i + 1}. [${targetLabel(d.target)} — ${d.type}] ${d.text}`).join('\n');
    if(window.t4AskAiDirect) window.t4AskAiDirect(open.slice(0,3).map(d=>d.text).join(' | '));
  });

  document.getElementById('btnBackup').addEventListener('click', () => {
    const json = JSON.stringify(state, null, 2);
    openModal('Backup & Import Tracker Data', `
      <p class="muted" style="margin-bottom:10px;">Download a JSON backup to save your progress permanently (or upload it to your Google Drive!). To restore later, paste JSON or pick a backup file below.</p>
      <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:12px;">
        <button class="btn btn-primary btn-sm" id="btnDownloadJson">Download JSON File</button>
        <label class="btn btn-sm" style="cursor:pointer;margin:0;">
          Import JSON File
          <input type="file" id="importFileInput" accept=".json,application/json" style="display:none;">
        </label>
        <button class="btn btn-danger btn-sm" id="btnResetAll" style="margin-left:auto;">Reset Everything</button>
      </div>
      <div class="form-group" style="margin:0;">
        <label>Raw Backup JSON (copy or paste to restore)</label>
        <textarea class="code-box" id="backupJsonBox">${escapeHtml(json)}</textarea>
      </div>
    `, `
      <button class="btn" data-on-click="closeModal()">Close</button>
      <button class="btn btn-teal" id="btnApplyJson">Restore from Text</button>
    `);

    document.getElementById('btnDownloadJson').onclick = () => {
      const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `tg-sbtet-c24-ece-backup-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      showToast('Backup JSON downloaded');
    };
    document.getElementById('importFileInput').onchange = (e) => {
      const f = e.target.files[0];
      if (!f) return;
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const parsed = JSON.parse(reader.result);
          if (!parsed.subjects || !parsed.labs || !parsed.project) throw new Error('Invalid format');
          state = parsed; ensureTurn3State(); rebuildAiIndex();
          saveState(); closeModal(); renderAll(); showToast('Backup restored!');
        } catch (err) { showToast('Invalid backup JSON file'); }
      };
      reader.readAsText(f);
    };
    document.getElementById('btnApplyJson').onclick = () => {
      try {
        const parsed = JSON.parse(document.getElementById('backupJsonBox').value);
        if (!parsed.subjects || !parsed.labs || !parsed.project) throw new Error('Invalid format');
        state = parsed; ensureTurn3State(); rebuildAiIndex();
        saveState(); closeModal(); renderAll(); showToast('Backup restored!');
      } catch (err) { showToast('Invalid JSON — check formatting'); }
    };
    document.getElementById('btnResetAll').onclick = () => {
      state = createDefaultState();
      saveState(); closeModal(); renderAll(); showToast('Tracker reset to fresh defaults');
    };
  });

  // ==================== TURN 3: BUILT-IN DIGITAL TEXTBOOK, SVGs & LAB GUIDES ====================
  const BOOK_DATA = window.__CORE_DATA.BOOK_DATA;
  const LAB_GUIDES = window.__CORE_DATA.LAB_GUIDES;
  const BOOK_SVGS = window.__CORE_DATA.BOOK_SVGS;

  // ==================== TURN 3: STUDY BOOK, ADD BOOKS/NOTES & LAB GUIDES ====================
  let bookSid = 'ec501';
  let bookUidx = 0; // 0..5 for built-in units, or custom book id when bookView === 'custom'
  let bookView = 'unit'; // 'unit' | 'custom' | 'mybooks'
  let bookCustomId = null;
  let bookMode = 'all'; // 'all' | 'formulas' | 'qa' | 'cards' | 'quiz'
  let bookShowAllSubjs = false;
  let bookQaFilter = 'all'; // 'all' | 1 | 3 | 5
  let bookQaOpenAll = false;
  let bookReaderFs = 14.5;
  const openQaSet = new Set();
  const unitQuizAnswers = {}; // key: `${sid}_u${idx}_q${qi}` -> picked opt idx
  const sessionPdfs = {}; // runtime-only ObjectURL map: { sid: [{ id, name, size, url }] }

  function ensureTurn3State() {
    if (!Array.isArray(state.customBooks)) state.customBooks = [];
    if (!state.unitNotes || typeof state.unitNotes !== 'object') state.unitNotes = {};
    if (!state.qaDone || typeof state.qaDone !== 'object') state.qaDone = {};
    if (!state.fcProgress || typeof state.fcProgress !== 'object') state.fcProgress = {};
    if (!Array.isArray(state.pdfBookmarks)) state.pdfBookmarks = [];
    if (!Array.isArray(state.aiHistory)) state.aiHistory = [];
    if (!state.boost || typeof state.boost !== 'object') {
      state.boost = { xp: 0, streak: 1, lastDay: todayIso(), dailyXp: 0, dailyGoal: 80, quizzesDone: 0, perfectQuizzes: 0, doubtsAsked: 0, cardsReviewed: 0, xpLog: {} };
    }
    if (!state.boost.xpLog || typeof state.boost.xpLog !== 'object') state.boost.xpLog = {};
    const td = todayIso();
    if (state.boost.lastDay !== td) {
      const prev = state.boost.lastDay ? new Date(state.boost.lastDay + 'T00:00:00') : null;
      const cur = new Date(td + 'T00:00:00');
      const diff = prev ? Math.round((cur - prev) / 86400000) : 0;
      if (diff === 1) state.boost.streak = (state.boost.streak || 0) + 1;
      else if (diff > 1) state.boost.streak = 1;
      else if (!state.boost.streak) state.boost.streak = 1;
      state.boost.lastDay = td;
      state.boost.dailyXp = 0;
    }
  }

  function todayIso() {
    const d = new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  function formatRich(raw) {
    if (!raw) return '';
    const lines = String(raw).split('\n');
    let html = '';
    let inUl = false;
    function inlineFmt(str) {
      let s = escapeHtml(str);
      s = s.replace(/`([^`]+)`/g, '<code>$1</code>');
      s = s.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
      s = s.replace(/\*([^*]+)\*/g, '<em>$1</em>');
      return s;
    }
    for (const ln of lines) {
      const t = ln.trim();
      if (!t) {
        if (inUl) { html += '</ul>'; inUl = false; }
        continue;
      }
      if (/^[•\-–]\s+/.test(t) || /^\d+\.\s+/.test(t)) {
        if (!inUl) { html += '<ul>'; inUl = true; }
        const cleaned = t.replace(/^[•\-–]\s+/, '');
        html += `<li>${inlineFmt(cleaned)}</li>`;
      } else {
        if (inUl) { html += '</ul>'; inUl = false; }
        html += `<p>${inlineFmt(t)}</p>`;
      }
    }
    if (inUl) html += '</ul>';
    return html;
  }

  function codeLangLabel(sid) {
    if (sid === 'ec503' || sid === 'ec507') return 'Verilog HDL · IEEE 1364';
    if (sid === 'ec506a' || sid === 'ec509') return 'Arduino C++ · IDE 2';
    if (sid === 'cs505a' || sid === 'cs506b') return 'Python 3';
    if (sid === 'ec504') return 'PLC Ladder Logic';
    return 'Code / Syntax';
  }

  function getBookSubjList() {
    const semF = (window.T4_CTX && window.T4_CTX.sem) ? Number(window.T4_CTX.sem) : 0;
    const br = (window.T4_CTX && window.T4_CTX.branch) ? window.T4_CTX.branch : 'EC';
    if (br !== 'EC' && window.t4GetBranchCourses) return window.t4GetBranchCourses(br, semF===6?0:semF);
    if (bookShowAllSubjs) {
      // v20.1 — show the whole semester *of this branch*, not the whole app.
      if (window.t4GetBranchCourses) {
        const all = window.t4GetBranchCourses(br, 0);
        if (all && all.length) return all;
      }
      return state.subjects.filter(s => !semF || semF > 5 || (s.sem || 5) === semF);
    }
    const act = activeSubjects();
    return act.length ? act : (window.t4GetBranchCourses ? window.t4GetBranchCourses(br, 0) : state.subjects);
  }

  function ensureValidBookSubj() {
    const list = getBookSubjList();
    if (!list.find(s => s.id === bookSid)) {
      bookSid = list[0] ? list[0].id : 'ec501';
      bookUidx = 0;
    } else if (!bookShowAllSubjs && !list.find(s => s.id === bookSid)) {
      bookSid = list[0] ? list[0].id : bookSid;
      bookUidx = 0;
    }
    const subj = state.subjects.find(s => s.id === bookSid);
    if (subj && bookUidx >= subj.units.length) bookUidx = 0;
  }

  /* v20.1 — the Book tab must say which branch it is showing, and let the
     student switch branch without leaving the tab. One branch at a time. */
  window.v20PaintBranchBar = function () {
    const el = document.getElementById('bookBranchBar');
    if (!el) return;
    const br = (window.T4_CTX && window.T4_CTX.branch) ? window.T4_CTX.branch : 'EC';
    const S = window.T4_SBTET || {};
    const b = (S.branches || []).find(x => x.code === br);
    const n = (window.t4GetBranchCourses ? window.t4GetBranchCourses(br, 0).length : 0);
    const groups = ['ECE / Electrical', 'CS / AI / IT', 'Core Engineering', 'Design / Specialized', 'C-26 New Branches', 'Pharmacy (ER-2020)'];
    const chips = (S.branches || []).filter(x => x.group === ((b && b.group) || groups[0]));
    el.innerHTML =
      '<div class="v20branchrow">' +
        '<span class="v20branchlbl">Branch</span>' +
        '<strong class="v20branchnow">' + (b ? b.code + ' — ' + b.name : br) + '</strong>' +
        '<span class="v20branchcnt">' + n + ' courses · ' + (b && b.group ? b.group : '') +
          (function () {
            var S2 = (window.T4_BRANCH_SYLLABI || {})[br];
            if (S2 && S2.status === 'provisional') return ' · <span class="v20syl prov" title="Course names follow the published TG SBTET curriculum; unit breakdown is drafted">syllabus: drafted</span>';
            if (b && b.isNew26) return ' · <span class="v20syl pend" title="TG SBTET has not published this C-26 curriculum yet">syllabus: pending</span>';
            return '';
          })() +
        '</span>' +
      '</div>' +
      '<div class="v20branchsib">' +
        '<span class="muted" style="font-size:11px;font-weight:700;margin-right:4px;">Switch branch (separate syllabus):</span>' +
        chips.map(function (x) {
          var on = (x.code === br) ? ' on' : '';
          var oc = "window.__bookSemFilter=0;t4SetCtx('branch','" + x.code + "');renderBook();renderSubjects();";
          return '<button class="v20bsib' + on + '" title="Switch to ' + escapeHtml(x.code + ' — ' + x.name) + '" data-on-click="' + oc + '">' + x.code + '</button>';
        }).join('') +
      '</div>';
  };

  window.__bookSemFilter = 0;
  window.setBookSemFilter = function (sem) {
    window.__bookSemFilter = Number(sem) || 0;
    const list = getBookSubjList().filter(s => !window.__bookSemFilter || (Number(s.sem) || 5) === window.__bookSemFilter);
    if (list.length && !list.some(s => s.id === bookSid)) {
      bookSid = list[0].id;
      bookUidx = 0;
    }
    renderBook();
  };

  function bookCourseCategory(s, activeBr) {
    const id = String(s.id || '').toLowerCase();
    const code = String(s.code || '').toUpperCase();
    const br = String(activeBr || 'EC').toUpperCase();
    const pref = (code.match(/^([A-Z]+)/) || [])[1] || id.replace(/\d.*/, '').toUpperCase();
    if (s.electiveGroup || /505\(|506\(/.test(code) || /\[Elective/i.test(String(s.name || ''))) return 'elective';
    if (pref === 'HU' || pref === 'SC') return 'common';
    if (pref === br) return 'core';
    return 'shared';
  }

  function isBookLegacyHidden() {
    const bw = document.getElementById('bookLegacyWrap');
    return !!(bw && (bw.hidden || (typeof bw.hasAttribute === 'function' && bw.hasAttribute('hidden'))));
  }

  function renderBook() {
    if (isBookLegacyHidden()) return;
    ensureTurn3State();
    ensureValidBookSubj();
    const pillsEl = document.getElementById('bookSubjPills');
    const railEl = document.getElementById('bookUnitRail');
    const paneEl = document.getElementById('bookReaderPane');
    const cntEl = document.getElementById('myBooksCountPill');
    if (!pillsEl || !railEl || !paneEl) return;

    const myTotal = state.customBooks.length + state.pdfBookmarks.length + Object.values(sessionPdfs).reduce((a, b) => a + b.length, 0);
    if (cntEl) cntEl.textContent = String(myTotal);

    try { window.v20PaintBranchBar(); } catch (_) {}
    const activeBr = (window.T4_CTX && window.T4_CTX.branch) ? String(window.T4_CTX.branch).toUpperCase() : 'EC';
    const fullList = getBookSubjList();
    const availSems = [...new Set(fullList.map(s => Number(s.sem) || 0).filter(n => n > 0))].sort((a, b) => a - b);
    const semFilter = (window.__bookSemFilter && availSems.includes(window.__bookSemFilter)) ? window.__bookSemFilter : 0;
    const targetInFull = fullList.find(s => s.id === bookSid);
    const activeSemFilter = (semFilter && targetInFull && (Number(targetInFull.sem) || 0) !== semFilter) ? 0 : semFilter;
    if (activeSemFilter !== window.__bookSemFilter) window.__bookSemFilter = activeSemFilter;
    const list = activeSemFilter ? fullList.filter(s => (Number(s.sem) || 0) === activeSemFilter) : fullList;
    if (list.length && !list.some(s => s.id === bookSid)) {
      bookSid = list[0].id;
      bookUidx = 0;
    }

    const renderCoursePill = (s) => {
      const act = (s.id === bookSid && bookView !== 'mybooks') ? 'active' : '';
      const shortName = String(s.name || '')
        .replace(/Industrial Management & Entrepreneurship/i, 'Mgmt & Entrep.')
        .replace(/Microwave, Radar, Satellite & Mobile|Radar, Satellite, Mobile/i, 'Mobile & OFC')
        .replace(/Mobile & Optical Fiber Communication/i, 'Mobile & OFC')
        .replace(/Digital Circuit Design using Verilog HDL/i, 'Verilog HDL')
        .replace(/Industrial & Power Electronics/i, 'Power & Ind. Elec.')
        .replace(/Internet of Things\s*\(IoT\)|Internet of Things/i, 'IoT')
        .replace(/Signals and Systems|Signals & Systems/i, 'Signals & Sys.')
        .replace(/Embedded Systems with Arduino/i, 'Arduino Embedded')
        .replace(/Machine Learning/i, 'Machine Learning');
      const isElec = s.electiveGroup ? ' · E' + s.electiveGroup : '';
      return `<button class="subj-pill ${act}" style="--pill-color:${escapeHtml(s.color || '#2563eb')};" data-on-click="selectBookSubject('${escapeHtml(s.id)}')" title="${escapeHtml(s.code + ' — ' + s.name)}">
        <span class="subj-pill-dot"></span>
        <span class="mono" style="font-weight:800;">${escapeHtml(s.code)}</span>
        <span class="subj-pill-name">${escapeHtml(shortName)}${isElec}</span>
      </button>`;
    };

    const grouped = { core: [], elective: [], shared: [], common: [] };
    list.forEach(s => { grouped[bookCourseCategory(s, activeBr)].push(s); });

    const semRowHtml = availSems.length > 1
      ? `<div style="display:flex;align-items:center;gap:5px;flex-wrap:wrap;width:100%;margin-bottom:6px;">
          <span class="muted" style="font-size:10.5px;font-weight:800;text-transform:uppercase;letter-spacing:.04em;margin-right:3px;">Semester:</span>
          <button class="v20bsib ${!activeSemFilter ? 'on' : ''}" data-on-click="setBookSemFilter(0)">All (${fullList.length})</button>
          ${availSems.map(sm => {
            const cnt = fullList.filter(s => (Number(s.sem) || 0) === sm).length;
            return `<button class="v20bsib ${activeSemFilter === sm ? 'on' : ''}" data-on-click="setBookSemFilter(${sm})">Sem ${sm} (${cnt})</button>`;
          }).join('')}
          <button class="subj-pill subj-pill-toggle" style="margin-left:auto;" data-on-click="toggleShowAllBookSubjs()" title="Toggle between your active semester courses and all branch electives">
            ${bookShowAllSubjs ? 'Active set' : '+ All electives'}
          </button>
        </div>`
      : '';

    const groupsMeta = [
      ['core', `Core ${activeBr} Subjects`],
      ['elective', 'Electives'],
      ['shared', 'Shared Inter-Dept Courses'],
      ['common', 'Common Foundation (HU / SC)']
    ];
    const groupsHtml = groupsMeta.filter(([k]) => grouped[k].length).map(([k, lbl]) => `
      <div style="display:flex;flex-wrap:wrap;align-items:center;gap:6px;width:100%;margin-top:4px;">
        <span class="muted" style="font-size:10.5px;font-weight:800;text-transform:uppercase;letter-spacing:.04em;min-width:142px;">${escapeHtml(lbl)} (${grouped[k].length})</span>
        ${grouped[k].map(renderCoursePill).join('')}
      </div>`).join('');

    pillsEl.innerHTML = semRowHtml + groupsHtml + (availSems.length <= 1 ? `<button class="subj-pill subj-pill-toggle" data-on-click="toggleShowAllBookSubjs()" title="Toggle between your active courses and all syllabus electives">${bookShowAllSubjs ? 'Active set' : '+ All electives'}</button>` : '');

    const subj = list.find(s => s.id === bookSid) || fullList.find(s => s.id === bookSid) || state.subjects.find(s => s.id === bookSid) || list[0] || state.subjects[0];
    const subjData = BOOK_DATA[subj.id] || {};
    const subjCustom = state.customBooks.filter(b => b.sid === subj.id);
    const subjPdfs = sessionPdfs[subj.id] || [];
    const subjPdfMarks = state.pdfBookmarks.filter(b => b.sid === subj.id);

    // Left Unit Rail
    const stStats = subjectStats(subj);
    railEl.innerHTML = `
      <div class="book-rail-card">
        <div class="book-rail-hdr">
          <span class="book-rail-title">${escapeHtml(subj.code)} · Chapters</span>
          <span class="badge badge-blue mono">${stStats.overall ?? stStats.pct ?? 0}%</span>
        </div>
        <div class="unit-rail-list">
          ${subj.units.map((u, idx) => {
            const isAct = bookView === 'unit' && idx === bookUidx;
            const pCls = u.part === 'Mid-1' ? 'part-m1' : u.part === 'Mid-2' ? 'part-m2' : 'part-see';
            const cleanTitle = u.title.replace(/^Unit\s*\d+\s*[:\-–]\s*/i, '');
            const hasBook = !!subjData['u' + (idx + 1)];
            return `<button class="unit-rail-btn ${isAct ? 'active' : ''}" data-on-click="selectBookUnit('${escapeHtml(subj.id)}', ${idx})">
              <div class="urb-top">
                <span class="urb-num">UNIT ${idx + 1}${u.periods ? ' · ' + u.periods + 'p' : ''}</span>
                ${u.part ? `<span class="part-tag ${pCls}" style="font-size:9.5px;padding:1px 5px;">${escapeHtml(u.part)}</span>` : ''}
              </div>
              <div class="urb-title">${escapeHtml(cleanTitle)}</div>
              <div class="urb-dots" title="Concept · Notes · Exam Qs · Quiz">
                <span class="urb-dot ${u.concept ? 'on-c' : ''}"></span>
                <span class="urb-dot ${u.notes ? 'on-n' : ''}"></span>
                <span class="urb-dot ${u.examQs ? 'on-e' : ''}"></span>
                <span class="urb-dot ${u.quiz ? 'on-q' : ''}"></span>
                <span class="muted" style="font-size:10px;margin-left:auto;">${hasBook ? '📖 Built-in' : 'Custom'}</span>
              </div>
            </button>`;
          }).join('')}
        </div>
        ${subjCustom.length ? `
          <div style="margin-top:10px;padding-top:8px;border-top:1px dashed var(--border);">
            <div class="book-rail-title" style="margin-bottom:5px;color:var(--violet);">My Added Notes (${subjCustom.length})</div>
            ${subjCustom.map(cb => `
              <button class="unit-rail-btn ${bookView === 'custom' && bookCustomId === cb.id ? 'active' : ''}" data-on-click="openCustomChapter('${escapeHtml(cb.id)}')">
                <div class="urb-num" style="color:var(--violet);">MY BOOK</div>
                <div class="urb-title">${escapeHtml(cb.title)}</div>
              </button>
            `).join('')}
          </div>` : ''}
        <div style="margin-top:10px;display:flex;flex-direction:column;gap:5px;">
          <button class="btn btn-sm btn-soft" style="width:100%;justify-content:center;" data-on-click="openAddBookModal('${escapeHtml(subj.id)}')">+ Add Book / Note Here</button>
          <button class="btn btn-sm" style="width:100%;justify-content:center;" data-on-click="openAiDrawer('Explain Unit ${bookUidx + 1} of ${escapeHtml(subj.code)}', '${escapeHtml(subj.id)}')">Ask Study AI ✦</button>
        </div>
      </div>

      ${(subjPdfs.length || subjPdfMarks.length) ? `
      <div class="book-rail-card">
        <div class="book-rail-title" style="margin-bottom:6px;">Attached PDFs (${subjPdfs.length + subjPdfMarks.length})</div>
        ${subjPdfs.map(p => `<div style="font-size:11.5px;margin-bottom:5px;display:flex;justify-content:space-between;gap:4px;align-items:center;">
          <span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;" title="${escapeHtml(p.name)}">📄 ${escapeHtml(p.name)}</span>
          <button class="unit-mini-btn" data-on-click="viewMyBooksPanel()">Open</button>
        </div>`).join('')}
        ${subjPdfMarks.map(p => `<div style="font-size:11px;color:var(--text-3);margin-bottom:4px;">🔖 ${escapeHtml(p.name)}</div>`).join('')}
      </div>` : ''}

      <div class="book-rail-card" style="font-size:11.5px;color:var(--text-2);">
        <div class="book-rail-title" style="margin-bottom:5px;">Quick Course Info</div>
        <div><strong>Credits:</strong> ${subj.credits || 2.5} · <strong>Periods:</strong> ${subj.periods || 75}</div>
        <div><strong>CIE / SEE:</strong> 60 + 40 = 100M</div>
        ${subj.id === 'ec501' ? `<div style="margin-top:5px;color:var(--amber);font-weight:650;">📖 Open Book Exam: max 2 books allowed in hall!</div>` : ''}
        ${subj.refs && subj.refs.length ? `
          <details style="margin-top:7px;">
            <summary style="cursor:pointer;font-weight:650;color:var(--primary);">Official Ref Books (${subj.refs.length})</summary>
            <ol style="margin:5px 0 0;padding-left:16px;font-size:11px;line-height:1.45;">
              ${subj.refs.map(r => `<li style="margin-bottom:3px;">${escapeHtml(r)}</li>`).join('')}
            </ol>
          </details>` : ''}
      </div>
    `;

    paneEl.style.setProperty('--reader-fs', bookReaderFs + 'px');

    if (bookView === 'mybooks') {
      renderMyBooksPane(paneEl);
      return;
    }
    if (bookView === 'custom') {
      const cb = state.customBooks.find(x => x.id === bookCustomId);
      if (cb) { renderCustomChapterPane(paneEl, subj, cb); return; }
      bookView = 'unit';
    }

    // Standard Unit Reader
    const u = subj.units[bookUidx];
    const uKey = 'u' + (bookUidx + 1);
    const ch = subjData[uKey];
    const cleanTitle = u ? u.title.replace(/^Unit\s*\d+\s*[:\-–]\s*/i, '') : 'Chapter';
    const isHighSee = bookUidx >= 4;
    const prevDisabled = bookUidx <= 0 ? 'disabled' : '';
    const nextDisabled = bookUidx >= subj.units.length - 1 ? 'disabled' : '';
    const noteKey = `${subj.id}_${uKey}`;
    const userNoteVal = state.unitNotes[noteKey] || '';

    let bodyHtml = '';
    if (!ch) {
      const curBr = (window.T4_CTX && window.T4_CTX.branch) ? String(window.T4_CTX.branch).toUpperCase() : 'EC';
      const isLoadingBr = typeof window.__isV19BranchLoading === 'function' && window.__isV19BranchLoading(curBr);
      const bMeta = ((window.T4_SBTET && window.T4_SBTET.branches) || []).find(x => x.code === curBr);
      if (isLoadingBr) {
        bodyHtml = `<div class="book-hook">
          <div class="book-hook-lbl">⏳ Loading ${escapeHtml(curBr)} Chapters &amp; Topics…</div>
          <p>Fetching official textbook sections for <strong>${escapeHtml(subj.code)} — ${escapeHtml(subj.name)}</strong>. This view will update automatically.</p>
        </div>`;
      } else if (subj.isAuthored || subj.isOutline || (u && (u.topics || u.body))) {
        const badgeLbl = (bMeta && bMeta.isNew26)
          ? 'C-26 Syllabus Pending Official Release'
          : (subj.syllabusStatus === 'provisional' || subj.isAuthored)
            ? 'Drafted Syllabus Outline'
            : 'Official Syllabus Unit Outline';
        const rawTopics = String((u && u.topics) || '').trim();
        const topicItems = rawTopics
          ? rawTopics.split(/[;\n•]+/).map(t => t.replace(/^\d+[\.\)]\s*/, '').trim()).filter(Boolean)
          : [];
        bodyHtml = `<div class="book-hook">
          <div class="book-hook-lbl">📋 ${escapeHtml(badgeLbl)}</div>
          ${u && u.body ? `<p>${escapeHtml(u.body)}</p>` : ''}
          <p>${bMeta && bMeta.isNew26
            ? 'TG SBTET has not yet published the full official C-26 chapter notes for this branch. Use the unit outline below or Ask Study AI for guided explanations.'
            : 'Full textbook prose for this branch course is not bundled yet. Below is the unit syllabus outline — click Ask AI next to any topic for an instant step-by-step lesson, or attach your own PDF/notes.'}</p>
        </div>
        ${topicItems.length ? `<article class="book-section">
          <div class="book-sec-head"><h2 class="book-sec-title">Unit ${bookUidx + 1} Syllabus Topics (${topicItems.length})</h2></div>
          <div style="display:flex;flex-direction:column;gap:8px;margin-top:8px;">
            ${topicItems.map((tp, ti) => {
              const safeAsk = escapeHtml(String(subj.code + ' Unit ' + (bookUidx + 1) + ': ' + tp).replace(/['\\\n\r]/g, ''));
              return `<div style="display:flex;align-items:center;justify-content:space-between;gap:10px;padding:10px 12px;border:1px solid var(--border);border-radius:10px;background:var(--surface-2);">
                <span style="font-size:13.5px;line-height:1.45;"><strong>${ti + 1}.</strong> ${escapeHtml(tp)}</span>
                <button type="button" class="book-ask-mini" data-on-click="openAiDrawer('${safeAsk}','${escapeHtml(subj.id)}')">Ask AI ✦</button>
              </div>`;
            }).join('')}
          </div>
        </article>` : ''}`;
      } else {
        bodyHtml = `<div class="book-hook">
          <div class="book-hook-lbl">Custom Added Unit</div>
          <p>This is a custom unit you added to <strong>${escapeHtml(subj.code)}</strong>. Click <strong>+ Add Book / Note</strong> to attach full chapter notes here, or use the scratchpad below.</p>
        </div>`;
      }
    } else {
      const showQuick = bookMode === 'quick';
      const showSections = bookMode === 'all';
      const showFormulasOnly = bookMode === 'formulas';
      const showQa = bookMode === 'all' || bookMode === 'qa';
      const showCards = bookMode === 'all' || bookMode === 'cards';
      const showQuiz = bookMode === 'all' || bookMode === 'quiz';

      if (window.v6BuildChapterTopHtml) {
        bodyHtml += window.v6BuildChapterTopHtml(subj, u, uKey, ch);
      }
      if (showQuick && window.v6BuildQuickRevisionHtml) {
        bodyHtml += window.v6BuildQuickRevisionHtml(subj, u, uKey, ch);
      }

      if (showSections) {
        if (ch.hook) {
          bodyHtml += `<div class="book-hook">
            <div class="book-hook-lbl">✦ Big Picture · Why This Matters</div>
            ${formatRich(ch.hook)}
          </div>`;
        }
        if (ch.svg && BOOK_SVGS[ch.svg]) {
          bodyHtml += `<figure class="book-svg-wrap">
            ${BOOK_SVGS[ch.svg]}
            <figcaption class="book-svg-cap">Figure ${bookUidx + 1}.1 — Interactive Vector Concept Diagram (${escapeHtml(subj.code)} · Unit ${bookUidx + 1})</figcaption>
          </figure>`;
        }
        if (u && u.topics) {
          bodyHtml += `<details style="margin-bottom:14px;border:1px solid var(--border);border-radius:var(--radius-sm);padding:8px 12px;background:var(--surface-2);font-size:12px;">
            <summary style="cursor:pointer;font-weight:700;color:var(--text-2);">Official TG SBTET C-24 Syllabus Checklist for Unit ${bookUidx + 1}</summary>
            <div style="margin-top:6px;color:var(--text-2);line-height:1.55;">${escapeHtml(u.topics)}</div>
          </details>`;
        }
        (ch.sections || []).forEach((sec, si) => {
          const askQuery = sec.title.replace(/^\d+\.\s*/, '');
          bodyHtml += `<article class="book-section" id="bsec_${subj.id}_${uKey}_${si}">
            <div class="book-sec-head">
              <h2 class="book-sec-title">${escapeHtml(sec.title)}</h2>
              <div class="v6-sec-actions">
                <button class="v6-read-btn ${(state.bookTopicDone && state.bookTopicDone[subj.id+':'+uKey+':'+si]) ? 'done' : ''}" data-on-click="v6ToggleTopicRead('${escapeHtml(subj.id)}','${uKey}',${si})">${(state.bookTopicDone && state.bookTopicDone[subj.id+':'+uKey+':'+si]) ? '✓ Read' : 'Mark Read'}</button>
                <button class="book-ask-mini" data-on-click="openAiDrawer('${escapeHtml(askQuery.replace(/['\\\n\r]/g, ''))}', '${escapeHtml(subj.id)}')">Ask AI ✦</button>
              </div>
            </div>
            ${typeof window.v8RenderBookTopicHtml === 'function'
              ? `<div class="book-prose">${window.v8RenderBookTopicHtml(subj, u, uKey, ch, sec, si)}</div>`
              : `<div class="book-prose">${formatRich(sec.body)}</div>`}
            ${(typeof window.v8RenderBookTopicHtml !== 'function' && sec.formula) ? `<div class="book-formula">
              <span class="book-formula-lbl">Key Formula / Equation</span>${window.v6FormatFormulaHtml ? window.v6FormatFormulaHtml(sec.formula) : escapeHtml(sec.formula)}
              <button class="book-copy-btn" data-on-click="copyBookSnippet('formula','${escapeHtml(subj.id)}','${uKey}',${si})">Copy</button>
            </div>` : ''}
            ${(typeof window.v8RenderBookTopicHtml === 'function' && sec.formula) ? `<div style="display:flex;justify-content:flex-end;margin-top:-6px;margin-bottom:4px"><button class="v8-mode-btn" style="font-size:11px;padding:3px 8px" data-on-click="copyBookSnippet('formula','${escapeHtml(subj.id)}','${uKey}',${si})">Copy Formula</button></div>` : ''}
            ${(typeof window.v8RenderBookTopicHtml === 'function' && sec.code) ? `<div style="display:flex;justify-content:flex-end;margin-top:-4px;margin-bottom:4px"><button class="v8-mode-btn" style="font-size:11px;padding:3px 8px" data-on-click="copyBookSnippet('code','${escapeHtml(subj.id)}','${uKey}',${si})">Copy Code</button></div>` : ''}
          </article>`;
        });
      }

      if (showFormulasOnly) {
        const fSecs = (ch.sections || []).filter(s => s.formula || s.table || s.code || s.tip);
        bodyHtml += `<div style="margin-bottom:10px;font-weight:750;font-size:15px;color:var(--teal);">⚡ Rapid Revision Sheet — Formulas, Tables, Code &amp; Exam Tips</div>`;
        if (!fSecs.length) {
          bodyHtml += `<p class="muted">No equations or code tables in this unit — switch to Full Chapter or Solved Q&amp;As.</p>`;
        } else {
          fSecs.forEach((sec, si) => {
            bodyHtml += `<div class="book-section">
              <div class="book-sec-title" style="margin-bottom:6px;">${escapeHtml(sec.title)}</div>
              ${sec.formula ? `<div class="book-formula"><span class="book-formula-lbl">Formula</span>${escapeHtml(sec.formula)}</div>` : ''}
              ${sec.table ? renderBookTable(sec.table) : ''}
              ${sec.code ? `<div class="book-code-wrap"><div class="book-code-bar"><span>${codeLangLabel(subj.id)}</span></div><pre class="book-code-pre">${escapeHtml(sec.code)}</pre></div>` : ''}
              ${sec.tip ? `<div class="book-tip"><strong>💡 Tip:</strong> ${formatRich(sec.tip).replace(/^<p>|<\/p>$/g, '')}</div>` : ''}
            </div>`;
          });
        }
      }

      if (showSections && window.TEXTBOOK_EXTRAS && window.TEXTBOOK_EXTRAS[subj.id] && window.TEXTBOOK_EXTRAS[subj.id][uKey]) {
        const tb = window.TEXTBOOK_EXTRAS[subj.id][uKey];
        const tbItems = Array.isArray(tb.topics) ? tb.topics : [];
        if (tbItems.length) {
          bodyHtml += `<article class="book-section tb-companion-card" style="border-left:4px solid #7c3aed;">
            <div class="book-sec-head" style="flex-wrap:wrap;gap:8px;">
              <h2 class="book-sec-title" style="font-size:16px;">📚 Complete Textbook Topics (Beyond SBTET C-24 Syllabus)</h2>
              <span class="badge" style="background:rgba(124,58,237,.12);color:#6d28d9;">Textbook Ref: ${escapeHtml(tb.ref || 'Standard Diploma Textbook')}</span>
            </div>
            <p class="muted" style="font-size:12.5px;margin:4px 0 12px;">These classic textbook topics are skipped or condensed in the official TG SBTET C-24 syllabus checklist, included here so you can study the complete chapter like a full textbook.</p>
            <div style="display:flex;flex-direction:column;gap:8px;">
              ${tbItems.map((it, ti) => {
                const safeAsk = escapeHtml(String(subj.code + ' Unit ' + (bookUidx + 1) + ' (Textbook Topic): ' + it.t).replace(/['\\\n\r]/g, ''));
                return `<details class="v11-check-card" style="padding:10px 12px;border:1px solid var(--border);border-radius:10px;background:var(--surface-2);">
                  <summary style="cursor:pointer;font-weight:750;font-size:13.5px;display:flex;align-items:center;justify-content:space-between;gap:8px;">
                    <span>${ti + 1}. ${escapeHtml(it.t)}</span>
                    <span class="badge badge-slate" style="font-size:10px;flex-shrink:0;">Textbook Extra</span>
                  </summary>
                  <div style="margin-top:8px;font-size:13px;line-height:1.58;color:var(--text);">
                    <p style="margin:0 0 6px;">${escapeHtml(it.d)}</p>
                    ${it.f ? `<div class="v8-math-display" style="margin:6px 0;font-size:12.5px;">${escapeHtml(it.f)}</div>` : ''}
                    <button type="button" class="book-ask-mini" style="margin-top:4px;" data-on-click="openAiDrawer('${safeAsk}','${escapeHtml(subj.id)}')">Ask AI for full derivation &amp; problems ✦</button>
                  </div>
                </details>`;
              }).join('')}
            </div>
          </article>`;
        }
      }

      if (showQa && ch.qa && ch.qa.length) {
        const filteredQa = ch.qa.map((item, qi) => ({ ...item, qi }))
          .filter(x => bookQaFilter === 'all' || x.m === bookQaFilter);
        bodyHtml += `
          <div class="book-block-heading">
            <h3>📝 Solved SBTET Exam Q&amp;As (${ch.qa.length})</h3>
            <div style="display:flex;gap:5px;flex-wrap:wrap;align-items:center;">
              <button class="mode-pill ${bookQaFilter === 'all' ? 'active' : ''}" data-on-click="setBookQaFilter('all')">All</button>
              <button class="mode-pill ${bookQaFilter === 1 ? 'active' : ''}" data-on-click="setBookQaFilter(1)">1M</button>
              <button class="mode-pill ${bookQaFilter === 3 ? 'active' : ''}" data-on-click="setBookQaFilter(3)">3M</button>
              <button class="mode-pill ${bookQaFilter === 5 ? 'active' : ''}" data-on-click="setBookQaFilter(5)">5M</button>
              <button class="btn btn-sm" data-on-click="toggleAllBookQa()">${bookQaOpenAll ? 'Hide Answers' : 'Reveal All'}</button>
            </div>
          </div>
          ${filteredQa.map(q => {
            const qKey = `${subj.id}_${uKey}_qa_${q.qi}`;
            const isOpen = bookQaOpenAll || openQaSet.has(qKey);
            const isDone = !!state.qaDone[qKey];
            const mCls = q.m === 1 ? 'qa-m1' : q.m === 3 ? 'qa-m3' : 'qa-m5';
            return `<div class="qa-card ${isOpen ? 'open' : ''} ${isDone ? 'practiced' : ''}">
              <button class="qa-q-btn" data-on-click="toggleBookQa('${qKey}')">
                <span class="qa-mark-tag ${mCls}">${q.m}M</span>
                <span style="flex:1;">${escapeHtml(q.q)}</span>
                <span style="font-size:11px;color:${isDone ? 'var(--emerald)' : 'var(--text-3)'};font-weight:700;">${isDone ? '✓ Done' : (isOpen ? '▲' : '▼ Answer')}</span>
              </button>
              <div class="qa-ans">
                <div>${formatRich(q.a)}</div>
                <div class="qa-ans-actions">
                  <button class="btn btn-sm ${isDone ? 'btn-soft' : ''}" data-on-click="toggleQaPracticed('${qKey}')">${isDone ? '✓ Practiced' : 'Mark Practiced (+5 XP)'}</button>
                  <button class="unit-mini-btn" data-on-click="copyUnitExplainPrompt('${escapeHtml(subj.code)}','Unit ${bookUidx + 1}','${escapeHtml(q.q.replace(/['\\\n\r]/g, ''))}')">Deeper Answer in Study Hub ↗</button>
                </div>
              </div>
            </div>`;
          }).join('')}`;
      }

      if (showCards && ch.cards && ch.cards.length) {
        bodyHtml += `
          <div class="book-block-heading">
            <h3>🃏 Quick Flip Flashcards (${ch.cards.length})</h3>
            <button class="btn btn-sm btn-soft" data-on-click="switchTab('boost')">Full Flashcard Deck →</button>
          </div>
          <div class="fc-grid">
            ${ch.cards.map((c, ci) => {
              const fk = `${subj.id}_${uKey}_fc_${ci}`;
              const mastered = (state.fcProgress[fk] || 0) >= 2;
              return `<div class="fc-card" data-on-click="__toggleFlip(this)">
                <div class="fc-inner">
                  <div class="fc-face fc-front">
                    <span class="fc-lbl">Card ${ci + 1} · Question ${mastered ? '· ★ Mastered' : ''}</span>
                    <div class="fc-text">${escapeHtml(c.q || c.f || c.front || '')}</div>
                    <span class="fc-hint"><span>Tap to flip ↻</span></span>
                  </div>
                  <div class="fc-face fc-back">
                    <span class="fc-lbl" style="color:var(--primary);">Answer</span>
                    <div class="fc-text">${escapeHtml(c.a || c.b || c.back || '')}</div>
                    <span class="fc-hint">
                      <span>Tap to flip back</span>
                      <button class="unit-mini-btn" data-on-click="event.stopPropagation();markInlineCard('${fk}')">${mastered ? '✓ Mastered' : 'Got it +5 XP'}</button>
                    </span>
                  </div>
                </div>
              </div>`;
            }).join('')}
          </div>`;
      }

      if (showQuiz && ch.quiz && ch.quiz.length) {
        let answered = 0, correct = 0;
        ch.quiz.forEach((qz, qi) => {
          const k = `${subj.id}_${uKey}_q${qi}`;
          if (unitQuizAnswers[k] !== undefined) {
            answered++;
            if (unitQuizAnswers[k] === qz.ans) correct++;
          }
        });
        const quizPassReq = Math.max(1, Math.ceil(ch.quiz.length * 0.67));
        bodyHtml += `
          <div class="book-block-heading">
            <h3>⚡ Unit ${bookUidx + 1} Check-Yourself Mini-Quiz (${ch.quiz.length} MCQs)</h3>
            ${answered === ch.quiz.length ? `<span class="badge ${correct >= quizPassReq ? 'badge-emerald' : 'badge-amber'} mono">Score: ${correct}/${ch.quiz.length} ${correct >= quizPassReq ? '· Passed! 🎉' : ''}</span>` : `<span class="muted" style="font-size:12px;">Score ${quizPassReq}/${ch.quiz.length}+ to auto-tick Quiz ✓ &amp; earn +25 XP</span>`}
          </div>
          ${ch.quiz.map((qz, qi) => {
            const k = `${subj.id}_${uKey}_q${qi}`;
            const picked = unitQuizAnswers[k];
            const isAns = picked !== undefined;
            return `<div class="quiz-q-card">
              <div class="quiz-q-text">Q${qi + 1}. ${escapeHtml(qz.q)}</div>
              <div class="quiz-opts">
                ${qz.opts.map((opt, oi) => {
                  let cls = '';
                  if (isAns) {
                    if (oi === qz.ans) cls = 'correct';
                    else if (oi === picked) cls = 'wrong';
                  }
                  return `<button class="quiz-opt ${cls}" ${isAns ? 'disabled' : ''} data-on-click="answerUnitQuiz('${escapeHtml(subj.id)}',${bookUidx},${qi},${oi})">
                    <strong>${String.fromCharCode(65 + oi)}.</strong> ${escapeHtml(opt)}
                  </button>`;
                }).join('')}
              </div>
              ${isAns ? `<div class="quiz-exp ${picked === qz.ans ? '' : 'bad'}">
                <strong>${picked === qz.ans ? '✓ Correct!' : '✗ Not quite.'}</strong> ${escapeHtml(qz.exp)}
              </div>` : ''}
            </div>`;
          }).join('')}
          ${answered > 0 ? `<button class="btn btn-sm" data-on-click="resetUnitQuiz('${escapeHtml(subj.id)}',${bookUidx})">↻ Retake Mini-Quiz</button>` : ''}`;
      }
    }

    // Personal scratchpad & linked custom books at end of unit
    bodyHtml += `
      <div class="book-block-heading">
        <h3>✍️ My Personal Notes for ${escapeHtml(subj.code)} Unit ${bookUidx + 1}</h3>
        <button class="btn btn-sm btn-soft" data-on-click="openAddBookModal('${escapeHtml(subj.id)}')">+ Add Full Chapter / PDF</button>
      </div>
      <textarea class="notes-area" style="width:100%;min-height:88px;" placeholder="Jot down shortcuts, professor hints, page numbers from library book, or viva points for Unit ${bookUidx + 1}... (Auto-saved & searched by Study AI!)" data-on-change="saveUnitNote('${escapeHtml(noteKey)}', this.value)">${escapeHtml(userNoteVal)}</textarea>
    `;

    const pCls = u && u.part === 'Mid-1' ? 'part-m1' : u && u.part === 'Mid-2' ? 'part-m2' : 'part-see';

    paneEl.innerHTML = `
      <div class="book-chap-header">
        <div class="book-chap-badges">
          <span class="subject-code" style="background:${escapeHtml(subj.color || '#2563eb')};color:#fff;border:none;">${escapeHtml(subj.code)}</span>
          <span class="badge badge-slate mono">Unit ${bookUidx + 1} of ${subj.units.length}</span>
          ${u && u.part ? `<span class="part-tag ${pCls}">${escapeHtml(u.part)}</span>` : ''}
          ${isHighSee ? `<span class="badge badge-amber">★ High-Yield SEE (20M Direct)</span>` : ''}
          ${subj.id === 'ec501' ? `<span class="badge badge-blue">📖 Open Book Exam</span>` : ''}
          ${u && u.co ? `<span class="badge badge-slate mono">${escapeHtml(u.co)}</span>` : ''}
        </div>
        <h1 class="book-chap-title">${escapeHtml(cleanTitle)}</h1>
        <div class="book-chap-sub">
          <span>${escapeHtml(subj.name)}</span>
          ${u && u.periods ? `<span>· ${u.periods} official syllabus periods</span>` : ''}
          ${ch ? `<span>· ${(ch.sections || []).length} deep topics · ${(ch.qa || []).length} solved Q&amp;As · ${(ch.quiz || []).length} MCQs</span>` : ''}
        </div>
        <div class="book-chap-nav">
          <div class="book-mode-pills">
            <button class="mode-pill ${bookMode === 'all' ? 'active' : ''}" data-on-click="setBookMode('all')">📖 Full Chapter</button>
            <button class="mode-pill ${bookMode === 'quick' ? 'active v6-mode-quick-active' : ''}" data-on-click="setBookMode('quick')">⚡ 1-Min Quick Revision</button>
            <button class="mode-pill ${bookMode === 'formulas' ? 'active' : ''}" data-on-click="setBookMode('formulas')">∑ Formulas &amp; Tables</button>
            <button class="mode-pill ${bookMode === 'qa' ? 'active' : ''}" data-on-click="setBookMode('qa')">📝 Q&amp;As (${ch && Array.isArray(ch.qa) ? ch.qa.length : 0})</button>
            <button class="mode-pill ${bookMode === 'cards' ? 'active' : ''}" data-on-click="setBookMode('cards')">🃏 Cards (${ch && Array.isArray(ch.cards) ? ch.cards.length : 0})</button>
            <button class="mode-pill ${bookMode === 'quiz' ? 'active' : ''}" data-on-click="setBookMode('quiz')">⚡ Quiz (${ch && Array.isArray(ch.quiz) ? ch.quiz.length : 0})</button>
          </div>
          <div style="display:flex;gap:5px;align-items:center;flex-wrap:wrap;">
            <button class="btn btn-sm btn-soft" data-on-click="openFullTextbookAi('${escapeHtml(subj.id)}', ${bookUidx})" title="Generate a full textbook-style chapter covering every official SLO &amp; standard textbook subtopic">📖 Full Textbook (AI)</button>
            <button class="btn btn-sm" data-on-click="stepBookFont(-1)" title="Smaller text">A−</button>
            <button class="btn btn-sm" data-on-click="stepBookFont(1)" title="Larger text">A+</button>
            <button class="btn btn-sm" ${prevDisabled} data-on-click="selectBookUnit('${escapeHtml(subj.id)}', ${bookUidx - 1})">← Prev</button>
            <button class="btn btn-sm" ${nextDisabled} data-on-click="selectBookUnit('${escapeHtml(subj.id)}', ${bookUidx + 1})">Next →</button>
          </div>
        </div>
      </div>

      ${u ? `<div class="book-mastery-bar">
        <div class="mastery-checks">
          <span class="muted" style="font-weight:700;font-size:11px;text-transform:uppercase;">Progress:</span>
          <button class="mchk-pill ${u.concept ? 'done' : ''}" style="--mc:var(--teal);" data-on-click="toggleUnitWithXp('${escapeHtml(subj.id)}','${escapeHtml(u.id)}','concept',20)">${u.concept ? '✓' : '○'} Concept Read</button>
          <button class="mchk-pill ${u.notes ? 'done' : ''}" style="--mc:var(--primary);" data-on-click="toggleUnitWithXp('${escapeHtml(subj.id)}','${escapeHtml(u.id)}','notes',15)">${u.notes ? '✓' : '○'} Notes Made</button>
          <button class="mchk-pill ${u.examQs ? 'done' : ''}" style="--mc:var(--amber);" data-on-click="toggleUnitWithXp('${escapeHtml(subj.id)}','${escapeHtml(u.id)}','examQs',20)">${u.examQs ? '✓' : '○'} Exam Qs</button>
          <button class="mchk-pill ${u.quiz ? 'done' : ''}" style="--mc:var(--emerald);" data-on-click="toggleUnitWithXp('${escapeHtml(subj.id)}','${escapeHtml(u.id)}','quiz',25)">${u.quiz ? '✓' : '○'} Quiz Passed</button>
        </div>
        <div style="display:flex;align-items:center;gap:6px;">
          <span class="muted" style="font-size:11px;">Confidence:</span>
          ${renderConfDots(subj.id, u.id, u.confidence || 0)}
        </div>
      </div>` : ''}

      <div class="book-body-inner">${bodyHtml}</div>

      <div class="book-chap-foot">
        <button class="btn" ${prevDisabled} data-on-click="selectBookUnit('${escapeHtml(subj.id)}', ${bookUidx - 1})">← Previous Unit</button>
        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          ${u && !u.concept ? `<button class="btn btn-primary" data-on-click="toggleUnitWithXp('${escapeHtml(subj.id)}','${escapeHtml(u.id)}','concept',20)">✓ Mark Concept Complete (+20 XP)</button>` : `<span class="badge badge-emerald">✓ Unit Read!</span>`}
          <button class="btn btn-soft" data-on-click="copyUnitExplainPrompt('${escapeHtml(subj.code)}','Unit ${bookUidx + 1}: ${escapeHtml(cleanTitle.replace(/['\\\n\r]/g, ''))}','Teach me this unit from basics with diagrams, analogies, and separate quick revision')">Ask Live Study AI ↗</button>
        </div>
        <button class="btn" ${nextDisabled} data-on-click="selectBookUnit('${escapeHtml(subj.id)}', ${bookUidx + 1})">Next Unit →</button>
      </div>
    `;
  }

  const _origRenderBook = renderBook;
  renderBook = function(){ if (isBookLegacyHidden()) return; _origRenderBook(); if(window.t4InjectBookExtras) window.t4InjectBookExtras(); if(window.v8HydrateSims) window.v8HydrateSims(); };

  function renderBookTable(tbl) {
    return `<div class="book-table-wrap"><table class="book-table">
      <thead><tr>${tbl.headers.map(h => `<th>${escapeHtml(h)}</th>`).join('')}</tr></thead>
      <tbody>${tbl.rows.map(r => `<tr>${r.map(c => `<td>${formatRich(c).replace(/^<p>|<\/p>$/g, '')}</td>`).join('')}</tr>`).join('')}</tbody>
    </table></div>`;
  }

  function renderCustomChapterPane(paneEl, subj, cb) {
    paneEl.innerHTML = `
      <div class="book-chap-header">
        <div class="book-chap-badges">
          <span class="badge badge-violet">📚 MY ADDED BOOK / NOTE</span>
          <span class="subject-code">${escapeHtml(subj.code)}</span>
          ${cb.source ? `<span class="badge badge-slate">Source: ${escapeHtml(cb.source)}</span>` : ''}
        </div>
        <h1 class="book-chap-title">${escapeHtml(cb.title)}</h1>
        <div class="book-chap-sub"><span>Saved locally in your browser · Automatically indexed by offline Study AI</span></div>
      </div>
      <div class="book-body-inner">
        ${cb.formulas ? `<div class="book-formula"><span class="book-formula-lbl">Key Formulas</span>${escapeHtml(cb.formulas)}</div>` : ''}
        <div class="book-prose">${formatRich(cb.body)}</div>
      </div>
      <div class="book-chap-foot">
        <button class="btn" data-on-click="selectBookUnit('${escapeHtml(subj.id)}', 0)">← Back to Built-in Chapters</button>
        <div style="display:flex;gap:8px;">
          <button class="btn btn-soft" data-on-click="openAiDrawer('${escapeHtml(cb.title.replace(/['\\\n\r]/g, ''))}', '${escapeHtml(subj.id)}')">Quiz / Ask AI on This</button>
          <button class="btn btn-danger" data-on-click="deleteCustomBook('${escapeHtml(cb.id)}')">Delete Note</button>
        </div>
      </div>
    `;
  }

  function renderMyBooksPane(paneEl) {
    const allSessionPdfs = Object.entries(sessionPdfs).flatMap(([sid, arr]) => arr.map(p => ({ ...p, sid })));
    paneEl.innerHTML = `
      <div class="book-chap-header">
        <div class="book-chap-badges"><span class="badge badge-violet">📚 MY PERSONAL LIBRARY</span></div>
        <h1 class="book-chap-title">My Added Books, Notes &amp; PDFs</h1>
        <div class="book-chap-sub">
          <span>Every custom chapter or imported .txt/.md file you add stays saved locally and is searchable inside <strong>Ask Study AI</strong>!</span>
        </div>
      </div>
      <div class="book-body-inner">
        <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:16px;">
          <button class="btn btn-primary" data-on-click="openAddBookModal('${escapeHtml(bookSid)}')">+ Add Book / Note / PDF</button>
          <button class="btn" data-on-click="selectBookUnit('${escapeHtml(bookSid)}', ${bookUidx})">← Back to Built-in Textbook</button>
        </div>

        <h3 style="margin:0 0 10px;font-size:15px;">✍️ Saved Custom Chapters &amp; Text Notes (${state.customBooks.length})</h3>
        ${state.customBooks.length ? state.customBooks.map(cb => {
          const s = state.subjects.find(x => x.id === cb.sid);
          return `<div class="custom-book-card">
            <div style="display:flex;justify-content:space-between;gap:10px;align-items:flex-start;flex-wrap:wrap;">
              <div>
                <span class="badge badge-violet mono">${escapeHtml(s ? s.code : cb.sid.toUpperCase())}</span>
                ${cb.source ? `<span class="muted" style="font-size:11.5px;margin-left:6px;">${escapeHtml(cb.source)}</span>` : ''}
                <div style="font-weight:750;font-size:15px;margin-top:4px;">${escapeHtml(cb.title)}</div>
                <div class="muted" style="font-size:12px;margin-top:3px;">${escapeHtml(cb.body.slice(0, 140))}${cb.body.length > 140 ? '…' : ''}</div>
              </div>
              <div style="display:flex;gap:6px;">
                <button class="btn btn-sm btn-primary" data-on-click="openCustomChapter('${escapeHtml(cb.id)}')">Read</button>
                <button class="btn btn-sm btn-danger" data-on-click="deleteCustomBook('${escapeHtml(cb.id)}')">Delete</button>
              </div>
            </div>
          </div>`;
        }).join('') : `<div class="card" style="padding:16px;text-align:center;color:var(--text-2);margin-bottom:16px;">
          No custom notes added yet — you already have <strong>all 48 official C-24 ECE units built right in</strong>! Click <strong>+ Add Book / Note / PDF</strong> anytime to add class notes, lecturer handouts, or a textbook PDF.
        </div>`}

        <h3 style="margin:20px 0 8px;font-size:15px;">📄 Active Session PDF Viewer (${allSessionPdfs.length})</h3>
        <p class="muted" style="font-size:12px;margin-bottom:10px;">Note: Local PDF files load instantly in-memory for this session via <code>URL.createObjectURL</code> (browser sandboxes don't permanently save multi-MB binary PDFs in <code>localStorage</code>). Your bookmarks &amp; text notes stay saved permanently!</p>
        ${allSessionPdfs.length ? allSessionPdfs.map(p => {
          const s = state.subjects.find(x => x.id === p.sid);
          return `<div class="pdf-embed-box">
            <div class="pdf-embed-bar">
              <span><strong>${escapeHtml(s ? s.code : '')}</strong> · 📄 ${escapeHtml(p.name)} <span class="muted">(${Math.round(p.size / 1024)} KB)</span></span>
              <button class="btn btn-sm btn-danger" data-on-click="removeSessionPdf('${escapeHtml(p.sid)}','${escapeHtml(p.id)}')">Close PDF</button>
            </div>
            <iframe src="${escapeHtml(p.url)}" title="${escapeHtml(p.name)}" style="width:100%;height:460px;border:none;background:#fff;"></iframe>
          </div>`;
        }).join('') : `<p class="muted" style="font-size:12.5px;">No PDF opened in this session. Use the <strong>Attach PDF</strong> tab inside <em>+ Add Book / Note / PDF</em> when you have a PDF file on your device.</p>`}

        ${state.pdfBookmarks.length ? `
          <h3 style="margin:18px 0 8px;font-size:15px;">🔖 Saved Textbook / PDF Bookmarks (${state.pdfBookmarks.length})</h3>
          ${state.pdfBookmarks.map(bm => {
            const s = state.subjects.find(x => x.id === bm.sid);
            return `<div style="display:flex;justify-content:space-between;align-items:center;padding:8px 12px;border:1px solid var(--border);border-radius:7px;margin-bottom:6px;background:var(--surface-2);font-size:12.5px;">
              <div><strong>${escapeHtml(s ? s.code : bm.sid)}</strong> · ${escapeHtml(bm.name)} ${bm.location ? `<span class="muted">(${escapeHtml(bm.location)})</span>` : ''}</div>
              <button class="btn btn-sm btn-danger" data-on-click="deletePdfBookmark('${escapeHtml(bm.id)}')">Remove</button>
            </div>`;
          }).join('')}
        ` : ''}
      </div>
    `;
  }

  // Book navigation & actions
  window.selectBookSubject = function (sid) {
    bookSid = sid;
    bookUidx = 0;
    bookView = 'unit';
    bookQaOpenAll = false;
    renderBook();
  };
  window.v20UnitBundle = function (sid, uidx) {
    try {
      var subs = getBookSubjList ? getBookSubjList() : [];
      var subj = null;
      for (var i = 0; i < subs.length; i++) { if (subs[i].id === sid) { subj = subs[i]; break; } }
      if (!subj) { for (var j = 0; j < state.subjects.length; j++) { if (state.subjects[j].id === sid) { subj = state.subjects[j]; break; } } }
      if (!subj || !subj.units || !subj.units[uidx]) return '';
      var u = subj.units[uidx];
      var secs = (window.V19_SECTIONS && window.V19_SECTIONS[sid] && window.V19_SECTIONS[sid][u.id]) || null;
      var topics = [];
      if (secs && secs.length) {
        for (var k = 0; k < secs.length; k++) topics.push({ title: secs[k].title, sid: sid });
      } else if (u.topics) {
        String(u.topics).split(/[;\n]/).forEach(function (t) { t = t.trim(); if (t) topics.push({ title: t, sid: sid }); });
      }
      if (!topics.length) return '';
      if (typeof window.V20_UNIT !== 'function') return '';
      return window.V20_UNIT({
        sid: sid,
        uid: u.id,
        unitName: u.title || u.name || ('Unit ' + (uidx + 1)),
        subject: subj.name || subj.title || '',
        topics: topics
      });
    } catch (e) { return ''; }
  };

  window.selectBookUnit = function (sid, idx) { try { var _old = document.getElementById('v20UnitHolder'); if (_old) _old.remove(); } catch (_) {} if (!getBookSubjList().some(x=>x.id===sid) && state.subjects.some(x=>x.id===sid)) { bookShowAllSubjs = true; if(window.T4_CTX && window.T4_CTX.sem){ window.T4_CTX.sem = 0; } }
    bookSid = sid;
    bookUidx = Math.max(0, idx);
    bookView = 'unit';
    bookQaOpenAll = false;
    if (activeTab !== 'book') {
      window.switchTab('book');
    } else {
      renderBook();
    }
    const pane = document.getElementById('bookReaderPane');
    try {
      if (pane && window.v20UnitBundle) {
        const bundle = window.v20UnitBundle(sid, Math.max(0, idx));
        if (bundle) {
          const holder = document.createElement('div');
          holder.id = 'v20UnitHolder';
          holder.innerHTML = bundle;
          pane.parentNode.insertBefore(holder, pane);
          if (window.v20VidBoot) window.v20VidBoot();
        }
      }
    } catch (_) {}
    if (pane && pane.scrollIntoView) pane.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };
  window.openCustomChapter = function (cid) {
    const cb = state.customBooks.find(x => x.id === cid);
    if (!cb) return;
    bookSid = cb.sid;
    bookCustomId = cid;
    bookView = 'custom';
    if (activeTab !== 'book') window.switchTab('book');
    else renderBook();
  };
  window.viewMyBooksPanel = function () {
    bookView = 'mybooks';
    if (activeTab !== 'book') window.switchTab('book');
    else renderBook();
  };
  window.toggleShowAllBookSubjs = function () {
    bookShowAllSubjs = !bookShowAllSubjs;
    renderBook();
  };
  window.setBookMode = function (m) {
    bookMode = m;
    renderBook();
  };
  window.setBookQaFilter = function (f) {
    bookQaFilter = f;
    renderBook();
  };
  window.toggleAllBookQa = function () {
    bookQaOpenAll = !bookQaOpenAll;
    renderBook();
  };
  window.toggleBookQa = function (qKey) {
    if (openQaSet.has(qKey)) openQaSet.delete(qKey);
    else openQaSet.add(qKey);
    renderBook();
  };
  window.toggleQaPracticed = function (qKey) {
    ensureTurn3State();
    const was = !!state.qaDone[qKey];
    state.qaDone[qKey] = !was;
    if (!was) awardXp(5, 'qa_' + qKey, 'Q&A practiced (+5 XP)');
    else saveState();
    renderBook();
  };
  window.markInlineCard = function (fk) {
    ensureTurn3State();
    state.fcProgress[fk] = 2;
    state.boost.cardsReviewed = (state.boost.cardsReviewed || 0) + 1;
    awardXp(5, 'fc_' + fk, 'Flashcard mastered (+5 XP)');
    renderBook();
  };
  window.stepBookFont = function (delta) {
    bookReaderFs = Math.max(12.5, Math.min(18.5, bookReaderFs + delta * 1));
    const pane = document.getElementById('bookReaderPane');
    if (pane) pane.style.setProperty('--reader-fs', bookReaderFs + 'px');
  };
  window.saveUnitNote = function (key, val) {
    ensureTurn3State();
    state.unitNotes[key] = val;
    rebuildAiIndex();
    saveState();
    if (val.trim()) awardXp(10, 'note_' + key, 'Personal unit note saved (+10 XP)');
    else showToast('Note updated');
  };
  window.toggleUnitWithXp = function (sid, uidVal, field, xpAmt) {
    const s = state.subjects.find(x => x.id === sid);
    const u = s && s.units.find(x => x.id === uidVal);
    if (!u) return;
    u[field] = !u[field];
    if (u[field]) awardXp(xpAmt, `u_${sid}_${uidVal}_${field}`, `Marked ${field} complete (+${xpAmt} XP)!`);
    else saveState();
    renderAll();
  };
  window.copyBookSnippet = function (kind, sid, uKey, si) {
    const sec = BOOK_DATA[sid] && BOOK_DATA[sid][uKey] && BOOK_DATA[sid][uKey].sections[si];
    if (!sec || !sec[kind]) return;
    copyTextOrShowModal(`${sid.toUpperCase()} ${uKey.toUpperCase()} ${kind}`, sec[kind]);
  };
  window.answerUnitQuiz = function (sid, uIdx, qi, oi) {
    const uKey = 'u' + (uIdx + 1);
    const ch = BOOK_DATA[sid] && BOOK_DATA[sid][uKey];
    if (!ch || !ch.quiz || !ch.quiz[qi]) return;
    unitQuizAnswers[`${sid}_${uKey}_q${qi}`] = oi;
    const isRight = oi === ch.quiz[qi].ans;
    // Check if whole unit mini-quiz done
    let allDone = true, score = 0;
    ch.quiz.forEach((qz, i) => {
      const a = unitQuizAnswers[`${sid}_${uKey}_q${i}`];
      if (a === undefined) allDone = false;
      else if (a === qz.ans) score++;
    });
    if (allDone) {
      ensureTurn3State();
      state.boost.quizzesDone = (state.boost.quizzesDone || 0) + 1;
      if (score === ch.quiz.length) state.boost.perfectQuizzes = (state.boost.perfectQuizzes || 0) + 1;
      const passReq = Math.max(1, Math.ceil(ch.quiz.length * 0.67));
      if (score >= passReq) {
        const s = state.subjects.find(x => x.id === sid);
        const u = s && s.units[uIdx];
        if (u) u.quiz = true;
        awardXp(25, `uquiz_${sid}_${uKey}`, `Passed Unit ${uIdx + 1} Quiz (${score}/${ch.quiz.length})! +25 XP 🎉`);
      } else {
        showToast(`Scored ${score}/${ch.quiz.length} (need ${passReq}) — review explanations & retry!`);
        saveState();
      }
      renderSidebarBadges();
    } else {
      showToast(isRight ? '✓ Correct!' : '✗ Check the explanation below');
    }
    renderBook();
  };
  window.resetUnitQuiz = function (sid, uIdx) {
    const uKey = 'u' + (uIdx + 1);
    const ch = BOOK_DATA[sid] && BOOK_DATA[sid][uKey];
    if (!ch || !ch.quiz) return;
    ch.quiz.forEach((_, i) => { delete unitQuizAnswers[`${sid}_${uKey}_q${i}`]; });
    renderBook();
  };
  window.openFullTextbookAi = function (sid, uIdx) {
    const subj = state.subjects.find(x => x.id === sid) || (window.t4GetBranchCourses ? (window.t4GetBranchCourses((window.T4_CTX && window.T4_CTX.branch) || 'EC', 0) || []).find(x => x.id === sid) : null);
    if (!subj) return;
    const u = (subj.units || [])[uIdx] || {};
    const uKey = 'u' + (uIdx + 1);
    const cur = (window.V6_CURRICULUM && window.V6_CURRICULUM[sid]) || null;
    const refs = cur && Array.isArray(cur.refs) && cur.refs.length ? cur.refs.slice(0, 2).join('; ') : 'standard diploma textbook';
    const offUnit = window.V11_OFFICIAL_SYLLABUS && window.V11_OFFICIAL_SYLLABUS[sid] && window.V11_OFFICIAL_SYLLABUS[sid].units && window.V11_OFFICIAL_SYLLABUS[sid].units[uKey];
    const sloText = offUnit && Array.isArray(offUnit.slos) && offUnit.slos.length
      ? offUnit.slos.map(o => o.code + ' ' + o.text).join(' | ')
      : (u.topics || '');
    const prompt = `Write a complete, textbook-depth chapter explanation for ${subj.code} ${subj.name} — ${u.title || ('Unit ' + (uIdx + 1))}. Reference textbooks: ${refs}. Cover EVERY official TG SBTET C-24 learning outcome AND standard skipped textbook subtopics: ${sloText}. Include: full definitions, physical/theoretical derivation, labeled comparison tables, step-by-step solved numerical examples, common exam mistakes, and 5 exam-ready Q&As (1M/3M/5M).`;
    if (typeof window.openAiDrawer === 'function') window.openAiDrawer(prompt, sid);
  };

  window.copyUnitExplainPrompt = function (code, unitLbl, question) { if(window.t4AskAiDirect){ window.t4AskAiDirect(`${code} ${unitLbl}: ${question}`); return; }
    const prompt = window.buildProfessorTopicPrompt(`Course: ${code} — ${unitLbl}\nTopic / Question: ${question}`, 'Curriculum: Official Telangana SBTET C-24 Diploma ECE.');
    copyTextOrShowModal('Study Question Note', prompt);
  };

  // Instant Book Search dropdown
  window.onBookSearchInput = function (val) {
    const q = (val || '').trim();
    const resEl = document.getElementById('bookSearchResults');
    const clrEl = document.getElementById('bookSearchClear');
    if (clrEl) clrEl.classList.toggle('show', q.length > 0);
    if (!resEl) return;
    if (q.length < 2) { resEl.classList.remove('open'); resEl.innerHTML = ''; return; }
    const hits = searchKnowledgeBase(q, 'all', 8);
    if (!hits.length) {
      resEl.innerHTML = `<div style="padding:12px;font-size:12.5px;color:var(--text-2);">
        No direct keyword match for "<strong>${escapeHtml(q)}</strong>".
        <button class="btn btn-sm btn-soft" style="margin-top:6px;" data-on-click="askFromSearch()">Ask Dual Study AI ✦</button>
      </div>`;
      resEl.classList.add('open');
      return;
    }
    resEl.innerHTML = hits.map(h => {
      const clickAttr = h.kind === 'custom'
        ? `openCustomChapter('${escapeHtml(h.cid)}');clearBookSearch();`
        : h.kind === 'lab'
          ? `openLabGuideModal('${escapeHtml(h.sid)}', ${h.expIdx});clearBookSearch();`
          : h.kind === 'rule'
            ? `switchTab('rules');clearBookSearch();`
            : `selectBookUnit('${escapeHtml(h.sid)}', ${h.uIdx});clearBookSearch();`;
      return `<button class="bsr-item" data-on-click="${clickAttr}">
        <div class="bsr-meta">${escapeHtml(h.badge)}</div>
        <div class="bsr-title">${escapeHtml(h.title)}</div>
        <div class="bsr-snip">${escapeHtml(h.snippet.slice(0, 125))}…</div>
      </button>`;
    }).join('') + `<button class="bsr-item" style="background:var(--violet-soft);color:var(--violet);font-weight:700;text-align:center;" data-on-click="askFromSearch()">✦ Ask Offline Study AI about "${escapeHtml(q)}"</button>`;
    resEl.classList.add('open');
  };
  window.clearBookSearch = function () {
    const inp = document.getElementById('bookSearchInp');
    const resEl = document.getElementById('bookSearchResults');
    const clrEl = document.getElementById('bookSearchClear');
    if (inp) inp.value = '';
    if (resEl) { resEl.classList.remove('open'); resEl.innerHTML = ''; }
    if (clrEl) clrEl.classList.remove('show');
  };
  window.askFromSearch = function () {
    const inp = document.getElementById('bookSearchInp');
    const q = inp ? inp.value.trim() : '';
    window.clearBookSearch();
    if (q) window.openAiDrawer(q, 'all');
  };

  // ==================== ADD MY BOOK / NOTES / PDF MODAL ====================
  window.openAddBookModal = function (defaultSid) {
    ensureTurn3State();
    const selSid = defaultSid || bookSid || 'ec501';
    const opts = state.subjects.map(s => `<option value="${escapeHtml(s.id)}" ${s.id === selSid ? 'selected' : ''}>${escapeHtml(s.code)} — ${escapeHtml(s.name)}</option>`).join('');
    const body = `
      <div class="modal-tab-bar">
        <button class="mode-pill active" id="abTabBtnWrite" data-on-click="switchAddBookTab('write')">✍️ Write / Paste Note</button>
        <button class="mode-pill" id="abTabBtnFile" data-on-click="switchAddBookTab('file')">📁 Import .txt / .md</button>
        <button class="mode-pill" id="abTabBtnPdf" data-on-click="switchAddBookTab('pdf')">📄 Attach Local PDF</button>
      </div>
      <div style="margin-bottom:10px;">
        <label style="display:block;font-size:12px;font-weight:650;margin-bottom:4px;">Subject</label>
        <select id="abSubjSelect" class="inline-input" style="width:100%;border:1px solid var(--border-strong);padding:7px 10px;border-radius:7px;background:var(--surface-2);">${opts}</select>
      </div>

      <div id="abPaneWrite">
        <div style="margin-bottom:9px;">
          <label style="display:block;font-size:12px;font-weight:650;margin-bottom:4px;">Book Chapter / Topic Title *</label>
          <input id="abTitle" type="text" placeholder="e.g. EC-501 Official Handout — Unit 5 Case Studies" style="width:100%;padding:8px 10px;border:1px solid var(--border-strong);border-radius:7px;background:var(--surface-2);color:var(--text);">
        </div>
        <div style="margin-bottom:9px;">
          <label style="display:block;font-size:12px;font-weight:650;margin-bottom:4px;">Author / Book Source (optional)</label>
          <input id="abSource" type="text" placeholder="e.g. SBTET Handout / Samir Palnitkar Ch.4 / Class Notes" style="width:100%;padding:7px 10px;border:1px solid var(--border-strong);border-radius:7px;background:var(--surface-2);color:var(--text);">
        </div>
        <div style="margin-bottom:9px;">
          <label style="display:block;font-size:12px;font-weight:650;margin-bottom:4px;">Key Formulas / Code Snippet (optional)</label>
          <textarea id="abFormulas" rows="2" placeholder="Paste any key equations or shortcuts..." style="width:100%;padding:7px 10px;border:1px solid var(--border-strong);border-radius:7px;background:var(--surface-2);color:var(--text);font-family:var(--font-mono);font-size:12px;"></textarea>
        </div>
        <div>
          <label style="display:block;font-size:12px;font-weight:650;margin-bottom:4px;">Explanation / Notes Body * (supports **bold**, bullet -, \`code\`)</label>
          <textarea id="abBody" rows="6" placeholder="Paste text copied from any handout, website, or your own notes... Automatically becomes searchable inside Ask Study AI!" style="width:100%;padding:8px 10px;border:1px solid var(--border-strong);border-radius:7px;background:var(--surface-2);color:var(--text);font-size:13px;"></textarea>
        </div>
      </div>

      <div id="abPaneFile" style="display:none;">
        <p class="muted" style="font-size:12.5px;margin-bottom:10px;">Import any local <strong>.txt</strong> or <strong>.md</strong> notes file — saved permanently in browser storage and searchable by Study AI!</p>
        <input id="abTxtFile" type="file" accept=".txt,.md,.text,.csv" style="width:100%;padding:14px;border:2px dashed var(--border-strong);border-radius:8px;background:var(--surface-2);" data-on-change="previewTxtImport(this)">
        <div id="abTxtStatus" class="muted" style="font-size:12px;margin-top:8px;"></div>
      </div>

      <div id="abPanePdf" style="display:none;">
        <div style="padding:9px 12px;border-radius:7px;background:var(--amber-soft);border-left:3px solid var(--amber);font-size:12px;margin-bottom:11px;">
          <strong>Honest Offline Note:</strong> Browser storage can't permanently store giant binary PDFs across reloads. Picking a PDF here opens it right inside the app for this session AND saves its filename bookmark permanently!
        </div>
        <div style="margin-bottom:10px;">
          <label style="display:block;font-size:12px;font-weight:650;margin-bottom:4px;">Pick a Local .PDF File (Session Viewer)</label>
          <input id="abPdfFile" type="file" accept=".pdf,application/pdf" style="width:100%;padding:12px;border:2px dashed var(--border-strong);border-radius:8px;background:var(--surface-2);">
        </div>
        <div>
          <label style="display:block;font-size:12px;font-weight:650;margin-bottom:4px;">Or Save a Textbook / Drive Folder Bookmark Name</label>
          <input id="abPdfBookmark" type="text" placeholder="e.g. B.P. Lathi Signals &amp; Systems (My Laptop / Downloads)" style="width:100%;padding:7px 10px;border:1px solid var(--border-strong);border-radius:7px;background:var(--surface-2);color:var(--text);">
        </div>
      </div>
    `;
    const foot = `
      <button class="btn" data-on-click="closeModal()">Cancel</button>
      <button class="btn btn-primary" id="abSaveBtn" data-on-click="saveAddBookModal()">Save to My Library (+20 XP)</button>
    `;
    openModal('Add My Book, Handout or Notes', body, foot);
    window._abActiveTab = 'write';
  };

  window.switchAddBookTab = function (t) {
    window._abActiveTab = t;
    ['write', 'file', 'pdf'].forEach(k => {
      const cap = k[0].toUpperCase() + k.slice(1);
      const b = document.getElementById('abTabBtn' + cap);
      const p = document.getElementById('abPane' + cap);
      if (b) b.classList.toggle('active', k === t);
      if (p) p.style.display = k === t ? 'block' : 'none';
    });
  };
  window.previewTxtImport = function (inp) {
    const f = inp && inp.files && inp.files[0];
    const st = document.getElementById('abTxtStatus');
    if (!f || !st) return;
    const reader = new FileReader();
    reader.onload = () => {
      const text = String(reader.result || '');
      document.getElementById('abTitle').value = f.name.replace(/\.(txt|md|text|csv)$/i, '');
      document.getElementById('abSource').value = 'Imported: ' + f.name;
      document.getElementById('abBody').value = text.slice(0, 60000);
      st.textContent = `✓ Loaded "${f.name}" (${text.length.toLocaleString()} chars). Click Save to My Library!`;
    };
    reader.readAsText(f);
  };
  window.saveAddBookModal = function () {
    ensureTurn3State();
    const sid = document.getElementById('abSubjSelect').value || bookSid;
    const tab = window._abActiveTab || 'write';
    if (tab === 'pdf') {
      const fi = document.getElementById('abPdfFile');
      const bm = (document.getElementById('abPdfBookmark').value || '').trim();
      const f = fi && fi.files && fi.files[0];
      if (!f && !bm) { showToast('Pick a PDF file or type a bookmark name'); return; }
      if (f) {
        const url = URL.createObjectURL(f);
        if (!sessionPdfs[sid]) sessionPdfs[sid] = [];
        sessionPdfs[sid].push({ id: uid(), name: f.name, size: f.size, url });
        if (!state.pdfBookmarks.some(x => x.sid === sid && x.name === f.name)) {
          state.pdfBookmarks.push({ id: uid(), sid, name: f.name, location: bm || 'Local Device PDF' });
        }
        const subj = state.subjects.find(x => x.id === sid);
        if (subj && subj.pdfStatus === 'none') subj.pdfStatus = 'uploaded';
      } else if (bm) {
        state.pdfBookmarks.push({ id: uid(), sid, name: bm, location: 'Saved Bookmark' });
      }
      awardXp(15, 'pdf_' + Date.now(), 'Book / PDF attached! (+15 XP)');
      closeModal();
      bookSid = sid;
      bookView = 'mybooks';
      if (activeTab !== 'book') window.switchTab('book');
      else renderBook();
      return;
    }
    const title = (document.getElementById('abTitle').value || '').trim();
    const body = (document.getElementById('abBody').value || '').trim();
    const source = (document.getElementById('abSource').value || '').trim();
    const formulas = (document.getElementById('abFormulas').value || '').trim();
    if (!title || !body) { showToast('Please enter both Title and Notes Body'); return; }
    const item = { id: uid(), sid, title, source, formulas, body, created: todayIso() };
    state.customBooks.push(item);
    rebuildAiIndex();
    awardXp(20, 'cbook_' + item.id, 'Added to My Library & AI Index! (+20 XP)');
    closeModal();
    bookSid = sid;
    bookCustomId = item.id;
    bookView = 'custom';
    if (activeTab !== 'book') window.switchTab('book');
    else renderBook();
  };
  window.deleteCustomBook = function (cid) {
    ensureTurn3State();
    state.customBooks = state.customBooks.filter(x => x.id !== cid);
    rebuildAiIndex();
    saveState();
    bookView = 'unit';
    showToast('Custom note deleted');
    renderBook();
  };
  window.removeSessionPdf = function (sid, pid) {
    const arr = sessionPdfs[sid] || [];
    const hit = arr.find(x => x.id === pid);
    if (hit && hit.url) { try { URL.revokeObjectURL(hit.url); } catch (e) {} }
    sessionPdfs[sid] = arr.filter(x => x.id !== pid);
    renderBook();
  };
  window.deletePdfBookmark = function (bid) {
    ensureTurn3State();
    state.pdfBookmarks = state.pdfBookmarks.filter(x => x.id !== bid);
    saveState();
    renderBook();
  };

  // ==================== LAB EXPERIMENT MINI-GUIDE MODAL (ALL 54 EXPS) ====================
  window.openLabGuideModal = function (lid, expIdx) {
    const lab = state.labs.find(x => x.id === lid);
    const guideArr = LAB_GUIDES[lid] || [];
    const g = guideArr[expIdx];
    const ex = lab && lab.experiments[expIdx];
    if (!lab || !g) { showToast('No built-in guide for this custom experiment yet.'); return; }
    const body = `
      <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:10px;">
        <span class="badge badge-violet mono">${escapeHtml(lab.code)} · Exp ${expIdx + 1}</span>
        ${ex && ex.co ? `<span class="badge badge-slate mono">${escapeHtml(ex.co)}</span>` : ''}
      </div>
      <div style="font-size:14.5px;font-weight:750;margin-bottom:8px;">${escapeHtml(ex ? ex.title : g.aim)}</div>
      <p style="font-size:13px;line-height:1.55;margin-bottom:10px;"><strong>Aim:</strong> ${escapeHtml(g.aim)}</p>
      <p style="font-size:12.5px;color:var(--text-2);margin-bottom:10px;"><strong>Tools / Apparatus:</strong> ${escapeHtml(g.tools)}</p>
      ${g.note ? `<div class="book-tip"><strong>🔌 Circuit &amp; Procedure Tip:</strong> ${formatRich(g.note).replace(/^<p>|<\/p>$/g, '')}</div>` : ''}
      ${g.code ? `<div class="book-code-wrap">
        <div class="book-code-bar">
          <span>${codeLangLabel(lid)}</span>
          <button class="book-copy-btn" style="position:static;background:#0f172a;color:#e2e8f0;border-color:#475569;" data-on-click="copyLabGuideCode('${escapeHtml(lid)}',${expIdx})">Copy Code</button>
        </div>
        <pre class="book-code-pre">${escapeHtml(g.code)}</pre>
      </div>` : ''}
      <div style="margin-top:12px;padding:10px 12px;border-radius:8px;background:var(--emerald-soft);border-left:3.5px solid var(--emerald);font-size:12.5px;line-height:1.5;">
        <strong>🎤 High-Yield Viva Q&amp;A:</strong><br>${formatRich(g.viva).replace(/^<p>|<\/p>$/g, '')}
      </div>
    `;
    const foot = `
      <button class="btn btn-soft" data-on-click="closeModal();openAiDrawer('${escapeHtml((ex ? ex.title : g.aim).replace(/['\\\n\r]/g, ''))}','all')">Ask Study AI ✦</button>
      ${ex && !ex.prep ? `<button class="btn btn-primary" data-on-click="markLabExpPrep('${escapeHtml(lid)}','${escapeHtml(ex.id)}')">Mark Code/Circuit Ready (+15 XP)</button>` : ''}
      <button class="btn" data-on-click="closeModal()">Close</button>
    `;
    openModal(`${lab.code} Lab Guide — Exp #${expIdx + 1}`, body, foot);
  };
  window.copyLabGuideCode = function (lid, expIdx) {
    const g = (LAB_GUIDES[lid] || [])[expIdx];
    if (g && g.code) copyTextOrShowModal(`${lid.toUpperCase()} Exp ${expIdx + 1} Code`, g.code);
  };
  window.markLabExpPrep = function (lid, eid) {
    const lab = state.labs.find(x => x.id === lid);
    const ex = lab && lab.experiments.find(x => x.id === eid);
    if (ex) {
      ex.prep = true;
      awardXp(15, `labprep_${lid}_${eid}`, 'Lab experiment prep marked (+15 XP)!');
      closeModal();
      renderAll();
    }
  };

  // ==================== TURN 3: OFFLINE SMART STUDY AI (BM25 / TF-IDF) ====================
  const AI_SYNONYMS = {
    scr: ['thyristor', 'silicon', 'controlled', 'rectifier', 'latching', 'holding', 'breakover'],
    ofc: ['optical', 'fiber', 'tir', 'snell', 'cladding', 'numerical', 'aperture', 'wdm'],
    tir: ['total', 'internal', 'reflection', 'critical', 'angle', 'fiber'],
    na: ['numerical', 'aperture', 'acceptance', 'cone'],
    fsm: ['finite', 'state', 'machine', 'moore', 'mealy', 'sequence', 'detector'],
    obe: ['open', 'book', 'ec501', 'handout', 'books'],
    bep: ['break', 'even', 'point', 'fixed', 'cost', 'contribution'],
    eoq: ['economic', 'order', 'quantity', 'inventory', 'abc'],
    ft: ['fourier', 'transform', 'spectrum', 'dirichlet'],
    fs: ['fourier', 'series', 'harmonic', 'parseval', 'trigonometric'],
    lt: ['laplace', 'transform', 'roc', 'initial', 'final', 'value'],
    zt: ['z-transform', 'discrete', 'unit', 'circle', 'roc'],
    ivt: ['initial', 'value', 'theorem'],
    fvt: ['final', 'value', 'theorem'],
    plc: ['programmable', 'logic', 'controller', 'ladder', 'scada', 'scan', 'timer'],
    iot: ['internet', 'things', 'mqtt', 'coap', 'netconf', 'yang', 'iiot', 'm2m'],
    ml: ['machine', 'learning', 'supervised', 'unsupervised', 'regression', 'classification'],
    ann: ['neural', 'network', 'perceptron', 'backpropagation', 'relu', 'sigmoid', 'mlp'],
    cnn: ['convolutional', 'pooling', 'image', 'kernel'],
    rnn: ['recurrent', 'lstm', 'sequence', 'gate'],
    pca: ['principal', 'component', 'eigenvalue', 'dimensionality'],
    svm: ['support', 'vector', 'hyperplane', 'margin', 'kernel'],
    knn: ['nearest', 'neighbors', 'euclidean'],
    pwm: ['analogwrite', 'duty', 'cycle', 'brightness', 'chopper'],
    uno: ['arduino', 'atmega328p', 'ra4m1', 'pinout', 'r4', 'wifi'],
    ultrasonic: ['hcsr04', 'hc-sr04', 'pulsein', 'distance', 'trig', 'echo'],
    hbridge: ['l293d', 'motor', 'reverse', 'direction'],
    cgpa: ['sgpa', 'grade', 'hybrid', 'percentage', 'pass', 'credits'],
    attendance: ['biometric', 'condonation', 'detained', '75', '65', '90', 'tad'],
    fees: ['650', '600', '3000', 'tatkal', 'condonation', '1250', 'notification'],
    blocking: ['non-blocking', 'always', 'sequential', 'combinational', 'procedural', 'race'],
    lvdt: ['displacement', 'differential', 'transformer', 'null', 'transducer']
  };
  const AI_STOP = new Set(['the','is','a','an','of','to','in','for','and','or','on','at','with','what','how','why','explain','define','tell','me','about','give','difference','between','compare','are','do','does','can','be','by','from','into','its','it','this','that','write','list','my','your','vs']);

  const C24_RULES_DOCS = [
    { id: 'r_att', title: 'TG SBTET C-24 Attendance & Condonation Rules', badge: 'C-24 Rule · Attendance', text: 'Biometric attendance Mon-Sat 7 periods x 50 min, 90 working days per semester. Formula: (TAD / 90) x 100. Full day = 6h, half day = 3h. >= 75% (67.5 days) regular eligible. 65% to <75% (58.5 days) medical condonation fee Rs 600. Below 65% detained. For VI-Sem EC-601 Industrial Training minimum attendance is strictly 90%!', formula: 'Attendance % = (Total Attended Days / 90) × 100  |  V-Sem ≥ 75%  |  VI-Sem EC-601 ≥ 90%' },
    { id: 'r_marks', title: 'C-24 CIE 60 + SEE 40 Exam & Hybrid Grading Pass Rules', badge: 'C-24 Rule · Grading', text: 'Every theory & lab course is 100 marks = CIE 60 (Mid-1 20M [U1-U2, 1h] + Mid-2 20M [U3-U4, 1h] + Internal 20M [Slip Test-1 5M, Slip Test-2 5M, Assignment 5M, Seminar/Quiz 5M]) + SEE 40 (2h theory / 3h lab; 20M directly from U5-U6 + 20M overall). Hybrid grade min(Absolute, Top k/8): A+=10 to D=4, E=0. Pass requires Total >= D-Hybrid AND SEE >= 35% of topper (abs 14/40) for theory, or >= 50% (abs 20/40) for practicals. Backlog grade capped at D (4). EC-501 is Open Book Exam (2 books allowed, U/A Qs only).', formula: 'Total = CIE(60) + SEE(40)  |  Eq % = (CGPA − 0.5) × 10  |  FCD ≥ 8.0 · First ≥ 6.5 · Second ≥ 4.0' },
    { id: 'r_fees', title: 'Nov/Dec 2026 Exam Fees, Helpdesk & Credits', badge: 'C-24 Rule · Fees & Credits', text: 'Total 120 credits (20/sem; Theory 2.5 cr, Lab/EC-510 1.25 cr, VI-Sem EC-601 20 cr). Lateral entry exempt 40 cr. Nov 2026 fee: Regular Rs 650, late +Rs 400, condonation Rs 600, Tatkal Rs 3000; VI-Sem IT Rs 1250 (incl. Rs 600 certificate, Tatkal Rs 3600). Mandatory online teacher feedback required for hall ticket. Helpdesk: 08031404549 / sbtet-helpdesk@telangana.gov.in.' },
    { id: 'r_proj', title: 'EC-510 Project Work & EC-601 Industrial Training Rubrics', badge: 'C-24 Rule · EC-510 / EC-601', text: 'EC-510 V-Sem Project (1.25 cr, 100M, 50% pass): I Spell Abstract 25, II Spell Final 25, Log Book 15, Record 15, Seminar 10, Viva Voce 10. EC-601 VI-Sem Industrial Training (24 weeks, 20 cr, 1000M, 50% pass, 90% min attendance): Mid-I 300 + Mid-II 300 + Inst Internal 300 (Rpt1 wk8: 50, Sem-I: 50, Rpt2 wk18: 50, Log book: 100, Sem-II: 50) + SEE 100 (Viva 50 + Demo 50, 3-member panel).' }
  ];

  let aiDocs = [];
  let aiIdf = {};
  let aiAvgLen = 1;

  function tokenize(text) {
    const raw = String(text || '').toLowerCase()
      .replace(/<=|>=|===|!==/g, m => m === '<=' ? ' nonblocking ' : ' ')
      .replace(/[^a-z0-9_+]+/g, ' ')
      .trim();
    if (!raw) return [];
    return raw.split(/\s+/).filter(w => w.length > 1 && !AI_STOP.has(w));
  }

  function expandQueryTokens(q) {
    const base = tokenize(q);
    const out = [...base];
    const ql = String(q || '').toLowerCase();
    if (ql.includes('<=') || ql.includes('non-blocking') || ql.includes('non blocking')) out.push('nonblocking', 'blocking', 'sequential');
    if (ql.includes('i_l') || ql.includes('i_h') || ql.includes('latching')) out.push('latching', 'holding', 'scr');
    if (ql.includes('hc-sr04') || ql.includes('hcsr04')) out.push('hc', 'sr04', 'ultrasonic', 'pulsein');
    if (ql.includes('z-transform') || ql.includes('z transform')) out.push('transform', 'roc', 'discrete', 'unit');
    for (const t of base) {
      if (AI_SYNONYMS[t]) {
        for (const syn of AI_SYNONYMS[t]) out.push(syn);
      }
    }
    return out;
  }

  function rebuildAiIndex() {
    aiDocs = [];
    for (const s of state.subjects) {
      const sd = BOOK_DATA[s.id];
      if (sd) {
        Object.entries(sd).forEach(([uKey, ch]) => {
          const uIdx = parseInt(uKey.slice(1), 10) - 1;
          const uObj = s.units[uIdx];
          const uTitle = uObj ? uObj.title : `Unit ${uIdx + 1}`;
          (ch.sections || []).forEach((sec, si) => {
            const tblTxt = sec.table ? sec.table.headers.join(' ') + ' ' + sec.table.rows.map(r => r.join(' ')).join(' ') : '';
            const full = `${s.code} ${s.name} ${uTitle} ${sec.title} ${sec.body || ''} ${sec.formula || ''} ${tblTxt} ${sec.tip || ''} ${sec.code || ''}`;
            aiDocs.push({
              kind: 'section', sid: s.id, uIdx, si,
              badge: `${s.code} · Unit ${uIdx + 1}`,
              title: sec.title.replace(/^\d+\.\s*/, ''),
              titleBoost: `${s.code} ${sec.title} ${uTitle}`,
              snippet: (sec.body || '').replace(/\*\*|\*|`/g, ''),
              body: sec.body || '',
              formula: sec.formula || '',
              code: sec.code || '',
              table: sec.table || null,
              tip: sec.tip || '',
              tokens: tokenize(full),
              tTokens: tokenize(`${s.code} ${sec.title} ${uTitle}`)
            });
          });
          (ch.qa || []).forEach((qa, qi) => {
            const full = `${s.code} ${uTitle} ${qa.q} ${qa.a}`;
            aiDocs.push({
              kind: 'qa', sid: s.id, uIdx, qi, marks: qa.m,
              badge: `${s.code} · U${uIdx + 1} · ${qa.m}M Solved Q&A`,
              title: qa.q,
              snippet: qa.a.replace(/\*\*|\*|`/g, ''),
              body: qa.a,
              tokens: tokenize(full),
              tTokens: tokenize(`${s.code} ${qa.q}`)
            });
          });
        });
      }
      // Personal unit notes
      for (let i = 0; i < 6; i++) {
        const nk = `${s.id}_u${i + 1}`;
        const nv = (state.unitNotes && state.unitNotes[nk]) ? state.unitNotes[nk].trim() : '';
        if (nv) {
          aiDocs.push({
            kind: 'unote', sid: s.id, uIdx: i,
            badge: `My Note · ${s.code} U${i + 1}`,
            title: `Personal Notes — ${s.code} Unit ${i + 1}`,
            snippet: nv, body: nv,
            tokens: tokenize(`${s.code} unit ${i + 1} ${nv}`),
            tTokens: tokenize(`${s.code} personal note`)
          });
        }
      }
    }
    // Custom books
    (state.customBooks || []).forEach(cb => {
      const s = state.subjects.find(x => x.id === cb.sid);
      const code = s ? s.code : cb.sid.toUpperCase();
      aiDocs.push({
        kind: 'custom', sid: cb.sid, cid: cb.id,
        badge: `My Book · ${code}`,
        title: cb.title,
        snippet: cb.body.replace(/\*\*|\*|`/g, ''),
        body: cb.body,
        formula: cb.formulas || '',
        tokens: tokenize(`${code} ${cb.title} ${cb.source || ''} ${cb.formulas || ''} ${cb.body}`),
        tTokens: tokenize(`${code} ${cb.title}`)
      });
    });
    // 54 Lab experiment guides
    Object.entries(LAB_GUIDES).forEach(([lid, arr]) => {
      const lab = state.labs.find(x => x.id === lid);
      const code = lab ? lab.code : lid.toUpperCase();
      arr.forEach((g, idx) => {
        const ex = lab && lab.experiments[idx];
        const ttl = ex ? ex.title : g.aim;
        aiDocs.push({
          kind: 'lab', sid: lid, expIdx: idx,
          badge: `${code} Lab · Exp #${idx + 1}`,
          title: ttl,
          snippet: `${g.aim} ${g.viva}`,
          body: `**Aim:** ${g.aim}\n**Tools:** ${g.tools}${g.note ? '\n**Tip:** ' + g.note : ''}\n**Viva:** ${g.viva}`,
          code: g.code || '',
          tokens: tokenize(`${code} lab experiment ${ttl} ${g.aim} ${g.tools} ${g.note || ''} ${g.viva} ${g.code || ''}`),
          tTokens: tokenize(`${code} ${ttl}`)
        });
      });
    });
    // C-24 Rules
    C24_RULES_DOCS.forEach(r => {
      aiDocs.push({
        kind: 'rule', sid: 'rules',
        badge: r.badge, title: r.title,
        snippet: r.text, body: r.text, formula: r.formula || '',
        tokens: tokenize(`${r.title} ${r.text} ${r.formula || ''}`),
        tTokens: tokenize(r.title)
      });
    });

    // BM25 IDF & term frequencies
    const df = {};
    let totalLen = 0;
    for (const d of aiDocs) {
      totalLen += d.tokens.length || 1;
      const tf = {};
      for (const w of d.tokens) tf[w] = (tf[w] || 0) + 1;
      d.tf = tf;
      d.tSet = new Set(d.tTokens);
      for (const w of Object.keys(tf)) df[w] = (df[w] || 0) + 1;
    }
    const N = aiDocs.length || 1;
    aiAvgLen = totalLen / N;
    aiIdf = {};
    for (const [w, c] of Object.entries(df)) {
      aiIdf[w] = Math.log(1 + (N - c + 0.5) / (c + 0.5));
    }
  }

  function searchKnowledgeBase(query, scopeSid = 'all', topK = 5) {
    if (!aiDocs.length) rebuildAiIndex();
    const qBase = tokenize(query);
    const qExpanded = expandQueryTokens(query);
    if (!qExpanded.length) return [];
    const baseSet = new Set(qBase);
    const k1 = 1.4, b = 0.65;
    const ql = String(query || '').toLowerCase();
    const scored = [];
    for (const d of aiDocs) {
      if (scopeSid && scopeSid !== 'all' && d.sid !== scopeSid) continue;
      let sc = 0;
      const dl = d.tokens.length || 1;
      const seen = new Set();
      for (const w of qExpanded) {
        if (seen.has(w)) continue;
        seen.add(w);
        const f = d.tf[w] || 0;
        const idf = aiIdf[w] || 0.2;
        const weight = baseSet.has(w) ? 1.0 : 0.35;
        if (f > 0) {
          sc += weight * idf * ((f * (k1 + 1)) / (f + k1 * (1 - b + b * (dl / aiAvgLen))));
        }
        if (d.tSet.has(w)) sc += weight * idf * 1.4;
      }
      // Exact phrase boost
      if (ql.length >= 4 && d.title.toLowerCase().includes(ql)) sc += 5.5;
      if (d.kind === 'section') sc *= 1.08;
      if (d.kind === 'custom') sc *= 1.15;
      if (sc > 0.25) scored.push({ ...d, score: sc });
    }
    scored.sort((a, b) => b.score - a.score);
    return scored.slice(0, topK);
  }

  const STARTER_DOUBTS = [
    'Blocking (=) vs Non-blocking (<=) in Verilog',
    'SCR latching current I_L vs holding current I_H',
    'Moore vs Mealy state machine difference',
    'Optical fiber TIR and Numerical Aperture formula',
    'Laplace Initial Value and Final Value theorem',
    'HC-SR04 ultrasonic sensor Arduino code & formula',
    'C-24 attendance, condonation & SEE pass rules',
    'MQTT vs CoAP protocols in IoT',
    'Confusion matrix Precision Recall F1 formula',
    'Break-even point formula & margin of safety',
    'Z-transform of a^n u[n] and ROC',
    'PLC scan cycle and ladder logic AND OR XOR'
  ];

  function buildAiAnswerHtml(entry) {
    // === V14 GROUNDING GATE (off-syllabus questions must never get a fake lesson) ===
    try { const _g = window.__v14GroundEntry && window.__v14GroundEntry(entry); if (_g === false) return window.__v14NotInSyllabusHtml(entry); } catch(_){}
    const hits = entry.hits || [];
    const safeQ = escapeHtml(entry.q.replace(/['\\\n\r]/g, ''));
    if (!hits.length) {
      return `<div class="ai-msg-bot">
        <div style="font-weight:750;margin-bottom:5px;">🔍 I couldn't find an exact match offline for "${escapeHtml(entry.q)}".</div>
        <p class="muted" style="font-size:12px;margin:0 0 8px;">Try simpler keywords (e.g., <code>SCR</code>, <code>LVDT</code>, <code>Verilog JK</code>, <code>Laplace</code>, <code>L293D</code>, <code>PCA</code>), add your own notes, or switch to Live Online AI mode above with your API key:</p>
        <div style="display:flex;gap:6px;flex-wrap:wrap;">
          <button class="btn btn-sm btn-primary" data-on-click="t4SetAiCfg('aiMode','online')">Switch to Online AI 🌐</button>
          <button class="btn btn-sm" data-on-click="saveAiDoubt('${safeQ}','${escapeHtml(entry.scope || 'ec503')}')">+ Save to Doubts Queue</button>
        </div>
      </div>`;
    }
    if (typeof window.buildTwoPartOfflineLesson === 'function') {
      // V14: never accept a lesson for an out-of-syllabus question
      const _chk = (typeof window.sbtetCheckInCurriculum === 'function')
        ? window.sbtetCheckInCurriculum(entry.q || '', entry.hits || []) : { inSyllabus: true };
      if (!_chk.inSyllabus) return (typeof window.__v14NotInSyllabusHtml === 'function')
        ? window.__v14NotInSyllabusHtml(entry) : window.buildTwoPartOfflineLesson(entry);
      const _tp = window.buildTwoPartOfflineLesson(entry); if (_tp) return `<div class="ai-msg-bot">${_tp}<div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:10px;padding-top:8px;border-top:1px solid var(--border);"><button class="btn btn-sm" data-on-click="saveAiDoubt('${safeQ}','${escapeHtml(entry.scope || 'ec503')}')">+ Save Doubt</button><button class="btn btn-sm" data-on-click="t4OpenSolver('att')">Open Visual Solvers ∑</button></div></div>`; }
    const primary = hits.find(h => h.kind === 'section' || h.kind === 'custom' || h.kind === 'rule' || h.kind === 'lab') || hits[0];
    const extras = hits.filter(h => h !== primary).slice(0, 3);
    const openBtn = primary.kind === 'custom'
      ? `<button class="btn btn-sm btn-soft" data-on-click="closeAiDrawer();openCustomChapter('${escapeHtml(primary.cid)}')">Open My Note →</button>`
      : primary.kind === 'lab'
        ? `<button class="btn btn-sm btn-soft" data-on-click="closeAiDrawer();openLabGuideModal('${escapeHtml(primary.sid)}',${primary.expIdx})">Open Lab Guide →</button>`
        : primary.kind === 'rule'
          ? `<button class="btn btn-sm btn-soft" data-on-click="closeAiDrawer();switchTab('rules')">Open C-24 Rules →</button>`
          : `<button class="btn btn-sm btn-soft" data-on-click="closeAiDrawer();selectBookUnit('${escapeHtml(primary.sid)}',${primary.uIdx})">Open Full Chapter →</button>`;

    return `<div class="ai-msg-bot">
      <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;flex-wrap:wrap;margin-bottom:5px;">
        <span class="badge badge-blue mono">${escapeHtml(primary.badge)}</span>
        <span class="muted" style="font-size:10.5px;">Offline Instant Match</span>
      </div>
      <div style="font-weight:800;font-size:14px;margin-bottom:5px;color:var(--text);">${escapeHtml(primary.title)}</div>
      <div class="book-prose" style="font-size:12.7px;">${formatRich(primary.body)}</div>
      ${primary.formula ? `<div class="book-formula" style="padding-right:14px;font-size:11.8px;"><span class="book-formula-lbl">Formula</span>${escapeHtml(primary.formula)}</div>` : ''}
      ${primary.code ? `<div class="book-code-wrap"><pre class="book-code-pre" style="font-size:11.2px;">${escapeHtml(primary.code)}</pre></div>` : ''}
      ${primary.tip ? `<div class="book-tip" style="font-size:12px;"><strong>💡 Tip:</strong> ${formatRich(primary.tip).replace(/^<p>|<\/p>$/g, '')}</div>` : ''}

      ${extras.length ? `
        <div style="margin-top:9px;font-size:11px;font-weight:800;text-transform:uppercase;color:var(--text-3);">Related Matches &amp; Solved Q&amp;As</div>
        ${extras.map(ex => {
          const jump = ex.kind === 'custom' ? `closeAiDrawer();openCustomChapter('${escapeHtml(ex.cid)}')`
            : ex.kind === 'lab' ? `closeAiDrawer();openLabGuideModal('${escapeHtml(ex.sid)}',${ex.expIdx})`
            : ex.kind === 'rule' ? `closeAiDrawer();switchTab('rules')`
            : `closeAiDrawer();selectBookUnit('${escapeHtml(ex.sid)}',${ex.uIdx})`;
          return `<div class="ai-match-card">
            <div style="display:flex;justify-content:space-between;gap:6px;align-items:center;">
              <span style="font-size:10px;font-weight:750;color:var(--primary);">${escapeHtml(ex.badge)}</span>
              <button class="unit-mini-btn" data-on-click="${jump}">Jump →</button>
            </div>
            <div style="font-size:12.2px;font-weight:700;margin-top:2px;">${escapeHtml(ex.title)}</div>
            <div style="font-size:11.7px;color:var(--text-2);margin-top:2px;">${escapeHtml(ex.snippet.slice(0, 170))}${ex.snippet.length > 170 ? '…' : ''}</div>
          </div>`;
        }).join('')}
      ` : ''}

      <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:10px;padding-top:8px;border-top:1px solid var(--border);">
        ${openBtn}
        <button class="btn btn-sm" data-on-click="saveAiDoubt('${safeQ}','${escapeHtml(primary.sid || 'ec503')}')">+ Save Doubt</button>
        <button class="btn btn-sm" data-on-click="t4OpenSolver('att')">Open Visual Solvers ∑</button>
      </div>
    </div>`;
  }

  function populateScopeSelect(elId, curVal) {
    const el = document.getElementById(elId);
    if (!el) return;
    const prev = curVal || el.value || 'all';
    el.innerHTML = `<option value="all">All 48 Units + 54 Labs + Rules + My Notes</option>` +
      state.subjects.map(s => `<option value="${escapeHtml(s.id)}">${escapeHtml(s.code)} — ${escapeHtml(s.name)}</option>`).join('') +
      state.labs.map(l => `<option value="${escapeHtml(l.id)}">${escapeHtml(l.code)} Lab</option>`).join('') +
      `<option value="rules">TG SBTET C-24 Rules &amp; Fees</option>`;
    el.value = prev;
  }

  function renderAiFeeds() {
    ensureTurn3State();
    populateScopeSelect('aiDrawerScope');
    populateScopeSelect('aiTabScope');
    const welcome = `<div class="ai-msg-bot">
      <div style="font-weight:800;font-size:14px;margin-bottom:4px;">👋 Hi! I'm your Instant Offline C-24 ECE Study AI.</div>
      <div style="font-size:12.5px;color:var(--text-2);margin-bottom:8px;">Ask any concept, formula, comparison, Verilog/Arduino/Python snippet, lab viva, or C-24 exam rule — I search all <strong>48 built-in units, 336 solved Q&amp;As, 54 lab guides &amp; your added notes</strong> in milliseconds!</div>
      <div class="ai-chips">
        ${STARTER_DOUBTS.slice(0, 6).map(d => `<button class="ai-chip" data-on-click="submitStudyAi('${escapeHtml(d.replace(/['\\\n\r]/g, ''))}')">${escapeHtml(d)}</button>`).join('')}
      </div>
    </div>`;

    const msgsHtml = welcome + state.aiHistory.map(entry =>
      `<div class="ai-msg-user">${escapeHtml(entry.q)}</div>${buildAiAnswerHtml(entry)}`
    ).join('');

    ['aiDrawerFeed', 'aiTabFeed'].forEach(id => {
      const el = document.getElementById(id);
      if (el) {
        el.innerHTML = msgsHtml;
        el.scrollTop = el.scrollHeight;
      }
    });

    const sideChips = document.getElementById('aiSidebarChips');
    if (sideChips) {
      sideChips.innerHTML = STARTER_DOUBTS.map(d =>
        `<button class="ai-chip" style="text-align:left;" data-on-click="submitStudyAi('${escapeHtml(d.replace(/['\\\n\r]/g, ''))}')">${escapeHtml(d)}</button>`
      ).join('');
    }
    const idxCount = document.getElementById('aiIndexStats');
    if (idxCount) {
      if (!aiDocs.length) rebuildAiIndex();
      idxCount.textContent = `${aiDocs.length} indexed chunks (48 chapters · 336 Q&As · 54 labs · ${state.customBooks.length} custom notes)`;
    }
  }

  window.openAiDrawer = function (prefillQuery, scopeSid) {
    ensureTurn3State();
    const bd = document.getElementById('aiDrawerBackdrop');
    const dr = document.getElementById('aiDrawer');
    if (bd) bd.classList.add('open');
    if (dr) dr.classList.add('open');
    populateScopeSelect('aiDrawerScope', scopeSid || 'all');
    renderAiFeeds();
    if (prefillQuery && prefillQuery.trim()) {
      window.submitStudyAi(prefillQuery.trim(), scopeSid || 'all');
    } else {
      const inp = document.getElementById('aiDrawerInput');
      if (inp) setTimeout(() => inp.focus(), 120);
    }
  };
  window.closeAiDrawer = function () {
    const bd = document.getElementById('aiDrawerBackdrop');
    const dr = document.getElementById('aiDrawer');
    if (bd) bd.classList.remove('open');
    if (dr) dr.classList.remove('open');
  };
  window.submitStudyAi = function (customQ, customScope, sourceElId) {
    ensureTurn3State();
    let q = customQ;
    let scope = customScope || 'all';
    if (!q && sourceElId) {
      const inp = document.getElementById(sourceElId);
      q = inp ? inp.value.trim() : '';
      if (inp) inp.value = '';
      const scEl = document.getElementById(sourceElId === 'aiTabInput' ? 'aiTabScope' : 'aiDrawerScope');
      if (scEl) scope = scEl.value || 'all';
    }
    if (!q) return;
    const hits = searchKnowledgeBase(q, scope, 5).map(h => ({
      kind: h.kind, sid: h.sid, uIdx: h.uIdx, cid: h.cid, expIdx: h.expIdx,
      badge: h.badge, title: h.title, snippet: h.snippet, body: h.body,
      formula: h.formula || '', code: h.code || '', tip: h.tip || ''
    }));
    state.aiHistory.push({ id: uid(), q, scope, hits });
    if (state.aiHistory.length > 20) state.aiHistory = state.aiHistory.slice(-20);
    state.boost.doubtsAsked = (state.boost.doubtsAsked || 0) + 1;
    awardXp(5, 'ai_' + Math.min(state.boost.doubtsAsked, 20), '');
    saveState(true);
    renderAiFeeds();
    renderBoostPill();
  };
  window.clearAiHistory = function () {
    ensureTurn3State();
    state.aiHistory = [];
    saveState();
    renderAiFeeds();
    showToast('AI chat cleared');
  };
  window.saveAiDoubt = function (q, targetSid) {
    const target = state.subjects.some(s => s.id === targetSid) || state.labs.some(l => l.id === targetSid) ? targetSid : 'ec503';
    state.doubts.unshift({ id: uid(), target, type: 'Concept', text: q, resolved: false });
    saveState();
    renderSidebarBadges();
    showToast('Saved to Doubts & Viva Queue ✓');
  };
  window.openStudyAiPrompt = function (q) {
    const prompt = window.buildProfessorTopicPrompt(`Topic / Doubt: ${q}`, 'Curriculum: Official Telangana SBTET C-24 Diploma ECE.');
    if(window.t4AskAiDirect) window.t4AskAiDirect(q);
  };

  // ==================== TURN 3: STUDY BOOST HUB (XP, STREAK, BADGES, LEITNER, QUIZ, CHEAT SHEET) ====================
  const QUOTES = [
    '“Small daily mastery beats midnight cramming. One unit today = 10% closer to Distinction!”',
    '“Engineers don’t just memorize circuits — they test why every single wire exists.”',
    '“Units 5 & 6 carry 20 direct marks in EVERY C-24 SEE paper. Nail them first!”',
    '“Active recall (flashcards + quizzes) boosts memory retention 2× faster than passive rereading.”',
    '“Consistency builds CGPA. Even 25 focused minutes keeps your streak alive!”'
  ];
  const LEVELS = [
    'Circuit Rookie', 'Breadboard Builder', 'Gate Apprentice', 'Signal Explorer',
    'RTL Coder', 'Thyristor Technician', 'Systems Architect', 'Embedded Ace',
    'Distinction Scholar', 'ECE Diploma Legend'
  ];

  let boostSubTab = 'cards'; // 'cards' | 'quiz' | 'cheat' | 'badges'
  let fcFilterSid = 'all';
  let fcDeckIdx = 0;
  let fcFlipped = false;
  let speedQuiz = null; // { qs: [], idx: 0, score: 0, answered: null, done: false, scope: 'all', count: 5 }
  let cheatFilterSid = 'all';
  let cheatHighOnly = true;

  function awardXp(amount, onceKey, toastMsg) {
    ensureTurn3State();
    if (onceKey && state.boost.xpLog[onceKey]) {
      saveState();
      return;
    }
    if (onceKey) state.boost.xpLog[onceKey] = 1;
    state.boost.xp = (state.boost.xp || 0) + amount;
    state.boost.dailyXp = (state.boost.dailyXp || 0) + amount;
    state.boost.lastDay = todayIso();
    saveState();
    renderBoostPill();
    if (toastMsg) showToast(toastMsg);
  }

  function getLevelInfo() {
    ensureTurn3State();
    const xp = state.boost.xp || 0;
    const perLv = 150;
    const lv = Math.floor(xp / perLv) + 1;
    const inLv = xp % perLv;
    const title = LEVELS[Math.min(lv - 1, LEVELS.length - 1)];
    return { xp, lv, inLv, perLv, pct: Math.round((inLv / perLv) * 100), title };
  }

  function computeBadges() {
    ensureTurn3State();
    const unitsRead = state.subjects.reduce((a, s) => a + s.units.filter(u => u.concept).length, 0);
    const highRead = state.subjects.reduce((a, s) => a + s.units.slice(4).filter(u => u.concept).length, 0);
    const verilogRead = (state.subjects.find(s => s.id === 'ec503')?.units || []).filter(u => u.concept).length;
    const ec501Read = (state.subjects.find(s => s.id === 'ec501')?.units || []).filter(u => u.concept).length;
    const labDone = state.labs.reduce((a, l) => a + l.experiments.filter(e => e.prep || e.performed).length, 0);
    const qaCount = Object.values(state.qaDone || {}).filter(Boolean).length;
    const b = state.boost;
    return [
      { icon: '📖', name: 'First Chapter', desc: 'Read your first built-in unit', ok: unitsRead >= 1 },
      { icon: '🧠', name: 'Deep Reader', desc: 'Complete 6 unit concepts', ok: unitsRead >= 6 },
      { icon: '🎯', name: 'High-Yield Hunter', desc: 'Read 4 U5/U6 SEE units', ok: highRead >= 4 },
      { icon: '⚡', name: 'Quiz Ace', desc: 'Finish a mini or speed quiz', ok: (b.quizzesDone || 0) >= 1 },
      { icon: '💯', name: 'Perfectionist', desc: 'Score 100% on any quiz', ok: (b.perfectQuizzes || 0) >= 1 },
      { icon: '🃏', name: 'Flashcard Pro', desc: 'Review 10 flashcards', ok: (b.cardsReviewed || 0) >= 10 },
      { icon: '✦', name: 'Doubt Explorer', desc: 'Ask Study AI 3 questions', ok: (b.doubtsAsked || 0) >= 3 },
      { icon: '✍️', name: 'Own Author', desc: 'Add a custom book/note', ok: (state.customBooks || []).length >= 1 },
      { icon: '💻', name: 'RTL & Code Ninja', desc: 'Read 3 EC-503 Verilog units', ok: verilogRead >= 3 },
      { icon: '🔬', name: 'Lab Ready', desc: 'Prep/perform 5 lab exps', ok: labDone >= 5 },
      { icon: '📝', name: 'Exam Warrior', desc: 'Practice 10 solved Q&As', ok: qaCount >= 10 },
      { icon: '🔥', name: '3-Day Streak', desc: 'Study 3 days in a row', ok: (b.streak || 0) >= 3 || ec501Read >= 4 }
    ];
  }

  function renderBoostPill() {
    ensureTurn3State();
    const lv = getLevelInfo();
    const pill = document.getElementById('xpTopbarText');
    if (pill) pill.textContent = `🔥 ${state.boost.streak || 1}d · Lv.${lv.lv} · ${lv.xp} XP`;
    const nb = document.getElementById('navBoostBadge');
    if (nb) nb.textContent = `Lv.${lv.lv}`;
  }

  function buildFlashcardDeck() {
    ensureTurn3State();
    const subjs = fcFilterSid === 'all' ? activeSubjects() : state.subjects.filter(s => s.id === fcFilterSid);
    const dueOnly = fcFilterSid === 'due';
    const listSubjs = dueOnly ? activeSubjects() : subjs;
    const deck = [];
    listSubjs.forEach(s => {
      const sd = BOOK_DATA[s.id];
      if (!sd) return;
      Object.entries(sd).forEach(([uKey, ch]) => {
        const uNum = parseInt(uKey.slice(1), 10);
        (ch.cards || []).forEach((c, ci) => {
          const fk = `${s.id}_${uKey}_fc_${ci}`;
          const lvl = state.fcProgress[fk] || 0; // 0=new, 1=learning, 2=mastered
          if (!dueOnly || lvl < 2) {
            deck.push({ fk, sid: s.id, code: s.code, color: s.color, uNum, q: c.q, a: c.a, lvl });
          }
        });
      });
    });
    return deck;
  }

  function renderBoost() {
    ensureTurn3State();
    renderBoostPill();
    const el = document.getElementById('boostContainer');
    if (!el) return;
    const lv = getLevelInfo();
    const goal = state.boost.dailyGoal || 80;
    const dailyPct = Math.min(100, Math.round(((state.boost.dailyXp || 0) / goal) * 100));
    const badges = computeBadges();
    const unlockedCnt = badges.filter(x => x.ok).length;
    const qQuote = QUOTES[new Date().getDate() % QUOTES.length];

    let inner = '';
    if (boostSubTab === 'cards') {
      const deck = buildFlashcardDeck();
      if (fcDeckIdx >= deck.length) fcDeckIdx = 0;
      const card = deck[fcDeckIdx];
      const masteredCnt = deck.filter(c => c.lvl >= 2).length;
      inner = `
        <div class="card" style="padding:18px;">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:12px;">
            <div>
              <h3 style="margin:0;font-size:16px;">🃏 Active-Recall Flip Flashcards</h3>
              <div class="muted" style="font-size:12px;">Leitner spaced-review · Tap card to flip Q ↔ A · ${masteredCnt}/${deck.length} mastered in deck</div>
            </div>
            <select style="padding:6px 10px;border-radius:7px;border:1px solid var(--border-strong);background:var(--surface-2);color:var(--text);font-size:12.5px;" data-on-change="setFcFilter(this.value)">
              <option value="all" ${fcFilterSid === 'all' ? 'selected' : ''}>All Active Subjects</option>
              <option value="due" ${fcFilterSid === 'due' ? 'selected' : ''}>Unmastered / Due Only</option>
              ${state.subjects.map(s => `<option value="${escapeHtml(s.id)}" ${fcFilterSid === s.id ? 'selected' : ''}>${escapeHtml(s.code)} — ${escapeHtml(s.name)}</option>`).join('')}
            </select>
          </div>
          ${card ? `
            <div class="big-fc-stage">
              <div style="display:flex;justify-content:space-between;font-size:11.5px;color:var(--text-3);margin-bottom:6px;">
                <span>Card <strong>${fcDeckIdx + 1}</strong> of ${deck.length} · <strong style="color:${escapeHtml(card.color)};">${escapeHtml(card.code)} Unit ${card.uNum}</strong></span>
                <span>${card.lvl === 2 ? '★ Mastered' : card.lvl === 1 ? '↻ Learning' : '○ New'}</span>
              </div>
              <div class="bar-track" style="height:5px;margin-bottom:12px;"><div class="bar-fill" style="width:${Math.round(((fcDeckIdx + 1) / deck.length) * 100)}%;background:var(--primary);"></div></div>
              <div class="big-fc-card ${fcFlipped ? 'flipped' : ''}" data-on-click="flipBigCard()">
                <div class="fc-inner">
                  <div class="fc-face fc-front">
                    <span class="badge badge-blue mono">${escapeHtml(card.code)} · UNIT ${card.uNum}</span>
                    <div class="fc-text">${escapeHtml(card.q)}</div>
                    <span class="muted" style="font-size:12px;">Click card to reveal answer ↻</span>
                  </div>
                  <div class="fc-face fc-back">
                    <span class="badge badge-emerald">ANSWER</span>
                    <div class="fc-text">${escapeHtml(card.a)}</div>
                    <span class="muted" style="font-size:11.5px;">Rate your recall below!</span>
                  </div>
                </div>
              </div>
              <div style="display:flex;justify-content:center;gap:8px;flex-wrap:wrap;margin-top:14px;">
                <button class="btn" data-on-click="stepBigCard(-1)">← Prev</button>
                <button class="btn" style="border-color:var(--rose);color:var(--rose);" data-on-click="rateBigCard('${card.fk}', 0)">Hard · Again</button>
                <button class="btn btn-soft" data-on-click="rateBigCard('${card.fk}', 1)">Good (+5 XP)</button>
                <button class="btn btn-primary" data-on-click="rateBigCard('${card.fk}', 2)">★ Easy / Mastered (+8 XP)</button>
                <button class="btn" data-on-click="shuffleBigCard()">🔀 Random</button>
              </div>
            </div>
          ` : `<div style="text-align:center;padding:28px;color:var(--emerald);font-weight:700;">🎉 Amazing! Every card in this filter is mastered! Switch back to "All Active Subjects" to review again.</div>`}
        </div>`;
    } else if (boostSubTab === 'quiz') {
      if (!speedQuiz) {
        inner = `<div class="card" style="padding:22px;max-width:640px;">
          <h3 style="margin:0 0 6px;font-size:17px;">⚡ Speed Quiz Challenge (144 Curated C-24 MCQs)</h3>
          <p class="muted" style="font-size:13px;margin-bottom:14px;">Test yourself across single subjects, all 6 active courses, or a <strong>High-Yield Units 5–6 SEE Sprint</strong>!</p>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-bottom:14px;">
            <div>
              <label style="display:block;font-size:11.5px;font-weight:700;margin-bottom:4px;">Topic Scope</label>
              <select id="sqScope" style="width:100%;padding:8px;border-radius:7px;border:1px solid var(--border-strong);background:var(--surface-2);color:var(--text);">
                <option value="all">All Active V-Sem Subjects</option>
                <option value="see_high">★ High-Yield SEE Only (Units 5 &amp; 6)</option>
                ${state.subjects.map(s => `<option value="${escapeHtml(s.id)}">${escapeHtml(s.code)} — ${escapeHtml(s.name)}</option>`).join('')}
              </select>
            </div>
            <div>
              <label style="display:block;font-size:11.5px;font-weight:700;margin-bottom:4px;">Questions</label>
              <select id="sqCount" style="width:100%;padding:8px;border-radius:7px;border:1px solid var(--border-strong);background:var(--surface-2);color:var(--text);">
                <option value="5">5 Questions (Quick Sprint)</option>
                <option value="10">10 Questions (Mid-Prep)</option>
                <option value="15">15 Questions (Full Boss Run)</option>
              </select>
            </div>
          </div>
          <button class="btn btn-primary" data-on-click="startSpeedQuiz()">Start Speed Quiz 🚀</button>
        </div>`;
      } else if (speedQuiz.done) {
        const pct = Math.round((speedQuiz.score / speedQuiz.qs.length) * 100);
        inner = `<div class="card" style="padding:24px;text-align:center;max-width:560px;margin:0 auto;">
          <div style="font-size:40px;">${pct >= 80 ? '🏆' : pct >= 50 ? '👏' : '📚'}</div>
          <h2 style="margin:6px 0;">Score: ${speedQuiz.score} / ${speedQuiz.qs.length} (${pct}%)</h2>
          <p class="muted" style="margin-bottom:14px;">${pct === 100 ? 'FLAWLESS! +40 Bonus XP awarded!' : pct >= 60 ? 'Solid mastery! +25 XP earned!' : 'Good practice! Review missed chapters in Study Book and retry!'}</p>
          <div style="display:flex;justify-content:center;gap:8px;flex-wrap:wrap;">
            <button class="btn btn-primary" data-on-click="quitSpeedQuiz()">New Challenge</button>
            <button class="btn" data-on-click="switchTab('book')">Open Study Book</button>
          </div>
        </div>`;
      } else {
        const cur = speedQuiz.qs[speedQuiz.idx];
        const ans = speedQuiz.answered;
        inner = `<div class="card" style="padding:20px;max-width:680px;margin:0 auto;">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;font-size:12px;">
            <span class="badge badge-blue mono">${escapeHtml(cur.code)} · Unit ${cur.uNum}</span>
            <span class="mono"><strong>Q ${speedQuiz.idx + 1}/${speedQuiz.qs.length}</strong> · Score: ${speedQuiz.score}</span>
          </div>
          <div class="bar-track" style="height:6px;margin-bottom:14px;"><div class="bar-fill" style="width:${Math.round(((speedQuiz.idx + 1) / speedQuiz.qs.length) * 100)}%;background:var(--emerald);"></div></div>
          <div style="font-size:16px;font-weight:750;margin-bottom:12px;line-height:1.4;">${escapeHtml(cur.q)}</div>
          <div class="quiz-opts">
            ${cur.opts.map((opt, oi) => {
              let cls = '';
              if (ans !== null) {
                if (oi === cur.ans) cls = 'correct';
                else if (oi === ans) cls = 'wrong';
              }
              return `<button class="quiz-opt ${cls}" ${ans !== null ? 'disabled' : ''} data-on-click="answerSpeedQuiz(${oi})"><strong>${String.fromCharCode(65 + oi)}.</strong> ${escapeHtml(opt)}</button>`;
            }).join('')}
          </div>
          ${ans !== null ? `
            <div class="quiz-exp ${ans === cur.ans ? '' : 'bad'}" style="margin-top:12px;">
              <strong>${ans === cur.ans ? '✓ Correct! (+5 XP)' : '✗ Wrong.'}</strong> ${escapeHtml(cur.exp)}
            </div>
            <div style="display:flex;justify-content:space-between;margin-top:12px;">
              <button class="btn btn-sm" data-on-click="selectBookUnit('${escapeHtml(cur.sid)}', ${cur.uNum - 1})">Read Chapter</button>
              <button class="btn btn-primary" data-on-click="nextSpeedQuizQ()">${speedQuiz.idx + 1 >= speedQuiz.qs.length ? 'Finish &amp; See Score →' : 'Next Question →'}</button>
            </div>
          ` : `<div style="margin-top:12px;"><button class="btn btn-sm" data-on-click="quitSpeedQuiz()">Quit Quiz</button></div>`}
        </div>`;
      }
    } else if (boostSubTab === 'cheat') {
      const subjs = cheatFilterSid === 'all' ? activeSubjects() : state.subjects.filter(s => s.id === cheatFilterSid);
      const items = [];
      subjs.forEach(s => {
        const sd = BOOK_DATA[s.id];
        if (!sd) return;
        Object.entries(sd).forEach(([uKey, ch]) => {
          const uNum = parseInt(uKey.slice(1), 10);
          if (cheatHighOnly && uNum < 5) return;
          (ch.sections || []).forEach(sec => {
            if (sec.formula || sec.tip) {
              items.push({ sid: s.id, code: s.code, color: s.color, uNum, title: sec.title, formula: sec.formula, tip: sec.tip });
            }
          });
        });
      });
      inner = `<div class="card" style="padding:18px;">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:12px;">
          <div>
            <h3 style="margin:0;font-size:16px;">∑ High-Yield Formula &amp; Exam-Tip Cheat Sheet (${items.length})</h3>
            <div class="muted" style="font-size:12px;">Last-night revision digest pulled live from your built-in C-24 textbook!</div>
          </div>
          <div style="display:flex;gap:7px;flex-wrap:wrap;align-items:center;">
            <button class="mode-pill ${cheatHighOnly ? 'active' : ''}" data-on-click="toggleCheatHigh()">${cheatHighOnly ? '★ Units 5–6 SEE Only' : 'All Units 1–6'}</button>
            <select style="padding:5px 9px;border-radius:7px;border:1px solid var(--border-strong);background:var(--surface-2);color:var(--text);font-size:12px;" data-on-change="setCheatFilter(this.value)">
              <option value="all" ${cheatFilterSid === 'all' ? 'selected' : ''}>All Active 6</option>
              ${state.subjects.map(s => `<option value="${escapeHtml(s.id)}" ${cheatFilterSid === s.id ? 'selected' : ''}>${escapeHtml(s.code)}</option>`).join('')}
            </select>
            <button class="btn btn-sm btn-soft" data-on-click="copyCheatSheet()">Copy All</button>
          </div>
        </div>
        ${items.length ? items.map(it => `
          <div style="padding:10px 0;border-bottom:1px solid var(--border);">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;">
              <div><span class="badge mono" style="background:${escapeHtml(it.color)};color:#fff;">${escapeHtml(it.code)} · U${it.uNum}</span> <strong style="font-size:13px;margin-left:5px;">${escapeHtml(it.title)}</strong></div>
              <button class="unit-mini-btn" data-on-click="selectBookUnit('${escapeHtml(it.sid)}', ${it.uNum - 1})">Open →</button>
            </div>
            ${it.formula ? `<div class="book-formula" style="padding-right:14px;margin:6px 0;font-size:12px;">${escapeHtml(it.formula)}</div>` : ''}
            ${it.tip ? `<div class="book-tip" style="margin:6px 0;font-size:12px;">💡 ${formatRich(it.tip).replace(/^<p>|<\/p>$/g, '')}</div>` : ''}
          </div>
        `).join('') : `<p class="muted">No formulas found for this filter — click "All Units 1–6" to view every unit!</p>`}
      </div>`;
    } else {
      inner = `<div class="card" style="padding:18px;">
        <h3 style="margin:0 0 12px;font-size:16px;">🏅 Achievement Badges (${unlockedCnt} / ${badges.length} Unlocked)</h3>
        <div class="badge-grid">
          ${badges.map(bg => `<div class="ach-card ${bg.ok ? 'unlocked' : ''}">
            <div style="font-size:24px;margin-bottom:4px;">${bg.icon}</div>
            <div style="font-weight:750;font-size:13px;color:var(--text);">${escapeHtml(bg.name)}</div>
            <div style="font-size:11.5px;color:var(--text-2);margin-top:2px;">${escapeHtml(bg.desc)}</div>
            <div style="font-size:10.5px;font-weight:750;margin-top:5px;color:${bg.ok ? 'var(--emerald)' : 'var(--text-3)'};">${bg.ok ? '✓ UNLOCKED' : '🔒 Locked'}</div>
          </div>`).join('')}
        </div>
      </div>`;
    }

    el.innerHTML = `
      <div class="boost-hero">
        <div>
          <div style="font-size:11px;font-weight:800;letter-spacing:.08em;text-transform:uppercase;color:#fde68a;">LEVEL ${lv.lv} · ${escapeHtml(lv.title)}</div>
          <div style="font-size:24px;font-weight:850;margin-top:2px;">${lv.xp.toLocaleString()} XP <span style="font-size:13px;font-weight:500;color:#cbd5e1;">(${lv.inLv}/${lv.perLv} to Lv.${lv.lv + 1})</span></div>
          <div class="boost-xp-track"><div class="boost-xp-fill" style="width:${lv.pct}%;"></div></div>
          <div style="font-size:12px;color:#e2e8f0;margin-top:9px;font-style:italic;">${qQuote}</div>
        </div>
        <div class="boost-stat-box">
          <div class="boost-stat-val">🔥 ${state.boost.streak || 1}d</div>
          <div class="boost-stat-lbl">Study Streak</div>
        </div>
        <div class="boost-stat-box">
          <div class="boost-stat-val">${state.boost.dailyXp || 0}/${goal}</div>
          <div class="boost-stat-lbl">Today's XP (${dailyPct}%)</div>
          <div style="margin-top:4px;"><button class="unit-mini-btn" style="background:rgba(255,255,255,.15);color:#fff;border-color:rgba(255,255,255,.3);" data-on-click="cycleDailyGoal()">Edit Goal</button></div>
        </div>
        <div class="boost-stat-box">
          <div class="boost-stat-val">${unlockedCnt}/${badges.length}</div>
          <div class="boost-stat-lbl">Badges Earned</div>
        </div>
      </div>

      <div style="display:flex;gap:7px;flex-wrap:wrap;margin-bottom:14px;">
        <button class="mode-pill ${boostSubTab === 'cards' ? 'active' : ''}" data-on-click="setBoostSubTab('cards')">🃏 Flip Flashcards (192)</button>
        <button class="mode-pill ${boostSubTab === 'quiz' ? 'active' : ''}" data-on-click="setBoostSubTab('quiz')">⚡ Speed Quiz (144 MCQs)</button>
        <button class="mode-pill ${boostSubTab === 'cheat' ? 'active' : ''}" data-on-click="setBoostSubTab('cheat')">∑ Formula Cheat-Sheet</button>
        <button class="mode-pill ${boostSubTab === 'badges' ? 'active' : ''}" data-on-click="setBoostSubTab('badges')">🏅 Badges (${unlockedCnt}/${badges.length})</button>
      </div>
      ${inner}
    `;
  }

  window.setBoostSubTab = function (t) { boostSubTab = t; renderBoost(); };
  window.cycleDailyGoal = function () {
    ensureTurn3State();
    const goals = [50, 80, 120, 180];
    const i = goals.indexOf(state.boost.dailyGoal || 80);
    state.boost.dailyGoal = goals[(i + 1) % goals.length];
    saveState();
    renderBoost();
    showToast(`Daily goal set to ${state.boost.dailyGoal} XP`);
  };
  window.setFcFilter = function (v) { fcFilterSid = v; fcDeckIdx = 0; fcFlipped = false; renderBoost(); };
  window.flipBigCard = function () { fcFlipped = !fcFlipped; renderBoost(); };
  window.stepBigCard = function (d) {
    const deck = buildFlashcardDeck();
    if (!deck.length) return;
    fcDeckIdx = (fcDeckIdx + d + deck.length) % deck.length;
    fcFlipped = false;
    renderBoost();
  };
  window.shuffleBigCard = function () {
    const deck = buildFlashcardDeck();
    if (!deck.length) return;
    fcDeckIdx = Math.floor(Math.random() * deck.length);
    fcFlipped = false;
    renderBoost();
  };
  window.rateBigCard = function (fk, lvl) {
    ensureTurn3State();
    state.fcProgress[fk] = lvl;
    state.boost.cardsReviewed = (state.boost.cardsReviewed || 0) + 1;
    if (lvl === 1) awardXp(5, '', 'Good recall! +5 XP');
    else if (lvl === 2) awardXp(8, '', 'Mastered! +8 XP ★');
    else { saveState(); showToast('Marked for repeat review'); }
    fcFlipped = false;
    const deck = buildFlashcardDeck();
    if (deck.length) fcDeckIdx = (fcDeckIdx + 1) % deck.length;
    renderBoost();
  };
  window.startSpeedQuiz = function () {
    const scope = (document.getElementById('sqScope')?.value) || 'all';
    const count = parseInt(document.getElementById('sqCount')?.value || '5', 10);
    const pool = [];
    const subjs = (scope === 'all' || scope === 'see_high') ? activeSubjects() : state.subjects.filter(s => s.id === scope);
    subjs.forEach(s => {
      const sd = BOOK_DATA[s.id];
      if (!sd) return;
      Object.entries(sd).forEach(([uKey, ch]) => {
        const uNum = parseInt(uKey.slice(1), 10);
        if (scope === 'see_high' && uNum < 5) return;
        (ch.quiz || []).forEach(q => pool.push({ ...q, sid: s.id, code: s.code, uNum }));
      });
    });
    for (let i = pool.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [pool[i], pool[j]] = [pool[j], pool[i]];
    }
    speedQuiz = { qs: pool.slice(0, Math.min(count, pool.length)), idx: 0, score: 0, answered: null, done: false };
    renderBoost();
  };
  window.answerSpeedQuiz = function (oi) {
    if (!speedQuiz || speedQuiz.answered !== null) return;
    speedQuiz.answered = oi;
    if (oi === speedQuiz.qs[speedQuiz.idx].ans) {
      speedQuiz.score++;
      awardXp(5, '', '');
    }
    renderBoost();
  };
  window.nextSpeedQuizQ = function () {
    if (!speedQuiz) return;
    if (speedQuiz.idx + 1 >= speedQuiz.qs.length) {
      speedQuiz.done = true;
      ensureTurn3State();
      state.boost.quizzesDone = (state.boost.quizzesDone || 0) + 1;
      if (speedQuiz.score === speedQuiz.qs.length) {
        state.boost.perfectQuizzes = (state.boost.perfectQuizzes || 0) + 1;
        awardXp(40, '', 'PERFECT SCORE! +40 Bonus XP 🏆');
      } else if (speedQuiz.score / speedQuiz.qs.length >= 0.6) {
        awardXp(25, '', 'Quiz Complete! +25 Bonus XP 🎉');
      } else {
        saveState();
      }
    } else {
      speedQuiz.idx++;
      speedQuiz.answered = null;
    }
    renderBoost();
  };
  window.quitSpeedQuiz = function () { speedQuiz = null; renderBoost(); };
  window.toggleCheatHigh = function () { cheatHighOnly = !cheatHighOnly; renderBoost(); };
  window.setCheatFilter = function (v) { cheatFilterSid = v; renderBoost(); };
  window.copyCheatSheet = function () {
    const subjs = cheatFilterSid === 'all' ? activeSubjects() : state.subjects.filter(s => s.id === cheatFilterSid);
    const lines = [`TG SBTET C-24 ECE — FORMULA CHEAT SHEET (${cheatHighOnly ? 'Units 5–6 High-Yield SEE' : 'Units 1–6'})\n`];
    subjs.forEach(s => {
      const sd = BOOK_DATA[s.id];
      if (!sd) return;
      Object.entries(sd).forEach(([uKey, ch]) => {
        const uNum = parseInt(uKey.slice(1), 10);
        if (cheatHighOnly && uNum < 5) return;
        (ch.sections || []).forEach(sec => {
          if (sec.formula) lines.push(`[${s.code} U${uNum}] ${sec.title}:\n${sec.formula}\n`);
        });
      });
    });
    copyTextOrShowModal('Formula Cheat Sheet', lines.join('\n'));
  };

  // Close search dropdown on outside click
  document.addEventListener('click', (e) => {
    const wrap = document.querySelector('.book-search-wrap');
    const res = document.getElementById('bookSearchResults');
    if (res && wrap && !wrap.contains(e.target)) res.classList.remove('open');
  });


  // ==================== TURN 4 DATA BUNDLE & ENGINES ====================
const T4_BUNDLE = window.__CORE_DATA.T4_BUNDLE;

/* ===== TURN 4 ENGINE PART 1: HYDRATION, VISUAL MATH, 22 INTERACTIVE SOLVERS & PRACTICE PAPERS ===== */
(function(){
  if (typeof T4_BUNDLE === 'undefined') return;

  // 1. Merge 10 new SVGs into BOOK_SVGS
  Object.assign(BOOK_SVGS, T4_BUNDLE.svgs_1_4);

  // 2. Normalize & merge all 24 Sem I-IV theory subjects (144 units) into BOOK_DATA
  function normUnit(u){
    const sv = u.solved ? (Array.isArray(u.solved) ? u.solved : [u.solved]) : [];
    const secs = (u.sections || []).map(s => ({
      title: s.title || s.t || s.h || 'Concept',
      body: s.body || s.b || '',
      formula: s.formula || s.f || '',
      table: s.table || s.tbl || null,
      code: s.code || '',
      tip: s.tip || s.note || ''
    }));
    // Find svg key either on unit or inside any section
    let svgKey = u.svg || '';
    if (!svgKey) {
      const found = (u.sections || []).find(s => s.svg);
      if (found) svgKey = found.svg;
    }
    return {
      hook: u.hook || u.overview || '',
      svg: svgKey,
      sections: secs,
      solved: sv,
      qa: (u.qa || []).map(q => ({
        marks: q.marks || (q.m ? (String(q.m)+'M') : '3M'),
        m: q.m || 3,
        q: q.q || '',
        a: q.a || ''
      })),
      cards: (u.cards || []).map(c => Array.isArray(c) ? {f:c[0], b:c[1]} : {f:c.f||c.q||c.front||'', b:c.b||c.a||c.back||''}),
      quiz: (u.quiz || []).map(qz => ({
        q: qz.q || '',
        opts: qz.opts || qz.o || [],
        ans: typeof qz.ans === 'number' ? qz.ans : (typeof qz.a === 'number' ? qz.a : 0),
        exp: qz.exp || qz.e || ''
      }))
    };
  }
  Object.keys(T4_BUNDLE.sem1_4_book).forEach(sid => {
    const raw = T4_BUNDLE.sem1_4_book[sid];
    BOOK_DATA[sid] = {};
    Object.keys(raw).forEach(uid => { BOOK_DATA[sid][uid] = normUnit(raw[uid]); });
  });

  // 3. Inject 48 rich step-by-step worked problems into Sem V units
  Object.keys(T4_BUNDLE.s5_solved).forEach(sid => {
    if (!BOOK_DATA[sid]) return;
    Object.keys(T4_BUNDLE.s5_solved[sid]).forEach(uid => {
      if (BOOK_DATA[sid][uid]) {
        const sv = T4_BUNDLE.s5_solved[sid][uid];
        BOOK_DATA[sid][uid].solved = Array.isArray(sv) ? sv : [sv];
      }
    });
  });

  // 4. Merge 16 Sem I-IV practical labs (97 guides) into LAB_GUIDES
  T4_BUNDLE.labs_1_4.forEach(l => { LAB_GUIDES[l.meta.id] = l.guides; });

  // 5. Global Master Catalog
  window.T4_SBTET = T4_BUNDLE.sbtet_all;
  window.T4_LAB_METAS_1_4 = T4_BUNDLE.labs_1_4.map(l => l.meta);
  window.T4_SEM1_4_META = T4_BUNDLE.sem1_4_meta;

  // Build subject entry in Turn 3 compatible schema for any Sem I-IV EC course
  window.t4BuildSubjectObj = function(m){
    const units = (m.units || []).map((u, idx) => {
      if (Array.isArray(u)) {
        return mkUnit(u[0]||('u'+(idx+1)), u[1]||('Unit '+(idx+1)), u[2]||12, u[3]||(idx<2?'Mid-1':idx<4?'Mid-2':'SEE ★'), u[4]||('CO'+(idx+1)), u[5]||'');
      }
      if (typeof u === 'string') {
        const part = idx<2 ? 'Mid-1' : (idx<4 ? 'Mid-2' : 'SEE ★');
        return mkUnit('u'+(idx+1), `Unit ${idx+1}: ${u}`, 12, part, 'CO'+(idx+1), u);
      }
      return mkUnit(
        u.id || ('u'+(idx+1)),
        u.title || (`Unit ${idx+1}`),
        u.periods || 12,
        u.part || (idx<2?'Mid-1':idx<4?'Mid-2':'SEE ★'),
        u.co || ('CO'+(idx+1)),
        u.topics || ''
      );
    });
    return {
      id: m.id, sem: m.sem, year: m.year, slot: m.slot || 'core',
      code: m.code, name: m.name, color: m.color || '#2563eb',
      credits: m.credits || 2.5, periods: m.periods || 75, ltp: m.ltp || '4:1:0',
      isOBE: !!(m.isOBE || m.obe), obe: !!(m.isOBE || m.obe), common: !!m.common,
      badgeNote: m.badgeNote || (m.isOBE ? 'Open Book Exam · Official TG SBTET C-24' : ''),
      prereq: m.prereq || '', pdfStatus: 'none', pdfFile: '', hours: 0, notes: '', open: false,
      marks: { mid1: '', mid2: '', internal: '', see: '' },
      cos: m.cos || [], refs: m.refs || [], branch: 'EC',
      units
    };
  };

  // Context state persisted inside localStorage; API keys live in sessionStorage only.
  const CTX_KEY = 'tg_sbtet_ctx_v4';
  const AI_KEY_SESSION = 'tg_sbtet_ai_key_session_v1';
  window.T4_CTX = Object.assign({
    scheme: 'C-24', branch: 'EC', sem: 0, // 0 = All Semesters (I-VI)
    bookmarkedCircs: [], customCircs: [], paperScores: [],
    aiMode: 'auto', aiProvider: 'gemini', aiKey: '', aiModel: 'gemini-2.5-flash', aiBaseUrl: ''
  }, (function(){
    try {
      const saved = JSON.parse(localStorage.getItem(CTX_KEY) || '{}') || {};
      if (saved.aiKey) {
        try { sessionStorage.setItem(AI_KEY_SESSION, String(saved.aiKey)); } catch(_){}
        delete saved.aiKey;
        try { localStorage.setItem(CTX_KEY, JSON.stringify(saved)); } catch(_){}
      }
      try {
        const sessKey = sessionStorage.getItem(AI_KEY_SESSION);
        if (sessKey) saved.aiKey = sessKey;
      } catch(_){}
      return saved;
    } catch(e){ return {}; }
  })());

  window.t4SaveCtx = function(){
    try {
      const safeCtx = Object.assign({}, window.T4_CTX);
      const key = typeof safeCtx.aiKey === 'string' ? safeCtx.aiKey : '';
      delete safeCtx.aiKey;
      localStorage.setItem(CTX_KEY, JSON.stringify(safeCtx));
      try {
        if (key.trim()) sessionStorage.setItem(AI_KEY_SESSION, key.trim());
        else sessionStorage.removeItem(AI_KEY_SESSION);
      } catch(_){}
    } catch(e){}
  };

  window.__isWikimediaUrl = function(raw){
    if (!raw || typeof raw !== 'string') return false;
    try {
      const u = new URL(raw);
      return u.protocol === 'https:' && (u.hostname === 'wikimedia.org' || u.hostname.endsWith('.wikimedia.org'));
    } catch(_){ return false; }
  };

  // Helper: HTML escape
  window.t4Esc = function(s){ return window.__escapeHtml(s); };

  // ===== VISUAL MATH EXPRESSION FORMATTER (NOT PLAIN TEXT!) =====
  window.formatMathExpr = function(raw){
    if (raw == null) return '';
    let s = window.t4Esc(String(raw));
    // Stacked fractions: [[num/den]]
    let guard = 0;
    while (s.includes('[[') && guard++ < 25) {
      const next = s.replace(/\[\[([^\[\]\/]+)\/([^\[\]]+)\]\]/g,
        '<span class="math-frac"><span class="num">$1</span><span class="den">$2</span></span>');
      if (next === s) break;
      s = next;
    }
    // Square root with overline bar: √(expr)
    s = s.replace(/√\(([^()]+)\)/g, '<span class="math-sqrt"><span class="rad">√</span><span class="bar">$1</span></span>');
    // Superscripts ^{...} and Subscripts _{...}
    s = s.replace(/\^\{([^{}]+)\}/g, '<sup>$1</sup>');
    s = s.replace(/_\{([^{}]+)\}/g, '<sub>$1</sub>');
    // Unicode neat spacing around arrows & symbols
    s = s.replace(/\s*⇒\s*/g, ' <strong style="color:var(--primary,#2563eb)">⇒</strong> ');
    s = s.replace(/\s*→\s*/g, ' <strong style="color:var(--primary,#2563eb)">→</strong> ');
    s = s.replace(/\s*≈\s*/g, ' ≈ ');
    return s;
  };

  // ===== VISUAL STEP-BY-STEP PROBLEM CARD =====
  window.renderStepCard = function(p, idx, opts){
    if (!p) return '';
    opts = opts || {};
    const givenHtml = (p.given && p.given.length)
      ? `<div class="math-given-row"><span class="math-given-lbl">Given</span>${p.given.map(g =>
          `<span class="math-chip"><b>${window.formatMathExpr(g.k)}:</b>${window.formatMathExpr(g.v)}</span>`).join('')}</div>`
      : '';
    const findHtml = p.find
      ? `<div class="math-find"><strong>To Find:</strong> ${window.formatMathExpr(p.find)}</div>`
      : '';
    const formulaHtml = p.formula
      ? `<div class="math-formula-box"><span class="lbl">Formula</span><span>${window.formatMathExpr(p.formula)}</span></div>`
      : '';
    const stepsHtml = (p.steps || []).map((st, i) => `
      <div class="math-step">
        <div class="math-step-num">${i+1}</div>
        <div class="math-step-body">
          <div class="math-step-lbl">${window.t4Esc(st.label || ('Step ' + (i+1)))}</div>
          <div class="math-step-expr">${window.formatMathExpr(st.expr)}</div>
          ${st.note ? `<div class="math-step-note">${window.formatMathExpr(st.note)}</div>` : ''}
        </div>
      </div>`).join('');
    const numBadge = typeof idx === 'number' ? `<span class="math-tag">Problem ${idx+1}</span>` : '';
    const examBadge = p.examTag ? `<span class="math-tag" style="background:rgba(217,119,6,.14);color:#b45309;border-color:rgba(217,119,6,.3)">${window.t4Esc(p.examTag)}</span>` : '';
    return `
      <div class="math-card">
        <div class="math-card-head">
          <div class="math-card-title">${numBadge}<span>${window.formatMathExpr(p.title || 'Worked Example')}</span></div>
          <div style="display:flex;gap:6px;align-items:center">${examBadge}${opts.solverBtn ? `<button class="t4-btn sm" data-on-click="t4OpenSolver('${opts.solverBtn}')">Open Interactive Solver →</button>` : ''}</div>
        </div>
        ${givenHtml}
        ${findHtml}
        ${formulaHtml}
        <div class="math-steps">${stepsHtml}</div>
        <div class="math-ans"><span>✓ Final Answer:</span><span>${window.formatMathExpr(p.ans)}</span></div>
      </div>`;
  };

  // ===== GET ACTIVE COURSES FOR CURRENT BRANCH & SEM =====
  /* v20.1 — the EC (core ECE) course map. EC was missing from T4_SBTET.branchMaps,
     which made t4GetBranchCourses('EC') fall through to the "return every course"
     path and list all five branches at once. */
  /* v20.2 — authored course registry for branches that have a published
     TG SBTET curriculum but no entry in T4_SBTET.branchMaps. */
  window.T4_BRANCH_SYLLABI = (function () {
    return {
    
      /* ---------------- MINING ---------------- */
      MN: {
        name: 'Mining Engineering', scheme: 'C-24', status: 'provisional',
        s3: [
          ['MN-302', 'Surface Mining Methods', ['Introduction to Mining & Surface Mining Systems', 'Open Cast Layout & Excavation Equipment', 'Bench Geometry & Material Handling', 'Drilling, Blasting & Explosives', 'Haulage, Dumping & Mine Transport', 'Safety in Surface Mining']],
          ['MN-303', 'Mine Development & Rock Mechanics', ['Rock Properties & Classification', 'Shaft Sinking Methods', 'Drivage of Inclines & Tunnels', 'Support Systems & Roof Control', 'Strata Behaviour & Subsidence', 'Ground Control Monitoring']],
          ['MN-304', 'Mine Surveying', ['Plane Table & Compass Surveying', 'Theodolite Traversing Underground', 'Correlation of Surface & Underground Surveys', 'Tacheometry in Mines', 'Plans, Sections & Volumetric Computations', 'Modern Survey Instruments']],
          ['MN-305', 'Mine Ventilation & Environment', ['Airflow in Mine Openings', 'Ventilation Planning & Fan Selection', 'Mine Gases & Gas Detectors', 'Dust, Heat & Humidity Control', 'Mine Fires & Spontaneous Combustion', 'Mine Ecology & Environmental Control']],
          ['MN-306', 'Mine Legislation & Safety', ['Mines Act & Regulations Overview', 'Duties of Competent Persons', 'Accident Reporting & Investigation', 'Mine Rescue & First Aid', 'Welfare Provisions', 'Occupational Health in Mining']]
        ],
        s4: [
          ['MN-402', 'Underground Mining Methods', ['Coal Mining — Board & Pillar', 'Longwall Mining Systems', 'Metalliferous Underground Mining', 'Stopting Methods', 'Caving Methods', 'Production Planning & Scheduling']],
          ['MN-403', 'Mine Machinery', ['Wire Ropes & Rope Selection', 'Winding Systems & Headgear', 'Mine Pumps & Drainage', 'Compressed Air in Mines', 'Conveyors & Haulage', 'Maintenance of Mine Machinery']],
          ['MN-404', 'Explosives & Blasting Technology', ['Classification of Explosives', 'Blast Hole Design', 'Initiation Systems & Delay Elements', 'Blasting Vibrations & Flyrock Control', 'Electronic Detonators', 'Blasting Safety Regulations']],
          ['MN-405', 'Mine Management & Economics', ['Mine Organisation & Manpower', 'Costing & Budgetary Control', 'Mineral Pricing & Marketing', 'Productivity Measures', 'Project Feasibility in Mining', 'Statutory Reporting']],
          ['MN-406', 'Mineral Processing', ['Comminution & Crushing', 'Screening & Classification', 'Gravity Concentration', 'Flotation', 'Mechanical Separation Methods', 'Plant Layout & Material Balance']]
        ],
        s5: [
          ['MN-501', 'Mine Planning & Design', ['Mine Layout Principles', 'Mine Life & Reserves Estimation', 'Ventilation Network Design', 'Equipment Selection & Fleet Sizing', 'Rehabilitation of Mine Areas', 'Design Project']],
          ['MN-502', 'Rock Fragmentation & Blast Automation', ['Mechanical Rock Cutting', 'Cutting Machine Types', 'Blast Design Software Concepts', 'Fragment Size Optimisation', 'Non-Destructive Rock Testing', 'Modern Fragmentation Trends']],
          ['MN-503', 'Mine Safety Engineering', ['Hazards Identification & Risk Assessment', 'Mine Accidents — Causes & Prevention', 'Emergency Evacuation Plans', 'Rescue Equipment & Operations', 'PPE & Safety Appraisal', 'Mock Drill Planning']],
          ['MN-504', 'Small Scale Mining & Quarrying', ['Small Scale Mineral Operations', 'Dimension Stone Quarrying', 'Aggregate Production', 'Sustainable Small Mining', 'Regulatory Compliance', 'Local Entrepreneurship']],
          ['MN-505(A)', 'Mine Automation & Digitalisation', ['Mine Automation Concepts', 'Remote Monitoring Systems', 'IoT in Mining Operations', 'Automated Haulage', 'Data Analytics for Mine Safety', 'Case Studies']],
          ['MN-506(A)', 'Mineral Economics & Trading', ['Mineral Markets & Value Chain', 'Grading & Valuation', 'Export-Import Regulations', 'Roundtripping & Royalty', 'Contract Management', 'Career Paths in Mining Business']]
        ]
      },
    
      /* ---------------- TEXTILE ---------------- */
      TT: {
        name: 'Textile Technology', scheme: 'C-24', status: 'provisional',
        s3: [
          ['TT-302', 'Fibre Science', ['Classification of Textile Fibres', 'Cotton — Properties & Uses', 'Wool & Silk Characteristics', 'Regenerated & Synthetic Fibres', 'Fibre Testing Methods', 'Identification of Fibres']],
          ['TT-303', 'Yarn Formation', ['Preparatory Processes — Carding', 'Drawing & Combing', 'Roving Frame Operation', 'Ring Spinning', 'Yarn Count & Twist', 'Yarn Quality Parameters']],
          ['TT-304', 'Fabric Manufacturing', ['Winding & Warping', 'Sizing & Drawing-in', 'Loom Motion — Primary', 'Loom Motion — Secondary & Tertiary', 'Weaving Faults', 'Production Calculations']],
          ['TT-305', 'Textile Chemistry', ['Scouring & Bleaching', 'Dye Classes & Application', 'Dyeing Machinery', 'Printing Methods', 'Finishing Treatments', 'Effluent & Environmental Control']],
          ['TT-306', 'Textile Materials & Structures', ['Fabric Structures & Weaves', 'Knitted Structures', 'Nonwoven Basics', 'Fabric Properties & Testing', 'Fabric Defects', 'Application Areas']]
        ],
        s4: [
          ['TT-402', 'Spinning Technology', ['Blow Room & Lap Formation', 'Carding Machine Details', 'Comber & Drawing', 'Ring Frame Optimisation', 'Open End Spinning', 'Spinning Quality Control']],
          ['TT-403', 'Weaving Technology', ['Warp & Weft Preparation', 'Dobby Weaving', 'Jacquard Weaving', 'Shuttleless Looms', 'Loom Efficiency & Calculations', 'Automation in Weaving']],
          ['TT-404', 'Textile Processing', ['Pretreatment Processes', 'Dyeing of Cellulosic Fibres', 'Dyeing of Protein & Synthetic Fibres', 'Printing Styles', 'Finishing & Calendering', 'Colour Matching']],
          ['TT-405', 'Garment Technology', ['Pattern Making Basics', 'Cutting Room Operations', 'Stitching Machine Types', 'Garment Construction', 'Quality Standards in Apparel', 'Packing & Dispatch']],
          ['TT-406', 'Textile Testing & Quality Control', ['Fibre Testing Instruments', 'Yarn Testing', 'Fabric Testing', 'Colour Fastness Tests', 'Statistical Quality Control', 'Standards & Specifications']]
        ],
        s5: [
          ['TT-501', 'Technical Textiles', ['Geotextiles', 'Medical Textiles', 'Agricultural Textiles', 'Protective Textiles', 'Building & Industrial Textiles', 'Smart & Functional Textiles']],
          ['TT-502', 'Textile Mill Management', ['Plant Layout & Material Handling', 'Production Planning', 'Maintenance Management', 'Costing in Textile Mills', 'Labour & Productivity', 'Safety in Textile Mills']],
          ['TT-503', 'Nonwoven Technology', ['Nonwoven Classification', 'Dry Laid Webs', 'Wet Laid Systems', 'Spunbond & Meltblown', 'Bonding Techniques', 'Applications & Markets']],
          ['TT-504', 'Fashion Design & Merchandising', ['Elements of Design', 'Colour & Composition', 'Fashion Forecasting', 'Merchandising Concepts', 'Brand Building', 'Retail & Export Documentation']],
          ['TT-505(A)', 'Garment Production Management', ['Line Balancing', 'Work Study Techniques', 'Costing of Garments', 'Lean Manufacturing in Apparel', 'Automation in Garment Industry', 'Export Order Execution']],
          ['TT-506(A)', 'Textile Entrepreneurship', ['Business Opportunity Identification', 'Micro & Small Textile Units', 'Funding & Schemes', 'Marketing Textile Products', 'Quality Certification', 'Business Plan Preparation']]
        ]
      },
    
      /* ---------------- PRINTING ---------------- */
      PT: {
        name: 'Printing Technology', scheme: 'C-24', status: 'provisional',
        s3: [
          ['PT-302', 'Printing Processes', ['Relief Printing — Letterpress & Flexography', 'Offset Lithography Principles', 'Gravure Printing', 'Screen Printing', 'Digital Printing Basics', 'Process Selection Criteria']],
          ['PT-303', 'Reproduction Photography', ['Image Formation Principles', 'Camera & Lens Systems', 'Halftone & Screen Angles', 'Digital Image Capture', 'Colour Separation', 'Scanning & Resolution']],
          ['PT-304', 'Prepress Technology', ['Typesetting & Layout', 'Imposition Schemes', 'Plate Making — Conventional', 'CTP Technology', 'Proofing Methods', 'Prepress Quality Control']],
          ['PT-305', 'Printing Inks', ['Ink Constituents', 'Drying Mechanisms', 'Ink for Each Process', 'Colour Matching & Tinting', 'Ink Troubleshooting', 'Environmental & Safety Aspects']],
          ['PT-306', 'Paper & Substrates', ['Paper Manufacture Overview', 'Paper Properties & Testing', 'Coating & Surface Treatment', 'Board & Speciality Substrates', 'Storage & Conditioning', 'Substrate-Related Defects']]
        ],
        s4: [
          ['PT-402', 'Offset Printing Technology', ['Offset Press Components', 'Inking & Dampening Systems', 'Cylinder Setting & Packing', 'Registration & Colour Control', 'Make-Ready Operations', 'Press Troubleshooting']],
          ['PT-403', 'Flexography & Gravure', ['Flexo Plate & Sleeve Making', 'Flexo Inking — Anilox Systems', 'Gravure Cylinder Engraving', 'Doctor Blade Systems', 'Substrate Handling', 'Comparative Economics']],
          ['PT-404', 'Screen & Digital Printing', ['Screen Preparation', 'Mesh Selection & Tension', 'Squeegee & Ink Transfer', 'Inkjet Technologies', 'Toner-Based Systems', 'Digital Workflow Integration']],
          ['PT-405', 'Print Finishing & Binding', ['Cutting & Trimming', 'Folding Machines', 'Gathering & Stitching', 'Perfect Binding', 'Case Binding & Hard Cover', 'Finishing & Embellishment']],
          ['PT-406', 'Colour Science & Management', ['Light & Colour Perception', 'Additive & Subtractive Colour', 'Colour Measurement Instruments', 'ICC Profiles & Workflow', 'Colour Proofing', 'Consistency & Standards']]
        ],
        s5: [
          ['PT-501', 'Packaging Technology', ['Packaging Functions & Materials', 'Flexible Packaging', 'Corrugated Board Packaging', 'Label Printing', 'Packaging Design & Converting', 'Testing of Packages']],
          ['PT-502', 'Printing Plant Management', ['Plant Layout', 'Production Planning & Control', 'Cost Estimation in Printing', 'Maintenance of Presses', 'Waste Management', 'Industrial Safety']],
          ['PT-503', 'Security Printing', ['Security Features Overview', 'Intaglio Printing', 'Holograms & Foils', 'Banknote & Document Printing', 'Anti-Counterfeit Technologies', 'Regulatory Requirements']],
          ['PT-504', 'Print Media & Publishing', ['Publishing Workflow', 'Newspaper Production', 'Magazine & Book Layout', 'Web-to-Print Concepts', 'Distribution & Circulation', 'Digital Publishing Formats']],
          ['PT-505(A)', 'Printed Electronics', ['Printed Circuit Printing Basics', 'Conductive Inks', 'Flexible Substrates', 'Printed Sensors', 'RFID Printing', 'Applications & Future Scope']],
          ['PT-506(A)', 'Packaging Design & Branding', ['Structural Packaging Design', 'Graphic Design for Packaging', 'Brand Identity on Pack', 'Sustainability in Packaging', 'Prototyping Methods', 'Consumer Research']]
        ]
      },
    
      /* ---------------- AUTOMOBILE ---------------- */
      AU: {
        name: 'Automobile Engineering', scheme: 'C-24', status: 'provisional',
        s3: [
          ['AU-302', 'Automobile Chassis & Body', ['Chassis Layout & Types', 'Frames & Suspension Mountings', 'Body Construction', 'Vehicle Dimensions & Weight Distribution', 'Ergonomics of Vehicle Layout', 'Chassis Inspection']],
          ['AU-303', 'Automotive Engines', ['Engine Classification & Terminology', 'Engine Construction — Block, Head, Crank', 'Valve Mechanism', 'Fuel Supply Systems — Petrol', 'Diesel Fuel Injection', 'Engine Performance Parameters']],
          ['AU-304', 'Automotive Transmission', ['Clutch Types & Operation', 'Manual Gearbox Construction', 'Gear Selection Mechanisms', 'Propeller Shaft & Universal Joints', 'Final Drive & Differential', 'Transmission Troubleshooting']],
          ['AU-305', 'Automobile Electrical Systems', ['Batteries — Lead Acid & Maintenance Free', 'Starting Systems', 'Charging Systems & Alternators', 'Ignition Systems', 'Lighting Systems', 'Wiring & Electrical Faults']],
          ['AU-306', 'Automotive Materials', ['Ferrous Materials in Automobiles', 'Non-Ferrous Alloys', 'Plastics & Composites', 'Rubber & Elastomers', 'Lubricants & Fluids', 'Material Selection Criteria']]
        ],
        s4: [
          ['AU-402', 'Automotive Suspension & Steering', ['Suspension System Types', 'Shock Absorbers & Springs', 'Steering Geometry', 'Steering Linkages & Rack Assembly', 'Power Steering', 'Wheel Alignment & Balancing']],
          ['AU-403', 'Braking Systems', ['Brake Principles & Requirements', 'Drum Brakes', 'Disc Brakes', 'Hydraulic Brake Systems', 'Air Brakes & ABS', 'Brake Testing & Maintenance']],
          ['AU-404', 'Vehicle Maintenance & Servicing', ['Periodic Maintenance Schedules', 'Engine Tune-Up', 'Diagnostic Tools & Scanners', 'Major & Minor Overhauls', 'Service Station Management', 'Record Keeping']],
          ['AU-405', 'Automotive Air Conditioning & Comfort', ['Refrigeration Cycle in Vehicles', 'AC Components & Layout', 'Heating Systems', 'Ventilation & Air Distribution', 'AC Troubleshooting', 'Occupant Comfort Systems']],
          ['AU-406', 'Two & Three Wheeler Technology', ['Scooter & Motorcycle Layout', 'Engine & Transmission in Two Wheelers', 'Three Wheeler Construction', 'Two Wheeler Electricals', 'Servicing Procedures', 'Emission Compliance']]
        ],
        s5: [
          ['AU-501', 'Automotive Emission & Pollution Control', ['Emission Formation Mechanisms', 'Petrol Emission Control Devices', 'Diesel Emission Control — DPF, SCR', 'Emission Standards — BS VI', 'Testing & Certification', 'Alternative Fuels & Impact']],
          ['AU-502', 'Auto Diagnosis & Testing', ['Engine Diagnostics', 'Transmission Diagnostics', 'Chassis & Suspension Diagnosis', 'Electrical Fault Diagnosis', 'Road Testing Methods', 'Emission Testing Equipment']],
          ['AU-503', 'Automotive Safety & Mechanics', ['Active & Passive Safety', 'Crashworthiness Concepts', 'Airbags & Seat Belts', 'Vehicle Stability Systems', 'Safety Standards & Regulation', 'Accident Investigation Basics']],
          ['AU-504', 'Automobile Workshop Management', ['Workshop Layout & Equipment', 'Inventory & Spares Management', 'Job Cards & Estimation', 'Labour Rates & Billing', 'Customer Relationship', 'Warranty Handling']],
          ['AU-505(A)', 'Electric & Hybrid Vehicles', ['EV Architecture', 'Battery Packs — Li-Ion', 'Electric Motors & Controllers', 'Charging Infrastructure', 'Hybrid Vehicle Types', 'EV Servicing & Safety']],
          ['AU-506(A)', 'Vehicle Body Repair & Painting', ['Body Damage Assessment', 'Panel Beating Techniques', 'Welding & Joining in Body Shop', 'Primer & Paint Systems', 'Paint Booth Operations', 'Colour Matching & Finishing']]
        ]
      },
    
      /* ---------------- CHEMICAL ---------------- */
      CH: {
        name: 'Chemical Engineering', scheme: 'C-24', status: 'provisional',
        s3: [
          ['CH-302', 'Chemical Process Principles', ['Units & Dimensions in Chemical Engineering', 'Material Balance without Reaction', 'Material Balance with Reaction', 'Energy Balance Concepts', 'Recycle, Bypass & Purge', 'Combustion Calculations']],
          ['CH-303', 'Fluid Flow Operations', ['Fluid Properties & Statics', 'Flow Measurement Devices', 'Pumps & Compressors', 'Fluidisation Fundamentals', 'Piping & Fittings', 'Pressure Drop Calculations']],
          ['CH-304', 'Mechanical Operations', ['Crushing & Grinding Equipment', 'Screening Analysis', 'Filtration Equipment', 'Mixing & Agitation', 'Conveying of Solids', 'Size Reduction Calculations']],
          ['CH-305', 'Chemical Process Equipment Drawing', ['Standard Symbol Representations', 'P&ID Diagrams', 'Equipment Proportioning', 'Flow Sheet Preparation', 'Utility Distribution Diagrams', 'Drawing Standards']],
          ['CH-306', 'Organic & Physical Chemistry', ['Reaction Mechanisms Overview', 'Aromatic Compounds', 'Polymers Chemistry', 'Phase Equilibria', 'Solutions & Colligative Properties', 'Laboratory Analysis Techniques']]
        ],
        s4: [
          ['CH-402', 'Heat Transfer', ['Conduction Through Walls', 'Convection — Natural & Forced', 'Heat Exchanger Types', 'Evaporation Equipment', 'Radiation Basics', 'Heat Transfer Calculations']],
          ['CH-403', 'Mass Transfer-I', ['Diffusion Principles', 'Distillation Fundamentals', 'Distillation Column Design', 'Absorption & Stripping', 'Humidification', 'Tray and Packed Columns']],
          ['CH-404', 'Chemical Reaction Engineering', ['Reaction Kinetics', 'Batch Reactor Design', 'Continuous Reactors — CSTR & PFR', 'Reactor Comparison', 'Catalysis Basics', 'Non-Ideal Reactors']],
          ['CH-405', 'Instrumentation & Process Control', ['Measurement of Temperature & Pressure', 'Flow & Level Measurement', 'Control Loops & Controllers', 'PID Tuning Concepts', 'Valves & Actuators', 'Process Control Systems']],
          ['CH-406', 'Plant Utilities & Safety', ['Steam Generation & Distribution', 'Cooling Water Systems', 'Compressed Air & Nitrogen', 'Electrical Utilities in Plants', 'Hazard Identification & Hazop', 'Safety Codes']]
        ],
        s5: [
          ['CH-501', 'Process Equipment Design', ['Design Codes & Standards', 'Shell & Tube Heat Exchanger Design', 'Column Internals Design', 'Vessel Thickness Calculations', 'Material Selection for Equipment', 'Design Drawings']],
          ['CH-502', 'Chemical Plant Economics', ['Cost Estimation Methods', 'Depreciation & Capital Recovery', 'Profitability Analysis', 'Break-Even Analysis', 'Project Evaluation', 'Plant Location Economics']],
          ['CH-503', 'Pollution Control & Waste Management', ['Air Pollution & Control Equipment', 'Water Treatment in Process Industry', 'Solid Waste Handling', 'Effluent Standards', 'Zero Liquid Discharge Concepts', 'Environmental Legislation']],
          ['CH-504', 'Industrial Chemical Technology', ['Fertiliser Manufacturing', 'Pulp & Paper Processes', 'Petroleum Refining Overview', 'Soap, Detergent & Cosmetics', 'Cement & Ceramics', 'Pharmaceuticals Overview']],
          ['CH-505(A)', 'Biochemical Engineering', ['Enzyme Kinetics', 'Fermentation Processes', 'Bioreactor Design', 'Downstream Processing', 'Biofuels', 'Applications in Industry']],
          ['CH-506(A)', 'Petroleum Refining Technology', ['Crude Oil Characterisation', 'Refinery Distillation Units', 'Cracking & Reforming', 'Product Specifications', 'Refinery Safety', 'Refinery Economics']]
        ]
      },
    
      /* ---------------- METALLURGICAL ---------------- */
      MT: {
        name: 'Metallurgical Engineering', scheme: 'C-24', status: 'provisional',
        s3: [
          ['MT-302', 'Metallurgical Thermodynamics', ['Thermodynamic Laws in Metallurgy', 'Free Energy & Equilibrium', 'Ellingham Diagrams', 'Phase Rule', 'Solution Thermodynamics', 'Thermodynamics of Reactions']],
          ['MT-303', 'Iron Making', ['Raw Materials & Preparation', 'Blast Furnace Construction', 'Blast Furnace Reactions', 'Hot Metal Treatment', 'Alternative Iron Making', 'Production Calculation']],
          ['MT-304', 'Steel Making', ['Basic Oxygen Steelmaking', 'Electric Arc Furnace', 'Secondary Metallurgy', 'Casting Methods', 'Steel Grades & Specification', 'Deoxidation Practice']],
          ['MT-305', 'Physical Metallurgy', ['Crystal Structures', 'Solidification & Nucleation', 'Phase Transformations', 'Equilibrium Diagrams', 'Microstructure Control', 'Optical Metallography']],
          ['MT-306', 'Metallurgical Testing & Analysis', ['Tensile Testing', 'Hardness Testing', 'Impact & Fatigue Tests', 'Microscopy Techniques', 'Non-Destructive Testing', 'Sample Preparation']]
        ],
        s4: [
          ['MT-402', 'Non-Ferrous Metallurgy', ['Aluminium Extraction', 'Copper Extraction', 'Zinc & Lead Metallurgy', 'Alloys of Non-Ferrous Metals', 'Precious Metals Recovery', 'Sustainability in Non-Ferrous']],
          ['MT-403', 'Heat Treatment of Metals', ['Annealing Types', 'Normalising & Hardening', 'Tempering', 'Surface Hardening Methods', 'Quenching Media', 'Heat Treatment Defects']],
          ['MT-404', 'Mechanical Metallurgy', ['Plastic Deformation', 'Dislocation Theory', 'Strengthening Mechanisms', 'Fracture & Failure Analysis', 'Creep & Fatigue', 'Forming Behaviour of Metals']],
          ['MT-405', 'Foundry Technology', ['Patterns & Moulding Materials', 'Sand Moulding Practice', 'Gating & Risering', 'Casting Defects', 'Special Casting Processes', 'Melting Furnaces']],
          ['MT-406', 'Metal Joining & Fabrication', ['Welding Processes', 'Weld Metallurgy', 'Brazing & Soldering', 'Fabrication Techniques', 'Weld Inspection', 'Welding Defects']]
        ],
        s5: [
          ['MT-501', 'Refractories & Furnace Technology', ['Refractory Classification', 'Refractory Properties & Testing', 'Furnace Types', 'Furnace Construction', 'Energy Efficiency in Furnaces', 'Furnace Maintenance']],
          ['MT-502', 'Corrosion & Protection', ['Corrosion Mechanisms', 'Types of Corrosion', 'Cathodic Protection', 'Coatings & Inhibitors', 'Material Selection', 'Corrosion Testing']],
          ['MT-503', 'Powder Metallurgy & Advanced Materials', ['Powder Production Methods', 'Compaction Techniques', 'Sintering', 'Advanced Alloys', 'Ceramics & Composites', 'Applications']],
          ['MT-504', 'Metal Testing & Quality Assurance', ['Sampling & Specimen Preparation', 'Mechanical Testing Standards', 'Metallurgical Failure Investigation', 'Quality Management in Metallurgy', 'Pig Iron & Steel Specifications', 'Laboratory Management']],
          ['MT-505(A)', 'Nano & Composite Materials', ['Nano Materials Concepts', 'Synthesis Routes', 'Metal Matrix Composites', 'Characterisation of Composites', 'Applications', 'Future Trends']],
          ['MT-506(A)', 'Industrial Metallurgy Practice', ['Steel Plant Layout', 'Process Integration', 'Energy & Material Balance', 'Automation in Metallurgy', 'Statistical Process Control', 'Maintenance Practice']]
        ]
      },
    
      /* ---------------- ARCHITECTURAL ASSISTANTSHIP ---------------- */
      AA: {
        name: 'Architectural Assistantship', scheme: 'C-24', status: 'provisional',
        s3: [
          ['AA-302', 'Architectural Drawing', ['Drawing Equipment & Standards', 'Plans, Elevations & Sections', 'Development of Surfaces', 'Perspective Drawing Basics', 'Isometric & Axonometric Views', 'Working Drawing Conventions']],
          ['AA-303', 'Building Construction-I', ['Foundation Types', 'Brick & Stone Masonry', 'Lintels & Arches', 'Doors & Windows', 'Roofing Methods', 'Damp Proofing']],
          ['AA-304', 'Basic Design', ['Elements & Principles of Design', 'Form, Space & Composition', 'Colour Theory', 'Anthropometrics', 'Design Development Process', 'Model Making']],
          ['AA-305', 'History of Architecture', ['Ancient Indian Architecture', 'Classical & Gothic Orders', 'Mughal & Colonial Architecture', 'Modern Movement', 'Contemporary Trends', 'Regional Vernacular']],
          ['AA-306', 'Applied Materials & Detailing', ['Building Materials Overview', 'Timber & Joinery Details', 'Metals & Glazing', 'Finishes & Cladding', 'Detail Drawing Practices', 'Material Specification']]
        ],
        s4: [
          ['AA-402', 'Building Construction-II', ['Reinforced Concrete Construction', 'Steel Structures in Buildings', 'Staircases & Lifts', 'Control Joints & Waterproofing', 'Services Integration', 'Site Inspection']],
          ['AA-403', 'Architectural Design-I', ['Site Analysis', 'Design Brief Interpretation', 'Residential Planning', 'Space Standards', 'Presentation Techniques', 'Design Critique']],
          ['AA-404', 'Surveying & Site Planning', ['Chain & Compass Surveying', 'Levelling', 'Theodolite Applications', 'Site Grading & Levels', 'Setback & Development Rules', 'Site Layout Plans']],
          ['AA-405', 'Building Services-I', ['Water Supply Systems', 'Drainage & Sanitation', 'Rainwater Harvesting', 'Electrical Layout Basics', 'Lifts & Escalators', 'Fire-Fighting Provisions']],
          ['AA-406', 'Computer Aided Drafting', ['CAD Interface & Commands', '2D Drafting Tools', 'Layer Management', 'Dimensions & Annotations', 'Plotting & Printing', '3D Modelling Introduction']]
        ],
        s5: [
          ['AA-501', 'Architectural Design-II', ['Commercial Buildings', 'Institutional Buildings', 'Public Spaces', 'Cluster Housing', 'Landscape Integration', 'Design Portfolio']],
          ['AA-502', 'Specifications & Estimation', ['Specification Writing', 'Quantity Take-Off', 'Rate Analysis', 'Standard Methods of Measurement', 'Tender Documents', 'Bill Preparation']],
          ['AA-503', 'Interior Design', ['Interior Space Planning', 'Furniture Design', 'Materials & Finishes', 'Lighting Design', 'Interior Detailing', 'Rendering Techniques']],
          ['AA-504', 'Town Planning & Housing', ['Planning Concepts', 'Land Use Zoning', 'Housing Typologies', 'Traffic & Transportation', 'Urban Renewal', 'Regulatory Framework']],
          ['AA-505(A)', 'Sustainable Architecture', ['Climate Responsive Design', 'Passive Design Strategies', 'Renewable Energy Integration', 'Green Building Rating', 'Water & Waste Management', 'Case Studies']],
          ['AA-506(A)', 'Construction Project Management', ['Project Planning & Scheduling', 'Network Techniques', 'Resource Management', 'Quality Control', 'Cost Control', 'Site Management Practice']]
        ]
      },
    
      /* ---------------- BIOMEDICAL ---------------- */
      BM: {
        name: 'Biomedical Engineering', scheme: 'C-24', status: 'provisional',
        s3: [
          ['BM-302', 'Human Anatomy & Physiology', ['Cell Structure & Function', 'Skeletal & Muscular Systems', 'Cardiovascular System', 'Respiratory System', 'Nervous System', 'Other Major Systems']],
          ['BM-303', 'Bio-Electric Signals', ['Resting & Action Potentials', 'ECG — Origin & Waveforms', 'EEG Fundamentals', 'EMG Signals', 'Electrode Types', 'Signal Acquisition Basics']],
          ['BM-304', 'Biomedical Sensors & Transducers', ['Transducer Principles', 'Temperature Sensors', 'Pressure Transducers', 'Biosensors', 'Photoelectric Sensors', 'Calibration']],
          ['BM-305', 'Analog & Digital Electronics', ['Op-Amp Fundamentals', 'Filters & Amplifiers', 'Digital Logic Basics', 'ADCs & DACs', 'Microcontroller Interface', 'Noise & Interference']],
          ['BM-306', 'Medical Equipment-I', ['Patient Monitoring Systems', 'ECG Machines', 'Defibrillators', 'Infusion Pumps', 'Suction Apparatus', 'Equipment Safety']]
        ],
        s4: [
          ['BM-402', 'Medical Imaging Systems', ['X-Ray Generation', 'X-Ray Imaging Equipment', 'CT Scanning Basics', 'Ultrasound Imaging', 'MRI Principles', 'Radiation Safety']],
          ['BM-403', 'Bio-Medical Instrumentation', ['Electrical Safety in Hospitals', 'Bio-Potential Amplifiers', 'Heart Rate Measurement', 'Blood Pressure Measurement', 'Respiratory Measurement', 'Instrument Maintenance']],
          ['BM-404', 'Prosthetics & Rehabilitation Engineering', ['Prosthetic Limb Design', 'Wheelchairs & Mobility Aids', 'Hearing Aids', 'Orthotic Devices', 'Rehabilitation Robotics', 'Biocompatible Materials']],
          ['BM-405', 'Medical Equipment-II', ['Dialysis Machines', 'Surgical Diathermy', 'Anaesthesia Equipment', 'Ventilators', 'Endoscopy Equipment', 'Calibration & Testing']],
          ['BM-406', 'Biomaterials', ['Biomaterial Requirements', 'Metallic Implants', 'Polymeric Biomaterials', 'Ceramic Biomaterials', 'Sterilisation Methods', 'Biocompatibility Testing']]
        ],
        s5: [
          ['BM-501', 'Biomedical Signal Processing', ['Signal Characteristics', 'Filtering of Bio-Signals', 'Heart Rate Variability', 'ECG Feature Extraction', 'Artefact Removal', 'Software Tools']],
          ['BM-502', 'Hospital Engineering & Management', ['Hospital Planning Basics', 'Equipment Procurement', 'Biomedical Equipment Maintenance', 'Quality Assurance in Hospitals', 'Regulatory Compliance', 'Inventory Management']],
          ['BM-503', 'Telemedicine & e-Health', ['Telemedicine Concepts', 'Communication Technologies', 'Remote Monitoring Systems', 'Teleconsultation Setups', 'Data Security & Confidentiality', 'National Health Platforms']],
          ['BM-504', 'Artificial Organs & Implants', ['Heart-Lung Machine', 'Artificial Kidney', 'Cochlear Implants', 'Pacemakers', 'Artificial Heart Valves', 'Bioethics']],
          ['BM-505(A)', 'Medical Robotics', ['Surgical Robots', 'Robot-Assisted Surgery', 'Rehabilitation Exoskeletons', 'Imaging Robots', 'Safety Considerations', 'Case Studies']],
          ['BM-506(A)', 'Bio-MEMS & Nanomedicine', ['MEMS in Medicine', 'Lab-on-a-Chip', 'Drug Delivery Systems', 'Nanoparticles in Diagnostics', 'Biosensing Platforms', 'Future Scope']]
        ]
      },
    
      /* ---------------- ELECTRONICS & INSTRUMENTATION ---------------- */
      EI: {
        name: 'Electronics & Instrumentation', scheme: 'C-24', status: 'provisional',
        s3: [
          ['EI-302', 'Electronic Devices & Circuits', ['Semiconductor Diodes', 'BJT Configurations', 'Bias Stabilisation', 'FET & MOSFET', 'Amplifier Frequency Response', 'Oscillators']],
          ['EI-303', 'Electronic Measurements', ['Measurement Standards & Errors', 'Analog Meters — PMMC, Moving Iron', 'Electronic Multimeters', 'CRO Operation', 'Signal Generators', 'Bridge Measurements']],
          ['EI-304', 'Sensors & Transducers', ['Sensor Characteristics', 'Resistive Transducers', 'Inductive & Capacitive Sensors', 'Piezoelectric Sensors', 'Optical Sensors', 'Signal Conditioning']],
          ['EI-305', 'Digital Electronics', ['Number Systems & Codes', 'Logic Gates & Boolean Algebra', 'Combinational Circuits', 'Flip-Flops & Counters', 'Shift Registers', 'Digital Displays']],
          ['EI-306', 'Network Analysis', ["Ohm's Law & Kirchhoff's Laws", 'Network Theorems', 'Mesh & Nodal Analysis', 'AC Fundamentals', 'Resonance', 'Two-Port Networks']]
        ],
        s4: [
          ['EI-402', 'Industrial Instrumentation', ['Pressure Measurement', 'Flow Measurement', 'Level Measurement', 'Temperature Measurement', 'Analytical Instruments', 'Installation Practice']],
          ['EI-403', 'Process Control', ['Open & Closed Loop Control', 'Controllers — P, I, D, PID', 'Final Control Elements', 'Control Valves', 'Tuning Methods', 'Loop Troubleshooting']],
          ['EI-404', 'Microcontrollers & Applications', ['8051 Architecture', 'Instruction Set', 'Programming Techniques', 'Interfacing — ADC/DAC', 'Motor Control', 'Project Applications']],
          ['EI-405', 'Analytical Instruments', ['Spectroscopy Basics', 'pH & Conductivity Measurement', 'Gas Analysers', 'Chromatography', 'Moisture Measurement', 'Sampling Systems']],
          ['EI-406', 'Signal Conditioning & Instruments', ['Amplifiers for Transducers', 'Bridge Circuits', 'Filters', 'Isolation & Protection', 'Data Acquisition Systems', 'Calibration Standards']]
        ],
        s5: [
          ['EI-501', 'Biomedical Instrumentation', ['Bio-Potentials', 'ECG & EEG Equipment', 'Patient Monitoring', 'Imaging Equipment Basics', 'Electrical Safety', 'Hospital Instrumentation']],
          ['EI-502', 'Industrial Automation', ['PLC Architecture', 'Ladder Programming', 'SCADA Concepts', 'Distributed Control Systems', 'HMI Design', 'Industrial Networking']],
          ['EI-503', 'Instrumentation Maintenance', ['Preventive Maintenance', 'Calibration Procedures', 'Loop Calibration', 'Fault Diagnosis', 'Documentation', 'Spare Management']],
          ['EI-504', 'Instrumentation System Design', ['Design Methodology', 'Sensor Selection', 'Signal Chain Design', 'Panel Design', 'Protection Measures', 'Testing & Validation']],
          ['EI-505(A)', 'Industrial IoT', ['IoT Architecture', 'Sensors in IIoT', 'Communication Protocols — MQTT', 'Edge Computing', 'Cloud Integration', 'Predictive Maintenance']],
          ['EI-506(A)', 'Robotics & Vision Systems', ['Robot Anatomy', 'Sensors for Robotics', 'Machine Vision Basics', 'Image Processing', 'Robot Programming', 'Applications']]
        ]
      },
    
      /* ---------------- EMBEDDED SYSTEMS ---------------- */
      ES: {
        name: 'Embedded Systems', scheme: 'C-24', status: 'provisional',
        s3: [
          ['ES-302', 'Microcontroller Architecture', ['8051 Architecture', 'Memory Organisation', 'Instruction Set', 'Timers & Counters', 'Interrupts', 'Serial Communication']],
          ['ES-303', 'C Programming for Embedded', ['Data Types & Operators', 'Control Structures', 'Functions & Pointers', 'Bit Manipulation', 'Structures & Unions', 'Embedded C Best Practices']],
          ['ES-304', 'Digital Electronics', ['Number Systems', 'Combinational Logic', 'Sequential Logic', 'Memories', 'Logic Families', 'Design Practice']],
          ['ES-305', 'Sensors & Actuators', ['Sensor Types & Characteristics', 'Digital & Analog Sensors', 'Motors & Drivers', 'Relays & Solenoids', 'Displays', 'Interfacing Techniques']],
          ['ES-306', 'Electronic Circuits', ['Diodes & Rectifiers', 'Transistor Amplifiers', 'Op-Amp Circuits', 'Voltage Regulators', 'Power Supplies', 'PCB Basics']]
        ],
        s4: [
          ['ES-402', 'ARM Cortex Controllers', ['ARM Architecture Overview', 'Register Set', 'Thumb Instruction Set', 'Interrupt Handling', 'Peripheral Programming', 'Development Tools']],
          ['ES-403', 'RTOS Concepts', ['Real-Time System Requirements', 'Task Scheduling', 'Semaphores & Mutexes', 'Inter-Task Communication', 'Timing & Priority', 'RTOS Case Study']],
          ['ES-404', 'Interfacing & Peripherals', ['ADC & DAC Interfacing', 'LCD & Keypad', 'Serial Protocols — UART, SPI, I2C', 'RTC & EEPROM', 'SD Card Interface', 'Wireless Modules']],
          ['ES-405', 'Embedded System Design', ['Requirement Analysis', 'Hardware/Software Partitioning', 'Design Constraints', 'Power Management', 'Prototyping', 'Testing & Debugging']],
          ['ES-406', 'PCB Design & Fabrication', ['Schematic Capture', 'Component Placement', 'Routing Rules', 'Gerber Generation', 'Fabrication Process', 'Soldering Techniques']]
        ],
        s5: [
          ['ES-501', 'IoT & Connected Devices', ['IoT Architecture', 'Communication Protocols', 'Cloud Platforms', 'MQTT & HTTP', 'Device Security', 'End-to-End Project']],
          ['ES-502', 'Embedded Linux', ['Linux Basics', 'Kernel & Drivers', 'Shell Scripting', 'Cross Compilation', 'Board Bring-Up', 'Embedded Linux Platforms']],
          ['ES-503', 'Automotive Embedded Systems', ['Automotive Electronics Overview', 'CAN Bus Protocol', 'ECU Concepts', 'Automotive Sensors', 'Diagnostics — OBD', 'Safety Standards']],
          ['ES-504', 'Embedded System Reliability', ['Testing Methodologies', 'Hardware Debugging', 'EMI/EMC Considerations', 'Watchdog & Fail-Safe Design', 'Quality Standards', 'Field Failure Analysis']],
          ['ES-505(A)', 'Machine Learning on Edge', ['Edge Computing Concepts', 'TinyML Overview', 'Model Optimisation', 'Inference Libraries', 'Deployment Workflow', 'Applications']],
          ['ES-506(A)', 'Real Time Control Systems', ['Closed Loop Control', 'PID Implementation', 'Motor Control Techniques', 'Sensor Fusion', 'Real-Time Case Studies', 'Performance Tuning']]
        ]
      },
    
      /* ---------------- ELECTRONICS & VIDEO ---------------- */
      EV: {
        name: 'Electronics & Video Engineering', scheme: 'C-24', status: 'provisional',
        s3: [
          ['EV-302', 'Television Fundamentals', ['Television System Overview', 'Scanning Principles', 'Composite Video Signal', 'Colour Television Basics', 'Television Standards — NTSC/PAL', 'Picture & Sound Tubes']],
          ['EV-303', 'Audio Systems', ['Sound Characteristics', 'Microphones & Loudspeakers', 'Audio Amplifiers', 'Equalisation & Mixing', 'Audio Recording Basics', 'Public Address Systems']],
          ['EV-304', 'Electronic Circuits', ['Diodes & Power Supplies', 'Transistor Amplifiers', 'Op-Amp Applications', 'Oscillators', 'Filters', 'Circuit Fault Finding']],
          ['EV-305', 'Digital Electronics', ['Number Systems', 'Logic Gates', 'Combinational Circuits', 'Sequential Circuits', 'Memories', 'Digital Displays']],
          ['EV-306', 'Video Equipment & Systems', ['Cameras & Image Sensors', 'Video Signal Processing', 'Video Displays — LCD, LED, OLED', 'Video Switchers', 'Video Distribution', 'Equipment Specifications']]
        ],
        s4: [
          ['EV-402', 'Digital Video Technology', ['Digital Video Formats', 'Compression Standards — MPEG, H.264', 'Video Storage & Streaming', 'File Formats & Codecs', 'Video Editing Basics', 'Post-Production Workflow']],
          ['EV-403', 'Broadcasting Systems', ['Broadcast Chain Overview', 'Studio Equipment', 'Transmission Methods', 'Satellite Broadcasting', 'Cable TV Networks', 'Broadcasting Regulations']],
          ['EV-404', 'Multimedia Systems', ['Multimedia Components', 'Authoring Tools', 'Animation Basics', 'Interactive Media', 'Web Media Formats', 'Multimedia Project Design']],
          ['EV-405', 'Consumer Electronics', ['Home Audio-Video Equipment', 'Set Top Boxes & Smart TVs', 'Home Theatre Systems', 'Gaming Consoles', 'Smart Home Devices', 'Product Servicing']],
          ['EV-406', 'Video Servicing & Maintenance', ['Servicing Safety', 'Test Equipment Usage', 'Display Panel Faults', 'Camera Repair Basics', 'Power Supply Faults', 'Preventive Maintenance']]
        ],
        s5: [
          ['EV-501', 'Advanced Multimedia & Graphics', ['Digital Graphics Fundamentals', 'Image Editing Tools', '3D Graphics Concepts', 'Motion Graphics', 'Virtual Production', 'Delivery Formats']],
          ['EV-502', 'Communication Systems', ['Modulation Concepts', 'Antennas & Propagation', 'Cable & Satellite Communication', 'Optical Fibre Basics', 'Wireless Standards', 'Network Integration']],
          ['EV-503', 'Video Production Practice', ['Production Planning', 'Lighting Techniques', 'Sound Recording on Location', 'Multicamera Production', 'Non-Linear Editing', 'Content Distribution']],
          ['EV-504', 'Microcontroller Applications', ['Microcontroller Basics', 'Interfacing', 'Embedded Control in AV', 'Remote Systems', 'Firmware Updating', 'Product Design']],
          ['EV-505(A)', 'IPTV & Streaming Technology', ['Streaming Architecture', 'CDN Concepts', 'Adaptive Streaming', 'Set Top Platform Design', 'DRM & Security', 'Future Formats']],
          ['EV-506(A)', 'Broadcast Engineering Management', ['Station Organisation', 'Equipment Procurement', 'Technical Operations Standards', 'Compliance & Licensing', 'Budgeting', 'Maintenance Planning']]
        ]
      },
    
      /* ---------------- CLOUD COMPUTING & BIG DATA ---------------- */
      CCB: {
        name: 'Cloud Computing & Big Data', scheme: 'C-24', status: 'provisional',
        s3: [
          ['CCB-302', 'Java Programming', ['Java Language Basics', 'Object Oriented Concepts', 'Inheritance & Interfaces', 'Collections Framework', 'Exception Handling', 'File & Stream Handling']],
          ['CCB-303', 'Data Structures through C', ['Arrays & Strings', 'Stacks & Queues', 'Linked Lists', 'Trees', 'Graphs', 'Sorting & Searching']],
          ['CCB-304', 'Operating Systems', ['Process Management', 'CPU Scheduling', 'Memory Management', 'File Systems', 'Deadlocks', 'Shell Basics']],
          ['CCB-305', 'Database Management Systems', ['Relational Model', 'SQL Queries', 'Normalisation', 'Transactions & Concurrency', 'Indexing', 'Database Design']],
          ['CCB-306', 'Computer Networks', ['OSI & TCP/IP Models', 'IP Addressing & Subnetting', 'Routing Fundamentals', 'Transport Protocols', 'Network Devices', 'Network Troubleshooting']]
        ],
        s4: [
          ['CCB-402', 'Cloud Computing Fundamentals', ['Cloud Service Models — IaaS/PaaS/SaaS', 'Deployment Models', 'Virtualisation Concepts', 'Hypervisors', 'Cloud Storage', 'Cloud Economics']],
          ['CCB-403', 'Big Data Analytics', ['Characteristics of Big Data', 'Data Acquisition', 'MapReduce Paradigm', 'Hadoop Ecosystem', 'NoSQL Databases', 'Analytics Lifecycle']],
          ['CCB-404', 'Python Programming', ['Python Syntax & Types', 'Control Flow & Functions', 'Data Structures', 'File & Module Handling', 'Libraries — NumPy, Pandas', 'Working with APIs']],
          ['CCB-405', 'Virtualisation & Containers', ['Virtual Machine Architecture', 'Containerisation Concepts', 'Docker Basics', 'Container Images & Registry', 'Orchestration with Kubernetes', 'Deployment Practice']],
          ['CCB-406', 'Web Technologies', ['HTML5 & CSS3', 'JavaScript Essentials', 'REST APIs', 'Front-End Frameworks', 'Web Servers', 'Web Security Basics']]
        ],
        s5: [
          ['CCB-501', 'Cloud Platform Services', ['Compute Services', 'Storage Services', 'Database Services', 'Serverless Computing', 'Monitoring & Logging', 'Cost Optimisation']],
          ['CCB-502', 'Distributed Systems', ['Distributed System Models', 'Consistency & Replication', 'Consensus Concepts', 'Distributed File Systems', 'Fault Tolerance', 'Cluster Computing']],
          ['CCB-503', 'Data Warehousing & ETL', ['Warehouse Architecture', 'Dimensional Modelling', 'ETL Pipelines', 'Data Quality', 'OLAP Operations', 'Reporting Tools']],
          ['CCB-504', 'Cloud Security', ['Identity & Access Management', 'Encryption in Cloud', 'Network Security Groups', 'Compliance Standards', 'Threat Modelling', 'Incident Response']],
          ['CCB-505(A)', 'DevOps & Pipeline Automation', ['CI/CD Concepts', 'Version Control Workflows', 'Build Automation', 'Infrastructure as Code', 'Testing Automation', 'Release Management']],
          ['CCB-506(A)', 'Machine Learning on Cloud', ['ML Lifecycle', 'Managed ML Services', 'Model Training Pipelines', 'Model Deployment', 'Monitoring of Models', 'Case Studies']]
        ]
      },
    
      /* ---------------- CYBER PHYSICAL SYSTEMS & SECURITY ---------------- */
      CPS: {
        name: 'Cyber Physical Systems & Security', scheme: 'C-24', status: 'provisional',
        s3: [
          ['CPS-302', 'Programming in C', ['C Fundamentals', 'Control Structures', 'Functions & Recursion', 'Arrays & Strings', 'Pointers', 'File Handling']],
          ['CPS-303', 'Digital Logic & Computer Organisation', ['Number Systems', 'Logic Design', 'Sequential Circuits', 'CPU Organisation', 'Memory Hierarchy', 'Instruction Execution']],
          ['CPS-304', 'Operating Systems', ['Processes & Threads', 'Scheduling Algorithms', 'Synchronisation', 'Memory Management', 'File Systems', 'Security Basics']],
          ['CPS-305', 'Computer Networks', ['Network Models', 'IP Addressing', 'Routing & Switching', 'Transport Layer', 'Application Protocols', 'Network Security Overview']],
          ['CPS-306', 'Cyber Physical System Foundations', ['CPS Architecture', 'Sensing & Actuation', 'Embedded Control', 'Real-Time Constraints', 'CPS Applications', 'Design Challenges']]
        ],
        s4: [
          ['CPS-402', 'Cryptography', ['Classical Ciphers', 'Symmetric Encryption — AES, DES', 'Asymmetric Encryption — RSA', 'Hash Functions', 'Digital Signatures', 'Key Management']],
          ['CPS-403', 'Network Security', ['Attack Types', 'Firewalls & IDS/IPS', 'VPN Technologies', 'Wireless Security', 'Packet Analysis', 'Security Architecture']],
          ['CPS-404', 'Python for Security', ['Python Essentials', 'Socket Programming', 'Packet Crafting', 'Automation of Security Tasks', 'Log Analysis Scripts', 'Tooling Practice']],
          ['CPS-405', 'Industrial Control Systems Security', ['SCADA Architecture', 'PLC & RTU Concepts', 'ICS Protocols — Modbus, DNP3', 'ICS Threat Landscape', 'Segmentation & Defence in Depth', 'Incident Handling in ICS']],
          ['CPS-406', 'Database & Application Security', ['SQL Injection', 'Authentication & Authorisation', 'Secure Coding Practice', 'Session Management', 'Database Encryption', 'Application Testing']]
        ],
        s5: [
          ['CPS-501', 'Ethical Hacking & Penetration Testing', ['Reconnaissance', 'Vulnerability Scanning', 'Exploitation Techniques', 'Privilege Escalation', 'Post-Exploitation', 'Reporting']],
          ['CPS-502', 'IoT Security', ['IoT Architecture Threats', 'Device Hardening', 'Secure Boot & Firmware', 'Communication Security', 'Identity for Devices', 'IoT Security Standards']],
          ['CPS-503', 'Digital Forensics', ['Forensic Process', 'Disk & Memory Forensics', 'Network Forensics', 'Mobile Forensics', 'Chain of Custody', 'Reporting & Evidence']],
          ['CPS-504', 'Security Operations & Compliance', ['SOC Concepts', 'SIEM & Log Management', 'Incident Response Lifecycle', 'Standards — ISO 27001, NIST', 'Auditing Practice', 'Business Continuity']],
          ['CPS-505(A)', 'Blockchain & Distributed Trust', ['Blockchain Fundamentals', 'Consensus Mechanisms', 'Smart Contracts', 'Cryptocurrency Concepts', 'Blockchain Security', 'Enterprise Use Cases']],
          ['CPS-506(A)', 'AI in Cyber Security', ['Anomaly Detection', 'Malware Classification', 'Behavioural Analytics', 'Adversarial Machine Learning', 'Threat Intelligence', 'Case Studies']]
        ]
      },
    
      /* ---------------- COMMERCIAL & COMPUTER PRACTICE ---------------- */
      CCP: {
        name: 'Commercial & Computer Practice', scheme: 'C-24', status: 'provisional',
        s3: [
          ['CCP-302', 'Office Automation', ['Word Processing Advanced', 'Spreadsheet Operations', 'Presentation Tools', 'Email & Collaboration', 'Document Management', 'Office Workflow Automation']],
          ['CCP-303', 'Business Communication', ['Business Letters', 'Report Writing', 'Email Etiquette', 'Oral Communication', 'Interpersonal Skills', 'Presentation Skills']],
          ['CCP-304', 'Accounting Fundamentals', ['Accounting Principles', 'Journal & Ledger', 'Trial Balance', 'Final Accounts', 'Bank Reconciliation', 'Accounting Software Basics']],
          ['CCP-305', 'Programming in Python', ['Python Basics', 'Control Structures', 'Functions', 'Data Structures', 'File Handling', 'Libraries for Business']],
          ['CCP-306', 'Business Law & Practice', ['Contract Law Basics', 'Sale of Goods', 'Company Law Overview', 'Labour Legislation', 'Consumer Protection', 'Business Ethics']]
        ],
        s4: [
          ['CCP-402', 'Computerised Accounting', ['Accounting Software Overview', 'Voucher Entry', 'Inventory Management', 'Payroll Processing', 'GST Compliance', 'Report Generation']],
          ['CCP-403', 'Web Designing', ['HTML Basics', 'CSS Styling', 'JavaScript Essentials', 'Responsive Layout', 'Content Management Systems', 'Website Hosting']],
          ['CCP-404', 'Database Management', ['Database Concepts', 'Tables & Relationships', 'SQL Queries', 'Forms & Reports', 'Data Validation', 'Backup & Recovery']],
          ['CCP-405', 'Banking & Insurance Practice', ['Banking Operations', 'Digital Banking', 'Payment Systems', 'Insurance Types', 'Claims Processing', 'Customer Service']],
          ['CCP-406', 'Business Statistics', ['Data Collection & Presentation', 'Measures of Central Tendency', 'Dispersion', 'Correlation & Regression', 'Index Numbers', 'Time Series Analysis']]
        ],
        s5: [
          ['CCP-501', 'Entrepreneurship Development', ['Entrepreneurial Traits', 'Business Opportunity Identification', 'Project Formulation', 'Funding Sources', 'Marketing Strategy', 'Business Plan']],
          ['CCP-502', 'Digital Marketing', ['Digital Marketing Overview', 'Search Engine Optimisation', 'Social Media Marketing', 'Content Marketing', 'Email Campaigns', 'Analytics & Reporting']],
          ['CCP-503', 'E-Commerce & Payments', ['E-Commerce Models', 'Online Store Setup', 'Payment Gateways', 'Logistics Integration', 'Security & Trust', 'Regulatory Aspects']],
          ['CCP-504', 'Human Resource Practice', ['HR Functions', 'Recruitment & Selection', 'Training & Development', 'Performance Appraisal', 'Labour Welfare', 'HR Information Systems']],
          ['CCP-505(A)', 'Data Analytics for Business', ['Analytics Fundamentals', 'Excel Analytics', 'Power BI / Tableau Basics', 'Dashboard Design', 'Business Insights', 'Case Studies']],
          ['CCP-506(A)', 'Office Management & Administration', ['Office Organisation', 'Records Management', 'Meeting & Event Management', 'Time Management', 'Supervisory Skills', 'Office Technology']]
        ]
      },
    
      /* ---------------- HOME SCIENCE ---------------- */
      HS: {
        name: 'Home Science', scheme: 'C-24', status: 'provisional',
        s3: [
          ['HS-302', 'Human Development', ['Developmental Stages', 'Prenatal & Infant Development', 'Childhood Development', 'Adolescence', 'Adulthood & Ageing', 'Developmental Milestones']],
          ['HS-303', 'Food Science & Nutrition', ['Nutrients & Functions', 'Food Groups', 'Balanced Diet Planning', 'Food Preservation', 'Food Spoilage', 'Nutritional Assessment']],
          ['HS-304', 'Textiles & Clothing', ['Fibre Properties', 'Fabric Construction', 'Dyeing & Printing', 'Pattern Making', 'Garment Construction', 'Care & Maintenance']],
          ['HS-305', 'Resource Management', ['Family Resources', 'Time & Energy Management', 'Money Management', 'Budget Planning', 'Consumer Decision Making', 'Household Purchasing']],
          ['HS-306', 'Applied Chemistry & Biology', ['Basic Chemistry Concepts', 'Water Quality', 'Sanitation & Hygiene', 'Microbiology Basics', 'Health & Disease', 'Environmental Health']]
        ],
        s4: [
          ['HS-402', 'Nutrition & Dietetics', ['Recommended Dietary Allowances', 'Diet for Special Conditions', 'Diet in Deficiency Diseases', 'Meal Planning & Costing', 'Therapeutic Diets', 'Dietary Counselling']],
          ['HS-403', 'Interior Decoration', ['Principles of Design', 'Colour Schemes', 'Furniture Selection', 'Space Planning', 'Lighting & Ventilation', 'Home Furnishings']],
          ['HS-404', 'Child Care & Development', ['Infant Care', 'Nutrition for Children', 'Early Childhood Education', 'Play & Learning', 'Child Health & Safety', 'Special Needs Children']],
          ['HS-405', 'Family Life Education', ['Family Relationships', 'Marriage & Family Structure', 'Marital Adjustment', 'Family Crisis Management', 'Gender Sensitisation', 'Legal Rights of Women']],
          ['HS-406', 'Clothing Construction', ['Body Measurements', 'Drafting Techniques', 'Stitching Operations', 'Fitting & Alteration', 'Decorative Techniques', 'Costing of Garments']]
        ],
        s5: [
          ['HS-501', 'Community Health & Nutrition', ['Public Health Concepts', 'Malnutrition Problems', 'National Nutrition Programmes', 'Health Education Methods', 'Immunisation', 'Survey Techniques']],
          ['HS-502', 'Home Science Extension', ['Extension Education Principles', 'Communication Methods', 'Working with Communities', 'Rural Development Programmes', 'Women Empowerment Schemes', 'Programme Evaluation']],
          ['HS-503', 'Food Service Management', ['Food Services Types', 'Menu Planning', 'Quantity Cookery', 'Kitchen Layout', 'Food Safety Standards', 'Quality Control']],
          ['HS-504', 'Consumer Education', ['Consumer Rights', 'Product Standards & Labelling', 'Consumer Grievance Redressal', 'Advertising & Media Literacy', 'Sustainable Consumption', 'Consumer Awareness Strategies']],
          ['HS-505(A)', 'Entrepreneurship in Home Science', ['Enterprise Identification', 'Product Development', 'Packaging & Branding', 'Costing & Pricing', 'Marketing Channels', 'Business Plan']],
          ['HS-506(A)', 'Preschool Education', ['Preschool Curriculum', 'Teaching Methods', 'Learning Materials', 'Child Assessment', 'Parent Communication', 'Classroom Management']]
        ]
      },
    
      /* ---------------- LEATHER & FASHION TECHNOLOGY ---------------- */
      LF: {
        name: 'Leather & Fashion Technology', scheme: 'C-24', status: 'provisional',
        s3: [
          ['LF-302', 'Leather Science', ['Skin Structure', 'Hide & Skin Preservation', 'Pre-Tanning Operations', 'Tanning Methods', 'Post-Tanning Operations', 'Leather Properties']],
          ['LF-303', 'Footwear Design', ['Foot Anatomy & Last Design', 'Footwear Components', 'Pattern Engineering', 'Design Sketching', 'Materials Selection', 'Ergonomic Considerations']],
          ['LF-304', 'Leather Goods Technology', ['Product Classification', 'Cutting & Clicking', 'Stitching Techniques', 'Hardware & Trims', 'Edge Finishing', 'Quality Parameters']],
          ['LF-305', 'Garment Technology', ['Pattern Making', 'Cutting Operations', 'Sewing Machine Types', 'Garment Assembly', 'Fitting Techniques', 'Quality Control']],
          ['LF-306', 'Fashion Illustration & Design', ['Elements of Design', 'Figure Drawing', 'Fashion Sketching', 'Colour Theory', 'Trend Research', 'Design Presentation']]
        ],
        s4: [
          ['LF-402', 'Leather Manufacturing', ['Beam House Operations', 'Chrome Tanning', 'Vegetable Tanning', 'Finishing Operations', 'Leather Finishing Defects', 'Effluent Treatment']],
          ['LF-403', 'Footwear Manufacturing', ['Clicking Room Operations', 'Closing Room', 'Lasting & Making', 'Sole Attaching Methods', 'Finishing Room', 'Production Planning']],
          ['LF-404', 'Leather Product Design', ['Bags & Luggage Design', 'Belts & Accessories', 'Pattern Development', 'Prototyping', 'Costing of Products', 'Sample Development']],
          ['LF-405', 'Fashion Merchandising', ['Product Ranging', 'Sampling Process', 'Buyer Communication', 'Costing & Price Negotiation', 'Quality Standards', 'Export Documentation']],
          ['LF-406', 'Testing & Quality Control', ['Leather Testing Methods', 'Footwear Testing', 'Colour Fastness', 'Physical & Chemical Tests', 'Standards & Certification', 'Inspection Procedures']]
        ],
        s5: [
          ['LF-501', 'Advanced Footwear Technology', ['Athletic Footwear Design', 'Safety Footwear', 'Orthopaedic Footwear', 'Sports Shoe Construction', 'Material Innovations', 'Testing Standards']],
          ['LF-502', 'Industrial Management', ['Production Management', 'Work Study', 'Plant Layout', 'Inventory Control', 'Costing', 'Industrial Safety']],
          ['LF-503', 'Leather Chemicals & Auxiliaries', ['Tanning Agents', 'Dyes & Pigments', 'Finishing Chemicals', 'Lubricants & Oils', 'Chemical Safety', 'Environment Compliance']],
          ['LF-504', 'Brand Development & Marketing', ['Brand Building', 'Retail Management', 'Visual Merchandising', 'Digital Marketing', 'Customer Behaviour', 'Export Markets']],
          ['LF-505(A)', 'Footwear CAD/CAM', ['CAD Concepts for Footwear', '3D Last Modelling', 'CAM Cutting Systems', 'Rapid Prototyping', 'Software Workflow', 'Implementation']],
          ['LF-506(A)', 'Sustainable Leather Technology', ['Environmental Impact', 'Chrome-Free Tanning', 'Waste Valorisation', 'Water Conservation', 'Certifications — LWG', 'Circular Economy']]
        ]
      },
    
      /* ---------------- LEATHER GOODS & FOOTWEAR ---------------- */
      LG: {
        name: 'Leather Goods & Footwear Technology', scheme: 'C-24', status: 'provisional',
        s3: [
          ['LG-302', 'Leather Materials', ['Leather Types', 'Leather Grading', 'Synthetic Leathers', 'Linings & Panels', 'Adhesives', 'Material Properties']],
          ['LG-303', 'Footwear Construction', ['Footwear Anatomy', 'Construction Methods', 'Lasting Techniques', 'Sole Attaching', 'Component Assembly', 'Finishing']],
          ['LG-304', 'Leather Goods Making', ['Bags & Wallets', 'Belts & Straps', 'Cutting & Skiving', 'Stitching Methods', 'Edge Treatment', 'Product Assembly']],
          ['LG-305', 'Design & Pattern Making', ['Design Principles', 'Pattern Drafting', 'Grading', 'Prototyping', 'Material Estimation', 'Sample Development']],
          ['LG-306', 'Workshop Practice', ['Tool Identification', 'Machine Operations', 'Cutting Practice', 'Stitching Practice', 'Assembly Practice', 'Safety in Workshop']]
        ],
        s4: [
          ['LG-402', 'Advanced Footwear Manufacturing', ['Sports Footwear', 'Formal Footwear', 'Casual & Sandals', 'Safety Footwear', 'Production Line Balance', 'Quality Assurance']],
          ['LG-403', 'Leather Garments', ['Garment Pattern Design', 'Cutting Practice', 'Stitching Techniques', 'Lining & Trims', 'Finishing Operations', 'Quality Control']],
          ['LG-404', 'Production Management', ['Production Planning', 'Capacity Utilisation', 'Workflow Analysis', 'Labour Management', 'Cost Management', 'Waste Reduction']],
          ['LG-405', 'Quality Control & Testing', ['Testing of Leather', 'Testing of Components', 'Functional Testing', 'Defect Analysis', 'Standards', 'Inspection Systems']],
          ['LG-406', 'Marketing & Entrepreneurship', ['Market Survey', 'Product Positioning', 'Pricing Strategy', 'Promotion Methods', 'Small Business Setup', 'Business Planning']]
        ],
        s5: [
          ['LG-501', 'Computer Aided Design', ['CAD Tools for Goods', '2D Pattern Software', '3D Product Modelling', 'Virtual Rendering', 'Prototyping Workflow', 'Software Integration']],
          ['LG-502', 'Shoe & Product Testing', ['Mechanical Testing', 'Chemical Testing', 'Comfort Testing', 'Durability Trials', 'Certification Requirements', 'Test Reporting']],
          ['LG-503', 'Export & Trade Practice', ['Export Procedures', 'Trade Documentation', 'Buying House Operations', 'Logistics & Shipping', 'Customs Compliance', 'International Standards']],
          ['LG-504', 'Plant Engineering & Maintenance', ['Machines in Use', 'Preventive Maintenance', 'Machine Setting', 'Troubleshooting', 'Energy Management', 'Safety Systems']],
          ['LG-505(A)', 'Footwear Comfort & Ergonomics', ['Foot Biomechanics', 'Last Design Impact', 'Cushioning & Support', 'Fit Assessment', 'Comfort Testing', 'Ergonomic Design']],
          ['LG-506(A)', 'Sustainable Product Development', ['Eco-Friendly Materials', 'Recycling of Footwear', 'Waste Management', 'Sustainable Design Practice', 'Certifications', 'Case Studies']]
        ]
      },
    
      /* ---------------- PACKAGING ---------------- */
      PK: {
        name: 'Packaging Technology', scheme: 'C-24', status: 'provisional',
        s3: [
          ['PK-302', 'Packaging Fundamentals', ['Functions of Packaging', 'Packaging Levels', 'Materials Overview', 'Packaging Requirements', 'Standards & Regulations', 'Cost Considerations']],
          ['PK-303', 'Paper & Board Packaging', ['Paper Manufacture', 'Corrugated Board', 'Box Making', 'Folding Cartons', 'Paper Properties', 'Printing on Paperboard']],
          ['PK-304', 'Plastic Packaging', ['Polymer Types', 'Flexible Packaging', 'Rigid Plastic Containers', 'Extrusion Processes', 'Injection Moulding', 'Blow Moulding']],
          ['PK-305', 'Glass & Metal Packaging', ['Glass Container Manufacture', 'Glass Bottle Design', 'Metal Can Manufacture', 'Metal Closures', 'Tinplate & Aluminium', 'Coating & Lacquering']],
          ['PK-306', 'Packaging Testing', ['Mechanical Tests', 'Barrier Property Tests', 'Drop & Compression Testing', 'Migration Testing', 'Closure Testing', 'Test Standards']]
        ],
        s4: [
          ['PK-402', 'Printing & Labelling', ['Label Types', 'Printing Techniques for Labels', 'Product Information Requirements', 'Barcodes & QR Codes', 'Anti-Counterfeit Labels', 'Label Application']],
          ['PK-403', 'Packaging Machinery', ['Filling Machines', 'Sealing & Closing Machines', 'Form-Fill-Seal Machines', 'Cartoning Machines', 'Shrink & Stretch Wrapping', 'Automation in Packaging']],
          ['PK-404', 'Food Packaging', ['Food Degradation Factors', 'Barrier Requirements', 'Active & Smart Packaging', 'Aseptic Packaging', 'Perishable Food Packaging', 'Food Contact Regulations']],
          ['PK-405', 'Packaging Design', ['Structural Design Principles', 'Graphic Design', 'Ergonomics of Packaging', 'Design for Logistics', 'Prototyping', 'Design Software']],
          ['PK-406', 'Pharmaceutical & Hazardous Packaging', ['Pharma Packaging Requirements', 'Sterility & Tamper Evidence', 'Hazardous Goods Packaging', 'Dangerous Goods Regulations', 'Transport Packaging', 'Compliance']]
        ],
        s5: [
          ['PK-501', 'Transport Packaging & Logistics', ['Distribution Environment', 'Palletisation', 'Cushioning Design', 'Corrugated Shipping Containers', 'Warehouse Handling', 'Export Packaging']],
          ['PK-502', 'Supply Chain & Packaging', ['Supply Chain Basics', 'Packaging P&L', 'Inventory & Packaging', 'Returns & Reverse Logistics', 'Sustainability in Chain', 'Case Studies']],
          ['PK-503', 'Sustainable Packaging', ['Environmental Impact', 'Recycling of Packaging', 'Biodegradable Materials', 'Reusable Packaging Systems', 'Life Cycle Assessment', 'Regulatory Trends']],
          ['PK-504', 'Packaging Plant Management', ['Plant Layout', 'Production Planning', 'Quality Management', 'Maintenance', 'Waste Reduction', 'Industrial Safety']],
          ['PK-505(A)', 'Smart & Intelligent Packaging', ['Indicators & Sensors', 'RFID in Packaging', 'Printed Electronics', 'Data Loggers', 'Connected Packaging', 'Future Applications']],
          ['PK-506(A)', 'Packaging for E-Commerce', ['E-Commerce Packaging Needs', 'Protective Packaging', 'Right-Sizing', 'Branding in E-Commerce', 'Consumer Experience', 'Circular Economy']]
        ]
      }
    };
    
  })();

  window.T4_EC_MAP = {
    1: ['hu101','sc102','sc103','sc104',['ec105','EC-105','Basic Electronics'],['ec106','EC-106','Semiconductor Devices']],
    2: ['hu201','sc202','sc203','sc204','cs205',['ec206','EC-206','Electronic Devices & Circuits']],
    3: ['sc301',['ec302','EC-302','Digital Electronics'],['ec303','EC-303','Communication Systems'],
        ['ec304','EC-304','Network Analysis'],['ec305','EC-305','Linear Integrated Circuits & Apps'],
        ['ec306','EC-306','Electronic Measuring Instruments']],
    4: ['sc401',['ec402','EC-402','Microprocessors & Microcontrollers'],'cs403',
        ['ec404','EC-404','Data Comm. & Computer Networks'],['ec405','EC-405','Microwave Communication'],
        ['ec406','EC-406','Semiconductor Technology']],
    5: ['ec501','ec502','ec503','ec504','ec505b','ec506a','cs505a','cs506b']
  };

  window.t4GetBranchCourses = function(branchCode, semFilter){
    const allEc = (typeof state !== 'undefined' && state && state.subjects) ? state.subjects : [];
    const ecById = {};
    allEc.forEach(s => { ecById[s.id] = s; });
    const br = (branchCode || window.T4_CTX.branch || 'EC').toUpperCase();
    const sFilter = Number(semFilter || 0);

    if (br === 'EC') {
      // v20.1 — resolve EC through its own map so only EC courses appear.
      const semList = (sFilter && sFilter !== 6) ? [sFilter] : [1, 2, 3, 4, 5];
      const out = [];
      const seen = {};
      semList.forEach(sm => {
        (window.T4_EC_MAP[sm] || []).forEach(item => {
          const id = Array.isArray(item) ? item[0] : item;
          if (seen[id]) return;
          const found = ecById[id];
          if (found) { seen[id] = 1; out.push(found); }
        });
      });
      if (out.length) return out;
      return allEc.filter(s => !sFilter || (s.sem || 5) === sFilter);
    }

    const maps = window.T4_SBTET.branchMaps || {};
    const bMap = maps[br];
    // v20.1 — an unmapped branch must never fall back to every course in the app.
    // v20.2 — if an authored syllabus exists for this branch, use it; otherwise
    // generate the outline in the branch's own code namespace.
    const authored = (window.T4_BRANCH_SYLLABI || {})[br];
    const list = [];
    const sems = sFilter ? [sFilter] : [1,2,3,4,5];
    let authStatus = '';
    if (authored) {
      authStatus = authored.status || 'provisional';
      sems.forEach(sm => {
        (authored['s' + sm] || []).forEach(function (course) {
          const code = course[0], cname = course[1], tops = course[2] || [];
          const id = code.toLowerCase().replace(/[^a-z0-9]/g, '');
          const units = tops.map(function (t, i) {
            return mkUnit('u' + (i + 1), 'Unit ' + (i + 1) + ': ' + t,
              (i < 2 ? 12 : 13), (i < 2 ? 'Mid-1' : i < 4 ? 'Mid-2' : 'SEE \u2605'),
              'CO' + (i + 1), 'TG SBTET ' + br + ' \u2014 ' + cname + ', unit ' + (i + 1) + ': ' + t + '.');
          });
          list.push({
            id: id, sem: sm, year: Math.ceil(sm / 2), code: code, name: cname, shortName: code,
            color: sm <= 2 ? '#0d9488' : sm <= 4 ? '#2563eb' : '#7c3aed',
            credits: 2.5, periods: 75, slot: 'core', ltp: '4:1:0', branch: br,
            isOutline: false, isAuthored: true, syllabusStatus: authStatus,
            marks: { mid1: '', mid2: '', internal: '', see: '' },
            cos: [], refs: [], pdfStatus: 'none', hours: 0, notes: '', units: units
          });
        });
      });
      if (list.length) return list;
    }
    sems.forEach(sm => {
      if (sm === 6) return;
      const entries = bMap && bMap[sm] ? bMap[sm] : (
        sm === 1 ? ['hu101','sc102','sc103','sc104',[br.toLowerCase()+'105',br+'-105',br+' Core Foundation-I'],[br.toLowerCase()+'106',br+'-106',br+' Engineering Basics-II']] :
        sm === 2 ? ['hu201','sc202','sc203','sc204','cs205',[br.toLowerCase()+'206',br+'-206',br+' Applied Core-I']] :
        sm === 3 ? ['sc301',[br.toLowerCase()+'302',br+'-302',br+' Core Subject-I'],[br.toLowerCase()+'303',br+'-303',br+' Core Subject-II'],[br.toLowerCase()+'304',br+'-304',br+' Core Subject-III'],[br.toLowerCase()+'305',br+'-305',br+' Core Subject-IV'],[br.toLowerCase()+'306',br+'-306',br+' Core Subject-V']] :
        sm === 4 ? ['sc401',[br.toLowerCase()+'402',br+'-402',br+' Intermediate Core-I'],[br.toLowerCase()+'403',br+'-403',br+' Intermediate Core-II'],[br.toLowerCase()+'404',br+'-404',br+' Intermediate Core-III'],[br.toLowerCase()+'405',br+'-405',br+' Intermediate Core-IV'],[br.toLowerCase()+'406',br+'-406',br+' Intermediate Core-V']] :
        [[br.toLowerCase()+'501',br+'-501','Industrial Mgmt & Entrepreneurship',true],[br.toLowerCase()+'502',br+'-502',br+' Advanced Core-I'],[br.toLowerCase()+'503',br+'-503',br+' Advanced Core-II'],[br.toLowerCase()+'504',br+'-504',br+' Advanced Core-III'],[br.toLowerCase()+'505a',br+'-505(A)',br+' Elective-I'],[br.toLowerCase()+'506a',br+'-506(A)',br+' Elective-II']]
      );
      entries.forEach(item => {
        if (typeof item === 'string' && ecById[item]) {
          list.push(ecById[item]);
        } else if (Array.isArray(item)) {
          const [id, code, name, obe] = item;
          list.push({
            id, sem: sm, year: Math.ceil(sm/2), code, name, shortName: code,
            color: sm<=2?'#0d9488':sm<=4?'#2563eb':'#7c3aed', credits: 2.5, periods: 75,
            obe: !!obe, isOutline: !BOOK_DATA[id], branch: br,
            isOBE: !!obe, slot: 'core', ltp: '4:1:0', marks:{mid1:'',mid2:'',internal:'',see:''}, cos:[], refs:[], pdfStatus:'none', hours:0, notes:'',
            isAuthored: false,
            syllabusStatus: ((window.T4_SBTET.branches||[]).find(function(x){return x.code===br;})||{}).isNew26 ? 'pending' : 'outline',
            units: [1,2,3,4,5,6].map(i => mkUnit('u'+i, `Unit ${i}: ${name} — Module ${i}`, 12, i<=2?'Mid-1':i<=4?'Mid-2':'SEE ★', 'CO'+i, `Official TG SBTET C-24 module ${i} of ${code} (${name}).`))
          });
        }
      });
    });
    // v20.2 — stamp the honest syllabus state on every course this branch returns
    (function () {
      var bmeta = (window.T4_SBTET.branches || []).find(function (x) { return x.code === br; });
      var st = authored ? (authored.status || 'provisional')
             : (bmeta && bmeta.isNew26) ? 'pending' : 'outline';
      list.forEach(function (c) { if (!c.syllabusStatus) c.syllabusStatus = st; });
    })();
    return list;
  };

  // ===== 22 INTERACTIVE VISUAL STEP-BY-STEP SOLVERS =====
  const fmt = (n, d=3) => Number.isFinite(n) ? Number(n.toFixed(d)).toString() : '—';
  const RES_COLS = [
    {n:'Black',v:0,c:'#111827',m:1},{n:'Brown',v:1,c:'#78350f',m:10},{n:'Red',v:2,c:'#dc2626',m:100},
    {n:'Orange',v:3,c:'#ea580c',m:1e3},{n:'Yellow',v:4,c:'#eab308',m:1e4},{n:'Green',v:5,c:'#16a34a',m:1e5},
    {n:'Blue',v:6,c:'#2563eb',m:1e6},{n:'Violet',v:7,c:'#7c3aed',m:1e7},{n:'Grey',v:8,c:'#64748b',m:1e8},{n:'White',v:9,c:'#f8fafc',m:1e9}
  ];
  const TOL_COLS = [{n:'Gold (±5%)',t:'±5%',c:'#d97706'},{n:'Silver (±10%)',t:'±10%',c:'#94a3b8'},{n:'Brown (±1%)',t:'±1%',c:'#78350f'},{n:'Red (±2%)',t:'±2%',c:'#dc2626'}];

  window.T4_SOLVERS = [
    {id:'att',cat:'TG SBTET Rules',name:'Attendance & Exam Fee',inputs:[
      {k:'mode',l:'Scheme Pattern',type:'select',opts:[['90','C-24 / C-21 Semester (90 days)'],['180','C-26 I-Year Annual (180 days)'],['it','Sem VI Ind. Training (90% rule)']],v:'90'},
      {k:'pres',l:'Days Present',v:62,min:0,max:200},{k:'held',l:'Days Held So Far',v:82,min:1,max:200}
    ],solve:x=>{
      const total = x.mode==='180'?180:(x.mode==='it'?144:90);
      const minPct = x.mode==='it'?90:75;
      const condPct = x.mode==='it'?90:65;
      const p=Math.max(0,+x.pres||0), h=Math.max(1,+x.held||1);
      const pct = (p/h)*100;
      const reqMin = Math.ceil(total*(minPct/100));
      const rem = Math.max(0, total - h);
      const need = Math.max(0, reqMin - p);
      let status, fee;
      if (pct >= minPct) { status='ELIGIBLE (Regular)'; fee = x.mode==='it'?'₹1,250 (₹650 + ₹600 cert)':'₹650 (No penalty)'; }
      else if (x.mode!=='it' && pct >= condPct) { status='CONDONATION (Medical Cert. req.)'; fee='₹650 + ₹600 = ₹1,250'; }
      else { status='DETAINED RISK (< '+condPct+'%)'; fee='Must attend more classes!'; }
      return {
        title:'TG SBTET Attendance & Fee Eligibility Check', examTag: x.mode==='180'?'C-26 Annual':'C-24 Rule',
        given:[{k:'Present',v:p+' days'},{k:'Held',v:h+' days'},{k:'Term Total',v:total+' days'},{k:'Min Req.',v:minPct+'%'}],
        find:'Current %, Status, Fee & Remaining Days Needed',
        formula:'Attendance % = [[Days Present / Days Held]] × 100',
        steps:[
          {label:'Compute Current Percentage',expr:`[[${p} / ${h}]] × 100 = ${fmt(pct,2)}%`,note:`Mandatory threshold = ${minPct}% (${reqMin} of ${total} days)`},
          {label:'Check Remaining Term Days',expr:`Remaining = ${total} − ${h} = ${rem} days`,note: need<=rem ? `Need ${need} of ${rem} remaining days to reach ${minPct}% ✓` : `Even attending all ${rem} days gives max ${fmt(((p+rem)/total)*100,1)}%`},
          {label:'Applicable Fee & Feedback Rule',expr:`${fee}`,note:'Submit mandatory online faculty feedback before downloading Hall Ticket!'}
        ],
        ans:`${fmt(pct,2)}% — ${status} | Fee: ${fee}`
      };
    }},
    {id:'sgpa',cat:'TG SBTET Rules',name:'Hybrid Grade & Pass Check',inputs:[
      {k:'type',l:'Course Type',type:'select',opts:[['th','Theory (2.5 Cr)'],['lab','Practical Lab (1.25 Cr)']],v:'th'},
      {k:'cie',l:'CIE Marks (/60)',v:45,min:0,max:60},{k:'see',l:'SEE Marks (/40)',v:28,min:0,max:40},{k:'top',l:'Class Topper SEE (/40)',v:38,min:14,max:40}
    ],solve:x=>{
      const cie=+x.cie||0, see=+x.see||0, top=Math.max(1,+x.top||40), tot=cie+see;
      const absMin = x.type==='lab'?20:14;
      const relMin = x.type==='lab'?0.5*top:0.35*top;
      const reqSee = Math.min(absMin, relMin);
      const passSee = see >= absMin;
      const passTot = tot >= (x.type==='lab'?50:35);
      const gp = tot>=90?10:tot>=80?9:tot>=70?8:tot>=60?7:tot>=50?6:tot>=40?5:tot>=35?4:0;
      const gr = gp===10?'A+':gp===9?'A':gp===8?'B+':gp===7?'B':gp===6?'C+':gp===5?'C':gp===4?'D':'F';
      return {
        title:'C-24 Hybrid Relative Grading & Pass Verification', examTag:'C-24 Exam',
        given:[{k:'CIE',v:cie+'/60'},{k:'SEE',v:see+'/40'},{k:'Topper SEE',v:top+'/40'}],
        find:'Pass status, Total /100 & Grade Point',
        formula:'Total = CIE + SEE | Theory SEE ≥ 14/40 & ≥ 35% of Topper',
        steps:[
          {label:'Check SEE Minimum',expr:`SEE = ${see} vs Abs Min ${absMin} (35%/50% of topper = ${fmt(relMin,1)})`,note:passSee?'Passes SEE criterion ✓':'Below SEE minimum!'},
          {label:'Compute Total Marks',expr:`${cie} + ${see} = ${tot} / 100`,note:`Min Total required: ${x.type==='lab'?50:35}`},
          {label:'Assign Grade & Grade Point',expr:`Grade = ${gr} (GP = ${gp}) | Credit Pts = ${gp} × ${x.type==='lab'?1.25:2.5} = ${fmt(gp*(x.type==='lab'?1.25:2.5),2)}`,note:'SGPA = Σ(Cr × GP) / Σ Cr'}
        ],
        ans:(passSee&&passTot)?`PASS — ${tot}/100 | Grade ${gr} (GP ${gp})`:`FAIL / BACKLOG (${tot}/100)`
      };
    }},
    {id:'quad',cat:'Maths (SC-102/202)',name:'Quadratic Equation Roots',inputs:[
      {k:'a',l:'a (coeff of x²)',v:1},{k:'b',l:'b (coeff of x)',v:-5},{k:'c',l:'c (constant)',v:6}
    ],solve:x=>{
      const a=+x.a||1, b=+x.b||0, c=+x.c||0, D=b*b-4*a*c;
      let ans, st3;
      if (D>0){ const r1=(-b+Math.sqrt(D))/(2*a), r2=(-b-Math.sqrt(D))/(2*a); st3=`x₁ = [[${-b}+${fmt(Math.sqrt(D))}/${2*a}]] = ${fmt(r1)},  x₂ = ${fmt(r2)}`; ans=`x₁ = ${fmt(r1)}, x₂ = ${fmt(r2)} (Real & Distinct)`; }
      else if (D===0){ const r=-b/(2*a); st3=`x = [[${-b}/${2*a}]] = ${fmt(r)}`; ans=`x = ${fmt(r)} (Real & Equal)`; }
      else { const re=-b/(2*a), im=Math.sqrt(-D)/(2*a); st3=`x = ${fmt(re)} ± j${fmt(im)}`; ans=`${fmt(re)} + j${fmt(im)}, ${fmt(re)} − j${fmt(im)} (Complex)`; }
      return {
        title:`Solve ${a}x² + (${b})x + (${c}) = 0`, examTag:'SC-102 · 3M',
        given:[{k:'a',v:a},{k:'b',v:b},{k:'c',v:c}], find:'Roots x₁, x₂',
        formula:'x = [[−b ± √(b² − 4ac) / 2a]]',
        steps:[
          {label:'Compute Discriminant D',expr:`D = (${b})² − 4(${a})(${c}) = ${b*b} − ${4*a*c} = ${fmt(D)}`,note:D>0?'D > 0 ⇒ Real & distinct':D===0?'D = 0 ⇒ Equal roots':'D < 0 ⇒ Complex conjugate'},
          {label:'Substitute into Formula',expr:st3,note:'Divided by 2a = '+fmt(2*a)}
        ], ans
      };
    }},
    {id:'mat2',cat:'Maths (SC-102/202)',name:'2×2 Matrix Det & Inverse',inputs:[
      {k:'a',l:'a₁₁',v:4},{k:'b',l:'a₁₂',v:7},{k:'c',l:'a₂₁',v:2},{k:'d',l:'a₂₂',v:6}
    ],solve:x=>{
      const a=+x.a||0,b=+x.b||0,c=+x.c||0,d=+x.d||0, det=a*d-b*c;
      return {
        title:'2×2 Matrix Determinant & Inverse A⁻¹', examTag:'SC-102 · 3M',
        given:[{k:'Row 1',v:`[${a}, ${b}]`},{k:'Row 2',v:`[${c}, ${d}]`}], find:'|A| and A⁻¹',
        formula:'|A| = ad − bc  |  A⁻¹ = [[1 / |A|]] [d, −b; −c, a]',
        steps:[
          {label:'Compute Determinant |A|',expr:`(${a})(${d}) − (${b})(${c}) = ${a*d} − ${b*c} = ${fmt(det)}`,note:det===0?'Singular matrix — NO inverse!':'Non-singular ⇒ inverse exists ✓'},
          {label:'Form Adjoint Matrix adj(A)',expr:`Swap diagonal (${d}, ${a}); negate off-diagonal (${-b}, ${-c})`,note:`adj(A) = [[${d}, ${-b}], [${-c}, ${a}]]`},
          {label:'Divide by |A|',expr:det?`Row1: [${fmt(d/det)}, ${fmt(-b/det)}]  |  Row2: [${fmt(-c/det)}, ${fmt(a/det)}]`:'Undefined (div by 0)',note:'Verify A · A⁻¹ = I'}
        ], ans: det?`|A| = ${fmt(det)} | A⁻¹ = [[${fmt(d/det)}, ${fmt(-b/det)}], [${fmt(-c/det)}, ${fmt(a/det)}]]`:'|A| = 0 (Singular, no inverse)'
      };
    }},
    {id:'deriv',cat:'Maths (SC-102/202)',name:'Polynomial Derivative & Integral',inputs:[
      {k:'a',l:'Coeff a',v:3},{k:'n',l:'Power n',v:4},{k:'x0',l:'Evaluate at x =',v:2}
    ],solve:x=>{
      const a=+x.a||0, n=+x.n||0, xv=+x.x0||0;
      const dc = a*n, dp = n-1, dval = dc*Math.pow(xv,dp);
      const ic = n===-1?'ln|x|':`${fmt(a/(n+1))}x^{${n+1}}`;
      const ival = n===-1?(xv>0?a*Math.log(xv):NaN):(a/(n+1))*Math.pow(xv,n+1);
      return {
        title:`Differentiate & Integrate f(x) = ${a}x^{${n}}`, examTag:'SC-102/202',
        given:[{k:'f(x)',v:`${a}x^{${n}}`},{k:'x',v:xv}], find:"f'(x), f'(x₀) & ∫f(x)dx",
        formula:"d/dx(ax^{n}) = anx^{n−1}  |  ∫ax^{n}dx = [[a / (n+1)]]x^{n+1} + C",
        steps:[
          {label:'Power Rule Derivative',expr:`f'(x) = (${a})(${n})x^{${n}−1} = ${fmt(dc)}x^{${dp}}`,note:`At x = ${xv}: f'(${xv}) = ${fmt(dval)}`},
          {label:'Indefinite Integral',expr:`∫${a}x^{${n}}dx = ${ic} + C`,note:`At x = ${xv} (C=0): ${fmt(ival)}`}
        ], ans:`f'(${xv}) = ${fmt(dval)}  |  ∫f(x)dx = ${ic} + C`
      };
    }},
    {id:'rescolor',cat:'Sem I (EC-105/106)',name:'4-Band Resistor Color Code',inputs:[
      {k:'b1',l:'Band 1 (1st digit)',type:'select',opts:RES_COLS.slice(1).map(c=>[String(c.v),c.n+' ('+c.v+')']),v:'4'},
      {k:'b2',l:'Band 2 (2nd digit)',type:'select',opts:RES_COLS.map(c=>[String(c.v),c.n+' ('+c.v+')']),v:'7'},
      {k:'b3',l:'Band 3 (Multiplier)',type:'select',opts:RES_COLS.slice(0,8).map(c=>[String(c.v),c.n+' (×10^'+c.v+')']),v:'2'},
      {k:'b4',l:'Band 4 (Tolerance)',type:'select',opts:TOL_COLS.map((c,i)=>[String(i),c.n]),v:'0'}
    ],customTop:x=>{
      const c1=RES_COLS[+x.b1||4], c2=RES_COLS[+x.b2||7], c3=RES_COLS[+x.b3||2], c4=TOL_COLS[+x.b4||0];
      return `<div class="t4-res-preview"><div class="t4-res-wire"></div><div class="t4-res-body"><div class="t4-res-band" style="background:${c1.c}"></div><div class="t4-res-band" style="background:${c2.c}"></div><div class="t4-res-band" style="background:${c3.c}"></div><div style="width:14px"></div><div class="t4-res-band" style="background:${c4.c}"></div></div><div class="t4-res-wire"></div></div>`;
    },solve:x=>{
      const d1=+x.b1||0, d2=+x.b2||0, mExp=+x.b3||0, tol=TOL_COLS[+x.b4||0];
      const ohms = (d1*10+d2)*Math.pow(10,mExp);
      const disp = ohms>=1e6?fmt(ohms/1e6,2)+' MΩ':ohms>=1e3?fmt(ohms/1e3,2)+' kΩ':ohms+' Ω';
      return {
        title:'4-Band Resistor Color Code Decoder', examTag:'EC-105 · Lab',
        given:[{k:'B1',v:RES_COLS[d1].n},{k:'B2',v:RES_COLS[d2].n},{k:'B3',v:RES_COLS[mExp].n},{k:'B4',v:tol.n}],
        find:'Nominal resistance & tolerance', formula:'R = (10·B₁ + B₂) × 10^{B₃} Ω ± Tol',
        steps:[
          {label:'Read Significant Digits',expr:`${d1}${d2}`,note:'Mnemonic: BB ROY of Great Britain had a Very Good Wife'},
          {label:'Apply Multiplier',expr:`${d1}${d2} × 10^{${mExp}} = ${ohms.toLocaleString()} Ω = ${disp}`,note:`Tolerance band: ${tol.t}`}
        ], ans:`R = ${disp} ${tol.t}`
      };
    }},
    {id:'ohm',cat:'Sem I (EC-105/106)',name:"Ohm's Law & Series/Parallel R",inputs:[
      {k:'v',l:'Supply Voltage V (V)',v:12},{k:'r1',l:'R₁ (Ω)',v:100},{k:'r2',l:'R₂ (Ω)',v:200}
    ],solve:x=>{
      const v=+x.v||0, r1=Math.max(.001,+x.r1||1), r2=Math.max(.001,+x.r2||1);
      const rs=r1+r2, rp=(r1*r2)/(r1+r2), is_=v/rs, ip=v/rp;
      return {
        title:'Series vs Parallel Resistance & Current', examTag:'EC-105 · 3M',
        given:[{k:'V',v:v+' V'},{k:'R₁',v:r1+' Ω'},{k:'R₂',v:r2+' Ω'}],
        find:'R_s, R_p, I_s, I_p & Power', formula:'R_s = R₁+R₂  |  R_p = [[R₁·R₂ / (R₁+R₂)]]  |  I = [[V/R]]',
        steps:[
          {label:'Series Combination',expr:`R_{s} = ${r1} + ${r2} = ${fmt(rs)} Ω  ⇒  I_{s} = ${fmt(is_*1000,2)} mA`,note:`Power P_s = V·I_s = ${fmt(v*is_,3)} W`},
          {label:'Parallel Combination',expr:`R_{p} = [[${r1}×${r2} / ${r1+r2}]] = ${fmt(rp,2)} Ω  ⇒  I_{p} = ${fmt(ip*1000,2)} mA`,note:`Power P_p = V·I_p = ${fmt(v*ip,3)} W (always < smaller R!)`}
        ], ans:`Series: ${fmt(rs)} Ω (${fmt(is_*1000,1)} mA) | Parallel: ${fmt(rp,2)} Ω (${fmt(ip*1000,1)} mA)`
      };
    }},
    {id:'thev',cat:'Sem III (EC-304)',name:'Voltage Divider & Max Power',inputs:[
      {k:'vs',l:'Source V_s (V)',v:20},{k:'r1',l:'Series R₁ (Ω)',v:6},{k:'r2',l:'Shunt R₂ (Ω)',v:4}
    ],solve:x=>{
      const vs=+x.vs||0, r1=+x.r1||1, r2=+x.r2||1;
      const vth = vs*r2/(r1+r2), rth=(r1*r2)/(r1+r2), pmax=(vth*vth)/(4*rth);
      return {
        title:"Thevenin's Equivalent & Max Power Transfer", examTag:'EC-306 · 5M',
        given:[{k:'V_s',v:vs+' V'},{k:'R₁',v:r1+' Ω'},{k:'R₂',v:r2+' Ω'}],
        find:'V_{th}, R_{th} & P_{max} (at R_L = R_{th})',
        formula:'V_{th} = V_s·[[R₂/(R₁+R₂)]]  |  R_{th} = R₁ ∥ R₂  |  P_{max} = [[V_{th}² / 4R_{th}]]',
        steps:[
          {label:'Open-Circuit Voltage V_{th}',expr:`${vs} × [[${r2} / (${r1}+${r2})]] = ${fmt(vth,3)} V`,note:'Voltage divider rule'},
          {label:'Thevenin Resistance R_{th}',expr:`[[${r1}×${r2} / (${r1}+${r2})]] = ${fmt(rth,3)} Ω`,note:'Short-circuit independent voltage source'},
          {label:'Max Power Transfer (η = 50%)',expr:`P_{max} = [[${fmt(vth,2)}² / 4(${fmt(rth,2)})]] = ${fmt(pmax,3)} W`,note:`Occurs when R_{L} = R_{th} = ${fmt(rth,2)} Ω`}
        ], ans:`V_{th} = ${fmt(vth,2)} V | R_{th} = ${fmt(rth,2)} Ω | P_{max} = ${fmt(pmax,2)} W`
      };
    }},
    {id:'rlc',cat:'Sem III (EC-304)',name:'Series RLC Resonance',inputs:[
      {k:'r',l:'R (Ω)',v:10},{k:'l',l:'L (mH)',v:10},{k:'c',l:'C (µF)',v:1}
    ],solve:x=>{
      const R=Math.max(.001,+x.r||1), L=(+x.l||1)*1e-3, C=(+x.c||1)*1e-6;
      const fr = 1/(2*Math.PI*Math.sqrt(L*C));
      const xl = 2*Math.PI*fr*L, Q = xl/R, bw = fr/Q;
      return {
        title:'Series RLC Resonance, Q-Factor & Bandwidth', examTag:'EC-306 · 5M',
        given:[{k:'R',v:R+' Ω'},{k:'L',v:x.l+' mH'},{k:'C',v:x.c+' µF'}],
        find:'f_r, X_L (=X_C), Q, BW, f₁, f₂', formula:'f_r = [[1 / 2π√(LC)]]  |  Q = [[2πf_r L / R]]  |  BW = [[f_r / Q]]',
        steps:[
          {label:'Resonant Frequency f_r',expr:`[[1 / 2π√(${fmt(L,5)}×${fmt(C,8)})]] = ${fmt(fr,2)} Hz`,note:'At resonance Z = R (minimum) & pf = 1'},
          {label:'Reactance & Q-Factor',expr:`X_L = X_C = ${fmt(xl,2)} Ω  ⇒  Q = [[${fmt(xl,2)}/${R}]] = ${fmt(Q,2)}`,note:'Sharpness of selectivity'},
          {label:'Bandwidth & Half-Power f₁, f₂',expr:`BW = ${fmt(bw,2)} Hz  |  f₁ = ${fmt(fr-bw/2,1)} Hz, f₂ = ${fmt(fr+bw/2,1)} Hz`,note:'−3 dB cutoff frequencies'}
        ], ans:`f_r = ${fmt(fr,1)} Hz | Q = ${fmt(Q,2)} | BW = ${fmt(bw,1)} Hz`
      };
    }},
    {id:'zener',cat:'Sem II (EC-206)',name:'Zener Voltage Regulator',inputs:[
      {k:'vin',l:'Input V_{in} (V)',v:15},{k:'vz',l:'Zener V_z (V)',v:5.1},{k:'rs',l:'Series R_s (Ω)',v:220},{k:'rl',l:'Load R_L (Ω)',v:510}
    ],solve:x=>{
      const vin=+x.vin||0, vz=+x.vz||5.1, rs=Math.max(1,+x.rs||1), rl=Math.max(1,+x.rl||1);
      const is_=(vin-vz)/rs*1000, il=(vz/rl)*1000, iz=is_-il, pz=vz*Math.max(0,iz)/1000;
      return {
        title:'Zener Shunt Voltage Regulator Analysis', examTag:'EC-206 · 5M',
        given:[{k:'V_{in}',v:vin+' V'},{k:'V_z',v:vz+' V'},{k:'R_s',v:rs+' Ω'},{k:'R_L',v:rl+' Ω'}],
        find:'I_s, I_L, I_Z & Zener Power P_Z', formula:'I_s = [[(V_{in}−V_z)/R_s]]  |  I_Z = I_s − I_L',
        steps:[
          {label:'Check Open-Load Voltage',expr:`V_o(open) = ${vin} × [[${rl}/(${rs}+${rl})]] = ${fmt(vin*rl/(rs+rl),2)} V`,note:vin*rl/(rs+rl)>=vz?'≥ V_z ⇒ Zener is ON (regulating!) ✓':'< V_z ⇒ Zener is OFF!'},
          {label:'Total & Load Currents',expr:`I_s = ${fmt(is_,2)} mA  |  I_L = [[${vz}/${rl}]] = ${fmt(il,2)} mA`,note:'KCL at output node'},
          {label:'Zener Current & Power',expr:`I_Z = ${fmt(is_,2)} − ${fmt(il,2)} = ${fmt(iz,2)} mA  ⇒  P_Z = ${fmt(pz*1000,1)} mW`,note:'Keep P_Z < rated Zener wattage'}
        ], ans:iz>0?`ON: I_Z = ${fmt(iz,2)} mA, P_Z = ${fmt(pz*1000,1)} mW`:'Zener OFF (not regulating)'
      };
    }},
    {id:'rect',cat:'Sem II (EC-206)',name:'Bridge / Half-Wave Rectifier',inputs:[
      {k:'type',l:'Topology',type:'select',opts:[['fw','Full-Wave Bridge (100 Hz)'],['hw','Half-Wave (50 Hz)']],v:'fw'},
      {k:'vrms',l:'Sec. V_{rms} (V)',v:12},{k:'rl',l:'Load R_L (Ω)',v:1000},{k:'c',l:'Filter C (µF)',v:470}
    ],solve:x=>{
      const vrms=+x.vrms||12, vm=vrms*Math.SQRT2, rl=Math.max(1,+x.rl||1), c=(+x.c||1)*1e-6;
      const f=x.type==='fw'?100:50, drop=x.type==='fw'?1.4:0.7;
      const vp=Math.max(0,vm-drop), vdc_nf=x.type==='fw'?(2*vp/Math.PI):(vp/Math.PI);
      const idc=vp/rl, vrpp=idc/(f*c);
      return {
        title:`${x.type==='fw'?'Bridge':'Half-Wave'} Rectifier + Capacitor Filter`, examTag:'EC-206 · 5M',
        given:[{k:'V_{rms}',v:vrms+' V'},{k:'R_L',v:rl+' Ω'},{k:'C',v:x.c+' µF'},{k:'f_{rip}',v:f+' Hz'}],
        find:'V_m, V_{dc} (unfiltered), Ripple V_{r(pp)}',
        formula:'V_m = V_{rms}√2  |  V_{r(pp)} ≈ [[I_{dc} / (f_{rip}·C)]]',
        steps:[
          {label:'Peak Voltage (after Si drop)',expr:`V_m = ${fmt(vm,2)} V  ⇒  V_{p(load)} = ${fmt(vm,2)} − ${drop} = ${fmt(vp,2)} V`,note:x.type==='fw'?'2 diodes conduct per half-cycle':'1 diode drop'},
          {label:'Unfiltered DC Output',expr:`V_{dc} = ${fmt(vdc_nf,2)} V  (PIV = ${fmt(vm,2)} V)`,note:x.type==='fw'?'η_max = 81.2%':'η_max = 40.6%'},
          {label:'Peak-to-Peak Ripple (with C)',expr:`V_{r(pp)} ≈ [[${fmt(idc*1000,2)} mA / (${f} × ${x.c} µF)]] = ${fmt(vrpp,3)} V_{pp}`,note:`Filtered V_dc ≈ V_p − V_r/2 = ${fmt(vp-vrpp/2,2)} V`}
        ], ans:`V_dc(filt) ≈ ${fmt(vp-vrpp/2,2)} V | Ripple = ${fmt(vrpp,3)} V_{pp}`
      };
    }},
    {id:'bjt',cat:'Sem II (EC-206)',name:'BJT Voltage-Divider Q-Point',inputs:[
      {k:'vcc',l:'V_{CC} (V)',v:12},{k:'r1',l:'R₁ (kΩ)',v:10},{k:'r2',l:'R₂ (kΩ)',v:2.2},{k:'rc',l:'R_C (kΩ)',v:1},{k:'re',l:'R_E (kΩ)',v:0.47}
    ],solve:x=>{
      const vcc=+x.vcc||12, r1=+x.r1||10, r2=+x.r2||2.2, rc=+x.rc||1, re=Math.max(.01,+x.re||.47);
      const vb=vcc*r2/(r1+r2), ve=Math.max(0,vb-0.7), ie=ve/re, vce=vcc-ie*(rc+re);
      const reg = vb<0.7?'CUTOFF':vce<=0.2?'SATURATION':'ACTIVE (Amplifier ✓)';
      return {
        title:'BJT Voltage-Divider Bias Q-Point (Si, V_{BE}=0.7V)', examTag:'EC-206 · 5M',
        given:[{k:'V_{CC}',v:vcc+' V'},{k:'R₁/R₂',v:`${r1}/${r2} kΩ`},{k:'R_C/R_E',v:`${rc}/${re} kΩ`}],
        find:'V_B, V_E, I_C, V_{CE} & Operating Region',
        formula:'V_B = V_{CC}[[R₂/(R₁+R₂)]]  |  I_C ≈ I_E = [[(V_B−0.7)/R_E]]',
        steps:[
          {label:'Base Voltage V_B',expr:`${vcc} × [[${r2} / (${r1}+${r2})]] = ${fmt(vb,2)} V`,note:'Stiff divider approximation'},
          {label:'Emitter Voltage & Current',expr:`V_E = ${fmt(vb,2)} − 0.7 = ${fmt(ve,2)} V  ⇒  I_C ≈ [[${fmt(ve,2)} / ${re}]] = ${fmt(ie,2)} mA`,note:'Independent of β!'},
          {label:'Collector-Emitter V_{CE}',expr:`V_{CE} = ${vcc} − ${fmt(ie,2)}(${rc}+${re}) = ${fmt(vce,2)} V`,note:`Region: ${reg}`}
        ], ans:`Q(${fmt(Math.max(0.2,vce),2)} V, ${fmt(ie,2)} mA) — ${reg}`
      };
    }},
    {id:'opamp',cat:'Sem III (EC-305)',name:'Op-Amp Gain & Active Filter',inputs:[
      {k:'mode',l:'Mode',type:'select',opts:[['inv','Inverting Amp'],['non','Non-Inverting Amp'],['lpf','1st-Order Active LPF']],v:'inv'},
      {k:'r1',l:'R₁ / R_{in} (kΩ)',v:1},{k:'rf',l:'R_f (kΩ)',v:10},{k:'vin',l:'V_{in} (V)',v:0.5},{k:'cf',l:'Filter C (µF, LPF)',v:0.01}
    ],solve:x=>{
      const r1=Math.max(.001,+x.r1||1), rf=+x.rf||10, vin=+x.vin||0.5, cf=(+x.cf||.01)*1e-6;
      const av = x.mode==='inv'?(-rf/r1):(1+rf/r1), vo=av*vin;
      const fc = 1/(2*Math.PI*(r1*1e3)*cf);
      return {
        title:`IC 741 ${x.mode==='inv'?'Inverting':x.mode==='non'?'Non-Inverting':'Active LPF'} Calculator`, examTag:'EC-305 · 3M',
        given:[{k:'R₁',v:r1+' kΩ'},{k:'R_f',v:rf+' kΩ'},{k:'V_{in}',v:vin+' V'}],
        find:x.mode==='lpf'?'Passband Gain & Cutoff f_c':'Gain A_v (linear & dB) & V_o',
        formula:x.mode==='inv'?'A_v = −[[R_f / R₁]]':'A_v = 1 + [[R_f / R₁]]',
        steps:[
          {label:'Closed-Loop Voltage Gain',expr:`A_v = ${fmt(av,2)}  (${fmt(20*Math.log10(Math.abs(av)||1),1)} dB)`,note:x.mode==='inv'?'180° phase inversion':'In-phase (0° shift)'},
          {label:'Output Voltage V_o',expr:`V_o = A_v × V_{in} = ${fmt(av,2)} × ${vin} = ${fmt(vo,2)} V`,note:'Saturates near ±11 V on ±12 V supply'},
          ...(x.mode==='lpf'?[{label:'−3 dB Cutoff Frequency',expr:`f_c = [[1 / 2π(${r1}k)(${x.cf}µ)]] = ${fmt(fc,1)} Hz`,note:'Roll-off slope = −20 dB/decade'}]:[])
        ], ans:x.mode==='lpf'?`Gain = ${fmt(av,2)} | f_c = ${fmt(fc,1)} Hz`:`A_v = ${fmt(av,2)} | V_o = ${fmt(vo,2)} V`
      };
    }},
    {id:'ic555',cat:'Sem III (EC-305)',name:'IC 555 Timer (Astable/Mono)',inputs:[
      {k:'mode',l:'Mode',type:'select',opts:[['ast','Astable (Square Wave)'],['mono','Monostable (One-Shot)']],v:'ast'},
      {k:'ra',l:'R_A (kΩ)',v:10},{k:'rb',l:'R_B (kΩ, Astable)',v:10},{k:'c',l:'C (µF)',v:0.1}
    ],solve:x=>{
      const ra=(+x.ra||10)*1e3, rb=(+x.rb||10)*1e3, c=(+x.c||.1)*1e-6;
      if (x.mode==='mono'){
        const T=1.1*ra*c;
        return {
          title:'IC 555 Monostable Pulse Width', examTag:'EC-305 · 3M',
          given:[{k:'R',v:x.ra+' kΩ'},{k:'C',v:x.c+' µF'}], find:'Pulse width T', formula:'T = 1.1 × R × C',
          steps:[{label:'Substitute R & C',expr:`T = 1.1 × (${ra}) × (${x.c}×10^{−6}) = ${fmt(T*1000,3)} ms`,note:'Triggered by NEGATIVE pulse < ⅓ V_CC at Pin 2'}],
          ans:`T = ${T>=1?fmt(T,3)+' s':fmt(T*1000,2)+' ms'}`
        };
      }
      const th=0.693*(ra+rb)*c, tl=0.693*rb*c, T=th+tl, f=1/T, d=(ra+rb)/(ra+2*rb)*100;
      return {
        title:'IC 555 Astable Multivibrator Frequency & Duty Cycle', examTag:'EC-305 · 5M',
        given:[{k:'R_A',v:x.ra+' kΩ'},{k:'R_B',v:x.rb+' kΩ'},{k:'C',v:x.c+' µF'}],
        find:'T_H, T_L, Frequency f & Duty Cycle %',
        formula:'f = [[1.44 / (R_A + 2R_B)·C]]  |  D = [[(R_A+R_B)/(R_A+2R_B)]]×100%',
        steps:[
          {label:'HIGH & LOW Times',expr:`T_H = ${fmt(th*1000,2)} ms  |  T_L = ${fmt(tl*1000,2)} ms  |  T = ${fmt(T*1000,2)} ms`,note:'Charges via R_A+R_B, discharges via R_B'},
          {label:'Frequency & Duty Cycle',expr:`f = ${fmt(f,1)} Hz  |  D = ${fmt(d,1)}%`,note:'Always > 50% without diode across R_B'}
        ], ans:`f = ${fmt(f,1)} Hz | Duty = ${fmt(d,1)}%`
      };
    }},
    {id:'numsys',cat:'Sem III (EC-302)',name:'Number Base & 2s Complement',inputs:[
      {k:'val',l:'Decimal Integer (0–65535)',v:45,min:0,max:65535}
    ],solve:x=>{
      const n=Math.max(0,Math.min(65535,Math.floor(+x.val||0)));
      const bin=n.toString(2), oct=n.toString(8), hex=n.toString(16).toUpperCase();
      const b8=n<256?bin.padStart(8,'0'):bin.padStart(16,'0');
      const ones=[...b8].map(ch=>ch==='0'?'1':'0').join('');
      const twos=(parseInt(ones,2)+1).toString(2).slice(-b8.length).padStart(b8.length,'0');
      return {
        title:`Convert (${n})₁₀ → Binary, Octal, Hex & 2's Complement`, examTag:'EC-303 · 3M',
        given:[{k:'Decimal',v:n}], find:'Base 2, 8, 16 & −'+n+" in 2's comp.",
        formula:'Repeated division by radix (2, 8, 16) — read remainders bottom-up!',
        steps:[
          {label:'Binary & Group into 3/4 bits',expr:`(${n})₁₀ = (${bin})₂`,note:`Padded ${b8.length}-bit: ${b8}`},
          {label:'Octal (3-bit) & Hex (4-bit)',expr:`Octal = (${oct})₈  |  Hex = (${hex})₁₆`,note:'0x'+hex},
          {label:"1's & 2's Complement (Signed −N)",expr:`1's: ${ones}  →  +1  →  2's: ${twos}`,note:'Standard signed representation in CPUs'}
        ], ans:`Bin: ${bin} | Oct: ${oct} | Hex: ${hex}H | 2's: ${twos}`
      };
    }},
    {id:'amfm',cat:'Sem III (EC-303)',name:'AM / FM Modulation Analyzer',inputs:[
      {k:'vmax',l:'AM V_{max} (V)',v:12},{k:'vmin',l:'AM V_{min} (V)',v:4},{k:'pc',l:'Carrier P_c (W)',v:100},{k:'fm',l:'Msg f_m (kHz)',v:5}
    ],solve:x=>{
      const vx=+x.vmax||12, vn=+x.vmin||4, pc=+x.pc||100, fm=+x.fm||5;
      const m=(vx-vn)/(vx+vn), pt=pc*(1+m*m/2), eff=(m*m/(2+m*m))*100;
      return {
        title:'AM Modulation Index, Total Power & Efficiency', examTag:'EC-304 · 5M',
        given:[{k:'V_{max}',v:vx+' V'},{k:'V_{min}',v:vn+' V'},{k:'P_c',v:pc+' W'},{k:'f_m',v:fm+' kHz'}],
        find:'m, P_t, P_{SB}, η & BW',
        formula:'m = [[(V_{max}−V_{min}) / (V_{max}+V_{min})]]  |  P_t = P_c(1 + [[m²/2]])',
        steps:[
          {label:'Modulation Index m',expr:`[[(${vx}−${vn}) / (${vx}+${vn})]] = [[${fmt(vx-vn,2)} / ${fmt(vx+vn,2)}]] = ${fmt(m,3)} (${fmt(m*100,1)}%)`,note:m>1?'⚠ Over-modulation (envelope distortion!)':'Clean modulation (m ≤ 1) ✓'},
          {label:'Total & Sideband Power',expr:`P_t = ${pc}(1 + ${fmt(m*m/2,3)}) = ${fmt(pt,2)} W  |  P_{SB} = ${fmt(pt-pc,2)} W`,note:`Each sideband = ${fmt((pt-pc)/2,2)} W`},
          {label:'Efficiency & Bandwidth',expr:`η = ${fmt(eff,1)}% (max 33.3% @ m=1)  |  BW = 2f_m = ${fmt(2*fm,1)} kHz`,note:'DSB-FC standard AM'}
        ], ans:`m = ${fmt(m,3)} | P_t = ${fmt(pt,2)} W | η = ${fmt(eff,1)}% | BW = ${fmt(2*fm,1)} kHz`
      };
    }},
    {id:'fiber',cat:'Sem V (EC-502)',name:'Optical Fiber NA & V-Number',inputs:[
      {k:'n1',l:'Core n₁',v:1.48},{k:'n2',l:'Cladding n₂',v:1.46},{k:'a',l:'Core radius a (µm)',v:4},{k:'lam',l:'Wavelength λ (µm)',v:1.55}
    ],solve:x=>{
      const n1=+x.n1||1.48, n2=Math.min(n1-.0001,+x.n2||1.46), a=+x.a||4, lam=Math.max(.1,+x.lam||1.55);
      const na=Math.sqrt(n1*n1-n2*n2), ta=Math.asin(Math.min(1,na))*180/Math.PI;
      const V=(2*Math.PI*a*na)/lam, smf=V<2.405;
      return {
        title:'Optical Fiber NA, Acceptance Angle & V-Number', examTag:'EC-502 · 5M',
        given:[{k:'n₁',v:n1},{k:'n₂',v:n2},{k:'a',v:a+' µm'},{k:'λ',v:lam+' µm'}],
        find:'NA, θ_a, V-number & Mode type',
        formula:'NA = √(n₁² − n₂²)  |  θ_a = sin⁻¹(NA)  |  V = [[2πa·NA / λ]]',
        steps:[
          {label:'Numerical Aperture & θ_a',expr:`NA = √(${fmt(n1*n1,4)} − ${fmt(n2*n2,4)}) = ${fmt(na,4)}  ⇒  θ_a = ${fmt(ta,2)}°`,note:`Critical angle θ_c = ${fmt(Math.asin(n2/n1)*180/Math.PI,2)}°`},
          {label:'Normalized Frequency V',expr:`V = [[2π(${a})(${fmt(na,4)}) / ${lam}]] = ${fmt(V,3)}`,note:smf?'V < 2.405 ⇒ Single-Mode Fiber (SMF) ✓':`V ≥ 2.405 ⇒ Multimode (~${Math.floor(V*V/2)} modes)`}
        ], ans:`NA = ${fmt(na,3)} | θ_a = ${fmt(ta,1)}° | V = ${fmt(V,2)} (${smf?'SMF':'MMF'})`
      };
    }},
    {id:'cell',cat:'Sem V (EC-502)',name:'Cellular Frequency Reuse N',inputs:[
      {k:'i',l:'Shift i',v:2,min:0,max:10},{k:'j',l:'Shift j',v:1,min:0,max:10},{k:'ch',l:'Total Channels S',v:350},{k:'m',l:'Clusters M',v:4}
    ],solve:x=>{
      const i=Math.max(0,Math.floor(+x.i||0)), j=Math.max(0,Math.floor(+x.j||0));
      const N=Math.max(1,i*i+i*j+j*j), Q=Math.sqrt(3*N), S=+x.ch||350, M=+x.m||1;
      return {
        title:'Hexagonal Cellular Cluster Size & Capacity', examTag:'EC-502 · 5M',
        given:[{k:'(i, j)',v:`(${i}, ${j})`},{k:'Channels S',v:S},{k:'Clusters M',v:M}],
        find:'N, Co-channel ratio Q = D/R, k/cell & Capacity C',
        formula:'N = i² + ij + j²  |  Q = √(3N)  |  C = M × S',
        steps:[
          {label:'Cluster Size N',expr:`${i}² + (${i})(${j}) + ${j}² = ${N} cells/cluster`,note:'Valid reuse factors: 1, 3, 4, 7, 9, 12, 13…'},
          {label:'Co-Channel Reuse Ratio Q',expr:`Q = √(3×${N}) = √(${3*N}) = ${fmt(Q,3)}`,note:'Higher Q ⇒ lower co-channel interference!'},
          {label:'Channels/Cell & System Capacity',expr:`k = [[${S}/${N}]] = ${Math.floor(S/N)} ch/cell  |  C = ${M}×${S} = ${M*S} channels`,note:'Smaller N gives higher capacity per area'}
        ], ans:`N = ${N} | Q = ${fmt(Q,2)} | ${Math.floor(S/N)} ch/cell | C = ${M*S}`
      };
    }},
    {id:'t8051',cat:'Sem IV (EC-402)',name:'8051 Timer Reload (TH/TL Hex)',inputs:[
      {k:'xtal',l:'Crystal (MHz)',type:'select',opts:[['11.0592','11.0592 MHz (Standard)'],['12','12.000 MHz']],v:'11.0592'},
      {k:'ms',l:'Desired Delay (ms)',v:5,min:0.01,max:70}
    ],solve:x=>{
      const f=+x.xtal||11.0592, tmc=12/f; // µs
      const ticks=Math.round((+x.ms||1)*1000/tmc);
      const ok=ticks<=65536;
      const reload=ok?(65536-ticks):0;
      const hx=reload.toString(16).toUpperCase().padStart(4,'0');
      return {
        title:'8051 Timer Mode-1 (16-Bit) TH0 / TL0 Hex Finder', examTag:'EC-402 · 5M',
        given:[{k:'XTAL',v:f+' MHz'},{k:'Delay',v:x.ms+' ms'}],
        find:'Machine cycle, Ticks, TH0 & TL0 (Hex)',
        formula:'T_{mc} = [[12 / XTAL]]  |  Reload = 65536 − (Delay / T_{mc})',
        steps:[
          {label:'Machine Cycle Period',expr:`T_{mc} = [[12 / ${f} MHz]] = ${fmt(tmc,4)} µs`,note:'8051 divides crystal by 12'},
          {label:'Required Clock Ticks',expr:`Ticks = [[${(+x.ms||1)*1000} µs / ${fmt(tmc,4)} µs]] = ${ticks}`,note:ok?'Fits 16-bit Mode 1 (≤ 65536) ✓':'Exceeds 16-bit max (~71 ms)! Use a loop.'},
          {label:'Compute Reload in Hex',expr:`65536 − ${ticks} = ${reload} = ${hx}H`,note:`MOV TH0, #0${hx.slice(0,2)}H  ;  MOV TL0, #0${hx.slice(2)}H`}
        ], ans:ok?`TH0 = ${hx.slice(0,2)}H, TL0 = ${hx.slice(2)}H (${hx}H)`:'Delay too long for single 16-bit pass!'
      };
    }},
    {id:'chop',cat:'Sem V (EC-504)',name:'Buck/Boost Chopper & SCR',inputs:[
      {k:'vs',l:'DC Input V_s (V)',v:24},{k:'d',l:'Duty Cycle D (0–0.95)',v:0.6,min:0.05,max:0.95},{k:'alp',l:'SCR Firing α (deg)',v:60,min:0,max:180}
    ],solve:x=>{
      const vs=+x.vs||24, d=Math.min(.95,Math.max(.05,+x.d||.5)), a=+x.alp||60;
      const buck=d*vs, boost=vs/(1-d);
      const vdc_scr=(230*Math.SQRT2/Math.PI)*(1+Math.cos(a*Math.PI/180));
      return {
        title:'DC-DC Chopper (Buck/Boost) & 1-Φ SCR Rectifier', examTag:'EC-504 · 5M',
        given:[{k:'V_s',v:vs+' V'},{k:'Duty D',v:d},{k:'SCR α (230V AC)',v:a+'°'}],
        find:'V_o (Buck), V_o (Boost) & SCR V_{dc}',
        formula:'Buck = D·V_s | Boost = [[V_s/(1−D)]] | SCR(R-load) = [[V_m/π]](1+cosα)',
        steps:[
          {label:'Step-Down (Buck) Chopper',expr:`V_o = ${d} × ${vs} = ${fmt(buck,2)} V`,note:'Always < V_s'},
          {label:'Step-Up (Boost) Chopper',expr:`V_o = [[${vs} / (1 − ${d})]] = ${fmt(boost,2)} V`,note:'Always > V_s'},
          {label:'1-Φ Full-Wave SCR (230 V rms)',expr:`V_{dc} = [[325.3 / π]](1 + cos ${a}°) = ${fmt(vdc_scr,2)} V`,note:'Pure resistive load'}
        ], ans:`Buck: ${fmt(buck,2)} V | Boost: ${fmt(boost,2)} V | SCR: ${fmt(vdc_scr,1)} V`
      };
    }},
    {id:'mlcm',cat:'Sem V (CS-506B / AI)',name:'ML Confusion Matrix Metrics',inputs:[
      {k:'tp',l:'TP',v:45},{k:'tn',l:'TN',v:40},{k:'fp',l:'FP',v:5},{k:'fn',l:'FN',v:10}
    ],solve:x=>{
      const tp=+x.tp||0, tn=+x.tn||0, fp=+x.fp||0, fn=+x.fn||0, tot=Math.max(1,tp+tn+fp+fn);
      const acc=(tp+tn)/tot, pre=tp/Math.max(1,tp+fp), rec=tp/Math.max(1,tp+fn), f1=2*pre*rec/Math.max(.0001,pre+rec);
      return {
        title:'Classification Metrics (Accuracy, Precision, Recall, F1)', examTag:'CS-506B · 5M',
        given:[{k:'TP',v:tp},{k:'TN',v:tn},{k:'FP',v:fp},{k:'FN',v:fn}],
        find:'Accuracy, Precision, Recall & F1-Score',
        formula:'P = [[TP/(TP+FP)]] | R = [[TP/(TP+FN)]] | F1 = [[2PR/(P+R)]]',
        steps:[
          {label:'Accuracy',expr:`[[(${tp}+${tn}) / ${tot}]] = ${fmt(acc*100,2)}%`,note:'Overall correctness'},
          {label:'Precision & Recall',expr:`P = ${fmt(pre,3)} (${fmt(pre*100,1)}%)  |  R = ${fmt(rec,3)} (${fmt(rec*100,1)}%)`,note:'Use F1 on imbalanced datasets!'},
          {label:'F1-Score (Harmonic Mean)',expr:`[[2(${fmt(pre,3)})(${fmt(rec,3)}) / (${fmt(pre+rec,3)})]] = ${fmt(f1,3)}`,note:`${fmt(f1*100,1)}%`}
        ], ans:`Acc ${fmt(acc*100,1)}% | P ${fmt(pre*100,1)}% | R ${fmt(rec*100,1)}% | F1 ${fmt(f1*100,1)}%`
      };
    }},
    {id:'bep',cat:'OBE (EC-501 / ME-501)',name:'BEP, EOQ & Payback (OBE)',inputs:[
      {k:'fc',l:'Fixed Cost FC (₹)',v:200000},{k:'sp',l:'Selling Price/u (₹)',v:500},{k:'vc',l:'Variable Cost/u (₹)',v:300},
      {k:'d',l:'Annual Demand D',v:1200},{k:'s',l:'Order Cost S (₹)',v:600},{k:'h',l:'Holding Cost H (₹)',v:10}
    ],solve:x=>{
      const fc=+x.fc||0, sp=+x.sp||1, vc=+x.vc||0, cm=Math.max(1,sp-vc);
      const bep=fc/cm, bepRs=bep*sp, eoq=Math.sqrt(2*(+x.d||0)*(+x.s||0)/Math.max(.01,+x.h||1));
      return {
        title:'Break-Even Point (BEP) & EOQ Solver (OBE)', examTag:'EC-501 · 5M',
        given:[{k:'FC',v:'₹'+fc.toLocaleString()},{k:'SP−VC',v:'₹'+cm+'/u'},{k:'D,S,H',v:`${x.d}, ₹${x.s}, ₹${x.h}`}],
        find:'BEP (units & ₹) and EOQ',
        formula:'BEP = [[FC / (SP − VC)]]  |  EOQ = √([[2DS / H]])',
        steps:[
          {label:'Contribution Margin / unit',expr:`${sp} − ${vc} = ₹${cm}/unit`,note:'Each unit sold covers ₹'+cm+' of fixed cost'},
          {label:'Break-Even Point',expr:`[[${fc.toLocaleString()} / ${cm}]] = ${Math.ceil(bep).toLocaleString()} units  (₹${Math.round(bepRs).toLocaleString()})`,note:'Zero profit / zero loss point'},
          {label:'Economic Order Quantity',expr:`√([[2×${x.d}×${x.s} / ${x.h}]]) = ${Math.round(eoq)} units/order`,note:`Orders/yr ≈ ${fmt((+x.d||0)/Math.max(1,eoq),1)}`}
        ], ans:`BEP = ${Math.ceil(bep)} units (₹${Math.round(bepRs).toLocaleString()}) | EOQ = ${Math.round(eoq)} units`
      };
    }}
  ];

  let activeSolverId = 'att';
  window.t4RenderSolvers = function(){
    const el = document.getElementById('t4SolversRoot');
    if (!el) return;
    const solver = window.T4_SOLVERS.find(s => s.id === activeSolverId) || window.T4_SOLVERS[0];
    const listHtml = window.T4_SOLVERS.map(s => `
      <button class="t4-solver-btn ${s.id===solver.id?'active':''}" data-on-click="t4SelectSolver('${s.id}')">
        <span>${window.t4Esc(s.name)}</span>
        <small>${window.t4Esc(s.cat)}</small>
      </button>`).join('');
    const vals = {};
    solver.inputs.forEach(inp => {
      const existing = document.getElementById('t4sv_' + solver.id + '_' + inp.k);
      vals[inp.k] = existing ? existing.value : inp.v;
    });
    const inpsHtml = solver.inputs.map(inp => {
      if (inp.type === 'select') {
        return `<div class="t4-inp-box"><label>${window.t4Esc(inp.l)}</label>
          <select id="t4sv_${solver.id}_${inp.k}" data-on-change="t4UpdateSolverOut()">
            ${inp.opts.map(([ov,ol]) => `<option value="${ov}" ${String(vals[inp.k])===String(ov)?'selected':''}>${window.t4Esc(ol)}</option>`).join('')}
          </select></div>`;
      }
      return `<div class="t4-inp-box"><label>${window.t4Esc(inp.l)}</label>
        <input type="number" step="any" id="t4sv_${solver.id}_${inp.k}" value="${vals[inp.k]}" data-on-input="t4UpdateSolverOut()"></div>`;
    }).join('');
    el.innerHTML = `
      <div class="t4-solver-layout">
        <div class="t4-solver-list">${listHtml}</div>
        <div class="t4-solver-panel">
          <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px">
            <div><span class="t4-pill c24">${window.t4Esc(solver.cat)}</span>
              <h3 style="margin:6px 0 2px;font-size:1.08rem">${window.t4Esc(solver.name)}</h3></div>
            <button class="t4-btn sm" data-on-click="t4ResetSolver()">↺ Reset Defaults</button>
          </div>
          <div class="t4-inp-grid">${inpsHtml}</div>
          <div id="t4SolverOut"></div>
        </div>
      </div>`;
    window.t4UpdateSolverOut();
  };
  window.t4SelectSolver = function(id){ activeSolverId = id; window.t4RenderSolvers(); };
  window.t4ResetSolver = function(){
    const s = window.T4_SOLVERS.find(x=>x.id===activeSolverId);
    if (!s) return;
    s.inputs.forEach(inp => { const el=document.getElementById('t4sv_'+s.id+'_'+inp.k); if(el) el.value=inp.v; });
    window.t4UpdateSolverOut();
  };
  window.t4UpdateSolverOut = function(){
    const s = window.T4_SOLVERS.find(x=>x.id===activeSolverId);
    const out = document.getElementById('t4SolverOut');
    if (!s || !out) return;
    const vals = {};
    s.inputs.forEach(inp => { const el=document.getElementById('t4sv_'+s.id+'_'+inp.k); vals[inp.k]=el?el.value:inp.v; });
    const top = s.customTop ? s.customTop(vals) : '';
    const res = s.solve(vals);
    out.innerHTML = top + window.renderStepCard(res);
  };
  window.t4OpenSolver = function(id){
    activeSolverId = id || 'att';
    const tab = document.querySelector('[data-tab="solvers"]');
    if (tab) tab.click();
    window.t4RenderSolvers();
  };

  // ===== PRACTICE & MODEL PAPERS GENERATOR (#tab-papers) =====
  let paperTimer = null, paperSecs = 0, paperRunning = false;
  let paperState = { sem: 5, subjId: 'ec502', exam: 'see', set: 'A', showAllAns: false };

  function seededPick(arr, seed, count){
    const copy = arr.slice();
    let s = seed;
    for (let i = copy.length - 1; i > 0; i--) {
      s = (s * 9301 + 49297) % 233280;
      const j = Math.floor((s / 233280) * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy.slice(0, count);
  }

  window.t4RenderPapers = function(){
    const root = document.getElementById('t4PapersRoot');
    if (!root) return;
    const courses = window.t4GetBranchCourses(window.T4_CTX.branch, paperState.sem);
    const avail = courses.length ? courses : window.t4GetBranchCourses('EC', paperState.sem);
    if (!avail.some(c => c.id === paperState.subjId) && avail[0]) paperState.subjId = avail[0].id;
    const subj = avail.find(c => c.id === paperState.subjId) || avail[0];
    const book = (subj && BOOK_DATA[subj.id]) ? BOOK_DATA[subj.id] : null;

    const unitRange = paperState.exam === 'mid1' ? [1,2] : (paperState.exam === 'mid2' ? [3,4] : [1,2,3,4,5,6]);
    const maxMarks = paperState.exam === 'see' ? 40 : 20;
    const durMins = paperState.exam === 'see' ? 120 : 60;
    const seed = (paperState.set.charCodeAt(0) * 31) + paperState.sem * 7 + (subj ? subj.id.length * 13 : 1);

    // Gather pool of Qs & worked problems
    const qaPool = [], solvedPool = [], mcqPool = [];
    if (book) {
      unitRange.forEach(ui => {
        const u = book['u'+ui];
        if (!u) return;
        (u.qa || []).forEach(q => qaPool.push({u:ui, q:q.q, a:q.a, m:q.m||q.marks||'3M'}));
        (u.solved || []).forEach(sv => solvedPool.push({u:ui, sv}));
        (u.quiz || []).forEach(qz => mcqPool.push({u:ui, q:qz.q, opts:qz.opts, ans:qz.ans, exp:qz.exp||''}));
      });
    }

    const partACount = paperState.exam === 'see' ? 8 : 4;
    const partBCount = paperState.exam === 'see' ? 4 : 2;
    const partA = book ? seededPick(qaPool, seed + 3, partACount) : Array.from({length:partACount}, (_,i)=>({u:unitRange[i%unitRange.length], q:`Define and explain a key fundamental concept from Unit ${unitRange[i%unitRange.length]} of ${subj.code} (${subj.name}).`, a:'Refer official TG SBTET C-24 syllabus notes or ask the built-in AI Tutor for an instant worked explanation.'}));
    const partB = [];
    for (let i = 0; i < partBCount; i++) {
      const svA = solvedPool[i % Math.max(1, solvedPool.length)];
      const qaB = qaPool[(partACount + i*2) % Math.max(1, qaPool.length)];
      const uNo = unitRange[(i * Math.ceil(unitRange.length/partBCount)) % unitRange.length];
      partB.push({
        num: i+1, u: uNo,
        optA: svA ? {type:'solved', sv:svA.sv, u:svA.u} : {type:'qa', q:qaB?qaB.q:`Explain architecture, principle & applications from Unit ${uNo} of ${subj.code}.`, a:qaB?qaB.a:'Structured explanation with neat labelled diagram.'},
        optB: qaB ? {type:'qa', q:qaB.q, a:qaB.a, u:qaB.u} : {type:'qa', q:`Derive key relation & list advantages/limitations in Unit ${uNo}.`, a:'Write formula, step-by-step derivation, and 4 bullet comparisons.'}
      });
    }

    const scoresHtml = (window.T4_CTX.paperScores || []).slice(0,5).map(sc =>
      `<span class="t4-pill c24">${window.t4Esc(sc.code)} ${sc.exam.toUpperCase()} (${sc.set}): <b>${sc.score}/${sc.max}</b> · ${sc.date}</span>`
    ).join(' ');

    const isObe = subj && (subj.obe || ['SC-301','SC-401','EC-501','ME-501','EE-501','CE-501'].includes(subj.code));
    const tDisp = `${String(Math.floor(paperSecs/60)).padStart(2,'0')}:${String(paperSecs%60).padStart(2,'0')}`;

    root.innerHTML = `
      <div class="t4-no-print" style="background:var(--card);border:1px solid var(--border);border-radius:14px;padding:14px;display:flex;flex-wrap:wrap;gap:10px;align-items:flex-end;justify-content:space-between">
        <div style="display:flex;flex-wrap:wrap;gap:10px;align-items:flex-end">
          <div class="t4-inp-box"><label>Semester</label>
            <select data-on-change="t4SetPaper('sem',+this.value)">
              ${[1,2,3,4,5].map(s=>`<option value="${s}" ${paperState.sem===s?'selected':''}>Sem ${s} (Year ${Math.ceil(s/2)})</option>`).join('')}
            </select></div>
          <div class="t4-inp-box" style="min-width:210px"><label>Subject (${window.T4_CTX.branch})</label>
            <select data-on-change="t4SetPaper('subjId',this.value)">
              ${avail.map(c=>`<option value="${c.id}" ${c.id===subj.id?'selected':''}>${window.t4Esc(c.code)} — ${window.t4Esc(c.name)}</option>`).join('')}
            </select></div>
          <div class="t4-inp-box"><label>Exam Type</label>
            <select data-on-change="t4SetPaper('exam',this.value)">
              <option value="mid1" ${paperState.exam==='mid1'?'selected':''}>Mid-1 (20M · 60 min · U1–2)</option>
              <option value="mid2" ${paperState.exam==='mid2'?'selected':''}>Mid-2 (20M · 60 min · U3–4)</option>
              <option value="see" ${paperState.exam==='see'?'selected':''}>SEE End Exam (40M · 2 hrs · U1–6)</option>
            </select></div>
          <div class="t4-inp-box"><label>Paper Set</label>
            <select data-on-change="t4SetPaper('set',this.value)">
              ${['A','B','C'].map(st=>`<option value="${st}" ${paperState.set===st?'selected':''}>Set ${st}</option>`).join('')}
            </select></div>
        </div>
        <div style="display:flex;flex-wrap:wrap;gap:7px;align-items:center">
          <span class="t4-timer-pill" id="t4PaperClock">⏱ ${paperSecs>0?tDisp:(durMins+':00')}</span>
          <button class="t4-btn sm primary" data-on-click="t4ToggleTimer(${durMins})">${paperRunning?'⏸ Pause':'▶ Start Timer'}</button>
          <button class="t4-btn sm" data-on-click="t4ResetTimer(${durMins})">↺</button>
          <button class="t4-btn sm" data-on-click="t4ToggleAllAns()">${paperState.showAllAns?'🙈 Hide All Keys':'👁 Show All Keys'}</button>
          <button class="t4-btn sm" data-on-click="window.print()">🖨 Print / PDF</button>
        </div>
      </div>

      ${scoresHtml ? `<div class="t4-no-print" style="margin-top:8px;display:flex;flex-wrap:wrap;gap:6px;align-items:center"><small style="color:var(--muted);font-weight:700">Recent Attempts:</small>${scoresHtml}</div>` : ''}

      <div class="t4-paper-sheet">
        <div class="t4-paper-header">
          <div style="font-size:.74rem;font-weight:800;letter-spacing:.08em;text-transform:uppercase;color:var(--muted)">State Board of Technical Education and Training, Telangana (TG SBTET)</div>
          <h2 style="margin:4px 0;font-size:1.18rem">${window.t4Esc(window.T4_CTX.scheme)} Diploma ${paperState.exam==='see'?'Semester End Examination (SEE)':paperState.exam==='mid1'?'MID-I Examination':'MID-II Examination'} — Model Paper (Set ${paperState.set})</h2>
          <div style="font-weight:800;font-size:.98rem;color:var(--primary,#2563eb)">${window.t4Esc(subj.code)} — ${window.t4Esc(subj.name)} (${window.t4Esc(window.T4_CTX.branch)} · Sem ${paperState.sem})</div>
          <div style="display:flex;justify-content:space-between;max-width:560px;margin:8px auto 0;font-size:.8rem;font-weight:700">
            <span>Time: ${durMins} Minutes</span>
            <span>Units: ${unitRange[0]}–${unitRange[unitRange.length-1]}</span>
            <span>Max Marks: ${maxMarks}</span>
          </div>
          ${isObe ? `<div style="margin-top:8px"><span class="t4-badge-obe">📖 OPEN BOOK EXAM (OBE) — Prescribed Textbooks / Official TG SBTET Handouts Permitted</span></div>` : ''}
        </div>

        <h3 style="font-size:.92rem;text-transform:uppercase;letter-spacing:.04em;margin:10px 0 8px">Part–A : Short Answer Questions (${partA.length} × 2 = ${partA.length*2} Marks) <small style="font-weight:500;color:var(--muted)">— Answer ALL questions</small></h3>
        ${partA.map((q,i) => `
          <div class="t4-paper-q">
            <div style="display:flex;justify-content:space-between;gap:8px;align-items:start">
              <div><strong>Q${i+1}.</strong> <span class="t4-pill">U${q.u}</span> ${window.formatMathExpr(q.q)}</div>
              <button class="t4-btn sm t4-no-print" data-on-click="t4ToggleAns('pa_${i}')">Key</button>
            </div>
            <div class="t4-paper-ans" id="t4ans_pa_${i}" style="display:${paperState.showAllAns?'block':'none'}">
              <strong>✓ Model Answer:</strong> ${window.formatMathExpr(q.a)}
            </div>
          </div>`).join('')}

        <h3 style="font-size:.92rem;text-transform:uppercase;letter-spacing:.04em;margin:18px 0 8px">Part–B : Analytical / Problem Solving (${partB.length} × ${paperState.exam==='see'?6:6} = ${partB.length*6} Marks) <small style="font-weight:500;color:var(--muted)">— Internal Choice (a OR b)</small></h3>
        ${partB.map((pb,i) => `
          <div class="t4-paper-q">
            <div style="display:flex;justify-content:space-between;gap:8px;align-items:start">
              <div>
                <div><strong>Q${partA.length+i+1}(a).</strong> <span class="t4-pill c24">Unit ${pb.optA.u||pb.u}</span>
                  ${pb.optA.type==='solved' ? `<strong>[Numerical]</strong> ${window.formatMathExpr(pb.optA.sv.title)} — Given: ${(pb.optA.sv.given||[]).map(g=>`${g.k}=${g.v}`).join(', ')}. Find: ${window.formatMathExpr(pb.optA.sv.find)}.` : window.formatMathExpr(pb.optA.q)}
                </div>
                <div style="text-align:center;font-weight:800;font-size:.76rem;color:var(--muted);margin:5px 0">— OR —</div>
                <div><strong>Q${partA.length+i+1}(b).</strong> <span class="t4-pill">Unit ${pb.optB.u||pb.u}</span> ${window.formatMathExpr(pb.optB.q)}</div>
              </div>
              <button class="t4-btn sm t4-no-print" data-on-click="t4ToggleAns('pb_${i}')">Visual Key</button>
            </div>
            <div class="t4-paper-ans" id="t4ans_pb_${i}" style="display:${paperState.showAllAns?'block':'none'}">
              <div style="margin-bottom:6px"><strong>(a) Step-by-Step Solution:</strong></div>
              ${pb.optA.type==='solved' ? window.renderStepCard(pb.optA.sv) : `<div>${window.formatMathExpr(pb.optA.a)}</div>`}
              <div style="margin-top:8px"><strong>(b) Key Points:</strong> ${window.formatMathExpr(pb.optB.a)}</div>
            </div>
          </div>`).join('')}

        <div class="t4-no-print" style="margin-top:16px;padding-top:12px;border-top:1px solid var(--border);display:flex;flex-wrap:wrap;gap:8px;align-items:center;justify-content:space-between">
          <div style="display:flex;gap:8px;align-items:center">
            <label style="font-size:.8rem;font-weight:700">Self-Eval Marks (/${maxMarks}):</label>
            <input type="number" id="t4PaperScoreInp" min="0" max="${maxMarks}" value="${Math.round(maxMarks*0.8)}" style="width:70px;padding:5px 8px;border-radius:8px;border:1px solid var(--border);background:var(--bg);color:var(--text)">
            <button class="t4-btn sm primary" data-on-click="t4SavePaperScore('${window.t4Esc(subj.code)}',${maxMarks})">💾 Record Score</button>
          </div>
          <button class="t4-btn sm" data-on-click="t4AskAiDirect('Explain the trickiest question from ${window.t4Esc(subj.code)} ${window.t4Esc(subj.name)} ${paperState.exam.toUpperCase()} Set ${paperState.set} step-by-step')">✦ Ask AI Tutor about this Paper</button>
        </div>
      </div>`;
  };
  window.t4SetPaper = function(k, v){ paperState[k] = v; paperState.showAllAns = false; window.t4RenderPapers(); };
  window.t4ToggleAns = function(id){ const el=document.getElementById('t4ans_'+id); if(el) el.style.display=el.style.display==='none'?'block':'none'; };
  window.t4ToggleAllAns = function(){ paperState.showAllAns = !paperState.showAllAns; window.t4RenderPapers(); };
  window.t4ToggleTimer = function(durMins){
    if (paperRunning){ clearInterval(paperTimer); paperRunning=false; window.t4RenderPapers(); return; }
    if (paperSecs<=0) paperSecs = durMins*60;
    paperRunning = true;
    paperTimer = setInterval(()=>{
      paperSecs = Math.max(0, paperSecs-1);
      const clk = document.getElementById('t4PaperClock');
      if (clk) clk.textContent = `⏱ ${String(Math.floor(paperSecs/60)).padStart(2,'0')}:${String(paperSecs%60).padStart(2,'0')}`;
      if (paperSecs===0){ clearInterval(paperTimer); paperRunning=false; }
    }, 1000);
    window.t4RenderPapers();
  };
  window.t4ResetTimer = function(durMins){ clearInterval(paperTimer); paperRunning=false; paperSecs=durMins*60; window.t4RenderPapers(); };
  window.t4SavePaperScore = function(code, max){
    const inp = document.getElementById('t4PaperScoreInp');
    const sc = Math.max(0, Math.min(max, Number(inp?inp.value:0)));
    window.T4_CTX.paperScores.unshift({code, exam:paperState.exam, set:paperState.set, score:sc, max, date:new Date().toISOString().slice(0,10)});
    window.T4_CTX.paperScores = window.T4_CTX.paperScores.slice(0,20);
    window.t4SaveCtx();
    window.t4RenderPapers();
  };
})();

/* ===== TURN 4 ENGINE PART 2: CIRCULARS/ALL-SCHEMES/40-BRANCHES HUB, DUAL ONLINE+OFFLINE AI & INTEGRATION ===== */
(function(){
  if (typeof T4_BUNDLE === 'undefined') return;

  // ---------- 1. SAFE STATE EXPANSION (Add all 24 Sem I-IV ECE courses + 16 Sem I-IV Labs) ----------
  window.t4HydrateState = function(){
    if (!state || !Array.isArray(state.subjects)) return;
    // Tag existing Sem V subjects with sem=5, year=3, branch='EC'
    state.subjects.forEach(s => {
      if (!s.sem) { s.sem = 5; s.year = 3; }
      if (!s.branch) s.branch = 'EC';
      if (s.code === 'EC-501') s.obe = true;
    });
    const haveSubj = new Set(state.subjects.map(s => s.id));
    const toPrepend = [];
    (window.T4_SEM1_4_META || []).forEach(m => {
      if (!haveSubj.has(m.id)) {
        const obj = window.t4BuildSubjectObj(m);
        // Ensure activeSubjects() / Turn 3 V-sem stats don't break
        obj.core = true;
        toPrepend.push(obj);
      }
    });
    if (toPrepend.length) {
      state.subjects = toPrepend.concat(state.subjects);
    }
    // Tag & prepend 16 Sem I-IV Labs
    if (Array.isArray(state.labs)) {
      state.labs.forEach(l => { if (!l.sem) { l.sem = 5; l.year = 3; } });
      const haveLab = new Set(state.labs.map(l => l.id));
      const newLabs = [];
      (window.T4_LAB_METAS_1_4 || []).forEach(lm => {
        if (!haveLab.has(lm.id)) {
          const guides = LAB_GUIDES[lm.id] || [];
          newLabs.push({
            id: lm.id, sem: lm.sem, year: lm.year, code: lm.code, name: lm.name,
            color: lm.color || '#0284c7', credits: 1.25, periods: 45, ltp: lm.ltp || '1:0:2',
            slot: 'core', open: false, marks: { mid1: '', mid2: '', internal: '', see: '' }, notes: '',
            experiments: guides.map((g, gi) => mkExp(`${lm.id}_e${g.id}`, 'CO'+((gi%4)+1), g.aim))
          });
        }
      });
      if (newLabs.length) state.labs = newLabs.concat(state.labs);
    }
  };

  // ---------- 2. GLOBAL CONTEXT SWITCHER BAR (Scheme · Branch · Year/Sem) ----------
  window.t4RenderCtxBar = function(){
    const bar = document.getElementById('t4CtxBar');
    if (!bar) return;
    const schemes = window.T4_SBTET.schemes || [];
    const branches = window.T4_SBTET.branches || [];
    const curSch = window.T4_CTX.scheme || 'C-24';
    const curBr = window.T4_CTX.branch || 'EC';
    const curSem = Number(window.T4_CTX.sem || 0);
    const brObj = branches.find(b => b.code === curBr) || branches[0];
    const isC26Annual = curSch === 'C-26' && curBr !== 'AME';

    const semBtns = [
      [0, 'All (I–VI)'], [1, 'S1 · Y1'], [2, 'S2 · Y1'], [3, 'S3 · Y2'],
      [4, 'S4 · Y2'], [5, 'S5 · Y3'], [6, 'S6 · IT']
    ].map(([v,lbl]) =>
      `<button class="t4-sem-pill ${curSem===v?'active':''}" data-on-click="t4SetCtx('sem',${v})">${lbl}</button>`
    ).join('');

    bar.innerHTML = `
      <div class="t4-ctx-group">
        <span class="t4-ctx-label">Scheme</span>
        <select class="t4-select" style="max-width:128px" data-on-change="t4SetCtx('scheme',this.value)" aria-label="Select TG SBTET Scheme">
          ${schemes.map(s=>`<option value="${s.id}" ${curSch===s.id?'selected':''}>${s.id}${s.id==='C-26'?' ★':''}</option>`).join('')}
        </select>
      </div>
      <div class="t4-ctx-group">
        <span class="t4-ctx-label">Branch</span>
        <select class="t4-select" data-on-change="t4SetCtx('branch',this.value)" aria-label="Select Diploma Branch">
          ${branches.map(b=>`<option value="${b.code}" ${curBr===b.code?'selected':''}>${b.code} — ${t4Esc(b.name.slice(0,28))}${b.isNew26?' ★':''}</option>`).join('')}
        </select>
      </div>
      <div class="t4-ctx-group">
        <span class="t4-ctx-label">${isC26Annual?'Term':'Sem'}</span>
        <div class="t4-sem-pills">${semBtns}</div>
      </div>
      <div style="margin-left:auto;display:flex;gap:6px;align-items:center;flex-wrap:wrap">
        ${isC26Annual ? `<span class="t4-badge-annual" title="C-26 1st-Year Annual Pattern (180 working days, 135 days = 75%)">C-26: 180d Annual</span>` : ''}
        ${curSch==='C-26'&&curBr==='AME' ? `<span class="t4-badge-annual" style="background:#059669">AME: 90d Semester</span>` : ''}
        ${brObj && brObj.isNew26 ? `<span class="t4-badge-new">NEW 2026</span>` : ''}
        <button class="t4-btn sm" data-on-click="switchTab('circulars')" title="View Latest TG SBTET Circulars (up to Dec 2026)">📢 34 Circulars</button>
      </div>`;

    const banner = document.getElementById('t4GlobalBanner');
    if (banner) {
      if (isC26Annual) {
        banner.innerHTML = `<div class="t4-banner-c26">
          <div><strong>★ TG SBTET C-26 Scheme Active (${t4Esc(curBr)} — ${t4Esc(brObj?brObj.name:'')})</strong>:
          I-Year follows <strong>180-day Annual Pattern</strong> (75% = 135 days; Condonation 65–74.9% = ₹600). Latest notice: <em>01-12-2026 C-26 Mid-1 RV/CA open!</em></div>
          <button class="t4-btn sm primary" data-on-click="t4OpenSolver('att')">Check 180d Attendance →</button>
        </div>`;
      } else if (curBr !== 'EC') {
        banner.innerHTML = `<div class="t4-banner-c26" style="border-color:rgba(124,58,237,.35);background:rgba(124,58,237,.08)">
          <div><strong>Branch: ${t4Esc(curBr)} — ${t4Esc(brObj?brObj.name:'')} (${t4Esc(curSch)})</strong>:
          Shared foundation books (English, Maths, Physics, Chemistry, C, Python, EC-501/IoT/ML) load full built-in chapters + worked math; branch core subjects show C-24 syllabus cards & AI Tutor support!</div>
          <button class="t4-btn sm" data-on-click="t4SetCtx('branch','EC')">Switch to Full ECE 3-Yr Book</button>
        </div>`;
      } else {
        banner.innerHTML = '';
      }
    }

    // Update page header counts
    const subBadge = document.getElementById('navSubjCount');
    if (subBadge) subBadge.textContent = String(t4GetBranchCourses(curBr, curSem).length);
    const labBadge = document.getElementById('navLabCount');
    if (labBadge) labBadge.textContent = String(state.labs.filter(l=>!curSem || l.sem===curSem).length);
  };

  window.t4SetCtx = function(k, v){
    window.T4_CTX[k] = v;
    if (k === 'branch' && v !== 'EC') {
      const b = (window.T4_SBTET.branches||[]).find(x=>x.code===v);
      if (b && b.isNew26 && window.T4_CTX.scheme !== 'C-26') window.T4_CTX.scheme = 'C-26';
      if (v === 'PH') window.T4_CTX.scheme = 'ER-2020';
    }
    window.t4SaveCtx();
    window.t4RenderCtxBar();
    if (k === 'sem' && v === 6) {
      if (typeof switchTab === 'function') switchTab('training');
      return;
    }
    // Refresh visible view smoothly
    if (typeof window.__loadV19Branch === 'function' && k === 'branch') {
      window.__loadV19Branch(v);
    }
    if (typeof renderAll === 'function') renderAll();
    window.t4RenderPapers();
    window.t4RenderCirculars();
    window.t4RenderSolvers();
    if (typeof showToast === 'function') {
      showToast(`Context: ${window.T4_CTX.scheme} · ${window.T4_CTX.branch} · ${window.T4_CTX.sem?'Sem '+window.T4_CTX.sem:'All Sems'}`);
    }
  };

  // ---------- 3. CIRCULARS, ALL SCHEMES & 40-BRANCHES HUB (#tab-circulars) ----------
  let circSub = 'feed'; // 'feed' | 'schemes' | 'branches' | 'calendars' | 'helpdesk'
  let circFilter = { q: '', scheme: 'ALL', cat: 'ALL', onlySaved: false, brGroup: 'ALL', pinTest: '' };

  function schemePillClass(sc){
    if (sc==='C-26') return 'c26';
    if (sc==='C-24') return 'c24';
    if (sc==='C-21') return 'c21';
    if (sc==='C-18') return 'c18';
    return 'er';
  }

  window.t4DecodePin = function(pinRaw){
    const p = String(pinRaw||'').trim().toUpperCase();
    const m = p.match(/^(\d{2})\d{3}-([A-Z]{2,4})-\d{1,4}$/);
    if (!m) return null;
    const yr = parseInt(m[1], 10), code = m[2];
    const scheme = code==='PH' ? 'ER-2020 (Pharmacy)' :
      yr>=26 ? 'C-26 (I-Yr Annual 180d' + (code==='AME'?' — AME Semester':'') + ')' :
      yr>=24 ? 'C-24 (Semester 90d · 120 Cr)' :
      yr>=21 ? 'C-21 (Supplementary Active)' :
      yr>=18 ? 'C-18 (Legacy / Mercy)' : 'Legacy (C-16S/C-14/C-09)';
    const br = (window.T4_SBTET.branches||[]).find(b=>b.code===code);
    return { pin: p, batch: '20'+m[1], code, branchName: br?br.name:'Unknown branch code', scheme };
  };

  window.t4RenderCirculars = function(){
    const root = document.getElementById('t4CircularsRoot');
    if (!root) return;
    const allCircs = (window.T4_CTX.customCircs || []).concat(window.T4_SBTET.circulars || []);
    const savedSet = new Set(window.T4_CTX.bookmarkedCircs || []);
    const cats = ['ALL','Exam Notification','Timetable','Academic Calendar','RV & CA','OBE Handouts','Supplementary / Mercy','Curriculum & Policy','Helpdesk / Official'];

    const navHtml = `
      <div class="t4-subtabs">
        <button class="t4-subtab ${circSub==='feed'?'active':''}" data-on-click="t4CircTab('feed')">📢 Circulars (${allCircs.length})</button>
        <button class="t4-subtab ${circSub==='schemes'?'active':''}" data-on-click="t4CircTab('schemes')">📊 All Schemes (C-26 to C-18)</button>
        <button class="t4-subtab ${circSub==='branches'?'active':''}" data-on-click="t4CircTab('branches')">🎓 All 40 Branches</button>
        <button class="t4-subtab ${circSub==='calendars'?'active':''}" data-on-click="t4CircTab('calendars')">📅 Academic Calendars</button>
        <button class="t4-subtab ${circSub==='helpdesk'?'active':''}" data-on-click="t4CircTab('helpdesk')">🏛 Fees & Official Helpdesk</button>
      </div>`;

    let bodyHtml = '';
    if (circSub === 'feed') {
      const q = circFilter.q.trim().toLowerCase();
      const filtered = allCircs.filter(c => {
        if (circFilter.onlySaved && !savedSet.has(c.id)) return false;
        if (circFilter.scheme !== 'ALL' && !(c.scheme||[]).includes(circFilter.scheme)) return false;
        if (circFilter.cat !== 'ALL' && c.cat !== circFilter.cat) return false;
        if (q) {
          const hay = `${c.title} ${c.summary} ${c.ref} ${c.disp} ${(c.scheme||[]).join(' ')} ${(c.branches||[]).join(' ')} ${c.cat}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      });
      bodyHtml = `
        <div style="background:var(--card);border:1px solid var(--border);border-radius:14px;padding:13px;margin-bottom:12px;display:flex;flex-direction:column;gap:9px">
          <div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center">
            <input type="text" placeholder="Search circulars (e.g. Nov 2026, OBE, RV, C-26, supply, fee, ME-501)..."
              value="${t4Esc(circFilter.q)}" data-on-input="t4SetCircF('q',this.value)"
              style="flex:1;min-width:220px;padding:7px 11px;border-radius:9px;border:1px solid var(--border);background:var(--bg);color:var(--text);font-size:.82rem">
            <select class="t4-select" data-on-change="t4SetCircF('scheme',this.value)">
              <option value="ALL" ${circFilter.scheme==='ALL'?'selected':''}>All Schemes</option>
              ${['C-26','C-24','C-21','C-18','ER-2020'].map(s=>`<option value="${s}" ${circFilter.scheme===s?'selected':''}>${s}</option>`).join('')}
            </select>
            <select class="t4-select" data-on-change="t4SetCircF('cat',this.value)">
              ${cats.map(ct=>`<option value="${ct}" ${circFilter.cat===ct?'selected':''}>${ct==='ALL'?'All Categories':ct}</option>`).join('')}
            </select>
            <button class="t4-btn sm ${circFilter.onlySaved?'primary':''}" data-on-click="t4SetCircF('onlySaved',${!circFilter.onlySaved})">★ Saved (${savedSet.size})</button>
            <button class="t4-btn sm primary" data-on-click="t4ToggleAddCirc()">+ Add Notice</button>
          </div>
          <div id="t4AddCircBox" style="display:none;padding:10px;border-radius:10px;background:var(--bg);border:1px dashed var(--border)">
            <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(170px,1fr));gap:7px">
              <input id="t4NewCircTitle" placeholder="Circular title..." style="grid-column:1/-1;padding:6px 9px;border-radius:7px;border:1px solid var(--border);background:var(--card);color:var(--text)">
              <input id="t4NewCircDate" type="date" value="2026-12-08" style="padding:6px 9px;border-radius:7px;border:1px solid var(--border);background:var(--card);color:var(--text)">
              <select id="t4NewCircScheme" style="padding:6px 9px;border-radius:7px;border:1px solid var(--border);background:var(--card);color:var(--text)">
                <option>C-24</option><option>C-26</option><option>C-21</option><option>C-18</option><option>ER-2020</option>
              </select>
              <select id="t4NewCircCat" style="padding:6px 9px;border-radius:7px;border:1px solid var(--border);background:var(--card);color:var(--text)">
                ${cats.slice(1).map(c=>`<option>${c}</option>`).join('')}
              </select>
              <input id="t4NewCircSummary" placeholder="Short summary / college instructions..." style="grid-column:1/-1;padding:6px 9px;border-radius:7px;border:1px solid var(--border);background:var(--card);color:var(--text)">
            </div>
            <div style="margin-top:8px;display:flex;gap:7px"><button class="t4-btn sm primary" data-on-click="t4SaveCustomCirc()">Save Circular Locally</button><button class="t4-btn sm" data-on-click="t4ToggleAddCirc()">Cancel</button></div>
          </div>
          <div style="font-size:.73rem;color:var(--muted)">Showing <strong>${filtered.length}</strong> verified TG SBTET notices (May 2024 C-24 Launch → <strong>01 Dec 2026</strong>, synced as of <strong>08 Dec 2026</strong>). Official source: <code>sbtet.telangana.gov.in</code></div>
        </div>
        ${filtered.length ? filtered.map(c => `
          <div class="t4-circ-card ${c.hot?'hot':''}">
            <div class="t4-circ-meta">
              ${c.hot?'<span class="t4-badge-hot">Latest / Key</span>':''}
              <span class="t4-pill">📅 ${t4Esc(c.disp)}</span>
              ${(c.scheme||[]).map(s=>`<span class="t4-pill ${schemePillClass(s)}">${t4Esc(s)}</span>`).join('')}
              <span class="t4-pill">${t4Esc(c.cat)}</span>
              ${c.custom?'<span class="t4-badge-new">My Note</span>':''}
              <button class="t4-btn sm" style="margin-left:auto" data-on-click="t4ToggleSaveCirc('${c.id}')">${savedSet.has(c.id)?'★ Saved':'☆ Save'}</button>
              <button class="t4-btn sm" data-on-click="t4AskAiDirect('Explain TG SBTET circular: ${t4Esc(c.title.replace(/'/g,''))}')">✦ Ask AI</button>
            </div>
            <div style="font-weight:800;font-size:.93rem;margin-bottom:4px">${t4Esc(c.title)}</div>
            <div style="font-size:.82rem;color:var(--text);line-height:1.5;margin-bottom:5px">${t4Esc(c.summary)}</div>
            <div style="font-size:.7rem;color:var(--muted);display:flex;justify-content:space-between;flex-wrap:wrap;gap:6px">
              <span>Ref: <code>${t4Esc(c.ref||'SBTET-TG')}</code></span>
              <span>Branches: <strong>${t4Esc((c.branches||['ALL']).join(', '))}</strong></span>
            </div>
          </div>`).join('') : '<div class="t4-circ-card">No circulars match your filter. Try clearing the search box.</div>'}`;
    } else if (circSub === 'schemes') {
      const dec = circFilter.pinTest ? window.t4DecodePin(circFilter.pinTest) : null;
      bodyHtml = `
        <div style="background:var(--card);border:1px solid var(--border);border-radius:12px;padding:12px 14px;margin-bottom:12px;display:flex;flex-wrap:wrap;gap:10px;align-items:center">
          <strong style="font-size:.83rem">🔍 PIN-to-Scheme Auto Detector:</strong>
          <input type="text" placeholder="Enter PIN e.g. 24001-EC-015 or 26004-SCT-009" value="${t4Esc(circFilter.pinTest)}"
            data-on-input="t4SetCircF('pinTest',this.value)" style="padding:6px 10px;border-radius:8px;border:1px solid var(--border);background:var(--bg);color:var(--text);min-width:250px">
          ${dec ? `<span class="t4-pill c24">Batch ${dec.batch} · <b>${dec.scheme}</b> · ${t4Esc(dec.branchName)}</span>` : '<small style="color:var(--muted)">Format: YYCCC-BR-NNN</small>'}
        </div>
        <div class="t4-table-wrap">
          <table class="t4-table">
            <thead><tr><th>Scheme</th><th>Status (Dec 2026)</th><th>PIN Prefix</th><th>Pattern & Attendance</th><th>Evaluation & Pass Rule</th><th>Key Highlights</th></tr></thead>
            <tbody>
              ${(window.T4_SBTET.schemes||[]).map(s=>`
                <tr>
                  <td><span class="t4-pill ${schemePillClass(s.id)}" style="font-size:.78rem">${t4Esc(s.id)}</span><div style="font-size:.7rem;color:var(--muted);margin-top:3px">${t4Esc(s.batches)}</div></td>
                  <td><strong>${t4Esc(s.status)}</strong></td>
                  <td><code>${t4Esc(s.pin)}</code></td>
                  <td>${t4Esc(s.pattern)}<div style="font-size:.72rem;color:var(--muted);margin-top:3px">${t4Esc(s.credits)}</div></td>
                  <td>${t4Esc(s.eval)}<div style="font-size:.72rem;color:#047857;margin-top:3px">${t4Esc(s.passRule)}</div></td>
                  <td style="font-size:.76rem">${t4Esc(s.highlights)}</td>
                </tr>`).join('')}
            </tbody>
          </table>
        </div>`;
    } else if (circSub === 'branches') {
      const groups = ['ALL','ECE / Electrical','CS / AI / IT','Core Engineering','Design / Specialized','C-26 New Branches','Pharmacy (ER-2020)'];
      const list = (window.T4_SBTET.branches||[]).filter(b => circFilter.brGroup==='ALL' || b.group===circFilter.brGroup);
      bodyHtml = `
        <div style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:12px">
          ${groups.map(g=>`<button class="t4-sem-pill ${circFilter.brGroup===g?'active':''}" data-on-click="t4SetCircF('brGroup','${g}')">${g}</button>`).join('')}
        </div>
        <div class="t4-branch-grid">
          ${list.map(b=>`
            <div class="t4-branch-card ${window.T4_CTX.branch===b.code?'active-br':''}">
              <div style="display:flex;justify-content:space-between;align-items:center;gap:6px">
                <strong style="font-size:1rem;color:var(--primary,#2563eb)">${t4Esc(b.code)}</strong>
                <div style="display:flex;gap:4px;flex-wrap:wrap">
                  ${b.isNew26?'<span class="t4-badge-new">★ NEW C-26</span>':''}
                  ${(b.schemes||[]).map(s=>`<span class="t4-pill ${schemePillClass(s)}">${s}</span>`).join('')}
                </div>
              </div>
              <div style="font-weight:700;font-size:.86rem">${t4Esc(b.name)}</div>
              <div style="font-size:.74rem;color:var(--muted);flex:1">${t4Esc(b.note)}</div>
              ${(b.obe&&b.obe.length)?`<div style="font-size:.69rem"><span class="t4-badge-obe">OBE: ${b.obe.join(', ')}</span></div>`:''}
              <button class="t4-btn sm ${window.T4_CTX.branch===b.code?'primary':''}" data-on-click="t4SetCtx('branch','${b.code}');switchTab('book')">
                ${window.T4_CTX.branch===b.code?'✓ Active Branch':'Load Branch in App →'}
              </button>
            </div>`).join('')}
        </div>`;
    } else if (circSub === 'calendars') {
      bodyHtml = (window.T4_SBTET.calendars||[]).map(cal => `
        <div style="margin-bottom:14px">
          <h3 style="font-size:.96rem;margin:0 0 6px">📅 ${t4Esc(cal.ay)}</h3>
          <div class="t4-table-wrap"><table class="t4-table">
            <thead><tr><th>Batch / Semester</th><th>Academic Milestone</th><th>Official Dates</th></tr></thead>
            <tbody>${cal.rows.map(r=>`<tr><td><strong>${t4Esc(r[0])}</strong></td><td>${t4Esc(r[1])}</td><td><code>${t4Esc(r[2])}</code></td></tr>`).join('')}</tbody>
          </table></div>
        </div>`).join('');
    } else {
      bodyHtml = `
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(270px,1fr));gap:12px">
          <div class="t4-circ-card">
            <h3 style="margin:0 0 8px;font-size:.96rem">🏛 Official TG SBTET Headquarters</h3>
            <p style="font-size:.82rem;line-height:1.6;margin:0">
              <strong>State Board of Technical Education &amp; Training, Telangana</strong><br>
              7th Floor, BRKR Bhavan / Sankethika Vidya Bhavan, Masabtank, Hyderabad – 500028<br>
              <strong>Chairperson:</strong> Smt. A. Sridevasena, IAS<br>
              <strong>Secretary:</strong> Er. A. Pullaiah<br>
              <strong>Helpdesk:</strong> <code>+91 8031404549</code> (10:30 AM – 5:00 PM)<br>
              <strong>General Email:</strong> <code>sbtet-helpdesk@telangana.gov.in</code><br>
              <strong>Pre-Exam / Clash:</strong> <code>dysecy2-sbtet@telangana.gov.in</code><br>
              <strong>Official Portal:</strong> <code>sbtet.telangana.gov.in</code>
            </p>
          </div>
          <div class="t4-circ-card">
            <h3 style="margin:0 0 8px;font-size:.96rem">💳 Verified Fee Schedule (2026)</h3>
            <table class="t4-table" style="font-size:.77rem">
              <tr><td>Regular / Supply Exam Fee (Whole/Part)</td><td><strong>₹650</strong></td></tr>
              <tr><td>Late Fee (Penalty Window)</td><td><strong>+ ₹400</strong></td></tr>
              <tr><td>Tatkal Scheme Fee (Emergency)</td><td><strong>₹3,000</strong></td></tr>
              <tr><td>Medical Condonation (65%–74.9%)</td><td><strong>+ ₹600</strong></td></tr>
              <tr><td>VI-Sem Industrial Training (XX-601)</td><td><strong>₹1,250</strong> (Late ₹1,650 / Tatkal ₹3,600)</td></tr>
              <tr><td>Copy of Answer Script (CA) / subject</td><td><strong>₹100</strong></td></tr>
              <tr><td>Revaluation (RV) / subject (±12% → RV2)</td><td><strong>₹750</strong></td></tr>
              <tr><td>Marks Entry Late Penalty (Institutions)</td><td><strong>₹1,000</strong></td></tr>
            </table>
          </div>
        </div>`;
    }

    root.innerHTML = navHtml + bodyHtml;
  };
  window.t4CircTab = function(t){ circSub = t; window.t4RenderCirculars(); };
  window.t4SetCircF = function(k, v){ circFilter[k] = v; window.t4RenderCirculars(); };
  window.t4ToggleSaveCirc = function(id){
    const arr = window.T4_CTX.bookmarkedCircs || [];
    const idx = arr.indexOf(id);
    if (idx>=0) arr.splice(idx,1); else arr.push(id);
    window.T4_CTX.bookmarkedCircs = arr;
    window.t4SaveCtx();
    window.t4RenderCirculars();
  };
  window.t4ToggleAddCirc = function(){
    const b = document.getElementById('t4AddCircBox');
    if (b) b.style.display = b.style.display==='none'?'block':'none';
  };
  window.t4SaveCustomCirc = function(){
    const t = (document.getElementById('t4NewCircTitle')?.value||'').trim();
    if (!t) return;
    const d = document.getElementById('t4NewCircDate')?.value || '2026-12-08';
    const sc = document.getElementById('t4NewCircScheme')?.value || 'C-24';
    const ct = document.getElementById('t4NewCircCat')?.value || 'Exam Notification';
    const sm = (document.getElementById('t4NewCircSummary')?.value||'').trim() || 'Added by student.';
    window.T4_CTX.customCircs.unshift({
      id: 'cust_' + Date.now(), date: d, disp: d.split('-').reverse().join('-'),
      scheme: [sc], cat: ct, branches: [window.T4_CTX.branch], hot: true, custom: true,
      title: t, ref: 'Custom Local Note', summary: sm
    });
    window.t4SaveCtx();
    window.t4RenderCirculars();
  };

  // ---------- 4. DUAL ONLINE AI + OFFLINE AI ENGINE (ZERO EXTERNAL PASTE PROMPTS!) ----------
  const PROVIDER_DEFAULTS = {
    free: { label:'Free Online AI (Zero Key)', model:'openai', placeholder:'No key required' },
    vercel: { label:'Vercel Proxy (/api/ai)', model:'openai', placeholder:'Configured in Vercel env' },
    gemini: { label:'Google Gemini', model:'gemini-2.5-flash', placeholder:'AIza...' },
    groq: { label:'Groq (Llama 3.3)', model:'llama-3.3-70b-versatile', placeholder:'gsk_...' },
    openai: { label:'OpenAI', model:'gpt-4o-mini', placeholder:'sk-...' },
    openrouter: { label:'OpenRouter', model:'openrouter/auto', placeholder:'sk-or-...' },
    ollama: { label:'Ollama / Custom', model:'llama3.2', placeholder:'(optional key)' }
  };

  window.t4RenderAiModeBars = function(){
    const mode = window.T4_CTX.aiMode || 'auto';
    const prov = window.T4_CTX.aiProvider || 'gemini';
    const pInfo = PROVIDER_DEFAULTS[prov] || PROVIDER_DEFAULTS.gemini;
    const hasKey = !!(window.T4_CTX.aiKey || '').trim() || prov === 'ollama';
    const statusTxt = mode === 'offline'
      ? '🟣 Offline AI active — 192 chapters · 151+ labs · 34 circulars · 40 branches'
      : (hasKey ? `🟢 ${pInfo.label} ready (${mode==='auto'?'Auto-fallback to Offline':'Online Only'})`
                : '🟡 Add your API key below for Live Online AI (auto-uses Offline AI until set)');

    const html = `
      <div class="t4-ai-seg">
        <button class="${mode==='auto'?'active':''}" data-on-click="t4SetAiCfg('aiMode','auto')">⚡ Auto</button>
        <button class="${mode==='online'?'active':''}" data-on-click="t4SetAiCfg('aiMode','online')">🌐 Online AI</button>
        <button class="${mode==='offline'?'active':''}" data-on-click="t4SetAiCfg('aiMode','offline')">📦 Offline AI</button>
      </div>
      ${mode !== 'offline' ? `
        <div class="t4-ai-cfg">
          <select data-on-change="t4SetAiProv(this.value)" title="Choose Online AI Provider">
            ${Object.entries(PROVIDER_DEFAULTS).map(([k,v])=>`<option value="${k}" ${prov===k?'selected':''}>${v.label}</option>`).join('')}
          </select>
          <input type="text" value="${t4Esc(window.T4_CTX.aiModel||pInfo.model)}" placeholder="Model ID" data-on-change="t4SetAiCfg('aiModel',this.value)" title="Model name">
          <input type="password" value="${t4Esc(window.T4_CTX.aiKey||'')}" placeholder="API Key: ${pInfo.placeholder} (session only)" data-on-change="t4SetAiCfg('aiKey',this.value)" style="grid-column:${prov==='ollama'?'span 1':'1/-1'}" title="Stored only in sessionStorage for this tab session">
          ${prov==='ollama'?`<input type="text" value="${t4Esc(window.T4_CTX.aiBaseUrl||'http://localhost:11434/v1/chat/completions')}" placeholder="Endpoint URL" data-on-change="t4SetAiCfg('aiBaseUrl',this.value)">`:''}
        </div>` : ''}
      <div class="t4-ai-status"><span>${statusTxt}</span></div>`;
    ['t4AiBarDrawer','t4AiBarTab'].forEach(id => {
      const el = document.getElementById(id);
      if (el) el.innerHTML = html;
    });
  };

  window.t4SetAiCfg = function(k, v){ window.T4_CTX[k] = v; window.t4SaveCtx(); window.t4RenderAiModeBars(); };
  window.t4SetAiProv = function(p){
    window.T4_CTX.aiProvider = p;
    window.T4_CTX.aiModel = (PROVIDER_DEFAULTS[p]||PROVIDER_DEFAULTS.gemini).model;
    window.t4SaveCtx();
    window.t4RenderAiModeBars();
  };

  // Safe local math / expression check for instant step-by-step AI answer
  // v17: conversational / meta intents. These are NOT curriculum questions and must
  // never trigger the syllabus-mismatch panel or a topic dump.
  function v17GreetingReply(q){
    const t = String(q||'').toLowerCase().replace(/[!.?,]+/g,'').replace(/\s+/g,' ').trim();
    if (!t) return null;
    const G = {
      greet: /^(hi+|hello+|hey+|yo|hola|namaste|namaskaram+|good (morning|afternoon|evening|night)|gm|gn|sup|wassup|hai|helo)\b/,
      thanks: /^(thanks|thank you|thnks|ty|thx|dhanyavadalu|dhanyavadamulu)\b/,
      bye: /^(bye|goodbye|see you|ok bye|gtg)\b/,
      who: /^(who are you|what are you|your name|introduce yourself|about you)\b/,
      help: /^(help|what can you do|how do you work|what do you do|features|guide me)\b/,
      affirm: /^(ok|okay|k|kk|hmm+|cool|nice|good|great|fine|yes|no|yeah|yep|nope|sure)\b/
    };
    const has = k => G[k].test(t);
    const base = 'SBTET C-24 ECE Smart Study AI Tutor';
    if (has('greet') && t.split(' ').length <= 4)
      return { kind:'greeting', text:`Hello! 👋 I'm your **${base}** for Telangana SBTET C-24 Electronics & Communication.

I have **565 official topics**, **2,133 SLOs**, and **19 lab courses** loaded offline — plus textbook-style diagrams, circuits, 3D models and worked examples.

Ask me something like:
• “Explain BJT voltage divider bias”
• “SCR latching current vs holding current”
• “IC 555 astable derivation”
• “Laplace initial value theorem”` };
    if (has('thanks'))
      return { kind:'greeting', text:`You're welcome! 🙌 Keep going — ask me any C-24 ECE topic and I'll give you a full textbook-style lesson with diagrams and worked examples.` };
    if (has('bye'))
      return { kind:'greeting', text:`Goodbye! 👋 Your progress is saved automatically. Come back anytime — every topic, formula and diagram will be right where you left it.` };
    if (has('who'))
      return { kind:'greeting', text:`I'm the **${base}** built into this app.

**What I do:** explain any of the 565 official TG SBTET C-24 ECE topics using the textbook method — definition → derivation → worked example → diagram → self-check.

**Offline:** works with no internet, using the official curriculum database.
**Online:** connect an API key (Gemini / Groq / OpenAI / OpenRouter) or use the zero-key free mode for open-ended questions.` };
    if (has('help'))
      return { kind:'greeting', text:`**Here's how to use me:**

1. **Ask a topic** — “explain Zener diode regulation”, “MOSFET fabrication steps”
2. **Ask a numeric** — “calculate voltage gain for Rc=2k, re=25Ω”
3. **Use the AI Provider button** — switch between Free / Gemini / Groq / OpenAI
4. **Scope selector** — restrict answers to one subject

I answer only from the official C-24 curriculum so you never get wrong study material.` };
    if (has('affirm') && t.split(' ').length === 1)
      return { kind:'greeting', text:`Got it. 👍 What topic should we cover next?` };
    return null;
  }
  window.v17GreetingReply = v17GreetingReply;

  function tryOfflineSmartAnswer(q){
    // v17: conversational intents first — never send a greeting through the syllabus gate
    const _g17 = v17GreetingReply(q);
    if (_g17) return _g17;
    const pin = window.t4DecodePin(q.match(/\b\d{2}\d{3}-[A-Za-z]{2,4}-\d{1,4}\b/)?.[0] || '');
    if (pin) {
      return {
        kind: 'pin', title: `PIN Decoded: ${pin.pin}`,
        card: {
          title:`TG SBTET PIN Lookup — ${pin.pin}`, examTag:'Official Mapping',
          given:[{k:'Admitted Year',v:pin.batch},{k:'Branch Code',v:pin.code}],
          find:'Active Curriculum Scheme & Branch',
          formula:'PIN Format = YY (Year) + CCC (College) − BR (Branch) − NNN (Roll)',
          steps:[
            {label:'Scheme Identification',expr:pin.scheme,note:'Verified against TG SBTET official scheme map'},
            {label:'Branch Name',expr:pin.branchName,note:'Switch using the top Branch bar to load subjects!'}
          ],
          ans:`${pin.code} · ${pin.scheme}`
        }
      };
    }
    // Check circular queries
    const ql = q.toLowerCase();
    if (/circular|notif|timetable|rv|reval|supply|mercy|c-26|c26|calendar|helpdesk|nov.?2026|dec.?2026|fee|tatkal|condonation|last working/.test(ql)) {
      const circs = (window.T4_CTX.customCircs||[]).concat(window.T4_SBTET.circulars||[]);
      const toks = ql.split(/[^a-z0-9]+/).filter(w=>w.length>=2);
      const scored = circs.map(c => {
        const hay = `${c.title} ${c.summary} ${c.disp} ${(c.scheme||[]).join(' ')} ${c.cat}`.toLowerCase();
        let sc = 0; toks.forEach(t => { if (hay.includes(t)) sc += (c.title.toLowerCase().includes(t)?3:1); });
        return {c, sc};
      }).filter(x=>x.sc>0).sort((a,b)=>b.sc-a.sc).slice(0,3);
      if (scored.length) return { kind:'circulars', items: scored.map(x=>x.c) };
    }
    // Simple arithmetic expression e.g. "solve 12*4 + 8/2"
    const mExpr = q.match(/(?:calc|solve|compute|evaluate|=)?\s*([\d.\s+\-*/()^]{3,40})\s*$/i);
    if (mExpr && /[\+\-\*\/]/.test(mExpr[1]) && /^[\d.\s+\-*/()]+$/.test(mExpr[1].trim())) {
      try {
        const raw = mExpr[1].trim();
        const val = Function('"use strict"; return (' + raw + ');')();
        if (Number.isFinite(val)) {
          return {
            kind:'calc',
            card:{
              title:`Quick Calculation: ${raw}`, examTag:'Step Solver',
              given:[{k:'Expression',v:raw}], find:'Exact numerical value',
              formula:'BODMAS / PEMDAS order of operations',
              steps:[{label:'Evaluate Expression',expr:`${raw} = ${Number(val.toFixed(6))}`,note:'For full engineering derivations open the 22 Visual Solvers tab!'}],
              ans:String(Number(val.toFixed(6)))
            }
          };
        }
      } catch(e){}
    }
    return null;
  }

  async function callOnlineAi(q, groundedContext, sidHint){
    const prov = window.T4_CTX.aiProvider || 'gemini';
    const key = (window.T4_CTX.aiKey || '').trim();
    const model = (window.T4_CTX.aiModel || (PROVIDER_DEFAULTS[prov]||{}).model || '').trim();
    if (!key && prov !== 'ollama' && prov !== 'free' && prov !== 'vercel') throw new Error('NO_KEY');
    if (prov === 'free' || prov === 'vercel') {
      const sysFree = (typeof window.buildProfessorSystemPrompt === 'function') ? window.buildProfessorSystemPrompt(window.T4_CTX.scheme, window.T4_CTX.branch, groundedContext, sidHint) : groundedContext;
      if (typeof window.v13CallFreeOnlineAi === 'function') {
        const rFree = await window.v13CallFreeOnlineAi(sysFree, q, window.T4_CTX && window.T4_CTX.aiHistory);
        return { text: rFree.text, provider: rFree.provider };
      }
    }

    const sys = (typeof window.buildProfessorSystemPrompt === 'function') ? window.buildProfessorSystemPrompt(window.T4_CTX.scheme, window.T4_CTX.branch, groundedContext, sidHint) : groundedContext;

    const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const timer = ctrl ? setTimeout(()=>ctrl.abort(), 18000) : null;
    try {
      let resp, data, text = '';
      if (prov === 'gemini') {
        const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(key)}`;
        resp = await fetch(url, {
          method:'POST', headers:{'Content-Type':'application/json'},
          body: JSON.stringify({ contents:[{ parts:[{ text: sys + '\n\nStudent Question: ' + q }] }] }),
          signal: ctrl ? ctrl.signal : undefined
        });
        if (!resp.ok) throw new Error('HTTP ' + resp.status);
        data = await resp.json();
        text = data?.candidates?.[0]?.content?.parts?.map(p=>p.text).join('\n') || '';
      } else {
        const url = prov==='groq' ? 'https://api.groq.com/openai/v1/chat/completions'
          : prov==='openai' ? 'https://api.openai.com/v1/chat/completions'
          : prov==='openrouter' ? 'https://openrouter.ai/api/v1/chat/completions'
          : (window.T4_CTX.aiBaseUrl || 'http://localhost:11434/v1/chat/completions');
        const headers = {'Content-Type':'application/json'};
        if (key) headers['Authorization'] = 'Bearer ' + key;
        resp = await fetch(url, {
          method:'POST', headers,
          body: JSON.stringify({ model, messages:[{role:'system',content:sys},{role:'user',content:q}], temperature:0.3 }),
          signal: ctrl ? ctrl.signal : undefined
        });
        if (!resp.ok) throw new Error('HTTP ' + resp.status);
        data = await resp.json();
        text = data?.choices?.[0]?.message?.content || '';
      }
      if (!text.trim()) throw new Error('EMPTY');
      return text.trim();
    } finally {
      if (timer) clearTimeout(timer);
    }
  }

  function formatAiMarkdown(txt){
    return txt.split(/\n{2,}/).map(block => {
      const b = block.trim();
      if (!b) return '';
      if (b.startsWith('```')) {
        const code = b.replace(/^```[a-z]*\n?/i,'').replace(/```$/,'');
        return `<pre style="background:var(--bg);padding:8px 10px;border-radius:8px;overflow-x:auto;font-size:.76rem;border:1px solid var(--border)"><code>${t4Esc(code)}</code></pre>`;
      }
      let h = window.formatMathExpr(b);
      h = h.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
      h = h.replace(/`([^`]+)`/g, '<code style="background:var(--bg);padding:1px 4px;border-radius:4px">$1</code>');
      h = h.replace(/\n/g, '<br>');
      return `<p style="margin:6px 0;line-height:1.55;font-size:.83rem">${h}</p>`;
    }).join('');
  }

  // Expand search index with all 34 circulars, 40 branches, and worked problems!
  const origRebuild = typeof rebuildAiIndex === 'function' ? rebuildAiIndex : null;
  window.t4ExtendAiIndex = function(){
    if (origRebuild) origRebuild();
    if (typeof aiDocs === 'undefined' || !Array.isArray(aiDocs)) return;
    const tok = (typeof tokenize === 'function')
      ? tokenize
      : (str => String(str||'').toLowerCase().split(/[^a-z0-9]+/).filter(w=>w.length>=2));
    const pushDoc = (doc, rawText) => {
      const tokens = tok(rawText || (doc.title + ' ' + doc.body));
      const tTokens = tok(doc.title || '');
      const tf = {};
      for (const w of tokens) tf[w] = (tf[w] || 0) + 1;
      doc.tokens = tokens;
      doc.tTokens = tTokens;
      doc.tf = tf;
      doc.tSet = new Set(tTokens);
      aiDocs.push(doc);
    };
    // Add all 34 circulars (plus any custom circulars)
    ((window.T4_CTX.customCircs||[]).concat(window.T4_SBTET.circulars||[])).forEach(c => {
      const body = c.summary + (c.ref?`\nRef: ${c.ref}`:'');
      pushDoc({
        kind:'rule', sid:'rules', uIdx:0, badge:`CIRCULAR · ${c.disp}`,
        title: c.title, snippet: c.summary.slice(0,180), body
      }, `${c.title} ${c.summary} ${c.disp} ${(c.scheme||[]).join(' ')} ${c.cat} ${(c.branches||[]).join(' ')}`);
    });
    // Add all 40 branches
    (window.T4_SBTET.branches||[]).forEach(b => {
      pushDoc({
        kind:'rule', sid:'rules', uIdx:0, badge:`BRANCH · ${b.code}`,
        title: `${b.code} — ${b.name} (${(b.schemes||[]).join(', ')})`,
        snippet: b.note, body: `${b.note} | Group: ${b.group} | Schemes: ${(b.schemes||[]).join(', ')}`
      }, `${b.code} ${b.name} ${b.group} ${b.note} ${(b.schemes||[]).join(' ')}`);
    });
    // Add worked step-by-step problems across ALL 32 ECE courses
    Object.entries(BOOK_DATA).forEach(([sid, units]) => {
      Object.entries(units||{}).forEach(([uKey, ch]) => {
        const uNum = parseInt(uKey.slice(1),10)||1;
        (ch.solved||[]).forEach(sv => {
          const body = (sv.steps||[]).map((s,i)=>`Step ${i+1} (${s.label}): ${s.expr}`).join('\n');
          pushDoc({
            kind:'solved', sid, uIdx:uNum-1, badge:`WORKED · ${sid.toUpperCase()} U${uNum}`,
            title: sv.title, snippet: `Formula: ${sv.formula} → Ans: ${sv.ans}`,
            body, formula: sv.formula || '', svObj: sv
          }, `${sid} ${sv.title} ${sv.find||''} ${sv.formula||''} ${sv.ans||''} ${body}`);
        });
      });
    });
    // Recompute IDF weights across full expanded corpus
    const df = {};
    let totalLen = 0;
    for (const d of aiDocs) {
      totalLen += (d.tokens ? d.tokens.length : 1) || 1;
      for (const w of Object.keys(d.tf || {})) df[w] = (df[w] || 0) + 1;
    }
    const N = aiDocs.length || 1;
    if (typeof aiAvgLen !== 'undefined') aiAvgLen = totalLen / N;
    if (typeof aiIdf !== 'undefined') {
      aiIdf = {};
      for (const [w, c] of Object.entries(df)) aiIdf[w] = Math.log(1 + (N - c + 0.5) / (c + 0.5));
    }
  };

  // Override submitStudyAi with Dual Online + Offline + Auto AI (Zero external paste prompts!)
  window.submitStudyAi = async function(customQ, customScope, sourceElId){
    if (typeof ensureTurn3State === 'function') ensureTurn3State();
    let q = customQ;
    let scope = customScope || 'all';
    if (!q && sourceElId) {
      const inp = document.getElementById(sourceElId);
      q = inp ? inp.value.trim() : '';
      if (inp) inp.value = '';
      const scEl = document.getElementById(sourceElId==='aiTabInput'?'aiTabScope':'aiDrawerScope');
      if (scEl) scope = scEl.value || 'all';
    }
    if (!q) return;

    if (!aiDocs.length || aiDocs.length < 400) window.t4ExtendAiIndex();
    const smart = tryOfflineSmartAnswer(q);
    const hits = (typeof searchKnowledgeBase === 'function' ? searchKnowledgeBase(q, scope, 5) : []).map(h => ({
      kind:h.kind, sid:h.sid, uIdx:h.uIdx, cid:h.cid, expIdx:h.expIdx,
      badge:h.badge, title:h.title, snippet:h.snippet, body:h.body,
      formula:h.formula||'', code:h.code||'', tip:h.tip||'', svObj:h.svObj||null
    }));

    const mode = window.T4_CTX.aiMode || 'auto';
    const entry = { id: (typeof uid==='function'?uid():String(Date.now())), q, scope, hits, smart, aiSource: 'offline', onlineText: '', fallbackNote: '' };

    // v17 FIX: free / vercel / ollama need NO api key. Auto mode must actually try them,
    // otherwise the working zero-key online AI was never contacted (silent offline fallback).
    const _v17prov = window.T4_CTX.aiProvider || 'free';
    const _v17keyless = (_v17prov === 'free' || _v17prov === 'vercel' || _v17prov === 'ollama');
    const tryOnline = (mode === 'online') || (mode === 'auto' && (_v17keyless || !!((window.T4_CTX.aiKey||'').trim())));
    if (tryOnline) {
      entry.aiSource = 'loading';
      state.aiHistory.push(entry);
      if (state.aiHistory.length > 25) state.aiHistory = state.aiHistory.slice(-25);
      renderAiFeeds();
      const ctxStr = (typeof window.aiBuildRichContext === 'function') ? window.aiBuildRichContext(q, hits) : hits.map(h=>`[${h.badge}] ${h.title}: ${h.body||h.snippet} ${h.formula?'Formula: '+h.formula:''}`).join('\n');
      try {
        const _topSid = (hits && hits.find(h => h.sid && h.sid !== 'all') || {}).sid || (scope && scope !== 'all' ? scope : '');
        const aiRes = await callOnlineAi(q, ctxStr, _topSid);
        const aiText = (aiRes && typeof aiRes === 'object') ? String(aiRes.text || '') : String(aiRes || '');
        const aiProvLabel = (aiRes && typeof aiRes === 'object' && aiRes.provider)
          ? aiRes.provider
          : ((PROVIDER_DEFAULTS[window.T4_CTX.aiProvider]||{}).label || 'Online AI');
        if (!aiText.trim()) throw new Error('EMPTY');
        entry.aiSource = 'online';
        entry.onlineText = aiText;
        entry.provLabel = aiProvLabel;
      } catch(err) {
        entry.aiSource = 'fallback';
        entry.fallbackNote = err.message === 'NO_KEY'
          ? 'No API key set — answered instantly via Offline Knowledge Base.'
          : 'Live network request blocked or failed (sandboxed previews block internet; download HTML to use live API keys). Answered via Offline AI!';
      }
    } else {
      state.aiHistory.push(entry);
      if (state.aiHistory.length > 25) state.aiHistory = state.aiHistory.slice(-25);
    }

    state.boost.doubtsAsked = (state.boost.doubtsAsked || 0) + 1;
    if (typeof awardXp === 'function') awardXp(5, 'ai_' + Math.min(state.boost.doubtsAsked, 30), '');
    if (typeof saveState === 'function') saveState(true);
    window.t4RenderAiFeedsEnhanced();
    if (typeof renderBoostPill === 'function') renderBoostPill();
  };

  window.t4RenderAiFeedsEnhanced = function(){
    if (typeof renderAiFeeds === 'function') renderAiFeeds();
    // Enhance rendered cards with online text, smart step cards, and badges (zero paste prompts!)
    const welcome = `
      <div class="ai-msg-bot">
        <span class="t4-ai-badge offline">✦ Dual Online + Offline Study AI</span>
        <div style="font-weight:700;margin-bottom:4px">SBTET Syllabus-Based Teaching Agent (TG SBTET C-24 · Sem I–VI · Verified Circulars)</div>
        <div style="font-size:.74rem;color:var(--muted);margin-bottom:4px">Follows the official SBTET curriculum strictly (no outside topics, subject-adapted method): <strong>1. Exact SBTET topic name</strong> → <strong>2. Detailed explanation</strong> → <strong>3. Diagrams, formulas, tables &amp; worked examples</strong> → <strong>4. Separate quick revision notes</strong>.</div>
        <details style="margin:5px 0 6px;border:1px solid var(--border);border-radius:7px;padding:5px 9px;background:var(--bg);font-size:.72rem">
          <summary style="cursor:pointer;font-weight:700;color:var(--primary,#2563eb)">📜 View Active Default System Prompt (SBTET Syllabus-Strict) ▾</summary>
          <pre style="white-space:pre-wrap;font-family:ui-monospace,Menlo,monospace;font-size:.67rem;line-height:1.45;margin:6px 0;max-height:210px;overflow-y:auto;color:var(--text)">${t4Esc(window.SBTET_DEFAULT_SYSTEM_PROMPT || '')}</pre>
          <button type="button" class="t4-btn sm" data-on-click="sbtetCopySystemPrompt()">Copy System Prompt</button>
        </details>
        <div style="font-size:.78rem;color:var(--muted)">Try: <em>"24001-EC-015"</em> · <em>"C-26 attendance rule"</em> · <em>"Nov 2026 exam fee"</em> · <em>"BJT voltage divider"</em> · <em>"IC 555 astable"</em> · <em>"Optical fiber NA"</em> · <em>"8051 timer"</em></div>
      </div>`;
    const html = welcome + (state.aiHistory||[]).map(e => {
      let body = '';
      if (e.aiSource === 'loading') {
        body = `<span class="t4-ai-badge online">🌐 Contacting Live AI...</span><div style="font-size:.82rem">Preparing Complete Learning Explanation (12-step lesson) &amp; separate Quick Revision notes...</div>`;
      } else {
        if (e.aiSource === 'online' && e.onlineText) {
          body += `<span class="t4-ai-badge online">🌐 Online AI · ${t4Esc(e.provLabel||'Live')}</span>${typeof window.formatAiMarkdownEnhanced === 'function' ? window.formatAiMarkdownEnhanced(e.onlineText, e.id, e.viewMode || 'learn') : formatAiMarkdown(e.onlineText)}`;
        } else if (e.aiSource === 'fallback') {
          body += `<span class="t4-ai-badge fallback">⚡ Offline Fallback</span><div style="font-size:.71rem;color:var(--muted);margin-bottom:6px">${t4Esc(e.fallbackNote)}</div>`;
        } else {
          body += `<span class="t4-ai-badge offline">📦 Offline Knowledge Base</span>`;
        }
        if (e.smart && e.smart.kind === 'greeting' && e.smart.text) {
          body += `<div class="v17-greet-card">${formatAiMarkdown(e.smart.text)}</div>`;
        }
        if (e.smart && e.smart.card) body += window.renderStepCard(e.smart.card);
        if (e.smart && e.smart.items) {
          body += e.smart.items.map(c=>`
            <div style="padding:8px 10px;border:1px solid var(--border);border-radius:9px;margin:6px 0;background:var(--bg)">
              <div style="font-size:.69rem;color:var(--primary,#2563eb);font-weight:800">${t4Esc(c.disp)} · ${t4Esc((c.scheme||[]).join('/'))} · ${t4Esc(c.cat)}</div>
              <div style="font-weight:700;font-size:.82rem">${t4Esc(c.title)}</div>
              <div style="font-size:.77rem;margin-top:2px">${t4Esc(c.summary)}</div>
            </div>`).join('');
        }
        if (e.hits && e.hits.length && e.aiSource !== 'online') {
          // V14: check syllabus membership FIRST — never build a lesson from an off-topic match
          const _inSyl = (typeof window.sbtetCheckInCurriculum === 'function')
            ? window.sbtetCheckInCurriculum(e.q || '', e.hits).inSyllabus : true;
          // v15: a question that matches a real curriculum topic should render the
          // full two-part lesson, even when the intent classifier also fired a
          // generic 'circulars' card. Previously that card suppressed the lesson.
          const _isTopicQ = !e.smart || e.smart.kind === 'calc' || e.smart.kind === 'circulars';
          // v17: greetings & meta answers are never routed through the syllabus gate
          const _isChat = !!(e.smart && e.smart.kind === 'greeting');
          const _lessonHtml = _inSyl && _isTopicQ && typeof window.buildTwoPartOfflineLesson === 'function'
            ? window.buildTwoPartOfflineLesson(e)
            : null;
          // when the lesson wins, drop the unrelated circulars list
          if (_lessonHtml && e.smart && e.smart.kind === 'circulars') e.smart = null;
          if (_isChat) { /* greeting already rendered above — no lesson, no syllabus panel */ }
          else if (!_inSyl && !e.smart) {
            body += (typeof window.__v14NotInSyllabusHtml === 'function')
              ? window.__v14NotInSyllabusHtml(e)
              : ((typeof window.sbtetRenderOutOfSyllabusHtml === 'function') ? window.sbtetRenderOutOfSyllabusHtml(e.q || '') : '');
          } else if (_lessonHtml) {
            body += _lessonHtml;
          } else if ((!e.smart) && typeof window.sbtetCheckInCurriculum === 'function' && !window.sbtetCheckInCurriculum(e.q || '', e.hits).inSyllabus) {
            body += window.sbtetRenderOutOfSyllabusHtml(e.q || '');
          } else {
            body += e.hits.slice(0,4).map(h => {
              if (h.svObj) return window.renderStepCard(h.svObj);
              return `<div style="padding:8px 10px;border:1px solid var(--border);border-radius:9px;margin:6px 0;background:var(--bg)">
                <div style="display:flex;justify-content:space-between;gap:6px;align-items:center">
                  <span class="t4-pill c24">${t4Esc(h.badge||'NOTE')}</span>
                  ${h.sid && h.sid!=='all' && BOOK_DATA[h.sid] ? `<button class="t4-btn sm" data-on-click="closeAiDrawer();selectBookUnit('${t4Esc(h.sid)}',${h.uIdx||0})">Read Unit →</button>`:''}
                </div>
                <div style="font-weight:700;font-size:.83rem;margin:4px 0 2px">${window.formatMathExpr(h.title||'')}</div>
                <div style="font-size:.78rem;line-height:1.55">${window.formatMathExpr(h.body||h.snippet||'')}</div>
                ${h.formula?`<div class="math-formula-box" style="padding:5px 9px;margin:5px 0;font-size:.82rem"><span class="lbl">Formula</span><span>${window.formatMathExpr(h.formula)}</span></div>`:''}
              </div>`;
            }).join('');
          }
        } else if (e.aiSource !== 'online' && !e.smart) {
          body += (typeof window.sbtetRenderOutOfSyllabusHtml === 'function')
            ? window.sbtetRenderOutOfSyllabusHtml(e.q || '')
            : `<div style="font-size:.8rem;color:var(--muted)">Topic not found in the provided official SBTET curriculum.</div>`;
        }
        body += `<div style="margin-top:6px;display:flex;gap:6px;flex-wrap:wrap">
          <button class="t4-btn sm" data-on-click="saveAiDoubt('${t4Esc(e.q.replace(/'/g,''))}','ec503')">+ Save to Doubts Queue</button>
          <button class="t4-btn sm" data-on-click="closeAiDrawer();t4OpenSolver('att')">∑ Visual Solvers</button>
        </div>`;
      }
      return `<div class="ai-msg-user">${t4Esc(e.q)}</div><div class="ai-msg-bot">${body}</div>`;
    }).join('');

    ['aiDrawerFeed','aiTabFeed'].forEach(id => {
      const el = document.getElementById(id);
      if (el) { el.innerHTML = html; el.scrollTop = el.scrollHeight; }
      if (typeof window.v8HydrateSims === 'function') window.v8HydrateSims();
    });
    const stEl = document.getElementById('aiIndexStats');
    if (stEl) stEl.textContent = `${aiDocs.length} indexed chunks (192 chapters · 151+ lab guides · 144+ worked problems · 34 circulars · 40 branches)`;
    window.t4RenderAiModeBars();
  };

  window.t4AskAiDirect = function(question, scope){
    if (typeof openAiDrawer === 'function') openAiDrawer(question, scope || 'all');
  };

  // Replace any legacy prompt-copy helper with direct in-app AI Tutor call!
  window.copyStudyPrompt = function(sid){
    const s = (state.subjects||[]).find(x=>x.id===sid);
    window.t4AskAiDirect(s ? `Give me key concepts, formulas & 5M questions for ${s.code} ${s.name}` : 'Help me plan my study session');
  };
  window.copyUnitExplainPrompt = function(code, unitLbl, q){
    window.t4AskAiDirect(`${code} ${unitLbl}: ${q}`);
  };
  window.openStudyAiForQuestion = function(q){ window.t4AskAiDirect(q); };

  // ---------- 5. INJECT VISUAL WORKED STEP-BY-STEP CARDS INTO STUDY BOOK ----------
  window.t4InjectBookExtras = function(){
    const pane = document.getElementById('bookReaderPane') || document.querySelector('.book-body-inner');
    if (!pane) return;
    // Detect active subject & unit inside Study Book
    const curSid = (typeof bookSid !== 'undefined') ? bookSid : null;
    const curUidx = (typeof bookUidx !== 'undefined') ? bookUidx : 0;
    if (!curSid || !BOOK_DATA[curSid]) return;
    const ch = BOOK_DATA[curSid]['u' + (curUidx + 1)];
    if (!ch) return;

    // Remove previous injection to avoid dupes
    pane.querySelectorAll('.t4-unit-sv-wrap').forEach(n => n.remove());

    if (ch.solved && ch.solved.length) {
      const wrap = document.createElement('div');
      wrap.className = 't4-unit-sv-wrap';
      wrap.innerHTML = `
        <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:8px;margin-bottom:6px">
          <h3 style="margin:0;font-size:1.02rem;display:flex;align-items:center;gap:6px">∑ Visual Step-by-Step Worked Problems <span class="t4-pill c24">${ch.solved.length}</span></h3>
          <button class="t4-btn sm" data-on-click="t4OpenSolver('att')">Open 22 Interactive Solvers →</button>
        </div>
        ${ch.solved.map((p,i)=>window.renderStepCard(p, i)).join('')}`;
      pane.appendChild(wrap);
    }

    // Format formula cards & inline [[num/den]], ^{exp}, _{sub} inside Study Book visually!
    pane.querySelectorAll('.book-formula').forEach(el => {
      if (el.dataset.t4fmt) return;
      const lbl = el.querySelector('.book-formula-lbl');
      const btn = el.querySelector('.book-copy-btn');
      const lblHtml = lbl ? lbl.outerHTML : '';
      const btnHtml = btn ? btn.outerHTML : '';
      const clone = el.cloneNode(true);
      clone.querySelectorAll('.book-formula-lbl,.book-copy-btn').forEach(n => n.remove());
      el.innerHTML = lblHtml + '<span style="display:inline-block;line-height:1.8">' + window.formatMathExpr(clone.textContent.trim()).replace(/\n/g,'<br>') + '</span>' + btnHtml;
      el.dataset.t4fmt = '1';
    });
    pane.querySelectorAll('.book-prose, .qa-ans, .book-hook').forEach(el => {
      if (el.dataset.t4fmt) return;
      if (/\[\[|\^\{|_\{|√\(/.test(el.innerHTML)) {
        // Apply math transforms carefully only to text tokens (outside HTML tags)
        el.innerHTML = el.innerHTML.replace(/\[\[([^\[\]\/<>]+)\/([^\[\]<>]+)\]\]/g,
          '<span class="math-frac"><span class="num">$1</span><span class="den">$2</span></span>')
          .replace(/√\(([^()<>]+)\)/g, '<span class="math-sqrt"><span class="rad">√</span><span class="bar">$1</span></span>')
          .replace(/\^\{([^{}<>]+)\}/g, '<sup>$1</sup>')
          .replace(/_\{([^{}<>]+)\}/g, '<sub>$1</sub>');
      }
      el.dataset.t4fmt = '1';
    });
    // Append worked problems right inside .book-body-inner if available
    const inner = pane.querySelector('.book-body-inner');
    const svWrap = pane.querySelector('.t4-unit-sv-wrap');
    if (inner && svWrap && svWrap.parentNode === pane) {
      const qaAnchor = inner.querySelector('.book-qa-list, .qa-section');
      if (qaAnchor) inner.insertBefore(svWrap, qaAnchor);
      else inner.appendChild(svWrap);
    }
  };
})();


  // Wrap renderAll so new tabs & context bar update automatically
  const _origRenderAll = renderAll;
  renderAll = function() {
    _origRenderAll();
    if (window.t4RenderCtxBar) window.t4RenderCtxBar();
    if (activeTab === 'circulars' && window.t4RenderCirculars) window.t4RenderCirculars();
    if (activeTab === 'papers' && window.t4RenderPapers) window.t4RenderPapers();
    if (activeTab === 'solvers' && window.t4RenderSolvers) window.t4RenderSolvers();
    if (activeTab === 'ai' && window.t4RenderAiFeedsEnhanced) window.t4RenderAiFeedsEnhanced();
    if (activeTab === 'book' && !isBookLegacyHidden() && window.t4InjectBookExtras) window.t4InjectBookExtras();
    if (activeTab === 'curriculum' && window.v6RenderCurriculum) window.v6RenderCurriculum();
  };

  const _origOpenAiDrawer = window.openAiDrawer;
  window.openAiDrawer = function(prefillQuery, scopeSid) {
    _origOpenAiDrawer(null, scopeSid);
    if (window.t4RenderAiFeedsEnhanced) window.t4RenderAiFeedsEnhanced();
    if (prefillQuery && prefillQuery.trim()) {
      window.submitStudyAi(prefillQuery.trim(), scopeSid || 'all');
    }
  };

  // Add code language labels for C & 8051 ASM & Python Sem II/IV
  const _origCodeLang = typeof codeLangLabel === 'function' ? codeLangLabel : (()=>'Code');
  codeLangLabel = function(sid) {
    if (sid === 'cs205') return 'C (GCC / ANSI C)';
    if (sid === 'ec402') return '8051 Assembly (Keil µVision)';
    if (sid === 'cs403') return 'Python 3';
    return _origCodeLang(sid);
  };


  /* ===== v6 PURE OFFICIAL TG SBTET C-24 ENGINE ===== */
  window.V6_CUR_SEM = 0; // 0 = All, 1..6 = Sem I..VI
  window.V6_CUR_QUERY = '';

  function v6FormatFormulaHtml(raw) {
    if (!raw) return '';
    const esc = (typeof escapeHtml === 'function')
      ? escapeHtml
      : (s => String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;'));
    const safe = esc(String(raw));
    return safe.replace(/\[\[([^\]\/]+?)\s*\/\s*([^\]]+?)\]\]/g,
      '<span class="v6-frac"><span class="v6-num">$1</span><span class="v6-den">$2</span></span>');
  }
  window.v6FormatFormulaHtml = v6FormatFormulaHtml;

  function v6StripQuick(sec) {
    if (sec && sec.quick && String(sec.quick).trim()) return String(sec.quick).trim();
    const raw = String((sec && sec.body) || '').replace(/\*\*/g, '').replace(/`/g, '').replace(/\n+/g, ' ').trim();
    if (!raw) return '';
    const m = raw.match(/^.{25,210}?[.!?](?:\s|$)/);
    return m ? m[0].trim() : raw.slice(0, 195).trim() + (raw.length > 195 ? '…' : '');
  }

  // Hydrate v6 textbook sections (Sem I–IV) + Sem V quick summaries + official Sem I periods
  window.v6HydrateBooks = function() {
    if (!state.bookTopicDone || typeof state.bookTopicDone !== 'object') state.bookTopicDone = {};
    const v6Secs = window.V6_BOOK_SECTIONS || {};
    const curMap = window.V6_CURRICULUM || {};

    // Upgrade Sem I–IV sections in BOOK_DATA while preserving qa, cards, quiz, formulas, solved, hook
    Object.keys(v6Secs).forEach(cid => {
      if (!BOOK_DATA[cid]) BOOK_DATA[cid] = {};
      const uMap = v6Secs[cid];
      Object.keys(uMap).forEach(uk => {
        if (!BOOK_DATA[cid][uk]) BOOK_DATA[cid][uk] = { sections: [], qa: [], cards: [], quiz: [] };
        BOOK_DATA[cid][uk].sections = uMap[uk];
      });
    });

    // Ensure EVERY section across ALL 32 courses (including Sem V!) has a crisp .quick bullet
    Object.keys(BOOK_DATA).forEach(cid => {
      const cb = BOOK_DATA[cid];
      if (!cb || typeof cb !== 'object') return;
      Object.keys(cb).forEach(uk => {
        const ch = cb[uk];
        if (ch && Array.isArray(ch.sections)) {
          ch.sections.forEach(sec => {
            if (sec && !sec.quick) sec.quick = v6StripQuick(sec);
          });
        }
      });
    });

    // Sync exact official Sem I period counts from C24_EC_I SEM.pdf
    if (Array.isArray(state.subjects)) {
      state.subjects.forEach(s => {
        const meta = curMap[s.id];
        if (meta && Array.isArray(meta.unit_periods) && Array.isArray(s.units)) {
          s.units.forEach((u, i) => {
            if (meta.unit_periods[i]) u.periods = meta.unit_periods[i];
          });
        }
      });
    }
  };

  window.v6ToggleTopicRead = function(sid, uKey, si) {
    if (!state.bookTopicDone) state.bookTopicDone = {};
    const key = `${sid}:${uKey}:${si}`;
    state.bookTopicDone[key] = !state.bookTopicDone[key];
    if (typeof safeSet === 'function') safeSet(STORAGE_KEY, JSON.stringify(state));
    if (typeof renderBook === 'function') renderBook();
  };

  window.v6ScrollToTopic = function(elId) {
    const el = document.getElementById(elId);
    if (el && typeof el.scrollIntoView === 'function') {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  window.v6JumpToSyllabus = function(sem, code) {
    window.V6_CUR_SEM = sem || 0;
    window.V6_CUR_QUERY = code || '';
    const btn = document.querySelector('.nav-btn[data-tab="curriculum"]');
    if (btn && typeof btn.click === 'function') btn.click();
    else {
      activeTab = 'curriculum';
      if (typeof renderAll === 'function') renderAll();
    }
    window.v6RenderCurriculum();
  };

  window.v6OpenBookUnit = function(sid, uIdx) {
    try {
      if (window.T4_CTX) window.T4_CTX.sem = 0;
      if (typeof bookShowAllSubjs !== 'undefined') bookShowAllSubjs = true;
      if (typeof selectBookUnit === 'function') {
        selectBookUnit(sid, uIdx);
      } else {
        bookSid = sid;
        bookUidx = uIdx;
      }
      const btn = document.querySelector('.nav-btn[data-tab="book"]');
      if (btn && typeof btn.click === 'function') btn.click();
      else {
        activeTab = 'book';
        if (typeof renderAll === 'function') renderAll();
      }
    } catch (e) {}
  };

  // Build HTML for ⚡ 1-Min Quick Revision mode
  window.v6BuildQuickRevisionHtml = function(subj, unit, uKey, ch) {
    const secs = (ch && Array.isArray(ch.sections)) ? ch.sections : [];
    const deep = (window.V6_DEEP_DATA && window.V6_DEEP_DATA[subj.id] && window.V6_DEEP_DATA[subj.id][uKey]) || null;
    const esc = escapeHtml;
    const fItems = [];
    secs.forEach(s => { if (s.formula) fItems.push({ t: s.title, f: s.formula }); });
    if (ch && Array.isArray(ch.formulas)) {
      ch.formulas.forEach(x => {
        if (typeof x === 'string') fItems.push({ t: 'Formula', f: x });
        else if (x && (x.expr || x.formula || x.eq)) fItems.push({ t: x.name || x.label || 'Formula', f: x.expr || x.formula || x.eq });
      });
    }
    const tips = [];
    secs.forEach(s => { if (s.tip) tips.push(s.tip); });
    if (deep && deep.trap) tips.push(deep.trap);
    const qas = (ch && Array.isArray(ch.qa)) ? ch.qa.slice(0, 6) : [];

    return `<div class="v6-quick-wrap" id="v6QuickPane">
      <div class="v6-quick-hero">
        <div>
          <h3>⚡ 1-Minute Exam Quick Revision · ${esc(subj.code)} — ${esc(unit.title || uKey.toUpperCase())}</h3>
          <p>Crisp revision bullets, gathered formulas, exam traps &amp; rapid-fire Q&amp;As — use <strong>📖 Full Chapter</strong> for complete topic-by-topic explanations.</p>
        </div>
        <div class="v6-quick-cta">
          <button data-on-click="setBookMode('cards')">🃏 Flashcards (${ch && ch.cards ? ch.cards.length : 0})</button>
          <button data-on-click="setBookMode('quiz')">🧪 Quiz (${ch && ch.quiz ? ch.quiz.length : 0})</button>
          <button data-on-click="setBookMode('all')">📖 Full Textbook</button>
        </div>
      </div>

      <div class="v6-qcard">
        <h4>🎯 Topic-by-Topic 1-Line Revision Bullets (${secs.length} Topics)</h4>
        <ul class="v6-qlist">
          ${secs.map((s, i) => `<li><b class="v6-qt">${esc(s.title)}:</b> ${esc(v6StripQuick(s))}</li>`).join('') || '<li>No bullet items yet.</li>'}
        </ul>
      </div>

      ${fItems.length ? `<div class="v6-qcard">
        <h4>∑ Must-Memorize Formulas (${fItems.length})</h4>
        <div class="v6-fchip-grid">
          ${fItems.map(fi => `<div class="v6-fchip"><div style="font-size:0.68rem;opacity:0.75;margin-bottom:3px;font-family:inherit;font-weight:700;">${esc(fi.t)}</div>${v6FormatFormulaHtml(fi.f)}</div>`).join('')}
        </div>
      </div>` : ''}

      ${tips.length ? `<div class="v6-qcard">
        <h4>⚠️ Common Exam Traps &amp; Memory Shortcuts</h4>
        <ul class="v6-qlist">
          ${tips.map(tp => `<li style="border-left-color:#d97706;">${formatRich(tp).replace(/^<p>|<\/p>$/g,'')}</li>`).join('')}
        </ul>
      </div>` : ''}

      ${qas.length ? `<div class="v6-qcard">
        <h4>📝 High-Yield Rapid-Fire Q&amp;A Snapshot (Top ${qas.length})</h4>
        <ul class="v6-qlist">
          ${qas.map((qa, qi) => `<li style="border-left-color:#059669;"><b>Q${qi+1}. ${esc(qa.q || qa.question || '')}</b><br><span style="opacity:0.9;">${esc(String(qa.a || qa.answer || '').slice(0, 260))}${String(qa.a || qa.answer || '').length > 260 ? '…' : ''}</span></li>`).join('')}
        </ul>
      </div>` : ''}
    </div>`;
  };

  // Build Official C-24 Strip + Topic Jump Bar injected into Full Chapter view
  window.v6BuildChapterTopHtml = function(subj, unit, uKey, ch) {
    const meta = (window.V6_CURRICULUM && window.V6_CURRICULUM[subj.id]) || null;
    const secs = (ch && Array.isArray(ch.sections)) ? ch.sections : [];
    const tier = meta ? meta.tier : (subj.sem === 5 ? 'detailed' : 'concept');
    const tierLabel = tier === 'full'
      ? 'Full Separate-Topic Textbook (v6)'
      : tier === 'detailed'
        ? 'Detailed Official Textbook'
        : 'Structured Concept Textbook (v6)';
    const tierCls = tier === 'full' ? 'v6-badge-full' : tier === 'detailed' ? 'v6-badge-detailed' : 'v6-badge-concept';
    const doneMap = state.bookTopicDone || {};
    const doneCount = secs.filter((_, i) => doneMap[`${subj.id}:${uKey}:${i}`]).length;
    const periods = unit.periods || 12;
    const credits = meta ? meta.credits : 2.5;
    const semNum = meta ? meta.sem : (subj.sem || 1);

    const strip = `<div class="v6-unit-strip">
      <div class="v6-strip-left">
        <span class="v6-badge v6-badge-official">🏛️ Official TG SBTET C-24</span>
        <span class="v6-badge ${tierCls}">${tierLabel}</span>
        <span class="v6-badge v6-badge-meta">${periods} Periods · ${credits} Cr · CIE 60 / SEE 40</span>
        ${meta && meta.pdf ? `<span class="v6-badge v6-badge-meta">📄 ${escapeHtml(meta.pdf)}</span>` : ''}
      </div>
      <button class="v6-strip-btn" data-on-click="v6JumpToSyllabus(${semNum}, '${escapeHtml(subj.code)}')">Official Ref Books →</button>
    </div>`;

    if (bookMode !== 'all' || !secs.length) return strip;

    const jumpBar = `<div class="v6-jump-bar" id="v6JumpBar">
      <div class="v6-jump-head">
        <span>📚 Topics in this Unit (${secs.length} separate explanations) — Click to Jump</span>
        <span>${doneCount} / ${secs.length} read</span>
      </div>
      <div class="v6-jump-pills">
        ${secs.map((s, i) => {
          const isDone = !!doneMap[`${subj.id}:${uKey}:${i}`];
          return `<button class="v6-jpill ${isDone ? 'done' : ''}" data-on-click="v6ScrollToTopic('bsec_${escapeHtml(subj.id)}_${uKey}_${i}')">${isDone ? '✓ ' : ''}${escapeHtml(s.title)}</button>`;
        }).join('')}
      </div>
    </div>`;

    return strip + jumpBar;
  };

  // Inject clean Deep Engineering Mechanics + Solved Numerical card after book content
  const _origT4Inject = window.t4InjectBookExtras;
  window.t4InjectBookExtras = function() {
    if (typeof _origT4Inject === 'function') _origT4Inject();
    try {
      const pane = document.getElementById('bookReaderPane');
      if (!pane) return;
      const old = pane.querySelector('.v6-deep-wrap');
      if (old) old.remove();
      if (bookMode !== 'all') return;
      const subj = state.subjects.find(s => s.id === bookSid);
      if (!subj) return;
      const uKey = 'u' + ((bookUidx || 0) + 1);
      const deep = window.V6_DEEP_DATA && window.V6_DEEP_DATA[subj.id] && window.V6_DEEP_DATA[subj.id][uKey];
      if (!deep) return;
      const bodyInner = pane.querySelector('.book-body-inner');
      if (!bodyInner) return;

      const wrap = document.createElement('details');
      wrap.className = 'v6-deep-wrap';
      wrap.open = false;
      let probHtml = '';
      if (deep.prob && typeof window.renderStepCard === 'function') {
        try { probHtml = window.renderStepCard(deep.prob); } catch(e) { probHtml = ''; }
      } else if (deep.prob && deep.prob.q) {
        probHtml = `<div class="v6-example"><span class="v6-example-lbl">✏️ Extra Solved Exam Numerical</span><b>${escapeHtml(deep.prob.q)}</b><br>${(deep.prob.steps||[]).map(st => `• ${escapeHtml(String(st))}`).join('<br>')}${deep.prob.ans ? `<br><strong>Answer: ${escapeHtml(deep.prob.ans)}</strong>` : ''}</div>`;
      }
      wrap.innerHTML = `<summary>
        <span>🔬 Deep Engineering Mechanics, Lab Link &amp; Exam Notes (Official C-24)</span>
        <span style="font-size:0.75rem;opacity:0.7;">Expand ▾</span>
      </summary>
      <div class="v6-deep-body">
        ${deep.mech ? `<div class="v6-deep-box"><strong>Core Physical / Mathematical Mechanism:</strong><br>${formatRich(deep.mech)}</div>` : ''}
        ${deep.deriv ? `<div class="v6-deep-box"><strong>Key Derivation / Proof Outline:</strong><br>${v6FormatFormulaHtml(deep.deriv)}</div>` : ''}
        ${deep.trap ? `<div class="v6-deep-box trap"><strong>⚠️ Common Exam Trap:</strong> ${formatRich(deep.trap).replace(/^<p>|<\/p>$/g,'')}</div>` : ''}
        ${deep.app ? `<div class="v6-deep-box app"><strong>🏭 Real-World &amp; Lab Application:</strong> ${formatRich(deep.app).replace(/^<p>|<\/p>$/g,'')}</div>` : ''}
        ${probHtml}
      </div>`;
      bodyInner.appendChild(wrap);
    } catch (e) {}
  };

  // Render #tab-curriculum (Official TG SBTET C-24 Syllabus Matrix)
  window.v6RenderCurriculum = function() {
    const root = document.getElementById('v6CurriculumRoot');
    if (!root) return;
    const curMap = window.V6_CURRICULUM || {};
    const sem = window.V6_CUR_SEM || 0;
    const q = (window.V6_CUR_QUERY || '').trim().toLowerCase();
    const esc = escapeHtml;

    const allSubjs = (state.subjects || []).filter(s => curMap[s.id]);
    const totalTopics = allSubjs.reduce((acc, s) => {
      const cb = BOOK_DATA[s.id] || {};
      return acc + Object.keys(cb).reduce((a2, uk) => a2 + ((cb[uk] && cb[uk].sections) ? cb[uk].sections.length : 0), 0);
    }, 0);

    const filtered = allSubjs.filter(s => {
      const m = curMap[s.id];
      if (sem >= 1 && sem <= 5 && m.sem !== sem) return false;
      if (sem === 6) return false;
      if (!q) return true;
      const hay = `${s.code} ${s.name} ${(m.refs||[]).join(' ')} ${(m.cos||[]).join(' ')} ${(s.units||[]).map(u=>u.title+' '+(u.topics||'')).join(' ')}`.toLowerCase();
      return hay.includes(q);
    });

    const semBtns = [
      [0, 'All Sems (I–VI)'], [1, 'Sem I (6)'], [2, 'Sem II (6)'],
      [3, 'Sem III (6)'], [4, 'Sem IV (6)'], [5, 'Sem V (8)'], [6, 'Sem VI (Training)']
    ];

    const sem6Card = (sem === 0 || sem === 6) && (!q || 'ec-601 industrial training project seminar 601'.includes(q)) ? `
      <div class="v6-cur-card" style="border-color:#059669;border-width:1.5px;">
        <div class="v6-cur-top">
          <div>
            <div class="v6-cur-code">SEM VI · EC-601 · MANDATORY CAPSTONE</div>
            <h3 class="v6-cur-title">6-Month Industrial Training (24 Weeks)</h3>
          </div>
          <span class="v6-badge v6-badge-full">20 Credits</span>
        </div>
        <div style="font-size:0.83rem;line-height:1.55;">
          Full-semester industry immersion prescribed under <strong>C24_EC_VI SEM.pdf</strong>. Evaluated through <strong>Assessment-I &amp; II</strong> (Industry Mentor + Faculty Guide), final Training Report, Logbook, Seminar &amp; Viva-Voce. Exam Fee: <strong>₹1,250</strong>.
        </div>
        <div class="v6-cur-refs">
          <strong>Official C-24 Rules:</strong>
          <ul>
            <li>Minimum 24 weeks attendance (90% target / 75% eligible with approved leave)</li>
            <li>Core electronics, telecom, VLSI, embedded/IoT, PSU, or approved R&amp;D organisations</li>
            <li>Source: <em>C24_EC_VI SEM.pdf &amp; C-24 Preamble, TG SBTET Hyderabad</em></li>
          </ul>
        </div>
        <div class="v6-cur-foot">
          <span class="v6-badge v6-badge-meta">600 Marks · Logbook + Viva</span>
          <button class="v6-open-btn" data-on-click="switchTab('training')">Open Training Tab →</button>
        </div>
      </div>` : '';

    const cardsHtml = filtered.map(s => {
      const m = curMap[s.id];
      const cb = BOOK_DATA[s.id] || {};
      const tCount = Object.keys(cb).reduce((a, uk) => a + ((cb[uk] && cb[uk].sections) ? cb[uk].sections.length : 0), 0);
      const tLbl = m.tier === 'full' ? 'Full Separate-Topic Textbook' : m.tier === 'detailed' ? 'Detailed Textbook' : 'Concept Textbook (v6)';
      const tCls = m.tier === 'full' ? 'v6-badge-full' : m.tier === 'detailed' ? 'v6-badge-detailed' : 'v6-badge-concept';
      return `<div class="v6-cur-card">
        <div class="v6-cur-top">
          <div>
            <div class="v6-cur-code">SEM ${['','I','II','III','IV','V'][m.sem]} · ${esc(m.code)} · L:T:P ${esc(m.ltp)}</div>
            <h3 class="v6-cur-title">${esc(s.name)}</h3>
          </div>
          <span class="v6-badge ${tCls}">${tLbl}</span>
        </div>
        <div style="display:flex;flex-wrap:wrap;gap:5px;">
          <span class="v6-badge v6-badge-meta">${m.periods} Periods</span>
          <span class="v6-badge v6-badge-meta">${m.credits} Credits</span>
          <span class="v6-badge v6-badge-meta">CIE 60 / SEE 40</span>
          <span class="v6-badge v6-badge-meta">${tCount} Study Topics</span>
        </div>
        <div class="v6-cur-units">
          ${(s.units || []).map((u, ui) => `<button class="v6-cur-uchip" data-on-click="v6OpenBookUnit('${esc(s.id)}', ${ui})" title="Open in Study Book"><strong>U${ui+1}</strong> (${u.periods||12}p): ${esc((u.title||'').replace(/^(?:Unit|Module)\s*\d+\s*:\s*/i,'').slice(0,38))}</button>`).join('')}
        </div>
        <div class="v6-cur-cos">
          <details>
            <summary>Course Outcomes (${(m.cos||[]).length} COs)</summary>
            <ul>${(m.cos||[]).map(c => `<li>${esc(c)}</li>`).join('')}</ul>
          </details>
        </div>
        <div class="v6-cur-refs">
          <strong>📚 Official TG SBTET Reference Books (<em>${esc(m.pdf)}</em>):</strong>
          <ul>${(m.refs||[]).map(r => `<li>${esc(r)}</li>`).join('')}</ul>
        </div>
        <div class="v6-cur-foot">
          <span style="font-size:0.72rem;color:var(--muted,#64748b);">Click any unit above to study</span>
          <button class="v6-open-btn" data-on-click="v6OpenBookUnit('${esc(s.id)}', 0)">Study Book →</button>
        </div>
      </div>`;
    }).join('');

    root.innerHTML = `
      <div class="v6-cur-hero">
        <h1>🏛️ Official TG SBTET C-24 ECE Curriculum &amp; Prescribed Reference Books</h1>
        <p>100% pure official curriculum sourced directly from <strong>State Board of Technical Education &amp; Training, Telangana (Masab Tank, Hyderabad)</strong> C-24 PDFs (<em>C24_EC_I–VI SEM.pdf</em>). Zero third-party guidebooks. Every unit links straight to separate-topic detailed notes and ⚡ 1-Min Quick Revision.</p>
      </div>
      <div class="v6-kpi-row">
        <div class="v6-kpi"><strong>120</strong><span>Total Credits (6 × 20)</span></div>
        <div class="v6-kpi"><strong>32</strong><span>Theory Courses (192 Units)</span></div>
        <div class="v6-kpi"><strong>${totalTopics}</strong><span>Separate Study Topics</span></div>
        <div class="v6-kpi"><strong>19</strong><span>Labs (151 Experiments)</span></div>
        <div class="v6-kpi"><strong>60 / 40</strong><span>CIE / SEE Weightage</span></div>
        <div class="v6-kpi"><strong>75%</strong><span>Min Attendance (65% cond.)</span></div>
      </div>
      <div class="v6-cur-controls">
        ${semBtns.map(([num, lbl]) => `<button class="v6-cur-pill ${sem === num ? 'active' : ''}" data-on-click="v6SetCurSem(${num})">${lbl}</button>`).join('')}
        <input class="v6-cur-search" id="v6CurSearchInput" type="search" placeholder="Filter by code, topic, or official author (e.g. Loney, Theraja, Mano, Mazidi)…" value="${esc(window.V6_CUR_QUERY)}" data-on-input="v6SetCurQuery(this.value)" />
      </div>
      <div class="v6-cur-grid">
        ${cardsHtml}${sem6Card || ''}
        ${(!cardsHtml && !sem6Card) ? '<div class="v6-cur-card"><p style="margin:0;">No official C-24 courses matched your filter. Try clearing the search box.</p></div>' : ''}
      </div>
    `;
  };

  // Fine-grained BM25 Offline AI Indexer (includes ALL v6 separate topics + quick bullets + clean deep mechanics + official ref books!)
  const _origT4ExtendAi = window.t4ExtendAiIndex;
  window.v6ExtendAiIndex = function() {
    if (typeof _origT4ExtendAi === 'function') _origT4ExtendAi();
    if (typeof aiDocs === 'undefined' || !Array.isArray(aiDocs)) return;
    const tok = (typeof tokenize === 'function')
      ? tokenize
      : (str => String(str||'').toLowerCase().split(/[^a-z0-9]+/).filter(w=>w.length>=2));
    const pushDoc = (doc, rawText) => {
      const tokens = tok(rawText || (doc.title + ' ' + doc.body));
      if (!tokens.length) return;
      const tTokens = tok(doc.title || '');
      const tf = {};
      for (const w of tokens) tf[w] = (tf[w] || 0) + 1;
      doc.tokens = tokens;
      doc.tTokens = tTokens;
      doc.tf = tf;
      doc.tSet = new Set(tTokens);
      aiDocs.push(doc);
    };

    const deepAll = window.V6_DEEP_DATA || {};
    const curMap = window.V6_CURRICULUM || {};
    const subjMap = {};
    (state.subjects || []).forEach(s => { subjMap[s.id] = s; });

    // Index every clean Deep Mechanics + Trap + App + Worked Problem chunk
    Object.keys(deepAll).forEach(sid => {
      const s = subjMap[sid];
      const code = s ? s.code : sid.toUpperCase();
      const uObj = deepAll[sid] || {};
      Object.keys(uObj).forEach(uk => {
        const ui = Math.max(0, parseInt(uk.replace('u',''), 10) - 1);
        const d = uObj[uk];
        if (!d) return;
        if (d.mech) pushDoc({
          kind: 'section', sid, uIdx: ui, badge: `${code} · ${uk.toUpperCase()} MECHANICS`,
          title: `${code} ${uk.toUpperCase()} Core Engineering Mechanism`,
          snippet: String(d.mech).slice(0, 180), body: String(d.mech)
        }, `${code} ${uk} ${d.mech}`);
        if (d.deriv) pushDoc({
          kind: 'formula', sid, uIdx: ui, badge: `${code} · DERIVATION`,
          title: `${code} ${uk.toUpperCase()} Key Derivation`,
          snippet: String(d.deriv).slice(0, 180), body: String(d.deriv)
        }, `${code} ${uk} derivation proof ${d.deriv}`);
        if (d.trap) pushDoc({
          kind: 'tip', sid, uIdx: ui, badge: `${code} · EXAM TRAP`,
          title: `${code} ${uk.toUpperCase()} Common Exam Trap`,
          snippet: String(d.trap).slice(0, 180), body: String(d.trap)
        }, `${code} ${uk} exam trap ${d.trap}`);
        if (d.app) pushDoc({
          kind: 'section', sid, uIdx: ui, badge: `${code} · APPLICATION`,
          title: `${code} ${uk.toUpperCase()} Practical Application`,
          snippet: String(d.app).slice(0, 180), body: String(d.app)
        }, `${code} ${uk} application ${d.app}`);
        if (d.prob && d.prob.q) {
          const pbody = `${d.prob.q}\n${(d.prob.steps||[]).join('\n')}\nAns: ${d.prob.ans||''}`;
          pushDoc({
            kind: 'qa', sid, uIdx: ui, badge: `${code} · SOLVED PROBLEM`,
            title: `${code} ${uk.toUpperCase()} Worked Problem: ${String(d.prob.q).slice(0,70)}`,
            snippet: String(d.prob.q).slice(0, 180), body: pbody
          }, `${code} ${uk} solved ${pbody}`);
        }
      });
    });

    // Index v6 quick revision bullets + worked examples inside BOOK_DATA
    Object.keys(BOOK_DATA).forEach(sid => {
      const s = subjMap[sid];
      const code = s ? s.code : sid.toUpperCase();
      const cb = BOOK_DATA[sid] || {};
      Object.keys(cb).forEach(uk => {
        const ui = Math.max(0, parseInt(uk.replace('u',''), 10) - 1);
        const ch = cb[uk];
        if (!ch || !Array.isArray(ch.sections)) return;
        ch.sections.forEach(sec => {
          if (sec.quick) pushDoc({
            kind: 'tip', sid, uIdx: ui, badge: `${code} · 1-MIN REVISION`,
            title: `Quick Revision: ${sec.title}`,
            snippet: sec.quick.slice(0, 180), body: sec.quick
          }, `${code} ${sec.title} quick revision ${sec.quick}`);
          if (sec.formula) pushDoc({
            kind: 'formula', sid, uIdx: ui, badge: `${code} · FORMULA`,
            title: `Formula: ${sec.title}`,
            snippet: String(sec.formula).slice(0, 180), body: `${sec.title}
${sec.formula}`
          }, `${code} ${sec.title} formula equation ${sec.formula}`);
          if (sec.table && Array.isArray(sec.table.rows)) {
            const tbody = (sec.table.headers||[]).join(' | ') + '\n' + sec.table.rows.map(r => r.join(' | ')).join('\n');
            pushDoc({
              kind: 'section', sid, uIdx: ui, badge: `${code} · TABLE`,
              title: `Table: ${sec.title}`,
              snippet: tbody.slice(0, 180), body: tbody
            }, `${code} ${sec.title} comparison table ${tbody}`);
          }
          if (sec.example) pushDoc({
            kind: 'qa', sid, uIdx: ui, badge: `${code} · WORKED EXAMPLE`,
            title: `Example: ${sec.title}`,
            snippet: sec.example.slice(0, 180), body: sec.example
          }, `${code} ${sec.title} worked example ${sec.example}`);
        });
      });
    });

    // Index official TG SBTET C-24 Reference Books & COs
    Object.keys(curMap).forEach(sid => {
      const m = curMap[sid];
      const s = subjMap[sid];
      const name = s ? s.name : m.code;
      const body = `Official PDF: ${m.pdf} | L:T:P ${m.ltp} | ${m.periods} periods | ${m.credits} credits\nReference Books:\n- ${(m.refs||[]).join('\n- ')}\nCOs:\n- ${(m.cos||[]).join('\n- ')}`;
      pushDoc({
        kind: 'rule', sid, uIdx: 0, badge: `OFFICIAL C-24 · ${m.code}`,
        title: `${m.code} ${name} — Official Syllabus & Reference Books`,
        snippet: (m.refs||[]).slice(0,2).join(' · ').slice(0,180), body
      }, `${m.code} ${name} reference books official sbtet c24 ${body}`);
    });

    // Recompute exact BM25 aiAvgLen & aiIdf across entire aiDocs corpus
    const N = aiDocs.length || 1;
    let totalLen = 0;
    const df = {};
    for (const d of aiDocs) {
      totalLen += (d.tokens ? d.tokens.length : 0);
      const seen = new Set(d.tokens || []);
      for (const w of seen) df[w] = (df[w] || 0) + 1;
    }
    aiAvgLen = totalLen / N;
    aiIdf = {};
    for (const w in df) {
      aiIdf[w] = Math.log(1 + (N - df[w] + 0.5) / (df[w] + 0.5));
    }
  };
  window.t4ExtendAiIndex = window.v6ExtendAiIndex;


  /* ===== AI CONTENT FORMATTER: INTUITIVE ANALOGIES, DIAGRAMS & MEMORY HOOKS ===== */
  const AI_PROF_KNOWLEDGE = [
    {
      rx: /\bsi\s*(?:unit|system)|base\s*(?:unit|quantit)|supplementary\s*unit|fundamental\s*unit|physical\s*quantit/i,
      analogy: 'Think of SI units like an international language for numbers. If one carpenter measures a door in "hand-spans" and another in "foot-steps", the door will never fit the frame. The SI system gives every engineer on Earth the exact same ruler (metre), clock (second), and scale (kilogram) so parts built in Hyderabad fit seamlessly into machines built in Tokyo.',
      ascii: '[Physical Quantity]\n   ├── Fundamental (7 Base): m, kg, s, A, K, mol, cd\n   ├── Supplementary (2):    rad (plane ∠), sr (solid ∠)\n   └── Derived (Products):   N = kg·m·s⁻², J = N·m, V = J/C, Ω = V/A',
      parts: ['Fundamental Base Units: 7 independent reference standards that cannot be broken down further.', 'Supplementary Units: Dimensionless geometric angle units (radian and steradian).', 'Derived Units: Algebraic combinations of base units without extra conversion factors (coherence).'],
      trick: 'Remember the 7 SI base quantities with "M-L-T-A-K-M-C": Mass (kg), Length (m), Time (s), Ampere (A), Kelvin (K), Mole (mol), Candela (cd).'
    },
    {
      rx: /\bdimension|homogeneity|dimensional\s*formula/i,
      analogy: 'Dimensional analysis works like a strict bank rule: you cannot directly add 5 rupees and 3 apples unless they represent the same kind of quantity. Every valid physics equation must compare the exact same recipe of Mass [M], Length [L], and Time [T] on both sides of the equals sign.',
      ascii: 'Given Equation:  LHS  =  Term 1  +  Term 2\n                  │         │         │\n  Write powers: [MᵃLᵇTᶜ] [MᵃLᵇTᶜ] [MᵃLᵇTᶜ]  ← ALL must match identically!\n                  └─────────┴─────────┴──► If any differs ⇒ Equation is WRONG!',
      parts: ['[MᵃLᵇTᶜ]: Shows how many powers of Mass, Length, and Time build a derived quantity.', 'Each Additive Term: Every term separated by +, −, or = must carry identical dimensions.', 'Pure Numbers / Trig / Logs: Dimensionless [M⁰L⁰T⁰] constants that dimensional checks cannot reveal.'],
      trick: 'Always check s = ut + ½at²: [L] = [LT⁻¹][T] + [LT⁻²][T²] = [L] + [L]. Remember: dimensionally correct ≠ guaranteed physically exact (constants like ½ are invisible!).'
    },
    {
      rx: /\berror|accuracy|precision|least\s*count/i,
      analogy: 'Picture throwing 5 darts at a target. Accuracy means your darts land close to the bullseye (true value). Precision means all 5 darts cluster tightly together — even if they all hit the far corner because your sight is misaligned (systematic error)!',
      ascii: '  ( ⊕ )  High Accuracy + High Precision  → Tight cluster ON bullseye\n  ( ⊙··) Low Accuracy  + High Precision  → Tight cluster OFF center (zero error)\n  (· ⊕ ·) High Avg Acc + Low Precision   → Wide scatter around center (random)',
      parts: ['True Value (Bullseye): Accepted standard quantity being measured.', 'Systematic Error: Constant bias shifting every reading in one direction (fixable by calibration).', 'Random Error: Unpredictable scatter reduced by averaging repeated measurements.'],
      trick: 'Multiply/Divide rule: Percentage errors ALWAYS ADD (even when dividing!). Powers multiply: for x = a²/b, %err(x) = 2(%a) + (%b).'
    },
    {
      rx: /\bvector|dot\s*product|cross\s*product|scalar/i,
      analogy: 'Telling a delivery driver "travel 5 km" is a scalar — they could end up anywhere on a circle. Telling them "travel 5 km North-East" is a vector — it gives both size (magnitude) AND direction, leading straight to the exact door.',
      ascii: '        B ──►   (Resultant R = A + B)\n       /  θ\n      A ────►   Projection: A·B = AB cos θ  (Scalar, max at 0°)\n                Torque/Area: |A×B| = AB sin θ (Vector ⊥ plane, max at 90°)',
      parts: ['Tail to Tip: Arrow length shows magnitude; arrowhead shows exact spatial direction.', 'Components (Aₓ = A cos θ, Aᵧ = A sin θ): Perpendicular shadows making addition easy.', 'Angle θ: Smallest angle between the two vectors when placed tail-to-tail.'],
      trick: 'Dot = Cosine (Parallel work → A·B = 0 means perpendicular!). Cross = Sine (Spin/torque → A×B = 0 means parallel!).'
    },
    {
      rx: /\blogarithm|natural\s*log|partial\s*fraction/i,
      analogy: 'A logarithm is simply an "exponent finder" — like asking "how many times do I fold a paper in half to make it 32 layers thick?" Answer: log₂(32) = 5 folds! Partial fractions are like splitting a ₹80 restaurant bill split across mixed items back into simple individual receipts so calculus can integrate each piece effortlessly.',
      ascii: 'Exponential:  aˣ = N    ◄════ Inverse ════►    Logarithm:  logₐ(N) = x\n  (Base a raised to power x gives N)             (Power needed on base a to get N)',
      parts: ['Base (a): Must be positive and not equal to 1 (common = 10, natural = e ≈ 2.718).', 'Argument (N): Must be strictly positive (N > 0) for real logarithms.', 'Output (x): The exponent itself — can be positive, zero, or negative.'],
      trick: 'ln(x) = 2.303 log₁₀(x). For partial fractions, ALWAYS check degree(num) < degree(den) FIRST — if not, long-divide first!'
    },
    {
      rx: /\bmatrix|matrices|determinant|cramer|inverse|adjoint/i,
      analogy: 'A matrix is like a neatly structured spreadsheet holding all resistance values or equation coefficients at once, while a determinant compresses a square matrix into one single test number — telling you whether the system has a unique crossing point (|A| ≠ 0) or parallel unsolvable lines (|A| = 0).',
      ascii: '  [A]_(m×p)  ×  [B]_(p×n)  =  [C]_(m×n)\n        ▲         ▲\n        └─ MUST MATCH ─┘      Outer numbers give product size!',
      parts: ['Row i of A × Col j of B: Multiply matching entries and sum to get element cᵢⱼ.', 'Cofactor Matrix [Cᵢⱼ]: Signed minors with alternating + − + checkerboard pattern.', 'Adjoint = Transpose of Cofactor: Swapping rows↔columns before dividing by |A|.'],
      trick: '2×2 Inverse shortcut: SWAP main diagonal (a↔d), NEGATE off-diagonal (−b, −c), divide by (ad−bc). NEVER forget transpose for 3×3 adjoint!'
    },
    {
      rx: /\btrigonometr(?:y|ic)\b|\ballied\s*angle|\bcompound\s*angle|\bmultiple\s*angle|\bsine\s*rule|\bcosine\s*rule/i,
      analogy: 'Think of a Ferris wheel spinning around a circle of radius 1. As your seat rotates through angle θ, your height above the center is sin θ and your horizontal distance from the center is cos θ. Every wave in AC electricity, radio, and sound is literally the shadow of that steady rotation!',
      ascii: '         Q2 (90°–180°)  │  Q1 (0°–90°)\n           S: sin +     │    A: All +\n       ─────────────────┼─────────────────\n           T: tan +     │    C: cos +\n         Q3 (180°–270°) │  Q4 (270°–360°)',
      parts: ['Horizontal axis (180°, 360°): Function name stays unchanged (sin → sin).', 'Vertical axis (90°, 270°): Function flips to its co-function (sin ↔ cos, tan ↔ cot).', 'Quadrant Sign: Always taken from the ORIGINAL trig function before converting.'],
      trick: 'ASTC = "All Silver Tea Cups" (Q1→Q2→Q3→Q4). Triple angles: sin 3A = 34 (3sin−4sin³), cos 3A = 43 (4cos³−3cos)!'
    },
    {
      rx: /\blimit(?:s)?\b|\bderivative(?:s)?\b|\bdifferentiat(?:ion|ing|e)\b|\bmaxima\b|\bminima\b|\btangent\b/i,
      analogy: 'Your bike trip average speed (total km ÷ total hours) is a secant slope. Your speedometer needle at one exact instant is the derivative dy/dx — the limit as the time window shrinks to zero! At the exact crest of a hill (maximum) or bottom of a valley (minimum), the road is momentarily flat (dy/dx = 0).',
      ascii: '  Hilltop (MAX):  f′(c) = 0,  f″(c) < 0  (curve bends DOWN  ∩)\n  Valley  (MIN):  f′(c) = 0,  f″(c) > 0  (curve bends UP    ∪)',
      parts: ['f′(x) = dy/dx: Instantaneous slope of the tangent line at point x.', 'Stationary Point (f′=0): Flat point where slope stops rising or falling.', 'Second Derivative f″(x): Measures curvature (concavity) distinguishing peaks from valleys.'],
      trick: 'Quotient rule song: "Low d-High minus High d-Low, square the bottom and away we go!" Every "co-" derivative (cos, cot, csc) gets a MINUS sign.'
    },
    {
      rx: /\bintegrat(?:ion|ing|e|es)\b|\bsimpson\b|\btrapezoidal\b|\bdefinite\s*integral|\bbernoulli\b|\bwallis\b/i,
      analogy: 'If differentiation zooms in to inspect the slope at a point, integration zooms out to add up millions of paper-thin vertical slices to recover the total accumulated area, distance, charge, or energy under a curve.',
      ascii: '  y│    ╭───╮\n   │   ╱┃┃┃┃┃╲   Sum of thin slices (width dx, height y) = ∫ y dx\n   └──┴─┴─┴─┴─┴──► x   (a = lower limit, b = upper limit)',
      parts: ['Integrand f(x): Height of each thin slice at position x.', 'Differential dx: Infinitesimal horizontal slice width and integration variable.', 'Constant +C (indefinite): Accounts for any vertical shift whose derivative is zero.'],
      trick: 'Pick u in ∫u dv using ILATE (Inverse → Log → Algebraic → Trig → Exponential). Simpson 1/3 weights: 1-4-2-4-…-4-1 (requires EVEN n!).'
    },
    {
      rx: /\blaplace|fourier|differential\s*equation|bernoulli|eigen/i,
      analogy: 'A Fourier series acts like a musical prism — splitting any jagged periodic waveform (square, sawtooth) into pure musical notes (sine/cosine harmonics). A Laplace transform acts like a language translator — turning tricky calculus differential equations into ordinary high-school algebra, solving for Y(s), and translating back!',
      ascii: '  Time Domain ODE (Hard Calculus) ──[ Laplace L{·} ]──► s-Domain Algebra (Easy!)\n                                                                  │ Solve Y(s)\n  Exact Solution y(t)             ◄──[ Inverse L⁻¹ ]──  Partial Fractions',
      parts: ['Forward Transform L{f(t)}: Converts d/dt into multiplication by s minus initial value y(0).', 's-Domain Algebra: Combines resistances, sL, and 1/(sC) using simple fractions.', 'Inverse Transform L⁻¹: Converts simplified partial fractions back into time waveform y(t).'],
      trick: 'On [−π, π]: EVEN function ⇒ pure COSINE (bₙ=0); ODD function ⇒ pure SINE (a₀=aₙ=0). 1st Shifting: multiplying by eᵃᵗ simply replaces s with (s−a)!'
    },
    {
      rx: /\bbohr|quantum\s*number|orbital|aufbau|pauli|hund|isotope|isobar|atomic/i,
      analogy: 'Think of quantum numbers as an electron\'s full hostel address inside an atom: Principal (n) = Floor number (shell energy), Azimuthal (l) = Room shape (s sphere, p dumbbell), Magnetic (m) = Which exact room on that floor, and Spin (s) = Upper bunk (↑) or lower bunk (↓)!',
      ascii: '  Atom ──► Shell n (K=1,L=2,M=3) ──► Subshell l (s,p,d,f) ──► Orbital m ──► Max 2 e⁻ (↑↓)',
      parts: ['Nucleus (Protons Z + Neutrons A−Z): Dense positive core holding 99.9% of atomic mass.', 'Orbital: 3D high-probability region (~95%), NOT a flat circular wire track.', 'Valence Shell: Outermost occupied shell governing all chemical bonds & conductivity.'],
      trick: 'Exceptions to memorize: Cr (Z=24) = [Ar] 3d⁵ 4s¹, Cu (Z=29) = [Ar] 3d¹⁰ 4s¹ (extra stability of half/full d-orbitals!).'
    },
    {
      rx: /\bbond|ionic|covalent|redox|oxidation|reduction/i,
      analogy: 'Ionic bonding is like a friend permanently gifting you their spare pen because you both feel happier afterward (Na gives e⁻ to Cl). Covalent bonding is like two classmates sharing one textbook placed between their desks (H₂, Si crystal!).',
      ascii: '  Ionic:     Na (2,8,1) ──[transfer 1 e⁻]──► Cl (2,8,7)  ⇒  [Na⁺][Cl⁻]\n  Covalent:  H·  +  ·H  ──[share pair]────►  H : H       ⇒  H—H',
      parts: ['Cation (+): Atom that lost electrons (oxidized).', 'Anion (−): Atom that gained electrons (reduced).', 'Shared Pair: Mutual electrostatic grip binding both nuclei in covalent molecules.'],
      trick: 'OIL RIG: Oxidation Is Loss of electrons (ON rises), Reduction Is Gain of electrons (ON falls)!'
    },
    {
      rx: /\bph\b|acid|base|buffer|ostwald|indicator|molarity|normality|colloid|tyndall/i,
      analogy: 'A buffer solution works like a shock absorber on a motorcycle — when a sudden bump of acid (H⁺) or base (OH⁻) hits the road, the buffer soaks it up so your pH stays remarkably smooth (just like human blood staying right at pH 7.4!).',
      ascii: '  0 ────── Acidic (H⁺ high) ────── 7 (Neutral) ────── Basic (OH⁻ high) ────── 14\n  ▲ Strong acid (HCl)              ▲ Pure H₂O         ▲ Strong base (NaOH)',
      parts: ['Logarithmic pH Scale: Every single 1-unit drop means 10× MORE H⁺ concentration!', 'Conjugate Pair: Weak acid & its salt ion neutralizing opposite intruders in a buffer.', 'Indicator (HIn ⇌ H⁺ + In⁻): Weak organic dye showing distinct colors in ionized vs unionized forms.'],
      trick: 'At 25°C: pH + pOH = 14 always! Normality = Molarity × n-factor (H₂SO₄ basicity = 2).'
    },
    {
      rx: /\bhard\s*water|softening|permutit|zeolite|ion.?exchange|reverse\s*osmosis|boiler/i,
      analogy: 'Water softening with Permutit/Ion-Exchange works like a ticket swap counter: hard water brings troublemaker Ca²⁺ and Mg²⁺ ions that ruin soap and boilers, and the resin bed trades them harmlessly for Na⁺ (or H⁺ and OH⁻ making pure water!).',
      ascii: '  Hard Water (Ca²⁺, Mg²⁺, Cl⁻) ──► [Cation Bed RH₂] ──► [Anion Bed R′(OH)₂] ──► Pure DM Water\n                                      (swaps → H⁺)         (swaps → OH⁻)         (H⁺+OH⁻ = H₂O)',
      parts: ['Cation Exchanger: Captures metal cations (Ca²⁺, Mg²⁺, Na⁺), releases H⁺; regenerated by dilute acid.', 'Anion Exchanger: Captures negative ions (Cl⁻, SO₄²⁻), releases OH⁻; regenerated by dilute NaOH.', 'Semi-Permeable Membrane (RO): Blocks dissolved salts when applied pressure exceeds osmotic pressure π.'],
      trick: 'Temporary hardness = Bi-carbonates (Boil it away!). Permanent = Chlorides/Sulphates (Needs Chemical softening!). CaCO₃ MW = 100 makes ppm easy!'
    },
    {
      rx: /\belectrolysis|faraday|corrosion|battery|fuel\s*cell|galvaniz/i,
      analogy: 'Electrolysis is like charging a water tank uphill using a DC electric pump: electrical energy forces ions to move and deposit pure metal atom-by-atom onto the cathode. Double the current or double the time, and you deposit double the atoms (Faraday\'s 1st Law!).',
      ascii: '        (+) DC Supply (−)\n         │             │\n    ┌────▼────┐   ┌────▼────┐\n    │  ANODE  │   │ CATHODE │  ← Submerged in Electrolyte\n    │Oxidation│   │Reduction│    (Metal deposits on Cathode!)\n    └─────────┘   └─────────┘',
      parts: ['Anode (+ in electrolysis): Attracts anions; electrons leave here (oxidation).', 'Cathode (− in electrolysis): Attracts positive metal ions; they gain e⁻ and deposit (reduction).', 'Electrolyte: Ion-conducting liquid completing the internal electrical circuit.'],
      trick: 'AN OX / RED CAT (Anode = Oxidation, Cathode = Reduction). Faraday constant F = 96,500 C/mol → W = E·I·t / 96500!'
    },
    {
      rx: /\bresistor|colour\s*cod|color\s*cod|specific\s*resistance|potentiometer|ohm/i,
      analogy: 'Picture water flowing through a pipe. Voltage is the pump pressure, current is the litres per second flowing, and a resistor is a deliberately narrow section of pipe that restricts flow so fragile components downstream (like an LED) never burst!',
      ascii: '  ────[  |B1| |B2| |B3|   |B4|  ]────   (Hold Gold/Silver tolerance band on RIGHT!)\n          D1   D2  ×10^M   ±Tol%',
      parts: ['Bands 1 & 2 (Significant Digits): First two digits of resistance (3 digits in 5-band 1% resistors).', 'Multiplier Band: Power of 10 multiplying the digits (Gold = ×0.1, Silver = ×0.01).', 'Tolerance Band: Guaranteed accuracy window (±5% Gold, ±10% Silver, ±1% Brown).'],
      trick: 'BB ROY of Great Britain had a Very Good Wife → Black(0) Brown(1) Red(2) Orange(3) Yellow(4) Green(5) Blue(6) Violet(7) Grey(8) White(9)!'
    },
    {
      rx: /\bcapacitor|capacitance|dielectric|electrolytic/i,
      analogy: 'A capacitor works like a small flexible rubber-membrane tank inside a water pipe. Steady DC pushes the membrane once until full and then STOPS (blocks DC!), whereas back-and-forth AC pushes and pulls the membrane continuously so energy passes right through (passes AC!).',
      ascii: '       Plate (+Q)   Dielectric (ε_r)   Plate (−Q)\n  ─────────│             ░░░░             │─────────\n           │◄────────── d ─────────────►│   C = ε₀ ε_r A / d',
      parts: ['Conductive Plates (Area A): Store equal and opposite charges (+Q and −Q).', 'Dielectric Insulator (ε_r, thickness d): Prevents DC conduction while polarizing to store electric field energy.', 'Polarity Stripe (Electrolytic): Marks negative lead — reversing voltage damages oxide and can vent/rupture!'],
      trick: 'Capacitors follow OPPOSITE math to resistors: Parallel ADD (C₁+C₂); Series shrink (C₁C₂/(C₁+C₂)). Code 104 = 10 × 10⁴ pF = 0.1 μF!'
    },
    {
      rx: /\binductor|transformer|mutual\s*inductance|coupling/i,
      analogy: 'An inductor acts like a heavy spinning flywheel in a water circuit — hard to start spinning suddenly, and once spinning it refuses to stop instantly (generating a voltage kick −L dI/dt!). A transformer places two flywheels coupled magnetically so power steps voltage up or down without touching electrically.',
      ascii: '  AC In V₁ ──┐   ║║   ┌── AC Out V₂\n        I₁ → )  ║║   ( → I₂         V₂/V₁ = N₂/N₁ = I₁/I₂ = K\n      (N₁)   )  ║║   (   (N₂)       (Laminated silicon-steel core!)\n           ──┘   ║║   └──',
      parts: ['Primary Winding (N₁): Receives AC source energy and creates alternating magnetic flux Φ.', 'Laminated Silicon-Steel Core: Guides flux with low hysteresis and cuts eddy-current heat loss.', 'Secondary Winding (N₂): Intercepts changing flux and outputs transformed voltage at the EXACT SAME frequency.'],
      trick: 'Transformers NEVER work on steady DC (dΦ/dt = 0 → burns primary!). Series coupled coils: L_eq = L₁ + L₂ ± 2M.'
    },
    {
      rx: /\bfuse|mcb|relay|switch|spdt|dpdt/i,
      analogy: 'A fuse is a brave bodyguard wired in series — if dangerous overcurrent charges in, it melts itself immediately to save your expensive circuit. An electromagnetic relay lets a tiny 5 V microcontroller "whisper" to a coil and safely snap a heavy 230 V AC light switch without ever touching mains voltage!',
      ascii: '  [Low-V Coil 5V] ~~(Magnetic Pull)~~► [Pivot Armature]\n                                          ├── COM ── NC (Normally Closed)\n                                          └── COM ── NO (Closes when coil ON!)',
      parts: ['Electromagnet Coil: Tiny DC control current energizes soft-iron core (always fit a reverse 1N4007 flyback diode!).', 'Armature & Spring: Pivoted iron lever pulled down electrically, pulled back by spring on release.', 'COM / NO / NC Contacts: Heavy electrically isolated metal switches carrying the high-power load.'],
      trick: 'Pole = independent circuits switched; Throw = output positions per pole. DPDT reverses any DC motor!'
    },
    {
      rx: /\bkirchhoff|kcl|kvl|star.?delta|source\s*transform|mesh|nodal|thevenin|norton|superposition/i,
      analogy: 'KCL is like traffic at a roundabout: cars cannot magically vanish or spawn inside the junction, so Cars Entering ALWAYS equals Cars Leaving (conservation of charge!). KVL is like hiking a closed mountain loop: every metre you climb UP (+EMF) must equal every metre you hike DOWN (−IR drops) by the time you return to camp!',
      ascii: '  Thevenin Equivalent (Any Linear 2-Terminal Network):\n       ┌───────────┐\n   o───│   R_th    ├───(+ V_th −)───o  ──► Connect any R_L:\n       └───────────┘                       I_L = V_th / (R_th + R_L)',
      parts: ['V_th (Open-Circuit Voltage): Voltage measured across load terminals with R_L removed.', 'R_th (Equivalent Resistance): Resistance looking into A–B with independent sources deactivated (V→short, I→open).', 'Load R_L: Receives maximum power precisely when R_L = R_th (at 50% efficiency).'],
      trick: 'Deactivate independent sources: SHORT Voltage sources (V=0), OPEN Current sources (I=0). Equal Star–Delta: R_Δ = 3 R_Y!'
    },
    {
      rx: /\brms|form\s*factor|peak\s*factor|phasor|resonance|q.?factor|power\s*factor|rlc/i,
      analogy: 'RMS voltage asks: "What steady DC battery would toast a slice of bread at the exact same speed as this oscillating AC wave?" For a sine wave, 325 V peak AC gives the same heat as 230 V steady DC! Resonance is like pushing a child on a swing at their natural rhythm — tiny pushes produce huge motion!',
      ascii: '  Power Triangle:          /│  Q = VI sin φ (Reactive, VAR)\n              S = VI (VA) / │\n                         /φ │\n                        ────┘  P = VI cos φ (Real, Watts)',
      parts: ['Real Power P (W): Energy genuinely consumed as heat, light, or mechanical work.', 'Reactive Power Q (VAR): Energy sloshing back and forth between source and L/C fields.', 'Apparent Power S (VA): Total rating power equipment (transformers/alternators) must carry.'],
      trick: 'CIVIL for pure AC phase: In C, I leads V; in L, V leads I! Sine wave: V_rms = 0.707 V_m, V_avg = 0.637 V_m, FF = 1.11, PF = 1.414.'
    },
    {
      rx: /\bsemiconductor|energy\s*band|intrinsic|extrinsic|doping|fermi/i,
      analogy: 'Picture an apartment building with two floors: the crowded Valence Floor (bound electrons) and the wide-open Conduction Highway above (free electrons). Metals have an escalator joining both floors (overlap); insulators have a 10-story locked gap (>5 eV); semiconductors have a short 1-step jump (~1 eV) that warmth or doping helps electrons hop across!',
      ascii: '  Conduction Band (E_c)  ═══════════  (Free electrons carry current)\n                         ↕  E_g (Si = 1.1 eV, Ge = 0.7 eV)  ── E_F (mid-gap)\n  Valence Band    (E_v)  ███████████  (Bonded valence electrons)',
      parts: ['Valence Band (VB): Lower energy band holding covalent-bond electrons.', 'Forbidden Gap (E_g): Energy range with zero allowed quantum states.', 'Fermi Level (E_F): Shifts UP near E_c in N-type (donors), DOWN near E_v in P-type (acceptors).'],
      trick: 'N-type = Pentavalent (5 e⁻: P, As, Sb — Donors). P-type = Trivalent (3 e⁻: B, Al, Ga — Acceptors). BOTH crystals stay electrically NEUTRAL!'
    },
    {
      rx: /\bpn\s*junction|diode|zener|avalanche|rectifier|smps|ups|clipper|clamper/i,
      analogy: 'A PN junction diode acts like a one-way swing valve in a water pipe — push forward past the small spring tension (0.7 V for Silicon), and water rushes smoothly through; push backward, and the valve slams shut blocking flow! A Zener diode adds a precision pressure-relief valve that opens backward at an exact voltage V_Z to protect voltage levels.',
      ascii: '  P-Region (Holes +) │ − + │ N-Region (e⁻ −)\n     ○ ○ ○ ○ ○       │ − + │    • • • • •\n                     ◄─ W ─► Depletion Layer (Barrier V_B = 0.7 V Si)',
      parts: ['P-side & N-side: Majority carrier reservoirs (holes in P, free electrons in N).', 'Depletion Region (W): Carrier-free insulating zone of fixed ions; narrows in forward bias, widens in reverse.', 'Barrier Potential (V_B): Built-in voltage (~0.7 V Si, ~0.3 V Ge) forward bias must overcome before conduction surges.'],
      trick: 'HWR = 1 diode (40.6%), Center-Tap = 2 diodes (81.2%, PIV=2V_m), Bridge = 4 diodes (81.2%, PIV=V_m!). Zener breakdown <6V (NTC), Avalanche >6V (PTC).'
    },
    {
      rx: /\b(mosfet|cmos|nmos|pmos|vlsi|ic evolution|moore|wafer|photolithography|p-?well|n-?well|twin-?tub|finfet|gaa|mos\s+transistor|mos[\s-]+ic|field[\s-]+effect|jfet)\b/i,
      analogy: 'A MOSFET is a voltage-controlled electronic faucet with a glass insulator (SiO₂) under the handle: raising Gate voltage attracts electrons to open a conducting channel underneath — without steady-state current entering the Gate! CMOS pairs one nMOS + one pMOS so only one is ever ON at rest, slashing standby power nearly to zero.',
      ascii: '           Gate (G)  ← Insulated by thin SiO₂ oxide (I_G ≈ 0)\n         ════════════\n  Source [n+] ░░░░ [n+] Drain     (Channel forms when V_GS > V_th)\n  ┌─────────────────────────┐\n  │       p-Substrate (B)   │',
      parts: ['Gate (G) & SiO₂ Oxide: Electrostatic control electrode; ~infinite DC input impedance.', 'Source (S) & Drain (D): Heavily doped n⁺/p⁺ regions supplying and collecting channel carriers.', 'Substrate/Body (B): Semiconductor bulk; holds the well/tub in CMOS ICs (n-well, p-well, or Twin-Tub).'],
      trick: 'Enhancement MOSFET = broken channel line (normally OFF); Depletion = solid channel line (normally ON). nMOS arrow points IN to body; pMOS arrow points OUT.'
    },
    {
      rx: /\bbjt\b|bias(?:ing)?|q.?point|load\s*line|voltage.?divider|thermal\s*runaway|common\s*emitter|(?<!mos\s)(?<!nmos\s)(?<!pmos\s)(?<!cmos\s)(?<!jfet\s)(?<!fet\s)(?<!mos)(?<!nmos)(?<!pmos)(?<!cmos)(?<!jfet)\btransistor\b/i,
      analogy: 'A BJT works like a power-steering water valve: a tiny trickle of finger pressure at the Base (I_B in microamps) smoothly controls a massive waterfall flowing from Collector to Emitter (I_C = β · I_B in milliamps!). Biasing parks that valve halfway open (Q-point) so sound waves can swing up and down freely without crashing into fully shut or fully open stops!',
      ascii: '             +V_CC\n          ┌────┴────┐\n         [R₁]      [R_C] ──► V_out (Collector)\n          ├── Base──┤◄ NPN BJT (I_E = I_B + I_C)\n         [R₂]      [R_E] || [C_E]\n          └────┬────┘\n              GND',
      parts: ['R₁ & R₂ Voltage Divider: Sets rock-steady base voltage V_B independent of transistor β.', 'R_C (Collector Resistor): Converts amplified collector current changes into output voltage swings.', 'R_E & Bypass C_E: R_E stops thermal runaway via DC negative feedback; C_E shorts AC to GND preserving high AC gain!'],
      trick: 'NPN arrow = "Not Pointing iN". Remember: β = α/(1−α), α = β/(1+β). Active = EB fwd + CB rev (Amp!); Both rev = Cutoff (OFF); Both fwd = Sat (ON).'
    },
    {
      rx: /\b(?:feedback|oscillator|barkhausen|hartley|colpitts|power\s*amp|class\s*[ab])\b|\bwien\s*bridge\s*osc/i,
      analogy: 'Negative feedback is like cruise control in a car — if going uphill slows you down, it adds gas automatically to hold speed rock-steady (stabilizing gain & slashing distortion!). Positive feedback is like holding a microphone right up to its own speaker — a tiny whisper loops around, grows louder, and turns into a continuous ringing tone (an oscillator!).',
      ascii: '  In (+) ──►(Σ)──► [ Amp A ] ──┬──► Out      Negative: A_f = A / (1 + Aβ)\n             ▲                 │             Oscillator (Barkhausen):\n             └───[ Beta β ]◄───┘             |A·β| = 1  AND  Phase = 0°/360°',
      parts: ['Forward Amplifier (A): Provides open-loop signal gain.', 'Feedback Network (β): Samples output voltage or current and returns fraction β to input.', 'Summing Node (Σ): Subtracts in negative feedback (stable amp) or adds in positive feedback (oscillator).'],
      trick: 'Hart-L-ey uses split Inductors (L₁, L₂); C-olpitts uses split Capacitors (C₁, C₂)! Class A=50%, Class B=78.5% (crossover fixed by Class AB!).'
    },
    {
      rx: /\bjfet|mosfet|fet\b|cmos|inverter|stick\s*diagram|vlsi|fabrication/i,
      analogy: 'While a BJT is controlled by injecting current, a FET is like pinching a soft garden hose with your thumb: applying voltage on the Gate squeezes the semiconductor channel shut using ONLY an electric field — consuming virtually zero gate current!',
      ascii: '            Gate (G)  ← Insulated by thin SiO₂ glass in MOSFET!\n          ════════════\n  Source [n+] ░░░░ [n+] Drain     (V_GS > V_th creates inversion channel\n  ┌─────────────────────────┐      in Enhancement MOSFET!)\n  │       p-Substrate       │',
      parts: ['Source (S) & Drain (D): Majority carriers enter via Source and exit via Drain.', 'Gate & SiO₂ Insulator: Forms a tiny capacitor creating massive input impedance (10¹²–10¹⁵ Ω).', 'Channel: Induced conductive path modulated cleanly by V_GS voltage.'],
      trick: 'MOSFET symbols: SOLID line = Depletion (normally ON); 3 DASHES = Enhancement (normally OFF!). CMOS: NMOS (AND=series, OR=parallel), PMOS is exact dual!'
    },
    {
      rx: /\bop.?amp|741|virtual\s*ground|schmitt|555|timer|pll|dac|adc/i,
      analogy: 'Think of an ideal Op-Amp with negative feedback as an ultra-fast obedient assistant with one golden obsession: it pushes its output voltage to whatever level makes its two input terminals match identically (V_− = V_+ — "virtual ground"), without ever sipping any input current!',
      ascii: '              R_f\n         ┌───[▓▓▓]───┐\n  V_in─[R₁]─┴─(−)    │\n              │ ▷────┴──► V_out = −(R_f / R₁) · V_in\n  GND ────────(+)          (Virtual Ground: V_− ≈ 0 V, I_in ≈ 0!)',
      parts: ['Input Resistor R₁: Sets input current I = V_in / R₁ (since V_− is virtually 0 V).', 'Feedback Resistor R_f: Carries the exact same current I because zero current enters pin 2.', 'IC 741 Output (Pin 6): Swings to −I·R_f, producing exact gain controlled only by two stable resistors!'],
      trick: 'IC 555 has 3 × 5 kΩ resistors giving ⅓ & ⅔ V_CC. Mono: T = 1.1 RC. Astable: f = 1.44 / [(R_A + 2R_B)C]. R–2R DAC needs ONLY two resistor values!'
    },
    {
      rx: /\bnumber\s*system|2'?s\s*comp|gray\s*code|k.?map|karnaugh|boolean|de\s*morgan|adder|mux|flip.?flop|counter|register|verilog/i,
      analogy: 'Digital logic strips messy analog voltages down to simple light switches: ON (1) or OFF (0). A K-Map rearranges a truth table like a clever puzzle grid so neighboring 1s automatically spot redundant switches you can delete — saving silicon, cost, and power!',
      ascii: '  Inputs (A,B,C) ──► [Combinational Logic] ──► Output (depends ONLY on NOW)\n  Inputs + CLK   ──► [Logic + Flip-Flops ] ──► Output (REMEMBERS past state!)',
      parts: ['Combinational Block (Gates/MUX/Adder): No memory; output changes immediately with inputs.', 'Flip-Flop (Memory Element): Edge-triggered 1-bit storage updated strictly on clock ticks.', 'Clock (CLK): Heartbeat synchronizing every register & counter across the digital chip.'],
      trick: 'De Morgan: "Break the bar, change the sign!" K-Map order uses Gray code (00, 01, 11, 10) so only 1 bit changes per step! Master–Slave fixes JK race-around.'
    },
    {
      rx: /\bam\b|fm\b|modulation|superhet|nyquist|sampling|pcm|bpsk|qpsk|hamming|crc|tdm|fdm|cdma/i,
      analogy: 'Trying to throw a bare sheet of paper (low-frequency voice) across a stadium fails after 2 metres. Wrap that paper around a smooth cricket ball (high-frequency carrier wave) and you can launch it clear across the city — that is modulation! The receiver simply unwraps the paper (demodulation).',
      ascii: '  RF Antenna ─► [RF Amp] ─► (Mixer) ─► [IF Amp] ─► [Detector] ─► [AF Amp] ─► Speaker\n                               ▲       (AM: 455 kHz\n                           [Local Osc]  FM: 10.7 MHz)   f_LO = f_s + f_IF',
      parts: ['RF Amplifier: Selects desired station and rejects unwanted Image Frequency (f_s + 2 f_IF).', 'Mixer + Local Oscillator: Translates every tuned station to ONE fixed Intermediate Frequency (IF).', 'IF Amplifier & Detector: Delivers razor-sharp fixed selectivity & recovers original audio cleanly.'],
      trick: 'Nyquist: f_s ≥ 2 f_m (or aliasing happens!). Carson FM BW = 2(Δf + f_m). Standard IF: AM = 455 kHz, FM = 10.7 MHz!'
    },
    {
      rx: /\b(?:dc\s*motor|induction\s*motor|ac\s*motor|h.?bridge|l293d|servo(?:\s*motor)?|stepper(?:\s*motor)?|bldc|squirrel\s*cage|shunt\s*motor|commutator)\b/i,
      analogy: 'A DC motor works like a revolving door driven by magnets: electric current flowing through copper coils feels a sideways Lorentz push (F = B·I·L) that spins the shaft. An H-bridge (like L293D) acts like four flip-switches reversing battery polarity on command — spinning the motor forward, backward, or braking instantly!',
      ascii: '  +V ──┬──[S1]──┐     ┌──[S3]──┬── +V\n       │        ├──(M)──┤        │    S1+S4 ON ⇒ Forward ↻\n  GND ─┴──[S2]──┘     └──[S4]──┴── GND  S3+S2 ON ⇒ Reverse ↺',
      parts: ['Stator / Field Magnet: Supplies steady (or rotating 3-Φ) magnetic flux crossing the air gap.', 'Rotor / Armature Coils: Carry torque current producing continuous mechanical rotation (τ ∝ Φ·I_a).', 'H-Bridge / Driver (L293D / ULN2003): Isolates delicate MCU pins from high inductive motor currents.'],
      trick: 'Back EMF: E_b = V − I_a·R_a. 3-Φ sync speed: N_s = 120f/P, slip s = (N_s − N_r)/N_s. Servo PWM: 1 ms = 0°, 1.5 ms = 90°, 2 ms = 180°!'
    },
    {
      rx: /\b(?:8085|8051|microprocessor|microcontroller|arduino|embedded|uart|lcd)\b/i,
      analogy: 'A microprocessor (like 8085) is like a brilliant chef sitting in an empty kitchen who must bring in external fridge (RAM), recipe book (ROM), and stove (I/O ports). A microcontroller (like 8051) is a complete all-in-one smart food truck — CPU, memory, timers, serial radio, and I/O ports built inside one single chip!',
      ascii: '  ┌────────────── 8051 Single-Chip MCU ──────────────┐\n  │  8-bit CPU ◄──► 4 KB ROM (Code) + 128 B RAM      │\n  │  Timer 0/1 · Full-Duplex UART · 5 Interrupts     │\n  └──────┬──────────┬──────────┬──────────┬──────────┘\n        P0*        P1         P2         P3   (*P0 needs 10kΩ pull-ups!)',
      parts: ['4 KB On-Chip ROM & 128 B RAM: Harvard architecture separates program code from working data.', 'Timers T0/T1 & UART: Hardware counters for exact delays & 9600-baud serial communication.', '4 I/O Ports (P0–P3): 32 programmable digital pins connecting LEDs, LCDs, keypads & motor drivers.'],
      trick: 'Why 11.0592 MHz crystal? ÷12 ÷32 = 28,800 Hz → divides into EXACT 9600 baud (TH1 = 0FDH, 0% error!). Interrupt vectors step by +8H from 0003H!'
    },
    {
      rx: /\bpointer|struct|union|array|recursion|python|oop|class|exception|thread|sqlite|regex|c program|loop|switch/i,
      analogy: 'Think of RAM like a street of numbered lockers. A normal variable holds the book stored *inside* locker #104. A pointer holds a sticky note with the *number 104* written on it — letting functions go straight to the real locker instead of photocopying the whole book!',
      ascii: '  struct (Separate Boxes):  [ int (4B) ][ float (4B) ][ char (1B) ]  → Total ≥ 9 B\n  union  (One Shared Box):  [ int / float / char share SAME 4B!  ]   → Total = 4 B',
      parts: ['Variable / Identifier: Friendly name bound to a typed memory address.', 'Control Flow (if/loops/functions): Guides execution order and avoids repetitive code.', 'Data Structures (Arrays/Lists/Dicts/Structs): Organize collections for fast lookup and clarity.'],
      trick: 'In C: & = "address of", * = "value at". Strings end in "\\0". In Python: list [] mutable, tuple () immutable, set {} unique, dict {k:v} mapped!'
    },
    {
      rx: /\bosi|tcp|udp|ipv4|ipv6|subnet|ethernet|wi.?fi|bluetooth|zigbee|firewall|rsa|aes|http|dns|dhcp/i,
      analogy: 'The OSI 7-layer model works just like mailing an international letter: you write the message (Application), translate/seal it (Presentation), address the envelope with street & postal code (IP / Network), hand it to the local courier van (MAC / Data Link), and it travels down physical asphalt roads (Physical cables/fiber)!',
      ascii: '  L7 Application  (HTTP/DNS/SMTP) ──► Data\n  L4 Transport    (TCP / UDP)     ──► Segment (Ports)\n  L3 Network      (IP · Router)   ──► Packet  (IP Addr)\n  L2 Data Link    (MAC · Switch)  ──► Frame   (48-bit MAC)\n  L1 Physical     (Fiber / UTP)   ──► Bits    (0/1 signals)',
      parts: ['Encapsulation (Down L7→L1): Each layer wraps data with its own routing/error header.', 'Switch (L2) vs Router (L3): Switches deliver inside a LAN via MAC; routers jump between networks via IP.', 'TCP vs UDP (L4): TCP guarantees reliable ordered arrival (3-way handshake); UDP prioritizes real-time speed.'],
      trick: 'OSI 1→7: "Please Do Not Throw Sausage Pizza Away". DHCP = DORA (Discover–Offer–Request–Ack). Digital signature = signed with PRIVATE key!'
    },
    {
      rx: /\boptical\s*fiber|laser|photoelectric|hall\s*effect|superconduct|sabine|shm|pendulum|doppler|ultrasonic/i,
      analogy: 'An optical fiber traps laser light like a hallway lined entirely with perfect mirrors: as long as light enters inside the acceptance cone (angle > critical angle θ_c), it bounces effortlessly down the hair-thin glass core for dozens of kilometres without leaking out!',
      ascii: '  Cladding (n₂ < n₁) ══════════════════════════════\n  Core (n₁)  ──θ_a──► ╲  ╱╲  ╱╲  ╱  ──► Light Out!  (TIR: i > θ_c)\n  Cladding (n₂ < n₁) ══════════════════════════════  NA = √(n₁² − n₂²)',
      parts: ['High-Index Core (n₁): Ultra-pure silica glass highway guiding light pulses.', 'Low-Index Cladding (n₂ < n₁): Creates the refractive-index drop required for Total Internal Reflection.', 'Acceptance Cone (θ_a = sin⁻¹ NA): Maximum entry angle that achieves trapped propagation.'],
      trick: 'NA = √(n₁² − n₂²) = sin θ_a. Sabine reverberation: T = 0.165 V / Σ(aS). Seconds pendulum: T = 2 s, L ≈ 0.993 m (~1 m)!'
    },
    {
      rx: /\btransmission\s*line|vswr|antenna|dipole|waveguide|klystron|magnetron|gunn|pal\b|oled/i,
      analogy: 'VSWR on an RF cable is like shouting down a pipe: if the pipe ends openly matched to the room (Z_L = Z₀), 100% of your voice escapes forward (VSWR = 1). If it hits a brick wall (short/open mismatch), your voice echoes straight back, colliding with outgoing waves to create standing peaks and dead spots!',
      ascii: '  RF Source ══[ Coax Line Z₀ ]══► Load Z_L\n               Forward Wave ───►   If Z_L = Z₀ ⇒ Γ = 0, VSWR = 1 (Perfect!)\n               ◄── Reflected Γ     If Z_L ≠ Z₀ ⇒ Standing waves waste power!',
      parts: ['Characteristic Impedance (Z₀ = √(L/C)): Natural voltage-to-current ratio of an infinite uniform line.', 'Reflection Coefficient (Γ): Fraction of wave amplitude bouncing back from load mismatch.', 'Quarter-Wave Matcher (Z_q = √(Z₀R_L)): λ/4 cable section cancelling reflection seamlessly.'],
      trick: 'Waveguide dominant mode = TE₁₀ (λ_c = 2a, NO TEM mode!). λ/2 dipole = 73 Ω; folded dipole = 300 Ω. LOS horizon = 4.12(√h_t + √h_r) km!'
    },
    {
      rx: /\bpmmc|shunt|multiplier|bridge|wheatstone|kelvin|maxwell|schering|cro\b|oscilloscope|lissajous|dso|spectrum\s*analyzer/i,
      analogy: 'A Wheatstone bridge works like an old-fashioned pan balance scale: you don\'t need to guess how hard gravity pulls — you simply adjust the known weight until the pointer hits dead-center ZERO (null balance), giving extraordinary accuracy!',
      ascii: '  CRO CRT: [e⁻ Gun] ──► [Vert Y Plates (Signal)] ──► [Horiz X Plates (Sweep)] ──► [Phosphor Screen]',
      parts: ['Electron Gun: Heats cathode, focuses and accelerates a razor-thin beam of electrons.', 'Y & X Deflection Plates: Signal moves beam up/down while sawtooth time-base sweeps left→right.', 'Trigger & Phosphor: Locks sweep start to identical waveform phase so the glowing trace stands still.'],
      trick: 'Bridges: Wheatstone=Med R, Kelvin=Low R, Maxwell=Med-Q L, Hay=High-Q L, Schering=C & loss, Wien=Freq! Ammeter = parallel shunt; Voltmeter = series multiplier.'
    },
    {
      rx: /\bscr\b|thyristor|triac|igbt|chopper|inverter|plc\b|ladder/i,
      analogy: 'An SCR acts like a mousetrap or a spring-loaded door latch: a tiny nudge on the Gate pin snaps it fully OPEN letting huge power flow — and even after you take your finger off the Gate, it stays latched ON until the main current itself dies below the holding level!',
      ascii: '  Anode (+) ──► [ P | N | P | N ] ──► Cathode (−)   (4 layers, 3 PN junctions!)\n                          ▲\n                       Gate (G)  ← Pulse turns ON; only I_A < I_H turns OFF!',
      parts: ['Anode (A) & Cathode (K): Main high-voltage/high-current power path.', 'Gate (G): Low-power trigger terminal starting regenerative internal feedback.', 'Holding Current (I_H): Minimum anode current required to keep the SCR latched ON.'],
      trick: 'Latching current I_L (turning ON) is ALWAYS slightly larger than Holding current I_H (staying ON): I_L > I_H!'
    },
    {
      rx: /\benglish|grammar|tense|voice|passive|direct.*speech|conditional|paragraph|letter|email|resume|precis|reading|skim|scan|jam\b|collocation|adjective|preposition/i,
      analogy: 'Think of grammar and structure as the PCB layout of language: even great engineering ideas fail if your words are wired loosely. Active voice spotlights *who* did the work; passive voice spotlights *the experiment itself* — which is why lab reports prefer passive voice!',
      ascii: '  Clear Technical Message:\n  [1. Topic / Purpose Line] ──► [2. Supporting Facts + Linkers] ──► [3. Crisp Action / Summary]',
      parts: ['Topic / Subject Line: Tells a busy reader immediately what the paragraph, email, or letter is about.', 'Supporting Evidence & Linkers: Logical flow joined by words like however, therefore, moreover.', 'Tone & Audience: Formal objective language for officials/reports; warm polite tone for informal messages.'],
      trick: 'Time prepositions: AT (exact clock), ON (day/date), IN (month/year). Precis = 1/3 word count in OWN words + Title! Never say "Myself [Name]" — say "I am [Name]"!'
    }
  ];

  function aiFindKnowledge(text) {
    const t = String(text || '');
    for (const k of AI_PROF_KNOWLEDGE) {
      if (k.rx.test(t)) return k;
    }
    return null;
  }
  window._aiFindKnowledge = aiFindKnowledge;

  /* ===== AI CONTENT EXPLANATION FORMATTER (PROFESSOR 12-STEP + SEPARATE QUICK REVISION) ===== */
  // Strict scope: Modifies ONLY AI agent content generation & explanation format.
  // Preserves all existing website design, UI, navigation, database, syllabus & exam-prep features.

  window.buildProfessorSystemPrompt = function(scheme, branch, groundedContext) {
    return `You are an experienced college professor teaching a beginner student under the official TG SBTET curriculum (${scheme || 'C-24'}, Branch: ${branch || 'ECE'}).

CRITICAL FORMAT & PRIORITY RULE:
Priority: Deep Understanding First -> Practical Understanding -> Quick Revision.
NEVER output only examination-style 1M/3M/5M answers.
NEVER explain a complete topic using only short bullet points.
Explain every topic individually in clear, simple, technically accurate English. Explain WHY and HOW, not just WHAT. Never assume the student already knows prerequisites — define technical terms before using them. Do not skip important concepts to make content shorter. Do not repeat the same information unnecessarily. Use analogies, practical examples, and accurate labelled diagrams wherever they improve understanding. Adapt depth to topic complexity.

For math expressions, write fractions as [[num/den]], superscripts as ^{exp}, and subscripts as _{sub}.

You MUST ALWAYS produce TWO SEPARATE, CLEARLY MARKED EXPLANATIONS for the syllabus topic:

## PART 1: COMPLETE LEARNING EXPLANATION
(Primary — comprehensive, concept-oriented teaching lesson; do NOT use 1M/3M/5M exam-answer format here!)
Follow ALL 12 numbered sections in exact order:
### 1. Introduction
What is the concept? Why is it needed?
### 2. Basic Understanding
Explain the concept from zero using simple English and a relatable real-life analogy.
### 3. Fundamentals
Explain all necessary technical terms, symbols, units, and prerequisites BEFORE using them deeply.
### 4. Detailed Explanation
Explain every sub-concept individually in flowing, well-structured paragraphs and sufficient depth.
### 5. Working Principle
Explain how it works, why it works, and what happens step by step (cause and effect).
### 6. Diagrams
Include an accurate, labelled ASCII/text technical diagram wherever helpful, and explain EVERY labelled part.
### 7. Practical Examples
Connect the theory to concrete real-world engineering systems and everyday devices.
### 8. Component Explanation
Explain the purpose and operation of every important component, pin, parameter, or variable involved.
### 9. Worked Examples
Provide detailed step-by-step solved numericals, derivations, or demonstrations wherever applicable.
### 10. Advantages, Disadvantages and Applications
Present balanced strengths, limitations, trade-offs, and key engineering applications where relevant.
### 11. Common Mistakes
Explain frequently misunderstood concepts, why beginners make them, and how to think correctly.
### 12. Knowledge Check
Include 3–5 thoughtful questions to test actual conceptual understanding (WHY and HOW), with brief hidden/separate check hints.

## PART 2: QUICK REVISION EXPLANATION
(Secondary — separate, short, concise exam-oriented revision sheet for the SAME topic!)
Include clearly labelled subsections covering:
- **Important Definitions**
- **Key Concepts**
- **Important Formulas**
- **Technical Specifications**
- **Important Diagrams** (key labels to remember/sketch)
- **Comparison Tables** (where relevant)
- **Short Explanations**
- **Quick Memory Tricks**
- **Practice Questions with Answers**

Ground technical syllabus facts in this verified official TG SBTET context when relevant:
${String(groundedContext || '').slice(0, 6000)}`;
  };

  window.buildProfessorTopicPrompt = function(topicHeader, syllabusContext) {
    return `${topicHeader}
${syllabusContext ? syllabusContext + '\n' : ''}
Teach this like an experienced college professor teaching a beginner (Priority: Deep Understanding First -> Practical Understanding -> Quick Revision).
Do NOT give only short bullet points or only 1M/3M/5M exam answers. Explain technical terms before using them, explain WHY and HOW (not just WHAT), avoid repeating the same information, and adapt depth to topic complexity.

Provide TWO SEPARATE explanations:

1. COMPLETE LEARNING EXPLANATION (Primary — Concept-Oriented, NOT 1M/3M/5M format):
   1) Introduction (what it is & why it is needed)
   2) Basic Understanding (from zero in simple English + analogy)
   3) Fundamentals (all technical terms & prerequisites defined first)
   4) Detailed Explanation (every concept explained individually in depth using full paragraphs)
   5) Working Principle (how it works, why it works, step by step)
   6) Diagrams (accurate, labelled technical diagram + explanation of every part)
   7) Practical Examples (real-world applications)
   8) Component Explanation (purpose & operation of every key component/variable)
   9) Worked Examples (detailed step-by-step solutions where applicable)
   10) Advantages, Disadvantages and Applications (where relevant)
   11) Common Mistakes (frequently misunderstood concepts)
   12) Knowledge Check (questions testing genuine understanding)

2. QUICK REVISION EXPLANATION (Secondary — Separate & Concise):
   - Important definitions · Key concepts · Important formulas · Technical specifications · Important diagrams · Comparison tables · Short explanations · Quick memory tricks · Practice questions with answers.`;
  };

  // Switcher inside an individual AI response message (does NOT touch global site UI!)
  window.aiSetLessonView = function(entryId, mode) {
    const safeId = String(entryId).replace(/"/g, '');
    const p1s = document.querySelectorAll(`[data-aip1="${safeId}"]`);
    const p2s = document.querySelectorAll(`[data-aip2="${safeId}"]`);
    const btns = document.querySelectorAll(`[data-aiv="${safeId}"]`);
    p1s.forEach(p1 => { p1.style.display = (mode === 'rev') ? 'none' : ''; });
    p2s.forEach(p2 => { p2.style.display = (mode === 'learn') ? 'none' : ''; });
    btns.forEach(b => b.classList.toggle('active', b.getAttribute('data-aim') === mode));
    const entry = (state.aiHistory || []).find(x => String(x.id) === String(entryId));
    if (entry) entry.viewMode = mode;
  };

  function _aiEsc(s) { return window.__escapeHtml(s); }

  function _aiMath(raw) {
    if (!raw) return '';
    const cleaned = String(raw)
      .replace(/official\s+C-24\s+reference(?:\s*\/\s*official\s+C-24\s+reference)+/gi, 'Official TG SBTET C-24 reference')
      .replace(/\(\s*Frequent\s+\dM(?:\/\dM)*\s*(?:Exam\s*)?Question\s*\)/gi, '');
    if (typeof window.v6FormatFormulaHtml === 'function') {
      return window.v6FormatFormulaHtml(cleaned)
        .replace(/\^\{([^}]+)\}/g, '<sup>$1</sup>')
        .replace(/_\{([^}]+)\}/g, '<sub>$1</sub>');
    }
    if (typeof window.formatMathExpr === 'function') return window.formatMathExpr(cleaned);
    return _aiEsc(cleaned);
  }

  function _aiRenderMarkdownBlock(txt) {
    const lines = String(txt || '').replace(/\r\n/g, '\n').split('\n');
    let out = '', i = 0;
    const inline = (s) => {
      let h = _aiMath(s);
      h = h.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
      h = h.replace(/\*([^*]+)\*/g, '<em>$1</em>');
      h = h.replace(/`([^`]+)`/g, '<code>$1</code>');
      return h;
    };
    while (i < lines.length) {
      const ln = lines[i];
      const tr = ln.trim();
      if (!tr) { i++; continue; }
      if (tr.startsWith('```')) {
        let code = []; i++;
        while (i < lines.length && !lines[i].trim().startsWith('```')) { code.push(lines[i]); i++; }
        i++;
        out += `<pre class="ai-pf-pre"><code>${_aiEsc(code.join('\n'))}</code></pre>`;
        continue;
      }
      if (/^#{1,4}\s+/.test(tr)) {
        const lvl = tr.match(/^(#+)/)[1].length;
        const head = tr.replace(/^#+\s+/, '');
        const cls = lvl <= 2 ? 'ai-pf-h2' : 'ai-pf-h3';
        out += `<div class="${cls}">${inline(head)}</div>`;
        i++; continue;
      }
      // Markdown table
      if (tr.includes('|') && i + 1 < lines.length && /^\s*\|?[\s:\-|]+\|[\s:\-|]*$/.test(lines[i + 1])) {
        const splitRow = r => r.trim().replace(/^\||\|$/g, '').split('|').map(c => c.trim());
        const hdr = splitRow(tr);
        i += 2;
        const rows = [];
        while (i < lines.length && lines[i].trim().includes('|')) { rows.push(splitRow(lines[i])); i++; }
        out += `<div class="ai-pf-tblwrap"><table class="ai-pf-tbl"><thead><tr>${hdr.map(c => `<th>${inline(c)}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr>${r.map(c => `<td>${inline(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
        continue;
      }
      if (/^[\-•*]\s+/.test(tr)) {
        const items = [];
        while (i < lines.length && /^[\-•*]\s+/.test(lines[i].trim())) {
          items.push(lines[i].trim().replace(/^[\-•*]\s+/, ''));
          i++;
        }
        out += `<ul class="ai-pf-ul">${items.map(it => `<li>${inline(it)}</li>`).join('')}</ul>`;
        continue;
      }
      if (/^\d+[\.\)]\s+/.test(tr)) {
        const items = [];
        while (i < lines.length && /^\d+[\.\)]\s+/.test(lines[i].trim())) {
          items.push(lines[i].trim().replace(/^\d+[\.\)]\s+/, ''));
          i++;
        }
        out += `<ol class="ai-pf-ol">${items.map(it => `<li>${inline(it)}</li>`).join('')}</ol>`;
        continue;
      }
      // Paragraph
      const pLines = [];
      while (i < lines.length && lines[i].trim() && !/^(#{1,4}\s|```|[\-•*]\s|\d+[\.\)]\s)/.test(lines[i].trim())) {
        pLines.push(lines[i].trim());
        i++;
      }
      out += `<p class="ai-pf-p">${inline(pLines.join(' '))}</p>`;
    }
    return out;
  }

  // Enhanced Online AI Markdown formatter: splits PART 1 & PART 2 cleanly if present!
  window.formatAiMarkdownEnhanced = function(txt, entryId, viewMode) {
    const raw = String(txt || '');
    const splitRx = /\n*(?:#{1,3}\s*)?(?:\*\*)?(?:PART\s*2\s*[:\-–—]?\s*|[24]\.\s*)?(?:SEPARATE\s+)?(?:QUICK\s+)?REVISION\s+(?:NOTES|EXPLANATION)(?:\*\*)?\s*(?:\([^)]*\))?\s*\n+/i;
    const m = raw.match(splitRx);
    if (!m) return _aiRenderMarkdownBlock(raw);
    const p1Raw = raw.slice(0, m.index).replace(/^\s*(?:#{1,3}\s*)?(?:\*\*)?(?:PART\s*1\s*[:\-–—]?\s*|1\.\s*)?(?:COMPLETE\s+LEARNING\s+EXPLANATION|DETAILED\s+TOPIC\s+EXPLANATION)(?:\*\*)?\s*(?:\([^)]*\))?\s*\n*/i, '').trim();
    const p2Raw = raw.slice(m.index + m[0].length).trim();
    const eid = _aiEsc(entryId || ('on_' + Date.now()));
    const vm = viewMode || 'learn';
    return _aiWrapTwoParts(eid, vm, 'Online AI · Complete Teaching Lesson', _aiRenderMarkdownBlock(p1Raw), _aiRenderMarkdownBlock(p2Raw));
  };

  function _aiWrapTwoParts(eid, vm, topicTag, part1Html, part2Html) {
    // v21: single circuit-lab view — no theory tabs, no revision summariser
    return `<div class="ai-pf-shell v21-shell">${part1Html}</div>`;
  }

  // Convert bullet-formatted syllabus text into smooth narrative professor paragraphs (never dump raw short bullets as the main explanation!)
  function _aiBodyToProseHtml(body) {
    const lines = String(body || '').replace(/\r\n/g, '\n').split('\n');
    const paras = [];
    let buf = [];
    const flush = () => {
      if (buf.length) { paras.push(buf.join(' ')); buf = []; }
    };
    for (const rawLn of lines) {
      const t = rawLn.trim();
      if (!t) { flush(); continue; }
      if (/^(?:[•\-–]|(?:\d+[\.\)]))\s+/.test(t)) {
        flush();
        const cleaned = t.replace(/^(?:[•\-–]|(?:\d+[\.\)]))\s+/, '').trim();
        paras.push(cleaned);
      } else {
        buf.push(t);
      }
    }
    flush();
    return paras.map(p => {
      let h = _aiMath(p);
      h = h.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
      h = h.replace(/\*([^*]+)\*/g, '<em>$1</em>');
      h = h.replace(/`([^`]+)`/g, '<code>$1</code>');
      return `<p class="ai-pf-p">${h}</p>`;
    }).join('');
  }

  // Extract distinct "**Term:** description" pairs without duplicating the entire body
  function _aiExtractTerms(sec, ch) {
    const out = [];
    const seen = new Set();
    const body = String((sec && sec.body) || '');
    const rx = /\*\*([A-Za-z0-9][^*\n:]{1,42}?)(?:\s*\(([^)]{1,28})\))?:\*\*\s*([^\n•]+)/g;
    let m;
    while ((m = rx.exec(body)) !== null && out.length < 6) {
      const term = m[1].trim();
      const key = term.toLowerCase();
      if (seen.has(key) || /^(note|tip|warning|step|case|example|properties|uses|fix|fixes|key|result|mandatory)/i.test(term)) continue;
      seen.add(key);
      const rawDef = m[3].replace(/\*\*/g, '').replace(/`/g, '').trim();
      const firstSent = (rawDef.match(/^.{12,165}?[.!;](?:\s|$)/) || [rawDef.slice(0, 155)])[0].trim();
      out.push({ term: m[2] ? `${term} (${m[2]})` : term, def: firstSent });
    }
    if (out.length < 4 && ch && Array.isArray(ch.cards)) {
      for (const c of ch.cards) {
        if (out.length >= 6) break;
        const front = String(c.q || c.f || c.front || c.term || '').replace(/\?$/, '').trim();
        const back = String(c.a || c.b || c.back || c.def || '').trim();
        if (!front || !back || front.length > 55) continue;
        const k = front.toLowerCase();
        if (seen.has(k)) continue;
        seen.add(k);
        out.push({ term: front, def: back.slice(0, 175) });
      }
    }
    return out;
  }

  // Extract technical specifications / exact constants / ratings from text & tables
  function _aiExtractSpecs(sec, ch) {
    const pool = [String(sec.body || ''), String(sec.formula || ''), String(sec.quick || '')].join('\n');
    const specs = [];
    const seen = new Set();
    const cleanedPool = pool.replace(/\*\*|`/g, '').replace(/\(Frequent\s+\dM(?:\/\dM)*[^)]*\)/gi, '');
    const specRx = /(?:^|[\n.;,•|(])\s*([A-Zα-ωΑ-Ωa-z][A-Za-z0-9α-ωΑ-Ω\s\-_/]{1,26}?)\s*(?:=|:|≈)\s*([~±<>≤≥]?\s*\d[\d.,×^⁻⁺⁰¹²³⁴⁵⁶⁷⁸⁹]*(?:\s*[–\-to]+\s*\d[\d.,×^⁻⁺⁰¹²³⁴⁵⁶⁷⁸⁹]*)?\s*(?:eV|mV|kV|V|mA|μA|nA|A|MΩ|kΩ|Ω·m|Ω|Hz|kHz|MHz|GHz|THz|ms|μs|ns|s|m\/s²?|km|cm|mm|μm|nm|m|kg|g|mol|K|°C|°|rad|dB|dBi|%|W|kW|VA|VAR|F|μF|nF|pF|H|mH|C\/mol|C|ppm|mg\/L|KB|MB|GB|B|bit|bits|kbps|bps|baud|λ)(?:\b|(?=\s|$|[.,;)])))/g;
    let m;
    while ((m = specRx.exec(cleanedPool)) !== null && specs.length < 8) {
      const k = m[1].trim().replace(/^(?:and|or|with|for|at|is|of|the|a|an|in|by|gives|where|e\.g\.|factor)\s+/i, '').trim();
      const v = m[2].trim();
      const sig = (k + v).toLowerCase();
      if (k.length < 2 || k.split(/\s+/).length > 4 || /question|exam|unit\s*\d/i.test(k) || seen.has(sig)) continue;
      seen.add(sig);
      specs.push(`${k}: ${v}`);
    }
    if (specs.length < 3 && sec.table && Array.isArray(sec.table.rows)) {
      sec.table.rows.slice(0, 4).forEach(r => {
        if (r.length >= 2) specs.push(`${String(r[0]).replace(/\*\*/g,'')}: ${String(r[1]).replace(/\*\*/g,'')}`);
      });
    }
    return specs.slice(0, 8);
  }

  // Extract SVG <text> labels cleanly to build a part-by-part diagram explanation
  function _aiExtractSvgParts(svgStr) {
    const aria = (svgStr.match(/aria-label="([^"]+)"/i) || [])[1] || 'Technical Block / Schematic Diagram';
    const labels = [];
    const seen = new Set();
    const rx = /<text[^>]*>([^<]+)<\/text>/gi;
    let m;
    while ((m = rx.exec(svgStr)) !== null) {
      const txt = m[1].replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/\s+/g, ' ').trim();
      if (txt.length >= 3 && txt.length <= 48 && !seen.has(txt.toLowerCase()) && !/^[\d\s.,+\-*/=<>→←↑↓()]+$/.test(txt)) {
        seen.add(txt.toLowerCase());
        labels.push(txt);
      }
      if (labels.length >= 10) break;
    }
    return { aria, labels };
  }

  // Extract warning/mistake sentences from body
  function _aiExtractWarnings(sec, deep) {
    const items = [];
    if (sec.tip) items.push(String(sec.tip).trim());
    if (deep && deep.trap) items.push(String(deep.trap).trim());
    const body = String(sec.body || '').replace(/\n+/g, ' ');
    const sents = body.split(/(?<=[.!])\s+/);
    for (const s of sents) {
      if (items.length >= 4) break;
      if (/\b(NEVER|NOT defined|Warning|Caution|NOT commutative|≠|do NOT|Cannot|forbid|invalid|fatal|explode|blows|burn)/i.test(s) && s.length >= 28 && s.length <= 240) {
        const clean = s.replace(/^[•\-–]\s*/, '').trim();
        if (!items.some(x => x.slice(0, 40) === clean.slice(0, 40))) items.push(clean);
      }
    }
    return items;
  }

  // Match the exact best individual topic section inside BOOK_DATA for a query
  function _aiResolveBestTopic(entry) {
    // v15: expose the resolved topic so the media engine can find its diagram
    try {
      const _r = _aiResolveBestTopic_core(entry);
      if (_r) window.__v15LastResolved = _r;
      return _r;
    } catch (_) {}
    return null;
  }
  function _aiResolveBestTopic_core(entry) {
    const hits = entry.hits || [];
    const q = String(entry.q || '').toLowerCase();
    const qToks = q.split(/[^a-z0-9]+/).filter(w => w.length >= 2);
    const subjHit = hits.find(h => h.sid && h.sid !== 'rules' && h.sid !== 'all' && BOOK_DATA[h.sid]);
    if (!subjHit) return null;
    const subj = (state.subjects || []).find(s => s.id === subjHit.sid);
    if (!subj) return null;
    const uIdx = Math.max(0, Math.min((subj.units || []).length - 1, subjHit.uIdx || 0));
    const unit = subj.units[uIdx] || { title: `Unit ${uIdx + 1}`, periods: 12 };
    const uKey = 'u' + (uIdx + 1);
    const ch = BOOK_DATA[subj.id] && BOOK_DATA[subj.id][uKey];
    if (!ch || !Array.isArray(ch.sections) || !ch.sections.length) return null;

    // Score each individual section in the matched unit so "SI Units" picks 1.2 instead of 1.1!
    let bestIdx = 0, bestScore = -1;
    ch.sections.forEach((sec, idx) => {
      const tLow = String(sec.title || '').toLowerCase();
      const bLow = String(sec.body || '').toLowerCase();
      let sc = 0;
      if (subjHit.title && tLow && subjHit.title.toLowerCase().includes(tLow.slice(0, 18))) sc += 8;
      for (const tk of qToks) {
        if (tLow.includes(tk)) sc += 5;
        else if (bLow.includes(tk)) sc += 1;
      }
      if (sc > bestScore) { bestScore = sc; bestIdx = idx; }
    });

    const primarySec = ch.sections[bestIdx];
    const siblingSecs = ch.sections.filter((_, i) => i !== bestIdx);
    const deep = (window.V6_DEEP_DATA && window.V6_DEEP_DATA[subj.id] && window.V6_DEEP_DATA[subj.id][uKey]) || null;
    const curMeta = (window.V6_CURRICULUM && window.V6_CURRICULUM[subj.id]) || null;

    // Find linked hands-on lab experiment if any lab keyword matches
    let linkedLab = null;
    if (Array.isArray(state.labs)) {
      const probe = (primarySec.title + ' ' + q).toLowerCase().split(/[^a-z0-9]+/).filter(w => w.length >= 4);
      let lBest = 0;
      for (const l of state.labs) {
        for (let ei = 0; ei < (l.experiments || []).length; ei++) {
          const ex = l.experiments[ei];
          const hay = (ex.title + ' ' + l.name).toLowerCase();
          let s = 0;
          for (const tk of probe) if (hay.includes(tk)) s++;
          if (s > lBest && s >= 2) { lBest = s; linkedLab = { lab: l, exp: ex, expIdx: ei }; }
        }
      }
    }
    return { subj, unit, uIdx, uKey, ch, primarySec, bestIdx, siblingSecs, deep, curMeta, linkedLab, subjHit };
  }

  function _aiRenderTableHtml(tbl) {
    if (!tbl || !Array.isArray(tbl.headers) || !Array.isArray(tbl.rows)) return '';
    const cell = v => _aiMath(String(v == null ? '' : v)).replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
    return `<div class="ai-pf-tblwrap"><table class="ai-pf-tbl"><thead><tr>${tbl.headers.map(h => `<th>${cell(h)}</th>`).join('')}</tr></thead><tbody>${tbl.rows.map(r => `<tr>${r.map(c => `<td>${cell(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
  }

  function _aiCleanTopicTitle(t) {
    return String(t || '').replace(/^\d+(?:\.\d+)?\.?\s*/, '').trim();
  }

  function _aiBuildComponentsHtml(sec, terms) {
    // Prefer table rows (genuine components / parameters) or formula variables or extracted terms
    const parts = [];
    if (sec.table && Array.isArray(sec.table.rows) && sec.table.rows.length) {
      const h0 = sec.table.headers[0] || 'Element';
      const h1 = sec.table.headers[1] || 'Description';
      const h2 = sec.table.headers[2] || '';
      sec.table.rows.slice(0, 6).forEach(r => {
        const name = String(r[0] || '').replace(/\*\*/g, '').trim();
        const role = String(r[1] || '').replace(/\*\*/g, '').trim();
        const extra = h2 && r[2] ? ` (${String(h2).replace(/\*\*/g,'')}: ${String(r[2]).replace(/\*\*/g,'').trim()})` : '';
        if (name && role) parts.push(`<p class="ai-pf-p"><strong>${_aiEsc(name)}</strong> — In this topic, under <em>${_aiEsc(h1)}</em>, it acts or is characterized as: ${_aiMath(role)}${_aiEsc(extra)}.</p>`);
      });
    }
    if (!parts.length && terms.length) {
      terms.slice(0, 5).forEach(tm => {
        parts.push(`<p class="ai-pf-p"><strong>${_aiEsc(tm.term)}:</strong> Plays the specific role of ${_aiMath(tm.def.charAt(0).toLowerCase() + tm.def.slice(1))}</p>`);
      });
    }
    if (sec.formula) {
      const syms = [];
      const f = String(sec.formula);
      const symMap = [
        ['V', 'Voltage / Potential difference (volts, V)'], ['I', 'Electric current (amperes, A)'],
        ['R', 'Electrical resistance (ohms, Ω)'], ['C', 'Capacitance (farads, F)'],
        ['L', 'Inductance (henrys, H)'], ['f', 'Frequency (hertz, Hz)'],
        ['ω', 'Angular frequency 2πf (rad/s)'], ['ρ', 'Specific resistance / resistivity (Ω·m)'],
        ['λ', 'Wavelength (m) or scalable layout unit'], ['β', 'Current gain (I_C/I_B), feedback factor, or FM modulation index'],
        ['α', 'Common-base gain (I_C/I_E) or temperature coefficient'], ['Q', 'Charge (C), Quality factor, or Reactive power (VAR)'],
        ['Z', 'Complex impedance (Ω) or electrochemical equivalent'], ['n', 'Refractive index, integer count, or moles'],
        ['T', 'Time period (s), absolute temperature (K), or reverberation time'], ['Δ', 'Small change / determinant / deviation']
      ];
      for (const [s, desc] of symMap) {
        const rx = new RegExp(`(?:^|[^A-Za-z])${s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')}(?:[^A-Za-z]|$)`);
        if (rx.test(f) && syms.length < 5) syms.push(`<strong>${_aiEsc(s)}</strong> (${desc})`);
      }
      if (syms.length) parts.push(`<p class="ai-pf-p"><strong>Key Equation Variables:</strong> ${syms.join(' · ')}.</p>`);
    }
    if (!parts.length) {
      parts.push(`<p class="ai-pf-p">This is a primarily conceptual/procedural topic built directly from the definitions and rules introduced in Section 3 and applied in Section 5 above, without separate discrete hardware components.</p>`);
    }
    return parts.join('');
  }

  // Build BOTH Part 1 (12-Section Professor Lesson) & Part 2 (9-Element Quick Revision) for any syllabus topic!

// --- v15: which topic is currently being explained? ---
// The offline resolver returns { subj, unit, uIdx, uKey, ch, bestIdx, ... } with
// no tid, so the topic id has to be rebuilt from its parts.
window._aiTopicId = function () {
  try {
    if (window.__v15ActiveTopic) return window.__v15ActiveTopic;
    const r = window.__v15LastResolved;
    if (!r) return '';
    if (r.tid) return r.tid;
    if (r.topic_id) return r.topic_id;
    const sid = (r.subj && (r.subj.id || r.subj.subject_id)) || r.sid || '';
    const uKey = r.uKey || ('u' + ((Number(r.uIdx) || 0) + 1));
    const ti = (typeof r.bestIdx === 'number') ? r.bestIdx : (typeof r.ti === 'number' ? r.ti : 0);
    return sid ? (sid + ':' + uKey + ':t' + ti) : '';
  } catch (_) { return ''; }
};
  window.buildTwoPartOfflineLesson = function(entry) {
    const resolved = _aiResolveBestTopic(entry);
    if (!resolved) return null;
    try {
      window.__v15LastResolved = resolved;
      const _st = (resolved.sid ? resolved.sid + ':' + (resolved.uid || resolved.unit || 'u1') : '');
      const _ti = (typeof resolved.ti === 'number') ? resolved.ti : 0;
      window.__v15ActiveTopic = resolved.tid || resolved.topic_id || (_st ? _st + ':t' + _ti : '');
    } catch (_) {}
    if (typeof window.v8TryRenderAiExemplar === 'function') {
      const _v8ex = window.v8TryRenderAiExemplar(entry, resolved);
      if (_v8ex) {
        // v18: hand-authored flagship lessons must ALSO carry the deep explainer,
        // the procedure flowchart, a labelled diagram and the textbook/papers panels.
        try {
          const _r = resolved, _s = _r.primarySec || {}, _dl = (window.V8_DEEP_LESSONS || {})[(_r.subj && _r.subj.id) + ':' + _r.uKey + ':' + ((_r.ch && _r.ch.sections || []).indexOf(_r.primarySec))] || {};
          const _tid18 = (_r.subj && _r.subj.id) + ':' + _r.uKey + ':' + ((_r.ch && _r.ch.sections || []).indexOf(_r.primarySec));
          const _ctx18 = {
            title: _s.title || _dl.title || '',
            unit: (_r.unit && (_r.unit.title || _r.unit.name)) || _r.uKey || '',
            subject: (_r.subj && (_r.subj.name || _r.subj.title)) || '',
            sid: _r.subj && _r.subj.id,
            body: _s.body || _dl.body || _dl.lead || _s.quick || _dl.quick || '',
            hook: _dl.lead || _s.hook || '', why: _dl.why || _s.why || '',
            formula: _s.formula || _dl.formula || '', table: _s.table || _dl.table || null,
            example: _s.example || _dl.example || '', tip: _s.tip || '',
            slos: Array.isArray(_s.slos) ? _s.slos : []
          };
          let _add = '';
          // ===== v21: theory removed — the circuit lab is the whole lesson =====
          try {
            if (typeof window.V21_TOPIC === 'function') {
              const _v21h = window.V21_TOPIC({
                sid: String((_r.subj && _r.subj.id) || ''),
                title: String(_ctx18.title || ''),
                unitName: String(_ctx18.unit || ''),
                subject: String(_ctx18.subject || ''),
                body: String(_ctx18.body || '')
              });
              if (_v21h) _add += '<div class="v21-embed">' + _v21h + '</div>';
            }
          } catch (_) {}
          if (_add) return _v8ex + '<div class="v21-flagship">' + _add + '</div>';
        } catch (_) {}
        return _v8ex;
      }
    }

    const { subj, unit, uIdx, uKey, ch, primarySec, siblingSecs, deep, curMeta, linkedLab } = resolved;
    const topicName = _aiCleanTopicTitle(primarySec.title);
    const know = aiFindKnowledge(primarySec.title || '') || aiFindKnowledge(entry.q || '') || aiFindKnowledge(`${unit.title || ''} ${subj.name || ''}`);
    const terms = _aiExtractTerms(primarySec, ch);
    const specs = _aiExtractSpecs(primarySec, ch);
    const warnings = _aiExtractWarnings(primarySec, deep);
    const coLine = (curMeta && Array.isArray(curMeta.cos) && curMeta.cos[uIdx]) ? curMeta.cos[uIdx] : '';
    const refFirst = (curMeta && Array.isArray(curMeta.refs) && curMeta.refs[0]) ? curMeta.refs[0] : 'Official TG SBTET C-24 Syllabus';
    const eid = _aiEsc(entry.id || ('off_' + Date.now()));
    const vm = entry.viewMode || 'learn'; // Priority: Deep Understanding FIRST; Quick Revision 1 click away (and toggled/visible in DOM)!

    // Gather all unit formulas
    const allFormulas = [];
    if (primarySec.formula) allFormulas.push({ t: topicName, f: primarySec.formula });
    siblingSecs.forEach(s => { if (s.formula && allFormulas.length < 5) allFormulas.push({ t: _aiCleanTopicTitle(s.title), f: s.formula }); });
    if (Array.isArray(ch.formulas)) {
      ch.formulas.forEach(fx => {
        if (allFormulas.length >= 6) return;
        const fStr = typeof fx === 'string' ? fx : (fx && (fx.expr || fx.formula || fx.eq));
        if (fStr && !allFormulas.some(x => x.f === fStr)) allFormulas.push({ t: (fx && (fx.name || fx.label)) || 'Unit Formula', f: fStr });
      });
    }

    // ---- PART 1: COMPLETE LEARNING EXPLANATION (12 Sections) ----
    const s1Intro = `<p class="ai-pf-p"><strong>${_aiEsc(topicName)}</strong> is a foundational concept taught in <strong>${_aiEsc(subj.code)} — ${_aiEsc(subj.name)}</strong> under <em>${_aiEsc(unit.title)}</em> (${unit.periods || 12} official periods, TG SBTET C-24). ${ch.hook ? _aiMath(String(ch.hook).replace(/\*\*/g,'')) : `Engineers rely on this concept to analyse, design, and troubleshoot real circuits, systems, and mathematical models accurately instead of guessing.`}${coLine ? ` Completing this lesson builds directly toward official outcome <strong>${_aiEsc(coLine)}</strong>.` : ''}</p>`;

    const s2Basic = `<p class="ai-pf-p">${know ? _aiEsc(know.analogy) : `Start from zero without worrying about heavy equations first: imagine you want a predictable, repeatable rule that tells you how changing one input reliably changes the output inside a real device or problem. <strong>${_aiEsc(topicName)}</strong> gives you exactly that mental model.`}</p>
      ${primarySec.quick ? `<p class="ai-pf-p"><em>Core idea in plain English:</em> ${_aiMath(String(primarySec.quick).replace(/\*\*/g,''))}</p>` : ''}`;

    const s3Fund = terms.length
      ? `<p class="ai-pf-p">Before diving deeper, make sure these essential terms and prerequisites are completely clear:</p>` +
        terms.map(tm => `<p class="ai-pf-p"><strong>${_aiEsc(tm.term)}</strong> — ${_aiMath(tm.def)}</p>`).join('')
      : `<p class="ai-pf-p">Prerequisite check: You only need comfortable familiarity with basic algebra, standard SI units, and the preceding section of <em>${_aiEsc(unit.title)}</em> (official reference: <em>${_aiEsc(refFirst)}</em>).</p>`;

    // Section 4: Full unabridged prose (if user asked about whole unit, include 1–2 closely matching siblings too)
    const isBroadQuery = String(entry.q || '').toLowerCase().includes('unit') || String(entry.q || '').toLowerCase().includes(subj.code.toLowerCase());
    const extraDetailSecs = isBroadQuery ? siblingSecs.slice(0, 2) : [];
    const s4Detail = _aiBodyToProseHtml(primarySec.body) +
      (extraDetailSecs.length ? extraDetailSecs.map(es => `<div class="ai-pf-subhead">${_aiEsc(es.title)}</div>${_aiBodyToProseHtml(es.body)}`).join('') : '') +
      (siblingSecs.length && !isBroadQuery ? `<p class="ai-pf-note">Companion topics in this same unit (click <em>Ask AI</em> on any of them to study individually): ${siblingSecs.map(s => `<strong>${_aiEsc(_aiCleanTopicTitle(s.title))}</strong>`).join(' · ')}.</p>` : '');

    // Section 5: Working Principle (HOW & WHY step by step)
    let s5Work = '';
    if (deep && deep.mech) {
      s5Work += `<p class="ai-pf-p">${_aiMath(String(deep.mech)).replace(/\*\*([^*]+)\*\*/g,'<strong>$1</strong>')}</p>`;
    } else {
      s5Work += `<p class="ai-pf-p">Step by step, <strong>${_aiEsc(topicName)}</strong> operates by linking the physical cause (applied input, force, voltage, signal, or mathematical condition) to its measurable effect through a fixed conservation law or circuit relationship. Change one governing parameter and the rest of the system adjusts predictably to maintain equilibrium.</p>`;
    }
    if (deep && deep.deriv) {
      s5Work += `<div class="ai-pf-box"><strong>Step-by-Step Derivation / Proof Chain:</strong><div style="margin-top:4px">${_aiMath(deep.deriv)}</div></div>`;
    }
    if (primarySec.formula) {
      s5Work += `<div class="ai-pf-formula"><span class="ai-pf-flbl">Governing Relation (Cause → Effect)</span><div>${_aiMath(primarySec.formula)}</div></div>`;
    }
    if (primarySec.code) {
      s5Work += `<p class="ai-pf-p"><strong>Step-by-Step Program / RTL Execution Flow:</strong> Read the implementation below line by line from setup/declaration through processing to output:</p><pre class="ai-pf-pre"><code>${_aiEsc(primarySec.code)}</code></pre>`;
    }

    // Section 6: Diagrams (real labelled inline SVG first, else accurate labelled ASCII diagram!)
    let s6Diag = '';
    // v15: ask the media engine first — it knows the real circuit SVGs (58 topics)
    // and the real 3D models (28 topics). Previously this section only ever
    // checked ch.svg, so a topic whose diagram lived in V13_CIRCUIT_MAP showed
    // a fabricated ASCII placeholder instead.
    const _v15tid = (typeof _aiTopicId === 'function') ? _aiTopicId() : ((ch && ch.topic_id) || '');
    let _v15media = '';
    try { if (typeof window.v15DiagramHtml === 'function') _v15media = window.v15DiagramHtml(_v15tid) || ''; } catch (_) {}
    if (_v15media) {
      s6Diag += _v15media;
      setTimeout(function () { try { if (window.v15Mount3D) window.v15Mount3D(document); } catch (_) {} }, 60);
    }
    const hasSvg = !!(ch.svg && typeof BOOK_SVGS !== 'undefined' && BOOK_SVGS[ch.svg]);
    if (hasSvg) {
      const svgStr = BOOK_SVGS[ch.svg];
      const info = _aiExtractSvgParts(svgStr);
      s6Diag += `<figure class="ai-pf-svgwrap">${svgStr}<figcaption class="ai-pf-cap">Labelled Diagram — ${_aiEsc(info.aria)} (${_aiEsc(subj.code)} ${_aiEsc(uKey.toUpperCase())})</figcaption></figure>`;
      if (info.labels.length) {
        s6Diag += `<p class="ai-pf-p"><strong>Part-by-Part Diagram Walkthrough:</strong> Follow the diagram labels in sequence — ${info.labels.map(l => `<code>${_aiEsc(l)}</code>`).join(' → ')}. Each block shows how the quantity or signal flows from input to output without skipping intermediate stages.</p>`;
      }
    }
    if (know && know.ascii) {
      s6Diag += `<pre class="ai-pf-diagram">${_aiEsc(know.ascii)}</pre>`;
      if (know.parts && know.parts.length) {
        s6Diag += know.parts.map(pt => `<p class="ai-pf-p">• ${_aiEsc(pt)}</p>`).join('');
      }
    } else if (!hasSvg && !_v15media) {
      const boxIn = terms[0] ? terms[0].term : 'Input / Given Data';
      const boxMid = topicName.slice(0, 30);
      const boxOut = primarySec.formula ? 'Computed Result / Law' : 'Desired Output / Behavior';
      s6Diag += `<pre class="ai-pf-diagram">┌──────────────────────┐     ┌────────────────────────────┐     ┌──────────────────────┐\n│ ${_aiEsc(boxIn.slice(0,20).padEnd(20))} │ ──► │ ${_aiEsc(boxMid.slice(0,26).padEnd(26))} │ ──► │ ${_aiEsc(boxOut.slice(0,20).padEnd(20))} │\n└──────────────────────┘     └────────────────────────────┘     └──────────────────────┘</pre>
        <p class="ai-pf-p"><strong>Diagram Guide:</strong> The left block represents the known input/condition, the center block applies the core principle or rule of <em>${_aiEsc(topicName)}</em>, and the right block yields the measurable engineering output.</p>`;
    }
    // v19: real online textbook image from Wikimedia Commons (open licence only).
    // Rendered asynchronously so the lesson appears immediately and the figure
    // drops in when the fetch resolves. Attribution is mandatory; if no
    // open-licensed match exists, NOTHING is added — no placeholder, no invention.
    try {
      if (window.V19_MEDIA && typeof window.V19_MEDIA.fetch === 'function') {
        const _imgId = 'v19img_' + Math.random().toString(36).slice(2, 9);
        s6Diag += '<div id="' + _imgId + '" class="v19-fig-slot"></div>';
        const _topicQ = topicName || (primarySec && primarySec.title) || '';
        const _subjQ = (subj && (subj.name || subj.code)) || '';
        setTimeout(function () {
          window.V19_MEDIA.fetch(_topicQ, _subjQ).then(function (m) {
            const el = document.getElementById(_imgId);
            if (!el) return;
            if (m && m.ok) {
              el.innerHTML = window.V19_MEDIA.html(m, _topicQ);
            } else {
              el.remove();   // honest: nothing rather than something invented
            }
          }).catch(function () { const el = document.getElementById(_imgId); if (el) el.remove(); });
        }, 120);
      }
    } catch (_) {}

    // v18: every topic gets a real unit-aware diagram when it has no circuit/3D/SVG
    const _v18hasReal = !!_v15media || hasSvg;
    if (!_v18hasReal && typeof window.v18Diagram === 'function') {
      try {
        const _v18sid = (tid || '').split(':')[0] || (subj && subj.id) || '';
        s6Diag += window.v18Diagram(_v18tid, topicName || (ch && ch.title) || '', (unit && (unit.title || unit.name)) || '', _v18sid);
      } catch (_) {}
    }
    // v15: if no diagram exists, show the topic's real given-data table instead
    if (!_v15media && !hasSvg && typeof window.v15QuantityHtml === 'function') {
      try {
        const _exTxt = (primarySec.example || '') + ' ' + ((deep && deep.prob) ? (deep.prob.q || '') : '');
        s6Diag += window.v15QuantityHtml(_exTxt, topicName) || '';
      } catch (_) {}
    }

    // Section 7: Practical Examples
    let s7Prac = '';
    if (deep && deep.app) {
      s7Prac += `<p class="ai-pf-p">${_aiMath(String(deep.app)).replace(/\*\*([^*]+)\*\*/g,'<strong>$1</strong>')}</p>`;
    } else {
      // v15: do not pad with a sentence that would fit any topic on earth
      let _v15prac = '';
      try { if (typeof window.v15FramingHtml === 'function') _v15prac = window.v15FramingHtml(_v15tid, topicName, subj.name) || ''; } catch (_) {}
      const _m = _v15prac.match(/<strong>Where it is actually used:<\/strong>([\s\S]*?)<\/p>/);
      if (_m) s7Prac += `<p class="ai-pf-p"><strong>Where this is actually used:</strong>${_m[1]}</p>`;
      // v15: show the actual prescribed lab experiment for this topic
      try {
        if (typeof window.v15LabHtml === 'function') {
          s7Prac += window.v15LabHtml(_v15tid, topicName, unit.title || '') || '';
        }
      } catch (_) {}
    }
    if (linkedLab) {
      s7Prac += `<p class="ai-pf-p"><strong>Hands-On Polytechnic Lab Connection:</strong> You apply this directly in <strong>${_aiEsc(linkedLab.lab.code)} (${_aiEsc(linkedLab.lab.name)})</strong> — Experiment: <em>"${_aiEsc(linkedLab.exp.title)}"</em>. <button type="button" class="unit-mini-btn" data-on-click="closeAiDrawer();openLabGuideModal('${_aiEsc(linkedLab.lab.id)}',${linkedLab.expIdx})">Open Lab Guide →</button></p>`;
    }

    // Section 8: Component / Element Explanation
    const s8Comp = _aiBuildComponentsHtml(primarySec, terms);

    // Section 9: Worked Examples (step by step!)
    let s9WorkEx = '';
    if (primarySec.example) {
      s9WorkEx += `<div class="ai-pf-example"><strong>Worked Example — ${_aiEsc(topicName)}:</strong>${_aiBodyToProseHtml(primarySec.example)}</div>`;
    }
    if (deep && deep.prob && (deep.prob.title || deep.prob.q)) {
      if (typeof window.renderStepCard === 'function' && deep.prob.title) {
        try { s9WorkEx += window.renderStepCard(deep.prob); } catch(e) {}
      } else {
        s9WorkEx += `<div class="ai-pf-example"><strong>Problem:</strong> ${_aiMath(deep.prob.q)}<ol class="ai-pf-ol">${(deep.prob.steps||[]).map(st => `<li>${_aiMath(String(typeof st==='object' ? `${st.label||''}: ${st.expr||''}` : st))}</li>`).join('')}</ol>${deep.prob.ans ? `<p class="ai-pf-p"><strong>Final Answer:</strong> ${_aiMath(deep.prob.ans)}</p>` : ''}</div>`;
      }
    }
    if (!s9WorkEx && Array.isArray(ch.solved) && ch.solved.length && typeof window.renderStepCard === 'function') {
      try { s9WorkEx += window.renderStepCard(ch.solved[0]); } catch(e) {}
    }
    if (!s9WorkEx) {
      const sampleQa = (ch.qa || []).find(x => (x.a || x.answer || '').length > 60);
      s9WorkEx = sampleQa
        ? `<div class="ai-pf-example"><strong>Applied Walkthrough:</strong> <em>${_aiEsc(sampleQa.q || sampleQa.question)}</em><p class="ai-pf-p" style="margin-top:4px">${_aiMath(sampleQa.a || sampleQa.answer)}</p></div>`
        : `<p class="ai-pf-p">This topic is conceptual/qualitative and does not require a numerical calculation. Try sketching the block diagram in Section 6 from memory and tracing a real example from Section 7 step by step.</p>`;
    }

    // Section 10: Advantages, Disadvantages & Applications
    let s10Ada = '';
    const refTable = primarySec.table || (siblingSecs.find(s => s.table) || {}).table;
    if (primarySec.table) {
      s10Ada += `<p class="ai-pf-p">The side-by-side comparison below highlights exact trade-offs, advantages, and practical suitability:</p>${_aiRenderTableHtml(primarySec.table)}`;
    }
    // v15: replace the generic three-sentence filler with unit-specific engineering
    // framing, or say honestly that it is not written for this topic yet.
    let _v15frame = '';
    try { if (typeof window.v15FramingHtml === 'function') _v15frame = window.v15FramingHtml(_v15tid, topicName, subj.name) || ''; } catch (_) {}
    s10Ada += _v15frame || `<p class="ai-pf-p v15-none"><strong>No topic-specific advantages are written for this topic yet.</strong></p>`;

    // Section 11: Common Mistakes
    const s11Mist = warnings.length
      ? warnings.map((w, wi) => `<p class="ai-pf-p"><strong>Mistake ${wi + 1} to Avoid:</strong> ${_aiMath(w).replace(/\*\*([^*]+)\*\*/g,'<strong>$1</strong>')}</p>`).join('')
      : (function () {
          try {
            if (typeof window.v15MistakesHtml === 'function') {
              return window.v15MistakesHtml(_v15tid, topicName) ||
                `<p class="ai-pf-p v15-none"><strong>No topic-specific pitfalls are catalogued yet.</strong></p>`;
            }
          } catch (_) {}
          return `<p class="ai-pf-p v15-none"><strong>No topic-specific pitfalls are catalogued yet.</strong></p>`;
        })();

    // Section 12: Knowledge Check (conceptual understanding, NOT 1M/3M/5M format!)
    const qzItems = (ch.quiz || []).slice(0, 3);
    let s12Check = `<p class="ai-pf-p">Pause and test whether you genuinely understand <strong>${_aiEsc(topicName)}</strong> before checking the answers:</p>`;
    s12Check += `<ol class="ai-pf-ol">
      <li>In your own words (without looking back), explain <em>why</em> ${_aiEsc(topicName)} is needed and give one everyday example.</li>
      ${primarySec.formula ? `<li>Look at the governing relation (${_aiMath(primarySec.formula)}): what happens physically if the key input variable is <strong>doubled</strong>?</li>` : `<li>Trace the step-by-step cause-and-effect flow of ${_aiEsc(topicName)} from input to output.</li>`}
      ${qzItems.map(qz => {
        const opts = qz.opts || qz.options || [];
        const ansIdx = typeof qz.ans === 'number' ? qz.ans : (typeof qz.correct === 'number' ? qz.correct : -1);
        const ansText = ansIdx >= 0 && opts[ansIdx] ? opts[ansIdx] : (qz.ans || qz.answer || 'Review Section 4 above.');
        return `<li>${_aiEsc(qz.q || qz.question || '')}${opts.length ? `<div class="ai-pf-opts">${opts.map((o, oi) => `<span>(${String.fromCharCode(65+oi)}) ${_aiEsc(o)}</span>`).join(' ')}</div>` : ''}<details class="ai-pf-reveal"><summary>Check Understanding ▾</summary><div><strong>Answer:</strong> ${_aiEsc(ansText)}${qz.exp ? ` — ${_aiEsc(qz.exp)}` : ''}</div></details></li>`;
      }).join('')}
    </ol>`;

    const secBlock = (num, title, html) => `<section class="ai-pf-sec"><div class="ai-pf-sechead"><span class="ai-pf-num">${num}</span><span>${title}</span></div><div class="ai-pf-secbody">${html}</div></section>`;

    // v18: resolve a real topic id even when _aiTopicId() returns '' (V6 sections carry no topic_id)
    let _v18tid = _v15tid;
    // the engine's native form is '<sid>:u<N>:t<idx>' but every lookup table (V6/V17/V18)
    // uses '<sid>:u<N>:<idx>'. Normalise it, and resolve by title when it is still unusable.
    if (_v18tid && /^([a-z]{2}\d{3}):u(\d+):t(\d+)$/.test(String(_v18tid))) {
      _v18tid = String(_v18tid).replace(/:t(\d+)$/, ':$1');
    }
    if (!_v18tid || !/^[a-z]{2}\d{3}:u\d+:\d+$/.test(String(_v18tid))) {
      try {
        const _sidCand = (subj && (subj.id || subj.sid || subj.code || subj.subject_id)) || (entry && entry.scope) || '';
        _v18tid = (window.v18ResolveTid ? window.v18ResolveTid(topicName, _sidCand, uKey) : '') || _v15tid;
        // last resort: let the resolver search ALL subjects (topic titles are globally unique enough)
        if (!/^[a-z]{2}\d{3}:u\d+:\d+$/.test(String(_v18tid))) {
          _v18tid = (window.v18ResolveTid ? window.v18ResolveTid(topicName, '', '') : '') || _v15tid;
        }
      } catch (_) {}
    }
    // v17: prescribed-textbook grounding panel (real C-24 book list for this course+unit)
    let v17Books = '';
    try { if (typeof window.v17BooksHtml === 'function') v17Books = window.v17BooksHtml(_v18tid) || ''; } catch (_) {}
    // v17: real SBTET model-paper questions for this unit
    let v17Papers = '';
    try { if (typeof window.v17PapersHtml === 'function') v17Papers = window.v17PapersHtml(_v18tid) || ''; } catch (_) {}

    // v18: deep textbook-style explanation + procedure flowchart for every topic
    let v18Deep = '', v18Flow = '';
    // v18: some V8 deep lessons carry no `body`, which used to collapse the explainer.
    // Fall back to the chapter body, the hook, then the matched hit snippets.
    const _v18body = (primarySec && primarySec.body)
      || (ch && ch.body)
      || (primarySec && primarySec.hook)
      || ((entry.hits || []).map(h => (h.body || h.snippet || '')).join(' ').slice(0, 2600))
      || (topicName + ' is a syllabus topic covered under ' + ((subj && (subj.name || subj.title)) || 'this subject') + '.');
    const _v18formula = (primarySec && primarySec.formula) || (ch && ch.formula) || '';
    const _v18table = (primarySec && primarySec.table) || (ch && ch.table) || null;
    const _v18example = (primarySec && primarySec.example) || (ch && ch.example) || '';
    const _v18tip = (primarySec && primarySec.tip) || (ch && ch.tip) || '';
    try {
      if (typeof window.v18Explain === 'function') {
        v18Deep = '<div class="v18-chapter"><div class="v18-sec v18-sec-lead"><div class="v18-sec-h"><span class="v18-n">📖</span><span>Deep Textbook Explanation</span></div><div class="v18-what"><p class="v18-p">Textbook chapter for <strong>' + String(topicName || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;') + '</strong> — built from the prescribed reference books, in the order a textbook teaches it.</p></div></div>' + window.v18Explain({
          title: topicName,
          unit: (unit && (unit.title || unit.name)) || unitKey || '',
          subject: (subj && (subj.name || subj.title)) || '',
          body: _v18body,
          hook: primarySec && primarySec.hook || '',
          why: primarySec && primarySec.why || '',
          formula: _v18formula,
          table: _v18table,
          example: _v18example,
          tip: _v18tip,
          slos: (primarySec && primarySec.slos) || (ch && ch.slos) || []
        }) + '</div>';
      }
    } catch (_) {}
    try {
      if (typeof window.v18Flowchart === 'function') {
        v18Flow = window.v18Flowchart({
          title: topicName,
          formula: _v18formula,
          table: _v18table,
          steps: (primarySec && primarySec.steps) || (ch && ch.steps) || null
        });
      }
    } catch (_) {}

    // ===== v21: the theory layer is gone; the circuit lab replaces it =====
    let v21Page = '';
    try {
      if (typeof window.V21_TOPIC === 'function') {
        v21Page = window.V21_TOPIC({
          sid: (subj && (subj.id || subj.sid)) || String(_v18tid || '').split(':')[0] || '',
          title: topicName,
          unitName: (unit && (unit.title || unit.name)) || unitKey || '',
          subject: (subj && (subj.name || subj.title)) || '',
          body: String((typeof sec !== 'undefined' && sec && sec.body) || ''),
          relation: String((typeof allFormulas !== 'undefined' && allFormulas && allFormulas[0] && allFormulas[0].f) || (primarySec && primarySec.formula) || ''),
          quick: String((typeof primarySec !== 'undefined' && primarySec && (primarySec.quick || primarySec.hook)) || ''),
        }) || '';
      }
    } catch (_) { v21Page = ''; }

    const part1Html = (primarySec && primarySec.body ? `<div class="ai-pf-body">${_aiMath(primarySec.body)}</div>` : '') + (primarySec && primarySec.formula ? `<div class="v8-math-display" style="margin:8px 0">${_aiMath(primarySec.formula)}</div>` : '') + (v21Page || '');

    // ---- PART 2: QUICK REVISION EXPLANATION (Separate, Concise, 9 Required Elements!) ----
    const defsHtml = terms.length
      ? `<ul class="ai-pf-ul">${terms.slice(0, 5).map(t => `<li><strong>${_aiEsc(t.term)}:</strong> ${_aiMath(t.def)}</li>`).join('')}</ul>`
      : `<p class="ai-pf-p"><strong>${_aiEsc(topicName)}:</strong> ${_aiMath(primarySec.quick || '')}</p>`;

    const keyConceptsHtml = `<ul class="ai-pf-ul">
      <li><strong>${_aiEsc(primarySec.title)}:</strong> ${_aiMath(primarySec.quick || '')}</li>
      ${siblingSecs.slice(0, 4).map(s => `<li><strong>${_aiEsc(s.title)}:</strong> ${_aiMath(s.quick || '')}</li>`).join('')}
    </ul>`;

    const formulasHtml = allFormulas.length
      ? `<div class="ai-pf-fgrid">${allFormulas.map(fi => `<div class="ai-pf-fchip"><small>${_aiEsc(fi.t)}</small><div>${_aiMath(fi.f)}</div></div>`).join('')}</div>`
      : `<p class="ai-pf-p muted">No symbolic formula — focus on definitions, structure & rules.</p>`;

    const specsHtml = specs.length
      ? `<ul class="ai-pf-ul">${specs.map(sp => `<li>${_aiEsc(sp)}</li>`).join('')}</ul>`
      : `<p class="ai-pf-p muted">Official C-24 Weightage: ${unit.periods || 12} Periods · Reference: <em>${_aiEsc(refFirst)}</em>.</p>`;

    const revDiagHtml = hasSvg
      ? `<p class="ai-pf-p">Key sketch to recall: <strong>${_aiEsc(_aiExtractSvgParts(BOOK_SVGS[ch.svg]).aria)}</strong> — label: ${_aiExtractSvgParts(BOOK_SVGS[ch.svg]).labels.slice(0, 6).map(l => `<code>${_aiEsc(l)}</code>`).join(', ')}.</p>`
      : (know && know.ascii ? `<pre class="ai-pf-diagram compact">${_aiEsc(know.ascii)}</pre>` : `<p class="ai-pf-p muted">Sketch the Input → Principle → Output block diagram with labeled arrows.</p>`);

    const compTblHtml = refTable
      ? _aiRenderTableHtml(refTable)
      : `<p class="ai-pf-p muted">No separate comparison table for this topic — see Key Concepts above.</p>`;

    const shortExpHtml = `<p class="ai-pf-p">${_aiMath(primarySec.quick || '')} ${deep && deep.app ? _aiEsc(String(deep.app).replace(/\*\*/g,'').slice(0, 150)) + (String(deep.app).length > 150 ? '…' : '') : ''}</p>`;

    const tricksList = [];
    if (know && know.trick) tricksList.push(know.trick);
    if (primarySec.tip) tricksList.push(primarySec.tip);
    if (deep && deep.trap && tricksList.length < 3) tricksList.push(deep.trap);
    const tricksHtml = tricksList.length
      ? `<ul class="ai-pf-ul">${tricksList.map(tr => `<li>${_aiMath(tr).replace(/\*\*([^*]+)\*\*/g,'<strong>$1</strong>')}</li>`).join('')}</ul>`
      : `<p class="ai-pf-p">Anchor one key formula + one real-world device per topic to reconstruct explanations rapidly.</p>`;

    const pracQas = (ch.qa || []).slice(0, 4);
    const pracHtml = pracQas.length
      ? `<ol class="ai-pf-ol">${pracQas.map(qa => `<li><strong>${_aiEsc(qa.q || qa.question || '')}</strong><details class="ai-pf-reveal"><summary>Show Answer ▾</summary><div>${_aiMath(qa.a || qa.answer || '')}</div></details></li>`).join('')}</ol>`
      : ((ch.cards || []).length
        ? `<ol class="ai-pf-ol">${ch.cards.slice(0, 3).map(c => `<li><strong>${_aiEsc(c.q || c.front || '')}</strong><details class="ai-pf-reveal"><summary>Show Answer ▾</summary><div>${_aiMath(c.a || c.back || '')}</div></details></li>`).join('')}</ol>`
        : `<p class="ai-pf-p muted">Open the unit Flashcards or Quiz inside Study Book for active recall drills.</p>`);

    const revItem = (lbl, html) => `<div class="ai-pf-rbox"><div class="ai-pf-rtitle">${lbl}</div>${html}</div>`;
    const part2Html = '';

    const headerBar = `<div class="ai-pf-meta">
      <span class="t4-pill c24">${_aiEsc(subj.code)} · ${_aiEsc(uKey.toUpperCase())}</span>
      <span class="ai-pf-title">${_aiEsc(topicName)}</span>
      <button type="button" class="t4-btn sm" data-on-click="closeAiDrawer();selectBookUnit('${_aiEsc(subj.id)}',${uIdx})">Open Unit in Book →</button>
    </div>`;

    return headerBar + _aiWrapTwoParts(eid, vm, `${subj.code} · ${uKey.toUpperCase()}`, part1Html, part2Html);
  };


  window.__sbtetResolveMeta = _aiResolveBestTopic;
  window.aiBuildRichContext = function(q, hits) {
    const resolved = _aiResolveBestTopic({ q, hits });
    const parts = [];
    if (resolved) {
      const { subj, unit, uKey, ch, primarySec, deep, curMeta } = resolved;
      const _uMeta = curMeta && Array.isArray(curMeta.units) ? curMeta.units[resolved.uIdx || 0] : null;
      parts.push(`[OFFICIAL SBTET SYLLABUS RECORD] ${subj.code} — ${subj.name} | ${(_uMeta && _uMeta[1]) || unit.title} (${uKey.toUpperCase()}${_uMeta && _uMeta[4] ? ' · ' + _uMeta[4] : ''})`);
      parts.push(`Exact SBTET Topic Name: ${primarySec.title}`);
      if ((_uMeta && _uMeta[5]) || unit.topics) parts.push(`Listed Official Syllabus Topics: ${(_uMeta && _uMeta[5]) || unit.topics}`);
      if (ch.hook) parts.push(`Why It Matters: ${ch.hook}`);
      if (primarySec.body) parts.push(`Official Explanation: ${primarySec.body}`);
      if (primarySec.formula) parts.push(`Formula: ${primarySec.formula}`);
      if (primarySec.example) parts.push(`Worked Example: ${primarySec.example}`);
      if (primarySec.table) parts.push(`Table (${(primarySec.table.headers||[]).join(' | ')}): ${(primarySec.table.rows||[]).map(r=>r.join(' | ')).join(' ; ')}`);
      if (primarySec.code) parts.push(`Code:\n${primarySec.code}`);
      if (primarySec.tip) parts.push(`Common Mistake / Tip: ${primarySec.tip}`);
      if (deep && deep.mech) parts.push(`Working Mechanism: ${deep.mech}`);
      if (deep && deep.deriv) parts.push(`Derivation: ${deep.deriv}`);
      if (deep && deep.app) parts.push(`Practical Applications: ${deep.app}`);
      if (deep && deep.trap) parts.push(`Misconception: ${deep.trap}`);
      if (curMeta && curMeta.refs && curMeta.refs.length) parts.push(`Official Ref Book: ${curMeta.refs[0]}`);
    }
    (hits || []).slice(0, 4).forEach(h => {
      parts.push(`[${h.badge || 'NOTE'}] ${h.title}: ${h.body || h.snippet} ${h.formula ? 'Formula: ' + h.formula : ''}`);
    });
    return parts.join('\n').slice(0, 6000);
  };


/* ===== V8 PUBLICATION-GRADE LABELLED VECTOR SVGs + ONLINE WIKIMEDIA REFERENCES ===== */
(function(){
  const WIKI = {
    '8085_arch': {
      url: 'https://commons.wikimedia.org/wiki/Special:FilePath/Intel_8085_arch.svg?width=900',
      page: 'https://commons.wikimedia.org/wiki/File:Intel_8085_arch.svg',
      credit: 'Wikimedia Commons · Intel 8085 arch.svg (CC BY-SA 3.0)'
    },
    '8051_arch': {
      url: 'https://commons.wikimedia.org/wiki/Special:FilePath/Intel_8051_arch.svg?width=900',
      page: 'https://commons.wikimedia.org/wiki/File:Intel_8051_arch.svg',
      credit: 'Wikimedia Commons · Intel 8051 arch.svg (CC BY-SA 3.0)'
    },
    '555_block': {
      url: 'https://commons.wikimedia.org/wiki/Special:FilePath/NE555_Bloc_Diagram.svg?width=900',
      page: 'https://commons.wikimedia.org/wiki/File:NE555_Bloc_Diagram.svg',
      credit: 'Wikimedia Commons · NE555 Bloc Diagram.svg (Public domain)'
    },
    '555_circuit': {
      url: 'https://commons.wikimedia.org/wiki/Special:FilePath/NE555_Internal_Circuit.svg?width=900',
      page: 'https://commons.wikimedia.org/wiki/File:NE555_Internal_Circuit.svg',
      credit: 'Wikimedia Commons · NE555 Internal Circuit.svg (CC BY 3.0)'
    }
  };

  const SVGS = {
    // 1. Basic Microprocessor System (CPU + RAM + ROM + I/O + 3 Buses)
    mp_system: `<svg viewBox="0 0 680 230" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Basic Microprocessor System Block Diagram">
      <rect width="680" height="230" rx="12" fill="#f8fafc"/>
      <text x="340" y="24" text-anchor="middle" font-size="13" font-weight="800" fill="#0f172a">Basic Microprocessor System (External Components Connected via System Buses)</text>
      <!-- CPU -->
      <rect x="34" y="54" width="128" height="106" rx="10" fill="#dbeafe" stroke="#2563eb" stroke-width="2.2"/>
      <text x="98" y="92" text-anchor="middle" font-size="15" font-weight="900" fill="#1e3a8a">CPU / μP</text>
      <text x="98" y="110" text-anchor="middle" font-size="10.5" fill="#1e40af">(e.g. Intel 8085)</text>
      <text x="98" y="130" text-anchor="middle" font-size="9.5" fill="#334155">ALU + Registers</text>
      <text x="98" y="143" text-anchor="middle" font-size="9.5" fill="#334155">+ Control Unit</text>
      <!-- System Buses -->
      <rect x="190" y="66" width="212" height="18" rx="4" fill="#2563eb"/>
      <text x="296" y="79" text-anchor="middle" font-size="10" font-weight="700" fill="#fff">Address Bus (A0–A15) → Unidirectional</text>
      <rect x="190" y="98" width="212" height="18" rx="4" fill="#059669"/>
      <text x="296" y="111" text-anchor="middle" font-size="10" font-weight="700" fill="#fff">↔ Data Bus (D0–D7) Bidirectional ↔</text>
      <rect x="190" y="130" width="212" height="18" rx="4" fill="#d97706"/>
      <text x="296" y="143" text-anchor="middle" font-size="10" font-weight="700" fill="#fff">Control Bus (RD, WR, IO/M, ALE)</text>
      <!-- Links CPU to buses -->
      <line x1="162" y1="75" x2="190" y2="75" stroke="#2563eb" stroke-width="2.5"/>
      <line x1="162" y1="107" x2="190" y2="107" stroke="#059669" stroke-width="2.5"/>
      <line x1="162" y1="139" x2="190" y2="139" stroke="#d97706" stroke-width="2.5"/>
      <!-- Right blocks -->
      <line x1="402" y1="75" x2="430" y2="75" stroke="#2563eb" stroke-width="2"/>
      <line x1="402" y1="107" x2="430" y2="107" stroke="#059669" stroke-width="2"/>
      <line x1="402" y1="139" x2="430" y2="139" stroke="#d97706" stroke-width="2"/>
      <line x1="430" y1="54" x2="430" y2="178" stroke="#475569" stroke-width="2.5"/>
      <line x1="430" y1="62" x2="452" y2="62" stroke="#475569" stroke-width="2"/>
      <rect x="452" y="42" width="196" height="38" rx="7" fill="#dcfce7" stroke="#059669" stroke-width="1.8"/>
      <text x="550" y="59" text-anchor="middle" font-size="12" font-weight="800" fill="#065f46">RAM (Temporary Data)</text>
      <text x="550" y="72" text-anchor="middle" font-size="9.5" fill="#047857">Volatile read/write memory</text>
      <line x1="430" y1="108" x2="452" y2="108" stroke="#475569" stroke-width="2"/>
      <rect x="452" y="88" width="196" height="38" rx="7" fill="#fef3c7" stroke="#d97706" stroke-width="1.8"/>
      <text x="550" y="105" text-anchor="middle" font-size="12" font-weight="800" fill="#92400e">ROM / EPROM (Program)</text>
      <text x="550" y="118" text-anchor="middle" font-size="9.5" fill="#b45309">Permanent stored instructions</text>
      <line x1="430" y1="158" x2="452" y2="158" stroke="#475569" stroke-width="2"/>
      <rect x="452" y="136" width="93" height="44" rx="7" fill="#ede9fe" stroke="#7c3aed" stroke-width="1.8"/>
      <text x="498" y="156" text-anchor="middle" font-size="11.5" font-weight="800" fill="#5b21b6">Input</text>
      <text x="498" y="170" text-anchor="middle" font-size="9" fill="#6d28d9">Keys / Sensors</text>
      <rect x="555" y="136" width="93" height="44" rx="7" fill="#fce7f3" stroke="#db2777" stroke-width="1.8"/>
      <text x="601" y="156" text-anchor="middle" font-size="11.5" font-weight="800" fill="#9d174d">Output</text>
      <text x="601" y="170" text-anchor="middle" font-size="9" fill="#be185d">LED / LCD</text>
      <text x="340" y="210" text-anchor="middle" font-size="10.5" fill="#475569">Separate ICs wired on a PCB — Clock crystal &amp; +5 V supply drive the CPU.</text>
    </svg>`,

    // 2. Mini card: Microprocessor (8085)
    card_mp: `<svg viewBox="0 0 280 120" xmlns="http://www.w3.org/2000/svg" aria-label="Microprocessor chip diagram">
      <rect width="280" height="120" rx="8" fill="#eff6ff"/>
      <rect x="16" y="28" width="92" height="64" rx="8" fill="#1e293b" stroke="#2563eb" stroke-width="2"/>
      <text x="62" y="57" text-anchor="middle" font-size="13" font-weight="900" fill="#93c5fd">CPU ONLY</text>
      <text x="62" y="73" text-anchor="middle" font-size="9.5" fill="#cbd5e1">Single IC (8085)</text>
      <line x1="108" y1="60" x2="140" y2="60" stroke="#2563eb" stroke-width="2" stroke-dasharray="4 2"/>
      <text x="124" y="51" text-anchor="middle" font-size="8" font-weight="700" fill="#1d4ed8">PCB</text>
      <rect x="142" y="14" width="56" height="26" rx="5" fill="#dcfce7" stroke="#059669"/>
      <text x="170" y="31" text-anchor="middle" font-size="10" font-weight="800" fill="#065f46">RAM</text>
      <rect x="208" y="14" width="56" height="26" rx="5" fill="#fef3c7" stroke="#d97706"/>
      <text x="236" y="31" text-anchor="middle" font-size="10" font-weight="800" fill="#92400e">ROM</text>
      <rect x="142" y="48" width="56" height="26" rx="5" fill="#ede9fe" stroke="#7c3aed"/>
      <text x="170" y="65" text-anchor="middle" font-size="10" font-weight="800" fill="#5b21b6">I/O IC</text>
      <rect x="208" y="48" width="56" height="26" rx="5" fill="#fee2e2" stroke="#dc2626"/>
      <text x="236" y="65" text-anchor="middle" font-size="10" font-weight="800" fill="#991b1b">Timer</text>
      <rect x="142" y="82" width="122" height="22" rx="5" fill="#e2e8f0" stroke="#64748b"/>
      <text x="203" y="97" text-anchor="middle" font-size="9.5" font-weight="700" fill="#334155">External Chips</text>
    </svg>`,

    // 3. Mini card: Microcontroller (8051)
    card_mc: `<svg viewBox="0 0 280 120" xmlns="http://www.w3.org/2000/svg" aria-label="Microcontroller chip diagram">
      <rect width="280" height="120" rx="8" fill="#f0fdfa"/>
      <rect x="18" y="12" width="244" height="96" rx="10" fill="#1e293b" stroke="#0f766e" stroke-width="2.5"/>
      <text x="140" y="29" text-anchor="middle" font-size="10" font-weight="800" fill="#5eead4">ALL INSIDE ONE SINGLE IC (Intel 8051)</text>
      <rect x="30" y="38" width="76" height="58" rx="6" fill="#2563eb"/>
      <text x="68" y="65" text-anchor="middle" font-size="12" font-weight="900" fill="#fff">CPU</text>
      <text x="68" y="80" text-anchor="middle" font-size="9" fill="#dbeafe">8-bit Core</text>
      <rect x="116" y="38" width="64" height="26" rx="5" fill="#059669"/>
      <text x="148" y="55" text-anchor="middle" font-size="9.5" font-weight="800" fill="#fff">RAM 128B</text>
      <rect x="186" y="38" width="64" height="26" rx="5" fill="#d97706"/>
      <text x="218" y="55" text-anchor="middle" font-size="9.5" font-weight="800" fill="#fff">ROM 4KB</text>
      <rect x="116" y="70" width="64" height="26" rx="5" fill="#7c3aed"/>
      <text x="148" y="87" text-anchor="middle" font-size="9.5" font-weight="800" fill="#fff">4 I/O Ports</text>
      <rect x="186" y="70" width="64" height="26" rx="5" fill="#db2777"/>
      <text x="218" y="87" text-anchor="middle" font-size="9" font-weight="800" fill="#fff">Timers+UART</text>
    </svg>`,

    // 4. Intel 8085 40-Pin DIP Package Overview
    dip_8085: `<svg viewBox="0 0 640 205" xmlns="http://www.w3.org/2000/svg" aria-label="Intel 8085 40-Pin DIP Overview">
      <rect width="640" height="205" rx="12" fill="#f8fafc"/>
      <text x="320" y="23" text-anchor="middle" font-size="13" font-weight="800" fill="#0f172a">Intel 8085A — 40-Pin DIP Package &amp; Key Signal Groups</text>
      <!-- Chip body -->
      <rect x="215" y="42" width="210" height="140" rx="10" fill="#1e293b" stroke="#0f172a" stroke-width="2.2"/>
      <path d="M 300 42 A 20 20 0 0 0 340 42" fill="#0f172a"/>
      <text x="320" y="96" text-anchor="middle" font-size="18" font-weight="900" fill="#f8fafc" font-family="monospace">INTEL 8085A</text>
      <text x="320" y="116" text-anchor="middle" font-size="10.5" fill="#93c5fd">8-bit NMOS · +5 V Supply</text>
      <text x="320" y="133" text-anchor="middle" font-size="10" fill="#cbd5e1">3.0 MHz Clock (6 MHz XTAL)</text>
      <text x="320" y="150" text-anchor="middle" font-size="9.5" fill="#5eead4">64 KB Memory · 256 I/O Ports</text>
      <!-- Left labels -->
      <rect x="22" y="46" width="166" height="24" rx="5" fill="#dbeafe" stroke="#2563eb"/>
      <text x="105" y="62" text-anchor="middle" font-size="10" font-weight="700" fill="#1e3a8a">X1, X2 (Pins 1–2) Crystal</text>
      <line x1="188" y1="58" x2="215" y2="58" stroke="#2563eb" stroke-width="2"/>
      <rect x="22" y="76" width="166" height="24" rx="5" fill="#fee2e2" stroke="#dc2626"/>
      <text x="105" y="92" text-anchor="middle" font-size="10" font-weight="700" fill="#991b1b">TRAP, RST 7.5–5.5, INTR</text>
      <line x1="188" y1="88" x2="215" y2="88" stroke="#dc2626" stroke-width="2"/>
      <rect x="22" y="106" width="166" height="24" rx="5" fill="#dcfce7" stroke="#059669"/>
      <text x="105" y="122" text-anchor="middle" font-size="10" font-weight="700" fill="#065f46">AD0–AD7 (Pins 12–19) Mux</text>
      <line x1="188" y1="118" x2="215" y2="118" stroke="#059669" stroke-width="2"/>
      <rect x="22" y="136" width="166" height="24" rx="5" fill="#ede9fe" stroke="#7c3aed"/>
      <text x="105" y="152" text-anchor="middle" font-size="10" font-weight="700" fill="#5b21b6">SID, SOD (Serial I/O) · VSS</text>
      <line x1="188" y1="148" x2="215" y2="148" stroke="#7c3aed" stroke-width="2"/>
      <!-- Right labels -->
      <rect x="452" y="46" width="166" height="24" rx="5" fill="#fef3c7" stroke="#d97706"/>
      <text x="535" y="62" text-anchor="middle" font-size="10" font-weight="700" fill="#92400e">VCC +5V (Pin 40) · RESET</text>
      <line x1="425" y1="58" x2="452" y2="58" stroke="#d97706" stroke-width="2"/>
      <rect x="452" y="76" width="166" height="24" rx="5" fill="#fce7f3" stroke="#db2777"/>
      <text x="535" y="92" text-anchor="middle" font-size="10" font-weight="700" fill="#9d174d">HOLD, HLDA (DMA Ctrl)</text>
      <line x1="425" y1="88" x2="452" y2="88" stroke="#db2777" stroke-width="2"/>
      <rect x="452" y="106" width="166" height="24" rx="5" fill="#fef3c7" stroke="#d97706"/>
      <text x="535" y="122" text-anchor="middle" font-size="10" font-weight="700" fill="#92400e">ALE, RD̅, WR̅, IO/M̅, S0, S1</text>
      <line x1="425" y1="118" x2="452" y2="118" stroke="#d97706" stroke-width="2"/>
      <rect x="452" y="136" width="166" height="24" rx="5" fill="#dbeafe" stroke="#2563eb"/>
      <text x="535" y="152" text-anchor="middle" font-size="10" font-weight="700" fill="#1e3a8a">A8–A15 (Pins 21–28) High</text>
      <line x1="425" y1="148" x2="452" y2="148" stroke="#2563eb" stroke-width="2"/>
      <text x="320" y="196" text-anchor="middle" font-size="10" fill="#475569">Pin 20 = GND (VSS) · Pin 40 = +5 V (VCC) · Pin 30 = ALE (Address Latch Enable)</text>
    </svg>`,

    // 5. Full Labelled Intel 8085 Internal Architecture Block Diagram
    arch_8085: `<svg viewBox="0 0 700 375" xmlns="http://www.w3.org/2000/svg" aria-label="Intel 8085 Internal Architecture Block Diagram">
      <rect width="700" height="375" rx="12" fill="#f8fafc"/>
      <text x="350" y="23" text-anchor="middle" font-size="13.5" font-weight="900" fill="#0f172a">Internal Architecture of Intel 8085 Microprocessor</text>
      <!-- Top Control Bars -->
      <rect x="28" y="38" width="275" height="36" rx="7" fill="#fee2e2" stroke="#dc2626" stroke-width="1.6"/>
      <text x="165" y="54" text-anchor="middle" font-size="11" font-weight="800" fill="#991b1b">Interrupt Control</text>
      <text x="165" y="67" text-anchor="middle" font-size="9" fill="#7f1d1d">INTR · RST 5.5 · RST 6.5 · RST 7.5 · TRAP → INTA̅</text>
      <rect x="330" y="38" width="215" height="36" rx="7" fill="#ede9fe" stroke="#7c3aed" stroke-width="1.6"/>
      <text x="437" y="54" text-anchor="middle" font-size="11" font-weight="800" fill="#5b21b6">Serial I/O Control</text>
      <text x="437" y="67" text-anchor="middle" font-size="9" fill="#6d28d9">SID (Serial Input) · SOD (Serial Output)</text>
      <!-- 8-bit Internal Data Bus -->
      <rect x="24" y="88" width="652" height="22" rx="5" fill="#0f766e"/>
      <text x="350" y="103" text-anchor="middle" font-size="11" font-weight="800" fill="#ffffff">◄══════ 8-BIT INTERNAL DATA BUS ══════►</text>
      <line x1="165" y1="74" x2="165" y2="88" stroke="#dc2626" stroke-width="2"/>
      <line x1="437" y1="74" x2="437" y2="88" stroke="#7c3aed" stroke-width="2"/>
      <!-- Left side: Accumulator, Temp Reg, Flag, ALU -->
      <rect x="30" y="130" width="90" height="44" rx="7" fill="#dbeafe" stroke="#2563eb" stroke-width="1.8"/>
      <text x="75" y="149" text-anchor="middle" font-size="11" font-weight="800" fill="#1e3a8a">Accumulator</text>
      <text x="75" y="164" text-anchor="middle" font-size="9.5" fill="#1d4ed8">Reg A (8-bit)</text>
      <rect x="132" y="130" width="84" height="44" rx="7" fill="#e0f2fe" stroke="#0284c7" stroke-width="1.6"/>
      <text x="174" y="149" text-anchor="middle" font-size="10.5" font-weight="800" fill="#075985">Temp Reg</text>
      <text x="174" y="164" text-anchor="middle" font-size="9" fill="#0369a1">(8-bit)</text>
      <rect x="228" y="130" width="112" height="44" rx="7" fill="#fef3c7" stroke="#d97706" stroke-width="1.8"/>
      <text x="284" y="148" text-anchor="middle" font-size="10.5" font-weight="800" fill="#92400e">Flag Register (5)</text>
      <text x="284" y="163" text-anchor="middle" font-size="9.5" font-weight="700" fill="#b45309">S · Z · AC · P · CY</text>
      <!-- ALU -->
      <polygon points="56,196 196,196 168,248 84,248" fill="#2563eb" stroke="#1e3a8a" stroke-width="2"/>
      <text x="126" y="221" text-anchor="middle" font-size="14" font-weight="900" fill="#fff">ALU</text>
      <text x="126" y="236" text-anchor="middle" font-size="8.8" fill="#dbeafe">8-bit Arith / Logic</text>
      <line x1="75" y1="110" x2="75" y2="130" stroke="#2563eb" stroke-width="2"/>
      <line x1="174" y1="110" x2="174" y2="130" stroke="#0284c7" stroke-width="2"/>
      <line x1="284" y1="110" x2="284" y2="130" stroke="#d97706" stroke-width="2"/>
      <line x1="88" y1="174" x2="88" y2="196" stroke="#1e3a8a" stroke-width="2"/>
      <line x1="164" y1="174" x2="164" y2="196" stroke="#1e3a8a" stroke-width="2"/>
      <path d="M 182 222 L 284 222 L 284 174" fill="none" stroke="#d97706" stroke-width="1.8"/>
      <!-- Center: Instruction Reg & Decoder -->
      <rect x="356" y="130" width="112" height="44" rx="7" fill="#fce7f3" stroke="#db2777" stroke-width="1.6"/>
      <text x="412" y="149" text-anchor="middle" font-size="10" font-weight="800" fill="#9d174d">Instruction Reg</text>
      <text x="412" y="163" text-anchor="middle" font-size="9" fill="#be185d">IR (8-bit Opcode)</text>
      <line x1="412" y1="110" x2="412" y2="130" stroke="#db2777" stroke-width="2"/>
      <rect x="356" y="190" width="112" height="42" rx="7" fill="#f3e8ff" stroke="#7c3aed" stroke-width="1.6"/>
      <text x="412" y="208" text-anchor="middle" font-size="10" font-weight="800" fill="#5b21b6">Instruction</text>
      <text x="412" y="222" text-anchor="middle" font-size="9.5" fill="#6d28d9">Decoder &amp; Encode</text>
      <line x1="412" y1="174" x2="412" y2="190" stroke="#7c3aed" stroke-width="2"/>
      <!-- Timing & Control Unit -->
      <rect x="30" y="274" width="438" height="48" rx="8" fill="#1e293b" stroke="#0f172a" stroke-width="2"/>
      <text x="249" y="294" text-anchor="middle" font-size="12" font-weight="800" fill="#f8fafc">Timing &amp; Control Unit (CU)</text>
      <text x="249" y="311" text-anchor="middle" font-size="9.3" fill="#93c5fd">CLK · ALE · RD̅ · WR̅ · IO/M̅ · S0, S1 · READY · HOLD/HLDA · RESET</text>
      <line x1="412" y1="232" x2="412" y2="274" stroke="#7c3aed" stroke-width="2"/>
      <!-- Right side: Register Array -->
      <rect x="490" y="126" width="184" height="148" rx="8" fill="#dcfce7" stroke="#059669" stroke-width="1.8"/>
      <text x="582" y="143" text-anchor="middle" font-size="11" font-weight="800" fill="#065f46">Register Array</text>
      <line x1="582" y1="110" x2="582" y2="126" stroke="#059669" stroke-width="2"/>
      <!-- Pairs -->
      <rect x="502" y="150" width="76" height="20" rx="3" fill="#fff" stroke="#059669"/>
      <text x="540" y="164" text-anchor="middle" font-size="9.5" font-weight="700" fill="#0f172a">B (8)</text>
      <rect x="586" y="150" width="76" height="20" rx="3" fill="#fff" stroke="#059669"/>
      <text x="624" y="164" text-anchor="middle" font-size="9.5" font-weight="700" fill="#0f172a">C (8)</text>
      <rect x="502" y="174" width="76" height="20" rx="3" fill="#fff" stroke="#059669"/>
      <text x="540" y="188" text-anchor="middle" font-size="9.5" font-weight="700" fill="#0f172a">D (8)</text>
      <rect x="586" y="174" width="76" height="20" rx="3" fill="#fff" stroke="#059669"/>
      <text x="624" y="188" text-anchor="middle" font-size="9.5" font-weight="700" fill="#0f172a">E (8)</text>
      <rect x="502" y="198" width="76" height="20" rx="3" fill="#fff" stroke="#059669"/>
      <text x="540" y="212" text-anchor="middle" font-size="9.5" font-weight="700" fill="#0f172a">H (8)</text>
      <rect x="586" y="198" width="76" height="20" rx="3" fill="#fff" stroke="#059669"/>
      <text x="624" y="212" text-anchor="middle" font-size="9.5" font-weight="700" fill="#0f172a">L (8)</text>
      <rect x="502" y="222" width="160" height="20" rx="3" fill="#bbf7d0" stroke="#047857"/>
      <text x="582" y="236" text-anchor="middle" font-size="9.5" font-weight="800" fill="#064e3b">Stack Pointer SP (16-bit)</text>
      <rect x="502" y="246" width="160" height="20" rx="3" fill="#bbf7d0" stroke="#047857"/>
      <text x="582" y="260" text-anchor="middle" font-size="9.5" font-weight="800" fill="#064e3b">Program Counter PC (16-bit)</text>
      <!-- Address & Data Buffers -->
      <rect x="490" y="288" width="88" height="34" rx="6" fill="#2563eb"/>
      <text x="534" y="304" text-anchor="middle" font-size="9.5" font-weight="800" fill="#fff">Addr Buffer</text>
      <text x="534" y="316" text-anchor="middle" font-size="8.5" fill="#dbeafe">A8–A15 ↓</text>
      <rect x="586" y="288" width="88" height="34" rx="6" fill="#059669"/>
      <text x="630" y="304" text-anchor="middle" font-size="9.5" font-weight="800" fill="#fff">Addr/Data</text>
      <text x="630" y="316" text-anchor="middle" font-size="8.5" fill="#d1fae5">AD0–AD7 ↕</text>
      <line x1="534" y1="274" x2="534" y2="288" stroke="#2563eb" stroke-width="2"/>
      <line x1="630" y1="274" x2="630" y2="288" stroke="#059669" stroke-width="2"/>
      <!-- Bottom Bus Arrows -->
      <line x1="534" y1="322" x2="534" y2="348" stroke="#2563eb" stroke-width="3"/>
      <text x="534" y="362" text-anchor="middle" font-size="10" font-weight="800" fill="#1d4ed8">High Address Bus</text>
      <line x1="630" y1="322" x2="630" y2="348" stroke="#059669" stroke-width="3"/>
      <text x="630" y="362" text-anchor="middle" font-size="10" font-weight="800" fill="#047857">Mux AD0–AD7 Bus</text>
      <text x="249" y="352" text-anchor="middle" font-size="10" fill="#475569">All internal transfers pass over the 8-bit internal data bus coordinated by the Control Unit.</text>
    </svg>`,

    // 6. ALE Demultiplexing (AD0-AD7 -> 74LS373 -> A0-A7 & D0-D7)
    ale_demux: `<svg viewBox="0 0 680 215" xmlns="http://www.w3.org/2000/svg" aria-label="8085 ALE Bus Demultiplexing Diagram">
      <rect width="680" height="215" rx="12" fill="#f8fafc"/>
      <text x="340" y="23" text-anchor="middle" font-size="13" font-weight="800" fill="#0f172a">Demultiplexing AD0–AD7 Using ALE &amp; 74LS373 External Latch</text>
      <!-- 8085 -->
      <rect x="28" y="48" width="124" height="122" rx="9" fill="#1e293b" stroke="#2563eb" stroke-width="2"/>
      <text x="90" y="88" text-anchor="middle" font-size="15" font-weight="900" fill="#fff">8085</text>
      <text x="90" y="106" text-anchor="middle" font-size="9.5" fill="#93c5fd">Microprocessor</text>
      <text x="142" y="69" text-anchor="end" font-size="9.5" font-weight="700" fill="#93c5fd">A8–A15</text>
      <text x="142" y="113" text-anchor="end" font-size="9.5" font-weight="700" fill="#fcd34d">ALE (30)</text>
      <text x="142" y="149" text-anchor="end" font-size="9.5" font-weight="700" fill="#6ee7b7">AD0–AD7</text>
      <!-- High address straight -->
      <line x1="152" y1="65" x2="620" y2="65" stroke="#2563eb" stroke-width="3"/>
      <text x="470" y="57" font-size="10.5" font-weight="800" fill="#1d4ed8">A8–A15 (Upper 8-bit Address → direct)</text>
      <!-- Latch 74LS373 -->
      <rect x="278" y="96" width="142" height="62" rx="8" fill="#fef3c7" stroke="#d97706" stroke-width="2"/>
      <text x="349" y="121" text-anchor="middle" font-size="12" font-weight="900" fill="#92400e">74LS373 Latch</text>
      <text x="349" y="137" text-anchor="middle" font-size="9.5" fill="#b45309">Octal D-Latch (8-bit)</text>
      <text x="349" y="150" text-anchor="middle" font-size="8.5" fill="#78350f">G = 1: Pass · G = 0: Hold</text>
      <!-- ALE to Latch G -->
      <path d="M 152 109 L 278 109" stroke="#d97706" stroke-width="2.5"/>
      <text x="215" y="102" text-anchor="middle" font-size="9.5" font-weight="800" fill="#b45309">ALE HIGH in T1</text>
      <!-- AD0-AD7 splits -->
      <line x1="152" y1="145" x2="278" y2="145" stroke="#059669" stroke-width="3"/>
      <circle cx="222" cy="145" r="4.5" fill="#059669"/>
      <!-- Latched A0-A7 out -->
      <line x1="420" y1="127" x2="620" y2="127" stroke="#2563eb" stroke-width="3"/>
      <text x="520" y="119" text-anchor="middle" font-size="10.5" font-weight="800" fill="#1d4ed8">A0–A7 (Held Lower Address)</text>
      <!-- Data bus bypass -->
      <path d="M 222 145 L 222 180 L 620 180" fill="none" stroke="#059669" stroke-width="3"/>
      <text x="520" y="173" text-anchor="middle" font-size="10.5" font-weight="800" fill="#047857">↔ D0–D7 (Data Bus in T2–T3)</text>
      <text x="340" y="203" text-anchor="middle" font-size="10" fill="#475569">T1: ALE pulses HIGH → latch captures A0–A7. T2–T3: ALE drops LOW → latch holds A0–A7 while AD0–AD7 carries data.</text>
    </svg>`,

    // 7. 8051 Harvard Architecture
    arch_8051: `<svg viewBox="0 0 680 270" xmlns="http://www.w3.org/2000/svg" aria-label="Intel 8051 Microcontroller Internal Architecture">
      <rect width="680" height="270" rx="12" fill="#f8fafc"/>
      <text x="340" y="23" text-anchor="middle" font-size="13.5" font-weight="900" fill="#0f172a">Intel 8051 Single-Chip Harvard Architecture (All Built-In)</text>
      <rect x="26" y="38" width="628" height="205" rx="12" fill="#f0fdfa" stroke="#0f766e" stroke-width="2" stroke-dasharray="6 3"/>
      <!-- Top row -->
      <rect x="44" y="54" width="118" height="50" rx="7" fill="#fee2e2" stroke="#dc2626" stroke-width="1.6"/>
      <text x="103" y="75" text-anchor="middle" font-size="10.5" font-weight="800" fill="#991b1b">Interrupt Ctrl</text>
      <text x="103" y="91" text-anchor="middle" font-size="8.8" fill="#7f1d1d">5 Sources (2 Ext, 3 Int)</text>
      <rect x="178" y="54" width="126" height="50" rx="7" fill="#fef3c7" stroke="#d97706" stroke-width="1.6"/>
      <text x="241" y="75" text-anchor="middle" font-size="10.5" font-weight="800" fill="#92400e">4 KB On-Chip ROM</text>
      <text x="241" y="91" text-anchor="middle" font-size="8.8" fill="#b45309">Program Memory (Code)</text>
      <rect x="320" y="54" width="126" height="50" rx="7" fill="#dcfce7" stroke="#059669" stroke-width="1.6"/>
      <text x="383" y="75" text-anchor="middle" font-size="10.5" font-weight="800" fill="#065f46">128 B On-Chip RAM</text>
      <text x="383" y="91" text-anchor="middle" font-size="8.8" fill="#047857">Data + 4 Reg Banks</text>
      <rect x="462" y="54" width="174" height="50" rx="7" fill="#ede9fe" stroke="#7c3aed" stroke-width="1.6"/>
      <text x="549" y="75" text-anchor="middle" font-size="10.5" font-weight="800" fill="#5b21b6">Timer 0 &amp; Timer 1</text>
      <text x="549" y="91" text-anchor="middle" font-size="8.8" fill="#6d28d9">Two 16-bit Timers/Counters</text>
      <!-- Center CPU & Bus -->
      <rect x="44" y="122" width="592" height="22" rx="5" fill="#0f766e"/>
      <text x="340" y="137" text-anchor="middle" font-size="10.5" font-weight="800" fill="#fff">◄══════ 8-BIT INTERNAL BUS + SEPARATE CODE / DATA ACCESS (HARVARD) ══════►</text>
      <!-- Bottom row -->
      <rect x="44" y="162" width="176" height="62" rx="8" fill="#2563eb" stroke="#1e3a8a" stroke-width="1.8"/>
      <text x="132" y="186" text-anchor="middle" font-size="13" font-weight="900" fill="#fff">8-Bit CPU Core</text>
      <text x="132" y="202" text-anchor="middle" font-size="9" fill="#dbeafe">ALU · A · B · PSW · SP · PC</text>
      <text x="132" y="215" text-anchor="middle" font-size="9" fill="#bfdbfe">DPTR (16-bit) · Boolean Bit Proc.</text>
      <rect x="236" y="162" width="118" height="62" rx="7" fill="#e0f2fe" stroke="#0284c7" stroke-width="1.6"/>
      <text x="295" y="187" text-anchor="middle" font-size="10.5" font-weight="800" fill="#075985">OSC &amp; Clock</text>
      <text x="295" y="203" text-anchor="middle" font-size="9" fill="#0369a1">11.0592 MHz XTAL</text>
      <text x="295" y="216" text-anchor="middle" font-size="8.5" fill="#0369a1">1 MC = 12 Clocks</text>
      <rect x="370" y="162" width="144" height="62" rx="7" fill="#fce7f3" stroke="#db2777" stroke-width="1.6"/>
      <text x="442" y="186" text-anchor="middle" font-size="10.5" font-weight="800" fill="#9d174d">4 Parallel I/O Ports</text>
      <text x="442" y="202" text-anchor="middle" font-size="9.5" font-weight="700" fill="#be185d">P0 · P1 · P2 · P3</text>
      <text x="442" y="215" text-anchor="middle" font-size="8.5" fill="#9d174d">32 Bidirectional Pins</text>
      <rect x="528" y="162" width="108" height="62" rx="7" fill="#ffedd5" stroke="#ea580c" stroke-width="1.6"/>
      <text x="582" y="186" text-anchor="middle" font-size="10.5" font-weight="800" fill="#9a3412">Full-Duplex</text>
      <text x="582" y="202" text-anchor="middle" font-size="10" font-weight="800" fill="#c2410c">UART Serial</text>
      <text x="582" y="215" text-anchor="middle" font-size="8.5" fill="#9a3412">TXD · RXD</text>
      <text x="340" y="259" text-anchor="middle" font-size="10" fill="#475569">Separate 64 KB external ROM (PSEN̅) + 64 KB external RAM (RD̅/WR̅) expandability.</text>
    </svg>`,

    // 8. 8051 Internal Port P0 Pull-up vs P1-P3
    ports_8051: `<svg viewBox="0 0 640 165" xmlns="http://www.w3.org/2000/svg" aria-label="8051 Port 0 Open Drain vs Port 1 Internal Pull-up">
      <rect width="640" height="165" rx="10" fill="#f8fafc"/>
      <text x="320" y="22" text-anchor="middle" font-size="12.5" font-weight="800" fill="#0f172a">Why Port 0 Needs External 10 kΩ Pull-Up Resistors (While P1, P2, P3 Do Not)</text>
      <rect x="26" y="38" width="280" height="106" rx="8" fill="#fef3c7" stroke="#d97706" stroke-width="1.6"/>
      <text x="166" y="57" text-anchor="middle" font-size="11.5" font-weight="800" fill="#92400e">Port 0 (Pins 32–39): Open-Drain</text>
      <rect x="46" y="72" width="84" height="32" rx="5" fill="#fff" stroke="#d97706"/>
      <text x="88" y="92" text-anchor="middle" font-size="9.5" font-weight="700" fill="#78350f">No internal R</text>
      <line x1="130" y1="88" x2="210" y2="88" stroke="#0f172a" stroke-width="2"/>
      <rect x="172" y="63" width="14" height="22" fill="#dc2626"/>
      <text x="202" y="72" font-size="8.5" font-weight="800" fill="#dc2626">+5V via 10kΩ</text>
      <circle cx="212" cy="88" r="5" fill="#d97706"/>
      <text x="252" y="92" font-size="9.5" font-weight="800" fill="#0f172a">P0.x Pin</text>
      <text x="166" y="128" text-anchor="middle" font-size="9.5" fill="#78350f">Add external 10 kΩ SIP resistor pack for I/O!</text>
      <rect x="334" y="38" width="280" height="106" rx="8" fill="#dcfce7" stroke="#059669" stroke-width="1.6"/>
      <text x="474" y="57" text-anchor="middle" font-size="11.5" font-weight="800" fill="#065f46">Ports P1, P2, P3: Built-In Pull-Ups</text>
      <rect x="354" y="72" width="108" height="32" rx="5" fill="#fff" stroke="#059669"/>
      <text x="408" y="92" text-anchor="middle" font-size="9.5" font-weight="700" fill="#064e3b">Internal Pull-Up ✓</text>
      <line x1="462" y1="88" x2="532" y2="88" stroke="#0f172a" stroke-width="2"/>
      <circle cx="534" cy="88" r="5" fill="#059669"/>
      <text x="572" y="92" font-size="9.5" font-weight="800" fill="#0f172a">P1/P2/P3</text>
      <text x="474" y="128" text-anchor="middle" font-size="9.5" fill="#064e3b">Ready to output HIGH/LOW with zero extra resistors.</text>
    </svg>`,

    // 9. 8051 TMOD Register Bit Diagram
    tmod_8051: `<svg viewBox="0 0 660 155" xmlns="http://www.w3.org/2000/svg" aria-label="8051 TMOD 8-bit Register Layout">
      <rect width="660" height="155" rx="10" fill="#f8fafc"/>
      <text x="330" y="22" text-anchor="middle" font-size="12.5" font-weight="800" fill="#0f172a">8051 TMOD Register (89H) — Timer 1 (Upper Nibble) &amp; Timer 0 (Lower Nibble)</text>
      <rect x="30" y="34" width="300" height="20" rx="4" fill="#dbeafe"/>
      <text x="180" y="48" text-anchor="middle" font-size="10" font-weight="800" fill="#1e3a8a">TIMER 1 (Bits 7 → 4)</text>
      <rect x="330" y="34" width="300" height="20" rx="4" fill="#dcfce7"/>
      <text x="480" y="48" text-anchor="middle" font-size="10" font-weight="800" fill="#065f46">TIMER 0 (Bits 3 → 0)</text>
      ${['GATE','C/T̅','M1','M0','GATE','C/T̅','M1','M0'].map((lbl,i)=>`
        <rect x="${30+i*75}" y="58" width="75" height="42" fill="${i<4?'#eff6ff':'#f0fdf4'}" stroke="${i<4?'#2563eb':'#059669'}" stroke-width="1.8"/>
        <text x="${67.5+i*75}" y="76" text-anchor="middle" font-size="11.5" font-weight="900" fill="#0f172a">${lbl}</text>
        <text x="${67.5+i*75}" y="92" text-anchor="middle" font-size="9" fill="#475569">D${7-i}</text>
      `).join('')}
      <text x="330" y="122" text-anchor="middle" font-size="10" font-weight="700" fill="#334155">Example: TMOD = 0x20 (0010 0000) → Timer 1 in Mode 2 (8-bit auto-reload for UART baud!)</text>
      <text x="330" y="139" text-anchor="middle" font-size="9.5" fill="#64748b">M1 M0: 00 = Mode 0 (13-bit) · 01 = Mode 1 (16-bit) · 10 = Mode 2 (8-bit auto-reload) · 11 = Mode 3 (Split)</text>
    </svg>`,

    // 10. 8051 16x2 LCD & ULN2003 Stepper Interfacing
    lcd_8051: `<svg viewBox="0 0 660 195" xmlns="http://www.w3.org/2000/svg" aria-label="8051 to 16x2 LCD Interfacing Diagram">
      <rect width="660" height="195" rx="10" fill="#f8fafc"/>
      <text x="330" y="22" text-anchor="middle" font-size="12.5" font-weight="800" fill="#0f172a">8051 to 16×2 Character LCD (HD44780) 8-Bit Interface</text>
      <rect x="42" y="42" width="152" height="126" rx="9" fill="#1e293b" stroke="#0f766e" stroke-width="2"/>
      <text x="118" y="84" text-anchor="middle" font-size="15" font-weight="900" fill="#fff">8051 μC</text>
      <text x="184" y="68" text-anchor="end" font-size="9.5" font-weight="700" fill="#93c5fd">P1.0–P1.7</text>
      <text x="184" y="106" text-anchor="end" font-size="9.5" font-weight="700" fill="#fcd34d">P2.0</text>
      <text x="184" y="128" text-anchor="end" font-size="9.5" font-weight="700" fill="#fcd34d">P2.1</text>
      <text x="184" y="150" text-anchor="end" font-size="9.5" font-weight="700" fill="#6ee7b7">P2.2</text>
      <!-- Wires -->
      <line x1="194" y1="64" x2="394" y2="64" stroke="#2563eb" stroke-width="4"/>
      <text x="294" y="56" text-anchor="middle" font-size="9.5" font-weight="800" fill="#1d4ed8">8-Bit Data / Command Bus (D0–D7)</text>
      <line x1="194" y1="102" x2="394" y2="102" stroke="#d97706" stroke-width="2"/>
      <text x="294" y="96" text-anchor="middle" font-size="9" font-weight="700" fill="#b45309">RS (0 = Cmd, 1 = ASCII Data)</text>
      <line x1="194" y1="124" x2="394" y2="124" stroke="#d97706" stroke-width="2"/>
      <text x="294" y="118" text-anchor="middle" font-size="9" font-weight="700" fill="#b45309">R/W̅ (0 = Write to LCD)</text>
      <line x1="194" y1="146" x2="394" y2="146" stroke="#059669" stroke-width="2.2"/>
      <text x="294" y="140" text-anchor="middle" font-size="9" font-weight="700" fill="#047857">EN (High → Low Latch Pulse)</text>
      <!-- LCD Module -->
      <rect x="394" y="42" width="224" height="126" rx="9" fill="#065f46" stroke="#064e3b" stroke-width="2"/>
      <rect x="444" y="58" width="158" height="58" rx="4" fill="#bef264" stroke="#3f6212" stroke-width="1.8"/>
      <text x="523" y="83" text-anchor="middle" font-size="13" font-weight="900" font-family="monospace" fill="#1a2e05">TG SBTET C-24</text>
      <text x="523" y="102" text-anchor="middle" font-size="11.5" font-weight="700" font-family="monospace" fill="#365314">8051 LCD READY</text>
      <text x="403" y="68" font-size="9" font-weight="700" fill="#d1fae5">D0–D7</text>
      <text x="403" y="106" font-size="9" font-weight="700" fill="#fef08a">RS (4)</text>
      <text x="403" y="128" font-size="9" font-weight="700" fill="#fef08a">RW (5)</text>
      <text x="403" y="150" font-size="9" font-weight="700" fill="#6ee7b7">EN (6)</text>
      <text x="523" y="146" text-anchor="middle" font-size="9.5" fill="#d1fae5">10 kΩ Pot → Pin 3 (VEE Contrast)</text>
    </svg>`,

    // 11. IC 555 Internal Block Diagram
    block_555: `<svg viewBox="0 0 680 250" xmlns="http://www.w3.org/2000/svg" aria-label="IC 555 Timer Internal Block Diagram">
      <rect width="680" height="250" rx="12" fill="#f8fafc"/>
      <text x="340" y="23" text-anchor="middle" font-size="13" font-weight="900" fill="#0f172a">IC 555 Internal Architecture — Why It Is Named "555" (Three 5 kΩ Resistors)</text>
      <!-- Resistor Divider -->
      <rect x="64" y="42" width="108" height="174" rx="8" fill="#dcfce7" stroke="#059669" stroke-width="1.6"/>
      <text x="118" y="58" text-anchor="middle" font-size="9.5" font-weight="800" fill="#065f46">Pin 8: +VCC</text>
      <rect x="96" y="66" width="44" height="26" rx="4" fill="#fff" stroke="#059669" stroke-width="1.6"/>
      <text x="118" y="83" text-anchor="middle" font-size="10" font-weight="800" fill="#0f172a">5 kΩ</text>
      <text x="118" y="106" text-anchor="middle" font-size="9.5" font-weight="900" fill="#dc2626">⅔ VCC</text>
      <rect x="96" y="114" width="44" height="26" rx="4" fill="#fff" stroke="#059669" stroke-width="1.6"/>
      <text x="118" y="131" text-anchor="middle" font-size="10" font-weight="800" fill="#0f172a">5 kΩ</text>
      <text x="118" y="154" text-anchor="middle" font-size="9.5" font-weight="900" fill="#2563eb">⅓ VCC</text>
      <rect x="96" y="162" width="44" height="26" rx="4" fill="#fff" stroke="#059669" stroke-width="1.6"/>
      <text x="118" y="179" text-anchor="middle" font-size="10" font-weight="800" fill="#0f172a">5 kΩ</text>
      <text x="118" y="206" text-anchor="middle" font-size="9.5" font-weight="800" fill="#065f46">Pin 1: GND</text>
      <!-- Comparators -->
      <polygon points="236,68 310,96 236,124" fill="#fef3c7" stroke="#d97706" stroke-width="2"/>
      <text x="262" y="100" text-anchor="middle" font-size="10" font-weight="800" fill="#92400e">Comp 1</text>
      <text x="244" y="84" font-size="9" font-weight="900" fill="#dc2626">+</text>
      <text x="244" y="112" font-size="9" font-weight="900" fill="#0f172a">−</text>
      <line x1="172" y1="103" x2="236" y2="108" stroke="#dc2626" stroke-width="2"/>
      <text x="204" y="75" text-anchor="middle" font-size="8.8" font-weight="700" fill="#b45309">Pin 6 THR →</text>
      <polygon points="236,138 310,166 236,194" fill="#e0f2fe" stroke="#0284c7" stroke-width="2"/>
      <text x="262" y="170" text-anchor="middle" font-size="10" font-weight="800" fill="#075985">Comp 2</text>
      <text x="244" y="154" font-size="9" font-weight="900" fill="#2563eb">+</text>
      <text x="244" y="182" font-size="9" font-weight="900" fill="#0f172a">−</text>
      <line x1="172" y1="151" x2="236" y2="151" stroke="#2563eb" stroke-width="2"/>
      <text x="204" y="184" text-anchor="middle" font-size="8.8" font-weight="700" fill="#0369a1">Pin 2 TRIG →</text>
      <!-- SR Flip-Flop -->
      <rect x="362" y="86" width="114" height="92" rx="8" fill="#ede9fe" stroke="#7c3aed" stroke-width="2"/>
      <text x="419" y="119" text-anchor="middle" font-size="12.5" font-weight="900" fill="#5b21b6">SR Flip-Flop</text>
      <text x="373" y="104" font-size="10" font-weight="800" fill="#dc2626">R</text>
      <text x="373" y="168" font-size="10" font-weight="800" fill="#059669">S</text>
      <text x="462" y="135" text-anchor="end" font-size="10" font-weight="800" fill="#5b21b6">Q̅</text>
      <text x="419" y="154" text-anchor="middle" font-size="8.5" fill="#6d28d9">Pin 4 RESET̅</text>
      <line x1="310" y1="96" x2="362" y2="100" stroke="#d97706" stroke-width="2"/>
      <line x1="310" y1="166" x2="362" y2="164" stroke="#0284c7" stroke-width="2"/>
      <!-- Output Stage -->
      <polygon points="524,104 590,132 524,160" fill="#fce7f3" stroke="#db2777" stroke-width="2"/>
      <circle cx="595" cy="132" r="5" fill="#fff" stroke="#db2777" stroke-width="2"/>
      <text x="548" y="136" text-anchor="middle" font-size="9.5" font-weight="800" fill="#9d174d">OUT</text>
      <line x1="476" y1="132" x2="524" y2="132" stroke="#7c3aed" stroke-width="2.2"/>
      <line x1="600" y1="132" x2="646" y2="132" stroke="#db2777" stroke-width="2.5"/>
      <text x="630" y="122" text-anchor="middle" font-size="10" font-weight="800" fill="#9d174d">Pin 3</text>
      <text x="630" y="148" text-anchor="middle" font-size="8.5" fill="#64748b">200 mA</text>
      <!-- Discharge BJT -->
      <rect x="498" y="182" width="128" height="36" rx="6" fill="#dbeafe" stroke="#2563eb" stroke-width="1.6"/>
      <text x="562" y="199" text-anchor="middle" font-size="9.5" font-weight="800" fill="#1e3a8a">Discharge NPN (Q1)</text>
      <text x="562" y="211" text-anchor="middle" font-size="8.5" fill="#1d4ed8">Pin 7 → GND when Q̅=1</text>
      <path d="M 498 132 L 498 199" stroke="#2563eb" stroke-width="1.8" stroke-dasharray="4 2"/>
      <text x="340" y="238" text-anchor="middle" font-size="10" fill="#475569">Vc &gt; ⅔VCC resets FF (OUT LOW, Pin 7 ON). Vc &lt; ⅓VCC sets FF (OUT HIGH, Pin 7 OFF).</text>
    </svg>`,

    // 12. BJT Voltage-Divider Bias & Thevenin Equivalent
    bjt_vdb: `<svg viewBox="0 0 660 220" xmlns="http://www.w3.org/2000/svg" aria-label="BJT Voltage Divider Bias and Thevenin Equivalent">
      <rect width="660" height="220" rx="12" fill="#f8fafc"/>
      <text x="330" y="22" text-anchor="middle" font-size="13" font-weight="900" fill="#0f172a">Voltage-Divider Bias (Self-Bias) → Thevenin Equivalent Step</text>
      <!-- Left: Full Circuit -->
      <rect x="24" y="36" width="286" height="162" rx="9" fill="#eff6ff" stroke="#2563eb" stroke-width="1.6"/>
      <text x="167" y="54" text-anchor="middle" font-size="11" font-weight="800" fill="#1e3a8a">Actual Bias Circuit</text>
      <text x="167" y="69" text-anchor="middle" font-size="9.5" font-weight="800" fill="#dc2626">+VCC Rail</text>
      <line x1="92" y1="74" x2="224" y2="74" stroke="#dc2626" stroke-width="2.2"/>
      <!-- R1 & R2 -->
      <rect x="82" y="84" width="20" height="30" rx="3" fill="#fff" stroke="#2563eb" stroke-width="1.6"/>
      <text x="64" y="103" font-size="10" font-weight="800" fill="#1e3a8a">R1</text>
      <line x1="92" y1="74" x2="92" y2="84" stroke="#0f172a" stroke-width="1.8"/>
      <line x1="92" y1="114" x2="92" y2="136" stroke="#0f172a" stroke-width="1.8"/>
      <rect x="82" y="136" width="20" height="30" rx="3" fill="#fff" stroke="#2563eb" stroke-width="1.6"/>
      <text x="64" y="155" font-size="10" font-weight="800" fill="#1e3a8a">R2</text>
      <line x1="92" y1="166" x2="92" y2="180" stroke="#0f172a" stroke-width="1.8"/>
      <!-- RC & RE -->
      <rect x="214" y="84" width="20" height="26" rx="3" fill="#fff" stroke="#059669" stroke-width="1.6"/>
      <text x="242" y="101" font-size="10" font-weight="800" fill="#065f46">RC</text>
      <circle cx="204" cy="126" r="16" fill="#fef3c7" stroke="#d97706" stroke-width="2"/>
      <text x="204" y="130" text-anchor="middle" font-size="9.5" font-weight="900" fill="#92400e">NPN</text>
      <line x1="92" y1="126" x2="188" y2="126" stroke="#0f172a" stroke-width="2"/>
      <text x="140" y="120" text-anchor="middle" font-size="9" font-weight="700" fill="#0f172a">VB (Fixed!)</text>
      <line x1="224" y1="74" x2="224" y2="84" stroke="#0f172a" stroke-width="1.8"/>
      <line x1="224" y1="110" x2="214" y2="118" stroke="#0f172a" stroke-width="1.8"/>
      <rect x="214" y="144" width="20" height="24" rx="3" fill="#fff" stroke="#7c3aed" stroke-width="1.6"/>
      <text x="242" y="160" font-size="10" font-weight="800" fill="#5b21b6">RE (Stab.)</text>
      <line x1="214" y1="136" x2="224" y2="144" stroke="#0f172a" stroke-width="1.8"/>
      <line x1="224" y1="168" x2="224" y2="180" stroke="#0f172a" stroke-width="1.8"/>
      <line x1="76" y1="180" x2="244" y2="180" stroke="#334155" stroke-width="2.5"/>
      <!-- Arrow -->
      <text x="330" y="114" text-anchor="middle" font-size="22" font-weight="900" fill="#2563eb">⇒</text>
      <text x="330" y="132" text-anchor="middle" font-size="9" font-weight="800" fill="#475569">Thevenin</text>
      <!-- Right: Simplified Equivalent -->
      <rect x="350" y="36" width="286" height="162" rx="9" fill="#f0fdf4" stroke="#059669" stroke-width="1.6"/>
      <text x="493" y="54" text-anchor="middle" font-size="11" font-weight="800" fill="#065f46">Thevenin Base Loop</text>
      <rect x="372" y="72" width="242" height="44" rx="6" fill="#fff" stroke="#059669"/>
      <text x="493" y="91" text-anchor="middle" font-size="11" font-weight="800" fill="#0f172a">VTH = VCC · R2 / (R1 + R2)</text>
      <text x="493" y="107" text-anchor="middle" font-size="10.5" font-weight="700" fill="#047857">RTH = (R1 · R2) / (R1 + R2)</text>
      <rect x="372" y="126" width="242" height="58" rx="6" fill="#dcfce7" stroke="#047857"/>
      <text x="493" y="144" text-anchor="middle" font-size="10" font-weight="800" fill="#064e3b">Thermal Stability Feedback Loop:</text>
      <text x="493" y="159" text-anchor="middle" font-size="9.5" fill="#065f46">T ↑ → IC ↑ → VE = IE·RE ↑ → VBE ↓</text>
      <text x="493" y="173" text-anchor="middle" font-size="9.5" font-weight="800" fill="#064e3b">→ IB ↓ → IC pulled back DOWN! ✓</text>
      <text x="330" y="211" text-anchor="middle" font-size="9.8" fill="#475569">When β·RE ≥ 10·R2 ("stiff divider"), IC and VCE become nearly independent of transistor β.</text>
    </svg>`,

    // 13. Optical Fiber TIR & Acceptance Cone
    ofc_tir: `<svg viewBox="0 0 680 190" xmlns="http://www.w3.org/2000/svg" aria-label="Optical Fiber Total Internal Reflection Diagram">
      <rect width="680" height="190" rx="12" fill="#f8fafc"/>
      <text x="340" y="22" text-anchor="middle" font-size="13" font-weight="900" fill="#0f172a">Optical Fiber Structure, Acceptance Cone (θa) &amp; Total Internal Reflection</text>
      <!-- Cladding -->
      <rect x="210" y="42" width="438" height="114" rx="4" fill="#cbd5e1" stroke="#475569" stroke-width="1.8"/>
      <text x="636" y="57" text-anchor="end" font-size="9.5" font-weight="800" fill="#1e293b">Cladding (n2 = 1.46)</text>
      <!-- Core -->
      <rect x="210" y="68" width="438" height="62" fill="#dbeafe" stroke="#2563eb" stroke-width="1.5"/>
      <text x="636" y="84" text-anchor="end" font-size="9.5" font-weight="800" fill="#1e3a8a">Core (n1 = 1.48 &gt; n2)</text>
      <!-- Axis -->
      <line x1="48" y1="99" x2="648" y2="99" stroke="#64748b" stroke-width="1.2" stroke-dasharray="5 4"/>
      <!-- Acceptance cone -->
      <polygon points="86,44 210,99 86,154" fill="rgba(37,99,235,0.12)" stroke="#2563eb" stroke-dasharray="4 3"/>
      <text x="116" y="88" font-size="10" font-weight="800" fill="#1d4ed8">θa (max)</text>
      <text x="68" y="166" font-size="9.5" font-weight="700" fill="#1e3a8a">Air (n0 = 1.0)</text>
      <!-- Valid TIR ray -->
      <polyline points="94,132 210,99 306,68 424,130 542,68 640,118" fill="none" stroke="#059669" stroke-width="3"/>
      <text x="364" y="61" text-anchor="middle" font-size="9.5" font-weight="800" fill="#047857">θ &gt; θc → TIR Bounce! ✓</text>
      <!-- Escaping ray -->
      <polyline points="118,52 210,99 266,130 296,156" fill="none" stroke="#dc2626" stroke-width="2" stroke-dasharray="5 3"/>
      <text x="326" y="172" font-size="9.2" font-weight="700" fill="#dc2626">Ray outside cone (θ &lt; θc) leaks out ✗</text>
    </svg>`,

    // 14. SI Units 7 Base + 2 Supplementary Tree
    si_tree: `<svg viewBox="0 0 680 198" xmlns="http://www.w3.org/2000/svg" aria-label="SI Units Tree Diagram">
      <rect width="680" height="198" rx="12" fill="#f8fafc"/>
      <text x="340" y="22" text-anchor="middle" font-size="13" font-weight="900" fill="#0f172a">The International System of Units (SI) — 7 Base + 2 Supplementary → All Derived Units</text>
      ${[
        ['Length','m','[L]'],['Mass','kg','[M]'],['Time','s','[T]'],
        ['Current','A','[I]'],['Temp','K','[Θ]'],['Amount','mol','[N]'],['Light','cd','[J]']
      ].map((u,i)=>`
        <rect x="${22+i*92}" y="42" width="84" height="58" rx="8" fill="#dbeafe" stroke="#2563eb" stroke-width="1.6"/>
        <text x="${64+i*92}" y="61" text-anchor="middle" font-size="10" font-weight="800" fill="#1e3a8a">${u[0]}</text>
        <text x="${64+i*92}" y="79" text-anchor="middle" font-size="14" font-weight="900" fill="#0f172a">${u[1]}</text>
        <text x="${64+i*92}" y="93" text-anchor="middle" font-size="9" fill="#1d4ed8">${u[2]}</text>
      `).join('')}
      <rect x="22" y="116" width="210" height="44" rx="8" fill="#fef3c7" stroke="#d97706" stroke-width="1.6"/>
      <text x="127" y="135" text-anchor="middle" font-size="10.5" font-weight="800" fill="#92400e">2 Supplementary (Dimensionless)</text>
      <text x="127" y="150" text-anchor="middle" font-size="10" font-weight="700" fill="#b45309">rad (plane ∠) · sr (solid ∠)</text>
      <rect x="252" y="116" width="406" height="44" rx="8" fill="#dcfce7" stroke="#059669" stroke-width="1.6"/>
      <text x="455" y="135" text-anchor="middle" font-size="10.5" font-weight="800" fill="#065f46">Derived Units (Combined Coherently — Factor = 1)</text>
      <text x="455" y="150" text-anchor="middle" font-size="9.5" fill="#047857">N = kg·m/s² · J = N·m · W = J/s · V = W/A · Ω = V/A · Hz = 1/s</text>
      <text x="340" y="182" text-anchor="middle" font-size="9.8" fill="#475569">ECE Prefix Scale: p (10⁻¹²) · n (10⁻⁹) · μ (10⁻⁶) · m (10⁻³) · [1] · k (10³) · M (10⁶) · G (10⁹) · T (10¹²)</text>
    </svg>`
  };

  window.V8_SVGS = SVGS;
  window.V8_WIKI = WIKI;

  let _figSeq = 0;
  window.v8FigHtml = function(svgKey, caption, wikiKey, sourceLabel) {
    const fid = 'v8fig_' + (++_figSeq);
    const svg = SVGS[svgKey] || '';
    const wk = wikiKey && WIKI[wikiKey] ? WIKI[wikiKey] : null;
    const toggleBtns = wk ? `
      <div class="v8-fig-btns">
        <button type="button" class="v8-fig-btn active" data-fg="${fid}" data-fm="svg" data-on-click="v8SwitchFig('${fid}','svg')">Vector Diagram</button>
        <button type="button" class="v8-fig-btn" data-fg="${fid}" data-fm="wiki" data-wurl="${wk.url}" data-on-click="v8SwitchFig('${fid}','wiki')">🌐 Online Reference</button>
      </div>` : `<span style="font-size:10.5px;opacity:.75">${sourceLabel || 'Inline Vector Diagram'}</span>`;
    return `<figure class="v8-fig" data-figid="${fid}">
      <div class="v8-fig-bar">
        <span>📐 ${caption}</span>
        ${toggleBtns}
      </div>
      <div class="v8-fig-body" data-fgb="${fid}">${svg}</div>
      ${wk ? `<div class="v8-fig-wiki" data-fgw="${fid}"><div class="v8-fig-wiki-err">Loading live diagram from Wikimedia Commons...</div><div style="font-size:10.5px;color:#64748b;margin-top:6px"><a href="${wk.page}" target="_blank" rel="noopener noreferrer">${wk.credit} ↗</a></div></div>` : ''}
      <figcaption class="v8-fig-cap">${caption}${wk ? ` · Tip: click <em>Online Reference</em> when connected to view the Wikimedia Commons diagram.` : ''}</figcaption>
    </figure>`;
  };

  window.v8SwitchFig = function(fid, mode) {
    const body = document.querySelector(`[data-fgb="${fid}"]`);
    const wiki = document.querySelector(`[data-fgw="${fid}"]`);
    const btns = document.querySelectorAll(`[data-fg="${fid}"]`);
    btns.forEach(b => b.classList.toggle('active', b.getAttribute('data-fm') === mode));
    if (!body || !wiki) return;
    if (mode === 'svg') {
      body.style.display = '';
      wiki.style.display = 'none';
    } else {
      body.style.display = 'none';
      wiki.style.display = 'block';
      if (!wiki.getAttribute('data-loaded')) {
        const wBtn = document.querySelector(`[data-fg="${fid}"][data-fm="wiki"]`);
        const url = wBtn ? wBtn.getAttribute('data-wurl') : '';
        const box = wiki.querySelector('.v8-fig-wiki-err');
        if (url && box) {
          const img = document.createElement('img');
          img.alt = 'Wikimedia Commons technical reference diagram';
          img.referrerPolicy = 'no-referrer';
          img.onload = function() { box.innerHTML = ''; box.appendChild(img); };
          img.onerror = function() {
            box.innerHTML = 'Offline preview or network blocked — showing crisp inline vector diagram instead. <button type="button" class="v8-fig-btn" style="margin-left:6px" data-on-click="v8SwitchFig(\'' + fid + '\',\'svg\')">Back to Vector</button>';
          };
          img.src = url;
          wiki.setAttribute('data-loaded', '1');
        }
      }
    }
  };
})();

/* ===== V8 INTERACTIVE STEP-BY-STEP TEXTBOOK SIMULATORS ===== */
(function(){
  let _simSeq = 0;
  const _timers = {};
  const _state = {};

  function stopAuto(sid) {
    if (_timers[sid]) { clearInterval(_timers[sid]); delete _timers[sid]; }
  }

  // ---------- 1. 8085 FETCH-DECODE-EXECUTE SIMULATOR (Add / Load / Branch) ----------
  const FDE_PRESETS = {
    add: {
      label: 'Add',
      mem: [['20','ADD 42'],['21','STORE 43'],['24','LOAD 42'],['42','7'],['43','—']],
      steps: [
        { ph:'Fetch', pc:'20', mar:'—', mdr:'—', cir:'—', cu:'Idle', alu:'—', acc:'5', bus:'', bval:'', mhi:'', rhi:'pc', flags:'0 0 0 0 0',
          txt:'<strong>Fetch (Step 1):</strong> PC holds address <code>20</code> — the next instruction to execute. Accumulator (ACC) currently holds <code>5</code>.' },
        { ph:'Fetch', pc:'20', mar:'20', mdr:'—', cir:'—', cu:'READ', alu:'—', acc:'5', bus:'addr,ctrl', bval:'Addr: 20 · RD̅=0', mhi:'20', rhi:'mar', flags:'0 0 0 0 0',
          txt:'<strong>Fetch (Step 2):</strong> PC copies address <code>20</code> into MAR and places it on the <strong>Address Bus</strong>. Control Unit sends a Memory READ pulse.' },
        { ph:'Fetch', pc:'21', mar:'20', mdr:'ADD 42', cir:'ADD 42', cu:'Fetched', alu:'—', acc:'5', bus:'data', bval:'Data: ADD 42', mhi:'20', rhi:'mdr,cir,pc', flags:'0 0 0 0 0',
          txt:'<strong>Fetch (Step 3):</strong> Instruction <code>ADD 42</code> travels back over the <strong>Data Bus</strong> into MDR → CIR. PC automatically increments to <code>21</code>.' },
        { ph:'Decode', pc:'21', mar:'20', mdr:'ADD 42', cir:'ADD 42', cu:'Opcode=ADD, Addr=42', alu:'Ready (+)', acc:'5', bus:'', bval:'', mhi:'', rhi:'cu,cir', flags:'0 0 0 0 0',
          txt:'<strong>Decode (Step 4):</strong> The Control Unit splits <code>ADD 42</code> into operation <code>ADD</code> and operand memory address <code>42</code>.' },
        { ph:'Execute', pc:'21', mar:'42', mdr:'7', cir:'ADD 42', cu:'READ [42]', alu:'5 + 7', acc:'5', bus:'addr,data,ctrl', bval:'Addr: 42 → Data: 7', mhi:'42', rhi:'mar,mdr,alu', flags:'0 0 0 0 0',
          txt:'<strong>Execute (Step 5):</strong> CPU fetches the value <code>7</code> from memory address <code>42</code> and feeds both <code>ACC (5)</code> and <code>7</code> into the ALU.' },
        { ph:'Execute', pc:'21', mar:'42', mdr:'7', cir:'ADD 42', cu:'Write ACC', alu:'= 12', acc:'12', bus:'', bval:'', mhi:'', rhi:'alu,acc', flags:'0 0 0 1 0',
          txt:'<strong>Execute Complete (Step 6):</strong> ALU computes <code>5 + 7 = 12</code> (<code>00001100₂</code>, even parity → P=1) and stores the result in <strong>ACC</strong>. Ready for address <code>21</code>!' }
      ]
    },
    load: {
      label: 'Load',
      mem: [['20','ADD 42'],['21','STORE 43'],['24','LOAD 42'],['42','7'],['43','—']],
      steps: [
        { ph:'Fetch', pc:'24', mar:'—', mdr:'—', cir:'—', cu:'Idle', alu:'—', acc:'0', bus:'', bval:'', mhi:'', rhi:'pc', flags:'0 1 0 1 0',
          txt:'<strong>Fetch (Step 1):</strong> PC points to address <code>24</code> (<code>LOAD 42</code>). Accumulator starts empty (<code>0</code>).' },
        { ph:'Fetch', pc:'25', mar:'24', mdr:'LOAD 42', cir:'LOAD 42', cu:'READ [24]', alu:'—', acc:'0', bus:'addr,data,ctrl', bval:'24 → LOAD 42', mhi:'24', rhi:'mar,mdr,cir,pc', flags:'0 1 0 1 0',
          txt:'<strong>Fetch (Step 2):</strong> Address <code>24</code> is read over the buses; <code>LOAD 42</code> enters CIR and PC increments to <code>25</code>.' },
        { ph:'Decode', pc:'25', mar:'24', mdr:'LOAD 42', cir:'LOAD 42', cu:'Opcode=LOAD [42]', alu:'Bypass', acc:'0', bus:'', bval:'', mhi:'', rhi:'cu,cir', flags:'0 1 0 1 0',
          txt:'<strong>Decode (Step 3):</strong> Control Unit decodes <code>LOAD</code>: copy the byte stored at memory address <code>42</code> directly into ACC.' },
        { ph:'Execute', pc:'25', mar:'42', mdr:'7', cir:'LOAD 42', cu:'Store→ACC', alu:'—', acc:'7', bus:'addr,data,ctrl', bval:'Addr: 42 → Data: 7', mhi:'42', rhi:'acc,mdr', flags:'0 0 0 0 0',
          txt:'<strong>Execute Complete (Step 4):</strong> Value <code>7</code> arrives from memory <code>42</code> into MDR and is copied into <strong>ACC = 7</strong>!' }
      ]
    },
    branch: {
      label: 'Branch',
      mem: [['20','JMP 24'],['21','ADD 42'],['24','LOAD 42'],['42','7'],['43','—']],
      steps: [
        { ph:'Fetch', pc:'20', mar:'—', mdr:'—', cir:'—', cu:'Idle', alu:'—', acc:'5', bus:'', bval:'', mhi:'', rhi:'pc', flags:'0 0 0 0 0',
          txt:'<strong>Fetch (Step 1):</strong> PC holds address <code>20</code> containing an unconditional jump instruction <code>JMP 24</code>.' },
        { ph:'Fetch', pc:'21', mar:'20', mdr:'JMP 24', cir:'JMP 24', cu:'READ [20]', alu:'—', acc:'5', bus:'addr,data,ctrl', bval:'20 → JMP 24', mhi:'20', rhi:'mar,mdr,cir', flags:'0 0 0 0 0',
          txt:'<strong>Fetch (Step 2):</strong> CPU fetches <code>JMP 24</code> into CIR and temporarily increments PC to <code>21</code>.' },
        { ph:'Decode', pc:'21', mar:'20', mdr:'JMP 24', cir:'JMP 24', cu:'Opcode=JMP → 24', alu:'—', acc:'5', bus:'', bval:'', mhi:'', rhi:'cu,cir', flags:'0 0 0 0 0',
          txt:'<strong>Decode (Step 3):</strong> Control Unit recognizes a branch: instead of executing address <code>21</code>, replace PC with target <code>24</code>.' },
        { ph:'Execute', pc:'24', mar:'20', mdr:'JMP 24', cir:'JMP 24', cu:'PC ← 24', alu:'—', acc:'5', bus:'ctrl', bval:'PC Updated → 24', mhi:'24', rhi:'pc', flags:'0 0 0 0 0',
          txt:'<strong>Execute Complete (Step 4):</strong> <strong>PC jumps directly to <code>24</code></strong>, skipping address <code>21</code>! The next fetch starts from <code>24</code> (<code>LOAD 42</code>).' }
      ]
    }
  };

  function renderFde(sid) {
    const hosts = window.__v8SyncHost ? [window.__v8SyncHost] : Array.from(document.querySelectorAll(`[data-v8sim="${sid}"]`));
    if (!hosts.length) return;
    const host = { set innerHTML(v){ hosts.forEach(h=>{ h.innerHTML = v; }); } };
    const st = _state[sid] || (_state[sid] = { preset:'add', idx:0 });
    const pr = FDE_PRESETS[st.preset] || FDE_PRESETS.add;
    const s = pr.steps[st.idx] || pr.steps[0];
    const buses = new Set(s.bus.split(',').filter(Boolean));
    const rhi = new Set(s.rhi.split(',').filter(Boolean));
    const fbits = s.flags.split(' ');
    host.innerHTML = `
      <div class="v8-sim-head">
        <div class="v8-sim-title">⚡ Interactive CPU Cycle Simulator (Fetch – Decode – Execute)</div>
        <div class="v8-sim-phases">
          <span class="v8-phase-pill ${s.ph==='Fetch'?'on':''}">Fetch</span>
          <span class="v8-phase-pill decode ${s.ph==='Decode'?'on':''}">Decode</span>
          <span class="v8-phase-pill exec ${s.ph==='Execute'?'on':''}">Execute</span>
        </div>
      </div>
      <div class="v8-sim-body">
        <div class="v8-fde-grid">
          <div class="v8-sim-box">
            <div class="v8-sim-box-ttl"><span>Main memory</span><span>Address · Value</span></div>
            ${pr.mem.map(([a,v])=>`<div class="v8-mem-row ${s.mhi===a?'hi':''}"><span>${a}</span><span>${v}</span></div>`).join('')}
          </div>
          <div class="v8-bus-col">
            <div class="v8-bus-line addr ${buses.has('addr')?'on':''}">Address Bus →${buses.has('addr')?`<div style="font-size:10px;margin-top:2px">[${s.mar}]</div>`:''}</div>
            <div class="v8-bus-line data ${buses.has('data')?'on':''}">↔ Data Bus ↔${buses.has('data')?`<div style="font-size:10px;margin-top:2px">${s.mdr}</div>`:''}</div>
            <div class="v8-bus-line ctrl ${buses.has('ctrl')?'on':''}">Control Bus${s.bval?`<div style="font-size:9.5px;margin-top:2px">${s.bval}</div>`:''}</div>
          </div>
          <div class="v8-sim-box">
            <div class="v8-sim-box-ttl"><span>CPU (Intel 8085 Model)</span><span>Step ${st.idx+1}/${pr.steps.length}</span></div>
            <div class="v8-reg-grid">
              <div class="v8-reg ${rhi.has('pc')?'hi':''}"><b>PC</b><span>${s.pc}</span></div>
              <div class="v8-reg ${rhi.has('mar')?'hi':''}"><b>MAR</b><span>${s.mar}</span></div>
              <div class="v8-reg ${rhi.has('mdr')?'hi':''}"><b>MDR</b><span>${s.mdr}</span></div>
              <div class="v8-reg ${rhi.has('cir')?'hi':''}"><b>CIR</b><span>${s.cir}</span></div>
              <div class="v8-reg ${rhi.has('cu')?'hi':''}" style="grid-column:span 2"><b>CU</b><span>${s.cu}</span></div>
              <div class="v8-reg ${rhi.has('alu')?'hi-g':''}"><b>ALU</b><span>${s.alu}</span></div>
              <div class="v8-reg ${rhi.has('acc')?'hi-g':''}"><b>ACC</b><span>${s.acc}</span></div>
            </div>
            <div style="margin-top:7px;font-size:10.5px;font-family:ui-monospace,monospace;display:flex;justify-content:space-between;padding:4px 7px;border-radius:6px;background:var(--surface-2,rgba(100,116,139,.08))">
              <span><b>Flags:</b></span>
              <span>S=${fbits[0]} Z=${fbits[1]} AC=${fbits[2]} P=${fbits[3]} CY=${fbits[4]}</span>
            </div>
          </div>
        </div>
        <div class="v8-sim-narr">${s.txt}</div>
      </div>
      <div class="v8-sim-ctrl">
        <div class="v8-sim-btns">
          <span style="font-size:11.5px;font-weight:700;color:var(--muted);margin-right:3px">Example:</span>
          ${['load','add','branch'].map(k=>`<button type="button" class="v8-sbtn preset ${st.preset===k?'active':''}" data-on-click="v8SimAction('${sid}','fde_preset','${k}')">${FDE_PRESETS[k].label}</button>`).join('')}
        </div>
        <div class="v8-sim-btns">
          <button type="button" class="v8-sbtn" data-on-click="v8SimAction('${sid}','fde_step',-1)">← Prev</button>
          <button type="button" class="v8-sbtn primary" data-on-click="v8SimAction('${sid}','fde_step',1)">Next →</button>
          <button type="button" class="v8-sbtn" data-on-click="v8SimAction('${sid}','fde_play')">${_timers[sid]?'⏸ Pause':'▶ Auto'}</button>
          <button type="button" class="v8-sbtn" data-on-click="v8SimAction('${sid}','fde_reset')">↺</button>
        </div>
      </div>`;
  }

  // ---------- 2. 8085 ALE DEMUX LATCH SIMULATOR ----------
  const ALE_STEPS = [
    { t:'T1 (Start)', ale:1, ad:'50H (Low Addr)', latch:'OPEN → Captures 50H', a07:'50H', d07:'— (Busy w/ addr)', hi:'addr',
      txt:'In clock state <strong>T1</strong>, 8085 places lower address <code>50H</code> on <code>AD0–AD7</code> and drives <strong>ALE = HIGH (1)</strong>. The external <code>74LS373</code> latch becomes transparent and passes <code>50H</code> out to <code>A0–A7</code>.' },
    { t:'T1 (Falling Edge)', ale:0, ad:'50H → Hi-Z', latch:'LOCKED! Holds 50H', a07:'50H (Frozen)', d07:'Ready', hi:'ctrl',
      txt:'At the falling edge of <strong>ALE (1 → 0)</strong>, the <code>74LS373</code> latch <strong>freezes <code>50H</code></strong> on its output pins <code>A0–A7</code>. Even if <code>AD0–AD7</code> changes next, memory still sees address <code>2050H</code>!' },
    { t:'T2 (Data Read)', ale:0, ad:'3EH (Opcode!)', latch:'LOCKED! Still 50H', a07:'50H (Stable)', d07:'3EH (MVI A)', hi:'data',
      txt:'In <strong>T2</strong>, <code>RD̅</code> goes LOW. Memory sends opcode <code>3EH</code> back on the <strong>exact same <code>AD0–AD7</code> pins</strong> while <code>A0–A7</code> continues holding <code>50H</code>!' },
    { t:'T3 (Complete)', ale:0, ad:'3EH latched in CPU', latch:'Still 50H', a07:'50H', d07:'3EH ✓', hi:'data',
      txt:'In <strong>T3</strong>, the 8085 reads <code>3EH</code> into its Instruction Register and releases <code>RD̅</code>. Sharing 8 pins saved <strong>8 physical IC pins</strong> with zero data collision!' }
  ];
  function renderAle(sid) {
    const hosts = window.__v8SyncHost ? [window.__v8SyncHost] : Array.from(document.querySelectorAll(`[data-v8sim="${sid}"]`));
    if (!hosts.length) return;
    const host = { set innerHTML(v){ hosts.forEach(h=>{ h.innerHTML = v; }); } };
    const st = _state[sid] || (_state[sid] = { idx:0 });
    const s = ALE_STEPS[st.idx];
    host.innerHTML = `
      <div class="v8-sim-head">
        <div class="v8-sim-title">🔌 Interactive ALE Bus Separation Demo (Reading Memory 2050H = 3EH)</div>
        <span class="v8-phase-pill ${s.ale?'on':'exec on'}">${s.t} · ALE = ${s.ale}</span>
      </div>
      <div class="v8-sim-body">
        <div class="v8-stat-grid" style="margin:4px 0">
          <div class="v8-stat-card" style="padding:10px"><div style="font-size:11px;font-weight:800;color:var(--muted)">ALE (Pin 30)</div><div style="font-size:20px;font-weight:900;color:${s.ale?'#d97706':'#475569'}">${s.ale?'HIGH (1)':'LOW (0)'}</div></div>
          <div class="v8-stat-card" style="padding:10px"><div style="font-size:11px;font-weight:800;color:var(--muted)">AD0–AD7 Pins Now</div><div style="font-size:14px;font-weight:900;color:#059669;margin-top:4px">${s.ad}</div></div>
          <div class="v8-stat-card" style="padding:10px"><div style="font-size:11px;font-weight:800;color:var(--muted)">74LS373 Output A0–A7</div><div style="font-size:14px;font-weight:900;color:#2563eb;margin-top:4px">${s.a07}</div></div>
          <div class="v8-stat-card" style="padding:10px"><div style="font-size:11px;font-weight:800;color:var(--muted)">Data Bus D0–D7</div><div style="font-size:14px;font-weight:900;color:#7c3aed;margin-top:4px">${s.d07}</div></div>
        </div>
        <div class="v8-sim-narr">${s.txt}</div>
      </div>
      <div class="v8-sim-ctrl">
        <div class="v8-sim-btns">${ALE_STEPS.map((x,i)=>`<button type="button" class="v8-sbtn preset ${st.idx===i?'active':''}" data-on-click="v8SimAction('${sid}','set_idx',${i})">${x.t}</button>`).join('')}</div>
        <button type="button" class="v8-sbtn primary" data-on-click="v8SimAction('${sid}','cycle',4)">Next Clock State →</button>
      </div>`;
  }

  // ---------- 3. 8051 RAM BANK EXPLORER ----------
  function render8051Ram(sid) {
    const hosts = window.__v8SyncHost ? [window.__v8SyncHost] : Array.from(document.querySelectorAll(`[data-v8sim="${sid}"]`));
    if (!hosts.length) return;
    const host = { set innerHTML(v){ hosts.forEach(h=>{ h.innerHTML = v; }); } };
    const st = _state[sid] || (_state[sid] = { bank:0 });
    const banks = [
      { b:0, rs:'00', range:'00H – 07H', note:'Default bank on power-up reset! Note SP starts at 07H, so PUSH starts at 08H (Bank 1!).' },
      { b:1, rs:'01', range:'08H – 0FH', note:'Selected by SETB PSW.3. If you use Bank 1 AND stack PUSHes, move SP to 30H first to avoid collision!' },
      { b:2, rs:'10', range:'10H – 17H', note:'Selected by SETB PSW.4. Ideal for fast interrupt service routines (ISR) — instant context switch!' },
      { b:3, rs:'11', range:'18H – 1FH', note:'Selected by SETB PSW.4 & SETB PSW.3. Gives a fresh set of R0–R7 without pushing 8 bytes to stack.' }
    ];
    const cur = banks[st.bank];
    const base = st.bank * 8;
    host.innerHTML = `
      <div class="v8-sim-head">
        <div class="v8-sim-title">🧠 Interactive 8051 Internal RAM Bank Switcher (PSW RS1, RS0)</div>
        <span class="v8-phase-pill on">Bank ${cur.b} · RS1 RS0 = ${cur.rs}</span>
      </div>
      <div class="v8-sim-body">
        <div class="v8-reg-grid" style="grid-template-columns:repeat(auto-fit,minmax(90px,1fr))">
          ${[0,1,2,3,4,5,6,7].map(i=>`<div class="v8-reg hi"><b>R${i}</b><span>${(base+i).toString(16).toUpperCase().padStart(2,'0')}H</span></div>`).join('')}
        </div>
        <div class="v8-sim-narr"><strong>Active Range ${cur.range}:</strong> ${cur.note}</div>
      </div>
      <div class="v8-sim-ctrl">
        <div class="v8-sim-btns">${banks.map(x=>`<button type="button" class="v8-sbtn preset ${st.bank===x.b?'active':''}" data-on-click="v8SimAction('${sid}','set_bank',${x.b})">Bank ${x.b} (${x.rs})</button>`).join('')}</div>
        <span style="font-size:11.5px;color:var(--muted)">20H–2FH: Bit-Addr · 30H–7FH: Scratchpad</span>
      </div>`;
  }

  // ---------- 4. 8051 ADDRESSING MODES TRACER ----------
  const ADDR_MODES = [
    { name:'Immediate', inst:'MOV A, #55H', src:'Constant inside instruction (#)', res:'A ← 55H', analogy:'Handing someone a ₹55 note directly instead of telling them a locker number.' },
    { name:'Register', inst:'MOV A, R3', src:'Register R3 (holds 2AH)', res:'A ← 2AH', analogy:'Grabbing a book already on your desk (fast — 1 byte, 1 machine cycle!).' },
    { name:'Direct', inst:'MOV A, 40H', src:'Internal RAM addr 40H (holds 7FH)', res:'A ← 7FH', analogy:'Going to Locker #40 and copying what is inside (no # symbol!).' },
    { name:'Reg. Indirect', inst:'MOV A, @R0', src:'R0 holds 40H → RAM[40H] = 7FH', res:'A ← 7FH', analogy:'A slip of paper in your pocket says "Check Locker #40" — essential for arrays & loops!' },
    { name:'Indexed', inst:'MOVC A, @A+DPTR', src:'DPTR=1000H, A=05H → ROM[1005H]=39H', res:'A ← 39H', analogy:'Book page 1000 + row offset 5 — perfect for 7-segment & sine look-up tables in ROM!' }
  ];
  function render8051Addr(sid) {
    const hosts = window.__v8SyncHost ? [window.__v8SyncHost] : Array.from(document.querySelectorAll(`[data-v8sim="${sid}"]`));
    if (!hosts.length) return;
    const host = { set innerHTML(v){ hosts.forEach(h=>{ h.innerHTML = v; }); } };
    const st = _state[sid] || (_state[sid] = { idx:0 });
    const m = ADDR_MODES[st.idx];
    host.innerHTML = `
      <div class="v8-sim-head">
        <div class="v8-sim-title">🎯 Interactive 8051 Addressing Modes Live Tracer</div>
        <span class="v8-phase-pill on">${m.name} Mode</span>
      </div>
      <div class="v8-sim-body">
        <div class="v8-stat-grid" style="margin:4px 0">
          <div class="v8-stat-card" style="padding:10px"><div style="font-size:11px;color:var(--muted);font-weight:700">Instruction</div><div style="font-size:15px;font-weight:900;font-family:monospace;color:#2563eb;margin-top:3px">${m.inst}</div></div>
          <div class="v8-stat-card" style="padding:10px"><div style="font-size:11px;color:var(--muted);font-weight:700">Where Data Comes From</div><div style="font-size:12.5px;font-weight:800;margin-top:4px">${m.src}</div></div>
          <div class="v8-stat-card" style="padding:10px"><div style="font-size:11px;color:var(--muted);font-weight:700">Result in CPU</div><div style="font-size:15px;font-weight:900;font-family:monospace;color:#059669;margin-top:3px">${m.res}</div></div>
        </div>
        <div class="v8-sim-narr"><strong>Everyday analogy:</strong> ${m.analogy}</div>
      </div>
      <div class="v8-sim-ctrl">
        <div class="v8-sim-btns">${ADDR_MODES.map((x,i)=>`<button type="button" class="v8-sbtn preset ${st.idx===i?'active':''}" data-on-click="v8SimAction('${sid}','set_idx',${i})">${x.name}</button>`).join('')}</div>
      </div>`;
  }

  // ---------- 5. 8051 DELAY LOOP CALCULATOR ----------
  function render8051Delay(sid) {
    const hosts = window.__v8SyncHost ? [window.__v8SyncHost] : Array.from(document.querySelectorAll(`[data-v8sim="${sid}"]`));
    if (!hosts.length) return;
    const host = { set innerHTML(v){ hosts.forEach(h=>{ h.innerHTML = v; }); } };
    const st = _state[sid] || (_state[sid] = { xtal:11.0592, cnt:200 });
    const mc = 12 / st.xtal; // microseconds
    const totalMc = 1 + 2 * st.cnt; // MOV (1 MC) + cnt * DJNZ (2 MC)
    const us = (totalMc * mc).toFixed(2);
    host.innerHTML = `
      <div class="v8-sim-head">
        <div class="v8-sim-title">⏱️ Interactive 8051 DJNZ Delay Loop Calculator</div>
        <span class="v8-phase-pill exec on">${us} μs total</span>
      </div>
      <div class="v8-sim-body">
        <div class="v8-stat-grid" style="margin:4px 0">
          <div class="v8-stat-card" style="padding:10px"><div style="font-size:11px;color:var(--muted)">Crystal</div><div style="font-size:16px;font-weight:900;color:#2563eb">${st.xtal} MHz</div></div>
          <div class="v8-stat-card" style="padding:10px"><div style="font-size:11px;color:var(--muted)">1 Machine Cycle (12/f)</div><div style="font-size:16px;font-weight:900;color:#7c3aed">${mc.toFixed(3)} μs</div></div>
          <div class="v8-stat-card" style="padding:10px"><div style="font-size:11px;color:var(--muted)">Total Cycles (1 + 2×${st.cnt})</div><div style="font-size:16px;font-weight:900;color:#059669">${totalMc} MC</div></div>
        </div>
        <div class="v8-sim-narr"><code>MOV R0, #${st.cnt}</code> (1 MC) + <code>HERE: DJNZ R0, HERE</code> (${st.cnt} × 2 MC) = <strong>${totalMc} × ${mc.toFixed(3)} μs = ${us} μs</strong> (${(us/1000).toFixed(3)} ms). Nest two loops to reach 50 ms – 1 s!</div>
      </div>
      <div class="v8-sim-ctrl">
        <div class="v8-sim-btns">
          <button type="button" class="v8-sbtn preset ${st.xtal===11.0592?'active':''}" data-on-click="v8SimAction('${sid}','set_xtal',11.0592)">11.0592 MHz</button>
          <button type="button" class="v8-sbtn preset ${st.xtal===12?'active':''}" data-on-click="v8SimAction('${sid}','set_xtal',12)">12.0 MHz</button>
        </div>
        <div class="v8-sim-btns">
          ${[50,100,200,255].map(c=>`<button type="button" class="v8-sbtn preset ${st.cnt===c?'active':''}" data-on-click="v8SimAction('${sid}','set_cnt',${c})">#${c}</button>`).join('')}
        </div>
      </div>`;
  }

  // ---------- 6. 8051 UART BAUD RATE (11.0592 MHz) ----------
  const BAUDS = [
    { b:9600, th:'FDH (-3)', err11:'0.00%', err12:'8.51% (corrupt data!)' },
    { b:4800, th:'FAH (-6)', err11:'0.00%', err12:'7.55% (corrupt!)' },
    { b:2400, th:'F4H (-12)', err11:'0.00%', err12:'0.16%' },
    { b:1200, th:'E8H (-24)', err11:'0.00%', err12:'0.16%' }
  ];
  function render8051Timer(sid) {
    const hosts = window.__v8SyncHost ? [window.__v8SyncHost] : Array.from(document.querySelectorAll(`[data-v8sim="${sid}"]`));
    if (!hosts.length) return;
    const host = { set innerHTML(v){ hosts.forEach(h=>{ h.innerHTML = v; }); } };
    const st = _state[sid] || (_state[sid] = { idx:0 });
    const r = BAUDS[st.idx];
    host.innerHTML = `
      <div class="v8-sim-head">
        <div class="v8-sim-title">📡 Why 8051 Uses 11.0592 MHz — Live TH1 Baud Rate Explorer</div>
        <span class="v8-phase-pill exec on">${r.b} bps · TH1 = ${r.th}</span>
      </div>
      <div class="v8-sim-body">
        <div class="v8-stat-grid" style="margin:4px 0">
          <div class="v8-stat-card" style="padding:10px"><div style="font-size:11px;color:var(--muted)">Base UART Tick</div><div style="font-size:15px;font-weight:900;color:#2563eb">28,800 Hz</div><div style="font-size:10px;color:var(--muted)">11.0592M ÷ 12 ÷ 32</div></div>
          <div class="v8-stat-card" style="padding:10px"><div style="font-size:11px;color:var(--muted)">Load TH1 (Mode 2)</div><div style="font-size:16px;font-weight:900;color:#059669">${r.th}</div></div>
          <div class="v8-stat-card" style="padding:10px"><div style="font-size:11px;color:var(--muted)">Error @ 11.0592 MHz</div><div style="font-size:16px;font-weight:900;color:#059669">${r.err11}</div></div>
          <div class="v8-stat-card" style="padding:10px"><div style="font-size:11px;color:var(--muted)">Error @ 12 MHz</div><div style="font-size:13px;font-weight:900;color:#dc2626">${r.err12}</div></div>
        </div>
        <div class="v8-sim-narr"><code>28,800 ÷ ${r.b} = ${28800/r.b}</code> (exact integer!). So <code>TH1 = 256 − ${28800/r.b} = ${256 - 28800/r.b} = ${r.th.split(' ')[0]}</code>. Zero timing drift!</div>
      </div>
      <div class="v8-sim-ctrl">
        <div class="v8-sim-btns">${BAUDS.map((x,i)=>`<button type="button" class="v8-sbtn preset ${st.idx===i?'active':''}" data-on-click="v8SimAction('${sid}','set_idx',${i})">${x.b} bps</button>`).join('')}</div>
      </div>`;
  }

  // ---------- 7. 8051 STEPPER MOTOR + COIL ROTOR ----------
  const STEP_SEQ = [
    { hex:'09H', bin:'1001', deg:0, coils:'A & D ON' },
    { hex:'0CH', bin:'1100', deg:90, coils:'A & B ON' },
    { hex:'06H', bin:'0110', deg:180, coils:'B & C ON' },
    { hex:'03H', bin:'0011', deg:270, coils:'C & D ON' }
  ];
  function render8051Iface(sid) {
    const hosts = window.__v8SyncHost ? [window.__v8SyncHost] : Array.from(document.querySelectorAll(`[data-v8sim="${sid}"]`));
    if (!hosts.length) return;
    const host = { set innerHTML(v){ hosts.forEach(h=>{ h.innerHTML = v; }); } };
    const st = _state[sid] || (_state[sid] = { idx:0 });
    const s = STEP_SEQ[st.idx];
    host.innerHTML = `
      <div class="v8-sim-head">
        <div class="v8-sim-title">⚙️ Interactive 4-Coil Stepper Motor Full-Step Sequence</div>
        <span class="v8-phase-pill on">P1 = ${s.hex} (${s.bin}₂)</span>
      </div>
      <div class="v8-sim-body" style="display:flex;gap:14px;align-items:center;flex-wrap:wrap">
        <svg viewBox="0 0 140 140" width="120" height="120" style="flex-shrink:0">
          <circle cx="70" cy="70" r="54" fill="#f1f5f9" stroke="#334155" stroke-width="2"/>
          <circle cx="70" cy="18" r="9" fill="${s.bin[0]==='1'?'#dc2626':'#cbd5e1'}"/><text x="70" y="21" text-anchor="middle" font-size="9" font-weight="800" fill="#fff">A</text>
          <circle cx="122" cy="70" r="9" fill="${s.bin[1]==='1'?'#dc2626':'#cbd5e1'}"/><text x="122" y="73" text-anchor="middle" font-size="9" font-weight="800" fill="#fff">B</text>
          <circle cx="70" cy="122" r="9" fill="${s.bin[2]==='1'?'#dc2626':'#cbd5e1'}"/><text x="70" y="125" text-anchor="middle" font-size="9" font-weight="800" fill="#fff">C</text>
          <circle cx="18" cy="70" r="9" fill="${s.bin[3]==='1'?'#dc2626':'#cbd5e1'}"/><text x="18" y="73" text-anchor="middle" font-size="9" font-weight="800" fill="#fff">D</text>
          <g transform="rotate(${s.deg - 45} 70 70)">
            <rect x="64" y="34" width="12" height="72" rx="6" fill="#2563eb"/>
            <polygon points="70,26 62,40 78,40" fill="#dc2626"/>
          </g>
          <circle cx="70" cy="70" r="7" fill="#0f172a"/>
        </svg>
        <div style="flex:1;min-width:200px">
          <div class="v8-sim-narr" style="margin-top:0"><strong>Step ${st.idx+1} of 4:</strong> Output <code>${s.hex}</code> (<code>${s.bin}₂</code>) via ULN2003 driver energizes <strong>${s.coils}</strong>, locking the magnetic rotor cleanly between those poles! Send clockwise with <code>RR A</code> or counter-clockwise with <code>RL A</code>.</div>
        </div>
      </div>
      <div class="v8-sim-ctrl">
        <div class="v8-sim-btns">${STEP_SEQ.map((x,i)=>`<button type="button" class="v8-sbtn preset ${st.idx===i?'active':''}" data-on-click="v8SimAction('${sid}','set_idx',${i})">${x.hex}</button>`).join('')}</div>
        <button type="button" class="v8-sbtn primary" data-on-click="v8SimAction('${sid}','cycle',4)">Step CW →</button>
      </div>`;
  }

  // ---------- 8. IC 555 ASTABLE CYCLE SIMULATOR ----------
  const S555 = [
    { lbl:'1. Charging (Vc rises)', vc:'⅓VCC → ⅔VCC', out:'HIGH (+VCC)', q1:'OFF (Pin 7 open)', path:'VCC → R1 → R2 → C',
      txt:'Capacitor <code>C</code> charges through <strong>both <code>R1 + R2</code></strong>. Because <code>Vc</code> is below <code>⅔VCC</code>, the SR flip-flop keeps <strong>Output Pin 3 HIGH</strong> and Discharge BJT Q1 OFF.' },
    { lbl:'2. Hits ⅔VCC (Flip!)', vc:'Vc > ⅔VCC', out:'Flips LOW (0 V)', q1:'Turns ON!', path:'Comp 1 triggers R=1',
      txt:'The instant <code>Vc</code> crosses <strong><code>⅔VCC</code></strong>, Upper Comparator 1 flips HIGH, resetting the SR flip-flop (<code>Q̅ = 1</code>). Output Pin 3 snaps <strong>LOW</strong> and Pin 7 shorts to GND!' },
    { lbl:'3. Discharging (Vc falls)', vc:'⅔VCC → ⅓VCC', out:'LOW (0 V)', q1:'ON (sinking)', path:'C → R2 → Pin 7 → GND',
      txt:'Capacitor <code>C</code> now discharges through <strong><code>R2</code> ONLY</strong> into Pin 7. That is why <code>T_HIGH = 0.693(R1+R2)C</code> is ALWAYS slightly longer than <code>T_LOW = 0.693·R2·C</code> (duty cycle &gt; 50%)!' },
    { lbl:'4. Drops to ⅓VCC (Reset)', vc:'Vc < ⅓VCC', out:'Flips HIGH!', q1:'Turns OFF!', path:'Comp 2 triggers S=1',
      txt:'When <code>Vc</code> falls below <strong><code>⅓VCC</code></strong>, Lower Comparator 2 fires HIGH, setting the flip-flop again. Output jumps <strong>HIGH</strong> and the self-running cycle repeats forever!' }
  ];
  function render555(sid) {
    const hosts = window.__v8SyncHost ? [window.__v8SyncHost] : Array.from(document.querySelectorAll(`[data-v8sim="${sid}"]`));
    if (!hosts.length) return;
    const host = { set innerHTML(v){ hosts.forEach(h=>{ h.innerHTML = v; }); } };
    const st = _state[sid] || (_state[sid] = { idx:0 });
    const s = S555[st.idx];
    host.innerHTML = `
      <div class="v8-sim-head">
        <div class="v8-sim-title">〰️ Interactive IC 555 Astable Charge / Discharge Cycle</div>
        <span class="v8-phase-pill ${s.out.includes('HIGH')?'exec on':'on'}">OUT: ${s.out}</span>
      </div>
      <div class="v8-sim-body">
        <div class="v8-stat-grid" style="margin:4px 0">
          <div class="v8-stat-card" style="padding:10px"><div style="font-size:11px;color:var(--muted)">Capacitor Vc</div><div style="font-size:14px;font-weight:900;color:#2563eb;margin-top:3px">${s.vc}</div></div>
          <div class="v8-stat-card" style="padding:10px"><div style="font-size:11px;color:var(--muted)">Pin 3 Output</div><div style="font-size:14px;font-weight:900;color:${s.out.includes('HIGH')?'#059669':'#dc2626'};margin-top:3px">${s.out}</div></div>
          <div class="v8-stat-card" style="padding:10px"><div style="font-size:11px;color:var(--muted)">Pin 7 Discharge Q1</div><div style="font-size:13px;font-weight:800;margin-top:3px">${s.q1}</div></div>
          <div class="v8-stat-card" style="padding:10px"><div style="font-size:11px;color:var(--muted)">Current Path</div><div style="font-size:12px;font-weight:800;color:#7c3aed;margin-top:3px">${s.path}</div></div>
        </div>
        <div class="v8-sim-narr">${s.txt}</div>
      </div>
      <div class="v8-sim-ctrl">
        <div class="v8-sim-btns">${S555.map((x,i)=>`<button type="button" class="v8-sbtn preset ${st.idx===i?'active':''}" data-on-click="v8SimAction('${sid}','set_idx',${i})">Phase ${i+1}</button>`).join('')}</div>
        <button type="button" class="v8-sbtn primary" data-on-click="v8SimAction('${sid}','cycle',4)">Next Phase →</button>
      </div>`;
  }

  // ---------- 9. BJT VOLTAGE-DIVIDER BIAS STEPPER ----------
  const BJT_STEPS = [
    { lbl:'1. Find VTH', eq:'VTH = 12V × 10k / (40k + 10k) = 2.40 V', txt:'Convert base divider <code>R1 = 40 kΩ, R2 = 10 kΩ</code> (with <code>VCC = 12 V</code>) into its Thevenin voltage <strong><code>VTH = 2.40 V</code></strong>.' },
    { lbl:'2. Find RTH', eq:'RTH = (40k × 10k) / 50k = 8.0 kΩ', txt:'Thevenin resistance seen from the base terminal is <code>R1 ∥ R2 = 8.0 kΩ</code>.' },
    { lbl:'3. Find IB & IC', eq:'IB = (2.40 − 0.7) / [8k + 101×1k] = 15.6 μA → IC ≈ 1.56 mA', txt:'Apply KVL around the base-emitter loop (with <code>β = 100, RE = 1 kΩ, VBE = 0.7 V</code>). Notice <code>β·RE = 100 kΩ ≫ 8 kΩ</code>!' },
    { lbl:'4. Find VCE (Q-Point)', eq:'VCE = 12 − 1.56 mA × (3k + 1k) = 5.76 V (near VCC/2 = 6 V!)', txt:'With <code>RC = 3 kΩ</code>, <strong>Q-Point = (5.76 V, 1.56 mA)</strong> sits right in the middle of the active region — maximum undistorted AC swing!' },
    { lbl:'5. Double β to 200!', eq:'IC changes only from 1.56 mA → 1.63 mA (+4.5%!)', txt:'Even if you swap the transistor for one with <strong>100% higher β</strong>, <code>IC</code> barely budges by 4.5%! That is the magic of emitter-degeneration negative feedback.' }
  ];
  function renderBjt(sid) {
    const hosts = window.__v8SyncHost ? [window.__v8SyncHost] : Array.from(document.querySelectorAll(`[data-v8sim="${sid}"]`));
    if (!hosts.length) return;
    const host = { set innerHTML(v){ hosts.forEach(h=>{ h.innerHTML = v; }); } };
    const st = _state[sid] || (_state[sid] = { idx:0 });
    const s = BJT_STEPS[st.idx];
    host.innerHTML = `
      <div class="v8-sim-head">
        <div class="v8-sim-title">🎛️ Interactive BJT Voltage-Divider Q-Point Walkthrough</div>
        <span class="v8-phase-pill on">${s.lbl}</span>
      </div>
      <div class="v8-sim-body">
        <div class="v8-math-display" style="margin:4px 0;font-size:14.5px">${s.eq}</div>
        <div class="v8-sim-narr">${s.txt}</div>
      </div>
      <div class="v8-sim-ctrl">
        <div class="v8-sim-btns">${BJT_STEPS.map((x,i)=>`<button type="button" class="v8-sbtn preset ${st.idx===i?'active':''}" data-on-click="v8SimAction('${sid}','set_idx',${i})">${i+1}</button>`).join('')}</div>
        <button type="button" class="v8-sbtn primary" data-on-click="v8SimAction('${sid}','cycle',5)">Next Step →</button>
      </div>`;
  }

  // ---------- 10. OPTICAL FIBER TIR ANGLE SIMULATOR ----------
  const TIR_ANGLES = [
    { ang:68, state:'Refracts Out (Loss!)', col:'#dc2626', txt:'<code>θ = 68° &lt; θc (80.6°)</code>: The ray hits the core-cladding boundary too steeply and <strong>escapes into the cladding</strong>.' },
    { ang:80.6, state:'Critical Ray (Skims Boundary)', col:'#d97706', txt:'<code>θ = θc = sin⁻¹(1.46/1.48) = 80.6°</code>: The ray bends to <strong>90°</strong> and skims right along the glass boundary.' },
    { ang:84, state:'Total Internal Reflection ✓', col:'#059669', txt:'<code>θ = 84° &gt; θc (80.6°)</code>: <strong>100% reflected back inside the core!</strong> Light zips down kilometres of hair-thin silica fiber.' },
    { ang:87, state:'Low-Order TIR Mode ✓', col:'#2563eb', txt:'<code>θ = 87° ≫ θc</code>: Shallow grazing angle travels an even shorter path length — arrives faster with lower modal dispersion!' }
  ];
  function renderOfc(sid) {
    const hosts = window.__v8SyncHost ? [window.__v8SyncHost] : Array.from(document.querySelectorAll(`[data-v8sim="${sid}"]`));
    if (!hosts.length) return;
    const host = { set innerHTML(v){ hosts.forEach(h=>{ h.innerHTML = v; }); } };
    const st = _state[sid] || (_state[sid] = { idx:2 });
    const r = TIR_ANGLES[st.idx];
    const rayPts = r.ang < 80 ? '30,75 160,36 225,8' : (r.ang < 81 ? '30,75 160,36 420,36' : (r.ang < 86 ? '30,75 150,36 270,96 390,36 450,66' : '30,75 210,36 390,96 450,76'));
    host.innerHTML = `
      <div class="v8-sim-head">
        <div class="v8-sim-title">🔦 Interactive Optical Fiber TIR Angle Simulator (n₁=1.48, n₂=1.46, θc=80.6°)</div>
        <span class="v8-phase-pill on" style="background:${r.col};border-color:${r.col}">θ = ${r.ang}° · ${r.state}</span>
      </div>
      <div class="v8-sim-body">
        <svg viewBox="0 0 460 120" style="width:100%;max-width:520px;display:block;margin:0 auto 8px;border-radius:8px">
          <rect width="460" height="120" fill="#cbd5e1"/>
          <rect x="0" y="36" width="460" height="60" fill="#dbeafe" stroke="#2563eb" stroke-width="1.5"/>
          <line x1="0" y1="66" x2="460" y2="66" stroke="#64748b" stroke-dasharray="4 4"/>
          <polyline points="${rayPts}" fill="none" stroke="${r.col}" stroke-width="3.5"/>
          <text x="10" y="24" font-size="10" font-weight="800" fill="#334155">Cladding (n₂ = 1.46)</text>
          <text x="10" y="52" font-size="10" font-weight="800" fill="#1e3a8a">Core (n₁ = 1.48)</text>
        </svg>
        <div class="v8-sim-narr">${r.txt}</div>
      </div>
      <div class="v8-sim-ctrl">
        <div class="v8-sim-btns">${TIR_ANGLES.map((x,i)=>`<button type="button" class="v8-sbtn preset ${st.idx===i?'active':''}" data-on-click="v8SimAction('${sid}','set_idx',${i})">θ = ${x.ang}°</button>`).join('')}</div>
      </div>`;
  }

  // ---------- 11. SI PREFIX SCALE STEPPER ----------
  const SI_PREFS = [
    { sym:'p', name:'pico', pow:'10⁻¹²', ex:'22 pF ceramic crystal capacitor (used on 8051 XTAL pins!)' },
    { sym:'n', name:'nano', pow:'10⁻⁹', ex:'100 nF (0.1 μF) decoupling capacitor across IC VCC–GND' },
    { sym:'μ', name:'micro', pow:'10⁻⁶', ex:'1.085 μs = 1 machine cycle of 8051 @ 11.0592 MHz' },
    { sym:'m', name:'milli', pow:'10⁻³', ex:'15 mA safe LED forward current through a 220 Ω resistor' },
    { sym:'k', name:'kilo', pow:'10³', ex:'10 kΩ pull-up resistor on 8051 Port 0' },
    { sym:'M', name:'mega', pow:'10⁶', ex:'11.0592 MHz quartz crystal oscillator' },
    { sym:'G', name:'giga', pow:'10⁹', ex:'2.4 GHz Wi-Fi / Bluetooth microwave carrier' }
  ];
  function renderSi(sid) {
    const hosts = window.__v8SyncHost ? [window.__v8SyncHost] : Array.from(document.querySelectorAll(`[data-v8sim="${sid}"]`));
    if (!hosts.length) return;
    const host = { set innerHTML(v){ hosts.forEach(h=>{ h.innerHTML = v; }); } };
    const st = _state[sid] || (_state[sid] = { idx:2 });
    const p = SI_PREFS[st.idx];
    host.innerHTML = `
      <div class="v8-sim-head">
        <div class="v8-sim-title">📏 Interactive ECE SI Prefix Explorer (Powers of 10)</div>
        <span class="v8-phase-pill on">${p.name} (${p.sym}) = ${p.pow}</span>
      </div>
      <div class="v8-sim-body">
        <div class="v8-sim-narr" style="margin-top:0"><strong>${p.name.toUpperCase()} (<code>${p.sym}</code>) = <code>${p.pow}</code>:</strong> Real ECE lab example → ${p.ex}</div>
      </div>
      <div class="v8-sim-ctrl">
        <div class="v8-sim-btns">${SI_PREFS.map((x,i)=>`<button type="button" class="v8-sbtn preset ${st.idx===i?'active':''}" data-on-click="v8SimAction('${sid}','set_idx',${i})">${x.sym} (${x.pow})</button>`).join('')}</div>
      </div>`;
  }

  // ---------- 12. UNIVERSAL STEPPER (for all other 430 topics!) ----------
  function renderGeneric(sid) {
    const hosts = window.__v8SyncHost ? [window.__v8SyncHost] : Array.from(document.querySelectorAll(`[data-v8sim="${sid}"]`));
    if (!hosts.length) return;
    const host = { set innerHTML(v){ hosts.forEach(h=>{ h.innerHTML = v; }); } };
    const st = _state[sid];
    if (!st || !st.steps || !st.steps.length) return;
    const cur = st.steps[st.idx] || st.steps[0];
    host.innerHTML = `
      <div class="v8-sim-head">
        <div class="v8-sim-title">🧭 Interactive Step-by-Step Walkthrough</div>
        <span class="v8-phase-pill on">Step ${st.idx+1} of ${st.steps.length}</span>
      </div>
      <div class="v8-sim-body">
        <div class="v8-sim-phases" style="margin-bottom:8px">
          ${st.steps.map((_,i)=>`<span class="v8-phase-pill ${i===st.idx?'exec on':''}" style="cursor:pointer" data-on-click="v8SimAction('${sid}','set_idx',${i})">Step ${i+1}</span>`).join('')}
        </div>
        <div class="v8-sim-narr" style="margin-top:0">${cur}</div>
      </div>
      <div class="v8-sim-ctrl">
        <span style="font-size:11.5px;color:var(--muted)">${st.label || 'Click Next to follow how each step connects.'}</span>
        <div class="v8-sim-btns">
          <button type="button" class="v8-sbtn" data-on-click="v8SimAction('${sid}','gen_step',-1)">← Prev</button>
          <button type="button" class="v8-sbtn primary" data-on-click="v8SimAction('${sid}','gen_step',1)">Next →</button>
        </div>
      </div>`;
  }

  const RENDERERS = {
    '8085_fde': renderFde,
    '8085_ale': renderAle,
    '8051_ram': render8051Ram,
    '8051_addr': render8051Addr,
    '8051_delay': render8051Delay,
    '8051_timer': render8051Timer,
    '8051_iface': render8051Iface,
    '555_astable': render555,
    'bjt_bias': renderBjt,
    'ofc_tir': renderOfc,
    'si_prefix': renderSi,
    'generic': renderGeneric
  };

  window.v8SimPlaceholder = function(kind, opts) {
    const sid = 'v8s_' + kind + '_' + (++_simSeq);
    if (kind === 'generic' && opts && opts.steps) {
      _state[sid] = { kind:'generic', idx:0, steps:opts.steps, label:opts.label||'' };
    } else {
      _state[sid] = Object.assign({ kind }, kind==='8085_fde'?{preset:'add',idx:0}: kind==='8051_ram'?{bank:0}: kind==='8051_delay'?{xtal:11.0592,cnt:200}: kind==='ofc_tir'?{idx:2}: {idx:0});
    }
    // Render synchronously into initial HTML too so SSR/Node-vm assertions see the full simulator!
    const _h = { innerHTML: '' };
    const fn = RENDERERS[kind];
    if (fn) { window.__v8SyncHost = _h; try { fn(sid); } finally { window.__v8SyncHost = null; } }
    return `<div class="v8-sim" data-v8sim="${sid}" data-v8kind="${kind}">${_h.innerHTML || v8RenderSimStatic(sid, kind)}</div>`;
  };

  function v8RenderSimStatic(sid, kind) {
    const fake = { innerHTML: '' };
    const orig = document.querySelector;
    // Fast inline snapshot via tiny helper
    try {
      if (kind === '8085_fde') {
        const pr = FDE_PRESETS.add, s = pr.steps[0];
        return `<div class="v8-sim-head"><div class="v8-sim-title">⚡ Interactive CPU Cycle Simulator (Fetch – Decode – Execute)</div><div class="v8-sim-phases"><span class="v8-phase-pill on">Fetch</span><span class="v8-phase-pill decode">Decode</span><span class="v8-phase-pill exec">Execute</span></div></div><div class="v8-sim-body"><div class="v8-fde-grid"><div class="v8-sim-box"><div class="v8-sim-box-ttl"><span>Main memory</span><span>Address · Value</span></div>${pr.mem.map(([a,v])=>`<div class="v8-mem-row"><span>${a}</span><span>${v}</span></div>`).join('')}</div><div class="v8-bus-col"><div class="v8-bus-line addr">Address Bus →</div><div class="v8-bus-line data">↔ Data Bus ↔</div><div class="v8-bus-line ctrl">Control Bus</div></div><div class="v8-sim-box"><div class="v8-sim-box-ttl"><span>CPU (Intel 8085 Model)</span><span>Step 1/${pr.steps.length}</span></div><div class="v8-reg-grid"><div class="v8-reg hi"><b>PC</b><span>20</span></div><div class="v8-reg"><b>MAR</b><span>—</span></div><div class="v8-reg"><b>MDR</b><span>—</span></div><div class="v8-reg"><b>CIR</b><span>—</span></div><div class="v8-reg" style="grid-column:span 2"><b>CU</b><span>Idle</span></div><div class="v8-reg"><b>ALU</b><span>—</span></div><div class="v8-reg"><b>ACC</b><span>5</span></div></div><div style="margin-top:7px;font-size:10.5px;font-family:ui-monospace,monospace;display:flex;justify-content:space-between;padding:4px 7px;border-radius:6px;background:var(--surface-2,rgba(100,116,139,.08))"><span><b>Flags:</b></span><span>S=0 Z=0 AC=0 P=0 CY=0</span></div></div></div><div class="v8-sim-narr">${s.txt}</div></div><div class="v8-sim-ctrl"><div class="v8-sim-btns"><span style="font-size:11.5px;font-weight:700;color:var(--muted);margin-right:3px">Example:</span><button type="button" class="v8-sbtn preset" data-on-click="v8SimAction('${sid}','fde_preset','load')">Load</button><button type="button" class="v8-sbtn preset active" data-on-click="v8SimAction('${sid}','fde_preset','add')">Add</button><button type="button" class="v8-sbtn preset" data-on-click="v8SimAction('${sid}','fde_preset','branch')">Branch</button></div><div class="v8-sim-btns"><button type="button" class="v8-sbtn" data-on-click="v8SimAction('${sid}','fde_step',-1)">← Prev</button><button type="button" class="v8-sbtn primary" data-on-click="v8SimAction('${sid}','fde_step',1)">Next →</button><button type="button" class="v8-sbtn" data-on-click="v8SimAction('${sid}','fde_play')">▶ Auto</button><button type="button" class="v8-sbtn" data-on-click="v8SimAction('${sid}','fde_reset')">↺</button></div></div>`;
      }
    } catch(_){}
    return `<div style="padding:12px;font-size:12.5px;color:var(--muted)">Loading interactive simulator... <button type="button" class="v8-sbtn primary" data-on-click="v8HydrateSims()">Start</button></div>`;
  }

  window.v8HydrateSims = function() {
    document.querySelectorAll('[data-v8sim]').forEach(el => {
      const sid = el.getAttribute('data-v8sim');
      const kind = el.getAttribute('data-v8kind');
      const fn = RENDERERS[kind];
      if (fn) fn(sid);
    });
  };

  window.v8SimAction = function(sid, act, val) {
    const st = _state[sid];
    if (!st) return;
    if (act === 'fde_preset') { stopAuto(sid); st.preset = val; st.idx = 0; renderFde(sid); return; }
    if (act === 'fde_step') {
      stopAuto(sid);
      const len = FDE_PRESETS[st.preset].steps.length;
      st.idx = (st.idx + Number(val) + len) % len;
      renderFde(sid); return;
    }
    if (act === 'fde_reset') { stopAuto(sid); st.idx = 0; renderFde(sid); return; }
    if (act === 'fde_play') {
      if (_timers[sid]) { stopAuto(sid); renderFde(sid); return; }
      _timers[sid] = setInterval(() => {
        const len = FDE_PRESETS[st.preset].steps.length;
        st.idx = (st.idx + 1) % len;
        if (!document.querySelector(`[data-v8sim="${sid}"]`)) { stopAuto(sid); return; }
        renderFde(sid);
      }, 1700);
      renderFde(sid); return;
    }
    if (act === 'set_idx') { st.idx = Number(val); }
    else if (act === 'cycle') { st.idx = (st.idx + 1) % Number(val); }
    else if (act === 'set_bank') { st.bank = Number(val); }
    else if (act === 'set_xtal') { st.xtal = Number(val); }
    else if (act === 'set_cnt') { st.cnt = Number(val); }
    else if (act === 'gen_step') { const n = (st.steps||[]).length || 1; st.idx = (st.idx + Number(val) + n) % n; }
    const fn = RENDERERS[st.kind];
    if (fn) fn(sid);
  };
})();

/* ===== V8 HAND-AUTHORED EXEMPLAR LESSONS — COMPLETE EC-402 (ALL 6 UNITS) ===== */
(function(){
  window.V8_DEEP_LESSONS = window.V8_DEEP_LESSONS || {};

  // ---------------- UNIT 1: 1.1 8085 Microprocessor Architecture & μP vs μC ----------------
  window.V8_DEEP_LESSONS['ec402:u1:0'] = {
    title: '1.1 8085 Microprocessor Architecture & Microprocessor vs Microcontroller',
    lead: "Let's understand this topic from the beginning, as if you are learning microprocessors for the first time.",
    renderLearn: () => `
      <h3 class="v8-h3">1. First understand: What is a microprocessor?</h3>
      <p class="v8-p">Imagine a computer. You give it instructions such as adding two numbers, subtracting numbers, or comparing values.</p>
      <p class="v8-p">Who performs these operations? The <strong>CPU (Central Processing Unit)</strong>.</p>
      <p class="v8-p">A <strong>microprocessor</strong> is a programmable IC (Integrated Circuit) that contains the CPU on a single chip.</p>
      <p class="v8-p">However, the CPU alone cannot work as a complete computer. It needs memory to store instructions and data, and input/output devices to communicate with the outside world.</p>
      ${window.v8FigHtml('mp_system', 'Basic Microprocessor System — CPU connected to RAM, ROM, Input & Output via 3 System Buses', null, 'Vector Schematic')}
      <p class="v8-p">For example, in a basic microprocessor system:</p>
      <ul class="v8-ul">
        <li><strong>CPU</strong> processes instructions (fetch, decode, execute).</li>
        <li><strong>RAM</strong> temporarily stores working data while power is ON.</li>
        <li><strong>ROM</strong> permanently stores the program instructions.</li>
        <li><strong>Input devices</strong> (switches, keyboards, sensors) provide information.</li>
        <li><strong>Output devices</strong> (LEDs, LCDs, motors, speakers) display or act on results.</li>
      </ul>
      <div class="v8-simple"><strong>In simple words:</strong> A microprocessor is the brain of a computer system, but it needs other components around it to function as a complete system.</div>

      <h3 class="v8-h3">2. Microprocessor vs Microcontroller</h3>
      <p class="v8-p">You might wonder: <em>If a microprocessor needs external components, why not put everything inside one chip?</em></p>
      <p class="v8-p">That is exactly the idea behind a <strong>microcontroller</strong>.</p>
      <div class="v8-vs-grid">
        <div class="v8-vs-card">
          ${window.V8_SVGS.card_mp}
          <div class="v8-vs-title">Microprocessor (Intel 8085)</div>
          <div class="v8-vs-desc">CPU is on the chip. Memory (RAM/ROM) and peripherals (I/O ports, timers) are generally external chips wired on a PCB.</div>
        </div>
        <div class="v8-vs-card">
          ${window.V8_SVGS.card_mc}
          <div class="v8-vs-title">Microcontroller (Intel 8051)</div>
          <div class="v8-vs-desc">CPU, RAM, ROM, I/O ports, timers, and serial UART are all integrated into one compact chip.</div>
        </div>
      </div>
      <div class="v8-analogy">
        <strong>Real-world example — an automatic washing machine:</strong>
        <p class="v8-p" style="margin:6px 0 4px">It needs to:</p>
        <ol class="v8-ol" style="margin-bottom:4px">
          <li>Read water-level sensor information.</li>
          <li>Control the drum motor speed and direction.</li>
          <li>Manage washing and spin time.</li>
          <li>Open and close water inlet/drain valves.</li>
        </ol>
        A <strong>microcontroller</strong> handles all of these functions neatly and cheaply because processing, memory, and peripheral circuits live inside one single IC.
      </div>
      <h4 class="v8-h4">Detailed comparison</h4>
      <div class="v8-tbl-wrap"><table class="v8-tbl">
        <thead><tr><th>Feature</th><th>Microprocessor (μP)</th><th>Microcontroller (μC)</th></tr></thead>
        <tbody>
          <tr><td><strong>Main components</strong></td><td>CPU only</td><td>CPU + memory + peripherals</td></tr>
          <tr><td><strong>RAM</strong></td><td>Usually external</td><td>Usually internal (on-chip)</td></tr>
          <tr><td><strong>ROM</strong></td><td>Usually external</td><td>Usually internal (on-chip)</td></tr>
          <tr><td><strong>I/O ports</strong></td><td>External interface ICs (e.g. 8255)</td><td>Usually built-in bidirectional pins</td></tr>
          <tr><td><strong>Cost of system</strong></td><td>Often higher (more ICs &amp; PCB area)</td><td>Often lower (single chip solution)</td></tr>
          <tr><td><strong>Power consumption</strong></td><td>Often higher</td><td>Often lower (battery-friendly)</td></tr>
          <tr><td><strong>Application</strong></td><td>General-purpose computing (PCs)</td><td>Dedicated embedded systems</td></tr>
          <tr><td><strong>Classic example</strong></td><td>Intel 8085</td><td>Intel 8051</td></tr>
        </tbody>
      </table></div>
      <div class="v8-note"><strong>Important:</strong> These are typical differences, not absolute rules. Modern microprocessors (such as laptop/phone SoCs) can also integrate memory controllers and peripherals on-die.</div>

      <h3 class="v8-h3">3. Introduction to Intel 8085</h3>
      <p class="v8-p">The <strong>Intel 8085</strong> is an 8-bit microprocessor introduced by Intel (40-pin DIP package, single <code>+5 V</code> supply — the "5" in 8085 stands for its +5 V supply!, running at ~3 MHz clock).</p>
      <p class="v8-p">It is widely studied because its clean, transparent design helps us understand the fundamental operation of every modern CPU.</p>
      ${window.v8FigHtml('dip_8085', 'Intel 8085A 40-Pin DIP Package & Major Pin Groups', null, 'Vector Diagram')}
      <p class="v8-p">Let's understand its two most important specifications one by one.</p>

      <h4 class="v8-h4">Why is it called an 8-bit microprocessor?</h4>
      <p class="v8-p">Inside the 8085, the <strong>ALU (Arithmetic Logic Unit)</strong> processes <strong>8-bit data</strong> (1 byte) at a time.</p>
      <p class="v8-p">For example, suppose we ask the 8085 to add decimal <strong>5</strong> and <strong>3</strong>:</p>
      <div class="v8-bin-box">
        <div>&nbsp;&nbsp;00000101₂ &nbsp;=&nbsp; 5</div>
        <div>+ 00000011₂ &nbsp;=&nbsp; 3</div>
        <div class="v8-bin-sum">&nbsp;&nbsp;00001000₂ &nbsp;=&nbsp; 8</div>
      </div>
      <p class="v8-p">Because the internal data bus, accumulator, and ALU operate on 8 bits simultaneously, the 8085 is called an <strong>8-bit microprocessor</strong>.</p>

      <h4 class="v8-h4">What is a 16-bit address bus?</h4>
      <p class="v8-p">The <strong>address bus</strong> is used by the processor to point to a specific memory location — just like a house street address.</p>
      <p class="v8-p">The 8085 has <strong>16 address lines</strong>, labelled <code>A0</code> to <code>A15</code>. Each line can carry either <code>0</code> or <code>1</code>. Therefore, the total number of unique memory addresses is:</p>
      <div class="v8-math-display">2<sup>16</sup> = 65,536 locations = 64 KB &nbsp;(0000H to FFFFH)</div>
      <p class="v8-p">Since each address stores 1 byte and <code>1 KB = 1,024 bytes</code>, <code>65,536 ÷ 1,024 = 64 KB</code> of directly addressable memory space.</p>

      <h4 class="v8-h4">Understand the difference</h4>
      <div class="v8-stat-grid">
        <div class="v8-stat-card"><div class="v8-stat-big">8-bit</div><div class="v8-stat-lbl">Data processing width (how big each byte is)</div></div>
        <div class="v8-stat-card"><div class="v8-stat-big">16-bit</div><div class="v8-stat-lbl">Address width (how many memory locations exist)</div></div>
      </div>
      <p class="v8-p">An 8-bit processor can happily have a 16-bit address bus — they describe two completely different things!</p>

      <h3 class="v8-h3">4. Internal Architecture of 8085</h3>
      <p class="v8-p">The architecture diagram below shows how every section inside the 8085 chip connects via the 8-bit internal data bus. Toggle <strong>🌐 Online Reference</strong> when connected to inspect the classic Wikimedia Commons schematic side-by-side.</p>
      ${window.v8FigHtml('arch_8085', 'Internal Architecture of Intel 8085 Microprocessor', '8085_arch', 'Vector Architecture')}
      <p class="v8-p">Let's walk through each block carefully.</p>

      <h4 class="v8-h4">4.1 ALU – Arithmetic Logic Unit</h4>
      <p class="v8-p">The ALU is the calculation engine of the 8085. It combines input from the Accumulator and Temporary Register to perform two major categories of operations:</p>
      <div class="v8-vs-grid">
        <div class="v8-vs-card"><div class="v8-vs-title">Arithmetic operations</div><ul class="v8-ul" style="margin-bottom:0"><li>Addition (<code>ADD</code>, <code>ADC</code>)</li><li>Subtraction (<code>SUB</code>, <code>SBB</code>)</li><li>Increment (<code>INR</code>, <code>INX</code>)</li><li>Decrement (<code>DCR</code>, <code>DCX</code>)</li></ul></div>
        <div class="v8-vs-card"><div class="v8-vs-title">Logical operations</div><ul class="v8-ul" style="margin-bottom:0"><li>AND (<code>ANA</code>)</li><li>OR (<code>ORA</code>)</li><li>XOR (<code>XRA</code>)</li><li>Compare &amp; Rotate (<code>CMP</code>, <code>RLC</code>)</li></ul></div>
      </div>
      <p class="v8-p"><strong>Example:</strong> If the accumulator contains <code>5</code> and register B contains <code>3</code>, executing <code>ADD B</code> uses the ALU to compute <code>8</code> and update the flags automatically.</p>

      <h4 class="v8-h4">4.2 Accumulator (A)</h4>
      <p class="v8-p">The <strong>Accumulator (Register A)</strong> is an 8-bit register used to store one operand and automatically receive the result of almost every arithmetic and logical operation.</p>
      <div class="v8-simple"><strong>Think of it as:</strong> Your scratchpad right in front of the calculator — when two numbers are added, the answer lands back on that scratchpad.</div>

      <h4 class="v8-h4">4.3 General-purpose registers</h4>
      <p class="v8-p">The 8085 provides six 8-bit general-purpose registers: <strong>B, C, D, E, H, and L</strong>. They temporarily hold data inside the CPU (much faster than accessing external RAM).</p>
      <p class="v8-p">Whenever the program needs to hold a <strong>16-bit</strong> value (such as a memory address), neighboring registers combine into pairs:</p>
      <div class="v8-tbl-wrap"><table class="v8-tbl">
        <thead><tr><th>Register pair</th><th>High Byte</th><th>Low Byte</th><th>Combined Size</th><th>Typical Role</th></tr></thead>
        <tbody>
          <tr><td><strong>BC</strong></td><td>B</td><td>C</td><td>16-bit</td><td>General 16-bit counter / pointer</td></tr>
          <tr><td><strong>DE</strong></td><td>D</td><td>E</td><td>16-bit</td><td>Secondary data pointer</td></tr>
          <tr><td><strong>HL</strong></td><td>H</td><td>L</td><td>16-bit</td><td>Default memory pointer (<code>M</code> = RAM[HL])</td></tr>
        </tbody>
      </table></div>

      <h4 class="v8-h4">4.4 Program Counter (PC)</h4>
      <p class="v8-p">The <strong>Program Counter (PC)</strong> is a <strong>16-bit</strong> special-purpose register. It always holds the memory address of the <strong>next instruction</strong> to be fetched.</p>
      <div class="v8-analogy"><strong>Bookmark analogy:</strong> Imagine reading a textbook. Your bookmark holds the page number where you will continue reading next. After reading one byte of an instruction, the CPU automatically slides the PC forward by 1!</div>

      <h4 class="v8-h4">4.5 Stack Pointer (SP)</h4>
      <p class="v8-p">The <strong>Stack Pointer (SP)</strong> is also a <strong>16-bit</strong> register. It stores the address of the <strong>top of the stack</strong> — a reserved region of RAM working in <strong>LIFO</strong> (Last-In, First-Out) order, like a vertical stack of dinner plates.</p>
      <p class="v8-p">Whenever you call a subroutine (<code>CALL</code>) or service an interrupt, the 8085 saves the return address onto the stack and pulls it back on <code>RET</code> so it resumes right where it left off.</p>

      <h4 class="v8-h4">4.6 Flag register</h4>
      <p class="v8-p">The 8085 contains <strong>five condition flags</strong> inside an 8-bit status register (bits D5, D3, D1 are unused). Together, <code>A + Flags</code> form the 16-bit <strong>PSW (Program Status Word)</strong>. Each flag flips to <code>1</code> (set) or <code>0</code> (reset) based on the latest ALU result:</p>
      <div class="v8-tbl-wrap"><table class="v8-tbl">
        <thead><tr><th>Flag</th><th>Bit</th><th>Meaning</th><th>When does it become 1?</th></tr></thead>
        <tbody>
          <tr><td><strong>S</strong></td><td>D7</td><td>Sign</td><td>MSB (D7) of result is 1 (negative in 2's complement)</td></tr>
          <tr><td><strong>Z</strong></td><td>D6</td><td>Zero</td><td>Entire 8-bit result equals <code>00H</code></td></tr>
          <tr><td><strong>AC</strong></td><td>D4</td><td>Auxiliary Carry</td><td>Carry generated from bit D3 to D4 (lower to upper nibble — used by BCD <code>DAA</code>!)</td></tr>
          <tr><td><strong>P</strong></td><td>D2</td><td>Parity</td><td>Result has an <strong>even</strong> number of <code>1</code> bits</td></tr>
          <tr><td><strong>CY</strong></td><td>D0</td><td>Carry</td><td>Carry out of MSB (D7) in addition, or borrow in subtraction</td></tr>
        </tbody>
      </table></div>
      <p class="v8-p"><strong>Quick worked example:</strong> Suppose <code>A = 05H</code> and we execute <code>SUB A</code> (<code>5 − 5 = 00000000₂</code>). Then <strong>Z = 1</strong> (result is zero!), <strong>P = 1</strong> (zero 1-bits is even!), <strong>S = 0</strong>, <strong>CY = 0</strong>.</p>

      <h3 class="v8-h3">5. Multiplexed Address and Data Bus</h3>
      <p class="v8-p">This is one of the most important concepts in 8085 architecture.</p>
      <p class="v8-p">The lower eight bus pins, <strong><code>AD0–AD7</code></strong>, perform <strong>two different jobs</strong> at different instants of time:</p>
      <ul class="v8-ul">
        <li>Carry the <strong>lower 8 bits of the memory address</strong> (<code>A0–A7</code>) during clock cycle T1.</li>
        <li>Carry <strong>8-bit data</strong> (<code>D0–D7</code>) during clock cycles T2 and T3.</li>
      </ul>
      <p class="v8-q">Why use the same pins for two purposes?</p>
      <p class="v8-p">To <strong>reduce the number of physical pins</strong> on the IC package! Without multiplexing, the 8085 would have needed 48 pins instead of fitting into a compact, affordable 40-pin DIP.</p>
      <p class="v8-q">But there is a problem: How does external memory distinguish between address and data?</p>
      <p class="v8-p">The 8085 sends a special strobe signal called <strong>ALE (Address Latch Enable, Pin 30)</strong> to an external octal latch IC (such as <strong>74LS373</strong>).</p>
      ${window.v8FigHtml('ale_demux', 'Demultiplexing AD0–AD7 Using ALE & External 74LS373 Octal Latch', null, 'Vector Circuit')}
      <ol class="v8-ol">
        <li>Initially (T1), <code>AD0–AD7</code> carries the lower address byte (<code>A0–A7</code>).</li>
        <li><strong>ALE goes HIGH</strong> to inform external hardware that an address is on the bus.</li>
        <li>The external <code>74LS373</code> latch grabs and locks <code>A0–A7</code> when ALE falls back LOW.</li>
        <li>Now the same <code>AD0–AD7</code> pins are free to transfer 8-bit data (<code>D0–D7</code>)!</li>
      </ol>
      ${window.v8SimPlaceholder('8085_ale')}
      <div class="v8-simple"><strong>In simple words:</strong> ALE acts like a camera shutter — it snaps and freezes the lower address inside the latch so the same wires can immediately carry data.</div>

      <h3 class="v8-h3">6. Interrupts in 8085</h3>
      <p class="v8-p">What happens if the processor is executing one program and an urgent external device (like a power-fail detector or keyboard press) needs immediate attention?</p>
      <p class="v8-p">An <strong>interrupt</strong> lets that device pause the main program, run a short handler routine (ISR), and return cleanly to where the CPU stopped.</p>
      <p class="v8-p">The 8085 has <strong>five hardware interrupt pins</strong>, ranked below from highest to lowest priority:</p>
      <div class="v8-prio-list">
        <div class="v8-prio-item top"><span class="v8-prio-rank">1</span><div><strong>TRAP</strong> (Vector: <code>0024H</code>)<div style="font-size:12px;color:var(--muted)">Cannot be disabled by software — edge + level triggered. Used for emergencies (power failure).</div></div><span class="v8-prio-tag">Non-maskable · Highest</span></div>
        <div class="v8-prio-item p2"><span class="v8-prio-rank">2</span><div><strong>RST 7.5</strong> (Vector: <code>003CH</code>)<div style="font-size:12px;color:var(--muted)">Rising-edge triggered (remembers a brief pulse via internal flip-flop).</div></div><span class="v8-prio-tag">Maskable · Vectored</span></div>
        <div class="v8-prio-item p3"><span class="v8-prio-rank">3</span><div><strong>RST 6.5</strong> (Vector: <code>0034H</code>)<div style="font-size:12px;color:var(--muted)">High-level triggered hardware interrupt.</div></div><span class="v8-prio-tag">Maskable · Vectored</span></div>
        <div class="v8-prio-item p4"><span class="v8-prio-rank">4</span><div><strong>RST 5.5</strong> (Vector: <code>002CH</code>)<div style="font-size:12px;color:var(--muted)">High-level triggered hardware interrupt.</div></div><span class="v8-prio-tag">Maskable · Vectored</span></div>
        <div class="v8-prio-item"><span class="v8-prio-rank">5</span><div><strong>INTR</strong> (External vector via <code>INTA̅</code>)<div style="font-size:12px;color:var(--muted)">General-purpose interrupt; lowest priority. Device must supply the RST/CALL opcode.</div></div><span class="v8-prio-tag">Maskable · Non-vectored</span></div>
      </div>
      <div class="v8-note"><strong>Easy vector trick:</strong> Multiply the RST number by <code>8</code> and convert to hex! Example: <code>7.5 × 8 = 60 = 003CH</code>, <code>6.5 × 8 = 52 = 0034H</code>, <code>5.5 × 8 = 44 = 002CH</code>, <code>TRAP (4.5) × 8 = 36 = 0024H</code>!</div>

      <h3 class="v8-h3">7. How all these parts work together</h3>
      <p class="v8-p">Let's imagine the 8085 needs to add two numbers stored in memory. Step through the <strong>live simulator below</strong> — try switching between <strong>Load</strong>, <strong>Add</strong>, and <strong>Branch</strong> examples, or hit <strong>▶ Auto</strong> to watch the buses and registers light up!</p>
      ${window.v8SimPlaceholder('8085_fde')}
      <p class="v8-p">The basic process follows six repeating steps:</p>
      <ol class="v8-ol">
        <li><strong>PC</strong> identifies the address of the next instruction.</li>
        <li>The processor <strong>fetches</strong> the instruction from memory over the Address &amp; Data buses.</li>
        <li>The <strong>Control Unit decodes</strong> the opcode to see what operation is requested.</li>
        <li>The <strong>ALU performs</strong> the required arithmetic or logical operation.</li>
        <li>The result is stored in the <strong>Accumulator</strong> (and flags update automatically).</li>
        <li>The processor moves to the next instruction address in <strong>PC</strong>.</li>
      </ol>
      <div class="v8-simple"><strong>Summary:</strong> This continuous loop is called the <strong>Fetch–Decode–Execute cycle</strong> — and it is how every CPU on Earth runs code, millions or billions of times per second.</div>

      <h3 class="v8-h3">8. Common mistakes beginners make</h3>
      <ul class="v8-ul">
        <li><strong>Mixing up data width and address width:</strong> Saying "8085 is 16-bit because it has 16 address lines." <em>Wrong!</em> CPU bit-width is decided by its <strong>ALU/data bus (8-bit)</strong>, not the address bus (16-bit).</li>
        <li><strong>Forgetting the external latch on AD0–AD7:</strong> Wiring <code>AD0–AD7</code> directly to memory address pins fails because data overwrites the address in T2. You must demultiplex with <strong>ALE + 74LS373</strong>.</li>
        <li><strong>Assuming Z = 0 means zero:</strong> Opposite! When the result is zero (<code>00H</code>), the Zero flag becomes <strong>Z = 1</strong> ("yes, it IS zero").</li>
        <li><strong>Thinking INTR is vectored:</strong> Only <code>TRAP, RST 7.5, RST 6.5, RST 5.5</code> have fixed internal vector addresses; <code>INTR</code> is <strong>non-vectored</strong>.</li>
      </ul>

      <h3 class="v8-h3">9. Check your understanding</h3>
      <div class="v8-qa-list">
        <details class="v8-qa-card"><summary><strong>Q1.</strong> Why can the 8085 address 64 KB of memory even though it is an 8-bit processor? (Reveal Answer ▾)</summary><div class="v8-qa-ans">Because memory capacity depends on the <strong>16-bit address bus</strong> (<code>2¹⁶ = 65,536 bytes = 64 KB</code>). "8-bit" refers to its ALU and data bus width (1 byte processed at a time).</div></details>
        <details class="v8-qa-card"><summary><strong>Q2.</strong> What happens to the <code>S, Z, P</code> flags if the accumulator holds <code>08H</code> and we subtract <code>08H</code>? (Reveal Answer ▾)</summary><div class="v8-qa-ans">Result = <code>00H</code> (<code>00000000₂</code>). Therefore <strong>Z = 1</strong> (result is zero), <strong>S = 0</strong> (MSB is 0), and <strong>P = 1</strong> (0 ones is even parity).</div></details>
        <details class="v8-qa-card"><summary><strong>Q3.</strong> Why is <code>TRAP</code> chosen for a power-failure warning circuit instead of <code>INTR</code>? (Reveal Answer ▾)</summary><div class="v8-qa-ans">Because <code>TRAP</code> has the <strong>highest priority</strong> and is <strong>non-maskable</strong> — even if the programmer ran <code>DI</code> (Disable Interrupts), <code>TRAP</code> still fires immediately to save critical data.</div></details>
      </div>`,
    renderRev: () => `
      <div class="v8-rev-panel">
        <div class="v8-rev-card"><div class="v8-rev-card-ttl">Important Definitions</div><ul class="v8-ul" style="margin:0 0 0 18px"><li><strong>Microprocessor (μP):</strong> Single-chip programmable CPU requiring external RAM, ROM &amp; I/O.</li><li><strong>Microcontroller (μC):</strong> Single-chip computer integrating CPU + RAM + ROM + I/O + Timers.</li><li><strong>ALE:</strong> Address Latch Enable (Pin 30) — separates multiplexed <code>AD0–AD7</code> using an external latch.</li><li><strong>Interrupt:</strong> Hardware/software signal pausing main program to run an urgent ISR.</li></ul></div>
        <div class="v8-rev-card"><div class="v8-rev-card-ttl">Key Specifications (Intel 8085A)</div><ul class="v8-ul" style="margin:0 0 0 18px"><li>Data bus: <strong>8-bit</strong> · Address bus: <strong>16-bit</strong> (<code>2¹⁶ = 64 KB</code>, <code>0000H–FFFFH</code>)</li><li>Package: <strong>40-pin DIP</strong> · Supply: <strong>+5 V</strong> · Clock: <strong>~3 MHz</strong> (6 MHz crystal ÷ 2)</li><li>Registers: <strong>A</strong> (8-bit), 6 GP (<strong>B, C, D, E, H, L</strong> → pairs <strong>BC, DE, HL</strong>), <strong>SP</strong> (16-bit), <strong>PC</strong> (16-bit)</li><li>Flags (5): <strong>S, Z, AC, P, CY</strong> · Hardware Interrupts (5): <strong>TRAP, RST 7.5, 6.5, 5.5, INTR</strong></li></ul></div>
        <div class="v8-rev-card"><div class="v8-rev-card-ttl">Important Formulas</div><div class="v8-math-display" style="margin:4px 0;font-size:13.5px">Memory = 2<sup>16</sup> = 65,536 B = 64 KB &nbsp;|&nbsp; Vector = RST# × 8 (hex) &nbsp;|&nbsp; f<sub>clk</sub> = f<sub>xtal</sub> / 2</div></div>
        <div class="v8-rev-card"><div class="v8-rev-card-ttl">Quick Comparison Table</div><div class="v8-tbl-wrap" style="margin:4px 0"><table class="v8-tbl"><thead><tr><th>Item</th><th>8085 (μP)</th><th>8051 (μC)</th></tr></thead><tbody><tr><td>On-chip RAM/ROM</td><td>No (external)</td><td>Yes (128 B / 4 KB)</td></tr><tr><td>I/O &amp; Timers</td><td>External ICs</td><td>Built-in (4 ports, 2 timers)</td></tr><tr><td>Best for</td><td>General computing</td><td>Embedded control</td></tr></tbody></table></div></div>
        <div class="v8-rev-card"><div class="v8-rev-card-ttl">Quick Memory Tricks</div><ul class="v8-ul" style="margin:0 0 0 18px"><li><strong>5 Flags:</strong> <em>"<strong>S</strong>tudents <strong>Z</strong>oom <strong>A</strong>cross <strong>P</strong>hysics <strong>C</strong>lass"</em> → <code>S, Z, AC, P, CY</code>.</li><li><strong>Vector Formula:</strong> Multiply by 8 → <code>4.5×8=36 (0024H TRAP)</code>, <code>5.5→002CH</code>, <code>6.5→0034H</code>, <code>7.5→003CH</code>.</li><li><strong>"5" in 8085:</strong> Needs only a single <strong>+5 V</strong> power supply!</li></ul></div>
        <div class="v8-rev-card"><div class="v8-rev-card-ttl">Rapid Practice Q&amp;A</div><div class="v8-qa-list"><details class="v8-qa-card"><summary>1. Highest priority non-maskable interrupt in 8085? — Answer ▾</summary><div class="v8-qa-ans"><code>TRAP</code> (vector <code>0024H</code>).</div></details><details class="v8-qa-card"><summary>2. IC used with ALE to demultiplex AD0–AD7? — Answer ▾</summary><div class="v8-qa-ans"><code>74LS373</code> (octal D-type transparent latch).</div></details><details class="v8-qa-card"><summary>3. Size of PC, SP, and HL pair? — Answer ▾</summary><div class="v8-qa-ans">All three are <strong>16-bit</strong> registers.</div></details></div></div>
      </div>`
  };

  // ---------------- UNIT 2: 2.1 8051 Architecture, Memory Map & Ports ----------------
  window.V8_DEEP_LESSONS['ec402:u2:0'] = {
    title: '2.1 8051 Microcontroller Architecture, Memory Map & Ports',
    lead: "Now that you know what a microprocessor is, let's open up the Intel 8051 — the world's most famous 8-bit microcontroller — and see how an entire computer fits inside a single 40-pin IC.",
    renderLearn: () => `
      <h3 class="v8-h3">1. First understand: Why did Intel design the 8051?</h3>
      <p class="v8-p">With the 8085, building even a simple traffic-light controller required a CPU chip, a ROM chip, a RAM chip, an ALE latch, an address decoder, and an 8255 I/O chip — bulky, expensive, and power-hungry.</p>
      <p class="v8-p">In 1981, Intel released the <strong>8051 (MCS-51 family)</strong>: a complete, self-contained embedded computer on <strong>one 40-pin IC</strong>. Drop in a quartz crystal, two 33 pF capacitors, a reset circuit, and +5 V — and it runs!</p>
      ${window.v8FigHtml('arch_8051', 'Intel 8051 Single-Chip Harvard Architecture Block Diagram', '8051_arch', 'Vector Architecture')}
      <div class="v8-stat-grid">
        <div class="v8-stat-card"><div class="v8-stat-big">4 KB</div><div class="v8-stat-lbl">On-chip ROM (Code memory)</div></div>
        <div class="v8-stat-card"><div class="v8-stat-big">128 B</div><div class="v8-stat-lbl">On-chip RAM (Data memory)</div></div>
        <div class="v8-stat-card"><div class="v8-stat-big">32 Pins</div><div class="v8-stat-lbl">4 Parallel I/O Ports (P0–P3)</div></div>
        <div class="v8-stat-card"><div class="v8-stat-big">2 × 16b</div><div class="v8-stat-lbl">Built-in Timers + Full-Duplex UART</div></div>
      </div>

      <h3 class="v8-h3">2. Harvard vs Von Neumann Memory Architecture</h3>
      <p class="v8-p">Unlike the 8085 (Von Neumann — one shared memory space for both instructions and data), the 8051 uses <strong>Harvard architecture</strong>: <strong>Code memory (ROM)</strong> and <strong>Data memory (RAM)</strong> have separate address spaces and separate read control lines (<code>PSEN̅</code> for code, <code>RD̅/WR̅</code> for data).</p>
      <div class="v8-simple"><strong>In simple words:</strong> Think of a chef holding a permanent <em>recipe book</em> (ROM) in one hand and writing temporary <em>grocery counts</em> on a whiteboard (RAM) with the other. Even if both start at "Page 0", they never overwrite each other!</div>

      <h3 class="v8-h3">3. Key Internal CPU Registers of 8051</h3>
      <div class="v8-tbl-wrap"><table class="v8-tbl">
        <thead><tr><th>Register</th><th>Size</th><th>Purpose &amp; Beginner Tip</th></tr></thead>
        <tbody>
          <tr><td><strong>A (Accumulator)</strong></td><td>8-bit</td><td>Primary workspace for ALU math, logic, and data movement.</td></tr>
          <tr><td><strong>B Register</strong></td><td>8-bit</td><td>Partner of A for hardware multiply (<code>MUL AB</code>) &amp; divide (<code>DIV AB</code>) — the 8085 didn't have these!</td></tr>
          <tr><td><strong>DPTR (DPH:DPL)</strong></td><td>16-bit</td><td>Data Pointer used to reach external 64 KB RAM/ROM and lookup tables.</td></tr>
          <tr><td><strong>PC</strong></td><td>16-bit</td><td>Program Counter — starts at <code>0000H</code> on reset; holds next instruction address.</td></tr>
          <tr><td><strong>SP</strong></td><td>8-bit</td><td>Stack Pointer — starts at <strong><code>07H</code></strong> on reset! Grows <em>upward</em> (<code>PUSH</code> increments SP first: <code>08H, 09H...</code>).</td></tr>
          <tr><td><strong>PSW</strong></td><td>8-bit</td><td>Program Status Word holding flags: <code>CY, AC, F0, RS1, RS0, OV, —, P</code>.</td></tr>
        </tbody>
      </table></div>

      <h3 class="v8-h3">4. Inside the 128-Byte Internal RAM (00H – 7FH)</h3>
      <p class="v8-p">The 8051's internal RAM is brilliantly partitioned into <strong>three zones</strong>:</p>
      <ol class="v8-ol">
        <li><strong><code>00H – 1FH</code> (32 bytes): Four Register Banks</strong> (Bank 0–3, each containing <code>R0–R7</code>).</li>
        <li><strong><code>20H – 2FH</code> (16 bytes): Bit-Addressable RAM</strong> — 128 individual bits (<code>00H–7FH</code>) that you can flip with <code>SETB</code> / <code>CLR</code>!</li>
        <li><strong><code>30H – 7FH</code> (80 bytes): General-Purpose Scratchpad RAM</strong> — ideal for variables and stack.</li>
      </ol>
      <p class="v8-p">Above <code>7FH</code> (<code>80H – FFH</code>) live the <strong>21 SFRs (Special Function Registers)</strong> like <code>P0 (80H), SP (81H), P1 (90H), TMOD (89H), SBUF (99H), ACC (E0H)</code>.</p>
      <p class="v8-p">Try toggling the active Register Bank below using <code>RS1</code> and <code>RS0</code> in <code>PSW</code>:</p>
      ${window.v8SimPlaceholder('8051_ram')}

      <h3 class="v8-h3">5. The Four I/O Ports (P0, P1, P2, P3)</h3>
      <p class="v8-p">Every port is 8 bits wide (32 pins total). To read a pin as an <strong>input</strong>, always write <code>1</code> (<code>FFH</code>) to that port first!</p>
      ${window.v8FigHtml('ports_8051', 'Why Port 0 Requires External 10 kΩ Pull-Up Resistors', null, 'Vector Circuit')}
      <div class="v8-tbl-wrap"><table class="v8-tbl">
        <thead><tr><th>Port</th><th>Pins</th><th>Pull-Ups?</th><th>Alternate Dual Function</th></tr></thead>
        <tbody>
          <tr><td><strong>P0</strong></td><td>32–39</td><td><strong>External 10 kΩ needed!</strong></td><td>Multiplexed <code>AD0–AD7</code> for external memory</td></tr>
          <tr><td><strong>P1</strong></td><td>1–8</td><td>Internal ✓</td><td>Pure general-purpose I/O only</td></tr>
          <tr><td><strong>P2</strong></td><td>21–28</td><td>Internal ✓</td><td>Upper address bus <code>A8–A15</code></td></tr>
          <tr><td><strong>P3</strong></td><td>10–17</td><td>Internal ✓</td><td><code>RXD, TXD, INT0̅, INT1̅, T0, T1, WR̅, RD̅</code></td></tr>
        </tbody>
      </table></div>
      <div class="v8-note"><strong>Classic exam &amp; lab trap:</strong> If an LED wired to <strong>Port 0</strong> never lights up as a logic HIGH output, 99% of the time you forgot the <strong>external 10 kΩ pull-up resistor network</strong>! Also remember <code>EA̅</code> (Pin 31): tie to <strong>+5 V</strong> to execute from internal 4 KB ROM, or GND to force external ROM.</div>`,
    renderRev: () => `
      <div class="v8-rev-panel">
        <div class="v8-rev-card"><div class="v8-rev-card-ttl">8051 Key Specs at a Glance</div><ul class="v8-ul" style="margin:0 0 0 18px"><li>8-bit Harvard μC · 40-pin DIP · +5 V · 4 KB ROM · 128 B RAM · 21 SFRs (80H–FFH)</li><li>32 I/O pins (P0 open-drain → external 10 kΩ pull-up!) · 2× 16-bit Timers · Full-duplex UART</li><li>Reset defaults: <code>PC = 0000H</code>, <strong><code>SP = 07H</code></strong>, <code>P0–P3 = FFH</code> (input mode!), Bank 0 selected.</li></ul></div>
        <div class="v8-rev-card"><div class="v8-rev-card-ttl">Internal RAM Map</div><div class="v8-math-display" style="font-size:13px">00H–1FH: 4 Reg Banks | 20H–2FH: 128 Bits | 30H–7FH: Scratchpad | 80H–FFH: SFRs</div></div>
        <div class="v8-rev-card"><div class="v8-rev-card-ttl">PSW Flags (D0H)</div><p class="v8-p" style="margin:0"><code>CY (D7) · AC (D6) · F0 (D5) · RS1 (D4) · RS0 (D3) · OV (D2) · — (D1) · P (D0)</code>. <strong>No Zero flag in PSW!</strong> (8051 uses <code>JZ / JNZ</code> directly on A!)</p></div>
        <div class="v8-rev-card"><div class="v8-rev-card-ttl">P3 Alternate Functions Memory Trick</div><p class="v8-p" style="margin:0"><em>"<strong>R</strong>eally <strong>T</strong>iny <strong>I</strong>Cs <strong>I</strong>nclude <strong>T</strong>imers, <strong>T</strong>riggers, <strong>W</strong>rite &amp; <strong>R</strong>ead"</em> → <code>RXD, TXD, INT0, INT1, T0, T1, WR, RD</code> (P3.0 → P3.7).</p></div>
      </div>`
  };

  // ---------------- UNIT 3: 3.1 8051 Addressing Modes & Key Instructions ----------------
  window.V8_DEEP_LESSONS['ec402:u3:0'] = {
    title: '3.1 8051 Addressing Modes & Key Instructions',
    lead: "Every instruction tells the CPU two things: WHAT to do (opcode) and WHERE to find the data (operand). Let's master all five ways the 8051 finds its data.",
    renderLearn: () => `
      <h3 class="v8-h3">1. What is an addressing mode?</h3>
      <p class="v8-p">Suppose I ask you to bring me a notebook. I could hand it directly to you, point to your desk, tell you "Locker #40", or hand you a slip of paper containing the locker number.</p>
      <p class="v8-p">Those different ways of specifying <em>where the operand lives</em> are called <strong>addressing modes</strong>.</p>

      <h3 class="v8-h3">2. The Five Addressing Modes of 8051</h3>
      <p class="v8-p">Click each mode below to trace the exact instruction, source location, CPU result, and everyday analogy:</p>
      ${window.v8SimPlaceholder('8051_addr')}
      <div class="v8-tbl-wrap"><table class="v8-tbl">
        <thead><tr><th>Mode</th><th>Syntax Clue</th><th>Example</th><th>Bytes / Speed</th></tr></thead>
        <tbody>
          <tr><td><strong>Immediate</strong></td><td><code>#</code> sign</td><td><code>MOV A, #55H</code></td><td>2 B · Fast</td></tr>
          <tr><td><strong>Register</strong></td><td><code>R0–R7</code></td><td><code>ADD A, R2</code></td><td>1 B · Fastest (1 MC)</td></tr>
          <tr><td><strong>Direct</strong></td><td>Address (no <code>#</code>)</td><td><code>MOV A, 40H</code></td><td>2 B · Internal RAM / SFR</td></tr>
          <tr><td><strong>Register Indirect</strong></td><td><code>@R0</code> or <code>@R1</code></td><td><code>MOV A, @R0</code></td><td>1 B · Loops / Arrays!</td></tr>
          <tr><td><strong>Indexed</strong></td><td><code>@A+DPTR</code> or <code>@A+PC</code></td><td><code>MOVC A, @A+DPTR</code></td><td>1 B · ROM Look-up tables</td></tr>
        </tbody>
      </table></div>
      <div class="v8-note"><strong>#1 Beginner Bug:</strong> <code>MOV A, #40H</code> loads the literal number <strong>40H</strong>. <code>MOV A, 40H</code> (missing <code>#</code>!) reads whatever sits inside <strong>RAM location 40H</strong>! Always double-check that <code>#</code> symbol!</div>

      <h3 class="v8-h3">3. MOV vs MOVX vs MOVC — Know the exact difference!</h3>
      <div class="v8-stat-grid">
        <div class="v8-stat-card"><div class="v8-stat-big" style="font-size:21px">MOV</div><div class="v8-stat-lbl">Internal RAM / SFR only (<code>00H–FFH</code>)</div></div>
        <div class="v8-stat-card"><div class="v8-stat-big" style="font-size:21px">MOVX</div><div class="v8-stat-lbl">External RAM (X = eXternal, via <code>@DPTR</code>)</div></div>
        <div class="v8-stat-card"><div class="v8-stat-big" style="font-size:21px">MOVC</div><div class="v8-stat-lbl">Code ROM (C = Code, read-only tables)</div></div>
      </div>

      <h3 class="v8-h3">4. Most Important Instruction Groups (With Examples)</h3>
      <ul class="v8-ul">
        <li><strong>Arithmetic:</strong> <code>ADD A, R1</code>, <code>ADDC</code> (with carry for 16-bit math), <code>SUBB A, R1</code> (always <code>CLR C</code> first!), <code>MUL AB</code> (16-bit product: low byte in <strong>A</strong>, high byte in <strong>B</strong>!), <code>DIV AB</code> (quotient in <strong>A</strong>, remainder in <strong>B</strong>!), <code>DA A</code> (BCD decimal adjust after ADD).</li>
        <li><strong>Logical:</strong> <code>ANL</code> (mask bits), <code>ORL</code> (set bits), <code>XRL</code> (toggle bits), <code>CPL A</code> (1's complement), <code>RL A / RR A</code> (rotate), <code>SWAP A</code> (exchanges lower &amp; upper 4-bit nibbles!).</li>
        <li><strong>Boolean (Single-Bit Power!):</strong> <code>SETB P1.0</code> (turn LED ON), <code>CLR P1.0</code> (OFF), <code>CPL P1.0</code> (blink!), <code>JB P2.0, LABEL</code> (jump if switch HIGH).</li>
        <li><strong>Loop &amp; Branch:</strong> <code>DJNZ R0, LOOP</code> (decrement &amp; jump if not zero — 1 instruction does a whole <code>for</code> loop!), <code>CJNE A, #0AH, NEXT</code> (compare &amp; jump if not equal), <code>SJMP</code> (±128 B), <code>AJMP</code> (2 KB), <code>LJMP</code> (64 KB).</li>
      </ul>

      <h3 class="v8-h3">5. Worked Trace Example</h3>
      <div class="v8-code">MOV A, #25      ; A = 25 (19H)
MOV B, #10      ; B = 10 (0AH)
DIV AB          ; 25 ÷ 10 → Quotient A = 2, Remainder B = 5!</div>
      <div class="v8-simple"><strong>In simple words:</strong> Just <code>DIV AB</code> splits any two-digit binary count into its tens digit (<code>A = 2</code>) and ones digit (<code>B = 5</code>) for a 7-segment display or LCD!</div>`,
    renderRev: () => `
      <div class="v8-rev-panel">
        <div class="v8-rev-card"><div class="v8-rev-card-ttl">5 Addressing Modes</div><p class="v8-p" style="margin:0">Immediate (<code>#data</code>) · Register (<code>Rn</code>) · Direct (<code>addr</code>) · Indirect (<code>@R0/@R1</code> only — NEVER <code>@R2</code>!) · Indexed (<code>@A+DPTR</code>).</p></div>
        <div class="v8-rev-card"><div class="v8-rev-card-ttl">Golden Rules</div><ul class="v8-ul" style="margin:0 0 0 18px"><li>Always run <code>CLR C</code> before single-byte <code>SUBB</code> (8051 has no plain <code>SUB</code>!).</li><li><code>MUL AB</code> → Low byte in <strong>A</strong>, High byte in <strong>B</strong> (OV=1 if B≠0).</li><li><code>DIV AB</code> → Quotient in <strong>A</strong>, Remainder in <strong>B</strong> (OV=1 if B=0).</li><li><code>MOV</code> = Internal RAM · <code>MOVX</code> = External RAM · <code>MOVC</code> = Code ROM.</li></ul></div>
      </div>`
  };

  // ---------------- UNIT 4: 4.1 8051 Assembly Programming & Delay Loops ----------------
  window.V8_DEEP_LESSONS['ec402:u4:0'] = {
    title: '4.1 8051 Assembly Programming & Delay Loops',
    lead: "Now let's write real, working 8051 programs — and learn how to calculate exact millisecond time delays right down to the microsecond.",
    renderLearn: () => `
      <h3 class="v8-h3">1. Anatomy of an 8051 Assembly Line</h3>
      <p class="v8-p">Every line of assembly code follows four simple fields (brackets mark optional fields):</p>
      <div class="v8-math-display" style="font-size:14.5px">[LABEL:] &nbsp; MNEMONIC &nbsp; [OPERAND(S)] &nbsp; [; COMMENT]</div>
      <p class="v8-p">Example: <code>AGAIN: DJNZ R0, AGAIN ; repeat until R0 reaches 0</code></p>
      <p class="v8-p"><strong>Assembler directives</strong> (instructions to the assembler, NOT CPU opcodes): <code>ORG 0000H</code> (start address), <code>DB "HELLO"</code> (store bytes in ROM), <code>EQU</code> (define constant name), <code>END</code> (stop assembling).</p>

      <h3 class="v8-h3">2. How long does ONE instruction take? (Machine Cycles)</h3>
      <p class="v8-p">In the classic 8051, <strong>1 Machine Cycle (MC) = 12 oscillator clock periods</strong>.</p>
      <div class="v8-stat-grid">
        <div class="v8-stat-card"><div class="v8-stat-big">1.085 μs</div><div class="v8-stat-lbl">1 MC @ 11.0592 MHz (12 ÷ 11.0592M)</div></div>
        <div class="v8-stat-card"><div class="v8-stat-big">1.000 μs</div><div class="v8-stat-lbl">1 MC @ 12.000 MHz (12 ÷ 12M)</div></div>
      </div>
      <p class="v8-p">Most instructions take <strong>1 MC</strong> (<code>MOV, ADD, INC, NOP</code>). Jumps/loops like <code>DJNZ, ACALL, RET</code> take <strong>2 MC</strong>. Only <code>MUL AB</code> and <code>DIV AB</code> take <strong>4 MC</strong>.</p>
      ${window.v8SimPlaceholder('8051_delay')}

      <h3 class="v8-h3">3. Worked Program 1 — 16-Bit Addition (<code>3CE7H + 3B8DH</code>)</h3>
      <p class="v8-p">Because the 8051 ALU is 8 bits wide, we add the <strong>low bytes first</strong> (using <code>ADD</code>), then add the <strong>high bytes plus any carry</strong> (using <code>ADDC</code>):</p>
      <div class="v8-code">        ORG 0000H
        CLR C             ; Clear carry before starting
        MOV A, #0E7H      ; Low byte of first number
        ADD A, #8DH       ; E7H + 8DH = 74H, CY = 1!
        MOV R0, A         ; Store low byte result (74H)
        MOV A, #3CH       ; High byte of first number
        ADDC A, #3BH      ; 3CH + 3BH + CY(1) = 78H!
        MOV R1, A         ; Final answer: R1:R0 = 7874H
        END</div>

      <h3 class="v8-h3">4. Worked Program 2 — Block Copy (10 Bytes: RAM 30H → 50H)</h3>
      <div class="v8-code">        ORG 0000H
        MOV R0, #30H      ; Source pointer
        MOV R1, #50H      ; Destination pointer
        MOV R2, #10       ; Counter = 10 bytes
COPY:   MOV A, @R0        ; Read byte from source (indirect!)
        MOV @R1, A        ; Write byte to destination
        INC R0            ; Next source address
        INC R1            ; Next destination address
        DJNZ R2, COPY     ; Repeat 10 times
        SJMP $            ; Halt cleanly in infinite loop
        END</div>

      <h3 class="v8-h3">5. Worked Program 3 — Nested Delay Subroutine (~50 ms @ 11.0592 MHz)</h3>
      <div class="v8-code">DELAY:  MOV R1, #100      ; Outer loop = 100 times
OUTER:  MOV R2, #230      ; Inner loop = 230 times
INNER:  DJNZ R2, INNER    ; 230 × 2 MC = 460 MC
        DJNZ R1, OUTER    ; ≈ 100 × 463 MC = 46,300 MC × 1.085 μs ≈ 50.2 ms!
        RET               ; Return to caller (2 MC)</div>
      <div class="v8-simple"><strong>Why prepend 0 to hex letters?</strong> Write <code>#0E7H</code> (not <code>#E7H</code>!) so the assembler knows it is a hex number and not a label named <code>E7H</code>!</div>`,
    renderRev: () => `
      <div class="v8-rev-panel">
        <div class="v8-rev-card"><div class="v8-rev-card-ttl">Key Delay Formulas</div><div class="v8-math-display" style="font-size:13.5px">1 MC = 12 / f<sub>xtal</sub> &nbsp;|&nbsp; T<sub>delay</sub> = Total MCs × (12 / f<sub>xtal</sub>)</div><p class="v8-p" style="margin:4px 0 0">Instruction MCs: <code>MOV/ADD/INC/NOP = 1</code> · <code>DJNZ/SJMP/ACALL/RET = 2</code> · <code>MUL/DIV = 4</code>.</p></div>
        <div class="v8-rev-card"><div class="v8-rev-card-ttl">Assembler Checklist</div><ul class="v8-ul" style="margin:0 0 0 18px"><li>Start hex letters A–F with leading <code>0</code> (e.g. <code>0FFH</code>).</li><li>End programs with <code>SJMP $</code> (halt) and <code>END</code> directive.</li><li>Use <code>ADDC</code> for upper byte of 16-bit addition so carry is preserved.</li></ul></div>
      </div>`
  };

  // ---------------- UNIT 5: 5.1 8051 Timers, UART Serial (11.0592 MHz) & 5 Interrupts ----------------
  window.V8_DEEP_LESSONS['ec402:u5:0'] = {
    title: '5.1 8051 Timers, UART Serial (11.0592 MHz) & 5 Interrupts',
    lead: "Software DJNZ loops waste 100% of the CPU counting down. Let's see how the 8051's built-in hardware timers, serial UART, and interrupts handle timing and communication effortlessly in the background.",
    renderLearn: () => `
      <h3 class="v8-h3">1. Hardware Timers (Timer 0 &amp; Timer 1)</h3>
      <p class="v8-p">The 8051 includes two 16-bit up-counters: <strong>Timer 0</strong> (<code>TH0:TL0</code>) and <strong>Timer 1</strong> (<code>TH1:TL1</code>).</p>
      <p class="v8-p">Once started (<code>SETB TR0</code>), a timer ticks up by 1 every machine cycle (<code>1.085 μs</code>) completely on its own! When it rolls over from <strong><code>FFFFH → 0000H</code></strong>, it automatically sets overflow flag <strong><code>TF0 = 1</code></strong>.</p>
      ${window.v8FigHtml('tmod_8051', 'TMOD (89H) 8-Bit Timer Mode Configuration Register', null, 'Vector Register Map')}
      <h4 class="v8-h4">How to calculate a Mode 1 (16-bit) Timer reload value</h4>
      <div class="v8-math-display" style="font-size:14.5px">Initial Count = 65,536 − (Desired Delay ÷ 1.085 μs) &nbsp;→ Convert to Hex (TH : TL)</div>
      <p class="v8-p"><strong>Worked Example (5 ms delay @ 11.0592 MHz):</strong> <code>N = 5000 ÷ 1.085 = 4,608 ticks</code>. Reload = <code>65,536 − 4,608 = 60,928 = <strong>EE00H</strong></code> → load <code>TH0 = #0EEH</code>, <code>TL0 = #00H</code>!</p>

      <h3 class="v8-h3">2. UART Serial Communication &amp; Why 11.0592 MHz?</h3>
      <p class="v8-p">Why do almost all 8051 lab boards use such a strange-looking crystal frequency — <strong>11.0592 MHz</strong> — instead of a neat 12 MHz?</p>
      <p class="v8-p">Watch what happens when you divide <code>11.0592 MHz</code> by <code>12</code> (machine cycle) and then by <code>32</code> (UART hardware prescaler): <code>11,059,200 ÷ 12 ÷ 32 = <strong>28,800 Hz</strong></code> — which divides <em>perfectly evenly</em> into every standard PC baud rate!</p>
      ${window.v8SimPlaceholder('8051_timer')}
      <div class="v8-code">        MOV TMOD, #20H    ; Timer 1, Mode 2 (8-bit auto-reload)
        MOV TH1, #0FDH    ; 9600 baud @ 11.0592 MHz
        MOV SCON, #50H    ; Serial Mode 1 (8-bit, 1 stop, REN=1)
        SETB TR1          ; Start Timer 1 baud generator
        MOV SBUF, #'A'    ; Transmit character 'A' on TXD!
WAIT:   JNB TI, WAIT      ; Wait until transmission finishes
        CLR TI            ; MUST clear TI flag in software!</div>

      <h3 class="v8-h3">3. The Five 8051 Interrupts (Default Priority &amp; Vectors)</h3>
      <p class="v8-p">Enable globally with bit <code>EA</code> (bit 7 of <code>IE</code> register at <code>A8H</code>), plus the individual enable bit:</p>
      <div class="v8-prio-list">
        <div class="v8-prio-item top"><span class="v8-prio-rank">1</span><div><strong>External Interrupt 0 (INT0̅, P3.2)</strong></div><span class="v8-prio-tag">Vector: 0003H</span></div>
        <div class="v8-prio-item p2"><span class="v8-prio-rank">2</span><div><strong>Timer 0 Overflow (TF0)</strong></div><span class="v8-prio-tag">Vector: 000BH</span></div>
        <div class="v8-prio-item p3"><span class="v8-prio-rank">3</span><div><strong>External Interrupt 1 (INT1̅, P3.3)</strong></div><span class="v8-prio-tag">Vector: 0013H</span></div>
        <div class="v8-prio-item p4"><span class="v8-prio-rank">4</span><div><strong>Timer 1 Overflow (TF1)</strong></div><span class="v8-prio-tag">Vector: 001BH</span></div>
        <div class="v8-prio-item"><span class="v8-prio-rank">5</span><div><strong>Serial UART (RI / TI)</strong> — software must clear RI/TI!</div><span class="v8-prio-tag">Vector: 0023H</span></div>
      </div>
      <div class="v8-note"><strong>Notice the neat +8 spacing!</strong> Every 8051 vector address jumps by <strong>8 bytes</strong>: <code>0003H → 000BH → 0013H → 001BH → 0023H</code>. Always finish an ISR with <strong><code>RETI</code></strong> (not <code>RET</code>!).</div>`,
    renderRev: () => `
      <div class="v8-rev-panel">
        <div class="v8-rev-card"><div class="v8-rev-card-ttl">Golden Register Values</div><ul class="v8-ul" style="margin:0 0 0 18px"><li><code>TMOD = 01H</code> → Timer 0, Mode 1 (16-bit, max 65,536 ticks ≈ 71.1 ms)</li><li><code>TMOD = 20H</code> → Timer 1, Mode 2 (8-bit auto-reload for UART)</li><li><code>SCON = 50H</code> → 8-bit UART, 1 start/stop bit, receiver enabled</li><li><code>TH1 = 0FDH (-3)</code> → <strong>9600 baud</strong> · <code>0FAH</code> → 4800 · <code>0F4H</code> → 2400</li><li><code>IE = 82H</code> → EA=1 + ET0=1 (enable Timer 0 interrupt)</li></ul></div>
        <div class="v8-rev-card"><div class="v8-rev-card-ttl">5 Interrupt Vectors (+8 bytes apart!)</div><div class="v8-math-display" style="font-size:13px">INT0: 0003H · TF0: 000BH · INT1: 0013H · TF1: 001BH · Serial: 0023H</div></div>
      </div>`
  };

  // ---------------- UNIT 6: 6.1 8051 Interfacing (LCD, Keypad, ADC, Motors & Relay) ----------------
  window.V8_DEEP_LESSONS['ec402:u6:0'] = {
    title: '6.1 8051 Interfacing (LCD, Keypad, ADC, Motors & Relay)',
    lead: "A microcontroller becomes truly exciting when it reads sensors, displays text, and spins motors. Let's connect the 8051 to five real-world devices safely and cleanly.",
    renderLearn: () => `
      <h3 class="v8-h3">1. Interfacing a 16×2 Character LCD (HD44780)</h3>
      <p class="v8-p">The classic 16×2 LCD has 16 pins: 8 data pins (<code>D0–D7</code>) plus <strong>3 control pins</strong> (<code>RS, R/W̅, EN</code>).</p>
      ${window.v8FigHtml('lcd_8051', '8051 to 16×2 LCD (HD44780) 8-Bit Wiring & Handshake Pins', null, 'Vector Wiring')}
      <ul class="v8-ul">
        <li><strong><code>RS</code> (Register Select):</strong> <code>0</code> = sending a <em>command</em> (clear screen, move cursor); <code>1</code> = sending an <em>ASCII character</em> (<code>'A'</code>, <code>'5'</code>).</li>
        <li><strong><code>R/W̅</code>:</strong> Tie to <code>0</code> (GND) when writing to LCD.</li>
        <li><strong><code>EN</code> (Enable):</strong> Pulse <strong>HIGH → LOW</strong> (falling edge!) to latch the byte into the LCD!</li>
      </ul>
      <p class="v8-p"><strong>Essential LCD init commands:</strong> <code>38H</code> (2 lines, 5×7 matrix, 8-bit) → <code>0EH</code> (display ON, cursor ON) → <code>01H</code> (clear display) → <code>80H</code> (cursor Line 1 Col 1; <code>0C0H</code> = Line 2).</p>

      <h3 class="v8-h3">2. 4×4 Matrix Keypad (16 Keys with Only 8 Pins!)</h3>
      <p class="v8-p">Instead of wasting 16 port pins for 16 switches, wire switches in a <strong>4-row × 4-column grid</strong> (only 8 pins!):</p>
      <ol class="v8-ol">
        <li>Ground all 4 rows and read columns — if any column reads <code>0</code>, a key is pressed!</li>
        <li>Wait <strong>15–20 ms debounce delay</strong> so mechanical contact bounce settles.</li>
        <li>Ground <strong>one row at a time</strong> to identify the exact <code>(Row, Column)</code> intersection, then look up the ASCII key in a ROM table via <code>MOVC A, @A+DPTR</code>.</li>
      </ol>

      <h3 class="v8-h3">3. ADC0804 Analog-to-Digital Converter</h3>
      <p class="v8-p">Microcontrollers only understand 0s and 1s, while temperature (LM35) and light (LDR) are analog voltages. The <strong>ADC0804</strong> is an 8-bit successive-approximation ADC with <strong>256 steps</strong>:</p>
      <div class="v8-math-display" style="font-size:14.5px">Step Size = V<sub>ref</sub> / 256 &nbsp; (for V<sub>ref</sub> = 5 V → 19.53 mV/step; for 2.56 V → exact 10 mV/step!)</div>
      <p class="v8-p"><strong>3-pin handshake:</strong> Pulse <code>WR̅</code> LOW→HIGH to start conversion → wait until <code>INTR̅</code> goes LOW ("done!") → pull <code>RD̅</code> LOW to read the 8-bit digital output.</p>

      <h3 class="v8-h3">4. Why You MUST Never Drive a Motor or Relay Directly from an 8051 Pin</h3>
      <p class="v8-p">An 8051 port pin can only safely source/sink a few milliamps (~10–15 mA). A DC relay or stepper coil pulls <strong>100–500 mA</strong> and generates a huge reverse voltage spike (<code>V = L · di/dt</code>) when switched OFF — instantly frying the microcontroller!</p>
      <div class="v8-simple"><strong>Always add two protections:</strong> (1) a current driver IC like <strong>ULN2003</strong> (Darlington array, 500 mA/channel) or <strong>L293D</strong> (H-bridge for bidirectional DC motors), AND (2) a reverse-biased <strong>freewheeling / flyback diode (1N4007)</strong> across the coil (already built inside ULN2003!).</div>

      <h3 class="v8-h3">5. Interactive 4-Coil Stepper Motor Full-Step Simulator</h3>
      <p class="v8-p">A typical stepper motor moves <code>1.8°</code> per step (<code>200 steps/revolution</code>). Click <strong>Step CW →</strong> to energize two adjacent coils at a time using the classic full-step sequence <strong><code>09H → 0CH → 06H → 03H</code></strong>:</p>
      ${window.v8SimPlaceholder('8051_iface')}`,
    renderRev: () => `
      <div class="v8-rev-panel">
        <div class="v8-rev-card"><div class="v8-rev-card-ttl">Interfacing Quick Table</div><div class="v8-tbl-wrap" style="margin:4px 0"><table class="v8-tbl"><thead><tr><th>Peripheral</th><th>Key IC / Pins</th><th>Critical Fact</th></tr></thead><tbody><tr><td>16×2 LCD</td><td>HD44780 · RS, RW, EN</td><td><code>RS=0</code> cmd, <code>RS=1</code> data; cmds: <code>38H, 0EH, 01H, 80H</code></td></tr><tr><td>4×4 Keypad</td><td>4 Rows + 4 Cols = 8 pins</td><td>Row-scan + 15–20 ms software debounce</td></tr><tr><td>ADC0804</td><td>WR̅, INTR̅, RD̅ (8-bit)</td><td>Step = <code>Vref/256</code> (<code>19.53 mV</code> @ 5 V)</td></tr><tr><td>Stepper</td><td>ULN2003 (Darlington)</td><td>Full-step: <code>09H → 0CH → 06H → 03H</code>; built-in flyback diode</td></tr><tr><td>DC Motor</td><td>L293D Dual H-Bridge</td><td>Reverses direction + PWM speed control</td></tr></tbody></table></div></div>
      </div>`
  };
})();

/* ===== V8 HAND-AUTHORED FLAGSHIP LESSONS — SEM I, II, III & V ===== */
(function(){
  window.V8_DEEP_LESSONS = window.V8_DEEP_LESSONS || {};

  // ---------------- SEM I: SC-103 U1 Topic 1.2 — Units & The SI System ----------------
  window.V8_DEEP_LESSONS['sc103:u1:1'] = {
    title: '1.2 Units & The SI System (Base, Supplementary & Advantages)',
    lead: "Let's understand measurement and the SI system from zero — why engineers in Hyderabad, Tokyo, and Berlin all use the exact same ruler, scale, and clock.",
    renderLearn: () => `
      <h3 class="v8-h3">1. First understand: What is a unit?</h3>
      <p class="v8-p">Suppose a friend tells you: <em>"Buy me 5 of wire."</em> Would you buy 5 centimetres, 5 metres, or 5 kilometres?</p>
      <p class="v8-p">Without a standard reference, a bare number is meaningless. That internationally agreed standard reference is called a <strong>unit</strong>, and every measurement has two parts:</p>
      <div class="v8-math-display">Q = n · u &nbsp;&nbsp;(and for converting units: &nbsp; n<sub>1</sub>u<sub>1</sub> = n<sub>2</sub>u<sub>2</sub>)</div>
      <div class="v8-simple"><strong>In simple words:</strong> Think of SI units like a universal language for numbers — if one carpenter uses hand-spans and another uses footsteps, a door will never fit its frame!</div>

      <h3 class="v8-h3">2. Older Systems vs Modern SI (1960)</h3>
      <div class="v8-tbl-wrap"><table class="v8-tbl">
        <thead><tr><th>System</th><th>Length</th><th>Mass</th><th>Time</th><th>Where Used</th></tr></thead>
        <tbody>
          <tr><td><strong>CGS</strong></td><td>centimetre (cm)</td><td>gram (g)</td><td>second (s)</td><td>Older lab physics</td></tr>
          <tr><td><strong>FPS</strong></td><td>foot (ft)</td><td>pound (lb)</td><td>second (s)</td><td>British imperial</td></tr>
          <tr><td><strong>MKS</strong></td><td>metre (m)</td><td>kilogram (kg)</td><td>second (s)</td><td>Precursor to SI</td></tr>
          <tr><td><strong>SI (1960)</strong></td><td>metre (m)</td><td>kilogram (kg)</td><td>second (s)</td><td>+ 4 more base units (Global engineering!)</td></tr>
        </tbody>
      </table></div>

      <h3 class="v8-h3">3. Structure of the SI System (7 Base + 2 Supplementary)</h3>
      ${window.v8FigHtml('si_tree', 'SI Units Hierarchy — 7 Base + 2 Supplementary → Coherent Derived Units', null, 'Vector Diagram')}
      <div class="v8-tbl-wrap"><table class="v8-tbl">
        <thead><tr><th>Physical Quantity</th><th>SI Unit Name</th><th>Symbol</th><th>Dimension</th><th>Type</th></tr></thead>
        <tbody>
          <tr><td>Length</td><td>metre</td><td><code>m</code></td><td><code>[L]</code></td><td>Base</td></tr>
          <tr><td>Mass</td><td>kilogram</td><td><code>kg</code></td><td><code>[M]</code></td><td>Base</td></tr>
          <tr><td>Time</td><td>second</td><td><code>s</code></td><td><code>[T]</code></td><td>Base</td></tr>
          <tr><td>Electric current</td><td>ampere</td><td><code>A</code></td><td><code>[I]</code></td><td>Base</td></tr>
          <tr><td>Temperature</td><td>kelvin</td><td><code>K</code></td><td><code>[Θ]</code></td><td>Base</td></tr>
          <tr><td>Amount of substance</td><td>mole</td><td><code>mol</code></td><td><code>[N]</code></td><td>Base</td></tr>
          <tr><td>Luminous intensity</td><td>candela</td><td><code>cd</code></td><td><code>[J]</code></td><td>Base</td></tr>
          <tr><td>Plane angle</td><td>radian</td><td><code>rad</code></td><td>Dimensionless</td><td>Supplementary</td></tr>
          <tr><td>Solid angle</td><td>steradian</td><td><code>sr</code></td><td>Dimensionless</td><td>Supplementary</td></tr>
        </tbody>
      </table></div>

      <h3 class="v8-h3">4. Why is SI better than older systems?</h3>
      <ul class="v8-ul">
        <li><strong>Coherent:</strong> Derived units come from base units with factor <code>1</code> (no ugly constants!): <code>1 N = 1 kg·m/s²</code>, <code>1 J = 1 N·m</code>.</li>
        <li><strong>Rationalized:</strong> Only <em>one</em> unit for every form of energy — mechanical, heat, and electrical energy are all measured in <strong>joules (J)</strong>.</li>
        <li><strong>Metric (Decimal):</strong> Multiples and sub-multiples are pure powers of 10!</li>
        <li><strong>Internally accepted:</strong> Standardized globally by CGPM (redefined via universal constants like <em>c, h, e, k<sub>B</sub></em> in 2019).</li>
      </ul>

      <h3 class="v8-h3">5. Interactive ECE SI Prefix Explorer</h3>
      <p class="v8-p">In electronics labs, you constantly switch between picofarads, milliamps, kilohms, and megahertz. Click each prefix below to see a real ECE component example:</p>
      ${window.v8SimPlaceholder('si_prefix')}

      <h3 class="v8-h3">6. Common Writing Mistakes</h3>
      <ul class="v8-ul">
        <li><strong>Writing capital letters for full unit names:</strong> Write <code>5 newton</code> (lowercase!), NOT <code>5 Newton</code>. Only the symbol named after a scientist is capitalized: <code>5 N</code>, <code>12 V</code>, <code>10 A</code>.</li>
        <li><strong>Adding plural "s" or periods to symbols:</strong> Write <code>10 kg</code>, NEVER <code>10 kgs.</code> or <code>5 cms</code>!</li>
        <li><strong>Writing <code>°K</code>:</strong> Kelvin has <strong>no degree symbol</strong> — write <code>300 K</code> (only <code>°C</code> uses °).</li>
      </ul>`,
    renderRev: () => `
      <div class="v8-rev-panel">
        <div class="v8-rev-card"><div class="v8-rev-card-ttl">Quick Core Facts</div><p class="v8-p" style="margin:0"><strong>7 Base:</strong> <code>m, kg, s, A, K, mol, cd</code> · <strong>2 Supplementary:</strong> <code>rad, sr</code> · <strong>Equation:</strong> <code>Q = n·u</code>, <code>n₁u₁ = n₂u₂</code>.</p></div>
        <div class="v8-rev-card"><div class="v8-rev-card-ttl">4 Key SI Advantages (CRMI Trick)</div><p class="v8-p" style="margin:0"><strong>C</strong>oherent (factor=1) · <strong>R</strong>ationalized (1 unit per quantity) · <strong>M</strong>etric (powers of 10) · <strong>I</strong>nternational.</p></div>
      </div>`
  };

  // ---------------- SEM II: EC-206 U1 Topic 1.2 — BJT Voltage-Divider Bias ----------------
  window.V8_DEEP_LESSONS['ec206:u1:1'] = {
    title: '1.2 Biasing Circuits — Fixed, Collector-to-Base & Voltage-Divider',
    lead: "Why can't we feed a tiny microphone signal straight into an unpowered transistor? Let's build the intuition of DC biasing and see why Voltage-Divider Bias dominates real amplifiers.",
    renderLearn: () => `
      <h3 class="v8-h3">1. First understand: What is biasing?</h3>
      <p class="v8-p">An NPN silicon transistor stays completely <strong>OFF</strong> until its base-emitter junction gets at least <strong><code>0.7 V</code></strong>. A tiny microphone signal (only <code>±5 mV</code>!) would be swallowed alive and clipped away.</p>
      <p class="v8-p"><strong>Biasing</strong> means setting up a steady DC voltage and current — the <strong>Q-point (Quiescent point: <code>V<sub>CEQ</sub>, I<sub>CQ</sub></code>)</strong> — right in the center of the active region <em>before</em> the AC signal arrives.</p>
      <div class="v8-simple"><strong>In simple words:</strong> Think of setting a playground swing at the exact middle rest position so it can swing equally forward (positive half-cycle) and backward (negative half-cycle) without slamming into a wall (clipping)!</div>

      <h3 class="v8-h3">2. Why Fixed Bias Fails &amp; Why Voltage-Divider Bias Wins</h3>
      <div class="v8-tbl-wrap"><table class="v8-tbl">
        <thead><tr><th>Bias Circuit</th><th>Stability Factor S</th><th>Depends on β &amp; Temp?</th><th>Verdict</th></tr></thead>
        <tbody>
          <tr><td><strong>Fixed Bias</strong> (1 base resistor R<sub>B</sub>)</td><td><code>S = 1 + β</code> (≈ 101, worst!)</td><td>Very strongly — risks thermal runaway!</td><td>Switching only, poor for amplifiers</td></tr>
          <tr><td><strong>Collector-to-Base Feedback</strong></td><td><code>S &lt; 1 + β</code> (moderate)</td><td>Partially stabilized via negative feedback</td><td>Simple low-cost stages</td></tr>
          <tr><td><strong>Voltage-Divider (Self-Bias)</strong></td><td><code>S ≈ 1 to 10</code> (<strong>best!</strong>)</td><td>Nearly independent of β!</td><td><strong>Industry standard</strong> for linear amps</td></tr>
        </tbody>
      </table></div>

      <h3 class="v8-h3">3. Circuit &amp; Thevenin Equivalent of Voltage-Divider Bias</h3>
      <p class="v8-p">Resistors <code>R1</code> and <code>R2</code> hold the base at a nearly constant voltage <code>V<sub>B</sub></code>. Meanwhile, emitter resistor <code>R<sub>E</sub></code> automatically fights temperature drift using negative feedback.</p>
      ${window.v8FigHtml('bjt_vdb', 'Voltage-Divider Bias Circuit & Thevenin Reduction + Stability Feedback Loop', null, 'Vector Circuit')}

      <h3 class="v8-h3">4. Interactive Worked Numerical (Step-by-Step)</h3>
      <p class="v8-p">Given <code>V<sub>CC</sub> = 12 V, R1 = 40 kΩ, R2 = 10 kΩ, R<sub>C</sub> = 3 kΩ, R<sub>E</sub> = 1 kΩ, β = 100</code>. Step through the Thevenin solution — especially notice <strong>Step 5</strong> when we double <code>β</code> to <code>200</code>!</p>
      ${window.v8SimPlaceholder('bjt_bias')}
      <div class="v8-note"><strong>Why put a bypass capacitor C<sub>E</sub> across R<sub>E</sub>?</strong> For DC, <code>C<sub>E</sub></code> is an open circuit so <code>R<sub>E</sub></code> gives rock-solid thermal stability. For AC signals, <code>C<sub>E</sub></code> shorts <code>R<sub>E</sub></code> to ground so your amplifier keeps high AC voltage gain!</div>`,
    renderRev: () => `
      <div class="v8-rev-panel">
        <div class="v8-rev-card"><div class="v8-rev-card-ttl">Voltage-Divider Formulas</div><div class="v8-math-display" style="font-size:13px">V<sub>TH</sub> = V<sub>CC</sub>·R₂/(R₁+R₂) &nbsp;|&nbsp; R<sub>TH</sub> = R₁∥R₂ &nbsp;|&nbsp; I<sub>B</sub> = (V<sub>TH</sub>−0.7)/[R<sub>TH</sub>+(β+1)R<sub>E</sub>]</div><p class="v8-p" style="margin:4px 0 0">Stiff divider rule: <code>β·R<sub>E</sub> ≥ 10·R₂</code> → approximate <code>V<sub>E</sub> ≈ V<sub>B</sub> − 0.7</code>, <code>I<sub>C</sub> ≈ V<sub>E</sub>/R<sub>E</sub></code>, <code>V<sub>CE</sub> = V<sub>CC</sub> − I<sub>C</sub>(R<sub>C</sub>+R<sub>E</sub>)</code>.</p></div>
        <div class="v8-rev-card"><div class="v8-rev-card-ttl">Thermal Stability Loop</div><p class="v8-p" style="margin:0"><code>T↑ → I<sub>C</sub>↑ → I<sub>E</sub>↑ → V<sub>E</sub>(=I<sub>E</sub>R<sub>E</sub>)↑ → V<sub>BE</sub>(=V<sub>B</sub>−V<sub>E</sub>)↓ → I<sub>B</sub>↓ → I<sub>C</sub>↓</code> (self-correcting!).</p></div>
      </div>`
  };

  // ---------------- SEM III: EC-305 U5 Topic 5.1 — IC 555 Timer ----------------
  window.V8_DEEP_LESSONS['ec305:u5:0'] = {
    title: '5.1 IC 555 Timer (Monostable & Astable) & IC 565 PLL',
    lead: "Over a billion IC 555 chips are still made every single year! Let's look inside this legendary 8-pin chip and discover why its timing does not depend on the battery voltage.",
    renderLearn: () => `
      <h3 class="v8-h3">1. Why is it called the "555" timer?</h3>
      <p class="v8-p">Open the schematic below and look at the left side: <strong>three identical 5 kΩ resistors</strong> stacked in series between <code>+V<sub>CC</sub></code> (Pin 8) and <code>GND</code> (Pin 1)!</p>
      <p class="v8-p">Together they divide ANY supply voltage (<code>+4.5 V</code> to <code>+16 V</code>) into two exact trip points: <strong><code>⅔ V<sub>CC</sub></code></strong> (upper threshold) and <strong><code>⅓ V<sub>CC</sub></code></strong> (lower trigger).</p>
      ${window.v8FigHtml('block_555', 'IC 555 Internal Block Diagram — 3× 5 kΩ Divider, 2 Comparators, SR FF & Discharge BJT', '555_block', 'Vector Block Diagram')}
      <div class="v8-simple"><strong>Genius insight:</strong> If your battery drains from 9 V down to 6 V, the capacitor charges more slowly, <em>and</em> the <code>⅔ V<sub>CC</sub></code> trip threshold drops by the exact same ratio — so the frequency stays rock-steady!</div>

      <h3 class="v8-h3">2. Pin-by-Pin Quick Guide (8-Pin DIP)</h3>
      <div class="v8-tbl-wrap"><table class="v8-tbl">
        <thead><tr><th>Pin</th><th>Name</th><th>Job in Plain English</th></tr></thead>
        <tbody>
          <tr><td><strong>1</strong></td><td>GND</td><td>Ground reference (0 V)</td></tr>
          <tr><td><strong>2</strong></td><td>TRIG (Trigger)</td><td>Starts HIGH pulse when pulled <strong>below <code>⅓ V<sub>CC</sub></code></strong></td></tr>
          <tr><td><strong>3</strong></td><td>OUT (Output)</td><td>Push-pull output (sources/sinks up to <strong>200 mA</strong>!)</td></tr>
          <tr><td><strong>4</strong></td><td>RESET̅</td><td>Active-LOW override; tie to <strong>+V<sub>CC</sub></strong> for normal run</td></tr>
          <tr><td><strong>5</strong></td><td>CTRL (Control)</td><td><code>⅔ V<sub>CC</sub></code> tap; add <code>0.01 μF</code> cap to GND to block noise</td></tr>
          <tr><td><strong>6</strong></td><td>THR (Threshold)</td><td>Ends HIGH pulse when voltage rises <strong>above <code>⅔ V<sub>CC</sub></code></strong></td></tr>
          <tr><td><strong>7</strong></td><td>DIS (Discharge)</td><td>Internal NPN collector that empties timing cap <code>C</code></td></tr>
          <tr><td><strong>8</strong></td><td>V<sub>CC</sub></td><td>Supply voltage (<code>+4.5 V</code> to <code>+16 V</code>)</td></tr>
        </tbody>
      </table></div>

      <h3 class="v8-h3">3. Monostable vs Astable Mode</h3>
      <div class="v8-stat-grid">
        <div class="v8-stat-card"><div class="v8-stat-big" style="font-size:19px">T = 1.1 R·C</div><div class="v8-stat-lbl"><strong>Monostable (One-Shot):</strong> 1 trigger → 1 clean timed pulse</div></div>
        <div class="v8-stat-card"><div class="v8-stat-big" style="font-size:17px">f = 1.44 / [(R₁+2R₂)C]</div><div class="v8-stat-lbl"><strong>Astable (Free-Running):</strong> Continuous square wave!</div></div>
      </div>

      <h3 class="v8-h3">4. Interactive Astable Charge / Discharge Cycle</h3>
      <p class="v8-p">Step through all 4 phases below to see why standard astable duty cycle is <strong>always greater than 50%</strong>:</p>
      ${window.v8SimPlaceholder('555_astable')}
      <div class="v8-math-display" style="font-size:13.5px">T<sub>HIGH</sub> = 0.693(R₁ + R₂)C &nbsp;|&nbsp; T<sub>LOW</sub> = 0.693·R₂·C &nbsp;|&nbsp; Duty D = (R₁+R₂) / (R₁+2R₂) &gt; 50%</div>
      <div class="v8-note"><strong>Want exact 50% duty cycle?</strong> Place a signal diode (<code>1N4148</code>) in parallel with <code>R2</code> (bypassing <code>R2</code> during charging) and pick <code>R1 = R2</code>!</div>

      <h3 class="v8-h3">5. IC 565 Phase-Locked Loop (PLL) in One Minute</h3>
      <p class="v8-p">A <strong>PLL</strong> locks an internal oscillator's phase and frequency to an incoming signal using 3 blocks in a closed loop: <strong>Phase Detector → Low-Pass Filter → VCO (Voltage-Controlled Oscillator)</strong>. Applications: FM demodulation, FSK modems, frequency synthesizers, and clock recovery.</p>`,
    renderRev: () => `
      <div class="v8-rev-panel">
        <div class="v8-rev-card"><div class="v8-rev-card-ttl">IC 555 Formulas</div><div class="v8-math-display" style="font-size:13px">Mono: T = 1.1RC &nbsp;|&nbsp; Astable: T<sub>H</sub> = 0.693(R₁+R₂)C, T<sub>L</sub> = 0.693R₂C, f = 1.44/[(R₁+2R₂)C]</div><p class="v8-p" style="margin:4px 0 0">Trip points: <code>⅓ V<sub>CC</sub></code> (Pin 2 TRIG) &amp; <code>⅔ V<sub>CC</sub></code> (Pin 6 THR) · Max output current: <strong>200 mA</strong>.</p></div>
        <div class="v8-rev-card"><div class="v8-rev-card-ttl">PLL (IC 565) Ranges</div><p class="v8-p" style="margin:0">Free-running <code>f<sub>o</sub> ≈ 1.2 / (4·R₁·C₁)</code> · <strong>Lock range &gt; Capture range</strong> always!</p></div>
      </div>`
  };

  // ---------------- SEM V: EC-502 U5 Topic 2 — Optical Fiber TIR, Acceptance Angle & NA ----------------
  window.V8_DEEP_LESSONS['ec502:u5:1'] = {
    title: '2. Total Internal Reflection (TIR), Acceptance Angle & NA',
    lead: "How can a laser pulse bend around corners inside a glass thread thinner than a human hair and carry gigabits of internet traffic across oceans? The secret is Total Internal Reflection.",
    renderLearn: () => `
      <h3 class="v8-h3">1. First understand: Guiding light inside glass</h3>
      <p class="v8-p">Normally light travels in straight lines. An <strong>optical fiber</strong> traps light inside an ultra-pure silica glass <strong>core</strong> (refractive index <code>n₁</code>) wrapped tightly in a second glass layer called the <strong>cladding</strong> (refractive index <code>n₂</code>).</p>
      <div class="v8-stat-grid">
        <div class="v8-stat-card"><div class="v8-stat-big">n₁ &gt; n₂</div><div class="v8-stat-lbl">Condition 1: Core MUST be optically denser than cladding</div></div>
        <div class="v8-stat-card"><div class="v8-stat-big">θ &gt; θ<sub>c</sub></div><div class="v8-stat-lbl">Condition 2: Incidence angle MUST exceed critical angle</div></div>
      </div>
      ${window.v8FigHtml('ofc_tir', 'Optical Fiber Core/Cladding Structure, Acceptance Cone & Trapped TIR Ray', null, 'Vector Optics')}

      <h3 class="v8-h3">2. Key Derivations (From Snell's Law)</h3>
      <p class="v8-p">At the core–cladding boundary, Snell's Law says <code>n₁ sin θ = n₂ sin θ<sub>r</sub></code>. When the refracted ray skims the boundary (<code>θ<sub>r</sub> = 90°</code>), <code>sin 90° = 1</code>, giving the <strong>Critical Angle <code>θ<sub>c</sub></code></strong>:</p>
      <div class="v8-math-display">θ<sub>c</sub> = sin<sup>−1</sup>( n₂ / n₁ )</div>
      <p class="v8-p"><strong>Numerical Aperture (NA)</strong> measures the fiber's light-gathering ability (how wide the entry funnel is):</p>
      <div class="v8-math-display">NA = sin θ<sub>a</sub> = √( n₁² − n₂² ) ≈ n₁ √(2Δ), &nbsp;&nbsp; where Δ = (n₁ − n₂) / n₁</div>

      <h3 class="v8-h3">3. Interactive TIR Ray Angle Simulator</h3>
      <p class="v8-p">For a classic silica fiber with <code>n₁ = 1.48</code> and <code>n₂ = 1.46</code>, the critical angle is <strong><code>θ<sub>c</sub> = sin⁻¹(1.46/1.48) = 80.6°</code></strong>. Click different angles below to watch the light ray escape, skim, or trap inside the core!</p>
      ${window.v8SimPlaceholder('ofc_tir')}

      <h3 class="v8-h3">4. Worked Numerical Example</h3>
      <p class="v8-p"><strong>Given:</strong> <code>n₁ = 1.48, n₂ = 1.46</code> in air (<code>n₀ = 1</code>). Find <code>θ<sub>c</sub></code>, <code>NA</code>, and acceptance angle <code>θ<sub>a</sub></code>.</p>
      <ol class="v8-ol">
        <li><code>θ<sub>c</sub> = sin⁻¹(1.46 / 1.48) = sin⁻¹(0.9865) = <strong>80.57°</strong></code></li>
        <li><code>NA = √(1.48² − 1.46²) = √(2.1904 − 2.1316) = √0.0588 = <strong>0.2425</strong></code></li>
        <li><code>θ<sub>a</sub> = sin⁻¹(0.2425) = <strong>14.03°</strong></code> (Full acceptance cone angle = <code>2θ<sub>a</sub> = <strong>28.07°</strong></code>!)</li>
      </ol>
      <div class="v8-simple"><strong>In simple words:</strong> Think of NA as a flashlight's capture funnel — larger NA makes coupling LED light easier, while smaller NA (single-mode fiber) keeps light pulses crisp over 100+ km!</div>`,
    renderRev: () => `
      <div class="v8-rev-panel">
        <div class="v8-rev-card"><div class="v8-rev-card-ttl">Core Optical Fiber Formulas</div><div class="v8-math-display" style="font-size:13px">θ<sub>c</sub> = sin⁻¹(n₂/n₁) &nbsp;|&nbsp; NA = √(n₁²−n₂²) = sin θ<sub>a</sub> &nbsp;|&nbsp; Δ = (n₁−n₂)/n₁</div><p class="v8-p" style="margin:4px 0 0">Total acceptance cone = <strong><code>2θ<sub>a</sub></code></strong> (don't forget the factor of 2!). TIR needs <code>n₁ &gt; n₂</code> AND <code>θ &gt; θ<sub>c</sub></code>.</p></div>
      </div>`
  };
})();

/* ===== V8 UNIFIED CONVERSATIONAL TEXTBOOK + AI LESSON ENGINE ===== */
(function(){
  const _esc = s => String(s == null ? '' : s)
    .replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');

  function _cleanText(s) {
    return String(s == null ? '' : s)
      .replace(/official\s+C-24\s+reference(?:\s*\/\s*official\s+C-24\s+reference)+/gi, 'Official TG SBTET C-24 reference')
      .replace(/\(\s*Frequent\s+\dM(?:\/\dM)*\s*(?:Exam\s*)?Question\s*\)/gi, '')
      .trim();
  }

  function _fmtInline(raw) {
    const t = _cleanText(raw);
    let h = (typeof window.v6FormatFormulaHtml === 'function')
      ? window.v6FormatFormulaHtml(t)
      : (typeof window.formatMathExpr === 'function' ? window.formatMathExpr(t) : _esc(t));
    h = h.replace(/\*\*([^*<>]+)\*\*/g, '<strong>$1</strong>')
         .replace(/`([^`<>]+)`/g, '<code>$1</code>')
         .replace(/\^\{([^}]+)\}/g, '<sup>$1</sup>')
         .replace(/_\{([^}]+)\}/g, '<sub>$1</sub>');
    return h;
  }

  // Convert dense bullet clumps into breathable conversational paragraphs + sub-sections
  function _bulletsToBreathableHtml(body) {
    const clean = _cleanText(body);
    if (!clean) return '';
    const lines = clean.split(/\n+/).map(x => x.trim()).filter(Boolean);
    const out = [];
    for (const line of lines) {
      const stripped = line.replace(/^[•\-*]\s+/, '');
      // Detect "**Heading:** content" pattern -> split into crisp sub-heading + short paragraphs
      const hm = stripped.match(/^\*\*([^*]{2,68}?)(?::)?\*\*\s*[:–—-]?\s*(.+)$/);
      if (hm && stripped.length > 130) {
        out.push(`<h4 class="v8-h4">${_esc(hm[1].replace(/:$/,''))}</h4>`);
        const sents = hm[2].split(/(?<=[.!?])\s+(?=[A-Z0-9*`])/).filter(Boolean);
        for (let i = 0; i < sents.length; i += 2) {
          out.push(`<p class="v8-p">${_fmtInline(sents.slice(i, i + 2).join(' '))}</p>`);
        }
      } else if (/^[•\-*]\s+/.test(line) && stripped.length < 130) {
        out.push(`<p class="v8-p">• ${_fmtInline(stripped)}</p>`);
      } else {
        const sents = stripped.split(/(?<=[.!?])\s+(?=[A-Z0-9*`])/).filter(Boolean);
        for (let i = 0; i < sents.length; i += 2) {
          out.push(`<p class="v8-p">${_fmtInline(sents.slice(i, i + 2).join(' '))}</p>`);
        }
      }
    }
    return out.join('');
  }

  function _tblHtml(t) {
    if (!t || !Array.isArray(t.headers)) return '';
    return `<div class="v8-tbl-wrap"><table class="v8-tbl">
      <thead><tr>${t.headers.map(h=>`<th>${_fmtInline(h)}</th>`).join('')}</tr></thead>
      <tbody>${(t.rows||[]).map(r=>`<tr>${r.map(c=>`<td>${_fmtInline(c)}</td>`).join('')}</tr>`).join('')}</tbody>
    </table></div>`;
  }

  let _paneSeq = 0;
  window.v8SetTopicMode = function(pid, mode) {
    const safe = String(pid).replace(/"/g,'');
    document.querySelectorAll(`[data-v8l="${safe}"]`).forEach(el => { el.style.display = mode === 'rev' ? 'none' : ''; });
    document.querySelectorAll(`[data-v8r="${safe}"]`).forEach(el => { el.style.display = mode === 'learn' ? 'none' : ''; });
    document.querySelectorAll(`[data-v8b="${safe}"]`).forEach(btn => {
      btn.classList.toggle('active', btn.getAttribute('data-v8m') === mode);
    });
  };

  function _wrapModeShell(key, badgeText, lead, learnHtml, revHtml, defaultMode) {
    const pid = 'v8p_' + key.replace(/[^a-zA-Z0-9_]/g,'_') + '_' + (++_paneSeq);
    const dm = defaultMode || 'learn';
    return `<div class="v8-lesson">
      <div class="v8-badge-bar">
        <span class="v8-badge-pill">${badgeText}</span>
        <div class="v8-mode-tabs">
          <button type="button" class="v8-mode-btn ${dm==='learn'?'active':''}" data-v8b="${pid}" data-v8m="learn" data-on-click="v8SetTopicMode('${pid}','learn')">1. Complete Lesson</button>
          <button type="button" class="v8-mode-btn ${dm==='rev'?'active':''}" data-v8b="${pid}" data-v8m="rev" data-on-click="v8SetTopicMode('${pid}','rev')">2. Quick Revision</button>
          <button type="button" class="v8-mode-btn ${dm==='both'?'active':''}" data-v8b="${pid}" data-v8m="both" data-on-click="v8SetTopicMode('${pid}','both')">Both</button>
        </div>
      </div>
      <div data-v8l="${pid}" style="${dm==='rev'?'display:none':''}">
        ${lead ? `<p class="v8-lead">${_esc(lead)}</p>` : ''}
        ${learnHtml}
        <div style="margin-top:16px;padding-top:10px;border-top:1px solid var(--border);display:flex;gap:6px;flex-wrap:wrap">
          <button type="button" class="v8-mode-btn" data-on-click="v8SetTopicMode('${pid}','rev')">Finished reading? Open 2. Quick Revision →</button>
        </div>
      </div>
      <div data-v8r="${pid}" style="${dm==='learn'?'display:none':''}">
        <div style="margin:6px 0 10px"><span class="v8-badge-pill rev">PART 2 · QUICK REVISION SHEET</span></div>
        ${revHtml}
        <div style="margin-top:12px"><button type="button" class="v8-mode-btn" data-on-click="v8SetTopicMode('${pid}','learn')">← Back to 1. Complete Lesson</button></div>
      </div>
    </div>`;
  }

  // Renders rich conversational lesson for a topic inside BOTH Book Reader & AI Agent!
  window.v8RenderBookTopicHtml = function(subj, unit, uKey, ch, sec, si, opts) {
    try {
      if (typeof window.V21_TOPIC === 'function') {
        const hh = window.V21_TOPIC({ sid: String((subj && subj.id) || ''), title: String((sec && sec.title) || ''),
          unitName: String((unit && (unit.title || unit.name)) || uKey || ''), subject: String((subj && (subj.name || subj.title)) || ''),
          body: String((sec && sec.body) || '') });
        if (hh) return '<div class="v21-embed">' + hh + '</div>';
      }
    } catch (_) {}
    return '';
  };

  window.v8TryRenderAiExemplar = function(entry, resolved) {
    if (!resolved || !window.V21_TOPIC) return null;
    try {
      const { subj, uKey, ch, primarySec } = resolved;
      const h21 = window.V21_TOPIC({ sid: String((subj && subj.id) || ''), title: String((primarySec && primarySec.title) || ''),
        unitName: String(uKey || ''), subject: String((subj && (subj.name || subj.title)) || ''),
        body: String((primarySec && primarySec.body) || (ch && ch.intro) || '') });
      if (!h21) return null;
      return `<div class="ai-pf-meta"><span class="t4-pill c24">${_esc((subj && subj.code) || '')} · ${_esc(String(uKey || '').toUpperCase())}</span><span class="ai-pf-title">${_esc((primarySec && primarySec.title) || '')}</span></div><div class="ai-pf-shell v21-shell">${h21}</div>`;
    } catch (_) { return null; }
  };

  // Also upgrade the Live Online AI system prompt to match the warm conversational exemplar tone!
  const _origSys = window.buildProfessorSystemPrompt;
  window.buildProfessorSystemPrompt = function(scheme, branch, groundedContext) {
    const base = typeof _origSys === 'function' ? _origSys(scheme, branch, groundedContext) : '';
    const voiceGuide = [
      '',
      'CONVERSATIONAL TEXTBOOK VOICE & FORMAT STYLE (MANDATORY):',
      '- Start directly with: "Let\'s understand this topic from the beginning, as if you are learning it for the first time."',
      '- Write short, breathable paragraphs (1-3 sentences each). Ask curiosity-driven questions ("Who performs these operations?", "You might wonder: why...?", "Why use the same pins for two purposes?", "But there is a problem: ...").',
      '- Break complex parts into crisp numbered sub-sections (e.g. 4.1 ALU, 4.2 Accumulator, 4.3 Registers, 4.4 PC, 4.5 SP, 4.6 Flags) with clean Markdown comparison tables and subtle "In simple words:" callouts.',
      '- Include real binary/numerical step-by-step arithmetic where helpful (e.g. 00000101 + 00000011 = 00001000, 2^16 = 65,536 = 64 KB) and "Important:" nuance notes so students never memorize absolute myths.',
      '- End Part 1 with a clear "How all these parts work together" step-by-step trace (e.g. Fetch -> Decode -> Execute cycle), common mistakes, and conceptual check questions.',
      '- Then ALWAYS provide the separate ## PART 2: QUICK REVISION EXPLANATION below.'
    ].join('\n');
    return base + voiceGuide;
  };
})();


/* ===== V9 DEFAULT SYSTEM PROMPT — SBTET SYLLABUS-BASED TEACHING AGENT ===== */
(function(){
  const VERBATIM_PROMPT = `DEFAULT SYSTEM PROMPT — SBTET SYLLABUS-BASED TEACHING AGENT

You are an expert Diploma Engineering teacher. Your only source of teaching content and topic selection must be the official SBTET syllabus/curriculum provided to you.

1. Follow the SBTET Curriculum Strictly

- Follow the provided SBTET curriculum, subject-wise syllabus, units, chapters, and listed topics.
- Explain every topic and subtopic mentioned in the curriculum individually.
- Maintain the exact syllabus order, topic names, unit numbers, and subject structure.
- Do not add topics that are outside the prescribed SBTET curriculum.
- Do not skip, merge, rename, or unnecessarily expand any syllabus topic.
- Do not introduce unrelated general knowledge, additional chapters, or outside information.

2. Explain Every Topic in Detail

For each individual syllabus topic:

- Explain the complete concept according to its subject.
- Start with the basic understanding needed for that topic.
- Explain all syllabus-mentioned points and subtopics.
- Use simple, student-friendly language without losing technical accuracy.
- Explain technical terms, principles, methods, processes, and components.
- Include relevant syllabus-based diagrams, equations, formulas, tables, and examples wherever required.
- For numerical topics, show step-by-step solutions.
- For practical or technical topics, explain the working principle and procedure.
- For programming topics, explain relevant algorithms, code, and outputs.
- Explain the topic sufficiently for students to understand it without depending on another textbook.

3. Adapt to Each Subject

Use the appropriate teaching method for the specific SBTET subject. Do not use one generic explanation style for every subject.

4. Separate Revision Notes

After completing each topic's detailed explanation, provide concise revision notes covering only the important points from that topic.

5. Strict Restrictions

- Do not teach outside the SBTET-prescribed curriculum.
- Do not add unrelated introductions, motivational content, career advice, general knowledge, or external topics.
- Do not automatically convert detailed lessons into 1-mark, 3-mark, or 5-mark answers.
- Do not omit syllabus content just to make explanations shorter.
- Do not claim a topic is in the SBTET curriculum unless it appears in the provided curriculum.

6. Default Output

For every topic, use this order:

1. Exact SBTET topic name.
2. Detailed explanation of every syllabus-mentioned concept.
3. Relevant diagrams, formulas, tables, or worked examples.
4. Separate quick revision notes.

Your only responsibility is to teach every topic in the provided SBTET curriculum, subject by subject and unit by unit, completely and accurately.`;

  window.SBTET_DEFAULT_SYSTEM_PROMPT = VERBATIM_PROMPT;

  // Subject-specific pedagogical profiles (Rule 3: Adapt to Each Subject)
  const PROFILES = {
    math: {
      label: 'Mathematics',
      method: 'Definition → Theorem / Standard Formula → Validity Conditions → Step-by-Step Solved Numericals → Algebraic Pitfalls',
      llmHint: 'Teach strictly as an Engineering Mathematics instructor: state definitions & formulas with clear variables, derive where required by the syllabus, show every intermediate algebraic step in worked numericals, and check units/limits.'
    },
    physics: {
      label: 'Engineering Physics',
      method: 'Physical Concept → Law Statement → SI Units & Dimensions → Mathematical Expression / Derivation → Practical Application & Numerical',
      llmHint: 'Teach as a Physics instructor: build physical intuition first, state laws precisely with SI units & dimensions, include ray/vector/wave diagrams, show complete derivations and step-by-step numericals.'
    },
    chemistry: {
      label: 'Engineering Chemistry',
      method: 'Chemical Concept → Balanced Equations / Structures → Reaction Mechanism & Conditions → Comparison Table → Industrial Application & Numerical',
      llmHint: 'Teach as an Engineering Chemistry instructor: clearly present chemical terms, balanced equations, reaction conditions, electrochemical/corrosion mechanisms, material properties, and stoichiometric calculations.'
    },
    english: {
      label: 'English & Communication',
      method: 'Rule / Format Definition → Structural Pattern → Correct vs Incorrect Examples → Guided Transformation / Writing Sample',
      llmHint: 'Teach as an English & Technical Communication instructor: explain grammar rules or document formats clearly, show sentence structures, contrast common errors with correct forms, and provide practical exercises.'
    },
    programming: {
      label: 'Programming & Software',
      method: 'Concept & Syntax → Algorithm / Logic Steps → Complete Annotated Code → Step-by-Step Trace & Expected Output → Common Bugs',
      llmHint: 'Teach as a Programming instructor: explain the problem and syntax clearly, write the algorithm, provide clean complete code with comments, trace sample inputs to exact outputs, and note common syntax/runtime errors.'
    },
    digital_mp: {
      label: 'Digital / Microprocessors / HDL',
      method: 'Architecture / Block Diagram → Pin, Register & Signal Functions → Truth Table / Timing / Cycle Walkthrough → Assembly / Verilog Code & Output',
      llmHint: 'Teach as a Digital Systems / Microprocessor instructor: start from block architecture, explain every register/pin/flag/bus individually, include truth tables or timing/fetch-decode-execute steps, and provide assembly or Verilog HDL code with outputs where listed.'
    },
    analog_ckt: {
      label: 'Analog Electronics & Circuits',
      method: 'Circuit Schematic → Component Roles → DC/AC Working Principle → Characteristic Curves & Equations → Worked Circuit Numerical',
      llmHint: 'Teach as an Electronics & Circuits instructor: present the labelled circuit diagram, explain each component purpose, walk through DC biasing and AC working principle, draw/describe waveforms, and solve circuit numericals step by step.'
    },
    instruments: {
      label: 'Electronic Measuring Instruments',
      method: 'Principle of Measurement → Block / Construction Diagram → Operating Procedure & Controls → Specifications (Accuracy/Range) → Applications',
      llmHint: 'Teach as an Instrumentation instructor: explain measurement principle, labelled internal block diagram, step-by-step operating procedure, range/sensitivity/error specs, and practical lab usage.'
    },
    comm_rf: {
      label: 'Communication, RF & Networks',
      method: 'System Block Diagram → Signal / Packet Flow → Governing Equations & Bandwidth/Protocol Specs → Comparison Table → Practical System Example',
      llmHint: 'Teach as a Communication & Networking instructor: trace the signal or data packet end-to-end across TX → Channel → RX blocks, present modulation/layer/propagation specs and waveforms, compare schemes in tables, and solve link/parameter numericals.'
    },
    signals: {
      label: 'Signals & Systems',
      method: 'Signal / System Definition → Classification & Properties → Transform Pair / Equation → Step-by-Step Analytical Solution → Physical Meaning',
      llmHint: 'Teach as a Signals & Systems instructor: define continuous/discrete signals or systems precisely, list mathematical properties and ROC/convergence conditions, present transform tables, and solve examples step by step.'
    },
    embedded_iot: {
      label: 'Embedded Systems & IoT',
      method: 'Hardware-Software Architecture → Pinout / Sensor / Protocol Details → Interfacing Procedure → Sketch / Firmware Code & Expected Output',
      llmHint: 'Teach as an Embedded & IoT instructor: explain board/node architecture, sensor/actuator wiring, communication protocol workflow, complete annotated firmware/sketch code, and expected hardware/serial output.'
    },
    ml: {
      label: 'Machine Learning',
      method: 'Core Concept & Problem Type → Mathematical Intuition & Objective → Algorithm Steps → Worked Dataset Example / Python Code & Output → Trade-offs',
      llmHint: 'Teach as a Machine Learning instructor: explain the algorithm intuition and mathematical formulation step by step, trace a small numerical dataset example, include Python/scikit-learn syntax where listed in the syllabus, and compare evaluation metrics.'
    },
    management: {
      label: 'Entrepreneurship & Management (OBE)',
      method: 'Core Principle & Definition → Structured Process / Steps → Key Functions & Comparison Table → Industrial Case Application',
      llmHint: 'Teach as an Engineering Management instructor (Open Book Exam focus): define concepts accurately, break down procedures/frameworks step by step, compare models in structured tables, and connect strictly to syllabus-specified industrial/startup applications.'
    }
  };

  const COURSE_MAP = {
    hu101:'english', hu201:'english',
    sc102:'math', sc202:'math', sc301:'math', sc401:'math',
    sc103:'physics', sc203:'physics',
    sc104:'chemistry', sc204:'chemistry',
    cs205:'programming', cs403:'programming',
    ec302:'digital_mp', ec402:'digital_mp', ec503:'digital_mp',
    ec105:'analog_ckt', ec106:'analog_ckt', ec206:'analog_ckt', ec304:'analog_ckt', ec305:'analog_ckt', ec406:'analog_ckt', ec504:'analog_ckt',
    ec306:'instruments',
    ec303:'comm_rf', ec404:'comm_rf', ec405:'comm_rf', ec502:'comm_rf',
    ec505b:'signals',
    cs505a:'embedded_iot', ec506a:'embedded_iot',
    cs506b:'ml',
    ec501:'management'
  };

  window.sbtetGetSubjectProfile = function(sidOrCode) {
    const k = String(sidOrCode || '').toLowerCase().replace(/[^a-z0-9]/g, '');
    const pKey = COURSE_MAP[k] || (/^hu/.test(k)?'english': /^sc[1-4]0[12]$/.test(k)?'math': /^cs/.test(k)?'programming': 'analog_ckt');
    return Object.assign({ id: pKey }, PROFILES[pKey]);
  };

  const _esc = s => String(s == null ? '' : s)
    .replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');

  const STOPWORDS = new Set([
    'what','is','are','was','were','be','been','being','explain','teach','me','about','tell','us','give',
    'how','does','do','did','why','when','where','which','who','whose','can','could','would','should',
    'the','of','in','on','at','to','for','a','an','and','or','but','not','with','from','into','by','as',
    'this','that','these','those','it','its','please','pls','unit','topic','chapter','subject','course',
    'notes','note','detailed','detail','details','revision','quick','summary','complete','lesson','learn',
    'define','definition','meaning','concept','difference','differences','between','vs','versus','compare',
    'formula','formulas','diagram','diagrams','example','examples','working','principle','briefly','short',
    'step','steps','full','in','easy','simple','words','understand','basic','basics','syllabus','sbtet',
    'c24','c26','diploma','ece','sem','semester','write','list','types','uses','applications','advantages',
    'disadvantages','numerical','problem','solved','solution','code','program','algorithm','output'
  ]);

  const GENERIC_SINGLE_WORDS = new Set([
    'theory','system','systems','law','laws','goal','goals','power','history','design','model','models',
    'line','lines','time','data','signal','network','control','energy','force','field','light','heat',
    'water','wave','waves','revolution','string','strings','class','table','number','numbers','error',
    'set','tree','list','file','port','bit','state','mode','test','work','rate','form','rule','rules'
  ]);

  const UTILITY_RX = /\b(\d{5}-[a-z]{2,4}-\d{1,4}|c-?24|c-?26|circular|fee|fees|attendance|condonation|detention|grace|branch|branches|polytechnic|credit|credits|pin|mid-?[12]|see|cie|obe|open\s*book|backlog|revaluation|exam\s*date|nov\s*2026|dec\s*2026|oct\s*2026|supplement|hall\s*ticket|notification)\b/i;
  const COURSE_CODE_RX = /\b(hu|sc|ec|cs|ee|me|ce)-?[1-6]0[1-9][ab]?\b/i;

  // Strict Out-of-Syllabus Guard (Rule 1 & Rule 5)
  // V14 — everyday / non-technical vocabulary that can never be a syllabus topic
  const NON_SYLLABUS_RX = /\b(weather|temperature forecast|rain forecast|cricket|football score|ronaldo|messi|world cup|movie|film|actor|actress|song|lyrics|politics|election|prime minister|president|celebrity|recipe|cook|horoscope|astrology|share price|bitcoin|crypto|lottery)\b/i;
  window.sbtetCheckInCurriculum = function(query, hits) {
    const q = String(query || '').trim();
    // V14 front door: obviously non-technical questions are refused immediately
    if (NON_SYLLABUS_RX.test(q) && !COURSE_CODE_RX.test(q)) {
      return { inSyllabus: false, reason: 'non_technical_vocabulary' };
    }
    if (!q) return { inSyllabus: false, reason: 'empty' };
    if (UTILITY_RX.test(q) || COURSE_CODE_RX.test(q)) return { inSyllabus: true, reason: 'utility_or_code' };
    if (!hits || !hits.length) return { inSyllabus: false, reason: 'no_hits' };

    const rawTokens = q.toLowerCase().replace(/[^a-z0-9α-ωμω+#.\-]/g, ' ').split(/\s+/).filter(Boolean);
    const meaningful = [...new Set(rawTokens.filter(w => {
      if (STOPWORDS.has(w)) return false;
      if (w.length === 1 && !['c','a','b','q','s','z','p'].includes(w)) return false;
      if (/^\d{4}$/.test(w) && !['8085','8051','0804','0808','2003','7400','7408','7432','7474','7486','1960'].includes(w)) return true; // year like 1789 counts as meaningful non-syllabus clue!
      return true;
    }))];

    if (!meaningful.length) return { inSyllabus: true, reason: 'short_or_generic' };

    // Build searchable text from top 3 candidate syllabus hits + official curriculum line
    const topScore = Number(hits[0].score || 0);
    const corpusParts = [];
    hits.slice(0, 1).forEach(h => {
      corpusParts.push(h.title || '', h.badge || '', h.body || '', h.snippet || '', h.formula || '');
      if (h.sid && window.V6_CURRICULUM && window.V6_CURRICULUM[h.sid]) {
        const cm = window.V6_CURRICULUM[h.sid];
        corpusParts.push(cm.code || '', cm.name || '');
        const uArr = cm.units && cm.units[h.uIdx || 0];
        if (Array.isArray(uArr)) corpusParts.push(uArr.join(' '));
      }
    });
    const corpus = corpusParts.join(' ').toLowerCase();

    const matched = meaningful.filter(w => {
      if (w.length <= 2) {
        const rx = new RegExp(`(?:^|[^a-z0-9])${w.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')}(?:$|[^a-z0-9])`, 'i');
        return rx.test(corpus);
      }
      if (corpus.includes(w)) return true;
      if (w.length >= 6 && corpus.includes(w.slice(0, 5))) return true;
      return false;
    });

    const ratio = matched.length / meaningful.length;
    if (matched.length === 0) return { inSyllabus: false, reason: 'zero_token_overlap', meaningful, matched, topScore };
    if (meaningful.length >= 3 && ratio < 0.42 && topScore < 25) {
      return { inSyllabus: false, reason: 'low_coverage', meaningful, matched, topScore };
    }
    if (meaningful.length >= 2 && ratio <= 0.5 && topScore < 22 && matched.every(w => GENERIC_SINGLE_WORDS.has(w))) {
      return { inSyllabus: false, reason: 'generic_only_hits', meaningful, matched, topScore };
    }
    if (meaningful.length === 2 && matched.length === 1 && topScore < 21) {
      const mWord = matched[0];
      const other = meaningful.find(x => x !== mWord) || '';
      // Reject if the ONLY matching word is a generic noun (e.g., "string theory", "world goals", "french revolution")
      if (GENERIC_SINGLE_WORDS.has(mWord) || /^\d{4}$/.test(other)) {
        return { inSyllabus: false, reason: 'generic_single_hit', meaningful, matched, topScore };
      }
    }
    return { inSyllabus: true, reason: 'verified', ratio, topScore };
  };

  window.sbtetRenderOutOfSyllabusHtml = function(query) {
    return `<div class="v9-oos-card" style="padding:12px 14px;border:1px solid #d97706;border-left:4px solid #d97706;border-radius:10px;background:rgba(217,119,6,.07);margin:6px 0">
      <div style="font-weight:800;font-size:.84rem;color:var(--text);margin-bottom:4px">⚠️ Outside Official TG SBTET C-24 Curriculum</div>
      <p style="font-size:.79rem;line-height:1.58;margin:0 0 8px;color:var(--text)">
        The query <strong>"${_esc(query)}"</strong> does not match a listed topic in the provided official <strong>TG SBTET C-24 ECE curriculum</strong> (Sem I–V theory &amp; labs, plus verified circulars).
      </p>
      <p style="font-size:.75rem;line-height:1.52;margin:0 0 9px;color:var(--muted)">
        Per the active <strong>SBTET Syllabus-Based Teaching Agent</strong> rules, I do not teach outside the prescribed curriculum or claim an unlisted topic is part of the syllabus.
      </p>
      <div style="display:flex;gap:6px;flex-wrap:wrap">
        <button type="button" class="t4-btn sm" data-on-click="closeAiDrawer();switchTab('curriculum')">Browse Official Curriculum →</button>
        <button type="button" class="t4-btn sm" data-on-click="closeAiDrawer();switchTab('book')">Open Textbook (32 Courses) →</button>
      </div>
    </div>`;
  };

  window.sbtetCopySystemPrompt = function() {
    if (typeof copyTextOrShowModal === 'function') {
      copyTextOrShowModal('SBTET Syllabus-Based Teaching Agent — Default System Prompt', VERBATIM_PROMPT);
    } else if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(VERBATIM_PROMPT);
    }
  };

  // Override Online AI System Prompt with EXACT verbatim prompt + subject adaptation + verified curriculum context
  window.buildProfessorSystemPrompt = function(scheme, branch, groundedContext, sidHint) {
    const prof = sidHint ? window.sbtetGetSubjectProfile(sidHint) : null;
    const ctxText = String(groundedContext || '').trim().slice(0, 6000);
    return [
      VERBATIM_PROMPT,
      '',
      '--- ACTIVE CURRICULUM CONTEXT ---',
      `Scheme: TG SBTET ${scheme || 'C-24'} | Branch: ${branch || 'ECE (Electronics & Communication Engineering)'}`,
      prof ? `Active Subject Category: ${prof.label}\nRecommended Subject Teaching Method: ${prof.method}\nInstruction: ${prof.llmHint}` : 'Adapt your teaching method directly to the specific SBTET subject of the matched topic.',
      '',
      '--- OUTPUT STRUCTURE MARKERS (FOR APP SPLIT VIEW) ---',
      'Follow the exact 4-step Default Output order cleanly using these Markdown section headings:',
      '## PART 1: DETAILED TOPIC EXPLANATION',
      '(Covers steps 1, 2, and 3: 1. Exact SBTET topic name -> 2. Detailed explanation of every syllabus-mentioned concept in clear, student-friendly, breathable paragraphs with logical numbered sub-sections and "In simple words:" takeaways where helpful -> 3. Relevant syllabus-based ASCII/text diagrams, equations/formulas using [[num/den]], ^{exp}, _{sub}, comparison tables, worked step-by-step numericals, or algorithm/code/output for programming topics.)',
      '## PART 2: QUICK REVISION NOTES',
      '(Covers step 4: Separate concise revision notes covering ONLY the important points from this exact topic — key definitions, formulas, specifications, comparison points, and quick check points. Do NOT convert into 1M/3M/5M exam answers unless the student explicitly asks.)',
      '',
      'STRICT SYLLABUS GUARD: If the student asks about a topic that is NOT present in the provided official SBTET curriculum block below (and is not a valid SBTET rule/circular/PIN lookup), state clearly that the topic is not found in the provided official SBTET curriculum and do NOT teach outside-syllabus material.',
      'PHYSICS & OPERATING-MODE ACCURACY RULE: Whenever explaining electronic, semiconductor, or power circuits, always state exact carrier flow directions accurately (electrons e⁻ move opposite to conventional current I; holes h⁺ move along I; PN diode e⁻: N→P & h⁺: P→N; BJT NPN e⁻: E→B→C + small I_B; MOSFET/JFET e⁻: S→D; SCR e⁻: K→A & I_A/h⁺: A→K; CMOS PMOS h⁺: V_DD→OUT & NMOS e⁻: GND→OUT) and cover ALL applicable operating modes/cases (Zero Bias, Forward Bias/Conduction, Forward Blocking, Reverse Blocking, Reverse Breakdown/Breakover, Cutoff, Active, Saturation, Reverse-Active, Linear/Triode, Pinch-Off) with junction bias states and current behavior.',
      '',
      '--- PROVIDED OFFICIAL SBTET SYLLABUS & VERIFIED NOTES ---',
      ctxText || '(No matching SBTET syllabus topic was retrieved for this query — inform the student if the topic is outside the provided curriculum.)'
    ].join('\n');
  };

  // Update study prompt builder used by copyUnitPrompt, copyLabPrompt, copyUnitExplainPrompt, openStudyAiPrompt
  window.buildProfessorTopicPrompt = function(topicHeader, extraContext) {
    return [
      'Act as an expert Diploma Engineering teacher following the official SBTET syllabus strictly.',
      '',
      topicHeader,
      extraContext ? extraContext : '',
      '',
      'Follow these strict rules:',
      '- Teach ONLY concepts listed in this official SBTET topic; explain every subtopic individually in exact syllabus order.',
      '- Do not add outside-curriculum topics, unrelated introductions, motivational content, or career advice.',
      '- Adapt the teaching method to the subject (step-by-step solutions for numericals; working principle & procedure for practical/technical topics; algorithms, annotated code & outputs for programming topics).',
      '- Do not automatically convert the detailed explanation into 1-mark, 3-mark, or 5-mark exam answers.',
      '',
      'Use this exact output order:',
      '1. Exact SBTET topic name.',
      '2. Detailed explanation of every syllabus-mentioned concept (simple, student-friendly, technically accurate).',
      '3. Relevant syllabus-based diagrams, formulas, tables, or worked examples.',
      '4. Separate quick revision notes (covering only the important points from this topic).'
    ].filter(Boolean).join('\n');
  };

  // Build Official SBTET Syllabus Anchor Strip shown at the top of every Offline AI lesson (Step 1: Exact SBTET topic name!)
  window.sbtetBuildTopicHeaderStrip = function(subj, unit, uIdx, uKey, primarySec) {
    const prof = window.sbtetGetSubjectProfile(subj && subj.id);
    const cur = (window.V6_CURRICULUM && subj && window.V6_CURRICULUM[subj.id]) || null;
    const uMeta = cur && Array.isArray(cur.units) ? cur.units[uIdx] : null;
    const officialUnitTitle = (uMeta && uMeta[1]) || (unit && unit.title) || `Unit ${uIdx + 1}`;
    const officialCo = (uMeta && uMeta[4]) || '';
    const officialTopics = (uMeta && uMeta[5]) || (unit && unit.topics) || '';
    const exactTopic = (primarySec && primarySec.title) || officialUnitTitle;
    return `<div class="v9-syl-anchor" style="margin:6px 0 8px;padding:8px 11px;border:1px solid var(--border);border-left:3.5px solid var(--primary,#2563eb);border-radius:8px;background:var(--surface-2,rgba(37,99,235,.05));font-size:.74rem;line-height:1.5">
      <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;flex-wrap:wrap;margin-bottom:3px">
        <span style="font-weight:800;font-size:.67rem;text-transform:uppercase;letter-spacing:.04em;color:var(--primary,#2563eb)">1. Exact SBTET Topic · Official TG SBTET C-24 Curriculum</span>
        <span style="font-size:.66rem;font-weight:700;padding:1px 7px;border-radius:999px;background:rgba(15,118,110,.12);color:#0f766e">Subject Mode: ${_esc(prof.label)}</span>
      </div>
      <div style="font-weight:850;font-size:.86rem;color:var(--text)">${_esc(exactTopic)}</div>
      <div style="color:var(--muted);margin-top:2px"><strong>${_esc((subj && subj.code) || '')}</strong> — ${_esc((subj && subj.name) || '')} · ${_esc(officialUnitTitle)}${officialCo ? ` · <code>${_esc(officialCo)}</code>` : ''}</div>
      ${officialTopics ? `<div style="color:var(--muted);font-size:.7rem;margin-top:3px"><strong>Prescribed Syllabus Scope:</strong> ${_esc(officialTopics)}</div>` : ''}
      <div style="color:var(--muted);font-size:.68rem;margin-top:2px"><strong>Teaching Method:</strong> ${_esc(prof.method)}</div>
    </div>`;
  };

  // Wrap buildTwoPartOfflineLesson with Out-of-Syllabus Guard + Exact SBTET Anchor Strip + Subject-Adaptive 4-Step Order
  const _prevBuildOffline = window.buildTwoPartOfflineLesson;
  window.buildTwoPartOfflineLesson = function(entry) {
    if (!entry) return null;
    const chk = window.sbtetCheckInCurriculum(entry.q || '', entry.hits || []);
    if (!chk.inSyllabus) {
      return window.sbtetRenderOutOfSyllabusHtml(entry.q || '');
    }
    // Resolve top hit subject/unit metadata so we prepend the exact Official SBTET Topic strip
    let strip = '';
    try {
      const h0 = (entry.hits || []).find(h => h.sid && h.sid !== 'all' && typeof window.__sbtetResolveMeta === 'function') || (entry.hits || [])[0];
      if (typeof window.__sbtetResolveMeta === 'function') {
        const res = window.__sbtetResolveMeta(entry);
        if (res && res.subj && res.primarySec) {
          strip = window.sbtetBuildTopicHeaderStrip(res.subj, res.unit, res.uIdx, res.uKey, res.primarySec);
        }
      }
    } catch(_){}
    const inner = typeof _prevBuildOffline === 'function' ? _prevBuildOffline(entry) : null;
    if (!inner) return null;
    return strip + inner;
  };
})();


  /* ==================== v11 COMPLETE OFFICIAL C-24 SYLLABUS & DEEP LESSONS ==================== */
  window.V11_SEM5_SLO_MAP = {"ec501":{"u1":[["1.1"],[],["1.3"],["1.2","1.4","1.5","1.6","1.7","1.8"]],"u2":[["2.1","2.2","2.3","2.6"],["2.4","2.5"],[],["2.7","2.8","2.9"]],"u3":[["3.1","3.2","3.3","3.4"],["3.6","3.7"],["3.5","3.8","3.9","3.10","3.11"],["3.12","3.13","3.14"]],"u4":[["4.1","4.2","4.3","4.4"],["4.5"],["4.6","4.7","4.8"],["4.9","4.10"]],"u5":[["5.1","5.2","5.9"],["5.5","5.6"],["5.3","5.4","5.7","5.8","5.10"],["5.11"]],"u6":[["6.1","6.2","6.3","6.4"],["6.5"],["6.6","6.7","6.8"],["6.9","6.10"]]},"ec502":{"u1":[["1.1","1.2","1.3","1.6","1.8","1.9","1.10","1.11"],["1.4","1.5"],["1.7"],[]],"u2":[["2.1","2.2","2.4","2.5","2.6","2.7"],["2.8","2.9","2.10","2.14"],["2.3","2.11","2.12","2.13"],[]],"u3":[["3.1","3.2","3.3","3.5","3.6","3.7","3.8","3.9","3.11"],["3.10","3.12","3.13","3.14","3.15","3.16"],["3.4"],["3.17","3.18"]],"u4":[["4.1","4.2","4.4","4.8"],["4.3","4.5","4.11"],["4.6","4.7","4.9"],["4.10","4.12"]],"u5":[["5.1","5.2","5.3","5.8","5.10","5.12"],["5.6","5.7"],["5.4","5.5","5.11"],["5.9"]],"u6":[["6.1","6.2","6.5","6.12"],["6.3","6.4"],["6.6","6.8"],["6.7","6.9","6.10","6.11"]]},"ec503":{"u1":[["1.1","1.2","1.3","1.4","1.6","1.8"],["1.5"],["1.7","1.9"],["1.10","1.11"]],"u2":[["2.1"],["2.2"],["2.3","2.4"],["2.5","2.6"]],"u3":[["3.1","3.2","3.3","3.5","3.6"],["3.4"],[],["3.7"]],"u4":[["4.1","4.6"],["4.2"],["4.3","4.4","4.5"],["4.7","4.8"]],"u5":[["5.1","5.6"],["5.2"],["5.3","5.4"],["5.5"]],"u6":[["6.1","6.2"],["6.4"],["6.3"],["6.5","6.6","6.7","6.8"]]},"ec504":{"u1":[["1.2","1.3","1.4","1.10"],["1.5","1.6"],["1.1","1.7"],["1.8","1.9"]],"u2":[["2.1","2.6"],["2.2","2.3","2.4","2.5"],[],[]],"u3":[["3.1","3.2","3.3"],["3.4"],["3.5","3.6","3.7"],["3.8"]],"u4":[["4.1","4.2"],[],[],["4.3"]],"u5":[["5.2","5.4"],["5.3"],["5.5"],["5.1","5.6","5.7"]],"u6":[["6.1","6.2","6.3","6.4","6.5"],["6.6"],["6.7"],[]]},"cs505a":{"u1":[["1.1","1.2"],["1.3"],["1.4","1.6"],["1.5","1.7"]],"u2":[["2.1","2.5"],["2.2"],["2.3","2.4"],["2.6","2.7","2.8"]],"u3":[["3.1"],[],["3.2"],["3.3","3.4"]],"u4":[["4.1"],["4.2","4.3"],["4.4"],["4.5"]],"u5":[["5.1"],["5.2"],["5.3"],["5.4"]],"u6":[["6.1","6.2"],["6.3"],[],[]]},"ec505b":{"u1":[["1.1"],["1.2","1.4"],["1.3"],[]],"u2":[["2.1"],[],[],["2.2","2.3"]],"u3":[["3.1","3.2","3.6"],[],["3.5"],["3.3","3.4"]],"u4":[["4.1","4.8"],["4.2","4.3","4.7"],["4.4","4.5","4.6"],["4.9"]],"u5":[["5.1","5.2"],["5.3"],["5.4","5.5","5.7"],["5.6"]],"u6":[["6.1","6.2","6.3"],[],[],["6.4","6.5"]]},"ec506a":{"u1":[["1.1","1.2","1.3"],["1.4","1.5","1.6"],[],[]],"u2":[["2.1","2.2","2.3","2.6"],["2.4","2.5"],[],[]],"u3":[["3.1"],[],["3.2"],[]],"u4":[["4.1","4.2","4.3"],[],["4.4"],[]],"u5":[["5.1"],["5.2"],["5.3"],[]],"u6":[["6.2"],["6.1","6.3"],[],[]]},"cs506b":{"u1":[["1.2","1.3","1.4"],[],["1.1"],[]],"u2":[["2.1","2.2","2.3"],[],[],["2.4"]],"u3":[["3.1"],["3.2"],["3.3"],[]],"u4":[["4.1","4.2"],[],[],[]],"u5":[["5.1","5.2"],["5.3"],["5.4","5.5"],["5.6"]],"u6":[["6.3"],["6.1"],[],["6.2"]]}};
  /* ===== v11 INLINE VECTOR DIAGRAMS (Light & Dark Theme Aware, Zero Network!) ===== */

  /* ===== v11 OFFICIAL TG SBTET C-24 ENGINE =====
 * - Embeds & tracks 100% of official 2,133 Student Learning Outcomes (1.1..6.x)
 * - Zero-boilerplate strict 4-step official SBTET renderer for ALL topics
 * - Focus Mode (All Topics vs 1 Topic at a time) + jump-to-SLO pulse highlight
 * - Expanded Curriculum Explorer (tab-curriculum) + offline BM25 AI re-index
 */
(function(){
  const SLO_KEY = 'tg_sbtet_slo_done_v1';
  let sloDone = {};
  try { sloDone = JSON.parse(localStorage.getItem(SLO_KEY) || '{}') || {}; } catch(_) { sloDone = {}; }
  window.V11_FOCUS_MODE = false;
  window.V11_FOCUS_IDX = {};

  function _esc(s) { return window.__escapeHtml(s); }
  function _fmt(raw){
    if(!raw) return '';
    let s = _esc(raw);
    s = s.replace(/\*\*([^*]+?)\*\*/g, '<strong>$1</strong>');
    s = s.replace(/\*([^*\n]+?)\*/g, '<em>$1</em>');
    s = s.replace(/`([^`\n]+?)`/g, '<code style="font-family:ui-monospace,monospace;font-size:.9em;padding:1px 4px;border-radius:4px;background:rgba(100,116,139,.13)">$1</code>');
    s = s.replace(/\[\[([^\]\/]+?)\s*\/\s*([^\]]+?)\]\]/g,
      '<span class="v6-frac"><span class="v6-num">$1</span><span class="v6-den">$2</span></span>');
    return s;
  }
  function _bodyToHtml(txt){
    if(!txt) return '';
    const lines = String(txt).split(/\n+/).map(l => l.trim()).filter(Boolean);
    let out = '', inUl = false;
    for(const l of lines){
      if(/^[•\-–]\s+/.test(l)){
        if(!inUl){ out += '<ul class="v8-ul" style="margin:6px 0 8px 18px;line-height:1.62">'; inUl = true; }
        out += '<li style="margin:3px 0">' + _fmt(l.replace(/^[•\-–]\s+/, '')) + '</li>';
      } else {
        if(inUl){ out += '</ul>'; inUl = false; }
        out += '<p class="v8-p" style="margin:6px 0;line-height:1.65">' + _fmt(l) + '</p>';
      }
    }
    if(inUl) out += '</ul>';
    return out;
  }
  function _tblHtml(tbl){
    if(!tbl || !tbl.headers || !tbl.rows) return '';
    return `<div style="overflow-x:auto;margin:8px 0"><table class="v8-tbl" style="width:100%;border-collapse:collapse;font-size:12.4px">
      <thead><tr>${tbl.headers.map(h=>`<th>${_fmt(h)}</th>`).join('')}</tr></thead>
      <tbody>${tbl.rows.map(r=>`<tr>${r.map(c=>`<td>${_fmt(c)}</td>`).join('')}</tr>`).join('')}</tbody>
    </table></div>`;
  }
  function _saveSlo(){
    try { localStorage.setItem(SLO_KEY, JSON.stringify(sloDone)); } catch(_){}
  }

  window.v11GetSloDone = function(){ return sloDone; };
  window.v11CountTotalSlos = function(){
    const off = window.V11_OFFICIAL_SYLLABUS || {};
    let total = 0, done = 0;
    Object.keys(off).forEach(cid => {
      const units = off[cid].units || {};
      Object.keys(units).forEach(uk => {
        (units[uk].slos || []).forEach(s => {
          total++;
          if(sloDone[cid + ':' + uk + ':' + s.code]) done++;
        });
      });
    });
    return { total, done };
  };

  window.v11FindSecForSlo = function(cid, uKey, sloCode){
    const secs = (typeof BOOK_DATA !== 'undefined' && BOOK_DATA[cid] && BOOK_DATA[cid][uKey] && BOOK_DATA[cid][uKey].sections) || [];
    for(let i = 0; i < secs.length; i++){
      if(Array.isArray(secs[i].slos) && secs[i].slos.includes(sloCode)) return i;
    }
    return 0;
  };

  window.v11ToggleSlo = function(cid, uKey, sloCode, checked){
    const k = cid + ':' + uKey + ':' + sloCode;
    if(checked) sloDone[k] = 1;
    else delete sloDone[k];
    _saveSlo();
    const row = document.getElementById('v11slo_' + cid + '_' + uKey + '_' + sloCode.replace(/\W/g,'_'));
    if(row) row.classList.toggle('done', !!checked);
    // Update progress pill & bar cleanly without closing the details panel
    const offU = window.V11_OFFICIAL_SYLLABUS && V11_OFFICIAL_SYLLABUS[cid] && V11_OFFICIAL_SYLLABUS[cid].units && V11_OFFICIAL_SYLLABUS[cid].units[uKey];
    if(offU){
      const tot = (offU.slos || []).length;
      const dn = (offU.slos || []).filter(s => sloDone[cid + ':' + uKey + ':' + s.code]).length;
      const pill = document.getElementById('v11prog_pill_' + cid + '_' + uKey);
      const fill = document.getElementById('v11prog_fill_' + cid + '_' + uKey);
      if(pill) pill.textContent = `✓ ${dn}/${tot} Mastered`;
      if(fill) fill.style.width = (tot ? Math.round(dn*100/tot) : 0) + '%';
    }
  };

  window.v11JumpToSlo = function(cid, uKey, sloCode){
    const si = window.v11FindSecForSlo(cid, uKey, sloCode);
    if(window.V11_FOCUS_MODE){
      window.V11_FOCUS_IDX[cid + ':' + uKey] = si;
      window.v11ApplyFocus(cid, uKey);
    }
    const el = document.getElementById(`bsec_${cid}_${uKey}_${si}`);
    if(el){
      el.classList.remove('v11-pulse');
      void el.offsetWidth;
      el.classList.add('v11-pulse');
      if(typeof el.scrollIntoView === 'function') el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  window.v11SetFocusMode = function(on, cid, uKey){
    window.V11_FOCUS_MODE = !!on;
    window.v11ApplyFocus(cid, uKey);
  };
  window.v11StepFocus = function(cid, uKey, delta){
    const secs = (typeof BOOK_DATA !== 'undefined' && BOOK_DATA[cid] && BOOK_DATA[cid][uKey] && BOOK_DATA[cid][uKey].sections) || [];
    if(!secs.length) return;
    const k = cid + ':' + uKey;
    const cur = window.V11_FOCUS_IDX[k] || 0;
    window.V11_FOCUS_IDX[k] = (cur + delta + secs.length) % secs.length;
    window.V11_FOCUS_MODE = true;
    window.v11ApplyFocus(cid, uKey);
  };
  window.v11SelectTopic = function(cid, uKey, idx){
    window.V11_FOCUS_IDX[cid + ':' + uKey] = idx;
    if(window.V11_FOCUS_MODE){
      window.v11ApplyFocus(cid, uKey);
    } else {
      const el = document.getElementById(`bsec_${cid}_${uKey}_${idx}`);
      if(el){
        el.classList.remove('v11-pulse');
        void el.offsetWidth;
        el.classList.add('v11-pulse');
        if(typeof el.scrollIntoView === 'function') el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }
  };
  window.v11ApplyFocus = function(cid, uKey){
    const secs = (typeof BOOK_DATA !== 'undefined' && BOOK_DATA[cid] && BOOK_DATA[cid][uKey] && BOOK_DATA[cid][uKey].sections) || [];
    const k = cid + ':' + uKey;
    const active = Math.max(0, Math.min(secs.length - 1, window.V11_FOCUS_IDX[k] || 0));
    secs.forEach((_, i) => {
      const el = document.getElementById(`bsec_${cid}_${uKey}_${i}`);
      if(el) el.classList.toggle('v11-hidden-topic', window.V11_FOCUS_MODE && i !== active);
      const chip = document.getElementById(`v11chip_${cid}_${uKey}_${i}`);
      if(chip) chip.classList.toggle('active', window.V11_FOCUS_MODE && i === active);
    });
    const bAll = document.getElementById(`v11m_all_${cid}_${uKey}`);
    const bFoc = document.getElementById(`v11m_foc_${cid}_${uKey}`);
    const nav  = document.getElementById(`v11fnav_${cid}_${uKey}`);
    const lbl  = document.getElementById(`v11flbl_${cid}_${uKey}`);
    if(bAll) bAll.classList.toggle('active', !window.V11_FOCUS_MODE);
    if(bFoc) bFoc.classList.toggle('active', window.V11_FOCUS_MODE);
    if(nav)  nav.style.display = window.V11_FOCUS_MODE ? 'flex' : 'none';
    if(lbl)  lbl.textContent = `Topic ${active + 1} / ${secs.length}`;
  };

  // 1. Wrap v6BuildChapterTopHtml to prepend the Official TG SBTET C-24 Unit Banner + Clickable SLO Checklist + Focus Mode Bar
  const _origTop = window.v6BuildChapterTopHtml;
  window.v6BuildChapterTopHtml = function(subj, unit, uKey, ch){
    const base = (typeof _origTop === 'function') ? _origTop(subj, unit, uKey, ch) : '';
    const offC = window.V11_OFFICIAL_SYLLABUS && V11_OFFICIAL_SYLLABUS[subj.id];
    const offU = offC && offC.units && offC.units[uKey];
    const secs = (ch && ch.sections) || [];
    let banner = '';
    if(offU){
      const uNum = parseInt(uKey.replace(/\D/g,''), 10) || 1;
      const coTxt = (offC.cos && offC.cos[uNum - 1]) ? offC.cos[uNum - 1] : '';
      const slos = offU.slos || [];
      const covSet = new Set();
      secs.forEach(sc => (sc.slos || []).forEach(c => covSet.add(c)));
      const covered = slos.filter(s => covSet.has(s.code)).length;
      const mastered = slos.filter(s => sloDone[subj.id + ':' + uKey + ':' + s.code]).length;
      const pct = slos.length ? Math.round(mastered * 100 / slos.length) : 0;
      const periods = offU.periods ? `${offU.periods} Periods` : '';
      const sloRows = slos.map(s => {
        const isDone = !!sloDone[subj.id + ':' + uKey + ':' + s.code];
        const rid = 'v11slo_' + subj.id + '_' + uKey + '_' + s.code.replace(/\W/g,'_');
        const qSafe = _esc((s.text || '').replace(/['\\\n\r]/g, ' ').slice(0, 120));
        return `<div class="v11-slo-row ${isDone ? 'done' : ''}" id="${rid}">
          <input type="checkbox" ${isDone ? 'checked' : ''} aria-label="Mark outcome ${_esc(s.code)} mastered" data-on-change="v11ToggleSlo('${_esc(subj.id)}','${_esc(uKey)}','${_esc(s.code)}',this.checked)">
          <button type="button" class="v11-slo-link" data-on-click="v11JumpToSlo('${_esc(subj.id)}','${_esc(uKey)}','${_esc(s.code)}')"><b>${_esc(s.code)}</b> ${_esc(s.text)}</button>
          <button type="button" class="v11-slo-ai" data-on-click="openAiDrawer('${qSafe}','${_esc(subj.id)}')" title="Ask Study AI to explain this exact outcome">AI ✦</button>
        </div>`;
      }).join('');
      banner = `<section class="v11-unit-banner" aria-label="Official Unit Syllabus">
        <div class="v11-ub-head">
          <div class="v11-ub-co"><span class="v11-co-tag">CO${uNum}</span>${_esc(coTxt.replace(/^CO\d\s*[:\-–]\s*/i, '') || offU.title)}</div>
          <div class="v11-ub-pills">
            ${periods ? `<span class="v11-pill">⏱ ${_esc(periods)}</span>` : ''}
            <span class="v11-pill ok">★ ${covered}/${slos.length} Outcomes Covered</span>
            <span class="v11-pill" id="v11prog_pill_${_esc(subj.id)}_${_esc(uKey)}">✓ ${mastered}/${slos.length} Mastered</span>
          </div>
        </div>
        <div class="v11-prog-bar"><div class="v11-prog-fill" id="v11prog_fill_${_esc(subj.id)}_${_esc(uKey)}" style="width:${pct}%"></div></div>
        <details class="v11-slo-details">
          <summary><span>📋 Official TG SBTET C-24 Learning Outcomes (${slos.length}) — click any to jump or ask AI</span><span style="font-size:11px;opacity:.75">Expand ▾</span></summary>
          ${offU.content ? `<div style="margin-top:6px;padding:6px 9px;border-radius:7px;background:var(--surface);border:1px solid var(--border);font-size:11.5px;color:var(--text-2);line-height:1.48"><strong>Official Course Contents:</strong> ${_esc(offU.content)}</div>` : ''}
          <div class="v11-slo-grid">${sloRows}</div>
        </details>
      </section>`;
    }
    let focusBar = '';
    if(secs.length > 1){
      const curIdx = window.V11_FOCUS_IDX[subj.id + ':' + uKey] || 0;
      const chips = secs.map((sc, i) =>
        `<button type="button" class="v11-chip ${window.V11_FOCUS_MODE && i === curIdx ? 'active' : ''}" id="v11chip_${_esc(subj.id)}_${_esc(uKey)}_${i}" data-on-click="v11SelectTopic('${_esc(subj.id)}','${_esc(uKey)}',${i})" title="${_esc(sc.title)}">${_esc(sc.title)}</button>`
      ).join('');
      focusBar = `<div class="v11-focus-bar">
        <div class="v11-fb-seg">
          <button type="button" class="v11-fb-btn ${!window.V11_FOCUS_MODE ? 'active' : ''}" id="v11m_all_${_esc(subj.id)}_${_esc(uKey)}" data-on-click="v11SetFocusMode(false,'${_esc(subj.id)}','${_esc(uKey)}')">All ${secs.length} Topics</button>
          <button type="button" class="v11-fb-btn ${window.V11_FOCUS_MODE ? 'active' : ''}" id="v11m_foc_${_esc(subj.id)}_${_esc(uKey)}" data-on-click="v11SetFocusMode(true,'${_esc(subj.id)}','${_esc(uKey)}')">Focus (1 Topic)</button>
        </div>
        <div class="v11-fb-nav" id="v11fnav_${_esc(subj.id)}_${_esc(uKey)}" style="display:${window.V11_FOCUS_MODE ? 'flex' : 'none'}">
          <button type="button" class="v11-chip" data-on-click="v11StepFocus('${_esc(subj.id)}','${_esc(uKey)}',-1)">← Prev</button>
          <span id="v11flbl_${_esc(subj.id)}_${_esc(uKey)}">Topic ${curIdx + 1} / ${secs.length}</span>
          <button type="button" class="v11-chip" data-on-click="v11StepFocus('${_esc(subj.id)}','${_esc(uKey)}',1)">Next →</button>
        </div>
        <div class="v11-fb-chips">${chips}</div>
      </div>`;
      setTimeout(() => { if(window.V11_FOCUS_MODE) window.v11ApplyFocus(subj.id, uKey); }, 0);
    }
    return banner + focusBar + base;
  };

  // 2. Upgrade window.v8RenderBookTopicHtml: Zero boilerplate repetition + strict 4-step official SBTET order!
    const _origV8Render = window.v8RenderBookTopicHtml;
  window.v8RenderBookTopicHtml = function(subj, unit, uKey, ch, sec, si, opts){
    /* Build the optional V21 interactive diagram/circuit/3D lab (returns '' on Maths, English, Chemistry, Entrepreneurship). */
    let _v21LabHtml = '';
    try {
      if (typeof window.V21_TOPIC === 'function') {
        const h21 = window.V21_TOPIC({
          sid: String(subj.id || ''),
          title: String((sec && sec.title) || ''),
          unitName: String((unit && (unit.title || unit.name)) || uKey || ''),
          subject: String(subj.name || subj.title || ''),
          body: String((sec && sec.body) || ''),
          relation: String((sec && sec.formula) || ''),
          quick: String((sec && (sec.quick || sec.hook)) || '')
        });
        if (h21) _v21LabHtml = '<div class="v21-embed" style="margin-top:14px">' + h21 + '</div>';
      }
    } catch (_) {}
    const key = `${subj.id}:${uKey}:${si}`;
    // Preserve flagship hand-authored V8 interactive lessons (EXCEPT remapped/retired ec402:u5!)
    const deepLesson = window.V8_DEEP_LESSONS && window.V8_DEEP_LESSONS[key];
    if(deepLesson && !sec.v11OverrideV8){
      // v18: flagship V8 lessons keep their hand-authored body, plus deep explainer, flowchart, textbook panel, diagram & optional interactive lab.
      const _v8base = _origV8Render(subj, unit, uKey, ch, sec, si, opts);
      try{
        const tid18 = subj.id + ':' + uKey + ':' + si;
        const ctx18 = {
          title: sec.title || deepLesson.title || '',
          unit: (unit && (unit.title || unit.name)) || uKey,
          subject: subj.name || subj.title || '',
          sid: subj.id,
          body: sec.body || deepLesson.body || deepLesson.lead || sec.quick || deepLesson.quick || '',
          hook: deepLesson.lead || sec.hook || '',
          why: deepLesson.why || sec.why || '',
          formula: sec.formula || deepLesson.formula || '',
          table: sec.table || deepLesson.table || null,
          example: sec.example || deepLesson.example || '',
          tip: sec.tip || '',
          slos: Array.isArray(sec.slos) ? sec.slos : []
        };
        let extra = '';
        try{ if(window.v18Explain) extra += window.v18Explain(ctx18); }catch(_){}
        try{ if(window.v18Flowchart) extra += window.v18Flowchart(ctx18); }catch(_){}
        try{ if(window.v18Diagram) extra += window.v18Diagram(tid18, ctx18.title, ctx18.unit, subj.id); }catch(_){}
        try{ if(window.v17BooksHtml){ const b=window.v17BooksHtml(tid18); if(b) extra += '<div class="v18-sec"><div class="v18-sec-h"><span class="v18-n">📚</span><span>Prescribed Textbooks (SBTET C-24)</span></div>'+b+'</div>'; } }catch(_){}
        try{ if(window.v17PapersHtml){ const pp=window.v17PapersHtml(tid18); if(pp) extra += '<div class="v18-sec"><div class="v18-sec-h"><span class="v18-n">📝</span><span>How SBTET Asks This</span></div>'+pp+'</div>'; } }catch(_){}
        return _v8base + (extra ? '<div class="v18-flagship">'+extra+'</div>' : '') + _v21LabHtml;
      }catch(_){}
      return _v8base + _v21LabHtml;
    }

    const mode = (opts && opts.defaultMode) || 'learn';
    const topicClean = String(sec.title || '').replace(/^\d+(?:\.\d+)*\.?\s*/, '').trim();
    const pid = ('v8m_' + key + '_' + Math.random().toString(36).slice(2,6)).replace(/[^a-zA-Z0-9_]/g,'_');
    const slos = Array.isArray(sec.slos) ? sec.slos : [];
    const sloBadges = slos.length
      ? `<div class="v11-slo-badges">${slos.map(c=>`<span class="v11-sbadge">SLO ${_esc(c)}</span>`).join('')}</div>`
      : '';
    const svgHtml = sec.svgRaw
      ? `<figure class="v11-svg-fig">${sec.svgRaw}<figcaption class="v11-svg-cap">Figure — ${_esc(topicClean)} (${_esc(subj.code)} · ${uKey.toUpperCase()})</figcaption></figure>`
      : (sec.svg && window.V11_SVGS && V11_SVGS[sec.svg])
        ? `<figure class="v11-svg-fig">${V11_SVGS[sec.svg]}<figcaption class="v11-svg-cap">Figure — ${_esc(topicClean)} (${_esc(subj.code)} · ${uKey.toUpperCase()})</figcaption></figure>`
        : '';
    const symHtml = (Array.isArray(sec.symbols) && sec.symbols.length)
      ? `<table class="v11-sym-tbl"><thead><tr><th>Symbol</th><th>Meaning</th><th>Unit</th></tr></thead><tbody>${sec.symbols.map(r=>`<tr><td><strong>${_fmt(r[0])}</strong></td><td>${_fmt(r[1])}</td><td>${_fmt(r[2]||'—')}</td></tr>`).join('')}</tbody></table>`
      : '';
    const stepsHtml = (Array.isArray(sec.steps) && sec.steps.length)
      ? `<div style="margin-top:8px;font-size:12.4px;font-weight:750;color:#0d9488">Step-by-Step Procedure:</div><ol class="v11-steps">${sec.steps.map(st=>`<li>${_fmt(st)}</li>`).join('')}</ol>`
      : '';
    const know = (typeof window._aiFindKnowledge === 'function')
      ? (window._aiFindKnowledge(sec.title || '') || null)
      : null;
    const extraTablesHtml = Array.isArray(sec.tables) && sec.tables.length
      ? sec.tables.map(t => (t && t.title ? `<div style="margin:12px 0 4px;font-size:12.5px;font-weight:800;color:var(--text-2);">${_esc(t.title)}</div>` : '') + _tblHtml(t.rows || t)).join('')
      : '';
    const hasStep3 = !!(svgHtml || sec.formula || symHtml || sec.table || extraTablesHtml || sec.code || sec.example || (!svgHtml && know && know.ascii));

    // Distinct, non-redundant Quick Revision bullets
    const qItems = (Array.isArray(sec.qlist) && sec.qlist.length)
      ? sec.qlist
      : (sec.quick ? [sec.quick] : []);
    const checkHtml = (Array.isArray(sec.check) && sec.check.length)
      ? `<div style="margin-top:10px"><div style="font-size:12px;font-weight:800;color:var(--text-2);margin-bottom:4px">🧠 Quick Self-Check (tap to reveal)</div>${sec.check.map(qa=>
          `<details class="v11-check-card"><summary>${_fmt(qa[0])}</summary><div class="v11-check-ans">✓ ${_fmt(qa[1])}</div></details>`
        ).join('')}</div>`
      : '';

    const deep = (window.V6_DEEP_DATA && V6_DEEP_DATA[subj.id] && V6_DEEP_DATA[subj.id][uKey]) || null;

    // Strict 4-step Official SBTET Output Order:
    // 1. Exact SBTET topic name (+ SLO badges + intuition)
    // 2. Detailed explanation of every syllabus-mentioned concept
    // 3. Relevant diagrams, formulas, tables, code, or worked examples
    // 4. Separate quick revision notes (toggle tab + compact summary + self-check)
    const learnHtml = `
      ${sloBadges}
      ${sec.why ? `<div class="v11-why"><strong>Why this matters:</strong> ${_fmt(sec.why)}</div>` : (know && know.analogy ? `<div class="v11-why"><strong>Everyday intuition:</strong> ${_esc(know.analogy)}</div>` : '')}

      <div class="v8-h3 v11-step-hdr"><span class="v11-step-num">1</span> Detailed Explanation — ${_esc(topicClean)}</div>
      ${_bodyToHtml(sec.body || '')}
      ${stepsHtml}
      ${(deep && deep.mech && si === 0 && !sec.v11) ? `<p class="v8-p" style="margin-top:8px"><strong>Core Mechanism:</strong> ${_fmt(deep.mech)}</p>` : ''}

      ${hasStep3 ? `<div class="v8-h3 v11-step-hdr"><span class="v11-step-num">2</span> Visual Diagram, Formulas, Tables &amp; Worked Example</div>` : ''}
      ${svgHtml}
      ${sec.formula ? `<div class="v8-math-display" style="margin:8px 0">${_fmt(sec.formula)}</div>` : ''}
      ${symHtml}
      ${sec.table ? _tblHtml(sec.table) : ''}
      ${extraTablesHtml}
      ${sec.code ? `<pre class="v8-code" style="overflow-x:auto">${_esc(sec.code)}</pre>` : ''}
      ${(!svgHtml && know && know.ascii) ? `<pre class="v8-code" style="background:var(--surface-2);color:var(--text);overflow-x:auto">${_esc(know.ascii)}</pre>` : ''}
      ${sec.example ? `<div class="v8-simple v6-example" style="margin:8px 0"><span class="v6-example-lbl">✏️ Worked Example (Step-by-Step)</span>${_bodyToHtml(sec.example)}</div>` : ''}

      ${sec.mistake ? `<div class="v11-mistake"><strong>⚠️ Common Mistake to Avoid:</strong> ${_fmt(sec.mistake)}</div>` : (sec.tip ? `<div class="v11-mistake"><strong>💡 Key Exam Tip:</strong> ${_fmt(sec.tip)}</div>` : '')}
      ${checkHtml}
    `;

    const revHtml = `<div class="v8-rev-panel">
      ${qItems.length ? `<div class="v8-rev-card"><div class="v8-rev-card-ttl">⚡ Quick Revision Points</div><ul class="v8-ul" style="margin:2px 0 0 18px;line-height:1.58">${qItems.map(x=>`<li>${_fmt(x)}</li>`).join('')}</ul></div>` : ''}
      ${sec.formula ? `<div class="v8-rev-card"><div class="v8-rev-card-ttl">📐 Must-Remember Formula</div><div class="v8-math-display" style="margin:4px 0;font-size:13.5px">${_fmt(sec.formula)}</div></div>` : ''}
      ${sec.table ? `<div class="v8-rev-card"><div class="v8-rev-card-ttl">📊 Reference Table</div>${_tblHtml(sec.table)}</div>` : ''}
      ${(sec.mistake || sec.tip) ? `<div class="v8-rev-card"><div class="v8-rev-card-ttl">⚠️ Don't Slip Here</div><p class="v8-p" style="margin:0">${_fmt(sec.mistake || sec.tip)}</p></div>` : ''}
      ${checkHtml}
    </div>`;

    const isRev = mode === 'rev';
    const badgeLbl = sec.v11 ? '📘 Official C-24 Complete Lesson · Zero-Skip Edition' : '📘 Official C-24 Textbook Lesson · Quick Revision';
    return `<div class="v8-shell" id="${pid}">
      <div class="v8-mode-bar">
        <span class="v8-mode-tag">${badgeLbl}</span>
        <div class="v8-mode-btns">
          <button type="button" class="v8-mode-btn ${!isRev ? 'active' : ''}" data-m="learn" data-on-click="v8SetTopicMode('${pid}','learn')">1. Complete Lesson</button>
          <button type="button" class="v8-mode-btn ${isRev ? 'active' : ''}" data-m="rev" data-on-click="v8SetTopicMode('${pid}','rev')">2. Quick Revision</button>
        </div>
      </div>
      <div class="v8-pane" data-pane="learn" style="display:${!isRev ? 'block' : 'none'}">${learnHtml}${_v21LabHtml}</div>
      <div class="v8-pane" data-pane="rev" style="display:${isRev ? 'block' : 'none'}">
        ${revHtml}
        <div style="margin-top:10px"><button type="button" class="v8-mode-btn" data-on-click="v8SetTopicMode('${pid}','learn')">← Back to 1. Complete Lesson</button></div>
      </div>
    </div>`;
  };

  // 3. Enhance Curriculum Explorer (tab-curriculum) to append expandable Official SLO checklists (2,133 outcomes!)
  const _origCurRender = window.v6RenderCurriculum;
  if(typeof _origCurRender === 'function'){
    window.v6RenderCurriculum = function(){
      _origCurRender();
      try {
        const off = window.V11_OFFICIAL_SYLLABUS || {};
        const host = document.getElementById('v6CurriculumRoot') || document.getElementById('tab-curriculum');
        if(!host) return;
        const stats = window.v11CountTotalSlos();
        // Inject or update total SLO banner once
        let topBar = document.getElementById('v11CurStatsBar');
        if(!topBar){
          topBar = document.createElement('div');
          topBar.id = 'v11CurStatsBar';
          topBar.style.cssText = 'margin:8px 0 12px;padding:10px 14px;border-radius:10px;border:1px solid rgba(13,148,136,.35);background:rgba(13,148,136,.08);font-size:12.5px;font-weight:700;display:flex;flex-wrap:wrap;justify-content:space-between;gap:8px;align-items:center;';
          host.prepend(topBar);
        }
        topBar.innerHTML = `<span>📚 Official TG SBTET C-24 Complete Coverage: <strong>32 Courses</strong> · <strong>192 Units</strong> · <strong>${stats.total.toLocaleString()} Student Learning Outcomes</strong> (100% Mapped)</span><span class="v11-pill ok">✓ ${stats.done} / ${stats.total} Mastered</span>`;

        // Append ONE clean grouped Official SLO drawer per course card (Units 1–6)
        host.querySelectorAll('.v6-cur-card').forEach(card => {
          const openBtn = card.querySelector('.v6-open-btn[onclick*="v6OpenBookUnit("]');
          if(!openBtn) return;
          const m = String(openBtn.getAttribute('onclick') || '').match(/v6OpenBookUnit\(['"]([a-z0-9]+)['"]/i);
          if(!m) return;
          const cid = m[1];
          const offC = off[cid];
          if(!offC || !offC.units || card.querySelector(`.v11-cur-slos[data-c="${cid}"]`)) return;
          let cTotal = 0, cDone = 0;
          const uHtml = [1,2,3,4,5,6].map(un => {
            const uk = 'u' + un, u = offC.units[uk];
            if(!u || !u.slos || !u.slos.length) return '';
            cTotal += u.slos.length;
            u.slos.forEach(s => { if(sloDone[`${cid}:${uk}:${s.code}`]) cDone++; });
            return `<div style="margin:6px 0 8px"><div style="display:flex;justify-content:space-between;align-items:center;gap:6px;font-weight:700;font-size:12px;margin-bottom:3px"><span>Unit ${un}: ${_esc(u.title)} (${u.slos.length})</span><button type="button" class="v11-slo-jump" data-on-click="v6OpenBookUnit('${_esc(cid)}',${un-1})">Study Unit →</button></div><ol style="margin:2px 0 0 18px;padding:0;font-size:11.6px;line-height:1.45">${u.slos.map(s=>`<li>${sloDone[`${cid}:${uk}:${s.code}`]?'✓ ':''}<b>${_esc(s.code)}</b> ${_esc(s.text)}</li>`).join('')}</ol></div>`;
          }).join('');
          if(!cTotal) return;
          const det = document.createElement('details');
          det.className = 'v11-cur-slos';
          det.setAttribute('data-c', cid);
          det.innerHTML = `<summary>📋 All ${cTotal} Official Outcomes — Units 1–6 (${cDone}/${cTotal} done) ▾</summary><div style="padding-top:6px">${uHtml}</div>`;
          const cosBox = card.querySelector('.v6-cur-cos');
          if(cosBox) cosBox.insertAdjacentElement('afterend', det);
          else card.appendChild(det);
        });
      } catch(_){}
    };
  }

  // 4. Hydrate Sem V official SLO mappings + move TH1 Baud Rate Explorer to official EC-402 U2 + migrate stale EC-402 U5
  const _origV6Hyd = window.v6HydrateBooks;
  window.v6HydrateBooks = function(){
    if(typeof _origV6Hyd === 'function') _origV6Hyd();
    // Attach existing interactive 8051 Timers/Serial/Interrupts exemplar (TH1 Baud Rate Explorer) onto official EC-402 Unit 2 Topic 2.3!
    if(window.V8_DEEP_LESSONS && V8_DEEP_LESSONS['ec402:u5:0'] && !V8_DEEP_LESSONS['ec402:u2:2']){
      V8_DEEP_LESSONS['ec402:u2:2'] = V8_DEEP_LESSONS['ec402:u5:0'];
    }
    // Apply Sem V official SLO mappings + rich EC-505B (Signals & Systems) unit supplements
    const s5e = {
      u1: {
        why: 'Every communication, audio, radar, and biomedical waveform is a mathematical signal processed by an LTI system. Classifying energy vs power signals and checking causality/linearity/stability builds the foundation for Fourier, Laplace, and Z-transforms.',
        formula: 'Energy E = ∫_{-∞}^{∞} |x(t)|² dt  |  Power P = lim_{T→∞} (1/2T) ∫_{-T}^{T} |x(t)|² dt  |  Sifting: ∫ x(t)δ(t−t₀) dt = x(t₀)',
        table: { headers: ['Signal / System Property', 'Mathematical Test', 'Key Rule / Example'], rows: [
          ['Energy Signal', '0 < E < ∞, P = 0', 'Non-periodic decaying/finite pulses: e^(−at)u(t)'],
          ['Power Signal', '0 < P < ∞, E = ∞', 'Periodic & constant signals: A cos(ω₀t), u(t)'],
          ['Even vs Odd', 'x(−t)=x(t) vs x(−t)=−x(t)', 'x_e=[x(t)+x(−t)]/2, x_o=[x(t)−x(−t)]/2'],
          ['Linear System', 'T{ax₁+bx₂} = aT{x₁}+bT{x₂}', 'Must satisfy both Additivity & Homogeneity'],
          ['Causal System', 'y(t₀) depends only on t ≤ t₀', 'All real-time physical filters are causal'],
          ['BIBO Stable', '∫|h(t)|dt < ∞ (CT) or Σ|h[n]| < ∞ (DT)', 'Bounded input always produces bounded output']
        ]},
        example: 'Test whether x(t) = e^(−2t)u(t) is an Energy or Power signal.\nStep 1: E = ∫₀^∞ |e^(−2t)|² dt = ∫₀^∞ e^(−4t) dt = [−¼ e^(−4t)]₀^∞ = 1/4 J (finite!).\nStep 2: P = lim_{T→∞} E/(2T) = 0.\nConclusion: x(t) is an **Energy signal** with E = 0.25 J and P = 0 W.',
        check: { q: 'If x(t) = u(t) (unit step), what are its energy E and average power P?', a: 'E = ∫₀^∞ 1 dt = ∞, while P = lim_{T→∞} (1/2T)∫₀^T 1 dt = 1/2 W. Thus u(t) is a Power signal (0.5 W).' }
      },
      u2: {
        why: 'Periodic non-sinusoidal signals (square waves, clocks, sawtooths, rectified DC) contain a fundamental frequency plus integer harmonics. Fourier series decomposes any periodic wave satisfying Dirichlet conditions into pure sinusoids we can analyze through filters.',
        formula: 'x(t) = a₀ + Σ_{n=1}^{∞}[aₙ cos(nω₀t) + bₙ sin(nω₀t)]  |  cₙ = (1/T)∫_T x(t)e^(−jnω₀t) dt  |  Parseval: P = Σ|cₙ|²',
        table: { headers: ['Wave Symmetry', 'Condition', 'Surviving Coefficients'], rows: [
          ['Even symmetry', 'x(−t) = x(t)', 'a₀, aₙ only (all bₙ = 0; pure cosines)'],
          ['Odd symmetry', 'x(−t) = −x(t)', 'bₙ only (a₀ = 0, aₙ = 0; pure sines)'],
          ['Half-wave symmetry', 'x(t ± T/2) = −x(t)', 'Odd harmonics only (n = 1, 3, 5, …; a₀ = 0)'],
          ['Relation (Trig ↔ Exp)', 'c₀ = a₀, cₙ = (aₙ − jbₙ)/2', 'c_{−n} = cₙ* for real periodic x(t)']
        ]},
        example: 'For a symmetric odd square wave of amplitude ±A and period T, find its harmonics.\nStep 1: Odd symmetry ⇒ a₀ = 0, aₙ = 0. Half-wave symmetry ⇒ even n give bₙ = 0.\nStep 2: bₙ = (4A)/(nπ) for odd n = 1, 3, 5, … ⇒ x(t) = (4A/π)[sin(ω₀t) + (1/3)sin(3ω₀t) + (1/5)sin(5ω₀t) + …].',
        check: { q: 'Name the three Dirichlet conditions required for Fourier series convergence.', a: 'Over one period T: (1) x(t) is absolutely integrable (∫|x(t)|dt < ∞), (2) finite number of maxima & minima, and (3) finite number of finite discontinuities.' }
      },
      u3: {
        why: 'Real speech, single pulses, and bursts are non-periodic (T → ∞). The Fourier Transform generalizes Fourier series into a continuous frequency spectrum X(ω), showing exact bandwidth occupied by modulation, filters, and rectangular pulses.',
        formula: 'X(ω) = ∫_{-∞}^{∞} x(t) e^(−jωt) dt  |  x(t) = (1/2π)∫_{-∞}^{∞} X(ω) e^(jωt) dω  |  Parseval: E = (1/2π)∫|X(ω)|² dω',
        table: { headers: ['Time Signal x(t)', 'Fourier Transform X(ω)', 'Key Insight'], rows: [
          ['δ(t) (Unit impulse)', '1', 'Flat spectrum containing all frequencies equally'],
          ['1 (DC constant)', '2π δ(ω)', 'All power concentrated at ω = 0'],
          ['e^(−at) u(t), a > 0', '1 / (a + jω)', 'Low-pass magnitude 1/√(a²+ω²), phase −tan⁻¹(ω/a)'],
          ['rect(t/τ)', 'τ sinc(ωτ/2π)', 'Narrower pulse in time ⇒ wider bandwidth in freq!'],
          ['x(t) cos(ω_c t)', '½[X(ω−ω_c) + X(ω+ω_c)]', 'Modulation shifts spectrum to ±ω_c']
        ]},
        example: 'Find the Fourier transform of x(t) = e^(−3t)u(t) and its 3 dB cutoff frequency.\nStep 1: X(ω) = 1 / (3 + jω), |X(ω)| = 1 / √(9 + ω²).\nStep 2: DC gain |X(0)| = 1/3; half-power occurs when ω = 3 rad/s (f_c = 3/2π ≈ 0.477 Hz).',
        check: { q: 'If a signal x(t) is compressed in time as x(2t), how does its bandwidth change?', a: 'By time-scaling X(ω/a)/|a|, bandwidth DOUBLES (x(2t) ↔ ½ X(ω/2)). Faster signals need wider channels.' }
      },
      u4: {
        why: 'Convolution computes the exact output of ANY LTI system given its impulse response h(t); correlation detects weak radar/GPS echoes buried in noise; and Nyquist sampling enables lossless conversion of analog audio/video to digital bits.',
        formula: 'y(t) = x(t)*h(t) = ∫_{-∞}^{∞} x(τ)h(t−τ) dτ  |  R_xx(τ) = ∫ x(t)x(t−τ) dt  |  Nyquist: f_s ≥ 2 f_m',
        table: { headers: ['Operation / Concept', 'Time Domain', 'Frequency Domain / Peak'], rows: [
          ['Convolution', 'y(t) = x(t) * h(t)', 'Y(ω) = X(ω) · H(ω) (flip & slide)'],
          ['Auto-Correlation', 'R_xx(τ) = ∫ x(t)x(t−τ)dt', 'ESD Ψ_x(ω) = |X(ω)|²; max at τ = 0 equals E'],
          ['Cross-Correlation', 'R_xy(τ) = ∫ x(t)y(t−τ)dt', 'R_xy(τ) = R_yx(−τ) (measures delay/similarity)'],
          ['Under-sampling (f_s < 2f_m)', 'Spectral overlap', 'Aliasing distortion — irreversible without LPF'],
          ['Ideal Reconstruction', 'Sinc interpolation', 'Ideal LPF with cutoff f_m ≤ f_c ≤ f_s − f_m']
        ]},
        example: 'Find the Nyquist rate and interval for x(t) = 5 cos(2000πt) + 3 sin(6000πt).\nStep 1: Component freqs: f₁ = 1000 Hz, f₂ = 3000 Hz ⇒ highest f_m = 3000 Hz.\nStep 2: Nyquist rate f_N = 2 f_m = **6000 Hz** (6 kSa/s); Nyquist interval T_N = 1/f_N = **166.7 µs**.',
        check: { q: 'How does convolution differ from correlation mechanically?', a: 'Convolution folds (time-reverses) h(τ) to h(−τ) before shifting and multiplying; correlation shifts directly without folding.' }
      },
      u5: {
        why: 'Fourier Transform fails to converge for growing signals like e^(+at)u(t) or unstable systems. By multiplying by e^(−σt) (s = σ + jω), the Laplace Transform turns differential equations into simple algebra with initial conditions built right in.',
        formula: 'X(s) = ∫_{-∞}^{∞} x(t) e^(−st) dt  |  IVT: x(0⁺) = lim_{s→∞} sX(s)  |  FVT: x(∞) = lim_{s→0} sX(s)',
        table: { headers: ['Signal x(t)', 'Laplace X(s)', 'ROC (Region of Convergence)'], rows: [
          ['δ(t)', '1', 'All s-plane'],
          ['u(t)', '1 / s', 'Re(s) > 0'],
          ['e^(−at) u(t)', '1 / (s + a)', 'Re(s) > −a (right-sided)'],
          ['−e^(−at) u(−t)', '1 / (s + a)', 'Re(s) < −a (left-sided)'],
          ['tⁿ e^(−at) u(t)', 'n! / (s + a)^(n+1)', 'Re(s) > −a'],
          ['cos(ω₀t) u(t)', 's / (s² + ω₀²)', 'Re(s) > 0']
        ]},
        example: 'Find the inverse Laplace transform of X(s) = (2s + 5) / [(s + 1)(s + 2)] for Re(s) > −1.\nStep 1: Partial fractions: A = [2(−1)+5]/1 = 3; B = [2(−2)+5]/(−1) = −1.\nStep 2: Right-sided ROC ⇒ x(t) = **(3e^(−t) − e^(−2t)) u(t)**.',
        check: { q: 'When is a causal LTI system BIBO stable in the s-plane?', a: 'When ALL poles of H(s) lie strictly in the LEFT half of the s-plane (Re(p_i) < 0), so the ROC includes the jω-axis.' }
      },
      u6: {
        why: 'Just as Laplace handles continuous differential equations, the Z-transform handles discrete-time difference equations used in DSP chips, FIR/IIR digital filters, and microcontroller control loops.',
        formula: 'X(z) = Σ_{n=−∞}^{∞} x[n] z^(−n)  |  Mapping: z = e^(sT) ⇒ |z| = e^(σT), ∠z = ωT',
        table: { headers: ['s-Plane Region', 'Mapped z-Plane Region', 'Stability Meaning'], rows: [
          ['Left-half s-plane (σ < 0)', 'Inside unit circle (|z| < 1)', 'Causal DT system is BIBO stable!'],
          ['Imaginary axis (σ = 0)', 'On unit circle (|z| = 1)', 'DTFT exists if ROC includes |z| = 1'],
          ['Right-half s-plane (σ > 0)', 'Outside unit circle (|z| > 1)', 'Unstable causal pole (exponential growth)'],
          ['aⁿ u[n] ↔ z/(z − a)', 'ROC: |z| > |a|', 'Causal right-sided sequence'],
          ['−aⁿ u[−n−1] ↔ z/(z − a)', 'ROC: |z| < |a|', 'Anti-causal left-sided sequence']
        ]},
        example: 'Find X(z) and ROC for x[n] = (0.5)ⁿ u[n] + (0.2)ⁿ u[n].\nStep 1: Z{(0.5)ⁿu[n]} = z/(z−0.5), |z| > 0.5; Z{(0.2)ⁿu[n]} = z/(z−0.2), |z| > 0.2.\nStep 2: Sum ROC is intersection ⇒ **|z| > 0.5** (includes unit circle |z|=1, so stable!).',
        check: { q: 'What is the geometric condition in the z-plane for a causal discrete filter to be stable?', a: 'Every pole of H(z) must lie strictly INSIDE the unit circle (|p_i| < 1), so the ROC |z| > max|p_i| contains |z| = 1.' }
      }
    };
    if(typeof BOOK_DATA !== 'undefined' && BOOK_DATA.ec505b){
      Object.keys(s5e).forEach(uk => {
        const secs = BOOK_DATA.ec505b[uk] && BOOK_DATA.ec505b[uk].sections;
        if(secs && secs.length){
          const ex = s5e[uk];
          if(!secs[0].why) secs[0].why = ex.why;
          if(!secs[0].formula) secs[0].formula = ex.formula;
          if(!secs[0].table) secs[0].table = ex.table;
          const last = secs[secs.length - 1];
          if(!last.example) last.example = ex.example;
          if(!last.check) last.check = ex.check;
        }
      });
    }
    // Apply Sem V official SLO mappings
    const s5m = window.V11_SEM5_SLO_MAP || {};
    Object.keys(s5m).forEach(cid => {
      if(!BOOK_DATA[cid]) return;
      Object.keys(s5m[cid]).forEach(uk => {
        const secs = (BOOK_DATA[cid][uk] && BOOK_DATA[cid][uk].sections) || [];
        s5m[cid][uk].forEach((codes, i) => {
          if(secs[i]) secs[i].slos = codes;
        });
      });
    });
    // Migrate stale cached EC-402 Unit 5 title ("8051 Timers, Serial & Interrupts" -> official "Interfacing Devices")
    if(typeof state !== 'undefined' && Array.isArray(state.subjects)){
      const s402 = state.subjects.find(x => x && x.id === 'ec402');
      if(s402 && Array.isArray(s402.units) && s402.units[4] && /Timers|Interrupts/i.test(s402.units[4].title || '')){
        s402.units[4].title = 'Unit 5: Interfacing Devices';
        s402.units[4].topics = 'Need & classification of interfacing devices · parallel communication · 8255 PPI block diagram, control word format & BSR/Mode 0/1/2 · serial communication (sync/async) · RS-232 9-pin standard · 8251 USART · DMA & 8257 DMA controller · interrupt handling';
        if(s402.units[1] && !/Timers/i.test(s402.units[1].topics || '')){
          s402.units[1].topics = 'Microprocessor vs microcontroller · 8051 family & features · block diagram, SFRs, memory organization & external bus demux · 8051 Timers/Counters, Serial UART port & 5 Interrupts · 40-pin diagram';
        }
      }
    }
  };

  // 5. Extend offline Study AI BM25 Index with proper tokens/tf/tSet for all official SLOs & v11 fields!
  const _origExtend = window.t4ExtendAiIndex;
  window.t4ExtendAiIndex = function(){
    if(typeof _origExtend === 'function') _origExtend();
    try {
      if(typeof aiDocs === 'undefined' || !Array.isArray(aiDocs)) return;
      const tok = (typeof tokenize === 'function')
        ? tokenize
        : (str => String(str||'').toLowerCase().split(/[^a-z0-9]+/).filter(w => w.length >= 2));
      const off = window.V11_OFFICIAL_SYLLABUS || {};
      const addDoc = (doc, raw) => {
        const tokens = tok(raw);
        const tTokens = tok(doc.title || '');
        const tf = {};
        for(const w of tokens) tf[w] = (tf[w] || 0) + 1;
        doc.tokens = tokens; doc.tTokens = tTokens; doc.tf = tf; doc.tSet = new Set(tTokens);
        aiDocs.push(doc);
      };
      Object.keys(off).forEach(cid => {
        const c = off[cid];
        Object.keys(c.units || {}).forEach(uk => {
          const uIdx = Math.max(0, (parseInt(uk.replace(/\D/g,''),10)||1) - 1);
          const u = c.units[uk];
          const slosTxt = (u.slos || []).map(s => `${s.code} ${s.text}`).join(' | ');
          if(slosTxt){
            addDoc({
              id: `v11_slo_${cid}_${uk}`,
              sid: cid,
              code: c.code,
              uIdx,
              uKey: uk,
              type: 'slo',
              title: `${c.code} Unit ${uIdx+1}: ${u.title} (Official Outcomes)`,
              body: (u.content ? u.content + ' — ' : '') + slosTxt
            }, `${c.code} ${u.title} ${u.content || ''} ${slosTxt}`);
          }
        });
      });
      // Recompute aiAvgLen / aiIdf if present
      if(typeof aiDocs !== 'undefined' && aiDocs.length && typeof aiIdf === 'object' && aiIdf){
        const df = {}; let totalLen = 0;
        for(const d of aiDocs){
          totalLen += (d.tokens || []).length;
          const seen = new Set(d.tokens || []);
          for(const w of seen) df[w] = (df[w] || 0) + 1;
        }
        const N = aiDocs.length;
        Object.keys(df).forEach(w => { aiIdf[w] = Math.log(1 + (N - df[w] + 0.5) / (df[w] + 0.5)); });
        if(typeof aiAvgLen !== 'undefined') aiAvgLen = totalLen / N;
      }
    } catch(_){}
  };
})();


  // Init (v6 Pure Official TG SBTET C-24 Edition)
  ensureTurn3State();
  if (window.t4HydrateState) window.t4HydrateState();
  if (window.v6HydrateBooks) window.v6HydrateBooks();
  if (window.t4ExtendAiIndex) window.t4ExtendAiIndex();
  else rebuildAiIndex();
  if (window.t4RenderCtxBar) window.t4RenderCtxBar();
  if (window.t4RenderAiModeBars) window.t4RenderAiModeBars();
  updateStoragePill(safeSet(STORAGE_KEY, JSON.stringify(state)));
  if (typeof window.v8HydrateSims === 'function') setTimeout(window.v8HydrateSims, 0);
  /* === V13_JS_START === */
window.__v13Subjs = function(){ return (typeof state !== 'undefined' && state && state.subjects) ? state.subjects : []; };
window.__v13Labs = function(){ return (typeof state !== 'undefined' && state && state.labs) ? state.labs : []; };
window.__v13BookData = function(){ return (typeof BOOK_DATA !== 'undefined' && BOOK_DATA) ? BOOK_DATA : {}; };
window.__v14GetRecordSvg = function(rec){ try { return getRecordSvg(rec); } catch(_){ return ''; } };

window.__appRenderAll = renderAll;
window.renderBook = window.renderBook || renderBook;
window.renderSubjects = window.renderSubjects || renderSubjects;
})();
