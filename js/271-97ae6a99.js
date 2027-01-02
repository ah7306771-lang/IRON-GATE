
(function(){
"use strict";
/* gz107: قيد لكل بوليصة (الترحيل الجديد بس).
   - أي أمر بيع مش مترحّل على مستوى الأمر بيترحّل بوليصة بوليصة: قيد مشتريات وقيد مبيعات لكل بوليصة بتاريخها.
   - الأوامر القديمة المترحّلة على مستوى الأمر زي ما هي.
   - البوليصة المترحّلة مقفولة للتعديل والحذف وإلغاء التسوية لحد ما يتلغى ترحيلها. */
var BP={rows:[],by:{},at:0,sig:"",busy:false,shd:null,shdAt:0};
window.igBP=BP;
var LBL={purchase:"مشتريات",sales:"مبيعات"};
function esc(v){try{return escapeHtml(String(v==null?"":v))}catch(e){return String(v==null?"":v).replace(/[&<>"']/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]})}}
function keyOf(sh){return sh.saleOrderId?"so:"+sh.saleOrderId:sh.saleOrderNo?"no:"+sh.saleOrderNo:"policy:"+sh.id}
function ordNo(sh){if(!sh)return"";if(sh.saleOrderId){var so=(state.saleOrders||[]).find(function(x){return String(x.id)===String(sh.saleOrderId)});if(so&&so.orderNo)return String(so.orderNo)}return String(sh.saleOrderNo||"")}
function polNo(sh){return String(sh&&(sh.policyNo||sh.policy_no||sh.id)||"")}
function shipById(id){return(state.shipments||[]).find(function(s){return String(s.id)===String(id)})||null}
function realMap(){return window.igOrderRealMap||{}}
/* الأمر في وضع البوليصة: مفيش ترحيل قديم على مستوى الأمر */
function billMode(no){no=String(no||"");if(!no||!window.igOrderRealMap)return false;var m=realMap();return!m[no+"|purchase"]&&!m[no+"|sales"]}
window.igBillMode=billMode;
function rowOf(id,kind){return BP.by[String(id)+"|"+kind]||null}
function billPosted(id){return!!(rowOf(id,"purchase")||rowOf(id,"sales"))}
window.igBillPosted=billPosted;
function billsOf(no){no=String(no||"");return(state.shipments||[]).filter(function(s){return!s.isReturn&&ordNo(s)===no})}
function keyForNo(no){var b=billsOf(no)[0];return b?keyOf(b):""}
function salesOnly(sh){var m="both";try{m=igShMode(sh)}catch(e){}return m==="sale"||String(sh.docKind||sh.extra&&sh.extra.docKind||"")==="sales"}
function purchaseOnly(sh){var m="both";try{m=igShMode(sh)}catch(e){}return m==="purchase"}
function billColl(sh){try{return supPostCollect("bill:"+sh.id)}catch(e){return null}}
function buyTotal(c){var t=0;if(c)c.byGroup.forEach(function(g){t+=+g.buy||0});return t}
function salesTotal(c){try{var p=supSalesPlan(c,{});return p.lines.reduce(function(a,x){return a+x.dr},0)/100}catch(e){return 0}}
function eligible(sh,kind){
  if(!sh||sh.isReturn)return false;
  var c=billColl(sh);if(!c||!c.count)return false;
  if(kind==="purchase")return!salesOnly(sh)&&Math.abs(buyTotal(c))>=.005;
  return!purchaseOnly(sh)&&Math.abs(salesTotal(c))>=.005;
}
window.igBillEligible=eligible;
/* حالة الأمر كله في وضع البوليصة */
function orderState(no){
  var bills=billsOf(no),st={purchase:{el:0,po:0},sales:{el:0,po:0},any:0};
  bills.forEach(function(sh){["purchase","sales"].forEach(function(k){var p=!!rowOf(sh.id,k);if(p)st.any++;if(eligible(sh,k)){st[k].el++;if(p)st[k].po++}else if(p){st[k].po++}})});
  return st;
}
window.igBillOrderStatus=function(no){
  try{
    if(!billMode(no))return null;var s=orderState(no);if(!s.any)return null;
    var full=function(k){return s[k].el?s[k].po>=s[k].el:true};
    return full("purchase")&&full("sales")?"posted":"partial";
  }catch(e){return null}
};
function synth(){
  var sm={},si={},nos={};
  BP.rows.forEach(function(r){if(r.order_no)nos[r.order_no]=1});
  Object.keys(nos).forEach(function(no){
    if(!billMode(no))return;
    var s=orderState(no);
    ["purchase","sales"].forEach(function(k){
      var done=s[k].el?s[k].po>=s[k].el:s[k].po>0;
      if(!done)return;
      var rs=BP.rows.filter(function(r){return r.order_no===no&&r.kind===k});
      sm[no+"|"+k]=rs.length===1?(rs[0].entry_no||"✓"):rs.length+" قيد";
      if(rs[0])si[no+"|"+k]=rs[0].entry_id;
    });
  });
  return{sm:sm,si:si};
}
function rerender(){
  try{
    if(typeof currentPage==="undefined")return;
    if(currentPage==="supply")go("supply");
    else if(currentPage==="supplyBulkPost"&&typeof renderSupplyBulk==="function")renderSupplyBulk();
  }catch(e){}
}
BP.load=async function(force){
  if(!force&&Date.now()-BP.at<2e4)return;
  BP.at=Date.now();
  var rows=await fetchAllRows("policy_postings",["shipment_id","kind"]);
  BP.rows=rows||[];var by={};BP.rows.forEach(function(r){by[String(r.shipment_id)+"|"+r.kind]=r});BP.by=by;
  var s=synth(),old=window.igBillSynthMap||{},m=window.supPostMap||(window.supPostMap={}),ids=window.supPostIds||(window.supPostIds={}),real=realMap();
  Object.keys(old).forEach(function(k){if(!s.sm[k]&&!real[k]){delete m[k];delete ids[k]}});
  Object.keys(s.sm).forEach(function(k){m[k]=s.sm[k];ids[k]=s.si[k]});
  window.igBillSynthMap=s.sm;window.igBillSynthIds=s.si;
  var sig=JSON.stringify(s.sm)+"#"+BP.rows.map(function(r){return r.shipment_id+r.kind+r.entry_id}).sort().join(",");
  if(sig!==BP.sig){var first=!BP.sig&&!BP.rows.length;BP.sig=sig;if(!first)rerender()}
};
async function shared(){if(BP.shd&&Date.now()-BP.shdAt<3e4)return BP.shd;BP.shd=await supBulkShared();BP.shdAt=Date.now();return BP.shd}
function errText(e){
  var m=String(e&&e.message||e||"");
  var T=[[/not completely settled|receipt and issue/i,"البوليصة مش متسوّية صح (الوارد والمنصرف لازم يطابقوا البوليصة: الصنف والكمية والوحدة والمخزن). اعمل «↶ إلغاء التسوية» وبعدين «⚖ تسوية»."],
    [/Source changed since preview/i,"البيانات اتغيّرت وإحنا بنرحّل. حدّث الصفحة وجرّب تاني."],
    [/is posted at order level/i,"الأمر ده مترحّل بالطريقة القديمة (قيد للأمر كله). ألغِ ترحيل الأمر الأول."],
    [/has per-bill postings/i,"الأمر ده فيه بوالص مترحّلة لوحدها. كمّل الترحيل بوليصة بوليصة."],
    [/already exists/i,"البوليصة مترحّلة بالفعل. حدّث الصفحة."],
    [/warehouse differs/i,"المخزن في الترحيل مختلف عن مخزن البوليصة."],
    [/open period missing|journal or open period/i,"مفيش فترة مالية مفتوحة لتاريخ البوليصة أو اليومية مش موجودة."],
    [/accounts incomplete|not leaves/i,"فيه حساب مش مربوط أو مش حساب نهائي (المورد / المخزن / الضريبة)."],
    [/permission/i,"لا تملك صلاحية الترحيل."],
    [/Purchase amount must be positive/i,"قيمة الشراء في البوليصة صفر."],
    [/Invalid source quantity or price/i,"في سطر في البوليصة من غير كمية أو سعر شراء."],
    [/Sales-only/i,"البوليصة دي مبيعات بس، مفيهاش قيد مشتريات."],
    [/Return bills/i,"المرتجع بيترحّل من شاشته."]];
  for(var i=0;i<T.length;i++)if(T[i][0].test(m))return T[i][1];
  return m;
}
/* ترحيل مشتريات بوليصة */
async function postPurchase(sh,shd){
  var p=supBulkPrepare("bill:"+sh.id,"purchase",shd);
  if(p.errs&&p.errs.length)throw new Error(p.errs.join("، "));
  try{await inventoryLoad()}catch(e){}
  var b=typeof window.igCheckBill==="function"?window.igCheckBill(sh):null;
  if(b&&b.probs.length)throw new Error(b.probs.join("، ")+" — اعمل «↶ إلغاء التسوية» وبعدين «⚖ تسوية» للبوليصة");
  if(b&&b.moveIds.length&&typeof window.igMoveBillMovements==="function"){await window.igMoveBillMovements(b);try{await inventoryLoad()}catch(e){}window._supInvAt=Date.now()}
  var wh=String(typeof window.igBillWh==="function"&&window.igBillWh(sh)||p.wh&&p.wh.id||"");
  var pv=await sb.rpc("ig_purchase_bill_preview",{p_shipment:String(sh.id)});if(pv.error)throw pv.error;
  if(pv.data&&pv.data.posting)return{ok:true,entryNo:pv.data.posting.entry_no||"",already:true};
  var r=await sb.rpc("ig_purchase_bill_post",{p_shipment:String(sh.id),p_warehouse:wh,p_vat:shd.ind&&shd.ind.vat_account||null,p_expected_fingerprint:pv.data&&pv.data.fingerprint});
  if(r.error)throw r.error;
  return{ok:true,entryNo:r.data&&r.data.entry_no||""};
}
/* ترحيل مبيعات بوليصة: القيد بيتعمل مسودة ويترحّل ويتسجّل للبوليصة في خطوة واحدة على السيرفر */
async function postSales(sh,shd){
  var p=supBulkPrepare("bill:"+sh.id,"sales",shd);
  if(p.errs&&p.errs.length)throw new Error(p.errs.join("، "));
  var c=p.c,ind=shd.ind||{},no=String(c.orderNo||""),pn=polNo(sh);
  var plan=supSalesPlan(c,{vat:ind.vat_account,cus:p.cus&&p.cus.accountId,pnl:ind.trading_pnl,inv:p.wh&&p.wh.accountId});
  var td=plan.lines.reduce(function(a,x){return a+x.dr},0),tc=plan.lines.reduce(function(a,x){return a+x.cr},0);
  if(td!==tc||!td)throw new Error("القيد غير متوازن: "+td/100+" / "+tc/100);
  if(plan.lines.some(function(x){return!x.acc}))throw new Error("يوجد حساب غير مربوط بأحد بنود القيد");
  var date=String(c.date||sh.date||glDate()).slice(0,10);
  var y=(shd.years||[]).find(function(v){return v.start_date<=date&&v.end_date>=date});if(!y)throw new Error("لا توجد سنة مالية مفتوحة تغطي "+date);
  var per=(shd.periods||[]).find(function(v){return v.fiscal_year_id===y.id&&v.start_date<=date&&v.end_date>=date});if(!per)throw new Error("لا توجد فترة مفتوحة تغطي "+date);
  var j=(shd.journals||[]).find(function(x){return String(x.journal_code)===SUP_POST_JOURNALS.sales});if(!j)throw new Error("يومية المبيعات غير موجودة");
  var prefix=String(parseInt(date.slice(5,7),10));
  var nextNo=async function(){var ne=await sb.from("gl_entries").select("entry_no").like("entry_no",prefix+"____").order("entry_no",{ascending:false}).limit(50);if(ne.error)throw ne.error;var seqs=(ne.data||[]).map(function(e){return String(e.entry_no||"")}).filter(function(n){return/^\d+$/.test(n)&&n.length===prefix.length+4}).map(function(n){return parseInt(n.slice(prefix.length),10)});return prefix+String((seqs.length?Math.max.apply(null,seqs):0)+1).padStart(4,"0")};
  var entryNo=await nextNo(),entry=null;
  var desc="قيد مبيعات — بوليصة "+pn+(no?" — أمر بيع "+no:"")+" — "+c.customer+" — [مستند: "+pn+"]";
  try{
    for(var attempt=0;;attempt++){try{entry=await glInsert("gl_entries",{entry_no:entryNo,journal_id:j.id,fiscal_year_id:y.id,period_id:per.id,entry_date:date,document_date:date,description:desc,status:"draft",currency_code:"EGP",exchange_rate:1,total_debit:td/100,total_credit:tc/100});break}catch(ie){if(attempt<3&&(ie.code==="23505"||/duplicate|unique/i.test(String(ie.message||"")))){entryNo=await nextNo();continue}throw ie}}
    var lr=await sb.from("gl_entry_lines").insert(plan.lines.map(function(x,i){return{entry_id:entry.id,line_no:i+1,account_id:x.acc,description:(x.k==="العميل"?"العميل: "+c.customer+" — "+x.k:x.k)+" — بوليصة "+pn,debit:x.dr/100,credit:x.cr/100}}));
    if(lr.error)throw lr.error;
    var r=await sb.rpc("ig_bill_sales_post",{p_shipment:String(sh.id),p_entry:entry.id,p_amount:td/100});
    if(r.error)throw r.error;
    return{ok:true,entryNo:entryNo};
  }catch(e){
    if(entry){try{await sb.from("gl_entry_lines").delete().eq("entry_id",entry.id);await sb.from("gl_entries").delete().eq("id",entry.id).eq("status","draft")}catch(_){}}
    throw e;
  }
}
async function postOne(sh,kind,shd){return kind==="purchase"?postPurchase(sh,shd):postSales(sh,shd)}
async function unpostOne(sh,kind){
  var row=rowOf(sh.id,kind);if(!row)return{ok:true,already:true};
  var r=await sb.rpc("ig_bill_posting_unpost",{p_shipment:String(sh.id),p_kind:kind,p_expected_entry:row.entry_id});
  if(r.error)throw r.error;if(!r.data||!r.data.ok)throw new Error("قاعدة البيانات ما أكدتش إلغاء الترحيل");
  return{ok:true,entryNo:row.entry_no};
}
async function refresh(){BP.at=0;window._supPostMapAt=0;try{await window.supEnsurePostMap(true)}catch(e){}try{if(!(window.supEnsurePostMap&&window.supEnsurePostMap.__igBP))await BP.load(true)}catch(e){}}
/* ترحيل/إلغاء نوع واحد لكل بوالص الأمر */
async function postOrderKind(no,kind){
  var bills=billsOf(no).filter(function(sh){return eligible(sh,kind)&&!rowOf(sh.id,kind)});
  if(!bills.length)return{ok:true,entryNo:"",none:true};
  var shd=await shared(),nos=[],errs=[];
  for(var i=0;i<bills.length;i++){
    try{var r=await postOne(bills[i],kind,shd);if(r.entryNo)nos.push(r.entryNo)}
    catch(e){errs.push("بوليصة "+polNo(bills[i])+": "+errText(e))}
  }
  await refresh();
  return{ok:!errs.length,entryNo:nos.join("، "),error:errs.join(" | "),count:nos.length};
}
async function unpostOrderKind(no,kind){
  var bills=billsOf(no).filter(function(sh){return!!rowOf(sh.id,kind)}),errs=[],n=0;
  for(var i=0;i<bills.length;i++){try{await unpostOne(bills[i],kind);n++}catch(e){errs.push("بوليصة "+polNo(bills[i])+": "+errText(e))}}
  await refresh();
  return{ok:!errs.length,count:n,error:errs.join(" | ")};
}
BP.postOrderKind=postOrderKind;BP.unpostOrderKind=unpostOrderKind;BP.postOne=postOne;BP.unpostOne=unpostOne;BP.errText=errText;
function hasBillRows(no,kind){return BP.rows.some(function(r){return r.order_no===String(no)&&(!kind||r.kind===kind)})}

/* شاشة قيود البوالص */
var M={key:"",no:""};
function cellHtml(sh,kind){
  var row=rowOf(sh.id,kind),id=esc(sh.id);
  if(row)return'<span class="igbp-ok">✔ '+esc(row.entry_no||"")+'</span><button type="button" class="igbp-b" data-igbp="print" data-id="'+id+'" data-k="'+kind+'" title="طباعة القيد">🖨</button><button type="button" class="igbp-b un" data-igbp="unpost" data-id="'+id+'" data-k="'+kind+'">إلغاء</button>';
  if(!eligible(sh,kind))return'<span class="igbp-na">—</span>';
  return'<span class="igbp-no">غير مرحّل</span><button type="button" class="igbp-b go" data-igbp="post" data-id="'+id+'" data-k="'+kind+'">ترحيل</button>';
}
function bodyHtml(){
  var bills=billsOf(M.no);
  var whName=function(sh){try{var id=window.igBillWh?window.igBillWh(sh):"";var w=whList().find(function(x){return String(x.id)===String(id)});return w?((w.code?w.code+" ":"")+(w.name||"")):"—"}catch(e){return"—"}};
  var tr=bills.map(function(sh){return'<tr><td><b>'+esc(polNo(sh))+'</b></td><td dir="ltr">'+esc(String(sh.date||"").slice(0,10))+'</td><td>'+esc(whName(sh))+'</td><td>'+cellHtml(sh,"purchase")+'</td><td>'+cellHtml(sh,"sales")+"</td></tr>"}).join("");
  return'<div class="igbp"><div class="igbp-note">كل بوليصة ليها قيد مشتريات وقيد مبيعات لوحدها، بتاريخ البوليصة وعلى مخزنها. البوليصة المترحّلة مقفولة للتعديل لحد ما تلغي ترحيلها.</div>'+
    '<div class="igbp-scroll"><table class="igbp-tbl"><thead><tr><th>البوليصة</th><th>التاريخ</th><th>المخزن</th><th>المشتريات</th><th>المبيعات</th></tr></thead><tbody>'+(tr||'<tr><td colspan="5">مفيش بوالص</td></tr>')+'</tbody></table></div>'+
    '<div class="igbp-acts"><button type="button" class="igbp-b go big" data-igbp="postall">ترحيل كل البوالص</button><button type="button" class="igbp-b un big" data-igbp="unpostall">إلغاء ترحيل الكل</button><span class="igbp-msg" id="igbpMsg"></span></div></div>';
}
function paint(){var b=document.querySelector("#modalBackdrop .igbp-host");if(b)b.innerHTML=bodyHtml()}
function msg(t,bad){var el=document.getElementById("igbpMsg");if(el){el.textContent=t||"";el.className="igbp-msg"+(bad?" bad":"")}}
async function act(a,id,kind){
  if(BP.busy)return;
  if(!can("supply","post"))return toast("لا تملك صلاحية الترحيل","err");
  var sh=id?shipById(id):null;
  if(a==="print"){
    var row=rowOf(id,kind);if(!row)return;
    var ids=window.supPostIds||(window.supPostIds={}),k=M.no+"|"+kind,old=ids[k];ids[k]=row.entry_id;
    try{var pr=F.print(M.no,kind);}finally{if(old===undefined)delete ids[k];else ids[k]=old}
    return pr;
  }
  if(a==="unpost"&&!await askConfirm("إلغاء ترحيل قيد "+LBL[kind]+" رقم "+(rowOf(id,kind)||{}).entry_no+" للبوليصة "+polNo(sh)+"؟\n\nالقيد هيتحذف من اليومية العامة وتقدر تعدّل البوليصة وترحّلها تاني.",{title:"إلغاء ترحيل بوليصة",ok:"نعم، ألغِ الترحيل",cancel:"رجوع",danger:true}))return;
  if(a==="unpostall"&&!await askConfirm("إلغاء ترحيل كل قيود البوالص لأمر البيع "+M.no+"؟",{title:"إلغاء ترحيل البوالص",ok:"نعم، ألغِ الترحيل",cancel:"رجوع",danger:true}))return;
  BP.busy=true;msg("جارٍ التنفيذ…");
  try{
    var res;
    if(a==="post"){var shd=await shared();res=await postOne(sh,kind,shd);await refresh();res={ok:true,text:"✓ تم ترحيل "+LBL[kind]+" البوليصة "+polNo(sh)+(res.entryNo?" بقيد "+res.entryNo:"")}}
    else if(a==="unpost"){await unpostOne(sh,kind);await refresh();res={ok:true,text:"✓ تم إلغاء ترحيل "+LBL[kind]+" البوليصة "+polNo(sh)}}
    else if(a==="postall"){var r1=await postOrderKind(M.no,"purchase"),r2=await postOrderKind(M.no,"sales");var e=[r1.error,r2.error].filter(Boolean);res={ok:!e.length,text:e.length?e.join(" | "):"✓ اترحّلت كل البوالص"}}
    else if(a==="unpostall"){var u1=await unpostOrderKind(M.no,"sales"),u2=await unpostOrderKind(M.no,"purchase");var e2=[u1.error,u2.error].filter(Boolean);res={ok:!e2.length,text:e2.length?e2.join(" | "):"✓ اتلغى ترحيل كل البوالص"}}
    paint();msg(res.text,!res.ok);toast(res.text,res.ok?"ok":"err");
  }catch(e){paint();var t=errText(e);msg(t,true);toast("تعذّر: "+t,"err")}
  finally{BP.busy=false}
}
BP.act=act;
function openBills(key){
  var c=null;try{c=supPostCollect(key)}catch(e){}
  if(!c||!c.orderNo)return toast("الأمر ده مش مربوط برقم أمر بيع","err");
  M.key=key;M.no=String(c.orderNo);
  openModal("قيود البوالص — أمر البيع "+esc(M.no),'<div class="igbp-host">'+bodyHtml()+"</div>",null);
  var bd=document.getElementById("modalBackdrop");if(!bd)return;
  var ok=bd.querySelector(".mfoot .btn:not(.ghost)");if(ok)ok.style.display="none";
  var gh=bd.querySelector(".mfoot .btn.ghost");if(gh)gh.textContent="إغلاق";
  var md=bd.querySelector(".modal");if(md)md.classList.add("igbp-modal");
  bd.addEventListener("click",function(ev){var t=ev.target&&ev.target.closest&&ev.target.closest("[data-igbp]");if(!t)return;ev.preventDefault();act(t.getAttribute("data-igbp"),t.getAttribute("data-id"),t.getAttribute("data-k"))});
  BP.load(true).then(paint).catch(function(){});
}
BP.open=openBills;

/* القفل: البوليصة المترحّلة بس هي اللي مقفولة لما بنعدّل بوليصة */
var F={};
function lockMsg(sh){return"البوليصة "+polNo(sh)+" مترحّلة (قيد لوحدها) — مفيش تعديل عليها. ألغِ ترحيلها الأول من «قيود البوالص» في بيانات حركات المخزن اليومية."}
function postedBill(id){var sh=shipById(id);return sh&&billMode(ordNo(sh))&&billPosted(id)?sh:null}
function withCtx(id,fn){
  window.__igBillCtx=String(id||"");var r;
  try{r=fn()}catch(e){window.__igBillCtx=null;throw e}
  if(r&&typeof r.then==="function")return r.then(function(v){window.__igBillCtx=null;return v},function(e){window.__igBillCtx=null;throw e});
  window.__igBillCtx=null;return r;
}
function wrap(){
  var w=window;
  if(typeof w.supOrderLocked==="function"&&!w.supOrderLocked.__igBP){
    var fo=w.supOrderLocked;F.locked=fo;
    var g1=function(no){
      var ctx=w.__igBillCtx;no=String(no||"").trim();
      if(ctx&&no&&billMode(no))return billPosted(ctx);
      if(fo.apply(this,arguments))return true;
      return!!(no&&billMode(no)&&hasBillRows(no));
    };g1.__igBP=true;w.supOrderLocked=g1;
  }
  if(typeof w.supLockCheck==="function"&&!w.supLockCheck.__igBP){
    var fl=w.supLockCheck;
    var g2=function(){var ctx=w.__igBillCtx,sh=ctx?postedBill(ctx):null;if(sh){toast(lockMsg(sh),"err");return true}return fl.apply(this,arguments)};g2.__igBP=true;w.supLockCheck=g2;
  }
  if(typeof w.saveShipment==="function"&&!w.saveShipment.__igBP){
    var fs=w.saveShipment;
    var g3=function(){var self=this,args=arguments,id=typeof editingId!=="undefined"?editingId:"";
      if(typeof viewOnly!=="undefined"&&!viewOnly&&typeof editingSrc!=="undefined"&&editingSrc==="shipments"&&id){var sh=postedBill(id);if(sh){toast(lockMsg(sh),"err");return}}
      return withCtx(id||"new",function(){return fs.apply(self,args)})};
    g3.__igBP=true;w.saveShipment=g3;
  }
  if(typeof w.delShipment==="function"&&!w.delShipment.__igBP){
    var fd=w.delShipment;
    var g4=function(id){var self=this,args=arguments,sh=postedBill(id);if(sh){toast(lockMsg(sh),"err");return}return withCtx(id,function(){return fd.apply(self,args)})};g4.__igBP=true;w.delShipment=g4;
  }
  if(typeof w.supUnsettlePolicy==="function"&&!w.supUnsettlePolicy.__igBP){
    var fu=w.supUnsettlePolicy;
    var g5=function(id){var self=this,args=arguments,sh=postedBill(id);if(sh){toast(lockMsg(sh),"err");return false}return withCtx(id,function(){return fu.apply(self,args)})};g5.__igBP=true;w.supUnsettlePolicy=g5;
  }
  /* الترحيل */
  if(typeof w.supDoPostKind==="function"&&!w.supDoPostKind.__igBP){
    var fp=w.supDoPostKind;
    var g6=async function(opts){
      var X=opts&&opts.ctx||w._supPostCtx;
      if(!X||!X.c||!billMode(X.c.orderNo))return fp.apply(this,arguments);
      if(!can("supply","post")){var m0="لا تملك صلاحية الترحيل";if(opts&&opts.silent)return{ok:false,error:m0};return toast(m0,"err")}
      var r=await postOrderKind(String(X.c.orderNo),X.kind==="sales"?"sales":"purchase");
      if(!(opts&&opts.silent)){if(r.ok){closeModal();toast("✓ تم ترحيل "+LBL[X.kind==="sales"?"sales":"purchase"]+" البوالص"+(r.entryNo?" — "+r.entryNo:""),"ok")}else toast("تعذر: "+r.error,"err")}
      return r;
    };g6.__igBP=true;w.supDoPostKind=g6;
  }
  if(typeof w.piAtomicPurchase==="function"&&!w.piAtomicPurchase.__igBP){
    var fa=w.piAtomicPurchase;
    var g7=async function(no,warehouse,vat,unpost,silent){
      if(!billMode(no))return fa.apply(this,arguments);
      if(unpost){
        if(!hasBillRows(no,"purchase"))return fa.apply(this,arguments);
        if(!silent&&!await askConfirm("إلغاء ترحيل قيود مشتريات كل بوالص أمر البيع "+no+"؟",{title:"إلغاء ترحيل المشتريات",ok:"إلغاء الترحيل",cancel:"رجوع",danger:true}))return{ok:false,error:"اتلغت العملية"};
        var u=await unpostOrderKind(String(no),"purchase");if(!silent)toast(u.ok?"✓ اتلغى ترحيل مشتريات البوالص":"تعذر: "+u.error,u.ok?"ok":"err");return u;
      }
      var r=await postOrderKind(String(no),"purchase");if(!silent)toast(r.ok?"✓ تم ترحيل مشتريات البوالص":"تعذر: "+r.error,r.ok?"ok":"err");return r;
    };g7.__igBP=true;Object.keys(fa).forEach(function(k){if(k.indexOf("__ig")===0)g7[k]=fa[k]});g7.__igBP=true;w.piAtomicPurchase=g7;
  }
  if(typeof w.igOrderUnpostAtomic==="function"&&!w.igOrderUnpostAtomic.__igBP){
    var fx=w.igOrderUnpostAtomic;
    var g8=async function(orderNo,kind){
      if(billMode(orderNo)&&hasBillRows(orderNo,kind)){var u=await unpostOrderKind(String(orderNo),kind);if(!u.ok)throw new Error(u.error);return{ok:true}}
      return fx.apply(this,arguments);
    };g8.__igBP=true;w.igOrderUnpostAtomic=g8;
  }
  if(typeof w.supPostAccounts==="function"&&!w.supPostAccounts.__igBP){
    var fpa=w.supPostAccounts;
    var g9=function(key){var c=null;try{c=supPostCollect(key)}catch(e){}if(c&&c.orderNo&&billMode(c.orderNo))return openBills(key);return fpa.apply(this,arguments)};g9.__igBP=true;w.supPostAccounts=g9;
  }
  if(typeof w.supPrintPostedEntry==="function"&&!w.supPrintPostedEntry.__igBP){
    var fpr=w.supPrintPostedEntry;F.print=fpr;
    var g10=function(orderNo){if(billMode(orderNo)&&hasBillRows(orderNo)){var k=keyForNo(orderNo);if(k)return openBills(k)}return fpr.apply(this,arguments)};g10.__igBP=true;w.supPrintPostedEntry=g10;
  }
  if(typeof w.supEnsurePostMap==="function"&&!w.supEnsurePostMap.__igBP){
    var fe=w.supEnsurePostMap;
    var g11=async function(force){var r=await fe.apply(this,arguments);try{await BP.load(force)}catch(e){}return r};g11.__igBP=true;w.supEnsurePostMap=g11;
  }
  if(typeof w.piMirrorPosting==="function"&&!w.piMirrorPosting.__igBP){
    var fm=w.piMirrorPosting;
    var g12=async function(unpost){
      var d=typeof igPurchaseDraft!=="undefined"?igPurchaseDraft:null;
      if(!d||!d._pm||!d.sourceSaleOrderNo||!billMode(d.sourceSaleOrderNo)||!d._shipment)return fm.apply(this,arguments);
      var sh=shipById(d._shipment);if(!sh)return fm.apply(this,arguments);
      if(BP.busy)return;BP.busy=true;
      try{
        if(unpost){if(!await askConfirm("إلغاء ترحيل مشتريات البوليصة "+polNo(sh)+"؟",{title:"إلغاء ترحيل",ok:"إلغاء الترحيل",cancel:"رجوع",danger:true}))return;await unpostOne(sh,"purchase");await refresh();toast("✓ اتلغى ترحيل مشتريات البوليصة "+polNo(sh),"ok")}
        else{var r=await postOne(sh,"purchase",await shared());await refresh();toast("✓ تم ترحيل مشتريات البوليصة "+polNo(sh)+(r.entryNo?" بقيد "+r.entryNo:""),"ok")}
        try{if(typeof PM!=="undefined"){PM.glReady=false;await pmLoad()}}catch(e){}
      }catch(e){toast("تعذر: "+errText(e),"err")}finally{BP.busy=false}
    };g12.__igBP=true;w.piMirrorPosting=g12;
  }
  /* إعادة المطابقة بعد تغيير أسعار الشراء: البوالص المترحّلة لوحدها بتتراجع بوليصة بوليصة */
  if(typeof w.invGlResync_==="function"&&!w.invGlResync_.__igBP){
    var fr=w.invGlResync_;
    var g13=async function(orderNos,opts){
      opts=opts||{};try{await BP.load(true)}catch(e){}
      var nos=Array.from(new Set((orderNos||[]).map(String).filter(Boolean)));
      var bn=nos.filter(function(no){return billMode(no)&&hasBillRows(no)}),rest=nos.filter(function(no){return bn.indexOf(no)<0});
      var res=rest.length?await fr.call(this,rest,opts):{checked:0,stale:[],done:[],fail:[],skipped:[]};
      if(!bn.length)return res;
      if(!can("supply","post")){res.fail.push({no:"*",kind:"",msg:"لا تملك صلاحية ترحيل التوريد"});return res}
      var shd=null;
      for(var n=0;n<bn.length;n++){
        var no=bn[n];res.checked++;var st=[];
        billsOf(no).forEach(function(sh){["purchase","sales"].forEach(function(k){var row=rowOf(sh.id,k);if(!row)return;var c=billColl(sh),exp=k==="purchase"?buyTotal(c):salesTotal(c);if(Math.abs(exp-(Number(row.amount)||0))>.05)st.push({sh:sh,k:k,row:row})})});
        if(!st.length)continue;
        res.stale.push({no:no,kinds:st.map(function(x){return x.k+":"+polNo(x.sh)})});
        if(opts.dryRun)continue;
        if(!shd)shd=await shared();
        for(var i=0;i<st.length;i++){
          var x=st[i];
          try{await unpostOne(x.sh,x.k);BP.by[String(x.sh.id)+"|"+x.k]=null}catch(e){res.fail.push({no:no,kind:x.k,msg:"بوليصة "+polNo(x.sh)+": تعذر فك الترحيل: "+errText(e)});continue}
          try{var r=await postOne(x.sh,x.k,shd);res.done.push({no:no,kind:x.k,entryNo:r.entryNo||""})}
          catch(e){res.fail.push({no:no,kind:x.k,msg:"بوليصة "+polNo(x.sh)+": اتفك الترحيل ومااترحّلتش تاني. رحّلها من «قيود البوالص». السبب: "+errText(e)})}
        }
      }
      await refresh();
      return res;
    };g13.__igBP=true;w.invGlResync_=g13;
  }
}
/* ربط فاتورة المبيعات بقيد بوليصتها */
window.igBillSalesId=function(r,no,fb){try{if(billMode(no)){var row=rowOf(r.id,"sales");return row?row.entry_id:null}}catch(e){}return fb};
var tries=0;
function arm(){try{wrap()}catch(e){}if(++tries<20)setTimeout(arm,1500)}
arm();
setTimeout(function(){BP.load(true).catch(function(){})},2500);
})();

