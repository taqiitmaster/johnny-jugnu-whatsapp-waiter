// Orda demo: checks the Kitchen, Manager and Owner passwords on the server.
// Set KITCHEN_PASSWORD, MANAGER_PASSWORD and OWNER_PASSWORD in Vercel → Project → Settings → Environment Variables.
const { ROLES, passwordFor, same, makeToken, roleOf } = require('./_auth');
const DAYS = 7;
const hits = new Map();

function tooMany(ip) {
  const now = Date.now();
  const list = (hits.get(ip) || []).filter((t) => now - t < 60000);
  list.push(now);
  hits.set(ip, list);
  return list.length > 10;
}

module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method === 'GET') {
    const token = String((req.query && req.query.token) || new URL(req.url, 'http://x').searchParams.get('token') || '');
    const role = roleOf(token);
    return res.status(200).json(role ? { ok: true, role } : { ok: false });
  }
  if (req.method !== 'POST') return res.status(405).json({ ok: false, error: 'Use POST' });

  const ip = String(req.headers['x-forwarded-for'] || 'local').split(',')[0].trim();
  if (tooMany(ip)) return res.status(429).json({ ok: false, error: 'Too many tries. Wait a minute.' });

  let body = req.body;
  if (typeof body === 'string') {
    try { body = JSON.parse(body); } catch { body = null; }
  }
  const role = body && body.role;
  if (!ROLES.includes(role)) return res.status(400).json({ ok: false, error: 'Unknown screen' });
  if (!same(String(body.password || ''), passwordFor(role))) {
    return res.status(401).json({ ok: false, error: 'Wrong password.' });
  }
  return res.status(200).json({ ok: true, token: makeToken(role, DAYS) });
};
