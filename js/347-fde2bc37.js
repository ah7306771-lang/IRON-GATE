/* igAdvBell (31/12): لوحة «طلبات بانتظار اعتمادك» — سلف العهد اللي اتصرفت فعلًا ما تظهرش «بانتظار السحب».
   السبب: السيرفر (ig_hr_advances_guard) بيمسح disbursedTotal/status=disbursed اللي بيكتبها المتصفح عند صرف السلفة من العهدة،
   فبعد أي تحميل جديد السلفة بترجع «معتمدة» والمتبقي = المبلغ كله رغم إن حركة العهدة والقيد موجودين.
   هنا: لو السلفة مربوطة بحركة عهدة (custodyEntryId) ومفيش disbursedTotal → المصروف = مجموع حركات العهدة (أو المبلغ كله لو الحركات مش محمّلة).
   + إشعار «قرارات على طلبات سلفك» ما يظهرش لو مقدّم الطلب هو اللي اعتمده بنفسه، أو القرار أقدم من 30 يوم.
   + كروت السلف في اللوحة: الاسم في سطر والمبلغ في سطر، من غير ما المبلغ يتكسر. */
(function(){
  if(window.__igAdvBell) return; window.__igAdvBell=1;
  function ids(a){ try{ return [].concat(a&&a.custodyEntryIds||[], a&&a.custodyEntryId?[a.custodyEntryId]:[]).filter(Boolean).map(String); }catch(_){ return []; } }
  function cacheOk(){ try{ return typeof custodyCache!=="undefined"&&custodyCache&&Array.isArray(custodyCache.entries); }catch(_){ return false; } }
  function r2(x){ return Math.round((+x||0)*100)/100; }
  /* المصروف فعلًا من العهدة لسلفة السيرفر مسح منها disbursedTotal */
  function custDrawn(a){
    const L=ids(a); if(!L.length) return 0;
    if(cacheOk()){
      const set=new Set(L); let s=0, n=0;
      custodyCache.entries.forEach(function(e){ if(e&&set.has(String(e.id))&&!e.deleted_at&&String(e.entry_type||"out")==="out"){ s+=(+e.amount||0); n++; } });
      if(n) return r2(Math.min(s, +a.amount||0));
    }
    return r2(+a.amount||0);
  }
  function drawnOf(a){ const dt=+a.disbursedTotal||0; if(dt>0.005) return dt; return custDrawn(a); }
  window.igAdvDrawn=drawnOf;
  window.hrAdvRemaining=function(a){ if(!a) return 0; return Math.max(0, r2((+a.amount||0)-drawnOf(a))); };
  const _lab=window.hrAdvStatusLabel, _sh=window.hrAdvStatusShort;
  function fix(orig){ return function(a){
    try{ if(a&&a.status==="approved"&&!(+a.disbursedTotal>0)&&ids(a).length){ return window.hrAdvRemaining(a)<=0.005?"مصروفة":"مصروفة جزئيًا"; } }catch(_){ }
    return orig?orig.apply(this,arguments):"—";
  }; }
  if(typeof _lab==="function") window.hrAdvStatusLabel=fix(_lab);
  if(typeof _sh==="function") window.hrAdvStatusShort=fix(_sh);
  const DAY=864e5;
  const _bx=window.saAdvBellExtra;
  window.saAdvBellExtra=function(){
    let out={custody:[],req:[],ready:[],mine:[],due:[]};
    try{ out=Object.assign(out,(_bx?_bx.apply(this,arguments):{})||{}); }catch(_){ }
    try{ out.custody=(out.custody||[]).filter(function(a){ return a&&window.hrAdvRemaining(a)>0.005; }); }catch(_){ }
    try{ out.ready=(out.ready||[]).filter(function(a){ return a&&window.hrAdvRemaining(a)>0.005; }); }catch(_){ }
    try{ out.mine=(out.mine||[]).filter(function(a){
      if(!a) return false;
      if(a.decidedBy!=null&&a.requestedBy!=null&&String(a.decidedBy)===String(a.requestedBy)) return false;
      const t=Date.parse(a.decidedAt||a.approvedAt||a.rejectedAt||"");
      if(isFinite(t)&&Date.now()-t>30*DAY) return false;
      return true;
    }); }catch(_){ }
    return out;
  };
  /* شكل الكروت */
  try{
    const css=[
      "#saDock .sam-it.sam-adv,#saMini .sam-it.sam-adv",
      "html.igmx body:not(#_#_#_#_#_#_#_#_#_#_) #saMini .sam-it.sam-adv",
      "html body #app #content:not(#_#_#_#_#_#_#_#_#_#_) .sa-page #saDock .sam-it.sam-adv",
      "html.igmx body #app #content:not(#_#_#_#_#_#_#_#_#_#_) .sa-page #saDock .sam-it.sam-adv"
    ];
    const pre=css.join(","), b=css.map(s=>s+" b").join(","), sp=css.map(s=>s+" span").join(","), bf=css.map(s=>s+"::before").join(",");
    const st=document.createElement("style"); st.id="igAdvBellCss";
    st.textContent=pre+"{display:flex!important;flex-wrap:wrap!important;align-items:center!important;gap:3px 8px!important;white-space:normal!important;overflow:hidden!important;line-height:1.5!important}"+
      b+"{flex:1 1 0!important;min-width:0!important;white-space:normal!important;overflow-wrap:break-word!important;word-break:normal!important}"+
      sp+"{flex:0 0 100%!important;max-width:100%!important;white-space:nowrap!important;overflow:hidden!important;text-overflow:ellipsis!important;overflow-wrap:normal!important;font-variant-numeric:tabular-nums}"+
      bf+"{align-self:flex-start!important;margin-top:7px!important}"+
      css.slice(1).map(s=>s+" span").join(",")+"{padding-inline-start:18px!important}";
    (document.head||document.documentElement).appendChild(st);
  }catch(_){ }
  try{ if(typeof saFloatRender==="function") saFloatRender(); }catch(_){ }
})();
