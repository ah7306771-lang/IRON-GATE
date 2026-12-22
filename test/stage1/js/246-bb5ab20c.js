
(function(){
  "use strict";
  /* gz97 — شاشة «هيكل دليل الحسابات»: عرض/تعديل/تحقق حيّ + حفظ في الداتابيز */
  if(window.__igLvInit) return; window.__igLvInit=1;
  var TBL="gl_account_levels";
  window.igLvState={rows:[],codeLen:12,loaded:false,dbMissing:false,hasRows:false,empty:false,readErr:"",saving:false,msg:""};
  function seed(){
    return [
      {level_no:1,name_ar:"المستوي الاول",name_en:"First level",pos_from:1,pos_to:1},
      {level_no:2,name_ar:"المستوي الثاني",name_en:"Second level",pos_from:2,pos_to:2},
      {level_no:3,name_ar:"المستوي الثالث",name_en:"L 3",pos_from:3,pos_to:4},
      {level_no:4,name_ar:"المستوي الرابع",name_en:"L 4",pos_from:5,pos_to:6},
      {level_no:5,name_ar:"المستوي الخامس",name_en:"L5",pos_from:7,pos_to:8},
      {level_no:6,name_ar:"المستوي السادس",name_en:"L6",pos_from:9,pos_to:12}
    ];
  }
  /* gz100 — قفل الهيكل: ممنوع التعديل لو المستويات اتعمل عليها حسابات/مراكز */
  function _igLockTbl(kind){ return kind==="cc" ? "gl_cost_centers" : "gl_accounts"; }
  function _igLockCo(){ return (typeof CUR_CO!=="undefined"&&CUR_CO)?CUR_CO:"01"; }
  function _igLockLoad(kind, cb){
    var g=window.__igLock=window.__igLock||{};
    if(g[kind]&&g[kind].checked) return;
    g[kind]={checked:false,busy:true,count:null,error:null};
    try{
      sb.from(_igLockTbl(kind)).select("id",{count:"exact",head:true}).eq("company_id",_igLockCo()).then(function(r){
        if(r&&r.error) g[kind]={checked:true,busy:false,count:null,error:(r.error.message||"err")};
        else g[kind]={checked:true,busy:false,count:(typeof r.count==="number")?r.count:((r&&r.data)?r.data.length:0),error:null};
        if(cb) cb();
      },function(e){ g[kind]={checked:true,busy:false,count:null,error:String(e)}; if(cb) cb(); });
    }catch(e){ g[kind]={checked:true,busy:false,count:null,error:String(e)}; if(cb) cb(); }
  }
  function _igLockState(kind,rowsExist){
    var g=window.__igLock||{}, x=g[kind];
    if(!x||!x.checked) return {locked:false,unknown:true,count:null,rowsExist:!!rowsExist};
    if(x.error) return {locked:false,unknown:true,count:null,error:x.error,rowsExist:!!rowsExist};
    var n=(x.count||0);
    /* gz101 — القفل = الهيكل مسجّل بالفعل (+ فيه حسابات). لو مفيش صفوف مسجّلة، أول حفظ مسموح
       حتى لو الحسابات موجودة، عشان الهيكل يتسجّل مرة واحدة بدل ما يبقى مقفول للأبد. */
    return {locked:(n>0&&!!rowsExist),unknown:false,count:n,rowsExist:!!rowsExist};
  }

  /* gz101 — تمييز «الجدول نفسه مش موجود» عن أي خطأ قراءة تاني (صلاحية/شبكة/RLS) */
  function _igIsMissing(m){ return /does not exist|schema cache|42P01|PGRST20[45]|not find the table/i.test(String(m||"")); }
  function _igLockRecheck(kind){
    return new Promise(function(res){
      try{
        sb.from(_igLockTbl(kind)).select("id",{count:"exact",head:true}).eq("company_id",_igLockCo()).then(function(r){
          if(r&&r.error) return res(null);
          res((typeof r.count==="number")?r.count:((r&&r.data)?r.data.length:0));
        },function(){ res(null); });
      }catch(e){ res(null); }
    });
  }

  /* gz101 — حماية الحفظ: بنعيد الفحص على السيرفر قبل أي كتابة
     (عدد الحسابات/المراكز + هل الهيكل مسجّل بالفعل) عشان تاب قديم ميفوتش */
  function _igSaveGuard(co,kind){
    return new Promise(function(res){
      var o={accts:null,lvlRows:null,acctErr:false,lvlErr:null}, left=2;
      function done(){ left--; if(left<=0) res(o); }
      try{
        sb.from(_igLockTbl(kind)).select("id",{count:"exact",head:true}).eq("company_id",co).then(function(r){
          if(r&&r.error){ o.acctErr=true; } else { o.accts=(typeof r.count==="number")?r.count:((r&&r.data)?r.data.length:0); }
          done();
        },function(){ o.acctErr=true; done(); });
      }catch(e){ o.acctErr=true; done(); }
      try{
        sb.from(TBL).select("level_no",{count:"exact",head:true}).eq("company_id",co).then(function(r){
          if(r&&r.error){ o.lvlErr=String(r.error.message||r.error.code||"err"); }
          else { o.lvlRows=(typeof r.count==="number")?r.count:((r&&r.data)?r.data.length:0); }
          done();
        },function(e){ o.lvlErr=String((e&&e.message)||e); done(); });
      }catch(e){ o.lvlErr=String((e&&e.message)||e); done(); }
    });
  }

  window.igLvSeed=function(){ var s=window.igLvState; s.rows=seed(); s.codeLen=12; s.msg=""; igLvRefresh(); };
  window.igLvMax=function(){ var s=window.igLvState; return (s&&s.rows&&s.rows.length)?s.rows.length:6; };
  window.igLvLoad=function(){
    var s=window.igLvState;
    if(s.loadTried) return; s.loadTried=true;
    if(typeof sb==="undefined"||!sb){ s.rows=seed(); return; }
    var co=(typeof CUR_CO!=="undefined"&&CUR_CO)?CUR_CO:"01";
    sb.from(TBL).select("*").eq("company_id",co).order("level_no").then(function(r){
      if(r&&r.error){ s.dbMissing=true; s.readErr=String((r.error&&(r.error.message||r.error.code))||"err"); s.hasRows=false; s.empty=false; s.rows=seed(); }
      else if(r&&r.data&&r.data.length){
        s.hasRows=true; s.dbMissing=false; s.empty=false;
        s.rows=r.data.map(function(x){return {level_no:Number(x.level_no),name_ar:(x.name_ar||x.level_name||""),name_en:x.name_en||"",pos_from:Number(x.pos_from),pos_to:Number(x.pos_to)}}).sort(function(a,b){return a.level_no-b.level_no});
        s.codeLen=Number(r.data[0].code_len)||12;
      } else { s.empty=true; s.hasRows=false; s.dbMissing=false; s.rows=seed(); }
      try{ if(window.glRender) glRender(); }catch(e){}
    },function(){ s.dbMissing=true; s.readErr="network"; s.hasRows=false; s.empty=false; s.rows=seed(); try{ if(window.glRender) glRender(); }catch(e){} });
  };
  window.igLvSet=function(i,f,val){
    var s=window.igLvState; if(!s.rows[i]) return;
    if(f==="name_ar"||f==="name_en") s.rows[i][f]=String(val);
    else s.rows[i][f]=parseInt(String(val).replace(/[^\d]/g,""),10)||0;
    s.msg=""; igLvRefresh();
  };
  window.igLvSetLen=function(val){
    var s=window.igLvState;
    s.codeLen=parseInt(String(val).replace(/[^\d]/g,""),10)||0;
    s.msg=""; igLvRefresh();
  };
  window.igLvAdd=function(){
    var s=window.igLvState, last=s.rows[s.rows.length-1]||{pos_to:0};
    s.rows.push({level_no:s.rows.length+1,name_ar:"المستوي "+(s.rows.length+1),name_en:"L"+(s.rows.length+1),
                 pos_from:(Number(last.pos_to)||0)+1,pos_to:(Number(last.pos_to)||0)+1});
    s.msg=""; try{glRender()}catch(e){}
  };
  window.igLvDel=function(i){
    var s=window.igLvState;
    if(s.rows.length<=1) return;
    s.rows.splice(i,1); s.rows.forEach(function(r,n){ r.level_no=n+1; });
    s.msg=""; try{glRender()}catch(e){}
  };
  function check(){
    var s=window.igLvState, rows=s.rows, errs=[], len=s.codeLen||0, used=0;
    if(!(len>=4&&len<=24)) errs.push("طول كود الحساب لازم يكون بين 4 و24 خانة");
    rows.forEach(function(r,i){
      var n=i+1,f=Number(r.pos_from)||0,t=Number(r.pos_to)||0;
      if(!f||!t) errs.push("المستوى "+n+": لازم تحدد البداية والنهاية");
      if(f&&t&&t<f) errs.push("المستوى "+n+": النهاية ("+t+") أصغر من البداية ("+f+")");
      if(f<1) errs.push("المستوى "+n+": البداية لازم تبدأ من 1");
      if(!String(r.name_ar||"").trim()) errs.push("المستوى "+n+": الاسم العربي فاضي");
      used += (t>=f&&f>=1)?(t-f+1):0;
    });
    // تغطية كل خانة: بيحدد الفجوات والتداخل بأرقام الخانات بالظبط
    var cover=new Array(len+2).fill(0);
    rows.forEach(function(r){
      var f=Number(r.pos_from)||0,t=Number(r.pos_to)||0;
      for(var p=f;p<=t&&p<=len;p++){ if(p>=1) cover[p]=(cover[p]||0)+1; }
    });
    var gaps=[],ovl=[];
    for(var q=1;q<=len;q++){ if(!cover[q]) gaps.push(q); else if(cover[q]>1) ovl.push(q); }
    if(gaps.length) errs.push("خانات غير مخصصة: "+gaps.join("، "));
    if(ovl.length) errs.push("خانات متداخلة (أكتر من مستوى عليها): "+ovl.join("، "));
    if(used>len) errs.push("إجمالي الخانات المستخدمة ("+used+") أكبر من طول الكود ("+len+")");
    else if(used<len && !errs.length) errs.push("فيه "+(len-used)+" خانة غير مخصصة");
    return {ok:errs.length===0,errs:errs,used:used,remain:Math.max(0,len-used)};
  }
  window.igLvCheck=check;
  function esc(v){ return (typeof glEsc==="function")?glEsc(v):String(v==null?"":v); }
  function segHtml(){
    var s=window.igLvState, len=s.codeLen||12, sample="340301020001", out=[], marks=[];
    s.rows.forEach(function(r,i){
      var f=Number(r.pos_from)||0,t=Number(r.pos_to)||0;
      if(f>=1&&t>=f&&t<=len) marks.push({lvl:i+1,f:f,t:t});
    });
    for(var p=1;p<=len;p++){
      var m=marks.filter(function(x){return p>=x.f&&p<=x.t})[0];
      var ch=sample[p-1]||"0";
      out.push('<span class="ig-lv-digit'+(m?' ig-lv-l'+Math.min(m.lvl,4):'')+'">'+ch+'</span>');
    }
    var legend=marks.map(function(m){return '<span class="ig-lv-leg ig-lv-l'+Math.min(m.lvl,4)+'">L'+m.lvl+' · '+m.f+(m.t!==m.f?('–'+m.t):'')+'</span>'}).join("");
    return '<div class="ig-lv-prev"><b dir="ltr">'+out.join("")+'</b><div class="ig-lv-legs">'+legend+'</div></div>';
  }
  window.igLvRefresh=function(){
    var s=window.igLvState, v=check();
    try{
      s.rows.forEach(function(r,i){
        var el=document.getElementById("igLvLen"+(i+1));
        var f=Number(r.pos_from)||0,t=Number(r.pos_to)||0;
        if(el) el.textContent=(t>=f&&f>=1)?(t-f+1):"—";
      });
      var tot=document.getElementById("igLvTotals");
      if(tot) tot.innerHTML='<span>إجمالي عدد الحقول التي تم تخصيصها: <b>'+v.used+'</b></span><span>الحقول المتبقية: <b style="color:'+(v.remain?"#b45309":"#166534")+'">'+v.remain+'</b></span>';
      var er=document.getElementById("igLvErr");
      if(er) er.innerHTML=v.ok?'<div class="ig-lv-ok">✓ الهيكل سليم ومطابق لطول الكود ('+s.codeLen+' خانة)</div>':v.errs.map(function(e){return '<div class="ig-lv-e">• '+e+'</div>'}).join("");
      var bt=document.getElementById("igLvSave");
      if(bt){ bt.disabled=!v.ok||s.saving; bt.style.opacity=v.ok?1:.55; }
      var pv=document.getElementById("igLvPrevWrap");
      if(pv) pv.innerHTML=segHtml();
    }catch(e){}
  };
  window.igLvSave=function(){
    var s=window.igLvState, v=check();
    if(!v.ok) return toast("الهيكل فيه أخطاء — صلّحها الأول","err");
    if(typeof sb==="undefined"||!sb) return toast("مفيش اتصال","err");
    var co=(typeof CUR_CO!=="undefined"&&CUR_CO)?CUR_CO:"01";
    s.saving=true; igLvRefresh();
    /* حماية من تابات قديمة: بنعيد الفحص على السيرفر قبل أي كتابة */
    _igSaveGuard(co,"ac").then(function(g){
      if(g.acctErr){ s.saving=false; igLvRefresh(); return toast("تعذر التحقق من عدد الحسابات — الحفظ اتوقف","err"); }
      /* جدول الهيكل نفسه لو مش موجود → مفيش هيكل مسجّل، والحفظ هيعرض خطأه بنفسه.
         أي فشل تاني في الفحص → الحفظ يتوقف (مفيش كتابة وإحنا مش متأكدين). */
      if(g.lvlErr){
        var miss=/does not exist|schema cache|42P01|PGRST20[45]|not find the table/i.test(g.lvlErr);
        if(!miss){ s.saving=false; igLvRefresh(); return toast("تعذر التحقق من الهيكل المسجّل — الحفظ اتوقف","err"); }
        g.lvlRows=0;
      }
      var rowsExist=(g.lvlRows||0)>0;
      if(rowsExist&&(g.accts||0)>0){
        window.__igLock=window.__igLock||{}; window.__igLock.ac={checked:true,busy:false,count:g.accts,error:null};
        s.hasRows=true; s.saving=false; igLvRefresh(); try{glRender()}catch(e){}
        return toast("الهيكل مقفول — عليه "+g.accts+" حساب. التعديل غير مسموح","err");
      }
      _igLvWrite(co);
    });
  };
  function _igLvWrite(co){
    var s=window.igLvState;
    sb.from(TBL).delete().eq("company_id",co).then(function(d){
      if(d&&d.error){ s.saving=false; s.dbMissing=true; igLvRefresh(); return toast("تعذر الحفظ: جدول "+TBL+" مش موجود — شغّل سكربت الهيكل","err"); }
      var rows=s.rows.map(function(r,i){
        var f=Number(r.pos_from)||0,t=Number(r.pos_to)||0;
        return {company_id:co,level_no:i+1,
                digits_count:Math.max(0,t-f+1),   /* العمود القديم NOT NULL */
                level_name:r.name_ar,             /* العمود القديم NOT NULL */
                name_ar:r.name_ar,name_en:r.name_en,
                pos_from:f,pos_to:t,code_len:s.codeLen};
      });
      sb.from(TBL).insert(rows).then(function(r2){
        s.saving=false;
        if(r2&&r2.error){ igLvRefresh(); return toast("تعذر الحفظ: "+(r2.error.message||""),"err"); }
        s.dbMissing=false; s.empty=false; s.hasRows=true; s.msg="تم الحفظ على السيرفر ("+rows.length+" مستوى)";
        if(window.__igLock) window.__igLock.ac={checked:false,busy:true,count:null,error:null}; igLvRefresh();
        toast("✓ تم حفظ هيكل دليل الحسابات","ok"); try{ if(window.glRender) glRender(); }catch(e){}
      },function(e2){ s.saving=false; igLvRefresh(); toast("تعذر الحفظ: "+((e2&&e2.message)||e2),"err"); });
    },function(){ s.saving=false; igLvRefresh(); toast("تعذر الحفظ — تحقق من الاتصال","err"); });
  }
  window.glRenderLevels=function(){
    var s=window.igLvState;
    if(!s.loaded){ s.rows=seed(); s.loaded=true; igLvLoad(); }
    if(!s.rows.length) s.rows=seed();
    var v=check();
    var LK=_igLockState("ac",!!s.hasRows);
    if(LK.unknown){ _igLockLoad("ac", function(){ try{glRender()}catch(e){} }); }
    var readBad=!!(s.dbMissing&&!_igIsMissing(s.readErr));
    var canM=((typeof glCan==="function")?glCan("manage"):true)&&!LK.locked&&!readBad;
    var lockBar=LK.locked?('<div class="ig-lv-lock">🔒 الهيكل مقفول — عليه <b>'+LK.count+'</b> حساب. تعديل الهيكل بعد إنشاء حسابات غير مسموح.</div>')
                        :(LK.unknown?'<div class="ig-lv-lock ig-lv-lockq">… جاري التحقق من عدد الحسابات</div>'
                        :((s.empty&&(LK.count||0)>0)?'<div class="ig-lv-lock ig-lv-lockq">⚠ فيه <b>'+LK.count+'</b> حساب بالفعل والهيكل لسه مش مسجّل — سجّله مرة واحدة، وبعد الحفظ هيتقفل التعديل.</div>':''));
    var head=lockBar+'<div class="ig-lv-head"><div class="ig-lv-title">🏗 هيكل دليل الحسابات</div>'
      +'<div class="ig-lv-codelen"><label>طول كود الحساب</label><input id="igLvCodeLen" type="number" min="4" max="24" value="'+s.codeLen+'" '+(canM?'oninput="igLvSetLen(this.value)"':'disabled')+'></div>'
      +(canM?'<button class="btn primary" id="igLvSave" onclick="igLvSave()">💾 حفظ الهيكل</button>':'')
      +(canM?'<button class="btn ghost" onclick="igLvAdd()">＋ إضافة مستوى</button>':'')
      +(canM?'<button class="btn ghost" onclick="igLvSeed()">استعادة الافتراضي</button>':'')+'</div>';
    if(readBad) head+='<div class="ig-lv-lock ig-lv-readerr">⚠ تعذر قراءة الهيكل من السيرفر — '+(esc(s.readErr)||'خطأ غير معروف')+'. الشاشة للعرض بس والحفظ متوقف لحد ما القراءة تنجح.</div>';
    else if(s.dbMissing) head+='<div class="ig-lv-warn">⚠ جدول <b dir="ltr">'+TBL+'</b> لسه مش موجود على السيرفر — شغّل سكربت الهيكل ثم اضغط «حفظ الهيكل».</div>';
    else if(s.empty&&!s.msg) head+='<div class="ig-lv-warn">⚠ الهيكل لسه مش مسجّل على السيرفر — دي القيم الافتراضية. راجعها وبعدين اضغط «حفظ الهيكل» لتسجيلها لأول مرة.</div>';
    else if(s.msg) head+='<div class="ig-lv-ok">✓ '+esc(s.msg)+'</div>';
    var body=s.rows.map(function(r,i){
      var f=Number(r.pos_from)||0,t=Number(r.pos_to)||0,len=(t>=f&&f>=1)?(t-f+1):"—";
      var dis=canM?"":"disabled";
      return '<div class="ig-lv-row">'
        +'<div class="ig-lv-c1"><span class="ig-lv-n">'+(i+1)+'</span><small class="ig-lv-mlbl">المستوى</small></div>'
        +'<div class="ig-lv-c2"><input class="inp" value="'+esc(r.name_ar)+'" '+dis+' oninput="igLvSet('+i+',\'name_ar\',this.value)" placeholder="اسم المستوى بالعربي"><small class="ig-lv-mlbl">الاسم بالعربي</small></div>'
        +'<div class="ig-lv-c3"><input class="inp" dir="ltr" value="'+esc(r.name_en)+'" '+dis+' oninput="igLvSet('+i+',\'name_en\',this.value)" placeholder="English name"><small class="ig-lv-mlbl">English</small></div>'
        +'<div class="ig-lv-c4"><input class="inp" type="number" min="1" value="'+(r.pos_from||"")+'" '+dis+' oninput="igLvSet('+i+',\'pos_from\',this.value)"><small class="ig-lv-mlbl">من</small></div>'
        +'<div class="ig-lv-c5"><input class="inp" type="number" min="1" value="'+(r.pos_to||"")+'" '+dis+' oninput="igLvSet('+i+',\'pos_to\',this.value)"><small class="ig-lv-mlbl">إلى</small></div>'
        +'<div class="ig-lv-c6"><b id="igLvLen'+(i+1)+'">'+len+'</b><small class="ig-lv-mlbl">الطول</small></div>'
        +(canM?'<div class="ig-lv-c7"><button class="btn ghost sm" title="حذف المستوى" onclick="igLvDel('+i+')" style="color:#b91c1c;border-color:#fecaca">🗑</button></div>':'')
        +'</div>';
    }).join("");
    var header='<div class="ig-lv-hrow"><div class="ig-lv-c1">م</div><div class="ig-lv-c2">اسم المستوى (عربي)</div><div class="ig-lv-c3">اسم المستوى (English)</div><div class="ig-lv-c4">حقل البداية</div><div class="ig-lv-c5">حقل النهاية</div><div class="ig-lv-c6">الطول</div><div class="ig-lv-c7"></div></div>';
    var totals='<div class="ig-lv-totals" id="igLvTotals"><span>إجمالي عدد الحقول التي تم تخصيصها: <b>'+v.used+'</b></span><span>الحقول المتبقية: <b style="color:'+(v.remain?"#b45309":"#166534")+'">'+v.remain+'</b></span></div>';
    var errs='<div id="igLvErr">'+(v.ok?'<div class="ig-lv-ok">✓ الهيكل سليم ومطابق لطول الكود ('+s.codeLen+' خانة)</div>':v.errs.map(function(e){return '<div class="ig-lv-e">• '+e+'</div>'}).join(""))+'</div>';
    var prev='<div class="ig-lv-prevwrap"><div class="ig-lv-sub">معاينة على كود حقيقي (340301020001):</div><div id="igLvPrevWrap">'+segHtml()+'</div></div>';
    return head+'<div class="ig-lv-table">'+header+body+'</div>'+totals+errs+prev
      +'<div class="ig-lv-note">الهيكل ده هو المرجع اللي التطبيق بيستخدمه في توليد كود الحساب الفرعي وتحديد أقصى مستوى. تغييره بيأثر على <b>الأكواد الجديدة بس</b> — الأكواد الموجودة بتفضل زي ما هي.</div>';
  };
})();
