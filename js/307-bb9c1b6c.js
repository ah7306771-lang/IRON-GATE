
(function(){"use strict";
if(window.__ig22ui)return;window.__ig22ui=1;
var $=function(id){return document.getElementById(id)};
function E(s){try{return escapeHtml(String(s==null?"":s))}catch(e){return String(s==null?"":s).replace(/[&<>"']/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]})}}
function D(){try{return typeof soDraft!=="undefined"?soDraft:null}catch(e){return null}}
function onPage(){var h=document.documentElement,b=document.body;return!!(h&&b&&h.classList.contains("igmx")&&b.classList.contains("page-saleOrder")&&D()&&$("soOrderNo"))}
function fire(el,t){try{el.dispatchEvent(new Event(t,{bubbles:true}))}catch(e){}}
function tst(m,k){try{toast(m,k||"err")}catch(e){}}
function nf(v,d){var n=Number(v);if(!isFinite(n))return"0";try{return n.toLocaleString("en-US",{minimumFractionDigits:d==null?0:d,maximumFractionDigits:d==null?3:d})}catch(e){return String(n)}}
function pn(v){var n=parseFloat(String(v==null?"":v).replace(/[٠-٩]/g,function(d){return String(d.charCodeAt(0)-1632)}).replace(/,/g,"").replace("٫","."));return isFinite(n)?n:0}
/* ---------- icons ---------- */
var I={
back:'<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m9 6 6 6-6 6"/></svg>',
more:'<svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><circle cx="5" cy="12" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="19" cy="12" r="2"/></svg>',
down:'<svg class="chev" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6"/></svg>',
left:'<svg class="chev" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m15 6-6 6 6 6"/></svg>',
cal:'<svg class="lead" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="3" y="4" width="18" height="18" rx="3"/><path d="M16 2v4M8 2v4M3 10h18"/></svg>',
truck:'<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M1 8h13v9H1zM14 11h4l3 3v3h-7z"/><circle cx="6" cy="19" r="2"/><circle cx="17.5" cy="19" r="2"/></svg>',
phone:'<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.13.96.36 1.9.7 2.8a2 2 0 0 1-.45 2.1L8.1 9.9a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.45c.9.34 1.84.57 2.8.7A2 2 0 0 1 22 16.9z"/></svg>',
fac:'<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 20h20M4 20V9l5 3V9l5 3V4h6v16"/></svg>',
plus:'<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>',
trash:'<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18M8 6V4h8v2M6 6l1 14a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-14"/></svg>',
lock:'<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>',
pen:'<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/></svg>',
print:'<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9V3h12v6"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8" rx="1"/></svg>',
share:'<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="m8.6 13.5 6.8 4M15.4 6.5l-6.8 4"/></svg>',
check:'<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5"/></svg>',
x:'<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round"><path d="M18 6 6 18M6 6l12 12"/></svg>',
search:'<svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/></svg>',
ok:'<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5"/></svg>',
bar:'<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 7h16M4 12h16M4 17h10"/></svg>',
cam:'<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/></svg>'};
var COLS=[["#c2691d","#7c3f08"],["#14c08a","#047857"],["#3fc0f5","#0284c7"],["#b79cff","#7c5cf0"],["#4d8df7","#1d4ed8"],["#b05cf5","#7e22ce"],["#22c98d","#059669"],["#5b9cf8","#2563eb"]];
function hue(s){s=String(s||"");var h=0;for(var i=0;i<s.length;i++)h=(h*31+s.charCodeAt(i))>>>0;return COLS[h%COLS.length]}
function letter(s){s=String(s||"").trim().replace(/^(ال)(?=..)/,"");var m=s.match(/[\u0621-\u064Aa-zA-Z0-9]/);return m?m[0].toUpperCase():"•"}
function circ(name,txt){var c=hue(name);return'<span class="g2-circ" style="background:linear-gradient(145deg,'+c[0]+","+c[1]+')">'+E(txt||letter(name))+"</span>"}
function nrm(s){return String(s||"").toLowerCase().replace(/[أإآٱ]/g,"ا").replace(/ى/g,"ي").replace(/ة/g,"ه").replace(/[\u064B-\u0652\u0640]/g,"").replace(/[٠-٩]/g,function(d){return String(d.charCodeAt(0)-1632)}).replace(/\s+/g," ").trim()}

/* ---------- sheets ---------- */
var SH=null,stack=[];
function sheets(){if(SH&&SH.isConnected)return SH;SH=document.createElement("div");SH.id="ig22sh";SH.setAttribute("dir","rtl");
 SH.innerHTML='<div class="g2-scrim"></div>'+
 '<div class="g2-sheet g2-ch" id="g2Ch" role="dialog" aria-modal="true" aria-label="اختر"><div class="g2-grab"></div><div class="g2-ch-head"><button type="button" class="g2-back" id="g2ChBack" aria-label="رجوع" hidden>'+I.back+'</button><div class="head-tx"><h3 id="g2ChT">اختر</h3><div class="sub" id="g2ChSub" hidden></div></div><button type="button" class="g2-x" data-x aria-label="إغلاق">'+I.x+'</button></div>'+
 '<div class="g2-ch-search" id="g2ChS">'+I.search+'<label class="g2-sbox"><input id="g2ChQ" placeholder="ابحث..." autocomplete="off" aria-label="ابحث في القائمة"><button type="button" class="g2-clr" id="g2ChClr" aria-label="مسح البحث" hidden><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"><path d="M18 6 6 18M6 6l12 12"/></svg></button></label></div><div class="g2-ch-list" id="g2ChL"></div></div>'+
 '<div class="g2-sheet g2-it" id="g2It" role="dialog" aria-modal="true" aria-label="بند أمر البيع"><div class="g2-grab"></div><div class="g2-sh-head"><div class="head-tx"><h3 id="g2ItT">إضافة صنف</h3><div class="sub" id="g2ItSub"></div></div><button type="button" class="g2-x" data-x aria-label="إغلاق">'+I.x+'</button></div><div class="g2-it-body" id="g2ItB"></div><div class="g2-foot"><button type="button" class="g2-bdel" id="g2ItDel" aria-label="حذف البند من الأمر" hidden>'+I.trash+'</button><button type="button" class="g2-bsave" id="g2ItSave"></button></div></div>';
 document.body.appendChild(SH);
 SH.addEventListener("click",function(e){var t=e.target;if(t.closest("[data-x]")){closeTop();return}if(t.classList.contains("g2-scrim")){closeTop();return}});
 $("g2ChBack").onclick=function(){closeTop()};
 $("g2ChQ").addEventListener("input",function(){$("g2ChClr").hidden=!this.value;chList()});
 $("g2ChClr").onclick=function(){$("g2ChQ").value="";this.hidden=true;chList();$("g2ChQ").focus()};
 $("g2ChL").addEventListener("click",function(e){var b=e.target.closest(".g2-ch-row");if(!b||!CH)return;var r=CH.rows[+b.dataset.k];if(!r)return;var f=CH.pick;closeTop();try{f(r.v,r)}catch(err){console.error(err)}});
 $("g2ItSave").onclick=formSave;$("g2ItDel").onclick=formDel;
 document.addEventListener("keydown",function(e){if(e.key==="Escape"&&stack.length){e.preventDefault();closeTop()}});
 return SH}
function openS(el){sheets();if(stack.indexOf(el)<0)stack.push(el);el.classList.add("on");SH.classList.add("on");SH.style.pointerEvents="auto";syncZ()}
function syncZ(){stack.forEach(function(s,i){s.style.zIndex=String(2+i)})}
function closeTop(){var el=stack.pop();if(el){el.classList.remove("on");if(el.id==="g2Ch")CH=null}if(!stack.length&&SH){SH.classList.remove("on");SH.style.pointerEvents="none"}syncZ()}
function closeAll(){while(stack.length)closeTop()}
window.ig22CloseSheets=closeAll;
var CH=null;
/* o:{title,sub,rows:[{v,label,meta,circ}],sel,pick(v,row),back:bool,search:bool,empty} */
function choose(o){sheets();CH=o;$("g2ChT").textContent=o.title||"اختر";var sb=$("g2ChSub");sb.hidden=!o.sub;sb.textContent=o.sub||"";$("g2ChBack").hidden=!o.back;$("g2ChQ").value="";$("g2ChClr").hidden=true;$("g2ChS").hidden=o.search===false;chList();openS($("g2Ch"));
 var L=$("g2ChL"),s=L.querySelector(".sel");L.scrollTop=0;if(s)try{s.scrollIntoView({block:"center"})}catch(e){}}
function chList(){if(!CH)return;var q=nrm($("g2ChQ").value),ws=q?q.split(" "):[];var h="",n=0;CH.rows.forEach(function(r,k){if(ws.length){var hay=nrm(r.label+" "+(r.meta||""));if(!ws.every(function(w){return hay.indexOf(w)>=0}))return}n++;var sel=CH.sel!=null&&String(r.v)===String(CH.sel);
  h+='<button type="button" class="g2-ch-row'+(sel?" sel":"")+'" data-k="'+k+'">'+(r.circ||circ(r.label))+'<span class="nm"><span class="name">'+E(r.label)+"</span>"+(r.meta?'<span class="meta">'+E(r.meta)+"</span>":"")+"</span>"+(sel?'<span class="check">'+I.ok+"</span>":"")+"</button>"});
 $("g2ChL").innerHTML=n?h:'<div class="g2-ch-empty">'+(ws.length?"مفيش نتيجة للبحث ده":E(CH.empty||"القائمة فاضية"))+"</div>"}
function selRows(sel){var r=[];if(!sel)return r;[].forEach.call(sel.options,function(o){var t=(o.textContent||"").trim();if(!o.value){if(!t||/اختر|—\s*$/.test(t)&&!/بدون/.test(t))return;r.push({v:"",label:t.replace(/^[—–-]\s*|\s*[—–-]$/g,"").trim()||"بدون"});return}r.push({v:o.value,label:t})});return r}
function locked(el){return!!(el&&el.disabled)}
function pickSel(id,title,sub){var s=$(id);if(!s)return;if(locked(s)){tst("الأمر مقفول للتعديل");return}var rows=selRows(s);choose({title:"اختر",sub:sub||title,rows:rows,sel:s.value,empty:"مفيش "+title+" متسجلين",pick:function(v){s.value=v;fire(s,"change");sch()}})}

/* ---------- mount / restore ---------- */
var MOVED=[];
function moveInto(el,dst){if(!el||!dst)return;var ph=document.createComment("g2");el.parentNode.insertBefore(ph,el);MOVED.push([el,ph]);dst.appendChild(el)}
function restore(){MOVED.forEach(function(p){var el=p[0],ph=p[1];if(ph.parentNode)ph.parentNode.replaceChild(el,ph)});MOVED=[]}
var ROOT=null,TAB="data",FOLD=false;
function unmount(){if(!ROOT)return;restore();if(ROOT.parentNode)ROOT.parentNode.removeChild(ROOT);var c=$("content");if(c)c.classList.remove("ig22on");ROOT=null;closeAll()}
function stale(){return!ROOT||!ROOT.isConnected||ROOT.parentNode!==$("content")||!ROOT.contains($("soOrderNo"))}
function sec(ic,t,end){return'<div class="g2-sec"><span class="ic">'+ic+"</span><h3>"+t+"</h3>"+(end?'<span class="end">'+end+"</span>":"")+"</div>"}
function pickBox(id,ph){return'<button type="button" class="g2-box" id="'+id+'"><span class="val ph">'+ph+"</span>"+I.down+"</button>"}
function build(){var c=$("content");if(!c)return;if(ROOT)unmount();
 var r=document.createElement("div");r.id="ig22so";r.setAttribute("dir","rtl");r.setAttribute("data-igmx-off","1");
 r.innerHTML='<header class="g2-bar"><div class="g2-row"><button type="button" class="g2-ib" data-a="back" aria-label="كل أوامر البيع">'+I.back+'</button><div class="g2-ttl"><div class="t"><h2>أمر بيع <span class="num" id="g2No"></span></h2><span class="g2-st" id="g2St"></span></div><div class="s" id="g2Co"></div></div><button type="button" class="g2-ib" data-a="more" aria-label="خيارات الأمر"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M4 6h16M4 12h16M4 18h16"/></svg></button></div><nav class="g2-steps" id="g2Steps" aria-label="مراحل الأمر"></nav></header>'+
 '<div class="g2-tabs-wrap"><div class="g2-tabs" role="tablist"><button type="button" class="g2-tab" role="tab" data-t="data">بيانات</button><button type="button" class="g2-tab" role="tab" data-t="items">أصناف <span class="g2-badge" id="g2Bdg">0</span></button><button type="button" class="g2-tab" role="tab" data-t="pay">دفع</button><button type="button" class="g2-tab" role="tab" data-t="notes">ملاحظات</button></div></div>'+
 '<div class="g2-scroll"><div class="g2-top" id="g2Top"></div>'+
 '<section class="g2-panel" data-p="data"><div class="g2-card"><div class="g2-grid2"><div class="g2-f"><label>رقم الأمر <span class="g2-req">*</span></label><div class="g2-box order-no" id="g2NoBox"></div></div><div class="g2-f"><label>التاريخ</label><div class="g2-box date" id="g2DtBox">'+I.cal+'<input class="g2-dt" id="g2Dt" inputmode="numeric" placeholder="يوم/شهر/سنة" aria-label="تاريخ الأمر يوم شهر سنة" autocomplete="off"></div></div></div>'+
  '<div class="g2-f" style="margin-top:9px"><label>العميل <span class="g2-req">*</span></label><button type="button" class="g2-party" id="g2Cust"><span class="g2-ava" id="g2CustA">؟</span><span class="who"><span class="name" id="g2CustN"></span><span class="meta" id="g2CustM"></span></span>'+I.left+'</button></div><div class="g2-moved" id="g2Credit"></div>'+
  '<div class="g2-f" style="margin-top:8px"><label>المورد <span class="g2-req">*</span></label><button type="button" class="g2-party" id="g2Sup"><span class="g2-ava gold">'+I.fac+'</span><span class="who"><span class="name" id="g2SupN"></span><span class="meta" id="g2SupM"></span></span>'+I.left+'</button></div></div>'+
  '<div class="g2-card">'+sec(I.truck,"التسليم والمناديب")+'<div class="g2-grid2"><div class="g2-f"><label>المخزن <span class="g2-req">*</span></label>'+pickBox("g2Wh","اختر المخزن")+'</div><div class="g2-f"><label>مندوب المبيعات</label>'+pickBox("g2Rep","بدون")+'</div><div class="g2-f"><label>مندوب التسليم</label>'+pickBox("g2Dlv","بدون")+'</div><div class="g2-f"><label>عناية</label><div class="g2-box" id="g2AttBox"></div></div></div>'+
  '<div class="g2-swrow"><div class="tx"><div class="t">زيادة كمية التسليم</div><div class="s">يسمح بتسليم كمية أكبر من اللي في الأمر</div></div><button type="button" class="g2-sw" id="g2Over" role="switch" aria-checked="false" aria-label="زيادة كمية التسليم"></button></div></div>'+
  '<div class="g2-card g2-fold" id="g2Fold"><button type="button" class="g2-fold-head" id="g2FoldH" aria-expanded="false"><span class="ic">'+I.phone+'</span><span class="tx"><span class="t">التواصل والتوصيل</span><span class="s" id="g2FoldS"></span></span>'+I.down+'</button><div class="g2-fold-body"><div class="g2-grid2"><div class="g2-f"><label>مسئول التواصل</label><div class="g2-box" id="g2CnBox"></div></div><div class="g2-f"><label>رقم التواصل</label><div class="g2-box" id="g2CpBox"></div></div></div><div class="g2-f"><label>عنوان التوصيل</label><div class="g2-box" id="g2AdBox"></div></div></div></div></section>'+
 '<section class="g2-panel" data-p="items"><div class="g2-items" id="g2Items"></div><button type="button" class="g2-add" id="g2Add">'+I.plus+' إضافة صنف</button><div class="g2-tools" id="g2Tools"></div>'+
  '<div class="g2-card" id="g2PrCard"><div class="g2-swrow first"><div class="tx"><div class="t">التسعير</div><div class="s">إظهار سعر البيع وإجمالي الأمر</div></div><button type="button" class="g2-sw" id="g2Pr" role="switch" aria-checked="false" aria-label="التسعير"></button></div></div>'+
  '<div class="g2-card" id="g2Tot"><div class="g2-trow"><span>إجمالي الكمية</span><span class="v num" id="g2TQ">—</span></div><div id="g2TPr"><div class="g2-trow"><span>خصم الفاتورة</span><span class="g2-disc"><input id="g2ID" inputmode="decimal" placeholder="0" aria-label="خصم الفاتورة"><span class="g2-seg" id="g2IDT"><button type="button" data-v="pct">%</button><button type="button" data-v="amt">ج</button></span></span></div><div class="g2-trow" id="g2TDr"><span>خصم</span><span class="v num" id="g2TD">—</span></div><div class="g2-trow"><span>الإجمالي قبل الضريبة</span><span class="v num" id="g2TS">—</span></div><div class="g2-trow"><span>الضريبة</span><span class="v num" id="g2TT">—</span></div><div class="g2-trow grand"><span class="l">الإجمالي</span><span class="v"><span class="num" id="g2TG">—</span> <small>ج.م</small></span></div></div></div>'+
  '<div class="g2-moved" id="g2Chg"></div><div class="g2-moved" id="g2Stk"></div></section>'+
 '<section class="g2-panel" data-p="pay"><div class="g2-real" id="g2Pay"></div></section>'+
 '<section class="g2-panel" data-p="notes"><div class="g2-real" id="g2Notes"></div></section></div>'+
 '<footer class="g2-dock"><div class="total"><span class="l" id="g2DkL">إجمالي الأمر</span><div class="a"><span class="num" id="g2DkV">—</span> <small id="g2DkU">ج.م</small></div></div><button type="button" class="g2-icbtn" data-a="share" aria-label="مشاركة أمر البيع">'+I.share+'</button><button type="button" class="g2-icbtn" data-a="print" aria-label="عرض وطباعة أمر البيع">'+I.print+'</button><button type="button" class="g2-save" data-a="save">'+I.check+' حفظ الأمر</button></footer>';
 var dv=$("igDevBar");if(dv&&dv.parentNode===c)c.insertBefore(r,dv);else c.appendChild(r);ROOT=r;MOVED=[];
 /* move real controls in (ids and handlers stay the same) */
 moveInto($("soOrderNo"),$("g2NoBox"));
 var dt=$("soDate");if(dt){moveInto(dt,$("g2DtBox"))}
 moveInto($("soAttention"),$("g2AttBox"));moveInto($("soContactName"),$("g2CnBox"));moveInto($("soContactPhone"),$("g2CpBox"));moveInto($("soAddress"),$("g2AdBox"));
 moveInto($("soCreditBox"),$("g2Credit"));
 var top=$("g2Top");["soStatusMsg","soTermsStatus"].forEach(function(id){moveInto($(id),top)});var ap=c.querySelector(".so-ap-stack");if(ap&&!r.contains(ap))moveInto(ap,top);
 moveInto($("soChargesBox"),$("g2Chg"));moveInto($("soStkPanel"),$("g2Stk"));
 var pc=c.querySelector('.gz-so-panel[data-tab="pay"]>.card');if(pc)moveInto(pc,$("g2Pay"));
 var ncd=c.querySelector('.gz-so-panel[data-tab="notes"]>.card');if(ncd)moveInto(ncd,$("g2Notes"));
 c.classList.add("ig22on");
 wire(r);tab(TAB,true);refresh()}
function wire(r){
 r.addEventListener("click",function(e){var b=e.target.closest("[data-a],[data-t],[data-i]");if(!b||!r.contains(b))return;
  if(b.dataset.t){tab(b.dataset.t);return}
  var a=b.dataset.a;
  if(a==="back"){closeAll();try{go("saleOrderList")}catch(err){}return}
  if(a==="more"){more();return}
  if(a==="print"){closeAll();call("soSaleView");return}
  if(a==="share"){closeAll();call("soSaleSharePdf");return}
  if(a==="save"){closeAll();call("soSaveConfirmed");return}
  if(a==="step"){var st=document.querySelectorAll("#gzSoPipe .gz-pipe-step")[+b.dataset.k];if(st)try{st.click()}catch(err){}return}
  var it=b.closest(".g2-item");if(it){var i=+it.dataset.i;if(a==="edit")formOpen(i);else if(a==="del")delItem(i);else if(a==="minus"||a==="plus")stepQty(i,a==="plus"?1:-1);return}});
 $("g2Cust").onclick=function(){var s=$("soCustomer");if(!s)return;if(locked(s)){tst("الأمر مقفول للتعديل");return}var rows=selRows(s).map(function(x){var p=party("customers",x.v);x.meta=p.meta;return x});choose({title:"اختر",sub:"العميل",rows:rows,sel:s.value,empty:"مفيش عملاء متسجلين",pick:function(v){s.value=v;fire(s,"change");sch()}})};
 $("g2Sup").onclick=function(){var s=$("soSupplier");if(!s)return;if(locked(s)){tst("الأمر مقفول للتعديل");return}var rows=selRows(s).map(function(x){var p=party("suppliers",x.v);x.meta=p.meta;return x});choose({title:"اختر",sub:"المورد",rows:rows,sel:s.value,empty:"مفيش موردين متسجلين",pick:function(v){s.value=v;fire(s,"change");sch()}})};
 $("g2Wh").onclick=function(){pickSel("soWarehouse","المخازن","المخزن")};
 $("g2Rep").onclick=function(){pickSel("soSalesRep","مناديب","مندوب المبيعات")};
 $("g2Dlv").onclick=function(){pickSel("soRep","مناديب","مندوب التسليم")};
 $("g2Over").onclick=function(){var x=$("soAllowOverDelivery");if(!x)return;if(locked(x)){tst("الأمر مقفول للتعديل");return}x.checked=!x.checked;fire(x,"change");sch()};
 $("g2FoldH").onclick=function(){FOLD=!FOLD;$("g2Fold").classList.toggle("open",FOLD);this.setAttribute("aria-expanded",FOLD?"true":"false")};
 $("g2Add").onclick=function(){formOpen(-1)};
 $("g2Pr").onclick=function(){var x=$("soPricingSw"),d=D();if(!d)return;var on=!(typeof soPricingOn==="function"?soPricingOn(d):d.showPricing);if(x){if(locked(x)){tst("الأمر مقفول للتعديل");return}x.checked=on;fire(x,"change")}else call("soTogglePricing",on);sch()};
 $("g2ID").addEventListener("input",function(){call("soSetInvDisc",this.value)});
 $("g2IDT").onclick=function(e){var b=e.target.closest("button");if(b)call("soSetInvDiscType",b.dataset.v);sch()};
 var g=$("g2Dt"),real=$("soDate");
 g.addEventListener("change",function(){dtCommit()});g.addEventListener("blur",function(){dtCommit()});
 g.addEventListener("keydown",function(e){if(e.key==="Enter"){e.preventDefault();dtCommit();g.blur()}});
 if(real){real.addEventListener("input",dtShow);real.addEventListener("change",dtShow)}
 ["soOrderNo","soAttention","soContactName","soContactPhone","soAddress"].forEach(function(id){var x=$(id);if(x)x.addEventListener("input",sch)})}
function call(fn){var f=window[fn];if(typeof f!=="function"){tst("الخاصية دي مش متاحة هنا");return}try{return f.apply(window,[].slice.call(arguments,1))}catch(e){console.error(e);tst("حصل خطأ: "+(e&&e.message||e))}}
function tab(t,quiet){TAB=t;if(!ROOT)return;ROOT.querySelectorAll(".g2-tab").forEach(function(b){b.setAttribute("aria-selected",b.dataset.t===t?"true":"false")});ROOT.querySelectorAll(".g2-panel").forEach(function(p){p.classList.toggle("on",p.dataset.p===t)});if(!quiet){var c=$("content"),tw=ROOT.querySelector(".g2-tabs-wrap");if(c&&tw&&c.scrollTop>tw.offsetTop)c.scrollTop=tw.offsetTop}}
/* date dd/mm/yyyy */
function ymd2d(v){v=String(v||"");var q=/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(v);if(q)return("0"+q[1]).slice(-2)+"/"+("0"+q[2]).slice(-2)+"/"+q[3];return ymd2d0(v)}function ymd2d0(v){var m=/^(\d{4})-(\d{2})-(\d{2})$/.exec(String(v||""));return m?m[3]+"/"+m[2]+"/"+m[1]:""}
function dtShow(){var g=$("g2Dt"),r=$("soDate");if(g&&r&&document.activeElement!==g)g.value=ymd2d(r.value||(D()||{}).date||"")}
function dtCommit(){var g=$("g2Dt"),r=$("soDate");if(!g||!r)return;var t=String(g.value||"").replace(/[٠-٩]/g,function(d){return String(d.charCodeAt(0)-1632)}).trim();if(!t){g.value=ymd2d(r.value);return}
 var m=/^(\d{1,2})[\/\-.\s](\d{1,2})(?:[\/\-.\s](\d{2,4}))?$/.exec(t)||/^(\d{2})(\d{2})(\d{4})$/.exec(t);if(!m){tst("اكتب التاريخ يوم/شهر/سنة");g.value=ymd2d(r.value);return}
 var d=+m[1],mo=+m[2],y=m[3]?+m[3]:(new Date).getFullYear();if(y<100)y+=2000;var dt=new Date(y,mo-1,d);if(dt.getFullYear()!==y||dt.getMonth()!==mo-1||dt.getDate()!==d){tst("التاريخ ده مش صحيح");g.value=ymd2d(r.value);return}
 var v=y+"-"+String(mo).padStart(2,"0")+"-"+String(d).padStart(2,"0");if(r.disabled){g.value=ymd2d(r.value);return}if(r.value!==v){r.value=v;fire(r,"input");fire(r,"change")}g.value=ymd2d(v)}
/* parties */
function party(kind,name){var L=[];try{L=state[kind]||[]}catch(e){}var p=null;for(var i=0;i<L.length;i++){var x=L[i];if((typeof x==="string"?x:x&&x.name)===name){p=x;break}}var meta="";if(p&&typeof p==="object"){var bits=[];var code=p.code||p.customer_code||p.supplier_code;if(code)bits.push("كود "+code);if(p.phone)bits.push(p.phone);if(p.area||p.city)bits.push(p.area||p.city);meta=bits.join(" · ")}return{p:p,meta:meta}}
function boxVal(id,sel,ph){var b=$(id),s=$(sel);if(!b)return;var v=b.querySelector(".val"),o=s&&s.selectedIndex>=0?s.options[s.selectedIndex]:null,t=o&&o.value?(o.textContent||"").trim():"";if(!t&&o&&/بدون/.test(o.textContent||""))t=(o.textContent||"").replace(/^[—–-]\s*|\s*[—–-]$/g,"").trim();v.textContent=t||ph;v.classList.toggle("ph",!t);b.disabled=false;b.classList.toggle("is-locked",locked(s))}
/* ---------- refresh ---------- */
function txt(id){var e=$(id);return e?String(e.textContent||"").trim():""}
function pricingOn(){var d=D();try{return typeof soPricingOn==="function"?!!soPricingOn(d):!!(d&&d.showPricing)}catch(e){return false}}
function pricingAllowed(){try{return typeof soPricingAllowed==="function"?!!soPricingAllowed():true}catch(e){return false}}
function realItems(){var d=D();return(d&&d.items||[]).map(function(it,i){return{it:it,i:i}}).filter(function(x){var it=x.it;return it&&(it.diameter||it.group||pn(it.qty)>0)})}
function grpName(id){try{var g=(state.itemGroups||[]).find(function(x){return String(x.id)===String(id)});return g?g.name:""}catch(e){return""}}
function unitName(it){try{return uomLineName(it.diameter,it)||""}catch(e){return it.unitName||""}}
function shownQty(it){try{return uomLineShown(it.diameter,it)}catch(e){return it.qty}}
function itemsLocked(){var s=document.querySelector("#soItemsWrap select");return!!(s&&s.disabled)}
var busy=false;
function sT(el,v){if(!el)return;v=v==null?"":String(v);if(el.textContent!==v)el.textContent=v}function sH(el,v){if(!el)return;v=String(v);if(el.__g2h!==v){el.__g2h=v;el.innerHTML=v}}
function itemCard(x,n,pr,pa,lk){var it=x.it,i=x.i,u=unitName(it)||"",q=shownQty(it),gn=grpName(it.group);
 var tot=txt("soPT"+i),hasP=pn(it.unitPrice)>0;var sw=$("soStk"+i),swt=sw&&/غير كاف|أقل|مش كفاية|⚠/.test(sw.textContent||"")?String(sw.textContent).trim():"";
 var ed=lk?"":' data-a="edit"';
 function f(l,v,cls,full){var e=v===""||v==null;return'<div class="g2-f'+(full?" full":"")+'"><label>'+l+'</label><div class="g2-box ro'+(cls?" "+cls:"")+'"'+ed+'><span class="val'+(e?" ph":"")+'">'+(e?"—":v)+"</span></div></div>"}
 var qv=E(q===""||q==null?"0":q);
 var qbox='<div class="g2-f"><label>الكمية'+(u?" بال"+E(u):"")+'</label><div class="g2-box ro qbx">'+(lk?"":'<button type="button" class="g2-qb" data-a="plus" aria-label="زيادة">+</button>')+'<span class="val num">'+qv+(u?" <small>"+E(u)+"</small>":"")+"</span>"+(lk?"":'<button type="button" class="g2-qb" data-a="minus" aria-label="تقليل">−</button>')+"</div></div>";
 return'<div class="g2-card g2-item g2-iv" data-i="'+i+'"><div class="g2-iv-head">'+circ(it.diameter||gn||"?")+'<div class="g2-iv-t"><b>'+E(it.diameter||"صنف بدون اسم")+'</b><small>بند '+(n+1)+(gn?" · "+E(gn):"")+"</small></div>"+(lk?'<span class="g2-iv-lk">'+I.lock+"</span>":'<button type="button" class="g2-iv-ic" data-a="edit" aria-label="تعديل البند">'+I.pen+'</button><button type="button" class="g2-iv-ic del" data-a="del" aria-label="حذف البند">'+I.trash+"</button>")+"</div>"+
 '<div class="g2-grid2">'+f("التصنيف",E(gn),"",true)+f("الصنف",E(it.diameter||""),"",true)+f("النوع",E(it.type||""),"",false)+f("الوحدة",E(u),"",false)+qbox+
 (pr?f("سعر ال"+E(u||"وحدة"),hasP?'<span class="num">'+nf(pn(it.unitPrice),2)+"</span>":"",hasP?"":"",false):f("المواصفة",E(it.spec||""),"",false))+
 (pr?f("المواصفة",E(it.spec||""),"",false)+f("ملاحظة",E(it.notes||""),"",false):f("ملاحظة",E(it.notes||""),"",true))+"</div>"+
 (pr&&hasP?'<div class="g2-iv-tot"><span>إجمالي البند شامل الضريبة</span><b class="num">'+E(tot||"—")+' <small>ج.م</small></b></div>':"")+
 (swt?'<div class="g2-stkw">'+E(swt)+"</div>":"")+"</div>"}
function refresh(){if(!ROOT||busy)return;busy=true;try{
 var d=D()||{};
 sT($("g2No"),d.orderNo||"جديد");
 var ch=document.querySelector("#content .page-head .chip"),st=$("g2St");sT(st,ch?String(ch.textContent||"").trim():"");st.classList.toggle("ok",/معتمد|مرحل|مقفول|تم/.test(st.textContent));
 var co="";try{co=glCurrentCompanyName()}catch(e){}sT($("g2Co"),co&&co!=="اسم الشركة"?co:"أمر بيع");
 var steps=[].slice.call(document.querySelectorAll("#gzSoPipe .gz-pipe-step"));
 sH($("g2Steps"),steps.map(function(s,k){var cl=s.classList.contains("current")?"now":s.classList.contains("done")?"done":"";var t=s.querySelector(".gz-pipe-t");var lb=t?t.textContent:s.textContent;return'<span role="button" tabindex="0" class="g2-step '+cl+'" data-a="step" data-k="'+k+'"><span class="g2-pip">'+(cl==="done"?'<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5"/></svg>':"<i></i>")+"</span><b>"+E(String(lb||"").trim())+"</b></span>"}).join(""));
 /* customer & supplier */
 var cs=$("soCustomer"),cv=cs?cs.value:d.customer;var cp=party("customers",cv);
 sT($("g2CustN"),cv||"اختر العميل");$("g2CustN").classList.toggle("ph",!cv);sT($("g2CustA"),cv?letter(cv):"؟");sT($("g2CustM"),cv?(cp.meta||"اضغط للتغيير"):"دوس هنا واختار من القائمة");
 var ss=$("soSupplier"),sv=ss?ss.value:d.supplier;var sp=party("suppliers",sv);
 sT($("g2SupN"),sv||"اختر المورد");$("g2SupN").classList.toggle("ph",!sv);sT($("g2SupM"),sv?(sp.meta||"اضغط للتغيير"):"دوس هنا واختار من القائمة");
 boxVal("g2Wh","soWarehouse","اختر المخزن");boxVal("g2Rep","soSalesRep","بدون");boxVal("g2Dlv","soRep","بدون");
 var ov=$("soAllowOverDelivery");$("g2Over").setAttribute("aria-checked",ov&&ov.checked?"true":"false");
 var fs=[d.contactName,d.contactPhone,d.address].filter(Boolean);sT($("g2FoldS"),fs.length?fs.join(" · "):"مسئول التواصل والتليفون وعنوان التوصيل");
 dtShow();
 /* items */
 var pr=pricingOn(),pa=pricingAllowed(),L=realItems();
 sT($("g2Bdg"),String(L.length));
 var lk=itemsLocked();
 sH($("g2Items"),L.length?L.map(function(x,n){return itemCard(x,n,pr,pa,lk)}).join(""):'<div class="g2-card g2-empty">لسه مفيش أصناف في الأمر.<br>دوس «إضافة صنف» وابدأ.</div>');
 $("g2Add").hidden=lk;
 var tools="";if(!lk&&typeof window.soOcrOpen==="function")tools+='<button type="button" class="g2-tool" data-a="ocr">'+I.cam+" أصناف من صورة</button>";sH($("g2Tools"),tools);$("g2Tools").hidden=!tools;
 var tb=$("g2Tools").querySelector('[data-a="ocr"]');if(tb)tb.onclick=function(){call("soOcrOpen")};
 $("g2PrCard").hidden=!pa;$("g2Pr").setAttribute("aria-checked",pr?"true":"false");
 sT($("g2TQ"),txt("soTotalQty")||"—");
 $("g2TPr").hidden=!pr;
 var idv=$("g2ID");if(document.activeElement!==idv)idv.value=d.invDiscVal==null?"":d.invDiscVal;var idt=typeof soDiscType==="function"?soDiscType(d.invDiscType):(d.invDiscType||"pct");$("g2IDT").querySelectorAll("button").forEach(function(b){b.setAttribute("aria-pressed",b.dataset.v===idt?"true":"false")});
 var dis=txt("soTDis");sT($("g2TD"),dis||"0.00");$("g2TDr").hidden=!(pn(dis)>0);
 sT($("g2TS"),txt("soTSub")||"0.00");sT($("g2TT"),txt("soTTax")||"0.00");sT($("g2TG"),txt("soTTot")||"0.00");
 var cb=$("soChargesBox");if(cb)cb.setAttribute("data-g2off",pr?"0":"1");
 if(pr){sT($("g2DkL"),"إجمالي الأمر");sT($("g2DkV"),txt("soTTot")||"0.00");sT($("g2DkU"),"ج.م")}else{sT($("g2DkL"),"إجمالي الكمية");var tq=txt("soTotalQty");sT($("g2DkV"),tq||"0");sT($("g2DkU"),"")}
}catch(e){console.error("ig22 refresh",e)}finally{busy=false}}
/* ---------- items ---------- */
function delItem(i){var d=D();if(!d||!d.items[i])return;var nm=d.items[i].diameter||"البند";var go_=function(){call("soDelItem",i);sch()};try{if(typeof askConfirm==="function"){Promise.resolve(askConfirm("تحذف «"+nm+"» من الأمر؟")).then(function(ok){if(ok)go_()});return}}catch(e){}go_()}
function stepQty(i,k){var d=D();if(!d||!d.items[i])return;if(itemsLocked()){tst("الأمر مقفول للتعديل");return}var q=pn(shownQty(d.items[i])),n=Math.max(0,Math.round((q+k)*1000)/1000);call("soSetQty",i,String(n));try{if(typeof soPriceRefresh==="function")soPriceRefresh()}catch(e){}var x=$("soQty"+i);if(x)x.value=String(n);sch()}
/* item form */
var F=null;
function unitsOf(f){if(!f.diameter)return[];try{var h=uomSelectHtml(f.diameter,{diameter:f.diameter,unitNo:f.unitNo,unitName:f.unitName,unitFactor:f.unitFactor},"",true);var t=document.createElement("div");t.innerHTML=h;var s=t.querySelector("select");if(!s||s.disabled)return[];return[].map.call(s.options,function(o){return{v:o.value,label:(o.textContent||"").trim(),sel:o.selected}})}catch(e){return[]}}
function fUnitName(f){var u=unitsOf(f),cur=u.find(function(x){return String(x.v)===String(f.unitNo)})||u.find(function(x){return x.sel});if(cur)return cur.label;try{return uomLineName(f.diameter,f)||"طن"}catch(e){return"طن"}}
function formOpen(i){var d=D();if(!d)return;if(itemsLocked()){tst("الأمر مقفول للتعديل");return}var it=i>=0?d.items[i]:null;
 F=it?{i:i,group:it.group||"",diameter:it.diameter||"",unitNo:it.unitNo||"",unitName:it.unitName||"",unitFactor:it.unitFactor,type:it.type||"",spec:it.spec==null?"B500DWR":it.spec,qty:String(shownQty(it)==null?"":shownQty(it)),price:it.unitPrice==null?"":String(it.unitPrice),disc:it.discVal==null?"":String(it.discVal),discType:typeof soDiscType==="function"?soDiscType(it.discType):(it.discType||"pct"),notes:it.notes||""}:{i:-1,group:"",diameter:"",unitNo:"",unitName:"",unitFactor:null,type:"",spec:"",qty:"",price:"",disc:"",discType:"pct",notes:""};
 if(F.qty==="0")F.qty="";
 sheets();$("g2ItT").textContent=it?"تعديل البند":"إضافة صنف";$("g2ItSub").textContent="بنود أمر البيع "+(d.orderNo||"");$("g2ItDel").hidden=!it;formRender();openS($("g2It"));$("g2ItB").scrollTop=0}
function fbox(id,val,ph,dis){return'<button type="button" class="g2-box" id="'+id+'"'+(dis?" disabled":"")+'><span class="val'+(val?"":" ph")+'">'+E(val||ph)+"</span>"+I.down+"</button>"}
function formRender(){if(!F)return;var pa=pricingAllowed(),un=F.diameter?fUnitName(F):"طن",units=unitsOf(F);
 var h='<div class="g2-f"><label>التصنيف <span class="g2-req">*</span></label>'+fbox("g2fG",grpName(F.group),"اختر التصنيف")+"</div>"+
 '<div class="g2-f"><label>الصنف <span class="g2-req">*</span></label>'+fbox("g2fI",F.diameter,F.group?"اختر الصنف":"اختار التصنيف الأول",!F.group)+"</div>"+
 '<div class="g2-grid2"><div class="g2-f"><label>النوع <span class="g2-req">*</span></label>'+fbox("g2fT",F.type,"اختر النوع")+'</div><div class="g2-f"><label>الوحدة</label>'+fbox("g2fU",F.diameter?un:"",F.diameter?"—":"بعد الصنف",!F.diameter||units.length<2)+"</div></div>"+
 '<div class="g2-lbl">الكمية <span class="end">بال'+E(un)+'</span></div><div class="g2-big"><button type="button" id="g2fQp" aria-label="زيادة الكمية">+</button><div class="g2-qin"><input id="g2fQ" inputmode="decimal" placeholder="0" aria-label="الكمية" value="'+E(F.qty)+'"><span class="unit">'+E(un)+'</span></div><button type="button" id="g2fQm" aria-label="تقليل الكمية">−</button></div>'+
 '<div class="g2-quick" id="g2fQk">'+[5,10,25,50].map(function(n){return'<button type="button" data-q="'+n+'">'+n+"</button>"}).join("")+"</div>";
 if(pa)h+='<div class="g2-lbl">سعر ال'+E(un)+' للبيع <span class="end">شامل الضريبة · اختياري</span></div><div class="g2-pin"><input id="g2fP" inputmode="decimal" placeholder="0" aria-label="سعر الوحدة" value="'+E(F.price)+'"><span class="cur">ج.م / '+E(un)+'</span></div><div class="g2-hint">لو كتبت سعر، التسعير بيتفعّل في الأمر لوحده.</div>'+
  '<div class="g2-lbl">خصم الصنف <span class="end">اختياري</span></div><div class="g2-drow"><input id="g2fD" inputmode="decimal" placeholder="0" aria-label="خصم الصنف" value="'+E(F.disc)+'"><span class="g2-seg" id="g2fDT"><button type="button" data-v="pct" aria-pressed="'+(F.discType!=="amt")+'">%</button><button type="button" data-v="amt" aria-pressed="'+(F.discType==="amt")+'">ج</button></span></div>';
 h+='<div class="g2-grid2"><div class="g2-f"><label>المواصفة</label><input class="g2-box" id="g2fS" value="'+E(F.spec)+'" placeholder="'+(typeof igLineIsSteel==="function"&&!igLineIsSteel(F)?"":"B500DWR")+'"></div><div class="g2-f"><label>ملاحظة <span class="end">اختياري</span></label><input class="g2-box" id="g2fN" value="'+E(F.notes)+'" placeholder="ملاحظة على البند"></div></div>';
 if(pa)h+='<div class="g2-etot" id="g2fTot"></div>';
 var B=$("g2ItB");B.innerHTML=h;
 $("g2fG").onclick=function(){var gs=[];try{gs=state.itemGroups||[]}catch(e){}choose({title:"اختر",sub:"التصنيف",back:true,rows:gs.map(function(g){return{v:g.id,label:g.name||""}}),sel:F.group,empty:"مفيش تصنيفات متسجلة",pick:function(v){if(String(v)!==String(F.group)){F.group=v;F.diameter="";F.unitNo="";F.unitName="";F.unitFactor=null;try{igLineTypeFix(F)}catch(e){}}formRender()}})};
 $("g2fI").onclick=function(){if(!F.group){tst("اختار التصنيف الأول");return}var ns=[];try{ns=igItemsOfS(F.group).map(function(x){return x.n})}catch(e){try{ns=itemNames()}catch(_){}}choose({title:"اختر",sub:"الصنف · "+grpName(F.group),back:true,rows:ns.map(function(n){return{v:n,label:n}}),sel:F.diameter,empty:"مفيش أصناف في التصنيف ده",pick:function(v){if(v!==F.diameter){F.diameter=v;var t={diameter:v};try{uomApplyDefault(t,v)}catch(e){}F.unitNo=t.unitNo||"";F.unitName=t.unitName||"";F.unitFactor=t.unitFactor==null?null:t.unitFactor}formRender()}})};
 $("g2fT").onclick=function(){var ts=[];try{ts=(typeof igTypesForLine==="function"?igTypesForLine(F):state.types)||[]}catch(e){}choose({title:"اختر",sub:(typeof igLineIsCement==="function"&&igLineIsCement(F))?"نوع الاسمنت":"النوع",back:true,rows:ts.map(function(t){var n=typeof t==="string"?t:t&&t.name||"";return{v:n,label:n}}).filter(function(r){return r.v}),sel:F.type,empty:"مفيش أنواع متسجلة",pick:function(v){F.type=v;formRender()}})};
 $("g2fU").onclick=function(){var u=unitsOf(F);if(u.length<2)return;choose({title:"اختر",sub:"الوحدة",back:true,search:false,rows:u.map(function(x){return{v:x.v,label:x.label}}),sel:F.unitNo||(u.find(function(x){return x.sel})||{}).v,pick:function(v){F.unitNo=v;var o=u.find(function(x){return String(x.v)===String(v)});F.unitName=o?o.label:"";formRender()}})};
 var q=$("g2fQ");q.addEventListener("input",function(){F.qty=this.value;formCalc()});
 $("g2fQp").onclick=function(){F.qty=String(Math.round((pn(F.qty)+1)*1000)/1000);q.value=F.qty;formCalc()};
 $("g2fQm").onclick=function(){F.qty=String(Math.max(0,Math.round((pn(F.qty)-1)*1000)/1000));q.value=F.qty;formCalc()};
 $("g2fQk").onclick=function(e){var b=e.target.closest("button");if(!b)return;F.qty=b.dataset.q;q.value=F.qty;formCalc()};
 if(pa){$("g2fP").addEventListener("input",function(){F.price=this.value;formCalc()});$("g2fD").addEventListener("input",function(){F.disc=this.value;formCalc()});$("g2fDT").onclick=function(e){var b=e.target.closest("button");if(!b)return;F.discType=b.dataset.v;this.querySelectorAll("button").forEach(function(x){x.setAttribute("aria-pressed",x===b?"true":"false")});formCalc()}}
 $("g2fS").addEventListener("input",function(){F.spec=this.value});$("g2fN").addEventListener("input",function(){F.notes=this.value});
 formCalc()}
function vatPct(){try{return Math.max(0,+settingsVatPct()||0)}catch(e){return 14}}
function formCalc(){if(!F)return;var q=pn(F.qty),p=pn(F.price),G=Math.round(q*p*100)/100,v=vatPct();var t=$("g2fTot");
 if(t){if(p>0&&q>0){var dsc=pn(F.disc),B0=G/(1+v/100),td=F.discType==="amt"?dsc:B0*dsc/100;td=Math.min(Math.max(td,0),B0);var sub=Math.round((B0-td)*100)/100,tax=Math.round(sub*v)/100,gr=Math.round((sub+tax)*100)/100;
  t.hidden=false;t.innerHTML='<div class="g2-trow"><span>'+nf(q)+" × "+nf(p,2)+'</span><span class="v num">قبل الضريبة '+nf(sub,2)+'</span></div><div class="g2-trow"><span>الضريبة '+nf(v)+'%</span><span class="v num">'+nf(tax,2)+'</span></div><div class="g2-trow grand"><span class="l">إجمالي البند</span><span class="v"><span class="num">'+nf(gr,2)+"</span> <small>ج.م</small></span></div>";F._gr=gr}else{t.hidden=true;F._gr=0}}
 var sv=$("g2ItSave"),msg="",ok=false;
 if(!F.group)msg="اختار التصنيف الأول";else if(!F.diameter)msg="اختار الصنف";else if(!F.type)msg="اختار النوع";else if(!(q>0))msg="اكتب الكمية";else{ok=true;msg=(F.i>=0?"حفظ التعديل":"إضافة للأمر")+(F._gr>0?" · "+nf(F._gr,2)+" ج.م":"")}
 sv.disabled=!ok;sv.innerHTML=(ok?I.check+" ":"")+E(msg)}
function formSave(){if(!F)return;var d=D();if(!d)return;formCalc();if($("g2ItSave").disabled)return;
 var i=F.i;if(i<0){i=d.items.findIndex(function(it){return it&&!it.diameter&&!it.group&&!(pn(it.qty)>0)});if(i<0){call("soAddItem");i=d.items.length-1}}
 var it=d.items[i];if(!it){tst("تعذّر إضافة البند");return}
 if(String(it.group||"")!==String(F.group)||it.diameter!==F.diameter){call("soPickGroup",i,F.group);call("soPickItem",i,F.diameter)}
 it=d.items[i];if(F.unitNo&&String(it.unitNo||"")!==String(F.unitNo))call("soSetUnit",i,F.unitNo);
 it=d.items[i];it.type=F.type;it.spec=F.spec;it.notes=String(F.notes||"").trim();
 call("soSetQty",i,F.qty);
 if(pricingAllowed()){var p=String(F.price||"").trim();if(pn(p)>0&&!pricingOn()){var sw=$("soPricingSw");if(sw){sw.checked=true;fire(sw,"change")}else call("soTogglePricing",true)}
  call("soSetPrice",i,p);if(F.disc!==""||it.discVal){call("soSetItemDisc",i,F.disc);call("soSetItemDiscType",i,F.discType)}}
 try{soRenderItems();soRenderPreview();soUpdateTotal();if(typeof soPriceRefresh==="function")soPriceRefresh()}catch(e){console.error(e)}
 try{if(typeof soStockRefresh==="function")soStockRefresh()}catch(e){}
 var was=F.i>=0;F=null;closeAll();tab("items");sch();tst(was?"اتعدّل البند":"اتضاف الصنف للأمر","ok")}
function formDel(){if(!F||F.i<0)return;var i=F.i;F=null;closeAll();delItem(i)}
/* more menu */
function more(){var A=[["soSaleView","عرض وطباعة أمر البيع"],["soSaleSharePdf","مشاركة أمر البيع"],["soSaleDownloadPdf","PDF أمر البيع"],["soView","عرض أمر الشراء للمورد"],["soDownloadPdf","PDF أمر الشراء"],["soSharePdf","مشاركة أمر الشراء"],["soOpenTerms","الشروط"],["soOpenSearch","بحث عن أمر بيع"],["soOpenUnclosed","الأوامر غير المقفولة"],["soNew","أمر بيع جديد"]].filter(function(a){return typeof window[a[0]]==="function"});
 choose({title:"خيارات الأمر",sub:"أمر بيع "+((D()||{}).orderNo||""),search:false,rows:A.map(function(a){return{v:a[0],label:a[1]}}),sel:null,pick:function(v){call(v)}})}
more=function(){if(window.igSoMenu)window.igSoMenu()};window.ig22SoMore=more;
/* ---------- scheduling ---------- */
var T=null;function sch(){clearTimeout(T);T=setTimeout(run,40)}
function run(){if(onPage()){if(stale())build();else refresh()}else if(ROOT&&(!document.documentElement.classList.contains("igmx")||!document.body.classList.contains("page-saleOrder")||!ROOT.isConnected)){unmount()}}
window.__ig22Run=run;
["soRenderItems","soPriceRefresh","soUpdateTotal","soRenderPreview","soApprLockApply","gzSoInject","soCreditRender","soStockRefresh","soTogglePricing","soPickCustomer","soRepPick","soDelivPick","soApprRender"].forEach(function(n){var f=window[n];if(typeof f!=="function"||f.__ig22)return;var w=function(){var r=f.apply(this,arguments);try{if(r&&typeof r.then==="function")r.then(sch,sch);else sch()}catch(e){}return r};w.__ig22=1;try{window[n]=w}catch(e){}});
document.addEventListener("change",function(e){var c=$("content");if(c&&c.contains(e.target))sch()},true);document.addEventListener("input",function(e){var c=$("content");if(c&&c.contains(e.target)&&e.target.id!=="g2ID")sch()},true);
function fast(){try{if(onPage()&&stale()){clearTimeout(T);run()}else sch()}catch(e){sch()}guard()}
var gT=0;function guard(){var c=$("content");if(!c)return;var want=document.documentElement.classList.contains("igmx")&&document.body.classList.contains("page-saleOrder");if(!want||(ROOT&&ROOT.isConnected)){if(c.classList.contains("ig22fail"))c.classList.remove("ig22fail");clearTimeout(gT);gT=0;return}if(!gT)gT=setTimeout(function(){gT=0;if(!(ROOT&&ROOT.isConnected)&&document.body.classList.contains("page-saleOrder"))c.classList.add("ig22fail")},2500)}
function obs(){var c=$("content");if(c&&!c.__ig22o){c.__ig22o=1;new MutationObserver(fast).observe(c,{childList:true})}}
new MutationObserver(function(){obs();fast()}).observe(document.body,{attributes:true,attributeFilter:["class"]});
new MutationObserver(function(){obs();fast()}).observe(document.documentElement,{attributes:true,attributeFilter:["class"]});
igPoll(function(){obs();if(onPage()?stale():!!ROOT)run()},800);
obs();sch();
})();

