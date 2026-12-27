/* 323: حماية توزيع التحصيلات على الأقساط + مطابقة المبيعات والمشتريات مع الحسابات العامة (التقارير قراءة بس) */
(function(){"use strict";
function q2(v){return Math.round((Number(v)||0)*100)/100}
function zz(v){return Math.abs(Number(v)||0)<0.005}
function M(v){return Number(v||0).toLocaleString("en-US",{minimumFractionDigits:2,maximumFractionDigits:2})}
function E(v){return typeof escapeHtml==="function"?escapeHtml(String(v==null?"":v)):String(v==null?"":v).replace(/[&<>"']/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]})}
function DMY(v){var m=/^(\d{4})-(\d{2})-(\d{2})/.exec(String(v||""));return m?m[3]+"/"+m[2]+"/"+m[1]:String(v||"")}
function OK(v){try{return typeof txOrderKey==="function"?txOrderKey(v):String(v==null?"":v).trim()}catch(e){return String(v==null?"":v).trim()}}
function who(){try{var u=typeof curU==="function"&&curU()||{};return u.name||u.username||""}catch(e){return""}}
function allocSum(e){return(e&&e.allocations||[]).reduce(function(s,a){return s+(+a.amount||0)},0)}
function allocMap(list){var m={};(list||[]).forEach(function(a){var k=OK(a.orderNo!=null?a.orderNo:a.orderId)+"|"+(+a.installment||0);m[k]=q2((m[k]||0)+(+a.amount||0))});return m}
function sameAlloc(a,b){var x=allocMap(a),y=allocMap(b),ks={};Object.keys(x).concat(Object.keys(y)).forEach(function(k){ks[k]=1});return Object.keys(ks).every(function(k){return Math.abs((x[k]||0)-(y[k]||0))<0.005})}
function allocTxt(list){var m=allocMap(list),ks=Object.keys(m);if(!ks.length)return"مش موزّع على فواتير (رصيد دائن)";return ks.map(function(k){var p=k.split("|");return"أمر "+p[0]+" — "+(p[1]==="0"?"القسط النقدي":"قسط "+p[1])+": "+M(m[k])}).join("\n")}

/* ===== إصلاح 1: تعديل تحصيل من غير ما يمسح أو يعيد توزيع التسكين القديم ===== */
window.igTxKeepAlloc=function(existing,type,amt,party){
  var built=[];try{built=txBuildAllocations(type,amt)}catch(e){built=[]}
  if(!existing||!Array.isArray(existing.allocations)||!existing.allocations.length)return built;
  var p=String(party||"").trim(),old=String(existing.customer||existing.supplier||"").trim();
  if(p&&old&&p!==old)return built;
  var oldType=String(existing.allocationType||"");
  if((type==="credit_amount"||type==="")&&(oldType==="credit_amount"||oldType===""))return existing.allocations.map(function(a){return Object.assign({},a)});
  if(type==="invoice_deduction"&&oldType==="invoice_deduction"&&Math.abs((+existing.amount||0)-(+amt||0))<0.005)return existing.allocations.map(function(a){return Object.assign({},a)});
  return built};

/* ===== إصلاح 1 و2: قبل الحفظ — تأكيد لو التوزيع هيتغير، ومنع التوزيع فوق المتبقي على القسط ===== */
function sigOf(ex,d){return JSON.stringify([ex&&ex.id||"",+(d&&d.amount)||0,String(d&&d.customer||""),allocMap(d&&d.allocations)])}
async function mergedEntries(){var local=Array.isArray(state.treasuryEntries)?state.treasuryEntries:[];
  try{var rows=await fetchAllRows("treasury_entries",["id"]);var m=new Map();rows.forEach(function(r){if(r&&!r.deleted_at&&r.data&&r.data.id&&r.data.entryKind!=="transfer")m.set(r.data.id,r.data)});local.forEach(function(e){if(e&&e.id)m.set(e.id,e)});return{list:Array.from(m.values()),fresh:true}}
  catch(e){return{list:local,fresh:false}}}
function rowsWith(list,customer,excludeId){var keep=state.treasuryEntries;state.treasuryEntries=list;try{return txInvoiceRowsForCustomer(customer,excludeId)}finally{state.treasuryEntries=keep}}
function overAlloc(rows,allocs,oldAllocs){var bad=[],used={},old=allocMap(oldAllocs||[]);(allocs||[]).forEach(function(a){
  var inst=+a.installment||0,ko=OK(a.orderNo!=null?a.orderNo:a.orderId);
  var r=rows.find(function(x){return(+x.installment||0)===inst&&(OK(x.orderNo)===ko||String(x.orderId)===String(a.orderId))});if(!r)return;
  var k=OK(r.orderNo)+"|"+inst;used[k]=(used[k]||0)+(+a.amount||0);
  var room=Math.max(0,(+r.amount||0)-(+r.paid||0));
  if(used[k]>room+0.01&&used[k]>(old[k]||0)+0.01)bad.push({orderNo:r.orderNo,label:r.label||("قسط "+inst),room:q2(room),want:q2(used[k])})});
  var seen={};return bad.filter(function(b){var k=b.orderNo+"|"+b.label;if(seen[k])return false;seen[k]=1;return true})}
window.__igTxGuardOk="";
window.igTxSaveGuard=function(existing,d,direction){
  if(!d)return true;var sig=sigOf(existing,d);
  if(window.__igTxGuardOk&&window.__igTxGuardOk===sig){window.__igTxGuardOk="";return true}
  window.__igTxGuardOk="";
  var oldA=existing&&Array.isArray(existing.allocations)?existing.allocations:[];
  var changed=!!existing&&oldA.length>0&&!sameAlloc(oldA,d.allocations);
  var check=direction==="in"&&!!d.customer&&Array.isArray(d.allocations)&&d.allocations.length>0;
  if(!changed&&!check)return true;
  var _igSP=!!window.__txSavePost,_igSN=!!window.__txSaveNew;
  (async function(){
    try{
      if(check){var mg=await mergedEntries();var rows=rowsWith(mg.list,String(d.customer).trim(),d.id);var bad=overAlloc(rows,d.allocations,existing&&existing.allocations);
        if(bad.length){var msg="التوزيع أكبر من المتبقي على القسط، والحفظ اتوقف عشان القسط ميتسددش مرتين:\n"+bad.map(function(b){return"• أمر "+b.orderNo+" — "+b.label+": المتبقي "+M(b.room)+" والموزّع "+M(b.want)}).join("\n")+(mg.fresh?"":"\n\n(اتحسب من البيانات اللي على الجهاز، لأن السيرفر مردش)");
          if(typeof _igDialog==="function")await _igDialog({title:"التوزيع أكبر من المتبقي",msg:msg,ok:"حسنًا",single:true,danger:true});else toast(msg,"err");return}}
      if(changed){var html='<div class="sd-intro">التحصيل رقم '+E(existing.no||"")+' كان موزّع على فواتير، والتعديل ده هيغيّر التوزيع:</div><div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:8px;font-size:12.5px"><div><b>قبل</b><div style="white-space:pre-line;margin-top:4px">'+E(allocTxt(oldA))+'</div></div><div><b>بعد</b><div style="white-space:pre-line;margin-top:4px">'+E(allocTxt(d.allocations))+'</div></div></div><div class="sd-q" style="margin-top:10px">تكمّل الحفظ بالتوزيع الجديد؟</div>';
        var yes=await _igDialog({title:"تغيير توزيع التحصيل",html:html,ok:"حفظ بالتوزيع الجديد",cancel:"رجوع"});if(!yes)return}
      window.__igTxGuardOk=sig;
      /* «حفظ وترحيل» / «حفظ وإضافة جديد»: الزرار بيمسح العلامة أول ما الفحص يبدأ، فنرجّعها وقت الحفظ الفعلي */
      if(typeof confirmModal==="function"){window.__txSavePost=_igSP;window.__txSaveNew=_igSN;try{confirmModal()}finally{window.__txSavePost=false;window.__txSaveNew=false}}
    }catch(e){console.warn(e);toast("تعذر التحقق من التوزيع: "+(e&&e.message||e),"err")}finally{setTimeout(function(){if(window.__igTxGuardOk===sig)window.__igTxGuardOk=""},4000)}
  })();
  return false};

/* ===== إصلاح 2: التسكين الآلي يقرا آخر بيانات من السيرفر ويتسجل في سجل التعديلات ===== */
(function(){
  var oFor=window.settlementRunAutoFor,oAll=window.settlementRunAuto,oCore=window.settlementAutoAllocateForCustomer;
  if(typeof oFor==="function")window.settlementRunAutoFor=async function(){try{if(typeof txLoadTreasuryFromDb==="function")await txLoadTreasuryFromDb()}catch(e){}return oFor.apply(this,arguments)};
  if(typeof oAll==="function")window.settlementRunAuto=async function(){try{if(typeof txLoadTreasuryFromDb==="function")await txLoadTreasuryFromDb()}catch(e){}return oAll.apply(this,arguments)};
  if(typeof oCore==="function")window.settlementAutoAllocateForCustomer=function(customer){
    var cust=String(customer||"").trim(),before=new Map();
    (state.treasuryEntries||[]).forEach(function(e){if(e&&e.direction==="in"&&String(e.customer||"").trim()===cust)before.set(e.id,q2(allocSum(e)))});
    var r=oCore.apply(this,arguments);
    try{if(r&&r.applied>0){var by=who(),at=(new Date).toISOString(),parts=[];
      (state.treasuryEntries||[]).forEach(function(e){if(!e||!before.has(e.id))return;var b=before.get(e.id),a=q2(allocSum(e));if(Math.abs(a-b)<0.005)return;
        e.editLog=(e.editLog||[]).concat([{at:at,by:by,changes:[{f:"تسكين آلي على الأقساط",from:M(b),to:M(a)}]}]);parts.push((e.no||e.id)+": "+M(a-b))});
      if(parts.length)audit("tx_auto_settle","تسكين آلي للعميل "+cust+" — "+parts.join(" | "))}}catch(e){}
    return r};
})();

/* ===== إصلاح 2: إلغاء تظهير شيك — التوزيع القديم يرجع في حدود المتبقي بس ===== */
(function(){var o=window.chqEndorseCancelCore;if(typeof o!=="function")return;
  window.chqEndorseCancelCore=function(ch,outs){var r=o.apply(this,arguments);
    try{if(ch&&ch.customer&&Array.isArray(ch.allocations)&&ch.allocations.length){var rows=txInvoiceRowsForCustomer(String(ch.customer).trim(),ch.id),left={},out=[],cut=0;
      rows.forEach(function(x){left[OK(x.orderNo)+"|"+(+x.installment||0)]=Math.max(0,(+x.amount||0)-(+x.paid||0))});
      ch.allocations.forEach(function(a){var k=OK(a.orderNo!=null?a.orderNo:a.orderId)+"|"+(+a.installment||0);var want=+a.amount||0;if(!(k in left)){out.push(a);return}
        var take=q2(Math.min(want,left[k]));left[k]=Math.max(0,left[k]-take);cut+=want-take;if(take>0.004)out.push(Object.assign({},a,{amount:take}))});
      if(cut>0.004){ch.allocations=out;ch.editLog=(ch.editLog||[]).concat([{at:(new Date).toISOString(),by:who(),changes:[{f:"توزيع الشيك بعد إلغاء التظهير",from:"",to:"اتشال "+M(cut)+" لأن الأقساط اتسددت من تحصيلات تانية"}]}]);
        try{audit("chq_endorse_cancel_trim","شيك "+(ch.no||"")+": اتشال "+M(cut)+" من توزيعه القديم لأن الأقساط اتسددت")}catch(e){}}}}catch(e){console.warn(e)}
    return r}})();

/* ===== إصلاح 3: الأقساط — الزيادة المسددة على قسط تظهر وتتنقل بزرار ===== */
(function(){var o=window.renderSalesInstallments;if(typeof o!=="function")return;
  window.renderSalesInstallments=function(){var r=o.apply(this,arguments);
    try{var el=document.getElementById("salesInstallmentResults");if(!el)return r;var old=document.getElementById("siExcessBox");if(old)old.remove();
      var rows=(typeof salesInstallmentFilteredRows==="function"?salesInstallmentFilteredRows():[]).filter(function(x){return(+x.excess||0)>0.004});if(!rows.length)return r;
      var tot=rows.reduce(function(s,x){return s+(+x.excess||0)},0),cs={};rows.forEach(function(x){cs[x.customer]=1});
      var canMove=typeof canTab==="function"?canTab("settlement","auto"):true;
      var box=document.createElement("div");box.id="siExcessBox";box.className="tbx-note";box.style.cssText="background:#fff7e6;border:1px solid #f0c14b;border-radius:10px;padding:10px 12px;margin:0 0 10px;font-weight:700;color:#7a4b00;display:flex;flex-wrap:wrap;gap:8px;align-items:center";
      box.innerHTML='<span>⚠ في '+rows.length+' قسط متسدد عليهم أكتر من قيمتهم بإجمالي '+M(tot)+' ('+Object.keys(cs).length+' عميل). الزيادة دي محسوبة على القسط نفسه ولسه متنقلتش لأقساط تانية.</span>'+(canMove?'<button class="btn" style="margin-inline-start:auto" onclick="igSiMoveExcess()">نقل الزيادة لأقدم الأقساط</button>':'');
      el.parentNode.insertBefore(box,el)}catch(e){console.warn(e)}
    return r}})();
window.igSiMoveExcess=async function(){
  try{if(typeof txLoadTreasuryFromDb==="function")await txLoadTreasuryFromDb()}catch(e){}
  var rows=(typeof salesInstallmentFilteredRows==="function"?salesInstallmentFilteredRows():[]).filter(function(x){return(+x.excess||0)>0.004});
  if(!rows.length){toast("مفيش أقساط عليها زيادة","warn");return}
  var tot=rows.reduce(function(s,x){return s+(+x.excess||0)},0);
  if(!await askConfirm("هيتشال "+M(tot)+" زيادة من "+rows.length+" قسط من توزيع أحدث التحصيلات عليهم، وبعدين الرصيد ده يتوزع آليًا على أقدم الأقساط المفتوحة لنفس العميل. التحصيلات نفسها ومبالغها مش هتتغير. تكمّل؟",{title:"نقل الزيادة المسددة",ok:"نقل الزيادة",danger:false}))return;
  var by=who(),at=(new Date).toISOString(),log=[],custs={};
  rows.forEach(function(r){var cust=String(r.customer||"").trim(),inst=+r.installment||0,ko=OK(r.orderNo),need=+r.excess||0;custs[cust]=1;
    var so=(state.saleOrders||[]).find(function(x){return String(x.id)===String(r.orderId)})||null;
    var match=function(a){if(+a.installment!==inst)return false;try{if(typeof txAllocMatches==="function"&&!r.isAdjustment)return txAllocMatches(a,so,r.orderNo)}catch(e){}return OK(a.orderNo)===ko};
    var es=(state.treasuryEntries||[]).filter(function(e){return e&&e.direction==="in"&&String(e.customer||"").trim()===cust&&(e.allocations||[]).some(match)}).sort(function(a,b){return String(b.date||"").localeCompare(String(a.date||""))||String(b.no||"").localeCompare(String(a.no||""),undefined,{numeric:true})});
    es.forEach(function(e){if(need<=0.004)return;var cutHere=0;e.allocations=(e.allocations||[]).map(function(a){if(need<=0.004||!match(a))return a;var d=Math.min(+a.amount||0,need);need=q2(need-d);cutHere+=d;return Object.assign({},a,{amount:q2((+a.amount||0)-d)})}).filter(function(a){return(+a.amount||0)>0.004});
      if(cutHere>0.004){e.editLog=(e.editLog||[]).concat([{at:at,by:by,changes:[{f:"نقل زيادة القسط",from:"أمر "+r.orderNo+" — "+(r.label||"قسط "+inst),to:"اتشال "+M(cutHere)+" ورجع رصيد يتوزع"}]}]);log.push((e.no||e.id)+": "+M(cutHere)+" من أمر "+r.orderNo)}})});
  var moved=0;Object.keys(custs).forEach(function(c){try{var x=settlementAutoAllocateForCustomer(c);moved+=+(x&&x.applied)||0}catch(e){}});
  try{audit("si_move_excess","نقل زيادة أقساط — "+log.join(" | ")+" — اتوزع تاني: "+M(moved))}catch(e){}
  saveState();try{renderSalesInstallments()}catch(e){}
  toast("اتشالت الزيادة "+M(tot)+"، واتوزع "+M(moved)+" على أقدم الأقساط المفتوحة"+(moved+0.01<tot?"، والباقي فضل رصيد دائن للعميل":""),"ok")};

/* ================== مطابقة المبيعات / المشتريات مع الحسابات العامة ================== */
var RP={reconSales:{t:"مطابقة المبيعات مع الحسابات العامة",kind:"sales",ic:"🧾"},reconPurch:{t:"مطابقة المشتريات مع الحسابات العامة",kind:"purchase",ic:"📥"}};
window.IG_RECON_SP=RP;
var UK="irongate_recon_sp_v1",UF={from:"",to:"",show:"diff"};
try{var sv=JSON.parse(localStorage.getItem(UK)||"{}");["from","to","show"].forEach(function(k){if(typeof sv[k]==="string")UF[k]=sv[k]})}catch(e){}
function usave(){try{localStorage.setItem(UK,JSON.stringify(UF))}catch(e){}}
var GC={},GL_LOADING={},OPN={};
function rpage(){return RP[currentPage]?currentPage:"reconSales"}
async function pAll(build){var out=[],off=0;while(true){var r=await build().range(off,off+999);if(r.error)throw r.error;var b=r.data||[];out=out.concat(b);if(b.length<1000)break;off+=1000}return out}
function chunks(a,n){var o=[];for(var i=0;i<a.length;i+=n)o.push(a.slice(i,i+n));return o}
async function linesFor(field,ids){var out=[];for(var p of chunks(ids.map(String),60))out=out.concat(await pAll(function(){return sb.from("gl_entry_lines").select("id,entry_id,account_id,debit,credit").in(field,p).order("id")}));return out}
async function entriesFor(ids){var m={};for(var p of chunks(ids.map(String),150)){var r=await sb.from("gl_entries").select("id,entry_no,entry_date,status,deleted_at,description").in("id",p);if(r.error)throw r.error;(r.data||[]).forEach(function(e){m[String(e.id)]=e})}return m}
async function gload(){
  try{if(typeof glIndicatorsSync==="function"&&!(window.glIndicators&&window.glIndicators.vat_account))await glIndicatorsSync(false)}catch(e){}
  var res=await Promise.all([pAll(function(){return sb.from("sale_order_postings").select("*").order("order_no")}),pAll(function(){return sb.from("policy_postings").select("*").order("shipment_id")}),pAll(function(){return sb.from("gl_accounts").select("id,account_code,account_name").order("account_code")})]);
  var sop=res[0],pp=res[1],accs=res[2];
  var ind=window.glIndicators||{},S=function(v){return v==null||v===""?"":String(v)};
  var role={};var setR=function(id,r){id=S(id);if(id&&!role[id])role[id]=r};
  (state.itemGroups||[]).forEach(function(g){setR(g.acc2Id,"rev");setR(g.acc1Id,"cogs")});
  setR(ind.vat_account,"vat");setR(ind.trading_pnl,"wht");
  (typeof whList==="function"?whList():state.warehouses||[]).forEach(function(w){setR(w.accountId,"inv")});
  var cusAcc={},supAcc={};(state.customers||[]).forEach(function(c){if(c&&c.accountId)cusAcc[S(c.accountId)]=1});(state.suppliers||[]).forEach(function(c){if(c&&c.accountId)supAcc[S(c.accountId)]=1});
  var postIds=[];sop.concat(pp).forEach(function(p){if(p.entry_id)postIds.push(String(p.entry_id))});
  var revIds=Object.keys(role).filter(function(k){return role[k]==="rev"}),invIds=Object.keys(role).filter(function(k){return role[k]==="inv"});
  var L1=postIds.length?await linesFor("entry_id",Array.from(new Set(postIds))):[];
  var L2=revIds.concat(invIds).length?await linesFor("account_id",revIds.concat(invIds)):[];
  var eids={};L1.concat(L2).forEach(function(l){eids[String(l.entry_id)]=1});
  var ents=await entriesFor(Object.keys(eids));
  var byEntry={};var seenL={};L1.concat(L2).forEach(function(l){if(seenL[l.id])return;seenL[l.id]=1;var k=String(l.entry_id);(byEntry[k]=byEntry[k]||[]).push(l)});
  var accById={};accs.forEach(function(a){accById[String(a.id)]=a});
  return{sop:sop,pp:pp,role:role,cusAcc:cusAcc,supAcc:supAcc,ents:ents,byEntry:byEntry,accById:accById,at:new Date}}

/* نفس معادلة الترحيل بالظبط (supPostCollect) بس على قايمة مستندات محددة */
function collect(list,isBill){var f=list[0]||{},so=null;
  if(f.saleOrderId)so=(state.saleOrders||[]).find(function(x){return x.id===f.saleOrderId})||null;
  if(!so&&f.saleOrderNo)so=(state.saleOrders||[]).find(function(x){return String(x.orderNo)===String(f.saleOrderNo)})||null;
  var orderNo=String(so&&so.orderNo||f.saleOrderNo||"");var date="";try{date=typeof soDateFor==="function"&&soDateFor(f.saleOrderNo,f.saleOrderId)||""}catch(e){}date=date||so&&so.date||f.date||"";if(isBill)date=f.date||date;
  var byGroup=new Map(),pols=new Map();
  list.forEach(function(s){pols.set(s.id,s);var rate=shipBuyVatRate(s);(s.items||[]).forEach(function(it){var a=supplyAmounts(s,it);var gid=(state.diameterGroups||{})[it.diameter]||"";var g=byGroup.get(gid)||{gid:gid,buy:0,buyNet:0,buyTax:0,sub:0,tax:0,dis:0,total:0};
    var bn=rate?r2((+a.buyTotal||0)/(1+rate/100)):r2(+a.buyTotal||0);g.buy+=a.buyTotal;g.buyNet+=bn;g.buyTax=(+g.buyTax||0)+r2((+a.buyTotal||0)-bn);g.sub+=a.subtotal;g.tax+=a.tax;g.dis+=a.discount;g.total+=a.total;byGroup.set(gid,g)})});
  return{orderNo:orderNo,so:so,date:String(date||"").slice(0,10),customer:f.customer||so&&so.customer||"",supplier:f.supplier||so&&so.supplier||"",byGroup:byGroup,policies:pols,count:list.length}}
var ROLES={sales:[["rev","إيرادات المبيعات (قبل الضريبة)",-1],["vat","ضريبة القيمة المضافة",-1],["party","مديونية العميل",1],["wht","ضريبة الخصم والإضافة",1],["cogs","تكلفة البضاعة المباعة",1],["inv","صرف من المخزون",-1]],
  purchase:[["inv","المخزون (قبل الضريبة)",1],["vat","ضريبة القيمة المضافة",1],["party","مستحق للمورد",-1],["wht","خصم أرباح تجارية للمورد",-1]]};
function modPlan(kind,c){var C={};try{if(kind==="sales"){var p=supSalesPlan(c,{});C={rev:p.subC,vat:p.vatC,party:p.grossReceivable,wht:p.discountC,cogs:p.costC,inv:p.costC}}
  else{var sup=findParty(state.suppliers,c.supplier)||{};var q=supPurchasePlan(c,{},sup);C={inv:q.stockC,vat:q.vatC,party:q.supplierC,wht:q.whC}}}catch(e){console.warn(e)}
  var o={};Object.keys(C).forEach(function(k){o[k]=(+C[k]||0)/100});return o}
function glRoles(kind,G,eid){var o={},other=0,acc={},ls=G.byEntry[String(eid)]||[];
  ls.forEach(function(l){var a=String(l.account_id),net=(+l.debit||0)-(+l.credit||0);var r=G.role[a];
    if(!r){if(kind==="sales"&&G.cusAcc[a])r="party";else if(kind==="purchase"&&G.supAcc[a])r="party"}
    if(!r){if(kind==="sales"&&net>0&&!G.supAcc[a])r="party";else if(kind==="purchase"&&net<0&&!G.cusAcc[a])r="party"}
    if(!r){other+=net;return}acc[r]=(acc[r]||0)+net});
  ROLES[kind].forEach(function(x){o[x[0]]=q2((acc[x[0]]||0)*x[2])});o.other=q2(other);return o}
function compute(page){var kind=RP[page].kind,G=GC[page],from=UF.from,to=UF.to;
  var shp=(state.shipments||[]).filter(function(s){return s&&!s.isReturn});
  var billBy={},soByNo={},seenEntry={};
  G.pp.forEach(function(p){if(p.kind===kind)billBy[String(p.shipment_id)]=p});
  G.sop.forEach(function(p){if(p.kind===kind)soByNo[OK(p.order_no)]=p});
  var groups=new Map();
  shp.forEach(function(s){var key=billBy[String(s.id)]?"bill:"+s.id:(s.saleOrderId?"so:"+s.saleOrderId:s.saleOrderNo?"no:"+s.saleOrderNo:"policy:"+s.id);var g=groups.get(key)||{key:key,list:[]};g.list.push(s);groups.set(key,g)});
  var rows=[];
  groups.forEach(function(g){var bill=g.key.indexOf("bill:")===0;var c=collect(g.list,bill);
    var post=bill?billBy[String(g.list[0].id)]:soByNo[OK(c.orderNo)];
    var mod=modPlan(kind,c),ent=post&&post.entry_id?G.ents[String(post.entry_id)]:null,st="ok",gl={};
    if(!post||!post.entry_id)st="unposted";else if(!ent||ent.deleted_at||ent.status!=="posted")st="draft";
    if(st==="ok"){seenEntry[String(ent.id)]=1;gl=glRoles(kind,G,ent.id)}
    var R=ROLES[kind],diffs={},any=false;R.forEach(function(x){var k=x[0],m=q2(mod[k]||0),v=q2(gl[k]||0);diffs[k]=q2(m-v);if(!zz(m-v))any=true});
    if(st==="ok"&&!zz(gl.other||0))any=true;
    if(st==="ok"&&any)st="diff";
    if(st==="unposted"&&R.every(function(x){return zz(mod[x[0]]||0)}))st="ok";
    var who2=kind==="sales"?c.customer:c.supplier;
    rows.push({key:g.key,orderNo:c.orderNo||"—",bill:bill,pol:bill?String(g.list[0].policyNo||g.list[0].no||""):"",party:who2||"—",date:c.date,docs:g.list.length,entryNo:ent?String(ent.entry_no||""):"",entryDate:ent?String(ent.entry_date||"").slice(0,10):"",st:st,mod:mod,gl:gl,diffs:diffs})});
  /* قيود ترحيل مسجّلة لمستند مش موجود في الموديول */
  var modKeys={};rows.forEach(function(r){modKeys[OK(r.orderNo)]=1});
  G.sop.forEach(function(p){if(p.kind!==kind||!p.entry_id||seenEntry[String(p.entry_id)])return;if(modKeys[OK(p.order_no)])return;var e=G.ents[String(p.entry_id)];if(!e||e.deleted_at||e.status!=="posted")return;seenEntry[String(e.id)]=1;
    var gl=glRoles(kind,G,e.id),mod={},diffs={};ROLES[kind].forEach(function(x){mod[x[0]]=0;diffs[x[0]]=q2(-(gl[x[0]]||0))});
    rows.push({key:"orph:"+p.entry_id,orderNo:String(p.order_no||"—"),bill:false,pol:"",party:"—",date:String(e.entry_date||"").slice(0,10),docs:0,entryNo:String(e.entry_no||""),entryDate:String(e.entry_date||"").slice(0,10),st:"nodoc",mod:mod,gl:gl,diffs:diffs})});
  G.pp.forEach(function(p){if(p.kind!==kind||!p.entry_id||seenEntry[String(p.entry_id)])return;var e=G.ents[String(p.entry_id)];if(!e||e.deleted_at||e.status!=="posted")return;seenEntry[String(e.id)]=1;
    var gl=glRoles(kind,G,e.id),mod={},diffs={};ROLES[kind].forEach(function(x){mod[x[0]]=0;diffs[x[0]]=q2(-(gl[x[0]]||0))});
    rows.push({key:"orph:"+p.entry_id,orderNo:String(p.order_no||"—"),bill:true,pol:String(p.policy_no||""),party:"—",date:String(e.entry_date||"").slice(0,10),docs:0,entryNo:String(e.entry_no||""),entryDate:String(e.entry_date||"").slice(0,10),st:"nodoc",mod:mod,gl:gl,diffs:diffs})});
  /* قيود يدوية على حساب الإيرادات (المبيعات) أو المخزون (المشتريات) من غير مستند */
  var allPost={};G.sop.concat(G.pp).forEach(function(p){if(p.entry_id)allPost[String(p.entry_id)]=1});
  var tgt=kind==="sales"?"rev":"inv",extra=[];
  Object.keys(G.byEntry).forEach(function(eid){if(allPost[eid])return;var e=G.ents[eid];if(!e||e.deleted_at||e.status!=="posted")return;var v=0;
    G.byEntry[eid].forEach(function(l){if(G.role[String(l.account_id)]===tgt)v+=(+l.debit||0)-(+l.credit||0)});if(zz(v))return;
    extra.push({eid:eid,no:String(e.entry_no||""),date:String(e.entry_date||"").slice(0,10),desc:e.description||"",amt:q2(kind==="sales"?-v:v)})});
  var inP=function(d){d=String(d||"").slice(0,10);if(from&&(!d||d<from))return false;if(to&&(!d||d>to))return false;return true};
  rows=rows.filter(function(r){return inP(r.date)});extra=extra.filter(function(x){return inP(x.date)}).sort(function(a,b){return a.date.localeCompare(b.date)});
  rows.sort(function(a,b){return String(a.date).localeCompare(String(b.date))||String(a.orderNo).localeCompare(String(b.orderNo),undefined,{numeric:true})});
  var T={mod:{},gl:{}};ROLES[kind].forEach(function(x){T.mod[x[0]]=0;T.gl[x[0]]=0});
  rows.forEach(function(r){ROLES[kind].forEach(function(x){T.mod[x[0]]+=+r.mod[x[0]]||0;if(r.st==="ok"||r.st==="diff"||r.st==="nodoc")T.gl[x[0]]+=+r.gl[x[0]]||0})});
  var main=ROLES[kind][0][0];var extraT=extra.reduce(function(s,x){return s+x.amt},0);
  var cnt={ok:0,diff:0,unposted:0,draft:0,nodoc:0};rows.forEach(function(r){cnt[r.st]=(cnt[r.st]||0)+1});
  var shown=UF.show==="all"?rows:rows.filter(function(r){return r.st!=="ok"});
  return{kind:kind,rows:rows,shown:shown,extra:extra,extraT:q2(extraT),T:T,main:main,cnt:cnt,
    modMain:q2(T.mod[main]),glMain:q2(T.gl[main]+extraT),vatMod:q2(T.mod.vat),vatGl:q2(T.gl.vat)}}
var ST={ok:["مطابق","ok"],diff:["فرق في القيم","bad"],unposted:["مش مترحّل","warn"],draft:["القيد مش مرحّل أو ممسوح","warn"],nodoc:["قيد من غير مستند","bad"]};
window.viewReconSP=function(page){var t=RP[page]||RP.reconSales,k=t.kind;OPN={};
  return '<div class="trade-report prc mrc rsp" dir="rtl"><div class="page-head"><div><h2>'+t.ic+' '+t.t+'</h2><div style="color:var(--text-dim);font-size:12px;margin-top:4px">'+(k==="sales"?"كل أمر بيع أو فاتورة مرحّلة: الإيراد والضريبة والعميل والتكلفة في الموديول قصاد قيد المبيعات في الحسابات العامة":"كل أمر شراء: المخزون والضريبة والمورد في الموديول قصاد قيد المشتريات في الحسابات العامة")+' — التقرير قراءة بس ومش بيغيّر أي حاجة</div></div><div class="spacer"></div>'+
  '<button class="btn ghost" onclick="rspReload()">🔄 تحديث</button><button class="btn ghost" onclick="rspExport(\'pdf\')">🖨 عرض / PDF</button><button class="btn" onclick="rspExport(\'excel\')">⬇ Excel</button></div>'+
  '<div class="card" style="margin-bottom:14px"><div class="body"><div class="fgrid tbx-fgrid">'+
  '<div class="fld"><label>من تاريخ</label><input class="inp" type="date" value="'+E(UF.from)+'" onchange="rspSet(\'from\',this.value)"></div>'+
  '<div class="fld"><label>إلى تاريخ</label><input class="inp" type="date" value="'+E(UF.to)+'" onchange="rspSet(\'to\',this.value)"></div>'+
  '<div class="fld"><label>العرض</label><select class="inp" onchange="rspSet(\'show\',this.value)"><option value="diff"'+(UF.show!=="all"?" selected":"")+'>اللي فيهم فرق بس</option><option value="all"'+(UF.show==="all"?" selected":"")+'>الكل</option></select></div>'+
  '</div></div></div><div id="rspResults"></div></div>'};
function stTag(st){var s=ST[st]||ST.ok;return '<span class="rsp-st '+s[1]+'">'+s[0]+'</span>'}
function detail(d,r){var R=ROLES[d.kind];
  var body=R.map(function(x){var k=x[0],m=r.mod[k]||0,g=r.st==="unposted"||r.st==="draft"?0:(r.gl[k]||0),df=q2(m-g);return '<tr class="'+(zz(df)?"ok":"bad")+'"><td class="dl">'+x[1]+'</td><td class="n">'+M(m)+'</td><td class="n">'+M(g)+'</td><td class="n df">'+M(df)+'</td></tr>'}).join("");
  if(!zz(r.gl.other||0))body+='<tr class="bad"><td class="dl">حسابات تانية في القيد مش متوقعة</td><td class="n">0.00</td><td class="n">'+M(r.gl.other)+'</td><td class="n df">'+M(-r.gl.other)+'</td></tr>';
  return '<div class="mrc-dwrap" data-igmx-off="1"><table class="prc-dt"><thead><tr><th>البند</th><th>في الموديول</th><th>في الحسابات العامة</th><th>الفرق</th></tr></thead><tbody>'+body+'</tbody></table></div>'+(r.st==="unposted"?'<div class="tbx-note">المستند ده مترحّلش لسه، فمفيش قيد يتقارن بيه.</div>':r.st==="draft"?'<div class="tbx-note">القيد المسجّل للمستند ده مسودة أو ممسوح، فمش داخل في الحسابات العامة.</div>':r.st==="nodoc"?'<div class="tbx-note">القيد ده مترحّل باسم أمر مش موجود في الموديول (ممكن المستند اتمسح بعد الترحيل).</div>':"")}
function mainTable(d,interactive){var sales=d.kind==="sales",R=ROLES[d.kind],m0=R[0][0];
  var head='<tr><th style="width:4%">#</th><th>الأمر / البوليصة</th><th>'+(sales?"العميل":"المورد")+'</th><th>التاريخ</th><th>القيد</th><th>'+(sales?"الإيراد":"المخزون")+' في الموديول</th><th>في الحسابات</th><th>الفرق</th><th>فرق الضريبة</th><th>فروق تانية</th><th>الحالة</th></tr>';
  var tot='<tr class="tot"><td></td><td>الإجمالي ('+d.rows.length+')</td><td></td><td></td><td></td><td class="n">'+M(d.T.mod[m0])+'</td><td class="n">'+M(d.T.gl[m0])+'</td><td class="n">'+M(d.T.mod[m0]-d.T.gl[m0])+'</td><td class="n">'+M(d.T.mod.vat-d.T.gl.vat)+'</td><td></td><td></td></tr>';
  var body=d.shown.map(function(r,i){var ix=d.rows.indexOf(r),gl0=r.st==="unposted"||r.st==="draft"?0:(r.gl[m0]||0),df0=q2((r.mod[m0]||0)-gl0);
    var dv=r.st==="unposted"||r.st==="draft"?q2(r.mod.vat||0):q2(r.diffs.vat||0);
    var oth=0,na2=r.st==="unposted"||r.st==="draft"||r.st==="nodoc";R.forEach(function(x){if(x[0]===m0||x[0]==="vat")return;oth+=Math.abs((r.mod[x[0]]||0)-(r.gl[x[0]]||0))});oth+=Math.abs(r.gl.other||0);
    var lbl=E(r.orderNo)+(r.bill?'<small style="display:block;color:#64748b">بوليصة '+E(r.pol||"")+'</small>':r.docs>1?'<small style="display:block;color:#64748b">'+r.docs+' بوليصة</small>':"");
    var row='<tr class="pr'+(r.st==="ok"?"":" has")+'"'+(interactive?' onclick="rspToggle('+ix+')" style="cursor:pointer"':'')+'><td class="ix">'+(interactive?'<span id="rspB'+ix+'">'+(OPN[ix]?"▾":"▸")+'</span>':(i+1))+'</td><td class="cd">'+lbl+'</td><td class="nm">'+E(r.party)+'</td><td class="dt">'+E(DMY(r.date)||"—")+'</td><td class="rf">'+E(r.entryNo||"—")+'</td><td class="n">'+M(r.mod[m0]||0)+'</td><td class="n">'+M(gl0)+'</td><td class="n df'+(zz(df0)?" zero":"")+'">'+M(df0)+'</td><td class="n df'+(zz(dv)?" zero":"")+'">'+M(dv)+'</td>'+(na2?'<td class="n">—</td>':'<td class="n df'+(zz(oth)?" zero":"")+'">'+M(oth)+'</td>')+'<td>'+stTag(r.st)+'</td></tr>';
    if(interactive)row+='<tr class="prc-det" id="rspD'+ix+'"'+(OPN[ix]?"":' hidden style="display:none!important"')+'><td colspan="11">'+detail(d,r)+'</td></tr>';return row}).join("");
  return '<table class="prc-t"><thead>'+head+'</thead><tbody>'+tot+(body||'<tr><td colspan="11" style="padding:24px;color:#8a94a6">مفيش أوامر فيها فرق</td></tr>')+'</tbody></table>'}
function extraTable(d){if(!d.extra.length)return"";
  return '<h3 class="rsp-h3">قيود على حساب '+(d.kind==="sales"?"إيرادات المبيعات":"المخزون")+' من غير مستند '+(d.kind==="sales"?"مبيعات":"مشتريات أو مبيعات")+' ('+d.extra.length+')</h3><div class="mrc-dwrap" data-igmx-off="1"><table class="prc-dt"><thead><tr><th>القيد</th><th>التاريخ</th><th>البيان</th><th>القيمة</th></tr></thead><tbody>'+
   d.extra.map(function(x){return '<tr class="bad"><td class="rf">'+E(x.no)+'</td><td class="dt">'+E(DMY(x.date))+'</td><td class="dl">'+E(String(x.desc).slice(0,140))+'</td><td class="n">'+M(x.amt)+'</td></tr>'}).join("")+'<tr class="tot"><td></td><td></td><td>الإجمالي</td><td class="n">'+M(d.extraT)+'</td></tr></tbody></table></div>'}
function rchips(d){var c=["الفترة: "+(UF.from?DMY(UF.from):"من الأول")+" → "+(UF.to?DMY(UF.to):"النهارده"),"الفرق = الموديول − الحسابات العامة"];
  if(d.cnt.unposted)c.push(d.cnt.unposted+" مستند مش مترحّل");if(d.cnt.draft)c.push(d.cnt.draft+" قيد مسودة أو ممسوح");if(d.cnt.nodoc)c.push(d.cnt.nodoc+" قيد من غير مستند");return c}
window.renderReconSP=function(){var el=document.getElementById("rspResults");if(!el)return;var page=rpage();
  if(!GC[page]){if(!GL_LOADING[page]){GL_LOADING[page]=true;el.innerHTML='<div class="empty">جاري تحميل المستندات وقيود الحسابات العامة…</div>';
    gload().then(function(g){GC[page]=g}).catch(function(e){GC[page]=null;var x=document.getElementById("rspResults");if(x)x.innerHTML='<div class="empty">مقدرتش أقرا البيانات: '+E(e&&e.message||e)+'</div>'}).then(function(){GL_LOADING[page]=false;if(rpage()===page&&GC[page])renderReconSP()})}return}
  var d=compute(page),sales=d.kind==="sales",dm=q2(d.modMain-d.glMain),dv=q2(d.vatMod-d.vatGl),bad=d.cnt.diff+d.cnt.unposted+d.cnt.draft+d.cnt.nodoc+d.extra.length;
  el.innerHTML='<div class="cb-scope">'+rchips(d).map(function(c){return '<span class="fchip">'+E(c)+'</span>'}).join("")+'</div>'+
   '<div class="prc-kpis"><div class="k"><span>'+(sales?"المبيعات قبل الضريبة (الموديول)":"المشتريات قبل الضريبة (الموديول)")+'</span><b>'+M(d.modMain)+'</b></div><div class="k"><span>'+(sales?"الإيرادات في الحسابات العامة":"المخزون في الحسابات العامة")+'</span><b>'+M(d.glMain)+'</b></div><div class="k '+(zz(dm)?"ok":"bad")+'"><span>الفرق</span><b>'+M(dm)+'</b></div><div class="k '+(zz(dv)?"ok":"bad")+'"><span>فرق ضريبة القيمة المضافة</span><b>'+M(dv)+'</b></div></div>'+
   (bad?'<div class="prc-why"><div class="prc-why-h">الفرق جاي منين</div>'+[["diff","مستندات قيمتها مختلفة عن قيدها"],["unposted","مستندات مش مترحّلة"],["draft","قيود مسودة أو ممسوحة"],["nodoc","قيود ترحيل لأمر مش موجود"]].filter(function(x){return d.cnt[x[0]]}).map(function(x){var s=0,k=d.main;d.rows.forEach(function(r){if(r.st!==x[0])return;var g=r.st==="unposted"||r.st==="draft"?0:(r.gl[k]||0);s+=(r.mod[k]||0)-g});return '<div class="prc-why-r"><span class="t">'+x[1]+' <small>('+d.cnt[x[0]]+')</small></span><b>'+M(s)+'</b></div>'}).join("")+(d.extra.length?'<div class="prc-why-r"><span class="t">قيود يدوية من غير مستند <small>('+d.extra.length+')</small></span><b>'+M(-d.extraT)+'</b></div>':"")+'</div>':'<div class="prc-ok">✔ مفيش فروق: '+(sales?"المبيعات":"المشتريات")+' مطابقة للحسابات العامة</div>')+
   '<div class="prc-wrap mrc-wrap" data-igmx-off="1">'+mainTable(d,true)+'</div><div class="tbx-note">اضغط على أي سطر عشان تشوف كل بنود القيد قصاد الموديول</div>'+extraTable(d)+
   '<div class="tbx-note" style="margin-top:8px">آخر قراءة للحسابات العامة: '+E(GC[page].at.toLocaleTimeString("ar-EG",{hour:"2-digit",minute:"2-digit"}))+'</div>'};
window.rspToggle=function(i){OPN[i]=!OPN[i];var r=document.getElementById("rspD"+i),b=document.getElementById("rspB"+i);if(r){r.hidden=!OPN[i];if(OPN[i])r.style.removeProperty("display");else r.style.setProperty("display","none","important")}if(b)b.textContent=OPN[i]?"▾":"▸"};
window.rspSet=function(k,v){OPN={};UF[k]=v;usave();OPN={};renderReconSP()};
window.rspReload=function(){delete GC[rpage()];OPN={};renderReconSP()};
window.rspExport=function(fmt){var page=rpage();if(!GC[page]){toast("استنى لحد ما البيانات تتحمّل","err");return}var d=compute(page),t=RP[page],co="";try{co=glCurrentCompanyName()}catch(e){}
  var st='body{font-family:Cairo,CairoEmb,Tahoma,Arial,sans-serif;color:#111;margin:0;padding:14px}h1{margin:0 0 4px;font-size:17px;color:#0f2a52}h2{font-size:14px;color:#0f2a52;margin:16px 0 6px}.sub{font-size:11px;color:#444;margin-bottom:8px}.chips span{display:inline-block;border:1px solid #d4a017;border-radius:10px;padding:1px 8px;margin:0 0 4px 4px;font-size:10px;font-weight:700}table{border-collapse:collapse;width:100%}th,td{border:1px solid #c3d5ee;padding:5px 7px;text-align:center;font-weight:700;font-size:10.5px}thead th{background:#dbe7f7;color:#0f2a52}thead{display:table-header-group}tr.tot td{background:#d9f2e1;color:#0f5132;font-weight:900}td.nm,td.dl{text-align:right}td.n{direction:ltr;white-space:nowrap}td.df{color:#b42318}tr{break-inside:avoid}@media print{@page{size:A4 landscape;margin:8mm}body{padding:0}}*{-webkit-print-color-adjust:exact;print-color-adjust:exact}';
  var RA=ROLES[d.kind],R=fmt==="excel"?RA:RA.filter(function(x){return x[0]===d.main||x[0]==="vat"}),list=fmt==="excel"||UF.show==="all"?d.rows:d.shown;var dfc=function(v){return zz(v)?"n":"n df"};
  var th='<tr><th>الأمر</th><th>البوليصة</th><th>'+(d.kind==="sales"?"العميل":"المورد")+'</th><th>التاريخ</th><th>القيد</th>'+R.map(function(x){return '<th>'+x[1]+' موديول</th><th>حسابات</th><th>فرق</th>'}).join("")+(fmt==="excel"?"":'<th>فروق تانية</th>')+'<th>الحالة</th></tr>';
  var tr=list.map(function(r){var na=r.st==="unposted"||r.st==="draft";return '<tr><td>'+E(r.orderNo)+'</td><td>'+E(r.pol||"")+'</td><td class="nm">'+E(r.party)+'</td><td>'+E(DMY(r.date))+'</td><td>'+E(r.entryNo||"—")+'</td>'+R.map(function(x){var m=r.mod[x[0]]||0,g=na?0:(r.gl[x[0]]||0);return '<td class="n">'+M(m)+'</td><td class="n">'+M(g)+'</td><td class="'+dfc(m-g)+'">'+M(m-g)+'</td>'}).join("")+(fmt==="excel"?"":(function(){if(na||r.st==="nodoc")return '<td>—</td>';var o=Math.abs(r.gl.other||0);RA.forEach(function(x){if(x[0]===d.main||x[0]==="vat")return;o+=Math.abs((r.mod[x[0]]||0)-(r.gl[x[0]]||0))});return '<td class="'+dfc(o)+'">'+M(o)+'</td>'})())+'<td>'+(ST[r.st]||ST.ok)[0]+'</td></tr>'}).join("");
  var tt='<tr class="tot"><td>الإجمالي</td><td></td><td></td><td></td><td></td>'+R.map(function(x){return '<td class="n">'+M(d.T.mod[x[0]])+'</td><td class="n">'+M(d.T.gl[x[0]])+'</td><td class="n">'+M(d.T.mod[x[0]]-d.T.gl[x[0]])+'</td>'}).join("")+(fmt==="excel"?"":'<td></td>')+'<td></td></tr>';
  var ex=d.extra.length?'<h2>قيود من غير مستند</h2><table><thead><tr><th>القيد</th><th>التاريخ</th><th>البيان</th><th>القيمة</th></tr></thead><tbody>'+d.extra.map(function(x){return '<tr><td>'+E(x.no)+'</td><td>'+E(DMY(x.date))+'</td><td class="dl">'+E(x.desc)+'</td><td class="n">'+M(x.amt)+'</td></tr>'}).join("")+'</tbody></table>':"";
  var html='<!DOCTYPE html><html lang="ar" dir="rtl"><head><meta charset="UTF-8"><title>'+t.t+'</title><style>'+st+'</style></head><body><h1>'+t.ic+' '+t.t+'</h1><div class="sub">'+E(co)+'</div><div class="chips">'+rchips(d).map(function(c){return '<span>'+E(c)+'</span>'}).join("")+'</div><table><thead>'+th+'</thead><tbody>'+tt+(tr||'<tr><td colspan="'+(7+R.length*3)+'">مفيش أوامر فيها فرق</td></tr>')+'</tbody></table>'+ex+'</body></html>';
  if(fmt==="excel"){igSaveXlsx(html,igSafeFileName(t.t.replace(/\s+/g,"_")+"_"+(new Date).toISOString().slice(0,10)));toast("تم تجهيز ملف Excel المنسق","ok")}else openReportPreview(html,t.t)};
try{var css=document.createElement("style");css.textContent="#rspResults tr[hidden],#rspResults [hidden],.rsp tr[hidden]{display:none!important}.rsp .rsp-st{display:inline-block;border-radius:999px;padding:2px 9px;font-size:11px;font-weight:800;white-space:nowrap}.rsp .rsp-st.ok{background:#e7f6ec;color:#0f5132}.rsp .rsp-st.bad{background:#fdecea;color:#b42318}.rsp .rsp-st.warn{background:#fff4e0;color:#8a5300}.rsp .rsp-h3{font-size:14px;color:#0f2a52;margin:16px 0 8px}.rsp .prc-t td.nm{white-space:normal}.rsp .prc-t td.rf,.rsp .prc-t td.dt,.rsp .prc-t td.n,.rsp .prc-t th{white-space:nowrap!important}.rsp .prc-t th,.rsp .prc-t td{padding-inline:8px}.rsp .prc-t td.cd small{font-weight:600;font-size:10.5px}@media(max-width:760px){.rsp .mrc-wrap .prc-t{min-width:1040px}.rsp .mrc-dwrap .prc-dt{min-width:560px}}";document.head.appendChild(css)}catch(e){}
})();
