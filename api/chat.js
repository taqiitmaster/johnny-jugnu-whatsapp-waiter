// Orda: the AI waiter's server. Keys stay here, never in the page.
// Vercel → Project → Settings → Environment Variables:
//   GEMINI_API_KEY  (Google AI Studio key, used first)
//   GROQ_API_KEY    (optional backup, used only when Gemini is busy)
//   GEMINI_MODEL / GROQ_MODEL (optional, to force one model)

const MAX_MESSAGES = 30;
const MAX_CHARS = 40000;
const PER_MINUTE = 20; // per visitor, best effort
const hits = new Map();
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const PER_CALL_MS = 9000; // a model that has not answered in 9 s is skipped
const withTimeout = (opts) => ({ ...opts, signal: AbortSignal.timeout(PER_CALL_MS) });

function limited(ip) {
  const now = Date.now();
  const list = (hits.get(ip) || []).filter((t) => now - t < 60000);
  list.push(now);
  hits.set(ip, list);
  return list.length > PER_MINUTE;
}

/* ---------------- Gemini ---------------- */
const GEM = 'https://generativelanguage.googleapis.com/v1beta';
let gemCache = null;
// Ask Google which models this key can use, then try the newest Flash models first.
async function geminiModels(key) {
  if (gemCache && Date.now() - gemCache.t < 3600000) return gemCache.list;
  let names = [];
  try {
    const r = await fetch(GEM + '/models?pageSize=1000', { headers: { 'x-goog-api-key': key } });
    if (r.ok) {
      const j = await r.json();
      names = (j.models || [])
        .filter((m) => (m.supportedGenerationMethods || []).includes('generateContent'))
        .map((m) => String(m.name || '').replace(/^models\//, ''));
    }
  } catch (e) {}
  const skip = /tts|live|image|audio|robot|omni|embed|vision|deep-research|computer|antigravity|learnlm|gemma|aqa|exp|banana/;
  const ver = (n) => { const m = n.match(/gemini-(\d+(?:\.\d+)?)/); return m ? parseFloat(m[1]) : 0; };
  const pick = (re) => names.filter((n) => re.test(n) && !skip.test(n) && !/preview/.test(n)).sort((a, b) => ver(b) - ver(a));
  const flash = pick(/^gemini-[\d.]+-flash$/);
  const lite = pick(/^gemini-[\d.]+-flash-lite$/);
  // Newest Flash first, then Flash-Lite: if Flash hits its daily limit, Flash-Lite (separate, larger allowance) answers.
  let list = [...flash.slice(0, 1), ...lite.slice(0, 1), ...flash.slice(1, 3), ...lite.slice(1, 2)];
  if (!list.length) list = ['gemini-3.5-flash', 'gemini-3.5-flash-lite', 'gemini-2.5-flash'];
  if (process.env.GEMINI_MODEL) list = [process.env.GEMINI_MODEL.trim(), ...list.filter((m) => m !== process.env.GEMINI_MODEL.trim())];
  if (names.length) gemCache = { t: Date.now(), list };
  return list;
}

function toGemini(messages) {
  const system = messages.filter((m) => m.role === 'system').map((m) => m.content).join('\n\n');
  const contents = [];
  for (const m of messages) {
    if (m.role === 'system') continue;
    const role = m.role === 'assistant' ? 'model' : 'user';
    const last = contents[contents.length - 1];
    if (last && last.role === role) last.parts[0].text += '\n' + m.content;
    else contents.push({ role, parts: [{ text: m.content }] });
  }
  if (!contents.length || contents[0].role !== 'user') contents.unshift({ role: 'user', parts: [{ text: '(customer opened the chat)' }] });
  if (contents[contents.length - 1].role !== 'user') contents.push({ role: 'user', parts: [{ text: '(continue)' }] });
  return { system, contents };
}

async function callGemini(model, messages, key) {
  const { system, contents } = toGemini(messages);
  const gen = { temperature: 0.6, maxOutputTokens: 1024, responseMimeType: 'application/json' };
  const thinking = /gemini-2\./.test(model) ? { thinkingBudget: 0 } : { thinkingLevel: 'low' };
  const attempts = [
    { ...gen, thinkingConfig: thinking },
    gen,
    { temperature: 0.6, maxOutputTokens: 1024 },
  ];
  let r;
  for (const generationConfig of attempts) {
    r = await fetch(GEM + '/models/' + encodeURIComponent(model) + ':generateContent', withTimeout({
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
      body: JSON.stringify({ systemInstruction: { parts: [{ text: system }] }, contents, generationConfig }),
    }));
    if (r.status !== 400) break;
    const t = await r.clone().text();
    if (/API key|API_KEY/i.test(t)) break;
  }
  if (!r.ok) return { status: r.status, error: (await r.text()).slice(0, 200), retry: Number(r.headers.get('retry-after')) || 0 };
  const j = await r.json();
  const parts = (j.candidates && j.candidates[0] && j.candidates[0].content && j.candidates[0].content.parts) || [];
  const text = parts.filter((p) => !p.thought && p.text).map((p) => p.text).join('').trim();
  return text ? { content: text } : { status: 200, error: 'empty reply (' + ((j.candidates && j.candidates[0] && j.candidates[0].finishReason) || 'no candidate') + ')' };
}

/* ---------------- Groq (backup) ---------------- */
const GROQ = 'https://api.groq.com/openai/v1';
const GROQ_FALLBACKS = 'openai/gpt-oss-20b,llama-3.3-70b-versatile,meta-llama/llama-4-scout-17b-16e-instruct,moonshotai/kimi-k2-instruct-0905,qwen/qwen3-32b';
let groqCache = null;
async function groqModels(key) {
  const main = process.env.GROQ_MODEL || 'openai/gpt-oss-120b';
  const wanted = [main, ...String(process.env.GROQ_FALLBACK_MODELS || GROQ_FALLBACKS).split(',')].map((m) => m.trim()).filter((m, i, a) => m && a.indexOf(m) === i);
  if (!groqCache || Date.now() - groqCache.t > 3600000) {
    try {
      const r = await fetch(GROQ + '/models', { headers: { Authorization: 'Bearer ' + key } });
      if (r.ok) groqCache = { t: Date.now(), set: new Set(((await r.json()).data || []).map((m) => m.id)) };
    } catch (e) {}
  }
  return groqCache ? wanted.filter((m) => m === main || groqCache.set.has(m)) : wanted;
}
async function callGroq(model, messages, key) {
  const payload = { model, messages, temperature: 0.5, max_tokens: 600, response_format: { type: 'json_object' } };
  if (/gpt-oss/.test(model)) payload.reasoning_effort = 'low';
  if (/qwen3/.test(model)) payload.reasoning_format = 'hidden';
  const send = () => fetch(GROQ + '/chat/completions', withTimeout({ method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + key }, body: JSON.stringify(payload) }));
  let r = await send();
  if (r.status === 400) { delete payload.response_format; r = await send(); }
  if (!r.ok) return { status: r.status, error: (await r.text()).slice(0, 200), retry: Number(r.headers.get('retry-after')) || 0 };
  const j = await r.json();
  const content = j && j.choices && j.choices[0] && j.choices[0].message ? j.choices[0].message.content : '';
  return content ? { content } : { status: 200, error: 'empty reply' };
}

module.exports = async (req, res) => {
  const gKey = process.env.GEMINI_API_KEY;
  const qKey = process.env.GROQ_API_KEY;

  if (req.method === 'GET') {
    return res.status(200).json({ ok: true, configured: Boolean(gKey || qKey), provider: gKey ? 'gemini' : qKey ? 'groq' : 'none', backup: Boolean(gKey && qKey) });
  }
  if (req.method !== 'POST') return res.status(405).json({ error: 'Use POST' });
  if (!gKey && !qKey) return res.status(503).json({ error: 'No AI key is set on the server (GEMINI_API_KEY)' });

  const ip = String(req.headers['x-forwarded-for'] || 'local').split(',')[0].trim();
  if (limited(ip)) return res.status(429).json({ error: 'Too many messages, wait a minute' });

  let body = req.body;
  if (typeof body === 'string') { try { body = JSON.parse(body); } catch { body = null; } }
  const messages = body && Array.isArray(body.messages) ? body.messages : null;
  if (!messages || !messages.length || messages.length > MAX_MESSAGES) return res.status(400).json({ error: 'Bad messages' });
  const clean = [];
  let chars = 0;
  for (const m of messages) {
    if (!m || !['system', 'user', 'assistant'].includes(m.role) || typeof m.content !== 'string') return res.status(400).json({ error: 'Bad message format' });
    chars += m.content.length;
    clean.push({ role: m.role, content: m.content });
  }
  if (chars > MAX_CHARS) return res.status(413).json({ error: 'Conversation too long' });

  const plan = [];
  if (gKey) for (const m of (await geminiModels(gKey)).slice(0, 2)) plan.push(['gemini', m]);
  if (qKey) for (const m of (await groqModels(qKey)).slice(0, 2)) plan.push(['groq', m]);

  const errors = [];
  let wait = 0;
  for (let round = 0; round < 1; round++) {
    let badKey = { gemini: false, groq: false };
    for (const [prov, model] of round === 0 ? plan : plan.slice(0, 1)) {
      if (badKey[prov]) continue;
      try {
        const out = prov === 'gemini' ? await callGemini(model, clean, gKey) : await callGroq(model, clean, qKey);
        if (out.content) return res.status(200).json({ content: out.content, provider: prov, model });
        errors.push(prov + ' ' + model + ': ' + out.status + ' ' + out.error);
        if (out.status === 429) wait = Math.max(wait, out.retry || 3);
        if (out.status === 401 || out.status === 403 && /API key|PERMISSION/i.test(out.error || '')) badKey[prov] = true;
      } catch (e) {
        errors.push(prov + ' ' + model + ': ' + String(e && e.message ? e.message : e).slice(0, 120));
      }
    }
  }
  console.error('Orda AI failed:', errors.join(' | '));
  return res.status(502).json({ error: errors.slice(-3).join(' | ') || 'AI unavailable' });
};
