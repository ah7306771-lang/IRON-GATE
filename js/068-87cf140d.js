
/* ===== شاشات المخازن المتقدمة =====
   مردودات مشتريات + إدخال مخزون يدوي: مستندات بتعتمدها الإدارة وبترحّل حركات مخزون فقط (بدون قيود محاسبية).
   أعمار المخزون + تصنيف ABC + حجوزات + أمر شراء من الحد الأدنى + مقارنة جرد بجرد + رفوف ومواقع + باركود وملصقات + دفعات وصلاحية.
   كل المستندات في جدول ops_records (kind). مفيش تخزين محلي ومفيش تعديل على شاشات تانية. */
(function(){
"use strict";
function H(){return window.__opsH;}
var W3=window.__wh3={doc:null,tab:{},cmp:{a:"",b:""},abc:{per:365},age:{wh:"",only:false},bc:{sel:{},size:"38x25",copy:1},po:{sel:{}}};
function esc(s){return H().esc(s);}
function at(s){return H().at(s);}
function fm(n,d){return H().fm(n,d);}
function cur(){return H().cur();}
function G(k){return H().G(k);}
function iso(d){return H().iso(d);}
function me(){return H().me();}
function today(){ return TODAYS(); }
function num(x){ var n=Number(x); return isFinite(n)?n:0; }
function r2(x){ return igR2(x); }
function r3(x){ return igR3(x); }
function css3(){
  if(document.getElementById("wh3Css")) return;
  var s=document.createElement("style"); s.id="wh3Css";
  s.textContent=".w3-lbl{display:inline-block;border:1px dashed #c9d2e0;border-radius:6px;padding:4px 6px;margin:3px;text-align:center;background:#fff}"+
  ".w3-lbl svg{display:block;margin:0 auto}.w3-lbl .nm{font-size:10px;font-weight:800;color:#0f2a52;max-width:120px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}"+
  ".w3-lbl .cd{font-size:10px;color:#5b6676;direction:ltr}"+
  ".w3-sheet{display:flex;flex-wrap:wrap;gap:4px;background:#f4f6fa;padding:8px;border-radius:12px;border:1px solid #dde3ec}"+
  "@media print{.w3-sheet{background:#fff;border:0;padding:0}.w3-lbl{border:1px solid #ccc;page-break-inside:avoid}}";
  document.head.appendChild(s);
}
/* ---------- أدوات المخزون ---------- */
function invRows(){ try{ return inventoryRows||[]; }catch(e){ return window.inventoryRows||[]; } }
function ikey(r){ return (r.diameter||"")+"|"+(r.item_type||r.type||""); }
function iname(k){ var p=String(k||"").split("|"); return [p[0],p[1]].filter(Boolean).join(" · ")||"—"; }
function unitOf(dia){ return UNITNAME(dia); }
function balAll(){ try{ return invBalances(invRows())||[]; }catch(e){ return []; } }
function agg(){ var m=new Map(); balAll().forEach(function(r){ var k=ikey(r), x=m.get(k)||{key:k,qty:0,val:0}; x.qty+=num(r.balance); x.val+=num(r.value); m.set(k,x); }); return m; }
function avgOf(m,k){ var x=m.get(k); return x&&x.qty>0.0005?x.val/x.qty:0; }
function keysAll(){
  var s=new Set(), m=agg();
  m.forEach(function(x,k){ s.add(k); });
  try{ var dias={}; m.forEach(function(x,k){ dias[String(k).split("|")[0]]=1; }); (itemNames()||[]).forEach(function(n){ if(!dias[n]) s.add(n+"|"); }); }catch(e){}
  Array.from(s).forEach(function(k){ if(!String(k).split("|")[0]) s.delete(k); });
  return Array.from(s).sort(function(a,b){ return iname(a).localeCompare(iname(b),"ar"); });
}
function whOpts(sel,blank){
  return (blank===false?"":'<option value="">— كل المخازن —</option>')+WHLIST().map(function(w){
    return '<option value="'+at(w.id)+'"'+(String(sel)===String(w.id)?' selected':'')+'>'+esc(w.name||w.code||"")+'</option>';
  }).join("");
}
function whNameOf(id){ try{ var w=(whLeafList()||[]).find(function(x){return String(x.id)===String(id);}); return w?(w.name||w.code||""):""; }catch(e){ return ""; } }
function itemOpts(sel){
  return '<option value="">— اختر الصنف —</option>'+keysAll().map(function(k){ return '<option value="'+at(k)+'"'+(String(sel)===String(k)?' selected':'')+'>'+esc(iname(k))+'</option>'; }).join("");
}
function statusChip(s){
  var m={draft:['n','مسودة'],approved:['y','معتمد'],posted:['g','مترحّل']};
  var x=m[s]||m.draft; return '<span class="ops-chip '+x[0]+'">'+x[1]+'</span>';
}
function need(scr,act){ try{ return can(scr,act); }catch(e){ return false; } }
function CP(){ try{ return currentPage; }catch(e){ return window.currentPage||""; } }
function ST(){ try{ return state||{}; }catch(e){ return window.state||{}; } }
function INVLOADING(){ try{ return !!inventoryLoading; }catch(e){ return !!window.inventoryLoading; } }
function INVERR(){ try{ return inventoryError||""; }catch(e){ return window.inventoryError||""; } }
function WHLIST(){ try{ return whLeafList()||[]; }catch(e){ return (window.whLeafList&&window.whLeafList())||[]; } }

function UNITNAME(d){ try{ return iuBaseUnitName(d)||""; }catch(e){ return ""; } }
function INVLOAD(){ try{ return (typeof inventoryLoad==="function")?inventoryLoad():null; }catch(e){ return null; } }
function TODAYS(){ try{ return today(); }catch(e){ return iso(new Date()); } }
/* ---------- الهيكل العام ---------- */
var PAGES={
  purchaseReturn:{title:"↩ مردودات المشتريات للمورد",sub:"مرتجع لمورد: مستند معتمد بيرجّع الكمية من المخزن (إخراج) — حركات مخزون فقط بدون قيد محاسبي"},
  stockIn:{title:"📥 إدخال مخزون يدوي",sub:"إدخال مخزون بمستند معتمد (رصيد افتتاحي / تسوية زيادة / هدية) — حركات مخزون فقط بدون قيد محاسبي"},
  stockAging:{title:"🕰 أعمار المخزون والبطيء",sub:"توزيع الرصيد الحالي على أعمار تاريخ التوريد + الأصناف اللي مش بتتحرك"},
  stockAbc:{title:"🎯 تصنيف ABC للأصناف",sub:"ترتيب الأصناف حسب قيمة الصرف السنوي: A أعلى 80% من القيمة · B لحد 95% · C الباقي"},
  stockReserve:{title:"🔖 حجوزات المخزون",sub:"حجز كميات لأوردرات وعملاء — المتاح = الرصيد − المحجوز. الحجز مش حركة مخزون"},
  autoPo:{title:"🛒 أمر شراء من الحد الأدنى",sub:"مقترح شراء من الحد الأدنى ومعدل الصرف — بيتحفظ كطلب مقترح للمراجعة"},
  countCompare:{title:"🔍 مقارنة جرد بجرد",sub:"مقارنة نتيجتين جرد لنفس المخزن أو مخزنين مختلفين — قراءة فقط"},
  shelves:{title:"🏷 الرفوف والمواقع",sub:"رفوف المخزن وموقع كل صنف — متابعة تنظيمية مش مرتبطة بحركة المخزون"},
  barcode:{title:"🔲 الباركود والملصقات",sub:"توليد ملصقات باركود (Code128) للأصناف وطباعتها"},
  batches:{title:"📦 الدفعات والصلاحية",sub:"دفعات الاستلام وتواريخ الإنتاج والانتهاء وتنبيهات القرب من الانتهاء"}
};
function view3(pid){
  H().css(); css3(); var P=PAGES[pid]||{title:"",sub:""};
  return '<div class="ops" dir="rtl"><div class="ops-head"><div><h2>'+P.title+'</h2><small>'+P.sub+'</small></div><div class="ops-sp"></div><div id="whTabs"></div><button type="button" class="btn ghost" onclick="wh3Pdf()">👁 عرض PDF</button></div><div id="whBody"></div></div>';
}
function tabsOf(pid){
  if(pid==="purchaseReturn"||pid==="stockIn") return [["list","المستندات"],["new","مستند جديد"]];
  if(pid==="shelves") return [["sh","الرفوف"],["loc","مواقع الأصناف"]];
  if(pid==="batches") return [["list","الدفعات"],["exp","تنبيهات الانتهاء"]];
  return null;
}
function render3(pid){
  var b=document.getElementById("whBody"); if(!b) return;
  b.innerHTML='<div class="ops-card ops-empty">جاري التحميل…</div>';
  Promise.resolve().then(function(){ return H().load(); }).then(function(){
    if(invRows().length===0 && !INVERR()){ var _l=INVLOAD(); if(_l) return _l; }
  }).then(function(){
    var w=0;
    function waitInv(){ if(!INVLOADING()||w>40) return Promise.resolve(); w++; return new Promise(function(r){setTimeout(r,250);}).then(waitInv); }
    return waitInv();
  }).then(function(){
    if(CP()!==pid) return;
    b=document.getElementById("whBody"); if(!b) return;
    var tb=document.getElementById("whTabs"); var defs=tabsOf(pid);
    if(tb){ tb.innerHTML=defs?H().tabsHtml(defs,W3.tab[pid]||defs[0][0],"wh3Tab"):""; }
    try{ b.innerHTML=pageHtml(pid); postRender(pid); }
    catch(e){ console.error(e); b.innerHTML='<div class="ops-card ops-empty">تعذر العرض — '+esc(e&&e.message||e)+'</div>'; }
  });
}
window.wh3Tab=function(t){ W3.tab[CP()]=t; render3(CP()); };
window.wh3Pdf=function(){
  const b=document.getElementById("whBody"); if(!b||!b.innerHTML.trim()){ toast("لا توجد بيانات","warn"); return; }
  const title=(document.querySelector(".ops-head h2")||{}).textContent||"تقرير مخزون";
  openReportPreview(igPdfDocHtml(title,igPdfStripHtml(b.innerHTML)),title);
};
function pageHtml(pid){
  if(pid==="purchaseReturn") return docPage("ret");
  if(pid==="stockIn") return docPage("sin");
  if(pid==="stockAging") return agePage();
  if(pid==="stockAbc") return abcPage();
  if(pid==="stockReserve") return resPage();
  if(pid==="autoPo") return poPage();
  if(pid==="countCompare") return cmpPage();
  if(pid==="shelves") return shelfPage();
  if(pid==="barcode") return bcPage();
  if(pid==="batches") return batchPage();
  return "";
}
function postRender(pid){ if(pid==="barcode") setTimeout(bcDraw,30); }
/* ================= 1) مستندات المخزون: مردود مشتريات + إدخال يدوي ================= */
var DOCS={
  ret:{kind:"ret",prefix:"RT",name:"مردود مشتريات",party:"المورد",dir:"out",
       reasons:[["return","مرتجع عيب / عدم مطابقة"],["wrong","صنف غلط"],["excess","زيادة عن المطلوب"],["other","أخرى"]],
       costReq:false},
  sin:{kind:"sin",prefix:"IN",name:"إدخال مخزون",party:"المورد (اختياري)",dir:"in",
       reasons:[["open","رصيد افتتاحي"],["adj","تسوية زيادة"],["gift","هدية / عينة"],["other","أخرى"]],
       costReq:true}
};
function docPage(kind){
  var D=DOCS[kind], pid=kind==="ret"?"purchaseReturn":"stockIn";
  if(!need("stockControl","view")) return '<div class="ops-card ops-empty">ليس لديك صلاحية عرض المخزون.</div>';
  var t=W3.tab[pid]||"list";
  if(t==="new") return docEditor(kind);
  return docList(kind);
}
function docNextNo(kind){
  var D=DOCS[kind], n=G(D.kind).length+1, d=today().replace(/-/g,"");
  return D.prefix+"-"+d+"-"+String(n).padStart(3,"0");
}
function docList(kind){
  var D=DOCS[kind];
  var l=G(D.kind).slice().sort(function(a,b){ return String(b.date||"").localeCompare(String(a.date||""))||(b._id-a._id); });
  var rows=l.map(function(x){
    var q=0,v=0; (x.lines||[]).forEach(function(a){ q+=num(a.qty); v+=num(a.qty)*num(a.cost); });
    var act='<button type="button" class="btn ghost" onclick="wh3DocOpen(\''+kind+'\','+x._id+')">عرض</button>';
    if(x.status!=="approved"&&x.status!=="posted"&&need("stockControl","edit")) act+=' <button type="button" class="btn ghost" onclick="wh3DocEdit(\''+kind+'\','+x._id+')">✎</button>';
    if(x.status==="draft"&&need("stockControl","approve")) act+=' <button type="button" class="btn" onclick="wh3DocApprove(\''+kind+'\','+x._id+')">✔ اعتماد</button>';
    if(x.status==="approved"&&!x.posted&&need("stockControl","approve")) act+=' <button type="button" class="btn" onclick="wh3DocPost(\''+kind+'\','+x._id+')">⬇ ترحيل للمخزون</button>';
    if(x.posted&&need("stockControl","approve")) act+=' <button type="button" class="btn ghost" onclick="wh3DocUnpost(\''+kind+'\','+x._id+')">إلغاء الترحيل</button>';
    if(!x.posted&&need("stockControl","delete")) act+=' <button type="button" class="btn ghost" onclick="wh3DocDel(\''+kind+'\','+x._id+')">🗑</button>';
    return '<tr><td>'+act+'</td><td>'+(x.posted?'<span class="ops-chip g">مترحّل</span>':statusChip(x.status))+'</td><td><b>'+esc(x.no||"")+'</b></td><td>'+esc(String(x.date||"").slice(0,10))+'</td><td>'+esc(x.party||"—")+'</td><td>'+esc(x.whName||"—")+'</td><td class="n">'+(x.lines||[]).length+'</td><td class="n">'+fm(q,2)+'</td><td class="n">'+fm(v)+'</td><td>'+esc(x.by||"")+'</td></tr>';
  }).join("");
  var add=need("stockControl","add")?'<button type="button" class="btn" onclick="wh3DocNew(\''+kind+'\')">＋ مستند '+D.name+'</button>':'';
  return '<div class="ops-card"><div class="ops-tools"><h3 style="margin:0">مستندات '+D.name+' ('+l.length+')</h3><div class="ops-sp"></div>'+add+'<button type="button" class="btn ghost" onclick="wh3DocXls(\''+kind+'\')">⬇ Excel</button></div>'+
   (rows?'<div class="ops-wrap"><table class="ops-tbl"><thead><tr><th></th><th>الحالة</th><th>الرقم</th><th>التاريخ</th><th>'+esc(D.party)+'</th><th>المخزن</th><th class="n">سطور</th><th class="n">الكمية</th><th class="n">القيمة</th><th>أنشأه</th></tr></thead><tbody>'+rows+'</tbody></table></div>':'<div class="ops-empty">لا توجد مستندات</div>')+
   '<div class="ops-note">المستند بيمشي: مسودة → اعتماد مدير → ترحيل للمخزون (حركة '+(D.dir==="out"?"إخراج":"إدخال")+'). الترحيل بيعمل حركة في «حركة الوارد والمنصرف» وبيعدّل الرصيد، وما بيعملش قيد محاسبي. الاعتماد والترحيل صلاحية «اعتماد» على شاشة تنبيهات المخزون والجرد.</div></div>';
}
function docEditor(kind){
  var D=DOCS[kind];
  var d=W3.doc&&W3.doc.kind===kind?W3.doc:null;
  if(!d){ W3.doc=null; return docList(kind); }
  var ro=d.status==="posted"||d.status==="approved";
  var sup=(ST().suppliers||[]).map(function(s){return s.name;}).filter(Boolean);
  var dl='<datalist id="wh3Sup">'+sup.slice(0,500).map(function(n){return '<option value="'+at(n)+'">';}).join("")+'</datalist>';
  var lines=(d.lines||[]).map(function(l,i){
    return '<tr><td><b>'+esc(iname(l.key))+'</b></td><td>'+esc(l.unit||"—")+'</td><td class="n">'+fm(l.qty,3)+'</td><td class="n">'+fm(l.cost,2)+'</td><td class="n">'+fm(num(l.qty)*num(l.cost))+'</td><td>'+(ro?'':'<button type="button" class="btn ghost" onclick="wh3DocLineDel('+i+')">🗑</button>')+'</td></tr>';
  }).join("");
  var tot=0; (d.lines||[]).forEach(function(l){ tot+=num(l.qty)*num(l.cost); });
  var head='<div class="ops-tools"><label>التاريخ <input type="date" id="wh3Date" value="'+at(d.date||today())+'"'+(ro?' disabled':'')+'></label>'+
    '<label>'+esc(D.party)+' <input id="wh3Party" list="wh3Sup" value="'+at(d.party||"")+'"'+(ro?' disabled':'')+' placeholder="اكتب أو اختر"></label>'+
    '<label>المخزن <select id="wh3Wh"'+(ro?' disabled':'')+'><option value="">— اختر —</option>'+whOpts(d.whId,false)+'</select></label>'+
    '<label>السبب <select id="wh3Reason"'+(ro?' disabled':'')+'>'+D.reasons.map(function(r){return '<option value="'+r[0]+'"'+(String(d.reason)===r[0]?' selected':'')+'>'+r[1]+'</option>';}).join("")+'</select></label>'+
    '<label>ملاحظات <input id="wh3Note" value="'+at(d.note||"")+'"'+(ro?' disabled':'')+'></label></div>';
  var addLine=ro?"":'<div class="ops-tools"><select id="wh3Item">'+itemOpts("")+'</select><input id="wh3Qty" type="number" min="0" step="any" inputmode="decimal" placeholder="الكمية" style="min-width:110px"><input id="wh3Cost" type="number" min="0" step="any" inputmode="decimal" placeholder="سعر التكلفة" style="min-width:120px" value="'+at(d._lastCost||"")+'"><button type="button" class="btn" onclick="wh3DocLineAdd(\''+kind+'\')">＋ إضافة سطر</button></div>';
  var btns='';
  if(!ro) btns+='<button type="button" class="btn" onclick="wh3DocSave(\''+kind+'\')">💾 حفظ كمسودة</button>';
  if(d.status==="draft"&&d._id&&need("stockControl","approve")) btns+='<button type="button" class="btn" onclick="wh3DocApprove(\''+kind+'\','+d._id+')">✔ اعتماد</button>';
  if(d.status==="approved"&&d._id&&!d.posted&&need("stockControl","approve")) btns+='<button type="button" class="btn" onclick="wh3DocPost(\''+kind+'\','+d._id+')">⬇ ترحيل للمخزون</button>';
  if(d.posted&&d._id&&need("stockControl","approve")) btns+='<button type="button" class="btn ghost" onclick="wh3DocUnpost(\''+kind+'\','+d._id+')">إلغاء الترحيل</button>';
  btns+='<button type="button" class="btn ghost" onclick="wh3DocClose()">↩ رجوع للقائمة</button>';
  var st=d.posted?'<span class="ops-chip g">مترحّل</span>':statusChip(d.status);
  return dl+'<div class="ops-card"><h3>'+esc(d.no||docNextNo(kind))+' · '+esc(D.name)+'</h3><div class="sub">'+(d._id?('حالة المستند: '+st):'مستند جديد — لسه ما اتحفظش')+'</div>'+head+
   '<div class="ops-sec"><h4>السطور</h4>'+addLine+
   (lines?'<div class="ops-wrap"><table class="ops-tbl"><thead><tr><th>الصنف</th><th>الوحدة</th><th class="n">الكمية</th><th class="n">التكلفة</th><th class="n">القيمة</th><th></th></tr></thead><tbody>'+lines+'<tr class="tot"><td colspan="4">الإجمالي</td><td class="n">'+fm(tot)+'</td><td></td></tr></tbody></table></div>':'<div class="ops-empty">لا توجد سطور — اختر صنف واكتب الكمية</div>')+'</div>'+
   '<div class="ops-tools ops-noprint" style="margin-top:12px">'+btns+'</div>'+
   '<div class="ops-note">الكمية بالوحدة الأساسية للصنف. '+(D.costReq?'سعر التكلفة مطلوب في الإدخال اليدوي.':'التكلفة بتتاخد بمتوسط التكلفة الحالي للصنف.')+'</div></div>';
}
window.wh3DocNew=function(kind){
  if(!need("stockControl","add")) return toast("ليس لديك صلاحية","err");
  var D=DOCS[kind]; W3.doc={kind:kind,no:docNextNo(kind),date:today(),party:"",whId:"",reason:(D.reasons[0]||[""])[0],note:"",lines:[],status:"draft",by:me(),_lastCost:""};
  W3.tab[kind==="ret"?"purchaseReturn":"stockIn"]="new"; render3(CP());
};
window.wh3DocClose=function(){ W3.doc=null; var pid=CP(); W3.tab[pid]="list"; render3(pid); };
function docHeadSync(){
  var d=W3.doc; if(!d) return;
  var e=function(id){ var x=document.getElementById(id); return x?x.value:null; };
  var v;
  if((v=e("wh3Date"))!=null) d.date=v;
  if((v=e("wh3Party"))!=null) d.party=v;
  if((v=e("wh3Wh"))!=null&&v!==""){ d.whId=v; d.whName=whNameOf(v); }
  if((v=e("wh3Reason"))!=null) d.reason=v;
  if((v=e("wh3Note"))!=null) d.note=v;
}
window.wh3DocLineAdd=function(kind){
  var d=W3.doc; if(!d) return; docHeadSync();
  var k=document.getElementById("wh3Item").value, q=num(document.getElementById("wh3Qty").value), c=num(document.getElementById("wh3Cost").value);
  if(!k) return toast("اختر الصنف","err");
  if(!(q>0)) return toast("اكتب كمية أكبر من صفر","err");
  var p=String(k).split("|"), dia=p[0]||"", u=unitOf(dia);
  if(!u) return toast("الصنف مالوش وحدة أساسية معرّفة — راجع الوحدات في البيانات الأساسية","err");
  var D=DOCS[kind];
  if(D.costReq&&!(c>0)) return toast("سعر التكلفة مطلوب","err");
  if(!D.costReq&&!(c>0)){ var m=agg(); c=r2(avgOf(m,k)); if(!(c>0)) return toast("مالوش متوسط تكلفة — اكتب التكلفة يدويًا","err"); }
  d._lastCost=c;
  var ex=(d.lines||[]).find(function(l){ return l.key===k&&num(l.cost)===c; });
  if(ex) ex.qty=r3(num(ex.qty)+q); else d.lines.push({key:k,dia:dia,type:p[1]||"",qty:r3(q),unit:u,cost:r2(c)});
  render3(CP());
};
window.wh3DocLineDel=function(i){ var d=W3.doc; if(!d) return; d.lines.splice(i,1); render3(CP()); };
window.wh3DocSave=async function(kind){
  var d=W3.doc; if(!d) return; docHeadSync();
  if(!d.whId) return toast("اختر المخزن","err");
  if(!d.date||d.date>today()) return toast("تاريخ المستند غير صحيح","err");
  if(!(d.lines||[]).length) return toast("أضف سطر واحد على الأقل","err");
  var D=DOCS[kind];
  if(D.kind==="ret"&&!d.party) return toast("اكتب اسم المورد","err");
  var fields={no:d.no,date:d.date,party:d.party,whId:d.whId,whName:d.whName||whNameOf(d.whId),reason:d.reason,note:d.note,
    lines:d.lines,status:d.status==="approved"?"approved":"draft",by:d.by||me(),updatedBy:me()};
  var live=d._id?G(D.kind).find(function(x){ return String(x._id)===String(d._id); }):null;
  try{ if(live){ Object.assign(live,fields); await H().save(D.kind,live); } else { await H().save(D.kind,fields); } toast("تم حفظ المستند","ok"); W3.doc=null; W3.tab[kind==="ret"?"purchaseReturn":"stockIn"]="list"; render3(CP()); }
  catch(e){ toast("تعذر الحفظ: "+(e&&e.message||e),"err"); }
};
window.wh3DocOpen=function(kind,id){
  var D=DOCS[kind], rec=G(D.kind).find(function(x){return String(x._id)===String(id);}); if(!rec) return;
  W3.doc=JSON.parse(JSON.stringify(rec)); W3.tab[kind==="ret"?"purchaseReturn":"stockIn"]="new"; render3(CP());
};
window.wh3DocEdit=function(kind,id){
  if(!need("stockControl","edit")) return toast("ليس لديك صلاحية","err");
  window.wh3DocOpen(kind,id);
};
window.wh3DocDel=async function(kind,id){
  if(!need("stockControl","delete")) return toast("ليس لديك صلاحية","err");
  var D=DOCS[kind], rec=G(D.kind).find(function(x){return String(x._id)===String(id);}); if(!rec||rec.posted) return;
  if(!await askConfirm("حذف المستند؟")) return;
  try{ await H().del(D.kind,rec); toast("تم الحذف","ok"); render3(CP()); }catch(e){ toast("تعذر الحذف: "+(e&&e.message||e),"err"); }
};
window.wh3DocApprove=async function(kind,id){
  if(!need("stockControl","approve")) return toast("الاعتماد للمدير بس","err");
  var D=DOCS[kind], rec=G(D.kind).find(function(x){return String(x._id)===String(id);}); if(!rec||rec.posted) return;
  if(!await askConfirm("اعتماد المستند؟ بعد الاعتماد ما ينفعش يتعدّل، وبعد كده يتم ترحيله للمخزون.")) return;
  try{ Object.assign(rec,{status:"approved",approvedBy:me(),approvedAt:new Date().toISOString()}); await H().save(D.kind,rec);
    if(W3.doc&&String(W3.doc._id)===String(id)){ W3.doc.status="approved"; }
    toast("تم الاعتماد","ok"); render3(CP()); }
  catch(e){ toast("تعذر الاعتماد: "+(e&&e.message||e),"err"); }
};
function docPayload(rec){
  return {date:rec.date,warehouse_id:String(rec.whId||""),warehouse_code:"",warehouse_name:rec.whName||whNameOf(rec.whId),
    no:rec.no||"",party:rec.party||"",note:rec.note||"",
    lines:(rec.lines||[]).map(function(l){ var p=String(l.key).split("|"); return {factory:"",diameter:p[0]||"",item_type:p[1]||"",qty:num(l.qty),unit:l.unit||"",cost:num(l.cost)}; })};
}
window.wh3DocPost=async function(kind,id){
  if(!need("stockControl","approve")) return toast("الترحيل للمدير بس","err");
  var D=DOCS[kind], rec=G(D.kind).find(function(x){return String(x._id)===String(id);}); if(!rec||rec.posted) return;
  if(rec.status!=="approved") return toast("اعتمد المستند الأول","err");
  if(!await askConfirm("ترحيل حركة المخزون؟ الرصيد هيتعدّل نهائيًا (بدون قيد محاسبي).")) return;
  try{
    var r=await sb.rpc("ops_move_post",{p_rec_id:rec._id,p_payload:docPayload(rec)}); if(r.error) throw r.error;
    var d=r.data||{};
    Object.assign(rec,{posted:true,postedAt:new Date().toISOString(),postedBy:me(),postedLines:d.lines||0,status:"posted"}); await H().save(D.kind,rec);
    if(W3.doc&&String(W3.doc._id)===String(id)){ W3.doc.posted=true; W3.doc.status="posted"; }
    try{ if(typeof inventoryLoad==="function") await inventoryLoad(); }catch(e){}
    toast(d.already?"الحركات مترحّلة قبل كده":"تم ترحيل "+(d.lines||0)+" سطر للمخزون","ok"); render3(CP());
  }catch(e){ toast("تعذر الترحيل: "+(e&&e.message||e),"err"); }
};
window.wh3DocUnpost=async function(kind,id){
  if(!need("stockControl","approve")) return toast("إلغاء الترحيل للمدير بس","err");
  var D=DOCS[kind], rec=G(D.kind).find(function(x){return String(x._id)===String(id);}); if(!rec||!rec.posted) return;
  if(!await askConfirm("إلغاء ترحيل المستند؟ هتتمسح حركاته من المخزون ويرجع الرصيد زي قبل الترحيل.")) return;
  try{
    var r=await sb.rpc("ops_move_unpost",{p_rec_id:rec._id}); if(r.error) throw r.error;
    Object.assign(rec,{posted:false,postedAt:null,postedBy:null,status:"approved",unpostedBy:me()}); await H().save(D.kind,rec);
    if(W3.doc&&String(W3.doc._id)===String(id)){ W3.doc.posted=false; W3.doc.status="approved"; }
    try{ if(typeof inventoryLoad==="function") await inventoryLoad(); }catch(e){}
    toast("تم إلغاء الترحيل","ok"); render3(CP());
  }catch(e){ toast("تعذر إلغاء الترحيل: "+(e&&e.message||e),"err"); }
};
window.wh3DocXls=function(kind){
  try{ var D=DOCS[kind], a=[["التاريخ","الرقم",D.party,"المخزن","الصنف","الوحدة","الكمية","التكلفة","القيمة","الحالة"]];
    G(D.kind).forEach(function(x){ (x.lines||[]).forEach(function(l){ a.push([String(x.date||"").slice(0,10),x.no||"",x.party||"",x.whName||"",iname(l.key),l.unit||"",num(l.qty),num(l.cost),r2(num(l.qty)*num(l.cost)),x.posted?"مترحّل":(x.status||"مسودة")]); }); });
    H().xls(a,D.name,kind==="ret"?"purchase_returns":"manual_stock_in"); }catch(e){ toast("تعذر التصدير","err"); }
};
/* ================= 2) أعمار المخزون والبطيء ================= */
function fifoLots(wh){
  var rows=invRows().slice().sort(function(a,b){
    var d=String(a.movement_date||"").slice(0,10), e=String(b.movement_date||"").slice(0,10);
    return d<e?-1:d>e?1:((a.id||0)-(b.id||0));
  });
  var lots=new Map(), lastIssue=new Map();
  rows.forEach(function(r){
    if(wh&&String(r.warehouse_id)!==String(wh)) return;
    var k=ikey(r), q=Math.abs(num(r.qty)), c=num(r.total_cost), a=lots.get(k)||[];
    if(r.movement_type==="receipt"){ a.push({d:String(r.movement_date||"").slice(0,10),q:q,c:q>0?c/q:0}); }
    else {
      lastIssue.set(k,String(r.movement_date||"").slice(0,10));
      var rem=q;
      while(rem>0.000001&&a.length){ var L=a[0]; if(L.q<=rem+0.000001){ rem-=L.q; a.shift(); } else { L.q-=rem; rem=0; } }
    }
    lots.set(k,a);
  });
  return {lots:lots,lastIssue:lastIssue};
}
function daysSince(s){ if(!s) return null; var d=new Date(String(s).slice(0,10)+"T00:00:00"); if(isNaN(d)) return null; var t=new Date(); t.setHours(0,0,0,0); return Math.round((t-d)/864e5); }
function expDays(s){ var d=daysSince(s); return d==null?null:-d; }
function agePage(){
  if(!need("stockControl","view")) return '<div class="ops-card ops-empty">ليس لديك صلاحية عرض المخزون.</div>';
  var F=fifoLots(W3.age.wh||""), out=[];
  F.lots.forEach(function(a,k){
    if(!a.length) return;
    var b=[0,0,0,0,0], v=[0,0,0,0,0], q=0, val=0;
    a.forEach(function(L){
      var d=daysSince(L.d); if(d==null) d=0; if(d<0) d=0;
      var i=d<=30?0:d<=60?1:d<=90?2:d<=180?3:4;
      b[i]+=L.q; v[i]+=L.q*L.c; q+=L.q; val+=L.q*L.c;
    });
    if(q<=0.0005) return;
    var li=F.lastIssue.get(k)||null, dl=daysSince(li);
    var st=q<=0.0005?"ok":(dl==null?"dead":(dl>180?"dead":(dl>90?"slow":"live")));
    out.push({key:k,q:q,val:val,avg:q>0?val/q:0,b:b,v:v,last:li,d:dl,st:st});
  });
  out.sort(function(a,b){ return (b.v[4]+b.v[3])-(a.v[4]+a.v[3])||b.val-a.val; });
  var totVal=0,oldVal=0,dead=0,slow=0;
  out.forEach(function(x){ totVal+=x.val; oldVal+=x.v[4]; if(x.st==="dead")dead++; else if(x.st==="slow")slow++; });
  var shown=out.filter(function(x){ return !W3.age.only||x.st==="dead"||x.st==="slow"||x.v[4]>0.01; });
  var chip={live:'<span class="ops-chip g">نشط</span>',slow:'<span class="ops-chip y">بطيء</span>',dead:'<span class="ops-chip r">راكد</span>',ok:'<span class="ops-chip n">—</span>'};
  var rows=shown.map(function(x){
    return '<tr class="'+(x.st==="dead"?'bad':'')+'"><td><b>'+esc(iname(x.key))+'</b></td><td class="n">'+fm(x.q,2)+'</td><td class="n">'+fm(x.val)+'</td><td class="n">'+fm(x.avg,2)+'</td>'+
     x.b.map(function(q,i){ return '<td class="n'+(i===4&&q>0.0005?' neg':'')+'">'+(q>0.0005?fm(q,2):'—')+'</td>'; }).join("")+
     '<td class="n">'+(x.last?esc(String(x.last).slice(0,10)):'—')+'</td><td class="n">'+(x.d==null?'—':fm(x.d,0))+'</td><td>'+chip[x.st]+'</td></tr>';
  }).join("");
  return '<div class="ops-kpis">'+H().kpi("#0f2a52","قيمة المخزون",fm(totVal),"بمتوسط التكلفة",true)+H().kpi("#c0392b","أقدم من 180 يوم",fm(oldVal),totVal?fm(100*oldVal/totVal,1)+"% من القيمة":"—",true)+H().kpi("#B8891A","أصناف راكدة",String(dead),"مفيش صرف من 180 يوم",false)+H().kpi("#7a5c0b","أصناف بطيئة",String(slow),"مفيش صرف من 90 يوم",false)+'</div>'+
   '<div class="ops-card"><div class="ops-tools ops-noprint"><select onchange="wh3AgeWh(this.value)"><option value="">— كل المخازن —</option>'+whOpts(W3.age.wh||"",false)+'</select><label><input type="checkbox" onchange="wh3AgeOnly(this.checked)"'+(W3.age.only?' checked':'')+'> الراكد والبطيء وأقدم من 180 يوم بس</label><div class="ops-sp"></div><button type="button" class="btn ghost" onclick="wh3AgeXls()">⬇ Excel</button></div>'+
   (rows?'<div class="ops-wrap"><table class="ops-tbl"><thead><tr><th>الصنف</th><th class="n">الرصيد</th><th class="n">القيمة</th><th class="n">متوسط التكلفة</th><th class="n">0-30</th><th class="n">31-60</th><th class="n">61-90</th><th class="n">91-180</th><th class="n">+180</th><th class="n">آخر صرف</th><th class="n">أيام بدون صرف</th><th>الحالة</th></tr></thead><tbody>'+rows+'</tbody></table></div>':'<div class="ops-empty">لا يوجد رصيد</div>')+
   '<div class="ops-note">الأعمار بترتيب الوارد أولاً يصرف أولاً (FIFO): كل استلام بيتفتح كدفعة، والصرف بيستهلك الأقدم. القيمة بمتوسط تكلفة الدفعة. الرصيد هنا من حركات المخزون لحد الآن.</div></div>';
}
window.wh3AgeWh=function(v){ W3.age.wh=v; render3("stockAging"); };
window.wh3AgeOnly=function(v){ W3.age.only=!!v; render3("stockAging"); };
window.wh3AgeXls=function(){
  try{ var F=fifoLots(W3.age.wh||""), a=[["الصنف","الرصيد","القيمة","متوسط التكلفة","0-30","31-60","61-90","91-180","+180","آخر صرف"]];
    F.lots.forEach(function(l,k){ if(!l.length) return; var b=[0,0,0,0,0],q=0,val=0; l.forEach(function(L){ var d=daysSince(L.d)||0; var i=d<=30?0:d<=60?1:d<=90?2:d<=180?3:4; b[i]+=L.q; q+=L.q; val+=L.q*(Number(L.c)||0); }); if(q<=0.0005) return; a.push([iname(k),r3(q),r2(val),r2(q>0?val/q:0),r3(b[0]),r3(b[1]),r3(b[2]),r3(b[3]),r3(b[4]),F.lastIssue.get(k)||""]); });
    H().xls(a,"أعمار المخزون","stock_aging"); }catch(e){ toast("تعذر التصدير","err"); }
};
/* ================= 3) تصنيف ABC ================= */
function abcCalc(per){
  var from=iso(new Date(Date.now()-(per||365)*864e5)), m=new Map();
  invRows().forEach(function(r){
    if(r.movement_type!=="issue") return;
    if(String(r.movement_date||"").slice(0,10)<from) return;
    var k=ikey(r), x=m.get(k)||{key:k,q:0,v:0}; x.q+=Math.abs(num(r.qty)); x.v+=Math.abs(num(r.total_cost)); m.set(k,x);
  });
  var l=Array.from(m.values()).filter(function(x){ return x.v>0.004; }).sort(function(a,b){ return b.v-a.v; });
  var tot=l.reduce(function(a,x){ return a+x.v; },0), cum=0;
  l.forEach(function(x){ cum+=x.v; x.share=tot?x.v/tot:0; x.cum=tot?cum/tot:0; x.cls=x.cum<=0.8?"A":(x.cum<=0.95?"B":"C"); });
  return {rows:l,tot:tot};
}
function abcPage(){
  if(!need("stockControl","view")) return '<div class="ops-card ops-empty">ليس لديك صلاحية عرض المخزون.</div>';
  var per=W3.abc.per||365, R=abcCalc(per), l=R.rows;
  var n={A:0,B:0,C:0}, v={A:0,B:0,C:0};
  l.forEach(function(x){ n[x.cls]++; v[x.cls]+=x.v; });
  var cls={A:'<span class="ops-chip r">A</span>',B:'<span class="ops-chip y">B</span>',C:'<span class="ops-chip g">C</span>'};
  var rows=l.map(function(x){ return '<tr><td>'+cls[x.cls]+'</td><td><b>'+esc(iname(x.key))+'</b></td><td class="n">'+fm(x.q,2)+'</td><td class="n">'+fm(x.v)+'</td><td class="n">'+fm(100*x.share,2)+'%</td><td class="n">'+fm(100*x.cum,1)+'%</td></tr>'; }).join("");
  return '<div class="ops-kpis">'+H().kpi("#c0392b","صنف A",String(n.A),fm(100*(R.tot?v.A/R.tot:0),1)+"% من قيمة الصرف",false)+H().kpi("#B8891A","صنف B",String(n.B),fm(100*(R.tot?v.B/R.tot:0),1)+"% من قيمة الصرف",false)+H().kpi("#1f7a4c","صنف C",String(n.C),fm(100*(R.tot?v.C/R.tot:0),1)+"% من قيمة الصرف",false)+H().kpi("#0f2a52","قيمة الصرف في الفترة",fm(R.tot),"مجموع تكلفة الإخراج",true)+'</div>'+
   '<div class="ops-card"><div class="ops-tools ops-noprint"><select onchange="wh3AbcPer(this.value)">'+[[90,"آخر 90 يوم"],[180,"آخر 6 شهور"],[365,"آخر سنة"]].map(function(p){return '<option value="'+p[0]+'"'+(per===p[0]?' selected':'')+'>'+p[1]+'</option>';}).join("")+'</select><div class="ops-sp"></div><button type="button" class="btn ghost" onclick="wh3AbcXls()">⬇ Excel</button></div>'+
   (rows?'<div class="ops-wrap"><table class="ops-tbl"><thead><tr><th>الفئة</th><th>الصنف</th><th class="n">كمية الصرف</th><th class="n">قيمة الصرف</th><th class="n">النسبة</th><th class="n">تراكمي</th></tr></thead><tbody>'+rows+'</tbody></table></div>':'<div class="ops-empty">لا يوجد صرف في الفترة</div>')+
   '<div class="ops-note">الترتيب بقيمة الإخراج (تكلفة الصرف) في الفترة. A = الأصناف اللي بتغطي أول 80% من قيمة الصرف (تركيز الرقابة عليها)، B لحد 95%، C الباقي. التصنيف بيتحسب لحظيًا من حركات المخزون.</div></div>';
}
window.wh3AbcPer=function(v){ W3.abc.per=+v||365; render3("stockAbc"); };
window.wh3AbcXls=function(){ try{ var R=abcCalc(W3.abc.per||365), a=[["الفئة","الصنف","كمية الصرف","قيمة الصرف","النسبة","تراكمي"]]; R.rows.forEach(function(x){ a.push([x.cls,iname(x.key),r3(x.q),r2(x.v),r2(100*x.share),r2(100*x.cum)]); }); H().xls(a,"تصنيف ABC","stock_abc"); }catch(e){ toast("تعذر التصدير","err"); } };
/* ================= 4) حجوزات المخزون ================= */
function resActive(){ return G("resv").filter(function(x){ return (x.status||"active")==="active"; }); }
function resPage(){
  if(!need("stockControl","view")) return '<div class="ops-card ops-empty">ليس لديك صلاحية عرض المخزون.</div>';
  var A=agg(), res=new Map();
  resActive().forEach(function(x){ var k=String(x.key||""); res.set(k,(res.get(k)||0)+num(x.qty)); });
  var l=G("resv").slice().sort(function(a,b){ return String(b.date||"").localeCompare(String(a.date||"")); });
  var rows=l.map(function(x){
    var k=String(x.key||""), tot=A.get(k)?A.get(k).qty:0, rq=res.get(k)||0, av=tot-rq;
    var ex=expDays(x.exp);
    var st=(x.status||"active")!=="active"?'<span class="ops-chip n">مُفرج</span>':(ex!=null&&ex<0?'<span class="ops-chip r">منتهي ولسه محجوز</span>':'<span class="ops-chip g">محجوز</span>');
    return '<tr class="'+(ex!=null&&ex<0&&(x.status||"active")==="active"?'bad':'')+'"><td>'+esc(String(x.date||"").slice(0,10))+'</td><td><b>'+esc(iname(k))+'</b></td><td>'+esc(whNameOf(x.whId)||"—")+'</td><td class="n">'+fm(x.qty,2)+'</td><td class="n">'+fm(tot,2)+'</td><td class="n">'+fm(av,2)+'</td><td>'+esc(x.ref||"—")+'</td><td>'+esc(x.customer||"—")+'</td><td>'+esc(String(x.exp||"").slice(0,10)||"—")+'</td><td>'+st+'</td><td>'+
      ((x.status||"active")==="active"&&need("stockControl","edit")?'<button type="button" class="btn ghost" onclick="wh3ResRelease('+x._id+')">إفراج</button> ':'')+
      (need("stockControl","delete")?'<button type="button" class="btn ghost" onclick="wh3ResDel('+x._id+')">🗑</button>':'')+'</td></tr>';
  }).join("");
  var add=need("stockControl","add")?'<button type="button" class="btn" onclick="wh3ResNew()">＋ حجز جديد</button>':'';
  var totR=0; resActive().forEach(function(x){ totR+=num(x.qty); });
  return '<div class="ops-kpis">'+H().kpi("#0f2a52","حجوزات نشطة",String(resActive().length),"محتاجة متابعة",false)+H().kpi("#B8891A","إجمالي الكمية المحجوزة",fm(totR),"على كل الأصناف",false)+H().kpi("#c0392b","حجوزات منتهية",String(resActive().filter(function(x){var d=expDays(x.exp);return d!=null&&d<0;}).length),"فات تاريخها ولسه محجوزة",false)+'</div>'+
   '<div class="ops-card"><div class="ops-tools"><h3 style="margin:0">حجوزات المخزون ('+l.length+')</h3><div class="ops-sp"></div>'+add+'</div>'+
   (rows?'<div class="ops-wrap"><table class="ops-tbl"><thead><tr><th>التاريخ</th><th>الصنف</th><th>المخزن</th><th class="n">المحجوز</th><th class="n">الرصيد الكلي</th><th class="n">المتاح</th><th>المرجع</th><th>العميل</th><th>ينتهي</th><th>الحالة</th><th></th></tr></thead><tbody>'+rows+'</tbody></table></div>':'<div class="ops-empty">لا توجد حجوزات</div>')+
   '<div class="ops-note">الحجز بيمنع بيع الكمية مرتين في المتابعة فقط — مش حركة مخزون ومش بيخصم من الرصيد. المتاح = الرصيد الكلي − إجمالي المحجوز النشط لنفس الصنف.</div></div>';
}
window.wh3ResNew=function(){
  if(!need("stockControl","add")) return toast("ليس لديك صلاحية","err");
  var A=agg(), res=new Map(); resActive().forEach(function(x){ res.set(String(x.key||""),(res.get(String(x.key||""))||0)+num(x.qty)); });
  var opts=keysAll().map(function(k){ var q=A.get(k)?A.get(k).qty:0, av=q-(res.get(k)||0); return [k,iname(k)+" — متاح "+fm(av,2)]; });
  H().openForm("حجز كمية",[
    {k:"date",l:"التاريخ",t:"date",req:1,def:today()},
    {k:"key",l:"الصنف",t:"select",o:opts,req:1,w:1},
    {k:"qty",l:"الكمية المحجوزة",t:"number",req:1},
    {k:"exp",l:"ينتهي في",t:"date"},
    {k:"ref",l:"المرجع (أوردر / عرض سعر)"},
    {k:"customer",l:"العميل"},
    {k:"whId",l:"المخزن",t:"select",o:[["","— كل المخازن —"]].concat((whLeafList()||[]).map(function(w){return [String(w.id),w.name||w.code||""];}))},
    {k:"note",l:"ملاحظات",t:"area",w:1}
  ],null,async function(o){
    var k=String(o.key), q=num(o.qty), av=(A.get(k)?A.get(k).qty:0)-(res.get(k)||0);
    if(q>av+0.0005 && !await askConfirm("الكمية المحجوزة أكبر من المتاح ("+fm(av,2)+"). تحفظ برضه؟")) return;
    o.whName=o.whId?whNameOf(o.whId):""; o.status="active"; o.by=me();
    await H().save("resv",o); toast("تم الحجز","ok"); render3("stockReserve");
  });
};
window.wh3ResRelease=async function(id){
  if(!need("stockControl","edit")) return toast("ليس لديك صلاحية","err");
  var rec=G("resv").find(function(x){return String(x._id)===String(id);}); if(!rec) return;
  if(!await askConfirm("إفراج عن الحجز؟")) return;
  try{ Object.assign(rec,{status:"released",releasedBy:me(),releasedAt:new Date().toISOString()}); await H().save("resv",rec); toast("تم الإفراج","ok"); render3("stockReserve"); }catch(e){ toast("تعذر الحفظ: "+(e&&e.message||e),"err"); }
};
window.wh3ResDel=async function(id){
  if(!need("stockControl","delete")) return toast("ليس لديك صلاحية","err");
  var rec=G("resv").find(function(x){return String(x._id)===String(id);}); if(!rec) return;
  if(!await askConfirm("حذف الحجز؟")) return;
  try{ await H().del("resv",rec); toast("تم الحذف","ok"); render3("stockReserve"); }catch(e){ toast("تعذر الحذف: "+(e&&e.message||e),"err"); }
};
/* ================= 5) أمر شراء من الحد الأدنى ================= */
function poSuggest(){
  var A=agg(), ld=7, mn=new Map(), use=new Map();
  var c=G("cfg").find(function(x){ return x.key==="leadDays"; }); if(c&&+c.v>0) ld=+c.v;
  G("minlvl").forEach(function(r){ if(String(r.key).charAt(0)==="W") return; mn.set(String(r.key),num(r.min)); });
  var from=iso(new Date(Date.now()-90*864e5));
  invRows().forEach(function(r){ if(r.movement_type!=="issue") return; if(String(r.movement_date||"").slice(0,10)<from) return; var k=ikey(r); use.set(k,(use.get(k)||0)+Math.abs(num(r.qty))); });
  var out=[];
  var keys=new Set(Array.from(A.keys()).concat(Array.from(mn.keys())));
  keys.forEach(function(k){
    var q=A.get(k)?A.get(k).qty:0, m=mn.has(k)?mn.get(k):null, u90=use.get(k)||0, ad=u90/90;
    var cover=ad>0&&q>0?q/ad:null;
    var sug=ad>0?Math.max(0,Math.ceil(ad*(ld+30)-q)):0;
    if(!(sug>0)) sug=Math.max(0,Math.ceil((m||0)-q));
    var low=(m!=null&&q<m), zero=q<=0.0005;
    if(!low&&!zero&&!(cover!=null&&cover<ld)&&!(sug>0)) return;
    if(!(sug>0)) return;
    var avg=A.get(k)&&A.get(k).qty>0.0005?A.get(k).val/A.get(k).qty:0;
    out.push({key:k,q:q,min:m,ad:ad,cover:cover,sug:sug,avg:avg,val:sug*avg});
  });
  out.sort(function(a,b){ return (b.sug*b.avg)-(a.sug*a.avg)||iname(a.key).localeCompare(iname(b.key),"ar"); });
  return out;
}
function poPage(){
  if(!need("stockControl","view")) return '<div class="ops-card ops-empty">ليس لديك صلاحية عرض المخزون.</div>';
  var l=poSuggest(), sel=W3.po.sel||{}, totV=0;
  var rows=l.map(function(x,i){
    var on=!!sel[x.key]; if(on) totV+=x.val;
    return '<tr class="'+(x.q<=0.0005?'bad':'')+'"><td><input type="checkbox" '+(on?'checked':'')+' onchange="wh3PoSel(\''+at(x.key)+'\',this.checked)"></td><td><b>'+esc(iname(x.key))+'</b></td><td class="n">'+fm(x.q,2)+'</td><td class="n">'+(x.min==null?'—':fm(x.min,2))+'</td><td class="n">'+(x.ad>0?fm(x.ad,2):'—')+'</td><td class="n">'+(x.cover==null?'—':fm(x.cover,0)+' يوم')+'</td><td class="n"><b>'+fm(x.sug,0)+'</b></td><td class="n">'+fm(x.avg,2)+'</td><td class="n">'+fm(x.val)+'</td></tr>';
  }).join("");
  var docs=G("apo").slice().sort(function(a,b){ return String(b.date||"").localeCompare(String(a.date||"")); });
  var dRows=docs.map(function(d){ var v=0; (d.lines||[]).forEach(function(x){ v+=num(x.qty)*num(x.cost); });
    return '<tr><td>'+esc(String(d.date||"").slice(0,10))+'</td><td><b>'+esc(d.no||"")+'</b></td><td>'+esc(d.supplier||"—")+'</td><td class="n">'+(d.lines||[]).length+'</td><td class="n">'+fm(v)+'</td><td>'+esc(d.by||"")+'</td><td><button type="button" class="btn ghost" onclick="wh3PoOpen('+d._id+')">عرض</button> '+(need("stockControl","delete")?'<button type="button" class="btn ghost" onclick="wh3PoDel('+d._id+')">🗑</button>':'')+'</td></tr>'; }).join("");
  var nSel=Object.keys(sel).filter(function(k){ return sel[k]; }).length;
  return '<div class="ops-card"><div class="ops-tools"><h3 style="margin:0">مقترح الشراء ('+l.length+' صنف)</h3><div class="ops-sp"></div>'+
    '<label>المورد <input id="wh3PoSup" list="wh3Sup2" placeholder="اكتب أو اختر"></label>'+
    '<button type="button" class="btn" onclick="wh3PoSave()">💾 حفظ طلب مقترح ('+nSel+' صنف / '+fm(totV)+')</button>'+
    '<button type="button" class="btn ghost" onclick="wh3PoAll(true)">تحديد الكل</button><button type="button" class="btn ghost" onclick="wh3PoAll(false)">إلغاء التحديد</button></div>'+
    '<datalist id="wh3Sup2">'+((ST().suppliers||[]).map(function(s){return s.name;}).filter(Boolean).slice(0,500).map(function(n){return '<option value="'+at(n)+'">';}).join(""))+'</datalist>'+
    (rows?'<div class="ops-wrap"><table class="ops-tbl"><thead><tr><th></th><th>الصنف</th><th class="n">الرصيد</th><th class="n">الحد الأدنى</th><th class="n">صرف/يوم</th><th class="n">يكفي</th><th class="n">مقترح الطلب</th><th class="n">متوسط التكلفة</th><th class="n">القيمة</th></tr></thead><tbody>'+rows+'</tbody></table></div>':'<div class="ops-empty">كل الأصناف فوق الحد الأدنى — مفيش مقترح شراء</div>')+
    '<div class="ops-note">المقترح = معدل الصرف اليومي (آخر 90 يوم) × (مدة التوريد + 30 يوم تغطية) − الرصيد. الأصناف اللي تحت الحد الأدنى ومالهاش صرف بتظهر بفرق الحد الأدنى. الحفظ بيعمل مستند طلب مقترح للمراجعة فقط، وما بيعملش أمر شراء في شاشة المشتريات — بتدخله هناك بعد المراجعة.</div></div>'+
    '<div class="ops-card"><h3>طلبات مقترحة محفوظة ('+docs.length+')</h3>'+(dRows?'<div class="ops-wrap"><table class="ops-tbl"><thead><tr><th>التاريخ</th><th>الرقم</th><th>المورد</th><th class="n">سطور</th><th class="n">القيمة</th><th>أنشأه</th><th></th></tr></thead><tbody>'+dRows+'</tbody></table></div>':'<div class="ops-empty">لا توجد طلبات محفوظة</div>')+'</div>';
}
window.wh3PoSel=function(k,v){ W3.po.sel=W3.po.sel||{}; W3.po.sel[k]=!!v; render3("autoPo"); };
window.wh3PoAll=function(v){ var l=poSuggest(); W3.po.sel={}; if(v) l.forEach(function(x){ W3.po.sel[x.key]=true; }); render3("autoPo"); };
window.wh3PoSave=async function(){
  if(!need("stockControl","add")) return toast("ليس لديك صلاحية","err");
  var l=poSuggest().filter(function(x){ return W3.po.sel&&W3.po.sel[x.key]; });
  if(!l.length) return toast("حدد صنف واحد على الأقل","err");
  var sup=(document.getElementById("wh3PoSup")||{}).value||"";
  var no="PR-"+today().replace(/-/g,"")+"-"+String(G("apo").length+1).padStart(3,"0");
  try{
    await H().save("apo",{no:no,date:today(),supplier:sup,lines:l.map(function(x){ return {key:x.key,qty:x.sug,cost:r2(x.avg),unit:unitOf(String(x.key).split("|")[0])}; }),by:me(),status:"draft"});
    W3.po.sel={}; toast("تم حفظ الطلب المقترح","ok"); render3("autoPo");
  }catch(e){ toast("تعذر الحفظ: "+(e&&e.message||e),"err"); }
};
window.wh3PoOpen=function(id){
  var d=G("apo").find(function(x){ return String(x._id)===String(id); }); if(!d) return;
  var v=0; (d.lines||[]).forEach(function(x){ v+=num(x.qty)*num(x.cost); });
  var rows=(d.lines||[]).map(function(x){ return '<tr><td><b>'+esc(iname(x.key))+'</b></td><td>'+esc(x.unit||"")+'</td><td class="n">'+fm(x.qty,2)+'</td><td class="n">'+fm(x.cost,2)+'</td><td class="n">'+fm(num(x.qty)*num(x.cost))+'</td></tr>'; }).join("");
  H().css();
  var ov=document.createElement("div"); ov.id="opsOv"; ov.className="ops-ov";
  ov.innerHTML='<div class="ops-md" style="width:min(760px,100%)"><h3>طلب شراء مقترح '+esc(d.no||"")+'</h3><div class="sub" style="color:#5b6676;font-size:12px;margin-bottom:8px">'+esc(String(d.date||"").slice(0,10))+' · '+esc(d.supplier||"—")+' · الإجمالي '+fm(v)+' '+esc(cur())+'</div><div class="ops-wrap"><table class="ops-tbl"><thead><tr><th>الصنف</th><th>الوحدة</th><th class="n">الكمية</th><th class="n">التكلفة</th><th class="n">القيمة</th></tr></thead><tbody>'+rows+'</tbody></table></div><div class="acts" style="display:flex;gap:8px;margin-top:12px"><button type="button" class="btn ghost" onclick="window.print()">🖨 طباعة</button><button type="button" class="btn ghost" onclick="opsClose()">إغلاق</button></div></div>';
  document.body.appendChild(ov);
};
window.wh3PoDel=async function(id){
  if(!need("stockControl","delete")) return toast("ليس لديك صلاحية","err");
  var d=G("apo").find(function(x){ return String(x._id)===String(id); }); if(!d) return;
  if(!await askConfirm("حذف الطلب المقترح؟")) return;
  try{ await H().del("apo",d); toast("تم الحذف","ok"); render3("autoPo"); }catch(e){ toast("تعذر الحذف: "+(e&&e.message||e),"err"); }
};
/* ================= 6) مقارنة جرد بجرد ================= */
function countMap(c){ var m=new Map(); (c&&c.lines||[]).forEach(function(x){ m.set(String(x.key||(x.dia+"|")),{sys:num(x.sys),counted:num(x.counted),name:x.name||iname(x.key),unit:x.unit||"",avg:num(x.avg)}); }); return m; }
function cmpPage(){
  if(!need("stockControl","view")) return '<div class="ops-card ops-empty">ليس لديك صلاحية عرض المخزون.</div>';
  var cs=G("count").slice().sort(function(a,b){ return String(b.date||"").localeCompare(String(a.date||""))||(b._id-a._id); });
  if(!cs.length) return '<div class="ops-card ops-empty">مفيش عمليات جرد محفوظة بعد — اعمل جرد من شاشة «تنبيهات المخزون والجرد».</div>';
  if(!W3.cmp.a||!cs.some(function(c){return String(c._id)===String(W3.cmp.a);})) W3.cmp.a=String(cs[0]._id);
  if(!W3.cmp.b||!cs.some(function(c){return String(c._id)===String(W3.cmp.b);})) W3.cmp.b=String((cs[1]||cs[0])._id);
  var A=cs.find(function(c){return String(c._id)===String(W3.cmp.a);}), B=cs.find(function(c){return String(c._id)===String(W3.cmp.b);});
  var ma=countMap(A), mb=countMap(B), keys=new Set();
  ma.forEach(function(v,k){ keys.add(k); }); mb.forEach(function(v,k){ keys.add(k); });
  var out=[];
  keys.forEach(function(k){
    var a=ma.get(k), b=mb.get(k);
    var c1=a?a.counted:null, c2=b?b.counted:null;
    var d1=a?(num(a.counted)-num(a.sys)):null, d2=b?(num(b.counted)-num(b.sys)):null;
    var ch=(c1!=null&&c2!=null)?(c2-c1):null;
    if(ch!=null&&Math.abs(ch)<0.0005&&Math.abs(num(d1))<0.0005&&Math.abs(num(d2))<0.0005) return;
    out.push({k:k,name:(a&&a.name)||(b&&b.name)||iname(k),c1:c1,c2:c2,d1:d1,d2:d2,ch:ch,avg:(b&&b.avg)||(a&&a.avg)||0});
  });
  out.sort(function(x,y){ return Math.abs((y.ch||0)*(y.avg||0))-Math.abs((x.ch||0)*(x.avg||0)); });
  var dq=0,dv=0; out.forEach(function(x){ if(x.ch!=null){ dq+=x.ch; dv+=x.ch*(x.avg||0); } });
  var opt=function(sel){ return cs.map(function(c){ return '<option value="'+at(c._id)+'"'+(String(sel)===String(c._id)?' selected':'')+'>'+esc(String(c.date||"").slice(0,10))+' · '+esc(c.whName||"")+' · '+esc(c.by||"")+'</option>'; }).join(""); };
  var rows=out.map(function(x){
    return '<tr><td><b>'+esc(x.name)+'</b></td><td class="n">'+(x.c1==null?'—':fm(x.c1,2))+'</td><td class="n">'+(x.c2==null?'—':fm(x.c2,2))+'</td><td class="n '+(x.ch>0?'pos':x.ch<0?'neg':'')+'">'+(x.ch==null?'—':fm(x.ch,2))+'</td><td class="n">'+(x.d1==null?'—':fm(x.d1,2))+'</td><td class="n">'+(x.d2==null?'—':fm(x.d2,2))+'</td><td class="n">'+(x.ch==null?'—':fm(x.ch*(x.avg||0)))+'</td></tr>';
  }).join("");
  return '<div class="ops-kpis">'+H().kpi("#0f2a52","أصناف مختلفة",String(out.length),"بين الجردين",false)+H().kpi((dq<0?"#c0392b":"#1f7a4c"),"صافي تغير الكمية",fm(dq,2),"العدّ التاني − الأول",false)+H().kpi((dv<0?"#c0392b":"#1f7a4c"),"صافي تغير القيمة",fm(dv),"بمتوسط التكلفة",true)+'</div>'+
   '<div class="ops-card"><div class="ops-tools ops-noprint"><label>الجرد الأول <select onchange="wh3Cmp(\'a\',this.value)">'+opt(W3.cmp.a)+'</select></label><label>الجرد التاني <select onchange="wh3Cmp(\'b\',this.value)">'+opt(W3.cmp.b)+'</select></label><div class="ops-sp"></div><button type="button" class="btn ghost" onclick="wh3CmpXls()">⬇ Excel</button><button type="button" class="btn ghost" onclick="window.print()">🖨 طباعة</button></div>'+
   '<div class="sub">'+esc(String(A.date||"").slice(0,10))+' · '+esc(A.whName||"")+' ⟵ مقابل ⟶ '+esc(String(B.date||"").slice(0,10))+' · '+esc(B.whName||"")+'</div>'+
   (rows?'<div class="ops-wrap"><table class="ops-tbl"><thead><tr><th>الصنف</th><th class="n">عدّ الجرد الأول</th><th class="n">عدّ الجرد التاني</th><th class="n">التغير</th><th class="n">فرق الأول (فعلي−دفتري)</th><th class="n">فرق التاني</th><th class="n">قيمة التغير</th></tr></thead><tbody>'+rows+'</tbody></table></div>':'<div class="ops-empty">الجردين متطابقين — مفيش فروق</div>')+
   '<div class="ops-note">بتقارن الأعداد الفعلية في الجردين. لو الجردين لمخزنين مختلفين، الفرق معناه نقل بين المخازن أو اختلاف عدّ.</div></div>';
}
window.wh3Cmp=function(w,v){ W3.cmp[w]=v; render3("countCompare"); };
window.wh3CmpXls=function(){ try{ var a=[["الصنف","عدّ 1","عدّ 2","التغير","فرق 1","فرق 2"]]; var cs=G("count"); var A=cs.find(function(c){return String(c._id)===String(W3.cmp.a);}), B=cs.find(function(c){return String(c._id)===String(W3.cmp.b);}); var ma=countMap(A), mb=countMap(B); var keys=new Set(); ma.forEach(function(v,k){keys.add(k);}); mb.forEach(function(v,k){keys.add(k);}); keys.forEach(function(k){ var x=ma.get(k), y=mb.get(k); a.push([(x&&x.name)||(y&&y.name)||iname(k), x?x.counted:"", y?y.counted:"", (x&&y)?r3(num(y.counted)-num(x.counted)):"", x?r3(num(x.counted)-num(x.sys)):"", y?r3(num(y.counted)-num(y.sys)):""]); }); H().xls(a,"مقارنة جرد","count_compare"); }catch(e){ toast("تعذر التصدير","err"); } };
/* ================= 7) الرفوف والمواقع ================= */
function shelfName(id){ var s=G("shelf").find(function(x){ return String(x._id)===String(id); }); return s?(s.code?s.code+" · ":"")+(s.name||""):"—"; }
function shelfPage(){
  if(!need("stockControl","view")) return '<div class="ops-card ops-empty">ليس لديك صلاحية عرض المخزون.</div>';
  var t=W3.tab.shelves||"sh";
  if(t==="loc"){
    var l=G("sloc").slice().sort(function(a,b){ return String(a.key||"").localeCompare(String(b.key||""),"ar"); });
    var rows=l.map(function(x){ return '<tr><td><b>'+esc(shelfName(x.shelfId))+'</b></td><td>'+esc(iname(x.key))+'</td><td class="n">'+(x.qty===""||x.qty==null?'—':fm(x.qty,2))+'</td><td>'+esc(x.note||"")+'</td><td>'+
      (need("stockControl","edit")?'<button type="button" class="btn ghost" onclick="wh3LocEdit('+x._id+')">✎</button> ':'')+(need("stockControl","delete")?'<button type="button" class="btn ghost" onclick="wh3LocDel('+x._id+')">🗑</button>':'')+'</td></tr>'; }).join("");
    var add=need("stockControl","add")?'<button type="button" class="btn" onclick="wh3LocNew()">＋ تحديد موقع صنف</button>':'';
    return '<div class="ops-card"><div class="ops-tools"><h3 style="margin:0">مواقع الأصناف ('+l.length+')</h3><div class="ops-sp"></div>'+add+'</div>'+
      (rows?'<div class="ops-wrap"><table class="ops-tbl"><thead><tr><th>الرف</th><th>الصنف</th><th class="n">السعة / الكمية</th><th>ملاحظات</th><th></th></tr></thead><tbody>'+rows+'</tbody></table></div>':'<div class="ops-empty">لسه مفيش مواقع محددة</div>')+
      '<div class="ops-note">الموقع تنظيمي للبحث السريع عن الصنف في المخزن — مش مرتبط بحركة المخزون ولا بيأثر على الرصيد.</div></div>';
  }
  var sh=G("shelf").slice().sort(function(a,b){ return String(a.code||"").localeCompare(String(b.code||"")); });
  var rows=sh.map(function(x){
    var n=G("sloc").filter(function(y){ return String(y.shelfId)===String(x._id); }).length;
    return '<tr><td><b>'+esc(x.code||"—")+'</b></td><td>'+esc(x.name||"")+'</td><td>'+esc(whNameOf(x.whId)||"—")+'</td><td>'+esc(x.zone||"")+'</td><td class="n">'+n+'</td><td>'+esc(x.note||"")+'</td><td>'+
      (need("stockControl","edit")?'<button type="button" class="btn ghost" onclick="wh3ShEdit('+x._id+')">✎</button> ':'')+(need("stockControl","delete")?'<button type="button" class="btn ghost" onclick="wh3ShDel('+x._id+')">🗑</button>':'')+'</td></tr>';
  }).join("");
  var add=need("stockControl","add")?'<button type="button" class="btn" onclick="wh3ShNew()">＋ رف جديد</button>':'';
  return '<div class="ops-card"><div class="ops-tools"><h3 style="margin:0">الرفوف ('+sh.length+')</h3><div class="ops-sp"></div>'+add+'</div>'+
    (rows?'<div class="ops-wrap"><table class="ops-tbl"><thead><tr><th>الكود</th><th>الاسم</th><th>المخزن</th><th>المنطقة</th><th class="n">أصناف</th><th>ملاحظات</th><th></th></tr></thead><tbody>'+rows+'</tbody></table></div>':'<div class="ops-empty">لسه مفيش رفوف — ابدأ بإضافة رف</div>')+'</div>';
}
function shelfForm(rec,title,cb){
  H().openForm(title,[
    {k:"code",l:"كود الرف",req:1},
    {k:"name",l:"اسم / وصف الرف"},
    {k:"whId",l:"المخزن",t:"select",o:[["","— بدون —"]].concat((whLeafList()||[]).map(function(w){return [String(w.id),w.name||w.code||""];}))},
    {k:"zone",l:"المنطقة / الصالة"},
    {k:"note",l:"ملاحظات",t:"area",w:1}
  ],rec,cb);
}
window.wh3ShNew=function(){ if(!need("stockControl","add")) return toast("ليس لديك صلاحية","err"); shelfForm(null,"رف جديد",async function(o){ o.whName=o.whId?whNameOf(o.whId):""; await H().save("shelf",o); toast("تم الحفظ","ok"); render3("shelves"); }); };
window.wh3ShEdit=function(id){ if(!need("stockControl","edit")) return toast("ليس لديك صلاحية","err"); var rec=G("shelf").find(function(x){return String(x._id)===String(id);}); if(!rec) return; shelfForm(rec,"تعديل رف",async function(o){ Object.assign(rec,o); rec.whName=o.whId?whNameOf(o.whId):""; await H().save("shelf",rec); toast("تم التعديل","ok"); render3("shelves"); }); };
window.wh3ShDel=async function(id){ if(!need("stockControl","delete")) return toast("ليس لديك صلاحية","err"); var rec=G("shelf").find(function(x){return String(x._id)===String(id);}); if(!rec) return; if(G("sloc").some(function(y){return String(y.shelfId)===String(id);})) return toast("الرف عليه أصناف — انقل الأصناف الأول","err"); if(!await askConfirm("حذف الرف؟")) return; try{ await H().del("shelf",rec); toast("تم الحذف","ok"); render3("shelves"); }catch(e){ toast("تعذر الحذف: "+(e&&e.message||e),"err"); } };
function locForm(rec,title,cb){
  H().openForm(title,[
    {k:"shelfId",l:"الرف",t:"select",o:[["","— اختر —"]].concat(G("shelf").map(function(s){ return [String(s._id),(s.code?s.code+" · ":"")+(s.name||"")]; })),req:1,w:1},
    {k:"key",l:"الصنف",t:"select",o:keysAll().map(function(k){return [k,iname(k)];}),req:1,w:1},
    {k:"qty",l:"سعة الرف / الكمية (اختياري)",t:"number"},
    {k:"note",l:"ملاحظات",t:"area",w:1}
  ],rec,cb);
}
window.wh3LocNew=function(){ if(!need("stockControl","add")) return toast("ليس لديك صلاحية","err"); if(!G("shelf").length) return toast("أضف رف الأول","err"); locForm(null,"تحديد موقع صنف",async function(o){ await H().save("sloc",o); toast("تم الحفظ","ok"); render3("shelves"); }); };
window.wh3LocEdit=function(id){ if(!need("stockControl","edit")) return toast("ليس لديك صلاحية","err"); var rec=G("sloc").find(function(x){return String(x._id)===String(id);}); if(!rec) return; locForm(rec,"تعديل موقع صنف",async function(o){ Object.assign(rec,o); await H().save("sloc",rec); toast("تم التعديل","ok"); render3("shelves"); }); };
window.wh3LocDel=async function(id){ if(!need("stockControl","delete")) return toast("ليس لديك صلاحية","err"); var rec=G("sloc").find(function(x){return String(x._id)===String(id);}); if(!rec) return; if(!await askConfirm("حذف الموقع؟")) return; try{ await H().del("sloc",rec); toast("تم الحذف","ok"); render3("shelves"); }catch(e){ toast("تعذر الحذف: "+(e&&e.message||e),"err"); } };
/* ================= 8) الباركود والملصقات ================= */
function itemCode(k){
  var dia=String(k).split("|")[0];
  try{ if(typeof window.itemCodeOf==="function"){ var c0=window.itemCodeOf(dia); if(c0) return c0; } }catch(e){}
  try{ if(typeof codeOf==="function"){ var c=codeOf(dia); if(c) return c; } }catch(e){}
  try{ var i=(itemNames()||[]).indexOf(dia); if(i>=0) return String(i+1).padStart(3,"0"); }catch(e){}
  return "0";
}
function bcPage(){
  if(!need("stockControl","view")) return '<div class="ops-card ops-empty">ليس لديك صلاحية عرض المخزون.</div>';
  var A=agg(), keys=keysAll(), sel=W3.bc.sel||{}, nSel=0;
  keys.forEach(function(k){ if(sel[k]) nSel++; });
  var rows=keys.map(function(k){
    var q=A.get(k)?A.get(k).qty:0;
    return '<tr><td><input type="checkbox" '+(sel[k]?'checked':'')+' onchange="wh3BcSel(\''+at(k)+'\',this.checked)"></td><td><b>'+esc(iname(k))+'</b></td><td class="n" dir="ltr">'+esc(itemCode(k))+'</td><td class="n">'+fm(q,2)+'</td></tr>';
  }).join("");
  var sheet=W3.bc.gen?bcSheet():'';
  return '<div class="ops-card"><div class="ops-tools ops-noprint"><h3 style="margin:0">اختر الأصناف ('+nSel+' من '+keys.length+')</h3><div class="ops-sp"></div>'+
    '<label>مقاس الملصق <select onchange="wh3BcSize(this.value)">'+[["38x25","38 × 25 مم"],["50x30","50 × 30 مم"],["70x40","70 × 40 مم"]].map(function(s){return '<option value="'+s[0]+'"'+(W3.bc.size===s[0]?' selected':'')+'>'+s[1]+'</option>';}).join("")+'</select></label>'+
    '<label>عدد النسخ <input type="number" min="1" max="50" value="'+(W3.bc.copy||1)+'" style="width:70px;min-width:0" onchange="wh3BcCopy(this.value)"></label>'+
    '<button type="button" class="btn" onclick="wh3BcGen()">🔲 توليد الملصقات</button>'+
    '<button type="button" class="btn ghost" onclick="window.print()">🖨 طباعة</button></div>'+
    '<div class="ops-wrap" style="max-height:340px;overflow:auto"><table class="ops-tbl"><thead><tr><th></th><th>الصنف</th><th class="n">الكود</th><th class="n">الرصيد</th></tr></thead><tbody>'+rows+'</tbody></table></div></div>'+
    '<div class="ops-card"><h3>ورقة الملصقات</h3><div class="sub">الباركود Code128 بكود الصنف الحالي. اطبع على ورق لاصق أو PDF.</div><div id="wh3Sheet">'+sheet+'</div>'+
    '<div class="ops-note">الكود الظاهر هو كود الصنف الحالي (ترتيب الصنف في القائمة). لو الأكواد هتتغير في تصليح أكواد الأصناف، اطبع الملصقات بعد التصليح.</div></div>';
}
function bcSheet(){
  var g=W3.bc.gen||[], copy=Math.max(1,Math.min(50,+W3.bc.copy||1)), h='';
  var sz={ "38x25":[34,120,2], "50x30":[46,160,2.4], "70x40":[62,220,3] }[W3.bc.size]||[34,120,2];
  g.forEach(function(x){
    for(var i=0;i<copy;i++){
      h+='<div class="w3-lbl"><svg class="bcsvg" data-v="'+at(x.code)+'" data-h="'+sz[0]+'" data-w="'+sz[2]+'"></svg><div class="nm">'+esc(x.name)+'</div><div class="cd">'+esc(x.code)+'</div></div>';
    }
  });
  return '<div class="w3-sheet">'+(h||'<div class="ops-empty">اختار أصناف واضغط توليد</div>')+'</div>';
}
function bcDraw(){
  var svgs=document.querySelectorAll("#wh3Sheet svg.bcsvg");
  if(!svgs.length) return;
  if(typeof window.JsBarcode!=="function"){
    for(var i=0;i<svgs.length;i++){ svgs[i].outerHTML='<div style="font-size:11px;color:#8f2418">باركود غير متاح (مكتبة الطباعة لم تتحمل)</div>'; }
    return;
  }
  for(var j=0;j<svgs.length;j++){
    (function(sv){
      try{ window.JsBarcode(sv,sv.getAttribute("data-v")||"0",{format:"CODE128",width:+sv.getAttribute("data-w")||2,height:+sv.getAttribute("data-h")||34,displayValue:false,margin:0}); }
      catch(e){ sv.outerHTML='<div style="font-size:11px;color:#8f2418">خطأ في الكود</div>'; }
    })(svgs[j]);
  }
}
window.wh3BcSel=function(k,v){ W3.bc.sel=W3.bc.sel||{}; W3.bc.sel[k]=!!v; W3.bc.gen=null; render3("barcode"); };
window.wh3BcSize=function(v){ W3.bc.size=v; W3.bc.gen=null; render3("barcode"); };
window.wh3BcCopy=function(v){ W3.bc.copy=Math.max(1,Math.min(50,+v||1)); render3("barcode"); };
window.wh3BcGen=function(){
  var sel=W3.bc.sel||{}, g=[];
  keysAll().forEach(function(k){ if(sel[k]) g.push({key:k,name:iname(k),code:itemCode(k)}); });
  if(!g.length) return toast("اختار صنف واحد على الأقل","err");
  W3.bc.gen=g; render3("barcode");
};
/* ================= 9) الدفعات والصلاحية ================= */
function batchPage(){
  if(!need("stockControl","view")) return '<div class="ops-card ops-empty">ليس لديك صلاحية عرض المخزون.</div>';
  var t=W3.tab.batches||"list", l=G("batch").slice();
  l.sort(function(a,b){ return String(a.exp||"9999").localeCompare(String(b.exp||"9999")); });
  var expSoon=l.filter(function(x){ var d=expDays(x.exp); return d!=null&&d<=90; });
  var rows=(t==="exp"?expSoon:l).map(function(x){
    var d=expDays(x.exp), bad=d!=null&&d<0, soon=d!=null&&d>=0&&d<=30;
    return '<tr class="'+(bad?'bad':'')+'"><td><b>'+esc(iname(x.key))+'</b></td><td>'+esc(x.batchNo||"—")+'</td><td class="n">'+fm(x.qty,2)+'</td><td>'+esc(String(x.mfg||"").slice(0,10)||"—")+'</td><td>'+esc(String(x.exp||"").slice(0,10)||"—")+'</td><td>'+(x.exp?H().expChip(x.exp):'<span class="ops-chip n">—</span>')+'</td><td>'+esc(whNameOf(x.whId)||"—")+'</td><td>'+esc(x.supplier||"")+'</td><td>'+
      (need("stockControl","edit")?'<button type="button" class="btn ghost" onclick="wh3BtEdit('+x._id+')">✎</button> ':'')+(need("stockControl","delete")?'<button type="button" class="btn ghost" onclick="wh3BtDel('+x._id+')">🗑</button>':'')+'</td></tr>';
  }).join("");
  var add=need("stockControl","add")?'<button type="button" class="btn" onclick="wh3BtNew()">＋ دفعة جديدة</button>':'';
  return '<div class="ops-kpis">'+H().kpi("#0f2a52","عدد الدفعات",String(l.length),"مسجلة",false)+H().kpi("#c0392b","منتهية",String(l.filter(function(x){var d=expDays(x.exp);return d!=null&&d<0;}).length),"تخلص فورًا",false)+H().kpi("#B8891A","تنتهي خلال 90 يوم",String(expSoon.length),"راجعها قبل البيع",false)+'</div>'+
   '<div class="ops-card"><div class="ops-tools"><h3 style="margin:0">'+(t==="exp"?"دفعات قرب الانتهاء أو منتهية":"كل الدفعات")+' ('+(t==="exp"?expSoon.length:l.length)+')</h3><div class="ops-sp"></div>'+add+'<button type="button" class="btn ghost" onclick="wh3BtXls()">⬇ Excel</button></div>'+
   (rows?'<div class="ops-wrap"><table class="ops-tbl"><thead><tr><th>الصنف</th><th>رقم الدفعة</th><th class="n">الكمية</th><th>الإنتاج</th><th>الانتهاء</th><th>الحالة</th><th>المخزن</th><th>المورد</th><th></th></tr></thead><tbody>'+rows+'</tbody></table></div>':'<div class="ops-empty">لا توجد دفعات مسجلة</div>')+
   '<div class="ops-note">الدفعات متابعة للصلاحية وتواريخ الانتهاء فقط — حركات المخزون مش مربوطة بدفعة، فالكمية هنا هي اللي بتسجلها يدويًا لكل دفعة.</div></div>';
}
function btForm(rec,title,cb){
  H().openForm(title,[
    {k:"key",l:"الصنف",t:"select",o:keysAll().map(function(k){return [k,iname(k)];}),req:1,w:1},
    {k:"batchNo",l:"رقم الدفعة / اللوط",req:1},
    {k:"qty",l:"الكمية",t:"number",req:1},
    {k:"mfg",l:"تاريخ الإنتاج",t:"date"},
    {k:"exp",l:"تاريخ الانتهاء",t:"date"},
    {k:"whId",l:"المخزن",t:"select",o:[["","— بدون —"]].concat((whLeafList()||[]).map(function(w){return [String(w.id),w.name||w.code||""];}))},
    {k:"supplier",l:"المورد"},
    {k:"note",l:"ملاحظات",t:"area",w:1}
  ],rec,cb);
}
window.wh3BtNew=function(){ if(!need("stockControl","add")) return toast("ليس لديك صلاحية","err"); btForm(null,"دفعة جديدة",async function(o){ if(o.exp&&o.mfg&&o.exp<o.mfg) return toast("تاريخ الانتهاء قبل الإنتاج","err"); o.by=me(); await H().save("batch",o); toast("تم الحفظ","ok"); render3("batches"); }); };
window.wh3BtEdit=function(id){ if(!need("stockControl","edit")) return toast("ليس لديك صلاحية","err"); var rec=G("batch").find(function(x){return String(x._id)===String(id);}); if(!rec) return; btForm(rec,"تعديل دفعة",async function(o){ if(o.exp&&o.mfg&&o.exp<o.mfg) return toast("تاريخ الانتهاء قبل الإنتاج","err"); Object.assign(rec,o); await H().save("batch",rec); toast("تم التعديل","ok"); render3("batches"); }); };
window.wh3BtDel=async function(id){ if(!need("stockControl","delete")) return toast("ليس لديك صلاحية","err"); var rec=G("batch").find(function(x){return String(x._id)===String(id);}); if(!rec) return; if(!await askConfirm("حذف الدفعة؟")) return; try{ await H().del("batch",rec); toast("تم الحذف","ok"); render3("batches"); }catch(e){ toast("تعذر الحذف: "+(e&&e.message||e),"err"); } };
window.wh3BtXls=function(){ try{ var a=[["الصنف","رقم الدفعة","الكمية","الإنتاج","الانتهاء","المخزن","المورد","ملاحظات"]]; G("batch").forEach(function(x){ a.push([iname(x.key),x.batchNo||"",num(x.qty),x.mfg||"",x.exp||"",whNameOf(x.whId)||"",x.supplier||"",x.note||""]); }); H().xls(a,"الدفعات والصلاحية","stock_batches"); }catch(e){ toast("تعذر التصدير","err"); } };
/* ================= ربط الشاشات ================= */
window.viewPurchaseReturn=function(){ return view3("purchaseReturn"); };
window.renderPurchaseReturn=function(){ return render3("purchaseReturn"); };
window.viewStockIn=function(){ return view3("stockIn"); };
window.renderStockIn=function(){ return render3("stockIn"); };
window.viewStockAging=function(){ return view3("stockAging"); };
window.renderStockAging=function(){ return render3("stockAging"); };
window.viewStockAbc=function(){ return view3("stockAbc"); };
window.renderStockAbc=function(){ return render3("stockAbc"); };
window.viewStockReserve=function(){ return view3("stockReserve"); };
window.renderStockReserve=function(){ return render3("stockReserve"); };
window.viewAutoPo=function(){ return view3("autoPo"); };
window.renderAutoPo=function(){ return render3("autoPo"); };
window.viewCountCompare=function(){ return view3("countCompare"); };
window.renderCountCompare=function(){ return render3("countCompare"); };
window.viewShelves=function(){ return view3("shelves"); };
window.renderShelves=function(){ return render3("shelves"); };
window.viewBarcode=function(){ return view3("barcode"); };
window.renderBarcode=function(){ return render3("barcode"); };
window.viewBatches=function(){ return view3("batches"); };
window.renderBatches=function(){ return render3("batches"); };
})();
