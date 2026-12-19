// Runs the same waiter code the screens use (js/app1–4, faq, wa) on the server, so the bot replies
// with no screen open. Each run gets a fresh sandbox with a do-nothing page in place of the browser.
const vm = require('vm');
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const FILES = ['js/app1.js', 'js/app2.js', 'js/app3.js', 'js/app4.js', 'js/faq.js', 'js/wa.js'];
let scripts = null;
const compile = () => scripts || (scripts = FILES.map((f) => new vm.Script(fs.readFileSync(path.join(ROOT, f), 'utf8'), { filename: f })));

// Anything the page code touches (buttons, panels, sounds) quietly does nothing.
const NOOP = new Proxy(function () {}, {
  get: (t, k) => (k === Symbol.toPrimitive ? () => '' : k === Symbol.iterator ? function* () {} : k === 'then' ? undefined : k === 'length' ? 0 : NOOP),
  apply: () => NOOP, construct: () => NOOP, set: () => true,
});

// The waiter asks /api/chat for AI replies: answer that call directly, without going over the internet.
function localFetch(phone) {
  return async (url, opts = {}) => {
    if (!String(url).startsWith('/api/chat')) return fetch(url, opts);
    const handler = require('./chat.js');
    return new Promise((resolve) => {
      let code = 200;
      const res = {
        status(c) { code = c; return res; }, setHeader() {}, send(b) { res.json(b); },
        json(o) { resolve({ ok: code < 400, status: code, json: async () => o, text: async () => JSON.stringify(o) }); },
      };
      handler({ method: opts.method || 'GET', headers: { 'x-forwarded-for': 'wa-' + phone }, body: opts.body ? JSON.parse(opts.body) : null }, res).catch((e) => res.status(500).json({ error: String(e) }));
    });
  };
}

function create(phone) {
  const store = new Map();
  const mem = { getItem: (k) => (store.has(k) ? store.get(k) : null), setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k) };
  const ctx = {
    document: { documentElement: { dataset: { screen: 'server' }, classList: NOOP, style: NOOP }, querySelector: () => NOOP, querySelectorAll: () => [], getElementById: () => NOOP, createElement: () => NOOP, addEventListener() {}, body: NOOP, head: NOOP, hidden: true, visibilityState: 'hidden', title: '' },
    localStorage: mem, sessionStorage: mem, navigator: { userAgent: 'orda-server', sendBeacon() {} },
    location: { protocol: 'https:', hostname: 'orda.server', search: '', hash: '', pathname: '/server', href: 'https://orda.server/server', origin: 'https://orda.server' },
    matchMedia: () => ({ matches: false, addEventListener() {}, addListener() {} }),
    addEventListener() {}, removeEventListener() {}, alert() {}, confirm: () => false, prompt: () => null,
    // Typing pauses are for people watching a screen; here they only slow the reply down.
    setTimeout: (f, ms) => setTimeout(f, ms > 2000 ? ms : Math.min(ms || 0, 15)), clearTimeout, setInterval: () => 0, clearInterval() {},
    requestAnimationFrame: () => 0, getComputedStyle: () => NOOP, history: { replaceState() {}, pushState() {} },
    Audio: function () { return NOOP; }, fetch: localFetch(phone), console, URL, URLSearchParams, Intl, TextEncoder, AbortController, structuredClone, crypto: globalThis.crypto,
    innerWidth: 400, innerHeight: 800, CSS: { escape: (s) => s },
  };
  ctx.window = ctx.self = ctx.globalThis = ctx;
  vm.createContext(ctx);
  for (const s of compile()) s.runInContext(ctx);
  return ctx;
}

const setS = (ctx, s) => { ctx.__S = s; vm.runInContext('S = __S; delete globalThis.__S;', ctx); };
const getS = (ctx) => vm.runInContext('S', ctx);
const freshState = () => getS(create('init'));

module.exports = { create, setS, getS, freshState };
