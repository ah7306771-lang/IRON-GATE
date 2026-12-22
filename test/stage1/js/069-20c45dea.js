
/* ===== تحليل الربحية — قراءة فقط =====
   المبيعات = صافي المبيعات قبل الضريبة (نفس أساس الداشبورد)، التكلفة = سعر الشراء بعد فصل ضريبة المدخلات (igBuyItemNet).
   الربح = المبيعات − التكلفة (هامش تجاري قبل المصروفات العامة والنقل). مرتجعات المبيعات بتتخصم. */
(function(){
"use strict";
var PS=window.__pfState={by:"order",per:"ytd",from:"",to:"",q:"",sort:"profit",loss:false};
var BYS=[["order","أمر البيع"],["shipment","البوليصة"],["customer","العميل"],["supplier","المورد"],["item","الصنف"]];
var PERS=[["all","كل الفترة"],["m0","الشهر الحالي"],["m1","الشهر السابق"],["m3","آخر 3 شهور"],["ytd","السنة الحالية"],["m12","آخر 12 شهر"],["custom","فترة محددة"]];
var LAST=null;
function esc(s){return escapeHtml(s);}
function rr(n){return igR2(n);}
function fm(n,d){return (+n||0).toLocaleString("en-US",{minimumFractionDigits:d==null?0:d,maximumFractionDigits:d==null?0:d});}
function cur(){return (state.settings&&state.settings.currency)||"ج.م";}
function iso(d){return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0");}
function range(){
  var n=new Date(), y=n.getFullYear(), m=n.getMonth(), p=PS.per;
  if(p==="all") return ["",""]; if(p==="m0") return [iso(new Date(y,m,1)),iso(new Date(y,m+1,0))];
  if(p==="m1") return [iso(new Date(y,m-1,1)),iso(new Date(y,m,0))]; if(p==="m3") return [iso(new Date(y,m-2,1)),iso(n)];
  if(p==="ytd") return [y+"-01-01",iso(n)]; if(p==="m12") return [iso(new Date(y,m-11,1)),iso(n)];
  return [PS.from||"",PS.to||""];
}
function orderNo(s,orders){
  var no=String(s.saleOrderNo||"").trim(); if(no) return no;
  var o=orders.find(function(x){return String(x.id)===String(s.saleOrderId);}); return o?String(o.orderNo||""):"";
}
function compute(){
  var rg=range(), orders=Array.isArray(state.saleOrders)?state.saleOrders:[], map=new Map(), tot={s:0,c:0,w:0};
  (Array.isArray(state.shipments)?state.shipments:[]).forEach(function(s){
    try{ if(typeof scopeDocOk==="function"&&!scopeDocOk(s)) return; }catch(e){}
    var dt=String(s.date||"").slice(0,10); if(rg[0]&&dt<rg[0]) return; if(rg[1]&&dt>rg[1]) return;
    var sign=s.isReturn?-1:1;
    (s.items||[]).forEach(function(it){
      var a=supplyAmounts(s,it), sale=sign*(+a.subtotal||0), buy=sign*igBuyItemNet(s,+a.buyTotal||0), w=sign*(+it.actualWeight||0);
      var key,label,sub;
      if(PS.by==="order"){ var no=orderNo(s,orders)||"—"; key="o"+no; label="أمر "+no; sub=s.customer||""; }
      else if(PS.by==="shipment"){ key="s"+s.id; label="بوليصة "+(s.policyNo||s.no||"—"); sub=(s.customer||"")+" · "+dt; }
      else if(PS.by==="customer"){ key="c"+(s.customer||""); label=s.customer||"—"; sub=""; }
      else if(PS.by==="supplier"){ key="v"+(s.supplier||""); label=s.supplier||"—"; sub=""; }
      else { var nm=[it.diameter,it.type].filter(Boolean).join(" · ")||"—"; key="i"+nm; label=nm; sub=""; }
      var g=map.get(key); if(!g){ g={label:label,sub:sub,sid:s.id,s:0,c:0,w:0,t:0,docs:new Set()}; map.set(key,g); }
      g.s+=sale; g.c+=buy; g.w+=w; g.docs.add(s.id); tot.s+=sale; tot.c+=buy; tot.w+=w;
    });
  });
  var useT=PS.by==="shipment"&&typeof window.opsTrWaybill==="function"&&window.opsTrWaybill(), tm={}; if(useT){ ((window.__ops&&window.__ops.rows.trip)||[]).forEach(function(t){ if(t.wbId) tm[String(t.wbId)]=(tm[String(t.wbId)]||0)+(+t.expense||0); }); }
  var rows=[]; tot.t=0; map.forEach(function(g){ g.s=rr(g.s); g.c=rr(g.c); g.t=useT?rr(tm[String(g.sid)]||0):0; tot.t+=g.t; g.p=rr(g.s-g.c-g.t); g.m=g.s!==0?g.p/g.s*100:null; g.pw=g.w?g.p/g.w:null; g.n=g.docs.size; rows.push(g); });
  tot.s=rr(tot.s); tot.c=rr(tot.c); tot.t=rr(tot.t); tot.p=rr(tot.s-tot.c-tot.t); tot.m=tot.s!==0?tot.p/tot.s*100:null;
  return {rows:rows,tot:tot,rg:rg,useT:useT};
}
function injectCss(){
  if(document.getElementById("pfCss")) return;
  var s=document.createElement("style"); s.id="pfCss";
  s.textContent=
".pf{direction:rtl}.pf-head{display:flex;flex-wrap:wrap;align-items:center;gap:10px;margin-bottom:14px}.pf-head h2{margin:0;font-size:20px;font-weight:800}.pf-head small{display:block;color:var(--text-dim);font-size:12px;margin-top:2px}.pf-sp{flex:1}"+
".pf-tabs{display:inline-flex;flex-wrap:wrap;background:var(--bg-3);border:1px solid var(--line);border-radius:12px;padding:4px;gap:4px}.pf-tab{border:0;background:transparent;padding:8px 16px;border-radius:9px;font-weight:700;font-size:13.5px;color:var(--text-dim)}.pf-tab.on{background:linear-gradient(135deg,#F4C542,#C48F10);color:#1a1405;box-shadow:0 2px 8px rgba(212,160,23,.35)}"+
".pf-kpis{display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:12px;margin-bottom:14px}.pf-kpi{background:var(--card);border:1px solid var(--line);border-radius:14px;padding:14px 16px;position:relative;overflow:hidden}.pf-kpi::before{content:'';position:absolute;inset-block:0;inset-inline-start:0;width:4px;background:var(--kc,#D4A017)}"+
".pf-kpi .t{font-size:12px;color:var(--text-dim);font-weight:700}.pf-kpi .v{font-size:22px;font-weight:800;margin:4px 0 2px;color:var(--kc,var(--text));font-variant-numeric:tabular-nums}.pf-kpi .v em{font-style:normal;font-size:12px;font-weight:600;color:var(--text-dim);margin-inline-start:4px}.pf-kpi .s{font-size:11.5px;color:var(--text-dim)}"+
".pf-card{background:var(--card);border:1px solid var(--line);border-radius:14px;padding:16px;min-width:0;margin-bottom:14px}.pf-card h3{margin:0 0 2px;font-size:15px;font-weight:800}.pf-card .sub{font-size:11.5px;color:var(--text-dim);margin-bottom:12px;line-height:1.7}"+
".pf-tools{display:flex;flex-wrap:wrap;gap:10px;align-items:center;margin-bottom:12px}.pf-tools input,.pf-tools select{padding:8px 12px;border:1px solid var(--line-2);border-radius:9px;background:#fff;min-width:140px}.pf-tools label{display:inline-flex;align-items:center;gap:6px;font-size:13px;font-weight:600}"+
".pf-wrap{overflow-x:auto;border:1px solid var(--line);border-radius:12px}.pf-tbl{width:100%;border-collapse:collapse;font-size:13px}.pf-tbl th{background:var(--bg-3);color:var(--gold-text);font-weight:800;padding:9px 10px;text-align:right;border-bottom:1px solid var(--line);white-space:nowrap;font-size:12px}.pf-tbl td{padding:8px 10px;border-bottom:1px solid var(--line);white-space:nowrap}"+
".pf-tbl td.n,.pf-tbl th.n{text-align:left;font-variant-numeric:tabular-nums;direction:ltr}.pf-tbl tr.tot td{background:var(--sidebar-bg);font-weight:800}.pf-tbl small{display:block;color:var(--text-dim);font-size:11px}.pf-tbl .neg{color:#b42318;font-weight:700}.pf-tbl .pos{color:#1f7a4c;font-weight:700}.pf-tbl tr.loss td{background:#fdf1ef}"+
".pf-chip{display:inline-block;padding:2px 9px;border-radius:20px;font-size:11.5px;font-weight:700}.pf-chip.r{background:#fbe3df;color:#8f2418}.pf-chip.y{background:#fbf0cf;color:#7a5c0b}.pf-chip.g{background:#dcf1e5;color:#175c3a}"+
".pf-grid{display:grid;grid-template-columns:1fr 1fr;gap:14px;margin-bottom:14px}.pf-grid .pf-card{margin-bottom:0}.pf-top{display:flex;flex-direction:column;gap:9px}.pf-top .r{display:grid;grid-template-columns:minmax(90px,150px) 1fr auto;align-items:center;gap:10px}.pf-top .nm{font-size:12.5px;font-weight:700;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.pf-top .bar{height:14px;background:var(--bg-3);border-radius:6px;overflow:hidden}.pf-top .bar i{display:block;height:100%}.pf-top .am{font-size:12px;font-variant-numeric:tabular-nums;direction:ltr;min-width:80px;text-align:left}"+
".pf-empty{padding:28px;text-align:center;color:var(--text-dim)}.pf-note{font-size:11.5px;color:var(--text-dim);line-height:1.8;margin-top:10px}"+
"@media(max-width:900px){.pf-grid{grid-template-columns:1fr}}@media(max-width:640px){.pf-kpis{grid-template-columns:1fr 1fr;gap:8px}.pf-kpi{padding:10px 11px}.pf-kpi .v{font-size:17px}.pf-kpi .t,.pf-kpi .s{font-size:10.5px}.pf-head h2{font-size:17px}.pf-tabs{width:100%}.pf-tab{flex:1 1 30%;padding:8px 6px;font-size:12.5px}.pf-tools input,.pf-tools select{min-width:0;flex:1 1 130px}.pf-card{padding:12px}}"+
"@media print{.pf-noprint{display:none!important}.pf-card,.pf-kpi{break-inside:avoid}}";
  document.head.appendChild(s);
}
window.viewProfitability=function(){
  injectCss();
  var tabs=BYS.map(function(b){return '<button type="button" class="pf-tab'+(PS.by===b[0]?' on':'')+'" onclick="pfBy(\''+b[0]+'\')">'+b[1]+'</button>';}).join("");
  return '<div class="pf" dir="rtl"><div class="pf-head"><div><h2>💹 تحليل الربحية</h2><small>الربح التجاري = المبيعات قبل الضريبة − تكلفة الشراء (بعد فصل ضريبة المدخلات) — قراءة فقط</small></div><div class="pf-sp"></div>'+
    '<div class="pf-tabs pf-noprint">'+tabs+'</div><button type="button" class="btn ghost pf-noprint" onclick="pfExport()">⬇ Excel</button><button type="button" class="btn ghost pf-noprint" onclick="pfPdf()">👁 عرض PDF</button><button type="button" class="btn ghost pf-noprint" onclick="window.print()">🖨 طباعة</button></div><div id="pfBody"></div></div>';
};
function kpi(c,t,v,s,unit){ return '<div class="pf-kpi" style="--kc:'+c+'"><div class="t">'+t+'</div><div class="v">'+v+(unit===false?'':'<em>'+esc(cur())+'</em>')+'</div><div class="s">'+s+'</div></div>'; }
function sortRows(r){
  var s=PS.sort;
  r.sort(function(a,b){
    if(s==="margin") return ((b.m==null?-1e9:b.m)-(a.m==null?-1e9:a.m));
    if(s==="sales") return b.s-a.s; if(s==="loss") return a.p-b.p; if(s==="name") return a.label.localeCompare(b.label,"ar");
    return b.p-a.p;
  }); return r;
}
function filtered(d){
  var q=PS.q.trim().toLowerCase();
  return sortRows(d.rows.filter(function(r){
    if(q&&(r.label+" "+r.sub).toLowerCase().indexOf(q)<0) return false;
    if(PS.loss&&r.p>=-0.004) return false; return true;
  }));
}
window.renderProfitability=function(){
  if(currentPage!=="profitability") return;
  var el=document.getElementById("pfBody"); if(!el) return;
  if(PS.by==="shipment"&&window.__ops&&!window.__ops.loaded&&!window.__ops.loading&&!window.__ops.err&&typeof window.opsLoadData==="function"){ window.opsLoadData().then(function(){ if(currentPage==="profitability") renderProfitability(); }); }
  var d; try{ d=compute(); }catch(e){ console.error(e); el.innerHTML='<div class="pf-card pf-empty">تعذر حساب الربحية — '+esc(e.message||e)+'</div>'; return; }
  LAST=d; var t=d.tot, nLoss=d.rows.filter(function(r){return r.p<-0.004;}).length;
  var per='<select onchange="pfPer(this.value)">'+PERS.map(function(p){return '<option value="'+p[0]+'"'+(PS.per===p[0]?' selected':'')+'>'+p[1]+'</option>';}).join("")+'</select>';
  if(PS.per==="custom") per+='<input type="date" value="'+esc(PS.from)+'" onchange="pfDate(\'from\',this.value)"><input type="date" value="'+esc(PS.to)+'" onchange="pfDate(\'to\',this.value)">';
  var k=[kpi("#B8891A","صافي المبيعات (قبل الضريبة)",fm(t.s),d.rows.length+" "+BYS.filter(function(b){return b[0]===PS.by;})[0][1]),
    kpi("#c0392b","تكلفة الشراء (صافي)",fm(t.c),d.useT?("+ نقل "+fm(t.t)):"بعد فصل ضريبة المدخلات"),
    kpi(t.p<0?"#c0392b":"#1f7a4c","الربح التجاري",fm(t.p),t.m==null?"—":("هامش "+fm(t.m,1)+"%")),
    kpi(nLoss>0?"#c0392b":"#1f7a4c","مجموعات بخسارة",String(nLoss),nLoss>0?"محتاجة مراجعة سعر البيع/الشراء":"لا توجد خسائر",false)];
  var rows=filtered(d);
  var best=d.rows.slice().sort(function(a,b){return b.p-a.p;}).slice(0,5), worst=d.rows.slice().sort(function(a,b){return a.p-b.p;}).slice(0,5);
  var mx=Math.max.apply(null,d.rows.map(function(r){return Math.abs(r.p);}).concat([1]));
  function bars(a){ return a.length?a.map(function(r){ return '<div class="r"><div class="nm" title="'+esc(r.label)+'">'+esc(r.label)+'</div><div class="bar"><i style="width:'+Math.max(2,Math.abs(r.p)/mx*100)+'%;background:'+(r.p<0?'#c0392b':'#1f7a4c')+'"></i></div><div class="am">'+fm(r.p)+'</div></div>'; }).join(""):'<div class="pf-empty">لا توجد بيانات</div>'; }
  var top='<div class="pf-grid"><div class="pf-card"><h3>🏆 أعلى 5 ربحًا</h3><div class="pf-top">'+bars(best)+'</div></div><div class="pf-card"><h3>⚠ أقل 5 ربحًا</h3><div class="pf-top">'+bars(worst)+'</div></div></div>';
  var tools='<div class="pf-tools pf-noprint">'+per+'<input type="search" placeholder="بحث…" value="'+esc(PS.q)+'" oninput="pfSearch(this.value)">'+
    '<select onchange="pfSort(this.value)">'+[["profit","ترتيب: الأعلى ربحًا"],["loss","ترتيب: الأقل ربحًا"],["margin","ترتيب: الأعلى هامشًا"],["sales","ترتيب: الأكبر مبيعات"],["name","ترتيب: الاسم"]].map(function(o){return '<option value="'+o[0]+'"'+(PS.sort===o[0]?' selected':'')+'>'+o[1]+'</option>';}).join("")+'</select>'+
    '<label><input type="checkbox" onchange="pfLoss(this.checked)"'+(PS.loss?' checked':'')+'> الخاسر بس</label></div>';
  var head='<th>#</th><th>'+BYS.filter(function(b){return b[0]===PS.by;})[0][1]+'</th><th class="n">المبيعات</th><th class="n">التكلفة</th>'+(d.useT?'<th class="n">تكلفة النقل</th>':'')+'<th class="n">الربح</th><th class="n">الهامش %</th><th class="n">الوزن</th><th class="n">ربح / وحدة وزن</th><th class="n">عدد المستندات</th>';
  var sS=0,sC=0,sW=0,sT=0;
  var body=rows.map(function(r,i){ sS+=r.s; sC+=r.c; sW+=r.w; sT+=r.t;
    var chip=r.m==null?'—':'<span class="pf-chip '+(r.m<0?'r':r.m<5?'y':'g')+'">'+fm(r.m,1)+'%</span>';
    return '<tr'+(r.p<-0.004?' class="loss"':'')+'><td>'+(i+1)+'</td><td><b>'+esc(r.label)+'</b>'+(r.sub?'<small>'+esc(r.sub)+'</small>':'')+'</td><td class="n">'+fm(r.s)+'</td><td class="n">'+fm(r.c)+'</td>'+(d.useT?'<td class="n">'+fm(r.t)+'</td>':'')+'<td class="n '+(r.p<0?'neg':'pos')+'">'+fm(r.p)+'</td><td class="n">'+chip+'</td><td class="n">'+fm(r.w,2)+'</td><td class="n">'+(r.pw==null?'—':fm(r.pw,0))+'</td><td class="n">'+r.n+'</td></tr>'; }).join("");
  var foot=rows.length?'<tr class="tot"><td></td><td>الإجمالي ('+rows.length+')</td><td class="n">'+fm(sS)+'</td><td class="n">'+fm(sC)+'</td>'+(d.useT?'<td class="n">'+fm(sT)+'</td>':'')+'<td class="n">'+fm(sS-sC-sT)+'</td><td class="n">'+(sS?fm((sS-sC-sT)/sS*100,1)+'%':'—')+'</td><td class="n">'+fm(sW,2)+'</td><td></td><td></td></tr>':'';
  var tbl='<div class="pf-card"><h3>📋 التفاصيل</h3><div class="sub">الفترة: '+(d.rg[0]||"البداية")+' → '+(d.rg[1]||"النهاردة")+'</div>'+tools+(rows.length?'<div class="pf-wrap"><table class="pf-tbl"><thead><tr>'+head+'</tr></thead><tbody>'+foot+body+'</tbody></table></div>':'<div class="pf-empty">لا توجد نتائج</div>')+
    '<div class="pf-note">الربح هنا هامش تجاري (بيع − شراء) قبل مصروفات النقل والمصروفات العامة. الوزن هو الوزن الفعلي في البوالص بنفس وحدة التسجيل، فمقارنة «ربح لكل وحدة وزن» مناسبة للأصناف المتجانسة بس.</div></div>';
  el.innerHTML='<div class="pf-kpis">'+k.join("")+'</div>'+top+tbl;
};
function re(){ renderProfitability(); }
window.pfBy=function(v){PS.by=v;go("profitability");};
window.pfPer=function(v){PS.per=v;go("profitability");};
window.pfDate=function(k,v){PS[k]=v;re();};
window.pfSearch=function(v){PS.q=v||"";var b=document.getElementById("pfBody");var pos=document.activeElement;re();var i=document.querySelector(".pf-tools input[type=search]");if(i){i.focus();var l=i.value.length;try{i.setSelectionRange(l,l);}catch(e){}}};
window.pfSort=function(v){PS.sort=v;re();};
window.pfLoss=function(v){PS.loss=!!v;re();};
window.pfExport=function(){
  try{
    if(!LAST) return; var rows=filtered(LAST);
    var aoa=[[BYS.filter(function(b){return b[0]===PS.by;})[0][1],"تفاصيل","المبيعات","التكلفة","الربح","الهامش %","الوزن","ربح / وحدة وزن","عدد المستندات"]];
    rows.forEach(function(r){ aoa.push([r.label,r.sub,r.s,r.c,r.p,r.m==null?"":Math.round(r.m*10)/10,r.w,r.pw==null?"":Math.round(r.pw),r.n]); });
    var ws=XLSX.utils.aoa_to_sheet(aoa), wb=XLSX.utils.book_new(); ws["!cols"]=[{wch:28},{wch:28},{wch:16},{wch:16},{wch:16},{wch:10},{wch:12},{wch:14},{wch:12}]; wb.Workbook={Views:[{RTL:true}]};
    XLSX.utils.book_append_sheet(wb,ws,"الربحية"); XLSX.writeFile(igXlsxPolish(wb),"profitability_"+PS.by+"_"+new Date().toISOString().slice(0,10)+".xlsx");
  }catch(e){ toast("تعذر التصدير","err"); }
};
window.pfPdf=function(){
  const b=document.getElementById("pfBody"); if(!b||!b.innerHTML.trim()){ toast("لا توجد بيانات","warn"); return; }
  openReportPreview(igPdfDocHtml("تحليل الربحية",igPdfStripHtml(b.innerHTML)),"تحليل الربحية");
};
})();
