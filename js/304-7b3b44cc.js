
(function(){
"use strict";
if(window.__cc21)return;window.__cc21=1;
var ICO='<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="6" height="5" rx="1"/><rect x="15" y="10" width="6" height="5" rx="1"/><rect x="15" y="17" width="6" height="5" rx="1"/><path d="M6 8v11h9M6 12.5h9"/></svg>';
var CHV='<svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M15 6l-6 6 6 6"/></svg>';
function esc(v){return String(v==null?"":v).replace(/&/g,"&amp;").replace(/"/g,"&quot;").replace(/</g,"&lt;").replace(/>/g,"&gt;")}
function norm(v){return String(v||"").replace(/[أإآ]/g,"ا").replace(/ى/g,"ي").replace(/ة/g,"ه").replace(/\s+/g," ").trim().toLowerCase()}
function cc(){return window.CGXCC||null}
/* شجرة: الأوراق النشطة + آبائها */
function build(){var C=cc();var leaves=[];try{leaves=C.rows()||[]}catch(_){}var by={},kids={},roots=[];
 function add(x){var id=String(x.id);if(by[id])return;by[id]=x;var p=x.parent_id!=null&&x.parent_id!==""?String(x.parent_id):"";var px=p?(C.byId(p)):null;if(px&&String(px.id)!==id){add(px);(kids[p]=kids[p]||[]).push(id)}else roots.push(id)}
 leaves.forEach(add);
 function cmp(a,b){return String(by[a].center_code||"").localeCompare(String(by[b].center_code||""),undefined,{numeric:true})}
 roots.sort(cmp);Object.keys(kids).forEach(function(k){kids[k].sort(cmp)});
 var leafSet={};leaves.forEach(function(x){leafSet[String(x.id)]=1});
 return {by:by,kids:kids,roots:roots,leaf:leafSet,count:leaves.length}}
function pathOf(T,id){var out=[],x=T.by[id],g=0;while(x&&x.parent_id!=null&&x.parent_id!==""&&g++<20){var p=T.by[String(x.parent_id)];if(!p)break;out.unshift(p);x=p}return out}
var S={inp:null,T:null,open:{},q:"",kb:-1};
function pop(){var p=document.getElementById("cc21Pop");if(p)return p;p=document.createElement("div");p.id="cc21Pop";p.hidden=true;p.setAttribute("role","dialog");p.setAttribute("aria-label","اختيار مركز التكلفة");
 p.innerHTML='<div class="cc21-head"><span class="cc21-ico">'+ICO+'</span><input class="cc21-q" type="search" placeholder="ابحث بالكود أو الاسم…" aria-label="بحث في مراكز التكلفة" autocomplete="off"><button type="button" class="cc21-x" aria-label="إغلاق">✕</button></div><div class="cc21-sub"><span class="cc21-cnt"></span><span class="sp"></span><button type="button" data-a="ex">فتح الكل</button><button type="button" data-a="co">إغلاق الكل</button></div><div class="cc21-list" role="tree"></div>';
 document.body.appendChild(p);
 var q=p.querySelector(".cc21-q");var tm=0;
 q.addEventListener("input",function(){clearTimeout(tm);tm=setTimeout(function(){S.q=q.value;S.kb=-1;render()},120)});
 q.addEventListener("keydown",function(e){var rows=[].slice.call(p.querySelectorAll(".cc21-row.leaf:not(.off)"));if(e.key==="ArrowDown"||e.key==="ArrowUp"){e.preventDefault();if(!rows.length)return;S.kb=Math.max(0,Math.min(rows.length-1,S.kb+(e.key==="ArrowDown"?1:-1)));rows.forEach(function(r,i){r.classList.toggle("kb",i===S.kb)});if(rows[S.kb].scrollIntoView)rows[S.kb].scrollIntoView({block:"nearest"})}else if(e.key==="Enter"){e.preventDefault();var r=rows[S.kb>=0?S.kb:(rows.length===1?0:-1)];if(r)pick(r.getAttribute("data-id"))}else if(e.key==="Escape"){e.preventDefault();close(true)}});
 p.querySelector(".cc21-x").addEventListener("click",function(){close(true)});
 p.querySelector(".cc21-sub").addEventListener("click",function(e){var b=e.target.closest("button");if(!b)return;var a=b.getAttribute("data-a");S.open={};if(a==="ex")Object.keys(S.T.kids).forEach(function(k){S.open[k]=1});render()});
 p.querySelector(".cc21-list").addEventListener("click",function(e){var t=e.target.closest(".tg");if(t){e.stopPropagation();var id=t.getAttribute("data-id");if(S.open[id])delete S.open[id];else S.open[id]=1;render();return}var r=e.target.closest(".cc21-row.leaf");if(r&&!r.classList.contains("off"))pick(r.getAttribute("data-id"));else{var g=e.target.closest(".cc21-row.grp");if(g&&!S.q){var gid=g.getAttribute("data-id");if(S.open[gid])delete S.open[gid];else S.open[gid]=1;render()}}});
 return p}
function hl(txt,q){txt=String(txt||"");if(!q)return esc(txt);var n=norm(txt),i=n.indexOf(q);if(i<0||n.length!==txt.length)return esc(txt);return esc(txt.slice(0,i))+"<mark>"+esc(txt.slice(i,i+q.length))+"</mark>"+esc(txt.slice(i+q.length))}
function render(){var p=pop(),T=S.T,list=p.querySelector(".cc21-list"),q=norm(S.q);var cur=S.inp?String(S.inp.getAttribute("data-ccid")||""):"";var html=[],shown=0;
 var vis=null;
 if(q){vis={};var hit=function(x){return norm(x.center_code).indexOf(q)>=0||norm(x.center_name).indexOf(q)>=0};
  Object.keys(T.by).forEach(function(id){var x=T.by[id];if(!hit(x))return;
   /* تطابق: الورقة نفسها، أو كل أوراق المجموعة المطابقة */
   var stack=[id];while(stack.length){var k=stack.pop();vis[k]=1;(T.kids[k]||[]).forEach(function(c){stack.push(c)})}
   pathOf(T,id).forEach(function(a){vis[String(a.id)]=1})})}
 function walk(ids,d){ids.forEach(function(id){if(vis&&!vis[id])return;var x=T.by[id],ch=T.kids[id]||[],isLeaf=!!T.leaf[id]&&!ch.length,op=q?true:!!S.open[id];
  var pad=10+d*18;
  if(isLeaf){shown++;var path=q?pathOf(T,id).map(function(a){return a.center_name||a.center_code}).join(" › "):"";
   html.push('<div class="cc21-row leaf'+(id===cur?" cur":"")+'" role="treeitem" data-id="'+esc(id)+'" style="padding-right:'+pad+'px"><span class="dot"><i></i></span><span class="cd">'+hl(x.center_code,q)+'</span><span class="nm">'+hl(x.center_name,q)+(path?"<small>"+esc(path)+"</small>":"")+"</span></div>")}
  else{html.push('<div class="cc21-row grp" role="treeitem" aria-expanded="'+op+'" data-id="'+esc(id)+'" style="padding-right:'+pad+'px"><button type="button" class="tg'+(op?" op":"")+'" data-id="'+esc(id)+'" aria-label="'+(op?"إغلاق":"فتح")+'">'+CHV+'</button><span class="cd">'+hl(x.center_code,q)+'</span><span class="nm">'+hl(x.center_name,q)+"</span></div>");
   if(op)walk(ch,d+1)}})}
 walk(T.roots,0);
 list.innerHTML=html.length?html.join(""):'<div class="cc21-empty">'+(T.count?"مفيش مركز تكلفة بالاسم ده":"مفيش مراكز تكلفة متاحة للشركة دي")+"</div>";
 p.querySelector(".cc21-cnt").textContent=q?("النتائج: "+shown):(T.count+" مركز تكلفة");
 var c=list.querySelector(".cc21-row.cur");if(c&&!q&&c.scrollIntoView)c.scrollIntoView({block:"nearest"})}
function place(){var p=pop(),i=S.inp;if(!i)return;if(window.innerWidth<=640){p.style.cssText="";return}var r=i.getBoundingClientRect(),W=Math.max(r.width,420),H=Math.min(440,window.innerHeight-24);var left=Math.max(8,Math.min(r.right-W,window.innerWidth-W-8));var top=r.bottom+4;if(top+H>window.innerHeight-8){var up=r.top-4-H;top=up>=8?up:Math.max(8,window.innerHeight-H-8)}p.style.left=left+"px";p.style.top=top+"px";p.style.width=W+"px";p.style.height=H+"px"}
function openFor(inp){var C=cc();if(!C)return;S.inp=inp;S.q="";S.kb=-1;var go=function(){S.T=build();S.open={};var cur=String(inp.getAttribute("data-ccid")||"");if(!cur){var f=C.find(inp.value);if(f)cur=String(f.id)}
  if(Object.keys(S.T.by).length<=40)Object.keys(S.T.kids).forEach(function(k){S.open[k]=1});else if(cur&&S.T.by[cur])pathOf(S.T,cur).forEach(function(a){S.open[String(a.id)]=1});
  var p=pop();p.hidden=false;var q=p.querySelector(".cc21-q");q.value="";render();place();setTimeout(function(){try{q.focus({preventScroll:true})}catch(_){q.focus()}},0)};
 var pr;try{pr=C.load()}catch(_){}if(pr&&pr.then&&!(C.rows()||[]).length){pr.then(go,go)}else go()}
function close(refocus){var p=document.getElementById("cc21Pop");if(p&&!p.hidden){p.hidden=true;if(refocus&&S.inp)try{S.inp.focus({preventScroll:true})}catch(_){}}}
function pick(id){var C=cc(),i=S.inp,x=S.T&&S.T.by[id];if(!i||!x||!S.T.leaf[id])return;var v=C.lbl(x);i.value=v;i.setAttribute("data-init",v);i.setAttribute("data-ccid",String(x.id));i.setAttribute("data-ccproj",String(x.center_name||x.center_code||""));
 close(false);try{i.dispatchEvent(new Event("input",{bubbles:true}));i.dispatchEvent(new Event("change",{bubbles:true}))}catch(_){}try{i.focus({preventScroll:true})}catch(_){}}
window.cc21Open=openFor;window.cc21Pick=pick;window.cc21Close=close;
function deco(root){var ws=(root.querySelectorAll?root:document).querySelectorAll(".cgx .d-ccwrap");for(var k=0;k<ws.length;k++){var w=ws[k];if(w.querySelector(".cc21-btn"))continue;var inp=w.querySelector("input.d-proj");if(!inp)continue;var b=document.createElement("button");b.type="button";b.className="cc21-btn";b.title="اختيار من شجرة مراكز التكلفة";b.setAttribute("aria-label","شجرة مراكز التكلفة");b.innerHTML=ICO;w.insertBefore(b,inp.nextSibling)}}
document.addEventListener("click",function(e){var t=e.target;if(!t||!t.closest)return;var b=t.closest(".cgx .d-ccwrap .cc21-btn");if(b){e.preventDefault();var inp=b.parentNode.querySelector("input.d-proj");if(inp)openFor(inp);return}
 var inp2=t.closest(".cgx input.d-proj");if(inp2){var p=document.getElementById("cc21Pop");if(!p||p.hidden||S.inp!==inp2)openFor(inp2);return}
 var p2=document.getElementById("cc21Pop");if(p2&&!p2.hidden&&!t.closest("#cc21Pop"))close(false)},true);
document.addEventListener("keydown",function(e){var t=e.target;if(t&&t.matches&&t.matches(".cgx input.d-proj")&&(e.key==="F4"||(e.altKey&&e.key==="ArrowDown"))){e.preventDefault();openFor(t)}else if(e.key==="Escape"){var p=document.getElementById("cc21Pop");if(p&&!p.hidden)close(true)}});
window.addEventListener("resize",function(){var p=document.getElementById("cc21Pop");if(p&&!p.hidden)place()});
window.addEventListener("scroll",function(e){var p=document.getElementById("cc21Pop");if(p&&!p.hidden&&!(e.target&&e.target.closest&&e.target.closest("#cc21Pop"))&&window.innerWidth>640)place()},true);
var dT=0;try{new MutationObserver(function(ms){for(var i=0;i<ms.length;i++){if(ms[i].addedNodes&&ms[i].addedNodes.length){clearTimeout(dT);dT=setTimeout(function(){deco(document)},40);break}}}).observe(document.documentElement,{childList:true,subtree:true})}catch(_){}
deco(document);
})();
