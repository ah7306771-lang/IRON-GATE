
(function(){
"use strict";
/* gz106: مخزن البوليصة هو الأساس. حركات المخزن (الوارد والمنصرف) بتاعة البوليصة بتمشي ورا مخزنها:
   - لما المخزن يتغيّر في البوليصة وهي متسوّية، الحركات بتتنقل معاه في نفس الحفظ.
   - قبل ترحيل المشتريات، لو فيه حركات في مخزن غير مخزن البوليصة بتتظبط لوحدها (طالما الأمر مش مترحّل).
   - لو الأمر مترحّل، مفيش نقل: رسالة واضحة بالطريق (إلغاء الترحيل ← تغيير المخزن ← ترحيل تاني).
   - علامة «مش جاهز للترحيل» على الأوامر اللي فيها مشكلة لازم تتحل يدوي. */
var N3=function(v){return Math.round((Number(v)||0)*1e6)/1e6};
function keyOf(sh){return sh.saleOrderId?"so:"+sh.saleOrderId:sh.saleOrderNo?"no:"+sh.saleOrderNo:"policy:"+sh.id}
function whOf(id){try{return whList().find(function(w){return String(w.id)===String(id)})||null}catch(e){return null}}
function whLabel(id){var w=whOf(id);if(!w)return id?"مخزن غير معروف":"غير محدد";return((w.code?w.code+" ":"")+(w.name||"")).trim()}
function noOf(sh){return String(sh&&(sh.policyNo||sh.policy_no||sh.id)||"")}
function orderPosted(no){var m=window.supPostMap||{};no=String(no||"");return{purchase:!!m[no+"|purchase"],sales:!!m[no+"|sales"]}}
/* مخزن البوليصة الفعلي: مخزنها، ولو فاضي يبقى مخزن باقي بوالص الأمر/أمر البيع/الافتراضي (نفس قاعدة الترحيل) */
window.igBillWh=function(sh){
  if(!sh)return"";var v=sh.warehouseId||sh.warehouse_id;if(v)return String(v);
  try{return String(docWhId(supPostCollect(keyOf(sh)))||"")}catch(e){try{return String(whDefaultId()||"")}catch(_){return""}}
};
function expLines(sh){
  return(sh.items||[]).map(function(it,i){
    var d=it.diameter||it.diameterName||"",fac="";
    try{fac=itemFactory(sh,it)||""}catch(e){}
    fac=fac||it.factory||it.factoryName||"";
    var q=0;try{q=iuToBaseQty(d,Number(it.actualWeight??it.actual_weight??it.weightTon??it.weight_ton??0))}catch(e){}
    var u="";try{u=iuBaseUnitName(d)||""}catch(e){}
    return{line_no:i+1,diameter:String(d),item_type:String(it.type||it.item_type||it.itemType||it.name||""),factory:String(fac),qty:q,unit:String(u)};
  });
}
function idx(){var m=new Map;try{(inventoryRows||[]).forEach(function(r){if(r.source_type!=="policy")return;var k=String(r.source_id);var a=m.get(k);if(!a){a=[];m.set(k,a)}a.push(r)})}catch(e){}return m}
/* فحص بوليصة واحدة: الحركات اللي محتاجة تتنقل لمخزنها + أي فرق تاني لازم يتحل يدوي */
function checkBill(sh,ix){
  var W=window.igBillWh(sh),mv=(ix||idx()).get(String(sh.id))||[];
  var res={sh:sh,no:noOf(sh),W:W,moveIds:[],from:{},probs:[]};
  if(igShMode(sh)!=="both")return res;
  mv.forEach(function(m){if(String(m.warehouse_id||"")!==W){res.moveIds.push(m.id);res.from[String(m.warehouse_id||"")]=1}});
  if(!mv.length)return res; /* مش متسوّية: التسوية هتتعمل على مخزن البوليصة */
  expLines(sh).forEach(function(x){
    var own=mv.filter(function(m){return Number(m.line_no)===x.line_no});
    var rc=own.filter(function(m){return m.movement_type==="receipt"}),is=own.filter(function(m){return m.movement_type==="issue"});
    if(rc.length!==1)res.probs.push("سطر "+x.line_no+": "+(rc.length?"الوارد متكرر":"مفيش وارد"));
    if(is.length!==1)res.probs.push("سطر "+x.line_no+": "+(is.length?"المنصرف متكرر":"مفيش منصرف"));
    var d=[];own.forEach(function(m){
      if(String(m.diameter||"")!==x.diameter&&d.indexOf("الصنف")<0)d.push("الصنف");
      if(String(m.item_type||"")!==x.item_type&&d.indexOf("النوع")<0)d.push("النوع");
      if(String(m.factory||"")!==x.factory&&d.indexOf("المصنع")<0)d.push("المصنع");
      if(String(m.unit||"")!==x.unit&&d.indexOf("الوحدة")<0)d.push("الوحدة");
      if(Math.abs(Math.abs(N3(m.qty))-N3(x.qty))>.0005&&d.indexOf("الكمية")<0)d.push("الكمية");
    });
    if(d.length)res.probs.push("سطر "+x.line_no+": "+d.join(" و")+" في حركة المخزن مختلف عن البوليصة");
  });
  var lines=expLines(sh).length;
  if(mv.some(function(m){return Number(m.line_no)>lines}))res.probs.push("فيه حركات لسطور مش موجودة في البوليصة");
  return res;
}
function checkOrder(key){
  var c=null;try{c=supPostCollect(key)}catch(e){}
  if(!c)return null;
  var ix=idx(),bills=[...c.policies.values()].filter(function(sh){return!sh.isReturn});
  var out={key:key,orderNo:String(c.orderNo||""),bills:bills.map(function(sh){return checkBill(sh,ix)}),whs:[]};
  var s=new Set;out.bills.forEach(function(b){if(b.W)s.add(b.W)});out.whs=[...s];
  return out;
}
window.igOrderStockCheck=checkOrder;window.igCheckBill=checkBill;window.igMoveBillMovements=moveBill;
async function moveBill(b){
  if(!b.moveIds.length)return 0;
  var w=whOf(b.W),upd={warehouse_id:b.W};
  if(w){upd.warehouse_code=w.code!=null?String(w.code):null;upd.warehouse_name=w.name!=null?String(w.name):null}
  var done=0;
  for(var i=0;i<b.moveIds.length;i+=100){
    var r=await sb.from("inventory_movements").update(upd).in("id",b.moveIds.slice(i,i+100)).select("id");
    if(r.error)throw r.error;done+=(r.data||[]).length;
  }
  try{audit("inventory_wh_follow","نقل "+done+" حركة مخزن للبوليصة "+b.no+" من «"+Object.keys(b.from).map(whLabel).join("، ")+"» إلى «"+whLabel(b.W)+"» عشان تمشي مع مخزن البوليصة")}catch(e){}
  return done;
}
function postedMsg(no,p){
  return"أمر البيع "+no+" مترحّل ("+[p.purchase?"مشتريات":"",p.sales?"مبيعات":""].filter(Boolean).join(" و")+")، فحركات المخزن مش هتتنقل لوحدها.\n\nعشان تغيّر مخزن البوليصة: من بيانات حركات المخزن اليومية (تجميع حسب أمر البيع) اضغط «إلغاء الترحيل» للأمر، غيّر المخزن واحفظ، وبعدين رحّل تاني.";
}
/* بيتنده بعد حفظ البوليصة: لو مخزنها اتغيّر والحركات في مخزن تاني، تتنقل معاه */
window.igFollowBillWh=async function(id){
  try{
    var sh=(state.shipments||[]).find(function(v){return String(v.id)===String(id)});if(!sh)return;
    try{await inventoryLoad()}catch(e){}
    var b=checkBill(sh);if(!b.moveIds.length)return;
    var no=String(sh.saleOrderNo||""),p=orderPosted(no);
    if(p.purchase||p.sales){try{_igDialog({title:"المخزن اتغيّر والأمر مترحّل",msg:postedMsg(no,p),ok:"حسنًا",single:true})}catch(e){toast(postedMsg(no,p),"warn")}return}
    var n=await moveBill(b);
    try{await inventoryLoad()}catch(e){}
    window._supInvAt=Date.now();
    try{if(currentPage==="supply")renderSupply()}catch(e){}
    toast("✓ حركات المخزن للبوليصة "+b.no+" ("+n+" حركة) اتنقلت لمخزن «"+whLabel(b.W)+"» مع البوليصة","ok");
  }catch(e){toast("البوليصة اتحفظت، بس تعذّر نقل حركات المخزن لمخزنها الجديد: "+(e&&e.message||e),"err")}
};
/* تعديل في البوليصة المتسوّية: المخزن بس اللي اتغيّر؟ */
window.igWhOnlyChange=function(id){
  try{
    var sh=(state.shipments||[]).find(function(v){return String(v.id)===String(id)});
    if(!sh||typeof draft==="undefined"||!draft)return false;
    var used=typeof rowUsed==="function"?rowUsed:function(){return true};
    var N=function(v){return v===""||v==null?0:Number.isFinite(+v)?Math.round(+v*1e6)/1e6:String(v)};
    var row=function(it){return[String(it.diameter||""),String(it.type||""),String(it.factory||""),N(it.supplyQty),N(it.actualWeight),N(it.buyPrice)]};
    if(JSON.stringify((draft.items||[]).filter(used).map(row))!==JSON.stringify((sh.items||[]).map(row)))return false;
    if(String(draft.date||"").slice(0,10)!==String(sh.date||"").slice(0,10))return false;
    if(String(draft.supplier||"").trim()!==String(sh.supplier||"").trim())return false;
    if(String(draft.customer||"").trim()!==String(sh.customer||"").trim())return false;
    if(String(draft.saleOrderNo||"").trim()!==String(sh.saleOrderNo||"").trim())return false;
    return!!draft.warehouseId&&String(draft.warehouseId)!==String(sh.warehouseId||"");
  }catch(e){return false}
};
/* بعد إلغاء التسوية والحفظ: نسوّي تاني لوحدنا بعد ما المزامنة تخلص */
window.igAutoResettle=function(id){
  var t0=Date.now();
  (function wait(){
    var busy=false;try{busy=(typeof syncBusy!=="undefined"&&syncBusy)||(typeof docsChanged==="function"&&docsChanged())}catch(e){}
    if(busy&&Date.now()-t0<20000){setTimeout(wait,600);return}
    var sh=(state.shipments||[]).find(function(v){return String(v.id)===String(id)});
    if(!sh)return;
    if(busy){toast("اتحفظت البوليصة "+noOf(sh)+" — المزامنة لسه شغالة، اضغط «⚖ تسوية» بعد ما تخلص","warn");return}
    try{supSettleRun([String(sh.id)],[sh])}catch(e){toast("اضغط «⚖ تسوية» للبوليصة "+noOf(sh)+" عشان المخزن يتحدّث","warn")}
  })();
};
/* قبل ترحيل المشتريات: الحركات تمشي مع مخزن البوليصة، والترحيل على مخزن البوالص */
function keyForNo(no){var sh=(state.shipments||[]).find(function(s){return!s.isReturn&&String(s.saleOrderNo||"")===String(no)});return sh?keyOf(sh):""}
async function prePost(no){
  try{await inventoryLoad()}catch(e){}
  var key=keyForNo(no);if(!key)return{ok:true};
  var c=checkOrder(key);if(!c)return{ok:true};
  if(c.whs.length>1)return{ok:false,error:"بوالص أمر البيع "+no+" على أكتر من مخزن ("+c.whs.map(whLabel).join("، ")+"). الترحيل الحالي قيد واحد للأمر على مخزن واحد، فوحّد مخزن البوالص أو رحّل كل بوليصة لوحدها لما الخاصية دي تتعمل."};
  var probs=[];c.bills.forEach(function(b){b.probs.forEach(function(p){probs.push("بوليصة "+b.no+" — "+p)})});
  if(probs.length)return{ok:false,error:"الأمر "+no+" مش جاهز للترحيل:\n"+probs.join("\n")+"\n\nالحل: من بيانات حركات المخزن اليومية افتح الأمر، اضغط «↶ إلغاء التسوية» للبوليصة دي وبعدين «⚖ تسوية»."};
  var mv=c.bills.filter(function(b){return b.moveIds.length});
  if(!mv.length)return{ok:true,wh:c.whs[0]||""};
  var p=orderPosted(no);
  if(p.sales)return{ok:false,error:postedMsg(no,p)};
  var n=0;for(var i=0;i<mv.length;i++)n+=await moveBill(mv[i]);
  try{await inventoryLoad()}catch(e){}
  window._supInvAt=Date.now();
  toast("✓ ظبطنا "+n+" حركة مخزن على مخزن البوليصة «"+whLabel(c.whs[0])+"» قبل الترحيل","ok");
  return{ok:true,wh:c.whs[0]||""};
}
function wrapPost(){
  var f=window.piAtomicPurchase;if(typeof f!=="function"||f.__igWhFollow)return;
  var g=async function(no,warehouse,vat,unpost,silent){
    if(unpost)return f.apply(this,arguments);
    var pc;try{pc=await prePost(String(no))}catch(e){pc={ok:false,error:"تعذّر تجهيز حركات المخزن قبل الترحيل: "+(e&&e.message||e)}}
    if(!pc.ok){if(!silent){try{_igDialog({title:"الأمر "+no+" مش جاهز للترحيل",msg:pc.error,ok:"حسنًا",single:true})}catch(e){}}return{ok:false,error:pc.error}}
    var args=Array.prototype.slice.call(arguments);if(pc.wh)args[1]=pc.wh;
    return f.apply(this,args);
  };
  g.__igWhFollow=true;window.piAtomicPurchase=g;
}
/* علامة «مش جاهز للترحيل» */
var CSS_DONE=false;
function badge(){
  try{
    var rows=document.querySelectorAll("#content .supply-page .sup-grouped-wrap tbody tr td.sup-ord-td");if(!rows.length)return;
    var ix=idx();
    rows.forEach(function(td){
      var tr=td.parentElement;if(!tr)return;
      var old=tr.querySelector(".ig-nr-badge");if(old)old.remove();
      var oc=td.getAttribute("onclick")||"",m=oc.match(/supToggleDet\('([^']*)'\)/);if(!m)return;
      var key=m[1].replace(/&#39;/g,"'").replace(/&quot;/g,'"').replace(/&amp;/g,"&");
      var c=null;try{c=supPostCollect(key)}catch(e){}if(!c||!c.orderNo)return;
      var p=orderPosted(c.orderNo);if(p.purchase&&p.sales)return;
      var why=[];var whs=new Set;
      [...c.policies.values()].forEach(function(sh){if(sh.isReturn)return;var b=checkBill(sh,ix);if(b.W)whs.add(b.W);b.probs.forEach(function(x){why.push("بوليصة "+b.no+" — "+x)});if(b.moveIds.length&&(p.purchase||p.sales))why.push("بوليصة "+b.no+" — الحركات في مخزن غير مخزنها والأمر مترحّل")});
      if(whs.size>1&&!(window.igBillMode&&window.igBillMode(c.orderNo)))why.push("البوالص على أكتر من مخزن");
      if(!why.length)return;
      var pill=tr.querySelector(".sup-post-pill"),host=pill?pill.parentElement:td;
      var s=document.createElement("span");s.className="ig-nr-badge";s.textContent="مش جاهز للترحيل";s.title=why.join("\n");
      host.appendChild(s);
    });
  }catch(e){}
}
function wrapRender(){
  var f=window.renderSupply;if(typeof f!=="function"||f.__igNr)return;
  var g=function(){var r=f.apply(this,arguments);try{requestAnimationFrame(badge)}catch(e){}return r};
  g.__igNr=true;Object.keys(f).forEach(function(k){if(k.indexOf("__ig")===0)g[k]=f[k]});window.renderSupply=g;
}
function arm(){wrapPost();wrapRender()}
arm();setTimeout(arm,1500);
})();
