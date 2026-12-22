(function(){
"use strict";
if(window.__ent21)return;window.__ent21=1;
function E(s){try{return wE(s)}catch(e){return String(s==null?"":s).replace(/[&<>"']/g,function(m){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[m]})}}
function N(n){return (Number(n)||0).toLocaleString("en-US",{minimumFractionDigits:2,maximumFractionDigits:2})}
function D(v){var s=String(v||"").slice(0,10);var m=/^(\d{4})-(\d{2})-(\d{2})$/.exec(s);return m?m[3]+"/"+m[2]+"/"+m[1]:(s||"—")}
function T(m,k){try{wToast(m,k)}catch(e){}}
function rebind(n){try{(0,eval)(n+"=window."+n)}catch(e){}}
/* ===== حالة الترحيل ===== */
function posted(t){if(!t||t.status==="cancelled")return false;var s=String(t.status||"");if(s==="posted")return true;if(!s)return true;/* الحركات القديمة */return !!t.gl_entry_id&&s!=="draft"}
window.wTxPosted=posted;
function stTag(t){if(t.status==="cancelled")return'<span class="wp-tag ent21-cx">ملغي</span>';return posted(t)?'<span class="wp-tag ent21-po">✔ مرحّل</span>':'<span class="wp-tag ent21-np">غير مرحّل</span>'}
function txOf(id){try{return W.txns.find(function(x){return String(x.id)===String(id)})}catch(e){return null}}
function patchTxView(){var f=window.wipTxnsView;if(typeof f!=="function")return false;if(f.__ent21)return true;
 var g=function(){var h=String(f.apply(this,arguments));try{
   var tp=document.createElement("template");tp.innerHTML=h;var tb=tp.content.getElementById("wpTxTable");if(!tb)return h;
   var hr=tb.querySelector("thead tr");if(hr&&!hr.querySelector(".ent21-th")){var ths=hr.children,th=document.createElement("th");th.className="ent21-th";th.textContent="الحالة";hr.insertBefore(th,ths[ths.length-2]||null)}
   [].forEach.call(tb.querySelectorAll("tbody tr"),function(tr){var a=tr.querySelector("a[onclick^=\"wipTxnOpen(\"]");if(!a){var e=tr.querySelector("td[colspan]");if(e)e.setAttribute("colspan",String((+e.getAttribute("colspan")||9)+1));return}
     var m=/wipTxnOpen\('([^']+)'\)/.exec(a.getAttribute("onclick")||"");var t=m&&txOf(m[1]);if(!t)return;var tds=tr.children,td=document.createElement("td");td.className="ent21-st";td.innerHTML=stTag(t);tr.insertBefore(td,tds[tds.length-2]||null);
     if(posted(t)){var rb=tr.querySelector("button[onclick^=\"wipTxnReroute(\"]");if(rb){var sp=document.createElement("span");sp.className="ent21-lock";sp.title="الحركة مرحّلة — مقفولة للتعديل";sp.textContent="🔒 مقفولة ";rb.parentNode.replaceChild(sp,rb)}}});
   var ft=tb.querySelector("tfoot tr td:last-child");if(ft&&ft.getAttribute("colspan")==="2")ft.setAttribute("colspan","3");
   var sub=tp.content.querySelector(".wp-head .sub");if(sub)sub.textContent="كل حركة مربوطة بقيدها. الحركة المرحّلة مقفولة للتعديل — لو محتاج تغيّرها الغيها واعملها من جديد. الحركات اللي جاية من قيود سابقة بتتلغي من القيد نفسه.";
   return tp.innerHTML}catch(e){console.warn("ent21",e);return h}};
 g.__ent21=1;g.__wtx21=f.__wtx21;window.wipTxnsView=g;rebind("wipTxnsView");return true}
function patchReroute(){var f=window.wipTxnReroute;if(typeof f!=="function")return false;if(f.__ent21)return true;
 var g=function(id){var t=txOf(id);if(t&&posted(t)){T("الحركة "+(t.txn_no||"")+" مرحّلة — مش ممكن تعديلها. لو محتاج تغيّرها الغيها واعملها من جديد","err");return}return f.apply(this,arguments)};
 g.__ent21=1;window.wipTxnReroute=g;rebind("wipTxnReroute");return true}
function patchOpen(){var f=window.wipTxnOpen;if(typeof f!=="function")return false;if(f.__ent21)return true;
 var g=async function(id){var r=await f.apply(this,arguments);try{var t=txOf(id),m=document.getElementById("wpModal");if(t&&m){
   [].forEach.call(m.querySelectorAll(".wp-f"),function(x){var s=x.querySelector("span");if(s&&s.textContent.trim()==="الحالة"){var b=x.querySelector("b");if(b)b.innerHTML=stTag(t)}});
   if(posted(t)){var rb=m.querySelector(".mf button[onclick^=\"wipTxnReroute(\"]");if(rb)rb.remove();var mb=m.querySelector(".mb");if(mb&&!mb.querySelector(".ent21-note")){var n=document.createElement("div");n.className="ent21-note";n.style.cssText="margin-top:10px;font-size:12px;color:#64748b";n.textContent="🔒 الحركة مرحّلة — مقفولة للتعديل.";mb.appendChild(n)}}}}catch(e){}return r};
 g.__ent21=1;window.wipTxnOpen=g;rebind("wipTxnOpen");return true}
/* ===== عرض القيد ===== */
var LAST=null;
function stripCC(s){return String(s||"").replace(/\s*—\s*\[مركز:[^\]]*\]\s*$/,"").replace(/^\[مركز:[^\]]*\]\s*$/,"").trim()}
function lineRows(L){return L.map(function(x){var a=null,cc=null,pp=null,it=null,linked=null;try{a=wAcc(x.account_id)}catch(e){}try{cc=wCC(x.cost_center_id)}catch(e){}try{pp=wProj(x.project_id)}catch(e){}try{it=wItem(x.cost_item_id)}catch(e){}
  try{linked=W.txns.find(function(t){return String(t.gl_line_id)===String(x.id)&&wLive(t)})}catch(e){}
  if(linked){pp=pp||wProj(linked.project_id);it=it||wItem(linked.cost_item_id)}
  var ic="";try{ic=it?wCF(it.code):""}catch(e){ic=it?it.code:""}
  return {no:x.line_no||"",ac:a?a.account_code:"",an:a?a.account_name:"",bay:stripCC(x.description),dr:Number(x.debit)||0,cr:Number(x.credit)||0,cc:cc?cc.center_code:"",cn:cc?cc.center_name:"",pj:pp?((pp.code||pp.no||"")+(pp.name?" — "+pp.name:"")):"",ic:ic,iname:it?it.name:"",linked:!!linked}})}
window.wipEntryOpen=async function(entryId){
 var res;try{res=await Promise.all([sb.from("gl_entries").select("*").eq("id",entryId).maybeSingle(),sb.from("gl_entry_lines").select("*").eq("entry_id",entryId).order("line_no")])}catch(e){return T("تعذّر فتح القيد: "+(e&&e.message||e),"err")}
 var e=res[0],l=res[1];if(e.error||!e.data)return T("تعذّر فتح القيد: "+(e.error&&e.error.message||"غير موجود"),"err");
 var En=e.data,R=lineRows(l.data||[]);var td=R.reduce(function(a,x){return a+x.dr},0),tc=R.reduce(function(a,x){return a+x.cr},0);
 var j=null;try{j=W.journals.find(function(x){return x.id===En.journal_id})}catch(_){}
 LAST={E:En,R:R,j:j,td:td,tc:tc};
 var pst=En.status==="posted";
 var body='<div class="wp-kpis"><div class="wp-kpi"><div class="l">التاريخ</div><div class="v" style="font-size:15px">'+D(En.entry_date)+'</div></div><div class="wp-kpi"><div class="l">اليومية</div><div class="v" style="font-size:15px">'+E(j?j.journal_code+(j.journal_name?" — "+j.journal_name:""):"")+'</div></div><div class="wp-kpi" style="--k:'+(pst?"#1f7a4c":"#b8871a")+'"><div class="l">الحالة</div><div class="v" style="font-size:15px">'+(pst?"مرحّل":E(En.status==="draft"?"غير مرحّل":En.status))+'</div></div></div>'+
  (En.description?'<div class="ent21-desc">'+E(En.description)+'</div>':'')+
  '<div class="wp-tw"><table class="wp-t ent21-t"><thead><tr><th>#</th><th>رقم الحساب</th><th>اسم الحساب</th><th>البيان</th><th class="n">مدين</th><th class="n">دائن</th><th>كود مركز التكلفة</th><th>اسم مركز التكلفة</th><th>المشروع</th><th>كود البند</th><th>اسم البند</th></tr></thead><tbody>'+
  R.map(function(x){return '<tr'+(x.linked?' style="background:#f3f8fd"':'')+'><td>'+E(x.no)+'</td><td class="cd">'+E(x.ac)+'</td><td class="nm">'+E(x.an)+'</td><td class="bay">'+E(x.bay)+'</td><td class="n">'+(x.dr?N(x.dr):"")+'</td><td class="n">'+(x.cr?N(x.cr):"")+'</td><td class="cd">'+E(x.cc)+'</td><td class="nm">'+E(x.cn)+'</td><td class="nm">'+E(x.pj)+'</td><td class="cd">'+E(x.ic)+'</td><td class="nm">'+E(x.iname)+'</td></tr>'}).join("")+
  '</tbody><tfoot><tr><td colspan="4">الإجمالي</td><td class="n">'+N(td)+'</td><td class="n">'+N(tc)+'</td><td colspan="5"></td></tr></tfoot></table></div>';
 var foot='<button class="wp-btn ghost" onclick="wCloseModal()">إغلاق</button><button class="wp-btn ghost ent21-print gz-keep-text" onclick="wEntryPrint21()">🖨 طباعة</button>'+(typeof glViewEntry==="function"?'<button class="wp-btn pri" onclick="wEntryGoGl21(\''+E(En.id)+'\')">فتح في المحاسبة العامة</button>':'');
 var b=wModal("🧾 قيد رقم "+E(En.entry_no),body,foot,true);try{b.querySelector(".wp-modal").classList.add("ent21")}catch(_){}
 return b};
rebind("wipEntryOpen");
window.wEntry21Html=function(){if(!LAST)return"";var En=LAST.E,R=LAST.R,j=LAST.j;
 var head='<tr><th>#</th><th>رقم الحساب</th><th>اسم الحساب</th><th>البيان</th><th>مدين</th><th>دائن</th><th>كود م. التكلفة</th><th>اسم مركز التكلفة</th><th>المشروع</th><th>كود البند</th><th>اسم البند</th></tr>';
 var body=R.map(function(x){return '<tr><td>'+E(x.no)+'</td><td class="n" style="white-space:nowrap">'+E(x.ac)+'</td><td style="text-align:right">'+E(x.an)+'</td><td style="text-align:right;white-space:normal;min-width:150px">'+E(x.bay)+'</td><td class="n c-bal">'+(x.dr?N(x.dr):"")+'</td><td class="n c-bal">'+(x.cr?N(x.cr):"")+'</td><td class="n" style="white-space:nowrap">'+E(x.cc)+'</td><td style="text-align:right">'+E(x.cn)+'</td><td style="text-align:right">'+E(x.pj)+'</td><td class="n" style="white-space:nowrap">'+E(x.ic)+'</td><td style="text-align:right">'+E(x.iname)+'</td></tr>'}).join("");
 var foot='<tr><td colspan="4" style="text-align:right">الإجمالي</td><td class="n" style="direction:ltr">'+N(LAST.td)+'</td><td class="n" style="direction:ltr">'+N(LAST.tc)+'</td><td colspan="5"></td></tr>';
 var pst=En.status==="posted";
 var filters=["التاريخ: "+D(En.entry_date),"اليومية: "+(j?j.journal_code+(j.journal_name?" — "+j.journal_name:""):"—"),"الحالة: "+(pst?"مرحّل":"غير مرحّل")];
 var kpis=[{lbl:"رقم القيد",val:String(En.entry_no||""),color:"#0f2a52"},{lbl:"إجمالي المدين",val:N(LAST.td),color:"#c99724"},{lbl:"إجمالي الدائن",val:N(LAST.tc),color:"#c99724"},{lbl:"عدد السطور",val:String(R.length),color:"#64748b"}];
 var master=En.description?'<div class="rprt-master"><span class="lbl">البيان</span><span class="name">'+E(En.description)+'</span></div>':'';
 var sig='<div style="display:flex;gap:18px;margin-top:26px;font-size:12px;font-weight:800;color:#0f2a52"><div style="flex:1;border-top:1px solid #94a3b8;padding-top:6px;text-align:center">المحاسب</div><div style="flex:1;border-top:1px solid #94a3b8;padding-top:6px;text-align:center">المراجع</div><div style="flex:1;border-top:1px solid #94a3b8;padding-top:6px;text-align:center">المدير المالي</div></div>';
 var html=igProReportHtml({emoji:"🧾",title:"قيد يومية رقم "+(En.entry_no||""),titleEn:"JOURNAL ENTRY",sub:D(En.entry_date),filters:filters,kpis:kpis,tableHtml:master+'<table class="rprt-tbl"><thead>'+head+'</thead><tbody>'+body+'</tbody><tfoot>'+foot+'</tfoot></table>'+sig});
 var logo="";try{logo=window.coLogoCur&&window.coLogoCur()||""}catch(e){}
 if(logo)html=html.replace('<span class="emoji">🧾</span>','<img src="'+logo+'" alt="" style="height:38px;max-width:90px;object-fit:contain;background:#fff;border-radius:6px;padding:2px">');
 return html};
window.wEntryPrint21=function(){try{if(!LAST)return;var h=wEntry21Html();openReportPreview(h,"قيد رقم "+(LAST.E.entry_no||""),"قيد_"+(LAST.E.entry_no||""))}catch(e){console.error(e);T("تعذّر تجهيز الطباعة","err")}};
/* ===== فتح القيد في المحاسبة العامة ===== */
function sleep(ms){return new Promise(function(r){setTimeout(r,ms)})}
function GS(){try{return (0,eval)("typeof glState!=='undefined'?glState:null")}catch(e){return null}}
function GY(){try{return (0,eval)("typeof glActiveYearId!=='undefined'?glActiveYearId:null")}catch(e){return null}}
async function waitGl(ms){var t0=Date.now();while(Date.now()-t0<ms){var g=GS();if(g&&!g.loading&&g.loadedAt&&g.entries&&(g.journals||[]).length)return g;await sleep(250)}return GS()}
window.wEntryGoGl21=async function(id){
 var En=LAST&&String(LAST.E.id)===String(id)?LAST.E:null,lines=null;
 try{if(!En){var r=await sb.from("gl_entries").select("*").eq("id",id).maybeSingle();En=r.data}}catch(e){}
 if(!En)return T("القيد مش موجود في قاعدة البيانات","err");
 try{wCloseModal()}catch(_){}
 T("جاري فتح القيد "+(En.entry_no||"")+" في المحاسبة العامة…","ok");
 var tab=En.status==="posted"?"posted":"entries";
 var g=GS();
 try{if(g)g.tab=tab;if(g)g.home=false}catch(_){}
 try{if(typeof currentPage==="undefined"||currentPage!=="gl")go("gl");else if(typeof glSetTab==="function")glSetTab(tab)}catch(_){}
 g=await waitGl(20000);
 if(!g)return T("المحاسبة العامة لسه ما اتحمّلتش — جرّب تاني","err");
 var has=function(){return (g.entries||[]).some(function(x){return String(x.id)===String(En.id)})};
 if(!has()&&En.fiscal_year_id&&String(GY()||"")!==String(En.fiscal_year_id)&&(g.years||[]).some(function(y){return String(y.id)===String(En.fiscal_year_id)})&&typeof glSwitchYear==="function"){try{await glSwitchYear(En.fiscal_year_id);g=await waitGl(20000)||g}catch(_){}}
 if(!has()){try{var lr=await sb.from("gl_entry_lines").select("*").eq("entry_id",En.id).order("line_no");lines=lr.data||[];g.entries=(g.entries||[]).concat([En]);var ids={};(g.lines||[]).forEach(function(x){ids[String(x.id)]=1});g.lines=(g.lines||[]).concat(lines.filter(function(x){return!ids[String(x.id)]}))}catch(e){return T("تعذّر تحميل سطور القيد","err")}}
 try{if(g.tab!==tab&&typeof glSetTab==="function")glSetTab(tab)}catch(_){}
 try{glViewEntry(En.id)}catch(e){T("تعذّر فتح القيد: "+(e&&e.message||e),"err")}};
function arm(){var a=patchTxView(),b=patchReroute(),c=patchOpen();return a&&b&&c}
if(!arm()){var n=0,iv=setInterval(function(){if(arm()||++n>60)clearInterval(iv)},250)}
})();