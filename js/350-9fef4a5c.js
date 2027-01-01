/* تقرير الضرايب الشهري (01/01/2027): ضريبة القيمة المضافة + ضريبة الخصم (أ.ت.ص) من القيود المرحّلة.
   قراءة بس من بيانات الحسابات العامة اللي في الذاكرة (glState)، مفيش أي كتابة في قاعدة البيانات.
   بياخد مكان تبويب «تقرير ضريبة القيمة المضافة» (rpt_vat) في تقارير الحسابات العامة. */
(function(){"use strict";
if(window.__igTaxRpt)return;window.__igTaxRpt=true;
if(typeof glRenderVat!=="function"||typeof glState==="undefined")return;
var TITLE="تقرير الضرايب الشهري (القيمة المضافة والخصم)",OLD_DESC="ضريبة مخرجات ومدخلات من حساب VAT في مؤشرات النظام — مع الصافي المستحق",NEW_DESC="إقرار القيمة المضافة شهر بشهر بالفواتير + ضريبة الخصم 1% اللي خصمها العملاء ورصيدها";
var MN=["يناير","فبراير","مارس","أبريل","مايو","يونيو","يوليو","أغسطس","سبتمبر","أكتوبر","نوفمبر","ديسمبر"];
var KEY="ig_tax_rpt_ui_v1";
/* ---------- تسمية القائمة والعنوان ---------- */
/* شاشة «أسماء الشاشات» (snApply) بتحفظ الاسم الأصلي في _o وبترجعه، فبنغيّر الاتنين. الاسم اللي المدير يغيّره بنفسه يفضل زي ما هو. */
function relabel(){try{glTabs.forEach(function(t){if(t[0]==="rpt_vat"){t._o=TITLE;if(!t[1]||t[1]==="تقرير ضريبة القيمة المضافة")t[1]=TITLE}})}catch(e){}
try{navGroups.forEach(function(g){(g.items||[]).forEach(function(it){if(it&&it.tab==="rpt_vat"){it._o=TITLE;if(it.label==="تقرير ضريبة القيمة المضافة")it.label=TITLE}})})}catch(e){}}
relabel();
/* ---------- أدوات ---------- */
function esc(v){return glEsc(v)}
function num(v){var n=Math.round((Number(v)||0)*100)/100;if(Math.abs(n)<0.005)n=0;return glNum(n)}
function nz(v){return Math.abs(Number(v)||0)>=0.005}
function cell(v,cls){var n=Number(v)||0;return'<td class="m'+(cls?" "+cls:"")+(nz(n)?"":" z")+'">'+(nz(n)?num(n):"—")+"</td>"}
function dmy(d){return glAcDmy(d)}
function pad(n){return String(n).padStart(2,"0")}
function iso(y,m,d){return y+"-"+pad(m)+"-"+pad(d)}
function lastDay(y,m){return new Date(Date.UTC(y,m,0)).getUTCDate()}
function mLabel(k){var y=+k.slice(0,4),m=+k.slice(5,7);return MN[m-1]+" "+y}
function monthsBetween(a,b){var out=[],y=+a.slice(0,4),m=+a.slice(5,7),y2=+b.slice(0,4),m2=+b.slice(5,7),g=0;while((y<y2||(y===y2&&m<=m2))&&g++<600){out.push(y+"-"+pad(m));m++;if(m>12){m=1;y++}}return out}
function today(){var t=new Date;return iso(t.getFullYear(),t.getMonth()+1,t.getDate())}
function coName(){try{return glCurrentCompanyName()}catch(e){return""}}
/* ---------- الحالة والفلاتر ---------- */
function st(){
  if(!glState.taxr){var t=new Date,y=t.getFullYear(),m=t.getMonth();if(m===0){m=12;y--}
    var s={pick:"month",year:String(y),month:String(m),q:String(Math.ceil(m/3)),from:iso(y,m,1),to:iso(y,m,lastDay(y,m)),sec:"all",detail:true,dest:"preview"};
    try{var sv=JSON.parse(localStorage.getItem(KEY)||"{}");["pick","year","month","q","from","to","sec"].forEach(function(k){if(typeof sv[k]==="string"&&sv[k])s[k]=sv[k]});if(typeof sv.detail==="boolean")s.detail=sv.detail}catch(e){}
    glState.taxr=s}
  return glState.taxr}
function keep(){var s=st();try{localStorage.setItem(KEY,JSON.stringify({pick:s.pick,year:s.year,month:s.month,q:s.q,from:s.from,to:s.to,sec:s.sec,detail:s.detail}))}catch(e){}}
function applyPick(s){var y=+s.year||new Date().getFullYear();
  if(s.pick==="month"){var m=+s.month||1;s.from=iso(y,m,1);s.to=iso(y,m,lastDay(y,m))}
  else if(s.pick==="quarter"){var q=+s.q||1;s.from=iso(y,q*3-2,1);s.to=iso(y,q*3,lastDay(y,q*3))}
  else if(s.pick==="year"){s.from=iso(y,1,1);s.to=iso(y,12,31)}}
function readForm(){var s=st(),g=function(id){return document.getElementById(id)};
  if(g("igTxFrom")&&g("igTxFrom").value)s.from=g("igTxFrom").value;
  if(g("igTxTo")&&g("igTxTo").value)s.to=g("igTxTo").value;
  if(g("igTxDetail"))s.detail=!!g("igTxDetail").checked;
  keep();return s}
function yearsList(){var ys={},cy=new Date().getFullYear();ys[cy]=1;ys[cy-1]=1;(glState.entries||[]).forEach(function(e){var y=String(e.entry_date||"").slice(0,4);if(/^\d{4}$/.test(y))ys[y]=1});return Object.keys(ys).sort().reverse()}
function setPick(p){var s=readForm();s.pick=p;if(p!=="custom")applyPick(s);keep();rerenderFilter()}
function setField(k,v){var s=readForm();s[k]=v;if(k==="year"||k==="month"||k==="q"){if(k==="month")s.pick="month";if(k==="q")s.pick="quarter";if(s.pick==="custom")s.pick=k==="year"?"year":s.pick;applyPick(s)}keep();rerenderFilter()}
function quick(w){var s=readForm(),t=new Date,y=t.getFullYear(),m=t.getMonth()+1,q=Math.ceil(m/3);
  if(w==="thisM"){s.pick="month";s.year=String(y);s.month=String(m)}
  else if(w==="lastM"){m--;if(m<1){m=12;y--}s.pick="month";s.year=String(y);s.month=String(m)}
  else if(w==="thisQ"){s.pick="quarter";s.year=String(y);s.q=String(q)}
  else if(w==="lastQ"){q--;if(q<1){q=4;y--}s.pick="quarter";s.year=String(y);s.q=String(q)}
  else if(w==="thisY"){s.pick="year";s.year=String(y)}
  else if(w==="lastY"){s.pick="year";s.year=String(y-1)}
  applyPick(s);keep();rerenderFilter()}
function dateEdited(){var s=readForm();s.pick="custom";keep();var b=document.querySelectorAll("#igTxPicks button");b.forEach(function(x){x.classList.toggle("on",x.getAttribute("data-p")==="custom")})}
function setSec(v,btn){var s=st();s.sec=v;keep();if(btn)btn.parentNode.querySelectorAll("button").forEach(function(x){x.classList.toggle("on",x===btn)});var o=document.getElementById("igTxOut");if(o&&o.getAttribute("data-ran")==="1")run(true)}
function setDest(d,btn){var s=st();s.dest=d;btn.closest(".gltb-seg").querySelectorAll("button").forEach(function(b){b.classList.remove("active")});btn.classList.add("active")}
function reset(){glState.taxr=null;try{localStorage.removeItem(KEY)}catch(e){}glRender()}
function rerenderFilter(){var el=document.getElementById("igTxFilterBody");if(el)el.innerHTML=filterInner();var o=document.getElementById("igTxOut");if(o&&o.getAttribute("data-ran")==="1")run(true)}
function filterInner(){var s=st(),ys=yearsList();if(ys.indexOf(s.year)<0)ys.unshift(s.year);
  var pb=function(p,l){return'<button type="button" data-p="'+p+'" class="'+(s.pick===p?"on":"")+'" onclick="igTaxRpt.setPick(\''+p+'\')">'+l+"</button>"};
  var qb=function(w,l){return'<button type="button" onclick="igTaxRpt.quick(\''+w+'\')">'+l+"</button>"};
  var sb=function(v,l){return'<button type="button" class="'+(s.sec===v?"on":"")+'" onclick="igTaxRpt.setSec(\''+v+'\',this)">'+l+"</button>"};
  var yOpt=ys.map(function(y){return'<option value="'+y+'"'+(y===s.year?" selected":"")+">"+y+"</option>"}).join("");
  var mOpt=MN.map(function(n,i){return'<option value="'+(i+1)+'"'+(String(i+1)===s.month?" selected":"")+">"+pad(i+1)+" - "+n+"</option>"}).join("");
  var qOpt=[1,2,3,4].map(function(q){return'<option value="'+q+'"'+(String(q)===s.q?" selected":"")+">الربع "+["الأول","الثاني","الثالث","الرابع"][q-1]+"</option>"}).join("");
  return'<div class="igtx-quick">'+qb("thisM","الشهر ده")+qb("lastM","الشهر اللي فات")+qb("thisQ","الربع ده")+qb("lastQ","الربع اللي فات")+qb("thisY","السنة دي")+qb("lastY","السنة اللي فاتت")+"</div>"+
  '<div class="igtx-grid">'+
   '<div class="gltb-fld"><span>نوع الفترة</span><div class="igtx-seg" id="igTxPicks">'+pb("month","شهر")+pb("quarter","ربع")+pb("year","سنة")+pb("custom","من/إلى")+"</div></div>"+
   '<div class="gltb-fld"><span>السنة</span><select class="input" onchange="igTaxRpt.setField(\'year\',this.value)">'+yOpt+"</select></div>"+
   (s.pick==="quarter"?'<div class="gltb-fld"><span>الربع</span><select class="input" onchange="igTaxRpt.setField(\'q\',this.value)">'+qOpt+"</select></div>":'<div class="gltb-fld"><span>الشهر</span><select class="input" onchange="igTaxRpt.setField(\'month\',this.value)"'+(s.pick==="month"?"":" disabled")+">"+mOpt+"</select></div>")+
   '<div class="gltb-fld"><span>من تاريخ</span><input class="input" id="igTxFrom" type="date" value="'+esc(s.from)+'" onchange="igTaxRpt.dateEdited()"></div>'+
   '<div class="gltb-fld"><span>إلى تاريخ</span><input class="input" id="igTxTo" type="date" value="'+esc(s.to)+'" onchange="igTaxRpt.dateEdited()"></div>'+
  "</div>"+
  '<div class="igtx-grid2">'+
   '<div class="gltb-fld"><span>يعرض</span><div class="igtx-seg">'+sb("all","الاتنين")+sb("vat","القيمة المضافة")+sb("wht","ضريبة الخصم")+"</div></div>"+
   '<label class="igtx-chk"><input type="checkbox" id="igTxDetail"'+(s.detail?" checked":"")+"> تفاصيل الفواتير تحت كل ضريبة</label>"+
   '<div class="gltb-fld"><span>الشركة</span><div class="tbf-cur">'+esc(coName()||CUR_CO)+"</div></div>"+
  "</div>"}
/* ---------- حساب البيانات ---------- */
function subIds(acc){if(!acc)return new Set();try{return glPartyReconSubtreeIds(acc.id)}catch(e){var s=new Set;s.add(String(acc.id));return s}}
function docOf(desc){var d=String(desc||""),m;
  if((m=d.match(/\[مستند:\s*([^\]]+)\]/)))return m[1].trim();
  if((m=d.match(/بوليصة\s+([^\s—\-\/]+)/)))return m[1];
  if((m=d.match(/(?:Purchase bill|فاتورة(?: شراء| مبيعات)?)\s+([^\s\/—]+)/i)))return m[1];
  return""}
function orderOf(desc){var d=String(desc||""),m;if((m=d.match(/أمر (?:بيع|شراء)\s+([^\s—\-\/]+)/)))return m[1];if((m=d.match(/\border\s+([^\s\/—]+)/i)))return m[1];return""}
function partyFromDesc(desc){var p=String(desc||"").split(/\s+—\s+/).map(function(x){return x.trim()}).filter(Boolean);for(var i=p.length-1;i>0;i--){if(/^\[/.test(p[i])||/^(بوليصة|أمر|قيد|فاتورة)/.test(p[i]))continue;return p[i]}return""}
function build(){var s=readForm();
  if(!s.from||!s.to){toast("حدد من تاريخ وإلى تاريخ","err");return null}
  if(s.from>s.to){toast("تاريخ البداية بعد تاريخ النهاية","err");return null}
  var vat=glIndicatorAccount("vat_account"),wh=glIndicatorAccount("trading_pnl"),rev=glIndicatorAccount("revenue_root");
  var vIds=subIds(vat),wIds=subIds(wh),rIds=subIds(rev);
  var jc={};(glState.journals||[]).forEach(function(j){jc[String(j.id)]=String(j.journal_code||"")});
  var acc={};(glState.accounts||[]).forEach(function(a){acc[String(a.id)]=a});
  var post={};(glState.entries||[]).forEach(function(e){if(e.status==="posted"&&!e.deleted_at)post[String(e.id)]=e});
  var taxE={};(glState.lines||[]).forEach(function(l){var a=String(l.account_id);if((vIds.has(a)||wIds.has(a))&&post[String(l.entry_id)])taxE[String(l.entry_id)]=1});
  var byE={};(glState.lines||[]).forEach(function(l){var k=String(l.entry_id);if(taxE[k])(byE[k]=byE[k]||[]).push(l)});
  var docs=[];
  Object.keys(byE).forEach(function(id){var e=post[id],ls=byE[id],code=jc[String(e.journal_id)]||"";
    var o={eid:id,no:e.entry_no||id.slice(0,8),date:String(e.entry_date||"").slice(0,10),desc:String(e.description||""),jc:code,vCr:0,vDr:0,wDr:0,wCr:0,party:"",pline:0,rev:0,otherDr:0};
    var cust=null,sup=null;
    ls.forEach(function(l){var a=String(l.account_id),dr=Number(l.debit)||0,cr=Number(l.credit)||0,pt=String(l.party_type||"");
      if(vIds.has(a)){o.vCr+=cr;o.vDr+=dr;return}
      if(wIds.has(a)){o.wDr+=dr;o.wCr+=cr;return}
      if(pt==="customer"){if(!cust)cust=l.party_name||"";o.pline+=dr-cr;o.custLine=1;return}
      if(pt==="supplier"){if(!sup)sup=l.party_name||"";o.pline+=cr-dr;o.supLine=1;return}
      if(rIds.has(a))o.rev+=cr-dr;
      o.otherDr+=dr});
    o.kind=code==="503"?"sale":code==="502"?"purchase":(o.custLine&&!o.supLine?"sale":(o.supLine&&!o.custLine?"purchase":"other"));
    if(o.kind==="sale"){o.party=cust||partyFromDesc(o.desc);o.base=nz(o.rev)?o.rev:(o.pline-(o.vCr-o.vDr)+(o.wDr-o.wCr))}
    else if(o.kind==="purchase"){o.party=sup||partyFromDesc(o.desc);o.base=o.custLine||o.supLine?(o.pline-(o.vDr-o.vCr)+(o.wCr-o.wDr)):o.otherDr}
    else{o.party=cust||sup||"";o.base=0}
    o.doc=docOf(o.desc);o.order=orderOf(o.desc);o.m=o.date.slice(0,7);
    docs.push(o)});
  docs.sort(function(a,b){return a.date.localeCompare(b.date)||String(a.no).localeCompare(String(b.no),"en",{numeric:true})});
  var months=monthsBetween(s.from,s.to);
  /* القيمة المضافة شهر بشهر + المرحّل من قبل الفترة */
  var firstM=docs.length?docs[0].m:s.from.slice(0,7);if(firstM>s.from.slice(0,7))firstM=s.from.slice(0,7);
  var allM=monthsBetween(firstM,s.to.slice(0,7));
  var agg={};allM.forEach(function(k){agg[k]={k:k,sBase:0,out:0,pBase:0,inp:0,oth:0,whS:0,whSBase:0,whP:0,whO:0,glV:0,glW:0}});
  var inRange=function(o){return o.date>=s.from&&o.date<=s.to};
  var vatMov=0,whMov=0,vatEnd=0,whEnd=0,vatAtFrom=0,whAtFrom=0;
  docs.forEach(function(o){if(o.date>s.to)return;var a=agg[o.m];var vn=o.vCr-o.vDr,wn=o.wDr-o.wCr;vatEnd+=vn;whEnd+=wn;if(o.date<s.from){vatAtFrom+=vn;whAtFrom+=wn}else{vatMov+=vn;whMov+=wn}
    if(!a)return;a.glV+=vn;a.glW+=wn;
    if(o.kind==="sale"){if(nz(vn)){a.out+=vn;a.sBase+=o.base}if(nz(wn)){a.whS+=wn;a.whSBase+=o.base}}
    else if(o.kind==="purchase"){if(nz(vn)){a.inp-=vn;a.pBase+=o.base}if(nz(wn))a.whP-=wn}
    else{a.oth+=vn;a.whO+=wn}});
  /* الدفتري التراكمي والمرحّل */
  var carry=0,runV=0,runW=0,rowsV=[],rowsW=[];
  allM.forEach(function(k){var a=agg[k];runV+=a.glV;runW+=a.glW;
    var net=a.out-a.inp,cin=carry,x=net-cin,due=x>0?x:0;carry=x>0?0:-x;
    var r={k:k,sBase:a.sBase,out:a.out,pBase:a.pBase,inp:a.inp,net:net,cin:cin,due:due,cout:carry,oth:a.oth,glEnd:runV};
    var w={k:k,base:a.whSBase,cust:a.whS,sup:a.whP,oth:a.whO,net:a.whS-a.whP+a.whO,glEnd:runW};
    if(months.indexOf(k)>=0){var on=function(o,ks){return ks.some(function(q){return nz(o[q])})};if(on(r,["out","inp","cin","oth","glEnd"]))rowsV.push(r);if(on(w,["cust","sup","oth","glEnd"]))rowsW.push(w)}});
  /* مطابقة مع حركة الحسابات في الدفاتر (من السطور مباشرة) */
  var rawV=0,rawW=0,rawVEnd=0,rawWEnd=0;(glState.lines||[]).forEach(function(l){var a=String(l.account_id),e=post[String(l.entry_id)];if(!e)return;var d=String(e.entry_date||"").slice(0,10);if(d>s.to)return;var dr=Number(l.debit)||0,cr=Number(l.credit)||0;if(vIds.has(a)){rawVEnd+=cr-dr;if(d>=s.from)rawV+=cr-dr}if(wIds.has(a)){rawWEnd+=dr-cr;if(d>=s.from)rawW+=dr-cr}});
  var tot=function(rows,ks){var t={};ks.forEach(function(k){t[k]=0});rows.forEach(function(r){ks.forEach(function(k){t[k]+=r[k]})});return t};
  var tV=tot(rowsV,["sBase","out","pBase","inp","net","due","oth"]),tW=tot(rowsW,["base","cust","sup","oth","net"]);
  tV.cin=rowsV.length?rowsV[0].cin:0;tV.cout=rowsV.length?rowsV[rowsV.length-1].cout:0;
  var det=docs.filter(inRange);
  return{s:s,vat:vat,wh:wh,months:months,rowsV:rowsV,rowsW:rowsW,tV:tV,tW:tW,
    sales:det.filter(function(o){return o.kind==="sale"&&nz(o.vCr-o.vDr)}),
    purch:det.filter(function(o){return o.kind==="purchase"&&nz(o.vDr-o.vCr)}),
    othV:det.filter(function(o){return o.kind==="other"&&nz(o.vCr-o.vDr)}),
    whSales:det.filter(function(o){return o.kind==="sale"&&nz(o.wDr-o.wCr)}),
    whPurch:det.filter(function(o){return o.kind==="purchase"&&nz(o.wDr-o.wCr)}),
    othW:det.filter(function(o){return o.kind==="other"&&nz(o.wDr-o.wCr)}),
    vatMov:vatMov,whMov:whMov,vatEnd:vatEnd,whEnd:whEnd,vatAtFrom:vatAtFrom,whAtFrom:whAtFrom,rawV:rawV,rawW:rawW,rawVEnd:rawVEnd,rawWEnd:rawWEnd}}
/* ---------- الجداول (شاشة + طباعة + Excel) ---------- */
function bal(v,posWord,negWord){var n=Number(v)||0;if(!nz(n))return"0.00";return num(Math.abs(n))+" "+(n>0?posWord:negWord)}
function eLink(o,pr){return pr?esc(o.no):'<a href="javascript:void(0)" class="igtx-e" onclick="igTaxRpt.openE(\''+esc(o.eid)+'\')">'+esc(o.no)+"</a>"}
function vatMonthTable(d){var th='<tr><th rowspan="2">الشهر</th><th colspan="2" class="g2">المبيعات</th><th colspan="2" class="g3">المشتريات</th><th rowspan="2">صافي الشهر</th><th rowspan="2">لصالحنا من الشهر اللي قبله</th><th rowspan="2">المستحق للسداد</th><th rowspan="2">لصالحنا يترحل</th><th rowspan="2">قيود تانية (تسوية / سداد)</th><th rowspan="2">رصيد الحساب في الدفاتر</th></tr><tr class="sub"><th>قبل الضريبة</th><th>ضريبة المخرجات</th><th>قبل الضريبة</th><th>ضريبة المدخلات</th></tr>';
  var rows=d.rowsV.map(function(r){return"<tr><td class=\"cl\">"+mLabel(r.k)+"</td>"+cell(r.sBase)+cell(r.out)+cell(r.pBase)+cell(r.inp)+cell(r.net,r.net<0?"red":"")+cell(r.cin)+cell(r.due,"due")+cell(r.cout)+cell(r.oth)+'<td class="m">'+bal(r.glEnd,"دائن","مدين")+"</td></tr>"}).join("");if(!rows)rows='<tr><td colspan="11" class="c">مفيش حركة على الحساب في الفترة دي</td></tr>';
  var t=d.tV,last=d.rowsV.length?d.rowsV[d.rowsV.length-1].glEnd:0;
  return'<table class="igtx-t"><thead>'+th+"</thead><tbody>"+rows+'</tbody><tfoot><tr class="grand"><td>الإجمالي</td>'+cell(t.sBase)+cell(t.out)+cell(t.pBase)+cell(t.inp)+cell(t.net,t.net<0?"red":"")+cell(t.cin)+cell(t.due,"due")+cell(t.cout)+cell(t.oth)+'<td class="m">'+bal(last,"دائن","مدين")+"</td></tr></tfoot></table>"}
function whMonthTable(d){var th='<tr><th>الشهر</th><th>مبيعات عليها خصم (قبل الضريبة)</th><th>خصمها العملاء منّا (لصالحنا)</th><th>خصمناها من الموردين (علينا)</th><th>قيود تانية</th><th>صافي الشهر</th><th>الرصيد التراكمي في الدفاتر</th></tr>';
  var rows=d.rowsW.map(function(r){return"<tr><td class=\"cl\">"+mLabel(r.k)+"</td>"+cell(r.base)+cell(r.cust,"due")+cell(r.sup)+cell(r.oth)+cell(r.net,r.net<0?"red":"")+'<td class="m">'+bal(r.glEnd,"مدين","دائن")+"</td></tr>"}).join("");if(!rows)rows='<tr><td colspan="7" class="c">مفيش حركة على الحساب في الفترة دي</td></tr>';
  var t=d.tW,last=d.rowsW.length?d.rowsW[d.rowsW.length-1].glEnd:0;
  return'<table class="igtx-t"><thead>'+th+"</thead><tbody>"+rows+'</tbody><tfoot><tr class="grand"><td>الإجمالي</td>'+cell(t.base)+cell(t.cust,"due")+cell(t.sup)+cell(t.oth)+cell(t.net,t.net<0?"red":"")+'<td class="m">'+bal(last,"مدين","دائن")+"</td></tr></tfoot></table>"}
function groupRows(list,ncol,rowFn,sumFn){var multi=new Set(list.map(function(o){return o.m})).size>1,out="",cur=null,bucket=[];
  var flush=function(){if(multi&&bucket.length)out+='<tr class="mtot">'+sumFn(bucket,"إجمالي "+mLabel(cur))+"</tr>";bucket=[]};
  list.forEach(function(o){if(o.m!==cur){flush();cur=o.m;if(multi)out+='<tr class="mhd"><td colspan="'+ncol+'">'+mLabel(cur)+"</td></tr>"}bucket.push(o);out+=rowFn(o)});flush();return out}
function sum(list,f){return list.reduce(function(a,o){return a+f(o)},0)}
function salesTable(d,pr){var L=d.sales,hasW=L.some(function(o){return nz(o.wDr-o.wCr)});var nc=hasW?8:7;
  var th="<tr><th>التاريخ</th><th>رقم القيد</th><th>المستند / البوليصة</th><th>أمر البيع</th><th>العميل</th><th>قبل الضريبة</th><th>ضريبة القيمة المضافة</th>"+(hasW?"<th>خصم 1%</th>":"")+"</tr>";
  var row=function(o){return'<tr><td class="c">'+dmy(o.date)+'</td><td class="c">'+eLink(o,pr)+'</td><td class="c">'+(esc(o.doc)||"—")+'</td><td class="c">'+esc(o.order)+"</td><td>"+esc(o.party)+"</td>"+cell(o.base)+cell(o.vCr-o.vDr)+(hasW?cell(o.wDr-o.wCr):"")+"</tr>"};
  var sm=function(b,lbl){return'<td colspan="5">'+lbl+" ("+b.length+")</td>"+cell(sum(b,function(o){return o.base}))+cell(sum(b,function(o){return o.vCr-o.vDr}))+(hasW?cell(sum(b,function(o){return o.wDr-o.wCr})):"")};
  return'<table class="igtx-t"><thead>'+th+"</thead><tbody>"+(L.length?groupRows(L,nc,row,sm):'<tr><td colspan="'+nc+'" class="igtx-none">مفيش فواتير مبيعات عليها ضريبة في الفترة دي</td></tr>')+'</tbody><tfoot><tr class="grand">'+sm(L,"الإجمالي")+"</tr></tfoot></table>"}
function purchTable(d,pr){var L=d.purch;var th="<tr><th>التاريخ</th><th>رقم القيد</th><th>الفاتورة / البوليصة</th><th>الأمر</th><th>المورد</th><th>قبل الضريبة</th><th>ضريبة القيمة المضافة</th></tr>";
  var row=function(o){return'<tr><td class="c">'+dmy(o.date)+'</td><td class="c">'+eLink(o,pr)+'</td><td class="c">'+(esc(o.doc)||"—")+'</td><td class="c">'+esc(o.order)+"</td><td>"+esc(o.party)+"</td>"+cell(o.base)+cell(o.vDr-o.vCr)+"</tr>"};
  var sm=function(b,lbl){return'<td colspan="5">'+lbl+" ("+b.length+")</td>"+cell(sum(b,function(o){return o.base}))+cell(sum(b,function(o){return o.vDr-o.vCr}))};
  return'<table class="igtx-t"><thead>'+th+"</thead><tbody>"+(L.length?groupRows(L,7,row,sm):'<tr><td colspan="7" class="igtx-none">مفيش فواتير مشتريات عليها ضريبة في الفترة دي</td></tr>')+'</tbody><tfoot><tr class="grand">'+sm(L,"الإجمالي")+"</tr></tfoot></table>"}
function otherTable(L,pr,kind){var th="<tr><th>التاريخ</th><th>رقم القيد</th><th>البيان</th><th>مدين</th><th>دائن</th></tr>";
  var dr=function(o){return kind==="v"?o.vDr:o.wDr},cr=function(o){return kind==="v"?o.vCr:o.wCr};
  return'<table class="igtx-t"><thead>'+th+"</thead><tbody>"+L.map(function(o){return'<tr><td class="c">'+dmy(o.date)+'</td><td class="c">'+eLink(o,pr)+"</td><td>"+esc(o.desc)+"</td>"+cell(dr(o))+cell(cr(o))+"</tr>"}).join("")+'</tbody><tfoot><tr class="grand"><td colspan="3">الإجمالي ('+L.length+")</td>"+cell(sum(L,dr))+cell(sum(L,cr))+"</tr></tfoot></table>"}
function whSalesTable(d,pr){var L=d.whSales;var th="<tr><th>التاريخ</th><th>رقم القيد</th><th>المستند / البوليصة</th><th>أمر البيع</th><th>العميل</th><th>قبل الضريبة</th><th>المخصوم</th><th>النسبة</th></tr>";
  var pct=function(o){return nz(o.base)?((o.wDr-o.wCr)/o.base*100).toFixed(2)+"%":"—"};
  var row=function(o){return'<tr><td class="c">'+dmy(o.date)+'</td><td class="c">'+eLink(o,pr)+'</td><td class="c">'+(esc(o.doc)||"—")+'</td><td class="c">'+esc(o.order)+"</td><td>"+esc(o.party)+"</td>"+cell(o.base)+cell(o.wDr-o.wCr,"due")+'<td class="c">'+pct(o)+"</td></tr>"};
  var sm=function(b,lbl){return'<td colspan="5">'+lbl+" ("+b.length+")</td>"+cell(sum(b,function(o){return o.base}))+cell(sum(b,function(o){return o.wDr-o.wCr}),"due")+"<td></td>"};
  return'<table class="igtx-t"><thead>'+th+"</thead><tbody>"+(L.length?groupRows(L,8,row,sm):'<tr><td colspan="8" class="igtx-none">مفيش فواتير اتخصم عليها ضريبة خصم في الفترة دي</td></tr>')+'</tbody><tfoot><tr class="grand">'+sm(L,"الإجمالي")+"</tr></tfoot></table>"}
function whPurchTable(d,pr){var L=d.whPurch;var th="<tr><th>التاريخ</th><th>رقم القيد</th><th>الفاتورة</th><th>المورد</th><th>قبل الضريبة</th><th>المخصوم</th></tr>";
  return'<table class="igtx-t"><thead>'+th+"</thead><tbody>"+L.map(function(o){return'<tr><td class="c">'+dmy(o.date)+'</td><td class="c">'+eLink(o,pr)+'</td><td class="c">'+(esc(o.doc)||"—")+"</td><td>"+esc(o.party)+"</td>"+cell(o.base)+cell(o.wCr-o.wDr)+"</tr>"}).join("")+'</tbody><tfoot><tr class="grand"><td colspan="4">الإجمالي ('+L.length+")</td>"+cell(sum(L,function(o){return o.base}))+cell(sum(L,function(o){return o.wCr-o.wDr}))+"</tr></tfoot></table>"}
function periodTxt(s){return"من "+dmy(s.from)+" إلى "+dmy(s.to)}
function okBadge(a,b){var ok=Math.abs(a-b)<0.01;return'<span class="igtx-ok '+(ok?"":"bad")+'">'+(ok?"✓ مطابق للدفاتر":"✗ فرق "+num(a-b))+"</span>"}
function sections(d,pr,xls,pdf){var s=d.s,h="",W=function(x){return pr?x:'<div class="igtx-sc no-resize">'+x+"</div>"};if(pdf)xls=true;var PV=pdf?"القيمة المضافة — ":"",PW=pdf?"ضريبة الخصم — ":"",NT=function(x){return pdf?"":x};
  if(s.sec!=="wht"){
    h+='<div class="igtx-sec"><h3>🧾 ضريبة القيمة المضافة — '+periodTxt(s)+"</h3>";
    if(!d.vat)h+='<div class="igtx-warn">مؤشر «ضريبة القيمة المضافة» مش متحدد لـ«'+esc(coName()||CUR_CO)+"» في مؤشرات النظام، فمفيش أرقام قيمة مضافة للشركة دي."+(pr?"":' <button type="button" class="btn" onclick="glNavTab(\'indicators\')">فتح مؤشرات النظام</button>')+"</div>";
    else{
      var last=d.rowsV.length?d.rowsV[d.rowsV.length-1]:{cout:0};
      if(!xls)h+='<div class="igtx-kpis"><div class="k g"><small>ضريبة المخرجات (المبيعات)</small><b>'+num(d.tV.out)+'</b></div><div class="k b"><small>ضريبة المدخلات (المشتريات)</small><b>'+num(d.tV.inp)+'</b></div><div class="k '+(d.tV.net>=0?"a":"r")+'"><small>صافي الفترة</small><b>'+num(d.tV.net)+'</b></div><div class="k a"><small>المستحق للسداد في الفترة</small><b>'+num(d.tV.due)+'</b></div><div class="k n"><small>رصيد لصالحنا آخر الفترة</small><b>'+num(last.cout)+"</b></div></div>";
      if(!xls)h+='<div class="igtx-chips"><span>الحساب: <b dir="ltr">'+esc(d.vat.account_code)+"</b> "+esc(d.vat.account_name)+"</span><span>حركة الحساب في الفترة: <b>"+bal(d.rawV,"دائن","مدين")+"</b> "+okBadge(d.vatMov,d.rawV)+"</span><span>رصيده في "+dmy(s.to)+": <b>"+bal(d.rawVEnd,"دائن","مدين")+"</b></span></div>";
      h+="<h4>"+PV+"الإقرار شهر بشهر</h4>"+W(vatMonthTable(d));
      h+=NT('<p class="igtx-note">صافي الشهر = ضريبة المبيعات − ضريبة المشتريات. لو الصافي بالسالب بيترحل «لصالحنا» ويتخصم من الشهر اللي بعده. «قيود تانية» هي قيود يدوية على حساب الضريبة (تسوية أو سداد للمصلحة) ومش داخلة في حساب الإقرار، بس داخلة في رصيد الحساب في الدفاتر.</p>');
      if(s.detail){h+="<h4>"+PV+"فواتير المبيعات ("+d.sales.length+")</h4>"+W(salesTable(d,pr));h+="<h4>"+PV+"فواتير المشتريات ("+d.purch.length+")</h4>"+W(purchTable(d,pr));if(d.othV.length)h+="<h4>"+PV+"قيود تانية على حساب الضريبة ("+d.othV.length+")</h4>"+W(otherTable(d.othV,pr,"v"))}
    }
    h+="</div>"}
  if(s.sec!=="vat"){
    h+='<div class="igtx-sec"><h3>🧾 ضريبة الخصم (أرباح تجارية وصناعية) — '+periodTxt(s)+"</h3>";
    if(!d.wh)h+='<div class="igtx-warn">مؤشر «حساب خصم الأرباح التجارية والصناعية» مش متحدد في مؤشرات النظام.</div>';
    else{
      if(!xls)h+='<div class="igtx-kpis"><div class="k g"><small>خصمها العملاء منّا في الفترة</small><b>'+num(d.tW.cust)+'</b></div><div class="k b"><small>خصمناها من الموردين</small><b>'+num(d.tW.sup)+'</b></div><div class="k n"><small>الرصيد في '+dmy(s.to)+"</small><b>"+bal(d.rawWEnd,"مدين","دائن")+"</b></div></div>";
      if(!xls)h+='<div class="igtx-chips"><span>الحساب: <b dir="ltr">'+esc(d.wh.account_code)+"</b> "+esc(d.wh.account_name)+"</span><span>حركة الحساب في الفترة: <b>"+bal(d.rawW,"مدين","دائن")+"</b> "+okBadge(d.whMov,d.rawW)+"</span></div>";
      h+="<h4>"+PW+"شهر بشهر</h4>"+W(whMonthTable(d));
      h+=NT('<p class="igtx-note">اللي خصمه العملاء من فواتيرنا (1%) رصيد لصالح الشركة بيتخصم من ضريبة الدخل السنوية، مش من القيمة المضافة. الرصيد المدين = المبلغ اللي لسه لينا عند المصلحة.</p>');
      if(s.detail){h+="<h4>"+PW+"فواتير خصم عليها العملاء ("+d.whSales.length+")</h4>"+W(whSalesTable(d,pr));if(d.whPurch.length)h+="<h4>"+PW+"فواتير خصمنا فيها من الموردين ("+d.whPurch.length+")</h4>"+W(whPurchTable(d,pr));if(d.othW.length)h+="<h4>"+PW+"قيود تانية على حساب الخصم ("+d.othW.length+")</h4>"+W(otherTable(d.othW,pr,"w"))}
    }
    h+="</div>"}
  return h}
var CSS='#igTxCard .igtx-quick{display:flex;flex-wrap:wrap;gap:6px;margin-bottom:10px}#igTxCard .igtx-quick button,.igtx-seg button{border:1.5px solid #DCC27A;background:#fff;color:#0A1931;border-radius:9px;padding:6px 11px;font:inherit;font-size:12.5px;font-weight:800;cursor:pointer;white-space:nowrap}#igTxCard .igtx-quick button:hover{background:#fff8e1}.igtx-seg{display:flex;gap:4px;flex-wrap:nowrap}.igtx-seg button.on{background:#0A1931;color:#f0c14b;border-color:#0A1931}'+
 '#igTxCard .igtx-grid{display:grid;grid-template-columns:minmax(210px,1.3fr) 110px 160px 150px 150px;gap:10px;align-items:end}#igTxCard .igtx-grid2{display:grid;grid-template-columns:auto auto minmax(160px,1fr);gap:10px 18px;align-items:end;margin-top:10px}#igTxCard .gltb-fld{display:flex;flex-direction:column;gap:4px;min-width:0}#igTxCard .gltb-fld>span{font-size:12px;font-weight:800;color:#0A1931}#igTxCard select.input,#igTxCard input.input{height:36px;border:1.5px solid #DCC27A;border-radius:10px;background:#fff;color:#0A1931;font-weight:700;font-size:13px;padding:0 8px;width:100%;box-sizing:border-box}#igTxCard select:disabled{opacity:.5}.igtx-chk{display:flex;align-items:center;gap:6px;font-weight:800;font-size:12.5px;color:#0A1931;height:36px;cursor:pointer;white-space:nowrap}.igtx-chk input{width:17px;height:17px;accent-color:#0A1931}'+
 '.igtx-wrap{font-family:Cairo,CairoEmb,Tahoma,Arial,sans-serif}.igtx-sec{margin:14px 0 18px}.igtx-sec h3{margin:6px 0 10px;color:#0A1931;font-size:16px;font-weight:900;border-right:4px solid #C9A227;padding-right:8px}.igtx-sec h4{margin:14px 0 6px;color:#1f4e79;font-size:13.5px;font-weight:900}'+
 '.igtx-kpis{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:8px;margin:8px 0}.igtx-kpis .k{border-radius:10px;padding:9px 10px;text-align:center;border:1px solid}.igtx-kpis .k small{display:block;font-weight:800;font-size:11.5px}.igtx-kpis .k b{display:block;font-size:17px;font-weight:900;direction:ltr;font-variant-numeric:tabular-nums}.igtx-kpis .g{background:#dcfce7;border-color:#86efac;color:#166534}.igtx-kpis .b{background:#dbeafe;border-color:#93c5fd;color:#1e40af}.igtx-kpis .a{background:#fef3c7;border-color:#fcd34d;color:#92400e}.igtx-kpis .r{background:#fee2e2;border-color:#fca5a5;color:#b3261e}.igtx-kpis .n{background:#f1f5f9;border-color:#cbd5e1;color:#0A1931}'+
 '.igtx-chips{display:flex;flex-wrap:wrap;gap:6px;margin:6px 0}.igtx-chips>span{background:#f7fbff;border:1px solid #bdd7ee;border-radius:14px;padding:3px 11px;font-size:11.5px;font-weight:700;color:#1f3b57}.igtx-ok{display:inline-block;margin-right:6px;background:#e6f4ea;color:#1b6e3c;border:1px solid #9ad0ac;border-radius:10px;padding:0 8px;font-weight:900}.igtx-ok.bad{background:#fdecea;color:#b3261e;border-color:#f0a6a0}'+
 '#igTxCard .gltb-exec{padding:7px 16px!important;min-height:36px;display:inline-flex;align-items:center;justify-content:center;gap:6px}.igtx-note{font-size:11.5px;color:#5b6472;margin:6px 0;line-height:1.7}.igtx-warn{padding:10px 14px;border:1px solid #f3d38a;background:#fff8e1;color:#7a5c0b;border-radius:10px;font-weight:700;margin:8px 0}.igtx-sc{overflow-x:auto;-webkit-overflow-scrolling:touch;border-radius:8px}.igtx-sc>table{min-width:900px}'+
 'table.igtx-t{width:100%;border-collapse:collapse;font-size:12px}table.igtx-t th{padding:7px 6px;border:1px solid #16385a;background:#1f4e79;color:#fff;font-weight:800;white-space:nowrap}table.igtx-t th.g2{background:#2e75b6}table.igtx-t th.g3{background:#17606f}table.igtx-t tr.sub th{background:#ddebf7;color:#1f4e79;border-color:#9dc3e6}table.igtx-t td{padding:5px 7px;border:1px solid #cfd8e3;vertical-align:middle}table.igtx-t tbody tr:nth-child(even){background:#f5f9fd}table.igtx-t td.m{text-align:center;direction:ltr;white-space:nowrap;font-variant-numeric:tabular-nums}table.igtx-t td.c{text-align:center;white-space:nowrap}table.igtx-t td.cl{font-weight:800;white-space:nowrap}table.igtx-t td.z{color:#9aa5b1}table.igtx-t td.red{color:#8b0000;font-weight:900}table.igtx-t td.due{color:#92400e;font-weight:900}table.igtx-t tr.grand td{background:#e3ecf7;color:#1f4e79;font-weight:900;border-top:2px solid #1f4e79}table.igtx-t tr.mhd td{background:#fff3cd;color:#7a5c0b;font-weight:900}table.igtx-t tr.mtot td{background:#f8f4e6;font-weight:800}table.igtx-t td.igtx-none{text-align:center;color:#6b7280;padding:14px}a.igtx-e{color:#1d4ed8;font-weight:800;text-decoration:underline;direction:ltr}'+
 '@media(max-width:760px){#igTxCard .igtx-grid{grid-template-columns:1fr 1fr;gap:8px}#igTxCard .igtx-grid>div:first-child{grid-column:1/-1}#igTxCard .igtx-grid2{grid-template-columns:1fr;gap:8px}#igTxCard .igtx-quick{display:grid;grid-template-columns:repeat(3,1fr);gap:5px}#igTxCard .igtx-quick button{padding:6px 4px;font-size:12px}.igtx-seg button{flex:1;padding:6px 6px}.igtx-kpis{grid-template-columns:1fr 1fr}.igtx-kpis .k b{font-size:15px}.igtx-sec h3{font-size:14.5px}}';
function screen(d){return'<div class="igtx-wrap"><div class="gltb-head"><div class="top"><span class="co">__IG_COMPANY_BRAND__</span><span class="rn">تقرير الضرايب الشهري &nbsp; '+periodTxt(d.s)+'</span></div><div class="gltb-chips"><span>المصدر: <b>القيود المرحّلة بس</b></span><span>الشركة: <b>'+esc(coName()||CUR_CO)+"</b></span></div></div>"+sections(d,false)+"</div>"}
function printHtml(d){var css="<style>"+CSS.replace(/@media\(max-width:760px\)\{.*\}$/,"")+".igtx-sec{page-break-inside:auto}.igtx-sec+.igtx-sec{page-break-before:always}table.igtx-t{font-size:10.5px}table.igtx-t th{padding:5px 4px}table.igtx-t td{padding:4px 5px}.igtx-kpis .k b{font-size:14px}</style>";
  return glRptPrintDoc("تقرير الضرايب الشهري — "+periodTxt(d.s),css+'<div class="igtx-wrap">'+sections(d,true)+"</div>")}
function pdfHtml(d){var s=d.s,k=[],last=d.rowsV.length?d.rowsV[d.rowsV.length-1]:{cout:0};
  if(s.sec!=="wht"&&d.vat){k.push(["ضريبة المبيعات",num(d.tV.out)],["ضريبة المشتريات",num(d.tV.inp)],["المستحق للسداد",num(d.tV.due)],["لصالحنا آخر الفترة",num(last.cout)])}
  if(s.sec!=="vat"&&d.wh){k.push(["خصمها العملاء (1%)",num(d.tW.cust)],["رصيد الخصم في "+dmy(s.to),bal(d.rawWEnd,"مدين","دائن")])}
  var kh=k.length?'<div class="igtx-pk">'+k.map(function(x){return'<div class="kpi"><span class="lbl">'+esc(x[0])+'</span><span class="val">'+esc(x[1])+"</span></div>"}).join("")+"</div>":"";
  var css="<style>"+CSS.replace(/@media\(max-width:760px\)\{.*\}$/,"")+".igtx-pk{display:flex;flex-wrap:wrap;gap:8px;margin:6px 0 10px}.igtx-pk .kpi{flex:1 1 120px;border:1px solid #cbd5e1;border-right:4px solid #C9A227;border-radius:8px;padding:6px 8px;text-align:center}.igtx-pk .lbl{display:block;font-size:10.5px;font-weight:800;color:#475569}.igtx-pk .val{display:block;font-size:13px;font-weight:900;color:#0A1931;direction:ltr}table.igtx-t{font-size:10.5px}table.igtx-t th{padding:5px 4px}table.igtx-t td{padding:4px 5px}</style>";
  var info=((s.sec!=="wht"&&d.vat)?"القيمة المضافة — الإقرار شهر بشهر":"ضريبة الخصم — شهر بشهر")+" · "+periodTxt(s)+" · من القيود المرحّلة بس";
  var h=glRptPrintDoc("تقرير الضرايب الشهري — "+periodTxt(s),css+'<div class="igtx-wrap">'+kh+sections(d,true,true,true)+"</div>");
  return String(h).replace(/<body([^>]*)>/i,function(m,a){return"<body"+a+' data-pdf-flow="1" data-report-title="تقرير الضرايب الشهري" data-report-info="'+esc(info)+'">'})}
function fname(d){return"تقرير_الضرايب_"+d.s.from+"_"+d.s.to}
/* ---------- الشاشة ---------- */
function render(){var s=st();
  setTimeout(function(){try{document.querySelectorAll(".gl-page-desc,.gl-hdr small,.gl-hdr p,p,small").forEach(function(el){if(el.children.length===0&&el.textContent.trim()===OLD_DESC)el.textContent=NEW_DESC})}catch(e){}},0);
  var body='<div id="igTxFilterBody">'+filterInner()+'</div><div class="tbf-note">* من القيود المرحّلة بس. المبيعات = قيود يومية المبيعات، والمشتريات = قيود يومية المشتريات، وأي قيد تاني على حساب الضريبة بيظهر لوحده.</div>';
  return"<style>"+GL_TB_CSS+" "+GL_TB_FLT_CSS+" "+CSS+"</style>"+glRptFilterCard("igTxCard",TITLE,"القيمة المضافة شهر بشهر + ضريبة الخصم 1% بالفواتير",body,"igTaxRpt.run","igTaxRpt.reset",s.dest,"igTaxRpt.setDest")+glRptOutHtmlFn("igTxOut","igTaxRpt.share","igTaxRpt.pdf","igTaxRpt.print","اختار الفترة واضغط «تنفيذ التقرير»").replace('<button type="button" class="pri"','<button type="button" onclick="igTaxRpt.excel()" title="Excel">📊 Excel</button><button type="button" class="pri"')}
function run(silent){var d=build();if(!d)return;var box=document.getElementById("igTxOut");if(box){box.innerHTML=screen(d);box.setAttribute("data-ran","1")}
  if(silent===true)return;var dest=st().dest;if(dest==="print")glRptPrintWin(printHtml(d));else if(dest==="excel")excel(d);
  try{if(box&&window.innerWidth<800)box.scrollIntoView({behavior:"smooth",block:"start"})}catch(e){}}
function ran(){var o=document.getElementById("igTxOut");if(!o||o.getAttribute("data-ran")!=="1"){toast("شغّل التقرير الأول","warn");return false}return true}
function excel(d){d=d||build();if(!d)return;glRptXlsx("تقرير الضرايب الشهري — "+periodTxt(d.s),sections(d,true,true),fname(d))}
window.igTaxRpt={render:render,run:run,reset:reset,setDest:setDest,setPick:setPick,setField:setField,quick:quick,dateEdited:dateEdited,setSec:setSec,
  print:function(){if(!ran())return;var d=build();if(d)glRptPrintWin(printHtml(d))},
  pdf:function(){if(!ran())return;var d=build();if(d)glRptPdf(pdfHtml(d),fname(d),"تقرير الضرايب الشهري","download")},
  share:function(){if(!ran())return;var d=build();if(d)glRptPdf(pdfHtml(d),fname(d),"تقرير الضرايب الشهري","share")},
  excel:function(){if(!ran())return;excel()},
  openE:function(id){try{glViewEntry(id)}catch(e){toast("تعذّر فتح القيد","err")}},
  _build:build};
glRenderVat=function(){return render()};
})();
