/* igAdjView — customer/supplier settlements: counter account shown by name+code, and a view-only «فتح الحركة» window. Read-only, no writes. */
(function(){
  "use strict";
  if(window.__igAdjView) return; window.__igAdjView=1;
  var E=function(t){return String(t==null?"":t).replace(/[&<>"']/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]})};
  var F=function(v){try{return typeof fmt==="function"?fmt(+v||0):(+v||0).toFixed(2)}catch(e){return String(v)}};
  var D=function(s){s=String(s||"");var m=s.match(/^(\d{4})-(\d{2})-(\d{2})/);return m?m[3]+"/"+m[2]+"/"+m[1]:(s||"—")};
  var DT=function(t){if(!t)return "";var d=new Date(isNaN(+t)?t:+t);if(isNaN(d))return String(t);var p=function(n){return String(n).padStart(2,"0")};return p(d.getDate())+"/"+p(d.getMonth()+1)+"/"+d.getFullYear()+" "+p(d.getHours())+":"+p(d.getMinutes())};
  function list(){try{return state.treasuryEntries||[]}catch(e){return []}}
  function find(id){return list().find(function(x){return x&&x.id===id})}
  function posted(e){try{return typeof txIsPosted==="function"?!!txIsPosted(e):!!e.postedEntryId}catch(_){return !!e.postedEntryId}}
  function glOf(e){return Array.isArray(e&&e.glLines)?e.glLines.filter(function(r){return r&&(r.accountCode||r.accountName||r.accountId)}):[]}
  function accLabel(r){
    var code=String(r.accountCode||"").trim(),name=String(r.accountName||"").trim();
    if((!code||!name)&&r.accountId){try{var a=(state.glAccounts||state.accounts||[]).find(function(x){return x&&(x.id===r.accountId)});if(a){code=code||String(a.code||"");name=name||String(a.name_ar||a.name||"")}}catch(_){}}
    return {code:code,name:name};
  }
  function counter(e,isIn){try{return typeof adjCounterParty==="function"?adjCounterParty(e,isIn):null}catch(_){return null}}
  function payType(e,isIn){
    try{if(typeof adjIsEndorseRow==="function"&&adjIsEndorseRow(e))return "تظهير شيك"}catch(_){}
    if(e.method==="transfer_supplier")return "تحويل لمورد";
    if(e.entryKind==="gl"||glOf(e).length)return "حسابات";
    if(e.s2s||e.s2sPartner)return "مورد مقابل";
    var cp=counter(e,isIn);if(cp)return "تحويل ل"+cp.label;
    return "على حساب "+(isIn?"العميل":"المورد")+" فقط";
  }
  function kindOf(e){try{return typeof adjKindOf==="function"?adjKindOf(e):(e.adjustmentKind||"")}catch(_){return e.adjustmentKind||""}}
  function userName(v){if(v==null||v==="")return "";try{var u=(state.users||[]).find(function(x){return String(x.no)===String(v)});if(u)return u.name||u.fullName||String(v)}catch(_){}return String(v)}

  /* ---------- column «الحسابات المقابلة» ---------- */
  function accChips(e){
    var gl=glOf(e);if(!gl.length)return "";
    var multi=gl.length>1;
    return '<div class="ig-adjacc-list">'+gl.map(function(r){var a=accLabel(r);
      return '<span class="ig-adjacc-chip" title="'+E((a.code+" "+a.name+" : "+F(r.amount)+(r.desc?" — "+r.desc:"")).trim())+'"><b>'+E(a.name||"—")+'</b><i>'+E(a.code)+'</i>'+(multi?'<em>'+F(r.amount)+'</em>':'')+'</span>'}).join("")+'</div>';
  }
  function decorate(){
    var box=document.getElementById("adjView");if(!box)return;
    box.querySelectorAll('button[data-adj-open]').forEach(function(btn){
      var tr=btn.closest("tr");if(!tr||tr.__igAcc===btn.getAttribute("data-adj-open"))return;
      var e=find(btn.getAttribute("data-adj-open"));if(!e)return;
      tr.__igAcc=e.id;
      var td=tr.cells&&tr.cells[5];if(!td)return;
      var chip=[].find.call(td.querySelectorAll(".chip"),function(c){return /حساب مقابل\s*$/.test(c.textContent||"")});
      var html=accChips(e);
      if(chip&&html){var w=document.createElement("span");w.innerHTML=html;chip.replaceWith(w.firstChild)}
    });
  }

  /* ---------- «فتح الحركة» button ---------- */
  function hookActions(){
    var o=window.adjActions;if(typeof o!=="function"||o.__igAdjView)return typeof o==="function";
    var w=function(e,direction){var h=o.apply(this,arguments);try{if(e&&e.id){var b='<button type="button" class="ig-adj-open-btn" data-adj-open="'+E(e.id)+'" onclick="igAdjOpen(\''+E(e.id)+'\',\''+E(direction)+'\')" title="عرض كل تفاصيل الحركة بدون تعديل">📂 فتح الحركة</button>';
        var i=h.lastIndexOf("</div>");h=i>=0?h.slice(0,i)+b+h.slice(i):h+b}}catch(_){}return h};
    w.__igAdjView=1;window.adjActions=w;try{adjActions=w}catch(_){}return true;
  }
  function hookRender(){
    var o=window.renderAdjustments;if(typeof o!=="function")return false;if(o.__igAdjView)return true;
    var w=function(){var r=o.apply(this,arguments);try{decorate()}catch(_){}return r};
    for(var k in o){try{w[k]=o[k]}catch(_){}}
    w.__igAdjView=1;window.renderAdjustments=w;try{renderAdjustments=w}catch(_){}return true;
  }

  /* ---------- view window ---------- */
  function sec(title,body){return '<section class="ig-av-sec"><h4>'+title+'</h4>'+body+'</section>'}
  function kv(l,v,cls){return '<div class="ig-av-kv'+(cls?" "+cls:"")+'"><span>'+l+'</span><b>'+v+'</b></div>'}
  function build(e,dir){
    var isIn=dir==="in";var party=isIn?"العميل":"المورد";var k=kindOf(e);
    var kindHtml=k==="debit"?'<span class="ig-av-pill d">⚠️ مدينة</span>':k==="credit"?'<span class="ig-av-pill c">✨ دائنة</span>':'<span class="ig-av-pill">—</span>';
    var isPost=posted(e);
    var postHtml=isPost?'<span class="ig-av-pill ok">✔ مُرحّل — قيد '+E(e.postedEntryNo||"")+'</span>':'<span class="ig-av-pill warn">غير مُرحّل</span>';
    var dateShown=(function(){try{return typeof adjIsEndorseRow==="function"&&adjIsEndorseRow(e)?(e.endorseDate||e.date):e.date}catch(_){return e.date}})();
    var head='<div class="ig-av-grid">'+
      kv("رقم الحركة",E(e.no||"—"))+kv("التاريخ",'<span dir="ltr">'+D(dateShown)+'</span>')+
      kv(party,E(e[isIn?"customer":"supplier"]||"—"),"wide")+
      kv("نوع التسوية",kindHtml)+kv("نوع السداد",E(payType(e,isIn)))+
      kv("القيمة",'<span class="ig-av-amt '+(k==="debit"?"d":"c")+'">'+F(e.amount)+'</span>')+
      kv("الترحيل",postHtml)+
      (e.allocationType?kv("طريقة السداد",E(typeof brAllocLabel==="function"?brAllocLabel(e.allocationType):e.allocationType)):"")+
      (e.refNo?kv("رقم المرجع",E(e.refNo)):"")+
    '</div>';
    var out=sec("البيانات الأساسية",head);
    /* counter accounts */
    var gl=glOf(e);
    if(gl.length){
      var tot=0;var rows=gl.map(function(r,i){var a=accLabel(r);tot+=(+r.amount||0);
        return '<tr><td class="n">'+(i+1)+'</td><td dir="ltr" class="code">'+E(a.code||"—")+'</td><td>'+E(a.name||"—")+'</td><td>'+E(r.desc||"—")+'</td><td>'+E(r.expenseItemName||"—")+'</td><td class="num">'+F(r.amount)+'</td></tr>'}).join("");
      var side=k==="debit"?(isIn?"العميل مدين والحسابات دي دائنة":"المورد مدين والحسابات دي دائنة"):(isIn?"الحسابات دي مدينة والعميل دائن":"الحسابات دي مدينة والمورد دائن");
      out+=sec("الحسابات المقابلة",'<div class="ig-av-note">'+side+'</div><div class="ig-av-tw"><table class="ig-av-t no-resize" data-igmx-off="1" data-no-resize="1"><thead><tr><th>م</th><th>كود الحساب</th><th>اسم الحساب</th><th>البيان</th><th>بند المصروف</th><th>المبلغ</th></tr></thead><tbody>'+rows+'</tbody><tfoot><tr><td colspan="5">الإجمالي</td><td class="num">'+F(tot)+'</td></tr></tfoot></table></div>');
    }
    /* counter party */
    var cp=counter(e,isIn);
    if(cp||e.s2s||e.s2sPartner){
      var partner=null;try{partner=e.linkedTxId?find(e.linkedTxId):list().find(function(x){return x&&x.linkedTxId===e.id})}catch(_){}
      var nm=cp?cp.name:(e.s2sFrom||e.targetSupplier||"");
      var lbl=cp?cp.label:"المورد المقابل";
      out+=sec("الطرف المقابل",'<div class="ig-av-grid">'+kv(lbl,E(nm||"—"),"wide")+(partner?kv("الحركة المرتبطة","#"+E(partner.no||"")+" — "+D(partner.date)+(posted(partner)?" — قيد "+E(partner.postedEntryNo||""):"")):"")+'</div>');
    }
    /* allocations */
    var al=(Array.isArray(e.allocations)?e.allocations:[]).filter(function(a){return a&&+a.amount});
    if(al.length){
      var at=0;var ar=al.map(function(a,i){at+=(+a.amount||0);var inst=+a.installment;
        var instTxt=isIn?(inst===0?"الدفعة النقدية":"قسط "+inst):(inst===0?"—":"قسط "+inst);
        return '<tr><td class="n">'+(i+1)+'</td><td>'+(isIn?"أمر بيع ":"")+E(a.orderNo||"—")+'</td><td>'+E(instTxt)+'</td><td class="num">'+F(a.amount)+'</td></tr>'}).join("");
      var rest=(+e.amount||0)-at;
      out+=sec("التسكين على "+(isIn?"أوامر البيع والأقساط":"الفواتير والأقساط"),'<div class="ig-av-tw"><table class="ig-av-t ig-av-t-s no-resize" data-igmx-off="1" data-no-resize="1"><thead><tr><th>م</th><th>'+(isIn?"أمر البيع":"الفاتورة / الأمر")+'</th><th>القسط</th><th>المبلغ</th></tr></thead><tbody>'+ar+'</tbody><tfoot><tr><td colspan="3">إجمالي المُسكّن</td><td class="num">'+F(at)+'</td></tr>'+(Math.abs(rest)>.004?'<tr class="rest"><td colspan="3">غير مُسكّن</td><td class="num">'+F(rest)+'</td></tr>':'')+'</tfoot></table></div>');
    }
    /* settlement as invoice (paid / remaining) */
    try{if(k===(isIn?"debit":"credit")&&e.method==="adjustment"&&typeof adjDebitInfo==="function"){var inf=adjDebitInfo(e);
      out+=sec("سداد التسوية",'<div class="ig-av-grid">'+kv("المسدد",F(inf.paid))+kv("المتبقي",'<span class="'+(inf.remaining>0?"ig-av-amt d":"ig-av-amt c")+'">'+F(inf.remaining)+'</span>')+kv("الحالة",inf.done?'<span class="ig-av-pill ok">✓ مسددة</span>':'<span class="ig-av-pill warn">متبقي</span>')+'</div>')}}catch(_){}
    /* notes */
    var note="";try{note=typeof adjNoteText==="function"?adjNoteText(e):e.notes}catch(_){note=e.notes}
    out+=sec("السبب / الملاحظات",'<div class="ig-av-notes">'+(String(note||"").trim()?E(note):'<span class="muted">—</span>')+'</div>');
    /* history */
    var FN={notes:"الملاحظات",amount:"القيمة",date:"التاريخ",customer:"العميل",supplier:"المورد",adjustmentKind:"نوع التسوية",glLines:"الحسابات المقابلة",allocations:"التسكين",allocationType:"طريقة السداد",refNo:"رقم المرجع",targetSupplier:"المورد المقابل",s2sFrom:"المورد المقابل",linkedCustomer:"العميل المقابل",entryKind:"نوع السداد",expenseItemName:"بند المصروف",projectId:"المشروع"};
    var val=function(v){if(v==null||v==="")return "—";if(typeof v==="object")return Array.isArray(v)?("("+v.length+")"):"…";var t=String(v);return /^\d{4}-\d{2}-\d{2}$/.test(t)?D(t):t};
    var hist=[];
    var tm=function(t){if(!t)return 0;var d=new Date(isNaN(+t)?t:+t);return isNaN(d)?0:d.getTime()};
    if(e.createdAt||e.createdBy)hist.push([tm(e.createdAt)||1,'<li><b>إنشاء</b>'+(e.createdBy?" — "+E(userName(e.createdBy)):"")+(e.createdAt?' <span dir="ltr">'+DT(e.createdAt)+'</span>':"")+'</li>']);
    (Array.isArray(e.editLog)?e.editLog:[]).forEach(function(l){var ch=(Array.isArray(l&&l.changes)?l.changes:[]).map(function(c){return E(FN[c.f]||c.f||"")+": "+E(val(c.from))+" ← "+E(val(c.to))}).join("<br>");
      hist.push([tm(l&&l.at)||2,'<li><b>تعديل</b>'+(l&&l.by?" — "+E(userName(l.by)):"")+(l&&l.at?' <span dir="ltr">'+DT(l.at)+'</span>':"")+(ch?'<div class="ig-av-ch">'+ch+'</div>':"")+'</li>'])});
    if(isPost&&(e.postedAt||e.postedBy))hist.push([tm(e.postedAt)||9e15,'<li><b>ترحيل</b> — قيد '+E(e.postedEntryNo||"")+(e.postedBy?" — "+E(userName(e.postedBy)):"")+(e.postedAt?' <span dir="ltr">'+DT(e.postedAt)+'</span>':"")+'</li>']);
    hist.sort(function(a,b){return a[0]-b[0]});
    if(hist.length)out+=sec("سجل الحركة",'<ul class="ig-av-hist">'+hist.map(function(h){return h[1]}).join("")+'</ul>');
    return out;
  }
  function close(){var o=document.getElementById("igAdjViewBg");if(o)o.remove();document.removeEventListener("keydown",onKey,true)}
  function onKey(ev){if(ev.key==="Escape"&&!document.getElementById("modalBackdrop")){var o=document.getElementById("igAdjViewBg");if(o&&o.style.display!=="none"){ev.stopPropagation();close()}}}
  window.igAdjOpen=function(id,dir){
    var e=find(id);if(!e){try{toast("الحركة مش موجودة","err")}catch(_){}return}
    dir=dir||e.direction;close();
    var bg=document.createElement("div");bg.id="igAdjViewBg";bg.className="ig-av-bg";
    var isPost=posted(e);
    bg.innerHTML='<div class="ig-av" role="dialog" aria-modal="true"><div class="ig-av-head"><h3>📂 '+(dir==="in"?"تسوية عميل":"تسوية مورد")+' #'+E(e.no||"")+'</h3><span class="ig-av-ro">عرض فقط — مفيش تعديل</span><button type="button" class="ig-av-x" aria-label="إغلاق" title="إغلاق (Esc)">×</button></div><div class="ig-av-body">'+build(e,dir)+'</div><div class="ig-av-foot">'+(isPost?'<button type="button" class="ig-av-btn pri" data-act="entry">📄 عرض القيد '+E(e.postedEntryNo||"")+'</button>':'')+'<button type="button" class="ig-av-btn" data-act="close">إغلاق</button></div></div>';
    document.body.appendChild(bg);
    bg.addEventListener("click",function(ev){
      if(ev.target===bg||ev.target.closest(".ig-av-x")||ev.target.closest('[data-act="close"]'))return close();
      if(ev.target.closest('[data-act="entry"]')){
        bg.style.display="none";
        try{var r=(typeof chqViewEntry==="function"?chqViewEntry:window.chqViewEntry)(e.id,dir);Promise.resolve(r).catch(function(){})}catch(_){}
        var t0=Date.now(),seen=false,iv=setInterval(function(){var m=document.getElementById("modalBackdrop")||document.querySelector(".ig-dlg-bg");if(m)seen=true;
          if((seen&&!m)||(!seen&&Date.now()-t0>8000)){clearInterval(iv);if(document.body.contains(bg))bg.style.display=""}},200);
      }
    });
    document.addEventListener("keydown",onKey,true);
  };

  var CSS='.ig-adjacc-list{display:flex;flex-direction:column;gap:3px;align-items:flex-start}'+
  '.ig-adjacc-chip{display:inline-flex;align-items:baseline;gap:6px;flex-wrap:wrap;max-width:260px;background:#f4f6fb;border:1px solid #d7deea;border-radius:8px;padding:2px 8px;font-size:11.5px;line-height:1.45;color:#0a1a35;white-space:normal}'+
  '.ig-adjacc-chip b{font-weight:800}.ig-adjacc-chip i{font-style:normal;direction:ltr;color:#6b7891;font-size:10.5px;font-variant-numeric:tabular-nums}.ig-adjacc-chip em{font-style:normal;color:#475569;font-size:10.5px;direction:ltr;font-variant-numeric:tabular-nums}'+
  '#adjView .td-actions .ig-adj-open-btn,.ig-adj-open-btn{background:#fff!important;color:#0a1a35!important;border:1.5px solid #d4a017!important;border-radius:8px!important;font-weight:800!important;font-size:11.5px!important;padding:3px 9px!important;white-space:nowrap!important;cursor:pointer;min-height:26px}'+
  '.ig-adj-open-btn:hover{background:#fff6dc!important}'+
  /* the table had overflow:hidden, which stopped the sticky actions column; with visible the actions stay at the left edge while the table scrolls */
  'html body #adjView>.tbl-wrap>table{overflow:visible!important}'+
  'html:not(.igmx) body #adjView>.tbl-wrap>table>thead>tr>th:last-child{position:sticky!important;left:0!important;z-index:4!important}'+
  '.ig-av-bg{position:fixed;inset:0;z-index:2147483000;background:rgba(10,26,53,.52);backdrop-filter:blur(3px);-webkit-backdrop-filter:blur(3px);display:flex;align-items:center;justify-content:center;padding:16px;direction:rtl}'+
  '.ig-av{background:#fff;border-radius:14px;width:min(860px,100%);max-height:calc(100vh - 32px);display:flex;flex-direction:column;box-shadow:0 20px 50px rgba(10,26,53,.3);overflow:hidden;font-family:inherit;color:#0a1a35}'+
  '.ig-av-head{display:flex;align-items:center;gap:10px;padding:12px 16px;background:linear-gradient(180deg,#0f2244,#0a1a35);color:#f0c14b;border-bottom:3px solid #d4a017}'+
  '.ig-av-head h3{margin:0;font-size:16px;font-weight:800;flex:1;color:#f0c14b}.ig-av-ro{font-size:11px;background:rgba(240,193,75,.15);border:1px solid rgba(240,193,75,.5);color:#f7d98a;border-radius:20px;padding:2px 10px;white-space:nowrap}'+
  '.ig-av-x{background:transparent;border:0;color:#fff;font-size:24px;line-height:1;cursor:pointer;padding:0 4px}'+
  '.ig-av-body{overflow:auto;padding:12px 16px;-webkit-overflow-scrolling:touch}'+
  '.ig-av-sec{margin:0 0 12px}.ig-av-sec h4{margin:0 0 6px;font-size:13px;font-weight:800;color:#0a1a35;border-right:4px solid #d4a017;padding-right:8px}'+
  '.ig-av-grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:6px}.ig-av-kv{background:#f8fafc;border:1px solid #e3e8f0;border-radius:8px;padding:6px 9px;min-width:0}.ig-av-kv.wide{grid-column:span 2}'+
  '.ig-av-kv>span{display:block;font-size:10.5px;color:#6b7891;margin-bottom:2px}.ig-av-kv>b{display:block;font-size:13px;font-weight:800;word-break:break-word}'+
  '#igAdjViewBg .ig-av-kv>b *{font-size:13px!important;line-height:1.5}#igAdjViewBg .ig-av-kv>b .ig-av-pill{font-size:12px!important}'+
  '.ig-av-pill{display:inline-block;border-radius:20px;padding:1px 9px;font-size:11.5px;font-weight:800;background:#eef2f7;color:#334155}.ig-av-pill.d{background:#fee2e2;color:#991b1b}.ig-av-pill.c{background:#dcfce7;color:#166534}.ig-av-pill.ok{background:#dcfce7;color:#166534}.ig-av-pill.warn{background:#fff7ed;color:#9a3412}'+
  '.ig-av-amt{font-variant-numeric:tabular-nums;direction:ltr;display:inline-block}.ig-av-amt.d{color:#991b1b}.ig-av-amt.c{color:#166534}'+
  '.ig-av-note{font-size:11.5px;color:#475569;margin:0 0 5px}'+
  '.ig-av-tw{overflow:auto;border:1px solid #e3e8f0;border-radius:10px;-webkit-overflow-scrolling:touch}'+
  '.ig-av-t{width:100%;min-width:560px;border-collapse:separate;border-spacing:0;font-size:12.5px}.ig-av-t th{background:linear-gradient(180deg,#0f2244,#0a1a35);color:#f0c14b;font-weight:800;padding:7px 10px;text-align:right;white-space:nowrap;border-bottom:3px solid #d4a017}'+
  '.ig-av-t td{padding:6px 10px;border-bottom:1px solid #edf0f5;text-align:right;vertical-align:top}.ig-av-t td.num,.ig-av-t th:last-child{text-align:left;direction:ltr;font-variant-numeric:tabular-nums;white-space:nowrap}.ig-av-t td.code{font-variant-numeric:tabular-nums;white-space:nowrap;text-align:right}.ig-av-t td.n{text-align:center;color:#6b7891;width:34px}'+
  '.ig-av-t.ig-av-t-s{min-width:0}'+'.ig-av-t tfoot td{background:#fff6dc;font-weight:800;border-top:2px solid #d4a017}.ig-av-t tfoot tr.rest td{background:#fff7ed;color:#9a3412;border-top:0}'+
  '.ig-av-notes{background:#f8fafc;border:1px solid #e3e8f0;border-radius:8px;padding:8px 10px;font-size:12.5px;white-space:pre-wrap;line-height:1.6}'+
  '.ig-av-hist{list-style:none;margin:0;padding:0;font-size:12px}.ig-av-hist li{padding:5px 0;border-bottom:1px dashed #e3e8f0}.ig-av-hist li span[dir]{color:#6b7891;margin-right:6px}.ig-av-ch{color:#475569;font-size:11.5px;margin-top:2px;padding-right:10px}'+
  '.ig-av-foot{display:flex;gap:8px;justify-content:flex-start;padding:10px 16px;border-top:1px solid #e3e8f0;background:#fafbfd}'+
  '.ig-av-btn{border:1.5px solid #cbd5e1;background:#fff;color:#0a1a35;border-radius:9px;padding:7px 16px;font-weight:800;font-size:13px;cursor:pointer;font-family:inherit}.ig-av-btn.pri{background:#0a1a35;color:#f0c14b;border-color:#0a1a35}'+
  '@media (max-width:700px){#igAdjViewBg.ig-av-bg{align-items:flex-end!important;padding:0!important}#igAdjViewBg .ig-av{width:100%!important;max-height:88vh!important;max-height:88dvh!important;border-radius:16px 16px 0 0!important}.ig-av-grid{grid-template-columns:repeat(2,minmax(0,1fr))}.ig-av-head{padding:10px 12px}.ig-av-head h3{font-size:14.5px}.ig-av-body{padding:10px 12px}.ig-av-foot{padding:8px 12px}.ig-av-btn{flex:1}}';
  function css(){if(document.getElementById("ig-adjview-css"))return;var s=document.createElement("style");s.id="ig-adjview-css";s.textContent=CSS;(document.head||document.documentElement).appendChild(s)}
  function hook(){css();var a=hookActions(),r=hookRender();if(a&&r){try{if(document.getElementById("adjView")&&typeof renderAdjustments==="function"&&document.querySelector("#adjView table")&&!document.querySelector("#adjView [data-adj-open]")){renderAdjustments((typeof currentPage!=="undefined"&&currentPage==="customerAdjustments")?"in":"out")}}catch(_){}}return a&&r}
  if(!hook()){var n=0,iv=setInterval(function(){if(hook()||++n>80)clearInterval(iv)},250)}
  /* re-apply after other wrappers that may replace renderAdjustments later */
  setInterval(function(){try{if(window.renderAdjustments&&!window.renderAdjustments.__igAdjView)hookRender();if(window.adjActions&&!window.adjActions.__igAdjView)hookActions()}catch(_){}},1500);
  window.igAdjViewDecorate=decorate;
})();
