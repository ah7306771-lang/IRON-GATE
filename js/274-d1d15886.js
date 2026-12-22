
(function(){
  "use strict";
  /* igCc2 — شجرة مراكز التكلفة بنفس شكل وتشغيل شجرة الحسابات + تكويد تلقائي حسب الهيكل */
  if(window.__igCc2) return; window.__igCc2=1;
  var esc=function(v){ return (typeof glEsc==="function")?glEsc(v):String(v==null?"":v).replace(/[&<>"']/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]}); };
  var num=function(v){ return (typeof glNum==="function")?glNum(v):(Number(v)||0).toFixed(2); };
  var can=function(){ try{ return glCan("manage"); }catch(e){ return false; } };
  window.__igCcClosed=window.__igCcClosed||new Set();
  var addMode=false;

  function centers(){ return (typeof glState!=="undefined"&&glState&&glState.centers)||[]; }
  function lv(){
    var s=window.igCcLvState;
    if(!s||!s.rows||!s.rows.length){ try{ igCcLvLoad(); }catch(e){} return null; }
    return s;
  }
  function lvRow(s,l){ return s.rows.filter(function(r){return Number(r.level_no)===Number(l)})[0]||null; }
  function lvMax(){ var s=lv(); return s?s.rows.length:4; }
  function lvName(l){ var s=lv(),r=s&&lvRow(s,l); return r&&r.name_ar?r.name_ar:""; }
  function lvlOf(a){ return Number(a&&a.level_no)||((typeof igCcLvlOf==="function")?igCcLvlOf(a&&a.center_code,1):1); }

  /* الأب: parent_id من قاعدة البيانات، ولو ناقص نستنتجه من الكود والهيكل */
  function maps(all){
    var byId=new Map(),byCode=new Map();
    all.forEach(function(a){ byId.set(String(a.id),a); byCode.set(String(a.dimension_no||1)+"|"+String(a.center_code),a); });
    var parOf=function(a){
      if(a.parent_id&&byId.has(String(a.parent_id))) return byId.get(String(a.parent_id));
      var pc=(typeof igCcParentOf==="function")?igCcParentOf(String(a.center_code||"")):null;
      if(pc){ var p=byCode.get(String(a.dimension_no||1)+"|"+pc); if(p&&String(p.id)!==String(a.id)) return p; }
      return null;
    };
    var kids=new Map(),roots=[];
    all.forEach(function(a){ var p=parOf(a); if(p){ var k=String(p.id); if(!kids.has(k)) kids.set(k,[]); kids.get(k).push(a); } else roots.push(a); });
    var cmp=function(x,y){ return String(x.center_code).localeCompare(String(y.center_code),"en",{numeric:true}); };
    kids.forEach(function(v){v.sort(cmp)}); roots.sort(cmp);
    return {byId:byId,parOf:parOf,kids:kids,roots:roots};
  }
  function pathOf(M,a){ var out=[],cur=a,g=0; while(cur&&g++<12){ out.unshift(cur); cur=M.parOf(cur); } return out; }

  /* التكويد التلقائي: الرقم اللي عليه الدور تحت الأب حسب الهيكل */
  function nextCode(parent){
    var s=lv(); if(!s) throw new Error("هيكل مراكز التكلفة لسه بيتحمّل — جرّب تاني بعد ثانية");
    var len=Number(s.codeLen)||9, level=parent?lvlOf(parent)+1:1;
    if(level>s.rows.length) throw new Error("المركز ده في آخر مستوى في الهيكل ومينفعش يتعمل تحته مراكز");
    var r=lvRow(s,level); if(!r) throw new Error("المستوى "+level+" مش متعرّف في هيكل مراكز التكلفة");
    var f=Number(r.pos_from),t=Number(r.pos_to),w=t-f+1;
    if(!(f>=1&&t>=f&&t<=len)) throw new Error("هيكل المستوى "+level+" مش سليم — راجع شاشة هيكل مراكز التكلفة");
    var prefix="";
    if(parent){
      var pc=String(parent.center_code||"");
      if(!new RegExp("^\\d{"+len+"}$").test(pc)) throw new Error("كود المركز الأب لازم يكون "+len+" رقم علشان التكويد التلقائي");
      prefix=pc.slice(0,f-1);
    }
    var dim=String((parent&&parent.dimension_no)||1), n=0;
    centers().forEach(function(c){
      var cc=String(c.center_code||"");
      if(String(c.dimension_no||1)!==dim||cc.length!==len||!/^\d+$/.test(cc)) return;
      if(cc.slice(0,f-1)!==prefix) return;
      var v=parseInt(cc.slice(f-1,t),10); if(v>n) n=v;
    });
    var nx=n+1;
    if(String(nx).length>w) throw new Error("خلصت أرقام المستوى "+level+" تحت المركز ده ("+w+" خانة)");
    var code=prefix+String(nx).padStart(w,"0")+new Array(len-t+1).join("0");
    return {code:code,level:level,dim:Number(dim)};
  }
  window.igCcNextCode=nextCode;

  function balance(M,a){
    var ids=new Set(),walk=function(x){ ids.add(String(x.id)); (M.kids.get(String(x.id))||[]).forEach(walk); }; walk(a);
    var eMap={}; (glState.entries||[]).forEach(function(e){ if(e.status==="posted") eMap[e.id]=e; });
    var dr=0,cr=0,n=0,seen=new Set();
    (glState.lines||[]).forEach(function(l){
      var c1=l.cost_center_1_id||l.cost_center_id, c2=l.cost_center_2_id;
      if(!((c1&&ids.has(String(c1)))||(c2&&ids.has(String(c2))))) return;
      if(!eMap[l.entry_id]) return;
      if(l.id!=null){ var k=String(l.id); if(seen.has(k)) return; seen.add(k); }
      dr+=Number(l.debit||0); cr+=Number(l.credit||0); n++;
    });
    return {dr:dr,cr:cr,net:dr-cr,n:n};
  }

  function selected(){ var id=window.__igCcSel?String(window.__igCcSel):""; return id?centers().filter(function(c){return String(c.id)===id})[0]||null:null; }

  function filtered(all,M,q){
    if(!q) return null;
    var hit=new Set(),matched=[];
    all.forEach(function(a){ if(String(a.center_code||"").toLowerCase().indexOf(q)>=0||String(a.center_name||"").toLowerCase().indexOf(q)>=0){ hit.add(String(a.id)); matched.push(String(a.id)); } });
    matched.forEach(function(id){ var cur=M.byId.get(id),g=0; while(cur&&g++<12){ cur=M.parOf(cur); if(cur) hit.add(String(cur.id)); } });
    var addDesc=function(id,d){ if(d>12) return; (M.kids.get(id)||[]).forEach(function(k){ hit.add(String(k.id)); addDesc(String(k.id),d+1); }); };
    matched.forEach(function(id){ addDesc(id,0); });
    return hit;
  }

  function iconBtn(ico,label,fn,disabled,danger){
    return '<button type="button" class="btn sm '+(danger?"danger":"")+'" title="'+label+'" aria-label="'+label+'" '+(disabled?"disabled":"")+' onclick="'+fn+'" style="padding:7px 12px;'+(danger?"background:#fee2e2;color:#991b1b;border-color:#fecaca":"background:linear-gradient(180deg,#fffbea,#fef3c7);color:#92400e;border-color:#e5d7b1")+';font-weight:700;border-radius:8px;cursor:pointer;transition:all .15s"><span style="font-size:15px;line-height:1;margin-left:4px">'+ico+'</span><span>'+label+'</span></button>';
  }
  var activeChip=function(a){ return '<small style="padding:2px 7px;border-radius:10px;background:'+(a.is_active?"#dcfce7":"#fef3c7")+';color:'+(a.is_active?"#166534":"#92400e")+';font-size:10px;font-weight:800">'+(a.is_active?"● نشط":"○ موقوف")+'</small>'; };

  window.glRenderCenters=function(){
    var all=centers().slice(), M=maps(all);
    var V=window.__igCcView==="table"?"table":"tree";
    var q=String(window.__igCcQ||"").trim().toLowerCase();
    var hit=filtered(all,M,q);
    var shown=hit?all.filter(function(a){return hit.has(String(a.id))}):all;
    var sel=selected();
    var canM=can();
    var bar='<div class="ig-ac-bar">'
      +'<span class="ig-ac-seg">'
      +'<button class="btn ghost sm'+(V!=="table"?" ig-ac-on":"")+'" onclick="igCcView(\'tree\')">🌳 شجري</button>'
      +'<button class="btn ghost sm'+(V==="table"?" ig-ac-on":"")+'" onclick="igCcView(\'table\')">📋 جدول</button>'
      +'</span>'
      +'<input class="inp" id="igCcQ" style="max-width:280px" placeholder="بحث بالكود أو الاسم…" value="'+esc(q)+'" oninput="igCcSearch(this.value)">'
      +'<span style="color:#6b7280;font-size:11.5px">'+(q?(shown.length+" من "+all.length+" مركز"):(all.length+" مركز"))+'</span>'
      +'</div>';

    if(V==="table"){
      var rows=shown.slice().sort(function(x,y){return String(x.center_code).localeCompare(String(y.center_code),"en",{numeric:true})}).map(function(a){
        var p=M.parOf(a), isS=sel&&String(sel.id)===String(a.id);
        return '<tr onclick="igCcPick(\''+a.id+'\')" style="cursor:pointer'+(isS?';background:#fef3c7':'')+'">'
          +'<td dir="ltr" style="font-weight:800;color:#92400e">'+esc(a.center_code)+'</td>'
          +'<td style="font-weight:700;padding-right:'+(8+(lvlOf(a)-1)*14)+'px">'+esc(a.center_name)+'</td>'
          +'<td><small class="gl-lvl-tag" style="color:#9ca3af">L'+lvlOf(a)+'</small></td>'
          +'<td>'+(a.is_group?"تجميعي":"تفصيلي")+'</td>'
          +'<td>'+activeChip(a)+'</td>'
          +'<td dir="ltr" style="color:#6b7280">'+(p?esc(p.center_code):"—")+'</td></tr>';
      }).join("");
      if(!shown.length) rows='<tr><td colspan="6" style="text-align:center;color:#9ca3af;padding:18px">'+(q?"مفيش نتائج مطابقة":"لا توجد مراكز تكلفة")+'</td></tr>';
      return bar+glTable(["الكود","الاسم","المستوى","التصنيف","الحالة","المركز الأب"],rows);
    }

    var maxL=lvMax();
    var exportBtns='<span style="width:10px;flex:0 0 10px"></span>'+iconBtn("🖨","طباعة","igCcPrint()")+iconBtn("📊","Excel","igCcExcel()")+iconBtn("👁","عرض PDF","igCcPdf()");
    var addForm="";
    if(canM&&addMode){
      var parent=addMode==="root"?null:sel, prev="", perr="";
      try{ prev=nextCode(parent).code; }catch(e){ perr=e.message||String(e); }
      addForm='<div style="padding:14px;margin:0 0 12px;border:2px solid #d4a017;border-radius:12px;background:linear-gradient(135deg,#fffbea,#fef3c7)">'
        +'<label style="display:block;margin-bottom:8px;font-weight:900;color:#92400e">➕ '+(parent?'اسم المركز الجديد تحت: <b style="color:#1a1a1a">'+esc(parent.center_name)+'</b>':'اسم مركز التكلفة الرئيسي الجديد')+'</label>'
        +(perr?'<div style="color:#b91c1c;font-weight:800;margin-bottom:8px">'+esc(perr)+'</div>':'<div style="margin-bottom:8px;color:#5b4300;font-weight:700">الكود اللي هياخده تلقائي: <b dir="ltr" style="color:#92400e;font-size:14px">'+esc(prev)+'</b></div>')
        +'<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap"><input id="igCcNewName" class="input" style="flex:1;min-width:220px;padding:9px;border:1px solid #e5d7b1;border-radius:7px;background:#fff" placeholder="اكتب اسم المركز فقط" onkeydown="if(event.key===\'Enter\')igCcSaveNew()" '+(perr?"disabled":"")+'>'
        +'<button class="btn" onclick="igCcSaveNew()" '+(perr?"disabled":"")+' style="background:#d4a017;color:#1a1a1a;font-weight:800;padding:9px 16px;border-radius:7px">✓ إضافة المركز</button>'
        +'<button class="btn" onclick="igCcCancelNew()" style="background:#fff;color:#6b7280;border:1px solid #e5e7eb;padding:9px 16px;border-radius:7px">إلغاء</button></div></div>';
    }
    var toolbar=canM
      ?'<div class="gl-tree-toolbar" style="display:flex;gap:7px;flex-wrap:nowrap;padding:8px 10px;background:linear-gradient(135deg,#fffbea,#fff);border:1px solid #e8d7ad;border-top:3px solid #d4a017;border-radius:12px;margin-bottom:12px;align-items:center;box-shadow:0 1px 3px rgba(212,160,23,.08)"><div style="display:flex;gap:5px;flex-wrap:nowrap;width:100%">'
        +iconBtn("＋","إضافة فرعي","igCcAddChild()",!sel||lvlOf(sel)>=maxL)
        +iconBtn("⊕","إضافة رئيسي","igCcAddRoot()")
        +iconBtn("✎","تعديل","igCcEdit()",!sel)
        +iconBtn(sel&&!sel.is_active?"▶":"⏸",sel&&!sel.is_active?"تفعيل":"إيقاف","igCcToggleActive()",!sel)
        +iconBtn("🗑","حذف","igCcDelete()",!sel,true)
        +iconBtn("⌕","بحث","igCcFocusSearch()")
        +iconBtn("⌄","فتح الكل","igCcExpandAll()")
        +iconBtn("⌃","إغلاق الكل","igCcCollapseAll()")
        +exportBtns+'</div></div>'+addForm
      :'<div class="gl-tree-toolbar" style="display:flex;gap:5px;padding:8px 10px;background:linear-gradient(135deg,#fffbea,#fff);border:1px solid #e8d7ad;border-top:3px solid #d4a017;border-radius:12px;margin-bottom:12px;align-items:center">'+iconBtn("⌄","فتح الكل","igCcExpandAll()")+iconBtn("⌃","إغلاق الكل","igCcCollapseAll()")+exportBtns+'</div>';

    var chain=sel?pathOf(M,sel):[];
    var pathIds=new Set(chain.map(function(a){return String(a.id)}));
    var crumbs=sel?'<div class="gl-breadcrumbs"><span class="bc-label">📍 المسار:</span>'+chain.map(function(a,i){var last=i===chain.length-1;return '<button type="button" class="bc-chip '+(last?"bc-last":"")+'" onclick="igCcPick(\''+a.id+'\')"><bdi dir="ltr">'+esc(a.center_code)+'</bdi> '+esc(a.center_name)+'</button>'+(!last?'<span class="bc-sep">◂</span>':'');}).join("")+'</div>':"";

    var closed=window.__igCcClosed;
    var node=function(a){
      if(hit&&!hit.has(String(a.id))) return "";
      var k=String(a.id), ch=M.kids.get(k)||[], l=lvlOf(a);
      var isS=sel&&String(sel.id)===k, inP=!isS&&pathIds.has(k);
      var isC=!q&&closed.has(k);
      var tg=ch.length?'<button class="gl-tree-toggle" title="فتح/إغلاق" onclick="event.stopPropagation();igCcToggleNode(this,\''+k+'\')" style="width:18px;height:18px;border-radius:5px;border:1px solid #e5d7b1;background:#fef3c7;color:#92400e;font-weight:900;cursor:pointer;line-height:1;font-size:11px;padding:0">'+(isC?"＋":"－")+'</button>':'<span style="color:#d4a017">·</span>';
      return '<li style="margin:3px 0"><div class="'+(isS?"is-selected":inP?"in-path":"")+'" data-lvl="'+l+'" onclick="igCcPick(\''+k+'\')" style="display:flex;align-items:center;gap:6px;padding:5px 8px;border:1px solid '+(isS?"#d4a017":"#e5d7b1")+';border-radius:10px;background:#fff;margin-right:'+Math.max(0,(l-1)*10)+'px;font-size:12.5px;cursor:pointer;transition:all .15s">'
        +'<span style="width:22px;text-align:center">'+tg+'</span>'
        +'<span style="font-size:14px">'+(a.is_group||ch.length?"📁":"📄")+'</span>'
        +'<b dir="ltr" style="min-width:100px;color:#92400e;font-size:12px">'+esc(a.center_code)+'</b>'
        +'<span style="flex:1;font-weight:700;color:#1a1a1a;font-size:12.5px">'+esc(a.center_name)+'</span>'
        +'<small class="gl-lvl-tag" style="color:#9ca3af;font-size:10.5px">L'+l+'</small>'
        +activeChip(a)
        +'</div>'+(ch.length?'<ul class="gl-account-children" style="list-style:none;padding-right:10px;margin:2px 0;border-right:2px dashed #e5d7b1" '+(isC?"hidden":"")+'>'+ch.map(node).join("")+'</ul>':'')+'</li>';
    };
    var body=M.roots.map(node).join("")||'<li style="color:#9ca3af;padding:20px;text-align:center;background:#fef3c7;border-radius:10px">'+(q?"مفيش نتائج مطابقة":"لا توجد مراكز تكلفة. اضغط «إضافة رئيسي» علشان تبدأ.")+'</li>';

    var panel;
    if(sel){
      var p=M.parOf(sel), kids=M.kids.get(String(sel.id))||[], b=balance(M,sel), z=Math.abs(b.net)<.005, l=lvlOf(sel), ln=lvName(l);
      panel='<aside class="coa-dev-panel coa-detail">'
        +'<div class="cd-head"><span class="cd-ico">'+(sel.is_group||kids.length?"📁":"📄")+'</span><div><div class="cd-code" dir="ltr">'+esc(sel.center_code)+'</div><h3>'+esc(sel.center_name)+'</h3></div></div>'
        +'<div class="cd-bal"><div><small>مدين</small><b>'+num(b.dr)+'</b></div><div><small>دائن</small><b>'+num(b.cr)+'</b></div><div class="cd-net"><small>صافي الحركة</small><b>'+num(Math.abs(b.net))+' '+(z?"":b.net>0?"مدين":"دائن")+'</b></div></div>'
        +'<div class="cd-grid">'
        +'<div><small>المستوى</small><b>L'+l+(ln?' — '+esc(ln):'')+'</b></div>'
        +'<div><small>التصنيف</small><b>'+(sel.is_group?"مركز رئيسي (تجميعي)":"مركز فرعي (تفصيلي)")+'</b></div>'
        +'<div><small>الحالة</small><b>'+(sel.is_active?"● نشط":"○ موقوف")+'</b></div>'
        +'<div><small>المركز الأب</small><b>'+(p?'<bdi dir="ltr">'+esc(p.center_code)+'</bdi> '+esc(p.center_name):"— (مركز رئيسي أعلى)")+'</b></div>'
        +'<div><small>عدد المراكز الفرعية</small><b>'+kids.length+'</b></div>'
        +'<div><small>سطور القيود المرحّلة</small><b>'+b.n+'</b></div>'
        +'</div>'
        +(kids.length?'<h4>المراكز الفرعية المباشرة <span class="cd-cnt">('+kids.length+')</span></h4><div class="cd-kids">'+kids.map(function(k){return '<button type="button" onclick="igCcPick(\''+k.id+'\')"><bdi dir="ltr">'+esc(k.center_code)+'</bdi> '+esc(k.center_name)+'</button>'}).join("")+'</div>':'')
        +'</aside>';
    } else panel='<aside class="coa-dev-panel coa-detail"><div class="cd-empty">👈 اختار أي مركز من الشجرة علشان تشوف تفاصيله هنا</div></aside>';

    return bar+toolbar+'<div class="coa-wrap">'+panel+'<div class="gl-tree-half">'+crumbs
      +'<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin:8px 2px 12px"><div><b style="color:#1a1a1a;font-size:14px">🌳 شجرة مراكز التكلفة</b><div style="color:#6b7280;font-size:11.5px;margin-top:3px">'+all.length+' مركز · اختر المركز ثم استخدم شريط الأدوات</div></div><div style="display:flex;gap:6px;font-size:11px;align-items:center"><span style="padding:3px 10px;background:#dcfce7;color:#166534;border-radius:10px;font-weight:800">● نشط</span><span style="padding:3px 10px;background:#fef3c7;color:#92400e;border-radius:10px;font-weight:800">○ موقوف</span></div></div>'
      +'<ul id="igCcTree" style="list-style:none;padding:8px;margin:0;border:1px solid #e8d7ad;border-radius:12px;background:#fff;min-height:260px;overflow:auto">'+body+'</ul></div></div>';
  };

  function rerenderKeep(){
    var t=document.getElementById("igCcTree"),c=document.getElementById("content");
    var st=t?t.scrollTop:0,pst=c?c.scrollTop:0;
    try{ glRender(); }catch(e){}
    var r=function(){ var t2=document.getElementById("igCcTree"); if(t2&&st) t2.scrollTop=st; var c2=document.getElementById("content"); if(c2&&pst&&Math.abs(c2.scrollTop-pst)>4) c2.scrollTop=pst; };
    r(); requestAnimationFrame(r); setTimeout(r,60);
  }
  window.igCcPick=function(id){ window.__igCcSel=String(id); rerenderKeep(); };
  window.igCcSelect=window.igCcPick;
  window.igCcToggleNode=function(btn,id){
    var ul=btn.closest("li"); ul=ul&&ul.querySelector(":scope > ul"); if(!ul) return;
    ul.hidden=!ul.hidden; btn.textContent=ul.hidden?"＋":"－";
    if(ul.hidden) window.__igCcClosed.add(id); else window.__igCcClosed.delete(id);
  };
  window.igCcToggle=function(id){ if(window.__igCcClosed.has(id)) window.__igCcClosed.delete(id); else window.__igCcClosed.add(id); rerenderKeep(); };
  window.igCcExpandAll=function(){ window.__igCcClosed.clear(); rerenderKeep(); };
  window.igCcCollapseAll=function(){ var M=maps(centers()); M.kids.forEach(function(v,k){ if(v.length) window.__igCcClosed.add(k); }); rerenderKeep(); };
  window.igCcFocusSearch=function(){ var i=document.getElementById("igCcQ"); if(i){ i.focus(); i.select&&i.select(); } };

  window.igCcAddChild=function(){
    if(!can()) return toast("لا تملك صلاحية إدارة مراكز التكلفة","err");
    var p=selected(); if(!p) return toast("حدد المركز الأب الأول","err");
    try{ nextCode(p); }catch(e){ return toast(e.message||String(e),"err"); }
    addMode="child"; rerenderKeep(); setTimeout(function(){ var i=document.getElementById("igCcNewName"); if(i) i.focus(); },30);
  };
  window.igCcAddRoot=function(){
    if(!can()) return toast("لا تملك صلاحية إدارة مراكز التكلفة","err");
    addMode="root"; rerenderKeep(); setTimeout(function(){ var i=document.getElementById("igCcNewName"); if(i) i.focus(); },30);
  };
  window.glAddCenter=window.igCcAddRoot;
  window.igCcCancelNew=function(){ addMode=false; rerenderKeep(); };
  var saving=false;
  window.igCcSaveNew=async function(){
    if(saving) return;
    if(!can()) return toast("لا تملك صلاحية إدارة مراكز التكلفة","err");
    var parent=addMode==="root"?null:selected();
    if(addMode!=="root"&&!parent) return toast("حدد المركز الأب الأول","err");
    var inp=document.getElementById("igCcNewName"), name=String(inp&&inp.value||"").trim();
    if(!name){ if(inp) inp.focus(); return; }
    var nc; try{ nc=nextCode(parent); }catch(e){ return toast(e.message||String(e),"err"); }
    if(centers().some(function(c){ return String(c.dimension_no||1)===String(nc.dim)&&String(c.center_name).trim()===name&&String((c.parent_id||""))===String(parent?parent.id:""); })){
      if(!(await askConfirm("في مركز بنفس الاسم تحت نفس الأب. تضيفه برضه؟",{title:"اسم مكرر",ok:"أيوه أضيفه",cancel:"إلغاء"}))) return;
    }
    saving=true;
    try{
      var created=await glInsert("gl_cost_centers",{dimension_no:nc.dim,center_code:nc.code,center_name:name,level_no:nc.level,parent_id:parent?parent.id:null,is_group:!parent,is_active:true,status:"active"});
      if(parent&&!parent.is_group){
        var r=await sb.from("gl_cost_centers").update({is_group:true,updated_at:new Date().toISOString()}).eq("id",parent.id);
        if(r.error) throw r.error;
      }
      addMode=false;
      if(parent) window.__igCcClosed.delete(String(parent.id));
      window.__igCcSel=String(created.id);
      toast("تمت إضافة المركز بالكود "+nc.code,"ok");
      await glLoad(true);
    }catch(e){
      var m=String((e&&e.message)||e);
      if(/duplicate|unique/i.test(m)) m="الكود "+nc.code+" مستخدم — اعمل تحديث للشاشة وجرّب تاني";
      toast("تعذر إضافة المركز: "+m,"err");
    }finally{ saving=false; }
  };
  window.igCcEdit=async function(){
    if(!can()) return toast("لا تملك صلاحية إدارة مراكز التكلفة","err");
    var a=selected(); if(!a) return;
    var name=prompt("اسم مركز التكلفة:",a.center_name);
    if(name===null) return; name=String(name).trim(); if(!name||name===a.center_name) return;
    try{
      var r=await sb.from("gl_cost_centers").update({center_name:name,updated_at:new Date().toISOString()}).eq("id",a.id).select("id");
      if(r.error) throw r.error;
      if(!r.data||!r.data.length) throw new Error("التعديل ما اتحفظش — راجع الصلاحيات");
      toast("تم تعديل اسم المركز","ok"); await glLoad(true);
    }catch(e){ toast("تعذر التعديل: "+((e&&e.message)||e),"err"); }
  };
  window.igCcToggleActive=async function(){
    if(!can()) return toast("لا تملك صلاحية إدارة مراكز التكلفة","err");
    var a=selected(); if(!a) return;
    var on=!a.is_active;
    if(!on&&!(await askConfirm("إيقاف المركز "+a.center_code+" — "+a.center_name+"؟ مش هيظهر في اختيار مراكز التكلفة الجديدة.",{title:"إيقاف مركز",ok:"أيوه أوقفه",cancel:"إلغاء"}))) return;
    try{
      var r=await sb.from("gl_cost_centers").update({is_active:on,status:on?"active":"suspended",updated_at:new Date().toISOString()}).eq("id",a.id).select("id");
      if(r.error) throw r.error;
      if(!r.data||!r.data.length) throw new Error("التعديل ما اتحفظش — راجع الصلاحيات");
      toast(on?"تم تفعيل المركز":"تم إيقاف المركز","ok"); await glLoad(true);
    }catch(e){ toast("تعذر التعديل: "+((e&&e.message)||e),"err"); }
  };
  window.igCcDelete=async function(){
    if(!can()) return toast("لا تملك صلاحية إدارة مراكز التكلفة","err");
    var a=selected(); if(!a) return;
    var M=maps(centers());
    if((M.kids.get(String(a.id))||[]).length) return toast("مينفعش تحذف المركز ده لأن تحته مراكز فرعية. احذفها أو أوقفه بدل الحذف.","err");
    try{
      var u=await sb.from("gl_entry_lines").select("id",{count:"exact",head:true}).or("cost_center_1_id.eq."+a.id+",cost_center_2_id.eq."+a.id);
      if(u.error) throw u.error;
      if((u.count||0)>0) return toast("مينفعش تحذف المركز لأنه مستخدم في "+u.count+" سطر قيد. أوقفه بدل الحذف.","err");
      var u2=await sb.from("fa_assets").select("id",{count:"exact",head:true}).eq("cost_center_id",a.id);
      if(!u2.error&&(u2.count||0)>0) return toast("مينفعش تحذف المركز لأنه مربوط بـ "+u2.count+" أصل ثابت. أوقفه بدل الحذف.","err");
      if(!(await askConfirm("تأكيد حذف المركز "+a.center_code+" — "+a.center_name+" نهائيًا؟\nلا يمكن التراجع عن الحذف.",{title:"حذف مركز تكلفة",ok:"نعم، احذف",cancel:"إلغاء",danger:true}))) return;
      var r=await sb.from("gl_cost_centers").delete().eq("id",a.id).select("id");
      if(r.error) throw r.error;
      if(!r.data||!r.data.length) throw new Error("لم يتم الحذف؛ راجع الصلاحيات");
      var p=M.parOf(a); window.__igCcSel=p?String(p.id):"";
      toast("تم حذف المركز","ok"); await glLoad(true);
    }catch(e){ toast("تعذر حذف المركز: "+((e&&e.message)||e),"err"); }
  };

  function rowsFor(){
    var all=centers().slice(), M=maps(all);
    return all.sort(function(x,y){return String(x.center_code).localeCompare(String(y.center_code),"en",{numeric:true})}).map(function(a){
      var p=M.parOf(a), l=lvlOf(a);
      return {code:a.center_code||"",name:a.center_name||"",level:l,cls:a.is_group?"تجميعي":"تفصيلي",parent:p?(p.center_code||"")+" — "+(p.center_name||""):"",active:a.is_active?"نشط":"موقوف",depth:Math.max(0,l-1)};
    });
  }
  function tableHtml(){
    var rows=rowsFor(); if(!rows.length) return '<div style="padding:30px;text-align:center;color:#6b7280">لا توجد مراكز تكلفة</div>';
    return '<table><thead><tr><th>الكود</th><th>اسم المركز</th><th>المستوى</th><th>التصنيف</th><th>المركز الأب</th><th>الحالة</th></tr></thead><tbody>'
      +rows.map(function(r){ return '<tr><td dir="ltr" style="text-align:center;white-space:nowrap">'+esc(r.code)+'</td><td style="padding-right:'+(8+r.depth*16)+'px">'+esc(r.name)+'</td><td style="text-align:center">L'+r.level+'</td><td style="text-align:center">'+r.cls+'</td><td>'+esc(r.parent)+'</td><td style="text-align:center">'+r.active+'</td></tr>'; }).join("")
      +'</tbody></table>';
  }
  window.igCcPrint=function(){ glRptPrintWin(glRptPrintDoc("مراكز التكلفة",tableHtml())); };
  window.igCcExcel=function(){
    if(typeof XLSX==="undefined") return toast("مكتبة Excel غير محمّلة","err");
    var rows=rowsFor(), aoa=[["__IG_COMPANY_BRAND__"],["مراكز التكلفة"],[],["الكود","اسم المركز","المستوى","التصنيف","المركز الأب","الحالة"]];
    rows.forEach(function(r){ aoa.push([r.code,r.name,"L"+r.level,r.cls,r.parent,r.active]); });
    var ws=XLSX.utils.aoa_to_sheet(aoa); ws["!cols"]=[{wch:14},{wch:40},{wch:8},{wch:10},{wch:40},{wch:10}];
    var wb=XLSX.utils.book_new(); wb.Workbook={Views:[{RTL:true}]}; XLSX.utils.book_append_sheet(wb,ws,"مراكز التكلفة");
    XLSX.writeFile((typeof igXlsxPolish==="function")?igXlsxPolish(wb):wb,"مراكز_التكلفة.xlsx");
  };
  window.igCcPdf=function(){
    if(typeof igVectorPdfDeliver!=="function"||typeof igPreviewPdf!=="function") return toast("مولّد PDF غير متاح — استخدم الطباعة ثم «حفظ كـ PDF»","err");
    igPreviewPdf(glRptPrintDoc("مراكز التكلفة",tableHtml()),"GL_Cost_Centers","مراكز التكلفة");
  };
})();
