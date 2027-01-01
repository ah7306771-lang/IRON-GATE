/* ===== أعمار الديون حسب الاستحقاق — العملاء والموردين (01/01/2027) =====
   نفس صفوف الأقساط اللي شاشة «الأقساط» و«إجمالي المتأخرات» بتستخدمها:
   العملاء: salesInstallmentBaseRows()   الموردين: igSupplierInstallmentRows() (js/326)
   القسط متأخر لو تاريخ استحقاقه <= «حتى تاريخ» (نفس شرط إجمالي المتأخرات)، والأيام = التاريخ − الاستحقاق.
   الرصيد من نفس حركات كشف الحساب وميزان المراجعة (tbMovements + أرصدة أول المدة).
   قراءة فقط — مفيش أي كتابة على البيانات. */
(function(){
"use strict";
if(window.__igAging) return; window.__igAging=true;

var PAGES={
  agingCust:{k:"c",tb:"clientTB",old:"partyAging",t:"أعمار ديون العملاء",w:"عميل",ws:"العملاء",
    s:"المتأخر من أقساط العملاء موزع على شرائح أيام التأخير، ومطابق مع رصيد كل عميل"},
  agingSup:{k:"s",tb:"supplierTB",old:"supplierAging",t:"أعمار ديون الموردين",w:"مورد",ws:"الموردين",
    s:"المستحق للموردين من أقساطهم موزع على شرائح أيام التأخير، ومطابق مع رصيد كل مورد"}
};
var BK=[
  {l:"غير مستحق",sl:"لسه ما جاش ميعاده",c:"#1f7a4c"},
  {l:"1 – 30 يوم",sl:"متأخر",c:"#c99a06"},
  {l:"31 – 60 يوم",sl:"متأخر",c:"#d9731f"},
  {l:"61 – 90 يوم",sl:"متأخر",c:"#c2410c"},
  {l:"أكثر من 90 يوم",sl:"متأخر",c:"#9f1239"}
];
var SK="ig_aging_f_v1";
var F={c:{party:"",asOf:"",min:"",sort:"overdue",show:"all"},s:{party:"",asOf:"",min:"",sort:"overdue",show:"all"}};
try{var sv=JSON.parse(sessionStorage.getItem(SK)||"null");if(sv&&sv.c&&sv.s){["c","s"].forEach(function(k){F[k].sort=sv[k].sort||"overdue";F[k].show=sv[k].show||"all";})}}catch(e){}
function saveF(){try{sessionStorage.setItem(SK,JSON.stringify(F))}catch(e){}}

/* ---------- أدوات ---------- */
function esc(s){try{return escapeHtml(s)}catch(e){return String(s==null?"":s).replace(/[&<>"']/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]})}}
function escA(s){return esc(s)}
function cents(v){return Math.round((+v||0)*100)}
function q2(v){return cents(v)/100}
function fm(n,d){d=d==null?2:d;return (+n||0).toLocaleString("en-US",{minimumFractionDigits:d,maximumFractionDigits:d})}
function fz(n){return Math.abs(+n||0)<.005?"—":fm(n)}
function cur(){try{return (state.settings&&state.settings.currency)||"ج.م"}catch(e){return "ج.م"}}
function pad(n){return String(n).padStart(2,"0")}
function ymd(d){return d.getFullYear()+"-"+pad(d.getMonth()+1)+"-"+pad(d.getDate())}
function todayStr(){return ymd(new Date())}
function dmy(s){s=String(s||"").slice(0,10);var m=/^(\d{4})-(\d{2})-(\d{2})$/.exec(s);return m?m[3]+"/"+m[2]+"/"+m[1]:(s||"—")}
function isYmd(s){return /^\d{4}-\d{2}-\d{2}$/.test(String(s||""))}
function num(v){
  var t=String(v==null?"":v).replace(/[\u0660-\u0669]/g,function(d){return String(d.charCodeAt(0)-0x660)})
    .replace(/[\u06F0-\u06F9]/g,function(d){return String(d.charCodeAt(0)-0x6F0)}).replace(/[\u066B]/g,".").replace(/[,\u066C\s]/g,"");
  var n=parseFloat(t);return isFinite(n)&&n>0?n:0;
}
function coName(){try{return glCurrentCompanyName()||""}catch(e){return ""}}
function P(){return PAGES[currentPage]||PAGES.agingCust}
function FF(){return F[P().k]}
function asOf(){var a=FF().asOf;return isYmd(a)?a:todayStr()}

/* ---------- الحساب ---------- */
function instRows(k){
  if(k==="c"){
    var sm=window.__igSupMode,fo=false;
    try{if(sm){sm.force++;fo=true}}catch(e){}
    try{return (typeof salesInstallmentBaseRows==="function"?salesInstallmentBaseRows():[])||[]}
    catch(e){console.warn("aging cust rows",e);return []}
    finally{try{if(fo)sm.force--}catch(e){}}
  }
  try{return (typeof window.igSupplierInstallmentRows==="function"?window.igSupplierInstallmentRows():[])||[]}catch(e){console.warn("aging sup rows",e);return []}
}
function balances(k){
  var tb=k==="c"?"clientTB":"supplierTB",net=new Map,op={};
  try{tbMovements(tb).forEach(function(x){var v=k==="c"?((+x.debit||0)-(+x.credit||0)):((+x.credit||0)-(+x.debit||0));net.set(x.party,(net.get(x.party)||0)+v)})}catch(e){}
  try{Object.assign(op,tbOpeningMap(tb)||{})}catch(e){}
  var names=new Set(Array.from(net.keys()).concat(Object.keys(op)));
  var m=new Map;names.forEach(function(n){if(n==null||String(n).trim()==="")return;m.set(n,q2((+op[n]||0)+(net.get(n)||0)))});
  return m;
}
function bucketOf(due,cut,cd){
  if(!due) return {b:-1,days:0};
  if(due>cut) return {b:0,days:Math.floor((new Date(due+"T00:00:00")-cd)/864e5)};
  var d=Math.max(1,Math.floor((cd-new Date(due+"T00:00:00"))/864e5));
  return {b:d<=30?1:d<=60?2:d<=90?3:4,days:d};
}
function compute(k,cut){
  var cd=new Date(cut+"T00:00:00"),map=new Map;
  function get(n){if(!map.has(n))map.set(n,{name:n,bal:0,hasBal:false,b:[0,0,0,0,0],nodue:0,open:0,overdue:0,count:0,lateCount:0,maxDays:0,oldest:"",items:[]});return map.get(n)}
  instRows(k).forEach(function(r){
    var rem=+r.remaining||0;if(!(rem>.004))return;
    var n=r.customer||r.supplier||"بدون اسم",x=get(n),due=String(r.due||"").slice(0,10),bb=bucketOf(isYmd(due)?due:"",cut,cd);
    if(bb.b<0) x.nodue+=rem; else x.b[bb.b]+=rem;
    if(bb.b>=1){x.overdue+=rem;x.lateCount++;if(bb.days>x.maxDays)x.maxDays=bb.days;if(!x.oldest||due<x.oldest)x.oldest=due}
    x.open+=rem;x.count++;
    x.items.push({orderNo:r.orderNo,label:r.label,installment:r.installment,date:r.date,due:due,amount:+r.amount||0,paid:+r.paid||0,rem:rem,b:bb.b,days:bb.days,adj:!!r.isAdjustment||/^ADJ-/.test(String(r.orderNo||""))});
  });
  balances(k).forEach(function(v,n){var x=get(n);x.bal=v;x.hasBal=true});
  var out=[];map.forEach(function(x){
    x.diff=q2(x.bal-x.open);
    if(!(x.open>.004)&&!(Math.abs(x.bal)>.004)) return;
    x.items.sort(function(a,b){var ad=a.due||"9999-12-31",bd=b.due||"9999-12-31";return ad.localeCompare(bd)||String(a.orderNo).localeCompare(String(b.orderNo),undefined,{numeric:true})||(a.installment-b.installment)});
    out.push(x);
  });
  return out;
}
function filtered(){
  var p=P(),f=FF(),cut=asOf(),all=compute(p.k,cut),min=num(f.min),mc=cents(min);
  var rows=all.filter(function(x){
    if(f.party&&x.name!==f.party) return false;
    if(min>0&&!(cents(x.overdue)>mc)) return false;
    if(f.show==="late"&&!(x.overdue>.004)) return false;
    if(f.show==="open"&&!(x.open>.004)) return false;
    return true;
  });
  var s=f.sort;
  rows.sort(function(a,b){
    if(s==="name") return String(a.name).localeCompare(String(b.name),"ar");
    if(s==="bal") return b.bal-a.bal;
    if(s==="days") return b.maxDays-a.maxDays||b.overdue-a.overdue;
    if(s==="open") return b.open-a.open;
    return b.overdue-a.overdue||b.open-a.open||b.bal-a.bal;
  });
  return {all:all,rows:rows,cut:cut,min:min};
}
function totals(rows){
  var t={bal:0,b:[0,0,0,0,0],nodue:0,open:0,overdue:0,diff:0,count:0,lateCount:0,nLate:0,maxDays:0};
  rows.forEach(function(x){t.bal+=x.bal;x.b.forEach(function(v,i){t.b[i]+=v});t.nodue+=x.nodue;t.open+=x.open;t.overdue+=x.overdue;t.diff+=x.diff;t.count+=x.count;t.lateCount+=x.lateCount;if(x.overdue>.004)t.nLate++;if(x.maxDays>t.maxDays)t.maxDays=x.maxDays});
  return t;
}
window.__igAgingCompute=function(k,cut){return compute(k,isYmd(cut)?cut:todayStr())};

/* ---------- CSS ---------- */
function injectCss(){
  if(document.getElementById("igAgingCss")) return;
  var st=document.createElement("style");st.id="igAgingCss";
  st.textContent=[
  ".agx{direction:rtl}",
  ".agx .agx-head{display:flex;align-items:center;gap:8px;flex-wrap:wrap}",
  ".agx .agx-head h2{margin:0;font-size:19px;color:#172337}",
  ".agx .agx-head small{display:block;color:#64748b;font-size:12px;margin-top:2px}",
  ".agx .agx-sp{flex:1}",
  ".agx .agx-acts{display:flex;gap:6px;flex-wrap:nowrap}",
  ".agx .agx-acts .btn{white-space:nowrap}",
  ".agx .agx-filters{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:8px 10px;align-items:end;margin-bottom:10px}",
  ".agx .agx-fld{display:flex;flex-direction:column;gap:3px;min-width:0}",
  ".agx .agx-fld>span{font-size:11.5px;font-weight:700;color:#475569}",
  ".agx .agx-fld input,.agx .agx-fld select{width:100%;min-width:0;height:36px;box-sizing:border-box}",
  ".agx .agx-kpis{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:8px;margin-bottom:10px}",
  ".agx .agx-kpi{background:#fff;border:1px solid #e2e8f0;border-radius:10px;padding:8px 10px;border-top:3px solid var(--kc,#203b63);min-width:0}",
  ".agx .agx-kpi .l{font-size:11.5px;color:#475569;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}",
  ".agx .agx-kpi .v{font-size:17px;font-weight:900;color:#172337;direction:ltr;text-align:right;white-space:nowrap}",
  ".agx .agx-kpi .s{font-size:11px;color:#64748b;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}",
  ".agx .agx-bar{display:flex;height:12px;border-radius:6px;overflow:hidden;background:#eef2f7;margin:0 0 6px}",
  ".agx .agx-bar i{display:block;height:100%}",
  ".agx .agx-legend{display:flex;flex-wrap:wrap;gap:4px 12px;font-size:11.5px;color:#334155;margin-bottom:10px}",
  ".agx .agx-legend b{display:inline-block;width:10px;height:10px;border-radius:3px;margin-left:4px;vertical-align:-1px}",
  ".agx .agx-recon{background:#f8fafc;border:1px dashed #94a3b8;border-radius:10px;padding:7px 10px;font-size:12.5px;color:#334155;margin-bottom:10px;line-height:1.8}",
  ".agx .agx-recon b{direction:ltr;unicode-bidi:isolate}",
  ".agx .agx-recon .ok{color:#1f7a4c;font-weight:800}",
  ".agx .agx-wrap{overflow-x:auto;-webkit-overflow-scrolling:touch;border:1px solid #dbe3ee;border-radius:10px;background:#fff}",
  ".agx table.agx-tbl{width:100%;min-width:1180px;border-collapse:collapse;font-size:13px}",
  ".agx .agx-tbl th{background:#172337;color:#fff;font-weight:800;padding:8px 6px;white-space:nowrap;border-left:1px solid #2b3c57;position:static}",
  ".agx .agx-tbl th.g{background:#5b4a12;color:#fde68a}",
  ".agx .agx-tbl td{padding:7px 6px;border-top:1px solid #e5eaf1;white-space:nowrap;text-align:center}",
  ".agx .agx-tbl td.n{direction:ltr;text-align:right;font-variant-numeric:tabular-nums}",
  ".agx .agx-tbl td.nm{text-align:right;font-weight:800;color:#172337;max-width:260px;overflow:hidden;text-overflow:ellipsis}",
  ".agx .agx-tbl tbody tr{cursor:pointer}",
  ".agx .agx-tbl tbody tr:hover td{background:#fff8e1}",
  ".agx .agx-tbl tbody tr:nth-child(even) td{background-color:#f8fafc}",
  ".agx .agx-tbl tbody tr:nth-child(even):hover td{background:#fff8e1}",
  ".agx .agx-tbl td.b1{background:#fef9c3!important;color:#854d0e;font-weight:800}",
  ".agx .agx-tbl td.b2{background:#fde2c8!important;color:#9a3412;font-weight:800}",
  ".agx .agx-tbl td.b3{background:#fbcfbf!important;color:#9a2a0c;font-weight:800}",
  ".agx .agx-tbl td.b4{background:#f9c3cf!important;color:#881337;font-weight:900}",
  ".agx .agx-tbl td.od{color:#b42318;font-weight:900}",
  ".agx .agx-tbl td.neg{color:#1d4ed8}",
  ".agx .agx-tbl tfoot td{background:#fde68a;color:#172337;font-weight:900;border-top:2px solid #b45309}",
  ".agx .agx-tbl .agx-st{color:#1f7a4c;font-size:11px;font-weight:700}",
  ".agx .agx-empty{padding:26px;text-align:center;color:#64748b}",
  ".agx .agx-note{font-size:11.5px;color:#64748b;margin-top:8px;line-height:1.7}",
  /* popup */
  ".agx-pop{position:fixed;inset:0;z-index:9000;background:rgba(15,23,42,.55);display:flex;align-items:flex-start;justify-content:center;padding:28px 12px;overflow:auto}",
  ".agx-pop .agx-box{background:#fff;border-radius:14px;width:min(1100px,100%);box-shadow:0 20px 50px #0005;direction:rtl;overflow:hidden}",
  ".agx-pop .agx-ph{display:flex;align-items:center;gap:8px;background:#172337;color:#fff;padding:10px 14px}",
  ".agx-pop .agx-ph h3{margin:0;font-size:16px;flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}",
  ".agx-pop .agx-ph .x{background:transparent;border:0;color:#fff;font-size:24px;line-height:1;cursor:pointer;padding:0 4px}",
  ".agx-pop .agx-pb{padding:12px 14px}",
  ".agx-pop .agx-chips{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:6px;margin-bottom:10px}",
  ".agx-pop .agx-chip{border:1px solid #e2e8f0;border-top:3px solid var(--kc,#203b63);border-radius:8px;padding:5px 8px;min-width:0}",
  ".agx-pop .agx-chip .l{font-size:11px;color:#475569;font-weight:700;white-space:nowrap}",
  ".agx-pop .agx-chip .v{font-size:14px;font-weight:900;direction:ltr;text-align:right;white-space:nowrap}",
  ".agx-pop .agx-pacts{display:flex;gap:6px;flex-wrap:nowrap;margin-bottom:10px}",
  ".agx-pop .agx-pacts .btn{white-space:nowrap}",
  ".agx-pop .agx-wrap{overflow-x:auto;-webkit-overflow-scrolling:touch;border:1px solid #dbe3ee;border-radius:10px}",
  ".agx-pop table.agx-tbl{width:100%;min-width:860px;border-collapse:collapse;font-size:13px}",
  ".agx-pop .agx-tbl th{background:#172337;color:#fff;padding:7px 6px;white-space:nowrap;font-weight:800}",
  ".agx-pop .agx-tbl td{padding:6px;border-top:1px solid #e5eaf1;white-space:nowrap;text-align:center}",
  ".agx-pop .agx-tbl td.n{direction:ltr;text-align:right;font-variant-numeric:tabular-nums}",
  ".agx-pop .agx-tbl tfoot td{background:#fde68a;font-weight:900;border-top:2px solid #b45309}",
  ".agx-pop .agx-tag{display:inline-block;border-radius:999px;padding:1px 9px;font-size:11.5px;font-weight:800;color:#fff}",
  ".agx-pop .agx-note{font-size:11.5px;color:#64748b;margin-top:8px}",
  "@media (max-width:820px){",
  " .agx .agx-head h2{font-size:16px}",
  " .agx .agx-head small{font-size:11px}",
  " .agx .agx-acts{width:100%}",
  " .agx .agx-acts .btn{flex:1;padding-left:6px;padding-right:6px;font-size:12.5px}",
  " .agx .agx-filters{grid-template-columns:1fr 1fr;gap:6px 8px}",
  " .agx .agx-fld input,.agx .agx-fld select{height:34px;font-size:13px}",
  " .agx .agx-kpis{grid-template-columns:1fr 1fr;gap:6px}",
  " .agx .agx-kpi{padding:6px 8px}",
  " .agx .agx-kpi .v{font-size:15px}",
  " .agx table.agx-tbl{font-size:12.5px}",
  " .agx-pop{padding:8px 6px}",
  " .agx-pop .agx-chips{grid-template-columns:1fr 1fr 1fr}",
  " .agx-pop .agx-pacts .btn{flex:1;font-size:12.5px;padding-left:6px;padding-right:6px}",
  " html body #app #content:not(#_#_#_#_#_#_#_#_#_#_#_#_#_#_#_#_) .agx .agx-filters.igmx-flt:not(.igmx-flt-off){display:grid!important;grid-template-columns:1fr 1fr!important;gap:6px 8px!important;padding:8px!important;align-items:end!important}",
  " html body #app #content:not(#_#_#_#_#_#_#_#_#_#_#_#_#_#_#_#_) .agx .agx-filters.igmx-flt:not(.igmx-flt-off)>.igmx-ft{grid-column:1/-1!important}",
  " html body #app #content:not(#_#_#_#_#_#_#_#_#_#_#_#_#_#_#_#_) .agx .agx-filters.igmx-flt:not(.igmx-flt-off)>.agx-fld{min-width:0!important;width:auto!important;max-width:none!important;margin:0!important;padding:0!important;min-height:0!important;grid-column:auto!important;flex:none!important;display:flex!important;flex-direction:column!important;gap:3px!important}",
  " html body #app #content:not(#_#_#_#_#_#_#_#_#_#_#_#_#_#_#_#_) .agx .agx-filters.igmx-flt:not(.igmx-flt-off)>.agx-fld:last-child{grid-column:1/-1!important}",
  " html body #app #content:not(#_#_#_#_#_#_#_#_#_#_#_#_#_#_#_#_) .agx .agx-filters.igmx-flt:not(.igmx-flt-off)>.agx-fld>span{font-size:11.5px!important;font-weight:700!important;color:#5b6676!important;margin:0!important;line-height:1.2!important;white-space:nowrap!important;overflow:hidden!important;text-overflow:ellipsis!important}",
  " html body #app #content:not(#_#_#_#_#_#_#_#_#_#_#_#_#_#_#_#_) .agx .agx-filters.igmx-flt:not(.igmx-flt-off) .agx-fld :is(input,select){height:38px!important;min-height:38px!important;font-size:13px!important;padding:0 8px!important;border-radius:10px!important;box-sizing:border-box!important;width:100%!important;min-width:0!important;margin:0!important}",
  " html body #agxPop.agx-pop:not(#_#_#_#_#_#_#_#_) .agx-pacts{display:grid!important;grid-template-columns:repeat(3,minmax(0,1fr))!important;gap:6px!important}",
  " html body #agxPop.agx-pop:not(#_#_#_#_#_#_#_#_) .agx-pacts .btn{min-width:0!important;width:100%!important;height:38px!important;min-height:38px!important;padding:0 4px!important;font-size:12px!important;white-space:nowrap!important;overflow:hidden!important;text-overflow:ellipsis!important;margin:0!important;display:flex!important;align-items:center!important;justify-content:center!important;gap:4px!important}",
  " html body #agxPop.agx-pop:not(#_#_#_#_#_#_#_#_) .agx-ph h3{white-space:normal!important;font-size:14px!important;line-height:1.4!important;display:-webkit-box!important;-webkit-line-clamp:2!important;-webkit-box-orient:vertical!important}",
  "}"
  ].join("\n");
  document.head.appendChild(st);
}

/* ---------- الشاشة ---------- */
function partyNames(k){
  var set=new Set();
  try{(k==="c"?state.customers:state.suppliers).forEach(function(x){var n=typeof x==="string"?x:(x&&x.name);if(n)set.add(String(n))})}catch(e){}
  return Array.from(set).sort(function(a,b){return a.localeCompare(b,"ar")});
}
function setTitle(p,page){
  try{var t=p.t;try{t=snPageTitle(page,p.t)||p.t}catch(e){}document.getElementById("pageTitle").textContent=t;document.getElementById("pageCrumb").textContent=p.s}catch(e){}
}
function viewAging(page){
  injectCss();
  var p=PAGES[page],f=F[p.k];
  setTitle(p,page);
  var names=partyNames(p.k);
  var opts='<option value="">كل '+p.ws+'</option>'+names.map(function(n){return '<option value="'+escA(n)+'"'+(f.party===n?' selected':'')+'>'+esc(n)+'</option>'}).join("");
  if(f.party&&names.indexOf(f.party)<0) opts+='<option value="'+escA(f.party)+'" selected>'+esc(f.party)+'</option>';
  var sorts=[["overdue","أعلى متأخر"],["days","أقدم تأخير"],["open","أعلى أقساط مفتوحة"],["bal","أعلى رصيد"],["name","الاسم"]].map(function(o){return '<option value="'+o[0]+'"'+(f.sort===o[0]?' selected':'')+'>'+o[1]+'</option>'}).join("");
  var shows=[["all","كل اللي ليهم رصيد أو أقساط"],["open","اللي ليهم أقساط مفتوحة"],["late","اللي عليهم متأخرات بس"]].map(function(o){return '<option value="'+o[0]+'"'+(f.show===o[0]?' selected':'')+'>'+o[1]+'</option>'}).join("");
  return '<section class="card agx" data-page="'+page+'"><div class="head agx-head"><div><h2>⏳ '+esc(p.t)+'</h2><small>'+esc(p.s)+(coName()?' — '+esc(coName()):'')+'</small></div><div class="agx-sp"></div>'+
    '<div class="agx-acts"><button type="button" class="btn ghost" onclick="agxExport(\'pdf\')">👁 عرض PDF / طباعة</button><button type="button" class="btn" onclick="agxExport(\'excel\')">⬇ Excel</button></div></div>'+
    '<div class="body"><div class="agx-filters">'+
      '<label class="agx-fld"><span>ال'+p.w+'</span><select id="agxParty" onchange="agxSet(\'party\',this.value)">'+opts+'</select></label>'+
      '<label class="agx-fld"><span>حتى تاريخ</span><input id="agxAsOf" type="date" value="'+escA(asOf())+'" onchange="agxSet(\'asOf\',this.value)"></label>'+
      '<label class="agx-fld"><span>متأخرات أكبر من</span><input id="agxMin" type="text" inputmode="decimal" dir="ltr" autocomplete="off" placeholder="0" value="'+escA(f.min)+'" oninput="agxSet(\'min\',this.value,1)"></label>'+
      '<label class="agx-fld"><span>ترتيب حسب</span><select id="agxSort" onchange="agxSet(\'sort\',this.value)">'+sorts+'</select></label>'+
      '<label class="agx-fld"><span>العرض</span><select id="agxShow" onchange="agxSet(\'show\',this.value)">'+shows+'</select></label>'+
    '</div><div id="agxKpis"></div><div id="agxBody"></div></div></section>';
}
function kpi(c,l,v,s){return '<div class="agx-kpi" style="--kc:'+c+'"><div class="l">'+l+'</div><div class="v">'+v+'</div><div class="s">'+s+'</div></div>'}
function pct(a,b){return b>.004?Math.round(a/b*1000)/10:0}
function renderAging(){
  var page=currentPage;if(!PAGES[page]) return;
  var p=PAGES[page],d=filtered(),rows=d.rows,t=totals(rows),C=cur(),hasNo=rows.some(function(x){return x.nodue>.004});
  var kEl=document.getElementById("agxKpis"),bEl=document.getElementById("agxBody");if(!kEl||!bEl) return;
  var nLateAll=rows.filter(function(x){return x.overdue>.004}).length;
  kEl.innerHTML='<div class="agx-kpis">'+
    kpi("#203b63","إجمالي أرصدة "+p.ws,fm(t.bal),rows.length+" "+p.w+" · "+esc(C))+
    kpi(BK[0].c,"غير مستحق (لسه)",fm(t.b[0]),"أقساط ميعادها بعد "+dmy(d.cut))+
    kpi("#b42318","إجمالي المتأخر",fm(t.overdue),pct(t.overdue,t.open)+"% من المفتوح · "+nLateAll+" "+p.w)+
    kpi(BK[1].c,"1 – 30 يوم",fm(t.b[1]),pct(t.b[1],t.overdue)+"% من المتأخر")+
    kpi(BK[3].c,"31 – 90 يوم",fm(t.b[2]+t.b[3]),pct(t.b[2]+t.b[3],t.overdue)+"% من المتأخر")+
    kpi(BK[4].c,"أكثر من 90 يوم",fm(t.b[4]),pct(t.b[4],t.overdue)+"% من المتأخر")+
    '</div>'+
    (t.open>.004?'<div class="agx-bar">'+BK.map(function(b,i){var w=pct(t.b[i],t.open);return w>0?'<i title="'+esc(b.l)+'" style="width:'+w+'%;background:'+b.c+'"></i>':''}).join("")+(t.nodue>.004?'<i title="بدون تاريخ" style="width:'+pct(t.nodue,t.open)+'%;background:#94a3b8"></i>':'')+'</div>'+
      '<div class="agx-legend">'+BK.map(function(b,i){return '<span><b style="background:'+b.c+'"></b>'+esc(b.l)+' '+pct(t.b[i],t.open)+'%</span>'}).join("")+(t.nodue>.004?'<span><b style="background:#94a3b8"></b>بدون تاريخ '+pct(t.nodue,t.open)+'%</span>':'')+'</div>':'')+
    '<div class="agx-recon">🔁 <strong>المطابقة مع الأرصدة:</strong> رصيد الحسابات <b>'+fm(t.bal)+'</b> = أقساط مفتوحة <b>'+fm(t.open)+'</b> '+(t.diff<0?'−':'+')+' فرق <b>'+fm(Math.abs(t.diff))+'</b>'+
      (Math.abs(t.diff)<.005?' <span class="ok">✔ مطابق</span>':' — الفرق = '+(p.k==="c"?'تحصيلات مش متوزعة على أقساط أو أرصدة من غير أقساط':'سدادات مش متوزعة على أقساط أو أرصدة من غير أقساط')+'، وتفاصيله في عمود «فرق عن الرصيد».')+
      '<br>إجمالي المتأخر هنا = «إجمالي المتأخرات» لنفس التاريخ'+(d.min>0?' (مع فلتر أكبر من '+fm(d.min,0)+')':'')+'.</div>';
  if(!rows.length){bEl.innerHTML='<div class="agx-wrap"><div class="agx-empty">مفيش '+p.ws+' بالفلتر ده</div></div>';return}
  var head='<tr><th>#</th><th style="text-align:right">ال'+p.w+'</th><th>رصيد الحساب</th><th>'+BK[0].l+'</th><th>'+BK[1].l+'</th><th>'+BK[2].l+'</th><th>'+BK[3].l+'</th><th>'+BK[4].l+'</th>'+(hasNo?'<th>بدون تاريخ</th>':'')+'<th class="g">إجمالي المتأخر</th><th>إجمالي الأقساط المفتوحة</th><th>فرق عن الرصيد</th><th>أقدم تأخير</th><th>أقساط متأخرة</th></tr>';
  var body=rows.map(function(x,i){
    return '<tr data-name="'+escA(x.name)+'" onclick="agxOpen(this)" title="اضغط لعرض الأقساط">'+
      '<td>'+(i+1)+'</td><td class="nm">'+esc(x.name)+'</td>'+
      '<td class="n'+(x.bal<-.004?' neg':'')+'">'+fz(x.bal)+'</td>'+
      '<td class="n">'+fz(x.b[0])+'</td>'+
      [1,2,3,4].map(function(i){return '<td class="n'+(x.b[i]>.004?' b'+i:'')+'">'+fz(x.b[i])+'</td>'}).join("")+
      (hasNo?'<td class="n">'+fz(x.nodue)+'</td>':'')+
      '<td class="n od">'+fz(x.overdue)+'</td>'+
      '<td class="n">'+fz(x.open)+'</td>'+
      '<td class="n'+(x.diff<-.004?' neg':'')+'">'+fz(x.diff)+'</td>'+
      '<td>'+(x.maxDays?x.maxDays+' يوم':'<span class="agx-st">'+(x.open>.004?'مفيش متأخر':'—')+'</span>')+'</td>'+
      '<td>'+(x.lateCount||'—')+'</td></tr>';
  }).join("");
  var foot='<tr><td></td><td class="nm">الإجمالي ('+rows.length+' '+p.w+')</td><td class="n">'+fm(t.bal)+'</td>'+t.b.map(function(v){return '<td class="n">'+fm(v)+'</td>'}).join("")+(hasNo?'<td class="n">'+fm(t.nodue)+'</td>':'')+'<td class="n">'+fm(t.overdue)+'</td><td class="n">'+fm(t.open)+'</td><td class="n">'+fm(t.diff)+'</td><td>'+(t.maxDays?t.maxDays+' يوم':'—')+'</td><td>'+t.lateCount+'</td></tr>';
  bEl.innerHTML='<div class="agx-wrap"><table class="agx-tbl" data-igmx-off="1"><thead>'+head+'</thead><tbody>'+body+'</tbody><tfoot>'+foot+'</tfoot></table></div>'+
    '<div class="agx-note">المتأخر = أقساط تاريخ استحقاقها لحد «حتى تاريخ» وما اتسددتش، والأيام من تاريخ الاستحقاق لحد التاريخ ده. المتبقي من كل قسط محسوب بكل '+(p.k==="c"?'التحصيلات':'السدادات')+' المتوزعة عليه (نفس شاشة الأقساط)، وأي متبقي متأخر صغير بيتشطب زي ما هو في الأقساط. اضغط على أي '+p.w+' عشان تشوف أقساطه.</div>';
}
window.agxSet=function(k,v,keepFocus){
  var f=FF();
  if(k==="asOf") v=isYmd(v)?v:"";
  f[k]=v;saveF();
  renderAging();
};

/* ---------- تفاصيل طرف ---------- */
var POP={name:""};
function findRow(name){var d=compute(P().k,asOf());for(var i=0;i<d.length;i++)if(d[i].name===name)return d[i];return null}
function bTag(it){
  if(it.b<0) return '<span class="agx-tag" style="background:#94a3b8">بدون تاريخ</span>';
  return '<span class="agx-tag" style="background:'+BK[it.b].c+'">'+esc(BK[it.b].l)+'</span>';
}
function instLabel(it){var l=String(it.label||"").trim();return l||("قسط "+(it.installment||0))}
window.agxOpen=function(el){
  var n=el&&el.getAttribute?el.getAttribute("data-name"):String(el||"");if(!n) return;
  POP.name=n;
  var p=P(),x=findRow(n);if(!x){try{toast("مفيش بيانات","err")}catch(e){}return}
  var chips=
    '<div class="agx-chip" style="--kc:#203b63"><div class="l">رصيد الحساب</div><div class="v">'+fm(x.bal)+'</div></div>'+
    BK.map(function(b,i){return '<div class="agx-chip" style="--kc:'+b.c+'"><div class="l">'+esc(b.l)+'</div><div class="v">'+fm(x.b[i])+'</div></div>'}).join("");
  var rows=x.items.map(function(it,i){
    return '<tr><td>'+(i+1)+'</td><td>'+esc(it.orderNo||"—")+'</td><td>'+esc(instLabel(it))+'</td><td>'+esc(dmy(it.due))+'</td><td class="n">'+fm(it.amount)+'</td><td class="n">'+fz(it.paid)+'</td><td class="n" style="font-weight:800">'+fm(it.rem)+'</td><td>'+(it.b>=1?it.days+' يوم':it.b===0?'باقي '+Math.max(0,it.days)+' يوم':'—')+'</td><td>'+bTag(it)+'</td></tr>';
  }).join("");
  var tot=x.items.reduce(function(a,it){a.a+=it.amount;a.p+=it.paid;a.r+=it.rem;return a},{a:0,p:0,r:0});
  var tbl=x.items.length?'<div class="agx-wrap"><table class="agx-tbl" data-igmx-off="1"><thead><tr><th>#</th><th>'+(p.k==="c"?"أمر البيع":"الأمر")+'</th><th>القسط</th><th>تاريخ الاستحقاق</th><th>قيمة القسط</th><th>المسدد</th><th>المتبقي</th><th>أيام التأخير</th><th>الشريحة</th></tr></thead><tbody>'+rows+'</tbody><tfoot><tr><td></td><td colspan="3">الإجمالي ('+x.items.length+' قسط)</td><td class="n">'+fm(tot.a)+'</td><td class="n">'+fm(tot.p)+'</td><td class="n">'+fm(tot.r)+'</td><td colspan="2"></td></tr></tfoot></table></div>'
    :'<div class="agx-empty" style="border:1px solid #dbe3ee;border-radius:10px">مفيش أقساط مفتوحة لل'+p.w+' ده — الرصيد كله '+(p.k==="c"?'من غير أقساط (أو تحصيلات مقدمة)':'من غير أقساط (أو سدادات مقدمة)')+'</div>';
  var diffNote=Math.abs(x.diff)>.004?'<div class="agx-note">فرق عن الرصيد: <b dir="ltr">'+fm(x.diff)+'</b> — '+(x.diff<0?(p.k==="c"?'تحصيلات أكتر من الأقساط المفتوحة (مش متوزعة أو مقدمة)':'سدادات أكتر من الأقساط المفتوحة (مش متوزعة أو مقدمة)'):'رصيد مش متقسط (أول مدة أو حركات من غير أقساط)')+'.</div>':'';
  agxClosePop();
  var d=document.createElement("div");d.className="agx-pop";d.id="agxPop";
  d.innerHTML='<div class="agx-box" role="dialog" aria-modal="true"><div class="agx-ph"><h3>⏳ '+esc(n)+' — الأقساط المفتوحة حتى '+esc(dmy(asOf()))+'</h3><button type="button" class="x" onclick="agxClosePop()" aria-label="إغلاق">×</button></div>'+
    '<div class="agx-pb"><div class="agx-chips">'+chips+'</div>'+
    '<div class="agx-pacts"><button type="button" class="btn ghost" onclick="agxStatement()">📒 كشف الحساب</button><button type="button" class="btn ghost" onclick="agxExport(\'pdf\',1)">👁 PDF / طباعة</button><button type="button" class="btn" onclick="agxExport(\'excel\',1)">⬇ Excel</button></div>'+
    tbl+diffNote+'</div></div>';
  d.addEventListener("click",function(e){if(e.target===d)agxClosePop()});
  document.body.appendChild(d);
};
window.agxClosePop=function(){var d=document.getElementById("agxPop");if(d)d.remove()};
document.addEventListener("keydown",function(e){if(e.key==="Escape"&&document.getElementById("agxPop")){agxClosePop();e.stopPropagation()}},true);
window.agxStatement=function(){var n=POP.name,p=P();agxClosePop();try{tbOpenStatement(p.tb,n)}catch(e){try{toast("تعذر فتح كشف الحساب","err")}catch(x){}}};

/* ---------- طباعة / PDF / Excel ---------- */
var PST='body{font-family:Cairo,CairoEmb,Tahoma,Arial;padding:12px;color:#172b4d}h1{text-align:center;color:#203b63;margin:4px 0;font-size:20px}.sub{text-align:center;margin:2px 0 8px;font-size:13px}.chips{display:flex;flex-wrap:wrap;gap:6px;justify-content:center;margin:0 0 8px}.chips span{border:1px solid #cbd5e1;border-radius:6px;padding:2px 8px;font-size:12px;font-weight:700}table{width:100%;border-collapse:collapse}th{background:#172337;color:#fff}th.g{background:#5b4a12;color:#fde68a}td,th{border:1px solid #cbd5e1;padding:4px 5px;text-align:center;font-size:12px;font-weight:700}td.n{direction:ltr;text-align:right;white-space:nowrap}td.nm{text-align:right}td.od{color:#b42318;font-weight:900}td.b1{background:#fef9c3}td.b2{background:#fde2c8}td.b3{background:#fbcfbf}td.b4{background:#f9c3cf}tbody tr:nth-child(even) td{background-color:#f1f5f9}tfoot td{background:#fde68a;color:#172b4d;font-weight:900;border-top:2px solid #b45309}tr{break-inside:avoid;page-break-inside:avoid}thead{display:table-header-group}.note{font-size:11px;color:#475569;margin-top:6px}@media print{@page{size:A4 landscape;margin:8mm}body{padding:0}}*{-webkit-print-color-adjust:exact;print-color-adjust:exact}';
function docHtml(title,chips,tableHtml,note){
  return '<!DOCTYPE html><html lang="ar" dir="rtl"><head><meta charset="UTF-8"><title>'+esc(title)+'</title><style>'+PST+'</style></head><body><h1>'+esc(title)+'</h1><div class="sub">__IG_COMPANY_BRAND__'+(coName()?' · '+esc(coName()):'')+' · العملة: '+esc(cur())+' · تاريخ التقرير: <span dir="ltr">'+dmy(todayStr())+'</span></div><div class="chips">'+chips.map(function(c){return '<span>'+esc(c)+'</span>'}).join("")+'</div>'+tableHtml+(note?'<div class="note">'+esc(note)+'</div>':'')+'</body></html>';
}
function summaryHtml(){
  var p=P(),d=filtered(),rows=d.rows,t=totals(rows),hasNo=rows.some(function(x){return x.nodue>.004}),f=FF();
  var chips=["حتى تاريخ: "+dmy(d.cut)];
  if(f.party) chips.push("ال"+p.w+": "+f.party);
  if(d.min>0) chips.push("متأخرات أكبر من "+fm(d.min,0));
  chips.push("إجمالي المتأخر: "+fm(t.overdue));
  chips.push("رصيد الحسابات "+fm(t.bal)+" = أقساط مفتوحة "+fm(t.open)+(t.diff<0?" − ":" + ")+"فرق "+fm(Math.abs(t.diff)));
  var th='<tr><th>#</th><th>ال'+p.w+'</th><th>رصيد الحساب</th>'+BK.map(function(b){return '<th>'+esc(b.l)+'</th>'}).join("")+(hasNo?'<th>بدون تاريخ</th>':'')+'<th class="g">إجمالي المتأخر</th><th>الأقساط المفتوحة</th><th>فرق عن الرصيد</th><th>أقدم تأخير (يوم)</th></tr>';
  var tb=rows.map(function(x,i){return '<tr><td>'+(i+1)+'</td><td class="nm">'+esc(x.name)+'</td><td class="n">'+fm(x.bal)+'</td><td class="n">'+fm(x.b[0])+'</td>'+[1,2,3,4].map(function(j){return '<td class="n'+(x.b[j]>.004?' b'+j:'')+'">'+fm(x.b[j])+'</td>'}).join("")+(hasNo?'<td class="n">'+fm(x.nodue)+'</td>':'')+'<td class="n od">'+fm(x.overdue)+'</td><td class="n">'+fm(x.open)+'</td><td class="n">'+fm(x.diff)+'</td><td>'+(x.maxDays||"—")+'</td></tr>'}).join("");
  var tf='<tr><td></td><td class="nm">الإجمالي ('+rows.length+' '+p.w+')</td><td class="n">'+fm(t.bal)+'</td>'+t.b.map(function(v){return '<td class="n">'+fm(v)+'</td>'}).join("")+(hasNo?'<td class="n">'+fm(t.nodue)+'</td>':'')+'<td class="n">'+fm(t.overdue)+'</td><td class="n">'+fm(t.open)+'</td><td class="n">'+fm(t.diff)+'</td><td>'+(t.maxDays||"—")+'</td></tr>';
  return {title:p.t,html:docHtml(p.t,chips,'<table><thead>'+th+'</thead><tbody>'+(tb||'<tr><td colspan="13">مفيش بيانات</td></tr>')+'</tbody><tfoot>'+tf+'</tfoot></table>',"المتأخر = أقساط تاريخ استحقاقها لحد التاريخ ده وما اتسددتش. الفرق عن الرصيد = "+(p.k==="c"?"تحصيلات":"سدادات")+" مش متوزعة على أقساط أو أرصدة من غير أقساط.")};
}
function partyHtml(){
  var p=P(),x=findRow(POP.name);if(!x) return null;
  var title=p.t+" — "+x.name,tot=x.items.reduce(function(a,it){a.a+=it.amount;a.p+=it.paid;a.r+=it.rem;return a},{a:0,p:0,r:0});
  var chips=["حتى تاريخ: "+dmy(asOf()),"رصيد الحساب: "+fm(x.bal)].concat(BK.map(function(b,i){return b.l+": "+fm(x.b[i])}));
  if(x.nodue>.004) chips.push("بدون تاريخ: "+fm(x.nodue));
  chips.push("إجمالي المتأخر: "+fm(x.overdue));
  var th='<tr><th>#</th><th>'+(p.k==="c"?"أمر البيع":"الأمر")+'</th><th>القسط</th><th>تاريخ الاستحقاق</th><th>قيمة القسط</th><th>المسدد</th><th>المتبقي</th><th>أيام التأخير</th><th>الشريحة</th></tr>';
  var tb=x.items.map(function(it,i){var bc=it.b>=1?' b'+it.b:'';return '<tr><td>'+(i+1)+'</td><td>'+esc(it.orderNo||"—")+'</td><td>'+esc(instLabel(it))+'</td><td>'+esc(dmy(it.due))+'</td><td class="n">'+fm(it.amount)+'</td><td class="n">'+fm(it.paid)+'</td><td class="n'+bc+'">'+fm(it.rem)+'</td><td>'+(it.b>=1?it.days:"—")+'</td><td>'+esc(it.b<0?"بدون تاريخ":BK[it.b].l)+'</td></tr>'}).join("");
  var tf='<tr><td></td><td colspan="3">الإجمالي ('+x.items.length+' قسط)</td><td class="n">'+fm(tot.a)+'</td><td class="n">'+fm(tot.p)+'</td><td class="n">'+fm(tot.r)+'</td><td colspan="2"></td></tr>';
  return {title:title,html:docHtml(title,chips,'<table><thead>'+th+'</thead><tbody>'+(tb||'<tr><td colspan="9">مفيش أقساط مفتوحة</td></tr>')+'</tbody><tfoot>'+tf+'</tfoot></table>',Math.abs(x.diff)>.004?"فرق عن الرصيد: "+fm(x.diff):"")};
}
window.__igAgingDoc=function(one){var r=one?partyHtml():summaryHtml();return r&&r.html};
window.agxExport=function(fmt,one){
  var r=one?partyHtml():summaryHtml();if(!r){try{toast("مفيش بيانات","err")}catch(e){}return}
  var html=r.html;
  if(fmt==="excel"){
    try{igSaveXlsx(window.coBrandRep?coBrandRep(html):html,igSafeFileName(r.title.replace(/\s+/g,"_")+"_"+todayStr()),{styled:true});try{toast("تم تجهيز ملف Excel","ok")}catch(e){}}
    catch(e){console.warn("aging xlsx",e);try{toast("تعذر التصدير","err")}catch(x){}}
  } else {
    try{openReportPreview(html,r.title,undefined,undefined,r.title)}catch(e){console.warn("aging pdf",e);try{toast("تعذر فتح المعاينة","err")}catch(x){}}
  }
};

/* ---------- القائمة والصلاحيات والتنقل ---------- */
function patchNav(){
  try{
    if(typeof navGroups==="undefined"||!Array.isArray(navGroups)) return;
    var c=navGroups.find(function(g){return g&&g.id==="custSys"}),s=navGroups.find(function(g){return g&&g.id==="suppSys"});
    function put(g,oldId,id,label){
      if(!g||!Array.isArray(g.items)||g.items.some(function(it){return it&&it.id===id})) return;
      var i=g.items.findIndex(function(it){return it&&it.id===oldId});
      var item={id:id,icon:"⏳",label:label,_o:label};
      if(i>=0) g.items.splice(i,1,item);
      else{var j=g.items.findIndex(function(it){return it&&(it.id==="overdueSummary"||it.id==="supOverdue")});if(j>=0)g.items.splice(j+1,0,item);else g.items.push(item)}
    }
    put(c,"partyAging","agingCust","أعمار ديون العملاء");
    put(s,"supplierAging","agingSup","أعمار ديون الموردين");
  }catch(e){console.warn("aging nav",e)}
}
function wrapCanView(){
  if(typeof canView!=="function"||canView.__igAg) return;
  var o=canView;
  var w=function(page){
    var p=PAGES[page];
    if(p){
      try{if(o.call(this,p.old))return true}catch(e){}
      try{return !!can(p.tb,"view")}catch(e){return false}
    }
    return o.apply(this,arguments);
  };
  w.__igAg=true;w.__orig=o;
  try{canView=w}catch(e){window.canView=w}
}
function hookRoute(){
  try{
    if(!window.MOD_RECON_PAGES) window.MOD_RECON_PAGES={};
    Object.keys(PAGES).forEach(function(k){if(!window.MOD_RECON_PAGES[k])window.MOD_RECON_PAGES[k]={t:PAGES[k].t,w:PAGES[k].w,ws:PAGES[k].ws,ic:"⏳",aging:true}});
    if(typeof window.viewModRecon==="function"&&!window.viewModRecon.__igAg){
      var ov=window.viewModRecon;window.viewModRecon=function(page){return PAGES[page]?viewAging(page):ov.apply(this,arguments)};window.viewModRecon.__igAg=true;
    }else if(typeof window.viewModRecon!=="function"){window.viewModRecon=function(page){return viewAging(page)};window.viewModRecon.__igAg=true}
    if(typeof window.renderModRecon==="function"&&!window.renderModRecon.__igAg){
      var orn=window.renderModRecon;window.renderModRecon=function(){return PAGES[currentPage]?renderAging():orn.apply(this,arguments)};window.renderModRecon.__igAg=true;
    }else if(typeof window.renderModRecon!=="function"){window.renderModRecon=function(){return renderAging()};window.renderModRecon.__igAg=true}
  }catch(e){console.warn("aging route",e)}
}
function install(){patchNav();wrapCanView();hookRoute();try{if(typeof renderNav==="function")renderNav()}catch(e){}}
install();setTimeout(install,1500);setTimeout(install,5000);
})();
