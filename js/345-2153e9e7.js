/* igSoManualGuard (31/12/2026): manual sale-order box on policy/supply screen
   can no longer silently drop a linked sale order.
   - value matches a registered order -> same as before (link it)
   - value = this policy's own number -> refused, link kept
   - policy already linked to a registered order and value is unknown -> asks first
   - box gets a placeholder so it is clear what it is for */
(function(){
  "use strict";
  if(window.__igSoManualGuard)return;window.__igSoManualGuard=1;
  var PH="أمر يدوي";
  function k(v){try{return typeof soKey==="function"?soKey(v):String(v||"").trim()}catch(e){return String(v||"").trim()}}
  function clearBox(){var i=document.getElementById("f_soNoManual");if(i)i.value="";}
  function say(m,t){try{toast(m,t||"")}catch(e){}}
  function curDraft(){try{return typeof draft!=="undefined"?draft:null}catch(e){return null}}
  function guard(v){
    v=String(v||"").trim();if(!v)return null;
    var d=curDraft();if(!d)return null;
    var set=null;try{set=soNoSet()}catch(e){}
    var exist=set?[...set.values()].find(function(x){return k(x)===k(v)}):null;
    if(exist)return null; /* registered order: original path */
    var pol=String(d.policyNo||"").trim();
    if(pol&&k(pol)===k(v)){clearBox();say("ده رقم البوليصة نفسها، مش رقم أمر بيع. ربط الأمر "+(d.saleOrderNo||"")+" فضل زي ما هو.","err");return "stop";}
    var linked=d.saleOrderId&&String(d.saleOrderNo||"").trim();
    if(linked){
      return {ask:"البوليصة مربوطة بأمر البيع "+d.saleOrderNo+".\nلو كمّلت هيتشال الربط ده وهيتكتب رقم يدوي «"+v+"» مش متسجّل في أوامر البيع، والبوليصة مش هتترحّل غير لما ترجع تتربط بأمر.\nتكمّل؟"};
    }
    return null;
  }
  function install(){
    if(typeof window.setSoNoManual!=="function"||window.setSoNoManual.__igGuard)return !!(window.setSoNoManual&&window.setSoNoManual.__igGuard);
    var orig=window.setSoNoManual;
    var wrapped=function(v){
      var g=guard(v);
      if(g==="stop")return;
      if(g&&g.ask){
        var p=(typeof askConfirm==="function")?askConfirm(g.ask,{title:"تغيير أمر البيع المربوط",ok:"أيوه، شيل الربط",cancel:"لا، سيبه",danger:true}):Promise.resolve(window.confirm(g.ask));
        return Promise.resolve(p).then(function(ok){if(ok)return orig.call(this,v);clearBox();say("ربط أمر البيع فضل زي ما هو.","ok");});
      }
      return orig.call(this,v);
    };
    wrapped.__igGuard=1;window.setSoNoManual=wrapped;return true;
  }
  function decorate(){
    var i=document.getElementById("f_soNoManual");
    if(i&&!i.__igPh){i.__igPh=1;if(!i.placeholder)i.placeholder=PH;i.setAttribute("aria-label",PH);
      i.title="رقم أمر بيع يدوي — للأوامر اللي مش في القائمة بس. متكتبش رقم البوليصة هنا. اكتب واضغط Enter";}
  }
  if(!install()){var n=0,t=setInterval(function(){if(install()||++n>60)clearInterval(t)},250);}
  decorate();
  try{new MutationObserver(function(){decorate()}).observe(document.documentElement,{childList:true,subtree:true});}catch(e){}
})();
