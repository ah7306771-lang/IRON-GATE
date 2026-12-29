
(function(){"use strict";
var KEY="igcgW",NAMES=["act","amt","item","date"],DEF={act:300,amt:104,item:150,date:88};
function cur(){var o={};try{o=JSON.parse(localStorage.getItem(KEY)||"{}")||{}}catch(e){}var r={};NAMES.forEach(function(n){var v=+o[n];r[n]=v>=50&&v<=700?v:DEF[n]});return r}
function apply(w){var st=document.documentElement.style;NAMES.forEach(function(n){st.setProperty("--igw-"+n,w[n]+"px")})}
function save(w){try{localStorage.setItem(KEY,JSON.stringify(w))}catch(e){}}
apply(cur());
function bounds(h,w){var r=h.getBoundingClientRect(),x=r.left+14,out=[];x+=w.act+5;out.push(x);x+=5+w.amt+5;out.push(x);x+=5+w.item+5;out.push(x);x+=5+w.date+5;out.push(x);return out}
function hit(h,cx){if(window.innerWidth<901)return -1;var b=bounds(h,cur());for(var i=0;i<b.length;i++)if(Math.abs(cx-b[i])<=5)return i;return -1}
var drag=null;
document.addEventListener("mousemove",function(e){if(drag)return;var h=e.target&&e.target.closest&&e.target.closest(".cgx.cgm .igcg-colh");if(!h)return;h.style.cursor=hit(h,e.clientX)>=0?"col-resize":""},true);
document.addEventListener("pointerdown",function(e){if(e.target&&e.target.closest&&e.target.closest(".cgm-rsz"))return;var h=e.target&&e.target.closest&&e.target.closest(".cgx.cgm .igcg-colh");if(!h||e.button!==0)return;var k=hit(h,e.clientX);if(k<0)return;e.preventDefault();var w=cur();drag={k:k,x:e.clientX,w:w,s:w[NAMES[k]]};document.body.classList.add("igcg-resizing")},true);
document.addEventListener("pointermove",function(e){if(!drag)return;var n=NAMES[drag.k],v=Math.round(Math.max(50,Math.min(700,drag.s+(e.clientX-drag.x))));if(v!==drag.w[n]){drag.w[n]=v;apply(drag.w)}},true);
function end(){if(!drag)return;save(drag.w);drag=null;document.body.classList.remove("igcg-resizing")}
document.addEventListener("pointerup",end,true);document.addEventListener("pointercancel",end,true);
document.addEventListener("dblclick",function(e){if(e.target&&e.target.closest&&e.target.closest(".cgm-rsz"))return;var h=e.target&&e.target.closest&&e.target.closest(".cgx.cgm .igcg-colh");if(!h)return;if(hit(h,e.clientX)<0)return;try{localStorage.removeItem(KEY)}catch(_){}apply(DEF)},true);
})();

/* ===== 36) كشف الحساب: ارتفاع الجدول على قد الشاشة + بحث الحساب أثناء الكتابة ===== */
(function(){
  function fit(scroll){var o=document.getElementById("glAcOut");if(!o)return;if(!o.querySelector("table")){o.style.removeProperty("max-height");return}
    var vh=window.innerHeight,top=o.getBoundingClientRect().top,avail=Math.floor(vh-top-48);
    var h=avail>=320?avail:Math.floor(vh-160);o.style.setProperty("max-height",Math.max(260,h)+"px","important");
    if(avail<320&&scroll){var w=document.getElementById("glAcOutWrap");if(w)try{w.scrollIntoView({block:"start",behavior:"smooth"})}catch(e){w.scrollIntoView()}}}
  window.igAcFit=fit;
  var _tg=window.glAcToggle;
  if(typeof _tg==="function"&&!_tg.__ig36){var w=function(){var r=_tg.apply(this,arguments);try{var c=document.getElementById("glAcFilterCard"),b=document.getElementById("glAcCr");if(b&&c)b.textContent=c.classList.contains("collapsed")?"▲":"▼"}catch(e){}setTimeout(function(){fit(false)},30);return r};w.__ig36=1;window.glAcToggle=w}
  var rt=null;window.addEventListener("resize",function(){clearTimeout(rt);rt=setTimeout(function(){fit(false)},120)});

  /* بحث الحساب: يبحث بالرقم أو بالاسم وانت بتكتب في نفس الخانة */
  function nz(s){return igApNorm(s).toLowerCase().replace(/[أإآٱ]/g,"ا").replace(/ى/g,"ي").replace(/ة/g,"ه").replace(/[ً-ْـ]/g,"")}
  function query(v){v=igApNorm(v);var k=v.search(/\s[—–]\s/);if(k>0)v=v.slice(0,k);return v}
  window.igApPrev=window.igApPrev||{};
  var _html=window.igApHtml;
  if(typeof _html==="function"){window.igApHtml=function(id,code,cfg){window.igApPrev[id]=code||"";return _html.apply(this,arguments)}}
  var _set=window.igApSet;
  if(typeof _set==="function"){window.igApSet=function(id,code){window.igApPrev[id]=igApCode(code);return _set.apply(this,arguments)}}
  window.igApFilter=function(){var id=igApActive;if(!id)return;var q=nz(document.getElementById("igApQ").value),res=document.getElementById("igApRes");
    var cur=igApCode(document.getElementById(id+"_code")?document.getElementById(id+"_code").value:"");var rows=igApList(id),words=q.split(/\s+/).filter(Boolean);
    if(words.length){var st=[],inc=[];rows.forEach(function(a){var c=String(a.code).toLowerCase(),n=nz(a.name),hay=c+" "+n;if(words.length===1&&c.indexOf(words[0])===0)st.push(a);else if(words.every(function(w){return hay.indexOf(w)>=0}))inc.push(a)});rows=st.concat(inc)}
    rows=rows.slice(0,300);igApNav=false;
    res.innerHTML=rows.length?rows.map(function(a,i){return'<button type="button" class="igap-item'+(i===0?" act":"")+(a.code===cur?" sel":"")+'" data-code="'+glEsc(a.code)+'"><b>'+glEsc(a.code)+'</b><span>'+glEsc(a.name)+'</span></button>'}).join(""):'<div class="igap-empty">لا توجد نتائج</div>'};
  window.igApTyped=function(id){igApActive=id;var inp=document.getElementById(id+"_code");if(!inp)return;igApPlace(id);document.getElementById("igApQ").value=query(inp.value);igApFilter()};
  window.igApEnter=function(id,fromPaste){var inp=document.getElementById(id+"_code");if(!inp)return;var raw=query(inp.value),typed=igApCode(raw);
    if(!raw){igApSet(id,"");return}if(typed&&igApFind(id,typed)){igApSet(id,typed);return}
    var pop=document.getElementById("igApPop"),items=[].slice.call(document.querySelectorAll("#igApRes .igap-item"));
    if(pop&&!pop.hidden&&items.length){if(fromPaste){igApSet(id,items.length===1?items[0].dataset.code:typed);return}var act=items.filter(function(x){return x.classList.contains("act")})[0]||items[0];igApSet(id,act.dataset.code);return}
    if(/^\d/.test(raw)){igApSet(id,typed);return}igApSet(id,window.igApPrev[id]||"")};
  window.igApBlur=function(id){setTimeout(function(){var p=document.getElementById("igApPop"),ae=document.activeElement;if(p&&!p.hidden&&igApActive===id&&p.contains(ae))return;
    var inp=document.getElementById(id+"_code");if(!inp)return;var raw=query(inp.value),typed=igApCode(raw);
    if(!raw){igApSet(id,"");return}if(/^\d/.test(raw)||igApFind(id,typed)){igApSet(id,typed);return}
    var items=document.querySelectorAll("#igApRes .igap-item");if(p&&!p.hidden&&items.length===1){igApSet(id,items[0].dataset.code);return}
    igApSet(id,window.igApPrev[id]||"")},150)};
})();

/* igAc34: كشف الحساب — ورقة A4 رأسية، هيدر الشركة والحساب في كل ورقة، الإجمالي مرة واحدة في الآخر */
function glAcCleanDesc(t){t=String(t==null?"":t);var m=/^\s*قيد مستورد\s*[—–-]\s*يومية\s*\d+\s*رقم\s*\d+\s*[—–-]\s*/.exec(t);if(!m)return t;var r=t.slice(m[0].length).trim();return r||t}
function glAcPrintHtml(d,standalone){
var f=d.f,accounts=d.accounts||[],E=glEsc;
var dmy=function(v){return'<bdi dir="ltr">'+glAcDmy(v)+"</bdi>"};
var lg="",co="",dv="";try{lg=glAcLogoSrc()||""}catch(e){}try{co=glCurrentCompanyName()||""}catch(e){}try{dv=glDevBrandHtml()||""}catch(e){}if(!co)co="اسم الشركة";
var sysTxt=f.sysMode==="one"?f.sys:"كل الأنظمة";
var chips=function(o){var h='<span>الفترة: من <b>'+dmy(f.from)+"</b> إلى <b>"+dmy(f.to)+"</b></span><span>العملة: <b>جنيه مصري</b></span><span>النظام: <b>"+E(sysTxt)+"</b></span>";if(f.noCc2)h+="<span><b>بدون مركز تكلفة 2</b></span>";if(o)h+="<span>رصيد أول المدة: <b>"+glNum(Math.abs(o.open))+" "+glAcTy(o.open)+"</b></span>";return h};
var head=function(title,acc,o,n){return'<tr class="rpt-rep"><td colspan="'+n+'"><div class="ash"><div class="lg">'+(lg?'<img src="'+lg+'" alt="">':"")+"<h1>"+E(co)+'</h1></div><div class="mid"><div class="rn">'+title+"</div>"+(acc?'<div class="acn"><span class="cd" dir="ltr">'+E(acc.account_code)+'</span><span class="nm">'+E(acc.account_name)+"</span></div>":"")+'</div><div class="dv">'+dv+'</div></div><div class="chips">'+chips(o)+"</div></td></tr>"};
var vh=function(t){return'<h3 class="vh">'+E(t)+"</h3>"};
var per=" · من "+glAcDmy(f.from)+" إلى "+glAcDmy(f.to);
var body="";
if(!accounts.length){body='<table class="ast"><thead>'+head("كشف حساب لكل الحسابات",null,null,1)+'</thead><tbody><tr><td class="c">لا توجد حركات أو أرصدة في هذه الفلاتر</td></tr></tbody></table>'}
else if(!f.detail){var tD=0,tC=0,tB=0;var rows=accounts.map(function(o){tD+=o.totD;tC+=o.totC;tB+=+o.close||0;return'<tr><td class="c" dir="ltr">'+E(o.a.account_code)+'</td><td class="ds">'+E(o.a.account_name)+'</td><td class="m">'+glNum(Math.abs(o.open))+'</td><td class="ty">'+glAcTy(o.open)+'</td><td class="m red">'+glNum(o.totD)+'</td><td class="m red">'+glNum(o.totC)+'</td><td class="m b">'+glNum(Math.abs(o.close))+'</td><td class="ty">'+glAcTy(o.close)+"</td></tr>"}).join("");
body=vh("كشف حساب لكل الحسابات — إجمالي"+per+" · عدد الحسابات "+accounts.length)+'<table class="ast"><thead>'+head("كشف حساب لكل الحسابات — إجمالي",null,null,8)+'<tr><th class="no">رقم الحساب</th><th>اسم الحساب</th><th class="m">رصيد أول المدة</th><th class="ty">النوع</th><th class="m">مدين</th><th class="m">دائن</th><th class="m">الرصيد</th><th class="ty">النوع</th></tr></thead><tbody>'+rows+'</tbody><tfoot><tr class="tot"><td colspan="4">إجمالي الحركة / الرصيد الختامي</td><td class="m">'+glNum(tD)+'</td><td class="m">'+glNum(tC)+'</td><td class="m">'+glNum(Math.abs(tB))+'</td><td class="ty">'+glAcTy(tB)+"</td></tr></tfoot></table>"}
else{var lead=2+(f.showDesc?1:0)+(f.ccDetail?2:0),n=lead+4;
var th='<tr><th class="no">رقم القيد</th><th class="dt">التاريخ</th>'+(f.showDesc?"<th>البيان</th>":"")+(f.ccDetail?'<th class="no">رقم المركز</th><th>اسم المركز</th>':"")+'<th class="m">مدين</th><th class="m">دائن</th><th class="m">الرصيد</th><th class="ty">النوع</th></tr>';
body=accounts.map(function(o){var rows=o.rows.map(function(r){return'<tr><td class="c" dir="ltr">'+E(r.no)+'</td><td class="c dt">'+dmy(r.date)+"</td>"+(f.showDesc?'<td class="ds">'+E(r.desc)+"</td>":"")+(f.ccDetail?'<td class="c" dir="ltr">'+E(r.ccCode)+'</td><td class="ds">'+E(r.ccName)+"</td>":"")+'<td class="m red">'+glNum(r.debit)+'</td><td class="m red">'+glNum(r.credit)+'</td><td class="m b">'+glNum(Math.abs(r.bal))+'</td><td class="ty">'+glAcTy(r.bal)+"</td></tr>"}).join("");
return'<section class="acs'+(f.pagePer?" pb":"")+'">'+vh("كشف حساب "+o.a.account_code+" — "+o.a.account_name+per+" · رصيد أول المدة "+glNum(Math.abs(o.open))+" "+glAcTy(o.open))+'<table class="ast"><thead>'+head("كشف حساب",o.a,o,n)+th+'</thead><tbody><tr class="open"><td colspan="'+lead+'">رصيد أول المدة حتى '+dmy(glAcPrevDay(f.from))+'</td><td class="m"></td><td class="m"></td><td class="m b">'+glNum(Math.abs(o.open))+'</td><td class="ty">'+glAcTy(o.open)+"</td></tr>"+rows+'</tbody><tfoot><tr class="tot"><td colspan="'+lead+'">إجمالي الحركة / الرصيد الختامي</td><td class="m">'+glNum(o.totD)+'</td><td class="m">'+glNum(o.totC)+'</td><td class="m">'+glNum(Math.abs(o.close))+'</td><td class="ty">'+glAcTy(o.close)+"</td></tr></tfoot></table></section>"}).join("")}
var today=(new Date).toLocaleDateString("en-GB");
var css='@page{size:A4 portrait;margin:8mm 7mm 11mm;@bottom-center{content:"صفحة " counter(page) " من " counter(pages);font:800 10.5px Tahoma,Arial,sans-serif;color:#000}}'
+"*{box-sizing:border-box}html,body{margin:0;padding:0}body{font-family:Cairo,CairoEmb,Tahoma,Arial,sans-serif;color:#000;direction:rtl;font-size:10px;background:#fff;-webkit-print-color-adjust:exact;print-color-adjust:exact}"
+"@media screen{body{background:#e5e9f0}.pg{width:210mm;min-height:297mm;margin:14px auto;background:#fff;padding:8mm 7mm 11mm;box-shadow:0 2px 14px rgba(0,0,0,.18)}}@media print{.pg{width:auto;min-height:0;margin:0;padding:0;box-shadow:none}}"
+".vh{display:none}table.ast{width:100%;border-collapse:collapse;table-layout:auto;margin:0 0 12px}.ast thead{display:table-header-group}.ast tfoot{display:table-row-group}.ast tr{break-inside:avoid;page-break-inside:avoid}"
+".ast tr.rpt-rep>td{border:0;padding:0 0 5px;background:#fff;text-align:right}"
+".ash{display:grid;grid-template-columns:1fr auto 1fr;align-items:center;gap:8px;padding:0 2px 5px;border-bottom:2.5px solid #000}.ash .lg{display:flex;align-items:center;gap:7px}.ash .lg img{height:42px;width:auto;max-width:95px;object-fit:contain}.ash h1{margin:0;font-size:13px;font-weight:900;color:#0f2a52;line-height:1.25}"
+".ash .mid{text-align:center}.ash .rn{font-size:16px;font-weight:900;color:#0f2a52}.ash .acn{margin-top:4px;font-size:13.5px;font-weight:900;display:flex;gap:7px;justify-content:center;align-items:center;white-space:nowrap}.ash .acn .cd{border:1.5px solid #000;border-radius:4px;padding:0 6px;font-family:Tahoma,Arial,sans-serif;font-size:12px}"
+".ash .dv{display:flex;justify-content:flex-end}.ash .dv .dev{display:flex;flex-direction:column;align-items:center;gap:2px;direction:ltr;font-size:7px;letter-spacing:.5px;color:#475569;font-weight:700}.ash .dv .dev img{height:24px;width:auto;max-width:90px;object-fit:contain}.ash .dv .dev .hm{color:#0f2a52;font-weight:900}"
+".chips{display:flex;flex-wrap:wrap;justify-content:center;gap:3px 14px;padding:5px 2px 0;font-size:9.5px}.chips b{font-weight:900}"
+".ast th{background:#d9d9d9;color:#000;border:1px solid #000;padding:4px;font-size:10px;font-weight:900;white-space:nowrap;text-align:center}.ast th.no{width:15mm}.ast th.dt{width:20mm}.ast th.m{width:24mm}.ast th.ty{width:11mm}"
+".ast td{border:1px solid #555;padding:3px 4px;font-size:10px;font-weight:700;vertical-align:middle}.ast td.c{text-align:center;white-space:nowrap}.ast td.dt bdi{unicode-bidi:isolate}.ast td.ds{text-align:right;white-space:normal;word-break:break-word;line-height:1.35}"
+".ast td.m{text-align:center;white-space:nowrap;direction:ltr;font-variant-numeric:tabular-nums}.ast td.red{color:#8b0000}.ast td.b{font-weight:900}.ast td.ty{text-align:center;white-space:nowrap}"
+".ast tr.open td{background:#f0f0f0;font-weight:900}.ast tr.tot td{background:#e6e6e6;font-weight:900;border:1.5px solid #000;border-top:2.5px solid #000}"
+".acs.pb{break-after:page;page-break-after:always}.acs.pb:last-child{break-after:auto;page-break-after:auto}.foot{margin-top:6px;padding-top:4px;border-top:1px solid #777;text-align:center;font-size:8.5px;color:#333}";
return'<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><title>كشف حساب</title><style>'+css+'</style></head><body data-pdf-portrait="1" data-cell-wrap="1"><div class="pg">'+body+'<div class="foot">طُبع بتاريخ <bdi dir="ltr">'+today+"</bdi> · "+E(co)+"</div></div></body></html>"}

/* ===== 37) الإدخال بالصوت في شاشة البنك (التحصيل والمدفوع) — مسودة فقط، لا حفظ ولا ترحيل ===== */
(function(){
  if(window.__igVx)return;window.__igVx=1;
  var MIC='<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="2.5" width="6" height="12" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3.5M8.5 21.5h7"/></svg>';

  /* ---------- تطبيع النص العربي ---------- */
  function dig(s){return String(s==null?"":s).replace(/[٠-٩]/g,function(d){return String(d.charCodeAt(0)-1632)}).replace(/[۰-۹]/g,function(d){return String(d.charCodeAt(0)-1776)})}
  function nz(s){return dig(s).toLowerCase().replace(/[أإآٱ]/g,"ا").replace(/ى/g,"ي").replace(/ة/g,"ه").replace(/ؤ/g,"و").replace(/ئ/g,"ي").replace(/[\u064B-\u0652\u0640]/g,"").replace(/(\d)[,٬](?=\d{3}\b)/g,"$1").replace(/[،,؛;:!؟?"'()\[\]{}\-–—_\/\\|]+/g," ").replace(/\s+/g," ").trim()}
  function toks(s){return nz(s).split(" ").filter(Boolean)}

  /* ---------- الأرقام بالكلام ---------- */
  var NUM={"واحد":1,"واحده":1,"اتنين":2,"اثنين":2,"اثنان":2,"تلاته":3,"ثلاثه":3,"تلات":3,"ثلاث":3,"اربعه":4,"اربع":4,"خمسه":5,"خمس":5,"سته":6,"ست":6,"سبعه":7,"سبع":7,"تمانيه":8,"تلت":3,"ثمانيه":8,"تمن":8,"ثمان":8,"تسعه":9,"تسع":9,"عشره":10,"عشر":10,"حداشر":11,"احدعشر":11,"اتناشر":12,"اثناعشر":12,"تلتاشر":13,"اربعتاشر":14,"خمستاشر":15,"ستاشر":16,"سبعتاشر":17,"تمنتاشر":18,"تسعتاشر":19,"عشرين":20,"تلاتين":30,"ثلاثين":30,"اربعين":40,"خمسين":50,"ستين":60,"سبعين":70,"تمانين":80,"ثمانين":80,"تسعين":90,"ميه":100,"مايه":100,"مائه":100,"ميت":100,"ميتين":200,"مائتين":200,"تلتميه":300,"تلاتميه":300,"ثلاثمائه":300,"ربعميه":400,"اربعميه":400,"اربعمائه":400,"خمسميه":500,"خمسمائه":500,"ستميه":600,"ستمائه":600,"سبعميه":700,"سبعمائه":700,"تمنميه":800,"ثمانمائه":800,"تسعميه":900,"تسعمائه":900};
  var MUL={"الف":1e3,"الاف":1e3,"الوف":1e3,"تلاف":1e3,"تالاف":1e3,"مليون":1e6,"ملايين":1e6,"مليار":1e9};
  var FIX={"الفين":2e3,"مليونين":2e6};
  function numTok(t){if(/^\d+(\.\d+)?$/.test(t))return{n:+t};var u=t.replace(/^و(?=.)/,"");if(NUM[t]!=null)return{n:NUM[t]};if(MUL[t])return{m:MUL[t]};if(FIX[t])return{f:FIX[t]};if(t!==u&&(NUM[u]!=null||MUL[u]||FIX[u]||/^\d+(\.\d+)?$/.test(u)))return numTok(u);if(t==="نص"||t==="ونص"||t==="النص")return{h:.5};if(t==="ربع"||t==="وربع")return{h:.25};return null}
  /* أول عبارة رقمية في قائمة كلمات: {value,start,end} */
  function findAmount(ts,from){from=from||0;for(var i=from;i<ts.length;i++){var a=numTok(ts[i]);if(!a||a.h)continue;var total=0,cur=0,last=1,j=i;for(;j<ts.length;j++){var t=ts[j],x=numTok(t);if(!x){if(t==="و"&&j+1<ts.length&&numTok(ts[j+1]))continue;break}if(x.n!=null)cur+=x.n;else if(x.m){total+=(cur||1)*x.m;cur=0;last=x.m}else if(x.f){total+=x.f;cur=0;last=x.f/2}else if(x.h){if(last>1)total+=last*x.h;else cur+=x.h}}total+=cur;if(total>0)return{value:Math.round(total*100)/100,start:i,end:j};i=j}return null}

  /* ---------- مطابقة الأسماء ---------- */
  var HON={"م":1,"مهندس":1,"المهندس":1,"استاذ":1,"الاستاذ":1,"حاج":1,"الحاج":1,"دكتور":1,"الدكتور":1,"د":1,"شركه":1,"الشركه":1,"مؤسسه":1,"موسسه":1,"السيد":1,"سيد":1};
  function tokHit(t,hay){if(hay.indexOf(t)>=0)return true;var v=[t.replace(/^و/,""),t.replace(/^ال/,""),t.replace(/^لل/,"ال"),t.replace(/^ل/,""),t.replace(/^ب/,""),t.replace(/^وال/,"ال")];for(var k=0;k<v.length;k++)if(v[k]&&v[k]!==t&&v[k].length>=2&&hay.indexOf(v[k])>=0)return true;return false}
  function score(qt,cand){var hay=" "+nz(cand)+" ",den=0,hit=0;var hb=0;qt.forEach(function(t){var h=tokHit(t,hay);if(HON[t]){if(h)hb=.1;return}den++;if(h)hit++});if(!den)return 0;var s=hit/den+hb;var q=qt.filter(function(t){return!HON[t]}).join(" ");if(q&&hay.indexOf(" "+q+" ")>=0)s+=.25;return s}
  /* list: [{key,label,text}] → {pick}|{cands}|null */
  function cn(t){var v=t.replace(/^(وال|بال|لل|ال)/,"");return v.length>=2?v:t}
  function core(s){return toks(s).filter(function(t){return!HON[t]&&/[\u0621-\u064Aa-z]/.test(t)&&!/^\d+$/.test(t)}).map(cn)}
  function match(qt,list,min){qt=(qt||[]).filter(function(t){return t.length>=2||/^\d+$/.test(t)});if(!qt.length||!list||!list.length)return null;
    var qc=qt.filter(function(t){return!HON[t]}).map(cn),qk=qc.slice().sort().join(" ");
    if(qk){var ex=list.filter(function(o){var c=core(o.text);return c.length&&c.slice().sort().join(" ")===qk});if(ex.length===1)return{pick:ex[0],score:2,exact:true};if(ex.length>1)return{cands:ex.slice(0,6),score:2,exact:true}}
    var best=0,res=[];list.forEach(function(o){var s=score(qt,o.text);if(s>best+1e-9){best=s;res=[o]}else if(Math.abs(s-best)<1e-9&&s>0)res.push(o)});if(best<(min||.6))return null;
    if(res.length>1){var sub=res.filter(function(o){var c=core(o.text);return c.length&&c.every(function(t){return qc.indexOf(t)>=0})});if(sub.length===1)return{pick:sub[0],score:best};
      res.sort(function(a,b){var ca=core(a.text).length,cb=core(b.text).length;return ca-cb||String(a.label||a.text).length-String(b.label||b.text).length})}
    return res.length===1?{pick:res[0],score:best}:{cands:res.slice(0,6),score:best}}


  /* ---------- قراءة الجملة ---------- */
  var STOP={"من":1,"ل":1,"لـ":1,"الي":1,"الى":1,"علي":1,"على":1,"عن":1,"في":1,"ف":1,"مدفوع":1,"مدفوعه":1,"مدفوعات":1,"دفعه":1,"دفع":1,"دفعت":1,"ادفع":1,"سداد":1,"سدد":1,"تحصيل":1,"تحصيله":1,"محصل":1,"حصلت":1,"استلام":1,"استلمت":1,"قبض":1,"مقبوض":1,"جنيه":1,"جنيها":1,"ج":1,"مصري":1,"بمبلغ":1,"مبلغ":1,"قيمه":1,"بقيمه":1,"و":1,"تحويل":1,"بتحويل":1,"نقدي":1,"نقدا":1,"كاش":1,"شيك":1,"بشيك":1,"رقم":1,"النهارده":1,"النهاردا":1,"اليوم":1,"امبارح":1,"امس":1,"يا":1,"خلاص":1,"تمام":1,"حط":1,"اعمل":1,"سجل":1};
  var KIND=[["sup",/^(ل|لل|ال|و)?(مورد|موردين)$/],["cus",/^(ل|لل|ال|و)?(عميل|عملاء)$/],["cust",/^(ل|لل|ال|و)?(عهده|عهد)$/],["adv",/^(ل|لل|ال|و)?(سلفه|سلف)$/],["acc",/^(ل|لل|ال|و|ب)?(حساب|حسابات|مصروف|مصروفات|مصاريف|ايراد|ايرادات)$/]];
  function kindOf(t){for(var k=0;k<KIND.length;k++)if(KIND[k][1].test(t))return KIND[k][0];return null}

  function parse(raw,ctx){
    var out={raw:raw,dir:ctx.dir,kind:null,amount:null,notes:"",date:null,method:null,chequeNo:"",bank:null,bankQ:"",party:null,partyQ:"",custody:null,lines:[],expItem:null,unknown:[]};
    var text=dig(raw);
    /* الشرح: كل اللي بعد كلمة شرح/بيان/ملاحظة */
    var mN=text.match(/(?:^|\s)(?:و\s*)?(?:ال)?(?:شرح|بيان|ملاحظ[ةه]|ملاحظات|وصف)\s*[:：]?\s+([\s\S]+)$/);
    if(mN){out.notes=mN[1].trim();text=text.slice(0,mN.index)}
    var ts=toks(text);
    /* التاريخ */
    for(var i=0;i<ts.length;i++){if(ts[i]==="امبارح"||ts[i]==="امس"){out.date=-1}else if(ts[i]==="النهارده"||ts[i]==="النهاردا"||ts[i]==="اليوم"){if(out.date==null)out.date=0}}
    /* شيك ورقمه */
    for(i=0;i<ts.length;i++){if(/^(ب)?شيك$/.test(ts[i])){out.method="bank";var j=i+1;if(ts[j]==="رقم")j++;if(j<ts.length&&/^\d{3,}$/.test(ts[j])){out.chequeNo=ts[j];ts.splice(i,j-i+1);i--}}else if(/^(ب)?تحويل$/.test(ts[i])&&!out.method){out.method="transfer"}else if(/^(نقدي|نقدا|كاش)$/.test(ts[i])&&!out.method){out.method="cash"}}
    /* البنك */
    for(i=0;i<ts.length;i++){if(/^(ب|علي|ع|من|ل)?(ال)?بنك$/.test(ts[i])){var bestB=null,bestN=0;for(var n=3;n>=1;n--){var q=[];for(var k=i+1;k<=i+n&&k<ts.length;k++){if(numTok(ts[k])||kindOf(ts[k])||STOP[ts[k]])break;q.push(ts[k])}if(q.length!==n)continue;var mb=match(q,ctx.banks,.5);if(!mb||(bestB&&bestB.exact))continue;if(mb.exact||!bestB||(mb.pick&&!bestB.pick)){bestB=mb;bestN=n}}
        var qq=[];for(k=i+1;k<=i+3&&k<ts.length;k++){if(numTok(ts[k])||kindOf(ts[k])||STOP[ts[k]])break;qq.push(ts[k])}
        out.bankQ=qq.slice(0,bestN||qq.length).join(" ")||"";out.bank=bestB||{miss:true};var cut=1+(bestN||qq.length);if(i>0&&STOP[ts[i-1]]){ts.splice(i-1,cut+1)}else ts.splice(i,cut);break}}
    /* النوع */
    var kinds={};ts.forEach(function(t){var k=kindOf(t);if(k)kinds[k]=1});
    if(ctx.dir==="in")delete kinds.cust,delete kinds.adv;
    if(kinds.cust)out.kind="cust";else if(kinds.adv)out.kind="adv";else if(kinds.sup)out.kind=ctx.dir==="out"?"sup":"party";else if(kinds.cus)out.kind=ctx.dir==="in"?"cus":"party";else if(kinds.acc)out.kind="acc";
    if(out.kind==="party")out.kind=ctx.dir==="in"?"cus":"sup";
    function clean(arr){return arr.filter(function(t){return!STOP[t]&&!kindOf(t)&&!numTok(t)})}
    if(out.kind==="acc"){
      /* كل "حساب" بيبدأ سطر: اسم الحساب + مبلغه */
      var segs=[],cur=null;ts.forEach(function(t){var k=kindOf(t);if(k==="acc"){cur={t:[]};segs.push(cur);return}if(cur)cur.t.push(t);else (out._pre=out._pre||[]).push(t)});
      segs.forEach(function(sg){var a=findAmount(sg.t);var nameT=sg.t.slice();if(a)nameT.splice(a.start,a.end-a.start);nameT=clean(nameT);if(!nameT.length&&!a)return;var m=match(nameT,ctx.accounts,.6);out.lines.push({q:nameT.join(" "),amount:a?a.value:null,acc:m||{miss:true}})});
      var pa=out._pre?findAmount(out._pre):null;var sum=out.lines.reduce(function(s,l){return s+(+l.amount||0)},0);
      out.amount=sum>0?Math.round(sum*100)/100:(pa?pa.value:null);
      if(out.lines.length===1&&out.lines[0].amount==null&&out.amount)out.lines[0].amount=out.amount;
    }else{
      var a=findAmount(ts);if(a){out.amount=a.value;ts.splice(a.start,a.end-a.start)}
      var nameT=clean(ts);out.partyQ=nameT.join(" ");
      if(!out.kind){/* مفيش كلمة نوع: نجرب الطرف الافتراضي ثم العهدة ثم الحسابات */
        var mp=match(nameT,ctx.parties,.6),mc=ctx.dir==="out"?match(nameT,ctx.custody,.6):null;
        var nIsCust=/(^|\s)(ال)?عهد(ه|ة)?(\s|$)/.test(nz(out.notes));
        if(mc&&(!mp||mc.score>mp.score+1e-9||(Math.abs(mc.score-mp.score)<1e-9&&nIsCust))){out.kind="cust";out.custody=mc}
        else if(mp){out.kind=ctx.dir==="in"?"cus":"sup";out.party=mp}
        if(!out.kind){var ma=match(nameT,ctx.accounts,.75);if(ma&&ma.pick){out.kind="acc";out.lines.push({q:out.partyQ,amount:out.amount,acc:ma})}}
        if(!out.kind){out.kind=ctx.dir==="in"?"cus":"sup";out.party=nameT.length?{miss:true}:null}
      }else if(out.kind==="cust"){out.custody=match(nameT,ctx.custody,.6)||(nameT.length?{miss:true}:null)}
      else if(out.kind==="cus"||out.kind==="sup"){out.party=match(nameT,ctx.parties,.6)||(nameT.length?{miss:true}:null)}
    }
    /* بند المصروف: "بند ..." جوه الشرح أو الكلام */
    var mi=nz(raw).match(/(?:^|\s)بند\s+(.+?)(?=\s+(?:شرح|بيان|من|علي|على|ب|بنك)\s|$)/);
    if(mi&&ctx.expItems&&ctx.expItems.length){out.expItem=match(toks(mi[1]),ctx.expItems,.6)||{miss:true,q:mi[1]}}
    delete out._pre;return out}
  window.igVxParse=parse;window.igVxAmount=function(s){var a=findAmount(toks(s));return a?a.value:null};

  /* ---------- قوائم الشاشة ---------- */
  function ctxNow(){var dir=window.__txDir==="out"?"out":"in";var P=[];try{P=(dir==="in"?partyNames(state.customers):partyNames(state.suppliers))||[]}catch(e){}
    var banks=[];try{var sel=document.getElementById("tx_bank");if(sel)[].forEach.call(sel.options,function(o){if(o.value)banks.push({key:o.value,label:o.textContent.trim(),text:o.textContent.replace(/بنك|البنك/g," ")})})}catch(e){}
    var accs=[];try{var L=typeof glPostingLeafAccounts==="function"?glPostingLeafAccounts():[];L.forEach(function(a){accs.push({key:String(a.id),label:String(a.account_code||"")+" — "+String(a.account_name||""),text:String(a.account_name||"")+" "+String(a.account_code||""),a:a})})}catch(e){}
    var cust=[];try{var cs=document.getElementById("tx_custSel");var ca=(typeof custodyCache!=="undefined"&&custodyCache.accounts)||[];ca.filter(function(a){return a&&a.is_active!==false}).forEach(function(a){cust.push({key:String(a.code),label:String(a.code||"")+" — "+String(a.owner_name||a.name||""),text:String(a.owner_name||"")+" "+String(a.name||"")+" "+String(a.code||"")})});if(!cust.length&&cs)[].forEach.call(cs.options,function(o){if(o.value)cust.push({key:o.value,label:o.textContent.replace("💼","").trim(),text:o.textContent})})}catch(e){}
    var ei=[];try{var es=document.getElementById("tx_expItem");if(es)[].forEach.call(es.options,function(o){if(o.value)ei.push({key:o.value,label:o.textContent.trim(),text:o.textContent})})}catch(e){}
    return{dir:dir,parties:P.map(function(n){return{key:n,label:n,text:n}}),banks:banks,accounts:accs,custody:cust,expItems:ei}}

  /* ---------- تعبئة الفورم ---------- */
  function $(id){return document.getElementById(id)}
  function sleep(ms){return new Promise(function(r){setTimeout(r,ms)})}
  function fire(el,ev){try{el.dispatchEvent(new Event(ev,{bubbles:true}))}catch(e){}}
  function miss(id,on){var e=$(id);if(!e)return;var w=e.closest(".fld")||e;w.classList.toggle("ig-vx-miss",!!on)}
  function clickKind(k){var sel=$("tx_kindSel");if(sel&&[].some.call(sel.options,function(o){return o.value===k})){if(sel.value!==k||window.__txKind!==k){sel.value=k;try{txKindChanged(k)}catch(e){}}return true}var b=document.querySelector('.tx-kind-btn[data-kind="'+k+'"]');if(b&&!b.classList.contains("on"))b.click();return!!b}
  function setParty(name){var s=$("tx_party");if(!s)return false;s.value=name;if(s.value!==name)return false;var si=$("tx_party_search");if(si)si.value=name;fire(s,"change");miss("tx_party",false);return true}
  function setBank(code){var m=$("tx_method");if(m&&!m.value){m.value="transfer";fire(m,"change")}var b=$("tx_bank");if(!b)return false;b.value=code;fire(b,"change");miss("tx_bank",false);return b.value===code}
  function setCust(code){var c=$("tx_custSel");if(!c)return false;try{if(c.options.length<2&&window.igFillCustSel)igFillCustSel()}catch(e){}c.value=code;fire(c,"change");miss("tx_custSel",false);return c.value===code}
  function setLineAcc(i,o){try{txGlSync()}catch(e){}var d=window.txGlDraft||[];if(!d[i])return;d[i].accountId=o.a?o.a.id:o.key;d[i].accountCode=o.a?o.a.account_code:"";d[i].accountName=o.a?o.a.account_name:o.label;try{txGlRender();txGlTotal()}catch(e){}var r=document.querySelector('#txGlRows tr[data-i="'+i+'"]');if(r)r.classList.remove("ig-vx-miss")}
  function setExp(id){/* بند المصروف بيتحط في سطور الحسابات بس، مش في رأس الحركة */var L=window.__igVxExpLines||[];if(!L.length)return false;try{txGlSync()}catch(e){}var d=window.txGlDraft||[];L.forEach(function(i){if(d[i])d[i].expenseItemId=id});try{txGlRender();txGlTotal()}catch(e){}L.forEach(function(i){var s=document.getElementById("txgl"+i+"_ei");if(s&&s.value!==id){s.value=id;fire(s,"change")}});return true}
  window.igVxPick=function(kind,i,key){var P=window.__igVxLast;if(!P)return;var o=null,src=kind==="party"?P.ctx.parties:kind==="bank"?P.ctx.banks:kind==="cust"?P.ctx.custody:kind==="exp"?P.ctx.expItems:P.ctx.accounts;src.forEach(function(x){if(x.key===key)o=x});if(!o)return;
    if(kind==="party")setParty(o.key);else if(kind==="bank")setBank(o.key);else if(kind==="cust")setCust(o.key);else if(kind==="exp")setExp(o.key);else setLineAcc(+i,o);
    var box=document.querySelector('[data-vxc="'+kind+(kind==="line"?i:"")+'"]');if(box){box.className="ig-vx-chip ok";box.innerHTML="✓ "+escapeHtml(o.label)}};

  async function fill(p,ctx){var notes=[],chips=[];var dirIn=ctx.dir==="in";window.__igVxExpLines=[];
    function chip(id,label,m,q){if(!m)return;if(m.pick){chips.push('<span class="ig-vx-chip ok">✓ '+escapeHtml(label)+": "+escapeHtml(m.pick.label)+"</span>");return}
      if(m.cands){chips.push('<span class="ig-vx-chip warn" data-vxc="'+id+'">⚠ '+escapeHtml(label)+" «"+escapeHtml(q||"")+"» أكتر من اختيار: "+m.cands.map(function(c){return'<button type="button" onclick="igVxPick(\''+id.replace(/\d+$/,"")+"',"+(id.match(/\d+$/)||[0])[0]+",'"+escapeAttr(c.key).replace(/'/g,"\\'")+"')\">"+escapeHtml(c.label)+"</button>"}).join("")+"</span>");return}
      chips.push('<span class="ig-vx-chip bad">✗ '+escapeHtml(label)+" «"+escapeHtml(q||"")+"» مش موجود — اختاره بإيدك</span>")}
    /* النوع */
    if(p.kind==="acc"){clickKind("gl");await sleep(80);var t=document.querySelector('.tx-tgt-btn[data-target="accounts"]');if(t&&!t.classList.contains("on"))t.click();await sleep(60)}
    else if(p.kind==="cust"){if(!clickKind("cust"))notes.push("تحويل العهدة مش متاح هنا");await sleep(250)}
    else if(p.kind==="adv"){clickKind("adv");chips.push('<span class="ig-vx-chip warn">⚠ السلف بتتملى بإيدك من التابة اللي اتفتحت</span>');return chips}
    else{clickKind("party");await sleep(60)}
    /* البنك ونوع الدفع */
    var m=$("tx_method");
    if(p.method&&m&&[].some.call(m.options,function(o){return o.value===p.method&&!o.disabled})){m.value=p.method;fire(m,"change");await sleep(30)}
    else if(m&&!m.value&&typeof txIsBank==="function"&&txIsBank()){var ok=[].filter.call(m.options,function(o){return o.value==="transfer"&&!o.disabled});if(ok.length){m.value="transfer";fire(m,"change");await sleep(30)}}
    if(p.chequeNo&&$("tx_refNo"))$("tx_refNo").value=p.chequeNo;
    if(p.bank){if(p.bank.pick)setBank(p.bank.pick.key);else miss("tx_bank",true);chip("bank","البنك",p.bank,p.bankQ)}
    /* الطرف */
    if(p.kind==="cus"||p.kind==="sup"){if(p.party&&p.party.pick)setParty(p.party.pick.key);else if(p.party)miss("tx_party",true);chip("party",dirIn?"العميل":"المورد",p.party,p.partyQ);if(!p.party)chips.push('<span class="ig-vx-chip bad">✗ مسمعتش اسم '+(dirIn?"العميل":"المورد")+"</span>")}
    if(p.kind==="cust"){if(p.custody&&p.custody.pick)setCust(p.custody.pick.key);else miss("tx_custSel",true);chip("cust","العهدة",p.custody,p.partyQ);if(!p.custody)chips.push('<span class="ig-vx-chip bad">✗ مسمعتش اسم العهدة</span>')}
    /* المبلغ */
    var a=$("tx_amount");if(a&&p.amount){a.value=p.amount;fire(a,"input");miss("tx_amount",false)}else if(a&&!p.amount){miss("tx_amount",true);chips.push('<span class="ig-vx-chip bad">✗ مسمعتش المبلغ</span>')}
    if(p.amount)chips.push('<span class="ig-vx-chip ok">✓ المبلغ: '+fmtN(p.amount)+"</span>");
    /* سطور الحسابات */
    if(p.kind==="acc"&&p.lines.length){try{txGlSync()}catch(e){}var d=(window.txGlDraft||[]).filter(function(r){return r&&(r.accountId||+r.amount)});
      p.lines.forEach(function(l){var o=l.acc&&l.acc.pick;d.push({accountId:o?o.a.id:"",accountCode:o?o.a.account_code:"",accountName:o?o.a.account_name:"",desc:p.notes||"",amount:l.amount!=null?String(l.amount):"",budgetKey:"",expenseItemId:""})});
      window.txGlDraft=d;try{txGlRender();txGlTotal()}catch(e){}
      var base=d.length-p.lines.length;window.__igVxExpLines=p.lines.map(function(_,k){return base+k});p.lines.forEach(function(l,k){var i=base+k;chip("line"+i,"سطر "+(i+1),l.acc,l.q);if(!(l.acc&&l.acc.pick)){var r=document.querySelector('#txGlRows tr[data-i="'+i+'"]');if(r)r.classList.add("ig-vx-miss")}if(l.amount==null)chips.push('<span class="ig-vx-chip bad">✗ سطر '+(i+1)+": مسمعتش المبلغ</span>")})}
    /* التاريخ والشرح والبند */
    if(p.date!=null&&$("tx_date")){var dt=new Date;dt.setDate(dt.getDate()+p.date);var y=dt.getFullYear(),mo=String(dt.getMonth()+1).padStart(2,"0"),da=String(dt.getDate()).padStart(2,"0");$("tx_date").value=y+"-"+mo+"-"+da;fire($("tx_date"),"change")}
    if(p.notes&&$("tx_notes")){$("tx_notes").value=p.notes;fire($("tx_notes"),"input");chips.push('<span class="ig-vx-chip ok">✓ الشرح</span>')}
    if(p.expItem){if(window.__igVxExpLines&&window.__igVxExpLines.length){if(p.expItem.pick)setExp(p.expItem.pick.key);chip("exp","بند المصروف (في السطور)",p.expItem,p.expItem.q)}else chips.push('<span class="ig-vx-chip warn">⚠ بند المصروف بيتحط في سطور الحسابات بس. اختار نوع «حسابات» وحطه في السطر</span>')}
    return chips}
  function fmtN(n){try{return Number(n).toLocaleString("en-US",{minimumFractionDigits:2,maximumFractionDigits:2})}catch(e){return String(n)}}

  /* ---------- الميكروفون ---------- */
  var rec=null,busy=false;
  function panel(){var mb=document.querySelector("#modalBackdrop .mbody");if(!mb)return null;var p=$("igVxPanel");if(!p){p=document.createElement("div");p.id="igVxPanel";p.className="ig-vx-panel";mb.insertBefore(p,mb.firstChild)}return p}
  function setBtn(on){document.querySelectorAll(".ig-vx-btn").forEach(function(b){b.classList.toggle("on",!!on);b.title=on?"بيسمع… اضغط للإيقاف":"إدخال بالصوت"})}
  function say(html){var p=panel();if(p){p.innerHTML=html;p.style.display=""}}
  window.igVxStart=function(){
    var SR=window.SpeechRecognition||window.webkitSpeechRecognition;
    if(!SR){toast("الإدخال بالصوت شغال على Chrome أو Edge بس","err");return}
    if(busy&&window.__igVxStop){window.__igVxStop();return}
    if(!$("tx_amount")){toast("افتح تحصيل أو دفعة الأول","err");return}
    var finalTxt="",sessTxt="",interim="",heard=false,userStop=false,done=false,fatal=false,restarts=0,silT=null,capT=null,fbT=null,started=Date.now();
    var hint=window.__txDir==="out"?"مدفوع لمورد … 50 ألف على بنك مصر شرح …":"من العميل … 50 ألف على بنك مصر شرح …";
    function all(){return (finalTxt+" "+sessTxt+" "+interim).replace(/\s+/g," ").trim()}
    function live(){var t=all();say('<div class="ig-vx-ctl"><span class="ig-vx-dot"></span><b>بيسمع…</b><span class="ig-vx-sub">كمّل كلامك براحتك، هيقف لوحده لما تسكت</span><button type="button" class="ig-vx-stop" onclick="window.__igVxStop&&window.__igVxStop()">✓ خلصت</button></div><div class="ig-vx-live">🎙 '+(t?escapeHtml(t):'قول مثلاً: <i>'+hint+"</i>")+"</div>")}
    function arm(){clearTimeout(silT);silT=setTimeout(function(){stop()},heard?4000:10000)}
    function commit(){var t=(sessTxt+" "+interim).trim();if(t)finalTxt=(finalTxt+" "+t).trim();sessTxt="";interim=""}
    function stop(){if(done)return;userStop=true;clearTimeout(silT);try{rec&&rec.stop()}catch(e){}clearTimeout(fbT);fbT=setTimeout(function(){finish()},1500)}
    window.__igVxStop=stop;
    function mk(){var r;try{r=new SR}catch(e){return null}
      r.lang="ar-EG";r.interimResults=true;r.continuous=true;r.maxAlternatives=1;
      r.onresult=function(ev){var parts=[],it="";for(var i=0;i<ev.results.length;i++){var x=ev.results[i],t=String(x[0]&&x[0].transcript||"").trim();if(!t)continue;if(x.isFinal){var pv=parts[parts.length-1];if(pv&&t.indexOf(pv)===0)parts[parts.length-1]=t;else if(pv&&pv.indexOf(t)===0){}else parts.push(t)}else it+=(it?" ":"")+t}
        sessTxt=parts.join(" ");interim=it;if((sessTxt+interim).trim())heard=true;live();arm()};
      r.onerror=function(ev){var e=ev&&ev.error;if(e==="no-speech"||e==="aborted")return;fatal=true;var m=e==="not-allowed"||e==="service-not-allowed"?"المتصفح مانع الميكروفون. اسمح له من علامة القفل جنب العنوان وجرب تاني":e==="network"?"الإدخال بالصوت محتاج إنترنت":e==="audio-capture"?"مفيش ميكروفون متوصل":"الميكروفون وقف: "+e;window.__igVxErr=m};
      r.onend=function(){commit();if(done)return;if(!userStop&&!fatal&&restarts<30&&Date.now()-started<60000&&$("tx_amount")){restarts++;var n=mk();if(n){rec=n;try{n.start();return}catch(e){}}}finish()};
      return r}
    async function finish(){if(done)return;done=true;clearTimeout(silT);clearTimeout(capT);clearTimeout(fbT);commit();busy=false;rec=null;window.__igVxStop=null;setBtn(false);
      if(!$("tx_amount"))return;
      if(!finalTxt){say('<div class="ig-vx-chip bad">'+escapeHtml(window.__igVxErr||"مسمعتش حاجة، اضغط الميكروفون وجرب تاني")+"</div>");window.__igVxErr=null;return}
      window.__igVxErr=null;try{if(typeof mdAccEnsure==="function")await mdAccEnsure()}catch(e){}var ctx=ctxNow();var p=parse(finalTxt,ctx);window.__igVxLast={p:p,ctx:ctx,txt:finalTxt};var chips=[];try{chips=await fill(p,ctx)}catch(e){chips=['<span class="ig-vx-chip bad">حصل خطأ في التعبئة: '+escapeHtml(e&&e.message||String(e))+"</span>"]}
      say('<div class="ig-vx-heard">سمعت: «'+escapeHtml(finalTxt)+'»</div><div class="ig-vx-chips">'+chips.join("")+'</div><div class="ig-vx-note">راجع البيانات واحفظ بنفسك — مفيش حاجة اتحفظت أو اترحّلت.</div>')}
    rec=mk();if(!rec){toast("تعذّر تشغيل الميكروفون","err");return}
    window.__igVxErr=null;busy=true;setBtn(true);live();arm();capT=setTimeout(function(){stop()},60000);
    try{rec.start()}catch(e){busy=false;done=true;rec=null;window.__igVxStop=null;setBtn(false);toast("تعذّر تشغيل الميكروفون","err")}};


  /* ---------- أماكن الزرار: جنب "تحصيل جديد/دفعة جديدة" وجوه فورم الحركة ---------- */
  window.igVxNew=function(dir){try{txNew(dir)}catch(e){return}setTimeout(function(){igVxStart()},150)};
  function inject(){try{
      if(typeof txIsBank!=="function"||!txIsBank())return;
      document.querySelectorAll('#content button.tx-new[onclick^="txNew("]').forEach(function(b){if(b.nextElementSibling&&b.nextElementSibling.classList.contains("ig-vx-btn"))return;var dir=/'out'/.test(b.getAttribute("onclick"))?"out":"in";var m=document.createElement("button");m.type="button";m.className="ig-vx-btn ig-vx-page";m.title="إدخال بالصوت";m.setAttribute("aria-label","إدخال بالصوت");m.innerHTML=MIC;m.onclick=function(){igVxNew(dir)};b.insertAdjacentElement("afterend",m)});
      var mh=document.querySelector("#modalBackdrop .mhead");if(mh&&$("tx_amount")&&$("tx_party")&&!mh.querySelector(".ig-vx-btn")){var mm=document.createElement("button");mm.type="button";mm.className="ig-vx-btn ig-vx-modal";mm.title="إدخال بالصوت";mm.setAttribute("aria-label","إدخال بالصوت");mm.innerHTML=MIC;mm.onclick=function(){igVxStart()};var h3=mh.querySelector("h3");if(h3)h3.insertAdjacentElement("afterend",mm);else mh.insertBefore(mm,mh.firstChild)}
      /* ميكروفون تاني جوه الشاشة نفسها جنب «نوع الحركة» (أو أول خانة) عشان يبان دايمًا */
      var mdl=document.querySelector("#modalBackdrop .modal");if(mdl&&$("tx_amount")&&$("tx_party")&&!mdl.querySelector(".ig-vx-in")){var lab=mdl.querySelector(".p1-kind-fld > label")||mdl.querySelector(".tx-head-grid .fld > label");if(lab){var mi=document.createElement("button");mi.type="button";mi.className="ig-vx-btn ig-vx-in";mi.title="إدخال بالصوت";mi.setAttribute("aria-label","إدخال بالصوت");mi.innerHTML=MIC+'<span>بالصوت</span>';mi.onclick=function(){igVxStart()};lab.appendChild(mi)}}
    }catch(e){}}
  var tm=null;function sched(){if(tm)return;tm=setTimeout(function(){tm=null;inject()},120)}
  try{new MutationObserver(sched).observe(document.body,{childList:true,subtree:true})}catch(e){}
  document.addEventListener("input",function(e){var w=e.target&&e.target.closest&&e.target.closest(".ig-vx-miss");if(w)w.classList.remove("ig-vx-miss")},true);
  document.addEventListener("change",function(e){var w=e.target&&e.target.closest&&e.target.closest(".ig-vx-miss");if(w)w.classList.remove("ig-vx-miss")},true);
  sched();
})();

/* ===== 38) تحليل الحسابات على مراكز التكلفة: آخر حساب افتراضي + طباعة A4 أوضح ===== */
(function(){
  if(window.__igAcx38)return;window.__igAcx38=1;
  if(typeof GL_MINI==="undefined"||!GL_MINI.acx)return;
  var M=GL_MINI.acx;
  function lastCode(){try{return(typeof glLastLeafCode==="function"&&glLastLeafCode())||(typeof glLastAccountCode==="function"&&glLastAccountCode())||""}catch(e){return""}}
  var _f=M.fields;M.fields=function(f,k){try{if(f&&!f.accTo){var c=lastCode();if(c)f.accTo=c}}catch(e){}return _f.apply(this,arguments)};
  var _d=M.def;M.def=function(){var o=_d.apply(this,arguments);try{if(o&&!o.accTo)o.accTo=lastCode()}catch(e){}return o};
  var PC='@page{size:A4 portrait;margin:9mm 8mm 12mm;@bottom-center{content:"صفحة " counter(page) " من " counter(pages);font:800 10.5px Tahoma,Arial,sans-serif;color:#000}}'
    +'html,body{margin:0!important;padding:0!important}body{font-size:12px!important;background:#fff}'
    +'@media screen{body{background:#e5e9f0!important}.pg{width:210mm;min-height:297mm;margin:14px auto;background:#fff;padding:9mm 8mm 12mm;box-shadow:0 2px 14px rgba(0,0,0,.18)}}'
    +'@media print{.pg{width:auto;min-height:0;margin:0;padding:0;box-shadow:none}}'
    +'table.pgt{width:100%;border-collapse:collapse;border:0!important;margin:0}table.pgt>thead{display:table-header-group}'
    +'table.pgt>thead>tr>td,table.pgt>tbody>tr>td{padding:0!important;border:0!important;background:#fff!important;font-weight:400!important}'
    +'table.pgt>tbody>tr{break-inside:auto!important;page-break-inside:auto!important}'
    +'.acx-ttl{font-size:16px!important;padding:7px 12px!important;margin:0 0 8px!important}'
    +'.acx-info{font-size:11.5px!important;grid-template-columns:repeat(2,1fr)!important;gap:5px 14px!important}'
    +'.acx-acc{margin:0 0 12px!important;border:1.5px solid #0f2a52!important}'
    +'.acx-acc h3.acx-hd{font-size:15px!important;padding:8px 10px!important;background:#fdf0c4!important;border-bottom:2px solid #0f2a52!important;color:#0f2a52!important}'
    +'.acx-acc h3.acx-hd .cd{font-size:14px!important;padding:2px 10px!important}.acx-acc h3.acx-hd .nm{font-size:15px;font-weight:900}'
    +'.acx-acc h3.acx-hd .tt{font-size:12.5px!important;color:#7c2d12!important}'
    +'.acx-acc h4.acx-cch{font-size:13px!important;padding:6px 10px!important}'
    +'.acx-acc table{table-layout:fixed!important;width:100%!important}'
    +'.acx-acc th{font-size:12px!important;padding:6px 6px!important}'
    +'.acx-acc td{font-size:12px!important;padding:5px 7px!important;font-weight:700!important}'
    +'.acx-acc td.m{text-align:center!important;white-space:nowrap;overflow:hidden}'
    +'.acx-acc tr.acct td,.acx-acc tr.sub td{font-weight:900!important;font-size:12.5px!important}'
    +'.acx-grand td{font-size:12.5px!important}.acx-grand td.m{text-align:center!important}';
  function cols(h){/* عرض ثابت للأعمدة عشان الأرقام متتقصش */
    return h.replace(/<table(?![^>]*class="(?:acx-grand|pgt)")([^>]*)><thead><tr>((?:<th[^>]*>[\s\S]*?<\/th>)+)<\/tr><\/thead>/g,function(m,attrs,ths){var n=(ths.match(/<th/g)||[]).length,w=n===3?["30mm","","40mm"]:n===4?["24mm","22mm","","38mm"]:null;if(!w)return m;return"<table"+attrs+"><colgroup>"+w.map(function(x){return x?'<col style="width:'+x+'">':"<col>"}).join("")+"</colgroup><thead><tr>"+ths+"</tr></thead>"})}
  /* التاريخ يظهر 03/12/2026 مش مقلوب (زي كشف الحساب) */
  function bdiDates(h){return String(h).replace(/<td class="c">(\d{1,2}\/\d{1,2}\/\d{4})<\/td>/g,'<td class="c dt"><bdi dir="ltr">$1</bdi></td>')}
  var _b=M.body;if(typeof _b==="function")M.body=function(d){var h=_b.apply(this,arguments);try{return d&&d.f&&d.f.view==="det"?bdiDates(h):h}catch(e){return h}};
  /* التفصيلي: A4 أفقي */
  var PL=PC.replace("size:A4 portrait","size:A4 landscape").replace(".pg{width:210mm;min-height:297mm;",".pg{width:297mm;min-height:210mm;");
  function colsL(h){return h.replace(/<colgroup><col style="width:24mm"><col style="width:22mm"><col><col style="width:38mm"><\/colgroup>/g,'<colgroup><col style="width:30mm"><col style="width:28mm"><col><col style="width:48mm"></colgroup>')}
  var old=window.igAcxPrintHtml;
  if(typeof old==="function")window.igAcxPrintHtml=function(d){var h=old.apply(this,arguments);var det=!!(d&&d.f&&d.f.view==="det");if(det)h=bdiDates(h);try{
      var b=h.search(/<body[^>]*>/i);if(b<0)return h;var be=h.indexOf(">",b)+1;var inf=h.indexOf('<div class="acx-info">',be);var st=inf>=0?h.indexOf("<style>",inf):-1;var end=h.lastIndexOf("</body>");if(inf<0||st<0||end<0)return h;
      var top=h.slice(be,inf),info=h.slice(inf,st),rest=h.slice(st,end);
      var nb='<div class="pg"><table class="pgt"><thead><tr><td>'+top+'</td></tr></thead><tbody><tr><td>'+info+cols(rest)+"</td></tr></tbody></table></div>";
      h=h.slice(0,be)+nb+h.slice(end);if(det){h=colsL(h).replace(/(<body[^>]*?) data-pdf-portrait="1"/i,"$1")}var hi=h.search(/<\/head>/i);if(hi>=0)h=h.slice(0,hi)+"<style>"+(det?PL:PC)+"</style>"+h.slice(hi);return h}catch(e){return h}};
})();

/* ===== 39. المركز المالي: تنسيق احترافي + إيضاح الأصول الثابتة لكل أصل ===== */
(function(){
  if(window.__igBs39)return;window.__igBs39=1;
  var TW=/ـ/g, FARX=/(الاصول|الأصول)\s*الثابت/;
  var clean=function(x){return typeof x==="string"?x.replace(TW,"").replace(/[ \t]{2,}/g," ").trim():x};
  var esc=function(v){try{return glEsc(v)}catch(e){return String(v==null?"":v)}};
  var dmy=function(d){try{return glFinDmy(d)}catch(e){var m=String(d||"").match(/^(\d{4})-(\d{2})-(\d{2})/);return m?m[3]+"/"+m[2]+"/"+m[1]:String(d||"")}};
  var REF="⁣FAREF⁣";

  /* 1) تنظيف الأسماء الممطوطة من المصدر */
  var oB=window.glFinBuildBalance;
  if(typeof oB==="function")window.glFinBuildBalance=function(){
    var b=oB.apply(this,arguments);
    try{(b.rows||[]).forEach(function(r){if(r&&typeof r.label==="string")r.label=clean(r.label)})}catch(e){}
    return b};

  /* 2) تحميل بيانات موديول الأصول (حسب صلاحيات الشركة الحالية) */
  var FA={key:"",data:null,busy:"",err:""};
  window.__igFaNote=FA;
  async function all(t,cols){var out=[],from=0;for(var g=0;g<50;g++){var r=await sb.from(t).select(cols).range(from,from+999);if(r.error)throw r.error;out=out.concat(r.data||[]);if(!r.data||r.data.length<1000)break;from+=1000}return out}
  function faKey(){var c="";try{c=glFinCompany()}catch(e){}return String(c)}
  function faEnsure(){
    var k=faKey();if(FA.key===k&&(FA.data||FA.err))return FA.data;if(FA.busy===k)return null;
    FA.busy=k;
    Promise.all([all("fa_assets","*"),all("fa_account_mappings","*"),all("fa_depreciation_runs","id,period_to,status"),all("fa_depreciation_lines","run_id,asset_id,accumulated_after"),all("fa_asset_events","asset_id,event_type,event_date,status")])
      .then(function(x){FA.key=k;FA.busy="";FA.err="";FA.data={assets:x[0],maps:x[1],runs:x[2],lines:x[3],events:x[4]};if(glState&&glState.tab==="rpt_balance")glRender()})
      .catch(function(e){FA.key=k;FA.busy="";FA.err=String(e&&e.message||e);FA.data=null;console.warn("إيضاح الأصول:",e)});
    return null}
  window.igFaNoteReset=function(){FA.key="";FA.data=null;FA.err=""};
  var oRun=window.glFinRun;
  if(typeof oRun==="function")window.glFinRun=function(){try{window.igFaNoteReset()}catch(e){}return oRun.apply(this,arguments)};

  /* 3) بناء الإيضاح: كل أصل تحت مجموعته (حساب الأصل في الدليل) */
  function faBlock(b,asOf){
    var D=FA.data;if(!D)return null;
    var C=b.C,T=C.T,acc=function(id){return T.byId.get(String(id))},kids=function(id){return T.kids.get(String(id))||[]};
    var gl=function(id,nat){if(id==null)return 0;var v=0,w=function(x){var o=C.own.get(String(x.id))||{dr:0,cr:0};v+=nat==="cr"?o.cr-o.dr:o.dr-o.cr;kids(x.id).forEach(w)};var a=acc(id);if(a)w(a);return v};
    var runOk={};D.runs.forEach(function(r){if(String(r.status||"")==="posted"&&String(r.period_to||"")<=asOf)runOk[r.id]=String(r.period_to)});
    var last={};D.lines.forEach(function(l){var p=runOk[l.run_id];if(!p)return;var o=last[l.asset_id];if(!o||p>o.p)last[l.asset_id]={p:p,v:+l.accumulated_after||0}});
    var gone={};D.events.forEach(function(e){if(String(e.event_type||"")==="disposal"&&String(e.status||"")==="posted"&&String(e.event_date||"")<=asOf)gone[e.asset_id]=1});
    var mapOf=function(a){var m=D.maps.filter(function(x){return String(x.category_id)===String(a.category_id)});return m.find(function(x){return String(x.org_unit_id==null?"":x.org_unit_id)===String(a.org_unit_id==null?"":a.org_unit_id)})||m.find(function(x){return x.org_unit_id==null})||m[0]||null};
    var G={},order=[];
    D.assets.forEach(function(a){
      if(a.posting_status&&String(a.posting_status)!=="posted")return;
      var pd=String(a.purchase_date||a.ready_date||"");if(pd&&pd>asOf)return;if(gone[a.id])return;
      var m=mapOf(a),k=m&&m.asset_account_id!=null?String(m.asset_account_id):"_";
      if(!G[k]){G[k]={k:k,acc:m?acc(m.asset_account_id):null,dep:m?m.accum_depr_account_id:null,list:[],deps:{}};order.push(k)}
      if(m&&m.accum_depr_account_id!=null)G[k].deps[String(m.accum_depr_account_id)]=1;
      var cost=+a.acquisition_cost||0,ad=last[a.id]?last[a.id].v:(+a.opening_accumulated_depreciation||0);
      G[k].list.push({no:String(a.asset_no||""),name:clean(String(a.asset_name||"")),d:pd?dmy(pd):"",cost:cost,ad:ad})});
    if(!order.length)return null;
    var code=function(x){return String(x&&x.account_code||"")};
    order.sort(function(x,y){return code(G[x].acc).localeCompare(code(G[y].acc),"en",{numeric:true})});
    var head=["رقم الأصل","اسم الأصل","تاريخ الشراء","التكلفة","مجمع الإهلاك","صافي القيمة الدفترية"];
    var parts=[],sum=[],TC=0,TD=0,GC=0,GD=0,diffAny=false;
    order.forEach(function(k,i){
      var g=G[k];g.list.sort(function(x,y){return x.no.localeCompare(y.no,"en",{numeric:true})});
      var c=0,d=0;g.list.forEach(function(x){c+=x.cost;d+=x.ad});TC+=c;TD+=d;
      var nm=g.acc?clean(g.acc.account_name):"أصول بدون ربط بحساب",cd=code(g.acc);
      var gc=g.acc?gl(g.acc.id,"dr"):0,gd=0;Object.keys(g.deps).forEach(function(id){gd+=gl(id,"cr")});GC+=gc;GD+=gd;
      var rows=g.list.map(function(x){return{c:[x.no,x.name,x.d,x.cost,x.ad,x.cost-x.ad]}});
      rows.push({cls:"tot",c:["","إجمالي "+nm+" ("+g.list.length+" أصل)","",c,d,c-d]});
      var df=Math.abs(gc-c)>=.5||Math.abs(gd-d)>=.5;
      if(df){diffAny=true;rows.push({c:["","رصيد الأستاذ العام","",gc,gd,gc-gd]});rows.push({cls:"grp",c:["","الفرق (الموديول − الأستاذ)","",c-gc,d-gd,(c-d)-(gc-gd)]})}
      parts.push({cap:(i+1)+") "+nm+(cd?"  ["+cd+"]":""),head:head,rows:rows});
      sum.push({c:[cd||"",nm,String(g.list.length),c,d,c-d]})});
    sum.push({cls:"tot",c:["","إجمالي الأصول الثابتة",String(order.reduce(function(s,k){return s+G[k].list.length},0)),TC,TD,TC-TD]});
    if(diffAny||Math.abs(GC-TC)>=.5||Math.abs(GD-TD)>=.5)sum.push({c:["","رصيد الأستاذ العام","",GC,GD,GC-GD]});
    parts.push({cap:"ملخص المجموعات (يطابق بند الأصول الثابتة بالمركز المالي)",head:["كود الحساب","المجموعة","عدد الأصول","التكلفة","مجمع الإهلاك","صافي القيمة الدفترية"],rows:sum});
    return{title:"الأصول الثابتة: بيان تفصيلي بكل أصل",sub:"كما في "+dmy(asOf)+" — مجمع الإهلاك حتى آخر فترة إهلاك مرحّلة",parts:parts}}

  var oN=window.glFinStdNotes;
  if(typeof oN==="function")window.glFinStdNotes=function(b){
    var bl=oN.apply(this,arguments)||[];
    try{
      bl.forEach(function(x){x.title=clean(x.title);(x.parts||[x]).forEach(function(p){(p.rows||[]).forEach(function(r){r.c=(r.c||[]).map(clean)})})});
      var asOf="";try{asOf=glFinState().asOf}catch(e){}
      faEnsure();
      var nb=FA.data?faBlock(b,asOf||"9999-12-31"):null,ix=bl.findIndex(function(x){return/^الأصول الثابتة: التكلفة/.test(String(x.title||""))}),no=0;
      if(nb){if(ix>=0){nb.no=bl[ix].no;bl[ix]=nb}else{nb.no=bl.length+1;bl.push(nb)}no=nb.no}
      else if(ix>=0)no=bl[ix].no;
      if(no){var first=null;(b.rows||[]).forEach(function(r){if(r&&FARX.test(clean(String(r.label||"")))){if(!first&&r.cls!=="tot"){first=r;r.__faRef=no}else if(r.cls==="tot")r.__faRef=no}})}
    }catch(e){console.warn("إيضاح الأصول الثابتة:",e)}
    return bl};

  /* 4) إشارة رقم الإيضاح على بند الأصول الثابتة */
  var oR=window.glFinRowsHtml;
  if(typeof oR==="function")window.glFinRowsHtml=function(rows,kind){
    if(kind!=="balance"||!(rows||[]).some(function(r){return r&&r.__faRef}))return oR.apply(this,arguments);
    var n=0,rs=rows.map(function(r){if(!r||!r.__faRef)return r;n=r.__faRef;var c=Object.assign({},r);c.label=String(r.label||"")+REF;return c});
    var a=Array.prototype.slice.call(arguments);a[0]=rs;
    return String(oR.apply(this,a)).split(esc(REF)).join(' <span class="ig-bs-ref">إيضاح ('+n+')</span>')};

  /* 5) الصفحة: هيدر في النص + أعمدة + عناوين بدون مط */
  var oP=window.glFinPage;
  if(typeof oP==="function")window.glFinPage=function(kind,f,rows,title){
    var h=oP.apply(this,arguments);if(kind!=="balance")return h;
    try{
      h=h.replace("<th>البيــــان</th>","<th>البيان</th>").replace("<th>جزئـــي</th>","<th>جزئي</th>");
      if(!(f&&f.cmp))h=h.replace('<col style="width:14%"><col style="width:44%"><col style="width:19%"><col style="width:23%">','<col style="width:10%"><col style="width:50%"><col style="width:19%"><col style="width:21%">');
      var t=String(title||""),m=t.match(/^(.*?)\s*كما في\s*(.+)$/),tt=m?m[1]:t,dt=m?m[2]:dmy(f&&f.asOf);
      h=h.replace('<div class="fx-ttl">'+esc(t)+'</div>','<div class="fx-mid"><div class="fx-ttl">'+esc(clean(tt))+'</div><div class="fx-asof">كما في '+esc(dt)+'</div><div class="fx-cur">(المبالغ بالجنيه المصري)</div></div>');
    }catch(e){}
    return h};

  /* 6) تنسيق القائمة (شاشة + طباعة + PDF) */
  var BS=".fx-k-balance .fx-banner:not(#_){flex-direction:column!important;align-items:center!important;justify-content:center!important;text-align:center!important;gap:2px!important;padding:12px 16px 10px!important}"
  +".fx-k-balance .fx-banner:has(.fx-logo):not(#_){padding-left:16px!important;padding-right:16px!important}"
  +".fx-k-balance .fx-co:not(#_){font-size:15px!important;font-weight:900!important;color:#fff!important;order:1}"
  +".fx-k-balance .fx-mid{order:2;display:flex;flex-direction:column;align-items:center;gap:1px}"
  +".fx-k-balance .fx-ttl:not(#_){font-size:19px!important;font-weight:900!important;padding:0!important;margin:0!important}"
  +".fx-k-balance .fx-asof{font-size:13px;font-weight:800;color:#fff}.fx-k-balance .fx-cur{font-size:11.5px;font-weight:700;color:#cbd5e1}"
  +".fx-k-balance .fx-tbl td.fx-code:not(#_){font-size:10.5px!important;font-weight:600!important;color:#64748b!important;padding:2px 3px!important;white-space:nowrap}"
  +".fx-k-balance .fx-tbl tr.fx-line td.l:not(#_){font-weight:500!important}"
  +".fx-k-balance .fx-tbl tr.fx-sub td.l:not(#_),.fx-k-balance .fx-tbl tr.fx-grp td.l:not(#_){font-weight:900!important}"
  +".fx-k-balance .fx-tbl tr.fx-i1 td.l:not(#_){padding-inline-start:34px!important}.fx-k-balance .fx-tbl tr.fx-i2 td.l:not(#_){padding-inline-start:56px!important}.fx-k-balance .fx-tbl tr.fx-i3 td.l:not(#_){padding-inline-start:78px!important}"
  +".fx-k-balance .fx-tbl tr.fx-tot td.fx-n:not(:empty):not(#_),.fx-k-balance .fx-tbl tr.fx-res td.fx-n:not(:empty):not(#_),.fx-k-balance .fx-tbl tr.fx-net td.fx-n:not(:empty):not(#_){border-top:2px solid #0f2a52!important}"
  +".fx-k-balance .fx-tbl tr.fx-res td.fx-n:not(:empty):not(#_),.fx-k-balance .fx-tbl tr.fx-net td.fx-n:not(:empty):not(#_){border-bottom:4px double #0f2a52!important;font-weight:900!important}"
  +".fx-k-balance .fx-tbl tr.fx-res td.l:not(#_),.fx-k-balance .fx-tbl tr.fx-net td.l:not(#_){font-weight:900!important}"
  +".ig-bs-ref{display:inline-block;margin-inline-start:6px;padding:0 6px;border:1px solid #d4a017;border-radius:9px;font-size:10.5px;font-weight:800;color:#8a6200;background:#fff8e1;vertical-align:middle}"
  +"@media print{.fx-k-balance .fx-tbl td:not(#_){padding:3px 6px!important;font-size:12px!important}.fx-k-balance .fx-tbl th:not(#_){font-size:12px!important}.fx-k-balance .fx-tbl td.fx-code:not(#_){font-size:9px!important}.fx-k-balance .fx-notes-pg .fx-tbl td:not(#_){font-size:10.5px!important;padding:2px 4px!important}}";
  var oC=window.glFinCss;
  if(typeof oC==="function")window.glFinCss=function(){var c=oC.apply(this,arguments),j=c.lastIndexOf("</style>");return j<0?c+"<style>"+BS+"</style>":c.slice(0,j)+BS+c.slice(j)};

  /* 7) طباعة A4 طولي + رقم الصفحة */
  var PG='@page{size:A4 portrait;margin:9mm 8mm 13mm;@bottom-center{content:"صفحة " counter(page) " من " counter(pages);font:700 10px Cairo,Tahoma,Arial,sans-serif;color:#475569}}';
  var oPr=window.glFinPrint;
  window.glFinPrint=function(kind){
    if(kind!=="balance"&&typeof oPr==="function")return oPr.apply(this,arguments);
    var o=document.getElementById("glFinOutput");if(!o)return toast("اضغط «عرض التقرير» وانتظر التحميل ثم اطبع","err");
    var w=window.open("","_blank");if(!w)return toast("اسمح بالنوافذ المنبثقة للطباعة","err");
    var title=(window._glFinCurrent&&window._glFinCurrent.title)||"قائمة المركز المالي";
    w.document.write(igPrintEnh('<html dir="rtl"><head><meta charset="utf-8"><title>'+esc(title)+'</title><style>'+PG+'body{font-family:Cairo,CairoEmb,Segoe\\ UI,Tahoma,Arial,sans-serif;margin:0;color:#111;-webkit-print-color-adjust:exact;print-color-adjust:exact}.fx-card{border:0!important;border-radius:0!important;box-shadow:none!important;max-width:none!important}.fx-tbl{min-width:0!important;width:100%!important}.fx-scroll{overflow:visible!important}thead{display:table-header-group}tr{page-break-inside:avoid;break-inside:avoid}</style></head><body>'+o.outerHTML.replace(' id="glFinOutput"',"")+'</body></html>'));
    w.document.close();w.focus();setTimeout(function(){w.print()},400)};
  var oPdf=window.glFinPdf;
  window.glFinPdf=function(kind){
    if(kind!=="balance"&&typeof oPdf==="function")return oPdf.apply(this,arguments);
    var o=document.getElementById("glFinOutput");if(!o)return toast("اضغط «عرض التقرير» وانتظر التحميل ثم حمّل PDF","err");
    var t=(window._glFinCurrent&&window._glFinCurrent.title)||"قائمة المركز المالي";
    return igPreviewPdf('<!DOCTYPE html><html dir="rtl"><head><meta charset="utf-8"><title>'+esc(t)+"</title>"+glFinCss()+'<style>'+PG+'</style></head><body data-pdf-portrait="1" style="margin:0;font-family:Cairo,CairoEmb,Segoe\\ UI,Tahoma,Arial,sans-serif">'+o.outerHTML+"</body></html>","Balance_Sheet_"+(new Date).toISOString().slice(0,10),t)};
})();

/* ===== 41: WhatsApp reports rail on the login screen (right side) + recipients settings ===== */
(function(){
  var REPS=[
    {k:"overdue",id:"loginOverdueBtn",ext:"loginOverdueBtn",emoji:"📉",label:"إجمالي المتأخرات",file:"Overdue-Totals"},
    {k:"inst",id:"loginInstallmentsBtn",ext:"loginInstallmentsBtn",emoji:"💳",label:"الأقساط والمستحقات",file:"Installments"},
    {k:"cust",id:"loginPartiesClients",ext:"loginPartiesBtn",emoji:"🧑‍💼",label:"أرصدة العملاء",file:"Customer-Balances"},
    {k:"sup",id:"loginPartiesSuppliers",ext:"loginPartiesBtn",emoji:"🏭",label:"أرصدة الموردين",file:"Supplier-Balances"}
  ];
  var WA_SVG='<svg viewBox="0 0 32 32" width="24" height="24" aria-hidden="true"><path fill="#fff" d="M16 3C9 3 3.4 8.6 3.4 15.5c0 2.4.7 4.7 1.9 6.6L3.2 29l7.1-2c1.8 1 3.7 1.5 5.7 1.5 7 0 12.6-5.6 12.6-12.5S23 3 16 3zm0 22.8c-1.9 0-3.7-.5-5.3-1.5l-.4-.2-4.2 1.2 1.2-4.1-.3-.4c-1.1-1.7-1.7-3.6-1.7-5.6C5.3 9.7 10.1 5 16 5s10.7 4.7 10.7 10.5S21.9 25.8 16 25.8zm5.9-7.9c-.3-.2-1.9-.9-2.2-1s-.5-.2-.7.2-.8 1-1 1.2-.4.2-.7.1a8.6 8.6 0 0 1-4.3-3.7c-.3-.6.3-.5.9-1.7.1-.2 0-.4 0-.5l-1-2.4c-.3-.6-.5-.5-.7-.5h-.6c-.2 0-.5.1-.8.4s-1 1-1 2.5 1.1 2.9 1.2 3.1 2.1 3.2 5.1 4.5c1.9.8 2.6.9 3.6.7.6-.1 1.9-.8 2.1-1.5s.3-1.4.2-1.5-.3-.2-.6-.3z"/></svg>';
  function esc(t){return String(t==null?"":t).replace(/[&<>"']/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]})}
  function co(){try{return typeof CUR_CO!=="undefined"?CUR_CO:(localStorage.getItem("ig_company")||"01")}catch(e){return"01"}}
  function lsKey(){return"ig_wa_recips_"+co()}
  function normPhone(p){var d=String(p==null?"":p).replace(/[^0-9]/g,"");if(d.indexOf("00")===0)d=d.slice(2);if(/^01[0125][0-9]{8}$/.test(d))d="2"+d;else if(/^1[0125][0-9]{8}$/.test(d))d="20"+d;return d.length>=8&&d.length<=15?d:""}
  window.igWaNormPhone=normPhone;
  function getRecips(){var a=null;try{var st=typeof state!=="undefined"&&state&&state.settings;if(st&&Array.isArray(st.waRecipients))a=st.waRecipients}catch(e){}if(!a){try{a=JSON.parse(localStorage.getItem(lsKey())||"null")}catch(e){a=null}}if(!Array.isArray(a))a=[];return a.map(function(r){return{name:String(r&&r.name||"").trim(),phone:normPhone(r&&r.phone)}}).filter(function(r){return r.phone}).slice(0,5)}
  window.igWaGetRecips=getRecips;
  function today(){var d=new Date,p=function(n){return(n<10?"0":"")+n};return{iso:d.getFullYear()+"-"+p(d.getMonth()+1)+"-"+p(d.getDate()),ar:p(d.getDate())+"/"+p(d.getMonth()+1)+"/"+d.getFullYear()}}

  /* capture the PDF the Telegram path would build, without sending anything */
  var _tg=window.tgSendReportPdf;
  if(typeof _tg==="function"){window.tgSendReportPdf=function(html,title,vb){if(typeof window.__igWaCap==="function")return window.__igWaCap(html,title,vb);return _tg.apply(this,arguments)}}
  async function makePdf(html,title,vb){var pdf=null;var b=typeof vb==="function"?vb:typeof igHtmlStringToVectorPdf==="function"?function(){return igHtmlStringToVectorPdf(html)}:null;if(b){try{pdf=await b()}catch(e){console.warn("wa vector pdf failed",e)}}
    if(!pdf&&typeof igReportToPdf==="function"&&window.html2canvas&&window.jspdf){var fr=document.createElement("iframe");fr.style.cssText="position:fixed;left:-20000px;top:0;width:1125px;height:900px;border:0";document.body.appendChild(fr);try{await new Promise(function(r){fr.onload=r;fr.srcdoc=html;setTimeout(r,2500)});await new Promise(function(r){setTimeout(r,400)});pdf=await igReportToPdf(fr.contentWindow,window.html2canvas,window.jspdf)}finally{try{fr.remove()}catch(e){}}}
    if(!pdf||typeof pdf.output!=="function")throw new Error("تعذّر إنشاء ملف الـPDF");return pdf}
  var CACHE={},BUSY=Promise.resolve();
  function build(rep){var c=CACHE[rep.k];if(c&&Date.now()-c.at<180000)return c.p;
    var p=BUSY.then(async function(){var item=(typeof tgReportsCatalog==="function"?tgReportsCatalog():[]).find(function(x){return x.id===rep.id});if(!item||typeof tgBuildAndSend!=="function")throw new Error("التقرير مش متاح: "+rep.label);var got=null;window.__igWaCap=async function(h,t,v){got=await makePdf(h,t,v)};var r;try{r=await tgBuildAndSend(item,{silent:true})}finally{window.__igWaCap=null}if(r==="empty"||!got)throw new Error("مفيش بيانات في "+rep.label);var blob=got.output("blob");return new File([blob],rep.file+"_"+today().iso+".pdf",{type:"application/pdf"})});
    BUSY=p.catch(function(){});CACHE[rep.k]={at:Date.now(),p:p};p.catch(function(){delete CACHE[rep.k]});return p}
  window.igWaBuild=function(k){var r=REPS.find(function(x){return x.k===k});return r?build(r):Promise.reject(new Error("?"))};
  function t(m,ty){try{toast(m,ty||"")}catch(e){}}

  /* ---------- rail ---------- */
  function allowedReps(){var al=window._extNotifAllowed||[];return REPS.filter(function(r){return al.indexOf(r.ext)>=0})}
  function ensureRail(){var col=document.getElementById("igWaRail");if(col)return col;var lg=document.getElementById("login");if(!lg)return null;
    col=document.createElement("div");col.className="lgf-col igwa-col";col.id="igWaRail";col.style.display="none";
    col.innerHTML='<button type="button" class="lgf-toggle igwa-toggle" id="igWaToggle" aria-label="تقارير واتساب" aria-expanded="false">'+WA_SVG+'</button><div class="lgf-stack" id="igWaStack"></div>';
    (lg.parentNode||document.body).insertBefore(col,lg.nextSibling);
    col.querySelector("#igWaToggle").addEventListener("click",function(){railOpen(!document.getElementById("igWaStack").classList.contains("is-open"))});
    return col}
  function railOpen(on){var st=document.getElementById("igWaStack"),tg=document.getElementById("igWaToggle");if(!st||!tg)return;st.classList.toggle("is-open",on);tg.classList.toggle("is-open",on);tg.setAttribute("aria-expanded",on?"true":"false");if(!on)closePop()}
  var lastSig="";
  function renderStack(reps){var sig=reps.map(function(r){return r.k}).join(",");if(sig===lastSig)return;lastSig=sig;var st=document.getElementById("igWaStack");if(!st)return;
    var h=reps.map(function(r){return'<button type="button" class="lgf-btn igwa-btn" data-wa="'+r.k+'" data-label="'+esc(r.label)+'" aria-label="'+esc(r.label)+'">'+r.emoji+'</button>'}).join("");
    if(reps.length>1)h+='<button type="button" class="lgf-btn igwa-btn" data-wa="all" data-label="كل التقارير" aria-label="كل التقارير">📦</button>';
    st.innerHTML=h;st.querySelectorAll("[data-wa]").forEach(function(b){b.addEventListener("click",function(e){e.stopPropagation();openPop(b.getAttribute("data-wa"),b)})})}
  function sync(){var lg=document.getElementById("login");var col=ensureRail();if(!col)return;var shown=lg&&lg.style.display!=="none";var who=null;try{who=typeof extNotifIdentify==="function"?extNotifIdentify():null}catch(e){}var reps=shown&&who?allowedReps():[];var next=reps.length?"":"none";if(col.style.display!==next){col.style.display=next;if(!reps.length)railOpen(false)}if(reps.length)renderStack(reps)}
  igPoll(function(){try{sync()}catch(e){}},700);
  /* 52/65: desktop: one WhatsApp button beside the date pill, opens a list downward */
  function placeDesk(){var col=document.getElementById("igWaRail");if(!col)return;var on=window.innerWidth>=901&&col.style.display!=="none";
    if(!on){if(col.classList.contains("igwa-desk")){col.classList.remove("igwa-desk");col.style.left=col.style.right=col.style.top=""}return}
    var pill=document.getElementById("lgDateBar");if(!pill)return;var pr=pill.getBoundingClientRect();if(!pr.width)return;
    col.classList.add("igwa-desk");var cr=col.getBoundingClientRect();var w=cr.width||300,h=cr.height||40;
    var right=window.innerWidth-pr.left+12,left=window.innerWidth-right-w,top=pr.top+pr.height/2-h/2;
    var fab=document.getElementById("loginFabsLeft");var fr=fab&&fab.offsetParent?fab.getBoundingClientRect():null;
    if(left<10||(fr&&fr.width&&left<fr.right+10&&top<fr.bottom)){right=window.innerWidth-(pr.left+pr.width/2)-w/2;top=pr.bottom+10}
    col.style.left="auto";col.style.right=Math.round(right)+"px";col.style.top=Math.round(Math.max(6,top))+"px";
    var pop=document.getElementById("igWaPop");if(pop){var st=document.getElementById("igWaStack"),r2=st&&st.classList.contains("is-open")?st.getBoundingClientRect():col.getBoundingClientRect();pop.classList.add("igwa-pop-desk");pop.style.right=Math.round(window.innerWidth-r2.left+14)+"px";if(!pop.style.top)pop.style.top=Math.round(r2.top)+"px"}}
  igPoll(function(){try{placeDesk()}catch(e){}},700);
  window.addEventListener("resize",function(){try{placeDesk()}catch(e){}});
  document.addEventListener("click",function(e){try{var col=document.getElementById("igWaRail"),st=document.getElementById("igWaStack");if(!col||!st||!st.classList.contains("is-open")||col.contains(e.target))return;var p=document.getElementById("igWaPop");if(p&&p.contains(e.target))return;railOpen(false)}catch(_){}});

  /* ---------- popover with the actions ---------- */
  function closePop(){var p=document.getElementById("igWaPop");if(p)p.remove()}
  function repsFor(k){return k==="all"?allowedReps():REPS.filter(function(r){return r.k===k})}
  function buildFiles(k){return Promise.all(repsFor(k).map(function(r){return build(r).catch(function(e){return{err:e}})})).then(function(a){var ok=a.filter(function(x){return x instanceof File});var bad=a.filter(function(x){return!(x instanceof File)});if(bad.length&&ok.length)t(bad.map(function(x){return x.err&&x.err.message}).join(" · "),"warn");if(!ok.length)throw bad[0]&&bad[0].err||new Error("مفيش بيانات");return ok})}
  function msgFor(k){var d=today().ar;var names=repsFor(k).map(function(r){return r.label}).join(" + ");return"مرفق تقرير "+names+" بتاريخ "+d}
  /* 72: cleaner popover + the PDF really goes with the message.
     A WhatsApp chat link can carry text only, never a file. So:
     phone/tablet: every button opens the share sheet with the PDF itself (pick the chat there);
     computer: «مشاركة» opens the system share with the PDF when the browser allows it, else downloads;
     a saved-number button downloads the PDF, opens that chat with no text (so nothing goes alone),
     and shows the steps to attach it plus a button to copy the message. */
  function isMobDev(){try{if(typeof window.ig71IsMobile==="function"&&window.ig71IsMobile())return true}catch(e){}var ua=navigator.userAgent||"";return/Android|iPhone|iPad|iPod|Mobile/i.test(ua)||(/Macintosh/.test(ua)&&navigator.maxTouchPoints>1)}
  window.igWaIsMobDev=isMobDev;
  function canFiles(f){try{return!!(navigator.share&&navigator.canShare&&navigator.canShare({files:f}))}catch(e){return false}}
  function copyText(s){try{if(navigator.clipboard&&navigator.clipboard.writeText)return navigator.clipboard.writeText(s).then(function(){return true},function(){return fbCopy(s)})}catch(e){}return Promise.resolve(fbCopy(s))}
  function fbCopy(s){try{var ta=document.createElement("textarea");ta.value=s;ta.setAttribute("readonly","");ta.style.cssText="position:fixed;left:-9999px;top:0";document.body.appendChild(ta);ta.select();var ok=document.execCommand("copy");ta.remove();return!!ok}catch(e){return false}}
  window.igWaCopyText=copyText;
  function fitPop(p,anchor){try{p.style.maxHeight=(window.innerHeight-20)+"px";var top=parseFloat(p.style.top)||0;if(anchor&&!p.classList.contains("igwa-pop-desk")){var r=anchor.getBoundingClientRect();top=r.top-10}var h=p.offsetHeight;top=Math.max(10,Math.min(top,window.innerHeight-h-10));p.style.top=top+"px"}catch(e){}}
  function initial(n){var s=String(n||"").trim();return s?s.charAt(0):"؟"}
  function openPop(k,anchor){closePop();var reps=repsFor(k);if(!reps.length)return;var rc=getRecips();var title=k==="all"?"كل التقارير":reps[0].label;var mobd=isMobDev();
    var p=document.createElement("div");p.id="igWaPop";p.className="igwa-pop igwa-v2";p.setAttribute("dir","rtl");
    var h='<div class="igwa-pop-h"><span class="igwa-ic">'+WA_SVG+'</span><div class="igwa-ttl"><b>'+esc(title)+'</b><small>إرسال على واتساب · '+esc(today().ar)+'</small></div><button type="button" class="igwa-x" aria-label="قفل">✕</button></div>';
    h+='<div class="igwa-st" id="igWaSt"><span class="igwa-st-i">⏳</span><span class="igwa-st-t">بجهز ملف الـPDF…</span></div>';
    h+='<button type="button" class="igwa-act igwa-share" data-act="share"><span class="igwa-a-ic">📤</span><span class="igwa-a-tx"><b>مشاركة ملف الـPDF</b><small>'+(mobd?"اختار الجروب أو الشخص من واتساب":"من قائمة المشاركة اختار واتساب وبعدين الشات")+'</small></span></button>';
    if(rc.length){h+='<div class="igwa-sub">'+(mobd?"أو ابعت لرقم محفوظ":"أو افتح شات رقم محفوظ")+'</div><div class="igwa-list">';rc.forEach(function(r,i){h+='<button type="button" class="igwa-act igwa-num" data-act="num" data-i="'+i+'"><span class="igwa-av">'+esc(initial(r.name))+'</span><span class="igwa-a-tx"><b>'+esc(r.name||("رقم "+(i+1)))+'</b><small dir="ltr">+'+esc(r.phone)+'</small></span><span class="igwa-chev">‹</span></button>'});h+='</div>'}
    else h+='<div class="igwa-sub igwa-sub-empty">مفيش أرقام محفوظة. ضيفها من جوه: الإعدادات ← كارت «أرقام واتساب للتقارير».</div>';
    h+='<div class="igwa-note" id="igWaNote">'+(mobd?"الملف بيتبعت نفسه مع الرسالة من قائمة المشاركة.":"زرار الرقم بيفتح الشات في برنامج واتساب ديسكتوب وبينزّل الـPDF، وانت تسحبه للشات. أو دوس «مشاركة» واختار واتساب والملف يتبعت لوحده.")+'</div>';
    p.innerHTML=h;document.body.appendChild(p);try{placeDesk()}catch(e){}fitPop(p,anchor);
    p.querySelector(".igwa-x").addEventListener("click",closePop);
    var st=p.querySelector("#igWaSt"),stI=st.querySelector(".igwa-st-i"),stT=st.querySelector(".igwa-st-t");
    var ready=null;var fp=buildFiles(k);fp.then(function(f){ready=f;st.classList.add("ok");stI.textContent="📄";stT.textContent=f.map(function(x){return x.name}).join("، ")}).catch(function(e){st.classList.add("bad");stI.textContent="⚠";stT.textContent=String(e&&e.message||e)});
    var key="igwa:"+k+":"+today().iso;
    function shareSheet(okMsg){if(ready&&typeof window.igShareFiles==="function")return window.igShareFiles(ready,{title:title,text:msgFor(k),okMsg:okMsg});if(typeof window.igShareAfterBuild==="function")return window.igShareAfterBuild(key,function(){return buildFiles(k)},{title:title,text:msgFor(k),okMsg:okMsg,onError:function(e){t(e&&e.message||"تعذّر التجهيز","err")}});return fp.then(function(f){return window.igShareFiles(f,{title:title,text:msgFor(k),okMsg:okMsg})})}
    p.querySelector('[data-act="share"]').addEventListener("click",function(){shareSheet()});
    function steps(f,r){var note=p.querySelector("#igWaNote");if(!note)return;var nm=f.map(function(x){return x.name}).join("، ");
      note.className="igwa-steps";note.innerHTML='<b class="igwa-steps-h">✓ فتحت شات '+esc(r.name||("+"+r.phone))+' في واتساب ديسكتوب</b>'+
        '<ol><li>الملف <b dir="ltr">'+esc(nm)+'</b> اتنزل في «التنزيلات».</li><li>اسحب الملف من شريط التنزيلات وارميه في شات واتساب ديسكتوب، أو دوس 📎 ← «مستند» واختاره.</li><li>الرسالة مكتوبة جاهزة في الشات. لو مش ظاهرة دوس «نسخ الرسالة» والصقها.</li><li>لو برنامج واتساب مفتحش، افتحه انت والملف جاهز في التنزيلات.</li></ol>'+
        '<div class="igwa-steps-b"><button type="button" class="igwa-mini" data-act="copy">📋 نسخ الرسالة</button>'+(canFiles(f)?'<button type="button" class="igwa-mini" data-act="sys">📤 مشاركة الملف بدل كده</button>':'')+'</div>';
      var cb=note.querySelector('[data-act="copy"]');cb.addEventListener("click",function(){copyText(msgFor(k)).then(function(ok){t(ok?"✓ الرسالة اتنسخت، الصقها في الشات":"مقدرتش أنسخ","ok");if(ok)cb.textContent="✓ اتنسخت"})});
      var sb=note.querySelector('[data-act="sys"]');if(sb)sb.addEventListener("click",function(){window.igShareFiles(f,{title:title,text:msgFor(k)})});
      fitPop(p,null)}
    p.querySelectorAll('[data-act="num"]').forEach(function(b){b.addEventListener("click",function(){var r=rc[+b.getAttribute("data-i")];if(!r)return;
      if(mobd){t("اختار شات "+(r.name||r.phone)+" من واتساب","ok");shareSheet("✓ اتبعت الملف");return}
      /* v5: الكمبيوتر = برنامج واتساب ديسكتوب مش المتصفح. بيفتح الشات في البرنامج نفسه وبينزّل الـPDF عشان يتسحب للشات */
      var app="whatsapp://send?phone="+r.phone+"&text="+encodeURIComponent(msgFor(k));
      try{var a=document.createElement("a");a.href=app;a.rel="noopener";a.style.display="none";document.body.appendChild(a);a.click();setTimeout(function(){a.remove()},1500)}catch(e){}
      var dl=function(f){try{window.igShareDownload(f,f[0].name)}catch(e){}steps(f,r);t("فتحت الشات في واتساب ديسكتوب — اسحب الملف من التنزيلات للشات","ok")};
      if(ready)dl(ready);else buildFiles(k).then(dl).catch(function(e){t(e&&e.message||"تعذّر التجهيز","err")})})})}
  document.addEventListener("click",function(e){var p=document.getElementById("igWaPop");if(p&&!p.contains(e.target)&&!(e.target.closest&&e.target.closest("#igWaRail")))closePop()},true);

  /* ---------- recipients settings card (inside the app) ---------- */
  function cardHtml(){var rc=getRecips();if(!rc.length)rc=[{name:"",phone:""}];
    return'<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap"><h3 style="margin:0;color:#128c4a">🟢 أرقام واتساب للتقارير</h3><span style="font-size:12px;color:#475569">من 1 لـ 5 أرقام · بتتحفظ للشركة دي وتظهر في لوحة واتساب في شاشة الدخول</span></div>'+
    '<div id="igWaRows" style="display:flex;flex-direction:column;gap:8px;margin-top:12px">'+rc.map(rowHtml).join("")+'</div>'+
    '<div style="display:flex;gap:8px;margin-top:12px;flex-wrap:wrap"><button type="button" class="btn sm" id="igWaAdd">➕ رقم</button><button type="button" class="btn sm" id="igWaSave" style="background:#128c4a;color:#fff;font-weight:800">💾 حفظ الأرقام</button></div>'}
  function rowHtml(r){return'<div class="igwa-row" style="display:flex;gap:8px;align-items:center;flex-wrap:wrap"><input class="igwa-name" placeholder="الاسم" value="'+esc(r.name)+'" style="flex:1 1 140px;min-width:120px"><input class="igwa-phone" dir="ltr" inputmode="tel" placeholder="01xxxxxxxxx" value="'+esc(r.phone)+'" style="flex:1 1 160px;min-width:140px"><button type="button" class="btn sm igwa-del" title="مسح">🗑</button></div>'}
  function wire(card){card.querySelector("#igWaAdd").onclick=function(){var box=card.querySelector("#igWaRows");if(box.children.length>=5)return t("أقصى حاجة 5 أرقام","err");box.insertAdjacentHTML("beforeend",rowHtml({name:"",phone:""}))};
    card.addEventListener("click",function(e){var d=e.target.closest&&e.target.closest(".igwa-del");if(!d)return;var box=card.querySelector("#igWaRows");if(box.children.length<=1){d.parentNode.querySelectorAll("input").forEach(function(i){i.value=""});return}d.parentNode.remove()});
    card.querySelector("#igWaSave").onclick=function(){var out=[],bad=[];card.querySelectorAll(".igwa-row").forEach(function(row,i){var n=row.querySelector(".igwa-name").value.trim(),ph=row.querySelector(".igwa-phone").value.trim();if(!n&&!ph)return;var np=normPhone(ph);if(!np){bad.push(i+1);return}out.push({name:n||("رقم "+(out.length+1)),phone:np})});
      if(bad.length)return t("الرقم في السطر "+bad.join("، ")+" مش مظبوط","err");if(!out.length)return t("لازم رقم واحد على الأقل","err");if(out.length>5)return t("أقصى حاجة 5 أرقام","err");
      try{state.settings=state.settings||{};state.settings.waRecipients=out}catch(e){}try{localStorage.setItem(lsKey(),JSON.stringify(out))}catch(e){}try{if(typeof save==="function")save()}catch(e){}try{scheduleSync()}catch(e){}
      card.innerHTML=cardHtml();wire(card);t("✓ اتحفظت "+out.length+" أرقام للشركة","ok")}}
  function inject(){if(document.getElementById("igWaCard"))return;var tgBox=document.getElementById("tgChatsListBox");if(!tgBox)return;try{if(typeof isAdmin==="function"&&!isAdmin())return}catch(e){}var tc=tgBox.closest(".card");if(!tc||!tc.parentNode)return;var c=document.createElement("div");c.className="card";c.id="igWaCard";c.style.cssText="margin-top:16px;border:2px solid #25d366";c.innerHTML=cardHtml();tc.parentNode.insertBefore(c,tc.nextSibling);wire(c)}
  try{new MutationObserver(function(){try{inject()}catch(e){}}).observe(document.documentElement,{childList:true,subtree:true})}catch(e){}
  /* keep the local cache in step with what the company settings hold */
  setInterval(function(){try{var st=typeof state!=="undefined"&&state&&state.settings;if(st&&Array.isArray(st.waRecipients))localStorage.setItem(lsKey(),JSON.stringify(st.waRecipients))}catch(e){}},5000);
})();

/* ===== 43: Enter in the account / cost-center search of account statement, trial balance and cost-center reports runs the report right away ===== */
(function(){
  var MAP=[[/^glAcP[FT]$|^glAc(From|To)$/,"glAc"],[/^glTbP[FT]$|^glTb(From|To)$/,"glTb"],[/^glCcs(AF|AT|CF|CT|From|To)$/,"glCcs"],[/^glCcx(AF|AT|CF|CT|From|To)$/,"glCcx"],[/^glM_acx_(af|at|cf|ct|from|to)$/,"mini:acx"]];
  function pfxOf(id){for(var i=0;i<MAP.length;i++)if(MAP[i][0].test(String(id||"")))return MAP[i][1];return null}
  window.igRptPfxOf=pfxOf;
  var T=null;
  function runFor(p){clearTimeout(T);T=setTimeout(function(){try{
    if(p.indexOf("mini:")===0){var mk=p.slice(5),ms=typeof glMiniState==="function"?glMiniState(mk):null;if(ms&&ms.dest==="print"){try{toast("اتختار. علشان التقرير يظهر بانتر خلّي جهة التقرير «عرض»","warn")}catch(e){}return}if(typeof glMiniRun==="function")glMiniRun(mk);return}
    if(p!=="glAc"){var act=document.querySelector('button.active[onclick^="'+p+'SetDest("]');var oc=act?act.getAttribute("onclick")||"":"";if(/'(excel|print)'/.test(oc)){try{toast("اتختار. علشان التقرير يظهر بانتر خلّي جهة التقرير «عرض»","warn")}catch(e){}return}}
    var fn=window[p+"Run"];if(typeof fn==="function")fn()}catch(e){console.warn(e)}},80)}
  window.igRptRunFor=runFor;
  var _k=window.igApKey;
  if(typeof _k==="function"&&!_k.__ig43){var w=function(e,id){var r=_k.apply(this,arguments);try{if(e&&e.key==="Enter"&&!e.isComposing){var p=pfxOf(id);if(p)runFor(p)}}catch(x){}return r};w.__ig43=1;window.igApKey=w}
  document.addEventListener("keydown",function(e){if(e.key!=="Enter"||e.isComposing)return;var t=e.target;if(!t||t.tagName!=="INPUT"||t.type!=="date")return;var p=pfxOf(t.id);if(!p)return;e.preventDefault();try{t.dispatchEvent(new Event("change",{bubbles:true}))}catch(x){}runFor(p)},true);
})();

/* ===== 44: cost-center account analysis (acx) laid out like the account statement: one-line header bar + packed filters ===== */
(function(){
  var _rm=window.glRenderMini;
  if(typeof _rm!=="function"||_rm.__ig44)return;
  function esc(v){return typeof glEsc==="function"?glEsc(v):String(v==null?"":v)}
  function yearSel(){try{var ys=(typeof glState!=="undefined"&&glState.years)||[];if(!ys.length)return"";var cur=typeof glActiveYearId!=="undefined"?glActiveYearId:null;
    return'<select class="gl-year-sel tbh-year" onchange="glSwitchYear(this.value)" title="اختيار السنة المالية"><option value="">كل السنوات</option>'+ys.slice().sort(function(a,b){return String(b.start_date||"").localeCompare(String(a.start_date||""))}).map(function(y){return'<option value="'+y.id+'" '+(cur===y.id?"selected":"")+'>'+esc(y.year_code)+" "+(y.status==="closed"?"(مغلقة)":"")+"</option>"}).join("")+"</select>"}catch(e){return""}}
  var w=function(k){var h=_rm.apply(this,arguments);if(k!=="acx")return h;try{
    var f=glMiniState(k),m=GL_MINI[k],sum=m.sum(f),col=!!f._collapsed;
    h=h.replace('<span class="gltb-badge" id="glM_'+k+'_sum">','<span class="gltb-badge">');
    var bar='<div class="tbh-bar no-print igacx-bar" id="glM_'+k+'_bar"><div class="tbh-r"><span class="tbh-ttl">🎯 '+esc(m.title)+'</span><span class="tbh-chip" id="glM_'+k+'_sum" title="'+esc(sum)+'">'+esc(sum)+'</span><button type="button" class="tbh-cr" onclick="glRptToggle(\''+k+'\');this.textContent=document.getElementById(\'glM_'+k+'_card\').classList.contains(\'collapsed\')?\'▲\':\'▼\'" title="طي/فتح الفلاتر" aria-label="طي/فتح الفلاتر">'+(col?"▲":"▼")+'</button></div><div class="tbh-m">'+yearSel()+'</div><div class="tbh-l"><button type="button" class="btn ghost sm" onclick="glGoHome()" title="الرجوع للحسابات العامة"><span class="lbl-full">← الرجوع للحسابات العامة</span><span class="lbl-short" aria-hidden="true">←</span></button><button type="button" class="gl-refresh-btn" onclick="glLoad(true)" title="تحديث البيانات" aria-label="تحديث"><span class="ri">↻</span></button></div></div>';
    var i=h.indexOf('<div class="gltb-card tbf');if(i>=0)h=h.slice(0,i)+bar+"\n  "+h.slice(i)}catch(e){console.warn(e)}return h};
  w.__ig44=1;window.glRenderMini=w;
})();

/* ===== 45: balance sheet / income statement header in one slim bar like the account statement ===== */
(function(){
  var _f=window.glFinFilterCard;
  if(typeof _f!=="function"||_f.__ig45)return;
  function esc(v){return typeof glEsc==="function"?glEsc(v):String(v==null?"":v)}
  function dmy(d){try{return glFinDmy(d)}catch(e){return String(d||"")}}
  function yearSel(){try{var ys=(typeof glState!=="undefined"&&glState.years)||[];if(!ys.length)return"";var cur=typeof glActiveYearId!=="undefined"?glActiveYearId:null;
    return'<select class="gl-year-sel tbh-year" onchange="glSwitchYear(this.value)" title="اختيار السنة المالية"><option value="">كل السنوات</option>'+ys.slice().sort(function(a,b){return String(b.start_date||"").localeCompare(String(a.start_date||""))}).map(function(y){return'<option value="'+y.id+'" '+(cur===y.id?"selected":"")+'>'+esc(y.year_code)+" "+(y.status==="closed"?"(مغلقة)":"")+"</option>"}).join("")+"</select>"}catch(e){return""}}
  var w=function(kind,f){var h=_f.apply(this,arguments);try{
    var inc=kind==="income";f=f||{};
    var sum=(inc?"من "+dmy(f.from)+" إلى "+dmy(f.to):"كما في "+dmy(f.asOf))+" · مستوى "+(Number(f.level)||4);
    var bar='<div class="tbh-bar no-print igfin-bar" id="glFinBar"><div class="tbh-r"><span class="tbh-ttl">'+(inc?"📈 قائمة الدخل":"⚖ قائمة المركز المالي")+'</span><span class="tbh-chip" title="'+esc(sum)+'">'+esc(sum)+'</span></div><div class="tbh-m">'+yearSel()+'</div><div class="tbh-l"><button type="button" class="btn ghost sm" onclick="glGoHome()" title="الرجوع للحسابات العامة"><span class="lbl-full">← الرجوع للحسابات العامة</span><span class="lbl-short" aria-hidden="true">←</span></button><button type="button" class="gl-refresh-btn" onclick="glLoad(true)" title="تحديث البيانات" aria-label="تحديث"><span class="ri">↻</span></button></div></div>';
    var i=h.indexOf('<section class="fxf">');if(i>=0)h=h.slice(0,i)+bar+h.slice(i)}catch(e){console.warn(e)}return h};
  w.__ig45=1;window.glFinFilterCard=w;
})();

/* 49: journal entry — resizable columns (saved), styling hook */
(function(){
  if(window.__ig49)return;window.__ig49=1;
  var KEY="igJeColW1";
  function load(){try{return JSON.parse(localStorage.getItem(KEY)||"{}")||{}}catch(e){return{}}}
  function save(o){try{localStorage.setItem(KEY,JSON.stringify(o))}catch(e){}}
  function apply(th,w){th.style.width=w+"px";th.style.minWidth=w+"px";th.style.maxWidth=w+"px"}
  function clear(th){th.style.width="";th.style.minWidth="";th.style.maxWidth=""}
  function init(tb){
    if(!tb||tb.__ig49)return;tb.__ig49=1;tb.classList.add("igje");
    var ths=tb.querySelectorAll("thead th"),W=load(),rtl=getComputedStyle(tb).direction==="rtl";
    ths.forEach(function(th,i){
      var k=(th.textContent||"").replace(/[*\s]+/g,"")||("c"+i);
      th.classList.add("igje-c"+i);
      if(W[k])apply(th,W[k]);
      if(i===0)return;
      var h=document.createElement("span");h.className="igje-rz";h.title="اسحب لتغيير عرض العمود — دبل كليك يرجّعه زي الأول";
      th.appendChild(h);
      h.addEventListener("pointerdown",function(e){
        e.preventDefault();e.stopPropagation();
        var x0=e.clientX,w0=th.getBoundingClientRect().width;
        try{h.setPointerCapture(e.pointerId)}catch(_){}
        document.body.classList.add("igje-drag");
        function mv(ev){var dx=(rtl?(x0-ev.clientX):(ev.clientX-x0));apply(th,Math.max(50,Math.round(w0+dx)))}
        function up(){h.removeEventListener("pointermove",mv);h.removeEventListener("pointerup",up);h.removeEventListener("pointercancel",up);document.body.classList.remove("igje-drag");var o=load();o[k]=Math.round(th.getBoundingClientRect().width);save(o)}
        h.addEventListener("pointermove",mv);h.addEventListener("pointerup",up);h.addEventListener("pointercancel",up);
      });
      h.addEventListener("dblclick",function(e){e.preventDefault();e.stopPropagation();clear(th);var o=load();delete o[k];save(o)});
    });
  }
  window.igJeInit=init;
  var orig=window.glEntryAddRow;
  if(typeof orig==="function"&&!orig.__ig49){
    var w=function(){var tr=orig.apply(this,arguments);try{init(tr&&tr.closest&&tr.closest("table.gl-entry-table"))}catch(e){}return tr};
    w.__ig49=1;window.glEntryAddRow=w;
  }
})();

/* 51: posted entries — slim header bar, aligned action buttons, resizable columns (saved) */
(function(){
  if(window.__ig51)return;window.__ig51=1;
  function esc(v){return typeof glEsc==="function"?glEsc(v):String(v==null?"":v)}
  /* generic column resize: handle on each th's end edge, width saved per key */
  function colRz(tb,key){
    if(!tb||tb.__igrz)return;tb.__igrz=1;tb.classList.add("igrz");
    var KEY="igRz:"+key,rtl=getComputedStyle(tb).direction==="rtl";
    function load(){try{return JSON.parse(localStorage.getItem(KEY)||"{}")||{}}catch(e){return{}}}
    function save(o){try{localStorage.setItem(KEY,JSON.stringify(o))}catch(e){}}
    function apply(th,w){th.style.width=w+"px";th.style.minWidth=w+"px";th.style.maxWidth=w+"px"}
    var W=load();
    tb.querySelectorAll("thead th").forEach(function(th,i){
      var k=(th.textContent||"").replace(/[*\s]+/g,"")||("c"+i);
      if(W[k])apply(th,W[k]);
      if(th.querySelector("input"))return;
      var h=document.createElement("span");h.className="igrz-h";h.title="اسحب لتغيير عرض العمود — دبل كليك يرجّعه زي الأول";
      th.appendChild(h);
      h.addEventListener("click",function(e){e.stopPropagation()});
      h.addEventListener("pointerdown",function(e){
        e.preventDefault();e.stopPropagation();
        var x0=e.clientX,w0=th.getBoundingClientRect().width;
        try{h.setPointerCapture(e.pointerId)}catch(_){}
        document.body.classList.add("igje-drag");
        function mv(ev){apply(th,Math.max(50,Math.round(w0+(rtl?(x0-ev.clientX):(ev.clientX-x0)))))}
        function up(){h.removeEventListener("pointermove",mv);h.removeEventListener("pointerup",up);h.removeEventListener("pointercancel",up);document.body.classList.remove("igje-drag");var o=load();o[k]=Math.round(th.getBoundingClientRect().width);save(o)}
        h.addEventListener("pointermove",mv);h.addEventListener("pointerup",up);h.addEventListener("pointercancel",up);
      });
      h.addEventListener("dblclick",function(e){e.preventDefault();e.stopPropagation();th.style.width=th.style.minWidth=th.style.maxWidth="";var o=load();delete o[k];save(o)});
    });
  }
  window.igColRz=colRz;
  function scan(){var t=document.querySelector("#glPostedTable table.glp-t");if(t&&!t.__igrz)colRz(t,"posted")}
  var pend=0;
  try{new MutationObserver(function(){if(pend)return;pend=1;requestAnimationFrame(function(){pend=0;scan()})}).observe(document.body,{childList:true,subtree:true})}catch(e){}
  /* slim header bar */
  function yearSel(){try{var ys=(typeof glState!=="undefined"&&glState.years)||[];if(!ys.length)return"";var cur=typeof glActiveYearId!=="undefined"?glActiveYearId:null;
    return'<select class="gl-year-sel tbh-year" onchange="glSwitchYear(this.value)" title="اختيار السنة المالية"><option value="">كل السنوات</option>'+ys.slice().sort(function(a,b){return String(b.start_date||"").localeCompare(String(a.start_date||""))}).map(function(y){return'<option value="'+y.id+'" '+(cur===y.id?"selected":"")+'>'+esc(y.year_code)+" "+(y.status==="closed"?"(مغلقة)":"")+"</option>"}).join("")+"</select>"}catch(e){return""}}
  var _r=window.glRenderPostedEntries;
  if(typeof _r==="function"&&!_r.__ig51){
    var w=function(){var h=_r.apply(this,arguments);try{
      var n=0;try{n=glState.entries.filter(function(e){return e.status==="posted"}).length}catch(_){}
      var bar='<div class="tbh-bar no-print igpost-bar" id="glPostedBar"><div class="tbh-r"><span class="tbh-ttl">📗 القيود المُرحّلة</span><span class="tbh-chip">'+n+' قيد مرحّل</span></div><div class="tbh-m">'+yearSel()+'</div><div class="tbh-l"><button type="button" class="btn ghost sm" onclick="glGoHome()" title="الرجوع للحسابات العامة"><span class="lbl-full">← الرجوع للحسابات العامة</span><span class="lbl-short" aria-hidden="true">←</span></button><button type="button" class="gl-refresh-btn" onclick="glLoad(true)" title="تحديث البيانات" aria-label="تحديث"><span class="ri">↻</span></button></div></div>';
      var i=h.indexOf('<div class="glp-bar">');if(i>=0)h=h.slice(0,i)+bar+h.slice(i)}catch(e){console.warn(e)}return h};
    w.__ig51=1;window.glRenderPostedEntries=w;
  }
})();

/* 52b: sale order approval: «عرض» opens the same sale order print, and «إجمالي المتأخرات» column for whoever can see the overdue report */
(function(){
  function canOv(){try{return typeof canView==="function"&&!!canView("overdueSummary")}catch(e){return false}}
  function ovMap(){var m=new Map;try{var d=typeof overdueTodayStr==="function"?overdueTodayStr():"";overdueSummaryRows(d).forEach(function(x){m.set(String(x.customer||""),+x.amount||0)})}catch(e){}return m}
  function fmt(v){try{return typeof acctM==="function"?acctM(v):Number(v).toLocaleString("en-US",{minimumFractionDigits:2,maximumFractionDigits:2})}catch(e){return String(v)}}
  function post(){var tb=document.getElementById("saBody");if(!tb)return;var tbl=tb.closest("table");if(!tbl)return;var ok=canOv();
    var hr=tbl.querySelector("thead tr");var oth=hr&&hr.querySelector("th.igsa-odh");
    if(ok&&hr&&!oth){var ths=[].slice.call(hr.children),ref=null;ths.forEach(function(t){if((t.textContent||"").trim()==="رصيد المديونية")ref=t});var th=document.createElement("th");th.className="igsa-odh";th.textContent="إجمالي المتأخرات";th.title="المتأخر على العميل لحد النهارده بنفس حساب تقرير إجمالي المتأخرات";if(ref)ref.after(th);else hr.appendChild(th)}
    if(!ok&&oth)oth.remove();
    var map=ok?ovMap():null,orders=(window.state&&state.saleOrders)||[];
    [].slice.call(tb.children).forEach(function(tr){var one=tr.querySelector("td[colspan]");if(one){if(ok)one.setAttribute("colspan","12");return}
      var a=tr.querySelector('td[data-l="رقم الأمر"] a[onclick^="saOpenOrder"]');var oc=a&&a.getAttribute("onclick")||"";
      var act=tr.querySelector('td[data-l="إجراء"]');
      if(act&&oc&&!act.querySelector(".igsa-view")&&typeof window.igTrackOrderReport==="function"){var b=document.createElement("button");b.type="button";b.className="btn ghost sm igsa-view";b.title="عرض وطباعة أمر البيع بالأسعار (عرض فقط)";b.textContent="👁 عرض";b.setAttribute("onclick",oc.replace("saOpenOrder(","igTrackOrderReport(").replace(/;?\s*return false;?\s*$/,""));act.insertBefore(b,act.firstChild)}
      if(ok&&!tr.querySelector("td.igsa-od")){var m=/saOpenOrder\('([^']*)'\)/.exec(oc);var id=m?m[1]:"";var o=null;for(var i=0;i<orders.length;i++){if(String(orders[i].id)===id){o=orders[i];break}}
        var v=o?(map.get(String(o.customer||""))||0):0;var td=document.createElement("td");td.setAttribute("data-l","إجمالي المتأخرات");td.className="igsa-od"+(v>0?" on":"");td.textContent=v>0?fmt(v):"—";
        var ref2=tr.querySelector('td[data-l="رصيد المديونية"]');if(ref2)ref2.after(td);else tr.appendChild(td)}})}
  function wrap(){var o=window.saRender;if(typeof o!=="function"||o.__ig52)return;var w=function(){var r=o.apply(this,arguments);try{post()}catch(e){}return r};w.__ig52=1;window.saRender=w;try{saRender=w}catch(e){}}
  wrap();setTimeout(wrap,0);
})();

/* 52c: app footer (developer name + quick tools) back on desktop where no report header replaces it */
(function(){
  var REP="#content .tbmh,#content .glra-master,#content .trade-report,#content .igrph";
  function fix(){var bar=document.getElementById("igDevBar");if(!bar)return;var b=document.body;
    var want=window.innerWidth>=901&&!document.querySelector(REP)&&!document.querySelector(".qt-terms-pop[open]");
    if(!want){b.classList.remove("ig-devshow");return}
    if(b.classList.contains("ig-devshow"))return;
    if(getComputedStyle(bar).display==="none")b.classList.add("ig-devshow")}
  igPoll(function(){try{fix()}catch(e){}},800);
})();

/* 53: إشعار أمر البيع للاعتماد فيه الكمية والأصناف والقيمة */
(function(){var o=window.igPushSendApproval;if(typeof o!=="function"||o.__ig53)return;
function qtyLine(rec){var t=new Map;(rec&&rec.items||[]).forEach(function(it){var q=NaN,u="";try{q=parseFloat(String(uomLineShown(it.diameter,it)||0).replace(",","."))}catch(e){}if(!isFinite(q)||q<=0)q=Number(it.qty)||0;try{u=String(uomLineName(it.diameter,it)||"")}catch(e){}if(q>0)t.set(u,(t.get(u)||0)+q)});var p=[];t.forEach(function(v,u){p.push((Math.round(v*1000)/1000).toLocaleString("en-US")+(u?" "+u:""))});return p.join(" + ")}
function itemsLine(rec){var a=[];(rec&&rec.items||[]).forEach(function(it){var d=String(it.diameter||it.group||"").trim();if(d&&a.indexOf(d)<0)a.push(d)});if(!a.length)return"";return a.slice(0,3).join("، ")+(a.length>3?" +"+(a.length-3):"")}
var w=async function(rec,total,kind){kind=kind||"saleOrder";if(kind!=="saleOrder")return o.apply(this,arguments);try{var title=IG_PUSH_APPR_TITLES.saleOrder;var no=String(rec&&rec.orderNo||"").trim(),cust=String(rec&&rec.customer||"").trim();var l1=no?"#"+no:"";if(cust)l1+=(l1?" — ":"")+cust;var lines=[l1];var q="",its="";try{q=qtyLine(rec)}catch(e){}try{its=itemsLine(rec)}catch(e){}if(q||its)lines.push("📦 "+[q,its].filter(Boolean).join(" • "));var tt=total;if(tt==null){try{tt=igSoApprTotal(rec)}catch(e){}}if(tt!=null&&Number(tt)>0)lines.push("💰 "+Number(tt).toLocaleString("en-US",{maximumFractionDigits:2})+" ج.م");var body=lines.filter(Boolean).join("\n");var tag="ig-so-appr-"+String(rec&&rec.id||no||"x");var d=await igPushServerSendRaw("approvers",{title:title,body:body,url:"/",tag:tag});if(d&&d.__status===400)return await igPushServerSend("cheques",{title:title,body:body,url:"/",tag:tag});return d&&d.sent||0}catch(e){return 0}};
w.__ig53=1;window.igPushSendApproval=w;try{igPushSendApproval=w}catch(e){}})();

/* 54: مواعيد ملخص المتأخرات من جوه البرنامج (جدول notify_schedule) */
(function(){
var KINDS=[["cust","⏰ أقساط العملاء المتأخرة"],["chq","🧾 الشيكات المستحقة"],["pur","🧾 فواتير المشتريات المتأخرة"]];
var DEF={"cust-1":"10:00","chq-1":"10:30","pur-1":"11:00","cust-2":"17:00","chq-2":"17:30","pur-2":"18:00"};
var DAYS=[[6,"سبت"],[0,"حد"],[1,"اتنين"],[2,"تلات"],[3,"أربع"],[4,"خميس"],[5,"جمعة"]];
var ST={co:null,rows:null,err:"",loading:false};
function esc(x){try{return escapeHtml(x)}catch(e){return String(x==null?"":x)}}
function canEd(){try{return !!can("settings","edit")}catch(e){return false}}
function co(){try{return (typeof CUR_CO!=="undefined"&&CUR_CO)?String(CUR_CO):""}catch(e){return""}}
function hm(t){var m=String(t||"").match(/^(\d{1,2}):(\d{2})/);return m?(("0"+m[1]).slice(-2)+":"+m[2]):""}
function t12(t){var v=hm(t);if(!v)return"—";var h=+v.slice(0,2),mi=v.slice(3);return (h%12||12)+(mi!=="00"?":"+mi:"")+" "+(h<12?"ص":"م")}
function get(kind,run){var r=(ST.rows||[]).find(function(x){return x.kind===kind&&+x.run_no===run});return{t:hm(r?r.send_time:DEF[kind+"-"+run]),on:r?r.enabled!==false:true}}
function days(){var r=(ST.rows||[]).find(function(x){return Array.isArray(x.days)&&x.days.length});return r?r.days.map(Number):[0,1,2,3,4,5,6]}
function summary(){var out=[];KINDS.forEach(function(k){var a=get(k[0],1),b=get(k[0],2),ts=[a.on?t12(a.t):"",b.on?t12(b.t):""].filter(Boolean);out.push(k[1].replace(/^\S+\s/,"")+": "+(ts.length?ts.join(" و "):"موقوف"))});return out.join(" — ")}
async function load(){var c=co();ST.co=c;if(!c||c==="*"){ST.rows=null;ST.err="choose";render();return}ST.loading=true;render();try{var r=await sb.from("notify_schedule").select("kind,run_no,send_time,enabled,days").eq("company_id",c);if(r.error)throw r.error;ST.rows=r.data||[];ST.err=""}catch(e){ST.rows=null;var msg=String(e&&(e.message||e)||"");ST.err=(String(e&&e.code||"")==="42P01"||String(e&&e.code||"")==="PGRST205"||/notify_schedule/.test(msg))?"missing":"fail"}ST.loading=false;render()}
function render(){var box=document.getElementById("igNsBox");if(!box)return;var ed=canEd()&&ST.err===""&&ST.co&&ST.co!=="*",dis=ed?"":" disabled",h="";
h+='<div class="igns-head"><b>🕒 مواعيد إرسال الملخص</b><span class="igns-co">'+(ST.co&&ST.co!=="*"?"شركة "+esc(ST.co):"")+'</span></div>';
if(ST.loading){box.innerHTML=h+'<div class="igns-note">جاري التحميل…</div>';return}
if(ST.err==="choose")h+='<div class="igns-note warn">اختار شركة الأول (مش العرض المجمّع) عشان تظبط مواعيدها.</div>';
else if(ST.err==="missing")h+='<div class="igns-note warn">تغيير المواعيد محتاج تفعيل على السيرفر الأول. المواعيد الحالية الثابتة ظاهرة تحت.</div>';
else if(ST.err==="fail")h+='<div class="igns-note warn">تعذّر تحميل المواعيد من السيرفر. جرّب تاني.</div>';
h+='<table class="igns-t"><thead><tr><th>الملخص</th><th>الإرسال الأول</th><th>الإرسال التاني</th></tr></thead><tbody>';
KINDS.forEach(function(k){h+='<tr><td class="igns-k">'+esc(k[1])+'</td>';[1,2].forEach(function(run){var v=get(k[0],run);h+='<td><label class="igns-cell"><input type="checkbox" data-k="'+k[0]+'" data-r="'+run+'" class="igns-on"'+(v.on?" checked":"")+dis+'><input type="time" step="300" class="igns-tm" data-k="'+k[0]+'" data-r="'+run+'" value="'+esc(v.t)+'"'+dis+'></label></td>'});h+='</tr>'});
h+='</tbody></table><div class="igns-days"><span>الأيام:</span>';var dd=days();DAYS.forEach(function(d){h+='<label class="igns-day"><input type="checkbox" class="igns-d" value="'+d[0]+'"'+(dd.indexOf(d[0])>=0?" checked":"")+dis+'><span>'+d[1]+'</span></label>'});h+='</div>';
if(ed)h+='<div class="igns-act"><button class="btn" type="button" onclick="igNsSave()">💾 حفظ المواعيد</button><span class="igns-hint">الإشعار بيوصل خلال 5 دقايق من الميعاد. لو ملخص النهارده اتبعت قبل التعديل، الميعاد الجديد يشتغل من بكره.</span></div>';
else if(ST.err==="")h+='<div class="igns-note">التعديل للي معاه صلاحية تعديل الإعدادات بس.</div>';
box.innerHTML=h;try{var p=box.previousElementSibling;while(p&&p.id!=="overdueDigestStatus"&&p.tagName!=="P")p=p.previousElementSibling}catch(e){}
try{var desc=document.getElementById("igNsDesc");if(desc)desc.textContent="السيرفر بيبعت ملخص المتأخرات إشعار على موبايلك تلقائيًا في المواعيد اللي تحت، لكل شركة. لو مفيش متأخرات مفيش إشعار."}catch(e){}
try{igOverdueDigestStatus()}catch(e){}}
window.igNsSave=async function(){if(!canEd())return toast("مش معاك صلاحية تعديل الإعدادات","err");var c=co();if(!c||c==="*")return toast("اختار شركة الأول","err");var box=document.getElementById("igNsBox");if(!box)return;var dd=[].slice.call(box.querySelectorAll(".igns-d:checked")).map(function(x){return +x.value});if(!dd.length)return toast("اختار يوم واحد على الأقل","err");var rows=[],bad=false;KINDS.forEach(function(k){[1,2].forEach(function(run){var tm=box.querySelector('.igns-tm[data-k="'+k[0]+'"][data-r="'+run+'"]'),on=box.querySelector('.igns-on[data-k="'+k[0]+'"][data-r="'+run+'"]');var t=hm(tm&&tm.value);if(!t){bad=true;return}rows.push({company_id:c,kind:k[0],run_no:run,send_time:t,enabled:!!(on&&on.checked),days:dd,updated_at:new Date().toISOString()})})});if(bad)return toast("في ميعاد فاضي أو غلط","err");try{var r=await sb.from("notify_schedule").upsert(rows,{onConflict:"company_id,kind,run_no"});if(r.error)throw r.error;toast("تم حفظ مواعيد الملخص ✓","ok");try{audit("edit","تعديل مواعيد ملخص المتأخرات — "+summary())}catch(e){}await load()}catch(e){toast("تعذّر الحفظ: "+(e.message||e),"err")}};
var oStat=window.igOverdueDigestStatus;
if(typeof oStat==="function"&&!oStat.__ig54){var w=function(){var el=document.getElementById("overdueDigestStatus");if(!el||!document.getElementById("igNsBox"))return oStat.apply(this,arguments);var sent=false;try{sent=!!igOverdueMarked()}catch(e){}el.textContent=sent?"✅ ملخص النهاردة اتبعت.":"⏳ لسه ما اتبعتش — المواعيد: "+summary()+". زر التجربة بيبعت الملخص الكامل دلوقتي."};w.__ig54=1;window.igOverdueDigestStatus=w;try{igOverdueDigestStatus=w}catch(e){}}
function inject(){var st=document.getElementById("overdueDigestStatus");if(!st)return;var box=document.getElementById("igNsBox");if(!box){var desc=st.previousElementSibling;if(desc&&desc.tagName==="P"&&!desc.id)desc.id="igNsDesc";box=document.createElement("div");box.id="igNsBox";box.className="igns";st.parentNode.insertBefore(box,st);load();return}if(co()!==ST.co&&!ST.loading)load()}
igPoll(function(){try{inject()}catch(e){}},800);
})();

/* 55) تقرير المبيعات: زرار PDF وExcel كانوا بيقفوا من غير رسالة لأن srF مش متاحة برا الكود بتاعها */
(function(){
  if(window.__ig55)return;window.__ig55=true;
  var MODES=["detail","customer","monthly","items","price","dues","openorders","matrix"];
  if(typeof window.srF!=="function"){
    window.srF=function(){
      var all=(typeof tradeReportFilters!=="undefined"&&tradeReportFilters)||{};
      var f=all.salesReport||(all.salesReport={});
      if(MODES.indexOf(f.mode)<0)f.mode="detail";
      return f;
    };
  }
})();

/* 56) تقرير المبيعات: الطباعة والإكسل يطلعوا نفس اللي على الشاشة بالظبط (التاب والفلاتر والأعمدة والإجماليات والأقسام المفتوحة) */
(function(){
  if(window.__ig56)return;window.__ig56=true;
  var NAMES={detail:"تفصيلي",customer:"إجمالي لكل عميل",monthly:"مقارنة شهرية",items:"تحليل الأصناف",price:"مقارنة أسعار البيع للعملاء",dues:"أرصدة فواتير العملاء (حسب الفاتورة)",openorders:"أوامر البيع المفتوحة (المتبقي للتسليم)",matrix:"مقارنة الأصناف بالشهور"};
  function E(x){x=x==null?"":String(x);try{if(typeof escapeHtml==="function")return escapeHtml(x)}catch(e){}return x.replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;")}
  function F(){try{return (typeof srF==="function"?srF():(tradeReportFilters.salesReport||{}))||{}}catch(e){return {}}}
  function filterLine(f){
    var p=[];
    p.push("الفترة: "+(f.from||"البداية")+" إلى "+(f.to||"النهاية"));
    if(f.customer)p.push("العميل: "+f.customer);
    if(f.supplier)p.push("المورد: "+f.supplier);
    if(f.clsFrom||f.clsTo)p.push("التصنيف: "+(f.clsFrom||"…")+" إلى "+(f.clsTo||"…"));
    if(f.itemFrom||f.itemTo)p.push("الصنف: "+(f.itemFrom||"…")+" إلى "+(f.itemTo||"…"));
    if(f.supFrom||f.supTo)p.push("المورد: "+(f.supFrom||"…")+" إلى "+(f.supTo||"…"));
    if(String(f.q||"").trim())p.push("بحث: "+String(f.q).trim());
    p.push("وحدة العرض: "+((f.unitMode||"used")==="base"?"الوحدة الأساسية":"الوحدة المستخدمة"));
    return p.map(E).join(" · ");
  }
  function kpiTable(box){
    var ks=[].slice.call(box.querySelectorAll(".kpi"));if(!ks.length)return null;
    var t=function(k,s){var n=k.querySelector(s);return n?n.textContent.replace(/\s+/g," ").trim():""};
    var anySub=ks.some(function(k){return t(k,".sub")});
    var h='<table class="kpi-t"><thead><tr>'+ks.map(function(k){return"<th>"+E(t(k,".lbl"))+"</th>"}).join("")+'</tr></thead><tbody><tr>'+ks.map(function(k){return"<td><b>"+E(t(k,".val"))+"</b></td>"}).join("")+"</tr>"+(anySub?"<tr class=\"sub\">"+ks.map(function(k){return"<td>"+E(t(k,".sub"))+"</td>"}).join("")+"</tr>":"")+"</tbody></table>";
    var d=document.createElement("div");d.innerHTML=h;return d.firstChild;
  }
  window.igSrScreenHtml=function(){
    var live=document.getElementById("tradeReportResults");if(!live)return null;
    var la=[].slice.call(live.querySelectorAll("*"));
    var c=live.cloneNode(true),ca=[].slice.call(c.querySelectorAll("*"));
    var drop=[];
    la.forEach(function(n,i){var tg=n.tagName;if(tg==="BR"||tg==="COL"||tg==="COLGROUP")return;try{if(!n.getClientRects().length)drop.push(ca[i])}catch(e){}});
    drop.forEach(function(n){if(n&&n.parentNode)n.parentNode.removeChild(n)});
    [].slice.call(c.querySelectorAll("button,input,select,textarea,script,style,svg,.sup-sum-bar,.tx-dash-chip,.hint,.spacer")).forEach(function(n){n.parentNode&&n.parentNode.removeChild(n)});
    [].slice.call(c.querySelectorAll(".kpis")).forEach(function(b){var t=kpiTable(b);if(t)b.parentNode.replaceChild(t,b);else b.parentNode.removeChild(b)});
    [].slice.call(c.querySelectorAll(".head")).forEach(function(hd){var h3=hd.querySelector("h3,h2"),cn=hd.querySelector(".count");var tmp=document.createElement("div");tmp.innerHTML=(h3?"<h3>"+E(h3.textContent.trim())+"</h3>":"")+(cn&&cn.textContent.trim()?'<p class="cnt">'+E(cn.textContent.trim())+"</p>":"");while(tmp.firstChild)hd.parentNode.insertBefore(tmp.firstChild,hd);hd.parentNode.removeChild(hd)});
    [].slice.call(c.querySelectorAll("*")).forEach(function(n){["onclick","onkeydown","onchange","oninput","role","tabindex","aria-label","title","id"].forEach(function(a){n.removeAttribute(a)});if(n.tagName==="TABLE"||n.classList.contains("tbl-wrap")||n.classList.contains("card")||n.classList.contains("body")){n.style.minWidth="";n.style.maxHeight="";n.style.overflow=""}if(n.tagName==="A"){var s=document.createElement("span");s.innerHTML=n.innerHTML;n.parentNode.replaceChild(s,n)}});
    var txt=c.textContent.replace(/\s+/g,"");if(!txt||!c.querySelector("table"))return null;
    return c.innerHTML;
  };
  function docHtml(title,f,inner){
    var css="th,thead th,tfoot td,.kpi-t th{-webkit-print-color-adjust:exact!important;print-color-adjust:exact!important}"+
      "body{font-family:Cairo,CairoEmb,'Segoe UI',Tahoma,Arial,sans-serif;color:#1f2937;padding:14px}"+
      "h2{color:#263449;font-size:15px;margin:16px 0 6px}h3{color:#263449;font-size:13.5px;margin:14px 0 4px}"+
      "p{color:#475569;margin:2px 0 8px;font-size:11.5px}p.flt{text-align:center;font-weight:700;color:#334155}p.cnt{font-size:11px}"+
      "table{width:100%;border-collapse:collapse;font-size:11px;margin-bottom:12px}"+
      "th{background:#263449;color:#fff;font-weight:800}th,td{border:1px solid #cbd5e1;padding:6px;text-align:center;vertical-align:middle}"+
      "td{font-weight:700}tbody tr:nth-child(even){background:#f1f5f9}tfoot td{background:#f6ecd0;font-weight:900;border-top:2px solid #9a7410}"+
      ".kpi-t th{background:#3a4b66}.kpi-t td{font-size:12.5px}.kpi-t tr.sub td{font-size:10px;color:#64748b;font-weight:600}"+
      ".chip{border:0;background:none;padding:0;font-weight:800}.card,.body,.tbl-wrap,section{border:0;box-shadow:none;background:none;padding:0;margin:0;overflow:visible}"+
      "@media print{@page{size:A4 landscape;margin:8mm}body{padding:0}tr{break-inside:avoid}thead{display:table-header-group}tfoot{display:table-footer-group}}";
    var head="";try{head=typeof igRepHead==="function"?igRepHead(title):"<h1>"+E(title)+"</h1>"}catch(e){head="<h1>"+E(title)+"</h1>"}
    var html='<!DOCTYPE html><html lang="ar" dir="rtl"><head><meta charset="UTF-8"><title>'+E(title)+"</title><style>"+css+'</style></head><body data-cell-wrap="1">'+head+'<p class="flt">'+filterLine(f)+'</p><p class="flt">تاريخ الاستخراج: '+(new Date).toLocaleDateString("en-GB")+"</p>"+inner+"</body></html>";
    try{if(typeof window.igV7DmyHtml==="function")html=window.igV7DmyHtml(html)}catch(e){}
    return html;
  }
  function install(){
    var prev=window.tradeReportExport;if(typeof prev!=="function"||prev.__ig56)return;
    var w=function(kind,format){
      if(kind!=="salesReport")return prev.apply(this,arguments);
      var inner=null;try{inner=window.igSrScreenHtml()}catch(e){console.warn("sales screen export",e);inner=null}
      if(!inner)return prev.apply(this,arguments);
      var f=F(),mode=String(f.mode||"detail");
      var title=window.__srSA?"مقارنة الأصناف بالشهور":"تقرير المبيعات — "+(NAMES[mode]||mode);
      var base=["تقرير_المبيعات",NAMES[mode]||mode,f.from||"",f.to||""].filter(Boolean).join("_");
      try{base=typeof igSafeFileName==="function"?igSafeFileName(base):base}catch(e){}
      var html=docHtml(title,f,inner);
      if(format==="excel"){igSaveXlsx(html.replace(/[\u200e\u200f]/g,""),base);try{toast("تم تجهيز ملف Excel بنفس اللي على الشاشة","ok")}catch(e){}}
      else openReportPreview(html,title,base,undefined,undefined,f.to||"");
    };
    w.__ig56=true;window.tradeReportExport=w;try{tradeReportExport=w}catch(e){}
  }
  install();
})();

/* 57) تقرير المبيعات (تفصيلي): طباعة وإكسل منسقين — أرقام بفواصل وبولد، كروت الملخص، وسطر إجمالي تحت كل جدول */
(function(){
  if(window.__ig57)return;window.__ig57=true;
  function E(x){x=x==null?"":String(x);try{if(typeof escapeHtml==="function")return escapeHtml(x)}catch(e){}return x.replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;")}
  function M(v){return Number(v||0).toLocaleString("en-US",{minimumFractionDigits:2,maximumFractionDigits:2})}
  function T(v){return Number(v||0).toLocaleString("en-US",{minimumFractionDigits:3,maximumFractionDigits:3})}
  function uNames(m){try{return trUnitNames(m)}catch(e){return"—"}}
  function uCol(m,k){return m&&m.size?Array.from(m.values()).map(function(x){return T(x[k])}).join("<br>"):T(0)}
  function F(){try{return (typeof srF==="function"?srF():(tradeReportFilters.salesReport||{}))||{}}catch(e){return {}}}
  function filterLine(f){
    var p=["الفترة: "+(f.from||"البداية")+" إلى "+(f.to||"النهاية")];
    if(f.customer)p.push("العميل: "+f.customer);
    if(f.supplier)p.push("المورد: "+f.supplier);
    if(f.clsFrom||f.clsTo)p.push("التصنيف: "+(f.clsFrom||"…")+" إلى "+(f.clsTo||"…"));
    if(f.itemFrom||f.itemTo)p.push("الصنف: "+(f.itemFrom||"…")+" إلى "+(f.itemTo||"…"));
    if(f.supFrom||f.supTo)p.push("المورد: "+(f.supFrom||"…")+" إلى "+(f.supTo||"…"));
    if(String(f.q||"").trim())p.push("بحث: "+String(f.q).trim());
    p.push("وحدة العرض: "+((f.unitMode||"used")==="base"?"الوحدة الأساسية":"الوحدة المستخدمة"));
    return p.map(E).join(" · ");
  }
  var CSS="th,thead th,tfoot td,.kpi-t th,.kpi-t td,h3.sec{-webkit-print-color-adjust:exact!important;print-color-adjust:exact!important}"+
    "body{font-family:Cairo,CairoEmb,'Segoe UI',Tahoma,Arial,sans-serif;color:#0f2a52;padding:14px}"+
    "p.flt{text-align:center;font-weight:700;color:#334155;margin:2px 0 6px;font-size:11.5px}"+
    "h3.sec{margin:16px 0 0;padding:7px 12px;background:#0f2a52;color:#fff;font-size:13px;border-radius:8px 8px 0 0;border-bottom:3px solid #d4a017}"+
    "h3.sec small{font-weight:600;color:#e8d7ad;font-size:11px;margin-inline-start:8px}"+
    "table{width:100%;border-collapse:collapse;font-size:11.5px;margin-bottom:10px}"+
    "th{background:#14375e;color:#fff;font-weight:800;white-space:nowrap}"+
    "th,td{border:1px solid #c9d5e3;padding:6px 7px;text-align:center;vertical-align:middle}"+
    "td{font-weight:700}td.n{font-weight:800;direction:ltr;white-space:nowrap;font-variant-numeric:tabular-nums}td.net{color:#0f5132;font-weight:900}td.pos{color:#0f5132}td.neg{color:#b42318}"+
    "tbody tr:nth-child(even) td{background:#f4f7fb}"+
    "tfoot td{background:#fbf3dc;color:#0f2a52;font-weight:900;border-top:2.5px solid #d4a017;font-size:12px}"+
    ".kpi-t{margin:10px 0 4px}.kpi-t th{background:#fff8e6;color:#7a5a00;border-color:#e8d7ad;font-size:10.5px;white-space:normal}"+
    ".kpi-t td{font-size:14px;font-weight:900;color:#0f2a52;border-color:#e8d7ad;direction:ltr}.kpi-t tr.sub td{font-size:10px;color:#64748b;font-weight:700;direction:rtl}"+
    "@media print{@page{size:A4 landscape;margin:8mm}body{padding:0}tr{break-inside:avoid}thead{display:table-header-group}tfoot{display:table-footer-group}}";
  window.igSrDetailDoc=function(){
    var rows=[];try{rows=tradeReportRows("salesReport")||[]}catch(e){rows=[]}
    if(!rows.length)return null;
    var f=F(),cur="جنيه";try{cur=state.settings.currency||"جنيه"}catch(e){}
    var sum=function(k){return rows.reduce(function(a,r){return a+(+r[k]||0)},0)};
    var title="تقرير المبيعات حسب أوامر البيع";
    var PF=null;try{if(typeof window.igSrProfitOn==="function"&&window.igSrProfitOn())PF=window.igSrProfitData(rows)}catch(e){PF=null}
    var cards=[["عدد أوامر البيع",String(rows.length),"أمر بيع"],["إجمالي الكمية المطلوبة",T(sum("qty")),"طن"],["الكمية الفعلية",T(sum("weight")),"طن"],["قيمة البيع قبل الضريبة",M(sum("subtotal")),cur],["خصم تجاري",M(sum("tradeDiscount")),cur],["الضريبة",M(sum("tax")),cur],["ضريبة الخصم (أ.ت.ص)",M(sum("discount")),cur],["صافي المبيعات",M(sum("net")),cur]];
    if(PF){cards.push(["إجمالي الشراء (قبل الضريبة)",M(PF.buy),cur]);cards.push(["إجمالي الربح (قبل الضرائب)",M(PF.profit),cur])}
    var kpi='<table class="kpi-t"><thead><tr>'+cards.map(function(c){return"<th>"+E(c[0])+"</th>"}).join("")+"</tr></thead><tbody><tr>"+cards.map(function(c){return"<td>"+c[1]+"</td>"}).join("")+'</tr><tr class="sub">'+cards.map(function(c){return"<td>"+E(c[2])+"</td>"}).join("")+"</tr></tbody></table>";
    var head=["تاريخ الأمر","رقم أمر البيع","العميل","المورد","الوحدة","الكمية المطلوبة","الكمية الفعلية","قبل الضريبة","خصم تجاري","الضريبة","ضريبة الخصم","صافي المبيعات","متوسط سعر البيع للطن (شامل الضريبة)"].concat(PF?["متوسط سعر الشراء للطن (شامل الضريبة)","الشراء (قبل الضريبة)","الربح"]:[]).concat(["الحالة"]);
    var AV=function(v){return v==null?"—":M(v)};var AS=function(r){var v=null;try{v=window.igSrAvgSale(r)}catch(e){}return'<td class="n">'+AV(v)+"</td>"};
    var pc=function(i){if(!PF)return"";var x=PF.list[i];return x&&x.has?'<td class="n">'+AV(x.avgBuy)+'</td><td class="n">'+(x.miss?"⚠ ":"")+M(x.buy)+'</td><td class="n '+(x.profit<0?"neg":"pos")+'">'+M(x.profit)+"</td>":"<td>—</td><td>—</td><td>—</td>"};
    var body=rows.map(function(r,i){return"<tr><td>"+E(r.date||"—")+"</td><td>"+E(r.order||"—")+"</td><td>"+E(r.customer||"—")+"</td><td>"+E(r.supplier||"—")+"</td><td>"+uNames(r.units)+'</td><td class="n">'+uCol(r.units,"qty")+'</td><td class="n">'+uCol(r.units,"weight")+'</td><td class="n">'+M(r.subtotal)+'</td><td class="n">'+M(r.tradeDiscount)+'</td><td class="n">'+M(r.tax)+'</td><td class="n">'+M(r.discount)+'</td><td class="n net">'+M(r.net)+"</td>"+AS(r)+pc(i)+"<td>"+E(r.status||"")+"</td></tr>"}).join("");
    var tu=new Map;try{tu=trUnitMerge(rows)}catch(e){}
    var foot='<tr><td colspan="4">الإجمالي ('+rows.length+' أمر بيع)</td><td>'+uNames(tu)+'</td><td class="n">'+uCol(tu,"qty")+'</td><td class="n">'+uCol(tu,"weight")+'</td><td class="n">'+M(sum("subtotal"))+'</td><td class="n">'+M(sum("tradeDiscount"))+'</td><td class="n">'+M(sum("tax"))+'</td><td class="n">'+M(sum("discount"))+'</td><td class="n">'+M(sum("net"))+"</td>"+'<td class="n">'+AV(window.igSrAvgSaleTotal?window.igSrAvgSaleTotal(rows):null)+"</td>"+(PF?'<td class="n">'+AV(PF.avgBuy)+'</td><td class="n">'+M(PF.buy)+'</td><td class="n">'+M(PF.profit)+"</td>":"")+"<td></td></tr>";
    var orders='<h3 class="sec">ملخص المبيعات حسب أمر البيع<small> · '+rows.length+" أمر بيع</small></h3><table><thead><tr>"+head.map(function(h){return"<th>"+h+"</th>"}).join("")+"</tr></thead><tbody>"+body+"</tbody><tfoot>"+foot+"</tfoot></table>";
    var items=[];try{items=tradeSalesItemRows()||[]}catch(e){items=[]}
    var itemsHtml="";
    if(items.length){
      var hu="";try{hu=trHdrU(items.map(function(x){return x.unit}))}catch(e){}
      var iq=0,iw=0,iv=0;items.forEach(function(x){iq+=+x.qty||0;iw+=+x.weight||0;iv+=+x.value||0});
      var units={};items.forEach(function(x){units[x.unit||""]=1});var oneUnit=Object.keys(units).length===1;
      itemsHtml='<h3 class="sec">تفصيل مبيعات الأصناف والمقاسات<small> · '+((f.unitMode||"used")==="base"?"الوحدة الأساسية":"الوحدة المستخدمة")+" · "+items.length+" صنف</small></h3><table><thead><tr><th>الصنف / المقاس</th><th>الكمية"+hu+"</th><th>الكمية الفعلية"+hu+"</th><th>قيمة البيع</th><th>متوسط سعر الوحدة</th></tr></thead><tbody>"+
        items.map(function(x){return"<tr><td>"+E(x.name)+'</td><td class="n">'+T(x.qty)+'</td><td class="n">'+T(x.weight)+'</td><td class="n">'+M(x.value)+'</td><td class="n">'+M(x.avg)+"</td></tr>"}).join("")+
        '</tbody><tfoot><tr><td>الإجمالي ('+items.length+' صنف)</td><td class="n">'+(oneUnit?T(iq):"—")+'</td><td class="n">'+(oneUnit?T(iw):"—")+'</td><td class="n">'+M(iv)+'</td><td class="n">'+(oneUnit&&iw?M(iv/iw):"—")+"</td></tr></tfoot></table>";
    }
    var hd="";try{hd=typeof igRepHead==="function"?igRepHead(title):"<h1>"+E(title)+"</h1>"}catch(e){hd="<h1>"+E(title)+"</h1>"}
    var html='<!DOCTYPE html><html lang="ar" dir="rtl"><head><meta charset="UTF-8"><title>'+E(title)+"</title><style>"+CSS+'</style></head><body data-cell-wrap="1">'+hd+'<p class="flt">'+filterLine(f)+'</p><p class="flt">تاريخ الاستخراج: '+(new Date).toLocaleDateString("en-GB")+"</p>"+kpi+orders+itemsHtml+"</body></html>";
    try{if(typeof window.igV7DmyHtml==="function")html=window.igV7DmyHtml(html)}catch(e){}
    return {html:html,title:title,f:f};
  };
  function install(){
    var prev=window.tradeReportExport;if(typeof prev!=="function"||prev.__ig57)return;
    var w=function(kind,format){
      if(kind!=="salesReport"||window.__srSA)return prev.apply(this,arguments);
      var f=F();if(String(f.mode||"detail")!=="detail")return prev.apply(this,arguments);
      var d=null;try{d=window.igSrDetailDoc()}catch(e){console.warn("sales detail export",e);d=null}
      if(!d){try{toast("لا توجد بيانات مطابقة للتصدير","err")}catch(e){}return}
      var base=["تقرير_المبيعات_حسب_أمر_البيع",f.from||"",f.to||""].filter(Boolean).join("_");
      try{base=typeof igSafeFileName==="function"?igSafeFileName(base):base}catch(e){}
      if(format==="excel"){igSaveXlsx(d.html.replace(/[\u200e\u200f]/g,""),base);try{toast("تم تجهيز ملف Excel المنسق","ok")}catch(e){}}
      else openReportPreview(d.html,d.title,base,undefined,undefined,f.to||"");
    };
    w.__ig57=true;window.tradeReportExport=w;try{tradeReportExport=w}catch(e){}
  }
  install();
})();

/* 58) تقرير المبيعات (تفصيلي): عمود «الشراء» و«الربح» لكل أمر بيع بفلاج تشغيل/إخفاء
   الشراء = سعر الشراء × الوزن الفعلي لبوالص الأمر بعد شيل ضريبة القيمة المضافة (igBuyItemNet)
   الربح = قيمة البيع قبل الضريبة (بعد الخصم التجاري) − الشراء قبل الضريبة. يظهر لمن له رؤية سعر الشراء في البوالص */
(function(){
  if(window.__ig58)return;window.__ig58=true;
  var LS="igSrProfitOn";
  function M(v){return Number(v||0).toLocaleString("en-US",{minimumFractionDigits:2,maximumFractionDigits:2})}
  function allowed(){try{return typeof showBuy==="function"?!!showBuy("shipments"):false}catch(e){return false}}
  window.igSrProfitAllowed=allowed;
  var mem=null;
  window.igSrProfitOn=function(){if(!allowed())return false;if(mem!==null)return mem;try{return localStorage.getItem(LS)==="1"}catch(e){return false}};
  window.igSrProfitToggle=function(){mem=!window.igSrProfitOn();try{localStorage.setItem(LS,mem?"1":"0")}catch(e){}try{renderTradeReport()}catch(e){}};
  function key(no){try{return soKey(no)}catch(e){return String(no||"").trim()}}
  function missOf(s){return (s.items||[]).some(function(it){return (+it.actualWeight||0)>0&&!((+it.buyPrice||0)>0)})}
  function sg(s){return s&&s.isReturn?-1:1}
  /* صافي الشراء من غير ضريبة: بيتقسم من غير تقريب لكل صنف (التقريب في العرض بس) عشان الإجمالي يطابق الإكسيل */
  function netOf(s,g){try{if(typeof shipBuyVatRate==="function"){var r=+shipBuyVatRate(s)||0;return r?g/(1+r/100):g}}catch(e){}try{if(typeof igBuyItemNet==="function")return igBuyItemNet(s,g)}catch(e){}return g}
  function buyOf(s){var b=0;(s.items||[]).forEach(function(it){var g=Math.round(((+it.actualWeight||0)*(+it.buyPrice||0)+Number.EPSILON)*100)/100;b+=sg(s)*netOf(s,g)});return b}
  /* إجمالي الشراء شامل الضريبة ووزنه (للأصناف اللي عليها سعر شراء بس) عشان متوسط سعر الشراء للطن */
  function grossOf(s,o){(s.items||[]).forEach(function(it){var p=+it.buyPrice||0,w=+it.actualWeight||0;if(!(p>0)||!w)return;var g=Math.round((w*p+Number.EPSILON)*100)/100;o.g+=sg(s)*g;o.n=(o.n||0)+sg(s)*netOf(s,g);o.w+=sg(s)*w})}
  /* يرجّع لكل صف في tradeReportRows("salesReport") {buy, has} بنفس ترتيب الصفوف */
  window.igSrBuyFor=function(rows){
    var f=(typeof tradeReportFilters!=="undefined"&&tradeReportFilters.salesReport)||{};
    var dash=f.dashRange&&f.dashRange.from===f.from&&f.dashRange.to===f.to?f.dashRange:null;
    var inDash=function(d){return !!(d.date&&d.date>=dash.from&&d.date<=dash.to)};
    var ships=(typeof state!=="undefined"&&state.shipments)||[],sos=(typeof state!=="undefined"&&state.saleOrders)||[];
    var used=new Set,byOrder=new Map;
    sos.forEach(function(so){var order=String(so.orderNo||"");var docs=ships.filter(function(d){return d.saleOrderId===so.id||order&&key(d.saleOrderNo)===key(order)});if(dash)docs=docs.filter(inDash);docs.forEach(function(d){used.add(d)});if(!docs.length)return;var k="so:"+order;var o=byOrder.get(k)||{buy:0,has:false,miss:false,g:0,w:0,direct:!!(String(so.supplier||"").trim()&&String(so.customer||"").trim())};docs.forEach(function(d){var b=buyOf(d);o.buy+=b;grossOf(d,o);if(missOf(d))o.miss=true;if((d.items||[]).some(function(it){return(+it.buyPrice||0)>0}))o.has=true});byOrder.set(k,o)});
    var loose=new Map;
    ships.forEach(function(s){if(used.has(s))return;var k=String(s.saleOrderNo||"بدون أمر بيع").trim()||"بدون أمر بيع";var o=loose.get(k)||{list:[]};o.list.push(s);loose.set(k,o)});
    return rows.map(function(r){
      if(r.status==="مكتوب يدويًا بالبوليصة"){
        var g=loose.get(String(r.order||"").trim());if(!g)return{buy:0,has:false,g:0,w:0,direct:false};
        var q=String(f.q||"").trim().toLowerCase(),buy=0,has=false,miss=false,gw={g:0,w:0};
        g.list.forEach(function(s){if(dash){if(!inDash(s))return}else{if(f.from&&(!s.date||s.date<f.from))return;if(f.to&&(!s.date||s.date>f.to))return}if(f.customer&&s.customer!==f.customer)return;if(f.supplier&&s.supplier!==f.supplier)return;if(q&&![s.saleOrderNo,s.customer,s.supplier,s.policyNo].some(function(v){return String(v||"").toLowerCase().indexOf(q)>=0}))return;buy+=buyOf(s);grossOf(s,gw);if(missOf(s))miss=true;if((s.items||[]).some(function(it){return(+it.buyPrice||0)>0}))has=true});
        return{buy:0,has:false,miss:false,g:0,w:0,n:0,direct:false};
      }
      var o=byOrder.get("so:"+String(r.order||""));if(o&&!o.direct)return{buy:0,has:false,miss:false,g:0,w:0,n:0,direct:false};return o?{buy:o.buy,has:o.has,miss:o.miss,g:o.g,w:o.w,n:o.n||0,direct:true}:{buy:0,has:false,miss:false,g:0,w:0,direct:false};
    });
  };
  window.igSrProfitData=function(rows){
    var b=window.igSrBuyFor(rows),tb=0,tp=0,n=0,TG=0,TW=0;
    var list=rows.map(function(r,i){var x=b[i]||{buy:0,has:false};if(!x.has)return{has:false,buy:0,profit:0,avgBuy:null,direct:x.direct!==false};var p=(+r.subtotal||0)-x.buy;tb+=x.buy;tp+=Math.round(p*100)/100;n++;TG+=x.g||0;TW+=x.w||0;return{has:true,buy:x.buy,profit:p,miss:!!x.miss,avgBuy:Math.abs(x.w||0)>1e-9?x.g/x.w:null}});
    return{list:list,buy:tb,profit:tp,count:n,avgBuy:Math.abs(TW)>1e-9?TG/TW:null};
  };
  /* متوسط سعر البيع للطن شامل الضريبة (قبل ضريبة الخصم) = (قبل الضريبة + الضريبة) ÷ الكمية الفعلية — للعرض بس، الربح مبيستخدموش */
  window.igSrAvgSale=function(r){var w=+r.weight||0;return Math.abs(w)>1e-9?((+r.subtotal||0)+(+r.tax||0))/w:null};
  window.igSrAvgSaleTotal=function(rows){var v=0,w=0;rows.forEach(function(r){var x=+r.weight||0;if(Math.abs(x)>1e-9){v+=(+r.subtotal||0)+(+r.tax||0);w+=x}});return Math.abs(w)>1e-9?v/w:null};
  var CSS='<style id="igSrProfitCss">.ig-srp-tg{border:1px solid #d4a017;background:#fffbea;color:#7a5a00;border-radius:999px;padding:3px 12px;font:inherit;font-size:11.5px;font-weight:800;cursor:pointer;margin-inline-start:8px}.ig-srp-tg[aria-pressed="true"]{background:#0f2a52;border-color:#0f2a52;color:#fff}.trade-report-table td.ig-srp,.trade-report-table th.ig-srp{background-color:rgba(212,160,23,.07)}.trade-report-table td.ig-srp.pos{color:#0f5132;font-weight:800}.trade-report-table td.ig-srp.neg{color:#b42318;font-weight:800}.trade-report-table td.ig-sra,.trade-report-table th.ig-sra{background-color:rgba(15,42,82,.05);font-weight:800;white-space:nowrap}</style>';
  function post(){
    if(typeof currentPage==="undefined"||currentPage!=="salesReport"||window.__srSA)return;
    var f=(tradeReportFilters.salesReport||{});if((f.mode||"detail")!=="detail")return;
    var el=document.getElementById("tradeReportResults");if(!el)return;
    var tbl=el.querySelector("table.trade-report-table");if(!tbl)return;
    var can=allowed();
    var card=tbl.closest(".card"),hd=card&&card.querySelector(".head");
    if(!document.getElementById("igSrProfitCss"))document.head.insertAdjacentHTML("beforeend",CSS);
    var on=can&&window.igSrProfitOn();
    if(can&&hd&&!hd.querySelector(".ig-srp-tg"))hd.insertAdjacentHTML("beforeend",'<button type="button" class="ig-srp-tg" aria-pressed="'+on+'" onclick="igSrProfitToggle()" title="إظهار / إخفاء سعر الشراء والربح لكل أمر بيع">💰 الشراء والربح</button>');
    if(tbl.querySelector("th.ig-sra"))return;
    var rows=[];try{rows=tradeReportRows("salesReport")||[]}catch(e){return}
    var d=on?window.igSrProfitData(rows):null;
    var AV=function(v){return v==null?"—":M(v)};
    var hr=tbl.querySelector("thead tr");if(!hr)return;
    var ths=[].slice.call(hr.children),pos=-1;ths.forEach(function(t,i){if((t.textContent||"").trim()==="صافي المبيعات")pos=i});
    if(pos<0)return;
    var ins=function(tr,html){var c=tr.children[pos];if(c)c.insertAdjacentHTML("afterend",html)};
    ins(hr,'<th class="ig-sra" title="(قبل الضريبة + الضريبة) ÷ الكمية الفعلية، قبل ضريبة الخصم">متوسط سعر البيع للطن (شامل الضريبة)</th>'+(on?'<th class="ig-srp" title="سعر الشراء × الوزن ÷ الوزن، للأصناف اللي عليها سعر شراء">متوسط سعر الشراء للطن (شامل الضريبة)</th><th class="ig-srp">الشراء (قبل الضريبة)</th><th class="ig-srp">الربح</th>':""));
    tbl.style.minWidth=on?"1500px":"1250px";
    [].slice.call(tbl.querySelectorAll("tbody tr.trade-detail-row")).forEach(function(tr,i){var r=rows[i]||{},sa='<td class="num ig-sra">'+AV(window.igSrAvgSale(r))+"</td>";if(!on){ins(tr,sa);return}var x=d.list[i]||{has:false};var nd=x.direct===false?' title="مش بيع مباشر (أمر البيع مش عليه مورد وعميل مع بعض)"':' title="مفيش سعر شراء على بوالص الأمر"';ins(tr,sa+(x.has?'<td class="num ig-srp">'+AV(x.avgBuy)+"</td>":'<td class="num ig-srp">—</td>')+(x.has?'<td class="num ig-srp"'+(x.miss?' title="فيه أصناف في بوالص الأمر من غير سعر شراء"':"")+'>'+(x.miss?"⚠ ":"")+M(x.buy)+'</td><td class="num ig-srp '+(x.profit<0?"neg":"pos")+'"><b>'+M(x.profit)+"</b></td>":'<td class="num ig-srp"'+nd+'>—</td><td class="num ig-srp">—</td>'))});
    var ft=tbl.querySelector("tfoot tr");
    if(ft){var cells=[].slice.call(ft.children),idx=0,at=null;for(var i=0;i<cells.length;i++){idx+=(+cells[i].getAttribute("colspan")||1);if(idx-1===pos){at=cells[i];break}}if(at)at.insertAdjacentHTML("afterend",'<td class="num ig-sra" title="متوسط مرجّح بالكمية">'+AV(window.igSrAvgSaleTotal(rows))+"</td>"+(on?'<td class="num ig-srp" title="متوسط مرجّح بالكمية">'+AV(d.avgBuy)+'</td><td class="num ig-srp">'+M(d.buy)+'</td><td class="num ig-srp '+(d.profit<0?"neg":"pos")+'">'+M(d.profit)+"</td>":""))}
    var k=el.querySelector("#trKpis .kpis");
    if(on&&k&&!k.querySelector(".ig-srp-k")){var cur="جنيه";try{cur=state.settings.currency||cur}catch(e){}
      k.insertAdjacentHTML("beforeend",'<div class="kpi ig-srp-k"><div class="lbl">إجمالي الشراء (قبل الضريبة)</div><div class="val small">'+M(d.buy)+'</div><div class="sub">'+cur+" · "+d.count+' أمر عليه سعر شراء</div></div><div class="kpi ig-srp-k"><div class="lbl">إجمالي الربح (قبل الضرائب)</div><div class="val small">'+M(d.profit)+'</div><div class="sub">'+cur+"</div></div>")}
  }
  window.igSrProfitPost=post;
  var _r=window.renderTradeReport;
  if(typeof _r==="function"&&!_r.__ig58){var w=function(){var r=_r.apply(this,arguments);try{post()}catch(e){console.warn("sales profit cols",e)}return r};w.__ig58=true;window.renderTradeReport=w;try{renderTradeReport=w}catch(e){}}
})();

/* 59) كشف حساب لكل الحسابات على الموبايل: كل عمود ياخد اسمه (data-k/data-l) عشان السطر يتعرض كارت، والجدول يمشي مع الصفحة بدل سكرول جوه سكرول */
(function(){
  if(window.__ig59)return;window.__ig59=true;
  var MQ=window.matchMedia?window.matchMedia("(max-width:760px)"):null;
  function mob(){return MQ?MQ.matches:window.innerWidth<=760}
  var KD={"رقم القيد":"no","التاريخ":"date","البيان":"desc","رقم المركز":"cc1","اسم المركز":"cc2","مدين":"dr","دائن":"cr","الرصيد":"bal","النوع":"ty","رقم الحساب":"code","اسم الحساب":"name","رصيد أول المدة":"open"};
  function tag(root){
    root=root||document.getElementById("glAcOut");if(!root)return;
    [].slice.call(root.querySelectorAll(".glra-wrap table")).forEach(function(t){
      if(t.getAttribute("data-igm")==="1")return;
      var ths=[].slice.call(t.querySelectorAll("thead th"));if(!ths.length)return;
      var keys=[],labs=[];
      ths.forEach(function(th){var x=String(th.textContent||"").replace(/\s+/g," ").trim(),k=KD[x]||"x";
        if(k==="ty"&&keys.indexOf("open")>=0&&keys.indexOf("dr")<0){k="oty";x="نوع أول المدة"}
        keys.push(k);labs.push(x)});
      t.classList.add("igm-t");t.classList.add(keys.indexOf("code")>=0?"igm-sum":"igm-det");
      [].slice.call(t.querySelectorAll("tbody tr, tfoot tr")).forEach(function(tr){var c=0;
        [].slice.call(tr.children).forEach(function(td){var sp=+td.getAttribute("colspan")||1;
          if(sp>1)td.setAttribute("data-k","lead");else{td.setAttribute("data-k",keys[c]||"x");if(labs[c])td.setAttribute("data-l",labs[c])}
          c+=sp})});
      t.setAttribute("data-igm","1")});
  }
  function unfit(){if(!mob())return;var o=document.getElementById("glAcOut");if(o)o.style.removeProperty("max-height")}
  window.igAcMobTag=tag;
  var _f=window.igAcFit;
  if(typeof _f==="function"&&!_f.__ig59){var w=function(){var r=_f.apply(this,arguments);try{tag();unfit()}catch(e){}return r};w.__ig59=1;window.igAcFit=w;try{igAcFit=w}catch(e){}}
  var _run=window.glAcRun;
  if(typeof _run==="function"&&!_run.__ig59){var wr=function(){var r=_run.apply(this,arguments);try{tag();unfit()}catch(e){}return r};wr.__ig59=1;window.glAcRun=wr;try{glAcRun=wr}catch(e){}}
  var rt=null;window.addEventListener("resize",function(){clearTimeout(rt);rt=setTimeout(function(){try{tag();unfit()}catch(e){}},200)});
})();

/* 60) تقرير المبيعات: تاب «بيع مباشر مورد عميل» (أوامر البيع اللي عليها مورد وعميل بس) زي شيت الإكسيل — سطر لكل أمر بيع: الكمية والوزن، المشتريات (شامل/بدون ضريبة للطن والإجمالي)،
   المبيعات (شامل/بدون ضريبة للطن والإجمالي)، والربح على الأسعار بدون ضرايب. أسعار الطن متوسط مرجّح بالوزن، وسطر الإجمالي متوسط مرجّح.
   المشتريات والربح بيظهروا بس لمن له رؤية سعر الشراء في البوالص (showBuy("shipments")). بيمشي على نفس الفترة والفلاتر. */
(function(){
  if(window.__ig60)return;window.__ig60=true;
  var LBL="بيع مباشر مورد عميل";
  window.igBsOn=false;
  function E(x){x=x==null?"":String(x);try{if(typeof escapeHtml==="function")return escapeHtml(x)}catch(e){}return x.replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;")}
  function M(v){return Number(v||0).toLocaleString("en-US",{minimumFractionDigits:2,maximumFractionDigits:2})}
  function T(v){return Number(v||0).toLocaleString("en-US",{minimumFractionDigits:3,maximumFractionDigits:3})}
  function AV(v){return v==null||!isFinite(v)?"—":M(v)}
  function nz(v){return Math.abs(+v||0)>1e-9}
  function F(){try{return tradeReportFilters.salesReport||{}}catch(e){return{}}}
  function can(){try{return typeof window.igSrProfitAllowed==="function"?window.igSrProfitAllowed():(typeof showBuy==="function"&&!!showBuy("shipments"))}catch(e){return false}}
  function ordKey(o){var x=String(o||"").trim(),n=parseFloat(x.replace(/[^\d.]/g,""));return isFinite(n)&&/^\D*\d+(\.\d+)?$/.test(x)?[0,n,x]:[1,0,x]}
  /* البيانات: نفس صفوف التقرير التفصيلي (نفس الفترة والفلاتر) + شراء كل أمر من بوالصه */
  window.igBsData=function(){
    var rows=[];try{rows=(tradeReportRows("salesReport")||[]).slice()}catch(e){rows=[]}
    var b=[];try{b=window.igSrBuyFor(rows)}catch(e){b=rows.map(function(){return{has:false}})}
    var list=rows.map(function(r,i){var x=b[i]||{};if(!x.direct)return null;var w=+r.weight||0,sub=+r.subtotal||0,inc=sub+(+r.tax||0),has=!!x.has;
      return{order:r.order||"—",date:r.date||"",customer:r.customer||"",qty:+r.qty||0,w:w,has:has,miss:!!x.miss,
        bw:has?+x.w||0:0,bg:has?+x.g||0:0,bn:has?+x.n||0:0,
        sInc:inc,sEx:sub,profit:has?sub-(+x.n||0):null}}).filter(Boolean);
    list.sort(function(p,q){var a=ordKey(p.order),c=ordKey(q.order);return a[0]-c[0]||a[1]-c[1]||String(a[2]).localeCompare(String(c[2]))});
    var t={qty:0,w:0,bw:0,bg:0,bn:0,sInc:0,sEx:0,sw:0,profit:0,np:0,miss:0};
    list.forEach(function(x){t.qty+=x.qty;t.w+=x.w;t.bw+=x.bw;t.bg+=x.bg;t.bn+=x.bn;if(nz(x.w)){t.sInc+=x.sInc;t.sEx+=x.sEx;t.sw+=x.w}else{t.sInc+=x.sInc;t.sEx+=x.sEx}if(x.profit!=null){t.profit+=Math.round(x.profit*100)/100;t.np++}if(x.miss)t.miss++});
    return{list:list,t:t,can:can()};
  };
  function per(v,w){return nz(w)?v/w:null}
  function tableHtml(d,forDoc){
    var B=d.can,L=d.list,t=d.t,n=forDoc?"n":"num";
    var g1='<th rowspan="2" class="bz">كمية أمر البيع<br>(طن)</th><th rowspan="2" class="bz">أمر البيع</th><th rowspan="2" class="bz">الوزن الفعلي<br>(طن)</th>'+(B?'<th colspan="4" class="grp gb st">🛒 المشتريات</th>':"")+'<th colspan="4" class="grp gs st">💰 المبيعات</th>'+(B?'<th rowspan="2" class="gp st">الربح<br><small>بدون الضرائب</small></th>':"");
    var hb=function(x,first){return'<th class="hb'+(first?" st":"")+'">'+x+"</th>"},hs=function(x,first){return'<th class="hs'+(first?" st":"")+'">'+x+"</th>"};
    var g2=(B?hb("سعر الشراء<br>شامل الضريبة / طن",1)+hb("إجمالي الشراء<br>شامل الضريبة")+hb("سعر الشراء<br>بدون الضريبة / طن")+hb("إجمالي الشراء<br>بدون الضريبة"):"")+hs("سعر البيع<br>شامل الضريبة / طن",1)+hs("إجمالي البيع<br>شامل الضريبة")+hs("سعر البيع<br>بدون الضريبة / طن")+hs("إجمالي البيع<br>بدون الضريبة");
    var c=function(v,cls){return'<td class="'+n+(cls?" "+cls:"")+'">'+v+"</td>"};
    var pcell=function(v){return v==null?c("—","p st"):c(M(v),"p st "+(v<0?"neg":"pos"))};
    var body=L.map(function(x){
      var bp=B?(x.has?c((x.miss?"⚠ ":"")+AV(per(x.bg,x.bw)),"b st")+c(M(x.bg),"b")+c(AV(per(x.bn,x.bw)),"b")+c(M(x.bn),"b bt"):c("—","b st")+c("—","b")+c("—","b")+c("—","b bt")):"";
      var sp=c(AV(per(x.sInc,x.w)),"s st")+c(M(x.sInc),"s")+c(AV(per(x.sEx,x.w)),"s")+c(M(x.sEx),"s bt");
      return"<tr"+(x.miss?' title="فيه أصناف في بوالص الأمر من غير سعر شراء"':"")+">"+c(T(x.qty),"z")+'<td class="ord z">'+E(x.order)+"</td>"+c(T(x.w),"z")+bp+sp+(B?pcell(x.profit):"")+"</tr>"}).join("");
    var ft="<tr>"+c(T(t.qty),"z")+'<td class="ord z">الإجمالي</td>'+c(T(t.w),"z")+(B?c(AV(per(t.bg,t.bw)),"b st")+c(M(t.bg),"b")+c(AV(per(t.bn,t.bw)),"b")+c(M(t.bn),"b bt"):"")+c(AV(per(t.sInc,t.sw)),"s st")+c(M(t.sInc),"s")+c(AV(per(t.sEx,t.sw)),"s")+c(M(t.sEx),"s bt")+(B?pcell(t.profit):"")+"</tr>";
    return'<table class="'+(forDoc?"bs-doc":"trade-report-table ig-bs-t")+'"><thead><tr class="g1">'+g1+'</tr><tr class="g2">'+g2+"</tr></thead><tbody>"+(body||'<tr><td colspan="16" style="padding:18px;color:#6b7280">لا توجد أوامر بيع مباشر (عليها مورد وعميل) في الفترة والفلاتر المختارة</td></tr>')+"</tbody><tfoot>"+ft+"</tfoot></table>";
  }
  function kpis(d,forDoc){
    var t=d.t,cur="جنيه";try{cur=state.settings.currency||cur}catch(e){}
    var k=[["عدد أوامر البيع",String(d.list.length),"أمر"],["الوزن الفعلي",T(t.w),"طن"],["إجمالي البيع بدون الضريبة",M(t.sEx),cur],["إجمالي البيع شامل الضريبة",M(t.sInc),cur]];
    if(d.can){k.push(["إجمالي الشراء بدون الضريبة",M(t.bn),cur]);k.push(["صافي الربح",M(t.profit),cur+" · بدون الضرائب","np "+(t.profit<0?"neg":"pos")])}
    if(forDoc)return'<table class="kpi-t"><thead><tr>'+k.map(function(x){return"<th"+(x[3]?' class="'+x[3]+'"':"")+">"+E(x[0])+"</th>"}).join("")+"</tr></thead><tbody><tr>"+k.map(function(x){return"<td"+(x[3]?' class="'+x[3]+'"':"")+">"+x[1]+"</td>"}).join("")+'</tr><tr class="sub">'+k.map(function(x){return"<td>"+E(x[2])+"</td>"}).join("")+"</tr></tbody></table>";
    return'<div id="trKpis"><div class="kpis compact">'+k.map(function(x){return'<div class="kpi'+(x[3]?" ig-bs-"+x[3].replace(/ /g," ig-bs-"):"")+'"><div class="lbl">'+E(x[0])+'</div><div class="val small">'+x[1]+'</div><div class="sub">'+E(x[2])+"</div></div>"}).join("")+"</div></div>";
  }
  var CSS='<style id="igBsCss">html body #content #trKpis .kpi.ig-bs-np{border:2px solid #0f5132!important;background:linear-gradient(180deg,#e7f6ec,#c9ecd5)!important}html body #content #trKpis .kpi.ig-bs-np .lbl{color:#0f5132!important;font-weight:900!important;font-size:14px}html body #content #trKpis .kpi.ig-bs-np .val{color:#0f5132!important;font-weight:900!important;font-size:22px!important}html body #content #trKpis .kpi.ig-bs-np.ig-bs-neg{border-color:#b42318!important;background:linear-gradient(180deg,#fdeaea,#f8cfcf)!important}html body #content #trKpis .kpi.ig-bs-np.ig-bs-neg .lbl,html body #content #trKpis .kpi.ig-bs-np.ig-bs-neg .val{color:#b42318!important}html body #content table.ig-bs-t td{font-size:14.5px!important}html body #content table.ig-bs-t th.bz{font-size:13px}html body #content table.ig-bs-t td.p{font-size:15px!important}html body #content table.ig-bs-t th{white-space:normal;line-height:1.3;vertical-align:middle;text-align:center;font-weight:800}html body #content table.ig-bs-t th.bz{background:#0f2a52!important;color:#fff!important}html body #content table.ig-bs-t th.grp{font-size:16px;font-weight:900;letter-spacing:.3px;padding:7px 6px}html body #content table.ig-bs-t th.gb{background:#8a5a00!important;color:#fff7e0!important;border-bottom:3px solid #d4a017!important}html body #content table.ig-bs-t th.hb{background:#b7860b!important;color:#fff!important;font-size:12.5px}html body #content table.ig-bs-t th.gs{background:#0b5566!important;color:#e6fbff!important;border-bottom:3px solid #38b2c8!important}html body #content table.ig-bs-t th.hs{background:#127a8c!important;color:#fff!important;font-size:12.5px}html body #content table.ig-bs-t th.gp{background:#0f5132!important;color:#fff!important;font-size:14.5px}html body #content table.ig-bs-t th.gp small{font-weight:600;font-size:11.5px;opacity:.85}html body #content table.ig-bs-t td.b{background:#fff8e8!important}html body #content table.ig-bs-t tbody tr:nth-child(even) td.b{background:#fdf0d2!important}html body #content table.ig-bs-t td.s{background:#ecf7f9!important}html body #content table.ig-bs-t tbody tr:nth-child(even) td.s{background:#dcf0f4!important}html body #content table.ig-bs-t td.z{background:#fff!important}html body #content table.ig-bs-t tbody tr:nth-child(even) td.z{background:#f4f7fb!important}html body #content table.ig-bs-t td.p{font-weight:900!important;font-size:1.06em}html body #content table.ig-bs-t td.p.pos{background:#e7f6ec!important;color:#0f5132!important}html body #content table.ig-bs-t td.p.neg{background:#fdeaea!important;color:#b42318!important}html body #content table.ig-bs-t .st{border-right:3px solid #0f2a52!important}html body #content table.ig-bs-t td.ord{font-weight:900;color:#0f2a52}html body #content table.ig-bs-t tfoot td{font-weight:900!important;border-top:3px solid #d4a017!important;color:#0f2a52}html body #content table.ig-bs-t tfoot td.z{background:#fbf3dc!important}html body #content table.ig-bs-t tfoot td.b{background:#f6dfa4!important;color:#5c3d00!important}html body #content table.ig-bs-t tfoot td.s{background:#bfe5ec!important;color:#063f4c!important}html body #content table.ig-bs-t tfoot td.p.pos{background:#c9ecd5!important}html body #content table.ig-bs-t tfoot td.p.neg{background:#f8cfcf!important}html body #content table.ig-bs-t td.num{font-weight:800;font-variant-numeric:tabular-nums;white-space:nowrap;text-align:center}html body #content table.ig-bs-t td.ord{text-align:center}html body #content table.ig-bs-t{border-collapse:separate!important;border-spacing:0!important}html body #content table.ig-bs-t thead th{position:static!important;border-bottom:1px solid rgba(255,255,255,.25)!important}html body #content table.ig-bs-t td{border-bottom:1px solid #e4e8ef!important}.ig-bs-note{font-size:13px;color:#64748b;margin:8px 2px 0;line-height:1.7}.ig-bs-legend{display:flex;flex-wrap:wrap;gap:8px;margin:0 0 8px}.ig-bs-legend span{display:inline-flex;align-items:center;gap:6px;font-size:11.5px;font-weight:800;padding:3px 10px;border-radius:999px}.ig-bs-legend .lb{background:#fff8e8;color:#8a5a00;border:1px solid #e8c56a}.ig-bs-legend .ls{background:#ecf7f9;color:#0b5566;border:1px solid #8fd0dc}.ig-bs-legend .lp{background:#e7f6ec;color:#0f5132;border:1px solid #9fd8b2}</style>';
  window.igBsHtml=function(){
    var d=window.igBsData();
    var note='الأسعار للطن متوسط مرجّح بالوزن الفعلي، وسطر الإجمالي متوسط مرجّح. البيع بدون الضريبة بعد الخصم التجاري وقبل ضريبة الخصم.'+(d.can?' الربح = البيع بدون الضريبة − الشراء بدون الضريبة.'+(d.t.miss?" ⚠ = أمر فيه أصناف في بوالصه من غير سعر شراء.":""):"");
    return kpis(d,false)+'<div class="card"><div class="head"><h3>'+LBL+'</h3><span class="count">'+d.list.length+' أمر بيع</span></div><div class="body">'+(d.can?'<div class="ig-bs-legend"><span class="lb">🛒 المشتريات</span><span class="ls">💰 المبيعات</span><span class="lp">الربح: أخضر مكسب · أحمر خسارة</span></div>':"")+'<div class="table-wrap">'+tableHtml(d,false)+'</div><div class="ig-bs-note">'+E(note)+"</div></div></div>";
  };
  function markTabs(){
    var box=document.querySelector(".trade-report .pr-mode-tabs");if(!box)return;
    var mine=box.querySelector('[data-sr-mode="buysell"]');
    if(!mine){var html='<button type="button" data-sr-mode="buysell" class="btn ghost" aria-pressed="false" onclick="igBsOpen()">'+LBL+"</button>";
      var btns=box.querySelectorAll("button[data-sr-mode]"),last=btns[btns.length-1];
      if(last)last.insertAdjacentHTML("afterend",html);else box.insertAdjacentHTML("afterbegin",html);mine=box.querySelector('[data-sr-mode="buysell"]')}
    [].slice.call(box.querySelectorAll("button[data-sr-mode]")).forEach(function(b){var on=window.igBsOn?b===mine:(b!==mine&&b.getAttribute("aria-pressed")==="true");
      if(b===mine||window.igBsOn){b.classList.toggle("ghost",!on);b.setAttribute("aria-pressed",on?"true":"false")}});
  }
  window.igBsOpen=function(){window.igBsOn=true;try{srSetMode("detail")}catch(e){try{F().mode="detail";renderTradeReport()}catch(_){}}};
  var _sm=window.srSetMode;
  if(typeof _sm==="function"&&!_sm.__ig60){var sm=function(mode){if(mode!=="detail")window.igBsOn=false;return _sm.apply(this,arguments)};sm.__ig60=1;window.srSetMode=sm;try{srSetMode=sm}catch(e){}}
  /* أي ضغطة على تاب تاني (حتى «تفصيلي») تقفل التاب ده */
  document.addEventListener("click",function(e){var b=e.target&&e.target.closest&&e.target.closest(".pr-mode-tabs button[data-sr-mode]");if(!b)return;if(b.getAttribute("data-sr-mode")!=="buysell")window.igBsOn=false},true);
  var _r=window.renderTradeReport;
  if(typeof _r==="function"&&!_r.__ig60){var w=function(){var r=_r.apply(this,arguments);
      try{if(typeof currentPage!=="undefined"&&currentPage==="salesReport"&&!window.__srSA){
        if(window.igBsOn&&String(F().mode||"detail")==="detail"){var el=document.getElementById("tradeReportResults");if(el){if(!document.getElementById("igBsCss"))document.head.insertAdjacentHTML("beforeend",CSS);el.innerHTML=window.igBsHtml()}}
        markTabs()}}catch(e){console.warn("buy/sell tab",e)}
      return r};w.__ig60=true;window.renderTradeReport=w;try{renderTradeReport=w}catch(e){}}
  /* طباعة وإكسيل بنفس الشكل */
  var DCSS="th,thead th,tfoot td,.kpi-t th,.kpi-t td,h3.sec{-webkit-print-color-adjust:exact!important;print-color-adjust:exact!important}"+
    "body{font-family:Cairo,CairoEmb,'Segoe UI',Tahoma,Arial,sans-serif;color:#0f2a52;padding:14px}p.flt{text-align:center;font-weight:700;color:#334155;margin:2px 0 6px;font-size:13px}"+
    "h3.sec{margin:14px 0 0;padding:7px 12px;background:#0f2a52;color:#fff;font-size:15px;border-radius:8px 8px 0 0;border-bottom:3px solid #d4a017}h3.sec small{font-weight:600;color:#e8d7ad;font-size:11px;margin-inline-start:8px}"+
    "table{width:100%;border-collapse:collapse;font-size:13px;margin-bottom:8px}table.bs-doc th.bz{font-size:13px}th{background:#14375e;color:#fff;font-weight:800;white-space:normal;line-height:1.3}"+
    "th.grp{background:#0f2a52;font-size:12.5px;border-bottom:2.5px solid #d4a017}th,td{border:1px solid #c9d5e3;padding:6px 5px;text-align:center;vertical-align:middle}"+
    "td{font-weight:700}td.n{font-weight:800;direction:ltr;white-space:nowrap;font-variant-numeric:tabular-nums}td.ord{font-weight:900}td.pos{color:#0f5132}td.neg{color:#b42318}"+
    "tbody tr:nth-child(even) td{background:#f4f7fb}tfoot td{background:#fbf3dc;color:#0f2a52;font-weight:900;border-top:2.5px solid #d4a017;font-size:13.5px}tfoot td.neg{color:#b42318}"+
    ".kpi-t{margin:8px 0 4px}.kpi-t th{background:#fff8e6;color:#7a5a00;border-color:#e8d7ad;font-size:12.5px}.kpi-t td{font-size:16px;font-weight:900;color:#0f2a52;border-color:#e8d7ad;direction:ltr}.kpi-t tr.sub td{font-size:11.5px;color:#64748b;font-weight:700;direction:rtl}"+
    ".kpi-t th.np{background:#0f5132!important;color:#fff!important;font-size:14px;font-weight:900}.kpi-t td.np{background:#c9ecd5!important;color:#0f5132!important;font-size:19px!important;border:2px solid #0f5132!important}.kpi-t th.np.neg{background:#b42318!important}.kpi-t td.np.neg{background:#f8cfcf!important;color:#b42318!important;border-color:#b42318!important}"+
    "table.bs-doc th{white-space:normal;line-height:1.3;vertical-align:middle;text-align:center;font-weight:800}table.bs-doc th.bz{background:#0f2a52!important;color:#fff!important}table.bs-doc th.grp{font-size:16px;font-weight:900;letter-spacing:.3px;padding:7px 6px}table.bs-doc th.gb{background:#8a5a00!important;color:#fff7e0!important;border-bottom:3px solid #d4a017!important}table.bs-doc th.hb{background:#b7860b!important;color:#fff!important;font-size:12.5px}table.bs-doc th.gs{background:#0b5566!important;color:#e6fbff!important;border-bottom:3px solid #38b2c8!important}table.bs-doc th.hs{background:#127a8c!important;color:#fff!important;font-size:12.5px}table.bs-doc th.gp{background:#0f5132!important;color:#fff!important;font-size:14.5px}table.bs-doc th.gp small{font-weight:600;font-size:11.5px;opacity:.85}table.bs-doc td.b{background:#fff8e8!important}table.bs-doc tbody tr:nth-child(even) td.b{background:#fdf0d2!important}table.bs-doc td.s{background:#ecf7f9!important}table.bs-doc tbody tr:nth-child(even) td.s{background:#dcf0f4!important}table.bs-doc td.z{background:#fff!important}table.bs-doc tbody tr:nth-child(even) td.z{background:#f4f7fb!important}table.bs-doc td.p{font-weight:900!important;font-size:1.06em}table.bs-doc td.p.pos{background:#e7f6ec!important;color:#0f5132!important}table.bs-doc td.p.neg{background:#fdeaea!important;color:#b42318!important}table.bs-doc .st{border-right:3px solid #0f2a52!important}table.bs-doc td.ord{font-weight:900;color:#0f2a52}table.bs-doc tfoot td{font-weight:900!important;border-top:3px solid #d4a017!important;color:#0f2a52}table.bs-doc tfoot td.z{background:#fbf3dc!important}table.bs-doc tfoot td.b{background:#f6dfa4!important;color:#5c3d00!important}table.bs-doc tfoot td.s{background:#bfe5ec!important;color:#063f4c!important}table.bs-doc tfoot td.p.pos{background:#c9ecd5!important}table.bs-doc tfoot td.p.neg{background:#f8cfcf!important}"+"p.note{font-size:10.5px;color:#64748b;margin:4px 2px}@media print{@page{size:A4 landscape;margin:7mm}body{padding:0}tr{break-inside:avoid}thead{display:table-header-group}tfoot{display:table-footer-group}}";
  function filterLine(f){var p=["الفترة: "+(f.from||"البداية")+" إلى "+(f.to||"النهاية")];if(f.customer)p.push("العميل: "+f.customer);if(f.supplier)p.push("المورد: "+f.supplier);if(String(f.q||"").trim())p.push("بحث: "+String(f.q).trim());return p.map(E).join(" · ")}
  window.igBsDoc=function(){
    var d=window.igBsData();if(!d.list.length)return null;var f=F(),title="تقرير "+LBL;
    var hd="";try{hd=typeof igRepHead==="function"?igRepHead(title):"<h1>"+E(title)+"</h1>"}catch(e){hd="<h1>"+E(title)+"</h1>"}
    var html='<!DOCTYPE html><html lang="ar" dir="rtl"><head><meta charset="UTF-8"><title>'+E(title)+"</title><style>"+DCSS+'</style></head><body data-cell-wrap="1">'+hd+'<p class="flt">'+filterLine(f)+'</p><p class="flt">تاريخ الاستخراج: '+(new Date).toLocaleDateString("en-GB")+"</p>"+kpis(d,true)+'<h3 class="sec">'+LBL+"<small> · "+d.list.length+" أمر بيع</small></h3>"+tableHtml(d,true)+'<p class="note">الأسعار للطن متوسط مرجّح بالوزن الفعلي'+(d.can?" · الربح = البيع بدون الضريبة − الشراء بدون الضريبة":"")+"</p></body></html>";
    try{if(typeof window.igV7DmyHtml==="function")html=window.igV7DmyHtml(html)}catch(e){}
    try{if(typeof window.igColStripHtml==="function")html=window.igColStripHtml(html,"buysell")}catch(e){}
    return{html:html,title:title,f:f};
  };
  /* إكسيل ملوّن بنفس البلوكات (ExcelJS اللي البرنامج بيستخدمه في كشف الحساب)؛ لو المكتبة ما اتحملتش يرجع للإكسيل العادي */
  window.igBsExcel=async function(d,f,base){
    var ok=true;try{await glAcLoadExcelJS()}catch(e){ok=false}
    if(!ok||!window.ExcelJS)return false;
    var B=d.can,wb=new ExcelJS.Workbook(),ws=wb.addWorksheet("بيع مباشر مورد عميل",{views:[{rightToLeft:true,state:"frozen",ySplit:5}],pageSetup:{orientation:"landscape",paperSize:9,fitToPage:true,fitToWidth:1,fitToHeight:0}});
    var cols=[["كمية أمر البيع (طن)","z","t",13],["أمر البيع","z","o",11],["الوزن الفعلي (طن)","z","t",13]];
    if(B)cols=cols.concat([["سعر الشراء شامل الضريبة / طن","b","m",16],["إجمالي الشراء شامل الضريبة","b","m",19],["سعر الشراء بدون الضريبة / طن","b","m",16],["إجمالي الشراء بدون الضريبة","b","m",19]]);
    cols=cols.concat([["سعر البيع شامل الضريبة / طن","s","m",16],["إجمالي البيع شامل الضريبة","s","m",19],["سعر البيع بدون الضريبة / طن","s","m",16],["إجمالي البيع بدون الضريبة","s","m",19]]);
    if(B)cols.push(["الربح بدون الضرائب","p","m",17]);
    var HID={};try{HID=window.igColHiddenSet?window.igColHiddenSet("buysell"):{}}catch(e){}var keep=cols.map(function(c){return!HID[window.igColNorm?window.igColNorm(c[0]):c[0]]});if(!keep.some(Boolean))keep=cols.map(function(){return true});cols=cols.filter(function(c,i){return keep[i]});var K=function(v){return v.filter(function(_,i){return keep[i]})};
    var N=cols.length;ws.columns=cols.map(function(c){return{width:c[3]}});
    var fill=function(c){return{type:"pattern",pattern:"solid",fgColor:{argb:"FF"+c}}};
    var thin={style:"thin",color:{argb:"FFC9D5E3"}},thick={style:"medium",color:{argb:"FF0F2A52"}},gold={style:"medium",color:{argb:"FFD4A017"}};
    var font=function(o){return Object.assign({name:"Tahoma",size:11,bold:true},o||{})};
    var first={},last={};var prevK=null;cols.forEach(function(c,i){if(c[1]!==prevK){first[i]=1;if(i)last[i-1]=1}prevK=c[1]});
    var edge=function(cell,i,extra){var b={top:thin,bottom:thin,left:thin,right:thin};if(first[i]&&i)b.left=thick;if(last[i]&&i<N-1)b.right=thick;cell.border=Object.assign(b,extra||{})};
    ws.mergeCells(1,1,1,N);var t1=ws.getCell(1,1);t1.value="تقرير "+LBL;t1.font=font({size:16,color:{argb:"FF0F2A52"}});t1.alignment={horizontal:"center",vertical:"middle"};ws.getRow(1).height=26;
    ws.mergeCells(2,1,2,N);var t2=ws.getCell(2,1);t2.value=filterLine(f).replace(/&amp;/g,"&")+" · تاريخ الاستخراج: "+(new Date).toLocaleDateString("en-GB");t2.font=font({size:10,color:{argb:"FF475569"}});t2.alignment={horizontal:"center"};
    if(B){var np=d.t.profit,ng=np<0;ws.getRow(3).height=26;var l3=ws.getCell(3,N-1),v3=ws.getCell(3,N);l3.value="صافي الربح";v3.value=Math.round(np*100)/100;v3.numFmt="#,##0.00;-#,##0.00";
      [l3,v3].forEach(function(c){c.font=font({size:13,color:{argb:ng?"FFB42318":"FF0F5132"}});c.fill=fill(ng?"F8CFCF":"C9ECD5");c.alignment={horizontal:"center",vertical:"middle"};c.border={top:{style:"medium",color:{argb:ng?"FFB42318":"FF0F5132"}},bottom:{style:"medium",color:{argb:ng?"FFB42318":"FF0F5132"}},left:{style:"medium",color:{argb:ng?"FFB42318":"FF0F5132"}},right:{style:"medium",color:{argb:ng?"FFB42318":"FF0F5132"}}}})}
    /* صف عناوين البلوكات */
    var r4=ws.getRow(4),r5=ws.getRow(5);r4.height=24;r5.height=42;
    var HB={z:"0F2A52",b:"8A5A00",s:"0B5566",p:"0F5132"},HS={z:"0F2A52",b:"B7860B",s:"127A8C",p:"0F5132"},GN={b:"🛒 المشتريات",s:"💰 المبيعات"};
    var i=0;while(i<N){var k=cols[i][1],j=i;while(j+1<N&&cols[j+1][1]===k&&(k==="b"||k==="s"))j++;
      if(k==="b"||k==="s"){ws.mergeCells(4,i+1,4,j+1);var g=ws.getCell(4,i+1);g.value=GN[k];g.font=font({size:13,color:{argb:"FFFFFFFF"}});g.fill=fill(HB[k]);g.alignment={horizontal:"center",vertical:"middle"};for(var q=i;q<=j;q++){edge(ws.getCell(4,q+1),q,{bottom:{style:"medium",color:{argb:k==="b"?"FFD4A017":"FF38B2C8"}}});ws.getCell(4,q+1).fill=fill(HB[k])}
        for(var q2=i;q2<=j;q2++){var h=ws.getCell(5,q2+1);h.value=cols[q2][0];h.font=font({size:10,color:{argb:"FFFFFFFF"}});h.fill=fill(HS[k]);h.alignment={horizontal:"center",vertical:"middle",wrapText:true};edge(h,q2)}
        i=j+1}
      else{ws.mergeCells(4,i+1,5,i+1);var hz=ws.getCell(4,i+1);hz.value=cols[i][0];hz.font=font({size:10.5,color:{argb:"FFFFFFFF"}});hz.fill=fill(HB[k]);hz.alignment={horizontal:"center",vertical:"middle",wrapText:true};edge(hz,i);edge(ws.getCell(5,i+1),i);ws.getCell(5,i+1).fill=fill(HB[k]);i++}}
    var BG={z:["FFFFFF","F4F7FB"],b:["FFF8E8","FDF0D2"],s:["ECF7F9","DCF0F4"]};
    var put=function(rowVals,ri,tot){var row=ws.getRow(ri);row.height=20;rowVals.forEach(function(v,ci){var c=row.getCell(ci+1),k=cols[ci][1],ty=cols[ci][2];c.value=v;
        c.font=font({size:tot?11.5:11,color:{argb:"FF0F2A52"}});c.alignment={horizontal:"center",vertical:"middle"};
        if(ty==="t")c.numFmt="#,##0.000";else if(ty==="m")c.numFmt="#,##0.00;-#,##0.00";
        if(k==="p"){var neg=typeof v==="number"&&v<0;c.fill=fill(tot?(neg?"F8CFCF":"C9ECD5"):(neg?"FDEAEA":"E7F6EC"));c.font=font({size:12,color:{argb:neg?"FFB42318":"FF0F5132"}})}
        else if(tot)c.fill=fill(k==="b"?"F6DFA4":k==="s"?"BFE5EC":"FBF3DC");
        else c.fill=fill(BG[k][ri%2]);
        edge(c,ci,tot?{top:gold,bottom:gold}:null)})};
    var num=function(v){return v==null||!isFinite(v)?"—":Math.round(v*100)/100};
    var ri=6;d.list.forEach(function(x){var v=[x.qty,x.order,x.w];
      if(B)v=v.concat(x.has?[num(per(x.bg,x.bw)),num(x.bg),num(per(x.bn,x.bw)),num(x.bn)]:["—","—","—","—"]);
      v=v.concat([num(per(x.sInc,x.w)),num(x.sInc),num(per(x.sEx,x.w)),num(x.sEx)]);if(B)v.push(x.profit==null?"—":num(x.profit));
      put(K(v),ri++,false)});
    var t=d.t,tv=[t.qty,"الإجمالي",t.w];if(B)tv=tv.concat([num(per(t.bg,t.bw)),num(t.bg),num(per(t.bn,t.bw)),num(t.bn)]);tv=tv.concat([num(per(t.sInc,t.sw)),num(t.sInc),num(per(t.sEx,t.sw)),num(t.sEx)]);if(B)tv.push(num(t.profit));
    put(K(tv),ri,true);
    ws.getCell(ri+2,1).value="الأسعار للطن متوسط مرجّح بالوزن الفعلي، وسطر الإجمالي متوسط مرجّح"+(B?" · الربح = البيع بدون الضريبة − الشراء بدون الضريبة":"");ws.getCell(ri+2,1).font={name:"Tahoma",size:9,color:{argb:"FF64748B"}};
    var buf=await wb.xlsx.writeBuffer();var blob=new Blob([buf],{type:"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"});
    var aEl=document.createElement("a");aEl.href=URL.createObjectURL(blob);aEl.download=base+".xlsx";document.body.appendChild(aEl);aEl.click();setTimeout(function(){URL.revokeObjectURL(aEl.href);aEl.remove()},1500);
    return true;
  };
  var prev=window.tradeReportExport;
  if(typeof prev==="function"&&!prev.__ig60){var x=function(kind,format){
      if(kind!=="salesReport"||window.__srSA||!window.igBsOn||String(F().mode||"detail")!=="detail")return prev.apply(this,arguments);
      var d=null;try{d=window.igBsDoc()}catch(e){console.warn("buy/sell export",e)}
      if(!d){try{toast("لا توجد بيانات مطابقة للتصدير","err")}catch(e){}return}
      var base=["تقرير_بيع_مباشر_مورد_عميل",d.f.from||"",d.f.to||""].filter(Boolean).join("_");try{base=typeof igSafeFileName==="function"?igSafeFileName(base):base}catch(e){}
      if(format==="excel"){var data=window.igBsData();window.igBsExcel(data,d.f,base).then(function(ok){if(!ok)igSaveXlsx(d.html.replace(/[\u200e\u200f]/g,""),base);try{toast("تم تجهيز ملف Excel المنسق","ok")}catch(e){}}).catch(function(e){console.warn("buy/sell xlsx",e);igSaveXlsx(d.html.replace(/[\u200e\u200f]/g,""),base)})}
      else openReportPreview(d.html,d.title,base,undefined,undefined,d.f.to||"")};
    x.__ig60=true;window.tradeReportExport=x;try{tradeReportExport=x}catch(e){}}
})();

/* 61) تقرير المبيعات: إخفاء وإظهار الأعمدة بكليك يمين على عنوان العمود (أو ضغطة طويلة / زر «الأعمدة» على الموبايل).
   الاختيار بيتحفظ على الجهاز لكل تاب لوحده، والطباعة وPDF والإكسيل بيمشوا على الأعمدة الظاهرة، والإجماليات زي ما هي. */
(function(){
  if(window.__ig61)return;window.__ig61=true;
  function F(){try{return tradeReportFilters.salesReport||{}}catch(e){return{}}}
  function onSales(){try{return typeof currentPage!=="undefined"&&(currentPage==="salesReport"||currentPage==="purchaseReport")}catch(e){return false}}
  function onPr(){try{return typeof currentPage!=="undefined"&&currentPage==="purchaseReport"}catch(e){return false}}
  function E(x){return String(x==null?"":x).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;")}
  var norm=window.igColNorm=function(t){return String(t||"").replace(/[\s()\u200e\u200f\u00a0]/g,"")};
  function modeKey(){if(onPr()){var pm="detail";try{pm=String((tradeReportFilters.purchaseReport||{}).mode||"detail")}catch(e){}return"pr:"+pm}if(window.__srSA)return"sa";return window.igBsOn&&String(F().mode||"detail")==="detail"?"buysell":String(F().mode||"detail")}
  var mem={};
  function load(k){try{var v=localStorage.getItem("igSrHideCols:"+k);if(v!=null)return JSON.parse(v)||[]}catch(e){}return mem[k]||[]}
  function save(k,a){mem[k]=a;try{localStorage.setItem("igSrHideCols:"+k,JSON.stringify(a))}catch(e){}}
  window.igColHiddenSet=function(k){var o={};load(k||modeKey()).forEach(function(x){o[x]=1});return o};
  function lbl(th){var c=th.cloneNode(true);[].slice.call(c.querySelectorAll("br")).forEach(function(b){b.replaceWith(" ")});[].slice.call(c.querySelectorAll("button,input,.ig-nosel")).forEach(function(b){b.remove()});return c.textContent.replace(/\s+/g," ").trim()}
  function restore(t){[].slice.call(t.querySelectorAll(".ig-ch")).forEach(function(c){c.classList.remove("ig-ch")});[].slice.call(t.querySelectorAll("[data-ocs]")).forEach(function(c){c.setAttribute("colspan",c.getAttribute("data-ocs"));c.removeAttribute("data-ocs")})}
  function grid(t){var occ=[],cells=[];[].slice.call(t.rows).forEach(function(tr,r){occ[r]=occ[r]||[];var c=0;[].slice.call(tr.cells).forEach(function(td){while(occ[r][c])c++;var cs=parseInt(td.getAttribute("colspan")||"1",10)||1,rs=parseInt(td.getAttribute("rowspan")||"1",10)||1;
      for(var i=r;i<r+rs;i++){occ[i]=occ[i]||[];for(var j=c;j<c+cs;j++)occ[i][j]=1}
      cells.push({td:td,r:r,c:c,cs:cs,head:!!(tr.parentNode&&tr.parentNode.tagName==="THEAD")});c+=cs})});return cells}
  /* الأعمدة: لكل عمود فعلي أقرب عنوان تحتاني بيغطيه */
  function leaves(cells){var by={},n=0;cells.forEach(function(x){n=Math.max(n,x.c+x.cs);if(!x.head)return;for(var j=x.c;j<x.c+x.cs;j++){if(!by[j]||by[j].r<=x.r)by[j]=x}});
    var out=[],seen=new Map,cnt={};for(var j=0;j<n;j++){var x=by[j];if(!x)continue;if(seen.has(x.td)){seen.get(x.td).js.push(j);continue}
      var l=lbl(x.td),k=norm(l);if(!k)continue;cnt[k]=(cnt[k]||0)+1;var o={key:cnt[k]>1?k+"#"+cnt[k]:k,label:l,js:[j],td:x.td};seen.set(x.td,o);out.push(o)}
    return{cols:out,n:n}}
  function info(t){restore(t);var cells=grid(t);var L=leaves(cells);return{cells:cells,cols:L.cols,n:L.n}}
  function apply(t,set){var I=info(t);var hid={};var tot=0;I.cols.forEach(function(c){if(set[c.key]){c.js.forEach(function(j){hid[j]=1;tot++})}});
    if(!tot||tot>=I.n)return I;
    I.cells.forEach(function(x){var k=0;for(var j=x.c;j<x.c+x.cs;j++)if(hid[j])k++;if(!k)return;if(k>=x.cs)x.td.classList.add("ig-ch");else{x.td.setAttribute("data-ocs",String(x.cs));x.td.setAttribute("colspan",String(x.cs-k))}});
    return I}
  function tables(root){return[].slice.call((root||document.getElementById("tradeReportResults")||{querySelectorAll:function(){return[]}}).querySelectorAll("table")).filter(function(t){return!t.classList.contains("kpi-t")&&t.tHead})}
  function applyAll(){if(!onSales())return;var set=window.igColHiddenSet();tables().forEach(function(t){try{apply(t,set)}catch(e){}});badge()}
  window.igColApplyAll=applyAll;
  /* للطباعة والإكسيل: نشيل الأعمدة المخفية من أي جدول في المستند */
  window.igColStripHtml=function(html,k){var set=window.igColHiddenSet(k);if(!Object.keys(set).length||typeof DOMParser==="undefined")return html;
    var doc=new DOMParser().parseFromString(String(html),"text/html");var ch=false;
    tables(doc).forEach(function(t){apply(t,set);[].slice.call(t.querySelectorAll(".ig-ch")).forEach(function(c){c.remove();ch=true});[].slice.call(t.querySelectorAll("[data-ocs]")).forEach(function(c){c.removeAttribute("data-ocs");ch=true})});
    if(!ch)return html;return"<!DOCTYPE html>"+doc.documentElement.outerHTML};
  /* القائمة */
  var CSS='<style id="igColCss">.ig-ch{display:none!important}#igColMenu{position:fixed;z-index:99999;background:#fff;color:#0f2a52;border:1px solid #d8e0ea;border-radius:12px;box-shadow:0 12px 32px rgba(15,42,82,.22);padding:8px;min-width:230px;max-width:min(320px,92vw);max-height:min(70vh,520px);overflow:auto;font-family:inherit;font-size:13.5px;direction:rtl}'+
    '#igColMenu button.act{display:block;width:100%;text-align:right;background:#fff8e6;border:1px solid #e8d7ad;color:#7a5a00;border-radius:8px;padding:7px 10px;font-weight:800;cursor:pointer;margin:2px 0 6px;font-family:inherit;font-size:13px}'+
    '#igColMenu .ttl{font-weight:900;font-size:12px;color:#64748b;margin:6px 4px 4px}#igColMenu label{display:flex;align-items:center;gap:8px;padding:6px 6px;border-radius:7px;cursor:pointer;font-weight:700;line-height:1.35}#igColMenu label:hover{background:#f1f5f9}'+
    '#igColMenu input{width:17px;height:17px;accent-color:#0f2a52;flex:0 0 auto}#igColMenu button.all{display:block;width:100%;margin-top:6px;background:#0f2a52;color:#fff;border:0;border-radius:8px;padding:8px;font-weight:800;cursor:pointer;font-family:inherit}'+
    '.ig-colbtn b{display:inline-block;min-width:18px;padding:0 5px;margin-inline-start:4px;border-radius:999px;background:#b42318;color:#fff;font-size:11px;line-height:18px}'+
    '#tradeReportResults table thead th{-webkit-touch-callout:none}</style>';
  function css(){if(!document.getElementById("igColCss"))document.head.insertAdjacentHTML("beforeend",CSS)}
  function closeMenu(){var m=document.getElementById("igColMenu");if(m)m.remove()}
  function mainTable(){var ts=tables();ts.sort(function(a,b){return b.rows.length-a.rows.length});return ts[0]||null}
  function openMenu(t,th,x,y){if(!t)return;css();closeMenu();var k=modeKey(),set=window.igColHiddenSet(k);var I=info(t);
    var hideKeys=[],hl="";
    if(th){var cell=null;I.cells.forEach(function(c){if(c.td===th)cell=c});if(cell){I.cols.forEach(function(c){if(c.js.some(function(j){return j>=cell.c&&j<cell.c+cell.cs}))hideKeys.push(c.key)});hl=lbl(th)}}
    apply(t,set);
    var m=document.createElement("div");m.id="igColMenu";
    m.innerHTML=(hideKeys.length&&hideKeys.length<I.cols.length?'<button type="button" class="act" data-act="hide">🙈 إخفاء «'+E(hl)+'»'+(hideKeys.length>1?" ("+hideKeys.length+" أعمدة)":"")+"</button>":"")+
      '<div class="ttl">الأعمدة الظاهرة</div>'+I.cols.map(function(c){return'<label><input type="checkbox" data-k="'+E(c.key)+'"'+(set[c.key]?"":" checked")+"><span>"+E(c.label)+"</span></label>"}).join("")+
      '<button type="button" class="all" data-act="all">إظهار كل الأعمدة</button>';
    document.body.appendChild(m);
    var W=window.innerWidth||1024,H=window.innerHeight||768,mw=m.offsetWidth||240,mh=m.offsetHeight||300;
    m.style.left=Math.max(6,Math.min(x,W-mw-6))+"px";m.style.top=Math.max(6,Math.min(y,H-mh-6))+"px";
    function commit(a){var keys=I.cols.map(function(c){return c.key});if(a.filter(function(q){return keys.indexOf(q)>=0}).length>=keys.length){try{toast("لازم يفضل عمود واحد على الأقل","err")}catch(e){}return false}save(k,a);applyAll();return true}
    m.addEventListener("click",function(e){var b=e.target.closest&&e.target.closest("button[data-act]");if(!b)return;var a=load(k).slice();
      if(b.getAttribute("data-act")==="hide"){hideKeys.forEach(function(q){if(a.indexOf(q)<0)a.push(q)});if(commit(a))closeMenu()}
      else{save(k,[]);applyAll();closeMenu()}});
    m.addEventListener("change",function(e){var cb=e.target;if(!cb||!cb.getAttribute)return;var q=cb.getAttribute("data-k"),a=load(k).filter(function(z){return z!==q});if(!cb.checked)a.push(q);if(!commit(a))cb.checked=true});
  }
  window.igColOpenMenu=openMenu;
  document.addEventListener("contextmenu",function(e){if(!onSales())return;var th=e.target&&e.target.closest&&e.target.closest("#tradeReportResults table thead th");if(!th)return;var t=th.closest("table");if(!t||t.classList.contains("kpi-t"))return;e.preventDefault();openMenu(t,th,e.clientX,e.clientY)});
  var lp=null;
  document.addEventListener("touchstart",function(e){if(!onSales())return;var th=e.target&&e.target.closest&&e.target.closest("#tradeReportResults table thead th");if(!th)return;var p=e.touches&&e.touches[0];clearTimeout(lp);lp=setTimeout(function(){openMenu(th.closest("table"),th,p?p.clientX:20,p?p.clientY:80)},550)},{passive:true});
  ["touchend","touchmove","touchcancel"].forEach(function(ev){document.addEventListener(ev,function(){clearTimeout(lp)},{passive:true})});
  document.addEventListener("mousedown",function(e){var m=document.getElementById("igColMenu");if(m&&!m.contains(e.target)&&!(e.target.closest&&e.target.closest(".ig-colbtn")))closeMenu()},true);
  document.addEventListener("keydown",function(e){if(e.key==="Escape")closeMenu()});
  /* زر «الأعمدة» جنب التابات */
  function badge(){var b=document.querySelector(".trade-report .ig-colbtn");if(!b)return;var n=load(modeKey()).length,hh="☰ الأعمدة"+(n?"<b>"+n+"</b>":"");if(b.innerHTML!==hh)b.innerHTML=hh;b.title=n?n+" عمود مخفي — اضغط للإظهار":"إظهار وإخفاء الأعمدة (أو كليك يمين على عنوان العمود)"}
  function ensureBtn(){var box=document.querySelector(".trade-report .pr-mode-tabs");if(!box||box.querySelector(".ig-colbtn"))return;css();
    box.insertAdjacentHTML("beforeend",'<button type="button" class="btn ghost ig-colbtn">☰ الأعمدة</button>');
    box.querySelector(".ig-colbtn").addEventListener("click",function(e){e.preventDefault();e.stopPropagation();if(document.getElementById("igColMenu")){closeMenu();return}var r=this.getBoundingClientRect?this.getBoundingClientRect():{left:20,bottom:80};openMenu(mainTable(),null,r.left,r.bottom+4)})}
  var tm=null;function sched(){clearTimeout(tm);tm=setTimeout(function(){try{if(onSales()){css();ensureBtn();applyAll()}}catch(e){}},40)}
  try{new MutationObserver(function(ms){for(var i=0;i<ms.length;i++){var t=ms[i].target;if(t&&t.id==="igColMenu"||(t&&t.closest&&t.closest("#igColMenu")))continue;sched();return}}).observe(document.body,{childList:true,subtree:true})}catch(e){}
  var _r=window.renderTradeReport;
  if(typeof _r==="function"&&!_r.__ig61){var w=function(){var r=_r.apply(this,arguments);try{if(onSales()){css();ensureBtn();applyAll()}}catch(e){}return r};w.__ig61=true;window.renderTradeReport=w;try{renderTradeReport=w}catch(e){}}
  /* التصدير: أي مستند بيطلع من تقرير المبيعات يمشي على الأعمدة الظاهرة */
  var EXP=null;
  var _o=window.openReportPreview;
  if(typeof _o==="function"&&!_o.__ig61){var o=function(html){if(EXP&&typeof html==="string"){try{arguments[0]=window.igColStripHtml(html,EXP)}catch(e){}}return _o.apply(this,arguments)};o.__ig61=true;window.openReportPreview=o;try{openReportPreview=o}catch(e){}}
  var _x=window.igSaveXlsx;
  if(typeof _x==="function"&&!_x.__ig61){var xx=function(html){if(EXP&&typeof html==="string"){try{arguments[0]=window.igColStripHtml(html,EXP)}catch(e){}}return _x.apply(this,arguments)};xx.__ig61=true;window.igSaveXlsx=xx;try{igSaveXlsx=xx}catch(e){}}
  var _e=window.tradeReportExport;
  if(typeof _e==="function"&&!_e.__ig61){var ex=function(kind){if(kind!=="salesReport"&&kind!=="purchaseReport")return _e.apply(this,arguments);EXP=modeKey();try{return _e.apply(this,arguments)}finally{setTimeout(function(){EXP=null},0)}};ex.__ig61=true;window.tradeReportExport=ex;try{tradeReportExport=ex}catch(e){}}
})();

/* 62) تقرير المشتريات: تاب «مجمع حسب الفاتورة» زي «تفصيلي» المبيعات — سطر لكل فاتورة/بوليصة مشتريات:
   التاريخ، رقم الفاتورة، المورد، أمر البيع والعميل، الوحدة، الكمية والكمية الفعلية، قبل الضريبة، خصم تجاري، الضريبة، ضريبة الخصم، الصافي،
   متوسط سعر الشراء للوحدة شامل الضريبة، والحالة. نفس الفترة والفلاتر، كروت ملخص، سطر إجمالي، طباعة وإكسل منسقين. */
(function(){
  if(window.__ig62)return;window.__ig62=true;
  var MODE="byinvoice",LBL="مجمع حسب الفاتورة";
  function E(x){x=x==null?"":String(x);try{if(typeof escapeHtml==="function")return escapeHtml(x)}catch(e){}return x.replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;")}
  function M(v){return Number(v||0).toLocaleString("en-US",{minimumFractionDigits:2,maximumFractionDigits:2})}
  function T(v){return Number(v||0).toLocaleString("en-US",{minimumFractionDigits:3,maximumFractionDigits:3})}
  function AV(v){return v==null||!isFinite(v)?"—":M(v)}
  function F(){try{return typeof prF==="function"?prF():(tradeReportFilters.purchaseReport||{})}catch(e){try{return tradeReportFilters.purchaseReport||{}}catch(_){return{}}}}
  function cur(){try{return state.settings.currency||"جنيه"}catch(e){return"جنيه"}}
  function money(){try{return typeof showBuy==="function"?!!showBuy("purchaseReport"):true}catch(e){return true}}
  function conv(r,um,k){try{var x=Object.assign({},r,{weight:+r[k]||0});return prConv(x,um)}catch(e){return{unit:r.lineUnit||"—",w:+r[k]||0}}}
  function invMap(){var m=new Map;var a=[];try{a=a.concat((igPurchaseDocs&&igPurchaseDocs.invoices)||[])}catch(e){}try{a=a.concat(pmInvoices()||[])}catch(e){}a.forEach(function(v){if(v&&v.id!=null)m.set(String(v.id),v)});return m}
  function stOf(v){if(!v)return"—";if(v._pm)return v.status==="settled"?"بوليصة مسوّاة مخزنيًا":"بوليصة غير مسوّاة";return v.status==="posted"?"فاتورة مرحّلة":String(v.status||"—")}
  window.igPrInvData=function(){
    var f=F(),um=f.unitMode||"used",rows=[];try{rows=tradeReportRows("purchaseReport")||[]}catch(e){rows=[]}
    var IM=invMap(),G=new Map;
    rows.forEach(function(r){var k=String(r.invoiceId!=null?r.invoiceId:(r.policy||"")+"|"+(r.date||""));var g=G.get(k);
      if(!g){var inv=IM.get(String(r.invoiceId));g={id:k,inv:inv,date:r.date||"",no:r.policy||"",supplier:r.supplier||"",order:r.order||"",customer:r.customer||"",units:new Map,sub:0,disc:0,tax:0,net:0,n:0};G.set(k,g)}
      var cq=conv(r,um,"qty"),cw=conv(r,um,"weight"),u=cw.unit||cq.unit||"—",x=g.units.get(u)||{qty:0,weight:0};x.qty+=+cq.w||0;x.weight+=+cw.w||0;g.units.set(u,x);
      g.sub+=+r.subtotal||0;g.disc+=+r.discount||0;g.tax+=+r.tax||0;g.net+=+r.net||0;g.n++});
    var list=Array.from(G.values()).map(function(g){var c=null;try{c=g.inv?igPcalc(g.inv):null}catch(e){c=null}
      /* ضريبة الخصم والمصاريف على مستوى الفاتورة: بالكامل لو كل سطورها في التقرير، وبالنسبة لو الفلاتر شالت سطور */
      var full=c?(+c.netExVat||0):0,ratio=c&&Math.abs(full)>1e-9?Math.min(1,g.sub/full):1;
      var wh=c?Math.round((+c.withholding||0)*ratio*100)/100:0,ch=c?Math.round((+c.charges||0)*ratio*100)/100:0;
      var one=g.units.size===1?Array.from(g.units.values())[0]:null;
      return{id:g.id,date:g.date,no:g.no,supplier:g.supplier,order:g.order,customer:g.customer,units:g.units,lines:g.n,sub:g.sub,disc:g.disc,tax:g.tax,wh:wh,ch:ch,net:Math.round((g.net+ch-wh)*100)/100,
        avg:one&&Math.abs(one.weight)>1e-9?(g.sub+g.tax)/one.weight:null,status:stOf(g.inv),pm:!!(g.inv&&g.inv._pm)}});
    list.sort(function(a,b){return String(b.date).localeCompare(String(a.date))||String(b.no).localeCompare(String(a.no),"ar",{numeric:true})});
    var t={units:new Map,sub:0,disc:0,tax:0,wh:0,ch:0,net:0};
    list.forEach(function(x){x.units.forEach(function(v,u){var y=t.units.get(u)||{qty:0,weight:0};y.qty+=v.qty;y.weight+=v.weight;t.units.set(u,y)});t.sub+=x.sub;t.disc+=x.disc;t.tax+=x.tax;t.wh+=x.wh;t.ch+=x.ch;t.net+=x.net});
    var ou=t.units.size===1?Array.from(t.units.values())[0]:null;t.avg=ou&&Math.abs(ou.weight)>1e-9?(t.sub+t.tax)/ou.weight:null;
    return{list:list,t:t,f:f,money:money(),hasCh:list.some(function(x){return Math.abs(x.ch)>1e-9})};
  };
  function uN(m){return m&&m.size?Array.from(m.keys()).map(E).join("<br>"):"—"}
  function uC(m,k){return m&&m.size?Array.from(m.values()).map(function(x){return T(x[k])}).join("<br>"):T(0)}
  function head(d){return["التاريخ","رقم الفاتورة / البوليصة","المورد","أمر البيع","العميل","الوحدة","كمية الفاتورة","الكمية الفعلية"].concat(d.money?["قبل الضريبة","خصم تجاري","الضريبة","ضريبة الخصم"].concat(d.hasCh?["مصاريف إضافية"]:[]).concat(["صافي المشتريات","متوسط سعر الشراء للوحدة (شامل الضريبة)"]):[]).concat(["الحالة"])}
  function rowsHtml(d,doc){var n=doc?"n":"num";var c=function(v,cls){return'<td class="'+n+(cls?" "+cls:"")+'">'+v+"</td>"};
    return d.list.map(function(x){return"<tr>"+"<td>"+E(x.date||"—")+"</td><td><b>"+E(x.no||"—")+"</b></td><td>"+E(x.supplier||"—")+"</td><td>"+E(x.order||"—")+"</td><td>"+E(x.customer||"—")+"</td><td>"+uN(x.units)+"</td>"+c(uC(x.units,"qty"))+c(uC(x.units,"weight"))+
      (d.money?c(M(x.sub))+c(M(x.disc))+c(M(x.tax))+c(M(x.wh))+(d.hasCh?c(M(x.ch)):"")+c("<b>"+M(x.net)+"</b>","net")+c(AV(x.avg)):"")+"<td>"+E(x.status)+"</td></tr>"}).join("")}
  function footHtml(d,doc){var n=doc?"n":"num",t=d.t;var c=function(v,cls){return'<td class="'+n+(cls?" "+cls:"")+'">'+v+"</td>"};
    return'<tr><td colspan="5">الإجمالي ('+d.list.length+" فاتورة)</td><td>"+uN(t.units)+"</td>"+c(uC(t.units,"qty"))+c(uC(t.units,"weight"))+(d.money?c(M(t.sub))+c(M(t.disc))+c(M(t.tax))+c(M(t.wh))+(d.hasCh?c(M(t.ch)):"")+c(M(t.net),"net")+c(AV(t.avg)):"")+"<td></td></tr>"}
  function cards(d){var t=d.t,cu=cur(),ou=t.units.size===1?Array.from(t.units.entries())[0]:null;
    var k=[["عدد الفواتير",String(d.list.length),"فاتورة / بوليصة"],["كمية الفاتورة",ou?T(ou[1].qty):"—",ou?ou[0]:"أكتر من وحدة"],["الكمية الفعلية",ou?T(ou[1].weight):"—",ou?ou[0]:"أكتر من وحدة"]];
    if(d.money){k.push(["قيمة الشراء قبل الضريبة",M(t.sub),cu]);k.push(["خصم تجاري",M(t.disc),cu]);k.push(["الضريبة",M(t.tax),cu]);k.push(["ضريبة الخصم (أ.ت.ص)",M(t.wh),cu]);k.push(["صافي المشتريات",M(t.net),cu])}
    return k}
  function render(){
    var el=document.getElementById("tradeReportResults");if(!el)return;var d=window.igPrInvData(),H=head(d);
    var kp='<div class="kpis compact">'+cards(d).map(function(x){return'<div class="kpi"><div class="lbl">'+E(x[0])+'</div><div class="val small">'+x[1]+'</div><div class="sub">'+E(x[2])+"</div></div>"}).join("")+"</div>";
    var kw="";try{kw=(typeof trBar==="function"?trBar("kpi","trKpiBar","📊 ملخص المبالغ"):"")+'<div id="trKpis" style="'+(typeof trUi!=="undefined"&&trUi&&trUi.kpi===false?"display:none":"")+'">'+kp+"</div>"}catch(e){kw='<div id="trKpis">'+kp+"</div>"}
    el.innerHTML=kw+'<div class="card"><div class="head"><h3>المشتريات '+LBL+'</h3><span class="count">'+d.list.length+" فاتورة / بوليصة مطابقة للفلاتر</span></div>"+'<div class="body" style="padding:0"><div class="tbl-wrap"><table class="trade-report-table ig-prinv-t" style="min-width:1250px"><thead><tr>'+H.map(function(h){return"<th>"+h+"</th>"}).join("")+"</tr></thead><tbody>"+(rowsHtml(d,false)||'<tr><td colspan="'+H.length+'"><div class="empty" style="padding:28px">لا توجد فواتير مشتريات مطابقة للفلاتر</div></td></tr>')+"</tbody>"+(d.list.length?'<tfoot style="position:sticky;bottom:0;z-index:2">'+footHtml(d,false)+"</tfoot>":"")+'</table></div></div></div><div class="pr-note" style="margin-top:6px">سطر لكل فاتورة مشتريات مرحّلة أو بوليصة توريد. ضريبة الخصم على مستوى الفاتورة. على الموبايل اسحب الجدول أفقيًا لرؤية باقي الأعمدة.</div>';
  }
  function filterLine(f){var p=["الفترة: "+(f.from||"البداية")+" إلى "+(f.to||"النهاية")];if(f.supplier)p.push("المورد: "+f.supplier);if(f.clsFrom||f.clsTo)p.push("التصنيف: "+(f.clsFrom||"…")+" إلى "+(f.clsTo||"…"));if(f.itemFrom||f.itemTo)p.push("الصنف: "+(f.itemFrom||"…")+" إلى "+(f.itemTo||"…"));if(f.supFrom||f.supTo)p.push("المورد: "+(f.supFrom||"…")+" إلى "+(f.supTo||"…"));if(String(f.q||"").trim())p.push("بحث: "+String(f.q).trim());p.push("وحدة العرض: "+((f.unitMode||"used")==="base"?"الوحدة الأساسية":"الوحدة المستخدمة"));return p.map(E).join(" · ")}
  var CSS="th,thead th,tfoot td,.kpi-t th,.kpi-t td,h3.sec{-webkit-print-color-adjust:exact!important;print-color-adjust:exact!important}"+
    "body{font-family:Cairo,CairoEmb,'Segoe UI',Tahoma,Arial,sans-serif;color:#0f2a52;padding:14px}"+
    "p.flt{text-align:center;font-weight:700;color:#334155;margin:2px 0 6px;font-size:11.5px}"+
    "h3.sec{margin:16px 0 0;padding:7px 12px;background:#0f2a52;color:#fff;font-size:13px;border-radius:8px 8px 0 0;border-bottom:3px solid #d4a017}h3.sec small{font-weight:600;color:#e8d7ad;font-size:11px;margin-inline-start:8px}"+
    "table{width:100%;border-collapse:collapse;font-size:11.5px;margin-bottom:10px}th{background:#14375e;color:#fff;font-weight:800;white-space:normal;line-height:1.3}"+
    "th,td{border:1px solid #c9d5e3;padding:6px 7px;text-align:center;vertical-align:middle}td{font-weight:700}td.n{font-weight:800;direction:ltr;white-space:nowrap;font-variant-numeric:tabular-nums}td.net{color:#0f5132;font-weight:900}"+
    "tbody tr:nth-child(even) td{background:#f4f7fb}tfoot td{background:#fbf3dc;color:#0f2a52;font-weight:900;border-top:2.5px solid #d4a017;font-size:12px}"+
    ".kpi-t{margin:10px 0 4px}.kpi-t th{background:#fff8e6;color:#7a5a00;border-color:#e8d7ad;font-size:10.5px;white-space:normal}.kpi-t td{font-size:14px;font-weight:900;color:#0f2a52;border-color:#e8d7ad;direction:ltr}.kpi-t tr.sub td{font-size:10px;color:#64748b;font-weight:700;direction:rtl}"+
    "@media print{@page{size:A4 landscape;margin:8mm}body{padding:0}tr{break-inside:avoid}thead{display:table-header-group}tfoot{display:table-footer-group}}";
  window.igPrInvDoc=function(){
    var d=window.igPrInvData();if(!d.list.length)return null;var f=d.f,title="تقرير المشتريات "+LBL,K=cards(d),H=head(d);
    var kpi='<table class="kpi-t"><thead><tr>'+K.map(function(c){return"<th>"+E(c[0])+"</th>"}).join("")+"</tr></thead><tbody><tr>"+K.map(function(c){return"<td>"+c[1]+"</td>"}).join("")+'</tr><tr class="sub">'+K.map(function(c){return"<td>"+E(c[2])+"</td>"}).join("")+"</tr></tbody></table>";
    var hd="";try{hd=typeof igRepHead==="function"?igRepHead(title):"<h1>"+E(title)+"</h1>"}catch(e){hd="<h1>"+E(title)+"</h1>"}
    var html='<!DOCTYPE html><html lang="ar" dir="rtl"><head><meta charset="UTF-8"><title>'+E(title)+"</title><style>"+CSS+'</style></head><body data-cell-wrap="1">'+hd+'<p class="flt">'+filterLine(f)+'</p><p class="flt">تاريخ الاستخراج: '+(new Date).toLocaleDateString("en-GB")+"</p>"+kpi+
      '<h3 class="sec">المشتريات '+LBL+"<small> · "+d.list.length+" فاتورة / بوليصة</small></h3><table><thead><tr>"+H.map(function(h){return"<th>"+h+"</th>"}).join("")+"</tr></thead><tbody>"+rowsHtml(d,true)+"</tbody><tfoot>"+footHtml(d,true)+"</tfoot></table></body></html>";
    try{if(typeof window.igV7DmyHtml==="function")html=window.igV7DmyHtml(html)}catch(e){}
    return{html:html,title:title,f:f};
  };
  /* التاب: بعد «تفصيلي» على طول */
  try{if(typeof PR_MODES!=="undefined"&&!PR_MODES.some(function(m){return m[0]===MODE})){var at=PR_MODES.findIndex(function(m){return m[0]==="detail"});PR_MODES.splice(at>=0?at+1:PR_MODES.length,0,[MODE,LBL])}}catch(e){console.warn("pr byinvoice tab",e)}
  var _pr=null;try{_pr=prRender}catch(e){_pr=window.prRender}
  if(typeof _pr==="function"&&!_pr.__ig62){var w=function(){if(String(F().mode)===MODE){try{render()}catch(e){console.warn("pr byinvoice",e)}return}return _pr.apply(this,arguments)};w.__ig62=true;window.prRender=w;try{prRender=w}catch(e){}}
  var _pb=null;try{_pb=prBuild}catch(e){_pb=window.prBuild}
  if(typeof _pb==="function"&&!_pb.__ig62){var b=function(){if(String(F().mode)!==MODE)return _pb.apply(this,arguments);var d=window.igPrInvData(),H=head(d);return{title:"المشتريات "+LBL,count:d.list.length+" فاتورة",head:H,body:rowsHtml(d,false),foot:d.list.length?footHtml(d,false):""}};b.__ig62=true;window.prBuild=b;try{prBuild=b}catch(e){}}
  var _px=null;try{_px=prExport}catch(e){_px=window.prExport}
  if(typeof _px==="function"&&!_px.__ig62){var x=function(format){if(String(F().mode)!==MODE)return _px.apply(this,arguments);
      var d=null;try{d=window.igPrInvDoc()}catch(e){console.warn("pr byinvoice export",e)}
      if(!d){try{toast("لا توجد بيانات مطابقة للتصدير","err")}catch(e){}return}
      var base=["تقرير_المشتريات_مجمع_حسب_الفاتورة",d.f.from||"",d.f.to||""].filter(Boolean).join("_");try{base=typeof igSafeFileName==="function"?igSafeFileName(base):base}catch(e){}
      if(format==="excel"){igSaveXlsx(d.html.replace(/[\u200e\u200f]/g,""),base);try{toast("تم تجهيز ملف Excel المنسق","ok")}catch(e){}}
      else openReportPreview(d.html,d.title,base,undefined,undefined,d.f.to||"")};
    x.__ig62=true;window.prExport=x;try{prExport=x}catch(e){}}
})();

/* 63) كشف حساب البنك/الخزينة: لو الجهاز شايل نسخة قديمة من سند أو تحويل مرحّل
   (مثلًا تحويل 1 بنك مصر ← عهدة أدمن: على الجهاز 50,000 بقيد قديم اتلغى، وعلى السيرفر 60,000 بقيد 120052)
   النسخة القديمة كانت بتغلب، فالقيد الحقيقي يطلع «قيد GL» والحركة تتحسب مرتين.
   هنا: لو نسخة السيرفر مرحّلة بقيد شغال، ونسخة الجهاز مش مربوطة بنفس القيد ولا بقيد شغال تاني،
   ناخد نسخة السيرفر (ونحفظ النسخة المحلية احتياطي). ده تعديل على الجهاز بس، مفيش أي كتابة على السيرفر. */
(function(){
  if(window.__ig63)return;window.__ig63=true;
  function H(e){try{return txHash(e)}catch(_){return JSON.stringify(e)}}
  function snap(){try{return txSnap}catch(_){return null}}
  function find(id){var a=[state.treasuryEntries||[],state.treasuryTransfers||[]];for(var k=0;k<a.length;k++){for(var i=0;i<a[k].length;i++){if(a[k][i]&&a[k][i].id===id)return{arr:a[k],i:i}}}return null}
  async function liveIds(ids){var out=new Set;ids=Array.from(new Set(ids.filter(Boolean).map(String)));
    for(var i=0;i<ids.length;i+=200){var r=await sb.from("gl_entries").select("id,status,deleted_at").in("id",ids.slice(i,i+200));if(r.error)throw r.error;(r.data||[]).forEach(function(e){if(e&&e.status==="posted"&&!e.deleted_at)out.add(String(e.id))})}
    return out}
  async function heal(rows,why){
    var cand=[];
    (rows||[]).forEach(function(x){if(!x||x.deleted_at||!x.data||!x.data.id||!x.data.postedEntryId)return;var f=find(x.data.id),loc=f?f.arr[f.i]:null;
      if(loc&&String(loc.postedEntryId||"")===String(x.data.postedEntryId))return;cand.push({d:x.data,f:f,loc:loc})});
    if(!cand.length)return 0;
    var ids=[];cand.forEach(function(c){ids.push(c.d.postedEntryId);if(c.loc&&c.loc.postedEntryId)ids.push(c.loc.postedEntryId)});
    var live=await liveIds(ids);
    var bkKey="irongate_tx_conflict_backup"+(typeof CO_SFX!=="undefined"?CO_SFX:""),bk=[];try{bk=JSON.parse(localStorage.getItem(bkKey)||"[]")}catch(_){}
    var n=0,S=snap(),at=(new Date).toISOString(),done=[];
    cand.forEach(function(c){
      if(!live.has(String(c.d.postedEntryId)))return;
      if(c.loc&&c.loc.postedEntryId&&live.has(String(c.loc.postedEntryId)))return;
      var nd=JSON.parse(JSON.stringify(c.d));try{var t=txNormRow(nd);if(t)nd=t}catch(_){}
      if(c.f){bk.push({at:at,id:nd.id,local:c.loc,why:"stale-posted:"+why});c.f.arr[c.f.i]=nd}
      else if(nd.entryKind==="transfer"){state.treasuryTransfers=state.treasuryTransfers||[];state.treasuryTransfers.push(nd)}
      else{state.treasuryEntries=state.treasuryEntries||[];state.treasuryEntries.push(nd)}
      try{if(S)S.set(nd.id,H(nd))}catch(_){}
      n++;done.push((nd.entryKind==="transfer"?"تحويل ":"سند ")+(nd.no||nd.id)+" ← قيد "+(nd.postedEntryNo||""))});
    if(!n)return 0;
    try{localStorage.setItem(bkKey,JSON.stringify(bk.slice(-30)))}catch(_){}
    try{if(typeof txSaveSyncMap==="function")txSaveSyncMap()}catch(_){}
    try{if(typeof saveState==="function")saveState()}catch(_){}
    try{console.info("[63] أخدنا نسخة السيرفر لـ",done)}catch(_){}
    window.__ig63Last=done;
    return n}
  window.igHealStalePosted=heal;
  async function fetchRows(col,vals){var out=[];vals=Array.from(new Set(vals.filter(Boolean).map(String)));
    for(var i=0;i<vals.length;i+=100){var r=await sb.from("treasury_entries").select("id,data,deleted_at").in(col,vals.slice(i,i+100));if(r.error)throw r.error;out.push.apply(out,r.data||[])}
    return out}
  /* عند تحميل الخزينة: السندات اللي نسختها على الجهاز مختلفة عن السيرفر بس */
  async function healAfterLoad(){var S=snap();if(!S||typeof txReady==="undefined"||!txReady)return 0;
    var ids=[];[].concat(state.treasuryEntries||[],state.treasuryTransfers||[]).forEach(function(e){if(e&&e.id&&S.has(e.id)&&H(e)!==S.get(e.id))ids.push(e.id)});
    if(!ids.length)return 0;return heal(await fetchRows("id",ids),"load")}
  window.igHealAfterLoad=healAfterLoad;
  var _tl=null;try{_tl=txLoadTreasuryFromDb}catch(e){_tl=window.txLoadTreasuryFromDb}
  if(typeof _tl==="function"&&!_tl.__ig63){var wl=async function(){var r=await _tl.apply(this,arguments);try{await healAfterLoad()}catch(e){try{console.warn("[63] load",e)}catch(_){}}return r};wl.__ig63=true;window.txLoadTreasuryFromDb=wl;try{txLoadTreasuryFromDb=wl}catch(e){}}
  /* في الكشف نفسه: أي قيد على الحساب مش مربوط بمستند، نشوف هل في سند على السيرفر مربوط بيه */
  var _gl=null;try{_gl=treasuryStmtLoadGL}catch(e){_gl=window.treasuryStmtLoadGL}
  if(typeof _gl==="function"&&!_gl.__ig63){var wg=async function(){var g=await _gl.apply(this,arguments);
      try{if(g&&g.available&&(g.periodLines||[]).length){var refs=treasuryStmtPostedRefs();var un=[];g.periodLines.forEach(function(l){if(!refs.ids.has(String(l.entry_id))&&!refs.nos.has(String(l.no||"")))un.push(l.entry_id)});
        if(un.length)await heal(await fetchRows("data->>postedEntryId",un),"stmt")}}catch(e){try{console.warn("[63] stmt",e)}catch(_){}}
      return g};wg.__ig63=true;window.treasuryStmtLoadGL=wg;try{treasuryStmtLoadGL=wg}catch(e){}}
})();

/* 64) منع ترحيل نفس السند/التحويل مرتين (حالة دفعة 154 ترانس سبلاي: قيد 120077 ثم 120081 من جهاز كان شايل نسخة قديمة غير مرحّلة)
   قبل أي ترحيل (فردي أو جماعي، سندات أو تحويلات): نسأل السيرفر.
   - لو نسخة السيرفر مرحّلة بقيد شغال: نوقف، ونحدّث نسخة الجهاز من السيرفر.
   - لو في قيد شغال بنفس المستند ونفس المبلغ: في الترحيل الفردي نسأل للتأكيد، وفي الجماعي نوقف الحركة دي بس. */
(function(){
  if(window.__ig64)return;window.__ig64=true;
  async function live(id){if(!id)return null;var r=await sb.from("gl_entries").select("id,entry_no,status,deleted_at").eq("id",id).maybeSingle();if(r.error)throw r.error;var e=r.data;return e&&e.status==="posted"&&!e.deleted_at?e:null}
  async function check(id,ref,total){
    var r=await sb.from("treasury_entries").select("id,data,deleted_at").eq("id",id).maybeSingle();if(r.error)throw r.error;
    var x=r.data;
    if(x&&!x.deleted_at&&x.data&&x.data.postedEntryId){var e=await live(x.data.postedEntryId);
      if(e){try{if(window.igHealStalePosted)await window.igHealStalePosted([x],"post")}catch(_){}return{posted:String(e.entry_no||x.data.postedEntryNo||"")}}}
    if(ref){var q=await sb.from("gl_entries").select("id,entry_no,total_debit,status,deleted_at").like("description","%[مستند: "+ref+"]%").eq("status","posted");if(q.error)throw q.error;
      var same=(q.data||[]).filter(function(g){return!g.deleted_at&&(!(total>0)||Math.abs((+g.total_debit||0)-total)<.005)});
      if(same.length)return{dup:same.map(function(g){return g.entry_no}).join(" · ")}}
    return{}}
  window.igPostGuardCheck=check;
  function refresh(dir){try{if(typeof renderTreasury==="function"&&document.getElementById("txBody"))renderTreasury(dir)}catch(_){}try{if(typeof renderAdjustments==="function"&&document.getElementById("adjView"))renderAdjustments(dir)}catch(_){}try{if(typeof renderTreasuryTransfer==="function")renderTreasuryTransfer()}catch(_){}}
  function msgPosted(no){return"الحركة دي مترحّلة بالفعل على السيرفر بقيد "+no+" — حدّثنا نسختها عندك ومش هنرحّلها تاني"}
  function msgDup(no){return"في قيد شغال على نفس المستند وبنفس المبلغ: "+no}
  function wrapDo(name,ctxName,kind){var o=null;try{o=eval(name)}catch(e){o=window[name]}if(typeof o!=="function"||o.__ig64)return;
    var w=async function(){var X=window[ctxName];if(!X||!X.id)return o.apply(this,arguments);var self=this,args=arguments;
      var loc=kind==="trf"?(state.treasuryTransfers||[]).find(function(t){return t&&t.id===X.id}):(state.treasuryEntries||[]).find(function(t){return t&&t.id===X.id});
      var ref=loc?(kind==="trf"?"تحويل "+(loc.no||""):((X.direction||loc.direction)==="in"?"تحصيل ":"دفعة ")+(loc.no||"")):"";
      var c;try{c=await check(X.id,ref,X.plan&&X.plan.td?X.plan.td/100:0)}catch(err){toast("تعذر التأكد من حالة الحركة على السيرفر، جرّب تاني: "+(err&&err.message||err),"err");return}
      if(c.posted){toast(msgPosted(c.posted),"err");try{closeModal()}catch(_){}refresh(X.direction||(loc&&loc.direction));return}
      if(c.dup){var ok=false;try{ok=await askConfirm(msgDup(c.dup)+". لو ده قيد قديم المفروض يتلغى، لغيه الأول. ترحّل قيد جديد برضو؟",{title:"احتمال ترحيل مكرر",ok:"أيوه، رحّل",cancel:"لا"})}catch(_){}if(!ok)return}
      return o.apply(self,args)};
    w.__ig64=true;window[name]=w;try{eval(name+"=w")}catch(e){}}
  function wrapCore(name,kind){var o=null;try{o=eval(name)}catch(e){o=window[name]}if(typeof o!=="function"||o.__ig64)return;
    var w=async function(t,a2,a3){var plan=kind==="trf"?a2:a3,dir=kind==="trf"?"":a2;
      var ref=kind==="trf"?"تحويل "+(t&&t.no||""):((dir||t&&t.direction)==="in"?"تحصيل ":"دفعة ")+(t&&t.no||"");
      var c=await check(t&&t.id,ref,plan&&plan.td?plan.td/100:0);
      if(c.posted)throw new Error(msgPosted(c.posted));
      if(c.dup)throw new Error(msgDup(c.dup)+" — اتوقفت، راجعها ورحّلها فردي لو لازم");
      return o.apply(this,arguments)};
    w.__ig64=true;window[name]=w;try{eval(name+"=w")}catch(e){}}
  wrapDo("txPostDo","_txPostCtx","tx");
  wrapDo("trfPostDo","_trfPostCtx","trf");
  wrapCore("txPostCore","tx");
  wrapCore("bkTrfPostCore","trf");
})();

/* 65) طباعة وPDF لوحة التحكم: ورقة مستقلة بكروت زي الشاشة (A4 عرضي)، من غير أيقونات/رموز، وبعنوان وأيقونة للتاب.
   الـPDF بيتعمل صورة من نفس الورقة (مش الجداول النصية) عشان الكروت تفضل كروت. */
(function(){
  if(window.__ig65)return;window.__ig65=true;
  var STRIP=/[\u2190-\u21FF\u2300-\u23FF\u2460-\u24FF\u2500-\u25B1\u25B3-\u25BB\u25BD-\u25FF\u2600-\u27BF\u2900-\u297F\u2B00-\u2BFF\uFE0F\u200D\u20E3]|[\uD83C-\uDBFF][\uDC00-\uDFFF]/g;
  function esc(x){try{return escapeHtml(String(x==null?"":x))}catch(e){return String(x==null?"":x).replace(/[&<>"]/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]})}}
  var CSS='@page{size:A4 landscape;margin:7mm}'+
  '*{box-sizing:border-box;-webkit-print-color-adjust:exact;print-color-adjust:exact}'+
  'html,body{background:#fff}body{margin:0;font-family:Cairo,CairoEmb,"Segoe UI",Tahoma,Arial,sans-serif;color:#1d2433;direction:rtl}'+
  '.dxp{max-width:1085px;margin:0 auto;padding:16px 14px;background:#fff}'+
  '.dxp-h{display:flex;align-items:center;gap:14px;border-bottom:3px solid #d4a017;padding:0 0 10px;margin:0 0 14px}'+
  '.dxp-h img{width:54px;height:54px;object-fit:contain;border-radius:10px}'+
  '.dxp-h h1{margin:0;font-size:22px;font-weight:900;color:#0f2a52}.dxp-h .co{font-size:13px;font-weight:800;color:#8a6408}'+
  '.dxp-h .meta{margin-inline-start:auto;font-size:11.5px;color:#475569;line-height:1.75;text-align:left}.dxp-h .meta b{color:#0f2a52}'+
  '.dx{display:block;margin:0;padding:0}'+
  '.dx-kpis{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px;margin:0 0 12px}'+
  '.dx-kpi{display:block;position:relative;text-align:right;background:#fff;border:1px solid #e3e8f1;border-top:4px solid var(--kc,#94a3b8);border-radius:12px;padding:10px 12px;box-shadow:0 1px 3px rgba(15,42,82,.06);break-inside:avoid;page-break-inside:avoid;font:inherit;color:inherit}'+
  '.k-gold{--kc:#d4a017}.k-green{--kc:#1f8a52}.k-blue{--kc:#2f6db5}.k-red{--kc:#c4382b}.k-slate{--kc:#64748b}'+
  '.dx-kpi-body{display:flex;flex-direction:column;gap:3px;min-width:0}'+
  '.dx-kpi-lbl{font-size:11.5px;font-weight:800;color:#475569;line-height:1.4}'+
  '.dx-kpi strong{display:block;font-size:19px;font-weight:900;color:#0f2a52;line-height:1.3;white-space:nowrap}'+
  '.dx-kpi strong em{font-style:normal;font-size:11px;font-weight:700;color:#64748b}'+
  '.dx-kpi small{display:block;font-size:10.5px;color:#64748b;line-height:1.5}'+
  '.dx-profit-wrap .dx-kpi,.dx-kpi.dx-profit{background:#0f2a52;color:#fff}.dx-profit-wrap .dx-kpi strong{color:#f4d58a}.dx-profit-wrap .dx-kpi .dx-kpi-lbl,.dx-profit-wrap .dx-kpi small{color:#d6e3f1}'+
  '.dx-delta{display:inline-block;font-weight:800;font-size:10px;padding:0 7px;border-radius:99px;margin-inline-end:3px}.dx-delta.up{background:#e3f5ea;color:#1f8a52}.dx-delta.down{background:#fde8e6;color:#c4382b}'+
  '.dx-note{font-size:11px;color:#64748b;background:#f8fafc;border:1px solid #e2e8f0;border-radius:9px;padding:6px 10px;margin:0 0 12px}'+
  '.dxa{background:#fffdf5;border:1px solid #f0d88d;border-radius:12px;padding:10px 12px;margin:0 0 12px;break-inside:avoid;page-break-inside:avoid}'+
  '.dxa-h{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin:0 0 8px}.dxa-h h2{margin:0;font-size:15px;font-weight:900;color:#0f2a52}'+
  '.dxa-badge{background:#0f2a52;color:#fff;border-radius:99px;padding:0 9px;font-size:12px;font-weight:800}.dxa-badge.hot{background:#c4382b}'+
  '.dxa-done-wrap{display:flex;gap:6px;flex-wrap:wrap;margin-inline-start:auto}.dxa-done{font-size:11px;background:#e3f5ea;color:#1f6b42;border-radius:99px;padding:2px 10px;font-weight:700}'+
  '.dxa-g{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px}'+
  '.dxa-c{display:block;background:#fff;border:1px solid #e3e8f1;border-inline-start:4px solid #94a3b8;border-radius:9px;padding:6px 10px;text-align:right;font:inherit;color:inherit}'+
  '.a-red{border-inline-start-color:#c4382b}.a-amber{border-inline-start-color:#d97706}.a-gold{border-inline-start-color:#d4a017}.a-green{border-inline-start-color:#1f8a52}.a-blue{border-inline-start-color:#2f6db5}'+
  '.dxa-b{display:flex;flex-wrap:wrap;align-items:baseline;gap:1px 6px}.dxa-n{font-weight:900;font-size:14px;color:#0f2a52}.dxa-t{font-weight:800;font-size:12px}.dxa-s{flex-basis:100%;font-size:10.5px;color:#64748b;line-height:1.5}'+
  '.dxa-ok{font-size:12px;color:#1f6b42}'+
  '.dx-card{background:#fff;border:1px solid #e3e8f1;border-radius:12px;padding:12px 14px;margin:0 0 12px;box-shadow:0 1px 3px rgba(15,42,82,.06);break-inside:avoid;page-break-inside:avoid}'+
  '.dx-card-h{display:flex;align-items:flex-start;justify-content:space-between;gap:10px;margin:0 0 8px;padding:0 0 6px;border-bottom:1px solid #eef1f6}'+
  '.dx-card-h h3{margin:0;font-size:14px;font-weight:900;color:#0f2a52}.dx-card-h small{font-size:10.5px;color:#64748b}'+
  '.dx-legend{display:flex;gap:12px;font-size:11px;color:#475569;white-space:nowrap}.dx-legend i{display:inline-block;width:10px;height:10px;border-radius:3px;margin-inline-end:4px;vertical-align:middle}.dx-legend .l1{background:#d4a017}.dx-legend .l2{background:#2f6db5}'+
  'div.dx-grid,div.dx-grid2{display:grid!important;grid-template-columns:repeat(2,minmax(0,1fr))!important;gap:12px!important;margin:0 0 12px!important}div.dx-grid>.dx-card,div.dx-grid2>.dx-card{margin:0!important}'+
  '.dx-tbl{width:100%;border-collapse:collapse;font-size:11.5px}.dx-tbl th{background:#0f2a52;color:#fff;padding:6px 8px;font-weight:800;text-align:right}.dx-tbl td{padding:5px 8px;border-bottom:1px solid #eef1f6;vertical-align:top}.dx-tbl tbody tr:nth-child(even) td{background:#f8fafc}.dx-tbl tr{break-inside:avoid}'+
  '.dx-empty{font-size:12px;color:#64748b;padding:6px 0}.dx-empty.ok{color:#1f6b42;font-weight:700}'+
  '.dx-sum{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:8px}.dx-sum>div{display:flex;justify-content:space-between;align-items:center;gap:8px;background:#f8fafc;border:1px solid #e2e8f0;border-radius:9px;padding:6px 10px}.dx-sum small{font-size:10.5px;color:#64748b}.dx-sum b{font-size:14px;color:#0f2a52}'+
  '.dx-flow{display:flex;align-items:center;gap:6px}.dx-flow>div{flex:1;text-align:center;background:#f8fafc;border:1px solid #e2e8f0;border-radius:9px;padding:8px 4px}.dx-flow b{display:block;font-size:18px;color:#0f2a52}.dx-flow span{font-size:10.5px;color:#475569}.dx-flow>i{font-style:normal;font-weight:900;color:#d4a017}'+
  '.dx-mini{display:flex;gap:8px;margin-top:8px}.dx-mini>div{flex:1;display:flex;justify-content:space-between;background:#f8fafc;border:1px solid #e2e8f0;border-radius:9px;padding:6px 10px;font-size:12px}.dx-mini b{color:#0f2a52}'+
  'svg.dx-chart{display:block;width:100%;height:auto;max-height:250px}svg.dx-chart line{stroke:#e5e9f0}.dx-b1{fill:#d4a017}.dx-b2{fill:#2f6db5}.dx-ax{fill:#64748b;font-size:11px;font-family:inherit}'+
  'svg{max-width:100%;max-height:260px}img.dxp-cv{display:block;width:100%;height:auto}'+
  '.dxp-f{margin-top:6px;font-size:10px;color:#94a3b8;text-align:center}'+
  '@media print{.dxp{max-width:none;padding:0}}';
  function fonts(){var out="";try{document.querySelectorAll("style").forEach(function(s){var t=s.textContent||"";if(t.indexOf("@font-face")<0)return;var re=/@font-face\s*\{[^}]*\}/g,m;while((m=re.exec(t)))out+=m[0]})}catch(e){}return out}
  function logo(){try{var l=document.getElementById("igSidebarLogo");return l&&l.src||""}catch(e){return""}}
  function coName(){try{if(typeof glCurrentCompanyName==="function"){var n=glCurrentCompanyName();if(n)return n}}catch(e){}try{if(typeof coBrandName==="function")return coBrandName()||""}catch(e){}return""}
  function clean(root){
    var c=root.cloneNode(true);
    /* الرسم اللي على canvas بيتنسخ فاضي: حوّله صورة */
    try{var lc=root.querySelectorAll("canvas"),cc=c.querySelectorAll("canvas");Array.prototype.forEach.call(cc,function(cv,i){var src="";try{src=lc[i].toDataURL("image/png")}catch(e){}if(src){var im=document.createElement("img");im.className="dxp-cv";im.src=src;cv.replaceWith(im)}else cv.remove()})}catch(e){}
    c.querySelectorAll(".dx-print-head,.dx-x,.dx-cp,.dx-cust-btn,.dx-periods,.dx-mgmt-btn,.dx-link,.dxa-go,.dx-bar,.dx-stamp,.no-print,.ops-noprint,.dx-skel,.dx-kpi-ic,.dxa-ic,svg.ig-ic,script,style,input,select,textarea,noscript,[aria-hidden=\"true\"]:not(svg):not(i)").forEach(function(x){x.remove()});
    /* الأزرار: الكارت يفضل كارت، والباقي يتشال */
    Array.prototype.slice.call(c.querySelectorAll("button,a[onclick],[role=button]")).forEach(function(b){var keep=/\b(dx-kpi|dxa-c|dxa-done|ops-kpi|gld-kpi|stat-card)\b/.test(b.className||"")||!!(b.parentElement&&b.parentElement.closest&&b.parentElement.closest(".dx-flow,.dx-mini"));if(!keep){b.remove();return}var d=document.createElement(/dxa-done/.test(b.className||"")?"span":"div");d.className=b.className||"";var st=b.getAttribute("style");if(st)d.setAttribute("style",st);while(b.firstChild)d.appendChild(b.firstChild);b.replaceWith(d)});
    c.querySelectorAll("[onclick],[title],[tabindex]").forEach(function(x){x.removeAttribute("onclick");x.removeAttribute("title");x.removeAttribute("tabindex")});
    /* شيل الرموز والإيموجي من النصوص */
    try{var w=document.createTreeWalker(c,4,null),n,list=[];while((n=w.nextNode()))list.push(n);list.forEach(function(t){var v=t.nodeValue||"";if(STRIP.test(v)){STRIP.lastIndex=0;t.nodeValue=v.replace(STRIP,"").replace(/^\s+(?=\S)/,function(m){return" "})}STRIP.lastIndex=0})}catch(e){}
    c.querySelectorAll(".ig-emj").forEach(function(x){if(!String(x.textContent||"").trim()&&!x.querySelector("img,svg"))x.remove()});
    /* أي SVG تاني غير الرسم البياني لازم يبقى له مقاس */
    c.querySelectorAll("svg").forEach(function(s){if(s.classList.contains("dx-chart"))return;if(!s.getAttribute("viewBox")||!s.closest(".dx-card")){s.remove();return}s.setAttribute("style","display:block;width:100%;height:auto;max-height:240px")});
    c.classList.remove("dx-cust");
    return c}
  function docHtml(){
    var root=document.querySelector("#content .dx");if(!root)return null;
    var c=clean(root),co=coName(),lg=logo();
    var per=((document.querySelector(".dx-periods button.on")||{}).textContent||"").trim();
    var u="";try{var cu=curU();u=cu&&(cu.name||cu.username)||""}catch(e){}
    var when="";try{when=new Intl.DateTimeFormat("ar-EG-u-nu-latn",{weekday:"long",day:"numeric",month:"long",year:"numeric",hour:"numeric",minute:"2-digit"}).format(new Date)}catch(e){when=new Date().toLocaleString()}
    var day=new Date().toISOString().slice(0,10);
    var title="لوحة التحكم"+(co?" — "+co:"")+" — "+day;
    var head='<div class="dxp-h">'+(lg?'<img src="'+esc(lg)+'" alt="">':"")+'<div><h1>لوحة التحكم</h1>'+(co?'<div class="co">'+esc(co)+"</div>":"")+'</div><div class="meta">'+(per?"<div>الفترة: <b>"+esc(per)+"</b></div>":"")+(u?"<div>المستخدم: <b>"+esc(u)+"</b></div>":"")+"<div>تاريخ الطباعة: <b>"+esc(when)+"</b></div></div></div>";
    return{title:title,html:'<!DOCTYPE html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>'+esc(title)+"</title>"+(lg?'<link rel="icon" href="'+esc(lg)+'">':"")+"<style>"+fonts()+CSS+'</style></head><body data-report-title="لوحة التحكم"><div class="dxp" id="dxpDoc">'+head+c.outerHTML+'<div class="dxp-f">'+esc(co||"")+"</div></div></body></html>"}}
  /* PDF صورة لنفس الورقة، مقسومة على صفحات A4 عرضي عند حدود الكروت */
  async function rasterPdf(w){
    for(var i=0;i<40&&!((w.html2canvas||window.html2canvas)&&((w.jspdf&&w.jspdf.jsPDF)||(window.jspdf&&window.jspdf.jsPDF)));i++)await new Promise(function(r){setTimeout(r,250)});
    var h2c=w.html2canvas||window.html2canvas,JS=w.jspdf&&w.jspdf.jsPDF?w.jspdf:window.jspdf;if(!h2c||!JS||!JS.jsPDF)throw new Error("مكتبات PDF غير متاحة");
    var doc=w.document,tg=doc.getElementById("dxpDoc")||doc.body;try{if(doc.fonts&&doc.fonts.ready)await doc.fonts.ready}catch(e){}
    var w0=tg.style.width,m0=tg.style.maxWidth;tg.style.width="1085px";tg.style.maxWidth="none";
    try{var rect=tg.getBoundingClientRect();var canvas=await h2c(tg,{scale:2,backgroundColor:"#ffffff",useCORS:true,logging:false,windowWidth:1125,scrollX:0,scrollY:0});
      var k=canvas.width/rect.width,pdf=new JS.jsPDF("l","mm","a4"),PW=297,PH=210,M=6,UW=PW-2*M,UH=PH-2*M,pxMm=canvas.width/UW,pageH=Math.floor(UH*pxMm);
      var cuts=Array.prototype.map.call(tg.querySelectorAll(".dxp-h,.dx>*,.dx-kpis>*,.dx-grid2>*,.dx-grid>*,.dxa-g>*,.dx-tbl tr,.dx-card"),function(e){return Math.round((e.getBoundingClientRect().bottom-rect.top)*k)});
      var y=0,pg=0;while(y<canvas.height){var end=Math.min(y+pageH,canvas.height);if(end<canvas.height){var best=0;cuts.forEach(function(b){if(b>y+pageH*.35&&b<=end&&b>best)best=b});if(best)end=best}
        var part=doc.createElement("canvas");part.width=canvas.width;part.height=end-y;var cx=part.getContext("2d");cx.fillStyle="#fff";cx.fillRect(0,0,part.width,part.height);cx.drawImage(canvas,0,y,canvas.width,end-y,0,0,canvas.width,end-y);
        if(pg++)pdf.addPage();pdf.addImage(part.toDataURL("image/jpeg",.94),"JPEG",M,M,UW,part.height/pxMm,undefined,"FAST");y=end}
      return pdf}finally{tg.style.width=w0;tg.style.maxWidth=m0}}
  function dxPdf65(){var d=docHtml();if(!d)return;var w=null;
    try{openReportPreview(d.html,"لوحة التحكم","Dashboard",function(){return rasterPdf(w)},d.title)}catch(e){try{toast("تعذر فتح المعاينة: "+(e&&e.message||e),"err")}catch(_){}return}
    /* المعاينة بتفتح في نافذة جديدة: هات مرجعها عشان مولّد الـPDF */
    w=window.__ig65LastWin||null}
  function dxPrint65(){var d=docHtml();if(!d)return;var fr=document.createElement("iframe");fr.setAttribute("aria-hidden","true");fr.style.cssText="position:fixed;left:-20000px;top:0;width:1125px;height:800px;border:0;visibility:hidden";document.body.appendChild(fr);
    var done=false;function go(){if(done)return;done=true;setTimeout(function(){try{var cw=fr.contentWindow;cw.focus();cw.print()}catch(e){try{toast("تعذرت الطباعة","err")}catch(_){}}setTimeout(function(){try{fr.remove()}catch(_){}},60000)},350)}
    fr.onload=go;fr.srcdoc=d.html;setTimeout(go,2500)}
  /* نمسك نافذة المعاينة اللي openReportPreview بتفتحها */
  function dxPdfWrapped(){var prev=window.open;window.__ig65LastWin=null;window.open=function(){var w=prev.apply(window,arguments);try{window.__ig65LastWin=w}catch(e){}return w};try{dxPdf65()}finally{window.open=prev}}
  window.dxPdf=dxPdfWrapped;try{dxPdf=dxPdfWrapped}catch(e){}
  window.dxPrint=dxPrint65;try{dxPrint=dxPrint65}catch(e){}
  window.igDxPrintDoc=docHtml;
})();

/* 66) تقارير المبيعات (مراجعة 18 ديسمبر):
   أ) تقرير المبيعات: الفترة بتتحسب بتاريخ البوليصة نفسها (زي لوحة التحكم وكشف الحساب)، مش بتاريخ أمر البيع.
   ب) «مبيعات ومحصلات العميل»: شيك الضمان مش تحصيل، فما بيدخلش في المحصلات.
   ج) تاب «موقف عميل»: رصيد أول المدة + المبيعات + التحصيلات + رصيد آخر المدة، بنفس أرقام كشف حساب العميل.
   د) تاب «ملخص الإدارة»: إجماليات الفترة ومقارنة بالفترة اللي قبلها وأكبر العملاء والأصناف والمناديب. */
(function(){
  if(window.__ig66)return;window.__ig66=true;
  function E(x){x=x==null?"":String(x);try{if(typeof escapeHtml==="function")return escapeHtml(x)}catch(e){}return x.replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;")}
  function r2(v){return Math.round((+v||0)*100)/100}
  function M(v){v=r2(v);if(Math.abs(v)<.005)v=0;return v.toLocaleString("en-US",{minimumFractionDigits:2,maximumFractionDigits:2})}
  function Q(v){return(Math.round((+v||0)*1e3)/1e3).toLocaleString("en-US",{minimumFractionDigits:0,maximumFractionDigits:3})}
  function DM(d){d=String(d||"").slice(0,10);var p=d.split("-");return p.length===3?p[2]+"/"+p[1]+"/"+p[0]:d}
  function T(s){return String(s==null?"":s).trim()}
  function F(){try{return tradeReportFilters.salesReport||{}}catch(e){return{}}}
  function S(){try{return state}catch(e){return window.state||{}}}
  function today(){var d=new Date();return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0")}
  function cur(){try{return S().settings.currency||"جنيه"}catch(e){return"جنيه"}}
  function canBuy(){try{return typeof window.igSrProfitAllowed==="function"?!!window.igSrProfitAllowed():(typeof showBuy==="function"&&!!showBuy("shipments"))}catch(e){return false}}
  function canSell(){try{return typeof showSell!=="function"||!!showSell("salesReport")}catch(e){return true}}
  function amt(s,it){try{return supplyAmounts(s,it)}catch(e){return{subtotal:0,tax:0,discount:0,total:0,buyTotal:0}}}
  function unitOf(it){var u="";try{u=String(iuDefaultUnitName(it.diameter)||"").trim()}catch(e){}return u||T(it.unitName)||"طن"}
  function qtyText(m){var a=[];m.forEach(function(v,u){if(Math.abs(v)>1e-9)a.push(Q(v)+" "+u)});return a.join(" + ")||"—"}
  function soOf(s){var L=S().saleOrders||[];return L.find(function(o){return s.saleOrderId?String(o.id)===String(s.saleOrderId):s.saleOrderNo&&soKey(o.orderNo)===soKey(s.saleOrderNo)})||null}
  function custOkX(n){try{return typeof custOk!=="function"||custOk(n)}catch(e){return true}}
  function docOk(s){try{return typeof scopeDocOk!=="function"||scopeDocOk(s)}catch(e){return true}}

  /* ===== أ) الفترة بتاريخ البوليصة ===== */
  var _rows=window.tradeReportRows;
  if(typeof _rows==="function"&&!_rows.__ig66){
    var wr=function(kind){var f=null;try{f=tradeReportFilters[kind]}catch(e){}
      if(kind!=="salesReport"||!f||!(f.from||f.to)||f.dashRange)return _rows.apply(this,arguments);
      f.dashRange={from:f.from||"0000-01-01",to:f.to||"9999-12-31"};var of=f.from,ot=f.to;f.from=f.dashRange.from;f.to=f.dashRange.to;
      try{return _rows.apply(this,arguments)}finally{f.from=of;f.to=ot;delete f.dashRange}};
    wr.__ig66=true;window.tradeReportRows=wr;try{tradeReportRows=wr}catch(e){}}

  /* ===== ب) شيك الضمان مش تحصيل ===== */
  var _cw=window.cwData;
  if(typeof _cw==="function"&&!_cw.__ig66){
    var wc=function(){var st=S(),keep=st.treasuryEntries;if(!Array.isArray(keep))return _cw.apply(this,arguments);
      st.treasuryEntries=keep.filter(function(e){if(!(e&&e.direction==="in"))return true;if(String(e.status||"")==="guarantee")return false;
        /* الشيكات اللي لسه ما اتحصلتش متتحسبش مدفوعة (زي كشف الحساب) */
        try{if(typeof chqStmtCounts==="function"&&e.method==="bank"&&String(e.status||"")!=="returned"&&!chqStmtCounts(e,true))return false}catch(_){}
        return true});
      try{return _cw.apply(this,arguments)}finally{st.treasuryEntries=keep}};
    wc.__ig66=true;window.cwData=wc;try{cwData=wc}catch(e){}}

  /* ===== ج) موقف عميل ===== */
  function stmtCounts(e){try{return chqStmtCounts(e,true)}catch(x){return e.method!=="bank"||e.status==="collected"||e.status==="endorsed"}}
  function payLabel(e){var m=String(e.method||""),st=String(e.status||"");
    var mm={cash:"نقدي",bank:"شيك",transfer:"تحويل بنكي",transfer_supplier:"تحويل للمورد مباشرة",adjustment:"تسوية"}[m]||m||"—";
    var ss={collected:"محصّل",endorsed:"مظهّر",endorsed_out:"مظهّر",pending:"تحت التحصيل",receivable:"أوراق قبض",returned:"مرتد",guarantee:"ضمان"}[st]||"";
    return m==="bank"&&ss?mm+" — "+ss:mm}
  window.igCpData=function(cust,from,to){
    cust=T(cust);var st=S();from=from||"";to=to||today();
    var mv=[];try{mv=tbMovements("clientTB").filter(function(m){return T(m.party)===cust})}catch(e){mv=[]}
    var op=0;try{op=+tbOpeningMap("clientTB")[cust]||0}catch(e){}
    var pre=0,pD=0,pC=0;mv.forEach(function(m){if(from&&m.date<from){pre+=(+m.debit||0)-(+m.credit||0);return}if(m.date>to)return;pD+=+m.debit||0;pC+=+m.credit||0});
    var opening=r2(op+pre),closing=r2(opening+pD-pC);
    var inP=function(d){d=String(d||"").slice(0,10);return!!d&&(!from||d>=from)&&d<=to};
    var sales=[],items=new Map,units=new Map,sumS={sub:0,tax:0,dis:0,tot:0,buy:0};
    (st.shipments||[]).forEach(function(s){if(T(s.customer)!==cust||!inP(s.date)||!docOk(s))return;
      var so=soOf(s),row={date:String(s.date).slice(0,10),no:T(s.policyNo),order:T(s.saleOrderNo||(so&&so.orderNo)||""),sub:0,tax:0,dis:0,tot:0,buy:0,u:new Map,names:[]};
      (s.items||[]).forEach(function(it){var a=amt(s,it),w=(s.isReturn?-1:1)*(+it.actualWeight||0),u=unitOf(it),n=T(it.diameter)||"—";
        row.sub+=+a.subtotal||0;row.tax+=+a.tax||0;row.dis+=+a.discount||0;row.tot+=+a.total||0;
        var b=+a.buyTotal||0;try{if(typeof igBuyItemNet==="function")b=igBuyItemNet(s,b)}catch(e){}row.buy+=b;
        row.u.set(u,(row.u.get(u)||0)+w);units.set(u,(units.get(u)||0)+w);if(row.names.indexOf(n)<0)row.names.push(n);
        var k=n+"|"+u,g=items.get(k)||{name:n,unit:u,q:0,sub:0,tot:0};g.q+=w;g.sub+=+a.subtotal||0;g.tot+=+a.total||0;items.set(k,g)});
      if(!row.tot&&!row.u.size)return;sumS.sub+=row.sub;sumS.tax+=row.tax;sumS.dis+=row.dis;sumS.tot+=row.tot;sumS.buy+=row.buy;sales.push(row)});
    sales.sort(function(a,b){return a.date.localeCompare(b.date)||String(a.no).localeCompare(String(b.no),undefined,{numeric:true})});
    var pays=[],held=[],adj=[],sumP=0,sumA=0;
    (st.treasuryEntries||[]).forEach(function(e){if(!e||e.direction!=="in"||T(e.customer)!==cust||!inP(e.date))return;var a=+e.amount||0;if(!a)return;
      var base={date:String(e.date).slice(0,10),no:T(e.no||e.refNo||""),how:payLabel(e),amount:a,notes:T(e.notes||"")};
      if(e.method==="adjustment"){var dr=(e.adjustmentKind||"debit")==="debit";adj.push(Object.assign(base,{dr:dr}));sumA+=dr?a:-a;return}
      if(e.status==="guarantee"){held.push(Object.assign(base,{why:"شيك ضمان — مش تحصيل"}));return}
      if(!stmtCounts(e)){held.push(Object.assign(base,{why:e.status==="returned"?"مرتد قبل التحصيل":"لسه ما اتحصلش"}));return}
      if(e.status==="returned"&&e.wasCollected){pays.push(Object.assign(base,{amount:a,rev:true}));return}
      pays.push(base);sumP+=a});
    pays.sort(function(a,b){return a.date.localeCompare(b.date)});held.sort(function(a,b){return a.date.localeCompare(b.date)});
    var heldOpen=held.filter(function(h){return/لسه/.test(h.why)}).reduce(function(s,h){return s+h.amount},0);
    /* الحركة بالترتيب مع الرصيد الجاري */
    var lines=[];sales.forEach(function(r){lines.push({date:r.date,k:0,desc:"بوليصة "+(r.no||"—")+(r.order?" · أمر بيع "+r.order:"")+" · "+r.names.join("، "),dr:r.tot,cr:0})});
    pays.forEach(function(p){if(p.rev){lines.push({date:p.date,k:1,desc:p.how+(p.no?" رقم "+p.no:"")+" (اتحصل)",dr:0,cr:p.amount});lines.push({date:p.date,k:2,desc:p.how+(p.no?" رقم "+p.no:"")+" (رجع — إلغاء التحصيل)",dr:p.amount,cr:0})}else lines.push({date:p.date,k:1,desc:"تحصيل "+p.how+(p.no?" رقم "+p.no:""),dr:0,cr:p.amount})});
    adj.forEach(function(a){lines.push({date:a.date,k:3,desc:"تسوية "+(a.dr?"مدينة":"دائنة")+(a.notes?" — "+a.notes:""),dr:a.dr?a.amount:0,cr:a.dr?0:a.amount})});
    lines.sort(function(a,b){return a.date.localeCompare(b.date)||a.k-b.k});var run=opening;lines.forEach(function(l){run=r2(run+l.dr-l.cr);l.bal=run});
    var lD=lines.reduce(function(s,l){return s+l.dr},0),lC=lines.reduce(function(s,l){return s+l.cr},0);
    var p=null;try{p=findParty(st.customers,cust)}catch(e){}
    return{cust:cust,code:p&&p.code||"",limit:+(p&&(p.creditLimit||p.credit_limit))||0,from:from,to:to,opening:opening,closing:closing,pD:r2(pD),pC:r2(pC),
      sales:sales,sumS:sumS,units:units,items:[...items.values()].sort(function(a,b){return b.tot-a.tot}),pays:pays,sumP:r2(sumP),adj:adj,sumA:r2(sumA),held:held,heldOpen:r2(heldOpen),lines:lines,
      ok:Math.abs(r2(lD)-r2(pD))<.05&&Math.abs(r2(lC)-r2(pC))<.05&&Math.abs(r2(run)-closing)<.05,buy:canBuy()}};
  function balTxt(v){v=r2(v);return Math.abs(v)<.005?"0.00":M(Math.abs(v))+(v>0?" مدين (عليه)":" دائن (له)")}
  function cpKpis(d,doc){var k=[["رصيد أول المدة",balTxt(d.opening),DM(d.from)||"من البداية"],["مبيعات الفترة",M(d.sumS.tot),d.sales.length+" بوليصة · "+qtyText(d.units)],["المحصّل في الفترة",M(d.sumP),d.pays.filter(function(p){return!p.rev}).length+" تحصيل"+(d.pays.some(function(p){return p.rev})?" · فيه شيك رجع":"")],["رصيد آخر المدة",balTxt(d.closing),"في "+DM(d.to),"bal "+(d.closing>0?"dr":"cr")]];
    if(d.heldOpen>0)k.push(["شيكات لسه ما اتحصلتش",M(d.heldOpen),"مش مخصومة من الرصيد"]);
    if(d.limit>0)k.push(["حد الائتمان",M(d.limit),d.closing>d.limit?"⚠ الرصيد فوق الحد":"المتاح "+M(d.limit-d.closing)]);
    if(doc)return'<table class="kpi-t"><thead><tr>'+k.map(function(x){return"<th>"+E(x[0])+"</th>"}).join("")+"</tr></thead><tbody><tr>"+k.map(function(x){return'<td class="'+(x[3]||"")+'">'+E(x[1])+"</td>"}).join("")+'</tr><tr class="sub">'+k.map(function(x){return"<td>"+E(x[2])+"</td>"}).join("")+"</tr></tbody></table>";
    return'<div class="ig66-kpis">'+k.map(function(x){return'<div class="ig66-k '+(x[3]||"")+'"><div class="l">'+E(x[0])+'</div><div class="v">'+E(x[1])+'</div><div class="s">'+E(x[2])+"</div></div>"}).join("")+"</div>"}
  function cpTables(d,doc){var tc=doc?"":"ig66-t",out="";
    var cap=function(t,n){return doc?'<h3 class="sec">'+E(t)+(n?"<small> · "+E(n)+"</small>":"")+"</h3>":'<div class="ig66-h">'+E(t)+(n?"<small>"+E(n)+"</small>":"")+"</div>"};
    var wrap=function(h){return doc?h:'<div class="table-wrap">'+h+"</div>"};
    /* حركة الحساب */
    out+=cap("حركة الحساب",d.lines.length+" حركة");
    var b='<tr class="op"><td>'+E(DM(d.from)||"—")+'</td><td class="ds">رصيد أول المدة</td><td class="n"></td><td class="n"></td><td class="n b">'+E(balTxt(d.opening))+"</td></tr>";
    b+=d.lines.map(function(l){return"<tr><td>"+E(DM(l.date))+'</td><td class="ds">'+E(l.desc)+'</td><td class="n">'+(l.dr?M(l.dr):"")+'</td><td class="n">'+(l.cr?M(l.cr):"")+'</td><td class="n b">'+E(balTxt(l.bal))+"</td></tr>"}).join("");
    out+=wrap('<table class="'+tc+'"><thead><tr><th>التاريخ</th><th>البيان</th><th>مدين (مبيعات)</th><th>دائن (تحصيل)</th><th>الرصيد</th></tr></thead><tbody>'+b+'</tbody><tfoot><tr><td colspan="2">الإجمالي ورصيد آخر المدة</td><td class="n">'+M(d.pD)+'</td><td class="n">'+M(d.pC)+'</td><td class="n">'+E(balTxt(d.closing))+"</td></tr></tfoot></table>");
    /* البوالص */
    if(d.sales.length){out+=cap("المبيعات (البوالص)",d.sales.length+" بوليصة");
      var B=d.buy,rows=d.sales.map(function(r){return"<tr><td>"+E(DM(r.date))+"</td><td>"+E(r.no||"—")+"</td><td>"+E(r.order||"—")+'</td><td class="ds">'+E(r.names.join("، "))+'</td><td class="n">'+E(qtyText(r.u))+'</td><td class="n">'+M(r.sub)+'</td><td class="n">'+M(r.tax)+'</td><td class="n">'+(r.dis?M(r.dis):"")+'</td><td class="n b">'+M(r.tot)+"</td>"+(B?'<td class="n '+(r.sub-r.buy<0?"neg":"pos")+'">'+M(r.sub-r.buy)+"</td>":"")+"</tr>"}).join("");
      var s=d.sumS;out+=wrap('<table class="'+tc+'"><thead><tr><th>التاريخ</th><th>البوليصة</th><th>أمر البيع</th><th>الأصناف</th><th>الكمية</th><th>بدون الضريبة</th><th>الضريبة</th><th>خصم 1%</th><th>الإجمالي</th>'+(B?"<th>الربح</th>":"")+"</tr></thead><tbody>"+rows+'</tbody><tfoot><tr><td colspan="4">الإجمالي</td><td class="n">'+E(qtyText(d.units))+'</td><td class="n">'+M(s.sub)+'</td><td class="n">'+M(s.tax)+'</td><td class="n">'+M(s.dis)+'</td><td class="n">'+M(s.tot)+"</td>"+(B?'<td class="n">'+M(s.sub-s.buy)+"</td>":"")+"</tr></tfoot></table>");
      out+=cap("ملخص الأصناف","");out+=wrap('<table class="'+tc+'"><thead><tr><th>الصنف</th><th>الكمية</th><th>بدون الضريبة</th><th>الإجمالي</th><th>متوسط سعر الوحدة شامل</th></tr></thead><tbody>'+d.items.map(function(g){return'<tr><td class="ds">'+E(g.name)+'</td><td class="n">'+Q(g.q)+" "+E(g.unit)+'</td><td class="n">'+M(g.sub)+'</td><td class="n">'+M(g.tot)+'</td><td class="n">'+(Math.abs(g.q)>1e-9?M(g.tot/g.q):"—")+"</td></tr>"}).join("")+"</tbody></table>")}
    if(d.held.length){out+=cap("شيكات مش داخلة في الرصيد",d.held.length+" شيك");
      out+=wrap('<table class="'+tc+'"><thead><tr><th>التاريخ</th><th>الرقم</th><th>النوع</th><th>المبلغ</th><th>السبب</th></tr></thead><tbody>'+d.held.map(function(h){return"<tr><td>"+E(DM(h.date))+"</td><td>"+E(h.no||"—")+"</td><td>"+E(h.how)+'</td><td class="n">'+M(h.amount)+'</td><td class="ds">'+E(h.why)+"</td></tr>"}).join("")+"</tbody></table>")}
    return out}
  function custOptions(sel){var L=[];try{L=partyNames(S().customers).filter(custOkX)}catch(e){}
    return'<option value="">— اختر العميل —</option>'+L.map(function(n){return'<option value="'+E(n)+'"'+(T(n)===T(sel)?" selected":"")+">"+E(n)+"</option>"}).join("")}
  window.igCpPick=function(v){var f=F();f.customer=v;try{renderTradeReport()}catch(e){}};
  window.igCpHtml=function(){var f=F();
    var pick='<div class="ig66-bar"><label>العميل <select class="inp" onchange="igCpPick(this.value)">'+custOptions(f.customer)+'</select></label><span>الفترة: '+E(f.from?DM(f.from):"من البداية")+" إلى "+E(DM(f.to||today()))+"</span>"+
      (f.customer?'<span class="ig66-acts"><button type="button" class="btn ghost" onclick="tradeReportExport(\'salesReport\',\'pdf\')">🖨 طباعة / PDF</button><button type="button" class="btn ghost" onclick="tradeReportExport(\'salesReport\',\'excel\')">📊 Excel</button><button type="button" class="btn" onclick="igCpShare()">📤 مشاركة</button></span>':"")+"</div>";
    if(!canSell())return pick+'<div class="ig66-empty">مش معاك صلاحية تشوف الأسعار والقيم.</div>';
    if(!f.customer)return pick+'<div class="ig66-empty">اختار العميل من فوق، وحدد الفترة من «من / إلى تاريخ».<br>هيطلعلك رصيده أول الفترة، والمبيعات، والتحصيلات، ورصيده آخر الفترة.</div>';
    var d=window.igCpData(f.customer,f.from,f.to);
    var none=!d.lines.length&&!d.held.length&&Math.abs(d.opening)<.005;
    return pick+cpKpis(d,false)+(d.ok?"":'<div class="ig66-warn">⚠ فيه فرق بين التفاصيل وكشف الحساب. راجع كشف حساب العميل.</div>')+(none?'<div class="ig66-empty">مفيش حركة للعميل ده في الفترة دي.</div>':'<div class="card"><div class="body">'+cpTables(d,false)+"</div></div>")+
      '<div class="ig66-note">الرصيد هنا هو نفس رصيد «كشف حساب العميل». المبيعات بتاريخ البوليصة. الشيكات اللي لسه ما اتحصلتش وشيكات الضمان مش داخلة في الرصيد، وظاهرة لوحدها تحت.</div>'};
  var DCSS="th,thead th,tfoot td,.kpi-t th,.kpi-t td,h3.sec,tr.op td{-webkit-print-color-adjust:exact!important;print-color-adjust:exact!important}"+
    "body{font-family:Cairo,CairoEmb,'Segoe UI',Tahoma,Arial,sans-serif;color:#0f2a52;padding:14px}p.flt{text-align:center;font-weight:700;color:#334155;margin:2px 0 6px;font-size:13px}"+
    "h3.sec{margin:14px 0 0;padding:7px 12px;background:#0f2a52;color:#fff;font-size:15px;border-radius:8px 8px 0 0;border-bottom:3px solid #d4a017}h3.sec small{font-weight:600;color:#e8d7ad;font-size:11px}"+
    "table{width:100%;border-collapse:collapse;font-size:12.5px;margin-bottom:8px}th{background:#14375e;color:#fff;font-weight:800;line-height:1.3}th,td{border:1px solid #c9d5e3;padding:6px 5px;text-align:center;vertical-align:middle}"+
    "td{font-weight:700}td.n{direction:ltr;white-space:nowrap;font-variant-numeric:tabular-nums;font-weight:800}td.ds{text-align:right}td.b{font-weight:900}td.pos{color:#0f5132}td.neg{color:#b42318}"+
    "tbody tr:nth-child(even) td{background:#f4f7fb}tr.op td{background:#fff8e6!important}tfoot td{background:#fbf3dc;font-weight:900;border-top:2.5px solid #d4a017}"+
    ".kpi-t{margin:8px 0 4px}.kpi-t th{background:#fff8e6;color:#7a5a00;border-color:#e8d7ad;font-size:12px}.kpi-t td{font-size:15px;font-weight:900;border-color:#e8d7ad}.kpi-t tr.sub td{font-size:11px;color:#64748b;font-weight:700}.kpi-t td.bal.dr{color:#b42318}.kpi-t td.bal.cr{color:#0f5132}"+
    "td.up{color:#0f5132}td.dn{color:#b42318}p.note{font-size:11px;color:#64748b;margin:8px 0}";
  function head(t){try{return typeof window.igRepHead==="function"?window.igRepHead(t):"<h1>"+E(t)+"</h1>"}catch(e){return"<h1>"+E(t)+"</h1>"}}
  function docWrap(title,lines,body){var html='<!DOCTYPE html><html lang="ar" dir="rtl"><head><meta charset="UTF-8"><title>'+E(title)+"</title><style>"+DCSS+'</style></head><body data-cell-wrap="1">'+head(title)+lines.map(function(l){return'<p class="flt">'+E(l)+"</p>"}).join("")+body+"</body></html>";return html}
  window.igCpDoc=function(){var f=F();if(!f.customer)return null;var d=window.igCpData(f.customer,f.from,f.to),title="موقف مبيعات عميل — "+d.cust;
    return{d:d,title:title,base:"موقف_عميل_"+d.cust+"_"+(d.from||"بداية")+"_"+d.to,
      html:docWrap(title,["العميل: "+d.cust+(d.code?" ("+d.code+")":"")+" · الفترة: "+(d.from?DM(d.from):"من البداية")+" إلى "+DM(d.to),"تاريخ الاستخراج: "+DM(today())],cpKpis(d,true)+cpTables(d,true)+'<p class="note">الرصيد مطابق لكشف حساب العميل. المبيعات بتاريخ البوليصة. الشيكات اللي لسه ما اتحصلتش وشيكات الضمان مش داخلة في الرصيد.</p>')}};
  function safeName(b){try{return typeof igSafeFileName==="function"?igSafeFileName(b):b}catch(e){return b}}
  window.igCpShare=function(){var x=window.igCpDoc();if(!x){try{toast("اختار العميل الأول","err")}catch(e){}return}
    try{igVectorPdfDeliver(x.html,safeName(x.base),x.title,"share")}catch(e){try{openReportPreview(x.html,x.title,safeName(x.base))}catch(_){}}};

  /* ===== د) ملخص الإدارة ===== */
  function addDays(d,n){var t=new Date(d+"T00:00:00");t.setDate(t.getDate()+n);return t.getFullYear()+"-"+String(t.getMonth()+1).padStart(2,"0")+"-"+String(t.getDate()).padStart(2,"0")}
  function span(from,to){return Math.round((new Date(to+"T00:00:00")-new Date(from+"T00:00:00"))/864e5)+1}
  function periodOf(){var f=F(),to=f.to||today(),from=f.from;if(!from){from=to.slice(0,8)+"01"}return{from:from,to:to}}
  function salesIn(from,to){var st=S(),o={tot:0,sub:0,buy:0,n:0,orders:new Set,custs:new Map,items:new Map,reps:new Map,units:new Map};
    (st.shipments||[]).forEach(function(s){var d=String(s.date||"").slice(0,10);if(!d||d<from||d>to||!docOk(s))return;var c=T(s.customer)||"—";if(!custOkX(c))return;
      var so=soOf(s),rep=T(s.repName||(so&&so.repName)||"");if(!rep){try{var rc=String(s.repCode||(so&&so.repCode)||"");var R=rc&&srFind(rc);rep=R?R.name:""}catch(e){}}rep=rep||"بدون مندوب";
      var t=0,sb=0,by=0;(s.items||[]).forEach(function(it){var a=amt(s,it),w=(s.isReturn?-1:1)*(+it.actualWeight||0),u=unitOf(it),n=T(it.diameter)||"—";t+=+a.total||0;sb+=+a.subtotal||0;var b=+a.buyTotal||0;try{if(typeof igBuyItemNet==="function")b=igBuyItemNet(s,b)}catch(e){}by+=b;
        o.units.set(u,(o.units.get(u)||0)+w);var k=n+"|"+u,g=o.items.get(k)||{name:n,unit:u,q:0,tot:0};g.q+=w;g.tot+=+a.total||0;o.items.set(k,g)});
      if(!t&&!(s.items||[]).length)return;o.n++;o.tot+=t;o.sub+=sb;o.buy+=by;o.orders.add(T(s.saleOrderNo||(so&&so.orderNo)||s.id));
      var g=o.custs.get(c)||{name:c,tot:0,n:0};g.tot+=t;g.n++;o.custs.set(c,g);var r=o.reps.get(rep)||{name:rep,tot:0,n:0};r.tot+=t;r.n++;o.reps.set(rep,r)});
    return o}
  function collIn(from,to){var st=S(),o={tot:0,custs:new Map,held:0};
    (st.treasuryEntries||[]).forEach(function(e){if(!e||e.direction!=="in"||!T(e.customer)||e.method==="adjustment")return;var d=String(e.date||"").slice(0,10);if(!d||d<from||d>to)return;var a=+e.amount||0,c=T(e.customer);if(!a||!custOkX(c))return;
      if(e.status==="guarantee")return;if(!stmtCounts(e)){if(e.status!=="returned")o.held+=a;return}if(e.status==="returned"&&e.wasCollected)return;
      o.tot+=a;o.custs.set(c,(o.custs.get(c)||0)+a)});return o}
  function balancesAt(to){var m=new Map;try{var op=tbOpeningMap("clientTB")||{};Object.keys(op).forEach(function(k){m.set(T(k),+op[k]||0)});tbMovements("clientTB").forEach(function(x){if(x.date>to)return;var k=T(x.party);m.set(k,(m.get(k)||0)+(+x.debit||0)-(+x.credit||0))})}catch(e){}return m}
  window.igOwnData=function(){var P=periodOf(),n=span(P.from,P.to),pt=addDays(P.from,-1),pf=addDays(pt,-(n-1));
    /* لو الفترة بتبدأ أول شهر: قارن بنفس الأيام من الشهر (أو الشهور) اللي قبلها */
    if(P.from.slice(8)==="01"){var fy=+P.from.slice(0,4),fm=+P.from.slice(5,7),ty=+P.to.slice(0,4),tm=+P.to.slice(5,7),k=(ty-fy)*12+(tm-fm)+1;
      var py=fy,pm=fm-k;while(pm<1){pm+=12;py--}pf=py+"-"+String(pm).padStart(2,"0")+"-01";
      var ey=ty,em=tm-k;while(em<1){em+=12;ey--}var eLast=addDays((em===12?(ey+1)+"-01":ey+"-"+String(em+1).padStart(2,"0"))+"-01",-1),tLast=addDays((tm===12?(ty+1)+"-01":ty+"-"+String(tm+1).padStart(2,"0"))+"-01",-1);
      pt=P.to===tLast?eLast:(ey+"-"+String(em).padStart(2,"0")+"-"+P.to.slice(8)<eLast?ey+"-"+String(em).padStart(2,"0")+"-"+P.to.slice(8):eLast)}
    var a=salesIn(P.from,P.to),b=salesIn(pf,pt),ca=collIn(P.from,P.to),cb=collIn(pf,pt),bal=balancesAt(P.to);
    var rec=0,adv=0,nDebt=0;bal.forEach(function(v){v=r2(v);if(v>0){rec+=v;nDebt++}else if(v<0)adv+=-v});
    var custs=[...a.custs.values()].sort(function(x,y){return y.tot-x.tot});custs.forEach(function(c){c.share=a.tot?c.tot/a.tot*100:0;c.coll=ca.custs.get(c.name)||0;c.bal=r2(bal.get(c.name)||0)});
    var debtors=[];bal.forEach(function(v,k){v=r2(v);if(v>.005)debtors.push({name:k,bal:v})});debtors.sort(function(x,y){return y.bal-x.bal});
    var months=[];var y=+P.to.slice(0,4),mo=+P.to.slice(5,7);for(var i=5;i>=0;i--){var yy=y,mm=mo-i;while(mm<1){mm+=12;yy--}var f0=yy+"-"+String(mm).padStart(2,"0")+"-01",t0=addDays((mm===12?(yy+1)+"-01":yy+"-"+String(mm+1).padStart(2,"0"))+"-01",-1);
      var s0=salesIn(f0,t0),c0=collIn(f0,t0);months.push({label:String(mm).padStart(2,"0")+"/"+yy,s:s0.tot,c:c0.tot,u:s0.units})}
    return{P:P,prev:{from:pf,to:pt},a:a,b:b,ca:ca,cb:cb,rec:r2(rec),adv:r2(adv),nDebt:nDebt,custs:custs,debtors:debtors.slice(0,10),
      items:[...a.items.values()].sort(function(x,y){return y.tot-x.tot}),reps:[...a.reps.values()].sort(function(x,y){return y.tot-x.tot}),months:months,buy:canBuy()}};
  function chg(x,y){if(!y)return x?"جديد":"—";var p=(x-y)/Math.abs(y)*100;return(p>=0?"▲ ":"▼ ")+Math.abs(p).toFixed(1)+"%"}
  function ownKpis(d,doc){var a=d.a,b=d.b,k=[["المبيعات شامل الضريبة",M(a.tot),"قبلها: "+M(b.tot)+" · "+chg(a.tot,b.tot)],["الكمية",qtyText(a.units),"قبلها: "+qtyText(b.units)],["عدد البوالص",String(a.n),a.orders.size+" أمر بيع · "+a.custs.size+" عميل"],["المحصّل",M(d.ca.tot),"قبلها: "+M(d.cb.tot)+" · "+chg(d.ca.tot,d.cb.tot)],["إجمالي مديونية العملاء",M(d.rec),d.nDebt+" عميل عليهم فلوس في "+DM(d.P.to)]];
    if(d.ca.held>0)k.push(["شيكات تحت التحصيل",M(d.ca.held),"اتسلمت في الفترة ولسه ما اتحصلتش"]);
    if(d.buy)k.push(["مجمل الربح بدون الضريبة",M(a.sub-a.buy),(a.sub?((a.sub-a.buy)/a.sub*100).toFixed(1):"0")+"% من المبيعات بدون الضريبة"]);
    if(doc)return'<table class="kpi-t"><thead><tr>'+k.map(function(x){return"<th>"+E(x[0])+"</th>"}).join("")+"</tr></thead><tbody><tr>"+k.map(function(x){return"<td>"+E(x[1])+"</td>"}).join("")+'</tr><tr class="sub">'+k.map(function(x){return"<td>"+E(x[2])+"</td>"}).join("")+"</tr></tbody></table>";
    return'<div class="ig66-kpis">'+k.map(function(x){return'<div class="ig66-k"><div class="l">'+E(x[0])+'</div><div class="v">'+E(x[1])+'</div><div class="s">'+E(x[2])+"</div></div>"}).join("")+"</div>"}
  function ownTables(d,doc){var tc=doc?"":"ig66-t",out="";var cap=function(t,n){return doc?'<h3 class="sec">'+E(t)+(n?"<small> · "+E(n)+"</small>":"")+"</h3>":'<div class="ig66-h">'+E(t)+(n?"<small>"+E(n)+"</small>":"")+"</div>"};var wrap=function(h){return doc?h:'<div class="table-wrap">'+h+"</div>"};
    out+=cap("أكبر العملاء في الفترة",d.custs.length+" عميل");
    out+=wrap('<table class="'+tc+'"><thead><tr><th>#</th><th>العميل</th><th>المبيعات</th><th>النسبة</th><th>المحصّل</th><th>رصيده الآن</th></tr></thead><tbody>'+(d.custs.slice(0,10).map(function(c,i){return"<tr><td>"+(i+1)+'</td><td class="ds">'+E(c.name)+'</td><td class="n">'+M(c.tot)+'</td><td class="n">'+c.share.toFixed(1)+'%</td><td class="n">'+M(c.coll)+'</td><td class="n b">'+E(balTxt(c.bal))+"</td></tr>"}).join("")||'<tr><td colspan="6">مفيش مبيعات في الفترة</td></tr>')+"</tbody></table>");
    out+=cap("الأصناف","");out+=wrap('<table class="'+tc+'"><thead><tr><th>الصنف</th><th>الكمية</th><th>المبيعات</th><th>النسبة</th></tr></thead><tbody>'+(d.items.map(function(g){return'<tr><td class="ds">'+E(g.name)+'</td><td class="n">'+Q(g.q)+" "+E(g.unit)+'</td><td class="n">'+M(g.tot)+'</td><td class="n">'+(d.a.tot?(g.tot/d.a.tot*100).toFixed(1):"0")+"%</td></tr>"}).join("")||'<tr><td colspan="4">—</td></tr>')+"</tbody></table>");
    out+=cap("المناديب","");out+=wrap('<table class="'+tc+'"><thead><tr><th>المندوب</th><th>عدد البوالص</th><th>المبيعات</th><th>النسبة</th></tr></thead><tbody>'+(d.reps.map(function(r){return'<tr><td class="ds">'+E(r.name)+'</td><td class="n">'+r.n+'</td><td class="n">'+M(r.tot)+'</td><td class="n">'+(d.a.tot?(r.tot/d.a.tot*100).toFixed(1):"0")+"%</td></tr>"}).join("")||'<tr><td colspan="4">—</td></tr>')+"</tbody></table>");
    var mx=Math.max.apply(null,d.months.map(function(m){return Math.max(m.s,m.c)}).concat([1]));
    out+=cap("آخر 6 شهور","مبيعات ومحصّل");out+=wrap('<table class="'+tc+'"><thead><tr><th>الشهر</th><th>المبيعات</th><th>الكمية</th><th>المحصّل</th>'+(doc?"":"<th></th>")+"</tr></thead><tbody>"+d.months.map(function(m){return"<tr><td>"+E(m.label)+'</td><td class="n">'+M(m.s)+'</td><td class="n">'+E(qtyText(m.u))+'</td><td class="n">'+M(m.c)+"</td>"+(doc?"":'<td class="bars"><i class="bs" style="width:'+Math.round(m.s/mx*100)+'%"></i><i class="bc" style="width:'+Math.round(m.c/mx*100)+'%"></i></td>')+"</tr>"}).join("")+"</tbody></table>");
    out+=cap("أكبر المديونيات الآن","في "+DM(d.P.to));out+=wrap('<table class="'+tc+'"><thead><tr><th>#</th><th>العميل</th><th>الرصيد المدين</th></tr></thead><tbody>'+(d.debtors.map(function(c,i){return"<tr><td>"+(i+1)+'</td><td class="ds">'+E(c.name)+'</td><td class="n b">'+M(c.bal)+"</td></tr>"}).join("")||'<tr><td colspan="3">مفيش مديونيات</td></tr>')+'</tbody><tfoot><tr><td colspan="2">إجمالي مديونية العملاء</td><td class="n">'+M(d.rec)+"</td></tr></tfoot></table>");
    return out}
  function perTxt(d){return"الفترة: "+DM(d.P.from)+" إلى "+DM(d.P.to)+" · مقارنة بـ "+DM(d.prev.from)+" إلى "+DM(d.prev.to)}
  window.igOwnHtml=function(){if(!canSell())return'<div class="ig66-empty">مش معاك صلاحية تشوف الأسعار والقيم.</div>';var d=window.igOwnData(),f=F();
    var bar='<div class="ig66-bar"><span>'+E(perTxt(d))+(f.from?"":" (أول الشهر لحد النهارده لأنك ما حددتش «من تاريخ»)")+'</span><span class="ig66-acts"><button type="button" class="btn ghost" onclick="tradeReportExport(\'salesReport\',\'pdf\')">🖨 طباعة / PDF</button><button type="button" class="btn ghost" onclick="tradeReportExport(\'salesReport\',\'excel\')">📊 Excel</button><button type="button" class="btn" onclick="igOwnShare()">📤 مشاركة</button></span></div>';
    return bar+ownKpis(d,false)+'<div class="card"><div class="body">'+ownTables(d,false)+'</div></div><div class="ig66-note">كل الأرقام بتاريخ البوليصة وشاملة الضريبة إلا لو مكتوب غير كده. المحصّل = التحويلات والنقدي والشيكات اللي اتحصلت. المديونية من كشف حساب العملاء. فلتر العميل والمورد والبحث مش بيأثروا على الملخص ده.</div>'};
  window.igOwnDoc=function(){var d=window.igOwnData(),title="ملخص المبيعات للإدارة";
    return{d:d,title:title,base:"ملخص_المبيعات_"+d.P.from+"_"+d.P.to,html:docWrap(title,[perTxt(d),"تاريخ الاستخراج: "+DM(today())],ownKpis(d,true)+ownTables(d,true)+'<p class="note">الأرقام بتاريخ البوليصة وشاملة الضريبة. المحصّل = التحويلات والنقدي والشيكات المحصلة. المديونية من كشف حساب العملاء.</p>')}};
  window.igOwnShare=function(){var x=window.igOwnDoc();try{igVectorPdfDeliver(x.html,safeName(x.base),x.title,"share")}catch(e){try{openReportPreview(x.html,x.title,safeName(x.base))}catch(_){}}};

  /* ===== التابات ===== */
  window.ig66Mode=null;
  var TABS=[["cpos","👤 موقف عميل"],["owner","📈 ملخص الإدارة"]];
  var CSS='<style id="ig66Css">#content .ig66-bar{display:flex;flex-wrap:wrap;gap:10px 16px;align-items:center;margin:6px 0 10px;font-weight:700;color:#334155}#content .ig66-bar select{min-width:220px}#content .ig66-acts{display:flex;gap:6px;flex-wrap:wrap;margin-inline-start:auto}'+
    '#content .ig66-kpis{display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:10px;margin:4px 0 12px}#content .ig66-k{background:#fff;border:1px solid #e3e8ef;border-top:4px solid #d4a017;border-radius:12px;padding:10px 12px}#content .ig66-k .l{font-size:12.5px;color:#64748b;font-weight:800}#content .ig66-k .v{font-size:19px;font-weight:900;color:#0f2a52;direction:ltr;text-align:right;margin:3px 0}#content .ig66-k .s{font-size:11.5px;color:#64748b;font-weight:700}#content .ig66-k.bal.dr .v{color:#b42318}#content .ig66-k.bal.cr .v{color:#0f5132}'+
    '#content .ig66-h{margin:14px 0 6px;padding:7px 12px;background:#0f2a52;color:#fff;border-radius:8px;border-bottom:3px solid #d4a017;font-weight:900}#content .ig66-h small{font-weight:600;color:#e8d7ad;margin-inline-start:8px}'+
    '#content table.ig66-t{width:100%;border-collapse:collapse;font-size:13px}#content table.ig66-t th{background:#14375e;color:#fff;padding:7px 6px;font-weight:800;position:sticky;top:0}#content table.ig66-t td{border-bottom:1px solid #e3e8ef;padding:6px;text-align:center;font-weight:700}#content table.ig66-t td.n{direction:ltr;white-space:nowrap;font-variant-numeric:tabular-nums}#content table.ig66-t td.ds{text-align:right}#content table.ig66-t td.b{font-weight:900}#content table.ig66-t tr.op td{background:#fff8e6}#content table.ig66-t tfoot td{background:#fbf3dc;font-weight:900;border-top:2px solid #d4a017}#content table.ig66-t td.pos{color:#0f5132}#content table.ig66-t td.neg{color:#b42318}'+
    '#content td.bars{min-width:120px}#content td.bars i{display:block;height:7px;border-radius:4px;margin:2px 0}#content td.bars i.bs{background:#14375e}#content td.bars i.bc{background:#16a34a}'+
    '#content .ig66-empty{padding:26px;text-align:center;color:#64748b;font-weight:700;background:#f8fafc;border:1px dashed #cbd5e1;border-radius:12px;line-height:1.9}#content .ig66-warn{padding:8px 12px;background:#fff4e5;border:1px solid #f5c26b;border-radius:10px;color:#8a5a00;font-weight:800;margin-bottom:8px}#content .ig66-note{font-size:12px;color:#64748b;margin:8px 2px}</style>';
  function onSales(){try{return typeof currentPage!=="undefined"&&currentPage==="salesReport"&&!window.__srSA}catch(e){return false}}
  function markTabs(){var box=document.querySelector(".trade-report .pr-mode-tabs");if(!box)return;
    TABS.forEach(function(t){if(box.querySelector('[data-sr-mode="'+t[0]+'"]'))return;var btns=box.querySelectorAll("button[data-sr-mode]"),last=btns[btns.length-1];var h='<button type="button" data-sr-mode="'+t[0]+'" class="btn ghost" aria-pressed="false" onclick="ig66Open(\''+t[0]+'\')">'+t[1]+"</button>";if(last)last.insertAdjacentHTML("afterend",h);else box.insertAdjacentHTML("afterbegin",h)});
    if(!window.ig66Mode)return;[].slice.call(box.querySelectorAll("button[data-sr-mode]")).forEach(function(b){var on=b.getAttribute("data-sr-mode")===window.ig66Mode;b.classList.toggle("ghost",!on);b.setAttribute("aria-pressed",on?"true":"false")})}
  window.ig66Open=function(m){window.igBsOn=false;window.ig66Mode=m;try{srSetMode("detail")}catch(e){try{F().mode="detail";renderTradeReport()}catch(_){}}window.ig66Mode=m;try{renderTradeReport()}catch(e){}};
  document.addEventListener("click",function(e){var b=e.target&&e.target.closest&&e.target.closest(".pr-mode-tabs button[data-sr-mode]");if(!b)return;var m=b.getAttribute("data-sr-mode");if(m!=="cpos"&&m!=="owner")window.ig66Mode=null},true);
  var _sm=window.srSetMode;
  if(typeof _sm==="function"&&!_sm.__ig66){var sm=function(mode){var keep=window.ig66Mode;if(mode!=="detail")window.ig66Mode=null;var r=_sm.apply(this,arguments);if(mode==="detail")window.ig66Mode=keep;return r};sm.__ig66=1;window.srSetMode=sm;try{srSetMode=sm}catch(e){}}
  var _r=window.renderTradeReport;
  if(typeof _r==="function"&&!_r.__ig66){var w=function(){var r=_r.apply(this,arguments);
      try{if(onSales()){if(window.ig66Mode&&String(F().mode||"detail")==="detail"){var el=document.getElementById("tradeReportResults");if(el){if(!document.getElementById("ig66Css"))document.head.insertAdjacentHTML("beforeend",CSS);el.innerHTML=window.ig66Mode==="cpos"?window.igCpHtml():window.igOwnHtml()}}markTabs()}}catch(e){console.warn("[66] tabs",e)}
      return r};w.__ig66=true;window.renderTradeReport=w;try{renderTradeReport=w}catch(e){}}
  var prev=window.tradeReportExport;
  if(typeof prev==="function"&&!prev.__ig66){var x=function(kind,format){
      if(kind!=="salesReport"||window.__srSA||!window.ig66Mode||String(F().mode||"detail")!=="detail")return prev.apply(this,arguments);
      var d=null;try{d=window.ig66Mode==="cpos"?window.igCpDoc():window.igOwnDoc()}catch(e){console.warn("[66] export",e)}
      if(!d){try{toast("اختار العميل الأول","err")}catch(e){}return}
      var html=d.html;try{if(typeof window.igV7DmyHtml==="function")html=window.igV7DmyHtml(html)}catch(e){}
      var base=safeName(d.base);
      if(format==="excel"){try{igSaveXlsx(html.replace(/[\u200e\u200f]/g,""),base);toast("تم تجهيز ملف Excel","ok")}catch(e){console.warn("[66] xlsx",e)}}
      else openReportPreview(html,d.title,base,undefined,undefined,d.d&&(d.d.to||d.d.P&&d.d.P.to)||"")};
    x.__ig66=true;window.tradeReportExport=x;try{tradeReportExport=x}catch(e){}}
})();

/* ===== 67) دمج تقارير المبيعات: من 13 بند في القايمة لـ 6 ===== */
(function(){
  if(window.__ig67)return;window.__ig67=1;
  var HIDE={salesCompare:1,salesByRep:1,customerSalesPosition:1,customerSalesCollections:1,salesCategoryDash:1,salesHub:1,invoiceProfit:1};
  var SALES_FAM=[["salesByRep","🧑‍💼 لكل مندوب"],["salesCategoryDash","🎯 حسب التصنيف"],["customerSalesCollections","📑 مبيعات ومحصلات شهرية"],["customerSalesPosition","🧾 موقف المبيعات بالبنود"]];
  var PROF_FAM=[["profitability","💹 تحليل الربحية"],["invoiceProfit","🧾 ربحية الفاتورة"]];
  var HOME={salesByRep:"salesReport",salesCategoryDash:"salesReport",customerSalesCollections:"salesReport",customerSalesPosition:"salesReport",salesHub:"salesReport",salesCompare:"salesReport",invoiceProfit:"profitability"};
  function cur(){try{return currentPage}catch(e){return""}}
  function allowed(id){try{return typeof canView!=="function"||canView(id)}catch(e){return true}}
  function esc(t){return String(t).replace(/[&<>"]/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]})}
  var CSS='<style id="ig67Css">#content .ig67-fam{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:4px 0 12px;padding:8px 10px;background:#f6f8fb;border:1px solid #e3e8ef;border-radius:12px}#content .ig67-fam .lb{font-weight:800;color:#64748b;font-size:12.5px;margin-inline-end:4px}#content .ig67-fam .btn.on{background:#0f2a52;color:#fff;border-color:#0f2a52}@media print{#content .ig67-fam{display:none!important}}</style>';
  function css(){if(!document.getElementById("ig67Css"))document.head.insertAdjacentHTML("beforeend",CSS)}
  /* أ) نشيل البنود المدموجة من القايمة بس (الصلاحيات زي ما هي) */
  var _vng=window.visibleNavGroups;
  if(typeof _vng==="function"&&!_vng.__ig67){var v=function(){var L=_vng.apply(this,arguments);try{return L.map(function(g){if(!g||!g.items)return g;var it=g.items.filter(function(x){return x&&(x.sep||!HIDE[x.id])});var clean=it.filter(function(x,i){return!x.sep||it[i+1]&&!it[i+1].sep});return Object.assign({},g,{items:clean})})}catch(e){return L}};
    v.__ig67=1;window.visibleNavGroups=v;try{visibleNavGroups=v}catch(e){}}
  /* القايمة تفضل منوّرة على البند الأساسي وانت جوه تقرير مدموج */
  var _nic=window.navItemIsCurrent;
  if(typeof _nic==="function"&&!_nic.__ig67){var n=function(it){try{var c=cur();if(it&&!it.tab&&HOME[c]&&it.id===HOME[c])return true}catch(e){}return _nic.apply(this,arguments)};
    n.__ig67=1;window.navItemIsCurrent=n;try{navItemIsCurrent=n}catch(e){}}
  /* ب) شريط التقارير المرتبطة */
  function famHtml(fam,here,home){var b=fam.filter(function(f){return f[0]===here||allowed(f[0])}).map(function(f){return'<button type="button" class="btn '+(f[0]===here?"on":"ghost")+'" data-ig67="'+f[0]+'" onclick="go(\''+f[0]+'\')">'+esc(f[1])+"</button>"}).join("");
    var back=home?'<button type="button" class="btn ghost" data-ig67="'+home[0]+'" onclick="go(\''+home[0]+'\')">'+esc(home[1])+"</button>":"";
    return'<div class="ig67-fam" role="group" aria-label="تقارير مرتبطة"><span class="lb">'+(home?"تقارير المبيعات:":"تقارير مرتبطة:")+"</span>"+back+b+"</div>"}
  window.ig67FamHtml=famHtml;
  function wrapView(name,fam,home){var o=window[name];if(typeof o!=="function"||o.__ig67)return;
    var w=function(){var h=o.apply(this,arguments);try{css();return famHtml(fam,cur(),home)+h}catch(e){return h}};w.__ig67=1;window[name]=w;try{(0,eval)(name+"=window."+name)}catch(e){}}
  var SR_HOME=["salesReport","📊 تقرير المبيعات"];
  wrapView("viewSalesByRep",SALES_FAM,SR_HOME);
  wrapView("viewSalesCategoryDash",SALES_FAM,SR_HOME);
  wrapView("viewCustomerSalesCollections",SALES_FAM,SR_HOME);
  wrapView("viewCustomerSalesPos",SALES_FAM,SR_HOME);
  wrapView("viewProfitability",PROF_FAM,null);
  wrapView("viewInvoiceProfit",PROF_FAM,null);
  /* في تقرير المبيعات نفسه: صف التقارير المرتبطة تحت التابات */
  function addSrRow(){try{if(cur()!=="salesReport"||window.__srSA)return;var box=document.querySelector(".trade-report .pr-mode-tabs");if(!box||document.getElementById("ig67SrFam"))return;css();
      var h=famHtml(SALES_FAM,"",null).replace('<div class="ig67-fam"','<div class="ig67-fam" id="ig67SrFam"');box.insertAdjacentHTML("afterend",h)}catch(e){console.warn("[67] row",e)}}
  var _r=window.renderTradeReport;
  if(typeof _r==="function"&&!_r.__ig67){var w=function(){var r=_r.apply(this,arguments);addSrRow();return r};w.__ig67=1;w.__ig66=true;window.renderTradeReport=w;try{renderTradeReport=w}catch(e){}}
})();

/* 68: شاشة اعتماد أمر البيع/الحسابات على الموبايل (كروت عنوان/قيمة) + طباعة على قالب أمر البيع + قيمة الأمر الحقيقية + إخفاء اسم الشاشة فوق وتصغير الأزرار */
(function(){
  if(window.__ig68)return;window.__ig68=1;
  function esc(x){try{return escapeHtml(String(x==null?"":x))}catch(e){return String(x==null?"":x)}}
  function M(v){try{return acctM(v)}catch(e){return(+v||0).toFixed(2)}}
  function valid(o){return((o&&o.items)||[]).filter(function(it){return it&&(it.diameter||it.qty||it.spec||it.type)})}
  /* قيمة الأمر: أسعار الأصناف، وإلا إجمالي الفاتورة المسجل على الأمر */
  var _aov=window.acctOrderValue;
  function val(o){var v=0;try{v=+_aov(o)||0}catch(e){}var n=valid(o).length;
    if(v>0)return{v:v,src:"price",n:n};var iv=+(o&&o.invoiceTotal)||0;if(iv>0)return{v:iv,src:"inv",n:n};return{v:0,src:n?"nop":"empty",n:n}}
  window.ig68Val=val;
  if(typeof _aov==="function"&&!_aov.__ig68){var w0=function(o){return val(o).v};w0.__ig68=1;window.acctOrderValue=w0;try{acctOrderValue=w0}catch(e){}}
  function valHtml(o){var V=val(o);if(V.src==="price")return M(V.v);if(V.src==="inv")return M(V.v)+'<small class="ig68-note">من الفاتورة</small>';
    if(V.src==="nop")return'<span class="ig68-dim">غير مسعّر</span>';return'<span class="ig68-warn">⚠ بدون أصناف</span>'}
  function valTxt(o){var V=val(o);return V.src==="price"?M(V.v):V.src==="inv"?M(V.v)+" (من الفاتورة)":V.src==="nop"?"غير مسعّر":"بدون أصناف"}
  function qtyTxt(o){var t=new Map;valid(o).forEach(function(it){var q=0,u="";try{q=parseFloat(String(uomLineShown(it.diameter,it)||0).replace(",","."))||0}catch(e){q=+it.qty||0}try{u=String(uomLineName(it.diameter,it)||"")}catch(e){}if(q>0)t.set(u,(t.get(u)||0)+q)});
    var p=[];t.forEach(function(v,u){p.push((Math.round(v*1000)/1000).toLocaleString("en-US")+(u?" "+u:""))});return p.join(" + ")}
  window.ig68QtyTxt=qtyTxt;
  function ordById(id){var L=[];try{L=(typeof state!=="undefined"&&state&&state.saleOrders)||[]}catch(e){}for(var i=0;i<L.length;i++)if(String(L[i].id)===String(id))return L[i];return null}
  function rowId(tr){var L=tr.querySelectorAll("[onclick]");for(var i=0;i<L.length;i++){var m=/OpenOrder\('([^']*)'\)/.exec(L[i].getAttribute("onclick")||"");if(m)return m[1]}return""}
  function css(){if(document.getElementById("ig68Css"))return;var s=document.createElement("style");s.id="ig68Css";s.textContent=[
    ".ig68-note{display:block;font-size:10.5px;color:#64748b;font-weight:600}.ig68-dim{color:#64748b;font-weight:700}.ig68-warn{color:#b45309;font-weight:800}",
    ".ig68-cards{display:none}",
    "@media (max-width:820px){",
    "#content .sa-page .ig68-host>table{display:none!important}",
    "#content .sa-page .ig68-host{max-height:none!important;overflow:visible!important;border:0!important;background:transparent!important;box-shadow:none!important}",
    "#content .sa-page .ig68-cards{display:flex;flex-direction:column;gap:10px}",
    "#content .sa-page .ig68-card{background:#fff;border:1px solid #e3e8f1;border-radius:12px;padding:10px 12px 12px;box-shadow:0 1px 3px rgba(15,42,82,.06)}",
    "#content .sa-page .ig68-card.over{border-color:#f3b0b0;background:#fffafa}",
    "#content .sa-page .ig68-top{display:flex;align-items:center;gap:10px;padding:2px 0 8px;margin-bottom:4px;border-bottom:1px solid #eef1f6}",
    "#content .sa-page .ig68-top input[type=checkbox]{width:20px;height:20px;margin:0;flex:none}",
    "#content .sa-page .ig68-top .ig68-no{font-size:16px;font-weight:800;color:#0a1a35}",
    "#content .sa-page .ig68-top .ig68-no a{font-weight:800}",
    "#content .sa-page .ig68-top .ig68-sp{flex:1}",
    "#content .sa-page .ig68-r{display:grid;grid-template-columns:7.6em minmax(0,1fr);column-gap:10px;align-items:baseline;padding:6px 0;border-bottom:1px dashed #edf0f5}",
    "#content .sa-page .ig68-r:last-child{border-bottom:0}",
    "#content .sa-page .ig68-l{color:#64748b;font-size:12px;font-weight:700;line-height:1.5}",
    "#content .sa-page .ig68-v{min-width:0;font-size:13.5px;font-weight:700;color:#0a1a35;line-height:1.5;text-align:start;overflow-wrap:anywhere;white-space:normal!important}",
    "#content .sa-page .ig68-v.num{direction:ltr;text-align:right;white-space:nowrap!important;font-variant-numeric:tabular-nums}",
    "#content .sa-page .ig68-v.num>div,#content .sa-page .ig68-v.num small{direction:rtl;white-space:normal}",
    "#content .sa-page .ig68-v .chip{display:inline-block;white-space:normal!important;max-width:100%;line-height:1.5;text-align:start;font-size:12px!important;padding:3px 9px!important}",
    "#content .sa-page .ig68-v .ig68-ln{display:block}",
    "#content .sa-page .ig68-v .ig68-ln.t{color:#64748b;font-size:12px;direction:ltr;text-align:right}",
    "#content .sa-page .ig68-acts{display:flex;flex-wrap:wrap;gap:8px;padding-top:10px}",
    "#content .sa-page .ig68-acts .btn{flex:1 1 0;min-width:0}",
    "#content .sa-page .ig68-more{text-align:center;display:flex;gap:8px;justify-content:center;flex-wrap:wrap}",
    "#content .sa-page .ig68-all{display:flex;align-items:center;gap:8px;font-size:13px;font-weight:700;color:#334155;padding:2px 4px}#content .sa-page .ig68-all input{width:20px;height:20px;margin:0}",
    "#content .sa-page .ig68-empty{text-align:center;color:#64748b;padding:16px;background:#fff;border:1px dashed #d9dee7;border-radius:12px}",
    /* الفلاتر */
    "#content .sa-page .card>.head h2{font-size:17px!important;line-height:1.35!important}",
    "#content .sa-page .card>.head small{font-size:11.5px!important;line-height:1.5!important;display:block}",
    "#content .sa-page .qs-installment-filters label{display:flex!important;flex-direction:column;gap:4px;flex:1 1 100%;min-width:0;font-size:12.5px;font-weight:700}",
    "#content .sa-page .qs-installment-filters label:has(>input[type=radio]),#content .sa-page .qs-installment-filters label:has(>input[type=checkbox]){flex-direction:row;flex:0 0 auto;font-weight:600}",
    "#content .sa-page .qs-installment-filters label>.inp{width:100%!important;min-width:0!important}",
    "#content .sa-page .qs-installment-filters label:has(>input[type=date]){flex:1 1 calc(50% - 6px)}",
    "#content .sa-page .qs-installment-filters>div>.btn{flex:1 1 100%}",
    /* شريط الأزرار فوق القائمة */
    "#content .sa-page #saSummary,#content .sa-page #acctSummary{display:grid!important;grid-template-columns:repeat(6,minmax(0,1fr));gap:6px}",
    "#content .sa-page #saSummary>.btn,#content .sa-page #acctSummary>.btn{grid-column:span 2;margin:0!important;width:100%}",
    "#content .sa-page #saSummary>#saBulkBtn,#content .sa-page #saSummary>#saBulkRejBtn{grid-column:span 3}",
    "#content .sa-page #acctSummary>#acctBulkBtn{grid-column:1/-1}",
    "#content .sa-page #saSummary>div,#content .sa-page #acctSummary>div{grid-column:1/-1;font-size:12.5px;line-height:1.9}",
    "}",
    /* أزرار أصغر على الموبايل في كل الشاشات */
    "@media (max-width:820px){",
    "html body #app #content:not(#mx1):not(#mx2):not(#mx3):not(#mx4):not(#mx5):not(#mx6):not(#ig68) .btn{min-height:36px!important;padding:0 12px!important;font-size:13px!important;border-radius:10px!important;gap:5px!important}",
    "html body #app #content:not(#mx1):not(#mx2):not(#mx3):not(#mx4):not(#mx5):not(#mx6):not(#ig68) .btn.sm,html body #app #content:not(#mx1):not(#mx2):not(#mx3):not(#mx4):not(#mx5):not(#mx6):not(#ig68) td .btn,html body #app #content:not(#mx1):not(#mx2):not(#mx3):not(#mx4):not(#mx5):not(#mx6):not(#ig68) .ig68-acts .btn{min-height:32px!important;padding:0 10px!important;font-size:12.5px!important;border-radius:9px!important}",
    "html body #app #content:not(#mx1):not(#mx2):not(#mx3):not(#mx4):not(#mx5):not(#mx6):not(#ig68) .btn svg,html body #app #content:not(#mx1):not(#mx2):not(#mx3):not(#mx4):not(#mx5):not(#mx6):not(#ig68) .btn img{width:15px!important;height:15px!important;min-width:15px!important}",
    /* اسم الشاشة فوق: مخفي على الموبايل (العنصر موجود بس مش ظاهر) */
    "html body #app main .topbar:not(#_):not(#__):not(#ig68a) #pageTitle:not(#_):not(#__):not(#ig68b){visibility:hidden!important;font-size:0!important;line-height:0!important;height:0!important;min-height:0!important;padding:0!important;margin:0!important;overflow:hidden!important;border:0!important}",
    "html body #app main .topbar:not(#_):not(#__):not(#ig68a) #pageCrumb:not(#_):not(#__):not(#ig68b){display:none!important}",
    /* التاريخ: خانة اليوم/الشهر/السنة متتقلبش */
    "html body #content input[type=date]:not(#ig68){direction:ltr!important;text-align:right!important}",
    "}",
    "@media print{.ig68-cards{display:none!important}}"].join("\n");document.head.appendChild(s)}
  /* تحويل صفوف الجدول لكروت: كل عنوان قصاد قيمته في سطر */
  var ORDER=["تاريخ","العميل","الكمية","قيمة","حد الائتمان","رصيد","المتأخرات","أوراق القبض","مدة","اعتماد حسابات","الحالة","آخر إجراء","اعتمده"];
  function rank(l){for(var i=0;i<ORDER.length;i++)if(l.indexOf(ORDER[i])>=0)return i;return 50}
  function isNum(l){return /(قيمة|حد الائتمان|رصيد|المتأخرات|أوراق القبض|مدة)/.test(l)}
  function labels(tbl){var hr=tbl.tHead&&tbl.tHead.rows[0];if(!hr)return[];return[].map.call(hr.cells,function(th){return String(th.textContent||"").replace(/\s+/g," ").trim()})}
  function fixCells(tbody){var tbl=tbody.closest("table");if(!tbl)return;var lab=labels(tbl);var iv=-1,il=-1;lab.forEach(function(l,i){if(/^قيمة أمر البيع$|^قيمة الأمر$/.test(l))iv=i;if(l==="حد الائتمان")il=i});
    [].forEach.call(tbody.rows,function(tr){if(tr.cells.length<3)return;var o=ordById(rowId(tr));if(!o)return;
      if(iv>=0&&tr.cells[iv]){tr.cells[iv].innerHTML=valHtml(o)}
      if(il>=0&&tr.cells[il]){var c=tr.cells[il];var f=c.firstChild;if(f&&f.nodeType===3&&/^\s*—\s*$/.test(f.nodeValue))f.nodeValue="غير محدد";else if(!c.firstChild){c.textContent="غير محدد"}if(/^غير محدد/.test(c.textContent||""))c.classList.add("ig68-dimc")}})}
  function lastActHtml(td){var b=td.querySelector("b"),d=td.querySelector("div");if(!b)return null;var nm="";var n=b.nextSibling;while(n&&n!==d){nm+=n.textContent||"";n=n.nextSibling}nm=nm.replace(/^\s*—\s*/,"").trim();
    return'<span class="ig68-ln"><b>'+esc(b.textContent)+'</b></span>'+(nm?'<span class="ig68-ln">'+esc(nm)+'</span>':"")+(d?'<span class="ig68-ln t">'+esc(d.textContent)+'</span>':"")}
  function cards(tbodyId){var tb=document.getElementById(tbodyId);if(!tb)return;var tbl=tb.closest("table"),host=tbl&&tbl.parentElement;if(!host)return;css();
    host.classList.add("ig68-host");host.setAttribute("data-igmx-off","1");
    var box=host.querySelector(":scope>.ig68-cards");if(!box){box=document.createElement("div");box.className="ig68-cards";host.appendChild(box)}
    var lab=labels(tbl);box.innerHTML="";
    var hAll=tbl.tHead&&tbl.tHead.querySelector('input[type=checkbox][id]'),allC=null;
    function syncAll(){if(hAll&&allC){allC.checked=hAll.checked;allC.indeterminate=hAll.indeterminate;allC.disabled=hAll.disabled}}
    if(hAll&&tb.rows.length&&tb.rows[0].cells.length>2){var bar=document.createElement("label");bar.className="ig68-all";allC=hAll.cloneNode(true);allC.removeAttribute("id");syncAll();bar.appendChild(allC);bar.appendChild(document.createTextNode(" تحديد الكل"));box.appendChild(bar)}
    [].forEach.call(tb.rows,function(tr){
      if(tr.cells.length<3){var only=tr.cells[0];if(!only)return;var d=document.createElement("div");d.className=only.querySelector(".btn")?"ig68-more":"ig68-empty";[].forEach.call(only.childNodes,function(n){d.appendChild(n.cloneNode(true))});box.appendChild(d);return}
      var o=ordById(rowId(tr));var card=document.createElement("div");card.className="ig68-card"+(/acct-over/.test(tr.className)||/220,\s*38,\s*38/.test(tr.getAttribute("style")||"")?" over":"");
      var top=document.createElement("div");top.className="ig68-top";var rows=[],acts=null;
      [].forEach.call(tr.cells,function(td,i){var l=lab[i]||td.getAttribute("data-l")||"";
        if(i===0&&td.querySelector('input[type=checkbox]')){var oc=td.querySelector('input[type=checkbox]'),cb=oc.cloneNode(true);try{var S=tbodyId==="saBody"?saSel:acctSel;cb.checked=!!(o&&S.has(o.id))}catch(e){cb.checked=oc.checked}
          cb.addEventListener("change",function(){oc.checked=cb.checked;setTimeout(syncAll,0)});top.appendChild(cb);return}
        if(l==="م")return;
        if(l==="رقم الأمر"){var s=document.createElement("span");s.className="ig68-no";[].forEach.call(td.childNodes,function(n){s.appendChild(n.cloneNode(true))});top.appendChild(s);return}
        if(l==="إجراء"){acts=td;return}
        rows.push({l:l,td:td,r:rank(l),i:i})});
      if(o){rows.push({l:"الكمية",html:esc(qtyTxt(o)||"—"),r:rank("الكمية"),i:2.5,num:false})}
      rows.sort(function(a,b){return a.r-b.r||a.i-b.i});
      var sp=document.createElement("span");sp.className="ig68-sp";top.appendChild(sp);card.appendChild(top);
      rows.forEach(function(r){var row=document.createElement("div");row.className="ig68-r";var L=document.createElement("span");L.className="ig68-l";L.textContent=(r.l==="اسم العميل"?"العميل":r.l==="تاريخ الأمر"?"التاريخ":r.l==="قيمة أمر البيع"?"قيمة الأمر":r.l==="الحالة / المرحلة"?"الحالة":r.l);
        var V=document.createElement("span");V.className="ig68-v"+((r.num!==false&&isNum(r.l))?" num":"");
        if(r.html!=null)V.innerHTML=r.html;else{var la=/آخر إجراء/.test(r.l)?lastActHtml(r.td):null;if(la)V.innerHTML=la;else[].forEach.call(r.td.childNodes,function(n){V.appendChild(n.cloneNode(true))})}
        if(!String(V.textContent||"").trim()&&!V.querySelector("input,button"))V.textContent="—";
        row.appendChild(L);row.appendChild(V);card.appendChild(row)});
      if(acts&&acts.querySelector("button")){var a=document.createElement("div");a.className="ig68-acts";[].forEach.call(acts.querySelectorAll("button"),function(b){a.appendChild(b.cloneNode(true))});card.appendChild(a)}
      box.appendChild(card)})}
  function after(id){try{fixCells(document.getElementById(id))}catch(e){console.warn("[68] cells",e)}try{cards(id)}catch(e){console.warn("[68] cards",e)}}
  function wrapR(name,id){var o=window[name];if(typeof o!=="function"||o.__ig68)return;var w=function(){var r=o.apply(this,arguments);after(id);return r};w.__ig68=1;window[name]=w;try{(0,eval)(name+"=window."+name)}catch(e){}}
  function hook(){wrapR("saRender","saBody");wrapR("acctRender","acctBody")}
  hook();setTimeout(hook,0);css();

  /* ===== الطباعة على قالب أمر البيع ===== */
  function canOv(){try{return typeof canView==="function"&&!!canView("overdueSummary")}catch(e){return false}}
  function ovMap(){var m=new Map;try{var d=typeof overdueTodayStr==="function"?overdueTodayStr():"";overdueSummaryRows(d).forEach(function(x){m.set(String(x.customer||""),+x.amount||0)})}catch(e){}return m}
  function d10(v){return v?String(v).slice(0,10).split("-").reverse().join("/"):"—"}
  function now(){try{return fmtDT((new Date).toISOString())}catch(e){return new Date().toLocaleString("en-GB")}}
  function itemsTbl(o){var L=valid(o);if(!L.length)return'<div class="ig68p-empty">⚠ الأمر ده مفيهوش أصناف</div>';var tq=0,tv=0,anyP=false;
    var b=L.map(function(it,i){var q=0,u="",p=0;try{q=soPriceNum(uomLineShown(it.diameter,it))}catch(e){q=+it.qty||0}try{u=uomLineName(it.diameter,it)||""}catch(e){}try{p=soPriceNum(it.unitPrice)}catch(e){p=+it.unitPrice||0}tq+=q;if(p>0){anyP=true;tv+=q*p}
      return"<tr><td>"+(i+1)+"</td><td>"+esc(it.diameter||"-")+"</td><td>"+esc(u||"—")+"</td><td>"+esc(it.type||"-")+"</td><td>"+(Math.round(q*1000)/1000).toLocaleString("en-US")+"</td><td>"+(p>0?M(p):"—")+"</td><td><strong>"+(p>0?M(q*p):"—")+"</strong></td></tr>"}).join("");
    return'<div class="ig68p-sec">أصناف الأمر</div><table class="inv-tbl" style="font-size:11.5px"><thead><tr><th>م</th><th>الصنف</th><th>الوحدة</th><th>النوع</th><th>الكمية</th><th>سعر الوحدة (شامل الضريبة)</th><th>الإجمالي</th></tr></thead><tbody>'+b+"</tbody></table>"}
  function paperHtml(kind){var acct=kind==="acct";var ctx=acctCtx(),cm=acctCustMap();var sel=acct?(typeof acctSel!=="undefined"?acctSel:null):(typeof saSel!=="undefined"?saSel:null);
    var all=acct?acctRows():saRows();var rows=sel&&sel.size?all.filter(function(o){return sel.has(o.id)}):all;
    var ok=canOv(),om=ok?ovMap():null;var anyLim=false,over=0,mine=0,priced=0,tot=0,unp=0,custB=new Map;
    var R=rows.map(function(o){var k=acctCalc(o,ctx,cm),V=val(o);if(k.limN>0)anyLim=true;if(k.over)over++;if(!acct){try{if(soApprIsApprover(o))mine++}catch(e){}}
      if(V.v>0){priced++;tot+=V.v}else unp++;if(k.bal!=null)custB.set(o.customer,k.bal);
      var st,stx,who="";if(acct){st=acctStatus(o);stx=st==="approved"?"معتمد":st==="rejected"?"مرفوض":"بانتظار الاعتماد";try{var by=acctByInfo(o,st);if(by)who=(by.name||"")+(by.auto?" (تلقائي)":"")+(by.at?" — "+fmtDT(by.at):"")}catch(e){}}
      else{st=soApprStatus(o);stx=saStatusText(o,st);var la=saLast(o);if(la)who=la.label+" — "+String(la.name||"")+(la.at?" — "+fmtDT(la.at):"")}
      return{o:o,k:k,V:V,stx:stx,who:who,od:ok?(om.get(String(o.customer||""))||0):null}});
    var balTot=0;custB.forEach(function(v){balTot+=v});
    var title=acct?"اعتماد إدارة الحسابات":"اعتماد أمر البيع";var flt="";try{flt=acct?acctFiltersText():saFiltersText()}catch(e){}
    var head="<th>م</th><th>رقم الأمر</th><th>التاريخ</th><th>العميل</th><th>الكمية</th><th>قيمة الأمر</th>"+(anyLim?"<th>حد الائتمان</th>":"")+"<th>رصيد المديونية</th>"+(ok?"<th>المتأخرات</th>":"")+"<th>الحالة / آخر إجراء</th>";
    var body=R.map(function(r,i){return"<tr"+(r.k.over?' class="ig68p-over"':"")+"><td>"+(i+1)+"</td><td><bdi dir=\"ltr\">"+esc(r.o.orderNo||"")+"</bdi></td><td><bdi dir=\"ltr\">"+d10(r.o.date)+"</bdi></td><td>"+esc(r.o.customer||"—")+"</td><td>"+esc(qtyTxt(r.o)||"—")+"</td><td class=\"n\">"+esc(valTxt(r.o))+"</td>"
      +(anyLim?"<td class=\"n\">"+(r.k.limN?M(r.k.limN):"غير محدد")+(r.k.over?"<div class=\"ig68p-x\">يتعدى بـ "+M(r.k.excess)+"</div>":"")+"</td>":"")
      +"<td class=\"n\">"+(r.k.bal==null?"—":M(r.k.bal))+"</td>"+(ok?"<td class=\"n\">"+(r.od>0?M(r.od):"—")+"</td>":"")
      +"<td class=\"st\"><b>"+esc(r.stx)+"</b>"+(r.who?"<div>"+esc(r.who)+"</div>":"")+"</td></tr>"}).join("");
    var info=[["عدد الأوامر",String(rows.length)+(sel&&sel.size?" (المحدد)":"")]];if(!acct)info.push(["تحتاج اعتمادك",String(mine)]);info.push(["يتعدى حد الائتمان",String(over)]);
    if(!anyLim)info.push(["حد الائتمان","غير محدد للعملاء"]);
    var one=rows.length===1?rows[0]:null;
    var logo="";try{logo=window.coLogoCur&&window.coLogoCur()||""}catch(e){}var co="اسم الشركة";try{co=window.coBrandName&&window.coBrandName()||co}catch(e){}
    var stamp="";try{stamp=window.coStampCur&&window.coStampCur()||""}catch(e){}
    var addr="—",tel="—";try{addr=coCompanyField("address")||"—";tel=coCompanyField("phone")||"—"}catch(e){}
    return'<style>#invPaper .sop.ig68p table.inv-tbl td.n{direction:ltr;white-space:nowrap}#invPaper .sop.ig68p table.inv-tbl td.st{text-align:right;font-size:10.5px;line-height:1.5}#invPaper .sop.ig68p table.inv-tbl td.st div{color:#475569;font-weight:600!important}#invPaper .sop.ig68p tr.ig68p-over td{background:#fde8e8!important}#invPaper .sop.ig68p .ig68p-x{color:#b91c1c;font-size:10px;direction:rtl}#invPaper .sop.ig68p .ig68p-flt{font-size:11.5px;color:#334155;margin:-4px 0 10px}#invPaper .sop.ig68p .ig68p-sec{text-align:right;font-size:13px;color:#12305c;margin:12px 0 6px;font-weight:800!important}#invPaper .sop.ig68p .ig68p-empty{margin:10px 0;padding:10px;border:1px dashed #c3d1e8;border-radius:8px;color:#b45309}#invPaper .sop.ig68p table.inv-tbl{width:100%;table-layout:auto}</style>'
      +'<div class="sop ig68p"><div class="sop-head">'+(logo?'<img class="logo" src="'+logo+'" alt="">':"")+'<div class="sop-co">'+co+'</div></div><div class="sop-bar"></div>'
      +'<div class="sop-title">'+title+'</div>'
      +(one?'<div class="sop-ref"><div class="sop-ref-cell"><b>رقم الأمر</b><bdi dir="ltr">'+esc(one.orderNo||"-")+'</bdi></div><div class="sop-ref-cell"><b>التاريخ</b><bdi dir="ltr">'+d10(one.date)+'</bdi></div></div>'
           :'<div class="sop-ref"><div class="sop-ref-cell"><b>تاريخ الطباعة</b><bdi dir="ltr">'+esc(now())+'</bdi></div></div>')
      +(flt?'<div class="ig68p-flt">'+esc(flt)+'</div>':"")
      +'<div class="sop-info">'+info.map(function(x){return"<div><b>"+esc(x[0])+"</b><span>"+esc(x[1])+"</span></div>"}).join("")+'</div>'
      +(rows.length?'<table class="inv-tbl" style="font-size:11px"><thead><tr>'+head+'</tr></thead><tbody>'+body+'</tbody></table>':'<div class="ig68p-empty">لا توجد أوامر مطابقة</div>')
      +(one?itemsTbl(one):"")
      +'<div class="inv-totals"><div class="row sub"><div class="lbl">إجمالي قيمة الأوامر المسعّرة ('+priced+')</div><div class="pct"></div><div class="amt">'+(priced?M(tot):"—")+'</div></div>'
      +(unp?'<div class="row"><div class="lbl">أوامر من غير قيمة (غير مسعّرة أو بدون أصناف)</div><div class="pct"></div><div class="amt">'+unp+'</div></div>':"")
      +'<div class="row net"><div class="lbl">إجمالي رصيد مديونية العملاء ('+custB.size+')</div><div class="pct"></div><div class="amt">'+M(balTot)+'</div></div></div>'
      +'<div class="inv-stamp"><div class="lbl">الختم</div><img src="'+stamp+'" alt=""></div>'
      +'<div class="sop-foot"><div dir="ltr">'+esc(addr)+'</div><div dir="ltr">Tel: '+esc(tel)+'</div></div></div>'}
  window.ig68PaperHtml=paperHtml;
  var KIND="sales";
  function paper(){var p=document.getElementById("invPaper");if(!p){p=document.createElement("div");p.id="invPaper";document.body.appendChild(p)}p.innerHTML=paperHtml(KIND);return p}
  function fname(){return(KIND==="acct"?"Accounts-Approval-":"SaleOrder-Approval-")+new Date().toISOString().slice(0,10)}
  window.ig68Pdf=async function(){try{await igTextPdf("invPaper",fname(),function(){return paper()})}catch(e){toast("تعذر إنشاء الملف: "+(e.message||e),"err")}};
  window.ig68Share=async function(){try{var h=paperHtml(KIND);var nm=fname();await igSharePdfFile(h,nm,KIND==="acct"?"اعتماد إدارة الحسابات":"اعتماد أمر البيع",nm.replace(/-/g," "))}catch(e){toast("تعذرت المشاركة: "+(e.message||e),"err")}};
  function open(kind){KIND=kind;var n=0;try{n=(kind==="acct"?acctRows():saRows()).length}catch(e){}if(!n)return toast("لا توجد أوامر للطباعة","warn");
    igOpenViewer({title:kind==="acct"?"اعتماد إدارة الحسابات":"اعتماد أمر البيع",paperId:"invPaper",build:async function(){paper();return supBuildInvoicePages()},
      vector:async function(){var p=paper();await igPrepPaper(p);return p.scrollHeight>1560?null:p},download:"ig68Pdf()",share:"ig68Share()"})}
  window.ig68Print=open;
  function setP(name,kind){var o=window[name];if(typeof o!=="function"||o.__ig68)return;var w=function(){try{if(typeof igOpenViewer==="function"&&typeof supBuildInvoicePages==="function")return open(kind)}catch(e){console.warn("[68] print",e)}return o.apply(this,arguments)};w.__ig68=1;window[name]=w;try{(0,eval)(name+"=window."+name)}catch(e){}}
  setP("saPrint","sales");setP("acctPrint","acct");
})();

/* 69: الإشعارات v2 — زرار لكل نوع إشعار على كل جهاز، جرس فيه قايمة الإشعارات، والدوس على الإشعار يفتح أمر البيع.
   بيشتغل مع push-send v5 (السيرفر). لو السيرفر لسه v4 كل حاجة بتفضل زي ما هي. */
(function(){
  if(window.__ig69)return;window.__ig69=1;
  function esc(x){try{return escapeHtml(String(x==null?"":x))}catch(e){return String(x==null?"":x)}}
  function co(){try{return typeof CUR_CO!=="undefined"&&CUR_CO&&CUR_CO!=="*"?CUR_CO:""}catch(e){return""}}
  function me(){try{return curU()}catch(e){return null}}
  function adm(){try{return isAdmin()}catch(e){return false}}
  function canX(a,b){try{return !!can(a,b)}catch(e){return false}}
  function approver(){if(adm())return true;var u=me();if(!u)return false;try{return soApprCfg().levels.some(function(l){return(l.users||[]).map(String).indexOf(String(u.no))>=0})}catch(e){return false}}
  var KINDS=[
    {k:"so_pending",ic:"🧾",t:"أمر بيع بانتظار الاعتماد",d:"لما أمر بيع يتبعت للاعتماد وانت من المعتمدين",show:approver},
    {k:"so_decision",ic:"✅",t:"اعتماد أو رفض أوامرك",d:"لما أمر بيع انت بعته يتعتمد أو يترفض",show:function(){return adm()||canX("saleOrder","add")}},
    {k:"so_ops",ic:"🚚",t:"أمر بيع اتعتمد وجاهز للتشغيل",d:"لفريق تتبع الشحنات",show:function(){return canX("shipmentTracking","view")}},
    {k:"appr_other",ic:"💳",t:"طلبات اعتماد تانية",d:"شيكات وسلف وبوالص محتاجة اعتمادك",show:approver},
    {k:"digest",ic:"⏰",t:"ملخص المتأخرات والشيكات المستحقة",d:"السيرفر بيبعته مرتين في اليوم",show:function(){return adm()||canX("receipts","view")||canX("payments","view")}}];
  var KMAP={};KINDS.forEach(function(x){KMAP[x.k]=x});
  window.IG_NOTIF_KINDS=KINDS;
  function myKinds(){return KINDS.filter(function(x){try{return x.show()}catch(e){return false}})}

  /* ---------- السيرفر ---------- */
  async function call(body,noAuth){try{var h={"Content-Type":"application/json",apikey:SB_KEY};if(!noAuth){var se=await sb.auth.getSession(),a=se&&se.data&&se.data.session&&se.data.session.access_token;if(!a)return{__error:"no session"};h.Authorization="Bearer "+a}
    var r=await fetch(SB_URL+"/functions/v1/push-send",{method:"POST",headers:h,body:JSON.stringify(Object.assign({company_id:co()},body))});var d=await r.json().catch(function(){return{}});if(!r.ok)return Object.assign({__error:d&&d.error||"HTTP "+r.status,__status:r.status},d||{});return d||{}}catch(e){return{__error:String(e&&e.message||e)}}}
  window.ig69Call=call;
  var V5=null,v5p=null;
  function v5(){if(V5!==null)return Promise.resolve(V5);if(v5p)return v5p;v5p=call({action:"caps"},true).then(function(d){V5=!!(d&&d.v>=5);v5p=null;return V5}).catch(function(){v5p=null;return false});return v5p}
  window.ig69V5=v5;window.ig69SetV5=function(b){V5=b};

  /* ---------- الجهاز ---------- */
  function supported(){try{return "serviceWorker" in navigator&&"PushManager" in window&&"Notification" in window}catch(e){return false}}
  function ios(){return /iPhone|iPad|iPod/i.test(navigator.userAgent||"")}
  function standalone(){try{return navigator.standalone===true||matchMedia("(display-mode: standalone)").matches}catch(e){return false}}
  async function curSub(){try{var reg=await navigator.serviceWorker.ready;return await reg.pushManager.getSubscription()}catch(e){return null}}
  async function subscribe(){var reg=await navigator.serviceWorker.ready;var pk=await igPushPublicKey();var sub=null;try{var old=await reg.pushManager.getSubscription();if(old){var same=false;try{var a=new Uint8Array(old.options.applicationServerKey),b=_urlB64ToU8(pk);same=a.length===b.length&&a.every(function(x,i){return x===b[i]})}catch(_){}if(same)sub=old;else await old.unsubscribe()}}catch(e){}
    if(!sub)sub=await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:_urlB64ToU8(pk)});return sub}
  var DEV={state:"?",kinds:[],sub:null,info:null};
  async function refreshDev(){DEV.sub=null;DEV.info=null;if(!supported()){DEV.state="unsupported";return DEV}
    var perm="default";try{perm=Notification.permission}catch(e){}
    if(perm==="denied"){DEV.state="denied";return DEV}
    var sub=await curSub();DEV.sub=sub;if(!sub){DEV.state="off";return DEV}
    var d=await call({action:"device",endpoint:sub.endpoint});DEV.info=d;
    if(d&&d.registered){DEV.state=d.is_active===false?"paused":"on";DEV.kinds=Array.isArray(d.kinds)?d.kinds:[]}else DEV.state="off";return DEV}
  async function enable(){if(!supported())return toast(ios()&&!standalone()?"على الآيفون: ضيف البرنامج للشاشة الرئيسية وافتحه منها الأول":"المتصفح ده مش بيدعم الإشعارات","err");
    var p=await Notification.requestPermission();if(p!=="granted"){toast("لازم تسمح بالإشعارات للبرنامج ده من إعدادات المتصفح","err");return render()}
    try{var sub=await subscribe();var raw=sub.toJSON();var ks=myKinds().map(function(x){return x.k});
      var d=await call({action:"register",endpoint:raw.endpoint,p256dh:raw.keys.p256dh,auth:raw.keys.auth,user_agent:navigator.userAgent.slice(0,255),kinds:ks});
      if(d.__error)throw new Error(d.__error);toast("تم تفعيل الإشعارات على الجهاز ده ✓","ok");try{audit("push_enable","تفعيل الإشعارات على جهاز")}catch(e){}}
    catch(e){toast("تعذر التفعيل: "+(e.message||e),"err")}await refreshDev();render()}
  async function disable(){if(!await askConfirm("إيقاف كل الإشعارات على الجهاز ده؟",{ok:"إيقاف",danger:true}))return;
    try{var sub=await curSub();if(sub){await call({action:"unregister",endpoint:sub.endpoint});try{await sub.unsubscribe()}catch(e){}}toast("اتوقفت الإشعارات على الجهاز ده","ok")}catch(e){toast("تعذر الإيقاف","err")}await refreshDev();render()}
  var saveT=null;
  function toggle(k,on){var set=new Set(DEV.kinds);if(on)set.add(k);else set.delete(k);DEV.kinds=[...set];render();clearTimeout(saveT);saveT=setTimeout(async function(){
    if(!DEV.sub)return;var d=await call({action:"prefs",endpoint:DEV.sub.endpoint,kinds:DEV.kinds});if(d.__error||!d.ok){toast("تعذر الحفظ، جرّب تاني","err");await refreshDev();render()}else{DEV.state="on";toast("اتحفظ ✓","ok");render()}},500)}
  async function test(){if(!DEV.sub)return;var d=await call({action:"test",endpoint:DEV.sub.endpoint});
    if(d&&d.sent>0)toast("اتبعت إشعار تجريبي — لو ماظهرش، شوف إعدادات الإشعارات في الموبايل","ok");else if(d&&d.vapid_mismatch)toast("مفتاح الإشعارات اتغيّر — اقفل الإشعارات وشغّلها تاني","err");else toast("ماوصلش: "+((d&&d.__error)||"الجهاز مش متسجل"),"err")}
  window.ig69Toggle=function(k,el){toggle(k,!!(el&&el.checked))};window.ig69Enable=enable;window.ig69Disable=disable;window.ig69Test=test;

  /* ---------- شاشة إعدادات الإشعارات على الجهاز ---------- */
  function css(){if(document.getElementById("ig69Css"))return;var s=document.createElement("style");s.id="ig69Css";s.textContent=[
    "#ig69Ov{position:fixed;inset:0;z-index:4000;background:rgba(10,26,53,.45);display:flex;align-items:center;justify-content:center;padding:16px}",
    "#ig69Ov .ig69-sh{background:#fff;border-radius:16px;width:min(460px,100%);max-height:88vh;overflow:auto;box-shadow:0 20px 60px rgba(0,0,0,.3);direction:rtl}",
    "#ig69Ov .ig69-h{display:flex;align-items:center;gap:10px;padding:14px 16px;border-bottom:1px solid #eef1f6;position:sticky;top:0;background:#fff;z-index:1}",
    "#ig69Ov .ig69-h b{flex:1;font-size:16px;color:#0a1a35}#ig69Ov .ig69-x{border:0;background:#f1f5f9;border-radius:50%;width:32px;height:32px;font-size:16px;cursor:pointer}",
    "#ig69Ov .ig69-b{padding:14px 16px 18px}",
    "#ig69Ov .ig69-st{display:flex;gap:10px;align-items:flex-start;padding:11px 12px;border-radius:12px;font-size:13px;line-height:1.7;margin-bottom:12px}",
    "#ig69Ov .ig69-st.on{background:#ecfdf5;color:#065f46}#ig69Ov .ig69-st.off{background:#f1f5f9;color:#334155}#ig69Ov .ig69-st.bad{background:#fef2f2;color:#991b1b}",
    "#ig69Ov .ig69-row{display:flex;align-items:center;gap:12px;padding:11px 2px;border-bottom:1px solid #f1f4f8}",
    "#ig69Ov .ig69-row:last-child{border-bottom:0}#ig69Ov .ig69-ic{font-size:20px;width:28px;text-align:center;flex:none}",
    "#ig69Ov .ig69-t{flex:1;min-width:0}#ig69Ov .ig69-t b{display:block;font-size:14px;color:#0a1a35}#ig69Ov .ig69-t small{display:block;font-size:12px;color:#64748b;line-height:1.5}",
    ".ig69-sw{position:relative;width:46px;height:26px;flex:none}.ig69-sw input{opacity:0;width:0;height:0;position:absolute}",
    ".ig69-sw span{position:absolute;inset:0;background:#cbd5e1;border-radius:26px;transition:.2s;cursor:pointer}",
    ".ig69-sw span:before{content:'';position:absolute;width:20px;height:20px;top:3px;right:3px;background:#fff;border-radius:50%;transition:.2s;box-shadow:0 1px 3px rgba(0,0,0,.25)}",
    ".ig69-sw input:checked+span{background:#16a34a}.ig69-sw input:checked+span:before{transform:translateX(-20px)}",
    ".ig69-sw input:disabled+span{opacity:.5;cursor:not-allowed}",
    "#ig69Ov .ig69-acts{display:flex;gap:8px;flex-wrap:wrap;margin-top:14px}#ig69Ov .ig69-acts .btn{flex:1 1 140px}",
    "#ig69Ov .ig69-note{font-size:11.5px;color:#64748b;line-height:1.7;margin-top:12px}",
    /* الجرس */
    ".topbar .ig-nb{position:relative;width:40px;height:40px;border-radius:12px;border:1px solid #e3e8f1;background:#fff;display:inline-flex;align-items:center;justify-content:center;cursor:pointer;flex:none;padding:0;color:#1f4e8c}",
    ".topbar .ig-nb:hover{background:#f6f8fc}.topbar .ig-nb svg{width:20px;height:20px}",
    ".topbar .ig-nb .ig-nb-n{position:absolute;top:-5px;left:-5px;min-width:19px;height:19px;padding:0 5px;border-radius:10px;background:#dc2626;color:#fff;font-size:11px;font-weight:800;line-height:19px;text-align:center;box-shadow:0 0 0 2px #fff}",
    ".topbar .ig-nb .ig-nb-n[hidden]{display:none}",
    "#ig69Np{position:fixed;z-index:3900;width:min(400px,calc(100vw - 16px));max-height:min(560px,78vh);background:#fff;border:1px solid #e3e8f1;border-radius:14px;box-shadow:0 18px 50px rgba(15,42,82,.22);display:flex;flex-direction:column;direction:rtl;overflow:hidden}",
    "#ig69Np .np-h{display:flex;align-items:center;gap:8px;padding:12px 14px;border-bottom:1px solid #eef1f6}#ig69Np .np-h b{flex:1;font-size:15px;color:#0a1a35}",
    "#ig69Np .np-h button{border:0;background:transparent;color:#1f4e8c;font-weight:700;font-size:12.5px;cursor:pointer;padding:6px 8px;border-radius:8px}#ig69Np .np-h button:hover{background:#f1f5f9}",
    "#ig69Np .np-l{overflow:auto;flex:1}",
    "#ig69Np .np-i{display:flex;gap:10px;padding:11px 14px;border-bottom:1px solid #f3f5f9;cursor:pointer;align-items:flex-start}#ig69Np .np-i:hover{background:#f8fafc}",
    "#ig69Np .np-i.un{background:#f3f8ff}#ig69Np .np-i .ic{font-size:20px;width:26px;text-align:center;flex:none;line-height:1.3}",
    "#ig69Np .np-i .m{flex:1;min-width:0}#ig69Np .np-i .t{font-size:13.5px;font-weight:800;color:#0a1a35;line-height:1.45}",
    "#ig69Np .np-i .b{font-size:12.5px;color:#334155;line-height:1.55;white-space:pre-line;overflow-wrap:anywhere}#ig69Np .np-i .a{font-size:11.5px;color:#64748b;margin-top:3px}",
    "#ig69Np .np-i .dot{width:9px;height:9px;border-radius:50%;background:#2563eb;flex:none;margin-top:6px}",
    "#ig69Np .np-e{padding:34px 16px;text-align:center;color:#64748b;font-size:13.5px}",
    "#ig69Np .np-f{padding:8px;text-align:center;border-top:1px solid #eef1f6}#ig69Np .np-f button{border:0;background:transparent;color:#1f4e8c;font-weight:700;cursor:pointer;padding:6px 10px}",
    "#ig69Bd{position:fixed;inset:0;z-index:3899;background:transparent}",
    "@media (max-width:820px){#ig69Bd{background:rgba(10,26,53,.35)}#ig69Np{left:0!important;right:0!important;top:auto!important;bottom:0!important;width:100%;max-height:82vh;border-radius:16px 16px 0 0;padding-bottom:env(safe-area-inset-bottom,0)}",
    "#ig69Ov{align-items:flex-end;padding:0}#ig69Ov .ig69-sh{width:100%;border-radius:16px 16px 0 0;max-height:90vh;padding-bottom:env(safe-area-inset-bottom,0)}",
    ".topbar .ig-nb{width:38px;height:38px}}"].join("\n");document.head.appendChild(s)}
  function stHtml(){var st=DEV.state;
    if(st==="unsupported")return'<div class="ig69-st bad">⚠ '+(ios()&&!standalone()?"على الآيفون: الإشعارات بتشتغل بس لما تضيف البرنامج للشاشة الرئيسية (مشاركة ← Add to Home Screen) وتفتحه من الأيقونة.":"المتصفح ده مش بيدعم الإشعارات. استخدم كروم.")+"</div>";
    if(st==="denied")return'<div class="ig69-st bad">⛔ الإشعارات مقفولة للبرنامج ده من المتصفح. افتح إعدادات الموقع (القفل جنب العنوان) ← الإشعارات ← سماح، وبعدين ارجع هنا.</div>';
    if(st==="on")return'<div class="ig69-st on">✅ الإشعارات شغالة على الجهاز ده. اختار الأنواع اللي عايزها توصلك.</div>';
    if(st==="paused")return'<div class="ig69-st bad">⚠ الجهاز ده كان بيفشل في استلام الإشعارات فاتوقف. دوس «تفعيل» تاني أو غيّر أي زرار.</div>';
    if(st==="?")return'<div class="ig69-st off">⏳ جاري الفحص…</div>';
    return'<div class="ig69-st off">🔕 الإشعارات مش متفعلة على الجهاز ده.</div>'}
  function render(){var ov=document.getElementById("ig69Ov");if(!ov)return;var b=ov.querySelector(".ig69-b");var on=DEV.state==="on"||DEV.state==="paused";var ks=myKinds();
    var rows=ks.map(function(x){var c=on&&DEV.kinds.indexOf(x.k)>=0;return'<div class="ig69-row"><div class="ig69-ic">'+x.ic+'</div><div class="ig69-t"><b>'+esc(x.t)+'</b><small>'+esc(x.d)+'</small></div><label class="ig69-sw"><input type="checkbox" '+(c?"checked ":"")+(on?"":"disabled ")+'onchange="ig69Toggle(\''+x.k+'\',this)" aria-label="'+esc(x.t)+'"><span></span></label></div>'}).join("");
    b.innerHTML=stHtml()+(ks.length?rows:'<div class="ig69-st off">مفيش أنواع إشعارات متاحة لصلاحياتك.</div>')
      +'<div class="ig69-acts">'+(on?'<button type="button" class="btn ghost" onclick="ig69Test()">📨 إشعار تجريبي</button><button type="button" class="btn ghost" onclick="ig69Disable()">🔕 إيقاف الكل على الجهاز ده</button>'+(DEV.state==="paused"?'<button type="button" class="btn" onclick="ig69Enable()">🔔 تفعيل تاني</button>':"")
        :(DEV.state==="off"||DEV.state==="denied"?'<button type="button" class="btn" onclick="ig69Enable()">🔔 تفعيل الإشعارات على الجهاز ده</button>':""))+'</div>'
      +'<div class="ig69-note">كل جهاز ليه اختياراته لوحده: الموبايل ممكن ياخد حاجات والكمبيوتر حاجات تانية. كل الإشعارات بتتسجل كمان في الجرس 🔔 فوق، حتى لو مقفولة على الجهاز.</div>'}
  window.igNkOpen=async function(){css();if(document.getElementById("ig69Ov"))return;var ok=await v5();if(!ok){try{if(typeof settingsShow==="function"&&adm()){go("settings")}}catch(e){}return toast("الإشعارات الجديدة محتاجة تحديث السيرفر الأول","warn")}
    var ov=document.createElement("div");ov.id="ig69Ov";ov.innerHTML='<div class="ig69-sh" role="dialog" aria-modal="true" aria-label="إعدادات الإشعارات"><div class="ig69-h"><b>🔔 الإشعارات على الجهاز ده</b><button type="button" class="ig69-x" aria-label="إغلاق" onclick="igNkClose()">✕</button></div><div class="ig69-b"></div></div>';
    ov.addEventListener("click",function(e){if(e.target===ov)igNkClose()});document.body.appendChild(ov);DEV.state="?";render();await refreshDev();render()};
  window.igNkClose=function(){var o=document.getElementById("ig69Ov");if(o)o.remove()};

  /* ---------- الجرس وقايمة الإشعارات ---------- */
  var NB={items:[],unread:0,lim:30,maxId:0,first:true,ok:null,more:false};
  function ago(t){var m=Math.max(0,Math.round((Date.now()-new Date(t).getTime())/6e4));if(m<1)return"دلوقتي";if(m<60)return"من "+m+" دقيقة";var h=Math.round(m/60);if(h<24)return"من "+h+" ساعة";var d=Math.round(h/24);if(d<8)return"من "+d+" يوم";try{return fmtDT(t)}catch(e){return String(t).slice(0,10)}}
  async function load(){if(!co()||typeof sb==="undefined"||!sb.from||!me())return;
    try{var r=await sb.from("app_notifications").select("id,kind,title,body,page,created_at,read_at").eq("company_id",co()).order("created_at",{ascending:false}).limit(NB.lim);
      if(r.error){NB.ok=false;bell();return}NB.ok=true;var L=r.data||[];
      var c=await sb.from("app_notifications").select("id",{count:"exact",head:true}).eq("company_id",co()).is("read_at",null);
      var un=c&&typeof c.count==="number"?c.count:L.filter(function(x){return!x.read_at}).length;
      var top=L.reduce(function(m,x){return Math.max(m,+x.id||0)},0);
      if(!NB.first&&top>NB.maxId){var fresh=L.filter(function(x){return +x.id>NB.maxId&&!x.read_at&&!apprDone(x)});if(fresh.length){try{toast("🔔 "+fresh[0].title+(fresh.length>1?" (+"+(fresh.length-1)+")":""),"ok")}catch(e){}try{igNotifTone()}catch(e){}}}
      NB.first=false;NB.maxId=Math.max(NB.maxId,top);NB.items=L;NB.unread=un;NB.more=L.length>=NB.lim;prune();bell();if(document.getElementById("ig69Np"))list()}catch(e){}}
  window.ig69Load=load;
  function bell(){var tb=document.querySelector("#app main .topbar")||document.querySelector(".topbar");if(!tb)return;var b=document.getElementById("igNbBtn");
    if(!NB.ok||!me()){if(b)b.style.display="none";return}css();
    if(!b){b=document.createElement("button");b.type="button";b.id="igNbBtn";b.className="ig-nb";b.setAttribute("aria-label","الإشعارات");b.title="الإشعارات";
      b.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 8a6 6 0 1 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/></svg><span class="ig-nb-n" hidden></span>';
      b.onclick=function(e){e.stopPropagation();if(document.getElementById("ig69Np"))closeP();else openP()};var u=tb.querySelector(".user");if(u)tb.insertBefore(b,u);else tb.appendChild(b)}
    b.style.display="";var n=b.querySelector(".ig-nb-n");n.hidden=!NB.unread;n.textContent=NB.unread>99?"99+":String(NB.unread);b.setAttribute("aria-label","الإشعارات"+(NB.unread?" ("+NB.unread+" جديد)":""))}
  function icon(k){return(KMAP[k]&&KMAP[k].ic)||"🔔"}
  function list(){var p=document.getElementById("ig69Np");if(!p)return;var l=p.querySelector(".np-l");prune();var VIS=NB.items.filter(function(x){return!apprDone(x)});
    if(!VIS.length){l.innerHTML='<div class="np-e">'+(NB.items.length?"✓ مفيش أوامر مستنية الاعتماد":"🔕 مفيش إشعارات لسه")+'</div>'}else l.innerHTML=VIS.map(function(x){var un=!x.read_at;
      return'<div class="np-i'+(un?" un":"")+'" role="button" tabindex="0" data-id="'+x.id+'"><div class="ic">'+icon(x.kind)+'</div><div class="m"><div class="t">'+esc(x.title)+'</div>'+(x.body?'<div class="b">'+esc(x.body)+'</div>':"")+'<div class="a">'+esc(ago(x.created_at))+'</div></div>'+(un?'<span class="dot" aria-label="جديد"></span>':"")+'</div>'}).join("");
    p.querySelector(".np-f").innerHTML=NB.more?'<button type="button" onclick="ig69More()">عرض الأقدم</button>':"";
    var ma=p.querySelector("[data-act=all]");if(ma)ma.style.visibility=NB.unread?"":"hidden";
    [].forEach.call(l.querySelectorAll(".np-i"),function(el){el.onclick=function(){openItem(+el.getAttribute("data-id"))};el.onkeydown=function(e){if(e.key==="Enter")openItem(+el.getAttribute("data-id"))}})}
  function place(){var p=document.getElementById("ig69Np"),b=document.getElementById("igNbBtn");if(!p||!b)return;if(matchMedia("(max-width:820px)").matches)return;var r=b.getBoundingClientRect();p.style.top=(r.bottom+8)+"px";var left=Math.max(8,Math.min(r.left,innerWidth-p.offsetWidth-8));p.style.left=left+"px"}
  function openP(){css();closeP();var bd=document.createElement("div");bd.id="ig69Bd";bd.onclick=closeP;document.body.appendChild(bd);
    var p=document.createElement("div");p.id="ig69Np";p.setAttribute("role","dialog");p.setAttribute("aria-label","الإشعارات");
    p.innerHTML='<div class="np-h"><b>الإشعارات</b><button type="button" data-act="all" onclick="ig69ReadAll()">✓ تعليم الكل كمقروء</button><button type="button" onclick="igNbClose();igNkOpen()" title="إعدادات الإشعارات على الجهاز ده" aria-label="إعدادات الإشعارات">⚙</button></div><div class="np-l"><div class="np-e">⏳</div></div><div class="np-f"></div>';
    document.body.appendChild(p);list();place();load()}
  function closeP(){["ig69Np","ig69Bd"].forEach(function(i){var e=document.getElementById(i);if(e)e.remove()})}
  window.igNbClose=closeP;window.igNbOpen=openP;
  window.ig69More=function(){NB.lim+=30;load()};
  async function markRead(ids){if(!ids.length)return;try{await sb.from("app_notifications").update({read_at:new Date().toISOString()}).in("id",ids)}catch(e){}}
  window.ig69ReadAll=async function(){var now=new Date().toISOString();try{await sb.from("app_notifications").update({read_at:now}).eq("company_id",co()).is("read_at",null)}catch(e){}NB.items.forEach(function(x){if(!x.read_at)x.read_at=now});NB.unread=0;bell();list()};
  async function openItem(id){var x=NB.items.find(function(i){return +i.id===id});if(!x)return;if(!x.read_at){x.read_at=new Date().toISOString();NB.unread=Math.max(0,NB.unread-1);bell();markRead([id])}closeP();if(x.page)openPage(x.page)}
  window.ig69OpenItem=openItem;

  /* ---------- فتح أمر البيع من الإشعار ---------- */
  /* ---------- إشعار «بانتظار الاعتماد» يفتح شاشة الاعتماد على الأمر نفسه (29/12) ----------
     - الضغط على الإشعار: شاشة «اعتماد أمر البيع» (أو «اعتماد إدارة الحسابات» لو المبيعات اعتمدت والحسابات لسه)
       مفتوحة على الأمر ده ومتعلّم عليه، وزرار «اعتماد» جنبه. فتح أمر البيع نفسه من رقمه جوه الشاشة.
     - الأمر اللي خلاص اتعتمد (أو اترفض أو اتمسح) بيتشال من قايمة الإشعارات ويتعلّم مقروء. */
  function soById(id){var L=[];try{L=state.saleOrders||[]}catch(e){}return L.find(function(x){return String(x.id)===String(id)})}
  function apprWhere(o){try{if(!o)return"";if(soApprCfg().enabled&&soApprStatus(o)==="pending")return"s";
    if(soApprAllows(o)&&!acctSkip()&&acctStatus(o)==="pending"&&acctCan())return"a"}catch(e){}return""}
  function ordersReady(){try{return typeof masterLoaded!=="undefined"?!!masterLoaded:(state.saleOrders||[]).length>0}catch(e){return false}}
  function apprDone(x){if(!x||x.kind!=="so_pending")return false;var pg=String(x.page||"");if(pg.indexOf("igso:")!==0)return false;
    if(!ordersReady())return false;var o=soById(pg.slice(5));return!o||!apprWhere(o)}
  /* اللي اتشال ومش مقروء: نعلّمه مقروء عشان العداد يبقى صح */
  function prune(){var ids=[];NB.items.forEach(function(x){if(!x.read_at&&apprDone(x)){x.read_at=new Date().toISOString();ids.push(+x.id)}});
    if(ids.length){NB.unread=Math.max(0,NB.unread-ids.length);markRead(ids)}return ids.length}
  function apprCss(){if(document.getElementById("igApprFocusCss"))return;var s=document.createElement("style");s.id="igApprFocusCss";
    s.textContent="#saBody tr.ig-appr-focus>td,#acctBody tr.ig-appr-focus>td{background:#fff6d6!important;border-top:2px solid #e0b43a;border-bottom:2px solid #e0b43a}"
      +"#saBody tr.ig-appr-focus>td:first-child,#acctBody tr.ig-appr-focus>td:first-child{border-right:4px solid #d4a017}"
      +"#saBody tr.ig-appr-focus,#acctBody tr.ig-appr-focus{animation:igApprPulse 1s ease 3}"
      +"@keyframes igApprPulse{0%,100%{box-shadow:0 0 0 0 rgba(212,160,23,0)}50%{box-shadow:0 0 0 4px rgba(212,160,23,.45)}}"
      +"article.order.ig-appr-focus,.ig68-card.ig-appr-focus{outline:3px solid #d4a017!important;outline-offset:2px;box-shadow:0 0 0 6px rgba(212,160,23,.22)!important;animation:igApprPulse 1s ease 3}"
      +"@media (max-width:820px){#saBody tr.ig-appr-focus,#acctBody tr.ig-appr-focus{outline:2px solid #d4a017;outline-offset:-2px;background:#fff6d6!important}}";
    document.head.appendChild(s)}
  function vis(el){return !!(el&&el.offsetParent!==null&&el.getClientRects().length)}
  function findEl(id,w){var c=[];
    if(w!=="a")try{[].forEach.call(document.querySelectorAll('article.order[data-id]'),function(x){if(x.getAttribute("data-id")===id)c.push(x)})}catch(e){}
    var fn=(w==="a"?"acctOpenOrder":"saOpenOrder")+"('"+id+"')",root=document.getElementById("content")||document;
    [].forEach.call(root.querySelectorAll("a[onclick]"),function(a){if(a.getAttribute("onclick").indexOf(fn)===0){var t=a.closest("tr,.ig68-card,article.order");if(t)c.push(t)}});
    for(var i=0;i<c.length;i++)if(vis(c[i]))return c[i];return null}
  function inView(el){var r=el.getBoundingClientRect(),h=window.innerHeight||document.documentElement.clientHeight;return r.top>=60&&r.bottom<=h-40}
  function markRow(id,w,n,t0){t0=t0||Date.now();var el=findEl(id,w);
    if(!el&&(n||0)===4){try{var q=document.getElementById("ig24q");if(q&&q.value){var c=document.querySelector('[data-clr]');if(c)c.click()}}catch(e){}}
    if(!el){if((n||0)<30)return setTimeout(function(){markRow(id,w,(n||0)+1,t0)},120);return}
    apprCss();[].forEach.call(document.querySelectorAll(".ig-appr-focus"),function(r){if(r!==el)r.classList.remove("ig-appr-focus")});
    var fresh=!el.classList.contains("ig-appr-focus");el.classList.add("ig-appr-focus");
    if(fresh&&!inView(el)){try{el.scrollIntoView({block:"center",behavior:fresh&&!n?"smooth":"auto"})}catch(e){el.scrollIntoView()}}
    /* الشاشة ممكن تترسم تاني بعد ما توصل (أرصدة، قايمة الطلبات) — نفضل ماسكين الأمر ثانيتين ونص */
    if(Date.now()-t0<2600)setTimeout(function(){markRow(id,w,(n||0)+1,t0)},450)}
  function apprFocus(id,w){var o=soById(id);
    try{if(w==="a"){acctF.appr="no";acctF.rej="no";acctF.cust="";acctF.from="";acctF.to="";acctShown=1e9}else{saF.st="pending";saF.mine=false;saF.cust="";saF.from="";saF.to="";saShown=1e9}}catch(e){}
    try{saReturnId=null;acctReturnId=null}catch(e){}
    try{go(w==="a"?"accountsApproval":"salesApproval")}catch(e){}
    markRow(String(id),w,0,0);
    try{toast("أمر البيع "+(o&&o.orderNo||"")+(o&&o.customer?" — "+o.customer:"")+(w==="a"?" بانتظار اعتماد الحسابات":" بانتظار اعتمادك"),"ok")}catch(e){}}
  window.igApprFocus=apprFocus;
  function openSo(id,tries){var o=soById(id);
    if(!o){if((tries||0)<8)return setTimeout(function(){openSo(id,(tries||0)+1)},1500);return toast("أمر البيع ده مش موجود أو اتمسح","err")}
    var w=apprWhere(o);
    try{if(w&&can(w==="a"?"accountsApproval":"salesApproval","view"))return apprFocus(o.id,w)}catch(e){}
    try{if(w==="s"&&soApprIsApprover(o)&&typeof saOpenOrder==="function"){saOpenOrder(id);return}}catch(e){}
    try{soLoad(id)}catch(e){try{go("saleOrderList")}catch(_){}}}
  /* نفس الكلام لقايمة «طلبات بانتظار اعتمادك» (الجرس العائم وجنب شاشة الاعتماد) */
  (function(){var g=window.saFloatGo;if(typeof g!=="function"||g.__igAppr)return;
    var w=function(kind,id){var o=soById(id),wh=apprWhere(o);
      if(o&&wh&&wh===(kind==="a"?"a":"s")&&can(wh==="a"?"accountsApproval":"salesApproval","view")){try{saMiniOpen=false;saFloatAutoClose=0;saFloatRender()}catch(e){}return apprFocus(o.id,wh)}
      return g.apply(this,arguments)};
    w.__igAppr=1;window.saFloatGo=w;try{(0,eval)("saFloatGo=window.saFloatGo")}catch(e){}})();
  function openPage(pg){pg=String(pg||"");if(pg.indexOf("igso:")===0)return openSo(pg.slice(5),0);try{go(pg)}catch(e){}}
  window.ig69OpenPage=openPage;
  (function wrapGo(){var g=window.go;if(typeof g!=="function"||g.__ig69)return;var w=function(page){if(typeof page==="string"&&page.indexOf("igso:")===0){openSo(page.slice(5),0);return}return g.apply(this,arguments)};w.__ig69=1;window.go=w;try{(0,eval)("go=window.go")}catch(e){}})();

  /* ---------- اللي التطبيق بيبعته ---------- */
  try{if(typeof IG_PUSH_APPR_TITLES==="object"&&IG_PUSH_APPR_TITLES)IG_PUSH_APPR_TITLES.saleOrder="🧾 أمر بيع بانتظار الاعتماد"}catch(e){}
  function wrapFn(name,make){var o=window[name];if(typeof o!=="function"||o.__ig69)return;var w=make(o);w.__ig69=1;window[name]=w;try{(0,eval)(name+"=window."+name)}catch(e){}}
  /* إشعار «بانتظار الاعتماد»: السيرفر v5 هو اللي بيبعته — التطبيق بيسجل التنبيه بس */
  wrapFn("igSoApprNotify",function(o){return async function(rec){if(await v5()){try{if(!rec||!rec.appr||rec.appr.status!=="pending")return;var label="أمر بيع "+(rec.orderNo||"")+" — "+(rec.customer||"");if(co())await sb.from("alert_events").insert({company_code:co(),rule_key:"approvals_pending",source_table:"sale_orders",source_id:String(rec.id),source_label:label,severity:"warn",title_ar:"أمر بيع بانتظار الاعتماد: "+(rec.orderNo||"")+(rec.customer?" — "+rec.customer:""),amount:null})}catch(e){}return}return o.apply(this,arguments)}});
  wrapFn("igPushSendApproval",function(o){return async function(rec,total,kind){kind=kind||"saleOrder";if(kind!=="saleOrder"&&await v5()){var t=(typeof IG_PUSH_APPR_TITLES==="object"&&IG_PUSH_APPR_TITLES[kind])||"طلب اعتماد جديد";var no=String(rec&&(rec.orderNo||rec.no||rec.ref)||"").trim(),cu=String(rec&&(rec.customer||rec.party||rec.name)||"").trim();
      var d=await call({kind:"appr_other",title:t.replace("جديد ","").replace("جديدة ",""),body:(no?"رقم "+no:"")+(cu?(no?" — ":"")+cu:""),ref_table:kind,ref_id:String(rec&&rec.id||"")});return d&&d.sent||0}
    if(kind==="saleOrder"&&await v5())return 0;return o.apply(this,arguments)}});
  wrapFn("igOpsPushNotifyApproved",function(o){return async function(){if(await v5())return 0;return o.apply(this,arguments)}});
  wrapFn("igOpsPushToggle",function(o){return async function(){if(await v5())return igNkOpen();return o.apply(this,arguments)}});

  /* ---------- زرار في الإعدادات وشاشة التشغيل ---------- */
  function hookUi(){var pa=document.getElementById("pushActions");if(pa&&!document.getElementById("ig69SetBtn")&&V5){var b=document.createElement("button");b.type="button";b.id="ig69SetBtn";b.className="btn";b.style.cssText="background:linear-gradient(135deg,#3b82f6,#60a5fa);color:#fff;font-weight:800";b.textContent="⚙ إعدادات الإشعارات على الجهاز ده";b.onclick=function(){igNkOpen()};pa.insertBefore(b,pa.firstChild);
      ["pushEnableBtn","pushDisableBtn","pushTestBtn"].forEach(function(i){var e=document.getElementById(i);if(e){e.style.setProperty("display","none","important")}})}
    var ob=document.getElementById("igOpsPushBtn");if(ob&&V5&&!ob.__ig69){ob.__ig69=1;ob.textContent="🔔 إعدادات الإشعارات";ob.title="اختار الإشعارات اللي توصل الجهاز ده"}}
  try{new MutationObserver(function(){if(V5)hookUi()}).observe(document.getElementById("content")||document.body,{childList:true,subtree:true})}catch(e){}

  /* ---------- التشغيل ---------- */
  var timer=null,booted=false;
  async function boot(){if(booted)return;if(!me()||!co()||typeof sb==="undefined")return;booted=true;var ok=await v5();if(!ok){booted=false;return}hookUi();load();
    timer=setInterval(function(){if(document.visibilityState==="visible")load()},45000);
    document.addEventListener("visibilitychange",function(){if(document.visibilityState==="visible")load()});
    window.addEventListener("focus",function(){load()})}
  window.ig69Boot=boot;
  setInterval(function(){if(!booted)boot();else{if(!document.getElementById("igNbBtn")&&NB.ok)bell();if(prune()){bell();if(document.getElementById("ig69Np"))list()}}},4000);
  window.addEventListener("resize",place);
  document.addEventListener("keydown",function(e){if(e.key==="Escape"){closeP();igNkClose()}});
})();

/* 70: شاشة أمر البيع — حفظ البنود بأمان (منع ضياع الأصناف زي أمر 0118)، رجوع الأصناف لو الحفظ اتقطع،
   منع اعتماد أمر من غير أصناف، السطور الفاضية ماتوقفش الحفظ، والطباعة بعد الحفظ مباشرة ماتقولش "فيه تعديلات لم تُحفظ". */
(function(){
  if(window.__ig70)return;window.__ig70=1;
  function wrapFn(name,make){var o=window[name];if(typeof o!=="function"||o.__ig70)return false;var w=make(o);w.__ig70=1;window[name]=w;try{(0,eval)(name+"=window."+name)}catch(e){}return true}
  function T(m,k){try{toast(m,k||"ok")}catch(e){}}
  function draft(){try{return typeof soDraft!=="undefined"?soDraft:null}catch(e){return null}}
  function loadedId(){try{return typeof soLoadedId!=="undefined"?soLoadedId:null}catch(e){return null}}
  function orders(){try{return state.saleOrders||[]}catch(e){return[]}}
  function empty(it){return!it||!(String(it.group||"").trim()||String(it.diameter||"").trim()||String(it.qty==null?"":it.qty).trim()||String(it.type||"").trim())}
  function realItems(o){return((o&&o.items)||[]).filter(function(it){return!empty(it)})}
  window.ig70RealItems=realItems;

  /* ---------- 1) السطور الفاضية ---------- */
  wrapFn("soValidate",function(o){return function(){var d=draft();if(!d||!Array.isArray(d.items))return o.apply(this,arguments);
    var keep=d.items.filter(function(it){return!empty(it)});if(!keep.length)return"من فضلك أضف صنفًا واحدًا على الأقل (اختار الصنف واكتب الكمية)";
    if(keep.length===d.items.length)return o.apply(this,arguments);
    var all=d.items;d.items=keep;try{return o.apply(this,arguments)}finally{d.items=all}}});

  /* ---------- 2) الحفظ: شيل السطور الفاضية + زامن المسودة مع اللي اتحفظ ---------- */
  var J_KEY=function(){var c="";try{c=CUR_CO||""}catch(e){}return"ig70SoJ:"+c};
  function jGet(){try{return JSON.parse(localStorage.getItem(J_KEY())||"{}")||{}}catch(e){return{}}}
  function jPut(m){try{if(Object.keys(m).length)localStorage.setItem(J_KEY(),JSON.stringify(m));else localStorage.removeItem(J_KEY())}catch(e){}}
  function jAdd(recs){var m=jGet(),ch=false;(recs||[]).forEach(function(r){if(!r||r.id==null)return;var it=realItems(r);if(!it.length)return;m[String(r.id)]={no:String(r.orderNo||""),items:JSON.parse(JSON.stringify(r.items)),at:Date.now()};ch=true});if(ch)jPut(m)}
  function jDrop(id){var m=jGet();if(m[String(id)]){delete m[String(id)];jPut(m)}}
  window.ig70Journal=jGet;

  wrapFn("soSave",function(o){return function(){var d=draft();
    if(d&&Array.isArray(d.items)&&d.items.length>1){var keep=d.items.filter(function(it){return!empty(it)});if(keep.length&&keep.length<d.items.length){d.items=keep;try{soRenderItems()}catch(e){}}}
    var before=null,id0=loadedId();try{var r0=orders().find(function(x){return String(x.id)===String(id0)});before=r0?r0.savedAt:null}catch(e){}
    var res=o.apply(this,arguments);
    try{var id=loadedId(),rec=id&&orders().find(function(x){return String(x.id)===String(id)});d=draft();
      if(rec&&d&&rec.savedAt&&rec.savedAt!==before&&String(d.id)===String(rec.id)){
        jAdd([rec]);
        Object.keys(rec).forEach(function(k){if(k==="terms"||k.charAt(0)==="_")return;d[k]=JSON.parse(JSON.stringify(rec[k]===undefined?null:rec[k]))});
        Object.keys(d).forEach(function(k){if(k==="terms"||k==="showPricing"||k.charAt(0)==="_")return;if(!(k in rec))delete d[k]});
        try{if(typeof igSoSnap==="function")igSoSnap(true)}catch(e){}
      }}catch(e){}
    return res}});

  /* ---------- 3) مقارنة الطباعة: تجاهل بيانات النظام (الاعتماد/التتبع/مين أنشأ/وقت الحفظ) ---------- */
  wrapFn("igSoPrintComparable",function(o){return function(rec){var c=JSON.parse(JSON.stringify(rec||{}));["appr","acct","tracking","createdBy","savedAt","updatedBy","_apprNotify"].forEach(function(k){delete c[k]});return o.call(this,c)}});

  /* ---------- 4) كتابة البنود بأمان على السيرفر ---------- */
  async function writeSo(){
    if(typeof docDiff!=="function"||typeof docSnaps==="undefined"||!docSnaps||!docSnaps.so||typeof packSO!=="function"||typeof igSoWriteHeads!=="function")return;
    try{if(!docsReady)return}catch(e){return}
    var d=docDiff("so");if(!d.up.length)return;
    jAdd(d.up.map(function(x){return x[0]}));
    for(var i=0;i<d.up.length;i+=50){
      var part=d.up.slice(i,i+50),heads=[],rows=[];
      part.forEach(function(x){var r=x[0],k=packSO(r);heads.push(k.row);rows.push({id:String(k.row.id),items:k.items,json:d.cur.get(String(r.id))})});
      window.igSyncStep="sale_orders (حفظ الرأس)";
      var h=await igSoWriteHeads(heads);if(h&&h.error)throw h.error;
      window.igSyncStep="sale_order_items (حفظ البنود)";
      var all=[];rows.forEach(function(x){all=all.concat(x.items)});
      for(var j=0;j<all.length;j+=500){var q=await sb.from("sale_order_items").upsert(all.slice(j,j+500),{onConflict:"sale_order_id,line_no"});if(q.error)throw q.error}
      for(var n=0;n<rows.length;n++){var x=rows[n];
        if(x.items.length){var q2=await sb.from("sale_order_items").delete().eq("sale_order_id",x.id).gt("line_no",x.items.length);if(q2.error)throw q2.error}
        if(x.json!==undefined)docSnaps.so.set(x.id,x.json);
        if(x.items.length)jDrop(x.id)}
    }
  }
  window.ig70WriteSo=writeSo;
  wrapFn("syncDocs",function(o){return async function(){await writeSo();return o.apply(this,arguments)}});

  /* الاعتماد السريع بيحفظ الرأس بس — لو فيه بنود لسه ماتحفظتش، سيبها تتحفظ في المزامنة الجاية */
  wrapFn("igSoPersistNow",function(o){return async function(){
    var pre=new Map();
    try{var d=docDiff("so");d.up.forEach(function(x){var r=x[0],id=String(r.id),s=docSnaps.so.get(id),si=[];try{si=s?(JSON.parse(s).items||[]):[]}catch(e){}if(JSON.stringify(r.items||[])!==JSON.stringify(si))pre.set(id,si)})}catch(e){}
    var ok=await o.apply(this,arguments);
    if(pre.size){try{orders().forEach(function(r){var id=String(r.id);if(!pre.has(id))return;docSnaps.so.set(id,JSON.stringify(Object.assign({},r,{items:pre.get(id)})))});scheduleSync()}catch(e){}}
    return ok}});

  /* ---------- 5) رجوع الأصناف لو الحفظ اتقطع (الموبايل قفل أو الجلسة خلصت) ---------- */
  function recover(){var m=jGet(),ids=Object.keys(m);if(!ids.length)return;
    try{if(!docsReady)return}catch(e){return}
    var list=orders();if(!list.length)return;var ch=false,names=[];
    ids.forEach(function(id){var e=m[id],r=list.find(function(x){return String(x.id)===id});
      if(!r){if(Date.now()-(e.at||0)>7*864e5){delete m[id];ch=true}return}
      if(realItems(r).length){delete m[id];ch=true;return}
      if(!e.items||!e.items.length){delete m[id];ch=true;return}
      r.items=JSON.parse(JSON.stringify(e.items));names.push(e.no||r.orderNo);
      var d=draft();if(d&&String(loadedId())===id&&!realItems(d).length){d.items=JSON.parse(JSON.stringify(e.items));try{soRenderItems();soUpdateTotal();soRenderPreview()}catch(x){}try{igSoSnap(true)}catch(x){}}
    });
    if(ch)jPut(m);
    if(names.length){try{saveState()}catch(e){}T("رجّعت أصناف أمر البيع "+names.join("، ")+" اللي ماكانتش اتحفظت على السيرفر، وجاري حفظها ✓","ok")}}
  window.ig70Recover=recover;
  setInterval(function(){try{recover()}catch(e){}},6000);

  /* ---------- 6) ماينفعش يتعتمد أمر من غير أصناف ---------- */
  function noItemsMsg(o){return"أمر البيع "+(o&&o.orderNo||"")+" مافيهوش أصناف — افتحه وضيف الأصناف واحفظه الأول، وبعدين اعتمده."}
  function findO(id){return orders().find(function(x){return String(x.id)===String(id)})}
  ["soApprove","saApproveOne"].forEach(function(nm){wrapFn(nm,function(o){return function(id){var r=findO(id);if(r&&!realItems(r).length){T(noItemsMsg(r),"err");return}return o.apply(this,arguments)}})});
  wrapFn("saBulkApprove",function(o){return function(){try{var bad=[];[...saSel].forEach(function(id){var r=findO(id);if(r&&!realItems(r).length){bad.push(r.orderNo);saSel.delete(id)}});
      if(bad.length){T("الأوامر دي مافيهاش أصناف ومش هتتعتمد: "+bad.join("، "),"err");if(!saSel.size){try{saRender()}catch(e){}return}}}catch(e){}
    return o.apply(this,arguments)}});

  /* ---------- 7) لما تفتح أمر من غير أصناف ---------- */
  wrapFn("soLoad",function(o){return function(id){var res=o.apply(this,arguments);
    try{var r=findO(id);if(r&&!realItems(r).length){setTimeout(function(){try{recover()}catch(e){}var d=draft();if(d&&String(loadedId())===String(id)&&!realItems(d).length)soStatus("⚠ الأمر ده متسجل من غير أصناف — ضيف الأصناف واحفظ الأمر قبل الاعتماد أو الطباعة.",true)},300)}}catch(e){}
    return res}});
})();

/* 71: أمر البيع على الموبايل + إشعار «معدل»
   - رسايل أمر البيع (أخطاء الحفظ والعرض والطباعة) كانت مستخبية على الموبايل، دلوقتي بتظهر كإشعار صغير.
   - زرار «المزيد» على الموبايل كان مستخبي بالـCSS، دلوقتي بيفتح قايمة من تحت.
   - «تحميل PDF» على الموبايل بينزّل ملف PDF على طول بدل نافذة الطباعة.
   - تعديل أمر بيع بانتظار الاعتماد بيتسجل في سجل الاعتماد (act: edit) عشان السيرفر يبعت إشعار «معدل». */
(function(){
  if(window.__ig71)return;window.__ig71=1;
  function wrapFn(name,make){var o=window[name];if(typeof o!=="function"||o.__ig71)return false;var w=make(o);w.__ig71=1;window[name]=w;try{(0,eval)(name+"=window."+name)}catch(e){}return true}
  function T(m,k){try{toast(m,k||"ok")}catch(e){}}
  function mob(){try{if(window.matchMedia&&window.matchMedia("(max-width: 820px)").matches)return true}catch(e){}return (window.innerWidth||1200)<=820}
  window.ig71IsMobile=mob;
  function draft(){try{return typeof soDraft!=="undefined"?soDraft:null}catch(e){return null}}
  function loadedId(){try{return typeof soLoadedId!=="undefined"?soLoadedId:null}catch(e){return null}}

  /* ---------- 1) رسايل أمر البيع تظهر على الموبايل ---------- */
  wrapFn("soStatus",function(o){return function(msg,isErr){var r=o.apply(this,arguments);
    try{if(msg&&mob()&&!document.getElementById("igViewer"))T(msg,isErr?"err":"ok")}catch(e){}return r}});

  /* ---------- 2) «المزيد» على الموبايل: قايمة من تحت ---------- */
  function css(){if(document.getElementById("ig71Css"))return;var st=document.createElement("style");st.id="ig71Css";
    st.textContent="#ig71Sheet{position:fixed;inset:0;z-index:2147483000;background:rgba(15,23,42,.45);display:flex;align-items:flex-end;justify-content:center;direction:rtl}"+
    "#ig71Sheet .ig71-p{background:#fff;width:100%;max-width:560px;max-height:78vh;overflow:auto;border-radius:16px 16px 0 0;padding:10px 12px calc(14px + env(safe-area-inset-bottom));box-shadow:0 -6px 24px rgba(0,0,0,.25);font-family:inherit}"+
    "#ig71Sheet .ig71-h{display:flex;align-items:center;justify-content:space-between;padding:4px 2px 8px;border-bottom:1px solid #e5e7eb;margin-bottom:6px;font-weight:800;font-size:14px;color:#0f2545}"+
    "#ig71Sheet .ig71-x{border:0;background:#f1f5f9;border-radius:8px;width:34px;height:34px;font-size:16px;cursor:pointer}"+
    "#ig71Sheet .ig71-i{display:flex;align-items:center;gap:8px;width:100%;text-align:start;border:0;border-bottom:1px solid #f1f5f9;background:none;padding:12px 6px;font-size:14px;font-weight:700;color:#1f2937;cursor:pointer;font-family:inherit}"+
    "#ig71Sheet .ig71-i:last-child{border-bottom:0}#ig71Sheet .ig71-i:active{background:#fdf6e3}";
    document.head.appendChild(st)}
  function closeSheet(){var x=document.getElementById("ig71Sheet");if(x)x.remove()}
  window.ig71CloseSheet=closeSheet;
  function openSheet(){var box=document.getElementById("soMoreBox");if(!box)return false;css();closeSheet();
    var seen={},items=[];Array.prototype.forEach.call(box.querySelectorAll("button"),function(b){var on=b.getAttribute("onclick")||"";var lb=(b.textContent||"").replace(/\s+/g," ").trim();if(!on||!lb||seen[on])return;seen[on]=1;items.push({b:b,lb:lb})});
    if(!items.length)return false;
    var ov=document.createElement("div");ov.id="ig71Sheet";var p=document.createElement("div");p.className="ig71-p";
    p.innerHTML='<div class="ig71-h"><span>خيارات أمر البيع</span><button type="button" class="ig71-x" aria-label="إغلاق">✕</button></div>';
    items.forEach(function(x){var it=document.createElement("button");it.type="button";it.className="ig71-i";it.textContent=x.lb;
      it.addEventListener("click",function(){closeSheet();try{x.b.click()}catch(e){console.error(e)}});p.appendChild(it)});
    ov.appendChild(p);ov.addEventListener("click",function(e){if(e.target===ov)closeSheet()});p.querySelector(".ig71-x").addEventListener("click",closeSheet);
    document.body.appendChild(ov);return true}
  window.ig71OpenSheet=openSheet;
  wrapFn("soMoreToggle",function(o){return function(){if(mob()&&openSheet())return;return o.apply(this,arguments)}});
  document.addEventListener("keydown",function(e){if(e.key==="Escape")closeSheet()});

  /* ---------- 3) تحميل PDF على الموبايل = ملف على طول ---------- */
  function dl(files,name){if(typeof window.igShareDownload==="function"){window.igShareDownload(files,name);return true}return false}
  async function getFile(key,build){var f=null;try{f=typeof window.igShareTake==="function"?window.igShareTake(key):null}catch(e){}
    if(f&&f.length)return f;T("جاري تجهيز ملف PDF…","ok");var res=await build();var arr=(Array.isArray(res)?res:[res]).filter(Boolean);
    if(arr.length&&typeof window.igSharePut==="function")try{window.igSharePut(key,arr)}catch(e){}return arr}
  wrapFn("soSaleDownloadPdf",function(o){return async function(ctx){
    if(!mob()||typeof soSaleShareKey!=="function"||typeof soSaleShareWarm!=="function"||typeof window.igShareDownload!=="function")return o.apply(this,arguments);
    if(ctx&&ctx.items)window.__soSaleCtx=JSON.parse(JSON.stringify(ctx));else if(!document.getElementById("igViewer")&&!window.__soSaleKeep)window.__soSaleCtx=null;
    var err=soSaleValidate();if(err){soStatus(err,true);T(err,"err");return}
    try{var name=igShareDocName("أمر-بيع",(soSaleWith(function(){return soDraft||{}})||{}).orderNo||"",(soSaleWith(function(){return soDraft||{}})||{}).customer||"")+".pdf";
      var key=soSaleShareKey();var files=await getFile(key,soSaleShareWarm);
      if(!files.length)throw new Error("الملف ماتجهزش");dl(files,name);T("تم تنزيل ملف PDF أمر البيع ✓","ok")}
    catch(e){console.error(e);T("تعذّر تجهيز ملف PDF: "+(e&&e.message||e),"err")}}});
  wrapFn("soDownloadPdf",function(o){return async function(){
    if(!mob()||typeof igSharePdfFileBuild!=="function"||typeof window.igShareDownload!=="function")return o.apply(this,arguments);
    try{if(typeof igSoPrintStateError==="function"){var pe=igSoPrintStateError();if(pe){soStatus(pe,true);T(pe,"err");return}}
      if(typeof igSoConfirmSavedForPrint==="function"&&!await igSoConfirmSavedForPrint())return;
      var err=typeof soValidate==="function"?soValidate():"";if(err){soStatus(err,true);T(err,"err");return}
      try{soRenderPreview()}catch(e){}var p=document.getElementById("soPaper");if(!p)throw new Error("لم يتم العثور على نموذج أمر الشراء");
      try{await igPrepPaper(p)}catch(e){}
      var d=draft()||{};var base=igShareDocName("أمر-شراء",d.orderNo||"",d.supplier||"");var inner=p.outerHTML;
      var key="ig71po|"+base+"|"+inner.length;var files=await getFile(key,function(){return igSharePdfFileBuild(inner,base+".pdf","أمر شراء "+String(d.orderNo||""),true)});
      if(!files.length)throw new Error("الملف ماتجهزش");dl(files,base+".pdf");T("تم تنزيل ملف PDF أمر الشراء ✓","ok")}
    catch(e){console.error(e);T("تعذّر تجهيز ملف PDF: "+(e&&e.message||e),"err")}}});

  /* ---------- 4) تعديل أمر بانتظار الاعتماد = إشعار «معدل» ---------- */
  function norm(v){if(v==null)return undefined;if(Array.isArray(v)){return v.map(norm)}
    if(typeof v==="object"){var o={};Object.keys(v).sort().forEach(function(k){if(k.charAt(0)==="_")return;var x=norm(v[k]);if(x!==undefined)o[k]=x});return Object.keys(o).length?o:undefined}
    var s=String(v).trim();if(s==="")return undefined;var n=Number(s);return isFinite(n)&&/^-?[\d.]+$/.test(s)?String(n):s}
  var SKIP=["appr","acct","tracking","createdBy","savedAt","updatedBy","updatedAt","updated_at","date","showPricing","terms","id"];
  function sig(r){var c={};Object.keys(r||{}).forEach(function(k){if(SKIP.indexOf(k)<0)c[k]=r[k]});
    if(Array.isArray(c.items)){c.items=c.items.filter(function(it){return window.ig70RealItems?window.ig70RealItems({items:[it]}).length:true}).map(function(it){var x=Object.assign({},it);delete x.id;return x})}
    return JSON.stringify(norm(c)||{})}
  window.ig71Sig=sig;
  wrapFn("soApprOnSave",function(o){return function(rec){
    var id=loadedId(),old=null;try{old=id?(state.saleOrders||[]).find(function(x){return x.id===id}):null}catch(e){}
    var before=old&&old.appr&&Array.isArray(old.appr.log)?old.appr.log.length:-1;
    var r=o.apply(this,arguments);
    try{if(old&&rec&&rec.appr&&rec.appr.status==="pending"&&(rec.appr.level||0)===0&&Array.isArray(rec.appr.log)&&rec.appr.log.length===before&&sig(old)!==sig(rec)){
      var u=null;try{u=curU()}catch(e){}
      rec.appr.log.push({act:"edit",by:u?u.no:"",name:u?u.name:"",at:(new Date).toISOString(),note:"تعديل — أُعيد إرساله للاعتماد"});
      rec._apprNotify=true}}catch(e){console.warn("[71] edit log",e)}
    return r}});
})();

/* ===== 73: monthly analysis reports (expenses / revenue / accounts):
   «ما قبله» is pulled from before the chosen range, one-line top bar like the trial balance,
   tighter filters, a colour per account level, and «من حساب ← إلى حساب» for the accounts analysis ===== */
(function(){
  if(window.__ig73)return;window.__ig73=1;
  function p2(n){return(n<10?"0":"")+n}
  window.glXPrevDay=function(iso){var d=new Date(Date.UTC(+iso.slice(0,4),+iso.slice(5,7)-1,+iso.slice(8,10)));d.setUTCDate(d.getUTCDate()-1);return d.getUTCFullYear()+"-"+p2(d.getUTCMonth()+1)+"-"+p2(d.getUTCDate())};
  window.glXAddMonths=function(iso,n){var y=+iso.slice(0,4),m=+iso.slice(5,7)-1+n;y+=Math.floor(m/12);m=((m%12)+12)%12;return y+"-"+p2(m+1)+"-01"};
  function cmp(a,b){return String(a||"").localeCompare(String(b||""),"en",{numeric:true})}
  window.glXAccList=function(){try{return(glState.accounts||[]).filter(function(a){return a.is_active!==false}).slice().sort(function(x,y){return cmp(x.account_code,y.account_code)}).map(function(a){return{code:String(a.account_code||""),name:String(a.account_name||"")}})}catch(e){return[]}};
  function accSum(f){var r=f.accFrom||f.accTo?" · "+(f.accFrom||f.accTo)+(f.accTo&&f.accTo!==f.accFrom?" ← "+f.accTo:""):"";return glAcDmy(f.from)+" ← "+glAcDmy(f.to)+r}
  window.glXAccPicked=function(side,code){var f=glAccState();if(side==="From")f.accFrom=code;else f.accTo=code;["glAccSum","glXBarSum_acc"].forEach(function(id){var el=document.getElementById(id);if(el){el.textContent=accSum(f);el.title=el.textContent}})};
  /* roots of the range: accounts whose code is between «من» and «إلى» and that have no ancestor inside the range
     (each one brings its whole subtree). «إلى» empty = the same account as «من». Old saved multi-selections still work. */
  window.glXAccRoots=function(f,acc){
    if(!f.accFrom&&!f.accTo)return(f.accIds||[]).map(function(id){return acc[id]}).filter(Boolean);
    var lo=f.accFrom||f.accTo,hi=f.accTo||f.accFrom;if(cmp(lo,hi)>0){var t=lo;lo=hi;hi=t}
    var ins=(glState.accounts||[]).filter(function(a){return a.is_active!==false&&cmp(a.account_code,lo)>=0&&cmp(a.account_code,hi)<=0});
    var set=new Set(ins.map(function(a){return String(a.id)}));
    return ins.filter(function(a){var c=a.parent_id?acc[a.parent_id]:null,g=0;while(c&&g++<15){if(set.has(String(c.id)))return false;c=c.parent_id?acc[c.parent_id]:null}return true}).sort(function(x,y){return cmp(x.account_code,y.account_code)})};

  /* one colour per level, used on screen and in print/PDF */
  var LV=[["#0f2a52","#c9daf0","#0b2447",800],["#2f6bb0","#d7e6f7","#12345f",800],["#2e9e6a","#d4efe0","#0f4a2a",700],["#c9971c","#f6e8bd","#5b4106",700],["#8b5cf6","#e5dbfa","#4c1d95",700],["#94a3b8","#e6eaf0","#1f2937",600]];
  var css="";LV.forEach(function(c,i){var sel="html body tbody tr.glx-d"+(i+1)+".glx-d"+(i+1),par=sel+".glx-par",leaf=sel+":not(.glx-par)";
    css+=par+" td:not(#_){background:"+c[1]+"!important;border-bottom-color:#c3cfdf!important;color:"+c[2]+"!important;font-weight:"+c[3]+"!important}"+par+" td.cl:not(#_){background:"+c[1]+"!important;filter:brightness(.95)}"+
      leaf+" td:not(#_){background:#fff!important;border-bottom-color:#e3e9f1!important}"+leaf+" td.nm:not(#_),"+leaf+" td.c:not(#_){color:#1f2937!important;font-weight:600!important}"+leaf+" td.cl:not(#_){background:#f3f6fa!important}"+
      sel+" td.c:not(#_){box-shadow:inset -4px 0 0 "+c[0]+"}"});
  css+="html body tbody tr:nth-child(even)[class*=glx-d]:not(.glx-par) td:not(.cl):not(#_){background:#fafbfd!important}";
  css+="html body tbody tr.glx-par td.m:not(#_){font-weight:800}html body tbody tr[class*=glx-d] td.m.z:not(#_){color:#a3afbf!important}html body tbody tr[class*=glx-d] td.up:not(#_){color:#b42318!important}html body tbody tr[class*=glx-d] td.dn:not(#_){color:#176b3a!important}";
  css+=".glx-legend{display:flex;gap:6px;align-items:center;flex-wrap:wrap;padding:3px 10px 5px;font-size:10.5px;font-weight:700;color:#475569}.glx-legend i{display:inline-flex;align-items:center;gap:4px;font-style:normal}.glx-legend i b{width:12px;height:12px;border-radius:3px;display:inline-block;border:1px solid rgba(0,0,0,.15)}";
  window.GLX_LV_CSS=css;
  function legend(){return'<div class="glx-legend">ألوان الحسابات الأب حسب المستوى: '+LV.map(function(c,i){return'<i><b style="background:'+c[1]+';box-shadow:inset -3px 0 0 '+c[0]+'"></b>'+(i+1)+'</i>'}).join("")+'</div>'}
  try{var st=document.createElement("style");st.id="glxLvCss";st.textContent=css;(document.head||document.documentElement).appendChild(st)}catch(e){}

  var K={exp:{render:"glRenderRptExp",body:"glExpBody",card:"glExpFilterCard",ttl:"💸 تحليل المصروفات الشهري",run:"glExpRun",reset:"glExpReset",st:"glExpState"},
         rev:{render:"glRenderRptRev",body:"glRevBody",card:"glRevFilterCard",ttl:"💰 تحليل الإيرادات الشهري",run:"glRevRun",reset:"glRevReset",st:"glRevState"},
         acc:{render:"glRenderRptAcc",body:"glAccBody",card:"glAccFilterCard",ttl:"🔎 تحليل الحسابات الشهري",run:"glAccRun",reset:"glAccReset",st:"glAccState"},
         ccx:{render:"glRenderRptCcx",body:"glCcxSecHtml",card:"glCcxFilterCard",ttl:"🏷 تحليل المصروفات والإيرادات على مراكز التكلفة",run:"glCcxRun",reset:"glCcxReset",st:"glCcxState"}};
  function wrapFn(name,make){var o=window[name];if(typeof o!=="function"||o.__ig73)return false;var w=make(o);w.__ig73=1;window[name]=w;try{(0,eval)(name+"=window."+name)}catch(e){}return true}
  window.glXBarToggle=function(k){try{glRptToggle(k);var f=glRptStOf(k);var b=document.getElementById("glXBarCr_"+k);if(b)b.textContent=f._collapsed?"▲":"▼"}catch(e){}};
  function yearSel(){try{return(glState.years||[]).length?'<select class="gl-year-sel tbh-year" onchange="glSwitchYear(this.value)" title="اختيار السنة المالية"><option value="">كل السنوات</option>'+(glState.years||[]).slice().sort(function(a,b){return String(b.start_date||"").localeCompare(String(a.start_date||""))}).map(function(y){return'<option value="'+y.id+'" '+(glActiveYearId===y.id?"selected":"")+'>'+glEsc(y.year_code)+" "+(y.status==="closed"?"(مغلقة)":"")+'</option>'}).join("")+'</select>':""}catch(e){return""}}
  function bar(k){var c=K[k],f=window[c.st]();var sum=k==="acc"?accSum(f):glAcDmy(f.from)+" ← "+glAcDmy(f.to);var seg=function(d,cls,lb){return'<button type="button" class="'+cls+" "+(f.dest===d?"active":"")+'" onclick="glRptSetDest(\''+k+'\',\''+d+'\',this)">'+lb+'</button>'};
    return'<div class="tbh-bar no-print glx-bar" id="glXBar_'+k+'"><div class="tbh-r"><span class="tbh-ttl">'+c.ttl+'</span><span class="gltb-badge tbh-chip" id="glXBarSum_'+k+'" title="'+glEsc(sum)+'">'+glEsc(sum)+'</span><button type="button" class="tbh-cr" id="glXBarCr_'+k+'" onclick="glXBarToggle(\''+k+'\')" title="طي/فتح الفلاتر" aria-label="طي/فتح الفلاتر">'+(f._collapsed?"▲":"▼")+'</button></div><div class="tbh-m">'+yearSel()+'</div><div class="tbh-l"><button type="button" class="btn ghost sm" onclick="glGoHome()" title="الرجوع للحسابات العامة"><span class="lbl-full">← الرجوع للحسابات العامة</span><span class="lbl-short" aria-hidden="true">←</span></button><button type="button" class="gl-refresh-btn" onclick="glLoad(true)" title="تحديث البيانات" aria-label="تحديث"><span class="ri">↻</span></button><div class="gltb-seg" role="radiogroup" aria-label="جهة التقرير" title="جهة التقرير">'+seg("print","","🖨 طباعة")+seg("excel","tbf-xl","📊 Excel")+seg("preview","tbf-vw",'<span class="lbl-full">👁 عرض</span><span class="lbl-short">👁</span>')+'</div><button type="button" class="gltb-exec" onclick="'+c.run+'()"><span class="lbl-full">▶ تنفيذ التقرير</span><span class="lbl-short">▶ تنفيذ</span></button><button type="button" class="btn tbh-reset" onclick="'+c.reset+'()"><span class="lbl-full">↺ افتراضى</span><span class="lbl-short">↺</span></button></div></div>'}
  function barCss(k){var id="#"+K[k].card;
    return'<style id="glxBarCss_'+k+'">.gl-head-card:has(~ .gl-screen-wrap '+id+'){display:none!important}'+id+' .gltb-card-hd,'+id+' .tbf-actrow,'+id+' .tbf-sec{display:none!important}'+
      id+'.tbf{margin-top:0!important}'+id+' .gltb-card-body{padding:8px 12px 6px!important}'+id+' .gltb-line{gap:6px 12px!important;margin:0 0 6px!important;align-items:end!important}'+
      id+' .gltb-fld>span{font-size:11.5px!important;margin:0 0 2px!important;line-height:1.3!important}'+id+' .gltb-fld .input,'+id+' .igap-code{height:34px!important;min-height:34px!important;padding:4px 10px!important;font-size:13px!important}'+
      id+' .tbf-cur{height:34px!important;min-height:34px!important;padding:4px 10px!important;display:flex;align-items:center}'+id+' .tbf-chks{min-height:0!important;padding:2px 0!important}'+
      id+' .glx-accrange{display:grid!important;grid-column:1/-1!important;grid-template-columns:minmax(0,1fr) minmax(0,1fr) minmax(0,1.2fr)!important;gap:8px 12px!important;align-items:end!important;width:100%!important;min-width:0!important}'+id+' .glx-accrange>.gltb-fld{min-width:0!important}'+id+' .igap-row{display:grid!important;grid-template-columns:minmax(0,1fr) 30px 26px!important;gap:0!important;align-items:center;height:36px!important;border:1.5px solid #DCC27A;border-radius:10px;background:#fff;overflow:hidden;box-shadow:0 1px 3px rgba(201,162,39,.22)}'+id+' .igap-row:focus-within{border-color:#C9A227;box-shadow:0 0 0 3px rgba(201,162,39,.22)}'+id+' .igap.warn .igap-row{border-color:#f0a6a0;background:#fff8f7}'+id+' .igap-row .igap-code{height:33px!important;min-height:33px!important;border:0!important;border-radius:0!important;background:transparent!important;box-shadow:none!important;padding:0 10px!important;color:#0A1931;font-weight:700;width:100%!important;min-width:0!important}'+id+' .igap-row .igap-btn,'+id+' .igap-row .igap-clear{height:33px!important;min-height:0!important;width:auto!important;min-width:0!important;border:0!important;border-radius:0!important;background:transparent!important;box-shadow:none!important;padding:0!important;margin:0!important}'+id+' .igap-row .igap-clear{color:#9aa3af!important;font-size:11px!important}'+id+' .glx-hint small{display:flex;align-items:center;height:34px;color:#64748b;font-size:11.5px;font-weight:700;white-space:nowrap}'+
      '.glx-bar .gltb-seg{display:inline-flex;gap:0}.glx-bar .gltb-seg button{border-radius:0!important}.glx-bar .gltb-seg button:first-child{border-radius:0 8px 8px 0!important}.glx-bar .gltb-seg button:last-child{border-radius:8px 0 0 8px!important}'+
      '@media(max-width:820px){'+id+' .glx-accrange{grid-template-columns:1fr!important}}</style>'}
  Object.keys(K).forEach(function(k){var c=K[k];
    wrapFn(c.render,function(o){return function(){var r=o.apply(this,arguments);try{var i=r.indexOf('<div class="gltb-card tbf');if(i>=0)r=r.slice(0,i)+barCss(k)+bar(k)+r.slice(i)}catch(e){console.warn("[73] bar",e)}return r}});
    wrapFn(c.body,function(o){return function(d,opt){var r=o.apply(this,arguments);try{if(typeof r==="string"&&r.indexOf("glx-d")>=0){var j=r.indexOf("<table>");if(j>=0)r=r.slice(0,j)+legend()+r.slice(j)}}catch(e){}return r}})});
  /* the old print-time CSS doesn't know the legend: keep it small in print too */
  window.GLX_LV_CSS+=".glx-legend{padding:2px 8px 3px;font-size:9px}";
})();

