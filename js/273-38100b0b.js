(function(){
  "use strict";
  var DK="fa_disposal_gl_account",dispCache=null,dispLoaded=false;
  function T(m,k){try{toast(m,k||"ok")}catch(_){}}
  function esc2(v){return String(v==null?"":v).replace(/[&<>"']/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]})}
  /* ---------- disposal gain/loss account (one indicator) ---------- */
  window.igFaDispGl=function(){if(dispCache)return dispCache;try{var g=window.glIndicators||{};return g[DK]||""}catch(_){return""}};
  window.igFaDispGlLoad=async function(){if(dispLoaded&&dispCache)return dispCache;try{if(typeof sb!=="undefined"&&sb){var r=await sb.from("gl_indicators").select("account_id").eq("ind_key",DK).limit(1);if(!r.error){var row=(r.data||[])[0];dispCache=row&&row.account_id?String(row.account_id):"";dispLoaded=true}}}catch(_){}return window.igFaDispGl()};
  window.igFaDispGlLbl=function(){var id=window.igFaDispGl();if(!id)return"غير محدد — حدده من مؤشرات نظام الأصول";try{return faAccLbl(id)}catch(_){return id}};
  window.igFaDispSetHtml=function(){try{return mdAccHtml("faDispGl",{accountId:window.igFaDispGl()},"حساب أرباح وخسائر استبعاد الأصول")}catch(_){return""}};
  window.igFaDispSave=function(){var el=document.getElementById("faDispGl_id");if(!el)return;var v=String(el.value||"");if(v===String(window.igFaDispGl()||""))return;try{glSetIndicator(DK,v||null);dispCache=v;dispLoaded=true}catch(_){}};
  setTimeout(function(){try{window.igFaDispGlLoad()}catch(_){}},4000);

  /* ---------- asset purchase payment types ---------- */
  function sups(){try{return(state.suppliers||[]).filter(function(x){return x&&typeof x==="object"&&x.name})}catch(_){return[]}}
  function banks(){try{return(state.banks||[]).filter(function(b){return b&&b.code!=null&&b.code!==""&&!b.isClosed&&!(typeof chqIsSysBank==="function"&&chqIsSysBank(b))})}catch(_){return[]}}
  window.faPayTypeChange=function(){var v=(document.getElementById("faPayType")||{}).value||"";var hasSup=!!document.getElementById("faPaySup");
    document.querySelectorAll("#faPayAccWrap").forEach(function(w){w.style.display=(v==="حسابات"||v==="نقداً"||v==="شيك")?"":"none"});
    document.querySelectorAll("#faPaySupWrap").forEach(function(w){w.style.display=v==="آجل"?"":"none"});
    document.querySelectorAll("#faPayBankWrap").forEach(function(w){w.style.display=v==="تحويل بنكي"?"":"none"});
    var showRef=v==="شيك"||(v==="آجل"&&!hasSup);document.querySelectorAll("#faPayRefWrap").forEach(function(w){w.style.display=showRef?"":"none";var l=w.querySelector("label");if(l)l.textContent=v==="آجل"?"اسم المورد *":"رقم الشيك"})};
  window.igFaPayExtraHtml=function(){var so=sups().map(function(s){return'<option value="'+esc2(s.name)+'">'+esc2((s.code!=null&&s.code!==""?s.code+" — ":"")+s.name)+'</option>'}).join("");var bo=banks().map(function(b){return'<option value="'+esc2(b.code)+'">'+esc2(b.code+" — "+(b.name||""))+'</option>'}).join("");
    return'<div class="fa3-fld fa3-span" id="faPaySupWrap" style="display:none"><label>المورد (الشراء الآجل) *</label><select class="inp" id="faPaySup"><option value="">— اختر المورد —</option>'+so+'</select></div>'+
      '<div class="fa3-fld fa3-span" id="faPayBankWrap" style="display:none"><label>البنك (التحويل) *</label><select class="inp" id="faPayBank"><option value="">— اختر البنك —</option>'+bo+'</select></div>'};
  window.igFaPayPick=function(pm,ref){var out={payAcc:null,supplier:null,bank:null};
    if(pm==="credit"){var sel=document.getElementById("faPaySup"),name=sel?String(sel.value||""):String(ref||"");if(!name)throw new Error("اختر المورد للشراء الآجل");var s=sups().find(function(x){return x.name===name});if(!s)throw new Error("المورد «"+name+"» مش موجود في الموردين");if(!s.accountId)throw new Error("المورد «"+name+"» مش مربوط بحساب في دليل الحسابات — اربطه من شاشة الموردين");out.payAcc=String(s.accountId);out.supplier=name;return out}
    if(pm==="bank_transfer"){var bs=document.getElementById("faPayBank"),code=bs?String(bs.value||""):"";if(!code)throw new Error("اختر البنك للتحويل");var b=banks().find(function(x){return String(x.code)===code});if(!b)throw new Error("البنك ده مقفول أو مش موجود");if(!b.accountId)throw new Error("البنك «"+(b.name||code)+"» مش مربوط بحساب في دليل الحسابات");out.payAcc=String(b.accountId);out.bank=code;return out}
    var acc=(document.getElementById("faPayAcc_id")||document.getElementById("faPayAcc")||{}).value||"";if(!acc)throw new Error("اختر حساب السداد من دليل الحسابات");out.payAcc=acc;return out};
  window.igFaLockedPay=function(a){return!!(a&&(a.paymentMethod==="credit"||a.paymentMethod==="bank_transfer")&&a.paymentAccountId)};

  /* ---------- treasury rows for credit / bank purchases ---------- */
  var busy=false;
  function txOk(){try{return typeof txReady!=="undefined"&&txReady&&typeof sb!=="undefined"&&sb&&state&&Array.isArray(state.treasuryEntries)}catch(_){return false}}
  window.igFaTxSync=async function(){if(busy||!txOk())return;busy=true;try{
    var r=await sb.from("fa_assets").select("id,asset_no,asset_name,payment_method,payment_account_id,purchase_entry_id,supplier_name,bank_code,posting_status").in("payment_method",["credit","bank_transfer"]);if(r.error)return;
    var want=new Map();(r.data||[]).forEach(function(a){if(a.purchase_entry_id&&a.payment_account_id&&(a.posting_status==="posted"||a.posting_status==="disposed"))want.set("tx_fa_"+String(a.id).slice(0,8)+"_"+String(a.purchase_entry_id).slice(0,8),a)});
    var list=state.treasuryEntries,changed=0;
    for(var i=list.length-1;i>=0;i--){var e=list[i];if(e&&e.faAssetId&&!want.has(e.id)){list.splice(i,1);changed++}}
    var have=new Set(list.map(function(e){return e&&e.id}));var miss=[];want.forEach(function(a,id){if(!have.has(id))miss.push([id,a])});
    if(miss.length){var eids=miss.map(function(x){return x[1].purchase_entry_id});
      var er=await sb.from("gl_entries").select("id,entry_no,journal_id,status,entry_date").in("id",eids);var lr=await sb.from("gl_entry_lines").select("entry_id,account_id,debit,credit,line_no").in("entry_id",eids);
      if(!er.error&&!lr.error){var jids=[...new Set((er.data||[]).map(function(x){return x.journal_id}).filter(Boolean))];var jr=jids.length?await sb.from("gl_journals").select("id,journal_code").in("id",jids):{data:[]};var jmap=new Map(((jr&&jr.data)||[]).map(function(j){return[j.id,j.journal_code]}));
        var accs=(typeof glState!=="undefined"&&glState&&glState.accounts)||[];var aOf=function(id){return accs.find(function(x){return x.id===id})||{}};
        miss.forEach(function(x){var id=x[0],a=x[1],en=(er.data||[]).find(function(y){return y.id===a.purchase_entry_id});if(!en||en.status!=="posted")return;var ls=(lr.data||[]).filter(function(l){return l.entry_id===en.id});
          var amt=ls.filter(function(l){return l.account_id===a.payment_account_id}).reduce(function(s,l){return s+(+l.credit||0)},0);if(!(amt>0))return;
          var dr=ls.filter(function(l){return(+l.debit||0)>0}).sort(function(p,q){return(+q.debit||0)-(+p.debit||0)})[0]||{};var acc=aOf(dr.account_id);
          var row={id:id,no:nextTxNo("out"),date:String(en.entry_date||"").slice(0,10),notes:"شراء أصل ثابت "+a.asset_no+" — "+(a.asset_name||"")+" (من شاشة الأصول الثابتة)",refNo:String(a.asset_no||""),amount:Math.round(amt*100)/100,dueDate:"",glLines:[{desc:"شراء أصل "+a.asset_no,amount:Math.round(amt*100)/100,accountId:dr.account_id||"",accountCode:acc.account_code||"",accountName:acc.account_name||""}],postedAt:new Date().toISOString(),postedBy:"الأصول الثابتة",bankDrawn:"",direction:"out",entryKind:"gl",linkedTxId:"",wasCollected:false,postedEntryId:en.id,postedEntryNo:String(en.entry_no||""),postedJournal:String(jmap.get(en.journal_id)||""),allocationType:"",targetSupplier:"",faAssetId:a.id,faAssetNo:a.asset_no,createdAt:Date.now()};
          if(a.payment_method==="credit"){row.method="adjustment";row.status="adjustment";row.adjustmentKind="credit";row.supplier=a.supplier_name||"";row.treasury=""}else{row.method="transfer";row.status="transfer";row.adjustmentKind="";row.supplier="";row.treasury=String(a.bank_code||"")}
          list.push(row);changed++})}}
    if(changed){try{saveState()}catch(_){}T("تم تحديث حركات الموردين/البنوك من شراء الأصول ("+changed+")","ok");try{if(typeof txRender==="function"&&/receipts|payments/.test(String(typeof currentPage!=="undefined"?currentPage:"")))txRender()}catch(_){}}
  }catch(_){}finally{busy=false}};
  var soonT=0;window.igFaTxSyncSoon=function(ms){clearTimeout(soonT);soonT=setTimeout(function run(){if(busy){soonT=setTimeout(run,1500);return}window.igFaTxSync()},ms||1500)};
  (function(){var o=window.faRefreshAll;if(typeof o!=="function"||o.__igFa)return;var w=async function(){var r=await o.apply(this,arguments);try{window.igFaTxSyncSoon()}catch(_){}return r};w.__igFa=1;window.faRefreshAll=w})();
  (function(){var n=0,t=setInterval(function(){n++;if(txOk()){clearInterval(t);window.igFaTxSync()}else if(n>=60)clearInterval(t)},4000)})();
  var FA_MSG="الحركة دي جاية من شراء أصل ثابت — بتتلغي من شاشة الأصول الثابتة بإلغاء ترحيل الشراء";
  function isFa(id){try{var e=(state.treasuryEntries||[]).find(function(x){return x&&x.id===id});return!!(e&&e.faAssetId)}catch(_){return false}}
  function wrapGuard(name){var o=window[name];if(typeof o!=="function"||o.__igFa)return;var w=function(id){if(isFa(id)){T(FA_MSG,"err");return}return o.apply(this,arguments)};w.__igFa=1;window[name]=w}
  function guards(){var c=window.txCanUnpost;if(typeof c==="function"&&!c.__igFa){var w=function(e){if(e&&e.faAssetId)return false;return c.apply(this,arguments)};w.__igFa=1;window.txCanUnpost=w}["txUnpost","txEdit","txDel"].forEach(wrapGuard)}
  guards();setTimeout(guards,3000);
})();