// Screens (Kitchen, Manager, Owner, and the demo chat) read and change the shared state here.
//   {action:'pull', v}   → the state, if it changed since version v
//   {action:'push', ops} → applies a screen's edits, then sends any new WhatsApp replies
//   {action:'seed', s}   → first run only: starts the shared state from this screen's copy
const db = require('./_store');
const { roleOf } = require('./_auth');
const state = require('./_state');

module.exports = async (req, res) => {
  if (req.method !== 'POST') return res.status(405).json({ ok: false, error: 'Use POST' });
  let body = req.body;
  if (typeof body === 'string') { try { body = JSON.parse(body); } catch (e) { body = {}; } }
  body = body || {};
  if (!roleOf(body.token)) return res.status(401).json({ ok: false, error: 'Please sign in again' });
  if (!db.ready) return res.status(503).json({ ok: false, error: 'The database is not connected yet (Vercel → Storage)' });
  try {
    if (body.action === 'pull') {
      const v = Number(await db.cmd('GET', 'orda:sv')) || 0;
      if (!v) return res.status(200).json({ ok: true, empty: true });
      if (v === Number(body.v)) return res.status(200).json({ ok: true, v });
      const s = await state.load();
      return res.status(200).json({ ok: true, v: s.sv, s });
    }
    if (body.action === 'push' || body.action === 'seed') {
      const ops = Array.isArray(body.ops) ? body.ops.slice(0, 500) : [];
      let s = await state.update(ops, body.action === 'seed' && body.s && body.s.items ? body.s : null);
      s = await state.flush(s);
      return res.status(200).json({ ok: true, v: s.sv, s });
    }
    return res.status(400).json({ ok: false, error: 'Unknown action' });
  } catch (e) {
    console.error('Orda state error:', e && e.message);
    return res.status(500).json({ ok: false, error: String(e && e.message || e).slice(0, 200) });
  }
};
