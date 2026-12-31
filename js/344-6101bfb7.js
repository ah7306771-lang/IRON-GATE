/* igDashFix (31/12/2026): لوحة التحكم
   1) الزرار المختار للفترة باين (ذهبي) + تاريخ الفترة من/إلى يوم/شهر/سنة
   2) تنبيه: بوالص في التوريد لسه ملهاش قيد في الأستاذ العام / بدون سعر شراء
   3) كارت رصيد العهد: رصيد العهد في الأستاذ العام وكام حساب مش مربوط بشاشة العهد */
(function(){
"use strict";
var CSS='\
html body #content .dx .dx-periods:not(#_):not(#__):not(#___) button:not(#_):not(#__):not(#___){background:#fff!important;background-image:none!important;color:#0f2a52!important;border:1px solid #c9d3e3!important;border-bottom:1px solid #c9d3e3!important;box-shadow:none!important;text-shadow:none!important;font-weight:700!important;filter:none!important;opacity:1!important}\
html body #content .dx .dx-periods:not(#_):not(#__):not(#___) button:not(#_):not(#__):not(#___):hover{background:#f3f6fb!important;border-color:#0f2a52!important}\
html body #content .dx .dx-periods:not(#_):not(#__):not(#___) button.on:not(#_):not(#__):not(#___){background:linear-gradient(#f0c14b,#d4a017)!important;color:#0f2a52!important;border:1px solid #b8860b!important;border-bottom:3px solid #0f2a52!important;font-weight:900!important;box-shadow:0 2px 6px rgba(212,160,23,.45)!important}\
html body #content .dx .dx-periods:not(#_):not(#__):not(#___) button.on:not(#_):not(#__):not(#___)::before{content:"\\2713";display:inline-block;margin-inline-end:5px;font-weight:900}\
html body[data-theme="dark"] #content .dx .dx-periods:not(#_):not(#__):not(#___) button:not(.on):not(#_):not(#__):not(#___){background:rgba(255,255,255,.06)!important;color:#e6ebf3!important;border-color:rgba(255,255,255,.18)!important}\
html.igmx body #app #content:not(#_#_#_#_#_#_#_#_#_#_#_) .dx .dx-periods>button.on{background:linear-gradient(#f0c14b,#d4a017)!important;color:#0f2a52!important;font-weight:900!important;box-shadow:0 2px 6px rgba(212,160,23,.45)!important;border-color:#b8860b!important}\
html.igmx body #app #content:not(#_#_#_#_#_#_#_#_#_#_#_) .dx .dx-periods>button:not(.on){color:#0f2a52!important}\
#content .dx .dx-prange{display:inline-flex;align-items:center;gap:6px;font-size:12.5px;font-weight:700;color:#0f2a52;background:#fff8e1;border:1px solid #f0c14b;border-radius:8px;padding:5px 10px;white-space:nowrap;direction:rtl}\
#content .dx .dx-prange b{font-weight:900;direction:ltr;unicode-bidi:isolate}\
body[data-theme="dark"] #content .dx .dx-prange{background:rgba(240,193,75,.12);color:#f0c14b}\
@media (max-width:640px){#content .dx .dx-prange{flex:1 1 100%;justify-content:center;font-size:12px;margin-top:2px}}\
@media print{#content .dx .dx-prange{border:0;background:none;padding:0}}\
#content .dx .dx-kpi .igdf-gl{display:block;margin-top:4px;padding-top:4px;border-top:1px dashed #f0d48a;font-size:11.5px;color:#b45309;font-weight:700;line-height:1.5;white-space:normal;overflow-wrap:normal;word-break:normal;grid-column:1/-1;justify-self:stretch;width:auto;max-width:100%;min-width:0;box-sizing:border-box}\
#content .dx .dx-kpi .igdf-gl b{display:block;font-weight:800}\
#content .dx .dx-kpi.igdf-hasgl:not(#_):not(#__){height:auto!important;max-height:none!important;min-height:0!important}\
body[data-theme="dark"] #content .dx .dx-kpi .igdf-gl{color:#fbbf24}';
function addCss(){if(document.getElementById("igDashFixCss"))return;var s=document.createElement("style");s.id="igDashFixCss";s.textContent=CSS;document.head.appendChild(s)}
function pad(n){return String(n).padStart(2,"0")}
function dmy(d){return pad(d.getDate())+"/"+pad(d.getMonth()+1)+"/"+d.getFullYear()}
function fmt(n){var v=Number(n||0);var t=Math.round(Math.abs(v)).toLocaleString("en-US");return(v<0?"\u200e-":"")+t}
function esc(v){try{return escapeHtml(String(v==null?"":v))}catch(e){return String(v==null?"":v).replace(/[&<>"']/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]})}}
function curP(){try{var k=typeof dashPeriod!=="undefined"?dashPeriod:"month";return(DASH_PERIODS||[]).find(function(p){return p.k===k})||DASH_PERIODS[0]}catch(e){return null}}
function range(P){var now=new Date();var a=new Date(now.getFullYear(),now.getMonth()-(P.end+P.n-1),1);var b=P.end===0?now:new Date(now.getFullYear(),now.getMonth()-P.end+1,0);return{from:a,to:b}}
/* 1) الزرار + التاريخ */
function periods(sec){
  var box=sec.querySelector(".dx-periods");if(!box)return;var P=curP();
  box.querySelectorAll("button").forEach(function(b){
    b.__igxB=1;["igx-b","igx-bg","igx-bn","igx-br","igx-mini","igx-flat"].forEach(function(c){b.classList.remove(c)});
    var on=b.classList.contains("on");if(b.getAttribute("aria-pressed")!==String(on))b.setAttribute("aria-pressed",String(on));
  });
  if(!P)return;var r=range(P);
  var txt='الفترة من <b>'+dmy(r.from)+'</b> إلى <b>'+dmy(r.to)+'</b>';
  var el=sec.querySelector(".dx-prange");
  if(!el){el=document.createElement("span");el.className="dx-prange";el.setAttribute("aria-live","polite");box.insertAdjacentElement("afterend",el)}
  if(el.__t!==txt){el.innerHTML=txt;el.__t=txt}
}
/* 2) تنبيه البوالص اللي ملهاش قيد */
function billIssues(){
  var noGl=[],noBuy=[];
  (state.shipments||[]).forEach(function(sh){
    if(!sh||sh.isReturn||sh.returnOf)return;
    var items=sh.items||[];if(!items.length)return;
    var posted=!!sh.glEntryId;try{if(!posted&&typeof igBillPosted==="function"&&igBillPosted(sh.id))posted=true}catch(e){}
    if(!posted)noGl.push(sh);
    var mode="both";try{mode=igShMode(sh)}catch(e){}
    if(mode!=="sale"&&items.some(function(it){return!(+it.buyPrice>0)&&!(+it.buy_price>0)&&(+it.sellPrice>0||+it.sell_price>0)}))noBuy.push(sh);
  });
  return{noGl:noGl,noBuy:noBuy};
}
function attn(sec){
  if(!sec.querySelector(".dxa"))return;var g=sec.querySelector(".dxa-g");if(!g)return;
  try{if(dxScope().mode==="mine"||!can("supply","post"))return}catch(e){}
  var x=billIssues(),sig=x.noGl.map(function(s){return s.id}).join(",")+"|"+x.noBuy.map(function(s){return s.id}).join(",");
  if(g.__igdf===sig&&g.querySelector(".igdf-a"))return;g.__igdf=sig;
  g.querySelectorAll(".igdf-a").forEach(function(n){n.remove()});
  if(!x.noGl.length&&!x.noBuy.length)return;
  var names=function(a){return a.slice(0,3).map(function(s){return esc(s.policyNo||s.id)+" ("+esc(s.customer||"—")+")"}).join("، ")+(a.length>3?" …":"")};
  var html="";
  if(x.noGl.length){var amt=0;x.noGl.forEach(function(sh){(sh.items||[]).forEach(function(it){try{amt+=+supplyAmounts(sh,it).subtotal||0}catch(e){}})});
    html+='<button type="button" class="dxa-c a-amber igdf-a" onclick="go(\'supplyBulkPost\')"><span class="dxa-ic">'+(typeof igIco==="function"?igIco("📒"):"📒")+'</span><span class="dxa-b"><span class="dxa-n">'+x.noGl.length+'</span><span class="dxa-t">بوليصة في التوريد لسه ملهاش قيد</span><span class="dxa-s">'+names(x.noGl)+' · مبيعات '+fmt(amt)+' مش في الأستاذ العام</span></span><span class="dxa-go" aria-hidden="true">‹</span></button>'}
  if(x.noBuy.length)html+='<button type="button" class="dxa-c a-red igdf-a" onclick="go(\'supply\')"><span class="dxa-ic">'+(typeof igIco==="function"?igIco("⚠"):"⚠")+'</span><span class="dxa-b"><span class="dxa-n">'+x.noBuy.length+'</span><span class="dxa-t">بوليصة بدون سعر شراء</span><span class="dxa-s">'+names(x.noBuy)+' · مجمل الربح والمشتريات ناقصين</span></span><span class="dxa-go" aria-hidden="true">‹</span></button>';
  g.insertAdjacentHTML("afterbegin",html);
}
/* 3) عهد الأستاذ العام */
var GLC={at:0,co:"",busy:false,data:null};
async function loadGl(){
  var co=typeof CUR_CO!=="undefined"?CUR_CO:"";
  if(GLC.busy||(GLC.data&&GLC.co===co&&Date.now()-GLC.at<120000))return GLC.data;
  GLC.busy=true;
  try{
    var accts=(custodyCache&&custodyCache.accounts)||[];var codes=accts.map(function(a){return String(a.gl_account_code||"")}).filter(Boolean);
    if(!codes.length){GLC.data=null;return null}
    var d=new Date(),to=d.getFullYear()+"-"+pad(d.getMonth()+1)+"-"+pad(d.getDate());
    var r=await Promise.all([sb.from("gl_accounts").select("id,parent_id,account_code,account_name,is_group"),sb.rpc("ig_dash_pnl",{p_from:"1900-01-01",p_to:to})]);
    if(r[0].error||r[1].error)throw(r[0].error||r[1].error);
    var A=r[0].data||[],byCode={},byId={};A.forEach(function(a){byCode[String(a.account_code)]=a;byId[String(a.id)]=a});
    var parents={};codes.forEach(function(c){var a=byCode[c];if(a&&a.parent_id)parents[String(a.parent_id)]=1});
    var bal={};(r[1].data||[]).forEach(function(x){bal[String(x.account_id)]=(+x.debit||0)-(+x.credit||0)});
    var linked={};codes.forEach(function(c){linked[c]=1});
    var tot=0,unl=0,unlN=0,n=0;
    A.forEach(function(a){if(a.is_group||!parents[String(a.parent_id)])return;var b=bal[String(a.id)]||0;if(Math.abs(b)<.005)return;n++;tot+=b;if(!linked[String(a.account_code)]){unl+=b;unlN++}});
    GLC.data={tot:tot,unl:unl,unlN:unlN,n:n};GLC.co=co;GLC.at=Date.now();return GLC.data;
  }catch(e){GLC.data=null;return null}finally{GLC.busy=false}
}
function custody(sec){
  var k=null;sec.querySelectorAll(".dx-kpi").forEach(function(b){if(/custodyReport/.test(b.getAttribute("onclick")||"")&&/رصيد العهد/.test(b.textContent))k=b});
  if(!k||!(custodyCache&&custodyCache.loaded))return;
  var put=function(d){var sm=k.querySelector(".dx-kpi-body small");if(!sm)return;var old=k.querySelector(".igdf-gl");
    if(!d||!d.unlN||Math.abs(d.unl)<.5){if(old)old.remove();return}
    var pl=d.unlN>=3&&d.unlN<=10;var t="الأستاذ العام: "+fmt(d.tot)+"|منها "+fmt(d.unl)+" على "+d.unlN+(pl?" حسابات مش مربوطة":" حساب مش مربوط")+" بشاشة العهد";
    if(old&&old.__t===t)return;if(!old){old=document.createElement("span");old.className="igdf-gl";sm.insertAdjacentElement("afterend",old)}k.classList.add("igdf-hasgl");var pp=t.split("|");old.innerHTML="<b></b><span></span>";old.firstChild.textContent=pp[0];old.lastChild.textContent=pp[1];old.__t=t;
    var tip=k.getAttribute("title")||"";if(tip.indexOf("الأستاذ العام")<0)k.setAttribute("title",tip+"\nالكارت بيجمع العهد المسجلة في شاشة العهد بس. السطر الأصفر: رصيد كل حسابات العهد في الأستاذ العام تحت نفس المجموعة.")};
  if(GLC.data&&GLC.co===(typeof CUR_CO!=="undefined"?CUR_CO:""))put(GLC.data);
  loadGl().then(function(d){if(document.body.contains(k))put(d)});
}
/* 4) الأرقام الكبيرة متتقصّش: صغّر الخط لحد ما الرقم كله يبان */
function fitNums(sec){
  sec.querySelectorAll(".dx-kpi strong").forEach(function(st){
    if(st.__fitT===st.textContent&&st.__fitW===st.clientWidth)return;
    st.style.removeProperty("font-size");var fs=parseFloat(getComputedStyle(st).fontSize)||18,min=11,g=0;
    while(st.scrollWidth>st.clientWidth+1&&fs>min&&g<20){fs-=.75;g++;st.style.setProperty("font-size",fs+"px","important")}
    st.__fitT=st.textContent;st.__fitW=st.clientWidth;
  });
}
var _rz=0;window.addEventListener("resize",function(){clearTimeout(_rz);_rz=setTimeout(function(){var sec=document.querySelector("#content section.dx");if(sec)try{fitNums(sec)}catch(e){}},150)});
function run(){
  try{if(typeof currentPage!=="undefined"&&currentPage!=="dashboard")return;var sec=document.querySelector("#content section.dx");if(!sec)return;
    try{periods(sec)}catch(e){}try{attn(sec)}catch(e){}try{custody(sec)}catch(e){}try{fitNums(sec)}catch(e){}}catch(e){}
}
var q=0;function sched(){if(q)return;q=1;setTimeout(function(){q=0;run()},60)}
function start(){addCss();run();var c=document.getElementById("content")||document.body;new MutationObserver(sched).observe(c,{childList:true,subtree:true})}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",start);else start();
window.igDashFix={run:run,billIssues:billIssues,loadGl:loadGl};
})();
