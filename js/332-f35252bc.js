/* 332: إشعارات شاشة الدخول (الإشعارات الخارجية) — مراجعة 27/12
   1) الشيكات: «كل الشيكات» = أوراق قبض + تحت التحصيل (زي كشف الشيكات)، «شيكات علينا» = كل شيك صادر لسه ما اتصرفش (زي لوحة المتابعة).
   2) قبل تسجيل الدخول: الأرقام بتتعرض من آخر نسخة اتحسبت وقت الدخول (بكل البيانات)، ومكتوب جنبها وقت آخر تحديث.
   3) الأقساط والمتأخرات دايمًا للعملاء حتى لو آخر صفحة كانت أقساط الموردين.
   4) المتأخرات بنفس حسبة شاشة «إجمالي المتأخرات» (متوسط التأخير بنفس الطريقة).
   5) آخر سعر شراء وبيع: عمود «ملاحظة السداد» بيعرض نوع السداد للأمر كله + ملاحظة الشحنة.
   6) شيل ملحوظة «أقل من 500 ج.م بيتشطب» لأن البرنامج مش بيشطب حاجة. */
/* 28/12: الإشعارات الخارجية (والشات وجرس الاعتمادات قبل الدخول) تظهر بس لو رقم المستخدم وكلمة المرور
   متسجلين على الجهاز («تذكّرني») والخانتين فيهم نفس المتسجل. لو مفيش دخول متسجل، أرقام الإشعارات بتتمسح من الجهاز. */
(function(){
"use strict";
var D=window.QS_DATA=window.QS_DATA||{};
var KEY="ig_extnotif_snap_v1"+(typeof CO_SFX!=="undefined"?CO_SFX:"");
var snap=null,saveT=0;
function loadSnap(){try{var s=JSON.parse(localStorage.getItem(KEY)||"null");return s&&s.v===1?s:null}catch(e){return null}}
var SAVED="irongate_saved_login";
function savedLogin(){try{var v=JSON.parse(localStorage.getItem(SAVED)||"null");return v&&v.no&&v.p?v:null}catch(e){return null}}
function clearSnaps(){try{for(var i=localStorage.length-1;i>=0;i--){var k=localStorage.key(i);if(k&&k.indexOf("ig_extnotif_snap_v1")===0)localStorage.removeItem(k)}}catch(e){}}
snap=savedLogin()?loadSnap():(clearSnaps(),null);
function saveSoon(){clearTimeout(saveT);saveT=setTimeout(saveNow,1500)}
function saveNow(){clearTimeout(saveT);if(!savedLogin()){clearSnaps();return}try{if(snap)localStorage.setItem(KEY,JSON.stringify(snap))}catch(e){}}
function live(){try{return !!(currentUser&&masterLoaded)}catch(e){return false}}
function ensure(){if(!snap)snap={v:1,at:""};return snap}
function stamp(){ensure().at=new Date().toISOString()}
/* حساب بصفة العملاء دايمًا */
function asCust(fn){var p;try{p=currentPage}catch(e){}var sw=p==="supInst"||p==="supOverdue";try{if(sw)currentPage="dashboard";return fn()}finally{if(sw){try{currentPage=p}catch(e){}}}}
function pad(n){return String(n).padStart(2,"0")}
function todayStr(){var d=new Date();return d.getFullYear()+"-"+pad(d.getMonth()+1)+"-"+pad(d.getDate())}
function t0(){var d=new Date();d.setHours(0,0,0,0);return d}
function dmy(v){var m=/^(\d{4})-(\d{2})-(\d{2})/.exec(String(v||""));return m?m[3]+"/"+m[2]+"/"+m[1]:v?String(v):"—"}
function daysTo(due){if(!due)return null;var dd=new Date(String(due).slice(0,10)+"T00:00:00");return isNaN(dd.getTime())?null:Math.round((dd-t0())/864e5)}
function F(n,d){try{return fmt(n,d)}catch(e){return(Number(n)||0).toLocaleString("en-US",{minimumFractionDigits:d==null?2:d,maximumFractionDigits:d==null?2:d})}}

/* ===== 1) الشيكات ===== */
var IN_OPEN=["receivable","pending","deposited"],OUT_DONE=["collected","returned","guarantee","endorsed_out"];
function chqMin(e){return{d:e.direction,c:e.direction==="out"?(e.supplier||e.customer||""):(e.customer||""),a:+e.amount||0,due:String(e.dueDate||"").slice(0,10),b:e.bankDrawn||e.bank||e.bankName||"",s:e.status||"",n:e.notes||""}}
function chqLive(){
  var E=(state.treasuryEntries||[]).filter(function(e){return e&&e.method==="bank"&&e.entryKind!=="gl"});
  return{
    inn:E.filter(function(e){return e.direction==="in"&&IN_OPEN.indexOf(String(e.status||""))>=0}).map(chqMin),
    out:E.filter(function(e){return e.direction==="out"&&OUT_DONE.indexOf(String(e.status||""))<0&&e.chqImpact!=="endorseOut"}).map(chqMin)
  }}
function byDue(a,b){return String(a.due||"9999-12-31").localeCompare(String(b.due||"9999-12-31"))}
function chqRowsIn(L){return L.slice().sort(byDue).map(function(x){var d=daysTo(x.due);
  var alert=d===null?"بدون تاريخ":d<0?"متأخر "+Math.abs(d)+" يوم":d===0?"مستحق اليوم":"باقي "+d+" يوم";
  return[x.c||"—",String(x.a),dmy(x.due),x.b||"—",x.s==="receivable"?"أ.ق":"ت.ت",alert,x.n||"—",d!==null&&d<=0?"qs-due-row":""]})}
function chqRowsOut(L){return L.slice().sort(byDue).map(function(x){var d=daysTo(x.due);
  var st=d===null?"بدون تاريخ":d<0?"متأخر "+Math.abs(d)+" يوم":d===0?"يستحق اليوم":"باقي "+d+" يوم";
  return[x.c||"—",F(x.a),dmy(x.due),x.b||"—","شيك",st,x.n||"—",d!==null&&d<=0?"qs-due-row":d!==null&&d<=7?"qs-near-row":""]})}
function chqData(){if(live()){var c=chqLive();ensure().chq=c;stamp();saveSoon();return c}
  if(snap&&snap.chq)return snap.chq;try{return chqLive()}catch(e){return{inn:[],out:[]}}}

/* ===== 2،3) الأقساط ===== */
function instMin(r){return{customer:r.customer,orderNo:r.orderNo,date:r.date,due:r.due,total:r.total,amount:r.amount,label:r.label,paid:r.paid,remaining:r.remaining}}
function instLive(){return asCust(function(){return salesInstallmentBaseRows()}).filter(function(r){return r.remaining>0.004}).map(instMin)}
function instData(){if(live()){var L=instLive();ensure().inst=L;stamp();saveSoon();return L}
  if(snap&&snap.inst)return snap.inst;try{return instLive()}catch(e){return[]}}
function instRows(){var cut=todayStr(),T=t0();
  return instData().map(function(r){var due=r.due?String(r.due).slice(0,10):"",dt=daysTo(due),late=!!due&&due<=cut;
    var days=late?Math.max(0,Math.floor((T-new Date(due+"T00:00:00"))/864e5)):0;
    return{customer:r.customer,orderNo:r.orderNo,date:r.date,due:r.due,total:r.total,amount:r.amount,label:r.label,paid:r.paid,remaining:r.remaining,
      lateRemaining:late?r.remaining:0,days:days,daysTo:dt,kind:late?"late":dt!==null&&dt>0&&dt<=7?"near":"run"}})
  .sort(function(x,y){return String(x.due||"9999").localeCompare(String(y.due||"9999"))||String(x.orderNo).localeCompare(String(y.orderNo),undefined,{numeric:true})})}

/* ===== 4) المتأخرات (نفس حسبة شاشة إجمالي المتأخرات) ===== */
function balFor(names){var bm=asCust(function(){return overdueBalanceMap()}),o={};names.forEach(function(k){try{var v=bm.get(k);if(v!=null&&isFinite(+v))o[k]=+v}catch(e){}});return o}
function overdueRows(){
  var map=new Map();
  instRows().filter(function(r){return r.kind==="late"&&r.lateRemaining>0.004}).forEach(function(r){var k=r.customer||"بدون اسم";
    var g=map.get(k)||{amount:0,days:0,n:0};g.amount+=r.remaining;g.days+=Math.max(1,+r.days||0);g.n++;map.set(k,g)});
  var bal;if(live()){bal=balFor([...map.keys()]);ensure().bal=Object.assign(ensure().bal||{},bal);stamp();saveSoon()}else bal=(snap&&snap.bal)||{};
  return[...map.entries()].sort(function(a,b){return b[1].amount-a[1].amount})
    .map(function(x){var g=x[1],b=bal[x[0]];return[x[0],F(g.amount),g.n,(g.n?g.days/g.n:0).toFixed(1),b==null?"—":F(b)]})}

/* ===== أرصدة العملاء والموردين ===== */
function partiesLive(){var compute=function(kind){var saved=Object.assign({},tbFilters[kind]);tbFilters[kind]={from:"",to:"",partyFrom:"",partyTo:"",hideZero:true,filtersOpen:true};
    try{return tbCompute(kind)}finally{tbFilters[kind]=saved}};
  var nz=function(rows){return rows.filter(function(r){return Math.abs(Number(r.closeNat)||0)>0.004}).map(function(r){return[r.name,F(r.closeNat)]})};
  return asCust(function(){return{clients:nz(compute("clientTB").rows),suppliers:nz(compute("supplierTB").rows)}})}

/* ===== 5) آخر سعر شراء وبيع ===== */
function payLabel(p){if(!p)return"—";var m=String(p.method||p.label||"").trim();if(m)return m;
  var c=p.cashPct==null?null:+p.cashPct;if(c==null||!isFinite(c))return"—";if(c>=99.995)return"نقدي";if(c<=0.005)return"آجل";return"آجل (مقدم "+(Math.round(c*100)/100)+"%)"}
function lpLive(){var groups=new Map(),SO=state.saleOrders||[];
  (state.shipments||[]).forEach(function(s){
    var so=SO.find(function(o){return String(o.id)===String(s.saleOrderId)});
    var orderNo=String(s.saleOrderNo||(so&&so.orderNo)||"").trim();if(!orderNo)return;
    var key=s.saleOrderId?"so:"+s.saleOrderId:"no:"+txOrderKey(orderNo);
    if(!groups.has(key))groups.set(key,{orderNo:orderNo,customer:String(s.customer||(so&&so.customer)||"—").trim(),date:s.date||"",weight:0,buy:0,sell:0,bp:new Set(),sp:new Set(),notes:new Set(),items:[]});
    var g=groups.get(key),sg=s.isReturn?-1:1;
    if(s.date&&(!g.date||s.date>g.date))g.date=s.date;
    var nt=String(s.notes||"").replace(/\s+/g," ").trim();if(nt)g.notes.add(nt);
    (s.items||[]).forEach(function(it){var a=supplyAmounts(s,it),bp=Number(it.buyPrice),sp=Number(it.sellPrice);
      g.weight+=sg*Math.abs(+it.actualWeight||0);g.buy+=+a.buyTotal||0;g.sell+=+a.total||0;
      if(isFinite(bp))g.bp.add(bp);if(isFinite(sp))g.sp.add(sp);g.items.push({s:s,it:it})})});
  var pl=function(set){return[...set].sort(function(a,b){return a-b}).map(function(v){return F(v,2)}).join(" / ")||"—"};
  return[...groups.values()].sort(function(a,b){return String(b.date).localeCompare(String(a.date))||String(b.orderNo).localeCompare(String(a.orderNo),undefined,{numeric:true})})
    .map(function(g){var p=null;try{p=supGroupedPaymentInfo(g.items,g.orderNo)}catch(e){}var m=payLabel(p),nts=[...g.notes].join(" / ");
      return[g.orderNo,g.customer,F(g.weight,3),pl(g.bp),pl(g.sp),F(g.buy),F(g.sell),m,g.date||"",nts?(m!=="—"?m+" — "+nts:nts):m]})}

/* ===== العهد ===== */
function custodyLive(){return(custodyCache.accounts||[]).filter(function(a){return a.is_active!==false})
  .map(function(a){return{a:a,b:custodyAccountBalance(a.id)}}).filter(function(x){return Math.abs(x.b)>0.004})
  .sort(function(x,y){return y.b-x.b}).map(function(x){return[x.a.owner_name||x.a.code||"—",custodyMoney(x.b)]})}
function custodyOk(){try{return !!(custodyCache&&custodyCache.loaded)}catch(e){return false}}

function snapGet(k,fn,empty){if(live()){try{var v=fn();ensure()[k]=v;stamp();saveSoon();return v}catch(e){return empty}}
  if(snap&&snap[k]!=null)return snap[k];try{return fn()}catch(e){return empty}}
function def(id,get){try{Object.defineProperty(D,id,{configurable:true,enumerable:true,get:function(){try{return get()}catch(e){return id==="loginPartiesBtn"?{clients:[],suppliers:[]}:[]}}})}catch(e){}}
def("loginChecksBtn",function(){return chqRowsIn(chqData().inn||[])});
def("loginChecksAgainstUsBtn",function(){return chqRowsOut(chqData().out||[])});
def("loginInstallmentsBtn",instRows);
def("loginOverdueBtn",overdueRows);
def("loginPartiesBtn",function(){return snapGet("parties",partiesLive,{clients:[],suppliers:[]})});
def("loginLastPricesBtn",function(){return snapGet("lp",lpLive,[])});
def("loginCustodyBtn",function(){
  if(live()&&custodyOk()){var v=custodyLive();ensure().custody=v;stamp();saveSoon();return v}
  if(snap&&snap.custody)return snap.custody;try{return custodyLive()}catch(e){return[]}});

/* لقطة كاملة بعد تحميل البيانات وقبل الخروج */
var lastAll=0,allT=0;
function snapAllSoon(){var w=15000-(Date.now()-lastAll);clearTimeout(allT);if(w<=0)snapAll();else allT=setTimeout(snapAll,w)}
function snapAll(){if(!live())return;lastAll=Date.now();clearTimeout(allT);try{
  var s=ensure();s.chq=chqLive();s.inst=instLive();s.bal=balFor([...new Set(s.inst.map(function(r){return r.customer}))]);
  try{s.parties=partiesLive()}catch(e){}try{s.lp=lpLive()}catch(e){}
  if(custodyOk()){try{s.custody=custodyLive()}catch(e){}}
  stamp();saveNow();
  try{window.refreshLoginNoticeBadges&&window.refreshLoginNoticeBadges()}catch(e){}
}catch(e){console.warn("extnotif snap",e)}}
window.igExtNotifSnap=snapAll;
function wrap(name,mk){try{var o=window[name];if(typeof o!=="function"||o.__igExtN)return;var w=mk(o);w.__igExtN=true;w.__orig=o;window[name]=w}catch(e){}}
wrap("loadMaster",function(o){return function(){var r=o.apply(this,arguments);
  Promise.resolve(r).then(function(){setTimeout(function(){snapAllSoon();
    if(live()&&!custodyOk()&&typeof custodyLoad==="function"){try{custodyLoad().then(snapAll,function(){})}catch(e){}}},800)},function(){});return r}});
wrap("doLogout",function(o){return function(){try{snapAll()}catch(e){}var r=o.apply(this,arguments);
  setTimeout(function(){try{window.refreshLoginNoticeBadges&&window.refreshLoginNoticeBadges()}catch(e){}},50);return r}});
document.addEventListener("visibilitychange",function(){if(document.visibilityState==="hidden"&&live())snapAll()});

/* وقت آخر تحديث في رأس التقرير قبل الدخول */
function atText(){if(!snap||!snap.at)return"";var d=new Date(snap.at);if(isNaN(d.getTime()))return"";
  return pad(d.getDate())+"/"+pad(d.getMonth()+1)+"/"+d.getFullYear()+" "+d.toLocaleTimeString("ar-EG-u-nu-latn",{hour:"numeric",minute:"2-digit"})}
function fixSub(){var el=document.getElementById("qsSub");if(!el||live())return;var t=el.textContent||"";
  if(t.indexOf("آخر تحديث للبيانات:")<0||el.__igExtSet===t)return;var a=atText();if(!a)return;
  var n=new Date(),today=pad(n.getDate())+"/"+pad(n.getMonth()+1)+"/"+n.getFullYear();
  var nt=today+" — الأرقام من آخر دخول للبرنامج: "+a;el.__igExtSet=nt;el.textContent=nt}
function hook(){var el=document.getElementById("qsSub");if(!el||el.__igExtObs)return;el.__igExtObs=1;
  try{new MutationObserver(fixSub).observe(el,{childList:true,characterData:true,subtree:true})}catch(e){}}
hook();if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",hook);

/* 6) ملحوظة الـ500 ج.م */
try{var st=document.createElement("style");st.id="igExtNotifCss";st.textContent=".si-small-note,.igx-note-os,html body #app #content .igx-note.igx-note-os,html body #app #content .si-small-note,html body #app #content .igx-note-os{display:none!important}";(document.head||document.documentElement).appendChild(st)}catch(e){}

try{window.refreshLoginNoticeBadges&&window.refreshLoginNoticeBadges()}catch(e){}

/* ملحوظة «أقل من 500 ج.م» قديمة (الحد دلوقتي صفر): تتشال من شاشتي الأقساط والمتأخرات على الكمبيوتر والموبايل */
(function(){var pend=false;function clean(){pend=false;
  document.querySelectorAll(".si-small-note,.igx-note-os").forEach(function(n){var line=n.parentElement;n.remove();
    if(line&&line.classList&&line.classList.contains("ig-os-note"))line.querySelectorAll(".ig-sep").forEach(function(x){x.remove()})})}
 try{new MutationObserver(function(){if(!pend){pend=true;requestAnimationFrame(clean)}}).observe(document.documentElement,{childList:true,subtree:true})}catch(e){}
 clean()})();

/* 28/12: شرط الدخول المتسجل */
(function(){
  try{var oi=window.extNotifIdentify;if(typeof oi==="function"&&!oi.__igSaved){
    var w=function(){var v=oi.apply(this,arguments);if(!v)return null;var sv=savedLogin();if(!sv||String(sv.no)!==String(v.no))return null;
      var p=document.getElementById("loginPass");if(!p||p.value!==sv.p)return null;return v};
    w.__igSaved=true;w.__orig=oi;window.extNotifIdentify=w}}catch(e){}
  try{var os=window.saveLogin;if(typeof os==="function"&&!os.__igSaved){
    var w2=function(){var r=os.apply(this,arguments);if(!savedLogin()){clearSnaps();snap=null}return r};
    w2.__igSaved=true;w2.__orig=os;window.saveLogin=w2}}catch(e){}
  /* بعد أول دخول على الجهاز: الأيقونات تظهر على طول من غير ما الصفحة تتحمّل تاني */
  try{var oc=window.extNotifCacheSave;if(typeof oc==="function"&&!oc.__igSaved){
    var w3=function(){var r=oc.apply(this,arguments);try{_extMemo={k:"",v:null}}catch(e){}return r};
    w3.__igSaved=true;w3.__orig=oc;window.extNotifCacheSave=w3}}catch(e){}
  try{window.extNotifSync&&window.extNotifSync()}catch(e){}
})();
})();
