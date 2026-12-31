/* Iron Gate — رصيد البنك بعد الحركة + فترات المقارنة السريعة (review18; 31/12: الرصيدين في سطر واحد، و«يسمح» في الصرف بس) */
(function(){
"use strict";
var W=window;
function num(v){var n=Number(String(v==null?"":v).replace(/[,\s\u066C]/g,"").replace(/[٠-٩]/g,function(d){return "٠١٢٣٤٥٦٧٨٩".indexOf(d)}));return isFinite(n)?n:0}
function money(v){return Math.abs(v).toLocaleString("en-US",{minimumFractionDigits:2,maximumFractionDigits:2})}
function cur(){try{return (W.state&&W.state.settings&&W.state.settings.currency)||"ج.م"}catch(e){return "ج.م"}}
function esc(s){return String(s==null?"":s).replace(/[&<>"']/g,function(m){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[m]})}

/* ================= 1) الرصيد بعد الحركة ================= */
function txState(){
  var info=W.__txBankBalInfo,sel=document.getElementById("tx_bank"),m=document.getElementById("tx_method"),a=document.getElementById("tx_amount");
  var method=m?m.value:"";
  if(!info||!sel||String(sel.value)!==String(info.code))return null;
  if(method!=="transfer"&&method!=="bank")return null;
  var isIn=W.__txDir==="in",amt=num(a?a.value:0);
  var base=info.bal-(info.editAdj||0);
  var after=isIn?base+amt:base-amt;
  var floor=Number(info.min)||0;
  return {info:info,method:method,isIn:isIn,amt:amt,base:base,after:after,floor:floor,ok:isIn||after>=floor-0.004,short:Math.max(0,floor-after)};
}
function css(){
  if(document.getElementById("igBankAfterCss"))return;
  var st=document.createElement("style");st.id="igBankAfterCss";
  st.textContent="#tx_bankAfter{margin-top:4px;font-size:12.5px;line-height:1.8;width:max-content;max-width:min(620px,calc(200% + 12px))}@media(max-width:700px){#tx_bankAfter{width:auto;max-width:none}#tx_bankAfter.igba-mob{flex:0 0 100%!important;width:100%!important;box-sizing:border-box;margin:-2px 0 8px!important;padding:8px 10px;border-radius:10px;background:rgba(15,23,42,.035);border:1px solid rgba(15,23,42,.08)}#tx_bankAfter .igba-bal{margin-bottom:2px}#modalBackdrop .fld:has(+#tx_bankAfter.igba-mob[data-on='1'])>#tx_bankBal{display:none!important}}"+
  "#modalBackdrop #tx_bankBal:has(+#tx_bankAfter[data-on='1']){display:none!important}"+
  "#tx_bankAfter .igba-row{display:flex;flex-wrap:wrap;align-items:baseline;column-gap:22px;row-gap:2px}#tx_bankAfter .igba-c{white-space:nowrap}#tx_bankAfter .igba-l{color:var(--text-dim)}#tx_bankAfter .igba-row .igba-bal{margin:0}"+
  "@media(max-width:700px){#tx_bankAfter .igba-row{display:grid;grid-template-columns:1fr 1fr;column-gap:10px;margin-bottom:2px}#tx_bankAfter .igba-c{display:flex;flex-direction:column;min-width:0;white-space:normal;line-height:1.5}#tx_bankAfter .igba-c .igba-l{font-size:11.5px}#tx_bankAfter .igba-c b{font-size:13.5px;white-space:nowrap}#tx_bankAfter .igba-aft{border-inline-start:1px solid rgba(15,23,42,.12);padding-inline-start:10px}}"+
  "#tx_bankAfter .igba-st{display:inline-flex;align-items:center;gap:4px;margin-inline-start:6px;padding:1px 9px;border-radius:999px;font-weight:800;font-size:12px;white-space:nowrap}"+
  "#tx_bankAfter .igba-ok{background:rgba(31,157,85,.12);color:var(--ok,#1f9d55);border:1px solid rgba(31,157,85,.35)}"+
  "#tx_bankAfter .igba-no{background:rgba(220,38,38,.1);color:var(--danger,#dc2626);border:1px solid rgba(220,38,38,.4)}"+
  "#tx_bankAfter .igba-warn{background:rgba(217,119,6,.12);color:#b45309;border:1px solid rgba(217,119,6,.4)}"+
  "#tx_bankAfter .igba-note{display:block;color:var(--text-dim);font-size:11.5px}";
  document.head.appendChild(st);
}
W.igTxBankAfter=function(){
  var host=document.getElementById("tx_bankBal");if(!host)return;
  css();
  var el=document.getElementById("tx_bankAfter");
  if(!el){el=document.createElement("div");el.id="tx_bankAfter";host.insertAdjacentElement("afterend",el)}
  var mob=!!(W.matchMedia&&W.matchMedia("(max-width:700px)").matches),wrap=host.parentElement;
  var anchor=(mob&&wrap&&/\bfld\b/.test(wrap.className))?wrap:host;
  if(anchor.nextElementSibling!==el)anchor.insertAdjacentElement("afterend",el);
  var mb=anchor===wrap;el.classList.toggle("igba-mob",mb);el.removeAttribute("data-on");
  var s=txState();
  if(!s||host.style.display==="none"){el.style.display="none";el.innerHTML="";return}
  el.style.display="block";el.setAttribute("data-on","1");
  var c=esc(cur()),lab=s.isIn?"الرصيد بعد التحصيل":(s.method==="bank"?"الرصيد بعد صرف الشيك":"الرصيد بعد الحركة");
  var neg=s.after<-0.004;
  /* رصيد البنك والرصيد بعد الحركة جنب بعض في سطر واحد (كمبيوتر وموبايل) */
  var bneg=s.info.bal<-0.004;
  var h='<div class="igba-row"><span class="igba-c igba-bal"><span class="igba-l">رصيد البنك:</span> <b class="num" style="color:'+(bneg?"var(--danger)":"var(--ok)")+'">'+(bneg?"-":"")+money(s.info.bal)+" "+c+"</b></span>";
  h+='<span class="igba-c igba-aft"><span class="igba-l">'+lab+':</span> <b class="num" style="color:'+(neg?"var(--danger)":"var(--ok)")+'">'+(neg?"-":"")+money(s.after)+" "+c+"</b></span></div>";
  if(s.info.lk===false)h+='<span class="igba-note">غير مربوط بالأستاذ العام: حركات الخزينة فقط</span>';
  if(s.amt>0){
    /* «رصيد البنك يسمح» في الصرف بس — التحصيل بيزوّد الرصيد ومفيهوش سحب */
    if(s.ok){if(!s.isIn)h+='<span class="igba-st igba-ok">✓ رصيد البنك يسمح</span>';}
    else if(s.method==="bank")h+='<span class="igba-st igba-warn">⚠ الرصيد الحالي لا يغطي الشيك</span>';
    else h+='<span class="igba-st igba-no">✕ رصيد البنك لا يسمح</span>';
    if(!s.ok){
      var lim=s.floor>0.004?" (الحد الأدنى للرصيد "+money(s.floor)+" "+c+")":s.floor<-0.004?" (مسموح بالسحب على المكشوف لحد "+money(s.floor)+" "+c+")":"";
      h+='<span class="igba-note">العجز: <b class="num">'+money(s.short)+" "+c+"</b>"+lim+(s.method==="bank"?" — الشيك بيتخصم يوم الصرف، والحفظ مسموح.":" — الحفظ موقوف لحد ما الرصيد يكفي.")+"</span>";
    }else if(!s.isIn&&s.floor>0.004){
      h+='<span class="igba-note">الحد الأدنى للرصيد '+money(s.floor)+" "+c+"</span>";
    }
  }
  if(s.info.editAdj)h+='<span class="igba-note">محسوب من غير قيمة الحركة دي قبل التعديل.</span>';
  el.innerHTML=h;
};
/* يُستدعى من الحفظ: يرجع رسالة لو التحويل البنكي الصادر أكبر من الرصيد المسموح */
W.igTxBankBlock=function(d,method){
  try{
    if(!d||d.direction!=="out"||method!=="transfer")return "";
    var info=W.__txBankBalInfo;if(!info||String(info.code)!==String(d.treasury||""))return "";
    var amt=num(d.amount),base=info.bal-(info.editAdj||0),after=base-amt,floor=Number(info.min)||0;
    if(after>=floor-0.004)return "";
    var c=cur();
    return "رصيد البنك لا يسمح: الرصيد المتاح "+(base<0?"-":"")+money(base)+" "+c+" والحركة "+money(amt)+" "+c+" — العجز "+money(floor-after)+" "+c+". قلّل القيمة أو اختار بنك تاني.";
  }catch(e){return ""}
};
function refreshSoon(){try{W.igTxBankAfter()}catch(e){}Promise.resolve().then(function(){try{W.igTxBankAfter()}catch(e){}})}
["input","keyup","change","blur","paste"].forEach(function(t){W.addEventListener(t,function(e){var id=e.target&&e.target.id;if(id==="tx_amount"||id==="tx_amountMirror"||(t==="change"&&id==="tx_method"))refreshSoon()},true)});

/* ================= 2) فترات المقارنة ================= */
function p2(n){return String(n).padStart(2,"0")}
function eom(y,m){return new Date(Date.UTC(y,m,0)).getUTCDate()}
function shiftM(s,n){
  var p=String(s||"").slice(0,10).split("-");if(p.length!==3)return String(s||"");
  var y=+p[0],m=+p[1],d=+p[2],t=new Date(Date.UTC(y,m-1-n,1)),ty=t.getUTCFullYear(),tm=t.getUTCMonth()+1,last=eom(ty,tm);
  var td=d>=eom(y,m)?last:Math.min(d,last);
  return ty+"-"+p2(tm)+"-"+p2(td);
}
function dmy(s){try{return W.glFinDmy?W.glFinDmy(s):s}catch(e){return s}}
var OPTS=[["prev","الفترة السابقة"],["m1","الشهر الماضي"],["m2","قبل شهرين"],["year","العام الماضي"],["custom","مخصص (من / إلى)"]];
W.glCmpOpts=function(){return OPTS.slice()};
function cmpRaw(kind,f){
  if(!f||!f.cmp)return null;
  var mode=f.cmpMode||"prev";if(!OPTS.some(function(o){return o[0]===mode}))mode="prev";
  if(kind==="income"||kind==="tb"){
    var from=String(f.from||"").slice(0,10),to=String(f.to||"").slice(0,10);
    if(mode==="custom"){
      var a=String(f.cmpFrom||"").slice(0,10),b=String(f.cmpTo||"").slice(0,10);
      if(!a||!b||a>b)return null;
      return {from:a,to:b,short:"فترة المقارنة",long:"فترة المقارنة ("+dmy(a)+" — "+dmy(b)+")"};
    }
    if(!from||!to||from>to)return null;
    if(mode==="year"){var ya=shiftM(from,12),yb=shiftM(to,12);return {from:ya,to:yb,short:"العام السابق",long:"نفس الفترة من العام الماضي ("+dmy(ya)+" — "+dmy(yb)+")"}}
    if(mode==="m1"||mode==="m2"){var n=mode==="m1"?1:2,ma=shiftM(from,n),mb=shiftM(to,n);return {from:ma,to:mb,short:n===1?"الشهر السابق":"قبل شهرين",long:(n===1?"نفس الفترة الشهر اللي فات":"نفس الفترة من شهرين")+" ("+dmy(ma)+" — "+dmy(mb)+")"}}
    var k=+to.slice(0,4)*12+ +to.slice(5,7)-(+from.slice(0,4)*12+ +from.slice(5,7))+1,pa=shiftM(from,k),pb=shiftM(to,k);
    return {from:pa,to:pb,short:"الفترة السابقة",long:"الفترة السابقة ("+dmy(pa)+" — "+dmy(pb)+")"};
  }
  var asOf=String(f.asOf||"").slice(0,10);
  if(mode==="custom"){var c=String(f.cmpTo||"").slice(0,10);if(!c)return null;return {from:c,to:c,short:"تاريخ المقارنة",long:"كما في "+dmy(c)}}
  if(!asOf)return null;
  if(mode==="year"){var yd=shiftM(asOf,12);return {from:yd,to:yd,short:"العام السابق",long:"نفس التاريخ من العام الماضي ("+dmy(yd)+")"}}
  if(mode==="m1"||mode==="m2"){var nn=mode==="m1"?1:2,md=shiftM(asOf,nn);return {from:md,to:md,short:nn===1?"الشهر السابق":"قبل شهرين",long:"نفس التاريخ "+(nn===1?"الشهر اللي فات":"من شهرين")+" ("+dmy(md)+")"}}
  var pe=new Date(Date.UTC(+asOf.slice(0,4),+asOf.slice(5,7)-1,1));pe.setUTCDate(0);pe=pe.toISOString().slice(0,10);
  return {from:pe,to:pe,short:"الفترة السابقة",long:"آخر الشهر السابق ("+dmy(pe)+")"};
};
W.glCmpRange=function(kind,f){var r=cmpRaw(kind,f);if(r)r.dates=r.from===r.to?dmy(r.from):dmy(r.from)+" — "+dmy(r.to);return r};
/* الخانات: p = "glFin" أو "glTb" */
W.igCmpCustomHtml=function(p,kind,f){
  var on=!!(f&&f.cmp),cust=on&&f.cmpMode==="custom",bal=kind==="balance";
  var inp=function(id,v,lab){return '<span class="igcmp-in"><span>'+lab+'</span><input type="date" id="'+id+'" value="'+esc(String(v||"").slice(0,10))+'" onchange="igCmpSync(\''+p+'\')"></span>'};
  return '<span class="igcmp-box" id="'+p+'CmpBox" data-kind="'+esc(kind)+'" style="display:'+(on?"flex":"none")+'">'+
    '<span class="igcmp-cust" id="'+p+'CmpCustom" style="display:'+(cust?"inline-flex":"none")+'">'+
    (bal?"":inp(p+"CmpFrom",f&&f.cmpFrom,"من"))+inp(p+"CmpTo",f&&f.cmpTo,bal?"كما في":"إلى")+'</span>'+
    '<span class="igcmp-hint" id="'+p+'CmpHint"></span></span>';
};
function cmpCss(){
  if(document.getElementById("igCmpCss"))return;
  var st=document.createElement("style");st.id="igCmpCss";
  st.textContent=".igcmp-box{align-items:center;gap:8px;flex-wrap:wrap;font-size:12px}"+
  ".igcmp-cust{align-items:center;gap:6px;flex-wrap:wrap}.igcmp-in{display:inline-flex;align-items:center;gap:4px;white-space:nowrap}"+
  ".igcmp-in input{width:140px;min-width:0;padding:4px 6px;font-size:12.5px}"+
  ".igcmp-hint{color:var(--gold-text,#8a6d1a);font-weight:700;white-space:nowrap}"+
  "label.fxf-f.igcmp-f{grid-column:span 2}label.fxf-f.igcmp-f .igcmp-box{min-height:34px}"+
  ".gltb-fld.igcmp-tb{flex:1 1 100%;padding:2px 10px 6px}.gltb-card .tbf-one:has(#glTbCmp:checked){flex-wrap:wrap!important;row-gap:8px!important}"+
  "@media(max-width:700px){.igcmp-in input{width:122px}label.fxf-f.igcmp-f{grid-column:1/-1}.igcmp-hint{white-space:normal}}";
  document.head.appendChild(st);
}
function readMini(p){
  var g=function(id){return document.getElementById(id)},box=g(p+"CmpBox"),kind=box?box.getAttribute("data-kind"):"",f={};
  if(p==="glFin"){f.cmp=!!(g("glFinCmp")&&g("glFinCmp").checked);f.cmpMode=(g("glFinCmpMode")||{}).value||"prev";f.from=(g("glFinFrom")||{}).value||"";f.to=(g("glFinTo")||{}).value||"";f.asOf=(g("glFinAsOf")||{}).value||""}
  else{f.cmp=!!(g("glTbCmp")&&g("glTbCmp").checked);f.cmpMode=(g("glTbCmpMode")||{}).value||"prev";f.from=(g("glTbFrom")||{}).value||"";f.to=(g("glTbTo")||{}).value||"";kind="tb"}
  f.cmpFrom=(g(p+"CmpFrom")||{}).value||"";f.cmpTo=(g(p+"CmpTo")||{}).value||"";
  return {f:f,kind:kind||"income"};
}
W.igCmpSync=function(p){
  cmpCss();
  var box=document.getElementById(p+"CmpBox");if(!box)return;
  var r=readMini(p),f=r.f;
  box.style.display=f.cmp?"flex":"none";
  var cu=document.getElementById(p+"CmpCustom");if(cu)cu.style.display=f.cmp&&f.cmpMode==="custom"?"inline-flex":"none";
  var h=document.getElementById(p+"CmpHint");
  if(h){var cr=f.cmp?W.glCmpRange(r.kind,f):null;h.textContent=f.cmp?(cr?"← "+(cr.from===cr.to?dmy(cr.from):dmy(cr.from)+" — "+dmy(cr.to)):(f.cmpMode==="custom"?"اختار تاريخ المقارنة":"")):""}
  try{if(p==="glFin"){var s=W.glFinState();s.cmpFrom=f.cmpFrom;s.cmpTo=f.cmpTo}else if(W.glTbState){var t=W.glTbState();t.cmpFrom=f.cmpFrom;t.cmpTo=f.cmpTo}}catch(e){}
};
function wrapToggle(name,p){var o=W[name];if(typeof o!=="function"||o.__igCmp)return;var w=function(){var r=o.apply(this,arguments);try{W.igCmpSync(p)}catch(e){}return r};w.__igCmp=1;W[name]=w}
wrapToggle("glFinCmpToggle","glFin");wrapToggle("glTbCmpToggle","glTb");
W.addEventListener("change",function(e){var id=e.target&&e.target.id||"";
  if(/^glFin(CmpMode|From|To|AsOf|Year)$/.test(id))setTimeout(function(){W.igCmpSync("glFin")},0);
  if(/^glTb(CmpMode|From|To)$/.test(id))setTimeout(function(){W.igCmpSync("glTb")},0);
},true);
/* بعد كل رسم للشاشة: اظبط الإظهار والملاحظة */
new MutationObserver(function(){
  if(document.getElementById("glFinCmpBox")&&!document.getElementById("glFinCmpBox").__s){document.getElementById("glFinCmpBox").__s=1;W.igCmpSync("glFin")}
  if(document.getElementById("glTbCmpBox")&&!document.getElementById("glTbCmpBox").__s){document.getElementById("glTbCmpBox").__s=1;W.igCmpSync("glTb")}
}).observe(document.documentElement,{childList:true,subtree:true});

/* الفترة السريعة المختارة تفضل ظاهرة */
W.igFinQuickHit=function(kind,f){
  try{if(!f||!f.quick)return "";
    if(kind==="income")return String(f.from)===String(f.quickFrom)&&String(f.to)===String(f.quickTo)?f.quick:"";
    return String(f.asOf)===String(f.quickTo)?f.quick:"";
  }catch(e){return ""}
};
})();
