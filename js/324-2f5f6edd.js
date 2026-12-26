/* ig-custody-gl (2026-12-25, audit fix 6): the custody screen, statement and report also show the posted journal-entry lines
   that hit a custody account from other screens (banks, treasury, settlements, payroll, assets), as read-only rows «قيد يومية»,
   so each custody balance equals its GL account. Rows already linked to a custody movement are not shown twice. */
(function(){
  if(window.__igCustodyGl)return;window.__igCustodyGl=1;
  try{var st=document.createElement("style");st.id="igCustodyGlCss";
    st.textContent='html body [data-cgx-unpost^="gl:"]:not(#_#_#_#_#_#_#_#_#_#_#_#_#_#_#_#_),html body [data-cgx-post^="gl:"]:not(#_#_#_#_#_#_#_#_#_#_#_#_#_#_#_#_),html body [data-cgx-edit^="gl:"]:not(#_#_#_#_#_#_#_#_#_#_#_#_#_#_#_#_),html body [data-cgx-del^="gl:"]:not(#_#_#_#_#_#_#_#_#_#_#_#_#_#_#_#_),html body input.cgx-sel[data-id^="gl:"]:not(#_#_#_#_#_#_#_#_#_#_#_#_#_#_#_#_),html body input[data-cgx-sel^="gl:"]:not(#_#_#_#_#_#_#_#_#_#_#_#_#_#_#_#_){display:none!important}';
    document.head.appendChild(st)}catch(e){}
  function accOf(id){try{return typeof CGL!=="undefined"&&CGL.accOf?CGL.accOf(id):null}catch(e){return null}}
  async function pages(mk){var out=[];for(var from=0;;from+=1000){var r=await mk().range(from,from+999);if(r.error)throw r.error;var d=r.data||[];out.push.apply(out,d);if(d.length<1000)break}return out}
  async function addGlRows(){
    if(typeof custodyCache==="undefined"||!custodyCache)return;
    custodyCache.entries=(custodyCache.entries||[]).filter(function(x){return!x._gl});
    var byAcc=new Map();(custodyCache.accounts||[]).forEach(function(a){if(a&&a.gl_account_id)byAcc.set(String(a.gl_account_id),a)});
    if(!byAcc.size)return;
    var linked=new Set(),obNos=new Set();
    custodyCache.entries.forEach(function(r){if(r.gl_entry_id&&!r._ob)linked.add(String(r.gl_entry_id));if(r._ob&&r.gl_entry_no)obNos.add(String(r.gl_entry_no))});
    var ids=Array.from(byAcc.keys());
    var lines=await pages(function(){return sb.from("gl_entry_lines").select("id,entry_id,account_id,line_no,description,debit,credit,gl_entries!inner(id,entry_no,entry_date,status,deleted_at,description,created_at,posted_at)").in("account_id",ids).eq("gl_entries.status","posted").is("gl_entries.deleted_at",null).order("id")});
    lines=lines.filter(function(l){var e=l.gl_entries||{};return!linked.has(String(l.entry_id))&&!obNos.has(String(e.entry_no||""))});
    var eids=Array.from(new Set(lines.map(function(l){return String(l.entry_id)}))),other=new Map();
    for(var i=0;i<eids.length;i+=150){var q=await sb.from("gl_entry_lines").select("entry_id,account_id,debit,credit").in("entry_id",eids.slice(i,i+150));if(q.error)throw q.error;
      (q.data||[]).forEach(function(x){if(byAcc.has(String(x.account_id)))return;var v=Math.abs((+x.debit||0)-(+x.credit||0)),o=other.get(String(x.entry_id));if(!o||v>o.v)other.set(String(x.entry_id),{v:v,acc:x.account_id})})}
    lines.forEach(function(l){var a=byAcc.get(String(l.account_id)),e=l.gl_entries||{},net=Math.round(((+l.debit||0)-(+l.credit||0))*100)/100;if(!a||Math.abs(net)<.005)return;
      var o=other.get(String(l.entry_id)),oa=o?accOf(o.acc):null;
      custodyCache.entries.push({id:"gl:"+l.id,_gl:true,account_id:a.id,entry_type:net>0?"in":"out",entry_date:String(e.entry_date||"").slice(0,10),amount:Math.abs(net),
        description:"قيد يومية رقم "+(e.entry_no||"")+" — "+(l.description||e.description||""),project:"",gl_entry_id:String(e.id),gl_entry_no:String(e.entry_no||""),doc_no:"— قيد يومية "+(e.entry_no||""),
        gl_account_id:oa?oa.id:(o?o.acc:null),gl_account_code:oa?oa.account_code:"",gl_account_name:oa?oa.account_name:"",expense_item_id:null,expense_item_name:"",expense_item_no:"",
        posted_at:e.posted_at||null,created_at:e.created_at||e.entry_date||"",created_by:""})});
    custodyCache.entries.sort(function(a,b){return String(a.entry_date).slice(0,10).localeCompare(String(b.entry_date).slice(0,10))||String(a.created_at||"").localeCompare(String(b.created_at||""))});
  }
  var prev=window.custodyLoad;
  if(typeof prev==="function")window.custodyLoad=async function(){var r=await prev.apply(this,arguments);try{await addGlRows()}catch(e){console.warn("custody GL rows",e)}return r};
  document.addEventListener("click",function(ev){var t=ev.target&&ev.target.closest&&ev.target.closest("[data-cgx-view],[data-cgx-post],[data-cgx-unpost],[data-cgx-edit],[data-cgx-del]");if(!t)return;
    var attr=["data-cgx-view","data-cgx-post","data-cgx-unpost","data-cgx-edit","data-cgx-del"].find(function(k){return t.hasAttribute(k)}),id=String(t.getAttribute(attr)||"");if(id.indexOf("gl:")!==0)return;
    if(attr==="data-cgx-view")return; /* the eye button keeps the app's own journal-entry viewer */
    ev.preventDefault();ev.stopPropagation();
    var r=(custodyCache.entries||[]).find(function(x){return String(x.id)===id});
    try{toast("دي حركة من قيد يومية رقم "+(r&&r.gl_entry_no||"")+" — تتعدّل من شاشة القيود","err")}catch(e){}},true);
})();
