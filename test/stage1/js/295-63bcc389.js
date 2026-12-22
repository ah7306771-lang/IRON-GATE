
(function(){
  if(window.__igWaAuto)return;window.__igWaAuto=1;
  var FN="/functions/v1/wa-send";
  function esc(t){return String(t==null?"":t).replace(/[&<>"']/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]})}
  function co(){try{return String(typeof CUR_CO!=="undefined"&&CUR_CO?CUR_CO:(localStorage.getItem("ig_company")||"01"))}catch(e){return"01"}}
  function t(m,ty){try{toast(m,ty||"")}catch(e){}}
  function sbUrl(){try{return SB_URL}catch(e){return""}}
  function sbKey(){try{return SB_KEY}catch(e){return""}}
  function recips(){try{return typeof window.igWaGetRecips==="function"?window.igWaGetRecips():[]}catch(e){return[]}}
  function adm(){try{return typeof isAdmin==="function"&&isAdmin()}catch(e){return false}}
  async function token(){try{if(typeof sb==="undefined"||!sb.auth)return"";var r=await sb.auth.getSession();return r&&r.data&&r.data.session&&r.data.session.access_token||""}catch(e){return""}}
  async function call(body,useLogin){
    var h={"Content-Type":"application/json",apikey:sbKey(),"x-company-id":co()};
    body=Object.assign({company_id:co()},body);
    if(useLogin){var no=(document.getElementById("loginUserNo")||{}).value||"",pw=(document.getElementById("loginPass")||{}).value||"";
      var tk=await token();
      if(no&&pw){body.login_no=no;body.login_pass=pw;h.Authorization="Bearer "+sbKey()}else if(tk)h.Authorization="Bearer "+tk;else throw new Error("اكتب رقم المستخدم وكلمة السر الأول")}
    else{var tk2=await token();if(!tk2)throw new Error("سجّل الدخول الأول");h.Authorization="Bearer "+tk2}
    var r=await fetch(sbUrl()+FN,{method:"POST",headers:h,body:JSON.stringify(body)});
    var j={};try{j=await r.json()}catch(e){}
    if(r.status===404&&!j.error)throw Object.assign(new Error("دالة الإرسال مش متركبة على السيرفر"),{code:"no_fn"});
    if(!r.ok&&j.error)throw Object.assign(new Error(j.error),{code:j.code||("http"+r.status),data:j});
    if(!r.ok)throw new Error("السيرفر رد بـ "+r.status);
    return j}
  /* is auto-send connected? (cached, refreshed in the background) */
  var LS="ig_wa_auto_on",pingAt=0;
  function cached(){try{return localStorage.getItem(LS)==="1"}catch(e){return false}}
  function setCached(on){try{localStorage.setItem(LS,on?"1":"0")}catch(e){}}
  function ping(force){if(!force&&Date.now()-pingAt<60000)return Promise.resolve(cached());pingAt=Date.now();
    return fetch(sbUrl()+FN,{method:"POST",headers:{"Content-Type":"application/json",apikey:sbKey(),Authorization:"Bearer "+sbKey()},body:JSON.stringify({action:"ping"})})
      .then(function(r){return r.ok?r.json():{connected:false}}).then(function(j){setCached(!!j.connected);return!!j.connected}).catch(function(){return cached()})}
  window.igWaAutoPing=ping;
  function toB64(file){if(file&&typeof file.arrayBuffer==="function")return file.arrayBuffer().then(function(buf){var u=new Uint8Array(buf),s="",CH=0x8000;for(var i=0;i<u.length;i+=CH)s+=String.fromCharCode.apply(null,u.subarray(i,i+CH));return btoa(s)});return new Promise(function(res,rej){var fr=new FileReader();fr.onload=function(){var r=String(fr.result||"");res(r.slice(r.indexOf(",")+1))};fr.onerror=function(){rej(new Error("مقدرتش أقرا الملف"))};fr.readAsDataURL(file)})}
  function today(){var d=new Date,p=function(n){return(n<10?"0":"")+n};return p(d.getDate())+"/"+p(d.getMonth()+1)+"/"+d.getFullYear()}

  /* ---------- the login WhatsApp popover ---------- */
  var lastK=null;
  document.addEventListener("click",function(e){var b=e.target.closest&&e.target.closest("#igWaStack [data-wa]");if(b)lastK=b.getAttribute("data-wa")},true);
  function keysFor(k){if(k!=="all")return[k];var out=[];document.querySelectorAll("#igWaStack [data-wa]").forEach(function(b){var x=b.getAttribute("data-wa");if(x&&x!=="all")out.push(x)});return out}
  var LBL={overdue:"إجمالي المتأخرات",inst:"الأقساط والمستحقات",cust:"أرصدة العملاء",sup:"أرصدة الموردين"};
  async function buildAll(keys){var files=[],errs=[];for(var i=0;i<keys.length;i++){try{files.push(await window.igWaBuild(keys[i]))}catch(e){errs.push(e&&e.message||String(e))}}if(!files.length)throw new Error(errs[0]||"مفيش بيانات");if(errs.length)t(errs.join(" · "),"warn");return files}
  async function autoSend(pop,k,onlyPhone,btn){
    if(!pop||pop.__waBusy)return;pop.__waBusy=1;var keys=keysFor(k);
    var st=pop.querySelector("#igWaSt"),stI=st&&st.querySelector(".igwa-st-i"),stT=st&&st.querySelector(".igwa-st-t");
    function show(cls,i,m){if(!st)return;st.classList.remove("ok","bad");if(cls)st.classList.add(cls);if(stI)stI.textContent=i;if(stT){stT.textContent=m;stT.style.direction="rtl"}}
    var btns=pop.querySelectorAll(".igwa-auto,.igwa-num");btns.forEach(function(b){b.disabled=true});if(btn)btn.classList.add("igwa-busy");
    var old=pop.querySelector(".igwa-res");if(old)old.remove();
    try{
      show("","⏳","بجهز التقارير…");
      var files=await buildAll(keys);
      show("","⏳","ببعت "+files.length+" ملف"+(onlyPhone?"":" لكل الأرقام")+"…");
      var payload=[];for(var i=0;i<files.length;i++)payload.push({name:files[i].name,b64:await toB64(files[i])});
      var names=keys.map(function(x){return LBL[x]||x}).join(" + ");
      var j=await call({action:"send",reports:keys,files:payload,only_phone:onlyPhone||"",caption:"مرفق تقرير "+names+" بتاريخ "+today()},true);
      var res=document.createElement("div");res.className="igwa-res";
      res.innerHTML=(j.results||[]).map(function(r){return'<div><span>'+esc(r.name||("+"+r.phone))+'</span>'+(r.failed?'<span class="bad">ماوصلش ✕</span>':'<span class="ok">اتبعت ✓</span>')+'</div>'}).join("");
      st.parentNode.insertBefore(res,st.nextSibling);
      if(j.failed){show("bad","⚠","فيه رسايل ماوصلتش"+(j.state&&j.state!=="authorized"?" (رقم الإرسال: "+j.state+")":"")+". ممكن موبايل رقم الإرسال مقفول أو مفيهوش نت.");t("فيه رسايل ماوصلتش","err")}
      else{show("ok","✅","اتبعت "+files.length+" ملف لـ "+(j.results||[]).length+(onlyPhone?" رقم":" أرقام")+" من رقم الشركة");t("✓ اتبعت على واتساب","ok")}
    }catch(e){
      if(e&&(e.code==="not_connected"||e.code==="no_fn")){setCached(false);show("bad","⚠","الإرسال التلقائي مش متربط. ابعت من «مشاركة» تحت، أو الأدمن يربطه من الإعدادات.");}
      else show("bad","⚠",String(e&&e.message||e));
    }finally{pop.__waBusy=0;btns.forEach(function(b){b.disabled=false});if(btn)btn.classList.remove("igwa-busy")}}
  function decorate(pop){if(!pop||pop.__waAuto)return;pop.__waAuto=1;var k=lastK||"all";var rc=recips();
    if(!rc.length)return;
    var share=pop.querySelector(".igwa-share");if(!share)return;
    var b=document.createElement("button");b.type="button";b.className="igwa-act igwa-auto";b.setAttribute("data-act","auto");
    b.innerHTML='<span class="igwa-a-ic">🚀</span><span class="igwa-a-tx"><b>ابعت تلقائي لكل الأرقام ('+rc.length+')</b><small>الـPDF بيروح لوحده من رقم الشركة، من غير ما تفتح واتساب</small></span>';
    share.parentNode.insertBefore(b,share);
    b.addEventListener("click",function(e){e.stopPropagation();autoSend(pop,k,"",b)});
    var sub=pop.querySelector(".igwa-sub:not(.igwa-sub-empty)");if(sub)sub.textContent="أو ابعت تلقائي لرقم واحد";
    pop.querySelectorAll(".igwa-num").forEach(function(n){if(!n.querySelector(".igwa-auto-tag")){var tg=document.createElement("span");tg.className="igwa-auto-tag";tg.textContent="تلقائي";var ch=n.querySelector(".igwa-chev");n.insertBefore(tg,ch||null)}});
    var note=pop.querySelector("#igWaNote");if(note)note.textContent="الإرسال التلقائي شغال. «مشاركة» لسه موجودة لو عايز تبعت لجروب أو لحد مش في الأرقام.";
    pop.__waOn=1}
  /* a saved-number button sends by itself when auto-send is on */
  document.addEventListener("click",function(e){var n=e.target.closest&&e.target.closest("#igWaPop .igwa-num");if(!n)return;var pop=document.getElementById("igWaPop");if(!pop||!pop.__waOn)return;
    e.preventDefault();e.stopPropagation();e.stopImmediatePropagation();var i=parseInt(n.getAttribute("data-i"),10);var r=recips()[i];if(!r)return;autoSend(pop,lastK||"all",r.phone,n)},true);
  function onPop(){var pop=document.getElementById("igWaPop");if(!pop||pop.__waSeen)return;pop.__waSeen=1;
    if(cached())decorate(pop);
    ping(false).then(function(on){var p2=document.getElementById("igWaPop");if(p2!==pop)return;if(on)decorate(pop)})}
  try{new MutationObserver(function(){try{onPop()}catch(e){}try{injectCard()}catch(e){}}).observe(document.documentElement,{childList:true,subtree:true})}catch(e){}
  /* refresh the flag while the login screen shows the WhatsApp button */
  setInterval(function(){try{var r=document.getElementById("igWaRail");if(r&&r.style.display!=="none")ping(false)}catch(e){}},30000);

  /* ---------- settings card (admin) ---------- */
  var ST={loading:false,data:null,err:""};
  function chip(){var d=ST.data;if(ST.loading&&!d)return'<span class="wa2-chip">⏳ بيتأكد…</span>';if(ST.err&&!d)return'<span class="wa2-chip bad">⚠ مش متاح</span>';if(!d||!d.connected)return'<span class="wa2-chip">مش متربط</span>';
    var s=d.state;if(s==="authorized")return'<span class="wa2-chip ok">✓ شغال</span>';if(s==="notAuthorized")return'<span class="wa2-chip warn">محتاج مسح الكود</span>';if(s==="blocked"||s==="suspended")return'<span class="wa2-chip bad">الرقم موقوف</span>';if(s==="starting"||s==="sleepMode")return'<span class="wa2-chip warn">بيشتغل…</span>';return'<span class="wa2-chip warn">'+esc(s||"?")+'</span>'}
  function stLine(){var d=ST.data;if(ST.err&&!d)return esc(ST.err);if(!d)return"…";if(!d.connected)return"مفيش رقم إرسال متربط. الأرقام اللي فوق بتستلم، والتقارير بتتبعت بإيدك من «مشاركة».";
    var ph=d.phone?'<b dir="ltr">+'+esc(d.phone)+'</b>':"رقم الإرسال";
    if(d.state==="authorized")return"✅ متربط. التقارير بتتبعت لوحدها من "+ph+" للأرقام المحفوظة فوق.";
    if(d.state==="notAuthorized")return"⚠ البيانات صح بس الرقم لسه مش متربط: افتح Green-API ← Instance ← Get QR وامسحه من واتساب الموبايل (الأجهزة المرتبطة ← ربط جهاز).";
    if(d.state==="blocked"||d.state==="suspended")return"⛔ واتساب وقّف رقم الإرسال ده. محتاج رقم تاني.";
    if(d.state==="starting"||d.state==="sleepMode")return"⏳ رقم الإرسال بيشتغل (أو الموبايل مقفول). استنى 5 دقايق وافتح الصفحة تاني.";
    return"⚠ حالة الرقم: "+esc(d.state||"?")+". لو فضلت كده راجع البيانات."}
  function cardHtml(){var d=ST.data||{},on=!!d.connected,rc=recips();
    return'<div class="wa2-h"><h3>🚀 الإرسال التلقائي على واتساب</h3>'+chip()+'</div>'+
    '<p class="wa2-p">لما يتربط، زرار الإرسال في لوحة واتساب بره يبعت الـPDF لوحده للأرقام اللي فوق، من غير ما يفتح واتساب. الإرسال بيبقى من رقم واتساب للشركة متربط بخدمة Green-API.</p>'+
    '<div class="wa2-st" id="wa2St">'+stLine()+'</div>'+
    '<details'+(on?'':' open')+'><summary>إزاي أربطه؟ (مرة واحدة)</summary><ol>'+
      '<li>اعمل حساب على <b dir="ltr">console.green-api.com</b>.</li>'+
      '<li>دوس <b>Create an instance</b>. خطة Developer ببلاش لحد 3 أرقام، و Business لأي عدد أرقام (أسعارهم على موقعهم).</li>'+
      '<li>من موبايل عليه رقم واتساب للشركة (يفضّل مش رقمك الشخصي): واتساب ← الأجهزة المرتبطة ← ربط جهاز، وامسح الكود اللي في <b>Get QR</b>.</li>'+
      '<li>انسخ من صفحة الـInstance: <b dir="ltr">idInstance</b> و <b dir="ltr">apiTokenInstance</b> و <b dir="ltr">apiUrl</b> و <b dir="ltr">mediaUrl</b>، والصقهم هنا ودوس «حفظ وربط».</li>'+
      '<li>الموبايل ده لازم يفضل فيه نت، لأن الرسايل بتطلع منه.</li></ol></details>'+
    '<div class="wa2-grid">'+
      '<label>idInstance<input class="inp" id="wa2Id" inputmode="numeric" placeholder="1101000000" value="'+esc(d.id_instance||"")+'"></label>'+
      '<label>apiTokenInstance<input class="inp" id="wa2Tok" type="password" autocomplete="off" placeholder="'+(on?"محفوظ ••••"+esc(d.token_tail||""):"الصق المفتاح هنا")+'"></label>'+
      '<label>apiUrl<input class="inp" id="wa2Api" placeholder="https://api.green-api.com" value="'+esc(d.api_url||"")+'"></label>'+
      '<label>mediaUrl<input class="inp" id="wa2Med" placeholder="https://media.green-api.com" value="'+esc(d.media_url||"")+'"></label>'+
    '</div>'+
    '<div class="wa2-acts"><button type="button" class="btn sm" id="wa2Save" style="background:#0f2a52;color:#fff;font-weight:800">💾 حفظ وربط</button>'+
      (on?'<button type="button" class="btn sm ghost" id="wa2Ref">↻ تحديث الحالة</button><button type="button" class="btn sm ghost" id="wa2Clr" style="color:#b91c1c">⛔ فصل</button>':'')+'</div>'+
    (on&&rc.length?'<div class="wa2-acts"><select class="inp" id="wa2TestTo">'+rc.map(function(r){return'<option value="'+esc(r.phone)+'">'+esc(r.name||r.phone)+' (+'+esc(r.phone)+')</option>'}).join("")+'</select><button type="button" class="btn sm" id="wa2Test" style="background:#25d366;color:#fff;font-weight:800">📤 رسالة تجربة</button></div>':'')+
    '<div class="wa2-msg" id="wa2Msg"></div>'}
  function msg(m,kind){var el=document.getElementById("wa2Msg");if(el){el.style.color=kind==="err"?"#b91c1c":kind==="ok"?"#15803d":"#1e3a72";el.textContent=m||""}}
  function render(){var c=document.getElementById("igWaAutoCard");if(!c)return;var open=c.querySelector("details")?c.querySelector("details").open:null;c.innerHTML=cardHtml();if(open!==null&&c.querySelector("details"))c.querySelector("details").open=open;wire(c)}
  async function refresh(){ST.loading=true;render();try{ST.data=await call({action:"status"});ST.err="";setCached(!!ST.data.connected)}catch(e){ST.err=e&&e.code==="no_fn"?"دالة الإرسال مش متركبة على السيرفر لسه.":String(e&&e.message||e)}ST.loading=false;render()}
  function busy(b,on,txt){if(!b)return;if(on){b.__t=b.textContent;b.disabled=true;b.textContent=txt||"⏳"}else{b.disabled=false;if(b.__t)b.textContent=b.__t}}
  function wire(c){
    var sv=c.querySelector("#wa2Save");if(sv)sv.onclick=async function(){var id=(c.querySelector("#wa2Id").value||"").trim(),tk=(c.querySelector("#wa2Tok").value||"").trim(),au=(c.querySelector("#wa2Api").value||"").trim(),mu=(c.querySelector("#wa2Med").value||"").trim();
      if(!id)return msg("اكتب idInstance","err");if(!tk&&!(ST.data&&ST.data.connected))return msg("الصق apiTokenInstance","err");
      busy(sv,true,"⏳ بيتأكد…");msg("");try{var j=await call({action:"save",id_instance:id,api_token:tk,api_url:au,media_url:mu});setCached(true);await refresh();msg(j.state==="authorized"?"✓ اتربط وشغال":"✓ اتحفظ. فاضل تمسح الكود من الموبايل","ok")}catch(e){msg(String(e&&e.message||e),"err")}finally{busy(sv,false)}};
    var rf=c.querySelector("#wa2Ref");if(rf)rf.onclick=function(){refresh()};
    var cl=c.querySelector("#wa2Clr");if(cl)cl.onclick=async function(){if(!confirm("فصل الإرسال التلقائي؟ التقارير هترجع تتبعت بإيدك من «مشاركة»."))return;busy(cl,true);try{await call({action:"clear"});setCached(false);await refresh();msg("اتفصل","ok")}catch(e){msg(String(e&&e.message||e),"err")}finally{busy(cl,false)}};
    var ts=c.querySelector("#wa2Test");if(ts)ts.onclick=async function(){var ph=(c.querySelector("#wa2TestTo")||{}).value||"";busy(ts,true,"⏳ ببعت…");msg("");try{await call({action:"test",phone:ph});msg("✓ رسالة التجربة اتبعتت لـ +"+ph,"ok")}catch(e){msg(String(e&&e.message||e),"err")}finally{busy(ts,false)}};
  }
  function injectCard(){if(document.getElementById("igWaAutoCard"))return;var wc=document.getElementById("igWaCard");if(!wc||!wc.parentNode||!adm())return;
    var c=document.createElement("div");c.className="card";c.id="igWaAutoCard";wc.parentNode.insertBefore(c,wc.nextSibling);render();refresh()}
})();
