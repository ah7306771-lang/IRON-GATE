/* ===== igAdvEdit (27/12/2026): سلف الموظفين — تعديل كامل للسلفة قبل الترحيل (المسار خزنة/بنك/عهدة)، ترتيب الجدول بالضغط على العنوان، وتكبير/تصغير الأعمدة بالسحب ===== */
(function(){
"use strict";
var R2=function(x){return Math.round((+x||0)*100)/100};
function esc(s){try{return escapeHtml(String(s==null?"":s))}catch(_){return String(s==null?"":s).replace(/[&<>"']/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]})}}
function escA(s){try{return escapeAttr(String(s==null?"":s))}catch(_){return esc(s)}}
function advById(id){try{return(state.hrAdvances||[]).find(function(x){return x&&String(x.id)===String(id)})||null}catch(_){return null}}
function meName(){try{var u=(typeof curU==="function"&&curU())||{};return u.name||u.username||""}catch(_){return""}}
function meNo(){try{var u=(typeof curU==="function"&&curU())||{};return u.no==null?"":String(u.no)}catch(_){return""}}
function custIds(a){try{return[].concat(a&&a.custodyEntryIds||[],a&&a.custodyEntryId?[a.custodyEntryId]:[]).filter(Boolean).map(String).filter(function(v,i,s){return s.indexOf(v)===i})}catch(_){return[]}}
function cc(){return(typeof custodyCache!=="undefined"&&custodyCache)?custodyCache:null}
function custRowById(id){var c=cc();if(!c||!Array.isArray(c.entries))return null;return c.entries.find(function(x){return x&&String(x.id)===String(id)})||null}
function custAccByCode(code){var c=cc();if(!c||!Array.isArray(c.accounts))return null;return c.accounts.find(function(x){return x&&String(x.code)===String(code)})||null}
function custAccById(id){var c=cc();if(!c||!Array.isArray(c.accounts))return null;return c.accounts.find(function(x){return x&&String(x.id)===String(id)})||null}
function paidInst(a){var t=0;(a&&a.installments||[]).forEach(function(i){try{t+=typeof hrAdvPaid==="function"?hrAdvPaid(i):(i&&i.deductedRun?+i.amount||0:0)}catch(_){}});return R2(t)}
function canEdit(){try{return(typeof can==="function"&&can("hrAdvances","edit"))||(typeof isAdmin==="function"&&isAdmin())}catch(_){return false}}
async function ensureCustody(){var c=cc();if(!c)return;if(c.loaded&&Array.isArray(c.accounts)&&c.accounts.length)return;try{if(typeof custodyLoad==="function")await custodyLoad()}catch(_){}}

/* ما ينفعش يتعدّل: مترحّلة بقيد، أو اتخصم منها أقساط، أو عليها سداد */
function lockOf(a){
  if(!a)return"السلفة مش موجودة";
  if(a.status==="deleted")return"السلفة محذوفة";
  if(a.status==="rejected")return"السلفة مرفوضة — مينفعش تتعدّل";
  if(paidInst(a)>.005||(a.installments||[]).some(function(i){return i&&i.deductedRun}))return"اتخصم من السلفة أقساط — التعديل ممنوع، استخدم «سداد/تسوية» أو «إعادة جدولة»";
  if((a.repayments||[]).length)return"على السلفة سداد/تسوية — التعديل ممنوع";
  var e=null;try{e=typeof igAdvEntryOf==="function"?igAdvEntryOf(a):null}catch(_){}
  if(e&&e.no)return"السلفة مترحّلة بقيد "+e.no+" — من «المزيد» اختار «إلغاء الترحيل في النظامين»، عدّل، وبعدين رحّلها تاني";
  if(a.postedEntryNo||a.postedEntryId)return"السلفة مترحّلة بقيد "+(a.postedEntryNo||"")+" — من «المزيد» اختار «إلغاء الترحيل في النظامين»، عدّل، وبعدين رحّلها تاني";
  var ids=custIds(a);
  if(ids.length>1)return"السلفة اتصرفت على أكتر من حركة عهدة — عدّل الحركات من شاشة العهد";
  if(!ids.length&&+a.disbursedTotal>.005)return"السلفة اتصرفت — التعديل ممنوع";
  return"";
}
window.igAdvEditLock=lockOf;
window.igAdvCanEditRow=function(a){return canEdit()&&!lockOf(a)};

/* ===== نموذج التعديل ===== */
var CUR=null;
function srcList(kind){try{return(typeof hrAdvSourceChoices==="function"?hrAdvSourceChoices(kind):[])||[]}catch(_){return[]}}
window.igAdvEdSrcSwap=function(keep){
  var k=(document.getElementById("ieSrc")||{}).value||"cash",sel=document.getElementById("ieSrcName");if(!sel)return;
  var list=srcList(k),cur=keep!=null?String(keep):"";
  if(cur&&!list.some(function(x){return String(x.code)===cur})&&CUR&&CUR.source===k&&String(CUR.sourceCode||"")===cur)list=[{code:cur,name:String(CUR.sourceName||"").replace(/^\S+\s*[—–-]\s*/,""),accountId:String(CUR.sourceAccountId||"")}].concat(list);
  sel.innerHTML=(list.length?'<option value="">— اختر '+(k==="custody"?"العهدة":k==="bank"?"البنك":"الخزنة")+' —</option>':'')+list.map(function(x){var acc=String(x.accountId||"");return'<option value="'+escA(x.code)+'" data-acc="'+escA(acc)+'"'+(String(x.code)===cur?" selected":"")+">"+esc(String(x.code)+" — "+(x.name||""))+(acc?"":" (غير مربوط بحساب)")+"</option>"}).join("")||'<option value="">— لا توجد —</option>';
  igAdvEdHint();
};
window.igAdvEdTypeSync=function(){
  var el=document.getElementById("ieTypeAcc");if(!el)return;var id=(document.getElementById("ieType")||{}).value||"";
  var t=(state.hrAdvTypes||[]).find(function(x){return String(x.id)===String(id)})||null;
  if(!t){el.textContent=CUR&&CUR.accountName?"الحساب الحالي: "+(CUR.accountCode?CUR.accountCode+" — ":"")+CUR.accountName:"اختار نوع السلفة علشان الحساب يتحدد";el.className="ie-hint";return}
  if(!t.accountId){el.textContent="⚠️ نوع السلفة «"+(t.name||t.no||"")+"» مش مربوط بحساب — اربطه من «أرقام السلف»";el.className="ie-hint bad";return}
  el.textContent="حساب السلفة: "+(t.accountCode?t.accountCode+" — ":"")+(t.accountName||"");el.className="ie-hint ok";
};
function dmy(iso){var s=String(iso||"");return/^\d{4}-\d{2}-\d{2}/.test(s)?s.slice(8,10)+"/"+s.slice(5,7)+"/"+s.slice(0,4):s}
window.igAdvEdInst=function(fromAmt){
  var n=Math.round(+(document.getElementById("ieN")||{}).value||0),aEl=document.getElementById("ieInstAmt"),st=(document.getElementById("ieStart")||{}).value||"",amt=R2((document.getElementById("ieAmt")||{}).value),eEl=document.getElementById("ieEnd");
  if(!fromAmt&&aEl&&n>0&&amt>0)aEl.value=R2(amt/n);
  if(eEl){var e="";try{e=hrAdvEndDate({instStart:st,instCount:n})}catch(_){}eEl.value=e?dmy(e):"";}
};
function igAdvEdHint(){
  var h=document.getElementById("ieSrcHint");if(!h||!CUR)return;var k=(document.getElementById("ieSrc")||{}).value||"cash",code=(document.getElementById("ieSrcName")||{}).value||"",dt=(document.getElementById("ieDate")||{}).value||"";
  var m=[],ids=custIds(CUR),hasCust=ids.length===1;
  if(k==="custody"&&code){var ca=custAccByCode(code);if(ca&&!ca.gl_account_id&&!ca.gl_account_code)m.push(["bad","العهدة دي مش مربوطة بحساب — القيد مش هيترحّل قبل ربطها من «تكويد العهد»"]);if(ca&&ca.lock_date&&dt&&dt<=String(ca.lock_date).slice(0,10))m.push(["bad","التاريخ داخل فترة مقفولة في العهدة (حتى "+dmy(String(ca.lock_date).slice(0,10))+")"])}
  if(k!=="custody"&&code){var o=(document.getElementById("ieSrcName")||{}).selectedOptions;o=o&&o[0];if(o&&!o.getAttribute("data-acc"))m.push(["bad",(k==="bank"?"البنك":"الخزنة")+" دي مش مربوطة بحساب — الترحيل هيقف لحد ما تتربط"])}
  if(hasCust){if(k==="custody")m.push(["info","حركة العهدة غير المرحّلة المربوطة بالسلفة هتتعدّل معاها (العهدة والتاريخ والمبلغ)"]);else m.push(["warn","السلفة كانت مسحوبة من العهدة (حركة غير مرحّلة). بعد الحفظ الحركة دي هتتلغي من العهدة، والسلفة ترجع «بانتظار الصرف»، وترحّلها من الخزنة/البنك بزرار «ترحيل في النظامين»"])}
  h.innerHTML=m.map(function(x){return'<div class="ie-note '+x[0]+'">'+esc(x[1])+"</div>"}).join("");
}
window.igAdvEdHint=igAdvEdHint;

window.igAdvEditOpen=async function(id){
  var a=advById(id);if(!a)return;
  if(!canEdit()){toast("لا تملك صلاحية تعديل السلف",true);return}
  if(custIds(a).length||a.source==="custody"){await ensureCustody()}
  var lk=lockOf(a);if(lk){toast(lk,true);return}
  if(custIds(a).length===1&&!custRowById(custIds(a)[0])){await ensureCustody();if(!custRowById(custIds(a)[0])){toast("حركة العهدة المربوطة بالسلفة مش محمّلة — افتح شاشة العهد مرة وجرّب تاني",true);return}}
  CUR=a;
  var emps=(state.hrEmployees||[]).filter(function(e){return e&&(!e.termDate||String(e.id)===String(a.empId))});
  var empOpts=emps.map(function(e){return'<option value="'+escA(e.id)+'"'+(String(e.id)===String(a.empId)?" selected":"")+">"+esc(e.name||"")+"</option>"}).join("");
  var gOpts=function(v){return'<option value="">— بدون —</option>'+(state.hrEmployees||[]).map(function(e){return'<option value="'+escA(e.id)+'"'+(String(e.id)===String(v||"")?" selected":"")+">"+esc(e.name||"")+"</option>"}).join("")};
  var types=(state.hrAdvTypes||[]).map(function(t){return'<option value="'+escA(t.id)+'"'+(String(t.id)===String(a.advTypeId)?" selected":"")+">"+esc((t.no||"")+" — "+(t.name||""))+"</option>"}).join("");
  var n=0,per=0,st="";try{n=hrAdvInstCount(a)}catch(_){}try{per=hrAdvInstAmount(a)}catch(_){}try{st=hrAdvInstStart(a)}catch(_){}if(!st)st=String(((a.installments||[])[0]||{}).month||a.instStart||"");if(/^\d{4}-\d{2}$/.test(st))st+="-01";if(!/^\d{4}-\d{2}-\d{2}$/.test(st))st="";
  if(!st&&(a.installments||[])[0]&&a.installments[0].month)st=String(a.installments[0].month).slice(0,7)+"-01";
  if(!st){try{st=hrAdvMonthEnd(a.date||today())}catch(_){st=a.date||""}}
  if(!(n>0))n=1;if(!(per>0))per=R2((+a.amount||0)/n);
  var src=a.source==="bank"?"bank":a.source==="custody"?"custody":"cash";
  var html='<div class="ie-wrap">'+
   '<div class="ie-sec"><div class="ie-st">بيانات السلفة</div><div class="ie-grid">'+
    '<label class="fld"><span>الموظف *</span><select class="inp" id="ieEmp">'+empOpts+'</select></label>'+
    '<label class="fld"><span>التاريخ *</span><input class="inp" id="ieDate" type="date" value="'+escA(String(a.date||"").slice(0,10))+'" onchange="igAdvEdHint()"></label>'+
    '<label class="fld"><span>المبلغ *</span><input class="inp num" id="ieAmt" type="number" step="0.01" min="0" value="'+escA(+a.amount||0)+'" oninput="igAdvEdInst()"></label>'+
    '<label class="fld"><span>نوع السلفة</span><select class="inp" id="ieType" onchange="igAdvEdTypeSync()"><option value="">— بدون —</option>'+types+'</select></label>'+
    '<div id="ieTypeAcc" class="ie-hint ie-full"></div>'+
   '</div></div>'+
   '<div class="ie-sec"><div class="ie-st">مسار الصرف</div><div class="ie-grid">'+
    '<label class="fld"><span>الصرف من *</span><select class="inp" id="ieSrc" onchange="igAdvEdSrcSwap()"><option value="cash"'+(src==="cash"?" selected":"")+'>خزينة</option><option value="bank"'+(src==="bank"?" selected":"")+'>بنك</option><option value="custody"'+(src==="custody"?" selected":"")+'>عهدة</option></select></label>'+
    '<label class="fld"><span>الخزنة / البنك / العهدة *</span><select class="inp" id="ieSrcName" onchange="igAdvEdHint()"></select></label>'+
    '<div id="ieSrcHint" class="ie-full"></div>'+
   '</div></div>'+
   '<div class="ie-sec ie-gold"><div class="ie-st">جدولة الأقساط</div><div class="ie-grid">'+
    '<label class="fld"><span>عدد الأقساط *</span><input class="inp" id="ieN" type="number" min="1" max="60" step="1" value="'+n+'" oninput="igAdvEdInst()"></label>'+
    '<label class="fld"><span>قيمة القسط *</span><input class="inp num" id="ieInstAmt" type="number" min="0" step="0.01" value="'+escA(per)+'" oninput="igAdvEdInst(true)"></label>'+
    '<label class="fld"><span>بداية الاحتساب *</span><input class="inp" id="ieStart" type="date" value="'+escA(st)+'" onchange="igAdvEdInst(true)"></label>'+
    '<label class="fld"><span>نهاية السلفة</span><input class="inp" id="ieEnd" type="text" disabled></label>'+
   '</div></div>'+
   '<div class="ie-sec"><div class="ie-st">الضامن والبيان</div><div class="ie-grid">'+
    '<label class="fld"><span>الضامن 1</span><select class="inp" id="ieG1">'+gOpts(a.guarantor1Id)+'</select></label>'+
    '<label class="fld"><span>الضامن 2</span><select class="inp" id="ieG2">'+gOpts(a.guarantor2Id)+'</select></label>'+
    '<label class="fld ie-full"><span>البيان</span><input class="inp" id="ieNote" value="'+escA(a.note||"")+'"></label>'+
   '</div></div>'+
  '</div>';
  openModal("تعديل السلفة — "+(typeof hrEmpName==="function"?hrEmpName(a.empId):""),html,function(){igAdvEditSave(a.id);return false});
  try{var m=document.querySelector("#modalBackdrop .modal");if(m)m.classList.add("modal-wide","ie-modal")}catch(_){}
  try{var ok=document.querySelector("#modalBackdrop .mfoot .btn:not(.ghost)");if(ok)ok.textContent="💾 حفظ التعديل"}catch(_){}
  if(src==="custody")await ensureCustody();
  igAdvEdSrcSwap(a.sourceCode||"");igAdvEdTypeSync();igAdvEdInst(true);
};

var saving=false;
window.igAdvEditSave=async function(id){
  if(saving)return;var a=advById(id);if(!a)return;
  if(!canEdit()){toast("لا تملك صلاحية تعديل السلف",true);return}
  var lk=lockOf(a);if(lk){toast(lk,true);return}
  var g=function(k){return String((document.getElementById(k)||{}).value||"")};
  var empId=g("ieEmp"),date=g("ieDate").slice(0,10),amt=R2(g("ieAmt")),typeId=g("ieType"),src=g("ieSrc")||"cash",code=g("ieSrcName"),note=g("ieNote").trim();
  var n=Math.round(+g("ieN")||0),per=R2(g("ieInstAmt")),st=g("ieStart").slice(0,10);
  if(!empId){toast("اختار الموظف",true);return}
  if(!/^\d{4}-\d{2}-\d{2}$/.test(date)){toast("التاريخ غير صحيح",true);return}
  if(!(amt>0)){toast("المبلغ لازم يكون أكبر من صفر",true);return}
  if(!code&&a.status!=="requested"){toast("اختار "+(src==="custody"?"العهدة":src==="bank"?"البنك":"الخزنة")+" اللي هتتصرف منها السلفة",true);return}
  if(!(n>=1&&n<=60)){toast("عدد الأقساط من 1 لـ 60",true);return}
  if(!(per>0)){toast("قيمة القسط لازم تكون أكبر من صفر",true);return}
  if(R2(per*(n-1))>=amt&&n>1){toast("قيمة القسط × عدد الأقساط أكبر من المبلغ — راجع القسط",true);return}
  if(!/^\d{4}-\d{2}-\d{2}$/.test(st)){toast("اختار بداية الاحتساب",true);return}
  try{var lm=hrAdvLimitCheck(empId,amt,a.id);if(lm){toast(lm,true);return}}catch(_){}
  var t=(state.hrAdvTypes||[]).find(function(x){return String(x.id)===String(typeId)})||null;
  if(t&&!t.accountId){toast("نوع السلفة «"+(t.name||t.no||"")+"» مش مربوط بحساب — اربطه من «أرقام السلف» الأول",true);return}
  var opt=(document.getElementById("ieSrcName")||{}).selectedOptions;opt=opt&&opt[0];
  var srcName=opt&&code?String(opt.textContent||"").replace(/\s*\(غير مربوط بحساب\)\s*$/,""):"";
  var srcAcc=opt&&code?String(opt.getAttribute("data-acc")||""):"";
  var ids=custIds(a),hasCust=ids.length===1,row=hasCust?custRowById(ids[0]):null;
  if(hasCust&&!row){toast("حركة العهدة المربوطة مش محمّلة — افتح شاشة العهد وجرّب تاني",true);return}
  var newCa=src==="custody"&&code?custAccByCode(code):null;
  if(src==="custody"&&code&&!newCa){toast("العهدة "+code+" مش موجودة في «تكويد العهد»",true);return}
  if(newCa&&newCa.lock_date&&date<=String(newCa.lock_date).slice(0,10)){toast("التاريخ داخل فترة مقفولة في العهدة (حتى "+dmy(String(newCa.lock_date).slice(0,10))+")",true);return}
  if(row){var oldCa=custAccById(row.account_id);if(oldCa&&oldCa.lock_date&&String(row.entry_date||"").slice(0,10)<=String(oldCa.lock_date).slice(0,10)){toast("حركة العهدة الحالية داخل فترة مقفولة — مينفعش تتغير",true);return}}
  var advAcc={id:t?String(t.accountId||""):String(a.accountId||""),code:t?String(t.accountCode||""):String(a.accountCode||""),name:t?String(t.accountName||""):String(a.accountName||"")};
  if(row&&src!=="custody"){
    var ok=await askConfirm("السلفة كانت مسحوبة من العهدة بحركة غير مرحّلة ("+fmt(row.amount)+").\n\nبعد الحفظ هتتلغي حركة العهدة دي، والسلفة ترجع «بانتظار الصرف» من "+(src==="bank"?"البنك":"الخزنة")+" «"+srcName+"»، وترحّلها بزرار «ترحيل في النظامين».",{title:"تغيير مسار السلفة",ok:"نعم، احفظ",cancel:"رجوع"});
    if(!ok)return;
  }
  saving=true;var who=meName(),now=new Date().toISOString();
  try{
    /* 1) حركة العهدة غير المرحّلة المربوطة بالسلفة */
    if(row){
      if(src==="custody"){
        var tN=t?(t.no||""):(a.advTypeNo||""),tNm=t?(t.name||""):(a.advTypeName||"");
        var desc="سلفة بعهدة — "+((tN?tN+" ":"")+tNm)+" — "+(typeof hrEmpName==="function"?hrEmpName(empId):"")+(note?" — "+note:"");
        var f={account_id:newCa.id,entry_date:date,amount:amt,description:desc,updated_by:who,updated_at:now};
        if(advAcc.id){f.gl_account_id=advAcc.id;f.gl_account_code=advAcc.code||null;f.gl_account_name=advAcc.name||null}
        var q=await sb.from("custody_entries").update(f).eq("id",row.id).is("gl_entry_id",null).select();
        if(q.error)throw new Error("تعذر تعديل حركة العهدة: "+q.error.message);
        if(!(q.data||[]).length)throw new Error("حركة العهدة اترحّلت أو اتغيرت من شاشة تانية — حدّث الصفحة وجرّب تاني");
        Object.assign(row,q.data[0]||f);
        a.disbursedTotal=amt;
      }else{
        var d=await sb.from("custody_entries").update({deleted_at:now,updated_by:who,updated_at:now}).eq("id",row.id).is("gl_entry_id",null).select();
        if(d.error)throw new Error("تعذر إلغاء حركة العهدة: "+d.error.message);
        if(!(d.data||[]).length)throw new Error("حركة العهدة اترحّلت أو اتغيرت من شاشة تانية — حدّث الصفحة وجرّب تاني");
        try{var c=cc();if(c&&Array.isArray(c.entries))c.entries=c.entries.filter(function(x){return String(x.id)!==String(row.id)})}catch(_){}
        a.prevCustodyEntryId=String(row.id);
        delete a.custodyEntryId;delete a.custodyEntryIds;delete a.disbursedAt;delete a.autoDisbursed;delete a.disbursePath;
        a.disbursedTotal=0;if(a.status==="disbursed")a.status="approved";
      }
    }
    /* 2) بيانات السلفة */
    var before={emp:a.empId,date:a.date,amount:a.amount,source:a.source,sourceCode:a.sourceCode,type:a.advTypeId,note:a.note,n:hrAdvInstCount(a),per:hrAdvInstAmount(a),st:hrAdvInstStart(a)};
    a.empId=empId;a.date=date;a.amount=amt;a.note=note;
    a.source=src;a.sourceCode=code;a.sourceName=srcName;a.sourceAccountId=src==="custody"?String((newCa&&newCa.gl_account_id)||srcAcc||""):srcAcc;
    if(t){a.advTypeId=t.id;a.advTypeNo=t.no||"";a.advTypeName=t.name||"";a.accountId=String(t.accountId||"");a.accountCode=t.accountCode||"";a.accountName=t.accountName||""}
    else{a.advTypeId="";a.advTypeNo="";a.advTypeName=""}
    a.guarantor1Id=g("ieG1");a.guarantor2Id=g("ieG2");
    var tot=Math.round(amt*100),perC=Math.round(per*100),list=[],y=+st.slice(0,4),mo=+st.slice(5,7);
    for(var k=0;k<n;k++){list.push({no:k+1,month:y+"-"+String(mo).padStart(2,"0"),amount:(k===n-1?Math.max(0,tot-perC*(n-1)):perC)/100,start:st});mo++;if(mo>12){mo=1;y++}}
    a.installments=list;a.instStart=st;a.instCount=n;a.instAmount=per;try{a.instEnd=hrAdvEndDate(a)}catch(_){}
    a.updatedAt=now;a.updatedBy=meNo();
    var lab={emp:"الموظف",date:"التاريخ",amount:"المبلغ",source:"نوع المصدر",sourceCode:"الخزنة/البنك/العهدة",type:"نوع السلفة",note:"البيان",n:"عدد الأقساط",per:"قيمة القسط",st:"بداية الاحتساب"};
    var after={emp:a.empId,date:a.date,amount:a.amount,source:a.source,sourceCode:a.sourceCode,type:a.advTypeId,note:a.note,n:a.instCount,per:a.instAmount,st:a.instStart};
    var ch=[];Object.keys(lab).forEach(function(k){if(String(before[k]==null?"":before[k])!==String(after[k]==null?"":after[k]))ch.push({f:lab[k],from:String(before[k]==null?"":before[k]),to:String(after[k]==null?"":after[k])})});
    if(ch.length)(a.editLog=a.editLog||[]).push({at:now,by:who,changes:ch});
    try{saveState()}catch(_){}try{igSyncPushBg("hrAdvances",a)}catch(_){}
    try{hrAudit("adv_edit_full","تعديل سلفة "+(hrAdvNoFull(a)||"")+" للموظف "+hrEmpName(empId)+" — "+ch.map(function(x){return x.f}).join("، "))}catch(_){}
    try{closeModal()}catch(_){}
    toast(row&&src!=="custody"?"✓ اتحفظ التعديل — حركة العهدة اتلغت والسلفة بانتظار الصرف من "+srcName:"✓ اتحفظ تعديل السلفة");
    try{if(typeof custodyLoad==="function"&&row)custodyLoad()}catch(_){}
    try{go("hrAdvances")}catch(_){}
  }catch(e){toast(String((e&&e.message)||e),true)}
  finally{saving=false}
};

/* تعديل سريع / تعديل كامل القدام → نموذج واحد كامل */
window.hrAdvEditForm=function(id){return window.igAdvEditOpen(id)};
window.hrAdvEditInline=function(id){return window.igAdvEditOpen(id)};

/* زرار ✏️ في السطر + تنظيف قايمة «المزيد» */
function hookBtns(){
  var b=window.hrAdvSchedBtn;if(typeof b==="function"&&!b.__ig333){var w=function(a){var h="";try{h=b.apply(this,arguments)||""}catch(_){}try{if(a&&canEdit()&&a.status!=="deleted"&&a.status!=="rejected"){var lk=lockOf(a);h='<button type="button" class="btn ghost sm ie-edit-btn'+(lk?" ie-locked":"")+'" onclick="igAdvEditOpen(\''+escA(a.id)+'\')" title="'+escA(lk||"تعديل السلفة (الموظف، المبلغ، التاريخ، الخزنة/البنك/العهدة، الأقساط)")+'">'+(lk?"🔒":"✏️")+" تعديل</button> "+h}}catch(_){}return h};w.__ig333=1;window.hrAdvSchedBtn=w}
  var m=window.hrAdvMore;if(typeof m==="function"&&!m.__ig333){var wm=function(id){var r=m.apply(this,arguments);try{var dd=document.querySelector(".hr-adv-dropdown .hr-adv-dd-body");var a=advById(id);if(dd&&a){[].slice.call(dd.querySelectorAll("button")).forEach(function(x){var oc=x.getAttribute("onclick")||"";if(/hrAdvEditInline|hrAdvEditForm/.test(oc))x.remove()});if(canEdit()){var lk=lockOf(a);var nb=document.createElement("button");nb.className="hr-adv-di";nb.setAttribute("onclick","document.querySelectorAll('.hr-adv-dropdown').forEach(function(e){e.remove()});setTimeout(function(){igAdvEditOpen('"+String(a.id).replace(/[^0-9a-zA-Z_\-]/g,"")+"')},0)");nb.textContent=lk?"🔒 تعديل السلفة (مقفولة)":"✏️ تعديل السلفة (المسار والمبلغ والأقساط)";if(lk)nb.title=lk;dd.insertBefore(nb,dd.firstChild)}}}catch(_){}return r};wm.__ig333=1;window.hrAdvMore=wm}
}

/* ===== ترتيب الجدول ===== */
function uKey(p){return"igAdv"+p+":"+(meNo()||"0")}
function lsGet(k,d){try{var v=localStorage.getItem(k);return v?JSON.parse(v):d}catch(_){return d}}
function lsSet(k,v){try{if(v==null)localStorage.removeItem(k);else localStorage.setItem(k,JSON.stringify(v))}catch(_){}}
function sortKey(a,col){
  try{
    switch(col){
      case"emp":return hrEmpName(a.empId);
      case"date":return String(a.date||"");
      case"amt":return+a.amount||0;
      case"src":return hrAdvSourceShort(a);
      case"no":return hrAdvNoFull(a)||"";
      case"acc":return String(a.accountName||"");
      case"inst-n":return hrAdvInstCount(a)||0;
      case"inst-amt":return hrAdvInstAmount(a)||0;
      case"inst-st":return hrAdvInstStart(a)||String(((a.installments||[])[0]||{}).month||a.instStart||"");
      case"inst-end":return(typeof hrAdvEndDate==="function"?hrAdvEndDate(a):"")||String(((a.installments||[]).slice(-1)[0]||{}).month||"");
      case"note":return String(a.note||"");
      case"st":var s=typeof igAdvState==="function"?igAdvState(a):null;return s?s.label:String(a.status||"");
    }
  }catch(_){}return"";
}
function cmp(x,y){var e1=x===""||x==null,e2=y===""||y==null;if(e1&&e2)return 0;if(e1)return 1;if(e2)return-1;if(typeof x==="number"&&typeof y==="number")return x-y;return String(x).localeCompare(String(y),"ar",{numeric:true})}
function process(h){
  if(typeof h!=="string"||h.indexOf("hr-adv-tbl")<0)return h;
  /* جدول السلف بيتحكم في عرض أعمدته هنا — نطلّعه من المكبّر العام (اللي كان بيتمسح مع عناوين الأعمدة) */
  h=h.replace('class="hr-adv-tbl"','class="hr-adv-tbl no-resize"');
  var i0=h.indexOf("<tbody>",h.indexOf("hr-adv-tbl")),i1=h.indexOf("</tbody>",i0);if(i0<0||i1<0)return h;
  var body=h.slice(i0+7,i1),parts=body.split(/(?=<tr><td class="c-emp")/),lead="";
  if(parts.length&&parts[0].indexOf('<tr><td class="c-emp"')!==0)lead=parts.shift();
  var list=state.hrAdvances||[];if(parts.length!==list.length)return h;
  var rows=parts.map(function(r,i){var a=list[i];return{a:a,i:i,html:r.replace(/^<tr>/,'<tr data-adv-id="'+escA(a&&a.id)+'">')}});
  var s=lsGet(uKey("Sort"),null);
  if(s&&s.k){var dir=s.d==="desc"?-1:1;rows.sort(function(p,q){var c=cmp(sortKey(p.a,s.k),sortKey(q.a,s.k));if(c===0)return p.i-q.i;var e1=sortKey(p.a,s.k),e2=sortKey(q.a,s.k);if(e1===""||e1==null||e2===""||e2==null)return c;return c*dir})}
  return h.slice(0,i0+7)+lead+rows.map(function(r){return r.html}).join("")+h.slice(i1);
}
function hookView(){
  var v=window.viewHrAdvances;if(typeof v!=="function"||v.__ig333)return;
  var w=function(){var h=v.apply(this,arguments);try{h=process(String(h))}catch(e){console.warn("igAdvEdit sort",e)}return h};
  w.__ig333=1;if(v.__r15)w.__r15=v.__r15;window.viewHrAdvances=w;
}
function colOf(th){
  var tbl=th.closest("table");if(!tbl)return"";var idx=[].indexOf.call(th.parentNode.children,th);var tr=tbl.querySelector("tbody tr[data-adv-id]")||tbl.querySelector("tbody tr");if(!tr)return"";var td=tr.children[idx];if(!td)return"";var m=/\bc-([a-z\-]+)/.exec(td.className||"");return m?m[1]:"";
}
function rerender(){try{var c=document.getElementById("content");if(c&&currentPage==="hrAdvances"&&window.igAdvTab!=="direct"){var sx=window.scrollX,sy=window.scrollY,wr=document.querySelector("#content .ig-adv-wrap"),wl=wr?wr.scrollLeft:0;c.innerHTML=window.viewHrAdvances();decorate();var w2=document.querySelector("#content .ig-adv-wrap");if(w2)w2.scrollLeft=wl;window.scrollTo(sx,sy)}else go("hrAdvances")}catch(_){try{go("hrAdvances")}catch(__){}}}
function toggleSort(col){var s=lsGet(uKey("Sort"),null);if(s&&s.k===col){if(s.d==="asc")s={k:col,d:"desc"};else s=null}else s={k:col,d:"asc"};lsSet(uKey("Sort"),s);rerender()}

/* ===== تكبير/تصغير الأعمدة ===== */
function widths(){return lsGet(uKey("Cols"),null)}
function applyWidths(tbl){
  var W=widths(),ths=[].slice.call(tbl.querySelectorAll("thead th"));
  var wrap=tbl.closest(".ig-adv-wrap")||tbl.parentNode;
  if(!W||!Object.keys(W).length){if(tbl.dataset.igW){tbl.style.removeProperty("width");tbl.style.removeProperty("min-width");tbl.style.removeProperty("table-layout");ths.forEach(function(th){th.style.removeProperty("width");th.style.removeProperty("min-width");th.style.removeProperty("max-width")});delete tbl.dataset.igW;if(wrap)wrap.classList.remove("ie-scroll")}return}
  var sum=0;ths.forEach(function(th){var c=th.getAttribute("data-col")||colOf(th),px=W[c];if(!(px>0))px=Math.round(th.getBoundingClientRect().width)||80;th.style.setProperty("width",px+"px","important");th.style.setProperty("min-width",px+"px","important");th.style.setProperty("max-width",px+"px","important");sum+=px});
  tbl.style.setProperty("table-layout","fixed","important");tbl.style.setProperty("width",sum+"px","important");tbl.style.setProperty("min-width",sum+"px","important");tbl.dataset.igW="1";if(wrap)wrap.classList.add("ie-scroll");
}
function decorate(){
  var tbl=document.querySelector("#content .hr-adv-tbl");if(!tbl||currentPage!=="hrAdvances")return;
  var s=lsGet(uKey("Sort"),null);
  try{tbl.classList.add("no-resize");[].slice.call(tbl.querySelectorAll("thead .col-rs, :scope>colgroup.rs-cg")).forEach(function(x){x.remove()});tbl.classList.remove("rs-fixed")}catch(_){}
  [].slice.call(tbl.querySelectorAll("thead th")).forEach(function(th){
    var c=colOf(th);if(c)th.setAttribute("data-col",c);
    var sortable=c&&c!=="act";th.classList.toggle("ie-sortable",!!sortable);
    if(sortable){if(s&&s.k===c)th.setAttribute("data-ie-sort",s.d);else th.removeAttribute("data-ie-sort");if(!th.title)th.title="اضغط للترتيب — واسحب الحافة لتكبير أو تصغير العمود"}
    if(!th.querySelector(".ie-rz")){var g=document.createElement("span");g.className="ie-rz";g.setAttribute("aria-hidden","true");th.appendChild(g)}
  });
  applyWidths(tbl);
  var bar=document.querySelector("#content .hr-adv-bar-primary");
  if(bar){var rb=bar.querySelector(".ie-reset");var need=!!(widths()||s);if(need&&!rb){rb=document.createElement("button");rb.type="button";rb.className="btn ghost ie-reset";rb.textContent="↺ رجّع الأعمدة والترتيب";rb.title="يرجّع عرض الأعمدة وترتيب الجدول للأصل";rb.onclick=function(){lsSet(uKey("Cols"),null);lsSet(uKey("Sort"),null);rerender()};bar.appendChild(rb)}else if(!need&&rb)rb.remove()}
}
window.igAdvColsDecorate=decorate;
var drag=null,justDragged=0;
document.addEventListener("pointerdown",function(e){
  var g=e.target&&e.target.closest&&e.target.closest("#content .hr-adv-tbl thead th .ie-rz");if(!g)return;
  var th=g.parentNode,tbl=th.closest("table");e.preventDefault();e.stopPropagation();
  var ths=[].slice.call(tbl.querySelectorAll("thead th")),W=widths()||{};
  ths.forEach(function(x){var c=x.getAttribute("data-col")||colOf(x);if(c&&!(W[c]>0))W[c]=Math.round(x.getBoundingClientRect().width)});
  var rtl=getComputedStyle(tbl).direction==="rtl";
  drag={th:th,tbl:tbl,col:th.getAttribute("data-col")||colOf(th),x:e.clientX,w:W[th.getAttribute("data-col")||colOf(th)]||Math.round(th.getBoundingClientRect().width),W:W,rtl:rtl,moved:false};
  try{g.setPointerCapture(e.pointerId)}catch(_){}
  document.body.classList.add("ie-resizing");
},true);
document.addEventListener("pointermove",function(e){
  if(!drag)return;e.preventDefault();var dx=e.clientX-drag.x;if(Math.abs(dx)>2)drag.moved=true;
  var nw=Math.max(48,Math.min(900,Math.round(drag.w+(drag.rtl?-dx:dx))));drag.W[drag.col]=nw;lsSet(uKey("Cols"),drag.W);applyWidths(drag.tbl);
},true);
function endDrag(){if(!drag)return;if(drag.moved)justDragged=Date.now();drag=null;document.body.classList.remove("ie-resizing");decorate()}
document.addEventListener("pointerup",endDrag,true);document.addEventListener("pointercancel",endDrag,true);
document.addEventListener("dblclick",function(e){var g=e.target&&e.target.closest&&e.target.closest("#content .hr-adv-tbl thead th .ie-rz");if(!g)return;e.preventDefault();var c=g.parentNode.getAttribute("data-col");var W=widths()||{};delete W[c];lsSet(uKey("Cols"),Object.keys(W).length?W:null);rerender()},true);
document.addEventListener("click",function(e){
  var th=e.target&&e.target.closest&&e.target.closest("#content .hr-adv-tbl thead th");if(!th)return;
  if(e.target.closest(".ie-rz")||Date.now()-justDragged<350){e.preventDefault();e.stopPropagation();return}
  var c=th.getAttribute("data-col")||colOf(th);if(!c||c==="act")return;toggleSort(c);
},true);

/* ===== تنسيق ===== */
var css=document.createElement("style");css.id="ig-adv-edit-css";
var N=":not(#_"+Array(21).join("#_")+")";
css.textContent=
 "html body #content .hr-adv-tbl thead th"+N+"{position:relative!important;overflow:visible!important}"+
 "html body #content .hr-adv-tbl thead th.ie-sortable"+N+"{cursor:pointer!important;user-select:none!important;-webkit-user-select:none!important}"+
 "html body #content .hr-adv-tbl thead th.ie-sortable"+N+":hover{background:#173a6b!important}"+
 "html body #content .hr-adv-tbl thead th.ie-sortable"+N+"::after{content:'⇅';display:inline-block;margin-inline-start:5px;font-size:10px;opacity:.45;font-weight:400;vertical-align:1px}"+
 "html body #content .hr-adv-tbl thead th[data-ie-sort=asc]"+N+"::after{content:'▲';opacity:1;color:#f5c453}"+
 "html body #content .hr-adv-tbl thead th[data-ie-sort=desc]"+N+"::after{content:'▼';opacity:1;color:#f5c453}"+
 "html body #content .hr-adv-tbl thead th"+N+" .ie-rz{position:absolute;top:0;bottom:0;inset-inline-end:0;width:9px;cursor:col-resize;z-index:3;touch-action:none;display:block}"+
 "html body #content .hr-adv-tbl thead th"+N+" .ie-rz::after{content:'';position:absolute;top:22%;bottom:22%;inset-inline-end:1px;width:2px;border-radius:2px;background:rgba(245,196,83,.35)}"+
 "html body #content .hr-adv-tbl thead th"+N+":hover .ie-rz::after,body.ie-resizing #content .hr-adv-tbl thead th .ie-rz::after{background:#f5c453}"+
 "@media (pointer:coarse){html body #content .hr-adv-tbl thead th"+N+" .ie-rz{width:16px;inset-inline-end:0}html body #content .hr-adv-tbl thead th"+N+" .ie-rz::after{inset-inline-start:auto;inset-inline-end:2px;background:rgba(245,196,83,.7)}}"+
 "body.ie-resizing,body.ie-resizing *{cursor:col-resize!important;user-select:none!important;-webkit-user-select:none!important}"+
 "html body #content .ig-adv-wrap.ie-scroll"+N+",html body #content .hr-adv-card.ie-scroll"+N+"{overflow-x:auto!important;-webkit-overflow-scrolling:touch}"+
 "html body #content .hr-adv-tbl[data-ig-w] td"+N+"{overflow:hidden;text-overflow:ellipsis}"+
 "html body #content .hr-adv-tbl td.c-act"+N+"{white-space:normal!important}"+
 "html body #content .hr-adv-tbl td.c-act"+N+" .btn{white-space:nowrap!important}"+
 "html body #content .hr-adv-tbl .ie-edit-btn"+N+"{color:#0f2a52!important;border-color:#c9d5e6!important;background:#fff!important;font-weight:700!important}"+
 "html body #content .hr-adv-tbl .ie-edit-btn.ie-locked"+N+"{color:#94a3b8!important;border-color:#e2e8f0!important}"+
 "html body #content .hr-adv-bar .ie-reset"+N+"{background:#fff!important;color:#475569!important;border:1px solid #d6dee9!important;font-weight:700!important;min-height:34px!important;padding:6px 12px!important;font-size:12px!important}"+
 ".ie-modal .ie-wrap{display:flex;flex-direction:column;gap:10px}"+
 ".ie-modal .ie-sec{border:1px solid #e3e8f0;border-radius:10px;padding:10px 12px;background:#fafbfd}"+
 ".ie-modal .ie-sec.ie-gold{background:#fffbea;border-color:#e6c36b}"+
 ".ie-modal .ie-st{font-weight:800;font-size:12.5px;color:#0f2a52;margin-bottom:8px}"+
 ".ie-modal .ie-gold .ie-st{color:#78540a}"+
 ".ie-modal .ie-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px 10px}"+
 ".ie-modal .ie-full{grid-column:1/-1}"+
 ".ie-modal .ie-hint{font-size:11.5px;color:#64748b;margin:-2px 2px 0}.ie-modal .ie-hint.ok{color:#92400e}.ie-modal .ie-hint.bad{color:#c4382b}"+
 ".ie-modal .ie-note{font-size:11.5px;line-height:1.6;border-radius:8px;padding:6px 9px;margin-top:2px}"+
 ".ie-modal .ie-note.info{background:#eef4ff;color:#1e40af}.ie-modal .ie-note.warn{background:#fff4e0;color:#92400e;border:1px solid #f3cf87}.ie-modal .ie-note.bad{background:#fde8e6;color:#b42318}"+
 "@media (min-width:821px){.ie-modal .ie-sec:not(.ie-gold) .ie-grid{grid-template-columns:repeat(2,minmax(0,1fr))}.ie-modal .ie-gold .ie-grid{grid-template-columns:repeat(4,minmax(0,1fr))}}";
(document.head||document.documentElement).appendChild(css);

/* ===== تشغيل ===== */
function boot(){hookView();hookBtns()}
boot();
var _go=window.go;if(typeof _go==="function"&&!_go.__ig333){var wg=function(p){boot();var r=_go.apply(this,arguments);try{if((p||currentPage)==="hrAdvances"){setTimeout(decorate,30);setTimeout(decorate,400)}}catch(_){}return r};wg.__ig333=1;window.go=wg}
setInterval(function(){boot();try{if(typeof currentPage!=="undefined"&&currentPage==="hrAdvances")decorate()}catch(_){}},1500);
var pend=0;function needDeco(){try{if(typeof currentPage==="undefined"||currentPage!=="hrAdvances")return false;var th=document.querySelector("#content .hr-adv-tbl thead th");return!!(th&&!th.querySelector(".ie-rz"))}catch(_){return false}}
try{new MutationObserver(function(){if(pend||!needDeco())return;pend=1;(window.requestAnimationFrame||setTimeout)(function(){pend=0;try{if(needDeco())decorate()}catch(_){}})}).observe(document.body||document.documentElement,{childList:true,subtree:true})}catch(_){}
})();
