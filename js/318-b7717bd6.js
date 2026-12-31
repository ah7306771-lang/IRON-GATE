/* r15 (24/12/2026): ترتيب قايمة الرواتب + طباعة الكشف/القسائم/الشيت بأرقام الشاشة الحالية + تاب «سلفة مدير مباشر» + قسيمة مرتب جديدة */
(function(){"use strict";if(window.__igR15)return;window.__igR15=1;
var esc=function(v){try{return escapeHtml(String(v==null?"":v))}catch(_){return String(v==null?"":v).replace(/[&<>"]/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]})}};
var dmy=function(v){var m=/^(\d{4})-(\d{2})-(\d{2})/.exec(String(v||""));return m?m[3]+"/"+m[2]+"/"+m[1]:String(v||"")};
var MON=["يناير","فبراير","مارس","ابريل","مايو","يونيو","يوليو","اغسطس","سبتمبر","اكتوبر","نوفمبر","ديسمبر"];
function nowTxt(){var d=new Date(),p=function(n){return String(n).padStart(2,"0")},h=d.getHours(),h12=h%12===0?12:h%12;return{d:p(d.getDate())+"/"+p(d.getMonth()+1)+"/"+d.getFullYear(),t:p(h12)+":"+p(d.getMinutes())+" "+(h<12?"ص":"م")}}

/* ===== 0) كشف حساب عميل/مورد: الرصيد من غير سالب + مدين/دائن، وسعر الطن الشامل ===== */
var m2=function(v){return Number(v||0).toLocaleString("en-US",{minimumFractionDigits:2,maximumFractionDigits:2})};
window.igBalDC=function(v,customer){v=+v||0;if(Math.abs(v)<0.005)return m2(0);var dr=customer?v>0:v<0;return m2(Math.abs(v))+' <small class="ig-dc '+(dr?"dr":"cr")+'">'+(dr?"مدين":"دائن")+"</small>"};
function tonOf(r){if(!r||r.source==="treasury"||r.source==="adjustment")return 0;var w=+r.actualWeight||0;if(r.source==="supply"&&+r.unitPrice)return +r.unitPrice;return w>0?(+r.inclusiveTotal||0)/w:0}
window.igTonTxt=function(r){var t=tonOf(r);return t?m2(t):"—"};
window.igAvgTon=function(rows){var a=0,w=0;(rows||[]).forEach(function(r){if(tonOf(r)&&(+r.actualWeight||0)>0){a+=+r.inclusiveTotal||0;w+=+r.actualWeight}});return w>0?m2(a/w):"—"};

/* ===== 1) الطباعة بأرقام الشاشة الحالية =====
   الكشف المعتمد/المرحّل بيتطبع من نسخته المتجمّدة زي ما هو. غير كده (مسودة أو مفيش حفظ) بيتطبع من الحساب الحالي — نفس جدول الشاشة بالظبط. */
var ORIG_RUN=null,inEff=false;
function frozen(r){return r&&(r.status==="approved"||r.status==="posted"||r.status==="legacy")}
function effRun(per,month){var run=ORIG_RUN(per,month);if(frozen(run)||inEff)return run;inEff=true;try{
  var live=hrPayCompute(month,per);if(!live||!live.length)return run||null;
  var rg={};try{rg=hrPayRange(month,per)||{}}catch(_){}
  return Object.assign({},run||{},{id:(run&&run.id)||"live",month:month,periodId:per?per.id:"",periodName:per?(String(per.no)+" / "+String(per.year)):"",rows:live,totals:hrPayTotals(live),status:"draft",hash:hrPayHash(live),rangeStart:rg.start||"",rangeEnd:rg.end||"",savedAt:"",_live:true,history:(run&&run.history)||[]});
 }finally{inEff=false}}
function withEff(fn){if(typeof fn!=="function"||fn.__r15)return fn;var w=function(){var o=hrPayRunFor;hrPayRunFor=effRun;try{return fn.apply(this,arguments)}finally{hrPayRunFor=o}};w.__r15=1;return w}
function hookPrints(){try{if(typeof hrPayRunFor!=="function"||typeof hrPayCompute!=="function")return false;if(!ORIG_RUN)ORIG_RUN=hrPayRunFor;
  /* hrPayPrint بيكتب «حُفظ <وقت>» — للنسخة الحية نكتب وقت الطباعة بدلها */
  if(typeof window.hrPayPrint==="function"&&!window.hrPayPrint.__r15){var op=window.hrPayPrint;window.hrPayPrint=withEff(function(){var oprev=window.igPreviewPdf;var per=hrPaySelPeriod(),run=hrPayRunFor(per,hrPayMonth);if(run&&run._live){window.igPreviewPdf=function(h){var n=nowTxt();h=String(h).replace(/— حُفظ [^<—]*/,"— طُبع "+n.d+" "+n.t+" (من الحساب الحالي)");arguments[0]=h;return oprev.apply(this,arguments)}}try{return op.apply(this,arguments)}finally{window.igPreviewPdf=oprev}})}
  if(typeof window.hrPaySheet==="function")window.hrPaySheet=withEff(window.hrPaySheet);
  if(typeof window.hrPayAuditOpen==="function"&&!window.hrPayAuditOpen.__r15){var oa=window.hrPayAuditOpen;window.hrPayAuditOpen=function(){var r=oa.apply(this,arguments);try{var per=hrPaySelPeriod(),run=ORIG_RUN(per,hrPayMonth);if(run&&run.status==="draft"){var live=hrPayCompute(hrPayMonth,per)||[];if(run.hash!==hrPayHash(live)){var t=hrPayTotals(live),ts=(run.totals&&run.totals.net!=null)?run.totals.net:hrPayTotals(run.rows||[]).net;var box=document.querySelector("#modalBackdrop .card");if(box){var d=document.createElement("div");d.className="chip warn";d.style.cssText="display:block;margin:0 0 8px;white-space:normal;line-height:1.7";d.innerHTML="المسودة القديمة المحفوظة يوم "+esc(dmy(run.savedAt))+" كان فيها "+(run.rows||[]).length+" موظفين بصافي "+esc(fmt(ts))+". الحساب الحالي: "+live.length+" موظفين بصافي <b>"+esc(fmt(t.net))+"</b> — والطباعة بتطلع بالأرقام الحالية.";box.parentNode.insertBefore(d,box)}}}}catch(_){}return r};window.hrPayAuditOpen.__r15=1}
  return true}catch(e){console.warn("r15 hookPrints",e);return false}}

/* ===== 2) قسيمة المرتب الجديدة (لوجو واسم الشركة، خط واضح بولد) ===== */
var SLIP_CSS='@page{size:A4 portrait;margin:10mm}*{box-sizing:border-box}body{font-family:Cairo,CairoEmb,Tahoma,Arial,sans-serif;color:#111827;margin:0;padding:8px;background:#fff;font-size:13px}'
+'.ps{border:2px solid #0f2748;border-radius:12px;padding:14px 18px 14px;max-width:780px;margin:0 auto 10px;page-break-after:always;break-after:page}.ps:last-child{page-break-after:auto;break-after:auto}'
+'.ps-hd{display:flex;justify-content:space-between;align-items:center;gap:12px;border-bottom:3px solid #d4a017;padding-bottom:10px}'
+'.ps-co{font-size:22px;font-weight:900;color:#0f2748;line-height:1.3}.ps-co small{display:block;font-size:12px;font-weight:700;color:#6b7280;margin-top:2px}'
+'.ps-lg{display:flex;align-items:center;gap:12px}.ps-lg img{max-height:66px;max-width:170px;object-fit:contain;display:block}'
+'.ps-pt{font-size:11px;color:#374151;font-weight:700;text-align:center;border:1px solid #dbe3ee;border-radius:8px;padding:4px 10px;background:#f8fafc;white-space:nowrap}.ps-pt b{display:block;font-size:12.5px;color:#0f2748;direction:ltr}'
+'.ps-tt{display:flex;justify-content:space-between;align-items:center;margin:12px 0 10px;gap:10px}'
+'.ps-tt h1{margin:0;font-size:24px;font-weight:900;color:#0f2748;border-bottom:3px double #0f2748;padding:0 14px 2px}'
+'.ps-per{font-size:13px;font-weight:800;color:#0f2748;text-align:left}.ps-per span{display:block;font-size:11.5px;font-weight:700;color:#6b7280;direction:ltr;text-align:left}'
+'.ps-st{display:inline-block;padding:3px 12px;border-radius:20px;font-size:11.5px;font-weight:800;border:1px solid #b45309;color:#92400e;background:#fffbea}.ps-st.ok{border-color:#166534;color:#166534;background:#dcfce7}'
+'.ps-emp{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin-bottom:12px}'
+'.ps-f{border:1px solid #cbd5e1;border-radius:8px;padding:6px 10px;background:#f8fafc}.ps-f small{display:block;color:#6b7280;font-size:10.5px;font-weight:700;margin-bottom:2px}.ps-f b{font-size:14px;font-weight:900;color:#0f2748}.ps-f.w2{grid-column:span 2}'
+'.ps-cols{display:grid;grid-template-columns:1fr 1fr;gap:12px}'
+'.ps-t{width:100%;border-collapse:collapse}.ps-t th{background:#0f2748;color:#fff;font-size:13px;font-weight:900;padding:7px 10px;text-align:right}.ps-t th:last-child{text-align:left}'
+'.ps-t td{border-bottom:1px solid #e5e7eb;padding:7px 10px;font-size:13px;font-weight:700}.ps-t td:last-child{text-align:left;direction:ltr;font-weight:800}'
+'.ps-t tr.tot td{background:#eef2f7;border-top:2px solid #0f2748;border-bottom:2px solid #0f2748;font-weight:900;font-size:14px;color:#0f2748}'
+'.ps-t.ded th{background:#7f1d1d}.ps-t.ded tr.tot td{background:#fdf2f2;border-color:#7f1d1d;color:#7f1d1d}'
+'.ps-net{margin-top:14px;display:flex;justify-content:space-between;align-items:center;gap:12px;border:2.5px solid #0f2748;border-radius:10px;padding:10px 16px;background:#fffbea}'
+'.ps-net small{display:block;font-size:12px;font-weight:800;color:#78540a}.ps-net .w{font-size:13px;font-weight:800;color:#0f2748;margin-top:3px}.ps-net b{font-size:28px;font-weight:900;color:#0f2748;white-space:nowrap}.ps-f.w4{grid-column:span 4}'
+'.ps-sg{display:grid;grid-template-columns:repeat(3,1fr);gap:18px;margin-top:30px;text-align:center}.ps-sg b{display:block;font-size:13px;font-weight:900;color:#0f2748;margin-bottom:28px}.ps-sg span{display:block;border-top:1.5px dotted #0f2748;padding-top:5px;font-size:11px;color:#475569;min-height:18px}'
+'.ps-ft{display:flex;justify-content:space-between;margin-top:12px;border-top:1px dashed #cbd5e1;padding-top:6px;font-size:10px;color:#6b7280}';
function slipDoc(run,flat){
  var lg="",co="";try{lg=window.coLogoCur&&window.coLogoCur()||""}catch(_){}try{co=window.coBrandName&&window.coBrandName()||""}catch(_){}if(!co){try{co=typeof glCurrentCompanyName==="function"?glCurrentCompanyName():""}catch(_){}}
  var n=function(v){return fmt(+v||0)},nt=nowTxt();
  var st=run.status==="draft"?"مسودة غير معتمدة":run.status==="approved"?"معتمد":run.status==="posted"?"مرحّل بقيد "+(run.entryNo||""):"كشف قديم";
  var mo=String(run.month||"").split("-"),monTxt=mo.length===2?(MON[(+mo[1])-1]||"")+" "+mo[0]:"";
  var per=run.rangeStart?("من "+dmy(run.rangeStart)+" إلى "+dmy(run.rangeEnd)):"";
  var L=[["fixEarn","استحقاقات ثابتة"],["varEarn","بنود متغيّرة"],["ot","وقت إضافي"],["rewards","مكافآت"]],D=[["insEmp","تأمينات اجتماعية"],["tax","ضريبة كسب العمل"],["adv","أقساط سلف"],["absDed","خصم غياب"],["pens","جزاءات"],["fixDed","استقطاعات ثابتة"],["varDed","استقطاعات متغيّرة"]];
  var rowsOf=function(list,r,always){var out=list.filter(function(x,i){return i===0&&always||Math.abs(+r[x[0]]||0)>0.004});if(!out.length)out=[list[0]];return out.map(function(x){return"<tr><td>"+x[1]+"</td><td>"+n(r[x[0]])+"</td></tr>"}).join("")};
  /* pa1: الأساسي وكل بدل في سطر لوحده بدل «استحقاقات ثابتة» */
  var fixRows=function(r,L){if(typeof hrPayFixMap!=="function"||typeof hrPayFixCols!=="function")return rowsOf(L,r,true);var fm=hrPayFixMap(r),out=hrPayFixCols([r]).map(function(k){return"<tr><td>"+esc(k)+"</td><td>"+n(fm[k]||0)+"</td></tr>"}).join("");L.slice(1).forEach(function(x){if(Math.abs(+r[x[0]]||0)>0.004)out+="<tr><td>"+x[1]+"</td><td>"+n(r[x[0]])+"</td></tr>"});return out};
  var slip=function(r){var e=(typeof hrEmp==="function"&&hrEmp(r.empId))||{};var words="";try{words=typeof invArabicWords==="function"?invArabicWords(Math.max(0,+r.net||0)):""}catch(_){}
    var dept=e.deptName||e.department||e.orgUnitName||e.unitName||"";
    return'<div class="ps"><header class="ps-hd"><div class="ps-co">'+esc(co)+'<small>شؤون الموظفين — الأجور والرواتب</small></div><div class="ps-lg"><div class="ps-pt">تاريخ الطباعة<b>'+nt.d+'</b><b>'+nt.t+'</b></div>'+(lg?'<img src="'+lg+'" alt="شعار الشركة">':"")+'</div></header>'
    +'<div class="ps-tt"><span class="ps-st '+(run.status==="draft"?"":"ok")+'">'+esc(st)+'</span><h1>قسيمة مرتب</h1><div class="ps-per">'+esc(monTxt)+(run.periodName?' — فترة '+esc(run.periodName):"")+'<span>'+esc(per)+'</span></div></div>'
    +'<div class="ps-emp"><div class="ps-f w2"><small>اسم الموظف</small><b>'+esc(r.name||e.name||"")+'</b></div><div class="ps-f"><small>كود الموظف</small><b>'+esc(e.code||"—")+'</b></div><div class="ps-f"><small>أيام العمل</small><b>'+(r.days!=null?esc(r.days+" / "+r.pdays):"—")+'</b></div>'
    +'<div class="ps-f '+(dept?"w2":"w4")+'"><small>الوظيفة</small><b>'+esc(e.jobName||e.job||"—")+'</b></div>'+(dept?'<div class="ps-f w2"><small>الإدارة</small><b>'+esc(dept)+'</b></div>':"")+'</div>'
    +'<div class="ps-cols"><table class="ps-t"><thead><tr><th>الاستحقاقات</th><th>القيمة</th></tr></thead><tbody>'+fixRows(r,L)+'<tr class="tot"><td>إجمالي الاستحقاقات</td><td>'+n(r.gross)+'</td></tr></tbody></table>'
    +'<table class="ps-t ded"><thead><tr><th>الاستقطاعات</th><th>القيمة</th></tr></thead><tbody>'+rowsOf(D,r,false)+'<tr class="tot"><td>إجمالي الاستقطاعات</td><td>'+n(r.ded)+'</td></tr></tbody></table></div>'
    +'<div class="ps-net"><div><small>صافي المرتب المستحق</small>'+(words?'<div class="w">'+esc(/لا غير/.test(words)?words:"فقط "+words+" لا غير")+'</div>':"")+'</div><b><span dir="ltr">'+n(r.net)+'</span> ج.م</b></div>'
    +'<div class="ps-sg"><div><b>توقيع الموظف</b><span>&nbsp;</span></div><div><b>المحاسب</b><span>&nbsp;</span></div><div><b>المدير المالي</b><span>&nbsp;</span></div></div>'
    +'<div class="ps-ft"><span>رقم التحقق: '+esc(run.hash||"")+'</span><span>'+(run._live?"من الحساب الحالي":"من الكشف "+esc(st))+'</span></div></div>'};
  if(flat){
    var rowsArr=function(r){var E=[];if(typeof hrPayFixMap==="function"&&typeof hrPayFixCols==="function"){var fm=hrPayFixMap(r);hrPayFixCols([r]).forEach(function(k){E.push([k,fm[k]||0])});L.slice(1).forEach(function(x){if(Math.abs(+r[x[0]]||0)>0.004)E.push([x[1],r[x[0]]])})}else{L.forEach(function(x,i){if(i===0||Math.abs(+r[x[0]]||0)>0.004)E.push([x[1],r[x[0]]])})}
      var Dd=D.filter(function(x){return Math.abs(+r[x[0]]||0)>0.004}).map(function(x){return[x[1],r[x[0]]]});if(!Dd.length)Dd=[[D[0][1],0]];return{E:E,D:Dd}};
    var one=function(r){var e=(typeof hrEmp==="function"&&hrEmp(r.empId))||{},A=rowsArr(r),k=Math.max(A.E.length,A.D.length),tb="";
      var words="";try{words=typeof invArabicWords==="function"?invArabicWords(Math.max(0,+r.net||0)):""}catch(_){}if(words&&!/لا غير/.test(words))words="فقط "+words+" لا غير";
      var dept=e.deptName||e.department||e.orgUnitName||e.unitName||"";
      var info=["الموظف: "+(r.name||e.name||""),"الكود: "+(e.code||"—"),r.days!=null?"أيام العمل: "+r.days+" من "+r.pdays:"",(e.jobName||e.job)?"الوظيفة: "+(e.jobName||e.job):"",dept?"الإدارة: "+dept:"","الحالة: "+st].filter(Boolean).join(" ، ");
      for(var i=0;i<k;i++){var a=A.E[i],b=A.D[i];tb+="<tr><td>"+(a?esc(a[0]):"")+"</td><td>"+(a?n(a[1]):"")+"</td><td>"+(b?esc(b[0]):"")+"</td><td>"+(b?n(b[1]):"")+"</td></tr>"}
      return'<div data-share-page="1"><div>'+esc(info)+'</div><table><thead><tr><th>الاستحقاقات</th><th>القيمة</th><th>الاستقطاعات</th><th>القيمة</th></tr></thead><tbody>'+tb+'</tbody><tfoot><tr><td>إجمالي الاستحقاقات</td><td>'+n(r.gross)+'</td><td>إجمالي الاستقطاعات</td><td>'+n(r.ded)+'</td></tr><tr><td colspan="2">صافي المرتب المستحق: '+n(r.net)+' ج.م</td><td colspan="2">'+esc(words)+'</td></tr></tfoot></table></div>'};
    return'<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><title>قسائم مرتبات</title></head><body data-cell-wrap="1" data-report-currency="ج.م" data-signs="توقيع الموظف|المحاسب|المدير المالي" data-report-title="'+esc("قسيمة مرتب "+monTxt+(run.periodName?" — فترة "+run.periodName:""))+'">'+run.rows.map(one).join("")+"</body></html>"}
  return'<div class="psw">'+run.rows.map(slip).join("")+"</div>"}
window.hrPaySlips=withEff(function(){
  if(!can("hrPayroll","print")){toast("لا تملك صلاحية الطباعة",true);return}
  var per=hrPaySelPeriod(),run=hrPayRunFor(per,hrPayMonth);
  if(!run||!(run.rows||[]).length){toast(per?"لا يوجد موظفون في الفترة دي":"لا يوجد موظفون",true);return}
  var body=slipDoc(run),title="قسائم مرتبات "+(run.periodName||run.month),fb="قسائم-"+String(run.periodName||run.month).replace(/[\s\/]+/g,"-");
  var html='<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><title>'+esc(title)+'</title><style>'+SLIP_CSS+'</style></head><body data-pdf-portrait="1">'+body+'</body></html>';
  try{if(typeof openReportPreview==="function"){var flatS=slipDoc(run,true);openReportPreview(html,title,fb,typeof igHtmlStringToVectorPdf==="function"?function(){return igHtmlStringToVectorPdf(flatS)}:function(){var d=document.createElement("div");d.innerHTML="<style>"+SLIP_CSS+"</style>"+body;document.body.appendChild(d);return igPaperVectorPdf(d).finally(function(){d.remove()})});return}}catch(_){}
  igPreviewPdf(html,{filename:fb+".pdf",info:title})});
window.hrPaySlipsHtml=function(run){return slipDoc(run)};

/* ===== 3) شاشة تشغيل الرواتب: من غير مربع «ملفات»، وزرار الطباعة شغال من غير حفظ ===== */
function hookView(){var ov=window.viewHrPayroll;if(typeof ov!=="function"||ov.__r15)return;
  var w=function(){var h=ov.apply(this,arguments);try{h=String(h).replace(/<div class="hr-pay-grp"><span class="hr-pay-grp-t">ملفات<\/span>[\s\S]*?<\/div>/,"");
    h=h.replace(/<button([^>]*onclick="hrPayPrint\(\)")([^>]*)>/,function(m,a1,rest){rest=rest.replace(/\sdisabled(="[^"]*")?/g,"").replace(/\stitle="[^"]*"/g,"");return"<button"+a1+rest+' title="بيطبع نفس أرقام الجدول اللي قدامك">'})}catch(_){}return h};
  w.__r15=1;window.viewHrPayroll=w}

/* ===== 4) القايمة: الملفات الرئيسية / البيانات الأساسية / التقارير ===== */
var PAY_REP={sheet:["hrPaySheet","شيت الرواتب إجمالي"],print:["hrPayPrint","كشف الرواتب"],slips:["hrPaySlips","قسائم المرتب"],bank:["hrPayBankFile","ملف التحويل البنكي"],audit:["hrPayAuditOpen","سجل المراجعة"]};
var PAY_SET={cfg:"hrPayCfgOpen()",entry:"hrPayEntryOpen()",ins:"hrCfgVerOpen('ins')",tax:"hrCfgVerOpen('tax')",nat:"hrNatInsOpen()"};
var stay=0;
function fixNav(){try{if(typeof navGroups==="undefined")return false;var g=navGroups.find(function(x){return x&&x.id==="hrPayroll"});if(!g||!Array.isArray(g.items))return false;if(g.__r15)return true;
  var it=g.items,find=function(id){return it.find(function(x){return x&&x.id===id})};
  var sal=find("hrSalaryItems"),pp=find("hrPayPeriods"),run=find("hrPayroll"),adv=find("hrAdvances");
  var keep=[],seen=false;it.forEach(function(x){if(!x)return;if(x.sep==="البيانات الأساسية للسلف")seen=true;if(seen)keep.push(x)});
  var P="hrPayroll",mk=function(id,act,icon,label){return{id:id,perm:P,act:act,icon:icon,label:label}};
  var out=[{sep:"الملفات الرئيسية"}];[sal,run,adv].forEach(function(x){if(x)out.push(x)});
  out.push({sep:"البيانات الأساسية للرواتب"});if(pp)out.push(pp);
  out.push(mk("hrPayCfgM","igR15Set('cfg')","⚙","إعدادات الاحتساب"),mk("hrPayEntryM","igR15Set('entry')","🧾","إعداد قيد الرواتب"),mk("hrInsVerM","igR15Set('ins')","🛡","نسخ التأمينات بتاريخ سريان"),mk("hrTaxVerM","igR15Set('tax')","📐","نسخ الضريبة بتاريخ سريان"),mk("hrNatInsM","igR15Set('nat')","🌍","التأمينات حسب الجنسية"));
  out.push({sep:"تقارير الرواتب"},mk("hrPaySheetM","igR15Rep('sheet')","📊","شيت الرواتب إجمالي"),mk("hrPayPrintM","igR15Rep('print')","🖨","كشف الرواتب"),mk("hrPaySlipsM","igR15Rep('slips')","🧾","قسائم المرتب"),mk("hrPayBankM","igR15Rep('bank')","🏦","ملف التحويل البنكي"),mk("hrPayAuditM","igR15Rep('audit')","🕘","سجل المراجعة"));
  it.length=0;out.concat(keep).forEach(function(x){it.push(x)});g.__r15=1;try{if(typeof renderNav==="function"&&document.getElementById("nav"))renderNav()}catch(_){}return true}catch(e){console.warn("r15 nav",e);return false}}
async function ensure(){try{if(typeof hrSynced!=="undefined"&&!hrSynced&&typeof hrEnsureLoaded==="function"){try{toast("بيحمّل بيانات الرواتب...")}catch(_){}await hrEnsureLoaded()}}catch(_){}}
window.igR15Set=async function(k){await ensure();var a=PAY_SET[k];if(!a)return;if(typeof currentPage!=="undefined"&&currentPage!=="hrPayroll")stay=Date.now();try{(0,eval)(a)}catch(e){stay=0;toast("تعذر الفتح: "+((e&&e.message)||e),true)}};
function perLabel(p){return String(p.no)+" / "+String(p.year)+"  ("+dmy(p.startDate)+" – "+dmy(p.endDate)+")"}
function runSt(p){var r=null;try{r=ORIG_RUN?ORIG_RUN(p,String(p.startDate||"").slice(0,7)):hrPayRunFor(p,String(p.startDate||"").slice(0,7))}catch(_){}if(!r)return"لسه ماتعتمدش";return r.status==="approved"?"معتمد":r.status==="posted"?"مرحّل بقيد "+(r.entryNo||""):r.status==="legacy"?"قديم":"لسه ماتعتمدش"}
window.igR15Rep=async function(k){var R=PAY_REP[k];if(!R)return;await ensure();if(!can("hrPayroll","print")&&k!=="audit"){toast("لا تملك صلاحية الطباعة",true);return}
  var ps=(state.hrPayPeriods||[]).slice().sort(function(a,b){return String(b.startDate||"").localeCompare(String(a.startDate||""))});
  if(!ps.length){toast("مفيش فترات رواتب — أضفها من «أرقام فترات الرواتب»",true);return}
  var td=(typeof today==="function"?today():new Date().toISOString().slice(0,10));
  var def=(typeof hrPayPeriodSel!=="undefined"&&hrPayPeriodSel&&ps.find(function(p){return p.id===hrPayPeriodSel}))||ps.find(function(p){return String(p.startDate)<=td&&td<=String(p.endDate)})||ps.find(function(p){return String(p.startDate)<=td})||ps[ps.length-1];
  openModal(R[1]+" — اختار الفترة",'<label class="fld"><span>فترة الرواتب</span><select class="inp" id="igR15Per">'+ps.map(function(p){return'<option value="'+esc(p.id)+'"'+(p===def?" selected":"")+'>'+esc(perLabel(p)+" — "+runSt(p))+"</option>"}).join("")+'</select></label>'+(k==="bank"?'<div class="chip warn" style="display:block;margin-top:8px">ملف التحويل البنكي بيطلع للكشف المعتمد أو المرحّل بس</div>':'<div style="font-size:12px;color:var(--text-dim);margin-top:8px">الكشف اللي لسه ماتعتمدش بيطلع بنفس أرقام شاشة التشغيل الحالية</div>'),function(){
    var id=(document.getElementById("igR15Per")||{}).value||"",p=ps.find(function(x){return x.id===id});if(!p){toast("اختار الفترة",true);return false}
    hrPayPeriodSel=p.id;hrPayMonth=String(p.startDate||"").slice(0,7);window.__igPerManual=1;
    setTimeout(function(){try{var f=window[R[0]];if(typeof f==="function")f();else toast("التقرير مش متاح",true)}catch(e){toast("تعذر فتح التقرير: "+((e&&e.message)||e),true)}},60);return true});
  try{var ok=document.querySelector("#modalBackdrop .mfoot .btn:not(.ghost)");if(ok)ok.textContent="عرض"}catch(_){}};
/* إعدادات اتفتحت من القايمة: بعد الحفظ تفضل في نفس الشاشة بدل ما تنقلك لتشغيل الرواتب */
function hookGo(){var og=window.go;if(typeof og!=="function"||og.__r15)return;var w=function(page){
  if(page==="hrAdvDirect"){window.igAdvTab="direct";return og.call(this,"hrAdvances")}
  if(page==="hrPayroll"&&stay&&Date.now()-stay<30*60*1000&&typeof currentPage!=="undefined"&&currentPage!=="hrPayroll"){stay=0;return og.call(this,currentPage)}
  if(page!=="hrPayroll")stay=0;if(page!=="hrAdvances")window.igAdvTab="list";return og.apply(this,arguments)};w.__r15=1;window.go=w}
setInterval(function(){if(stay&&!document.getElementById("modalBackdrop")&&Date.now()-stay>1500)stay=0},700);

/* ===== 5) سلف الموظفين: تاب «سلفة مدير مباشر» في نفس الشاشة ===== */
window.igAdvTab=window.igAdvTab||"list";var advOk=null;
function tabsHtml(){var t=window.igAdvTab;return'<div class="ig-adv-tabs no-print" role="tablist"><button type="button" role="tab" class="'+(t!=="direct"?"on":"")+'" onclick="igAdvSetTab(\'list\')">💸 السلف والطلبات</button><button type="button" role="tab" class="'+(t==="direct"?"on":"")+'" onclick="igAdvSetTab(\'direct\')">➕ سلفة مدير مباشر</button></div>'}
window.igAdvSetTab=function(t){if(t==="direct"&&!isAdmin()){toast("السلفة المباشرة للمدير فقط — استخدم «طلب سلفة»",true);return}window.igAdvTab=t;try{var c=document.getElementById("content");if(c&&currentPage==="hrAdvances"){c.innerHTML=window.viewHrAdvances();if(t==="direct")fillDirect()}else go("hrAdvances")}catch(e){go("hrAdvances")}};
function hookAdv(){var ov=window.viewHrAdvances;if(typeof ov!=="function"||ov.__r15)return;var w=function(){var adm=false;try{adm=isAdmin()}catch(_){}
  if(window.igAdvTab==="direct"&&adm){setTimeout(fillDirect,0);return'<h2>سلف الموظفين</h2>'+tabsHtml()+'<div class="card ig-adv-direct" id="igAdvDirect" data-igmx-off="1"><div class="ig-adv-load">بيجهّز شاشة السلفة...</div></div>'}
  var h=String(ov.apply(this,arguments));
  h=h.replace(/\s*<button class="btn ghost" onclick="hrAdvForm\(\)"[^>]*>[^<]*<\/button>/,"");
  /* ديسمبر 2026: بداية الاحتساب شهر/سنة بدل سنة-شهر */
  h=h.replace(/(<td class="c-inst-st"[^>]*>)(\d{4})-(\d{2})(<\/td>)/g,"$1$3/$2$4");
  h=h.replace(/تنبيه أقساط سلف[^<]*/,function(m){return m.replace(/\b(\d{4})-(\d{2})\b/g,"$2/$1")});
  h=h.replace('<div class="card hr-adv-card">','<div class="card hr-adv-card ig-adv-wrap">');
  if(adm)h=h.replace(/(<h2>سلف الموظفين<\/h2>)/,"$1"+tabsHtml());return h};w.__r15=1;window.viewHrAdvances=w}
var filling=false;
async function fillDirect(){var box=document.getElementById("igAdvDirect");if(!box||filling||box.dataset.ok)return;filling=true;var oOpen=window.openModal,cap=false;
  try{window.openModal=function(title,html,onOk){if(cap)return oOpen.apply(this,arguments);cap=true;var b=document.getElementById("igAdvDirect");if(!b)return;b.dataset.ok="1";advOk=onOk;
      b.innerHTML='<div class="ig-adv-dh">'+esc("سلفة مباشرة (مدير)")+'<small>بتتسجل على طول من غير دورة طلب واعتماد</small></div><div class="ig-adv-body">'+html+'</div><div class="ig-adv-foot"><button type="button" class="btn primary" onclick="igAdvDirectSave(false)">💾 حفظ السلفة</button><button type="button" class="btn ghost" onclick="igAdvDirectSave(true)" title="حفظ وترحيل الحركة">حفظ وترحيل</button><button type="button" class="btn ghost" onclick="igAdvDirectReset()">مسح الخانات</button></div>';window.openModal=oOpen};
    var f=window.hrAdvForm;if(typeof f!=="function")throw new Error("hrAdvForm");await f()}
  catch(e){console.warn("r15 adv",e);var b=document.getElementById("igAdvDirect");if(b&&!b.dataset.ok)b.innerHTML='<div class="chip warn">تعذر تجهيز الشاشة — '+esc((e&&e.message)||e)+'</div>'}
  finally{if(window.openModal!==oOpen)window.openModal=oOpen;filling=false;var nb=document.getElementById("igAdvDirect");if(nb&&!nb.dataset.ok&&!nb.querySelector(".chip.warn")&&(fillDirect.n=(fillDirect.n||0)+1)<20)setTimeout(fillDirect,120);else if(nb&&nb.dataset.ok)fillDirect.n=0}}
window.igAdvDirectReset=function(){var b=document.getElementById("igAdvDirect");if(b){delete b.dataset.ok;b.innerHTML='<div class="ig-adv-load">بيجهّز شاشة السلفة...</div>'}advOk=null;fillDirect()};
var saving=false;
window.igAdvDirectSave=function(post){var bx=document.getElementById("igAdvDirect");if(saving||typeof advOk!=="function"||!bx||!bx.dataset.ok)return;saving=true;try{window.__haPost=!!post;var r=advOk();if(r===false){window.__haPost=false;return}
  try{toast(post?"اتحفظت السلفة — جاري الترحيل":"اتحفظت السلفة ✓")}catch(_){}window.igAdvTab="list";advOk=null;setTimeout(function(){try{if(currentPage==="hrAdvances"){var c=document.getElementById("content");if(c)c.innerHTML=window.viewHrAdvances()}}catch(_){}},250)}finally{saving=false}};

var CSS='@media(min-width:901px){#content .tbx-fgrid:not(#_){grid-template-columns:repeat(7,minmax(0,1fr))!important;align-items:end}#content .tbx-fgrid:not(#_)>.ig-dp{grid-column:auto!important;grid-row:auto!important;order:0!important;margin:0!important;align-self:end}}'
+'#content .trade-report .page-head h2{color:#fff!important}#content .trade-report .page-head h2+div{color:#e3eaf5!important;opacity:1!important}#content .tbx-card .igr-hdr .en,#content .tbx-card .igr-hdr .mi span{color:#f3d98b!important;opacity:1!important}#content .tbx-card .igr-hdr .co,#content .tbx-card .igr-hdr .mi b,#content .tbx-card .igr-hdr h1{color:#fff!important;opacity:1!important}#content .tbx-card .igr-hdr .hscope .fl{color:#f3d98b!important}#content .tbx-card .igr-hdr .mi-diff span{color:#4a3200!important}#content .tbx-card .igr-hdr .mi-diff b{color:#1d1400!important}'
+'#content #partyStatementResults .sales-inst-table-wrap,#content #partyStatementResults .sales-inst-table-card{max-height:none!important;height:auto!important;min-height:0!important}'
+'.ig-dc{font-size:.78em;font-weight:800;margin-inline-start:4px;white-space:nowrap}.ig-dc.dr{color:#b91c1c}.ig-dc.cr{color:#047857}'
+'.ig-adv-tabs{display:flex;gap:6px;margin:2px 0 10px;border-bottom:2px solid var(--border,#e3e8f0);flex-wrap:wrap}'
+'.ig-adv-tabs button{appearance:none;border:1px solid var(--border,#e3e8f0);border-bottom:none;background:var(--surface-2,#f6f8fb);color:var(--text-dim,#5b6575);font:inherit;font-weight:800;font-size:13px;padding:8px 16px;border-radius:10px 10px 0 0;cursor:pointer;margin-bottom:-2px}'
+'.ig-adv-tabs button.on{background:#fff;color:var(--gold-text,#8a6100);border-color:#e6c36b;border-bottom:2px solid #fff;box-shadow:inset 0 3px 0 #d4a017}'
+'.ig-adv-direct{padding:14px 16px}.ig-adv-dh{font-weight:900;font-size:15px;color:var(--text,#16243a);margin-bottom:10px}.ig-adv-dh small{display:block;font-weight:700;font-size:11.5px;color:var(--text-dim,#6b7280);margin-top:2px}'
+'.ig-adv-foot{display:flex;gap:8px;flex-wrap:wrap;margin-top:14px;padding-top:12px;border-top:1px solid var(--border,#e3e8f0)}.ig-adv-load{padding:20px;text-align:center;color:var(--text-dim,#6b7280);font-weight:700}'
+'.cgx .cgx-draft .d-benef{grid-column:1/-1}html body #content#content:not(#_#_#_#_#_) .cgx .cgx-draft>.d-benef{grid-column:1/-1!important;order:1}'
+'@media(max-width:900px){.ig-adv-tabs{gap:4px;flex-wrap:nowrap}.ig-adv-tabs button{flex:1 1 0;padding:8px 6px;font-size:12px;white-space:nowrap}.ig-adv-direct{padding:10px}.ig-adv-direct .ha-grid{grid-template-columns:1fr 1fr!important;gap:8px!important}.ig-adv-direct .ha-grid .fld[style*="1/-1"]{grid-column:1/-1}.ig-adv-direct [style*="minmax(140px"],.ig-adv-direct [style*="minmax(170px"]{grid-template-columns:1fr 1fr!important}.ig-adv-foot{flex-wrap:nowrap}.ig-adv-foot .btn{flex:1 1 0;padding:0 6px;font-size:12px;white-space:nowrap}}';

/* ديسمبر 2026: «تاريخ نهاية السلفة» يوم/شهر/سنة وآخر يوم في الشهر لو اليوم مش موجود (كان بيطلع 2027-02-31) — للعرض بس، مش بيتحفظ */
(function(){function fixEnd(id,sid,nid){try{var e=document.getElementById(id),s=document.getElementById(sid),n=document.getElementById(nid);if(!e||!s||!s.value)return;var p=String(s.value).split("-").map(Number);if(p.length<3||!p[0])return;var k=Math.max(1,Math.round(+(n&&n.value)||1)),y=p[0],m=p[1]+(k-1);while(m>12){m-=12;y++}var last=new Date(y,m,0).getDate(),d=Math.min(p[2]||1,last);e.value=String(d).padStart(2,"0")+"/"+String(m).padStart(2,"0")+"/"+y}catch(_){}}
function wrap(name,id,sid,nid){var o=window[name];if(typeof o!=="function"||o.__igEnd)return;var w=function(){var r=o.apply(this,arguments);fixEnd(id,sid,nid);return r};w.__igEnd=1;window[name]=w}
function hk(){wrap("haSyncInst","haInstEnd","haInstStart","haInstN");wrap("hrqSyncInst","hrqInstEnd","hrqInstStart","hrqInstN")}hk();var t=0,iv=setInterval(function(){hk();if(++t>40)clearInterval(iv)},500)})();
/* ديسمبر 2026: قائمة السلف جدول بعرض كامل وسكرول (موبايل وكمبيوتر)، سلفة مدير مباشر مفتوحة بخاناتها، والتبويبات بتنزل مع الصفحة */
(function(){var N=":not(#_"+Array(31).join("#_")+")",W="html body #content .ig-adv-wrap"+N,T=W+">table.hr-adv-tbl",D="html body #content #igAdvDirect"+N;
CSS+=
/* التبويبات مش ثابتة */
"html body #content .ig-adv-tabs[role=tablist]"+N+"{position:static!important;top:auto!important;z-index:auto!important}"
/* الجدول */
+W+"{padding:0!important;overflow-x:auto!important;overflow-y:hidden!important;-webkit-overflow-scrolling:touch;border:1px solid #e3e8f0!important;border-radius:12px!important;background:#fff!important;box-shadow:0 1px 2px rgba(15,42,82,.05)!important;max-width:100%!important}"
+T+"{display:table!important;width:max-content!important;min-width:100%!important;max-width:none!important;table-layout:auto!important;border-collapse:separate!important;border-spacing:0!important;margin:0!important;border:0!important;background:#fff!important}"
+T+">thead{display:table-header-group!important}"+T+">tbody{display:table-row-group!important}"
+T+">thead>tr,"+T+">tbody>tr{display:table-row!important;grid-template-columns:none!important;padding:0!important;margin:0!important;border:0!important;border-radius:0!important;box-shadow:none!important;background:transparent!important}"
+T+">thead>tr>th{display:table-cell!important;width:auto!important;min-width:0!important;max-width:none!important;position:static!important;background:#14375e!important;color:#fff!important;font-size:12.5px!important;font-weight:800!important;line-height:1.35!important;padding:10px 12px!important;border:0!important;border-bottom:3px solid #d4a017!important;white-space:nowrap!important;text-align:right!important;vertical-align:middle!important}"
+T+">tbody>tr>td{display:table-cell!important;width:auto!important;min-width:0!important;max-width:none!important;position:static!important;padding:9px 12px!important;border:0!important;border-bottom:1px solid #e9edf3!important;font-size:13px!important;line-height:1.45!important;white-space:nowrap!important;overflow:visible!important;text-overflow:clip!important;vertical-align:middle!important;text-align:right!important;background:#fff!important;color:#16243a!important;grid-column:auto!important;grid-row:auto!important;justify-content:normal!important;flex-direction:row!important}"
+T+">tbody>tr:nth-child(even)>td{background:#f8fafc!important}"+T+">tbody>tr:hover>td{background:#fff8e6!important}"
+T+">tbody>tr>td::before{content:none!important;display:none!important}"
+T+">tbody>tr>td.c-emp{font-weight:800!important}"
+T+">tbody>tr>td.c-amt,"+T+">tbody>tr>td.c-inst-amt{direction:ltr!important;text-align:left!important;font-weight:800!important;color:#0f2a52!important;font-variant-numeric:tabular-nums}"
+T+">tbody>tr>td.c-inst-n{text-align:center!important}"
+T+">tbody>tr>td.c-note{white-space:normal!important;min-width:170px!important;max-width:260px!important}"
+T+">tbody>tr>td.c-no b{font-size:13.5px!important}"+T+">tbody>tr>td.c-no div{white-space:nowrap!important}"
+T+">tbody>tr>td.c-st .chip{white-space:nowrap!important;max-width:none!important;height:auto!important;display:inline-flex!important;align-items:center;margin:1px 0!important}"
+T+">tbody>tr>td.c-act{white-space:nowrap!important}"
+T+">tbody>tr>td.c-act .btn{display:inline-flex!important;align-items:center!important;justify-content:center!important;gap:4px!important;width:auto!important;min-width:0!important;max-width:none!important;height:30px!important;min-height:30px!important;padding:0 10px!important;margin:0 0 0 4px!important;font-size:12px!important;white-space:nowrap!important;overflow:visible!important;text-overflow:clip!important;vertical-align:middle!important;flex:none!important}"
+T+">tbody>tr>td.c-act .btn svg{width:15px!important;height:15px!important;flex:none}"
+T+">tbody>tr>td.c-act .btn i.igmx-ic{display:none!important}"
+T+">tbody>tr>td.c-act .btn[data-igk=print]{min-width:34px!important;padding:0 8px!important}"+T+">tbody>tr>td.c-act .btn>span{display:inline-flex!important;align-items:center!important}"
+"html body.page-hrAdvances #content"+N+"{height:auto!important;max-height:none!important;flex:1 1 0!important;min-height:0!important}"
+"@media(max-width:900px){"+T+">thead>tr>th{font-size:12px!important;padding:9px 10px!important}"+T+">tbody>tr>td{font-size:12.5px!important;padding:8px 10px!important}}"
/* سلفة مدير مباشر: كل الخانات ظاهرة، خانتين في الصف */
+D+" .chip.warn{display:block!important;white-space:normal!important;height:auto!important;max-width:100%!important;line-height:1.6!important;padding:8px 12px!important;border-radius:10px!important;overflow:visible!important;font-size:12px!important}"
+"@media(max-width:900px){"
+D+" .ha-grid{display:grid!important;grid-template-columns:minmax(0,1fr) minmax(0,1fr)!important;gap:8px 8px!important}"
+D+" .ha-grid>*{grid-column:auto!important;min-width:0!important;margin-bottom:0!important}"
+D+" .ha-grid>#haTypeAcc,"+D+" .ha-grid>.fld:has(#haNote){grid-column:1/-1!important}"
+D+" .ha-grid>.fld:has(#haType){order:1}"+D+" .ha-grid>.fld:has(#haEmp){order:2}"+D+" .ha-grid>#haTypeAcc{order:3;margin:-2px 2px 2px!important}"+D+" .ha-grid>.fld:has(#haDate){order:4}"+D+" .ha-grid>.fld:has(#haAmt){order:5}"+D+" .ha-grid>.fld:has(#haSrc){order:6}"+D+" .ha-grid>.fld:has(#haSrcName){order:7}"+D+" .ha-grid>.fld:has(#haNote){order:8}"
+D+" [style*='minmax(140px'],"+D+" [style*='minmax(170px']{display:grid!important;grid-template-columns:minmax(0,1fr) minmax(0,1fr)!important;gap:8px!important}"
+D+" .fld{min-width:0!important;margin:0!important}"+D+" .fld>span{font-size:11.5px!important;margin-bottom:3px!important;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}"
+D+" .fld .inp{min-height:42px!important;height:42px!important;font-size:13px!important;padding-top:0!important;padding-bottom:0!important;width:100%!important;min-width:0!important}"
+D+" .ig-adv-foot{display:flex!important;flex-wrap:nowrap!important;gap:6px!important}"+D+" .ig-adv-foot .btn{flex:1 1 0!important;min-width:0!important;height:42px!important;padding:0 6px!important;font-size:12px!important;white-space:nowrap!important}"
+"}";})();
try{var st=document.createElement("style");st.id="ig-r15-css";st.textContent=CSS;document.head.appendChild(st)}catch(_){}

function boot(){var ok=hookPrints();hookView();hookAdv();hookGo();fixNav();return ok}
boot();var tries=0,iv=setInterval(function(){tries++;boot();if(tries>40)clearInterval(iv)},500);
})();
