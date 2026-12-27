/* igLoginDef — login screen defaults to company 01; users without 01 fall back to their own company. */
(function(){
"use strict";
var DEF="01";
function S(){return document.getElementById("loginCompany")}
function L(){return document.getElementById("login")}
function loggedIn(){try{return !!currentUser}catch(_){return false}}
function busy(){return !!(window._igRestoring||window.__igReloading)}
function curCo(){try{return String(CUR_CO)}catch(_){return ""}}
function visible(){var l=L();return !!l&&l.style.display!=="none"&&l.style.visibility!=="hidden"}
function hasOpt(s,v){return !!s&&[].some.call(s.options,function(o){return o.value===v})}
function apply(){
  if(loggedIn()||busy()||window.__coManual||!visible())return;
  var s=S();if(!hasOpt(s,DEF))return;
  if(s.value===DEF&&(curCo()===DEF||window.__coPend===DEF))return;
  s.value=DEF;auto=true;
  try{s.dispatchEvent(new Event("change",{bubbles:true}))}catch(_){try{coPick(DEF)}catch(__){}}
  auto=false;
}
var auto=false;
document.addEventListener("change",function(e){var t=e.target;if(t&&t.id==="loginCompany"&&!auto)window.__coManual=true},true);
var wasVis=false;
function onLogin(){var v=visible();if(v&&!wasVis){window.__coManual=false;apply()}wasVis=v}
function hook(){
  var l=L(),s=S();
  if(l)new MutationObserver(onLogin).observe(l,{attributes:true,attributeFilter:["style"]});
  if(s)new MutationObserver(function(){setTimeout(apply,0)}).observe(s,{childList:true});
  onLogin();apply();
}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",hook);else hook();
/* called by doLogin right after a good password, before the company switch */
window.igLoginCoFallback=async function(no,user){
  try{
    if(window.__coManual)return;
    var cur=curCo(),target=window.__coPend||cur;
    if(!target||target==="*")return;
    var tm=function(p){return Promise.race([p,new Promise(function(r){setTimeout(function(){r(null)},6000)})])};
    var ac=await tm(sb.rpc("company_access_check",{p_company:target}));
    if(!ac||ac.error||ac.data!==false)return;
    var uc=await tm(sb.from("user_companies").select("company_code").eq("user_no",no));
    if(!uc||uc.error||!Array.isArray(uc.data))return;
    var s=S(),list=uc.data.map(function(r){return String(r.company_code||"")}).filter(function(c){return c&&(!s||!s.options.length||hasOpt(s,c))}).sort();
    if(!list.length)return;
    var pick=list.indexOf(cur)>=0?cur:"";
    if(!pick&&user&&user.id){try{var pr=await tm(sb.from("profiles").select("default_company").eq("id",user.id).maybeSingle());var d=pr&&pr.data&&pr.data.default_company;if(d&&list.indexOf(String(d))>=0)pick=String(d)}catch(_){}}
    if(!pick)pick=list[0];
    window.__coPend=pick===cur?null:pick;
    if(hasOpt(s,pick))s.value=pick;
  }catch(_){}
};
})();
