/* igRecurJe (01/01/2027): القيود الدورية (المرتبات، الإيجار، المصاريف الثابتة)
   - قالب: يومية + سطور (حساب، بيان، مركز تكلفة، مدين، دائن) + التكرار + يوم الشهر + أول قيد + آخر قيد
   - لما الفترة تستحق: بيتعمل قيد «مسودة» بس في قيود يومية — الترحيل بإيده
   - التجهيز بيحصل لوحده لما البرنامج يفتح (وكل نص ساعة) أو من زرار، ومفيش تكرار لنفس الفترة (جدول gl_recurring_runs)
   - تنبيه: رسالة مرة في اليوم + كارت في لوحة التحكم + علامة على المسودة في قيود يومية + قسم في الشاشة */
(function(){
"use strict";
if(window.igRecurJe&&window.igRecurJe.render)return;

var FREQ=[["monthly","شهري",1],["quarterly","كل 3 شهور",3],["semiannual","كل 6 شهور",6],["yearly","سنوي",12],["manual","يدوي (من غير تجهيز لوحده)",0]];
var MONTHS=["يناير","فبراير","مارس","أبريل","مايو","يونيو","يوليو","أغسطس","سبتمبر","أكتوبر","نوفمبر","ديسمبر"];
var MAX_PER_TPL=12;
var R={co:null,loaded:false,loading:false,err:"",schemaMissing:false,tpls:[],lines:[],runs:[],ents:{},genBusy:false,lastGen:null,lastGenMsg:"",skips:{},centers:null,accounts:null,journals:null};
window.igRecurState=R;

/* ---------- helpers ---------- */
function esc(v){return String(v==null?"":v).replace(/[&<>"']/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]})}
function money(v){return(Math.round((+v||0)*100)/100).toLocaleString("en-US",{minimumFractionDigits:2,maximumFractionDigits:2})}
function pad(n){return String(n).padStart(2,"0")}
function today(){var n=new Date;return n.getFullYear()+"-"+pad(n.getMonth()+1)+"-"+pad(n.getDate())}
function dmy(d){d=String(d||"").slice(0,10);return/^\d{4}-\d{2}-\d{2}$/.test(d)?d.slice(8,10)+"/"+d.slice(5,7)+"/"+d.slice(0,4):"—"}
function addDays(d,n){var x=new Date(d+"T00:00:00Z");x.setUTCDate(x.getUTCDate()+n);return x.toISOString().slice(0,10)}
function daysIn(y,m0){return new Date(Date.UTC(y,m0+1,0)).getUTCDate()}
function co(){try{return typeof CUR_CO!=="undefined"?String(CUR_CO||""):""}catch(e){return""}}
function can(a){try{return typeof glCan==="function"?!!glCan(a):!!(typeof window.can==="function"&&window.can("gl",a))}catch(e){return false}}
function userName(){try{var u=typeof curU==="function"&&curU()||{};return String(u.name||u.username||"")}catch(e){return""}}
function userKey(){try{var u=typeof curU==="function"&&curU()||typeof currentUser!=="undefined"&&currentUser||{};return String(u.id||u.user_no||u.username||u.name||"u")}catch(e){return"u"}}
function toastMsg(m,k){try{toast(m,k||"ok")}catch(e){}}
function isMissing(err){return/relation|does not exist|schema cache|could not find|42P01|PGRST205|42703|column/i.test(String(err&&(err.message||err.code)||err||""))}
function isDup(err){return!!err&&(err.code==="23505"||/duplicate key|unique/i.test(String(err.message||"")))}
function freqOf(t){var f=String(t&&t.frequency||"");for(var i=0;i<FREQ.length;i++)if(FREQ[i][0]===f)return FREQ[i];return t&&t.frequency==null?FREQ[4]:FREQ[0]}
function gs(){try{return typeof glState!=="undefined"?glState:null}catch(e){return null}}
function accounts(){var g=gs();return g&&g.accounts&&g.accounts.length?g.accounts:(R.accounts||[])}
function centers(){var g=gs();return g&&g.centers&&g.centers.length?g.centers:(R.centers||[])}
function journals(){var g=gs();return g&&g.journals&&g.journals.length?g.journals:(R.journals||[])}
function accById(id){var a=accounts();for(var i=0;i<a.length;i++)if(String(a[i].id)===String(id))return a[i];return null}
function ccById(id){if(!id)return null;var a=centers();for(var i=0;i<a.length;i++)if(String(a[i].id)===String(id))return a[i];return null}
function jrById(id){var a=journals();for(var i=0;i<a.length;i++)if(String(a[i].id)===String(id))return a[i];return null}
function isLeafAcc(a){if(!a||!a.is_active||a.is_group||!a.allow_posting)return false;var all=accounts();for(var i=0;i<all.length;i++)if(all[i].is_active&&String(all[i].parent_id)===String(a.id))return false;return true}
function leafAccounts(){return accounts().filter(isLeafAcc).sort(function(a,b){return String(a.account_code).localeCompare(String(b.account_code),"en",{numeric:true})})}
function leafCenters(){return centers().filter(function(c){return c.is_active&&!c.is_group}).sort(function(a,b){return String(a.center_code||"").localeCompare(String(b.center_code||""),"en",{numeric:true})})}
function accLabel(id){var a=accById(id);return a?String(a.account_code||"")+" — "+String(a.account_name||""):"(حساب غير موجود)"}
function ccLabel(id){var c=ccById(id);return c?String(c.center_code||"")+" — "+String(c.center_name||""):""}
function jrLabel(id){var j=jrById(id);return j?String(j.journal_code||"")+" — "+String(j.journal_name||""):"—"}
function stripCc(desc){return String(desc||"").replace(/\s*—\s*\[مركز:\s*[^\]]+\]\s*$/,"").replace(/^\[مركز:\s*[^\]]+\]\s*$/,"").trim()}
function ccFromDesc(desc){var m=String(desc||"").match(/\[مركز:\s*([^\]]+)\]\s*$/);if(!m)return null;var n=m[1].trim(),a=centers();for(var i=0;i<a.length;i++)if(String(a[i].center_name||"").trim()===n)return a[i].id;return null}
function tplLines(tid){return R.lines.filter(function(l){return String(l.template_id)===String(tid)}).sort(function(a,b){return(+a.line_no||0)-(+b.line_no||0)})}
function tplTotal(tid){return tplLines(tid).reduce(function(s,l){return s+(+l.debit||0)},0)}
function tplById(id){for(var i=0;i<R.tpls.length;i++)if(String(R.tpls[i].id)===String(id))return R.tpls[i];return null}
function tagName(t){return String(t.name||"").replace(/[\[\]]/g,"").trim()}
function periodLabel(date){return MONTHS[+date.slice(5,7)-1]+" "+date.slice(0,4)}
function norm(s){return String(s||"").toLowerCase().replace(/[\u064B-\u065F\u0670\u0640]/g,"").replace(/[أإآٱ]/g,"ا").replace(/ة/g,"ه").replace(/ى/g,"ي").replace(/ؤ/g,"و").replace(/ئ/g,"ي").replace(/[٠-٩]/g,function(d){return"٠١٢٣٤٥٦٧٨٩".indexOf(d)})}
function amt(v){var s=String(v==null?"":v).replace(/[,\s]/g,"").replace(/[٠-٩]/g,function(d){return"٠١٢٣٤٥٦٧٨٩".indexOf(d)}).replace(/٫/g,".");var n=parseFloat(s);return isFinite(n)?Math.round(n*100)/100:0}

/* ---------- التكرار ---------- */
function occDate(t,k){
  var f=freqOf(t),step=f[2];if(!step||!t.start_date)return null;
  var s=String(t.start_date).slice(0,10),y=+s.slice(0,4),m=+s.slice(5,7)-1+k*step;
  y+=Math.floor(m/12);m=((m%12)+12)%12;
  var dom=+t.day_of_month||+s.slice(8,10)||1,last=daysIn(y,m);
  return y+"-"+pad(m+1)+"-"+pad(Math.min(dom,last));
}
function usedKeys(tid){var o={};R.runs.forEach(function(r){if(String(r.template_id)===String(tid))o[String(r.period_key)]=r});return o}
/* الفترات المستحقة ولسه ما اتجهزتش (الأقدم الأول) */
function dueList(t,asOf){
  var out=[];if(!t||t.active===false||!freqOf(t)[2]||!t.start_date)return out;
  var used=usedKeys(t.id),s=String(t.start_date).slice(0,10),end=t.end_date?String(t.end_date).slice(0,10):"",lead=Math.max(0,+t.lead_days||0);
  for(var k=0;k<600;k++){
    var d=occDate(t,k);if(!d)break;
    if(end&&d>end)break;
    if(addDays(d,-lead)>asOf)break;
    if(d<s)continue;
    var key=d.slice(0,7);if(!used[key])out.push({date:d,key:key});
  }
  return out;
}
function nextDue(t){
  if(!t||!freqOf(t)[2]||!t.start_date)return null;
  var used=usedKeys(t.id),s=String(t.start_date).slice(0,10),end=t.end_date?String(t.end_date).slice(0,10):"";
  for(var k=0;k<600;k++){var d=occDate(t,k);if(!d)return null;if(end&&d>end)return null;if(d<s)continue;if(!used[d.slice(0,7)])return d}
  return null;
}

/* ---------- تحميل ---------- */
async function loadMaster(){
  var g=gs();
  var need=[];
  if(!(g&&g.centers&&g.centers.length)&&!R.centers)need.push(sb.from("gl_cost_centers").select("id,center_code,center_name,is_group,is_active").then(function(r){R.centers=r.data||[]}));
  if(!(g&&g.accounts&&g.accounts.length)&&!R.accounts)need.push(sb.from("gl_accounts").select("id,parent_id,account_code,account_name,is_group,is_active,allow_posting").then(function(r){R.accounts=r.data||[]}));
  if(!(g&&g.journals&&g.journals.length)&&!R.journals)need.push(sb.from("gl_journals").select("id,journal_code,journal_name,is_active").then(function(r){R.journals=r.data||[]}));
  try{await Promise.all(need)}catch(e){}
}
async function load(){
  if(R.loading)return R.loadingP;
  R.loading=true;R.err="";
  R.loadingP=(async function(){
    try{
      var c=co();if(R.co!==c){R.centers=R.accounts=R.journals=null;R.skips={}}R.co=c;
      var res=await Promise.all([
        sb.from("gl_recurring_templates").select("*").order("created_at",{ascending:true}),
        sb.from("gl_recurring_template_lines").select("*").order("line_no",{ascending:true}),
        sb.from("gl_recurring_runs").select("*").order("entry_date",{ascending:false}).limit(2000)
      ]);
      if(res[0].error)throw res[0].error;if(res[1].error)throw res[1].error;
      R.tpls=res[0].data||[];R.lines=res[1].data||[];
      if(res[2].error){if(isMissing(res[2].error)){R.schemaMissing=true;R.runs=[]}else throw res[2].error}
      else{R.schemaMissing=R.tpls.length?!("frequency" in R.tpls[0]):false;R.runs=res[2].data||[]}
      if(!R.schemaMissing&&!R.tpls.length){
        var pr=await sb.from("gl_recurring_templates").select("id,frequency").limit(1);if(pr.error&&isMissing(pr.error))R.schemaMissing=true;
      }
      var ids=R.runs.map(function(r){return r.entry_id}).filter(Boolean),ents={};
      for(var i=0;i<ids.length;i+=150){
        var er=await sb.from("gl_entries").select("id,entry_no,entry_date,description,status,total_debit,deleted_at,fiscal_year_id,journal_id").in("id",ids.slice(i,i+150));
        if(er.error)throw er.error;(er.data||[]).forEach(function(e){ents[String(e.id)]=e});
      }
      R.ents=ents;R.loaded=true;
      try{if(typeof glRecState!=="undefined"){glRecState.templates=R.tpls.slice().reverse();glRecState.lines=R.lines;glRecState.loaded=true;glRecState.error=""}}catch(e){}
      await loadMaster();
    }catch(e){R.err=String(e&&e.message||e)}
    R.loading=false;afterCount();
  })();
  return R.loadingP;
}
function pending(){
  return R.runs.filter(function(r){var e=r.entry_id&&R.ents[String(r.entry_id)];return e&&e.status==="draft"&&!e.deleted_at}).map(function(r){return{run:r,entry:R.ents[String(r.entry_id)],tpl:tplById(r.template_id)}}).sort(function(a,b){return String(a.entry.entry_date).localeCompare(String(b.entry.entry_date))||String(a.entry.entry_no).localeCompare(String(b.entry.entry_no),"en",{numeric:true})});
}
function runState(r){
  var e=r.entry_id&&R.ents[String(r.entry_id)];
  if(!e)return r.status==="claimed"?["جاري التجهيز","b"]:["القيد اتمسح","x"];
  if(e.deleted_at)return["القيد اتمسح","x"];
  if(e.status==="posted")return["اترحّل","ok"];
  if(e.status==="draft")return["مسودة — مطلوب ترحيلها","d"];
  return[String(e.status||""),"b"];
}

/* ---------- السنة والفترة ورقم القيد ---------- */
var FYC={at:0,co:"",years:[],periods:[]};
async function fyLoad(force){
  if(!force&&FYC.co===co()&&Date.now()-FYC.at<60000)return FYC;
  var r=await Promise.all([sb.from("gl_fiscal_years").select("id,year_code,start_date,end_date,status"),sb.from("gl_periods").select("id,fiscal_year_id,start_date,end_date,status")]);
  if(r[0].error)throw r[0].error;if(r[1].error)throw r[1].error;
  FYC={at:Date.now(),co:co(),years:r[0].data||[],periods:r[1].data||[]};return FYC;
}
function fyFor(date){
  var y=FYC.years.filter(function(y){return String(y.start_date)<=date&&String(y.end_date)>=date})[0];
  if(!y)return{err:"مفيش سنة مالية متعرّفة على تاريخ "+dmy(date)};
  if(y.status!=="open")return{err:"السنة المالية "+(y.year_code||"")+" مقفولة"};
  var p=FYC.periods.filter(function(p){return String(p.fiscal_year_id)===String(y.id)&&String(p.start_date)<=date&&String(p.end_date)>=date})[0];
  if(!p)return{err:"مفيش فترة محاسبية لتاريخ "+dmy(date)+" جوه السنة "+(y.year_code||"")};
  if(p.status!=="open")return{err:"فترة "+dmy(p.start_date)+" – "+dmy(p.end_date)+" مقفولة"};
  return{year:y,period:p};
}
async function nextNo(date){
  var prefix=String(parseInt(date.slice(5,7),10)),best=0;
  var r=await sb.from("gl_entries").select("entry_no").like("entry_no",prefix+"____").order("entry_no",{ascending:false}).limit(60);
  if(r.error)throw r.error;
  (r.data||[]).concat((gs()&&gs().entries)||[]).forEach(function(e){var n=String(e.entry_no||"");if(n.length===prefix.length+4&&n.indexOf(prefix)===0&&/^\d+$/.test(n)){var q=parseInt(n.slice(prefix.length),10);if(q>best)best=q}});
  return prefix+String(best+1).padStart(4,"0");
}

/* ---------- إنشاء مسودة لفترة ---------- */
function validateLines(lines){
  if(!lines.length)return"القالب مفيهوش سطور";
  if(lines.length<2)return"القيد محتاج سطرين على الأقل";
  var d=0,c=0,checkAcc=accounts().length>0;
  for(var i=0;i<lines.length;i++){
    var l=lines[i],db=Math.round((+l.debit||0)*100),cr=Math.round((+l.credit||0)*100);
    if(!l.account_id)return"السطر "+(i+1)+": اختار الحساب";
    if(db<0||cr<0)return"السطر "+(i+1)+": المبالغ لازم تكون موجبة";
    if((db>0)===(cr>0))return"السطر "+(i+1)+": اكتب مدين أو دائن (واحد بس)";
    if(checkAcc){var a=accById(l.account_id);if(!a)return"السطر "+(i+1)+": الحساب مش موجود في دليل الحسابات";if(!isLeafAcc(a))return"السطر "+(i+1)+": الحساب "+(a.account_code||"")+" مش حساب نهائي نشط يقبل ترحيل"}
    d+=db;c+=cr;
  }
  if(d!==c)return"القيد مش متوازن: مدين "+money(d/100)+" / دائن "+money(c/100)+" (الفرق "+money(Math.abs(d-c)/100)+")";
  if(!d)return"قيمة القيد لازم تكون أكبر من صفر";
  return"";
}
async function makeDraft(t,date,key,opt){
  opt=opt||{};
  var ls=tplLines(t.id).map(function(l,i){var cc=l.cost_center_id||ccFromDesc(l.description)||null;return{line_no:i+1,account_id:l.account_id,desc:stripCc(l.description),debit:+l.debit||0,credit:+l.credit||0,cc:cc}});
  var v=validateLines(ls.map(function(l){return{account_id:l.account_id,debit:l.debit,credit:l.credit}}));if(v)return{err:v};
  var fp=fyFor(date);if(fp.err)return{err:fp.err,period:true};
  var claim=await sb.from("gl_recurring_runs").insert({template_id:t.id,period_key:key,entry_date:date,status:"claimed",created_by:userName()||null}).select("*").single();
  if(claim.error){if(isDup(claim.error))return{dup:true};return{err:String(claim.error.message||claim.error)}}
  var run=claim.data,entry=null;
  try{
    var base=String(t.description||"").replace(/\s*—\s*\[دوري:[^\]]*\]\s*$/,"").trim()||String(t.name||"قيد دوري");
    var note=opt.note?String(opt.note).trim():"";
    var desc=base+" — "+(opt.label||("عن "+periodLabel(date)))+(note?" — "+note:"")+" — [دوري: "+tagName(t)+"]";
    var td=ls.reduce(function(s,l){return s+Math.round(l.debit*100)},0)/100,tc=ls.reduce(function(s,l){return s+Math.round(l.credit*100)},0)/100;
    var no=await nextNo(date);
    for(var tries=0;tries<8&&!entry;tries++){
      var ins=await sb.from("gl_entries").insert({entry_no:no,journal_id:t.journal_id,fiscal_year_id:fp.year.id,period_id:fp.period.id,entry_date:date,document_date:date,description:desc,status:"draft",currency_code:"EGP",exchange_rate:1,total_debit:td,total_credit:tc}).select("*").single();
      if(ins.error){if(isDup(ins.error)){no=String(parseInt(no,10)+1);continue}throw ins.error}
      entry=ins.data;
    }
    if(!entry)throw new Error("مش لاقي رقم قيد فاضي");
    var lr=await sb.from("gl_entry_lines").insert(ls.map(function(l){var c=ccById(l.cc),nm=c?String(c.center_name||""):"";var dd=nm?(l.desc?l.desc+" — ":"")+"[مركز: "+nm+"]":l.desc;return{entry_id:entry.id,line_no:l.line_no,account_id:l.account_id,description:dd,debit:l.debit,credit:l.credit,cost_center_id:l.cc||null}}));
    if(lr.error)throw lr.error;
    var up=await sb.from("gl_recurring_runs").update({status:"draft",entry_id:entry.id,entry_no:entry.entry_no}).eq("id",run.id);
    if(up.error)throw up.error;
    try{await sb.from("gl_recurring_templates").update({last_run_at:new Date().toISOString(),last_run_entry_id:String(entry.id),runs_count:(+t.runs_count||0)+1}).eq("id",t.id);t.runs_count=(+t.runs_count||0)+1;t.last_run_at=new Date().toISOString()}catch(e){}
    run.status="draft";run.entry_id=entry.id;run.entry_no=entry.entry_no;R.runs.unshift(run);R.ents[String(entry.id)]=entry;
    return{ok:true,entry:entry};
  }catch(e){
    if(entry){try{await sb.from("gl_entry_lines").delete().eq("entry_id",entry.id)}catch(x){}try{await sb.from("gl_entries").delete().eq("id",entry.id).eq("status","draft")}catch(x){}}
    try{await sb.from("gl_recurring_runs").delete().eq("id",run.id)}catch(x){}
    return{err:String(e&&e.message||e)};
  }
}

/* ---------- التجهيز (لوحده أو من الزرار) ---------- */
async function generate(opt){
  opt=opt||{};
  if(R.genBusy)return{busy:true};
  if(!can("add"))return{noperm:true};
  R.genBusy=true;var made=[],fails=[];
  try{
    await load();
    if(R.err||R.schemaMissing)return{err:R.err||"schema"};
    await fyLoad(true);
    var asOf=today();R.skips={};
    for(var i=0;i<R.tpls.length;i++){
      var t=R.tpls[i],list=dueList(t,asOf);
      if(list.length>MAX_PER_TPL)list=list.slice(0,MAX_PER_TPL);
      for(var j=0;j<list.length;j++){
        var o=list[j],res=await makeDraft(t,o.date,o.key);
        if(res.ok)made.push({t:t,e:res.entry});
        else if(res.dup){}
        else{fails.push({t:t,date:o.date,err:res.err});R.skips[String(t.id)]={date:o.date,err:res.err};if(!res.period)break}
      }
    }
    R.lastGen=new Date();
    R.lastGenMsg=made.length?("اتجهز "+made.length+" مسودة"):"مفيش فترات جديدة مستحقة";
    if(made.length){try{if(typeof currentPage!=="undefined"&&currentPage==="gl"&&typeof glLoad==="function")await glLoad(true,true)}catch(e){}}
  }catch(e){fails.push({err:String(e&&e.message||e)})}
  finally{R.genBusy=false;afterCount()}
  return{made:made,fails:fails};
}

/* ---------- عدّاد ومتابعة ---------- */
function afterCount(){
  try{renderIfOpen()}catch(e){}
  try{dashCard()}catch(e){}
}
function renderIfOpen(){
  try{if(typeof currentPage!=="undefined"&&currentPage==="gl"&&gs()&&gs().tab==="recurring"&&document.getElementById("igRjRoot")&&typeof glRender==="function")glRender()}catch(e){}
}

/* ---------- CSS ---------- */
var CSS='\
#igRjRoot{font-size:13px}\
#igRjRoot .rj-head{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:10px}\
#igRjRoot .rj-title{font-weight:900;color:#0f2a52;font-size:15px}\
#igRjRoot .rj-chip{display:inline-flex;align-items:center;gap:4px;background:#fff8e1;border:1px solid #f0c14b;color:#7a5a00;border-radius:999px;padding:3px 10px;font-size:11.5px;font-weight:800}\
#igRjRoot .rj-sp{flex:1}\
#igRjRoot .rj-acts{display:flex;gap:6px;flex-wrap:wrap}\
#igRjRoot .rj-acts .btn{white-space:nowrap}\
#igRjRoot .rj-note{font-size:12px;color:#64748b;margin:0 0 10px;line-height:1.7}\
#igRjRoot .rj-box{border:1px solid #e2e8f0;border-radius:12px;background:#fff;margin-bottom:14px;overflow:hidden}\
#igRjRoot .rj-box.warn{border-color:#f0c14b;box-shadow:0 0 0 3px rgba(240,193,75,.18)}\
#igRjRoot .rj-bh{display:flex;align-items:center;gap:8px;flex-wrap:wrap;padding:9px 12px;background:#0f2a52;color:#fff;font-weight:800}\
#igRjRoot .rj-box.warn .rj-bh{background:linear-gradient(#f0c14b,#d4a017);color:#0f2a52}\
#igRjRoot .rj-bh .n{background:#fff;color:#0f2a52;border-radius:999px;padding:1px 9px;font-size:12px}\
#igRjRoot .rj-bh small{font-weight:700;opacity:.85}\
.rj-wrap{overflow-x:auto;-webkit-overflow-scrolling:touch}\
.rj-t{width:100%;border-collapse:separate;border-spacing:0}\
.rj-t th{background:#f5ead0;color:#3a2d10;font-weight:800;font-size:12px;padding:8px 9px;text-align:right;white-space:nowrap;border-bottom:2px solid #d4a017}\
.rj-t td{padding:7px 9px;border-bottom:1px solid #eef1f5;font-size:12.5px;vertical-align:middle}\
.rj-t tbody tr:nth-child(even){background:rgba(212,160,23,.045)}\
.rj-t .num{direction:ltr;text-align:left;font-variant-numeric:tabular-nums;white-space:nowrap;font-weight:800}\
.rj-t .nw{white-space:nowrap}\
.rj-t .sub{font-size:11px;color:#64748b;margin-top:2px}\
.rj-t tfoot td{background:#f5ead0;font-weight:900;border-top:2px solid #d4a017}\
.rj-t .acts{white-space:nowrap}\
.rj-t .acts .btn{margin-inline-start:4px}\
.rj-st{display:inline-block;border-radius:999px;padding:2px 9px;font-size:11px;font-weight:800;white-space:nowrap}\
.rj-st.on{background:#dcfce7;color:#166534}.rj-st.off{background:#f1f5f9;color:#475569}.rj-st.d{background:#fff3c4;color:#8a5a00}.rj-st.ok{background:#dcfce7;color:#166534}.rj-st.x{background:#fee2e2;color:#991b1b}.rj-st.b{background:#e0e7ff;color:#3730a3}\
.rj-empty{padding:22px;text-align:center;color:#94a3b8}\
.rj-skip{font-size:11px;color:#b45309;font-weight:700;margin-top:3px}\
#igRjRoot .rj-pend{min-width:880px}#igRjRoot .rj-tpls{min-width:1000px}#igRjRoot .rj-tpls td:first-child{min-width:170px}#igRjRoot .rj-pend td:nth-child(5){min-width:220px}#igRjRoot .rj-hist{min-width:760px}\
.rj-badge{display:inline-flex;align-items:center;gap:3px;background:#fff3c4;border:1px solid #f0c14b;color:#7a5a00;border-radius:999px;padding:1px 8px;font-size:10.5px;font-weight:900;white-space:nowrap;margin-inline-start:6px;vertical-align:middle}\
#igRjDlg{position:fixed;inset:0;background:rgba(15,26,46,.55);z-index:10080;display:flex;align-items:flex-start;justify-content:center;padding:22px;overflow:auto}\
#igRjDlg .rj-card{background:#fff;border-radius:14px;width:100%;box-shadow:0 20px 60px rgba(0,0,0,.35);overflow:hidden}\
#igRjDlg .rj-top{background:#0f2a52;color:#fff;padding:11px 14px;display:flex;align-items:center;gap:10px}\
#igRjDlg .rj-top b{flex:1;font-size:14px}\
#igRjDlg .rj-x{background:transparent;border:0;color:#fff;font-size:18px;cursor:pointer;line-height:1}\
#igRjDlg .rj-in{padding:13px 14px}\
#igRjDlg .rj-g{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px 10px;margin-bottom:10px}\
#igRjDlg .rj-g .w2{grid-column:span 2}#igRjDlg .rj-g .w4{grid-column:1/-1}\
#igRjDlg label.rj-l{display:block;font-size:11.5px;font-weight:800;color:#475569;margin-bottom:3px}\
#igRjDlg .rj-i{width:100%;box-sizing:border-box;padding:7px 9px;border:1px solid #cbd5e1;border-radius:8px;font:inherit;font-size:13px;background:#fff;color:#0f172a;min-height:36px}\
#igRjDlg .rj-i:focus{outline:2px solid #f0c14b;border-color:#d4a017}\
#igRjDlg .rj-sec{font-weight:900;color:#0f2a52;margin:12px 0 6px;display:flex;align-items:center;gap:8px}\
#igRjDlg .rj-hint{font-size:11.5px;color:#64748b;line-height:1.6}\
#igRjDlg .rj-prev{background:#fff8e1;border:1px solid #f0c14b;border-radius:10px;padding:8px 10px;font-size:12px;color:#5b4300;font-weight:700;line-height:1.7;margin-bottom:10px}\
#igRjDlg .rj-lt{min-width:820px}\
#igRjDlg .rj-lt td{padding:4px 5px}\
#igRjDlg .rj-lt .rj-i{min-height:32px;padding:5px 7px;font-size:12.5px}\
#igRjDlg .rj-lt .rj-amt{direction:ltr;text-align:left}\
#igRjDlg .rj-bal{font-weight:900}#igRjDlg .rj-bal.okb{color:#166534}#igRjDlg .rj-bal.bad{color:#b91c1c}\
#igRjDlg .rj-foot{display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-top:12px}\
#igRjDlg .rj-pick{position:relative}\
#igRjPick{position:fixed;z-index:10090;background:#fff;border:1px solid #cbd5e1;border-radius:10px;box-shadow:0 12px 30px rgba(0,0,0,.22);max-height:260px;overflow:auto;min-width:260px;font-size:12.5px}\
#igRjPick div{padding:7px 10px;cursor:pointer;border-bottom:1px solid #f1f5f9;white-space:nowrap}\
#igRjPick div:hover,#igRjPick div.on{background:#fff8e1}\
#igRjPick div b{direction:ltr;unicode-bidi:isolate;color:#0f2a52;margin-left:10px;display:inline-block}\
#igRjPick .none{color:#94a3b8;cursor:default}\
#igRjAlert .rj-al{display:flex;gap:10px;align-items:flex-start}\
#igRjAlert .rj-al .ic{font-size:26px;line-height:1}\
@media (max-width:640px){\
 #igRjRoot .rj-head{gap:6px}#igRjRoot .rj-head .rj-sp{display:none}\
 #igRjRoot .rj-acts{width:100%;flex-wrap:nowrap;overflow-x:auto}\
 #igRjRoot .rj-acts .btn{flex:1 0 auto;font-size:12px;padding:6px 9px}\
 #igRjDlg{padding:8px}\
 #igRjDlg .rj-g{grid-template-columns:repeat(2,minmax(0,1fr));gap:7px 8px}\
 #igRjDlg .rj-g .w2{grid-column:span 1}#igRjDlg .rj-g .w2.full{grid-column:1/-1}\
 #igRjDlg .rj-foot .btn{flex:1}\
}\
body[data-theme="dark"] #igRjRoot .rj-box,body[data-theme="dark"] #igRjDlg .rj-card{background:#111c2e;color:#e6ebf3}\
body[data-theme="dark"] .rj-t td{border-bottom-color:rgba(255,255,255,.08)}\
';
function addCss(){if(document.getElementById("igRjCss"))return;var s=document.createElement("style");s.id="igRjCss";s.textContent=CSS;document.head.appendChild(s)}

/* ---------- الشاشة ---------- */
function btn(label,on,cls,title){return'<button type="button" class="btn sm '+(cls||"")+'" onclick="'+on+'"'+(title?' title="'+esc(title)+'"':"")+'>'+label+'</button>'}
function render(){
  addCss();
  if(!R.loaded&&!R.loading)load().then(function(){renderIfOpen()});
  if(!R.loaded)return'<div id="igRjRoot"><div class="rj-empty" style="padding:30px">جاري تحميل القيود الدورية…</div></div>';
  if(R.err)return'<div id="igRjRoot"><div class="rj-empty"><b>تعذر تحميل القيود الدورية</b><div style="margin:6px 0">'+esc(R.err)+'</div>'+btn("↻ إعادة المحاولة","igRecurJe.refresh()")+'</div></div>';
  var h='<div id="igRjRoot">';
  h+='<div class="rj-head"><span class="rj-title">🔁 القيود الدورية</span><span class="rj-chip">بتتجهز مسودة لوحدها — الترحيل بإيدك</span><span class="rj-sp"></span><div class="rj-acts">';
  if(can("add")&&!R.schemaMissing)h+=btn("➕ قالب جديد","igRecurJe.edit()","primary")+btn("📋 من قيد مُرحّل","igRecurJe.fromPosted()")+btn(R.genBusy?"⏳ جاري التجهيز…":"⚡ جهّز المستحق دلوقتي","igRecurJe.runNow()","","يعمل مسودات لكل الفترات اللي استحقت ولسه ما اتعملتش");
  h+=btn("↻ تحديث","igRecurJe.refresh()","ghost")+'</div></div>';
  if(R.schemaMissing)h+='<div class="rj-box warn"><div class="rj-bh">⚠ الشاشة محتاجة تعديل صغير في قاعدة البيانات الأول</div><div style="padding:10px 12px;font-size:12.5px;line-height:1.8">لازم نضيف خانات التكرار للقوالب وجدول متابعة الفترات قبل ما التجهيز يشتغل. القوالب القديمة ظاهرة تحت ومتأثرتش.</div></div>';
  h+='<div class="rj-note">كل قالب بيتكرر حسب المدة اللي تحددها. لما ييجي ميعاده البرنامج بيعمل القيد <b>مسودة</b> في قيود يومية ويظهر هنا تحت «مطلوب ترحيلها» — بتراجعه وتعدله لو عايز وترحّله بإيدك. نفس الفترة مبتتعملش مرتين.'+(R.lastGen?' <span style="color:#0f2a52;font-weight:800">آخر تجهيز: '+pad(R.lastGen.getHours())+":"+pad(R.lastGen.getMinutes())+" — "+esc(R.lastGenMsg)+'</span>':"")+'</div>';
  /* مطلوب ترحيلها */
  var P=pending();
  h+='<div class="rj-box'+(P.length?" warn":"")+'" id="igRjPending"><div class="rj-bh">📌 قيود دورية مطلوب ترحيلها <span class="n">'+P.length+'</span>'+(P.length?'<small>— راجعها ورحّلها</small>':"")+'</div>';
  if(P.length){
    var sum=0;
    h+='<div class="rj-wrap"><table class="rj-t rj-pend"><thead><tr><th>رقم القيد</th><th>التاريخ</th><th>القالب</th><th>الفترة</th><th>البيان</th><th>القيمة</th><th>إجراءات</th></tr></thead><tbody>';
    P.forEach(function(p){var e=p.entry;sum+=+e.total_debit||0;var d=String(e.description||"").replace(/\s*—\s*\[دوري:[^\]]*\]\s*$/,"");
      h+='<tr><td class="nw"><b>'+esc(e.entry_no)+'</b></td><td class="nw">'+dmy(e.entry_date)+'</td><td class="nw">'+esc(p.tpl?p.tpl.name:"(قالب اتمسح)")+'</td><td class="nw">'+esc(String(p.run.period_key||"").replace(/#.*/,""))+'</td><td>'+esc(d)+'</td><td class="num">'+money(e.total_debit)+'</td><td class="acts">'+btn("👁 عرض","igRecurJe.viewEntry('"+e.id+"')")+(can("edit")?btn("✏ تعديل","igRecurJe.editEntry('"+e.id+"')"):"")+(can("post")?btn("✅ ترحيل","igRecurJe.post('"+e.id+"')","primary"):"")+'</td></tr>'});
    h+='</tbody><tfoot><tr><td colspan="5">عدد القيود: '+P.length+'</td><td class="num">'+money(sum)+'</td><td></td></tr></tfoot></table></div>';
  }else h+='<div class="rj-empty">مفيش قيود دورية مستنية ترحيل ✓</div>';
  h+='</div>';
  /* القوالب */
  var asOf=today();
  h+='<div class="rj-box"><div class="rj-bh">🗂 القوالب <span class="n">'+R.tpls.length+'</span></div>';
  if(R.tpls.length){
    h+='<div class="rj-wrap"><table class="rj-t rj-tpls"><thead><tr><th>القالب</th><th>اليومية</th><th>التكرار</th><th>من</th><th>إلى</th><th>القيمة</th><th>آخر مسودة</th><th>القادم</th><th>الحالة</th><th>إجراءات</th></tr></thead><tbody>';
    R.tpls.slice().sort(function(a,b){return String(a.name).localeCompare(String(b.name),"ar")}).forEach(function(t){
      var f=freqOf(t),ls=tplLines(t.id),runs=R.runs.filter(function(r){return String(r.template_id)===String(t.id)}),last=runs.slice().sort(function(a,b){return String(b.entry_date).localeCompare(String(a.entry_date))})[0];
      var nd=nextDue(t),dueN=dueList(t,asOf).length,sk=R.skips[String(t.id)];
      var active=t.active!==false;
      h+='<tr><td><b>'+esc(t.name)+'</b><div class="sub">'+ls.length+' سطر'+(t.notes?" · "+esc(String(t.notes).slice(0,60)):"")+'</div>'+(sk?'<div class="rj-skip">⚠ '+dmy(sk.date)+": "+esc(sk.err)+'</div>':"")+'</td>';
      h+='<td class="nw">'+esc(jrLabel(t.journal_id))+'</td>';
      h+='<td class="nw">'+esc(f[1])+(f[2]?'<div class="sub">'+(+t.day_of_month>=31?"آخر يوم في الشهر":"يوم "+(+t.day_of_month||(t.start_date?+String(t.start_date).slice(8,10):1)))+(+t.lead_days?" · قبلها بـ "+(+t.lead_days)+" يوم":"")+'</div>':"")+'</td>';
      h+='<td class="nw">'+dmy(t.start_date)+'</td><td class="nw">'+(t.end_date?dmy(t.end_date):"مفتوح")+'</td>';
      h+='<td class="num">'+money(tplTotal(t.id))+'</td>';
      h+='<td class="nw">'+(last?dmy(last.entry_date)+'<div class="sub">'+esc(runState(last)[0])+'</div>':"—")+'</td>';
      h+='<td class="nw">'+(f[2]&&active?(nd?dmy(nd)+(dueN?'<div class="sub" style="color:#b45309;font-weight:800">مستحق دلوقتي</div>':""):"خلص"):"—")+'</td>';
      h+='<td>'+(active?'<span class="rj-st on">شغال</span>':'<span class="rj-st off">موقوف</span>')+'</td>';
      h+='<td class="acts">'+(can("add")?btn("📄 مسودة","igRecurJe.manual('"+t.id+"')","","اعمل مسودة لتاريخ تختاره"):"")+btn("🕘 سجل","igRecurJe.history('"+t.id+"')")+(can("add")&&!R.schemaMissing?btn("✏","igRecurJe.edit('"+t.id+"')","","تعديل القالب")+btn(active?"⏸":"▶","igRecurJe.toggle('"+t.id+"')","",active?"إيقاف التجهيز":"تشغيل التجهيز"):"")+(can("manage")||can("delete")?btn("🗑","igRecurJe.del('"+t.id+"')","danger","حذف القالب"):"")+'</td></tr>';
    });
    h+='</tbody></table></div>';
  }else h+='<div class="rj-empty">مفيش قوالب لسه. اضغط «➕ قالب جديد» (مثلاً قيد المرتبات أو الإيجار)، أو «📋 من قيد مُرحّل» عشان تاخد سطور قيد عملته قبل كده.</div>';
  h+='</div></div>';
  return h;
}

/* ---------- نافذة ---------- */
function shell(title,html,w){closeDlg();addCss();var ov=document.createElement("div");ov.id="igRjDlg";ov.innerHTML='<div class="rj-card" style="max-width:'+(w||760)+'px"><div class="rj-top"><b>'+title+'</b><button type="button" class="rj-x" onclick="igRecurJe.close()" aria-label="إغلاق">✕</button></div><div class="rj-in">'+html+'</div></div>';ov.addEventListener("mousedown",function(e){if(e.target===ov)ov.__d=1});ov.addEventListener("click",function(e){if(e.target===ov&&ov.__d)closeDlg();ov.__d=0});document.body.appendChild(ov);return ov}
function closeDlg(){var o=document.getElementById("igRjDlg");if(o)o.remove();pickClose()}

/* ---------- محرر القالب ---------- */
var ED=null;
function edit(id,pre){
  if(!can("add"))return toastMsg("مش معاك صلاحية إضافة قيود","err");
  if(R.schemaMissing)return toastMsg("محتاجين تعديل قاعدة البيانات الأول","err");
  var t=id?tplById(id):null;
  if(id&&!t)return toastMsg("القالب مش موجود","err");
  pre=pre||{};
  var lines=t?tplLines(t.id).map(function(l){return{account_id:l.account_id,desc:stripCc(l.description),cc:l.cost_center_id||ccFromDesc(l.description)||"",debit:+l.debit||0,credit:+l.credit||0}}):(pre.lines||[{},{}]);
  var d0=today();
  ED={id:t?t.id:null,src:pre.source_entry_id||null,lines:lines};
  var v=function(k,def){return t&&t[k]!=null?t[k]:(pre[k]!=null?pre[k]:def)};
  var fr=String(v("frequency","monthly")),sd=String(v("start_date","")||"").slice(0,10),ed=String(v("end_date","")||"").slice(0,10);
  var dom=+v("day_of_month",0)||(sd?+sd.slice(8,10):1);
  var jOpts=journals().filter(function(j){return j.is_active!==false||String(j.id)===String(v("journal_id",""))}).map(function(j){return'<option value="'+esc(j.id)+'"'+(String(j.id)===String(v("journal_id",""))?" selected":"")+'>'+esc(j.journal_code+" — "+j.journal_name)+'</option>'}).join("");
  var dOpts="";for(var i=1;i<=30;i++)dOpts+='<option value="'+i+'"'+(dom===i?" selected":"")+'>'+i+'</option>';dOpts+='<option value="31"'+(dom>=31?" selected":"")+'>آخر يوم في الشهر</option>';
  var h='<div class="rj-g">'+
   '<div class="w2 full"><label class="rj-l">اسم القالب *</label><input id="rjName" class="rj-i" value="'+esc(v("name",""))+'" placeholder="مثال: مرتبات شهرية"></div>'+
   '<div class="w2 full"><label class="rj-l">اليومية *</label><select id="rjJr" class="rj-i"><option value="">— اختار —</option>'+jOpts+'</select></div>'+
   '<div class="w4"><label class="rj-l">بيان القيد</label><input id="rjDesc" class="rj-i" value="'+esc(String(v("description","")||"").replace(/\s*—\s*\[دوري:[^\]]*\]\s*$/,""))+'" placeholder="مثال: إثبات مرتبات الموظفين — الشهر بيتكتب لوحده"></div>'+
   '<div><label class="rj-l">التكرار</label><select id="rjFreq" class="rj-i" onchange="igRecurJe._prev()">'+FREQ.map(function(f){return'<option value="'+f[0]+'"'+(fr===f[0]?" selected":"")+'>'+f[1]+'</option>'}).join("")+'</select></div>'+
   '<div><label class="rj-l">يوم القيد في الشهر</label><select id="rjDom" class="rj-i" onchange="igRecurJe._prev()">'+dOpts+'</select></div>'+
   '<div><label class="rj-l">تاريخ أول قيد *</label><input id="rjStart" type="date" class="rj-i" value="'+esc(sd)+'" onchange="igRecurJe._sd()"></div>'+
   '<div><label class="rj-l">آخر تاريخ (اختياري)</label><input id="rjEnd" type="date" class="rj-i" value="'+esc(ed)+'" onchange="igRecurJe._prev()"></div>'+
   '<div><label class="rj-l">يتجهز قبل ميعاده بـ (يوم)</label><input id="rjLead" type="number" min="0" max="31" class="rj-i" value="'+esc(+v("lead_days",0)||0)+'" oninput="igRecurJe._prev()"></div>'+
   '<div><label class="rj-l">الحالة</label><select id="rjAct" class="rj-i" onchange="igRecurJe._prev()"><option value="1"'+(v("active",true)!==false?" selected":"")+'>شغال</option><option value="0"'+(v("active",true)===false?" selected":"")+'>موقوف</option></select></div>'+
   '<div class="w2 full"><label class="rj-l">ملاحظة</label><input id="rjNote" class="rj-i" value="'+esc(v("notes","")||"")+'" placeholder="اختياري"></div>'+
   '</div><div class="rj-prev" id="rjPrev"></div>'+
   '<div class="rj-sec">السطور <span class="rj-hint">(الحساب لازم يكون نهائي — مركز التكلفة اختياري)</span></div>'+
   '<div class="rj-wrap"><table class="rj-t rj-lt"><colgroup><col style="width:32px"><col style="width:30%"><col><col style="width:20%"><col style="width:110px"><col style="width:110px"><col style="width:34px"></colgroup><thead><tr><th>#</th><th>الحساب</th><th>بيان السطر</th><th>مركز التكلفة</th><th>مدين</th><th>دائن</th><th></th></tr></thead><tbody id="rjLines"></tbody><tfoot><tr><td colspan="4"><button type="button" class="btn sm" onclick="igRecurJe._add()">➕ سطر</button> <span id="rjBal" class="rj-bal"></span></td><td class="num" id="rjTD">0.00</td><td class="num" id="rjTC">0.00</td><td></td></tr></tfoot></table></div>'+
   '<div class="rj-foot"><button type="button" class="btn primary" id="rjSave" onclick="igRecurJe._save()">💾 حفظ القالب</button><button type="button" class="btn ghost" onclick="igRecurJe.close()">إلغاء</button></div>';
  shell(t?"✏ تعديل قالب: "+esc(t.name):"➕ قالب قيد دوري جديد",h,980);
  if(!t&&!sd){var ny=+d0.slice(0,4),nm=+d0.slice(5,7)+1;if(nm>12){nm=1;ny++}var s=document.getElementById("rjStart");if(s)s.value=ny+"-"+pad(nm)+"-01";var dd=document.getElementById("rjDom");if(dd)dd.value="1"}
  drawLines();prev();
}
function lineRow(l,i){
  var a=l.account_id?accById(l.account_id):null,c=l.cc?ccById(l.cc):null;
  return'<tr data-i="'+i+'"><td class="nw">'+(i+1)+'</td>'+
   '<td><input class="rj-i rj-acc" data-k="acc" value="'+esc(a?a.account_code+" — "+a.account_name:"")+'" placeholder="ابحث بالكود أو الاسم" autocomplete="off" onfocus="igRecurJe._pick(this)" oninput="igRecurJe._pick(this)" onkeydown="igRecurJe._pkey(event,this)"></td>'+
   '<td><input class="rj-i" data-k="desc" value="'+esc(l.desc||"")+'" placeholder="بيان السطر" oninput="igRecurJe._set(this)"></td>'+
   '<td><input class="rj-i rj-cc" data-k="cc" value="'+esc(c?(c.center_code?c.center_code+" — ":"")+c.center_name:"")+'" placeholder="بدون مركز" autocomplete="off" onfocus="igRecurJe._pick(this)" oninput="igRecurJe._pick(this)" onkeydown="igRecurJe._pkey(event,this)"></td>'+
   '<td><input class="rj-i rj-amt" data-k="debit" inputmode="decimal" value="'+(+l.debit?money(l.debit):"")+'" oninput="igRecurJe._set(this)" onblur="igRecurJe._fmt(this)"></td>'+
   '<td><input class="rj-i rj-amt" data-k="credit" inputmode="decimal" value="'+(+l.credit?money(l.credit):"")+'" oninput="igRecurJe._set(this)" onblur="igRecurJe._fmt(this)"></td>'+
   '<td><button type="button" class="btn sm danger" onclick="igRecurJe._rm('+i+')" title="شيل السطر">✕</button></td></tr>';
}
function drawLines(){var b=document.getElementById("rjLines");if(!b||!ED)return;b.innerHTML=ED.lines.map(lineRow).join("");totals()}
function totals(){if(!ED)return;var d=0,c=0;ED.lines.forEach(function(l){d+=Math.round((+l.debit||0)*100);c+=Math.round((+l.credit||0)*100)});
  var td=document.getElementById("rjTD"),tc=document.getElementById("rjTC"),bl=document.getElementById("rjBal");if(td)td.textContent=money(d/100);if(tc)tc.textContent=money(c/100);
  if(bl){if(!d&&!c){bl.textContent="";bl.className="rj-bal"}else if(d===c){bl.textContent="✓ متوازن";bl.className="rj-bal okb"}else{bl.textContent="مش متوازن — الفرق "+money(Math.abs(d-c)/100);bl.className="rj-bal bad"}}}
function rowIdx(el){var tr=el.closest("tr");return tr?+tr.getAttribute("data-i"):-1}
function setF(el){var i=rowIdx(el);if(i<0||!ED.lines[i])return;var k=el.getAttribute("data-k");if(k==="desc")ED.lines[i].desc=el.value;else if(k==="debit"||k==="credit"){ED.lines[i][k]=amt(el.value);if(ED.lines[i][k]>0){var o=k==="debit"?"credit":"debit";ED.lines[i][o]=0;var tr=el.closest("tr"),oi=tr&&tr.querySelector('[data-k="'+o+'"]');if(oi)oi.value=""}totals()}}
function fmtF(el){var v=amt(el.value);el.value=v?money(v):""}
function addLine(){readAll();ED.lines.push({});drawLines()}
function rmLine(i){readAll();ED.lines.splice(i,1);if(!ED.lines.length)ED.lines.push({});drawLines()}
function readAll(){document.querySelectorAll("#rjLines tr").forEach(function(tr){var i=+tr.getAttribute("data-i"),l=ED.lines[i];if(!l)return;var g=function(k){var x=tr.querySelector('[data-k="'+k+'"]');return x?x.value:""};l.desc=g("desc");l.debit=amt(g("debit"));l.credit=amt(g("credit"))})}
function val(id){var e=document.getElementById(id);return e?String(e.value||"").trim():""}
function formTpl(){return{frequency:val("rjFreq"),day_of_month:+val("rjDom")||1,start_date:val("rjStart"),end_date:val("rjEnd"),lead_days:Math.max(0,Math.min(31,parseInt(val("rjLead"),10)||0)),active:val("rjAct")!=="0"}}
function sdChanged(){var s=val("rjStart");if(/^\d{4}-\d{2}-\d{2}$/.test(s)){var d=document.getElementById("rjDom");if(d&&+d.value!==+s.slice(8,10)&&+s.slice(8,10)<=30&&!ED.domTouched)d.value=String(+s.slice(8,10))}prev()}
function prev(){
  var p=document.getElementById("rjPrev");if(!p)return;var f=formTpl(),fr=freqOf(f);
  if(!fr[2]){p.innerHTML="يدوي: مفيش تجهيز لوحده — بتعمل المسودة بزرار «📄 مسودة» في جدول القوالب.";return}
  if(!/^\d{4}-\d{2}-\d{2}$/.test(f.start_date)){p.innerHTML="اكتب تاريخ أول قيد.";return}
  var t={id:ED.id||"__new",frequency:f.frequency,day_of_month:f.day_of_month,start_date:f.start_date,end_date:f.end_date||null,lead_days:f.lead_days,active:f.active};
  var nx=[];for(var k=0;k<40&&nx.length<3;k++){var d=occDate(t,k);if(!d)break;if(t.end_date&&d>t.end_date)break;if(d<f.start_date)continue;nx.push(d)}
  var due=f.active?dueList(t,today()).length:0;
  p.innerHTML="المواعيد: "+(nx.length?nx.map(dmy).join(" · ")+(nx.length===3?" …":""):"مفيش مواعيد جوه المدة دي")+
   (due?"<br>⚡ بعد الحفظ هيتجهز "+Math.min(due,MAX_PER_TPL)+" مسودة لفترات استحقت"+(due>MAX_PER_TPL?" (والباقي في المرة الجاية)":"")+" — مسودة بس، مفيش ترحيل.":"")+
   (!f.active?"<br>القالب موقوف: مش هيتجهز حاجة لحد ما تشغّله.":"");
}
async function save(){
  readAll();
  var name=val("rjName"),jr=val("rjJr"),f=formTpl();
  if(!name)return toastMsg("اكتب اسم القالب","err");
  if(R.tpls.some(function(x){return String(x.id)!==String(ED.id)&&tagName(x)===name.replace(/[\[\]]/g,"").trim()}))return toastMsg("فيه قالب تاني بنفس الاسم","err");
  if(!jr)return toastMsg("اختار اليومية","err");
  if(freqOf(f)[2]){if(!/^\d{4}-\d{2}-\d{2}$/.test(f.start_date))return toastMsg("اكتب تاريخ أول قيد","err");if(f.end_date&&f.end_date<f.start_date)return toastMsg("آخر تاريخ قبل تاريخ أول قيد","err")}
  var lines=ED.lines.filter(function(l){return l.account_id||+l.debit||+l.credit||l.desc}).map(function(l,i){return{line_no:i+1,account_id:l.account_id||"",desc:String(l.desc||"").trim(),cc:l.cc||null,debit:+l.debit||0,credit:+l.credit||0}});
  var err=validateLines(lines);if(err)return toastMsg(err,"err");
  var b=document.getElementById("rjSave");if(b){b.disabled=true;b.textContent="جاري الحفظ…"}
  var row={name:name,journal_id:jr,description:val("rjDesc")||null,notes:val("rjNote")||null,frequency:f.frequency,day_of_month:f.day_of_month,start_date:f.start_date||null,end_date:f.end_date||null,lead_days:f.lead_days,active:f.active,updated_at:new Date().toISOString(),updated_by:userName()||null};
  var id=ED.id,created=false;
  try{
    if(id){var u=await sb.from("gl_recurring_templates").update(row).eq("id",id);if(u.error)throw u.error}
    else{row.created_by=userName()||null;if(ED.src)row.source_entry_id=String(ED.src);var ins=await sb.from("gl_recurring_templates").insert(row).select("*").single();if(ins.error)throw ins.error;id=ins.data.id;created=true}
    var dl=await sb.from("gl_recurring_template_lines").delete().eq("template_id",id);if(dl.error)throw dl.error;
    var li=await sb.from("gl_recurring_template_lines").insert(lines.map(function(l){return{template_id:id,line_no:l.line_no,account_id:l.account_id,description:l.desc||null,debit:l.debit,credit:l.credit,cost_center_id:l.cc||null}}));if(li.error)throw li.error;
    closeDlg();toastMsg("✓ اتحفظ القالب «"+name+"»","ok");
    await load();
    if(f.active&&freqOf(f)[2]){var t=tplById(id);if(t&&dueList(t,today()).length){var r=await generate();if(r&&r.made&&r.made.length)toastMsg("✓ اتجهز "+r.made.length+" مسودة من القالب — مستنية ترحيلك","ok");if(r&&r.fails&&r.fails.length)toastMsg("⚠ "+r.fails[0].err,"err")}}
    renderIfOpen();
  }catch(e){
    if(created&&id){try{await sb.from("gl_recurring_templates").delete().eq("id",id)}catch(x){}}
    if(b){b.disabled=false;b.textContent="💾 حفظ القالب"}toastMsg("تعذر الحفظ: "+(e&&e.message||e),"err");
  }
}

/* ---------- اختيار حساب / مركز بالبحث ---------- */
var PK={el:null,items:[],on:0};
function pickClose(){var p=document.getElementById("igRjPick");if(p)p.remove();PK.el=null}
function pick(el){
  if(!ED)return;PK.el=el;var isAcc=el.getAttribute("data-k")==="acc",q=norm(String(el.value||"").trim());
  var src=isAcc?leafAccounts().map(function(a){return{id:a.id,code:a.account_code,name:a.account_name}}):leafCenters().map(function(c){return{id:c.id,code:c.center_code,name:c.center_name}});
  var words=q.split(/\s+/).filter(Boolean).filter(function(w){return w!=="—"});
  var cur=ED.lines[rowIdx(el)]||{};var curId=isAcc?cur.account_id:cur.cc;
  var selLabel=function(x){return String(x.code||"")+" — "+String(x.name||"")};
  if(curId&&src.some(function(x){return String(x.id)===String(curId)&&norm(selLabel(x))===q}))words=[];
  var items=src.filter(function(x){var s=norm(String(x.code||"")+" "+String(x.name||""));return words.every(function(w){return s.indexOf(w)>=0})}).slice(0,40);
  if(!isAcc)items.unshift({id:"",code:"",name:"بدون مركز تكلفة"});
  PK.items=items;PK.on=0;
  var p=document.getElementById("igRjPick");if(!p){p=document.createElement("div");p.id="igRjPick";document.body.appendChild(p);p.addEventListener("mousedown",function(e){e.preventDefault()})}
  p.innerHTML=items.length?items.map(function(x,i){return'<div data-j="'+i+'" class="'+(i===0?"on":"")+'">'+(x.code?"<b>"+esc(x.code)+"</b>":"")+esc(x.name)+'</div>'}).join(""):'<div class="none">مفيش نتيجة</div>';
  p.querySelectorAll("div[data-j]").forEach(function(d){d.onclick=function(){choose(+d.getAttribute("data-j"))}});
  place();
}
function place(){var p=document.getElementById("igRjPick");if(!p||!PK.el)return;var r=PK.el.getBoundingClientRect(),w=Math.max(r.width,Math.min(360,window.innerWidth-16));p.style.width=w+"px";var left=r.right-w;if(left<8)left=8;if(left+w>window.innerWidth-8)left=window.innerWidth-8-w;p.style.left=left+"px";var below=window.innerHeight-r.bottom;if(below<200&&r.top>below){p.style.top="";p.style.bottom=(window.innerHeight-r.top+2)+"px"}else{p.style.bottom="";p.style.top=(r.bottom+2)+"px"}}
function choose(j){var x=PK.items[j],el=PK.el;if(!x||!el){pickClose();return}var i=rowIdx(el),l=ED.lines[i];if(!l)return;
  if(el.getAttribute("data-k")==="acc"){l.account_id=x.id;el.value=x.code+" — "+x.name}else{l.cc=x.id||"";el.value=x.id?(x.code?x.code+" — ":"")+x.name:""}
  pickClose();var tr=el.closest("tr"),nx=tr&&tr.querySelector(el.getAttribute("data-k")==="acc"?'[data-k="desc"]':'[data-k="debit"]');if(nx)nx.focus()}
function pkey(ev,el){var p=document.getElementById("igRjPick");if(!p)return;var n=PK.items.length;
  if(ev.key==="ArrowDown"||ev.key==="ArrowUp"){ev.preventDefault();PK.on=(PK.on+(ev.key==="ArrowDown"?1:-1)+n)%Math.max(n,1);p.querySelectorAll("div[data-j]").forEach(function(d,i){d.classList.toggle("on",i===PK.on);if(i===PK.on)d.scrollIntoView({block:"nearest"})})}
  else if(ev.key==="Enter"){ev.preventDefault();choose(PK.on)}else if(ev.key==="Escape"){pickClose()}}
document.addEventListener("focusout",function(e){var t=e.target;if(t&&t.classList&&(t.classList.contains("rj-acc")||t.classList.contains("rj-cc"))){setTimeout(function(){if(document.activeElement!==t){var i=rowIdx(t),l=ED&&ED.lines[i];if(l){var isAcc=t.getAttribute("data-k")==="acc";if(isAcc){var a=l.account_id?accById(l.account_id):null;t.value=a?a.account_code+" — "+a.account_name:""}else{var c=l.cc?ccById(l.cc):null;if(!String(t.value).trim())l.cc="";c=l.cc?ccById(l.cc):null;t.value=c?(c.center_code?c.center_code+" — ":"")+c.center_name:""}}if(PK.el===t)pickClose()}},120)}},true);
window.addEventListener("resize",place);document.addEventListener("scroll",function(e){if(document.getElementById("igRjPick")&&PK.el){if(e.target&&e.target.id==="igRjPick")return;place()}},true);

/* ---------- من قيد مُرحّل (البحث القديم ثم المحرر) ---------- */
function fromPosted(){if(typeof glRecNewDialog==="function")glRecNewDialog();else toastMsg("البحث في القيود المُرحّلة مش متاح","err")}
function fromPicked(){
  var src=window._glRecSrc;if(!src||!src.entry)return toastMsg("اختار القيد المُرحّل الأول","err");
  var nm=String((document.getElementById("glRecTplName")||{}).value||"").trim(),note=String((document.getElementById("glRecTplNote")||{}).value||"").trim();
  try{if(typeof glRecClose==="function")glRecClose()}catch(e){}
  var desc=String(src.entry.description||"").replace(/\s*—\s*\[(مستند|دوري):[^\]]*\]\s*$/,"").trim();
  var d=today(),sd=d.slice(0,8)+pad(Math.min(+String(src.entry.entry_date||d).slice(8,10)||1,daysIn(+d.slice(0,4),+d.slice(5,7)-1)));
  if(sd<d){var y=+d.slice(0,4),m=+d.slice(5,7);if(m===12){y++;m=1}else m++;sd=y+"-"+pad(m)+"-"+pad(Math.min(+sd.slice(8,10),daysIn(y,m-1)))}
  edit(null,{name:nm,notes:note,journal_id:src.entry.journal_id,description:desc,source_entry_id:src.entry.id,frequency:"monthly",start_date:sd,day_of_month:+String(src.entry.entry_date||sd).slice(8,10)||1,
    lines:(src.lines||[]).map(function(l){return{account_id:l.account_id,desc:stripCc(l.description),cc:l.cost_center_id||ccFromDesc(l.description)||"",debit:+l.debit||0,credit:+l.credit||0}})});
}

/* ---------- مسودة يدوية ---------- */
function manual(id){
  var t=tplById(id);if(!t)return toastMsg("القالب مش موجود","err");if(!can("add"))return toastMsg("مش معاك صلاحية","err");
  var d=today();
  shell("📄 مسودة من «"+esc(t.name)+"»",'<div class="rj-g"><div class="w2"><label class="rj-l">تاريخ القيد *</label><input id="rjMDate" type="date" class="rj-i" value="'+d+'"></div><div class="w2"><label class="rj-l">القيمة</label><input class="rj-i" value="'+money(tplTotal(t.id))+'" disabled style="direction:ltr;text-align:left"></div><div class="w4"><label class="rj-l">ملاحظة تضاف للبيان (اختياري)</label><input id="rjMNote" class="rj-i" placeholder="مثال: مرتبات إضافية"></div></div><div class="rj-hint">هتتعمل <b>مسودة</b> بس في قيود يومية — بتراجعها وتعدل المبالغ لو محتاج وترحّلها بإيدك.</div><div class="rj-foot"><button type="button" class="btn primary" id="rjMGo" onclick="igRecurJe._manualGo(\''+t.id+'\')">📄 اعمل المسودة</button><button type="button" class="btn ghost" onclick="igRecurJe.close()">إلغاء</button></div>',520);
}
async function manualGo(id){
  var t=tplById(id);if(!t)return;var date=val("rjMDate"),note=val("rjMNote");
  if(!/^\d{4}-\d{2}-\d{2}$/.test(date))return toastMsg("اكتب تاريخ القيد","err");
  var b=document.getElementById("rjMGo");if(b){b.disabled=true;b.textContent="جاري…"}
  try{
    if(R.schemaMissing)throw new Error("محتاجين تعديل قاعدة البيانات الأول");
    await fyLoad(true);
    var used=usedKeys(t.id),key=date.slice(0,7);
    if(used[key]){
      var ok=false;try{ok=await askConfirm("القالب ده اتعملّه مسودة لفترة "+periodLabel(date)+" قبل كده (قيد "+(used[key].entry_no||"")+"). تعمل مسودة تانية لنفس الشهر؟",{title:"نفس الفترة",ok:"أيوه، اعمل واحدة تانية",cancel:"لأ"})}catch(e){}
      if(!ok){if(b){b.disabled=false;b.textContent="📄 اعمل المسودة"}return}
      var n=2;while(used[key+"#"+n])n++;key=key+"#"+n;
    }
    var r=await makeDraft(t,date,key,{note:note});
    if(r.dup)throw new Error("الفترة دي اتعملت من جهاز تاني دلوقتي — اعمل تحديث");
    if(r.err)throw new Error(r.err);
    closeDlg();toastMsg("✓ اتعملت مسودة رقم "+r.entry.entry_no+" — مستنية ترحيلك","ok");
    try{if(typeof glLoad==="function")await glLoad(true,true)}catch(e){}
    afterCount();
  }catch(e){if(b){b.disabled=false;b.textContent="📄 اعمل المسودة"}toastMsg("تعذر: "+(e&&e.message||e),"err")}
}

/* ---------- سجل القالب ---------- */
function history(id){
  var t=tplById(id);if(!t)return;var runs=R.runs.filter(function(r){return String(r.template_id)===String(id)}).sort(function(a,b){return String(b.entry_date).localeCompare(String(a.entry_date))});
  var ls=tplLines(id);
  var h='<div class="rj-hint" style="margin-bottom:8px">اليومية: <b>'+esc(jrLabel(t.journal_id))+'</b> · التكرار: <b>'+esc(freqOf(t)[1])+'</b>'+(t.start_date?' · من <b>'+dmy(t.start_date)+'</b>':"")+(t.end_date?' إلى <b>'+dmy(t.end_date)+'</b>':"")+'</div>';
  h+='<div class="rj-sec">السطور</div><div class="rj-wrap"><table class="rj-t" style="min-width:640px"><thead><tr><th>#</th><th>الحساب</th><th>البيان</th><th>مركز التكلفة</th><th>مدين</th><th>دائن</th></tr></thead><tbody>'+ls.map(function(l,i){var cc=l.cost_center_id||ccFromDesc(l.description);return'<tr><td>'+(i+1)+'</td><td class="nw">'+esc(accLabel(l.account_id))+'</td><td>'+esc(stripCc(l.description))+'</td><td class="nw">'+esc(ccLabel(cc)||"—")+'</td><td class="num">'+(+l.debit?money(l.debit):"")+'</td><td class="num">'+(+l.credit?money(l.credit):"")+'</td></tr>'}).join("")+'</tbody><tfoot><tr><td colspan="4">الإجمالي</td><td class="num">'+money(tplTotal(id))+'</td><td class="num">'+money(ls.reduce(function(s,l){return s+(+l.credit||0)},0))+'</td></tr></tfoot></table></div>';
  h+='<div class="rj-sec">المسودات اللي اتعملت <span class="rj-hint">('+runs.length+')</span></div>';
  h+=runs.length?'<div class="rj-wrap"><table class="rj-t rj-hist" style="min-width:560px"><thead><tr><th>الفترة</th><th>تاريخ القيد</th><th>رقم القيد</th><th>الحالة</th><th>اتعمل</th></tr></thead><tbody>'+runs.map(function(r){var s=runState(r);return'<tr><td class="nw">'+esc(String(r.period_key).replace(/#(\d+)$/," (نسخة $1)"))+'</td><td class="nw">'+dmy(r.entry_date)+'</td><td class="nw"><b>'+esc(r.entry_no||"—")+'</b></td><td><span class="rj-st '+s[1]+'">'+s[0]+'</span></td><td class="nw">'+dmy(String(r.created_at||"").slice(0,10))+(r.created_by?'<div class="sub">'+esc(r.created_by)+'</div>':"")+'</td></tr>'}).join("")+'</tbody></table></div>':'<div class="rj-empty">لسه مفيش مسودات من القالب ده</div>';
  shell("🕘 "+esc(t.name),h,860);
}

/* ---------- إيقاف / حذف ---------- */
async function toggle(id){
  var t=tplById(id);if(!t)return;var on=t.active===false;
  try{var u=await sb.from("gl_recurring_templates").update({active:on,updated_at:new Date().toISOString(),updated_by:userName()||null}).eq("id",id);if(u.error)throw u.error;t.active=on;toastMsg(on?"▶ القالب اشتغل":"⏸ القالب اتوقف — مش هيتجهز منه حاجة","ok");
    if(on&&dueList(t,today()).length){var r=await generate();if(r&&r.made&&r.made.length)toastMsg("✓ اتجهز "+r.made.length+" مسودة","ok")}
    renderIfOpen()}catch(e){toastMsg("تعذر: "+(e&&e.message||e),"err")}
}
async function del(id){
  var t=tplById(id);if(!t)return;
  var ok=false;try{ok=await askConfirm("حذف القالب «"+t.name+"»؟\n\nالمسودات والقيود اللي اتعملت منه قبل كده مش هتتأثر، بس مش هيتجهز منه حاجة تاني.",{title:"حذف قالب دوري",ok:"أيوه، احذف",cancel:"إلغاء",danger:true})}catch(e){}
  if(!ok)return;
  try{var a=await sb.from("gl_recurring_template_lines").delete().eq("template_id",id);if(a.error)throw a.error;var b=await sb.from("gl_recurring_templates").delete().eq("id",id);if(b.error)throw b.error;toastMsg("✓ اتحذف القالب","ok");await load();renderIfOpen()}catch(e){toastMsg("تعذر الحذف: "+(e&&e.message||e),"err")}
}

/* ---------- المسودات: عرض / تعديل / ترحيل ---------- */
async function ensureEntry(id){
  var g=gs();if(!g)return false;if((g.entries||[]).some(function(x){return String(x.id)===String(id)}))return true;
  try{var e=await sb.from("gl_entries").select("*").eq("id",id).single();if(e.error)throw e.error;var l=await sb.from("gl_entry_lines").select("*").eq("entry_id",id).order("line_no",{ascending:true});if(l.error)throw l.error;g.entries.push(e.data);(l.data||[]).forEach(function(x){g.lines.push(x)});return true}catch(e){toastMsg("تعذر تحميل القيد: "+(e&&e.message||e),"err");return false}
}
async function viewEntry(id){if(await ensureEntry(id))glViewEntry(id)}
async function editEntry(id){if(await ensureEntry(id))glEditEntry(id)}
async function post(id){if(!(await ensureEntry(id)))return;try{await glPost(id)}catch(e){}await load();renderIfOpen()}
async function refresh(){R.loaded=false;renderIfOpen();await load();renderIfOpen()}
async function runNow(){
  if(!can("add"))return toastMsg("مش معاك صلاحية","err");
  if(R.genBusy)return toastMsg("التجهيز شغال دلوقتي","ok");var p=generate();renderIfOpen();var r=await p;
  if(r.err)toastMsg(r.err==="schema"?"محتاجين تعديل قاعدة البيانات الأول":"تعذر: "+r.err,"err");
  else if(r.made&&r.made.length)toastMsg("✓ اتجهز "+r.made.length+" مسودة — مستنية ترحيلك","ok");
  else if(r.fails&&r.fails.length)toastMsg("⚠ "+(r.fails[0].err||"تعذر"),"err");
  else toastMsg("مفيش فترات جديدة مستحقة ✓","ok");
  renderIfOpen();
}

/* ---------- تنبيه مرة في اليوم ---------- */
function alertKey(){return"igRjAlert:"+userKey()+":"+co()+":"+today()}
function modalOpen(){if(document.getElementById("igRjDlg")||document.getElementById("glRecDlg")||document.getElementById("igRjAlert"))return true;var mb=document.getElementById("modalBackdrop");if(mb&&mb.offsetParent!==null&&getComputedStyle(mb).display!=="none"&&mb.children.length)return true;return false}
function showAlert(tries){
  var P=pending();if(!P.length||!(can("post")||can("add")))return;
  try{if(localStorage.getItem(alertKey()))return}catch(e){}
  if(typeof currentPage!=="undefined"&&currentPage==="gl"&&gs()&&gs().tab==="recurring")return;
  if(modalOpen()){if((tries||0)<15)setTimeout(function(){showAlert((tries||0)+1)},20000);return}
  try{localStorage.setItem(alertKey(),"1")}catch(e){}
  addCss();var sum=P.reduce(function(s,p){return s+(+p.entry.total_debit||0)},0);
  var ov=document.createElement("div");ov.id="igRjDlg";ov.setAttribute("data-alert","1");
  ov.innerHTML='<div class="rj-card" id="igRjAlert" style="max-width:460px"><div class="rj-top"><b>🔁 قيود دورية مطلوب ترحيلها</b><button type="button" class="rj-x" onclick="igRecurJe.close()" aria-label="إغلاق">✕</button></div><div class="rj-in"><div class="rj-al"><div class="ic">📌</div><div style="line-height:1.8;font-size:13px">عندك <b>'+P.length+'</b> '+(P.length===1?"قيد دوري":P.length<=10?"قيود دورية":"قيد دوري")+' اتجهزت مسودة ومستنية ترحيلك، بإجمالي <b style="direction:ltr;unicode-bidi:isolate">'+money(sum)+'</b>.<div class="rj-hint">'+P.slice(0,3).map(function(p){return esc((p.tpl?p.tpl.name:"")+" — "+dmy(p.entry.entry_date))}).join("<br>")+(P.length>3?"<br>…":"")+'</div></div></div><div class="rj-foot"><button type="button" class="btn primary" onclick="igRecurJe.open()">فتح القيود الدورية</button><button type="button" class="btn ghost" onclick="igRecurJe.close()">لاحقًا</button></div></div></div>';
  ov.addEventListener("click",function(e){if(e.target===ov)closeDlg()});
  document.body.appendChild(ov);
}
function openScreen(){closeDlg();try{if(typeof currentPage!=="undefined"&&currentPage==="gl"){glSetTab("recurring");return}go("gl");var n=0,iv=setInterval(function(){n++;if(typeof currentPage!=="undefined"&&currentPage==="gl"&&document.getElementById("content")){clearInterval(iv);try{if(typeof glNavTab==="function")glNavTab("recurring");else glSetTab("recurring")}catch(e){}}if(n>40)clearInterval(iv)},100)}catch(e){}}

/* ---------- كارت لوحة التحكم ---------- */
function dashCard(){
  if(typeof currentPage==="undefined"||currentPage!=="dashboard")return;
  var sec=document.querySelector("#content section.dx");if(!sec)return;
  var P=R.loaded?pending():[];var g=sec.querySelector(".dxa .dxa-g");
  var old=sec.querySelector(".igrj-a");
  if(!P.length||!(can("post")||can("add"))){if(old)old.remove();return}
  var sum=P.reduce(function(s,p){return s+(+p.entry.total_debit||0)},0),sig=P.length+"|"+sum;
  if(old&&old.__sig===sig)return;if(old)old.remove();
  var html='<button type="button" class="dxa-c a-amber igrj-a" onclick="igRecurJe.open()"><span class="dxa-ic">🔁</span><span class="dxa-b"><span class="dxa-n">'+P.length+'</span><span class="dxa-t">قيود دورية مطلوب ترحيلها</span><span class="dxa-s">مسودات جاهزة بإجمالي '+money(sum)+' · راجعها ورحّلها</span></span><span class="dxa-go" aria-hidden="true">‹</span></button>';
  if(g){g.insertAdjacentHTML("afterbegin",html)}
  else{var host=sec.querySelector(".dx-kpis")||sec.firstElementChild;if(!host)return;var w=document.createElement("div");w.className="igrj-a";w.style.cssText="margin:8px 0";w.innerHTML='<div class="dxa"><div class="dxa-g">'+html.replace(' igrj-a','')+'</div></div>';host.insertAdjacentElement("beforebegin",w)}
  var n=sec.querySelector(".igrj-a");if(n)n.__sig=sig;
}
var dq=0;function dashSched(){if(dq)return;dq=1;setTimeout(function(){dq=0;try{dashCard()}catch(e){}},120)}

/* ---------- علامة على المسودات في قيود يومية ---------- */
function hookEntries(){
  if(typeof window.glRenderEntries!=="function"||window.glRenderEntries.__rj)return;
  var orig=window.glRenderEntries;
  var f=function(){var h=orig.apply(this,arguments);try{if(typeof h==="string"&&h.indexOf("[دوري:")>=0)h=h.replace(/<td class="desc">([^<]*?)\s*—\s*\[دوري:\s*([^\]<]*)\]\s*<\/td>/g,function(m,d,n){return'<td class="desc">'+d+'<span class="rj-badge" title="قيد دوري من قالب «'+n+'» — مطلوب ترحيله">🔁 دوري — مطلوب ترحيله</span></td>'})}catch(e){}return h};
  f.__rj=1;window.glRenderEntries=f;
}
function hookView(){
  if(typeof window.viewGL!=="function"||window.viewGL.__rj)return;var o=window.viewGL;
  var f=function(){var h=o.apply(this,arguments);try{if(typeof h==="string")h=h.replace("قوالب قيد متكررة — إنشاء مسودة من قالب بتاريخ تختاره (بدون ترحيل أو إنشاء تلقائي)","قوالب قيود متكررة (مرتبات، إيجار، مصاريف ثابتة) — بتتجهز مسودة في ميعادها والترحيل بإيدك")}catch(e){}return h};f.__rj=1;window.viewGL=f;
}

/* ---------- التشغيل لوحده ---------- */
var AUTO={key:"",timer:0,last:0};
function autoTick(){
  try{
    if(typeof currentUser==="undefined"||!currentUser||typeof masterLoaded==="undefined"||!masterLoaded)return;
    var k=userKey()+"|"+co();
    var due=k!==AUTO.key||Date.now()-AUTO.last>30*60000;
    if(!due||R.genBusy)return;
    if(k!==AUTO.key){R.loaded=false}
    AUTO.key=k;AUTO.last=Date.now();
    setTimeout(async function(){
      if(!can("add")&&!can("post"))return;
      try{if(can("add")){await generate()}else{await load()}}catch(e){}
      if(AUTO.key===k)showAlert(0);
    },AUTO.first?0:4000);AUTO.first=1;
  }catch(e){}
}

function install(){
  addCss();
  window.glRenderRecurring=render;
  window.glRecSaveTemplate=fromPicked;
  window.glRecRunDialog=manual;
  window.glRecRenameDialog=function(id){edit(id)};
  window.glRecDelete=del;
  window.glRecRefresh=refresh;
  hookEntries();hookView();
  var c=document.getElementById("content")||document.body;new MutationObserver(dashSched).observe(c,{childList:true,subtree:true});
  setInterval(autoTick,5000);setTimeout(autoTick,1500);
}

window.igRecurJe={render:render,load:load,generate:generate,pending:pending,refresh:refresh,runNow:runNow,edit:edit,fromPosted:fromPosted,manual:manual,history:history,toggle:toggle,del:del,viewEntry:viewEntry,editEntry:editEntry,post:post,open:openScreen,close:closeDlg,dueList:dueList,occDate:occDate,
  _add:addLine,_rm:rmLine,_set:setF,_fmt:fmtF,_pick:pick,_pkey:pkey,_save:save,_prev:function(){var d=document.getElementById("rjDom");if(d&&document.activeElement===d&&ED)ED.domTouched=1;prev()},_sd:sdChanged,_manualGo:manualGo};
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",install);else install();
})();
