window.V19_SOURCES = {
  publishers: {
    falcon:  { name: 'Falcon Publishers', city: 'Hyderabad', note: 'Polytechnic textbooks written to the SBTET syllabus; C-24 first-year titles verified.' },
    radiant: { name: 'Radiant Publishers', city: 'Hyderabad', note: 'Publishing polytechnic books since 1966; SBTET C-21/C-24 titled texts.' },
    unitech: { name: 'Uni-Tech Series', city: 'Hyderabad', note: 'Engineering Mathematics series prescribed alongside Falcon and Radiant.' }
  },
  // Verified titles (see v19_SOURCES.md for the evidence trail)
  titles: [
    { id:'fal-bem',    pub:'falcon',  title:'Basic Engineering Mathematics',              author:'M. Vishnumurthy',                        subjects:['sc102'], scheme:'C-24 Sem I, common to all branches' },
    { id:'fal-bp',     pub:'falcon',  title:'Basic Physics',                              author:'S. B. Singh',                            subjects:['sc103'], scheme:'C-24 Sem I' },
    { id:'rad-bp',     pub:'radiant', title:'Basic Physics',                              author:'M. Feroz Khan & Ch. S. B. Haranadh',     subjects:['sc103'], scheme:'C-21/C-24, 242 pp' },
    { id:'rad-ep',     pub:'radiant', title:'Engineering Physics (1st year, all branches)', author:'R. V. Krishnaiah',                     subjects:['sc103','sc203'], scheme:'Diploma 1st year' },
    { id:'fal-gec',    pub:'falcon',  title:'General Engineering Chemistry',              author:'Falcon Editorial Board',                 subjects:['sc104'], scheme:'C-24 Sem I' },
    { id:'fal-be',     pub:'falcon',  title:'Basic English',                              author:'Falcon Editorial Board',                 subjects:['hu101'], scheme:'C-21/C-24' },
    { id:'fal-beee',   pub:'falcon',  title:'Basic Electrical & Electronic Engineering',  author:'K. Manjunath & G. Nageswara Rao',        subjects:['ec105','ee105','cs106'], scheme:'C-21/C-24, EEE/ECE/ETC' },
    { id:'fal-bmt',    pub:'falcon',  title:'Basic Manufacturing Technology',             author:'Falcon Editorial Board',                 subjects:['me106'], scheme:'C-24' },
    { id:'uni-em',     pub:'unitech', title:'Engineering Mathematics I & II',             author:'Dr. J. Sairam',                          subjects:['sc102','sc202','sc301','sc401'], scheme:'SBTET prescribed series' }
  ],
  // Per-course grounding: which title this course's explanations follow
  courseBook: {
    sc102:'fal-bem', sc103:'rad-bp', sc104:'fal-gec', hu101:'fal-be',
    ec105:'fal-beee', ee105:'fal-beee', cs106:'fal-beee', me106:'fal-bmt',
    sc202:'uni-em', sc301:'uni-em', sc401:'uni-em',
    // remaining branch courses cite the Falcon C-24 series for their subject
  },
  chapterNote: 'Chapter numbers follow the prescribed Falcon/Radiant edition. Where the printed edition renumbers chapters, the unit title is authoritative.',

  resolve: function(courseId) {
    const id = this.courseBook[courseId];
    if (id) return this.titles.find(t => t.id === id) || null;
    return null;
  },
  describe: function(courseId) {
    const t = this.resolve(courseId);
    if (!t) return 'Falcon Publishers — SBTET C-24 prescribed text';
    return t.title + ' — ' + t.author + ' (' + this.publishers[t.pub].name + ')';
  },
  all: function() { return this.titles.slice(); }
};

window.V19_MEDIA = {
  cache: {},
  blacklist: /logo|icon|portrait|photo of|selfie|map of india|flag|emblem/i,
  STOP: new Set(['the','and','of','in','for','with','a','an','to','on','by','from','its','their','this','that','is','are','introduction','basic','basics','concept','concepts','principle','principles','theory','definition','meaning','types','type','classification','overview','working','construction','analysis','method','methods','process','system','systems','general','simple','using','through','via']),

  /**
   * Progressive query fallback. A textbook heading like
   * "3.1 Theory of Simple Bending" returns zero Commons hits, but
   * "Simple Bending" returns the right figure. Try widest first, then narrow.
   */
  candidates: function(topic, subject) {
    const clean = String(topic || '').replace(/^[\d.]+\s*/, '').replace(/\([^)]*\)/g, ' ').replace(/[—–]/g, ' ');
    const words = clean.split(/\s+/).filter(Boolean);
    const keep = words.filter(w => !this.STOP.has(w.toLowerCase()) && w.length > 2);
    const out = [];
    out.push(clean.replace(/\s+/g, ' ').trim());
    if (keep.length >= 3) out.push(keep.slice(0, 3).join(' '));
    if (keep.length >= 2) out.push(keep.slice(0, 2).join(' '));
    if (keep.length >= 1) out.push(keep[0]);
    if (keep.length >= 1 && subject) out.push(keep.slice(0, 2).join(' ') + ' ' + subject);
    return [...new Set(out.filter(x => x && x.length > 2))];
  },

  /**
   * Fetch one open-licensed image for a topic.
   * Returns { ok, url, thumb, title, author, license, source, sha1 } or { ok:false, reason }
   */
  fetch: async function(topic, subject) {
    const list = this.candidates(topic, subject);
    const ck = list[0] + '|' + (subject || '');
    if (this.cache[ck]) return this.cache[ck];
    for (const q of list) {
      const hit = await this._search(q);
      if (hit && hit.ok && hit.score >= 55) { this.cache[ck] = hit; return hit; }
    }
    const miss = { ok: false, reason: 'no open-licensed match after ' + list.length + ' query forms' };
    this.cache[ck] = miss;
    return miss;
  },

  _search: async function(q) {
    const u = 'https://commons.wikimedia.org/w/api.php?action=query&generator=search' +
      '&gsrnamespace=6&gsrlimit=10&prop=imageinfo&iiprop=url|size|mime|sha1|extmetadata' +
      '&iiurlwidth=520&origin=*&format=json&gsrsearch=' + encodeURIComponent(q);
    try {
      const r = await fetch(u, { headers: { 'Api-User-Agent': 'TGSBTET-StudyHub/19.0 (educational)' } });
      if (!r.ok) return null;
      const data = await r.json();
      const pages = Object.values((data.query && data.query.pages) || {});
      const terms = q.toLowerCase().split(/\W+/).filter(x => x.length > 2);
      const scored = [];
      for (const p of pages) {
        const ii = p.imageinfo && p.imageinfo[0];
        if (!ii || !['image/jpeg','image/png','image/svg+xml','image/webp'].includes(ii.mime)) continue;
        const m = ii.extmetadata || {};
        const lic = String((m.LicenseShortName && m.LicenseShortName.value) || '').replace(/<[^>]+>/g, '');
        if (!/(public|pd|cc0|cc[\s-]*by|gfdl)/i.test(lic) || /(non-free|nc-|nd-)/i.test(lic)) continue;
        const title = p.title.replace(/^File:/i, '').replace(/\.[^.]+$/, '').replace(/_/g, ' ');
        if (this.blacklist.test(title)) continue;
        const desc = String((m.ImageDescription && m.ImageDescription.value) || '').replace(/<[^>]+>/g, '').slice(0, 150);
        const hay = (title + ' ' + desc).toLowerCase();
        const hits = terms.filter(t => hay.includes(t)).length;
        scored.push({
          ok: true, query: q,
          title: title,
          url: ii.url,
          thumb: ii.thumburl || ii.url,
          author: String((m.Artist && m.Artist.value) || 'Wikimedia Commons contributor').replace(/<[^>]+>/g, '').slice(0, 80),
          license: lic,
          source: 'https://commons.wikimedia.org/wiki/' + encodeURIComponent(p.title.replace(/ /g, '_')),
          sha1: ii.sha1 || '',
          width: ii.width, height: ii.height,
          score: Math.min(97, Math.round(50 + (terms.length ? (hits / terms.length) * 45 : 10)))
        });
      }
      scored.sort((a, b) => b.score - a.score);
      return scored[0] || null;
    } catch (e) {
      return null;
    }
  },

  /** Render a figure block with full attribution, or nothing at all. */
  html: function(m, topic) {
    if (!m || !m.ok) return '';
    return '<figure class="v19-fig">' +
      '<img src="' + m.thumb + '" alt="' + topic.replace(/"/g, '&quot;') + '" loading="lazy" referrerpolicy="no-referrer">' +
      '<figcaption>' +
        '<strong>' + m.title + '</strong>' +
        '<span class="v19-fig-meta">' +
          'Author: ' + m.author + ' · Licence: <b>' + m.license + '</b>' +
          ' · <a href="' + m.source + '" target="_blank" rel="noopener">Source on Wikimedia Commons ↗</a>' +
          ' · SHA-1 ' + m.sha1.slice(0, 12) + '…' +
        '</span>' +
      '</figcaption></figure>';
  }
};

window.__v19CourseNames={"hu101":{"name":"Basic English","code":"HU-101","sem":1},"sc102":{"name":"Basic Engineering Mathematics","code":"SC-102","sem":1},"sc103":{"name":"Basic Physics","code":"SC-103","sem":1},"sc104":{"name":"General Engineering Chemistry","code":"SC-104","sem":1},"cs105":{"name":"Computer Fundamentals & Hardware","code":"CS-105","sem":1},"cs106":{"name":"Basic Electrical & Electronics Engg","code":"CS-106","sem":1},"hu201":{"name":"Advanced English","code":"HU-201","sem":2},"sc202":{"name":"Engineering Mathematics","code":"SC-202","sem":2},"sc203":{"name":"Applied Physics","code":"SC-203","sem":2},"sc204":{"name":"Applied Engineering Chemistry","code":"SC-204","sem":2},"cs205":{"name":"Programming in C","code":"CS-205","sem":2},"cs206":{"name":"Web Designing (HTML/CSS/JS)","code":"CS-206","sem":2},"sc301":{"name":"Applied Engineering Mathematics","code":"SC-301","sem":3},"cs302":{"name":"Digital Electronics & Computer Org.","code":"CS-302","sem":3},"cs303":{"name":"Data Structures through C","code":"CS-303","sem":3},"cs304":{"name":"OOP through C++","code":"CS-304","sem":3},"cs305":{"name":"Computer Networks","code":"CS-305","sem":3},"cs306":{"name":"Linux & Shell Programming","code":"CS-306","sem":3},"sc401":{"name":"Advanced Engineering Mathematics","code":"SC-401","sem":4},"cs402":{"name":"Java Programming","code":"CS-402","sem":4},"cs403":{"name":"Python Programming","code":"CS-403","sem":4},"cs404":{"name":"Relational Database Mgmt Systems","code":"CS-404","sem":4},"cs405":{"name":"Cryptography & Network Security","code":"CS-405","sem":4},"cs406":{"name":"Operating Systems","code":"CS-406","sem":4},"ec501":{"name":"Entrepreneurship & Startups","code":"EC-501","sem":5},"cs502":{"name":".NET Programming through C#","code":"CS-502","sem":5},"cs503":{"name":"Mobile Application Development","code":"CS-503","sem":5},"cs504":{"name":"Software Engineering","code":"CS-504","sem":5},"cs505a":{"name":"Internet of Things (IoT) [Elective I]","code":"CS-505(A)","sem":5},"cs506b":{"name":"Machine Learning [Elective II]","code":"CS-506(B)","sem":5},"ee105":{"name":"Basic Electrical Engineering","code":"EE-105","sem":1},"ee106":{"name":"Electrical Engineering Materials","code":"EE-106","sem":1},"ee206":{"name":"DC Circuits & Networks","code":"EE-206","sem":2},"ee302":{"name":"Electrical Circuits (AC)","code":"EE-302","sem":3},"ee303":{"name":"DC Machines & Batteries","code":"EE-303","sem":3},"ee304":{"name":"Electrical & Electronic Measurements","code":"EE-304","sem":3},"ee305":{"name":"Analog & Digital Electronics","code":"EE-305","sem":3},"ee306":{"name":"Power Generation Systems","code":"EE-306","sem":3},"ee402":{"name":"AC Machines-I (Transformers & Ind.)","code":"EE-402","sem":4},"ee403":{"name":"Transmission & Distribution","code":"EE-403","sem":4},"ee404":{"name":"Power Electronics & PLC","code":"EE-404","sem":4},"ee405":{"name":"Electrical Installation & Estimation","code":"EE-405","sem":4},"ee501":{"name":"Industrial Mgmt & Entrepreneurship","code":"EE-501","sem":5},"ee502":{"name":"AC Machines-II (Synchronous)","code":"EE-502","sem":5},"ee503":{"name":"Switchgear & Protection","code":"EE-503","sem":5},"ee504":{"name":"Electrical Utilization & Traction","code":"EE-504","sem":5},"ee505a":{"name":"Electric Vehicles & Smart Grid","code":"EE-505(A)","sem":5},"ee506a":{"name":"Microcontrollers & Drives","code":"EE-506(A)","sem":5},"me105":{"name":"Engineering Mechanics","code":"ME-105","sem":1},"me106":{"name":"Workshop Technology","code":"ME-106","sem":1},"me206":{"name":"Engineering Materials","code":"ME-206","sem":2},"me302":{"name":"Strength of Materials","code":"ME-302","sem":3},"me303":{"name":"Thermal Engineering-I","code":"ME-303","sem":3},"me304":{"name":"Manufacturing Technology-I","code":"ME-304","sem":3},"me305":{"name":"Fluid Mechanics & Hydraulic Machines","code":"ME-305","sem":3},"me306":{"name":"Basic Electrical & Electronics Engg","code":"ME-306","sem":3},"me402":{"name":"Design of Machine Elements","code":"ME-402","sem":4},"me403":{"name":"Thermal Engineering-II (IC Engines)","code":"ME-403","sem":4},"me404":{"name":"Manufacturing Technology-II (CNC)","code":"ME-404","sem":4},"me405":{"name":"Heat Power & RAC","code":"ME-405","sem":4},"me406":{"name":"Production Drawing & Metrology","code":"ME-406","sem":4},"me501":{"name":"Industrial Mgmt, Entrepreneurship & Startups","code":"ME-501","sem":5},"me502":{"name":"CAD/CAM & Additive Manufacturing","code":"ME-502","sem":5},"me503":{"name":"Industrial Engineering & QC","code":"ME-503","sem":5},"me504":{"name":"Automobile Engineering","code":"ME-504","sem":5},"me505a":{"name":"Robotics & Mechatronics","code":"ME-505(A)","sem":5},"me506a":{"name":"Renewable Energy Systems","code":"ME-506(A)","sem":5},"ce105":{"name":"Engineering Mechanics","code":"CE-105","sem":1},"ce106":{"name":"Surveying-I","code":"CE-106","sem":1},"ce206":{"name":"Construction Materials & Building Tech","code":"CE-206","sem":2},"ce302":{"name":"Mechanics of Solids","code":"CE-302","sem":3},"ce303":{"name":"Hydraulics & Fluid Mechanics","code":"CE-303","sem":3},"ce304":{"name":"Surveying-II (Theodolite/Total Station)","code":"CE-304","sem":3},"ce305":{"name":"Construction Practice & Concrete Tech","code":"CE-305","sem":3},"ce306":{"name":"Civil Engineering Drawing","code":"CE-306","sem":3},"ce402":{"name":"Theory of Structures","code":"CE-402","sem":4},"ce403":{"name":"Reinforced Concrete Structures (RCC)","code":"CE-403","sem":4},"ce404":{"name":"Transportation Engineering","code":"CE-404","sem":4},"ce405":{"name":"Geotechnical / Soil Engineering","code":"CE-405","sem":4},"ce406":{"name":"Irrigation Engineering","code":"CE-406","sem":4},"ce501":{"name":"Construction Mgmt & Entrepreneurship","code":"CE-501","sem":5},"ce502":{"name":"Design of Steel Structures","code":"CE-502","sem":5},"ce503":{"name":"Environmental & Water Supply Engg","code":"CE-503","sem":5},"ce504":{"name":"Quantity Surveying & Estimation","code":"CE-504","sem":5},"ce505a":{"name":"Green Buildings & Energy Conservation","code":"CE-505(A)","sem":5},"ce506a":{"name":"BIM & Smart Infrastructure","code":"CE-506(A)","sem":5},"ai303":{"name":"Linear Algebra & Probability for AI","code":"AI-303","sem":3},"ai404":{"name":"Foundations of Data Science","code":"AI-404","sem":4},"ai405":{"name":"Artificial Intelligence Principles","code":"AI-405","sem":4},"ai503":{"name":"Deep Learning & Neural Networks","code":"AI-503","sem":5},"ai504":{"name":"Natural Language Processing (NLP)","code":"AI-504","sem":5},"ai506a":{"name":"Cloud Computing & Big Data","code":"AI-506(A)","sem":5}};
