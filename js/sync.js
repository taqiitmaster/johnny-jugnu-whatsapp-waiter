/* Orda sync: one shared state on the server for every screen and the WhatsApp waiter.
   diff(a, b) lists the small changes that turn a into b; apply(s, ops) makes them.
   Lists of things with an id (orders, messages, menu items, cart lines) are matched by id,
   so two screens changing different orders or chats never overwrite each other. */
(function (root) {
  const obj = (x) => x && typeof x === 'object' && !Array.isArray(x);
  const keyed = (a) => Array.isArray(a) && a.every((x) => obj(x) && x.id != null) && new Set(a.map((x) => x.id)).size === a.length;
  const SKIP = new Set(['active', 'v', 'sv', 'settings.groqKey']); // kept on each screen only

  function diff(a, b, path = [], out = []) {
    if (SKIP.has(path.join('.')) || JSON.stringify(a) === JSON.stringify(b)) return out;
    if (obj(a) && obj(b)) {
      for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) {
        if (!(k in b)) { if (!SKIP.has([...path, k].join('.'))) out.push({ p: [...path, k], d: 1 }); }
        else diff(a[k], b[k], [...path, k], out);
      }
      return out;
    }
    if (keyed(a) && keyed(b) && (a.length || b.length)) {
      const old = new Map(a.map((x) => [String(x.id), x])), now = new Set(b.map((x) => String(x.id)));
      for (const x of a) if (!now.has(String(x.id))) out.push({ p: [...path, '#' + x.id], d: 1 });
      for (const x of b) old.has(String(x.id)) ? diff(old.get(String(x.id)), x, [...path, '#' + x.id], out) : out.push({ p: [...path, '#' + x.id], v: x });
      return out;
    }
    out.push({ p: path, v: b });
    return out;
  }

  function step(t, k, make) {
    if (Array.isArray(t) && String(k)[0] === '#') return t.find((x) => obj(x) && String(x.id) === String(k).slice(1));
    if (t[k] == null && make) t[k] = {};
    return t[k];
  }
  function apply(s, ops) {
    for (const o of ops || []) {
      if (!o || !Array.isArray(o.p) || !o.p.length || SKIP.has(o.p.join('.'))) continue;
      let t = s;
      for (const k of o.p.slice(0, -1)) { t = t == null ? null : step(t, k, !o.d); if (t == null || typeof t !== 'object') break; }
      if (t == null || typeof t !== 'object') continue;
      const k = o.p[o.p.length - 1];
      if (Array.isArray(t) && String(k)[0] === '#') {
        const i = t.findIndex((x) => obj(x) && String(x.id) === String(k).slice(1));
        if (o.d) { if (i >= 0) t.splice(i, 1); } else if (i >= 0) t[i] = o.v; else t.push(o.v);
      } else if (o.d) delete t[k];
      else t[k] = o.v;
    }
    return s;
  }

  const api = { diff, apply };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.OrdaSync = api;
})(this);
