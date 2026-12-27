/* igPostedLock (27/12/2026): no deleting a sale order or a policy whose accounts are posted.
   - soDelete / delShipment / deletePolicy check the server (sale_order_postings + policy_postings + policy GL entry, posted and not deleted)
     and every linked policy by order id OR order number before the old code runs.
   - syncDocs safety net: a posted order/policy that disappeared from the screen data by any other path is put back before saving,
     so it is never deleted on the server. */
(function(){
  "use strict";
  var MSG_LOCK=function(no){return "أمر البيع "+no+" اترحّلت حساباته — مينفعش يتحذف هو ولا بوالصه. لو محتاج تحذفه ألغِ الترحيل الأول من بيانات حركات المخزن اليومية (تجميع حسب أمر البيع)."};
  var MSG_POL=function(no){return "البوليصة "+no+" مترحّل قيدها — مينفعش تتحذف. ألغِ الترحيل الأول."};
  var MSG_ERR="تعذر التأكد من حالة الترحيل دلوقتي — جرّب تاني بعد شوية.";
  function S(v){return String(v==null?"":v).trim()}
  function T(m,k){try{toast(m,k||"err")}catch(_){alert(m)}}

  /* returns {posted:Set(order nos), polGl:Set(entry ids posted)} ; throws on error */
  async function serverPosted(nos,glIds){
    nos=[...new Set((nos||[]).map(S).filter(Boolean))];glIds=[...new Set((glIds||[]).map(S).filter(Boolean))];
    var out={posted:new Set,polGl:new Set};if(!nos.length&&!glIds.length)return out;
    var byNo={},ids=new Set;
    for(var i=0;i<nos.length;i+=80){
      var part=nos.slice(i,i+80);
      var a=await sb.from("sale_order_postings").select("order_no,entry_id").in("order_no",part);if(a.error)throw a.error;
      var b=await sb.from("policy_postings").select("order_no,entry_id").in("order_no",part);if(b.error)throw b.error;
      (a.data||[]).concat(b.data||[]).forEach(function(r){var id=S(r.entry_id);if(!id)return;ids.add(id);(byNo[S(r.order_no)]=byNo[S(r.order_no)]||[]).push(id)});
    }
    glIds.forEach(function(x){ids.add(x)});
    var st={},all=[...ids];
    for(var j=0;j<all.length;j+=80){
      var e=await sb.from("gl_entries").select("id,status,deleted_at").in("id",all.slice(j,j+80));if(e.error)throw e.error;
      (e.data||[]).forEach(function(x){st[S(x.id)]=(x.status==="posted"&&!x.deleted_at)});
    }
    Object.keys(byNo).forEach(function(no){if(byNo[no].some(function(id){return st[id]}))out.posted.add(no)});
    glIds.forEach(function(id){if(st[id])out.polGl.add(id)});
    return out;
  }
  window.igPostedServer=serverPosted;
  function localLocked(no){try{return typeof supOrderLocked==="function"&&supOrderLocked(no)}catch(_){return false}}

  /* ---- sale order delete ---- */
  var _soDel=window.soDelete;
  if(typeof _soDel==="function"){
    window.soDelete=async function(){
      try{
        if(typeof soLoadedId==="undefined"||!soLoadedId)return _soDel.apply(this,arguments);
        var d=(typeof soDraft!=="undefined"&&soDraft)||{},no=S(d.orderNo),id=S(soLoadedId);
        var so=(state.saleOrders||[]).find(function(x){return S(x.id)===id});if(!no&&so)no=S(so.orderNo);
        var linked=[].concat(state.shipments||[],state.policies||[]).filter(function(s){return S(s.saleOrderId)===id||(no&&S(s.saleOrderNo)===no)});
        if(no&&localLocked(no)){T(MSG_LOCK(no));return}
        var r;try{r=await serverPosted(no?[no]:[],linked.map(function(s){return s.glEntryId}))}catch(e){T(MSG_ERR);return}
        if(no&&r.posted.has(no)||r.polGl.size){T(MSG_LOCK(no||"ده"));return}
        if(linked.length){T("لا يمكن الحذف — الأمر مرتبط بـ "+linked.length+" بوليصة ("+linked.map(function(s){return s.policyNo}).filter(Boolean).slice(0,5).join("، ")+"). احذفها أو فك الربط الأول.");return}
      }catch(e){T(MSG_ERR);return}
      return _soDel.apply(this,arguments);
    };
  }

  /* ---- posted policy delete (supply screen) ---- */
  var _shDel=window.delShipment;
  if(typeof _shDel==="function"){
    window.delShipment=async function(id){
      var s=(state.shipments||[]).find(function(x){return S(x.id)===S(id)});
      if(s){
        var no=S(s.saleOrderNo);
        if(!no&&s.saleOrderId){var so=(state.saleOrders||[]).find(function(x){return S(x.id)===S(s.saleOrderId)});if(so)no=S(so.orderNo)}
        if(no&&localLocked(no)){T(MSG_LOCK(no));return}
        var r;try{r=await serverPosted(no?[no]:[],[s.glEntryId])}catch(e){T(MSG_ERR);return}
        if(r.polGl.size){T(MSG_POL(s.policyNo||""));return}
        if(no&&r.posted.has(no)){T(MSG_LOCK(no));return}
      }
      return _shDel.apply(this,arguments);
    };
  }

  /* ---- unposted policy draft delete (policy screen) ---- */
  var _polDel=window.deletePolicy;
  if(typeof _polDel==="function"){
    window.deletePolicy=async function(){
      try{
        if(typeof editingSrc!=="undefined"&&editingSrc==="policies"){
          var p=(state.policies||[]).find(function(x){return S(x.id)===S(editingId)})||{};
          var no=S((typeof draft!=="undefined"&&draft&&draft.saleOrderNo)||p.saleOrderNo);
          if(no&&localLocked(no)){T(MSG_LOCK(no));return}
          var r;try{r=await serverPosted(no?[no]:[],[p.glEntryId])}catch(e){T(MSG_ERR);return}
          if(r.polGl.size){T(MSG_POL(p.policyNo||""));return}
          if(no&&r.posted.has(no)){T(MSG_LOCK(no));return}
        }
      }catch(e){T(MSG_ERR);return}
      return _polDel.apply(this,arguments);
    };
  }

  /* ---- safety net before saving: put back any posted order/policy that vanished ---- */
  var _sync=window.syncDocs;
  if(typeof _sync==="function"&&typeof docDiff==="function"){
    window.syncDocs=async function(){
      try{
        if(typeof docsReady!=="undefined"&&docsReady){
          var dso=docDiff("so").del,dsh=docDiff("ship").del;
          if(dso.length||dsh.length){
            var snapSo=docSnaps.so||new Map,snapSh=docSnaps.ship||new Map,gone=[];
            dso.forEach(function(id){try{var o=JSON.parse(snapSo.get(id));gone.push({g:"so",id:id,rec:o,no:S(o.orderNo)})}catch(_){}});
            dsh.forEach(function(id){try{var j=snapSh.get(id),o=JSON.parse(j.slice(1));gone.push({g:"ship",p:j.charAt(0)==="1",id:id,rec:o,no:S(o.saleOrderNo),gl:o.glEntryId})}catch(_){}});
            if(gone.length){
              var r;try{r=await serverPosted(gone.map(function(x){return x.no}),gone.map(function(x){return x.gl}))}
              catch(e){T(MSG_ERR+" (الحذف ما اتحفظش)");throw e}
              var back=gone.filter(function(x){return (x.no&&r.posted.has(x.no))||(x.gl&&r.polGl.has(S(x.gl)))});
              back.forEach(function(x){
                if(x.g==="so")(state.saleOrders||(state.saleOrders=[])).push(x.rec);
                else (x.p?(state.shipments||(state.shipments=[])):(state.policies||(state.policies=[]))).push(x.rec);
              });
              if(back.length){
                var names=back.map(function(x){return x.g==="so"?"أمر "+x.no:"بوليصة "+(x.rec.policyNo||"")}).join("، ");
                T("رجّعت "+names+" — حساباتها مترحّلة ومينفعش تتحذف.","err");
                try{if(typeof currentPage!=="undefined"&&["saleOrderList","supply","shipments","saleOrder"].indexOf(currentPage)>=0&&typeof go==="function")setTimeout(function(){try{go(currentPage)}catch(_){}},0)}catch(_){}
              }
            }
          }
        }
      }catch(e){throw e}
      return _sync.apply(this,arguments);
    };
  }
})();
