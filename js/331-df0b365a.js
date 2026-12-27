/* ===== تنبيه النسخة الجديدة: لو اترفعت نسخة جديدة والصفحة مفتوحة من قبلها، البرنامج يطلب تحديث الصفحة =====
   السبب: الصفحة المفتوحة بتفضل شغالة بالملفات القديمة لحد ما تتعمل لها إعادة تحميل، وتسجيل الدخول بعد انتهاء الجلسة مش بيعيد التحميل.
   الفحص: يقرا index.html من السيرفر ويقارن أسماء ملفات js/ (كل اسم فيه بصمة محتواه) بالملفات المحمّلة دلوقتي. */
(function(){
  var RE=/js\/\d{3}-[0-9a-f]{8}\.js/g;
  function cur(){var s={};[].forEach.call(document.scripts,function(x){var m=(x.getAttribute("src")||"").match(/js\/\d{3}-[0-9a-f]{8}\.js/);if(m)s[m[0]]=1});return s}
  var have=cur(),busy=false,shownSig="",lastAt=0,snoozeUntil=0;
  function sigOf(set){return Object.keys(set).sort().join("|")}
  var haveSig=sigOf(have);
  function editing(){try{var bd=document.getElementById("modalBackdrop");return !!bd}catch(_){return false}}
  function ask(sig){
    if(shownSig===sig&&Date.now()<snoozeUntil)return;
    if(editing()){return}/* مايقاطعش حد بيحفظ: الفحص الجاي يسأل */
    shownSig=sig;
    var go=function(){try{(window.__igVerReload||function(){location.reload()})()}catch(_){}};
    var msg="اترفعت نسخة جديدة من البرنامج والصفحة دي لسه شغالة بالنسخة القديمة.\nاضغط «حدّث دلوقتي» عشان التعديلات الجديدة تشتغل عندك. الصفحة هتعيد التحميل مرة واحدة.";
    if(typeof _igDialog==="function"){
      _igDialog({title:"🔄 في نسخة جديدة من البرنامج",msg:msg,ok:"🔄 حدّث دلوقتي",cancel:"لاحقًا"}).then(function(yes){if(yes)go();else snoozeUntil=Date.now()+20*60*1000});
    }else if(window.confirm(msg))go();else snoozeUntil=Date.now()+20*60*1000;
  }
  function check(force){
    if(busy)return;var now=Date.now();if(!force&&now-lastAt<60*1000)return;lastAt=now;busy=true;
    var p;try{var u=new URL("index.html",location.href);u.searchParams.set("_igv",String(now));p=fetch(u.toString(),{cache:"no-store",credentials:"same-origin"})}catch(_){busy=false;return}
    p.then(function(r){return r&&r.ok?r.text():""}).then(function(html){
      if(!html)return;var live={},m;RE.lastIndex=0;while((m=RE.exec(html)))live[m[0]]=1;
      var n=Object.keys(live).length;if(n<20)return;/* رد ناقص أو صفحة تانية: مانحكمش */
      var liveSig=sigOf(live);if(liveSig!==haveSig)ask(liveSig);
    }).catch(function(){}).then(function(){busy=false});
  }
  window.igVerCheck=check;
  document.addEventListener("visibilitychange",function(){if(document.visibilityState==="visible")check()});
  window.addEventListener("focus",function(){check()});
  setInterval(function(){if(document.visibilityState!=="hidden")check(true)},5*60*1000);
  /* بعد تسجيل الدخول (بما فيه بعد انتهاء الجلسة) */
  var oLogin=window.doLogin;if(typeof oLogin==="function"){window.doLogin=function(){var r=oLogin.apply(this,arguments);setTimeout(function(){check(true)},6000);return r}}
  setTimeout(function(){check(true)},15000);
})();
