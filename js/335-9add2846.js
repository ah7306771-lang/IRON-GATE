/* ديسمبر 2026 — سلف الموظفين: «حفظ وترحيل» و«ترحيل القيد»
   1) بعد ما شاشة ترحيل حركة العهدة تتقفل بنجاح: نقرا حالة الحركة من السيرفر ونحدّث شاشة السلف فورًا،
      فالسطر يبان مترحّل وزرار «ترحيل القيد» يختفي.
   2) تحميل حركات العهد اللي كان شغال في الخلفية وقت الترحيل ما يرجّعش الحركة «غير مترحّلة» في الذاكرة.
   3) «حفظ وترحيل»: حركة العهدة الجديدة ما كانتش بتتضاف للذاكرة (custodyCache مش على window) فشاشة الترحيل ما كانتش بتفتح؛
      دلوقتي لو الحركة مش في الذاكرة بنجيبها من السيرفر ونفتح الترحيل.
   4) قبل فتح شاشة الترحيل: لو السيرفر بيقول الحركة مترحّلة بالفعل، منفتحش الشاشة تاني (منع قيد مكرر). */
(function(){
"use strict";
var DONE={},KEEP=15*60*1000,LOADS=0;
function cache(){try{return typeof custodyCache!=="undefined"&&custodyCache?custodyCache:null}catch(_){return null}}
function rowOf(id){var c=cache();if(!c||!Array.isArray(c.entries))return null;return c.entries.find(function(x){return x&&!x._ob&&String(x.id)===String(id)})||null}
function say(m,err){try{toast(m,err?true:undefined)}catch(_){}}
async function serverRow(id){var q=await sb.from("custody_entries").select("id,gl_entry_id,gl_entry_no,posted_at,posted_by").eq("id",id).maybeSingle();if(q.error)throw q.error;return q.data||null}
function merge(id,s){var r=rowOf(id);if(!r||!s)return;r.gl_entry_id=s.gl_entry_id?String(s.gl_entry_id):null;r.gl_entry_no=s.gl_entry_no||null;r.posted_at=s.posted_at||null;r.posted_by=s.posted_by||null}
function remember(id,d){if(d&&d.gl_entry_id&&d.gl_entry_no)DONE[String(id)]={gl_entry_id:String(d.gl_entry_id),gl_entry_no:String(d.gl_entry_no),posted_at:d.posted_at||null,posted_by:d.posted_by||null,t:Date.now()};else delete DONE[String(id)]}
/* تحميل بدأ قبل الترحيل ورجع بعده: نرجّع بيانات الترحيل على الحركة */
function reapply(t0){var n=0,now=Date.now();Object.keys(DONE).forEach(function(id){var d=DONE[id];if(now-d.t>KEEP){delete DONE[id];return}if(d.t<t0){delete DONE[id];return}var r=rowOf(id);if(r&&!r.gl_entry_id){r.gl_entry_id=d.gl_entry_id;r.gl_entry_no=d.gl_entry_no;if(d.posted_at)r.posted_at=d.posted_at;if(d.posted_by)r.posted_by=d.posted_by;n++}});return n}
function onAdv(){try{return typeof currentPage!=="undefined"&&currentPage==="hrAdvances"}catch(_){return false}}
function refresh(){try{if(!onAdv())return;if(document.getElementById("igAdvDirect"))return;if(document.getElementById("modalBackdrop"))return;
  var c=document.getElementById("content"),y=window.scrollY||0,cy=c?c.scrollTop:0;go("hrAdvances");
  setTimeout(function(){try{window.scrollTo(0,y);var c2=document.getElementById("content");if(c2)c2.scrollTop=cy}catch(_){}},30)}catch(_){}}
async function afterClose(id){var r=rowOf(id);if(r&&r.gl_entry_id&&r.gl_entry_no)remember(id,r);
  try{var s=await serverRow(id);if(s){merge(id,s);remember(id,s)}}catch(_){}
  refresh();setTimeout(refresh,1500)}
function watch(id,m){var t0=Date.now(),iv=setInterval(function(){if(m.isConnected&&Date.now()-t0<60*60*1000)return;clearInterval(iv);if(!m.isConnected)afterClose(id)},250)}
function hook(){var C=window.CGL;if(!C||typeof C.postOpen!=="function")return false;if(C.postOpen.__ig335)return true;
  var po=C.postOpen;
  var w=async function(id){var r0=rowOf(id);
    if(!r0||!r0.gl_entry_id){try{
      if(!r0){var f=await sb.from("custody_entries").select("*").eq("id",id).maybeSingle();var s0=f&&!f.error&&f.data;
        if(s0&&!s0.deleted_at){var c=cache();if(c&&Array.isArray(c.entries)&&!rowOf(id))c.entries.push(s0);r0=rowOf(id)}}
      else{var s=await serverRow(id);if(s)merge(id,s)}
      if(r0&&r0.gl_entry_id&&r0.gl_entry_no){remember(id,r0);say("الحركة دي مترحّلة بالفعل بقيد "+r0.gl_entry_no+" — اتحدّثت الشاشة");refresh();return}
    }catch(_){}
    if(!r0){say("حركة العهدة لسه ما ظهرتش — استنى ثواني ورحّلها من زرار «ترحيل القيد» في السطر",true);return}}
    var before=document.getElementById("modalBackdrop");var res=await po.apply(this,arguments);
    var m=document.getElementById("modalBackdrop");
    try{if(m&&m!==before&&window._cglCtx&&String(window._cglCtx.id)===String(id))watch(id,m)}catch(_){}
    return res};
  w.__ig335=1;C.postOpen=w;
  var up=C.unpost;if(typeof up==="function"&&!up.__ig335){var u=function(){DONE={};return up.apply(this,arguments)};u.__ig335=1;C.unpost=u}
  return true}
function hookLoad(){var cl=window.custodyLoad;if(typeof cl!=="function")return false;if(cl.__ig335)return true;
  var w=async function(){var t0=Date.now();LOADS++;try{return await cl.apply(this,arguments)}finally{LOADS--;try{reapply(t0)}catch(_){}}};
  w.__ig335=1;window.custodyLoad=w;try{(0,eval)("custodyLoad=window.custodyLoad")}catch(_){}return true}
var n=0;(function tick(){var a=hook(),b=hookLoad();if((!a||!b)&&++n<100)setTimeout(tick,300)})();
window.__ig335={done:function(){return DONE},refresh:refresh};
})();
