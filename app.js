/* =====================================================================
   PULSE TERMINAL — app.js
   Vanilla ES6+ application. Sections:
   1 Config · 2 Utilities · 3 State & storage · 4 Audio · 5 Market engine ·
   6 Local simulation · 7 Firebase/Auth · 8 UI helpers · 9 Router ·
   10 Trading terminal · 11 Boot
   ===================================================================== */
'use strict';

/* =====================================================================
   1. CONFIGURATION
   ===================================================================== */
const CONFIG = {
  // Firebase Authentication config; account access is handled by Google sign-in.
  firebase: {
    apiKey: 'AIzaSyCxmRWUCsOqFqzJvt_7xp6rsV42Dy4hE9s',
    authDomain: 'pulse-d44de.firebaseapp.com',
    projectId: 'pulse-d44de',
    messagingSenderId: '697902553852',
    appId: '1:697902553852:web:5bcd8f0c246902d55dd579'
  },
  firebaseSdk: '10.12.2',
  historyCandles: 2400,
  minTrade: 1,
  maxTrade: 5000,
  maxActiveTrades: 20
};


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
const fmtDateTime = ms => new Date(ms).toLocaleString(loc(), { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' });
const fmtTime = (ms, sec = true) => new Date(ms).toLocaleTimeString(loc(), sec ? { hour: '2-digit', minute: '2-digit', second: '2-digit' } : { hour: '2-digit', minute: '2-digit' });
function fmtClock(sec) {
  sec = Math.max(0, Math.ceil(sec));
  const h = Math.floor(sec / 3600), m = Math.floor(sec % 3600 / 60), s = sec % 60;
  return h > 0 ? `${h}:${pad(m)}:${pad(s)}` : `${m}:${pad(s)}`;
}
function durLabel(sec) {
  if (sec >= 86400) return `${sec / 86400}${t('u.d')}`;
  if (sec >= 3600) return `${sec / 3600}${t('u.h')}`;
  if (sec >= 60) return `${sec / 60}${t('u.m')}`;
  return `${sec}${t('u.s')}`;
}
const icon = (n, c = '') => `<i data-lucide="${n}" class="ic ${c}"></i>`;
function refreshIcons() {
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

class AppError extends Error {
  constructor(code, extra) { super(code); this.code = code; this.extra = extra || {}; }
}
const errText = e => {
  const code = e && e.code ? e.code : 'generic';
  const key = 'err.' + code;
  const txt = t(key, e && e.extra);
  return txt === key ? t('err.generic') : txt;
};

const Clock = {
  nowMs() { return Date.now(); },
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

const SETTING_DEFAULTS = {
  sound: true, notifResults: true, asset: 'BTCUSD', tf: 5,
  chartType: 'candles', expiry: 60, amount: 10, drawColor: '#43E0B0'
};
const savedSettings = LS.get('pulse.settings', {});
const Settings = {
  d: Object.assign({}, SETTING_DEFAULTS, ...Object.entries(savedSettings && typeof savedSettings === 'object' && !Array.isArray(savedSettings) ? savedSettings : {})
    .filter(([key]) => Object.prototype.hasOwnProperty.call(SETTING_DEFAULTS, key))
    .map(([key, value]) => ({ [key]: value }))),
  save() { LS.set('pulse.settings', this.d); },
  set(k, v) { if (Object.prototype.hasOwnProperty.call(SETTING_DEFAULTS, k)) { this.d[k] = v; this.save(); } }
};
Settings.save();


const S = { user: null, data: null };

function clearRetiredUserData(uid) {
  ['profile', 'device-lock', 'device-pin', 'support'].forEach(name => LS.del(`pulse.${name}.${uid}`));
}
function defaultData() {
  return { v: 3, balance: 1000, trades: [], createdAt: Date.now() };
}
function loadData(u) {
  const stored = LS.get('pulse.data.' + u, null);
  if (!stored || typeof stored !== 'object' || Array.isArray(stored)) return defaultData();
  let balance = Number(stored.balance);
  if (!Number.isFinite(balance) || balance < 0) balance = 1000;
  if (Number(stored.v || 0) < 3 && balance === 0) balance = 1000;
  return {
    v: 3,
    balance: round2(balance),
    trades: Array.isArray(stored.trades) ? stored.trades : [],
    createdAt: Number.isFinite(Number(stored.createdAt)) ? Number(stored.createdAt) : Date.now()
  };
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
  persist();
  Bus.emit('balance', S.data.balance);
}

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
   All prices are synthetic; this client does not query a market-data feed.
   ===================================================================== */
const LV_DUR = [1, 5, 15, 30, 60, 300, 600, 1800, 3600, 14400, 86400];
const LV_N = LV_DUR.map((d, i) => i ? d / LV_DUR[i - 1] : 1);
const TIMEFRAMES = [
  { sec: 5, lv: 1 }, { sec: 15, lv: 2 }, { sec: 30, lv: 3 }, { sec: 60, lv: 4 }, { sec: 300, lv: 5 },
  { sec: 600, lv: 6 }, { sec: 1800, lv: 7 }, { sec: 3600, lv: 8 }, { sec: 14400, lv: 9 }, { sec: 86400, lv: 10 }
];

const Market = (function () {
  const EPOCH = Math.floor(Date.UTC(2019, 0, 1) / 86400000);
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
  function full(a, lv, t0) { const idx = Math.round(t0 / LV_DUR[lv]); return mk(a, lv, idx, candle(a, lv, idx), 1); }
  return { priceAt, bars, forming, full, rnd };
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

/* =====================================================================
   6. LOCAL SIMULATION
   Simulated balances and trade outcomes stay in the browser; they have no monetary value.
   ===================================================================== */
function creditTrade(v) {
  setBalance(S.data.balance + v);
}
function settleDue(now, silent) {
  const due = S.data.trades.filter(x => x.status === 'active' && x.expTs <= now);
  if (!due.length) return;
  due.forEach(tr => {
    const a = ASSET_MAP[tr.asset];
    tr.exit = Market.rnd(a, Market.priceAt(a, tr.expTs));
    tr.closedTs = tr.expTs * 1000;
    if (tr.exit === tr.entry) { tr.status = 'draw'; tr.result = 0; creditTrade(tr.amount); }
    else if (tr.dir === 'up' ? tr.exit > tr.entry : tr.exit < tr.entry) {
      tr.status = 'won'; tr.result = round2(tr.amount * tr.payout / 100); creditTrade(round2(tr.amount + tr.result));
    } else { tr.status = 'lost'; tr.result = -tr.amount; }
  });
  persist();
  Bus.emit('trades');
  Bus.emit('settled', { trades: due, silent: !!silent });
}

/* ---- local demo operations ---- */
const Demo = {
  async getMarketData({ asset, lv, count }) {
    const a = ASSET_MAP[asset];
    return { bars: Market.bars(a, lv, Clock.now(), count || CONFIG.historyCandles) };
  },
  async placeTrade({ asset, dir, amount, expSec }) {
    await sleep(320 + Math.random() * 260);
    const a = ASSET_MAP[asset];
    if (!a) throw new AppError('invalid_asset');
    amount = round2(Number(amount));
    if (!(amount >= CONFIG.minTrade) || amount > CONFIG.maxTrade) throw new AppError('invalid_amount');
    if (dir !== 'up' && dir !== 'down') throw new AppError('generic');
    if (!EXPIRIES.includes(expSec)) throw new AppError('invalid_expiry');
    if (S.data.trades.filter(x => x.status === 'active').length >= CONFIG.maxActiveTrades) throw new AppError('too_many_trades');
    if (amount > S.data.balance) throw new AppError('insufficient');
    const now = Clock.now();
    const trade = {
      id: uid('tr'), asset, dir, amount, entry: Market.rnd(a, Market.priceAt(a, now)), entryTs: now, expTs: now + expSec,
      payout: payoutOf(a), status: 'active', exit: null, result: 0
    };
    setBalance(S.data.balance - amount);
    S.data.trades.unshift(trade);
    if (S.data.trades.length > 500) S.data.trades.length = 500;
    persist(); Bus.emit('trades');
    return trade;
  }
};

/* Firebase is used for Google Authentication only. */
/* =====================================================================
   7. FIREBASE AUTH (Google)
   ===================================================================== */
const FB = {
  ready: false, m: {}, app: null, auth: null,
  async init() {
    const base = `https://www.gstatic.com/firebasejs/${CONFIG.firebaseSdk}/`;
    const [a, au] = await Promise.all([import(base + 'firebase-app.js'), import(base + 'firebase-auth.js')]);
    this.m = Object.assign({}, a, au);
    this.app = a.initializeApp(CONFIG.firebase);
    this.auth = au.getAuth(this.app);
    this.ready = true;
  },
  async signInGoogle() {
    const m = this.m, provider = new m.GoogleAuthProvider();
    provider.setCustomParameters({ prompt: 'select_account' });
    try { await m.signInWithPopup(this.auth, provider); }
    catch (e) {
      if (e.code === 'auth/popup-blocked' || e.code === 'auth/operation-not-supported-in-this-environment') await m.signInWithRedirect(this.auth, provider);
      else throw e;
    }
  },
  signOut() { return this.m.signOut(this.auth); }
};

function authErrorKey(e) {
  const c = (e && e.code) || '';
  if (c === 'auth/popup-closed-by-user' || c === 'auth/cancelled-popup-request' || c === 'auth/user-cancelled') return 'authCancelled';
  if (c === 'auth/network-request-failed') return 'network';
  if (c === 'auth/unauthorized-domain') return 'unauthorizedDomain';
  if (c === 'auth/too-many-requests') return 'tooManyRequests';
  if (c === 'auth/user-disabled') return 'userDisabled';
  if (c === 'auth/operation-not-allowed') return 'providerDisabled';
  return 'authFailed';
}

/* =====================================================================
   8. UI HELPERS
   ===================================================================== */
function emptyState(ic, titleKey, textKey, action = '') {
  return `<div class="empty"><span class="empty-ic">${icon(ic)}</span><b>${esc(t(titleKey))}</b>${textKey ? `<p>${esc(t(textKey))}</p>` : ''}${action}</div>`;
}
function errorState(e, retry = true) {
  return `<div class="empty empty-error"><span class="empty-ic">${icon('wifi-off')}</span><b>${esc(errText(e))}</b>${retry ? `<button class="btn btn-secondary btn-sm" data-act="retry">${icon('refresh-cw', 'ic-sm')}<span>${esc(t('common.retry'))}</span></button>` : ''}</div>`;
}
function setLoading(btn, on) {
  if (!btn) return;
  btn.classList.toggle('is-loading', on); btn.disabled = on; btn.setAttribute('aria-busy', on ? 'true' : 'false');
}
function updateLive() {
  $$('[data-px]').forEach(el => {
    const a = ASSET_MAP[el.dataset.px], q = quote(a);
    el.textContent = fmtPrice(a, Market.rnd(a, q.price));
    const prev = el._p;
    if (prev != null && prev !== q.price) { el.classList.toggle('tick-up', q.price > prev); el.classList.toggle('tick-down', q.price < prev); }
    el._p = q.price;
  });
  $$('[data-chg]').forEach(el => {
    const q = quote(ASSET_MAP[el.dataset.chg]);
    el.textContent = (q.change >= 0 ? '\u25B2 ' : '\u25BC ') + fmtPct(q.change, 2, true);
    el.classList.toggle('pos', q.change >= 0); el.classList.toggle('neg', q.change < 0);
  });
}

/* ---- toasts ---- */
function toast(o) {
  const root = $('#toast-root'), type = o.type || 'info';
  while (root.children.length >= 4) root.firstElementChild.remove();
  const el = document.createElement('div');
  el.className = 'toast toast-' + type;
  el.setAttribute('role', type === 'error' ? 'alert' : 'status');
  const ic = o.icon || ({ success: 'check-circle-2', error: 'alert-triangle', warn: 'alert-circle', info: 'info' }[type]);
  el.innerHTML = `<span class="toast-ic">${icon(ic)}</span><div class="toast-body"><b>${esc(o.title)}</b>${o.text ? `<span>${esc(o.text)}</span>` : ''}</div><button class="toast-x" type="button" aria-label="${esc(t('common.close'))}">${icon('x', 'ic-sm')}</button>`;
  root.appendChild(el); refreshIcons();
  requestAnimationFrame(() => el.classList.add('in'));
  const close = () => { el.classList.remove('in'); el.classList.add('out'); setTimeout(() => el.remove(), 280); };
  el.querySelector('.toast-x').onclick = close;
  if (!o.sticky) setTimeout(close, type === 'error' ? 9000 : (o.ms || 4200));
  return close;
}

/* ---- modals ---- */
const ModalStack = [];
function openModal(o) {
  const root = $('#modal-root'), wrap = document.createElement('div'), prevFocus = document.activeElement;
  const id = uid('mt');
  wrap.className = 'modal-backdrop';
  wrap.innerHTML = `<div class="modal modal-${o.size || 'md'} ${o.cls || ''}" role="dialog" aria-modal="true" aria-labelledby="${id}">
    <header class="modal-head"><h3 id="${id}">${o.title}</h3><button class="icon-btn" type="button" data-modal-close aria-label="${esc(t('common.close'))}">${icon('x')}</button></header>
    <div class="modal-body">${o.body}</div>${o.footer ? `<footer class="modal-foot">${o.footer}</footer>` : ''}</div>`;
  root.appendChild(wrap);
  document.body.classList.add('modal-open');
  refreshIcons();
  const m = {
    el: wrap, box: wrap.firstElementChild, locked: false,
    close(result) {
      if (m.closed) return; m.closed = true;
      wrap.classList.remove('open'); wrap.classList.add('closing');
      const i = ModalStack.indexOf(m); if (i > -1) ModalStack.splice(i, 1);
      if (!ModalStack.length) document.body.classList.remove('modal-open');
      setTimeout(() => wrap.remove(), reduceMotion() ? 0 : 240);
      if (prevFocus && prevFocus.focus) { try { prevFocus.focus(); } catch (e) { /* noop */ } }
      if (o.onClose) o.onClose(result);
    }
  };
  wrap._modal = m; ModalStack.push(m);
  requestAnimationFrame(() => { wrap.classList.add('open'); const f = m.box.querySelector('[autofocus], input, button.btn-primary, button.btn') || m.box; f.focus({ preventScroll: true }); });
  if (o.onOpen) o.onOpen(m);
  return m;
}
function confirmDialog({ title, text, confirm, danger, icon: ic }) {
  return new Promise(res => {
    let ans = false;
    const m = openModal({
      title: esc(title), size: 'sm',
      body: `<div class="confirm-body"><span class="confirm-ic ${danger ? 'danger' : ''}">${icon(ic || (danger ? 'alert-triangle' : 'help-circle'))}</span><p>${esc(text)}</p></div>`,
      footer: `<button class="btn btn-ghost" type="button" data-modal-close>${esc(t('common.cancel'))}</button><button class="btn ${danger ? 'btn-danger' : 'btn-primary'}" type="button" data-confirm>${esc(confirm || t('common.confirm'))}</button>`,
      onClose: () => res(ans)
    });
    m.el.querySelector('[data-confirm]').onclick = () => { ans = true; m.close(); };
  });
}
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') {
    const top = ModalStack[ModalStack.length - 1];
    if (top && !top.locked) { top.close(); return; }
    $$('.dd.open').forEach(closeDD);
  }
  if (e.key === 'Tab' && ModalStack.length) {
    const box = ModalStack[ModalStack.length - 1].box;
    const f = $$('a[href],button:not([disabled]),input:not([disabled]),select,textarea,[tabindex]:not([tabindex="-1"])', box).filter(x => x.offsetParent !== null);
    if (!f.length) return;
    const first = f[0], last = f[f.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  }
});

/* ---- dropdowns (smooth open/close handled by CSS transitions) ---- */
function closeDD(d) { d.classList.remove('open'); const b = $('[data-dd-toggle]', d); if (b) b.setAttribute('aria-expanded', 'false'); }
function openDD(d) { d.classList.add('open'); const b = $('[data-dd-toggle]', d); if (b) b.setAttribute('aria-expanded', 'true'); Bus.emit('ddopen', d); }
document.addEventListener('click', e => {
  const tg = e.target.closest('[data-dd-toggle]');
  $$('.dd.open').forEach(d => { if (!tg || !d.contains(tg)) closeDD(d); });
  if (tg) {
    const d = tg.closest('.dd');
    if (!tg.disabled) { if (d.classList.contains('open')) closeDD(d); else openDD(d); }
    return;
  }
  const it = e.target.closest('.dd-menu .dd-item');
  if (it && !it.hasAttribute('data-keep')) { const d = it.closest('.dd'); if (d) closeDD(d); }
});

/* =====================================================================
   9. ROUTER, SHELL & GLOBAL ACTIONS
   ===================================================================== */
const Router = { token: 0, ctx: null, inst: null, name: null, first: true };
const Pages = {};
function makeCtx(v, param) {
  const tok = ++Router.token, offs = [];
  return {
    v, param, tok, alive: () => Router.token === tok,
    on(ev, fn) { offs.push(Bus.on(ev, fn)); },
    cleanup(fn) { offs.push(fn); },
    destroy() { offs.forEach(f => { try { f(); } catch (e) { /* noop */ } }); offs.length = 0; }
  };
}
async function renderRoute(opts = {}) {
  if (!S.user) return;
  if (location.hash !== '#/trade') history.replaceState(null, '', '#/trade');
  const route = 'trade', v = $('#view');
  const sameRoute = Router.name === route && opts.soft;
  const wasFirst = Router.first;
  const prevCtx = Router.ctx, prevInst = Router.inst;
  Router.inst = null;
  const ctx = makeCtx(v, ''); Router.ctx = ctx;
  document.body.dataset.page = route;
  if (!wasFirst && !reduceMotion()) {
    v.classList.remove('is-entering'); v.classList.add('is-leaving');
    await sleep(sameRoute ? 90 : 150);
  }
  if (prevCtx) prevCtx.destroy();
  if (prevInst && prevInst.destroy) { try { prevInst.destroy(); } catch (e) { console.error(e); } }
  if (!ctx.alive()) return;
  v.classList.remove('is-leaving'); v.scrollTop = 0; window.scrollTo(0, 0); v.innerHTML = '';
  Router.name = route; Router.first = false;
  document.title = t('nav.trading') + ' · PULSE TERMINAL';
  v.classList.remove('is-entering'); void v.offsetWidth; v.classList.add('is-entering');
  setTimeout(() => v.classList.remove('is-entering'), 700);
  try { Router.inst = await Pages.trade(ctx) || null; }
  catch (e) { console.error(e); if (ctx.alive()) paint(ctx, errorState(e)); }
  if (!ctx.alive()) { if (Router.inst && Router.inst.destroy) Router.inst.destroy(); return; }
  if (!opts.noFocus) v.focus({ preventScroll: true });
}
function paint(ctx, html, swap) {
  if (!ctx.alive()) return false;
  const v = ctx.v; v.innerHTML = html;
  if (swap) { v.classList.remove('is-swapping'); void v.offsetWidth; v.classList.add('is-swapping'); setTimeout(() => v.classList.remove('is-swapping'), 400); }
  refreshIcons(); I18N.apply(v); mountCandles(v); updateLive(); return true;
}
window.addEventListener('hashchange', () => { if (S.user) renderRoute(); });

/* compact terminal topbar */
function updateUserUi() {
  const label = $('#user-label');
  if (label && S.user) label.textContent = S.user.name || S.user.email || '';
}
function updateBalanceUi() {
  const el = $('#bal-value'); if (el && S.data) animateNumber(el, S.data.balance, v => fmtMoney(v));
}
function updateLangUi() { $$('[data-lang-label]').forEach(el => { el.textContent = I18N.getLang().toUpperCase(); }); $$('[data-lang]').forEach(b => b.classList.toggle('active', b.dataset.lang === I18N.getLang())); }
Bus.on('balance', updateBalanceUi);

/* hero candle art (shared by the auth page and the dashboard) */
function candleArt(count, seed) {
  const r = mulberry32(seed); let p = 42; const out = [];
  for (let i = 0; i < count; i++) {
    const o = p; p = clamp(o + (r() - 0.42) * 17 + 1.1, 16, 84);
    out.push({ o, c: p, h: Math.min(97, Math.max(o, p) + 3 + r() * 8), l: Math.max(3, Math.min(o, p) - 3 - r() * 8) });
  }
  return out;
}
function mountCandles(root) {
  $$('[data-candles]', root || document).forEach(el => {
    if (el.dataset.ready) return;
    el.dataset.ready = '1';
    const n = +el.dataset.candles, r = mulberry32(11);
    el.innerHTML = candleArt(n, 7).map((c, i) => {
      const hi = c.h, lo = c.l, rg = hi - lo, bt = (hi - Math.max(c.o, c.c)) / rg * 100, bh = Math.abs(c.c - c.o) / rg * 100;
      return `<span class="cn ${c.c >= c.o ? 'up' : 'down'}" style="--i:${i};--sw:${(3 + r() * 6).toFixed(1)}px;--sd:${(3.4 + r() * 3.2).toFixed(1)}s"><span class="cn-in" style="--l:${lo.toFixed(1)}%;--hh:${rg.toFixed(1)}%;--bt:${bt.toFixed(1)}%;--bh:${Math.max(6, bh).toFixed(1)}%"><i class="cn-wick"></i><b class="cn-body"></b></span></span>`;
    }).join('');
  });
}

/* ---- global click delegation ---- */
const Actions = {};
document.addEventListener('click', e => {
  const el = e.target.closest('[data-act],[data-action]');
  if (el) {
    const name = el.dataset.act || el.dataset.action;
    if (Actions[name]) { Actions[name](el, e); }
  }
  const mc = e.target.closest('[data-modal-close]');
  if (mc) { const bd = mc.closest('.modal-backdrop'); if (bd && bd._modal) bd._modal.close(); }
  else if (e.target.classList && e.target.classList.contains('modal-backdrop') && e.target._modal && !e.target._modal.locked) e.target._modal.close();
  const lg = e.target.closest('[data-lang]');
  if (lg) { Sound.play('tap'); I18N.setLang(lg.dataset.lang); }
});

Actions.logout = async () => {
  const ok = await confirmDialog({ title: t('logout.title'), text: t('logout.text'), confirm: t('nav.logout'), danger: true, icon: 'log-out' });
  if (ok) { try { await FB.signOut(); } catch (e) { toast({ type: 'error', title: errText(e) }); } }
};
Actions.terms = () => openModal({ title: esc(t('terms.title')), size: 'lg', body: legalBody('terms'), footer: `<button class="btn btn-primary" data-modal-close>${esc(t('common.close'))}</button>` });
Actions.privacy = () => openModal({ title: esc(t('privacy.title')), size: 'lg', body: legalBody('privacy'), footer: `<button class="btn btn-primary" data-modal-close>${esc(t('common.close'))}</button>` });
function legalBody(k) { return `<div class="legal"><p class="muted">${esc(t('legal.demoNote'))}</p>${t(k + '.body').split('\n\n').map(p => `<p>${esc(p)}</p>`).join('')}</div>`; }
Actions.retry = () => renderRoute({ soft: true });

/* =====================================================================
   10. TRADING TERMINAL
   ===================================================================== */
const TZ = -new Date().getTimezoneOffset() * 60;
const TF_GROUPS = [{ k: 'seconds', items: [5, 15, 30] }, { k: 'minutes', items: [60, 300, 600, 1800] }, { k: 'hours', items: [3600, 14400] }, { k: 'days', items: [86400] }];
const CHART_TYPES = [{ k: 'candles', ic: 'candlestick-chart' }, { k: 'bars', ic: 'bar-chart-3' }, { k: 'line', ic: 'line-chart' }, { k: 'area', ic: 'area-chart' }];
const C_UP = '#43E0B0', C_DOWN = '#F07878';

const stepFor = v => (v < 10 ? 1 : v < 50 ? 5 : v < 250 ? 10 : 50);

Pages.trade = async ctx => {
  const startAsset = ASSET_MAP[Settings.d.asset] || ASSETS[0];
  const TM = {
    asset: startAsset, tf: TIMEFRAMES.find(x => x.sec === Settings.d.tf) || TIMEFRAMES[0],
    type: CHART_TYPES.some(c => c.k === Settings.d.chartType) ? Settings.d.chartType : 'candles',
    expiry: EXPIRIES.includes(Settings.d.expiry) ? Settings.d.expiry : 60, amount: Settings.d.amount || 10,
    placing: false, hover: null, chart: null, series: null, vol: null, bars: [], barMap: new Map(), loadTok: 0, alive: true,
    tradeEls: new Map(), pops: [], panel: { left: false, right: false }, histFilter: 'all', raf: 0, clamping: false, lastPx: null,
    drawings: LS.get('pulse.chart.drawings.' + S.user.uid, []), drawTool: 'cursor', drawDraft: null, drawDrag: null, drawRaf: 0,
    drawColor: /^#[0-9a-f]{6}$/i.test(Settings.d.drawColor || '') ? Settings.d.drawColor : '#43E0B0', selectedDrawId: null
  };
  const accBal = () => S.data.balance;

  paint(ctx, `<div class="terminal" id="terminal">
    <div class="term-main">
      <div class="mobile-trade-tabs" aria-label="${esc(t('tr.positions'))}"><button class="btn btn-secondary" type="button" data-act="tmPanel" data-p="left">${icon('layers', 'ic-sm')}<span>${esc(t('tr.positions'))}</span><em id="mobile-pos-count">0</em></button><button class="btn btn-secondary" type="button" data-act="tmPanel" data-p="right">${icon('history', 'ic-sm')}<span>${esc(t('tr.history'))}</span></button></div>
      <div class="chart-card card pad-0">
        <div class="chart-bar">
          <div class="dd" data-dd id="dd-asset">
            <button class="asset-btn" type="button" data-dd-toggle aria-haspopup="listbox" aria-expanded="false">
              <span class="asset-badge" id="ab-badge"></span>
              <span class="asset-btn-name"><b id="ab-sym"></b><em class="chip chip-otc">OTC</em></span>
              <span class="chip chip-pay" id="ab-pay"></span>
              ${icon('chevron-down', 'ic-sm')}
            </button>
            <div class="dd-menu dd-asset" role="listbox">
              <div class="dd-title">${esc(t('tr.assets'))}</div>
              ${ASSETS.map(a => `<button type="button" class="dd-item asset-item" role="option" data-act="tmAsset" data-id="${a.id}">
                <span class="asset-badge">${a.badge}</span>
                <span class="asset-name"><b>${a.sym}</b><em class="chip chip-otc">OTC</em></span>
                <span class="asset-pay">${icon('percent', 'ic-xs')}${payoutOf(a)}%</span>
                <span class="asset-px"><b class="num" data-px="${a.id}">…</b><small class="num" data-chg="${a.id}"></small></span>
              </button>`).join('')}
            </div>
          </div>
          <div class="price-block"><b class="num" id="cur-price">—</b><small class="num" id="cur-chg"></small></div>
          <span class="grow"></span>
          <div class="dd" data-dd>
            <button class="btn btn-ghost btn-sm dd-btn" type="button" data-dd-toggle aria-haspopup="listbox" aria-expanded="false" data-i18n-aria="tr.timeframe" data-i18n-title="tr.timeframe">${icon('clock', 'ic-sm')}<span id="tf-label"></span>${icon('chevron-down', 'ic-xs')}</button>
            <div class="dd-menu dd-right dd-tf" role="listbox">${TF_GROUPS.map(g => `<div class="dd-group"><div class="dd-title">${esc(t('tf.' + g.k))}</div><div class="dd-grid">${g.items.map(s => `<button type="button" class="dd-item dd-chip" role="option" data-act="tmTf" data-s="${s}">${durLabel(s)}</button>`).join('')}</div></div>`).join('')}</div>
          </div>
          <div class="dd" data-dd>
            <button class="btn btn-ghost btn-sm dd-btn" type="button" data-dd-toggle aria-haspopup="listbox" aria-expanded="false" data-i18n-aria="tr.chartType" data-i18n-title="tr.chartType"><span id="ct-ic"></span><span class="hide-sm" id="ct-label"></span>${icon('chevron-down', 'ic-xs')}</button>
            <div class="dd-menu dd-right" role="listbox">${CHART_TYPES.map(c => `<button type="button" class="dd-item" role="option" data-act="tmType" data-k="${c.k}">${icon(c.ic, 'ic-sm')}<span>${esc(t('ct.' + c.k))}</span></button>`).join('')}</div>
          </div>
          <button class="icon-btn" type="button" data-act="tmSound" id="snd-btn" data-i18n-aria="set.soundTrades" data-i18n-title="set.soundTrades"></button>
        </div>
        <div class="chart-tools" role="toolbar" aria-label="${esc(t('chart.tools'))}">
          <button class="chart-tool active" type="button" data-act="tmDrawTool" data-tool="cursor" title="${esc(t('chart.cursor'))}" aria-label="${esc(t('chart.cursor'))}">${icon('mouse-pointer-2', 'ic-sm')}</button>
          <button class="chart-tool" type="button" data-act="tmDrawTool" data-tool="hline" title="${esc(t('chart.hline'))}" aria-label="${esc(t('chart.hline'))}">${icon('minus', 'ic-sm')}</button>
          <button class="chart-tool" type="button" data-act="tmDrawTool" data-tool="vline" title="${esc(t('chart.vline'))}" aria-label="${esc(t('chart.vline'))}">${icon('move-horizontal', 'ic-sm')}</button>
          <button class="chart-tool" type="button" data-act="tmDrawTool" data-tool="fib" title="${esc(t('chart.fib'))}" aria-label="${esc(t('chart.fib'))}">${icon('chart-no-axes-combined', 'ic-sm')}</button>
          <button class="chart-tool" type="button" data-act="tmDrawTool" data-tool="rect" title="${esc(t('chart.rect'))}" aria-label="${esc(t('chart.rect'))}">${icon('square', 'ic-sm')}</button>
          <label class="chart-color-control" title="${esc(t('chart.color'))}">
            <i data-lucide="palette" class="ic ic-sm" aria-hidden="true"></i>
            <input id="draw-color" type="color" value="#43E0B0" aria-label="${esc(t('chart.color'))}">
          </label>
          <button class="chart-tool chart-tool-clear" type="button" data-act="tmDrawClear" title="${esc(t('chart.clear'))}" aria-label="${esc(t('chart.clear'))}">${icon('trash-2', 'ic-sm')}</button>
          <span class="chart-draw-hint" id="chart-draw-hint"></span>
        </div>
        <div class="chart-stage" id="stage">
          <div id="chart" class="chart"></div>
          <svg id="drawing-layer" class="drawing-layer" aria-hidden="true"></svg>
          <div class="chart-legend" id="legend"></div>
          <div class="ov" id="ov">
            <div class="dir-hint" id="dirhint"><span></span></div>
            <div class="hist-end" id="histend"><div class="he-card"><span class="he-ic">${icon('history')}</span><b>${esc(t('tr.endTitle'))}</b><p>${esc(t('tr.endText', { n: CONFIG.historyCandles }))}</p><button class="btn btn-secondary btn-sm" type="button" data-act="tmNow">${esc(t('tr.goLatest'))}</button></div></div>
            <div class="trade-layer" id="tlayer"></div>
            <div class="cd-widget" id="cdw" title="${esc(t('tr.candleLeft'))}"><svg viewBox="0 0 20 20" width="16" height="16"><circle cx="10" cy="10" r="8" class="cd-track"/><circle cx="10" cy="10" r="8" class="cd-prog" id="cdw-ring"/></svg><b class="num" id="cdw-t">0:00</b></div>
          </div>
          <button class="now-btn" id="nowbtn" type="button" data-act="tmNow" hidden>${icon('chevrons-right', 'ic-sm')}<span>${esc(t('tr.goLatest'))}</span></button>

          <div class="side-wrap sw-left" id="sw-left">
            <aside class="side-panel" aria-label="${esc(t('tr.positions'))}">
              <header><b>${icon('layers', 'ic-sm')}${esc(t('tr.positions'))}</b><button class="icon-btn" type="button" data-act="tmPanel" data-p="left" aria-label="${esc(t('common.close'))}">${icon('x', 'ic-sm')}</button></header>
              <div class="sp-body" id="pos-list"></div>
            </aside>
            <button class="side-tab" type="button" data-act="tmPanel" data-p="left" aria-expanded="false">${icon('layers', 'ic-sm')}<span>${esc(t('tr.positions'))}</span><em id="pos-count">0</em></button>
          </div>
          <div class="side-wrap sw-right" id="sw-right">
            <aside class="side-panel" aria-label="${esc(t('tr.history'))}">
              <header><b>${icon('history', 'ic-sm')}${esc(t('tr.history'))}</b><button class="icon-btn" type="button" data-act="tmPanel" data-p="right" aria-label="${esc(t('common.close'))}">${icon('x', 'ic-sm')}</button></header>
              <div class="chips chips-filter sp-filters">${['all', 'win', 'loss', 'active'].map(k => `<button class="chip chip-btn ${k === 'all' ? 'active' : ''}" type="button" data-act="tmHist" data-k="${k}">${esc(t('hf.' + k))}</button>`).join('')}</div>
              <div class="sp-body" id="hist-list"></div>
            </aside>
            <button class="side-tab" type="button" data-act="tmPanel" data-p="right" aria-expanded="false">${icon('history', 'ic-sm')}<span>${esc(t('tr.history'))}</span></button>
          </div>
        </div>
      </div>
    </div>

    <aside class="trade-panel card" id="tpanel" aria-label="${esc(t('tr.controls'))}">
      <div class="tp-balance"><small id="tp-acct-label"></small><b class="num" id="tp-bal">$0.00</b></div>

      <div class="field">
        <span class="field-label">${esc(t('tr.expiration'))}</span>
        <div class="dd" data-dd id="dd-exp">
          <button class="select-btn" type="button" data-dd-toggle aria-haspopup="listbox" aria-expanded="false">${icon('timer', 'ic-sm')}<b id="exp-label"></b><small id="exp-at" class="num"></small>${icon('chevron-down', 'ic-sm')}</button>
          <div class="dd-menu dd-exp" role="listbox">${EXPIRY_GROUPS.map(g => `<div class="dd-group"><div class="dd-title">${esc(t('tf.' + g.k))}</div><div class="dd-grid">${g.items.map(s => `<button type="button" class="dd-item dd-chip" role="option" data-act="tmExp" data-s="${s}">${durLabel(s)}</button>`).join('')}</div></div>`).join('')}</div>
        </div>
      </div>

      <div class="field">
        <span class="field-label">${esc(t('tr.amount'))}</span>
        <div class="stepper">
          <button class="step-btn" type="button" data-act="tmAmt" data-d="-1" aria-label="${esc(t('tr.decrease'))}">${icon('minus')}</button>
          <label class="amt-input"><span>$</span><input id="amt" inputmode="decimal" autocomplete="off" aria-label="${esc(t('tr.amount'))}"></label>
          <button class="step-btn" type="button" data-act="tmAmt" data-d="1" aria-label="${esc(t('tr.increase'))}">${icon('plus')}</button>
        </div>
        <div class="amt-chips">${AMOUNT_PRESETS.map(v => `<button class="chip chip-btn" type="button" data-act="tmPreset" data-v="${v}">$${v}</button>`).join('')}
          <button class="chip chip-btn" type="button" data-act="tmMul" data-m="0.5">&frac12;</button><button class="chip chip-btn" type="button" data-act="tmMul" data-m="2">2&times;</button><button class="chip chip-btn" type="button" data-act="tmMax">MAX</button></div>
        <small class="field-error" id="amt-err" role="alert"></small>
      </div>

      <dl class="payout-box">
        <div><dt>${esc(t('tr.payout'))}</dt><dd class="num" id="pay-pct">—</dd></div>
        <div><dt>${esc(t('tr.profit'))}</dt><dd class="num pos" id="pay-profit">—</dd></div>
      </dl>
      <div class="mobile-payout-badge"><span>${esc(t('tr.payout'))}</span><b class="num" id="mobile-payout-pct">—</b></div>

      <div class="trade-btns">
        <button class="trade-btn up" id="btn-up" type="button" data-act="tmTrade" data-dir="up"><span class="tb-ic">${icon('arrow-up')}</span><span class="tb-txt"><b>${esc(t('tr.buyUp'))}</b><small class="num" id="up-sub"></small></span><span class="btn-spin"></span></button>
        <button class="trade-btn down" id="btn-down" type="button" data-act="tmTrade" data-dir="down"><span class="tb-ic">${icon('arrow-down')}</span><span class="tb-txt"><b>${esc(t('tr.sellDown'))}</b><small class="num" id="down-sub"></small></span><span class="btn-spin"></span></button>
      </div>
      <div class="form-alert" id="tp-alert" role="alert" hidden></div>
      <p class="fine tp-note">${esc(t('tr.settleNote'))}</p>
    </aside>
  </div>`);

  const $q = s => $(s, ctx.v);
  const stage = $q('#stage'), chartEl = $q('#chart'), drawLayer = $q('#drawing-layer');
  const drawStorageKey = 'pulse.chart.drawings.' + S.user.uid;
  const drawColorInput = $q('#draw-color');
  const fibLevels = [{ label: '0%', value: 0 }, { label: '23.6%', value: 0.236 }, { label: '38.2%', value: 0.382 }, { label: '50%', value: 0.5 }, { label: '61.8%', value: 0.618 }, { label: '78.6%', value: 0.786 }, { label: '100%', value: 1 }];
  const validDrawTypes = ['hline', 'vline', 'fib', 'rect'];
  const safeColor = value => /^#[0-9a-f]{6}$/i.test(String(value || '')) ? String(value) : '#43E0B0';
  TM.drawings = (Array.isArray(TM.drawings) ? TM.drawings : [])
    .filter(d => d && validDrawTypes.includes(d.type))
    .map(d => Object.assign({}, d, { color: safeColor(d.color) }));
  drawColorInput.value = TM.drawColor;
  drawColorInput.parentElement.style.setProperty('--selected-draw-color', TM.drawColor);
  function saveDrawings() { LS.set(drawStorageKey, TM.drawings.slice(-100)); }
  function drawToolHint(tool) {
    const hint = $q('#chart-draw-hint');
    if (!hint) return;
    hint.textContent = tool === 'fib' ? t('chart.fibStart') : tool === 'rect' ? t('chart.rectStart') : tool === 'hline' || tool === 'vline' ? t('chart.clickToPlace') : '';
  }
  function setDrawTool(tool) {
    TM.drawTool = ['cursor', 'hline', 'vline', 'fib', 'rect'].includes(tool) ? tool : 'cursor';
    TM.drawDraft = null;
    $$('[data-act=tmDrawTool]', ctx.v).forEach(b => b.classList.toggle('active', b.dataset.tool === TM.drawTool));
    drawToolHint(TM.drawTool); renderDrawings();
  }
  function pointerToData(ev) {
    if (!TM.chart || !TM.series || !TM.bars.length) return null;
    const box = chartEl.getBoundingClientRect(), x = clamp(ev.clientX - box.left, 0, box.width), y = clamp(ev.clientY - box.top, 0, box.height);
    const ts = TM.chart.timeScale(); let time = null, price = null;
    try {
      const ct = ts.coordinateToTime(x);
      if (typeof ct === 'number') time = ct - TZ;
      else if (ct && ct.year) time = Date.UTC(ct.year, ct.month - 1, ct.day) / 1000 - TZ;
      if (!Number.isFinite(time)) { const logical = ts.coordinateToLogical(x); if (Number.isFinite(logical)) time = TM.bars[0].t + logical * TM.tf.sec; }
      price = TM.series.coordinateToPrice(y);
    } catch (e) { return null; }
    if (!Number.isFinite(time) || !Number.isFinite(price)) return null;
    return { time, price, x, y };
  }
  function drawHandle(id, which, x, y) {
    return `<circle class="draw-handle" data-draw-id="${esc(id)}" data-handle="${which}" cx="${x}" cy="${y}" r="5"/>`;
  }
  function renderDrawings() {
    if (!TM.chart || !TM.series || !drawLayer) return;
    const W = chartEl.clientWidth, H = chartEl.clientHeight, ts = TM.chart.timeScale();
    let psw = 56, tsh = 26;
    try { psw = TM.chart.priceScale('right').width() || 56; tsh = ts.height() || 26; } catch (e) { /* noop */ }
    const plotW = Math.max(0, W - psw), plotH = Math.max(0, H - tsh);
    const xAt = time => ts.timeToCoordinate(time + TZ), yAt = price => TM.series.priceToCoordinate(price);
    drawLayer.setAttribute('viewBox', `0 0 ${W} ${H}`); drawLayer.setAttribute('width', W); drawLayer.setAttribute('height', H);
    let html = TM.drawTool !== 'cursor' ? `<rect class="draw-hitbox" x="0" y="0" width="${plotW}" height="${plotH}" fill="transparent" pointer-events="all"/>` : '';
    const handles = (d, x1, y1, x2, y2) => {
      if (TM.selectedDrawId !== d.id) return '';
      if (d.type === 'hline') return drawHandle(d.id, 'a', Math.max(16, plotW * .5), y1);
      if (d.type === 'vline') return drawHandle(d.id, 'a', x1, Math.max(16, plotH * .5));
      return drawHandle(d.id, 'a', x1, y1) + drawHandle(d.id, 'b', x2, y2);
    };
    TM.drawings.forEach(d => {
      const id = esc(d.id), color = safeColor(d.color), selected = TM.selectedDrawId === d.id ? ' selected' : '';
      if (d.type === 'hline') {
        const y = yAt(d.price); if (!Number.isFinite(y)) return;
        html += `<g class="draw-item draw-hline-item${selected}" data-draw-id="${id}"><line x1="0" y1="${y}" x2="${plotW}" y2="${y}" class="draw-hit-line"/><line x1="0" y1="${y}" x2="${plotW}" y2="${y}" class="draw-hline" style="stroke:${color}"/><text x="8" y="${Math.max(14, y - 6)}">${esc(fmtPrice(TM.asset, d.price))}</text>${handles(d, 0, y, plotW, y)}</g>`;
      } else if (d.type === 'vline') {
        const x = xAt(d.time); if (!Number.isFinite(x)) return;
        html += `<g class="draw-item draw-vline-item${selected}" data-draw-id="${id}"><line x1="${x}" y1="0" x2="${x}" y2="${plotH}" class="draw-hit-line"/><line x1="${x}" y1="0" x2="${x}" y2="${plotH}" class="draw-vline" style="stroke:${color}"/><text x="${x + 5}" y="16">${esc(fmtTime(d.time * 1000, false))}</text>${handles(d, x, 0, x, plotH)}</g>`;
      } else if (d.type === 'rect' || d.type === 'fib') {
        const x1 = xAt(d.t1), x2 = xAt(d.t2), y1 = yAt(d.p1), y2 = yAt(d.p2);
        if (![x1, x2, y1, y2].every(Number.isFinite)) return;
        if (d.type === 'rect') {
          html += `<g class="draw-item draw-rect-item${selected}" data-draw-id="${id}"><rect x="${Math.min(x1, x2)}" y="${Math.min(y1, y2)}" width="${Math.max(1, Math.abs(x2 - x1))}" height="${Math.max(1, Math.abs(y2 - y1))}" class="draw-rect" style="fill:${color}22;stroke:${color}"/>${handles(d, x1, y1, x2, y2)}</g>`;
        } else {
          const lines = fibLevels.map(level => { const p = d.p1 + (d.p2 - d.p1) * level.value, y = yAt(p); return Number.isFinite(y) ? `<line x1="${x1}" y1="${y}" x2="${x2}" y2="${y}" class="draw-hit-line"/><line x1="${x1}" y1="${y}" x2="${x2}" y2="${y}" class="draw-fib-line" style="stroke:${color}"/><text x="${x2 + 5}" y="${y - 3}">${level.label}</text>` : ''; }).join('');
          html += `<g class="draw-item draw-fib-item${selected}" data-draw-id="${id}">${lines}${handles(d, x1, y1, x2, y2)}</g>`;
        }
      }
    });
    if (TM.drawDraft) {
      const d = TM.drawDraft, color = safeColor(d.color || TM.drawColor), x1 = xAt(d.start.time), y1 = yAt(d.start.price), x2 = xAt(d.end.time), y2 = yAt(d.end.price);
      if ([x1, y1, x2, y2].every(Number.isFinite)) {
        if (d.type === 'hline') html += `<line class="draw-hline draw-preview" x1="0" y1="${y2}" x2="${plotW}" y2="${y2}" style="stroke:${color}"/>`;
        else if (d.type === 'vline') html += `<line class="draw-vline draw-preview" x1="${x2}" y1="0" x2="${x2}" y2="${plotH}" style="stroke:${color}"/>`;
        else if (d.type === 'rect') html += `<rect class="draw-rect draw-preview" x="${Math.min(x1, x2)}" y="${Math.min(y1, y2)}" width="${Math.max(1, Math.abs(x2 - x1))}" height="${Math.max(1, Math.abs(y2 - y1))}" style="fill:${color}22;stroke:${color}"/>`;
        else {
          const lines = fibLevels.map(level => { const y = yAt(d.start.price + (d.end.price - d.start.price) * level.value); return Number.isFinite(y) ? `<line class="draw-fib-line" x1="${x1}" y1="${y}" x2="${x2}" y2="${y}" style="stroke:${color}"/>` : ''; }).join('');
          html += lines;
        }
        html += `<circle class="draw-draft-point" cx="${x1}" cy="${y1}" r="4"/><circle class="draw-draft-point" cx="${x2}" cy="${y2}" r="4"/>`;
      }
    }
    drawLayer.innerHTML = html;
  }
  function scheduleDrawRender() {
    if (TM.drawRaf) return;
    TM.drawRaf = requestAnimationFrame(() => { TM.drawRaf = 0; renderDrawings(); });
  }
  function captureDrawingPointer(ev) {
    try { drawLayer.setPointerCapture(ev.pointerId); } catch (e) { /* noop */ }
  }
  function onDrawingPointerDown(ev) {
    if (ev.button != null && ev.button !== 0) return;
    const p = pointerToData(ev); if (!p) return;
    const item = ev.target.closest && ev.target.closest('[data-draw-id]');
    if (item) {
      const original = TM.drawings.find(d => d.id === item.getAttribute('data-draw-id'));
      if (!original) return;
      TM.selectedDrawId = original.id;
      TM.drawColor = safeColor(original.color);
      drawColorInput.value = TM.drawColor;
      drawColorInput.parentElement.style.setProperty('--selected-draw-color', TM.drawColor);
      const handle = ev.target.closest('[data-handle]');
      ev.preventDefault();
      TM.drawDrag = { id: original.id, mode: handle ? 'resize' : 'move', handle: handle ? handle.getAttribute('data-handle') : '', start: p, original: JSON.parse(JSON.stringify(original)) };
      captureDrawingPointer(ev); renderDrawings(); return;
    }
    if (TM.drawTool === 'cursor') { TM.selectedDrawId = null; renderDrawings(); return; }
    ev.preventDefault();
    TM.selectedDrawId = null;
    TM.drawDraft = { type: TM.drawTool, start: p, end: p, color: TM.drawColor };
    captureDrawingPointer(ev); renderDrawings();
  }
  function onDrawingPointerMove(ev) {
    const p = pointerToData(ev); if (!p) return;
    if (TM.drawDraft) { TM.drawDraft.end = p; renderDrawings(); return; }
    const drag = TM.drawDrag; if (!drag) return;
    const d = TM.drawings.find(x => x.id === drag.id); if (!d) return;
    const dt = p.time - drag.start.time, dp = p.price - drag.start.price, orig = drag.original;
    if (drag.mode === 'resize') {
      if (d.type === 'hline') d.price = p.price;
      else if (d.type === 'vline') d.time = p.time;
      else if (drag.handle === 'a') { d.t1 = p.time; d.p1 = p.price; }
      else { d.t2 = p.time; d.p2 = p.price; }
    } else if (d.type === 'hline') d.price = orig.price + dp;
    else if (d.type === 'vline') d.time = orig.time + dt;
    else { d.t1 = orig.t1 + dt; d.t2 = orig.t2 + dt; d.p1 = orig.p1 + dp; d.p2 = orig.p2 + dp; }
    renderDrawings();
  }
  function onDrawingPointerUp() {
    if (TM.drawDraft) {
      const d = TM.drawDraft; TM.drawDraft = null;
      if (d.type === 'hline') {
        const row = { id: uid('dr'), type: 'hline', price: d.end.price, color: safeColor(d.color) };
        TM.drawings.push(row); TM.selectedDrawId = row.id;
      } else if (d.type === 'vline') {
        const row = { id: uid('dr'), type: 'vline', time: d.end.time, color: safeColor(d.color) };
        TM.drawings.push(row); TM.selectedDrawId = row.id;
      } else if (Math.abs(d.end.x - d.start.x) + Math.abs(d.end.y - d.start.y) > 3) {
        const row = { id: uid('dr'), type: d.type, t1: d.start.time, p1: d.start.price, t2: d.end.time, p2: d.end.price, color: safeColor(d.color) };
        TM.drawings.push(row); TM.selectedDrawId = row.id;
      }
      saveDrawings();
    }
    if (TM.drawDrag) { TM.drawDrag = null; saveDrawings(); }
    renderDrawings();
  }
  drawLayer.addEventListener('pointerdown', onDrawingPointerDown);
  drawLayer.addEventListener('pointermove', onDrawingPointerMove);
  drawLayer.addEventListener('pointerup', onDrawingPointerUp);
  drawLayer.addEventListener('pointercancel', onDrawingPointerUp);
  drawColorInput.addEventListener('input', () => {
    TM.drawColor = safeColor(drawColorInput.value);
    Settings.set('drawColor', TM.drawColor);
    drawColorInput.parentElement.style.setProperty('--selected-draw-color', TM.drawColor);
    if (TM.drawDraft) TM.drawDraft.color = TM.drawColor;
    const selected = TM.drawings.find(d => d.id === TM.selectedDrawId);
    if (selected) { selected.color = TM.drawColor; saveDrawings(); }
    renderDrawings();
  });

  /* ---------- header / controls ---------- */
  function paintHeader() {
    const a = TM.asset;
    $q('#ab-badge').textContent = a.badge; $q('#ab-sym').textContent = a.sym; $q('#ab-pay').textContent = '+' + payoutOf(a) + '%';
    $q('#tf-label').textContent = durLabel(TM.tf.sec);
    const ct = CHART_TYPES.find(c => c.k === TM.type);
    $q('#ct-ic').innerHTML = icon(ct.ic, 'ic-sm'); $q('#ct-label').textContent = t('ct.' + ct.k);
    $q('#exp-label').textContent = durLabel(TM.expiry);
    $q('#snd-btn').innerHTML = icon(Settings.d.sound ? 'volume-2' : 'volume-x', 'ic-sm');
    $$('[data-act=tmAsset]', ctx.v).forEach(b => b.classList.toggle('active', b.dataset.id === a.id));
    $$('[data-act=tmTf]', ctx.v).forEach(b => b.classList.toggle('active', +b.dataset.s === TM.tf.sec));
    $$('[data-act=tmType]', ctx.v).forEach(b => b.classList.toggle('active', b.dataset.k === TM.type));
    $$('[data-act=tmExp]', ctx.v).forEach(b => b.classList.toggle('active', +b.dataset.s === TM.expiry));
    refreshIcons();
  }
  function refreshControls() {
    $q('#tp-acct-label').textContent = t('tr.available');
    animateNumber($q('#tp-bal'), accBal(), v => fmtMoney(v));
    const bal = accBal(), pct = payoutOf(TM.asset), amt = TM.amount;
    let err = '';
    if (!(amt >= CONFIG.minTrade) || !isFinite(amt)) err = t('err.invalid_amount');
    else if (amt > CONFIG.maxTrade) err = t('err.invalid_amount');
    else if (amt > bal) err = t('err.insufficient');
    $q('#amt-err').textContent = err;
    $q('#amt').classList.toggle('invalid', !!err);
    $$('[data-act=tmPreset]', ctx.v).forEach(b => { b.disabled = +b.dataset.v > bal; b.classList.toggle('active', +b.dataset.v === amt); });
    $q('#pay-pct').textContent = pct + '%';
    $q('#mobile-payout-pct').textContent = pct + '%';
    $q('#pay-profit').textContent = isFinite(amt) ? fmtMoney(round2(amt * pct / 100), { sign: true }) : '—';
    $q('#up-sub').textContent = '+' + pct + '%'; $q('#down-sub').textContent = '+' + pct + '%';
    const dis = !!err || TM.placing;
    ['#btn-up', '#btn-down'].forEach(s => { const b = $q(s); b.disabled = dis; b.classList.toggle('is-loading', TM.placing && TM.placing === b.dataset.dir); });
    $q('#exp-at').textContent = t('tr.closesAt') + ' ' + fmtTime(Clock.nowMs() + TM.expiry * 1000);
  }
  /* ---------- chart ---------- */
  function initChart() {
    const L = LightweightCharts;
    TM.chart = L.createChart(chartEl, {
      width: chartEl.clientWidth, height: chartEl.clientHeight,
      layout: { background: { type: 'solid', color: 'transparent' }, textColor: '#91A19A', fontFamily: 'Inter, system-ui, sans-serif', fontSize: 11 },
      grid: { vertLines: { color: 'rgba(43,59,53,.35)' }, horzLines: { color: 'rgba(43,59,53,.5)' } },
      crosshair: { mode: L.CrosshairMode.Normal, vertLine: { color: '#58645E', width: 1, style: L.LineStyle.Dashed, labelBackgroundColor: '#202F2A' }, horzLine: { color: '#58645E', width: 1, style: L.LineStyle.Dashed, labelBackgroundColor: '#202F2A' } },
      rightPriceScale: { borderColor: '#2B3B35', scaleMargins: { top: 0.12, bottom: 0.2 } },
      timeScale: { borderColor: '#2B3B35', timeVisible: true, secondsVisible: true, rightOffset: 8, barSpacing: isMobile() ? 6.5 : 9, minBarSpacing: 0.8, maxBarSpacing: 48, rightBarStaysOnScroll: true },
      handleScroll: { mouseWheel: true, pressedMouseMove: true, horzTouchDrag: true, vertTouchDrag: false },
      handleScale: { mouseWheel: true, pinch: true, axisPressedMouseMove: true, axisDoubleClickReset: true },
      localization: { locale: loc() }
    });
    TM.chart.subscribeCrosshairMove(p => {
      if (!p || !p.time) { TM.hoverBar = null; paintLegend(); return; }
      TM.hoverBar = TM.barMap.get(p.time - TZ) || null; paintLegend();
    });
    TM.chart.timeScale().subscribeVisibleLogicalRangeChange(r => { onRange(r); scheduleDrawRender(); });
    let resizeWidth = 0, resizeHeight = 0;
    TM.ro = new ResizeObserver(() => {
      const width = Math.round(chartEl.clientWidth), height = Math.round(chartEl.clientHeight);
      if (!TM.chart || width < 1 || height < 1 || (width === resizeWidth && height === resizeHeight)) return;
      resizeWidth = width; resizeHeight = height;
      requestAnimationFrame(() => {
        if (!TM.chart || !TM.alive) return;
        TM.chart.applyOptions({ width, height });
        scheduleDrawRender();
      });
    });
    TM.ro.observe(chartEl);
  }
  function onRange(r) {
    if (!r || TM.clamping || !TM.bars.length) return;
    const n = TM.bars.length, w = r.to - r.from;
    let from = r.from;
    const minFrom = -Math.max(6, w * 0.45), maxFrom = n - 1 - w * 0.2;
    if (from < minFrom) from = minFrom; else if (from > maxFrom) from = maxFrom;
    if (Math.abs(from - r.from) > 0.001) {
      TM.clamping = true;
      TM.chart.timeScale().setVisibleLogicalRange({ from, to: from + w });
      TM.clamping = false;
    }
    const nb = $q('#nowbtn'), away = Math.abs(r.to - (n - 1 + 8)) > 6;
    if (nb.hidden === away) nb.hidden = !away;
  }
  function paintLegend() {
    const b = TM.hoverBar || TM.bars[TM.bars.length - 1], a = TM.asset;
    if (!b) { $q('#legend').innerHTML = ''; return; }
    const up = b.c >= b.o, chg = (b.c - b.o) / b.o * 100, f = v => fmtPrice(a, v);
    $q('#legend').innerHTML = `<span class="lg-time num">${esc(new Date(b.t * 1000).toLocaleString(loc(), { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit', second: TM.tf.sec < 60 ? '2-digit' : undefined }))}</span>
      <span>O <b class="num">${f(b.o)}</b></span><span>H <b class="num">${f(b.h)}</b></span><span>L <b class="num">${f(b.l)}</b></span><span>C <b class="num">${f(b.c)}</b></span>
      <b class="num ${up ? 'pos' : 'neg'}">${up ? '\u25B2' : '\u25BC'} ${fmtPct(chg, 2, true)}</b><span class="hide-sm">${esc(t('tr.vol'))} <b class="num">${fmtNum(b.v)}</b></span>`;
  }
  const toC = b => ({ time: b.t + TZ, open: b.o, high: b.h, low: b.l, close: b.c });
  const toL = b => ({ time: b.t + TZ, value: b.c });
  const toV = b => ({ time: b.t + TZ, value: b.v, color: b.c >= b.o ? 'rgba(67,224,176,.30)' : 'rgba(240,120,120,.30)' });
  const toS = b => (TM.type === 'line' || TM.type === 'area' ? toL(b) : toC(b));

  function buildSeries() {
    const ch = TM.chart, a = TM.asset;
    if (TM.series) { ch.removeSeries(TM.series); TM.series = null; }
    if (TM.vol) { ch.removeSeries(TM.vol); TM.vol = null; }
    const pf = { type: 'price', precision: a.dec, minMove: Number((1 / Math.pow(10, a.dec)).toFixed(a.dec)) };
    const common = { priceFormat: pf, lastValueVisible: true, priceLineVisible: true, priceLineColor: '#91A19A', priceLineStyle: 2, priceLineWidth: 1 };
    if (TM.type === 'candles') TM.series = ch.addCandlestickSeries(Object.assign({ upColor: C_UP, downColor: C_DOWN, borderUpColor: C_UP, borderDownColor: C_DOWN, wickUpColor: C_UP, wickDownColor: C_DOWN }, common));
    else if (TM.type === 'bars') TM.series = ch.addBarSeries(Object.assign({ upColor: C_UP, downColor: C_DOWN, thinBars: false }, common));
    else if (TM.type === 'line') TM.series = ch.addLineSeries(Object.assign({ color: C_UP, lineWidth: 2, crosshairMarkerRadius: 4 }, common));
    else TM.series = ch.addAreaSeries(Object.assign({ lineColor: C_UP, topColor: 'rgba(67,224,176,.30)', bottomColor: 'rgba(67,224,176,0)', lineWidth: 2 }, common));
    TM.vol = ch.addHistogramSeries({ priceFormat: { type: 'volume' }, priceScaleId: 'vol', lastValueVisible: false, priceLineVisible: false });
    ch.priceScale('vol').applyOptions({ scaleMargins: { top: 0.86, bottom: 0 } });
  }
  async function reload(fade) {
    const tok = ++TM.loadTok;
    if (fade && !reduceMotion()) { chartEl.classList.add('is-switching'); await sleep(180); }
    if (!TM.alive || tok !== TM.loadTok) return;
    let res;
    try { res = await Demo.getMarketData({ asset: TM.asset.id, lv: TM.tf.lv, count: CONFIG.historyCandles }); }
    catch (e) { toast({ type: 'error', title: errText(e) }); chartEl.classList.remove('is-switching'); return; }
    if (!TM.alive || tok !== TM.loadTok) return;
    TM.bars = res.bars; TM.barMap = new Map(TM.bars.map(b => [b.t, b]));
    TM.chart.applyOptions({ timeScale: { secondsVisible: TM.tf.sec < 60 } });
    buildSeries();
    TM.series.setData(TM.bars.map(toS)); TM.vol.setData(TM.bars.map(toV));
    scheduleDrawRender();
    const ts = TM.chart.timeScale(), n = TM.bars.length, sp = isMobile() ? 6.5 : 9;
    ts.applyOptions({ barSpacing: sp, rightOffset: 8 });
    const vis = Math.max(30, Math.floor(chartEl.clientWidth / sp));
    ts.setVisibleLogicalRange({ from: n - 1 + 8 - vis, to: n - 1 + 8 });
    TM.hoverBar = null; paintLegend(); clearTradeEls();
    requestAnimationFrame(() => chartEl.classList.remove('is-switching'));
  }
  function liveUpdate(now) {
    if (!TM.series || !TM.bars.length) return;
    const a = TM.asset, last = TM.bars[TM.bars.length - 1], fb = Market.forming(a, TM.tf.lv, now);
    if (fb.t - last.t > TM.tf.sec * 1.5) { reload(false); return; }
    if (fb.t !== last.t) {
      const done = Market.full(a, TM.tf.lv, last.t);
      TM.bars[TM.bars.length - 1] = done; TM.barMap.set(done.t, done);
      TM.series.update(toS(done)); TM.vol.update(toV(done));
      TM.bars.push(fb);
      if (TM.bars.length > CONFIG.historyCandles + 120) { const old = TM.bars.shift(); TM.barMap.delete(old.t); }
    } else TM.bars[TM.bars.length - 1] = fb;
    TM.barMap.set(fb.t, fb);
    TM.series.update(toS(fb)); TM.vol.update(toV(fb));
    const price = fb.c, q = quote(a, now);
    const pe = $q('#cur-price');
    pe.textContent = fmtPrice(a, price);
    if (TM.lastPx != null && TM.lastPx !== price) { pe.classList.toggle('tick-up', price > TM.lastPx); pe.classList.toggle('tick-down', price < TM.lastPx); }
    TM.lastPx = price;
    const ce = $q('#cur-chg'); ce.textContent = (q.change >= 0 ? '\u25B2 ' : '\u25BC ') + fmtPct(q.change, 2, true); ce.className = 'num ' + (q.change >= 0 ? 'pos' : 'neg');
    if (!TM.hoverBar) paintLegend();
    scheduleDrawRender();
  }

  /* ---------- overlay: candle countdown, direction hint, trade markers, history-end shade ---------- */
  function clearTradeEls() { TM.tradeEls.forEach(e => e.remove()); TM.tradeEls.clear(); }
  function makeTradeEl(tr) {
    const el = document.createElement('div');
    el.className = `tr ${tr.dir} enter`; el.dataset.id = tr.id;
    el.innerHTML = `<i class="tr-line"></i><i class="tr-vline"></i><i class="tr-dot"></i>
      <div class="tr-tag"><span class="tr-arrow">${tr.dir === 'up' ? '\u25B2' : '\u25BC'}</span><b>${esc(t('dir.' + tr.dir))} ${fmtMoney(tr.amount)}</b><span class="tr-pl num"></span></div>
      <div class="tr-exp"><span class="tr-left num"></span><small class="tr-at num">${esc(fmtTime(tr.expTs * 1000))}</small></div>`;
    $q('#tlayer').appendChild(el);
    setTimeout(() => el.classList.remove('enter'), 700);
    return el;
  }
  function layout() {
    if (!TM.alive) return;
    TM.raf = requestAnimationFrame(layout);
    const ch = TM.chart, n = TM.bars.length;
    if (!ch || !TM.series || !n) return;
    const ts = ch.timeScale(), now = Clock.now(), last = TM.bars[n - 1], tfs = TM.tf.sec;
    const W = chartEl.clientWidth, H = chartEl.clientHeight;
    let psw = 56, tsh = 26;
    try { psw = ch.priceScale('right').width() || 56; tsh = ts.height() || 26; } catch (e) { /* noop */ }
    const plotW = W - psw, plotH = H - tsh;
    const xAt = tm => ts.logicalToCoordinate(n - 1 + (tm - last.t) / tfs);
    const yAt = p => TM.series.priceToCoordinate(p);
    // candle countdown
    const cdw = $q('#cdw'), xc = ts.logicalToCoordinate(n - 1), yc = yAt(last.c);
    if (xc == null || yc == null || xc > plotW - 40 || xc < 0) cdw.classList.remove('show');
    else {
      const left = last.t + tfs - now, spacing = ts.options().barSpacing || 9;
      cdw.style.transform = `translate(${(xc + spacing * 0.5 + 10).toFixed(1)}px, ${(yc - 30).toFixed(1)}px)`;
      cdw.classList.add('show');
      const txt = fmtClock(left), tn = $q('#cdw-t'); if (tn.textContent !== txt) tn.textContent = txt;
      $q('#cdw-ring').style.strokeDashoffset = (50.3 * (1 - clamp(1 - left / tfs, 0, 1))).toFixed(2);
    }
    // BUY / SELL hover tint
    const dh = $q('#dirhint');
    if (TM.hover && yc != null) {
      dh.className = 'dir-hint show ' + TM.hover;
      if (TM.hover === 'up') { dh.style.top = '0px'; dh.style.height = Math.max(0, yc) + 'px'; }
      else { dh.style.top = yc + 'px'; dh.style.height = Math.max(0, plotH - yc) + 'px'; }
      dh.style.width = plotW + 'px';
    } else dh.classList.remove('show');
    // end-of-history shade
    const he = $q('#histend'), x0 = ts.logicalToCoordinate(-0.5);
    if (x0 != null && x0 > 3) { he.style.width = Math.min(x0, plotW) + 'px'; he.style.height = plotH + 'px'; he.classList.add('show'); he.classList.toggle('compact', x0 < 270); }
    else he.classList.remove('show');
    // trades
    const layer = $q('#tlayer'); layer.style.width = plotW + 'px'; layer.style.height = plotH + 'px';
    const act = S.data.trades.filter(x => x.status === 'active' && x.asset === TM.asset.id);
    const ids = new Set(act.map(x => x.id));
    TM.tradeEls.forEach((el, id) => { if (!ids.has(id)) { el.remove(); TM.tradeEls.delete(id); } });
    act.forEach(tr => {
      let el = TM.tradeEls.get(tr.id);
      if (!el) { el = makeTradeEl(tr); TM.tradeEls.set(tr.id, el); }
      const xe = xAt(tr.entryTs), xx = xAt(tr.expTs), y = yAt(tr.entry);
      if (xe == null || xx == null || y == null) { el.style.visibility = 'hidden'; return; }
      el.style.visibility = 'visible';
      const line = el.children[0], vl = el.children[1], dot = el.children[2], tag = el.children[3], ex = el.children[4];
      line.style.cssText = `left:${xe}px;top:${y}px;width:${Math.max(0, xx - xe)}px`;
      vl.style.cssText = `left:${xx}px;height:${plotH}px`;
      dot.style.cssText = `left:${xe - 5}px;top:${y - 5}px`;
      const tw = 170, tl = clamp(xe + 10, 4, Math.max(4, plotW - tw - 6));
      tag.style.cssText = `left:${tl}px;top:${y < 46 ? y + 10 : y - 34}px`;
      ex.style.cssText = `left:${clamp(xx, 40, plotW - 6)}px`;
      const cur = Market.rnd(TM.asset, Market.priceAt(TM.asset, now)), winning = tr.dir === 'up' ? cur > tr.entry : cur < tr.entry;
      el.classList.toggle('winning', winning); el.classList.toggle('losing', !winning && cur !== tr.entry);
      const pl = tag.children[2], txt = (winning ? '\u2713 ' : cur === tr.entry ? '= ' : '\u2717 ') + fmtMoney(winning ? tr.amount * tr.payout / 100 : cur === tr.entry ? 0 : -tr.amount, { sign: true });
      if (pl.textContent !== txt) pl.textContent = txt;
      const lt = fmtClock(tr.expTs - now), ln = ex.children[0]; if (ln.textContent !== lt) ln.textContent = lt;
    });
    // result pops
    TM.pops = TM.pops.filter(p => {
      const age = (performance.now() - p.t0) / 1000;
      if (age > 3) { p.el.remove(); return false; }
      const x = xAt(p.tr.expTs), y = yAt(p.tr.exit);
      if (x == null || y == null) { p.el.style.visibility = 'hidden'; return true; }
      p.el.style.visibility = 'visible';
      p.el.style.transform = `translate(${clamp(x, 50, plotW - 50)}px, ${y - 20 - age * 14}px) translate(-50%,-100%)`;
      return true;
    });
  }

  /* ---------- side panels ---------- */
  function posCard(tr) {
    const a = ASSET_MAP[tr.asset];
    return `<div class="pos-card ${tr.dir}" data-tr="${tr.id}"><div class="pos-top"><b>${a.sym}<em class="chip chip-otc">OTC</em></b><span class="pill ${tr.dir}">${tr.dir === 'up' ? '\u25B2' : '\u25BC'} ${esc(t('dir.' + tr.dir))}</span></div>
      <div class="pos-grid"><div><small>${esc(t('tr.amount'))}</small><b class="num">${fmtMoney(tr.amount)}</b></div><div><small>${esc(t('tr.entry'))}</small><b class="num">${fmtPrice(a, tr.entry)}</b></div><div><small>${esc(t('tr.now'))}</small><b class="num" data-now></b></div><div><small>${esc(t('tr.potential'))}</small><b class="num" data-pl></b></div></div>
      <div class="pos-bar"><span data-bar></span></div><div class="pos-foot"><small><span>${esc(t('tr.openedFor'))} <b class="num" data-duration></b></span> · ${esc(t('tr.closesAt'))} <span class="num">${esc(fmtTime(tr.expTs * 1000))}</span></small><b class="num" data-left></b></div></div>`;
  }
  function renderPositions() {
    const act = S.data.trades.filter(x => x.status === 'active');
    $q('#pos-list').innerHTML = act.length ? act.map(posCard).join('') : emptyState('layers', 'tr.noPositions', 'tr.noPositionsText');
    const c = $q('#pos-count'); c.textContent = act.length; c.classList.toggle('on', act.length > 0);
    $q('#mobile-pos-count').textContent = act.length;
    refreshIcons(); updatePositionsLive();
  }
  function updatePositionsLive() {
    const now = Clock.now();
    $$('.pos-card', ctx.v).forEach(card => {
      const tr = S.data.trades.find(x => x.id === card.dataset.tr); if (!tr || tr.status !== 'active') return;
      const a = ASSET_MAP[tr.asset], cur = Market.rnd(a, Market.priceAt(a, now));
      const win = tr.dir === 'up' ? cur > tr.entry : cur < tr.entry, eq = cur === tr.entry;
      $('[data-now]', card).textContent = fmtPrice(a, cur);
      const pl = $('[data-pl]', card);
      pl.textContent = (win ? '\u2713 ' : eq ? '= ' : '\u2717 ') + fmtMoney(win ? tr.amount * tr.payout / 100 : eq ? 0 : -tr.amount, { sign: true });
      pl.className = 'num ' + (win ? 'pos' : eq ? '' : 'neg');
      $('[data-bar]', card).style.width = clamp((now - tr.entryTs) / (tr.expTs - tr.entryTs) * 100, 0, 100) + '%';
      $('[data-duration]', card).textContent = durLabel(Math.max(0, Math.floor(now - tr.entryTs)));
      $('[data-left]', card).textContent = fmtClock(tr.expTs - now);
    });
  }
  function histRow(tr) {
    const a = ASSET_MAP[tr.asset], act = tr.status === 'active';
    const res = act ? '…' : fmtMoney(tr.result, { sign: true });
    return `<div class="hist-row ${tr.status}"><div class="hr-top"><b>${a.sym}</b><span class="pill ${tr.dir}">${tr.dir === 'up' ? '\u25B2' : '\u25BC'} ${esc(t('dir.' + tr.dir))}</span><span class="status st-h-${tr.status}"><i class="dot"></i>${esc(t('hs.' + tr.status))}</span></div>
      <div class="hr-grid"><div><small>${esc(t('tr.entry'))}</small><b class="num">${fmtPrice(a, tr.entry)}</b></div><div><small>${esc(t('tr.exit'))}</small><b class="num">${tr.exit != null ? fmtPrice(a, tr.exit) : '—'}</b></div><div><small>${esc(t('tr.amount'))}</small><b class="num">${fmtMoney(tr.amount)}</b></div><div><small>${esc(t('tr.result'))}</small><b class="num ${tr.result > 0 ? 'pos' : tr.result < 0 ? 'neg' : ''}">${tr.status === 'won' ? '\u25B2 ' : tr.status === 'lost' ? '\u25BC ' : ''}${res}</b></div></div>
      <small class="hr-date">${esc(fmtDateTime((tr.closedTs || tr.entryTs * 1000)))}</small></div>`;
  }
  function renderHistory() {
    const f = TM.histFilter;
    const list = S.data.trades.filter(x => f === 'all' || (f === 'win' && x.status === 'won') || (f === 'loss' && x.status === 'lost') || (f === 'active' && x.status === 'active'));
    $q('#hist-list').innerHTML = list.length ? list.slice(0, 80).map(histRow).join('') : emptyState('history', 'tr.noHistory', 'tr.noHistoryText');
    $$('[data-act=tmHist]', ctx.v).forEach(b => b.classList.toggle('active', b.dataset.k === f));
    refreshIcons();
  }
  function setPanel(side, open) {
    TM.panel[side] = open;
    $q('#sw-' + side).classList.toggle('open', open);
    $$(`#sw-${side} .side-tab`, ctx.v).forEach(b => b.setAttribute('aria-expanded', open));
    if (open) { const other = side === 'left' ? 'right' : 'left'; if (isMobile() && TM.panel[other]) setPanel(other, false); if (side === 'left') renderPositions(); else renderHistory(); }
  }

  /* ---------- actions ---------- */
  function setAmount(v, silent) {
    TM.amount = v; if (!silent) $q('#amt').value = v; Settings.set('amount', isFinite(v) ? v : 10); refreshControls();
  }
  Actions.tmAsset = el => {
    const a = ASSET_MAP[el.dataset.id]; if (a === TM.asset) return;
    TM.asset = a; Settings.set('asset', a.id); TM.lastPx = null; paintHeader(); refreshControls(); reload(true);
  };
  Actions.tmTf = el => { const f = TIMEFRAMES.find(x => x.sec === +el.dataset.s); if (!f || f === TM.tf) return; TM.tf = f; Settings.set('tf', f.sec); paintHeader(); reload(true); };
  Actions.tmType = el => { if (TM.type === el.dataset.k) return; TM.type = el.dataset.k; Settings.set('chartType', TM.type); paintHeader(); reload(true); };
  Actions.tmExp = el => { TM.expiry = +el.dataset.s; Settings.set('expiry', TM.expiry); paintHeader(); refreshControls(); };
  Actions.tmSound = () => { Settings.set('sound', !Settings.d.sound); paintHeader(); if (Settings.d.sound) Sound.play('open'); };
  Actions.tmNow = () => { TM.chart.timeScale().scrollToRealTime(); };
  Actions.tmDrawTool = el => setDrawTool(el.dataset.tool);
  Actions.tmDrawClear = async () => {
    if (!TM.drawings.length) return;
    if (!await confirmDialog({ title: t('chart.clear'), text: t('chart.clearConfirm'), confirm: t('chart.clear'), danger: true })) return;
    TM.drawings = []; TM.drawDraft = null; saveDrawings(); renderDrawings();
  };
  Actions.tmAmt = el => { const cur = isFinite(TM.amount) ? TM.amount : 0, d = +el.dataset.d; setAmount(Math.max(CONFIG.minTrade, round2(cur + d * stepFor(d > 0 ? cur : Math.max(1, cur - 0.01))))); Sound.play('tap'); };
  Actions.tmPreset = el => { setAmount(+el.dataset.v); Sound.play('tap'); };
  Actions.tmMul = el => { const v = round2(Math.max(CONFIG.minTrade, (isFinite(TM.amount) ? TM.amount : 1) * +el.dataset.m)); setAmount(Math.min(v, CONFIG.maxTrade)); };
  Actions.tmMax = () => { const v = Math.floor(Math.min(accBal(), CONFIG.maxTrade) * 100) / 100; setAmount(v); };
  Actions.tmPanel = el => setPanel(el.dataset.p, !TM.panel[el.dataset.p]);
  Actions.tmHist = el => { TM.histFilter = el.dataset.k; renderHistory(); };
  Actions.tmTrade = async el => {
    const dir = el.dataset.dir;
    if (TM.placing) return;
    Sound.init();
    refreshControls();
    if (el.disabled) return;
    const al = $q('#tp-alert'); al.hidden = true;
    TM.placing = dir; refreshControls();
    try {
      const tr = await Demo.placeTrade({ asset: TM.asset.id, dir, amount: TM.amount, expSec: TM.expiry });
      Sound.play('open');
      TM.lastTrade = tr.id;
      const c = $q('#pos-count'); c.classList.remove('bump'); void c.offsetWidth; c.classList.add('bump');
      if (TM.panel.left) renderPositions();
      if (TM.panel.right) renderHistory();
    } catch (e) {
      al.innerHTML = icon('alert-triangle', 'ic-sm') + '<span>' + esc(errText(e)) + '</span>'; al.hidden = false; refreshIcons();
      toast({ type: 'error', title: errText(e) });
    }
    TM.placing = false; refreshControls();
  };

  /* ---------- wiring ---------- */
  const amtInput = $q('#amt');
  amtInput.addEventListener('input', () => {
    const raw = amtInput.value.replace(',', '.').replace(/[^0-9.]/g, '');
    const v = raw === '' ? NaN : parseFloat(raw);
    setAmount(isNaN(v) ? NaN : round2(v), true);
  });
  amtInput.addEventListener('blur', () => { if (isFinite(TM.amount)) amtInput.value = TM.amount; });
  amtInput.addEventListener('keydown', e => { if (e.key === 'Enter') amtInput.blur(); });
  const hoverOn = e => { const b = e.target.closest('.trade-btn'); if (b && !b.disabled) TM.hover = b.dataset.dir; };
  const hoverOff = e => { if (e.target.closest('.trade-btn')) TM.hover = null; };
  const touchEnd = () => setTimeout(() => { TM.hover = null; }, 500);
  const vl = [['mouseover', hoverOn], ['mouseout', hoverOff], ['focusin', hoverOn], ['focusout', hoverOff], ['touchstart', hoverOn], ['touchend', touchEnd]];
  vl.forEach(([ev, fn]) => ctx.v.addEventListener(ev, fn, { passive: true }));
  const onKey = e => { if (e.key === 'Escape') { setPanel('left', false); setPanel('right', false); } };
  document.addEventListener('keydown', onKey);

  ctx.on('trades', () => { if (TM.panel.left) renderPositions(); else { const n = S.data.trades.filter(x => x.status === 'active').length; $q('#pos-count').textContent = n; $q('#mobile-pos-count').textContent = n; $q('#pos-count').classList.toggle('on', n > 0); } if (TM.panel.right) renderHistory(); refreshControls(); });
  ctx.on('balance', () => refreshControls());
  ctx.on('settled', ({ trades, silent }) => {
    if (silent) return;
    trades.forEach(tr => {
      if (tr.asset !== TM.asset.id || tr.status === 'draw') return;
      const el = document.createElement('div');
      el.className = 'res-pop ' + (tr.status === 'won' ? 'won' : 'lost');
      el.textContent = (tr.status === 'won' ? '\u25B2 ' : '\u25BC ') + fmtMoney(tr.result, { sign: true });
      $q('#tlayer').appendChild(el); TM.pops.push({ el, tr, t0: performance.now() });
    });
  });
  let tcount = 0;
  ctx.on('tick', now => {
    liveUpdate(now);
    if (TM.panel.left) updatePositionsLive();
    if (++tcount % 4 === 0) { $q('#exp-at').textContent = t('tr.closesAt') + ' ' + fmtTime(Clock.nowMs() + TM.expiry * 1000); }
  });

  paintHeader(); drawToolHint('cursor'); amtInput.value = isFinite(TM.amount) ? TM.amount : ''; refreshControls();
  renderPositions(); updateLive();
  initChart();
  TM.raf = requestAnimationFrame(layout);
  await reload(false);
  paintLegend();

  return {
    destroy() {
      TM.alive = false; cancelAnimationFrame(TM.raf); cancelAnimationFrame(TM.drawRaf);
      document.removeEventListener('keydown', onKey);
      drawLayer.removeEventListener('pointerdown', onDrawingPointerDown);
      drawLayer.removeEventListener('pointermove', onDrawingPointerMove);
      drawLayer.removeEventListener('pointerup', onDrawingPointerUp);
      drawLayer.removeEventListener('pointercancel', onDrawingPointerUp);
      vl.forEach(([ev, fn]) => ctx.v.removeEventListener(ev, fn));
      if (TM.ro) TM.ro.disconnect();
      if (TM.chart) { try { TM.chart.remove(); } catch (e) { /* noop */ } TM.chart = null; }
    }
  };
};

/* =====================================================================
   11. BOOT, SESSION LIFECYCLE, GLOBAL EVENTS
   ===================================================================== */
function showScreen(name) {
  const splash = $('#splash');
  $('#auth').hidden = name !== 'auth';
  $('#app').hidden = name !== 'app';
  document.body.dataset.screen = name;
  if (name === 'splash') { splash.hidden = false; requestAnimationFrame(() => { if (document.body.dataset.screen === 'splash') splash.classList.remove('hide'); }); }
  else { splash.classList.add('hide'); setTimeout(() => { if (splash.classList.contains('hide')) splash.hidden = true; }, 420); }
  if (name === 'auth') mountCandles($('#auth'));
}

/* ---- ticker: trade settlement and live widgets ---- */
let tickTimer = 0, lastSec = 0;
function tick() {
  if (!S.user || !S.data) return;
  const now = Clock.now();
  settleDue(now, false);
  Bus.emit('tick', now);
  const sec = Math.floor(now);
  if (sec !== lastSec) { lastSec = sec; updateLive(); Bus.emit('tick1', now); }
}
function startTicker() { stopTicker(); tickTimer = setInterval(tick, 250); }
function stopTicker() { clearInterval(tickTimer); tickTimer = 0; }
document.addEventListener('visibilitychange', () => { if (!document.hidden) tick(); });

/* ---- trade feedback (sound + toasts) ---- */
Bus.on('settled', ({ trades, silent }) => {
  if (silent) {
    const n = trades.length;
    if (n) toast({ type: 'info', icon: 'history', title: t('tr.settledAway', { n }) });
    return;
  }
  const won = trades.some(x => x.status === 'won'), lost = trades.some(x => x.status === 'lost');
  Sound.play(won ? 'win' : lost ? 'lose' : 'tap');
  if (!Settings.d.notifResults) return;
  trades.forEach(tr => {
    const a = ASSET_MAP[tr.asset];
    if (tr.status === 'won') toast({ type: 'success', icon: 'trending-up', title: t('tr.toast.won', { amount: fmtMoney(tr.result, { sign: true }) }), text: `${a.sym} · ${t('dir.' + tr.dir)} · ${fmtMoney(tr.amount)}` });
    else if (tr.status === 'lost') toast({ type: 'warn', icon: 'trending-down', title: t('tr.toast.lost', { amount: fmtMoney(tr.result) }), text: `${a.sym} · ${t('dir.' + tr.dir)} · ${fmtMoney(tr.amount)}` });
    else toast({ type: 'info', icon: 'equal', title: t('tr.toast.draw'), text: `${a.sym} · ${fmtMoney(tr.amount)}` });
  });
});

/* ---- session lifecycle ---- */
async function onSignedIn(user) {
  S.user = { uid: user.uid, email: user.email, name: user.displayName };
  clearRetiredUserData(user.uid);
  S.data = loadData(user.uid);
  persistNow(); // write the terminal-only data shape and drop legacy feature state
  settleDue(Clock.now(), true);
  updateUserUi(); showScreen('app');
  I18N.apply(document); refreshIcons();
  updateBalanceUi();
  if (!location.hash || location.hash === '#') history.replaceState(null, '', '#/trade');
  Router.first = true;
  await renderRoute();
  startTicker();
}
function onSignedOut() {
  stopTicker();
  if (Router.ctx) Router.ctx.destroy();
  if (Router.inst && Router.inst.destroy) { try { Router.inst.destroy(); } catch (e) { /* noop */ } }
  Router.ctx = null; Router.inst = null; Router.first = true; Router.token++;
  persistNow();
  S.user = null; S.data = null;
  ModalStack.slice().forEach(m => m.close());
  $('#view').innerHTML = '';
  if (location.hash) history.replaceState(null, '', location.pathname);
  setLoading($('#google-btn'), false);
  const consent = $('#consent-checkbox'); if (consent) consent.checked = false;
  const google = $('#google-btn'); if (google) google.disabled = true;
  showScreen('auth');
}
function showAuthError(e) {
  const k = authErrorKey(e);
  if (k === 'authCancelled') return;
  const er = $('#auth-error');
  er.textContent = t('err.' + k, { host: location.hostname, code: (e && e.code) || '' });
  er.hidden = false;
}
async function startGoogleSignIn() {
  const btn = $('#google-btn'), er = $('#auth-error'), consent = $('#consent-checkbox');
  if (!consent || !consent.checked) { er.textContent = t('err.consent_required'); er.hidden = false; return; }
  er.hidden = true; setLoading(btn, true);
  try {
    if (!FB.ready) { await FB.init(); attachAuthListener(); }
    await FB.signInGoogle();
  } catch (e) { console.warn(e); showAuthError(e.code ? e : { code: 'auth/network-request-failed' }); }
  setLoading(btn, false); btn.disabled = !consent.checked;
}
let authAttached = false;
function attachAuthListener() {
  if (authAttached) return; authAttached = true;
  FB.m.getRedirectResult(FB.auth).catch(showAuthError);
  FB.m.onAuthStateChanged(FB.auth, async user => {
    try {
      if (user) { if (S.user && S.user.uid === user.uid) return; await onSignedIn(user); }
      else onSignedOut();
    } catch (e) { console.error(e); showScreen('auth'); showAuthError(e); }
  }, e => { console.error(e); showScreen('auth'); showAuthError(e); });
}

/* ---- language ---- */
document.addEventListener('pulse:lang', () => {
  updateLangUi(); I18N.apply(document);
  document.documentElement.lang = I18N.getLang();
  if (S.user) { updateUserUi(); updateBalanceUi(); renderRoute({ soft: true, noFocus: true }); }
  refreshIcons();
});

/* ---- connectivity ---- */
window.addEventListener('offline', () => toast({ type: 'warn', icon: 'wifi-off', title: t('err.network') }));
window.addEventListener('online', () => toast({ type: 'success', icon: 'wifi', title: t('net.restored') }));
window.addEventListener('error', e => { console.error(e.error || e.message); });
window.addEventListener('unhandledrejection', e => { console.error(e.reason); });

async function boot() {
  LS.del('pulse.consent'); // retired, never-read consent cache from the previous shell
  I18N.init();
  document.documentElement.lang = I18N.getLang();
  updateLangUi(); I18N.apply(document); mountCandles(document); refreshIcons();
  const consent = $('#consent-checkbox'), google = $('#google-btn');
  const syncConsent = () => { google.disabled = !consent.checked; if (consent.checked) $('#auth-error').hidden = true; };
  consent.addEventListener('change', syncConsent); syncConsent();
  google.addEventListener('click', startGoogleSignIn);
  showScreen('splash');
  try {
    await FB.init();
    attachAuthListener();
  } catch (e) {
    console.error('Firebase init failed', e);
    showScreen('auth');
    const er = $('#auth-error'); er.textContent = t('err.network'); er.hidden = false;
  }
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
