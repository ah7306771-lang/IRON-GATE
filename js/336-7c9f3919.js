/* igScreenRefresh — F8 / زرار 🔄: تحديث الشاشة الحالية بس (يجيب الداتا من السيرفر ويرسم الشاشة تاني) من غير ريفرش البرنامج كله.
   F5 فاضل زي ما هو: ريفرش كامل محمي. */
(function(){
  "use strict";
  if(window.__igScreenRefresh) return; window.__igScreenRefresh=true;
  var busy=false;
  function has(n){ try{ return typeof window[n]==="function"; }catch(e){ return false; } }
  function T(m,k){ try{ toast(m,k||""); }catch(e){} }
  function logged(){ try{ return !!currentUser; }catch(e){ return false; } }
  /* أزرار تحديث القراءة فقط اللي جوه الشاشات — بنناديها بعد الرسم عشان كل تقرير يجيب داتته من جديد */
  var RELOAD_RE=/^\s*(glLoad\(true\)|faReloadDb\(\)|wipReload\(\)|igPurchaseLoad\(\)|glRecRefresh\(\)|renderBalSummary\([^()]*\)|renderBankFees\(\)|trfCustReload\(\)|igSDReload\(\)|renderSafeDaily\(\)|adTrRefresh\(\)|custodyReload\(\)|dxRefresh\(\)|renderBankChq\(\)|tgActivityLoad\(\)|saRefresh\(\)|acctRefresh\(\)|renderChequeRegister\(\)|renderOutgoingChequeRegister\(\)|renderChequeCalendar\(\)|trashRefresh\(\)|lsReload\(\)|cfRefresh\(\)|opsReload\(\)|renderAlertsCenter\(\)|pdRefresh\(\)|pc\.reload\(\)|ccLoad\(\)|pbiLoad\(true\)|renderBankBoard\(\)|prcReload\(\)|mrcReload\(\)|rspReload\(\)|dcashRefresh\(\)|siListRefresh\(true\)|sgRender\(\)|vclReload\(\))\s*;?\s*$/;
  function pageReloads(){
    var c=document.getElementById("content"); if(!c) return [];
    var seen={},out=[];
    c.querySelectorAll("[onclick]").forEach(function(b){
      var v=b.getAttribute("onclick")||""; var m=v.match(RELOAD_RE); if(!m) return;
      var k=m[1].replace(/\s+/g,""); if(seen[k]) return; seen[k]=1; out.push(k);
    });
    return out;
  }
  function saveScroll(){
    var s={w:window.scrollY||0,els:[]};
    try{ var c=document.getElementById("content"); if(c) s.c=c.scrollTop;
      document.querySelectorAll("#content [id]").forEach(function(el){ if(el.scrollTop>0||el.scrollLeft>0) s.els.push([el.id,el.scrollTop,el.scrollLeft]); });
    }catch(e){}
    return s;
  }
  function restoreScroll(s){
    try{ window.scrollTo(0,s.w); var c=document.getElementById("content"); if(c&&s.c!=null) c.scrollTop=s.c;
      s.els.forEach(function(a){ var el=document.getElementById(a[0]); if(el){ el.scrollTop=a[1]; el.scrollLeft=a[2]; } });
    }catch(e){}
  }
  function modalOpen(){
    try{
      var mb=document.getElementById("modalBackdrop");
      if(mb&&mb.offsetParent!==null&&getComputedStyle(mb).display!=="none") return true;
      if(document.querySelector(".ig-dlg-bg")) return true;
    }catch(e){}
    return false;
  }
  function spin(on){ ["igSrfBtn","igSrfAp"].forEach(function(id){ var b=document.getElementById(id); if(b){ b.classList.toggle("spin",!!on); b.disabled=!!on; } }); }
  function bustCaches(){
    try{ if(typeof glState!=="undefined"&&glState) glState.loadedAt=0; }catch(e){}
    try{ _dxTrCache=null; }catch(e){}
    try{ _adTrCache=null; }catch(e){}
    try{ if(has("acctCtx")) acctCtx(true); }catch(e){}
    try{ window._supPostMapAt=0; }catch(e){}
    try{ if(typeof _nbCache!=="undefined"&&_nbCache) _nbCache.t=0; }catch(e){}
    try{ if(typeof glStm!=="undefined"&&glStm) glStm.loaded=false; }catch(e){}
    try{ if(typeof glNsb!=="undefined"&&glNsb) glNsb.loaded=false; }catch(e){}
    try{ if(typeof glRecState!=="undefined"&&glRecState) glRecState.loaded=false; }catch(e){}
  }
  async function rerender(page){
    /* أمر بيع مفتوح للعرض: نرجّعه من الداتا الجديدة */
    try{
      if(page==="saleOrder"&&typeof soLoadedId!=="undefined"&&soLoadedId&&!(typeof soVirtualMode!=="undefined"&&soVirtualMode)&&(state.saleOrders||[]).some(function(x){return x.id===soLoadedId;})){
        window.__saKeep=true; try{ soLoad(soLoadedId); }finally{ window.__saKeep=false; } return;
      }
    }catch(e){}
    /* بوليصة / فاتورة مفتوحة */
    try{
      if((page==="shipments"||page==="salesInvoices")&&typeof editingId!=="undefined"&&editingId&&editingSrc!=="new"){
        var list=editingSrc==="shipments"?state.shipments:state.policies;
        if((list||[]).some(function(x){return x.id===editingId;})){ loadRecord(editingSrc,editingId,!viewOnly); return; }
      }
    }catch(e){}
    /* أمر/فاتورة شراء مفتوحة: نسيب الفورم */
    try{ if((page==="purchaseOrders"||page==="purchaseInvoices")&&typeof igPurchaseFormOpen!=="undefined"&&igPurchaseFormOpen) window.__igPurKeep=true; }catch(e){}
    try{ if(page==="receipts"||page==="payments"||page==="treasuryTransfer") window.__txScopeNext=(typeof txScope!=="undefined"?txScope:undefined); }catch(e){}
    go(page);
  }
  async function igScreenRefresh(){
    if(!logged()) return;
    if(busy){ return; }
    /* 1) تعديلات مش محفوظة: نسأل (حفظ / تجاهل / خليك) زي F5 */
    try{
      var ad=has("igActiveDirty")?igActiveDirty():"";
      if(ad){
        var label=ad==="saleOrder"?"أمر البيع":ad==="shipments"?"البوليصة":"عرض السعر";
        var ok=has("igResolveDirty")?await igResolveDirty(label):false;
        if(!ok) return;
        if(has("igActiveDirty")&&igActiveDirty()) return;
      }else if(typeof dirty!=="undefined"&&dirty&&!(typeof viewOnly!=="undefined"&&viewOnly)){
        var yes=await _igDialog({title:"تحديث الشاشة",msg:"فيه تعديلات على الشاشة دي لسه ما اتحفظتش.\nلو حدّثت الشاشة هتضيع. أكمّل؟",ok:"أيوه حدّث",cancel:"لا، خليني",danger:true,focusNo:true});
        if(!yes) return;
        try{ dirty=false; }catch(e){}
      }
    }catch(e){ console.warn("igScreenRefresh dirty check",e); return; }
    if(modalOpen()){ T("اقفل النافذة المفتوحة الأول وبعدين حدّث الشاشة (F8)","err"); return; }
    /* 3) لو فيه حفظ شغال أو تعديلات لسه ما اترفعتش: نحفظها الأول، وبعدين نحدّث (عشان التحديث ما يضيّعهاش) */
    function pending(){ try{ return !!((typeof syncBusy!=="undefined"&&syncBusy)||(typeof hasPendingLocalChanges==="function"&&hasPendingLocalChanges())); }catch(e){ return false; } }
    function syncErr(){ try{ var el=document.getElementById("igSync"); return !!(el&&el.dataset&&el.dataset.s==="error"); }catch(e){ return false; } }
    if(syncErr()){ T("فيه تعديلات ما اتحفظتش على السيرفر — اضغط علامة الحفظ اللي فوق الأول، وبعدين F8","err"); return; }
    if(pending()||(has("igSyncBusy")&&igSyncBusy())){
      busy=true; spin(true); T("بحفظ التعديلات الأول…");
      try{
        var runs=0;
        for(var w=0;w<40&&pending();w++){
          if(runs<2&&!(typeof syncBusy!=="undefined"&&syncBusy)&&typeof syncMaster==="function"){ runs++; try{ await syncMaster(); }catch(e){} }
          else await new Promise(function(r){ setTimeout(r,250); });
          if(syncErr()) break;
        }
        for(var w2=0;w2<40&&has("igSyncBusy")&&igSyncBusy()&&!syncErr();w2++) await new Promise(function(r){ setTimeout(r,250); });
      }finally{ busy=false; spin(false); }
      if(syncErr()||pending()){ T("فيه تعديلات لسه ما اتحفظتش على السيرفر، فما حدّثتش الشاشة عشان ما تضيعش. جرّب F8 كمان شوية","err"); return; }
    }
    busy=true; spin(true);
    var page=currentPage, sc=saveScroll(), rrb=false;
    try{ if(typeof remoteRefreshBusy!=="undefined"){ rrb=remoteRefreshBusy; remoteRefreshBusy=true; } }catch(e){}
    T("جاري تحديث الشاشة…");
    try{
      await _withTop(function(){ return loadMaster(isAdmin()); });
      bustCaches();
      try{ if(/^hr/.test(page)&&!(typeof hrLoading!=="undefined"&&hrLoading)) hrSynced=false; }catch(e){}
      try{ if(/^con[A-Z]/.test(page)&&!(typeof conLoading!=="undefined"&&conLoading)) conSynced=false; }catch(e){}
      try{ if(typeof custodyCache!=="undefined"&&custodyCache&&custodyCache.loaded&&/custody/i.test(page)) custodyCache.loaded=false; }catch(e){}
      if(currentPage!==page){ busy=false; spin(false); return; }
      await rerender(page);
      var fns=pageReloads(), errs=0;
      for(var i=0;i<fns.length;i++){
        try{ var r=(new Function("return "+fns[i]))(); if(r&&typeof r.then==="function") await r; }catch(e){ errs++; console.warn("igScreenRefresh reload",fns[i],e); }
      }
      try{ if(has("saFloatRender")) saFloatRender(); }catch(e){}
      window.__igLastScreenRefresh=Date.now();
      setTimeout(function(){ restoreScroll(sc); },30);
      T(errs?"اتحدثت الشاشة، بس جزء منها ما اتحمّلش — جرّب تاني":"تم تحديث الشاشة",errs?"err":"ok");
    }catch(e){
      console.warn("igScreenRefresh",e);
      T("ما قدرتش أحدّث الشاشة دلوقتي — اتأكد من النت وجرّب تاني","err");
    }finally{
      busy=false; spin(false);
      try{ if(typeof remoteRefreshBusy!=="undefined") remoteRefreshBusy=rrb; }catch(e){}
    }
  }
  window.igScreenRefresh=igScreenRefresh;

  document.addEventListener("keydown",function(e){
    if(e.key!=="F8"||e.ctrlKey||e.metaKey||e.altKey) return;
    if(!logged()) return;
    e.preventDefault(); e.stopPropagation();
    if(e.repeat) return;
    igScreenRefresh();
  },true);

  /* زرار في الشريط العلوي (مهم للموبايل) */
  function css(){
    if(document.getElementById("igSrfCss")) return;
    var s=document.createElement("style"); s.id="igSrfCss";
    s.textContent='html body:not(#_) .topbar .ig-srf{width:36px;height:36px;min-height:0;padding:0;box-sizing:border-box;display:inline-flex;align-items:center;justify-content:center;flex:0 0 auto;background:#fff;border:1px solid #dfe5ee;border-radius:10px;color:#1d2f4f;cursor:pointer;margin-inline-end:6px}'+
      'html body:not(#_) .topbar .ig-srf:hover{border-color:#D4A017;background:#fffaf0}'+
      'html body:not(#_) .topbar .ig-srf svg{display:block}'+
      'html body:not(#_) .topbar .ig-srf.spin svg{animation:igSrfSpin .8s linear infinite}'+
      'html body:not(#_) .topbar .ig-srf:disabled{opacity:.7;cursor:progress}'+
      'html body:not(#_) .ap-bar .ig-srf-ap{flex:0 0 auto;width:30px;height:27px;padding:0;justify-content:center;box-sizing:border-box;margin-inline-end:4px}'+
      '.ap-bar .ig-srf-ap svg{flex:0 0 auto;width:15px;height:15px}'+
      '.ap-bar .ig-srf-ap.spin svg{animation:igSrfSpin .8s linear infinite}'+
      '.ap-bar .ig-srf-ap:disabled{opacity:.75;cursor:progress}'+
      '@keyframes igSrfSpin{to{transform:rotate(-360deg)}}'+
      '@media(max-width:700px){html body:not(#_) .topbar .ig-srf{width:34px;height:34px;margin-inline-end:4px}}'+
      '@media print{.ig-srf{display:none!important}}';
    document.head.appendChild(s);
  }
  function mkSvg(c,n){ n=n||17; return '<svg width="'+n+'" height="'+n+'" viewBox="0 0 24 24" fill="none" stroke="'+c+'" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 11a8 8 0 1 0-2.3 5.7"/><path d="M20 4v7h-7"/></svg>'; }
  function apVisible(){ var a=document.getElementById("apBar"); return !!(a&&getComputedStyle(a).display!=="none"&&a.offsetHeight>0); }
  /* على الكمبيوتر: زرار «تحديث» في الشريط الكحلي جنب «بحث» و«الرئيسية» (فيه مكان، والشريط الأبيض مليان قوائم) */
  function addApBtn(){
    var a=document.getElementById("apBar"); if(!a) return;
    if(document.getElementById("igSrfAp")) return;
    var first=a.querySelector(".ap-act"); if(!first) return;
    css();
    var b=document.createElement("button");
    b.type="button"; b.id="igSrfAp"; b.className="ap-act ig-srf-ap";
    b.title="تحديث الشاشة دي بس — يجيب آخر داتا من غير ريفرش البرنامج (F8)"; b.setAttribute("aria-label","تحديث الشاشة الحالية بس (F8)");
    b.innerHTML=mkSvg("currentColor");
    b.addEventListener("click",function(){ igScreenRefresh(); });
    a.insertBefore(b,first);
  }
  /* على الموبايل (الشريط الكحلي مخفي): زرار أيقونة في الشريط العلوي */
  function addTopBtn(){
    var tb=document.querySelector(".topbar"); if(!tb) return;
    var b=document.getElementById("igSrfBtn");
    if(!b){
      css();
      b=document.createElement("button");
      b.type="button"; b.id="igSrfBtn"; b.className="ig-srf";
      b.title="تحديث الشاشة دي بس (F8)"; b.setAttribute("aria-label","تحديث الشاشة الحالية بس (F8)");
      b.innerHTML=mkSvg("currentColor",19);
      b.addEventListener("click",function(){ igScreenRefresh(); });
      var anchor=document.getElementById("igSync")||tb.querySelector(".tb-cust")||tb.querySelector(".user");
      if(anchor&&anchor.parentNode===tb) tb.insertBefore(b,anchor); else tb.appendChild(b);
    }
    b.style.display=apVisible()?"none":"";
  }
  function ensure(){ try{ addApBtn(); addTopBtn(); }catch(e){} }
  var mo=null;
  function watch(){
    ensure();
    var a=document.getElementById("apBar");
    if(a&&!mo&&window.MutationObserver){ mo=new MutationObserver(function(){ if(!document.getElementById("igSrfAp")) setTimeout(ensure,0); }); mo.observe(a,{childList:true}); }
  }
  if(document.readyState==="loading") document.addEventListener("DOMContentLoaded",watch); else watch();
  window.addEventListener("resize",function(){ ensure(); });
  setInterval(function(){ if(logged()){ if(!mo) watch(); else ensure(); } },2000);

  /* سطر F8 في شاشة الاختصارات (F1) */
  try{
    var _help=window.showShortcutsHelp;
    window.showShortcutsHelp=function(){
      if(typeof _igDialog!=="function"){ return _help&&_help.apply(this,arguments); }
      _igDialog({title:"⌨ اختصارات لوحة المفاتيح",msg:"F8               تحديث الشاشة الحالية بس (يجيب آخر داتا من غير ريفرش البرنامج)\nF5               ريفرش البرنامج كله\nCtrl + K         بحث سريع (شاشات / عملاء / أوامر)\nCtrl + S         حفظ الشاشة الحالية (لو فيها زرار حفظ)\nCtrl + P         طباعة الشاشة الحالية\nCtrl + B         تحويل الشريط الجانبي (طي/فتح)\nF1               عرض هذه الشاشة\nF2               إنشاء جديد (لو الشاشة بتدعم)\nEsc              إغلاق أي نافذة مفتوحة\n←/→              تنقل بين تابات (في الشاشات اللي فيها tabs)",ok:"حسنًا",single:true});
    };
  }catch(e){}
})();
