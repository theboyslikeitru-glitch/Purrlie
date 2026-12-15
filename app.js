(() => {
  const $ = s => document.querySelector(s);
  const canvas = $("#chartCanvas"), ctx = canvas.getContext("2d");
  const assets = [
    {id:"BTCUSD",name:"BTC/USD OTC",symbol:"₿",price:67482.36,decimals:2,payout:91},
    {id:"ETHUSD",name:"ETH/USD OTC",symbol:"Ξ",price:3521.84,decimals:2,payout:90},
    {id:"EURUSD",name:"EUR/USD OTC",symbol:"€",price:1.08426,decimals:5,payout:92},
    {id:"GBPUSD",name:"GBP/USD OTC",symbol:"£",price:1.27184,decimals:5,payout:91},
    {id:"USDJPY",name:"USD/JPY OTC",symbol:"¥",price:149.382,decimals:3,payout:90}
  ];
  const expiryLabels = {5:"5 секунд",15:"15 секунд",30:"30 секунд",60:"1 минута",180:"3 минуты",300:"5 минут",900:"15 минут",1800:"30 минут",3600:"60 минут",7200:"2 часа",14400:"4 часа"};
  const tfLabels = {5:"5с",15:"15с",30:"30с",60:"1м",300:"5м",900:"15м",3600:"1ч"};
  const state = {
    asset:assets[0], balance:10000, timeframe:60, expiry:60, candles:[], positions:[], history:[],
    lastCandle:Date.now(), lastTick:0, viewOffset:0, visibleCount:100, dragging:false, dragX:0, dragOffset:0,
    zoom:1, frame:null
  };
  const payoutRate = () => state.asset.payout;
  const money = n => "$"+n.toLocaleString("en-US",{minimumFractionDigits:2,maximumFractionDigits:2});
  const priceFmt = n => n.toLocaleString("en-US",{minimumFractionDigits:state.asset.decimals,maximumFractionDigits:state.asset.decimals});
  const rand = (a,b) => a+Math.random()*(b-a);
  const clamp = (n,a,b) => Math.max(a,Math.min(b,n));
  function stepSize(){return state.asset.price<10?0.00001:state.asset.price<500?0.001:0.01}
  function randomWalk(p){const scale=p<10?.00013:p<500?.00065:p<5000?.0015:.00032;return p*(1+rand(-scale,scale))}
  function makeCandle(prev,time){
    const o=prev,c=randomWalk(o),pad=Math.abs(c-o)+o*(state.asset.price<10?.00005:.00012);
    return {o,c,h:Math.max(o,c)+rand(0,pad),l:Math.min(o,c)-rand(0,pad),time};
  }
  function seedHistory(){
    state.candles=[];let p=state.asset.price,now=Date.now(),span=state.timeframe*1000;
    for(let i=550;i>=0;i--){const c=makeCandle(p,now-i*span);state.candles.push(c);p=c.c;}
    state.asset.price=p;state.lastCandle=now-(now%span);
    state.viewOffset=0;updateHeader();resize();
  }
  function resize(){
    const r=canvas.getBoundingClientRect(),dpr=Math.min(window.devicePixelRatio||1,2);
    canvas.width=Math.max(1,Math.floor(r.width*dpr));canvas.height=Math.max(1,Math.floor(r.height*dpr));
    ctx.setTransform(dpr,0,0,dpr,0,0);draw();
  }
  function chartBounds(data,w,h){
    const highs=data.map(c=>c.h),lows=data.map(c=>c.l);
    let hi=Math.max(...highs),lo=Math.min(...lows);const pad=(hi-lo)*.09||hi*.001;
    hi+=pad;lo-=pad;return {hi,lo,range:hi-lo};
  }
  function draw(){
    const w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h||!state.candles.length)return;
    ctx.clearRect(0,0,w,h);
    const total=state.candles.length, end=Math.max(1,total-state.viewOffset), count=Math.min(total,state.visibleCount);
    const start=Math.max(0,end-count),data=state.candles.slice(start,end);
    if(!data.length)return;
    const pad={l:12,r:76,t:42,b:30},plotW=w-pad.l-pad.r,plotH=h-pad.t-pad.b;
    const {hi,lo,range}=chartBounds(data,w,h),y=v=>pad.t+(hi-v)/range*plotH;
    const step=plotW/data.length,cw=Math.max(2,Math.min(14,step*.62));
    // Grid and price scale
    ctx.strokeStyle="rgba(147,166,198,.105)";ctx.lineWidth=1;ctx.font="9px DM Sans";ctx.fillStyle="#738198";
    for(let i=0;i<6;i++){const yy=pad.t+i*plotH/5,val=hi-i*range/5;ctx.beginPath();ctx.moveTo(pad.l,yy);ctx.lineTo(w-pad.r,yy);ctx.stroke();ctx.fillText(priceFmt(val),w-pad.r+8,yy+3);}
    for(let i=0;i<7;i++){const xx=pad.l+i*plotW/6;ctx.beginPath();ctx.moveTo(xx,pad.t);ctx.lineTo(xx,h-pad.b);ctx.stroke();}
    // Candles
    data.forEach((c,i)=>{
      const x=pad.l+i*step+step/2,up=c.c>=c.o,color=up?"#32d69a":"#ff647c";
      ctx.strokeStyle=color;ctx.lineWidth=1.15;ctx.beginPath();ctx.moveTo(x,y(c.h));ctx.lineTo(x,y(c.l));ctx.stroke();
      const top=Math.min(y(c.o),y(c.c)),height=Math.max(1.4,Math.abs(y(c.o)-y(c.c)));
      ctx.fillStyle=color;ctx.fillRect(x-cw/2,top,cw,height);
    });
    // Active trade entry levels and markers
    state.positions.forEach(p=>{
      if(p.assetId!==state.asset.id)return;
      const idx=state.candles.findIndex(c=>c.time>=p.openedAt);
      if(idx<start||idx>=end)return;
      const x=pad.l+(idx-start)*step+step/2,py=y(p.entry);
      ctx.save();ctx.setLineDash([5,4]);ctx.strokeStyle=p.direction==="up"?"#32d69a":"#ff647c";ctx.lineWidth=1;
      ctx.beginPath();ctx.moveTo(x,py);ctx.lineTo(w-pad.r,py);ctx.stroke();ctx.restore();
      ctx.beginPath();ctx.arc(x,py,5,0,Math.PI*2);ctx.fillStyle=p.direction==="up"?"#32d69a":"#ff647c";ctx.fill();
      ctx.font="bold 9px DM Sans";ctx.fillStyle="#0a111d";ctx.textAlign="center";ctx.textBaseline="middle";ctx.fillText(p.direction==="up"?"↑":"↓",x,py+.5);ctx.textAlign="left";ctx.textBaseline="alphabetic";
      ctx.fillStyle=p.direction==="up"?"#32d69a":"#ff647c";ctx.font="9px DM Sans";ctx.fillText(`${p.direction==="up"?"ВВЕРХ":"ВНИЗ"} ${money(p.amount)}`,Math.min(x+8,w-pad.r-95),py-7);
    });
    // Current price guide
    const current=state.asset.price,py=y(current);
    ctx.setLineDash([4,4]);ctx.strokeStyle="#9aa8ffb0";ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(pad.l,py);ctx.lineTo(w-pad.r,py);ctx.stroke();ctx.setLineDash([]);
    ctx.fillStyle="#9aa8ff";ctx.fillRect(w-pad.r+2,py-9,70,18);ctx.fillStyle="#0b1120";ctx.font="bold 9px DM Sans";ctx.fillText(priceFmt(current),w-pad.r+6,py+3);
    // Axis time labels
    ctx.fillStyle="#697991";ctx.font="9px DM Sans";
    for(let i=0;i<5;i++){const idx=Math.floor(i*(data.length-1)/4),c=data[idx];if(c){const label=new Date(c.time).toLocaleTimeString("ru-RU",{hour:"2-digit",minute:"2-digit",second:state.timeframe<60?"2-digit":undefined});ctx.fillText(label,pad.l+idx*step-8,h-9);}}
    // Countdown placed beside latest candle
    const last=data[data.length-1],lastX=pad.l+(data.length-.5)*step,lastY=y(last.c);
    const remain=Math.max(0,state.timeframe-Math.floor((Date.now()-state.lastCandle)/1000));
    const label=`${String(Math.floor(remain/60)).padStart(2,"0")}:${String(remain%60).padStart(2,"0")}`;
    const bx=clamp(lastX+8,pad.l+4,w-pad.r-65),by=clamp(lastY-12,pad.t+4,h-pad.b-24);
    ctx.fillStyle="#18253a";roundRect(ctx,bx,by,57,20,5);ctx.fill();
    ctx.fillStyle="#dce4f7";ctx.font="bold 9px DM Sans";ctx.fillText(label,bx+9,by+13);
    $("#candleTimer").textContent=label;
    $("#ohlcInfo").textContent=`ОТКР ${priceFmt(last.o)}　МАКС ${priceFmt(last.h)}　МИН ${priceFmt(last.l)}　ЗАКР ${priceFmt(last.c)}`;
    $("#visibleRange").textContent=`Показано ${data.length} из ${state.candles.length} свечей · доступна история`;
  }
  function roundRect(c,x,y,w,h,r){c.beginPath();c.moveTo(x+r,y);c.arcTo(x+w,y,x+w,y+h,r);c.arcTo(x+w,y+h,x,y+h,r);c.arcTo(x,y+h,x,y,r);c.arcTo(x,y,x+w,y,r);c.closePath();}
  function updateHeader(){
    $("#assetName").textContent=state.asset.name;$("#assetSymbol").textContent=state.asset.symbol;$("#assetFootnote").textContent=state.asset.name;
    $("#currentPrice").textContent=priceFmt(state.asset.price);$("#payoutPill").textContent=`Выплата ${payoutRate()}%`;
    $("#balanceValue").textContent=state.balance.toLocaleString("en-US",{minimumFractionDigits:2,maximumFractionDigits:2});
    $("#availableValue").textContent=money(state.balance);
    const amount=Number($("#amountInput").value)||0,profit=amount*payoutRate()/100;
    $("#payoutValue").textContent=money(amount+profit);$("#profitValue").textContent="+"+money(profit);
    const diff=(Math.random()*.32).toFixed(2);$("#priceChange").textContent="+"+diff+"%";
  }
  function toast(msg,error=false){const e=document.createElement("div");e.className="toast"+(error?" error":"");e.textContent=msg;$("#toastRegion").append(e);setTimeout(()=>{e.style.opacity="0";setTimeout(()=>e.remove(),250)},2600)}
  function setAmount(v){$("#amountInput").value=Math.max(1,Math.round(Number(v)||1));document.querySelectorAll("[data-amount]").forEach(b=>b.classList.toggle("selected",Number(b.dataset.amount)===Number($("#amountInput").value)));updateHeader()}
  function toggleMenu(menu,button,force){const open=force??menu.classList.contains("hidden");menu.classList.toggle("hidden",!open);button.setAttribute("aria-expanded",String(open));}
  function buildAssetMenu(){
    $("#assetMenu").innerHTML=assets.map(a=>`<button class="asset-option ${a.id===state.asset.id?"active":""}" data-asset="${a.id}"><span class="asset-symbol">${a.symbol}</span><span><strong>${a.name}</strong><small>Выплата ${a.payout}%</small></span></button>`).join("");
    document.querySelectorAll("[data-asset]").forEach(b=>b.addEventListener("click",()=>{state.asset=assets.find(a=>a.id===b.dataset.asset);state.positions=state.positions;buildAssetMenu();toggleMenu($("#assetMenu"),$("#assetPicker"),false);seedHistory();renderPositions();}));
  }
  function setExpiry(seconds){
    state.expiry=seconds;$("#expiryLabel").textContent=expiryLabels[seconds];
    document.querySelectorAll("[data-expiry]").forEach(b=>b.classList.toggle("selected",Number(b.dataset.expiry)===seconds));
    toggleMenu($("#expiryMenu"),$("#expiryTrigger"),false);
  }
  function setTimeframe(seconds){
    state.timeframe=seconds;state.viewOffset=0;state.lastCandle=Date.now()-(Date.now()%(seconds*1000));
    document.querySelectorAll("[data-tf]").forEach(b=>b.classList.toggle("active",Number(b.dataset.tf)===seconds));
    // Rebuild historical bars at the selected interval while preserving current quote.
    seedHistory();draw();
  }
  function placeTrade(direction){
    const amount=Number($("#amountInput").value);
    if(!Number.isFinite(amount)||amount<1||amount>state.balance){toast("Введите сумму в пределах доступного баланса",true);return}
    const now=Date.now(),p={id:now+Math.random(),assetId:state.asset.id,assetName:state.asset.name,direction,amount,entry:state.asset.price,openedAt:now,expiresAt:now+state.expiry*1000,payout:payoutRate()};
    state.balance-=amount;state.positions.push(p);updateHeader();renderPositions();draw();toast(`Сделка ${direction==="up"?"ВВЕРХ":"ВНИЗ"} открыта · ${state.asset.name}`);
  }
  function renderPositions(){
    $("#positionCount").textContent=state.positions.length;
    const list=$("#positionsList");
    if(!state.positions.length){list.className="positions-empty";list.textContent="Активные сделки появятся здесь";return}
    list.className="";
    list.innerHTML=state.positions.map(p=>{
      const sec=Math.max(0,Math.ceil((p.expiresAt-Date.now())/1000)),time=sec>=3600?`${Math.floor(sec/3600)}:${String(Math.floor(sec%3600/60)).padStart(2,"0")}:${String(sec%60).padStart(2,"0")}`:`${String(Math.floor(sec/60)).padStart(2,"0")}:${String(sec%60).padStart(2,"0")}`;
      return `<div class="position-row"><div class="position-main"><strong class="${p.direction==="up"?"up-text":"down-text"}">${p.direction==="up"?"↗ ВВЕРХ":"↘ ВНИЗ"} · ${money(p.amount)}</strong><small>${p.assetName} · ${priceFmtFor(p.entry,p.assetId)}</small></div><strong class="position-timer">${time}</strong></div>`;
    }).join("");
  }
  function priceFmtFor(v,id){const a=assets.find(x=>x.id===id)||state.asset;return v.toLocaleString("en-US",{minimumFractionDigits:a.decimals,maximumFractionDigits:a.decimals})}
  function settleTrades(){
    const now=Date.now(),left=[];
    state.positions.forEach(p=>{
      if(now<p.expiresAt){left.push(p);return}
      const finalAsset=assets.find(a=>a.id===p.assetId)||state.asset,finalPrice=finalAsset.price;
      const won=p.direction==="up"?finalPrice>p.entry:finalPrice<p.entry;
      const profit=won?p.amount*p.payout/100:-p.amount;
      if(won)state.balance+=p.amount+profit;
      state.history.unshift({asset:p.assetName,direction:p.direction,amount:p.amount,profit,won,time:new Date().toLocaleTimeString("ru-RU",{hour:"2-digit",minute:"2-digit"})});
      state.history=state.history.slice(0,8);
      toast(`${p.assetName}: ${won?"прибыль ":"убыток "}${money(Math.abs(profit))}`,!won);
    });
    state.positions=left;renderPositions();renderHistory();updateHeader();draw();
  }
  function renderHistory(){
    const el=$("#historyList");if(!state.history.length){el.className="history-empty";el.textContent="История операций пока пуста";return}
    el.className="history-grid";el.innerHTML=state.history.map(h=>`<div class="history-item"><div>${h.direction==="up"?"↗":"↘"} ${h.asset}<small>${h.time} · ${money(h.amount)}</small></div><strong class="${h.won?"up-text":"down-text"}">${h.won?"+":"−"}${money(Math.abs(h.profit))}</strong></div>`).join("");
  }
  function tick(){
    const now=Date.now();
    if(now-state.lastTick>700){
      state.lastTick=now;
      assets.forEach(a=>{const scale=a.price<10?.00009:a.price<500?.0003:.00014;a.price*=1+rand(-scale,scale)});
      const span=state.timeframe*1000;
      if(now-state.lastCandle>=span){
        const prev=state.candles[state.candles.length-1].c;
        state.candles.push(makeCandle(prev,state.lastCandle+span));state.candles=state.candles.slice(-1050);state.lastCandle+=span;
      }
      const c=state.candles[state.candles.length-1];c.c=state.asset.price;c.h=Math.max(c.h,c.c);c.l=Math.min(c.l,c.c);
      updateHeader();draw();settleTrades();
    }
    $("#clock").textContent=new Date().toLocaleTimeString("ru-RU",{timeZone:"UTC",hour12:false});
    renderPositions();requestAnimationFrame(tick);
  }
  // Chart pan: drag left/right; load up to 500 earlier bars from the locally held history.
  canvas.addEventListener("pointerdown",e=>{state.dragging=true;state.dragX=e.clientX;state.dragOffset=state.viewOffset;canvas.setPointerCapture(e.pointerId)});
  canvas.addEventListener("pointermove",e=>{if(!state.dragging)return;const dx=e.clientX-state.dragX,step=canvas.clientWidth/Math.min(state.visibleCount,state.candles.length);state.viewOffset=clamp(state.dragOffset+Math.round(dx/Math.max(1,step)),0,500);draw()});
  canvas.addEventListener("pointerup",()=>state.dragging=false);canvas.addEventListener("pointercancel",()=>state.dragging=false);
  canvas.addEventListener("wheel",e=>{e.preventDefault();state.visibleCount=clamp(state.visibleCount+(e.deltaY>0?8:-8),35,180);draw()},{passive:false});
  $("#assetPicker").addEventListener("click",()=>toggleMenu($("#assetMenu"),$("#assetPicker")));
  $("#expiryTrigger").addEventListener("click",()=>toggleMenu($("#expiryMenu"),$("#expiryTrigger")));
  document.querySelectorAll("[data-expiry]").forEach(b=>b.addEventListener("click",()=>setExpiry(Number(b.dataset.expiry))));
  document.querySelectorAll("[data-tf]").forEach(b=>b.addEventListener("click",()=>setTimeframe(Number(b.dataset.tf))));
  document.querySelectorAll("[data-amount]").forEach(b=>b.addEventListener("click",()=>setAmount(b.dataset.amount)));
  $("#amountMinus").addEventListener("click",()=>setAmount(Number($("#amountInput").value)-10));
  $("#amountPlus").addEventListener("click",()=>setAmount(Number($("#amountInput").value)+10));
  $("#amountInput").addEventListener("input",updateHeader);
  $("#upButton").addEventListener("click",()=>placeTrade("up"));$("#downButton").addEventListener("click",()=>placeTrade("down"));
  $("#expandChart").addEventListener("click",()=>{document.body.classList.toggle("chart-expanded");setTimeout(resize,80);$("#expandChart").textContent=document.body.classList.contains("chart-expanded")?"⛶":"⛶"});
  $("#profileButton").addEventListener("click",()=>toast("Профиль пользователя"));
  document.addEventListener("click",e=>{if(!e.target.closest(".asset-picker-wrap"))toggleMenu($("#assetMenu"),$("#assetPicker"),false);if(!e.target.closest(".expiry-block"))toggleMenu($("#expiryMenu"),$("#expiryTrigger"),false)});
  buildAssetMenu();seedHistory();setExpiry(60);updateHeader();window.addEventListener("resize",resize);requestAnimationFrame(tick);
})();