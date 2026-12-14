/* Orda Live WhatsApp: runs on the Manager screen.
   When "Live WhatsApp" is on, this screen collects real WhatsApp messages from the server, runs the waiter,
   and sends every reply (the waiter's, the kitchen's status updates and the manager's own) back to WhatsApp.
   Keep this screen open during the demo. */
(function () {
  if (typeof SCREEN === 'undefined' || SCREEN !== 'manager') return;
  const btn = document.getElementById('waBtn');
  if (!btn) return;

  const BRIDGE = 'b' + Math.random().toString(36).slice(2, 10);
  const store = (k, v) => { try { v === undefined ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
  const load = (k, d) => { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } };
  const token = () => { try { return localStorage.getItem('orda.session.manager') || ''; } catch (e) { return ''; } };

  const waPhones = new Set(load('orda.wa.phones', []));
  const sent = new Set(load('orda.wa.sent', []).slice(-3000));
  let on = false, timer = null, scanTimer = null, startedAt = 0, sending = Promise.resolve(), fails = 0;

  async function api(action, extra) {
    const r = await fetch('/api/bridge', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action, token: token(), bridge: BRIDGE, ...(extra || {}) }) });
    return r.json().catch(() => ({ ok: false, error: 'Server error ' + r.status }));
  }
  function setBtn(state, msg) {
    btn.dataset.state = state;
    btn.textContent = state === 'on' ? '🟢 Live WhatsApp' : state === 'err' ? '⚠️ WhatsApp problem' : '⚪ Live WhatsApp off';
    btn.title = msg || (state === 'on' ? 'Real WhatsApp messages are being answered. Keep this screen open.' : 'Click to answer real WhatsApp messages');
  }

  // ---------------- receiving ----------------
  function ensureCustomer(ev) {
    const p = ev.from;
    if (!waPhones.has(p)) { waPhones.add(p); store('orda.wa.phones', [...waPhones]); }
    const cu = S.customers[p];
    if (!cu) S.customers[p] = { name: ev.name || '+' + p, phone: '+' + p, orders: 0, wa: true };
    else { cu.wa = true; if (ev.name && (!cu.name || cu.name.startsWith('+'))) cu.name = ev.name; }
    return p;
  }
  function custSays(p, text) {
    const c = convo(p);
    push(p, { from: 'cust', type: 'text', text });
    commit();
    if (c.paused) { badge.owner++; beep(); renderAll(); return false; }
    return true;
  }
  function botMsgs(p, list) { list.forEach((m) => botSay(p, m, 350)); }

  function menuCategories(c) {
    const cats = CATS.filter((cat) => menuItems().some((i) => i.cat === cat.id && avail(i)));
    return { type: 'text', text: L(c, 'Hamara menu 👇 Category select karein.', 'Our menu 👇 Pick a category.'), waList: { button: 'Menu', sections: [{ title: 'Menu', rows: cats.map((cat) => ({ id: 'wa_cat:' + cat.id, title: cat.n, description: menuItems().filter((i) => i.cat === cat.id && avail(i)).map((i) => i.name).join(', ') })) }] } };
  }
  function menuItemsOf(c, catId) {
    const cat = CATS.find((x) => x.id === catId);
    const its = menuItems().filter((i) => i.cat === catId && avail(i));
    return { type: 'text', text: L(c, `${cat ? cat.n : 'Menu'} 👇 Jo pasand ho select karein.`, `${cat ? cat.n : 'Menu'} 👇 Pick what you like.`), waList: { button: 'Choose', sections: [{ title: cat ? cat.n : 'Items', rows: its.map((i) => ({ id: 'wa_item:' + i.id, title: (i.isNew ? '✨ ' : '') + i.name, description: (i.sizes ? 'Smol ' + rs(base(i, 'smol')) + ' / Large ' + rs(base(i, 'large')) : rs(base(i))) + (offOf(i) ? ' · ' + offOf(i) + '% off' : '') + (i.desc ? ' · ' + i.desc : '') })) }] } };
  }
  function addLine(p, id, size) {
    const c = convo(p), it = item(id);
    if (!it || !avail(it)) { botMsgs(p, [{ type: 'text', text: L(c, 'Maazrat, ye item abhi available nahi 🙏', 'Sorry, that item isn’t available right now 🙏'), buttons: [{ id: 'list', t: '📋 Menu' }] }]); return; }
    const l = { id: uid(), item: id, qty: 1, size: it.sizes ? (size || 'smol') : undefined, sauces: [], addons: [], meal: false, season: 'plain', drink: 'coke', upsize: false, variant: it.variants ? it.variants[0] : undefined, note: '' };
    c.cart.push(l); c.stage = 'browse'; commit();
    botMsgs(p, addedFollowups(p, [l]));
  }
  function sauceList(c, l) {
    const it = item(l.item), max = reqS(it) || it.sauces || 0;
    const left = SAUCES.filter((s) => !(l.sauces || []).includes(s.id));
    return { type: 'text', text: L(c, `${it.name} ke liye sauce select karein (${(l.sauces || []).length}/${max}) 👇`, `Pick a sauce for your ${it.name} (${(l.sauces || []).length}/${max}) 👇`), waList: { button: 'Sauces', sections: [{ title: 'Sauces (free)', rows: left.map((s) => ({ id: 'wa_sauce:' + l.id + '|' + s.id, title: s.n + (s.h ? ' ' + '🌶'.repeat(s.h) : ''), description: s.d })) }] } };
  }
  function cartEditList(c) {
    return { type: 'text', text: L(c, 'Kya hatana hai? 👇', 'What should I remove? 👇'), waList: { button: 'Edit order', sections: [{ title: 'Your order', rows: [...c.cart.map((l) => ({ id: 'wa_rm:' + l.id, title: ('Remove ' + item(l.item).name), description: lineLabel(l, true) })), { id: 'wa_menu', title: '➕ Add more', description: 'Open the menu' }] }] } };
  }

  function handleButton(p, id, title) {
    const c = convo(p);
    const [k, arg] = String(id).split(/:(.*)/s);
    const local = ['wa_menu', 'list', 'more', 'wa_cat', 'wa_item', 'item', 'wa_size', 'edit', 'wa_sauce', 'editcart', 'wa_rm', 'loc', 'attach'];
    if (!local.includes(k)) { onButton(p, { id, t: title }); return; }
    if (!custSays(p, title)) return;
    if (k === 'wa_menu' || k === 'list' || k === 'more') return botMsgs(p, [menuCategories(c)]);
    if (k === 'wa_cat') return botMsgs(p, [menuItemsOf(c, arg)]);
    if (k === 'wa_item' || k === 'item') {
      const it = item(arg);
      if (it && it.sizes) return botMsgs(p, [{ type: 'text', text: L(c, `*${it.name}* ka size? 🌯`, `Which size for the *${it.name}*? 🌯`), buttons: [{ id: 'wa_size:' + it.id + '|smol', t: 'Smol ' + rs(base(it, 'smol')) }, { id: 'wa_size:' + it.id + '|large', t: 'Large ' + rs(base(it, 'large')) }] }]);
      return addLine(p, arg);
    }
    if (k === 'wa_size') { const [iid, size] = arg.split('|'); return addLine(p, iid, size); }
    if (k === 'edit') { const l = c.cart.find((x) => x.id === arg); if (l) return botMsgs(p, [sauceList(c, l)]); return; }
    if (k === 'wa_sauce') {
      const [lid, sid] = arg.split('|'); const l = c.cart.find((x) => x.id === lid); if (!l) return;
      const max = reqS(item(l.item)) || item(l.item).sauces || 1;
      if (!l.sauces.includes(sid) && l.sauces.length < max) l.sauces.push(sid);
      commit();
      if (l.sauces.length < max) return botMsgs(p, [reqS(item(l.item)) ? saucePrompt(c, l) : sauceList(c, l)]);
      return botMsgs(p, sauceDone(c, l));
    }
    if (k === 'editcart') { c.stage = 'browse'; c.pay = null; commit(); return botMsgs(p, [c.cart.length ? cartEditList(c) : menuCategories(c)]); }
    if (k === 'wa_rm') { c.cart = c.cart.filter((l) => l.id !== arg); commit(); return botMsgs(p, [c.cart.length ? Object.assign(cartCard(c), { buttons: [{ id: 'more', t: L(c, '➕ Aur add karein', '➕ Add more') }, { id: 'checkout', t: '✅ Checkout' }] }) : menuCategories(c)]); }
    if (k === 'loc') return botMsgs(p, [{ type: 'text', text: L(c, '📎 → *Location* dabayein aur apni location bhej dein, ya ghar ka address likh dein 📍', 'Tap 📎 → *Location* to send your location, or type your address 📍') }]);
    if (k === 'attach') return botMsgs(p, [{ type: 'text', text: L(c, 'Payment ka screenshot yahin bhej dein 📸 (📎 → Gallery)', 'Send the payment screenshot right here 📸 (📎 → Gallery)') }]);
  }

  function handle(ev) {
    const p = ensureCustomer(ev);
    const c = convo(p);
    c.wa = true;
    if (ev.kind === 'text' && ev.text) { if (custSays(p, ev.text)) brain(p, ev.text); return; }
    if (ev.kind === 'button') { handleButton(p, ev.bid, ev.title || ev.bid); return; }
    if (ev.kind === 'image' && ev.img) { gotPhoto(p, ev.img); return; }
    if (ev.kind === 'location') {
      const t = '📍 ' + (ev.text || 'Location') + ' https://maps.google.com/?q=' + ev.lat + ',' + ev.lng;
      if (custSays(p, t)) brain(p, t);
      return;
    }
    if (custSays(p, '(sent something the waiter can’t read)')) botSay(p, { type: 'text', text: L(c, 'Maazrat, ye message main parh nahi sakta 🙏 Likh kar bata dein?', 'Sorry, I can’t read that kind of message 🙏 Could you type it?') });
  }

  // ---------------- sending ----------------
  const short = (s, n) => { s = String(s || '').trim(); return s.length > n ? s.slice(0, n - 1) + '…' : s; };
  // WhatsApp allows 20 characters on a button: shorter labels for the long ones.
  const WA_TITLE = { meal: '🍟 Make it a meal', 'pay:wallet': '📲 JazzCash/EP', 'pay:card': '💳 Card', 'pay:cash': '💵 Cash', attach: '📎 Send screenshot', editcart: '✏️ Change order', loc: '📍 Send location', more: '➕ Add more', list: '📋 Menu' };
  const btnTitle = (b) => WA_TITLE[b.id] || WA_TITLE[String(b.id).split(':')[0]] || b.t;
  function cartText(m) {
    const T = m.T || {};
    let s = (m.title || '') + '\n' + (m.lines || []).map((x) => '• ' + x.s + (x.d ? ' (' + x.d + ')' : '') + ' – ' + rs(x.p)).join('\n');
    s += '\nSubtotal: ' + rs(T.sub) + (T.fee ? '\nDelivery: ' + rs(T.fee) : '');
    if (m.showPay && S.settings.online && T.save > 0) s += '\n💳 Pay online: *' + rs(T.online) + '*\n💵 Pay cash: ' + rs(T.cash) + '\nOnline saves ' + rs(T.save);
    else s += '\n*Total: ' + rs(T.cash) + '*';
    return s;
  }
  function toPayloads(m) {
    const body = m.type === 'cart' ? cartText(m) : String(m.text || '').trim();
    if (m.type === 'image') return m.from === 'cust' ? [] : [{ type: 'text', text: { body: body || '📷' } }];
    if (m.waList) {
      return [{ type: 'interactive', interactive: { type: 'list', body: { text: short(body, 1024) || '👇' }, action: { button: m.waList.button, sections: m.waList.sections.map((s) => ({ title: s.title, rows: s.rows.map((r) => ({ id: r.id, title: short(r.title, 24), description: short(r.description, 72) })) })) } } }];
    }
    const btns = (m.buttons || []).map((b) => ({ id: ['list', 'more'].includes(b.id) ? 'wa_menu' : b.id, t: btnTitle(b) }));
    if (!btns.length) return body ? [{ type: 'text', text: { body } }] : [];
    const out = [];
    let text = body || '👇';
    if (text.length > 1000) { out.push({ type: 'text', text: { body: text } }); text = '👇'; }
    if (btns.length <= 3) out.push({ type: 'interactive', interactive: { type: 'button', body: { text }, action: { buttons: btns.map((b) => ({ type: 'reply', reply: { id: b.id, title: short(b.t, 20) } })) } } });
    else out.push({ type: 'interactive', interactive: { type: 'list', body: { text }, action: { button: 'Options', sections: [{ title: 'Choose', rows: btns.slice(0, 10).map((b) => ({ id: b.id, title: short(b.t, 24) })) }] } } });
    return out;
  }
  function sendOne(p, m) {
    sending = sending.then(async () => {
      for (const payload of toPayloads(m)) {
        const r = await api('send', { to: p, payload }).catch((e) => ({ ok: false, error: String(e) }));
        if (!r.ok) { fails++; console.warn('Orda: WhatsApp send failed', r.error); toast('WhatsApp: ' + short(r.error, 90)); setBtn('err', r.error); if (r.code === 190) { stop(); return; } }
        else { fails = 0; }
        await new Promise((res) => setTimeout(res, 250));
      }
    });
  }
  function scan() {
    if (!on) return;
    let changed = false;
    for (const p of waPhones) {
      const c = S.convos[p];
      if (!c) continue;
      for (const m of c.msgs) {
        if (m.from === 'cust' || !m.id || sent.has(m.id) || (m.t || 0) < startedAt) continue;
        sent.add(m.id); changed = true;
        sendOne(p, m);
      }
    }
    if (changed) store('orda.wa.sent', [...sent].slice(-3000));
  }

  // ---------------- on / off ----------------
  async function tick() {
    if (!on) return;
    try {
      const r = await api('pull');
      if (r.ok) { if (btn.dataset.state !== 'on' && !fails) setBtn('on'); for (const ev of r.events || []) handle(ev); }
      else { setBtn('err', r.error); if (r.busy || /sign in/i.test(r.error || '')) { toast(r.error); stop(); return; } }
    } catch (e) { setBtn('err', 'No internet connection'); }
    timer = setTimeout(tick, 2000);
  }
  async function start() {
    const st = await api('status').catch(() => ({ ok: false, error: 'No internet connection' }));
    if (!st.ok) { toast(st.error || 'Could not start'); setBtn('err', st.error); return; }
    const missing = [!st.whatsapp && 'WA_TOKEN / WA_PHONE_ID', !st.database && 'the database (Vercel → Storage)', !st.verify && 'WA_VERIFY_TOKEN'].filter(Boolean);
    if (missing.length) { const msg = 'Not set up yet: ' + missing.join(', '); toast(msg); setBtn('err', msg); return; }
    on = true; startedAt = Date.now(); store('orda.wa.on', true); setBtn('on');
    toast('Live WhatsApp is on. Keep this screen open.');
    scanTimer = setInterval(scan, 700);
    tick();
  }
  function stop() {
    on = false; clearTimeout(timer); clearInterval(scanTimer); store('orda.wa.on'); setBtn('off');
    api('stop').catch(() => {});
  }
  btn.addEventListener('click', () => (on ? stop() : start()));
  window.addEventListener('beforeunload', (e) => { if (on) { e.preventDefault(); e.returnValue = ''; } });
  setBtn('off');
  // Turn back on automatically after a page refresh, once signed in.
  if (load('orda.wa.on', false)) setTimeout(() => { if (document.documentElement.classList.contains('authed')) start(); }, 1500);
})();
