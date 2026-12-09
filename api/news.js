/**
 * /api/news — Daily SBTET bulletin for the landing dashboard.
 * CommonJS (Vercel Node runtime).
 *
 * Strategy:
 *   1. Try the official SBTET Telangana notices endpoint (best effort).
 *   2. Fall back to a curated, verifiable curriculum/exam-rules bulletin.
 * Never invents dated circulars. Every item carries a `source`.
 */
'use strict';

const SBTEET_HOME = 'https://sbtet.telangana.gov.in';

// Curated fallback — facts from the published C-24 curriculum handbook.
// These are stable rules, not dated announcements, so they cannot go stale wrongly.
const CURRICULUM_BULLETIN = [
  {
    tag: 'Curriculum',
    title: 'C-24 curriculum is in force for 2024-25 onwards',
    body: 'TG SBTET C-24 replaced C-21. Semesters I–V carry 6 theory + 4 laboratory courses; Semester VI is the industry internship.',
    link: SBTEET_HOME
  },
  {
    tag: 'Credits',
    title: 'Each semester = 20 credits (theory 2.5, practical 1.25)',
    body: 'A diploma requires 120 credits across six semesters, per AICTE norms.',
    link: SBTEET_HOME
  },
  {
    tag: 'Exam pattern',
    title: 'CIE 60 + SEE 40 per course; 35/100 minimum to pass',
    body: 'Continuous Internal Evaluation carries 60 marks and the Semester End Examination 40. Minimum passing including internal marks is 35 for theory courses.',
    link: SBTEET_HOME
  },
  {
    tag: 'Attendance',
    title: '75% attendance is required to sit the SEE',
    body: 'Condonation exists within board limits for documented medical cases. Always confirm the current rule on the official portal.',
    link: SBTEET_HOME
  },
  {
    tag: 'Open book',
    title: 'Open-book assessment is used in selected subjects',
    body: 'SBTET introduced open-book exams to improve conceptual understanding. Check your subject’s current exam mode before the exam.',
    link: SBTEET_HOME
  },
  {
    tag: 'Minor / MOOC',
    title: 'Minor programmes and SWAYAM/NPTEL credit transfer are allowed',
    body: 'Up to five theory courses may be taken through SWAYAM/NPTEL with credit transfer, and a minor in another diploma is permitted.',
    link: SBTEET_HOME
  }
];

module.exports = async function handler(req, res) {
  // CORS
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed. Use GET.' });
  }

  // Cache for 6 hours on the CDN so the daily bulletin is cheap and stable.
  res.setHeader('Cache-Control', 's-maxage=21600, stale-while-revalidate=86400');

  const today = new Date().toISOString().slice(0, 10);
  const items = CURRICULUM_BULLETIN.slice();

  // Best-effort: try to pick up a live notice title from the board site.
  try {
    const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const timer = ctrl ? setTimeout(() => ctrl.abort(), 5000) : null;
    const r = await fetch(SBTEET_HOME, {
      signal: ctrl && ctrl.signal,
      headers: { 'user-agent': 'TGSBTET-C24-StudyHub/14 (+educational)' }
    });
    if (timer) clearTimeout(timer);
    if (r && r.ok) {
      const html = await r.text();
      // pull only plain notice titles; never fabricate
      const titles = [...html.matchAll(/<a[^>]*>([^<]{18,110})<\/a>/g)]
        .map(m => m[1].replace(/\s+/g, ' ').trim())
        .filter(t => /notice|exam|result|fee|timetable|circular|admission|semester/i.test(t))
        .slice(0, 4);
      titles.forEach(t => items.unshift({ tag: 'Live notice', title: t, body: 'Published on the official SBTET Telangana portal.', link: SBTEET_HOME }));
    }
  } catch (_) { /* silent: fallback bulletin stands */ }

  return res.status(200).json({
    date: today,
    source: 'sbtet.telangana.gov.in + C-24 curriculum',
    generated_at: new Date().toISOString(),
    items: items.slice(0, 12)
  });
};
