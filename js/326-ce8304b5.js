/* 326: شروط سداد الموردين — جدول أقساط المورد لكل أمر + توزيع مدفوعات الموردين على الأقساط + تقارير الأقساط والمتأخرات وكشف المورد بالأقساط */
(function(){"use strict";
var TBL="supplier_order_terms";
function q2(v){return Math.round((Number(v)||0)*100)/100}
function M(v){return Number(v||0).toLocaleString("en-US",{minimumFractionDigits:2,maximumFractionDigits:2})}
function E(v){return typeof escapeHtml==="function"?escapeHtml(String(v==null?"":v)):String(v==null?"":v).replace(/[&<>"']/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]})}
function A(v){return typeof escapeAttr==="function"?escapeAttr(String(v==null?"":v)):E(v)}
function DMY(v){var m=/^(\d{4})-(\d{2})-(\d{2})/.exec(String(v||""));return m?m[3]+"/"+m[2]+"/"+m[1]:String(v||"")}
function OK(v){try{return typeof txOrderKey==="function"?txOrderKey(v):String(v==null?"":v).trim().toLowerCase()}catch(e){return String(v==null?"":v).trim()}}
function SK(v){try{return typeof soKey==="function"?soKey(v):String(v==null?"":v).trim().toLowerCase()}catch(e){return String(v==null?"":v).trim().toLowerCase()}}
function who(){try{var u=typeof curU==="function"&&curU()||{};return u.name||u.username||""}catch(e){return""}}
function today(){var d=new Date();d.setHours(0,0,0,0);return d}
function todayStr(){var d=new Date();return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0")}
function addDays(d,n){try{if(typeof supPaymentDateAdd==="function")return supPaymentDateAdd(d,n)}catch(e){}var x=new Date(String(d)+"T00:00:00");if(isNaN(x))return"";x.setDate(x.getDate()+(+n||0));return x.getFullYear()+"-"+String(x.getMonth()+1).padStart(2,"0")+"-"+String(x.getDate()).padStart(2,"0")}
function daysBetween(a,b){var x=new Date(String(a)+"T00:00:00"),y=new Date(String(b)+"T00:00:00");if(isNaN(x)||isNaN(y))return"";return Math.round((y-x)/864e5)}
function cur(){try{return state.settings&&state.settings.currency||"ج.م"}catch(e){return"ج.م"}}
function coName(){try{return glCurrentCompanyName()||""}catch(e){return""}}
function canSave(){try{return can("shipments","edit")||can("saleOrder","edit")||can("purchaseOrders","edit")}catch(e){return false}}
function canSee(){try{return showBuy("supplierStatement")!==false}catch(e){return true}}

/* ================= التخزين ================= */
window.igSupTerms=window.igSupTerms||{};
var ready=false,loadErr="";
window.igSupTermsLoad=async function(){
  try{if(typeof sb==="undefined")return;var rows=[],from=0;for(;;){var r=await sb.from(TBL).select("*").order("order_no").range(from,from+999);if(r.error)throw r.error;rows=rows.concat(r.data||[]);if(!r.data||r.data.length<1000)break;from+=1000}
    var m={};rows.forEach(function(x){if(x&&x.order_no&&x.data)m[SK(x.order_no)]=Object.assign({},x.data,{_orderNo:x.order_no,_updatedAt:x.updated_at})});window.igSupTerms=m;ready=true;loadErr=""}
  catch(e){ready=false;loadErr=String(e&&e.message||e);console.warn("supplier terms load:",e)}};
window.igSupTermsSave=async function(orderNo,data){
  var no=String(orderNo||"").trim();if(!no)throw new Error("لا يوجد رقم أمر");
  var prev=window.igSupTerms[SK(no)]||null,hist=(prev&&Array.isArray(prev.history)?prev.history:[]).slice(-19);
  if(prev)hist.push({at:prev.updatedAt||prev._updatedAt||"",by:prev.updatedBy||"",mode:prev.mode,cashPct:prev.cashPct,installments:prev.installments,periodDays:prev.periodDays,rows:prev.rows});
  var d=Object.assign({},data,{history:hist,updatedAt:new Date().toISOString(),updatedBy:who(),source:data.source||"manual"});
  delete d._orderNo;delete d._updatedAt;
  var r=await sb.from(TBL).upsert({order_no:no,data:d,updated_at:new Date().toISOString()},{onConflict:"order_no"});
  if(r.error)throw r.error;window.igSupTerms[SK(no)]=Object.assign({},d,{_orderNo:no});return d};
try{var _lot=window.loadOrderTermsFromSupabase;if(typeof _lot==="function")window.loadOrderTermsFromSupabase=async function(){var a=_lot.apply(this,arguments);try{await window.igSupTermsLoad()}catch(e){}return a}}catch(e){}
setTimeout(function(){try{if(!ready&&typeof sb!=="undefined"&&typeof curU==="function"&&curU())window.igSupTermsLoad()}catch(e){}},4000);

/* ================= خطة العميل للأمر (نفس منطق سجل أقساط العملاء) ================= */
function orderShipments(orderNo){var k=OK(orderNo),so=(state.saleOrders||[]).find(function(o){return OK(o.orderNo)===k})||null;
  return(state.shipments||[]).filter(function(s){return(s.saleOrderNo&&OK(s.saleOrderNo)===k)||(so&&String(s.saleOrderId)===String(so.id))})}
function lastDate(docs){return docs.map(function(x){return String(x.date||"").slice(0,10)}).filter(Boolean).sort().pop()||""}
function custParts(orderNo,docsIn){
  var docs=docsIn||orderShipments(orderNo),so=(state.saleOrders||[]).find(function(o){return OK(o.orderNo)===OK(orderNo)})||null;
  var items=[];docs.forEach(function(s){(s.items||[]).forEach(function(it){items.push({s:s,it:it})})});
  var parts=[],plan=null;try{plan=supGroupedPaymentInfo(items,orderNo)||{}}catch(e){plan={}}
  var invDate=String(so&&so.date||lastDate(docs)||"").slice(0,10);
  var total=plan.total!=null&&isFinite(+plan.total)?+plan.total:0;
  if(!(total>0))total=items.reduce(function(a,x){try{return a+(+supplyAmounts(x.s,x.it).total||0)}catch(e){return a}},0);
  var cash=plan.cashValue;if(cash==null&&plan.cashPct!=null&&isFinite(+plan.cashPct))cash=total*+plan.cashPct/100;
  if(cash!=null&&+cash>.004)parts.push({no:0,amount:+cash,due:String(plan.cashDueDate||invDate||"").slice(0,10)});
  (plan.schedule||[]).forEach(function(d,i){var a=+d.amount||0;if(a>.004)parts.push({no:i+1,amount:a,due:String(d.date||d.dueDate||"").slice(0,10)})});
  if(!parts.length){var t=null;try{t=termsFromOrder(orderNo)}catch(e){}if(t&&t.cashPct!==""&&t.cashPct!=null)return termsRows({cashPct:t.cashPct,installments:t.installments,periodDays:t.periodDays},lastDate(docs))}
  var sum=parts.reduce(function(a,p){return a+p.amount},0);if(!(sum>0))return[];
  return parts.map(function(p){return{no:p.no,label:p.no===0?"نقدي":"قسط "+p.no,pct:p.amount/sum*100,due:p.due}})}
function termsRows(t,base){var cp=t.cashPct===""||t.cashPct==null?NaN:+t.cashPct;if(!isFinite(cp)||cp<0||cp>100)return[];
  var n=Math.max(0,parseInt(t.installments,10)||0),days=Math.max(0,+t.periodDays||0),out=[];
  if(cp>0||n<=0||cp>=100)out.push({no:0,label:"نقدي",pct:cp>0&&n>0?cp:100,due:base});
  if(n>0&&cp<100)for(var i=1;i<=n;i++)out.push({no:i,label:"قسط "+i,pct:(100-cp)/n,due:base?addDays(base,days*i):""});
  return out}
/* شروط المورد الفعالة لأمر */
function effTerms(orderNo){return window.igSupTerms[SK(orderNo)]||null}
window.igSupPlanRows=function(orderNo,docs,override){
  var t=override||effTerms(orderNo),base=lastDate(docs||orderShipments(orderNo));
  if(!t||t.mode==="customer"||!t.mode)return{mode:"customer",rows:custParts(orderNo,docs),t:t};
  if(t.mode==="rows"&&Array.isArray(t.rows)&&t.rows.length)return{mode:"rows",rows:t.rows.map(function(r){return{no:+r.no||0,label:r.label||((+r.no||0)===0?"نقدي":"قسط "+r.no),pct:+r.pct||0,due:String(r.due||"").slice(0,10)}}),t:t};
  return{mode:"terms",rows:termsRows(t,base),t:t}};
function amountsOf(rows,total){var out=[],acc=0,sumP=rows.reduce(function(a,r){return a+(+r.pct||0)},0)||100;
  rows.forEach(function(r,i){var a=i===rows.length-1&&sumP<=100.005?q2(total*(Math.min(sumP,100)/100)-acc):q2(total*(+r.pct||0)/100);acc=q2(acc+a);out.push(Object.assign({},r,{amount:a}))});return out}

/* ================= توزيع المدفوعات على أقساط المورد ================= */
function validOut(e,sup,excl){return e&&e.id!==excl&&e.direction==="out"&&String(e.supplier||"").trim()===sup&&!(e.method==="bank"&&e.status!=="collected"&&e.status!=="endorsed_out")&&e.status!=="returned"}
function splitOrder(base,sup,excl,ovr){
  var so=(state.saleOrders||[]).find(function(o){return String(o.id)===String(base.orderId)})||null;
  var docs=(state.shipments||[]).filter(function(s){return String(s.supplier||"").trim()===sup&&((s.saleOrderNo&&OK(s.saleOrderNo)===OK(base.orderNo))||(so&&String(s.saleOrderId)===String(so.id)))});
  if(!docs.length&&!ovr)return null;
  var plan=window.igSupPlanRows(base.orderNo,orderShipments(base.orderNo),ovr);if(!plan.rows.length)return null;
  var rows=amountsOf(plan.rows,+base.total||0);
  var expl={};(state.treasuryEntries||[]).forEach(function(e){if(!validOut(e,sup,excl))return;(e.allocations||[]).forEach(function(a){if(!(+a.amount>0))return;var ok=false;try{ok=txAllocMatches(a,so,base.orderNo)}catch(x){ok=OK(a.orderNo)===OK(base.orderNo)}if(!ok)return;var i=+a.installment||0;expl[i]=(expl[i]||0)+(+a.amount)})});
  rows.forEach(function(r){r.paid=q2(expl[r.no]||0)});
  return rows.map(function(r){var rem=(igCents(r.amount)-igCents(r.paid))/100;return{orderId:base.orderId,orderNo:base.orderNo,date:base.date,total:base.total,installment:r.no,label:r.label,pct:r.pct,due:r.due||base.due,amount:r.amount,paid:r.paid,remaining:rem>0?rem:0,supTermsMode:plan.mode}})}
var _orig=window.txInvoiceRowsForSupplier;
if(typeof _orig==="function"&&!_orig.__igSup){
  var wrapped=function(supplier,excludeEntryId){var base=_orig.apply(this,arguments);if(window.IG_SUP_INST_OFF)return base;
    var sup=String(supplier||"").trim(),out=[];
    base.forEach(function(r){if(/^ADJ-/.test(String(r.orderNo||""))||+r.installment!==0){out.push(r);return}var s=null;try{s=splitOrder(r,sup,excludeEntryId)}catch(e){console.warn("sup split",e)}if(s&&s.length)out.push.apply(out,s);else out.push(r)});
    return out.sort(function(a,b){return String(a.due).localeCompare(String(b.due))||String(a.orderNo).localeCompare(String(b.orderNo),undefined,{numeric:true})||(+a.installment||0)-(+b.installment||0)})};
  wrapped.__igSup=true;wrapped.__orig=_orig;window.txInvoiceRowsForSupplier=wrapped}

/* ================= فواتير المشتريات المباشرة ================= */
function purRows(){var out=[];try{(igPurchaseDocs.invoices||[]).forEach(function(inv){if(inv._pm||inv.status!=="posted")return;var linked="";try{linked=igPurchasePolicyKey(inv)||""}catch(e){}if(linked)return;var sup=String(inv.supplier||"").trim();if(!sup)return;var amt=0;try{amt=+((inv.totals||igPcalc(inv)).net)||0}catch(e){}if(amt<=.009)return;
  var t=inv.supplierTerms||{},rows=termsRows(t,String(inv.date||"").slice(0,10));if(!rows.length)rows=[{no:0,label:"فاتورة مشتريات",pct:100,due:String(inv.dueDate||inv.date||"").slice(0,10)}];
  var ar=amountsOf(rows,amt),pool=(inv.purchasePayments||[]).reduce(function(a,p){return a+(+p.amount||0)},0);
  ar.forEach(function(r){var t2=Math.min(r.amount,pool);pool=q2(pool-t2);var rem=r.amount-t2;out.push({supplier:sup,orderId:inv.id,orderNo:"فاتورة "+(inv.docNo||""),date:String(inv.date||"").slice(0,10),total:amt,installment:r.no,label:r.label,pct:r.pct,due:r.due,amount:r.amount,paid:q2(t2),remaining:rem<.01?0:q2(rem),pur:true})})})}catch(e){}return out}

/* ================= صفوف التقارير ================= */
function supNames(){var s=new Set;try{(partyNames(state.suppliers)||[]).forEach(function(n){if(n)s.add(String(n).trim())})}catch(e){}(state.shipments||[]).forEach(function(x){var n=String(x.supplier||"").trim();if(n)s.add(n)});return Array.from(s).sort(function(a,b){return a.localeCompare(b,"ar")})}
function credit(sup){try{return q2(ssSupplierCredit(sup))}catch(e){return 0}}
function statusOf(r,t0){if(r.remaining<=.004)return"paid";if(!r.due)return"none";var d=new Date(r.due+"T00:00:00");if(isNaN(d))return"none";var days=Math.round((t0-d)/864e5);r.days=days;if(days>=0)return"late";if(days>=-7)return"soon";return"future"}
var ST={paid:"مسدد",late:"متأخر",soon:"خلال 7 أيام",future:"قادم",none:"بدون تاريخ"};
function allRows(fifo){var t0=today(),out=[];supNames().forEach(function(sup){var rs=[];try{rs=window.txInvoiceRowsForSupplier(sup)||[]}catch(e){rs=[]}
    rs.forEach(function(r){out.push(Object.assign({supplier:sup,adj:/^ADJ-/.test(String(r.orderNo||""))},r,{paidAlloc:+r.paid||0,paidVirt:0}))})});
  purRows().forEach(function(r){out.push(Object.assign({paidAlloc:r.paid,paidVirt:0},r))});
  if(fifo){var by={};out.forEach(function(r){(by[r.supplier]=by[r.supplier]||[]).push(r)});Object.keys(by).forEach(function(sup){var c=credit(sup);if(c<=.004)return;by[sup].filter(function(r){return r.remaining>.004}).sort(function(a,b){return String(a.due||"9999").localeCompare(String(b.due||"9999"))||(+a.installment||0)-(+b.installment||0)}).forEach(function(r){if(c<=.004)return;var t=Math.min(c,r.remaining);c=q2(c-t);r.paidVirt=q2(t);r.paid=q2(r.paid+t);r.remaining=q2(r.remaining-t)})})}
  out.forEach(function(r){r.days=0;r.st=statusOf(r,t0);r.late=r.st==="late"?r.remaining:0});
  return out}

/* ================= الشاشة ================= */
var PK="ig_supInst_prefs_v1",F={sup:"",q:"",st:"",from:"",to:"",fifo:false,sort:"due"};
try{Object.assign(F,JSON.parse(localStorage.getItem(PK)||"{}"))}catch(e){}F.fifo=false;
function save(){try{localStorage.setItem(PK,JSON.stringify(F))}catch(e){}}
var PAGES={supInst:["💳 أقساط ومستحقات الموردين","كل قسط مستحق للمورد على كل أمر: القيمة والمسدد والمتبقي والحالة"],supOverdue:["📉 متأخرات ومستحقات الموردين","لكل مورد: المتأخر والمستحق خلال الأسبوع والقادم ورصيده الدائن"],supInstStatement:["📒 كشف مورد بالأقساط","أقساط المورد أمر بأمر، والمدفوع والمتبقي، والرصيد الجاري"]};
function filtered(page){var rows=allRows(false),q=String(F.q||"").trim().toLowerCase();
  return rows.filter(function(r){if(F.sup&&r.supplier!==F.sup)return false;if(page!=="supOverdue"&&F.st){if(F.st==="open"){if(!(r.remaining>.004))return false}else if(r.st!==F.st)return false}
    if(page!=="supOverdue"&&F.from&&(!r.due||r.due<F.from))return false;if(page!=="supOverdue"&&F.to&&(!r.due||r.due>F.to))return false;
    if(q&&![r.orderNo,r.supplier,r.label,DMY(r.due)].some(function(v){return String(v||"").toLowerCase().indexOf(q)>=0}))return false;return true})}
function sorted(rows){var s=F.sort;return rows.slice().sort(function(a,b){if(s==="supplier")return a.supplier.localeCompare(b.supplier,"ar")||String(a.due).localeCompare(String(b.due));if(s==="order")return String(a.orderNo).localeCompare(String(b.orderNo),undefined,{numeric:true})||(a.installment-b.installment);if(s==="remaining")return b.remaining-a.remaining;if(s==="days")return(b.st==="late"?b.days:-1e9)-(a.st==="late"?a.days:-1e9);return String(a.due||"9999").localeCompare(String(b.due||"9999"))||String(a.orderNo).localeCompare(String(b.orderNo),undefined,{numeric:true})||a.installment-b.installment})}
function pctTxt(r){return r.pct!=null&&isFinite(+r.pct)&&+r.pct>0?(Math.round(+r.pct*100)/100)+"%":""}
function stChip(r){return'<span class="sit-st sit-'+r.st+'">'+(r.st==="late"?"متأخر "+r.days+" يوم":ST[r.st])+"</span>"}
var viewOwn=function(page){page=PAGES[page]?page:"supInst";var names=supNames(),P=PAGES[page];
  var supOpt='<option value="">'+(page==="supInstStatement"?"— اختر المورد —":"كل الموردين")+"</option>"+names.map(function(n){return'<option value="'+A(n)+'"'+(F.sup===n?" selected":"")+">"+E(n)+"</option>"}).join("");
  if(page==="supInstStatement"&&!F.sup&&names.length){var best="",bv=-1;names.forEach(function(n){var c=(state.shipments||[]).filter(function(s){return String(s.supplier||"").trim()===n}).length;if(c>bv){bv=c;best=n}});F.sup=best;supOpt=supOpt.replace('value="'+A(best)+'"','value="'+A(best)+'" selected')}
  var stOpt=[["","كل الحالات"],["open","غير مسدد (الكل)"],["late","متأخر"],["soon","مستحق خلال 7 أيام"],["future","قادم"],["paid","مسدد"]].map(function(o){return'<option value="'+o[0]+'"'+(F.st===o[0]?" selected":"")+">"+o[1]+"</option>"}).join("");
  var sortOpt=[["due","تاريخ الاستحقاق"],["supplier","المورد"],["order","أمر البيع"],["remaining","المتبقي"],["days","مدة التأخير"]].map(function(o){return'<option value="'+o[0]+'"'+(F.sort===o[0]?" selected":"")+">"+o[1]+"</option>"}).join("");
  return'<div class="trade-report sit-page" dir="rtl" data-page="'+page+'"><div class="page-head"><div><h2>'+P[0]+'</h2><div class="sit-sub">'+P[1]+'</div></div><div class="spacer"></div><button class="btn ghost" onclick="supInstExport(\'pdf\')">🖨 عرض / PDF</button><button class="btn" onclick="supInstExport(\'excel\')">⬇ Excel</button></div>'+
  '<div class="card sit-f"><div class="body"><div class="fgrid sit-grid">'+
  '<div class="fld"><label>المورد</label><select class="inp" onchange="supInstSet(\'sup\',this.value)">'+supOpt+"</select></div>"+
  (page==="supOverdue"?"":'<div class="fld"><label>حالة القسط</label><select class="inp" onchange="supInstSet(\'st\',this.value)">'+stOpt+"</select></div>"+
  '<div class="fld"><label>استحقاق من</label><input class="inp" type="date" value="'+A(F.from)+'" onchange="supInstSet(\'from\',this.value)"></div>'+
  '<div class="fld"><label>استحقاق إلى</label><input class="inp" type="date" value="'+A(F.to)+'" onchange="supInstSet(\'to\',this.value)"></div>')+
  (page==="supInst"?'<div class="fld"><label>ترتيب حسب</label><select class="inp" onchange="supInstSet(\'sort\',this.value)">'+sortOpt+"</select></div>":"")+
  '<div class="fld"><label>بحث</label><input class="inp" type="search" value="'+A(F.q)+'" placeholder="أمر أو قسط" onchange="supInstSet(\'q\',this.value)"></div>'+
  '<div class="fld"><label>&nbsp;</label><button type="button" class="btn ghost" onclick="supInstReset()">↺ مسح الفلتر</button></div>'+
  '</div></div></div><div id="supInstResults"></div></div>'};
window.supInstSet=function(k,v){F[k]=v;save();renderOwn()};
window.supInstReset=function(){F={sup:"",q:"",st:"",from:"",to:"",fifo:false,sort:"due"};save();try{go(currentPage)}catch(e){renderOwn()}};
function sumOf(rows,k){return q2(rows.reduce(function(a,r){return a+(+r[k]||0)},0))}
function kpis(rows,page){var C=cur(),late=rows.filter(function(r){return r.st==="late"}),soon=rows.filter(function(r){return r.st==="soon"});
  var k=[["عدد الأقساط",String(rows.length),""],["إجمالي الأقساط",M(sumOf(rows,"amount"))+" <em>"+E(C)+"</em>",""],["المسدد",M(sumOf(rows,"paid"))+" <em>"+E(C)+"</em>","ok"],["المتبقي",M(sumOf(rows,"remaining"))+" <em>"+E(C)+"</em>","gold"],["المتأخر",M(sumOf(late,"remaining"))+" <em>"+late.length+" قسط</em>","late"],["مستحق خلال 7 أيام",M(sumOf(soon,"remaining"))+" <em>"+soon.length+" قسط</em>","soon"]];
  return'<div class="sit-kpis">'+k.map(function(x){return'<div class="k '+x[2]+'"><span>'+x[0]+"</span><b>"+x[1]+"</b></div>"}).join("")+"</div>"}
function regTable(rows,ui){var b=rows.map(function(r,i){return'<tr class="sit-r-'+r.st+'"><td>'+(i+1)+'</td><td class="lb">'+E(r.supplier)+'</td><td class="no">'+E(r.orderNo)+"</td><td>"+DMY(r.date)+'</td><td class="n">'+M(r.total)+'</td><td class="lb">'+E(r.label)+'</td><td class="pc">'+pctTxt(r)+"</td><td><b>"+DMY(r.due)+'</b></td><td class="n">'+M(r.amount)+'</td><td class="n">'+(r.paid>.004?M(r.paid):"-")+(ui&&r.paidVirt>.004?'<small class="sit-v" title="من الدفعات غير الموزّعة (عرض فقط)">منها '+M(r.paidVirt)+" غير موزّع</small>":"")+'</td><td class="n rem">'+(r.remaining>.004?M(r.remaining):"-")+"</td><td>"+stChip(r)+"</td></tr>"}).join("");
  if(!rows.length)b='<tr><td colspan="12" class="empty-r">مفيش أقساط مطابقة للفلتر</td></tr>';
  return'<table class="sit-t rprt-tbl"><thead><tr><th>#</th><th>المورد</th><th>أمر البيع</th><th>تاريخ التوريد</th><th>إجمالي المشتريات</th><th>نوع السداد</th><th>النسبة</th><th>تاريخ الاستحقاق</th><th>قيمة القسط</th><th>المسدد</th><th>المتبقي</th><th>الحالة</th></tr></thead><tbody>'+b+"</tbody>"+(rows.length?'<tfoot><tr class="gt"><td colspan="8" class="lb">الإجمالي — '+rows.length+' قسط</td><td class="n">'+M(sumOf(rows,"amount"))+'</td><td class="n">'+M(sumOf(rows,"paid"))+'</td><td class="n">'+M(sumOf(rows,"remaining"))+"</td><td></td></tr></tfoot>":"")+"</table>"}
function sumRows(rows){var by={};rows.forEach(function(r){var g=by[r.supplier]=by[r.supplier]||{sup:r.supplier,amount:0,paid:0,rem:0,late:0,lateN:0,soon:0,soonN:0,fut:0,oldest:"",maxDays:0,orders:new Set};g.amount+=r.amount;g.paid+=r.paid;g.rem+=r.remaining;g.orders.add(r.orderNo);if(r.st==="late"){g.late+=r.remaining;g.lateN++;if(!g.oldest||r.due<g.oldest)g.oldest=r.due;if(r.days>g.maxDays)g.maxDays=r.days}else if(r.st==="soon"){g.soon+=r.remaining;g.soonN++}else if(r.st==="future"||r.st==="none")g.fut+=r.remaining});
  return Object.keys(by).map(function(k){var g=by[k];g.credit=credit(k);g.net=q2(g.rem-g.credit);return g}).filter(function(g){return g.amount>.004}).sort(function(a,b){return b.late-a.late||b.rem-a.rem})}
function sumTable(gs){var b=gs.map(function(g){return'<tr><td class="lb"><b>'+E(g.sup)+'</b></td><td class="n">'+g.orders.size+'</td><td class="n">'+M(g.amount)+'</td><td class="n">'+M(g.paid)+'</td><td class="n late">'+(g.late>.004?M(g.late):"-")+'</td><td class="n">'+(g.lateN||"-")+"</td><td>"+(g.oldest?DMY(g.oldest)+" <small>("+g.maxDays+" يوم)</small>":"-")+'</td><td class="n">'+(g.soon>.004?M(g.soon):"-")+'</td><td class="n">'+(g.fut>.004?M(g.fut):"-")+'</td><td class="n rem">'+M(g.rem)+"</td>"+(F.fifo?"":'<td class="n">'+(g.credit>.004?M(g.credit):"-")+'</td><td class="n rem">'+M(g.net)+"</td>")+"</tr>"}).join("");
  if(!gs.length)b='<tr><td colspan="12" class="empty-r">مفيش مستحقات للموردين</td></tr>';
  var T=function(k){return q2(gs.reduce(function(a,g){return a+(+g[k]||0)},0))};
  return'<table class="sit-t rprt-tbl"><thead><tr><th>المورد</th><th>عدد الأوامر</th><th>إجمالي الأقساط</th><th>المسدد</th><th>المتأخر</th><th>أقساط متأخرة</th><th>أقدم استحقاق متأخر</th><th>خلال 7 أيام</th><th>قادم</th><th>إجمالي المتبقي</th>'+(F.fifo?"":"<th>دفعات غير موزّعة</th><th>الصافي بعدها</th>")+"</tr></thead><tbody>"+b+"</tbody>"+(gs.length?'<tfoot><tr class="gt"><td class="lb">الإجمالي</td><td></td><td class="n">'+M(T("amount"))+'</td><td class="n">'+M(T("paid"))+'</td><td class="n">'+M(T("late"))+'</td><td class="n">'+T("lateN")+'</td><td></td><td class="n">'+M(T("soon"))+'</td><td class="n">'+M(T("fut"))+'</td><td class="n">'+M(T("rem"))+"</td>"+(F.fifo?"":'<td class="n">'+M(T("credit"))+'</td><td class="n">'+M(T("net"))+"</td>")+"</tr></tfoot>":"")+"</table>"}
function stmtTable(rows,ui){var by=[],idx={};sorted(rows).sort(function(a,b){return String(a.date||"").localeCompare(String(b.date||""))||String(a.orderNo).localeCompare(String(b.orderNo),undefined,{numeric:true})||a.installment-b.installment}).forEach(function(r){var k=r.orderNo;if(!(k in idx)){idx[k]=by.length;by.push({no:k,date:r.date,total:r.total,rows:[]})}by[idx[k]].rows.push(r)});
  var run=0,b="";by.forEach(function(g){var a=0,p=0,rm=0;b+='<tr class="grp"><td colspan="9"><div class="gh"><span class="cd">أمر '+E(g.no)+'</span><span class="tx">تاريخ التوريد '+DMY(g.date)+'</span><span class="tx">إجمالي المشتريات '+M(g.total)+"</span></div></td></tr>";
    g.rows.forEach(function(r){run=q2(run+r.remaining);a+=r.amount;p+=r.paid;rm+=r.remaining;b+='<tr class="sit-r-'+r.st+'"><td class="lb">'+E(r.label)+'</td><td class="pc">'+pctTxt(r)+"</td><td><b>"+DMY(r.due)+'</b></td><td class="n">'+M(r.amount)+'</td><td class="n">'+(r.paid>.004?M(r.paid):"-")+(ui&&r.paidVirt>.004?'<small class="sit-v">منها '+M(r.paidVirt)+" غير موزّع</small>":"")+'</td><td class="n rem">'+(r.remaining>.004?M(r.remaining):"-")+"</td><td>"+stChip(r)+'</td><td class="n">'+(r.st==="late"?r.days:"-")+'</td><td class="n run">'+M(run)+"</td></tr>"});
    b+='<tr class="sub"><td class="lb" colspan="3">إجمالي أمر '+E(g.no)+'</td><td class="n">'+M(a)+'</td><td class="n">'+M(p)+'</td><td class="n">'+M(rm)+'</td><td colspan="3"></td></tr>'});
  if(!by.length)b='<tr><td colspan="9" class="empty-r">'+(F.sup?"مفيش أقساط للمورد ده في الفلتر":"اختر المورد")+"</td></tr>";
  return'<table class="sit-t rprt-tbl"><thead><tr><th>نوع السداد</th><th>النسبة</th><th>تاريخ الاستحقاق</th><th>قيمة القسط</th><th>المسدد</th><th>المتبقي</th><th>الحالة</th><th>أيام التأخير</th><th>المتبقي التراكمي</th></tr></thead><tbody>'+b+"</tbody>"+(by.length?'<tfoot><tr class="gt"><td class="lb" colspan="3">الإجمالي</td><td class="n">'+M(sumOf(rows,"amount"))+'</td><td class="n">'+M(sumOf(rows,"paid"))+'</td><td class="n">'+M(sumOf(rows,"remaining"))+'</td><td colspan="3"></td></tr></tfoot>':"")+"</table>"}
function notes(page){var c=F.sup?credit(F.sup):supNames().reduce(function(a,n){return a+credit(n)},0);
  return'<div class="tbx-note sit-note">المسدد = السدادات المتسكنة على نفس رقم القسط، والزيادة بتفضل على نفس القسط. '+(c>.004?("فيه سدادات مش متسكنة بقيمة <b>"+M(c)+"</b> لسه رصيد مقدم للمورد. تقدر تسكنها من تسوية فواتير الموردين."):"")+"</div>"}
var renderOwn=function(){var el=document.getElementById("supInstResults");if(!el)return;var page=(document.querySelector(".sit-page")||{}).getAttribute?document.querySelector(".sit-page").getAttribute("data-page"):"supInst";
  if(!canSee()){el.innerHTML='<div class="card"><div class="body">ليس لديك صلاحية عرض أسعار الشراء.</div></div>';return}
  var rows=filtered(page);
  if(page==="supOverdue"){var gs=sumRows(rows);el.innerHTML=kpis(rows,page)+'<div class="sit-wrap" data-igmx-off="1">'+sumTable(gs)+"</div>"+notes(page);return}
  if(page==="supInstStatement"){el.innerHTML=kpis(rows,page)+'<div class="sit-wrap" data-igmx-off="1">'+stmtTable(rows,true)+"</div>"+notes(page);return}
  el.innerHTML=kpis(rows,page)+'<div class="sit-wrap" data-igmx-off="1">'+regTable(sorted(rows),true)+"</div>"+notes(page)};
var PCSS='<style>.sit-t{width:100%}.sit-t td.lb{text-align:right!important}.sit-t td.late,.sit-t tr.sit-r-late td.rem{color:#b91c1c!important;font-weight:900!important}.sit-t tr.grp td{background:#0f2a52!important;color:#f5c453!important;text-align:right!important}.sit-t tr.grp .gh{display:flex;gap:12px}.sit-t tr.grp .cd{background:#f5c453;color:#0f2a52;border-radius:4px;padding:0 7px;font-weight:900}.sit-t tr.grp .tx{color:#e2e8f0;font-size:10.5px}.sit-t tr.sub td{background:#fef3c7!important;color:#78350f!important;font-weight:900!important}tr.gt td{background:#0f2a52!important;color:#f5c453!important;font-weight:900!important}.sit-st{font-weight:800}.sit-late{color:#b91c1c}.sit-paid{color:#15803d}.sit-soon{color:#b45309}</style>';
window.supInstExport=function(fmt){var pg=document.querySelector(".sit-page"),page=pg?pg.getAttribute("data-page"):"supInst",rows=filtered(page),C=cur(),P=PAGES[page];
  if(!rows.length){toast("مفيش بيانات في الفلتر ده","err");return}
  var tb=PCSS+(page==="supOverdue"?sumTable(sumRows(rows)):page==="supInstStatement"?stmtTable(rows,false):regTable(sorted(rows),false));
  var fl=[F.sup?"المورد: "+F.sup:"كل الموردين",F.st&&page!=="supOverdue"?"الحالة: "+(F.st==="open"?"غير مسدد":ST[F.st]):"",F.from||F.to?"استحقاق "+(F.from?"من "+DMY(F.from):"")+(F.to?" إلى "+DMY(F.to):""):"","تاريخ التقرير: "+DMY(todayStr())].filter(Boolean);
  var late=rows.filter(function(r){return r.st==="late"});
  var o={emoji:"💳",title:P[0].replace(/^\S+\s/,""),titleEn:"SUPPLIER INSTALLMENTS",sub:coName(),filters:fl,kpis:[{lbl:"إجمالي الأقساط",val:M(sumOf(rows,"amount"))+" "+C,color:"#0f2a52"},{lbl:"المسدد",val:M(sumOf(rows,"paid"))+" "+C,color:"#1f7a4c"},{lbl:"المتبقي",val:M(sumOf(rows,"remaining"))+" "+C,color:"#d4a017"},{lbl:"المتأخر",val:M(sumOf(late,"remaining"))+" "+C,color:"#b91c1c"}],tableHtml:tb,note:coName()};
  var html;try{html=igProReportHtml(o);var l=window.coLogoCur&&window.coLogoCur();if(l)html=html.replace('<span class="emoji">💳</span>','<img src="'+A(l)+'" alt="" style="height:40px;max-width:96px;object-fit:contain;background:#fff;border-radius:6px;padding:2px">')}catch(e){html='<!DOCTYPE html><html lang="ar" dir="rtl"><head><meta charset="UTF-8"><title>'+E(o.title)+"</title></head><body><h2>"+E(o.title)+"</h2><p>"+E(fl.join(" · "))+"</p>"+tb+"</body></html>"}
  var nm=o.title.replace(/\s+/g,"_")+(F.sup?"_"+F.sup:"");
  if(fmt==="excel"){try{igSaveXlsx(html,typeof igSafeFileName==="function"?igSafeFileName(nm):nm);toast("تم تجهيز ملف Excel","ok")}catch(e){toast("مقدرتش أعمل ملف Excel: "+(e&&e.message||e),"err")}}else openReportPreview(html,o.title)};


/* ================= وضع الموردين: نفس صفحات أقساط ومتأخرات العملاء بالظبط ================= */
var SUPM={on:0,force:0,swapped:false,cust:null,mo:null};window.__igSupMode=SUPM;
var SUPPK="ig_supInst_si_v1";
function supPage(){try{return currentPage==="supInst"||currentPage==="supOverdue"}catch(e){return false}}
function supActive(){return!SUPM.force&&(SUPM.on>0||supPage())}
window.igSupModeActive=supActive;
function custOnly(fn){return function(){SUPM.force++;try{return fn.apply(this,arguments)}finally{SUPM.force--}}}
function withSup(page,fn){var prev=currentPage;SUPM.on++;try{currentPage=page;return fn()}finally{if(currentPage===page)currentPage=prev;SUPM.on--}}
/* الكلمات */
var SWR=[[/سجل الأقساط والمستحقات/g,"سجل أقساط ومستحقات الموردين"],[/سجل_الأقساط_/g,"سجل_أقساط_الموردين_"],[/تقرير الأقساط/g,"تقرير أقساط الموردين"],[/إجمالي_المتأخرات_/g,"إجمالي_متأخرات_الموردين_"],[/إجمالي المتأخرات(?! المستحقة)/g,"إجمالي متأخرات الموردين"],[/العملاء/g,"الموردين"],[/العميل/g,"المورد"],[/عملاء/g,"موردين"],[/عميل/g,"مورد"],[/التحصيلات/g,"السدادات"],[/تحصيلات/g,"سدادات"],[/التحصيل/g,"السداد"],[/تحصيل/g,"سداد"],[/المديونية/g,"المستحقات"],[/مديونية/g,"مستحقات"],[/CUSTOMERS/g,"SUPPLIERS"],[/CUSTOMER/g,"SUPPLIER"],[/Customers/g,"Suppliers"],[/Customer/g,"Supplier"],[/\bInstallments/g,"Supplier_Installments"]];
var SWT=/سجل[ _]الأقساط|تقرير الأقساط|إجمالي_?المتأخرات|عميل|عملاء|تحصيل|مديونية|CUSTOMER|Customer|Installments/;
function SW(s){if(typeof s!=="string"||!SWT.test(s))return s;SWR.forEach(function(p){s=s.replace(p[0],p[1])});return s}
function swDC(s){return typeof s!=="string"?s:s.replace(/(^|[^\u0600-\u06FF])(مدين|دائن)(?![\u0600-\u06FF])/g,function(m,p,w){return p+(w==="مدين"?"دائن":"مدين")})}
function OUT(s){return swDC(SW(s))}
function swDom(root){if(!root)return;try{var w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT,null),n,list=[];while((n=w.nextNode()))list.push(n);list.forEach(function(t){var p=t.parentNode;if(!p||/^(SCRIPT|STYLE|TEXTAREA)$/.test(p.nodeName))return;var v=t.nodeValue,nv=SW(v);if(nv!==v)t.nodeValue=nv});
  var els=root.nodeType===1?[root].concat(Array.prototype.slice.call(root.querySelectorAll("[placeholder],[title],[data-l],[aria-label],[data-ph]"))):[];els.forEach(function(e){["placeholder","title","data-l","aria-label","data-ph"].forEach(function(a){if(!e.hasAttribute||!e.hasAttribute(a))return;var v=e.getAttribute(a),nv=SW(v);if(nv!==v)e.setAttribute(a,nv)})})}catch(e){}}
function moStart(){var c=document.getElementById("content");if(!c||typeof MutationObserver==="undefined")return;if(SUPM.mo&&SUPM.mo.__el===c)return;moStop();var mo=new MutationObserver(function(ms){if(!supPage())return;ms.forEach(function(m){if(m.type==="characterData")swDom(m.target.parentNode);else if(m.type==="attributes")swDom(m.target);else(m.addedNodes||[]).forEach(function(x){swDom(x.nodeType===1?x:x.parentNode)})})});mo.observe(c,{childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:["placeholder","title","data-l","data-ph"]});mo.__el=c;SUPM.mo=mo}
function moStop(){try{if(SUPM.mo)SUPM.mo.disconnect()}catch(e){}SUPM.mo=null}
/* فلاتر منفصلة للموردين */
function siDefaults(){var y1="",y2="";try{y1=igYearStart();y2=igYearEnd()}catch(e){}return{from:y1,to:y2,invFrom:y1,invTo:y2,customer:[],order:[],status:[],q:""}}
function setObj(o,v){Object.keys(o).forEach(function(k){delete o[k]});Object.assign(o,v||{})}
function clone(v){try{return JSON.parse(JSON.stringify(v))}catch(e){return{}}}
function supEnter(){if(SUPM.swapped)return;try{if(typeof salesInstallmentFilters==="undefined"||typeof salesInstallmentUI==="undefined")return}catch(e){return}
  SUPM.cust={f:clone(salesInstallmentFilters),ui:clone(salesInstallmentUI),asOf:(function(){try{return overdueAsOf}catch(e){return""}})()};
  var sv=null;try{sv=JSON.parse(localStorage.getItem(SUPPK)||"null")}catch(e){}
  setObj(salesInstallmentFilters,Object.assign(siDefaults(),sv&&sv.f||{}));
  setObj(salesInstallmentUI,Object.assign(clone(SUPM.cust.ui),{sort:"due",dir:"asc",rpt:"detail"},sv&&sv.ui||{}));
  try{overdueAsOf=sv&&sv.asOf||""}catch(e){}
  SUPM.swapped=true}
function supSavePrefs(){try{localStorage.setItem(SUPPK,JSON.stringify({f:salesInstallmentFilters,ui:salesInstallmentUI,asOf:(function(){try{return overdueAsOf}catch(e){return""}})()}))}catch(e){}}
function supLeave(){if(!SUPM.swapped)return;supSavePrefs();var c=SUPM.cust||{};setObj(salesInstallmentFilters,c.f||siDefaults());setObj(salesInstallmentUI,c.ui||{});try{overdueAsOf=c.asOf||""}catch(e){}SUPM.swapped=false;SUPM.cust=null;moStop()}
window.igSupLeave=supLeave;
/* صفوف الأقساط للموردين بنفس شكل وحسبة salesInstallmentBaseRows */
function supSO(r){try{return(state.saleOrders||[]).find(function(o){return String(o.id)===String(r.orderId)})||(state.saleOrders||[]).find(function(o){return OK(o.orderNo)===OK(r.orderNo)})||null}catch(e){return null}}
function allocOk(a,so,no){try{return txAllocMatches(a,so,no)}catch(x){return OK(a.orderNo)===OK(no)}}
function supBaseRows(){var out=[],t0=today(),SB=0;try{SB=typeof SI_SMALL_BALANCE!=="undefined"?+SI_SMALL_BALANCE||0:0}catch(e){}
  function mk(o){var paid=o.pays.reduce(function(a,b){return a+b},0),due=String(o.due||"").slice(0,10),amt=q2(+o.amount||0),rem=Math.max(0,(igCents(amt)-igCents(paid))/100),waived=0;var dd=due?new Date(due+"T00:00:00"):null,days=dd&&!isNaN(dd.getTime())?Math.floor((t0-dd)/864e5):0;if(rem>.004&&rem<SB&&due&&days>0){waived=rem;rem=0}
    var st=rem<=.004?"مسدد":!due?"بدون تاريخ":days>=0?"متأخر":"قادم",ex=paid-amt;
    return{orderId:o.orderId,orderNo:o.orderNo,customer:o.sup,supplier:o.sup,date:o.date,due:due,label:o.label,installment:o.installment,amount:amt,paid:paid,remaining:rem,waived:waived,lateRemaining:st==="متأخر"?rem:0,days:st==="متأخر"?days:0,status:st,total:+o.total||0,pays:o.pays,near:rem>.004&&!!due&&days<0&&days>=-7,excess:ex>.004?q2(ex):0,isAdjustment:!!o.adj,adjustmentId:o.adjustmentId,pur:!!o.pur,supTermsMode:o.mode}}
  supNames().forEach(function(sup){try{if(typeof supOk==="function"&&!supOk(sup))return}catch(e){}
    var rs=[];try{rs=window.txInvoiceRowsForSupplier(sup)||[]}catch(e){rs=[]}if(!rs.length)return;
    var ents=(state.treasuryEntries||[]).filter(function(e){return validOut(e,sup)}).slice().sort(function(a,b){return String(a.date||"").localeCompare(String(b.date||""))});
    rs.forEach(function(r){var adj=/^ADJ-/.test(String(r.orderNo||"")),so=adj?null:supSO(r),inst=+r.installment||0,pays=[];
      ents.forEach(function(e){(e.allocations||[]).forEach(function(a){if(+a.installment!==inst||!(+a.amount>0))return;if(adj?String(a.orderNo||"")!==String(r.orderNo):!allocOk(a,so,r.orderNo))return;pays.push(+a.amount)})});
      var date=String(r.date||"").slice(0,10);if(!adj){var docs=orderShipments(r.orderNo).filter(function(s){return String(s.supplier||"").trim()===sup});date=String(so&&so.date||lastDate(docs)||r.date||"").slice(0,10)}
      out.push(mk({sup:sup,orderId:r.orderId,orderNo:r.orderNo,date:date,due:r.due,label:r.label,installment:inst,amount:r.amount,total:adj?r.amount:r.total,pays:pays,adj:adj,adjustmentId:r.adjustmentId,mode:r.supTermsMode}))})});
  purRows().forEach(function(r){try{if(typeof supOk==="function"&&!supOk(r.supplier))return}catch(e){}out.push(mk({sup:r.supplier,orderId:r.orderId,orderNo:r.orderNo,date:r.date,due:r.due,label:r.label,installment:r.installment,amount:r.amount,total:r.total,pays:r.paid>.004?[r.paid]:[],pur:true,mode:"terms"}))});
  return out.sort(function(a,b){var ad=a.due||"9999-12-31",bd=b.due||"9999-12-31";return ad.localeCompare(bd)||String(b.date).localeCompare(String(a.date))||String(a.orderNo).localeCompare(String(b.orderNo),undefined,{numeric:true})||a.installment-b.installment})}
var SRC={t:0,v:null};function supRowsCached(){var n=Date.now();if(!SRC.v||n-SRC.t>1200){SRC.v=supBaseRows();SRC.t=n}return SRC.v.map(function(r){return Object.assign({},r,{pays:(r.pays||[]).slice()})})}
window.igSupplierInstallmentRows=supBaseRows;
/* أرصدة الموردين (دائن موجب = مستحق للمورد) */
function supBal(todayOnly){var net=new Map,op={},t=todayStr(),nk=function(k){return String(k==null?"":k).replace(/\s+/g," ").trim()};
  try{tbMovements("supplierTB").forEach(function(x){if(todayOnly&&x.date&&String(x.date).slice(0,10)>t)return;var k=todayOnly?nk(x.party):x.party;net.set(k,(net.get(k)||0)+((+x.credit||0)-(+x.debit||0)))})}catch(e){}
  try{var o=tbOpeningMap("supplierTB")||{};Object.keys(o).forEach(function(k){var kk=todayOnly?nk(k):k;op[kk]=(op[kk]||0)+(+o[k]||0)})}catch(e){}
  return{get:function(name){var k=todayOnly?nk(name):name;if(todayOnly&&!net.has(k)&&!(k in op))return null;return q2((+op[k]||0)+(net.get(k)||0))}}}
/* اللفّ على دوال صفحات العملاء */
function wrapG(name,mk){try{var o=window[name];if(typeof o!=="function"||o.__igSupW)return;var w=mk(o);w.__igSupW=true;w.__orig=o;window[name]=w}catch(e){console.warn("sup wrap",name,e)}}
function postRender(){try{document.body.classList.add(currentPage==="supOverdue"?"page-overdueSummary":"page-salesInstallments")}catch(e){}swDom(document.getElementById("content"));moStart()}
function installSup(){
  wrapG("salesInstallmentBaseRows",function(o){return function(){return supActive()?supRowsCached():o.apply(this,arguments)}});
  wrapG("renderSalesInstallments",function(o){return function(){var a=arguments,t=this;if(!SUPM.on&&currentPage==="supInst")return withSup("salesInstallments",function(){var r=o.apply(t,a);postRender();return r});return o.apply(t,a)}});
  wrapG("renderOverdueSummary",function(o){return function(){var a=arguments,t=this;if(!SUPM.on&&currentPage==="supOverdue")return withSup("overdueSummary",function(){var r=o.apply(t,a);postRender();return r});return o.apply(t,a)}});
  wrapG("syncOverdueSnapshot",custOnly);wrapG("navBadges",custOnly);
  wrapG("overdueBalanceMap",function(o){return function(){return supActive()?supBal(false):o.apply(this,arguments)}});
  wrapG("odBalTodayMap",function(o){return function(){return supActive()?supBal(true):o.apply(this,arguments)}});
  wrapG("partyWithCode",function(o){return function(kind,name){if(kind==="customers"&&supActive())kind="suppliers";return o.call(this,kind,name)}});
  wrapG("termsFromOrder",function(o){return function(no){if(supActive()){var t=effTerms(no);if(t&&t.mode==="terms")return{cashPct:t.cashPct,installments:t.installments,periodDays:t.periodDays}}return o.apply(this,arguments)}});
  wrapG("siSavePrefs",function(o){return function(){if(SUPM.swapped)return supSavePrefs();return o.apply(this,arguments)}});
  wrapG("siResetFilters",function(o){return function(){if(SUPM.swapped&&currentPage==="supInst"){setObj(salesInstallmentFilters,siDefaults());salesInstallmentUI.sort="due";salesInstallmentUI.dir="asc";supSavePrefs();go("supInst");return}return o.apply(this,arguments)}});
  wrapG("go",function(o){return function(page){if(SUPM.swapped&&page!=="supInst"&&page!=="supOverdue")supLeave();return o.apply(this,arguments)}});
  wrapG("openReportPreview",function(o){return function(html,title,fileBase,pdfBuilder,shareName,docDate){if(supActive()){html=OUT(html);title=SW(title);fileBase=SW(fileBase);shareName=SW(shareName)}return o.call(this,html,title,fileBase,pdfBuilder,shareName,docDate)}});
  wrapG("igSaveXlsx",function(o){return function(html,name){var a=Array.prototype.slice.call(arguments);if(supActive()){a[0]=OUT(html);a[1]=SW(name)}return o.apply(this,a)}});
  wrapG("igHtmlStringToVectorPdf",function(o){return function(html){var a=Array.prototype.slice.call(arguments);if(supActive())a[0]=OUT(html);return o.apply(this,a)}});
  wrapG("toast",function(o){return function(msg){var a=Array.prototype.slice.call(arguments);if(supActive())a[0]=SW(msg);return o.apply(this,a)}});
  wrapG("glAcLoadExcelJS",function(o){return function(){var r=o.apply(this,arguments);try{return Promise.resolve(r).then(function(v){patchExcelJS();return v})}catch(e){return r}}});
  wrapG("saveState",function(o){return function(){SRC.v=null;return o.apply(this,arguments)}});
  wrapG("igSiMoveExcess",function(o){return function(){if(supActive())return supMoveExcess();return o.apply(this,arguments)}});
  patchXLSX();patchExcelJS();
  try{if(!HTMLAnchorElement.prototype.__igSup){var ac=HTMLAnchorElement.prototype.click;HTMLAnchorElement.prototype.click=function(){try{if(this.download&&supActive())this.download=SW(this.download)}catch(e){}return ac.apply(this,arguments)};HTMLAnchorElement.prototype.__igSup=true}}catch(e){}}
function patchXLSX(){try{var X=window.XLSX;if(!X||X.__igSup||typeof X.writeFile!=="function")return;var wf=X.writeFile;X.writeFile=function(wb,fn){var a=Array.prototype.slice.call(arguments);if(supActive()){try{(wb.SheetNames||[]).forEach(function(n){var ws=wb.Sheets[n];Object.keys(ws).forEach(function(k){if(k.charAt(0)==="!")return;var c=ws[k];if(c&&typeof c.v==="string"){c.v=SW(c.v);if(typeof c.w==="string")c.w=SW(c.w)}})})}catch(e){}a[1]=SW(fn)}return wf.apply(this,a)};X.__igSup=true}catch(e){}}
function patchExcelJS(){try{var X=window.ExcelJS;if(!X||X.__igSup||typeof X.Workbook!=="function")return;var W=X.Workbook;var NW=function(){var wb=new(Function.prototype.bind.apply(W,[null].concat(Array.prototype.slice.call(arguments))))();try{var x=wb.xlsx,wbf=x.writeBuffer;x.writeBuffer=function(){if(supActive()){try{wb.eachSheet(function(ws){try{ws.eachRow({includeEmpty:false},function(row){row.eachCell({includeEmpty:false},function(c){try{if(typeof c.value==="string"){var nv=SW(c.value);if(nv!==c.value)c.value=nv}}catch(e){}})})}catch(e){}})}catch(e){}}return wbf.apply(x,arguments)}}catch(e){}return wb};NW.prototype=W.prototype;X.Workbook=NW;X.__igSup=true}catch(e){}}
/* نقل الزيادة المسددة على قسط مورد لأقدم أقساطه المفتوحة (نفس زرار العملاء) */
function allocSumS(e){return(e&&e.allocations||[]).reduce(function(x,a){return x+(+a.amount||0)},0)}
async function supMoveExcess(){
  try{if(typeof txLoadTreasuryFromDb==="function")await txLoadTreasuryFromDb()}catch(e){}
  var rows=(typeof salesInstallmentFilteredRows==="function"?salesInstallmentFilteredRows():[]).filter(function(x){return(+x.excess||0)>0.004&&!x.pur});
  if(!rows.length){toast("مفيش أقساط عليها زيادة","warn");return}
  var tot=rows.reduce(function(x,r){return x+(+r.excess||0)},0);
  if(!await askConfirm("هيتشال "+M(tot)+" زيادة من "+rows.length+" قسط من توزيع أحدث السدادات عليهم، وبعدين الرصيد ده يتوزع آليًا على أقدم الأقساط المفتوحة لنفس المورد. السدادات نفسها ومبالغها مش هتتغير. تكمّل؟",{title:"نقل الزيادة المسددة",ok:"نقل الزيادة",danger:false}))return;
  var by=who(),at=(new Date).toISOString(),log=[],sups={},before=new Map();
  rows.forEach(function(r){var sup=String(r.customer||"").trim();if(!sups[sup]){sups[sup]=1;(state.treasuryEntries||[]).forEach(function(e){if(validOut(e,sup))before.set(e.id,q2(allocSumS(e)))})}});
  rows.forEach(function(r){var sup=String(r.customer||"").trim(),inst=+r.installment||0,ko=OK(r.orderNo),need=+r.excess||0,so=r.isAdjustment?null:supSO(r);
    var match=function(a){if(+a.installment!==inst)return false;if(r.isAdjustment)return String(a.orderNo||"")===String(r.orderNo);return allocOk(a,so,r.orderNo)};
    var es=(state.treasuryEntries||[]).filter(function(e){return validOut(e,sup)&&(e.allocations||[]).some(match)}).sort(function(a,b){return String(b.date||"").localeCompare(String(a.date||""))||String(b.no||"").localeCompare(String(a.no||""),undefined,{numeric:true})});
    es.forEach(function(e){if(need<=0.004)return;var cutHere=0;e.allocations=(e.allocations||[]).map(function(a){if(need<=0.004||!match(a))return a;var d=Math.min(+a.amount||0,need);need=q2(need-d);cutHere+=d;return Object.assign({},a,{amount:q2((+a.amount||0)-d)})}).filter(function(a){return(+a.amount||0)>0.004});
      if(cutHere>0.004){e.editLog=(e.editLog||[]).concat([{at:at,by:by,changes:[{f:"نقل زيادة القسط",from:"أمر "+r.orderNo+" — "+(r.label||"قسط "+inst),to:"اتشال "+M(cutHere)+" ورجع رصيد يتسكن"}]}]);log.push((e.no||e.id)+": "+M(cutHere)+" من أمر "+r.orderNo)}})});
  var moved=0;Object.keys(sups).forEach(function(sup){try{var x=ssAutoAllocate(sup);moved+=+(x&&x.applied)||0}catch(e){console.warn(e)}});
  try{(state.treasuryEntries||[]).forEach(function(e){if(!before.has(e.id))return;var b=before.get(e.id),a2=q2(allocSumS(e));if(Math.abs(a2-b)<0.005)return;var last=(e.editLog||[])[e.editLog.length-1];if(last&&last.at===at&&last.changes&&last.changes[0]&&last.changes[0].f==="تسكين آلي على الأقساط")return;e.editLog=(e.editLog||[]).concat([{at:at,by:by,changes:[{f:"تسكين آلي على الأقساط",from:M(b),to:M(a2)}]}])})}catch(e){}
  try{audit("sup_move_excess","نقل زيادة أقساط موردين — "+log.join(" | ")+" — اتسكن تاني: "+M(moved))}catch(e){}
  saveState();SRC.v=null;try{renderSupInst()}catch(e){}
  toast("اتشالت الزيادة "+M(tot)+"، واتسكن "+M(moved)+" على أقدم الأقساط المفتوحة"+(moved+0.01<tot?"، والباقي فضل رصيد مقدم للمورد":""),"ok")}
window.__igSupInstall=installSup;installSup();setTimeout(installSup,1500);

window.viewSupInst=function(page){if(page==="supInst"||page==="supOverdue"){if(!canSee())return'<div class="card"><div class="body">ليس لديك صلاحية عرض أسعار الشراء.</div></div>';supEnter();var cp=page==="supInst"?"salesInstallments":"overdueSummary";try{document.body.classList.add("page-"+cp)}catch(e){}return withSup(cp,function(){return page==="supInst"?viewSalesInstallments():viewOverdueSummary()})}return viewOwn(page)};
window.renderSupInst=function(){try{if(currentPage==="supInst"&&canSee())return window.renderSalesInstallments();if(currentPage==="supOverdue"&&canSee())return window.renderOverdueSummary()}catch(e){console.warn("sup page",e)}return renderOwn()};

/* ================= البوليصة: تاب شروط سداد المورد ================= */
var ED=null;window.__igSupTab=window.__igSupTab||"c";
function polDocs(){var no=String(draft&&draft.saleOrderNo||"").trim();var eid=typeof editingId!=="undefined"?editingId:null;var list=no?orderShipments(no).filter(function(s){return s.id!==eid&&(!draft||s.id!==draft.id)}):[];if(draft&&(draft.items||[]).length)list=list.concat([draft]);return list}
function supTotalFor(docs,sup){var t=0;docs.forEach(function(s){if(sup&&String(s.supplier||"").trim()!==sup)return;(s.items||[]).forEach(function(it){try{t+=+supplyAmounts(s,it).buyTotal||0}catch(e){}})});return q2(t)}
function custTermsOf(no,docs){var c=null;try{c=termsFromOrder(no)}catch(e){}
  if(c&&c.cashPct!==""&&c.cashPct!=null)return{cashPct:c.cashPct,installments:c.installments,periodDays:c.periodDays};
  var rows=custParts(no,docs||polDocs());if(!rows.length)return{cashPct:"",installments:"",periodDays:""};
  var cashR=rows.filter(function(r){return r.no===0})[0],ins=rows.filter(function(r){return r.no>0}),base=cashR&&cashR.due||lastDate(docs||polDocs());
  var pd="";if(ins.length){var d0=daysBetween(base,ins[0].due);pd=d0===""?"":d0}
  return{cashPct:q2(cashR?cashR.pct:0),installments:ins.length,periodDays:pd}}
function custRowsCopy(no,docs){var base=lastDate(docs||polDocs());return custParts(no,docs||polDocs()).map(function(r){return{no:r.no,label:r.label,pct:q2(r.pct),due:r.due||base}})}
function edInit(no){var k=SK(no);if(ED&&ED.key===k)return ED;var t=effTerms(no),c=null;try{c=termsFromOrder(no)}catch(e){}
  ED={key:k,no:no,dirty:false,data:t?JSON.parse(JSON.stringify(t)):{mode:"customer",cashPct:c?c.cashPct:"",installments:c?c.installments:"",periodDays:c?c.periodDays:""},saved:!!t};return ED}
function paneHtml(){if(!draft)return"";var no=String(draft.saleOrderNo||"").trim(),sup=String(draft.supplier||"").trim(),ro=viewOnly||!canSave();
  if(!no)return'<p class="igst-empty">شروط سداد المورد بتتسجل على مستوى أمر البيع — اربط البوليصة بأمر بيع الأول.</p>';
  var ed=edInit(no),d=ed.data,docs=polDocs(),total=supTotalFor(docs,sup||""),plan=window.igSupPlanRows(no,docs,d),rows=amountsOf(plan.rows,total),base=lastDate(docs);
  var paid={};try{var so0=(state.saleOrders||[]).find(function(o){return OK(o.orderNo)===OK(no)});(splitOrder({orderId:so0?so0.id:no,orderNo:no,date:base,total:total,due:base},sup,null,d)||[]).forEach(function(r){paid[r.installment]=r})}catch(e){}
  var custOn=d.mode==="customer"||!d.mode,dis=ro||custOn?"disabled":"";
  var ct=custOn?custTermsOf(no,docs):null;var fv=function(k){var v=custOn&&ct?ct[k]:d[k];return v==null?"":v};var fld=function(k,l,attrs){return'<div class="fld"><label>'+l+'</label><input class="inp num" type="number" '+attrs+" "+dis+' value="'+A(fv(k))+'" oninput="igSupSetT(\''+k+'\',this.value)"></div>'};
  var tr=rows.map(function(r,i){var p=paid[r.no]||{},rp=+p.paid||0,rem=r.amount-rp;var edit=!ro&&!custOn;
    return"<tr><td>"+(i+1)+"</td><td><b>"+E(r.label)+'</b></td><td class="num">'+(edit?'<span class="igst-pc"><input class="inp num" type="number" min="0" max="100" step="0.01" value="'+q2(r.pct)+'" oninput="igSupSetRow('+i+',\'pct\',this.value)">%</span>':(Math.round(r.pct*100)/100)+"%")+'</td><td class="num">'+M(r.amount)+'</td><td class="num">'+(edit?'<input class="inp num igst-days" type="number" step="1" value="'+A(daysBetween(base,r.due))+'" onchange="igSupSetRow('+i+',\'days\',this.value)">':(daysBetween(base,r.due)===""?"—":daysBetween(base,r.due)))+"</td><td>"+(edit?'<input class="inp" type="date" value="'+A(r.due||"")+'" onchange="igSupSetRow('+i+',\'due\',this.value)">':"<b>"+DMY(r.due)+"</b>")+'</td><td class="num">'+(rp>.004?M(rp):"-")+'</td><td class="num"><b>'+(rem>.01?M(rem):"-")+"</b></td>"+(edit?'<td class="igst-act"><button type="button" class="igst-del" title="حذف السطر" onclick="igSupDelRow('+i+')">✕</button></td>':"")+"</tr>"}).join("");
  var canEd=!ro&&!custOn;
  var sumP=q2(rows.reduce(function(a,r){return a+r.pct},0)),sumA=q2(rows.reduce(function(a,r){return a+r.amount},0));
  var src=custOn?"🔗 زي شروط سداد العميل بالظبط (بتتحدّث لو شروط العميل اتغيرت)":d.mode==="rows"?"✎ جدول يدوي للمورد":"✎ شروط خاصة بالمورد";
  var info=(ed.saved&&d.updatedAt?'<span class="igst-upd">آخر تعديل: '+E(d.updatedBy||"—")+" — "+E(DMY(String(d.updatedAt).slice(0,10))+" "+String(d.updatedAt).slice(11,16))+"</span>":ed.saved?"":'<span class="igst-upd igst-warn">لسه مش متسجلة للأمر ده — اضغط حفظ.</span>');
  return'<div class="igst-pane-in"><div class="igst-top"><label class="igst-sw"><input type="checkbox" '+(custOn?"checked":"")+" "+(ro?"disabled":"")+' onchange="igSupSameAsCust(this.checked)"><span>زي شروط سداد العميل بالظبط</span></label><span class="igst-src">'+src+"</span>"+info+'<div class="spacer"></div>'+(ro?"":'<button type="button" class="btn sm igst-save'+(ed.dirty?" on":"")+'" onclick="igSupTermsSaveUI()">💾 حفظ شروط المورد</button>')+"</div>"+
  '<div class="ig-terms-grid igst-grid">'+fld("cashPct","نسبة النقدي %",'min="0" max="100" step="0.01"')+fld("installments","عدد الأقساط",'min="0" step="1"')+fld("periodDays","فترة القسط (يوم)",'min="0" step="1"')+'<div class="fld"><label>المورد</label><div class="inp ig-ro-fld">'+E(sup||"—")+'</div></div><div class="fld"><label>إجمالي مشتريات الأمر</label><div class="inp ig-ro-fld num"><b>'+M(total)+"</b></div></div></div>"+
  '<div class="tbl-wrap" data-igmx-off="1"><table class="igst-ptbl igst-tbl" style="white-space:nowrap;min-width:720px"><thead><tr><th>#</th><th>نوع السداد</th><th>النسبة</th><th>القيمة</th><th>الأيام</th><th>تاريخ الاستحقاق</th><th>المسدد للمورد</th><th>المتبقي</th>'+(canEd?"<th></th>":"")+'</tr></thead><tbody>'+(tr||'<tr><td colspan="'+(canEd?9:8)+'">'+(custOn?"مفيش شروط سداد للعميل على الأمر ده — شيل علامة «زي العميل» واكتب شروط المورد.":"اكتب نسبة النقدي وعدد الأقساط والفترة، أو ضيف سطر.")+'</td></tr>')+'</tbody><tfoot><tr><td colspan="2">الإجمالي'+(canEd?' <button type="button" class="btn sm igst-add" onclick="igSupAddRow()">＋ سطر</button>':"")+'</td><td class="num'+(rows.length&&Math.abs(sumP-100)>.05?" igst-bad":"")+'">'+sumP+'%</td><td class="num">'+M(sumA)+'</td><td colspan="'+(canEd?5:4)+'">'+(rows.length&&Math.abs(sumP-100)>.05?'<span class="igst-bad">مجموع النسب لازم يبقى 100%</span>':"")+'</td></tr></tfoot></table></div>'+
  '<p class="igst-hint">الأيام محسوبة من تاريخ آخر بوليصة على الأمر '+(base?"("+DMY(base)+")":"")+". القيمة = النسبة × إجمالي مشتريات الأمر من المورد. شروط المورد مستقلة عن شروط العميل ومش بتغيّرها."+(canEd?" تقدر تعدّل النسبة أو الأيام أو التاريخ في أي سطر، أو تغيّر النسبة والأقساط والفترة فوق والجدول يتحسب من جديد.":"")+"</p></div>"}
function mount(){var card=document.querySelector(".ig-terms-card");if(!card||!draft||(typeof SI_MODE!=="undefined"&&SI_MODE))return;try{if(typeof igSrcMode==="function"&&igSrcMode()==="sale")return}catch(e){}try{if(!showBuy("shipments"))return}catch(e){}
  var head=card.querySelector(":scope > .head"),body=card.querySelector(":scope > .body");if(!head||!body)return;
  if(!card.querySelector(".igst-tabs")){var t=document.createElement("div");t.className="igst-tabs";t.innerHTML='<button type="button" data-t="c" onclick="igSupTabGo(\'c\')">👤 شروط سداد العميل</button><button type="button" data-t="s" onclick="igSupTabGo(\'s\')">🏭 شروط سداد المورد</button>';head.appendChild(t);card.classList.add("igst-on")}
  var pane=body.querySelector("#igSupTermsPane");if(!pane){pane=document.createElement("div");pane.id="igSupTermsPane";body.appendChild(pane)}
  tabSync()}
function tabSync(){var card=document.querySelector(".ig-terms-card");if(!card)return;var s=window.__igSupTab==="s";card.classList.toggle("igst-s",s);card.querySelectorAll(".igst-tabs button").forEach(function(b){b.classList.toggle("on",b.getAttribute("data-t")===(s?"s":"c"))});var pane=document.getElementById("igSupTermsPane");if(pane&&s)pane.innerHTML=paneHtml()}
window.igSupTabGo=function(t){window.__igSupTab=t;tabSync()};
window.igSupRefreshPane=function(){var pane=document.getElementById("igSupTermsPane");if(pane&&window.__igSupTab==="s")pane.innerHTML=paneHtml()};
window.igSupSameAsCust=function(on){if(!ED)return;var docs=polDocs();if(on){ED.data.mode="customer";delete ED.data.rows}else{var c=custTermsOf(ED.no,docs),rows=custRowsCopy(ED.no,docs);ED.data.cashPct=c.cashPct;ED.data.installments=c.installments;ED.data.periodDays=c.periodDays;if(rows.length){ED.data.mode="rows";ED.data.rows=rows}else{ED.data.mode="terms";delete ED.data.rows}}ED.dirty=true;igSupRefreshPane()};
window.igSupSetT=function(k,v){if(!ED)return;ED.data[k]=v;ED.data.mode="terms";delete ED.data.rows;ED.dirty=true;clearTimeout(window.__igSupT);window.__igSupT=setTimeout(function(){var a=document.activeElement,id=a&&a.oninput?String(a.getAttribute("oninput")):"";igSupRefreshPane();if(id){var n=document.querySelector('#igSupTermsPane input[oninput="'+id.replace(/"/g,'\\"')+'"]');if(n){n.focus();try{var L=String(n.value).length;n.setSelectionRange&&n.type==="text"&&n.setSelectionRange(L,L)}catch(e){}}}},450)};
window.igSupSetRow=function(i,k,v){if(!ED)return;var docs=polDocs(),plan=window.igSupPlanRows(ED.no,docs,ED.data),rows=plan.rows.map(function(r){return{no:r.no,label:r.label,pct:q2(r.pct),due:r.due}});if(!rows[i])return;if(k==="days"){var b=lastDate(docs);if(!b||v===""||!isFinite(+v))return;rows[i].due=addDays(b,Math.round(+v));k="due"}else rows[i][k]=k==="pct"?q2(v):v;ED.data.mode="rows";ED.data.rows=rows;ED.dirty=true;if(k==="due")igSupRefreshPane();else{clearTimeout(window.__igSupT);window.__igSupT=setTimeout(function(){var a=document.activeElement,id=a&&a.getAttribute&&a.getAttribute("oninput")||"";igSupRefreshPane();if(id){var n=document.querySelector('#igSupTermsPane input[oninput="'+id.replace(/"/g,'\\"')+'"]');if(n)n.focus()}},700)}};
function edRows(){var plan=window.igSupPlanRows(ED.no,polDocs(),ED.data);return plan.rows.map(function(r){return{no:r.no,label:r.label,pct:q2(r.pct),due:r.due}})}
function allocNos(no){var so0=(state.saleOrders||[]).find(function(o){return OK(o.orderNo)===OK(no)})||null,m={};(state.treasuryEntries||[]).forEach(function(e){if(!e||e.direction!=="out"||e.status==="returned")return;(e.allocations||[]).forEach(function(a){if(!(+a.amount>0))return;var ok=false;try{ok=txAllocMatches(a,so0,no)}catch(x){ok=OK(a.orderNo)===OK(no)}if(!ok)return;var n=+a.installment||0;m[n]=q2((m[n]||0)+(+a.amount))})});return m}
/* لو على الأمر سدادات متسكنة، أرقام الأقساط بتفضل زي ما هي عشان السداد يفضل على نفس القسط */
function renum(rows){var keep=Object.keys(allocNos(ED.no)).length>0,k=0,mx=0;rows.forEach(function(r){if(r.no>0&&r.no<999)mx=Math.max(mx,r.no)});rows.sort(function(a,b){return(a.no===0?-1:0)-(b.no===0?-1:0)||String(a.due||"").localeCompare(String(b.due||""))});return rows.map(function(r){if(r.no===0)return{no:0,label:"نقدي",pct:r.pct,due:r.due};var n=keep?(r.no>=999?++mx:r.no):++k;return{no:n,label:"قسط "+n,pct:r.pct,due:r.due}})}
window.igSupAddRow=function(){if(!ED)return;var rows=edRows(),base=lastDate(polDocs()),last=rows.length?rows[rows.length-1].due:base,step=+ED.data.periodDays||30;rows.push({no:999,label:"",pct:0,due:last?addDays(last,step):""});ED.data.mode="rows";ED.data.rows=renum(rows);ED.dirty=true;igSupRefreshPane()};
window.igSupDelRow=function(i){if(!ED)return;var rows=edRows();if(!rows[i])return;rows.splice(i,1);ED.data.mode="rows";ED.data.rows=renum(rows);ED.dirty=true;igSupRefreshPane()};
window.igSupTermsSaveUI=async function(silent){if(!ED||!ED.dirty&&ED.saved){if(!silent)toast("مفيش تعديل على شروط المورد","ok");return true}
  if(!canSave()){toast("مالكش صلاحية تعديل شروط السداد","err");return false}
  var d=Object.assign({},ED.data),docs=polDocs(),plan=window.igSupPlanRows(ED.no,docs,d);
  var sp=q2(plan.rows.reduce(function(a,r){return a+(+r.pct||0)},0));if(plan.rows.length&&Math.abs(sp-100)>.05){toast("مجموع النسب "+sp+"% — لازم يكون 100%","err");return false}
  d.rows=plan.rows.map(function(r){return{no:r.no,label:r.label,pct:q2(r.pct),due:r.due}});d.sameAsCustomer=d.mode==="customer";
  var al=allocNos(ED.no);if(d.mode==="rows"){d.rows=d.rows.filter(function(r){return(+r.pct||0)>.004||al[r.no]});if(!d.rows.length){toast("الجدول فاضي — ضيف سطر أو رجّعها زي العميل","err");return false}}
  if(!silent){try{var keep={};d.rows.forEach(function(r){keep[r.no]=1});var lost={};Object.keys(al).forEach(function(n){if(!keep[n])lost[n]=al[n]});
    var ks=Object.keys(lost);if(ks.length){var txt=ks.map(function(n){return(+n===0?"النقدي":"قسط "+n)+": "+M(lost[n])}).join("، ");
      if(!await askConfirm("فيه مدفوعات للمورد متسكنة على أقساط مش موجودة في الجدول الجديد ("+txt+"). هتفضل ظاهرة زيادة لحد ما تستخدم «نقل الزيادة لأقدم الأقساط» من تقرير أقساط الموردين. تحفظ؟",{title:"حفظ شروط المورد",ok:"حفظ",danger:false}))return false}}catch(e){console.warn(e)}}
  try{var saved=await window.igSupTermsSave(ED.no,d);ED.data=JSON.parse(JSON.stringify(saved));ED.dirty=false;ED.saved=true;if(!silent)toast("تم حفظ شروط سداد المورد للأمر "+ED.no,"ok");igSupRefreshPane();return true}
  catch(e){toast("تعذّر حفظ شروط المورد: "+(e&&e.message||e),"err");return false}};
var _rps=window.renderPolicyPaySchedule;if(typeof _rps==="function")window.renderPolicyPaySchedule=function(){var r=_rps.apply(this,arguments);try{if(ED&&draft&&SK(draft.saleOrderNo)!==ED.key)ED=null;mount()}catch(e){console.warn("sup terms mount",e)}return r};
var _ss=window.saveShipment;if(typeof _ss==="function")window.saveShipment=function(){var r=_ss.apply(this,arguments);try{if(ED&&ED.dirty&&draft&&SK(draft.saleOrderNo)===ED.key)Promise.resolve(r).then(function(){return window.igSupTermsSaveUI(true)})}catch(e){}return r};

/* ================= أمر الشراء وفاتورة المشتريات ================= */
function PD(){try{return typeof igPurchaseDraft!=="undefined"?igPurchaseDraft:null}catch(e){return null}}
function purTermsHtml(){var d=PD();if(!d||d._pm)return"";var ro=d.status==="posted"||!canSave()?"disabled":"",t=d.supplierTerms||{},base=String(d.date||"").slice(0,10),total=0;try{total=+((igPcalc(d)||{}).net)||0}catch(e){}
  var rows=amountsOf(termsRows(t,base),total),isO=currentPage==="purchaseOrders";
  var f=function(k,l,at){return'<label class="fld"><span>'+l+'</span><input class="inp num" type="number" '+at+" "+ro+' value="'+A(t[k]==null?"":t[k])+'" oninput="igPurSetT(\''+k+'\',this.value)"></label>'};
  return'<section class="card igst-pur" id="igPurSupTerms"><div class="head"><h3>🏭 شروط سداد المورد وجدول الاستحقاقات</h3></div><div class="body"><div class="igp-fields igst-grid">'+f("cashPct","نسبة النقدي %",'min="0" max="100" step="0.01"')+f("installments","عدد الأقساط",'min="0" step="1"')+f("periodDays","فترة القسط (يوم)",'min="0" step="1"')+"</div>"+
  (rows.length?'<div class="tbl-wrap" data-igmx-off="1"><table class="igp-lines igst-tbl" style="min-width:520px"><thead><tr><th>#</th><th>نوع السداد</th><th>النسبة</th><th>القيمة</th><th>تاريخ الاستحقاق</th></tr></thead><tbody>'+rows.map(function(r,i){return"<tr><td>"+(i+1)+"</td><td><b>"+E(r.label)+"</b></td><td>"+(Math.round(r.pct*100)/100)+'%</td><td class="num">'+M(r.amount)+"</td><td><b>"+DMY(r.due)+"</b></td></tr>"}).join("")+"</tbody></table></div>":'<p class="muted">اكتب نسبة النقدي وعدد الأقساط والفترة، والجدول يتحسب من تاريخ '+(isO?"أمر الشراء":"الفاتورة")+".</p>")+
  '<p class="muted" style="margin-top:6px">'+(isO?"الشروط دي بتتنقل لفاتورة المشتريات لما تربطها بالأمر.":"أقساط الفاتورة دي بتظهر في تقارير أقساط ومتأخرات الموردين بعد الترحيل.")+"</p></div></section>"}
window.igPurSetT=function(k,v){var d=PD();if(!d)return;d.supplierTerms=Object.assign({},d.supplierTerms||{});d.supplierTerms[k]=v;clearTimeout(window.__igPurT);window.__igPurT=setTimeout(function(){var el=document.getElementById("igPurSupTerms");if(!el)return;var a=document.activeElement,key=a&&a.getAttribute&&a.getAttribute("oninput");var w=document.createElement("div");w.innerHTML=purTermsHtml();el.replaceWith(w.firstChild);if(key){var n=document.querySelector('#igPurSupTerms input[oninput="'+key.replace(/"/g,'\\"')+'"]');if(n)n.focus()}},450)};
var _pv=window.igPurchaseView;if(typeof _pv==="function")window.igPurchaseView=function(){var h=_pv.apply(this,arguments);try{if(!(typeof igPurchaseFormOpen!=="undefined"&&igPurchaseFormOpen))return h;var i=h.indexOf("<h3>بيانات السداد والتكاليف</h3>");if(i<0)return h;var j=h.indexOf("</section></div>",i),k=h.indexOf("</section>",i);if(j>=0&&j===k)j+=16;else if(k>=0)j=k+10;else return h;if(h.lastIndexOf("<details",i)>h.lastIndexOf("</details>",i)){var dd=h.indexOf("</details>",i);if(dd>=0)j=dd+10}var add=purTermsHtml();return h.slice(0,j)+add+h.slice(j)}catch(e){return h}};
var _pl=window.igPurchaseLinkOrder;if(typeof _pl==="function")window.igPurchaseLinkOrder=function(id){var r=_pl.apply(this,arguments);try{var d=PD(),o=(igPurchaseDocs.orders||[]).find(function(x){return String(x.id)===String(id)});if(d&&o&&o.supplierTerms&&!(d.supplierTerms&&d.supplierTerms.cashPct!==""&&d.supplierTerms.cashPct!=null)){d.supplierTerms=JSON.parse(JSON.stringify(o.supplierTerms));var c=document.getElementById("content");if(c)c.innerHTML=igPurchaseView()}}catch(e){}return r};

/* ================= CSS ================= */
try{var css=document.createElement("style");css.id="igst-css";css.textContent=
".igst-tabs{display:flex;gap:6px;margin-inline-start:auto;flex-wrap:nowrap}.igst-tabs button{border:1px solid #e6c36b;background:#fff;color:#0f2a52;border-radius:999px;padding:5px 13px;font:inherit;font-size:12.5px;font-weight:800;cursor:pointer;white-space:nowrap}.igst-tabs button.on{background:#0f2a52;color:#f5c453;border-color:#0f2a52}"+
".ig-terms-card.igst-on>.head{display:flex;align-items:center;gap:8px;flex-wrap:wrap}#igSupTermsPane{display:none}.ig-terms-card.igst-s .ig-terms-layout{display:none!important}.ig-terms-card.igst-s #igSupTermsPane{display:block}.ig-terms-card.igst-s #paySchedTag,.ig-terms-card.igst-s #sumTerms{display:none}"+
"#igSupTermsPane table.igst-tbl td input.inp,#igSupTermsPane table.igst-tbl td input{width:auto!important;min-width:0!important;max-width:none!important;box-sizing:border-box}#igSupTermsPane table.igst-tbl td .igst-pc input{width:68px!important;text-align:center}#igSupTermsPane table.igst-tbl td input.igst-days{width:68px!important;text-align:center}#igSupTermsPane table.igst-tbl td input[type=date]{width:150px!important}.igst-days{width:70px!important;min-width:0}.igst-act{width:34px;text-align:center}.igst-del{border:1px solid #fecaca;background:#fff5f5;color:#b91c1c;border-radius:7px;width:26px;height:26px;font:inherit;font-weight:900;cursor:pointer;line-height:1}.igst-add{margin-inline-start:8px;padding:2px 10px!important;font-size:12px!important}.igst-bad{color:#b91c1c!important;font-weight:900}"+
".igst-top{display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:10px}.igst-sw{display:inline-flex;align-items:center;gap:7px;font-weight:800;color:#0f2a52;background:#fffaf0;border:1px solid #f0d58a;border-radius:9px;padding:6px 11px;cursor:pointer}.igst-sw input{width:17px;height:17px;accent-color:#0f2a52}.igst-src{font-size:12px;color:#7c5a10;font-weight:700}.igst-upd{font-size:11.5px;color:var(--text-dim,#64748b)}.igst-warn{color:#b45309;font-weight:800}.igst-save.on{background:#f0c14b;color:#1a1a1a;border-color:#d4a017;font-weight:900}"+
".igst-grid{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:10px;margin-bottom:10px}.igst-pc{display:inline-flex;align-items:center;gap:4px}.igst-pc input{width:90px;min-width:90px}.igst-tbl td.num{direction:ltr;text-align:center;font-variant-numeric:tabular-nums}.igst-hint{font-size:12px;color:var(--text-dim,#64748b);margin-top:8px}.igst-empty{color:var(--text-dim,#64748b);font-size:13px}.igst-pur{margin-top:12px}.igst-pur table.igst-tbl{width:auto;min-width:560px}.igst-pur table.igst-tbl th,.igst-pur table.igst-tbl td{padding:6px 14px;white-space:nowrap;text-align:center}"+
"#igSupTermsPane .tbl-wrap,#igPurSupTerms .tbl-wrap{overflow-x:auto!important;-webkit-overflow-scrolling:touch}#igSupTermsPane table.igst-tbl,#igPurSupTerms table.igst-tbl{display:table!important;width:100%;min-width:720px!important;table-layout:auto!important}#igSupTermsPane table.igst-tbl thead,#igPurSupTerms table.igst-tbl thead{display:table-header-group!important}#igSupTermsPane table.igst-tbl tbody,#igPurSupTerms table.igst-tbl tbody{display:table-row-group!important}#igSupTermsPane table.igst-tbl tfoot,#igPurSupTerms table.igst-tbl tfoot{display:table-footer-group!important}#igSupTermsPane table.igst-tbl tr,#igPurSupTerms table.igst-tbl tr{display:table-row!important;border:0!important;margin:0!important;padding:0!important;box-shadow:none!important;background:none}#igSupTermsPane table.igst-tbl td,#igSupTermsPane table.igst-tbl th,#igPurSupTerms table.igst-tbl td,#igPurSupTerms table.igst-tbl th{display:table-cell!important;position:static!important;width:auto!important}#igSupTermsPane table.igst-tbl td::before,#igPurSupTerms table.igst-tbl td::before{content:none!important;display:none!important}table.igst-ptbl{border-collapse:separate;border-spacing:0;width:100%;background:#fff;border:1px solid #e8dcb8;border-radius:12px;overflow:hidden}table.igst-ptbl th{background:#fff7e3;color:#0f2a52;font-weight:800;font-size:13px;padding:11px 12px;border-bottom:3px solid #e6c36b;text-align:center;white-space:nowrap}table.igst-ptbl td{padding:9px 12px;border-bottom:1px solid #eef1f6;text-align:center;font-size:13px;color:#16233b;white-space:nowrap;vertical-align:middle}table.igst-ptbl tbody tr:nth-child(even) td{background:#fcfaf4}table.igst-ptbl tfoot td{background:#f6f7fa;font-weight:800;border-top:2px solid #e6c36b;border-bottom:0}table.igst-ptbl td input{width:118px;max-width:118px;height:36px;text-align:center}table.igst-ptbl td.igst-lbl{font-weight:800;text-align:start}#igPurSupTerms .igst-grid{display:grid!important;grid-template-columns:repeat(3,minmax(0,1fr))!important;gap:10px!important}#igPurSupTerms .igst-grid>*{min-width:0}@media(max-width:720px){#igPurSupTerms .igst-grid{grid-template-columns:repeat(2,minmax(0,1fr))!important}}@media(max-width:720px){.igst-grid{grid-template-columns:repeat(2,minmax(0,1fr))}.igst-tabs{width:100%;margin:6px 0 0}.igst-tabs button{flex:1;padding:6px 8px;font-size:12px}}"+
".sit-page .sit-sub{color:var(--text-dim,#64748b);font-size:12px;margin-top:4px}.sit-page .sit-f{margin-bottom:12px}.sit-page .sit-grid{grid-template-columns:repeat(4,minmax(0,1fr))}.sit-page .sit-sw{display:flex;align-items:center;gap:7px;min-height:38px;font-weight:700;font-size:12.5px;color:#0f2a52}.sit-page .sit-sw input{width:17px;height:17px;accent-color:#0f2a52}"+
".sit-page .sit-kpis{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:10px;margin-bottom:12px}.sit-page .sit-kpis .k{background:#fff;border:1px solid #e5e7eb;border-right:4px solid #0f2a52;border-radius:10px;padding:9px 12px;display:flex;flex-direction:column;gap:3px}.sit-page .sit-kpis .k span{font-size:12px;color:#64748b;font-weight:700}.sit-page .sit-kpis .k b{font-size:17px;color:#0f2a52;font-weight:900;direction:ltr;text-align:right;font-variant-numeric:tabular-nums}.sit-page .sit-kpis .k b em{font-style:normal;font-size:11px;color:#64748b;font-weight:700}.sit-page .sit-kpis .k.ok{border-right-color:#15803d}.sit-page .sit-kpis .k.ok b{color:#15803d}.sit-page .sit-kpis .k.gold{border-right-color:#f0c14b}.sit-page .sit-kpis .k.gold b{color:#b45309}.sit-page .sit-kpis .k.late{border-right-color:#b91c1c;background:#fff5f5}.sit-page .sit-kpis .k.late b{color:#b91c1c}.sit-page .sit-kpis .k.soon{border-right-color:#d97706}"+
".sit-page .sit-wrap{overflow-x:auto;-webkit-overflow-scrolling:touch;border-radius:10px;border:1px solid #e5e7eb;background:#fff;margin-bottom:12px}.sit-page table.sit-t{width:100%;border-collapse:separate;border-spacing:0;font-size:13px}.sit-page table.sit-t th{background:#0f2a52;color:#f5c453;font-weight:800;padding:9px 8px;text-align:center;white-space:nowrap;position:static;font-size:12.5px}.sit-page table.sit-t td{padding:7px 8px;border-bottom:1px solid #eef2f7;text-align:center;white-space:nowrap;font-weight:700;color:#111827}.sit-page table.sit-t td.n{direction:ltr;font-variant-numeric:tabular-nums}.sit-page table.sit-t td.lb{text-align:right}.sit-page table.sit-t td.no{font-weight:900;color:#0f2a52}.sit-page table.sit-t td.pc{color:#64748b;font-size:12px}.sit-page table.sit-t td.rem{font-weight:900}.sit-page table.sit-t td.run{color:#0f2a52}.sit-page table.sit-t tr.sit-r-late td{background:#fff5f5}.sit-page table.sit-t tr.sit-r-late td.rem,.sit-page table.sit-t td.late{color:#b91c1c}.sit-page table.sit-t tr.sit-r-paid td{color:#64748b}.sit-page table.sit-t tfoot td{background:#0f2a52;color:#f5c453;font-weight:900}.sit-page small.sit-v{display:block;font-size:10.5px;color:#7c5a10;font-weight:700}"+
".sit-page .sit-st{display:inline-block;border-radius:999px;padding:2px 10px;font-size:12px;font-weight:800;background:#eef2f7;color:#334155}.sit-page .sit-late{background:#fee2e2;color:#b91c1c}.sit-page .sit-paid{background:#dcfce7;color:#15803d}.sit-page .sit-soon{background:#fef3c7;color:#b45309}.sit-page .sit-future{background:#e0f2fe;color:#0369a1}"+
".sit-page tr.grp td{background:#f8fafc;border-top:2px solid #f0c14b;text-align:right;padding:8px 10px}.sit-page tr.grp .gh{display:flex;gap:10px;align-items:center;white-space:nowrap}.sit-page tr.grp .cd{background:#0f2a52;color:#f5c453;border-radius:6px;padding:1px 8px;font-weight:900;font-size:12px}.sit-page tr.grp .tx{font-size:12px;color:#64748b}.sit-page tr.sub td{background:#fef3c7;color:#78350f;font-weight:900}.sit-page .sit-note{font-size:12px;margin-top:4px}.sit-page td.empty-r{padding:18px!important;color:#64748b}"+
"html body #app #content:not(#_#_#_#_#_#_#_#_#_#_#_) .sit-page table.sit-t td,html body #app #content:not(#_#_#_#_#_#_#_#_#_#_#_) .sit-page table.sit-t th{padding:7px 8px!important;height:auto!important;line-height:1.4!important;white-space:nowrap!important}"+
"@media(max-width:720px){.sit-page .sit-grid{grid-template-columns:repeat(2,minmax(0,1fr))}.sit-page .sit-kpis{grid-template-columns:repeat(2,minmax(0,1fr))}.sit-page .sit-kpis .k b{font-size:15px}.sit-page .page-head{flex-wrap:wrap}.sit-page table.sit-t{font-size:12px}}";
document.head.appendChild(css)}catch(e){}
})();
