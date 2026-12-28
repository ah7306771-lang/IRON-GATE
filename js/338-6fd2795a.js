/* ===== لوحة العملاء (أول شاشة في نظام العملاء) + لوحة أرصدة الموردين (موردين بس) =====
   الحسابات نفسها بتاعة «لوحة أرصدة العملاء والموردين» (js/070: __pdCompute) ومحرك الأقساط (salesInstallmentBaseRows)
   والتحصيلات من حركات الخزنة والبنك. قراءة فقط — مفيش أي كتابة على البيانات. */
(function(){
"use strict";
var CP="custDashboard", SP="partiesDashboard";
var CT="لوحة العملاء", CS="الأرصدة والتحصيلات والمستحقات والمتأخرات — محسوبة لحد النهاردة";
var STt="لوحة أرصدة الموردين", STs="أرصدة الموردين والمستحقات وأعمار الديون";
function esc(s){try{return escapeHtml(s)}catch(e){return String(s==null?"":s).replace(/[&<>"']/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]})}}
function rr(n){return Math.round((+n||0)*100)/100}
function fm(n,d){return (+n||0).toLocaleString("en-US",{minimumFractionDigits:d,maximumFractionDigits:d})}
function cur(){try{return (state.settings&&state.settings.currency)||"ج.م"}catch(e){return "ج.م"}}
function dmy(s){s=String(s||"").slice(0,10);var m=/^(\d{4})-(\d{2})-(\d{2})$/.exec(s);return m?m[3]+"/"+m[2]+"/"+m[1]:(s||"—")}
function ymd(d){return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0")}
function today0(){var t=new Date();t.setHours(0,0,0,0);return t}
function canV(p){try{return !!canView(p)}catch(e){return false}}
function PS(){return window.__pdState||{}}
var MN=["يناير","فبراير","مارس","أبريل","مايو","يونيو","يوليو","أغسطس","سبتمبر","أكتوبر","نوفمبر","ديسمبر"];

/* ---------- القائمة: لوحة العملاء أول شاشة في نظام العملاء، واللوحة في الموردين للموردين بس ---------- */
function patchNav(){
  try{
    if(typeof navGroups==="undefined"||!Array.isArray(navGroups)) return;
    var c=navGroups.find(function(g){return g&&g.id==="custSys"}), s=navGroups.find(function(g){return g&&g.id==="suppSys"});
    if(c&&Array.isArray(c.items)){
      c.items=c.items.filter(function(it){return !(it&&it.id===SP)});
      if(!c.items.some(function(it){return it&&it.id===CP})) c.items.unshift({id:CP,icon:"📊",label:CT,_o:CT});
      try{Object.defineProperty(c,"open",{configurable:true,enumerable:true,get:function(){return canV(CP)?CP:undefined},set:function(){}})}catch(e){c.open=CP}
    }
    if(s&&Array.isArray(s.items)) s.items.forEach(function(it){if(it&&it.id===SP){it.label=STt;it._o=STt}});
  }catch(e){console.warn("custdash nav",e)}
}

/* ---------- الصلاحيات ---------- */
function wrapCanView(){
  if(typeof canView!=="function"||canView.__igCd) return;
  var o=canView;
  var w=function(page){
    if(page===CP){try{return can("clientTB","view")}catch(e){return false}}
    if(page===SP){try{return can("supplierTB","view")}catch(e){return false}}
    return o.apply(this,arguments);
  };
  w.__igCd=true; w.__orig=o;
  try{canView=w}catch(e){window.canView=w}
}

/* ---------- ربط الشاشة بالتنقل (نفس مدخل شاشات المطابقة في go) ---------- */
function hookRoute(){
  try{
    if(!window.MOD_RECON_PAGES) window.MOD_RECON_PAGES={};
    if(!window.MOD_RECON_PAGES[CP]) window.MOD_RECON_PAGES[CP]={t:CT,w:"عميل",ws:"العملاء",ic:"📊",custDash:true};
    if(typeof window.viewModRecon==="function"&&!window.viewModRecon.__igCd){
      var ov=window.viewModRecon; window.viewModRecon=function(page){return page===CP?viewCust():ov.apply(this,arguments)}; window.viewModRecon.__igCd=true;
    } else if(typeof window.viewModRecon!=="function"){ window.viewModRecon=function(){return viewCust()}; window.viewModRecon.__igCd=true; }
    if(typeof window.renderModRecon==="function"&&!window.renderModRecon.__igCd){
      var orn=window.renderModRecon; window.renderModRecon=function(){return currentPage===CP?renderCust():orn.apply(this,arguments)}; window.renderModRecon.__igCd=true;
    } else if(typeof window.renderModRecon!=="function"){ window.renderModRecon=function(){return renderCust()}; window.renderModRecon.__igCd=true; }
  }catch(e){console.warn("custdash route",e)}
}

function setTitle(page,t,s){
  try{var x=t;try{x=snPageTitle(page,t)||t}catch(e){}document.getElementById("pageTitle").textContent=x;document.getElementById("pageCrumb").textContent=s}catch(e){}
}

/* ---------- لوحة الموردين: تاب الموردين بس ---------- */
var ORIG={};
function wrapSupplierBoard(){
  if(typeof window.viewPartiesDashboard!=="function"||window.viewPartiesDashboard.__igCd) return;
  var ov=window.viewPartiesDashboard, orn=window.renderPartiesDashboard;
  ORIG.view=ov; ORIG.render=orn;
  window.viewPartiesDashboard=function(){
    var st=PS();
    if(currentPage===SP){
      if(st.tab!=="suppliers"){st.tab="suppliers";st.q="";}
      var h=ov.apply(this,arguments);
      setTitle(SP,STt,STs);
      return h.replace(/<div class="pd-tabs pd-noprint">[\s\S]*?<\/div>/,"")
              .replace("📊 لوحة أرصدة العملاء والموردين","🏭 "+STt)
              .replace("الأرصدة والمتأخرات وأعمار الديون —","أرصدة الموردين والمستحقات وأعمار الديون —");
    }
    return ov.apply(this,arguments);
  };
  window.viewPartiesDashboard.__igCd=true;
  if(typeof orn==="function"){
    window.renderPartiesDashboard=function(){
      var r=orn.apply(this,arguments);
      if(currentPage===SP){fixSupNote();markTables();}
      return r;
    };
    window.renderPartiesDashboard.__igCd=true;
  }
}
/* جداول اللوحة على الموبايل زي الكمبيوتر بسكرول، مش كروت */
function markTables(){
  injectCss();
  try{Array.prototype.forEach.call(document.querySelectorAll(".pd table"),function(t){
    t.setAttribute("data-igmx-off","1");
    var pr=t.parentElement;
    if(pr&&!pr.classList.contains("pd-wrap")){var w=document.createElement("div");w.className="pd-wrap cd-wrap";pr.insertBefore(w,t);w.appendChild(t);}
  })}catch(e){}
}
function fixSupNote(){
  try{
    var n=document.querySelector(".pd .pd-note"); if(!n) return;
    n.innerHTML=n.innerHTML.replace(/المتأخرات بتتحسب من أقساط أوامر البيع[^.]*\.\s*/,"")+' <a href="javascript:void(0)" onclick="go(\'supOverdue\')">متأخرات أقساط الموردين في شاشة «متأخرات الموردين»</a>.';
  }catch(e){}
}

/* ---------- التواريخ في جدول التفاصيل يوم/شهر/سنة ---------- */
function wrapRows(){
  if(typeof window.pdRows!=="function"||window.pdRows.__igCd) return;
  var o=window.pdRows;
  window.pdRows=function(){
    var r=o.apply(this,arguments);
    try{
      var box=document.getElementById("pdRows"); if(box){
        var w=document.createTreeWalker(box,4,null),n,L=[];
        while((n=w.nextNode())){if(/\d{4}-\d{2}-\d{2}/.test(n.nodeValue||""))L.push(n)}
        L.forEach(function(x){x.nodeValue=x.nodeValue.replace(/\b(\d{4})-(\d{2})-(\d{2})\b/g,function(m,y,mo,d){return d+"/"+mo+"/"+y})});
      }
    }catch(e){}
    return r;
  };
  window.pdRows.__igCd=true;
}

/* ---------- أزرار تحديث / PDF ---------- */
function wrapButtons(){
  if(window.pdRefresh&&!window.pdRefresh.__igCd){var o=window.pdRefresh;window.pdRefresh=function(){if(currentPage===CP)return go(CP);return o.apply(this,arguments)};window.pdRefresh.__igCd=true}
  if(window.pdPdf&&!window.pdPdf.__igCd){var p=window.pdPdf;window.pdPdf=function(){
    var t=currentPage===CP?CT:currentPage===SP?STt:null;
    if(t&&typeof window.igBodyPdf==="function") return window.igBodyPdf(document.querySelector(".pd"),t);
    return p.apply(this,arguments)};window.pdPdf.__igCd=true}
}

/* ---------- بيانات الإضافات ---------- */
function custEntryOk(e){
  try{if(typeof entryScopeOk==="function"&&!entryScopeOk(e))return false}catch(x){}
  try{if(typeof docCustOk==="function"&&!docCustOk(e))return false}catch(x){}
  return true;
}
function collections(){
  var t=today0(), y=t.getFullYear(), m=t.getMonth();
  var months=[]; for(var i=5;i>=0;i--){var d=new Date(y,m-i,1);months.push({k:ymd(d).slice(0,7),l:MN[d.getMonth()]+" "+d.getFullYear(),v:0})}
  var byK={}; months.forEach(function(x){byK[x.k]=x});
  var cm=months[5].k, pm=months[4].k, prevDay=ymd(new Date(y,m-1,Math.min(t.getDate(),new Date(y,m,0).getDate())));
  var C={cash:0,bank:0,tr:0,n:0,tot:0,prev:0,prevSame:0,months:months};
  (state.treasuryEntries||[]).forEach(function(e){
    if(!e||e.direction!=="in"||!e.customer) return;
    if(e.entryKind==="gl"||e.method==="adjustment") return;
    if(e.status==="returned") return;
    var a=+e.amount||0; if(!(a>0)) return;
    var d=String(e.date||"").slice(0,10); if(!d) return;
    if(!custEntryOk(e)) return;
    var k=d.slice(0,7); if(byK[k]) byK[k].v+=a;
    if(k===cm){C.tot+=a;C.n++; if(e.method==="cash")C.cash+=a; else if(e.method==="transfer_supplier")C.tr+=a; else C.bank+=a;}
    if(k===pm){C.prev+=a; if(d<=prevDay)C.prevSame+=a;}
  });
  ["cash","bank","tr","tot","prev","prevSame"].forEach(function(k){C[k]=rr(C[k])});
  months.forEach(function(x){x.v=rr(x.v)});
  return C;
}
function installments(){
  var t=today0(), t30=new Date(t.getTime()+30*864e5), s30=ymd(t30), s7=ymd(new Date(t.getTime()+7*864e5)), st=ymd(t);
  var R={up:[],up30:0,up7:0,n30:0,late:new Map()};
  try{
    salesInstallmentBaseRows().forEach(function(r){
      if(!(r.remaining>0.004)) return;
      try{if(typeof custOk==="function"&&!custOk(r.customer))return}catch(e){}
      if(r.status==="متأخر"){
        var o=R.late.get(r.customer)||{name:r.customer,amt:0,n:0,days:0};
        o.amt+=r.remaining;o.n++;o.days=Math.max(o.days,r.days||0);R.late.set(r.customer,o);
      } else if(r.status==="قادم"&&r.due&&r.due>=st&&r.due<=s30){
        R.up.push(r); R.up30+=r.remaining; R.n30++; if(r.due<=s7) R.up7+=r.remaining;
      }
    });
  }catch(e){console.warn("custdash inst",e)}
  R.up.sort(function(a,b){return String(a.due).localeCompare(String(b.due))||b.remaining-a.remaining});
  R.up30=rr(R.up30); R.up7=rr(R.up7);
  return R;
}

/* ---------- العرض ---------- */
var QA=[
  ["receipts","all","📋","كل التحصيلات والتسويات"],
  ["settlement","","⚖","تسوية فواتير العملاء"],
  ["clientStatement","","📒","كشف حساب عميل"],
  ["salesInstallments","","💳","الأقساط"],
  ["overdueSummary","","📉","إجمالي المتأخرات"],
  ["collectionCalls","","📞","مكالمات التحصيل"],
  ["dailyCash","","💵","متحصلات اليومية"],
  ["custBalances","","📊","أرصدة العملاء"]
];
window.cdGo=function(p,sc){try{if(sc)window.__txScopeNext=sc}catch(e){}go(p)};
window.cdOpen=function(el){var n=el&&el.getAttribute?el.getAttribute("data-name"):"";if(!n)return;try{tbOpenStatement("clientTB",n)}catch(e){try{toast("تعذر فتح كشف الحساب","err")}catch(x){}}};

function injectCss(){
  if(document.getElementById("cdCss")) return;
  var s=document.createElement("style"); s.id="cdCss";
  s.textContent=
  ".cd-qa{display:flex;flex-wrap:wrap;gap:8px;margin-bottom:14px}"+
  ".cd-qa button{display:inline-flex;align-items:center;gap:6px;border:1px solid var(--line);background:var(--card);border-radius:10px;padding:8px 12px;font-weight:700;font-size:13px;color:var(--text);cursor:pointer}"+
  ".cd-qa button:hover{border-color:#D4A017;background:#fffaf0}"+
  ".cd-qa button span{font-size:15px}"+
  ".cd-sec{font-size:13px;font-weight:800;color:var(--text-dim);margin:4px 2px 8px}"+
  ".cd-bars{display:flex;flex-direction:column;gap:8px}"+
  ".cd-bars .r{display:grid;grid-template-columns:110px 1fr auto;gap:10px;align-items:center}"+
  ".cd-bars .l{font-size:12.5px;font-weight:700;white-space:nowrap;line-height:1.25}"+
  ".cd-bars .l small{display:block;font-size:10.5px;font-weight:600;color:var(--text-dim)}"+
  ".cd-bars .b{height:16px;background:var(--bg-3);border-radius:6px;overflow:hidden}"+
  ".cd-bars .b i{display:block;height:100%;background:linear-gradient(90deg,#C48F10,#F4C542);border-radius:6px}"+
  ".cd-bars .r.now .b i{background:linear-gradient(90deg,#1f7a4c,#3fae74)}"+
  ".cd-bars .a{font-size:12px;direction:ltr;font-variant-numeric:tabular-nums;color:var(--text-dim);min-width:96px;text-align:left}"+
  ".cd-more{margin-top:10px;font-size:12px;color:var(--text-dim);display:flex;gap:8px;align-items:center;flex-wrap:wrap}"+
  ".cd-more button{border:1px solid var(--line);background:transparent;border-radius:8px;padding:5px 10px;font-weight:700;font-size:12px;cursor:pointer}"+
  "@media(max-width:760px){.cd-qa{flex-wrap:nowrap;overflow-x:auto;padding-bottom:4px}.cd-qa button{white-space:nowrap;flex:0 0 auto}.cd-bars .r{grid-template-columns:86px 1fr auto}.cd-bars .a{min-width:80px}}"+
  ".pd .cd-wrap{overflow-x:auto;border:0;border-radius:0}"+
  "@media print{.cd-qa{display:none!important}}";
  document.head.appendChild(s);
}

function viewCust(){
  injectCss();
  try{document.body.classList.add("page-"+SP)}catch(e){}
  setTitle(CP,CT,CS);
  var allowed=false; try{allowed=can("clientTB","view")}catch(e){}
  if(!allowed) return '<div class="pd" dir="rtl"><div class="pd-card pd-empty">لا تملك صلاحية عرض أرصدة العملاء</div></div>';
  var st=PS(); if(st.tab!=="clients"){st.tab="clients";st.q="";}
  var qa=QA.filter(function(q){return canV(q[0])}).map(function(q){return '<button type="button" onclick="cdGo(\''+q[0]+'\',\''+q[1]+'\')"><span>'+q[2]+'</span>'+q[3]+'</button>'}).join("");
  var h="";
  try{h=(ORIG.view||window.viewPartiesDashboard)()}catch(e){h='<div class="pd" dir="rtl"><div id="pdBody"></div></div>'}
  return h.replace(/<div class="pd-tabs pd-noprint">[\s\S]*?<\/div>/,"")
    .replace("📊 لوحة أرصدة العملاء والموردين","👥 "+CT)
    .replace(/<small>[\s\S]*?<\/small>/,'<small>'+CS+'</small>')
    .replace('<div id="pdBody"></div>',(qa?'<div class="cd-qa pd-noprint">'+qa+'</div>':'')+'<div id="pdBody"></div>');
}

function kpi(color,t,v,s,unit){
  return '<div class="pd-kpi" style="--kc:'+color+'"><div class="t">'+t+'</div><div class="v">'+v+'<em>'+esc(unit==null?cur():unit)+'</em></div><div class="s">'+s+'</div></div>';
}

function renderCust(){
  if(currentPage!==CP) return;
  var el=document.getElementById("pdBody"); if(!el) return;
  var st=PS(); st.tab="clients";
  var saved=currentPage;
  try{currentPage=SP; (ORIG.render||window.renderPartiesDashboard)()}catch(e){console.warn("custdash base",e)}finally{currentPage=saved}
  try{
    var C=collections(), I=installments();
    // كروت إضافية
    var diff=C.tot-C.prevSame, cmpTxt=C.prevSame>0.005?(diff>=0?"أعلى":"أقل")+" بـ "+fm(Math.abs(diff),0)+" من نفس الفترة الشهر اللي فات":"الشهر اللي فات كله: "+fm(C.prev,0);
    var parts=[]; if(C.cash>0.005)parts.push("نقدي "+fm(C.cash,0)); if(C.bank>0.005)parts.push("بنكي وشيكات "+fm(C.bank,0)); if(C.tr>0.005)parts.push("تحويل لمورد "+fm(C.tr,0));
    var k2=[
      kpi("#1f7a4c","تحصيلات الشهر ده ("+MN[today0().getMonth()]+")",fm(C.tot,0),(C.n+" حركة"+(parts.length?" · "+parts.join(" · "):""))+"<br>"+cmpTxt),
      kpi("#B8891A","أقساط مستحقة خلال 30 يوم",fm(I.up30,0),I.n30+" قسط · منها خلال 7 أيام: "+fm(I.up7,0))
    ];
    var kp=el.querySelector(".pd-kpis");
    if(kp){var tmp=document.createElement("div");tmp.innerHTML=k2.join("");var after=kp.children[0]||null;
      Array.prototype.slice.call(tmp.children).reverse().forEach(function(n){n.classList.add("cd-kpi");kp.insertBefore(n,after?after.nextSibling:kp.firstChild)});}

    // المستحق خلال 30 يوم
    var MAXU=12, up=I.up.slice(0,MAXU);
    var upRows=up.map(function(r){
      return '<tr class="cl" data-name="'+esc(r.customer)+'" onclick="cdOpen(this)"><td>'+dmy(r.due)+'</td><td><b>'+esc(r.customer)+'</b></td><td>'+esc(r.orderNo||"—")+'</td><td>'+esc(r.label||"")+'</td><td class="n">'+fm(r.remaining,2)+'</td></tr>';
    }).join("");
    var upCard='<div class="pd-card"><h3>⏰ أقساط مستحقة خلال 30 يوم</h3><div class="sub">من النهاردة لحد '+dmy(ymd(new Date(today0().getTime()+30*864e5)))+' — اضغط على العميل لفتح كشف الحساب</div>'+
      (up.length?'<div class="pd-wrap"><table class="pd-tbl"><thead><tr><th>الاستحقاق</th><th>العميل</th><th>أمر البيع</th><th>القسط</th><th class="n">المتبقي</th></tr></thead><tbody>'+upRows+
        '<tr class="tot"><td></td><td>الإجمالي ('+I.n30+' قسط)</td><td></td><td></td><td class="n">'+fm(I.up30,2)+'</td></tr></tbody></table></div>'+
        (I.up.length>MAXU?'<div class="cd-more">ومعاهم '+(I.up.length-MAXU)+' قسط كمان <button type="button" class="pd-noprint" onclick="cdGo(\'salesInstallments\',\'\')">فتح شاشة الأقساط</button></div>':'')
       :'<div class="pd-empty">مفيش أقساط مستحقة خلال الـ 30 يوم الجايين</div>')+'</div>';

    // أكبر المتأخرين
    var late=Array.from(I.late.values()).sort(function(a,b){return b.amt-a.amt}).slice(0,10), lateT=Array.from(I.late.values()).reduce(function(a,o){return a+o.amt},0);
    var lateRows=late.map(function(o,i){
      return '<tr class="cl" data-name="'+esc(o.name)+'" onclick="cdOpen(this)"><td>'+(i+1)+'</td><td><b>'+esc(o.name)+'</b></td><td class="n">'+o.n+'</td><td><span class="pd-chip '+(o.days>90?'r':o.days>30?'y':'g')+'">'+o.days+' يوم</span></td><td class="n" style="color:#c0392b;font-weight:700">'+fm(o.amt,2)+'</td></tr>';
    }).join("");
    var lateCard='<div class="pd-card"><h3>🚨 أكبر العملاء في متأخرات الأقساط</h3><div class="sub">الأقساط اللي عدّى ميعادها وما اتسددتش — نفس حساب شاشة الأقساط</div>'+
      (late.length?'<div class="pd-wrap"><table class="pd-tbl"><thead><tr><th>#</th><th>العميل</th><th class="n">عدد الأقساط</th><th>أقدم تأخير</th><th class="n">المتأخر</th></tr></thead><tbody>'+lateRows+
        '<tr class="tot"><td></td><td>إجمالي المتأخرات ('+I.late.size+' عميل)</td><td></td><td></td><td class="n">'+fm(lateT,2)+'</td></tr></tbody></table></div>'+
        (I.late.size>10?'<div class="cd-more">ومعاهم '+(I.late.size-10)+' عميل كمان <button type="button" class="pd-noprint" onclick="cdGo(\'overdueSummary\',\'\')">فتح إجمالي المتأخرات</button></div>':'')
       :'<div class="pd-empty">مفيش أقساط متأخرة</div>')+'</div>';

    // التحصيل آخر 6 شهور
    var mx=Math.max.apply(null,C.months.map(function(x){return x.v}).concat([1]));
    var bars=C.months.map(function(x,i){return '<div class="r'+(i===5?' now':'')+'"><div class="l">'+x.l+(i===5?'<small>لحد النهاردة</small>':'')+'</div><div class="b"><i style="width:'+(x.v/mx*100)+'%"></i></div><div class="a">'+fm(x.v,0)+'</div></div>'}).join("");
    var avg=C.months.slice(0,5).reduce(function(a,x){return a+x.v},0)/5;
    var colCard='<div class="pd-card"><h3>📈 التحصيل آخر 6 شهور</h3><div class="sub">نقدي وبنكي وشيكات مستلمة وتحويلات لموردين (من غير التسويات والشيكات المرتدة) — متوسط الـ 5 شهور اللي فاتوا '+fm(avg,0)+' '+esc(cur())+'</div><div class="cd-bars">'+bars+'</div></div>';

    var gA=document.createElement("div"); gA.className="pd-grid cd-grid"; gA.innerHTML=upCard+lateCard;
    var gC=document.createElement("div"); gC.className="cd-col"; gC.style.marginBottom="14px"; gC.innerHTML=colCard;
    var g1=el.querySelector(".pd-grid");
    if(g1&&g1.parentNode){g1.parentNode.insertBefore(gA,g1); g1.parentNode.insertBefore(gC,g1.nextSibling);}
    else {el.appendChild(gA); el.appendChild(gC);}
  }catch(e){console.warn("custdash extras",e)}
  markTables();
}

/* ---------- التركيب ---------- */
function install(){patchNav();wrapCanView();hookRoute();wrapSupplierBoard();wrapRows();wrapButtons();try{if(typeof renderNav==="function")renderNav()}catch(e){}}
install(); setTimeout(install,1500); setTimeout(install,5000);
window.__igCustDash={collections:collections,installments:installments};
})();
