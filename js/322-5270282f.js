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
  return'<div class="trade-report cwht" dir="rtl"><div class="cw-top"><div class="cw-ttl"><span class="cw-ico">🧾</span><div><h2>ضريبة الخصم والإضافة على العملاء</h2><div class="cw-sub">الفواتير اللي العميل خصم منها ضريبة الخصم والإضافة، عشان تطالبه بإشعارات الخصم (نموذج 41 ض). التقرير للقراءة بس.</div></div></div>'+
  '<div class="cw-acts"><button type="button" class="cw-btn ghost" onclick="cwhtExport(\'pdf\')">🖨 عرض / PDF</button><button type="button" class="cw-btn" onclick="cwhtExport(\'excel\')">⬇ Excel</button></div></div>'+
  '<div class="cw-fbox"><div class="cw-grid">'+
  '<div class="cw-fld"><label>من عميل</label><select class="inp" id="cwFrom" onchange="cwhtSet(\'from\',this.value)">'+opt(F.from)+"</select></div>"+
  '<div class="cw-fld"><label>إلى عميل</label><select class="inp" id="cwTo" onchange="cwhtSet(\'to\',this.value)">'+opt(F.to)+"</select></div>"+
  '<div class="cw-fld"><label>السنة</label><select class="inp" id="cwYear" onchange="cwhtSet(\'year\',this.value)"><option value="">كل السنين</option>'+ys.map(function(y){return'<option value="'+y+'"'+(String(y)===F.year?" selected":"")+">"+y+"</option>"}).join("")+"</select></div>"+
  '<div class="cw-fld"><label>الربع</label><select class="inp" id="cwQ" onchange="cwhtSet(\'q\',this.value)"><option value="">السنة كلها</option>'+QN.map(function(q,i){return'<option value="'+(i+1)+'"'+(F.q===String(i+1)?" selected":"")+">"+q+" ("+QM[i]+")</option>"}).join("")+"</select></div>"+
  '<div class="cw-fld"><label>الفواتير</label><select class="inp" id="cwOnly" onchange="cwhtSet(\'only\',this.value)"><option value="wht"'+(F.only!=="all"?" selected":"")+'>عليها خصم وإضافة</option><option value="all"'+(F.only==="all"?" selected":"")+">كل الفواتير</option></select></div>"+
  '<div class="cw-fld cw-rst"><label>&nbsp;</label><button type="button" class="cw-btn ghost" onclick="cwhtReset()">↺ مسح الفلتر</button></div>'+
  '</div></div><div id="cwhtResults"></div></div>'};
function scrRow(r,i){return'<tr'+(r.ret?' class="ret"':"")+'><td class="c0">'+(i+1)+'</td><td class="no">'+esc(r.no||"—")+(r.ret?' <small class="tag">مرتجع</small>':"")+(r.unp?' <small class="tag un">مش مترحّلة</small>':"")+(r.eno?' <small class="eno">قيد '+esc(r.eno)+"</small>":"")+"</td><td>"+dmy(r.date)+"</td><td>"+QN[r.q-1].replace("الربع ","")+"</td><td>"+esc(r.so||"—")+'</td><td class="n">'+money(r.sub)+'</td><td class="n">'+money(r.vat)+'</td><td class="n pc">'+(r.sub?r.pct.toFixed(2)+"%":"—")+'</td><td class="n wh">'+money(r.wht)+'</td><td class="n">'+money(r.net)+"</td></tr>"}
function pctOf(o){return o.sub?(o.wht/o.sub*100).toFixed(2)+"%":"—"}
function custCard(g,C){var c=g.c;
  var t='<table class="cw-t2"><thead><tr><th>م</th><th>رقم الفاتورة</th><th>التاريخ</th><th>الربع</th><th>أمر البيع</th><th>القيمة قبل الضرائب</th><th>ضريبة القيمة المضافة</th><th>النسبة</th><th>قيمة الخصم والإضافة</th><th>صافي الفاتورة</th></tr></thead><tbody>'+
    g.rows.map(scrRow).join("")+'</tbody><tfoot><tr><td colspan="5" class="lb">إجمالي '+esc(c.name)+" ("+g.n+" فاتورة)</td><td class=\"n\">"+money(g.sub)+'</td><td class="n">'+money(g.vat)+'</td><td class="n pc">'+pctOf(g)+'</td><td class="n wh">'+money(g.wht)+'</td><td class="n">'+money(g.net)+"</td></tr></tfoot></table>";
  return'<section class="cw-cust"><div class="cw-ch"><div class="cw-cid"><span class="cw-code">'+esc(c.code||"—")+'</span><div class="cw-nmw"><b class="cw-nm">'+esc(c.name)+'</b><small>'+(c.tax?"بطاقة ضريبية: "+esc(c.tax)+" · ":"")+g.n+" فاتورة</small></div></div>"+
    '<div class="cw-cst"><div class="cw-st"><span>قبل الضرائب</span><b>'+money(g.sub)+'</b></div><div class="cw-st g"><span>الخصم والإضافة المطلوب</span><b>'+money(g.wht)+" <em>"+esc(C)+'</em></b></div>'+
    '<button type="button" class="cw-claim" onclick="cwhtClaim('+c.ix+')" title="اطبع كشف مطالبة للعميل ده لوحده">🖨 كشف مطالبة</button></div></div>'+
    '<div class="cw-wrap" data-igmx-off="1">'+t+"</div></section>"}
function scrQ(d){if(F.q||!d.groups.length)return"";
  var b=d.groups.map(function(g){return'<tr><td class="lb"><span class="cw-code sm">'+esc(g.c.code||"—")+"</span> "+esc(g.c.name)+"</td>"+g.q.map(function(v){return'<td class="n'+(v?" wh":" z")+'">'+(v?money(v):"—")+"</td>"}).join("")+'<td class="n tt">'+money(g.wht)+"</td></tr>"}).join("");
  return'<section class="cw-cust cw-qsec"><div class="cw-ch cw-ch2"><div class="cw-cid"><span class="cw-ico2">📊</span><div class="cw-nmw"><b class="cw-nm">ملخص الخصم والإضافة بالأرباع</b><small>'+esc(F.year?"سنة "+F.year:"كل السنين")+"</small></div></div></div>"+
    '<div class="cw-wrap" data-igmx-off="1"><table class="cw-t2 cw-q2"><thead><tr><th>العميل</th>'+QN.map(function(q,i){return"<th>"+q+"<small>"+QM[i]+"</small></th>"}).join("")+"<th>الإجمالي</th></tr></thead><tbody>"+b+'</tbody><tfoot><tr><td class="lb">الإجمالي العام</td>'+d.T.q.map(function(v){return'<td class="n">'+(v?money(v):"—")+"</td>"}).join("")+'<td class="n wh">'+money(d.T.wht)+"</td></tr></tfoot></table></div></section>"}
window.renderCustWht=function(){var el=document.getElementById("cwhtResults");if(!el)return;
  if(!DB.inv){if(DB.err){el.innerHTML='<div class="cw-load err">مقدرتش أقرا فواتير المبيعات: '+esc(DB.err)+' <button type="button" class="cw-btn" onclick="cwhtReload()">↻ حاول تاني</button></div>';return}
    el.innerHTML='<div class="cw-load">⏳ بقرا فواتير المبيعات…</div>';ensureDb();return}
  if(!DB.busy&&Date.now()-DB.at>60000)ensureDb(true);
  var d=compute(),C=cur(),ch=chips(d);
  var h='<div class="cw-chips"><span class="cw-chip"><i>👥</i>'+esc(ch[0])+'</span><span class="cw-chip"><i>📅</i>'+esc(ch[1])+'</span><span class="cw-chip lt"><i>🧾</i>'+esc(ch[2])+"</span></div>";
  h+='<div class="cw-hero"><div class="cw-hm"><span>إجمالي الخصم والإضافة المطلوب من العملاء</span><b>'+money(d.T.wht)+" <em>"+esc(C)+"</em></b><small>"+esc(periodTxt())+" · متوسط النسبة <bdi dir=\"ltr\">"+pctOf(d.T)+"</bdi></small></div>"+
    '<div class="cw-hg"><div><span>العملاء</span><b>'+d.groups.length+'</b></div><div><span>الفواتير</span><b>'+d.T.n+'</b></div><div><span>القيمة قبل الضرائب</span><b>'+money(d.T.sub)+'</b></div><div><span>صافي الفواتير</span><b>'+money(d.T.net)+"</b></div></div></div>";
  if(!d.groups.length)h+='<div class="cw-empty">مفيش فواتير عليها خصم وإضافة في الفترة والعملاء دول</div>';
  else{h+='<div class="cw-sech"><h3>تفاصيل الفواتير لكل عميل</h3><span>'+d.groups.length+" عميل · "+d.T.n+" فاتورة</span></div>";
    h+=d.groups.map(function(g){return custCard(g,C)}).join("");
    h+='<div class="cw-grand"><div class="cw-gh"><b>الإجمالي العام</b><span>'+d.groups.length+" عميل · "+d.T.n+' فاتورة</span></div><div class="cw-gg">'+
      '<div><span>القيمة قبل الضرائب</span><b>'+money(d.T.sub)+'</b></div><div><span>ضريبة القيمة المضافة</span><b>'+money(d.T.vat)+'</b></div><div class="g"><span>إجمالي الخصم والإضافة</span><b>'+money(d.T.wht)+" <em>"+esc(C)+'</em></b></div><div><span>صافي الفواتير</span><b>'+money(d.T.net)+"</b></div></div></div>";
    h+=scrQ(d)}
  h+='<div class="cw-note">القيم دي من فواتير المبيعات زي ما هي متسجلة (قيد المبيعات لكل فاتورة، وبنود البوليصة للفواتير الجديدة). التقرير مش بيحسب أي نسبة من عنده. اضغط «🖨 كشف مطالبة» عند أي عميل عشان تطبع له كشف لوحده.</div>';
  el.innerHTML=h};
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
/* ---------- كشف المطالبة: تصميم مستقل (A4 طولي) + نسخة مسطّحة لمولّد الـ PDF النصي ---------- */
var FONT_CSS=null;
function fontCss(){if(FONT_CSS!==null)return FONT_CSS;var out=[];
  try{Array.prototype.forEach.call(document.styleSheets,function(sh){var rs;try{rs=sh.cssRules}catch(e){return}if(!rs)return;Array.prototype.forEach.call(rs,function(r){if(r.type===5&&/CairoEmb/.test(r.style&&r.style.getPropertyValue("font-family")||r.cssText.slice(0,120)))out.push(r.cssText)})})}catch(e){}
  FONT_CSS=out.join("\n");return FONT_CSS}
function stampOf(){try{return window.coStampCur&&window.coStampCur()||""}catch(e){return""}}
function nowTxt(){var d=new Date();return todayDmy()+" "+String(d.getHours()).padStart(2,"0")+":"+String(d.getMinutes()).padStart(2,"0")}
function qRowsOf(g){var q=[0,1,2,3].map(function(i){return{n:0,sub:0,wht:0,i:i}});g.rows.forEach(function(r){var x=q[(r.q||1)-1];if(!x)return;x.n++;x.sub=r2(x.sub+r.sub);x.wht=r2(x.wht+r.wht)});return q}
function claimRow(r,i){return'<tr'+(r.ret?' class="ret"':"")+'><td class="m">'+(i+1)+'</td><td class="no">'+esc(r.no||"—")+(r.ret?' <small class="tag">مرتجع</small>':"")+"</td><td>"+dmy(r.date)+"</td><td>"+esc(r.so||"—")+'</td><td class="n">'+money(r.sub)+'</td><td class="n">'+money(r.vat)+'</td><td class="n pc">'+(r.sub?r.pct.toFixed(2)+"%":"—")+'</td><td class="n wh">'+money(r.wht)+'</td><td class="n">'+money(r.net)+"</td></tr>"}
var CL_HEAD='<thead><tr><th>م</th><th>رقم الفاتورة</th><th>التاريخ</th><th>أمر البيع</th><th>القيمة قبل الضرائب</th><th>ضريبة القيمة المضافة</th><th>النسبة</th><th>الخصم والإضافة</th><th>صافي الفاتورة</th></tr></thead>';
function claimFoot(g){return'<tfoot><tr><td colspan="4" class="lb">الإجمالي ('+g.n+' فاتورة)</td><td class="n">'+money(g.sub)+'</td><td class="n">'+money(g.vat)+'</td><td class="n pc">'+pctOf(g)+'</td><td class="n wh">'+money(g.wht)+'</td><td class="n">'+money(g.net)+"</td></tr></tfoot>"}
var CLAIM_CSS="*{box-sizing:border-box}html,body{margin:0}body{font-family:Cairo,CairoEmb,'Segoe UI',Tahoma,Arial,sans-serif;color:#1f2937;background:#e9edf3;-webkit-print-color-adjust:exact;print-color-adjust:exact}"+
".doc{width:210mm;max-width:100%;margin:14px auto;background:#fff;box-shadow:0 4px 18px rgba(15,42,82,.12);padding:12mm 12mm 10mm;position:relative}"+
".hd{display:flex;align-items:center;justify-content:space-between;gap:14px;padding-bottom:10px;border-bottom:3px solid #0f2a52;position:relative}.hd:after{content:'';position:absolute;left:0;right:0;bottom:-7px;height:2px;background:#d4a017}"+
".hd .co{display:flex;align-items:center;gap:12px;min-width:0}.hd .lg{width:58px;height:58px;object-fit:contain;flex:none}.hd .cn{font-size:19px;font-weight:900;color:#0f2a52;line-height:1.3}.hd .cs{font-size:11.5px;color:#64748b;font-weight:700}"+
".hd .tt{text-align:left;flex:none}.hd .tt h1{margin:0;font-size:20px;font-weight:900;color:#0f2a52;line-height:1.3;text-align:right}.hd .tt .en{display:block;font-size:10px;letter-spacing:2.5px;color:#b8860b;font-weight:800;text-align:right}"+
".to{margin-top:18px;border:1px solid #e5d3a1;border-radius:12px;background:linear-gradient(135deg,#fffaf0,#fff);overflow:hidden}.to .tn{padding:12px 16px 10px;display:flex;align-items:baseline;gap:10px;flex-wrap:wrap}.to .tl{font-size:14px;color:#7c5a10;font-weight:800}.to .nm{font-size:27px;font-weight:900;color:#0f2a52;line-height:1.25}"+
".to .mt{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));border-top:1px solid #efe2bd}.to .mt div{padding:8px 14px;border-left:1px solid #efe2bd}.to .mt div:last-child{border-left:0}.to .mt span{display:block;font-size:10.5px;color:#8a6d2a;font-weight:800}.to .mt b{display:block;font-size:13.5px;color:#0f2a52;font-weight:900;margin-top:1px}"+
".sj{margin:14px 0 8px;padding:9px 14px;background:#0f2a52;color:#fff;border-radius:9px;font-size:14px;font-weight:800;border-right:6px solid #d4a017}.sj b{color:#f5c453}"+
".lt{font-size:13.5px;line-height:2;color:#1f2937;font-weight:600;margin:4px 2px 12px}.lt b{color:#0f2a52;font-weight:900}"+
".kp{display:grid;grid-template-columns:1fr 1.25fr 1.25fr 1.6fr;gap:10px;margin:6px 0 14px}.kp .k{border:1px solid #e5e7eb;border-radius:10px;padding:9px 12px;border-top:4px solid #0f2a52;background:#fff}.kp .k .kl{display:block;font-size:11px;color:#64748b;font-weight:800}.kp .k .kv{display:block;font-size:17px;font-weight:900;color:#0f2a52;direction:ltr;text-align:right;font-variant-numeric:tabular-nums;margin-top:2px}.kp .k .kv em{font-style:normal;font-size:11px;color:#64748b}"+
".kp .k.g{background:#0f2a52;border-color:#0f2a52;border-top-color:#d4a017}.kp .k.g .kl{color:#e2c87a}.kp .k.g .kv{color:#f5c453;font-size:20px}.kp .k.g .kv em{color:#cbd5e1}"+
".st{display:flex;align-items:center;gap:8px;margin:4px 0 6px;font-size:14px;font-weight:900;color:#0f2a52}.st:before{content:'';width:5px;height:17px;background:#d4a017;border-radius:3px}"+
".tw{overflow-x:auto;-webkit-overflow-scrolling:touch}table{width:100%;border-collapse:separate;border-spacing:0;font-size:11px}thead th{background:#0f2a52;color:#f5c453;font-weight:800;padding:7px 5px;text-align:center;white-space:nowrap;font-size:10.5px}thead th:first-child{border-radius:0 8px 0 0}thead th:last-child{border-radius:8px 0 0 0}"+
"tbody td{padding:6px 5px;text-align:center;border-bottom:1px solid #eef2f7;white-space:nowrap;font-weight:700;color:#111827}tbody tr:nth-child(even) td{background:#f8fafc}td.n{direction:ltr;font-variant-numeric:tabular-nums}td.no{color:#0f2a52;font-weight:900}td.m{color:#94a3b8}td.pc{color:#64748b;font-size:10px}td.wh{color:#b45309!important;font-weight:900}"+
"tfoot td{background:#fef3c7;color:#78350f;font-weight:900;padding:8px 5px;text-align:center;border-top:2px solid #d4a017;white-space:nowrap;font-size:11.5px}tfoot td.lb{text-align:right;padding-right:10px}tfoot td.wh{background:#0f2a52;color:#f5c453!important;font-size:12.5px}"+
"tr.ret td{color:#b91c1c}.tag{background:#fee2e2;color:#b91c1c;border-radius:6px;padding:0 5px;font-size:9px}"+
".qs{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px;margin:4px 0 12px}.qs .q{border:1px solid #e5e7eb;border-radius:9px;padding:7px 10px;background:#fff}.qs .q.z{opacity:.55}.qs .q span{display:block;font-size:11px;font-weight:900;color:#0f2a52}.qs .q small{display:block;font-size:9.5px;color:#94a3b8;font-weight:700}.qs .q b{display:block;direction:ltr;text-align:right;font-size:14px;color:#b45309;font-weight:900;margin-top:3px}.qs .q i{display:block;font-style:normal;font-size:9.5px;color:#64748b;font-weight:700}"+
".cl{font-size:13.5px;font-weight:700;margin:16px 2px 0;color:#1f2937}"+
".sg{display:flex;justify-content:space-between;gap:30px;margin-top:22px;page-break-inside:avoid;break-inside:avoid}.sg>div{flex:0 0 42%;text-align:center;font-size:12.5px;font-weight:800;color:#0f2a52}.sg .ln{border-top:1.5px dashed #94a3b8;margin-top:6px;padding-top:5px}.sg .sp{height:78px;display:flex;align-items:flex-end;justify-content:center}.sg img{max-height:76px;max-width:150px;object-fit:contain}"+
".ft{margin-top:18px;padding-top:6px;border-top:1px solid #e5e7eb;display:flex;justify-content:space-between;font-size:9.5px;color:#94a3b8;font-weight:700}"+
"@media screen and (max-width:760px){.doc{margin:0;padding:14px 12px;box-shadow:none;width:100%}.hd{flex-wrap:wrap}.hd .tt{width:100%}.to .nm{font-size:23px}.to .mt{grid-template-columns:repeat(2,minmax(0,1fr))}.to .mt div:nth-child(2){border-left:0}.to .mt div:nth-child(-n+2){border-bottom:1px solid #efe2bd}.kp{grid-template-columns:repeat(2,minmax(0,1fr))}.qs{grid-template-columns:repeat(2,minmax(0,1fr))}table{min-width:720px}.sg>div{flex:0 0 46%}}"+
"@page{size:A4 portrait;margin:9mm}@media print{body{background:#fff}.doc{width:auto;margin:0;padding:0;box-shadow:none}.tw{overflow:visible}thead{display:table-header-group}tfoot{display:table-row-group}tr{page-break-inside:avoid;break-inside:avoid}.kp,.to,.qs{page-break-inside:avoid;break-inside:avoid}}";
function claimDocs(g){var C=cur(),co=coName(),P=claimPeriod(),dt=todayDmy(),logo=logoOf(),stamp=stampOf();
  var coNm=co&&co!=="اسم الشركة"?co:"الشركة",nm=g.c.name,code=g.c.code||"—",tax=g.c.tax||"—";
  var subj="طلب إشعارات الخصم والإضافة (نموذج 41 ض) عن "+P;
  var body="نرجو من سيادتكم التكرم بموافاتنا بإشعارات الخصم والإضافة (نموذج 41 ض) عن المبالغ التي تم خصمها من فواتيرنا الموضحة بالبيان التالي، وعددها "+g.n+" فاتورة بإجمالي خصم "+money(g.wht)+" "+C+"، وذلك حتى يتسنى لنا خصمها من الإقرارات الضريبية.";
  var qs=qRowsOf(g),showQ=!F.q;
  var rows=g.rows.map(claimRow).join("");
  /* نسخة العرض والطباعة */
  var h='<!DOCTYPE html><html lang="ar" dir="rtl"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>'+esc("كشف مطالبة "+nm)+"</title><style>"+fontCss()+"\n"+CLAIM_CSS+'</style></head><body><div class="doc">'+
    '<div class="hd"><div class="co">'+(logo?'<img class="lg" src="'+esc(logo)+'" alt="">':"")+'<div><div class="cn">'+esc(coNm)+'</div><div class="cs">الإدارة المالية</div></div></div><div class="tt"><h1>كشف مطالبة بضريبة الخصم والإضافة</h1><span class="en">WITHHOLDING TAX CLAIM</span></div></div>'+
    '<div class="to"><div class="tn"><span class="tl">السادة /</span><span class="nm">'+esc(nm)+"</span></div>"+
    '<div class="mt"><div><span>كود العميل</span><b>'+esc(code)+'</b></div><div><span>البطاقة الضريبية</span><b>'+esc(tax)+'</b></div><div><span>الفترة</span><b>'+esc(F.year?(F.q?QN[+F.q-1]+" "+F.year:"سنة "+F.year):"كل الفترات")+'</b></div><div><span>تاريخ الكشف</span><b>'+dt+"</b></div></div></div>"+
    '<div class="sj">الموضوع: <b>'+esc(subj)+"</b></div>"+
    '<div class="lt">تحية طيبة وبعد،<br>'+esc(body).replace(esc(money(g.wht)+" "+C),"<b>"+esc(money(g.wht)+" "+C)+"</b>")+"</div>"+
    '<div class="kp"><div class="k"><span class="kl">عدد الفواتير</span><span class="kv">'+g.n+'</span></div><div class="k"><span class="kl">القيمة قبل الضرائب</span><span class="kv">'+money(g.sub)+" <em>"+esc(C)+'</em></span></div><div class="k"><span class="kl">ضريبة القيمة المضافة</span><span class="kv">'+money(g.vat)+" <em>"+esc(C)+'</em></span></div><div class="k g"><span class="kl">المطلوب: إشعارات خصم بقيمة</span><span class="kv">'+money(g.wht)+" <em>"+esc(C)+"</em></span></div></div>"+
    '<div class="st">بيان الفواتير</div><div class="tw"><table>'+CL_HEAD+"<tbody>"+rows+"</tbody>"+claimFoot(g)+"</table></div>"+
    (showQ?'<div class="st" style="margin-top:14px">الخصم والإضافة بالأرباع — '+esc(F.year?"سنة "+F.year:"كل السنين")+'</div><div class="qs">'+qs.map(function(x){return'<div class="q'+(x.n?"":" z")+'"><span>'+QN[x.i]+"</span><small>"+QM[x.i]+"</small><b>"+(x.n?money(x.wht):"—")+"</b><i>"+(x.n?x.n+" فاتورة · قبل الضرائب "+money(x.sub):"مفيش فواتير")+"</i></div>"}).join("")+"</div>":"")+
    '<div class="cl">وتفضلوا بقبول فائق الاحترام والتقدير،</div>'+
    '<div class="sg"><div><div class="sp">'+(stamp?'<img src="'+esc(stamp)+'" alt="">':"")+'</div><div class="ln">'+esc(coNm)+'</div></div><div><div class="sp"></div><div class="ln">المدير المالي</div></div></div>'+
    '<div class="ft"><span>'+esc(coNm)+"</span><span>تاريخ الطباعة: "+nowTxt()+"</span></div></div></body></html>";
  /* نسخة مسطّحة لمولّد الـ PDF النصي (نفس الأرقام والترتيب) */
  var info="السادة / "+nm+" · كود العميل: "+code+(g.c.tax?" · البطاقة الضريبية: "+tax:"")+" · الفترة: "+(F.year?(F.q?QN[+F.q-1]+" "+F.year:"سنة "+F.year):"كل الفترات")+" · تاريخ الكشف: "+dt;
  var kp=function(l,v,c){return'<div class="kpi" style="border-right:3px solid '+c+'"><span class="lbl">'+esc(l)+'</span><span class="val">'+esc(v)+"</span></div>"};
  var fl='<!DOCTYPE html><html lang="ar" dir="rtl"><head><meta charset="UTF-8"><title>'+esc("كشف مطالبة "+nm)+"</title><style>"+fontCss()+"\nbody{font-family:Cairo,CairoEmb,Tahoma,Arial,sans-serif}td.wh{color:#b45309;font-weight:900}td.n{font-weight:700}td.no{font-weight:900}tr.ret td{color:#b91c1c}</style></head>"+
    '<body data-pdf-portrait="1" data-report-title="كشف مطالبة بضريبة الخصم والإضافة — '+esc(nm)+'" data-report-info="'+esc(info)+'" data-signs="'+esc(coNm)+'|المدير المالي" data-report-currency="'+esc(C)+'">'+
    kp("عدد الفواتير",String(g.n),"#0f2a52")+kp("القيمة قبل الضرائب",money(g.sub),"#1f7a4c")+kp("ضريبة القيمة المضافة",money(g.vat),"#64748b")+kp("المطلوب (خصم وإضافة)",money(g.wht),"#d4a017")+
    "<table>"+CL_HEAD+"<tbody>"+g.rows.map(function(r,i){return'<tr'+(r.ret?' class="ret"':"")+"><td>"+(i+1)+'</td><td class="no">'+esc((r.no||"—")+(r.ret?" (مرتجع)":""))+"</td><td>"+dmy(r.date)+"</td><td>"+esc(r.so||"—")+'</td><td class="n">'+money(r.sub)+'</td><td class="n">'+money(r.vat)+"</td><td>"+(r.sub?r.pct.toFixed(2)+"%":"—")+'</td><td class="n wh">'+money(r.wht)+'</td><td class="n">'+money(r.net)+"</td></tr>"}).join("")+"</tbody>"+claimFoot(g)+"</table>"+
    (showQ?"<h3>الخصم والإضافة بالأرباع — "+esc(F.year?"سنة "+F.year:"كل السنين")+"</h3><table><thead><tr><th>الربع</th><th>الشهور</th><th>عدد الفواتير</th><th>القيمة قبل الضرائب</th><th>الخصم والإضافة</th></tr></thead><tbody>"+qs.map(function(x){return"<tr><td>"+QN[x.i]+"</td><td>"+QM[x.i]+"</td><td>"+(x.n||"—")+'</td><td class="n">'+(x.n?money(x.sub):"—")+'</td><td class="n wh">'+(x.n?money(x.wht):"—")+"</td></tr>"}).join("")+'</tbody><tfoot><tr><td colspan="2">الإجمالي</td><td>'+g.n+"</td><td>"+money(g.sub)+"</td><td>"+money(g.wht)+"</td></tr></tfoot></table>":"")+
    "<p>الموضوع: "+esc(subj)+"</p><p>تحية طيبة وبعد، "+esc(body.replace("الموضحة بالبيان التالي","الموضحة بالبيان أعلاه"))+"</p><p>وتفضلوا بقبول فائق الاحترام والتقدير،</p></body></html>";
  return{html:h,flat:fl}}
window.cwhtClaim=function(ix){if(!DB.inv){toast("استنى لحد ما الفواتير تتقري","err");return}var d=compute(),g=d.groups.find(function(x){return x.c.ix===ix});if(!g){toast("مفيش فواتير للعميل ده في الفلتر","err");return}
  var D=claimDocs(g),t="مطالبة "+g.c.name;window.__cwhtClaimLast=D;
  var base="";try{base=typeof igArToLatin==="function"?igArToLatin("مطالبة خصم وإضافة "+g.c.name):""}catch(e){}
  var pb=function(){return claimPdf(g).catch(function(e){console.error("cwht claim pdf",e);return typeof igHtmlStringToVectorPdf==="function"?igHtmlStringToVectorPdf(D.flat):null})};
  openReportPreview(D.html,t,base||undefined,pb)};
/* PDF نصي مخصوص لكشف المطالبة (نفس تصميم الطباعة، خط Cairo مدمج) */
function imgData(src){return new Promise(function(res){if(!src)return res(null);var im=new Image;im.crossOrigin="anonymous";im.onload=function(){try{var mx=360,r=Math.min(1,mx/Math.max(im.width,im.height)),w=Math.max(1,Math.round(im.width*r)),h=Math.max(1,Math.round(im.height*r)),c=document.createElement("canvas");c.width=w;c.height=h;c.getContext("2d").drawImage(im,0,0,w,h);res({d:c.toDataURL("image/png"),w:w,h:h})}catch(e){res(null)}};im.onerror=function(){res(null)};im.src=src;setTimeout(function(){res(null)},4000)})}
async function claimPdf(g){var JS=window.jspdf;if(!JS||!JS.jsPDF||typeof IG_INST_FONT==="undefined"||typeof igArShape!=="function")throw new Error("مولّد PDF غير جاهز");
  try{igDisableJsPdfAr(JS)}catch(e){}
  var doc=new JS.jsPDF({orientation:"p",unit:"mm",format:"a4",compress:true});
  doc.addFileToVFS("CairoR.ttf",IG_INST_FONT.reg);doc.addFont("CairoR.ttf","Cairo","normal");doc.addFileToVFS("CairoB.ttf",IG_INST_FONT.bold);doc.addFont("CairoB.ttf","Cairo","bold");
  var PW=210,PH=297,M=12,R=PW-M,W=PW-2*M,C=cur(),co=coName(),coNm=co&&co!=="اسم الشركة"?co:"الشركة";
  var NV=[15,42,82],GD=[212,160,23],GH=[245,196,83],INK=[17,24,39],MU=[100,116,139],AM=[180,83,9],CR=[254,243,199],BR=[124,90,16];
  var AR=/[\u0600-\u06FF]/;
  function font(b,sz,col){doc.setFont("Cairo",b?"bold":"normal");doc.setFontSize(sz);if(col)doc.setTextColor(col[0],col[1],col[2])}
  function fill(c){doc.setFillColor(c[0],c[1],c[2])}function stroke(c,w){doc.setDrawColor(c[0],c[1],c[2]);doc.setLineWidth(w==null?.2:w)}
  function SP(){return doc.getTextWidth(" ")}
  function runs(str){var ws=String(str==null?"":str).replace(/[^\u0020-\u007E\u00A0\u060C\u061B\u061F\u0621-\u063A\u0640-\u064A\u0660-\u066C\u067E\u0686\u0698\u06A9\u06AF\u06CC\u2013\u2014\u2022\u00B7]/g,"").split(" ").filter(function(w){return w!==""});var out=[],pend=[];
    ws.forEach(function(w){var c=AR.test(w)?"a":/[0-9A-Za-z]/.test(w)?"l":null;if(c===null){if(out.length)out[out.length-1].t+=" "+w;else pend.push(w);return}var last=out[out.length-1];if(last&&last.c===c)last.t+=" "+w;else out.push({c:c,t:(pend.length?pend.join(" ")+" ":"")+w});pend=[]});
    if(!out.length&&pend.length)out.push({c:"l",t:pend.join(" ")});out.forEach(function(r){if(r.c==="a")r.t=igArShape(r.t)});return out}
  function mw(str){var rs=runs(str);if(!rs.length)return 0;return rs.reduce(function(a,r){return a+doc.getTextWidth(r.t)},0)+SP()*(rs.length-1)}
  function tx(str,x,y,al){var rs=runs(str);if(!rs.length)return;var tot=mw(str),left=al==="r"?x-tot:al==="c"?x-tot/2:x,cx=left+tot;
    rs.forEach(function(r){var w=doc.getTextWidth(r.t);cx-=w;if(r.c==="l"&&r.t.indexOf("/")>=0){var gx=cx;for(var ch of r.t){doc.text(ch,gx,y,{align:"left"});gx+=doc.getTextWidth(ch)}}else if(r.c==="a")doc.text(r.t,cx,y,{align:"left",lang:"ar",isInputVisual:false});else doc.text(r.t,cx,y,{align:"left"});cx-=SP()})}
  function fitSz(str,maxW,sz,b,min){font(b,sz);var s=sz;while(mw(str)>maxW&&s>(min||6)){s-=.25;font(b,s)}return s}
  function wrap(str,maxW){var ws=String(str).split(" "),lines=[],cur="";ws.forEach(function(w){var t=cur?cur+" "+w:w;if(cur&&mw(t)>maxW){lines.push(cur);cur=w}else cur=t});if(cur)lines.push(cur);return lines}
  var logo=null,stamp=null;try{logo=await igPdfRoundLogo(logoOf())}catch(e){}try{stamp=await imgData(stampOf())}catch(e){}
  var per=F.year?(F.q?QN[+F.q-1]+" "+F.year:"سنة "+F.year):"كل الفترات";
  var perLong=(function(){if(!F.year)return"كل الفترات المسجلة";var y=F.year;if(F.q){var q=+F.q,m1=(q-1)*3+1,m3=m1+2;return QN[q-1]+" لسنة "+y+" من 01/"+String(m1).padStart(2,"0")+"/"+y+" إلى "+lastDay(y,m3)+"/"+String(m3).padStart(2,"0")+"/"+y}return"سنة "+y+" كاملة من 01/01/"+y+" إلى 31/12/"+y})();
  var y=M;
  /* الهيدر */
  var rx=R;if(logo){try{doc.addImage(logo,"PNG",R-17,y,17,17);stroke(GD,.4);doc.circle(R-8.5,y+8.5,8.6,"S");rx=R-21}catch(e){}}
  font(true,15,NV);tx(coNm,rx,y+8,"r");font(false,9,MU);tx("الإدارة المالية",rx,y+14,"r");
  font(true,15,NV);tx("كشف مطالبة بضريبة الخصم والإضافة",M,y+8,"l");font(true,7,GD);doc.setCharSpace(.8);doc.text("WITHHOLDING TAX CLAIM",M,y+14);doc.setCharSpace(0);
  y+=20;fill(NV);doc.rect(M,y,W,.9,"F");fill(GD);doc.rect(M,y+1.6,W,.45,"F");y+=7;
  /* العميل */
  var bh=31;fill([255,250,240]);stroke([229,211,161],.3);doc.roundedRect(M,y,W,bh,3,3,"FD");
  font(true,10.5,BR);var lb="السادة /",lw=mw(lb);tx(lb,R-5,y+10,"r");var ns=fitSz(g.c.name,W-lw-16,21,true,12);doc.setTextColor(NV[0],NV[1],NV[2]);tx(g.c.name,R-5-lw-3,y+10.5,"r");
  stroke([239,226,189],.3);doc.line(M,y+15.5,R,y+15.5);
  var cells=[["كود العميل",g.c.code||"—"],["البطاقة الضريبية",g.c.tax||"—"],["الفترة",per],["تاريخ الكشف",todayDmy()]],cw=W/4;
  cells.forEach(function(c,i){var xr=R-i*cw;if(i)doc.line(xr,y+15.5,xr,y+bh);font(true,7.5,[138,109,42]);tx(c[0],xr-4,y+21,"r");fitSz(c[1],cw-8,10.5,true,7);doc.setTextColor(NV[0],NV[1],NV[2]);tx(c[1],xr-4,y+27.5,"r")});
  y+=bh+5;
  /* الموضوع */
  var subjL="الموضوع:",subj="طلب إشعارات الخصم والإضافة نموذج 41 ض عن "+perLong;font(true,10);var slw=mw(subjL);var ss=fitSz(subj,W-slw-14,10,true,7);
  fill(NV);doc.roundedRect(M,y,W,10,2,2,"F");fill(GD);doc.rect(R-1.8,y,1.8,10,"F");font(true,ss,[255,255,255]);tx(subjL,R-5,y+6.6,"r");doc.setTextColor(GH[0],GH[1],GH[2]);tx(subj,R-5-mw(subjL)-2,y+6.6,"r");y+=16;
  /* الخطاب */
  var body="نرجو من سيادتكم التكرم بموافاتنا بإشعارات الخصم والإضافة نموذج 41 ض عن المبالغ التي تم خصمها من فواتيرنا الموضحة بالبيان التالي، وعددها "+g.n+" فاتورة بإجمالي خصم "+money(g.wht)+" "+C+"، وذلك حتى يتسنى لنا خصمها من الإقرارات الضريبية.";
  font(false,10.5,INK);tx("تحية طيبة وبعد،",R-1,y,"r");y+=6.3;wrap(body,W-2).forEach(function(l){tx(l,R-1,y,"r");y+=6.3});y+=1.5;
  /* الكروت */
  var ks=[["عدد الفواتير",String(g.n),1],["القيمة قبل الضرائب",money(g.sub)+" "+C,1.3],["ضريبة القيمة المضافة",money(g.vat)+" "+C,1.3],["المطلوب: إشعارات خصم بقيمة",money(g.wht)+" "+C,1.6]],tw=ks.reduce(function(a,k){return a+k[2]},0),gap=3,kx=R,kh=16;
  ks.forEach(function(k,i){var w=(W-gap*3)*k[2]/tw,x0=kx-w,last=i===3;if(last){fill(NV);doc.roundedRect(x0,y,w,kh,2,2,"F");fill(GD);doc.rect(x0,y,w,1.2,"F")}else{fill([255,255,255]);stroke([229,231,235],.3);doc.roundedRect(x0,y,w,kh,2,2,"FD");fill(NV);doc.rect(x0,y,w,1.2,"F")}
    font(true,7.5,last?[226,200,122]:MU);tx(k[0],kx-3.5,y+6.2,"r");fitSz(k[1],w-7,last?14:12,true,8);doc.setTextColor.apply(doc,last?GH:NV);tx(k[1],kx-3.5,y+13,"r");kx=x0-gap});
  y+=kh+7;
  /* الجدول */
  var BOT=PH-16;
  function secT(t){fill(GD);doc.roundedRect(R-1.4,y-4,1.4,5,.6,.6,"F");font(true,11.5,NV);tx(t,R-3.5,y,"r");y+=4}
  var cols=[["م",8],["رقم الفاتورة",18],["التاريخ",20],["أمر البيع",16],["القيمة قبل الضرائب",27],["ضريبة القيمة المضافة",26],["النسبة",13],["الخصم والإضافة",25],["صافي الفاتورة",27]],cs=cols.reduce(function(a,c){return a+c[1]},0);cols.forEach(function(c){c[1]=c[1]*W/cs});
  function thead(){fill(NV);doc.rect(M,y,W,8,"F");font(true,7.6,GH);var x=R;cols.forEach(function(c){tx(c[0],x-c[1]/2,y+5.3,"c");x-=c[1]});y+=8}
  function newPage(){doc.addPage();y=M;font(true,10,NV);tx("كشف مطالبة بضريبة الخصم والإضافة — "+g.c.name+" — تابع",R,y+4,"r");fill(GD);doc.rect(M,y+6.5,W,.4,"F");y+=11}
  secT("بيان الفواتير");y+=1;thead();
  g.rows.forEach(function(r,i){if(y+7>BOT){newPage();thead()}if(i%2){fill([248,250,252]);doc.rect(M,y,W,7,"F")}stroke([238,242,247],.2);doc.line(M,y+7,R,y+7);
    var v=[String(i+1),(r.no||"—")+(r.ret?" مرتجع":""),dmy(r.date),r.so||"—",money(r.sub),money(r.vat),r.sub?r.pct.toFixed(2)+"%":"—",money(r.wht),money(r.net)],x=R;
    cols.forEach(function(c,k){var col=r.ret?[185,28,28]:k===0?[148,163,184]:k===6?MU:k===7?AM:k===1?NV:INK;fitSz(v[k],c[1]-2,8.2,k!==0&&k!==6,6);doc.setTextColor(col[0],col[1],col[2]);tx(v[k],x-c[1]/2,y+4.8,"c");x-=c[1]});y+=7});
  if(y+9>BOT){newPage();thead()}
  fill(CR);doc.rect(M,y,W,9,"F");fill(GD);doc.rect(M,y,W,.6,"F");
  (function(){var x=R,w4=cols[0][1]+cols[1][1]+cols[2][1]+cols[3][1];font(true,9,NV);tx("الإجمالي — "+g.n+" فاتورة",x-3,y+5.9,"r");x-=w4;
    [[money(g.sub),4],[money(g.vat),5],[pctOf(g),6],[money(g.wht),7],[money(g.net),8]].forEach(function(p){var c=cols[p[1]];if(p[1]===7){fill(NV);doc.rect(x-c[1],y+.6,c[1],8.4,"F");fitSz(p[0],c[1]-2,9.5,true,6);doc.setTextColor(GH[0],GH[1],GH[2])}else{fitSz(p[0],c[1]-2,8.6,true,6);doc.setTextColor(120,53,15)}tx(p[0],x-c[1]/2,y+5.9,"c");x-=c[1]})})();
  y+=15;
  /* الأرباع */
  if(!F.q){var qs=qRowsOf(g);if(y+30>BOT)newPage();secT("الخصم والإضافة بالأرباع — "+(F.year?"سنة "+F.year:"كل السنين"));y+=1;var qw=(W-9)/4,qx=R;
    qs.forEach(function(q){var x0=qx-qw;fill([255,255,255]);stroke(q.n?[229,231,235]:[241,245,249],.3);doc.roundedRect(x0,y,qw,20,2,2,"FD");font(true,8.5,q.n?NV:[148,163,184]);tx(QN[q.i],qx-3,y+5.5,"r");font(false,6.8,[148,163,184]);tx(QM[q.i],qx-3,y+9.5,"r");
      font(true,11.5,q.n?AM:[203,213,225]);tx(q.n?money(q.wht):"—",qx-3,y+15,"r");font(false,6.6,MU);tx(q.n?q.n+" فاتورة — قبل الضرائب "+money(q.sub):"مفيش فواتير",qx-3,y+18.6,"r");qx=x0-3});y+=27}
  /* الختام والتوقيعات */
  if(y+48>BOT)newPage();
  font(true,10.5,INK);tx("وتفضلوا بقبول فائق الاحترام والتقدير،",R-1,y,"r");y+=8;
  var sw=74,sx1=R-sw,sx2=M;
  if(stamp){var ih=24,iw=Math.min(48,ih*stamp.w/stamp.h);if(iw<ih*stamp.w/stamp.h)ih=iw*stamp.h/stamp.w;try{doc.addImage(stamp.d,"PNG",sx1+sw/2-iw/2,y+26-ih,iw,ih)}catch(e){}}
  stroke([148,163,184],.35);doc.setLineDashPattern([1.2,1],0);doc.line(sx1,y+28,R,y+28);doc.line(sx2,y+28,sx2+sw,y+28);doc.setLineDashPattern([],0);
  font(true,10,NV);tx(coNm,sx1+sw/2,y+33.5,"c");tx("المدير المالي",sx2+sw/2,y+33.5,"c");
  /* الفوتر */
  var N=doc.getNumberOfPages(),now=nowTxt();for(var p=1;p<=N;p++){doc.setPage(p);stroke([229,231,235],.3);doc.line(M,PH-11,R,PH-11);font(false,7,[148,163,184]);tx(coNm+" — كشف مطالبة "+g.c.name,R,PH-7,"r");var pg="صفحة "+p+" من "+N;tx(pg,M+mw("تاريخ الطباعة "+now)+8,PH-7,"l");tx("تاريخ الطباعة "+now,M,PH-7,"l")}
  doc.setProperties({title:"كشف مطالبة بضريبة الخصم والإضافة - "+g.c.name,author:coNm});return doc}
window.__cwhtCompute=compute;window.__cwhtClaimDocs=function(ix){var g=compute().groups.find(function(x){return x.c.ix===ix});return g?claimDocs(g):null};window.__cwhtClaimPdf=function(ix){var g=compute().groups.find(function(x){return x.c.ix===ix});return claimPdf(g)};
/* ستايل الشاشة: كل قاعدة بتتلف بسيلكتور قوي + !important عشان ستايل الجداول العام في البرنامج ما يغطيش عليها */
var SP="html body #app #content:not(#_#_#_#_#_#_#_#_#_#_#_) .cwht";
function SX(css){return css.replace(/([^{}@]+)\{([^{}]*)\}/g,function(m,sel,dec){sel=sel.trim();if(!sel)return m;
  var s=sel.split(",").map(function(x){x=x.trim();return x==="&"?SP:SP+" "+x}).join(",");
  var d=dec.split(";").map(function(x){x=x.trim();if(!x)return"";return/!important$/.test(x)?x:x+"!important"}).filter(Boolean).join(";");return s+"{"+d+"}"})}
var NAVY="#0f2a52",GOLD="#d4a017",GOLDH="#f5c453";
var SCSS=
"&{font-variant-numeric:tabular-nums}"+
".cw-top{display:flex;align-items:center;justify-content:space-between;gap:14px;flex-wrap:wrap;margin:0 0 14px;padding:16px 18px;background:linear-gradient(135deg,"+NAVY+" 0%,#173a6b 100%);border-radius:14px;border-bottom:3px solid "+GOLD+";box-shadow:0 6px 18px rgba(15,42,82,.18)}"+
".cw-ttl{display:flex;align-items:center;gap:12px;min-width:0}.cw-ico{font-size:26px;width:48px;height:48px;border-radius:12px;background:rgba(245,196,83,.14);display:flex;align-items:center;justify-content:center;flex:none}"+
".cw-ttl h2{margin:0;font-size:21px;font-weight:900;color:"+GOLDH+";line-height:1.35}.cw-sub{color:#cbd5e1;font-size:12.5px;font-weight:600;margin-top:3px;line-height:1.6}"+
".cw-acts{display:flex;gap:8px;flex-wrap:wrap}.cw-btn{display:inline-flex;align-items:center;gap:6px;border:0;border-radius:10px;padding:9px 16px;font-family:inherit;font-size:13.5px;font-weight:800;cursor:pointer;background:"+GOLDH+";color:"+NAVY+";height:auto;min-height:0;line-height:1.5;box-shadow:none}.cw-btn.ghost{background:rgba(255,255,255,.1);color:#fff;border:1px solid rgba(255,255,255,.35)}.cw-btn:hover{filter:brightness(1.06)}"+
".cw-fbox .cw-btn.ghost,.cw-load .cw-btn{background:#fff;color:"+NAVY+";border:1px solid #cbd5e1;width:100%;justify-content:center}"+
".cw-fbox{background:#fff;border:1px solid #e5e7eb;border-radius:14px;padding:14px 16px;margin-bottom:12px;box-shadow:0 1px 3px rgba(15,42,82,.06)}"+
".cw-grid{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:10px 12px;align-items:end}.cw-fld{display:flex;flex-direction:column;gap:5px;min-width:0}.cw-fld label{font-size:12.5px;font-weight:800;color:"+NAVY+";margin:0}.cw-fld select.inp{width:100%;font-size:14px;font-weight:700;color:#111827;border:1.5px solid #d6dde8;border-radius:10px;padding:8px 10px;background:#f8fafc;height:auto;min-height:40px}.cw-fld select.inp:focus{border-color:"+GOLD+";background:#fff;outline:0}"+
".cw-chips{display:flex;flex-wrap:wrap;gap:8px;margin:2px 0 12px}.cw-chip{display:inline-flex;align-items:center;gap:7px;background:"+NAVY+";color:#fff;border-radius:999px;padding:6px 14px;font-size:14px;font-weight:800;line-height:1.5}.cw-chip i{font-style:normal;font-size:14px}.cw-chip.lt{background:#fffaf0;color:#7c5a10;border:1px solid #f0d58a;font-size:13px}"+
".cw-hero{display:grid;grid-template-columns:minmax(0,1.05fr) minmax(0,1.6fr);gap:12px;margin-bottom:16px}"+
".cw-hm{background:linear-gradient(135deg,"+NAVY+",#1b4074);border-radius:14px;padding:16px 18px;display:flex;flex-direction:column;justify-content:center;gap:4px;border-right:6px solid "+GOLD+";box-shadow:0 6px 18px rgba(15,42,82,.16)}.cw-hm span{color:#e2c87a;font-size:13.5px;font-weight:800}.cw-hm b{color:"+GOLDH+";font-size:32px;font-weight:900;direction:ltr;text-align:right;line-height:1.25}.cw-hm b em{font-style:normal;font-size:14px;color:#cbd5e1;font-weight:700}.cw-hm small{color:#cbd5e1;font-size:12px;font-weight:700}"+
".cw-hg{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}.cw-hg div{background:#fff;border:1px solid #e5e7eb;border-radius:12px;padding:11px 14px;border-top:4px solid "+NAVY+";display:flex;flex-direction:column;gap:3px}.cw-hg span{font-size:12.5px;color:#64748b;font-weight:800}.cw-hg b{font-size:21px;color:"+NAVY+";font-weight:900;direction:ltr;text-align:right}"+
".cw-sech{display:flex;align-items:center;justify-content:space-between;gap:10px;margin:4px 2px 10px}.cw-sech h3{margin:0;font-size:17px;font-weight:900;color:"+NAVY+";display:flex;align-items:center;gap:8px}.cw-sech h3:before{content:'';display:inline-block;width:5px;height:20px;border-radius:3px;background:"+GOLD+"}.cw-sech span{font-size:13px;font-weight:800;color:#64748b}"+
".cw-cust{background:#fff;border:1px solid #e3e8ef;border-radius:14px;margin-bottom:16px;overflow:hidden;box-shadow:0 2px 8px rgba(15,42,82,.07)}"+
".cw-ch{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;padding:12px 16px;background:linear-gradient(135deg,"+NAVY+",#173a6b);border-bottom:3px solid "+GOLD+"}"+
".cw-cid{display:flex;align-items:center;gap:12px;min-width:0}.cw-code{background:"+GOLDH+";color:"+NAVY+";border-radius:8px;padding:3px 10px;font-weight:900;font-size:14px;flex:none;direction:ltr}.cw-code.sm{font-size:12px;padding:1px 7px;border-radius:6px;margin-left:6px;display:inline-block}"+
".cw-nmw{display:flex;flex-direction:column;min-width:0}.cw-nm{font-size:20px;font-weight:900;color:#fff;line-height:1.35}.cw-nmw small{font-size:12.5px;color:#cbd5e1;font-weight:700}.cw-ico2{font-size:22px}"+
".cw-cst{display:flex;align-items:center;gap:10px;flex-wrap:wrap}.cw-st{background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.18);border-radius:10px;padding:5px 12px;display:flex;flex-direction:column;align-items:flex-start}.cw-st span{font-size:11.5px;color:#cbd5e1;font-weight:700}.cw-st b{font-size:16px;color:#fff;font-weight:900;direction:ltr}.cw-st.g{background:rgba(245,196,83,.14);border-color:rgba(245,196,83,.5)}.cw-st.g b{color:"+GOLDH+";font-size:18px}.cw-st b em{font-style:normal;font-size:11px;color:#cbd5e1;font-weight:700}"+
".cw-claim{border:0;border-radius:10px;padding:9px 16px;background:"+GOLDH+";color:"+NAVY+";font-family:inherit;font-weight:900;font-size:13.5px;cursor:pointer;height:auto;min-height:0;line-height:1.5}.cw-claim:hover{filter:brightness(1.06)}"+
".cw-wrap{overflow-x:auto;-webkit-overflow-scrolling:touch;background:#fff}"+
"table.cw-t2{width:100%;border-collapse:separate;border-spacing:0;font-size:13.5px;margin:0;background:#fff;box-shadow:none;border-radius:0}"+
"table.cw-t2 thead th{background:#eef2f8;background-image:none;color:"+NAVY+";font-weight:900;font-size:13px;padding:10px 8px;text-align:center;white-space:nowrap;border-bottom:2px solid #c9d3e3;position:static;height:auto;line-height:1.4}table.cw-t2 thead th small{display:block;color:#64748b;font-size:11px;font-weight:700}"+
"table.cw-t2 tbody td{background:#fff;color:#111827;font-size:13.5px;font-weight:700;padding:9px 8px;text-align:center;white-space:nowrap;border-bottom:1px solid #edf1f6;height:auto;line-height:1.45}table.cw-t2 tbody tr:nth-child(even) td{background:#f9fbfd}table.cw-t2 tbody tr:hover td{background:#fffbeb}"+
"table.cw-t2 td.n{direction:ltr;font-variant-numeric:tabular-nums;color:#111827}table.cw-t2 td.wh{color:#b45309;font-weight:900;background-color:#fffaf0}table.cw-t2 tbody tr:nth-child(even) td.wh{background:#fff6e3}table.cw-t2 td.pc{color:#64748b;font-size:12.5px}table.cw-t2 td.no{color:"+NAVY+";font-weight:900}table.cw-t2 td.c0{color:#94a3b8}"+
"table.cw-t2 tr.ret td{color:#b91c1c}table.cw-t2 .tag{background:#fee2e2;color:#b91c1c;border-radius:6px;padding:0 5px;font-size:10.5px}table.cw-t2 .tag.un{background:#fef3c7;color:#92400e}table.cw-t2 .eno{display:inline-block;margin-inline-start:4px;color:#64748b;font-size:11px;font-weight:700;background:#f1f5f9;border-radius:6px;padding:0 6px}"+
"table.cw-t2 tfoot td{background:#fef3c7;color:#78350f;font-weight:900;font-size:14.5px;padding:11px 8px;text-align:center;white-space:nowrap;border-top:2px solid "+GOLD+";border-bottom:0;height:auto}table.cw-t2 tfoot td.n{direction:ltr;color:#78350f}table.cw-t2 tfoot td.lb{text-align:right;padding-right:14px;color:"+NAVY+"}table.cw-t2 tfoot td.wh{background:"+NAVY+";color:"+GOLDH+";font-size:15.5px}"+
"table.cw-q2 td.lb{text-align:right;padding-right:12px;color:"+NAVY+";font-weight:900}table.cw-q2 td.z{color:#cbd5e1}table.cw-q2 td.tt{color:"+NAVY+";font-weight:900;background:#f1f5f9}"+
".cw-ch2{background:#f8fafc;border-bottom:2px solid "+GOLD+"}.cw-ch2 .cw-nm{color:"+NAVY+";font-size:17px}.cw-ch2 .cw-nmw small{color:#64748b}"+
".cw-grand{background:linear-gradient(135deg,"+NAVY+",#173a6b);border-radius:14px;padding:14px 16px;margin:4px 0 16px;border-bottom:4px solid "+GOLD+";box-shadow:0 6px 18px rgba(15,42,82,.18)}"+
".cw-gh{display:flex;align-items:baseline;justify-content:space-between;gap:10px;margin-bottom:10px}.cw-gh b{font-size:19px;font-weight:900;color:"+GOLDH+"}.cw-gh span{font-size:13px;color:#cbd5e1;font-weight:700}"+
".cw-gg{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px}.cw-gg div{background:rgba(255,255,255,.07);border:1px solid rgba(255,255,255,.16);border-radius:11px;padding:9px 12px;display:flex;flex-direction:column;gap:2px}.cw-gg span{font-size:12px;color:#cbd5e1;font-weight:700}.cw-gg b{font-size:19px;color:#fff;font-weight:900;direction:ltr;text-align:right}.cw-gg div.g{background:"+GOLDH+";border-color:"+GOLDH+"}.cw-gg div.g span{color:"+NAVY+"}.cw-gg div.g b{color:"+NAVY+";font-size:22px}.cw-gg div.g b em{font-style:normal;font-size:12px;color:#334155}"+
".cw-load{background:#fff;border:1px solid #e5e7eb;border-radius:12px;padding:24px;text-align:center;color:#64748b;font-weight:800;font-size:14px}.cw-load.err{color:#b91c1c}.cw-load .cw-btn{width:auto;margin-right:8px}"+
".cw-empty{background:#fff;border:1px dashed #cbd5e1;border-radius:12px;padding:28px;text-align:center;color:#64748b;font-weight:800;font-size:14px;margin-bottom:14px}"+
".cw-note{background:#f8fafc;border:1px solid #e5e7eb;border-right:4px solid "+GOLD+";border-radius:10px;padding:10px 14px;color:#475569;font-size:12.5px;font-weight:600;line-height:1.8}"+
"@media(max-width:1100px){.cw-grid{grid-template-columns:repeat(3,minmax(0,1fr))}.cw-hero{grid-template-columns:1fr}}"+
"@media(max-width:700px){.cw-top{padding:13px 14px;border-radius:12px}.cw-ttl h2{font-size:17px}.cw-sub{font-size:11.5px}.cw-ico{width:40px;height:40px;font-size:21px}.cw-acts{width:100%}.cw-acts .cw-btn{flex:1;justify-content:center}"+
".cw-grid{grid-template-columns:repeat(2,minmax(0,1fr));gap:8px 10px}.cw-fbox{padding:12px}.cw-chip{font-size:13px;padding:5px 12px}.cw-chip.lt{font-size:12px}"+
".cw-hm b{font-size:26px}.cw-hg b{font-size:17px}.cw-hg div{padding:9px 11px}"+
".cw-ch{padding:11px 12px}.cw-nm{font-size:18px}.cw-cst{width:100%;display:grid;grid-template-columns:1fr 1fr;gap:8px}.cw-st b{font-size:15px}.cw-st.g b{font-size:16px}.cw-claim{grid-column:1/-1;width:100%}"+
"table.cw-t2{min-width:980px}table.cw-q2{min-width:760px}.cw-gg{grid-template-columns:repeat(2,minmax(0,1fr))}.cw-gg b{font-size:16px}.cw-gg div.g b{font-size:18px}}";
try{var css=document.createElement("style");css.id="cwht-css";css.textContent=SX(SCSS);document.head.appendChild(css)}catch(e){}
})();
