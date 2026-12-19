// Orda: WhatsApp webhook. Meta sends every customer message here.
// The waiter runs right here on the server (api/_state.js), so customers get replies 24/7 with no screen open.
//
// Vercel environment variables:
//   WA_VERIFY_TOKEN  any secret word you choose; type the same word in Meta's webhook settings
//   WA_TOKEN         the permanent access token (system user) from Meta
//   WA_PHONE_ID      the "Phone number ID" from Meta's API Setup page
//   WA_APP_SECRET    optional but recommended: Meta app secret, used to check messages really come from Meta
const crypto = require('crypto');
const db = require('./_store');
const state = require('./_state');

const GRAPH = 'https://graph.facebook.com/' + (process.env.WA_GRAPH_VERSION || 'v25.0');
const MAX_IMAGE = 900000; // bytes; bigger screenshots are skipped

// Read the exact bytes Meta sent (needed to check the signature). Read the stream before touching req.body.
async function rawBody(req) {
  if (req.readable) {
    const chunks = [];
    for await (const ch of req) chunks.push(ch);
    if (chunks.length) return { raw: Buffer.concat(chunks).toString('utf8'), exact: true };
  }
  if (typeof req.body === 'string') return { raw: req.body, exact: true };
  return { raw: JSON.stringify(req.body || {}), exact: false };
}

function signatureOk(req, raw) {
  const secret = process.env.WA_APP_SECRET;
  if (!secret) return true;
  const got = String(req.headers['x-hub-signature-256'] || '');
  const want = 'sha256=' + crypto.createHmac('sha256', secret).update(raw).digest('hex');
  return got.length === want.length && crypto.timingSafeEqual(Buffer.from(got), Buffer.from(want));
}

async function downloadImage(mediaId) {
  const token = process.env.WA_TOKEN;
  const meta = await fetch(GRAPH + '/' + mediaId, { headers: { Authorization: 'Bearer ' + token } }).then((r) => r.json());
  if (!meta || !meta.url) return null;
  if (meta.file_size && meta.file_size > MAX_IMAGE) return null;
  const r = await fetch(meta.url, { headers: { Authorization: 'Bearer ' + token } });
  if (!r.ok) return null;
  const buf = Buffer.from(await r.arrayBuffer());
  if (buf.length > MAX_IMAGE) return null;
  return 'data:' + (meta.mime_type || 'image/jpeg').split(';')[0] + ';base64,' + buf.toString('base64');
}

// Which area a shared map pin is in (free OpenStreetMap lookup), so the waiter can check delivery areas.
async function placeName(lat, lng) {
  try {
    const r = await fetch('https://nominatim.openstreetmap.org/reverse?format=jsonv2&zoom=17&addressdetails=1&lat=' + Number(lat) + '&lon=' + Number(lng), {
      headers: { 'User-Agent': 'Orda by Inphint WhatsApp waiter (m.taqi542@gmail.com)', 'Accept-Language': 'en' }, signal: AbortSignal.timeout(4000),
    });
    const j = await r.json();
    const a = j.address || {};
    return [a.house_number, a.road, a.neighbourhood, a.residential, a.quarter, a.suburb, a.city_district].filter(Boolean).join(', ') || String(j.display_name || '').split(',').slice(0, 4).join(',');
  } catch (e) { return ''; }
}

function toEvent(msg, names) {
  const ev = { id: msg.id, from: msg.from, name: names[msg.from] || '', t: Number(msg.timestamp || 0) * 1000 || Date.now() };
  if (msg.type === 'text') return { ...ev, kind: 'text', text: String(msg.text && msg.text.body || '').slice(0, 1000) };
  if (msg.type === 'interactive') {
    const r = msg.interactive && (msg.interactive.button_reply || msg.interactive.list_reply);
    if (r) return { ...ev, kind: 'button', bid: String(r.id).slice(0, 256), title: String(r.title || '').slice(0, 72) };
  }
  if (msg.type === 'button' && msg.button) return { ...ev, kind: 'text', text: String(msg.button.text || '').slice(0, 200) };
  if (msg.type === 'location' && msg.location) {
    const l = msg.location;
    return { ...ev, kind: 'location', text: [l.name, l.address].filter(Boolean).join(', '), lat: l.latitude, lng: l.longitude };
  }
  if (msg.type === 'image' && msg.image) return { ...ev, kind: 'image', media: msg.image.id, caption: String(msg.image.caption || '').slice(0, 300) };
  return { ...ev, kind: 'other', text: '' };
}

module.exports = async (req, res) => {
  // 1) Meta checks the webhook once when you press "Verify and save".
  if (req.method === 'GET') {
    const q = req.query || Object.fromEntries(new URL(req.url, 'http://x').searchParams);
    const ok = q['hub.mode'] === 'subscribe' && process.env.WA_VERIFY_TOKEN && q['hub.verify_token'] === process.env.WA_VERIFY_TOKEN;
    res.setHeader('Content-Type', 'text/plain');
    return ok ? res.status(200).send(String(q['hub.challenge'] || '')) : res.status(403).send('Verify token does not match');
  }
  if (req.method !== 'POST') return res.status(405).send('Use POST');

  // 2) Customer messages.
  const { raw, exact } = await rawBody(req);
  if (exact && !signatureOk(req, raw)) return res.status(401).send('Bad signature');
  let body;
  try { body = JSON.parse(raw); } catch (e) { return res.status(400).send('Bad JSON'); }
  if (!db.ready) { console.error('Orda: WhatsApp message arrived but the database is not connected'); return res.status(200).send('ok'); }

  const events = [];
  try {
    for (const entry of body.entry || []) {
      for (const change of entry.changes || []) {
        const v = change.value || {};
        if (process.env.WA_PHONE_ID && v.metadata && v.metadata.phone_number_id && v.metadata.phone_number_id !== process.env.WA_PHONE_ID) continue;
        const names = {};
        for (const c of v.contacts || []) names[c.wa_id] = (c.profile && c.profile.name) || '';
        for (const msg of v.messages || []) {
          // Meta sometimes delivers the same message twice: keep only the first.
          const fresh = await db.cmd('SET', 'orda:seen:' + msg.id, '1', 'NX', 'EX', 86400);
          if (fresh !== 'OK') continue;
          const ev = toEvent(msg, names);
          if (ev.kind === 'location') ev.text = [ev.text, await placeName(ev.lat, ev.lng)].filter(Boolean).join(' · ').slice(0, 200);
          if (ev.kind === 'image') {
            const data = await downloadImage(ev.media).catch(() => null);
            if (data) { const id = crypto.randomBytes(12).toString('hex'); await db.cmd('SET', 'orda:img:' + id, data, 'EX', 14 * 86400); ev.img = '/api/img?id=' + id; }
            else { ev.kind = 'text'; ev.text = ev.caption || '(sent a picture that was too large to show)'; }
          }
          await db.cmd('SET', 'orda:window:' + msg.from, String(Date.now()), 'EX', 86400); // replies allowed for 24 h
          events.push(ev);
        }
      }
    }
  } catch (e) {
    console.error('Orda webhook error:', e && e.message);
  }
  // Reply to the customer first, then answer Meta. (Work left for after the answer can be paused by the
  // server and come out late; if Meta sends a message twice meanwhile, the copy is skipped above.)
  if (events.length && req.headers.host) await db.cmd('SET', 'orda:host', String(req.headers.host)).catch(() => {});
  for (const ev of events) await state.handle(ev).catch((e) => console.error('Orda waiter error:', e && e.stack || e));
  return res.status(200).send('ok');
};
