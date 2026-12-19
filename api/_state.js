// The shared state (chats, orders, menu, settings) lives in the database. Every change is a small list
// of edits (see js/sync.js), applied one at a time, so screens and the waiter never overwrite each other.
const db = require('./_store');
const { diff, apply } = require('../js/sync.js');
const engine = require('./_engine');
const vm = require('vm');

const GRAPH = 'https://graph.facebook.com/' + (process.env.WA_GRAPH_VERSION || 'v25.0');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const clone = (x) => JSON.parse(JSON.stringify(x));

async function lock(key, secs = 30) {
  for (let i = 0; i < 300; i++) {
    if ((await db.cmd('SET', key, '1', 'NX', 'EX', secs)) === 'OK') return;
    await sleep(100);
  }
}
const unlock = (key) => db.cmd('DEL', key).catch(() => {});

async function load() {
  const raw = await db.cmd('GET', 'orda:S');
  return raw ? JSON.parse(raw) : null;
}
// Applies edits and returns the new state. `seed` is used only if there is no state yet.
async function update(ops, seed) {
  await lock('orda:lock:S', 10);
  try {
    let s = await load();
    if (!s) {
      s = clone(seed || engine.freshState());
      for (const c of Object.values(s.convos || {})) for (const m of c.msgs || []) m.sent = 1; // never resend old chats
    }
    apply(s, ops);
    s.sv = (s.sv || 0) + 1;
    await db.cmd('SET', 'orda:S', JSON.stringify(s));
    await db.cmd('SET', 'orda:sv', String(s.sv));
    return s;
  } finally { await unlock('orda:lock:S'); }
}

// Makes every message fit WhatsApp's rules (required parts, lengths, no repeated buttons),
// so WhatsApp never rejects one. Anything that can't be a button or list is sent as plain text.
const cut = (s, n) => { s = String(s == null ? '' : s).trim(); return s.length > n ? s.slice(0, n - 1) + '…' : s; };
function fit(p) {
  if (!p || typeof p !== 'object') return null;
  const text = (t) => (cut(t, 4096) ? { type: 'text', text: { body: cut(t, 4096), preview_url: false } } : null);
  if (p.type === 'text') return text(p.text && p.text.body);
  if (p.type === 'image') { const l = p.image && p.image.link; return /^https:\/\/[^\s]+$/.test(l || '') ? { type: 'image', image: { link: l, ...(cut(p.image.caption, 1024) ? { caption: cut(p.image.caption, 1024) } : {}) } } : null; }
  if (p.type !== 'interactive' || !p.interactive) return null;
  const i = p.interactive, a = i.action || {}, body = { text: cut(i.body && i.body.text, 1024) || '👇' };
  if (i.type === 'location_request_message') return { type: 'interactive', interactive: { type: 'location_request_message', body, action: { name: 'send_location' } } };
  const ids = new Set(), titles = new Set();
  const once = (id, title) => { id = cut(id, 200); if (!id || !title || ids.has(id) || titles.has(title)) return false; ids.add(id); titles.add(title); return true; };
  if (i.type === 'button') {
    const buttons = [];
    for (const b of a.buttons || []) { const t = cut(b.reply && b.reply.title, 20); if (buttons.length < 3 && once(b.reply && b.reply.id, t)) buttons.push({ type: 'reply', reply: { id: cut(b.reply.id, 200), title: t } }); }
    return buttons.length ? { type: 'interactive', interactive: { type: 'button', body, action: { buttons } } } : text(body.text);
  }
  if (i.type === 'list') {
    let left = 10;
    const sections = (a.sections || []).map((s, k) => {
      const rows = [];
      for (const r of s.rows || []) { const t = cut(r.title, 24); if (left > 0 && once(r.id, t)) { rows.push({ id: cut(r.id, 200), title: t, ...(cut(r.description, 72) ? { description: cut(r.description, 72) } : {}) }); left--; } }
      return { title: cut(s.title, 24) || 'Options ' + (k + 1), rows };
    }).filter((s) => s.rows.length);
    return sections.length ? { type: 'interactive', interactive: { type: 'list', body, action: { button: cut(a.button, 20) || 'Menu', sections } } } : text(body.text);
  }
  return text(body.text);
}

async function graph(body) {
  const r = await fetch(GRAPH + '/' + process.env.WA_PHONE_ID + '/messages', {
    method: 'POST',
    headers: { Authorization: 'Bearer ' + process.env.WA_TOKEN, 'Content-Type': 'application/json' },
    body: JSON.stringify({ messaging_product: 'whatsapp', ...body }),
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok || j.error) {
    console.error('WhatsApp send failed:', JSON.stringify(j.error || j).slice(0, 400));
    return { ok: false, error: (j.error && (j.error.error_user_msg || j.error.message)) || 'WhatsApp error ' + r.status, code: j.error && j.error.code };
  }
  return { ok: true };
}
const typing = (id) => process.env.WA_TOKEN && graph({ status: 'read', message_id: id, typing_indicator: { type: 'text' } }).catch(() => {});

// The site's own address, for links to the menu pictures.
async function siteUrl() {
  const host = process.env.VERCEL_PROJECT_PRODUCTION_URL || (await db.cmd('GET', 'orda:host').catch(() => '')) || '';
  return host ? 'https://' + String(host).replace(/^https?:\/\//, '').replace(/\/$/, '') : '';
}
// Sends every new reply in a WhatsApp chat (the waiter's, the kitchen's updates, the manager's own) once.
async function flush(s) {
  if (!process.env.WA_TOKEN || !process.env.WA_PHONE_ID) return s;
  const ops = [];
  let ctx = null;
  for (const [p, c] of Object.entries(s.convos || {})) {
    if (!c.wa) continue;
    for (const m of c.msgs || []) {
      if (m.from === 'cust' || m.sent || m.waErr || !m.id || (m.t || 0) < Date.now() - 6 * 3600e3) continue;
      if ((await db.cmd('SET', 'orda:out:' + m.id, '1', 'NX', 'EX', 172800)) !== 'OK') continue; // another run sent it
      if (!(await db.cmd('GET', 'orda:window:' + p))) { ops.push({ p: ['convos', p, 'msgs', '#' + m.id, 'waErr'], v: 'Customer has not messaged in the last 24 hours' }); continue; }
      if (!ctx) { ctx = engine.create(p); engine.setS(ctx, s); ctx.ORDA_BASE = await siteUrl(); }
      let err = '';
      for (const payload of ctx.ORDA_WA.toPayloads(m, p).map(fit).filter(Boolean)) {
        let r;
        for (const wait of [0, 1500, 4000]) {
          if (wait) await sleep(wait);
          r = await graph({ recipient_type: 'individual', to: p, ...payload });
          if (r.ok || r.code === 190) break;
        }
        if (!r.ok) err = r.error;
      }
      ops.push(err ? { p: ['convos', p, 'msgs', '#' + m.id, 'waErr'], v: String(err).slice(0, 140) } : { p: ['convos', p, 'msgs', '#' + m.id, 'sent'], v: 1 });
    }
  }
  return ops.length ? update(ops) : s;
}

// One WhatsApp message in: run the waiter for that customer, save, send the replies.
async function handle(ev) {
  const key = 'orda:lock:c:' + ev.from;
  await lock(key, 60);
  try {
    const before = (await load()) || engine.freshState();
    const ctx = engine.create(ev.from);
    engine.setS(ctx, clone(before));
    const c = before.convos && before.convos[ev.from];
    if (!(c && c.paused)) typing(ev.id);
    await ctx.ORDA_WA.handle(ev);
    const after = engine.getS(ctx);
    const aiErr = vm.runInContext('lastErr', ctx), aiUsed = vm.runInContext('lastBrain', ctx);
    if (aiErr) { console.error('Orda AI did not answer:', aiErr); after.aiIssue = { t: Date.now(), err: String(aiErr).slice(0, 200) }; }
    else if (aiUsed && aiUsed !== 'Backup brain') delete after.aiIssue;
    const s = await update(diff(before, clone(after)), before);
    await flush(s);
  } finally { await unlock(key); }
}

module.exports = { load, update, flush, handle, lock, unlock, fit };
