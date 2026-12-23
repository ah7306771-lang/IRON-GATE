/* r6 — بيانات التوريد: فلتر التسوية قائمة منسدلة + سطر واحد للعرض والفلاتر + وضع «تحديد» في عرض التجميع حسب أمر البيع فقط */
(function(){
"use strict";
var CSS=[
/* سطر واحد: أزرار العرض + قائمة التسوية + تسوية الكل */
"html body #content .supply-page>.supply-tabs:not(#a):not(#b):not(#c){display:flex!important;flex-wrap:nowrap!important;align-items:center!important;overflow-x:auto!important;overflow-y:hidden!important;row-gap:0!important;scrollbar-width:thin}",
"html body #content .supply-page>.supply-tabs:not(#a):not(#b):not(#c)>.supply-tab{flex:0 0 auto!important;white-space:nowrap!important}",
"html body #content .supply-page>.supply-tabs:not(#a):not(#b):not(#c) .sup-stk-slot:not(:empty){display:flex!important;flex:0 0 auto!important;align-items:center!important;margin:0!important;margin-inline-start:auto!important;padding:0!important;padding-inline-start:8px!important;border:0!important;border-inline-start:1px solid #e5eaf1!important;width:auto!important;min-width:0!important;overflow:visible!important;grid-column:auto!important}",
"html body #content .supply-page .sup-stk-slot .ig-stkq{display:flex!important;flex-wrap:nowrap!important;align-items:center!important;gap:6px!important;width:auto!important;margin:0!important}",
"@media(min-width:901px){html body #content .supply-page>.supply-tabs:not(#a):not(#b):not(#c){gap:2px!important;padding:3px 4px!important}html body #content .supply-page>.supply-tabs:not(#a):not(#b):not(#c)>.supply-tab{padding:5px 6px!important;font-size:12px!important}html body #content .supply-page>.supply-tabs:not(#a):not(#b):not(#c){flex:0 1 auto!important;max-width:100%!important}}",
".ig-stkq select.ig-stkq-sel{height:32px;min-width:0;padding:0 8px 0 24px;border:1px solid #d9e0ea;border-radius:9px;background-color:#fff;color:#33415c;font:inherit;font-size:12.5px;font-weight:800;cursor:pointer}",
".ig-stkq select.ig-stkq-sel.bad{background-color:#fef2f2;border-color:#fecaca;color:#991b1b}",
".ig-stkq select.ig-stkq-sel.mid{background-color:#fefce8;border-color:#fde68a;color:#854d0e}",
".ig-stkq select.ig-stkq-sel.ok{background-color:#f0fdf4;border-color:#bbf7d0;color:#166534}",
"html body #content .supply-page .supply-tabs .ig-stkq .sup-settle-all:not(#a){flex:0 0 auto!important;white-space:nowrap!important;margin:0!important;padding:4px 10px!important;min-height:0!important;height:32px!important;font-size:12px!important;gap:5px!important;border-radius:9px!important}",
"html body #content .supply-page .supply-tabs .ig-stkq .sup-settle-all:not(#a) b{padding:0 6px!important;font-size:11px!important;min-width:0!important}",
"@media(min-width:901px){html body #content .supply-page>.page-head.supply-head:not(#a):not(#b) .btn{padding:5px 8px!important;font-size:11.5px!important;gap:3px!important}html body #content .supply-page>.page-head.supply-head:not(#a):not(#b){gap:5px!important}html body #content .supply-page>:is(#supFiltBar,#supSumBar,#supActBar):not(#a):not(#b){padding:3px 7px!important;font-size:11.5px!important;gap:3px!important;margin-inline:0!important}}",
"@media(max-width:900px){html body #content:has(.supply-page) .supply-page .supply-tabs:not(#a):not(#b):not(#c){display:flex!important;grid-template-columns:none!important;flex-wrap:nowrap!important;overflow-x:auto!important;gap:5px!important;padding:4px!important}",
"html body #content:has(.supply-page) .supply-page .supply-tabs:not(#a):not(#b):not(#c)>.supply-tab{flex:0 0 auto!important;min-width:max-content!important}",
"html body #content:has(.supply-page) .supply-page .supply-tabs:not(#a):not(#b):not(#c) .sup-stk-slot:not(:empty){display:flex!important;flex:0 0 auto!important;border-top:0!important;margin:0!important;padding:0!important;padding-inline-start:6px!important}",
".ig-stkq select.ig-stkq-sel{height:30px;min-width:0;font-size:12px}",
"html body #content .supply-page .supply-tabs:not(#a):not(#b):not(#c) .sup-stk-slot:not(:empty){order:-1!important;margin-inline-start:0!important;padding-inline-start:0!important;padding-inline-end:6px!important;border-inline-start:0!important;border-inline-end:1px solid #e5eaf1!important}}",
/* وضع التحديد */
".ig-sel-cb{width:17px;height:17px;margin:0 2px 0 6px;accent-color:#b8860b;cursor:pointer;flex:0 0 auto;vertical-align:middle}",
"th.sup-act-th .ig-sel-allw{display:inline-flex;align-items:center;gap:4px;white-space:nowrap;cursor:pointer}",
"html body #content .sup-grouped-wrap tr.ig-sel-on:not(#a)>td{background:#fff8e1!important}",
".ig-sel-bar{display:flex;align-items:center;flex-wrap:wrap;gap:8px;margin:0 0 8px;padding:7px 10px;border:1px solid #e6c36b;border-radius:10px;background:#fffaf0;font-size:13px;color:#5b4a14}",
".ig-sel-bar b{font-size:14px;color:#92400e}",
".ig-sel-bar .ig-sel-sp{flex:1 1 auto}",
".ig-sel-bar button{white-space:nowrap}",
"#igSupSelBtn.on{background:#fff6dc!important;border-color:#e6c36b!important;color:#92400e!important;font-weight:800}",
"@media(max-width:900px){html body #content .ig-sel-bar:not(#a):not(#b){display:flex!important;flex-wrap:nowrap!important;overflow-x:auto!important;padding:6px 8px!important;gap:6px!important;font-size:12px!important}html body #content .ig-sel-bar:not(#a):not(#b)>*{flex:0 0 auto!important;width:auto!important;max-width:none!important;margin:0!important;white-space:nowrap!important}html body #content .ig-sel-bar:not(#a):not(#b) .btn{min-height:30px!important;height:30px!important;padding:3px 10px!important;font-size:12px!important}html body #content .ig-sel-bar .ig-sel-sp{display:none!important}}"
].join("\n");
function addCss(){if(document.getElementById("igSupR6Css"))return;var st=document.createElement("style");st.id="igSupR6Css";st.textContent=CSS;(document.body||document.head).appendChild(st)}
if(document.body)addCss();else document.addEventListener("DOMContentLoaded",addCss);

function esc(s){return String(s==null?"":s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;").replace(/'/g,"&#39;")}
function unesc(s){return String(s).replace(/&#39;/g,"'").replace(/&quot;/g,'"').replace(/&lt;/g,"<").replace(/&gt;/g,">").replace(/&amp;/g,"&")}

/* ===== 1) فلتر التسوية: قائمة منسدلة بدل الأزرار ===== */
window.supStkBarHtml=function(){var c=window._supStkCnt;if(!c)return"";var ready=false;try{ready=!!window._supInvReady&&!inventoryError}catch(e){ready=!!window._supInvReady}var n=function(v){return ready?v:"…"};var cur=[];try{cur=igMsNormArr(supFilter.groupStock).map(String)}catch(e){}var one=cur.length===1?cur[0]:"";
var opts=[["","كل التسويات",c.total],["unsettled","غير مسوّى",n(c.unsettled)],["partial","مسوّى جزئيًا",n(c.partial)],["settled","مسوّى",n(c.settled)]];
var cls=one==="unsettled"?"bad":one==="partial"?"mid":one==="settled"?"ok":"";
var sel='<select class="ig-stkq-sel '+cls+'" title="فلتر التسوية المخزنية" aria-label="فلتر التسوية المخزنية" onchange="igSupStockSet(this.value)">'+opts.map(function(o){return'<option value="'+o[0]+'"'+(o[0]===one?" selected":"")+'>'+esc(o[1])+" ("+o[2]+")</option>"}).join("")+"</select>";
var btn="";try{var v=window._supVisPend||{ids:[],orders:0};if(can("inventory","post")&&v.ids&&v.ids.length)btn='<button type="button" class="sup-settle-all" onclick="supSettleAllVisible()" title="تسوية كل الأوامر الظاهرة مرة واحدة">⚖ تسوية الكل <b>'+v.orders+"</b></button>"}catch(e){}
var h='<div class="sup-qbar ig-stkq" role="group" aria-label="فلتر سريع للتسوية المخزنية">'+sel+btn+"</div>";
var slot=document.getElementById("supStkSlot");if(slot){slot.innerHTML=h;return""}return h};
window.igSupStockSet=function(v){try{supFilter.groupStock=v?[String(v)]:[]}catch(e){return}try{supSaveUi()}catch(e){}renderSupply()};

/* ===== 2) وضع «تحديد» — في عرض التجميع حسب أمر البيع فقط ===== */
var SEL=window.__igSupSel=window.__igSupSel||{on:false,keys:new Map()}; /* key -> orderNo */
function grouped(){try{return!!(supFilter&&supFilter.grouped)&&!supBreak}catch(e){return false}}
function rowKeysInDom(){return[].slice.call(document.querySelectorAll(".sup-grouped-wrap input.ig-sel-cb[data-k]"))}
function syncCount(){var n=SEL.keys.size,el=document.getElementById("igSelN");if(el)el.textContent=n;var cbs=rowKeysInDom();var all=document.getElementById("igSelAll");if(all){var on=cbs.filter(function(x){return x.checked}).length;all.checked=cbs.length>0&&on===cbs.length;all.indeterminate=on>0&&on<cbs.length}
var ord=document.getElementById("igSelOrd");if(ord){var nos=[];SEL.keys.forEach(function(no){if(no&&no!=="—")nos.push(no)});ord.textContent=nos.length?nos.slice(0,8).join("، ")+(nos.length>8?" …":""):"—"}
var bp=document.getElementById("igSelBp");if(bp)bp.disabled=!n}
window.igSupSelToggle=function(cb){var k=cb.getAttribute("data-k"),no=cb.getAttribute("data-no")||"";if(cb.checked)SEL.keys.set(k,no);else SEL.keys.delete(k);var tr=cb.closest("tr");if(tr)tr.classList.toggle("ig-sel-on",cb.checked);syncCount()};
window.igSupSelAll=function(on){rowKeysInDom().forEach(function(cb){cb.checked=!!on;window.igSupSelToggle(cb)});syncCount()};
window.igSupSelClear=function(){SEL.keys.clear();rowKeysInDom().forEach(function(cb){cb.checked=false;var tr=cb.closest("tr");if(tr)tr.classList.remove("ig-sel-on")});syncCount()};
window.igSupSelMode=function(on){SEL.on=on==null?!SEL.on:!!on;if(!SEL.on)SEL.keys.clear();try{renderSupply()}catch(e){}};
window.igSupSelBuyPrice=function(){var nos=[];SEL.keys.forEach(function(no){if(no&&no!=="—"&&nos.indexOf(no)<0)nos.push(no)});if(!nos.length)return toast("الصفوف المحددة مالهاش رقم أمر بيع","warn");if(typeof window.igBpOpenOrders!=="function")return toast("شاشة سعر الشراء مش متاحة","err");window.igBpOpenOrders(nos)};
function canBuy(){try{return can("supply","edit")&&showBuy("supply")}catch(e){return false}}
function barHtml(){return'<div class="ig-sel-bar" id="igSelBar"><span>☑ محدد <b id="igSelN">'+SEL.keys.size+'</b> أمر</span><span class="muted" style="font-size:12px">أوامر: <bdi id="igSelOrd">—</bdi></span><span class="ig-sel-sp"></span>'+(canBuy()?'<button type="button" class="btn sm" id="igSelBp" onclick="igSupSelBuyPrice()" title="تعديل سعر الشراء لكل بوالص الأوامر المحددة مرة واحدة">💲 سعر الشراء للمحدد</button>':"")+'<label class="btn ghost sm ig-sel-allw" title="تحديد / إلغاء تحديد كل الصفوف الظاهرة"><input type="checkbox" class="ig-sel-cb" id="igSelAll" onchange="igSupSelAll(this.checked)"> تحديد الكل</label><button type="button" class="btn ghost sm" onclick="igSupSelClear()">إلغاء التحديد</button><button type="button" class="btn ghost sm" onclick="igSupSelMode(false)" title="الخروج من وضع التحديد">✕ إنهاء التحديد</button></div>'}
function transform(h){if(!SEL.on||typeof h!=="string")return h;

var parts=h.split('<tr class="stk-');for(var i=1;i<parts.length;i++){var p=parts[i];var mk=p.match(/supToggleDet\('([^']*)'\)/);if(!mk)continue;var key=unesc(mk[1]);var mn=p.match(/supGoOrderFlat\('([^']*)'\)/);var no=mn?unesc(mn[1]):"";var on=SEL.keys.has(key);if(on)SEL.keys.set(key,no);
var cb='<input type="checkbox" class="ig-sel-cb" data-k="'+esc(key)+'" data-no="'+esc(no)+'"'+(on?" checked":"")+' onclick="event.stopPropagation()" onchange="igSupSelToggle(this)" title="تحديد الأمر'+(no?" "+esc(no):"")+'" aria-label="تحديد الأمر">';
var ix=p.indexOf('<td class="sup-ord-td"');if(ix<0)continue;var ie=p.indexOf(">",ix);if(ie<0)continue;p=p.slice(0,ie+1)+cb+p.slice(ie+1);
if(on)p=p.replace(/^([^"]*)"/,'$1 ig-sel-on"');parts[i]=p}
h=parts.join('<tr class="stk-');
var w='<div class="tbl-wrap sup-grouped-wrap';var j=h.indexOf(w);if(j>=0)h=h.slice(0,j)+barHtml()+h.slice(j);return h}
function syncBtn(){var tb=document.getElementById("supTermsToggleBtn");var b=document.getElementById("igSupSelBtn");var show=grouped()&&!!document.querySelector(".sup-grouped-wrap");if(!tb){if(b)b.remove();return}if(!b){b=document.createElement("button");b.id="igSupSelBtn";b.type="button";b.className="btn ghost sm";b.title="تحديد أكتر من أمر بيع لتنفيذ إجراء عليهم مرة واحدة";b.onclick=function(){window.igSupSelMode()};tb.insertAdjacentElement("afterend",b)}b.style.display=show?"":"none";b.classList.toggle("on",SEL.on);b.textContent=SEL.on?"☑ إنهاء التحديد":"☐ تحديد";if(SEL.on&&!show){SEL.on=false;SEL.keys.clear()}if(show)syncCount()}
function install(){if(typeof window.renderSupplyGrouped!=="function")return false;if(window.renderSupplyGrouped._igSel)return true;var o=window.renderSupplyGrouped;var w=function(){var h=o.apply(this,arguments);try{h=transform(h)}catch(e){console.warn("igSupSel",e)}setTimeout(syncBtn,0);return h};for(var k in o)try{w[k]=o[k]}catch(e){}w._igSel=true;window.renderSupplyGrouped=w;
if(typeof window.supSyncTermsBtn==="function"&&!window.supSyncTermsBtn._igSel){var s0=window.supSyncTermsBtn;var s1=function(){var r=s0.apply(this,arguments);try{syncBtn()}catch(e){}return r};s1._igSel=true;window.supSyncTermsBtn=s1}return true}
if(!install()){var t=0,iv=setInterval(function(){if(install()||++t>200)clearInterval(iv)},100)}

/* ===== 3) الموبايل: تمريرة 309 بتخلي أي تابات تلف لسطرين؛ هنا بنرجعها سطر واحد بسكرول أفقي ===== */
function keepOneLine(t){if(!t||window.innerWidth>900)return;var s=t.style;if(s.getPropertyValue("flex-wrap")==="nowrap"&&s.getPropertyValue("overflow-x")==="auto")return;s.setProperty("flex-wrap","nowrap","important");s.setProperty("overflow-x","auto","important");s.setProperty("overflow-y","hidden","important");s.setProperty("white-space","nowrap","important");s.setProperty("display","flex","important")}
function watch(){var c=document.getElementById("content");if(!c||c._igOneLine)return!!c;c._igOneLine=true;new MutationObserver(function(ms){for(var i=0;i<ms.length;i++){var t=ms[i].target;if(t.classList&&t.classList.contains("supply-tabs")&&t.parentElement&&t.parentElement.classList.contains("supply-page"))keepOneLine(t);else if(ms[i].type==="childList"){var x=document.querySelector("#content .supply-page>.supply-tabs");if(x)keepOneLine(x)}}}).observe(c,{attributes:true,attributeFilter:["style"],subtree:true,childList:true});return true}
if(!watch()){var t2=0,iv2=setInterval(function(){if(watch()||++t2>300)clearInterval(iv2)},200)}
})();
