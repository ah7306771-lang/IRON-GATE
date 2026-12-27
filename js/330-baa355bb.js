/* 330: متحصلات ومدفوعات اليوم (التدفق النقدي اليومي) — تقرير قراءة بس، مفيش أي كتابة في قاعدة البيانات.
   الأرصدة بنفس طريقة لوحة البنوك وملخص الأرصدة: رصيد الأستاذ الأساسي + حركات التحصيلات والمدفوعات والتحويلات + قيود يدوية على الحساب مش مربوطة بسند. */
(function(){"use strict";
var KEY="irongate_daily_cash_ui_v1";
function pad(n){return String(n).padStart(2,"0")}
function ymd(d){return d.getFullYear()+"-"+pad(d.getMonth()+1)+"-"+pad(d.getDate())}
function today(){return ymd(new Date)}
function addDays(s,n){var p=String(s).split("-");var d=new Date(+p[0],+p[1]-1,+p[2]);d.setDate(d.getDate()+n);return ymd(d)}
var F={from:today(),to:today(),acct:"",q:"",unposted:"show",zero:"hide",quick:"today"};
try{var sv=JSON.parse(localStorage.getItem(KEY)||"{}");if(sv&&typeof sv==="object"){["acct","unposted","zero"].forEach(function(k){if(typeof sv[k]==="string")F[k]=sv[k]});if(sv.quick&&sv.quick!=="custom"){F.quick=sv.quick}else if(sv.from&&sv.to){F.from=sv.from;F.to=sv.to;F.quick="custom"}}}catch(e){}
function save(){try{localStorage.setItem(KEY,JSON.stringify({acct:F.acct,unposted:F.unposted,zero:F.zero,quick:F.quick,from:F.from,to:F.to}))}catch(e){}}
function r2(v){return Math.round((Number(v)||0)*100)/100}
function money(v){v=r2(v);return v.toLocaleString("en-US",{minimumFractionDigits:2,maximumFractionDigits:2})}
function mShort(v){var a=Math.abs(v),s=v<0?"-":"";if(a>=1e6)return s+(a/1e6).toLocaleString("en-US",{maximumFractionDigits:2})+"M";if(a>=1e3)return s+(a/1e3).toLocaleString("en-US",{maximumFractionDigits:1})+"K";return s+a.toLocaleString("en-US",{maximumFractionDigits:0})}
function esc(v){try{return escapeHtml(v==null?"":String(v))}catch(e){return String(v==null?"":v).replace(/[&<>"']/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]})}}
function dmy(d){d=String(d||"").slice(0,10);var m=d.match(/^(\d{4})-(\d{2})-(\d{2})$/);return m?m[3]+"/"+m[2]+"/"+m[1]:d}
function dm(d){var m=String(d||"").match(/^\d{4}-(\d{2})-(\d{2})/);return m?m[2]+"/"+m[1]:String(d||"")}
function cur(){try{return state.settings&&state.settings.currency||"ج.م"}catch(e){return"ج.م"}}
function coName(){try{return glCurrentCompanyName()||""}catch(e){return""}}
function coKey(){try{return String(typeof CUR_CO!=="undefined"?CUR_CO:"")}catch(e){return""}}
function T(m,k){try{toast(m,k||"ok")}catch(e){}}
var WD=["الأحد","الاثنين","الثلاثاء","الأربعاء","الخميس","الجمعة","السبت"];
function dayName(s){var p=String(s).split("-");if(p.length<3)return"";return WD[new Date(+p[0],+p[1]-1,+p[2]).getDay()]}
var MN=["يناير","فبراير","مارس","أبريل","مايو","يونيو","يوليو","أغسطس","سبتمبر","أكتوبر","نوفمبر","ديسمبر"];
function longDate(s){var p=String(s).split("-");if(p.length<3)return"";return(+p[2])+" "+MN[+p[1]-1]+" "+p[0]}
function dayCount(a,b){var x=String(a).split("-"),y=String(b).split("-");return Math.round((Date.UTC(+y[0],+y[1]-1,+y[2])-Date.UTC(+x[0],+x[1]-1,+x[2]))/864e5)+1}
function dayBanner(d){if(d.single)return'<div class="dc-day"><div class="dc-dn">'+esc(dayName(d.from))+'</div><div class="dc-dd"><b>'+esc(longDate(d.from))+"</b><span>"+esc(dmy(d.from))+"</span></div></div>";
  return'<div class="dc-day rng"><div class="dc-dr"><small>من</small><b>'+esc(dayName(d.from))+"</b><span>"+esc(longDate(d.from))+" · "+esc(dmy(d.from))+'</span></div><div class="dc-ar">←</div><div class="dc-dr"><small>إلى</small><b>'+esc(dayName(d.to))+"</b><span>"+esc(longDate(d.to))+" · "+esc(dmy(d.to))+'</span></div><div class="dc-dc"><b>'+dayCount(d.from,d.to)+"</b><small>يوم</small></div></div>"}
/* ===== الفترة السريعة ===== */
function applyQuick(k){var t=today(),p=t.split("-"),y=+p[0],m=+p[1];
  if(k==="today"){F.from=t;F.to=t}
  else if(k==="yesterday"){F.from=addDays(t,-1);F.to=F.from}
  else if(k==="d7"){F.from=addDays(t,-6);F.to=t}
  else if(k==="month"){F.from=y+"-"+pad(m)+"-01";F.to=t}
  else if(k==="lmonth"){var lm=m===1?12:m-1,ly=m===1?y-1:y;F.from=ly+"-"+pad(lm)+"-01";F.to=ymd(new Date(ly,lm,0))}
  else if(k==="year"){F.from=y+"-01-01";F.to=t}
  F.quick=k}
if(F.quick&&F.quick!=="custom")applyQuick(F.quick);
var QUICK=[["today","اليوم"],["yesterday","أمس"],["d7","آخر 7 أيام"],["month","الشهر ده"],["lmonth","الشهر اللي فات"],["year","السنة دي"]];
/* ===== الخزن والبنوك المشمولة ===== */
function isSys(x){try{return typeof chqIsSysBank==="function"&&chqIsSysBank(x)}catch(e){return false}}
function isPort(x){try{return typeof treasuryIsPortfolio==="function"&&treasuryIsPortfolio(x)}catch(e){return false}}
function allAccounts(){var out=[];try{treasuryStmtList("safe").forEach(function(x){if(!isPort(x))out.push({kind:"safe",code:String(x.code),name:x.name||x.code,accountId:x.accountId,accountCode:x.accountCode})});
  treasuryStmtList("bank").forEach(function(x){if(!isSys(x)&&!isPort(x))out.push({kind:"bank",code:String(x.code),name:x.name||x.code,accountId:x.accountId,accountCode:x.accountCode})})}catch(e){console.warn(e)}return out}
function scopeAccounts(){var a=allAccounts(),v=F.acct||"";if(!v)return a;if(v==="safe"||v==="bank")return a.filter(function(x){return x.kind===v});var p=v.split(":");return a.filter(function(x){return x.kind===p[0]&&x.code===p.slice(1).join(":")})}
function accKey(kind,code){return kind+":"+code}
function tName(code){try{var t=treasuryAll().find(function(x){return String(x.code)===String(code)});return t?(t.name||t.code):String(code||"—")}catch(e){return String(code||"—")}}
function trfSideName(kind,code){if(kind==="custody"){try{var c=typeof trfAcc==="function"?trfAcc("custody",code):null;if(c&&c.name)return"عهدة "+c.name+" ("+code+")"}catch(e){}return"عهدة "+code}return tName(code)}
/* ===== حسابات الأستاذ (تصنيف المصروفات/العهد) ===== */
var ACC={co:"",map:null,loading:false};
async function loadAccMap(){var co=coKey();if(ACC.map&&ACC.co===co)return;if(ACC.loading)return;ACC.loading=true;try{var all=[],off=0;while(true){var q=sb.from("gl_accounts").select("id,account_code,account_name,account_type,parent_id");if(co)q=q.eq("company_id",co);var r=await q.range(off,off+999);if(r.error)throw r.error;var a=r.data||[];all.push.apply(all,a);if(a.length<1000)break;off+=1000}
  var byId={},m={};all.forEach(function(x){byId[x.id]=x});all.forEach(function(x){var p=byId[x.parent_id];m[String(x.account_code)]={name:x.account_name,type:x.account_type,parent:p?p.account_name:""}});ACC.map=m;ACC.co=co}catch(e){console.warn("dailyCash acc",e)}finally{ACC.loading=false}}
function lineCat(code,name){var a=ACC.map&&ACC.map[String(code||"")],nm=String(name||(a&&a.name)||"");
  if(/عهد|عهده|عهدة|سلف/.test(nm)||/^410205020|^410205030/.test(String(code)))return"custody";
  if(a&&a.type==="expense"||/مصروف|مصاريف|مستحق|مرتب|اجور|أجور|ايجار|إيجار/.test(nm))return"exp";
  return"other"}
function glParts(e){var amt=Number(e.amount)||0,ls=(Array.isArray(e.glLines)?e.glLines:[]).filter(function(l){return l&&(l.accountCode||l.accountName)});if(!ls.length)return[{cat:"other",acc:"",name:"غير محدد",amount:amt}];
  var tot=ls.reduce(function(t,l){return t+Math.abs(Number(l.amount)||0)},0),out=[],acc=0;
  ls.forEach(function(l,i){var a=tot>0?r2(amt*Math.abs(Number(l.amount)||0)/tot):r2(amt/ls.length);if(i===ls.length-1)a=r2(amt-acc);acc+=a;var m=ACC.map&&ACC.map[String(l.accountCode||"")];out.push({cat:lineCat(l.accountCode,l.accountName),acc:String(l.accountCode||""),name:String(l.accountName||(m&&m.name)||l.accountCode||""),grp:m&&m.parent||"",desc:String(l.desc||""),amount:a})});return out}
/* ===== قيود الأستاذ على الخزن والبنوك (رصيد أساسي + قيود يدوية) ===== */
var GL={co:"",at:0,map:{},busy:null,err:""};
/* المصروف من العهد: حركات صرف من فلوس العهدة نفسها (مش من خزنة ولا بنك) — قراءة بس */
var CU={key:"",at:0,rows:[],accs:{},busy:null,err:""};
function cuKey(){return coKey()+"|"+F.from+"|"+(F.to||F.from)}
function cuFresh(){return CU.key===cuKey()&&Date.now()-CU.at<180000}
async function loadCust(force){if(!force&&cuFresh())return;if(CU.busy)return CU.busy;var key=cuKey(),from=F.from,to=F.to||F.from,co=coKey();
  CU.busy=(async function(){try{var rows=[],f=0;for(;;){var r=await sb.from("custody_entries").select("*").is("deleted_at",null).eq("entry_type","out").gte("entry_date",from).lte("entry_date",to).order("entry_date").order("created_at").range(f,f+999);if(r.error)throw r.error;var dd=r.data||[];rows.push.apply(rows,dd);if(dd.length<1000)break;f+=1000}
      var a=await sb.from("custody_accounts").select("*");var accs={};((a&&a.data)||[]).forEach(function(x){accs[x.id]=x});
      CU.rows=rows.filter(function(x){return!x.company_id||!co||String(x.company_id)===co});CU.accs=accs;CU.err=""}catch(e){console.warn("dailyCash custody",e);CU.rows=[];CU.err=String(e&&e.message||e)}
    CU.key=key;CU.at=Date.now();CU.busy=null})();return CU.busy}
function custRows(){if(CU.key!==cuKey()||F.acct)return[];var q=String(F.q||"").trim().toLowerCase(),hide=F.unposted==="hide";
  return CU.rows.map(function(x){var ac=CU.accs[x.account_id]||{};return{date:x.entry_date,no:x.gl_entry_no||"",cust:(ac.code||"")+(ac.owner_name?" — "+ac.owner_name:""),ben:x.beneficiary||"",notes:x.description||"",accName:x.expense_item_name||x.gl_account_name||x.gl_account_code||"",amount:Number(x.amount)||0,posted:!!(x.gl_entry_id||x.posted_at),ref:x.gl_entry_no||""}})
   .filter(function(r){if(hide&&!r.posted)return false;if(q&&(r.cust+" "+r.ben+" "+r.notes+" "+r.accName).toLowerCase().indexOf(q)<0)return false;return true})}
function glFresh(){return GL.co===coKey()&&Date.now()-GL.at<180000}
async function loadGL(force){var co=coKey();if(!force&&glFresh())return;if(GL.busy)return GL.busy;
  GL.busy=(async function(){var accs=allAccounts(),map={},refs={ids:new Set,nos:new Set};try{refs=treasuryStmtPostedRefs()}catch(e){}GL.err="";
    for(var i=0;i<accs.length;i++){var it=accs[i];if(!it.accountId&&!it.accountCode){map[accKey(it.kind,it.code)]={base:0,manual:[],ok:true,none:true};continue}
      try{var g=await treasuryStmtLoadGL(it.accountId,it.accountCode,"","");if(!g.available){map[accKey(it.kind,it.code)]={base:0,manual:[],ok:true,none:true};continue}
        var by=new Map;(g.periodLines||[]).forEach(function(l){if(refs.ids.has(String(l.entry_id))||refs.nos.has(String(l.no||"")))return;var o=by.get(l.entry_id);if(!o){o={entry_id:l.entry_id,date:l.date,no:l.no,desc:l.desc,net:0};by.set(l.entry_id,o)}o.net+=l.net});
        var man=[];by.forEach(function(o){if(Math.abs(o.net)>=.005)man.push(o)});map[accKey(it.kind,it.code)]={base:Number(g.opening)||0,manual:man,ok:true}}catch(e){console.warn("dailyCash gl",e);map[accKey(it.kind,it.code)]={base:0,manual:[],ok:false};GL.err=String(e&&e.message||e)}}
    GL.map=map;GL.co=co;GL.at=Date.now()})();
  try{await GL.busy}finally{GL.busy=null}}
/* ===== تصنيف حركة على الخزنة/البنك ===== */
var CAT={
 in_cash:["تحصيل نقدي من العملاء","in","cash"],in_trf:["تحويلات بنكية من العملاء","in","trf"],in_chq:["شيكات عملاء اتحصلت","in","chq"],
 in_other:["مقبوضات أخرى","in","other"],in_custody:["رد عهد","in","other"],in_gl:["قيود يدوية (وارد)","in","other"],in_xfer:["تحويل وارد من حساب تاني","in","xfer"],
 out_sup:["مدفوعات الموردين","out","sup"],out_exp:["المصروفات","out","exp"],out_custody:["العهد والسلف","out","custody"],out_other:["مدفوعات أخرى","out","other"],
 out_ret:["شيكات مرتدة","out","other"],out_gl:["قيود يدوية (منصرف)","out","other"],out_xfer:["تحويل صادر لحساب تاني","out","xfer"],int:["تحويلات داخلية","",""]};
var GRP_IN=[["cash","نقدي بالخزنة","#0f766e"],["trf","تحويلات بنكية","#1d4ed8"],["chq","شيكات محصّلة","#7c3aed"],["other","مقبوضات أخرى","#b45309"],["xfer","تحويلات من حسابات خارج الاختيار","#64748b"]];
var GRP_OUT=[["sup","الموردين","#b91c1c"],["exp","المصروفات","#c2410c"],["custody","العهد والسلف","#a16207"],["other","مدفوعات أخرى","#6b7280"],["xfer","تحويلات لحسابات خارج الاختيار","#64748b"]];
function rowCats(r,inScope){var s=r.source||{},amt=Number(r.amount)||0;
  if(s&&s.fromKind!==undefined&&s.toKind!==undefined&&!s.method){var ok=r.incoming?s.fromKind:s.toKind,oc=r.incoming?s.from:s.to;
    if(ok==="custody")return[{cat:r.incoming?"in_custody":"out_custody",amount:amt,name:trfSideName(ok,oc)}];
    if(inScope(ok,oc))return[{cat:"int",amount:amt,name:trfSideName(ok,oc)}];return[{cat:r.incoming?"in_xfer":"out_xfer",amount:amt,name:trfSideName(ok,oc)}]}
  if(/#ret$/.test(String(r.id||"")))return[{cat:r.incoming?"in_other":"out_ret",amount:amt}];
  if(r.manual)return[{cat:r.incoming?"in_gl":"out_gl",amount:amt}];
  if(r.incoming){if(s.customer&&s.entryKind!=="gl")return[{cat:s.method==="cash"?"in_cash":s.method==="bank"?"in_chq":"in_trf",amount:amt}];
    if(s.entryKind==="gl")return glParts(s).map(function(p){return{cat:p.cat==="custody"?"in_custody":"in_other",amount:p.amount,name:p.name}});return[{cat:"in_other",amount:amt}]}
  if(s.supplier&&s.entryKind!=="gl")return[{cat:"out_sup",amount:amt}];
  if(s.entryKind==="gl")return glParts(s).map(function(p){return{cat:p.cat==="exp"?"out_exp":p.cat==="custody"?"out_custody":"out_other",amount:p.amount,name:p.name}});
  if(s.entryKind==="reversal")return[{cat:"out_ret",amount:amt}];return[{cat:"out_other",amount:amt}]}
/* ===== المستندات ===== */
function ePosted(e){return!!(e&&(e.postedEntryId||e.postedEntryNo||(Array.isArray(e.chequeEntries)&&e.chequeEntries.length)))}
function eRef(e){if(!e)return"";if(e.postedEntryNo)return String(e.postedEntryNo);if(Array.isArray(e.chequeEntries)&&e.chequeEntries.length)return e.chequeEntries.map(function(c){return c&&c.no}).filter(Boolean).join(" · ");return""}
var CHQ_ST={receivable:["في الحافظة","#1d4ed8"],pending:["تحت التحصيل","#b45309"],deposited:["تحت التحصيل","#b45309"],collected:["اتحصّل","#15803d"],endorsed:["اتظهّر لمورد","#7c3aed"],endorsed_out:["مظهّر لمورد","#7c3aed"],returned:["مرتد","#b91c1c"],guarantee:["شيك ضمان","#6b7280"]};
function chqCounted(e){return e.status!=="guarantee"&&e.status!=="returned"}
function docsCompute(scopeSet,acctFilterOn){var from=F.from,to=F.to||F.from,needle=String(F.q||"").trim().toLowerCase(),hideUnp=F.unposted==="hide";
  var inP=function(d){d=String(d||"");return d>=from&&d<=to};
  var acctOk=function(e){if(!acctFilterOn)return true;var a=[e.treasury,e.actualBank].filter(Boolean).map(String);return a.some(function(c){return scopeSet.codes.has(c)})};
  var qOk=function(txt){return!needle||String(txt).toLowerCase().indexOf(needle)>=0};
  var D={cash:[],bank:[],chq:[],direct:[],inOther:[],sup:[],exp:[],custody:[],outOther:[],internal:[],manual:[]};
  var tx=state.treasuryEntries||[],adjByEntry={};
  tx.forEach(function(e){if(e&&e.direction==="out"&&e.method==="adjustment"&&e.postedEntryId)adjByEntry[e.postedEntryId]=e});
  tx.forEach(function(e){if(!e||!inP(e.date))return;var amt=Number(e.amount)||0;if(!(amt>0))return;var posted=ePosted(e);if(hideUnp&&!posted&&e.method!=="adjustment")return;
    try{if(e.direction==="in"&&e.customer&&typeof docCustOk==="function"&&!docCustOk(e))return;if(e.direction==="out"&&e.supplier&&typeof supDocOk==="function"&&!supDocOk(e.supplier))return}catch(x){}
    var party=e.customer||e.supplier||"",base={e:e,date:e.date,no:e.no,party:party,amount:amt,posted:posted,ref:eRef(e),notes:String(e.notes||"")};
    var txt=[e.no,e.refNo,party,e.notes,e.postedEntryNo].join(" ");
    if(e.direction==="in"){
      if(e.method==="transfer_supplier"){if(acctFilterOn||!qOk(txt+" "+(e.targetSupplier||"")))return;var adj=adjByEntry[e.postedEntryId];D.direct.push(Object.assign(base,{supplier:e.targetSupplier||(adj&&adj.supplier)||""}));return}
      if(e.method==="adjustment")return;
      if(!acctOk(e)||!qOk(txt))return;
      if(e.customer&&e.entryKind!=="gl"){if(e.method==="cash")D.cash.push(Object.assign(base,{acct:e.treasury}));else if(e.method==="bank")D.chq.push(Object.assign(base,{acct:e.status==="collected"&&e.actualBank?e.actualBank:e.treasury,counted:chqCounted(e)}));else D.bank.push(Object.assign(base,{acct:e.treasury}));return}
      if(e.entryKind==="gl"){glParts(e).forEach(function(p){D.inOther.push(Object.assign({},base,{amount:p.amount,acct:e.treasury,accName:p.name,kind:p.cat==="custody"?"رد عهد":"إيراد / مقبوضات"}))});return}
      if(e.method==="cash"||e.method==="transfer"||e.method==="bank")D.inOther.push(Object.assign(base,{acct:e.treasury,accName:e.supplier?"رد من المورد "+e.supplier:"",kind:e.supplier?"رد من مورد":"أخرى"}));return}
    if(e.direction==="out"){if(e.method==="adjustment"||e.method==="transfer_supplier")return;if(!acctOk(e)||!qOk(txt))return;
      if(e.supplier&&e.entryKind!=="gl"){D.sup.push(Object.assign(base,{acct:e.treasury,method:e.method}));return}
      if(e.entryKind==="gl"){glParts(e).forEach(function(p){var row=Object.assign({},base,{amount:p.amount,acct:e.treasury,accName:p.name,grp:p.grp,accCode:p.acc});(p.cat==="exp"?D.exp:p.cat==="custody"?D.custody:D.outOther).push(row)});return}
      if(e.customer){D.outOther.push(Object.assign(base,{acct:e.treasury,accName:"رد للعميل "+e.customer}));return}
      D.outOther.push(Object.assign(base,{acct:e.treasury,accName:e.entryKind==="reversal"?"عكس شيك مرتد":""}))}});
  (state.treasuryTransfers||[]).forEach(function(t){if(!t||!inP(t.date))return;var amt=Number(t.amount)||0;if(!(amt>0))return;var posted=!!t.postedEntryId;if(hideUnp&&!posted)return;
    var fromIn=t.fromKind!=="custody"&&scopeSet.codes.has(String(t.from)),toIn=t.toKind!=="custody"&&scopeSet.codes.has(String(t.to));if(acctFilterOn&&!fromIn&&!toIn)return;
    var txt=[t.no,t.refNo,t.notes,trfSideName(t.fromKind,t.from),trfSideName(t.toKind,t.to)].join(" ");if(!qOk(txt))return;
    var base={e:t,date:t.date,no:t.no,amount:amt,posted:posted,ref:String(t.postedEntryNo||""),notes:String(t.notes||""),fromName:trfSideName(t.fromKind,t.from),toName:trfSideName(t.toKind,t.to)};
    if(t.toKind==="custody"&&t.fromKind!=="custody")D.custody.push(Object.assign({},base,{acct:t.from,accName:base.toName,isTrf:true}));
    else if(t.fromKind==="custody"&&t.toKind!=="custody")D.inOther.push(Object.assign({},base,{acct:t.to,accName:base.fromName,kind:"رد عهد",isTrf:true}));
    else D.internal.push(base)});
  return D}
/* ===== الحساب الرئيسي ===== */
function compute(){var from=F.from,to=F.to||F.from,hideUnp=F.unposted==="hide",accs=scopeAccounts(),all=allAccounts(),acctFilterOn=!!F.acct;
  var codes=new Set(accs.map(function(a){return a.code})),keys=new Set(accs.map(function(a){return accKey(a.kind,a.code)}));
  var inScope=function(kind,code){return keys.has(accKey(kind,code))};
  var pos=[],days={},grpIn={},grpOut={},catTot={};
  accs.forEach(function(a){var g=GL.map[accKey(a.kind,a.code)]||{base:0,manual:[],ok:true,pending:true};var rows=[];
    try{rows=treasuryStmtOperationalRows(a.code,a.kind,"","","","all")}catch(e){console.warn(e)}
    (g.manual||[]).forEach(function(m){rows.push({id:"gl#"+m.entry_id,date:m.date,no:m.no,amount:Math.abs(m.net),incoming:m.net>0,posted:true,glRef:m.no,manual:true,desc:m.desc,source:{}})});
    var open=Number(g.base)||0,inn=0,out=0,intIn=0,intOut=0,unp=0,n=0;
    rows.forEach(function(r){if(hideUnp&&!r.posted)return;var d=String(r.date||""),net=r.incoming?r.amount:-r.amount;if(d<from){open+=net;return}if(d>to)return;n++;if(!r.posted)unp++;
      rowCats(r,inScope).forEach(function(c){var info=CAT[c.cat]||CAT.out_other;if(c.cat==="int"){if(r.incoming)intIn+=c.amount;else intOut+=c.amount;return}
        catTot[c.cat]=(catTot[c.cat]||0)+c.amount;var gg=info[2];if(r.incoming){inn+=c.amount;grpIn[gg]=(grpIn[gg]||0)+c.amount}else{out+=c.amount;grpOut[gg]=(grpOut[gg]||0)+c.amount}
        var dd=days[d]||(days[d]={i:0,o:0});if(r.incoming)dd.i+=c.amount;else dd.o+=c.amount})});
    pos.push({a:a,open:r2(open),inn:r2(inn),out:r2(out),intIn:r2(intIn),intOut:r2(intOut),close:r2(open+inn-out+intIn-intOut),unp:unp,n:n,glOk:g.ok!==false,pending:!!g.pending})});
  var shown=F.zero==="hide"?pos.filter(function(p){return Math.abs(p.open)>=.005||Math.abs(p.close)>=.005||p.n>0}):pos;
  var S=function(k){return r2(pos.reduce(function(t,p){return t+p[k]},0))};
  var tot={open:S("open"),inn:S("inn"),out:S("out"),intIn:S("intIn"),intOut:S("intOut"),close:S("close"),unp:pos.reduce(function(t,p){return t+p.unp},0)};
  var D=docsCompute({codes:codes},acctFilterOn),sum=function(a,f){return r2(a.reduce(function(t,x){return t+(f?f(x):x.amount)},0))};
  var chqOk=D.chq.filter(function(x){return x.counted}),chqPort=D.chq.filter(function(x){return["receivable","pending","deposited"].indexOf(x.e.status)>=0});
  var supBy={cash:[],transfer:[],bank:[]};D.sup.forEach(function(x){(supBy[x.method]||supBy.transfer).push(x)});
  var C={cash:sum(D.cash),bank:sum(D.bank),chq:sum(chqOk),chqAll:sum(D.chq),chqPort:sum(chqPort),chqPortN:chqPort.length,direct:sum(D.direct),inOther:sum(D.inOther),
    supCash:sum(supBy.cash),supBank:sum(supBy.transfer),supChq:sum(supBy.bank),sup:sum(D.sup),exp:sum(D.exp),custody:sum(D.custody),outOther:sum(D.outOther),internal:sum(D.internal)};
  C.coll=r2(C.cash+C.bank+C.chq);C.pay=r2(C.sup+C.exp+C.custody+C.outOther);
  var unpDocs=[].concat(D.cash,D.bank,D.chq,D.inOther,D.sup,D.exp,D.custody,D.outOther,D.internal).filter(function(x){return!x.posted&&x.counted!==false}).length;
  var cust=custRows();C.custOut=r2(cust.reduce(function(t,r){return t+r.amount},0));
  return{cust:cust,pos:pos,shown:shown,tot:tot,days:days,grpIn:grpIn,grpOut:grpOut,catTot:catTot,D:D,C:C,supBy:supBy,unpDocs:unpDocs,accs:accs,all:all,from:from,to:to,single:from===to}}
/* ===== أدوات العرض ===== */
function badge(txt,color){return'<span class="dc-bdg" style="color:'+color+';border-color:'+color+'55;background:'+color+'12">'+esc(txt)+"</span>"}
function refCell(x){if(x.counted===false&&!x.posted)return'<span class="dc-ref" title="الشيكات المرتدة وشيكات الضمان مش بتترحّل">—</span>';return x.posted?'<span class="dc-ref">'+esc(x.ref||"✓")+"</span>":badge("غير مرحّل","#b45309")}
function amt(v,cls){return'<td class="n '+(cls||"")+'">'+money(v)+"</td>"}
function noRows(cols,msg){return'<tr class="dc-empty"><td colspan="'+cols+'">'+esc(msg||"مفيش حركات في الفترة دي")+"</td></tr>"}
function sortRows(a){return a.slice().sort(function(x,y){return String(x.date).localeCompare(String(y.date))||(Number(x.no)||0)-(Number(y.no)||0)})}
/* جدول بأعمدة مع إجمالي فرعي حسب مفتاح */
function table(cols,rows,cellsFn,opt){opt=opt||{};var nc=cols.length,h='<table class="dc-t"><thead><tr>'+cols.map(function(c){return"<th>"+c+"</th>"}).join("")+"</tr></thead><tbody>";
  var list=sortRows(rows);
  if(!list.length)return'<div class="dc-none">'+esc(opt.empty||"مفيش حركات في الفترة دي")+"</div>";
  if(opt.groupBy){var groups={},order=[];list.forEach(function(r){var k=opt.groupBy(r);if(!groups[k]){groups[k]=[];order.push(k)}groups[k].push(r)});
    if(opt.groupSort)order.sort(opt.groupSort);
    order.forEach(function(k){var g=groups[k];if(order.length>1)h+='<tr class="dc-gh"><td colspan="'+nc+'">'+esc(k)+" <small>("+g.length+")</small></td></tr>";g.forEach(function(r){h+="<tr"+(r.counted===false?' class="dc-x"':"")+">"+cellsFn(r)+"</tr>"});
      if(order.length>1)h+='<tr class="dc-sub"><td colspan="'+(nc-1)+'">إجمالي '+esc(k)+'</td><td class="n">'+money(g.reduce(function(t,r){return t+(r.counted===false?0:r.amount)},0))+"</td></tr>"})}
  else list.forEach(function(r){h+="<tr"+(r.counted===false?' class="dc-x"':"")+">"+cellsFn(r)+"</tr>"});
  h+="</tbody>";if(opt.total!=null)h+='<tfoot><tr><td colspan="'+(nc-1)+'">'+esc(opt.totalLbl||"الإجمالي")+'</td><td class="n">'+money(opt.total)+"</td></tr></tfoot>";return h+"</table>"}
function sect(id,icon,title,sub,total,color,inner,open){return'<section class="dc-sec" id="dcs-'+id+'"><div class="dc-sh" style="--c:'+color+'"><div class="dc-st"><span class="dc-si">'+icon+"</span><div><b>"+esc(title)+"</b>"+(sub?"<small>"+esc(sub)+"</small>":"")+'</div></div><div class="dc-sv"><span>الإجمالي</span><b>'+money(total)+" <em>"+esc(cur())+"</em></b></div></div>"+'<div class="dc-tw" data-igmx-off="1">'+inner+"</div></section>"}
/* ===== الجداول ===== */
function T_cash(D,C,pr){return table(["التاريخ","رقم السند","العميل","الخزنة","البيان","رقم القيد","المبلغ"],D.cash,function(r){return"<td>"+dmy(r.date)+'</td><td class="o">'+esc(r.no)+'</td><td class="p">'+esc(r.party)+"</td><td>"+esc(tName(r.acct))+'</td><td class="d">'+esc(r.notes||"تحصيل نقدي")+"</td><td>"+refCell(r)+"</td>"+amt(r.amount,"in")},{groupBy:function(r){return tName(r.acct)},total:C.cash,totalLbl:"إجمالي تحصيلات الخزنة",empty:"مفيش تحصيلات نقدية في الخزنة في الفترة دي"})}
function T_bank(D,C){return table(["التاريخ","رقم السند","العميل","البنك","البيان","رقم القيد","المبلغ"],D.bank,function(r){return"<td>"+dmy(r.date)+'</td><td class="o">'+esc(r.no)+'</td><td class="p">'+esc(r.party)+"</td><td>"+esc(tName(r.acct))+'</td><td class="d">'+esc(r.notes||"تحويل بنكي")+"</td><td>"+refCell(r)+"</td>"+amt(r.amount,"in")},{groupBy:function(r){return tName(r.acct)},total:C.bank,totalLbl:"إجمالي تحويلات البنوك",empty:"مفيش تحويلات بنكية من العملاء في الفترة دي"})}
function T_chq(D,C){return table(["تاريخ الاستلام","رقم السند","العميل","رقم الشيك","البنك المسحوب عليه","الاستحقاق","المكان","الحالة","رقم القيد","المبلغ"],D.chq,function(r){var e=r.e,st=CHQ_ST[e.status]||[e.status||"—","#64748b"];return"<td>"+dmy(r.date)+'</td><td class="o">'+esc(r.no)+'</td><td class="p">'+esc(r.party)+"</td><td>"+esc(e.refNo||e.chequeNo||"—")+"</td><td>"+esc(e.bankDrawn||"—")+"</td><td>"+dmy(e.dueDate||e.chequeDate||"")+"</td><td>"+esc(tName(r.acct))+"</td><td>"+badge(st[0],st[1])+"</td><td>"+refCell(r)+"</td>"+amt(r.amount,r.counted?"in":"mut")},{total:C.chq,totalLbl:"إجمالي الشيكات المستلمة (من غير المرتد والضمان)",empty:"مفيش شيكات عملاء اتستلمت في الفترة دي"})}
function T_direct(D,C){return table(["التاريخ","رقم السند","العميل","اتحوّل للمورد","البيان","رقم القيد","المبلغ"],D.direct,function(r){return"<td>"+dmy(r.date)+'</td><td class="o">'+esc(r.no)+'</td><td class="p">'+esc(r.party)+'</td><td class="p">'+esc(r.supplier||"—")+'</td><td class="d">'+esc(r.notes)+"</td><td>"+refCell(r)+"</td>"+amt(r.amount,"")},{total:C.direct,totalLbl:"إجمالي اللي العملاء حولوه للموردين مباشرة",empty:"مفيش تحويلات مباشرة من العملاء للموردين"})}
function T_inOther(D,C){return table(["التاريخ","رقم السند","الحساب / المصدر","النوع","الخزنة/البنك","البيان","رقم القيد","المبلغ"],D.inOther,function(r){return"<td>"+dmy(r.date)+'</td><td class="o">'+esc(r.no)+'</td><td class="p">'+esc(r.accName||r.party||"—")+"</td><td>"+esc(r.kind||"")+"</td><td>"+esc(tName(r.acct))+'</td><td class="d">'+esc(r.notes)+"</td><td>"+refCell(r)+"</td>"+amt(r.amount,"in")},{total:C.inOther,totalLbl:"إجمالي المقبوضات الأخرى",empty:"مفيش مقبوضات أخرى"})}
var PM={cash:"نقدي",transfer:"تحويل بنكي",bank:"شيك"};
function T_sup(D,C,supBy){return table(["التاريخ","رقم السند","المورد","طريقة الدفع","الخزنة/البنك","رقم الشيك","الحالة","البيان","رقم القيد","المبلغ"],D.sup,function(r){var e=r.e,st=e.method==="bank"?(CHQ_ST[e.status]||[e.status,"#64748b"]):null;return"<td>"+dmy(r.date)+'</td><td class="o">'+esc(r.no)+'</td><td class="p">'+esc(r.party)+"</td><td>"+esc(PM[e.method]||e.method)+"</td><td>"+esc(tName(r.acct))+"</td><td>"+esc(e.method==="bank"?(e.refNo||"—"):"—")+"</td><td>"+(st?badge(st[0],st[1]):"—")+'</td><td class="d">'+esc(r.notes)+"</td><td>"+refCell(r)+"</td>"+amt(r.amount,"out")},{groupBy:function(r){return r.e.method==="cash"?"من الخزنة (نقدي)":r.e.method==="bank"?"شيكات صادرة":"من البنك (تحويلات)"},groupSort:function(a,b){var o=["من الخزنة (نقدي)","من البنك (تحويلات)","شيكات صادرة"];return o.indexOf(a)-o.indexOf(b)},total:C.sup,totalLbl:"إجمالي مدفوعات الموردين",empty:"مفيش مدفوعات لموردين في الفترة دي"})}
function T_acc(rows,total,lbl,empty,grp){return table(["التاريخ","رقم السند","الحساب","الخزنة/البنك","البيان","رقم القيد","المبلغ"],rows,function(r){return"<td>"+dmy(r.date)+'</td><td class="o">'+esc(r.no)+'</td><td class="p">'+esc(r.accName||"—")+"</td><td>"+esc(tName(r.acct))+'</td><td class="d">'+esc(r.notes)+"</td><td>"+refCell(r)+"</td>"+amt(r.amount,"out")},{groupBy:grp?function(r){return r.grp||r.accName||"أخرى"}:null,total:total,totalLbl:lbl,empty:empty})}
function T_custOut(rows,total){return table(["التاريخ","العهدة","المستفيد","البيان","البند / الحساب","رقم القيد","المبلغ"],rows,function(r){return"<td>"+dmy(r.date)+'</td><td class="p">'+esc(r.cust)+"</td><td>"+esc(r.ben||"—")+'</td><td class="d">'+esc(r.notes)+"</td><td>"+esc(r.accName)+"</td><td>"+refCell(r)+"</td>"+amt(r.amount,"out")},{groupBy:function(r){return r.cust},total:total,totalLbl:"إجمالي المصروف من العهد",empty:"مفيش مصروف من العهد في الفترة دي"})}
function T_int(D,C){return table(["التاريخ","رقم","من","إلى","البيان","رقم القيد","المبلغ"],D.internal,function(r){return"<td>"+dmy(r.date)+'</td><td class="o">'+esc(r.no)+'</td><td class="p">'+esc(r.fromName)+'</td><td class="p">'+esc(r.toName)+'</td><td class="d">'+esc(r.notes)+"</td><td>"+refCell(r)+"</td>"+amt(r.amount,"")},{total:C.internal,totalLbl:"إجمالي التحويلات الداخلية",empty:"مفيش تحويلات داخلية"})}
function T_pos(d,forPrint){var h='<table class="dc-t dc-pos"><thead><tr><th>الخزنة / البنك</th><th>النوع</th><th>رصيد أول المدة</th><th>الوارد</th><th>المنصرف</th><th>تحويلات داخلية (صافي)</th><th>رصيد آخر المدة</th><th>غير مرحّل</th></tr></thead><tbody>';
  if(!d.shown.length)h+=noRows(8,"مفيش خزن أو بنوك برصيد أو حركة");
  d.shown.forEach(function(p){var ni=r2(p.intIn-p.intOut);h+='<tr><td class="p">'+esc(p.a.name)+(p.glOk?"":' <span class="dc-warn">⚠</span>')+"</td><td>"+(p.a.kind==="safe"?"خزنة":"بنك")+"</td>"+amt(p.open,p.open<0?"neg":"")+amt(p.inn,"in")+amt(p.out,"out")+'<td class="n">'+(Math.abs(ni)>=.005?money(ni):"—")+"</td>"+amt(p.close,"bal"+(p.close<0?" neg":""))+"<td>"+(p.unp?badge(p.unp+" حركة","#b45309"):"—")+"</td></tr>"});
  var t=d.tot,ni=r2(t.intIn-t.intOut);h+='</tbody><tfoot><tr><td colspan="2">الإجمالي</td><td class="n">'+money(t.open)+'</td><td class="n">'+money(t.inn)+'</td><td class="n">'+money(t.out)+'</td><td class="n">'+(Math.abs(ni)>=.005?money(ni):"—")+'</td><td class="n">'+money(t.close)+"</td><td>"+(t.unp||"—")+"</td></tr></tfoot></table>";return h}
function T_mix(d){var rows=[];GRP_IN.forEach(function(g){var v=d.grpIn[g[0]]||0;if(v)rows.push(["وارد",g[1],v,d.tot.inn])});GRP_OUT.forEach(function(g){var v=d.grpOut[g[0]]||0;if(v)rows.push(["منصرف",g[1],v,d.tot.out])});
  var h='<table class="dc-t"><thead><tr><th>الاتجاه</th><th>البند</th><th>النسبة</th><th>المبلغ</th></tr></thead><tbody>';if(!rows.length)h+=noRows(4);rows.forEach(function(r){h+="<tr><td>"+r[0]+'</td><td class="p">'+esc(r[1])+'</td><td class="n">'+(r[3]?Math.round(r[2]/r[3]*100):0)+'%</td><td class="n '+(r[0]==="وارد"?"in":"out")+'">'+money(r[2])+"</td></tr>"});return h+"</tbody></table>"}
/* ===== الرسوم ===== */
function compBar(title,groups,vals,total,sign){var segs=groups.filter(function(g){return(vals[g[0]]||0)>0});
  var bar=total>0?segs.map(function(g){var p=vals[g[0]]/total*100;return'<i style="width:'+p.toFixed(2)+"%;background:"+g[2]+'" title="'+esc(g[1])+": "+money(vals[g[0]])+'"></i>'}).join(""):'<i class="z" style="width:100%"></i>';
  return'<div class="dc-comp"><div class="dc-ch"><b>'+esc(title)+"</b><span>"+sign+money(total)+'</span></div><div class="dc-bar">'+bar+'</div><div class="dc-lg">'+(segs.length?segs.map(function(g){var v=vals[g[0]];return'<span><i style="background:'+g[2]+'"></i>'+esc(g[1])+" <b>"+money(v)+"</b> <em>"+Math.round(v/total*100)+"%</em></span>"}).join(""):'<span class="mut">مفيش حركة</span>')+"</div></div>"}
function trendSvg(d){var keys=[],k=d.from;var guard=0;while(k<=d.to&&guard<400){keys.push(k);k=addDays(k,1);guard++}
  if(keys.length<2)return"";if(keys.length>92)keys=keys.slice(-92);
  var mx=1;keys.forEach(function(x){var v=d.days[x]||{i:0,o:0};mx=Math.max(mx,v.i,v.o)});
  var W=Math.max(560,keys.length*22),H=190,mid=95,bw=Math.max(4,Math.min(14,(W-40)/keys.length*0.36)),step=(W-40)/keys.length;
  var s='<svg viewBox="0 0 '+W+" "+H+'" width="'+W+'" height="'+H+'" class="dc-svg" role="img"><line x1="20" x2="'+(W-20)+'" y1="'+mid+'" y2="'+mid+'" stroke="#cbd5e1"/>';
  keys.forEach(function(x,i){var v=d.days[x]||{i:0,o:0},cx=W-20-step*(i+.5),hi=v.i/mx*80,ho=v.o/mx*80;
    if(hi>0)s+='<rect x="'+(cx-bw/2)+'" y="'+(mid-hi)+'" width="'+bw+'" height="'+hi+'" rx="2" fill="#15803d"><title>'+dmy(x)+" وارد "+money(v.i)+"</title></rect>";
    if(ho>0)s+='<rect x="'+(cx-bw/2)+'" y="'+(mid)+'" width="'+bw+'" height="'+ho+'" rx="2" fill="#b91c1c"><title>'+dmy(x)+" منصرف "+money(v.o)+"</title></rect>";
    if(keys.length<=16||i%Math.ceil(keys.length/16)===0)s+='<text x="'+cx+'" y="'+(H-2)+'" font-size="10" text-anchor="middle" fill="#64748b">'+dm(x)+"</text>"});
  s+='<text x="'+(W-22)+'" y="12" font-size="10" text-anchor="end" fill="#15803d">▲ وارد</text><text x="'+(W-22)+'" y="'+(H-16)+'" font-size="10" text-anchor="end" fill="#b91c1c">▼ منصرف</text></svg>';
  return'<div class="dc-card dc-trend"><div class="dc-ch"><b>الوارد والمنصرف يوم بيوم</b><span>'+keys.length+' يوم</span></div><div class="dc-tw" data-igmx-off="1">'+s+"</div></div>"}
function accCards(d){if(!d.shown.length)return"";var mx=1;d.shown.forEach(function(p){mx=Math.max(mx,p.inn,p.out)});
  return'<div class="dc-accs">'+d.shown.map(function(p){var ni=r2(p.intIn-p.intOut);return'<div class="dc-acc '+(p.a.kind)+'"><div class="t"><span>'+(p.a.kind==="safe"?"🗄":"🏦")+" "+esc(p.a.name)+"</span>"+(p.unp?badge(p.unp+" غير مرحّل","#b45309"):"")+'</div><div class="cl'+(p.close<0?" neg":"")+'">'+money(p.close)+"<em> "+esc(cur())+'</em></div><div class="op">أول المدة '+money(p.open)+(Math.abs(ni)>=.005?" · تحويلات "+(ni>0?"+":"")+money(ni):"")+'</div><div class="br"><span class="l">وارد</span><span class="tr"><i class="g" style="width:'+(p.inn/mx*100).toFixed(1)+'%"></i></span><b class="in">'+mShort(p.inn)+'</b></div><div class="br"><span class="l">منصرف</span><span class="tr"><i class="r" style="width:'+(p.out/mx*100).toFixed(1)+'%"></i></span><b class="out">'+mShort(p.out)+"</b></div></div>"}).join("")+"</div>"}
/* ===== الشاشة ===== */
function acctOptions(){var a=allAccounts(),v=F.acct||"",o='<option value="">كل الخزن والبنوك</option><option value="safe"'+(v==="safe"?" selected":"")+'>الخزن بس</option><option value="bank"'+(v==="bank"?" selected":"")+">البنوك بس</option>";
  a.forEach(function(x){var k=accKey(x.kind,x.code);o+='<option value="'+esc(k)+'"'+(v===k?" selected":"")+">"+(x.kind==="safe"?"🗄 ":"🏦 ")+esc(x.name)+"</option>"});return o}
function partyList(){var s=new Set;(state.treasuryEntries||[]).forEach(function(e){if(e&&(e.customer||e.supplier))s.add(e.customer||e.supplier)});return Array.from(s).sort(function(a,b){return String(a).localeCompare(String(b),"ar")})}
window.viewDailyCash=function(){
  return'<div class="dcr" dir="rtl"><style>'+CSS+'</style><div class="dc-head"><div class="dc-tt"><h1>💵 متحصلات ومدفوعات اليوم</h1><div class="dc-sub2">التدفق النقدي اليومي: رصيد كل خزنة وبنك، المتحصلات من العملاء (خزنة، بنك، شيكات)، والمدفوعات للموردين والمصروفات والعهد — التقرير قراءة بس</div></div><div class="dc-acts">'+
  '<button type="button" class="dc-btn" onclick="dcashExport(\'pdf\')">🖨 عرض / PDF</button><button type="button" class="dc-btn gold" onclick="dcashExport(\'excel\')">⬇ Excel</button><button type="button" class="dc-btn" onclick="dcashRefresh()" title="إعادة تحميل الأرصدة من الأستاذ العام">⟳ تحديث</button></div></div>'+
  '<div class="dc-f"><div class="dc-quick">'+QUICK.map(function(q){return'<button type="button" class="dc-qb'+(F.quick===q[0]?" on":"")+'" onclick="dcashQuick(\''+q[0]+'\')">'+q[1]+"</button>"}).join("")+'</div><div class="dc-fg">'+
  '<div class="fld"><label>بداية الفترة</label><input type="date" class="inp" id="dcFrom" value="'+esc(F.from)+'" onchange="dcashSet(\'from\',this.value)"></div>'+
  '<div class="fld"><label>نهاية الفترة</label><input type="date" class="inp" id="dcTo" value="'+esc(F.to)+'" onchange="dcashSet(\'to\',this.value)"></div>'+
  '<div class="fld"><label>الخزنة / البنك</label><select class="inp" id="dcAcct" onchange="dcashSet(\'acct\',this.value)">'+acctOptions()+"</select></div>"+
  '<div class="fld"><label>بحث</label><input class="inp" id="dcQ" list="dcParties" value="'+esc(F.q)+'" placeholder="اكتب اسم أو رقم…" oninput="dcashQ(this.value)"><datalist id="dcParties">'+partyList().map(function(p){return'<option value="'+esc(p)+'">'}).join("")+"</datalist></div>"+
  '<div class="fld"><label>الحركات غير المرحّلة</label><select class="inp" id="dcUnp" onchange="dcashSet(\'unposted\',this.value)"><option value="show"'+(F.unposted!=="hide"?" selected":"")+'>تظهر بعلامة «غير مرحّل»</option><option value="hide"'+(F.unposted==="hide"?" selected":"")+">المرحّل بس (زي الحسابات العامة)</option></select></div>"+
  '<div class="fld"><label>الحسابات الصفرية</label><select class="inp" id="dcZero" onchange="dcashSet(\'zero\',this.value)"><option value="hide"'+(F.zero!=="show"?" selected":"")+'>إخفاء اللي ملهاش رصيد ولا حركة</option><option value="show"'+(F.zero==="show"?" selected":"")+">عرض الكل</option></select></div>"+
  '</div></div><div id="dcashResults"><div class="dc-loading">جاري تجهيز التقرير…</div></div></div>'};
var tok=0;
window.renderDailyCash=function(){var el=document.getElementById("dcashResults");if(!el)return;var my=++tok;
  draw(el);
  var need=!glFresh()||!ACC.map||ACC.co!==coKey()||!cuFresh();if(need){(async function(){try{await Promise.all([loadAccMap(),loadGL(false),loadCust(false)])}catch(e){console.warn(e)}if(my===tok&&document.getElementById("dcashResults")===el)draw(el)})()}};
function draw(el){var d=compute(),C=d.C,cu=esc(cur()),loading=!glFresh();
  var period=d.single?(dayName(d.from)+" "+dmy(d.from)):("من "+dmy(d.from)+" إلى "+dmy(d.to));
  var net=r2(d.tot.inn-d.tot.out);
  var k=function(lbl,val,cls,sub){return'<div class="dc-k '+(cls||"")+'"><span>'+lbl+'</span><b>'+val+"</b>"+(sub?"<small>"+sub+"</small>":"")+"</div>"};
  var h=dayBanner(d)+'<div class="dc-per"><span>'+esc(coName())+"</span>"+(F.acct?'<span class="dc-chip">'+esc(F.acct==="safe"?"الخزن بس":F.acct==="bank"?"البنوك بس":tName(F.acct.split(":").slice(1).join(":")))+"</span>":"")+(F.q?'<span class="dc-chip">بحث: '+esc(F.q)+"</span>":"")+(F.unposted==="hide"?'<span class="dc-chip">المرحّل بس</span>':"")+(loading?'<span class="dc-chip ld">⏳ بيحمّل أرصدة الأستاذ العام…</span>':"")+"</div>";
  h+='<div class="dc-kpis">'+k("رصيد أول المدة",money(d.tot.open),"","خزن وبنوك · "+cu)+k("إجمالي الوارد",money(d.tot.inn),"in","فلوس دخلت فعلاً · "+cu)+k("إجمالي المنصرف",money(d.tot.out),"out","فلوس خرجت فعلاً · "+cu)+k("صافي التدفق",(net>0?"+":"")+money(net),net<0?"out":"in",net<0?"المنصرف أكبر":"الوارد أكبر")+k("رصيد آخر المدة",money(d.tot.close),"gold"+(d.tot.close<0?" neg":""),"خزن وبنوك · "+cu)+"</div>";
  h+='<div class="dc-kpis s">'+k("متحصلات العملاء",money(C.coll),"","خزنة "+mShort(C.cash)+" · بنك "+mShort(C.bank)+" · شيكات "+mShort(C.chq))+k("مدفوعات الموردين",money(C.sup),"","خزنة "+mShort(C.supCash)+" · بنك "+mShort(C.supBank)+" · شيكات "+mShort(C.supChq))+k("المصروفات",money(C.exp),"")+k("العهد والسلف",money(C.custody),"","اتصرف للعهد من الخزنة/البنك")+k("مصروف من العهد",money(C.custOut),"",d.cust.length+" حركة من فلوس العهدة")+k("شيكات في الحافظة",money(C.chqPort),"",C.chqPortN+" شيك لسه متحصلتش")+k("محوّل مباشرة للموردين",money(C.direct),"","من العملاء للموردين بدون ما يدخل حساباتنا")+"</div>";
  if(d.tot.unp||d.unpDocs)h+='<div class="dc-note warn">⚠ فيه '+(d.unpDocs||d.tot.unp)+" حركة في الفترة دي لسه متترحلتش على الحسابات العامة — ظاهرة بعلامة «غير مرحّل» وداخلة في الأرصدة. لو عايز الأرصدة زي الحسابات العامة اختار «المرحّل بس».</div>";
  if(GL.err)h+='<div class="dc-note warn">⚠ مقدرتش أقرأ قيود الأستاذ العام لكل الحسابات ('+esc(GL.err)+')، فالأرصدة ممكن تكون ناقصة القيود اليدوية. اضغط «تحديث».</div>';
  h+='<div class="dc-grid2"><div class="dc-card">'+compBar("الوارد حسب النوع",GRP_IN,d.grpIn,d.tot.inn,"+ ")+compBar("المنصرف حسب النوع",GRP_OUT,d.grpOut,d.tot.out,"− ")+'</div>'+
    '<div class="dc-card"><div class="dc-ch"><b>مركز النقدية</b><span>رصيد آخر المدة '+money(d.tot.close)+"</span></div>"+accCards(d)+"</div></div>";
  h+=trendSvg(d);
  h+='<section class="dc-sec"><div class="dc-sh" style="--c:#0f2a52"><div class="dc-st"><span class="dc-si">🏦</span><div><b>رصيد كل خزنة وبنك</b><small>أول المدة + الوارد − المنصرف ± التحويلات الداخلية = آخر المدة</small></div></div><div class="dc-sv"><span>آخر المدة</span><b>'+money(d.tot.close)+" <em>"+cu+'</em></b></div></div><div class="dc-tw" data-igmx-off="1">'+T_pos(d)+"</div></section>";
  h+='<h3 class="dc-h">💰 المتحصلات من العملاء</h3>';
  h+=sect("cash","🗄","تحصيلات الخزنة (نقدي)",D_count(d.D.cash),C.cash,"#0f766e",T_cash(d.D,C));
  h+=sect("bank","🏦","تحصيلات البنك (تحويلات)",D_count(d.D.bank),C.bank,"#1d4ed8",T_bank(d.D,C));
  h+=sect("chq","🧾","الشيكات المستلمة",D_count(d.D.chq)+(d.D.chq.length&&C.chqAll!==C.chq?" · المرتد والضمان ظاهرين بخط باهت ومش داخلين في الإجمالي":""),C.chq,"#7c3aed",T_chq(d.D,C));
  h+='<div class="dc-gt"><span>إجمالي المتحصلات من العملاء (خزنة + بنك + شيكات)</span><b>'+money(C.coll)+" <em>"+cu+"</em></b></div>";
  if(d.D.direct.length)h+=sect("direct","🔀","محصّل ومحوّل مباشرة للموردين",D_count(d.D.direct)+" · مش داخل الخزنة ولا البنك",C.direct,"#64748b",T_direct(d.D,C));
  if(d.D.inOther.length)h+=sect("inother","➕","مقبوضات أخرى (مش من عملاء)",D_count(d.D.inOther),C.inOther,"#b45309",T_inOther(d.D,C));
  h+='<h3 class="dc-h out">📤 المدفوعات</h3>';
  h+=sect("sup","🏭","مدفوعات الموردين",D_count(d.D.sup)+(d.D.sup.length?" · خزنة "+money(C.supCash)+" · بنك "+money(C.supBank)+" · شيكات "+money(C.supChq):""),C.sup,"#b91c1c",T_sup(d.D,C,d.supBy));
  h+=sect("exp","🧾","المصروفات",D_count(d.D.exp),C.exp,"#c2410c",T_acc(d.D.exp,C.exp,"إجمالي المصروفات","مفيش مصروفات في الفترة دي",true));
  h+=sect("custody","👤","العهد والسلف",D_count(d.D.custody),C.custody,"#a16207",T_acc(d.D.custody,C.custody,"إجمالي العهد والسلف","مفيش عهد أو سلف في الفترة دي",false));
  if(!F.acct)h+=sect("custout","🧾","المصروف من العهد",D_count(d.cust)+" · اتدفع من فلوس العهدة نفسها، مش خارج من خزنة ولا بنك فمش داخل في المنصرف",C.custOut,"#92400e",T_custOut(d.cust,C.custOut));
  if(d.D.outOther.length)h+=sect("outother","➖","مدفوعات أخرى",D_count(d.D.outOther),C.outOther,"#6b7280",T_acc(d.D.outOther,C.outOther,"إجمالي المدفوعات الأخرى","",false));
  h+='<div class="dc-gt out"><span>إجمالي المدفوعات (موردين + مصروفات + عهد + أخرى)</span><b>'+money(C.pay)+" <em>"+cu+"</em></b></div>";
  if(d.D.internal.length)h+=sect("int","🔁","تحويلات داخلية بين الخزن والبنوك",D_count(d.D.internal)+" · مش داخلة في الوارد والمنصرف",C.internal,"#334155",T_int(d.D,C));
  var man=manualRows(d);if(man.length)h+=sect("manual","📝","قيود يدوية على الخزن والبنوك",man.length+" قيد مش مربوط بسند تحصيل أو دفع",r2(man.reduce(function(t,r){return t+(r.incoming?r.amount:-r.amount)},0)),"#475569",T_manual(man));
  h+='<div class="dc-note">الأرصدة محسوبة بنفس طريقة «ملخص أرصدة البنوك» و«كشف حساب بنك/خزينة»: رصيد الأستاذ الأساسي + كل سندات التحصيل والدفع والتحويلات + أي قيد يدوي على حساب الخزنة أو البنك. الشيكات بتدخل البنك يوم تحصيلها، والشيكات اللي لسه في الحافظة ظاهرة في قسم الشيكات بس. التقرير ده للعرض بس ومش بيغيّر أي بيانات.</div>';
  el.innerHTML=h}
function D_count(a){return a.length+" حركة"}
function manualRows(d){var out=[],from=d.from,to=d.to;d.accs.forEach(function(a){var g=GL.map[accKey(a.kind,a.code)];if(!g)return;(g.manual||[]).forEach(function(m){if(m.date>=from&&m.date<=to)out.push({date:m.date,no:m.no,acct:a.code,accName:a.name,notes:m.desc,amount:Math.abs(m.net),incoming:m.net>0,posted:true,ref:m.no})})});return out}
function T_manual(rows){return table(["التاريخ","رقم القيد","الخزنة/البنك","البيان","الاتجاه","المبلغ"],rows,function(r){return"<td>"+dmy(r.date)+'</td><td class="o">'+esc(r.no)+'</td><td class="p">'+esc(r.accName)+'</td><td class="d">'+esc(r.notes)+"</td><td>"+(r.incoming?badge("وارد","#15803d"):badge("منصرف","#b91c1c"))+"</td>"+amt(r.amount,r.incoming?"in":"out")},{})}
window.dcashSet=function(k,v){F[k]=v;if(k==="from"||k==="to"){F.quick="custom";if(F.from&&F.to&&F.from>F.to){if(k==="from")F.to=F.from;else F.from=F.to}}save();if(k==="from"||k==="to"){var q=document.querySelectorAll(".dc-qb");q.forEach(function(b){b.classList.remove("on")});var a=document.getElementById("dcFrom"),b2=document.getElementById("dcTo");if(a&&a.value!==F.from)a.value=F.from;if(b2&&b2.value!==F.to)b2.value=F.to}renderDailyCash()};
var qT=0;window.dcashQ=function(v){F.q=v;clearTimeout(qT);qT=setTimeout(function(){renderDailyCash()},250)};
window.dcashQuick=function(k){applyQuick(k);save();try{go("dailyCash")}catch(e){renderDailyCash()}};
window.dcashRefresh=function(){GL.at=0;CU.at=0;ACC.map=null;renderDailyCash();T("بيحدّث الأرصدة من الأستاذ العام…","ok")};
/* ===== الطباعة والإكسل ===== */
function logoOf(){try{return window.coLogoCur&&window.coLogoCur()||""}catch(e){return""}}
function proHtml(o){try{if(typeof igProReportHtml==="function"){var h=igProReportHtml(o),l=logoOf();if(l)h=h.replace('<span class="emoji">'+o.emoji+"</span>",'<img src="'+esc(l)+'" alt="" style="height:40px;max-width:96px;object-fit:contain;background:#fff;border-radius:6px;padding:2px">');return h}}catch(e){console.warn(e)}
  return'<!DOCTYPE html><html lang="ar" dir="rtl"><head><meta charset="UTF-8"><title>'+esc(o.title)+"</title></head><body><h2>"+esc(o.title)+"</h2><p>"+esc((o.filters||[]).join(" · "))+"</p>"+o.tableHtml+"</body></html>"}
var PCSS='<style>.dcp{font-size:12px}.dcp .pday{display:flex;align-items:center;gap:16px;background:#0f2a52;color:#fff;border-radius:8px;padding:10px 16px;margin:4px 0 10px;border-bottom:3px solid #d4a017}.dcp .pdn{font-size:28px;font-weight:900;color:#f5c453;padding-left:16px;border-left:2px solid rgba(245,196,83,.5);line-height:1.1}.dcp .pdd b{display:block;font-size:18px;font-weight:900}.dcp .pdd span{display:block;font-size:12px;color:#cbd5e1;font-weight:700}.dcp .pdr small{display:block;font-size:10px;color:#cbd5e1}.dcp .pdr b{display:block;font-size:18px;color:#f5c453;font-weight:900}.dcp .pdr span{display:block;font-size:11.5px;color:#e2e8f0;font-weight:700}.dcp .par{font-size:20px;color:#f5c453;font-weight:900}.dcp .pdc{margin-right:auto;text-align:left;font-size:11.5px;color:#e2e8f0;font-weight:700;line-height:1.5}.dcp .pdc b{font-size:18px;color:#fff}.dcp table.psum{width:100%;border-collapse:separate;border-spacing:0;margin:0 0 4px}.dcp table.psum td{border:1px solid #dbe3ee;border-radius:8px;padding:8px 10px;text-align:center;background:#f8fafc}.dcp table.psum td.op{border:0;background:none;font-size:20px;font-weight:900;color:#94a3b8;width:22px;padding:0}.dcp table.psum small{display:block;font-size:10.5px;color:#64748b;font-weight:800;margin-bottom:2px}.dcp table.psum b{font-size:16px;font-weight:900;color:#0f2a52;direction:ltr;display:inline-block}.dcp table.psum td.in{background:#f0fdf4;border-color:#bbf7d0}.dcp table.psum td.in b{color:#15803d}.dcp table.psum td.out{background:#fef2f2;border-color:#fecaca}.dcp table.psum td.out b{color:#b91c1c}.dcp table.psum td.cl{background:#fef9e7;border-color:#f0c14b}.dcp table.psum b.neg{color:#b91c1c}.dcp .pnet{text-align:center;font-size:11.5px;color:#475569;font-weight:800;margin:2px 0 6px}.dcp .pnet span{unicode-bidi:isolate;direction:ltr}.dcp b.in{color:#15803d}.dcp b.out{color:#b91c1c}.dcp .ps{display:flex;align-items:center;gap:8px;background:#0f2a52;color:#fff;border-radius:6px;padding:6px 10px;margin:16px 0 6px;page-break-after:avoid;break-after:avoid}.dcp .ps .pn{background:#d4a017;color:#0f2a52;border-radius:50%;width:20px;height:20px;display:inline-flex;align-items:center;justify-content:center;font-weight:900;font-size:11.5px;flex:0 0 20px}.dcp .ps b{font-size:13.5px;font-weight:900;color:#f5c453}.dcp .ps small{font-size:10.5px;color:#cbd5e1;font-weight:700}.dcp .ps em{margin-right:auto;font-style:normal;font-weight:900;font-size:13px;color:#fff;direction:ltr}.dcp .pss{display:flex;align-items:center;gap:8px;border-right:4px solid #d4a017;background:#f8fafc;border-radius:4px;padding:4px 10px;margin:10px 0 4px;page-break-after:avoid;break-after:avoid}.dcp .pss b{font-size:12.5px;color:#0f2a52;font-weight:900}.dcp .pss small{font-size:10.5px;color:#64748b;font-weight:700}.dcp .pss em{margin-right:auto;font-style:normal;font-weight:900;color:#0f2a52;font-size:12.5px;direction:ltr}.dcp .p2{display:flex;gap:10px;align-items:flex-start}.dcp .p2>div{flex:1 1 0;min-width:0}.dcp table.pmini td.p{text-align:right!important}.dcp table.pmini tr.pt td{background:#eef3f9!important;font-weight:900;color:#0f2a52}.dcp .pex{display:flex;flex-wrap:wrap;gap:6px 10px;justify-content:center;background:#fffbeb;border:1px solid #fde68a;border-radius:6px;padding:6px 10px;margin:8px 0 0;font-size:11px;color:#78350f;font-weight:700}.dcp .pex span{color:#d4a017}.dcp .pex b{direction:ltr;display:inline-block}.dcp table{width:100%;page-break-inside:auto}.dcp tr{page-break-inside:avoid;break-inside:avoid}.dcp td.p{text-align:right!important;font-weight:800}.dcp td.d{white-space:normal!important;text-align:right!important;max-width:260px;font-weight:600;color:#475569!important}.dcp td.in{color:#15803d!important}.dcp td.out{color:#b91c1c!important}.dcp td.neg{color:#b91c1c!important}.dcp td.bal{background:#fef9e7!important;font-weight:900}.dcp tr.dc-gh td{background:#eef3f9!important;color:#0f2a52!important;text-align:right!important;font-weight:900}.dcp tr.dc-sub td{background:#fef3c7!important;color:#78350f!important;font-weight:900}.dcp tr.dc-sub td:first-child{text-align:right!important}.dcp tr.dc-x td{color:#9ca3af!important;text-decoration:line-through}.dcp tr.dc-empty td{color:#9ca3af!important;font-weight:600}.dcp tfoot td,.dcp td.n{unicode-bidi:plaintext}.dcp tfoot td:not(:first-child){text-align:center!important}.dcp .dc-bdg{display:inline-block;border:1px solid;border-radius:10px;padding:0 6px;font-size:9.5px;font-weight:800}.dcp tfoot td:first-child{text-align:right}.dcp .dc-none{color:#94a3b8;font-size:11px;font-weight:700;padding:5px 10px;border:1px dashed #e2e8f0;border-radius:6px;margin:4px 0}@media print{.dcp .ps{-webkit-print-color-adjust:exact;print-color-adjust:exact}.dcp .pday,.dcp table.psum td{-webkit-print-color-adjust:exact;print-color-adjust:exact}}</style>';
function printBody(d){var C=d.C,cu=esc(cur()),net=r2(d.tot.inn-d.tot.out),h='<div class="dcp">',n=0;
  var sec=function(t,sub,tot){n++;return'<div class="ps"><span class="pn">'+n+'</span><b>'+esc(t)+"</b> "+(sub?"<small>"+esc(sub)+"</small> ":"")+(tot!=null?'<em>'+money(tot)+" "+cu+"</em>":"")+"</div>"};
  var sub=function(t,cnt,tot){return'<div class="pss"><b>'+esc(t)+"</b> <small>"+cnt+" حركة</small> <em>"+money(tot)+"</em></div>"};
  var line=function(lbl,cnt,v,cls,strong){return"<tr"+(strong?' class="pt"':"")+'><td class="p">'+lbl+"</td><td>"+(cnt==null?"":cnt)+'</td><td class="n '+(cls||"")+'">'+money(v)+"</td></tr>"};
  /* اليوم */
  if(d.single)h+='<div class="pday"><div class="pdn">'+esc(dayName(d.from))+'</div><div class="pdd"><b>'+esc(longDate(d.from))+"</b><span>"+esc(dmy(d.from))+'</span></div><div class="pdc">'+esc(coName())+"</div></div>";
  else h+='<div class="pday"><div class="pdr"><small>من</small><b>'+esc(dayName(d.from))+"</b><span>"+esc(longDate(d.from))+" · "+esc(dmy(d.from))+'</span></div><div class="par">←</div><div class="pdr"><small>إلى</small><b>'+esc(dayName(d.to))+"</b><span>"+esc(longDate(d.to))+" · "+esc(dmy(d.to))+'</span></div><div class="pdc"><b>'+dayCount(d.from,d.to)+"</b> يوم<br>"+esc(coName())+"</div></div>";
  /* الخلاصة */
  h+='<table class="psum"><tr><td><small>رصيد أول المدة</small><b'+(d.tot.open<0?' class="neg"':"")+">"+money(d.tot.open)+'</b></td><td class="op">+</td><td class="in"><small>الوارد</small><b>'+money(d.tot.inn)+'</b></td><td class="op">−</td><td class="out"><small>المنصرف</small><b>'+money(d.tot.out)+'</b></td><td class="op">=</td><td class="cl"><small>رصيد آخر المدة</small><b'+(d.tot.close<0?' class="neg"':"")+">"+money(d.tot.close)+'</b></td></tr></table><div class="pnet">صافي حركة الفترة: <b class="'+(net<0?"out":"in")+'"><span dir="ltr">'+(net>0?"+":"")+money(net)+"</span> "+cu+"</b></div>";
  /* 1 الأرصدة */
  h+=sec("أرصدة الخزن والبنوك","أول المدة + الوارد − المنصرف = آخر المدة",d.tot.close)+T_pos(d,true);
  /* 2 ملخص الوارد والمنصرف */
  var tin='<table class="rprt-tbl dc-t pmini"><thead><tr><th>المتحصلات والوارد</th><th>عدد</th><th>المبلغ</th></tr></thead><tbody>'+line("تحصيل نقدي بالخزنة",d.D.cash.length,C.cash,"in")+line("تحويلات بنكية من العملاء",d.D.bank.length,C.bank,"in")+line("شيكات عملاء محصّلة",d.D.chq.filter(function(x){return x.counted!==false}).length,C.chq,"in")+line("إجمالي المتحصلات من العملاء","",C.coll,"in",true)+line("مقبوضات أخرى",d.D.inOther.length,C.inOther,"in")+'</tbody><tfoot><tr><td>إجمالي الوارد للخزن والبنوك</td><td></td><td class="n">'+money(d.tot.inn)+"</td></tr></tfoot></table>";
  var tout='<table class="rprt-tbl dc-t pmini"><thead><tr><th>المدفوعات والمنصرف</th><th>عدد</th><th>المبلغ</th></tr></thead><tbody>'+line("الموردين — نقدي",d.supBy.cash.length,C.supCash,"out")+line("الموردين — تحويلات",d.supBy.transfer.length,C.supBank,"out")+line("الموردين — شيكات",d.supBy.bank.length,C.supChq,"out")+line("إجمالي مدفوعات الموردين","",C.sup,"out",true)+line("المصروفات",d.D.exp.length,C.exp,"out")+line("العهد والسلف (من الخزنة/البنك)",d.D.custody.length,C.custody,"out")+line("مدفوعات أخرى",d.D.outOther.length,C.outOther,"out")+'</tbody><tfoot><tr><td>إجمالي المنصرف من الخزن والبنوك</td><td></td><td class="n">'+money(d.tot.out)+"</td></tr></tfoot></table>";
  h+=sec("ملخص الوارد والمنصرف",null,null)+'<div class="p2"><div>'+tin+"</div><div>"+tout+"</div></div>";
  var ex=[];if(C.direct)ex.push("محوّل من العملاء للموردين مباشرة (مش داخل حساباتنا): <b>"+money(C.direct)+"</b>");if(!F.acct)ex.push("مصروف من فلوس العهد (مش من خزنة ولا بنك): <b>"+money(C.custOut)+"</b>");if(C.chqPort)ex.push("شيكات في الحافظة لسه متحصلتش: <b>"+money(C.chqPort)+"</b> ("+C.chqPortN+")");
  if(ex.length)h+='<div class="pex">'+ex.join("<span>·</span>")+"</div>";
  /* 3 تفاصيل المتحصلات */
  h+=sec("تفاصيل المتحصلات من العملاء","خزنة · بنك · شيكات",C.coll);
  var any=0;if(d.D.cash.length){any=1;h+=sub("تحصيلات الخزنة (نقدي)",d.D.cash.length,C.cash)+T_cash(d.D,C)}
  if(d.D.bank.length){any=1;h+=sub("تحصيلات البنك (تحويلات)",d.D.bank.length,C.bank)+T_bank(d.D,C)}
  if(d.D.chq.length){any=1;h+=sub("الشيكات المستلمة",d.D.chq.length,C.chq)+T_chq(d.D,C)}
  if(!any)h+='<div class="dc-none">مفيش متحصلات من العملاء في الفترة دي</div>';
  if(d.D.direct.length)h+=sub("محصّل ومحوّل مباشرة للموردين",d.D.direct.length,C.direct)+T_direct(d.D,C);
  if(d.D.inOther.length)h+=sub("مقبوضات أخرى (مش من عملاء)",d.D.inOther.length,C.inOther)+T_inOther(d.D,C);
  /* 4 تفاصيل المدفوعات */
  h+=sec("تفاصيل المدفوعات","موردين · مصروفات · عهد",C.pay);any=0;
  if(d.D.sup.length){any=1;h+=sub("مدفوعات الموردين",d.D.sup.length,C.sup)+T_sup(d.D,C,d.supBy)}
  if(d.D.exp.length){any=1;h+=sub("المصروفات",d.D.exp.length,C.exp)+T_acc(d.D.exp,C.exp,"إجمالي المصروفات","",true)}
  if(d.D.custody.length){any=1;h+=sub("العهد والسلف (من الخزنة/البنك)",d.D.custody.length,C.custody)+T_acc(d.D.custody,C.custody,"إجمالي العهد والسلف","",false)}
  if(d.D.outOther.length){any=1;h+=sub("مدفوعات أخرى",d.D.outOther.length,C.outOther)+T_acc(d.D.outOther,C.outOther,"إجمالي المدفوعات الأخرى","",false)}
  if(!any)h+='<div class="dc-none">مفيش مدفوعات من الخزن والبنوك في الفترة دي</div>';
  /* 5 المصروف من العهد */
  if(!F.acct){h+=sec("المصروف من العهد","اتدفع من فلوس العهدة نفسها، مش خارج من خزنة ولا بنك",C.custOut);h+=d.cust.length?T_custOut(d.cust,C.custOut):'<div class="dc-none">مفيش مصروف من العهد في الفترة دي</div>'}
  /* 6 أخرى */
  var man=manualRows(d);if(d.D.internal.length||man.length){h+=sec("حركات بين الخزن والبنوك وقيود يدوية",null,null);if(d.D.internal.length)h+=sub("تحويلات داخلية (مش داخلة في الوارد والمنصرف)",d.D.internal.length,C.internal)+T_int(d.D,C);if(man.length)h+='<div class="pss"><b>قيود يدوية على الخزن والبنوك</b><small>'+man.length+" قيد</small></div>"+T_manual(man)}
  return (h+"</div>").replace(/class="dc-t/g,'class="rprt-tbl dc-t').replace(/class="rprt-tbl rprt-tbl/g,'class="rprt-tbl')}
window.dcashExport=async function(fmt){try{if(!glFresh()||!cuFresh()){T("بيحمّل الأرصدة من الأستاذ العام…","ok");await Promise.all([loadAccMap(),loadGL(false),loadCust(false)])}}catch(e){}
  var d=compute(),C=d.C,cu=cur(),period=d.single?("يوم "+dayName(d.from)+" "+dmy(d.from)):("من "+dayName(d.from)+" "+dmy(d.from)+" إلى "+dayName(d.to)+" "+dmy(d.to));
  var filters=["الفترة: "+period];if(F.acct)filters.push(F.acct==="safe"?"الخزن بس":F.acct==="bank"?"البنوك بس":tName(F.acct.split(":").slice(1).join(":")));if(F.q)filters.push("بحث: "+F.q);filters.push(F.unposted==="hide"?"المرحّل بس":"شامل غير المرحّل");
  var net=r2(d.tot.inn-d.tot.out);
  var kpis=[{lbl:"رصيد أول المدة",val:money(d.tot.open),color:"#0f2a52"},{lbl:"إجمالي الوارد",val:money(d.tot.inn),color:"#15803d"},{lbl:"إجمالي المنصرف",val:money(d.tot.out),color:"#b91c1c"},{lbl:"صافي التدفق",val:(net>0?"+":"")+money(net),color:net<0?"#b91c1c":"#15803d"},{lbl:"رصيد آخر المدة",val:money(d.tot.close),color:"#d4a017"},{lbl:"متحصلات العملاء",val:money(C.coll),color:"#1d4ed8"},{lbl:"مدفوعات الموردين",val:money(C.sup),color:"#b91c1c"},{lbl:"المصروفات",val:money(C.exp),color:"#c2410c"},{lbl:"العهد والسلف",val:money(C.custody),color:"#a16207"}];
  var html=proHtml({emoji:"💵",title:"تقرير المتحصلات والمدفوعات اليومية",titleEn:"DAILY CASH REPORT",sub:period,filters:filters,kpis:[],tableHtml:PCSS+printBody(d),note:"الأرصدة بنفس طريقة كشف حساب البنك والخزينة (الأستاذ العام + السندات) — "+coName()+" — "+(new Date).toLocaleString("en-GB")});
  var nm="متحصلات_ومدفوعات_"+(d.single?d.from:d.from+"_"+d.to);
  if(fmt==="excel"){try{igSaveXlsx(html,typeof igSafeFileName==="function"?igSafeFileName(nm):nm);T("تم تجهيز ملف Excel","ok")}catch(e){T("مقدرتش أعمل ملف Excel: "+(e&&e.message||e),"err")}}else openReportPreview(html,"تقرير المتحصلات والمدفوعات اليومية",typeof igSafeFileName==="function"?igSafeFileName(nm):nm)};
/* ===== التنسيق ===== */
var CSS=[
".dcr{color:#1f2937}",
".dcr .dc-head{display:flex;align-items:flex-start;justify-content:space-between;gap:12px;flex-wrap:wrap;margin:2px 0 10px;padding:0 0 8px;border-bottom:2px solid #d4a017}",
".dcr .dc-tt{min-width:0;flex:1 1 420px}.dcr .dc-tt h1{margin:0;font-size:20px;font-weight:900;color:#0f2a52;line-height:1.35}",
".dcr .dc-sub2{color:#64748b;font-size:12px;margin-top:3px;max-width:760px;line-height:1.7;font-weight:600}",
".dcr .dc-acts{display:flex;gap:6px;flex-wrap:wrap;align-items:center}",
".dcr .dc-btn{border:1px solid #cbd5e1;background:#fff;color:#0f2a52;border-radius:9px;padding:7px 13px;font:inherit;font-size:12.5px;font-weight:800;cursor:pointer;white-space:nowrap}.dcr .dc-btn:hover{background:#f1f5f9}.dcr .dc-btn.gold{background:#0f2a52;color:#f5c453;border-color:#0f2a52}",
".dcr .dc-f{background:#fff;border:1px solid #e2e8f0;border-radius:12px;padding:10px 12px;box-shadow:0 1px 2px rgba(15,42,82,.05)}",
".dcr .dc-f .inp{height:36px;border:1px solid #d5deea;border-radius:8px;padding:0 10px;font:inherit;font-size:13px;background:#fff;color:#0f2a52;box-sizing:border-box}",
".dcr .dc-quick{display:flex;gap:6px;flex-wrap:wrap;margin-bottom:8px}",
".dcr .dc-qb{border:1px solid #d5deea;background:#fff;color:#0f2a52;border-radius:999px;padding:5px 14px;font:inherit;font-size:12.5px;font-weight:800;cursor:pointer}",
".dcr .dc-qb.on{background:#0f2a52;color:#f5c453;border-color:#0f2a52}",
".dcr .dc-fg{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:8px 10px}",
".dcr .dc-fg .fld label{font-size:11.5px;font-weight:700;color:#475569;margin-bottom:3px;display:block}",
".dcr .dc-fg .inp{width:100%;min-width:0}",
".dcr .dc-none{padding:12px 16px;color:#94a3b8;font-weight:700;font-size:12.5px;text-align:center}",
".dcr .dc-loading{padding:30px;text-align:center;color:#64748b;font-weight:700}",
".dcr .dc-per{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:12px 0 8px;color:#475569;font-size:12.5px;font-weight:700}",
".dcr .dc-pd{background:#0f2a52;color:#f5c453;border-radius:8px;padding:5px 14px;font-size:14px;font-weight:900}",
".dcr .dc-day{display:flex;align-items:center;gap:16px;margin:14px 0 4px;padding:12px 18px;border-radius:14px;background:linear-gradient(135deg,#0f2a52,#1b3d6e);color:#fff;box-shadow:0 2px 8px rgba(15,42,82,.18)}",
".dcr .dc-dn{font-size:30px;font-weight:900;color:#f5c453;line-height:1.1;padding-left:16px;border-left:2px solid rgba(245,196,83,.45)}",
".dcr .dc-dd b{display:block;font-size:19px;font-weight:900;line-height:1.3}.dcr .dc-dd span{display:block;font-size:13px;color:#cbd5e1;font-weight:700;direction:ltr;text-align:right}",
".dcr .dc-day.rng{gap:14px;flex-wrap:wrap}.dcr .dc-dr small{display:block;font-size:11px;color:#cbd5e1;font-weight:700}.dcr .dc-dr b{display:block;font-size:20px;color:#f5c453;font-weight:900;line-height:1.25}.dcr .dc-dr span{display:block;font-size:12.5px;color:#e2e8f0;font-weight:700}",
".dcr .dc-ar{font-size:22px;color:#f5c453;font-weight:900}.dcr .dc-dc{margin-right:auto;text-align:center;background:rgba(255,255,255,.1);border-radius:10px;padding:6px 14px}.dcr .dc-dc b{display:block;font-size:22px;color:#fff;font-weight:900;line-height:1.1}.dcr .dc-dc small{font-size:11px;color:#cbd5e1;font-weight:700}",
".dcr .dc-chip{background:#fef3c7;color:#92400e;border:1px solid #fde68a;border-radius:999px;padding:2px 10px;font-size:11.5px}",
".dcr .dc-chip.ld{background:#eef2ff;color:#3730a3;border-color:#c7d2fe}",
".dcr .dc-kpis{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:10px;margin:0 0 10px}",
".dcr .dc-kpis.s{grid-template-columns:repeat(7,minmax(0,1fr));gap:8px}",
".dcr .dc-k{background:#fff;border:1px solid #e2e8f0;border-radius:12px;padding:10px 12px;box-shadow:0 1px 2px rgba(15,42,82,.05);border-top:3px solid #0f2a52;min-width:0}",
".dcr .dc-k span{display:block;color:#64748b;font-size:11.5px;font-weight:800}",
".dcr .dc-k b{display:block;font-size:19px;font-weight:900;color:#0f2a52;direction:ltr;text-align:right;font-variant-numeric:tabular-nums;margin-top:3px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}",
".dcr .dc-k small{display:block;color:#94a3b8;font-size:10.5px;font-weight:700;margin-top:2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}",
".dcr .dc-k.in{border-top-color:#15803d}.dcr .dc-k.in b{color:#15803d}",
".dcr .dc-k.out{border-top-color:#b91c1c}.dcr .dc-k.out b{color:#b91c1c}",
".dcr .dc-k.gold{border-top-color:#d4a017;background:linear-gradient(180deg,#fffbeb,#fff)}",
".dcr .dc-k.neg b{color:#b91c1c}",
".dcr .dc-kpis.s .dc-k{border-top-width:2px;padding:8px 10px;background:#f8fafc}.dcr .dc-kpis.s .dc-k b{font-size:15px}",
".dcr .dc-note{background:#f8fafc;border:1px dashed #cbd5e1;border-radius:10px;padding:8px 12px;color:#64748b;font-size:12px;line-height:1.8;margin:10px 0}",
".dcr .dc-note.warn{background:#fffbeb;border:1px solid #fde68a;color:#92400e;font-weight:700}",
".dcr .dc-grid2{display:grid;grid-template-columns:1fr 1.25fr;gap:10px;margin:0 0 10px}",
".dcr .dc-card{background:#fff;border:1px solid #e2e8f0;border-radius:12px;padding:12px 14px;box-shadow:0 1px 2px rgba(15,42,82,.05);min-width:0}",
".dcr .dc-ch{display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:6px}.dcr .dc-ch b{color:#0f2a52;font-size:13.5px}.dcr .dc-ch span{color:#475569;font-size:12px;font-weight:800;direction:ltr}",
".dcr .dc-comp+.dc-comp{margin-top:14px;padding-top:12px;border-top:1px solid #eef2f7}",
".dcr .dc-bar{display:flex;height:16px;border-radius:8px;overflow:hidden;background:#eef2f7;margin:4px 0 8px}.dcr .dc-bar i{display:block;height:100%}.dcr .dc-bar i.z{background:#eef2f7}",
".dcr .dc-lg{display:flex;flex-wrap:wrap;gap:4px 14px;font-size:11.5px;color:#475569;font-weight:700}.dcr .dc-lg span{display:inline-flex;align-items:center;gap:5px;white-space:nowrap}.dcr .dc-lg i{width:10px;height:10px;border-radius:3px;display:inline-block}.dcr .dc-lg b{color:#0f2a52;direction:ltr}.dcr .dc-lg em{color:#94a3b8;font-style:normal}",
".dcr .dc-accs{display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:8px}",
".dcr .dc-acc{border:1px solid #e2e8f0;border-radius:10px;padding:9px 11px;background:linear-gradient(180deg,#f8fafc,#fff);border-right:4px solid #1d4ed8}.dcr .dc-acc.safe{border-right-color:#0f766e}",
".dcr .dc-acc .t{display:flex;justify-content:space-between;gap:6px;align-items:center;font-size:12.5px;font-weight:900;color:#0f2a52}",
".dcr .dc-acc .cl{font-size:18px;font-weight:900;color:#0f2a52;direction:ltr;text-align:right;margin:3px 0 1px;font-variant-numeric:tabular-nums}.dcr .dc-acc .cl.neg{color:#b91c1c}.dcr .dc-acc .cl em{font-size:11px;color:#94a3b8;font-style:normal}",
".dcr .dc-acc .op{font-size:10.5px;color:#64748b;font-weight:700;margin-bottom:5px}",
".dcr .dc-acc .br{display:grid;grid-template-columns:42px 1fr 58px;align-items:center;gap:6px;font-size:10.5px;color:#64748b;font-weight:700;margin-top:2px}.dcr .dc-acc .tr{height:7px;background:#eef2f7;border-radius:4px;overflow:hidden;display:block}.dcr .dc-acc .tr i{display:block;height:100%;border-radius:4px}.dcr .dc-acc .tr i.g{background:#15803d}.dcr .dc-acc .tr i.r{background:#b91c1c}.dcr .dc-acc .br b{direction:ltr;text-align:left}.dcr .dc-acc .br b.in{color:#15803d}.dcr .dc-acc .br b.out{color:#b91c1c}",
".dcr .dc-trend{margin:0 0 10px}.dcr .dc-svg{display:block;margin:0 auto}",
".dcr .dc-h{margin:18px 0 8px;font-size:16px;color:#0f2a52;display:flex;align-items:center;gap:8px;border-bottom:2px solid #d4a017;padding-bottom:5px}.dcr .dc-h.out{border-bottom-color:#b91c1c}",
".dcr .dc-sec{background:#fff;border:1px solid #e2e8f0;border-radius:12px;margin:0 0 10px;overflow:hidden;box-shadow:0 1px 2px rgba(15,42,82,.04)}",
".dcr .dc-sh{display:flex;justify-content:space-between;align-items:center;gap:10px;padding:9px 14px;background:linear-gradient(90deg,#fff, #f8fafc);border-bottom:1px solid #e2e8f0;border-right:5px solid var(--c)}",
".dcr .dc-st{display:flex;align-items:center;gap:10px;min-width:0}.dcr .dc-si{font-size:20px}.dcr .dc-st b{display:block;color:#0f2a52;font-size:14px}.dcr .dc-st small{display:block;color:#64748b;font-size:11.5px;font-weight:700}",
".dcr .dc-sv{text-align:left;white-space:nowrap}.dcr .dc-sv span{display:block;color:#64748b;font-size:10.5px;font-weight:800}.dcr .dc-sv b{font-size:16.5px;color:var(--c);direction:ltr;display:block;font-variant-numeric:tabular-nums}.dcr .dc-sv em,.dcr .dc-gt em{font-size:11px;font-style:normal;color:#94a3b8}",
".dcr .dc-tw{overflow-x:auto;-webkit-overflow-scrolling:touch}",
"html body #content .dcr table.dc-t{width:100%!important;min-width:860px!important;border-collapse:separate!important;border-spacing:0!important;font-size:12.5px!important}",
"html body #content .dcr table.dc-t th{padding:8px 9px!important;font-weight:800!important;font-size:12px!important;white-space:nowrap!important;text-align:center!important}",
"html body #content .dcr table.dc-t td{padding:7px 9px!important;border-bottom:1px solid #eef2f7!important;text-align:center!important;white-space:nowrap!important;color:#1f2937!important;font-weight:600!important}",
"html body #content .dcr table.dc-t tbody tr:nth-child(even) td{background:#fafcfe!important}html body #content .dcr table.dc-t tbody tr:hover td{background:#f1f6fc!important}",
"html body #content .dcr table.dc-t td.n{direction:ltr!important;font-variant-numeric:tabular-nums!important;font-weight:800!important;text-align:center!important}",
"html body #content .dcr table.dc-t td.in{color:#15803d!important}html body #content .dcr table.dc-t td.out{color:#b91c1c!important}html body #content .dcr table.dc-t td.neg{color:#b91c1c!important}html body #content .dcr table.dc-t td.mut{color:#9ca3af!important}",
"html body #content .dcr table.dc-t td.bal{background:#fffbeb!important;font-weight:900!important;color:#0f2a52!important}",
"html body #content .dcr table.dc-t td.o{color:#92400e!important;font-weight:900!important}html body #content .dcr table.dc-t td.p{text-align:right!important;font-weight:800!important;color:#0f2a52!important}",
"html body #content .dcr table.dc-t td.d{white-space:normal!important;text-align:right!important;min-width:200px!important;max-width:340px!important;color:#475569!important;line-height:1.6!important}",
"html body #content .dcr table.dc-t tr.dc-gh td{background:#eef3f9!important;color:#0f2a52!important;font-weight:900!important;text-align:right!important;padding:6px 12px!important}html body #content .dcr table.dc-t tr.dc-gh small{color:#64748b!important}",
"html body #content .dcr table.dc-t tr.dc-sub td{background:#fef9e7!important;color:#78350f!important;font-weight:900!important;border-top:1px solid #f0c14b!important}html body #content .dcr table.dc-t tr.dc-sub td:first-child{text-align:right!important;padding-right:14px!important}",
"html body #content .dcr table.dc-t tr.dc-x td{color:#9ca3af!important;text-decoration:line-through!important;text-decoration-color:#cbd5e1!important}html body #content .dcr table.dc-t tr.dc-x td .dc-bdg{text-decoration:none!important}",
"html body #content .dcr table.dc-t tr.dc-empty td{color:#94a3b8!important;font-weight:700!important;padding:14px!important}",
"html body #content .dcr table.dc-t tfoot td{font-weight:900!important;padding:8px 9px!important;text-align:center!important}html body #content .dcr table.dc-t tfoot td:first-child{text-align:right!important;padding-right:14px!important}",
"html body #content .dcr .dc-bdg{display:inline-block!important;border:1px solid!important;border-radius:999px!important;padding:1px 9px!important;font-size:11px!important;font-weight:800!important;white-space:nowrap!important}",
".dcr .dc-ref{font-weight:800;color:#334155;font-family:Consolas,monospace}",
".dcr .dc-warn{color:#b45309}",
".dcr .dc-gt{display:flex;justify-content:space-between;align-items:center;gap:10px;background:linear-gradient(90deg,#0f2a52,#173d72);color:#fff;border-radius:12px;padding:11px 16px;margin:2px 0 14px;font-weight:800;font-size:13px}.dcr .dc-gt b{white-space:nowrap;color:#f5c453;font-size:19px;direction:ltr;font-variant-numeric:tabular-nums}.dcr .dc-gt.out{background:linear-gradient(90deg,#5b1414,#7f1d1d)}",
"@media(max-width:1100px){.dcr .dc-fg{grid-template-columns:repeat(3,minmax(0,1fr))}.dcr .dc-kpis.s{grid-template-columns:repeat(4,minmax(0,1fr))}.dcr .dc-grid2{grid-template-columns:1fr}}",
"@media(max-width:700px){.dcr .dc-fg{grid-template-columns:repeat(2,minmax(0,1fr));gap:6px 8px}.dcr .dc-kpis{grid-template-columns:repeat(2,minmax(0,1fr));gap:7px}.dcr .dc-kpis .dc-k:last-child{grid-column:1/-1}.dcr .dc-kpis.s{grid-template-columns:repeat(2,minmax(0,1fr))}.dcr .dc-kpis.s .dc-k:last-child{grid-column:auto}.dcr .dc-k{padding:8px 10px}.dcr .dc-k b{font-size:16px}.dcr .dc-kpis.s .dc-k b{font-size:13.5px}.dcr .dc-quick{flex-wrap:nowrap;overflow-x:auto;padding-bottom:2px}.dcr .dc-qb{flex:none;padding:5px 12px}.dcr .dc-sh{padding:8px 10px}.dcr .dc-sv b{font-size:14.5px}.dcr .dc-st b{font-size:13px}.dcr .dc-gt{font-size:12px;padding:9px 12px}.dcr .dc-gt b{font-size:16px}.dcr .dc-btn{padding:6px 10px}.dcr .dc-tt h1{font-size:17px}.dcr .dc-accs{grid-template-columns:1fr 1fr}.dcr .dc-acc .cl{font-size:15px}.dcr .dc-pd{font-size:13px}}"
].join("\n");
})();
