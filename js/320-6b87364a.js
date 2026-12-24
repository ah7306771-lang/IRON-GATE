/* مطابقة الموديولات مع الحسابات العامة (البنوك، الخزن، العهد، الأصول، السلف، المخزون) — قراءة بس، مفيش أي كتابة في قاعدة البيانات */
(function(){"use strict";
var PAGES={
  reconBanks:{t:"مطابقة البنوك مع الحسابات العامة",w:"البنك",ws:"البنوك",ic:"🏦"},
  reconSafes:{t:"مطابقة الخزن مع الحسابات العامة",w:"الخزينة",ws:"الخزن",ic:"🗄"},
  reconCustody:{t:"مطابقة العهد مع الحسابات العامة",w:"العهدة",ws:"العهد",ic:"💼"},
  reconFA:{t:"مطابقة الأصول الثابتة مع الحسابات العامة",w:"حساب الأصل",ws:"حسابات الأصول",ic:"🏢"},
  reconAdv:{t:"مطابقة السلف مع الحسابات العامة",w:"حساب السلف",ws:"حسابات السلف",ic:"💵"},
  reconStock:{t:"مطابقة المخزون مع الحسابات العامة",w:"حساب المخزن",ws:"حسابات المخازن",ic:"📦"}};
window.MOD_RECON_PAGES=PAGES;
var KEY="irongate_mod_recon_ui_v1",F={to:"",show:"diff"};
try{var sv=JSON.parse(localStorage.getItem(KEY)||"{}");if(sv&&typeof sv.to==="string")F.to=sv.to;if(sv&&typeof sv.show==="string")F.show=sv.show}catch(e){}
function save(){try{localStorage.setItem(KEY,JSON.stringify(F))}catch(e){}}
var CACHE={},LOADING={},OPEN={};
function cur(){return PAGES[currentPage]?currentPage:"reconBanks"}
function money(v){return Number(v||0).toLocaleString("en-US",{minimumFractionDigits:2,maximumFractionDigits:2})}
function rr(v){return Math.round((Number(v)||0)*100)/100}
function z(v){return Math.abs(Number(v)||0)<0.005}
function esc(v){return typeof escapeHtml==="function"?escapeHtml(String(v==null?"":v)):String(v==null?"":v).replace(/[&<>"']/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]})}
function dmy(v){var m=/^(\d{4})-(\d{2})-(\d{2})/.exec(String(v||""));return m?m[3]+"/"+m[2]+"/"+m[1]:String(v||"")}
function nat(v){return z(v)?"":(v>0?"مدين":"دائن")}
function bal(v){return money(Math.abs(v))+(z(v)?"":' <small class="mrc-nat'+(v<0?" cr":"")+'">'+nat(v)+'</small>')}
async function pageAll(build){var out=[],off=0;while(true){var r=await build().range(off,off+999);if(r.error)throw r.error;var b=r.data||[];out=out.concat(b);if(b.length<1000)break;off+=1000}return out}
function inChunks(list,n){var o=[];for(var i=0;i<list.length;i+=n)o.push(list.slice(i,i+n));return o}

/* ---------- الحسابات العامة: سطور الحسابات المربوطة بالبنود بس ---------- */
async function loadAccounts(){return await pageAll(function(){return sb.from("gl_accounts").select("id,account_code,account_name,opening_debit,opening_credit,parent_id,allow_posting,is_group").order("account_code")})}
async function loadGlLines(accIds){var lines=[];var ids=accIds.filter(Boolean).map(String);
  for(var part of inChunks(ids,40))lines=lines.concat(await pageAll(function(){return sb.from("gl_entry_lines").select("id,entry_id,account_id,debit,credit,description").in("account_id",part).order("id")}));
  var eids=[],seen={};lines.forEach(function(l){var k=String(l.entry_id);if(!seen[k]){seen[k]=1;eids.push(l.entry_id)}});
  var ents={};for(var ch of inChunks(eids,150)){var r=await sb.from("gl_entries").select("id,entry_no,entry_date,description,status,deleted_at").in("id",ch);if(r.error)throw r.error;(r.data||[]).forEach(function(e){ents[String(e.id)]=e})}
  var out=[];lines.forEach(function(l){var e=ents[String(l.entry_id)];if(!e||e.deleted_at||e.status!=="posted")return;out.push({acc:String(l.account_id),eid:String(e.id),no:String(e.entry_no||""),date:String(e.entry_date||"").slice(0,10),desc:e.description||l.description||"",net:rr(Number(l.debit||0)-Number(l.credit||0))})});
  return out}

/* ---------- مصادر الموديولات: كل بند = حساب أستاذ + مستندات الموديول ---------- */
function accFind(A,id,code){return(id&&A.byId[String(id)])||(code&&A.byCode[String(code)])||null}
function tRefs(src){var ids=[],nos=[];if(!src)return{ids:ids,nos:nos};if(src.postedEntryId)ids.push(String(src.postedEntryId));(src.chequeEntries||[]).forEach(function(d){if(d&&d.id)ids.push(String(d.id));if(d&&d.no)nos.push(String(d.no))});String(src.postedEntryNo||"").split(/\s*[·,،]\s*/).forEach(function(n){n=n.trim();if(n)nos.push(n)});return{ids:ids,nos:nos}}
var SRC={};
function treasurySrc(kind){return async function(A){
  var list=typeof treasuryStmtList==="function"?treasuryStmtList(kind):treasuryAll().filter(function(x){return x.kind===kind});var items=[];
  list.forEach(function(it){var a=accFind(A,it.accountId,it.accountCode);var docs=[];
    var man=kind==="bank"?Number(it.openingBalance)||0:0;if(!z(man))docs.push({label:"رصيد أول المدة المسجل في بيانات البنك",date:"",amt:man,opening:true,ids:[],nos:[]});
    var rows=[];try{rows=treasuryStmtOperationalRows(it.code,kind,"","","","all")}catch(e){console.warn(e)}
    rows.forEach(function(r){var f=tRefs(r.source);var lbl=(r.incoming?"وارد":"منصرف")+" "+(r.no||"")+(r.party&&r.party!=="—"?" — "+r.party:"")+(r.method?" — "+r.method:"");
      docs.push({label:lbl,date:String(r.date||"").slice(0,10),amt:rr(r.incoming?r.amount:-r.amount),ids:r.posted?f.ids:[],nos:r.posted?f.nos:[],sub:r.desc||""})});
    items.push({code:it.code,name:it.name,acc:a,accIds:a?[String(a.id)]:[],docs:docs,noAcc:!a})});
  return{items:items,note:"حركات "+(kind==="bank"?"البنك":"الخزينة")+" هي نفس حركات كشف الحساب (تحصيلات ومدفوعات وشيكات محصلة وتحويلات)"}}}
SRC.reconBanks=treasurySrc("bank");SRC.reconSafes=treasurySrc("safe");
SRC.reconCustody=async function(A){
  if(typeof custodyLoad==="function")await custodyLoad();var cc=window.custodyCache||(typeof custodyCache!=="undefined"?custodyCache:{accounts:[],entries:[]});
  var items=(cc.accounts||[]).map(function(ca){var a=accFind(A,ca.gl_account_id,ca.gl_account_code);
    var docs=(cc.entries||[]).filter(function(e){return String(e.account_id)===String(ca.id)&&!e.deleted_at}).map(function(e){var v=Number(e.amount)||0,inn=e.entry_type==="in";
      return{label:(inn?"وارد عهدة ":"منصرف عهدة ")+(e.entry_no||e.doc_no||e.no||"")+(e.beneficiary_name?" — "+e.beneficiary_name:""),date:String(e.entry_date||"").slice(0,10),amt:rr(inn?v:-v),ids:e.gl_entry_id?[String(e.gl_entry_id)]:[],nos:[],sub:e.description||e.notes||""}});
    return{code:ca.code,name:ca.owner_name||ca.name||"",acc:a,accIds:a?[String(a.id)]:[],docs:docs,noAcc:!a}});
  return{items:items,note:"رصيد العهدة في الموديول = الوارد − المنصرف لكل الحركات غير المحذوفة"}};
SRC.reconFA=async function(A){
  var assets=await pageAll(function(){return sb.from("fa_assets").select("id,asset_no,asset_name,registration_kind,purchase_date,acquisition_cost,gross_cost,opening_accumulated_depreciation,purchase_entry_id").order("asset_no")});
  var reg={};for(var ch of inChunks(assets.map(function(a){return a.id}),150)){var r=await sb.from("v_fa_asset_register").select("id,asset_account_code,accumulated_depreciation_account_code").in("id",ch);if(r.error)throw r.error;(r.data||[]).forEach(function(x){reg[String(x.id)]=x})}
  var runs=await pageAll(function(){return sb.from("fa_depreciation_runs").select("id,period_to,status,gl_entry_id").order("period_to")});var runBy={};runs.forEach(function(x){runBy[String(x.id)]=x});
  var dl=await pageAll(function(){return sb.from("fa_depreciation_lines").select("id,run_id,asset_id,amount").order("id")});
  var ev=[];try{ev=await pageAll(function(){return sb.from("fa_asset_events").select("id,asset_id,event_type,event_date,amount,status,gl_entry_id").order("event_date")})}catch(e){}
  var by={};function item(code,kind){if(!code)code="—";var k=kind+"|"+code;if(!by[k]){var a=A.byCode[String(code)]||null;by[k]={code:code,name:(a?a.account_name:"حساب مش موجود في الدليل")+(kind==="acc"?" (مجمع الإهلاك)":" (التكلفة)"),acc:a,accIds:a?[String(a.id)]:[],docs:[],noAcc:!a,sort:kind+code}}return by[k]}
  var aBy={};assets.forEach(function(x){aBy[String(x.id)]=x;var g=reg[String(x.id)]||{};var cost=Number(x.gross_cost||x.acquisition_cost)||0,op=x.registration_kind==="opening";
    item(g.asset_account_code,"cost").docs.push({label:"أصل "+(x.asset_no||"")+" — "+(x.asset_name||""),date:String(x.purchase_date||"").slice(0,10),amt:rr(cost),opening:op&&!x.purchase_entry_id,ids:x.purchase_entry_id?[String(x.purchase_entry_id)]:[],nos:[]});
    var oa=Number(x.opening_accumulated_depreciation)||0;if(!z(oa))item(g.accumulated_depreciation_account_code,"acc").docs.push({label:"إهلاك سابق (افتتاحي) — أصل "+(x.asset_no||""),date:String(x.purchase_date||"").slice(0,10),amt:rr(-oa),opening:true,ids:[],nos:[]})});
  var grp={};dl.forEach(function(l){var run=runBy[String(l.run_id)];if(!run||run.status!=="posted")return;var g=reg[String(l.asset_id)]||{};var k=String(l.run_id)+"|"+(g.accumulated_depreciation_account_code||"—");
    if(!grp[k])grp[k]={code:g.accumulated_depreciation_account_code,run:run,amt:0,n:0};grp[k].amt+=Number(l.amount)||0;grp[k].n++});
  Object.keys(grp).forEach(function(k){var x=grp[k];item(x.code,"acc").docs.push({label:"إهلاك فترة حتى "+dmy(x.run.period_to)+" ("+x.n+" أصل)",date:String(x.run.period_to||"").slice(0,10),amt:rr(-x.amt),ids:x.run.gl_entry_id?[String(x.run.gl_entry_id)]:[],nos:[]})});
  ev.forEach(function(e){if(e.status!=="posted")return;var x=aBy[String(e.asset_id)],g=reg[String(e.asset_id)]||{};if(!x)return;var t=String(e.event_type||"");
    if(/addition|improve/.test(t))item(g.asset_account_code,"cost").docs.push({label:"إضافة على أصل "+(x.asset_no||""),date:String(e.event_date||"").slice(0,10),amt:rr(Number(e.amount)||0),ids:e.gl_entry_id?[String(e.gl_entry_id)]:[],nos:[]});
    else if(/dispos|sale|scrap/.test(t))item(g.asset_account_code,"cost").docs.push({label:"استبعاد أصل "+(x.asset_no||""),date:String(e.event_date||"").slice(0,10),amt:rr(-(Number(x.gross_cost||x.acquisition_cost)||0)),ids:e.gl_entry_id?[String(e.gl_entry_id)]:[],nos:[]})});
  var items=Object.keys(by).map(function(k){return by[k]}).sort(function(a,b){return a.sort<b.sort?-1:1});
  return{items:items,note:"التكلفة على حساب الأصل، والإهلاك (الافتتاحي + المرحّل) على حساب مجمع الإهلاك، حسب ربط شجرة أنواع الأصول"}};
SRC.reconAdv=async function(A){
  var adv=await pageAll(function(){return sb.from("hr_advances").select("id,data").order("created_at")});
  var emps=await pageAll(function(){return sb.from("hr_employees").select("id,data").order("created_at")});var en={};emps.forEach(function(e){var d=e.data||{};en[String(d.id||e.id)]=d.name||""});
  var runs=await pageAll(function(){return sb.from("hr_payroll_runs").select("id,data").order("created_at")});var rb={};runs.forEach(function(r){var d=r.data||{};rb[String(d.id||r.id)]=d});
  var ceIds=[];adv.forEach(function(r){var d=r.data||{};(d.custodyEntryIds||(d.custodyEntryId?[d.custodyEntryId]:[])).forEach(function(x){if(x)ceIds.push(String(x))})});
  var ce={};for(var ch of inChunks(ceIds,150)){var q=await sb.from("custody_entries").select("id,gl_entry_id,deleted_at").in("id",ch);if(q.error)throw q.error;(q.data||[]).forEach(function(x){ce[String(x.id)]=x})}
  var by={};function item(id,code){var a=accFind(A,id,code);var k=a?String(a.id):"—";if(!by[k])by[k]={code:a?a.account_code:"—",name:a?a.account_name:"سلف من غير حساب أستاذ",acc:a,accIds:a?[String(a.id)]:[],docs:[],noAcc:!a};return by[k]}
  adv.forEach(function(r){var d=r.data||{},st=String(d.status||"");if(/reject|cancel|void|draft/.test(st))return;if(!(st==="approved"||d.autoDisbursed||d.custodyEntryId||d.postedEntryId||d.disbursed))return;
    var it=item(d.accountId,d.accountCode),nm=en[String(d.empId)]||d.empName||"";var ids=[];if(d.postedEntryId)ids.push(String(d.postedEntryId));
    (d.custodyEntryIds||(d.custodyEntryId?[d.custodyEntryId]:[])).forEach(function(x){var c=ce[String(x)];if(c&&!c.deleted_at&&c.gl_entry_id)ids.push(String(c.gl_entry_id))});
    it.docs.push({label:"سلفة "+(d.advTypeNo?d.advTypeNo+" ":"")+"— "+nm,date:String(d.date||"").slice(0,10),amt:rr(Number(d.amount)||0),ids:ids,nos:d.postedEntryNo?[String(d.postedEntryNo)]:[],sub:d.note||""});
    (d.installments||[]).forEach(function(s){if(!s||!s.deductedRun)return;var run=rb[String(s.deductedRun)];if(!run||!/post/.test(String(run.status||"")))return;var e=run.postedEntryId||run.entryId||run.glEntryId;
      it.docs.push({label:"خصم قسط "+(s.month||"")+" من المرتب — "+nm,date:String(run.rangeEnd||((s.month||"")+"-28")).slice(0,10),amt:rr(-(Number(s.amount)||0)),ids:e?[String(e)]:[],nos:run.postedEntryNo?[String(run.postedEntryNo)]:[]})})});
  return{items:Object.keys(by).map(function(k){return by[k]}),note:"السلف المعتمدة أو المصروفة − الأقساط اللي اتخصمت في مرتبات مترحّلة. الحساب بيجمع كل الموظفين، فالمطابقة على مستوى الحساب والتفصيل لكل موظف"}};
SRC.reconStock=async function(A){
  var wh=await pageAll(function(){return sb.from("warehouses").select("id,parent_id,code,name,account_id,account_code").order("code")});var wb={};wh.forEach(function(w){wb[String(w.id)]=w});
  function accOf(w){var g=0;while(w&&g++<20){var a=accFind(A,w.account_id,w.account_code);if(a)return a;w=wb[String(w.parent_id||"")]}return null}
  var mv=await pageAll(function(){return sb.from("inventory_movements").select("id,movement_date,movement_type,warehouse_id,warehouse_code,total_cost,source_type,source_no").order("movement_date")});
  var by={},grp={};mv.forEach(function(m){var w=wb[String(m.warehouse_id)]||wh.find(function(x){return String(x.code)===String(m.warehouse_code)});var a=accOf(w);var k=a?String(a.id):"—";
    if(!by[k])by[k]={code:a?a.account_code:"—",name:a?a.account_name:"مخازن من غير حساب أستاذ",acc:a,accIds:a?[String(a.id)]:[],docs:[],noAcc:!a,nolink:true};
    var v=Number(m.total_cost)||0,sg=/issue|out/.test(String(m.movement_type))?-1:1;
    var gk=k+"|"+(m.source_type||"")+"|"+(m.source_no||m.id)+"|"+String(m.movement_date||"").slice(0,10);
    if(!grp[gk]){grp[gk]={label:(m.source_type==="policy"?"بوليصة ":String(m.source_type||"حركة")+" ")+(m.source_no||""),date:String(m.movement_date||"").slice(0,10),amt:0,ids:[],nos:[],nolink:true};by[k].docs.push(grp[gk])}
    grp[gk].amt=rr(grp[gk].amt+sg*v)});
  return{items:Object.keys(by).map(function(k){return by[k]}),note:"قيمة المخزون في الموديول = تكلفة الوارد − تكلفة المنصرف. حركات المخزون مش مربوطة برقم قيد، فالفرق بيظهر إجمالي مع حركات الطرفين"}};

/* ---------- الحساب ---------- */
var CAT={unposted:"حركة في الموديول مش مترحّلة",opening:"رصيد افتتاحي في الموديول من غير قيد",posted_off:"مترحّلة بس القيد مش على حساب الأستاذ ده",amount:"مترحّلة بمبلغ مختلف",glonly:"قيد في الحسابات من غير حركة في الموديول",nolink:"حركة موديول مش مربوطة بقيد",glopen:"رصيد افتتاحي في دليل الحسابات"};
var GRP={reconBanks:/^نقدي[هة] بالبنوك$/,reconSafes:/^نقدي[هة] بالصندوق$/,reconCustody:/^العه?د[هة]? ال(مستديم|مؤقت)[هة]$/,reconAdv:/^سلف العاملين$/,reconStock:/^المخزون$/};
var ORD=["unposted","opening","amount","posted_off","glonly","glopen","nolink"];
async function load(page){var accs=await loadAccounts();var A={byId:{},byCode:{}};accs.forEach(function(a){A.byId[String(a.id)]=a;if(a.account_code)A.byCode[String(a.account_code)]=a});
  var m=await SRC[page](A);var ids={};m.items.forEach(function(it){it.accIds.forEach(function(k){ids[k]=1})});
  var gre=GRP[page];if(gre){var kids={};accs.forEach(function(a){var p=String(a.parent_id||"");(kids[p]=kids[p]||[]).push(a)});var seen={},extra=[];
    (function walk(list,inside){list.forEach(function(a){var k=String(a.id);if(seen[k])return;seen[k]=1;var hit=inside||gre.test(String(a.account_name||"").trim());
      if(hit&&a.allow_posting!==false&&!a.is_group&&!(kids[k]||[]).length){if(!ids[k])extra.push(a)}else walk(kids[k]||[],hit)})})(accs.filter(function(a){return!a.parent_id||!A.byId[String(a.parent_id)]}),false);
    extra.forEach(function(a){ids[String(a.id)]=1;m.items.push({code:a.account_code,name:"مش مربوط في موديول "+T(page).ws,acc:a,accIds:[String(a.id)],docs:[],noAcc:false,unlinked:true})})}
  var lines=await loadGlLines(Object.keys(ids));return{m:m,lines:lines,A:A,at:Date.now()}}
function compute(page){var g=CACHE[page];if(!g)return null;var to=F.to||"";var cats={},list=[],modT=0,glT=0,bad=0;
  function addCat(c,v){if(!cats[c])cats[c]={n:0,sum:0};cats[c].n++;cats[c].sum=rr(cats[c].sum+v)}
  g.m.items.forEach(function(it,ix){var accSet={};it.accIds.forEach(function(k){accSet[k]=1});
    var docs=it.docs.filter(function(d){return!to||!d.date||d.date<=to});
    var lines=g.lines.filter(function(l){return accSet[l.acc]&&(!to||l.date<=to)});
    var rows=[],byEntry={};docs.forEach(function(d){var key=d.nolink?"":(d.ids[0]?"i:"+d.ids[0]:d.nos[0]?"n:"+d.nos[0]:"");
      if(!key){rows.push({label:d.label,sub:d.sub,date:d.date,mod:d.amt,gl:0,refs:[],cat:d.nolink?"nolink":d.opening?"opening":"unposted"});return}
      var r=byEntry[key];if(!r){r=byEntry[key]={label:d.label,first:d.label,sub:d.sub,date:d.date,mod:0,gl:0,refs:[],keys:{},n:1,cat:""};rows.push(r)}else{r.n++;r.label=r.first+" (+ "+(r.n-1)+" حركة على نفس القيد)";r.sub=""}
      r.mod=rr(r.mod+d.amt);d.ids.forEach(function(x){r.keys["i:"+x]=1});d.nos.forEach(function(x){r.keys["n:"+x]=1})});
    var used={},gOnly={};lines.forEach(function(l){var hit=null;for(var k in byEntry){var r=byEntry[k];if(r.keys["i:"+l.eid]||(l.no&&r.keys["n:"+l.no])){hit=r;break}}
      if(hit){hit.gl=rr(hit.gl+l.net);if(hit.refs.indexOf(l.no)<0)hit.refs.push(l.no)}else{var e=gOnly[l.eid];if(!e){e=gOnly[l.eid]={label:"قيد "+l.no+" — "+String(l.desc||"").slice(0,90),date:l.date,mod:0,gl:0,refs:[l.no],cat:"glonly"};rows.push(e)}e.gl=rr(e.gl+l.net)}});
    var ob=0;it.accIds.forEach(function(k){var a=g.A.byId[k];if(a)ob+=Number(a.opening_debit||0)-Number(a.opening_credit||0)});
    if(!z(ob))rows.push({label:"رصيد افتتاحي مسجل على الحساب في دليل الحسابات",date:"",mod:0,gl:rr(ob),refs:[],cat:"glopen"});
    rows.forEach(function(r){r.diff=rr(r.mod-r.gl);if(!r.cat)r.cat=z(r.gl)?"posted_off":(z(r.diff)?"":"amount");if(r.cat==="glonly"&&z(r.gl))r.cat="";if((r.cat==="unposted"||r.cat==="opening"||r.cat==="nolink")&&z(r.mod))r.cat=""});
    rows=rows.filter(function(r){return!(z(r.mod)&&z(r.gl))});
    rows.sort(function(a,b){return String(a.date||"").localeCompare(String(b.date||""))});
    var mod=rr(rows.reduce(function(t,r){return t+r.mod},0)),gl=rr(rows.reduce(function(t,r){return t+r.gl},0)),diff=rr(mod-gl),nb=0;
    rows.forEach(function(r){if(r.cat&&!z(r.diff)){nb++;addCat(r.cat,r.diff)}});
    modT+=mod;glT+=gl;bad+=nb;list.push({ix:ix,code:it.code,name:it.name,acc:it.acc,noAcc:it.noAcc,mod:mod,gl:gl,diff:diff,bad:nb,rows:rows})});
  var shown=F.show==="all"?list:list.filter(function(p){return!z(p.diff)||p.bad});
  return{list:list,shown:shown,modT:rr(modT),glT:rr(glT),diff:rr(modT-glT),bad:bad,cats:cats,g:g}}

/* ---------- العرض ---------- */
function T(page){return PAGES[page]||PAGES.reconBanks}
window.viewModRecon=function(page){var t=T(page);
  return '<div class="trade-report prc mrc" dir="rtl"><div class="page-head"><div><h2>🔁 '+t.t+'</h2><div style="color:var(--text-dim);font-size:12px;margin-top:4px">رصيد كل '+t.w+' في الموديول قصاد رصيده في الحسابات العامة، والفرق بيتفصّل لحد الحركة — التقرير قراءة بس ومش بيغيّر أي حاجة</div></div><div class="spacer"></div>'+
  '<button class="btn ghost" onclick="mrcReload()">🔄 تحديث</button><button class="btn ghost" onclick="mrcExport(\'pdf\')">🖨 عرض / PDF</button><button class="btn" onclick="mrcExport(\'excel\')">⬇ Excel</button></div>'+
  '<div class="card" style="margin-bottom:14px"><div class="body"><div class="fgrid tbx-fgrid">'+
  '<div class="fld"><label>الرصيد حتى تاريخ</label><input class="inp" type="date" value="'+esc(F.to)+'" onchange="mrcSet(\'to\',this.value)"></div>'+
  '<div class="fld"><label>العرض</label><select class="inp" onchange="mrcSet(\'show\',this.value)"><option value="diff"'+(F.show!=="all"?" selected":"")+'>اللي فيهم فرق بس</option><option value="all"'+(F.show==="all"?" selected":"")+'>الكل</option></select></div>'+
  '</div></div></div><div id="mrcResults"></div></div>'};
function catBox(d){var k=ORD.filter(function(c){return d.cats[c]});if(!k.length)return '<div class="prc-ok">✔ مفيش فروق: الموديول مطابق للحسابات العامة</div>';
  return '<div class="prc-why"><div class="prc-why-h">الفرق جاي منين</div>'+k.map(function(c){var o=d.cats[c];return '<div class="prc-why-r"><span class="prc-dot c-'+(c==="opening"||c==="nolink"?"unposted":c==="glopen"?"glonly":c)+'"></span><span class="t">'+CAT[c]+' <small>('+o.n+')</small></span><b>'+money(o.sum)+'</b></div>'}).join("")+'</div>'}
function docRows(p,all){var ds=p.rows.filter(function(r){return all||(r.cat&&!z(r.diff))});if(!ds.length)return '<div class="prc-none">كل حركات '+esc(p.name||"البند ده")+' مطابقة</div>';
  return '<div class="mrc-dwrap" data-igmx-off="1"><table class="prc-dt"><thead><tr><th>الحركة</th><th>التاريخ</th><th>في الموديول</th><th>في الحسابات</th><th>الفرق</th><th>السبب</th><th>القيد</th></tr></thead><tbody>'+
  ds.map(function(r){return '<tr class="'+(r.cat&&!z(r.diff)?"bad":"ok")+'"><td class="dl" style="white-space:normal!important;min-width:200px!important;max-width:360px!important;word-break:break-word">'+esc(r.label)+(r.sub?'<small>'+esc(String(r.sub).slice(0,120))+'</small>':'')+'</td><td class="dt">'+esc(dmy(r.date)||"—")+'</td><td class="n">'+money(r.mod)+'</td><td class="n">'+money(r.gl)+'</td><td class="n df">'+money(r.diff)+'</td><td class="why" style="white-space:normal!important;min-width:150px!important">'+(r.cat&&!z(r.diff)?'<span class="prc-dot c-'+(r.cat==="opening"||r.cat==="nolink"?"unposted":r.cat==="glopen"?"glonly":r.cat)+'"></span>'+CAT[r.cat]:"مطابق")+'</td><td class="rf">'+esc(r.refs.join("، ")||"—")+'</td></tr>'}).join("")+'</tbody></table></div>'}
function itemTable(page,d,interactive){var t=T(page);
  var body=d.shown.map(function(p){var i=p.ix;var accTxt=p.acc?p.acc.account_code+" "+p.acc.account_name:"⚠ مش مربوط بحساب أستاذ";
    var row='<tr class="pr'+(z(p.diff)&&!p.bad?"":" has")+'"'+(interactive?' onclick="mrcToggle('+i+')" style="cursor:pointer"':'')+'><td class="ix">'+(interactive?'<span id="mrcB'+i+'">'+(OPEN[i]?"▾":"▸")+'</span> ':'')+'</td><td class="cd">'+esc(p.code||"—")+'</td><td class="nm" style="white-space:normal!important;min-width:170px!important;max-width:320px!important">'+esc(p.name||"—")+'<small style="display:block;color:#64748b;font-weight:600">'+esc(accTxt)+'</small></td><td class="n">'+bal(p.mod)+'</td><td class="n">'+bal(p.gl)+'</td><td class="n df'+(z(p.diff)?" zero":"")+'">'+money(p.diff)+'</td><td class="n cnt">'+(p.bad||"—")+'</td></tr>';
    if(interactive)row+='<tr class="prc-det" id="mrcD'+i+'"'+(OPEN[i]?"":" hidden")+'><td colspan="7">'+docRows(p,F.show==="all")+'</td></tr>';return row}).join("");
  return '<table class="prc-t"><thead><tr><th style="width:5%">#</th><th style="width:10%">الكود</th><th style="width:28%">'+t.w+' / حساب الأستاذ</th><th>رصيد الموديول</th><th>رصيد الحسابات العامة</th><th>الفرق</th><th style="width:9%">حركات فيها فرق</th></tr></thead><tbody>'+
  '<tr class="tot"><td></td><td></td><td>الإجمالي ('+d.list.length+')</td><td class="n">'+bal(d.modT)+'</td><td class="n">'+bal(d.glT)+'</td><td class="n">'+money(d.diff)+'</td><td class="n">'+d.bad+'</td></tr>'+
  (body||'<tr><td colspan="7" style="padding:24px;color:#8a94a6">مفيش '+t.ws+' فيهم فرق</td></tr>')+'</tbody></table>'}
function chips(page,d){var c=["الرصيد حتى: "+(F.to?dmy(F.to):"النهارده (كل الحركات)"),"الفرق = الموديول − الحسابات العامة (الموجب = الموديول أكبر)"];if(d.g.m.note)c.push(d.g.m.note);var na=d.list.filter(function(p){return p.noAcc}).length;if(na)c.push("⚠ "+na+" من غير حساب أستاذ مربوط");return c}
window.renderModRecon=function(){var el=document.getElementById("mrcResults");if(!el)return;var page=cur();
  if(!CACHE[page]){if(!LOADING[page]){LOADING[page]=true;el.innerHTML='<div class="empty">جاري تحميل الموديول وقيود الحسابات العامة…</div>';
      load(page).then(function(g){CACHE[page]=g}).catch(function(e){CACHE[page]=null;var m=e&&e.message||String(e);if(document.getElementById("mrcResults"))document.getElementById("mrcResults").innerHTML='<div class="empty">مقدرتش أقرا البيانات: '+esc(m)+'</div>';throw e})
      .then(function(){LOADING[page]=false;if(cur()===page)renderModRecon()},function(){LOADING[page]=false})}return}
  var d=compute(page),tone=z(d.diff)&&!d.bad?"ok":"bad";
  el.innerHTML='<div class="cb-scope">'+chips(page,d).map(function(c){return '<span class="fchip">'+esc(c)+'</span>'}).join("")+'</div>'+
   '<div class="prc-kpis"><div class="k"><span>رصيد الموديول</span><b>'+bal(d.modT)+'</b></div><div class="k"><span>رصيد الحسابات العامة</span><b>'+bal(d.glT)+'</b></div><div class="k '+tone+'"><span>الفرق</span><b>'+money(d.diff)+'</b></div><div class="k"><span>حركات فيها فرق</span><b>'+d.bad+'</b></div></div>'+
   catBox(d)+'<div class="prc-wrap mrc-wrap" data-igmx-off="1">'+itemTable(page,d,true)+'</div><div class="tbx-note">اضغط على أي سطر عشان تشوف الحركات اللي عاملة الفرق</div>'};
window.mrcSet=function(k,v){F[k]=v;save();OPEN={};renderModRecon()};
window.mrcToggle=function(i){OPEN[i]=!OPEN[i];var r=document.getElementById("mrcD"+i),b=document.getElementById("mrcB"+i);if(r)r.hidden=!OPEN[i];if(b)b.textContent=OPEN[i]?"▾":"▸"};
window.mrcReload=function(){var p=cur();delete CACHE[p];OPEN={};renderModRecon()};
window.mrcExport=function(fmt){var page=cur(),d=CACHE[page]?compute(page):null;if(!d){toast("استنى لحد ما البيانات تتحمّل","err");return}
  var t=T(page),co="";try{co=glCurrentCompanyName()}catch(e){}
  var bad=[];d.list.forEach(function(p){p.rows.forEach(function(r){if(r.cat&&!z(r.diff))bad.push({p:p,r:r})})});
  var st='body{font-family:Cairo,CairoEmb,Tahoma,Arial,sans-serif;color:#111;margin:0;padding:14px}h1{margin:0 0 4px;font-size:17px;color:#0f2a52}h2{font-size:14px;color:#0f2a52;margin:16px 0 6px}.sub{font-size:11px;color:#444;margin-bottom:8px}.chips span{display:inline-block;border:1px solid #d4a017;border-radius:10px;padding:1px 8px;margin:0 0 4px 4px;font-size:10px;font-weight:700}table{border-collapse:collapse;width:100%}th,td{border:1px solid #c3d5ee;padding:5px 7px;text-align:center;font-weight:700;font-size:11px}thead th{background:#dbe7f7;color:#0f2a52}thead{display:table-header-group}tr.tot td{background:#d9f2e1;color:#0f5132;font-weight:900}td.nm,td.dl{text-align:right}td.n{direction:ltr;white-space:nowrap;font-weight:800}td.df{color:#b42318}small{font-size:9px;color:#555}tr{break-inside:avoid}.why div{font-size:12px;font-weight:700;margin:2px 0}@media print{@page{size:A4 landscape;margin:8mm}body{padding:0}}*{-webkit-print-color-adjust:exact;print-color-adjust:exact}';
  var why=ORD.filter(function(c){return d.cats[c]}).map(function(c){return '<div>• '+CAT[c]+' ('+d.cats[c].n+'): '+money(d.cats[c].sum)+'</div>'}).join("");
  var b2=function(v){return money(Math.abs(v))+(z(v)?"":" "+nat(v))};
  var it='<table><thead><tr><th>الكود</th><th>'+t.w+'</th><th>حساب الأستاذ</th><th>رصيد الموديول</th><th>رصيد الحسابات العامة</th><th>الفرق</th><th>حركات فيها فرق</th></tr></thead><tbody><tr class="tot"><td></td><td>الإجمالي</td><td></td><td class="n">'+b2(d.modT)+'</td><td class="n">'+b2(d.glT)+'</td><td class="n">'+money(d.diff)+'</td><td>'+d.bad+'</td></tr>'+
   d.shown.map(function(p){return '<tr><td>'+esc(p.code||"—")+'</td><td class="nm">'+esc(p.name||"—")+'</td><td class="nm">'+esc(p.acc?p.acc.account_code+" "+p.acc.account_name:"غير مربوط")+'</td><td class="n">'+b2(p.mod)+'</td><td class="n">'+b2(p.gl)+'</td><td class="n df">'+money(p.diff)+'</td><td>'+(p.bad||"—")+'</td></tr>'}).join("")+'</tbody></table>';
  var dt='<table><thead><tr><th>'+t.w+'</th><th>الحركة</th><th>التاريخ</th><th>في الموديول</th><th>في الحسابات</th><th>الفرق</th><th>السبب</th><th>القيد</th></tr></thead><tbody>'+(bad.map(function(b){var r=b.r;return '<tr><td class="nm">'+esc(b.p.name||b.p.code||"")+'</td><td class="dl">'+esc(r.label)+'</td><td>'+esc(dmy(r.date)||"—")+'</td><td class="n">'+money(r.mod)+'</td><td class="n">'+money(r.gl)+'</td><td class="n df">'+money(r.diff)+'</td><td>'+CAT[r.cat]+'</td><td>'+esc(r.refs.join("، ")||"—")+'</td></tr>'}).join("")||'<tr><td colspan="8">مفيش حركات فيها فرق</td></tr>')+'</tbody></table>';
  var html='<!DOCTYPE html><html lang="ar" dir="rtl"><head><meta charset="UTF-8"><title>'+t.t+'</title><style>'+st+'</style></head><body><h1>🔁 '+t.t+'</h1><div class="sub">'+esc(co)+'</div><div class="chips">'+chips(page,d).map(function(c){return '<span>'+esc(c)+'</span>'}).join("")+'</div><div class="why">'+why+'</div>'+it+'<h2>الحركات اللي فيها فرق</h2>'+dt+'</body></html>';
  if(fmt==="excel"){igSaveXlsx(html,igSafeFileName(t.t.replace(/\s+/g,"_")+"_"+(new Date).toISOString().slice(0,10)));toast("تم تجهيز ملف Excel المنسق","ok")}else openReportPreview(html,t.t)};
window.__mrcCompute=compute;window.__mrcCache=CACHE;window.__mrcLoad=load;
try{var css=document.createElement("style");css.textContent=".mrc-nat{font-size:10.5px;color:#475569;font-weight:800;margin-inline-start:3px}.mrc-nat.cr{color:#b91c1c}.mrc .prc-t td.nm small{font-size:11px}.mrc-dwrap{overflow-x:auto;-webkit-overflow-scrolling:touch}html body #app #content:not(#_#_#_#_#_#_#_#_#_#_#_) .mrc table.prc-dt td.dl{min-width:200px!important;max-width:360px!important;width:auto!important;white-space:normal!important;word-break:break-word!important}html body #app #content:not(#_#_#_#_#_#_#_#_#_#_#_) .mrc table.prc-dt td.why{min-width:150px!important;white-space:normal!important}html body #app #content:not(#_#_#_#_#_#_#_#_#_#_#_) .mrc table.prc-t td.nm{min-width:170px!important;max-width:320px!important;white-space:normal!important}.mrc .cb-scope{display:flex;flex-wrap:wrap;gap:6px;margin:2px 0 12px}.mrc .cb-scope .fchip{display:inline-block;background:#f8fafc;border:1px solid #e2e8f0;border-radius:999px;padding:4px 11px;font-size:12px;font-weight:700;color:#334155;line-height:1.5}.mrc .prc-t td.cd,.mrc .prc-t th,.mrc .prc-dt th,.mrc .prc-dt td.dt,.mrc .prc-dt td.rf,.mrc .prc-dt td.n,.mrc .prc-t td.n{white-space:nowrap}@media(max-width:760px){.mrc .mrc-wrap{overflow-x:auto;-webkit-overflow-scrolling:touch}.mrc .mrc-wrap .prc-t{min-width:760px}.mrc .mrc-dwrap .prc-dt{min-width:720px}}";document.head.appendChild(css)}catch(e){}
})();
