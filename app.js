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
  welcomeBonus: 0,
  historyCandles: 400,
  minTrade: 1,
  maxTrade: 5000,
  maxActiveTrades: 20,
  usernameRe: /^[A-Za-z0-9_]{3,16}$/
};

// Centralised tournament rules. Production: calculated and enforced by the trusted backend only.
const TOURNAMENT_CONFIG = {
  namePrefix: 'PULSE SPRINT',
  entryFee: 1,
  entryFees: [1, 10, 25],
  maxPlayers: 30,
  minPlayers: 3,
  durationSec: 900,
  startBalance: 1000,
  prizePoolPct: 100,
  registrationClosesSec: 120,
  distribution: [
    { min: 3, max: 4, shares: [100] },
    { min: 5, max: 9, shares: [70, 30] },
    { min: 10, max: 30, shares: [60, 25, 15] }
  ]
};
const TOURNAMENT_TIERS = [
  { fee: 1, key: 'starter', title: 'PULSE STARTER', theme: 'tier-starter' },
  { fee: 10, key: 'pro', title: 'PULSE PRO', theme: 'tier-pro' },
  { fee: 25, key: 'elite', title: 'PULSE ELITE', theme: 'tier-elite' }
];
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
const WITHDRAW_ASSETS = ['BTC', 'ETH', 'USDT', 'HMSTR', 'USDC', 'XRP', 'TRX', 'MNT', 'SOL', 'GRAM'];
const WITHDRAW_NETWORKS = {
  BTC: ['Bitcoin'], ETH: ['ETH ERC20'], USDT: ['TON', 'ETH ERC20', 'Tron TRC20', 'Mantle Network USDT0', 'BSC BEP20', 'Aptos'],
  HMSTR: ['TON'], USDC: ['ETH ERC20', 'BSC BEP20', 'Aptos'], XRP: ['XRP Ledger'], TRX: ['Tron TRC20'],
  MNT: ['Mantle Network USDT0'], SOL: ['Solana'], GRAM: ['TON']
};
const DEPOSIT_ADDRESS = 'TBnVp7kwu4FSysfvSg6FEM61ffJyWACUb4';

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

const ADMIN_EMAIL = 'theboyslikeit.ru@gmail.com';
const isAdminUser = () => !!(S.user && String(S.user.email || '').toLowerCase() === ADMIN_EMAIL);
const S = { user: null, profile: null, data: null };

function defaultData() {
  return {
    v: 2, balance: 0, bonusGranted: true, balLog: [], txs: [], trades: [], notifs: [],
    tour: { counter: 0, current: null, events: [], history: [] },
    withdrawals: [], deposits: [], draws: {}, prizeQueue: [], adminSeeded: false,
    rating: 1000, ach: {}, createdAt: Date.now(), tickets: []
  };
}
function loadData(u) {
  const d = LS.get('pulse.data.' + u, null);
  const out = d ? Object.assign(defaultData(), d) : defaultData();
  out.tour = Object.assign({ counter: 0, current: null, events: [], history: [] }, out.tour || {});
  out.withdrawals = Array.isArray(out.withdrawals) ? out.withdrawals : [];
  out.deposits = Array.isArray(out.deposits) ? out.deposits : [];
  out.draws = out.draws || {};
  return out;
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
   6. BACKEND (virtual-economy engine used while no production backend is configured)
   Every function below mirrors a trusted Cloud Function. In production the client NEVER
   decides balances, entry confirmations, prize pools, trade outcomes, or rankings.
   ===================================================================== */
const BOT_NAMES = ['Nova', 'Quanta', 'Vega', 'Orbit', 'Helix', 'Kairo', 'Zenith', 'Pixel', 'Rook', 'Echo', 'Atlas', 'Mirage', 'Cipher', 'Onyx', 'Drift', 'Falcon'];

function prizeShares(n) { const d = TC.distribution.find(x => n >= x.min && n <= x.max); return d ? d.shares : []; }
function prizePoolFor(n, fee = TC.entryFee) { return round2(n * fee); }
function prizeFor(n, rank, fee = TC.entryFee) { const s = prizeShares(n); return s[rank - 1] != null ? round2(prizePoolFor(n, fee) * s[rank - 1] / 100) : 0; }

const TStore = {
  cur() { return currentTournament(); },
  hist() { return S.data.tour.history; }
};
function makeTournament(ref, afterFinish, fee = TC.entryFee, tierIndex = 0) {
  const tr = S.data.tour; tr.counter++;
  const tier = TOURNAMENT_TIERS.find(x => x.fee === fee) || TOURNAMENT_TIERS[tierIndex] || TOURNAMENT_TIERS[0];
  return {
    id: 'S' + String(tr.counter).padStart(3, '0'), n: tr.counter, fee,
    name: `${tier.title} #${String(tr.counter).padStart(3, '0')}`,
    regOpenAt: afterFinish ? ref + 90 : ref - 1, startAt: null, endAt: null,
    joined: false, playerCount: 0, entries: [], bots: [], balance: null, restored: false,
    started: false, finished: false, soon: false, tier: tier.key
  };
}
function ensureTournamentSchedule() {
  if (!S.data || !S.data.tour) return;
  const tour = S.data.tour;
  if (!Array.isArray(tour.events)) tour.events = [];
  if (!tour.events.length && tour.current) {
    tour.current.fee = tour.current.fee || TC.entryFee;
    tour.current.playerCount = Number(tour.current.playerCount) || (tour.current.joined ? 1 : 0);
    tour.current.entries = Array.isArray(tour.current.entries) ? tour.current.entries : [];
    tour.events.push(tour.current);
  }
  const now = Clock.now();
  TOURNAMENT_TIERS.forEach((tier, i) => {
    if (!tour.events.some(x => Number(x.fee) === tier.fee && !x.finished)) tour.events.push(makeTournament(now, false, tier.fee, i));
  });
  tour.events = tour.events.filter((x, i, a) => a.findIndex(y => y.id === x.id) === i);
  tour.events.forEach(T => {
    if (!Number.isFinite(+T.fee)) T.fee = TC.entryFee;
    if (!Number.isFinite(+T.playerCount)) T.playerCount = T.joined ? 1 : 0;
    if (!Array.isArray(T.entries)) T.entries = [];
    if (!Array.isArray(T.bots)) T.bots = [];
    if (T.started && !T.endAt && T.startAt) T.endAt = T.startAt + TC.durationSec;
  });
  persist();
}
function tournamentById(id) {
  return (S.data && S.data.tour && S.data.tour.events || []).find(T => T.id === id) || null;
}
function currentTournament() {
  const events = S.data && S.data.tour && S.data.tour.events || [];
  const selected = tournamentById(Settings.d.tournamentId);
  if (selected && selected.joined && selected.started && !selected.finished) return selected;
  return events.find(T => T.joined && T.started && !T.finished) || events.find(T => T.joined && !T.finished) || events.find(T => !T.finished) || events[0] || null;
}
function tStatus(T, now = Clock.now()) {
  if (!T) return 'registration';
  if (T.finished) return 'completed';
  if (T.started) return now >= T.endAt ? 'completed' : 'live';
  if (!T.startAt) return now < Number(T.regOpenAt || 0) ? 'upcoming' : 'registration';
  if (now >= T.startAt) return tCount(T) >= TC.minPlayers ? 'upcoming' : 'closed';
  if (now >= T.startAt - TC.registrationClosesSec) return 'closed';
  if (now < T.regOpenAt) return 'upcoming';
  return 'registration';
}
const tCategory = st => (st === 'closed' ? 'upcoming' : st);
function tCount(T) {
  return Math.max(Number(T.playerCount) || 0, Array.isArray(T.entries) ? T.entries.length : 0, T.joined ? 1 : 0);
}
function canLeaveTournament(T, now = Clock.now()) {
  return !!(T && T.joined && !T.started && (!T.startAt || T.startAt - now > TC.registrationClosesSec));
}
function botEquity(T, b, now) {
  const p = clamp((now - T.startAt) / TC.durationSec, 0, 1);
  const eq = TC.startBalance * (1 + b.fin / 100 * p + b.amp * Math.sin(p * b.freq + b.phase) * Math.sin(Math.PI * p));
  return round2(Math.max(5, eq));
}
function standings(T, now = Clock.now()) {
  const rows = (Array.isArray(T.entries) ? T.entries : []).filter(x => x && !x.bot).map(x => ({ id: x.id, name: x.name, bot: false, equity: x.me ? T.balance : Number(x.equity) || TC.startBalance, me: !!x.me }));
  if (T.joined && !rows.some(r => r.me)) rows.push({ id: 'me', name: S.profile.username, bot: false, equity: T.balance == null ? TC.startBalance : T.balance, me: true });
  rows.sort((a, b) => b.equity - a.equity);
  rows.forEach((r, i) => { r.rank = i + 1; });
  return rows;
}
function startTournament(T) {
  if (tCount(T) < TC.minPlayers || !T.startAt) return false;
  T.bots = []; // bots are never inserted into real tournaments
  if (T.joined) T.balance = TC.startBalance;
  T.started = true;
  if (!T.endAt) T.endAt = T.startAt + TC.durationSec;
  return true;
}
function finalizeTournament(T) {
  if (!T.joined || !T.endAt) { T.finished = true; return; }
  settleDue(T.endAt + 1, true);
  const rows = standings(T, T.endAt), n = tCount(T);
  if (rows.length < TC.minPlayers) return; // a real server supplies the authoritative complete field
  rows.forEach(r => { r.prize = prizeFor(n, r.rank, T.fee); });
  const me = rows.find(r => r.me);
  if (!me) return;
  const res = {
    id: T.id, name: T.name, startAt: T.startAt, endAt: T.endAt, players: n, fee: T.fee, pool: prizePoolFor(n, T.fee), joined: true,
    ranking: rows.map(r => ({ id: r.id, name: r.name, bot: false, me: !!r.me, equity: r.equity, rank: r.rank, prize: r.prize })),
    my: { rank: me.rank, equity: me.equity, ret: (me.equity - TC.startBalance) / TC.startBalance * 100, prize: me.prize }
  };
  const prevRank = myBoardRank();
  S.data.rating += ratingDelta(me.rank, n);
  if (me.prize > 0) {
    S.data.prizeQueue = Array.isArray(S.data.prizeQueue) ? S.data.prizeQueue : [];
    S.data.prizeQueue.push({ id: uid('pay'), tournamentId: T.id, name: T.name, rank: me.rank, amount: me.prize, dueAt: Date.now() + 120000, paid: false });
    notify('rewardPending', { amount: fmtMoney(me.prize), name: T.name });
  }
  T.finished = true;
  S.data.tour.history.unshift(res);
  if (S.data.tour.history.length > 60) S.data.tour.history.length = 60;
  notify('completed', { name: T.name, rank: me.rank, total: n });
  const newRank = myBoardRank();
  if (prevRank && newRank && newRank < prevRank) notify('rank', { rank: newRank });
  const ix = S.data.tour.events.findIndex(x => x.id === T.id);
  if (ix >= 0) S.data.tour.events[ix] = makeTournament(Math.max(T.endAt, Clock.now()), true, T.fee, TOURNAMENT_TIERS.findIndex(x => x.fee === T.fee));
  checkAchievements();
  persist();
  Bus.emit('tournaments');
  Bus.emit('tournamentDone', res);
}
function processPrizeQueue(now = Date.now()) {
  const q = S.data && S.data.prizeQueue;
  if (!Array.isArray(q)) return;
  let changed = false;
  q.forEach(item => {
    if (item.paid || item.dueAt > now) return;
    item.paid = true; changed = true;
    setBalance(S.data.balance + item.amount);
    addTx({ type: 'reward', amount: item.amount, desc: 'tx.reward', params: { name: item.name, rank: item.rank } });
    notify('reward', { amount: fmtMoney(item.amount), name: item.name });
  });
  if (changed) persist();
}
function ratingDelta(rank, n) { return Math.round(((n - rank) / Math.max(1, n - 1) - 0.5) * 60); }
function pointsFor(rank, n, prize) { return Math.round((n - rank) / Math.max(1, n - 1) * 100) + (prize > 0 ? 20 : 0) + (rank === 1 ? 30 : 0); }

function tournamentTick(now) {
  if (!S.data || !S.data.tour) return;
  let changed = false;
  S.data.tour.events.forEach(T => {
    if (T.finished) return;
    const count = tCount(T);
    if (!T.started && count >= TC.minPlayers && !T.startAt) {
      T.startAt = now + 180;
      T.endAt = T.startAt + TC.durationSec;
      T.soon = false;
      changed = true;
    }
    if (!T.started && T.startAt && count < TC.minPlayers && now < T.startAt - TC.registrationClosesSec) {
      T.startAt = null; T.endAt = null; T.soon = false; changed = true;
    }
    if (T.joined && !T.soon && !T.started && T.startAt && T.startAt - now <= 60 && T.startAt > now) {
      T.soon = true;
      if (Settings.d.notifTournaments) notify('soon', { name: T.name });
      changed = true;
    }
    if (!T.started && T.startAt && now >= T.startAt && count >= TC.minPlayers) {
      startTournament(T); changed = true;
    }
    if (T.joined && T.started && !T.finished && now >= T.endAt) finalizeTournament(T);
  });
  processPrizeQueue(Date.now());
  if (changed) { persist(); Bus.emit('tournaments'); }
}

function tradesOf(f) { return S.data.trades.filter(f); }
function creditTrade(tr, v) {
  if (tr.account === 'tournament') { const T = tournamentById(tr.tid); if (T && T.joined) T.balance = round2((T.balance || 0) + v); }
  else setBalance(S.data.balance + v);
}
function settleDue(now, silent) {
  const due = S.data.trades.filter(x => x.status === 'active' && x.expTs <= now);
  if (!due.length) return;
  due.forEach(tr => {
    const a = ASSET_MAP[tr.asset];
    tr.exit = Market.rnd(a, Market.priceAt(a, tr.expTs));
    tr.closedTs = tr.expTs * 1000;
    if (tr.exit === tr.entry) { tr.status = 'draw'; tr.result = 0; creditTrade(tr, tr.amount); }
    else if (tr.dir === 'up' ? tr.exit > tr.entry : tr.exit < tr.entry) {
      tr.status = 'won'; tr.result = round2(tr.amount * tr.payout / 100); creditTrade(tr, round2(tr.amount + tr.result));
    } else { tr.status = 'lost'; tr.result = -tr.amount; }
    if (tr.account === 'main' && tr.status !== 'draw') addTx({ type: 'trade', amount: tr.result, ts: tr.closedTs, desc: 'tx.trade', params: { asset: a.sym, dir: tr.dir } });
  });
  persist();
  Bus.emit('trades');
  Bus.emit('settled', { trades: due, silent: !!silent });
  checkAchievements();
}

/* ---- statistics, leaderboard, achievements ---- */
function computeStats() {
  const h = S.data.tour.history, total = h.length;
  const wins = h.filter(x => x.my.rank === 1).length;
  const best = total ? Math.min(...h.map(x => x.my.rank)) : null;
  const closed = S.data.trades.filter(x => x.status !== 'active');
  const won = closed.filter(x => x.status === 'won').length, lost = closed.filter(x => x.status === 'lost').length;
  const decided = won + lost;
  const pnl = round2(closed.reduce((s, x) => s + x.result, 0));
  const volume = round2(closed.reduce((s, x) => s + x.amount, 0));
  const bestTrade = closed.reduce((m, x) => Math.max(m, x.result), 0);
  const byAsset = {};
  closed.forEach(x => { const o = byAsset[x.asset] = byAsset[x.asset] || { n: 0, won: 0, pnl: 0 }; o.n++; if (x.status === 'won') o.won++; o.pnl += x.result; });
  return {
    total, wins, losses: total - wins, winRate: total ? wins / total * 100 : 0, best,
    rating: total ? S.data.rating : null, rank: total ? myBoardRank() : null,
    trades: closed.length, won, lost, tradeWinRate: decided ? won / decided * 100 : 0, pnl, volume, bestTrade, byAsset,
    points: h.reduce((s, x) => s + pointsFor(x.my.rank, x.players, x.my.prize), 0)
  };
}
function leaderboardRows(period) {
  const now = Date.now();
  const lim = { day: 86400e3, week: 7 * 86400e3, month: 30 * 86400e3, all: Infinity }[period] || Infinity;
  const map = new Map();
  S.data.tour.history.forEach(res => {
    res.ranking.forEach(r => {
      const key = r.me ? 'me' : 'bot:' + r.name;
      const o = map.get(key) || { key, name: r.me ? S.profile.username : r.name, bot: r.bot, me: !!r.me, rating: 1000, wins: 0, played: 0, points: 0 };
      o.rating += ratingDelta(r.rank, res.players);
      if (now - res.endAt * 1000 <= lim) {
        o.played++; if (r.rank === 1) o.wins++;
        o.points += pointsFor(r.rank, res.players, r.prize);
      }
      map.set(key, o);
    });
  });
  if (!map.has('me')) map.set('me', { key: 'me', name: S.profile.username, bot: false, me: true, rating: 1000, wins: 0, played: 0, points: 0 });
  const rows = Array.from(map.values()).filter(r => r.me || r.played > 0);
  rows.sort((a, b) => b.points - a.points || b.rating - a.rating || (a.me ? -1 : 1));
  rows.forEach((r, i) => { r.rank = i + 1; r.winRate = r.played ? r.wins / r.played * 100 : 0; });
  return rows;
}
function myBoardRank() { const r = leaderboardRows('all').find(x => x.me); return r ? r.rank : null; }

const ACHIEVEMENTS = [
  { id: 'first_win', icon: 'trophy', max: 1, val: (s) => s.wins },
  { id: 'rising', icon: 'trending-up', max: 30, val: (s) => (s.total ? S.data.rating - 1000 : 0) },
  { id: 'ten', icon: 'layers', max: 10, val: (s) => s.total },
  { id: 'top10', icon: 'medal', max: 1, val: () => (S.data.tour.history.some(x => x.players >= 10 && x.my.rank <= 10) ? 1 : 0) },
  { id: 'perfect', icon: 'sparkles', max: 1, val: () => (S.data.tour.history.some(x => { const tt = S.data.trades.filter(y => y.tid === x.id && y.status !== 'active'); return tt.length >= 3 && tt.every(y => y.status === 'won'); }) ? 1 : 0) },
  { id: 'consistent', icon: 'activity', max: 10, val: (s) => (s.tradeWinRate >= 55 ? s.won : 0) }
];
function checkAchievements() {
  if (!S.data) return;
  const s = computeStats();
  ACHIEVEMENTS.forEach(a => {
    if (!S.data.ach[a.id] && a.val(s) >= a.max) {
      S.data.ach[a.id] = Date.now();
      notify('achievement', { name: t('ach.' + a.id + '.name') });
    }
  });
}

/* ---- demo "server" functions ---- */
const Demo = {
  async getUserProfile() { await sleep(120); return { profile: S.profile, stats: computeStats(), playerId: playerId(S.user.uid) }; },
  async getDashboard() {
    await sleep(160); ensureTournamentSchedule();
    return { tournament: currentTournament(), stats: computeStats(), leaders: leaderboardRows('all').filter(r => r.played > 0 || r.me).slice(0, 5), recent: S.data.tour.history.slice(0, 4) };
  },
  async getTournaments() { await sleep(160); ensureTournamentSchedule(); return { current: currentTournament(), events: S.data.tour.events, history: S.data.tour.history }; },
  async getTournamentDetails({ id }) {
    await sleep(140);
    const cur = tournamentById(id);
    if (cur) return { t: cur, done: false };
    const h = S.data.tour.history.find(x => x.id === id);
    if (h) return { t: h, done: true };
    throw new ApiError('not_found');
  },
  async joinTournament({ id }) {
    await sleep(350);
    const T = tournamentById(id);
    if (!T) throw new ApiError('not_found');
    const st = tStatus(T), fee = Number(T.fee) || TC.entryFee;
    if (T.joined) throw new ApiError('already_joined');
    if (st === 'live' || st === 'completed' || st === 'closed') throw new ApiError('registration_closed');
    if (st === 'upcoming') throw new ApiError('registration_not_open');
    if (tCount(T) >= TC.maxPlayers) throw new ApiError('tournament_full');
    if (S.data.balance < fee) throw new ApiError('insufficient');
    setBalance(S.data.balance - fee);
    addTx({ type: 'entry', amount: -fee, desc: 'tx.entry', params: { name: T.name } });
    T.joined = true; T.joinTs = Date.now(); T.playerCount = Math.min(TC.maxPlayers, (Number(T.playerCount) || 0) + 1);
    T.balance = TC.startBalance; T.restored = false;
    T.entries = Array.isArray(T.entries) ? T.entries.filter(x => x.id !== 'me') : [];
    T.entries.push({ id: 'me', name: S.profile.username, me: true, bot: false, equity: TC.startBalance });
    Settings.set('tournamentId', T.id);
    notify('joined', { name: T.name });
    persist(); Bus.emit('tournaments');
    return T;
  },
  async leaveTournament({ id }) {
    await sleep(250);
    const T = tournamentById(id);
    if (!T || !T.joined) throw new ApiError('not_found');
    if (!canLeaveTournament(T)) throw new ApiError('registration_closed');
    T.joined = false;
    T.playerCount = Math.max(0, tCount(T) - 1);
    T.entries = (T.entries || []).filter(x => x.id !== 'me');
    if (T.startAt && T.playerCount < TC.minPlayers) { T.startAt = null; T.endAt = null; T.soon = false; }
    setBalance(S.data.balance + (Number(T.fee) || TC.entryFee));
    addTx({ type: 'refund', amount: Number(T.fee) || TC.entryFee, desc: 'tx.refund', params: { name: T.name } });
    notify('refund', { name: T.name });
    if (Settings.d.tournamentId === T.id) Settings.set('tournamentId', '');
    persist(); Bus.emit('tournaments');
    return T;
  },
  async restoreTournamentBalance({ id }) {
    const T = tournamentById(id);
    if (!T || !T.joined || !T.started || T.finished || T.balance > 0 || T.restored) throw new ApiError('restore_unavailable');
    if (S.data.balance < 1) throw new ApiError('insufficient');
    setBalance(S.data.balance - 1);
    addTx({ type: 'restore', amount: -1, desc: 'tx.restore', params: { name: T.name } });
    T.balance = TC.startBalance; T.restored = true;
    persist(); Bus.emit('tournaments');
    return T;
  },
  async getMarketData({ asset, lv, count }) {
    const a = ASSET_MAP[asset];
    return { bars: Market.bars(a, lv, Clock.now(), count || CONFIG.historyCandles) };
  },
  async placeTrade({ asset, dir, amount, expSec, account }) {
    await sleep(320 + Math.random() * 260);
    const a = ASSET_MAP[asset];
    if (!a) throw new ApiError('invalid_asset');
    amount = round2(Number(amount));
    if (!(amount >= CONFIG.minTrade) || amount > CONFIG.maxTrade) throw new ApiError('invalid_amount');
    if (dir !== 'up' && dir !== 'down') throw new ApiError('generic');
    if (!EXPIRIES.includes(expSec)) throw new ApiError('invalid_expiry');
    if (S.data.trades.filter(x => x.status === 'active').length >= CONFIG.maxActiveTrades) throw new ApiError('too_many_trades');
    const now = Clock.now();
    let T = null;
    if (account === 'tournament') {
      T = currentTournament();
      if (!T || !T.joined || tStatus(T, now) !== 'live') throw new ApiError('tournament_not_live');
      if (now + expSec > T.endAt - 0.5) throw new ApiError('expiry_after_end');
      if (amount > T.balance) throw new ApiError('insufficient');
    } else if (amount > S.data.balance) throw new ApiError('insufficient');
    const trade = {
      id: uid('tr'), asset, dir, amount, entry: Market.rnd(a, Market.priceAt(a, now)), entryTs: now, expTs: now + expSec,
      payout: payoutOf(a), account: account === 'tournament' ? 'tournament' : 'main', tid: T ? T.id : null, status: 'active', exit: null, result: 0
    };
    if (T) T.balance = round2(T.balance - amount); else setBalance(S.data.balance - amount);
    S.data.trades.unshift(trade);
    if (S.data.trades.length > 500) S.data.trades.length = 500;
    persist(); Bus.emit('trades');
    return trade;
  },
  async getActiveTrades() { return S.data.trades.filter(x => x.status === 'active'); },
  async getTradeHistory() { return S.data.trades.filter(x => x.status !== 'active'); },
  async getLeaderboard({ period }) { await sleep(140); return { rows: leaderboardRows(period) }; },
  async getWallet() { await sleep(140); return { balance: S.data.balance, txs: S.data.txs, log: S.data.balLog, withdrawals: S.data.withdrawals || [], deposits: S.data.deposits || [], pending: S.data.trades.filter(x => x.status === 'active' && x.account === 'main') }; },
  async getNotifications() { await sleep(100); return { items: S.data.notifs }; },
  async submitTicket({ subject, message }) {
    await sleep(700);
    const id = 'SUP-' + Date.now().toString(36).toUpperCase().slice(-6);
    S.data.tickets.unshift({ id, subject, message, ts: Date.now() });
    persist();
    return { id };
  },
  async adminFindUser() { if (!isAdminUser()) throw new ApiError('admin_required'); throw new ApiError('admin_backend_required'); },
  async adminSetBalance() { if (!isAdminUser()) throw new ApiError('admin_required'); throw new ApiError('admin_backend_required'); },
  async adminSetBlocked() { if (!isAdminUser()) throw new ApiError('admin_required'); throw new ApiError('admin_backend_required'); },
  async adminGetWithdrawals() { if (!isAdminUser()) throw new ApiError('admin_required'); throw new ApiError('admin_backend_required'); },
  async adminProcessWithdrawal() { if (!isAdminUser()) throw new ApiError('admin_required'); throw new ApiError('admin_backend_required'); },
  async adminRejectWithdrawal() { if (!isAdminUser()) throw new ApiError('admin_required'); throw new ApiError('admin_backend_required'); },
  async createWithdrawal({ amount }) {
    if (!(Number(amount) >= 10)) throw new ApiError('minimum_withdrawal');
    throw new ApiError('backend_required');
  },
  async createDepositRequest({ amount }) {
    if (!(Number(amount) > 0)) throw new ApiError('invalid_amount');
    throw new ApiError('backend_required');
  },
  async revokeAllSessions() { throw new ApiError('session_revoke_backend_required'); }
};

/* =====================================================================
   7. API CLIENT — single gateway used by every screen.
   demo: runs the local engine above · production: POST to Cloud Functions with the Firebase ID token.
   ===================================================================== */
async function remoteCall(name, payload) {
  let token;
  try { token = await FB.token(); } catch (e) { throw new ApiError('session_expired'); }
  let res;
  try {
    res = await fetch(`${CONFIG.apiBase}/${name}`, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token }, body: JSON.stringify(payload || {}) });
  } catch (e) { throw new ApiError('network'); }
  if (res.status === 401) throw new ApiError('session_expired');
  if (res.status >= 500) throw new ApiError('server_unavailable');
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new ApiError(body.code || 'generic', body.extra);
  if (body.serverTime) Clock.offset = body.serverTime - Date.now();
  return body;
}
const Api = {
  mode: CONFIG.apiBase ? 'production' : 'demo',
  call(name, payload) { return CONFIG.apiBase ? remoteCall(name, payload) : Demo[name](payload || {}); }
};
['getUserProfile', 'getDashboard', 'getTournaments', 'getTournamentDetails', 'joinTournament', 'leaveTournament', 'getMarketData', 'placeTrade',
  'getActiveTrades', 'getTradeHistory', 'getLeaderboard', 'getWallet', 'getNotifications', 'submitTicket', 'restoreTournamentBalance',
  'adminFindUser', 'adminSetBalance', 'adminSetBlocked', 'adminGetWithdrawals', 'adminProcessWithdrawal', 'adminRejectWithdrawal',
  'createWithdrawal', 'createDepositRequest', 'revokeAllSessions'].forEach(n => { Api[n] = p => Api.call(n, p); });

/* =====================================================================
   8. FIREBASE AUTH (Google) + FIRESTORE PROFILE (public nickname & avatar)
   ===================================================================== */
const FB = {
  ready: false, m: {}, app: null, auth: null, db: null,
  async init() {
    const base = `https://www.gstatic.com/firebasejs/${CONFIG.firebaseSdk}/`;
    const [a, au, fs] = await Promise.all([import(base + 'firebase-app.js'), import(base + 'firebase-auth.js'), import(base + 'firebase-firestore.js')]);
    this.m = Object.assign({}, a, au, fs);
    this.app = a.initializeApp(CONFIG.firebase);
    this.auth = au.getAuth(this.app);
    this.db = fs.getFirestore(this.app);
    this.ready = true;
  },
  async signInGoogle() {
    const m = this.m, p = new m.GoogleAuthProvider();
    p.setCustomParameters({ prompt: 'select_account' });
    try { await m.signInWithPopup(this.auth, p); }
    catch (e) {
      if (e.code === 'auth/popup-blocked' || e.code === 'auth/operation-not-supported-in-this-environment') await m.signInWithRedirect(this.auth, p);
      else throw e;
    }
  },
  signOut() { return this.m.signOut(this.auth); },
  async token(force) { const u = this.auth && this.auth.currentUser; if (!u) throw new ApiError('session_expired'); return u.getIdToken(!!force); },
  async loadProfile(uidv) { const m = this.m; const s = await m.getDoc(m.doc(this.db, 'users', uidv)); return s.exists() ? s.data() : null; },
  async claimInitial(uidv, name) {
    const m = this.m, b = m.writeBatch(this.db);
    b.set(m.doc(this.db, 'usernames', name.toLowerCase()), { uid: uidv, createdAt: m.serverTimestamp() });
    b.set(m.doc(this.db, 'users', uidv), { username: name, createdAt: m.serverTimestamp(), updatedAt: m.serverTimestamp() });
    await b.commit();
  },
  async changeUsername(uidv, next, prev) {
    const m = this.m;
    const ex = await m.getDoc(m.doc(this.db, 'usernames', next.toLowerCase()));
    if (ex.exists() && ex.data().uid !== uidv) throw new ApiError('username_taken');
    const b = m.writeBatch(this.db);
    if (prev && prev.toLowerCase() !== next.toLowerCase()) b.delete(m.doc(this.db, 'usernames', prev.toLowerCase()));
    if (!ex.exists()) b.set(m.doc(this.db, 'usernames', next.toLowerCase()), { uid: uidv, createdAt: m.serverTimestamp() });
    b.update(m.doc(this.db, 'users', uidv), { username: next, updatedAt: m.serverTimestamp() });
    try { await b.commit(); }
    catch (e) { if (e.code === 'permission-denied') throw new ApiError('username_taken'); throw e; }
  },
  async saveAvatar(uidv, data) {
    const m = this.m;
    await m.updateDoc(m.doc(this.db, 'users', uidv), { avatar: data, updatedAt: m.serverTimestamp() });
  },
  async ensureSupportChat(uidv) {
    const m = this.m, ref = m.doc(this.db, 'supportChats', uidv);
    await m.setDoc(ref, { uid: uidv, email: S.user.email || '', username: S.profile.username || '', lastTs: Date.now(), updatedAt: m.serverTimestamp() }, { merge: true });
  },
  watchChat(uidv, next, error) {
    const m = this.m, q = m.query(m.collection(this.db, 'supportChats', uidv, 'messages'), m.orderBy('ts', 'asc'));
    return m.onSnapshot(q, snap => next(snap.docs.map(d => Object.assign({ id: d.id }, d.data()))), error);
  },
  watchSupportInbox(next, error) {
    const m = this.m, q = m.query(m.collection(this.db, 'supportChats'), m.orderBy('lastTs', 'desc'));
    return m.onSnapshot(q, snap => next(snap.docs.map(d => Object.assign({ id: d.id }, d.data()))), error);
  },
  async sendChatMessage(uidv, text, replyTo, company) {
    const m = this.m, ts = Date.now();
    await m.addDoc(m.collection(this.db, 'supportChats', uidv, 'messages'), {
      uid: uidv, sender: company ? 'company' : 'user', text: String(text).slice(0, 2000),
      replyTo: replyTo || null, reactions: {}, ts, createdAt: m.serverTimestamp()
    });
    const parent = { uid: uidv, lastTs: ts, lastMessage: String(text).slice(0, 180), updatedAt: m.serverTimestamp() };
    if (!company) { parent.email = S.user.email || ''; parent.username = S.profile.username || ''; }
    await m.setDoc(m.doc(this.db, 'supportChats', uidv), parent, { merge: true });
  },
  async reactToChatMessage(uidv, messageId, userId, emoji) {
    const m = this.m, ref = m.doc(this.db, 'supportChats', uidv, 'messages', messageId), snap = await m.getDoc(ref);
    if (!snap.exists()) return;
    const reactions = Object.assign({}, snap.data().reactions || {});
    if (reactions[userId] === emoji) delete reactions[userId]; else reactions[userId] = emoji;
    await m.updateDoc(ref, { reactions });
  }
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

function sanitizeName(s) {
  let n = String(s || '').normalize('NFKD').replace(/[^A-Za-z0-9_]/g, '');
  if (n.length < 3) n = 'Player' + n;
  return n.slice(0, 12);
}
async function ensureProfile(user) {
  const cacheKey = 'pulse.profile.' + user.uid;
  const cached = LS.get(cacheKey, null);
  S.profile = cached || { username: null, avatar: null, local: false };
  const save = () => LS.set(cacheKey, S.profile);
  try {
    const remote = await FB.loadProfile(user.uid);
    if (remote) {
      S.profile = { username: remote.username, avatar: remote.avatar || null, local: false };
    } else {
      let name = S.profile.username || sanitizeName((user.displayName || (user.email || '').split('@')[0] || ''));
      let ok = false;
      for (let i = 0; i < 6 && !ok; i++) {
        const cand = i === 0 ? name : (name.slice(0, 11) + '_' + Math.floor(1000 + Math.random() * 9000));
        try { await FB.claimInitial(user.uid, cand); name = cand; ok = true; } catch (e) { if (e.code !== 'permission-denied') throw e; }
      }
      S.profile = { username: name, avatar: S.profile.avatar || null, local: !ok };
    }
  } catch (e) {
    console.warn('Firestore profile unavailable, using local profile', e);
    if (!S.profile.username) S.profile.username = sanitizeName(user.displayName || (user.email || '').split('@')[0]) + Math.floor(100 + Math.random() * 900);
    S.profile.local = true;
  }
  save();
}
function saveLocalProfile() { LS.set('pulse.profile.' + S.user.uid, S.profile); }

/* Create a compact square avatar from the user-adjustable crop selection. */
function avatarFromCrop(img, crop) {
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const ctx = c.getContext('2d');
  const scale = crop.scale, side = crop.size / scale;
  const sx = clamp(-crop.left / scale, 0, Math.max(0, img.naturalWidth - side));
  const sy = clamp(-crop.top / scale, 0, Math.max(0, img.naturalHeight - side));
  ctx.drawImage(img, sx, sy, side, side, 0, 0, 256, 256);
  let quality = 0.86, out = c.toDataURL('image/jpeg', quality);
  while (out.length > 60000 && quality > 0.3) { quality -= 0.08; out = c.toDataURL('image/jpeg', quality); }
  return out;
}
function processAvatar(file) {
  return new Promise((resolve, reject) => {
    if (!file || !/^image\/(png|jpe?g|webp|gif)$/.test(file.type)) return reject(new ApiError('avatar_type'));
    if (file.size > 8 * 1024 * 1024) return reject(new ApiError('avatar_size'));
    const url = URL.createObjectURL(file), img = new Image();
    img.onload = () => {
      const size = 220, scale = Math.max(size / img.naturalWidth, size / img.naturalHeight);
      const crop = { size, scale, left: (size - img.naturalWidth * scale) / 2, top: (size - img.naturalHeight * scale) / 2 };
      const out = avatarFromCrop(img, crop); URL.revokeObjectURL(url); resolve(out);
    };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new ApiError('avatar_type')); };
    img.src = url;
  });
}

/* =====================================================================
   9. UI HELPERS
   ===================================================================== */
function avatarHtml(name, src, size = 'md') {
  return `<span class="avatar avatar-${size} av-${hashStr(name || '?') % 5}">${src ? `<img src="${esc(src)}" alt="">` : esc((name || '?').slice(0, 2).toUpperCase())}</span>`;
}
function setAvatar(el, name, src) {
  if (!el) return;
  el.className = el.className.replace(/\bav-\d\b/g, '').trim() + ' av-' + (hashStr(name || '?') % 5);
  el.innerHTML = src ? `<img src="${esc(src)}" alt="">` : esc((name || '?').slice(0, 2).toUpperCase());
}
function statusBadge(st) { return `<span class="status st-${st}"><i class="dot"></i>${esc(t('status.' + st))}</span>`; }
function emptyState(ic, titleKey, textKey, action = '') {
  return `<div class="empty"><span class="empty-ic">${icon(ic)}</span><b>${esc(t(titleKey))}</b>${textKey ? `<p>${esc(t(textKey))}</p>` : ''}${action}</div>`;
}
function errorState(e, retry = true) {
  return `<div class="empty empty-error"><span class="empty-ic">${icon('wifi-off')}</span><b>${esc(errText(e))}</b>${retry ? `<button class="btn btn-secondary btn-sm" data-act="retry">${icon('refresh-cw', 'ic-sm')}<span>${esc(t('common.retry'))}</span></button>` : ''}</div>`;
}
const skel = (n = 3, h = 84) => Array.from({ length: n }, () => `<div class="skeleton" style="height:${h}px"></div>`).join('');
function setLoading(btn, on) {
  if (!btn) return;
  btn.classList.toggle('is-loading', on); btn.disabled = on; btn.setAttribute('aria-busy', on ? 'true' : 'false');
}
function cdHtml(ts, big) {
  return `<div class="cd ${big ? 'cd-lg' : ''}" data-cd="${ts}"><span><b data-u="h">00</b><i>${esc(t('u.h'))}</i></span><span class="cd-sep">:</span><span><b data-u="m">00</b><i>${esc(t('u.m'))}</i></span><span class="cd-sep">:</span><span><b data-u="s">00</b><i>${esc(t('u.s'))}</i></span></div>`;
}
function updateLive() {
  const now = Clock.now();
  $$('[data-cd]').forEach(el => {
    const d = Math.max(0, Math.ceil(+el.dataset.cd - now));
    const h = pad(Math.floor(d / 3600)), m = pad(Math.floor(d % 3600 / 60)), s = pad(d % 60);
    const set = (u, v) => { const n = el.querySelector(`[data-u="${u}"]`); if (n && n.textContent !== v) n.textContent = v; };
    set('h', h); set('m', m); set('s', s);
  });
  $$('[data-cdt]').forEach(el => { const s = fmtClock(+el.dataset.cdt - now); if (el.textContent !== s) el.textContent = s; });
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
    const sr = $('#search-results'); if (sr) sr.hidden = true;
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
  if (!e.target.closest('#search')) { const sr = $('#search-results'); if (sr) sr.hidden = true; }
});

/* =====================================================================
   10. ROUTER, SHELL & GLOBAL ACTIONS
   ===================================================================== */
const Router = { token: 0, ctx: null, inst: null, name: null, first: true };
const Pages = {};
const NAV_OF = { tournament: 'tournaments', notifications: '', history: 'wallet' };

function parseHash() {
  const h = location.hash.replace(/^#\/?/, '');
  const [name, ...rest] = h.split('/');
  return { name: name || 'dashboard', param: rest.join('/') };
}
function setActiveNav(name) {
  const key = name in NAV_OF ? NAV_OF[name] : name;
  $$('[data-route]').forEach(a => { const on = a.dataset.route === key; a.classList.toggle('active', on); if (on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
}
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
  const { name, param } = parseHash();
  let route = Pages[name] ? name : 'dashboard';
  if (route === 'admin' && !isAdminUser()) { route = 'dashboard'; if (location.hash !== '#/dashboard') history.replaceState(null, '', '#/dashboard'); }
  const v = $('#view');
  const sameRoute = Router.name === route && opts.soft;
  const wasFirst = Router.first;
  const prevCtx = Router.ctx, prevInst = Router.inst;
  Router.inst = null;
  const ctx = makeCtx(v, param);
  Router.ctx = ctx;
  setActiveNav(route);
  document.body.dataset.page = route;
  if (!wasFirst && !reduceMotion()) {
    v.classList.remove('is-entering'); v.classList.add('is-leaving');
    await sleep(sameRoute ? 90 : 150);
  }
  if (prevCtx) prevCtx.destroy();
  if (prevInst && prevInst.destroy) { try { prevInst.destroy(); } catch (e) { console.error(e); } }
  if (!ctx.alive()) return;
  v.classList.remove('is-leaving');
  v.scrollTop = 0; window.scrollTo(0, 0);
  v.innerHTML = '';
  Router.name = route; Router.first = false;
  document.title = t('nav.' + (route === 'trade' ? 'trading' : route === 'tournament' ? 'tournaments' : route)) + ' · PULSE ARENA';
  v.classList.remove('is-entering'); void v.offsetWidth; v.classList.add('is-entering');
  setTimeout(() => v.classList.remove('is-entering'), 700);
  try {
    Router.inst = await Pages[route](ctx) || null;
  } catch (e) {
    console.error(e);
    if (ctx.alive()) paint(ctx, errorState(e));
  }
  if (!ctx.alive()) { if (Router.inst && Router.inst.destroy) Router.inst.destroy(); return; }
  if (!opts.noFocus) v.focus({ preventScroll: true });
}
/* paint: replace the page content (first call = skeleton, later calls = data) with a soft cross-fade */
function paint(ctx, html, swap) {
  if (!ctx.alive()) return false;
  const v = ctx.v;
  v.innerHTML = html;
  if (swap) { v.classList.remove('is-swapping'); void v.offsetWidth; v.classList.add('is-swapping'); setTimeout(() => v.classList.remove('is-swapping'), 400); }
  refreshIcons(); I18N.apply(v); mountCandles(v); updateLive();
  return true;
}
const go = h => { if (location.hash === h) renderRoute({ soft: true }); else location.hash = h; };
window.addEventListener('hashchange', () => { if (S.user) renderRoute(); });

/* sidebar / topbar state */
function applySidebar() {
  const c = Settings.d.sidebarCollapsed;
  document.body.classList.toggle('sb-collapsed', c);
  const b = $('#sb-toggle'); if (b) { b.innerHTML = icon(c ? 'panel-left-open' : 'panel-left-close'); refreshIcons(); }
}
function updateUserUi() {
  if (!S.user || !S.profile) return;
  const n = S.profile.username || '—';
  setAvatar($('#sb-avatar'), n, S.profile.avatar); setAvatar($('#tb-avatar'), n, S.profile.avatar); setAvatar($('#dd-avatar'), n, S.profile.avatar);
  $('#sb-name').textContent = n; $('#dd-name').textContent = n; $('#dd-id').textContent = playerId(S.user.uid);
  const adminLink = $('#admin-menu-item'); if (adminLink) adminLink.hidden = !isAdminUser();
}
function updateBalanceUi() {
  const el = $('#bal-value'); if (el && S.data) animateNumber(el, S.data.balance, v => fmtMoney(v));
}
function updateNotifBadge() {
  const b = $('#notif-badge'); if (!b || !S.data) return;
  const n = S.data.notifs.filter(x => !x.read).length;
  b.hidden = n === 0; b.textContent = n > 9 ? '9+' : n;
}
function updateLangUi() { $$('[data-lang-label]').forEach(el => { el.textContent = I18N.getLang().toUpperCase(); }); $$('[data-lang]').forEach(b => b.classList.toggle('active', b.dataset.lang === I18N.getLang())); }
Bus.on('balance', updateBalanceUi);
Bus.on('notifs', updateNotifBadge);

/* global search (pages, assets, tournament) */
function initSearch() {
  const inp = $('#search-input'), box = $('#search-results');
  const run = () => {
    const q = inp.value.trim().toLowerCase();
    if (!q) { box.hidden = true; return; }
    const items = [];
    [['dashboard', 'nav.home', 'layout-dashboard'], ['tournaments', 'nav.tournaments', 'trophy'], ['trade', 'nav.trading', 'candlestick-chart'], ['leaderboard', 'nav.leaderboard', 'bar-chart-3'], ['profile', 'nav.profile', 'user-round'], ['wallet', 'nav.wallet', 'wallet'], ['settings', 'nav.settings', 'settings'], ['support', 'nav.support', 'life-buoy'], ['notifications', 'nav.notifications', 'bell']]
      .forEach(([r, k, ic]) => { if (t(k).toLowerCase().includes(q)) items.push({ ic, label: t(k), sub: t('search.page'), href: '#/' + r }); });
    ASSETS.forEach(a => { if (a.sym.toLowerCase().includes(q) || 'otc'.includes(q)) items.push({ ic: 'candlestick-chart', label: a.sym + ' OTC', sub: t('search.asset'), asset: a.id }); });
    const T = currentTournament();
    if (T && (T.name.toLowerCase().includes(q) || t('nav.tournaments').toLowerCase().includes(q))) items.push({ ic: 'trophy', label: T.name, sub: t('search.tournament'), href: '#/tournament/' + T.id });
    box.innerHTML = items.length ? items.slice(0, 8).map(i => `<button type="button" class="sr-item" ${i.asset ? `data-asset="${i.asset}"` : `data-href="${i.href}"`}>${icon(i.ic, 'ic-sm')}<span>${esc(i.label)}</span><small>${esc(i.sub)}</small></button>`).join('') : `<div class="sr-empty">${esc(t('search.none'))}</div>`;
    box.hidden = false; refreshIcons();
  };
  inp.addEventListener('input', run);
  inp.addEventListener('focus', run);
  box.addEventListener('click', e => {
    const b = e.target.closest('.sr-item'); if (!b) return;
    if (b.dataset.asset) { Settings.set('asset', b.dataset.asset); go('#/trade'); } else go(b.dataset.href);
    box.hidden = true; inp.value = ''; inp.blur();
  });
  document.addEventListener('keydown', e => { if (e.key === '/' && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName) && S.user) { e.preventDefault(); inp.focus(); } });
}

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
Actions.how = () => openModal({
  title: esc(t('how.title')), size: 'lg',
  body: `<ol class="steps">${[1, 2, 3, 4].map(i => `<li><span class="step-n">${i}</span><div><b>${esc(t('how.s' + i + '.t'))}</b><p>${esc(t('how.s' + i + '.d'))}</p></div></li>`).join('')}</ol><p class="fine">${esc(t('how.note'))}</p>`,
  footer: `<button class="btn btn-primary" data-modal-close>${esc(t('how.ok'))}</button>`
});
Actions.retry = () => renderRoute({ soft: true });
Actions.pickAsset = el => { Settings.set('asset', el.dataset.id); go('#/trade'); };
Actions.copyId = async el => {
  try { await navigator.clipboard.writeText(el.dataset.v); toast({ type: 'success', title: t('profile.copied') }); }
  catch (e) { toast({ type: 'warn', title: el.dataset.v }); }
};

const CHAT_REACTIONS = ['👍🏻', '💯', '🔥', '❤️', '🙂', '🙁'];
const SupportChat = {
  uid: null, chatUid: null, adminMode: false, open: false, messages: [], replyTo: null, unsub: null, firestoreOk: false,
  localKey(uidv) { return 'pulse.support.' + uidv; },
  start() {
    if (!S.user) return;
    $('#support-widget').hidden = false;
    this.uid = S.user.uid; this.adminMode = false; this.chatUid = this.uid;
    this.watch();
    const form = $('#support-chat-form');
    form.onsubmit = ev => { ev.preventDefault(); this.send(); };
  },
  stop() {
    if (this.unsub) this.unsub(); this.unsub = null;
    this.uid = this.chatUid = null; this.open = false; this.messages = []; this.replyTo = null;
    $('#support-widget').hidden = true; $('#support-chat-panel').hidden = true;
  },
  async watch() {
    if (this.unsub) { this.unsub(); this.unsub = null; }
    this.firestoreOk = false;
    if (!this.chatUid) return;
    this.messages = LS.get(this.localKey(this.chatUid), []);
    this.render();
    if (!FB.ready) return;
    try {
      if (!this.adminMode) await FB.ensureSupportChat(this.chatUid);
      this.unsub = FB.watchChat(this.chatUid, rows => {
        this.firestoreOk = true; this.messages = rows;
        LS.set(this.localKey(this.chatUid), rows);
        this.render();
      }, err => { this.firestoreOk = false; console.warn('Support chat sync failed', err); const note = $('#support-chat-note'); note.textContent = t('chat.offline'); note.hidden = false; });
    } catch (err) { console.warn('Support chat unavailable', err); const note = $('#support-chat-note'); if (note) { note.textContent = t('chat.offline'); note.hidden = false; } }
  },
  openAdmin(uidv) {
    if (!isAdminUser()) return;
    this.adminMode = true; this.chatUid = uidv; this.replyTo = null; this.open = true;
    $('#support-chat-panel').hidden = false; $('#support-chat-toggle').setAttribute('aria-expanded', 'true');
    this.watch();
  },
  toggle() {
    if (!S.user) return;
    this.open = !this.open;
    $('#support-chat-panel').hidden = !this.open;
    $('#support-chat-toggle').setAttribute('aria-expanded', String(this.open));
    if (this.open) { this.render(); $('#support-chat-input').focus(); }
  },
  render() {
    const box = $('#support-chat-messages'); if (!box) return;
    const previousBottom = box.scrollHeight - box.scrollTop - box.clientHeight < 60;
    const welcome = `<div class="chat-msg company"><small>${esc(t('chat.company'))}</small><div class="chat-bubble">${esc(t('chat.welcome'))}</div></div>`;
    const messages = (this.messages || []).map(m => {
      const own = (this.adminMode && m.sender === 'company') || (!this.adminMode && m.sender === 'user');
      const reactions = m.reactions || {};
      const counts = {};
      Object.values(reactions).forEach(x => { if (CHAT_REACTIONS.includes(x)) counts[x] = (counts[x] || 0) + 1; });
      const quote = m.replyTo ? `<div class="chat-quote"><b>${esc(m.replyTo.sender === 'company' ? t('chat.company') : t('chat.you'))}</b><span>${esc(m.replyTo.text || '')}</span></div>` : '';
      const time = m.ts ? fmtTime(m.ts, false) : '';
      return `<article class="chat-msg ${own ? 'mine' : 'company'}" data-mid="${esc(m.id)}"><div class="chat-msg-head"><small>${esc(m.sender === 'company' ? t('chat.company') : (m.senderName || t('chat.you')))}</small><time>${esc(time)}</time></div>${quote}<div class="chat-bubble">${esc(m.text || '')}</div>
        <div class="chat-msg-tools"><button type="button" data-act="chatReply" data-id="${esc(m.id)}">${esc(t('chat.reply'))}</button><button type="button" data-act="chatCopy" data-id="${esc(m.id)}">${esc(t('chat.copy'))}</button><div class="chat-emoji-row" aria-label="${esc(t('chat.reaction'))}">${CHAT_REACTIONS.map(emoji => `<button type="button" class="chat-emoji ${reactions[this.uid] === emoji ? 'active' : ''}" data-act="chatReact" data-id="${esc(m.id)}" data-emoji="${emoji}" aria-label="${esc(emoji)}">${emoji}${counts[emoji] ? `<small>${counts[emoji]}</small>` : ''}</button>`).join('')}</div></div></article>`;
    }).join('');
    box.innerHTML = welcome + (messages || `<p class="chat-empty">${esc(t('chat.empty'))}</p>`);
    const title = $('.support-chat-head b'); if (title) title.textContent = this.adminMode ? t('admin.reply') : t('chat.title');
    const sub = $('.support-chat-head small'); if (sub) sub.textContent = this.adminMode ? String(this.chatUid || '') : t('chat.company');
    const form = $('#support-chat-form'); if (form) form.classList.toggle('admin-chat', this.adminMode);
    const note = $('#support-chat-note'); if (note) note.hidden = this.firestoreOk;
    this.renderReply();
    if (previousBottom || this.open) box.scrollTop = box.scrollHeight;
    refreshIcons();
  },
  renderReply() {
    const box = $('#support-chat-reply');
    if (!box) return;
    if (!this.replyTo) { box.hidden = true; box.innerHTML = ''; return; }
    box.hidden = false;
    box.innerHTML = `<span><b>${esc(t('chat.reply'))}</b> · ${esc(String(this.replyTo.text || '').slice(0, 110))}</span><button type="button" data-act="chatCancelReply" aria-label="${esc(t('common.close'))}">${icon('x', 'ic-xs')}</button>`;
    refreshIcons();
  },
  async send() {
    const input = $('#support-chat-input'), text = input.value.trim();
    if (!text || !this.chatUid) return;
    if (this.adminMode && !this.firestoreOk) { toast({ type: 'error', title: t('err.admin_backend_required') }); return; }
    input.disabled = true;
    try {
      if (FB.ready && this.firestoreOk) await FB.sendChatMessage(this.chatUid, text, this.replyTo, this.adminMode);
      else {
        const row = { id: uid('msg'), uid: this.chatUid, sender: 'user', text, replyTo: this.replyTo, ts: Date.now(), reactions: {} };
        this.messages.push(row); LS.set(this.localKey(this.chatUid), this.messages); this.render();
      }
      input.value = ''; this.replyTo = null; this.renderReply();
    } catch (err) { toast({ type: 'error', title: t('err.server_unavailable') }); }
    input.disabled = false; input.focus();
  },
  selectReply(id) {
    const m = this.messages.find(x => x.id === id); if (!m) return;
    this.replyTo = { id: m.id, text: m.text, sender: m.sender };
    this.renderReply(); $('#support-chat-input').focus();
  },
  async react(id, emoji) {
    if (!CHAT_REACTIONS.includes(emoji) || !this.chatUid) return;
    if (this.adminMode && !this.firestoreOk) return;
    try {
      if (FB.ready && this.firestoreOk) await FB.reactToChatMessage(this.chatUid, id, this.uid, emoji);
      else {
        const m = this.messages.find(x => x.id === id); if (!m) return;
        m.reactions = m.reactions || {};
        if (m.reactions[this.uid] === emoji) delete m.reactions[this.uid]; else m.reactions[this.uid] = emoji;
        LS.set(this.localKey(this.chatUid), this.messages); this.render();
      }
    } catch (err) { console.warn('Unable to react to message', err); }
  }
};
Actions.chatToggle = () => SupportChat.toggle();
Actions.chatReply = el => SupportChat.selectReply(el.dataset.id);
Actions.chatCancelReply = () => { SupportChat.replyTo = null; SupportChat.renderReply(); };
Actions.chatCopy = async el => {
  const msg = SupportChat.messages.find(x => x.id === el.dataset.id); if (!msg) return;
  try { await navigator.clipboard.writeText(msg.text); toast({ type: 'success', title: t('profile.copied') }); }
  catch (e) { toast({ type: 'warn', title: msg.text }); }
};
Actions.chatReact = el => SupportChat.react(el.dataset.id, el.dataset.emoji);
Actions.adminOpenChat = el => SupportChat.openAdmin(el.dataset.uid);

/* sidebar toggle */
document.addEventListener('click', e => {
  if (e.target.closest('#sb-toggle')) { Settings.set('sidebarCollapsed', !Settings.d.sidebarCollapsed); applySidebar(); setTimeout(() => window.dispatchEvent(new Event('resize')), 320); }
});

/* =====================================================================
   11. PAGES
   ===================================================================== */
const PS = { lbPeriod: 'all', tTab: 'all', profTab: 'overview', walletFilter: 'all', notifFilter: 'all' };

const sectionHead = (k, action = '') => `<div class="sec-head"><h2 class="h3">${esc(t(k))}</h2>${action}</div>`;
function animateCounts(root) {
  $$('[data-count]', root).forEach(el => {
    const v = +el.dataset.count, f = el.dataset.fmt;
    const fmt = f === 'pct' ? (x => fmtPct(x, 1)) : f === 'money' ? (x => fmtMoney(x)) : (x => fmtNum(Math.round(x)));
    el._v = 0; animateNumber(el, v, fmt, 800);
  });
}
function statCard(ic, k, val, count, fmt) {
  const inner = count == null ? esc(val) : `<span data-count="${count}" data-fmt="${fmt || 'int'}">${esc(val)}</span>`;
  return `<div class="stat card-hover"><span class="stat-ic">${icon(ic)}</span><div><small>${esc(t(k))}</small><b class="num">${inner}</b></div></div>`;
}
function statsGrid(s) {
  return `<div class="stats-grid">
    ${statCard('layers', 'stat.total', fmtNum(s.total), s.total)}
    ${statCard('trophy', 'stat.wins', fmtNum(s.wins), s.wins)}
    ${statCard('percent', 'stat.winRate', s.total ? fmtPct(s.winRate) : '—', s.total ? s.winRate : null, 'pct')}
    ${statCard('medal', 'stat.best', s.best ? '#' + s.best : '—')}
    ${statCard('gauge', 'stat.rating', s.rating != null ? fmtNum(s.rating) : '—', s.rating)}
    ${statCard('bar-chart-3', 'stat.rank', s.rank ? '#' + s.rank : '—')}
  </div>`;
}
function distLine() { return TC.distribution.map(d => `<span class="chip"><b>${d.min}\u2013${d.max}</b>${d.shares.join(' / ')}%</span>`).join(''); }
function tournamentCta(T, o = {}) {
  const st = tStatus(T), n = tCount(T), sm = o.sm ? 'btn-sm' : '', bl = o.block ? 'btn-block' : '';
  if (st === 'registration') {
    if (T.joined) return `<span class="btn btn-secondary ${sm} ${bl} is-static">${icon('check', 'ic-sm')}<span>${esc(t('t.entered'))}</span></span>`;
    if (n >= TC.maxPlayers) return `<button class="btn btn-secondary ${sm} ${bl}" disabled>${esc(t('t.full'))}</button>`;
    return `<button class="btn btn-primary ${sm} ${bl}" data-act="join" data-id="${esc(T.id)}">${icon('log-in', 'ic-sm')}<span>${esc(t('t.join'))}</span></button>`;
  }
  if (st === 'closed') return `<button class="btn btn-secondary ${sm} ${bl}" disabled>${icon('lock', 'ic-sm')}<span>${esc(t('t.regClosed'))}</span></button>`;
  if (st === 'upcoming') return `<button class="btn btn-secondary ${sm} ${bl}" disabled>${icon('clock', 'ic-sm')}<span>${esc(t('t.regOpensIn'))} <b class="num" data-cdt="${T.regOpenAt}"></b></span></button>`;
  if (st === 'live') return T.joined ? `<a class="btn btn-primary ${sm} ${bl}" href="#/trade" data-act="toTournamentAcct" data-id="${esc(T.id)}">${icon('candlestick-chart', 'ic-sm')}<span>${esc(t('t.enterTerminal'))}</span></a>` : `<a class="btn btn-secondary ${sm} ${bl}" href="#/tournament/${T.id}">${esc(t('t.viewLive'))}</a>`;
  return `<a class="btn btn-secondary ${sm} ${bl}" href="#/tournament/${T.id}">${esc(t('t.results'))}</a>`;
}
Actions.toTournamentAcct = el => { if (el.dataset.id) Settings.set('tournamentId', el.dataset.id); Settings.set('account', 'tournament'); };

function tournamentCard(T, o = {}) {
  const st = tStatus(T), n = tCount(T), fee = Number(T.fee) || TC.entryFee;
  const pool = prizePoolFor(n, fee), maxPool = prizePoolFor(TC.maxPlayers, fee);
  const timeLabel = st === 'live' ? 'live.endsIn' : st === 'completed' ? 't.ended' : !T.startAt ? 't.waitingPlayers' : st === 'upcoming' ? 't.regOpensIn' : 't.startsIn';
  const target = st === 'live' ? T.endAt : T.startAt;
  const tier = TOURNAMENT_TIERS.find(x => x.fee === fee) || TOURNAMENT_TIERS[0];
  const timeValue = st === 'completed' ? `<b class="num">${esc(fmtDateTime((T.endAt || Date.now() / 1000) * 1000))}</b>` : T.startAt ? cdHtml(target, o.featured) : `<b class="waiting-count">${esc(t('t.playersNeeded', { n: Math.max(0, TC.minPlayers - n) }))}</b>`;
  return `<article class="card tcard ${tier.theme} ${o.featured ? 'tcard-feat' : ''} card-hover">
    <header class="tcard-head"><div><span class="eyebrow">${esc(t('t.type'))} · ${esc(tier.key.toUpperCase())}</span><h3 class="h3"><a href="#/tournament/${T.id}">${esc(T.name)}</a></h3></div>${statusBadge(st)}</header>
    <div class="tcard-time"><small>${esc(t(timeLabel))}</small>${timeValue}</div>
    <dl class="kv">
      <div><dt>${icon('ticket', 'ic-sm')}${esc(t('t.entry'))}</dt><dd class="num">${fmtMoney(fee)}</dd></div>
      <div><dt>${icon('users', 'ic-sm')}${esc(t('t.players'))}</dt><dd class="num">${n} / ${TC.maxPlayers}</dd></div>
      <div><dt>${icon('coins', 'ic-sm')}${esc(t('t.prizePool'))}</dt><dd class="num">${fmtMoney(pool)}<small>${esc(t('t.upTo', { v: fmtMoney(maxPool) }))}</small></dd></div>
      <div><dt>${icon('timer', 'ic-sm')}${esc(t('t.duration'))}</dt><dd class="num">${TC.durationSec / 60} ${esc(t('u.min'))}</dd></div>
      <div><dt>${icon('wallet', 'ic-sm')}${esc(t('t.startBalance'))}</dt><dd class="num">${fmtMoney(TC.startBalance, { dec: 0 })}</dd></div>
      <div><dt>${icon('calendar-clock', 'ic-sm')}${esc(t('t.startTime'))}</dt><dd class="num">${T.startAt ? esc(fmtDateTime(T.startAt * 1000)) : '—'}</dd></div>
    </dl>
    <div class="progress" role="progressbar" aria-valuemin="0" aria-valuemax="${TC.maxPlayers}" aria-valuenow="${n}"><span style="width:${n / TC.maxPlayers * 100}%"></span></div>
    <div class="dist"><small>${esc(t('t.distribution'))}</small><div class="chips">${distLine()}</div></div>
    <footer class="tcard-foot">${tournamentCta(T, { block: false })}${canLeaveTournament(T) ? `<button class="btn btn-ghost btn-sm" data-act="leave" data-id="${esc(T.id)}">${esc(t('leave.btn'))}</button>` : ''}<a class="btn btn-ghost" href="#/tournament/${T.id}">${esc(t('t.details'))}</a></footer>
  </article>`;
}
function historyCard(h) {
  return `<article class="card tcard card-hover">
    <header class="tcard-head"><div><span class="eyebrow">${esc(t('t.type'))}</span><h3 class="h3"><a href="#/tournament/${h.id}">${esc(h.name)}</a></h3></div>${statusBadge('completed')}</header>
    <div class="tcard-time"><small>${esc(t('t.ended'))}</small><b class="num">${esc(fmtDateTime(h.endAt * 1000))}</b></div>
    <dl class="kv">
      <div><dt>${icon('medal', 'ic-sm')}${esc(t('res.position'))}</dt><dd class="num">#${h.my.rank} / ${h.players}</dd></div>
      <div><dt>${icon('trending-up', 'ic-sm')}${esc(t('res.return'))}</dt><dd class="num ${h.my.ret >= 0 ? 'pos' : 'neg'}">${fmtPct(h.my.ret, 2, true)}</dd></div>
      <div><dt>${icon('coins', 'ic-sm')}${esc(t('res.prize'))}</dt><dd class="num">${h.my.prize ? fmtMoney(h.my.prize) : '—'}</dd></div>
      <div><dt>${icon('wallet', 'ic-sm')}${esc(t('res.finalBalance'))}</dt><dd class="num">${fmtMoney(h.my.equity)}</dd></div>
    </dl>
    <footer class="tcard-foot"><a class="btn btn-secondary" href="#/tournament/${h.id}">${esc(t('t.results'))}</a></footer>
  </article>`;
}

/* ---- join modal ---- */
function openJoin(id) {
  const T = tournamentById(id);
  if (!T) return;
  const fee = Number(T.fee) || TC.entryFee;
  const n = tCount(T), pool = prizePoolFor(n + 1, fee), bal = S.data.balance, enough = bal >= fee;
  const m = openModal({
    title: esc(t('join.title')), size: 'md',
    body: `<div class="join">
      <div class="join-name"><span class="stat-ic">${icon('trophy')}</span><div><b>${esc(T.name)}</b><small>${esc(T.startAt ? t('t.startsIn') : t('t.waitingPlayers'))} ${T.startAt ? `<span class="num" data-cdt="${T.startAt}"></span>` : ''}</small></div></div>
      <dl class="kv kv-col">
        <div><dt>${esc(t('t.entry'))}</dt><dd class="num">${fmtMoney(fee)}</dd></div>
        <div><dt>${esc(t('join.balance'))}</dt><dd class="num ${enough ? '' : 'neg'}">${fmtMoney(bal)}</dd></div>
        <div><dt>${esc(t('join.afterBalance'))}</dt><dd class="num">${fmtMoney(bal - fee)}</dd></div>
        <div><dt>${esc(t('t.prizePool'))}</dt><dd class="num">${fmtMoney(pool)} <small>${esc(t('t.upTo', { v: fmtMoney(prizePoolFor(TC.maxPlayers, fee)) }))}</small></dd></div>
      </dl>
      <ul class="rules-mini">
        <li>${icon('info', 'ic-sm')}<span>${esc(t('join.r1', { bal: fmtMoney(TC.startBalance, { dec: 0 }), min: TC.durationSec / 60 }))}</span></li>
        <li>${icon('info', 'ic-sm')}<span>${esc(t('join.r2'))}</span></li>
        <li>${icon('info', 'ic-sm')}<span>${esc(t('join.r3'))}</span></li>
        <li>${icon('info', 'ic-sm')}<span>${esc(t('join.r4'))}</span></li>
      </ul>
      ${enough ? '' : `<div class="form-alert" role="alert">${icon('alert-triangle', 'ic-sm')}<span>${esc(t('err.insufficient'))}</span></div>`}
      <label class="check"><input type="checkbox" id="join-check" ${enough ? '' : 'disabled'}><span>${esc(t('join.confirmText'))}</span></label>
      <div class="form-alert" id="join-error" role="alert" hidden></div>
    </div>`,
    footer: `<button class="btn btn-ghost" data-modal-close type="button">${esc(t('common.cancelUp'))}</button><button class="btn btn-primary" id="join-go" type="button" disabled><span class="btn-label">${esc(t('join.confirm'))}</span><span class="btn-spin"></span></button>`
  });
  const chk = $('#join-check', m.el), go2 = $('#join-go', m.el), er = $('#join-error', m.el);
  I18N.apply(m.el); updateLive();
  chk.onchange = () => { go2.disabled = !chk.checked || !enough; };
  go2.onclick = async () => {
    er.hidden = true; setLoading(go2, true); chk.disabled = true; m.locked = true;
    try {
      await Api.joinTournament({ id });
      Sound.play('open');
      $('.modal-body', m.el).innerHTML = `<div class="success-state"><span class="success-ring">${icon('check')}</span><b>${esc(t('join.success'))}</b><p>${esc(t('join.successText', { name: T.name }))}</p></div>`;
      $('.modal-foot', m.el).innerHTML = `<button class="btn btn-primary" data-modal-close>${esc(t('common.done'))}</button>`;
      refreshIcons(); m.locked = false;
      setTimeout(() => m.close(), 2200);
    } catch (e) {
      m.locked = false; setLoading(go2, false); chk.disabled = false; go2.disabled = !chk.checked;
      er.innerHTML = icon('alert-triangle', 'ic-sm') + '<span>' + esc(errText(e)) + '</span>'; er.hidden = false; refreshIcons();
    }
  };
}
Actions.join = el => openJoin(el.dataset.id);
Actions.leave = async el => {
  const T = tournamentById(el.dataset.id);
  if (!T || !canLeaveTournament(T)) { toast({ type: 'warn', title: t('t.leaveLocked') }); return; }
  const ok = await confirmDialog({ title: t('leave.title'), text: t('leave.text', { fee: fmtMoney(T.fee || TC.entryFee) }), confirm: t('leave.confirm'), danger: true });
  if (!ok) return;
  setLoading(el, true);
  try { await Api.leaveTournament({ id: el.dataset.id }); toast({ type: 'success', title: t('leave.done') }); }
  catch (e) { setLoading(el, false); toast({ type: 'error', title: errText(e) }); }
};
Actions.restoreTournament = async el => {
  const T = tournamentById(el.dataset.id || Settings.d.tournamentId);
  if (!T || T.balance > 0 || T.restored) { toast({ type: 'warn', title: t('restore.unavailable') }); return; }
  const ok = await confirmDialog({ title: t('restore.title'), text: t('restore.text'), confirm: t('common.confirm'), danger: true, icon: 'rotate-ccw' });
  if (!ok) return;
  setLoading(el, true);
  try { await Api.restoreTournamentBalance({ id: T.id }); toast({ type: 'success', title: t('restore.done') }); }
  catch (e) { setLoading(el, false); toast({ type: 'error', title: errText(e) }); }
};

/* ---- Dashboard ---- */
function heroHtml(noIntro) {
  return `<section class="hero hero-stage${noIntro ? ' no-intro' : ''}" aria-labelledby="hero-title">
    <div class="glow" aria-hidden="true"></div>
    <div class="candles" data-candles="22" aria-hidden="true"></div>
    <div class="hero-copy">
      <span class="eyebrow"><i class="dot dot-live"></i>${esc(t('brand.tag'))}</span>
      <h1 class="display" id="hero-title">${esc(t('hero.title'))}</h1>
      <p class="lead">${esc(t('hero.text'))}</p>
      <div class="hero-cta">
        <a class="btn btn-primary btn-lg" href="#/tournaments">${esc(t('hero.explore'))}${icon('arrow-right', 'ic-sm')}</a>
        <button class="btn btn-secondary btn-lg" type="button" data-act="how">${esc(t('hero.how'))}</button>
      </div>
    </div>
  </section>`;
}
function leaderRows(rows, o = {}) {
  return rows.map(r => `<tr class="${r.me ? 'is-me' : ''}">
    <td class="rk"><span class="rank-pill r${r.rank <= 3 ? r.rank : ''}">${r.rank}</span></td>
    <td><div class="who">${avatarHtml(r.name, r.me ? S.profile.avatar : null, 'sm')}<b>${esc(r.name)}</b>${r.bot ? `<em class="chip chip-bot" title="${esc(t('lb.botHint'))}">BOT</em>` : ''}${r.me ? `<em class="chip chip-me">${esc(t('lb.you'))}</em>` : ''}</div></td>
    ${o.compact ? '' : `<td class="num">${fmtNum(r.rating)}</td>`}
    <td class="num">${fmtNum(r.points)}</td>
    <td class="num hide-sm">${r.played ? fmtPct(r.winRate, 0) : '—'}</td>
    <td class="num hide-sm">${fmtNum(r.wins)}</td>
  </tr>`).join('');
}
Pages.dashboard = async ctx => {
  paint(ctx, `<div class="page">${skel(1, 280)}<div class="grid-2">${skel(1, 340)}${skel(1, 340)}</div></div>`);
  const draw = async (swap) => {
    let d; try { d = await Api.getDashboard(); } catch (e) { paint(ctx, errorState(e)); return; }
    const T = d.tournament, s = d.stats, leaders = d.leaders.filter(r => r.played > 0);
    paint(ctx, `<div class="page stagger">
      ${heroHtml(swap)}
      <section>${sectionHead('dash.current', `<a class="link" href="#/tournaments">${esc(t('common.viewAll'))}</a>`)}${tournamentCard(T, { featured: true })}</section>
      <section class="quick-links"><a class="btn btn-secondary" href="#/trade">${icon('candlestick-chart', 'ic-sm')}${esc(t('nav.trading'))}</a><a class="btn btn-secondary" href="#/demo">${icon('bot', 'ic-sm')}${esc(t('demo.title'))}</a><a class="btn btn-secondary" href="#/wallet/deposit">${icon('arrow-down-to-line', 'ic-sm')}${esc(t('wallet.deposit'))}</a><a class="btn btn-secondary" href="#/wallet/withdraw">${icon('arrow-up-from-line', 'ic-sm')}${esc(t('wallet.withdraw'))}</a></section>
      <section>${sectionHead('dash.stats')}${statsGrid(s)}</section>
      <div class="grid-main">
        <section>${sectionHead('dash.leaderboard', `<a class="link" href="#/leaderboard">${esc(t('common.viewAll'))}</a>`)}
          <div class="card pad-0">${leaders.length ? `<div class="table-wrap"><table class="table"><thead><tr><th>${esc(t('lb.rank'))}</th><th>${esc(t('lb.player'))}</th><th class="num">${esc(t('lb.points'))}</th><th class="num hide-sm">${esc(t('stat.winRate'))}</th><th class="num hide-sm">${esc(t('lb.wins'))}</th></tr></thead><tbody>${leaderRows(leaders.slice(0, 5), { compact: true })}</tbody></table></div>` : emptyState('bar-chart-3', 'lb.emptyTitle', 'lb.emptyText', `<a class="btn btn-secondary btn-sm" href="#/tournaments">${esc(t('hero.explore'))}</a>`)}</div>
        </section>
        <section>${sectionHead('dash.recent')}
          <div class="card">${d.recent.length ? `<ul class="list">${d.recent.map(h => `<li><a class="list-row" href="#/tournament/${h.id}"><span class="rank-pill r${h.my.rank <= 3 ? h.my.rank : ''}">${h.my.rank}</span><span class="grow"><b>${esc(h.name)}</b><small>${esc(fmtDateTime(h.endAt * 1000))}</small></span><span class="num ${h.my.ret >= 0 ? 'pos' : 'neg'}">${fmtPct(h.my.ret, 2, true)}</span></a></li>`).join('')}</ul>` : emptyState('flag', 'dash.noResults', 'dash.noResultsText')}</div>
        </section>
      </div>
    </div>`, swap);
    animateCounts(ctx.v);
  };
  await draw(false);
  let busy = false;
  ctx.on('tournaments', async () => { if (busy) return; busy = true; await draw(true); busy = false; });
  ctx.on('trades', () => { /* stats refresh on next visit */ });
};

/* ---- Tournaments list ---- */
Pages.tournaments = async ctx => {
  paint(ctx, `<div class="page">${skel(1, 60)}<div class="grid-cards">${skel(2, 380)}</div></div>`);
  const draw = async (swap) => {
    let d; try { d = await Api.getTournaments(); } catch (e) { paint(ctx, errorState(e)); return; }
    const events = d.events || [d.current].filter(Boolean);
    const all = events.map(T => ({ kind: 'cur', cat: tCategory(tStatus(T)), T })).concat(d.history.map(h => ({ kind: 'hist', cat: 'completed', h })));
    const cnt = k => k === 'all' ? all.length : all.filter(x => x.cat === k).length;
    const tabs = ['all', 'upcoming', 'registration', 'live', 'completed'];
    const list = all.filter(x => PS.tTab === 'all' || x.cat === PS.tTab);
    paint(ctx, `<div class="page stagger">
      <div class="page-head"><div><h1 class="h2">${esc(t('nav.tournaments'))}</h1><p class="muted">${esc(t('t.subtitle'))}</p></div><a class="btn btn-secondary btn-sm" href="#/demo">${icon('bot', 'ic-sm')}${esc(t('demo.title'))}</a></div>
      <div class="tabs" role="tablist">${tabs.map(k => `<button class="tab ${PS.tTab === k ? 'active' : ''}" role="tab" aria-selected="${PS.tTab === k}" data-act="tTab" data-k="${k}">${esc(t(k === 'all' ? 'common.all' : 'tab.' + k))}<em>${cnt(k)}</em></button>`).join('')}</div>
      <div class="grid-main grid-main-rev">
        <div class="grid-cards">${list.length ? list.map(x => x.kind === 'cur' ? tournamentCard(x.T) : historyCard(x.h)).join('') : `<div class="card span-all">${emptyState('trophy', 't.emptyTitle', 't.emptyText')}</div>`}</div>
        <aside class="card side-info">
          <h3 class="h4">${icon('coins', 'ic-sm')}${esc(t('t.distribution'))}</h3>
          <table class="table table-sm"><thead><tr><th>${esc(t('t.players'))}</th><th>${esc(t('t.places'))}</th></tr></thead><tbody>${TC.distribution.map(dd => `<tr><td class="num">${dd.min}\u2013${dd.max}</td><td>${dd.shares.map((p, i) => `<span class="chip"><b>${i + 1}</b>${p}%</span>`).join(' ')}</td></tr>`).join('')}</tbody></table>
          <p class="fine">${esc(t('t.feeNote'))}</p>
          <hr class="sep">
          <h3 class="h4">${icon('shield-check', 'ic-sm')}${esc(t('t.fairTitle'))}</h3>
          <p class="fine">${esc(t('t.fairText'))}</p>
        </aside>
      </div>
    </div>`, swap);
  };
  await draw(false);
  let busy = false;
  const redraw = async () => { if (busy) return; busy = true; await draw(true); busy = false; };
  ctx.on('tournaments', redraw);
  Actions.tTab = el => { PS.tTab = el.dataset.k; redraw(); };
};

/* ---- Tournament details ---- */
function standingsHtml(rows, o = {}) {
  if (!rows.length) return emptyState('users', 'td.noPlayers', 'td.noPlayersText');
  return `<div class="table-wrap"><table class="table"><thead><tr><th>${esc(t('lb.rank'))}</th><th>${esc(t('lb.player'))}</th><th class="num">${esc(t('res.finalBalance'))}</th><th class="num">${esc(t('res.return'))}</th>${o.prizes ? `<th class="num">${esc(t('res.prize'))}</th>` : ''}</tr></thead><tbody>${rows.map(r => {
    const ret = (r.equity - TC.startBalance) / TC.startBalance * 100;
    return `<tr class="${r.me ? 'is-me' : ''}"><td class="rk"><span class="rank-pill r${r.rank <= 3 ? r.rank : ''}">${r.rank}</span></td><td><div class="who">${avatarHtml(r.name, r.me ? S.profile.avatar : null, 'sm')}<b>${esc(r.name)}</b>${r.bot ? `<em class="chip chip-bot" title="${esc(t('lb.botHint'))}">BOT</em>` : ''}${r.me ? `<em class="chip chip-me">${esc(t('lb.you'))}</em>` : ''}</div></td><td class="num">${fmtMoney(r.equity)}</td><td class="num ${ret >= 0 ? 'pos' : 'neg'}">${fmtPct(ret, 2, true)}</td>${o.prizes ? `<td class="num">${r.prize ? fmtMoney(r.prize) : '—'}</td>` : ''}</tr>`;
  }).join('')}</tbody></table></div>`;
}
function prizeTable(n, fee = TC.entryFee) {
  const sh = prizeShares(n);
  return `<table class="table table-sm"><thead><tr><th>${esc(t('t.place'))}</th><th class="num">%</th><th class="num">${esc(t('t.estimate'))}</th></tr></thead><tbody>${sh.map((p, i) => `<tr><td><span class="rank-pill r${i + 1}">${i + 1}</span></td><td class="num">${p}%</td><td class="num">${fmtMoney(round2(prizePoolFor(n, fee) * p / 100))}</td></tr>`).join('')}</tbody></table>`;
}
Pages.tournament = async ctx => {
  const id = ctx.param;
  paint(ctx, `<div class="page">${skel(1, 150)}<div class="grid-2">${skel(1, 300)}${skel(1, 300)}</div></div>`);
  let last = null;
  const draw = async (swap) => {
    let r; try { r = await Api.getTournamentDetails({ id }); } catch (e) {
      paint(ctx, e.code === 'not_found' ? `<div class="page"><div class="card">${emptyState('search-x', 'td.notFound', 'td.notFoundText', `<a class="btn btn-secondary btn-sm" href="#/tournaments">${esc(t('td.back'))}</a>`)}</div></div>` : errorState(e)); return;
    }
    last = r; const T = r.t;
    const back = `<a class="link back" href="#/tournaments">${icon('arrow-left', 'ic-sm')}${esc(t('td.back'))}</a>`;
    if (r.done) {
      const my = T.my;
      paint(ctx, `<div class="page stagger">${back}
        <section class="card td-head"><div><span class="eyebrow">${esc(t('t.type'))}</span><h1 class="h2">${esc(T.name)}</h1><p class="muted">${esc(fmtDateTime(T.startAt * 1000))} \u2192 ${esc(fmtTime(T.endAt * 1000, false))}</p></div>${statusBadge('completed')}</section>
        <section class="result-grid">
          <div class="stat stat-big"><span class="stat-ic">${icon('medal')}</span><div><small>${esc(t('res.position'))}</small><b class="num">#${my.rank} <em>/ ${T.players}</em></b></div></div>
          <div class="stat stat-big"><span class="stat-ic">${icon('wallet')}</span><div><small>${esc(t('res.finalBalance'))}</small><b class="num">${fmtMoney(my.equity)}</b></div></div>
          <div class="stat stat-big"><span class="stat-ic">${icon('trending-up')}</span><div><small>${esc(t('res.return'))}</small><b class="num ${my.ret >= 0 ? 'pos' : 'neg'}">${fmtPct(my.ret, 2, true)}</b></div></div>
          <div class="stat stat-big"><span class="stat-ic">${icon('coins')}</span><div><small>${esc(t('res.prize'))}</small><b class="num">${my.prize ? fmtMoney(my.prize) : '—'}</b></div></div>
        </section>
        <div class="grid-main">
          <section>${sectionHead('res.finalBoard')}<div class="card pad-0">${standingsHtml(T.ranking, { prizes: true })}</div></section>
          <section>${sectionHead('t.distribution')}<div class="card">${prizeTable(T.players, T.fee || TC.entryFee)}<p class="fine">${esc(t('td.serverAuth'))}</p></div></section>
        </div></div>`, swap);
      return;
    }
    const st = tStatus(T), n = tCount(T), live = st === 'live';
    const tgt = live ? T.endAt : T.startAt;
    const rows = T.started ? standings(T) : (T.joined ? [{ id: 'me', name: S.profile.username, bot: false, me: true, equity: T.balance || TC.startBalance, rank: 1 }] : []);
    paint(ctx, `<div class="page stagger">${back}
      <section class="card td-head td-hero">
        <div class="td-title"><span class="eyebrow">${esc(t('t.type'))}</span><h1 class="h2">${esc(T.name)}</h1>${statusBadge(st)}</div>
        <div class="td-count"><small>${esc(live ? t('live.endsIn') : T.startAt ? t('t.startsIn') : t('t.waitingPlayers'))}</small>${T.startAt ? cdHtml(tgt, true) : `<b class="waiting-count">${esc(t('t.playersNeeded', { n: Math.max(0, TC.minPlayers - n) }))}</b>`}</div>
        <div class="td-actions">${tournamentCta(T, { block: true })}${canLeaveTournament(T) ? `<button class="btn btn-ghost btn-block" data-act="leave" data-id="${esc(T.id)}">${icon('undo-2', 'ic-sm')}<span>${esc(t('leave.btn'))}</span></button>` : ''}${T.joined && !canLeaveTournament(T) && !T.started ? `<small class="fine">${esc(t('t.leaveLocked'))}</small>` : ''}${T.joined && T.started && T.balance <= 0 && !T.restored ? `<button class="btn btn-primary btn-block" data-act="restoreTournament" data-id="${esc(T.id)}">${icon('rotate-ccw', 'ic-sm')}<span>${esc(t('restore.title'))} · $1</span></button>` : ''}</div>
      </section>
      <div class="grid-main">
        <div class="stack">
          <section class="card"><h3 class="h4">${icon('info', 'ic-sm')}${esc(t('td.overview'))}</h3>
            <dl class="kv kv-grid">
              <div><dt>${esc(t('t.entry'))}</dt><dd class="num">${fmtMoney(T.fee || TC.entryFee)}</dd></div>
              <div><dt>${esc(t('t.players'))}</dt><dd class="num">${n} / ${TC.maxPlayers}</dd></div>
              <div><dt>${esc(t('t.prizePool'))}</dt><dd class="num">${fmtMoney(prizePoolFor(n, T.fee || TC.entryFee))}</dd></div>
              <div><dt>${esc(t('t.duration'))}</dt><dd class="num">${TC.durationSec / 60} ${esc(t('u.min'))}</dd></div>
              <div><dt>${esc(t('t.startBalance'))}</dt><dd class="num">${fmtMoney(TC.startBalance, { dec: 0 })}</dd></div>
              <div><dt>${esc(t('t.startTime'))}</dt><dd class="num">${T.startAt ? esc(fmtDateTime(T.startAt * 1000)) : '—'}</dd></div>
            </dl>
            <div class="progress"><span style="width:${n / TC.maxPlayers * 100}%"></span></div>
          </section>
          <section class="card"><h3 class="h4">${icon('book-open', 'ic-sm')}${esc(t('td.rules'))}</h3>
            <ul class="bullets">${[1, 2, 3, 4, 5, 6].map(i => `<li>${esc(t('td.rule' + i, { bal: fmtMoney(TC.startBalance, { dec: 0 }), min: TC.durationSec / 60, max: TC.maxPlayers, minp: TC.minPlayers }))}</li>`).join('')}</ul></section>
          <section class="card"><h3 class="h4">${icon('door-open', 'ic-sm')}${esc(t('td.conditions'))}</h3>
            <ul class="bullets">${[1, 2, 3, 4].map(i => `<li>${esc(t('td.cond' + i, { fee: fmtMoney(T.fee || TC.entryFee), sec: TC.registrationClosesSec }))}</li>`).join('')}</ul></section>
          <section class="card"><h3 class="h4">${icon('shield-alert', 'ic-sm')}${esc(t('td.restrictions'))}</h3>
            <ul class="bullets">${[1, 2, 3, 4, 5].map(i => `<li>${esc(t('td.restr' + i, { max: CONFIG.maxActiveTrades }))}</li>`).join('')}</ul></section>
        </div>
        <div class="stack">
          <section class="card"><h3 class="h4">${icon('coins', 'ic-sm')}${esc(t('t.distribution'))}</h3>
            ${n >= TC.minPlayers ? prizeTable(n, T.fee || TC.entryFee) : `<div class="chips">${distLine()}</div><p class="fine">${esc(t('td.prizeNeedPlayers', { minp: TC.minPlayers }))}</p>`}
            <p class="fine">${esc(t('td.serverAuth'))}</p></section>
          <section class="card"><h3 class="h4">${icon('users', 'ic-sm')}${esc(live ? t('td.standings') : t('td.participants'))}<span class="chip">${n}/${TC.maxPlayers}</span></h3>
            <div id="standings">${standingsHtml(rows)}</div>
            <p class="fine">${esc(t(T.started ? 'td.noBots' : 'td.moreWillJoin'))}</p></section>
        </div>
      </div></div>`, swap);
  };
  await draw(false);
  let busy = false, c = 0;
  const redraw = async () => { if (busy) return; busy = true; await draw(true); busy = false; };
  ctx.on('tournaments', redraw);
  ctx.on('tick1', () => {
    if (!last || last.done || tStatus(last.t) !== 'live') return;
    if (++c % 2) return;
    const el = $('#standings'); if (el) el.innerHTML = standingsHtml(standings(last.t));
  });
};

/* ---- Leaderboard ---- */
Pages.leaderboard = async ctx => {
  paint(ctx, `<div class="page">${skel(1, 50)}${skel(1, 260)}</div>`);
  const periods = ['day', 'week', 'month', 'all'];
  const draw = async (swap) => {
    let d; try { d = await Api.getLeaderboard({ period: PS.lbPeriod }); } catch (e) { paint(ctx, errorState(e)); return; }
    const played = d.rows.filter(r => r.played > 0), me = d.rows.find(r => r.me);
    const top = played.slice(0, 3);
    const pod = [top[1], top[0], top[2]];
    paint(ctx, `<div class="page stagger">
      <div class="page-head"><div><h1 class="h2">${esc(t('nav.leaderboard'))}</h1><p class="muted">${esc(t('lb.subtitle'))}</p></div>
        <div class="tabs tabs-pill" role="tablist">${periods.map(p => `<button class="tab ${PS.lbPeriod === p ? 'active' : ''}" role="tab" aria-selected="${PS.lbPeriod === p}" data-act="lbPeriod" data-k="${p}">${esc(t('lb.p.' + p))}</button>`).join('')}</div></div>
      <div class="card me-card"><div class="who">${avatarHtml(S.profile.username, S.profile.avatar, 'md')}<div><b>${esc(S.profile.username)}</b><small>${esc(t('lb.yourPosition'))}</small></div></div>
        <div class="me-stats"><div><small>${esc(t('lb.rank'))}</small><b class="num">${me && me.played ? '#' + me.rank : '—'}</b></div><div><small>${esc(t('lb.points'))}</small><b class="num">${fmtNum(me ? me.points : 0)}</b></div><div><small>${esc(t('stat.rating'))}</small><b class="num">${me && S.data.tour.history.length ? fmtNum(me.rating) : '—'}</b></div><div><small>${esc(t('lb.wins'))}</small><b class="num">${fmtNum(me ? me.wins : 0)}</b></div></div></div>
      ${top.length >= 3 ? `<div class="podium">${pod.map(r => { const pos = r.rank; return `<div class="pod pod-${pos} ${r.me ? 'is-me' : ''}"><span class="rank-pill r${pos}">${pos}</span>${avatarHtml(r.name, r.me ? S.profile.avatar : null, 'lg')}<b>${esc(r.name)}</b>${r.bot ? '<em class="chip chip-bot">BOT</em>' : ''}<span class="num">${fmtNum(r.points)} ${esc(t('lb.pts'))}</span><small>${fmtNum(r.wins)} ${esc(t('lb.wins').toLowerCase())} · ${fmtPct(r.winRate, 0)}</small></div>`; }).join('')}</div>` : ''}
      <div class="card pad-0">${played.length ? `<div class="table-wrap"><table class="table"><thead><tr><th>${esc(t('lb.rank'))}</th><th>${esc(t('lb.player'))}</th><th class="num">${esc(t('stat.rating'))}</th><th class="num">${esc(t('lb.points'))}</th><th class="num hide-sm">${esc(t('stat.winRate'))}</th><th class="num hide-sm">${esc(t('lb.wins'))}</th></tr></thead><tbody>${leaderRows(d.rows.filter(r => r.played > 0 || r.me))}</tbody></table></div>` : emptyState('bar-chart-3', 'lb.emptyTitle', 'lb.emptyText', `<a class="btn btn-secondary btn-sm" href="#/tournaments">${esc(t('hero.explore'))}</a>`)}</div>
      <p class="fine">${esc(t('lb.botHint'))}</p></div>`, swap);
  };
  await draw(false);
  const redraw = () => draw(true);
  Actions.lbPeriod = el => { PS.lbPeriod = el.dataset.k; redraw(); };
  ctx.on('tournaments', redraw);
};

/* ---- Avatar / nickname editing ---- */
async function applyAvatar(data) {
  S.profile.avatar = data; saveLocalProfile();
  try { await FB.saveAvatar(S.user.uid, data); S.profile.local = false; saveLocalProfile(); toast({ type: 'success', title: t(data ? 'avatar.saved' : 'avatar.removed') }); }
  catch (e) { console.warn(e); S.profile.local = true; saveLocalProfile(); toast({ type: 'warn', title: t('profile.localOnly') }); }
  updateUserUi(); Bus.emit('profile');
}
function openAvatarCrop(file) {
  if (!file || !/^image\/(png|jpe?g|webp|gif)$/.test(file.type)) { toast({ type: 'error', title: t('err.avatar_type') }); return; }
  if (file.size > 8 * 1024 * 1024) { toast({ type: 'error', title: t('err.avatar_size') }); return; }
  const url = URL.createObjectURL(file), img = new Image();
  img.onload = () => {
    const size = 220, base = Math.max(size / img.naturalWidth, size / img.naturalHeight);
    const state = { size, zoom: 1, scale: base, left: (size - img.naturalWidth * base) / 2, top: (size - img.naturalHeight * base) / 2 };
    const m = openModal({
      title: esc(t('avatar.title')), size: 'sm',
      body: `<div class="avatar-crop-wrap"><div class="avatar-crop-stage" id="av-crop-stage"><img id="av-crop-image" alt=""></div><label class="field avatar-zoom"><span>${esc(t('avatar.zoom'))}</span><input id="av-zoom" type="range" min="1" max="3" step="0.01" value="1"></label><p class="muted">${esc(t('avatar.drag'))}</p></div>`,
      footer: `<button class="btn btn-ghost" data-modal-close>${esc(t('common.cancel'))}</button><button class="btn btn-primary" id="av-save"><span class="btn-label">${esc(t('common.save'))}</span><span class="btn-spin"></span></button>`,
      onClose: () => URL.revokeObjectURL(url)
    });
    const stage = $('#av-crop-stage', m.el), preview = $('#av-crop-image', m.el), zoom = $('#av-zoom', m.el);
    preview.src = url;
    const drawPreview = () => {
      state.scale = base * state.zoom;
      const w = img.naturalWidth * state.scale, h = img.naturalHeight * state.scale;
      state.left = clamp(state.left, size - w, 0); state.top = clamp(state.top, size - h, 0);
      preview.style.width = w + 'px'; preview.style.height = h + 'px';
      preview.style.left = state.left + 'px'; preview.style.top = state.top + 'px';
    };
    drawPreview();
    zoom.oninput = () => { state.zoom = Number(zoom.value); drawPreview(); };
    let drag = null;
    stage.addEventListener('pointerdown', ev => { drag = { x: ev.clientX, y: ev.clientY, left: state.left, top: state.top }; stage.setPointerCapture(ev.pointerId); });
    stage.addEventListener('pointermove', ev => {
      if (!drag) return;
      state.left = drag.left + ev.clientX - drag.x; state.top = drag.top + ev.clientY - drag.y; drawPreview();
    });
    const done = () => { drag = null; };
    stage.addEventListener('pointerup', done); stage.addEventListener('pointercancel', done);
    $('#av-save', m.el).onclick = async ev => {
      const data = avatarFromCrop(img, state);
      setLoading(ev.currentTarget, true);
      try { await applyAvatar(data); m.close(); } catch (err) { setLoading(ev.currentTarget, false); toast({ type: 'error', title: errText(err) }); }
    };
  };
  img.onerror = () => { URL.revokeObjectURL(url); toast({ type: 'error', title: t('err.avatar_type') }); };
  img.src = url;
}
Actions.pickAvatar = () => { const input = $('#avatar-file'); if (input) input.click(); };
Actions.removeAvatar = async () => { await applyAvatar(null); };
document.addEventListener('change', async e => {
  if (e.target.id === 'avatar-file') {
    const f = e.target.files[0]; e.target.value = '';
    if (f) openAvatarCrop(f);
  }
  const st = e.target.closest && e.target.closest('[data-set]');
  if (st) { Settings.set(st.dataset.set, st.type === 'checkbox' ? st.checked : st.value); if (st.dataset.set === 'sound' && st.checked) Sound.play('win'); }
});
Actions.editName = () => {
  const m = openModal({
    title: esc(t('name.title')), size: 'sm',
    body: `<form id="name-form" novalidate><label class="field"><span>${esc(t('name.label'))}</span><input id="name-input" class="input" maxlength="16" autocomplete="off" spellcheck="false" value="${esc(S.profile.username)}"><small class="field-hint">${esc(t('name.hint'))}</small><small class="field-error" id="name-err" role="alert"></small></label></form>`,
    footer: `<button class="btn btn-ghost" data-modal-close>${esc(t('common.cancel'))}</button><button class="btn btn-primary" id="name-save" type="button"><span class="btn-label">${esc(t('common.save'))}</span><span class="btn-spin"></span></button>`
  });
  const inp = $('#name-input', m.el), err = $('#name-err', m.el), btn = $('#name-save', m.el);
  inp.select();
  const validate = () => {
    const v = inp.value.trim(); let k = '';
    if (!CONFIG.usernameRe.test(v)) k = 'err.usernameFormat'; else if (v === S.profile.username) k = 'err.usernameSame';
    err.textContent = k ? t(k) : ''; inp.classList.toggle('invalid', !!k); return !k;
  };
  inp.oninput = validate;
  const save = async () => {
    if (!validate()) return;
    const v = inp.value.trim(); setLoading(btn, true); m.locked = true;
    try {
      try { await FB.changeUsername(S.user.uid, v, S.profile.username); S.profile.local = false; }
      catch (e) { if (e instanceof ApiError) throw e; console.warn(e); S.profile.local = true; toast({ type: 'warn', title: t('profile.localOnly') }); }
      S.profile.username = v; saveLocalProfile(); updateUserUi(); Bus.emit('profile');
      toast({ type: 'success', title: t('name.saved') }); m.locked = false; m.close();
    } catch (e) { m.locked = false; setLoading(btn, false); err.textContent = errText(e); inp.classList.add('invalid'); }
  };
  btn.onclick = save;
  $('#name-form', m.el).onsubmit = ev => { ev.preventDefault(); save(); };
};

/* ---- Profile ---- */
function sparkSvg(points, w = 640, h = 170) {
  if (points.length < 2) return '';
  const xs = points.map(p => p[0]), ys = points.map(p => p[1]);
  const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys), pad2 = 14;
  const X = x => pad2 + (x1 === x0 ? 0.5 : (x - x0) / (x1 - x0)) * (w - pad2 * 2);
  const Y = y => h - pad2 - (y1 === y0 ? 0.5 : (y - y0) / (y1 - y0)) * (h - pad2 * 2);
  const line = points.map((p, i) => `${i ? 'L' : 'M'}${X(p[0]).toFixed(1)},${Y(p[1]).toFixed(1)}`).join(' ');
  return `<svg class="spark" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" role="img" aria-label="${esc(t('wallet.history'))}"><defs><linearGradient id="spg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#43E0B0" stop-opacity=".28"/><stop offset="1" stop-color="#43E0B0" stop-opacity="0"/></linearGradient></defs><path d="${line} L${X(x1).toFixed(1)},${h} L${X(x0).toFixed(1)},${h} Z" fill="url(#spg)"/><path d="${line}" fill="none" stroke="#43E0B0" stroke-width="2" vector-effect="non-scaling-stroke" stroke-linejoin="round"/></svg>`;
}
function txRow(x) {
  const pos = x.amount >= 0;
  const ic = { entry: 'ticket', reward: 'trophy', deposit: 'arrow-down-to-line', withdrawal: 'arrow-up-from-line', refund: 'undo-2', bonus: 'gift', trade: 'candlestick-chart' }[x.type] || 'circle';
  return `<li class="tx"><span class="tx-ic">${icon(ic)}</span><span class="grow"><b>${esc(t(x.desc, x.params))}</b><small>${esc(t('tx.type.' + x.type))} · ${esc(fmtDateTime(x.ts))}</small></span><span class="status st-${x.status === 'pending' ? 'upcoming' : 'completed'}"><i class="dot"></i>${esc(t('tx.' + x.status))}</span><b class="num ${pos ? 'pos' : 'neg'}">${pos ? '\u25B2' : '\u25BC'} ${fmtMoney(x.amount, { sign: true })}</b></li>`;
}
Pages.profile = async ctx => {
  paint(ctx, `<div class="page">${skel(1, 200)}${skel(1, 260)}</div>`);
  const draw = async (swap) => {
    let d; try { d = await Api.getUserProfile(); } catch (e) { paint(ctx, errorState(e)); return; }
    const s = d.stats, h = S.data.tour.history, tab = PS.profTab;
    const tabs = ['overview', 'history', 'stats', 'ach'];
    let body = '';
    if (tab === 'overview') {
      body = `<section>${statsGrid(s)}</section>
        <div class="grid-2"><section class="card"><h3 class="h4">${icon('activity', 'ic-sm')}${esc(t('profile.activity'))}</h3>${S.data.txs.length ? `<ul class="list tx-list">${S.data.txs.slice(0, 6).map(txRow).join('')}</ul>` : emptyState('activity', 'profile.noActivity', 'profile.noActivityText')}</section>
        <section class="card"><h3 class="h4">${icon('award', 'ic-sm')}${esc(t('profile.achievements'))}</h3><div class="ach-mini">${ACHIEVEMENTS.map(a => `<span class="ach-dot ${S.data.ach[a.id] ? 'on' : ''}" title="${esc(t('ach.' + a.id + '.name'))}">${icon(a.icon)}</span>`).join('')}</div><p class="fine">${Object.keys(S.data.ach).length} / ${ACHIEVEMENTS.length} ${esc(t('ach.unlockedCount'))}</p><button class="btn btn-secondary btn-sm" data-act="profTab" data-k="ach">${esc(t('common.viewAll'))}</button></section></div>`;
    } else if (tab === 'history') {
      body = `<div class="card pad-0">${h.length ? `<div class="table-wrap"><table class="table"><thead><tr><th>${esc(t('nav.tournaments'))}</th><th>${esc(t('tr.date'))}</th><th class="num">${esc(t('res.position'))}</th><th class="num">${esc(t('res.return'))}</th><th class="num">${esc(t('res.prize'))}</th></tr></thead><tbody>${h.map(x => `<tr><td><a class="link" href="#/tournament/${x.id}">${esc(x.name)}</a></td><td>${esc(fmtDateTime(x.endAt * 1000))}</td><td class="num">#${x.my.rank}/${x.players}</td><td class="num ${x.my.ret >= 0 ? 'pos' : 'neg'}">${fmtPct(x.my.ret, 2, true)}</td><td class="num">${x.my.prize ? fmtMoney(x.my.prize) : '—'}</td></tr>`).join('')}</tbody></table></div>` : emptyState('history', 'profile.noHistory', 'profile.noHistoryText', `<a class="btn btn-secondary btn-sm" href="#/tournaments">${esc(t('hero.explore'))}</a>`)}</div>`;
    } else if (tab === 'stats') {
      const rows = Object.entries(s.byAsset);
      body = `<div class="stats-grid">
        ${statCard('repeat', 'ps.trades', fmtNum(s.trades), s.trades)}${statCard('percent', 'ps.winRate', s.trades ? fmtPct(s.tradeWinRate) : '—', s.trades ? s.tradeWinRate : null, 'pct')}
        ${statCard('trending-up', 'ps.won', fmtNum(s.won), s.won)}${statCard('trending-down', 'ps.lost', fmtNum(s.lost), s.lost)}
        ${statCard('coins', 'ps.pnl', fmtMoney(s.pnl, { sign: true }))}${statCard('sparkles', 'ps.bestTrade', s.bestTrade ? fmtMoney(s.bestTrade, { sign: true }) : '—')}</div>
        <div class="card pad-0">${rows.length ? `<div class="table-wrap"><table class="table"><thead><tr><th>${esc(t('tr.asset'))}</th><th class="num">${esc(t('ps.trades'))}</th><th class="num">${esc(t('ps.winRate'))}</th><th class="num">${esc(t('ps.pnl'))}</th></tr></thead><tbody>${rows.map(([k, o]) => `<tr><td><b>${ASSET_MAP[k].sym}</b> <em class="chip chip-otc">OTC</em></td><td class="num">${o.n}</td><td class="num">${fmtPct(o.won / o.n * 100, 0)}</td><td class="num ${o.pnl >= 0 ? 'pos' : 'neg'}">${fmtMoney(round2(o.pnl), { sign: true })}</td></tr>`).join('')}</tbody></table></div>` : emptyState('bar-chart-3', 'ps.empty', 'ps.emptyText', `<a class="btn btn-secondary btn-sm" href="#/trade">${esc(t('nav.trading'))}</a>`)}</div>`;
    } else {
      body = `<div class="ach-grid">${ACHIEVEMENTS.map(a => {
        const v = Math.min(a.val(s), a.max), on = !!S.data.ach[a.id];
        return `<div class="card ach ${on ? 'on' : 'locked'}"><span class="ach-ic">${icon(on ? a.icon : 'lock')}</span><div><b>${esc(t('ach.' + a.id + '.name'))}</b><p>${esc(t('ach.' + a.id + '.desc'))}</p><div class="progress"><span style="width:${v / a.max * 100}%"></span></div><small class="num">${on ? esc(t('ach.unlocked') + ' · ' + fmtDate(S.data.ach[a.id])) : `${Math.round(v)} / ${a.max}`}</small></div></div>`;
      }).join('')}</div>`;
    }
    paint(ctx, `<div class="page stagger">
      <section class="card profile-head">
        <div class="avatar-edit"><span class="avatar avatar-xl av-${hashStr(S.profile.username) % 5}">${S.profile.avatar ? `<img src="${esc(S.profile.avatar)}" alt="">` : esc(S.profile.username.slice(0, 2).toUpperCase())}</span><button class="icon-btn avatar-cam" type="button" data-act="pickAvatar" data-i18n-title="avatar.change" data-i18n-aria="avatar.change">${icon('camera')}</button></div>
        <div class="profile-meta">
          <div class="name-row"><h1 class="h2">${esc(S.profile.username)}</h1><button class="icon-btn" type="button" data-act="editName" data-i18n-title="name.title" data-i18n-aria="name.title">${icon('pencil', 'ic-sm')}</button></div>
          <div class="meta-row"><button class="chip chip-btn" type="button" data-act="copyId" data-v="${d.playerId}">${icon('copy', 'ic-xs')}${d.playerId}</button><span>${icon('calendar', 'ic-xs')}${esc(t('profile.registered'))} ${esc(fmtDate(S.data.createdAt))}</span></div>
          <div class="meta-row"><span class="chip">${icon('bar-chart-3', 'ic-xs')}${esc(t('stat.rank'))}: <b>${s.rank ? '#' + s.rank : '—'}</b></span><span class="chip">${icon('gauge', 'ic-xs')}${esc(t('stat.rating'))}: <b>${s.rating != null ? fmtNum(s.rating) : '—'}</b></span><span class="chip">${icon('trophy', 'ic-xs')}${esc(t('profile.bestResult'))}: <b>${s.best ? '#' + s.best : '—'}</b></span></div>
        </div>
        <div class="profile-nums"><div><small>${esc(t('stat.total'))}</small><b class="num">${fmtNum(s.total)}</b></div><div><small>${esc(t('stat.wins'))}</small><b class="num">${fmtNum(s.wins)}</b></div><div><small>${esc(t('profile.losses'))}</small><b class="num">${fmtNum(s.losses)}</b></div><div><small>${esc(t('stat.winRate'))}</small><b class="num">${s.total ? fmtPct(s.winRate) : '—'}</b></div></div>
      </section>
      <div class="tabs" role="tablist">${tabs.map(k => `<button class="tab ${tab === k ? 'active' : ''}" role="tab" aria-selected="${tab === k}" data-act="profTab" data-k="${k}">${esc(t('profile.tab.' + k))}</button>`).join('')}</div>
      <div class="tab-body">${body}</div></div>`, swap);
    animateCounts(ctx.v);
  };
  await draw(false);
  const redraw = () => draw(true);
  Actions.profTab = el => { PS.profTab = el.dataset.k; redraw(); };
  ctx.on('profile', redraw);
};

/* ---- Wallet ---- */
Actions.payUnavailable = el => openModal({
  title: esc(t(el.dataset.k === 'withdraw' ? 'wallet.withdraw' : 'wallet.deposit')), size: 'sm',
  body: `<div class="confirm-body"><span class="confirm-ic warn">${icon('plug-zap')}</span><div><b>${esc(t('wallet.unavailable'))}</b><p>${esc(t('wallet.unavailableText'))}</p></div></div>`,
  footer: `<button class="btn btn-primary" data-modal-close>${esc(t('common.close'))}</button>`
});
Actions.copyValue = async el => {
  const value = el.dataset.v || '';
  try { await navigator.clipboard.writeText(value); toast({ type: 'success', title: t('profile.copied') }); }
  catch (e) { toast({ type: 'warn', title: value }); }
};
Pages.wallet = async ctx => {
  const sub = ['history', 'deposit', 'withdraw'].includes(ctx.param) ? ctx.param : 'overview';
  paint(ctx, `<div class="page">${skel(1, 200)}${skel(1, 260)}</div>`);
  const types = ['all', 'entry', 'reward', 'deposit', 'withdrawal', 'refund', 'bonus', 'trade'];
  const draw = async (swap) => {
    let d; try { d = await Api.getWallet(); } catch (e) { paint(ctx, errorState(e)); return; }
    const pendingSum = round2(d.pending.reduce((s, x) => s + x.amount, 0));
    const txs = d.txs.filter(x => PS.walletFilter === 'all' || x.type === PS.walletFilter);
    const withdrawals = d.withdrawals || S.data.withdrawals || [], deposits = d.deposits || S.data.deposits || [];
    const tabs = `<div class="tabs"><a class="tab ${sub === 'overview' ? 'active' : ''}" href="#/wallet">${esc(t('wallet.overview'))}</a><a class="tab ${sub === 'deposit' ? 'active' : ''}" href="#/wallet/deposit">${esc(t('wallet.deposit'))}</a><a class="tab ${sub === 'withdraw' ? 'active' : ''}" href="#/wallet/withdraw">${esc(t('wallet.withdraw'))}</a><a class="tab ${sub === 'history' ? 'active' : ''}" href="#/wallet/history">${esc(t('wallet.historyTab'))}</a></div>`;
    const filters = `<div class="chips chips-filter" role="tablist">${types.map(k => `<button class="chip chip-btn ${PS.walletFilter === k ? 'active' : ''}" data-act="txFilter" data-k="${k}" role="tab" aria-selected="${PS.walletFilter === k}">${esc(k === 'all' ? t('common.all') : t('tx.type.' + k))}</button>`).join('')}</div>`;
    const txList = list => list.length ? `<ul class="list tx-list">${list.map(txRow).join('')}</ul>` : emptyState('receipt', 'wallet.noTx', 'wallet.noTxText');
    const requestsList = (list, deposit) => list.length ? `<div class="request-list">${list.map(r => { const st = r.status || 'pending'; const cls = st === 'completed' ? 'completed' : st === 'rejected' ? 'closed' : 'upcoming'; return `<article class="request-row"><div class="request-row-main"><div><b class="num">${esc(r.id)}</b><small>${esc(fmtDateTime(r.createdAt || r.ts || Date.now()))}</small></div><b class="num">${fmtMoney(Number(r.amount) || 0)}</b><span class="status st-${cls}"><i class="dot"></i>${esc(t('wallet.status.' + st))}</span></div>${!deposit ? `<small>${esc(r.currency || '')} · ${esc(r.network || '')} · ${esc(r.address || '')}</small>` : `<small>${esc(r.network || 'TRON TRC20')}</small>`}</article>`; }).join('')}</div>` : emptyState(deposit ? 'arrow-down-to-line' : 'arrow-up-from-line', 'wallet.noRequests');
    let body;
    const backendWarning = !CONFIG.apiBase ? `<div class="form-alert">${icon('shield-alert', 'ic-sm')}<span>${esc(t('wallet.unavailableText'))}</span></div>` : '';
    if (sub === 'history') body = `<div class="grid-2"><section class="card"><h2 class="h4">${icon('arrow-up-from-line', 'ic-sm')}${esc(t('wallet.historyWithdrawals'))}</h2>${requestsList(withdrawals, false)}</section><section class="card"><h2 class="h4">${icon('arrow-down-to-line', 'ic-sm')}${esc(t('wallet.historyDeposits'))}</h2>${requestsList(deposits, true)}</section></div><section class="card">${filters}${txList(txs)}</section>`;
    else if (sub === 'deposit') body = `<section class="card wallet-request-card"><h2 class="h3">${icon('arrow-down-to-line', 'ic-sm')}${esc(t('wallet.depositTitle'))}</h2><p class="muted">${esc(t('wallet.depositNotice'))}</p>${backendWarning}
      <form id="deposit-form" class="wallet-form"><label class="field"><span>${esc(t('wallet.depositAmount'))}</span><div class="amt-input"><span>$</span><input id="deposit-amount" class="input" type="number" min="0.01" step="0.01" inputmode="decimal" required></div></label>
        <div class="field"><span class="field-label">${esc(t('wallet.depositNetwork'))}</span><div class="readonly-value">Tron TRC20</div></div>
        <div class="field"><span class="field-label">${esc(t('wallet.depositAddress'))}</span><div class="copy-value"><code id="deposit-address">${DEPOSIT_ADDRESS}</code><button class="btn btn-ghost btn-sm" type="button" data-act="copyValue" data-v="${DEPOSIT_ADDRESS}">${icon('copy', 'ic-sm')}<span>${esc(t('wallet.copyAddress'))}</span></button></div></div>
        <div class="form-alert warning-alert">${icon('triangle-alert', 'ic-sm')}<span>${esc(t('wallet.depositExact'))}</span></div><p class="fine">${esc(t('wallet.depositWait'))}</p><div id="deposit-error" class="field-error" role="alert"></div>
        <button class="btn btn-primary" type="submit" ${!CONFIG.apiBase ? 'disabled' : ''}>${icon('arrow-down-to-line', 'ic-sm')}${esc(t('wallet.submitRequest'))}</button></form>
      <hr class="sep"><h3 class="h4">${esc(t('wallet.historyDeposits'))}</h3>${requestsList(deposits, true)}</section>`;
    else if (sub === 'withdraw') body = `<section class="card wallet-request-card"><h2 class="h3">${icon('arrow-up-from-line', 'ic-sm')}${esc(t('wallet.withdrawTitle'))}</h2><p class="muted">${esc(t('wallet.withdrawNotice'))}</p>${backendWarning}
      <form id="withdraw-form" class="wallet-form"><label class="field"><span>${esc(t('wallet.currency'))}</span><select id="withdraw-asset" class="input">${WITHDRAW_ASSETS.map(a => `<option value="${a}">${a}</option>`).join('')}</select></label>
        <label class="field"><span>${esc(t('wallet.network'))}</span><select id="withdraw-network" class="input"></select></label>
        <label class="field"><span>${esc(t('wallet.address'))}</span><input id="withdraw-address" class="input" type="text" autocomplete="off" spellcheck="false" required maxlength="180"></label>
        <label class="field"><span>${esc(t('wallet.amount'))}</span><div class="amt-input"><span>$</span><input id="withdraw-amount" class="input" type="number" min="10" step="0.01" inputmode="decimal" required></div></label>
        <div class="wallet-fee-summary"><div><span>${esc(t('wallet.fee'))}</span><b class="num" id="withdraw-fee">$0.00</b></div><div><span>${esc(t('wallet.net'))}</span><b class="num" id="withdraw-net">$0.00</b></div></div>
        <div id="withdraw-error" class="field-error" role="alert"></div><button class="btn btn-primary" type="submit" ${!CONFIG.apiBase ? 'disabled' : ''}>${icon('shield-check', 'ic-sm')}${esc(t('wallet.submitRequest'))}</button>
      </form><hr class="sep"><h3 class="h4">${esc(t('wallet.historyWithdrawals'))}</h3>${requestsList(withdrawals, false)}</section>`;
    else body = `
      <div class="grid-main">
        <section class="card wallet-card">
          <div class="wallet-top"><div><small class="label">${icon('wallet', 'ic-xs')}${esc(t('wallet.virtual'))}</small><b class="big num" data-count="${d.balance}" data-fmt="money">${fmtMoney(d.balance)}</b></div></div>
          <p class="fine">${esc(t('wallet.virtualHint'))}</p>
          <div class="wallet-mini"><div><small>${esc(t('wallet.available'))}</small><b class="num">${fmtMoney(d.balance)}</b></div><div><small>${esc(t('wallet.inPlay'))}</small><b class="num">${fmtMoney(pendingSum)}</b></div></div>
          <div class="spark-wrap"><small class="label">${esc(t('wallet.history'))}</small>${d.log.length >= 2 ? sparkSvg(d.log.slice(-120)) : `<div class="spark-empty">${esc(t('wallet.noHistory'))}</div>`}</div>
        </section>
        <section class="card wallet-real">
          <div class="wallet-top"><div><small class="label">${icon('landmark', 'ic-xs')}${esc(t('wallet.real'))}</small><b class="big num">${fmtMoney(d.balance)}</b></div></div>
          <p class="fine">${esc(t('wallet.realHint'))}</p>
          <div class="btn-row"><a class="btn btn-secondary" href="#/wallet/deposit">${icon('arrow-down-to-line', 'ic-sm')}<span>${esc(t('wallet.deposit'))}</span></a><a class="btn btn-primary" href="#/wallet/withdraw">${icon('arrow-up-from-line', 'ic-sm')}<span>${esc(t('wallet.withdraw'))}</span></a></div>
          <div class="separate">${icon('shield-check', 'ic-sm')}<span>${esc(t('wallet.separate'))}</span></div>
        </section>
      </div>
      <div class="grid-main">
        <section class="card"><div class="sec-head"><h3 class="h4">${esc(t('wallet.recent'))}</h3><a class="link" href="#/wallet/history">${esc(t('common.viewAll'))}</a></div>${txList(d.txs.slice(0, 6))}</section>
        <section class="card"><h3 class="h4">${esc(t('wallet.pending'))}</h3>${d.pending.length ? `<ul class="list">${d.pending.map(x => `<li class="tx"><span class="tx-ic">${icon('hourglass')}</span><span class="grow"><b>${ASSET_MAP[x.asset].sym} · ${esc(t('dir.' + x.dir))}</b><small>${esc(t('wallet.closesAt'))} ${esc(fmtTime(x.expTs * 1000))}</small></span><b class="num">${fmtMoney(-x.amount)}</b></li>`).join('')}</ul>` : emptyState('hourglass', 'wallet.noPending', 'wallet.noPendingText')}</section>
      </div>`;
    paint(ctx, `<div class="page stagger"><div class="page-head"><div><h1 class="h2">${esc(t('nav.wallet'))}</h1><p class="muted">${esc(t('wallet.subtitle'))}</p></div></div>${tabs}${body}</div>`, swap);
    animateCounts(ctx.v);
  };
  await draw(false);
  const redraw = () => draw(true);
  Actions.txFilter = el => { PS.walletFilter = el.dataset.k; redraw(); };
  if (sub === 'deposit') {
    const form = $('#deposit-form', ctx.v);
    if (form) form.onsubmit = async ev => {
      ev.preventDefault();
      const raw = Number($('#deposit-amount', ctx.v).value), amount = round2(raw), error = $('#deposit-error', ctx.v);
      error.textContent = '';
      if (!(amount > 0) || Math.abs(amount - raw) > 1e-8) { error.textContent = t('err.exact_cents'); return; }
      const btn = $('button[type=submit]', form); setLoading(btn, true);
      try { const req = await Api.createDepositRequest({ amount }); toast({ type: 'success', title: t('wallet.depositPending'), text: req.id }); await draw(true); }
      catch (e) { error.textContent = errText(e); }
      setLoading(btn, false);
    };
  }
  if (sub === 'withdraw') {
    const form = $('#withdraw-form', ctx.v), assetSel = $('#withdraw-asset', ctx.v), networkSel = $('#withdraw-network', ctx.v), amountInput = $('#withdraw-amount', ctx.v);
    const updateNetworks = () => { networkSel.innerHTML = (WITHDRAW_NETWORKS[assetSel.value] || []).map(n => `<option value="${esc(n)}">${esc(n)}</option>`).join(''); };
    const updateFee = () => { const amount = Number(amountInput.value) || 0; $('#withdraw-fee', ctx.v).textContent = fmtMoney(round2(amount * 0.1)); $('#withdraw-net', ctx.v).textContent = fmtMoney(round2(amount * 0.9)); };
    updateNetworks(); updateFee(); assetSel.onchange = updateNetworks; amountInput.oninput = updateFee;
    if (form) form.onsubmit = ev => {
      ev.preventDefault();
      const amountRaw = Number(amountInput.value), amount = round2(amountRaw), currency = assetSel.value, network = networkSel.value, address = $('#withdraw-address', ctx.v).value.trim(), error = $('#withdraw-error', ctx.v);
      error.textContent = '';
      if (!(amount >= 10)) { error.textContent = t('wallet.minimum'); return; }
      if (Math.abs(amount - amountRaw) > 1e-8) { error.textContent = t('err.exact_cents'); return; }
      if (!WITHDRAW_ASSETS.includes(currency) || !(WITHDRAW_NETWORKS[currency] || []).includes(network) || !address) { error.textContent = t('err.invalid_withdrawal'); return; }
      if (amount > Number(d.balance || 0)) { error.textContent = t('err.insufficient'); return; }
      const fee = round2(amount * 0.1), receive = round2(amount - fee), state = { seconds: 9, submitted: false };
      const m = openModal({
        title: esc(t('wallet.confirmAddress')), size: 'sm',
        body: `<div class="withdraw-confirm"><dl class="kv kv-col"><div><dt>${esc(t('wallet.amount'))}</dt><dd>${fmtMoney(amount)}</dd></div><div><dt>${esc(t('wallet.currency'))}</dt><dd>${esc(currency)}</dd></div><div><dt>${esc(t('wallet.network'))}</dt><dd>${esc(network)}</dd></div><div><dt>${esc(t('wallet.address'))}</dt><dd class="admin-address">${esc(address)}</dd></div><div><dt>${esc(t('wallet.fee'))}</dt><dd>${fmtMoney(fee)}</dd></div><div><dt>${esc(t('wallet.net'))}</dt><dd>${fmtMoney(receive)}</dd></div></dl><div class="form-alert warning-alert">${icon('triangle-alert', 'ic-sm')}<span>${esc(t('wallet.irreversible'))}</span></div></div>`,
        footer: `<button class="btn btn-ghost" type="button" data-modal-close>${esc(t('common.cancel'))}</button><button class="btn btn-primary" id="withdraw-confirm" type="button" disabled>${esc(t('wallet.waitSeconds', { n: 9 }))}</button>`,
        onClose: () => clearInterval(state.timer)
      });
      const ok = $('#withdraw-confirm', m.el);
      state.timer = setInterval(() => {
        state.seconds--;
        if (state.seconds <= 0) { clearInterval(state.timer); ok.disabled = false; ok.textContent = t('wallet.confirmOk'); }
        else ok.textContent = t('wallet.waitSeconds', { n: state.seconds });
      }, 1000);
      ok.onclick = async () => {
        if (ok.disabled || state.submitted) return;
        state.submitted = true; setLoading(ok, true);
        try { const req = await Api.createWithdrawal({ amount, currency, network, address }); m.close(); toast({ type: 'success', title: t('wallet.requestSent'), text: req.id }); go('#/wallet/history'); }
        catch (e) { state.submitted = false; setLoading(ok, false); error.textContent = errText(e); m.close(); }
      };
    };
  }
  ctx.on('trades', redraw);
  ctx.on('walletRequests', redraw);
};

/* ---- Notifications ---- */
Pages.notifications = async ctx => {
  paint(ctx, `<div class="page">${skel(5, 70)}</div>`);
  const draw = async (swap) => {
    let d; try { d = await Api.getNotifications(); } catch (e) { paint(ctx, errorState(e)); return; }
    const unread = d.items.filter(x => !x.read).length;
    const items = d.items.filter(x => PS.notifFilter === 'all' || !x.read);
    paint(ctx, `<div class="page stagger"><div class="page-head"><div><h1 class="h2">${esc(t('nav.notifications'))}</h1><p class="muted">${unread ? esc(t('notif.unread', { n: unread })) : esc(t('notif.allRead'))}</p></div>
      <div class="btn-row"><div class="tabs tabs-pill"><button class="tab ${PS.notifFilter === 'all' ? 'active' : ''}" data-act="nFilter" data-k="all">${esc(t('common.all'))}</button><button class="tab ${PS.notifFilter === 'unread' ? 'active' : ''}" data-act="nFilter" data-k="unread">${esc(t('notif.unreadTab'))}</button></div>
      <button class="btn btn-secondary" data-act="markAllRead" ${unread ? '' : 'disabled'}>${icon('check-check', 'ic-sm')}<span>${esc(t('notif.markAll'))}</span></button></div></div>
      <div class="card pad-0">${items.length ? `<ul class="notif-list">${items.map(n => `<li><button class="notif ${n.read ? '' : 'unread'}" type="button" data-act="readNotif" data-id="${n.id}"><span class="notif-ic">${icon(notifIcon(n.type))}</span><span class="grow"><b>${esc(t('notif.' + n.type + '.title', n.params))}</b><small>${esc(t('notif.' + n.type + '.body', n.params))}</small></span><span class="notif-time">${esc(relTime(n.ts))}${n.read ? '' : `<i class="dot dot-new" aria-label="${esc(t('notif.new'))}"></i>`}</span></button></li>`).join('')}</ul>` : emptyState('bell-off', 'notif.emptyTitle', 'notif.emptyText')}</div></div>`, swap);
  };
  await draw(false);
  const redraw = () => draw(true);
  Actions.nFilter = el => { PS.notifFilter = el.dataset.k; redraw(); };
  Actions.markAllRead = () => { S.data.notifs.forEach(n => { n.read = true; }); persist(); Bus.emit('notifs'); toast({ type: 'success', title: t('notif.markedAll') }); redraw(); };
  Actions.readNotif = el => { const n = S.data.notifs.find(x => x.id === el.dataset.id); if (n && !n.read) { n.read = true; persist(); Bus.emit('notifs'); redraw(); } };
};

/* ---- Settings ---- */
function deviceInfo() {
  const ua = navigator.userAgent;
  const b = /Edg\//.test(ua) ? 'Edge' : /OPR\//.test(ua) ? 'Opera' : /Chrome\//.test(ua) ? 'Chrome' : /Firefox\//.test(ua) ? 'Firefox' : /Safari\//.test(ua) ? 'Safari' : 'Browser';
  const o = /Windows/.test(ua) ? 'Windows' : /Android/.test(ua) ? 'Android' : /iPhone|iPad/.test(ua) ? 'iOS' : /Mac OS/.test(ua) ? 'macOS' : /Linux/.test(ua) ? 'Linux' : '';
  return b + (o ? ' · ' + o : '');
}
const toggleRow = (k, labelKey, descKey, checked) => `<div class="setting"><div><b>${esc(t(labelKey))}</b>${descKey ? `<small>${esc(t(descKey))}</small>` : ''}</div><label class="switch"><input type="checkbox" data-set="${k}" ${checked ? 'checked' : ''} aria-label="${esc(t(labelKey))}"><span></span></label></div>`;
Actions.signOutAll = async () => {
  const ok = await confirmDialog({ title: t('set.signoutAll'), text: t('set.signoutAllHint'), confirm: t('set.signoutAll'), danger: true, icon: 'log-out' });
  if (!ok) return;
  try { await Api.revokeAllSessions(); await FB.signOut(); toast({ type: 'success', title: t('nav.logout') }); }
  catch (e) { openModal({ title: esc(t('set.signoutAll')), size: 'sm', body: `<div class="form-alert">${icon('alert-triangle', 'ic-sm')}<span>${esc(e.code === 'session_revoke_backend_required' ? t('set.signoutAllUnavail') : errText(e))}</span></div>`, footer: `<button class="btn btn-primary" data-modal-close>${esc(t('common.close'))}</button>` }); }
};
Actions.unavailable = el => openModal({
  title: esc(t(el.dataset.t)), size: 'sm',
  body: `<div class="confirm-body"><span class="confirm-ic warn">${icon('plug-zap')}</span><div><b>${esc(t('wallet.unavailable'))}</b><p>${esc(t(el.dataset.d))}</p></div></div>`,
  footer: `<button class="btn btn-primary" data-modal-close>${esc(t('common.close'))}</button>`
});
Actions.resetDemo = async () => {
  const ok = await confirmDialog({ title: t('reset.title'), text: t('reset.text'), confirm: t('reset.confirm'), danger: true });
  if (!ok) return;
  Object.keys(localStorage).filter(k => k === 'pulse.data.' + S.user.uid).forEach(k => localStorage.removeItem(k));
  S.data = defaultData();
  if (!CONFIG.apiBase && isAdminUser()) { S.data.adminSeeded = true; setBalance(1000); addTx({ type: 'bonus', amount: 1000, desc: 'tx.bonus' }); }
  else grantWelcome(true);
  persistNow();
  toast({ type: 'success', title: t('reset.done') });
  updateBalanceUi(); updateNotifBadge(); go('#/dashboard');
};
Pages.settings = async ctx => {
  const d = Settings.d, lang = I18N.getLang();
  paint(ctx, `<div class="page stagger">
    <div class="page-head"><div><h1 class="h2">${esc(t('nav.settings'))}</h1><p class="muted">${esc(t('set.subtitle'))}</p></div></div>
    <div class="settings-grid">
      <section class="card"><h3 class="h4">${icon('user-round', 'ic-sm')}${esc(t('set.account'))}</h3>
        <div class="setting"><div class="who">${avatarHtml(S.profile.username, S.profile.avatar, 'lg')}<div><b>${esc(S.profile.username)}</b><small>${esc(t('set.publicNote'))}</small></div></div><div class="btn-row"><button class="btn btn-secondary btn-sm" data-act="pickAvatar">${icon('camera', 'ic-sm')}<span>${esc(t('avatar.change'))}</span></button>${S.profile.avatar ? `<button class="btn btn-ghost btn-sm" data-act="removeAvatar">${esc(t('avatar.remove'))}</button>` : ''}</div></div>
        <div class="setting"><div><b>${esc(t('name.label'))}</b><small>${esc(S.profile.username)}</small></div><button class="btn btn-secondary btn-sm" data-act="editName">${icon('pencil', 'ic-sm')}<span>${esc(t('common.edit'))}</span></button></div>
        <div class="setting"><div><b>${esc(t('set.email'))}</b><small>${esc(S.user.email || '—')}</small></div><span class="chip">${icon('lock', 'ic-xs')}${esc(t('set.google'))}</span></div>
        <div class="setting"><div><b>${esc(t('set.password'))}</b><small>${esc(t('security.passwordConfigured'))}</small></div><span class="chip">${icon('lock', 'ic-xs')}${esc(t('security.deviceOnly'))}</span></div>
        ${S.profile.local ? `<div class="form-alert">${icon('alert-triangle', 'ic-sm')}<span>${esc(t('profile.localOnly'))}</span></div>` : ''}
      </section>
      <section class="card"><h3 class="h4">${icon('palette', 'ic-sm')}${esc(t('set.appearance'))}</h3>
        <div class="theme-row"><div class="theme-opt active">${icon('moon')}<b>${esc(t('set.dark'))}</b><small>${esc(t('set.default'))}</small></div><div class="theme-opt disabled" aria-disabled="true">${icon('sun')}<b>${esc(t('set.light'))}</b><small>${esc(t('set.soon'))}</small></div></div>
        <h3 class="h4 mt">${icon('languages', 'ic-sm')}${esc(t('set.language'))}</h3>
        <div class="theme-row"><button class="theme-opt ${lang === 'ru' ? 'active' : ''}" data-lang="ru"><span class="lang-badge">RU</span><b>Русский</b></button><button class="theme-opt ${lang === 'en' ? 'active' : ''}" data-lang="en"><span class="lang-badge">EN</span><b>English</b></button></div>
        <h3 class="h4 mt">${icon('volume-2', 'ic-sm')}${esc(t('set.sound'))}</h3>
        ${toggleRow('sound', 'set.soundTrades', 'set.soundTradesHint', d.sound)}
      </section>
      <section class="card"><h3 class="h4">${icon('bell', 'ic-sm')}${esc(t('set.notifications'))}</h3>
        ${toggleRow('notifTournaments', 'set.nTournaments', 'set.nTournamentsHint', d.notifTournaments)}
        ${toggleRow('notifResults', 'set.nResults', 'set.nResultsHint', d.notifResults)}
        ${toggleRow('notifNews', 'set.nNews', 'set.nNewsHint', d.notifNews)}
      </section>
      <section class="card"><h3 class="h4">${icon('shield-check', 'ic-sm')}${esc(t('set.security'))}</h3>
        <div class="setting"><div class="who"><span class="stat-ic">${icon('monitor')}</span><div><b>${esc(deviceInfo())}</b><small>${esc(t('set.lastSignIn'))}: ${esc(S.user.last ? fmtDateTime(new Date(S.user.last).getTime()) : '—')}</small></div></div><span class="chip chip-ok"><i class="dot dot-ok"></i>${esc(t('set.thisDevice'))}</span></div>
        <div class="setting"><div><b>${esc(t('security.pin'))}</b><small>${esc(t(LS.get(pinKey(S.user.uid), null) ? 'security.pinEnabled' : 'security.pinDisabled'))}</small></div><button class="btn btn-secondary btn-sm" data-act="configurePin">${esc(t(LS.get(pinKey(S.user.uid), null) ? 'security.changePin' : 'security.setPin'))}</button></div>
        <div class="setting"><div><b>${esc(t('set.signoutAll'))}</b><small>${esc(t('set.signoutAllHint'))}</small></div><button class="btn btn-secondary btn-sm" data-act="signOutAll">${esc(t('common.manage'))}</button></div>
        <ul class="bullets">${[1, 2, 3].map(i => `<li>${esc(t('set.sec' + i))}</li>`).join('')}</ul>
        <button class="btn btn-danger btn-block" data-act="logout">${icon('log-out', 'ic-sm')}<span>${esc(t('nav.logout'))}</span></button>
      </section>
      <section class="card danger-zone"><h3 class="h4">${icon('triangle-alert', 'ic-sm')}${esc(t('set.danger'))}</h3>
        <div class="setting"><div><b>${esc(t('reset.title'))}</b><small>${esc(t('reset.hint'))}</small></div><button class="btn btn-danger btn-sm" data-act="resetDemo">${esc(t('reset.confirm'))}</button></div></section>
    </div></div>`);
  ctx.on('profile', () => renderRoute({ soft: true, noFocus: true }));
};

/* ---- Support ---- */
Pages.support = async ctx => {
  const fbOk = FB.ready, local = S.profile.local;
  paint(ctx, `<div class="page stagger">
    <div class="page-head"><div><h1 class="h2">${esc(t('nav.support'))}</h1><p class="muted">${esc(t('sup.subtitle'))}</p></div></div>
    <div class="grid-main">
      <section class="card"><h3 class="h4">${icon('circle-help', 'ic-sm')}${esc(t('sup.faq'))}</h3>
        <div class="faq">${[1, 2, 3, 4, 5, 6].map(i => `<details><summary>${esc(t('faq.q' + i))}${icon('chevron-down', 'ic-sm')}</summary><p>${esc(t('faq.a' + i, { fee: fmtMoney(TC.entryFee), bonus: fmtMoney(CONFIG.welcomeBonus, { dec: 0 }) }))}</p></details>`).join('')}</div>
      </section>
      <div class="stack">
        <section class="card"><h3 class="h4">${icon('message-square', 'ic-sm')}${esc(t('sup.contact'))}</h3>
          <form id="ticket-form" novalidate>
            <label class="field"><span>${esc(t('sup.subject'))}</span><input class="input" id="tk-subject" maxlength="80" autocomplete="off"><small class="field-error" id="tk-subject-e"></small></label>
            <label class="field"><span>${esc(t('sup.message'))}</span><textarea class="input" id="tk-message" rows="4" maxlength="1000"></textarea><small class="field-error" id="tk-message-e"></small></label>
            <div class="form-alert" id="tk-alert" role="alert" hidden></div>
            <button class="btn btn-primary btn-block" type="submit"><span class="btn-label">${esc(t('sup.send'))}</span><span class="btn-spin"></span></button>
          </form></section>
        <section class="card"><h3 class="h4">${icon('activity', 'ic-sm')}${esc(t('sup.status'))}</h3>
          <ul class="status-list">
            <li><span>${esc(t('sup.stAuth'))}</span><span class="status st-${fbOk ? 'live' : 'closed'}"><i class="dot"></i>${esc(t(fbOk ? 'sup.ok' : 'sup.down'))}</span></li>
            <li><span>${esc(t('sup.stProfile'))}</span><span class="status st-${local ? 'closed' : 'live'}"><i class="dot"></i>${esc(t(local ? 'sup.local' : 'sup.ok'))}</span></li>
            <li><span>${esc(t('sup.stMarket'))}</span><span class="status st-live"><i class="dot"></i>${esc(t('sup.ok'))}</span></li>
            <li><span>${esc(t('sup.stPay'))}</span><span class="status st-upcoming"><i class="dot"></i>${esc(t('wallet.notConfigured'))}</span></li>
          </ul></section>
        <section class="card"><h3 class="h4">${icon('scale', 'ic-sm')}${esc(t('sup.legal'))}</h3>
          <div class="btn-row"><button class="btn btn-secondary btn-sm" data-act="terms">${esc(t('auth.terms.link'))}</button><button class="btn btn-secondary btn-sm" data-act="privacy">${esc(t('auth.privacy.link'))}</button></div>
          <p class="fine">${esc(t('sup.attribution'))} <a class="link" href="https://www.tradingview.com/" target="_blank" rel="noopener noreferrer">TradingView Lightweight Charts\u2122</a>.</p></section>
      </div></div></div>`);
  const f = $('#ticket-form');
  f.onsubmit = async ev => {
    ev.preventDefault();
    const s = $('#tk-subject').value.trim(), m = $('#tk-message').value.trim(), btn = $('button[type=submit]', f), al = $('#tk-alert');
    $('#tk-subject-e').textContent = s.length < 3 ? t('err.subjectShort') : '';
    $('#tk-message-e').textContent = m.length < 10 ? t('err.messageShort') : '';
    if (s.length < 3 || m.length < 10) return;
    setLoading(btn, true); al.hidden = true;
    try {
      const r = await Api.submitTicket({ subject: s, message: m });
      f.reset(); toast({ type: 'success', title: t('sup.sent'), text: r.id });
    } catch (e) { al.innerHTML = icon('alert-triangle', 'ic-sm') + '<span>' + esc(errText(e)) + '</span>'; al.hidden = false; refreshIcons(); }
    setLoading(btn, false);
  };
};

/* ---- Opt-in bot demo tournament (ephemeral, never enters real tournament data) ---- */
const DemoCup = {
  session: null,
  start() {
    if (this.session) return this.session;
    const now = Clock.now(), r = mulberry32(hashStr(S.user.uid + '|' + Date.now()));
    const bots = BOT_NAMES.slice(0, 7).map((name, i) => ({ name, fin: (r() - 0.35) * 38, amp: 0.08 + r() * 0.12, freq: 2 + r() * 5, phase: r() * Math.PI * 2 + i * 0.18 }));
    this.session = { id: uid('demo'), startAt: now, endAt: now + TC.durationSec, balance: TC.startBalance, restored: false, bots, trades: [], ended: false };
    Bus.emit('demo'); return this.session;
  },
  end() { this.session = null; Bus.emit('demo'); },
  restore() {
    const s = this.session;
    if (!s || s.balance > 0 || s.restored) throw new ApiError('restore_unavailable');
    s.balance = TC.startBalance; s.restored = true; Bus.emit('demo'); return s;
  },
  place({ asset, dir, amount, expSec }) {
    const s = this.session, a = ASSET_MAP[asset];
    if (!s || !a || !['up', 'down'].includes(dir)) throw new ApiError('demo_not_live');
    amount = round2(Number(amount));
    if (!(amount >= CONFIG.minTrade) || amount > CONFIG.maxTrade || !EXPIRIES.includes(Number(expSec))) throw new ApiError('invalid_amount');
    if (amount > s.balance) throw new ApiError('insufficient');
    if (s.trades.filter(x => x.status === 'active').length >= CONFIG.maxActiveTrades) throw new ApiError('too_many_trades');
    const now = Clock.now();
    if (now + Number(expSec) > s.endAt) throw new ApiError('expiry_after_end');
    const trade = { id: uid('dt'), asset, dir, amount, entry: Market.rnd(a, Market.priceAt(a, now)), entryTs: now, expTs: now + Number(expSec), payout: payoutOf(a), status: 'active', result: 0, exit: null };
    s.balance = round2(s.balance - amount); s.trades.unshift(trade); Bus.emit('demo'); return trade;
  },
  tick(now) {
    const s = this.session; if (!s) return;
    let changed = false;
    s.trades.forEach(tr => {
      if (tr.status !== 'active' || tr.expTs > now) return;
      const a = ASSET_MAP[tr.asset]; tr.exit = Market.rnd(a, Market.priceAt(a, tr.expTs));
      if (tr.exit === tr.entry) { tr.status = 'draw'; tr.result = 0; s.balance = round2(s.balance + tr.amount); }
      else if (tr.dir === 'up' ? tr.exit > tr.entry : tr.exit < tr.entry) {
        tr.status = 'won'; tr.result = round2(tr.amount * tr.payout / 100); s.balance = round2(s.balance + tr.amount + tr.result);
      } else { tr.status = 'lost'; tr.result = -tr.amount; }
      changed = true;
    });
    if (now >= s.endAt) { this.end(); return; }
    if (changed) Bus.emit('demo');
  },
  ranking(now = Clock.now()) {
    const s = this.session; if (!s) return [];
    const rows = [{ name: S.profile.username, equity: round2(s.balance + s.trades.filter(x => x.status === 'active').reduce((sum, x) => sum + x.amount, 0)), me: true }];
    s.bots.forEach(b => rows.push({ name: b.name, equity: botEquity(s, b, now), bot: true }));
    return rows.sort((a, b) => b.equity - a.equity).map((x, i) => Object.assign(x, { rank: i + 1 }));
  }
};
function demoChart(asset) {
  const bars = Market.bars(asset, 0, Clock.now(), 55), W = 820, H = 250, pad = 18;
  const lo = Math.min(...bars.map(x => x.l)), hi = Math.max(...bars.map(x => x.h)), span = Math.max(hi - lo, Number.EPSILON);
  const xy = (v, i) => [pad + i * (W - 2 * pad) / (bars.length - 1), pad + (hi - v) * (H - 2 * pad) / span];
  const path = bars.map((b, i) => { const p = xy(b.c, i); return (i ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1); }).join(' ');
  const end = xy(bars[bars.length - 1].c, bars.length - 1);
  return `<svg class="demo-chart-svg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-label="${esc(asset.sym)} demo price chart"><path class="demo-gridline" d="M0 25H${W} M0 90H${W} M0 155H${W} M0 220H${W}"/><path class="demo-price-path" d="${path}"/><circle class="demo-price-dot" cx="${end[0]}" cy="${end[1]}" r="4"/></svg>`;
}
function demoTradesHtml(s) {
  if (!s.trades.length) return emptyState('candlestick-chart', 'demo.noTrades');
  return `<div class="demo-trades">${s.trades.slice(0, 8).map(tr => `<div class="demo-trade-row"><span class="pill ${tr.dir}">${tr.dir === 'up' ? '▲' : '▼'} ${esc(t('dir.' + tr.dir))}</span><b>${esc(ASSET_MAP[tr.asset].sym)}</b><small>${tr.status === 'active' ? `${esc(t('tr.closesAt'))} ${esc(fmtTime(tr.expTs * 1000))}` : esc(t('hs.' + tr.status))}</small><strong class="num ${tr.result > 0 ? 'pos' : tr.result < 0 ? 'neg' : ''}">${tr.status === 'active' ? fmtClock(tr.expTs - Clock.now()) : fmtMoney(tr.result, { sign: true })}</strong></div>`).join('')}</div>`;
}
Pages.demo = async ctx => {
  const draw = (swap) => {
    const s = DemoCup.session;
    if (!s) {
      paint(ctx, `<div class="page stagger"><div class="page-head"><div><h1 class="h2">${esc(t('demo.title'))}</h1><p class="muted">${esc(t('demo.subtitle'))}</p></div></div><section class="card demo-empty-card"><span class="demo-mark">${icon('bot')}</span><h2 class="h3">${esc(t('demo.waiting'))}</h2><p class="fine">${esc(t('demo.free'))}</p><button class="btn btn-primary" type="button" data-act="demoStart">${icon('play', 'ic-sm')}${esc(t('demo.start'))}</button></section></div>`, swap);
      return;
    }
    const rows = DemoCup.ranking();
    const asset = ASSET_MAP[Settings.d.asset] || ASSETS[0];
    paint(ctx, `<div class="page stagger demo-page"><div class="page-head"><div><h1 class="h2">${esc(t('demo.title'))}</h1><p class="muted">${esc(t('demo.active'))}</p></div><button class="btn btn-danger btn-sm" type="button" data-act="demoEnd">${icon('square-stop', 'ic-sm')}${esc(t('demo.end'))}</button></div>
      <div class="form-alert demo-warning">${icon('info', 'ic-sm')}<span>${esc(t('demo.free'))}</span></div>
      <section class="demo-summary"><div class="stat"><span class="stat-ic">${icon('wallet')}</span><div><small>${esc(t('demo.balance'))}</small><b class="num" id="demo-balance">${fmtMoney(s.balance)}</b></div></div><div class="stat"><span class="stat-ic">${icon('timer')}</span><div><small>${esc(t('demo.time'))}</small><b class="num" id="demo-time">${fmtClock(s.endAt - Clock.now())}</b></div></div><div class="stat"><span class="stat-ic">${icon('users')}</span><div><small>${esc(t('t.players'))}</small><b class="num">${rows.length}</b></div></div></section>
      <div class="demo-grid"><div class="stack"><section class="card demo-market"><div class="demo-market-top"><label class="field"><span>${esc(t('tr.asset'))}</span><select id="demo-asset" class="input">${ASSETS.map(a => `<option value="${a.id}" ${a.id === asset.id ? 'selected' : ''}>${esc(a.sym)}</option>`).join('')}</select></label><div><small class="label">${esc(t('tr.now'))}</small><b id="demo-price" class="num">${fmtPrice(asset, Market.rnd(asset, Market.priceAt(asset, Clock.now())))}</b></div><span class="chip chip-pay">${esc(t('tr.payout'))} <b id="demo-payout">${payoutOf(asset)}%</b></span></div>${demoChart(asset)}
        <form id="demo-trade-form" class="demo-trade-controls"><label class="field"><span>${esc(t('tr.amount'))}</span><input id="demo-amount" class="input" type="number" min="1" step="0.01" value="10" inputmode="decimal"></label><label class="field"><span>${esc(t('tr.expiration'))}</span><select id="demo-expiry" class="input">${[30, 60, 120, 300].map(x => `<option value="${x}">${durLabel(x)}</option>`).join('')}</select></label><div class="demo-trade-buttons"><button class="trade-btn up" type="button" data-act="demoTrade" data-dir="up"><span class="tb-ic">${icon('arrow-up')}</span><span class="tb-txt"><b>${esc(t('tr.buyUp'))}</b><small>${payoutOf(asset)}%</small></span></button><button class="trade-btn down" type="button" data-act="demoTrade" data-dir="down"><span class="tb-ic">${icon('arrow-down')}</span><span class="tb-txt"><b>${esc(t('tr.sellDown'))}</b><small>${payoutOf(asset)}%</small></span></button></div><div id="demo-error" class="field-error" role="alert"></div></form></section><section class="card"><div class="sec-head"><h2 class="h4">${esc(t('tr.history'))}</h2><button class="btn btn-secondary btn-sm" type="button" data-act="demoRestore" ${s.balance > 0 || s.restored ? 'hidden' : ''}>${icon('rotate-ccw', 'ic-sm')}${esc(t('demo.restore'))}</button></div>${demoTradesHtml(s)}</section></div>
      <section class="card demo-leaderboard"><h2 class="h4">${icon('trophy', 'ic-sm')}${esc(t('demo.bots'))}</h2><div id="demo-standings">${standingsHtml(rows)}</div></section></div></div>`, swap);
    const assetSel = $('#demo-asset', ctx.v);
    assetSel.onchange = () => { Settings.set('asset', assetSel.value); draw(true); };
  };
  const updateLive = () => {
    const s = DemoCup.session; if (!s || !ctx.alive()) return;
    const timer = $('#demo-time', ctx.v); if (timer) timer.textContent = fmtClock(s.endAt - Clock.now());
    const balance = $('#demo-balance', ctx.v); if (balance) balance.textContent = fmtMoney(s.balance);
    const asset = ASSET_MAP[$('#demo-asset', ctx.v)?.value || Settings.d.asset] || ASSETS[0];
    const price = $('#demo-price', ctx.v); if (price) price.textContent = fmtPrice(asset, Market.rnd(asset, Market.priceAt(asset, Clock.now())));
    const payout = $('#demo-payout', ctx.v); if (payout) payout.textContent = payoutOf(asset) + '%';
    const svg = $('.demo-chart-svg', ctx.v); if (svg) svg.outerHTML = demoChart(asset);
    const board = $('#demo-standings', ctx.v); if (board) board.innerHTML = standingsHtml(DemoCup.ranking());
    const trades = $('.demo-trades', ctx.v); if (trades && DemoCup.session) trades.outerHTML = demoTradesHtml(DemoCup.session);
  };
  draw(false);
  Actions.demoStart = () => DemoCup.start();
  Actions.demoEnd = async () => { if (await confirmDialog({ title: t('demo.end'), text: t('demo.ended'), confirm: t('demo.end'), danger: true })) DemoCup.end(); };
  Actions.demoRestore = () => { try { DemoCup.restore(); toast({ type: 'success', title: t('demo.restoreDone') }); } catch (e) { toast({ type: 'warn', title: errText(e) }); } };
  Actions.demoTrade = async el => {
    const form = $('#demo-trade-form', ctx.v), asset = $('#demo-asset', ctx.v).value, amount = $('#demo-amount', ctx.v).value, expSec = Number($('#demo-expiry', ctx.v).value), error = $('#demo-error', ctx.v);
    error.textContent = '';
    try { DemoCup.place({ asset, dir: el.dataset.dir, amount, expSec }); toast({ type: 'success', title: t('demo.tradePlaced') }); }
    catch (e) { error.textContent = errText(e); }
  };
  ctx.on('demo', () => draw(true));
  ctx.on('tick1', updateLive);
};

/* ---- Owner-only administration ---- */
Pages.admin = async ctx => {
  if (!isAdminUser()) { paint(ctx, errorState(new ApiError('admin_required'))); return; }
  let user = null, requests = [], inbox = [], requestTab = 'under_review', inboxError = '';
  paint(ctx, `<div class="page stagger admin-page">
    <div class="page-head"><div><h1 class="h2">${esc(t('admin.title'))}</h1><p class="muted">${esc(t('admin.subtitle'))}</p></div></div>
    ${!CONFIG.apiBase ? `<div class="form-alert admin-backend-alert">${icon('shield-alert', 'ic-sm')}<span>${esc(t('admin.serverRequired'))}</span></div>` : ''}
    <section class="card"><h2 class="h4">${icon('user-search', 'ic-sm')}${esc(t('admin.userSearch'))}</h2>
      <form id="admin-user-search" class="admin-search"><label class="field"><span>${esc(t('admin.userId'))}</span><input id="admin-user-id" class="input" autocomplete="off" spellcheck="false" required></label><button class="btn btn-primary" type="submit">${icon('search', 'ic-sm')}${esc(t('admin.search'))}</button></form>
      <div id="admin-user-result">${emptyState('user-round-search', 'admin.noUser')}</div>
    </section>
    <section class="card"><div class="sec-head"><h2 class="h4">${icon('messages-square', 'ic-sm')}${esc(t('admin.support'))}</h2><span class="fine" id="admin-inbox-status">${esc(inboxError || t('chat.offline'))}</span></div><div id="admin-inbox-list">${emptyState('message-square', 'admin.noUser')}</div></section>
    <section class="card"><div class="sec-head"><h2 class="h4">${icon('arrow-up-from-line', 'ic-sm')}${esc(t('admin.withdrawals'))}</h2><div class="tabs tabs-pill"><button class="tab active" type="button" data-act="adminFilter" data-k="under_review">${esc(t('admin.pending'))}</button><button class="tab" type="button" data-act="adminFilter" data-k="archive">${esc(t('admin.archive'))}</button></div></div><div id="admin-withdrawal-list">${skel(1, 100)}</div></section>
  </div>`);
  const userBox = $('#admin-user-result', ctx.v), withdrawalBox = $('#admin-withdrawal-list', ctx.v), inboxBox = $('#admin-inbox-list', ctx.v);
  const drawUser = () => {
    if (!user) { userBox.innerHTML = emptyState('user-round-search', 'admin.noUser'); return; }
    userBox.innerHTML = `<div class="admin-user-card"><div class="who">${avatarHtml(user.username || user.email || user.userId, user.avatar, 'lg')}<div><b>${esc(user.username || '—')}</b><small>${esc(user.email || user.userId)} · ${esc(user.userId)}</small></div></div><span class="status st-${user.blocked ? 'closed' : 'live'}"><i class="dot"></i>${esc(t(user.blocked ? 'admin.blocked' : 'admin.active'))}</span>
      <form id="admin-balance-form" class="admin-balance-form"><label class="field"><span>${esc(t('admin.balance'))}</span><input id="admin-balance-value" class="input" type="number" min="0" step="0.01" value="${esc(user.balance)}"></label><button class="btn btn-secondary" type="submit">${icon('save', 'ic-sm')}${esc(t('admin.setBalance'))}</button></form>
      <button class="btn ${user.blocked ? 'btn-secondary' : 'btn-danger'}" type="button" data-act="adminToggleBlock" data-uid="${esc(user.userId)}" data-blocked="${user.blocked ? '1' : '0'}">${icon(user.blocked ? 'unlock' : 'ban', 'ic-sm')}${esc(t(user.blocked ? 'admin.unblock' : 'admin.block'))}</button></div>`;
    $('#admin-balance-form', ctx.v).onsubmit = async ev => {
      ev.preventDefault();
      try { const r = await Api.adminSetBalance({ userId: user.userId, balance: $('#admin-balance-value', ctx.v).value }); user.balance = r.balance; drawUser(); toast({ type: 'success', title: t('admin.setBalance') }); }
      catch (e) { toast({ type: 'error', title: errText(e) }); }
    };
  };
  const drawWithdrawals = () => {
    const filtered = requests.filter(r => requestTab === 'archive' ? r.status !== 'under_review' : r.status === 'under_review');
    withdrawalBox.innerHTML = filtered.length ? `<div class="admin-withdrawals">${filtered.map(r => `<details class="admin-withdrawal"><summary><span><b>${esc(r.id)}</b><small>${esc(r.userId || r.uid || '—')} · ${esc(t('admin.timeAgo'))} ${esc(relTime(r.createdAt || r.ts || Date.now()))}</small></span><b class="num">${fmtMoney(Number(r.amount) || 0)}</b></summary><div class="admin-request-details"><dl class="kv kv-col"><div><dt>${esc(t('wallet.amount'))}</dt><dd>${fmtMoney(Number(r.amount) || 0)}</dd></div><div><dt>${esc(t('wallet.currency'))}</dt><dd>${esc(r.currency || 'USDT')}</dd></div><div><dt>${esc(t('wallet.network'))}</dt><dd>${esc(r.network || '—')}</dd></div><div><dt>${esc(t('wallet.address'))}</dt><dd class="admin-address">${esc(r.address || '—')}</dd></div><div><dt>${esc(t('admin.requestNo'))}</dt><dd>${esc(r.id)}</dd></div></dl>${r.status === 'under_review' ? `<div class="btn-row"><button class="btn btn-primary" type="button" data-act="adminProcessWithdrawal" data-id="${esc(r.id)}">${icon('check-check', 'ic-sm')}${esc(t('admin.process'))}</button><button class="btn btn-danger" type="button" data-act="adminRejectWithdrawal" data-id="${esc(r.id)}">${icon('x', 'ic-sm')}${esc(t('admin.reject'))}</button></div>` : `<span class="status st-${r.status === 'completed' ? 'completed' : 'closed'}"><i class="dot"></i>${esc(t('wallet.status.' + r.status))}</span>`}</div></details>`).join('')}</div>` : emptyState('receipt', 'wallet.noRequests');
  };
  const drawInbox = () => {
    inboxBox.innerHTML = inbox.length ? `<div class="admin-inbox">${inbox.map(c => `<button class="admin-inbox-row" type="button" data-act="adminOpenChat" data-uid="${esc(c.uid || c.id)}"><span class="avatar avatar-sm">${esc((c.username || c.email || '?').slice(0, 2).toUpperCase())}</span><span><b>${esc(c.username || c.email || c.uid)}</b><small>${esc(c.lastMessage || c.email || c.uid)} · ${esc(relTime(c.lastTs || Date.now()))}</small></span>${icon('chevron-right', 'ic-sm')}</button>`).join('')}</div>` : emptyState('message-square', 'chat.empty');
  };
  $('#admin-user-search', ctx.v).onsubmit = async ev => {
    ev.preventDefault(); const id = $('#admin-user-id', ctx.v).value.trim(); if (!id) return;
    try { user = await Api.adminFindUser({ userId: id }); drawUser(); }
    catch (e) { user = null; drawUser(); toast({ type: 'error', title: errText(e) }); }
  };
  Actions.adminFilter = el => { requestTab = el.dataset.k; $$('[data-act=adminFilter]', ctx.v).forEach(b => b.classList.toggle('active', b === el)); drawWithdrawals(); };
  Actions.adminToggleBlock = async el => {
    if (!user || el.dataset.uid !== user.userId) return;
    const blocked = el.dataset.blocked !== '1';
    try { const r = await Api.adminSetBlocked({ userId: user.userId, blocked }); user = Object.assign(user, r); drawUser(); }
    catch (e) { toast({ type: 'error', title: errText(e) }); }
  };
  Actions.adminProcessWithdrawal = async el => {
    setLoading(el, true);
    try { await Api.adminProcessWithdrawal({ requestId: el.dataset.id }); requests = await Api.adminGetWithdrawals().then(x => x.requests); drawWithdrawals(); toast({ type: 'success', title: t('admin.process') }); }
    catch (e) { setLoading(el, false); toast({ type: 'error', title: errText(e) }); }
  };
  Actions.adminRejectWithdrawal = async el => {
    if (!await confirmDialog({ title: t('admin.reject'), text: t('admin.rejectText'), confirm: t('admin.reject'), danger: true })) return;
    setLoading(el, true);
    try { await Api.adminRejectWithdrawal({ requestId: el.dataset.id }); requests = await Api.adminGetWithdrawals().then(x => x.requests); drawWithdrawals(); toast({ type: 'success', title: t('admin.reject') }); }
    catch (e) { setLoading(el, false); toast({ type: 'error', title: errText(e) }); }
  };
  try { requests = (await Api.adminGetWithdrawals()).requests || []; drawWithdrawals(); }
  catch (e) { withdrawalBox.innerHTML = `<div class="form-alert">${icon('alert-triangle', 'ic-sm')}<span>${esc(errText(e))}</span></div>`; }
  if (FB.ready) {
    const off = FB.watchSupportInbox(rows => { inbox = rows; drawInbox(); const note = $('#admin-inbox-status', ctx.v); if (note) note.textContent = t('admin.support'); }, err => { inboxError = errText(err); const note = $('#admin-inbox-status', ctx.v); if (note) note.textContent = inboxError; });
    ctx.cleanup(off);
  }
  ctx.on('walletRequests', async () => { try { requests = (await Api.adminGetWithdrawals()).requests || []; drawWithdrawals(); } catch (e) { /* keep current view */ } });
};

/* =====================================================================
   12. TRADING TERMINAL
   ===================================================================== */
const TZ = -new Date().getTimezoneOffset() * 60;
const TF_GROUPS = [{ k: 'seconds', items: [5, 15, 30] }, { k: 'minutes', items: [60, 300, 600, 1800] }, { k: 'hours', items: [3600, 14400] }, { k: 'days', items: [86400] }];
const CHART_TYPES = [{ k: 'candles', ic: 'candlestick-chart' }, { k: 'bars', ic: 'bar-chart-3' }, { k: 'line', ic: 'line-chart' }, { k: 'area', ic: 'area-chart' }];
const C_UP = '#43E0B0', C_DOWN = '#F07878';

function tournamentAvail() { const T = currentTournament(); return !!(T && T.joined && T.started && tStatus(T) === 'live'); }
const stepFor = v => (v < 10 ? 1 : v < 50 ? 5 : v < 250 ? 10 : 50);

Pages.trade = async ctx => {
  const startAsset = ASSET_MAP[Settings.d.asset] || ASSETS[0];
  const TM = {
    asset: startAsset, tf: TIMEFRAMES.find(x => x.sec === Settings.d.tf) || TIMEFRAMES[0],
    type: CHART_TYPES.some(c => c.k === Settings.d.chartType) ? Settings.d.chartType : 'candles',
    expiry: EXPIRIES.includes(Settings.d.expiry) ? Settings.d.expiry : 60, amount: Settings.d.amount || 10,
    account: Settings.d.account === 'tournament' && tournamentAvail() ? 'tournament' : 'main',
    placing: false, hover: null, chart: null, series: null, vol: null, bars: [], barMap: new Map(), loadTok: 0, alive: true,
    tradeEls: new Map(), pops: [], panel: { left: false, right: false }, histFilter: 'all', raf: 0, clamping: false, lastPx: null,
    drawings: LS.get('pulse.chart.drawings.' + S.user.uid, []), drawTool: 'cursor', drawDraft: null, drawDrag: null, drawRaf: 0
  };
  const accBal = () => (TM.account === 'tournament' ? ((currentTournament() || {}).balance || 0) : S.data.balance);

  paint(ctx, `<div class="terminal" id="terminal">
    <div class="term-main">
      <div class="t-banner" id="t-banner" hidden></div>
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
                <span class="asset-open"><i class="dot dot-ok"></i>${esc(t('tr.open'))}</span></button>`).join('')}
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
      <div class="seg-group" role="tablist" id="acct-seg">
        <button class="seg" type="button" role="tab" data-act="tmAcct" data-k="main">${icon('wallet', 'ic-sm')}<span>${esc(t('tr.acctMain'))}</span></button>
        <button class="seg" type="button" role="tab" data-act="tmAcct" data-k="tournament">${icon('trophy', 'ic-sm')}<span>${esc(t('tr.acctTournament'))}</span></button>
      </div>
      <div class="tp-balance"><small id="tp-acct-label"></small><b class="num" id="tp-bal">$0.00</b></div>
      <button class="btn btn-primary btn-sm btn-block" id="tournament-restore" type="button" data-act="restoreTournament" hidden>${icon('rotate-ccw', 'ic-sm')}<span>${esc(t('restore.title'))} · $1</span></button>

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
  if (!Array.isArray(TM.drawings)) TM.drawings = [];
  const fibLevels = [{ label: '0%', value: 0 }, { label: '23.6%', value: 0.236 }, { label: '38.2%', value: 0.382 }, { label: '50%', value: 0.5 }, { label: '61.8%', value: 0.618 }, { label: '78.6%', value: 0.786 }, { label: '100%', value: 1 }];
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
  function renderDrawings() {
    if (!TM.chart || !TM.series || !drawLayer) return;
    const W = chartEl.clientWidth, H = chartEl.clientHeight, ts = TM.chart.timeScale();
    let psw = 56, tsh = 26;
    try { psw = TM.chart.priceScale('right').width() || 56; tsh = ts.height() || 26; } catch (e) { /* noop */ }
    const plotW = Math.max(0, W - psw), plotH = Math.max(0, H - tsh);
    const xAt = time => ts.timeToCoordinate(time + TZ), yAt = price => TM.series.priceToCoordinate(price);
    drawLayer.setAttribute('viewBox', `0 0 ${W} ${H}`); drawLayer.setAttribute('width', W); drawLayer.setAttribute('height', H);
    let html = TM.drawTool !== 'cursor' ? `<rect class="draw-hitbox" x="0" y="0" width="${plotW}" height="${plotH}" fill="transparent" pointer-events="all"/>` : '';
    TM.drawings.forEach(d => {
      const id = esc(d.id);
      if (d.type === 'hline') {
        const y = yAt(d.price); if (!Number.isFinite(y)) return;
        html += `<g class="draw-item draw-hline-item" data-draw-id="${id}"><line x1="0" y1="${y}" x2="${plotW}" y2="${y}" class="draw-hit-line"/><line x1="0" y1="${y}" x2="${plotW}" y2="${y}" class="draw-hline"/><text x="8" y="${Math.max(14, y - 6)}">${esc(fmtPrice(TM.asset, d.price))}</text></g>`;
      } else if (d.type === 'vline') {
        const x = xAt(d.time); if (!Number.isFinite(x)) return;
        html += `<g class="draw-item draw-vline-item" data-draw-id="${id}"><line x1="${x}" y1="0" x2="${x}" y2="${plotH}" class="draw-hit-line"/><line x1="${x}" y1="0" x2="${x}" y2="${plotH}" class="draw-vline"/><text x="${x + 5}" y="16">${esc(fmtTime(d.time * 1000, false))}</text></g>`;
      } else if (d.type === 'rect' || d.type === 'fib') {
        const x1 = xAt(d.t1), x2 = xAt(d.t2), y1 = yAt(d.p1), y2 = yAt(d.p2);
        if (![x1, x2, y1, y2].every(Number.isFinite)) return;
        if (d.type === 'rect') html += `<g class="draw-item draw-rect-item" data-draw-id="${id}"><rect x="${Math.min(x1, x2)}" y="${Math.min(y1, y2)}" width="${Math.abs(x2 - x1)}" height="${Math.abs(y2 - y1)}" class="draw-rect"/></g>`;
        else {
          const lines = fibLevels.map(level => { const p = d.p1 + (d.p2 - d.p1) * level.value, y = yAt(p); return Number.isFinite(y) ? `<line x1="${x1}" y1="${y}" x2="${x2}" y2="${y}" class="draw-hit-line"/><line x1="${x1}" y1="${y}" x2="${x2}" y2="${y}" class="draw-fib-line"/><text x="${x2 + 5}" y="${y - 3}">${level.label}</text>` : ''; }).join('');
          html += `<g class="draw-item draw-fib-item" data-draw-id="${id}">${lines}</g>`;
        }
      }
    });
    if (TM.drawDraft) {
      const d = TM.drawDraft, y = yAt(d.start.price), x = xAt(d.start.time);
      if (Number.isFinite(x) && Number.isFinite(y)) html += `<circle class="draw-draft-point" cx="${x}" cy="${y}" r="5"/>`;
    }
    drawLayer.innerHTML = html;
  }
  function scheduleDrawRender() {
    if (TM.drawRaf) return;
    TM.drawRaf = requestAnimationFrame(() => { TM.drawRaf = 0; renderDrawings(); });
  }
  function onDrawingPointerDown(ev) {
    if (ev.button != null && ev.button !== 0) return;
    const p = pointerToData(ev); if (!p) return;
    const item = ev.target.closest && ev.target.closest('[data-draw-id]');
    if (item) {
      const original = TM.drawings.find(d => d.id === item.getAttribute('data-draw-id'));
      if (!original) return;
      ev.preventDefault();
      TM.drawDrag = { id: original.id, start: p, original: JSON.parse(JSON.stringify(original)) };
      try { drawLayer.setPointerCapture(ev.pointerId); } catch (e) { /* noop */ }
      return;
    }
    if (TM.drawTool === 'cursor') return;
    ev.preventDefault();
    if (TM.drawTool === 'hline') { TM.drawings.push({ id: uid('dr'), type: 'hline', price: p.price }); saveDrawings(); }
    else if (TM.drawTool === 'vline') { TM.drawings.push({ id: uid('dr'), type: 'vline', time: p.time }); saveDrawings(); }
    else if (TM.drawTool === 'fib' || TM.drawTool === 'rect') {
      if (!TM.drawDraft || TM.drawDraft.type !== TM.drawTool) TM.drawDraft = { type: TM.drawTool, start: p };
      else {
        TM.drawings.push({ id: uid('dr'), type: TM.drawTool, t1: TM.drawDraft.start.time, p1: TM.drawDraft.start.price, t2: p.time, p2: p.price });
        TM.drawDraft = null; saveDrawings();
      }
    }
    try { drawLayer.setPointerCapture(ev.pointerId); } catch (e) { /* noop */ }
    renderDrawings();
  }
  function onDrawingPointerMove(ev) {
    const drag = TM.drawDrag; if (!drag) return;
    const p = pointerToData(ev); if (!p) return;
    const d = TM.drawings.find(x => x.id === drag.id); if (!d) return;
    const dt = p.time - drag.start.time, dp = p.price - drag.start.price, orig = drag.original;
    if (d.type === 'hline') d.price = orig.price + dp;
    else if (d.type === 'vline') d.time = orig.time + dt;
    else { d.t1 = orig.t1 + dt; d.t2 = orig.t2 + dt; d.p1 = orig.p1 + dp; d.p2 = orig.p2 + dp; }
    renderDrawings();
  }
  function onDrawingPointerUp() { if (!TM.drawDrag) return; TM.drawDrag = null; saveDrawings(); renderDrawings(); }
  drawLayer.addEventListener('pointerdown', onDrawingPointerDown);
  drawLayer.addEventListener('pointermove', onDrawingPointerMove);
  drawLayer.addEventListener('pointerup', onDrawingPointerUp);
  drawLayer.addEventListener('pointercancel', onDrawingPointerUp);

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
    const T = currentTournament(), tAv = tournamentAvail();
    if (TM.account === 'tournament' && !tAv) { TM.account = 'main'; Settings.set('account', 'main'); }
    $$('#acct-seg .seg', ctx.v).forEach(b => {
      const on = b.dataset.k === TM.account; b.classList.toggle('active', on); b.setAttribute('aria-selected', on);
      if (b.dataset.k === 'tournament') { b.disabled = !tAv; b.title = tAv ? '' : t('tr.acctTournamentOff'); }
    });
    $q('#tp-acct-label').textContent = t(TM.account === 'tournament' ? 'tr.tBalance' : 'tr.available');
    animateNumber($q('#tp-bal'), accBal(), v => fmtMoney(v));
    const restore = $q('#tournament-restore');
    restore.hidden = !(TM.account === 'tournament' && T && T.joined && T.started && T.balance <= 0 && !T.restored);
    if (T) restore.dataset.id = T.id;
    const bal = accBal(), pct = payoutOf(TM.asset), amt = TM.amount;
    let err = '';
    if (!(amt >= CONFIG.minTrade) || !isFinite(amt)) err = t('err.invalid_amount');
    else if (amt > CONFIG.maxTrade) err = t('err.invalid_amount');
    else if (amt > bal) err = t('err.insufficient');
    const rem = tAv && TM.account === 'tournament' ? T.endAt - Clock.now() : Infinity;
    $$('[data-act=tmExp]', ctx.v).forEach(b => { const off = +b.dataset.s > rem - 1; b.disabled = off; b.title = off ? t('err.expiry_after_end') : ''; });
    if (TM.expiry > rem - 1) { const ok = EXPIRIES.filter(s => s <= rem - 1); if (ok.length) { TM.expiry = ok[ok.length - 1]; paintHeader(); } else if (!err) err = t('err.expiry_after_end'); }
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
  function paintBanner() {
    const T = currentTournament(), el = $q('#t-banner');
    if (!tournamentAvail()) { el.hidden = true; return; }
    const me = standings(T).find(r => r.me);
    el.hidden = false;
    el.innerHTML = `${statusBadge('live')}<b>${esc(T.name)}</b><span class="tb-item">${icon('timer', 'ic-xs')}${esc(t('live.endsIn'))} <b class="num" data-cdt="${T.endAt}"></b></span><span class="tb-item">${icon('medal', 'ic-xs')}${esc(t('res.position'))} <b class="num">#${me.rank}/${tCount(T)}</b></span><span class="tb-item">${icon('wallet', 'ic-xs')}${esc(t('tr.tBalance'))} <b class="num">${fmtMoney(T.balance)}</b></span><span class="grow"></span>${TM.account === 'tournament' ? '' : `<button class="btn btn-primary btn-sm" type="button" data-act="tmAcct" data-k="tournament">${esc(t('tr.switchToTournament'))}</button>`}<a class="btn btn-ghost btn-sm" href="#/tournament/${T.id}">${esc(t('t.details'))}</a>`;
    refreshIcons(); updateLive();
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
    try { res = await Api.getMarketData({ asset: TM.asset.id, lv: TM.tf.lv, count: CONFIG.historyCandles }); }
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
      <div class="pos-bar"><span data-bar></span></div><div class="pos-foot"><small><span>${esc(t('tr.openedFor'))} <b class="num" data-duration></b></span> · ${esc(t('tr.closesAt'))} <span class="num">${esc(fmtTime(tr.expTs * 1000))}</span>${tr.account === 'tournament' ? ` · <span class="chip">${esc(t('tr.acctTournament'))}</span>` : ''}</small><b class="num" data-left></b></div></div>`;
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
      <small class="hr-date">${esc(fmtDateTime((tr.closedTs || tr.entryTs * 1000)))}${tr.account === 'tournament' ? ' · ' + esc(t('tr.acctTournament')) : ''}</small></div>`;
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
  Actions.tmAcct = el => {
    if (el.dataset.k === 'tournament' && !tournamentAvail()) return;
    TM.account = el.dataset.k; Settings.set('account', TM.account); refreshControls(); paintBanner();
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
      const tr = await Api.placeTrade({ asset: TM.asset.id, dir, amount: TM.amount, expSec: TM.expiry, account: TM.account });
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
  ctx.on('tournaments', () => { paintBanner(); refreshControls(); });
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
    if (tcount % 8 === 0) { if (TM.account === 'tournament' && !tournamentAvail()) { refreshControls(); paintBanner(); } else if (tournamentAvail()) paintBanner(); }
  });

  paintHeader(); drawToolHint('cursor'); amtInput.value = isFinite(TM.amount) ? TM.amount : ''; refreshControls(); paintBanner();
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
   13. BOOT, SESSION LIFECYCLE, GLOBAL EVENTS
   ===================================================================== */
function grantWelcome(force) {
  if (S.data.bonusGranted && !force) return;
  S.data.bonusGranted = true;
  setBalance(S.data.balance + CONFIG.welcomeBonus);
  addTx({ type: 'bonus', amount: CONFIG.welcomeBonus, desc: 'tx.bonus' });
  notify('welcome', { amount: fmtMoney(CONFIG.welcomeBonus, { dec: 0 }) });
}

function showScreen(name) {
  const splash = $('#splash');
  $('#auth').hidden = name !== 'auth';
  $('#auth-lock').hidden = name !== 'lock';
  $('#app').hidden = name !== 'app';
  document.body.dataset.screen = name;
  if (name === 'splash') { splash.hidden = false; requestAnimationFrame(() => { if (document.body.dataset.screen === 'splash') splash.classList.remove('hide'); }); }
  else { splash.classList.add('hide'); setTimeout(() => { if (splash.classList.contains('hide')) splash.hidden = true; }, 420); }
  if (name === 'auth') { mountCandles($('#auth')); }
}

/* ---- ticker: trade settlement, tournament lifecycle, live widgets ---- */
let tickTimer = 0, lastSec = 0, lastTStatus = '';
function tick() {
  if (!S.user || !S.data) return;
  const now = Clock.now();
  settleDue(now, false);
  tournamentTick(now);
  DemoCup.tick(now);
  const st = (S.data.tour.events || []).map(T => `${T.id}:${tStatus(T, now)}:${tCount(T)}:${T.startAt || 0}`).join('|');
  if (st !== lastTStatus) { lastTStatus = st; Bus.emit('tournaments'); }
  Bus.emit('tick', now);
  const sec = Math.floor(now);
  if (sec !== lastSec) { lastSec = sec; updateLive(); Bus.emit('tick1', now); }
}
function startTicker() { stopTicker(); lastTStatus = ''; tickTimer = setInterval(tick, 250); }
function stopTicker() { clearInterval(tickTimer); tickTimer = 0; }
document.addEventListener('visibilitychange', () => { if (!document.hidden) tick(); });

/* ---- trade / tournament feedback (sound + toasts) ---- */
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
function confettiBurst() {
  const layer = document.createElement('div'); layer.className = 'confetti-layer'; layer.setAttribute('aria-hidden', 'true');
  const colors = ['#43E0B0', '#F8D66D', '#85A7FF', '#F07878', '#C28BFF'];
  for (let i = 0; i < 42; i++) {
    const bit = document.createElement('i');
    bit.style.setProperty('--x', (Math.random() * 100) + 'vw'); bit.style.setProperty('--delay', (Math.random() * 0.65) + 's');
    bit.style.setProperty('--duration', (2.1 + Math.random() * 1.3) + 's'); bit.style.setProperty('--rot', (Math.random() * 900 - 450) + 'deg');
    bit.style.setProperty('--color', colors[i % colors.length]); layer.appendChild(bit);
  }
  document.body.appendChild(layer); setTimeout(() => layer.remove(), 4200);
}
Bus.on('tournamentDone', res => {
  if (res.my.prize > 0) { Sound.play('win'); confettiBurst(); } else Sound.play('tap');
  openModal({
    title: esc(t('res.modalTitle')), size: 'md',
    body: `<div class="result-modal"><span class="eyebrow">${esc(res.name)}</span><div class="result-rank num">#${res.my.rank}<em>/ ${res.players}</em></div>
      <dl class="kv kv-col"><div><dt>${esc(t('res.finalBalance'))}</dt><dd class="num">${fmtMoney(res.my.equity)}</dd></div><div><dt>${esc(t('res.return'))}</dt><dd class="num ${res.my.ret >= 0 ? 'pos' : 'neg'}">${fmtPct(res.my.ret, 2, true)}</dd></div><div><dt>${esc(t('res.prize'))}</dt><dd class="num">${res.my.prize ? fmtMoney(res.my.prize) : '—'}</dd></div></dl>
      <p class="fine">${esc(res.my.prize ? t('res.credited') : t('res.noPrize'))}</p></div>`,
    footer: `<button class="btn btn-ghost" data-modal-close>${esc(t('common.close'))}</button><a class="btn btn-primary" href="#/tournament/${res.id}" data-modal-close>${esc(t('t.results'))}</a>`
  });
});

/* ---- device-local second factor (extra UI lock; Firebase remains the only account auth) ---- */
let activeGateFinish = null;
const lockKey = uidv => 'pulse.device-lock.' + uidv;
const pinKey = uidv => 'pulse.device-pin.' + uidv;
function bytesToB64(bytes) { let s = ''; bytes.forEach(b => { s += String.fromCharCode(b); }); return btoa(s); }
function b64ToBytes(value) { const s = atob(value); return Uint8Array.from(s, c => c.charCodeAt(0)); }
async function deriveLocalSecret(secret, salt) {
  if (!window.crypto || !crypto.subtle) throw new Error('Web Crypto is required for the local lock.');
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(secret), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', salt, iterations: 310000, hash: 'SHA-256' }, key, 256);
  return new Uint8Array(bits);
}
async function makeLocalSecret(secret) {
  const salt = crypto.getRandomValues(new Uint8Array(16)), hash = await deriveLocalSecret(secret, salt);
  return { salt: bytesToB64(salt), hash: bytesToB64(hash) };
}
async function matchesLocalSecret(secret, record) {
  if (!record || !record.salt || !record.hash) return false;
  const actual = await deriveLocalSecret(secret, b64ToBytes(record.salt)), expected = b64ToBytes(record.hash);
  if (actual.length !== expected.length) return false;
  let diff = 0; for (let i = 0; i < actual.length; i++) diff |= actual[i] ^ expected[i];
  return diff === 0;
}
function securityGateForm({ title, description, fields, warning, button, onSubmit }) {
  return new Promise(resolve => {
    let done = false;
    const finish = value => { if (done) return; done = true; activeGateFinish = null; resolve(value); };
    activeGateFinish = finish;
    const box = $('#auth-gate-content');
    showScreen('lock');
    box.innerHTML = `<span class="security-gate-icon">${icon('shield-check')}</span><h1 class="h2">${esc(title)}</h1><p class="muted">${esc(description)}</p><form id="security-gate-form" class="security-gate-form">${fields}<div id="security-gate-error" class="form-alert" role="alert" hidden></div>${warning ? `<div class="form-alert warning-alert">${icon('triangle-alert', 'ic-sm')}<span>${esc(warning)}</span></div>` : ''}<button id="security-gate-submit" class="btn btn-primary btn-block" type="submit">${esc(button)}</button></form><p class="fine">${esc(t('security.deviceOnly'))}</p>`;
    I18N.apply(box); refreshIcons();
    const form = $('#security-gate-form', box);
    form.onsubmit = async ev => {
      ev.preventDefault();
      const submit = $('#security-gate-submit', box), error = $('#security-gate-error', box);
      setLoading(submit, true); error.hidden = true;
      try {
        const result = await onSubmit(form, error);
        if (result === true) finish(true);
        else if (typeof result === 'string') { error.textContent = result; error.hidden = false; }
      } catch (e) { error.textContent = e.message || t('security.wrong'); error.hidden = false; }
      if (!done) setLoading(submit, false);
    };
    const first = $('input', form); if (first) first.focus();
  });
}
async function requireLocalPassword(user) {
  const key = lockKey(user.uid), saved = LS.get(key, null);
  if (!saved) {
    return securityGateForm({
      title: t('security.setPassword'), description: t('security.setupHint'), button: t('security.passwordSet'), warning: t('security.passLost'),
      fields: `<label class="field"><span>${esc(t('security.password'))}</span><input class="input" id="gate-password" type="password" minlength="8" autocomplete="new-password" required></label><label class="field"><span>${esc(t('security.password'))} · ${esc(t('common.confirm'))}</span><input class="input" id="gate-confirm" type="password" minlength="8" autocomplete="new-password" required></label><label class="field"><span>${esc(t('security.passwordHint'))}</span><input class="input" id="gate-hint" maxlength="120" autocomplete="off" required></label>`,
      onSubmit: async form => {
        const password = $('#gate-password', form).value, confirm = $('#gate-confirm', form).value, hint = $('#gate-hint', form).value.trim();
        if (password.length < 8) return t('security.passwordLength');
        if (password !== confirm) return t('security.wrong');
        if (hint.length < 3) return t('security.hintRequired');
        LS.set(key, Object.assign(await makeLocalSecret(password), { hint, createdAt: Date.now() }));
        return true;
      }
    });
  }
  return securityGateForm({
    title: t('security.lockTitle'), description: t('security.enterPassword'), button: t('security.password'), warning: t('security.passLost'),
    fields: `<div class="security-hint"><b>${esc(t('security.passwordHint'))}</b><span>${esc(saved.hint || '')}</span></div><label class="field"><span>${esc(t('security.password'))}</span><input class="input" id="gate-password" type="password" autocomplete="current-password" required></label>`,
    onSubmit: async form => await matchesLocalSecret($('#gate-password', form).value, saved) ? true : t('security.wrong')
  });
}
async function requireLocalPin(user) {
  const saved = LS.get(pinKey(user.uid), null);
  if (!saved) return true;
  return securityGateForm({
    title: t('security.pin'), description: t('security.enterPin'), button: t('security.pin'),
    fields: `<label class="field"><span>${esc(t('security.pin'))}</span><input class="input pin-input" id="gate-pin" type="password" inputmode="numeric" pattern="[0-9]{6}" maxlength="6" autocomplete="one-time-code" required></label>`,
    onSubmit: async form => /^\d{6}$/.test($('#gate-pin', form).value) && await matchesLocalSecret($('#gate-pin', form).value, saved) ? true : t('security.wrong')
  });
}
async function requireDeviceUnlock(user) {
  const passwordOk = await requireLocalPassword(user);
  if (!passwordOk) return false;
  return requireLocalPin(user);
}
Actions.lockSignOut = async () => {
  if (activeGateFinish) activeGateFinish(false);
  try { await FB.signOut(); } catch (e) { showAuthError(e); }
};
Actions.configurePin = () => {
  const old = LS.get(pinKey(S.user.uid), null);
  const m = openModal({
    title: esc(t('security.changePin')), size: 'sm',
    body: `<form id="pin-settings-form" class="security-gate-form">${old ? `<label class="field"><span>${esc(t('security.currentPin'))}</span><input class="input pin-input" id="pin-current" type="password" inputmode="numeric" maxlength="6" required></label>` : ''}<label class="field"><span>${esc(old ? t('security.newPin') : t('security.pin'))}</span><input class="input pin-input" id="pin-new" type="password" inputmode="numeric" pattern="[0-9]{6}" maxlength="6" required></label><label class="field"><span>${esc(t('common.confirm'))}</span><input class="input pin-input" id="pin-confirm" type="password" inputmode="numeric" pattern="[0-9]{6}" maxlength="6" required></label><div class="form-alert warning-alert">${icon('triangle-alert', 'ic-sm')}<span>${esc(t('security.deviceOnly'))}</span></div><div id="pin-error" class="field-error" role="alert"></div></form>`,
    footer: `<button class="btn btn-ghost" type="button" data-modal-close>${esc(t('common.cancel'))}</button>${old ? `<button class="btn btn-danger" type="button" id="pin-remove">${esc(t('security.removePin'))}</button>` : ''}<button class="btn btn-primary" type="button" id="pin-save">${esc(t('common.save'))}</button>`
  });
  const form = $('#pin-settings-form', m.el), error = $('#pin-error', m.el), save = $('#pin-save', m.el);
  save.onclick = async () => {
    const current = old ? $('#pin-current', form).value : '', pin = $('#pin-new', form).value, confirm = $('#pin-confirm', form).value;
    error.textContent = '';
    if (old && (!/^\d{6}$/.test(current) || !await matchesLocalSecret(current, old))) { error.textContent = t('security.wrong'); return; }
    if (!/^\d{6}$/.test(pin)) { error.textContent = t('security.pinLength'); return; }
    if (pin !== confirm) { error.textContent = t('security.wrong'); return; }
    setLoading(save, true);
    try { LS.set(pinKey(S.user.uid), await makeLocalSecret(pin)); m.close(); toast({ type: 'success', title: t('security.pinSaved') }); renderRoute({ soft: true, noFocus: true }); }
    catch (e) { setLoading(save, false); error.textContent = e.message || t('err.generic'); }
  };
  const remove = $('#pin-remove', m.el);
  if (remove) remove.onclick = async () => {
    const current = $('#pin-current', form).value;
    if (!/^\d{6}$/.test(current) || !await matchesLocalSecret(current, old)) { error.textContent = t('security.wrong'); return; }
    LS.del(pinKey(S.user.uid)); m.close(); toast({ type: 'success', title: t('security.pinRemoved') }); renderRoute({ soft: true, noFocus: true });
  };
};

/* ---- session lifecycle ---- */
async function onSignedIn(user) {
  S.user = { uid: user.uid, email: user.email, name: user.displayName, photo: user.photoURL, last: user.metadata && user.metadata.lastSignInTime, created: user.metadata && user.metadata.creationTime };
  const unlocked = await requireDeviceUnlock(user);
  if (!unlocked) return;
  S.data = loadData(user.uid);
  if (!CONFIG.apiBase && isAdminUser() && !S.data.adminSeeded) {
    S.data.adminSeeded = true;
    if (Number(S.data.balance) === 0) { setBalance(1000); addTx({ type: 'bonus', amount: 1000, desc: 'tx.bonus' }); }
    persist();
  }
  await Promise.race([ensureProfile(user), sleep(6000)]);
  if (!S.profile || !S.profile.username) {
    S.profile = LS.get('pulse.profile.' + user.uid, null) || { username: sanitizeName(user.displayName) + Math.floor(100 + Math.random() * 900), avatar: null };
    S.profile.local = true;
  }
  if (!S.data.bonusGranted) { const el = $('#bal-value'); if (el) { el._v = 0; el.textContent = fmtMoney(0); } }
  const away = S.data.trades.some(x => x.status === 'active' && x.expTs <= Clock.now());
  settleDue(Clock.now(), true);
  tournamentTick(Clock.now());
  if (!away) { /* nothing settled while away */ }
  updateUserUi(); updateNotifBadge(); applySidebar();
  showScreen('app');
  SupportChat.start();
  I18N.apply(document); refreshIcons();
  if (!S.data.bonusGranted) setTimeout(() => { grantWelcome(false); }, 500); else updateBalanceUi();
  checkAchievements();
  if (!location.hash || location.hash === '#') history.replaceState(null, '', '#/dashboard');
  Router.first = true;
  await renderRoute();
  startTicker();
}
function onSignedOut() {
  SupportChat.stop();
  stopTicker();
  if (Router.ctx) Router.ctx.destroy();
  if (Router.inst && Router.inst.destroy) { try { Router.inst.destroy(); } catch (e) { /* noop */ } }
  Router.ctx = null; Router.inst = null; Router.first = true; Router.token++;
  persistNow();
  S.user = null; S.data = null; S.profile = null;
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
  LS.set('pulse.consent', { accepted: true, adult: true, terms: true, privacy: true, acceptedAt: Date.now(), version: '2026-12-16' });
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
  if (S.user) { updateUserUi(); updateBalanceUi(); updateNotifBadge(); renderRoute({ soft: true, noFocus: true }); }
  refreshIcons();
});

/* ---- connectivity ---- */
window.addEventListener('offline', () => toast({ type: 'warn', icon: 'wifi-off', title: t('err.network') }));
window.addEventListener('online', () => toast({ type: 'success', icon: 'wifi', title: t('net.restored') }));
window.addEventListener('error', e => { console.error(e.error || e.message); });
window.addEventListener('unhandledrejection', e => { console.error(e.reason); });

async function boot() {
  I18N.init();
  document.documentElement.lang = I18N.getLang();
  updateLangUi(); I18N.apply(document); mountCandles(document); refreshIcons();
  applySidebar(); initSearch();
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
