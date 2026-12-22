
/* ===== توقع التدفق النقدي 90 يوم — قراءة فقط (مفيش تعديل على أي بيانات) =====
   السيولة الحالية = رصيد البنوك + الخزن (نفس منطق الداشبورد). الداخل = أقساط العملاء المتبقية حسب ميعاد الاستحقاق + شيكات العملاء غير المخصصة لأقساط.
   الخارج = الشيكات الصادرة للموردين حسب تاريخ الاستحقاق. شيكات العملاء المخصصة لأقساط مش بتتحسب تاني (متحسبة جوه القسط). */
(function(){
"use strict";
var CS=window.__cfState={cash:null,busy:false,err:false,ts:0,od:false};
var BKT=[
  {k:"now",l:"متأخر / مستحق الآن",min:-1e9,max:-1},
  {k:"w1",l:"خلال 7 أيام",min:0,max:7},
  {k:"d30",l:"8 – 30 يوم",min:8,max:30},
  {k:"d60",l:"31 – 60 يوم",min:31,max:60},
  {k:"d90",l:"61 – 90 يوم",min:61,max:90}
];
var DONE_IN=["collected","returned","guarantee","endorsed","endorsed_out"], DONE_OUT=["collected","returned","guarantee","endorsed_out"];
function esc(s){return escapeHtml(s);}
function rr(n){return igR2(n);}
function fm(n,d){return (+n||0).toLocaleString("en-US",{minimumFractionDigits:d==null?0:d,maximumFractionDigits:d==null?0:d});}
function cur(){return (state.settings&&state.settings.currency)||"ج.م";}
function dayDiff(due){
  if(!due) return null; var x=new Date(String(due).slice(0,10)+"T00:00:00"); if(isNaN(x.getTime())) return null;
  var t=new Date(); t.setHours(0,0,0,0); return Math.round((x-t)/86400000);
}
function bucketIdx(d){ if(d==null) return -1; if(d>90) return 5; for(var i=0;i<BKT.length;i++){ if(d>=BKT[i].min&&d<=BKT[i].max) return i; } return -1; }
function compute(){
  var inst=[0,0,0,0,0], chIn=[0,0,0,0,0], chOut=[0,0,0,0,0], memo={far:0,nodate:0,nodateOut:0,farOut:0,allocCh:0,allocN:0};
  var topIn=[], topOut=[];
  try{
    salesInstallmentBaseRows().forEach(function(r){
      if(!(r.remaining>0.004)) return;
      var d=dayDiff(r.due); if(d==null){ memo.nodate+=r.remaining; return; }
      var i=bucketIdx(d); if(i===5){ memo.far+=r.remaining; return; } if(i<0) return;
      inst[i]+=r.remaining; topIn.push({d:d,party:r.customer,amt:r.remaining,what:"قسط · أمر "+r.orderNo+" · "+r.label,due:r.due});
    });
  }catch(e){ console.error(e); }
  (Array.isArray(state.treasuryEntries)?state.treasuryEntries:[]).forEach(function(e){
    if(!e||e.method!=="bank") return;
    var amt=+e.amount||0; if(!(amt>0)) return;
    try{ if(typeof entryScopeOk==="function"&&!entryScopeOk(e)) return; }catch(x){}
    if(e.direction==="in"){
      if(DONE_IN.indexOf(String(e.status||""))>=0) return;
      var al=(e.allocations||[]).reduce(function(s,a){return s+(+a.amount||0);},0);
      if(al>0.004){ memo.allocCh+=Math.min(al,amt); memo.allocN++; }
      var un=amt-al; if(un<=0.004) return;
      var d=dayDiff(e.dueDate); if(d==null){ memo.nodate+=un; return; }
      var i=bucketIdx(d); if(i===5){ memo.far+=un; return; } if(i<0) return;
      chIn[i]+=un; topIn.push({d:d,party:e.customer||"—",amt:un,what:"شيك عميل · "+(e.refNo||e.no||"—"),due:e.dueDate});
    } else if(e.direction==="out"){
      if(DONE_OUT.indexOf(String(e.status||""))>=0) return;
      var d2=dayDiff(e.dueDate); if(d2==null){ memo.nodateOut+=amt; return; }
      var i2=bucketIdx(d2); if(i2===5){ memo.farOut+=amt; return; } if(i2<0) return;
      chOut[i2]+=amt; topOut.push({d:d2,party:e.supplier||"—",amt:amt,what:"شيك صادر · "+(e.refNo||e.no||"—"),due:e.dueDate});
    }
  });
  var supDebt=null; try{ if(window.__pdCompute&&canView("supplierTB")) supDebt=window.__pdCompute("suppliers").tot.debt; }catch(e){}
  return {inst:inst.map(rr),chIn:chIn.map(rr),chOut:chOut.map(rr),memo:memo,topIn:topIn,topOut:topOut,supDebt:supDebt};
}
function project(d){
  var open=(CS.cash&&!CS.err)?CS.cash.total:0, run=open, rows=[];
  for(var i=0;i<5;i++){
    var inc=d.inst[i]+d.chIn[i], out=d.chOut[i];
    var cin=(i===0&&!CS.od)?0:inc;              // متأخرات العملاء مش بتتحسب إلا بتفعيل الخيار
    var net=cin-out; run+=net; rows.push({inc:inc,cin:cin,out:out,net:net,close:rr(run)});
  }
  var firstNeg=-1; for(var j=0;j<rows.length;j++){ if(rows[j].close<-0.004){ firstNeg=j; break; } }
  return {open:open,rows:rows,firstNeg:firstNeg};
}
function injectCss(){
  if(document.getElementById("cfCss")) return;
  var s=document.createElement("style"); s.id="cfCss";
  s.textContent=
".cf{direction:rtl}.cf-head{display:flex;flex-wrap:wrap;align-items:center;gap:10px;margin-bottom:14px}.cf-head h2{margin:0;font-size:20px;font-weight:800}.cf-head small{display:block;color:var(--text-dim);font-size:12px;margin-top:2px}.cf-sp{flex:1}"+
".cf-kpis{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:12px;margin-bottom:14px}"+
".cf-kpi{background:var(--card);border:1px solid var(--line);border-radius:14px;padding:14px 16px;position:relative;overflow:hidden}.cf-kpi::before{content:'';position:absolute;inset-block:0;inset-inline-start:0;width:4px;background:var(--kc,#D4A017)}"+
".cf-kpi .t{font-size:12px;color:var(--text-dim);font-weight:700}.cf-kpi .v{font-size:22px;font-weight:800;margin:4px 0 2px;color:var(--kc,var(--text));font-variant-numeric:tabular-nums}.cf-kpi .v em{font-style:normal;font-size:12px;font-weight:600;color:var(--text-dim);margin-inline-start:4px}.cf-kpi .s{font-size:11.5px;color:var(--text-dim)}"+
".cf-grid{display:grid;grid-template-columns:1fr 1fr;gap:14px;margin-bottom:14px}.cf-card{background:var(--card);border:1px solid var(--line);border-radius:14px;padding:16px;min-width:0;margin-bottom:14px}.cf-grid .cf-card{margin-bottom:0}"+
".cf-card h3{margin:0 0 2px;font-size:15px;font-weight:800}.cf-card .sub{font-size:11.5px;color:var(--text-dim);margin-bottom:12px;line-height:1.7}"+
".cf-wrap{overflow-x:auto;border:1px solid var(--line);border-radius:12px}.cf-tbl{width:100%;border-collapse:collapse;font-size:13px}"+
".cf-tbl th{background:var(--bg-3);color:var(--gold-text);font-weight:800;padding:9px 10px;text-align:right;border-bottom:1px solid var(--line);white-space:nowrap;font-size:12px}.cf-tbl td{padding:8px 10px;border-bottom:1px solid var(--line);white-space:nowrap}"+
".cf-tbl td.n,.cf-tbl th.n{text-align:left;font-variant-numeric:tabular-nums;direction:ltr}.cf-tbl td.z{color:#b5ad99}.cf-tbl tr.sec td{background:var(--bg-3);font-weight:800;color:var(--gold-text)}.cf-tbl tr.tot td{background:var(--sidebar-bg);font-weight:800}.cf-tbl .neg{color:#b42318}.cf-tbl .pos{color:#1f7a4c}"+
".cf-bars{display:flex;align-items:flex-end;gap:10px;height:170px;padding:8px 4px 0;border-bottom:1px solid var(--line-2);position:relative}.cf-bar{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;height:100%;min-width:0}.cf-bar i{display:block;width:70%;max-width:64px;border-radius:7px 7px 0 0;background:#1f7a4c}.cf-bar i.neg{background:#c0392b}.cf-bar b{font-size:11.5px;font-variant-numeric:tabular-nums;direction:ltr;margin-bottom:4px;white-space:nowrap}.cf-lbls{display:flex;gap:10px;padding:6px 4px 0}.cf-lbls span{flex:1;text-align:center;font-size:11px;color:var(--text-dim);min-width:0}"+
".cf-list{display:flex;flex-direction:column;gap:2px}.cf-row{display:grid;grid-template-columns:1fr auto;gap:8px;padding:8px 2px;border-bottom:1px solid var(--line);align-items:center}.cf-row .a{min-width:0}.cf-row .a b{display:block;font-size:13px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.cf-row .a small{color:var(--text-dim);font-size:11.5px}.cf-row .m{font-variant-numeric:tabular-nums;direction:ltr;font-weight:700;font-size:13px;text-align:left}"+
".cf-note{font-size:11.5px;color:var(--text-dim);line-height:1.8}.cf-chip{display:inline-block;padding:2px 9px;border-radius:20px;font-size:11.5px;font-weight:700}.cf-chip.r{background:#fbe3df;color:#8f2418}.cf-chip.g{background:#dcf1e5;color:#175c3a}.cf-chip.y{background:#fbf0cf;color:#7a5c0b}"+
".cf-opt{display:inline-flex;align-items:center;gap:6px;font-size:13px;font-weight:600}.cf-empty{padding:24px;text-align:center;color:var(--text-dim)}"+
"@media(max-width:900px){.cf-grid{grid-template-columns:1fr}}@media(max-width:640px){.cf-kpis{grid-template-columns:1fr 1fr;gap:8px}.cf-kpi{padding:10px 11px}.cf-kpi .v{font-size:17px}.cf-kpi .t,.cf-kpi .s{font-size:10.5px}.cf-head h2{font-size:17px}.cf-card{padding:12px}.cf-bars{height:140px;gap:6px}.cf-lbls{gap:6px}.cf-lbls span{font-size:9.5px}.cf-bar b{font-size:10px}}"+
"@media print{.cf-noprint{display:none!important}.cf-card,.cf-kpi{break-inside:avoid}}";
  document.head.appendChild(s);
}
window.viewCashForecast=function(){
  injectCss();
  return '<div class="cf" dir="rtl"><div class="cf-head"><div><h2>📈 توقع التدفق النقدي — 90 يوم</h2><small>السيولة الحالية + الأقساط والشيكات حسب ميعاد الاستحقاق — قراءة فقط</small></div><div class="cf-sp"></div>'+
    '<label class="cf-opt cf-noprint"><input type="checkbox" onchange="cfOd(this.checked)"'+(CS.od?" checked":"")+'> احتساب متأخرات العملاء كأنها هتتحصل خلال 7 أيام</label>'+
    '<button type="button" class="btn ghost cf-noprint" onclick="cfRefresh()">🔄 تحديث</button>'+
    '<button type="button" class="btn ghost cf-noprint" onclick="cfExport()">⬇ Excel</button>'+'<button type="button" class="btn ghost cf-noprint" onclick="cfPdf()">👁 عرض PDF</button>'+
    '<button type="button" class="btn ghost cf-noprint" onclick="window.print()">🖨 طباعة</button></div><div id="cfBody"></div></div>';
};
function loadCash(force){
  if(CS.busy) return;
  if(!force&&CS.cash&&Date.now()-CS.ts<60000) return;
  CS.busy=true; CS.err=false;
  (async function(){
    try{
      var tot=0, parts={};
      for(var k of ["bank","safe"]){
        var ok=false; try{ ok=canView(k==="bank"?"bankStatement":"safeStatement"); }catch(e){}
        if(!ok){ parts[k]=null; continue; }
        var r=await dxTreasuryTotal(k); parts[k]=r.total; tot+=r.total;
      }
      CS.cash={total:rr(tot),bank:parts.bank,safe:parts.safe}; CS.ts=Date.now();
    }catch(e){ console.error(e); CS.err=true; }
    CS.busy=false;
    if(currentPage==="cashForecast") renderCashForecast(true);
  })();
}
function kpi(c,t,v,s){ return '<div class="cf-kpi" style="--kc:'+c+'"><div class="t">'+t+'</div><div class="v">'+v+'<em>'+esc(cur())+'</em></div><div class="s">'+s+'</div></div>'; }
function cls(v){ return v<-0.004?"neg":(v>0.004?"pos":""); }
function cellv(v,sign){ return Math.abs(v)<0.005?'<td class="n z">—</td>':'<td class="n '+(sign?cls(v):'')+'">'+fm(v,0)+'</td>'; }
var LAST=null;
window.renderCashForecast=function(fromLoad){
  if(currentPage!=="cashForecast") return;
  var el=document.getElementById("cfBody"); if(!el) return;
  if(!fromLoad) loadCash(false);
  var d; try{ d=compute(); }catch(e){ console.error(e); el.innerHTML='<div class="cf-card cf-empty">تعذر حساب التوقع — '+esc(e.message||e)+'</div>'; return; }
  var p=project(d); LAST={d:d,p:p};
  var waiting=(!CS.cash&&!CS.err);
  var in30=0,out30=0; for(var i=1;i<=2;i++){ in30+=p.rows[i].cin; out30+=p.rows[i].out; }
  var now=p.rows[0]; in30+=now.cin; out30+=now.out;
  var cashTxt=waiting?'…':fm(p.open,0);
  var k=[];
  k.push(kpi("#B8891A","السيولة الحالية (بنوك + خزن)",cashTxt,CS.err?"تعذّر حساب الرصيد":(waiting?"جاري حساب الرصيد…":(CS.cash&&CS.cash.bank!=null?"بنوك "+fm(CS.cash.bank,0):"")+(CS.cash&&CS.cash.safe!=null?" · خزن "+fm(CS.cash.safe,0):""))));
  k.push(kpi("#1f7a4c","داخل متوقع خلال 30 يوم",fm(in30,0),"أقساط + شيكات عملاء"+(CS.od?"":" (من غير المتأخر)")));
  k.push(kpi("#c0392b","خارج متوقع خلال 30 يوم",fm(out30,0),"شيكات صادرة للموردين"));
  k.push(kpi(p.rows[4].close<0?"#c0392b":"#2b6cb0","الرصيد المتوقع بعد 90 يوم",fm(p.rows[4].close,0),p.firstNeg>=0?"⚠ عجز متوقع: "+BKT[p.firstNeg].l:"لا يوجد عجز متوقع"));
  var mx=Math.max.apply(null,p.rows.map(function(r){return Math.abs(r.close);}).concat([p.open?Math.abs(p.open):0,1]));
  var bars=p.rows.map(function(r){var h=Math.max(3,Math.round(Math.abs(r.close)/mx*130)); return '<div class="cf-bar"><b>'+fm(r.close,0)+'</b><i class="'+(r.close<0?'neg':'')+'" style="height:'+h+'px"></i></div>';}).join("");
  var lbls=BKT.map(function(b){return '<span>'+b.l+'</span>';}).join("");
  var head='<th>البند</th>'+BKT.map(function(b){return '<th class="n">'+b.l+'</th>';}).join("");
  function row(label,arr,sign){ return '<tr><td>'+label+'</td>'+arr.map(function(v){return cellv(v,sign);}).join("")+'</tr>'; }
  var tbl='<tr class="sec"><td colspan="6">الداخل</td></tr>'+
    row("أقساط العملاء المستحقة",d.inst)+row("شيكات عملاء غير مخصصة لأقساط",d.chIn)+
    '<tr><td><b>إجمالي الداخل'+(CS.od?'':' (المتأخر غير محسوب)')+'</b></td>'+p.rows.map(function(r){return '<td class="n"><b>'+fm(r.cin,0)+'</b></td>';}).join("")+'</tr>'+
    '<tr class="sec"><td colspan="6">الخارج</td></tr>'+row("شيكات صادرة للموردين",d.chOut)+
    '<tr class="tot"><td>صافي الحركة</td>'+p.rows.map(function(r){return '<td class="n '+cls(r.net)+'">'+fm(r.net,0)+'</td>';}).join("")+'</tr>'+
    '<tr class="tot"><td>الرصيد المتوقع (بعد الفترة)</td>'+p.rows.map(function(r){return '<td class="n '+cls(r.close)+'">'+fm(r.close,0)+'</td>';}).join("")+'</tr>';
  var chart='<div class="cf-card"><h3>الرصيد المتوقع بعد كل فترة</h3><div class="sub">يبدأ من السيولة الحالية '+(waiting?'':'('+fm(p.open,0)+' '+esc(cur())+')')+' ويضيف صافي كل فترة تراكميًا</div><div class="cf-bars">'+bars+'</div><div class="cf-lbls">'+lbls+'</div></div>';
  var table='<div class="cf-card"><h3>جدول التوقع</h3><div class="sub">المبالغ بالـ'+esc(cur())+'. «متأخر / مستحق الآن» = أقساط وشيكات عدّى ميعادها.</div><div class="cf-wrap"><table class="cf-tbl"><thead><tr>'+head+'</tr></thead><tbody>'+tbl+'</tbody></table></div></div>';
  function lst(a,col){ a=a.slice().sort(function(x,y){return x.d-y.d;}).slice(0,10); return a.length?a.map(function(r){
    var t=r.d<0?"فات بـ "+(-r.d)+" يوم":(r.d===0?"النهاردة":"بعد "+r.d+" يوم");
    return '<div class="cf-row"><div class="a"><b>'+esc(r.party)+'</b><small>'+esc(r.what)+' · '+esc(String(r.due||"").slice(0,10))+' · '+t+'</small></div><div class="m" style="color:'+col+'">'+fm(r.amt,0)+'</div></div>'; }).join(""):'<div class="cf-empty">لا توجد بنود</div>'; }
  var lists='<div class="cf-grid"><div class="cf-card"><h3>🟢 أقرب مستحقات العملاء</h3><div class="sub">أقرب 10 أقساط وشيكات</div><div class="cf-list">'+lst(d.topIn,"#1f7a4c")+'</div></div>'+
    '<div class="cf-card"><h3>🔴 أقرب مدفوعات الموردين</h3><div class="sub">أقرب 10 شيكات صادرة</div><div class="cf-list">'+lst(d.topOut,"#c0392b")+'</div></div></div>';
  var m=d.memo, notes=[];
  if(m.allocN>0) notes.push("شيكات عملاء مخصصة لأقساط ("+m.allocN+" شيك · "+fm(m.allocCh,0)+") متحسبة جوه الأقساط ومش بتتكرر.");
  if(m.nodate>0) notes.push("مستحقات عملاء بدون تاريخ استحقاق (مش داخلة): "+fm(m.nodate,0));
  if(m.far>0) notes.push("مستحقات عملاء بعد 90 يوم (مش داخلة): "+fm(m.far,0));
  if(m.nodateOut>0) notes.push("شيكات صادرة بدون تاريخ استحقاق (مش داخلة): "+fm(m.nodateOut,0));
  if(m.farOut>0) notes.push("شيكات صادرة بعد 90 يوم (مش داخلة): "+fm(m.farOut,0));
  if(d.supDebt!=null&&d.supDebt>0.005) notes.push("مستحقات موردين مفتوحة حسب كشف الحساب (إجمالي، بدون ميعاد سداد محدد وغير داخلة في التوقع): "+fm(d.supDebt,0)+" — اللي منها شيكات صادرة داخل في التوقع.");
  notes.push("مفيش رواتب ولا مصروفات ثابتة في التوقع لأنها مش مسجلة بمواعيد؛ التوقع للأقساط والشيكات المعروفة بس.");
  var nt='<div class="cf-card"><h3>ملاحظات الحساب</h3><div class="cf-note">'+notes.map(function(x){return '• '+esc(x);}).join('<br>')+'</div></div>';
  el.innerHTML='<div class="cf-kpis">'+k.join("")+'</div>'+chart+table+lists+nt;
};
window.cfRefresh=function(){ CS.cash=null; loadCash(true); renderCashForecast(true); };
window.cfOd=function(v){ CS.od=!!v; renderCashForecast(true); };
window.cfExport=function(){
  try{
    if(!LAST) return; var d=LAST.d,p=LAST.p;
    var aoa=[["توقع التدفق النقدي 90 يوم","السيولة الحالية",p.open],[],["البند"].concat(BKT.map(function(b){return b.l;}))];
    aoa.push(["أقساط العملاء المستحقة"].concat(d.inst)); aoa.push(["شيكات عملاء غير مخصصة لأقساط"].concat(d.chIn));
    aoa.push(["إجمالي الداخل (محسوب)"].concat(p.rows.map(function(r){return r.cin;}))); aoa.push(["شيكات صادرة للموردين"].concat(d.chOut));
    aoa.push(["صافي الحركة"].concat(p.rows.map(function(r){return r.net;}))); aoa.push(["الرصيد المتوقع"].concat(p.rows.map(function(r){return r.close;})));
    var ws=XLSX.utils.aoa_to_sheet(aoa), wb=XLSX.utils.book_new(); ws["!cols"]=[{wch:34}].concat(BKT.map(function(){return {wch:20};})); wb.Workbook={Views:[{RTL:true}]};
    XLSX.utils.book_append_sheet(wb,ws,"توقع التدفق"); XLSX.writeFile(igXlsxPolish(wb),"cash_forecast_"+new Date().toISOString().slice(0,10)+".xlsx");
  }catch(e){ toast("تعذر التصدير","err"); }
};
// (v11/F6) PDF نصي متجه للتوقعات النقدية — نفس بيانات cfExport
window.cfPdf=function(){
  try{
    if(!LAST) return toast("حدّث التوقع أولاً","err");
    var d=LAST.d, p=LAST.p;
    var head='<th>البند</th>'+BKT.map(function(b){ return '<th class="n">'+esc(b.l)+'</th>'; }).join("");
    function row(label,arr){ return '<tr><td>'+label+'</td>'+arr.map(function(v){ return '<td class="n">'+fm(v,0)+'</td>'; }).join("")+'</tr>'; }
    var tbl=row("أقساط العملاء المستحقة",d.inst)+row("شيكات عملاء غير مخصصة لأقساط",d.chIn)
      +'<tr><td><b>إجمالي الداخل (محسوب)</b></td>'+p.rows.map(function(r){ return '<td class="n"><b>'+fm(r.cin,0)+'</b></td>'; }).join("")+'</tr>'
      +row("شيكات صادرة للموردين",d.chOut)
      +'<tr><td><b>صافي الحركة</b></td>'+p.rows.map(function(r){ return '<td class="n"><b>'+fm(r.net,0)+'</b></td>'; }).join("")+'</tr>'
      +'<tr><td><b>الرصيد المتوقع</b></td>'+p.rows.map(function(r){ return '<td class="n"><b>'+fm(r.close,0)+'</b></td>'; }).join("")+'</tr>';
    var tableHtml='<table class="rprt-tbl"><thead><tr>'+head+'</tr></thead><tbody>'+tbl+'</tbody></table>';
    openReportPreview(igProReportHtml({emoji:"📈",title:"التوقعات النقدية",titleEn:"CASH FORECAST",sub:"السيولة الحالية: "+fm(p.open,0)+" "+esc(cur()),filters:[],kpis:[{lbl:"السيولة الحالية",val:fm(p.open,0)},{lbl:"الرصيد المتوقع بعد 90 يوم",val:fm(p.rows[p.rows.length-1].close,0)}],tableHtml:tableHtml}),"التوقعات النقدية","cash-forecast");
  }catch(e){ toast("تعذّر إنشاء PDF: "+(e&&e.message||e),"err"); }
};
})();
