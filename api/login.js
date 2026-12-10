// Orda demo: checks the Kitchen, Manager and Owner passwords on the server.
// Set KITCHEN_PASSWORD, MANAGER_PASSWORD and OWNER_PASSWORD in Vercel → Project → Settings → Environment Variables.
const crypto = require('crypto');

const DEFAULTS = { kitchen: 'kitchen123', manager: 'manager123', owner: 'owner123' };
const ROLES = Object.keys(DEFAULTS);
const ENV = { kitchen: 'KITCHEN_PASSWORD', manager: 'MANAGER_PASSWORD', owner: 'OWNER_PASSWORD' };
const DAYS = 7;
const hits = new Map();

function passwordFor(role) {
  const v = process.env[ENV[role]];
  return v && v.trim() ? v.trim() : DEFAULTS[role];
}
// Changing a password signs everyone out, because the secret changes with it.
function secret() {
  return process.env.SESSION_SECRET || 'orda|' + ROLES.map(passwordFor).join('|') + '|' + (process.env.GROQ_API_KEY || '');
}
function sign(text) {
  return crypto.createHmac('sha256', secret()).update(text).digest('base64url');
}
function same(a, b) {
  const x = crypto.createHash('sha256').update(String(a)).digest();
  const y = crypto.createHash('sha256').update(String(b)).digest();
  return crypto.timingSafeEqual(x, y);
}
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
    const [role, exp, sig] = token.split('.');
    const ok = ROLES.includes(role) && Number(exp) > Date.now() && sig && same(sig, sign(role + '.' + exp));
    return res.status(200).json(ok ? { ok: true, role } : { ok: false });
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
  const exp = String(Date.now() + DAYS * 86400000);
  return res.status(200).json({ ok: true, token: role + '.' + exp + '.' + sign(role + '.' + exp) });
};
