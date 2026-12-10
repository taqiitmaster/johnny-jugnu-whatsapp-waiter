// Orda demo: server-side Groq call, so the API key never reaches the browser.
// Set GROQ_API_KEY (and optionally GROQ_MODEL) in Vercel → Project → Settings → Environment Variables.

const GROQ_URL = 'https://api.groq.com/openai/v1/chat/completions';
const MAX_MESSAGES = 30;
const MAX_CHARS = 30000;
const PER_MINUTE = 20; // per visitor IP, best effort (resets when the function cold-starts)
const hits = new Map();

function limited(ip) {
  const now = Date.now();
  const list = (hits.get(ip) || []).filter((t) => now - t < 60000);
  list.push(now);
  hits.set(ip, list);
  return list.length > PER_MINUTE;
}

async function callGroq(body, key) {
  return fetch(GROQ_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + key },
    body: JSON.stringify(body),
  });
}

module.exports = async (req, res) => {
  const key = process.env.GROQ_API_KEY;
  const model = process.env.GROQ_MODEL || 'openai/gpt-oss-120b';

  if (req.method === 'GET') {
    return res.status(200).json({ ok: true, configured: Boolean(key), model });
  }
  if (req.method !== 'POST') return res.status(405).json({ error: 'Use POST' });
  if (!key) return res.status(503).json({ error: 'GROQ_API_KEY is not set on the server' });

  const ip = String(req.headers['x-forwarded-for'] || 'local').split(',')[0].trim();
  if (limited(ip)) return res.status(429).json({ error: 'Too many messages, wait a minute' });

  let body = req.body;
  if (typeof body === 'string') {
    try { body = JSON.parse(body); } catch { body = null; }
  }
  const messages = body && Array.isArray(body.messages) ? body.messages : null;
  if (!messages || !messages.length || messages.length > MAX_MESSAGES) {
    return res.status(400).json({ error: 'Bad messages' });
  }
  const clean = [];
  let chars = 0;
  for (const m of messages) {
    if (!m || !['system', 'user', 'assistant'].includes(m.role) || typeof m.content !== 'string') {
      return res.status(400).json({ error: 'Bad message format' });
    }
    chars += m.content.length;
    clean.push({ role: m.role, content: m.content });
  }
  if (chars > MAX_CHARS) return res.status(413).json({ error: 'Conversation too long' });

  const payload = {
    model,
    messages: clean,
    temperature: 0.3,
    max_tokens: 600,
    response_format: { type: 'json_object' },
  };
  if (/gpt-oss/.test(model)) payload.reasoning_effort = 'low';

  try {
    let r = await callGroq(payload, key);
    if (r.status === 400) {
      delete payload.response_format;
      r = await callGroq(payload, key);
    }
    if (!r.ok) {
      const text = await r.text();
      return res.status(r.status === 429 ? 429 : 502).json({
        error: (r.status === 429 ? 'Groq free limit reached, wait a minute. ' : 'Groq error ' + r.status + '. ') + text.slice(0, 200),
      });
    }
    const j = await r.json();
    const content = j && j.choices && j.choices[0] && j.choices[0].message ? j.choices[0].message.content : '';
    return res.status(200).json({ content });
  } catch (e) {
    return res.status(502).json({ error: 'Could not reach Groq: ' + String(e && e.message ? e.message : e).slice(0, 160) });
  }
};
