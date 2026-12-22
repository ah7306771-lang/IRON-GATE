
/* مطابقة أرصدة العملاء/الموردين بين الموديول والحسابات العامة — قراءة فقط، مفيش أي كتابة في قاعدة البيانات */
(function(){"use strict";
var KEY="irongate_party_recon_ui_v1";
var F={to:"",show:"diff",party:"",acc:{custRecon:"",supRecon:""}};
try{var x=JSON.parse(localStorage.getItem(KEY)||"{}");if(x&&typeof x==="object"){["to","show","party"].forEach(function(k){if(typeof x[k]==="string")F[k]=x[k]});if(x.acc&&typeof x.acc==="object"){F.acc.custRecon=String(x.acc.custRecon||"");F.acc.supRecon=String(x.acc.supRecon||"")}}}catch(e){}
function save(){try{localStorage.setItem(KEY,JSON.stringify(F))}catch(e){}}
var CACHE={},LOADING={},OPEN={};
function isCust(page){return page!=="supRecon"}
function tbKind(page){return isCust(page)?"clientTB":"supplierTB"}
function curPage(){return currentPage==="supRecon"?"supRecon":"custRecon"}
function money(v){return Number(v||0).toLocaleString("en-US",{minimumFractionDigits:2,maximumFractionDigits:2})}
function rr(v){return Math.round((Number(v)||0)*100)/100}
function z(v){return Math.abs(Number(v)||0)<0.005}
function esc(v){return typeof escapeHtml==="function"?escapeHtml(String(v==null?"":v)):String(v==null?"":v).replace(/[&<>"']/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]})}
function partyList(page){return isCust(page)?(state.customers||[]):(state.suppliers||[])}
function okParty(page,n){try{return isCust(page)?custOk(n):supOk(n)}catch(e){return true}}
function soK(no){try{return soKey(no)||String(no||"")}catch(e){return String(no||"")}}

/* ---------- الحسابات العامة: قراءة حساب العملاء/الموردين بس ---------- */
async function pageAll(build){var out=[],off=0;while(true){var r=await build().range(off,off+999);if(r.error)throw r.error;var b=r.data||[];out=out.concat(b);if(b.length<1000)break;off+=1000}return out}
async function loadGl(page){
  var accs=await pageAll(function(){return sb.from("gl_accounts").select("id,account_code,account_name,parent_id,opening_debit,opening_credit").order("account_code")});
  var byId={},byCode={};accs.forEach(function(a){byId[String(a.id)]=a;if(a.account_code)byCode[String(a.account_code)]=a});
  var roots=[],manual=String(F.acc[page]||"").split(/[,\s،]+/).filter(Boolean);
  if(manual.length){manual.forEach(function(c){if(byCode[c])roots.push(byCode[c])})}
  else{partyList(page).forEach(function(p){if(!p||typeof p!=="object")return;var a=(p.accountId&&byId[String(p.accountId)])||(p.accountCode&&byCode[String(p.accountCode)])||null;if(a&&roots.indexOf(a)<0)roots.push(a)})}
  var guessed=false;
  if(!roots.length&&!manual.length){var w=isCust(page)?/عملاء|عميل/:/مورد/;var kids={};accs.forEach(function(a){if(a.parent_id)kids[String(a.parent_id)]=1});accs.forEach(function(a){if(!kids[String(a.id)]&&w.test(String(a.account_name||"")))roots.push(a)});guessed=roots.length>0}
  var ids={},q=roots.map(function(a){return String(a.id)});q.forEach(function(k){ids[k]=1});
  var ch={};accs.forEach(function(a){if(a.parent_id){var p=String(a.parent_id);(ch[p]=ch[p]||[]).push(String(a.id))}});
  while(q.length){var c=q.shift();(ch[c]||[]).forEach(function(k){if(!ids[k]){ids[k]=1;q.push(k)}})}
  var idList=Object.keys(ids),lines=[];
  for(var i=0;i<idList.length;i+=50){var part=idList.slice(i,i+50);lines=lines.concat(await pageAll(function(){return sb.from("gl_entry_lines").select("id,entry_id,account_id,debit,credit,description").in("account_id",part).order("id")}))}
  var eids=[],seen={};lines.forEach(function(l){var k=String(l.entry_id);if(!seen[k]){seen[k]=1;eids.push(l.entry_id)}});
  var ents={};for(var j=0;j<eids.length;j+=150){var ch2=eids.slice(j,j+150);var r=await sb.from("gl_entries").select("id,entry_no,entry_date,description,status,deleted_at,journal_id").in("id",ch2);if(r.error)throw r.error;(r.data||[]).forEach(function(e){ents[String(e.id)]=e})}
  var jr={};try{var rj=await sb.from("gl_journals").select("id,journal_code,journal_name");(rj.data||[]).forEach(function(x){jr[String(x.id)]=x})}catch(e){}
  return{roots:roots,ids:ids,accs:byId,lines:lines,ents:ents,jr:jr,guessed:guessed,manual:manual,at:Date.now()}}

/* ---------- حركات الموديول بنفس منطق ميزان مراجعة العملاء/الموردين + ربطها بالقيود ---------- */
function moduleMoves(page){
  var customer=isCust(page),out=[],seen=new Set;
  var txById={};(state.treasuryEntries||[]).forEach(function(e){if(e&&e.id!=null)txById[String(e.id)]=e});
  var linkedFrom={};(state.treasuryEntries||[]).forEach(function(e){if(e&&e.linkedTxId){var k=String(e.linkedTxId);(linkedFrom[k]=linkedFrom[k]||[]).push(e)}});
  (state.shipments||[]).forEach(function(s){var name=customer?s.customer:s.supplier;if(!name||!s.date)return;
    var so=(state.saleOrders||[]).find(function(o){return o.id===s.saleOrderId});
    var order=String(s.saleOrderNo||(so&&so.orderNo)||"بدون أمر بيع");
    var ents=[];if(customer){if(s.glEntryId)ents.push(String(s.glEntryId));if(so&&so.glEntryId)ents.push(String(so.glEntryId))}
    (s.items||[]).forEach(function(it,idx){var unique="supply:"+(s.id||s.policyNo||s.date+"|"+order+"|"+name)+":"+idx;if(seen.has(unique))return;seen.add(unique);
      var a=supplyAmounts(s,it),amt=customer?+a.total||0:+a.buyTotal||0;if(!amt)return;
      out.push({party:name,date:s.date,debit:customer?amt:0,credit:customer?0:amt,key:"so:"+soK(order),label:"أمر بيع "+order,ents:ents,sub:"بوليصة "+(s.policyNo||"")})})});
  if(!customer)(typeof igPurchaseDocs!=="undefined"&&igPurchaseDocs&&igPurchaseDocs.invoices||[]).forEach(function(inv){if(inv.status!=="posted")return;var unique="purchase-invoice:"+inv.id;if(seen.has(unique))return;seen.add(unique);
    var amount=Number((inv.totals||igPcalc(inv)).net)||0;if(inv.supplier&&inv.date&&amount)out.push({party:inv.supplier,date:inv.date,debit:0,credit:amount,key:"pinv:"+inv.id,label:"فاتورة مشتريات "+(inv.docNo||""),ents:inv.glEntryId?[String(inv.glEntryId)]:[]})});
  (state.treasuryEntries||[]).forEach(function(e){if(e.direction!==(customer?"in":"out"))return;var unique="treasury:"+e.id;if(seen.has(unique))return;seen.add(unique);
    var name=customer?e.customer:e.supplier;if(!name||!e.date)return;if(e.status==="guarantee")return;var amount=+e.amount||0;if(!amount)return;
    var ents=[];var addE=function(x){if(!x)return;if(x.postedEntryId)ents.push(String(x.postedEntryId));(x.chequeEntries||[]).forEach(function(r){if(r&&r.id)ents.push(String(r.id))})};
    addE(e);if(e.linkedTxId)addE(txById[String(e.linkedTxId)]);(linkedFrom[String(e.id)]||[]).forEach(addE);
    var word=e.method==="adjustment"?"تسوية":customer?"تحصيل":"دفعة";
    var base={party:name,date:e.date,key:"tx:"+e.id,label:word+" رقم "+(e.no||""),ents:ents,no:String(e.no||"")};
    if(e.method==="adjustment"){var kd=e.adjustmentKind||"debit";out.push(Object.assign({},base,{debit:kd==="debit"?amount:0,credit:kd==="credit"?amount:0}));return}
    if(!chqStmtCounts(e,customer))return;var reversed=e.status==="returned";
    if(customer&&reversed&&e.wasCollected){out.push(Object.assign({},base,{debit:0,credit:amount}));out.push(Object.assign({},base,{debit:amount,credit:0}));return}
    out.push(Object.assign({},base,{debit:customer?reversed?amount:0:!reversed?amount:0,credit:customer?!reversed?amount:0:reversed?amount:0}))});
  return out.filter(function(m){return okParty(page,m.party)})}

function officialBalances(page){var kind=tbKind(page),saved=Object.assign({},tbFilters[kind]),rows=[];
  try{tbFilters[kind]=Object.assign({},saved,{from:"",to:F.to||"",partyFrom:"",partyTo:"",hideZero:false});rows=(tbCompute(kind).rows||[]).slice()}finally{tbFilters[kind]=saved}
  var m={};rows.forEach(function(r){m[r.name]=+r.closeNat||0});return m}

var CAT={unposted:"حركة في الموديول مش مترحّلة",posted_off:"مترحّلة بس القيد مش على حساب الأستاذ ده",amount:"مترحّلة بمبلغ مختلف",glonly:"قيد في الحسابات من غير حركة في الموديول",other:"فرق تاني"};

function compute(page){
  var g=CACHE[page];if(!g)return null;var customer=isCust(page),to=F.to||"";
  var nat=function(dr,cr){return customer?dr-cr:cr-dr};
  var docs=new Map,entDoc={};
  var getDoc=function(key,init){var d=docs.get(key);if(!d){d=Object.assign({key:key,label:"",party:"",date:"",mod:0,gl:0,ents:new Set,glRefs:new Set,sub:new Set},init||{});docs.set(key,d)}return d};
  var mv=moduleMoves(page);
  mv.forEach(function(m){if(to&&m.date>to)return;var d=getDoc(m.key,{label:m.label,party:m.party,date:m.date,no:m.no||""});
    d.mod+=nat(+m.debit||0,+m.credit||0);if(m.date>d.date)d.date=m.date;if(m.sub)d.sub.add(m.sub);(m.ents||[]).forEach(function(eid){d.ents.add(eid);if(!entDoc[eid])entDoc[eid]=m.key})});
  var opMap={};try{opMap=tbOpeningMap(tbKind(page))||{}}catch(e){}
  Object.keys(opMap).forEach(function(n){var v=+opMap[n]||0;if(z(v)||!okParty(page,n))return;var d=getDoc("open:"+n,{label:"رصيد أول المدة المسجل في الموديول",party:n,date:""});d.mod+=v});
  var names=new Set;partyList(page).forEach(function(p){var n=typeof p==="string"?p:p&&p.name;if(n)names.add(String(n))});mv.forEach(function(m){names.add(m.party)});
  var nameList=Array.from(names).filter(Boolean).sort(function(a,b){return b.length-a.length});
  var findName=function(t){for(var i=0;i<nameList.length;i++){if(t.indexOf(nameList[i])>=0)return nameList[i]}return""};
  var byNo={};docs.forEach(function(d){if(d.key.indexOf("tx:")===0&&d.no){(byNo[d.no]=byNo[d.no]||[]).push(d)}});
  var acctOpen=0;Object.keys(g.ids).forEach(function(id){var a=g.accs[id];if(a)acctOpen+=Number(a.opening_debit||0)-Number(a.opening_credit||0)});
  if(!z(acctOpen)){var od=getDoc("glopen",{label:"رصيد افتتاحي متسجل على الحساب في الحسابات العامة",party:"",date:""});od.gl+=customer?acctOpen:-acctOpen}
  var glTotal=customer?acctOpen:-acctOpen;
  g.lines.forEach(function(l){var e=g.ents[String(l.entry_id)];if(!e||e.status!=="posted"||e.deleted_at)return;var dt=String(e.entry_date||"").slice(0,10);if(to&&dt>to)return;
    var v=nat(Number(l.debit||0),Number(l.credit||0));glTotal+=v;
    var eid=String(e.id),key=entDoc[eid],text=String(l.description||"")+" | "+String(e.description||"");
    if(!key){var mso=text.match(/(?:أمر بيع|Purchase order|Sales order)\s*[:#]?\s*([^\s—|\]\[،,]+)/i);if(mso&&docs.has("so:"+soK(mso[1])))key="so:"+soK(mso[1])}
    if(!key){var mtx=text.match(/(?:تحصيل|دفعة|سداد|تسوية|سند(?:\s*(?:قبض|صرف))?)\s*(?:رقم\s*)?([0-9][^\s—|\]\[،,]*)/);if(mtx&&byNo[mtx[1]]){var cand=byNo[mtx[1]],pn=findName(text);var hit=cand.filter(function(d){return!pn||d.party===pn})[0]||cand[0];key=hit.key}}
    var jc=g.jr[String(e.journal_id)];var ref=(jc?jc.journal_code+"/":"")+(e.entry_no||"");
    var d;if(key){d=getDoc(key)}else{d=getDoc("gl:"+eid,{label:"قيد "+ref+(e.description?" — "+String(e.description).slice(0,70):""),party:findName(text),date:dt})}
    d.gl+=v;d.glRefs.add(ref);if(!d.date)d.date=dt});
  var off=officialBalances(page),parties={};
  var P=function(n){var k=n||"";return parties[k]||(parties[k]={name:k,mod:0,gl:0,docs:[]})};
  docs.forEach(function(d){d.mod=rr(d.mod);d.gl=rr(d.gl);d.diff=rr(d.mod-d.gl);var p=P(d.party);p.gl+=d.gl;p.docSum=(p.docSum||0)+d.mod;p.docs.push(d)});
  Object.keys(off).forEach(function(n){if(!okParty(page,n))return;var p=P(n);p.mod=off[n]});
  Object.keys(parties).forEach(function(n){var p=parties[n];if(!n){p.mod=0}var res=rr(p.mod-(p.docSum||0));if(n&&!z(res)){var d={key:"other:"+n,label:"حركات تانية في رصيد الموديول",party:n,date:"",mod:res,gl:0,diff:res,ents:new Set,glRefs:new Set,sub:new Set};p.docs.push(d);docs.set(d.key,d)}
    p.mod=rr(p.mod);p.gl=rr(p.gl);p.diff=rr(p.mod-p.gl)});
  var cats={};docs.forEach(function(d){if(z(d.diff)){d.cat="";return}
    var c=d.key.indexOf("other:")===0?"other":z(d.gl)?(d.ents.size?"posted_off":"unposted"):z(d.mod)?"glonly":"amount";d.cat=c;var o=cats[c]||(cats[c]={n:0,sum:0});o.n++;o.sum+=d.diff});
  Object.keys(cats).forEach(function(k){cats[k].sum=rr(cats[k].sum)});
  var rows=Object.keys(parties).map(function(n){var p=parties[n];p.bad=p.docs.filter(function(d){return!z(d.diff)}).length;p.docs.sort(function(a,b){return Math.abs(b.diff)-Math.abs(a.diff)||String(a.date).localeCompare(String(b.date))});return p})
    .filter(function(p){return!(z(p.mod)&&z(p.gl)&&!p.bad)});
  var codes={};partyList(page).forEach(function(p){if(p&&p.name&&p.code)codes[p.name]=String(p.code)});rows.forEach(function(p){p.code=codes[p.name]||""});
  var modTotal=rr(rows.reduce(function(a,p){return a+p.mod},0));glTotal=rr(glTotal);
  var list=rows.slice();if(F.party)list=list.filter(function(p){return p.name===F.party});if(F.show!=="all")list=list.filter(function(p){return!z(p.diff)||p.bad});
  list.sort(function(a,b){if(!a.name)return 1;if(!b.name)return -1;return Math.abs(b.diff)-Math.abs(a.diff)||a.name.localeCompare(b.name,"ar")});
  var badDocs=0;docs.forEach(function(d){if(!z(d.diff))badDocs++});
  return{rows:rows,list:list,modTotal:modTotal,glTotal:glTotal,diff:rr(modTotal-glTotal),cats:cats,badDocs:badDocs,g:g,customer:customer}}

/* ---------- الواجهة ---------- */
function T(page){return isCust(page)?{t:"مطابقة العملاء مع الحسابات العامة",w:"العميل",ws:"العملاء"}:{t:"مطابقة الموردين مع الحسابات العامة",w:"المورد",ws:"الموردين"}}
window.prcSet=function(k,v){F[k]=v;save();renderPartyRecon()};
window.prcSetAcc=function(v){var p=curPage();F.acc[p]=String(v||"").trim();save();delete CACHE[p];renderPartyRecon()};
window.prcReload=function(){delete CACHE[curPage()];renderPartyRecon()};
window.prcToggle=function(i){OPEN[i]=!OPEN[i];var r=document.getElementById("prcD"+i),b=document.getElementById("prcB"+i);if(r)r.hidden=!OPEN[i];if(b)b.textContent=OPEN[i]?"▾":"▸"};
window.viewPartyRecon=function(page){var t=T(page),names=partyList(page).map(function(p){return typeof p==="string"?p:p&&p.name}).filter(Boolean).sort(function(a,b){return a.localeCompare(b,"ar")});
  return '<div class="trade-report prc" dir="rtl"><div class="page-head"><div><h2>🔁 '+t.t+'</h2><div style="color:var(--text-dim);font-size:12px;margin-top:4px">رصيد كل '+t.w+' في الموديول قصاد رصيده في الحسابات العامة، والفرق بيتفصّل لحد المستند — التقرير قراءة بس ومش بيغيّر أي حاجة</div></div><div class="spacer"></div>'+
  '<button class="btn ghost" onclick="prcReload()">🔄 تحديث من الحسابات</button><button class="btn ghost" onclick="prcExport(\'pdf\')">🖨 عرض / حفظ PDF</button><button class="btn" onclick="prcExport(\'excel\')">⬇ تحميل Excel منسق</button></div>'+
  '<div class="card" style="margin-bottom:14px"><div class="head"><h3>الفلاتر</h3></div><div class="body"><div class="fgrid tbx-fgrid">'+
  '<div class="fld"><label>الرصيد حتى تاريخ</label><input class="inp" type="date" value="'+esc(F.to)+'" onchange="prcSet(\'to\',this.value)"></div>'+
  '<div class="fld"><label>العرض</label><select class="inp" onchange="prcSet(\'show\',this.value)"><option value="diff"'+(F.show!=="all"?" selected":"")+'>اللي فيهم فرق بس</option><option value="all"'+(F.show==="all"?" selected":"")+'>الكل</option></select></div>'+
  '<div class="fld"><label>'+t.w+'</label><select class="inp" onchange="prcSet(\'party\',this.value)"><option value="">— الكل —</option>'+names.map(function(n){return '<option value="'+esc(n)+'"'+(F.party===n?" selected":"")+'>'+esc(n)+'</option>'}).join("")+'</select></div>'+
  '<div class="fld"><label>كود حساب الأستاذ (اختياري)</label><input class="inp" placeholder="فاضي = حساب '+t.ws+' من بياناتهم" value="'+esc(F.acc[page]||"")+'" onchange="prcSetAcc(this.value)"></div>'+
  '</div></div></div><div id="prcResults"></div></div>'};
function catBox(d){var order=["unposted","amount","posted_off","glonly","other"],k=order.filter(function(c){return d.cats[c]});
  if(!k.length)return '<div class="prc-ok">✔ مفيش فروق: كل المستندات مطابقة</div>';
  return '<div class="prc-why"><div class="prc-why-h">الفرق جاي منين</div>'+k.map(function(c){var o=d.cats[c];return '<div class="prc-why-r"><span class="prc-dot c-'+c+'"></span><span class="t">'+CAT[c]+' <small>('+o.n+' مستند)</small></span><b>'+money(o.sum)+'</b></div>'}).join("")+'</div>'}
function docRows(p,all){var ds=p.docs.filter(function(d){return all||!z(d.diff)});if(!ds.length)return '<div class="prc-none">كل مستندات '+esc(p.name||"البند ده")+' مطابقة</div>';
  return '<table class="prc-dt"><thead><tr><th>المستند</th><th>التاريخ</th><th>في الموديول</th><th>في الحسابات</th><th>الفرق</th><th>السبب</th><th>القيد</th></tr></thead><tbody>'+
  ds.map(function(d){return '<tr class="'+(z(d.diff)?"ok":"bad")+'"><td class="dl">'+esc(d.label)+(d.sub&&d.sub.size&&d.sub.size<=3?'<small>'+esc(Array.from(d.sub).join("، "))+'</small>':'')+'</td><td class="dt">'+esc(d.date||"—")+'</td><td class="n">'+money(d.mod)+'</td><td class="n">'+money(d.gl)+'</td><td class="n df">'+money(d.diff)+'</td><td class="why">'+(d.cat?'<span class="prc-dot c-'+d.cat+'"></span>'+CAT[d.cat]:"مطابق")+'</td><td class="rf">'+esc(Array.from(d.glRefs).join("، ")||"—")+'</td></tr>'}).join("")+'</tbody></table>'}
function partyTable(page,d,interactive){var t=T(page);
  var body=d.list.map(function(p,i){var nm=p.name||"غير محدد (قيود مش واضح هي لمين)";
    var row='<tr class="pr'+(z(p.diff)?"":" has")+'"'+(interactive?' onclick="prcToggle('+i+')" style="cursor:pointer"':'')+'><td class="ix">'+(interactive?'<span id="prcB'+i+'">'+(OPEN[i]?"▾":"▸")+'</span> ':'')+(i+1)+'</td><td class="cd">'+esc(p.code||"—")+'</td><td class="nm">'+esc(nm)+'</td><td class="n">'+money(p.mod)+'</td><td class="n">'+money(p.gl)+'</td><td class="n df'+(z(p.diff)?" zero":"")+'">'+money(p.diff)+'</td><td class="n cnt">'+(p.bad||"—")+'</td></tr>';
    if(interactive)row+='<tr class="prc-det" id="prcD'+i+'"'+(OPEN[i]?"":" hidden")+'><td colspan="7">'+docRows(p,F.show==="all")+'</td></tr>';return row}).join("");
  return '<table class="prc-t"><thead><tr><th style="width:6%">#</th><th style="width:10%">الكود</th><th style="width:26%">'+t.w+'</th><th>رصيد الموديول</th><th>رصيد الحسابات العامة</th><th>الفرق</th><th style="width:9%">مستندات فيها فرق</th></tr></thead><tbody>'+
  '<tr class="tot"><td></td><td></td><td>الإجمالي</td><td class="n">'+money(d.modTotal)+'</td><td class="n">'+money(d.glTotal)+'</td><td class="n">'+money(d.diff)+'</td><td class="n">'+d.badDocs+'</td></tr>'+
  (body||'<tr><td colspan="7" style="padding:24px;color:#8a94a6">مفيش '+t.ws+' فيهم فرق</td></tr>')+'</tbody></table>'}
function scopeChips(page,d){var c=[],g=d.g;c.push("الرصيد حتى: "+(F.to||"النهارده (كل الحركات)"));
  c.push("حساب الأستاذ: "+(g.roots.length?g.roots.map(function(a){return a.account_code+" "+a.account_name}).join(" + "):"مش محدد"));if(g.guessed)c.push("⚠ الحساب اتحدد من اسمه — اكتب الكود لو مش هو");c.push("الموجب = الموديول أكبر من الحسابات");return c}
window.renderPartyRecon=function(){var el=document.getElementById("prcResults");if(!el)return;var page=curPage();
  if(!CACHE[page]){if(!LOADING[page]){LOADING[page]=true;el.innerHTML='<div class="empty">جاري تحميل قيود الحسابات العامة…</div>';
      loadGl(page).then(function(g){CACHE[page]=g}).catch(function(e){CACHE[page]=null;var m=e&&e.message||String(e);el.innerHTML='<div class="empty">مقدرتش أقرا قيود الحسابات العامة: '+esc(m)+'</div>';console.error("partyRecon",e)}).then(function(){LOADING[page]=false;if(CACHE[page]&&curPage()===page)renderPartyRecon()})}return}
  var d;try{d=compute(page)}catch(e){console.error("partyRecon",e);el.innerHTML='<div class="empty">حصل خطأ في حساب المطابقة</div>';return}
  if(!d.g.roots.length){el.innerHTML='<div class="empty">مش لاقي حساب '+T(page).ws+' في الحسابات العامة — اكتب كود الحساب في الفلاتر</div>';return}
  var tone=z(d.diff)?"ok":"bad";
  el.innerHTML='<div class="cb-scope">'+scopeChips(page,d).map(function(c){return '<span class="fchip">'+esc(c)+'</span>'}).join("")+'</div>'+
   '<div class="prc-kpis"><div class="k"><span>رصيد الموديول</span><b>'+money(d.modTotal)+'</b></div><div class="k"><span>رصيد الحسابات العامة</span><b>'+money(d.glTotal)+'</b></div><div class="k '+tone+'"><span>الفرق</span><b>'+money(d.diff)+'</b></div><div class="k"><span>مستندات فيها فرق</span><b>'+d.badDocs+'</b></div></div>'+
   catBox(d)+'<div class="prc-wrap">'+partyTable(page,d,true)+'</div><div class="tbx-note">اضغط على أي سطر عشان تشوف المستندات اللي عاملة الفرق</div>'};
window.prcExport=function(fmt){var page=curPage(),d=CACHE[page]?compute(page):null;if(!d){toast("استنى لحد ما القيود تتحمّل","err");return}
  var t=T(page),co="";try{co=glCurrentCompanyName()}catch(e){}
  var bad=[];d.list.forEach(function(p){p.docs.forEach(function(x){if(!z(x.diff))bad.push({p:p.name||"غير محدد",x:x})})});
  var st='body{font-family:Cairo,CairoEmb,Tahoma,Arial,sans-serif;color:#111;margin:0;padding:14px}h1{margin:0 0 4px;font-size:17px;color:#0f2a52}h2{font-size:14px;color:#0f2a52;margin:16px 0 6px}.sub{font-size:11px;color:#444;margin-bottom:8px}.chips span{display:inline-block;border:1px solid #d4a017;border-radius:10px;padding:1px 8px;margin:0 0 4px 4px;font-size:10px;font-weight:700}table{border-collapse:collapse;width:100%}th,td{border:1px solid #c3d5ee;padding:5px 7px;text-align:center;font-weight:700;font-size:11px}thead th{background:#dbe7f7;color:#0f2a52}thead{display:table-header-group}tr.tot td{background:#d9f2e1;color:#0f5132;font-weight:900;border-top:2px solid #2e9e5b;border-bottom:2px solid #2e9e5b}td.nm,td.dl{text-align:right}td.n{direction:ltr;white-space:nowrap;font-weight:800}td.df{color:#b42318}tr{break-inside:avoid}.why{margin:8px 0}.why div{font-size:12px;font-weight:700;margin:2px 0}@media print{@page{size:A4 landscape;margin:8mm}body{padding:0}}*{-webkit-print-color-adjust:exact;print-color-adjust:exact}';
  var ord=["unposted","amount","posted_off","glonly","other"],why=ord.filter(function(c){return d.cats[c]}).map(function(c){return '<div>• '+CAT[c]+' ('+d.cats[c].n+' مستند): '+money(d.cats[c].sum)+'</div>'}).join("");
  var docT='<table><thead><tr><th>'+t.w+'</th><th>المستند</th><th>التاريخ</th><th>في الموديول</th><th>في الحسابات</th><th>الفرق</th><th>السبب</th><th>القيد</th></tr></thead><tbody>'+(bad.map(function(b){var x=b.x;return '<tr><td class="nm">'+esc(b.p)+'</td><td class="dl">'+esc(x.label)+'</td><td>'+esc(x.date||"—")+'</td><td class="n">'+money(x.mod)+'</td><td class="n">'+money(x.gl)+'</td><td class="n df">'+money(x.diff)+'</td><td>'+(CAT[x.cat]||"")+'</td><td>'+esc(Array.from(x.glRefs).join("، ")||"—")+'</td></tr>'}).join("")||'<tr><td colspan="8">مفيش مستندات فيها فرق</td></tr>')+'</tbody></table>';
  var html='<!DOCTYPE html><html lang="ar" dir="rtl"><head><meta charset="UTF-8"><title>'+t.t+'</title><style>'+st+'</style></head><body><h1>🔁 '+t.t+'</h1><div class="sub">'+esc(co)+'</div><div class="chips">'+scopeChips(page,d).map(function(c){return '<span>'+esc(c)+'</span>'}).join("")+'</div><div class="why">'+why+'</div>'+partyTable(page,d,false)+'<h2>المستندات اللي فيها فرق</h2>'+docT+'</body></html>';
  if(fmt==="excel"){igSaveXlsx(html,igSafeFileName((isCust(page)?"مطابقة_العملاء_":"مطابقة_الموردين_")+(new Date).toISOString().slice(0,10)));toast("تم تجهيز ملف Excel المنسق","ok")}else openReportPreview(html,t.t)};
window.__prcCompute=compute;window.__prcCache=CACHE;
})();
