/* igSteady (02/01/2027): كل شاشة تظهر مرة واحدة بشكلها النهائي.
   المشكلة: بعد ما الشاشة تترسم، سكريبتات تجميل متأخرة (setTimeout 30–150ms و requestAnimationFrame و MutationObserver)
   بتضيف أعمدة وتلوّن الأزرار وتحط فلاتر التاريخ، فالمستخدم بيشوف الشاشة بتتحرك وتتغير قدامه 2–3 مرات.
   الحل (من غير تغيير شكل أو وظيفة):
   1) أول ما الشاشة تتغير (صفحة أو تبويب جديد) محتوى #content بيفضل مخفي (مكانه محجوز) لحد ما خطوات التجميل تخلص،
      وخطوات التجميل القصيرة (لحد 320ms) اللي اتعملت للشاشة دي بتتنفذ فورًا بدل ما تستنى، وبعدين تظهر مرة واحدة.
      بحد أقصى 0.7 ثانية، وحركة الظهور بتاعة البرنامج (لو موجودة) بتشتغل بعد الظهور.
   2) تلوين الأزرار (igSkin) بيتعمل قبل أول رسم لأي زرار جديد في أي مكان (نوافذ وفلاتر وجداول) بدل بعد 40ms. */
(function(){
"use strict";
var W=window;if(W.__igSteady)return;W.__igSteady=1;
var ACC_MAX=1000,MAX=700,DEPTH=4,RECENT=600,BUDGET=450,ROUNDS=12;
var nST=W.setTimeout,nCT=W.clearTimeout,raf=W.requestAnimationFrame?W.requestAnimationFrame.bind(W):function(f){return nST.call(W,f,16)};/* raf هنا هو الأصلي (قبل التغليف تحت) */
var now=function(){return (W.performance&&performance.now)?performance.now():Date.now()};

/* ---------- سجل المؤقتات القصيرة ---------- */
var O=W.__igSteadyOpt||{};
var REG=new Map(),DEP=0,HOLD=false,NAVDEP=0,PEND=0,CURF=null;
function run(k){
  var r=REG.get(k);if(!r)return;REG.delete(k);
  if(r.tr){r.tr=0;PEND--}
  var pd=DEP,pf=CURF;DEP=r.dep+1;CURF=r.fn;
  try{r.fn.apply(W,r.a)}finally{DEP=pd;CURF=pf}
}
function near(r){return r.d<=ACC_MAX&&r.dep<=NAVDEP+DEPTH}
W.setTimeout=function(fn,d){
  if(typeof fn!=="function")return nST.apply(W,arguments);
  d=+d||0;
  var a=arguments.length>2?Array.prototype.slice.call(arguments,2):[];
  var r={fn:fn,a:a,d:d,t:now(),dep:DEP,tr:0,cur:0};
  /* مؤقت بيعيد جدولة نفسه (انتظار/متابعة) ما بيتحسبش */
  if(HOLD&&near(r)&&fn!==CURF){r.tr=1;PEND++}
  var k=nST.call(W,function(){run(k)},d);
  r.cur=k;REG.set(k,r);return k;
};
W.clearTimeout=function(k){
  var r=REG.get(k);
  if(r){REG.delete(k);if(r.tr){r.tr=0;PEND--}nCT.call(W,r.cur);return}
  return nCT.apply(W,arguments);
};
/* نفس الفكرة لـ requestAnimationFrame: التجميل اللي بيستنى الفريم الجاي */
var nRAF=W.requestAnimationFrame,nCAF=W.cancelAnimationFrame,RID=0,RREG=new Map();
if(nRAF&&nCAF){
  W.requestAnimationFrame=function(fn){
    if(typeof fn!=="function")return nRAF.apply(W,arguments);
    var k="r"+(++RID),r={fn:fn,dep:DEP,tr:0,cur:0,raf:1,d:0,t:now()};
    if(HOLD&&r.dep<=NAVDEP+DEPTH){r.tr=1;PEND++}
    r.cur=nRAF.call(W,function(ts){rrun(k,ts)});
    RREG.set(k,r);r.id=++RID2;RMAP.set(r.id,k);return r.id;
  };
  W.cancelAnimationFrame=function(id){
    var k=RMAP.get(id),r=k&&RREG.get(k);
    if(r){RREG.delete(k);RMAP.delete(id);if(r.tr){r.tr=0;PEND--}nCAF.call(W,r.cur);return}
    return nCAF.apply(W,arguments);
  };
}
var RID2=1000000000,RMAP=new Map(); /* أرقام بعيدة عن أرقام المتصفح */
function rrun(k,ts){
  var r=RREG.get(k);if(!r)return;RREG.delete(k);RMAP.delete(r.id);
  if(r.tr){r.tr=0;PEND--}
  var pd=DEP;DEP=r.dep+1;
  try{r.fn.call(W,ts)}finally{DEP=pd}
}

/* خطوات التجميل القصيرة اللي اتعملت للشاشة الجديدة تتنفذ حالًا (قبل أول رسم) بدل ما تستنى */
function mark(){
  var t=now();
  REG.forEach(function(r){if(!r.tr&&(t-r.t<=RECENT||t-r.t>=r.d)&&near(r)){r.tr=1;PEND++}});
  RREG.forEach(function(r){if(!r.tr&&r.dep<=NAVDEP+DEPTH){r.tr=1;PEND++}});
}
var flushT0=0,rounds=0,fq=false;
function flush(){
  fq=false;
  if(!HOLD||O.noflush)return;
  if(now()-flushT0>BUDGET||++rounds>ROUNDS)return;
  var ks=[],rs=[];REG.forEach(function(r,k){if(r.tr)ks.push(k)});RREG.forEach(function(r,k){if(r.tr)rs.push(k)});
  if(!ks.length&&!rs.length)return;
  for(var i=0;i<ks.length;i++){
    var r=REG.get(ks[i]);if(!r)continue;
    nCT.call(W,r.cur);
    try{run(ks[i])}catch(e){nST.call(W,function(){throw e},0)}
  }
  var ts=now();
  for(var j=0;j<rs.length;j++){
    var q=RREG.get(rs[j]);if(!q)continue;
    nCAF.call(W,q.cur);
    try{rrun(rs[j],ts)}catch(e){nST.call(W,function(){throw e},0)}
  }
  /* اللي اتعمل نتيجة التشغيل ده (MutationObserver) بيتنفذ في الجولة الجاية */
  if(!fq){fq=true;Promise.resolve().then(function(){return 0}).then(flush)}
}

/* ---------- إخفاء الشاشة لحد ما تكمل ---------- */
var st=document.createElement("style");st.id="igSteadyCss";
st.textContent="#content.ig-sp-hold{opacity:0!important;transition:none!important;pointer-events:none!important}"+
  "#content.ig-sp-hold *,#content.ig-sp-hold *::before,#content.ig-sp-hold *::after{animation-play-state:paused!important}"+
  /* حركات الدخول اللي بتحرّك الشاشة بعد ما تظهر: الكروت تطلع لفوق في أمر البيع، الخط تحت عنوان البوليصة، مربعات الأنظمة.
     الشاشة تظهر في مكانها النهائي على طول (نفس الشكل في الآخر) */
  ".page-saleOrder #content .card{animation:none!important}"+
  "body.page-shipments #content .page-head::after{animation:none!important}"+
  "#content .ap-wrap .ap-tile{animation:none!important}";
(document.head||document.documentElement).appendChild(st);

function key(){
  var k="";
  try{k+=typeof currentPage!=="undefined"?currentPage:""}catch(e){}
  try{k+="|"+(typeof inventoryTab!=="undefined"?inventoryTab:"")}catch(e){}
  try{k+="|"+(typeof currentTab!=="undefined"?currentTab:"")}catch(e){}
  try{k+="|"+(typeof settingsTab!=="undefined"?settingsTab:"")}catch(e){}
  try{k+="|"+(typeof glState!=="undefined"&&glState?glState.tab:"")}catch(e){}
  try{k+="|"+(typeof faTab!=="undefined"?faTab:"")}catch(e){}
  try{k+="|"+(typeof txScope!=="undefined"?txScope:"")}catch(e){}
  return k;
}
var lastKey=null,busy=null,last=0;
function hold(c){
  if(!busy){NAVDEP=DEP;HOLD=true}
  mark();flushT0=now();rounds=0;Promise.resolve().then(flush);
  if(busy)return;
  c.classList.add("ig-sp-hold");
  var b=busy={c:c,t0:now(),done:false};
  function reveal(){
    if(b.done)return;b.done=true;busy=null;HOLD=false;
    b.c.classList.remove("ig-sp-hold");
  }
  (function tick(){
    if(b.done)return;
    if(!b.c.isConnected)return reveal();
    var n=now();
    if(PEND>0){flushT0=n;rounds=0;flush()}
    /* يظهر لما كل خطوات التجميل تخلص */
    if(PEND<=0||n-b.t0>=MAX)return reveal();
    raf(tick);
  })();
  nST.call(W,reveal,MAX+500); /* أمان: لازم تظهر مهما حصل */
}
var hooked=null;
/* شاشة جديدة = تغيّر الصفحة/التبويب، أو محتوى #content نفسه اتبدّل (فتح أمر من القايمة، رجوع للقايمة، ...) */
function swapped(ms,c){
  for(var i=0;i<ms.length;i++){
    var m=ms[i];if(m.type!=="childList"||m.target!==c)continue;
    for(var j=0;j<m.addedNodes.length;j++)if(m.addedNodes[j].nodeType===1)return true;
  }
  return false;
}
var mo=new MutationObserver(function(ms){
  xadd(ms);last=now();
  var c=document.getElementById("content");if(!c)return;
  var k=key();
  if(lastKey===null){lastKey=k;return}
  if(k!==lastKey){lastKey=k;hold(c)}
  else if(swapped(ms,c))hold(c);
});
function hook(){
  var c=document.getElementById("content");
  if(!c||c===hooked)return;hooked=c;
  try{mo.disconnect()}catch(e){}
  if(O.nogate)return;mo.observe(c,{subtree:true,childList:true,attributes:true,characterData:true});
  lastKey=key();
}

/* ---------- تلوين الأزرار قبل أول رسم ---------- */
var skq=false;
/* أزرار Excel و«عرض PDF» بتاخد لونها الخاص (ذهبي/كحلي) من سكريبت التاجر قبل ما igSkin يلونها، زي الترتيب الأصلي */
var XRX=/^(?:👁 عرض PDF|(?:⬇|📊|📑) (?:تصدير |تحميل )?Excel(?: منسق)?|تصدير Excel)$/;
function xone(b){if(b.__igxT)return;var t=(b.textContent||"").replace(/\s+/g," ").trim();if(!t||b.classList.contains("tbf-xl"))return;if(t==="👁 عرض PDF"){b.classList.add("igx-bp");b.__igxT=1}else if(XRX.test(t)){b.classList.add("igx-bx");b.__igxT=1}}
function xadd(ms){try{for(var i=0;i<ms.length;i++){var a=ms[i].addedNodes;for(var j=0;j<a.length;j++){var n=a[j];if(n.nodeType!==1)continue;if(n.tagName==="BUTTON")xone(n);else if(n.firstElementChild){var bs=n.getElementsByTagName("button");for(var q=0;q<bs.length;q++)xone(bs[q])}}}}catch(e){}}
function skin(){skq=false;if(typeof W.igSkin==="function")try{W.igSkin()}catch(e){}}
var sk=new MutationObserver(function(ms){
  xadd(ms);
  if(!hooked||!hooked.isConnected)hook();
  if(skq)return;
  for(var i=0;i<ms.length;i++){
    var a=ms[i].addedNodes;
    for(var j=0;j<a.length;j++){
      var n=a[j];
      if(n.nodeType===1&&(n.tagName==="BUTTON"||(n.firstElementChild&&n.querySelector("button")))){skq=true;Promise.resolve().then(skin);return}
    }
  }
});
function start(){hook();if(!O.nosk)sk.observe(document.body,{childList:true,subtree:true})}
if(document.body)start();else document.addEventListener("DOMContentLoaded",start);
})();
