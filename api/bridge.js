// Orda: connection between the Manager screen and WhatsApp.
//   pull   → hands the queued customer messages to the Manager screen
//   send   → sends one reply to a customer through WhatsApp
//   status → tells the screen what is set up
// Only signed-in Kitchen, Manager or Owner screens can use it.
const db = require('./_store');
const { roleOf } = require('./_auth');

const GRAPH = 'https://graph.facebook.com/' + (process.env.WA_GRAPH_VERSION || 'v25.0');
const LEASE_S = 20; // only one screen may run the waiter at a time

function cleanPayload(p) {
  // Allow only plain text and interactive (buttons/list) messages, with WhatsApp's size limits.
  if (!p || typeof p !== 'object') return null;
  if (p.type === 'text' && p.text && typeof p.text.body === 'string') {
    return { type: 'text', text: { body: p.text.body.slice(0, 4096), preview_url: false } };
  }
  if (p.type === 'interactive' && p.interactive) {
    const i = p.interactive;
    const body = { text: String((i.body && i.body.text) || '👇').slice(0, 1024) };
    if (i.type === 'location_request_message') {
      return { type: 'interactive', interactive: { type: 'location_request_message', body, action: { name: 'send_location' } } };
    }
    if (i.type === 'button') {
      const buttons = ((i.action && i.action.buttons) || []).slice(0, 3).map((b) => ({
        type: 'reply', reply: { id: String(b.reply.id).slice(0, 256), title: String(b.reply.title).slice(0, 20) },
      }));
      if (!buttons.length) return null;
      return { type: 'interactive', interactive: { type: 'button', body, action: { buttons } } };
    }
    if (i.type === 'list') {
      let left = 10;
      const sections = ((i.action && i.action.sections) || []).slice(0, 10).map((s) => {
        const rows = (s.rows || []).slice(0, left).map((r) => ({
          id: String(r.id).slice(0, 200), title: String(r.title).slice(0, 24),
          ...(r.description ? { description: String(r.description).slice(0, 72) } : {}),
        }));
        left -= rows.length;
        return { title: String(s.title || 'Options').slice(0, 24), rows };
      }).filter((s) => s.rows.length);
      if (!sections.length) return null;
      return { type: 'interactive', interactive: { type: 'list', body, action: { button: String((i.action && i.action.button) || 'Open').slice(0, 20), sections } } };
    }
  }
  return null;
}

module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') return res.status(405).json({ ok: false, error: 'Use POST' });
  let body = req.body;
  if (typeof body === 'string') { try { body = JSON.parse(body); } catch (e) { body = {}; } }
  body = body || {};
  if (!roleOf(body.token)) return res.status(401).json({ ok: false, error: 'Please sign in again' });

  const waReady = Boolean(process.env.WA_TOKEN && process.env.WA_PHONE_ID);
  if (body.action === 'status') {
    return res.status(200).json({ ok: true, whatsapp: waReady, database: db.ready, verify: Boolean(process.env.WA_VERIFY_TOKEN) });
  }
  if (!db.ready) return res.status(503).json({ ok: false, error: 'The database is not connected yet (Vercel → Storage)' });
  if (!waReady) return res.status(503).json({ ok: false, error: 'WA_TOKEN or WA_PHONE_ID is missing in Vercel' });

  try {
    if (body.action === 'pull') {
      const me = String(body.bridge || '').slice(0, 40);
      const owner = await db.cmd('GET', 'orda:bridge');
      if (owner && owner !== me) {
        const ok = await db.cmd('SET', 'orda:bridge', me, 'NX', 'EX', LEASE_S);
        if (ok !== 'OK') return res.status(200).json({ ok: false, busy: true, error: 'Live WhatsApp is already running on another screen' });
      } else {
        await db.cmd('SET', 'orda:bridge', me, 'EX', LEASE_S);
      }
      const items = (await db.cmd('LPOP', 'orda:inbox', 20)) || [];
      const events = [].concat(items).map((s) => { try { return JSON.parse(s); } catch (e) { return null; } }).filter(Boolean);
      return res.status(200).json({ ok: true, events });
    }

    if (body.action === 'stop') {
      const owner = await db.cmd('GET', 'orda:bridge');
      if (owner === String(body.bridge || '')) await db.cmd('DEL', 'orda:bridge');
      return res.status(200).json({ ok: true });
    }

    if (body.action === 'send') {
      const to = String(body.to || '').replace(/\D/g, '');
      if (!to || to.length < 8) return res.status(400).json({ ok: false, error: 'Bad number' });
      // Replies only go to people who messaged in the last 24 hours (WhatsApp's own rule, and it stops misuse).
      const open = await db.cmd('GET', 'orda:window:' + to);
      if (!open) return res.status(403).json({ ok: false, error: 'This customer has not messaged in the last 24 hours' });
      const payload = cleanPayload(body.payload);
      if (!payload) return res.status(400).json({ ok: false, error: 'Bad message' });
      const r = await fetch(GRAPH + '/' + process.env.WA_PHONE_ID + '/messages', {
        method: 'POST',
        headers: { Authorization: 'Bearer ' + process.env.WA_TOKEN, 'Content-Type': 'application/json' },
        body: JSON.stringify({ messaging_product: 'whatsapp', recipient_type: 'individual', to, ...payload }),
      });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) {
        const msg = (j.error && (j.error.error_user_msg || j.error.message)) || 'WhatsApp error ' + r.status;
        console.error('Orda send failed:', r.status, msg);
        console.error('WhatsApp send failed:', JSON.stringify(j.error || j).slice(0, 400));
        return res.status(502).json({ ok: false, error: msg, code: j.error && j.error.code });
      }
      return res.status(200).json({ ok: true, id: j.messages && j.messages[0] && j.messages[0].id });
    }
  } catch (e) {
    return res.status(500).json({ ok: false, error: String(e && e.message || e).slice(0, 200) });
  }
  return res.status(400).json({ ok: false, error: 'Unknown action' });
};
