/* PULSE ARENA · browser application
 * Firebase Auth/Firestore/Storage use modular browser SDK imports.
 * IMPORTANT: all money, balances, trade outcomes and tournament rankings are server-authoritative in production.
 * The local market engine below is a non-financial simulation only.
 */
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js";
import { getAuth, GoogleAuthProvider, signInWithPopup, signInWithRedirect, getRedirectResult, signOut, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";
import { getFirestore, doc, getDoc, setDoc, updateDoc, serverTimestamp } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";
import { getStorage, ref, uploadBytes, getDownloadURL } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-storage.js";

const $ = (s, r=document) => r.querySelector(s);
const $$ = (s, r=document) => [...r.querySelectorAll(s)];
const t = k => window.PulseI18n.t(k);
const money = n => new Intl.NumberFormat(window.PulseI18n.getLanguage()==="ru"?"ru-RU":"en-US",{style:"currency",currency:"USD",maximumFractionDigits:2}).format(Number(n)||0);
const firebaseConfig = {
  apiKey:"AIzaSyCxmRWUCsOqFqzJvt_7xp6rsV42Dy4hE9s",
  authDomain:"pulse-d44de.firebaseapp.com",
  projectId:"pulse-d44de",
  storageBucket:"pulse-d44de.firebasestorage.app",
  messagingSenderId:"697902553852",
  appId:"1:697902553852:web:5bcd8f0c246902d55dd579"
};
let firebaseApp, auth, db, storage, googleProvider;
let firebaseReady = false;
try {
  firebaseApp = initializeApp(firebaseConfig);
  auth = getAuth(firebaseApp); db = getFirestore(firebaseApp); storage = getStorage(firebaseApp);
  googleProvider = new GoogleAuthProvider();
  googleProvider.setCustomParameters({prompt:"select_account"});
  firebaseReady = true;
} catch (err) { console.error("Firebase initialization:", err); }

const assets = ["BTC/USD","ETH/USD","SOL/USD","EUR/USD","GBP/USD","GOLD/USD"];
const timeframes = [{label:"5s",sec:5},{label:"15s",sec:15},{label:"30s",sec:30},{label:"1m",sec:60},{label:"5m",sec:300},{label:"10m",sec:600},{label:"30m",sec:1800},{label:"1h",sec:3600},{label:"4h",sec:14400},{label:"1D",sec:86400}];
const expiries = [{label:"5s",sec:5},{label:"15s",sec:15},{label:"30s",sec:30},{label:"1m",sec:60},{label:"2m",sec:120},{label:"5m",sec:300},{label:"15m",sec:900},{label:"30m",sec:1800},{label:"45m",sec:2700},{label:"1h",sec:3600},{label:"2h",sec:7200},{label:"4h",sec:14400}];
const tournamentConfig = Object.freeze({entryFee:null,maxParticipants:30,durationMinutes:15,startingVirtualBalance:1000,platformFee:.20,prizePoolShare:.80,prizes:{small:[1],medium:[.7,.3],large:[.6,.25,.15]}});
const tournament = {id:"PULSE-NEXT",name:"PULSE SPRINT",status:"upcoming",schedule:null,entryFee:null,participants:null,prizePool:null};
const state = {
  page:(localStorage.getItem("pulse-account-known")==="1"?"auth":"register"), user:null, profile:null, language:window.PulseI18n.getLanguage(),
  balance:null, joined:false, amount:25, asset:"BTC/USD", timeframe:60, chartType:"candles",
  chart:null, series:null, candleData:[], market:null, marketTimer:null, tradeTimer:null,
  trades:[], openPanel:null, payout:{}, notifications:[], settings:{tournament:true,results:true,news:false},
  authBusy:false, candleLine:null, hoverLine:null, resizeObserver:null, endReached:false, endToastTimer:null
};
const fmtPrice = n => new Intl.NumberFormat("en-US",{minimumFractionDigits:2,maximumFractionDigits:5}).format(n);
const pageNames = ["home","tournaments","trading","leaderboard","profile","wallet","history","settings","support","auth","register"];
function toast(msg, error=false) {
  const root=$("#toastRoot"); if(!root)return;
  const el=document.createElement("div");el.className="toast"+(error?" error":"");el.textContent=msg;root.append(el);
  setTimeout(()=>el.remove(),3600);
}
function safeText(s=""){return String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
function payoutFor(asset) {
  if(state.payout[asset]) return state.payout[asset];
  let h=0; for(const c of asset) h=(h*31+c.charCodeAt(0))>>>0;
  state.payout[asset]=70+(h%23); return state.payout[asset];
}
function avatarMarkup(url,name,cls="avatar") {
  return url ? `<img class="${cls} avatar-image" src="${safeText(url)}" alt="Avatar">` : `<span class="${cls}">${safeText((name||"?").trim().charAt(0).toUpperCase()||"?")}</span>`;
}
function syncAccountUI() {
  const u=state.user, p=state.profile||{};
  const name=p.displayName||u?.displayName||t("guest"), photo=p.photoURL||u?.photoURL||"";
  $("#sideAvatar").outerHTML=avatarMarkup(photo,name,"avatar");
  $("#sideAvatar")?.setAttribute("id","sideAvatar");
  $("#sideName").textContent=name;
  $("#sideAccountStatus").textContent=u?(u.email||t("googleAccount")):t("notSignedIn");
  $("#topAvatar").outerHTML=avatarMarkup(photo,name,"avatar avatar-top");
  $("#topAvatar")?.setAttribute("id","topAvatar");
  $("#authTopBtn").textContent=u?name:t("signInGoogle");
  $("#authTopBtn").classList.toggle("signed-user",!!u);
  $("#topBalance").textContent=state.balance===null?"—":money(state.balance);
  $("#unreadDot").hidden=!state.notifications.some(n=>!n.read);
}
function pageTransition() {
  const el=$("#pageContent"); if(!el)return;
  el.classList.remove("page-enter"); void el.offsetWidth; el.classList.add("page-enter");
}
function setPage(page) {
  const requested=pageNames.includes(page)?page:"home";
  state.page=(!state.user && !["auth","register"].includes(requested)) ? "register" : requested;
  if(state.marketTimer){clearInterval(state.marketTimer);state.marketTimer=null;}
  if(state.resizeObserver){state.resizeObserver.disconnect();state.resizeObserver=null;}
  if(state.chart){state.chart.remove();state.chart=null;state.series=null;}
  render();
  if(state.page==="trading") requestAnimationFrame(()=>initChart());
  $(".sidebar")?.classList.remove("open");
  window.scrollTo({top:0,behavior:"smooth"});
}
function heading(title,sub="",right=""){return `<div class="page-heading"><div><h1>${title}</h1><p>${sub}</p></div>${right}</div>`;}
function statCard(label,value,icon){return `<article class="card stat-card"><div class="stat-top"><span class="stat-label">${label}</span><span class="stat-icon"><i class="icon icon-${icon}"></i></span></div><div class="stat-value">${value}</div><div class="stat-change muted">—</div></article>`;}
function hero() {
  return `<section class="hero pulse-hero"><div class="hero-copy"><div class="eyebrow">${t("heroEyebrow")} · ${t("season")}</div><h1>${t("heroTitle")}</h1><p>${t("heroText")}</p><div class="hero-actions"><button class="btn btn-primary" data-page="tournaments">${t("explore")} <i class="icon icon-arrow-up-right"></i></button><button class="btn btn-secondary" data-action="how">${t("how")}</button></div></div><div class="hero-art candle-hero" aria-hidden="true"><div class="candle-halo"></div><div class="hero-glow-text">PULSE</div><svg class="hero-candles" viewBox="0 0 420 230" role="presentation"><g class="candle c1"><path d="M58 25V185" /><rect x="45" y="75" width="26" height="62" rx="3"/></g><g class="candle c2"><path d="M132 45V198"/><rect x="119" y="95" width="26" height="48" rx="3"/></g><g class="candle c3"><path d="M206 15V177"/><rect x="193" y="50" width="26" height="82" rx="3"/></g><g class="candle c4"><path d="M280 38V205"/><rect x="267" y="88" width="26" height="70" rx="3"/></g><g class="candle c5"><path d="M354 8V181"/><rect x="341" y="48" width="26" height="88" rx="3"/></g></svg><div class="hero-caption">READ THE MARKET <span>·</span> PULSE ARENA</div></div></section>
  <div class="section-head"><div><h2>${t("activeTournament")}</h2><p>${t("schedulePending")}</p></div><span class="tag amber">${t("registrationPending")}</span></div>
  <section class="card feature-card truthful-tournament"><div><div class="feature-title"><h3>${tournament.name}</h3><span class="tag amber">${t("schedulePending")}</span></div><p class="muted">${t("tournamentEmptyText")}</p><div class="feature-meta"><div class="meta-item"><small>${t("entry")}</small><b>—</b></div><div class="meta-item"><small>${t("players")}</small><b>— / ${tournamentConfig.maxParticipants}</b></div><div class="meta-item"><small>${t("duration")}</small><b>${tournamentConfig.durationMinutes} min</b></div><div class="meta-item"><small>${t("startingBalance")}</small><b>${money(tournamentConfig.startingVirtualBalance)}*</b></div></div><button class="btn btn-secondary" disabled>${t("registrationPending")}</button></div><div class="feature-side"><div class="prize-value">—</div><div class="prize-label">${t("prizePool")} · ${t("notConfigured")}</div><div class="notice"><i class="icon icon-shield-check"></i><span>${t("demoNoFunds")}</span></div></div></section>
  <div class="section-head"><h2>${t("yourStats")}</h2></div><div class="notice"><i class="icon icon-info"></i><span>${t("noStats")}</span></div>
  <div class="section-head"><h2>${t("topPlayers")}</h2></div><div class="card empty-state">${t("noLeaderboardText")}</div>`;
}
function home(){return hero();}
function tournamentsPage() {
  return `${heading(t("tournaments"),t("tournamentEmptyText"))}<div class="card tournament-card truthful-tournament"><div class="row-between"><span class="tag amber">${t("schedulePending")}</span><span class="muted tiny">${tournament.id}</span></div><h3>${tournament.name}</h3><p class="muted">${t("tournamentEmptyText")}</p><div class="small-stats"><span>${t("entry")}<b>—</b></span><span>${t("players")}<b>— / 30</b></span><span>${t("prizePool")}<b>—</b></span></div><button class="btn btn-secondary" disabled>${t("registrationPending")}</button></div>`;
}
function authPage() {
  const registering=state.page==="register";
  const title=registering?t("registerTitle"):t("loginTitle");
  const subtitle=registering?t("registerText"):t("loginText");
  return `<section class="auth-screen ${registering?"register-screen":"login-screen"}">
    <div class="auth-visual"><div class="auth-orbit orbit-one"></div><div class="auth-orbit orbit-two"></div><div class="auth-visual-grid"></div><div class="auth-brand"><span class="brand-mark"><i class="icon icon-activity"></i></span><b>PULSE <em>ARENA</em></b></div><div class="auth-visual-copy"><span class="eyebrow">${t("authEyebrow")}</span><h1>${t("authHeadline")}</h1><p>${t("authVisualText")}</p><div class="auth-marketline"><span></span> ${t("marketAccess")}</div></div><div class="auth-visual-footer">PULSE ARENA <i>·</i> ${t("authFooter")}</div></div>
    <div class="auth-form-side"><div class="auth-form-wrap"><div class="auth-mobile-brand"><span class="brand-mark"><i class="icon icon-activity"></i></span><b>PULSE <em>ARENA</em></b></div><div class="auth-kicker">${registering?t("createProfile"):t("welcomeBack")}</div><h2>${title}</h2><p class="auth-subtitle">${subtitle}</p><button class="btn btn-google auth-google" id="googleSignIn" ${firebaseReady?"":"disabled"}><span class="google-g">G</span>${state.authBusy?t("signingIn"):t("continueGoogle") }<i class="icon icon-arrow-up-right"></i></button><div class="auth-switch">${registering?t("haveAccount"):t("noAccount")} <a class="text-link" href="#" data-page="${registering?"auth":"register"}">${registering?t("loginTitle"):t("registerLink")}</a></div><div class="auth-secure"><i class="icon icon-shield-check"></i><span>${t("secureGoogle")}</span></div>${firebaseReady?"":`<p class="auth-error">${t("googleUnavailable")}</p>`}</div><div class="auth-bottom-note">© 2026 PULSE ARENA <span>${t("authLegal")}</span></div></div>
  </section>`;
}
function trading() {
  const assetOptions=assets.map(a=>`<option value="${a}" ${state.asset===a?"selected":""}>${a} OTC · ${payoutFor(a)}%</option>`).join("");
  return `${heading(t("terminalTitle"),"","")}
  <div class="terminal-top"><div class="asset-picker-wrap"><label class="sr-only" for="assetSelect">${t("asset")}</label><select id="assetSelect" class="asset-select">${assetOptions}</select><span class="tag payout-tag">${t("payout")} ${payoutFor(state.asset)}%</span></div><div class="muted terminal-status">OTC</div></div>
  <div class="terminal-layout enhanced-terminal"><div class="chart-shell card">
    <div class="chart-header"><div><div class="asset-price"><strong id="chartPrice">—</strong><span id="chartChange" class="muted">—</span></div><small class="muted" id="chartAssetLabel">${state.asset} OTC</small></div>
    <div class="chart-toolbar"><div class="intervals timeframe-list">${timeframes.map(x=>`<button class="interval-btn ${state.timeframe===x.sec?"active":""}" data-interval="${x.sec}">${x.label}</button>`).join("")}</div><div class="chart-type-control" aria-label="${t("chartType")}">${[["candles","candles"],["bars","bars"],["line","line"],["area","area"]].map(([v,k])=>`<button class="chart-type-btn ${state.chartType===v?"active":""}" data-chart-type="${v}" title="${t(k)}"><i class="icon icon-${v==="candles"?"chart-no-axes-combined":v==="bars"?"chart-bar":v==="line"?"chart-line":"chart-area"}"></i></button>`).join("")}</div></div></div>
    <div class="chart-stage"><button class="chart-side-tab left" data-panel="positions"><i class="icon icon-panel-left"></i><span>${t("positions")}</span></button><div id="marketChart"><div class="chart-fallback">${t("loading")}</div></div><div class="candle-countdown" id="candleCountdown"><small>${t("candleCloses")}</small><b id="candleTimer">00:05</b></div><div class="chart-end-overlay" id="chartEndOverlay" hidden>${t("chartEnd")}</div><button class="chart-side-tab right" data-panel="history"><span>${t("historyPanel")}</span><i class="icon icon-panel-right"></i></button><div class="chart-slide-panel left-panel" id="positionsDrawer"><div class="drawer-head"><b>${t("openPositions")}</b><button class="icon-btn" data-panel-close><i class="icon icon-x"></i></button></div><div id="positionsList">${positionsHTML()}</div></div><div class="chart-slide-panel right-panel" id="historyDrawer"><div class="drawer-head"><b>${t("tradeHistory")}</b><button class="icon-btn" data-panel-close><i class="icon icon-x"></i></button></div><div id="recentTrades">${tradeHistoryHTML()}</div></div></div>
    
  </div>
  <aside class="card trade-panel"><div class="trade-panel-head"><h3>${t("placeTrade")}</h3><span class="tag amber">${t("demoLabel")}</span></div><div class="balance-box"><small>${t("available")}</small><b id="tradeBalance">${state.balance===null?"—":money(state.balance)}</b><small class="balance-note">${state.user?t("starterBalanceNote"):t("signInRequired")}</small></div>
    <div class="field"><label>${t("amount")}</label><div class="amount-presets">${[10,25,50,100,250].map(n=>`<button class="preset ${state.amount===n?"active":""}" data-amount="${n}">$${n}</button>`).join("")}</div><div class="amount-stepper"><button class="step-btn" data-amount-step="-1" aria-label="Decrease amount"><i class="icon icon-minus"></i></button><input id="tradeAmount" type="number" min="1" step="1" value="${state.amount}" aria-label="${t("customAmount")}"><button class="step-btn" data-amount-step="1" aria-label="Increase amount"><i class="icon icon-plus"></i></button></div></div>
    <div class="field"><label>${t("expiry")}</label><div class="expiry-grid">${expiries.map((x,i)=>`<button class="expiry-btn ${i===3?"active":""}" data-expiry="${x.sec}">${x.label}</button>`).join("")}</div><input type="hidden" id="expirySelect" value="60"></div>
    <div class="return-box"><span>${t("potential")} · ${payoutFor(state.asset)}%</span><b id="potentialReturn">—</b></div>
    <div class="trade-actions"><button class="btn btn-buy" data-trade="BUY" ${state.balance===null?"disabled":""}><i class="icon icon-trending-up"></i>${t("buy")}</button><button class="btn btn-sell" data-trade="SELL" ${state.balance===null?"disabled":""}><i class="icon icon-trending-down"></i>${t("sell")}</button></div>
    <p class="trade-disclaimer">${t("tradeDemoOnly")}</p></aside></div>`;
}
function positionsHTML() {
  const a=state.trades.filter(x=>x.status==="Active");
  return a.length?a.map(x=>`<div class="notification-item trade-row"><span class="${x.direction==="BUY"?"positive":"negative"}">${x.direction}</span><div><b>${safeText(x.asset)} · ${money(x.amount)}</b><small>${t("entryPrice")} ${fmtPrice(x.entry)} · <span data-trade-time="${x.id}">${x.remaining}s</span></small></div></div>`).join(""):`<div class="empty-state compact-empty">${t("noPositions")}</div>`;
}
function tradeHistoryHTML() {
  const a=state.trades.slice(-12).reverse();
  return a.length?a.map(x=>`<div class="notification-item trade-row"><span class="${x.pnl>=0?"positive":"negative"}">${x.status==="Active"?"…":x.pnl>=0?"+":"−"}</span><div><b>${safeText(x.asset)} · ${x.direction}</b><small>${x.status==="Active"?t("active"):x.status==="Won"?t("won"):t("lost")} · ${x.pnl?money(Math.abs(x.pnl)):"—"}</small></div></div>`).join(""):`<div class="empty-state compact-empty">${t("noData")}</div>`;
}
function profile() {
  const u=state.user,p=state.profile||{},name=p.displayName||u?.displayName||t("guest"),photo=p.photoURL||u?.photoURL||"";
  return `${heading(t("profileTitle"),u?(u.email||"") :t("profileNeedAuth"))}<section class="card profile-header enhanced-profile">${avatarMarkup(photo,name,"avatar profile-avatar")}<div class="profile-main"><h2>${safeText(name)} <span class="tag">${u?t("googleLabel"):t("guestLabel")}</span></h2><p>${u?safeText(u.email||"") :t("notSignedIn")}</p></div><button class="btn btn-secondary" data-page="auth">${u?t("googleAccount"):t("signInGoogle")}</button></section>
  <section class="card profile-edit"><h3>${t("editProfile")}</h3><div class="field"><label for="nicknameInput">${t("nickname")}</label><input id="nicknameInput" maxlength="24" minlength="3" value="${safeText(name===t("guest")?"":name)}" placeholder="${t("nickname")}" ${u?"":"disabled"}></div><div class="field"><label>${t("avatarUpload")}</label><input id="avatarFile" type="file" accept="image/png,image/jpeg,image/webp" ${u?"":"disabled"}><small class="muted">${t("avatarHint")}</small></div><button class="btn btn-primary" id="saveProfile" ${u?"":"disabled"}>${t("save")}</button></section>
  <div class="section-head"><h2>${t("achievements")}</h2></div><div class="notice"><i class="icon icon-info"></i>${t("noStats")}</div>`;
}
function wallet() {
  const balance=state.balance===null?"—":money(state.balance);
  return `${heading(t("walletTitle"),t("virtualOnly"))}<section class="wallet-hero"><div><div class="eyebrow">${t("availableBalance")}</div><h2>${balance}</h2><p>${t("starterBalanceNote")}</p></div><span class="tag">USD</span></section><div class="grid grid-3">${statCard(t("availableBalance"),balance,"wallet")}${statCard(t("pending"),"$0.00","clock")}${statCard(t("realBalance"),t("notConfigured"),"ban")}</div><div class="section-head"><h2>${t("transactions")}</h2></div><div class="card empty-state">${t("noTransactions")}</div>`;
}
function historyPage() {
  return `${heading(t("history"),t("tradeHistory"))}<div class="card empty-state">${t("noData")}</div>`;
}
function leaderboard() {
  return `${heading(t("leaderboard"),t("noLeaderboardText"))}<div class="card empty-state"><i class="icon icon-medal"></i><h3>${t("noLeaderboard")}</h3><p>${t("noLeaderboardText")}</p></div>`;
}
function settings() {
  return `${heading(t("settingsTitle"),t("accountSettings"))}<div class="card settings-card"><div class="setting-row"><div><b>${t("language")}</b><small>${t("systemLang")}: ${navigator.language||"—"}</small></div><select id="settingsLanguage" class="asset-select"><option value="ru" ${state.language==="ru"?"selected":""}>Русский</option><option value="en" ${state.language==="en"?"selected":""}>English</option></select></div><div class="setting-row"><div><b>${t("tournamentAlerts")}</b></div><input type="checkbox" class="switch" data-setting="tournament" ${state.settings.tournament?"checked":""}></div><div class="setting-row"><div><b>${t("resultAlerts")}</b></div><input type="checkbox" class="switch" data-setting="results" ${state.settings.results?"checked":""}></div><div class="setting-row"><div><b>${t("announcements")}</b></div><input type="checkbox" class="switch" data-setting="news" ${state.settings.news?"checked":""}></div><div class="notice"><i class="icon icon-lock"></i><span>${firebaseReady?t("firebaseConnected"):t("firebaseNotConnected")} · ${t("realMoneyDisabled")}</span></div></div>`;
}
function support() {
  return `${heading(t("supportTitle"),t("supportText"))}<div class="card support-card">${[1,2,3].map(n=>`<details class="faq-item"><summary>${t("faq"+n)}</summary><p>${t("faqA"+n)}</p></details>`).join("")}</div>`;
}
function render() {
  const pages={home,tournaments:tournamentsPage,trading,leaderboard,profile,wallet,history:historyPage,settings,support,auth:authPage,register:authPage};
  $("#pageContent").innerHTML=pages[state.page]();
  $("#pageCrumb").textContent=t(["auth","register"].includes(state.page)?(state.page==="register"?"registerTitle":"loginTitle"):state.page);
  $("#app").classList.toggle("auth-mode",["auth","register"].includes(state.page));
  $$(".nav-item").forEach(b=>b.classList.toggle("active",b.dataset.page===state.page));
  $("#languageToggle").innerHTML=(state.language==="ru"?"RU":"EN")+' <i class="icon icon-chevron-down"></i>';
  $("#authTopBtn").textContent=state.user?(state.profile?.displayName||state.user.displayName||t("profile")):t("signInGoogle");
  $("#topBalance").textContent=state.balance===null?"—":money(state.balance);
  syncAccountUI(); window.PulseI18n.apply(); mountMobileNav(); const mobileNav=$(".mobile-nav"); if(mobileNav)mobileNav.style.display=["auth","register"].includes(state.page)?"none":""; pageTransition();
}
function mountMobileNav() {
  let el=$(".mobile-nav");if(!el){el=document.createElement("nav");el.className="mobile-nav";document.body.append(el);}
  el.innerHTML=[["home","layout-dashboard"],["tournaments","trophy"],["trading","chart-no-axes-combined"],["leaderboard","medal"],["profile","user-round"]].map(([p,i])=>`<button data-page="${p}" class="${state.page===p?"active":""}"><i class="icon icon-${i}"></i><span>${t("nav."+p)}</span></button>`).join("");
}
function modal(html) {$("#modalRoot").innerHTML=`<div class="modal-backdrop" data-close><section class="modal" role="dialog" aria-modal="true">${html}</section></div>`;}
function closeModal() {$("#modalRoot").innerHTML="";}
function authErrorMessage(err) {
  const code = err?.code || "";
  const messages = {
    "auth/unauthorized-domain": "Домен сайта не добавлен в Firebase Authentication → Settings → Authorized domains.",
    "auth/operation-not-allowed": "В Firebase не включён провайдер Google. Проверь Authentication → Sign-in method.",
    "auth/popup-blocked": "Браузер заблокировал окно Google. Пробуем открыть авторизацию в этой вкладке…",
    "auth/popup-closed-by-user": "Окно входа было закрыто до завершения авторизации.",
    "auth/network-request-failed": "Нет соединения с Firebase. Проверь интернет и блокировщики запросов.",
    "auth/invalid-api-key": "Firebase API key недействителен. Проверь конфигурацию проекта.",
    "auth/unauthorized-continue-uri": "Firebase отклонил адрес возврата. Проверь Authorized domains."
  };
  return messages[code] || `Не удалось войти через Google (${code || err?.message || "unknown error"}).`;
}

async function googleSignIn() {
  if (!firebaseReady || !auth || !googleProvider) {
    toast("Firebase Auth не инициализирован. Проверь консоль браузера и Firebase config.", true);
    console.error("Google sign-in unavailable: Firebase initialization failed.");
    return;
  }
  if (state.authBusy) return;
  state.authBusy = true;
  render();
  try {
    await signInWithPopup(auth, googleProvider);
    // onAuthStateChanged performs profile and wallet initialization.
  } catch (err) {
    console.error("Google sign-in failed:", err);
    if (err?.code === "auth/popup-blocked" ||
        err?.code === "auth/cancelled-popup-request" ||
        err?.code === "auth/operation-not-supported-in-this-environment") {
      try {
        toast("Открываем безопасный вход Google…");
        await signInWithRedirect(auth, googleProvider);
        return;
      } catch (redirectError) {
        console.error("Google redirect sign-in failed:", redirectError);
        state.authBusy = false;
        render();
        toast(authErrorMessage(redirectError), true);
        return;
      }
    }
    state.authBusy = false;
    render();
    toast(authErrorMessage(err), true);
  }
}
async function ensureStarterWallet(user) {
  if(!user||!db)return;
  const walletRef=doc(db,"wallets",user.uid);
  try {
    let snap=await getDoc(walletRef);
    if(!snap.exists()) {
      try { await setDoc(walletRef,{balanceMinor:10000,currency:"USD",createdAt:serverTimestamp(),updatedAt:serverTimestamp()}); }
      catch(createError) { /* Another auth callback may have created the one-time grant. */ }
      snap=await getDoc(walletRef);
    }
    state.balance=snap.exists()?Number(snap.data().balanceMinor)/100:null;
  } catch(err) { console.error("Starter wallet unavailable:",err); state.balance=null; }
}
async function loadUserProfile(user) {
  state.user=user;
  try {
    const snap=await getDoc(doc(db,"publicProfiles",user.uid));
    state.profile=snap.exists()?snap.data():{displayName:user.displayName||"Player",photoURL:user.photoURL||""};
  } catch(e) {console.warn("Profile read failed",e);state.profile={displayName:user.displayName||"Player",photoURL:user.photoURL||""};}
  localStorage.setItem("pulse-account-known","1");
  if(["auth","register"].includes(state.page))state.page="home";
  await ensureStarterWallet(user);
  render();
}
async function saveProfile() {
  if(!state.user){toast(t("profileNeedAuth"),true);return;}
  const name=$("#nicknameInput")?.value.trim();
  if(!name||name.length<3||name.length>24){toast(t("nicknameError"),true);return;}
  const btn=$("#saveProfile");if(btn){btn.disabled=true;btn.textContent=t("loading");}
  try {
    let photoURL=state.profile?.photoURL||state.user.photoURL||"";
    const file=$("#avatarFile")?.files?.[0];
    if(file) {
      if(!["image/jpeg","image/png","image/webp"].includes(file.type)||file.size>2*1024*1024)throw new Error(t("avatarError"));
      const path=ref(storage,`userAvatars/${state.user.uid}/avatar`);
      await uploadBytes(path,file,{contentType:file.type});
      photoURL=await getDownloadURL(path);
    }
    await updateDoc(doc(db,"publicProfiles",state.user.uid),{displayName:name,photoURL,updatedAt:serverTimestamp()});
    state.profile={...state.profile,displayName:name,photoURL};render();toast(t("profileSaved"));
  } catch(e) {console.error(e);toast(e.message||t("profileUpdateError"),true);if(btn)btn.disabled=false;}
}
function hashSeed(s){let h=2166136261;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619);}return h>>>0;}
function rng(seed){let x=seed||1;return()=>{x^=x<<13;x^=x>>>17;x^=x<<5;return (x>>>0)/4294967296;};}
function storageKey(asset,tf){return `pulse-chart-v2:${asset}:${tf}`;}
function makePersistentCandles(asset,tf,count=500) {
  const key=storageKey(asset,tf);
  try {
    const saved=JSON.parse(localStorage.getItem(key)||"null");
    if(Array.isArray(saved)&&saved.length>=450&&saved.every(x=>Number.isFinite(x.time)&&x.high>=Math.max(x.open,x.close)&&x.low<=Math.min(x.open,x.close)))return saved.slice(-500);
  } catch(e){}
  const random=rng(hashSeed(asset+":"+tf)), step=tf, now=Math.floor(Date.now()/1000/step)*step;
  const start=now-(count-1)*step;
  const initial=({ "BTC/USD":64250,"ETH/USD":3340,"SOL/USD":148,"EUR/USD":1.084,"GBP/USD":1.271,"GOLD/USD":2650 })[asset]||100;
  let price=initial,trend=0,volatility=initial*.0015,out=[];
  for(let i=0;i<count;i++){
    if(i%37===0)trend=(random()-.5)*volatility*.9;
    const open=price;
    const noise=(random()-.5)*volatility*2.2;
    const close=Math.max(initial*.05,open+trend+noise);
    const wick=random()*volatility*.35;
    const high=Math.max(open,close)+wick,low=Math.max(initial*.01,Math.min(open,close)-random()*volatility*.35);
    out.push({time:start+i*step,open,high,low,close,volume:Math.round(30+random()*700)});
    price=close;
  }
  try{localStorage.setItem(key,JSON.stringify(out));}catch(e){}
  return out;
}
function marketStep() {
  if(!state.candleData.length||!state.series)return;
  const tf=state.timeframe,now=Math.floor(Date.now()/1000),barTime=Math.floor(now/tf)*tf;
  let last=state.candleData[state.candleData.length-1];
  if(barTime>last.time) {
    const o=last.close;last={time:barTime,open:o,high:o,low:o,close:o,volume:0};state.candleData.push(last);
    if(state.candleData.length>500)state.candleData.shift();
  }
  // Non-directional market regimes: occasional momentum, mean reversion and noise.
  // The process is identical for every player and is not adjusted to trade direction.
  const n=Math.random(), regime=Math.sin(now/53)*.34+Math.cos(now/127)*.24;
  const scale=Math.max(last.open*.000045,last.open*.000012);
  const shock=(Math.random()-.5)*scale*2.5;
  const momentum=(last.close-last.open)*(.08+Math.random()*.18);
  const meanRevert=(last.close-last.open)*(-.12);
  const move=shock+(n>.72?momentum:meanRevert)+regime*scale*.22;
  last.close=Math.max(last.open*.01,last.close+move);
  last.high=Math.max(last.high,last.close);last.low=Math.min(last.low,last.close);last.volume+=Math.round(1+Math.random()*8);
  state.market=last.close;
  state.series.update(chartRow(last,state.chartType));
  updateChartLabels();
  updateCandleCountdown();
  if(Math.random()<.015)try{localStorage.setItem(storageKey(state.asset,state.timeframe),JSON.stringify(state.candleData.slice(-500)));}catch(e){}
  updateOpenTrades();
}
function aggregateHistory(data,tf) {
  if(tf===state.timeframe)return data;
  return data;
}
function chartRows(data,type) {
  return (type==="line"||type==="area") ? data.map(x=>({time:x.time,value:x.close})) : data;
}
function chartRow(candle,type) {
  return (type==="line"||type==="area") ? {time:candle.time,value:candle.close} : candle;
}
function makeSeries(chart,type) {
  const common={priceLineVisible:false,lastValueVisible:true};
  if(type==="line")return chart.addLineSeries({...common,color:"#43E0B0",lineWidth:2});
  if(type==="area")return chart.addAreaSeries({...common,lineColor:"#43E0B0",topColor:"rgba(67,224,176,.25)",bottomColor:"rgba(67,224,176,0.015)",lineWidth:2});
  if(type==="bars")return chart.addBarSeries({...common,upColor:"#43E0B0",downColor:"#F07878"});
  return chart.addCandlestickSeries({...common,upColor:"#43E0B0",downColor:"#F07878",borderUpColor:"#43E0B0",borderDownColor:"#F07878",wickUpColor:"#43E0B0",wickDownColor:"#F07878"});
}
function initChart() {
  const node=$("#marketChart");if(!node||!window.LightweightCharts)return;
  if(state.chart){state.chart.remove();state.chart=null;}
  node.innerHTML="";
  const chart=LightweightCharts.createChart(node,{width:node.clientWidth,height:Math.max(300,node.clientHeight),layout:{background:{color:"#192522"},textColor:"#91A19A",fontFamily:"Inter"},grid:{vertLines:{color:"#26352F"},horzLines:{color:"#26352F"}},rightPriceScale:{borderColor:"#34443C",scaleMargins:{top:.12,bottom:.12}},timeScale:{borderColor:"#34443C",timeVisible:true,secondsVisible:true,rightOffset:5,fixRightEdge:false},crosshair:{mode:LightweightCharts.CrosshairMode.Normal},handleScroll:{mouseWheel:true,pressedMouseMove:true,horzTouchDrag:true},handleScale:{mouseWheel:true,pinch:true}});
  state.candleData=makePersistentCandles(state.asset,state.timeframe,500);
  state.series=makeSeries(chart,state.chartType);state.series.setData(chartRows(state.candleData,state.chartType));
  state.market=state.candleData.at(-1).close;
  const lastVisible=state.candleData.length-1;
  chart.timeScale().setVisibleLogicalRange({from:Math.max(0,lastVisible-68),to:lastVisible+5});
  state.trades.filter(x=>x.status==="Active").forEach(tr=>{
    tr.line=state.series.createPriceLine({price:tr.entry,color:tr.direction==="BUY"?"#43E0B0":"#F07878",lineWidth:2,lineStyle:2,axisLabelVisible:true,title:`${tr.direction} · ${money(tr.amount)} · ${tr.remaining}s`});
  });
  chart.timeScale().subscribeVisibleLogicalRangeChange(range=>{
    if(!range)return;
    const atHistoryStart=range.from<=0.5;
    if(atHistoryStart && !state.endReached) {
      state.endReached=true;
      const overlay=$("#chartEndOverlay");
      overlay?.removeAttribute("hidden"); overlay?.classList.add("visible");
      if(state.endToastTimer)clearTimeout(state.endToastTimer);
      state.endToastTimer=setTimeout(()=>{overlay?.classList.remove("visible");overlay?.setAttribute("hidden","");},3200);
    } else if(!atHistoryStart && state.endReached) {
      state.endReached=false;
      const overlay=$("#chartEndOverlay");overlay?.classList.remove("visible");overlay?.setAttribute("hidden","");
      if(state.endToastTimer)clearTimeout(state.endToastTimer);
    }
  });
  state.chart=chart;updateChartLabels();updateCandleCountdown();updatePotential();
  if(state.resizeObserver)state.resizeObserver.disconnect();
  state.resizeObserver=new ResizeObserver(()=>{if(state.chart&&node.clientWidth)state.chart.applyOptions({width:node.clientWidth,height:Math.max(300,node.clientHeight)});});
  state.resizeObserver.observe(node);
  if(state.marketTimer)clearInterval(state.marketTimer);
  state.marketTimer=setInterval(marketStep,1000);
  $$(".expiry-btn").forEach(b=>b.classList.toggle("active",b.dataset.expiry==="60"));
}
function updateChartLabels() {
  const p=$("#chartPrice"),c=$("#chartChange"),label=$("#chartAssetLabel");
  if(p)p.textContent=money(state.market);
  if(c){const last=state.candleData.at(-1),delta=last?((last.close-last.open)/last.open*100):0;c.textContent=(delta>=0?"+":"")+delta.toFixed(2)+"%";c.className=delta>=0?"positive":"negative";}
  if(label)label.textContent=`${state.asset} OTC`;
  const tag=$(".payout-tag");if(tag)tag.textContent=`${t("payout")} ${payoutFor(state.asset)}%`;
}
function updateCandleCountdown() {
  const sec=state.timeframe-(Math.floor(Date.now()/1000)%state.timeframe);
  const el=$("#candleTimer");if(el)el.textContent=`${String(Math.floor(sec/60)).padStart(2,"0")}:${String(sec%60).padStart(2,"0")}`;
}
function updatePotential() {
  const el=$("#potentialReturn");if(el){const v=Number($("#tradeAmount")?.value||state.amount);el.textContent=money(v*payoutFor(state.asset)/100);}
}
function sound(kind) {
  try {
    const Ctx=window.AudioContext||window.webkitAudioContext;if(!Ctx)return;
    const ctx=new Ctx(),now=ctx.currentTime;
    const notes=kind==="open"?[660,880]:kind==="win"?[523.25,659.25,783.99]:[392,330];
    notes.forEach((f,i)=>{const osc=ctx.createOscillator(),gain=ctx.createGain();osc.type="sine";osc.frequency.value=f;gain.gain.setValueAtTime(.0001,now+i*.09);gain.gain.exponentialRampToValueAtTime(.045,now+i*.09+.025);gain.gain.exponentialRampToValueAtTime(.0001,now+i*.09+.22);osc.connect(gain);gain.connect(ctx.destination);osc.start(now+i*.09);osc.stop(now+i*.09+.24);});
    setTimeout(()=>ctx.close(),1200);
  } catch(e){}
}
function setHoverDirection(direction) {
  if(!state.series||!state.market)return;
  if(state.hoverLine){try{state.series.removePriceLine(state.hoverLine);}catch(e){}}
  state.hoverLine=state.series.createPriceLine({price:state.market,color:direction==="BUY"?"#43E0B0":"#F07878",lineWidth:2,lineStyle:2,axisLabelVisible:true,title:direction==="BUY"?"UP":"DOWN"});
  $("#marketChart")?.classList.toggle("preview-up",direction==="BUY");
  $("#marketChart")?.classList.toggle("preview-down",direction==="SELL");
}
function clearHoverDirection() {
  if(state.hoverLine&&state.series){try{state.series.removePriceLine(state.hoverLine);}catch(e){}}
  state.hoverLine=null;$("#marketChart")?.classList.remove("preview-up","preview-down");
}
function openTrade(direction) {
  const amount=Number($("#tradeAmount")?.value),expiry=Number($("#expirySelect")?.value||60);
  if(!Number.isFinite(amount)||amount<=0){toast(t("invalidAmount"),true);return;}
  if(state.balance===null||amount>state.balance){toast(t("demoNoFunds"),true);return;}
  if(!state.market||!state.series){toast(t("loading"),true);return;}
  const id=Date.now()+Math.floor(Math.random()*999),tr={id,asset:state.asset,direction,amount,entry:state.market,remaining:expiry,expiry,status:"Active",openedAt:Date.now(),line:null};
  state.trades.push(tr);
  tr.line=state.series.createPriceLine({price:tr.entry,color:direction==="BUY"?"#43E0B0":"#F07878",lineWidth:2,lineStyle:2,axisLabelVisible:true,title:`${direction} · ${money(amount)} · ${expiry}s`});
  sound("open");renderDrawers();toast(`${direction} · ${money(amount)}`);
}
function updateOpenTrades() {
  let changed=false;
  state.trades.filter(x=>x.status==="Active").forEach(tr=>{
    tr.remaining=Math.max(0,Math.ceil((tr.openedAt+tr.expiry*1000-Date.now())/1000));
    const label=$(`[data-trade-time="${tr.id}"]`);if(label)label.textContent=tr.remaining+"s";
    if(tr.remaining<=0){
      const exit=state.market,win=tr.direction==="BUY"?exit>tr.entry:exit<tr.entry;
      tr.exit=exit;tr.pnl=win?tr.amount*payoutFor(tr.asset)/100:-tr.amount;tr.status=win?"Won":"Lost";tr.closedAt=Date.now();
      if(tr.line&&state.series){try{state.series.removePriceLine(tr.line);}catch(e){}}
      sound(win?"win":"loss");toast(`${win?t("won"):t("lost")} · ${money(tr.pnl)}`,!win);changed=true;
    }
  });
  if(changed)renderDrawers();
}
function renderDrawers() {
  if($("#positionsList"))$("#positionsList").innerHTML=positionsHTML();
  if($("#recentTrades"))$("#recentTrades").innerHTML=tradeHistoryHTML();
}
function switchTimeframe(sec) {
  if(state.timeframe===sec)return;
  state.timeframe=sec;
  const stage=$("#marketChart");if(stage){stage.classList.add("chart-switching");setTimeout(()=>stage.classList.remove("chart-switching"),260);}
  $$(".interval-btn").forEach(b=>b.classList.toggle("active",Number(b.dataset.interval)===sec));
  if(state.marketTimer){clearInterval(state.marketTimer);state.marketTimer=null;}
  initChart();
}
function switchChartType(type) {
  if(!["candles","bars","line","area"].includes(type))return;
  state.chartType=type;
  $$(".chart-type-btn").forEach(b=>b.classList.toggle("active",b.dataset.chartType===type));
  if(!state.chart)return;
  const range=state.chart.timeScale().getVisibleLogicalRange();
  state.chart.removeSeries(state.series);state.series=makeSeries(state.chart,type);state.series.setData(state.candleData);
  if(range)state.chart.timeScale().setVisibleLogicalRange(range);
}
function togglePanel(which) {
  state.openPanel=state.openPanel===which?null:which;
  $("#positionsDrawer")?.classList.toggle("open",state.openPanel==="positions");
  $("#historyDrawer")?.classList.toggle("open",state.openPanel==="history");
  $(".chart-stage")?.classList.toggle("drawer-open",!!state.openPanel);
  setTimeout(()=>{if(state.chart&&$("#marketChart"))state.chart.applyOptions({width:$("#marketChart").clientWidth});},260);
}
function updateExpiry(sec) {
  $("#expirySelect").value=String(sec);
  $$(".expiry-btn").forEach(b=>b.classList.toggle("active",Number(b.dataset.expiry)===sec));
}
function updateAmount(n) {
  state.amount=Math.max(1,Math.min(100000,(Number(n)||1)));
  const input=$("#tradeAmount");if(input)input.value=state.amount;
  $$(".preset").forEach(b=>b.classList.toggle("active",Number(b.dataset.amount)===state.amount));
  updatePotential();
}
function notifications() {
  const old=$(".notification-pop");if(old){old.remove();return;}
  const pop=document.createElement("div");pop.className="notification-pop";
  pop.innerHTML=`<div class="row-between"><b>${t("notifications")}</b><button class="text-link" id="markRead">${t("markAll")}</button></div><div class="empty-state">${t("noNotifications")}</div>`;
  $(".topbar").append(pop);
  $("#markRead").onclick=()=>{state.notifications.forEach(n=>n.read=true);$("#unreadDot").hidden=true;pop.remove();};
}
function applyLanguage() {
  state.language=window.PulseI18n.getLanguage();
  render();
  if(state.page==="trading")requestAnimationFrame(initChart);
}
document.addEventListener("click",e=>{
  const page=e.target.closest("[data-page]");if(page){e.preventDefault();setPage(page.dataset.page);return;}
  const panel=e.target.closest("[data-panel]");if(panel){togglePanel(panel.dataset.panel);return;}
  if(e.target.closest("[data-panel-close]")){togglePanel(state.openPanel);return;}
  const tf=e.target.closest("[data-interval]");if(tf){switchTimeframe(Number(tf.dataset.interval));return;}
  const ct=e.target.closest("[data-chart-type]");if(ct){switchChartType(ct.dataset.chartType);return;}
  const amt=e.target.closest("[data-amount]");if(amt){updateAmount(Number(amt.dataset.amount));return;}
  const step=e.target.closest("[data-amount-step]");if(step){updateAmount(state.amount+Number(step.dataset.amountStep)*5);return;}
  const exp=e.target.closest("[data-expiry]");if(exp){updateExpiry(Number(exp.dataset.expiry));return;}
  const trade=e.target.closest("[data-trade]");if(trade){openTrade(trade.dataset.trade);return;}
  if(e.target.closest("[data-modal-cancel]")||e.target.matches("[data-close]"))closeModal();
  if(e.target.closest("[data-action=how]"))modal(`<h2>${t("how")}</h2><p>${t("tournamentEmptyText")}</p><div class="modal-actions"><button class="btn btn-primary" data-modal-cancel>${t("close")}</button></div>`);
});
document.addEventListener("pointerover",e=>{const b=e.target.closest("[data-trade]");if(b)setHoverDirection(b.dataset.trade);});
document.addEventListener("pointerout",e=>{if(e.target.closest("[data-trade]"))clearHoverDirection();});
$("#sideNav").addEventListener("click",e=>{const b=e.target.closest("[data-page]");if(b)setPage(b.dataset.page);});
$("#menuToggle").onclick=()=>$(".sidebar").classList.toggle("open");
$("#languageToggle").onclick=()=>window.PulseI18n.setLanguage(state.language==="ru"?"en":"ru");
$("#notificationBtn").onclick=notifications;
$("#authTopBtn").onclick=()=>setPage(state.user?"profile":"auth");
$("#logoutBtn").onclick=async()=>{if(!state.user){setPage("auth");return;}try{await signOut(auth);state.user=null;state.profile=null;state.balance=null;state.page="auth";render();toast(t("signOut"));}catch(e){toast(t("error"),true);}};
$("#searchBtn").onclick=()=>modal(`<h2>${t("search")}</h2><input class="search-input" id="globalSearch" placeholder="${t("searchPlaceholder")}"><div class="modal-actions"><button class="btn btn-ghost" data-modal-cancel>${t("close")}</button><button class="btn btn-primary" id="doSearch">${t("search")}</button></div>`);
document.addEventListener("change",async e=>{
  if(e.target.id==="assetSelect"){state.asset=e.target.value;state.payout[state.asset]=payoutFor(state.asset);updateChartLabels();updatePotential();initChart();}
  if(e.target.id==="tradeAmount"){state.amount=Number(e.target.value)||1;updatePotential();$$(".preset").forEach(b=>b.classList.toggle("active",Number(b.dataset.amount)===state.amount));}
  if(e.target.id==="settingsLanguage")window.PulseI18n.setLanguage(e.target.value);
  if(e.target.dataset.setting)state.settings[e.target.dataset.setting]=e.target.checked;
});
document.addEventListener("click",e=>{
  if(e.target.id==="saveProfile")saveProfile();
  if(e.target.id==="googleSignIn")googleSignIn();
  if(e.target.id==="doSearch"){const q=$("#globalSearch").value.toLowerCase();closeModal();if(assets.some(a=>a.toLowerCase().includes(q)))setPage("trading");else if("tournament".includes(q)||"турнир".includes(q))setPage("tournaments");else toast(t("noData"));}
});
document.addEventListener("pulse:language",applyLanguage);
window.addEventListener("resize",()=>{if(state.chart&&$("#marketChart"))state.chart.applyOptions({width:$("#marketChart").clientWidth});});
if(auth) {
  getRedirectResult(auth).catch(err=>{
    console.error("Google redirect result failed:", err);
    state.authBusy=false;
    if(err?.code) toast(authErrorMessage(err), true);
  });
  onAuthStateChanged(auth,user=>{
    if(user)loadUserProfile(user);
    else {state.user=null;state.profile=null;state.balance=null;if(!["auth","register"].includes(state.page))state.page=localStorage.getItem("pulse-account-known")==="1"?"auth":"register";render();}
  });
} else {
  state.user=null;state.profile=null;
}
render();
window.PulseArena={state,tournamentConfig,openTrade,switchTimeframe,switchChartType};
