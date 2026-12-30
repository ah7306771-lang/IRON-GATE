/* igKeys — اختصارات لوحة المفاتيح الثابتة لكل البرنامج + نافذة «مفاتيح الاختصارات» (Ctrl+K) زي نظام أوراكل.
   - كل اختصار بيدوس على زرار الشاشة نفسه (نفس الصلاحيات ونفس الأقفال ونفس رسائل التأكيد).
   - الحروف بتتقري بـ e.code، فالاختصار شغال والكيبورد عربي.
   - F8 (تحديث الشاشة) فاضل في js/336 زي ما هو؛ Ctrl+F11 بيعمل نفس الحاجة.
   - البحث السريع (كان Ctrl+K) بقى F3. */
(function(){
  if(window.__igKeys) return; window.__igKeys=1;
  var IS_MAC=/Mac|iPhone|iPad/.test(navigator.platform||"");

  function logged(){ try{ return !!currentUser; }catch(e){ return false; } }
  function T(m,k){ try{ toast(m,k||"ok"); }catch(e){} }
  function vis(e){ if(!e||!e.isConnected) return false; if(!(e.offsetWidth||e.offsetHeight||e.getClientRects().length)) return false; var s=getComputedStyle(e); return s.visibility!=="hidden"; }
  function txt(e){ return String((e&&(e.innerText||e.textContent))||"").replace(/\s+/g," ").trim(); }
  function oc(e){ return String((e&&e.getAttribute&&e.getAttribute("onclick"))||""); }
  function ttl(e){ return String((e&&(e.getAttribute("title")||e.getAttribute("aria-label")))||""); }
  function enabled(e){ return e&&!e.disabled&&e.getAttribute("aria-disabled")!=="true"&&!e.classList.contains("disabled"); }
  function topModal(){ var l=[].slice.call(document.querySelectorAll(".modal-backdrop")).filter(function(b){ return b.id!=="igKeysBg"&&vis(b.querySelector(".modal")||b); }); return l.length?l[l.length-1]:null; }
  function appDialog(){ var d=document.querySelector(".ig-dlg-bg"); return d&&vis(d)?d:null; }
  function cmdkOpen(){ var c=document.getElementById("cmdk"); return !!(c&&c.classList.contains("on")); }
  function keysOpen(){ var b=document.getElementById("igKeysBg"); return !!(b&&b.classList.contains("on")); }
  /* أي نافذة فوق الشاشة (مش بس .modal-backdrop): العنصر اللي في نص الشاشة، وأقرب أب ثابت (fixed) كبير */
  var NOT_LAYER="#igKeysBg,#cmdk,.ig-dlg-bg,.topbar,aside,#apBar,.ap-bar,#igDpFrame";
  function overlay(){
    var W=innerWidth,H=innerHeight,pts=[[W/2,H/2],[W/2,H*0.35],[W*0.35,H/2],[W*0.65,H/2]],cnt=document.getElementById("content");
    for(var i=0;i<pts.length;i++){
      var n=document.elementFromPoint(pts[i][0],pts[i][1]);
      while(n&&n!==document.body&&n!==document.documentElement){
        if(n.nodeType===1&&getComputedStyle(n).position==="fixed"){
          if(n.closest(NOT_LAYER)) break;
          if(cnt&&n.contains(cnt)) break;
          var r=n.getBoundingClientRect();
          if(r.width>=W*0.35&&r.height>=H*0.3) return n;
        }
        n=n.parentElement;
      }
    }
    return null;
  }
  function scope(){ return topModal()||overlay()||document.getElementById("content"); }
  /* الطبقات بالترتيب: النافذة اللي فوق، بعدين المودال، بعدين الشاشة. المودال الحقيقي بيقفل اللي تحته */
  function layers(){
    var out=[],ov=overlay(),m=topModal(),c=document.getElementById("content");
    if(ov) out.push({el:ov,modal:!!(ov.classList.contains("modal-backdrop")||(m&&ov===m))});
    if(m&&m!==ov) out.push({el:m,modal:true});
    if(c) out.push({el:c,modal:false});
    return out;
  }
  function pickL(tiers,opt){
    var L=layers();
    for(var i=0;i<L.length;i++){
      var b=pick(L[i].el,tiers,opt); if(b) return b;
      if(L[i].modal) return null;
    }
    return null;
  }
  function typingIn(t){ return !!(t&&(t.tagName==="INPUT"||t.tagName==="TEXTAREA"||t.tagName==="SELECT"||t.isContentEditable)); }

  /* ===== البحث عن زرار في الشاشة ===== */
  function buttons(root,withHidden,withDisabled){
    if(!root) return [];
    return [].slice.call(root.querySelectorAll("button,a.btn,[role=button],a[onclick]")).filter(function(b){
      if(!withDisabled&&!enabled(b)) return false;
      if(b.closest("#igKeysBg,.topbar,aside,#apBar,.ap-bar")) return false;
      return withHidden?true:vis(b);
    });
  }
  /* tiers: [{t:regex على النص, o:regex على onclick, ti:regex على العنوان, not:regex يستبعد (نص+عنوان+onclick)}] */
  function pick(root,tiers,opt){
    opt=opt||{};
    var passes=opt.hidden?[false,true]:[false];
    for(var p=0;p<passes.length;p++){
      var list=buttons(root,passes[p],opt.disabled);
      if(opt.inside) list=list.filter(function(b){ return opt.inside.contains(b); });
      if(opt.noRow) list=list.filter(function(b){ return !rowOf(b); });
      if(passes[p]) list=list.filter(function(b){ return !vis(b); });
      for(var i=0;i<tiers.length;i++){
        var r=tiers[i];
        for(var j=0;j<list.length;j++){
          var b=list[j], s=txt(b), all=s+" | "+ttl(b)+" | "+oc(b);
          if(s.length>70) continue; /* كروت تنقّل فيها شرح طويل، مش زراير */
          if(r.not&&r.not.test(all)) continue;
          if(opt.not&&opt.not.test(all)) continue;
          var ok=(r.t?r.t.test(s):true)&&(r.o?r.o.test(oc(b)):true)&&(r.ti?r.ti.test(ttl(b)):true);
          if(r.any) ok=r.any.test(all);
          if(ok) return b;
        }
      }
    }
    return null;
  }
  function blurActive(){ var a=document.activeElement; if(a&&typingIn(a)){ try{ a.dispatchEvent(new Event("change",{bubbles:true})); }catch(e){} try{ a.blur(); }catch(e){} } }
  function press(b){ if(!b) return false; try{ b.click(); }catch(e){ console.warn("igKeys",e); } return true; }

  var SHARE=/مشاركة|share|SetDest\(/i;

  /* ===== الطباعة المباشرة (Ctrl+Shift+P) =====
     بندوس زرار «عرض PDF» بتاع الشاشة، والنافذة اللي كانت هتتفتح للمعاينة بتتعمل في إطار مخفي
     وبنفتح شاشة الطابعة على طول بنفس المحتوى. لو الشاشة ما فتحتش نافذة، بنقول كده. */
  var DP=null;
  function dpFrame(url){
    var old=document.getElementById("igDpFrame"); if(old) old.remove();
    var f=document.createElement("iframe"); f.id="igDpFrame"; f.setAttribute("aria-hidden","true"); f.tabIndex=-1;
    f.style.cssText="position:fixed;left:-30000px;top:0;width:1120px;height:1500px;border:0;opacity:0;pointer-events:none";
    document.body.appendChild(f);
    var w=f.contentWindow;
    if(url&&!/^about:blank$/i.test(url)) f.src=url;
    return f;
  }
  function dpArm(f){
    var job=DP, tries=0, printed=false, w0=f.contentWindow;
    function hook(w){ try{ if(!w||w.__igDpHook) return; var nat=w.print; w.__igDpHook=1; w.__igDpNat=nat; w.print=function(){ go(); }; w.close=function(){}; }catch(e){} }
    hook(w0);
    function ready(){
      try{
        var w=f.contentWindow, d=w.document; hook(w);
        if(/pdf/i.test(d.contentType||"")) return true;
        if(d.readyState!=="complete"||!d.body) return false;
        var tb=d.querySelector(".report-preview-toolbar");
        var kids=[].slice.call(d.body.children).filter(function(k){ return k!==tb&&k.tagName!=="SCRIPT"&&k.tagName!=="STYLE"; });
        return kids.length>0&&(d.body.innerText||"").replace(/\s+/g,"").length>(tb?(tb.innerText||"").replace(/\s+/g,"").length+5:5);
      }catch(e){ return true; }
    }
    function go(){
      if(printed) return; printed=true; if(job) job.done=true;
      var w=f.contentWindow;
      try{ var d=w.document, st=d.createElement("style"); st.textContent=".report-preview-toolbar{display:none!important}"; (d.head||d.documentElement).appendChild(st); }catch(e){}
      var fonts=Promise.resolve(); try{ if(w.document.fonts&&w.document.fonts.ready) fonts=w.document.fonts.ready; }catch(e){}
      Promise.race([fonts,new Promise(function(r){ setTimeout(r,2500); })]).then(function(){
        setTimeout(function(){
          var t0=null;
          try{ if(w.IG_PDF_FILE){ t0=w.document.title; w.document.title=String(w.IG_PDF_FILE).replace(/\.pdf$/i,""); } }catch(e){}
          try{ (window.__igDpLog=window.__igDpLog||[]).push(Date.now()); }catch(e){}
          try{ w.focus(); (w.__igDpNat||w.print).call(w); }catch(e){ try{ w.print(); }catch(_){ T("مقدرتش أفتح الطابعة","err"); } }
          try{ if(t0!==null) w.document.title=t0; }catch(e){}
          setTimeout(function(){ if(f.isConnected&&document.getElementById("igDpFrame")===f) f.remove(); },120000);
        },350);
      });
    }
    (function poll(){ if(printed) return; if(ready()) return go(); if(++tries>150){ T("مقدرتش أجهّز الطباعة","err"); return; } setTimeout(poll,200); })();
    f.addEventListener("load",function(){ hook(f.contentWindow); });
  }
  var _open=window.open;
  window.open=function(url,name,feat){
    if(DP&&!DP.done&&Date.now()-DP.t<15000){
      DP.done=true;
      try{ var f=dpFrame(url); dpArm(f); return f.contentWindow; }catch(e){ console.warn("igKeys print",e); }
    }
    return _open.apply(window,arguments);
  };
  /* عارض المستندات اللي جوه البرنامج (عرض السعر، أمر البيع، الفواتير…): نستنى لحد ما يجهز، ندوس «طباعة» بتاعته، ونقفله بعد الطابعة */
  function dpHide(el,job){ if(el&&!el.__igDp){ el.__igDp=1; el.style.opacity="0"; (job.hid=job.hid||[]).push(el); } }
  function dpShow(job){ (job&&job.hid||[]).forEach(function(el){ el.style.opacity=""; }); }
  /* عارض بإطار (كشف أوراق القبض، تقارير البنوك والخزن…): نستنى المحتوى، ندوس «طباعة» بتاعته، ونقفله بعد الطابعة */
  function dpFrameViewer(job,olds){
    var ovs=document.querySelectorAll("body > [id$='Viewer']:not(#igViewer)");
    for(var i=0;i<ovs.length;i++){
      var ov=ovs[i]; if(olds.indexOf(ov)>=0) continue;
      var fr=ov.querySelector("iframe"); if(!fr) continue;
      dpHide(ov,job);
      var d=null; try{ d=fr.contentDocument; }catch(e){}
      if(!d||d.readyState!=="complete"||!d.body||!(d.body.innerText||"").trim()) return true;
      var pb=null, cb=null;
      ov.querySelectorAll("button").forEach(function(x){ var t=(x.textContent||"").trim(); if(!pb&&/طباعة/.test(t)) pb=x; if(!cb&&/إغلاق/.test(t)) cb=x; });
      if(!pb) return true;
      job.done=true;
      var closed=false, close=function(){ if(closed) return; closed=true; setTimeout(function(){ if(!ov.isConnected) return; if(cb) cb.click(); else ov.remove(); },300); };
      try{ fr.contentWindow.addEventListener("afterprint",close,{once:true}); }catch(e){}
      window.addEventListener("afterprint",close,{once:true});
      try{ (window.__igDpLog=window.__igDpLog||[]).push(Date.now()); }catch(e){}
      try{ var st=d.createElement("style"); st.textContent="@media print{.report-preview-toolbar,.no-print{display:none!important}}"; d.head&&d.head.appendChild(st); }catch(e){}
      pb.click();
      setTimeout(close,60000);
      return true;
    }
    return false;
  }
  function dpViewer(job,old){
    var t0=Date.now(), olds=Array.prototype.slice.call(document.querySelectorAll("body > [id$='Viewer']"));
    (function poll(){
      if(job.done||DP!==job) return;
      if(dpFrameViewer(job,olds)){ if(!job.done&&Date.now()-t0<15000) setTimeout(poll,150); return; }
      var ov=document.getElementById("igViewer");
      if(ov&&ov!==old){
        dpHide(ov,job);
        if(ov.classList.contains("igv-ready")&&typeof window.igViewerPrint==="function"){
          job.done=true;
          var verr=""; try{ verr=(typeof igvCfg!=="undefined"&&igvCfg&&igvCfg.validate)?igvCfg.validate():""; }catch(e){}
          ov.style.opacity="";
          if(verr){ try{ igViewerPrint(); }catch(e){} return; }
          var closed=false, close=function(){ if(closed) return; closed=true; setTimeout(function(){ try{ if(document.getElementById("igViewer")===ov) igViewerClose(); }catch(e){} },300); };
          ov.style.opacity="";
          window.addEventListener("afterprint",close,{once:true});
          try{ (window.__igDpLog=window.__igDpLog||[]).push(Date.now()); }catch(e){}
          try{ var r=igViewerPrint(); if(r&&r.then) r.then(function(){},function(){}); }catch(e){ console.warn("igKeys print",e); }
          setTimeout(function(){ if(!closed&&!document.body.classList.contains("ig-vprint")) close(); },60000);
          return;
        }
      }
      if(Date.now()-t0<15000) setTimeout(poll,150);
    })();
  }
  /* لو المستخدم داس أو كتب حاجة بعد Ctrl+Shift+P، نلغي الطباعة المباشرة عشان زرار PDF العادي يرجع يفتح العرض */
  function dpCancel(e){
    if(!e.isTrusted||!DP||DP.done) return;
    if(e.type==="keydown"&&(e.key==="Control"||e.key==="Shift"||e.key==="Meta"||e.key==="Alt")) return;
    DP.done=true; dpShow(DP);
  }
  window.addEventListener("pointerdown",dpCancel,true);
  window.addEventListener("keydown",dpCancel,true);
  function directPrint(b,viaPdf){
    DP={t:Date.now(),done:false};
    var job=DP; T("جاري تجهيز الطباعة…","ok");
    dpViewer(job,document.getElementById("igViewer"));
    press(b);
    setTimeout(function(){
      if(job.done||DP!==job) return;
      job.done=true;
      /* الشاشة ما فتحتش نافذة معاينة (مثلاً بتنزّل الملف أو بتفتح عارض جوه البرنامج) */
      dpShow(job);
    },15000);
  }
  var R={
    save:[{t:/^[^\u0600-\u06FFA-Za-z0-9]*حفظ[\s*]*$/},{t:/^[^\u0600-\u06FFA-Za-z0-9]*حفظ\s+(الأمر|العرض|التعديلات|التعديل|البيانات|أمر البيع|عرض السعر|البوليصة|القيد|الحركة|المستند|الإعدادات|الصلاحيات)\s*\*?$/},{t:/^[^\u0600-\u06FFA-Za-z0-9]*حفظ(?!\s*و)(?!.*(ترحيل|جديد|PDF|كـ|اكسل|إكسل|Excel|نسخة))/i},{t:/^[^\u0600-\u06FFA-Za-z0-9]*حفظ\s*و(?!.*(ترحيل|جديد|PDF|Excel|اكسل|إكسل))/i},{o:/(^|[^a-z])save[A-Za-z]*\(|Save[A-Za-z]*\(/,not:/ترحيل|Post|Pdf|PDF|جديد|Line\(|Excel|Xls/}],
    savePost:[{t:/حفظ\s*و\s*ترحيل/},{t:/^(✓\s*)?ترحيل(\s+(القيد|البوليصة|الحركة|المستند))?$/}],
    pdf:[{any:/عرض\s*(\/|و)?\s*(حفظ|طباعة)?\s*(\/\s*)?PDF|PDF\s*\/\s*طباعة|عرض\s*و\s*طباعة/i},{t:/^(👁\s*)?عرض$/,o:/Preview|View\(/},{t:/PDF/i},{ti:/PDF/i},{o:/pdf/i},{t:/^(🖨\s*)?طباعة/},{ti:/^طباعة/},{o:/print/i}],
    print:[{t:/^(🖨\s*)?طباعة/},{ti:/^طباعة/},{t:/طباعة/},{o:/print/i}],
    excel:[{t:/Excel|إكسل|اكسل/i},{t:/^📗$/},{ti:/Excel|إكسل|اكسل/i},{o:/excel|xls/i}],
    newRec:[{t:/^[+＋]\s*\S*(\s\S+)?\s*(جديد|جديدة)$/},{t:/^(جديد|[+＋]\s*جديد)$/},{t:/(جديد|جديدة)$/,not:/حفظ/},{o:/^(newPolicy|txNew|soListNew|soNew|qtNew|openUserForm\(null|addItem\(|fa2NewAsset|openNew|glAddEntry)/}],
    addLine:[{t:/^[+＋]?\s*إضافة\s+(صنف|سطر|بند|خدمة|صنف جديد|سطر جديد)/},{t:/^[+＋]\s*(سطر|بند)/},{o:/addRow|AddItem|addLine|AddLine|addItemRow|AddRow/}],
    search:[{t:/^(🔍\s*)?بحث$/},{t:/البحث عن/},{o:/openSearch|OpenSearch/}],
    filters:[{t:/بحث\s*و\s*فلترة|البحث والفلاتر|^▾?\s*الفلاتر|إظهار الفلاتر|^▼\s*الفلتر/},{ti:/^الفلاتر$/},{o:/ToggleFilters|toggleFilters|trToggle\('filt'\)/}]
  };

  /* ===== السطر الحالي ===== */
  /* السطر: صف جدول، أو سطر أصناف أمر البيع / عرض السعر */
  var RS="tbody tr, .so-item-row, .qt-item-row";
  function rowOf(el){ return el&&el.closest?el.closest(RS):null; }
  function boxes(root){ var out=[]; if(!root) return out; [].forEach.call(root.querySelectorAll(RS),function(r){ var p=r.parentNode; if(p&&out.indexOf(p)<0&&fields(r).length) out.push(p); }); return out; }
  var lastRow=null, lastPt=null;
  document.addEventListener("pointerdown",function(e){ if(e.target&&!e.target.closest("#igKeysBg")) lastPt=e.target; },true);
  /* زرار الحفظ الأقرب للخانة اللي إنت فيها (شاشة فيها كذا قسم وكل قسم ليه حفظ) */
  function nearSave(){
    var L=layers(); if(!L.length) return null;
    var root=L[0].el, a=document.activeElement;
    if(!(a&&a!==document.body&&root.contains(a))) a=lastPt&&lastPt.isConnected&&root.contains(lastPt)?lastPt:null;
    if(!a) return null;
    for(var n=a.parentElement;n&&n!==root&&n!==document.body;n=n.parentElement){
      var b=pick(n,R.save,{noRow:true}); if(b) return b;
      var d=pick(n,R.save,{noRow:true,disabled:true}); if(d) return {blocked:d};
    }
    return null;
  }
  document.addEventListener("pointerdown",function(e){ var tr=rowOf(e.target); if(tr&&!tr.closest("#igKeysBg")) lastRow=tr; },true);
  function curRow(root){
    var a=document.activeElement, tr=rowOf(a);
    if(tr&&root&&root.contains(tr)) return tr;
    if(lastRow&&lastRow.isConnected&&vis(lastRow)&&root&&root.contains(lastRow)) return lastRow;
    return null;
  }
  function rowBtn(tr,kind){
    var list=[].slice.call(tr.querySelectorAll("button,a,[role=button],[onclick]")).filter(function(b){ return enabled(b)&&b.closest(RS)===tr; });
    for(var i=0;i<list.length;i++){
      var b=list[i], s=txt(b), t=ttl(b), o=oc(b);
      if(kind==="del"&&(/^(حذف|🗑️?|✕|×|✖)$/.test(s)||/حذف|مسح الصنف|مسح السطر/.test(t)||/(^|[^a-z])(del|remove)[A-Za-z]*\(|Del[A-Za-z]*\(|Remove[A-Za-z]*\(/.test(o))&&!/فلتر|filter/i.test(t+o)) return b;
      if(kind==="edit"&&(/^(✏️?|✎)?\s*تعديل$|^✏️?$|^✎$/.test(s)||/^تعديل/.test(t)||/(^|[^a-z])edit[A-Za-z]*\(|Edit[A-Za-z]*\(/.test(o))) return b;
    }
    return null;
  }
  function hasOwnConfirm(b){
    var o=oc(b), m=o.match(/^\s*(?:return\s+)?(?:await\s+)?([A-Za-z_$][\w$]*)\s*\(/);
    if(!m) return null;
    var f=window[m[1]]; if(typeof f!=="function") return null;
    var src=""; try{ src=Function.prototype.toString.call(f); }catch(e){ return null; }
    return /askConfirm|confirmModal|_igDialog|igAskSaveChoice|window\.confirm|[^\w.]confirm\(/.test(src);
  }
  function ask(msg,okLabel){
    try{ if(typeof askConfirm==="function") return Promise.resolve(askConfirm(msg,{ok:okLabel||"حذف"})); }catch(e){}
    return Promise.resolve(window.confirm(msg));
  }
  function rowLabel(tr){
    var rows=[].slice.call(tr.parentNode.children).filter(function(r){ return r.matches&&r.matches(RS)&&vis(r); }), n=rows.indexOf(tr)+1;
    var bits=[].slice.call(tr.cells||tr.children||[]).filter(function(td){ return !/(^|\s)(srn|sn|idx)(\s|$)/.test(td.className||""); }).map(function(td){ var i=td.querySelector("input:not([type=hidden]):not([type=checkbox]),select"); var v=i?(i.tagName==="SELECT"?(i.value&&i.selectedIndex>0&&i.selectedOptions[0]?i.selectedOptions[0].text:""):i.value):(i===null&&td.querySelector("label")?"":txt(td)); return String(v||"").trim(); }).filter(function(v){ return v&&v.length<40&&!/^(حذف|نسخ|تعديل|✕|×)$/.test(v); }).slice(0,3);
    return "السطر رقم "+n+(bits.length?" ("+bits.join(" · ")+")":"");
  }

  /* ===== جداول الإدخال: التنقل والتكرار ===== */
  function fields(tr){ return [].slice.call(tr.querySelectorAll("input,select,textarea")).filter(function(i){ return i.type!=="hidden"&&i.type!=="button"&&i.type!=="submit"&&i.type!=="file"; }); }
  function cellIdx(el){ var row=rowOf(el), n=el; if(!row) return -1; while(n&&n.parentNode!==row) n=n.parentNode; return n?[].indexOf.call(row.children,n):-1; }
  function visRows(tr){ return [].slice.call(tr.parentNode.children).filter(function(r){ return r.matches&&r.matches(RS)&&vis(r); }); }
  function moveRow(el,dir){
    var tr=rowOf(el); if(!tr||!tr.parentNode) return false;
    var rows=visRows(tr), i=rows.indexOf(tr), ci=cellIdx(el);
    for(var k=i+dir;k>=0&&k<rows.length;k+=dir){
      var td=rows[k].children[ci]; if(!td) continue;
      var f=[].slice.call(td.querySelectorAll("input,select,textarea,button")).filter(function(x){ return x.type!=="hidden"&&vis(x)&&!x.disabled; })[0];
      if(f){ f.focus(); try{ if(f.select&&f.tagName==="INPUT"&&!/checkbox|radio|date/.test(f.type)) f.select(); }catch(e){} return true; }
    }
    return false;
  }
  function setVal(f,src){
    if(f.type==="checkbox"||f.type==="radio"){ if(f.checked===src.checked) return false; f.checked=src.checked; }
    else { if(String(f.value)===String(src.value)) return false; f.value=src.value; }
    try{ f.dispatchEvent(new Event("input",{bubbles:true})); }catch(e){}
    try{ f.dispatchEvent(new Event("change",{bubbles:true})); }catch(e){}
    return true;
  }
  function rowAt(tbody,idx){ return tbody&&tbody.isConnected?tbody.children[idx]:null; }
  function dupField(el){
    var tr=rowOf(el); if(!tr) return false;
    var rows=visRows(tr), i=rows.indexOf(tr); if(i<1) { T("مفيش سطر فوق السطر ده أنسخ منه","err"); return true; }
    var fi=fields(tr).indexOf(el), src=fields(rows[i-1])[fi];
    if(!src){ T("الحقل ده مش موجود في السطر اللي فوق","err"); return true; }
    if(setVal(el,src)) T("اتنسخ الحقل من السطر اللي فوق"); else T("الحقل فيه نفس القيمة اللي فوق");
    return true;
  }
  function dupRecord(el){
    var tr=rowOf(el); if(!tr) return false;
    var tbody=tr.parentNode, rows=visRows(tr), i=rows.indexOf(tr); if(i<1){ T("مفيش سطر فوق السطر ده أنسخ منه","err"); return true; }
    var idx=[].indexOf.call(tbody.children,tr), pIdx=[].indexOf.call(tbody.children,rows[i-1]);
    var n=fields(tr).length, copied=0, filled=0;
    for(var k=0;k<n;k++){
      var cur=rowAt(tbody,idx), prev=rowAt(tbody,pIdx); if(!cur||!prev) break;
      var f=fields(cur)[k], s=fields(prev)[k]; if(!f||!s||f.disabled||f.readOnly) continue;
      var empty=(f.type==="checkbox"||f.type==="radio")?false:String(f.value||"").trim()===""||(f.tagName==="SELECT"&&!f.value);
      if(!empty){ filled++; continue; }
      if(setVal(f,s)) copied++;
    }
    var cur2=rowAt(tbody,idx); if(cur2){ var ff=fields(cur2)[Math.max(0,fields(tr).indexOf(el))]; if(ff&&vis(ff)) try{ ff.focus(); }catch(e){} }
    if(copied) T("اتنسخ السطر اللي فوق في الخانات الفاضية ("+copied+")");
    else T(filled?"السطر ده مليان — اعمل سطر جديد بـ Ctrl+↓ وبعدين Shift+F6":"مفيش حاجة تتنسخ","err");
    return true;
  }
  function inGrid(el){ var r=rowOf(el); if(!r||!(el.tagName==="INPUT"||el.tagName==="SELECT"||el.tagName==="TEXTAREA")) return false; return r.tagName!=="TR"||!!el.closest("td"); }

  /* ===== الأوامر ===== */
  function noModalBehind(){ return !topModal(); }
  var ACT={
    save:function(dry){
      var m=topModal();
      if(!m){ try{ if(currentPage==="saleOrder"&&document.getElementById("soOrderNo")&&typeof soSaveConfirmed==="function"){ if(!dry){ blurActive(); soSaveConfirmed(); } return true; } }catch(e){} }
      var ns=nearSave(), blk=ns&&ns.blocked;
      var b=blk?null:(ns||pickL(R.save,{noRow:true})||pickL(R.save));
      if(dry) return !!b;
      if(!b){
        var d=blk||pickL(R.save,{disabled:true});
        if(d) T("زرار «"+txt(d).replace(/^[^\u0600-\u06FF]+/,"")+"» مقفول دلوقتي","err");
        else if(pickL(R.savePost)) T("الشاشة دي فيها «حفظ وترحيل» بس: "+C+"+Shift+S","err");
        else T("مفيش زرار حفظ في الشاشة دي","err");
        return false;
      }
      blurActive(); return press(b);
    },
    savePost:function(dry){ var b=pickL(R.savePost); if(dry) return !!b; if(!b){ T("مفيش «حفظ وترحيل» في الشاشة دي","err"); return false; } blurActive(); return press(b); },
    pdf:function(dry){
      var b=pick(scope(),R.pdf,{hidden:true,not:SHARE});
      if(dry) return !!b;
      if(!b){ T("الشاشة دي مفيهاش عرض PDF","err"); return false; }
      blurActive(); return press(b);
    },
    print:function(dry){
      var b=pickL(R.pdf,{hidden:true,not:SHARE}), viaPdf=!!b;
      if(!b) b=pickL(R.print,{hidden:true,not:SHARE});
      if(dry) return !!b;
      if(!b){ T("الشاشة دي مفيهاش طباعة","err"); return false; }
      blurActive(); directPrint(b,viaPdf); return true;
    },
    excel:function(dry){ var b=pick(scope(),R.excel,{not:SHARE}); if(dry) return !!b; if(!b){ T("الشاشة دي مفيهاش تصدير Excel","err"); return false; } blurActive(); return press(b); },
    addRec:function(dry){
      var root=scope(), a=document.activeElement, ar=root&&root.contains(a)?rowOf(a):null, tbl=ar?ar.parentNode:null;
      var line=null;
      if(tbl&&inGrid(a)){ line=nearest(root,R.addLine,tbl); }
      if(!line) line=pick(root,R.addLine); /* شاشة فيها «+ إضافة صنف/سطر» ظاهر */
      if(line){ if(dry) return true; return addLineThen(line,tbl||null); }
      return ACT.newRec(dry);
    },
    newRec:function(dry){
      var b=topModal()?null:pick(document.getElementById("content"),R.newRec,{not:/حفظ\s*و|نسخ/});
      if(!b){ var tb=document.getElementById("tbNew"); if(tb&&vis(tb)&&!topModal()) b=tb; }
      if(dry) return !!b;
      if(!b){ T("الشاشة دي مفيهاش «جديد»","err"); return false; }
      return press(b);
    },
    delRow:function(dry){
      var root=scope(), tr=curRow(root), b=tr&&rowBtn(tr,"del");
      if(dry) return !!b||!!(root&&[].some.call(root.querySelectorAll(RS),function(r){ return vis(r)&&rowBtn(r,"del"); }));
      if(!tr){ T("حط المؤشر على السطر اللي عايز تحذفه الأول (اضغط عليه)","err"); return false; }
      if(!b){ T("السطر ده مفيهوش حذف","err"); return false; }
      var own=hasOwnConfirm(b);
      if(own===true){ blurActive(); return press(b); }
      var lab=rowLabel(tr), af=document.activeElement, box=tr.parentNode, ci=af&&tr.contains(af)?fields(tr).indexOf(af):0;
      var idx=visRows(tr).filter(function(r){ return fields(r).filter(vis).length; }).indexOf(tr), bi=boxes(root).indexOf(box);
      ask("حذف "+lab+"؟","حذف").then(function(ok){
        if(!ok||!b.isConnected){ if(af&&af.isConnected) try{ af.focus(); }catch(e){} return; }
        blurActive(); press(b);
        setTimeout(function(){ /* المؤشر يروح للسطر اللي مكانه */
          var bx=box.isConnected?box:(bi>=0?boxes(scope())[bi]:null); if(!bx) return;
          var rows=[].slice.call(bx.children).filter(function(r){ return r.matches&&r.matches(RS)&&vis(r)&&fields(r).filter(vis).length; });
          var r=rows[Math.min(idx,rows.length-1)]; if(!r) return;
          var fs=fields(r).filter(function(x){ return vis(x)&&!x.disabled; }), f=fs[Math.max(0,Math.min(ci,fs.length-1))]||fs[0];
          if(f) try{ f.focus(); }catch(e){}
        },180);
      });
      return true;
    },
    edit:function(dry){
      var root=scope(), tr=curRow(root), b=tr&&rowBtn(tr,"edit");
      if(!b) b=pick(root,[{t:/^(✏️?\s*)?تعديل$/},{t:/^(✏️?\s*)?تعديل\s+(الأمر|العرض|البوليصة|القيد|الحركة)$/}]);
      if(dry) return !!b||!!(root&&[].some.call(root.querySelectorAll(RS),function(r){ return vis(r)&&rowBtn(r,"edit"); }));
      if(!b){ T(tr?"السطر ده مفيهوش تعديل":"حط المؤشر على السطر اللي عايز تعدله الأول","err"); return false; }
      return press(b);
    },
    search:function(dry,e){
      var root=scope(); if(!root) return false;
      var inp=searchInput(root);
      if(inp){ if(dry) return true; inp.focus(); try{ inp.select(); }catch(_){ } return true; }
      var f=pick(root,R.filters);
      if(f){ if(dry) return true; press(f); setTimeout(function(){ var i=searchInput(scope())||firstInput(scope()); if(i){ i.focus(); try{ i.select(); }catch(_){ } } },260); return true; }
      var s=pick(root,R.search);
      if(s){ if(dry) return true; return press(s); }
      return false;
    },
    quick:function(dry){ if(dry) return typeof openCmdk==="function"; try{ if(cmdkOpen()) closeCmdk(); else openCmdk(); }catch(e){} return true; },
    refresh:function(dry){ if(dry) return typeof window.igScreenRefresh==="function"; try{ window.igScreenRefresh(); }catch(e){} return true; },
    keys:function(dry){ if(dry) return true; toggleKeys(); return true; },
    sidebar:function(dry){ if(dry) return typeof toggleSidebar==="function"; try{ toggleSidebar(); }catch(e){} return true; }
  };
  function searchInput(root){
    return [].slice.call(root.querySelectorAll("input")).filter(function(i){ return vis(i)&&!i.disabled&&!i.readOnly&&(i.type==="search"||/بحث|ابحث|search/i.test((i.placeholder||"")+" "+(i.id||"")+" "+ttl(i))); })[0]||null;
  }
  function firstInput(root){ return root?[].slice.call(root.querySelectorAll("input:not([type=hidden]):not([type=checkbox]),select")).filter(function(i){ return vis(i)&&!i.disabled; })[0]:null; }
  function nearest(root,tiers,tbl){
    var best=null, bestD=1e9;
    var cands=buttons(root,false).filter(function(b){ var s=txt(b),o=oc(b); return tiers.some(function(r){ return (r.t?r.t.test(s):true)&&(r.o?r.o.test(o):true); }); });
    cands.forEach(function(b){ var d=0,n=tbl; while(n&&!n.contains(b)){ n=n.parentElement; d++; } if(n&&d<bestD){ bestD=d; best=b; } });
    return bestD<=6?best:null;
  }
  function addLineThen(btn,box){
    var root=scope();
    function near(n){ while(n&&n!==document.body){ var bx=boxes(n); if(bx.length) return bx[bx.length-1]; n=n.parentElement; } return null; }
    if(!box) box=near(btn);
    var all=boxes(root), bi=box?all.indexOf(box):-1;
    blurActive(); press(btn);
    setTimeout(function(){
      var r2=scope(), b2=box&&box.isConnected?box:(bi>=0?boxes(r2)[bi]:null);
      if(!b2&&btn.isConnected) b2=near(btn);
      if(!b2) return;
      var rows=[].slice.call(b2.children).filter(function(r){ return r.matches&&r.matches(RS)&&vis(r)&&fields(r).filter(vis).length; });
      var last=rows[rows.length-1]; if(!last) return;
      var f=fields(last).filter(function(x){ return vis(x)&&!x.disabled&&!x.readOnly; })[0];
      if(f) try{ f.focus({preventScroll:false}); f.scrollIntoView({block:"nearest"}); }catch(e){}
    },180);
    return true;
  }


  /* ===== قائمة المفاتيح (اللي بتظهر في النافذة) ===== */
  var C=IS_MAC?"⌘":"Ctrl";
  var LIST=[
    {g:"السجلات"},
    {f:"السطر التالي",k:["↓"],hint:"في جداول الإدخال"},
    {f:"السطر السابق",k:["↑"],hint:"في جداول الإدخال"},
    {f:"إضافة سجل / سطر جديد",k:[C+"+↓"],a:"addRec"},
    {f:"حذف السطر",k:[C+"+↑"],a:"delRow",hint:"بيسأل قبل الحذف"},
    {f:"تعديل السجل",k:[C+"+E"],a:"edit"},
    {f:"جديد",k:["F2"],a:"newRec"},
    {f:"تكرار حقل (من السطر اللي فوق)",k:["Shift+F5"],hint:"في جداول الإدخال"},
    {f:"تكرار سجل (من السطر اللي فوق)",k:["Shift+F6"],hint:"في الخانات الفاضية"},
    {g:"الحفظ والترحيل"},
    {f:"حفظ",k:[C+"+S"],a:"save"},
    {f:"حفظ وترحيل",k:[C+"+Shift+S"],a:"savePost"},
    {g:"البحث والتحديث"},
    {f:"بحث في الشاشة / فتح الفلاتر",k:[C+"+F"],a:"search"},
    {f:"بحث سريع (شاشات / عملاء / أوامر)",k:["F3"],a:"quick"},
    {f:"تحديث الشاشة (تنفيذ استعلام)",k:["F8",C+"+F11"],a:"refresh"},
    {f:"ريفرش البرنامج كله",k:["F5"]},
    {g:"الطباعة والتصدير"},
    {f:"عرض PDF",k:[C+"+P"],a:"pdf"},
    {f:"طباعة على الطابعة على طول",k:[C+"+Shift+P"],a:"print",hint:"من غير ما يفتح العرض"},
    {f:"تصدير Excel",k:[C+"+Shift+E"],a:"excel"},
    {g:"عام"},
    {f:"إظهار المفاتيح",k:[C+"+K","F1"],a:"keys"},
    {f:"إغلاق النافذة المفتوحة",k:["Esc"]},
    {f:"تأكيد / حفظ النافذة المفتوحة",k:["Enter"]},
    {f:"الحقل التالي / السابق",k:["Tab","Shift+Tab"]},
    {f:"إخفاء / إظهار القائمة الجانبية",k:[C+"+B"],a:"sidebar"}
  ];
  window.igKeysList=LIST;

  /* ===== النافذة ===== */
  function css(){
    if(document.getElementById("igKeysCss")) return;
    var s=document.createElement("style"); s.id="igKeysCss";
    s.textContent=[
      "#igKeysBg{position:fixed;inset:0;z-index:100050;background:rgba(15,26,46,.45);display:none;align-items:center;justify-content:center;padding:16px;backdrop-filter:blur(2px)}",
      "#igKeysBg.on{display:flex}",
      "#igKeysBg .igk{direction:rtl;font-family:inherit;background:#fff;width:min(600px,100%);max-height:min(86vh,760px);display:flex;flex-direction:column;border-radius:16px;overflow:hidden;box-shadow:0 24px 60px rgba(15,26,46,.35);border:1px solid #e8d9a8}",
      "#igKeysBg .igk-hd{display:flex;align-items:center;gap:10px;padding:13px 16px;background:linear-gradient(135deg,#14243f,#1d3358);color:#fff;border-bottom:3px solid #D4A017}",
      "#igKeysBg .igk-ic{width:34px;height:34px;border-radius:10px;background:rgba(212,160,23,.16);border:1px solid rgba(240,193,75,.55);display:flex;align-items:center;justify-content:center;color:#f0c14b;flex:0 0 auto}",
      "#igKeysBg .igk-tt{flex:1;min-width:0}",
      "#igKeysBg .igk-tt b{display:block;font-size:16px;font-weight:700;color:#f0c14b;line-height:1.3}",
      "#igKeysBg .igk-tt span{display:block;font-size:11.5px;color:#c9d3e3;margin-top:1px}",
      "#igKeysBg .igk-x{width:32px;height:32px;border-radius:9px;border:1px solid rgba(255,255,255,.25);background:transparent;color:#fff;font-size:18px;line-height:1;cursor:pointer;flex:0 0 auto;padding:0}",
      "#igKeysBg .igk-x:hover{background:rgba(255,255,255,.1)}",
      "#igKeysBg .igk-sr{padding:10px 14px;background:#fffbef;border-bottom:1px solid #efe3bd;display:flex;align-items:center;gap:8px}",
      "#igKeysBg .igk-sr input{flex:1;min-width:0;height:36px;border:1px solid #e2cf93;border-radius:9px;padding:0 12px;font:inherit;font-size:13.5px;background:#fff;color:#1d2f4f;outline:none}",
      "#igKeysBg .igk-sr input:focus{border-color:#D4A017;box-shadow:0 0 0 3px rgba(212,160,23,.18)}",
      "#igKeysBg .igk-scr{font-size:11.5px;color:#7a6a36;white-space:nowrap}",
      "#igKeysBg .igk-bd{overflow:auto;flex:1;min-height:0}",
      "#igKeysBg table{width:100%;border-collapse:collapse;font-size:13.5px}",
      "#igKeysBg thead th{position:sticky;top:0;z-index:1;background:#f6e7b8;color:#4a3b0c;font-weight:700;font-size:12.5px;text-align:right;padding:8px 14px;border-bottom:1px solid #e2cf93}",
      "#igKeysBg thead th.k{text-align:left;width:42%}",
      "#igKeysBg tr.g td{background:#fbf7ea;color:#8a6d12;font-weight:700;font-size:12px;padding:7px 14px 5px;border-top:1px solid #f0e6c8;letter-spacing:.2px}",
      "#igKeysBg tr.r td{padding:7px 14px;border-bottom:1px solid #f1f3f7;color:#1d2f4f;vertical-align:middle}",
      "#igKeysBg tr.r td.k{text-align:left;white-space:nowrap}",
      "#igKeysBg tr.r .h{display:block;font-size:11px;color:#8a94a6;margin-top:1px}",
      "#igKeysBg tr.r.act{cursor:pointer}",
      "#igKeysBg tr.r.act:hover td{background:#fffaf0}",
      "#igKeysBg tr.r.off td{color:#9aa3b2}",
      "#igKeysBg tr.r.off kbd{opacity:.6}",
      "#igKeysBg .dot{display:inline-block;width:7px;height:7px;border-radius:50%;background:#cfd5df;margin-inline-start:7px;vertical-align:middle}",
      "#igKeysBg tr.r.on .dot{background:#16a34a;box-shadow:0 0 0 3px rgba(22,163,74,.14)}",
      "#igKeysBg kbd{display:inline-block;direction:ltr;font-family:Consolas,'SFMono-Regular',Menlo,monospace;font-size:12px;font-weight:600;color:#1d2f4f;background:linear-gradient(#fff,#f3f5f9);border:1px solid #cdd4df;border-bottom-width:2px;border-radius:6px;padding:2px 8px;margin:0 2px;min-width:22px;text-align:center}",
      "#igKeysBg .or{color:#9aa3b2;font-size:11px;margin:0 2px}",
      "#igKeysBg .igk-ft{display:flex;align-items:center;gap:10px;padding:10px 14px;border-top:1px solid #efe3bd;background:#fffdf6}",
      "#igKeysBg .igk-ft .lg{flex:1;font-size:11.5px;color:#6b7486;line-height:1.5}",
      "#igKeysBg .igk-ft .lg i{display:inline-block;width:7px;height:7px;border-radius:50%;background:#16a34a;margin:0 2px 0 4px;vertical-align:middle}",
      "#igKeysBg .igk-ok{height:36px;min-width:96px;border:0;border-radius:10px;background:linear-gradient(#f0c14b,#D4A017);color:#2a1f00;font:inherit;font-weight:700;font-size:14px;cursor:pointer;box-shadow:0 2px 0 #b8890f}",
      "#igKeysBg .igk-ok:hover{filter:brightness(1.04)}",
      "#igKeysBg .igk-none{padding:26px;text-align:center;color:#8a94a6}",
      "@media(max-width:600px){#igKeysBg{padding:8px}#igKeysBg table{font-size:13px}#igKeysBg tr.r td{padding:7px 10px}#igKeysBg .igk-scr{display:none}}",
      "html body:not(#_) .ap-bar .ig-keys-ap{flex:0 0 auto;width:30px;height:27px;padding:0;justify-content:center;box-sizing:border-box;margin-inline-end:4px}",
      ".ap-bar .ig-keys-ap svg{flex:0 0 auto;width:16px;height:16px}",
      "@media print{#igKeysBg,.ig-keys-ap{display:none!important}}"
    ].join("\n");
    document.head.appendChild(s);
  }
  var KB_SVG='<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2.5" y="6" width="19" height="12" rx="2.2"/><path d="M6 10h.01M9.5 10h.01M13 10h.01M16.5 10h.01M6.5 14h11"/></svg>';
  function esc(s){ return String(s).replace(/[&<>"]/g,function(c){ return {"&":"&amp;","<":"&lt;",">":"&gt;","\"":"&quot;"}[c]; }); }
  function kbdHtml(k){ return k.map(function(x){ return x.split("+").map(function(p){ return "<kbd>"+esc(p)+"</kbd>"; }).join("+"); }).join('<span class="or">أو</span>'); }
  function screenName(){
    var m=topModal(); if(m){ var h=m.querySelector(".mhead h3,.mhead .mt,.modal h3,.modal-title"); if(h&&txt(h)) return txt(h).slice(0,40); return "النافذة المفتوحة"; }
    var t=document.querySelector(".topbar h1,.topbar .title,#pageTitle"), v=t?txt(t):""; try{ if(currentPage==="dashboard"||/^(صباح|مساء)/.test(v)) return "لوحة التحكم"; }catch(e){} return v.slice(0,40);
  }
  function build(){
    css();
    var bg=document.getElementById("igKeysBg");
    if(bg) return bg;
    bg=document.createElement("div"); bg.id="igKeysBg"; bg.setAttribute("role","dialog"); bg.setAttribute("aria-modal","true"); bg.setAttribute("aria-label","مفاتيح الاختصارات");
    bg.innerHTML='<div class="igk"><div class="igk-hd"><div class="igk-ic">'+KB_SVG+'</div><div class="igk-tt"><b>مفاتيح الاختصارات</b><span>ثابتة في كل شاشات البرنامج</span></div><button type="button" class="igk-x" aria-label="إغلاق">×</button></div>'+
      '<div class="igk-sr"><input type="search" id="igKeysQ" autocomplete="off" placeholder="ابحث باسم الدالة أو المفتاح…"><span class="igk-scr" id="igKeysScr"></span></div>'+
      '<div class="igk-bd"><table><thead><tr><th>الدالة</th><th class="k">المفتاح</th></tr></thead><tbody id="igKeysBody"></tbody></table></div>'+
      '<div class="igk-ft"><div class="lg"><i></i>متاح في الشاشة الحالية · اضغط على السطر لتنفيذه</div><button type="button" class="igk-ok">موافق</button></div></div>';
    document.body.appendChild(bg);
    bg.addEventListener("mousedown",function(e){ if(e.target===bg) closeKeys(); });
    bg.querySelector(".igk-x").addEventListener("click",closeKeys);
    bg.querySelector(".igk-ok").addEventListener("click",closeKeys);
    bg.querySelector("#igKeysQ").addEventListener("input",paint);
    bg.querySelector("#igKeysBody").addEventListener("click",function(e){
      var tr=e.target.closest&&e.target.closest("tr.r.act"); if(!tr) return;
      var a=tr.getAttribute("data-a"); closeKeys();
      setTimeout(function(){ if(a!=="keys") ACT[a]&&ACT[a](false); },60);
    });
    bg.addEventListener("keydown",function(e){
      if(e.key==="Escape"||e.key==="Enter"){ e.preventDefault(); e.stopPropagation(); closeKeys(); }
      else if(e.key==="Tab"){ var f=[].slice.call(bg.querySelectorAll("input,button")).filter(vis); var i=f.indexOf(document.activeElement); if(e.shiftKey&&i<=0){ e.preventDefault(); f[f.length-1].focus(); } else if(!e.shiftKey&&i===f.length-1){ e.preventDefault(); f[0].focus(); } }
    });
    return bg;
  }
  var avail={};
  function norm(s){ return (window.igNormAr?window.igNormAr(s):String(s||"").toLowerCase()); }
  function paint(){
    var q=norm((document.getElementById("igKeysQ")||{}).value||"").trim(), body=document.getElementById("igKeysBody"); if(!body) return;
    var out=[], grp=null, grpShown=false;
    LIST.forEach(function(it){
      if(it.g){ grp=it.g; grpShown=false; return; }
      var hay=norm(it.f+" "+(it.hint||"")+" "+it.k.join(" ")+" "+grp);
      if(q&&hay.indexOf(q)<0) return;
      if(!grpShown){ out.push('<tr class="g"><td colspan="2">'+esc(grp)+'</td></tr>'); grpShown=true; }
      var on=it.a?!!avail[it.a]:null, cls="r"+(it.a&&on&&it.a!=="keys"?" act on":"")+(it.a&&!on?" off":"");
      out.push('<tr class="'+cls+'"'+(it.a?' data-a="'+it.a+'"':"")+(it.a?' title="'+(on?(it.a==="keys"?"":"اضغط لتنفيذه دلوقتي"):"مش متاح في الشاشة الحالية")+'"':"")+'><td>'+esc(it.f)+(it.a?'<span class="dot"></span>':"")+(it.hint?'<span class="h">'+esc(it.hint)+'</span>':"")+'</td><td class="k">'+kbdHtml(it.k)+'</td></tr>');
    });
    body.innerHTML=out.join("")||'<tr><td colspan="2" class="igk-none">مفيش اختصار بالاسم ده</td></tr>';
  }
  var backFocus=null;
  function openKeys(){
    if(!logged()) return;
    try{ if(cmdkOpen()) closeCmdk(); }catch(e){}
    avail={};
    Object.keys(ACT).forEach(function(a){ try{ avail[a]=!!ACT[a](true); }catch(e){ avail[a]=false; } });
    avail.keys=true;
    var bg=build(); backFocus=document.activeElement;
    var q=bg.querySelector("#igKeysQ"); q.value="";
    var sn=screenName(); bg.querySelector("#igKeysScr").textContent=sn?("الشاشة: "+sn):"";
    paint(); bg.classList.add("on");
    setTimeout(function(){ try{ q.focus({preventScroll:true}); }catch(e){} },30);
  }
  function closeKeys(){
    var bg=document.getElementById("igKeysBg"); if(!bg||!bg.classList.contains("on")) return;
    bg.classList.remove("on");
    if(backFocus&&backFocus.isConnected) try{ backFocus.focus({preventScroll:true}); }catch(e){}
    backFocus=null;
  }
  function toggleKeys(){ if(keysOpen()) closeKeys(); else openKeys(); }
  window.igKeysOpen=openKeys; window.igKeysClose=closeKeys; window.igKeysAct=ACT;
  window.showShortcutsHelp=openKeys;

  /* ===== الكيبورد ===== */
  var MAP={"C:K":"keys","N:F1":"keys","C:H":"keys",
    "C:S":"save","CS:S":"savePost","C:P":"pdf","CS:P":"print","CS:E":"excel",
    "C:Down":"addRec","C:Up":"delRow","C:E":"edit","N:F2":"newRec",
    "C:F":"search","N:F3":"quick","C:F11":"refresh","C:B":"sidebar"};
  function stop(e){ e.preventDefault(); e.stopPropagation(); if(e.stopImmediatePropagation) e.stopImmediatePropagation(); }
  window.addEventListener("keydown",function(e){
    if(e.isComposing||!logged()) return;
    var mod=e.ctrlKey||e.metaKey, code=e.code||"", key=e.key||"";
    var name=/^Key[A-Z]$/.test(code)?code.slice(3):/^F\d+$/.test(key)?key:key==="ArrowDown"?"Down":key==="ArrowUp"?"Up":"";
    var pre=(mod?"C":"")+(e.shiftKey?"S":"")+(e.altKey?"A":"");
    var a=name?MAP[(pre||"N")+":"+name]:null;
    var t=e.target;

    /* نافذة المفاتيح مفتوحة */
    if(keysOpen()){
      if(a==="keys"){ stop(e); closeKeys(); return; }
      if(mod&&/^(S|P)$/.test(code.slice(3))){ stop(e); }
      return;
    }
    /* رسالة تأكيد من البرنامج مفتوحة: سيبها تشتغل لوحدها، بس امنع طباعة/حفظ المتصفح */
    if(appDialog()){
      if(mod&&(code==="KeyP"||code==="KeyS")) stop(e);
      /* «تعديلات غير محفوظة»: Ctrl+S = «حفظ والخروج» */
      if(mod&&code==="KeyS"&&!e.shiftKey&&!e.repeat){ var sb=pick(appDialog(),R.save); if(sb) press(sb); }
      return;
    }
    /* البحث السريع مفتوح */
    if(cmdkOpen()){
      if(a==="keys"){ stop(e); try{ closeCmdk(); }catch(_){ } openKeys(); return; }
      if(a==="quick"){ stop(e); try{ closeCmdk(); }catch(_){ } return; }
      if(mod&&(code==="KeyP"||code==="KeyS")) stop(e);
      return;
    }

    /* تكرار حقل / سجل */
    if(e.shiftKey&&!mod&&!e.altKey&&(key==="F5"||key==="F6")&&inGrid(t)){
      if(key==="F5"){ stop(e); if(!e.repeat) dupField(t); return; }
      if(key==="F6"){ stop(e); if(!e.repeat) dupRecord(t); return; }
    }
    if(!a) return;
    if(e.repeat&&a!=="addRec") { if(a!=="keys") stop(e); return; }
    if(a==="search"){ if(ACT.search(true)){ stop(e); ACT.search(false,e); } return; } /* مفيش بحث في الشاشة: سيب بحث المتصفح */
    if(a==="sidebar"&&typingIn(t)) return;
    stop(e);
    try{ ACT[a](false); }catch(err){ console.warn("igKeys",a,err); }
  },true);

  /* الأسهم في جداول الإدخال (بعد أي قائمة اختيار مفتوحة) */
  window.addEventListener("keydown",function(e){
    if(e.defaultPrevented||e.isComposing||!logged()) return;
    if(e.ctrlKey||e.metaKey||e.altKey||e.shiftKey) return;
    if(e.key!=="ArrowDown"&&e.key!=="ArrowUp") return;
    if(keysOpen()||cmdkOpen()||appDialog()) return;
    var t=e.target; if(!t||!t.closest) return;
    var dir=e.key==="ArrowDown"?1:-1;
    if(t.matches&&t.matches("tr[tabindex]")){
      var rows=visRows(t).filter(function(r){ return r.hasAttribute("tabindex"); }), i=rows.indexOf(t), n=rows[i+dir];
      if(n){ e.preventDefault(); n.focus(); }
      return;
    }
    if(!inGrid(t)||t.tagName==="TEXTAREA"||t.tagName==="SELECT") return;
    if(t.getAttribute("aria-expanded")==="true"||t.getAttribute("list")) return;
    if(/date|time|month|week|color|range/.test(t.type||"")) return;
    if(moveRow(t,dir)) e.preventDefault();
  },false);

  /* ===== زرار في الشريط الكحلي (كمبيوتر) ===== */
  function addBtn(){
    var bar=document.getElementById("apBar"); if(!bar||document.getElementById("igKeysAp")) return;
    var ref=document.getElementById("igSrfAp")||bar.querySelector(".ap-act"); if(!ref) return;
    css();
    var b=document.createElement("button"); b.type="button"; b.id="igKeysAp"; b.className="ap-act ig-keys-ap";
    b.title="مفاتيح الاختصارات ("+C+"+K)"; b.setAttribute("aria-label","مفاتيح الاختصارات");
    b.innerHTML=KB_SVG; b.addEventListener("click",function(){ openKeys(); });
    ref.parentNode.insertBefore(b,ref.nextSibling);
  }
  /* زرار البحث السريع في القائمة الجانبية: الاختصار بقى F3 */
  function fixLabels(){
    [].forEach.call(document.querySelectorAll(".aside-search kbd"),function(k){ if(k.textContent!=="F3") k.textContent="F3"; });
    var tc=document.getElementById("tbCust"); if(tc&&/Ctrl\+K/.test(tc.title)) tc.title=tc.title.replace("Ctrl+K","F3");
  }
  var mo=null;
  function watch(){
    try{ addBtn(); fixLabels(); }catch(e){}
    var bar=document.getElementById("apBar");
    if(bar&&!mo&&window.MutationObserver){ mo=new MutationObserver(function(){ if(!document.getElementById("igKeysAp")) setTimeout(function(){ try{ addBtn(); }catch(e){} },0); }); mo.observe(bar,{childList:true}); }
  }
  if(document.readyState==="loading") document.addEventListener("DOMContentLoaded",watch); else watch();
  var tries=0; (function arm(){ try{ addBtn(); fixLabels(); }catch(e){} if(++tries<30) setTimeout(arm,1000); })();
})();
