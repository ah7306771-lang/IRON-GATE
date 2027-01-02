/* igInvLean (Jan 2 2027): faster stock-moves load for post/unpost in «بيانات حركات المخزن اليومية».
   - reads inventory_movements without policy_snapshot (83% of the bytes, not used by the app), page by page (1000 rows each)
   - a call while a load is running waits for one fresh load after it (old code returned at once with old data)
   - keeps the rest of the old inventoryLoad: invScopeRow, invExVat, igIssueSyncPosted, invAutoRun after 400 ms */
(function(){
  if(typeof window.inventoryLoad!=="function"||window.inventoryLoad.__igLean)return;
  var COLS="id,movement_date,movement_type,warehouse_id,warehouse_code,warehouse_name,factory,diameter,item_type,qty,unit,unit_cost,total_cost,source_type,source_id,source_no,line_no,supplier,customer,note,created_by,created_at,sale_order_no,company_id";
  var PAGE=1000,running=null,queued=null;
  async function fetchAll(cols){
    var out=[];
    for(var from=0;;from+=PAGE){
      var r=await sb.from("inventory_movements").select(cols).order("movement_date",{ascending:true}).order("created_at",{ascending:true}).order("id",{ascending:true}).range(from,from+PAGE-1);
      if(r.error)throw r.error;
      var d=r.data||[];out=out.concat(d);
      if(d.length<PAGE)break;
    }
    return out;
  }
  async function loadOnce(){
    inventoryLoading=true;inventoryError="";
    try{
      var rows;
      try{rows=await fetchAll(COLS)}
      catch(e){if(/column|42703|PGRST/i.test(String(e&&(e.code||e.message)||e)))rows=await fetchAll("*");else throw e}
      inventoryRows=rows.filter(invScopeRow).map(invExVat);
      window.__igInvLoads=(window.__igInvLoads||0)+1;
      try{await igIssueSyncPosted()}catch(_){}
    }catch(e){inventoryError=String(e&&e.message||e);inventoryRows=[]}
    finally{inventoryLoading=false;setTimeout(function(){try{invAutoRun()}catch(e){}},400)}
  }
  function lean(){
    if(running){
      if(!queued)queued=running.then(function(){queued=null;running=loadOnce().finally(function(){running=null});return running});
      return queued;
    }
    running=loadOnce().finally(function(){running=null});
    return running;
  }
  lean.__igLean=true;
  window.inventoryLoad=lean;
})();
