// Optional Vercel Serverless Educational Media Retrieval Proxy (/api/media)
// Rate-limited, license-filtered Wikimedia Commons search returning real candidate records
// (Candidates are ALWAYS returned as PENDING REVIEW — never auto-published!)

const ALLOWED_LIC = /(public\s*domain|pd-|cc0|cc[\s-]*zero|cc[\s-]*by|creative\s*commons|gfdl|mit|bsd|apache)/i;
const BLOCKED_LIC = /(non-free|fair\s*use|all\s*rights\s*reserved|copyrighted|nc-|nd-)/i;
const RATE = new Map();

function stripHtml(s) {
  return String(s || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 220);
}

module.exports = async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  res.setHeader('Cache-Control', 'public, s-maxage=3600, stale-while-revalidate=600');
  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method !== 'GET') return res.status(405).json({ error: 'Method not allowed' });

  // Basic per-IP rate limit (25 req/min)
  const ip = String(req.headers['x-forwarded-for'] || 'local').split(',')[0].trim();
  const now = Date.now();
  const hist = (RATE.get(ip) || []).filter(t => now - t < 60000);
  if (hist.length >= 25) return res.status(429).json({ error: 'Rate limit exceeded. Try again in 1 minute.' });
  hist.push(now);
  RATE.set(ip, hist);

  const q = String((req.query && req.query.q) || '').trim().slice(0, 140);
  if (!q || q.length < 2) return res.status(400).json({ error: 'Missing search query ?q=' });

  const limit = Math.min(10, Math.max(1, parseInt((req.query && req.query.limit) || '6', 10) || 6));
  const params = new URLSearchParams({
    action: 'query',
    generator: 'search',
    gsrnamespace: '6',
    gsrsearch: q,
    gsrlimit: String(limit),
    prop: 'imageinfo',
    iiprop: 'url|size|mime|sha1|extmetadata',
    iiurlwidth: '480',
    format: 'json'
  });

  try {
    const resp = await fetch('https://commons.wikimedia.org/w/api.php?' + params.toString(), {
      headers: { 'User-Agent': 'TGSBTETStudyHub/13.0 (https://tg-sbtet-c24-ece-tracker.vercel.app; educational-proxy)' }
    });
    if (!resp.ok) return res.status(502).json({ error: 'Wikimedia Commons HTTP ' + resp.status });
    const data = await resp.json();
    const pages = Object.values((data.query && data.query.pages) || {}).sort((a, b) => (a.index || 99) - (b.index || 99));
    const qTerms = q.toLowerCase().split(/\W+/).filter(w => w.length > 2);

    const candidates = [];
    for (const p of pages) {
      const ii = (p.imageinfo && p.imageinfo[0]) || null;
      if (!ii) continue;
      if (!['image/jpeg', 'image/png', 'image/svg+xml', 'image/webp'].includes(ii.mime)) continue;
      if ((ii.width || 0) < 160 || (ii.height || 0) < 120) continue;
      const meta = ii.extmetadata || {};
      const lic = stripHtml((meta.LicenseShortName && meta.LicenseShortName.value) || '');
      const terms = stripHtml((meta.UsageTerms && meta.UsageTerms.value) || '');
      if (BLOCKED_LIC.test(lic + ' ' + terms) || !ALLOWED_LIC.test(lic + ' ' + terms)) continue;

      const title = p.title || '';
      const desc = stripHtml((meta.ImageDescription && meta.ImageDescription.value) || '');
      const hay = (title + ' ' + desc).toLowerCase();
      const hits = qTerms.filter(t => hay.includes(t)).length;
      const score = Math.min(98, Math.round(52 + (qTerms.length ? (hits / qTerms.length) * 44 : 20)));

      candidates.push({
        file_title: title,
        title: title.replace(/^File:/i, '').replace(/\.[^.]+$/, '').replace(/_/g, ' '),
        description: desc,
        source_url: 'https://commons.wikimedia.org/wiki/' + encodeURIComponent(title.replace(/ /g, '_')),
        remote_url: ii.thumburl || ii.url,
        orig_url: ii.url,
        mime: ii.mime,
        format: ii.mime.split('/').pop().toUpperCase().replace('SVG+XML', 'SVG'),
        width: ii.width,
        height: ii.height,
        sha1: ii.sha1 || '',
        license: lic || terms.slice(0, 48),
        author: stripHtml((meta.Artist && meta.Artist.value) || '') || 'Wikimedia Commons Contributor',
        relevance_score: score,
        screening_band: score >= 95 ? 'Excellent candidate' : score >= 85 ? 'Strong candidate' : score >= 70 ? 'Manual review required' : 'Reject recommended',
        verification_status: 'PENDING REVIEW',
        publication_status: 'UNPUBLISHED'
      });
    }
    return res.status(200).json({ query: q, count: candidates.length, candidates });
  } catch (err) {
    return res.status(502).json({ error: String(err && err.message || err) });
  }
};
