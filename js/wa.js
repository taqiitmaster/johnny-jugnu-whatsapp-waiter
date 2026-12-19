/* Orda on WhatsApp: the parts of the waiter that only real WhatsApp needs (one-tap menu and sauce lists,
   turning replies into WhatsApp buttons). The server runs this for every customer message (api/_state.js). */
(function () {
  if (typeof SCREEN === 'undefined' || SCREEN !== 'server') return;

  // ---------------- receiving ----------------
  function ensureCustomer(ev) {
    const p = ev.from;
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
  function botMsgs(p, list) { list.forEach((m) => botSay(p, m, 150)); }

  // The whole menu in one list (WhatsApp shows at most 10 rows): small categories in full, the rest as one row each.
  const itemRow = (i) => ({ id: 'wa_item:' + i.id, title: (i.isNew ? '✨ ' : '') + i.name, description: (i.sizes ? 'Smol ' + rs(base(i, 'smol')) + ' / Large ' + rs(base(i, 'large')) : rs(base(i))) + (offOf(i) ? ' · ' + offOf(i) + '% off' : '') + (i.desc ? ' · ' + i.desc : '') });
  // The menu is sent as the restaurant's own menu pictures, nothing else.
  const MENU_PICS = ['/img/menu-1.jpg', '/img/menu-2.jpg', '/img/menu-3.jpg'];
  const menuPics = () => MENU_PICS.map((img) => ({ type: 'image', img, text: '' }));
  const askMore = (c) => ({ type: 'text', text: L(c, 'Bataiye aur kya add karoon? 😊', 'What else can I add? 😊'), buttons: [{ id: 'wa_menu', t: '📋 Menu' }] });
  function menuCategories(c, text, keep = 0) {
    const cats = CATS.map((cat) => ({ cat, its: menuItems().filter((i) => i.cat === cat.id && avail(i)) })).filter((x) => x.its.length);
    let left = 10 - keep; const sections = [], more = [];
    cats.forEach((x, k) => {
      if (x.its.length + cats.length - k - 1 <= left) { sections.push({ title: x.cat.n, rows: x.its.map(itemRow) }); left -= x.its.length; }
      else { more.push({ id: 'wa_cat:' + x.cat.id, title: x.cat.n + ' ›', description: x.its.map((i) => i.name).join(', ') }); left--; }
    });
    if (more.length) sections.push({ title: L(c, 'Aur bhi', 'More'), rows: more });
    return { type: 'text', text: text || L(c, 'Hamara menu 👇 Jo pasand ho select karein. Har burger aur wrap ke saath *2 sauces free* 🥫', 'Our menu 👇 Pick what you like. Every burger and wrap comes with *2 free sauces* 🥫'), waList: { button: '📋 Menu', sections } };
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
    c.cart.push(l); c.stage = 'browse'; c.pay = null; commit();
    const head = L(c, `✅ *${it.name}* add ho gaya!`, `✅ *${it.name}* added!`);
    if (needsSauce(l)) return botMsgs(p, [saucePrompt(c, l, head)]);
    botMsgs(p, [cartMsg(c, head + (it.sauces ? L(c, `\nIs ke saath ${it.sauces > 1 ? 'up to ' + it.sauces + ' sauces' : '1 sauce'} free hai, chahiye to naam likh dein (jaise *Garlic*).`, `\nIt comes with ${it.sauces > 1 ? 'up to ' + it.sauces + ' free sauces' : '1 free sauce'}: just type the name (e.g. *Garlic*).`) : ''))]);
  }
  function cartEditList(c) {
    return { type: 'text', text: L(c, 'Kya hatana hai? 👇', 'What should I remove? 👇'), waList: { button: 'Edit order', sections: [{ title: 'Your order', rows: [...c.cart.map((l) => ({ id: 'wa_rm:' + l.id, title: ('Remove ' + item(l.item).name), description: lineLabel(l, true) })), { id: 'wa_menu', title: '➕ Add more', description: 'Open the menu' }] }] } };
  }

  function handleButton(p, id, title) {
    const c = convo(p);
    const [k, arg] = String(id).split(/:(.*)/s);
    const local = ['wa_menu', 'list', 'more', 'wa_cat', 'wa_item', 'item', 'wa_size', 'edit', 'wa_sauce', 'wa_pick', 'combo', 'nosauce', 'editcart', 'wa_rm', 'loc', 'attach'];
    if (!local.includes(k)) { onButton(p, { id, t: title }); return; }
    if (!custSays(p, title)) return;
    if (k === 'wa_menu' || k === 'list') return botMsgs(p, menuPics());
    if (k === 'more') return botMsgs(p, [askMore(c)]);
    if (k === 'wa_cat') return botMsgs(p, [menuItemsOf(c, arg)]);
    if (k === 'wa_item' || k === 'item') {
      const it = item(arg);
      if (it && it.sizes) return botMsgs(p, [{ type: 'text', text: L(c, `*${it.name}* ka size? 🌯`, `Which size for the *${it.name}*? 🌯`), buttons: [{ id: 'wa_size:' + it.id + '|smol', t: 'Smol ' + rs(base(it, 'smol')) }, { id: 'wa_size:' + it.id + '|large', t: 'Large ' + rs(base(it, 'large')) }] }]);
      return addLine(p, arg);
    }
    if (k === 'wa_size') { const [iid, size] = arg.split('|'); return addLine(p, iid, size); }
    if (['edit', 'wa_sauce', 'wa_pick', 'combo', 'nosauce'].includes(k)) {
      const l = c.cart.find((x) => x.id === String(arg).split('|')[0]);
      return l && (needsSauce(l) ? botMsgs(p, [saucePrompt(c, l)]) : botMsgs(p, sauceDone(c, l)));
    }
    if (k === 'editcart') { c.stage = 'browse'; c.pay = null; commit(); return botMsgs(p, c.cart.length ? [cartEditList(c)] : menuPics()); }
    if (k === 'wa_rm') { c.cart = c.cart.filter((l) => l.id !== arg); commit(); return botMsgs(p, [c.cart.length ? cartMsg(c) : askMore(c)]); }
    if (k === 'loc') return botMsgs(p, [{ type: 'text', text: L(c, '📎 → *Location* dabayein aur apni location bhej dein, ya ghar ka address likh dein 📍', 'Tap 📎 → *Location* to send your location, or type your address 📍') }]);
    if (k === 'attach') return botMsgs(p, [{ type: 'text', text: L(c, 'Payment ka screenshot yahin bhej dein 📸 (📎 → Gallery)', 'Send the payment screenshot right here 📸 (📎 → Gallery)') }]);
  }

  // Waits until this customer's replies are all written.
  async function settle(p) { for (let i = 0; i < 20; i++) { const c = chain, q = bqs[p]; await c; await q; if (c === chain && q === bqs[p]) return; } }
  async function handle(ev) {
    const p = ensureCustomer(ev);
    const c = convo(p);
    c.wa = true;
    // Every WhatsApp message is answered once, even if it reaches us twice.
    if (ev.id && c.msgs.some((m) => m.wid === ev.id)) return;
    const n0 = c.msgs.length;
    if (ev.kind === 'text' && ev.text) { if (custSays(p, ev.text)) brain(p, ev.text); }
    else if (ev.kind === 'button') queue(p, () => { handleButton(p, ev.bid, ev.title || ev.bid); return chain; });
    else if (ev.kind === 'image' && ev.img) gotPhoto(p, ev.img);
    else if (ev.kind === 'location') {
      const t = '📍 ' + (ev.text || 'Location') + ' https://maps.google.com/?q=' + ev.lat + ',' + ev.lng;
      if (custSays(p, t)) brain(p, t);
    } else if (custSays(p, '(sent something the waiter can’t read)')) botSay(p, { type: 'text', text: L(c, 'Maazrat, ye message main parh nahi sakta 🙏 Likh kar bata dein?', 'Sorry, I can’t read that kind of message 🙏 Could you type it?') });
    await settle(p);
    const mine = convo(p).msgs.slice(n0).find((m) => m.from === 'cust');
    if (mine && ev.id) { mine.wid = ev.id; commit(); }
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
  function toPayloads(m, p) {
    const body = m.type === 'cart' ? cartText(m) : String(m.text || '').trim();
    const ids = (m.buttons || []).map((b) => b.id);
    if (ids.includes('loc')) return [{ type: 'interactive', interactive: { type: 'location_request_message', body: { text: short(body, 1024) } } }];
    const pic = (img, caption) => ({ type: 'image', image: { link: (window.ORDA_BASE || '') + img, ...(caption ? { caption: short(caption, 1024) } : {}) } });
    if (m.menu) return MENU_PICS.map((img) => pic(img));
    if (m.type === 'image' && m.from !== 'cust' && /^\/img\//.test(m.img || '')) return [pic(m.img, m.text)];
    if (m.type === 'image') return m.from === 'cust' ? [] : [{ type: 'text', text: { body: body || '📷' } }];
    if (m.waList) {
      return [{ type: 'interactive', interactive: { type: 'list', body: { text: short(body, 1024) || '👇' }, action: { button: m.waList.button, sections: m.waList.sections.map((s) => ({ title: s.title, rows: s.rows.map((r) => ({ id: r.id, title: short(r.title, 24), description: short(r.description, 72) })) })) } } }];
    }
    // WhatsApp refuses a message whose buttons share an id or a title (error 131009), so keep each one unique.
    const ids2 = {}, titles = {};
    const btns = (m.buttons || []).map((b, i) => ({ id: b.id === 'list' ? 'wa_menu' : b.id, t: btnTitle(b) }))
      .filter((b) => !titles[short(b.t, 20)] && (titles[short(b.t, 20)] = 1))
      .map((b, i) => { if (ids2[b.id]) b.id += ':' + i; ids2[b.id] = 1; return b; });
    if (!btns.length) return body ? [{ type: 'text', text: { body } }] : [];
    const out = [];
    let text = body || '👇';
    if (text.length > 1000) { out.push({ type: 'text', text: { body: text } }); text = '👇'; }
    if (btns.length <= 3) out.push({ type: 'interactive', interactive: { type: 'button', body: { text }, action: { buttons: btns.map((b) => ({ type: 'reply', reply: { id: b.id, title: short(b.t, 20) } })) } } });
    else out.push({ type: 'interactive', interactive: { type: 'list', body: { text }, action: { button: 'Options', sections: [{ title: 'Choose', rows: btns.slice(0, 10).map((b) => ({ id: b.id, title: short(b.t, 24) })) }] } } });
    return out;
  }
  window.ORDA_WA = { handle, toPayloads };
})();
