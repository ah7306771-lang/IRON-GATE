/* تقرير ضريبة الخصم والإضافة على العملاء (أ.ت.ص) — قراءة بس من فواتير المبيعات زي ما هي متسجلة (قيد المبيعات لكل فاتورة + البوالص)، مفيش أي كتابة في قاعدة البيانات */
(function(){"use strict";
var KEY="irongate_cust_wht_ui_v1",QN=["الربع الأول","الربع الثاني","الربع الثالث","الربع الرابع"],QM=["يناير – مارس","أبريل – يونيو","يوليو – سبتمبر","أكتوبر – ديسمبر"];
var F={from:"",to:"",year:String(new Date().getFullYear()),q:"",only:"wht"};
try{var sv=JSON.parse(localStorage.getItem(KEY)||"{}");if(sv&&typeof sv==="object")["from","to","year","q","only"].forEach(function(k){if(typeof sv[k]==="string")F[k]=sv[k]})}catch(e){}
function save(){try{localStorage.setItem(KEY,JSON.stringify(F))}catch(e){}}
function r2(v){return Math.round((Number(v)||0)*100)/100}
function money(v){return Number(v||0).toLocaleString("en-US",{minimumFractionDigits:2,maximumFractionDigits:2})}
function esc(v){try{return escapeHtml(v==null?"":String(v))}catch(e){return String(v==null?"":v).replace(/[&<>"']/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]})}}
function dmy(d){d=String(d||"").slice(0,10);var m=d.match(/^(\d{4})-(\d{2})-(\d{2})$/);return m?m[3]+"/"+m[2]+"/"+m[1]:d}
function cur(){try{return state.settings&&state.settings.currency||"ج.م"}catch(e){return"ج.م"}}
function coName(){try{return glCurrentCompanyName()||""}catch(e){return""}}
function qOf(d){var m=+String(d||"").slice(5,7);return m?Math.floor((m-1)/3)+1:0}
/* العملاء مرتبين بالكود */
function custList(){var out=[],seen={};(state.customers||[]).forEach(function(c){var o=typeof c==="string"?{name:c}:c||{};var n=String(o.name||"").trim();if(!n||seen[n])return;seen[n]=1;out.push({name:n,code:String(o.code||"").trim(),tax:String(o.taxCard||o.tax_card||"").trim(),reg:String(o.commercialReg||o.commercial_reg||"").trim()})});
  (state.shipments||[]).forEach(function(s){var n=String(s&&s.customer||"").trim();if(n&&!seen[n]){seen[n]=1;out.push({name:n,code:String(s.customerCode||"").trim(),tax:"",reg:""})}});
  out.sort(function(a,b){if(a.code&&b.code)return a.code.localeCompare(b.code,"en",{numeric:true});if(a.code)return-1;if(b.code)return 1;return a.name.localeCompare(b.name,"ar")});
  out.forEach(function(c,i){c.ix=i});return out}
function years(){var y={},now=new Date().getFullYear();y[now]=1;(state.shipments||[]).forEach(function(s){var v=+String(s&&s.date||"").slice(0,4);if(v>2000)y[v]=1});(DB.inv||[]).forEach(function(r){var v=+String(r.date||"").slice(0,4);if(v>2000)y[v]=1});return Object.keys(y).map(Number).sort(function(a,b){return b-a})}
function docOk(s){if(!s||s.virtual||s.deleted_at||s.deletedAt)return false;try{if(typeof scopeDocOk==="function"&&!scopeDocOk(s))return false}catch(e){}return true}
function tot(s){var t=s.totals||{};var sub=t.subtotal!=null?+t.subtotal:+s.subtotal||0,tax=t.tax!=null?+t.tax:+s.tax||0,wht=t.discount!=null?+t.discount:+s.discount||0,gt=t.grandTotal!=null?+t.grandTotal:+s.grandTotal||0;return{sub:r2(sub),vat:r2(tax),wht:r2(wht),net:r2(gt)}}
/* ---------- قراءة فواتير المبيعات من قاعدة البيانات (قراءة بس) ---------- */
var DB={inv:null,at:0,busy:false,err:"",prom:null};
async function pageAll(build){var out=[],off=0;while(true){var r=await build().range(off,off+999);if(r.error)throw r.error;var b=r.data||[];out=out.concat(b);if(b.length<1000)break;off+=1000}return out}
function chunks(a,n){var o=[];for(var i=0;i<a.length;i+=n)o.push(a.slice(i,i+n));return o}
function custFromDesc(d){var m=String(d||"").match(/—\s*([^—\[]+?)\s*—\s*\[مستند/);return m?m[1].trim():""}
async function loadDb(){
  var sop=await pageAll(function(){return sb.from("sale_order_postings").select("order_no,entry_id").eq("kind","sales").order("id")});
  var pp=[];try{pp=await pageAll(function(){return sb.from("policy_postings").select("shipment_id,order_no,policy_no,entry_id").eq("kind","sales").order("id")})}catch(e){pp=[]}
  var src={};sop.forEach(function(p){var id=String(p.entry_id||"");if(id&&!src[id])src[id]={order:String(p.order_no||""),shp:""}});
  pp.forEach(function(p){var id=String(p.entry_id||"");if(id&&!src[id])src[id]={order:String(p.order_no||""),shp:String(p.shipment_id||""),pol:String(p.policy_no||"")}});
  var ids=Object.keys(src),ents={},lines=[];
  for(var ch of chunks(ids,150)){var r=await sb.from("gl_entries").select("id,entry_no,entry_date,status,deleted_at,description").in("id",ch);if(r.error)throw r.error;(r.data||[]).forEach(function(e){if(e.status==="posted"&&!e.deleted_at)ents[String(e.id)]=e})}
  var eids=Object.keys(ents);
  for(var ch2 of chunks(eids,120)){var q=await sb.from("gl_entry_lines").select("entry_id,account_id,debit,credit").in("entry_id",ch2);if(q.error)throw q.error;lines=lines.concat(q.data||[])}
  var accIds={};lines.forEach(function(l){accIds[String(l.account_id)]=1});
  var ind={};try{var iq=await sb.from("gl_indicators").select("ind_key,account_id");(iq.data||[]).forEach(function(x){if(x.account_id)ind[x.ind_key]=String(x.account_id)});["vat_account","revenue_root","expense_root"].forEach(function(k){if(ind[k])accIds[ind[k]]=1})}catch(e){}
  var acc={};for(var ch3 of chunks(Object.keys(accIds),150)){var a=await sb.from("gl_accounts").select("id,account_code").in("id",ch3);if(a.error)throw a.error;(a.data||[]).forEach(function(x){acc[String(x.id)]=String(x.account_code||"")})}
  var pre=function(id,def){var c=acc[id]||"";c=c.replace(/0+$/,"");return c||def};
  var revP=pre(ind.revenue_root,"44"),expP=pre(ind.expense_root,"43"),vatId=ind.vat_account||"";
  var custAcc={};(state.customers||[]).forEach(function(c){if(c&&typeof c==="object"&&c.name){var id=String(c.accountId||c.account_id||"");if(id)custAcc[String(c.name).trim()]=id}});
  var shByEntry={},shById={};(state.shipments||[]).forEach(function(s){if(!docOk(s))return;shById[String(s.id)]=s;var g=String(s.glEntryId||"");if(g)(shByEntry[g]=shByEntry[g]||[]).push(s)});
  var soCust={};(state.saleOrders||[]).forEach(function(o){if(o&&!o.deleted_at&&!o.deletedAt){var n=String(o.orderNo||o.order_no||o.no||"").trim();if(n&&o.customer)soCust[n]=String(o.customer).trim()}});
  var byE={};lines.forEach(function(l){var k=String(l.entry_id);(byE[k]=byE[k]||[]).push(l)});
  var inv=[];
  eids.forEach(function(id){var e=ents[id],sc=src[id],ls=byE[id]||[];
    var shs=shByEntry[id]||[];var cust=shs.length?String(shs[0].customer||"").trim():"";
    if(!cust&&sc.shp&&shById[sc.shp])cust=String(shById[sc.shp].customer||"").trim();
    if(!cust)cust=custFromDesc(e.description);if(!cust)cust=soCust[sc.order]||"";
    var ar=custAcc[cust]||"";
    var by={};ls.forEach(function(l){var k=String(l.account_id);by[k]=(by[k]||0)+(Number(l.debit)||0)-(Number(l.credit)||0)});
    if(!ar||by[ar]==null){var best="",bv=0;Object.keys(by).forEach(function(k){var c=acc[k]||"";if(by[k]>bv&&c.indexOf(expP)!==0&&c.indexOf(revP)!==0&&k!==vatId){bv=by[k];best=k}});ar=best}
    var sub=0,vat=0,net=0,wht=0;
    Object.keys(by).forEach(function(k){var v=by[k],c=acc[k]||"";if(k===ar)net+=v;else if(k===vatId)vat-=v;else if(c.indexOf(revP)===0)sub-=v;else if(c.indexOf(expP)===0){}else if(v>0)wht+=v});
    inv.push({eid:id,eno:String(e.entry_no||""),date:String(e.entry_date||"").slice(0,10),order:sc.order,cust:cust,sub:r2(sub),vat:r2(vat),wht:r2(wht),net:r2(net),shs:shs})});
  DB.inv=inv;DB.at=Date.now();DB.err=""}
function ensureDb(force){if(DB.busy)return DB.prom;if(!force&&DB.inv&&Date.now()-DB.at<60000)return Promise.resolve();DB.busy=true;
  DB.prom=loadDb().catch(function(e){DB.err=String(e&&e.message||e)}).then(function(){DB.busy=false;if(document.getElementById("cwhtResults"))renderCustWht()});return DB.prom}
function compute(){var cl=custList(),byName={};cl.forEach(function(c){byName[c.name]=c});
  var fi=F.from?cl.findIndex(function(c){return c.name===F.from}):-1,ti=F.to?cl.findIndex(function(c){return c.name===F.to}):-1;
  var lo=fi<0?0:fi,hi=ti<0?cl.length-1:ti;if(lo>hi){var t=lo;lo=hi;hi=t}
  var groups={},order=[],T={n:0,sub:0,vat:0,wht:0,net:0,q:[0,0,0,0],unp:0};
  function add(cname,row){var d=row.date;if(!d)return;if(F.year&&d.slice(0,4)!==F.year)return;var q=qOf(d);if(F.q&&String(q)!==F.q)return;row.q=q;
    var c=byName[cname];if(!c||c.ix<lo||c.ix>hi)return;if(F.only!=="all"&&Math.abs(row.wht)<0.005)return;if(!row.sub&&!row.wht)return;
    row.pct=row.sub?r2(row.wht/row.sub*100):0;
    var g=groups[c.name];if(!g){g=groups[c.name]={c:c,rows:[],n:0,sub:0,vat:0,wht:0,net:0,q:[0,0,0,0]};order.push(g)}
    g.rows.push(row);g.n++;g.sub=r2(g.sub+row.sub);g.vat=r2(g.vat+row.vat);g.wht=r2(g.wht+row.wht);g.net=r2(g.net+row.net);g.q[q-1]=r2(g.q[q-1]+row.wht);
    T.n++;if(row.unp)T.unp++;T.sub=r2(T.sub+row.sub);T.vat=r2(T.vat+row.vat);T.wht=r2(T.wht+row.wht);T.net=r2(T.net+row.net);T.q[q-1]=r2(T.q[q-1]+row.wht)}
  var seen={};
  (DB.inv||[]).forEach(function(e){
    var shs=e.shs.filter(function(s){return!s.isReturn}),sw=0,ss=0,ok=shs.length>0;shs.forEach(function(s){var v=tot(s);sw+=v.wht;ss+=v.sub;if(Math.abs(v.wht)<0.005)ok=false});
    /* بنود البوليصة بتتعرض بس لو مطابقة لقيد المبيعات (الخصم وقيمة المبيعات)، غير كده بيتعرض القيد نفسه */
    if(ok&&Math.abs(r2(sw)-e.wht)<=0.05&&Math.abs(r2(ss)-e.sub)<=1){shs.forEach(function(s){var v=tot(s);seen[String(s.id)]=1;add(String(s.customer||"").trim(),{id:String(s.id||""),no:String(s.policyNo||s.no||"").trim(),date:String(s.date||"").slice(0,10),so:String(s.saleOrderNo||e.order||"").trim(),eno:e.eno,sub:v.sub,vat:v.vat,wht:v.wht,net:v.net,ret:false})});return}
    e.shs.forEach(function(s){seen[String(s.id)]=1});
    add(e.cust,{id:e.eid,no:e.order,date:e.date,so:e.order,eno:e.eno,sub:e.sub,vat:e.vat,wht:e.wht,net:e.net,ret:false,ord:1})});
  /* بوالص عليها خصم متسجل ولسه ما اترحلتش (مش في قيود المبيعات) */
  (state.shipments||[]).forEach(function(s){if(!docOk(s)||seen[String(s.id)])return;if(s.glEntryId&&DB.inv&&DB.inv.some(function(e){return e.eid===String(s.glEntryId)}))return;
    var v=tot(s);if(Math.abs(v.wht)<0.005)return;var sg=s.isReturn?-1:1;
    add(String(s.customer||"").trim(),{id:String(s.id||""),no:String(s.policyNo||s.no||"").trim(),date:String(s.date||"").slice(0,10),so:String(s.saleOrderNo||"").trim(),eno:"",sub:r2(sg*v.sub),vat:r2(sg*v.vat),wht:r2(sg*v.wht),net:r2(sg*v.net),ret:!!s.isReturn,unp:1})});
  order.sort(function(a,b){return a.c.ix-b.c.ix});
  order.forEach(function(g){g.rows.sort(function(a,b){return a.date<b.date?-1:a.date>b.date?1:String(a.no).localeCompare(String(b.no),"en",{numeric:true})})});
  return{cl:cl,groups:order,T:T,lo:cl[lo],hi:cl[hi]}}
function periodTxt(){var y=F.year||"كل السنين";return F.q?QN[+F.q-1]+" ("+QM[+F.q-1]+") "+y:(F.year?"سنة "+y+" كاملة":"كل السنين")}
function rangeTxt(d){if(!F.from&&!F.to)return"كل العملاء";var a=d.lo,b=d.hi;var f=function(c){return c?(c.code?c.code+" — ":"")+c.name:"—"};return"من "+f(a)+" إلى "+f(b)}
function chips(d){return["العملاء: "+rangeTxt(d),"الفترة: "+periodTxt(),F.only==="all"?"كل فواتير العملاء (حتى اللي من غير خصم)":"الفواتير اللي عليها خصم وإضافة بس","القيم من فواتير المبيعات زي ما هي متسجلة"]}
/* ---------- الجدول ---------- */
var COLS=["م","رقم الفاتورة","التاريخ","الربع","أمر البيع","القيمة قبل الضرائب","ضريبة القيمة المضافة","النسبة","قيمة الخصم والإضافة","صافي الفاتورة"];
function head(){return"<thead><tr>"+COLS.map(function(h,i){return'<th class="c'+i+'">'+h+"</th>"}).join("")+"</tr></thead>"}
function custHdr(g,ui){var c=g.c;return'<tr class="grp"><td colspan="10"><div class="gh">'+(ui?'<button type="button" class="btn sm cw-claim" onclick="event.stopPropagation();cwhtClaim('+c.ix+')" title="اطبع كشف مطالبة للعميل ده لوحده">🖨 مطالبة</button>':"")+'<span class="cd">'+esc(c.code||"—")+'</span><b class="nm">'+esc(c.name)+"</b>"+(c.tax?'<span class="tx">بطاقة ضريبية: '+esc(c.tax)+"</span>":"")+'<span class="ct">'+g.n+" فاتورة</span></div></td></tr>"}
function rowHtml(r,i){return'<tr'+(r.ret?' class="ret"':"")+'><td class="c0">'+(i+1)+'</td><td class="c1 no">'+esc(r.no||"—")+(r.ret?' <small class="tag">مرتجع</small>':"")+(r.unp?' <small class="tag un">مش مترحّلة</small>':"")+(r.eno?' <small class="eno">قيد '+esc(r.eno)+"</small>":"")+'</td><td class="c2">'+dmy(r.date)+'</td><td class="c3">'+QN[r.q-1].replace("الربع ","")+'</td><td class="c4">'+esc(r.so||"—")+'</td><td class="n">'+money(r.sub)+'</td><td class="n">'+money(r.vat)+'</td><td class="n pc">'+(r.sub?r.pct.toFixed(2)+"%":"—")+'</td><td class="n wh">'+money(r.wht)+'</td><td class="n">'+money(r.net)+"</td></tr>"}
function subRow(lbl,o,cls){return'<tr class="'+cls+'"><td colspan="5" class="lb">'+lbl+'</td><td class="n">'+money(o.sub)+'</td><td class="n">'+money(o.vat)+'</td><td class="n pc">'+(o.sub?(o.wht/o.sub*100).toFixed(2)+"%":"—")+'</td><td class="n wh">'+money(o.wht)+'</td><td class="n">'+money(o.net)+"</td></tr>"}
function mainTable(d,ui){var b="";d.groups.forEach(function(g){b+=custHdr(g,ui);g.rows.forEach(function(r,i){b+=rowHtml(r,i)});b+=subRow("إجمالي "+esc(g.c.name)+" ("+g.n+" فاتورة)",g,"sub")});
  if(!d.groups.length)b='<tr><td colspan="10" class="empty-r">مفيش فواتير عليها خصم وإضافة في الفترة والعملاء دول</td></tr>';
  return'<table class="cw-t rprt-tbl">'+head()+"<tbody>"+b+"</tbody>"+(d.groups.length&&!d.one?"<tfoot>"+subRow("الإجمالي العام — "+d.groups.length+" عميل، "+d.T.n+" فاتورة",d.T,"gt")+"</tfoot>":"")+"</table>"}
function qTable(d){if(F.q||!d.groups.length)return"";var b=d.groups.map(function(g){return'<tr><td class="lb">'+esc((g.c.code?g.c.code+" — ":"")+g.c.name)+"</td>"+g.q.map(function(v){return'<td class="n'+(v?" wh":" z")+'">'+(v?money(v):"—")+"</td>"}).join("")+'<td class="n wh tt">'+money(g.wht)+"</td></tr>"}).join("");
  return'<table class="cw-q rprt-tbl"><thead><tr><th>العميل</th>'+QN.map(function(q,i){return"<th>"+q+"<small>"+QM[i]+"</small></th>"}).join("")+"<th>إجمالي السنة</th></tr></thead><tbody>"+b+'</tbody><tfoot><tr class="gt"><td class="lb">الإجمالي</td>'+d.T.q.map(function(v){return'<td class="n">'+money(v)+"</td>"}).join("")+'<td class="n">'+money(d.T.wht)+"</td></tr></tfoot></table>"}
/* ---------- الشاشة ---------- */
window.viewCustWht=function(){var cl=custList(),ys=years();
  var opt=function(sel){return'<option value="">— الكل —</option>'+cl.map(function(c){return'<option value="'+esc(c.name)+'"'+(sel===c.name?" selected":"")+">"+esc((c.code?c.code+" — ":"")+c.name)+"</option>"}).join("")};
  return'<div class="trade-report cwht" dir="rtl"><div class="page-head"><div><h2>🧾 ضريبة الخصم والإضافة على العملاء</h2><div class="cw-sub">الفواتير اللي العميل خصم منها ضريبة الخصم والإضافة (أ.ت.ص)، عشان تطالبه بإشعارات الخصم (نموذج 41) — التقرير قراءة بس</div></div><div class="spacer"></div>'+
  '<button class="btn ghost" onclick="cwhtExport(\'pdf\')">🖨 عرض / PDF</button><button class="btn" onclick="cwhtExport(\'excel\')">⬇ Excel</button></div>'+
  '<div class="card cw-f"><div class="body"><div class="fgrid cw-grid">'+
  '<div class="fld"><label>من عميل</label><select class="inp" id="cwFrom" onchange="cwhtSet(\'from\',this.value)">'+opt(F.from)+"</select></div>"+
  '<div class="fld"><label>إلى عميل</label><select class="inp" id="cwTo" onchange="cwhtSet(\'to\',this.value)">'+opt(F.to)+"</select></div>"+
  '<div class="fld"><label>السنة</label><select class="inp" id="cwYear" onchange="cwhtSet(\'year\',this.value)"><option value="">كل السنين</option>'+ys.map(function(y){return'<option value="'+y+'"'+(String(y)===F.year?" selected":"")+">"+y+"</option>"}).join("")+"</select></div>"+
  '<div class="fld"><label>الربع</label><select class="inp" id="cwQ" onchange="cwhtSet(\'q\',this.value)"><option value="">السنة كلها</option>'+QN.map(function(q,i){return'<option value="'+(i+1)+'"'+(F.q===String(i+1)?" selected":"")+">"+q+" ("+QM[i]+")</option>"}).join("")+"</select></div>"+
  '<div class="fld"><label>الفواتير</label><select class="inp" id="cwOnly" onchange="cwhtSet(\'only\',this.value)"><option value="wht"'+(F.only!=="all"?" selected":"")+'>عليها خصم وإضافة</option><option value="all"'+(F.only==="all"?" selected":"")+">كل الفواتير</option></select></div>"+
  '<div class="fld cw-rst"><label>&nbsp;</label><button type="button" class="btn ghost" onclick="cwhtReset()">↺ مسح الفلتر</button></div>'+
  '</div></div></div><div id="cwhtResults"></div></div>'};
window.renderCustWht=function(){var el=document.getElementById("cwhtResults");if(!el)return;
  if(!DB.inv){if(DB.err){el.innerHTML='<div class="card"><div class="body cw-load err">مقدرتش أقرا فواتير المبيعات: '+esc(DB.err)+' <button type="button" class="btn sm" onclick="cwhtReload()">↻ حاول تاني</button></div></div>';return}
    el.innerHTML='<div class="card"><div class="body cw-load">⏳ بقرا فواتير المبيعات…</div></div>';ensureDb();return}
  if(!DB.busy&&Date.now()-DB.at>60000)ensureDb(true);
  var d=compute(),C=cur();
  el.innerHTML='<div class="cw-chips">'+chips(d).map(function(c){return'<span class="fchip">'+esc(c)+"</span>"}).join("")+"</div>"+
  '<div class="cw-kpis"><div class="k"><span>عدد العملاء</span><b>'+d.groups.length+'</b></div><div class="k"><span>عدد الفواتير</span><b>'+d.T.n+'</b></div><div class="k"><span>القيمة قبل الضرائب</span><b>'+money(d.T.sub)+" <em>"+esc(C)+'</em></b></div><div class="k gold"><span>إجمالي الخصم والإضافة المطلوب</span><b>'+money(d.T.wht)+" <em>"+esc(C)+"</em></b></div></div>"+
  '<div class="cw-wrap" data-igmx-off="1">'+mainTable(d,true)+"</div>"+
  (qTable(d)?'<h3 class="cw-h3">ملخص الخصم والإضافة لكل عميل بالأرباع — '+esc(F.year?"سنة "+F.year:"كل السنين")+'</h3><div class="cw-wrap" data-igmx-off="1">'+qTable(d)+"</div>":"")+
  '<div class="tbx-note cw-note">القيم دي من فواتير المبيعات زي ما هي متسجلة (قيد المبيعات لكل فاتورة، وبنود البوليصة للفواتير الجديدة) — التقرير مش بيحسب أي نسبة من عنده. اضغط «🖨 مطالبة» جنب أي عميل عشان تطبع له كشف لوحده.</div>'};
window.cwhtSet=function(k,v){F[k]=v;save();renderCustWht()};
window.cwhtReload=function(){DB.err="";DB.inv=DB.inv||null;ensureDb(true);renderCustWht()};
window.cwhtReset=function(){F={from:"",to:"",year:String(new Date().getFullYear()),q:"",only:"wht"};save();try{go("custWht")}catch(e){renderCustWht()}};
/* ---------- الطباعة والإكسل ---------- */
function logoOf(){try{return window.coLogoCur&&window.coLogoCur()||""}catch(e){return""}}
function proHtml(o){try{if(typeof igProReportHtml==="function"){var h=igProReportHtml(o),l=logoOf();if(l)h=h.replace('<span class="emoji">'+o.emoji+"</span>",'<img src="'+esc(l)+'" alt="" style="height:40px;max-width:96px;object-fit:contain;background:#fff;border-radius:6px;padding:2px">');return h}}catch(e){}
  return'<!DOCTYPE html><html lang="ar" dir="rtl"><head><meta charset="UTF-8"><title>'+esc(o.title)+"</title></head><body><h2>"+esc(o.title)+"</h2><p>"+esc((o.filters||[]).join(" · "))+"</p>"+o.tableHtml+"</body></html>"}
var PCSS='<style>.cw-t,.cw-q{width:100%}.cw-t tr.grp td{background:#0f2a52!important;color:#f5c453!important;text-align:right!important;padding:6px 10px!important;font-size:12px}.cw-t tr.grp .gh{display:flex;gap:12px;align-items:center;flex-wrap:wrap}.cw-t tr.grp .cd{background:#f5c453;color:#0f2a52;border-radius:4px;padding:0 7px;font-weight:900}.cw-t tr.grp .tx,.cw-t tr.grp .ct{color:#cbd5e1;font-size:10.5px}.cw-t td.wh,.cw-q td.wh{color:#b45309!important;font-weight:900!important}.cw-t tr.sub td{background:#fef3c7!important;color:#78350f!important;font-weight:900!important;border-top:1px solid #f0c14b}.cw-t td.lb,.cw-q td.lb{text-align:right!important}tr.gt td{background:#0f2a52!important;color:#f5c453!important;font-weight:900!important}tr.gt td.wh,.cw-t tr.gt td.wh,.cw-q tr.gt td.wh{color:#f5c453!important}.cw-letter b{color:#0f2a52}.cw-q th small{display:block;font-size:8.5px;color:#475569;font-weight:700}.cw-q td.z{color:#94a3b8!important}h3.cwp{font-size:13px;color:#0f2a52;margin:12px 0 4px}.cw-lt{display:flex;justify-content:flex-start;margin-bottom:4px;color:#475569}.cw-subj{display:inline-block;margin:4px 0;color:#0f2a52;font-weight:900;text-decoration:underline;text-underline-offset:4px}.cw-letter{border:1px solid #e8d7ad;background:#fffaf0;border-radius:7px;padding:8px 12px;margin:6px 0;font-size:12px;line-height:1.9;font-weight:700;color:#1f2937}.cw-sign{display:flex;justify-content:space-between;margin-top:22px;font-size:11.5px;font-weight:800;color:#0f2a52}.cw-sign span{min-width:200px;border-top:1px dashed #94a3b8;padding-top:4px;text-align:center}tr.ret td{color:#b91c1c}.eno{color:#64748b;font-size:9px;font-weight:700}.tag.un{color:#92400e;font-size:9px}</style>';
function kpisOf(d){var C=cur();return[{lbl:"عدد العملاء",val:String(d.groups.length),color:"#0f2a52"},{lbl:"عدد الفواتير",val:String(d.T.n),color:"#0f2a52"},{lbl:"القيمة قبل الضرائب",val:money(d.T.sub)+" "+C,color:"#1f7a4c"},{lbl:"إجمالي الخصم والإضافة",val:money(d.T.wht)+" "+C,color:"#d4a017"}]}
window.cwhtExport=function(fmt){if(!DB.inv){toast("استنى لحد ما الفواتير تتقري","err");return}var d=compute();if(!d.T.n){toast("مفيش فواتير في الفلتر ده","err");return}
  var tb=PCSS+mainTable(d,false)+(qTable(d)?'<h3 class="cwp">ملخص الخصم والإضافة لكل عميل بالأرباع — '+esc(F.year?"سنة "+F.year:"كل السنين")+"</h3>"+qTable(d):"");
  var html=proHtml({emoji:"🧾",title:"ضريبة الخصم والإضافة على العملاء",titleEn:"CUSTOMERS WITHHOLDING TAX",sub:coName(),filters:chips(d),kpis:kpisOf(d),tableHtml:tb,note:"القيم من فواتير المبيعات زي ما هي متسجلة (خصم الأرباح التجارية والصناعية) — "+coName()});
  var nm="ضريبة_الخصم_والإضافة_العملاء_"+(F.year||"كل")+(F.q?"_Q"+F.q:"");
  if(fmt==="excel"){try{igSaveXlsx(html,igSafeFileName?igSafeFileName(nm):nm);toast("تم تجهيز ملف Excel","ok")}catch(e){toast("مقدرتش أعمل ملف Excel: "+(e&&e.message||e),"err")}}else openReportPreview(html,"ضريبة الخصم والإضافة على العملاء")};
function lastDay(y,m){return new Date(+y,m,0).getDate()}
function claimPeriod(){if(!F.year)return"كل الفترات المسجلة";var y=F.year;if(F.q){var q=+F.q,m1=(q-1)*3+1,m3=m1+2;return QN[q-1]+" لسنة "+y+" (من 01/"+String(m1).padStart(2,"0")+"/"+y+" إلى "+lastDay(y,m3)+"/"+String(m3).padStart(2,"0")+"/"+y+")"}return"سنة "+y+" كاملة (من 01/01/"+y+" إلى 31/12/"+y+")"}
function todayDmy(){var d=new Date();return String(d.getDate()).padStart(2,"0")+"/"+String(d.getMonth()+1).padStart(2,"0")+"/"+d.getFullYear()}
window.cwhtClaim=function(ix){if(!DB.inv){toast("استنى لحد ما الفواتير تتقري","err");return}var d=compute(),g=d.groups.find(function(x){return x.c.ix===ix});if(!g){toast("مفيش فواتير للعميل ده في الفلتر","err");return}
  var one={one:1,groups:[g],T:{n:g.n,sub:g.sub,vat:g.vat,wht:g.wht,net:g.net,q:g.q},lo:g.c,hi:g.c},C=cur(),co=coName();
  var P=claimPeriod();var letter='<div class="cw-letter"><div class="cw-lt"><span>التاريخ: <b>'+todayDmy()+'</b></span></div>السادة / <b>'+esc(g.c.name)+"</b>"+(g.c.code?" (كود "+esc(g.c.code)+")":"")+(g.c.tax?" — بطاقة ضريبية رقم "+esc(g.c.tax):"")+'<br><span class="cw-subj">الموضوع: طلب إشعارات الخصم والإضافة (نموذج 41 ض) عن '+esc(P)+"</span><br>تحية طيبة وبعد،<br>نرجو من سيادتكم التكرم بموافاتنا بإشعارات الخصم والإضافة (نموذج 41 ض) عن المبالغ التي تم خصمها من فواتيرنا الموضحة بالبيان التالي عن "+esc(P)+"، وعددها "+g.n+" فاتورة بإجمالي خصم <b>"+money(g.wht)+" "+esc(C)+"</b>، وذلك حتى يتسنى لنا خصمها من الإقرارات الضريبية.<br>وتفضلوا بقبول فائق الاحترام والتقدير،</div>";
  var sv=F.q;var tb=PCSS+letter+mainTable(one,false)+(F.q?"":'<h3 class="cwp">الخصم والإضافة بالأرباع — '+esc(F.year?"سنة "+F.year:"كل السنين")+"</h3>"+qTable(one))+'<div class="cw-sign"><span>'+(function(){try{var st=window.coStampCur&&window.coStampCur();return st?'<img src="'+esc(st)+'" alt="" style="display:block;margin:0 auto 4px;max-height:70px;max-width:140px;object-fit:contain">':""}catch(e){return""}})()+esc(co&&co!=="اسم الشركة"?co:"الشركة")+'</span><span>المدير المالي</span></div>';
  var html=proHtml({emoji:"🧾",title:"كشف مطالبة بضريبة الخصم والإضافة",titleEn:"WITHHOLDING TAX CLAIM",sub:co,filters:["العميل: "+(g.c.code?g.c.code+" — ":"")+g.c.name,"الفترة: "+P,"تاريخ الكشف: "+todayDmy()],kpis:[{lbl:"عدد الفواتير",val:String(g.n),color:"#0f2a52"},{lbl:"القيمة قبل الضرائب",val:money(g.sub)+" "+C,color:"#1f7a4c"},{lbl:"المطلوب (خصم وإضافة)",val:money(g.wht)+" "+C,color:"#d4a017"}],tableHtml:tb,note:co});
  openReportPreview(html,"مطالبة "+g.c.name)};
window.__cwhtCompute=compute;
try{var css=document.createElement("style");css.id="cwht-css";css.textContent=
".cwht .cw-sub{color:var(--text-dim,#64748b);font-size:12px;margin-top:4px}.cwht .cw-f{margin-bottom:12px}.cwht .cw-grid{grid-template-columns:repeat(6,minmax(0,1fr))}.cwht .cw-rst .btn{width:100%}"+
".cwht .cw-chips{display:flex;flex-wrap:wrap;gap:6px;margin:2px 0 10px}.cwht .cw-chips .fchip{display:inline-block;background:#fffaf0;border:1px solid #f0d58a;border-radius:999px;padding:3px 11px;font-size:12px;font-weight:700;color:#7c5a10;line-height:1.5}"+
".cwht .cw-kpis{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px;margin-bottom:12px}.cwht .cw-kpis .k{background:#fff;border:1px solid #e5e7eb;border-right:4px solid #0f2a52;border-radius:10px;padding:9px 12px;display:flex;flex-direction:column;gap:3px;box-shadow:0 1px 2px rgba(15,42,82,.05)}.cwht .cw-kpis .k span{font-size:12px;color:#64748b;font-weight:700}.cwht .cw-kpis .k b{font-size:18px;color:#0f2a52;font-weight:900;direction:ltr;text-align:right;font-variant-numeric:tabular-nums}.cwht .cw-kpis .k b em{font-style:normal;font-size:11px;color:#64748b;font-weight:700}.cwht .cw-kpis .k.gold{border-right-color:#f0c14b;background:linear-gradient(135deg,#fffaf0,#fff)}.cwht .cw-kpis .k.gold b{color:#b45309}"+
".cwht .cw-wrap{overflow-x:auto;-webkit-overflow-scrolling:touch;border-radius:10px;border:1px solid #e5e7eb;background:#fff;margin-bottom:12px}"+
".cwht table.cw-t,.cwht table.cw-q{width:100%;border-collapse:separate;border-spacing:0;font-size:13px}.cwht table.cw-t th,.cwht table.cw-q th{background:#0f2a52;color:#f5c453;font-weight:800;padding:9px 8px;text-align:center;white-space:nowrap;position:static;font-size:12.5px}.cwht table.cw-q th small{display:block;color:#cbd5e1;font-size:10.5px;font-weight:700}"+
".cwht table.cw-t td,.cwht table.cw-q td{padding:7px 8px;border-bottom:1px solid #eef2f7;text-align:center;white-space:nowrap;font-weight:700;color:#111827}.cwht table td.n{direction:ltr;font-variant-numeric:tabular-nums}.cwht table td.wh{color:#b45309;font-weight:900}.cwht table td.pc{color:#64748b;font-size:12px}.cwht table td.no{font-weight:900;color:#0f2a52}.cwht table tbody tr:not(.grp):not(.sub):hover td{background:#fffbeb}"+
".cwht tr.grp td{background:#f8fafc;border-top:2px solid #f0c14b;border-bottom:1px solid #e2e8f0;text-align:right;padding:8px 10px}.cwht tr.grp .gh{display:flex;gap:10px;align-items:center;flex-wrap:nowrap;white-space:nowrap}.cwht tr.grp .cd{background:#0f2a52;color:#f5c453;border-radius:6px;padding:1px 8px;font-weight:900;font-size:12px}.cwht tr.grp .nm{font-size:14px;color:#0f2a52}.cwht tr.grp .tx{font-size:12px;color:#64748b}.cwht tr.grp .ct{font-size:12px;color:#7c5a10;background:#fef3c7;border-radius:999px;padding:1px 9px}.cwht tr.grp .cw-claim{padding:3px 10px;font-size:12px}"+
"html body #app #content:not(#_#_#_#_#_#_#_#_#_#_#_) .cwht table.cw-t tr.grp td{padding:6px 10px!important;height:auto!important;line-height:1.4!important}html body #app #content:not(#_#_#_#_#_#_#_#_#_#_#_) .cwht table.cw-t tr.sub td,html body #app #content:not(#_#_#_#_#_#_#_#_#_#_#_) .cwht table.cw-q td,html body #app #content:not(#_#_#_#_#_#_#_#_#_#_#_) .cwht table.cw-t tfoot td{padding:7px 8px!important;height:auto!important}html body #app #content:not(#_#_#_#_#_#_#_#_#_#_#_) .cwht tr.grp .cw-claim{height:auto!important;min-height:0!important;padding:3px 10px!important;line-height:1.5!important}"+".cwht tr.sub td{background:#fef3c7;color:#78350f;font-weight:900;border-bottom:1px solid #f0d58a}.cwht tr.sub td.lb,.cwht td.lb{text-align:right}.cwht tr.sub td.wh{color:#92400e}.cwht tfoot tr.gt td{background:#0f2a52;color:#f5c453;font-weight:900;padding:9px 8px;white-space:nowrap}.cwht tfoot tr.gt td.wh{color:#f5c453}.cwht td.empty-r{padding:26px;color:#8a94a6;white-space:normal}.cwht td.z{color:#94a3b8}.cwht tr.ret td{color:#b91c1c}.cwht .tag{background:#fee2e2;color:#b91c1c;border-radius:6px;padding:0 5px;font-size:10px}"+
".cwht .eno{display:inline-block;margin-inline-start:4px;color:#64748b;font-size:10.5px;font-weight:700;background:#f1f5f9;border-radius:6px;padding:0 5px}.cwht .tag.un{background:#fef3c7;color:#92400e}.cwht .cw-load{padding:22px;text-align:center;color:#64748b;font-weight:700}.cwht .cw-load.err{color:#b91c1c}.cwht .cw-h3{font-size:15px;color:#0f2a52;margin:6px 0 8px;font-weight:900}.cwht .cw-note{margin-top:2px}"+
"@media(max-width:900px){.cwht .cw-grid{grid-template-columns:repeat(2,minmax(0,1fr))}.cwht .cw-kpis{grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}.cwht .cw-kpis .k b{font-size:15px}.cwht table.cw-t{min-width:980px}.cwht table.cw-q{min-width:760px}.cwht .page-head{flex-wrap:wrap;gap:8px}}";
document.head.appendChild(css)}catch(e){}
})();
