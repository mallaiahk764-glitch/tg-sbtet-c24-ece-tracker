// Optional Vercel Serverless Online AI Proxy (/api/ai)
// Automatically uses GEMINI_API_KEY, GROQ_API_KEY, or OPENAI_API_KEY if configured
// in Vercel Project Settings -> Environment Variables; otherwise falls back to free public LLM.
module.exports = async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  try {
    const { question = '', systemPrompt = '', messages = [] } = req.body || {};
    const q = String(question || '').trim().slice(0, 1500);
    const sys = String(systemPrompt || 'You are a TG SBTET C-24 ECE syllabus tutor.').slice(0, 8000);
    if (!q) return res.status(400).json({ error: 'Empty question' });

    const geminiKey = process.env.GEMINI_API_KEY;
    const groqKey = process.env.GROQ_API_KEY;
    const openaiKey = process.env.OPENAI_API_KEY;

    if (geminiKey) {
      const r = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(geminiKey)}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ contents: [{ parts: [{ text: sys + '\n\nStudent Question: ' + q }] }] })
        }
      );
      if (r.ok) {
        const d = await r.json();
        const text = d?.candidates?.[0]?.content?.parts?.map(p => p.text).join('\n') || '';
        if (text.trim()) return res.status(200).json({ text: text.trim(), provider: 'gemini-server' });
      }
    }

    const useKey = groqKey || openaiKey;
    const endpoint = groqKey
      ? 'https://api.groq.com/openai/v1/chat/completions'
      : openaiKey
        ? 'https://api.openai.com/openai/v1/chat/completions'
        : 'https://text.pollinations.ai/openai';
    const model = groqKey ? 'llama-3.3-70b-versatile' : openaiKey ? 'gpt-4o-mini' : 'openai';
    const headers = { 'Content-Type': 'application/json' };
    if (useKey) headers.Authorization = `Bearer ${useKey}`;

    const chatMsgs = Array.isArray(messages) && messages.length
      ? messages.slice(-8)
      : [{ role: 'system', content: sys }, { role: 'user', content: q }];

    const r = await fetch(endpoint, {
      method: 'POST',
      headers,
      body: JSON.stringify({ model, messages: chatMsgs, temperature: 0.25 })
    });
    if (!r.ok) return res.status(502).json({ error: 'Upstream HTTP ' + r.status });
    const ct = r.headers.get('content-type') || '';
    const text = ct.includes('json')
      ? ((await r.json())?.choices?.[0]?.message?.content || '')
      : await r.text();
    if (!text.trim()) return res.status(502).json({ error: 'Empty upstream reply' });
    return res.status(200).json({ text: text.trim(), provider: groqKey ? 'groq-server' : openaiKey ? 'openai-server' : 'public-proxy' });
  } catch (e) {
    return res.status(500).json({ error: e.message || 'Server error' });
  }
}
