
/* v45 — ربط سطور القيود بالمشاريع من الواجهة.
   - الاختيار من public.ig_con_gl_line_candidates والربط عن طريق public.ig_con_link_gl_lines (ERP-SQL-0005). الاتنين SECURITY INVOKER، فبيمشوا على RLS والصلاحيات.
   - المبلغ ورقم TRX بيتحسبوا على السيرفر، والواجهة مش بتبعت أي مبلغ.
   - فك الربط: حذف حركة source=gl بتأكيد، ومحمي بسياسة ig_con_project_txns_delete. القيد نفسه مش بيتلمس.
   - الزرار بيتحط في قسم [data-igptx] (v44) جوّه نافذة المشروع. */
(function(){
"use strict";
if(window.__igGlLinkV45)return;window.__igGlLinkV45=true;
function E(s){try{return escapeHtml(s==null?"":String(s))}catch(e){return String(s==null?"":s).replace(/[&<>"']/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]})}}
function F(n){try{return fmt(+n||0)}catch(e){return(+n||0).toLocaleString("en-US",{minimumFractionDigits:2,maximumFractionDigits:2})}}
function D(iso){var m=/^(\d{4})-(\d{2})-(\d{2})/.exec(String(iso||""));return m?m[3]+"/"+m[2]+"/"+m[1]:"—"}
function co(){try{return String(CUR_CO||"01")}catch(e){return "01"}}
function T(msg,err){try{toast(msg,!!err)}catch(e){try{alert(msg)}catch(_){}}}
function allow(act){try{return typeof can==="function"?!!can("conProjects",act):true}catch(e){return false}}
function errMsg(e){var m=String(e&&(e.message||e.details)||e||"خطأ غير معروف");if(/permission|policy|row-level/i.test(m))return "مالكش صلاحية على العملية دي";if(/could not find the function|does not exist/i.test(m))return "دوال الربط مش موجودة على السيرفر (ERP-SQL-0005)";return m}
var MODES=[["wip","حساب تحت التنفيذ للمشروع"],["cc","مركز تكلفة المشروع"],["all","كل السطور المدينة غير المربوطة"]];
var S=null;

function proj(id){try{return(state.conProjects||[]).find(function(x){return String(x.id)===String(id)})||null}catch(e){return null}}
function linkedRows(){try{var C=window.igPtxCache;if(!C||!C.loaded)return null;return C.rows.filter(function(x){return x.project===S.pk})}catch(e){return null}}

function render(){
 if(!S)return;
 var root=document.getElementById("igGlLink");if(!root)return;
 var sel=S.sel,rows=S.rows||[],selN=0,selSum=0;
 rows.forEach(function(r){if(sel[r.line_id]){selN++;selSum+=Number(r.amount)||0}});
 var body;
 if(S.loading)body='<div class="iggl-msg">جاري تحميل السطور…</div>';
 else if(!rows.length)body='<div class="iggl-msg">مفيش سطور متاحة بالفلتر ده. جرّب «كل السطور المدينة غير المربوطة» أو وسّع الفترة.</div>';
 else{
  var allOn=rows.length&&selN===rows.length;
  body='<div class="iggl-tbl" style="overflow:auto"><table><thead><tr><th style="width:30px"><input type="checkbox" data-a="all"'+(allOn?" checked":"")+'></th><th>القيد</th><th>التاريخ</th><th>الحساب</th><th>البيان</th><th>مركز التكلفة</th><th class="num">مدين</th></tr></thead><tbody>'+
   rows.map(function(r){var on=!!sel[r.line_id];return '<tr class="'+(on?"sel":"")+'"><td><input type="checkbox" data-l="'+E(r.line_id)+'"'+(on?" checked":"")+'></td><td><b>'+E(r.entry_no)+'</b><div class="mut">'+E(r.journal_name||"")+' · سطر '+E(r.line_no)+'</div></td><td>'+D(r.entry_date)+'</td><td>'+E(r.account_code||"")+'<div class="mut">'+E(r.account_name||"")+'</div></td><td>'+E(r.description||"")+'</td><td>'+E(r.cost_center_code||"—")+(r.cost_center_name?'<div class="mut">'+E(r.cost_center_name)+'</div>':'')+'</td><td class="num">'+F(r.amount)+'</td></tr>'}).join("")+
   '</tbody></table></div><div class="iggl-cards">'+
   rows.map(function(r){var on=!!sel[r.line_id];return '<label class="iggl-cd"><input type="checkbox" data-l="'+E(r.line_id)+'"'+(on?" checked":"")+'><div class="t"><div class="r1"><span><b>'+E(r.entry_no)+'</b> · '+D(r.entry_date)+'</span><b class="num">'+F(r.amount)+'</b></div><div class="ac">'+E((r.account_code||"")+" — "+(r.account_name||""))+'</div><div class="ds">'+E(r.description||"")+(r.cost_center_code?" · م.ت "+E(r.cost_center_code):"")+'</div></div></label>'}).join("")+'</div>'+
   (rows.length>=S.limit?'<div class="mut" style="margin-top:6px">ظاهر أول '+S.limit+' سطر بس. ضيّق البحث أو الفترة.</div>':'');
 }
 var lk=linkedRows(),canDel=allow("delete");
 var linkedHtml=lk==null?'<div class="mut">جاري تحميل الحركات المربوطة…</div>':!lk.length?'<div class="mut">مفيش حركات مربوطة بالمشروع ده لسه.</div>':
  '<div style="overflow:auto"><table><thead><tr><th>رقم الحركة</th><th>التاريخ</th><th>البند</th><th>البيان</th><th class="num">المبلغ</th><th></th></tr></thead><tbody>'+
  lk.slice().sort(function(a,b){return String(a.no).localeCompare(String(b.no))}).map(function(x){return '<tr><td>'+E(x.no)+'</td><td>'+D(x.date)+'</td><td>'+E((x.itemCode?x.itemCode+" — ":"")+(x.itemName||"—"))+'</td><td>'+E(x.desc)+'</td><td class="num">'+F(x.amount)+'</td><td>'+(canDel&&x.source==="gl"?'<button class="iggl-btn dg" data-u="'+E(x.id)+'" data-n="'+E(x.no)+'">فك الربط</button>':'')+'</td></tr>'}).join("")+'</tbody></table></div>';
 var items=S.items||[];
 root.querySelector(".iggl-b").innerHTML=
  '<div class="iggl-f">'+
   '<label><span>بحث (رقم القيد / الحساب / البيان)</span><input class="iggl-in" data-f="q" value="'+E(S.q)+'" placeholder="مثال: 120001 أو ثمن الأرض"></label>'+
   '<label><span>من تاريخ</span><input class="iggl-in" type="date" data-f="from" value="'+E(S.from)+'"></label>'+
   '<label><span>إلى تاريخ</span><input class="iggl-in" type="date" data-f="to" value="'+E(S.to)+'"></label>'+
   '<label class="wide"><span>بند التكلفة للسطور المختارة</span><select class="iggl-in" data-f="item"><option value="">— من غير بند —</option>'+items.map(function(i){return '<option value="'+E(i.id)+'"'+(String(i.id)===S.item?" selected":"")+'>'+E(i.code+" — "+i.name)+'</option>'}).join("")+'</select></label>'+
   '<button class="iggl-btn" data-a="search">بحث</button>'+
  '</div>'+
  '<div class="iggl-chips">'+MODES.map(function(m){return '<button class="iggl-chip'+(S.mode===m[0]?" on":"")+'" data-m="'+m[0]+'">'+m[1]+(S.mode===m[0]&&!S.loading?' <b>'+rows.length+'</b>':'')+'</button>'}).join("")+'</div>'+
  (S.err?'<div class="iggl-err">'+E(S.err)+'</div>':'')+body+
  '<div class="mut" style="margin-top:8px">بيظهر بس سطور مدينة من قيود مرحّلة، مش محذوفة ولا معكوسة، وغير مربوطة بأي مشروع. المبلغ بيتحسب على السيرفر من السطر نفسه، ومفيش أي قيد بيتعمل أو يتعدّل هنا.</div>'+
  '<h4>الحركات المربوطة حاليًا</h4>'+linkedHtml;
 var ft=root.querySelector(".iggl-ft");
 ft.innerHTML='<div>المختار: <b>'+selN+'</b> سطر · <b class="num">'+F(selSum)+'</b></div><button class="iggl-btn pr" data-a="link"'+(selN&&!S.busy&&allow("add")?"":" disabled")+'>'+(S.busy?"جاري الربط…":"ربط السطور المختارة")+'</button>';
}

function loadItems(){
 if(typeof sb==="undefined"||!sb)return;
 sb.from("con_cost_items").select("id,code,name,is_group,is_active").eq("company_id",co()).eq("is_group",false).eq("is_active",true).order("code").then(function(r){
  if(!S)return;if(r.error){S.err="تعذّر تحميل بنود التكلفة: "+errMsg(r.error);render();return}
  S.items=r.data||[];
  if(!S.item){var land=S.items.find(function(i){return/ثمن الأرض/.test(i.name||"")});if(land&&S.mode==="wip")S.item=String(land.id)}
  render();
 });
}
function loadRows(){
 if(!S)return;
 if(typeof sb==="undefined"||!sb||typeof sb.rpc!=="function"){S.err="الاتصال بالسيرفر مش متاح";render();return}
 S.loading=true;S.err="";render();
 var my=++S.req;
 sb.rpc("ig_con_gl_line_candidates",{p_project:S.pk,p_from:S.from||null,p_to:S.to||null,p_search:S.q||null,p_mode:S.mode,p_limit:S.limit}).then(function(r){
  if(!S||my!==S.req)return;
  S.loading=false;
  if(r.error){S.rows=[];S.err=errMsg(r.error)}else{S.rows=r.data||[]}
  var keep={};S.rows.forEach(function(x){if(S.sel[x.line_id])keep[x.line_id]=1});S.sel=keep;
  render();
 });
}
function waitPtx(cb){var n=0;var t=setInterval(function(){var C=window.igPtxCache;n++;if(!C||!C.loading||n>40){clearInterval(t);cb()}},150)}
function refreshLinked(){try{window.igPtxReload&&window.igPtxReload()}catch(e){}waitPtx(function(){render()})}
function doLink(){
 if(!S||S.busy)return;
 var ids=Object.keys(S.sel);if(!ids.length)return;
 if(!allow("add")){T("مالكش صلاحية إضافة على شاشة المشاريع",true);return}
 var sum=S.rows.filter(function(r){return S.sel[r.line_id]}).reduce(function(a,r){return a+(Number(r.amount)||0)},0);
 if(!confirm("ربط "+ids.length+" سطر بإجمالي "+F(sum)+" بالمشروع «"+S.name+"»؟\nمفيش قيد هيتعمل أو يتعدّل."))return;
 S.busy=true;S.err="";render();
 sb.rpc("ig_con_link_gl_lines",{p_project:S.pk,p_lines:ids,p_cost_item:S.item||null}).then(function(r){
  if(!S)return;S.busy=false;
  if(r.error){S.err=errMsg(r.error);render();T(S.err,true);return}
  var out=r.data||[];S.changed=true;S.sel={};
  T("اتربط "+out.length+" سطر"+(out.length?" ("+out[0].txn_no+(out.length>1?" → "+out[out.length-1].txn_no:"")+")":""));
  loadRows();refreshLinked();
 });
}
function doUnlink(id,no){
 if(!S)return;
 if(!allow("delete")){T("مالكش صلاحية حذف على شاشة المشاريع",true);return}
 if(!confirm("فك ربط الحركة "+no+" من المشروع؟\nالقيد نفسه مش هيتلمس، والسطر هيرجع متاح للربط تاني."))return;
 sb.from("con_project_txns").delete().eq("id",id).eq("company_id",co()).eq("project_id",S.pk).eq("source","gl").select("id").then(function(r){
  if(!S)return;
  if(r.error){S.err=errMsg(r.error);render();T(S.err,true);return}
  if(!r.data||!r.data.length){S.err="الحركة ما اتحذفتش (ممكن تكون اتحذفت قبل كده أو مالكش صلاحية)";render();T(S.err,true);return}
  S.changed=true;T("اتفك ربط "+no);loadRows();refreshLinked();
 });
}
function close(){
 if(!S)return;var changed=S.changed,id=S.id;S=null;
 var el=document.getElementById("igGlLink");if(el)el.remove();
 document.removeEventListener("keydown",onKey,true);
 if(changed){waitPtx(function(){try{if(document.getElementById("modalBackdrop")&&typeof conProjectForm==="function")conProjectForm(id)}catch(e){}try{var cp=currentPage;if(cp==="conProjects"||cp==="dashboard")go(cp)}catch(e){}})}
}
function onKey(e){if(e.key==="Escape"&&S){e.stopPropagation();close()}}

window.igGlLinkOpen=function(id){
 var p=proj(id);if(!p){T("المشروع مش موجود",true);return}
 var pk=String(p.serverId||"");
 if(!pk){T("المشروع لسه ما اتحفظش على السيرفر. احفظه واستنى المزامنة الأول.",true);return}
 if(!allow("add")){T("مالكش صلاحية إضافة على شاشة المشاريع",true);return}
 var old=document.getElementById("igGlLink");if(old)old.remove();
 S={id:p.id,pk:pk,name:p.name||p.no||"",no:p.no||"",mode:"wip",q:"",from:"",to:"",item:"",rows:[],sel:{},items:[],loading:false,busy:false,err:"",req:0,limit:300,changed:false};
 var bd=document.createElement("div");bd.id="igGlLink";bd.className="iggl-bd";
 bd.innerHTML='<div class="iggl" role="dialog" aria-modal="true"><div class="iggl-h"><div><h3>ربط سطور قيود بالمشروع</h3><small>'+E((S.no?S.no+" · ":"")+S.name)+'</small></div><button class="iggl-x" data-a="close" aria-label="إغلاق">✕</button></div><div class="iggl-b"></div><div class="iggl-ft"></div></div>';
 document.body.appendChild(bd);
 bd.addEventListener("click",function(e){
  if(e.target===bd){close();return}
  var b=e.target.closest("[data-a],[data-m],[data-u]");if(!b)return;
  if(b.hasAttribute("data-m")){S.mode=b.getAttribute("data-m");S.sel={};loadRows();return}
  if(b.hasAttribute("data-u")){doUnlink(b.getAttribute("data-u"),b.getAttribute("data-n"));return}
  var a=b.getAttribute("data-a");
  if(a==="close")close();else if(a==="search")loadRows();else if(a==="link")doLink();
 });
 bd.addEventListener("change",function(e){
  var t=e.target;if(!S)return;
  if(t.hasAttribute("data-l")){var k=t.getAttribute("data-l");if(t.checked)S.sel[k]=1;else delete S.sel[k];render();return}
  if(t.getAttribute("data-a")==="all"){S.sel={};if(t.checked)S.rows.forEach(function(r){S.sel[r.line_id]=1});render();return}
  var f=t.getAttribute("data-f");
  if(f==="item"){S.item=t.value;return}
  if(f==="from"||f==="to"){S[f]=t.value;loadRows();return}
 });
 bd.addEventListener("input",function(e){var t=e.target;if(S&&t.getAttribute("data-f")==="q")S.q=t.value});
 bd.addEventListener("keydown",function(e){var t=e.target;if(S&&e.key==="Enter"&&t.getAttribute("data-f")==="q"){e.preventDefault();loadRows()}});
 document.addEventListener("keydown",onKey,true);
 render();loadItems();loadRows();
};

/* الزرار جوّه نافذة المشروع، في قسم حركات v44 */
if(typeof conProjectForm==="function"){
 var _form=conProjectForm;
 conProjectForm=function(id){
  var r=_form.apply(this,arguments);
  try{
   var mb=document.getElementById("modalBackdrop"),sec=mb&&mb.querySelector("[data-igptx]");
   if(sec&&!sec.querySelector("[data-iggl]")&&allow("add")){
    var h=sec.querySelector("h4"),b=document.createElement("button");
    b.type="button";b.className="btn iggl-open no-print";b.setAttribute("data-iggl","1");b.textContent="🔗 ربط سطور قيود";
    b.addEventListener("click",function(){window.igGlLinkOpen(id)});
    if(h){h.style.display="flex";h.style.alignItems="center";h.style.justifyContent="space-between";h.style.gap="8px";h.appendChild(b)}else sec.insertBefore(b,sec.firstChild);
   }
  }catch(e){try{console.warn("igGlLink form",e)}catch(_){}}
  return r;
 };
}
})();
