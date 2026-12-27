/* igPartyRecon — مطابقة أرصدة الأطراف مع GL: حساب GL لكل طرف بالاسم على الحسابات المشتركة + هيدر طباعة/PDF منسق */
(function(){
var R2=function(v){return (Math.round((Number(v)||0)*100)/100)||0};
var ESC=function(v){return glEsc(v)};
/* 1) قالب الطباعة المشترك: الـPDF ما بيعديش على igPrintEnh، فالهيدر (لوجو الشركة + لوجو المطور) لازم يكون متنسق جوه المستند نفسه */
window.glRptPrintDoc=function(title,bodyHtml){
  var pro=(typeof GL_PRO_PRINT!=="undefined")?GL_PRO_PRINT:"";
  return '<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><title>'+ESC(title||"تقرير")+'</title><style>th,thead th,tfoot td{-webkit-print-color-adjust:exact!important;print-color-adjust:exact!important}'+GL_RPT_PAGE_CSS+
  'body{padding:14px;color:#111}table{width:100%;border-collapse:collapse;font-size:12px}th{background:#1f4e79;color:#fff;padding:7px 6px;border:1px solid #16385a}td{padding:5px 7px;border:1px solid #cfd8e3}tbody tr:nth-child(even){background:#f5f9fd}.m{direction:ltr;text-align:center;font-variant-numeric:tabular-nums;white-space:nowrap}.tot td{background:#e3ecf7;font-weight:900;color:#1f4e79;border-top:2px solid #1f4e79}.warnbox{padding:10px 14px;border:1px solid #f3d38a;background:#fff8e1;color:#7a5c0b;border-radius:10px;font-weight:700;margin-bottom:12px}'+
  pro+
  '.glra-rpt-brand .lgo img,.glra-rpt-brand .dev img{display:block}.glra-rpt-brand .dev span{display:block;white-space:nowrap}'+
  '</style></head><body>'+glAcBrandHeader()+'<h2 style="text-align:center;color:#1f4e79;margin:4px 0 12px;font-size:17px">'+ESC(title||"")+'</h2>'+bodyHtml+glAcBrandFooter()+'</body></html>'};

/* 2) الحساب الصحيح: لو حساب GL مربوط بأكتر من طرف (زي حساب العملاء الموحد) رصيد GL للطرف = سطوره اللي عليها اسمه بس */
window.glPartyReconBuild=function(){
  glPartyReconSave();var f=glPartyReconState();
  if(!f.from||!f.to){toast("حدد من تاريخ وإلى تاريخ","err");return null}
  if(f.from>f.to){toast("تاريخ البداية أكبر من تاريخ النهاية","err");return null}
  var eMap={};glState.entries.forEach(function(e){if(e.status==="posted")eMap[e.id]=e});
  var accById={},accByCode={};glState.accounts.forEach(function(a){accById[String(a.id)]=a;if(a.account_code)accByCode[String(a.account_code)]=a});
  var links=glPartyLinkMap();
  var resolve=function(nm){var link=links.get(nm),a=null,how="";if(link){a=link.accountId?accById[String(link.accountId)]:null;if(a)how="account_id";if(!a&&link.accountCode){a=accByCode[String(link.accountCode)];if(a)how="account_code"}if(!a){a=(glState.accounts||[]).find(function(x){return String(x.account_name||"").trim()===nm});if(a)how="name"}}return{a:a,how:how}};
  var kinds=f.kind==="all"?["clientTB","supplierTB"]:f.kind==="customer"?["clientTB"]:["supplierTB"];
  /* كل الأطراف (للنوعين) عشان نعرف الحساب المشترك حتى لو الفلتر نوع واحد */
  var allParties=[];["clientTB","supplierTB"].forEach(function(kind){var customer=kind==="clientTB";var names=new Set(partyNames(customer?state.customers:state.suppliers));var mv=[];try{mv=tbMovements(kind)||[]}catch(e){mv=[]}mv.forEach(function(m){names.add(m.party)});names.forEach(function(nm){allParties.push({nm:nm,kind:kind,customer:customer,mv:mv.filter(function(m){return m.party===nm})})})});
  var users={};/* accountId -> set of party keys */
  allParties.forEach(function(p){var r=resolve(p.nm);p.a=r.a;p.how=r.how;if(r.a){var k=String(r.a.id);(users[k]||(users[k]=[])).push(p)}});
  /* سطور GL المرحلة حتى "إلى تاريخ" مجمعة لكل حساب، ولكل (حساب، اسم طرف) */
  var byAcc={},byAccParty={};
  glState.lines.forEach(function(l){var e=eMap[l.entry_id];if(!e)return;var dt=String(e.entry_date||"").slice(0,10);if(dt>f.to)return;var v=Number(l.debit||0)-Number(l.credit||0),aid=String(l.account_id);
    var o=byAcc[aid]||(byAcc[aid]={open:0,move:0});if(dt<f.from)o.open+=v;else o.move+=v;
    var pn=String(l.party_name||"").trim(),pt=String(l.party_type||"").trim();var key=aid+"|"+pn+"|"+pt;var q=byAccParty[key]||(byAccParty[key]={open:0,move:0,aid:aid,pn:pn,pt:pt});if(dt<f.from)q.open+=v;else q.move+=v});
  var subCache={};var subOf=function(id){return subCache[id]||(subCache[id]=glPartyReconSubtreeIds(id))};
  var sharedRoots=Object.keys(users).filter(function(k){return users[k].length>1});
  var claimed={};/* key used by a party */
  var rows=[],unlinked=[];
  allParties.forEach(function(p){
    if(kinds.indexOf(p.kind)<0&&!(p.a&&sharedRoots.indexOf(String(p.a.id))>=0))return;
    var customer=p.customer,opMap=tbOpeningMap(p.kind),g={pre:0,dr:0,cr:0};
    p.mv.forEach(function(m){if(m.date<f.from){g.pre+=customer?m.debit-m.credit:m.credit-m.debit;return}if(m.date>f.to)return;g.dr+=Number(m.debit||0);g.cr+=Number(m.credit||0)});
    var stored=Number(opMap[p.nm]||0),opOpen=stored+g.pre,opMove=customer?g.dr-g.cr:g.cr-g.dr,opClose=opOpen+opMove;
    var inKind=kinds.indexOf(p.kind)>=0;
    if(!p.a){if(inKind)unlinked.push({name:p.nm,kind:customer?"عميل":"مورد",opClose:R2(opClose)});return}
    var root=String(p.a.id),shared=sharedRoots.indexOf(root)>=0,ids=subOf(root),glOpen=0,glMove=0;
    var ptOk=customer?"customer":"supplier";
    if(shared){Object.keys(byAccParty).forEach(function(k){var q=byAccParty[k];if(!ids.has(q.aid))return;if(q.pn!==p.nm)return;if(q.pt&&q.pt!==ptOk)return;glOpen+=q.open;glMove+=q.move;claimed[k]=1})}
    else{ids.forEach(function(id){var o=byAcc[id];if(o){glOpen+=o.open;glMove+=o.move}})}
    if(!inKind)return;
    var glCloseNat=customer?glOpen+glMove:-(glOpen+glMove),diff=R2(opClose-glCloseNat);
    rows.push({name:p.nm,kind:customer?"عميل":"مورد",account:p.a,how:p.how,shared:shared,opOpen:R2(opOpen),opMove:R2(opMove),opClose:R2(opClose),glOpen:R2(customer?glOpen:-glOpen),glMove:R2(customer?glMove:-glMove),glClose:R2(glCloseNat),diff:diff,matched:Math.abs(diff)<.005})});
  /* سطور على الحساب المشترك مش متسجل عليها اسم طرف معروف — بتظهر لوحدها عشان الإجمالي يقفل على رصيد الحساب */
  var orphans=[],accSum=[];
  sharedRoots.forEach(function(root){var a=accById[root];if(!a)return;var ids=subOf(root);var ps=users[root];var custAcc=ps.filter(function(p){return p.customer}).length>=ps.filter(function(p){return!p.customer}).length;
    var kindOk=f.kind==="all"||(f.kind==="customer"?custAcc:!custAcc);if(!kindOk)return;
    var sgn=custAcc?1:-1,glTot=0;ids.forEach(function(id){var o=byAcc[id];if(o)glTot+=o.open+o.move});
    var orphanTot=0;Object.keys(byAccParty).forEach(function(k){var q=byAccParty[k];if(!ids.has(q.aid)||claimed[k])return;var v=q.open+q.move;if(Math.abs(v)<.005)return;orphanTot+=v;orphans.push({account:a,party:q.pn||"(بدون اسم طرف)",ptype:q.pt,bal:R2(sgn*v)})});
    var mine=rows.filter(function(r){return String(r.account.id)===root});
    accSum.push({account:a,nat:custAcc?"مدين":"دائن",parties:mine.length,op:R2(mine.reduce(function(s,r){return s+r.opClose},0)),gl:R2(sgn*glTot),orphan:R2(sgn*orphanTot)})});
  accSum.forEach(function(x){x.diff=R2(x.op-x.gl)});
  rows.sort(function(x,y){return Math.abs(y.diff)-Math.abs(x.diff)||x.name.localeCompare(y.name,"ar")});
  var totDiff=R2(rows.reduce(function(s,r){return s+r.diff},0));
  return{f:f,rows:rows,unlinked:unlinked,orphans:orphans,accSum:accSum,totDiff:totDiff,matched:rows.filter(function(r){return r.matched}).length,
    totOp:R2(rows.reduce(function(s,r){return s+r.opClose},0)),totGl:R2(rows.reduce(function(s,r){return s+r.glClose},0))}};

var showList=function(d){var s=d.f.show;return d.rows.filter(function(r){return s==="all"?true:s==="match"?r.matched:!r.matched})};
var showLbl=function(s){return s==="all"?"الكل":s==="match"?"المطابق فقط":"الفروق فقط"};
var kindLbl=function(k){return k==="all"?"عملاء وموردون":k==="customer"?"عملاء فقط":"موردون فقط"};
var howLbl=function(r){return r.shared?"مشترك · سطور باسم الطرف":"حساب خاص بالطرف"};
var CSS='.igpr-sc{overflow-x:auto;-webkit-overflow-scrolling:touch;max-width:100%}.igpr-sc>table{min-width:920px}.igpr-sc td,.igpr-sc th{white-space:nowrap}.igpr-ok{color:#166534}.igpr-bad{color:#b3261e}.igpr-how{font-size:11px;color:#64748b;font-weight:700}.igpr-sum{display:flex;flex-wrap:wrap;gap:8px;margin:10px 0}.igpr-sum>div{flex:1 1 150px;border:1px solid #dbe4ef;border-radius:10px;padding:8px 10px;background:#f8fbff;text-align:center}.igpr-sum small{display:block;font-size:11px;font-weight:800;color:#475569}.igpr-sum b{font-size:16px;color:#14375e;direction:ltr;display:inline-block}.igpr-h3{margin:16px 0 8px;font-size:14px;color:#1f4e79;font-weight:900}';

window.glPartyReconBody=function(d){
  var f=d.f,rows=d.rows,list=showList(d),cell=function(v){return'<td class="m" dir="ltr">'+glNum(v)+'</td>'};
  var head='<div class="gltb-head"><div class="top"><span class="co">__IG_COMPANY_BRAND__</span><span class="rn">مطابقة أرصدة الأطراف مع GL &nbsp; من '+glAcDmy(f.from)+' &nbsp; إلى '+glAcDmy(f.to)+'</span></div><div class="gltb-chips"><span>الفترة: <b>'+glAcDmy(f.from)+' ← '+glAcDmy(f.to)+'</b></span><span>النوع: <b>'+kindLbl(f.kind)+'</b></span><span>العرض: <b>'+showLbl(f.show)+'</b></span><span>المطابق: <b>'+d.matched+'</b> من <b>'+rows.length+'</b></span><span>إجمالي الفروق: <b>'+glNum(d.totDiff)+'</b></span></div></div>';
  if(!rows.length&&!d.unlinked.length)return'<style>'+CSS+'</style><div class="gltb-wrap">'+head+'<div class="gltb-empty">لا توجد أطراف في هذه الفلاتر</div></div>';
  var sum='<div class="igpr-sum"><div><small>عدد الأطراف</small><b>'+rows.length+'</b></div><div><small>مطابق</small><b class="igpr-ok">'+d.matched+'</b></div><div><small>مختلف</small><b class="'+(rows.length-d.matched?'igpr-bad':'igpr-ok')+'">'+(rows.length-d.matched)+'</b></div><div><small>إجمالي الفروق</small><b class="'+(Math.abs(d.totDiff)<.005?'igpr-ok':'igpr-bad')+'">'+glNum(d.totDiff)+'</b></div></div>';
  var body=list.map(function(r){return'<tr><td class="nm">'+ESC(r.name)+'</td><td>'+ESC(r.kind)+'</td><td class="c" dir="ltr">'+ESC(r.account.account_code)+'</td><td>'+ESC(r.account.account_name)+'<div class="igpr-how">'+howLbl(r)+'</div></td>'+cell(r.opClose)+cell(r.glClose)+'<td class="m" dir="ltr" style="font-weight:900;color:'+(r.matched?'#166534':'#b3261e')+'">'+glNum(r.diff)+'</td><td>'+(r.matched?'<span class="chip ok">مطابق ✓</span>':'<span class="chip warn">مختلف ✗</span>')+'</td><td><button type="button" class="btn ghost sm" onclick="glPartyReconOpenGl(\''+ESC(String(r.account.id))+'\')">كشف GL</button></td></tr>'}).join("");
  var lt={op:0,gl:0,df:0};list.forEach(function(r){lt.op+=r.opClose;lt.gl+=r.glClose;lt.df+=r.diff});
  var t1='<div class="igpr-sc"><table><thead><tr><th>الطرف</th><th>النوع</th><th>كود حساب GL</th><th>حساب GL</th><th>الرصيد التشغيلي</th><th>رصيد GL</th><th>الفرق (تشغيلي − GL)</th><th>الحالة</th><th></th></tr></thead><tbody>'+(body||'<tr><td colspan="9"><div class="gltb-empty">كل الأطراف مطابقة — مفيش فروق في الفترة دي ✓</div></td></tr>')+'</tbody><tfoot><tr class="grand"><td colspan="4">إجمالي المعروض ('+list.length+')</td><td class="m">'+glNum(R2(lt.op))+'</td><td class="m">'+glNum(R2(lt.gl))+'</td><td class="m">'+glNum(R2(lt.df))+'</td><td colspan="2"></td></tr></tfoot></table></div>';
  return'<style>'+CSS+'</style><div class="gltb-wrap">'+head+sum+t1+extraHtml(d,true)+'</div>'};

function extraHtml(d,screen){var cell=function(v){return'<td class="m" dir="ltr">'+glNum(v)+'</td>'},h3=function(t,c){return'<h3 class="igpr-h3" style="'+(c?'color:'+c:'')+'">'+t+'</h3>'},wrap=function(t){return screen?'<div class="igpr-sc">'+t+'</div>':t};var out="";
  if(d.accSum.length){out+=h3("مطابقة إجمالي الحسابات المشتركة")+wrap('<table><thead><tr><th>كود الحساب</th><th>اسم الحساب</th><th>عدد الأطراف</th><th>مجموع الأرصدة التشغيلية</th><th>رصيد الحساب في GL ('+'بطبيعته'+')</th><th>منه سطور بدون طرف معروف</th><th>الفرق</th></tr></thead><tbody>'+d.accSum.map(function(x){return'<tr><td class="m" dir="ltr">'+ESC(x.account.account_code)+'</td><td>'+ESC(x.account.account_name)+' ('+x.nat+')</td><td class="m">'+x.parties+'</td>'+cell(x.op)+cell(x.gl)+cell(x.orphan)+'<td class="m" dir="ltr" style="font-weight:900;color:'+(Math.abs(x.diff)<.005?'#166534':'#b3261e')+'">'+glNum(x.diff)+'</td></tr>'}).join("")+'</tbody></table>')}
  if(d.orphans.length){out+=h3("⚠️ سطور على حساب مشترك من غير اسم طرف معروف ("+d.orphans.length+")","#92400e")+wrap('<table><thead><tr><th>كود الحساب</th><th>اسم الحساب</th><th>الاسم المسجل على السطر</th><th>الرصيد</th></tr></thead><tbody>'+d.orphans.map(function(o){return'<tr><td class="m" dir="ltr">'+ESC(o.account.account_code)+'</td><td>'+ESC(o.account.account_name)+'</td><td>'+ESC(o.party)+'</td>'+cell(o.bal)+'</tr>'}).join("")+'</tbody></table>')}
  if(d.unlinked.length){out+=h3("⚠️ أطراف مالهاش حساب GL مربوط ("+d.unlinked.length+") — اربطها من شاشة العميل/المورد","#92400e")+wrap('<table><thead><tr><th>الطرف</th><th>النوع</th><th>الرصيد التشغيلي</th></tr></thead><tbody>'+d.unlinked.map(function(u){return'<tr><td class="nm">'+ESC(u.name)+'</td><td>'+ESC(u.kind)+'</td>'+cell(u.opClose)+'</tr>'}).join("")+'</tbody></table>')}
  return out}

window.glPartyReconPrintHtml=function(d){
  var f=d.f,list=showList(d),cell=function(v){return'<td class="m" dir="ltr">'+glNum(v)+'</td>'};
  var chips='<div class="igpr-chips"><span>الفترة: <b>'+glAcDmy(f.from)+' ← '+glAcDmy(f.to)+'</b></span><span>النوع: <b>'+kindLbl(f.kind)+'</b></span><span>العرض: <b>'+showLbl(f.show)+'</b></span><span>المطابق: <b>'+d.matched+'</b> من <b>'+d.rows.length+'</b></span><span>إجمالي الفروق: <b dir="ltr">'+glNum(d.totDiff)+'</b></span></div>';
  var lt={op:0,gl:0,df:0};list.forEach(function(r){lt.op+=r.opClose;lt.gl+=r.glClose;lt.df+=r.diff});
  var t1='<table><thead><tr><th style="width:17%">الطرف</th><th style="width:6%">النوع</th><th style="width:11%">كود حساب GL</th><th style="width:20%">حساب GL</th><th>الرصيد التشغيلي</th><th>رصيد GL</th><th>الفرق</th><th style="width:7%">الحالة</th></tr></thead><tbody>'+
   (list.map(function(r){return'<tr><td>'+ESC(r.name)+'</td><td class="ctr">'+ESC(r.kind)+'</td><td class="m" dir="ltr">'+ESC(r.account.account_code)+'</td><td>'+ESC(r.account.account_name)+'</td>'+cell(r.opClose)+cell(r.glClose)+'<td class="m '+(r.matched?'ok':'bad')+'" dir="ltr">'+glNum(r.diff)+'</td><td class="ctr '+(r.matched?'ok':'bad')+'">'+(r.matched?'مطابق':'مختلف')+'</td></tr>'}).join("")||'<tr><td colspan="8" class="ctr ok" style="padding:14px">كل الأطراف مطابقة — مفيش فروق في الفترة دي</td></tr>')+
   '</tbody><tfoot><tr class="tot"><td colspan="4">إجمالي المعروض ('+list.length+')</td>'+cell(R2(lt.op))+cell(R2(lt.gl))+cell(R2(lt.df))+'<td></td></tr></tfoot></table>';
  var css='<style>.igpr-chips{display:flex;flex-wrap:wrap;justify-content:center;gap:6px 14px;margin:0 0 10px;font-size:11px;color:#334155}.igpr-chips b{color:#14375e}td.ok{color:#166534;font-weight:800}td.bad{color:#b3261e;font-weight:900}td.ctr{text-align:center}.sub{font-size:9.5px;color:#64748b}.igpr-h3{margin:14px 0 6px;font-size:13px;color:#1f4e79;font-weight:900}.igpr-pnote{margin:6px 0 0;font-size:10px;color:#64748b;font-weight:700}</style>';
  var note=d.rows.some(function(r){return r.shared})?'<div class="igpr-pnote">* رصيد GL للطرف على حساب مشترك (زي حساب العملاء) = سطور القيود المرحّلة اللي عليها اسم الطرف بس.</div>':'';return glRptPrintDoc("مطابقة أرصدة الأطراف مع GL — من "+glAcDmy(f.from)+" إلى "+glAcDmy(f.to),css+chips+t1+note+extraHtml(d,false))};

window.glPartyReconExcel=function(d){d=d||glPartyReconBuild();if(!d)return;var cell=function(v){return'<td class="num">'+glNum(v)+'</td>'},list=showList(d);
  var t1='<table><thead><tr><th>الطرف</th><th>النوع</th><th>كود حساب GL</th><th>حساب GL</th><th>طريقة رصيد GL</th><th>الرصيد التشغيلي</th><th>رصيد GL</th><th>الفرق</th><th>الحالة</th></tr></thead><tbody>'+list.map(function(r){return'<tr><td>'+ESC(r.name)+'</td><td>'+ESC(r.kind)+'</td><td>'+ESC(r.account.account_code)+'</td><td>'+ESC(r.account.account_name)+'</td><td>'+howLbl(r)+'</td>'+cell(r.opClose)+cell(r.glClose)+cell(r.diff)+'<td>'+(r.matched?"مطابق":"مختلف")+'</td></tr>'}).join("")+'</tbody></table>';
  var t2=d.accSum.length?'<h3>مطابقة إجمالي الحسابات المشتركة</h3><table><thead><tr><th>كود الحساب</th><th>اسم الحساب</th><th>عدد الأطراف</th><th>مجموع الأرصدة التشغيلية</th><th>رصيد GL</th><th>سطور بدون طرف</th><th>الفرق</th></tr></thead><tbody>'+d.accSum.map(function(x){return'<tr><td>'+ESC(x.account.account_code)+'</td><td>'+ESC(x.account.account_name)+'</td><td>'+x.parties+'</td>'+cell(x.op)+cell(x.gl)+cell(x.orphan)+cell(x.diff)+'</tr>'}).join("")+'</tbody></table>':"";
  var t3=d.orphans.length?'<h3>سطور على حساب مشترك من غير اسم طرف معروف</h3><table><thead><tr><th>كود الحساب</th><th>اسم الحساب</th><th>الاسم على السطر</th><th>الرصيد</th></tr></thead><tbody>'+d.orphans.map(function(o){return'<tr><td>'+ESC(o.account.account_code)+'</td><td>'+ESC(o.account.account_name)+'</td><td>'+ESC(o.party)+'</td>'+cell(o.bal)+'</tr>'}).join("")+'</tbody></table>':"";
  var t4=d.unlinked.length?'<h3>أطراف بلا حساب GL مربوط</h3><table><thead><tr><th>الطرف</th><th>النوع</th><th>الرصيد التشغيلي</th></tr></thead><tbody>'+d.unlinked.map(function(u){return'<tr><td>'+ESC(u.name)+'</td><td>'+ESC(u.kind)+'</td>'+cell(u.opClose)+'</tr>'}).join("")+'</tbody></table>':"";
  glRptXlsx("مطابقة أرصدة الأطراف مع GL — "+glAcDmy(d.f.from)+" إلى "+glAcDmy(d.f.to),t1+t2+t3+t4,"مطابقة_أطراف_GL_"+d.f.from+"_"+d.f.to)};

/* الملاحظة تحت الفلاتر: توضيح طريقة الحساب */
var _render=window.glRenderPartyRecon;
if(typeof _render==="function")window.glRenderPartyRecon=function(){var h=_render.apply(this,arguments);return h.replace(/<div class="tbf-note">[\s\S]*?<\/div>/,'<div class="tbf-note">* التشغيلي = رصيد أول المدة + حركات التوريد والخزينة وفواتير المشتريات المرحّلة (زي كشف الحساب). GL = القيود المرحّلة: لو الحساب خاص بالطرف بناخد الحساب كله، ولو الحساب مشترك بين كذا طرف (زي حساب العملاء) بناخد السطور اللي عليها اسم الطرف بس. فروق الفترات القصيرة ممكن تكون اختلاف تاريخ (تاريخ البوليصة مقابل تاريخ قيد أمر البيع).</div>')};
})();
