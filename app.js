/* =====================================================================
   PULSE ARENA — app.js
   Vanilla ES6+ application. Sections:
   1 Config · 2 Utilities · 3 State & storage · 4 Audio · 5 Market engine ·
   6 Backend (demo) · 7 API client · 8 Firebase/Auth · 9 UI helpers · 10 Router ·
   11 Pages · 12 Terminal · 13 Boot
   ===================================================================== */
'use strict';
/* =====================================================================
   1. CONFIGURATION
   ===================================================================== */
const CONFIG = {
  // Firebase Web configuration (public identifiers — security is enforced by Auth + Firestore Rules + App Check).
  firebase: {
    apiKey: 'AIzaSyCxmRWUCsOqFqzJvt_7xp6rsV42Dy4hE9s',
    authDomain: 'pulse-d44de.firebaseapp.com',
    projectId: 'pulse-d44de',
    storageBucket: 'pulse-d44de.firebasestorage.app',
    messagingSenderId: '697902553852',
    appId: '1:697902553852:web:5bcd8f0c246902d55dd579'
  },
  firebaseSdk: '10.12.2',
  // Production backend (Cloud Functions HTTPS base URL). Empty string = local virtual-economy engine.
  apiBase: '',
  welcomeBonus: 100,
  historyCandles: 500,
  minTrade: 1,
  maxTrade: 5000,
  maxActiveTrades: 20,
  usernameRe: /^[A-Za-z0-9_]{3,16}$/
};
// Centralised tournament rules. Production: calculated and enforced by the trusted backend only.
const TOURNAMENT_CONFIG = {
  namePrefix: 'PULSE SPRINT',
  entryFee: 2,
  maxPlayers: 30,
  minPlayers: 2,
  durationSec: 900,
  startBalance: 1000,
  platformFeePct: 20,
  prizePoolPct: 80,
  registrationClosesSec: 30,
  botRange: [7, 14],
  distribution: [
    { min: 2, max: 4, shares: [100] },
    { min: 5, max: 9, shares: [70, 30] },
    { min: 10, max: 30, shares: [60, 25, 15] }
  ]
};
const TC = TOURNAMENT_CONFIG;
const EXPIRIES = [5, 15, 30, 60, 120, 300, 900, 1800, 2700, 3600, 7200, 14400];
const EXPIRY_GROUPS = [
  { key: 'seconds', items: [5, 15, 30] },
  { key: 'minutes', items: [60, 120, 300, 900, 1800, 2700] },
  { key: 'hours', items: [3600, 7200, 14400] }
];
const AMOUNT_PRESETS = [10, 25, 50, 100, 250];
const ASSETS = [
  { id: 'BTCUSD', sym: 'BTC/USD', badge: 'BTC', base: 67000, vol: 0.022, dec: 2 },
  { id: 'ETHUSD', sym: 'ETH/USD', badge: 'ETH', base: 3350, vol: 0.027, dec: 2 },
  { id: 'SOLUSD', sym: 'SOL/USD', badge: 'SOL', base: 168, vol: 0.036, dec: 3 },
  { id: 'EURUSD', sym: 'EUR/USD', badge: 'EU', base: 1.082, vol: 0.0034, dec: 5 },
  { id: 'GBPUSD', sym: 'GBP/USD', badge: 'GB', base: 1.271, vol: 0.004, dec: 5 },
  { id: 'XAUUSD', sym: 'GOLD/USD', badge: 'Au', base: 2350, vol: 0.0095, dec: 2 }
];
const ASSET_MAP = Object.fromEntries(ASSETS.map(a => [a.id, a]));
/* =====================================================================
   2. UTILITIES
   ===================================================================== */
const t = (k, p) => I18N.t(k, p);
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const sleep = ms => new Promise(r => setTimeout(r, ms));
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const round2 = v => Math.round((v + Number.EPSILON) * 100) / 100;
const pad = n => String(n).padStart(2, '0');
const reduceMotion = () => window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const uid = (p = 'id') => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const isMobile = () => window.matchMedia('(max-width: 900px)').matches;
function mulberry32(a) {
  return function () {
    a |= 0; a = a + 0x6D2B79F5 | 0;
    let t0 = Math.imul(a ^ a >>> 15, 1 | a);
    t0 = t0 + Math.imul(t0 ^ t0 >>> 7, 61 | t0) ^ t0;
    return ((t0 ^ t0 >>> 14) >>> 0) / 4294967296;
  };
}
function hashStr(s) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}
function mixH(a, b) {
  let h = (a ^ Math.imul(b | 0, 0x9E3779B1)) >>> 0;
  h = Math.imul(h ^ (h >>> 15), 0x85EBCA6B);
  h = Math.imul(h ^ (h >>> 13), 0xC2B2AE35);
  return (h ^ (h >>> 16)) >>> 0;
}
function gauss(r) { let u = 0; while (!u) u = r(); const v = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }
const smooth = f => f * f * (3 - 2 * f);
const loc = () => I18N.locale();
function fmtMoney(v, o = {}) {
  const dec = o.dec == null ? 2 : o.dec;
  const n = Math.abs(v);
  const s = n.toLocaleString(loc(), { minimumFractionDigits: dec, maximumFractionDigits: dec });
  const pre = v < 0 && round2(v) !== 0 ? '\u2212' : (o.sign && v > 0 ? '+' : '');
  return pre + '$' + s;
}
function fmtPct(v, dec = 1, sign = false) {
  const s = Math.abs(v).toLocaleString(loc(), { minimumFractionDigits: dec, maximumFractionDigits: dec });
  return (v < 0 ? '\u2212' : (sign && v > 0 ? '+' : '')) + s + '%';
}
const fmtNum = (v, dec = 0) => Number(v).toLocaleString(loc(), { minimumFractionDigits: dec, maximumFractionDigits: dec });
const fmtDate = ms => new Date(ms).toLocaleDateString(loc(), { day: '2-digit', month: 'short', year: 'numeric' });
const fmtDateTime = ms => new Date(ms).toLocaleString(loc(), { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' });
const fmtTime = (ms, sec = true) => new Date(ms).toLocaleTimeString(loc(), sec ? { hour: '2-digit', minute: '2-digit', second: '2-digit' } : { hour: '2-digit', minute: '2-digit' });
function fmtClock(sec) {
  sec = Math.max(0, Math.ceil(sec));
  const h = Math.floor(sec / 3600), m = Math.floor(sec % 3600 / 60), s = sec % 60;
  return h > 0 ? `${h}:${pad(m)}:${pad(s)}` : `${m}:${pad(s)}`;
}
function relTime(ms) {
  const diff = (ms - Date.now()) / 1000;
  const rtf = new Intl.RelativeTimeFormat(loc(), { numeric: 'auto' });
  const a = Math.abs(diff);
  if (a < 60) return rtf.format(Math.round(diff), 'second');
  if (a < 3600) return rtf.format(Math.round(diff / 60), 'minute');
  if (a < 86400) return rtf.format(Math.round(diff / 3600), 'hour');
  return rtf.format(Math.round(diff / 86400), 'day');
}
function durLabel(sec) {
  if (sec >= 86400) return `${sec / 86400}${t('u.d')}`;
  if (sec >= 3600) return `${sec / 3600}${t('u.h')}`;
  if (sec >= 60) return `${sec / 60}${t('u.m')}`;
  return `${sec}${t('u.s')}`;
}
const icon = (n, c = '') => `<i data-lucide="${n}" class="ic ${c}"></i>`;
function refreshIcons(root) {
  if (window.lucide && window.lucide.createIcons) { try { window.lucide.createIcons(); } catch (e) { /* ignore */ } }
}
function animateNumber(el, to, fmt, ms = 650) {
  if (!el) return;
  const from = el._v == null ? to : el._v;
  el._v = to;
  if (reduceMotion() || from === to) { el.textContent = fmt(to); return; }
  const t0 = performance.now();
  cancelAnimationFrame(el._raf);
  const step = now => {
    const p = clamp((now - t0) / ms, 0, 1);
    const e = 1 - Math.pow(1 - p, 3);
    el.textContent = fmt(from + (to - from) * e);
    if (p < 1) el._raf = requestAnimationFrame(step);
  };
  el._raf = requestAnimationFrame(step);
}
const Bus = {
  m: {},
  on(e, f) { (this.m[e] = this.m[e] || new Set()).add(f); return () => this.m[e].delete(f); },
  emit(e, d) { (this.m[e] || []).forEach(f => { try { f(d); } catch (err) { console.error(err); } }); }
};
class ApiError extends Error {
  constructor(code, extra) { super(code); this.code = code; this.extra = extra || {}; }
}
const errText = e => {
  const code = e && e.code ? e.code : 'generic';
  const key = 'err.' + code;
  const txt = t(key, e && e.extra);
  return txt === key ? t('err.generic') : txt;
};
const Clock = {
  offset: 0, // production: serverTime - Date.now(), taken from the backend (never the browser clock alone)
  nowMs() { return Date.now() + this.offset; },
  now() { return this.nowMs() / 1000; }
};
/* =====================================================================
   3. STATE & STORAGE
   ===================================================================== */
const LS = {
  get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* quota */ } },
  del(k) { try { localStorage.removeItem(k); } catch (e) { /* ignore */ } }
};
const Settings = {
  d: Object.assign({
    sound: true, notifTournaments: true, notifResults: true, notifNews: false,
    asset: 'BTCUSD', tf: 5, chartType: 'candles', expiry: 60, amount: 10, sidebarCollapsed: false
  }, LS.get('pulse.settings', {})),
  save() { LS.set('pulse.settings', this.d); },
  set(k, v) { this.d[k] = v; this.save(); }
};
const S = { user: null, profile: null, data: null };
function defaultData() {
  return {
    v: 1, balance: 0, bonusGranted: false, balLog: [], txs: [], trades: [], notifs: [],
    tour: { counter: 0, current: null, history: [] },
    rating: 1000, ach: {}, createdAt: Date.now(), tickets: []
  };
}
function loadData(u) {
  const d = LS.get('pulse.data.' + u, null);
  return d ? Object.assign(defaultData(), d) : defaultData();
}
let persistTimer = 0;
function persist() {
  if (!S.user) return;
  clearTimeout(persistTimer);
  persistTimer = setTimeout(() => LS.set('pulse.data.' + S.user.uid, S.data), 60);
}
function persistNow() { if (S.user) { clearTimeout(persistTimer); LS.set('pulse.data.' + S.user.uid, S.data); } }
window.addEventListener('beforeunload', persistNow);
function setBalance(v) {
  S.data.balance = round2(v);
  S.data.balLog.push([Date.now(), S.data.balance]);
  if (S.data.balLog.length > 400) S.data.balLog.splice(0, S.data.balLog.length - 400);
  persist();
  Bus.emit('balance', S.data.balance);
}
function addTx(tx) {
  const row = Object.assign({ id: uid('tx'), ts: Date.now(), status: 'completed', params: {} }, tx);
  S.data.txs.unshift(row);
  if (S.data.txs.length > 400) S.data.txs.length = 400;
  persist();
  return row;
}
function notify(type, params = {}, o = {}) {
  const n = { id: uid('n'), type, ts: Date.now(), read: false, params };
  S.data.notifs.unshift(n);
  if (S.data.notifs.length > 100) S.data.notifs.length = 100;
  persist();
  Bus.emit('notifs');
  if (!o.silent) toast({ type: 'info', icon: notifIcon(type), title: t('notif.' + type + '.title', params), text: t('notif.' + type + '.body', params) });
  return n;
}
const notifIcon = ty => ({ joined: 'check-circle-2', soon: 'timer', completed: 'flag', achievement: 'award', rank: 'trending-up', reward: 'coins', welcome: 'gift', refund: 'undo-2' }[ty] || 'bell');
const playerId = uidv => 'PLR-' + hashStr(uidv).toString(36).toUpperCase().padStart(7, '0').slice(0, 7);
/* =====================================================================
   4. AUDIO (WebAudio synthesised, soft and non-intrusive)
   ===================================================================== */
const Sound = {
  ctx: null,
  init() {
    if (!this.ctx) {
      const C = window.AudioContext || window.webkitAudioContext;
      if (!C) return false;
      const c = this.ctx = new C();
      this.master = c.createGain(); this.master.gain.value = 0.85;
      const comp = c.createDynamicsCompressor();
      this.master.connect(comp); comp.connect(c.destination);
      this.send = c.createDelay(); this.send.delayTime.value = 0.15;
      const fb = c.createGain(); fb.gain.value = 0.3;
      const wet = c.createGain(); wet.gain.value = 0.32;
      this.send.connect(fb); fb.connect(this.send); this.send.connect(wet); wet.connect(comp);
    }
    if (this.ctx.state === 'suspended') this.ctx.resume();
    return true;
  },
  tone(f, at, dur, o = {}) {
    const c = this.ctx;
    const osc = c.createOscillator(), g = c.createGain(), lp = c.createBiquadFilter();
    lp.type = 'lowpass'; lp.frequency.value = o.lp || 3600;
    osc.type = o.type || 'sine';
    osc.frequency.setValueAtTime(f, at);
    if (o.to) osc.frequency.exponentialRampToValueAtTime(o.to, at + dur);
    g.gain.setValueAtTime(0.0001, at);
    g.gain.exponentialRampToValueAtTime(o.gain || 0.1, at + (o.attack || 0.012));
    g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
    osc.connect(lp); lp.connect(g); g.connect(this.master); g.connect(this.send);
    osc.start(at); osc.stop(at + dur + 0.05);
  },
  bell(f, at, dur, gain) {
    this.tone(f, at, dur, { type: 'sine', gain });
    this.tone(f * 2, at, dur * 0.7, { type: 'sine', gain: gain * 0.35 });
    this.tone(f * 3.01, at, dur * 0.4, { type: 'triangle', gain: gain * 0.12 });
  },
  play(kind) {
    if (!Settings.d.sound || !this.init()) return;
    const now = this.ctx.currentTime + 0.01;
    if (kind === 'open') {          // soft confirming "tick-up"
      this.bell(523.25, now, 0.32, 0.09);
      this.bell(783.99, now + 0.075, 0.42, 0.08);
    } else if (kind === 'win') {    // bright, motivating arpeggio
      [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => this.bell(f, now + i * 0.085, 0.55, 0.085));
      this.bell(1318.5, now + 0.36, 0.8, 0.05);
    } else if (kind === 'lose') {   // mellow, short, never harsh
      this.tone(392, now, 0.34, { type: 'sine', gain: 0.07, lp: 1400 });
      this.tone(329.63, now + 0.13, 0.46, { type: 'sine', gain: 0.065, lp: 1200 });
    } else if (kind === 'tap') {
      this.tone(660, now, 0.08, { gain: 0.04 });
    }
  }
};
/* =====================================================================
   5. MARKET ENGINE (persistent OTC series)
   The price path of each asset is a pure deterministic function of (asset, time):
   every candle on every timeframe is generated hierarchically (day -> 4h -> 1h -> ... -> 5s -> 1s) so
   all timeframes agree with each other, the history never changes between sessions,
   and the "live" price is simply the same function evaluated at the current time.
   Production: replace with the server market-data feed (getMarketData / WebSocket).
   ===================================================================== */
const LV_DUR = [1, 5, 15, 30, 60, 300, 600, 1800, 3600, 14400, 86400];
const LV_N = LV_DUR.map((d, i) => i ? d / LV_DUR[i - 1] : 1);
const TIMEFRAMES = [
  { sec: 5, lv: 1 }, { sec: 15, lv: 2 }, { sec: 30, lv: 3 }, { sec: 60, lv: 4 }, { sec: 300, lv: 5 },
  { sec: 600, lv: 6 }, { sec: 1800, lv: 7 }, { sec: 3600, lv: 8 }, { sec: 14400, lv: 9 }, { sec: 86400, lv: 10 }
];
const Market = (function () {
  const EPOCH = Math.floor(Date.UTC(2024, 0, 1) / 86400000);
  const dayState = {};
  const cache = new Map();
  const seedOf = a => hashStr('pulse-otc-v1|' + a.id);
  // Daily candles: regime-switching walk (trend / range-bound with support-resistance / chop), volatility clustering
  function days(a, upto) {
    let st = dayState[a.id];
    if (!st) st = dayState[a.id] = { arr: [], rng: mulberry32(seedOf(a)), close: a.base, vm: 1, pr: 0, reg: { type: 'range', left: 0, dir: 0, center: a.base } };
    const r = st.rng;
    while (st.arr.length <= upto) {
      const o = st.close;
      if (st.reg.left <= 0) {
        const x = r();
        if (x < 0.4) st.reg = { type: 'trend', dir: r() < 0.5 ? 1 : -1, left: 4 + Math.floor(r() * 10), center: o };
        else if (x < 0.8) st.reg = { type: 'range', dir: 0, left: 6 + Math.floor(r() * 12), center: o };
        else st.reg = { type: 'chop', dir: 0, left: 3 + Math.floor(r() * 6), center: o };
      }
      st.reg.left--;
      let drift = 0;
      if (st.reg.type === 'trend') drift = st.reg.dir * a.vol * (0.3 + 0.2 * r());
      else if (st.reg.type === 'range') drift = -0.45 * Math.log(o / st.reg.center);
      drift += -0.015 * Math.log(o / a.base);
      st.vm = clamp(0.88 * st.vm + 0.12 * (0.8 + 0.5 * r()) + 0.1 * Math.abs(st.pr), 0.55, 2.2);
      const z = gauss(r); st.pr = z;
      const c = o * Math.exp(drift + a.vol * st.vm * z);
      const hi = Math.max(o, c) * Math.exp(Math.abs(gauss(r)) * a.vol * st.vm * 0.4);
      const lo = Math.min(o, c) * Math.exp(-Math.abs(gauss(r)) * a.vol * st.vm * 0.4);
      st.arr.push({ o, h: hi, l: lo, c });
      st.close = c;
    }
    return st.arr;
  }
  function candle(a, lv, idx) {
    if (lv === 10) { const rel = Math.max(0, idx - EPOCH); return days(a, rel)[rel]; }
    const n = LV_N[lv + 1], p = Math.floor(idx / n);
    return kids(a, lv + 1, p)[idx - p * n];
  }
  // Children of a parent candle: a bridge path from open to close, shaped (pullbacks, impulses, retests)
  // and stretched so the parent's exact high/low are reproduced by the children.
  function kids(a, L, idx) {
    const key = a.id + '|' + L + '|' + idx;
    let k = cache.get(key);
    if (k) return k;
    if (cache.size > 90000) cache.clear();
    const P = candle(a, L, idx), n = LV_N[L];
    const r = mulberry32(mixH(seedOf(a), L * 100003 + idx));
    const range = Math.max(P.h - P.l, a.base * 1e-9);
    const body = P.c - P.o, sb = Math.sign(body) || (r() < 0.5 ? 1 : -1);
    const amp = Math.max(Math.abs(body), range * 0.35);
    const sgn = r() < 0.5 ? 1 : -1;
    let ls = u => u, dev = () => 0;
    const sr = r();
    if (sr < 0.14) dev = u => -sb * Math.sin(Math.PI * u) * 0.5;               // pullback then continuation
    else if (sr < 0.26) dev = u => sgn * Math.sin(2 * Math.PI * u) * 0.32;     // overshoot and retest
    else if (sr < 0.38) dev = u => -sb * Math.pow(Math.sin(Math.PI * u), 2) * 0.45; // flag / V-reversal
    else if (sr < 0.5) ls = u => Math.pow(u, 0.4);                              // impulse first, then consolidation
    else if (sr < 0.6) ls = u => Math.pow(u, 2.4);                              // consolidation, late breakout
    const sd = range * 0.45 / Math.sqrt(n) * (0.8 + 0.6 * r());
    const w = [0]; let acc = 0;
    for (let i = 1; i <= n; i++) { acc += gauss(r) * sd; w.push(acc); }
    const xs = [];
    for (let i = 0; i <= n; i++) {
      const u = i / n;
      xs.push(i === 0 ? P.o : i === n ? P.c : P.o + body * ls(u) + amp * dev(u) + (w[i] - u * w[n]));
    }
    const bump = (up) => {
      let ix = 1;
      for (let i = 2; i < n; i++) if (up ? xs[i] > xs[ix] : xs[i] < xs[ix]) ix = i;
      const target = up ? P.h - range * 0.06 * r() : P.l + range * 0.06 * r();
      const delta = target - xs[ix], wd = Math.max(1.5, n / 3);
      for (let i = 1; i < n; i++) xs[i] += delta * Math.max(0, 1 - Math.abs(i - ix) / wd);
    };
    const hiGap = P.h - Math.max(P.o, P.c), loGap = Math.min(P.o, P.c) - P.l;
    if (n >= 3) { if (hiGap > range * 0.02) bump(true); if (loGap > range * 0.02) bump(false); }
    else if (n === 2) { if (hiGap >= loGap && hiGap > range * 0.02) bump(true); else if (loGap > range * 0.02) bump(false); }
    for (let i = 1; i < n; i++) xs[i] = clamp(xs[i], P.l, P.h);
    k = [];
    for (let i = 0; i < n; i++) {
      const o = xs[i], c = xs[i + 1];
      const h = Math.min(P.h, Math.max(o, c) + Math.abs(gauss(r)) * sd * 0.5);
      const l = Math.max(P.l, Math.min(o, c) - Math.abs(gauss(r)) * sd * 0.5);
      k.push({ o, h, l, c });
    }
    let im = 0, il = 0;
    for (let i = 1; i < n; i++) { if (k[i].h > k[im].h) im = i; if (k[i].l < k[il].l) il = i; }
    k[im].h = P.h; k[il].l = P.l;
    cache.set(key, k);
    return k;
  }
  // Candle of level `lv` as revealed at time `now` (forming candles only contain what has happened so far)
  function partial(a, lv, idx, now) {
    const d = LV_DUR[lv], s = idx * d;
    if (now >= s + d) return candle(a, lv, idx);
    if (now < s) return null;
    if (lv === 0) {
      const c = candle(a, 0, idx), cur = c.o + (c.c - c.o) * smooth(now - s);
      return { o: c.o, h: Math.max(c.o, cur), l: Math.min(c.o, cur), c: cur };
    }
    const ks = kids(a, lv, idx), cd = LV_DUR[lv - 1];
    const ci = Math.min(ks.length - 1, Math.floor((now - s) / cd));
    let h = -Infinity, l = Infinity;
    for (let i = 0; i < ci; i++) { h = Math.max(h, ks[i].h); l = Math.min(l, ks[i].l); }
    const cur = partial(a, lv - 1, idx * LV_N[lv] + ci, now);
    return { o: ks[0].o, h: Math.max(h, cur.h), l: Math.min(l, cur.l), c: cur.c };
  }
  function priceAt(a, tm) {
    const idx = Math.floor(tm), c = candle(a, 0, idx);
    return c.o + (c.c - c.o) * smooth(tm - idx);
  }
  const rnd = (a, v) => Number(v.toFixed(a.dec));
  function volume(a, lv, idx, c) {
    const r = mulberry32(mixH(seedOf(a) ^ 0x9e37, lv * 131071 + idx));
    const rel = (c.h - c.l) / c.o / (a.vol * Math.sqrt(LV_DUR[lv] / 86400));
    return 40 * (0.4 + Math.min(rel, 6)) * (0.6 + r()) * Math.sqrt(LV_DUR[lv]);
  }
  function mk(a, lv, idx, c, frac) {
    return { t: idx * LV_DUR[lv], o: rnd(a, c.o), h: rnd(a, c.h), l: rnd(a, c.l), c: rnd(a, c.c), v: Math.max(1, Math.round(volume(a, lv, idx, c) * Math.max(0.05, frac))) };
  }
  function bars(a, lv, now, count) {
    const d = LV_DUR[lv], cur = Math.floor(now / d), out = [];
    for (let i = cur - count; i < cur; i++) out.push(mk(a, lv, i, candle(a, lv, i), 1));
    out.push(mk(a, lv, cur, partial(a, lv, cur, now), (now - cur * d) / d));
    return out;
  }
  function forming(a, lv, now) {
    const d = LV_DUR[lv], cur = Math.floor(now / d);
    return mk(a, lv, cur, partial(a, lv, cur, now), (now - cur * d) / d);
  }
  return { priceAt, bars, forming, rnd };
})();
function payoutOf(a, ms = Date.now()) {
  const day = Math.floor(ms / 86400000);
  return 70 + Math.floor(mulberry32(hashStr('payout|' + a.id + '|' + day))() * 23); // strictly 70..92 %
}
function quote(a, now = Clock.now()) {
  const p = Market.priceAt(a, now), p0 = Market.priceAt(a, now - 86400);
  return { price: p, change: (p - p0) / p0 * 100 };
}
const fmtPrice = (a, v) => Number(v).toLocaleString(loc(), { minimumFractionDigits: a.dec, maximumFractionDigits: a.dec });
