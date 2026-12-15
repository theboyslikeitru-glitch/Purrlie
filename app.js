(() => {
  const $ = (s) => document.querySelector(s);
  const canvas = $("#chartCanvas"), ctx = canvas.getContext("2d");
  const state = { lang:"ru", balance:10000, price:67482.36, candles:[], positions:[], history:[], lastCandle:Date.now(), candleSeconds:60, lastTick:0 };
  const payout = .84;
  const t = (key) => (window.UNIX_I18N[state.lang] || window.UNIX_I18N.ru)[key] || key;
  const money = n => "$" + n.toLocaleString("en-US",{minimumFractionDigits:2,maximumFractionDigits:2});
  const fmtPrice = n => n.toLocaleString("en-US",{minimumFractionDigits:2,maximumFractionDigits:2});
  const rand = (a,b) => a + Math.random()*(b-a);
  function seedCandles(){
    let p=state.price;
    for(let i=0;i<62;i++){let o=p, c=o+rand(-75,75);state.candles.push({o,c,h:Math.max(o,c)+rand(5,32),l:Math.min(o,c)-rand(5,32),time:Date.now()-(62-i)*60000});p=c;}
    state.price=p;
  }
  function resize(){
    const rect=canvas.getBoundingClientRect(), dpr=Math.min(window.devicePixelRatio||1,2);
    canvas.width=Math.max(1,Math.floor(rect.width*dpr));canvas.height=Math.max(1,Math.floor(rect.height*dpr));
    ctx.setTransform(dpr,0,0,dpr,0,0);draw();
  }
  function draw(){
    const w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h)return;
    ctx.clearRect(0,0,w,h);
    const data=state.candles.slice(-54), pad={l:8,r:64,t:28,b:23};
    const highs=data.map(c=>c.h),lows=data.map(c=>c.l);
    const max=Math.max(...highs,state.price)+45,min=Math.min(...lows,state.price)-45,range=max-min||1;
    const y=v=>pad.t+(max-v)/range*(h-pad.t-pad.b);
    const plotW=w-pad.l-pad.r,step=plotW/data.length,cw=Math.max(3,step*.56);
    ctx.strokeStyle="rgba(150,170,205,.10)";ctx.lineWidth=1;
    for(let i=0;i<5;i++){let yy=pad.t+i*(h-pad.t-pad.b)/4;ctx.beginPath();ctx.moveTo(pad.l,yy);ctx.lineTo(w-pad.r,yy);ctx.stroke();let val=max-i*range/4;ctx.fillStyle="#687890";ctx.font="9px DM Sans";ctx.fillText((val/1000).toFixed(2)+"k",w-pad.r+8,yy+3);}
    for(let i=0;i<data.length;i++){
      const c=data[i],x=pad.l+i*step+step/2,up=c.c>=c.o,color=up?"#32d69a":"#ff647c";
      ctx.strokeStyle=color;ctx.lineWidth=1.15;ctx.beginPath();ctx.moveTo(x,y(c.h));ctx.lineTo(x,y(c.l));ctx.stroke();
      let top=Math.min(y(c.o),y(c.c)),height=Math.max(1.5,Math.abs(y(c.o)-y(c.c)));
      ctx.fillStyle=color;ctx.fillRect(x-cw/2,top,cw,height);
    }
    const py=y(state.price);ctx.setLineDash([4,4]);ctx.strokeStyle="#9aa8ff99";ctx.beginPath();ctx.moveTo(pad.l,py);ctx.lineTo(w-pad.r,py);ctx.stroke();ctx.setLineDash([]);
    $("#priceMarker").style.top=Math.max(8,Math.min(h-28,py-10))+"px";
    $("#priceMarker").textContent=fmtPrice(state.price);
    const labels=["-50m","-40m","-30m","-20m","-10m","now"];
    ctx.fillStyle="#65748a";ctx.font="9px DM Sans";labels.forEach((v,i)=>ctx.fillText(v,pad.l+i*(plotW/5)-7,h-6));
  }
  function updateHeader(){
    $("#currentPrice").textContent=fmtPrice(state.price);
    $("#balanceValue").textContent=state.balance.toLocaleString("en-US",{minimumFractionDigits:2,maximumFractionDigits:2});
    $("#availableValue").textContent=money(state.balance);
    $("#payoutValue").textContent=money(Number($("#amountInput").value||0)*(1+payout));
    $("#priceChange").textContent=(Math.random()>.5?"+":"-")+rand(.01,.65).toFixed(2)+"%";
  }
  function toast(message,error=false){
    const el=document.createElement("div");el.className="toast"+(error?" error":"");el.textContent=message;$("#toastRegion").appendChild(el);
    setTimeout(()=>{el.style.opacity="0";el.style.transform="translateY(6px)";setTimeout(()=>el.remove(),250)},2600);
  }
  function openTrade(direction){
    const amount=Number($("#amountInput").value), expiry=Number($("#expirySelect").value);
    if(!Number.isFinite(amount)||amount<1||amount>state.balance){toast(t("invalidAmount"),true);return;}
    state.balance-=amount;
    state.positions.push({id:Date.now()+Math.random(),direction,amount,entry:state.price,expires:Date.now()+expiry*1000});
    updateHeader();renderPositions();toast(t("tradeOpened"));
  }
  function renderPositions(){
    $("#positionCount").textContent=state.positions.length;
    const list=$("#positionsList");
    if(!state.positions.length){list.className="empty-state";list.innerHTML=`<div class="empty-icon">⌁</div><span>${t("noPositions")}</span><small>${t("demoHint")}</small>`;return;}
    list.className="";list.innerHTML="";
    state.positions.forEach(p=>{
      const left=Math.max(0,Math.ceil((p.expires-Date.now())/1000));
      const el=document.createElement("div");el.className="position-item";
      el.innerHTML=`<div class="history-side"><strong class="${p.direction==="up"?"green-text":"red-text"}">${p.direction==="up"?"↗":"↘"} ${p.direction==="up"?t("up"):t("down")} · ${money(p.amount)}</strong><small>BTC/USD · ${fmtPrice(p.entry)}</small></div><strong>00:${String(left).padStart(2,"0")}</strong>`;
      list.appendChild(el);
    });
  }
  function settleTrades(){
    const now=Date.now(),remaining=[];
    state.positions.forEach(p=>{
      if(now<p.expires){remaining.push(p);return;}
      const won=p.direction==="up"?state.price>p.entry:state.price<p.entry;
      const result=won?p.amount*payout:-p.amount;
      if(won)state.balance+=p.amount*(1+payout);
      const item={won,amount:p.amount,result,direction:p.direction,time:new Date().toLocaleTimeString(state.lang==="ru"?"ru-RU":"en-US",{hour:"2-digit",minute:"2-digit"})};
      state.history.unshift(item);state.history=state.history.slice(0,5);
      toast(`${t("expired")}: ${won?t("win")+" "+money(result):t("loss")+" "+money(Math.abs(result))}`,!won);
    });
    state.positions=remaining;renderPositions();renderHistory();updateHeader();
  }
  function renderHistory(){
    const list=$("#historyList");if(!state.history.length){list.innerHTML=`<div class="empty-history">${t("historyEmpty")}</div>`;return;}
    list.innerHTML=state.history.map(h=>`<div class="history-item"><div class="history-side"><strong>${h.direction==="up"?"↗":"↘"} ${h.direction==="up"?t("up"):t("down")} · ${money(h.amount)}</strong><small>${h.time} · BTC/USD</small></div><strong class="${h.won?"green-text":"red-text"}">${h.won?"+":"−"}${money(Math.abs(h.result))}</strong></div>`).join("");
  }
  function tick(){
    const now=Date.now();
    if(now-state.lastTick>850){
      state.lastTick=now;
      const move=rand(-15,15);state.price=Math.max(100,state.price+move);
      let c=state.candles[state.candles.length-1];c.c=state.price;c.h=Math.max(c.h,state.price);c.l=Math.min(c.l,state.price);
      if(now-state.lastCandle>=60000){state.candles.push({o:state.price,c:state.price,h:state.price,l:state.price,time:now});state.candles=state.candles.slice(-100);state.lastCandle=now;}
      updateHeader();draw();settleTrades();
    }
    const sec=Math.max(0,59-Math.floor((now-state.lastCandle)/1000));
    $("#candleTimer").textContent="00:"+String(sec).padStart(2,"0");
    $("#clock").textContent=new Date().toLocaleTimeString("en-GB",{timeZone:"UTC",hour12:false});
    renderPositions();
    requestAnimationFrame(tick);
  }
  function setAmount(v){
    const n=Math.max(1,Math.min(state.balance,Math.round(Number(v)||1)));
    $("#amountInput").value=n;
    document.querySelectorAll("[data-amount]").forEach(b=>b.classList.toggle("selected",Number(b.dataset.amount)===n));
    updateHeader();
  }
  function applyLanguage(){
    document.documentElement.lang=state.lang;
    document.querySelectorAll("[data-i18n]").forEach(el=>{const key=el.dataset.i18n;if(t(key))el.textContent=t(key)});
    $("#languageToggle").textContent=state.lang.toUpperCase();
    const opts=$("#expirySelect").options;[30,60,120,300].forEach((v,i)=>opts[i].textContent=t("expiry"+v));
    renderPositions();renderHistory();updateHeader();
  }
  $("#upButton").addEventListener("click",()=>openTrade("up"));
  $("#downButton").addEventListener("click",()=>openTrade("down"));
  $("#amountInput").addEventListener("input",()=>{updateHeader();document.querySelectorAll("[data-amount]").forEach(b=>b.classList.toggle("selected",Number(b.dataset.amount)===Number($("#amountInput").value)))});
  $("#amountMinus").addEventListener("click",()=>setAmount(Number($("#amountInput").value)-10));
  $("#amountPlus").addEventListener("click",()=>setAmount(Number($("#amountInput").value)+10));
  document.querySelectorAll("[data-amount]").forEach(b=>b.addEventListener("click",()=>setAmount(b.dataset.amount)));
  $("#expirySelect").addEventListener("change",()=>{});
  $("#languageToggle").addEventListener("click",()=>{state.lang=state.lang==="ru"?"en":"ru";applyLanguage()});
  $("#profileButton").addEventListener("click",()=>toast(t("profileDemo")));
  document.querySelectorAll(".trade-tab").forEach(tab=>tab.addEventListener("click",()=>{
    document.querySelectorAll(".trade-tab").forEach(x=>x.classList.toggle("active",x===tab));
    $("#tradeTab").classList.toggle("hidden",tab.dataset.tab!=="trade");$("#infoTab").classList.toggle("hidden",tab.dataset.tab!=="info");
  }));
  seedCandles();updateHeader();resize();window.addEventListener("resize",resize);requestAnimationFrame(tick);
})();