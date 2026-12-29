/* igBankOver (29/12/2026): تحويل بنكي صادر أكبر من رصيد البنك = سؤال «تكمّل؟» بدل منع الحفظ.
   قبل كده js/321 (igTxBankBlock) كان بيوقف الحفظ برسالة حمرا. دلوقتي:
   - العلامة تحت البنك بقت برتقاني «⚠ المبلغ متعدي رصيد البنك» بدل «✕ رصيد البنك لا يسمح».
   - عند الحفظ بتطلع رسالة فيها الرصيد قبل الحركة، المبلغ، الرصيد بعدها، والزيادة، وزرارين:
     «أيوه، كمّل الحفظ» = الحفظ يكمل عادي (وحفظ وترحيل يفتح نافذة الترحيل زي ما هو)، «لا، رجوع» = يرجع للنموذج من غير حفظ.
   نفس الحساب بتاع 321 بالظبط (الرصيد + الحد الأدنى + استبعاد قيمة الحركة نفسها وقت التعديل). الشيكات زي ما هي (تنبيه بس). */
(function(){
"use strict";
var W=window;if(W.__igBankOver)return;W.__igBankOver=1;
function num(v){var n=Number(String(v==null?"":v).replace(/[,\s\u066C]/g,"").replace(/[٠-٩]/g,function(d){return "٠١٢٣٤٥٦٧٨٩".indexOf(d)}));return isFinite(n)?n:0}
function money(v){var a=Math.abs(Number(v)||0).toLocaleString("en-US",{minimumFractionDigits:2,maximumFractionDigits:2});return (v<-0.004?"-":"")+a}
function cur(){try{return (W.state&&W.state.settings&&W.state.settings.currency)||"ج.م"}catch(e){return "ج.م"}}
function esc(s){return String(s==null?"":s).replace(/[&<>"']/g,function(m){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[m]})}
function editingId(){try{return typeof txEditingId!=="undefined"&&txEditingId?String(txEditingId):""}catch(e){return ""}}
function sigOf(d){return [d.direction,d.method||"",d.treasury||"",num(d.amount).toFixed(2),d.date||"",editingId()].join("|")}

/* نفس حساب 321: يرجع تفاصيل العجز أو null */
function shortOf(d,method){
  if(!d||d.direction!=="out"||method!=="transfer")return null;
  var info=W.__txBankBalInfo;if(!info||String(info.code)!==String(d.treasury||""))return null;
  var amt=num(d.amount),base=info.bal-(info.editAdj||0),after=base-amt,floor=Number(info.min)||0;
  if(!(amt>0)||after>=floor-0.004)return null;
  return {amt:amt,base:base,after:after,floor:floor,short:floor-after,edit:!!info.editAdj,code:String(info.code)};
}
function bankName(code){
  try{var sel=document.getElementById("tx_bank");if(sel&&sel.selectedIndex>=0){var t=(sel.options[sel.selectedIndex].textContent||"").trim();if(t)return t}}catch(e){}
  try{var b=(W.state&&W.state.banks||[]).find(function(x){return String(x.code)===String(code)});if(b)return (b.code?b.code+" — ":"")+(b.name||"")}catch(e){}
  return String(code||"");
}

W.__igBankOverOk="";W.__igBankOverPending=null;
/* 1) الحفظ مايتوقفش هنا: نسجّل العجز وسؤال التأكيد بيحصل في الخطوة اللي بعدها */
W.igTxBankBlock=function(d,method){
  try{
    W.__igBankOverPending=null;
    var s=shortOf(d,method);if(!s)return "";
    var sig=sigOf(d);
    if(W.__igBankOverOk&&W.__igBankOverOk===sig)return "";
    W.__igBankOverPending={sig:sig,s:s};
  }catch(e){console.warn("igBankOver",e)}
  return "";
};

function css(){
  if(document.getElementById("igBankOverCss"))return;
  var st=document.createElement("style");st.id="igBankOverCss";
  st.textContent=".ig-dlg.igbo-dlg{border-top:5px solid #e08a00;max-width:440px}"+
  ".ig-dlg.igbo-dlg .ig-dlg-h{display:flex;align-items:center;gap:10px}"+
  ".ig-dlg.igbo-dlg .ig-dlg-h:before{content:'⚠';flex:0 0 34px;height:34px;border-radius:50%;background:#fff4e0;color:#b45309;display:inline-flex;align-items:center;justify-content:center;font-size:18px}"+
  ".igbo-acc{font-size:13px;font-weight:700;color:#0f1c33;background:#f2f5f9;border-radius:10px;padding:7px 10px;margin:2px 0 6px}"+
  ".igbo-tb{width:100%;border-collapse:collapse;font-size:13.5px}"+
  ".igbo-tb td{padding:7px 4px;border-bottom:1px solid #eef1f5;text-align:right}"+
  ".igbo-tb td:last-child{text-align:left;font-weight:700;font-variant-numeric:tabular-nums;white-space:nowrap}.igbo-tb td:last-child .n{direction:ltr;unicode-bidi:isolate;display:inline-block}"+
  ".igbo-tb tr.neg td:last-child{color:#c4382b}"+
  ".igbo-tb tr.gap td{background:#fdecea;color:#b42318;font-weight:800}"+
  ".igbo-tb tr.gap td:first-child{border-radius:0 8px 8px 0}.igbo-tb tr.gap td:last-child{border-radius:8px 0 0 8px}"+
  ".igbo-note{font-size:12px;color:#64748b;margin:8px 0 0}"+
  ".igbo-q{font-size:14px;font-weight:800;color:#0f1c33;margin:10px 0 0}"+
  ".ig-dlg.igbo-dlg .ig-dlg-f .btn[data-k='ok']{background:#f0c14b;color:#0f1c33;border-color:#e0b43f;font-weight:800}"+
  "#tx_bankAfter .igba-st.igbo-st{background:rgba(217,119,6,.12);color:#b45309;border:1px solid rgba(217,119,6,.45)}"+
  "@media(max-width:480px){.igbo-tb{font-size:13px}.ig-dlg.igbo-dlg .ig-dlg-f{display:flex;gap:8px}.ig-dlg.igbo-dlg .ig-dlg-f .btn{flex:1 1 0}}";
  document.head.appendChild(st);
}
function html(s){
  var c=esc(cur()),M=function(v){return '<span class="n">'+money(v)+'</span> '+c};
  var lim=s.floor>0.004?"الحد الأدنى لرصيد البنك "+money(s.floor)+" "+c+"، والزيادة محسوبة عليه.":s.floor<-0.004?"مسموح بالسحب على المكشوف لحد "+money(s.floor)+" "+c+"، والزيادة محسوبة بعده.":"";
  return '<div class="igbo-acc">البنك: '+esc(bankName(s.code))+'</div>'+
    '<table class="igbo-tb"><tbody>'+
    '<tr class="'+(s.base<-0.004?"neg":"")+'"><td>رصيد البنك قبل الحركة</td><td>'+M(s.base)+'</td></tr>'+
    '<tr><td>'+(s.edit?"قيمة الحركة بعد التعديل":"قيمة الحركة")+'</td><td>'+M(s.amt)+'</td></tr>'+
    '<tr class="'+(s.after<-0.004?"neg":"")+'"><td>الرصيد بعد الحركة</td><td>'+M(s.after)+'</td></tr>'+
    '<tr class="gap"><td>الزيادة عن الرصيد</td><td>'+M(s.short)+'</td></tr>'+
    '</tbody></table>'+
    (lim?'<div class="igbo-note">'+esc(lim)+'</div>':"")+
    (s.edit?'<div class="igbo-note">الرصيد محسوب من غير قيمة الحركة دي قبل التعديل.</div>':"")+
    '<div class="igbo-q">تكمّل الحفظ؟</div>';
}
async function ask(s){
  css();
  if(typeof _igDialog==="function")return !!(await _igDialog({title:"المبلغ متعدي رصيد البنك",html:html(s),ok:"أيوه، كمّل الحفظ",cancel:"لا، رجوع",cls:"igbo-dlg"}));
  return W.confirm("المبلغ متعدي رصيد البنك: الرصيد "+money(s.base)+" والحركة "+money(s.amt)+" — الزيادة "+money(s.short)+". تكمّل الحفظ؟");
}

/* 2) قبل فحص التوزيع (js/323): لو في عجز نسأل، ولو أيوه نعيد الحفظ بنفس الزرار */
var busy=false;
function wrapGuard(){
  var orig=W.igTxSaveGuard;if(orig&&orig.__igBankOver)return;
  var g=function(existing,d,direction){
    var p=W.__igBankOverPending;W.__igBankOverPending=null;
    if(p&&d&&p.sig===sigOf(d)){
      if(busy)return false;busy=true;
      var sp=!!W.__txSavePost,sn=!!W.__txSaveNew;
      (async function(){
        var yes=false;
        try{yes=await ask(p.s)}catch(e){console.warn("igBankOver",e)}
        busy=false;
        if(!yes){try{if(typeof W.igTxBankAfter==="function")W.igTxBankAfter()}catch(_){}try{var a=document.getElementById("tx_amount");if(a&&a.focus)a.focus()}catch(_){}return}
        W.__igBankOverOk=p.sig;
        setTimeout(function(){if(W.__igBankOverOk===p.sig)W.__igBankOverOk=""},60000);
        if(typeof confirmModal==="function"){W.__txSavePost=sp;W.__txSaveNew=sn;try{confirmModal()}finally{W.__txSavePost=false;W.__txSaveNew=false}}
      })();
      return false;
    }
    return typeof orig==="function"?orig.apply(this,arguments):true;
  };
  g.__igBankOver=1;W.igTxSaveGuard=g;
}
wrapGuard();
/* لو 323 اتحمّل بعدنا أو اتعاد تعريفه */
var tries=0,iv=setInterval(function(){wrapGuard();if(++tries>20)clearInterval(iv)},500);

/* 3) العلامة تحت البنك: تنبيه برتقاني بدل «لا يسمح» */
function wrapAfter(){
  var o=W.igTxBankAfter;if(typeof o!=="function"||o.__igBankOver)return;
  var w=function(){
    var r=o.apply(this,arguments);
    try{var el=document.getElementById("tx_bankAfter");if(el){
      var st=el.querySelector(".igba-st.igba-no");
      if(st){css();st.className="igba-st igbo-st";st.textContent="⚠ المبلغ متعدي رصيد البنك"}
      el.querySelectorAll(".igba-note").forEach(function(n){if(/الحفظ موقوف/.test(n.innerHTML))n.innerHTML=n.innerHTML.replace("الحفظ موقوف لحد ما الرصيد يكفي.","هيسألك قبل الحفظ تكمّل ولا لأ.")})}}catch(e){}
    return r};
  w.__igBankOver=1;W.igTxBankAfter=w;
}
wrapAfter();
})();
