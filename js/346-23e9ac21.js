/* igNoFlash (31/12/2026): النوافذ تفتح بشكلها النهائي من أول لحظة.
   المشكلة: فورم «إضافة تحصيل / دفعة» (وخصوصًا في التحصيل البنكي والمدفوع بنكي) كان بيترسم الأول بالشكل القديم
   (أزرار «تحصيل عميل / تسويات»، عرض ضيق، ألوان الأزرار القديمة) وبعدين سكريبتات متأخرة (setTimeout + MutationObserver)
   بتحوّله للشكل الجديد على 3–4 مراحل، فالمستخدم بيشوف الشاشة بتتغير قدامه.
   الحل (من غير تغيير أي سلوك):
   1) بعد openTxForm مباشرة بننفّذ نفس خطوات التجهيز اللي كانت بتستنى 50ms (txKindApply وباقي الخطوات) — كلها
      بتتكرر عادي بعد كده لأنها بتتعمل على نفس الحالة.
   2) أي نافذة جديدة (#modalBackdrop) بتفضل مخفية (opacity 0، مكانها محجوز) لحد ما التعديلات المتأخرة عليها تخلص
      (مفيش تغيير لمدة 70ms، وبحد أقصى 0.8 ثانية)، وبعدين تظهر مرة واحدة بشكلها النهائي. */
(function(){
"use strict";
var W=window;if(W.__igNoFlash)return;W.__igNoFlash=1;
var QUIET=70,MAX=800;

function css(){
  if(document.getElementById("igNoFlashCss"))return;
  var st=document.createElement("style");st.id="igNoFlashCss";
  /* وقت الانتظار: مخفية ومن غير حركة فتح؛ أول ما تظهر حركة الفتح العادية بتاعة البرنامج بتشتغل مرة واحدة */
  st.textContent="#modalBackdrop .modal.ig-nf-hold{opacity:0!important;transition:none!important;animation:none!important}";
  (document.head||document.documentElement).appendChild(st);
}
css();

function hold(b){
  var md=b&&b.querySelector&&b.querySelector(".modal");
  if(!md||md.__igNf)return;md.__igNf=1;
  md.classList.add("ig-nf-hold");
  var t0=Date.now(),last=t0,done=false;
  /* تحديثات أرقام بتيجي من السيرفر (رصيد البنك) أو قايمة البحث المفتوحة مش بتأخّر الظهور */
  var IGN="#tx_bankBal,#tx_bankAfter,#tx_partyBal,.ss-panel";
  var mo=new MutationObserver(function(ms){
    for(var i=0;i<ms.length;i++){var t=ms[i].target;if(t&&t.nodeType!==1)t=t.parentElement;if(t&&t.closest&&t.closest(IGN))continue;if(t===md&&ms[i].attributeName==="style")continue;last=Date.now();return}
  });
  try{mo.observe(md,{subtree:true,childList:true,attributes:true,attributeFilter:["class","style","hidden"]})}catch(e){}
  function reveal(){
    if(done)return;done=true;try{mo.disconnect()}catch(e){}
    md.classList.remove("ig-nf-hold");
  }
  (function tick(){
    if(done)return;
    if(!md.isConnected)return reveal();
    var n=Date.now();
    if(n-last>=QUIET||n-t0>=MAX){(W.requestAnimationFrame||setTimeout)(reveal);return}
    setTimeout(tick,20);
  })();
  setTimeout(reveal,MAX+400); /* أمان: لازم تظهر مهما حصل */
}

function watch(){
  new MutationObserver(function(ms){
    for(var i=0;i<ms.length;i++){
      var a=ms[i].addedNodes;
      for(var j=0;j<a.length;j++){var n=a[j];if(n&&n.nodeType===1&&n.id==="modalBackdrop")hold(n)}
    }
  }).observe(document.body,{childList:true});
}
if(document.body)watch();else document.addEventListener("DOMContentLoaded",watch);

/* 1) خطوات تجهيز فورم التحصيل/الدفعة تتنفذ قبل أول رسم */
function settleTx(){
  if(!document.querySelector("#modalBackdrop #tx_no"))return;
  var steps=["txKindApply","txToggleFields","txSetDefaultStatus","txRenderSettlementDetails","txUpdateDetailsAccess"];
  for(var i=0;i<steps.length;i++){try{var f=W[steps[i]];if(typeof f==="function")f()}catch(e){}}
  try{if(W.__txAdjScreen){var k=document.querySelector("#modalBackdrop .tx-kind"),t=document.getElementById("tx_glTargetWrap");if(k)k.style.display="none";if(t)t.style.display="none"}}catch(e){}
  try{var ps=document.getElementById("tx_party");if(ps&&typeof W.igSearchableSelect==="function")W.igSearchableSelect(ps)}catch(e){}
  try{if(typeof W.igSkin==="function")W.igSkin()}catch(e){}
}
function wrapTx(){
  var o=W.openTxForm;if(typeof o!=="function"||o.__igNf)return;
  var w=function(){var r=o.apply(this,arguments);try{settleTx()}catch(e){}return r};
  w.__igNf=1;W.openTxForm=w;
}
wrapTx();
})();
