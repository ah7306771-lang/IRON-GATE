/* التواريخ يوم/شهر/سنة في كل البرنامج (20/12/2026)
   1) خانات التاريخ: الخانة نفسها بتفضل تاريخ عادي (القيمة اللي بتتحفظ زي ما هي yyyy-mm-dd)، بس اللي بيظهر يوم/شهر/سنة.
   2) أي تاريخ مكتوب yyyy-mm-dd في الشاشات والنوافذ والطباعة بيظهر يوم/شهر/سنة.
   للإيقاف: localStorage.igDmy="0" وتحديث الصفحة. */
(function(){"use strict";if(window.__igDmy)return;window.__igDmy=true;
var OFF=false,FORCE=false;try{OFF=localStorage.getItem("igDmy")==="0";FORCE=localStorage.getItem("igDmy")==="1"}catch(e){}if(OFF)return;
var UA=navigator.userAgent||"";var CR=FORCE||(!!window.chrome&&/(Chrome|Chromium|Edg)\//.test(UA)&&!/CriOS|FxiOS|EdgiOS/.test(UA));
var T={"date":1,"datetime-local":1};
function txt(el){var v="";try{v=VD.get.call(el)}catch(e){v=el.getAttribute("value")||""}var m=/^(\d{4})-(\d{2})-(\d{2})(?:T(\d{2}):(\d{2}))?/.exec(String(v||""));if(!m)return"";return m[3]+"/"+m[2]+"/"+m[1]+(m[4]?" "+m[4]+":"+m[5]:"")}
function upd(el){if(!el||!el.__igDmyOn)return;if(el.__igT&&T[el.type]){tShow(el);return}if(!T[el.type]){el.__igDmyOn=false;el.classList.remove("ig-dmy","ig-dmy-empty","ig-dmy-rel","ig-dmy-ltr");el.style.removeProperty("--igd-r");el.style.removeProperty("--igd-l");el.removeAttribute("data-dmy");return}var t=txt(el);var ph=el.type==="datetime-local"?"يوم/شهر/سنة --:--":"يوم/شهر/سنة";if(el.getAttribute("data-dmy")!==(t||ph))el.setAttribute("data-dmy",t||ph);var e=!t;if(el.classList.contains("ig-dmy-empty")!==e)el.classList.toggle("ig-dmy-empty",e)}
function geo(el){try{var cs=getComputedStyle(el);if(cs.position==="static")el.classList.add("ig-dmy-rel");var ltr=cs.direction!=="rtl";el.classList.toggle("ig-dmy-ltr",ltr);var pl=parseFloat(cs.paddingLeft)||0,pr=parseFloat(cs.paddingRight)||0,ic=26;el.style.setProperty("--igd-r",(ltr?pr+ic:pr+1)+"px");el.style.setProperty("--igd-l",(ltr?pl+1:pl+ic)+"px")}catch(e){}}
function en(el){if(!CR||!el||el.tagName!=="INPUT"||!T[el.type])return;if(!el.__igDmyOn){el.__igDmyOn=true;el.classList.add("ig-dmy");geo(el)}upd(el)}
function scan(root){if(!root)return;if(root.nodeType!==1&&root.nodeType!==9&&root.nodeType!==11)return;if(root.tagName==="INPUT"){en(root);return}if(!root.querySelectorAll)return;var l=root.querySelectorAll('input[type="date"],input[type="datetime-local"]');for(var i=0;i<l.length;i++)en(l[i])}
var P=HTMLInputElement.prototype,VD=Object.getOwnPropertyDescriptor(P,"value");
function hook(k){var d=Object.getOwnPropertyDescriptor(P,k);if(!d||!d.set||!d.configurable)return;Object.defineProperty(P,k,{configurable:true,enumerable:d.enumerable,get:function(){return d.get.call(this)},set:function(v){d.set.call(this,v);if(this.__igDmyOn)upd(this)}})}
try{hook("value");hook("valueAsDate");hook("valueAsNumber")}catch(e){}
function ev(e){var t=e.target;if(t&&t.__igDmyOn)upd(t)}
document.addEventListener("input",ev,true);document.addEventListener("change",ev,true);
document.addEventListener("reset",function(e){setTimeout(function(){scan(e.target)},0)},true);
/* كتابة التاريخ باليد (نسخة 17): اضغط على الخانة واكتب يوم/شهر/سنة بالترتيب، الشرطة / بتتحط لوحدها.
   الأيقونة (أو دبل كليك، أو مسافة، أو Alt+↓) بتفتح التقويم. ↑/↓ يوم قدام/ورا. Esc يلغي الكتابة.
   على الموبايل اللمس بيفتح التقويم زي الأول. */
var LPT="";document.addEventListener("pointerdown",function(e){LPT=e.pointerType||""},true);
function pick(t){try{t.showPicker&&t.showPicker()}catch(_){}}
function ok2(t){return t&&t.__igDmyOn&&!t.disabled&&!t.readOnly}
document.addEventListener("click",function(e){var t=e.target;if(!ok2(t))return;if(LPT==="touch"||LPT==="pen")pick(t)},true);
document.addEventListener("dblclick",function(e){var t=e.target;if(ok2(t))pick(t)},true);
var AD={"٠":0,"١":1,"٢":2,"٣":3,"٤":4,"٥":5,"٦":6,"٧":7,"٨":8,"٩":9,"۰":0,"۱":1,"۲":2,"۳":3,"۴":4,"۵":5,"۶":6,"۷":7,"۸":8,"۹":9};
function pad(n){n=+n;return(n<10?"0":"")+n}
function dig(e){var k=e.key;if(/^[0-9]$/.test(k))return k;if(AD[k]!=null)return String(AD[k]);var m=/^(?:Digit|Numpad)([0-9])$/.exec(e.code||"");return m&&!e.shiftKey?m[1]:null}
function LN(el){return el.type==="datetime-local"?[2,2,4,2,2]:[2,2,4]}
var JMP=[3,1,9,2,5];
function tShow(el){var t=el.__igT;if(!t)return;var L=LN(el),f=function(i){return(t.v[i]+"________").slice(0,L[i])};var x=f(0)+"/"+f(1)+"/"+f(2)+(L.length>3?" "+f(3)+":"+f(4):"");if(el.getAttribute("data-dmy")!==x)el.setAttribute("data-dmy",x);el.classList.add("ig-dmy-typing");el.classList.remove("ig-dmy-empty")}
function tEnd(el){el.__igT=null;el.classList.remove("ig-dmy-typing");upd(el)}
function setV(el,v){var old="";try{old=VD.get.call(el)}catch(e){}if(v===old)return;el.value=v;try{el.dispatchEvent(new Event("input",{bubbles:true}));el.dispatchEvent(new Event("change",{bubbles:true}))}catch(e){}}
function bad(el){el.classList.add("ig-dmy-bad");setTimeout(function(){el.classList.remove("ig-dmy-bad")},1200)}
function valid(y,m,d){var dt=new Date(Date.UTC(+y,+m-1,+d));return +y>=1900&&+y<=2200&&dt.getUTCFullYear()===+y&&dt.getUTCMonth()===+m-1&&dt.getUTCDate()===+d}
function tCommit(el){var t=el.__igT;if(!t)return true;var v=t.v,L=LN(el);
  if(!v.join("")){tEnd(el);if(!el.required)setV(el,"");return true}
  var cur="";try{cur=VD.get.call(el)||""}catch(e){}var now=new Date();
  var d=v[0],m=v[1],y=v[2];
  if(!d){bad(el);tEnd(el);return false}
  if(!m)m=/^\d{4}-\d{2}/.test(cur)?cur.slice(5,7):pad(now.getMonth()+1);
  if(!y)y=/^\d{4}/.test(cur)?cur.slice(0,4):String(now.getFullYear());else if(y.length===2)y="20"+y;else if(y.length!==4){bad(el);tEnd(el);return false}
  d=pad(d);m=pad(m);if(!valid(y,m,d)){bad(el);tEnd(el);return false}
  var out=y+"-"+m+"-"+d;
  if(L.length>3){var ct=/T(\d{2}):(\d{2})/.exec(cur)||[0,"00","00"];var h=v[3]?pad(v[3]):ct[1],mi=v[4]?pad(v[4]):ct[2];if(+h>23||+mi>59){bad(el);tEnd(el);return false}out+="T"+h+":"+mi}
  tEnd(el);setV(el,out);return true}
function tDigit(el,c){var t=el.__igT||(el.__igT={v:["","","","",""],s:0});var L=LN(el),i=t.s;
  if(i>=L.length){t.v=["","","","",""];t.s=i=0}
  t.v[i]+=c;if(t.v[i].length>=L[i]||(t.v[i].length===1&&L[i]===2&&+c>JMP[i])){t.v[i]=L[i]===2?pad(t.v[i]):t.v[i];t.s=i+1}
  tShow(el);if(t.s>=L.length)tCommit(el)}
function tSep(el){var t=el.__igT;if(!t)return;var i=t.s,L=LN(el);if(i<L.length&&t.v[i]&&L[i]===2){t.v[i]=pad(t.v[i]);t.s=i+1}tShow(el)}
function tBack(el){var t=el.__igT;if(!t){el.__igT={v:["","","","",""],s:0};tShow(el);return}
  var i=Math.min(t.s,LN(el).length-1);if(t.s>i||!t.v[i]){if(!t.v[i]&&i>0)i--;}t.s=i;t.v[i]=t.v[i].slice(0,-1);tShow(el)}
function step(el,n){if(el.type!=="date")return;var v="";try{v=VD.get.call(el)}catch(e){}var b=/^\d{4}-\d{2}-\d{2}$/.test(v)?new Date(Date.UTC(+v.slice(0,4),+v.slice(5,7)-1,+v.slice(8,10))):(function(){var x=new Date;return new Date(Date.UTC(x.getFullYear(),x.getMonth(),x.getDate()))})();b.setUTCDate(b.getUTCDate()+n);setV(el,b.getUTCFullYear()+"-"+pad(b.getUTCMonth()+1)+"-"+pad(b.getUTCDate()))}
document.addEventListener("keydown",function(e){var el=e.target;if(!ok2(el)||!T[el.type])return;
  if(e.ctrlKey||e.metaKey)return;
  if(e.altKey){if(e.key==="ArrowDown"){e.preventDefault();pick(el)}return}
  var k=e.key,c=dig(e);
  if(c!=null){e.preventDefault();tDigit(el,c);return}
  if(k==="/"||k==="-"||k==="."||k===":"||/^(Slash|NumpadDivide|Period|NumpadDecimal|Minus|NumpadSubtract)$/.test(e.code||"")){e.preventDefault();tSep(el);return}
  if(k==="Backspace"||k==="Delete"){e.preventDefault();tBack(el);return}
  if(k==="Enter"){if(el.__igT){e.preventDefault();tCommit(el)}return}
  if(k==="Escape"){if(el.__igT){e.preventDefault();e.stopPropagation();tEnd(el)}return}
  if(k==="Tab"){if(el.__igT)tCommit(el);return}
  if(k==="ArrowUp"||k==="ArrowDown"){e.preventDefault();if(el.__igT)tCommit(el);step(el,k==="ArrowUp"?1:-1);return}
  if(k==="ArrowLeft"||k==="ArrowRight"||k==="Home"||k==="End"){e.preventDefault();return}
  if(k===" "||k==="F4"){e.preventDefault();pick(el);return}
  if(k&&k.length===1)e.preventDefault()},true);
document.addEventListener("focusout",function(e){var el=e.target;if(el&&el.__igT)tCommit(el)},true);
document.addEventListener("paste",function(e){var el=e.target;if(!ok2(el)||!T[el.type])return;var s="";try{s=(e.clipboardData||window.clipboardData).getData("text")||""}catch(_){}
  s=String(s).trim().replace(/[٠-٩۰-۹]/g,function(x){return AD[x]});var a=/^(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{2}|\d{4})(?:\s+(\d{1,2}):(\d{2}))?$/.exec(s),b=/^(\d{4})-(\d{2})-(\d{2})(?:[T\s](\d{2}):(\d{2}))?/.exec(s);
  if(!a&&!b)return;e.preventDefault();var v=a?[a[1],a[2],a[3],a[4]||"",a[5]||""]:[b[3],b[2],b[1],b[4]||"",b[5]||""];el.__igT={v:v,s:9};tCommit(el)},true);
/* نصوص التواريخ yyyy-mm-dd → يوم/شهر/سنة */
var ANY=/(?<![\d\-\/])\d{4}-\d{2}-\d{2}(?![\d:T\-\/])/;var SKIP={SCRIPT:1,STYLE:1,TEXTAREA:1,SELECT:1,OPTION:1,INPUT:1,CODE:1,PRE:1,NOSCRIPT:1};
function conv(v){return String(v).replace(/(?<![\d\-\/])(\d{4})-(\d{2})-(\d{2})(?![\d:T\-\/])/g,function(m,y,mo,d){if(+mo<1||+mo>12||+d<1||+d>31)return m;return d+"/"+mo+"/"+y})}
function okText(n){var p=n.parentNode;if(!p||SKIP[p.nodeName]||p.isContentEditable)return false;if(p.closest&&p.closest("[data-keep-iso],svg"))return false;return ANY.test(String(n.nodeValue||""))}
function fixText(root){if(!root)return;if(root.nodeType===3){if(okText(root)){var v=root.nodeValue,r=conv(v);if(r!==v)root.nodeValue=r}return}if(root.nodeType!==1&&root.nodeType!==11)return;if(SKIP[root.nodeName])return;var w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT,{acceptNode:function(n){return okText(n)?NodeFilter.FILTER_ACCEPT:NodeFilter.FILTER_SKIP}});var L=[],n;while(n=w.nextNode())L.push(n);for(var i=0;i<L.length;i++){var v=L[i].nodeValue,r=conv(v);if(r!==v)L[i].nodeValue=r}}
window.igDmyText=conv;
var Q=[],raf=0;function flush(){raf=0;var q=Q;Q=[];for(var i=0;i<q.length;i++){var x=q[i];if(!x.isConnected)continue;try{scan(x)}catch(e){}try{fixText(x)}catch(e){}}}
function push(x){Q.push(x);if(!raf)raf=(window.requestAnimationFrame||setTimeout)(flush)}
function start(){var b=document.body;if(!b||b.__igDmyObs)return;b.__igDmyObs=true;try{new MutationObserver(function(ms){for(var i=0;i<ms.length;i++){var m=ms[i];if(m.type==="childList"){for(var j=0;j<m.addedNodes.length;j++)push(m.addedNodes[j])}else if(m.type==="characterData"){push(m.target)}else if(m.type==="attributes"&&m.target.tagName==="INPUT"){if(m.attributeName==="type"){if(T[m.target.type])en(m.target);else upd(m.target)}else upd(m.target)}}}).observe(b,{childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:["type","value"]})}catch(e){}push(b)}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",start);else start();setTimeout(start,1200);
/* الطباعة والـ PDF: أي تاريخ yyyy-mm-dd في التقرير بيطلع يوم/شهر/سنة */
function wrapPrev(){var o=window.openReportPreview;if(typeof o!=="function"||o.__igDmy)return;var f=function(html){var a=[].slice.call(arguments);if(typeof a[0]==="string"){try{a[0]=a[0].replace(/(<style[\s\S]*?<\/style>|<script[\s\S]*?<\/script>|<[^>]*>)|([^<]+)/gi,function(m,tag,t){return tag?tag:conv(t)})}catch(e){}}return o.apply(this,a)};for(var k in o)try{f[k]=o[k]}catch(e){}f.__igDmy=true;window.openReportPreview=f;try{openReportPreview=f}catch(e){}}
wrapPrev();setTimeout(wrapPrev,1500);setTimeout(wrapPrev,5000);
})();